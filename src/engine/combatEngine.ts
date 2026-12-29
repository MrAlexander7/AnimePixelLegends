import type {
  BossDef,
  Element,
  GameCatalog,
  GearDef,
  HeroDef,
  StatBlock,
  StatusInfliction,
  SquadLoadout,
} from '../types/game';
import {
  addStatBlocks,
  resolveGearStats,
  resolveHeroBaseStats,
  resolvePetEffectiveness,
} from './statCalculator';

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
}

export interface SquadEvaluation {
  teamSustainedDps: number;
  practicalTotalBossDamage: number;
  frontlineSlotIndex: number | null;
  frontlineEhp: number;
  expectedSurvivalSec: number;
  survivesFullFight: boolean;
  practicalDamageFactor: number;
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

export function evaluateSquadAgainstBoss(
  squad: SquadLoadout,
  boss: BossDef,
  catalog: GameCatalog,
): SquadEvaluation {
  const safeDurationSec = Math.max(
    1,
    Number.isFinite(boss.durationSec) && boss.durationSec > 0 ? boss.durationSec : 120,
  );
  const heroMap = new Map(catalog.heroes.map((h) => [h.id, h]));
  const gearMap = new Map(catalog.gear.map((g) => [g.id, g]));
  const crestMap = new Map(catalog.crests.map((c) => [c.id, c]));
  const petMap = new Map(catalog.pets.map((p) => [p.id, p]));
  const amuletMap = new Map(catalog.petAmulets.map((a) => [a.id, a]));

  // Resolve Pet + Pet Amulet
  const petDef = squad.pet.petId ? (petMap.get(squad.pet.petId) ?? null) : null;
  const amuletDef = squad.pet.amulet?.amuletId
    ? (amuletMap.get(squad.pet.amulet.amuletId) ?? null)
    : null;
  const petResolved = petDef
    ? resolvePetEffectiveness(petDef, squad.pet, amuletDef)
    : { multiplier: 0, teamBuffs: {} as StatBlock, activeDpsFactor: 0 };

  // Pass 1: Prepare heroes, deduplicate same-ID gear passives, collect Team Auras & Statuses
  const preparedHeroes: (PreparedHero | null)[] = [null, null, null, null];
  let auraStats: StatBlock = { ...petResolved.teamBuffs };
  let squadDamageReductionPct = 0;
  let squadDamageTakenAmpPct = 0;
  let squadHealHpPerSecPct = petDef?.healTeamHpPerSecPct
    ? petDef.healTeamHpPerSecPct * petResolved.multiplier
    : 0;
  let squadHasWaveResurrect = false;

  const burnUptimes: number[] = [];
  const bleedUptimes: number[] = [];
  const controlUptimes: number[] = [];
  const armorBreaks: { pct: number; uptime: number }[] = [];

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
    // Deduplicate fixed innate passive bossDmgPct when two identical weapons are equipped on the same hero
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
    return {
      teamSustainedDps: 0,
      practicalTotalBossDamage: 0,
      frontlineSlotIndex: null,
      frontlineEhp: 0,
      expectedSurvivalSec: 0,
      survivesFullFight: false,
      practicalDamageFactor: 0,
      statusUptimes: {
        burn: 0,
        bleed: 0,
        armorBreakPct: 0,
        armorBreakUptime: 0,
        control: 0,
      },
      heroBreakdowns: [
        makeEmptyBreakdown(0),
        makeEmptyBreakdown(1),
        makeEmptyBreakdown(2),
        makeEmptyBreakdown(3),
      ],
      petDps: 0,
      petEffectivenessMult: petResolved.multiplier,
    };
  }

  const combineProb = (probs: number[]) =>
    probs.reduce((acc, p) => 1 - (1 - acc) * (1 - clamp01(p)), 0);

  const burnUptime = combineProb(burnUptimes);
  const bleedUptime = combineProb(bleedUptimes);
  const controlUptime = Math.min(0.65, combineProb(controlUptimes));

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

  // Pass 2 & 3: Compute Hero Final Stats, EHP, and Sustained DPS
  const effectiveBossArmor = Math.max(0, boss.baseArmor - weightedArmorBreakReduction * 0.9);
  const bossMitigationMult = (1 - effectiveBossArmor) * (1 + squadDamageTakenAmpPct / 100);
  const petEnergyRestoreBonus =
    petDef?.activeSkill.energyRestorePct
      ? ((petDef.activeSkill.energyRestorePct * petResolved.multiplier) /
          Math.max(5, petDef.activeSkill.intervalSec)) *
        0.04
      : 0;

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

