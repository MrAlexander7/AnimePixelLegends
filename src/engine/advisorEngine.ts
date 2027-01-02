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
): string[] {
  const reasons: string[] = [];

  if (!baseEval.survivesFullFight && nextEval.expectedSurvivalSec > baseEval.expectedSurvivalSec + 4) {
    reasons.push(
      `Подовжує життя танка з ${Math.round(baseEval.expectedSurvivalSec)}с до ${Math.round(nextEval.expectedSurvivalSec)}с (більше реального урону за бій)`,
    );
  } else if (baseEval.survivesFullFight && !nextEval.survivesFullFight) {
    reasons.push(
      `Ризик вайпу: фронтлайн падає на ${Math.round(nextEval.expectedSurvivalSec)}с із ${boss.durationSec}с`,
    );
  }

  if (target.kind === 'gear') {
    const g = catalog.gear.find((x) => x.id === entityId);
    const slot = squadAfter.heroes[target.heroIndex];
    const hero = slot.heroId ? catalog.heroes.find((h) => h.id === slot.heroId) : null;
    if (g) {
      if (nextEval.heroBreakdowns[target.heroIndex].duplicateGearWarning) {
        reasons.push('Дублікат на одному герої: унікальна пасивка та активка не спрацьовують двічі');
      }
      if (g.conditionalBonus) {
        const up =
          g.conditionalBonus.requiresStatus === 'Burn'
            ? nextEval.statusUptimes.burn
            : nextEval.statusUptimes.bleed;
        if (up >= 0.35) {
          reasons.push(
            `Синергія ${g.conditionalBonus.requiresStatus}: аптайм у пачці ${Math.round(up * 100)}% дає +${Math.round(g.conditionalBonus.dmgBonusPct * up)}% урону`,
          );
        } else {
          reasons.push(
            `Слабка синергія: потребує ${g.conditionalBonus.requiresStatus}, а в команді лише ${Math.round(up * 100)}% аптайму`,
          );
        }
      }
      if (g.statusInflictions?.some((s) => s.type === 'ArmorBreak')) {
        if (baseEval.statusUptimes.armorBreakUptime < 0.1) {
          reasons.push('Відкриває 30% Armor Break по босу — підсилює урон усієї четвірки');
        } else if (
          nextEval.statusUptimes.armorBreakUptime >
          baseEval.statusUptimes.armorBreakUptime + 0.02
        ) {
          reasons.push(
            `Розширює вікно Armor Break до ${Math.round(nextEval.statusUptimes.armorBreakUptime * 100)}% бою`,
          );
        }
      }
      if (g.teamAura && (g.teamAura.atkPct || g.teamAura.energyGainPct || g.teamAura.damageTakenAmpPct)) {
        reasons.push('Дає командну ауру (підсилює головних керрі та частоту ультимейтів)');
      }
      if (hero && !g.recommendedRoles.includes(hero.role)) {
        reasons.push(`Профіль предмета (${g.role}) не збігається з роллю героя (${hero.role})`);
      }
    }
  } else if (target.kind === 'crest') {
    const c = catalog.crests.find((x) => x.id === entityId);
    if (c) reasons.push(c.summaryUa);
  } else if (target.kind === 'pet') {
    const p = catalog.pets.find((x) => x.id === entityId);
    if (p) reasons.push(p.summaryUa);
  } else if (target.kind === 'petAmulet') {
    const a = catalog.petAmulets.find((x) => x.id === entityId);
    if (a) {
      const hasTeamMods = Object.keys(a.teamModifiers).length > 0;
      reasons.push(
        hasTeamMods
          ? `+${a.petStatMultiplierPct}% до статів активного пета + прямі командні бонуси`
          : `+${a.petStatMultiplierPct}% до базових статів та активки пета`,
      );
    }
  }

  if (reasons.length === 0) {
    const dmgDelta = pctDelta(nextEval.practicalTotalBossDamage, baseEval.practicalTotalBossDamage);
    reasons.push(
      Math.abs(dmgDelta) < 0.05
        ? 'Поточний встановлений варіант'
        : dmgDelta > 0
          ? `Прямий приріст статів (+${dmgDelta.toFixed(1)}% сумарного урону за бій)`
          : `Поступається поточному варіанту на ${Math.abs(dmgDelta).toFixed(1)}% за сумарним імпактом`,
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
        dropSourceUa: g.dropSourceUa,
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
        reasonsUa: buildReasonsUa(baseEval, nextEval, target, g.id, nextSquad, catalog, boss),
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
        dropSourceUa: c.dropSourceUa,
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
        reasonsUa: buildReasonsUa(baseEval, nextEval, target, c.id, nextSquad, catalog, boss),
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
        dropSourceUa: p.eggSourceUa,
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
        reasonsUa: buildReasonsUa(baseEval, nextEval, target, p.id, nextSquad, catalog, boss),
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
        dropSourceUa: a.dropSourceUa,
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
        reasonsUa: buildReasonsUa(baseEval, nextEval, target, a.id, nextSquad, catalog, boss),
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
): ReplacementOption[] {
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
        labelUa: `Реалістична зупинка (${reachableCrest.rarity})`,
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
        labelUa: 'Топ BiS Крест',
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
      labelUa: 'Доступний фарм',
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
      labelUa: 'Топ BiS варіант',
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
      labelUa: 'Бюджетний крафт/сюжет',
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
): DiagnosticFinding[] {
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
        currentItemName: `Слот ${backIdx + 1} (Задня лінія)`,
        titleUa: `${backTankName}: танк стоїть у задній лінії, поки ${frontHeroName} приймає удар спереду`,
        reasonUa:
          'Вороги завжди атакують Передні Слоти 1–2 першими! Переставте танка у Слот 1 або 2, щоб захистити крихких героїв дальнього бою.',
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
        currentItemName: `Стихія ${heroDef.element}`,
        titleUa: `${heroNameUa}: недопустима стихія (${heroDef.element}) для Elemental Rush`,
        reasonUa: `Домен «${boss.nameUa}» пускає ТІЛЬКИ героїв стихії ${boss.requiredCounterElement} — цей слот дає 0 урону й блокує вхід у бій.`,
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
      );

      if (!eq) {
        const reps = pickTopReplacements(ranked, frontlineDying, 'gear', otherGearId);
        if (reps.length > 0) {
          findings.push({
            id: `empty-gear-${hIdx}-${gIdx}`,
            severity: 'warning',
            slotTarget,
            heroNameUa,
            currentItemName: 'Порожній слот',
            titleUa: `${heroNameUa}: не одягнений предмет у слоті ${gIdx + 1}`,
            reasonUa: 'Вільний слот спорядження втрачає велику частку статів та командну активку.',
            replacements: reps,
          });
        }
        continue;
      }

      const gearDef = catalog.gear.find((g) => g.id === eq.gearId);
      if (!gearDef) continue;

      if (gIdx === 1 && slot.gear[0]?.gearId === eq.gearId) {
        const reps = pickTopReplacements(ranked, frontlineDying, 'gear', eq.gearId);
        findings.push({
          id: `dup-gear-${hIdx}`,
          severity: 'critical',
          slotTarget,
          heroNameUa,
          currentItemName: gearDef.name,
          titleUa: `${heroNameUa}: заборонений дублікат предмета (${gearDef.name})`,
          reasonUa:
            'З оновлення 3.2 гра забороняє одягати дві копії одного предмета на одного героя, а унікальна пасивка й активка не дублюються.',
          replacements: reps,
        });
        continue;
      }

      if (frontlineDying) {
        const reps = pickTopReplacements(ranked, true, 'gear', otherGearId);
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
            titleUa: `${heroNameUa}: фронтлайн падає на ${Math.round(baseEval.expectedSurvivalSec)}с із ${boss.durationSec}с`,
            reasonUa: `Танк не витримує тиск боса з предметом «${gearDef.name}». Посилення танкового слоту подовжить життя фронту і підніме реальний урон за рейд.`,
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
          const reps = pickTopReplacements(ranked, false, 'gear', otherGearId);
          const statusLabel = statusType === 'Burn' ? 'Burn (підпал)' : 'Bleed (кровотеча)';
          findings.push({
            id: `dead-cond-${hIdx}-${gIdx}`,
            severity: 'critical',
            slotTarget,
            heroNameUa,
            currentItemName: gearDef.name,
            titleUa: `${heroNameUa}: не працює пасивка «${gearDef.name}»`,
            reasonUa: `Предмет вимагає статус ${statusLabel} для бонусу +${gearDef.conditionalBonus.dmgBonusPct}%, але аптайм ${statusType} у поточній команді становить лише ${Math.round(uptime * 100)}%. Пасивка фактично мертва.`,
            replacements: reps,
          });
          continue;
        }
      }

      if (!gearDef.recommendedRoles.includes(heroDef.role)) {
        const reps = pickTopReplacements(ranked, frontlineDying, 'gear', otherGearId);
        if (reps.length > 0) {
          findings.push({
            id: `role-mismatch-${hIdx}-${gIdx}`,
            severity: 'warning',
            slotTarget,
            heroNameUa,
            currentItemName: gearDef.name,
            titleUa: `${heroNameUa}: шмот не підходить за роллю (${gearDef.role} → ${heroDef.role})`,
            reasonUa: `«${gearDef.name}» розрахований на роль ${gearDef.role}, тому на герої ролі ${heroDef.role} дає значно менше користі для рейду, ніж профільне спорядження.`,
            replacements: reps,
          });
          continue;
        }
      }

      if (gearDef.tier === 'C' || gearDef.tier === 'D') {
        const reps = pickTopReplacements(ranked, frontlineDying, 'gear', otherGearId);
        if (reps.length > 0) {
          findings.push({
            id: `outgrown-gear-${hIdx}-${gIdx}`,
            severity: 'tip',
            slotTarget,
            heroNameUa,
            currentItemName: gearDef.name,
            titleUa: `${heroNameUa}: застарілий стартовий предмет (${gearDef.name})`,
            reasonUa:
              'Стартовий предмет із World 1 майже не має рейдових множників — його легко замінити безкоштовним крафтом або дропом із постійних рейдів.',
            replacements: reps,
          });
        }
      } else {
        // Every other slot still gets its best role-compatible upgrade when worthwhile
        const roleCompatibleRanked = ranked.filter((r) => {
          if (r.isCurrent) return true;
          const candDef = catalog.gear.find((x) => x.id === r.entityId);
          return (
            Boolean(candDef?.recommendedRoles.includes(heroDef.role)) &&
            (r.survivesFullFight || !baseEval.survivesFullFight)
          );
        });
        const preferTankEhp = frontlineDying || heroDef.role === 'Tank';
        const reps = pickTopReplacements(roleCompatibleRanked, preferTankEhp, 'gear', otherGearId);
        const hasWorthwhileGain =
          reps.length > 0 &&
          (reps[0].impactDeltaPct >= 1 ||
            (heroDef.role === 'Tank' && reps[0].ehpDeltaPct >= 8));
        if (hasWorthwhileGain) {
          const gainText =
            reps[0].impactDeltaPct >= 1
              ? `до +${reps[0].impactDeltaPct.toFixed(1)}% додаткового урону за бій`
              : `до +${Math.round(reps[0].ehpDeltaPct)}% живучості (EHP) передньої лінії`;
          findings.push({
            id: `upgrade-gear-${hIdx}-${gIdx}`,
            severity: 'tip',
            slotTarget,
            heroNameUa,
            currentItemName: gearDef.name,
            titleUa: `${heroNameUa}: можна підсилити «${gearDef.name}»`,
            reasonUa: `Найкраща профільна заміна дає ${gainText} проти «${boss.nameUa}».`,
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
    );

    if (frontlineDying) {
      const reps = pickTopReplacements(rankedCrests, true, 'crest');
      if (reps.some((r) => r.impactDeltaPct > 3 || r.ehpDeltaPct > 12)) {
        findings.push({
          id: `dying-tank-crest-${hIdx}`,
          severity: 'critical',
          slotTarget: crestTarget,
          heroNameUa,
          currentItemName: crestDef?.name ?? 'Без креста',
          titleUa: `${heroNameUa}: слабкий захисний Крест на фронтлайні`,
          reasonUa: `Фронтлайн гине до кінця таймера боса, а поточний крест «${crestDef?.name ?? 'Порожньо'}» дає замало %HP та Defense.`,
          replacements: reps,
        });
      }
    } else if (!crestDef) {
      const reps = pickTopReplacements(rankedCrests, false, 'crest');
      if (reps.length > 0) {
        findings.push({
          id: `empty-crest-${hIdx}`,
          severity: 'tip',
          slotTarget: crestTarget,
          heroNameUa,
          currentItemName: 'Без креста',
          titleUa: `${heroNameUa}: не вибраний Крест`,
          reasonUa: 'Навіть доступний Legendary крест (1% шанс) суттєво піднімає базові множники героя.',
          replacements: reps,
        });
      }
    } else if (!crestDef.recommendedRoles.includes(heroDef.role)) {
      const reps = pickTopReplacements(rankedCrests, false, 'crest');
      if (reps.length > 0) {
        findings.push({
          id: `crest-mismatch-${hIdx}`,
          severity: 'warning',
          slotTarget: crestTarget,
          heroNameUa,
          currentItemName: crestDef.name,
          titleUa: `${heroNameUa}: крест «${crestDef.name}» не під роль ${heroDef.role}`,
          reasonUa: `Крест орієнтований на ${crestDef.recommendedRoles.join('/')}, що знижує потенціал ${heroNameUa} у рейді.`,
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
      const reps = pickTopReplacements(roleCompatibleCrests, preferTankEhp, 'crest');
      const hasWorthwhileGain =
        reps.length > 0 &&
        (reps[0].impactDeltaPct >= 1 ||
          (heroDef.role === 'Tank' && reps[0].ehpDeltaPct >= 8));
      if (hasWorthwhileGain) {
        const gainText =
          reps[0].impactDeltaPct >= 1
            ? `до +${reps[0].impactDeltaPct.toFixed(1)}% додаткового урону за бій`
            : `до +${Math.round(reps[0].ehpDeltaPct)}% живучості (EHP) танка`;
        findings.push({
          id: `upgrade-crest-${hIdx}`,
          severity: 'tip',
          slotTarget: crestTarget,
          heroNameUa,
          currentItemName: crestDef.name,
          titleUa: `${heroNameUa}: можна покращити крест «${crestDef.name}»`,
          reasonUa: `Кращий профільний крест дає ${gainText}.`,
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
    );
    const reps = pickTopReplacements(rankedPets, !baseEval.survivesFullFight, 'pet');
    if (reps.length > 0) {
      findings.push({
        id: 'missing-pet',
        severity: 'warning',
        slotTarget: { kind: 'pet' },
        currentItemName: 'Без пета',
        titleUa: 'Не вибраний активний Пет',
        reasonUa: 'Пет працює як безсмертний 5-й член команди, роздаючи командні пасивки та активний скіл.',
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
    );
    const reps = pickTopReplacements(rankedAmulets, !baseEval.survivesFullFight, 'petAmulet');
    if (reps.length > 0) {
      findings.push({
        id: 'missing-pet-amulet',
        severity: 'tip',
        slotTarget: { kind: 'petAmulet' },
        currentItemName: 'Без амулета пета',
        titleUa: 'На петі не одягнений Амулет (Pet Charm)',
        reasonUa: 'Амулет множить базові пасивки самого пета (+2%…+12%) і додає прямі бонуси всій команді.',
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
): SquadUpgradeTip[] {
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
        tips.push({
          id: `enhance-${hIdx}-${gIdx}`,
          titleUa: `Заточити «${gDef.name}» (+${eq.upgradeLevel} → +10) на ${heroName}`,
          detailUa: `Дублікати з ${gDef.dropSourceUa}`,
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
          detailUa: 'Кожен рівень LB дає +10% статів (копії героя з призивів)',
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
        tips.push({
          id: `awaken-${hIdx}`,
          titleUa: `Пробудити ${hDef.name} → ${hDef.awakenedName} (Lv.80)`,
          detailUa: `Вартість: ${hDef.awakeningCostUa ?? 'Awakening Stones'}`,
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
            titleUa: `Прокачати ${heroName} (Lv.${slot.level} → Lv.${maxLvl})`,
            detailUa: 'XP Scrolls з Рейдів та Сюжету',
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
    );
    const bestAm = rankedAmulets.find(
      (a) => !a.isCurrent && a.practicalDamageDeltaPct >= 1.5,
    );
    if (bestAm) {
      tips.push({
        id: 'upgrade-pet-amulet',
        titleUa: `Амулет пета: перейти на «${bestAm.name}»`,
        detailUa: bestAm.dropSourceUa,
        gainPct: bestAm.practicalDamageDeltaPct,
      });
    }
  }

  tips.sort((a, b) => b.gainPct - a.gainPct);
  return tips.slice(0, 12);
}
