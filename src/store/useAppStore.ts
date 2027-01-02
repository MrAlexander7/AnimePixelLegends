import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createDefaultOwnedRoster,
  DEFAULT_CATALOG,
  DEFAULT_STARTER_SQUAD,
} from '../data';
import {
  getHeroMaxLevel,
  isBornMaxForm,
} from '../engine/statCalculator';
import {
  autoBuildBestTeam,
  type AutoBuildResult,
} from '../engine/teamBuilderEngine';
import type { Locale } from '../i18n/types';
import type {
  AccountBuffs,
  BossDef,
  BossImmunity,
  CrestDef,
  Element,
  EquippedGear,
  EquippedHeroSlot,
  EquippedPet,
  GameCatalog,
  GearDef,
  GuildSkillTier,
  HeroDef,
  OwnedRoster,
  PetAmuletDef,
  PetDef,
  Rarity,
  Role,
  RollGrade,
  SlotTarget,
  SquadLoadout,
  StatBlock,
} from '../types/game';

const STORAGE_KEY = 'apl_optimizer_state_v1';

const VALID_GRADES = new Set<RollGrade>(['D', 'C', 'B', 'A', 'S', 'X']);
const VALID_ELEMENTS = new Set<Element>(['Fire', 'Water', 'Nature', 'Light', 'Dark']);
const VALID_ROLES = new Set<Role>(['DPS', 'Tank', 'Support']);
const VALID_RARITIES = new Set<Rarity>([
  'Common',
  'Rare',
  'Epic',
  'Legendary',
  'Mythic',
  'Limited',
  'Secret',
  'Divine',
]);
const VALID_DIFFICULTIES = new Set(['Normal', 'Nightmare', 'Abyss']);
const VALID_CREST_TIERS = new Set<OwnedRoster['targetCrestTier']>([
  'Legendary',
  'Mythic',
  'Secret',
]);
const VALID_GUILD_TIERS = new Set<GuildSkillTier>(['None', 'Mid', 'Max']);
const VALID_IMMUNITIES = new Set<BossImmunity>(['Burn', 'Bleed', 'Control']);

export interface CustomEntitiesOverlay {
  heroes: HeroDef[];
  gear: GearDef[];
  crests: CrestDef[];
  pets: PetDef[];
  petAmulets: PetAmuletDef[];
}

export interface BossConfigOverrides {
  element?: Element;
  durationSec?: number;
  difficultyTier: 'Normal' | 'Nightmare' | 'Abyss';
}

interface PersistedState {
  version: 1 | 2;
  squad: SquadLoadout;
  savedPresets: SquadLoadout[];
  activeBossId: string;
  bossOverrides: BossConfigOverrides;
  customEntities: CustomEntitiesOverlay;
  ownedRoster: OwnedRoster;
  accountBuffs: AccountBuffs;
  bossImmunities: BossImmunity[];
}

const EMPTY_CUSTOM: CustomEntitiesOverlay = {
  heroes: [],
  gear: [],
  crests: [],
  pets: [],
  petAmulets: [],
};

const DEFAULT_ACCOUNT_BUFFS: AccountBuffs = {
  kitchenFoodId: null,
  guildSkillTier: 'None',
};

const LEGACY_GEAR_ID_MAP: Record<string, string> = {
  'owl-empress-feather-cloak': 'crystal-cloak',
  'owl-empress-soul-lantern': 'high-shaman-crown',
};

const LEGACY_FOOD_ID_MAP: Record<string, string> = {
  'ichiraku-chakra-ramen': 'ramen',
  'pirate-king-meat-feast': 'cosmic-parfait',
  'cursed-chili-curry': 'fire-curry',
  'abyssal-shell-stew': 'dragon-bun',
  'wind-spirit-herbal-tea': 'celestial-shaved-ice',
  'golden-emperor-dumplings': 'dragon-bun',
  'wisteria-nectar-mochi': 'ramen',
  'hunter-lightning-skewer': 'meat-on-bone',
  'pixelmas-gingerbread': 'deluxe-sushi',
  'adventurer-onigiri': 'onigiri',
};

const DIFFICULTY_PROFILE: Record<
  BossConfigOverrides['difficultyTier'],
  {
    pressureMult: number;
    armorMult: number;
    shieldEnrageMult: number;
    hpMult: number;
    powerMult: number;
  }
> = {
  Normal: {
    pressureMult: 0.6,
    armorMult: 0.65,
    shieldEnrageMult: 0.5,
    hpMult: 0.35,
    powerMult: 0.45,
  },
  Nightmare: {
    pressureMult: 0.95,
    armorMult: 0.9,
    shieldEnrageMult: 0.85,
    hpMult: 1.0,
    powerMult: 1.0,
  },
  Abyss: {
    pressureMult: 1.3,
    armorMult: 1.15,
    shieldEnrageMult: 1.25,
    hpMult: 2.0,
    powerMult: 1.75,
  },
};

