import { describe, expect, it } from 'vitest';
import { DEFAULT_CATALOG } from '../../data';
import {
  ROLL_GRADE_FACTOR,
  resolveGearStats,
  resolveHeroBaseStats,
  resolvePetEffectiveness,
} from '../statCalculator';

describe('statCalculator', () => {
  it('interpolates RollGrade and UpgradeLevel (+0..+10) accurately, matching documented Abyssal Carapace ceilings', () => {
    const carapace = DEFAULT_CATALOG.gear.find((g) => g.id === 'abyssal-carapace')!;
    const maxRoll10 = resolveGearStats(carapace, {
      gearId: carapace.id,
      rollGrade: 'X',
      upgradeLevel: 10,
    });
    expect(maxRoll10.hpFlat).toBeCloseTo(3458, 0);
    expect(maxRoll10.defensePct).toBeCloseTo(51.0, 1);

    const rollS = resolveGearStats(carapace, { gearId: carapace.id, rollGrade: 'S', upgradeLevel: 5 });
    const rollC = resolveGearStats(carapace, { gearId: carapace.id, rollGrade: 'C', upgradeLevel: 5 });
    expect(rollS.hpFlat!).toBeGreaterThan(rollC.hpFlat!);

    // High-roll +10 Legendary weapon out-stats unupgraded D +0 Secret weapon raw ATK
    const lanza = DEFAULT_CATALOG.gear.find((g) => g.id === 'lanza-del-relampago')!;
    const maw = DEFAULT_CATALOG.gear.find((g) => g.id === 'arsenal-horrors-maw')!;
    const lanzaS10 = resolveGearStats(lanza, { gearId: lanza.id, rollGrade: 'X', upgradeLevel: 10 });
    const mawD0 = resolveGearStats(maw, { gearId: maw.id, rollGrade: 'D', upgradeLevel: 0 });
    expect(lanzaS10.atkFlat!).toBeGreaterThan(mawD0.atkFlat!);
    expect(ROLL_GRADE_FACTOR.S).toBeGreaterThan(ROLL_GRADE_FACTOR.A);
  });

  it('allows Divine and Secret heroes to scale to Lv.80 (born max form) above awakened Mythics while clamping unawakened Mythics to Lv.60', () => {
    const soulKing = DEFAULT_CATALOG.heroes.find((h) => h.id === 'soul-king')!;
    const crimsonLioness = DEFAULT_CATALOG.heroes.find((h) => h.id === 'crimson-lioness')!;
    const antiMagic = DEFAULT_CATALOG.heroes.find((h) => h.id === 'anti-magic-swordsman')!;

    const divine80 = resolveHeroBaseStats(soulKing, {
      level: 99,
      awakened: true,
      limitBreak: 0,
    });
    expect(divine80.isAwakened).toBe(false);
    expect(divine80.effectiveLevel).toBe(80);

    const secret80 = resolveHeroBaseStats(crimsonLioness, {
      level: 80,
      awakened: false,
      limitBreak: 0,
    });
    expect(secret80.isAwakened).toBe(false);
    expect(secret80.effectiveLevel).toBe(80);

    const mythicUnawk = resolveHeroBaseStats(antiMagic, {
      level: 80,
      awakened: false,
      limitBreak: 0,
    });
    expect(mythicUnawk.isAwakened).toBe(false);
    expect(mythicUnawk.effectiveLevel).toBe(60);

    const mythicAwk80 = resolveHeroBaseStats(antiMagic, {
      level: 80,
      awakened: true,
      limitBreak: 0,
    });
    expect(mythicAwk80.isAwakened).toBe(true);
    expect(mythicAwk80.effectiveLevel).toBe(80);

    // True endgame rarity ladder at Lv.80: Divine > Secret > Awakened Mythic
    expect(divine80.baseAtk).toBeGreaterThan(secret80.baseAtk);
    expect(secret80.baseAtk).toBeGreaterThan(mythicAwk80.baseAtk);
  });

  it('computes Pet + Pet Amulet multiplier from rollPercent, stars, shiny, and amulet boost + direct teamModifiers', () => {
    const tenTails = DEFAULT_CATALOG.pets.find((p) => p.id === 'ten-tails')!;
    const krampusAmulet = DEFAULT_CATALOG.petAmulets.find((a) => a.id === 'dark-krampus-amulet')!;

    const res = resolvePetEffectiveness(
      tenTails,
      {
        petId: tenTails.id,
        rollPercent: 125,
        stars: 5,
        shiny: true,
        amulet: { amuletId: krampusAmulet.id, rollGrade: 'S' },
      },
      krampusAmulet,
    );

    // 1.25 * 1.50 * 1.10 * 1.12 = 2.31
    expect(res.multiplier).toBeCloseTo(1.25 * 1.5 * 1.1 * 1.12, 3);
    // Team ATK = tenTails (24 * 2.31) + krampusAmulet direct atkPct (8)
    expect(res.teamBuffs.atkPct!).toBeCloseTo(24 * res.multiplier + 8, 2);
    expect(res.teamBuffs.critDmgPct!).toBeCloseTo(12, 2);
  });

  it('sanitizes negative and NaN customOverrides safely without producing NaN (Review Focus #5)', () => {
    const maw = DEFAULT_CATALOG.gear.find((g) => g.id === 'arsenal-horrors-maw')!;
    const stats = resolveGearStats(maw, {
      gearId: maw.id,
      rollGrade: 'A',
      upgradeLevel: 5,
      customOverrides: {
        atkFlat: -50,
        critChancePct: Number.NaN,
        critDmgPct: 99,
      },
    });

    expect(stats.atkFlat).toBe(0);
    expect(Number.isNaN(stats.critChancePct!)).toBe(false);
    expect(stats.critChancePct!).toBeGreaterThan(15);
    expect(stats.critDmgPct).toBe(99);
  });
});
