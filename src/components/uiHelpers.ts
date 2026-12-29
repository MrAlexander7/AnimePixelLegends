import type { AcquisitionCategory, Element, Rarity, Role, StatBlock } from '../types/game';

export const RARITY_DOT_COLOR: Record<Rarity, string> = {
  Divine: 'bg-[#e6b956]',
  Secret: 'bg-[#d95b5b]',
  Limited: 'bg-[#d97a4a]',
  Mythic: 'bg-[#a474db]',
  Legendary: 'bg-[#d49a45]',
  Epic: 'bg-[#5c94d8]',
  Rare: 'bg-[#58b07c]',
  Common: 'bg-[#7d8491]',
};

export const RARITY_TEXT_COLOR: Record<Rarity, string> = {
  Divine: 'text-[#ebd08c]',
  Secret: 'text-[#e88b8b]',
  Limited: 'text-[#e6a17c]',
  Mythic: 'text-[#bfa0e8]',
  Legendary: 'text-[#e2b874]',
  Epic: 'text-[#8db6e8]',
  Rare: 'text-[#86cba1]',
  Common: 'text-[#9ca3af]',
};

export const ELEMENT_LABEL_UA: Record<Element, string> = {
  Fire: 'Вогонь',
  Water: 'Вода',
  Nature: 'Природа',
  Light: 'Світло',
  Dark: 'Темрява',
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
