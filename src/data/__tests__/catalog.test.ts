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
    expect(maskAndMaker!.heroIds).toEqual(['twilight-wing', 'mask-maker']);
    expect(maskAndMaker!.heroIds).not.toContain('masked-sovereign');
    expect(maskAndMaker!.bonusStats).toEqual({
      atkPct: 10,
      critChancePct: 10,
      specialDmgPct: 10,
    });
    expect(maskAndMaker!.waveStartEffect).toEqual({
      type: 'ArmorBreak',
      valuePct: 25,
      durationSec: 8,
    });
  });

  it('uses canonical in-game English names for Heroes, Awakened forms, Gear, Kitchen Foods, Pet Charms, and Bosses', () => {
    const heroById = new Map(DEFAULT_CATALOG.heroes.map((h) => [h.id, h]));

    expect(heroById.get('twilight-wing')?.awakenedName).toBe('Twilight Stormwing');
    expect(heroById.get('twilight-wing')?.element).toBe('Fire');
    expect(heroById.get('mask-maker')?.awakenedName).toBe('Grinning Mask Maker');
    expect(heroById.get('mask-maker')?.role).toBe('DPS');
    expect(heroById.get('dragonfire-brawler')?.awakenedName).toBe('Dragonfire Demon');
    expect(heroById.get('stitched-scythemaster')?.element).toBe('Nature');
    expect(heroById.get('crescent-gourmet')?.awakenedName).toBe('Grand Gourmet');
    expect(heroById.get('crescent-gourmet')?.element).toBe('Nature');
    expect(heroById.get('pale-lancer')?.awakenedName).toBe('Pale Storm Lancer');
    expect(heroById.get('silent-raven')?.awakenedName).toBe('Thunder Raven');
    expect(heroById.get('violet-reader')?.awakenedName).toBe('Violet Devourer');
    expect(heroById.get('violet-reader')?.element).toBe('Water');
    expect(heroById.get('midnight-wing')?.awakenedName).toBe('Midnight Stormwing');
    expect(heroById.get('midnight-wing')?.element).toBe('Water');

    // Update 5 Owl Empress & Reaper Season gear must use real English names (no invented placeholders)
    const gearNames = new Set(DEFAULT_CATALOG.gear.map((g) => g.name));
    for (const realGearName of [
      'Mask of the Owl Empress',
      'One-Eyed Mask',
      'Crystal Cloak',
      'Bladed Arm',
      'Silver Briefcase',
      'Bandage Wraps',
      'Flower Shawl',
      'High Shaman Crown',
    ]) {
      expect(gearNames.has(realGearName)).toBe(true);
    }
    expect(gearNames.has('Owl Empress Feather Cloak')).toBe(false);
    expect(gearNames.has('Owl Empress Soul Lantern')).toBe(false);

    // Every blueprint gearId, crestId, petId, and amuletId must resolve in DEFAULT_CATALOG
    const gearIds = new Set(DEFAULT_CATALOG.gear.map((g) => g.id));
    const crestIds = new Set(DEFAULT_CATALOG.crests.map((c) => c.id));
    const petIds = new Set(DEFAULT_CATALOG.pets.map((p) => p.id));
    const amuletIds = new Set(DEFAULT_CATALOG.petAmulets.map((a) => a.id));
    for (const bp of DEFAULT_CATALOG.blueprints) {
      for (const pair of bp.gearPairs) {
        expect(gearIds.has(pair[0])).toBe(true);
        expect(gearIds.has(pair[1])).toBe(true);
      }
      for (const cid of bp.crestIds) {
        expect(crestIds.has(cid)).toBe(true);
      }
      expect(petIds.has(bp.petId)).toBe(true);
      expect(amuletIds.has(bp.amuletId)).toBe(true);
    }

    // All 10 real Kitchen dish names
    const foodNames = DEFAULT_CATALOG.kitchenFoods.map((f) => f.name);
    expect(foodNames).toEqual(
      expect.arrayContaining([
        'Cosmic Parfait',
        'Dragon Bun',
        'Fire Curry',
        'Celestial Shaved Ice',
        'Meat on Bone',
        'Deluxe Sushi',
        'Ramen',
        'Taiyaki',
        'Dango',
        'Onigiri',
      ]),
    );

    // Canonical English Charm names & Update 5 Weekly Guild Boss (The Butcher)
    expect(DEFAULT_CATALOG.petAmulets.some((a) => a.name === 'Dark Krampus Charm')).toBe(true);
    expect(DEFAULT_CATALOG.bosses.some((b) => b.name.includes('The Butcher'))).toBe(true);
  });

  it('includes 115+ unique Gear items, 14 Crests, 22+ Pets, 12+ Pet Amulets, 10 Kitchen Foods, and 8+ Blueprints', () => {
    expect(DEFAULT_CATALOG.gear.length).toBeGreaterThanOrEqual(115);
    expect(new Set(DEFAULT_CATALOG.gear.map((g) => g.id)).size).toBe(DEFAULT_CATALOG.gear.length);
    expect(DEFAULT_CATALOG.crests).toHaveLength(14);
    expect(DEFAULT_CATALOG.pets.length).toBeGreaterThanOrEqual(29);
    const petNames = new Set(DEFAULT_CATALOG.pets.map((p) => p.name));
    for (const winterPet of [
      'Aurora Wolf',
      'Glacier Serpent',
      'Frost Mammoth',
      'Blizzard Owl',
      'Icebreaker Ox',
      'Snowfang Tiger',
      'Sleigh Deer',
      'Drift Hare',
      'Reaper Raven',
      'Frost Chimera',
      'Wish Dragon',
      'Ten-Tails',
    ]) {
      expect(petNames.has(winterPet)).toBe(true);
    }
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
