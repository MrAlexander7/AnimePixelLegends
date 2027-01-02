import type {
  AccountBuffs,
  AcquisitionCategory,
  BossDef,
  GameCatalog,
  OwnedRoster,
  RollGrade,
  SlotTarget,
  SquadLoadout,
} from '../types/game';
import type { Locale } from '../i18n/types';
import {
  localizeAmulet,
  localizeBoss,
  localizeCrest,
  localizeGear,
  localizeHero,
  localizePet,
  uaToRu,
} from '../i18n/catalogLocalizer';
import { evaluateSquadAgainstBoss, type SquadEvaluation } from './combatEngine';
import { getHeroMaxLevel } from './statCalculator';

export type { SlotTarget };

export interface RankedCandidate {
  entityId: string;
  name: string;
  rarity: string;
  role?: string;
  acquisitionCategory?: AcquisitionCategory;
  dropSourceUa: string;
  practicalDamageDeltaPct: number;
  sustainedDpsDeltaPct: number;
  ehpDeltaPct: number;
  newPracticalDamage: number;
  newSustainedDps: number;
  newFrontlineEhp: number;
  survivesFullFight: boolean;
  reasonsUa: string[];
  isCurrent: boolean;
}

export interface ReplacementOption {
  entityId: string;
  name: string;
  labelUa: string;
  dropSourceUa: string;
  impactDeltaPct: number;
  ehpDeltaPct: number;
  /** Copies in My Box (only filled when an OwnedRoster is passed to the advisor). */
  ownedCopies?: number;
}

export interface DiagnosticFinding {
  id: string;
  severity: 'critical' | 'warning' | 'tip';
  slotTarget: SlotTarget;
  heroNameUa?: string;
  currentItemName: string;
  titleUa: string;
  reasonUa: string;
  replacements: ReplacementOption[];
}

export interface SquadUpgradeTip {
  id: string;
  titleUa: string;
  detailUa: string;
  gainPct: number;
  heroIndex?: number;
}

export interface HeroAdviceLine {
  id: string;
  severity: 'critical' | 'warning' | 'tip';
  textUa: string;
  gainPct?: number;
  apply?: { target: SlotTarget; entityId: string; labelUa: string; ownedCopies?: number };
}

/** Compact per-hero advice (max 3 lines) built from already-computed advisor output. */
export function collectHeroAdvice(
  findings: DiagnosticFinding[],
  tips: SquadUpgradeTip[],
  heroIndex: number,
): HeroAdviceLine[] {
  const lines: HeroAdviceLine[] = [];
  for (const f of findings) {
    const t = f.slotTarget;
    if ((t.kind !== 'gear' && t.kind !== 'crest') || t.heroIndex !== heroIndex) continue;
    const rep = f.replacements[0];
    lines.push({
      id: f.id,
      severity: f.severity,
      textUa: rep
        ? `${f.currentItemName} → ${rep.name}`
        : f.titleUa,
      gainPct: rep?.impactDeltaPct,
      apply: rep
        ? { target: t, entityId: rep.entityId, labelUa: rep.name, ownedCopies: rep.ownedCopies }
        : undefined,
    });
  }
  for (const tip of tips) {
    if (tip.heroIndex !== heroIndex) continue;
    lines.push({ id: tip.id, severity: 'tip', textUa: tip.titleUa, gainPct: tip.gainPct });
  }
  const rank = { critical: 0, warning: 1, tip: 2 } as const;
  lines.sort(
    (a, b) => rank[a.severity] - rank[b.severity] || (b.gainPct ?? 0) - (a.gainPct ?? 0),
  );
  // keep the list sorted by gain inside the same severity, but cap to 3
  return lines.slice(0, 3).sort((a, b) => (b.gainPct ?? 0) - (a.gainPct ?? 0));
}

function cloneSquad(squad: SquadLoadout): SquadLoadout {
  return {
    ...squad,
    heroes: [
      { ...squad.heroes[0], gear: [squad.heroes[0].gear[0], squad.heroes[0].gear[1]] },
      { ...squad.heroes[1], gear: [squad.heroes[1].gear[0], squad.heroes[1].gear[1]] },
      { ...squad.heroes[2], gear: [squad.heroes[2].gear[0], squad.heroes[2].gear[1]] },
      { ...squad.heroes[3], gear: [squad.heroes[3].gear[0], squad.heroes[3].gear[1]] },
    ],
    pet: {
      ...squad.pet,
      amulet: squad.pet.amulet ? { ...squad.pet.amulet } : null,
    },
  };
}

function pctDelta(nextVal: number, baseVal: number): number {
  if (baseVal <= 0) return nextVal > 0 ? 100 : 0;
  return ((nextVal - baseVal) / baseVal) * 100;
}

