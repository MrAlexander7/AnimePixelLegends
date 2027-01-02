import { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Lightbulb,
  Link2,
  Lock,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Swords,
} from 'lucide-react';
import type { HeroAdviceLine } from '../engine/advisorEngine';
import type { HeroCombatBreakdown } from '../engine/combatEngine';
import { getHeroMaxLevel, resolveGearStats } from '../engine/statCalculator';
import {
  getElementLabel,
  getRoleLabel,
  summarizeStatBlock,
  useI18n,
} from '../i18n';
import type {
  EquippedGear,
  EquippedHeroSlot,
  GameCatalog,
  RollGrade,
  SlotTarget,
  StatBlock,
  TeamUpDef,
} from '../types/game';
import {
  ELEMENT_BADGE_STYLE,
  formatCompactNumber,
  formatSignedPct,
  RARITY_DOT_COLOR,
  RARITY_TEXT_COLOR,
} from './uiHelpers';

interface HeroSlotCardProps {
  slotIndex: number;
  slot: EquippedHeroSlot;
  breakdown: HeroCombatBreakdown;
  isFrontlineAnchor: boolean;
  activeTeamUp?: TeamUpDef;
  teamTotalDps: number;
  catalog: GameCatalog;
  onUpdateHeroSlot: (patch: Partial<EquippedHeroSlot>) => void;
  onSwapSlot: (targetSlotIndex: number) => void;
  onUpdateGear: (gearIndex: 0 | 1, nextGear: EquippedGear | null) => void;
  onOpenSlotPicker: (target: SlotTarget) => void;
  advice: HeroAdviceLine[];
  onApplyAdvice: (target: SlotTarget, entityId: string) => void;
}

const GRADES: RollGrade[] = ['D', 'C', 'B', 'A', 'S', 'X'];

const OVERRIDE_KEYS: { key: keyof StatBlock; label: { ua: string; en: string; ru: string } }[] = [
  { key: 'atkFlat', label: { ua: 'ATK', en: 'ATK', ru: 'ATK' } },
  { key: 'critChancePct', label: { ua: 'Крит %', en: 'Crit %', ru: 'Крит %' } },
  { key: 'critDmgPct', label: { ua: 'Крит Урон %', en: 'Crit DMG %', ru: 'Крит Урон %' } },
  { key: 'atkSpeedPct', label: { ua: 'Швидкість %', en: 'Speed %', ru: 'Скорость %' } },
  { key: 'specialDmgPct', label: { ua: 'Special %', en: 'Special %', ru: 'Special %' } },
  { key: 'bossDmgPct', label: { ua: 'Бос Урон %', en: 'Boss DMG %', ru: 'Урон Боссу %' } },
  { key: 'hpFlat', label: { ua: 'HP', en: 'HP', ru: 'HP' } },
  { key: 'defensePct', label: { ua: 'Броня %', en: 'Armor %', ru: 'Броня %' } },
  { key: 'dodgePct', label: { ua: 'Ухилення %', en: 'Dodge %', ru: 'Уклонение %' } },
  { key: 'energyGainPct', label: { ua: 'Енергія %', en: 'Energy %', ru: 'Энергия %' } },
  { key: 'healingPct', label: { ua: 'Хіл %', en: 'Heal %', ru: 'Хил %' } },
  { key: 'lifestealPct', label: { ua: 'Вампіризм %', en: 'Lifesteal %', ru: 'Вампиризм %' } },
];