function isNonEmptyStr(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

function isValidGearDef(v: unknown): v is GearDef {
  if (!v || typeof v !== 'object') return false;
  const g = v as Partial<GearDef>;
  return (
    isNonEmptyStr(g.id) &&
    isNonEmptyStr(g.name) &&
    VALID_RARITIES.has(g.rarity as Rarity) &&
    VALID_ROLES.has(g.role as Role) &&
    isNonEmptyStr(g.dropSourceUa) &&
    isNonEmptyStr(g.passiveUa) &&
    isNonEmptyStr(g.bestForUa) &&
    Array.isArray(g.recommendedRoles) &&
    g.recommendedRoles.length > 0 &&
    Array.isArray(g.tagsUa) &&
    Boolean(g.statRangesBase && typeof g.statRangesBase === 'object')
  );
}

function isValidHeroDef(v: unknown): v is HeroDef {
  if (!v || typeof v !== 'object') return false;
  const h = v as Partial<HeroDef>;
  return (
    isNonEmptyStr(h.id) &&
    isNonEmptyStr(h.name) &&
    VALID_RARITIES.has(h.rarity as Rarity) &&
    VALID_ELEMENTS.has(h.element as Element) &&
    VALID_ROLES.has(h.role as Role) &&
    typeof h.canAwaken === 'boolean' &&
    typeof h.baseAtkAt60 === 'number' &&
    Number.isFinite(h.baseAtkAt60) &&
    typeof h.baseHpAt60 === 'number' &&
    Number.isFinite(h.baseHpAt60) &&
    isNonEmptyStr(h.dropSourceUa) &&
    isNonEmptyStr(h.summaryUa) &&
    Array.isArray(h.tagsUa)
  );
}

function isValidCrestDef(v: unknown): v is CrestDef {
  if (!v || typeof v !== 'object') return false;
  const c = v as Partial<CrestDef>;
  return (
    isNonEmptyStr(c.id) &&
    isNonEmptyStr(c.name) &&
    VALID_RARITIES.has(c.rarity as Rarity) &&
    Array.isArray(c.recommendedRoles) &&
    Boolean(c.stats && typeof c.stats === 'object') &&
    isNonEmptyStr(c.summaryUa) &&
    isNonEmptyStr(c.dropSourceUa)
  );
}

function isValidPetDef(v: unknown): v is PetDef {
  if (!v || typeof v !== 'object') return false;
  const p = v as Partial<PetDef>;
  return (
    isNonEmptyStr(p.id) &&
    isNonEmptyStr(p.name) &&
    VALID_RARITIES.has(p.rarity as Rarity) &&
    VALID_ROLES.has(p.role as Role) &&
    isNonEmptyStr(p.eggSourceUa) &&
    Boolean(p.teamBuffs && typeof p.teamBuffs === 'object') &&
    Boolean(
      p.activeSkill &&
        typeof p.activeSkill === 'object' &&
        typeof p.activeSkill.intervalSec === 'number' &&
        p.activeSkill.intervalSec > 0,
    ) &&
    isNonEmptyStr(p.summaryUa) &&
    Array.isArray(p.tagsUa)
  );
}

function isValidPetAmuletDef(v: unknown): v is PetAmuletDef {
  if (!v || typeof v !== 'object') return false;
  const a = v as Partial<PetAmuletDef>;
  return (
    isNonEmptyStr(a.id) &&
    isNonEmptyStr(a.name) &&
    VALID_RARITIES.has(a.rarity as Rarity) &&
    isNonEmptyStr(a.dropSourceUa) &&
    typeof a.petStatMultiplierPct === 'number' &&
    Number.isFinite(a.petStatMultiplierPct) &&
    Boolean(a.teamModifiers && typeof a.teamModifiers === 'object') &&
    Array.isArray(a.recommendedRoles) &&
    isNonEmptyStr(a.summaryUa) &&
    Array.isArray(a.tagsUa)
  );
}

function sanitizeCustomEntities(raw: unknown): CustomEntitiesOverlay {
  if (!raw || typeof raw !== 'object') return EMPTY_CUSTOM;
  const obj = raw as Partial<CustomEntitiesOverlay>;
  return {
    heroes: Array.isArray(obj.heroes) ? obj.heroes.filter(isValidHeroDef) : [],
    gear: Array.isArray(obj.gear) ? obj.gear.filter(isValidGearDef) : [],
    crests: Array.isArray(obj.crests) ? obj.crests.filter(isValidCrestDef) : [],
    pets: Array.isArray(obj.pets) ? obj.pets.filter(isValidPetDef) : [],
    petAmulets: Array.isArray(obj.petAmulets)
      ? obj.petAmulets.filter(isValidPetAmuletDef)
      : [],
  };
}

function sanitizeBossConfig(
  rawBossId: unknown,
  rawOverrides: unknown,
  catalog: GameCatalog,
): { activeBossId: string; bossOverrides: BossConfigOverrides } {
  const activeBossId =
    typeof rawBossId === 'string' && catalog.bosses.some((b) => b.id === rawBossId)
      ? rawBossId
      : catalog.bosses[0].id;

  const ov = (rawOverrides && typeof rawOverrides === 'object' ? rawOverrides : {}) as Record<
    string,
    unknown
  >;
  const difficultyTier = VALID_DIFFICULTIES.has(String(ov.difficultyTier))
    ? (ov.difficultyTier as BossConfigOverrides['difficultyTier'])
    : 'Abyss';

  const element = VALID_ELEMENTS.has(ov.element as Element)
    ? (ov.element as Element)
    : undefined;

  const durationSec =
    typeof ov.durationSec === 'number' &&
    Number.isFinite(ov.durationSec) &&
    ov.durationSec >= 10 &&
    ov.durationSec <= 600
      ? Math.round(ov.durationSec)
      : undefined;

  return {
    activeBossId,
    bossOverrides: {
      difficultyTier,
      ...(element ? { element } : {}),
      ...(durationSec ? { durationSec } : {}),
    },
  };
}

function mergeById<T extends { id: string }>(base: T[], custom: T[]): T[] {
  if (!custom || custom.length === 0) return base;
  const map = new Map(base.map((item) => [item.id, item]));
  for (const c of custom) {
    if (c && isNonEmptyStr(c.id)) {
      map.set(c.id, c);
    }
  }
  return Array.from(map.values());
}

export function mergeCatalog(
  base: GameCatalog,
  custom: CustomEntitiesOverlay,
): GameCatalog {
  return {
    heroes: mergeById(base.heroes, custom.heroes),
    gear: mergeById(base.gear, custom.gear),
    crests: mergeById(base.crests, custom.crests),
    pets: mergeById(base.pets, custom.pets),
    petAmulets: mergeById(base.petAmulets, custom.petAmulets),
    bosses: base.bosses,
    teamUps: base.teamUps,
    kitchenFoods: base.kitchenFoods,
    blueprints: base.blueprints,
  };
}

function sanitizeOverrides(raw: unknown): Partial<StatBlock> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: Partial<StatBlock> = {};
  let hasAny = false;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'number' && Number.isFinite(v)) {
      (out as Record<string, number>)[k] = Math.max(0, v);
      hasAny = true;
    }
  }
  return hasAny ? out : undefined;
}

function sanitizeEquippedGear(
  raw: unknown,
  gearIds: Set<string>,
): EquippedGear | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const rawGearId = typeof obj.gearId === 'string' ? obj.gearId : '';
  const gearId = LEGACY_GEAR_ID_MAP[rawGearId] ?? rawGearId;
  if (!gearIds.has(gearId)) return null;

  const rollGrade: RollGrade = VALID_GRADES.has(obj.rollGrade as RollGrade)
    ? (obj.rollGrade as RollGrade)
    : 'A';
  const rawLvl =
    typeof obj.upgradeLevel === 'number' && Number.isFinite(obj.upgradeLevel)
      ? Math.round(obj.upgradeLevel)
      : 0;
  const upgradeLevel = Math.max(0, Math.min(10, rawLvl));

  return {
    gearId,
    rollGrade,
    upgradeLevel,
    customOverrides: sanitizeOverrides(obj.customOverrides),
  };
}

