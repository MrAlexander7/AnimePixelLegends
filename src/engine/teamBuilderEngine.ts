import type {
  AccountBuffs,
  BossDef,
  CrestDef,
  Element,
  EquippedGear,
  EquippedHeroSlot,
  GameCatalog,
  GearDef,
  HeroDef,
  OwnedRoster,
  Rarity,
  SquadLoadout,
  TeamUpDef,
} from '../types/game';
import type { Locale } from '../i18n/types';
import {
  getElementLabel,
  localizeBoss,
  localizeHero,
  uaToRu,
} from '../i18n/catalogLocalizer';
import {
  evaluateSquadAgainstBoss,
  getElementMultiplier,
  type SquadEvaluation,
} from './combatEngine';
import {
  getHeroMaxLevel,
  isBornMaxForm,
  resolveHeroBaseStats,
} from './statCalculator';

export interface AutoBuildResult {
  squad: SquadLoadout;
  evaluation: SquadEvaluation;
  reasonsUa: string[];
  farmNextStepsUa: string[];
  missingElementWarningUa?: string;
}

const ELEMENT_UA: Record<Element, string> = {
  Fire: 'Вогонь',
  Water: 'Вода',
  Nature: 'Природа',
  Light: 'Світло',
  Dark: 'Темрява',
};

const TIER_WEIGHT: Record<string, number> = {
  'S+': 1.38,
  S: 1.24,
  A: 1.1,
  B: 0.98,
  C: 0.88,
  D: 0.8,
};

