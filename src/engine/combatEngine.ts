import { GUILD_SKILL_TIER_BUFFS, KITCHEN_FOODS_CATALOG } from '../data/accountBuffs';
import type {
  AccountBuffs,
  BossDef,
  Element,
  GameCatalog,
  GearDef,
  HeroDef,
  StatBlock,
  StatusInfliction,
  SquadLoadout,
  TeamUpDef,
} from '../types/game';
import {
  addStatBlocks,
  resolveGearStats,
  resolveHeroBaseStats,
  resolvePetEffectiveness,
} from './statCalculator';
import {
  type NearMissTeamUpSuggestion,
  resolveSquadTeamUps,
} from './teamUpEngine';

export interface HeroCombatBreakdown {
  slotIndex: number;
  heroId: string | null;
  displayName: string;
  finalAtk: number;
  finalHp: number;
  finalDefPct: number;
  finalDodgePct: number;
  finalCritChancePct: number;
  finalCritDmgPct: number;
  finalAtkSpeed: number;
  sustainedDps: number;
  basicDps: number;
  ultDps: number;
  gearActiveAndDotDps: number;
  ehp: number;
  elementMult: number;
  conditionalMult: number;
  duplicateGearWarning: boolean;
  isEligibleForMode?: boolean;
  activeTeamUpId?: string;
  overcapAtkBonusPct?: number;
  overcapHpBonusPct?: number;
}

export interface PvpArenaMetrics {
  arenaScore: number;
  opening10sBurst: number;
  firstUltSec: number;
  controlScore: number;
  antiHealActive: boolean;
}

