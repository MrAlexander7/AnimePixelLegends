import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_CATALOG } from '../../data';
import { evaluateSquadAgainstBoss } from '../../engine/combatEngine';
import { sanitizeSquadAgainstCatalog, useAppStore } from '../useAppStore';

describe('useAppStore & sanitizeSquadAgainstCatalog', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('sets awakened=false and keeps Lv.80 cap when switching to a Divine/Secret hero, while clamping unawakened Mythics to Lv.60', () => {
    const { result } = renderHook(() => useAppStore());

    // Slot 0 starts as Pure-White Devil (Mythic, level 80, awakened true)
    expect(result.current.squad.heroes[0].awakened).toBe(true);
    expect(result.current.squad.heroes[0].level).toBe(80);

    act(() => {
      result.current.updateHeroSlot(0, { heroId: 'soul-king' });
    });

    expect(result.current.squad.heroes[0].heroId).toBe('soul-king');
    expect(result.current.squad.heroes[0].awakened).toBe(false);
    expect(result.current.squad.heroes[0].level).toBe(80);

    // Switching to an unawakened Mythic clamps level to 60
    act(() => {
      result.current.updateHeroSlot(0, { heroId: 'anti-magic-swordsman' });
    });
    expect(result.current.squad.heroes[0].awakened).toBe(false);
    expect(result.current.squad.heroes[0].level).toBe(60);
  });

  it('sanitizes unknown entity IDs safely and rejects malformed JSON imports without crashing (Review Focus #5)', () => {
    const dirty = {
      id: 'dirty-1',
      name: 'Dirty Squad',
      heroes: [
        {
          heroId: 'soul-king',
          level: 99,
          awakened: true,
          limitBreak: 9,
          gear: [
            { gearId: 'deleted-custom-sword', rollGrade: 'S', upgradeLevel: 10 },
            { gearId: 'hellfire-fang', rollGrade: 'A', upgradeLevel: 15 },
          ],
          crestId: 'unknown-crest',
        },
        null,
        {},
      ],
      pet: {
        petId: 'ten-tails',
        rollPercent: 999,
        stars: 8,
        shiny: true,
        amulet: { amuletId: 'deleted-amulet' },
      },
    };

    const clean = sanitizeSquadAgainstCatalog(dirty, DEFAULT_CATALOG);
    expect(clean.heroes).toHaveLength(4);
    expect(clean.heroes[0].heroId).toBe('soul-king');
    expect(clean.heroes[0].awakened).toBe(false);
    expect(clean.heroes[0].level).toBe(80);
    expect(clean.heroes[0].limitBreak).toBe(5);
    expect(clean.heroes[0].gear[0]).toBeNull();
    expect(clean.heroes[0].gear[1]?.gearId).toBe('hellfire-fang');
    expect(clean.heroes[0].gear[1]?.upgradeLevel).toBe(10);
    expect(clean.heroes[0].crestId).toBeNull();
    expect(clean.pet.rollPercent).toBe(125);
    expect(clean.pet.stars).toBe(5);
    expect(clean.pet.amulet).toBeNull();

    const { result } = renderHook(() => useAppStore());
    const beforeName = result.current.squad.name;

    let res: { ok: boolean; errorUa?: string } = { ok: true };
    act(() => {
      res = result.current.importStateJson('{broken json!!');
    });
    expect(res.ok).toBe(false);
    expect(res.errorUa?.length).toBeGreaterThan(3);
    expect(result.current.squad.name).toBe(beforeName);
  });

  it('merges custom Pet Amulets and Gear into effectiveCatalog and persists to localStorage', () => {
    const { result } = renderHook(() => useAppStore());
    const baseAmuletsCount = result.current.effectiveCatalog.petAmulets.length;

    act(() => {
      result.current.upsertCustomPetAmulet({
        id: 'custom-spring-amulet',
        name: 'Spring Blossom Amulet',
        rarity: 'Secret',
        acquisitionCategory: 'Event',
        dropSourceUa: 'Весняний івент 2027',
        petStatMultiplierPct: 14,
        teamModifiers: { atkPct: 10, bossDmgPct: 12 },
        recommendedRoles: ['DPS'],
        summaryUa: 'Кастомний івентовий амулет на пета.',
        tagsUa: ['весна', 'кастом'],
        isCustom: true,
      });
      result.current.equipSlotEntity({ kind: 'petAmulet' }, 'custom-spring-amulet');
    });

    expect(result.current.effectiveCatalog.petAmulets.length).toBe(baseAmuletsCount + 1);
    expect(result.current.squad.pet.amulet?.amuletId).toBe('custom-spring-amulet');

    const exported = result.current.exportStateJson();
    expect(exported).toContain('custom-spring-amulet');
  });

  it('filters malformed customEntities and invalid bossOverrides while round-tripping valid boss config on importStateJson (Fixes #1, #2, #10)', () => {
    const { result } = renderHook(() => useAppStore());
    const baseGearLen = result.current.effectiveCatalog.gear.length;

    const payload = JSON.stringify({
      version: 1,
      squad: result.current.squad,
      savedPresets: result.current.savedPresets,
      activeBossId: 'siege-golem-raid',
      bossOverrides: {
        difficultyTier: 'Normal',
        element: 'Water',
        durationSec: -50,
      },
      customEntities: {
        gear: [{ id: 'broken-gear-missing-fields' }],
        heroes: [{ id: 'broken-hero' }],
        petAmulets: [{ id: 'broken-amulet' }],
      },
    });

    act(() => {
      const res = result.current.importStateJson(payload);
      expect(res.ok).toBe(true);
    });

    // Malformed custom items were rejected rather than crashing catalog consumers
    expect(result.current.effectiveCatalog.gear.length).toBe(baseGearLen);
    // Boss ID & valid overrides restored, invalid negative durationSec clamped/ignored
    expect(result.current.activeBossId).toBe('siege-golem-raid');
    expect(result.current.bossOverrides.difficultyTier).toBe('Normal');
    expect(result.current.activeBoss.element).toBe('Water');
    expect(result.current.activeBoss.durationSec).toBeGreaterThan(0);
  });

  it('enforces unique heroes across the 4 squad slots on updateHeroSlot and sanitizeSquadAgainstCatalog (Fix #4)', () => {
    const dupRaw = {
      id: 'dup-heroes',
      name: 'Dup Heroes',
      heroes: [
        { heroId: 'soul-king', level: 60, awakened: false, limitBreak: 0, gear: [null, null], crestId: null },
        { heroId: 'soul-king', level: 60, awakened: false, limitBreak: 0, gear: [null, null], crestId: null },
        { heroId: 'crimson-lioness', level: 60, awakened: false, limitBreak: 0, gear: [null, null], crestId: null },
        { heroId: null, level: 60, awakened: false, limitBreak: 0, gear: [null, null], crestId: null },
      ],
      pet: { petId: null, rollPercent: 100, stars: 0, shiny: false, amulet: null },
    };

    const sanitized = sanitizeSquadAgainstCatalog(dupRaw, DEFAULT_CATALOG);
    expect(sanitized.heroes[0].heroId).toBe('soul-king');
    expect(sanitized.heroes[1].heroId).toBeNull();

    const { result } = renderHook(() => useAppStore());
    // Soul King is in slot 1 of DEFAULT_STARTER_SQUAD; putting Soul King in slot 2 must clear slot 1 (or swap) so no duplicate exists
    act(() => {
      result.current.updateHeroSlot(2, { heroId: 'soul-king' });
    });
    const soulKingSlots = result.current.squad.heroes.filter((h) => h.heroId === 'soul-king');
    expect(soulKingSlots).toHaveLength(1);
    expect(result.current.squad.heroes[2].heroId).toBe('soul-king');
  });

  it('migrates legacy v1 localStorage state without ownedRoster, deduplicates illegal same-hero gear, and seeds ownedRoster (Review Focus #4)', () => {
    const legacyV1Payload = {
      version: 1,
      squad: {
        id: 'legacy-v1',
        name: 'Legacy v1 Save',
        heroes: [
          {
            heroId: 'pure-white-devil',
            level: 80,
            awakened: true,
            limitBreak: 1,
            gear: [
              { gearId: 'abyssal-carapace', rollGrade: 'S', upgradeLevel: 8 },
              { gearId: 'palehorn-helm', rollGrade: 'A', upgradeLevel: 6 },
            ],
            crestId: 'eternal-dragon',
          },
          {
            heroId: 'crimson-lioness',
            level: 60,
            awakened: false,
            limitBreak: 0,
            gear: [
              { gearId: 'hellfire-fang', rollGrade: 'S', upgradeLevel: 8 },
              { gearId: 'hellfire-fang', rollGrade: 'A', upgradeLevel: 6 },
            ],
            crestId: 'drums-of-liberation',
          },
          { heroId: null, level: 60, awakened: false, limitBreak: 0, gear: [null, null], crestId: null },
          { heroId: null, level: 60, awakened: false, limitBreak: 0, gear: [null, null], crestId: null },
        ],
        pet: {
          petId: 'ten-tails',
          rollPercent: 115,
          stars: 3,
          shiny: false,
          amulet: { amuletId: 'beast-chakra-amulet', rollGrade: 'S' },
        },
      },
      savedPresets: [],
      activeBossId: 'siege-golem-raid',
      bossOverrides: { difficultyTier: 'Nightmare' },
      customEntities: { heroes: [], gear: [], crests: [], pets: [], petAmulets: [] },
    };

    window.localStorage.setItem('apl_optimizer_state_v1', JSON.stringify(legacyV1Payload));

    const { result } = renderHook(() => useAppStore());
    expect(result.current.squad.name).toBe('Legacy v1 Save');
    // Illegal duplicate second Hellfire Fang on Crimson Lioness was cleared
    expect(result.current.squad.heroes[1].gear[0]?.gearId).toBe('hellfire-fang');
    expect(result.current.squad.heroes[1].gear[1]).toBeNull();
    // OwnedRoster was seeded from equipped entities
    expect(result.current.ownedRoster.heroes['pure-white-devil']?.owned).toBe(true);
    expect(result.current.ownedRoster.heroes['crimson-lioness']?.owned).toBe(true);
    expect(result.current.ownedRoster.gearCopies['hellfire-fang']).toBeGreaterThanOrEqual(1);
    expect(result.current.ownedRoster.ownedPets['ten-tails']).toBe(true);
    expect(result.current.ownedRoster.ownedAmulets['beast-chakra-amulet']).toBe(true);
  });

  it('prevents same-hero duplicate gear on equip, swaps Front/Back slots, applies blueprints, and runs 1-click AutoBuild', () => {
    const { result } = renderHook(() => useAppStore());

    // Equipping the same gearId into slot 1 when slot 0 already holds it prevents duplication
    const slot0GearId = result.current.squad.heroes[0].gear[0]!.gearId;
    act(() => {
      result.current.equipSlotEntity({ kind: 'gear', heroIndex: 0, gearIndex: 1 }, slot0GearId);
    });
    const g0After = result.current.squad.heroes[0].gear[0]?.gearId;
    const g1After = result.current.squad.heroes[0].gear[1]?.gearId;
    expect(Boolean(g0After && g1After && g0After === g1After)).toBe(false);

    // Swap Front Slot 0 and Back Slot 3
    const frontHeroBefore = result.current.squad.heroes[0].heroId;
    const backHeroBefore = result.current.squad.heroes[3].heroId;
    act(() => {
      result.current.swapHeroSlots(0, 3);
    });
    expect(result.current.squad.heroes[0].heroId).toBe(backHeroBefore);
    expect(result.current.squad.heroes[3].heroId).toBe(frontHeroBefore);

    // Apply Dec 26 blueprint & toggle AccountBuffs + BossImmunity
    act(() => {
      result.current.applyBlueprint('bp-dec26-masks-and-reapers');
      result.current.updateAccountBuffs({
        kitchenFoodId: 'cosmic-parfait',
        guildSkillTier: 'Max',
      });
      result.current.toggleBossImmunity('Bleed');
    });
    expect(result.current.squad.heroes.map((h) => h.heroId)).toContain('masked-sovereign');
    expect(result.current.accountBuffs.kitchenFoodId).toBe('cosmic-parfait');
    expect(result.current.accountBuffs.guildSkillTier).toBe('Max');
    expect(result.current.activeBoss.immunities).toContain('Bleed');

    // Clear box and enable only Siblings' Bond + Shield Guardian + Hairpin Healer, then run 1-click AutoBuild
    act(() => {
      result.current.bulkSetOwnedHeroes('clear_except_squad');
    });
    act(() => {
      for (const h of result.current.effectiveCatalog.heroes) {
        if (result.current.ownedRoster.heroes[h.id]?.owned) {
          result.current.toggleOwnedHero(h.id);
        }
      }
      for (const hid of [
        'shield-guardian',
        'checkered-swordsman',
        'bamboo-demon-girl',
        'hairpin-healer',
      ]) {
        result.current.toggleOwnedHero(hid);
        result.current.toggleOwnedHeroAwakened(hid);
      }
    });

    act(() => {
      const autoRes = result.current.runAutoBuildTeam();
      expect(autoRes.evaluation.activeTeamUps.map((t) => t.id)).toContain('siblings-bond');
    });
    const builtHeroIds = result.current.squad.heroes
      .map((h) => h.heroId)
      .filter((x): x is string => Boolean(x));
    expect(builtHeroIds.sort()).toEqual(
      ['bamboo-demon-girl', 'checkered-swordsman', 'hairpin-healer', 'shield-guardian'].sort(),
    );
  });

  it('seeds ownedRoster from imported legacy v1 JSON payloads lacking ownedRoster', () => {
    const { result } = renderHook(() => useAppStore());
    act(() => {
      result.current.bulkSetOwnedHeroes('none');
    });
    expect(result.current.ownedRoster.heroes['final-moon-fang']?.owned).toBeFalsy();

    const v1ExportJson = JSON.stringify({
      version: 1,
      squad: {
        id: 'imported-v1',
        name: 'Imported v1',
        heroes: [
          {
            heroId: 'final-moon-fang',
            level: 60,
            awakened: false,
            limitBreak: 0,
            gear: [{ gearId: 'golden-dragon-cannon', rollGrade: 'S', upgradeLevel: 10 }, null],
            crestId: 'void-monarch',
          },
          { heroId: null, level: 60, awakened: false, limitBreak: 0, gear: [null, null], crestId: null },
          { heroId: null, level: 60, awakened: false, limitBreak: 0, gear: [null, null], crestId: null },
          { heroId: null, level: 60, awakened: false, limitBreak: 0, gear: [null, null], crestId: null },
        ],
        pet: {
          petId: 'wish-dragon',
          rollPercent: 120,
          stars: 4,
          shiny: true,
          amulet: { amuletId: 'dark-krampus-amulet', rollGrade: 'S' },
        },
      },
      savedPresets: [],
      activeBossId: 'owl-empress-raid',
      bossOverrides: { difficultyTier: 'Abyss' },
      customEntities: { heroes: [], gear: [], crests: [], pets: [], petAmulets: [] },
    });

    act(() => {
      const res = result.current.importStateJson(v1ExportJson);
      expect(res.ok).toBe(true);
    });

    expect(result.current.ownedRoster.heroes['final-moon-fang']?.owned).toBe(true);
    expect(result.current.ownedRoster.gearCopies['golden-dragon-cannon']).toBeGreaterThanOrEqual(1);
    expect(result.current.ownedRoster.ownedPets['wish-dragon']).toBe(true);
    expect(result.current.ownedRoster.ownedAmulets['dark-krampus-amulet']).toBe(true);
  });

  it('scales boss armor, shield, targetHp, incoming pressure, and squad KPIs across Normal, Nightmare, and Abyss difficulties', () => {
    const { result } = renderHook(() => useAppStore());

    act(() => {
      result.current.updateBossOverrides({ difficultyTier: 'Normal' });
    });
    const normalBoss = result.current.activeBoss;
    const normalEval = evaluateSquadAgainstBoss(
      result.current.squad,
      normalBoss,
      result.current.effectiveCatalog,
    );

    act(() => {
      result.current.updateBossOverrides({ difficultyTier: 'Nightmare' });
    });
    const nightmareBoss = result.current.activeBoss;
    const nightmareEval = evaluateSquadAgainstBoss(
      result.current.squad,
      nightmareBoss,
      result.current.effectiveCatalog,
    );

    act(() => {
      result.current.updateBossOverrides({ difficultyTier: 'Abyss' });
    });
    const abyssBoss = result.current.activeBoss;
    const abyssEval = evaluateSquadAgainstBoss(
      result.current.squad,
      abyssBoss,
      result.current.effectiveCatalog,
    );

    // Boss armor, incoming pressure, and target HP all scale strictly upward Normal < Nightmare < Abyss
    expect(normalBoss.baseArmor).toBeLessThan(nightmareBoss.baseArmor);
    expect(nightmareBoss.baseArmor).toBeLessThan(abyssBoss.baseArmor);
    expect(normalBoss.dpsPressure).toBeLessThan(nightmareBoss.dpsPressure);
    expect(nightmareBoss.dpsPressure).toBeLessThan(abyssBoss.dpsPressure);
    expect(normalBoss.targetHp!).toBeLessThan(nightmareBoss.targetHp!);
    expect(nightmareBoss.targetHp!).toBeLessThan(abyssBoss.targetHp!);

    // Squad sustained DPS & tank safety margin are visibly higher on Normal than on Abyss, and kill time is faster
    expect(normalEval.teamSustainedDps).toBeGreaterThan(nightmareEval.teamSustainedDps);
    expect(nightmareEval.teamSustainedDps).toBeGreaterThan(abyssEval.teamSustainedDps);
    expect(normalEval.frontlineSafetyMult).toBeGreaterThan(abyssEval.frontlineSafetyMult * 1.5);
    expect(normalEval.estimatedKillTimeSec!).toBeLessThan(abyssEval.estimatedKillTimeSec!);
  });

  it('stores per-hero Limit Break in My Box (clamped 0..5, marks hero owned) and keeps it on toggles and JSON round-trip', () => {
    const { result } = renderHook(() => useAppStore());

    act(() => {
      result.current.setOwnedHeroLimitBreak('sorcerer-king', 9);
    });
    expect(result.current.ownedRoster.heroes['sorcerer-king']?.owned).toBe(true);
    expect(result.current.ownedRoster.heroes['sorcerer-king']?.limitBreak).toBe(5);

    act(() => {
      result.current.setOwnedHeroLimitBreak('sorcerer-king', 3);
      result.current.toggleOwnedHeroAwakened('sorcerer-king');
    });
    expect(result.current.ownedRoster.heroes['sorcerer-king']?.limitBreak).toBe(3);

    const json = result.current.exportStateJson();
    act(() => {
      result.current.setOwnedHeroLimitBreak('sorcerer-king', 0);
    });
    act(() => {
      expect(result.current.importStateJson(json).ok).toBe(true);
    });
    expect(result.current.ownedRoster.heroes['sorcerer-king']?.limitBreak).toBe(3);
  });

  it('seamlessly migrates legacy saved gear and food IDs to canonical Update 5 English item IDs', () => {
    const { result } = renderHook(() => useAppStore());

    const legacyJson = JSON.stringify({
      version: 2,
      squad: {
        id: 'legacy-save',
        name: 'Старе збереження',
        heroes: [
          {
            heroId: 'pure-white-devil',
            level: 80,
            awakened: true,
            limitBreak: 1,
            gear: [
              { gearId: 'owl-empress-feather-cloak', rollGrade: 'S', upgradeLevel: 8 },
              { gearId: 'palehorn-helm', rollGrade: 'A', upgradeLevel: 6 },
            ],
            crestId: 'eternal-dragon',
          },
          {
            heroId: 'krampus',
            level: 60,
            awakened: false,
            limitBreak: 0,
            gear: [{ gearId: 'owl-empress-soul-lantern', rollGrade: 'S', upgradeLevel: 7 }, null],
            crestId: 'frozen-soul',
          },
          { heroId: null, level: 60, awakened: false, limitBreak: 0, gear: [null, null], crestId: null },
          { heroId: null, level: 60, awakened: false, limitBreak: 0, gear: [null, null], crestId: null },
        ],
        pet: { petId: 'ten-tails', rollPercent: 100, stars: 0, shiny: false, amulet: null },
      },
      savedPresets: [],
      activeBossId: 'owl-empress-raid',
      bossOverrides: { difficultyTier: 'Abyss' },
      customEntities: { heroes: [], gear: [], crests: [], pets: [], petAmulets: [] },
      accountBuffs: { kitchenFoodId: 'ichiraku-chakra-ramen', guildSkillTier: 'Mid' },
    });

    act(() => {
      expect(result.current.importStateJson(legacyJson).ok).toBe(true);
    });

    expect(result.current.squad.heroes[0].gear[0]?.gearId).toBe('crystal-cloak');
    expect(result.current.squad.heroes[1].gear[0]?.gearId).toBe('high-shaman-crown');
    expect(result.current.accountBuffs.kitchenFoodId).toBe('ramen');
  });
});