const CREST_MAX_ORDER: Record<'Legendary' | 'Mythic' | 'Secret', Set<Rarity>> = {
  Legendary: new Set<Rarity>(['Common', 'Rare', 'Epic', 'Legendary']),
  Mythic: new Set<Rarity>(['Common', 'Rare', 'Epic', 'Legendary', 'Mythic']),
  Secret: new Set<Rarity>(['Common', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Secret', 'Divine']),
};

function makeEmptyHeroSlot(): EquippedHeroSlot {
  return {
    heroId: null,
    level: 60,
    awakened: false,
    limitBreak: 0,
    gear: [null, null],
    crestId: null,
  };
}

function quickIndividualHeroScore(
  hero: HeroDef,
  awakened: boolean,
  boss: BossDef,
  limitBreak = 0,
): number {
  const isAwk = awakened && hero.canAwaken;
  const level = getHeroMaxLevel(hero, isAwk);
  const { baseAtk, baseHp } = resolveHeroBaseStats(hero, {
    level,
    awakened: isAwk,
    limitBreak,
  });

  const elemMult = getElementMultiplier(hero.element, boss.element);
  const tierMult = TIER_WEIGHT[hero.tier] ?? 1;
  const isPvp = boss.mode === 'ArenaPvP';

  if (hero.role === 'Tank') {
    const dr =
      (hero.teamAura?.damageReductionPct ?? 0) +
      (isAwk ? (hero.awakenedBonus?.extraTeamAura?.damageReductionPct ?? 0) : 0);
    const undyingBonus = hero.survival?.undyingDurationSec ? 1.2 : 1.0;
    return (baseHp / 10) * (1 + (hero.baseDefPct + dr) / 100) * tierMult * undyingBonus;
  }

  if (hero.role === 'Support') {
    const aura = hero.teamAura;
    const awkAura = isAwk ? hero.awakenedBonus?.extraTeamAura : undefined;
    const atkBuff = (aura?.atkPct ?? 0) + (awkAura?.atkPct ?? 0);
    const bossDmgBuff =
      ((aura?.bossDmgPct ?? 0) + (awkAura?.bossDmgPct ?? 0)) * (isPvp ? 0.25 : 1);
    const energyBuff = (aura?.energyGainPct ?? 0) + (awkAura?.energyGainPct ?? 0);
    const ampBuff = (aura?.damageTakenAmpPct ?? 0) + (awkAura?.damageTakenAmpPct ?? 0);
    const spdBuff = (aura?.atkSpeedPct ?? 0) + (awkAura?.atkSpeedPct ?? 0);
    const drBuff = (aura?.damageReductionPct ?? 0) + (awkAura?.damageReductionPct ?? 0);
    const healBuff =
      ((aura?.healHpPerSecPct ?? 0) + (awkAura?.healHpPerSecPct ?? 0)) *
      (boss.healingMultiplier ?? 1);
    const healWeight = boss.dpsPressure >= 1550 ? 34 : 20;
    const controlBonus =
      hero.statusInflictions?.some((s) => s.type === 'Freeze' || s.type === 'TimeStop')
        ? isPvp
          ? 145
          : 65
        : 0;
    return (
      (atkBuff * 15 +
        bossDmgBuff * 18 +
        energyBuff * 11 +
        ampBuff * 17 +
        spdBuff * 9 +
        drBuff * 7 +
        healBuff * healWeight +
        controlBonus +
        baseAtk * 0.32 * elemMult) *
      tierMult *
      (elemMult >= 1.2 ? 1.12 : 1)
    );
  }

  // DPS score
  const bossBonus = isPvp
    ? 1
    : 1 +
      (hero.bossDamageBonusPct + (isAwk ? (hero.awakenedBonus?.extraBossDmgPct ?? 0) : 0)) / 100;
  const pvpUtility = isPvp
    ? (hero.hasEnergyLock ? 1.22 : 1) *
      (hero.hasAntiHeal ? 1.16 : 1) *
      (hero.statusInflictions?.some((s) => s.type === 'TimeStop' || s.type === 'Freeze')
        ? 1.2
        : 1) *
      (16 / Math.max(12, hero.ultCooldownSec))
    : 1;

  return (
    baseAtk *
    hero.baseAtkSpeed *
    (1 + hero.ultMultiplierPct / 1200) *
    elemMult *
    bossBonus *
    tierMult *
    pvpUtility
  );
}

function frontlinePlacementPriority(hero: HeroDef, awakened: boolean): number {
  const isAwk = awakened && hero.canAwaken;
  const { baseHp } = resolveHeroBaseStats(hero, {
    level: getHeroMaxLevel(hero, isAwk),
    awakened: isAwk,
    limitBreak: 0,
  });
  const roleBase = hero.role === 'Tank' ? 100_000 : hero.attackType === 'Melee' ? 30_000 : 0;
  const supportPenalty = hero.role === 'Support' && hero.attackType === 'Ranged' ? -15_000 : 0;
  const survivalBonus =
    (hero.survival?.undyingDurationSec ? 4000 : 0) + (hero.survival?.selfRevive ? 2500 : 0);
  return roleBase + supportPenalty + survivalBonus + baseHp * (1 + hero.baseDefPct / 100);
}

function orderHeroesFrontToBack(
  heroes: HeroDef[],
  ownedRoster: OwnedRoster,
): [HeroDef | null, HeroDef | null, HeroDef | null, HeroDef | null] {
  const sorted = [...heroes].sort((a, b) => {
    const awkA = Boolean(ownedRoster.heroes[a.id]?.awakened);
    const awkB = Boolean(ownedRoster.heroes[b.id]?.awakened);
    return frontlinePlacementPriority(b, awkB) - frontlinePlacementPriority(a, awkA);
  });
  return [sorted[0] ?? null, sorted[1] ?? null, sorted[2] ?? null, sorted[3] ?? null];
}

function pickBestCrestForHero(
  hero: HeroDef,
  allowedCrests: CrestDef[],
  isPvp: boolean,
): string | null {
  if (allowedCrests.length === 0) return null;
  let best: CrestDef | null = null;
  let bestScore = -1;

  for (const c of allowedCrests) {
    const roleMatch = c.recommendedRoles.includes(hero.role) ? 1.5 : 0.7;
    let raw = 0;
    if (hero.role === 'Tank') {
      raw =
        (c.stats.hpPct ?? 0) * 2.2 +
        (c.stats.defensePct ?? 0) * 2.6 +
        (c.stats.dodgePct ?? 0) * 1.8 +
        (c.stats.healingPct ?? 0) * 1.1;
    } else if (hero.role === 'Support') {
      raw =
        (c.stats.energyGainPct ?? 0) * 2.6 +
        (c.stats.atkSpeedPct ?? 0) * 1.6 +
        (c.stats.hpPct ?? 0) * 1.3 +
        (c.stats.atkPct ?? 0) * 1.2;
    } else {
      raw =
        (c.stats.atkPct ?? 0) * 2.4 +
        (c.stats.critDmgPct ?? 0) * 1.3 +
        (c.stats.critChancePct ?? 0) * 1.8 +
        (c.stats.atkSpeedPct ?? 0) * (isPvp ? 2.1 : 1.5) +
        (c.stats.specialDmgPct ?? 0) * 1.4 +
        (c.stats.bossDmgPct ?? 0) * (isPvp ? 0.3 : 2.2) +
        (c.stats.energyGainPct ?? 0) * (isPvp ? 2.0 : 1.0);
    }
    const score = raw * roleMatch;
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best?.id ?? null;
}

function scoreGearForHero(
  gear: GearDef,
  hero: HeroDef,
  isLeadFront: boolean,
  hasSquadBurn: boolean,
  hasSquadBleed: boolean,
  boss: BossDef,
): number {
  const tierVal = TIER_WEIGHT[gear.tier] ?? 1;
  const isPvp = boss.mode === 'ArenaPvP';
  const imm = new Set(boss.immunities ?? []);

  if (hero.role === 'Tank' || (isLeadFront && boss.dpsPressure >= 1650 && hero.role !== 'DPS')) {
    const roleFit = gear.role === 'Tank' ? 2.2 : gear.role === 'Support' ? 1.1 : 0.45;
    const hp = gear.statRangesBase.hpFlat?.[1] ?? 0;
    const def = gear.statRangesBase.defensePct?.[1] ?? 0;
    const dodge = gear.statRangesBase.dodgePct?.[1] ?? 0;
    const auraScore =
      ((gear.teamAura?.damageReductionPct ?? 0) * 18 +
        (gear.teamAura?.atkPct ?? 0) * 10 +
        (gear.teamAura?.damageTakenAmpPct ?? 0) * 12) +
      (gear.survival?.waveResurrect ? 320 : 0) +
      (gear.survival?.undyingDurationSec ? 210 : 0);
    const statusUtility =
      gear.statusInflictions?.some((s) => s.type === 'Bleed' && !imm.has('Bleed')) ? 140 : 0;
    return (hp * 0.25 + def * 18 + dodge * 13 + auraScore + statusUtility) * roleFit * tierVal;
  }

  if (hero.role === 'Support') {
    const roleFit = gear.role === 'Support' ? 2.3 : gear.role === 'Tank' ? 1.0 : 0.55;
    const energy = gear.statRangesBase.energyGainPct?.[1] ?? 0;
    const heal = (gear.statRangesBase.healingPct?.[1] ?? 0) * (boss.healingMultiplier ?? 1);
    const aura =
      (gear.teamAura?.atkPct ?? 0) * 20 +
      (gear.teamAura?.energyGainPct ?? 0) * 18 +
      (gear.teamAura?.bossDmgPct ?? 0) * (isPvp ? 3 : 16) +
      (gear.teamAura?.damageTakenAmpPct ?? 0) * 20 +
      (gear.teamAura?.healHpPerSecPct ?? 0) * 55 * (boss.healingMultiplier ?? 1);
    const waveRes = gear.survival?.waveResurrect ? 260 : 0;
    return (energy * 14 + heal * 7 + aura + waveRes) * roleFit * tierVal;
  }

  // DPS gear scoring
  const roleFit = gear.role === 'DPS' ? 2.4 : gear.role === 'Support' ? 0.75 : 0.35;
  const atk = gear.statRangesBase.atkFlat?.[1] ?? 0;
  const crit = gear.statRangesBase.critChancePct?.[1] ?? 0;
  const cdmg = gear.statRangesBase.critDmgPct?.[1] ?? 0;
  const spd = gear.statRangesBase.atkSpeedPct?.[1] ?? 0;
  const spec = gear.statRangesBase.specialDmgPct?.[1] ?? 0;
  const bossDmg = (gear.statRangesBase.bossDmgPct?.[1] ?? 0) * (isPvp ? 0.2 : 1.0);
  const ramp = gear.rampBonus ? gear.rampBonus.maxAtkPct * (isPvp ? 3.5 : 8.5) : 0;
  const active = gear.activeAbility?.atkMultiplierPct
    ? (gear.activeAbility.atkMultiplierPct / Math.max(10, gear.activeAbility.cooldownSec)) * 9
    : 0;
  const ab = gear.statusInflictions?.some((s) => s.type === 'ArmorBreak') ? 190 : 0;

  let condBonus = 0;
  if (gear.conditionalBonus) {
    const req = gear.conditionalBonus.requiresStatus;
    const activeStatus =
      req === 'Burn'
        ? hasSquadBurn && !imm.has('Burn')
        : hasSquadBleed && !imm.has('Bleed');
    condBonus = activeStatus ? gear.conditionalBonus.dmgBonusPct * 9 : -120;
  }

  return (
    (atk * 2.6 + crit * 8 + cdmg * 3.4 + spd * 6 + spec * 4.2 + bossDmg * 13 + ramp + active + ab + condBonus) *
    roleFit *
    tierVal
  );
}

function buildEquippedSquadForTuple(
  orderedHeroes: [HeroDef | null, HeroDef | null, HeroDef | null, HeroDef | null],
  ownedRoster: OwnedRoster,
  boss: BossDef,
  gearPool: GearDef[],
  indivScores: Map<string, number>,
  allowedCrests: CrestDef[],
  bestPetId: string | null,
  bestAmuletId: string | null,
): SquadLoadout {
  const isPvp = boss.mode === 'ArenaPvP';
  const remainingCopies = new Map<string, number>();
  for (const g of gearPool) {
    if (ownedRoster.sandboxUnlimitedGear) {
      remainingCopies.set(g.id, 99);
    } else {
      const count = Math.max(0, Math.floor(ownedRoster.gearCopies[g.id] ?? 0));
      if (count > 0) remainingCopies.set(g.id, count);
    }
  }

  const hasHeroBurn = orderedHeroes.some((h) =>
    h?.statusInflictions?.some((s) => s.type === 'Burn'),
  );
  const hasHeroBleed = orderedHeroes.some((h) =>
    h?.statusInflictions?.some((s) => s.type === 'Bleed'),
  );
  const hasOwnedBleedGear = gearPool.some(
    (g) =>
      (remainingCopies.get(g.id) ?? 0) > 0 &&
      g.statusInflictions?.some((s) => s.type === 'Bleed'),
  );
  const hasSquadBurn = hasHeroBurn;
  const hasSquadBleed = hasHeroBleed || hasOwnedBleedGear;

  const slots: [EquippedHeroSlot, EquippedHeroSlot, EquippedHeroSlot, EquippedHeroSlot] = [
    makeEmptyHeroSlot(),
    makeEmptyHeroSlot(),
    makeEmptyHeroSlot(),
    makeEmptyHeroSlot(),
  ];

  // Populate base hero slots + crests
  for (let i = 0; i < 4; i++) {
    const h = orderedHeroes[i];
    if (!h) continue;
    const isAwk = Boolean(ownedRoster.heroes[h.id]?.awakened) && h.canAwaken;
    slots[i] = {
      heroId: h.id,
      level: getHeroMaxLevel(h, isAwk),
      awakened: isAwk,
      limitBreak: Math.max(0, Math.min(5, ownedRoster.heroes[h.id]?.limitBreak ?? 0)),
      gear: [null, null],
      crestId: pickBestCrestForHero(h, allowedCrests, isPvp),
    };
  }

  // Assign physical gear copies in priority order: Lead Tank -> Highest DPS -> Other DPS -> Supports
  const slotAssignmentOrder = [0, 1, 2, 3]
    .filter((idx) => orderedHeroes[idx] !== null)
    .sort((idxA, idxB) => {
      const hA = orderedHeroes[idxA]!;
      const hB = orderedHeroes[idxB]!;
      const prio = (h: HeroDef, idx: number) => {
        if (idx === 0 && h.role === 'Tank') return 1000;
        if (h.role === 'DPS') return 500 + (indivScores.get(h.id) ?? 0) * 0.01;
        if (h.role === 'Tank') return 300;
        return 200;
      };
      return prio(hB, idxB) - prio(hA, idxA);
    });

  for (const slotIdx of slotAssignmentOrder) {
    const h = orderedHeroes[slotIdx]!;
    let firstPickedId: string | null = null;

    for (const gearSlotIdx of [0, 1] as const) {
      let bestGear: GearDef | null = null;
      let bestScore = -Infinity;

      for (const g of gearPool) {
        const avail = remainingCopies.get(g.id) ?? 0;
        if (avail <= 0) continue;
        // Hard Update 3.2 Rule: NEVER assign two copies of the same gearId to a single hero
        if (firstPickedId !== null && g.id === firstPickedId) continue;

        const sc = scoreGearForHero(g, h, slotIdx === 0, hasSquadBurn, hasSquadBleed, boss);
        if (sc > bestScore) {
          bestScore = sc;
          bestGear = g;
        }
      }

      if (bestGear) {
        const eq: EquippedGear = {
          gearId: bestGear.id,
          rollGrade: ownedRoster.defaultGearGrade,
          upgradeLevel: ownedRoster.defaultGearLevel,
        };
        slots[slotIdx].gear[gearSlotIdx] = eq;
        remainingCopies.set(bestGear.id, (remainingCopies.get(bestGear.id) ?? 1) - 1);
        if (gearSlotIdx === 0) firstPickedId = bestGear.id;
      }
    }
  }

  return {
    id: 'auto-built-squad',
    name: `Автозбірка: ${boss.name}`,
    heroes: slots,
    pet: {
      petId: bestPetId,
      rollPercent: 110,
      stars: 2,
      shiny: false,
      amulet: bestAmuletId
        ? {
            amuletId: bestAmuletId,
            rollGrade: ownedRoster.defaultGearGrade,
          }
        : null,
    },
  };
}

function fastAnalyticalTupleScore(
  tuple: HeroDef[],
  indivScores: Map<string, number>,
  teamUps: TeamUpDef[],
  boss: BossDef,
): number {
  let sum = 0;
  let tankCount = 0;
  let supportCount = 0;
  let dpsCount = 0;
  const idSet = new Set<string>();

  for (const h of tuple) {
    idSet.add(h.id);
    sum += indivScores.get(h.id) ?? 0;
    if (h.role === 'Tank') tankCount++;
    else if (h.role === 'Support') supportCount++;
    else dpsCount++;
  }

  // Team-Up bond bonus (respecting single highest atkPct bond per hero)
  const bestBondAtkByHero = new Map<string, number>();
  for (const bond of teamUps) {
    if (bond.heroIds.every((id) => idSet.has(id))) {
      const atkPct = bond.bonusStats.atkPct ?? 0;
      const drBonus = bond.damageReductionPct ?? 0;
      for (const hid of bond.heroIds) {
        const cur = bestBondAtkByHero.get(hid) ?? 0;
        const val = atkPct + drBonus * 0.4;
        if (val > cur) bestBondAtkByHero.set(hid, val);
      }
    }
  }

  const heroById = new Map(tuple.map((h) => [h.id, h]));
  let bondBonus = 0;
  for (const [hid, pct] of bestBondAtkByHero.entries()) {
    const h = heroById.get(hid);
    const baseScore = indivScores.get(hid) ?? 200;
    const roleOffenseScale = h?.role === 'DPS' ? 1.0 : h?.role === 'Tank' ? 0.35 : 0.25;
    bondBonus += baseScore * roleOffenseScale * (pct / 100) * 1.1;
  }

  // Role composition balance bonus
  let balanceMult = 1.0;
  if (tankCount === 1) balanceMult += 0.24;
  else if (tankCount === 2) balanceMult += boss.dpsPressure >= 1650 ? 0.16 : -0.05;
  else if (tankCount === 0) balanceMult -= boss.dpsPressure >= 1350 ? 0.22 : 0.05;

  if (supportCount === 1) balanceMult += 0.18;
  else if (supportCount >= 2) balanceMult -= 0.12;

  if (dpsCount >= 2) balanceMult += 0.15;
  else if (dpsCount === 0) balanceMult -= 0.45;

  return (sum + bondBonus) * balanceMult;
}

export function autoBuildBestTeam(
  ownedRoster: OwnedRoster,
  boss: BossDef,
  catalog: GameCatalog,
  accountBuffs?: AccountBuffs,
  locale: Locale = 'ua',
): AutoBuildResult {
  const tx = (ua: string, en: string, ru?: string) =>
    locale === 'en' ? en : locale === 'ru' ? (ru ?? uaToRu(ua)) : ua;
  const bossLoc = localizeBoss(boss, locale);
  const teamUps = catalog.teamUps ?? [];
  const allowedRarities = CREST_MAX_ORDER[ownedRoster.targetCrestTier] ?? CREST_MAX_ORDER.Mythic;
  const allowedCrests = catalog.crests.filter((c) => allowedRarities.has(c.rarity));

  // Filter owned & mode-eligible heroes
  const ownedHeroes = catalog.heroes.filter((h) => Boolean(ownedRoster.heroes[h.id]?.owned));
  const eligibleHeroes = boss.requiredCounterElement
    ? ownedHeroes.filter((h) => h.element === boss.requiredCounterElement)
    : ownedHeroes;

  let missingElementWarningUa: string | undefined;
  if (boss.requiredCounterElement && eligibleHeroes.length < 4) {
    const reqEl = getElementLabel(boss.requiredCounterElement, locale);
    missingElementWarningUa =
      eligibleHeroes.length === 0
        ? tx(
            `Домен «${boss.nameUa}» пускає ТІЛЬКИ героїв стихії ${ELEMENT_UA[boss.requiredCounterElement]} (${boss.requiredCounterElement}), але в «Моєму Боксі» не відмічено жодного героя цієї стихії.`,
            `Domain "${bossLoc.name}" allows ONLY ${reqEl} heroes, but no ${reqEl} heroes are selected in My Box.`,
            `Домен «${bossLoc.name}» пускает ТОЛЬКО героев стихии ${reqEl} (${boss.requiredCounterElement}), но в «Моём Боксе» не отмечено ни одного героя этой стихии.`,
          )
        : tx(
            `Домен «${boss.nameUa}» пускає ТІЛЬКИ стихію ${ELEMENT_UA[boss.requiredCounterElement]} (${boss.requiredCounterElement}). У вашому боксі знайдено ${eligibleHeroes.length} із 4 героїв цієї стихії — решта слотів залишені порожніми без штрафних стихій.`,
            `Domain "${bossLoc.name}" allows ONLY ${reqEl}. Found ${eligibleHeroes.length} of 4 heroes in your box — remaining slots left empty.`,
            `Домен «${bossLoc.name}» пускает ТОЛЬКО стихию ${reqEl} (${boss.requiredCounterElement}). В вашем боксе найдено ${eligibleHeroes.length} из 4 героев этой стихии — остальные слоты оставлены пустыми.`,
          );
  }

  // Pre-pick best owned Pet & Amulet quickly
  const ownedPets = catalog.pets.filter((p) => Boolean(ownedRoster.ownedPets[p.id]));
  const ownedAmulets = catalog.petAmulets.filter((a) => Boolean(ownedRoster.ownedAmulets[a.id]));
  const bestPet =
    ownedPets.sort(
      (a, b) => (TIER_WEIGHT[b.tier] ?? 1) - (TIER_WEIGHT[a.tier] ?? 1),
    )[0] ?? null;
  const bestAmulet =
    ownedAmulets.sort((a, b) => b.petStatMultiplierPct - a.petStatMultiplierPct)[0] ?? null;

  // Empty eligible pool fast exit
  if (eligibleHeroes.length === 0) {
    const emptySquad: SquadLoadout = {
      id: 'auto-built-squad',
      name: tx(`Автозбірка: ${boss.name}`, `Auto-Build: ${boss.name}`, `Автосборка: ${boss.name}`),
      heroes: [
        makeEmptyHeroSlot(),
        makeEmptyHeroSlot(),
        makeEmptyHeroSlot(),
        makeEmptyHeroSlot(),
      ],
      pet: {
        petId: bestPet?.id ?? null,
        rollPercent: 110,
        stars: 2,
        shiny: false,
        amulet:
          bestPet && bestAmulet
            ? { amuletId: bestAmulet.id, rollGrade: ownedRoster.defaultGearGrade }
            : null,
      },
    };
    const evaluation = evaluateSquadAgainstBoss(emptySquad, boss, catalog, accountBuffs);
    const recommendedStarters = boss.requiredCounterElement
      ? catalog.heroes
          .filter((h) => h.element === boss.requiredCounterElement && (h.rarity === 'Rare' || h.rarity === 'Epic' || h.rarity === 'Legendary'))
          .slice(0, 3)
          .map((h) => h.name)
          .join(', ')
      : 'Checkered Swordsman, Bamboo Demon Girl, Shield Guardian';

    return {
      squad: emptySquad,
      evaluation,
      reasonsUa: [
        missingElementWarningUa ??
          tx(
            'У «Моєму Боксі» поки не вибрано жодного героя.',
            'No heroes selected in My Box yet.',
            'В «Моём Боксе» пока не выбрано ни одного героя.',
          ),
      ],
      farmNextStepsUa: [
        tx(
          `Відмітьте наявних героїв у вкладці «Мій Бокс» або вибийте базових героїв під цей режим (${recommendedStarters}).`,
          `Mark your owned heroes in My Box or summon starter units for this mode (${recommendedStarters}).`,
          `Отметьте имеющихся героев во вкладке «Мой Бокс» или выбейте базовых героев под этот режим (${recommendedStarters}).`,
        ),
        tx(
          'Увімкніть швидкий пресет «Відмітити F2P Rare–Legendary» для миттєвого стартового розрахунку.',
          'Click the "Mark F2P Rare–Legendary" quick preset for an instant starter calculation.',
          'Включите быстрый пресет «Отметить F2P Rare–Legendary» для мгновенного стартового расчёта.',
        ),
        tx(
          'Додайте наявне спорядження або увімкніть режим «Пісочниця без ліміту копій» для тестування ендгейм-білдів.',
          'Add your owned gear or enable "Sandbox unlimited copies" to test endgame builds.',
          'Добавьте имеющееся снаряжение или включите режим «Песочница без лимита копий» для теста эндгейм-билдов.',
        ),
      ],
      ...(missingElementWarningUa ? { missingElementWarningUa } : {}),
    };
  }

  // Compute individual hero scores
  const indivScores = new Map<string, number>();
  for (const h of eligibleHeroes) {
    indivScores.set(
      h.id,
      quickIndividualHeroScore(
        h,
        Boolean(ownedRoster.heroes[h.id]?.awakened),
        boss,
        ownedRoster.heroes[h.id]?.limitBreak ?? 0,
      ),
    );
  }

  // Generate candidate tuples
  const candidateTuples: HeroDef[][] = [];
  if (eligibleHeroes.length <= 4) {
    candidateTuples.push([...eligibleHeroes]);
  } else {
    const byScore = [...eligibleHeroes].sort(
      (a, b) => (indivScores.get(b.id) ?? 0) - (indivScores.get(a.id) ?? 0),
    );
    const topDps = byScore.filter((h) => h.role === 'DPS').slice(0, 6);
    const topTanks = byScore.filter((h) => h.role === 'Tank').slice(0, 2);
    const topSupports = byScore.filter((h) => h.role === 'Support').slice(0, 3);

    const coreMap = new Map<string, HeroDef>();
    for (const h of [...topDps, ...topTanks, ...topSupports]) {
      coreMap.set(h.id, h);
    }
    for (const h of byScore) {
      if (coreMap.size >= 11) break;
      coreMap.set(h.id, h);
    }
    const coreList = Array.from(coreMap.values());

    const seenKeys = new Set<string>();
    const addTuple = (arr: HeroDef[]) => {
      if (arr.length !== 4) return;
      const key = arr
        .map((x) => x.id)
        .sort()
        .join('|');
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        candidateTuples.push(arr);
      }
    };

    // All 4-combinations of coreList (at most C(11, 4) = 330 tuples -> <1.5ms)
    const n = coreList.length;
    for (let i = 0; i < n - 3; i++) {
      for (let j = i + 1; j < n - 2; j++) {
        for (let k = j + 1; k < n - 1; k++) {
          for (let l = k + 1; l < n; l++) {
            addTuple([coreList[i], coreList[j], coreList[k], coreList[l]]);
          }
        }
      }
    }

    // Explicitly inject complete owned & eligible Team-Up duos/trios paired with best complements
    const eligibleMap = new Map(eligibleHeroes.map((h) => [h.id, h]));
    const completeOwnedBonds = teamUps.filter((b) =>
      b.heroIds.every((id) => eligibleMap.has(id)),
    );

    const complementPool = [
      ...topTanks.slice(0, 1),
      ...topSupports.slice(0, 1),
      ...topDps.slice(0, 2),
    ];

    for (const bond of completeOwnedBonds) {
      const bondHeroes = bond.heroIds.map((id) => eligibleMap.get(id)!);
      const remNeeded = 4 - bondHeroes.length;
      if (remNeeded === 1) {
        for (const comp of complementPool) {
          if (!bondHeroes.some((bh) => bh.id === comp.id)) {
            addTuple([...bondHeroes, comp]);
          }
        }
      } else if (remNeeded === 2) {
        const comps = complementPool.filter((c) => !bondHeroes.some((bh) => bh.id === c.id));
        for (let a = 0; a < comps.length - 1; a++) {
          for (let b = a + 1; b < comps.length; b++) {
            addTuple([...bondHeroes, comps[a], comps[b]]);
          }
        }
      }
    }
  }

  // Pre-filter owned gear pool once and trim by tier so Stage 2 runs in < 10ms even with 128 items unlocked
  const ownedGearRaw = catalog.gear.filter((g) =>
    ownedRoster.sandboxUnlimitedGear ? true : (ownedRoster.gearCopies[g.id] ?? 0) > 0,
  );
  const sortByTierDesc = (a: GearDef, b: GearDef) =>
    (TIER_WEIGHT[b.tier] ?? 1) - (TIER_WEIGHT[a.tier] ?? 1);
  const trimmedGearPool: GearDef[] =
    ownedGearRaw.length <= 18
      ? ownedGearRaw
      : [
          ...ownedGearRaw.filter((g) => g.role === 'DPS').sort(sortByTierDesc).slice(0, 8),
          ...ownedGearRaw.filter((g) => g.role === 'Tank').sort(sortByTierDesc).slice(0, 5),
          ...ownedGearRaw.filter((g) => g.role === 'Support').sort(sortByTierDesc).slice(0, 5),
        ];

  // Stage 1: Schwartzian transform O(N) scoring -> keep Top 6 finalists
  const finalists = candidateTuples
    .map((tuple) => ({
      tuple,
      score: fastAnalyticalTupleScore(tuple, indivScores, teamUps, boss),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((x) => x.tuple);

  // Stage 2: Build full equipped squads and evaluate exact combat engine performance
  let bestSquad: SquadLoadout | null = null;
  let bestEval: SquadEvaluation | null = null;
  let bestObjective = -Infinity;

  for (const tuple of finalists) {
    const ordered = orderHeroesFrontToBack(tuple, ownedRoster);
    const candidateSquad = buildEquippedSquadForTuple(
      ordered,
      ownedRoster,
      boss,
      trimmedGearPool,
      indivScores,
      allowedCrests,
      bestPet?.id ?? null,
      bestPet && bestAmulet ? bestAmulet.id : null,
    );
    const ev = evaluateSquadAgainstBoss(candidateSquad, boss, catalog, accountBuffs);
    const objective =
      boss.mode === 'ArenaPvP'
        ? (ev.pvpMetrics?.arenaScore ?? 0) * 1000 + ev.practicalTotalBossDamage * 0.01
        : ev.practicalTotalBossDamage;

    if (objective > bestObjective) {
      bestObjective = objective;
      bestSquad = candidateSquad;
      bestEval = ev;
    }
  }

  // Fine-tune among Top 3 owned Pets & Top 2 owned Amulets on winning squad
  const topPets = ownedPets.slice(0, 3);
  if (bestSquad && bestEval && topPets.length > 1) {
    for (const p of topPets) {
      if (p.id === bestSquad.pet.petId) continue;
      const testSquad: SquadLoadout = {
        ...bestSquad,
        pet: { ...bestSquad.pet, petId: p.id },
      };
      const ev = evaluateSquadAgainstBoss(testSquad, boss, catalog, accountBuffs);
      const obj =
        boss.mode === 'ArenaPvP'
          ? (ev.pvpMetrics?.arenaScore ?? 0) * 1000 + ev.practicalTotalBossDamage * 0.01
          : ev.practicalTotalBossDamage;
      if (obj > bestObjective) {
        bestObjective = obj;
        bestSquad = testSquad;
        bestEval = ev;
      }
    }
  }

  const topAmulets = ownedAmulets.slice(0, 2);
  if (bestSquad && bestEval && bestSquad.pet.petId && topAmulets.length > 1) {
    for (const a of topAmulets) {
      if (a.id === bestSquad.pet.amulet?.amuletId) continue;
      const testSquad: SquadLoadout = {
        ...bestSquad,
        pet: {
          ...bestSquad.pet,
          amulet: { amuletId: a.id, rollGrade: ownedRoster.defaultGearGrade },
        },
      };
      const ev = evaluateSquadAgainstBoss(testSquad, boss, catalog, accountBuffs);
      const obj =
        boss.mode === 'ArenaPvP'
          ? (ev.pvpMetrics?.arenaScore ?? 0) * 1000 + ev.practicalTotalBossDamage * 0.01
          : ev.practicalTotalBossDamage;
      if (obj > bestObjective) {
        bestObjective = obj;
        bestSquad = testSquad;
        bestEval = ev;
      }
    }
  }

  const objectiveOf = (ev: SquadEvaluation): number =>
    boss.mode === 'ArenaPvP'
      ? (ev.pvpMetrics?.arenaScore ?? 0) * 1000 + ev.practicalTotalBossDamage * 0.01
      : ev.practicalTotalBossDamage;

  // Stage 3a: hero-swap local search with exact combat evaluation (always tests every owned Divine/Secret hero)
  if (bestSquad && bestEval && eligibleHeroes.length > 4) {
    const heroById = new Map(eligibleHeroes.map((h) => [h.id, h]));
    let current = bestSquad.heroes.map((s) => (s.heroId ? (heroById.get(s.heroId) ?? null) : null));
    if (current.every((h): h is HeroDef => h !== null)) {
      const notInSquad = eligibleHeroes.filter((h) => !current.some((c) => c?.id === h.id));
      const highRarity = notInSquad
        .filter((h) => isBornMaxForm(h))
        .sort((a, b) => (indivScores.get(b.id) ?? 0) - (indivScores.get(a.id) ?? 0));
      const others = notInSquad
        .filter((h) => !isBornMaxForm(h))
        .sort((a, b) => (indivScores.get(b.id) ?? 0) - (indivScores.get(a.id) ?? 0));
      const swapPool = [...highRarity, ...others].slice(0, 8);

      for (let slotIdx = 0; slotIdx < 4; slotIdx++) {
        for (const cand of swapPool) {
          if (current.some((c) => c?.id === cand.id)) continue;
          const tuple = current.map((h, i) => (i === slotIdx ? cand : h)) as HeroDef[];
          const built = buildEquippedSquadForTuple(
            orderHeroesFrontToBack(tuple, ownedRoster),
            ownedRoster,
            boss,
            trimmedGearPool,
            indivScores,
            allowedCrests,
            bestSquad.pet.petId,
            bestSquad.pet.amulet?.amuletId ?? null,
          );
          built.pet = { ...bestSquad.pet };
          const ev = evaluateSquadAgainstBoss(built, boss, catalog, accountBuffs);
          const obj = objectiveOf(ev);
          if (obj > bestObjective * 1.001) {
            bestObjective = obj;
            bestSquad = built;
            bestEval = ev;
            current = tuple;
          }
        }
      }
    }
  }

  // Stage 3b: exact crest refinement over role-compatible allowed crests (runs before gear hill-climb so gear optimizes against final crests)
  if (bestSquad && bestEval) {
    for (let h = 0; h < 4; h++) {
      const slotHeroId = bestSquad.heroes[h].heroId;
      if (!slotHeroId) continue;
      const slotHero = catalog.heroes.find((x) => x.id === slotHeroId);
      if (!slotHero) continue;
      const roleCrests = allowedCrests
        .filter((c) => c.recommendedRoles.includes(slotHero.role))
        .slice(0, 4);
      let crestBest: { squad: SquadLoadout; ev: SquadEvaluation; obj: number } | null = null;
      for (const c of roleCrests) {
        if (bestSquad.heroes[h].crestId === c.id) continue;
        const next: SquadLoadout = JSON.parse(JSON.stringify(bestSquad));
        next.heroes[h].crestId = c.id;
        const ev = evaluateSquadAgainstBoss(next, boss, catalog, accountBuffs);
        const obj = objectiveOf(ev);
        if (obj > (crestBest?.obj ?? bestObjective * 1.002)) {
          crestBest = { squad: next, ev, obj };
        }
      }
      if (crestBest) {
        bestSquad = crestBest.squad;
        bestEval = crestBest.ev;
        bestObjective = crestBest.obj;
      }
    }

    // Stage 3c: exact gear hill-climb over owned items (keep role-compatible gear when available)
    const gearCandidates = ownedRoster.sandboxUnlimitedGear ? trimmedGearPool : ownedGearRaw;
    for (let pass = 0; pass < 3; pass++) {
      let improved = false;
      for (let h = 0; h < 4; h++) {
        const slotHeroId = bestSquad.heroes[h].heroId;
        if (!slotHeroId) continue;
        const slotHero = catalog.heroes.find((x) => x.id === slotHeroId);
        if (!slotHero) continue;

        const usedAll = new Map<string, number>();
        for (const s of bestSquad.heroes) {
          for (const g of s.gear) if (g) usedAll.set(g.gearId, (usedAll.get(g.gearId) ?? 0) + 1);
        }
        const equippedRoleMatchCount = bestSquad.heroes[h].gear.filter((eq) => {
          if (!eq) return false;
          const gd = catalog.gear.find((x) => x.id === eq.gearId);
          return Boolean(gd?.recommendedRoles.includes(slotHero.role));
        }).length;
        const freeRoleMatchCount = gearCandidates.filter((g) => {
          if (!g.recommendedRoles.includes(slotHero.role)) return false;
          if (ownedRoster.sandboxUnlimitedGear) return true;
          return (ownedRoster.gearCopies[g.id] ?? 0) - (usedAll.get(g.id) ?? 0) > 0;
        }).length;
        const enforceRoleMatch = equippedRoleMatchCount + freeRoleMatchCount >= 2;

        for (const gIdx of [0, 1] as const) {
          const used = new Map<string, number>();
          for (const s of bestSquad.heroes) {
            for (const g of s.gear) if (g) used.set(g.gearId, (used.get(g.gearId) ?? 0) + 1);
          }
          const cur = bestSquad.heroes[h].gear[gIdx];
          const other = bestSquad.heroes[h].gear[gIdx === 0 ? 1 : 0];
          let slotBest: { squad: SquadLoadout; ev: SquadEvaluation; obj: number } | null = null;
          for (const g of gearCandidates) {
            if (cur?.gearId === g.id || other?.gearId === g.id) continue;
            if (enforceRoleMatch && !g.recommendedRoles.includes(slotHero.role)) continue;
            if (!ownedRoster.sandboxUnlimitedGear) {
              const free = (ownedRoster.gearCopies[g.id] ?? 0) - (used.get(g.id) ?? 0);
              if (free <= 0) continue;
            }
            const next: SquadLoadout = JSON.parse(JSON.stringify(bestSquad));
            next.heroes[h].gear[gIdx] = {
              gearId: g.id,
              rollGrade: ownedRoster.defaultGearGrade,
              upgradeLevel: ownedRoster.defaultGearLevel,
            };
            const ev = evaluateSquadAgainstBoss(next, boss, catalog, accountBuffs);
            const obj = objectiveOf(ev);
            if (obj > (slotBest?.obj ?? bestObjective * 1.003)) slotBest = { squad: next, ev, obj };
          }
          if (slotBest) {
            bestSquad = slotBest.squad;
            bestEval = slotBest.ev;
            bestObjective = slotBest.obj;
            improved = true;
          }
        }
      }
      if (!improved) break;
    }
  }

  const winningSquad: SquadLoadout = {
    ...bestSquad!,
    name: tx(`Автозбірка: ${boss.name}`, `Auto-Build: ${boss.name}`, `Автосборка: ${boss.name}`),
  };
  const winningEval = bestEval!;

  // Build localized tactical explanation (reasonsUa)
  const reasonsUa: string[] = [];
  if (missingElementWarningUa) {
    reasonsUa.push(missingElementWarningUa);
  }
  if (winningEval.activeTeamUps.length > 0) {
    const bondLabels = winningEval.activeTeamUps
      .map((b) => `"${b.name}" (+${b.bonusStats.atkPct ?? 0}% ATK)`)
      .join(', ');
    reasonsUa.push(
      tx(
        `Активовано командну зв’язку Team-Up: ${bondLabels}.`,
        `Active Team-Up bond: ${bondLabels}.`,
        `Активирована командная связка Team-Up: ${bondLabels}.`,
      ),
    );
  }

  const frontNames = [winningEval.heroBreakdowns[0], winningEval.heroBreakdowns[1]]
    .filter((b) => b.heroId !== null)
    .map((b) => b.displayName)
    .join(' + ');
  const backNames = [winningEval.heroBreakdowns[2], winningEval.heroBreakdowns[3]]
    .filter((b) => b.heroId !== null)
    .map((b) => b.displayName)
    .join(' + ');

  if (frontNames) {
    reasonsUa.push(
      backNames
        ? tx(
            `Тактична розстановка 2×2: передня лінія (${frontNames}) тримає основний удар ворогів, захищаючи беклайн (${backNames}).`,
            `2×2 formation: Front Row (${frontNames}) absorbs incoming hits while protecting Back Row (${backNames}).`,
            `Тактическая расстановка 2×2: передняя линия (${frontNames}) держит основной удар врагов, защищая бэклайн (${backNames}).`,
          )
        : tx(
            `Передня лінія (${frontNames}) налаштована на максимальну витривалість під тиск боса.`,
            `Front Row (${frontNames}) is tuned for maximum durability under boss pressure.`,
            `Передняя линия (${frontNames}) настроена на максимальную выживаемость под давлением босса.`,
          ),
    );
  }

  if (boss.mode === 'ArenaPvP' && winningEval.pvpMetrics) {
    reasonsUa.push(
      tx(
        `PvP фокус: перший ультимейт за ${winningEval.pvpMetrics.firstUltSec}с, стартовий 10с бурст ${Math.round(winningEval.pvpMetrics.opening10sBurst).toLocaleString('en-US')} та індекс контролю ${winningEval.pvpMetrics.controlScore}/100.`,
        `PvP focus: first ult in ${winningEval.pvpMetrics.firstUltSec}s, 10s opening burst ${Math.round(winningEval.pvpMetrics.opening10sBurst).toLocaleString('en-US')}, control index ${winningEval.pvpMetrics.controlScore}/100.`,
        `PvP фокус: первый ультимейт за ${winningEval.pvpMetrics.firstUltSec}с, стартовый 10с бурст ${Math.round(winningEval.pvpMetrics.opening10sBurst).toLocaleString('en-US')} и индекс контроля ${winningEval.pvpMetrics.controlScore}/100.`,
      ),
    );
  } else if (boss.mode === 'WorldBoss' && boss.lootBagMilestones) {
    reasonsUa.push(
      tx(
        `Прогноз на World Boss: команда вибиває ${winningEval.worldBossBagsReached} Loot Bags за ${boss.durationSec}с бою.`,
        `World Boss forecast: squad reaches ${winningEval.worldBossBagsReached} Loot Bags in ${boss.durationSec}s.`,
        `Прогноз на World Boss: команда выбивает ${winningEval.worldBossBagsReached} Loot Bags за ${boss.durationSec}с боя.`,
      ),
    );
  } else if (boss.requiredCounterElement) {
    reasonsUa.push(
      tx(
        `Усі вибрані бійці мають контр-стихію ${ELEMENT_UA[boss.requiredCounterElement]} (+25% шкоди) та враховують -50% порізку хілу домену.`,
        `All picked units match the ${boss.requiredCounterElement} counter element (+25% DMG) and account for the domain's -50% healing cut.`,
        `Все выбранные бойцы имеют контр-стихию ${getElementLabel(boss.requiredCounterElement, 'ru')} (+25% урона) и учитывают -50% порезку хила домена.`,
      ),
    );
  } else {
    reasonsUa.push(
      winningEval.survivesFullFight
        ? tx(
            `Фронтлайн повністю витримує всі ${boss.durationSec}с бою без втрати DPS.`,
            `Frontline survives the full ${boss.durationSec}s timer with zero DPS downtime.`,
            `Фронтлайн полностью выдерживает все ${boss.durationSec}с боя без потери DPS.`,
          )
        : tx(
            `Збірка балансує захисні слоти танка (прогноз життя ${Math.round(winningEval.expectedSurvivalSec)}с із ${boss.durationSec}с) та максимальний рейдовий DPS.`,
            `Loadout balances tank durability (est. ${Math.round(winningEval.expectedSurvivalSec)}s of ${boss.durationSec}s) with peak raid DPS.`,
            `Сборка балансирует защитные слоты танка (прогноз жизни ${Math.round(winningEval.expectedSurvivalSec)}с из ${boss.durationSec}с) и максимальный рейдовый DPS.`,
          ),
    );
  }

  // Build 3-step localized Farm Roadmap (farmNextStepsUa)
  const farmNextStepsUa: string[] = [];

  const unawakenedHeroSlot = winningSquad.heroes.find((s) => {
    if (!s.heroId || s.awakened) return false;
    const h = catalog.heroes.find((x) => x.id === s.heroId);
    return Boolean(h?.canAwaken);
  });
  if (unawakenedHeroSlot?.heroId) {
    const h = catalog.heroes.find((x) => x.id === unawakenedHeroSlot.heroId)!;
    const hLoc = localizeHero(h, locale);
    farmNextStepsUa.push(
      tx(
        `Пробудити ${h.name} → ${h.awakenedName} (Lv.80): ${h.awakeningCostUa ?? '6,000 Awakening Stones з постійних рейдів'}.`,
        `Awaken ${h.name} → ${h.awakenedName} (Lv.80): ${hLoc.awakeningCost ?? '6,000 Awakening Stones from permanent raids'}.`,
        `Пробудить ${h.name} → ${h.awakenedName} (Lv.80): ${hLoc.awakeningCost ?? '6,000 Awakening Stones из постоянных рейдов'}.`,
      ),
    );
  } else if (winningEval.nearMissTeamUps.length > 0) {
    const nm = winningEval.nearMissTeamUps[0];
    const missHero = catalog.heroes.find((h) => h.id === nm.missingHeroIds[0]);
    if (missHero) {
      const mhLoc = localizeHero(missHero, locale);
      farmNextStepsUa.push(
        tx(
          `Додати ${missHero.name} (${missHero.dropSourceUa}), щоб закрити зв’язку «${nm.teamUp.name}» (+${nm.teamUp.bonusStats.atkPct ?? 0}% ATK).`,
          `Add ${missHero.name} (${mhLoc.dropSource}) to unlock Team-Up "${nm.teamUp.name}" (+${nm.teamUp.bonusStats.atkPct ?? 0}% ATK).`,
          `Добавить ${missHero.name} (${mhLoc.dropSource}), чтобы закрыть связку «${nm.teamUp.name}» (+${nm.teamUp.bonusStats.atkPct ?? 0}% ATK).`,
        ),
      );
    }
  }

  if (bossLoc.notableDrops) {
    farmNextStepsUa.push(
      tx(
        `Цільовий фарм цього режиму (${boss.name}): ${boss.notableDropsUa}.`,
        `Target drops for ${boss.name}: ${bossLoc.notableDrops}.`,
        `Целевой фарм этого режима (${boss.name}): ${bossLoc.notableDrops}.`,
      ),
    );
  }

  const missingGearSlots = winningSquad.heroes.some(
    (s) => s.heroId !== null && (s.gear[0] === null || s.gear[1] === null),
  );
  if (missingGearSlots) {
    farmNextStepsUa.push(
      tx(
        'Добути додаткові копії спорядження в Owl Empress / Arsenal Horror Raid або скрафтити стартові предмети у Коваля, щоб закрити всі 8 слотів екіпіровки.',
        'Farm extra gear copies in Owl Empress / Arsenal Horror Raid or craft starter pieces at the Blacksmith to fill all 8 slots.',
        'Добыть дополнительные копии снаряжения в Owl Empress / Arsenal Horror Raid или скрафтить стартовые предметы у Кузнеца, чтобы закрыть все 8 слотов.',
      ),
    );
  } else {
    farmNextStepsUa.push(
      tx(
        'Підняти заточку головної зброї керрі до +8…+10 та перед рейдом активувати страву кухні (Cosmic Parfait, Dragon Bun або Fire Curry).',
        'Enhance your main carry weapon to +8…+10 and activate a Kitchen food buff (Cosmic Parfait, Dragon Bun, or Fire Curry) before boss runs.',
        'Поднять заточку главного оружия керри до +8…+10 и перед рейдом активировать блюдо кухни (Cosmic Parfait, Dragon Bun или Fire Curry).',
      ),
    );
  }

  while (farmNextStepsUa.length < 3) {
    farmNextStepsUa.push(
      tx(
        'Фармити World Boss кожні 6 годин для Crest Tokens і крутити вищі тіри Крестів.',
        'Farm World Boss every 6 hours for Crest Tokens to roll higher-tier Crests.',
        'Фармить World Boss каждые 6 часов ради Crest Tokens и крутить высшие тиры Крестов.',
      ),
    );
  }

  return {
    squad: winningSquad,
    evaluation: winningEval,
    reasonsUa,
    farmNextStepsUa: farmNextStepsUa.slice(0, 3),
    ...(missingElementWarningUa ? { missingElementWarningUa } : {}),
  };
}