function sanitizeHeroSlot(
  raw: unknown,
  heroMap: Map<string, HeroDef>,
  gearIds: Set<string>,
  crestIds: Set<string>,
  seenHeroIds: Set<string>,
): EquippedHeroSlot {
  if (!raw || typeof raw !== 'object') {
    return {
      heroId: null,
      level: 60,
      awakened: false,
      limitBreak: 0,
      gear: [null, null],
      crestId: null,
    };
  }
  const obj = raw as Record<string, unknown>;
  const rawHeroId = typeof obj.heroId === 'string' ? obj.heroId : null;
  let heroDef = rawHeroId ? (heroMap.get(rawHeroId) ?? null) : null;

  // Enforce unique heroes across the 4 squad slots
  if (heroDef) {
    if (seenHeroIds.has(heroDef.id)) {
      heroDef = null;
    } else {
      seenHeroIds.add(heroDef.id);
    }
  }

  const isAwakened = Boolean(heroDef?.canAwaken && obj.awakened);
  const maxLvl = getHeroMaxLevel(heroDef, isAwakened);
  const rawLevel =
    typeof obj.level === 'number' && Number.isFinite(obj.level)
      ? Math.round(obj.level)
      : maxLvl;
  const level = Math.max(1, Math.min(maxLvl, rawLevel));

  const rawLb =
    typeof obj.limitBreak === 'number' && Number.isFinite(obj.limitBreak)
      ? Math.round(obj.limitBreak)
      : 0;
  const limitBreak = Math.max(0, Math.min(5, rawLb));

  const rawGearArr = Array.isArray(obj.gear) ? obj.gear : [null, null];
  const g0 = sanitizeEquippedGear(rawGearArr[0], gearIds);
  let g1 = sanitizeEquippedGear(rawGearArr[1], gearIds);

  // Hard Update 3.2 Rule: a single hero cannot wear two copies of the same gearId (Review Focus #4)
  if (g0 && g1 && g0.gearId === g1.gearId) {
    g1 = null;
  }

  const rawCrest = typeof obj.crestId === 'string' ? obj.crestId : null;
  const crestId = rawCrest && crestIds.has(rawCrest) ? rawCrest : null;

  return {
    heroId: heroDef ? heroDef.id : null,
    level,
    awakened: isAwakened,
    limitBreak,
    gear: [g0, g1],
    crestId,
  };
}

export function sanitizeSquadAgainstCatalog(
  raw: unknown,
  catalog: GameCatalog,
): SquadLoadout {
  if (!raw || typeof raw !== 'object') {
    return JSON.parse(JSON.stringify(DEFAULT_STARTER_SQUAD)) as SquadLoadout;
  }

  const heroMap = new Map(catalog.heroes.map((h) => [h.id, h]));
  const gearIds = new Set(catalog.gear.map((g) => g.id));
  const crestIds = new Set(catalog.crests.map((c) => c.id));
  const petIds = new Set(catalog.pets.map((p) => p.id));
  const amuletIds = new Set(catalog.petAmulets.map((a) => a.id));
  const seenHeroIds = new Set<string>();

  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id : 'squad-1';
  const name = typeof obj.name === 'string' && obj.name.trim() ? obj.name : 'Моя Команда';

  const rawHeroes = Array.isArray(obj.heroes) ? obj.heroes : [];
  const heroes: [
    EquippedHeroSlot,
    EquippedHeroSlot,
    EquippedHeroSlot,
    EquippedHeroSlot,
  ] = [
    sanitizeHeroSlot(rawHeroes[0], heroMap, gearIds, crestIds, seenHeroIds),
    sanitizeHeroSlot(rawHeroes[1], heroMap, gearIds, crestIds, seenHeroIds),
    sanitizeHeroSlot(rawHeroes[2], heroMap, gearIds, crestIds, seenHeroIds),
    sanitizeHeroSlot(rawHeroes[3], heroMap, gearIds, crestIds, seenHeroIds),
  ];

  const rawPet = (obj.pet && typeof obj.pet === 'object' ? obj.pet : {}) as Record<
    string,
    unknown
  >;
  const rawPetId = typeof rawPet.petId === 'string' ? rawPet.petId : null;
  const petId = rawPetId && petIds.has(rawPetId) ? rawPetId : null;

  const rawRoll =
    typeof rawPet.rollPercent === 'number' && Number.isFinite(rawPet.rollPercent)
      ? Math.round(rawPet.rollPercent)
      : 100;
  const rollPercent = Math.max(75, Math.min(125, rawRoll));

  const rawStars =
    typeof rawPet.stars === 'number' && Number.isFinite(rawPet.stars)
      ? Math.round(rawPet.stars)
      : 0;
  const stars = Math.max(0, Math.min(5, rawStars));
  const shiny = Boolean(rawPet.shiny);

  let amulet: EquippedPet['amulet'] = null;
  if (rawPet.amulet && typeof rawPet.amulet === 'object') {
    const amObj = rawPet.amulet as Record<string, unknown>;
    const amId = typeof amObj.amuletId === 'string' ? amObj.amuletId : '';
    if (amuletIds.has(amId)) {
      amulet = {
        amuletId: amId,
        rollGrade: VALID_GRADES.has(amObj.rollGrade as RollGrade)
          ? (amObj.rollGrade as RollGrade)
          : 'A',
        customOverrides: sanitizeOverrides(amObj.customOverrides),
      };
    }
  }

  return {
    id,
    name,
    heroes,
    pet: {
      petId,
      rollPercent,
      stars,
      shiny,
      amulet,
    },
  };
}