function buildReasonsUa(
  baseEval: SquadEvaluation,
  nextEval: SquadEvaluation,
  target: SlotTarget,
  entityId: string,
  squadAfter: SquadLoadout,
  catalog: GameCatalog,
  boss: BossDef,
  locale: Locale = 'ua',
): string[] {
  const reasons: string[] = [];
  const tx = (ua: string, en: string, ru?: string) =>
    locale === 'en' ? en : locale === 'ru' ? (ru ?? uaToRu(ua)) : ua;

  if (!baseEval.survivesFullFight && nextEval.expectedSurvivalSec > baseEval.expectedSurvivalSec + 4) {
    reasons.push(
      tx(
        `Подовжує життя танка з ${Math.round(baseEval.expectedSurvivalSec)}с до ${Math.round(nextEval.expectedSurvivalSec)}с (більше реального урону за бій)`,
        `Extends tank survival from ${Math.round(baseEval.expectedSurvivalSec)}s to ${Math.round(nextEval.expectedSurvivalSec)}s (more practical fight damage)`,
        `Продлевает жизнь танка с ${Math.round(baseEval.expectedSurvivalSec)}с до ${Math.round(nextEval.expectedSurvivalSec)}с (больше реального урона за бой)`,
      ),
    );
  } else if (baseEval.survivesFullFight && !nextEval.survivesFullFight) {
    reasons.push(
      tx(
        `Ризик вайпу: фронтлайн падає на ${Math.round(nextEval.expectedSurvivalSec)}с із ${boss.durationSec}с`,
        `Wipe risk: frontline falls at ${Math.round(nextEval.expectedSurvivalSec)}s of ${boss.durationSec}s`,
        `Риск вайпа: фронтлайн падает на ${Math.round(nextEval.expectedSurvivalSec)}с из ${boss.durationSec}с`,
      ),
    );
  }

  if (target.kind === 'gear') {
    const g = catalog.gear.find((x) => x.id === entityId);
    const slot = squadAfter.heroes[target.heroIndex];
    const hero = slot.heroId ? catalog.heroes.find((h) => h.id === slot.heroId) : null;
    if (g) {
      if (nextEval.heroBreakdowns[target.heroIndex].duplicateGearWarning) {
        reasons.push(
          tx(
            'Дублікат на одному герої: унікальна пасивка та активка не спрацьовують двічі',
            'Duplicate on same hero: unique passive and active do not stack twice',
            'Дубликат на одном герое: уникальная пассивка и активка не срабатывают дважды',
          ),
        );
      }
      if (g.conditionalBonus) {
        const up =
          g.conditionalBonus.requiresStatus === 'Burn'
            ? nextEval.statusUptimes.burn
            : nextEval.statusUptimes.bleed;
        if (up >= 0.35) {
          reasons.push(
            tx(
              `Синергія ${g.conditionalBonus.requiresStatus}: аптайм у пачці ${Math.round(up * 100)}% дає +${Math.round(g.conditionalBonus.dmgBonusPct * up)}% урону`,
              `${g.conditionalBonus.requiresStatus} synergy: ${Math.round(up * 100)}% squad uptime adds +${Math.round(g.conditionalBonus.dmgBonusPct * up)}% DMG`,
              `Синергия ${g.conditionalBonus.requiresStatus}: аптайм в команде ${Math.round(up * 100)}% даёт +${Math.round(g.conditionalBonus.dmgBonusPct * up)}% урона`,
            ),
          );
        } else {
          reasons.push(
            tx(
              `Слабка синергія: потребує ${g.conditionalBonus.requiresStatus}, а в команді лише ${Math.round(up * 100)}% аптайму`,
              `Weak synergy: requires ${g.conditionalBonus.requiresStatus}, but squad uptime is only ${Math.round(up * 100)}%`,
              `Слабая синергия: требует ${g.conditionalBonus.requiresStatus}, а в команде только ${Math.round(up * 100)}% аптайма`,
            ),
          );
        }
      }
      if (g.statusInflictions?.some((s) => s.type === 'ArmorBreak')) {
        if (baseEval.statusUptimes.armorBreakUptime < 0.1) {
          reasons.push(
            tx(
              'Відкриває 30% Armor Break по босу — підсилює урон усієї четвірки',
              'Unlocks 30% Armor Break on the boss — boosts damage for all 4 heroes',
              'Открывает 30% Armor Break по боссу — усиливает урон всей четвёрки',
            ),
          );
        } else if (
          nextEval.statusUptimes.armorBreakUptime >
          baseEval.statusUptimes.armorBreakUptime + 0.02
        ) {
          reasons.push(
            tx(
              `Розширює вікно Armor Break до ${Math.round(nextEval.statusUptimes.armorBreakUptime * 100)}% бою`,
              `Extends Armor Break uptime to ${Math.round(nextEval.statusUptimes.armorBreakUptime * 100)}% of the fight`,
              `Расширяет окно Armor Break до ${Math.round(nextEval.statusUptimes.armorBreakUptime * 100)}% боя`,
            ),
          );
        }
      }
      if (g.teamAura && (g.teamAura.atkPct || g.teamAura.energyGainPct || g.teamAura.damageTakenAmpPct)) {
        reasons.push(
          tx(
            'Дає командну ауру (підсилює головних керрі та частоту ультимейтів)',
            'Provides team aura (boosts main carries and ultimate frequency)',
            'Даёт командную ауру (усиливает главных керри и частоту ультимейтов)',
          ),
        );
      }
      if (hero && !g.recommendedRoles.includes(hero.role)) {
        reasons.push(
          tx(
            `Профіль предмета (${g.role}) не збігається з роллю героя (${hero.role})`,
            `Item role (${g.role}) does not match hero role (${hero.role})`,
            `Профиль предмета (${g.role}) не совпадает с ролью героя (${hero.role})`,
          ),
        );
      }
    }
  } else if (target.kind === 'crest') {
    const c = catalog.crests.find((x) => x.id === entityId);
    if (c) reasons.push(localizeCrest(c, locale).summary);
  } else if (target.kind === 'pet') {
    const p = catalog.pets.find((x) => x.id === entityId);
    if (p) reasons.push(localizePet(p, locale).summary);
  } else if (target.kind === 'petAmulet') {
    const a = catalog.petAmulets.find((x) => x.id === entityId);
    if (a) {
      const hasTeamMods = Object.keys(a.teamModifiers).length > 0;
      reasons.push(
        hasTeamMods
          ? tx(
              `+${a.petStatMultiplierPct}% до статів активного пета + прямі командні бонуси`,
              `+${a.petStatMultiplierPct}% to active pet stats + direct team bonuses`,
              `+${a.petStatMultiplierPct}% к статам активного питомца + прямые командные бонусы`,
            )
          : tx(
              `+${a.petStatMultiplierPct}% до базових статів та активки пета`,
              `+${a.petStatMultiplierPct}% to base pet stats and active skill`,
              `+${a.petStatMultiplierPct}% к базовым статам и активке питомца`,
            ),
      );
    }
  }

  if (reasons.length === 0) {
    const dmgDelta = pctDelta(nextEval.practicalTotalBossDamage, baseEval.practicalTotalBossDamage);
    reasons.push(
      Math.abs(dmgDelta) < 0.05
        ? tx('Поточний встановлений варіант', 'Currently equipped option', 'Текущий установленный вариант')
        : dmgDelta > 0
          ? tx(
              `Прямий приріст статів (+${dmgDelta.toFixed(1)}% сумарного урону за бій)`,
              `Direct stat upgrade (+${dmgDelta.toFixed(1)}% total fight damage)`,
              `Прямой прирост статов (+${dmgDelta.toFixed(1)}% суммарного урона за бой)`,
            )
          : tx(
              `Поступається поточному варіанту на ${Math.abs(dmgDelta).toFixed(1)}% за сумарним імпактом`,
              `${Math.abs(dmgDelta).toFixed(1)}% lower total impact than current item`,
              `Уступает текущему варианту на ${Math.abs(dmgDelta).toFixed(1)}% по суммарному импакту`,
            ),
    );
  }

  return reasons;
}

