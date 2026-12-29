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
  RollGrade,
  SlotTarget,
  SquadLoadout,
  StatBlock,
} from '../types/game';

const STORAGE_KEY = 'apl_optimizer_state_v1';

const VALID_GRADES = new Set<RollGrade>(['D', 'C', 'B', 'A', 'S', 'X']);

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

function mergeById<T extends { id: string }>(base: T[], custom: T[]): T[] {
  if (!custom || custom.length === 0) return base;
  const map = new Map(base.map((item) => [item.id, item]));
  for (const c of custom) {
    if (c && typeof c.id === 'string' && c.id.trim().length > 0) {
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
  const rawLvl = typeof obj.upgradeLevel === 'number' && Number.isFinite(obj.upgradeLevel)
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
  const heroDef = rawHeroId ? (heroMap.get(rawHeroId) ?? null) : null;

  const isAwakened = Boolean(heroDef?.canAwaken && obj.awakened);
  const maxLvl = isAwakened ? 80 : 60;
  const rawLevel = typeof obj.level === 'number' && Number.isFinite(obj.level)
    ? Math.round(obj.level)
    : maxLvl;
  const level = Math.max(1, Math.min(maxLvl, rawLevel));

  const rawLb = typeof obj.limitBreak === 'number' && Number.isFinite(obj.limitBreak)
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
    sanitizeHeroSlot(rawHeroes[0], heroMap, gearIds, crestIds),
    sanitizeHeroSlot(rawHeroes[1], heroMap, gearIds, crestIds),
    sanitizeHeroSlot(rawHeroes[2], heroMap, gearIds, crestIds),
    sanitizeHeroSlot(rawHeroes[3], heroMap, gearIds, crestIds),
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
    const customEntities: CustomEntitiesOverlay = {
      heroes: Array.isArray(parsed.customEntities?.heroes) ? parsed.customEntities!.heroes : [],
      gear: Array.isArray(parsed.customEntities?.gear) ? parsed.customEntities!.gear : [],
      crests: Array.isArray(parsed.customEntities?.crests) ? parsed.customEntities!.crests : [],
      pets: Array.isArray(parsed.customEntities?.pets) ? parsed.customEntities!.pets : [],
      petAmulets: Array.isArray(parsed.customEntities?.petAmulets)
        ? parsed.customEntities!.petAmulets
        : [],
    };
    const mergedCat = mergeCatalog(DEFAULT_CATALOG, customEntities);
    const squad = sanitizeSquadAgainstCatalog(parsed.squad, mergedCat);
    const savedPresets = Array.isArray(parsed.savedPresets)
      ? parsed.savedPresets.map((p) => sanitizeSquadAgainstCatalog(p, mergedCat))
      : [squad];

    const activeBossId =
      typeof parsed.activeBossId === 'string' &&
      mergedCat.bosses.some((b) => b.id === parsed.activeBossId)
        ? parsed.activeBossId
        : mergedCat.bosses[0].id;

    const validTiers = new Set(['Normal', 'Nightmare', 'Abyss']);
    const difficultyTier = validTiers.has(parsed.bossOverrides?.difficultyTier ?? '')
      ? parsed.bossOverrides!.difficultyTier
      : 'Abyss';

    return {
      version: 1,
      squad,
      savedPresets,
      activeBossId,
      bossOverrides: {
        difficultyTier,
        element: parsed.bossOverrides?.element,
        durationSec: parsed.bossOverrides?.durationSec,
      },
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

        const nextRaw: EquippedHeroSlot = { ...cur, ...patch };
        if ('heroId' in patch && patch.heroId !== cur.heroId) {
          const newHero = patch.heroId
            ? cat.heroes.find((h) => h.id === patch.heroId)
            : null;
          if (!newHero?.canAwaken) {
            nextRaw.awakened = false;
            nextRaw.level = Math.min(60, nextRaw.level);
          }
        }
        // If toggling awakened on for an awakenable hero at Lv.60, jump smoothly to 80; if toggling off, clamp to 60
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

        const nextHeroes = [...prev.squad.heroes] as SquadLoadout['heroes'];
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
    setState((prev) => ({
      ...prev,
      bossOverrides: { ...prev.bossOverrides, ...patch },
    }));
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
    setState((prev) => ({
      ...prev,
      customEntities: {
        ...prev.customEntities,
        gear: mergeById(prev.customEntities.gear, [{ ...item, isCustom: true }]),
      },
    }));
  }, []);

  const upsertCustomHero = useCallback((item: HeroDef) => {
    setState((prev) => ({
      ...prev,
      customEntities: {
        ...prev.customEntities,
        heroes: mergeById(prev.customEntities.heroes, [{ ...item, isCustom: true }]),
      },
    }));
  }, []);

  const upsertCustomCrest = useCallback((item: CrestDef) => {
    setState((prev) => ({
      ...prev,
      customEntities: {
        ...prev.customEntities,
        crests: mergeById(prev.customEntities.crests, [{ ...item, isCustom: true }]),
      },
    }));
  }, []);

  const upsertCustomPet = useCallback((item: PetDef) => {
    setState((prev) => ({
      ...prev,
      customEntities: {
        ...prev.customEntities,
        pets: mergeById(prev.customEntities.pets, [{ ...item, isCustom: true }]),
      },
    }));
  }, []);

  const upsertCustomPetAmulet = useCallback((item: PetAmuletDef) => {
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
        const customEntities: CustomEntitiesOverlay = {
          heroes: Array.isArray(parsed.customEntities?.heroes)
            ? parsed.customEntities!.heroes
            : [],
          gear: Array.isArray(parsed.customEntities?.gear)
            ? parsed.customEntities!.gear
            : [],
          crests: Array.isArray(parsed.customEntities?.crests)
            ? parsed.customEntities!.crests
            : [],
          pets: Array.isArray(parsed.customEntities?.pets)
            ? parsed.customEntities!.pets
            : [],
          petAmulets: Array.isArray(parsed.customEntities?.petAmulets)
            ? parsed.customEntities!.petAmulets
            : [],
        };
        const mergedCat = mergeCatalog(DEFAULT_CATALOG, customEntities);
        const squad = sanitizeSquadAgainstCatalog(parsed.squad, mergedCat);
        const savedPresets = Array.isArray(parsed.savedPresets)
          ? parsed.savedPresets.map((p) => sanitizeSquadAgainstCatalog(p, mergedCat))
          : [squad];

        setState((prev) => ({
          ...prev,
          squad,
          savedPresets,
          customEntities,
        }));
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
