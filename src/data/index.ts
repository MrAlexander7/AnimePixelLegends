import type { GameCatalog, SquadLoadout } from '../types/game';
import { BOSSES_CATALOG } from './bosses';
import { CRESTS_CATALOG } from './crests';
import { GEAR_CATALOG } from './gear';
import { HEROES_CATALOG } from './heroes';
import { PET_AMULETS_CATALOG } from './petAmulets';
import { PETS_CATALOG } from './pets';

export const DEFAULT_CATALOG: GameCatalog = {
  heroes: HEROES_CATALOG,
  gear: GEAR_CATALOG,
  crests: CRESTS_CATALOG,
  pets: PETS_CATALOG,
  petAmulets: PET_AMULETS_CATALOG,
  bosses: BOSSES_CATALOG,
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
      heroId: 'wind-spirit-mage',
      level: 80,
      awakened: true,
      limitBreak: 2,
      gear: [
        { gearId: 'owl-empress-soul-lantern', rollGrade: 'S', upgradeLevel: 7 },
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
