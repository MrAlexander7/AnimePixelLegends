import type { GameCatalog, OwnedRoster, SquadLoadout } from '../types/game';
import { KITCHEN_FOODS_CATALOG } from './accountBuffs';
import { TEAM_BLUEPRINTS_CATALOG } from './blueprints';
import { BOSSES_CATALOG } from './bosses';
import { CRESTS_CATALOG } from './crests';
import { GEAR_CATALOG } from './gear';
import { HEROES_CATALOG } from './heroes';
import { PET_AMULETS_CATALOG } from './petAmulets';
import { PETS_CATALOG } from './pets';
import { TEAM_UPS_CATALOG } from './teamUps';

export const DEFAULT_CATALOG: GameCatalog = {
  heroes: HEROES_CATALOG,
  gear: GEAR_CATALOG,
  crests: CRESTS_CATALOG,
  pets: PETS_CATALOG,
  petAmulets: PET_AMULETS_CATALOG,
  bosses: BOSSES_CATALOG,
  teamUps: TEAM_UPS_CATALOG,
  kitchenFoods: KITCHEN_FOODS_CATALOG,
  blueprints: TEAM_BLUEPRINTS_CATALOG,
};

export const DEFAULT_STARTER_SQUAD: SquadLoadout = {
  id: 'default-raid-squad',
  name: 'Основна Рейд-Команда',
  heroes: [
    {
      heroId: 'pure-white-devil',
      level: 80,
      awakened: true,
      limitBreak: 2,
      gear: [
        { gearId: 'abyssal-carapace', rollGrade: 'A', upgradeLevel: 6 },
        { gearId: 'palehorn-helm', rollGrade: 'S', upgradeLevel: 8 },
      ],
      crestId: 'eternal-dragon',
    },
    {
      heroId: 'soul-king',
      level: 60,
      awakened: false,
      limitBreak: 1,
      gear: [
        { gearId: 'arsenal-horrors-maw', rollGrade: 'S', upgradeLevel: 8 },
        { gearId: 'mask-of-the-owl-empress', rollGrade: 'A', upgradeLevel: 6 },
      ],
      crestId: 'void-monarch',
    },
    {
      heroId: 'crimson-lioness',
      level: 60,
      awakened: false,
      limitBreak: 1,
      gear: [
        { gearId: 'hellfire-fang', rollGrade: 'A', upgradeLevel: 7 },
        { gearId: 'staff-of-seven-jewels', rollGrade: 'A', upgradeLevel: 5 },
      ],
      crestId: 'drums-of-liberation',
    },
    {
      heroId: 'krampus',
      level: 60,
      awakened: false,
      limitBreak: 1,
      gear: [
        { gearId: 'high-shaman-crown', rollGrade: 'S', upgradeLevel: 7 },
        { gearId: 'eclipse-scepter', rollGrade: 'A', upgradeLevel: 5 },
      ],
      crestId: 'twin-dragon-sovereign',
    },
  ],
  pet: {
    petId: 'ten-tails',
    rollPercent: 112,
    stars: 2,
    shiny: false,
    amulet: {
      amuletId: 'beast-chakra-amulet',
      rollGrade: 'A',
    },
  },
};

export function createDefaultOwnedRoster(squad: SquadLoadout = DEFAULT_STARTER_SQUAD): OwnedRoster {
  const heroes: OwnedRoster['heroes'] = {};

  // Seed common starter Rare/Epic Team-Up heroes + whatever is currently equipped in the squad
  const starterOwnedIds = new Set<string>([
    'checkered-swordsman',
    'bamboo-demon-girl',
    'thunder-swordsman',
    'boar-swordsman',
    'sand-ninja',
    'orange-ninja',
    'crusader-knight',
    'crimson-witch',
    'water-goddess',
    'stone-world-scientist',
    'hairpin-healer',
    'shield-guardian',
    'dragon-saint',
    'scout-rebel',
  ]);

  for (const hid of starterOwnedIds) {
    heroes[hid] = { owned: true, awakened: true };
  }
  for (const slot of squad.heroes) {
    if (slot.heroId) {
      heroes[slot.heroId] = {
        owned: true,
        awakened: slot.awakened,
        ...(slot.limitBreak > 0 ? { limitBreak: slot.limitBreak } : {}),
      };
    }
  }

  const gearCopies: Record<string, number> = {
    'palehorn-helm': 2,
    'lanza-del-relampago': 2,
    'crystal-cloak': 1,
    'high-shaman-crown': 2,
    'arsenal-horror-rifle': 1,
    'arsenal-horror-heart': 1,
    'hexlord-staff': 2,
  };
  for (const slot of squad.heroes) {
    for (const g of slot.gear) {
      if (g?.gearId) {
        gearCopies[g.gearId] = Math.max(1, (gearCopies[g.gearId] ?? 0));
      }
    }
  }

  const ownedPets: Record<string, boolean> = {
    'monkey-king': true,
    'five-tail-horse': true,
    'nine-tail-chakra-fox': true,
  };
  if (squad.pet.petId) ownedPets[squad.pet.petId] = true;

  const ownedAmulets: Record<string, boolean> = {
    'legendary-pet-charm': true,
    'mythic-pet-skin-charm': true,
  };
  if (squad.pet.amulet?.amuletId) ownedAmulets[squad.pet.amulet.amuletId] = true;

  return {
    sandboxUnlimitedGear: false,
    targetCrestTier: 'Mythic',
    defaultGearGrade: 'A',
    defaultGearLevel: 6,
    heroes,
    gearCopies,
    ownedPets,
    ownedAmulets,
  };
}
