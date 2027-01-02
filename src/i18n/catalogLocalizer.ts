import type {
  BossDef,
  CrestDef,
  GameCatalog,
  GearDef,
  GuildSkillTier,
  HeroDef,
  KitchenFoodDef,
  PetAmuletDef,
  PetDef,
  TeamBlueprintDef,
  TeamUpDef,
} from '../types/game';
import type { Locale } from './types';
import {
  ACQUISITION_LABELS,
  ELEMENT_LABELS,
  MODE_LABELS,
  ROLE_LABELS,
  summarizeStatBlock,
} from './uiStrings';

// Phrase replacements for clean Ukrainian -> Russian game terminology (zero UA-only letters left)
const UA_TO_RU_PHRASES: [RegExp, string][] = [
  [/Біржа Exchange/g, 'Биржа Exchange'],
  [/Біржі Exchange/g, 'Бирже Exchange'],
  [/Тільки Біржа Exchange/g, 'Только Биржа Exchange'],
  [/або Біржа Exchange/g, 'или Биржа Exchange'],
  [/або Трейд на біржі/g, 'или Трейд на бирже'],
  [/або Трейд/g, 'или Трейд'],
  [/Крафт у Коваля/g, 'Крафт у Кузнеца'],
  [/у Коваля/g, 'у Кузнеца'],
  [/Коваль/g, 'Кузнец'],
  [/Постійний рейд Патчу 26\.12/g, 'Постоянный рейд Патча 26.12'],
  [/Патчу 26\.12/g, 'Патча 26.12'],
  [/Патч 26\.12/g, 'Патч 26.12'],
  [/Лімітований банер/g, 'Лимитированный баннер'],
  [/Стандартний Банер/g, 'Стандартный баннер'],
  [/Ексклюзивний Bundle/g, 'Эксклюзивный Bundle'],
  [/Зимовий івент/g, 'Зимний ивент'],
  [/Івентовий/g, 'Ивентовый'],
  [/Івент/g, 'Ивент'],
  [/Сезон Гільдії/g, 'Сезон Гильдии'],
  [/Світовий бос/g, 'Мировой босс'],
  [/Секретний Бос/g, 'Секретный Босс'],
  [/мішки нагород/g, 'мешки наград'],
  [/мішків/g, 'мешков'],
  [/мішок/g, 'мешок'],
  [/шкоди по босах/g, 'урона по боссам'],
  [/урону по босах/g, 'урона по боссам'],
  [/шкоди/g, 'урона'],
  [/босах/g, 'боссам'],
  [/боса/g, 'босса'],
  [/босу/g, 'боссу'],
  [/бос/g, 'босс'],
  [/гільдії/g, 'гильдии'],
  [/гільдійського/g, 'гильдейского'],
  [/Гільдія/g, 'Гильдия'],
  [/ТІЛЬКИ/g, 'ТОЛЬКО'],
  [/тільки/g, 'только'],
  [/або/g, 'или'],
  [/та/g, 'и'],
  [/із/g, 'из'],
  [/для/g, 'для'],
  [/від/g, 'от'],
  [/під/g, 'под'],
  [/при/g, 'при'],
  [/над/g, 'над'],
  [/що/g, 'что'],
  [/який/g, 'который'],
  [/яка/g, 'которая'],
  [/які/g, 'которые'],
  [/усіх/g, 'всех'],
  [/всіх/g, 'всех'],
  [/усій/g, 'всей'],
  [/всій/g, 'всей'],
  [/команді/g, 'команде'],
  [/командної/g, 'командной'],
  [/командний/g, 'командный'],
  [/командні/g, 'командные'],
  [/командну/g, 'командную'],
  [/пачки/g, 'команды'],
  [/пачці/g, 'команде'],
  [/пачку/g, 'команду'],
  [/шмоту/g, 'снаряжения'],
  [/шмот/g, 'снаряжение'],
  [/спорядження/g, 'снаряжение'],
  [/хілери/g, 'хилеры'],
  [/хілер/g, 'хилер'],
  [/хілу/g, 'хила'],
  [/підхіл/g, 'подхил'],
  [/лікування/g, 'лечения'],
  [/відновлює/g, 'восстанавливает'],
  [/знімає/g, 'снимает'],
  [/заливає/g, 'заливает'],
  [/енергію/g, 'энергию'],
  [/енергії/g, 'энергии'],
  [/швидкості/g, 'скорости'],
  [/швидкість/g, 'скорость'],
  [/криту/g, 'крита'],
  [/крит урону/g, 'крит урона'],
  [/вампіризму/g, 'вампиризма'],
  [/ухилення/g, 'уклонения'],
  [/живучості/g, 'выживаемости'],
  [/виживання/g, 'выживания'],
  [/захист/g, 'защиту'],
  [/броні/g, 'брони'],
  [/броню/g, 'броню'],
  [/передньої лінії/g, 'передней линии'],
  [/задньої лінії/g, 'задней линии'],
  [/передня лінія/g, 'передняя линия'],
  [/задня лінія/g, 'задняя линия'],
  [/зв’язка/g, 'связка'],
  [/зв’язку/g, 'связку'],
  [/зв’язки/g, 'связки'],
  [/пробудження/g, 'пробуждение'],
  [/Пробудження/g, 'Пробуждение'],
  [/Пробуджується у/g, 'Пробуждается в'],
  [/Сюжетні/g, 'Сюжетные'],
  [/Сюжет/g, 'Сюжет'],
  [/сюжету/g, 'сюжета'],
  [/Рейди/g, 'Рейды'],
  [/Рейдів/g, 'Рейдов'],
  [/рейд/g, 'рейд'],
  [/Вогню/g, 'Огня'],
  [/Вогонь/g, 'Огонь'],
  [/Світла/g, 'Света'],
  [/Світло/g, 'Свет'],
  [/Темряви/g, 'Тьмы'],
  [/Темрява/g, 'Тьма'],
  [/Природи/g, 'Природы'],
  [/Природа/g, 'Природа'],
  [/Води/g, 'Воды'],
  [/героїв/g, 'героев'],
  [/героям/g, 'героям'],
  [/герої/g, 'герои'],
  [/герой/g, 'герой'],
  [/бійці/g, 'бойцы'],
  [/бієць/g, 'боец'],
  [/ворогів/g, 'врагов'],
  [/ворогу/g, 'врагу'],
  [/вороги/g, 'враги'],
  [/хвилі/g, 'волны'],
  [/хвиль/g, 'волн'],
  [/хвиля/g, 'волна'],
  [/кожні/g, 'каждые'],
  [/ролів/g, 'роллов'],
  [/рол/g, 'ролл'],
  [/пета/g, 'питомца'],
  [/петів/g, 'питомцев'],
  [/пет/g, 'питомец'],
  [/амулета/g, 'чарма'],
  [/амулет/g, 'чарм'],
  [/гемів/g, 'гемов'],
  [/Геми/g, 'Гемы'],
  [/рівнів/g, 'уровней'],
  [/рівня/g, 'уровня'],
  [/рівень/g, 'уровень'],
  [/сили/g, 'силы'],
  [/домен/g, 'домен'],
  [/домену/g, 'домена'],
  [/наносить/g, 'наносит'],
  [/дає/g, 'даёт'],
  [/має/g, 'имеет'],
  [/тримає/g, 'держит'],
  [/працює/g, 'работает'],
  [/і/g, 'и'],
  [/І/g, 'И'],
  [/ї/g, 'и'],
  [/Ї/g, 'И'],
  [/є/g, 'е'],
  [/Є/g, 'Е'],
  [/ґ/g, 'г'],
  [/Ґ/g, 'Г'],
  [/’/g, "'"],
];