function sanitizeOwnedRoster(
  raw: unknown,
  squad: SquadLoadout,
  savedPresets: SquadLoadout[],
  catalog: GameCatalog,
): OwnedRoster {
  if (!raw || typeof raw !== 'object') {
    // Legacy v1 migration: seed from starter F2P pool + equipped squad & saved presets
    const seeded = createDefaultOwnedRoster(squad);
    for (const preset of savedPresets) {
      for (const slot of preset.heroes) {
        if (slot.heroId) {
          seeded.heroes[slot.heroId] = {
            owned: true,
            awakened: Boolean(seeded.heroes[slot.heroId]?.awakened || slot.awakened),
          };
        }
        for (const g of slot.gear) {
          if (g?.gearId) {
            seeded.gearCopies[g.gearId] = Math.max(1, seeded.gearCopies[g.gearId] ?? 0);
          }
        }
      }
      if (preset.pet.petId) seeded.ownedPets[preset.pet.petId] = true;
      if (preset.pet.amulet?.amuletId) seeded.ownedAmulets[preset.pet.amulet.amuletId] = true;
    }
    return seeded;
  }

  const obj = raw as Partial<OwnedRoster>;
  const heroMap = new Map(catalog.heroes.map((h) => [h.id, h]));
  const gearIds = new Set(catalog.gear.map((g) => g.id));
  const petIds = new Set(catalog.pets.map((p) => p.id));
  const amuletIds = new Set(catalog.petAmulets.map((a) => a.id));

  const heroes: OwnedRoster['heroes'] = {};
  if (obj.heroes && typeof obj.heroes === 'object') {
    for (const [hid, val] of Object.entries(obj.heroes)) {
      const def = heroMap.get(hid);
      if (def && val && typeof val === 'object') {
        heroes[hid] = {
          owned: Boolean(val.owned),
          awakened: Boolean(def.canAwaken && val.awakened),
          ...(typeof val.limitBreak === 'number' && Number.isFinite(val.limitBreak) && val.limitBreak > 0
            ? { limitBreak: Math.max(0, Math.min(5, Math.round(val.limitBreak))) }
            : {}),
        };
      }
    }
  }

  const gearCopies: Record<string, number> = {};
  if (obj.gearCopies && typeof obj.gearCopies === 'object') {
    for (const [rawGid, val] of Object.entries(obj.gearCopies)) {
      const gid = LEGACY_GEAR_ID_MAP[rawGid] ?? rawGid;
      if (gearIds.has(gid) && typeof val === 'number' && Number.isFinite(val)) {
        const clamped = Math.max(0, Math.min(4, Math.round(val)));
        if (clamped > 0) gearCopies[gid] = Math.max(gearCopies[gid] ?? 0, clamped);
      }
    }
  }

  const ownedPets: Record<string, boolean> = {};
  if (obj.ownedPets && typeof obj.ownedPets === 'object') {
    for (const [pid, val] of Object.entries(obj.ownedPets)) {
      if (petIds.has(pid) && val) ownedPets[pid] = true;
    }
  }

  const ownedAmulets: Record<string, boolean> = {};
  if (obj.ownedAmulets && typeof obj.ownedAmulets === 'object') {
    for (const [aid, val] of Object.entries(obj.ownedAmulets)) {
      if (amuletIds.has(aid) && val) ownedAmulets[aid] = true;
    }
  }

  const targetCrestTier = VALID_CREST_TIERS.has(obj.targetCrestTier as OwnedRoster['targetCrestTier'])
    ? (obj.targetCrestTier as OwnedRoster['targetCrestTier'])
    : 'Mythic';
  const defaultGearGrade = VALID_GRADES.has(obj.defaultGearGrade as RollGrade)
    ? (obj.defaultGearGrade as RollGrade)
    : 'A';
  const defaultGearLevel =
    typeof obj.defaultGearLevel === 'number' && Number.isFinite(obj.defaultGearLevel)
      ? Math.max(0, Math.min(10, Math.round(obj.defaultGearLevel)))
      : 6;

  return {
    sandboxUnlimitedGear: Boolean(obj.sandboxUnlimitedGear),
    targetCrestTier,
    defaultGearGrade,
    defaultGearLevel,
    heroes,
    gearCopies,
    ownedPets,
    ownedAmulets,
  };
}

function sanitizeAccountBuffs(raw: unknown, catalog: GameCatalog): AccountBuffs {
  if (!raw || typeof raw !== 'object') return DEFAULT_ACCOUNT_BUFFS;
  const obj = raw as Partial<AccountBuffs>;
  const foodIds = new Set((catalog.kitchenFoods ?? []).map((f) => f.id));
  const rawFoodId = typeof obj.kitchenFoodId === 'string' ? obj.kitchenFoodId : '';
  const mappedFoodId = LEGACY_FOOD_ID_MAP[rawFoodId] ?? rawFoodId;
  const kitchenFoodId = mappedFoodId && foodIds.has(mappedFoodId) ? mappedFoodId : null;
  const guildSkillTier = VALID_GUILD_TIERS.has(obj.guildSkillTier as GuildSkillTier)
    ? (obj.guildSkillTier as GuildSkillTier)
    : 'None';
  return { kitchenFoodId, guildSkillTier };
}

function sanitizeBossImmunities(raw: unknown): BossImmunity[] {
  if (!Array.isArray(raw)) return [];
  const out = new Set<BossImmunity>();
  for (const item of raw) {
    if (VALID_IMMUNITIES.has(item as BossImmunity)) {
      out.add(item as BossImmunity);
    }
  }
  return Array.from(out);
}

function buildEffectiveBoss(
  activeBossId: string,
  bossOverrides: BossConfigOverrides,
  bossImmunities: BossImmunity[],
  catalog: GameCatalog,
): BossDef {
  const baseBoss =
    catalog.bosses.find((b) => b.id === activeBossId) ?? catalog.bosses[0];
  const prof = DIFFICULTY_PROFILE[bossOverrides.difficultyTier] ?? DIFFICULTY_PROFILE.Abyss;
  return {
    ...baseBoss,
    element: baseBoss.requiredCounterElement
      ? baseBoss.element
      : (bossOverrides.element ?? baseBoss.element),
    durationSec: bossOverrides.durationSec ?? baseBoss.durationSec,
    dpsPressure: Math.round(baseBoss.dpsPressure * prof.pressureMult),
    baseArmor: Math.min(0.68, Math.round(baseBoss.baseArmor * prof.armorMult * 1000) / 1000),
    ...(baseBoss.shieldHpPct !== undefined
      ? { shieldHpPct: Math.round(baseBoss.shieldHpPct * prof.shieldEnrageMult) }
      : {}),
    ...(baseBoss.enragePer10sPct !== undefined
      ? { enragePer10sPct: Math.round(baseBoss.enragePer10sPct * prof.shieldEnrageMult) }
      : {}),
    ...(baseBoss.targetHp !== undefined
      ? { targetHp: Math.round(baseBoss.targetHp * prof.hpMult) }
      : {}),
    ...(baseBoss.recommendedPower !== undefined
      ? { recommendedPower: Math.round(baseBoss.recommendedPower * prof.powerMult) }
      : {}),
    immunities:
      bossImmunities.length > 0
        ? Array.from(new Set([...(baseBoss.immunities ?? []), ...bossImmunities]))
        : baseBoss.immunities,
  };
}

function loadInitialState(): PersistedState {
  const starterSquad = JSON.parse(JSON.stringify(DEFAULT_STARTER_SQUAD)) as SquadLoadout;
  const defaultState: PersistedState = {
    version: 2,
    squad: starterSquad,
    savedPresets: [JSON.parse(JSON.stringify(DEFAULT_STARTER_SQUAD)) as SquadLoadout],
    activeBossId: DEFAULT_CATALOG.bosses[0].id,
    bossOverrides: { difficultyTier: 'Abyss' },
    customEntities: EMPTY_CUSTOM,
    ownedRoster: createDefaultOwnedRoster(starterSquad),
    accountBuffs: DEFAULT_ACCOUNT_BUFFS,
    bossImmunities: [],
  };

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const customEntities = sanitizeCustomEntities(parsed.customEntities);
    const mergedCat = mergeCatalog(DEFAULT_CATALOG, customEntities);
    const squad = sanitizeSquadAgainstCatalog(parsed.squad, mergedCat);
    const savedPresets = Array.isArray(parsed.savedPresets)
      ? parsed.savedPresets.map((p) => sanitizeSquadAgainstCatalog(p, mergedCat))
      : [squad];

    const { activeBossId, bossOverrides } = sanitizeBossConfig(
      parsed.activeBossId,
      parsed.bossOverrides,
      mergedCat,
    );

    const ownedRoster = sanitizeOwnedRoster(
      parsed.ownedRoster,
      squad,
      savedPresets,
      mergedCat,
    );
    const accountBuffs = sanitizeAccountBuffs(parsed.accountBuffs, mergedCat);
    const bossImmunities = sanitizeBossImmunities(parsed.bossImmunities);

    return {
      version: 2,
      squad,
      savedPresets,
      activeBossId,
      bossOverrides,
      customEntities,
      ownedRoster,
      accountBuffs,
      bossImmunities,
    };
  } catch {
    return defaultState;
  }
}