export function rankCandidatesForSlot(
  squad: SquadLoadout,
  boss: BossDef,
  catalog: GameCatalog,
  target: SlotTarget,
  previewOptions?: {
    rollGrade?: RollGrade;
    upgradeLevel?: number;
    includeTradingOnly?: boolean;
  },
  accountBuffs?: AccountBuffs,
  locale: Locale = 'ua',
): RankedCandidate[] {
  const includeTradingOnly = previewOptions?.includeTradingOnly ?? true;
  const baseEval = evaluateSquadAgainstBoss(squad, boss, catalog, accountBuffs);
  const results: RankedCandidate[] = [];

  if (target.kind === 'gear') {
    const currentEq = squad.heroes[target.heroIndex]?.gear[target.gearIndex] ?? null;
    const rollGrade = previewOptions?.rollGrade ?? currentEq?.rollGrade ?? 'A';
    const upgradeLevel = previewOptions?.upgradeLevel ?? currentEq?.upgradeLevel ?? 6;

    for (const g of catalog.gear) {
      const isCurrent = currentEq?.gearId === g.id;
      if (!includeTradingOnly && g.acquisitionCategory === 'TradingOnly' && !isCurrent) {
        continue;
      }
      const nextSquad = cloneSquad(squad);
      const keepExactCurrent =
        isCurrent &&
        currentEq !== null &&
        rollGrade === currentEq.rollGrade &&
        upgradeLevel === currentEq.upgradeLevel;

      nextSquad.heroes[target.heroIndex].gear[target.gearIndex] = keepExactCurrent
        ? currentEq
        : {
            gearId: g.id,
            rollGrade,
            upgradeLevel,
          };

      const nextEval = evaluateSquadAgainstBoss(nextSquad, boss, catalog, accountBuffs);
      results.push({
        entityId: g.id,
        name: g.name,
        rarity: g.rarity,
        role: g.role,
        acquisitionCategory: g.acquisitionCategory,
        dropSourceUa: localizeGear(g, locale).dropSource,
        practicalDamageDeltaPct: pctDelta(
          nextEval.practicalTotalBossDamage,
          baseEval.practicalTotalBossDamage,
        ),
        sustainedDpsDeltaPct: pctDelta(nextEval.teamSustainedDps, baseEval.teamSustainedDps),
        ehpDeltaPct: pctDelta(nextEval.frontlineEhp, baseEval.frontlineEhp),
        newPracticalDamage: nextEval.practicalTotalBossDamage,
        newSustainedDps: nextEval.teamSustainedDps,
        newFrontlineEhp: nextEval.frontlineEhp,
        survivesFullFight: nextEval.survivesFullFight,
        reasonsUa: buildReasonsUa(baseEval, nextEval, target, g.id, nextSquad, catalog, boss, locale),
        isCurrent,
      });
    }
  } else if (target.kind === 'crest') {
    const currentId = squad.heroes[target.heroIndex]?.crestId ?? null;
    for (const c of catalog.crests) {
      const isCurrent = currentId === c.id;
      const nextSquad = cloneSquad(squad);
      nextSquad.heroes[target.heroIndex].crestId = c.id;
      const nextEval = evaluateSquadAgainstBoss(nextSquad, boss, catalog, accountBuffs);
      results.push({
        entityId: c.id,
        name: c.name,
        rarity: c.rarity,
        dropSourceUa: localizeCrest(c, locale).dropSource,
        practicalDamageDeltaPct: pctDelta(
          nextEval.practicalTotalBossDamage,
          baseEval.practicalTotalBossDamage,
        ),
        sustainedDpsDeltaPct: pctDelta(nextEval.teamSustainedDps, baseEval.teamSustainedDps),
        ehpDeltaPct: pctDelta(nextEval.frontlineEhp, baseEval.frontlineEhp),
        newPracticalDamage: nextEval.practicalTotalBossDamage,
        newSustainedDps: nextEval.teamSustainedDps,
        newFrontlineEhp: nextEval.frontlineEhp,
        survivesFullFight: nextEval.survivesFullFight,
        reasonsUa: buildReasonsUa(baseEval, nextEval, target, c.id, nextSquad, catalog, boss, locale),
        isCurrent,
      });
    }
  } else if (target.kind === 'pet') {
    const currentId = squad.pet.petId;
    for (const p of catalog.pets) {
      const isCurrent = currentId === p.id;
      if (!includeTradingOnly && p.acquisitionCategory === 'TradingOnly' && !isCurrent) {
        continue;
      }
      const nextSquad = cloneSquad(squad);
      nextSquad.pet.petId = p.id;
      const nextEval = evaluateSquadAgainstBoss(nextSquad, boss, catalog, accountBuffs);
      results.push({
        entityId: p.id,
        name: p.name,
        rarity: p.rarity,
        role: p.role,
        acquisitionCategory: p.acquisitionCategory,
        dropSourceUa: localizePet(p, locale).eggSource,
        practicalDamageDeltaPct: pctDelta(
          nextEval.practicalTotalBossDamage,
          baseEval.practicalTotalBossDamage,
        ),
        sustainedDpsDeltaPct: pctDelta(nextEval.teamSustainedDps, baseEval.teamSustainedDps),
        ehpDeltaPct: pctDelta(nextEval.frontlineEhp, baseEval.frontlineEhp),
        newPracticalDamage: nextEval.practicalTotalBossDamage,
        newSustainedDps: nextEval.teamSustainedDps,
        newFrontlineEhp: nextEval.frontlineEhp,
        survivesFullFight: nextEval.survivesFullFight,
        reasonsUa: buildReasonsUa(baseEval, nextEval, target, p.id, nextSquad, catalog, boss, locale),
        isCurrent,
      });
    }
  } else if (target.kind === 'petAmulet') {
    const currentId = squad.pet.amulet?.amuletId ?? null;
    for (const a of catalog.petAmulets) {
      const isCurrent = currentId === a.id;
      if (!includeTradingOnly && a.acquisitionCategory === 'TradingOnly' && !isCurrent) {
        continue;
      }
      const nextSquad = cloneSquad(squad);
      nextSquad.pet.amulet =
        isCurrent && squad.pet.amulet
          ? squad.pet.amulet
          : {
              amuletId: a.id,
              rollGrade: previewOptions?.rollGrade ?? squad.pet.amulet?.rollGrade ?? 'A',
            };
      const nextEval = evaluateSquadAgainstBoss(nextSquad, boss, catalog, accountBuffs);
      results.push({
        entityId: a.id,
        name: a.name,
        rarity: a.rarity,
        acquisitionCategory: a.acquisitionCategory,
        dropSourceUa: localizeAmulet(a, locale).dropSource,
        practicalDamageDeltaPct: pctDelta(
          nextEval.practicalTotalBossDamage,
          baseEval.practicalTotalBossDamage,
        ),
        sustainedDpsDeltaPct: pctDelta(nextEval.teamSustainedDps, baseEval.teamSustainedDps),
        ehpDeltaPct: pctDelta(nextEval.frontlineEhp, baseEval.frontlineEhp),
        newPracticalDamage: nextEval.practicalTotalBossDamage,
        newSustainedDps: nextEval.teamSustainedDps,
        newFrontlineEhp: nextEval.frontlineEhp,
        survivesFullFight: nextEval.survivesFullFight,
        reasonsUa: buildReasonsUa(baseEval, nextEval, target, a.id, nextSquad, catalog, boss, locale),
        isCurrent,
      });
    }
  }

  results.sort((a, b) => {
    if (Math.abs(b.practicalDamageDeltaPct - a.practicalDamageDeltaPct) > 0.05) {
      return b.practicalDamageDeltaPct - a.practicalDamageDeltaPct;
    }
    return b.ehpDeltaPct - a.ehpDeltaPct;
  });

  return results;
}

