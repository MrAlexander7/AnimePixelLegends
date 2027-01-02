import { describe, expect, it } from 'vitest';
import { DEFAULT_CATALOG } from '../../data';
import type { OwnedRoster } from '../../types/game';
import { autoBuildBestTeam } from '../teamBuilderEngine';

function makeEmptyRoster(): OwnedRoster {
  return {
    sandboxUnlimitedGear: false,
    targetCrestTier: 'Legendary',
    defaultGearGrade: 'A',
    defaultGearLevel: 6,
    heroes: {},
    gearCopies: {},
    ownedPets: {},
    ownedAmulets: {},
  };
}

describe('teamBuilderEngine', () => {
  const owlBoss = DEFAULT_CATALOG.bosses.find((b) => b.id === 'owl-empress-raid')!;
  const ifritRush = DEFAULT_CATALOG.bosses.find((b) => b.id === 'elemental-rush-ifrit')!;
  const pvpBoss = DEFAULT_CATALOG.bosses.find((b) => b.id === 'ranked-arena-pvp')!;

  it('discovers active Team-Up bonds and places Tank/Melee in Front Row (0-1) and Ranged Support in Back Row (2-3)', () => {
    const roster = makeEmptyRoster();
    for (const hid of [
      'checkered-swordsman',
      'bamboo-demon-girl',
      'shield-guardian',
      'hairpin-healer',
      'rookie-reaper',
      'petal-sprout',
      'iron-inquisitor',
    ]) {
      roster.heroes[hid] = { owned: true, awakened: true };
    }
    roster.gearCopies = {
      'palehorn-helm': 1,
      'crystal-cloak': 1,
      'lanza-del-relampago': 2,
      'high-shaman-crown': 1,
      'hexlord-staff': 1,
    };
    roster.ownedPets = { 'monkey-king': true };
    roster.ownedAmulets = { 'legendary-pet-charm': true };

    const res = autoBuildBestTeam(roster, owlBoss, DEFAULT_CATALOG);
    const chosenIds = res.squad.heroes.map((h) => h.heroId);

    // Discovers Siblings' Bond (+70% ATK)
    expect(res.evaluation.activeTeamUps.map((t) => t.id)).toContain('siblings-bond');
    expect(chosenIds).toContain('checkered-swordsman');
    expect(chosenIds).toContain('bamboo-demon-girl');

    // Front Row (Slots 0 & 1) starts with Shield Guardian (Tank); Hairpin Healer (Ranged Support) is in Back Row (Slots 2 or 3)
    expect(res.squad.heroes[0].heroId).toBe('shield-guardian');
    const healerIdx = chosenIds.indexOf('hairpin-healer');
    expect(healerIdx).toBeGreaterThanOrEqual(2);
    expect(res.reasonsUa.length).toBeGreaterThan(0);
    expect(res.farmNextStepsUa.length).toBeGreaterThan(0);
  });

  it('respects physical gear copy limits across the squad and NEVER equips two identical gearIds on one hero (Review Focus #2)', () => {
    const roster = makeEmptyRoster();
    for (const hid of ['pure-white-devil', 'soul-king', 'crimson-lioness', 'krampus']) {
      roster.heroes[hid] = { owned: true, awakened: true };
    }
    roster.gearCopies = {
      'golden-dragon-cannon': 1,
      'hellfire-fang': 4,
      'abyssal-carapace': 1,
      'palehorn-helm': 2,
      'eclipse-scepter': 2,
    };

    const resLimited = autoBuildBestTeam(roster, owlBoss, DEFAULT_CATALOG);
    const allEquippedGearIds = resLimited.squad.heroes.flatMap((h) =>
      h.gear.map((g) => g?.gearId).filter((x): x is string => Boolean(x)),
    );

    // Only 1 copy of Golden Dragon Cannon owned -> assigned at most once across all 4 heroes
    expect(allEquippedGearIds.filter((id) => id === 'golden-dragon-cannon').length).toBe(1);

    // Even with 4 copies of Hellfire Fang, no single hero has two identical gearIds
    for (const h of resLimited.squad.heroes) {
      if (h.gear[0] && h.gear[1]) {
        expect(h.gear[0].gearId).not.toBe(h.gear[1].gearId);
      }
    }

    // Same invariant holds in sandboxUnlimitedGear mode
    const resSandbox = autoBuildBestTeam(
      { ...roster, sandboxUnlimitedGear: true },
      owlBoss,
      DEFAULT_CATALOG,
    );
    for (const h of resSandbox.squad.heroes) {
      if (h.gear[0] && h.gear[1]) {
        expect(h.gear[0].gearId).not.toBe(h.gear[1].gearId);
      }
    }
  });

  it('handles Elemental Rush with < 4 or 0 owned counter-element heroes without inserting illegal elements or NaN (Review Focus #3)', () => {
    const partialWaterRoster = makeEmptyRoster();
    // 4 non-Water meta heroes + only 2 Water heroes
    for (const hid of [
      'soul-king',
      'masked-sovereign',
      'crimson-lioness',
      'pure-white-devil',
      'sawtooth-hound',
      'crimson-hound',
    ]) {
      partialWaterRoster.heroes[hid] = { owned: true, awakened: true };
    }

    const partialRes = autoBuildBestTeam(partialWaterRoster, ifritRush, DEFAULT_CATALOG);
    const activeSlots = partialRes.squad.heroes.filter((h) => h.heroId !== null);
    expect(activeSlots.length).toBe(2);
    for (const slot of activeSlots) {
      const def = DEFAULT_CATALOG.heroes.find((h) => h.id === slot.heroId)!;
      expect(def.element).toBe('Water');
    }
    expect(partialRes.evaluation.ineligibleSlotIndices.length).toBe(0);
    expect(partialRes.missingElementWarningUa).toMatch(/Water|Вод/i);

    // 0 Water heroes owned
    const zeroWaterRoster = makeEmptyRoster();
    zeroWaterRoster.heroes['soul-king'] = { owned: true, awakened: false };
    const zeroRes = autoBuildBestTeam(zeroWaterRoster, ifritRush, DEFAULT_CATALOG);
    expect(zeroRes.squad.heroes.every((h) => h.heroId === null)).toBe(true);
    expect(zeroRes.evaluation.practicalTotalBossDamage).toBe(0);
    expect(Number.isNaN(zeroRes.evaluation.practicalTotalBossDamage)).toBe(false);
    expect(zeroRes.missingElementWarningUa).toMatch(/Water|Вод/i);
  });

  it('completes full 108-hero + 128-gear unlocked solve in < 350ms (incl. exact local search) for Raid and PvP modes (Review Focus #5)', () => {
    const fullRoster: OwnedRoster = {
      sandboxUnlimitedGear: true,
      targetCrestTier: 'Secret',
      defaultGearGrade: 'S',
      defaultGearLevel: 10,
      heroes: Object.fromEntries(
        DEFAULT_CATALOG.heroes.map((h) => [h.id, { owned: true, awakened: h.canAwaken }]),
      ),
      gearCopies: Object.fromEntries(DEFAULT_CATALOG.gear.map((g) => [g.id, 4])),
      ownedPets: Object.fromEntries(DEFAULT_CATALOG.pets.map((p) => [p.id, true])),
      ownedAmulets: Object.fromEntries(DEFAULT_CATALOG.petAmulets.map((a) => [a.id, true])),
    };

    const t0 = performance.now();
    const raidRes = autoBuildBestTeam(fullRoster, owlBoss, DEFAULT_CATALOG);
    const raidMs = performance.now() - t0;

    const t1 = performance.now();
    const pvpRes = autoBuildBestTeam(fullRoster, pvpBoss, DEFAULT_CATALOG);
    const pvpMs = performance.now() - t1;

    expect(raidMs).toBeLessThan(350);
    expect(pvpMs).toBeLessThan(350);
    expect(raidRes.squad.heroes.every((h) => h.heroId !== null)).toBe(true);
    expect(raidRes.evaluation.practicalTotalBossDamage).toBeGreaterThan(1_000_000);
    expect(pvpRes.evaluation.pvpMetrics?.arenaScore).toBeGreaterThan(0);
  });
});