export function uaToRu(text: string): string {
  let out = text;
  for (const [re, rep] of UA_TO_RU_PHRASES) {
    out = out.replace(re, rep);
  }
  return out;
}

const EN_SOURCE_PHRASES: [RegExp, string][] = [
  [/Біржа Exchange/g, 'Exchange Trading'],
  [/Тільки Біржа Exchange/g, 'Exchange Trading only'],
  [/або Біржа Exchange/g, 'or Exchange Trading'],
  [/або Трейд на біржі/g, 'or Exchange Trading'],
  [/або Трейд/g, 'or Trading'],
  [/Крафт у Коваля/g, 'Blacksmith Craft'],
  [/Коваль/g, 'Blacksmith'],
  [/Постійний рейд Патчу 26\.12/g, 'Update 5 Raid'],
  [/Новий постійний рейд Патчу 26\.12/g, 'Update 5 Raid'],
  [/Сезон Гільдії 26\.12/g, 'Guild Reaper Season (Update 5)'],
  [/Лімітований банер/g, 'Limited Banner'],
  [/Стандартний Банер/g, 'Standard Banner'],
  [/Mythic Призов/g, 'Mythic Summon'],
  [/Divine Призов/g, 'Divine Summon'],
  [/Secret Призов/g, 'Secret Summon'],
  [/Ексклюзивний Bundle/g, 'Exclusive Bundle'],
  [/Глава/g, 'Ch.'],
  [/Бос/g, 'Boss'],
  [/Рейди/g, 'Raids'],
  [/Рейд/g, 'Raid'],
  [/Сюжет/g, 'Story'],
  [/Рол за Crest Tokens/g, 'Crest Token Roll'],
  [/гарант Secret на 10,000 ролів/g, 'Secret pity at 10,000 rolls'],
  [/шанс/g, 'rate'],
  [/дроп/g, 'drop'],
  [/із/g, 'from'],
  [/або/g, 'or'],
];

