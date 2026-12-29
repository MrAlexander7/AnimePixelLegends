import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_CATALOG } from '../../data';
import { sanitizeSquadAgainstCatalog, useAppStore } from '../useAppStore';

describe('useAppStore & sanitizeSquadAgainstCatalog', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('automatically clamps awakened=false and level<=60 when switching an awakened Mythic slot to a Divine/Secret hero (Review Focus #1)', () => {
    const { result } = renderHook(() => useAppStore());

    // Slot 0 starts as Pure-White Devil (Mythic, level 80, awakened true)
    expect(result.current.squad.heroes[0].awakened).toBe(true);
    expect(result.current.squad.heroes[0].level).toBe(80);

    act(() => {
      result.current.updateHeroSlot(0, { heroId: 'soul-king' });
    });

    expect(result.current.squad.heroes[0].heroId).toBe('soul-king');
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
    expect(clean.heroes[0].level).toBe(60);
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
});
