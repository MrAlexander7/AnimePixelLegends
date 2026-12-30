import type { GuildSkillTier, KitchenFoodDef, StatBlock } from '../types/game';

export const KITCHEN_FOODS_CATALOG: KitchenFoodDef[] = [
  {
    id: 'cosmic-parfait',
    name: 'Cosmic Parfait',
    nameUa: 'Cosmic Parfait (+15% ATK, +15% HP, +10% Speed)',
    buffStats: { atkPct: 15, hpPct: 15, atkSpeedPct: 10 },
    summaryUa: 'Топова страва Кухні (4× Star Milk, 3× Galaxy Berries, 3× Star Sugar): +15% ATK, +15% HP, +10% швидкості та +25% Gems (стакається до 5 годин).',
  },
  {
    id: 'dragon-bun',
    name: 'Dragon Bun',
    nameUa: 'Dragon Bun (+12% ATK, +12% HP)',
    buffStats: { atkPct: 12, hpPct: 12 },
    summaryUa: 'Потужна рейдова страва (4× Dough, 3× Dragon Meat, 2× Ember Spice): збалансовані +12% ATK та +12% HP.',
  },
  {
    id: 'fire-curry',
    name: 'Fire Curry',
    nameUa: 'Fire Curry (+5% Крит Шанс, +15% Крит Урон)',
    buffStats: { critChancePct: 5, critDmgPct: 15 },
    summaryUa: 'Найкраща страва під критових керрі (3× Rice, 3× Flame Pepper, 3× Curry Spice, 2× Vegetable Bundle).',
  },
  {
    id: 'celestial-shaved-ice',
    name: 'Celestial Shaved Ice',
    nameUa: 'Celestial Shaved Ice (+8% Швидкість, +10% Енергія)',
    buffStats: { atkSpeedPct: 8, energyGainPct: 10 },
    summaryUa: 'Топовий вибір для швидких ультимейтів у Рейдах та Ranked Arena PvP (4× Ice Crystal, 3× Blueberry Syrup, 2× Starfruit).',
  },
  {
    id: 'meat-on-bone',
    name: 'Meat on Bone',
    nameUa: 'Meat on Bone (+6% ATK)',
    buffStats: { atkPct: 6 },
    summaryUa: 'Доступний буст чистої атаки (2× Raw Meat on Bone, 2× Soy Glaze, 2× Garlic).',
  },
  {
    id: 'deluxe-sushi',
    name: 'Deluxe Sushi',
    nameUa: 'Deluxe Sushi (+5% ATK, +5% HP)',
    buffStats: { atkPct: 5, hpPct: 5 },
    summaryUa: 'Універсальний мідгейм сет (3× Rice, 2× Nori, 3× Salmon, 3× Tuna, 2× Fish Roe).',
  },
  {
    id: 'ramen',
    name: 'Ramen',
    nameUa: 'Ramen (Реген 0.5% HP/с)',
    buffStats: { healingPct: 20, hpPct: 8 },
    damageReductionPct: 4,
    summaryUa: 'Постійно відновлює 0.5% HP щосекунди (3× Noodles, 2× Pork, 2× Scallions) — рятує в Elemental Rush із -50% порізкою хілу.',
  },
  {
    id: 'taiyaki',
    name: 'Taiyaki',
    nameUa: 'Taiyaki (+10% Gems для фарму)',
    buffStats: {},
    summaryUa: 'Улюблена страва для AFK фарму гемів в Infinite Mode та Story (3× Wheat, 2× Red Beans, 1× Egg).',
  },
  {
    id: 'dango',
    name: 'Dango',
    nameUa: 'Dango (+3% ATK)',
    buffStats: { atkPct: 3 },
    summaryUa: 'Базова стартова страва на атаку (3× Rice Flour, 1× Cherry Blossom, 1× Matcha).',
  },
  {
    id: 'onigiri',
    name: 'Onigiri',
    nameUa: 'Onigiri (+3% HP)',
    buffStats: { hpPct: 3 },
    summaryUa: 'Базова стартова страва на здоров’я (2× Rice, 1× Nori, 1× Salted Plum).',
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
