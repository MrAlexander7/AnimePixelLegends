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
import type { HeroCombatBreakdown } from '../engine/combatEngine';
import { getHeroMaxLevel, resolveGearStats } from '../engine/statCalculator';
import type { HeroAdviceLine } from '../engine/advisorEngine';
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
  ELEMENT_LABEL_UA,
  formatCompactNumber,
  formatSignedPct,
  RARITY_DOT_COLOR,
  RARITY_TEXT_COLOR,
  ROLE_LABEL_UA,
  summarizeStatBlockUa,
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
const OVERRIDE_FIELDS: { key: keyof StatBlock; label: string }[] = [
  { key: 'atkFlat', label: 'ATK' },
  { key: 'critChancePct', label: 'Крит %' },
  { key: 'critDmgPct', label: 'Крит Урон %' },
  { key: 'atkSpeedPct', label: 'Швидкість %' },
  { key: 'specialDmgPct', label: 'Special %' },
  { key: 'bossDmgPct', label: 'Бос Урон %' },
  { key: 'hpFlat', label: 'HP' },
  { key: 'defensePct', label: 'Броня %' },
  { key: 'dodgePct', label: 'Ухилення %' },
  { key: 'energyGainPct', label: 'Енергія %' },
  { key: 'healingPct', label: 'Хіл %' },
  { key: 'lifestealPct', label: 'Вампіризм %' },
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
  const [openOverrideIdx, setOpenOverrideIdx] = useState<0 | 1 | null>(null);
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

  return (
    <article
      className={`${
        isFrontlineAnchor || activeTeamUp ? 'chamfer-card' : ''
      } flex flex-col justify-between rounded-2xl border ${
        isIneligible
          ? 'border-[#FB7185]/60 bg-[#131B2E]'
          : activeTeamUp
            ? 'border-[#34D399]/45 bg-[#131B2E]'
            : 'border-[#263554] bg-[#131B2E]'
      } p-5 shadow-md`}
    >
      <div>
        {/* Slot Header & Row Swap */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#9FB0C7]">
            <span className="font-mono-num font-semibold text-[#F1F5F9]">
              Слот {slotIndex + 1}
            </span>
            {isFrontRow ? (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#F59E0B]/40 bg-[#F59E0B]/12 px-2 py-0.5 text-[11px] font-semibold text-[#FCD34D]">
                <Shield size={11} strokeWidth={1.75} aria-hidden="true" />
                <span>{isFrontlineAnchor ? 'Головний Танк' : 'Фронт'}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#38BDF8]/35 bg-[#38BDF8]/10 px-2 py-0.5 text-[11px] font-semibold text-[#7DD3FC]">
                <Swords size={11} strokeWidth={1.75} aria-hidden="true" />
                <span>Беклайн</span>
              </span>
            )}
            {heroDef && (
              <>
                <span>{ROLE_LABEL_UA[heroDef.role]}</span>
                <span
                  className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${ELEMENT_BADGE_STYLE[heroDef.element]}`}
                >
                  {ELEMENT_LABEL_UA[heroDef.element]}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {heroDef && (
              <span className="font-mono-num text-xs font-medium text-[#F1F5F9]">
                {formatCompactNumber(breakdown.sustainedDps)}/с ({dpsSharePct.toFixed(0)}%)
              </span>
            )}
            <button
              type="button"
              title={`Поміняти місцями зі Слотом ${swapTargetIdx + 1} (${
                isFrontRow ? 'у задню лінію' : 'у передню лінію'
              })`}
              onClick={() => onSwapSlot(swapTargetIdx)}
              className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[#263554] bg-[#0B101B] px-2 text-[11px] font-medium text-[#9FB0C7] hover:border-[#F59E0B]/60 hover:text-[#F1F5F9]"
            >
              <ArrowLeftRight size={12} strokeWidth={1.5} aria-hidden="true" />
              <span>↔ Слот {swapTargetIdx + 1}</span>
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
            aria-label={`Герой слота ${slotIndex + 1}`}
            value={slot.heroId ?? ''}
            onChange={(e) =>
              onUpdateHeroSlot({ heroId: e.target.value ? e.target.value : null })
            }
            className="min-h-11 w-full rounded-xl border border-[#263554] bg-[#0B101B] px-3 text-sm font-medium text-[#F1F5F9]"
          >
            <option value="">— Вибрати героя —</option>
            {catalog.heroes.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
                {h.legacyAlias ? ` (${h.legacyAlias})` : ''}
                {h.awakenedName ? ` → ${h.awakenedName}` : ''} [{h.rarity} · {h.role} ·{' '}
                {h.element}]
              </option>
            ))}
          </select>
        </div>

        {/* Active Team-Up Bond or Domain Lock Badge */}
        {isIneligible && heroDef && (
          <div className="mt-2 flex items-center gap-1.5 rounded-lg border border-[#FB7185]/45 bg-[#FB7185]/12 px-2.5 py-1.5 text-xs font-medium text-[#FDA4AF]">
            <Lock size={13} strokeWidth={1.5} aria-hidden="true" />
            <span>Заблоковано стихією домену Elemental Rush (0 DPS)</span>
          </div>
        )}

        {activeTeamUp && !isIneligible && (
          <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-[#34D399]/35 bg-[#34D399]/10 px-2.5 py-1.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#6EE7B7]">
              <Link2 size={12} strokeWidth={1.75} aria-hidden="true" />
              <span>Зв’язка: {activeTeamUp.name}</span>
            </span>
            <span className="font-mono-num font-semibold text-[#F1F5F9]">
              +{activeTeamUp.bonusStats.atkPct ?? 0}% ATK
            </span>
          </div>
        )}

        {heroDef && (
          <>
            {/* Level, Awakening, Limit Break Row */}
            <div className="mt-3 grid grid-cols-3 gap-2">
              <label className="flex flex-col gap-1 rounded-xl border border-[#263554] bg-[#0B101B] px-2.5 py-1.5">
                <span className="text-[11px] text-[#9FB0C7]">
                  Рівень (≤{maxHeroLevel})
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

              <label className="flex flex-col gap-1 rounded-xl border border-[#263554] bg-[#0B101B] px-2.5 py-1.5">
                <span className="text-[11px] text-[#9FB0C7]">Limit Break</span>
                <select
                  value={slot.limitBreak}
                  onChange={(e) =>
                    onUpdateHeroSlot({ limitBreak: Number(e.target.value) })
                  }
                  className="font-mono-num w-full bg-transparent text-xs font-semibold text-[#F1F5F9] focus:outline-none"
                >
                  {[0, 1, 2, 3, 4, 5].map((lb) => (
                    <option key={lb} value={lb} className="bg-[#0B101B]">
                      LB +{lb} (+{lb * 10}%)
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex flex-col justify-center rounded-xl border border-[#263554] bg-[#0B101B] px-2.5 py-1.5">
                <span className="text-[11px] text-[#9FB0C7]">Awakening</span>
                {heroDef.canAwaken ? (
                  <button
                    type="button"
                    onClick={() => onUpdateHeroSlot({ awakened: !slot.awakened })}
                    className={`mt-0.5 inline-flex items-center gap-1 text-left text-xs font-semibold ${
                      slot.awakened
                        ? 'text-[#FCD34D]'
                        : 'text-[#9FB0C7] hover:text-[#F1F5F9]'
                    }`}
                  >
                    <Sparkles size={12} strokeWidth={1.5} aria-hidden="true" />
                    <span>{slot.awakened ? 'Пробуджений' : 'Звичайний'}</span>
                  </button>
                ) : (
                  <span
                    title="Divine та Secret герої вже в максимальній формі від природи (кап Lv.80)"
                    className="mt-0.5 text-[11px] font-medium text-[#6EE7B7]"
                  >
                    Макс форма (Lv.80)
                  </span>
                )}
              </div>
            </div>

            {slot.awakened && heroDef.awakenedName && (
              <div className="mt-2 text-xs text-[#9FB0C7]">
                Форма пробудження:{' '}
                <span className="font-semibold text-[#F1F5F9]">
                  {heroDef.awakenedName}
                </span>
              </div>
            )}

            {/* 2 Gear Slots */}
            <div className="mt-3.5 flex flex-col gap-2.5">
              {([0, 1] as const).map((gIdx) => {
                const eq = slot.gear[gIdx];
                const gDef = eq ? catalog.gear.find((g) => g.id === eq.gearId) : null;
                const resolved = eq && gDef ? resolveGearStats(gDef, eq) : null;
                const statPills = resolved
                  ? summarizeStatBlockUa(resolved).slice(0, 4)
                  : [];
                const isOverrideOpen = openOverrideIdx === gIdx;

                return (
                  <div
                    key={gIdx}
                    className="rounded-xl border border-[#263554] bg-[#0B101B] p-3"
                  >
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenSlotPicker({
                            kind: 'gear',
                            heroIndex: slotIndex,
                            gearIndex: gIdx,
                          })
                        }
                        title={gDef ? `${gDef.name} — натисніть, щоб порівняти варіанти` : undefined}
                        className="flex min-h-9 w-full items-start gap-2 text-left"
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
                            <span className="font-mono-num mt-0.5 shrink-0 rounded border border-[#263554] bg-[#131B2E] px-1.5 py-0.5 text-[10px] text-[#9FB0C7]">
                              {gDef.tier} · {gDef.role}
                            </span>
                          </>
                        ) : (
                          <span className="text-xs text-[#9FB0C7] hover:text-[#F1F5F9]">
                            + Вибрати спорядження (Слот {gIdx + 1})
                          </span>
                        )}
                      </button>

                      {eq && gDef && (
                        <div className="flex flex-wrap items-center gap-2 pl-4 text-[11px] text-[#9FB0C7]">
                          <label className="inline-flex items-center gap-1">
                            <span>Рол</span>
                            <select
                              aria-label={`Ранг ролу ${gDef.name}`}
                              value={eq.rollGrade}
                              onChange={(e) =>
                                onUpdateGear(gIdx, {
                                  ...eq,
                                  rollGrade: e.target.value as RollGrade,
                                })
                              }
                              className="font-mono-num min-h-8 rounded-lg border border-[#263554] bg-[#131B2E] px-1.5 text-xs text-[#F1F5F9]"
                            >
                              {GRADES.map((gr) => (
                                <option key={gr} value={gr}>
                                  {gr}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="inline-flex items-center gap-1">
                            <span>Заточка</span>
                            <select
                              aria-label={`Заточка ${gDef.name}`}
                              value={eq.upgradeLevel}
                              onChange={(e) =>
                                onUpdateGear(gIdx, {
                                  ...eq,
                                  upgradeLevel: Number(e.target.value),
                                })
                              }
                              className="font-mono-num min-h-8 rounded-lg border border-[#263554] bg-[#131B2E] px-1.5 text-xs text-[#F1F5F9]"
                            >
                              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((lvl) => (
                                <option key={lvl} value={lvl}>
                                  +{lvl}
                                </option>
                              ))}
                            </select>
                          </label>

                          <button
                            type="button"
                            title="Точні цифри зі статів предмета"
                            aria-label={`Налаштувати точні стати предмета ${gIdx + 1}`}
                            onClick={() =>
                              setOpenOverrideIdx(isOverrideOpen ? null : gIdx)
                            }
                            className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-lg border border-[#263554] bg-[#131B2E] text-[#9FB0C7] hover:text-[#F1F5F9]"
                          >
                            <SlidersHorizontal size={13} strokeWidth={1.5} />
                          </button>
                        </div>
                      )}
                    </div>

                    {statPills.length > 0 && (
                      <div className="font-mono-num mt-2 flex flex-wrap gap-1.5 pl-4 text-[11px] text-[#9FB0C7]">
                        {statPills.map((p) => (
                          <span
                            key={p}
                            className="rounded border border-[#263554] bg-[#131B2E] px-1.5 py-0.5"
                          >
                            {p}
                          </span>
                        ))}
                      </div>
                    )}

                    {isOverrideOpen && eq && (
                      <div className="mt-2.5 border-t border-[#263554] pt-2.5">
                        <div className="mb-1.5 flex items-center justify-between text-[11px] text-[#9FB0C7]">
                          <span>Точні цифри з вашого дропу</span>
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
                              Скинути
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                          {OVERRIDE_FIELDS.map(({ key, label }) => {
                            const val = eq.customOverrides?.[key];
                            return (
                              <label
                                key={key}
                                className="flex flex-col rounded border border-[#263554] bg-[#131B2E] px-2 py-1"
                              >
                                <span className="truncate text-[10px] text-[#9FB0C7]">
                                  {label}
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
                                  className="font-mono-num w-full bg-transparent text-xs text-[#F1F5F9] placeholder:text-[#9FB0C7]/50 focus:outline-none"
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

              {/* Crest Slot */}
              <button
                type="button"
                onClick={() =>
                  onOpenSlotPicker({ kind: 'crest', heroIndex: slotIndex })
                }
                className="flex min-h-11 items-center justify-between rounded-xl border border-[#263554] bg-[#0B101B] px-3 py-2 text-left transition-colors hover:border-[#F59E0B]/50"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="text-xs text-[#9FB0C7]">Крест:</span>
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
                    <span className="text-xs text-[#9FB0C7]">+ Вибрати Крест</span>
                  )}
                </div>
                <span className="text-xs text-[#FCD34D]">Порівняти</span>
              </button>

              {advice.length > 0 ? (
                <div className="rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/5 p-3">
                  <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-[#FCD34D]">
                    <Lightbulb size={12} strokeWidth={1.75} aria-hidden="true" />
                    <span>Поради для цього героя</span>
                  </div>
                  <ul className="flex flex-col gap-2">
                    {advice.map((line) => (
                      <li
                        key={line.id}
                        className="flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <span className="min-w-0 flex-1 leading-snug break-words text-[#F1F5F9]">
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
                                  : 'bg-[#1A2540] text-[#9FB0C7]'
                              }`}
                            >
                              {line.apply.ownedCopies > 0 ? 'у вас є' : 'немає в Боксі'}
                            </span>
                          )}
                          {line.apply && (
                            <button
                              type="button"
                              aria-label={`Порада: взяти ${line.apply.labelUa}`}
                              onClick={() => onApplyAdvice(line.apply!.target, line.apply!.entityId)}
                              className="min-h-8 rounded-lg bg-[#F59E0B] px-2.5 text-[11px] font-bold text-[#0B101B] hover:bg-[#FBBF24]"
                            >
                              Застосувати
                            </button>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="rounded-xl border border-[#34D399]/25 bg-[#34D399]/5 px-3 py-2 text-xs font-medium text-[#6EE7B7]">
                  ✓ Екіпіровка та крест цього героя вже оптимальні під поточний режим
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Final Hero Stats Footer */}
      {heroDef && (
        <div className="font-mono-num mt-4 grid grid-cols-4 gap-2 border-t border-[#263554] pt-3 text-[11px] text-[#9FB0C7]">
          <div>
            <span className="block text-[10px]">ATK</span>
            <span className="font-semibold text-[#F1F5F9]">
              {formatCompactNumber(breakdown.finalAtk)}
            </span>
          </div>
          <div>
            <span className="block text-[10px]">HP / Броня</span>
            <span className="font-semibold text-[#F1F5F9]">
              {formatCompactNumber(breakdown.finalHp)} · {Math.round(breakdown.finalDefPct)}%
            </span>
          </div>
          <div>
            <span className="block text-[10px]">Крит</span>
            <span className="font-semibold text-[#F1F5F9]">
              {Math.round(breakdown.finalCritChancePct)}% / +
              {Math.round(breakdown.finalCritDmgPct)}%
            </span>
          </div>
          <div>
            <span className="block text-[10px]">Швидкість</span>
            <span className="font-semibold text-[#F1F5F9]">
              {breakdown.finalAtkSpeed.toFixed(2)}/с
            </span>
          </div>
        </div>
      )}
    </article>
  );
}