function pickTopReplacements(
  ranked: RankedCandidate[],
  preferSurvival = false,
  targetKind: SlotTarget['kind'] = 'gear',
  excludeEntityId?: string | null,
  locale: Locale = 'ua',
): ReplacementOption[] {
  const tx = (ua: string, en: string, ru: string) =>
    locale === 'en' ? en : locale === 'ru' ? ru : ua;
  const positives = ranked.filter(
    (r) =>
      !r.isCurrent &&
      r.entityId !== excludeEntityId &&
      (preferSurvival
        ? r.practicalDamageDeltaPct > 0.5 || r.ehpDeltaPct > 5
        : r.practicalDamageDeltaPct > 0.5),
  );

  if (positives.length === 0) return [];

  if (preferSurvival) {
    positives.sort(
      (a, b) =>
        b.practicalDamageDeltaPct * 1.4 +
        b.ehpDeltaPct * 0.4 -
        (a.practicalDamageDeltaPct * 1.4 + a.ehpDeltaPct * 0.4),
    );
  }

  const out: ReplacementOption[] = [];

  if (targetKind === 'crest') {
    const reachableCrest = positives.find(
      (r) => r.rarity === 'Legendary' || r.rarity === 'Mythic',
    );
    if (reachableCrest) {
      out.push({
        entityId: reachableCrest.entityId,
        name: reachableCrest.name,
        labelUa: tx(
          `Реалістична зупинка (${reachableCrest.rarity})`,
          `Reachable stop (${reachableCrest.rarity})`,
          `Реалистичная остановка (${reachableCrest.rarity})`,
        ),
        dropSourceUa: reachableCrest.dropSourceUa,
        impactDeltaPct: reachableCrest.practicalDamageDeltaPct,
        ehpDeltaPct: reachableCrest.ehpDeltaPct,
      });
    }
    const bestOverall = positives[0];
    if (bestOverall && bestOverall.entityId !== reachableCrest?.entityId) {
      out.push({
        entityId: bestOverall.entityId,
        name: bestOverall.name,
        labelUa: tx('Топ BiS Крест', 'Top BiS Crest', 'Топ BiS Крест'),
        dropSourceUa: bestOverall.dropSourceUa,
        impactDeltaPct: bestOverall.practicalDamageDeltaPct,
        ehpDeltaPct: bestOverall.ehpDeltaPct,
      });
    }
    return out.slice(0, 3);
  }

  const bestFarmable = positives.find(
    (r) =>
      r.acquisitionCategory !== 'TradingOnly' &&
      (r.acquisitionCategory === 'Raid' ||
        r.acquisitionCategory === 'ElementalRush' ||
        r.acquisitionCategory === 'Blacksmith' ||
        r.acquisitionCategory === 'Story' ||
        r.acquisitionCategory === 'WorldBoss' ||
        r.acquisitionCategory === 'Egg'),
  );
  if (bestFarmable) {
    out.push({
      entityId: bestFarmable.entityId,
      name: bestFarmable.name,
      labelUa: tx('Доступний фарм', 'Farmable', 'Доступный фарм'),
      dropSourceUa: bestFarmable.dropSourceUa,
      impactDeltaPct: bestFarmable.practicalDamageDeltaPct,
      ehpDeltaPct: bestFarmable.ehpDeltaPct,
    });
  }

  const bestOverall = positives[0];
  if (bestOverall && bestOverall.entityId !== bestFarmable?.entityId) {
    out.push({
      entityId: bestOverall.entityId,
      name: bestOverall.name,
      labelUa: tx('Топ BiS варіант', 'Top BiS', 'Топ BiS вариант'),
      dropSourceUa: bestOverall.dropSourceUa,
      impactDeltaPct: bestOverall.practicalDamageDeltaPct,
      ehpDeltaPct: bestOverall.ehpDeltaPct,
    });
  }

  const budgetCraft = positives.find(
    (r) =>
      (r.acquisitionCategory === 'Blacksmith' || r.acquisitionCategory === 'Story') &&
      !out.some((o) => o.entityId === r.entityId),
  );
  if (budgetCraft && out.length < 3) {
    out.push({
      entityId: budgetCraft.entityId,
      name: budgetCraft.name,
      labelUa: tx('Бюджетний крафт/сюжет', 'Budget Craft/Story', 'Бюджетный крафт/сюжет'),
      dropSourceUa: budgetCraft.dropSourceUa,
      impactDeltaPct: budgetCraft.practicalDamageDeltaPct,
      ehpDeltaPct: budgetCraft.ehpDeltaPct,
    });
  }

  return out.slice(0, 3);
}

