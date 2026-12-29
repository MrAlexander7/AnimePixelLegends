import type {
  AcquisitionCategory,
  ContentMode,
  Element,
  Rarity,
  Role,
  StatBlock,
} from '../types/game';

export const RARITY_DOT_COLOR: Record<Rarity, string> = {
  Divine: 'bg-[#F59E0B]',
  Secret: 'bg-[#FB7185]',
  Limited: 'bg-[#FB923C]',
  Mythic: 'bg-[#C084FC]',
  Legendary: 'bg-[#FBBF24]',
  Epic: 'bg-[#60A5FA]',
  Rare: 'bg-[#34D399]',
  Common: 'bg-[#9FB0C7]',
};

// All values verified >= 4.8:1 contrast against #131B2E and #0B101B
export const RARITY_TEXT_COLOR: Record<Rarity, string> = {
  Divine: 'text-[#FCD34D]',
  Secret: 'text-[#FDA4AF]',
  Limited: 'text-[#FDBA74]',
  Mythic: 'text-[#D8B4FE]',
  Legendary: 'text-[#FDE68A]',
  Epic: 'text-[#93C5FD]',
  Rare: 'text-[#6EE7B7]',
  Common: 'text-[#CBD5E1]',
};

export const ELEMENT_LABEL_UA: Record<Element, string> = {
  Fire: 'Вогонь',
  Water: 'Вода',
  Nature: 'Природа',
  Light: 'Світло',
  Dark: 'Темрява',
};

export const ELEMENT_BADGE_STYLE: Record<Element, string> = {
  Fire: 'border-[#FB7185]/40 bg-[#FB7185]/12 text-[#FDA4AF]',
  Water: 'border-[#38BDF8]/40 bg-[#38BDF8]/12 text-[#7DD3FC]',
  Nature: 'border-[#34D399]/40 bg-[#34D399]/12 text-[#6EE7B7]',
  Light: 'border-[#F59E0B]/40 bg-[#F59E0B]/12 text-[#FCD34D]',
  Dark: 'border-[#C084FC]/40 bg-[#C084FC]/12 text-[#D8B4FE]',
};

export const CONTENT_MODE_LABEL_UA: Record<ContentMode, string> = {
  Raid: 'Рейди',
  ElementalRush: 'Elemental Rush',
  WorldBoss: 'World Boss',
  GuildBoss: 'Бос Гільдії',
  Story: 'Сюжет World 2',
  Infinite: 'Infinite Хвилі',
  ArenaPvP: 'Arena PvP',
};

export const ROLE_LABEL_UA: Record<Role, string> = {
  DPS: 'DPS',
  Tank: 'Танк',
  Support: 'Сапорт',
};

export const ACQUISITION_LABEL_UA: Record<AcquisitionCategory, string> = {
  Raid: 'Рейд',
  ElementalRush: 'Elemental Rush',
  WorldBoss: 'World Boss',
  SecretBoss: 'Secret Boss',
  Blacksmith: 'Крафт у Коваля',
  Story: 'Сюжет (Story)',
  Event: 'Івент / Сезон',
  Egg: 'Яйця (Eggs)',
  TradingOnly: 'Тільки Трейд',
};

export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (abs >= 10_000) return `${(value / 1_000).toFixed(1)}K`;
  return Math.round(value).toLocaleString('uk-UA');
}

export function formatSignedPct(value: number): string {
  if (!Number.isFinite(value) || Math.abs(value) < 0.05) return '0.0%';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(1)}%`;
}

export function summarizeStatBlockUa(stats: StatBlock): string[] {
  const parts: string[] = [];
  if (stats.atkFlat) parts.push(`+${Math.round(stats.atkFlat)} ATK`);
  if (stats.atkPct) parts.push(`+${Math.round(stats.atkPct)}% ATK`);
  if (stats.hpFlat) parts.push(`+${Math.round(stats.hpFlat)} HP`);
  if (stats.hpPct) parts.push(`+${Math.round(stats.hpPct)}% HP`);
  if (stats.defensePct) parts.push(`+${stats.defensePct.toFixed(1).replace(/\.0$/, '')}% Броні`);
  if (stats.critChancePct) parts.push(`+${stats.critChancePct.toFixed(1).replace(/\.0$/, '')}% Крит шанс`);
  if (stats.critDmgPct) parts.push(`+${stats.critDmgPct.toFixed(1).replace(/\.0$/, '')}% Крит урон`);
  if (stats.atkSpeedPct) parts.push(`+${stats.atkSpeedPct.toFixed(1).replace(/\.0$/, '')}% Швидкість`);
  if (stats.specialDmgPct) parts.push(`+${stats.specialDmgPct.toFixed(1).replace(/\.0$/, '')}% Special`);
  if (stats.energyGainPct) parts.push(`+${stats.energyGainPct.toFixed(1).replace(/\.0$/, '')}% Енергія`);
  if (stats.dodgePct) parts.push(`+${stats.dodgePct.toFixed(1).replace(/\.0$/, '')}% Ухилення`);
  if (stats.healingPct) parts.push(`+${stats.healingPct.toFixed(1).replace(/\.0$/, '')}% Лікування`);
  if (stats.lifestealPct) parts.push(`+${stats.lifestealPct.toFixed(1).replace(/\.0$/, '')}% Вампіризм`);
  if (stats.bossDmgPct) parts.push(`+${stats.bossDmgPct.toFixed(1).replace(/\.0$/, '')}% По босах`);
  return parts;
}
