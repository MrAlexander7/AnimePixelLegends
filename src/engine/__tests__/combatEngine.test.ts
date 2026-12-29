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
});
