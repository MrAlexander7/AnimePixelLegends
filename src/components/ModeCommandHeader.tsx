import {
  Flame,
  ShieldAlert,
  Trophy,
  Utensils,
  Award,
  Swords,
  Lock,
} from 'lucide-react';
import { GUILD_SKILL_TIER_BUFFS } from '../data/accountBuffs';
import type { SquadEvaluation } from '../engine/combatEngine';
import type { BossConfigOverrides } from '../store/useAppStore';
import type {
  AccountBuffs,
  BossDef,
  BossImmunity,
  ContentMode,
  GuildSkillTier,
  KitchenFoodDef,
} from '../types/game';
import {
  CONTENT_MODE_LABEL_UA,
  ELEMENT_BADGE_STYLE,
  ELEMENT_LABEL_UA,
  formatCompactNumber,
} from './uiHelpers';

interface ModeCommandHeaderProps {
  bosses: BossDef[];
  activeBossId: string;
  activeBoss: BossDef;
  bossOverrides: BossConfigOverrides;
  bossImmunities: BossImmunity[];
  accountBuffs: AccountBuffs;
  kitchenFoods: KitchenFoodDef[];
  evaluation: SquadEvaluation;
  onSelectBoss: (bossId: string) => void;
  onUpdateOverrides: (patch: Partial<BossConfigOverrides>) => void;
  onToggleBossImmunity: (imm: BossImmunity) => void;
  onUpdateAccountBuffs: (patch: Partial<AccountBuffs>) => void;
  onAutoBuildMonoTeam: () => void;
}

const MODE_ORDER: ContentMode[] = [
  'Raid',
  'ElementalRush',
  'WorldBoss',
  'GuildBoss',
  'Story',
  'Infinite',
  'ArenaPvP',
];

const IMMUNITIES: { id: BossImmunity; labelUa: string }[] = [
  { id: 'Burn', labelUa: 'Імун Burn' },
  { id: 'Bleed', labelUa: 'Імун Bleed' },
  { id: 'Control', labelUa: 'Імун Контроль' },
];

