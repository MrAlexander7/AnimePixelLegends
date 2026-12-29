import { useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULT_CATALOG, DEFAULT_STARTER_SQUAD } from '../data';
import type {
  BossDef,
  CrestDef,
  Element,
  EquippedGear,
  EquippedHeroSlot,
  EquippedPet,
  GameCatalog,
  GearDef,
  HeroDef,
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
  version: 1;
  squad: SquadLoadout;
  savedPresets: SquadLoadout[];
  activeBossId: string;
  bossOverrides: BossConfigOverrides;
  customEntities: CustomEntitiesOverlay;
}

const EMPTY_CUSTOM: CustomEntitiesOverlay = {
  heroes: [],
  gear: [],
  crests: [],
  pets: [],
  petAmulets: [],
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
  const gearId = typeof obj.gearId === 'string' ? obj.gearId : '';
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
  const maxLvl = isAwakened ? 80 : 60;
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
  const g1 = sanitizeEquippedGear(rawGearArr[1], gearIds);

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

function loadInitialState(): PersistedState {
  const defaultState: PersistedState = {
    version: 1,
    squad: JSON.parse(JSON.stringify(DEFAULT_STARTER_SQUAD)) as SquadLoadout,
    savedPresets: [JSON.parse(JSON.stringify(DEFAULT_STARTER_SQUAD)) as SquadLoadout],
    activeBossId: DEFAULT_CATALOG.bosses[0].id,
    bossOverrides: { difficultyTier: 'Abyss' },
    customEntities: EMPTY_CUSTOM,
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

    return {
      version: 1,
      squad,
      savedPresets,
      activeBossId,
      bossOverrides,
      customEntities,
    };
  } catch {
    return defaultState;
  }
}

const DIFFICULTY_PRESSURE_MULT: Record<BossConfigOverrides['difficultyTier'], number> = {
  Normal: 0.65,
  Nightmare: 0.9,
  Abyss: 1.15,
};

export function useAppStore() {
  const [state, setState] = useState<PersistedState>(loadInitialState);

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

  const activeBoss: BossDef = useMemo(() => {
    const baseBoss =
      effectiveCatalog.bosses.find((b) => b.id === state.activeBossId) ??
      effectiveCatalog.bosses[0];
    const mult = DIFFICULTY_PRESSURE_MULT[state.bossOverrides.difficultyTier] ?? 1;
    return {
      ...baseBoss,
      element: state.bossOverrides.element ?? baseBoss.element,
      durationSec: state.bossOverrides.durationSec ?? baseBoss.durationSec,
      dpsPressure: Math.round(baseBoss.dpsPressure * mult),
    };
  }, [effectiveCatalog.bosses, state.activeBossId, state.bossOverrides]);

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
          // If the chosen hero already sits in another slot, clear that other slot so unique-hero rule holds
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
          if (!newHero?.canAwaken) {
            nextRaw.awakened = false;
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

  const updateHeroGear = useCallback(
    (heroIndex: number, gearIndex: 0 | 1, nextGear: EquippedGear | null) => {
      setState((prev) => {
        const cat = mergeCatalog(DEFAULT_CATALOG, prev.customEntities);
        const cur = prev.squad.heroes[heroIndex];
        if (!cur) return prev;
        const nextPair: [EquippedGear | null, EquippedGear | null] = [
          cur.gear[0],
          cur.gear[1],
        ];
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
          const prevEq = nextSquad.heroes[target.heroIndex]?.gear[target.gearIndex];
          nextSquad.heroes[target.heroIndex].gear[target.gearIndex] = entityId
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
          return {
            ...prev,
            squad,
            savedPresets,
            activeBossId,
            bossOverrides,
            customEntities,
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
    customEntities: state.customEntities,
    effectiveCatalog,
    setSquadName,
    updateHeroSlot,
    updateHeroGear,
    equipSlotEntity,
    updatePet,
    selectBoss,
    updateBossOverrides,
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
