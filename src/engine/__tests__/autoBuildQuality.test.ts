import { describe, expect, it } from 'vitest';
import { DEFAULT_CATALOG } from '../../data';
import type { OwnedRoster, SquadLoadout } from '../../types/game';
import { diagnoseSquadLoadout } from '../advisorEngine';
import { evaluateSquadAgainstBoss } from '../combatEngine';
import { autoBuildBestTeam } from '../teamBuilderEngine';

function makeMidRoster(): OwnedRoster {
  const roster: OwnedRoster = {
    sandboxUnlimitedGear: false,
    targetCrestTier: 'Mythic',
    defaultGearGrade: 'A',
    defaultGearLevel: 6,
    heroes: {},
    gearCopies: {},
    ownedPets: { 'ten-tails': true, 'five-tail-horse': true, 'monkey-king': true },
    ownedAmulets: { 'beast-chakra-amulet': true, 'legendary-pet-charm': true },
  };
  for (const id of [
    'pure-white-devil',
    'phantom-knight',
    'soul-king',
    'crimson-lioness',
    'wind-spirit-mage',
    'stone-world-scientist',
    'silver-princess',
    'devils-footprints',
    'ashen-knight-commander',
    'anti-magic-swordsman',
    'sorcerer-king',
    'krampus',
  ]) {
    const def = DEFAULT_CATALOG.heroes.find((h) => h.id === id)!;
    roster.heroes[id] = { owned: true, awakened: def.canAwaken };
  }
  roster.gearCopies = {
    'abyssal-carapace': 1,
    'palehorn-helm': 2,
    'crystal-cloak': 1,
    'thousand-hands-mantle': 1,
    'arsenal-horrors-maw': 1,
    'mad-clown-scythe': 1,
    'hellfire-fang': 1,
    'staff-of-seven-jewels': 1,
    'one-eyed-mask': 1,
    'bladed-arm': 1,
    'lanza-del-relampago': 2,
    'cinder-insect-core': 1,
    'high-shaman-crown': 1,
    'hexlord-staff': 1,
    'arsenal-horror-heart': 1,
    'katana-hybrid-blade': 2,
    'dragon-knuckle': 1,
  };
  return roster;
}

