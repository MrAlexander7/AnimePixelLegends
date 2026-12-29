import type { GuildSkillTier, KitchenFoodDef, StatBlock } from '../types/game';

export const KITCHEN_FOODS_CATALOG: KitchenFoodDef[] = [
  {
    id: 'ichiraku-chakra-ramen',
    name: 'Chakra Pork Ramen',
    nameUa: 'Рамен Чакри (+12% ATK, +10% Енергія)',
    buffStats: { atkPct: 12, energyGainPct: 10 },
    summaryUa: 'Найкраща універсальна страва для рейдів і швидкого набору ультимейтів (до 5 годин стаку).',
  },
  {
    id: 'pirate-king-meat-feast',
    name: 'Pirate Meat Feast',
    nameUa: 'М’ясний Бенкет Пірата (+15% ATK, +10% HP)',
    buffStats: { atkPct: 15, hpPct: 10 },
    summaryUa: 'Максимальний приріст чистої атаки для World Boss та Guild Boss.',
  },
  {
    id: 'cursed-chili-curry',
    name: 'Inferno Chili Curry',
    nameUa: 'Вогняне Карі (+12% Крит Урон, +10% Boss DMG)',
    buffStats: { critDmgPct: 12, bossDmgPct: 10 },
    summaryUa: 'Топовий вибір під критових керрі (Soul King, Masked Sovereign, Final Moon Fang).',
  },
  {
    id: 'abyssal-shell-stew',
    name: 'Ironclad Shell Stew',
    nameUa: 'Панцирне Рагу (+20% HP, +8% Броня)',
    buffStats: { hpPct: 20, defensePct: 8 },
    damageReductionPct: 5,
    summaryUa: 'Рятує фронтлайн на Abyss рейдах та Elemental Rush, коли танку бракує живучості.',
  },
  {
    id: 'wind-spirit-herbal-tea',
    name: 'Spirit Herbal Tea',
    nameUa: 'Духовний Чай (+18% Energy Gain, +10% Швидкість)',
    buffStats: { energyGainPct: 18, atkSpeedPct: 10 },
    summaryUa: 'Для сапорт-сетапів і швидкого першого ульту в Ranked Arena PvP.',
  },
  {
    id: 'golden-emperor-dumplings',
    name: 'Golden Dragon Dumplings',
    nameUa: 'Золоті Дімсами (+10% ATK, +12% Special)',
    buffStats: { atkPct: 10, specialDmgPct: 12 },
    summaryUa: 'Підсилює героїв, чий основний урон іде з ультимейту.',
  },
  {
    id: 'wisteria-nectar-mochi',
    name: 'Wisteria Healing Mochi',
    nameUa: 'Моті Гліцинії (+25% Лікування, +12% HP)',
    buffStats: { healingPct: 25, hpPct: 12 },
    summaryUa: 'Компенсує -50% порізку лікування в доменах Elemental Rush.',
  },
  {
    id: 'hunter-lightning-skewer',
    name: 'Godspeed Skewer',
    nameUa: 'Шашлик Блискавки (+14% Швидкість, +6% Крит Шанс)',
    buffStats: { atkSpeedPct: 14, critChancePct: 6 },
    summaryUa: 'Прискорює настакування пасивок зброї на кшталт Arsenal Horror’s Maw.',
  },
  {
    id: 'pixelmas-gingerbread',
    name: 'Pixelmas Frost Gingerbread',
    nameUa: 'Різдвяний Пряник Pixelmas (+10% ATK, +8% Ухилення)',
    buffStats: { atkPct: 10, dodgePct: 8 },
    summaryUa: 'Святкова страва зимового івенту для балансу атаки й ухилення.',
  },
  {
    id: 'adventurer-onigiri',
    name: 'Starter Rice Onigiri',
    nameUa: 'Базові Онігірі (+6% ATK, +6% HP)',
    buffStats: { atkPct: 6, hpPct: 6 },
    summaryUa: 'Дешева стартова їжа з базових інгредієнтів World 1.',
  },
];

export const GUILD_SKILL_TIER_BUFFS: Record<
  GuildSkillTier,
  { labelUa: string; stats: StatBlock; damageReductionPct: number }
> = {
  None: {
    labelUa: 'Без бафів гільдії',
    stats: {},
    damageReductionPct: 0,
  },
  Mid: {
    labelUa: 'Гільдія Lv.35 (Середні дерева скілів)',
    stats: { atkPct: 10, hpPct: 10, bossDmgPct: 6, energyGainPct: 6 },
    damageReductionPct: 4,
  },
  Max: {
    labelUa: 'Гільдія Lv.75 (Усі 15 Guild Skills — Патч 26.12)',
    stats: { atkPct: 20, hpPct: 20, bossDmgPct: 12, energyGainPct: 12, critDmgPct: 10 },
    damageReductionPct: 8,
  },
};