  for (const ph of activeHeroes) {
    let totalStats = addStatBlocks({}, ph.rawGearStats);
    totalStats = addStatBlocks(totalStats, ph.crestStats);
    totalStats = addStatBlocks(totalStats, auraStats);

    const hpPct = totalStats.hpPct ?? 0;
    const flatHp = totalStats.hpFlat ?? 0;
    const finalHp = ph.baseHp * (1 + hpPct / 100) + flatHp * (1 + hpPct / 200);

    const finalDefPct = Math.min(
      80,
      ph.heroDef.baseDefPct + (totalStats.defensePct ?? 0) + squadDamageReductionPct,
    );
    const finalDodgePct = Math.min(60, totalStats.dodgePct ?? 0);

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

    // Offensive throughput
    const finalAtkSpeed = ph.heroDef.baseAtkSpeed * (1 + (totalStats.atkSpeedPct ?? 0) / 100);

    // Ramping ATK passives (e.g. Arsenal Horror's Maw)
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

    const totalAtkPct = (totalStats.atkPct ?? 0) + avgRampAtkPct;
    const flatAtk = totalStats.atkFlat ?? 0;
    const finalAtk = (ph.baseAtk + flatAtk * 1.45) * (1 + totalAtkPct / 100);

    const finalCritChancePct = Math.min(
      100,
      ph.heroDef.baseCritChancePct + (totalStats.critChancePct ?? 0),
    );
    const finalCritDmgPct = ph.heroDef.baseCritDmgPct + (totalStats.critDmgPct ?? 0);
    const critMult = 1 + (finalCritChancePct / 100) * (finalCritDmgPct / 100);

    const basicDps = finalAtk * finalAtkSpeed * critMult;

    const energyMult =
      1 + (totalStats.energyGainPct ?? 0) / 100 + petEnergyRestoreBonus;
    const ultCycleSec = ph.heroDef.ultCooldownSec / Math.max(0.5, energyMult);
    const specialMult = 1 + (totalStats.specialDmgPct ?? 0) / 100;
    const ultDps =
      (finalAtk * (ph.heroDef.ultMultiplierPct / 100) * specialMult * critMult) /
      ultCycleSec;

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
          gearActiveAndDotDps +=
            finalAtk * (st.dotAtkPerSecPct / 100) * st.uptimeContribution * specialMult;
        }
      }
    }
    for (const st of ph.heroStatuses) {
      if (st.dotAtkPerSecPct) {
        gearActiveAndDotDps +=
          finalAtk * (st.dotAtkPerSecPct / 100) * st.uptimeContribution;
      }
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
    const totalBossDmgMult = 1 + (innateBossDmg + (totalStats.bossDmgPct ?? 0)) / 100;

    const targetMult = elementMult * totalBossDmgMult * bossMitigationMult;
    const sustainedDps =
      (basicDps + ultDps + gearActiveAndDotDps) * conditionalMult * targetMult;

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
    };
  }

  // Select Frontline Tank
  const slot0Tank = tankMetas.find((m) => m.slotIndex === 0 && m.heroDef.role === 'Tank');
  const anyTanks = tankMetas.filter((m) => m.heroDef.role === 'Tank');
  const frontline =
    slot0Tank ??
    (anyTanks.length > 0
      ? anyTanks.reduce((best, cur) => (cur.ehp > best.ehp ? cur : best))
      : tankMetas[0]);

  const waveResurrectMult = squadHasWaveResurrect ? 1.65 : 1.0;
  const frontlineEhp = frontline.ehp * waveResurrectMult;

  const incomingElemMult = getIncomingElementPenalty(frontline.heroDef.element, boss.element);
  const mitigatedBossDps =
    boss.dpsPressure *
    incomingElemMult *
    (1 - controlUptime * 0.65) *
    (1 - frontline.finalDefPct / 100) *
    (1 - frontline.finalDodgePct / 100) *
    (1 - frontline.undyingDuty);

  const frontlineDps = breakdowns[frontline.slotIndex].sustainedDps;
  const lifestealHps = Math.min(
    frontline.finalHp * 0.06,
    frontlineDps * (frontline.lifestealPct / 100) * 0.08,
  );
  const teamHealHps =
    frontline.finalHp *
    (squadHealHpPerSecPct / 100) *
    (1 + frontline.healingPct / 100);

  const frontlinePoolHp = frontline.finalHp * frontline.selfReviveMult * waveResurrectMult;
  const netDrainPerSec = Math.max(1, mitigatedBossDps - (teamHealHps + lifestealHps));
  const rawSurvivalSec = frontlinePoolHp / netDrainPerSec;
  const expectedSurvivalSec = Math.min(safeDurationSec, rawSurvivalSec);
  const survivesFullFight = rawSurvivalSec >= safeDurationSec;

  const graceSec = survivesFullFight
    ? 0
    : Math.min(safeDurationSec - expectedSurvivalSec, 8);
  const practicalDamageFactor = survivesFullFight
    ? 1.0
    : Math.max(0.05, (expectedSurvivalSec + graceSec * 0.45) / safeDurationSec);

  // Pet Active DPS scales from average active hero ATK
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

  return {
    teamSustainedDps,
    practicalTotalBossDamage,
    frontlineSlotIndex: frontline.slotIndex,
    frontlineEhp,
    expectedSurvivalSec,
    survivesFullFight,
    practicalDamageFactor,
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