export function diagnoseSquadLoadout(
  squad: SquadLoadout,
  boss: BossDef,
  catalog: GameCatalog,
  accountBuffs?: AccountBuffs,
  ownedRoster?: OwnedRoster,
  locale: Locale = 'ua',
): DiagnosticFinding[] {
  const tx = (ua: string, en: string, ru?: string) =>
    locale === 'en' ? en : locale === 'ru' ? (ru ?? uaToRu(ua)) : ua;
  const bossName = localizeBoss(boss, locale).name;
  const baseEval = evaluateSquadAgainstBoss(squad, boss, catalog, accountBuffs);
  const findings: DiagnosticFinding[] = [];

  // Check Front-2 / Back-2 formation mispositioning (Tank sitting in Back Row while fragile Ranged unit is in Front Row)
  const frontRowNonTankRanged = [0, 1].find((idx) => {
    const hid = squad.heroes[idx]?.heroId;
    if (!hid) return false;
    const h = catalog.heroes.find((x) => x.id === hid);
    return Boolean(h && h.role !== 'Tank' && h.attackType === 'Ranged');
  });

  for (const backIdx of [2, 3] as const) {
    const backHid = squad.heroes[backIdx]?.heroId;
    if (!backHid) continue;
    const backHero = catalog.heroes.find((x) => x.id === backHid);
    if (backHero?.role === 'Tank' && frontRowNonTankRanged !== undefined) {
      const frontHeroName = baseEval.heroBreakdowns[frontRowNonTankRanged].displayName;
      const backTankName = baseEval.heroBreakdowns[backIdx].displayName;
      findings.push({
        id: `mispositioned-frontline-${backIdx}`,
        severity: 'warning',
        slotTarget: { kind: 'crest', heroIndex: backIdx },
        heroNameUa: backTankName,
        currentItemName: tx(
          `Слот ${backIdx + 1} (Задня лінія)`,
          `Slot ${backIdx + 1} (Back Row)`,
          `Слот ${backIdx + 1} (Задняя линия)`,
        ),
        titleUa: tx(
          `${backTankName}: танк стоїть у задній лінії, поки ${frontHeroName} приймає удар спереду`,
          `${backTankName}: tank is in the Back Row while ${frontHeroName} takes hits up front`,
          `${backTankName}: танк стоит в задней линии, пока ${frontHeroName} принимает удар спереди`,
        ),
        reasonUa: tx(
          'Вороги завжди атакують Передні Слоти 1–2 першими! Переставте танка у Слот 1 або 2, щоб захистити крихких героїв дальнього бою.',
          'Enemies always hit Front Slots 1–2 first! Move your Tank into Slot 1 or 2 to protect fragile ranged heroes.',
          'Враги всегда атакуют Передние Слоты 1–2 первыми! Переставьте танка в Слот 1 или 2, чтобы защитить хрупких героев дальнего боя.',
        ),
        replacements: [],
      });
    }
  }

  for (let hIdx = 0; hIdx < 4; hIdx++) {
    const slot = squad.heroes[hIdx];
    if (!slot?.heroId) continue;
    const heroDef = catalog.heroes.find((h) => h.id === slot.heroId);
    if (!heroDef) continue;

    const heroNameUa = baseEval.heroBreakdowns[hIdx].displayName;

    if (boss.requiredCounterElement && heroDef.element !== boss.requiredCounterElement) {
      findings.push({
        id: `ineligible-element-${hIdx}`,
        severity: 'critical',
        slotTarget: { kind: 'crest', heroIndex: hIdx },
        heroNameUa,
        currentItemName: tx(
          `Стихія ${heroDef.element}`,
          `${heroDef.element} Element`,
          `Стихия ${heroDef.element}`,
        ),
        titleUa: tx(
          `${heroNameUa}: недопустима стихія (${heroDef.element}) для Elemental Rush`,
          `${heroNameUa}: invalid element (${heroDef.element}) for Elemental Rush`,
          `${heroNameUa}: недопустимая стихия (${heroDef.element}) для Elemental Rush`,
        ),
        reasonUa: tx(
          `Домен «${boss.nameUa}» пускає ТІЛЬКИ героїв стихії ${boss.requiredCounterElement} — цей слот дає 0 урону й блокує вхід у бій.`,
          `Domain "${bossName}" allows ONLY ${boss.requiredCounterElement} heroes — this slot deals 0 DMG and blocks entry.`,
          `Домен «${bossName}» пускает ТОЛЬКО героев стихии ${boss.requiredCounterElement} — этот слот даёт 0 урона и блокирует вход в бой.`,
        ),
        replacements: [],
      });
      continue;
    }

    const isFrontline = baseEval.frontlineSlotIndex === hIdx;
    const frontlineDying = isFrontline && !baseEval.survivesFullFight;

    for (const gIdx of [0, 1] as const) {
      const eq = slot.gear[gIdx];
      const otherGearId = slot.gear[gIdx === 0 ? 1 : 0]?.gearId ?? null;
      const slotTarget: SlotTarget = { kind: 'gear', heroIndex: hIdx, gearIndex: gIdx };
      const ranked = rankCandidatesForSlot(
        squad,
        boss,
        catalog,
        slotTarget,
        {
          rollGrade: eq?.rollGrade ?? 'A',
          upgradeLevel: eq?.upgradeLevel ?? 6,
        },
        accountBuffs,
        locale,
      );

      if (!eq) {
        const reps = pickTopReplacements(ranked, frontlineDying, 'gear', otherGearId, locale);
        if (reps.length > 0) {
          findings.push({
            id: `empty-gear-${hIdx}-${gIdx}`,
            severity: 'warning',
            slotTarget,
            heroNameUa,
            currentItemName: tx('Порожній слот', 'Empty slot', 'Пустой слот'),
            titleUa: tx(
              `${heroNameUa}: не одягнений предмет у слоті ${gIdx + 1}`,
              `${heroNameUa}: empty gear slot ${gIdx + 1}`,
              `${heroNameUa}: не надет предмет в слоте ${gIdx + 1}`,
            ),
            reasonUa: tx(
              'Вільний слот спорядження втрачає велику частку статів та командну активку.',
              'An empty gear slot loses major base stats and team active utility.',
              'Пустой слот снаряжения теряет большую долю статов и командную активку.',
            ),
            replacements: reps,
          });
        }
        continue;
      }

      const gearDef = catalog.gear.find((g) => g.id === eq.gearId);
      if (!gearDef) continue;

      if (gIdx === 1 && slot.gear[0]?.gearId === eq.gearId) {
        const reps = pickTopReplacements(ranked, frontlineDying, 'gear', eq.gearId, locale);
        findings.push({
          id: `dup-gear-${hIdx}`,
          severity: 'critical',
          slotTarget,
          heroNameUa,
          currentItemName: gearDef.name,
          titleUa: tx(
            `${heroNameUa}: заборонений дублікат предмета (${gearDef.name})`,
            `${heroNameUa}: disallowed duplicate gear (${gearDef.name})`,
            `${heroNameUa}: запрещённый дубликат предмета (${gearDef.name})`,
          ),
          reasonUa: tx(
            'З оновлення 3.2 гра забороняє одягати дві копії одного предмета на одного героя, а унікальна пасивка й активка не дублюються.',
            'Since Update 3.2 you cannot equip two copies of the same item on one hero; unique passives and actives do not stack.',
            'С обновления 3.2 игра запрещает надевать две копии одного предмета на одного героя, а уникальная пассивка и активка не дублируются.',
          ),
          replacements: reps,
        });
        continue;
      }

      if (frontlineDying) {
        const reps = pickTopReplacements(ranked, true, 'gear', otherGearId, locale);
        const meaningfulSurvivalUpgrade = reps.some(
          (r) => r.impactDeltaPct > 3 || r.ehpDeltaPct > 12,
        );
        if (meaningfulSurvivalUpgrade) {
          findings.push({
            id: `dying-tank-gear-${hIdx}-${gIdx}`,
            severity: 'critical',
            slotTarget,
            heroNameUa,
            currentItemName: gearDef.name,
            titleUa: tx(
              `${heroNameUa}: фронтлайн падає на ${Math.round(baseEval.expectedSurvivalSec)}с із ${boss.durationSec}с`,
              `${heroNameUa}: frontline falls at ${Math.round(baseEval.expectedSurvivalSec)}s of ${boss.durationSec}s`,
              `${heroNameUa}: фронтлайн падает на ${Math.round(baseEval.expectedSurvivalSec)}с из ${boss.durationSec}с`,
            ),
            reasonUa: tx(
              `Танк не витримує тиск боса з предметом «${gearDef.name}». Посилення танкового слоту подовжить життя фронту і підніме реальний урон за рейд.`,
              `Tank cannot survive boss pressure with "${gearDef.name}". Upgrading this tank slot extends survival and lifts total raid damage.`,
              `Танк не выдерживает давление босса с предметом «${gearDef.name}». Усиление танкового слота продлит жизнь фронта и поднимет реальный урон за рейд.`,
            ),
            replacements: reps,
          });
          continue;
        }
      }

      if (gearDef.conditionalBonus) {
        const statusType = gearDef.conditionalBonus.requiresStatus;
        const uptime =
          statusType === 'Burn' ? baseEval.statusUptimes.burn : baseEval.statusUptimes.bleed;
        if (uptime < 0.25) {
          const reps = pickTopReplacements(ranked, false, 'gear', otherGearId, locale);
          const statusLabel =
            locale === 'en'
              ? statusType
              : locale === 'ru'
                ? statusType === 'Burn'
                  ? 'Burn (поджог)'
                  : 'Bleed (кровотечение)'
                : statusType === 'Burn'
                  ? 'Burn (підпал)'
                  : 'Bleed (кровотеча)';
          findings.push({
            id: `dead-cond-${hIdx}-${gIdx}`,
            severity: 'critical',
            slotTarget,
            heroNameUa,
            currentItemName: gearDef.name,
            titleUa: tx(
              `${heroNameUa}: не працює пасивка «${gearDef.name}»`,
              `${heroNameUa}: passive inactive on "${gearDef.name}"`,
              `${heroNameUa}: не работает пассивка «${gearDef.name}»`,
            ),
            reasonUa: tx(
              `Предмет вимагає статус ${statusLabel} для бонусу +${gearDef.conditionalBonus.dmgBonusPct}%, але аптайм ${statusType} у поточній команді становить лише ${Math.round(uptime * 100)}%. Пасивка фактично мертва.`,
              `Requires ${statusLabel} for +${gearDef.conditionalBonus.dmgBonusPct}% DMG, but squad uptime is only ${Math.round(uptime * 100)}%. Passive is effectively dead.`,
              `Предмет требует статус ${statusLabel} для бонуса +${gearDef.conditionalBonus.dmgBonusPct}%, но аптайм ${statusType} в текущей команде лишь ${Math.round(uptime * 100)}%. Пассивка фактически не работает.`,
            ),
            replacements: reps,
          });
          continue;
        }
      }

      if (!gearDef.recommendedRoles.includes(heroDef.role)) {
        const reps = pickTopReplacements(ranked, frontlineDying, 'gear', otherGearId, locale);
        if (reps.length > 0) {
          findings.push({
            id: `role-mismatch-${hIdx}-${gIdx}`,
            severity: 'warning',
            slotTarget,
            heroNameUa,
            currentItemName: gearDef.name,
            titleUa: tx(
              `${heroNameUa}: шмот не підходить за роллю (${gearDef.role} → ${heroDef.role})`,
              `${heroNameUa}: gear role mismatch (${gearDef.role} → ${heroDef.role})`,
              `${heroNameUa}: снаряжение не подходит по роли (${gearDef.role} → ${heroDef.role})`,
            ),
            reasonUa: tx(
              `«${gearDef.name}» розрахований на роль ${gearDef.role}, тому на герої ролі ${heroDef.role} дає значно менше користі для рейду, ніж профільне спорядження.`,
              `"${gearDef.name}" is built for ${gearDef.role} and provides much less raid value on a ${heroDef.role} hero than role-matched gear.`,
              `«${gearDef.name}» рассчитан на роль ${gearDef.role}, поэтому на герое роли ${heroDef.role} даёт заметно меньше пользы для рейда, чем профильное снаряжение.`,
            ),
            replacements: reps,
          });
          continue;
        }
      }

      if (gearDef.tier === 'C' || gearDef.tier === 'D') {
        const reps = pickTopReplacements(ranked, frontlineDying, 'gear', otherGearId, locale);
        if (reps.length > 0) {
          findings.push({
            id: `outgrown-gear-${hIdx}-${gIdx}`,
            severity: 'tip',
            slotTarget,
            heroNameUa,
            currentItemName: gearDef.name,
            titleUa: tx(
              `${heroNameUa}: застарілий стартовий предмет (${gearDef.name})`,
              `${heroNameUa}: outdated starter item (${gearDef.name})`,
              `${heroNameUa}: устаревший стартовый предмет (${gearDef.name})`,
            ),
            reasonUa: tx(
              'Стартовий предмет із World 1 майже не має рейдових множників — його легко замінити безкоштовним крафтом або дропом із постійних рейдів.',
              'World 1 starter gear lacks endgame raid multipliers — easily replaced via Blacksmith craft or permanent raid drops.',
              'Стартовый предмет из World 1 почти не имеет рейдовых множителей — его легко заменить крафтом или дропом из постоянных рейдов.',
            ),
            replacements: reps,
          });
        }
      } else {
        const roleCompatibleRanked = ranked.filter((r) => {
          if (r.isCurrent) return true;
          const candDef = catalog.gear.find((x) => x.id === r.entityId);
          return (
            Boolean(candDef?.recommendedRoles.includes(heroDef.role)) &&
            (r.survivesFullFight || !baseEval.survivesFullFight)
          );
        });
        const preferTankEhp = frontlineDying || heroDef.role === 'Tank';
        const reps = pickTopReplacements(roleCompatibleRanked, preferTankEhp, 'gear', otherGearId, locale);
        const hasWorthwhileGain =
          reps.length > 0 &&
          (reps[0].impactDeltaPct >= 1 ||
            (heroDef.role === 'Tank' && reps[0].ehpDeltaPct >= 8));
        if (hasWorthwhileGain) {
          const gainText =
            reps[0].impactDeltaPct >= 1
              ? tx(
                  `до +${reps[0].impactDeltaPct.toFixed(1)}% додаткового урону за бій`,
                  `up to +${reps[0].impactDeltaPct.toFixed(1)}% extra fight damage`,
                  `до +${reps[0].impactDeltaPct.toFixed(1)}% дополнительного урона за бой`,
                )
              : tx(
                  `до +${Math.round(reps[0].ehpDeltaPct)}% живучості (EHP) передньої лінії`,
                  `up to +${Math.round(reps[0].ehpDeltaPct)}% frontline survivability (EHP)`,
                  `до +${Math.round(reps[0].ehpDeltaPct)}% выживаемости (EHP) передней линии`,
                );
          findings.push({
            id: `upgrade-gear-${hIdx}-${gIdx}`,
            severity: 'tip',
            slotTarget,
            heroNameUa,
            currentItemName: gearDef.name,
            titleUa: tx(
              `${heroNameUa}: можна підсилити «${gearDef.name}»`,
              `${heroNameUa}: upgrade available for "${gearDef.name}"`,
              `${heroNameUa}: можно усилить «${gearDef.name}»`,
            ),
            reasonUa: tx(
              `Найкраща профільна заміна дає ${gainText} проти «${boss.nameUa}».`,
              `Best role-matched replacement adds ${gainText} against ${bossName}.`,
              `Лучшая профильная замена даёт ${gainText} против «${bossName}».`,
            ),
            replacements: reps,
          });
        }
      }
    }

    // Crest checks
    const crestTarget: SlotTarget = { kind: 'crest', heroIndex: hIdx };
    const crestDef = slot.crestId ? catalog.crests.find((c) => c.id === slot.crestId) : null;
    const rankedCrests = rankCandidatesForSlot(
      squad,
      boss,
      catalog,
      crestTarget,
      undefined,
      accountBuffs,
      locale,
    );

    if (frontlineDying) {
      const reps = pickTopReplacements(rankedCrests, true, 'crest', undefined, locale);
      if (reps.some((r) => r.impactDeltaPct > 3 || r.ehpDeltaPct > 12)) {
        findings.push({
          id: `dying-tank-crest-${hIdx}`,
          severity: 'critical',
          slotTarget: crestTarget,
          heroNameUa,
          currentItemName: crestDef?.name ?? tx('Без креста', 'No crest', 'Без креста'),
          titleUa: tx(
            `${heroNameUa}: слабкий захисний Крест на фронтлайні`,
            `${heroNameUa}: weak defensive Crest on frontline`,
            `${heroNameUa}: слабый защитный Крест на фронтлайне`,
          ),
          reasonUa: tx(
            `Фронтлайн гине до кінця таймера боса, а поточний крест «${crestDef?.name ?? 'Порожньо'}» дає замало %HP та Defense.`,
            `Frontline dies before the boss timer ends, and current crest "${crestDef?.name ?? 'Empty'}" gives too little %HP and Defense.`,
            `Фронтлайн погибает до конца таймера босса, а текущий крест «${crestDef?.name ?? 'Пусто'}» даёт мало %HP и Defense.`,
          ),
          replacements: reps,
        });
      }
    } else if (!crestDef) {
      const reps = pickTopReplacements(rankedCrests, false, 'crest', undefined, locale);
      if (reps.length > 0) {
        findings.push({
          id: `empty-crest-${hIdx}`,
          severity: 'tip',
          slotTarget: crestTarget,
          heroNameUa,
          currentItemName: tx('Без креста', 'No crest', 'Без креста'),
          titleUa: tx(
            `${heroNameUa}: не вибраний Крест`,
            `${heroNameUa}: no Crest equipped`,
            `${heroNameUa}: не выбран Крест`,
          ),
          reasonUa: tx(
            'Навіть доступний Legendary крест (1% шанс) суттєво піднімає базові множники героя.',
            'Even a reachable Legendary crest (1% rate) significantly lifts hero base multipliers.',
            'Даже доступный Legendary крест (1% шанс) заметно поднимает базовые множители героя.',
          ),
          replacements: reps,
        });
      }
    } else if (!crestDef.recommendedRoles.includes(heroDef.role)) {
      const reps = pickTopReplacements(rankedCrests, false, 'crest', undefined, locale);
      if (reps.length > 0) {
        findings.push({
          id: `crest-mismatch-${hIdx}`,
          severity: 'warning',
          slotTarget: crestTarget,
          heroNameUa,
          currentItemName: crestDef.name,
          titleUa: tx(
            `${heroNameUa}: крест «${crestDef.name}» не під роль ${heroDef.role}`,
            `${heroNameUa}: crest "${crestDef.name}" does not fit ${heroDef.role}`,
            `${heroNameUa}: крест «${crestDef.name}» не под роль ${heroDef.role}`,
          ),
          reasonUa: tx(
            `Крест орієнтований на ${crestDef.recommendedRoles.join('/')}, що знижує потенціал ${heroNameUa} у рейді.`,
            `Crest is tuned for ${crestDef.recommendedRoles.join('/')}, reducing ${heroNameUa}'s raid output.`,
            `Крест рассчитан на ${crestDef.recommendedRoles.join('/')}, что снижает потенциал ${heroNameUa} в рейде.`,
          ),
          replacements: reps,
        });
      }
    } else {
      const roleCompatibleCrests = rankedCrests.filter((r) => {
        if (r.isCurrent) return true;
        const cDef = catalog.crests.find((x) => x.id === r.entityId);
        return Boolean(cDef?.recommendedRoles.includes(heroDef.role));
      });
      const preferTankEhp = frontlineDying || heroDef.role === 'Tank';
      const reps = pickTopReplacements(roleCompatibleCrests, preferTankEhp, 'crest', undefined, locale);
      const hasWorthwhileGain =
        reps.length > 0 &&
        (reps[0].impactDeltaPct >= 1 ||
          (heroDef.role === 'Tank' && reps[0].ehpDeltaPct >= 8));
      if (hasWorthwhileGain) {
        const gainText =
          reps[0].impactDeltaPct >= 1
            ? tx(
                `до +${reps[0].impactDeltaPct.toFixed(1)}% додаткового урону за бій`,
                `up to +${reps[0].impactDeltaPct.toFixed(1)}% extra fight damage`,
                `до +${reps[0].impactDeltaPct.toFixed(1)}% дополнительного урона за бой`,
              )
            : tx(
                `до +${Math.round(reps[0].ehpDeltaPct)}% живучості (EHP) танка`,
                `up to +${Math.round(reps[0].ehpDeltaPct)}% tank survivability (EHP)`,
                `до +${Math.round(reps[0].ehpDeltaPct)}% выживаемости (EHP) танка`,
              );
        findings.push({
          id: `upgrade-crest-${hIdx}`,
          severity: 'tip',
          slotTarget: crestTarget,
          heroNameUa,
          currentItemName: crestDef.name,
          titleUa: tx(
            `${heroNameUa}: можна покращити крест «${crestDef.name}»`,
            `${heroNameUa}: crest upgrade for "${crestDef.name}"`,
            `${heroNameUa}: можно улучшить крест «${crestDef.name}»`,
          ),
          reasonUa: tx(
            `Кращий профільний крест дає ${gainText}.`,
            `A better role-matched crest adds ${gainText}.`,
            `Более сильный профильный крест даёт ${gainText}.`,
          ),
          replacements: reps,
        });
      }
    }
  }

  if (!squad.pet.petId) {
    const rankedPets = rankCandidatesForSlot(
      squad,
      boss,
      catalog,
      { kind: 'pet' },
      undefined,
      accountBuffs,
      locale,
    );
    const reps = pickTopReplacements(rankedPets, !baseEval.survivesFullFight, 'pet', undefined, locale);
    if (reps.length > 0) {
      findings.push({
        id: 'missing-pet',
        severity: 'warning',
        slotTarget: { kind: 'pet' },
        currentItemName: tx('Без пета', 'No pet', 'Без питомца'),
        titleUa: tx('Не вибраний активний Пет', 'No active Pet equipped', 'Не выбран активный Питомец'),
        reasonUa: tx(
          'Пет працює як безсмертний 5-й член команди, роздаючи командні пасивки та активний скіл.',
          'Your pet acts as an immortal 5th squad member providing team passives and an active skill.',
          'Питомец работает как бессмертный 5-й член команды, раздавая командные пассивки и активный навык.',
        ),
        replacements: reps,
      });
    }
  } else if (!squad.pet.amulet) {
    const rankedAmulets = rankCandidatesForSlot(
      squad,
      boss,
      catalog,
      { kind: 'petAmulet' },
      undefined,
      accountBuffs,
      locale,
    );
    const reps = pickTopReplacements(rankedAmulets, !baseEval.survivesFullFight, 'petAmulet', undefined, locale);
    if (reps.length > 0) {
      findings.push({
        id: 'missing-pet-amulet',
        severity: 'tip',
        slotTarget: { kind: 'petAmulet' },
        currentItemName: tx('Без амулета пета', 'No pet charm', 'Без чарма питомца'),
        titleUa: tx(
          'На петі не одягнений Амулет (Pet Charm)',
          'No Pet Charm equipped',
          'На питомце не надет Чарм (Pet Charm)',
        ),
        reasonUa: tx(
          'Амулет множить базові пасивки самого пета (+2%…+12%) і додає прямі бонуси всій команді.',
          'A Pet Charm multiplies your pet’s base passives (+2%…+12%) and adds direct team bonuses.',
          'Чарм умножает базовые пассивки самого питомца (+2%…+12%) и добавляет прямые бонусы всей команде.',
        ),
        replacements: reps,
      });
    }
  }

  const severityOrder = { critical: 0, warning: 1, tip: 2 };
  findings.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  if (ownedRoster) {
    for (const f of findings) {
      const kind = f.slotTarget.kind;
      for (const rep of f.replacements) {
        if (kind === 'gear') {
          rep.ownedCopies = ownedRoster.sandboxUnlimitedGear
            ? 99
            : (ownedRoster.gearCopies[rep.entityId] ?? 0);
        } else if (kind === 'pet') {
          rep.ownedCopies = ownedRoster.ownedPets[rep.entityId] ? 1 : 0;
        } else if (kind === 'petAmulet') {
          rep.ownedCopies = ownedRoster.ownedAmulets[rep.entityId] ? 1 : 0;
        }
      }
    }
  }
  return findings;
}