export interface SquadEvaluation {
  teamSustainedDps: number;
  practicalTotalBossDamage: number;
  frontlineSlotIndex: number | null;
  frontlineEhp: number;
  mitigatedBossDpsOnFront: number;
  frontlineSafetyMult: number;
  expectedSurvivalSec: number;
  frontRowSurvivalSec: [number, number];
  survivesFullFight: boolean;
  practicalDamageFactor: number;
  estimatedKillTimeSec: number | null;
  canKillBeforeTimeout: boolean;
  ineligibleSlotIndices: number[];
  activeTeamUps: TeamUpDef[];
  perHeroTeamUp: Record<string, TeamUpDef>;
  nearMissTeamUps: NearMissTeamUpSuggestion[];
  worldBossBagsReached: number;
  nextWorldBossBagDamage: number | null;
  pvpMetrics?: PvpArenaMetrics;
  statusUptimes: {
    burn: number;
    bleed: number;
    armorBreakPct: number;
    armorBreakUptime: number;
    control: number;
  };
  heroBreakdowns: [
    HeroCombatBreakdown,
    HeroCombatBreakdown,
    HeroCombatBreakdown,
    HeroCombatBreakdown,
  ];
  petDps: number;
  petEffectivenessMult: number;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function getElementMultiplier(attacker: Element, defender: Element): number {
  if (
    (attacker === 'Fire' && defender === 'Nature') ||
    (attacker === 'Nature' && defender === 'Water') ||
    (attacker === 'Water' && defender === 'Fire')
  ) {
    return 1.25;
  }
  if (
    (attacker === 'Nature' && defender === 'Fire') ||
    (attacker === 'Water' && defender === 'Nature') ||
    (attacker === 'Fire' && defender === 'Water')
  ) {
    return 0.85;
  }
  if (
    (attacker === 'Light' && defender === 'Dark') ||
    (attacker === 'Dark' && defender === 'Light')
  ) {
    return 1.25;
  }
  return 1.0;
}

function getIncomingElementPenalty(tankElement: Element, bossElement: Element): number {
  if (
    (bossElement === 'Fire' && tankElement === 'Nature') ||
    (bossElement === 'Nature' && tankElement === 'Water') ||
    (bossElement === 'Water' && tankElement === 'Fire') ||
    (bossElement === 'Light' && tankElement === 'Dark') ||
    (bossElement === 'Dark' && tankElement === 'Light')
  ) {
    return 1.15;
  }
  if (
    (tankElement === 'Fire' && bossElement === 'Nature') ||
    (tankElement === 'Nature' && bossElement === 'Water') ||
    (tankElement === 'Water' && bossElement === 'Fire')
  ) {
    return 0.85;
  }
  return 1.0;
}

function makeEmptyBreakdown(slotIndex: number): HeroCombatBreakdown {
  return {
    slotIndex,
    heroId: null,
    displayName: 'Порожній слот',
    finalAtk: 0,
    finalHp: 0,
    finalDefPct: 0,
    finalDodgePct: 0,
    finalCritChancePct: 0,
    finalCritDmgPct: 0,
    finalAtkSpeed: 0,
    sustainedDps: 0,
    basicDps: 0,
    ultDps: 0,
    gearActiveAndDotDps: 0,
    ehp: 0,
    elementMult: 1,
    conditionalMult: 1,
    duplicateGearWarning: false,
    isEligibleForMode: true,
  };
}

interface PreparedHero {
  slotIndex: number;
  heroDef: HeroDef;
  displayName: string;
  baseAtk: number;
  baseHp: number;
  isAwakened: boolean;
  rawGearStats: StatBlock;
  crestStats: StatBlock;
  uniqueGearDefs: GearDef[];
  duplicateGearWarning: boolean;
  heroStatuses: StatusInfliction[];
}

interface CatalogLookupCache {
  heroMap: Map<string, HeroDef>;
  gearMap: Map<string, GearDef>;
  crestMap: Map<string, import('../types/game').CrestDef>;
  petMap: Map<string, import('../types/game').PetDef>;
  amuletMap: Map<string, import('../types/game').PetAmuletDef>;
}

const CATALOG_LOOKUP_CACHE = new WeakMap<GameCatalog, CatalogLookupCache>();

function getCatalogLookups(catalog: GameCatalog): CatalogLookupCache {
  let cached = CATALOG_LOOKUP_CACHE.get(catalog);
  if (!cached) {
    cached = {
      heroMap: new Map(catalog.heroes.map((h) => [h.id, h])),
      gearMap: new Map(catalog.gear.map((g) => [g.id, g])),
      crestMap: new Map(catalog.crests.map((c) => [c.id, c])),
      petMap: new Map(catalog.pets.map((p) => [p.id, p])),
      amuletMap: new Map(catalog.petAmulets.map((a) => [a.id, a])),
    };
    CATALOG_LOOKUP_CACHE.set(catalog, cached);
  }
  return cached;
}

export function evaluateSquadAgainstBoss(
  squad: SquadLoadout,
  boss: BossDef,
  catalog: GameCatalog,
  accountBuffs?: AccountBuffs,
): SquadEvaluation {
  const safeDurationSec = Math.max(
    1,
    Number.isFinite(boss.durationSec) && boss.durationSec > 0 ? boss.durationSec : 120,
  );
  const { heroMap, gearMap, crestMap, petMap, amuletMap } = getCatalogLookups(catalog);
  const immSet = new Set(boss.immunities ?? []);
  const healMult = boss.healingMultiplier ?? 1;

  // Resolve Pet + Pet Amulet
  const petDef = squad.pet.petId ? (petMap.get(squad.pet.petId) ?? null) : null;
  const amuletDef = squad.pet.amulet?.amuletId
    ? (amuletMap.get(squad.pet.amulet.amuletId) ?? null)
    : null;
  const petResolved = petDef
    ? resolvePetEffectiveness(petDef, squad.pet, amuletDef)
    : { multiplier: 0, teamBuffs: {} as StatBlock, activeDpsFactor: 0 };

  // Account Buffs (Kitchen Food + Guild Lv.75 Skills)
  const foodCatalog = catalog.kitchenFoods ?? KITCHEN_FOODS_CATALOG;
  const activeFood = accountBuffs?.kitchenFoodId
    ? (foodCatalog.find((f) => f.id === accountBuffs.kitchenFoodId) ?? null)
    : null;
  const guildBuff = GUILD_SKILL_TIER_BUFFS[accountBuffs?.guildSkillTier ?? 'None'];

  const breakdowns: [
    HeroCombatBreakdown,
    HeroCombatBreakdown,
    HeroCombatBreakdown,
    HeroCombatBreakdown,
  ] = [
    makeEmptyBreakdown(0),
    makeEmptyBreakdown(1),
    makeEmptyBreakdown(2),
    makeEmptyBreakdown(3),
  ];

  const ineligibleSlotIndices: number[] = [];
  const eligibleSlotHeroIds: (string | null)[] = [null, null, null, null];

  for (let i = 0; i < 4; i++) {
    const slot = squad.heroes[i];
    if (!slot?.heroId) continue;
    const heroDef = heroMap.get(slot.heroId);
    if (!heroDef) continue;

    if (boss.requiredCounterElement && heroDef.element !== boss.requiredCounterElement) {
      ineligibleSlotIndices.push(i);
      const { isAwakened } = resolveHeroBaseStats(heroDef, slot);
      const displayName =
        isAwakened && heroDef.awakenedName ? `${heroDef.awakenedName} (Awk)` : heroDef.name;
      breakdowns[i] = {
        ...makeEmptyBreakdown(i),
        heroId: heroDef.id,
        displayName,
        elementMult: 0,
        isEligibleForMode: false,
      };
    } else {
      eligibleSlotHeroIds[i] = heroDef.id;
    }
  }

  // Resolve active Team-Up bonds among eligible squad members
  const teamUpRes = resolveSquadTeamUps(eligibleSlotHeroIds, catalog.teamUps ?? []);

  // Pass 1: Prepare eligible heroes, deduplicate same-ID gear passives, collect Team Auras & Statuses
  const preparedHeroes: (PreparedHero | null)[] = [null, null, null, null];
  let auraStats: StatBlock = addStatBlocks(
    addStatBlocks({ ...petResolved.teamBuffs }, activeFood?.buffStats ?? {}),
    guildBuff.stats,
  );
  let squadDamageReductionPct = (activeFood?.damageReductionPct ?? 0) + guildBuff.damageReductionPct;
  let squadDamageTakenAmpPct = 0;
  let squadHealHpPerSecPct = petDef?.healTeamHpPerSecPct
    ? petDef.healTeamHpPerSecPct * petResolved.multiplier
    : 0;
  let squadHasWaveResurrect = false;

  const burnUptimes: number[] = [];
  const bleedUptimes: number[] = [];
  const controlUptimes: number[] = [];
  const armorBreaks: { pct: number; uptime: number }[] = [];
  let waveStartBossWeakenPct = 0;

  // Wave-start effects from active Team-Up bonds
  for (const bond of teamUpRes.activeTeamUps) {
    const w = bond.waveStartEffect;
    if (!w) continue;
    const cycleShare = Math.min(0.45, Math.max(0.16, w.durationSec / Math.max(20, safeDurationSec * 0.35)));
    if (w.type === 'ArmorBreak') {
      armorBreaks.push({ pct: w.valuePct, uptime: cycleShare });
    } else if (w.type === 'Bleed') {
      bleedUptimes.push(cycleShare);
    } else if (w.type === 'Weaken' || w.type === 'Slow') {
      waveStartBossWeakenPct = Math.min(18, waveStartBossWeakenPct + w.valuePct * cycleShare);
    }
  }

  if (petDef?.statusInflictions) {
    for (const st of petDef.statusInflictions) {
      if (st.type === 'Burn') burnUptimes.push(st.uptimeContribution);
      if (st.type === 'Bleed') bleedUptimes.push(st.uptimeContribution);
      if (st.type === 'Freeze' || st.type === 'TimeStop') controlUptimes.push(st.uptimeContribution);
      if (st.type === 'ArmorBreak' && st.armorBreakPct) {
        armorBreaks.push({ pct: st.armorBreakPct, uptime: st.uptimeContribution });
      }
    }
  }

  for (let i = 0; i < 4; i++) {
    if (!eligibleSlotHeroIds[i]) continue;
    const slot = squad.heroes[i];
    if (!slot?.heroId) continue;
    const heroDef = heroMap.get(slot.heroId);
    if (!heroDef) continue;

    const { baseAtk, baseHp, isAwakened } = resolveHeroBaseStats(heroDef, slot);
    const displayName =
      isAwakened && heroDef.awakenedName ? `${heroDef.awakenedName} (Awk)` : heroDef.name;

    const g0Eq = slot.gear[0];
    const g1Eq = slot.gear[1];
    const g0Def = g0Eq ? (gearMap.get(g0Eq.gearId) ?? null) : null;
    const g1Def = g1Eq ? (gearMap.get(g1Eq.gearId) ?? null) : null;

    let rawGearStats: StatBlock = {};
    if (g0Def && g0Eq) rawGearStats = addStatBlocks(rawGearStats, resolveGearStats(g0Def, g0Eq));
    if (g1Def && g1Eq) rawGearStats = addStatBlocks(rawGearStats, resolveGearStats(g1Def, g1Eq));

    const duplicateGearWarning = Boolean(g0Def && g1Def && g0Def.id === g1Def.id);
    if (
      duplicateGearWarning &&
      g1Def &&
      g1Eq &&
      g1Def.statRangesBase.bossDmgPct &&
      g1Def.statRangesBase.bossDmgPct[0] === g1Def.statRangesBase.bossDmgPct[1] &&
      g1Eq.customOverrides?.bossDmgPct === undefined
    ) {
      rawGearStats.bossDmgPct = Math.max(
        0,
        (rawGearStats.bossDmgPct ?? 0) - g1Def.statRangesBase.bossDmgPct[0],
      );
    }
    const uniqueGearDefs: GearDef[] = duplicateGearWarning
      ? g0Def
        ? [g0Def]
        : []
      : [g0Def, g1Def].filter((x): x is GearDef => x !== null);

    const crestDef = slot.crestId ? (crestMap.get(slot.crestId) ?? null) : null;
    const crestStats = crestDef ? crestDef.stats : {};

    // Collect hero auras
    const heroAuras = [
      heroDef.teamAura,
      isAwakened ? heroDef.awakenedBonus?.extraTeamAura : undefined,
      ...uniqueGearDefs.map((g) => g.teamAura),
    ];
    for (const aura of heroAuras) {
      if (!aura) continue;
      auraStats = addStatBlocks(auraStats, {
        atkPct: aura.atkPct,
        hpPct: aura.hpPct,
        atkSpeedPct: aura.atkSpeedPct,
        energyGainPct: aura.energyGainPct,
        bossDmgPct: aura.bossDmgPct,
      });
      squadDamageReductionPct += aura.damageReductionPct ?? 0;
      squadDamageTakenAmpPct += aura.damageTakenAmpPct ?? 0;
      squadHealHpPerSecPct += aura.healHpPerSecPct ?? 0;
    }

    for (const g of uniqueGearDefs) {
      if (g.survival?.waveResurrect) squadHasWaveResurrect = true;
    }

    const heroStatuses: StatusInfliction[] = [...(heroDef.statusInflictions ?? [])];
    if (isAwakened && heroDef.awakenedBonus?.extraStatus) {
      heroStatuses.push(heroDef.awakenedBonus.extraStatus);
    }

    const allSlotStatuses = [
      ...heroStatuses,
      ...uniqueGearDefs.flatMap((g) => g.statusInflictions ?? []),
    ];
    for (const st of allSlotStatuses) {
      if (st.type === 'Burn') burnUptimes.push(st.uptimeContribution);
      if (st.type === 'Bleed') bleedUptimes.push(st.uptimeContribution);
      if (st.type === 'Freeze' || st.type === 'TimeStop') controlUptimes.push(st.uptimeContribution);
      if (st.type === 'ArmorBreak' && st.armorBreakPct) {
        armorBreaks.push({ pct: st.armorBreakPct, uptime: st.uptimeContribution });
      }
    }

    preparedHeroes[i] = {
      slotIndex: i,
      heroDef,
      displayName,
      baseAtk,
      baseHp,
      isAwakened,
      rawGearStats,
      crestStats,
      uniqueGearDefs,
      duplicateGearWarning,
      heroStatuses,
    };
  }

  const activeHeroes = preparedHeroes.filter((h): h is PreparedHero => h !== null);
  if (activeHeroes.length === 0) {
    const firstMilestone = boss.lootBagMilestones?.[0]?.damage ?? null;
    return {
      teamSustainedDps: 0,
      practicalTotalBossDamage: 0,
      frontlineSlotIndex: null,
      frontlineEhp: 0,
      mitigatedBossDpsOnFront: 0,
      frontlineSafetyMult: 0,
      expectedSurvivalSec: 0,
      frontRowSurvivalSec: [0, 0],
      survivesFullFight: false,
      practicalDamageFactor: 0,
      estimatedKillTimeSec: null,
      canKillBeforeTimeout: false,
      ineligibleSlotIndices,
      activeTeamUps: [],
      perHeroTeamUp: {},
      nearMissTeamUps: teamUpRes.nearMissSuggestions,
      worldBossBagsReached: 0,
      nextWorldBossBagDamage: firstMilestone,
      ...(boss.mode === 'ArenaPvP'
        ? {
            pvpMetrics: {
              arenaScore: 0,
              opening10sBurst: 0,
              firstUltSec: 0,
              controlScore: 0,
              antiHealActive: false,
            },
          }
        : {}),
      statusUptimes: {
        burn: 0,
        bleed: 0,
        armorBreakPct: 0,
        armorBreakUptime: 0,
        control: 0,
      },
      heroBreakdowns: breakdowns,
      petDps: 0,
      petEffectivenessMult: petResolved.multiplier,
    };
  }

  const combineProb = (probs: number[]) =>
    probs.reduce((acc, p) => 1 - (1 - acc) * (1 - clamp01(p)), 0);

  const burnUptime = immSet.has('Burn') ? 0 : combineProb(burnUptimes);
  const bleedUptime = immSet.has('Bleed') ? 0 : combineProb(bleedUptimes);
  const controlUptime = immSet.has('Control') ? 0 : Math.min(0.65, combineProb(controlUptimes));

  // Non-stacking Armor Break resolution
  armorBreaks.sort((a, b) => b.pct - a.pct);
  let remWindow = 1.0;
  let weightedArmorBreakReduction = 0;
  let maxArmorBreakPct = 0;
  for (const ab of armorBreaks) {
    maxArmorBreakPct = Math.max(maxArmorBreakPct, ab.pct);
    const covered = remWindow * clamp01(ab.uptime);
    weightedArmorBreakReduction += covered * (ab.pct / 100);
    remWindow -= covered;
  }
  const armorBreakUptime = 1 - remWindow;

  // Pass 2 & 3: Compute Hero Final Stats, Overcap, Team-Up Bonus, EHP, and Sustained DPS
  const effectiveBossArmor = Math.max(0, boss.baseArmor - weightedArmorBreakReduction * 0.9);
  const shieldFactor = boss.shieldHpPct ? 1 / (1 + boss.shieldHpPct / 500) : 1;
  const bossMitigationMult =
    (1 - effectiveBossArmor) * (1 + squadDamageTakenAmpPct / 100) * shieldFactor;
  const petEnergyRestoreBonus =
    petDef?.activeSkill.energyRestorePct
      ? ((petDef.activeSkill.energyRestorePct * petResolved.multiplier) /
          Math.max(5, petDef.activeSkill.intervalSec)) *
        0.04
      : 0;

  interface TankCandidateMeta {
    slotIndex: number;
    heroDef: HeroDef;
    finalHp: number;
    finalDefPct: number;
    finalDodgePct: number;
    undyingDuty: number;
    selfReviveMult: number;
    healingPct: number;
    lifestealPct: number;
    ehp: number;
  }
  const tankMetas: TankCandidateMeta[] = [];
  const heroUltCycles: { slotIndex: number; ultCycleSec: number; ultOnceDmg: number }[] = [];

  for (const ph of activeHeroes) {
    const winningBond = teamUpRes.perHeroWinningTeamUp[ph.heroDef.id];
    let totalStats = addStatBlocks({}, ph.rawGearStats);
    totalStats = addStatBlocks(totalStats, ph.crestStats);
    totalStats = addStatBlocks(totalStats, auraStats);
    if (winningBond) {
      totalStats = addStatBlocks(totalStats, winningBond.bonusStats);
    }

    const bondDrPct = winningBond?.damageReductionPct ?? 0;
    const rawDefPct =
      ph.heroDef.baseDefPct + (totalStats.defensePct ?? 0) + squadDamageReductionPct + bondDrPct;
    const finalDefPct = Math.min(80, rawDefPct);

    const rawDodgePct = totalStats.dodgePct ?? 0;
    const finalDodgePct = Math.min(60, rawDodgePct);

    // Update 3.2 Overcap: +1% HP per 10% DEF over 80% or Dodge over 60% (up to +10%)
    const overcapHpBonusPct = Math.min(
      10,
      Math.floor(Math.max(0, rawDefPct - 80) / 10) +
        Math.floor(Math.max(0, rawDodgePct - 60) / 10),
    );

    const hpPct = (totalStats.hpPct ?? 0) + overcapHpBonusPct;
    const flatHp = totalStats.hpFlat ?? 0;
    const finalHp = ph.baseHp * (1 + hpPct / 100) + flatHp * (1 + hpPct / 200);

    let undyingDuty = 0;
    if (ph.heroDef.survival?.undyingDurationSec && ph.heroDef.survival.undyingCooldownSec) {
      undyingDuty +=
        ph.heroDef.survival.undyingDurationSec / ph.heroDef.survival.undyingCooldownSec;
    }
    for (const g of ph.uniqueGearDefs) {
      if (g.survival?.undyingDurationSec && g.survival.undyingCooldownSec) {
        undyingDuty += g.survival.undyingDurationSec / g.survival.undyingCooldownSec;
      }
    }
    undyingDuty = Math.min(0.45, undyingDuty);

    const selfReviveMult = ph.heroDef.survival?.selfRevive ? 1.35 : 1.0;
    const ehp =
      (finalHp * selfReviveMult) /
      Math.max(
        0.05,
        (1 - finalDefPct / 100) * (1 - finalDodgePct / 100) * (1 - undyingDuty),
      );

    tankMetas.push({
      slotIndex: ph.slotIndex,
      heroDef: ph.heroDef,
      finalHp,
      finalDefPct,
      finalDodgePct,
      undyingDuty,
      selfReviveMult,
      healingPct: totalStats.healingPct ?? 0,
      lifestealPct: totalStats.lifestealPct ?? 0,
      ehp,
    });

    // Offensive throughput + Update 3.2 Crit Overcap (+1% ATK per 10% Crit over 100%, up to +10%)
    const rawCritChancePct = ph.heroDef.baseCritChancePct + (totalStats.critChancePct ?? 0);
    const finalCritChancePct = Math.min(100, rawCritChancePct);
    const overcapAtkBonusPct = Math.min(10, Math.floor(Math.max(0, rawCritChancePct - 100) / 10));

    const finalAtkSpeed = ph.heroDef.baseAtkSpeed * (1 + (totalStats.atkSpeedPct ?? 0) / 100);

    let avgRampAtkPct = 0;
    for (const g of ph.uniqueGearDefs) {
      if (g.rampBonus) {
        const totalHits = Math.max(1, safeDurationSec * finalAtkSpeed);
        const hitsToCap = g.rampBonus.maxAtkPct / Math.max(0.1, g.rampBonus.atkPctPerHit);
        avgRampAtkPct +=
          totalHits <= hitsToCap
            ? (g.rampBonus.atkPctPerHit * totalHits) / 2
            : (g.rampBonus.maxAtkPct * (totalHits - hitsToCap / 2)) / totalHits;
      }
    }

    const totalAtkPct = (totalStats.atkPct ?? 0) + avgRampAtkPct + overcapAtkBonusPct;
    const flatAtk = totalStats.atkFlat ?? 0;
    const finalAtk = (ph.baseAtk + flatAtk * 1.45) * (1 + totalAtkPct / 100);

    const finalCritDmgPct = ph.heroDef.baseCritDmgPct + (totalStats.critDmgPct ?? 0);
    const critMult = 1 + (finalCritChancePct / 100) * (finalCritDmgPct / 100);

    const basicDps = finalAtk * finalAtkSpeed * critMult;

    const energyMult = 1 + (totalStats.energyGainPct ?? 0) / 100 + petEnergyRestoreBonus;
    const ultCycleSec = ph.heroDef.ultCooldownSec / Math.max(0.5, energyMult);
    const specialMult = 1 + (totalStats.specialDmgPct ?? 0) / 100;
    const ultOnceRaw = finalAtk * (ph.heroDef.ultMultiplierPct / 100) * specialMult * critMult;
    const ultDps = ultOnceRaw / ultCycleSec;

    let gearActiveAndDotDps = 0;
    for (const g of ph.uniqueGearDefs) {
      if (g.activeAbility?.atkMultiplierPct) {
        gearActiveAndDotDps +=
          (finalAtk *
            (g.activeAbility.atkMultiplierPct / 100) *
            specialMult *
            critMult) /
          Math.max(5, g.activeAbility.cooldownSec);
      }
      for (const st of g.statusInflictions ?? []) {
        if (st.dotAtkPerSecPct) {
          if (st.type === 'Burn' && immSet.has('Burn')) continue;
          if (st.type === 'Bleed' && immSet.has('Bleed')) continue;
          gearActiveAndDotDps +=
            finalAtk * (st.dotAtkPerSecPct / 100) * st.uptimeContribution * specialMult;
        }
      }
    }
    for (const st of ph.heroStatuses) {
      if (st.dotAtkPerSecPct) {
        if (st.type === 'Burn' && immSet.has('Burn')) continue;
        if (st.type === 'Bleed' && immSet.has('Bleed')) continue;
        gearActiveAndDotDps +=
          finalAtk * (st.dotAtkPerSecPct / 100) * st.uptimeContribution;
      }
    }
    if (
      winningBond?.waveStartEffect?.type === 'Bleed' &&
      !immSet.has('Bleed')
    ) {
      gearActiveAndDotDps +=
        finalAtk * (winningBond.waveStartEffect.valuePct / 100) * 0.25;
    }

    let conditionalMult = 1.0;
    for (const g of ph.uniqueGearDefs) {
      if (g.conditionalBonus) {
        const statusUp =
          g.conditionalBonus.requiresStatus === 'Burn' ? burnUptime : bleedUptime;
        conditionalMult += (g.conditionalBonus.dmgBonusPct / 100) * statusUp;
      }
    }

    const elementMult = getElementMultiplier(ph.heroDef.element, boss.element);
    const innateBossDmg =
      ph.heroDef.bossDamageBonusPct +
      (ph.isAwakened ? (ph.heroDef.awakenedBonus?.extraBossDmgPct ?? 0) : 0);
    const effectiveBossBonus =
      boss.mode === 'ArenaPvP'
        ? (totalStats.bossDmgPct ?? 0) * 0.15
        : innateBossDmg + (totalStats.bossDmgPct ?? 0);
    const totalBossDmgMult = 1 + effectiveBossBonus / 100;

    const targetMult = elementMult * totalBossDmgMult * bossMitigationMult;
    const sustainedDps =
      (basicDps + ultDps + gearActiveAndDotDps) * conditionalMult * targetMult;

    heroUltCycles.push({
      slotIndex: ph.slotIndex,
      ultCycleSec,
      ultOnceDmg: ultOnceRaw * conditionalMult * targetMult,
    });

    breakdowns[ph.slotIndex] = {
      slotIndex: ph.slotIndex,
      heroId: ph.heroDef.id,
      displayName: ph.displayName,
      finalAtk,
      finalHp,
      finalDefPct,
      finalDodgePct,
      finalCritChancePct,
      finalCritDmgPct,
      finalAtkSpeed,
      sustainedDps,
      basicDps: basicDps * conditionalMult * targetMult,
      ultDps: ultDps * conditionalMult * targetMult,
      gearActiveAndDotDps: gearActiveAndDotDps * conditionalMult * targetMult,
      ehp,
      elementMult,
      conditionalMult,
      duplicateGearWarning: ph.duplicateGearWarning,
      isEligibleForMode: true,
      activeTeamUpId: winningBond?.id,
      overcapAtkBonusPct,
      overcapHpBonusPct,
    };
  }

  // Front-2 / Back-2 Positioning Survival Resolution:
  // Enemies attack Front Row (Slots 0 & 1) first! A Tank sitting in Back Row (Slots 2 & 3)
  // does NOT tank while Front Row is occupied.
  const front0 = tankMetas.find((m) => m.slotIndex === 0) ?? null;
  const front1 = tankMetas.find((m) => m.slotIndex === 1) ?? null;
  const leadFront = front0 ?? front1 ?? tankMetas[0];
  const offFront = front0 && front1 ? front1 : null;

  const waveResurrectMult = squadHasWaveResurrect ? 1.65 : 1.0;
  const enragePressureMult = boss.enragePer10sPct
    ? 1 + (boss.enragePer10sPct / 100) * (safeDurationSec / 10) * 0.025
    : 1;
  const weakenMult = Math.max(0.75, 1 - waveStartBossWeakenPct / 100);
  const effectiveBossPressure = boss.dpsPressure * enragePressureMult * weakenMult;

  const calcSlotMitigatedDps = (meta: TankCandidateMeta, pressureShare: number): number => {
    const incomingElemMult = getIncomingElementPenalty(meta.heroDef.element, boss.element);
    return (
      effectiveBossPressure *
      pressureShare *
      incomingElemMult *
      (1 - controlUptime * 0.65) *
      (1 - meta.finalDefPct / 100) *
      (1 - meta.finalDodgePct / 100) *
      (1 - meta.undyingDuty)
    );
  };

  const calcSlotRawSurvival = (meta: TankCandidateMeta, pressureShare: number): number => {
    const mitigatedDps = calcSlotMitigatedDps(meta, pressureShare);

    const slotDps = breakdowns[meta.slotIndex].sustainedDps;
    const lifestealHps =
      Math.min(meta.finalHp * 0.06, slotDps * (meta.lifestealPct / 100) * 0.08) * healMult;
    const teamHealHps =
      meta.finalHp *
      (squadHealHpPerSecPct / 100) *
      (1 + meta.healingPct / 100) *
      healMult;

    const poolHp = meta.finalHp * meta.selfReviveMult * waveResurrectMult;
    const netDrain = Math.max(1, mitigatedDps - (teamHealHps + lifestealHps));
    return poolHp / netDrain;
  };

  let leadShare = 1.0;
  let offShare = 0;
  if (front0 && front1) {
    if (front0.heroDef.role === 'Tank' && front1.heroDef.role !== 'Tank') {
      // Main Tank in Slot 0 taunts primary hits; Slot 1 takes 20% cleave
      leadShare = 0.85;
      offShare = 0.25;
    } else if (front0.heroDef.role === 'Tank' && front1.heroDef.role === 'Tank') {
      leadShare = 0.62;
      offShare = 0.38;
    } else {
      // Non-tank in Slot 0 takes 70% direct focus, Slot 1 takes 30%
      leadShare = 0.7;
      offShare = 0.3;
    }
  }

  const rawLeadSurvival = calcSlotRawSurvival(leadFront, leadShare);
  const rawOffSurvival = offFront ? calcSlotRawSurvival(offFront, offShare) : 0;

  // Sequential vanguard durability: if Slot 1 is a Tank or durable Melee fighter, it extends frontline hold after Slot 0 falls
  const secondaryHoldBonusSec =
    offFront && offFront.heroDef.role === 'Tank'
      ? Math.min(safeDurationSec * 0.35, calcSlotRawSurvival(offFront, 1.0) * 0.45)
      : offFront && offFront.heroDef.attackType === 'Melee'
        ? Math.min(18, calcSlotRawSurvival(offFront, 1.0) * 0.2)
        : 0;

  const calcSlotSafetyCapacity = (meta: TankCandidateMeta, pressureShare: number): number => {
    const mitigatedDps = calcSlotMitigatedDps(meta, pressureShare);
    const slotDps = breakdowns[meta.slotIndex].sustainedDps;
    const lifestealHps =
      Math.min(meta.finalHp * 0.06, slotDps * (meta.lifestealPct / 100) * 0.08) * healMult;
    const teamHealHps =
      meta.finalHp *
      (squadHealHpPerSecPct / 100) *
      (1 + meta.healingPct / 100) *
      healMult;
    const poolHp = meta.finalHp * meta.selfReviveMult * waveResurrectMult;
    const totalCapacity = poolHp + (teamHealHps + lifestealHps) * safeDurationSec;
    const totalIncoming = Math.max(1, mitigatedDps * safeDurationSec);
    return totalCapacity / totalIncoming;
  };

  const mitigatedBossDpsOnFront = Math.round(calcSlotMitigatedDps(leadFront, leadShare));
  const combinedFrontRawSurvival = rawLeadSurvival + secondaryHoldBonusSec;
  const rawSafetyRatio =
    calcSlotSafetyCapacity(leadFront, leadShare) +
    (offFront && offFront.heroDef.role === 'Tank'
      ? calcSlotSafetyCapacity(offFront, 1.0) * 0.35
      : 0);
  const frontlineSafetyMult = Math.min(99, Math.round(rawSafetyRatio * 100) / 100);
  const expectedSurvivalSec = Math.min(safeDurationSec, combinedFrontRawSurvival);
  const survivesFullFight = combinedFrontRawSurvival >= safeDurationSec;

  const frontRowSurvivalSec: [number, number] = [
    front0 ? Math.min(safeDurationSec, calcSlotRawSurvival(front0, front1 ? leadShare : 1.0)) : 0,
    front1 ? Math.min(safeDurationSec, front0 ? rawOffSurvival : rawLeadSurvival) : 0,
  ];

  const frontlineEhp =
    leadFront.ehp * waveResurrectMult +
    (offFront && offFront.heroDef.role === 'Tank' ? offFront.ehp * waveResurrectMult * 0.4 : 0);

  const graceSec = survivesFullFight
    ? 0
    : Math.min(safeDurationSec - expectedSurvivalSec, 8);
  const practicalDamageFactor = survivesFullFight
    ? 1.0
    : Math.max(0.05, (expectedSurvivalSec + graceSec * 0.45) / safeDurationSec);

  // Pet Active DPS scales from average eligible hero ATK
  const avgHeroAtk =
    activeHeroes.reduce((sum, h) => sum + breakdowns[h.slotIndex].finalAtk, 0) /
    activeHeroes.length;
  const petDps =
    petDef?.activeSkill.atkMultiplierPct
      ? ((avgHeroAtk *
          (petDef.activeSkill.atkMultiplierPct / 100) *
          petResolved.activeDpsFactor) /
          Math.max(5, petDef.activeSkill.intervalSec)) *
        bossMitigationMult
      : 0;

  const teamSustainedDps =
    breakdowns.reduce((sum, b) => sum + b.sustainedDps, 0) + petDps;
  const practicalTotalBossDamage =
    teamSustainedDps * safeDurationSec * practicalDamageFactor;

  let estimatedKillTimeSec: number | null = null;
  let canKillBeforeTimeout = false;
  if (boss.targetHp && boss.targetHp > 0 && teamSustainedDps > 0) {
    const rawKillSec = boss.targetHp / teamSustainedDps;
    estimatedKillTimeSec = Math.round(rawKillSec * 10) / 10;
    canKillBeforeTimeout = rawKillSec <= expectedSurvivalSec && rawKillSec <= safeDurationSec;
  }

  // World Boss Loot Bag Milestones
  let worldBossBagsReached = 0;
  let nextWorldBossBagDamage: number | null = null;
  if (boss.lootBagMilestones && boss.lootBagMilestones.length > 0) {
    for (const m of boss.lootBagMilestones) {
      if (practicalTotalBossDamage >= m.damage) {
        worldBossBagsReached = Math.max(worldBossBagsReached, m.bags);
      } else if (nextWorldBossBagDamage === null) {
        nextWorldBossBagDamage = m.damage;
      }
    }
  }

  // Ranked Arena PvP Tactical Metrics
  let pvpMetrics: PvpArenaMetrics | undefined;
  if (boss.mode === 'ArenaPvP') {
    const firstUltSec =
      heroUltCycles.length > 0
        ? Math.round(Math.min(...heroUltCycles.map((u) => u.ultCycleSec)) * 10) / 10
        : 0;
    const opening10sBurst = Math.round(
      activeHeroes.reduce((sum, ph) => {
        const bd = breakdowns[ph.slotIndex];
        const uc = heroUltCycles.find((u) => u.slotIndex === ph.slotIndex)!;
        const fastUltWeight =
          uc.ultCycleSec <= 12
            ? 1 + (12 - uc.ultCycleSec) * 0.08
            : (10 / Math.max(10, uc.ultCycleSec)) * 0.7;
        return sum + bd.basicDps * 10 + uc.ultOnceDmg * fastUltWeight + bd.gearActiveAndDotDps * 10;
      }, 0) +
        petDps * 10,
    );
    const antiHealActive = activeHeroes.some((h) => Boolean(h.heroDef.hasAntiHeal));
    const energyLockCount = activeHeroes.filter((h) => Boolean(h.heroDef.hasEnergyLock)).length;
    const controlScore = Math.min(
      100,
      Math.round(controlUptime * 110 + energyLockCount * 24 + (antiHealActive ? 14 : 0)),
    );
    const speedFactor = firstUltSec > 0 ? Math.min(1.4, 13 / Math.max(6, firstUltSec)) : 1;
    const controlFactor = 1 + controlScore / 140 + (antiHealActive ? 0.1 : 0);
    const frontFactor = Math.min(1.45, 0.72 + frontlineEhp / 160_000) * practicalDamageFactor;
    const arenaScore = Math.round((opening10sBurst / 120) * speedFactor * controlFactor * frontFactor);

    pvpMetrics = {
      arenaScore,
      opening10sBurst,
      firstUltSec,
      controlScore,
      antiHealActive,
    };
  }

  return {
    teamSustainedDps,
    practicalTotalBossDamage,
    frontlineSlotIndex: leadFront.slotIndex,
    frontlineEhp,
    mitigatedBossDpsOnFront,
    frontlineSafetyMult,
    expectedSurvivalSec,
    frontRowSurvivalSec,
    survivesFullFight,
    practicalDamageFactor,
    estimatedKillTimeSec,
    canKillBeforeTimeout,
    ineligibleSlotIndices,
    activeTeamUps: teamUpRes.activeTeamUps,
    perHeroTeamUp: teamUpRes.perHeroWinningTeamUp,
    nearMissTeamUps: teamUpRes.nearMissSuggestions,
    worldBossBagsReached,
    nextWorldBossBagDamage,
    ...(pvpMetrics ? { pvpMetrics } : {}),
    statusUptimes: {
      burn: burnUptime,
      bleed: bleedUptime,
      armorBreakPct: maxArmorBreakPct,
      armorBreakUptime,
      control: controlUptime,
    },
    heroBreakdowns: breakdowns,
    petDps,
    petEffectivenessMult: petResolved.multiplier,
  };
}