describe('autoBuildBestTeam quality', () => {
  const boss = DEFAULT_CATALOG.bosses.find((b) => b.id === 'owl-empress-raid')!;

  it('returns a gear-locally-optimal squad: no single owned-gear swap gains more than 2%', () => {
    const roster = makeMidRoster();
    const res = autoBuildBestTeam(roster, boss, DEFAULT_CATALOG);
    const base = evaluateSquadAgainstBoss(res.squad, boss, DEFAULT_CATALOG).practicalTotalBossDamage;

    const used = new Map<string, number>();
    for (const s of res.squad.heroes) {
      for (const g of s.gear) if (g) used.set(g.gearId, (used.get(g.gearId) ?? 0) + 1);
    }

    let best = base;
    for (let h = 0; h < 4; h++) {
      const slot = res.squad.heroes[h];
      if (!slot.heroId) continue;
      const slotHero = DEFAULT_CATALOG.heroes.find((x) => x.id === slot.heroId)!;
      for (const gIdx of [0, 1] as const) {
        const current = slot.gear[gIdx];
        for (const [gearId, copies] of Object.entries(roster.gearCopies)) {
          if (current?.gearId === gearId) continue;
          if (slot.gear[gIdx === 0 ? 1 : 0]?.gearId === gearId) continue;
          const candDef = DEFAULT_CATALOG.gear.find((x) => x.id === gearId);
          if (!candDef?.recommendedRoles.includes(slotHero.role)) continue;
          const usedElsewhere = (used.get(gearId) ?? 0) - (current?.gearId === gearId ? 1 : 0);
          if (copies - usedElsewhere <= 0) continue;
          const next: SquadLoadout = JSON.parse(JSON.stringify(res.squad));
          next.heroes[h].gear[gIdx] = {
            gearId,
            rollGrade: roster.defaultGearGrade,
            upgradeLevel: roster.defaultGearLevel,
          };
          const dmg = evaluateSquadAgainstBoss(next, boss, DEFAULT_CATALOG).practicalTotalBossDamage;
          if (dmg > best) best = dmg;
        }
      }
    }
    expect(best / base).toBeLessThanOrEqual(1.02);
  });

  it('applies the Limit Break you set in My Box to the auto-built squad and improves damage', () => {
    const roster = makeMidRoster();
    const plain = autoBuildBestTeam(roster, boss, DEFAULT_CATALOG);
    const withLb = makeMidRoster();
    for (const h of Object.values(withLb.heroes)) h.limitBreak = 5;
    const res = autoBuildBestTeam(withLb, boss, DEFAULT_CATALOG);

    for (const s of res.squad.heroes) {
      if (s.heroId) expect(s.limitBreak).toBe(5);
    }
    expect(res.evaluation.practicalTotalBossDamage).toBeGreaterThan(
      plain.evaluation.practicalTotalBossDamage,
    );
  });

  it('equips role-compatible gear and crests on every slot in sandboxUnlimitedGear mode (no Tank role mismatch)', () => {
    const sandbox = makeMidRoster();
    sandbox.sandboxUnlimitedGear = true;
    const res = autoBuildBestTeam(sandbox, boss, DEFAULT_CATALOG);
    const findings = diagnoseSquadLoadout(res.squad, boss, DEFAULT_CATALOG);
    expect(findings.some((f) => f.id.startsWith('role-mismatch-'))).toBe(false);
    expect(findings.some((f) => f.id.startsWith('crest-mismatch-'))).toBe(false);
  });

  it('builds a full-roster endgame Raid squad using Lv.80 Divine & Secret heroes instead of Rare/Legendary bond fillers', () => {
    const fullRoster: OwnedRoster = {
      sandboxUnlimitedGear: true,
      targetCrestTier: 'Secret',
      defaultGearGrade: 'S',
      defaultGearLevel: 8,
      heroes: Object.fromEntries(
        DEFAULT_CATALOG.heroes.map((h) => [h.id, { owned: true, awakened: h.canAwaken }]),
      ),
      gearCopies: {},
      ownedPets: { 'wish-dragon': true, 'frost-chimera': true, 'ten-tails': true },
      ownedAmulets: { 'dark-krampus-amulet': true },
    };

    const res = autoBuildBestTeam(fullRoster, boss, DEFAULT_CATALOG);
    const pickedDefs = res.squad.heroes
      .map((s) => DEFAULT_CATALOG.heroes.find((h) => h.id === s.heroId))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    const highRaritySlots = res.squad.heroes.filter((s) => {
      const def = DEFAULT_CATALOG.heroes.find((h) => h.id === s.heroId);
      return def?.rarity === 'Divine' || def?.rarity === 'Secret';
    });

    // At least 2 Divine/Secret heroes selected, all at Lv.80, and zero Rare/Epic fillers
    expect(highRaritySlots.length).toBeGreaterThanOrEqual(2);
    for (const s of highRaritySlots) {
      expect(s.level).toBe(80);
      expect(s.awakened).toBe(false);
    }
    expect(pickedDefs.some((h) => h.rarity === 'Rare' || h.rarity === 'Epic')).toBe(false);
  });

  it('includes owned Divine & Secret heroes at Lv.80 when added to an F2P Rare/Legendary Team-Up box and beats F2P damage', () => {
    const f2pRoster: OwnedRoster = {
      sandboxUnlimitedGear: false,
      targetCrestTier: 'Mythic',
      defaultGearGrade: 'A',
      defaultGearLevel: 6,
      heroes: {},
      gearCopies: {
        'palehorn-helm': 2,
        'crystal-cloak': 1,
        'arsenal-horrors-maw': 1,
        'mask-of-the-owl-empress': 1,
        'lanza-del-relampago': 2,
        'high-shaman-crown': 2,
        'arsenal-horror-heart': 1,
      },
      ownedPets: { 'ten-tails': true },
      ownedAmulets: { 'beast-chakra-amulet': true },
    };
    for (const h of DEFAULT_CATALOG.heroes) {
      if (h.rarity === 'Rare' || h.rarity === 'Epic' || h.rarity === 'Legendary') {
        f2pRoster.heroes[h.id] = { owned: true, awakened: h.canAwaken };
      }
    }
    const f2pRes = autoBuildBestTeam(f2pRoster, boss, DEFAULT_CATALOG);

    const upgradedRoster: OwnedRoster = JSON.parse(JSON.stringify(f2pRoster));
    upgradedRoster.heroes['soul-king'] = { owned: true, awakened: false };
    upgradedRoster.heroes['contract-queen'] = { owned: true, awakened: false };
    upgradedRoster.heroes['stitched-scythemaster'] = { owned: true, awakened: false };

    const upRes = autoBuildBestTeam(upgradedRoster, boss, DEFAULT_CATALOG);
    const upIds = upRes.squad.heroes.map((s) => s.heroId);

    expect(upIds).toContain('soul-king');
    expect(upIds).toContain('contract-queen');
    const skSlot = upRes.squad.heroes.find((s) => s.heroId === 'soul-king')!;
    const cqSlot = upRes.squad.heroes.find((s) => s.heroId === 'contract-queen')!;
    expect(skSlot.level).toBe(80);
    expect(cqSlot.level).toBe(80);
    expect(upRes.evaluation.practicalTotalBossDamage).toBeGreaterThan(
      f2pRes.evaluation.practicalTotalBossDamage,
    );
  });
});