function cleanEnFallback(raw: string, fallback: string): string {
  let out = raw;
  for (const [re, rep] of EN_SOURCE_PHRASES) {
    out = out.replace(re, rep);
  }
  // If any Cyrillic remains, use the structured English fallback so EN stays 100% English
  if (/[А-Яа-яЁёІіЇїЄєҐґ]/.test(out)) {
    return fallback;
  }
  return out;
}

export function localizeBoss(boss: BossDef, locale: Locale): {
  name: string;
  category: string;
  mechanics: string;
  notableDrops: string;
} {
  if (locale === 'ua') {
    return {
      name: boss.nameUa,
      category: boss.categoryUa,
      mechanics: boss.mechanicsUa,
      notableDrops: boss.notableDropsUa,
    };
  }
  if (locale === 'en') {
    const modeLabel = MODE_LABELS.en[boss.mode];
    const parts: string[] = [];
    if (boss.requiredCounterElement) {
      parts.push(
        `${boss.requiredCounterElement}-only domain (+25% counter bonus, -50% healing).`,
      );
    }
    if (boss.enragePer10sPct) {
      parts.push(`Enrages +${boss.enragePer10sPct}% every 10s`);
    }
    if (boss.shieldHpPct) {
      parts.push(`shield at ${boss.shieldHpPct}% HP`);
    }
    parts.push(`Base armor ${Math.round(boss.baseArmor * 100)}%, fight timer ${boss.durationSec}s.`);
    const cleanDrops = boss.notableDropsUa
      .replace(/Герой /g, 'Hero ')
      .replace(/\(Secret [^)]+\)/g, '(Secret)')
      .replace(/\(Mythic [^)]+\)/g, '(Mythic)')
      .replace(/\(по 20 за мішок\)/g, '(20/bag)')
      .replace(/Геми та Ore/g, 'Gems & Ore')
      .replace(/за 3★ закриття карти/g, '(3-star clear)')
      .replace(/\(Патч 26\.12\)/g, '(Update 5)')
      .replace(/\(на Reaper Raven\)/g, '(for Reaper Raven)')
      .replace(/Arena Tokens для Arena Shop, сезонні скрині та ексклюзивні титули/g, 'Arena Tokens, Seasonal Chests, Titles');
    return {
      name: boss.name,
      category: `${modeLabel} · ${boss.element}`,
      mechanics: parts.join(' · '),
      notableDrops: cleanEnFallback(cleanDrops, `${modeLabel} endgame drops`),
    };
  }
  return {
    name: uaToRu(boss.nameUa),
    category: uaToRu(boss.categoryUa),
    mechanics: uaToRu(boss.mechanicsUa),
    notableDrops: uaToRu(boss.notableDropsUa),
  };
}

export function localizeFood(food: KitchenFoodDef, locale: Locale): {
  label: string;
  summary: string;
} {
  if (locale === 'ua') {
    return { label: food.nameUa, summary: food.summaryUa };
  }
  const pills = summarizeStatBlock(food.buffStats, locale);
  if (locale === 'en') {
    const suffix =
      food.id === 'taiyaki'
        ? '+10% Gems'
        : food.id === 'ramen'
          ? '0.5% HP/s regen'
          : pills.join(', ');
    return {
      label: suffix ? `${food.name} (${suffix})` : food.name,
      summary: `${food.name}: ${suffix || 'Kitchen buff'} (stacks up to 5h).`,
    };
  }
  const suffix =
    food.id === 'taiyaki'
      ? '+10% Гемы'
      : food.id === 'ramen'
        ? 'Реген 0.5% HP/с'
        : pills.join(', ');
  return {
    label: suffix ? `${food.name} (${suffix})` : food.name,
    summary: uaToRu(food.summaryUa),
  };
}

