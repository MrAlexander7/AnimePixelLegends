import { describe, expect, it } from 'vitest';
import { DEFAULT_CATALOG, DEFAULT_STARTER_SQUAD } from '../../data';
import type { BossDef, SquadLoadout } from '../../types/game';
import {
  collectHeroAdvice,
  diagnoseSquadLoadout,
  getTopSquadUpgrades,
  rankCandidatesForSlot,
} from '../advisorEngine';

function cloneSquad(s: SquadLoadout = DEFAULT_STARTER_SQUAD): SquadLoadout {
  return JSON.parse(JSON.stringify(s)) as SquadLoadout;
}

describe('advisorEngine', () => {
  const owlBoss = DEFAULT_CATALOG.bosses.find((b) => b.id === 'owl-empress-raid')!;

  it('ranks DPS gear above Tank gear for a backline DPS slot and respects includeTradingOnly=false', () => {
    const squad = cloneSquad();
    const rankedAll = rankCandidatesForSlot(
      squad,
      owlBoss,
      DEFAULT_CATALOG,
      { kind: 'gear', heroIndex: 1, gearIndex: 1 },
      { rollGrade: 'A', upgradeLevel: 6, includeTradingOnly: true },
    );

    expect(rankedAll.length).toBe(DEFAULT_CATALOG.gear.length);
    const topGear = DEFAULT_CATALOG.gear.find((g) => g.id === rankedAll[0].entityId)!;
    expect(topGear.role).toBe('DPS');
    expect(rankedAll[0].reasonsUa.length).toBeGreaterThan(0);

    const rankedFarmable = rankCandidatesForSlot(
      squad,
      owlBoss,
      DEFAULT_CATALOG,
      { kind: 'gear', heroIndex: 1, gearIndex: 1 },
      { rollGrade: 'A', upgradeLevel: 6, includeTradingOnly: false },
    );
    expect(
      rankedFarmable.some((r) => {
        const g = DEFAULT_CATALOG.gear.find((x) => x.id === r.entityId);
        return g?.acquisitionCategory === 'TradingOnly' && !r.isCurrent;
      }),
    ).toBe(false);
  });

  it('detects dead conditional passive (+35% vs Bleed with 0% Bleed uptime) and suggests farmable replacements (Review Focus #4)', () => {
    const squad = cloneSquad();
    // Remove all Bleed sources from squad (replace Abyssal Carapace & Arsenal Horror's Maw)
    squad.heroes[0].gear = [
      { gearId: 'palehorn-helm', rollGrade: 'S', upgradeLevel: 8 },
      { gearId: 'crystal-cloak', rollGrade: 'S', upgradeLevel: 8 },
    ];
    squad.heroes[1].gear = [
      { gearId: 'mad-clown-scythe', rollGrade: 'A', upgradeLevel: 6 },
      { gearId: 'mask-of-the-owl-empress', rollGrade: 'A', upgradeLevel: 6 },
    ];

    const findings = diagnoseSquadLoadout(squad, owlBoss, DEFAULT_CATALOG);
    const deadBleed = findings.find(
      (f) =>
        f.slotTarget.kind === 'gear' &&
        f.slotTarget.heroIndex === 1 &&
        f.slotTarget.gearIndex === 0,
    );

    expect(deadBleed).toBeDefined();
    expect(deadBleed!.reasonUa).toMatch(/Bleed|кровотеч/i);
    expect(deadBleed!.replacements.length).toBeGreaterThan(0);
    expect(deadBleed!.replacements[0].dropSourceUa.length).toBeGreaterThan(5);
    expect(deadBleed!.replacements[0].impactDeltaPct).toBeGreaterThan(0);
  });

  it('detects role mismatch (Tank helm on DPS carry) and duplicate identical gear on one hero (Review Focus #2)', () => {
    const squad = cloneSquad();
    // Tank helm on Soul King (DPS)
    squad.heroes[1].gear[1] = { gearId: 'palehorn-helm', rollGrade: 'A', upgradeLevel: 6 };
    // Duplicate Hellfire Fang on Crimson Lioness
    squad.heroes[2].gear = [
      { gearId: 'hellfire-fang', rollGrade: 'A', upgradeLevel: 6 },
      { gearId: 'hellfire-fang', rollGrade: 'A', upgradeLevel: 6 },
    ];

    const findings = diagnoseSquadLoadout(squad, owlBoss, DEFAULT_CATALOG);

    const roleMismatch = findings.find(
      (f) =>
        f.slotTarget.kind === 'gear' &&
        f.slotTarget.heroIndex === 1 &&
        f.slotTarget.gearIndex === 1,
    );
    expect(roleMismatch).toBeDefined();
    expect(roleMismatch!.replacements.length).toBeGreaterThan(0);

    const dupWarning = findings.find(
      (f) =>
        f.slotTarget.kind === 'gear' &&
        f.slotTarget.heroIndex === 2 &&
        f.slotTarget.gearIndex === 1,
    );
    expect(dupWarning).toBeDefined();
    expect(dupWarning!.reasonUa).toMatch(/дубл|однаков|пасивк/i);
  });

  it('flags dying frontline Tank and recommends defensive gear/crest replacements when frontline wipes early', () => {
    const lethalBoss: BossDef = {
      ...owlBoss,
      durationSec: 180,
      dpsPressure: 9000,
    };
    const squad = cloneSquad();
    squad.heroes[0].gear = [
      { gearId: 'ribcage-arm-cannon', rollGrade: 'C', upgradeLevel: 0 },
      { gearId: 'ribcage-plate', rollGrade: 'C', upgradeLevel: 0 },
    ];
    squad.heroes[0].crestId = 'thunder-breathing';

    const findings = diagnoseSquadLoadout(squad, lethalBoss, DEFAULT_CATALOG);
    const tankCritical = findings.filter(
      (f) =>
        f.severity === 'critical' &&
        ((f.slotTarget.kind === 'gear' && f.slotTarget.heroIndex === 0) ||
          (f.slotTarget.kind === 'crest' && f.slotTarget.heroIndex === 0)),
    );
    expect(tankCritical.length).toBeGreaterThan(0);
    expect(tankCritical[0].replacements.length).toBeGreaterThan(0);
  });

  it('preserves customOverrides on the current item in rankCandidatesForSlot so current item has 0% delta against itself (Fix #3)', () => {
    const squad = cloneSquad();
    squad.heroes[1].gear[0] = {
      gearId: 'arsenal-horrors-maw',
      rollGrade: 'A',
      upgradeLevel: 6,
      customOverrides: { atkFlat: 240, critDmgPct: 120 },
    };

    const ranked = rankCandidatesForSlot(
      squad,
      owlBoss,
      DEFAULT_CATALOG,
      { kind: 'gear', heroIndex: 1, gearIndex: 0 },
      { rollGrade: 'A', upgradeLevel: 6 },
    );

    const current = ranked.find((r) => r.isCurrent)!;
    expect(current.practicalDamageDeltaPct).toBeCloseTo(0, 3);
  });

  it('recommends reachable Legendary/Mythic crest stepping stones and flags B-tier/Common dying frontline setups (Fixes #5, #7, #11)', () => {
    const lethalBoss: BossDef = {
      ...owlBoss,
      durationSec: 180,
      dpsPressure: 9000,
    };
    const squad = cloneSquad();
    // Put B-tier tank gear (Cosmos Shroud) and Common Tank crest (Will of Fire) on dying frontline
    squad.heroes[0].gear = [
      { gearId: 'cosmos-shroud', rollGrade: 'B', upgradeLevel: 2 },
      { gearId: 'witchs-hat', rollGrade: 'B', upgradeLevel: 2 },
    ];
    squad.heroes[0].crestId = 'will-of-fire';
    // Put mismatched defensive crest on Soul King (DPS)
    squad.heroes[1].crestId = 'will-of-fire';

    const findings = diagnoseSquadLoadout(squad, lethalBoss, DEFAULT_CATALOG);
    const dyingTankGear = findings.find((f) => f.id.startsWith('dying-tank-gear-0'));
    const dyingTankCrest = findings.find((f) => f.id === 'dying-tank-crest-0');
    const dpsCrestMismatch = findings.find((f) => f.id === 'crest-mismatch-1');

    expect(dyingTankGear).toBeDefined();
    expect(dyingTankCrest).toBeDefined();
    expect(dpsCrestMismatch).toBeDefined();
    // Crest recommendations include at least 2 options (an accessible Legendary/Mythic + Secret BiS)
    expect(dpsCrestMismatch!.replacements.length).toBeGreaterThanOrEqual(2);

    const topUpgrades = getTopSquadUpgrades(squad, lethalBoss, DEFAULT_CATALOG);
    expect(topUpgrades.length).toBeGreaterThan(0);
    expect(topUpgrades[0].gainPct).toBeGreaterThan(0);
  });

  it('flags wrong-element heroes in Elemental Rush, Back-Row Tank mispositioning, and critical same-hero duplicate gear', () => {
    const ifritRush = DEFAULT_CATALOG.bosses.find((b) => b.id === 'elemental-rush-ifrit')!;
    const rushSquad = cloneSquad(); // Slot 0 Dark, Slot 1 Light, Slot 2 Fire, Slot 3 Water
    const rushFindings = diagnoseSquadLoadout(rushSquad, ifritRush, DEFAULT_CATALOG);
    const elemViolations = rushFindings.filter((f) => f.id.startsWith('ineligible-element-'));
    expect(elemViolations.length).toBe(3);
    expect(elemViolations[0].severity).toBe('critical');

    // Mispositioned formation: Ranged Support Krampus in Front Slot 0 while Tank Pure-White Devil sits in Back Slot 3
    const misposSquad = cloneSquad();
    const tmp = misposSquad.heroes[0];
    misposSquad.heroes[0] = misposSquad.heroes[3];
    misposSquad.heroes[3] = tmp;
    const posFindings = diagnoseSquadLoadout(misposSquad, owlBoss, DEFAULT_CATALOG);
    expect(posFindings.some((f) => f.id.startsWith('mispositioned-frontline-'))).toBe(true);

    // Same-hero duplicate gear is flagged as critical and never suggests the same gearId as replacement
    const dupSquad = cloneSquad();
    dupSquad.heroes[1].gear = [
      { gearId: 'golden-dragon-cannon', rollGrade: 'S', upgradeLevel: 8 },
      { gearId: 'golden-dragon-cannon', rollGrade: 'S', upgradeLevel: 8 },
    ];
    const dupFindings = diagnoseSquadLoadout(dupSquad, owlBoss, DEFAULT_CATALOG);
    const dup = dupFindings.find((f) => f.id === 'dup-gear-1')!;
    expect(dup).toBeDefined();
    expect(dup.severity).toBe('critical');
    expect(dup.replacements.every((r) => r.entityId !== 'golden-dragon-cannon')).toBe(true);
  });

  it('gives upgrade advice for EVERY hero slot (not only two) and tags ownership of replacements', () => {
    const squad = cloneSquad();
    const mid: [string, string][] = [
      ['core-plate', 'witchs-hat'], // Tank
      ['dragon-knuckle', 'reversal-blade'], // DPS
      ['sun-palm-gauntlet', 'magicians-aces'], // DPS
      ['hunters-book', 'hexlord-staff'], // Support
    ];
    mid.forEach(([a, b], i) => {
      squad.heroes[i].gear = [
        { gearId: a, rollGrade: 'B', upgradeLevel: 3 },
        { gearId: b, rollGrade: 'B', upgradeLevel: 3 },
      ];
    });

    const roster = {
      sandboxUnlimitedGear: false,
      targetCrestTier: 'Mythic' as const,
      defaultGearGrade: 'A' as const,
      defaultGearLevel: 6,
      heroes: {},
      gearCopies: { 'abyssal-carapace': 1 },
      ownedPets: {},
      ownedAmulets: {},
    };
    const findings = diagnoseSquadLoadout(squad, owlBoss, DEFAULT_CATALOG, undefined, roster);
    const heroesWithAdvice = new Set(
      findings
        .filter((f) => f.slotTarget.kind === 'gear' && f.replacements.length > 0)
        .map((f) => (f.slotTarget as { heroIndex: number }).heroIndex),
    );
    expect([...heroesWithAdvice].sort()).toEqual([0, 1, 2, 3]);

    const gearReps = findings
      .filter((f) => f.slotTarget.kind === 'gear')
      .flatMap((f) => f.replacements);
    expect(gearReps.length).toBeGreaterThan(0);
    for (const r of gearReps) {
      expect(r.ownedCopies).toBe(r.entityId === 'abyssal-carapace' ? 1 : 0);
    }
  });

  it('collectHeroAdvice returns max 3 per-hero lines sorted by gain with one-click apply targets', () => {
    const squad = cloneSquad();
    squad.heroes[1].gear = [
      { gearId: 'dragon-knuckle', rollGrade: 'B', upgradeLevel: 3 },
      { gearId: 'reversal-blade', rollGrade: 'B', upgradeLevel: 3 },
    ];
    squad.heroes[1].limitBreak = 0;
    const findings = diagnoseSquadLoadout(squad, owlBoss, DEFAULT_CATALOG);
    const tips = getTopSquadUpgrades(squad, owlBoss, DEFAULT_CATALOG);
    const lines = collectHeroAdvice(findings, tips, 1);

    expect(lines.length).toBeGreaterThan(0);
    expect(lines.length).toBeLessThanOrEqual(3);
    const gains = lines.map((l) => l.gainPct ?? 0);
    expect([...gains].sort((a, b) => b - a)).toEqual(gains);
    expect(lines.some((l) => l.apply && l.apply.target.kind === 'gear')).toBe(true);
    expect(collectHeroAdvice(findings, tips, 99)).toEqual([]);
  });

  it('suggests raising Limit Break as a per-hero upgrade tip', () => {
    const squad = cloneSquad();
    squad.heroes.forEach((h) => (h.limitBreak = 0));
    const tips = getTopSquadUpgrades(squad, owlBoss, DEFAULT_CATALOG);
    expect(tips.some((t) => t.id.startsWith('limit-break-') && t.heroIndex !== undefined)).toBe(true);
  });

  it('preserves active accountBuffs across getTopSquadUpgrades and diagnoseSquadLoadout comparisons', () => {
    const squad = cloneSquad();
    // Max out other gear to +10 so only hero[1] weapon (+1 -> +10) and hero[2] DPS awakening compete for top-3 tips
    for (const h of squad.heroes) {
      for (const g of h.gear) {
        if (g) g.upgradeLevel = 10;
      }
    }
    squad.heroes[1].gear[0] = {
      gearId: 'golden-dragon-cannon',
      rollGrade: 'S',
      upgradeLevel: 1,
    };
    squad.heroes[2] = {
      heroId: 'anti-magic-swordsman',
      level: 60,
      awakened: false,
      limitBreak: 1,
      gear: [
        { gearId: 'hellfire-fang', rollGrade: 'A', upgradeLevel: 10 },
        { gearId: 'staff-of-seven-jewels', rollGrade: 'A', upgradeLevel: 10 },
      ],
      crestId: 'drums-of-liberation',
    };

    const maxBuffs = {
      kitchenFoodId: 'cosmic-parfait',
      guildSkillTier: 'Max' as const,
    };

    const tipsWithBuffs = getTopSquadUpgrades(squad, owlBoss, DEFAULT_CATALOG, maxBuffs);
    expect(tipsWithBuffs.some((t) => t.id === 'enhance-1-0' && t.gainPct > 2)).toBe(true);
    expect(tipsWithBuffs.some((t) => t.id === 'awaken-2' && t.gainPct > 2)).toBe(true);
  });
});