export function HeroSlotCard({
  slotIndex,
  slot,
  breakdown,
  isFrontlineAnchor,
  activeTeamUp,
  teamTotalDps,
  catalog,
  onUpdateHeroSlot,
  onSwapSlot,
  onUpdateGear,
  onOpenSlotPicker,
  advice,
  onApplyAdvice,
}: HeroSlotCardProps) {
  const { locale, t } = useI18n();
  const [openOverrideIdx, setOpenOverrideIdx] = useState<0 | 1 | null>(null);
  const [showAllAdvice, setShowAllAdvice] = useState(false);
  const [levelDraft, setLevelDraft] = useState(String(slot.level));

  useEffect(() => {
    setLevelDraft(String(slot.level));
  }, [slot.level]);

  const heroDef = slot.heroId ? catalog.heroes.find((h) => h.id === slot.heroId) : null;
  const maxHeroLevel = getHeroMaxLevel(heroDef, slot.awakened);
  const crestDef = slot.crestId ? catalog.crests.find((c) => c.id === slot.crestId) : null;
  const dpsSharePct = teamTotalDps > 0 ? (breakdown.sustainedDps / teamTotalDps) * 100 : 0;
  const isFrontRow = slotIndex < 2;
  const swapTargetIdx = isFrontRow ? slotIndex + 2 : slotIndex - 2;
  const isIneligible = breakdown.isEligibleForMode === false;

  const displayedAdvice = showAllAdvice ? advice : advice.slice(0, 1);

  return (
    <article
      className={`flex flex-col justify-between rounded-2xl border ${
        isIneligible
          ? 'border-[#FB7185]/45'
          : activeTeamUp
            ? 'border-[#34D399]/30'
            : 'border-white/[0.08]'
      } bg-[#0D0F13]/80 p-4`}
    >
      <div>
        {/* Slot Header & Row Swap */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
            <span className="font-mono-num font-semibold text-[#F1F5F9]">
              {t.slotLabel} {slotIndex + 1}
            </span>
            {isFrontRow ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#F59E0B]/12 px-2 py-0.5 text-[11px] font-semibold text-[#FCD34D]">
                <Shield size={11} strokeWidth={1.75} aria-hidden="true" />
                <span>{isFrontlineAnchor ? t.mainTankBadge : t.frontBadge}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#38BDF8]/10 px-2 py-0.5 text-[11px] font-semibold text-[#7DD3FC]">
                <Swords size={11} strokeWidth={1.75} aria-hidden="true" />
                <span>{t.backlineBadge}</span>
              </span>
            )}
            {heroDef && (
              <>
                <span>{getRoleLabel(heroDef.role, locale)}</span>
                <span
                  className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${ELEMENT_BADGE_STYLE[heroDef.element]}`}
                >
                  {getElementLabel(heroDef.element, locale)}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {heroDef && (
              <span className="font-mono-num text-xs font-medium text-[#CBD5E1]">
                {formatCompactNumber(breakdown.sustainedDps)}
                {t.perSecUnit} ({dpsSharePct.toFixed(0)}%)
              </span>
            )}
            <button
              type="button"
              title={`${t.swapSlotTitle} ${swapTargetIdx + 1}`}
              onClick={() => onSwapSlot(swapTargetIdx)}
              className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-[#1B1F28] px-2 text-[11px] font-medium text-[#94A3B8] transition-colors hover:text-[#F1F5F9]"
            >
              <ArrowLeftRight size={12} strokeWidth={1.5} aria-hidden="true" />
              <span>
                ↔ {t.slotLabel} {swapTargetIdx + 1}
              </span>
            </button>
          </div>
        </div>

        {/* Hero Dropdown */}
        <div className="mt-2.5 flex items-center gap-2">
          {heroDef && (
            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${RARITY_DOT_COLOR[heroDef.rarity]}`}
            />
          )}
          <select
            aria-label={`${t.heroSlotAria} ${slotIndex + 1}`}
            value={slot.heroId ?? ''}
            onChange={(e) =>
              onUpdateHeroSlot({ heroId: e.target.value ? e.target.value : null })
            }
            className="min-h-11 w-full rounded-xl border border-white/[0.08] bg-[#14171E] px-3 text-sm font-medium text-[#F1F5F9]"
          >
            <option value="" className="bg-[#14171E]">
              {t.selectHeroPlaceholder}
            </option>
            {catalog.heroes.map((h) => (
              <option key={h.id} value={h.id} className="bg-[#14171E]">
                {h.name}
                {h.legacyAlias ? ` (${h.legacyAlias})` : ''}
                {h.awakenedName ? ` → ${h.awakenedName}` : ''} [{h.rarity} ·{' '}
                {getRoleLabel(h.role, locale)} · {getElementLabel(h.element, locale)}]
              </option>
            ))}
          </select>
        </div>

        {/* Active Team-Up Bond or Domain Lock Badge */}
        {isIneligible && heroDef && (
          <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-[#FB7185]/12 px-2.5 py-1.5 text-xs font-medium text-[#FDA4AF]">
            <Lock size={13} strokeWidth={1.5} aria-hidden="true" />
            <span>{t.domainLockedBanner}</span>
          </div>
        )}

        {activeTeamUp && !isIneligible && (
          <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-[#34D399]/[0.08] px-2.5 py-1.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#6EE7B7]">
              <Link2 size={12} strokeWidth={1.75} aria-hidden="true" />
              <span>
                {t.bondPrefix} {activeTeamUp.name}
              </span>
            </span>
            <span className="font-mono-num font-semibold text-[#F1F5F9]">
              +{activeTeamUp.bonusStats.atkPct ?? 0}% ATK
            </span>
          </div>
        )}

        {heroDef && (
          <>
            {/* Unified Level / Limit Break / Awakening Strip */}
            <div className="mt-3 grid grid-cols-3 divide-x divide-white/[0.07] rounded-xl border border-white/[0.07] bg-[#14171E]">
              <label className="flex flex-col gap-0.5 px-3 py-2">
                <span className="text-[11px] text-[#94A3B8]">
                  {t.levelLabel} (≤{maxHeroLevel})
                </span>
                <input
                  type="number"
                  min={1}
                  max={maxHeroLevel}
                  value={levelDraft}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setLevelDraft(raw);
                    const num = Number(raw);
                    if (
                      raw !== '' &&
                      Number.isFinite(num) &&
                      num >= 1 &&
                      num <= maxHeroLevel
                    ) {
                      onUpdateHeroSlot({ level: Math.round(num) });
                    }
                  }}
                  onBlur={() => {
                    const num = Number(levelDraft);
                    const clamped = Number.isFinite(num)
                      ? Math.max(1, Math.min(maxHeroLevel, Math.round(num)))
                      : slot.level;
                    onUpdateHeroSlot({ level: clamped });
                    setLevelDraft(String(clamped));
                  }}
                  className="font-mono-num w-full bg-transparent text-xs font-semibold text-[#F1F5F9] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-0.5 px-3 py-2">
                <span className="text-[11px] text-[#94A3B8]">Limit Break</span>
                <select
                  value={slot.limitBreak}
                  onChange={(e) =>
                    onUpdateHeroSlot({ limitBreak: Number(e.target.value) })
                  }
                  className="font-mono-num w-full bg-transparent text-xs font-semibold text-[#F1F5F9] focus:outline-none"
                >
                  {[0, 1, 2, 3, 4, 5].map((lb) => (
                    <option key={lb} value={lb} className="bg-[#14171E]">
                      LB +{lb} (+{lb * 10}%)
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex flex-col justify-center gap-0.5 px-3 py-2">
                <span className="text-[11px] text-[#94A3B8]">{t.awakeningLabel}</span>
                {heroDef.canAwaken ? (
                  <button
                    type="button"
                    onClick={() => onUpdateHeroSlot({ awakened: !slot.awakened })}
                    className={`inline-flex items-center gap-1 text-left text-xs font-semibold ${
                      slot.awakened
                        ? 'text-[#FCD34D]'
                        : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    <Sparkles size={12} strokeWidth={1.5} aria-hidden="true" />
                    <span>{slot.awakened ? t.awakenedText : t.unawakenedText}</span>
                  </button>
                ) : (
                  <span
                    title={t.maxFormTooltip}
                    className="text-[11px] font-medium text-[#6EE7B7]"
                  >
                    {t.maxFormLv80}
                  </span>
                )}
              </div>
            </div>

            {slot.awakened && heroDef.awakenedName && (
              <div className="mt-1.5 text-xs text-[#94A3B8]">
                {t.awakenedFormPrefix}{' '}
                <span className="font-medium text-[#CBD5E1]">{heroDef.awakenedName}</span>
              </div>
            )}

            {/* 2 Clean Gear Rows */}
            <div className="mt-3 flex flex-col gap-2">
              {([0, 1] as const).map((gIdx) => {
                const eq = slot.gear[gIdx];
                const gDef = eq ? catalog.gear.find((g) => g.id === eq.gearId) : null;
                const resolved = eq && gDef ? resolveGearStats(gDef, eq) : null;
                const statPills = resolved
                  ? summarizeStatBlock(resolved, locale).slice(0, 4)
                  : [];
                const isOverrideOpen = openOverrideIdx === gIdx;

                return (
                  <div
                    key={gIdx}
                    className="rounded-xl border border-white/[0.06] bg-[#14171E] p-3"
                  >
                    <div className="flex flex-col gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenSlotPicker({
                            kind: 'gear',
                            heroIndex: slotIndex,
                            gearIndex: gIdx,
                          })
                        }
                        title={gDef ? `${gDef.name} — ${t.gearClickTitle}` : undefined}
                        className="flex min-h-8 w-full items-start gap-2 text-left"
                      >
                        {gDef ? (
                          <>
                            <span
                              className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${RARITY_DOT_COLOR[gDef.rarity]}`}
                            />
                            <span
                              className={`min-w-0 flex-1 text-sm leading-snug font-semibold break-words ${RARITY_TEXT_COLOR[gDef.rarity]} hover:underline`}
                            >
                              {gDef.name}
                            </span>
                            <span className="font-mono-num mt-0.5 shrink-0 text-[11px] text-[#94A3B8]">
                              {gDef.tier} · {getRoleLabel(gDef.role, locale)}
                            </span>
                          </>
                        ) : (
                          <span className="text-xs text-[#94A3B8] hover:text-[#F1F5F9]">
                            {t.selectGearPrompt} ({t.slotLabel} {gIdx + 1})
                          </span>
                        )}
                      </button>

                      {eq && gDef && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pl-4">
                          {statPills.length > 0 && (
                            <span className="font-mono-num text-[11px] text-[#94A3B8]">
                              {statPills.join(' · ')}
                            </span>
                          )}
                          <div className="flex items-center gap-1.5">
                            <select
                              aria-label={`${t.rollGradeAria} ${gDef.name}`}
                              value={eq.rollGrade}
                              onChange={(e) =>
                                onUpdateGear(gIdx, {
                                  ...eq,
                                  rollGrade: e.target.value as RollGrade,
                                })
                              }
                              className="font-mono-num min-h-7 rounded-md bg-[#1B1F28] px-1.5 text-xs font-medium text-[#F1F5F9]"
                            >
                              {GRADES.map((gr) => (
                                <option key={gr} value={gr} className="bg-[#14171E]">
                                  {gr}
                                </option>
                              ))}
                            </select>

                            <select
                              aria-label={`${t.upgradeLevelAria} ${gDef.name}`}
                              value={eq.upgradeLevel}
                              onChange={(e) =>
                                onUpdateGear(gIdx, {
                                  ...eq,
                                  upgradeLevel: Number(e.target.value),
                                })
                              }
                              className="font-mono-num min-h-7 rounded-md bg-[#1B1F28] px-1.5 text-xs font-medium text-[#F1F5F9]"
                            >
                              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((lvl) => (
                                <option key={lvl} value={lvl} className="bg-[#14171E]">
                                  +{lvl}
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              title={t.exactStatsTitle}
                              aria-label={`${t.exactStatsAria} ${gIdx + 1}`}
                              onClick={() =>
                                setOpenOverrideIdx(isOverrideOpen ? null : gIdx)
                              }
                              className="inline-flex min-h-7 min-w-7 items-center justify-center rounded-md bg-[#1B1F28] text-[#94A3B8] hover:text-[#F1F5F9]"
                            >
                              <SlidersHorizontal size={12} strokeWidth={1.5} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {isOverrideOpen && eq && (
                      <div className="mt-2.5 border-t border-white/[0.07] pt-2.5">
                        <div className="mb-1.5 flex items-center justify-between text-[11px] text-[#94A3B8]">
                          <span>{t.exactStatsHeader}</span>
                          {eq.customOverrides && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateGear(gIdx, {
                                  ...eq,
                                  customOverrides: undefined,
                                })
                              }
                              className="text-[#FCD34D] hover:underline"
                            >
                              {t.resetBtn}
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                          {OVERRIDE_KEYS.map(({ key, label }) => {
                            const val = eq.customOverrides?.[key];
                            return (
                              <label
                                key={key}
                                className="flex flex-col rounded-md border border-white/[0.07] bg-[#0D0F13] px-2 py-1"
                              >
                                <span className="truncate text-[10px] text-[#94A3B8]">
                                  {label[locale]}
                                </span>
                                <input
                                  type="number"
                                  placeholder={
                                    resolved?.[key] !== undefined
                                      ? String(Math.round(resolved[key]! * 10) / 10)
                                      : '—'
                                  }
                                  value={val !== undefined ? val : ''}
                                  onChange={(e) => {
                                    const rawStr = e.target.value;
                                    const nextOverrides = {
                                      ...(eq.customOverrides ?? {}),
                                    };
                                    if (rawStr === '') {
                                      delete nextOverrides[key];
                                    } else {
                                      nextOverrides[key] = Math.max(0, Number(rawStr));
                                    }
                                    onUpdateGear(gIdx, {
                                      ...eq,
                                      customOverrides:
                                        Object.keys(nextOverrides).length > 0
                                          ? nextOverrides
                                          : undefined,
                                    });
                                  }}
                                  className="font-mono-num w-full bg-transparent text-xs text-[#F1F5F9] placeholder:text-[#94A3B8]/50 focus:outline-none"
                                />
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Crest Row */}
              <button
                type="button"
                onClick={() =>
                  onOpenSlotPicker({ kind: 'crest', heroIndex: slotIndex })
                }
                className="flex min-h-10 items-center justify-between rounded-xl border border-white/[0.06] bg-[#14171E] px-3 py-2 text-left transition-colors hover:border-[#F59E0B]/40"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="text-xs text-[#94A3B8]">{t.crestPrefix}</span>
                  {crestDef ? (
                    <>
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${RARITY_DOT_COLOR[crestDef.rarity]}`}
                      />
                      <span
                        className={`truncate text-xs font-semibold ${RARITY_TEXT_COLOR[crestDef.rarity]}`}
                      >
                        {crestDef.name}
                      </span>
                    </>
                  ) : (
                    <span className="text-xs text-[#94A3B8]">{t.selectCrestPrompt}</span>
                  )}
                </div>
                <span className="text-xs font-medium text-[#FCD34D]">{t.compareBtn}</span>
              </button>

              {/* Compact Per-Hero Advice Strip */}
              {advice.length > 0 ? (
                <div className="rounded-xl border border-[#F59E0B]/20 bg-[#F59E0B]/[0.04] px-3 py-2.5">
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-semibold text-[#FCD34D]">
                    <span className="inline-flex items-center gap-1.5">
                      <Lightbulb size={12} strokeWidth={1.75} aria-hidden="true" />
                      <span>{t.heroAdviceTitle}</span>
                    </span>
                    {advice.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setShowAllAdvice((v) => !v)}
                        className="text-[11px] font-medium text-[#94A3B8] hover:text-[#F1F5F9]"
                      >
                        {showAllAdvice
                          ? t.adviceLessToggle
                          : `+${advice.length - 1} ${t.adviceMoreToggle}`}
                      </button>
                    )}
                  </div>
                  <ul className="flex flex-col gap-1.5">
                    {displayedAdvice.map((line) => (
                      <li
                        key={line.id}
                        className="flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <span className="min-w-0 flex-1 leading-snug break-words text-[#CBD5E1]">
                          {line.textUa}
                        </span>
                        <span className="flex shrink-0 items-center gap-1.5">
                          {line.gainPct !== undefined && (
                            <span className="font-mono-num font-semibold text-[#34D399]">
                              {formatSignedPct(line.gainPct)}
                            </span>
                          )}
                          {line.apply && line.apply.ownedCopies !== undefined && (
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                line.apply.ownedCopies > 0
                                  ? 'bg-[#34D399]/15 text-[#6EE7B7]'
                                  : 'bg-[#1B1F28] text-[#94A3B8]'
                              }`}
                            >
                              {line.apply.ownedCopies > 0 ? t.ownedBadge : t.notInBoxBadge}
                            </span>
                          )}
                          {line.apply && (
                            <button
                              type="button"
                              aria-label={`${t.adviceApplyAria} ${line.apply.labelUa}`}
                              onClick={() =>
                                onApplyAdvice(line.apply!.target, line.apply!.entityId)
                              }
                              className="min-h-7 rounded-lg bg-[#F59E0B] px-2.5 text-[11px] font-bold text-[#0D0F13] hover:bg-[#FBBF24]"
                            >
                              {t.adviceApplyBtn}
                            </button>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="rounded-xl bg-[#34D399]/[0.06] px-3 py-2 text-xs font-medium text-[#6EE7B7]">
                  {t.heroOptimalStrip}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Final Hero Stats Footer */}
      {heroDef && (
        <div className="font-mono-num mt-3.5 grid grid-cols-4 gap-2 border-t border-white/[0.07] pt-3 text-[11px] text-[#94A3B8]">
          <div>
            <span className="block text-[10px]">ATK</span>
            <span className="font-semibold text-[#F1F5F9]">
              {formatCompactNumber(breakdown.finalAtk)}
            </span>
          </div>
          <div>
            <span className="block text-[10px]">{t.hpArmorFooter}</span>
            <span className="font-semibold text-[#F1F5F9]">
              {formatCompactNumber(breakdown.finalHp)} · {Math.round(breakdown.finalDefPct)}%
            </span>
          </div>
          <div>
            <span className="block text-[10px]">{t.critFooter}</span>
            <span className="font-semibold text-[#F1F5F9]">
              {Math.round(breakdown.finalCritChancePct)}% / +
              {Math.round(breakdown.finalCritDmgPct)}%
            </span>
          </div>
          <div>
            <span className="block text-[10px]">{t.speedFooter}</span>
            <span className="font-semibold text-[#F1F5F9]">
              {breakdown.finalAtkSpeed.toFixed(2)}
              {t.perSecUnit}
            </span>
          </div>
        </div>
      )}
    </article>
  );
}