export function localizeGuildTier(tier: GuildSkillTier, locale: Locale): string {
  if (locale === 'en') {
    if (tier === 'None') return 'No Guild Buffs';
    if (tier === 'Mid') return 'Guild Lv.35 (Mid Skill Trees)';
    return 'Guild Lv.75 (All 15 Guild Skills)';
  }
  if (locale === 'ru') {
    if (tier === 'None') return 'Без баффов гильдии';
    if (tier === 'Mid') return 'Гильдия Lv.35 (Средние ветки)';
    return 'Гильдия Lv.75 (Все 15 навыков)';
  }
  if (tier === 'None') return 'Без бафів гільдії';
  if (tier === 'Mid') return 'Гільдія Lv.35 (Середні дерева)';
  return 'Гільдія Lv.75 (Усі 15 Guild Skills)';
}

export function localizeTeamUp(bond: TeamUpDef, locale: Locale): {
  subtitle: string;
  summary: string;
} {
  if (locale === 'ua') {
    return { subtitle: bond.nameUa, summary: bond.summaryUa };
  }
  const pills = summarizeStatBlock(bond.bonusStats, locale);
  if (bond.damageReductionPct) {
    pills.push(
      locale === 'en'
        ? `-${bond.damageReductionPct}% DMG Taken`
        : `-${bond.damageReductionPct}% Входящего урона`,
    );
  }
  if (bond.waveStartEffect) {
    const eff = bond.waveStartEffect;
    pills.push(
      locale === 'en'
        ? `Wave start: ${eff.type} (${eff.valuePct}%, ${eff.durationSec}s)`
        : `Старт волны: ${eff.type} (${eff.valuePct}%, ${eff.durationSec}с)`,
    );
  }
  return {
    subtitle: locale === 'en' ? bond.rarityLabel : uaToRu(bond.nameUa),
    summary: pills.join(' · '),
  };
}

export function localizeGear(g: GearDef, locale: Locale): {
  dropSource: string;
  passive: string;
  bestFor: string;
} {
  if (locale === 'ua') {
    return { dropSource: g.dropSourceUa, passive: g.passiveUa, bestFor: g.bestForUa };
  }
  if (locale === 'en') {
    const parts: string[] = [];
    if (g.passiveName) parts.push(`${g.passiveName}:`);
    if (g.conditionalBonus) {
      parts.push(`+${g.conditionalBonus.dmgBonusPct}% DMG vs ${g.conditionalBonus.requiresStatus}.`);
    }
    if (g.rampBonus) {
      parts.push(`+${g.rampBonus.atkPctPerHit}% ATK per hit up to +${g.rampBonus.maxAtkPct}%.`);
    }
    if (g.statusInflictions?.length) {
      parts.push(`Applies ${g.statusInflictions.map((s) => s.type).join(' & ')}.`);
    }
    if (g.teamAura) {
      const auraPills = summarizeStatBlock(
        {
          atkPct: g.teamAura.atkPct,
          hpPct: g.teamAura.hpPct,
          atkSpeedPct: g.teamAura.atkSpeedPct,
          energyGainPct: g.teamAura.energyGainPct,
          bossDmgPct: g.teamAura.bossDmgPct,
        },
        'en',
      );
      if (g.teamAura.damageTakenAmpPct) auraPills.push(`+${g.teamAura.damageTakenAmpPct}% Team DMG Amp`);
      if (g.teamAura.damageReductionPct) auraPills.push(`-${g.teamAura.damageReductionPct}% DMG Taken`);
      if (auraPills.length) parts.push(`Team aura: ${auraPills.join(', ')}.`);
    }
    if (g.activeAbility) {
      parts.push(
        `Active ${g.activeAbility.name} (${g.activeAbility.cooldownSec}s CD)${
          g.activeAbility.atkMultiplierPct ? `: ${g.activeAbility.atkMultiplierPct}% ATK` : ''
        }.`,
      );
    }
    return {
      dropSource: cleanEnFallback(g.dropSourceUa, `${ACQUISITION_LABELS.en[g.acquisitionCategory]} (${g.rarity})`),
      passive: parts.length > 0 ? parts.join(' ') : `${g.tier}-Tier ${g.rarity} ${g.role} equipment.`,
      bestFor: `Best for ${g.recommendedRoles.join(' / ')} (${g.tier}-Tier).`,
    };
  }
  return {
    dropSource: uaToRu(g.dropSourceUa),
    passive: uaToRu(g.passiveUa),
    bestFor: uaToRu(g.bestForUa),
  };
}