export function ModeCommandHeader({
  bosses,
  activeBossId,
  activeBoss,
  bossOverrides,
  bossImmunities,
  accountBuffs,
  kitchenFoods,
  evaluation,
  onSelectBoss,
  onUpdateOverrides,
  onToggleBossImmunity,
  onUpdateAccountBuffs,
  onAutoBuildMonoTeam,
}: ModeCommandHeaderProps) {
  const activeMode = activeBoss.mode;
  const modeBosses = bosses.filter((b) => b.mode === activeMode);

  const handleSelectMode = (mode: ContentMode) => {
    if (mode === activeMode) return;
    const firstInMode = bosses.find((b) => b.mode === mode);
    if (firstInMode) onSelectBoss(firstInMode.id);
  };

  return (
    <section className="rounded-2xl border border-[#263554] bg-[#131B2E] p-5 shadow-lg">
      {/* Mode Selector Bar (44px accessible touch targets) */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#263554] pb-4">
        {MODE_ORDER.map((mode) => {
          const isSelected = mode === activeMode;
          return (
            <button
              key={mode}
              type="button"
              onClick={() => handleSelectMode(mode)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                isSelected
                  ? 'bg-[#F59E0B] text-[#0B101B]'
                  : 'border border-[#263554] bg-[#0B101B] text-[#9FB0C7] hover:border-[#F59E0B]/50 hover:text-[#F1F5F9]'
              }`}
            >
              <span>{CONTENT_MODE_LABEL_UA[mode]}</span>
            </button>
          );
        })}
      </div>

      {/* Boss Picker, Difficulty, Immunities & Account Buffs */}
      <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="flex flex-col gap-1.5 lg:col-span-5">
          <label
            htmlFor="boss-encounter-select"
            className="text-xs font-medium text-[#9FB0C7]"
          >
            Цільовий бос або домен режиму
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <select
              id="boss-encounter-select"
              value={activeBossId}
              onChange={(e) => onSelectBoss(e.target.value)}
              className="min-h-11 flex-1 rounded-xl border border-[#263554] bg-[#0B101B] px-3.5 text-sm font-medium text-[#F1F5F9]"
            >
              {modeBosses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.nameUa}
                </option>
              ))}
            </select>

            <span
              className={`inline-flex min-h-11 items-center rounded-xl border px-3 text-xs font-semibold ${ELEMENT_BADGE_STYLE[activeBoss.element]}`}
            >
              {ELEMENT_LABEL_UA[activeBoss.element]}
            </span>
          </div>
        </div>

        {/* Difficulty & Immunity Toggles */}
        <div className="flex flex-col gap-1.5 lg:col-span-3">
          <span className="text-xs font-medium text-[#9FB0C7]">
            Складність та опір статусам
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['Normal', 'Nightmare', 'Abyss'] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => onUpdateOverrides({ difficultyTier: tier })}
                className={`min-h-9 rounded-lg px-2.5 text-xs font-medium transition-colors ${
                  bossOverrides.difficultyTier === tier
                    ? 'bg-[#1A2540] text-[#F1F5F9] ring-1 ring-[#F59E0B]/70'
                    : 'bg-[#0B101B] text-[#9FB0C7] hover:text-[#F1F5F9]'
                }`}
              >
                {tier}
              </button>
            ))}
          </div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {IMMUNITIES.map((im) => {
              const active = bossImmunities.includes(im.id);
              return (
                <button
                  key={im.id}
                  type="button"
                  onClick={() => onToggleBossImmunity(im.id)}
                  className={`min-h-8 rounded-lg border px-2 text-[11px] font-medium transition-colors ${
                    active
                      ? 'border-[#FB7185]/60 bg-[#FB7185]/15 text-[#FDA4AF]'
                      : 'border-[#263554] bg-[#0B101B] text-[#9FB0C7] hover:text-[#F1F5F9]'
                  }`}
                >
                  {im.labelUa}
                </button>
              );
            })}
          </div>
        </div>

        {/* Kitchen Food & Guild Skills (Dec 26 Update) */}
        <div className="flex flex-col gap-1.5 lg:col-span-4">
          <span className="text-xs font-medium text-[#9FB0C7]">
            Кухня (5г баф їжі) та Скіли Гільдії Lv.75
          </span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="flex items-center gap-2 rounded-xl border border-[#263554] bg-[#0B101B] px-2.5">
              <Utensils
                size={14}
                strokeWidth={1.5}
                aria-hidden="true"
                className="shrink-0 text-[#F59E0B]"
              />
              <select
                aria-label="Активна страва кухні"
                value={accountBuffs.kitchenFoodId ?? ''}
                onChange={(e) =>
                  onUpdateAccountBuffs({
                    kitchenFoodId: e.target.value ? e.target.value : null,
                  })
                }
                className="min-h-11 w-full bg-transparent text-xs text-[#F1F5F9] focus:outline-none"
              >
                <option value="" className="bg-[#0B101B]">
                  Без їжі (Кухня)
                </option>
                {kitchenFoods.map((f) => (
                  <option key={f.id} value={f.id} className="bg-[#0B101B]">
                    {f.nameUa}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2 rounded-xl border border-[#263554] bg-[#0B101B] px-2.5">
              <Award
                size={14}
                strokeWidth={1.5}
                aria-hidden="true"
                className="shrink-0 text-[#38BDF8]"
              />
              <select
                aria-label="Рівень скілів гільдії"
                value={accountBuffs.guildSkillTier}
                onChange={(e) =>
                  onUpdateAccountBuffs({
                    guildSkillTier: e.target.value as GuildSkillTier,
                  })
                }
                className="min-h-11 w-full bg-transparent text-xs text-[#F1F5F9] focus:outline-none"
              >
                {(['None', 'Mid', 'Max'] as const).map((gt) => (
                  <option key={gt} value={gt} className="bg-[#0B101B]">
                    {GUILD_SKILL_TIER_BUFFS[gt].labelUa}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>

      {/* Elemental Rush Domain Rule Notice */}
      {activeBoss.requiredCounterElement && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-3.5 py-2.5 text-xs text-[#E0F2FE]">
          <div className="flex items-center gap-2">
            <Lock size={14} strokeWidth={1.5} aria-hidden="true" className="text-[#38BDF8]" />
            <span>
              <strong>Суворе правило Elemental Rush:</strong> вхід дозволено ТІЛЬКИ героям стихії{' '}
              <strong>
                {ELEMENT_LABEL_UA[activeBoss.requiredCounterElement]} (
                {activeBoss.requiredCounterElement})
              </strong>
              , а все лікування знижене на <strong>50%</strong>.
            </span>
          </div>
          {evaluation.ineligibleSlotIndices.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-[#FB7185]/20 px-2.5 py-1 font-semibold text-[#FDA4AF]">
                Заблоковано слотів не тієї стихії: {evaluation.ineligibleSlotIndices.length}
              </span>
              <button
                type="button"
                onClick={onAutoBuildMonoTeam}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#F59E0B] px-3.5 text-xs font-bold text-[#0B101B] transition-colors hover:bg-[#FBBF24]"
              >
                <span>Зібрати дозволену моно-команду</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Mode-Aware Tactical KPI Deck */}
      {activeMode === 'ArenaPvP' && evaluation.pvpMetrics ? (
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="chamfer-card rounded-xl border border-[#263554] bg-[#0B101B] p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-[#9FB0C7]">
              <Trophy size={13} strokeWidth={1.5} aria-hidden="true" className="text-[#F59E0B]" />
              <span>PvP Оцінка Арени</span>
            </div>
            <div className="font-display font-mono-num mt-1 text-xl font-semibold text-[#FCD34D]">
              {formatCompactNumber(evaluation.pvpMetrics.arenaScore)}
            </div>
            <div className="mt-0.5 text-[11px] text-[#9FB0C7]">
              Комплексний індекс дуелі
            </div>
          </div>

          <div className="rounded-xl border border-[#263554] bg-[#0B101B] p-3.5">
            <div className="text-xs text-[#9FB0C7]">Стартовий 10с Бурст</div>
            <div className="font-display font-mono-num mt-1 text-xl font-semibold text-[#F1F5F9]">
              {formatCompactNumber(evaluation.pvpMetrics.opening10sBurst)}
            </div>
            <div className="mt-0.5 text-[11px] text-[#9FB0C7]">
              Пробиття передніх 2 слотів
            </div>
          </div>

          <div className="rounded-xl border border-[#263554] bg-[#0B101B] p-3.5">
            <div className="text-xs text-[#9FB0C7]">Швидкість першої ульти</div>
            <div className="font-display font-mono-num mt-1 text-xl font-semibold text-[#38BDF8]">
              {evaluation.pvpMetrics.firstUltSec}с
            </div>
            <div className="mt-0.5 text-[11px] text-[#9FB0C7]">
              Хто перший кастує — забирає темп
            </div>
          </div>

          <div className="rounded-xl border border-[#263554] bg-[#0B101B] p-3.5">
            <div className="text-xs text-[#9FB0C7]">Контроль та Антихіл</div>
            <div className="font-display font-mono-num mt-1 text-xl font-semibold text-[#34D399]">
              {evaluation.pvpMetrics.controlScore}/100
            </div>
            <div className="mt-0.5 text-[11px] text-[#9FB0C7]">
              {evaluation.pvpMetrics.antiHealActive
                ? 'Антихіл активний'
                : 'Без антихілу (ризик проти хілерів)'}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="chamfer-card rounded-xl border border-[#263554] bg-[#0B101B] p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-[#9FB0C7]">
              <Swords size={13} strokeWidth={1.5} aria-hidden="true" className="text-[#F59E0B]" />
              <span>Реальний урон за бій ({activeBoss.durationSec}с)</span>
            </div>
            <div className="font-display font-mono-num mt-1 text-xl font-semibold text-[#FCD34D]">
              {formatCompactNumber(evaluation.practicalTotalBossDamage)}
            </div>
            <div className="mt-0.5 text-[11px] text-[#9FB0C7]">
              {activeBoss.lootBagMilestones ? (
                `Набито Loot Bags: ${evaluation.worldBossBagsReached}/4${
                  evaluation.nextWorldBossBagDamage
                    ? ` (наступний на ${formatCompactNumber(evaluation.nextWorldBossBagDamage)})`
                    : ' (максимум!)'
                }`
              ) : activeBoss.targetHp ? (
                evaluation.canKillBeforeTimeout && evaluation.estimatedKillTimeSec !== null ? (
                  <span className="font-semibold text-[#34D399]">
                    Бос ({formatCompactNumber(activeBoss.targetHp)} HP): вбито за ~
                    {Math.max(1, Math.ceil(evaluation.estimatedKillTimeSec))}с
                  </span>
                ) : (
                  <span className="font-medium text-[#FDA4AF]">
                    Бос ({formatCompactNumber(activeBoss.targetHp)} HP): знято{' '}
                    {Math.min(
                      99,
                      Math.round((evaluation.practicalTotalBossDamage / activeBoss.targetHp) * 100),
                    )}
                    % за таймер
                  </span>
                )
              ) : (
                `Дроп: ${activeBoss.notableDropsUa.split(',')[0]}`
              )}
            </div>
          </div>

          <div className="rounded-xl border border-[#263554] bg-[#0B101B] p-3.5">
            <div className="text-xs text-[#9FB0C7]">Командний DPS за секунду</div>
            <div className="font-display font-mono-num mt-1 text-xl font-semibold text-[#F1F5F9]">
              {formatCompactNumber(evaluation.teamSustainedDps)}/с
            </div>
            <div className="font-mono-num mt-0.5 text-[11px] text-[#9FB0C7]">
              Броня боса: {Math.round(activeBoss.baseArmor * 100)}% · Пет:{' '}
              {formatCompactNumber(evaluation.petDps)}/с
            </div>
          </div>

          <div className="rounded-xl border border-[#263554] bg-[#0B101B] p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-[#9FB0C7]">
              <ShieldAlert
                size={13}
                strokeWidth={1.5}
                aria-hidden="true"
                className={
                  evaluation.survivesFullFight ? 'text-[#34D399]' : 'text-[#FB7185]'
                }
              />
              <span>Передня лінія (Слоти 1–2)</span>
            </div>
            <div
              className={`font-display font-mono-num mt-1 text-xl font-semibold ${
                evaluation.survivesFullFight ? 'text-[#34D399]' : 'text-[#FB7185]'
              }`}
            >
              {Math.round(evaluation.expectedSurvivalSec)}с / {activeBoss.durationSec}с
            </div>
            <div className="font-mono-num mt-0.5 text-[11px] text-[#9FB0C7]">
              Тиск: {formatCompactNumber(evaluation.mitigatedBossDpsOnFront)}/с · Запас ×
              {evaluation.frontlineSafetyMult.toFixed(1)}
            </div>
          </div>

          <div className="rounded-xl border border-[#263554] bg-[#0B101B] p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-[#9FB0C7]">
              <Flame size={13} strokeWidth={1.5} aria-hidden="true" className="text-[#FB923C]" />
              <span>Статуси по босу</span>
            </div>
            <div className="font-mono-num mt-1.5 flex flex-wrap gap-1.5 text-xs font-medium text-[#F1F5F9]">
              <span className="rounded bg-[#1A2540] px-2 py-0.5">
                Burn {Math.round(evaluation.statusUptimes.burn * 100)}%
              </span>
              <span className="rounded bg-[#1A2540] px-2 py-0.5">
                Bleed {Math.round(evaluation.statusUptimes.bleed * 100)}%
              </span>
              <span className="rounded bg-[#1A2540] px-2 py-0.5">
                -{evaluation.statusUptimes.armorBreakPct}% Броні
              </span>
            </div>
            <div className="mt-1 text-[11px] text-[#9FB0C7]">
              Активних Team-Ups: {evaluation.activeTeamUps.length}
            </div>
          </div>
        </div>
      )}

      <p className="mt-3 text-xs text-[#9FB0C7]">
        <strong className="text-[#F1F5F9]">Механіка бою:</strong> {activeBoss.mechanicsUa}
      </p>
    </section>
  );
}