export function useAppStore() {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [lastAutoBuildResult, setLastAutoBuildResult] =
    useState<AutoBuildResult | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [state]);

  const effectiveCatalog = useMemo(
    () => mergeCatalog(DEFAULT_CATALOG, state.customEntities),
    [state.customEntities],
  );

  const activeBoss: BossDef = useMemo(
    () =>
      buildEffectiveBoss(
        state.activeBossId,
        state.bossOverrides,
        state.bossImmunities,
        effectiveCatalog,
      ),
    [effectiveCatalog, state.activeBossId, state.bossImmunities, state.bossOverrides],
  );

  const setSquadName = useCallback((name: string) => {
    setState((prev) => ({
      ...prev,
      squad: { ...prev.squad, name },
    }));
  }, []);

  const updateHeroSlot = useCallback(
    (heroIndex: number, patch: Partial<EquippedHeroSlot>) => {
      setState((prev) => {
        const cat = mergeCatalog(DEFAULT_CATALOG, prev.customEntities);
        const cur = prev.squad.heroes[heroIndex];
        if (!cur) return prev;

        const nextHeroes = prev.squad.heroes.map((h) => ({
          ...h,
          gear: [h.gear[0], h.gear[1]] as [EquippedGear | null, EquippedGear | null],
        })) as SquadLoadout['heroes'];

        const nextRaw: EquippedHeroSlot = { ...cur, ...patch };
        if ('heroId' in patch && patch.heroId !== cur.heroId) {
          if (patch.heroId) {
            for (let i = 0; i < 4; i++) {
              if (i !== heroIndex && nextHeroes[i].heroId === patch.heroId) {
                nextHeroes[i] = { ...nextHeroes[i], heroId: null };
              }
            }
          }
          const newHero = patch.heroId
            ? cat.heroes.find((h) => h.id === patch.heroId)
            : null;
          if (newHero && isBornMaxForm(newHero)) {
            nextRaw.awakened = false;
            nextRaw.level =
              cur.level >= 60 ? 80 : Math.max(1, Math.min(80, nextRaw.level));
          } else if (!newHero?.canAwaken) {
            nextRaw.awakened = false;
            nextRaw.level = Math.min(60, nextRaw.level);
          } else if (!nextRaw.awakened) {
            nextRaw.level = Math.min(60, nextRaw.level);
          }
        }
        if ('awakened' in patch && !('level' in patch)) {
          const hDef = nextRaw.heroId
            ? cat.heroes.find((h) => h.id === nextRaw.heroId)
            : null;
          if (hDef?.canAwaken && patch.awakened && cur.level === 60) {
            nextRaw.level = 80;
          } else if (!patch.awakened) {
            nextRaw.level = Math.min(60, nextRaw.level);
          }
        }

        nextHeroes[heroIndex] = nextRaw;
        const cleanSquad = sanitizeSquadAgainstCatalog(
          { ...prev.squad, heroes: nextHeroes },
          cat,
        );
        return { ...prev, squad: cleanSquad };
      });
    },
    [],
  );

  const swapHeroSlots = useCallback((idxA: number, idxB: number) => {
    if (idxA === idxB || idxA < 0 || idxA > 3 || idxB < 0 || idxB > 3) return;
    setState((prev) => {
      const nextHeroes = [...prev.squad.heroes] as SquadLoadout['heroes'];
      const temp = nextHeroes[idxA];
      nextHeroes[idxA] = nextHeroes[idxB];
      nextHeroes[idxB] = temp;
      return {
        ...prev,
        squad: { ...prev.squad, heroes: nextHeroes },
      };
    });
  }, []);

  const updateHeroGear = useCallback(
    (heroIndex: number, gearIndex: 0 | 1, nextGear: EquippedGear | null) => {
      setState((prev) => {
        const cat = mergeCatalog(DEFAULT_CATALOG, prev.customEntities);
        const cur = prev.squad.heroes[heroIndex];
        if (!cur) return prev;
        const otherIndex: 0 | 1 = gearIndex === 0 ? 1 : 0;
        const nextPair: [EquippedGear | null, EquippedGear | null] = [
          cur.gear[0],
          cur.gear[1],
        ];
        // Update 3.2 rule: swap/clear if other slot on the same hero already holds the same gearId
        if (nextGear && nextPair[otherIndex]?.gearId === nextGear.gearId) {
          nextPair[otherIndex] =
            cur.gear[gearIndex]?.gearId === nextGear.gearId ? null : cur.gear[gearIndex];
        }
        nextPair[gearIndex] = nextGear;
        const nextHeroes = [...prev.squad.heroes] as SquadLoadout['heroes'];
        nextHeroes[heroIndex] = { ...cur, gear: nextPair };
        return {
          ...prev,
          squad: sanitizeSquadAgainstCatalog({ ...prev.squad, heroes: nextHeroes }, cat),
        };
      });
    },
    [],
  );

  const equipSlotEntity = useCallback(
    (
      target: SlotTarget,
      entityId: string | null,
      opts?: { rollGrade?: RollGrade; upgradeLevel?: number },
    ) => {
      setState((prev) => {
        const cat = mergeCatalog(DEFAULT_CATALOG, prev.customEntities);
        const nextSquad = JSON.parse(JSON.stringify(prev.squad)) as SquadLoadout;

        if (target.kind === 'gear') {
          const heroSlot = nextSquad.heroes[target.heroIndex];
          const prevEq = heroSlot?.gear[target.gearIndex] ?? null;
          const otherIdx: 0 | 1 = target.gearIndex === 0 ? 1 : 0;
          if (entityId && heroSlot.gear[otherIdx]?.gearId === entityId) {
            heroSlot.gear[otherIdx] =
              prevEq && prevEq.gearId !== entityId ? prevEq : null;
          }
          heroSlot.gear[target.gearIndex] = entityId
            ? {
                gearId: entityId,
                rollGrade: opts?.rollGrade ?? prevEq?.rollGrade ?? 'A',
                upgradeLevel: opts?.upgradeLevel ?? prevEq?.upgradeLevel ?? 6,
                ...(prevEq?.gearId === entityId && prevEq.customOverrides
                  ? { customOverrides: prevEq.customOverrides }
                  : {}),
              }
            : null;
        } else if (target.kind === 'crest') {
          nextSquad.heroes[target.heroIndex].crestId = entityId;
        } else if (target.kind === 'pet') {
          nextSquad.pet.petId = entityId;
        } else if (target.kind === 'petAmulet') {
          nextSquad.pet.amulet = entityId
            ? {
                amuletId: entityId,
                rollGrade: opts?.rollGrade ?? nextSquad.pet.amulet?.rollGrade ?? 'A',
              }
            : null;
        }

        return {
          ...prev,
          squad: sanitizeSquadAgainstCatalog(nextSquad, cat),
        };
      });
    },
    [],
  );

  const updatePet = useCallback((patch: Partial<EquippedPet>) => {
    setState((prev) => {
      const cat = mergeCatalog(DEFAULT_CATALOG, prev.customEntities);
      const nextSquad = {
        ...prev.squad,
        pet: { ...prev.squad.pet, ...patch },
      };
      return {
        ...prev,
        squad: sanitizeSquadAgainstCatalog(nextSquad, cat),
      };
    });
  }, []);

  const selectBoss = useCallback((bossId: string) => {
    setState((prev) => ({
      ...prev,
      activeBossId: bossId,
      bossOverrides: {
        difficultyTier: prev.bossOverrides.difficultyTier,
      },
    }));
  }, []);

  const updateBossOverrides = useCallback((patch: Partial<BossConfigOverrides>) => {
    setState((prev) => {
      const cat = mergeCatalog(DEFAULT_CATALOG, prev.customEntities);
      const { bossOverrides } = sanitizeBossConfig(
        prev.activeBossId,
        { ...prev.bossOverrides, ...patch },
        cat,
      );
      return {
        ...prev,
        bossOverrides,
      };
    });
  }, []);

  const updateAccountBuffs = useCallback((patch: Partial<AccountBuffs>) => {
    setState((prev) => {
      const cat = mergeCatalog(DEFAULT_CATALOG, prev.customEntities);
      return {
        ...prev,
        accountBuffs: sanitizeAccountBuffs(
          { ...prev.accountBuffs, ...patch },
          cat,
        ),
      };
    });
  }, []);

  const toggleBossImmunity = useCallback((imm: BossImmunity) => {
    if (!VALID_IMMUNITIES.has(imm)) return;
    setState((prev) => {
      const exists = prev.bossImmunities.includes(imm);
      const bossImmunities = exists
        ? prev.bossImmunities.filter((x) => x !== imm)
        : [...prev.bossImmunities, imm];
      return { ...prev, bossImmunities };
    });
  }, []);

  // OwnedRoster management actions
  const toggleOwnedHero = useCallback((heroId: string) => {
    setState((prev) => {
      const cat = mergeCatalog(DEFAULT_CATALOG, prev.customEntities);
      const def = cat.heroes.find((h) => h.id === heroId);
      if (!def) return prev;
      const cur = prev.ownedRoster.heroes[heroId];
      const nextOwned = !cur?.owned;
      return {
        ...prev,
        ownedRoster: {
          ...prev.ownedRoster,
          heroes: {
            ...prev.ownedRoster.heroes,
            [heroId]: {
              owned: nextOwned,
              awakened: nextOwned
                ? Boolean(cur?.awakened ?? (def.rarity === 'Rare' || def.rarity === 'Epic'))
                : false,
              ...(nextOwned && cur?.limitBreak ? { limitBreak: cur.limitBreak } : {}),
            },
          },
        },
      };
    });
  }, []);

  const toggleOwnedHeroAwakened = useCallback((heroId: string) => {
    setState((prev) => {
      const cat = mergeCatalog(DEFAULT_CATALOG, prev.customEntities);
      const def = cat.heroes.find((h) => h.id === heroId);
      if (!def || !def.canAwaken) return prev;
      const cur = prev.ownedRoster.heroes[heroId];
      return {
        ...prev,
        ownedRoster: {
          ...prev.ownedRoster,
          heroes: {
            ...prev.ownedRoster.heroes,
            [heroId]: {
              owned: true,
              awakened: !cur?.awakened,
              ...(cur?.limitBreak ? { limitBreak: cur.limitBreak } : {}),
            },
          },
        },
      };
    });
  }, []);

  const setOwnedHeroLimitBreak = useCallback((heroId: string, limitBreak: number) => {
    setState((prev) => {
      const cat = mergeCatalog(DEFAULT_CATALOG, prev.customEntities);
      const def = cat.heroes.find((h) => h.id === heroId);
      if (!def) return prev;
      const lb = Math.max(0, Math.min(5, Math.round(Number.isFinite(limitBreak) ? limitBreak : 0)));
      const cur = prev.ownedRoster.heroes[heroId];
      return {
        ...prev,
        ownedRoster: {
          ...prev.ownedRoster,
          heroes: {
            ...prev.ownedRoster.heroes,
            [heroId]: {
              owned: true,
              awakened: Boolean(cur?.awakened),
              ...(lb > 0 ? { limitBreak: lb } : {}),
            },
          },
        },
      };
    });
  }, []);

  const bulkSetOwnedHeroes = useCallback(
    (mode: 'f2p_rare_leg' | 'all' | 'clear_except_squad' | 'none') => {
      setState((prev) => {
        const cat = mergeCatalog(DEFAULT_CATALOG, prev.customEntities);
        const heroes: OwnedRoster['heroes'] = {};
        const keepLb = (hid: string, fallback = 0) => {
          const lb = prev.ownedRoster.heroes[hid]?.limitBreak ?? fallback;
          return lb > 0 ? { limitBreak: lb } : {};
        };
        if (mode === 'all') {
          for (const h of cat.heroes) {
            heroes[h.id] = { owned: true, awakened: h.canAwaken, ...keepLb(h.id) };
          }
        } else if (mode === 'f2p_rare_leg') {
          for (const h of cat.heroes) {
            if (h.rarity === 'Rare' || h.rarity === 'Epic' || h.rarity === 'Legendary' || h.id === 'krampus') {
              heroes[h.id] = { owned: true, awakened: h.canAwaken, ...keepLb(h.id) };
            }
          }
          for (const slot of prev.squad.heroes) {
            if (slot.heroId) {
              heroes[slot.heroId] = {
                owned: true,
                awakened: slot.awakened,
                ...keepLb(slot.heroId, slot.limitBreak),
              };
            }
          }
        } else if (mode === 'clear_except_squad') {
          for (const slot of prev.squad.heroes) {
            if (slot.heroId) {
              heroes[slot.heroId] = {
                owned: true,
                awakened: slot.awakened,
                ...keepLb(slot.heroId, slot.limitBreak),
              };
            }
          }
        }
        return {
          ...prev,
          ownedRoster: {
            ...prev.ownedRoster,
            heroes,
          },
        };
      });
    },
    [],
  );

  const setOwnedGearCopies = useCallback((gearId: string, copies: number) => {
    setState((prev) => {
      const clamped = Math.max(0, Math.min(4, Math.round(copies)));
      const nextCopies = { ...prev.ownedRoster.gearCopies };
      if (clamped <= 0) {
        delete nextCopies[gearId];
      } else {
        nextCopies[gearId] = clamped;
      }
      return {
        ...prev,
        ownedRoster: {
          ...prev.ownedRoster,
          gearCopies: nextCopies,
        },
      };
    });
  }, []);

  const toggleOwnedPet = useCallback((petId: string) => {
    setState((prev) => {
      const nextPets = { ...prev.ownedRoster.ownedPets };
      if (nextPets[petId]) delete nextPets[petId];
      else nextPets[petId] = true;
      return {
        ...prev,
        ownedRoster: {
          ...prev.ownedRoster,
          ownedPets: nextPets,
        },
      };
    });
  }, []);

  const toggleOwnedAmulet = useCallback((amuletId: string) => {
    setState((prev) => {
      const nextAmulets = { ...prev.ownedRoster.ownedAmulets };
      if (nextAmulets[amuletId]) delete nextAmulets[amuletId];
      else nextAmulets[amuletId] = true;
      return {
        ...prev,
        ownedRoster: {
          ...prev.ownedRoster,
          ownedAmulets: nextAmulets,
        },
      };
    });
  }, []);

  const updateRosterOptions = useCallback(
    (
      patch: Partial<
        Pick<
          OwnedRoster,
          | 'sandboxUnlimitedGear'
          | 'targetCrestTier'
          | 'defaultGearGrade'
          | 'defaultGearLevel'
        >
      >,
    ) => {
      setState((prev) => ({
        ...prev,
        ownedRoster: sanitizeOwnedRoster(
          { ...prev.ownedRoster, ...patch },
          prev.squad,
          prev.savedPresets,
          mergeCatalog(DEFAULT_CATALOG, prev.customEntities),
        ),
      }));
    },
    [],
  );

  const runAutoBuildTeam = useCallback((locale: Locale = 'ua'): AutoBuildResult => {
    const res = autoBuildBestTeam(
      state.ownedRoster,
      activeBoss,
      effectiveCatalog,
      state.accountBuffs,
      locale,
    );
    setLastAutoBuildResult(res);
    setState((prev) => ({
      ...prev,
      squad: sanitizeSquadAgainstCatalog(res.squad, effectiveCatalog),
    }));
    return res;
  }, [activeBoss, effectiveCatalog, state.accountBuffs, state.ownedRoster]);

  const applyBlueprint = useCallback((blueprintId: string) => {
    setState((prev) => {
      const cat = mergeCatalog(DEFAULT_CATALOG, prev.customEntities);
      const bp = (cat.blueprints ?? []).find((b) => b.id === blueprintId);
      if (!bp) return prev;

      const heroes = bp.heroIds.map((hid, idx) => {
        const hDef = cat.heroes.find((h) => h.id === hid);
        const isAwk = Boolean(hDef?.canAwaken && bp.awakenedFlags[idx]);
        return {
          heroId: hid,
          level: getHeroMaxLevel(hDef, isAwk),
          awakened: isAwk,
          limitBreak: 1,
          gear: [
            { gearId: bp.gearPairs[idx][0], rollGrade: 'A' as RollGrade, upgradeLevel: 6 },
            { gearId: bp.gearPairs[idx][1], rollGrade: 'A' as RollGrade, upgradeLevel: 6 },
          ] as [EquippedGear | null, EquippedGear | null],
          crestId: bp.crestIds[idx],
        };
      }) as SquadLoadout['heroes'];

      const rawSquad: SquadLoadout = {
        id: `blueprint-${bp.id}`,
        name: bp.titleUa,
        heroes,
        pet: {
          petId: bp.petId,
          rollPercent: 112,
          stars: 2,
          shiny: false,
          amulet: bp.amuletId
            ? { amuletId: bp.amuletId, rollGrade: 'A' }
            : null,
        },
      };

      const cleanSquad = sanitizeSquadAgainstCatalog(rawSquad, cat);
      const nextBossId = cat.bosses.some((b) => b.id === bp.bossId)
        ? bp.bossId
        : prev.activeBossId;

      return {
        ...prev,
        squad: cleanSquad,
        activeBossId: nextBossId,
        bossOverrides: {
          difficultyTier: prev.bossOverrides.difficultyTier,
        },
      };
    });
  }, []);

  const saveCurrentAsPreset = useCallback((name: string) => {
    setState((prev) => {
      const trimmed = name.trim() || prev.squad.name || 'Новий пресет';
      const presetCopy: SquadLoadout = {
        ...(JSON.parse(JSON.stringify(prev.squad)) as SquadLoadout),
        id: `preset-${Date.now()}`,
        name: trimmed,
      };
      return {
        ...prev,
        squad: { ...prev.squad, name: trimmed },
        savedPresets: [presetCopy, ...prev.savedPresets],
      };
    });
  }, []);

  const loadPreset = useCallback((presetId: string) => {
    setState((prev) => {
      const found = prev.savedPresets.find((p) => p.id === presetId);
      if (!found) return prev;
      return {
        ...prev,
        squad: JSON.parse(JSON.stringify(found)) as SquadLoadout,
      };
    });
  }, []);

  const deletePreset = useCallback((presetId: string) => {
    setState((prev) => ({
      ...prev,
      savedPresets: prev.savedPresets.filter((p) => p.id !== presetId),
    }));
  }, []);

  const resetToStarterSquad = useCallback(() => {
    setState((prev) => ({
      ...prev,
      squad: JSON.parse(JSON.stringify(DEFAULT_STARTER_SQUAD)) as SquadLoadout,
    }));
  }, []);

  const upsertCustomGear = useCallback((item: GearDef) => {
    if (!isValidGearDef(item)) return;
    setState((prev) => ({
      ...prev,
      customEntities: {
        ...prev.customEntities,
        gear: mergeById(prev.customEntities.gear, [{ ...item, isCustom: true }]),
      },
      ownedRoster: {
        ...prev.ownedRoster,
        gearCopies: {
          ...prev.ownedRoster.gearCopies,
          [item.id]: Math.max(1, prev.ownedRoster.gearCopies[item.id] ?? 1),
        },
      },
    }));
  }, []);

  const upsertCustomHero = useCallback((item: HeroDef) => {
    if (!isValidHeroDef(item)) return;
    setState((prev) => ({
      ...prev,
      customEntities: {
        ...prev.customEntities,
        heroes: mergeById(prev.customEntities.heroes, [{ ...item, isCustom: true }]),
      },
      ownedRoster: {
        ...prev.ownedRoster,
        heroes: {
          ...prev.ownedRoster.heroes,
          [item.id]: { owned: true, awakened: item.canAwaken },
        },
      },
    }));
  }, []);

  const upsertCustomCrest = useCallback((item: CrestDef) => {
    if (!isValidCrestDef(item)) return;
    setState((prev) => ({
      ...prev,
      customEntities: {
        ...prev.customEntities,
        crests: mergeById(prev.customEntities.crests, [{ ...item, isCustom: true }]),
      },
    }));
  }, []);

  const upsertCustomPet = useCallback((item: PetDef) => {
    if (!isValidPetDef(item)) return;
    setState((prev) => ({
      ...prev,
      customEntities: {
        ...prev.customEntities,
        pets: mergeById(prev.customEntities.pets, [{ ...item, isCustom: true }]),
      },
      ownedRoster: {
        ...prev.ownedRoster,
        ownedPets: { ...prev.ownedRoster.ownedPets, [item.id]: true },
      },
    }));
  }, []);

  const upsertCustomPetAmulet = useCallback((item: PetAmuletDef) => {
    if (!isValidPetAmuletDef(item)) return;
    setState((prev) => ({
      ...prev,
      customEntities: {
        ...prev.customEntities,
        petAmulets: mergeById(prev.customEntities.petAmulets, [
          { ...item, isCustom: true },
        ]),
      },
      ownedRoster: {
        ...prev.ownedRoster,
        ownedAmulets: { ...prev.ownedRoster.ownedAmulets, [item.id]: true },
      },
    }));
  }, []);

  const exportStateJson = useCallback((): string => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const importStateJson = useCallback(
    (jsonStr: string): { ok: boolean; errorUa?: string } => {
      try {
        const parsed = JSON.parse(jsonStr) as Partial<PersistedState>;
        if (!parsed || typeof parsed !== 'object' || !parsed.squad) {
          return {
            ok: false,
            errorUa: 'Файл не містить коректної структури команди (відсутнє поле squad).',
          };
        }
        const customEntities = sanitizeCustomEntities(parsed.customEntities);
        const mergedCat = mergeCatalog(DEFAULT_CATALOG, customEntities);
        const squad = sanitizeSquadAgainstCatalog(parsed.squad, mergedCat);
        const savedPresets = Array.isArray(parsed.savedPresets)
          ? parsed.savedPresets.map((p) => sanitizeSquadAgainstCatalog(p, mergedCat))
          : [squad];

        setState((prev) => {
          const { activeBossId, bossOverrides } = sanitizeBossConfig(
            parsed.activeBossId ?? prev.activeBossId,
            parsed.bossOverrides ?? prev.bossOverrides,
            mergedCat,
          );
          let mergedPrevRoster = prev.ownedRoster;
          if (!parsed.ownedRoster) {
            const nextHeroes = { ...prev.ownedRoster.heroes };
            const nextGearCopies = { ...prev.ownedRoster.gearCopies };
            const nextPets = { ...prev.ownedRoster.ownedPets };
            const nextAmulets = { ...prev.ownedRoster.ownedAmulets };
            for (const s of [squad, ...savedPresets]) {
              for (const slot of s.heroes) {
                if (slot.heroId) {
                  nextHeroes[slot.heroId] = {
                    owned: true,
                    awakened: Boolean(nextHeroes[slot.heroId]?.awakened || slot.awakened),
                  };
                }
                for (const g of slot.gear) {
                  if (g?.gearId) {
                    nextGearCopies[g.gearId] = Math.max(1, nextGearCopies[g.gearId] ?? 0);
                  }
                }
              }
              if (s.pet.petId) nextPets[s.pet.petId] = true;
              if (s.pet.amulet?.amuletId) nextAmulets[s.pet.amulet.amuletId] = true;
            }
            mergedPrevRoster = {
              ...prev.ownedRoster,
              heroes: nextHeroes,
              gearCopies: nextGearCopies,
              ownedPets: nextPets,
              ownedAmulets: nextAmulets,
            };
          }

          const ownedRoster = parsed.ownedRoster
            ? sanitizeOwnedRoster(parsed.ownedRoster, squad, savedPresets, mergedCat)
            : sanitizeOwnedRoster(mergedPrevRoster, squad, savedPresets, mergedCat);
          const accountBuffs = parsed.accountBuffs
            ? sanitizeAccountBuffs(parsed.accountBuffs, mergedCat)
            : prev.accountBuffs;
          const bossImmunities = parsed.bossImmunities
            ? sanitizeBossImmunities(parsed.bossImmunities)
            : prev.bossImmunities;

          return {
            ...prev,
            version: 2,
            squad,
            savedPresets,
            activeBossId,
            bossOverrides,
            customEntities,
            ownedRoster,
            accountBuffs,
            bossImmunities,
          };
        });
        return { ok: true };
      } catch {
        return {
          ok: false,
          errorUa: 'Помилка читання JSON: перевір, що скопійовано весь текст без обрізання.',
        };
      }
    },
    [],
  );

  return {
    squad: state.squad,
    savedPresets: state.savedPresets,
    activeBossId: state.activeBossId,
    activeBoss,
    bossOverrides: state.bossOverrides,
    bossImmunities: state.bossImmunities,
    accountBuffs: state.accountBuffs,
    ownedRoster: state.ownedRoster,
    lastAutoBuildResult,
    customEntities: state.customEntities,
    effectiveCatalog,
    setSquadName,
    updateHeroSlot,
    swapHeroSlots,
    updateHeroGear,
    equipSlotEntity,
    updatePet,
    selectBoss,
    updateBossOverrides,
    updateAccountBuffs,
    toggleBossImmunity,
    toggleOwnedHero,
    toggleOwnedHeroAwakened,
  setOwnedHeroLimitBreak,
    bulkSetOwnedHeroes,
    setOwnedGearCopies,
    toggleOwnedPet,
    toggleOwnedAmulet,
    updateRosterOptions,
    runAutoBuildTeam,
    applyBlueprint,
    saveCurrentAsPreset,
    loadPreset,
    deletePreset,
    resetToStarterSquad,
    upsertCustomGear,
    upsertCustomHero,
    upsertCustomCrest,
    upsertCustomPet,
    upsertCustomPetAmulet,
    exportStateJson,
    importStateJson,
  };
}
