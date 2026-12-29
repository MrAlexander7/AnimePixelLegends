import type { CrestDef } from '../types/game';

export const CRESTS_CATALOG: CrestDef[] = [
  // ==================== SECRET (0.001% total, 10,000 pity) ====================
  {
    id: 'void-monarch',
    name: 'Void Monarch',
    rarity: 'Secret',
    dropChancePct: 0.0005,
    pityRolls: 10000,
    recommendedRoles: ['DPS'],
    stats: {
      hpPct: 30,
      atkPct: 25,
      specialDmgPct: 25,
      defensePct: 15,
      atkSpeedPct: 15,
      energyGainPct: 20,
    },
    dropSourceUa: 'Рол за Crest Tokens (0.0005%, гарант Secret на 10,000 ролів). Токени падають із Boss Rush, World Boss та Guild Shop.',
    summaryUa: 'Абсолютний Best-in-Slot крест для головного DPS керрі: одночасно дає атаку, Special, швидкість, енергію та виживання.',
  },
  {
    id: 'celestial-sovereign',
    name: 'Celestial Sovereign',
    rarity: 'Secret',
    dropChancePct: 0.0005,
    pityRolls: 10000,
    recommendedRoles: ['Tank', 'Support'],
    stats: {
      hpPct: 40,
      atkPct: 20,
      specialDmgPct: 20,
      defensePct: 25,
      atkSpeedPct: 10,
      energyGainPct: 25,
    },
    dropSourceUa: 'Рол за Crest Tokens (0.0005%, гарант Secret на 10,000 ролів).',
    summaryUa: 'Найкращий ендгейм крест для Танка та Сапорта: величезні +40% HP і +25% Defense плюс +25% Energy Gain для частих ультів.',
  },

  // ==================== MYTHIC (0.1% total) ====================
  {
    id: 'drums-of-liberation',
    name: 'Drums of Liberation',
    aliasName: 'Drums of the Sun',
    rarity: 'Mythic',
    dropChancePct: 0.033,
    recommendedRoles: ['DPS'],
    stats: {
      atkPct: 30,
      atkSpeedPct: 25,
      dodgePct: 10,
    },
    dropSourceUa: 'Рол за Crest Tokens (0.033% шанс).',
    summaryUa: 'Топовий Mythic крест для автоатакуючих DPS (ідеально розганяє стаки Arsenal Horror’s Maw до Void Monarch).',
  },
  {
    id: 'twin-dragon-sovereign',
    name: 'Twin Dragon Sovereign',
    rarity: 'Mythic',
    dropChancePct: 0.033,
    recommendedRoles: ['DPS', 'Support'],
    stats: {
      specialDmgPct: 40,
      energyGainPct: 30,
      critChancePct: 12,
    },
    dropSourceUa: 'Рол за Crest Tokens (0.033% шанс).',
    summaryUa: 'Найкращий Mythic вибір для ульт-кастерів і сапортів завдяки +30% Energy Gain та +40% Special.',
  },
  {
    id: 'moonlight-miracle',
    name: 'Moonlight Miracle',
    rarity: 'Mythic',
    dropChancePct: 0.033,
    recommendedRoles: ['Tank'],
    stats: {
      hpPct: 45,
      defensePct: 15,
      lifestealPct: 5,
    },
    dropSourceUa: 'Рол за Crest Tokens (0.033% шанс).',
    summaryUa: 'Могутній захисний крест на фронтлайн-танка перед отриманням Celestial Sovereign.',
  },

  // ==================== LEGENDARY (1% total) ====================
  {
    id: 'eternal-dragon',
    name: 'Eternal Dragon',
    aliasName: 'Everlasting Dragon',
    rarity: 'Legendary',
    dropChancePct: 0.33,
    recommendedRoles: ['Tank', 'Support'],
    stats: {
      hpPct: 30,
      defensePct: 10,
    },
    dropSourceUa: 'Рол за Crest Tokens (0.33% шанс).',
    summaryUa: 'Золотий стандарт бюджетної зупинки для танка та другорядних сапортів, щоб не зливати токени рано.',
  },
  {
    id: 'perfect-susanoo',
    name: 'Perfect Susanoo',
    rarity: 'Legendary',
    dropChancePct: 0.33,
    recommendedRoles: ['DPS', 'Tank'],
    stats: {
      atkPct: 25,
      defensePct: 12,
    },
    dropSourceUa: 'Рол за Crest Tokens (0.33% шанс).',
    summaryUa: 'Відмінний перехідний Legendary крест для DPS та брузерів (+25% ATK і трохи броні).',
  },
  {
    id: 'phoenix-of-rebirth',
    name: 'Phoenix of Rebirth',
    rarity: 'Legendary',
    dropChancePct: 0.33,
    recommendedRoles: ['DPS'],
    stats: {
      atkPct: 20,
      lifestealPct: 4,
    },
    dropSourceUa: 'Рол за Crest Tokens (0.33% шанс).',
    summaryUa: 'Хороша тимчасова зупинка на другого або третього дамагера.',
  },

  // ==================== EPIC (10% total) ====================
  {
    id: 'crimson-insight',
    name: 'Crimson Insight',
    aliasName: 'Sharingan',
    rarity: 'Epic',
    dropChancePct: 3.33,
    recommendedRoles: ['DPS'],
    stats: {
      critChancePct: 8,
      dodgePct: 5,
    },
    dropSourceUa: 'Рол за Crest Tokens (3.33% шанс).',
    summaryUa: 'Ранній крест на шанс криту — варто замінити на Legendary+ для рейдів.',
  },
  {
    id: 'frozen-soul',
    name: 'Frozen Soul',
    rarity: 'Epic',
    dropChancePct: 3.33,
    recommendedRoles: ['Support', 'DPS'],
    stats: {
      specialDmgPct: 20,
      energyGainPct: 15,
    },
    dropSourceUa: 'Рол за Crest Tokens (3.33% шанс).',
    summaryUa: 'Корисний бюджетний крест на сапорта завдяки +15% Energy Gain на старті.',
  },
  {
    id: 'water-breathing',
    name: 'Water Breathing',
    rarity: 'Epic',
    dropChancePct: 3.33,
    recommendedRoles: ['DPS'],
    stats: {
      atkSpeedPct: 15,
      atkPct: 10,
    },
    dropSourceUa: 'Рол за Crest Tokens (3.33% шанс).',
    summaryUa: 'Найкращий із Epic крестів для раннього DPS (+10% ATK і +15% Speed).',
  },

  // ==================== COMMON (88.9% total) ====================
  {
    id: 'wings-of-freedom',
    name: 'Wings of Freedom',
    rarity: 'Common',
    dropChancePct: 29.63,
    recommendedRoles: ['DPS', 'Support'],
    stats: {
      atkSpeedPct: 8,
    },
    dropSourceUa: 'Базовий рол за Crest Tokens (29.6%).',
    summaryUa: 'Стартова заглушка — реролити при першій нагоді.',
  },
  {
    id: 'thunder-breathing',
    name: 'Thunder Breathing',
    rarity: 'Common',
    dropChancePct: 29.63,
    recommendedRoles: ['DPS'],
    stats: {
      atkPct: 10,
    },
    dropSourceUa: 'Базовий рол за Crest Tokens (29.6%).',
    summaryUa: 'Стартові +10% ATK для початку сюжету.',
  },
  {
    id: 'will-of-fire',
    name: 'Will of Fire',
    rarity: 'Common',
    dropChancePct: 29.63,
    recommendedRoles: ['Tank'],
    stats: {
      hpPct: 15,
    },
    dropSourceUa: 'Базовий рол за Crest Tokens (29.6%).',
    summaryUa: 'Стартові +15% HP на першого танка.',
  },
];