export function localizeHero(h: HeroDef, locale: Locale): {
  summary: string;
  dropSource: string;
  awakeningNote?: string;
  awakeningCost?: string;
} {
  if (locale === 'ua') {
    return {
      summary: h.summaryUa,
      dropSource: h.dropSourceUa,
      awakeningNote: h.awakenedBonus?.noteUa,
      awakeningCost: h.awakeningCostUa,
    };
  }
  if (locale === 'en') {
    const parts: string[] = [
      `${h.rarity} ${h.element} ${h.role} (${h.attackType}, Tier ${h.tier}).`,
    ];
    if (h.bossDamageBonusPct > 0) parts.push(`+${h.bossDamageBonusPct}% Boss DMG.`);
    if (h.statusInflictions?.length) {
      parts.push(`Inflicts ${h.statusInflictions.map((s) => s.type).join(', ')}.`);
    }
    if (h.hasAntiHeal) parts.push('Anti-Heal.');
    if (h.hasEnergyLock) parts.push('Wave-start Energy Lock.');
    if (h.teamAura) {
      const a = summarizeStatBlock(
        {
          atkPct: h.teamAura.atkPct,
          atkSpeedPct: h.teamAura.atkSpeedPct,
          energyGainPct: h.teamAura.energyGainPct,
          bossDmgPct: h.teamAura.bossDmgPct,
        },
        'en',
      );
      if (a.length) parts.push(`Team aura: ${a.join(', ')}.`);
    }
    return {
      summary: parts.join(' '),
      dropSource: cleanEnFallback(h.dropSourceUa, `${h.rarity} Summon / Exchange`),
      awakeningNote: h.awakenedName
        ? `Awakens into ${h.awakenedName} (Lv.80 cap).`
        : undefined,
      awakeningCost: h.awakeningCostUa
        ? cleanEnFallback(h.awakeningCostUa, h.rarity === 'Mythic' ? '6,000 Awakening Stones' : 'Gems at Lv.60')
        : undefined,
    };
  }
  return {
    summary: uaToRu(h.summaryUa),
    dropSource: uaToRu(h.dropSourceUa),
    awakeningNote: h.awakenedBonus?.noteUa ? uaToRu(h.awakenedBonus.noteUa) : undefined,
    awakeningCost: h.awakeningCostUa ? uaToRu(h.awakeningCostUa) : undefined,
  };
}

export function localizeCrest(c: CrestDef, locale: Locale): {
  summary: string;
  dropSource: string;
} {
  if (locale === 'ua') {
    return { summary: c.summaryUa, dropSource: c.dropSourceUa };
  }
  if (locale === 'en') {
    return {
      summary: `${c.rarity} Crest recommended for ${c.recommendedRoles.join(' / ')}: ${summarizeStatBlock(c.stats, 'en').join(', ')}.`,
      dropSource: `Crest Token Roll (${c.dropChancePct}%${c.pityRolls ? `, pity at ${c.pityRolls.toLocaleString('en-US')}` : ''}).`,
    };
  }
  return {
    summary: uaToRu(c.summaryUa),
    dropSource: uaToRu(c.dropSourceUa),
  };
}

export function localizePet(p: PetDef, locale: Locale): {
  eggSource: string;
  dropRate?: string;
  activeDesc: string;
  summary: string;
} {
  if (locale === 'ua') {
    return {
      eggSource: p.eggSourceUa,
      dropRate: p.dropChanceNoteUa,
      activeDesc: p.activeSkill.descriptionUa,
      summary: p.summaryUa,
    };
  }
  if (locale === 'en') {
    const activeParts: string[] = [];
    if (p.activeSkill.atkMultiplierPct) activeParts.push(`${p.activeSkill.atkMultiplierPct}% team ATK`);
    if (p.activeSkill.energyRestorePct) activeParts.push(`+${p.activeSkill.energyRestorePct}% team Energy`);
    if (p.healTeamHpPerSecPct) activeParts.push('team heal');
    if (p.statusInflictions?.length) activeParts.push(p.statusInflictions.map((s) => s.type).join('/'));
    const activeDesc = `${p.activeSkill.name} (${p.activeSkill.intervalSec}s CD): ${activeParts.join(', ') || 'team utility'}.`;
    return {
      eggSource: cleanEnFallback(p.eggSourceUa, `${ACQUISITION_LABELS.en[p.acquisitionCategory]} (${p.rarity})`),
      dropRate: p.dropChanceNoteUa ? cleanEnFallback(p.dropChanceNoteUa, `${p.rarity} hatch`) : undefined,
      activeDesc,
      summary: `${p.rarity} ${p.role} Pet (Tier ${p.tier}) · ${summarizeStatBlock(p.teamBuffs, 'en').join(', ')}.`,
    };
  }
  return {
    eggSource: uaToRu(p.eggSourceUa),
    dropRate: p.dropChanceNoteUa ? uaToRu(p.dropChanceNoteUa) : undefined,
    activeDesc: uaToRu(p.activeSkill.descriptionUa),
    summary: uaToRu(p.summaryUa),
  };
}

