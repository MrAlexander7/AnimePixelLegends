import { describe, expect, it } from 'vitest';
import { DEFAULT_CATALOG } from '../../data';
import type { BossDef, EquippedHeroSlot, SquadLoadout } from '../../types/game';
import { evaluateSquadAgainstBoss, getElementMultiplier } from '../combatEngine';

function makeEmptySlot(): EquippedHeroSlot {
  return {
    heroId: null,
    level: 60,
    awakened: false,
    limitBreak: 0,
    gear: [null, null],
    crestId: null,
  };
}

function makeBaseSquad(): SquadLoadout {
  return {
    id: 'test',
    name: 'Test Squad',
    heroes: [
      {
        heroId: 'pure-white-devil',
        level: 80,
        awakened: true,
        limitBreak: 2,
        gear: [
          { gearId: 'abyssal-carapace', rollGrade: 'S', upgradeLevel: 8 },
          { gearId: 'arsenal-horror-heart', rollGrade: 'S', upgradeLevel: 8 },
        ],
        crestId: 'celestial-sovereign',
      },
      {
        heroId: 'soul-king',
        level: 60,
        awakened: false,
        limitBreak: 1,
        gear: [null, null],
        crestId: 'void-monarch',
      },
      makeEmptySlot(),
      makeEmptySlot(),
    ],
    pet: {
      petId: null,
      rollPercent: 100,
      stars: 0,
      shiny: false,
      amulet: null,
    },
  };
}

