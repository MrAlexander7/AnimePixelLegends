import { useState } from 'react';
import {
  Award,
  ChevronDown,
  ChevronUp,
  Flame,
  Lock,
  ShieldAlert,
  SlidersHorizontal,
  Swords,
  Trophy,
  Utensils,
} from 'lucide-react';
import type { SquadEvaluation } from '../engine/combatEngine';
import {
  getElementLabel,
  localizeBoss,
  localizeFood,
  localizeGuildTier,
  MODE_LABELS,
  useI18n,
} from '../i18n';
import type { BossConfigOverrides } from '../store/useAppStore';
import type {
  AccountBuffs,
  BossDef,
  BossImmunity,
  ContentMode,
  GuildSkillTier,
  KitchenFoodDef,
} from '../types/game';
import { ELEMENT_BADGE_STYLE, formatCompactNumber } from './uiHelpers';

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
  const { locale, t } = useI18n();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const activeMode = activeBoss.mode;
  const modeBosses = bosses.filter((b) => b.mode === activeMode);
  const bossLoc = localizeBoss(activeBoss, locale);

  const activeBuffCount =
    (accountBuffs.kitchenFoodId ? 1 : 0) +
    (accountBuffs.guildSkillTier !== 'None' ? 1 : 0) +
    bossImmunities.length;

  const immunities: { id: BossImmunity; label: string }[] = [
    { id: 'Burn', label: t.immunityBurn },
    { id: 'Bleed', label: t.immunityBleed },
    { id: 'Control', label: t.immunityControl },
  ];

  const handleSelectMode = (mode: ContentMode) => {
    if (mode === activeMode) return;
    const firstInMode = bosses.find((b) => b.mode === mode);
    if (firstInMode) onSelectBoss(firstInMode.id);
  };

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#14171E] p-5">
      {/* Calm Segmented Mode Bar */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-white/[0.07] pb-4">
        {MODE_ORDER.map((mode) => {
          const isSelected = mode === activeMode;
          return (
            <button
              key={mode}
              type="button"
              onClick={() => handleSelectMode(mode)}
              className={`inline-flex min-h-10 items-center rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                isSelected
                  ? 'bg-[#F59E0B] text-[#0D0F13]'
                  : 'bg-[#1B1F28] text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {MODE_LABELS[locale][mode]}
            </button>
          );
        })}
      </div>

      {/* Primary Row: Boss Picker + Element + Difficulty + Collapsible Buffs Drawer */}
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-[260px] flex-1 flex-col gap-1.5">
          <label
            htmlFor="boss-encounter-select"
            className="text-xs font-medium text-[#94A3B8]"
          >
            {t.targetBossLabel}
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <select
              id="boss-encounter-select"
              value={activeBossId}
              onChange={(e) => onSelectBoss(e.target.value)}
              className="min-h-11 flex-1 rounded-xl border border-white/[0.08] bg-[#0D0F13] px-3.5 text-sm font-medium text-[#F1F5F9]"
            >
              {modeBosses.map((b) => (
                <option key={b.id} value={b.id} className="bg-[#0D0F13]">
                  {localizeBoss(b, locale).name}
                </option>
              ))}
            </select>

            <span
              className={`inline-flex min-h-11 items-center rounded-xl border px-3 text-xs font-semibold ${ELEMENT_BADGE_STYLE[activeBoss.element]}`}
            >
              {getElementLabel(activeBoss.element, locale)}
            </span>
          </div>
        </div>

        {/* Difficulty Segmented Pill */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-[#94A3B8]">
            {t.difficultyAndResist}
          </span>
          <div className="inline-flex items-center rounded-xl border border-white/[0.08] bg-[#0D0F13] p-1">
            {(['Normal', 'Nightmare', 'Abyss'] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => onUpdateOverrides({ difficultyTier: tier })}
                className={`min-h-9 rounded-lg px-3 text-xs font-semibold transition-colors ${
                  bossOverrides.difficultyTier === tier
                    ? 'bg-[#1B1F28] text-[#FCD34D] shadow-sm'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {tier}
              </button>
            ))}
          </div>
        </div>

        {/* Progressive Disclosure Toggle: Kitchen, Guild, Immunities & Boss Mechanics */}
        <button
          type="button"
          aria-expanded={drawerOpen}
          onClick={() => setDrawerOpen((v) => !v)}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/[0.08] bg-[#1B1F28] px-3.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-white/20 hover:text-[#F1F5F9]"
        >
          <SlidersHorizontal size={14} strokeWidth={1.6} aria-hidden="true" className="text-[#F59E0B]" />
          <span>{t.buffsDrawerBtn}</span>
          {activeBuffCount > 0 && (
            <span className="font-mono-num rounded-md bg-[#F59E0B]/15 px-1.5 py-0.5 text-[11px] font-semibold text-[#FCD34D]">
              {activeBuffCount} {t.buffsActiveShort}
            </span>
          )}
          {drawerOpen ? (
            <ChevronUp size={14} strokeWidth={1.6} aria-hidden="true" />
          ) : (
            <ChevronDown size={14} strokeWidth={1.6} aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Collapsible Secondary Settings Drawer */}
      {drawerOpen && (
        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-white/[0.07] bg-[#0D0F13] p-4">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
            <div className="flex flex-col gap-1.5 lg:col-span-7">
              <span className="text-xs font-medium text-[#94A3B8]">
                {t.kitchenAndGuild}
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#14171E] px-3">
                  <Utensils
                    size={14}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className="shrink-0 text-[#F59E0B]"
                  />
                  <select
                    aria-label={t.kitchenFoodAria}
                    value={accountBuffs.kitchenFoodId ?? ''}
                    onChange={(e) =>
                      onUpdateAccountBuffs({
                        kitchenFoodId: e.target.value ? e.target.value : null,
                      })
                    }
                    className="min-h-10 w-full bg-transparent text-xs text-[#F1F5F9] focus:outline-none"
                  >
                    <option value="" className="bg-[#14171E]">
                      {t.noFood}
                    </option>
                    {kitchenFoods.map((f) => (
                      <option key={f.id} value={f.id} className="bg-[#14171E]">
                        {localizeFood(f, locale).label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#14171E] px-3">
                  <Award
                    size={14}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className="shrink-0 text-[#38BDF8]"
                  />
                  <select
                    aria-label={t.guildSkillAria}
                    value={accountBuffs.guildSkillTier}
                    onChange={(e) =>
                      onUpdateAccountBuffs({
                        guildSkillTier: e.target.value as GuildSkillTier,
                      })
                    }
                    className="min-h-10 w-full bg-transparent text-xs text-[#F1F5F9] focus:outline-none"
                  >
                    {(['None', 'Mid', 'Max'] as const).map((gt) => (
                      <option key={gt} value={gt} className="bg-[#14171E]">
                        {localizeGuildTier(gt, locale)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 lg:col-span-5">
              <span className="text-xs font-medium text-[#94A3B8]">
                {t.statusesTitle}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {immunities.map((im) => {
                  const active = bossImmunities.includes(im.id);
                  return (
                    <button
                      key={im.id}
                      type="button"
                      onClick={() => onToggleBossImmunity(im.id)}
                      className={`min-h-10 rounded-xl border px-3 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#FB7185]/50 bg-[#FB7185]/15 text-[#FDA4AF]'
                          : 'border-white/[0.08] bg-[#14171E] text-[#94A3B8] hover:text-[#F1F5F9]'
                      }`}
                    >
                      {im.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <p className="border-t border-white/[0.07] pt-3 text-xs leading-relaxed text-[#94A3B8]">
            <strong className="text-[#CBD5E1]">{t.mechanicsPrefix}</strong>{' '}
            {bossLoc.mechanics}
          </p>
        </div>
      )}

      {/* Elemental Rush Domain Rule Notice */}
      {activeBoss.requiredCounterElement && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#38BDF8]/30 bg-[#38BDF8]/[0.07] px-3.5 py-2.5 text-xs text-[#E0F2FE]">
          <div className="flex items-center gap-2">
            <Lock size={14} strokeWidth={1.5} aria-hidden="true" className="shrink-0 text-[#38BDF8]" />
            <span>
              <strong>{t.elementalRushRule}</strong> {t.elementalRushOnly}{' '}
              <strong>
                {getElementLabel(activeBoss.requiredCounterElement, locale)} (
                {activeBoss.requiredCounterElement})
              </strong>
              , {t.elementalRushHealCut}
            </span>
          </div>
          {evaluation.ineligibleSlotIndices.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-[#FB7185]/15 px-2.5 py-1 font-semibold text-[#FDA4AF]">
                {t.blockedElementSlots} {evaluation.ineligibleSlotIndices.length}
              </span>
              <button
                type="button"
                onClick={onAutoBuildMonoTeam}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#F59E0B] px-3.5 text-xs font-bold text-[#0D0F13] transition-colors hover:bg-[#FBBF24]"
              >
                <span>{t.autoBuildMonoTeam}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Clean Hairline-Divided 4-Column KPI Strip */}
      {activeMode === 'ArenaPvP' && evaluation.pvpMetrics ? (
        <div className="mt-4 grid grid-cols-2 divide-white/[0.07] overflow-hidden rounded-xl border border-white/[0.07] bg-[#0D0F13] lg:grid-cols-4 lg:divide-x">
          <div className="p-4">
            <div className="flex items-center gap-1.5 text-xs text-[#94A3B8]">
              <Trophy size={13} strokeWidth={1.5} aria-hidden="true" className="text-[#F59E0B]" />
              <span>{t.pvpScoreTitle}</span>
            </div>
            <div className="font-mono-num mt-1 text-2xl font-semibold text-[#FCD34D]">
              {formatCompactNumber(evaluation.pvpMetrics.arenaScore)}
            </div>
            <div className="mt-0.5 text-[11px] text-[#94A3B8]">{t.pvpScoreSub}</div>
          </div>

          <div className="p-4">
            <div className="text-xs text-[#94A3B8]">{t.pvpBurstTitle}</div>
            <div className="font-mono-num mt-1 text-2xl font-semibold text-[#F1F5F9]">
              {formatCompactNumber(evaluation.pvpMetrics.opening10sBurst)}
            </div>
            <div className="mt-0.5 text-[11px] text-[#94A3B8]">{t.pvpBurstSub}</div>
          </div>

          <div className="p-4">
            <div className="text-xs text-[#94A3B8]">{t.pvpFirstUltTitle}</div>
            <div className="font-mono-num mt-1 text-2xl font-semibold text-[#38BDF8]">
              {evaluation.pvpMetrics.firstUltSec}
              {t.secUnit}
            </div>
            <div className="mt-0.5 text-[11px] text-[#94A3B8]">{t.pvpFirstUltSub}</div>
          </div>

          <div className="p-4">
            <div className="text-xs text-[#94A3B8]">{t.pvpControlTitle}</div>
            <div className="font-mono-num mt-1 text-2xl font-semibold text-[#34D399]">
              {evaluation.pvpMetrics.controlScore}/100
            </div>
            <div className="mt-0.5 text-[11px] text-[#94A3B8]">
              {evaluation.pvpMetrics.antiHealActive ? t.pvpAntiHealOn : t.pvpAntiHealOff}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 divide-white/[0.07] overflow-hidden rounded-xl border border-white/[0.07] bg-[#0D0F13] lg:grid-cols-4 lg:divide-x">
          <div className="p-4">
            <div className="flex items-center gap-1.5 text-xs text-[#94A3B8]">
              <Swords size={13} strokeWidth={1.5} aria-hidden="true" className="text-[#F59E0B]" />
              <span>
                {t.practicalDmgTitle} ({activeBoss.durationSec}
                {t.secUnit})
              </span>
            </div>
            <div className="font-mono-num mt-1 text-2xl font-semibold text-[#FCD34D]">
              {formatCompactNumber(evaluation.practicalTotalBossDamage)}
            </div>
            <div className="mt-0.5 text-[11px] text-[#94A3B8]">
              {activeBoss.lootBagMilestones ? (
                `${t.lootBagsReached} ${evaluation.worldBossBagsReached}/4${
                  evaluation.nextWorldBossBagDamage
                    ? ` (${t.lootBagsNext} ${formatCompactNumber(evaluation.nextWorldBossBagDamage)})`
                    : ` (${t.lootBagsMax})`
                }`
              ) : activeBoss.targetHp ? (
                evaluation.canKillBeforeTimeout && evaluation.estimatedKillTimeSec !== null ? (
                  <span className="font-medium text-[#34D399]">
                    {formatCompactNumber(activeBoss.targetHp)} HP · {t.bossKilledIn}
                    {Math.max(1, Math.ceil(evaluation.estimatedKillTimeSec))}
                    {t.secUnit}
                  </span>
                ) : (
                  <span className="font-medium text-[#FDA4AF]">
                    {formatCompactNumber(activeBoss.targetHp)} HP · {t.bossDealtPct}{' '}
                    {Math.min(
                      99,
                      Math.round((evaluation.practicalTotalBossDamage / activeBoss.targetHp) * 100),
                    )}
                    %
                  </span>
                )
              ) : (
                `${t.dropPrefix} ${bossLoc.notableDrops.split(',')[0]}`
              )}
            </div>
          </div>

          <div className="p-4">
            <div className="text-xs text-[#94A3B8]">{t.teamDpsTitle}</div>
            <div className="font-mono-num mt-1 text-2xl font-semibold text-[#F1F5F9]">
              {formatCompactNumber(evaluation.teamSustainedDps)}
              {t.perSecUnit}
            </div>
            <div className="font-mono-num mt-0.5 text-[11px] text-[#94A3B8]">
              {t.bossArmorPrefix} {Math.round(activeBoss.baseArmor * 100)}% · {t.petPrefix}{' '}
              {formatCompactNumber(evaluation.petDps)}
              {t.perSecUnit}
            </div>
          </div>

          <div className="p-4">
            <div className="flex items-center gap-1.5 text-xs text-[#94A3B8]">
              <ShieldAlert
                size={13}
                strokeWidth={1.5}
                aria-hidden="true"
                className={
                  evaluation.survivesFullFight ? 'text-[#34D399]' : 'text-[#FB7185]'
                }
              />
              <span>{t.frontlineTitle}</span>
            </div>
            <div
              className={`font-mono-num mt-1 text-2xl font-semibold ${
                evaluation.survivesFullFight ? 'text-[#34D399]' : 'text-[#FB7185]'
              }`}
            >
              {Math.round(evaluation.expectedSurvivalSec)}
              {t.secUnit} / {activeBoss.durationSec}
              {t.secUnit}
            </div>
            <div className="font-mono-num mt-0.5 text-[11px] text-[#94A3B8]">
              {t.pressurePrefix} {formatCompactNumber(evaluation.mitigatedBossDpsOnFront)}
              {t.perSecUnit} · {t.marginPrefix}
              {evaluation.frontlineSafetyMult.toFixed(1)}
            </div>
          </div>

          <div className="p-4">
            <div className="flex items-center gap-1.5 text-xs text-[#94A3B8]">
              <Flame size={13} strokeWidth={1.5} aria-hidden="true" className="text-[#FB923C]" />
              <span>{t.statusesTitle}</span>
            </div>
            <div className="font-mono-num mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium text-[#CBD5E1]">
              <span>Burn {Math.round(evaluation.statusUptimes.burn * 100)}%</span>
              <span>Bleed {Math.round(evaluation.statusUptimes.bleed * 100)}%</span>
              <span>
                -{evaluation.statusUptimes.armorBreakPct}% {t.armorBreakShort}
              </span>
            </div>
            <div className="mt-1 text-[11px] text-[#94A3B8]">
              {t.activeTeamUpsPrefix} {evaluation.activeTeamUps.length}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
