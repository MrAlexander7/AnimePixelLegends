import type {
  EquippedGear,
  EquippedHeroSlot,
  EquippedPet,
  GearDef,
  HeroDef,
  PetAmuletDef,
  PetDef,
  RollGrade,
  StatBlock,
} from '../types/game';

export const ROLL_GRADE_FACTOR: Record<RollGrade, number> = {
  D: 0.2,
  C: 0.4,
  B: 0.6,
  A: 0.8,
  S: 0.93,
  X: 1.0,
};

const STAT_KEYS: (keyof StatBlock)[] = [
  'atkFlat',
  'atkPct',
  'hpFlat',
  'hpPct',
  'defensePct',
  'critChancePct',
  'critDmgPct',
  'atkSpeedPct',
  'specialDmgPct',
  'energyGainPct',
  'dodgePct',
  'healingPct',
  'lifestealPct',
  'bossDmgPct',
];

export function addStatBlocks(a: StatBlock, b?: StatBlock | null, scaleB = 1): StatBlock {
  if (!b) return { ...a };
  const out: StatBlock = { ...a };
  for (const key of STAT_KEYS) {
    const bv = b[key];
    if (typeof bv === 'number' && Number.isFinite(bv)) {
      out[key] = (out[key] ?? 0) + bv * scaleB;
    }
  }
  return out;
}

export function resolveGearStats(gearDef: GearDef, equipped: EquippedGear): StatBlock {
  const r = ROLL_GRADE_FACTOR[equipped.rollGrade] ?? ROLL_GRADE_FACTOR.A;
  const lvl = Math.max(0, Math.min(10, Math.round(Number.isFinite(equipped.upgradeLevel) ? equipped.upgradeLevel : 0)));
  const u = lvl / 10;

  const stats: StatBlock = {};

  for (const key of STAT_KEYS) {
    const baseRange = gearDef.statRangesBase[key];
    if (!baseRange) continue;

    const [min0, max0] = baseRange;
    const baseRolled = min0 + (max0 - min0) * r;
    const max10Range = gearDef.statRangesMax10?.[key];

    if (max10Range) {
      const [min10, max10] = max10Range;
      const max10Rolled = min10 + (max10 - min10) * r;
      stats[key] = Math.max(0, baseRolled + (max10Rolled - baseRolled) * u);
    } else if (min0 === max0 && key === 'bossDmgPct') {
      // Fixed innate passive boss dmg tag
      stats[key] = Math.max(0, baseRolled);
    } else {
      // Standard +10% base stat per limit-break / upgrade step up to +10
      stats[key] = Math.max(0, baseRolled * (1 + 0.1 * lvl));
    }
  }

  if (equipped.customOverrides) {
    for (const key of STAT_KEYS) {
      const raw = equipped.customOverrides[key];
      if (typeof raw === 'number' && Number.isFinite(raw)) {
        stats[key] = Math.max(0, raw);
      }
    }
  }

  return stats;
}

export function isBornMaxForm(heroDef: Pick<HeroDef, 'rarity'>): boolean {
  return heroDef.rarity === 'Divine' || heroDef.rarity === 'Secret';
}

export function getHeroMaxLevel(
  heroDef: Pick<HeroDef, 'rarity' | 'canAwaken'> | null | undefined,
  awakened: boolean,
): number {
  if (!heroDef) return 60;
  if (isBornMaxForm(heroDef)) return 80;
  return heroDef.canAwaken && awakened ? 80 : 60;
}

export function resolveHeroBaseStats(
  heroDef: HeroDef,
  slot: Pick<EquippedHeroSlot, 'level' | 'awakened' | 'limitBreak'>,
): {
  baseAtk: number;
  baseHp: number;
  effectiveLevel: number;
  isAwakened: boolean;
} {
  const isAwakened = Boolean(heroDef.canAwaken && slot.awakened);
  const maxLevel = getHeroMaxLevel(heroDef, isAwakened);
  const rawLevel = Number.isFinite(slot.level) ? Math.round(slot.level) : maxLevel;
  const effectiveLevel = Math.max(1, Math.min(maxLevel, rawLevel));

  const levelMult =
    effectiveLevel <= 60
      ? 0.4 + 0.6 * (effectiveLevel / 60)
      : 1.0 + 0.015 * (effectiveLevel - 60);

  const bornFormMult =
    heroDef.rarity === 'Divine'
      ? 1.5
      : heroDef.rarity === 'Secret'
        ? 1.36
        : 1.0;
  const awakenMult = isAwakened ? 1.2 : bornFormMult;
  const lbSteps = Math.max(0, Math.min(5, Math.round(Number.isFinite(slot.limitBreak) ? slot.limitBreak : 0)));
  const lbMult = 1.0 + 0.1 * lbSteps;

  const extraAtkMult =
    isAwakened && heroDef.awakenedBonus?.extraAtkPct ? 1 + heroDef.awakenedBonus.extraAtkPct / 100 : 1;
  const extraHpMult =
    isAwakened && heroDef.awakenedBonus?.extraHpPct ? 1 + heroDef.awakenedBonus.extraHpPct / 100 : 1;

  return {
    baseAtk: heroDef.baseAtkAt60 * levelMult * awakenMult * lbMult * extraAtkMult,
    baseHp: heroDef.baseHpAt60 * levelMult * awakenMult * lbMult * extraHpMult,
    effectiveLevel,
    isAwakened,
  };
}

export function resolvePetEffectiveness(
  petDef: PetDef,
  equippedPet: EquippedPet,
  amuletDef: PetAmuletDef | null,
): {
  multiplier: number;
  teamBuffs: StatBlock;
  activeDpsFactor: number;
} {
  const clampedRoll = Math.max(
    75,
    Math.min(125, Number.isFinite(equippedPet.rollPercent) ? equippedPet.rollPercent : 100),
  );
  const clampedStars = Math.max(0, Math.min(5, Math.round(Number.isFinite(equippedPet.stars) ? equippedPet.stars : 0)));
  const shinyMult = equippedPet.shiny ? 1.1 : 1.0;
  const amuletBoostPct = amuletDef ? amuletDef.petStatMultiplierPct : 0;

  const multiplier = (clampedRoll / 100) * (1 + 0.1 * clampedStars) * shinyMult * (1 + amuletBoostPct / 100);

  let teamBuffs = addStatBlocks({}, petDef.teamBuffs, multiplier);

  if (amuletDef) {
    const amuletGradeMult = equippedPet.amulet?.rollGrade
      ? 0.85 + 0.15 * ROLL_GRADE_FACTOR[equippedPet.amulet.rollGrade]
      : 1.0;
    // Note: when exact standard amulet stats are defined without roll spread, S/X or default keeps full documented values; let's keep 1.0 unless customOverrides are supplied so documented amulet numbers match exact tooltip
    void amuletGradeMult;
    teamBuffs = addStatBlocks(teamBuffs, amuletDef.teamModifiers, 1.0);
  }

  if (equippedPet.amulet?.customOverrides) {
    for (const key of STAT_KEYS) {
      const raw = equippedPet.amulet.customOverrides[key];
      if (typeof raw === 'number' && Number.isFinite(raw)) {
        const baseAmuletVal = amuletDef?.teamModifiers[key] ?? 0;
        teamBuffs[key] = (teamBuffs[key] ?? 0) - baseAmuletVal + Math.max(0, raw);
      }
    }
  }

  return {
    multiplier,
    teamBuffs,
    activeDpsFactor: multiplier,
  };
}