export function getTopSquadUpgrades(
  squad: SquadLoadout,
  boss: BossDef,
  catalog: GameCatalog,
  accountBuffs?: AccountBuffs,
  locale: Locale = 'ua',
): SquadUpgradeTip[] {
  const tx = (ua: string, en: string, ru?: string) =>
    locale === 'en' ? en : locale === 'ru' ? (ru ?? uaToRu(ua)) : ua;
  const baseEval = evaluateSquadAgainstBoss(squad, boss, catalog, accountBuffs);
  if (baseEval.practicalTotalBossDamage <= 0) return [];

  const tips: SquadUpgradeTip[] = [];

  // 1. Evaluate upgrading currently equipped weapons/armor to +10
  for (let hIdx = 0; hIdx < 4; hIdx++) {
    const slot = squad.heroes[hIdx];
    if (!slot?.heroId) continue;
    const heroName = baseEval.heroBreakdowns[hIdx].displayName;

    for (const gIdx of [0, 1] as const) {
      const eq = slot.gear[gIdx];
      if (!eq || eq.upgradeLevel >= 10) continue;
      const gDef = catalog.gear.find((g) => g.id === eq.gearId);
      if (!gDef) continue;

      const nextSquad = cloneSquad(squad);
      nextSquad.heroes[hIdx].gear[gIdx] = { ...eq, upgradeLevel: 10 };
      const nextEval = evaluateSquadAgainstBoss(nextSquad, boss, catalog, accountBuffs);
      const gainPct = pctDelta(
        nextEval.practicalTotalBossDamage,
        baseEval.practicalTotalBossDamage,
      );
      if (gainPct >= 1.5) {
        const dropSrc = localizeGear(gDef, locale).dropSource;
        tips.push({
          id: `enhance-${hIdx}-${gIdx}`,
          titleUa: tx(
            `Заточити «${gDef.name}» (+${eq.upgradeLevel} → +10) на ${heroName}`,
            `Enhance "${gDef.name}" (+${eq.upgradeLevel} → +10) on ${heroName}`,
            `Заточить «${gDef.name}» (+${eq.upgradeLevel} → +10) на ${heroName}`,
          ),
          detailUa: tx(
            `Дублікати з ${dropSrc}`,
            `Duplicates from ${dropSrc}`,
            `Дубликаты из ${dropSrc}`,
          ),
          gainPct,
          heroIndex: hIdx,
        });
      }
    }

    // 1b. Limit Break +1 for this hero
    if (slot.limitBreak < 5) {
      const nextSquad = cloneSquad(squad);
      nextSquad.heroes[hIdx] = { ...slot, limitBreak: slot.limitBreak + 1 };
      const nextEval = evaluateSquadAgainstBoss(nextSquad, boss, catalog, accountBuffs);
      const gainPct = pctDelta(
        nextEval.practicalTotalBossDamage,
        baseEval.practicalTotalBossDamage,
      );
      if (gainPct >= 1) {
        tips.push({
          id: `limit-break-${hIdx}`,
          titleUa: `Limit Break ${heroName}: LB +${slot.limitBreak} → +${slot.limitBreak + 1}`,
          detailUa: tx(
            'Кожен рівень LB дає +10% статів (копії героя з призивів)',
            'Each LB level adds +10% stats (hero copies from summons)',
            'Каждый уровень LB даёт +10% статов (копии героя из призывов)',
          ),
          gainPct,
          heroIndex: hIdx,
        });
      }
    }

    // 2. Awakening unawakened Rare..Mythic hero, or leveling Secret/Divine/awakened hero to Lv.80
    const hDef = catalog.heroes.find((h) => h.id === slot.heroId);
    if (hDef?.canAwaken && !slot.awakened) {
      const nextSquad = cloneSquad(squad);
      nextSquad.heroes[hIdx] = { ...slot, awakened: true, level: 80 };
      const nextEval = evaluateSquadAgainstBoss(nextSquad, boss, catalog, accountBuffs);
      const gainPct = pctDelta(
        nextEval.practicalTotalBossDamage,
        baseEval.practicalTotalBossDamage,
      );
      if (gainPct >= 2) {
        const awkCost = localizeHero(hDef, locale).awakeningCost ?? 'Awakening Stones';
        tips.push({
          id: `awaken-${hIdx}`,
          titleUa: tx(
            `Пробудити ${hDef.name} → ${hDef.awakenedName} (Lv.80)`,
            `Awaken ${hDef.name} → ${hDef.awakenedName} (Lv.80)`,
            `Пробудить ${hDef.name} → ${hDef.awakenedName} (Lv.80)`,
          ),
          detailUa: tx(
            `Вартість: ${awkCost}`,
            `Cost: ${awkCost}`,
            `Стоимость: ${awkCost}`,
          ),
          gainPct,
          heroIndex: hIdx,
        });
      }
    } else if (hDef) {
      const maxLvl = getHeroMaxLevel(hDef, slot.awakened);
      if (slot.level < maxLvl) {
        const nextSquad = cloneSquad(squad);
        nextSquad.heroes[hIdx] = { ...slot, level: maxLvl };
        const nextEval = evaluateSquadAgainstBoss(nextSquad, boss, catalog, accountBuffs);
        const gainPct = pctDelta(
          nextEval.practicalTotalBossDamage,
          baseEval.practicalTotalBossDamage,
        );
        if (gainPct >= 1.5) {
          tips.push({
            id: `level-up-${hIdx}`,
            titleUa: tx(
              `Прокачати ${heroName} (Lv.${slot.level} → Lv.${maxLvl})`,
              `Level up ${heroName} (Lv.${slot.level} → Lv.${maxLvl})`,
              `Прокачать ${heroName} (Lv.${slot.level} → Lv.${maxLvl})`,
            ),
            detailUa: tx(
              'XP Scrolls з Рейдів та Сюжету',
              'XP Scrolls from Raids & Story',
              'XP Scrolls из Рейдов и Сюжета',
            ),
            gainPct,
            heroIndex: hIdx,
          });
        }
      }
    }
  }

  // 3. Pet Amulet upgrade check
  if (squad.pet.petId) {
    const rankedAmulets = rankCandidatesForSlot(
      squad,
      boss,
      catalog,
      { kind: 'petAmulet' },
      undefined,
      accountBuffs,
      locale,
    );
    const bestAm = rankedAmulets.find(
      (a) => !a.isCurrent && a.practicalDamageDeltaPct >= 1.5,
    );
    if (bestAm) {
      tips.push({
        id: 'upgrade-pet-amulet',
        titleUa: tx(
          `Амулет пета: перейти на «${bestAm.name}»`,
          `Pet Charm: switch to "${bestAm.name}"`,
          `Чарм питомца: перейти на «${bestAm.name}»`,
        ),
        detailUa: bestAm.dropSourceUa,
        gainPct: bestAm.practicalDamageDeltaPct,
      });
    }
  }

  tips.sort((a, b) => b.gainPct - a.gainPct);
  return tips.slice(0, 12);
}