describe('combatEngine', () => {
  const golemBoss = DEFAULT_CATALOG.bosses.find((b) => b.id === 'siege-golem-raid')!;

  it('amplifies conditional status weapons when an ally provides high Burn/Bleed uptime', () => {
    const squadNoBurn = makeBaseSquad();
    squadNoBurn.heroes[1].gear[0] = { gearId: 'fused-devil-scythe', rollGrade: 'A', upgradeLevel: 6 };

    const squadWithLioness = makeBaseSquad();
    squadWithLioness.heroes[1].gear[0] = { gearId: 'fused-devil-scythe', rollGrade: 'A', upgradeLevel: 6 };
    squadWithLioness.heroes[2] = {
      heroId: 'crimson-lioness',
      level: 60,
      awakened: false,
      limitBreak: 0,
      gear: [null, null],
      crestId: null,
    };

    const evalNoBurn = evaluateSquadAgainstBoss(squadNoBurn, golemBoss, DEFAULT_CATALOG);
    const evalWithBurn = evaluateSquadAgainstBoss(squadWithLioness, golemBoss, DEFAULT_CATALOG);

    // Soul King's own hero DPS increases when Crimson Lioness dramatically boosts squad Burn uptime
    expect(evalWithBurn.statusUptimes.burn).toBeGreaterThan(0.85);
    expect(evalWithBurn.heroBreakdowns[1].sustainedDps).toBeGreaterThan(
      evalNoBurn.heroBreakdowns[1].sustainedDps * 1.15,
    );
    expect(getElementMultiplier('Fire', 'Nature')).toBe(1.25);
  });

  it('applies diminishing / non-stacking returns to duplicate Armor Break sources across the team', () => {
    const base = makeBaseSquad();
    base.heroes[2] = {
      heroId: 'crimson-lioness',
      level: 60,
      awakened: false,
      limitBreak: 0,
      gear: [null, null],
      crestId: null,
    };
    base.heroes[3] = {
      heroId: 'masked-sovereign',
      level: 60,
      awakened: false,
      limitBreak: 0,
      gear: [null, null],
      crestId: null,
    };

    const eval0 = evaluateSquadAgainstBoss(base, golemBoss, DEFAULT_CATALOG);
    const soulKingDps0 = eval0.heroBreakdowns[1].sustainedDps;

    // 1st Armor Break item on slot 3
    base.heroes[2].gear[0] = { gearId: 'arsenal-horrors-maw', rollGrade: 'A', upgradeLevel: 5 };
    const eval1 = evaluateSquadAgainstBoss(base, golemBoss, DEFAULT_CATALOG);
    const firstGain = eval1.heroBreakdowns[1].sustainedDps - soulKingDps0;

    // Already saturate armor break on slot 3 & slot 4, then check marginal gain of yet another armor break vs first
    base.heroes[3].gear[0] = { gearId: 'golden-dragon-cannon', rollGrade: 'A', upgradeLevel: 5 };
    const eval2 = evaluateSquadAgainstBoss(base, golemBoss, DEFAULT_CATALOG);
    base.heroes[0].gear[1] = { gearId: 'arsenal-horrors-maw', rollGrade: 'A', upgradeLevel: 5 };
    const eval3 = evaluateSquadAgainstBoss(base, golemBoss, DEFAULT_CATALOG);
    const thirdGain = eval3.heroBreakdowns[1].sustainedDps - eval2.heroBreakdowns[1].sustainedDps;

    expect(firstGain).toBeGreaterThan(0);
    expect(eval3.statusUptimes.armorBreakPct).toBeLessThanOrEqual(30);
    expect(thirdGain).toBeLessThan(firstGain);
  });

  it('deduplicates unique named passives when equipping two identical gear pieces on the same hero (Review Focus #2)', () => {
    const squadDup = makeBaseSquad();
    squadDup.heroes[2] = {
      heroId: 'crimson-lioness',
      level: 60,
      awakened: false,
      limitBreak: 0,
      gear: [null, null],
      crestId: null,
    };
    // Two identical Fused Devil Scythes on Soul King
    squadDup.heroes[1].gear = [
      { gearId: 'fused-devil-scythe', rollGrade: 'A', upgradeLevel: 5 },
      { gearId: 'fused-devil-scythe', rollGrade: 'A', upgradeLevel: 5 },
    ];

    // Pairing two distinct Burn-synergy weapons (Hellfire Fang + Fused Devil Scythe) keeps both unique passives
    const squadDistinct = JSON.parse(JSON.stringify(squadDup)) as SquadLoadout;
    squadDistinct.heroes[1].gear = [
      { gearId: 'hellfire-fang', rollGrade: 'A', upgradeLevel: 5 },
      { gearId: 'fused-devil-scythe', rollGrade: 'A', upgradeLevel: 5 },
    ];

    const evalDup = evaluateSquadAgainstBoss(squadDup, golemBoss, DEFAULT_CATALOG);
    const evalDistinct = evaluateSquadAgainstBoss(squadDistinct, golemBoss, DEFAULT_CATALOG);

    expect(evalDup.heroBreakdowns[1].duplicateGearWarning).toBe(true);
    expect(evalDistinct.heroBreakdowns[1].sustainedDps).toBeGreaterThan(
      evalDup.heroBreakdowns[1].sustainedDps * 1.15,
    );
  });

  it('penalizes practicalTotalBossDamage when frontline dies early and rewards Tank gear on lethal bosses', () => {
    const lethalBoss: BossDef = {
      ...golemBoss,
      durationSec: 180,
      dpsPressure: 2600,
    };

    const greedySquad = makeBaseSquad();
    // Strip tank defense gear and give tank greedy DPS items
    greedySquad.heroes[0].gear = [
      { gearId: 'lanza-del-relampago', rollGrade: 'A', upgradeLevel: 5 },
      { gearId: 'ribcage-arm-cannon', rollGrade: 'A', upgradeLevel: 5 },
    ];
    greedySquad.heroes[0].crestId = 'thunder-breathing';
    greedySquad.heroes[1].gear = [
      { gearId: 'golden-dragon-cannon', rollGrade: 'S', upgradeLevel: 10 },
      { gearId: 'staff-of-seven-jewels', rollGrade: 'S', upgradeLevel: 10 },
    ];

    const tankySquad = JSON.parse(JSON.stringify(greedySquad)) as SquadLoadout;
    tankySquad.heroes[0].gear = [
      { gearId: 'abyssal-carapace', rollGrade: 'S', upgradeLevel: 10 },
      { gearId: 'arsenal-horror-heart', rollGrade: 'S', upgradeLevel: 10 },
    ];
    tankySquad.heroes[0].crestId = 'celestial-sovereign';

    const evalGreedy = evaluateSquadAgainstBoss(greedySquad, lethalBoss, DEFAULT_CATALOG);
    const evalTanky = evaluateSquadAgainstBoss(tankySquad, lethalBoss, DEFAULT_CATALOG);

    expect(evalGreedy.survivesFullFight).toBe(false);
    expect(evalTanky.expectedSurvivalSec).toBeGreaterThan(evalGreedy.expectedSurvivalSec * 1.5);
    expect(evalTanky.practicalTotalBossDamage).toBeGreaterThan(evalGreedy.practicalTotalBossDamage);
  });

  it('handles empty 0-hero squads and 0-Tank all-DPS squads safely without NaN (Review Focus #3)', () => {
    const emptySquad: SquadLoadout = {
      id: 'empty',
      name: 'Empty',
      heroes: [makeEmptySlot(), makeEmptySlot(), makeEmptySlot(), makeEmptySlot()],
      pet: { petId: null, rollPercent: 100, stars: 0, shiny: false, amulet: null },
    };

    const emptyEval = evaluateSquadAgainstBoss(emptySquad, golemBoss, DEFAULT_CATALOG);
    expect(emptyEval.teamSustainedDps).toBe(0);
    expect(emptyEval.practicalTotalBossDamage).toBe(0);
    expect(Number.isNaN(emptyEval.frontlineEhp)).toBe(false);

    const allDpsSquad: SquadLoadout = {
      ...emptySquad,
      heroes: [
        {
          heroId: 'soul-king',
          level: 60,
          awakened: false,
          limitBreak: 0,
          gear: [null, null],
          crestId: null,
        },
        makeEmptySlot(),
        makeEmptySlot(),
        makeEmptySlot(),
      ],
    };
    const allDpsEval = evaluateSquadAgainstBoss(allDpsSquad, golemBoss, DEFAULT_CATALOG);
    expect(allDpsEval.frontlineSlotIndex).toBe(0);
    expect(allDpsEval.teamSustainedDps).toBeGreaterThan(0);
    expect(Number.isFinite(allDpsEval.practicalTotalBossDamage)).toBe(true);
  });

  it('guards non-positive boss.durationSec without NaN and deduplicates fixed passive bossDmgPct on duplicate weapons (Fixes #2, #6)', () => {
    const zeroDurBoss: BossDef = { ...golemBoss, durationSec: 0 };
    const base = makeBaseSquad();
    const safeEval = evaluateSquadAgainstBoss(base, zeroDurBoss, DEFAULT_CATALOG);
    expect(Number.isFinite(safeEval.practicalDamageFactor)).toBe(true);
    expect(Number.isFinite(safeEval.practicalTotalBossDamage)).toBe(true);

    // Equip two Staff of Seven Jewels (+18% innate bossDmgPct passive) vs custom override with 0 bossDmgPct on second copy
    const twoStaves = makeBaseSquad();
    twoStaves.heroes[1].gear = [
      { gearId: 'staff-of-seven-jewels', rollGrade: 'A', upgradeLevel: 5 },
      { gearId: 'staff-of-seven-jewels', rollGrade: 'A', upgradeLevel: 5 },
    ];
    const secondNoPassive = makeBaseSquad();
    secondNoPassive.heroes[1].gear = [
      { gearId: 'staff-of-seven-jewels', rollGrade: 'A', upgradeLevel: 5 },
      {
        gearId: 'staff-of-seven-jewels',
        rollGrade: 'A',
        upgradeLevel: 5,
        customOverrides: { bossDmgPct: 0 },
      },
    ];

    const evalTwo = evaluateSquadAgainstBoss(twoStaves, golemBoss, DEFAULT_CATALOG);
    const evalDedupExpected = evaluateSquadAgainstBoss(secondNoPassive, golemBoss, DEFAULT_CATALOG);
    expect(evalTwo.heroBreakdowns[1].sustainedDps).toBeCloseTo(
      evalDedupExpected.heroBreakdowns[1].sustainedDps,
      2,
    );
  });

  it('applies active Team-Up bonus without double-stacking overlapping Team-Ups on the same hero (Review Focus #1)', () => {
    const squadNoBond = makeBaseSquad(); // pure-white-devil + soul-king
    const squadWithBond = makeBaseSquad();
    squadWithBond.heroes[2] = {
      heroId: 'sorcerer-king',
      level: 80,
      awakened: true,
      limitBreak: 0,
      gear: [null, null],
      crestId: null,
    };

    const evalNoBond = evaluateSquadAgainstBoss(squadNoBond, golemBoss, DEFAULT_CATALOG);
    const evalWithBond = evaluateSquadAgainstBoss(squadWithBond, golemBoss, DEFAULT_CATALOG);

    expect(evalWithBond.activeTeamUps.map((t) => t.id)).toContain('supreme-being-and-overseer');
    expect(evalWithBond.heroBreakdowns[0].finalAtk).toBeGreaterThan(
      evalNoBond.heroBreakdowns[0].finalAtk * 1.25,
    );

    // Custom overlapping bond on pure-white-devil (+60% ATK) must replace +30% ATK rather than summing to +90% ATK
    const higherBond = {
      id: 'overlap-higher-test',
      name: 'Overlap Higher',
      nameUa: 'Вища тестова зв’язка',
      heroIds: ['pure-white-devil', 'soul-king'],
      rarityLabel: 'Test',
      bonusStats: { atkPct: 60 },
      summaryUa: '+60% ATK',
    };
    const catalogOnly60 = {
      ...DEFAULT_CATALOG,
      teamUps: [higherBond],
    };
    const catalogBoth60And30 = {
      ...DEFAULT_CATALOG,
      teamUps: [...(DEFAULT_CATALOG.teamUps ?? []), higherBond],
    };
    // Same exact 3 heroes in both runs -> identical hero auras; only difference is presence of second overlapping bond
    const evalOnly60 = evaluateSquadAgainstBoss(squadWithBond, golemBoss, catalogOnly60);
    const evalBothActive = evaluateSquadAgainstBoss(squadWithBond, golemBoss, catalogBoth60And30);
    expect(evalBothActive.activeTeamUps.length).toBe(2);
    expect(evalBothActive.perHeroTeamUp['pure-white-devil']?.id).toBe('overlap-higher-test');
    expect(evalBothActive.heroBreakdowns[0].finalAtk).toBeCloseTo(
      evalOnly60.heroBreakdowns[0].finalAtk,
      2,
    );
  });

  it('enforces Elemental Rush mono-element domain lock and -50% healing multiplier', () => {
    const ifritRush = DEFAULT_CATALOG.bosses.find((b) => b.id === 'elemental-rush-ifrit')!;
    const mixedSquad = makeBaseSquad(); // slot 0 Dark, slot 1 Light
    mixedSquad.heroes[2] = {
      heroId: 'contract-queen', // Water
      level: 60,
      awakened: false,
      limitBreak: 0,
      gear: [null, null],
      crestId: null,
    };

    const res = evaluateSquadAgainstBoss(mixedSquad, ifritRush, DEFAULT_CATALOG);
    expect(res.ineligibleSlotIndices).toEqual([0, 1]);
    expect(res.heroBreakdowns[0].sustainedDps).toBe(0);
    expect(res.heroBreakdowns[1].sustainedDps).toBe(0);
    expect(res.heroBreakdowns[2].sustainedDps).toBeGreaterThan(0);
  });

  it('computes Overcap (+1% ATK per 10% Crit over 100%) and zeroes Boss Immunities', () => {
    const base = makeBaseSquad();
    // Soul King has 30% base crit. Give custom override of +70% crit (exact 100% cap) vs +100% crit (130% -> +3% Overcap ATK)
    base.heroes[1].gear[0] = {
      gearId: 'golden-dragon-cannon',
      rollGrade: 'A',
      upgradeLevel: 0,
      customOverrides: { atkFlat: 100, critChancePct: 70, critDmgPct: 50, atkSpeedPct: 0, specialDmgPct: 0, bossDmgPct: 0 },
    };
    const atCap = evaluateSquadAgainstBoss(base, golemBoss, DEFAULT_CATALOG);

    const overCapSquad = JSON.parse(JSON.stringify(base)) as SquadLoadout;
    overCapSquad.heroes[1].gear[0]!.customOverrides!.critChancePct = 100; // 30 + 100 = 130% -> 30% over cap -> +3% ATK
    const overCap = evaluateSquadAgainstBoss(overCapSquad, golemBoss, DEFAULT_CATALOG);

    expect(overCap.heroBreakdowns[1].finalCritChancePct).toBe(100);
    expect(overCap.heroBreakdowns[1].overcapAtkBonusPct).toBe(3);
    expect(overCap.heroBreakdowns[1].finalAtk).toBeGreaterThan(atCap.heroBreakdowns[1].finalAtk * 1.018);

    // Boss Bleed immunity zeroes Bleed uptime & Bleed conditional amplification
    const bleedSquad = makeBaseSquad();
    bleedSquad.heroes[1].gear = [
      { gearId: 'arsenal-horrors-maw', rollGrade: 'A', upgradeLevel: 6 },
      { gearId: 'mad-clown-scythe', rollGrade: 'A', upgradeLevel: 6 },
    ];
    const normalBleed = evaluateSquadAgainstBoss(bleedSquad, golemBoss, DEFAULT_CATALOG);
    const immuneBleedBoss: BossDef = { ...golemBoss, immunities: ['Bleed'] };
    const immuneEval = evaluateSquadAgainstBoss(bleedSquad, immuneBleedBoss, DEFAULT_CATALOG);

    expect(normalBleed.statusUptimes.bleed).toBeGreaterThan(0.5);
    expect(immuneEval.statusUptimes.bleed).toBe(0);
    expect(immuneEval.heroBreakdowns[1].conditionalMult).toBeCloseTo(1, 3);
  });

  it('models Front-2 / Back-2 positioning, Account Buffs, World Boss Loot Bags, and Ranked Arena PvP metrics', () => {
    const heavyBoss: BossDef = {
      ...golemBoss,
      durationSec: 120,
      dpsPressure: 2300,
    };

    // Proper positioning: Tank in Slot 0 (Front Row), fragile Ranged DPS in Slot 2 (Back Row)
    const properFormation: SquadLoadout = {
      id: 'proper',
      name: 'Proper',
      heroes: [
        makeBaseSquad().heroes[0], // Pure-White Devil in Front Slot 0
        {
          heroId: 'phantom-knight',
          level: 80,
          awakened: true,
          limitBreak: 1,
          gear: [{ gearId: 'palehorn-helm', rollGrade: 'A', upgradeLevel: 6 }, null],
          crestId: 'eternal-dragon',
        },
        {
          heroId: 'wind-spirit-mage',
          level: 80,
          awakened: true,
          limitBreak: 1,
          gear: [{ gearId: 'golden-dragon-cannon', rollGrade: 'S', upgradeLevel: 8 }, null],
          crestId: 'void-monarch',
        },
        makeEmptySlot(),
      ],
      pet: { petId: null, rollPercent: 100, stars: 0, shiny: false, amulet: null },
    };

    // Mispositioned: fragile Ranged DPS in Front Slot 0 taking 70% damage, Tanks sitting in Back Row (Slots 2 & 3)
    const badFormation: SquadLoadout = {
      ...properFormation,
      heroes: [
        properFormation.heroes[2], // Fragile mage in Slot 0!
        makeEmptySlot(),
        properFormation.heroes[0], // Tank hiding in Back Slot 2!
        properFormation.heroes[1],
      ],
    };

    const evalProper = evaluateSquadAgainstBoss(properFormation, heavyBoss, DEFAULT_CATALOG);
    const evalBad = evaluateSquadAgainstBoss(badFormation, heavyBoss, DEFAULT_CATALOG);

    expect(evalProper.expectedSurvivalSec).toBeGreaterThan(evalBad.expectedSurvivalSec * 1.4);
    expect(evalProper.practicalTotalBossDamage).toBeGreaterThan(evalBad.practicalTotalBossDamage);

    // Account buffs increase damage
    const evalBuffed = evaluateSquadAgainstBoss(properFormation, heavyBoss, DEFAULT_CATALOG, {
      kitchenFoodId: 'pirate-king-meat-feast',
      guildSkillTier: 'Max',
    });
    expect(evalBuffed.practicalTotalBossDamage).toBeGreaterThan(
      evalProper.practicalTotalBossDamage * 1.15,
    );

    // World Boss loot bags
    const wb = DEFAULT_CATALOG.bosses.find((b) => b.id === 'abyssal-devil-world-boss')!;
    const wbEval = evaluateSquadAgainstBoss(properFormation, wb, DEFAULT_CATALOG, {
      kitchenFoodId: 'pirate-king-meat-feast',
      guildSkillTier: 'Max',
    });
    expect(wbEval.worldBossBagsReached).toBeGreaterThanOrEqual(1);

    // Ranked Arena PvP metrics
    const pvpBoss = DEFAULT_CATALOG.bosses.find((b) => b.id === 'ranked-arena-pvp')!;
    const pvpSquad: SquadLoadout = {
      ...properFormation,
      heroes: [
        properFormation.heroes[0],
        {
          heroId: 'anti-magic-swordsman',
          level: 80,
          awakened: true,
          limitBreak: 1,
          gear: [null, null],
          crestId: null,
        },
        {
          heroId: 'soul-king',
          level: 60,
          awakened: false,
          limitBreak: 1,
          gear: [null, null],
          crestId: 'void-monarch',
        },
        {
          heroId: 'absolute-despair',
          level: 60,
          awakened: false,
          limitBreak: 1,
          gear: [null, null],
          crestId: null,
        },
      ],
    };
    const pvpEval = evaluateSquadAgainstBoss(pvpSquad, pvpBoss, DEFAULT_CATALOG);
    expect(pvpEval.pvpMetrics).toBeDefined();
    expect(pvpEval.pvpMetrics!.arenaScore).toBeGreaterThan(0);
    expect(pvpEval.pvpMetrics!.antiHealActive).toBe(true);
    expect(pvpEval.pvpMetrics!.controlScore).toBeGreaterThan(25);
  });
});
