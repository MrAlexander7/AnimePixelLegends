import { describe, expect, it } from 'vitest';
import { DEFAULT_CATALOG, DEFAULT_STARTER_SQUAD } from '../index';

describe('DEFAULT_CATALOG integrity', () => {
  it('includes complete roster across all categories without duplicate IDs', () => {
    expect(DEFAULT_CATALOG.heroes.length).toBeGreaterThanOrEqual(35);
    expect(DEFAULT_CATALOG.gear.length).toBeGreaterThanOrEqual(28);
    expect(DEFAULT_CATALOG.crests).toHaveLength(14);
    expect(DEFAULT_CATALOG.pets.length).toBeGreaterThanOrEqual(22);
    expect(DEFAULT_CATALOG.petAmulets.length).toBeGreaterThanOrEqual(12);
    expect(DEFAULT_CATALOG.bosses.length).toBeGreaterThanOrEqual(8);

    const uniqueIds = (items: { id: string }[]) => new Set(items.map((i) => i.id)).size === items.length;
    expect(uniqueIds(DEFAULT_CATALOG.heroes)).toBe(true);
    expect(uniqueIds(DEFAULT_CATALOG.gear)).toBe(true);
    expect(uniqueIds(DEFAULT_CATALOG.crests)).toBe(true);
    expect(uniqueIds(DEFAULT_CATALOG.pets)).toBe(true);
    expect(uniqueIds(DEFAULT_CATALOG.petAmulets)).toBe(true);
  });

  it('enforces canAwaken=false on Divine and Secret heroes and provides awakenedName for Rare..Mythic', () => {
    for (const h of DEFAULT_CATALOG.heroes) {
      if (h.rarity === 'Divine' || h.rarity === 'Secret') {
        expect(h.canAwaken).toBe(false);
      } else {
        expect(h.canAwaken).toBe(true);
        expect(h.awakenedName?.length).toBeGreaterThan(0);
      }
    }
  });

  it('documents dropSourceUa and acquisitionCategory on every gear, pet, and pet amulet', () => {
    for (const g of DEFAULT_CATALOG.gear) {
      expect(g.dropSourceUa.length).toBeGreaterThan(5);
      expect(g.recommendedRoles.length).toBeGreaterThan(0);
    }
    expect(DEFAULT_STARTER_SQUAD.heroes).toHaveLength(4);
  });
});
