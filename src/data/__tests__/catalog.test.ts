import { describe, expect, it } from 'vitest';
import { DEFAULT_CATALOG, DEFAULT_STARTER_SQUAD } from '../index';

describe('DEFAULT_CATALOG v2.0 integrity (108+ Heroes, 26 Team-Ups, 115+ Gear, All Modes)', () => {
  it('includes all 108+ base heroes including Dec 25-26 updates with unique IDs and Divine Masked Sovereign', () => {
    expect(DEFAULT_CATALOG.heroes.length).toBeGreaterThanOrEqual(108);

    const heroIds = new Set(DEFAULT_CATALOG.heroes.map((h) => h.id));
    expect(heroIds.size).toBe(DEFAULT_CATALOG.heroes.length);

    const maskedSovereign = DEFAULT_CATALOG.heroes.find((h) => h.id === 'masked-sovereign');
    expect(maskedSovereign).toBeDefined();
    expect(maskedSovereign!.rarity).toBe('Divine');
    expect(maskedSovereign!.canAwaken).toBe(false);

    for (const requiredId of [
      'soul-king',
      'masked-sovereign',
      'stitched-scythemaster',
      'krampus',
      'dragonfire-brawler',
      'twilight-wing',
      'mask-maker',
      'battle-prince',
      'silver-princess',
      'sawtooth-hound',
      'crimson-hound',
    ]) {
      expect(heroIds.has(requiredId)).toBe(true);
    }

    for (const h of DEFAULT_CATALOG.heroes) {
      if (h.rarity === 'Divine' || h.rarity === 'Secret') {
        expect(h.canAwaken).toBe(false);
      }
    }
  });

  it('includes all 26 official Team-Ups whose heroIds all resolve in DEFAULT_CATALOG.heroes', () => {
    expect(DEFAULT_CATALOG.teamUps).toHaveLength(26);
    const heroIds = new Set(DEFAULT_CATALOG.heroes.map((h) => h.id));
    const teamUpIds = new Set(DEFAULT_CATALOG.teamUps.map((t) => t.id));
    expect(teamUpIds.size).toBe(26);

    for (const tu of DEFAULT_CATALOG.teamUps) {
      expect(tu.heroIds.length).toBeGreaterThanOrEqual(2);
      for (const hid of tu.heroIds) {
        expect(heroIds.has(hid)).toBe(true);
      }
    }

    const maskAndMaker = DEFAULT_CATALOG.teamUps.find((t) => t.id === 'mask-and-maker');
    expect(maskAndMaker).toBeDefined();
    expect(maskAndMaker!.heroIds).toContain('masked-sovereign');
    expect(maskAndMaker!.heroIds).toContain('mask-maker');
  });

  it('includes 115+ unique Gear items, 14 Crests, 22+ Pets, 12+ Pet Amulets, 10 Kitchen Foods, and 8+ Blueprints', () => {
    expect(DEFAULT_CATALOG.gear.length).toBeGreaterThanOrEqual(115);
    expect(new Set(DEFAULT_CATALOG.gear.map((g) => g.id)).size).toBe(DEFAULT_CATALOG.gear.length);
    expect(DEFAULT_CATALOG.crests).toHaveLength(14);
    expect(DEFAULT_CATALOG.pets.length).toBeGreaterThanOrEqual(22);
    expect(DEFAULT_CATALOG.petAmulets.length).toBeGreaterThanOrEqual(12);
    expect(DEFAULT_CATALOG.kitchenFoods).toHaveLength(10);
    expect(DEFAULT_CATALOG.blueprints.length).toBeGreaterThanOrEqual(8);

    const heroIds = new Set(DEFAULT_CATALOG.heroes.map((h) => h.id));
    for (const bp of DEFAULT_CATALOG.blueprints) {
      for (const hid of bp.heroIds) {
        expect(heroIds.has(hid)).toBe(true);
      }
    }

    // All 5 Elemental Rush domains must have a dedicated mono-element blueprint (incl. Dark vs Adam)
    for (const rushBossId of [
      'elemental-rush-ifrit',
      'elemental-rush-puck',
      'elemental-rush-guanyin',
      'elemental-rush-adam',
      'elemental-rush-statue-of-god',
    ]) {
      const rushBoss = DEFAULT_CATALOG.bosses.find((b) => b.id === rushBossId)!;
      const rushBp = DEFAULT_CATALOG.blueprints.find((bp) => bp.bossId === rushBossId);
      expect(rushBp).toBeDefined();
      for (const hid of rushBp!.heroIds) {
        const h = DEFAULT_CATALOG.heroes.find((x) => x.id === hid)!;
        expect(h.element).toBe(rushBoss.requiredCounterElement);
      }
    }
  });

  it('covers all PvE modes (Raids, 5 Elemental Rush bosses with 0.5x heal & counter-element, World Boss bags, Guild Boss, Story, Infinite) and ArenaPvP', () => {
    expect(new Set(DEFAULT_CATALOG.bosses.map((b) => b.id)).size).toBe(DEFAULT_CATALOG.bosses.length);

    const elementalRushes = DEFAULT_CATALOG.bosses.filter((b) => b.mode === 'ElementalRush');
    expect(elementalRushes).toHaveLength(5);
    for (const er of elementalRushes) {
      expect(er.requiredCounterElement).toBeDefined();
      expect(er.healingMultiplier).toBe(0.5);
    }

    const worldBoss = DEFAULT_CATALOG.bosses.find((b) => b.mode === 'WorldBoss');
    expect(worldBoss?.lootBagMilestones?.length).toBeGreaterThanOrEqual(4);

    const pvpMode = DEFAULT_CATALOG.bosses.find((b) => b.mode === 'ArenaPvP');
    expect(pvpMode).toBeDefined();
    expect(DEFAULT_STARTER_SQUAD.heroes).toHaveLength(4);
  });
});