export function localizeAmulet(a: PetAmuletDef, locale: Locale): {
  dropSource: string;
  summary: string;
} {
  if (locale === 'ua') {
    return { dropSource: a.dropSourceUa, summary: a.summaryUa };
  }
  if (locale === 'en') {
    const mods = summarizeStatBlock(a.teamModifiers, 'en');
    return {
      dropSource: cleanEnFallback(a.dropSourceUa, `${ACQUISITION_LABELS.en[a.acquisitionCategory]} (${a.rarity})`),
      summary: `+${a.petStatMultiplierPct}% active pet stats${mods.length ? ` · Team: ${mods.join(', ')}` : ''}.`,
    };
  }
  return {
    dropSource: uaToRu(a.dropSourceUa),
    summary: uaToRu(a.summaryUa),
  };
}

export function localizeBlueprint(
  bp: TeamBlueprintDef,
  catalog: GameCatalog,
  locale: Locale,
): {
  title: string;
  stageTag: string;
  recommendedPower: string;
  summary: string;
  substitutions: string[];
  roadmapSteps: string[];
} {
  if (locale === 'ua') {
    return {
      title: bp.titleUa,
      stageTag: bp.stageTagUa,
      recommendedPower: bp.recommendedPowerUa,
      summary: bp.summaryUa,
      substitutions: bp.substitutionsUa,
      roadmapSteps: bp.roadmapStepsUa,
    };
  }
  if (locale === 'en') {
    const boss = catalog.bosses.find((b) => b.id === bp.bossId);
    const heroNames = bp.heroIds.map((id, i) => {
      const h = catalog.heroes.find((x) => x.id === id);
      return bp.awakenedFlags[i] && h?.awakenedName ? h.awakenedName : (h?.name ?? id);
    });
    return {
      title: `${MODE_LABELS.en[bp.targetMode]}: ${heroNames[0]} + ${heroNames[1]} (${boss?.name ?? bp.targetMode})`,
      stageTag: `${MODE_LABELS.en[bp.targetMode]} Preset`,
      recommendedPower: cleanEnFallback(bp.recommendedPowerUa, 'Endgame Power'),
      summary: `Curated 4-hero formation (${heroNames.join(', ')}) tuned for ${boss?.name ?? bp.targetMode} with Front-2 / Back-2 positioning.`,
      substitutions: [
        `Swap any missing carry/support with your highest-tier owned ${boss?.requiredCounterElement ?? ''} unit in My Box.`.replace('  ', ' '),
      ],
      roadmapSteps: [
        `Equip recommended gear & crests on ${heroNames[0]} (Frontline) and ${heroNames[1]} (Main Carry).`,
        `Farm ${boss?.name ?? 'Raids'} for Secret/Mythic drops and Awakening Stones.`,
        'Keep a 5-hour Kitchen food buff (Cosmic Parfait / Fire Curry) active before boss runs.',
      ],
    };
  }
  return {
    title: uaToRu(bp.titleUa),
    stageTag: uaToRu(bp.stageTagUa),
    recommendedPower: uaToRu(bp.recommendedPowerUa),
    summary: uaToRu(bp.summaryUa),
    substitutions: bp.substitutionsUa.map(uaToRu),
    roadmapSteps: bp.roadmapStepsUa.map(uaToRu),
  };
}

export function getElementLabel(el: HeroDef['element'], locale: Locale): string {
  return ELEMENT_LABELS[locale][el];
}

export function getRoleLabel(role: HeroDef['role'], locale: Locale): string {
  return ROLE_LABELS[locale][role];
}
