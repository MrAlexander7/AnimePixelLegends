import { useEffect, useState } from 'react';
import { Shield, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { HeroCombatBreakdown } from '../engine/combatEngine';
import { resolveGearStats } from '../engine/statCalculator';
import type {
  EquippedGear,
  EquippedHeroSlot,
  GameCatalog,
  RollGrade,
  SlotTarget,
  StatBlock,
} from '../types/game';
import {
  ELEMENT_LABEL_UA,
  formatCompactNumber,
  RARITY_DOT_COLOR,
  RARITY_TEXT_COLOR,
  ROLE_LABEL_UA,
  summarizeStatBlockUa,
} from './uiHelpers';

interface HeroSlotCardProps {
  slotIndex: number;
  slot: EquippedHeroSlot;
  breakdown: HeroCombatBreakdown;
  isFrontline: boolean;
  teamTotalDps: number;
  catalog: GameCatalog;
  onUpdateHeroSlot: (patch: Partial<EquippedHeroSlot>) => void;
  onUpdateGear: (gearIndex: 0 | 1, nextGear: EquippedGear | null) => void;
  onOpenSlotPicker: (target: SlotTarget) => void;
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
  isFrontline,
  teamTotalDps,
  catalog,
  onUpdateHeroSlot,
  onUpdateGear,
  onOpenSlotPicker,
}: HeroSlotCardProps) {
  const [openOverrideIdx, setOpenOverrideIdx] = useState<0 | 1 | null>(null);
  const [levelDraft, setLevelDraft] = useState(String(slot.level));

  useEffect(() => {
    setLevelDraft(String(slot.level));
  }, [slot.level]);

  const heroDef = slot.heroId ? catalog.heroes.find((h) => h.id === slot.heroId) : null;
  const maxHeroLevel = heroDef?.canAwaken && slot.awakened ? 80 : 60;
  const crestDef = slot.crestId ? catalog.crests.find((c) => c.id === slot.crestId) : null;
  const dpsSharePct = teamTotalDps > 0 ? (breakdown.sustainedDps / teamTotalDps) * 100 : 0;

  return (
    <article className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#17191d] p-5">
      <div>
        {/* Slot Header & Hero Selector */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-[#9ca3af]">
            <span className="font-mono-num text-[#6b7280]">Слот {slotIndex + 1}</span>
            {isFrontline && (
              <span className="inline-flex items-center gap-1 rounded bg-[#232730] px-2 py-0.5 text-[11px] font-medium text-[#eceef2]">
                <Shield size={12} strokeWidth={1.5} />
                Фронтлайн
              </span>
            )}
            {heroDef && (
              <>
                <span>·</span>
                <span>{ROLE_LABEL_UA[heroDef.role]}</span>
                <span>·</span>
                <span>{ELEMENT_LABEL_UA[heroDef.element]}</span>
              </>
            )}
          </div>
          {heroDef && (
            <span className="font-mono-num text-xs text-[#9ca3af]">
              {formatCompactNumber(breakdown.sustainedDps)}/с ({dpsSharePct.toFixed(0)}%)
            </span>
          )}
        </div>

        <div className="mt-2.5 flex items-center gap-2">
          {heroDef && (
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${RARITY_DOT_COLOR[heroDef.rarity]}`} />
          )}
          <select
            aria-label={`Герой слота ${slotIndex + 1}`}
            value={slot.heroId ?? ''}
            onChange={(e) =>
              onUpdateHeroSlot({ heroId: e.target.value ? e.target.value : null })
            }
            className="h-9 w-full rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-sm font-medium text-[#eceef2] focus:border-[#d4a44a] focus:outline-none"
          >
            <option value="">— Вибрати героя —</option>
            {catalog.heroes.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
                {h.awakenedName ? ` → ${h.awakenedName}` : ''} [{h.rarity} · {h.role} · {h.element}]
              </option>
            ))}
          </select>
        </div>

        {heroDef && (
          <>
            {/* Level, Awakening, Limit Break Row */}
            <div className="mt-3 grid grid-cols-3 gap-2">
              <label className="flex flex-col gap-1 rounded-lg border border-white/[0.06] bg-[#121418] px-2.5 py-1.5">
                <span className="text-[11px] text-[#6b7280]">
                  Рівень (макс {maxHeroLevel})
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
                    if (raw !== '' && Number.isFinite(num) && num >= 1 && num <= maxHeroLevel) {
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
                  className="font-mono-num w-full bg-transparent text-xs font-medium text-[#eceef2] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1 rounded-lg border border-white/[0.06] bg-[#121418] px-2.5 py-1.5">
                <span className="text-[11px] text-[#6b7280]">Limit Break</span>
                <select
                  value={slot.limitBreak}
                  onChange={(e) => onUpdateHeroSlot({ limitBreak: Number(e.target.value) })}
                  className="font-mono-num w-full bg-transparent text-xs font-medium text-[#eceef2] focus:outline-none"
                >
                  {[0, 1, 2, 3, 4, 5].map((lb) => (
                    <option key={lb} value={lb} className="bg-[#111214]">
                      LB +{lb} (+{lb * 10}%)
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex flex-col justify-center rounded-lg border border-white/[0.06] bg-[#121418] px-2.5 py-1.5">
                <span className="text-[11px] text-[#6b7280]">Awakening</span>
                {heroDef.canAwaken ? (
                  <button
                    type="button"
                    onClick={() => onUpdateHeroSlot({ awakened: !slot.awakened })}
                    className={`mt-0.5 inline-flex items-center gap-1 text-left text-xs font-medium ${
                      slot.awakened ? 'text-[#d4a44a]' : 'text-[#9ca3af] hover:text-[#eceef2]'
                    }`}
                  >
                    <Sparkles size={12} strokeWidth={1.5} />
                    <span>{slot.awakened ? 'Пробуджений' : 'Звичайний'}</span>
                  </button>
                ) : (
                  <span
                    title="За правилами гри Divine та Secret герої не мають форми пробудження"
                    className="mt-0.5 text-[11px] text-[#6b7280]"
                  >
                    Макс від природи
                  </span>
                )}
              </div>
            </div>

            {slot.awakened && heroDef.awakenedName && (
              <div className="mt-2 text-xs text-[#9ca3af]">
                Форма пробудження:{' '}
                <span className="font-medium text-[#eceef2]">{heroDef.awakenedName}</span>
              </div>
            )}

            {/* 2 Gear Slots */}
            <div className="mt-4 flex flex-col gap-2.5">
              {([0, 1] as const).map((gIdx) => {
                const eq = slot.gear[gIdx];
                const gDef = eq ? catalog.gear.find((g) => g.id === eq.gearId) : null;
                const resolved = eq && gDef ? resolveGearStats(gDef, eq) : null;
                const statPills = resolved ? summarizeStatBlockUa(resolved).slice(0, 4) : [];
                const isOverrideOpen = openOverrideIdx === gIdx;

                return (
                  <div
                    key={gIdx}
                    className="rounded-lg border border-white/[0.07] bg-[#121418] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenSlotPicker({ kind: 'gear', heroIndex: slotIndex, gearIndex: gIdx })
                        }
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        {gDef ? (
                          <>
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${RARITY_DOT_COLOR[gDef.rarity]}`}
                            />
                            <span
                              className={`truncate text-xs font-medium ${RARITY_TEXT_COLOR[gDef.rarity]} hover:underline`}
                            >
                              {gDef.name}
                            </span>
                            <span className="font-mono-num shrink-0 rounded border border-white/[0.08] bg-[#17191d] px-1.5 py-0.5 text-[11px] text-[#eceef2]">
                              {eq!.rollGrade} · +{eq!.upgradeLevel}
                            </span>
                          </>
                        ) : (
                          <span className="text-xs text-[#9ca3af] hover:text-[#eceef2]">
                            + Вибрати спорядження (Слот {gIdx + 1})
                          </span>
                        )}
                      </button>

                      {eq && gDef && (
                        <div className="flex items-center gap-1">
                          <select
                            aria-label={`Ранг ролу ${gDef.name}`}
                            value={eq.rollGrade}
                            onChange={(e) =>
                              onUpdateGear(gIdx, {
                                ...eq,
                                rollGrade: e.target.value as RollGrade,
                              })
                            }
                            className="font-mono-num h-7 rounded border border-white/[0.08] bg-[#17191d] px-1.5 text-xs text-[#eceef2] focus:border-[#d4a44a] focus:outline-none"
                          >
                            {GRADES.map((gr) => (
                              <option key={gr} value={gr}>
                                {gr}
                              </option>
                            ))}
                          </select>

                          <select
                            aria-label={`Заточка ${gDef.name}`}
                            value={eq.upgradeLevel}
                            onChange={(e) =>
                              onUpdateGear(gIdx, {
                                ...eq,
                                upgradeLevel: Number(e.target.value),
                              })
                            }
                            className="font-mono-num h-7 rounded border border-white/[0.08] bg-[#17191d] px-1.5 text-xs text-[#eceef2] focus:border-[#d4a44a] focus:outline-none"
                          >
                            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((lvl) => (
                              <option key={lvl} value={lvl}>
                                +{lvl}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            title="Точні цифри зі статів предмета"
                            onClick={() => setOpenOverrideIdx(isOverrideOpen ? null : gIdx)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-white/[0.08] bg-[#17191d] text-[#9ca3af] hover:text-[#eceef2]"
                          >
                            <SlidersHorizontal size={13} strokeWidth={1.5} />
                          </button>
                        </div>
                      )}
                    </div>

                    {statPills.length > 0 && (
                      <div className="font-mono-num mt-1.5 flex flex-wrap gap-x-2.5 gap-y-1 text-[11px] text-[#9ca3af]">
                        {statPills.map((p) => (
                          <span key={p}>{p}</span>
                        ))}
                      </div>
                    )}

                    {isOverrideOpen && eq && (
                      <div className="mt-2.5 border-t border-white/[0.06] pt-2.5">
                        <div className="mb-1.5 flex items-center justify-between text-[11px] text-[#9ca3af]">
                          <span>Точні цифри з твого дропу (необов’язково)</span>
                          {eq.customOverrides && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateGear(gIdx, { ...eq, customOverrides: undefined })
                              }
                              className="text-[#d4a44a] hover:underline"
                            >
                              Скинути до пресету
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                          {OVERRIDE_FIELDS.map(({ key, label }) => {
                            const val = eq.customOverrides?.[key];
                            return (
                              <label
                                key={key}
                                className="flex flex-col rounded border border-white/[0.06] bg-[#17191d] px-2 py-1"
                              >
                                <span className="truncate text-[10px] text-[#6b7280]">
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
                                    const nextOverrides = { ...(eq.customOverrides ?? {}) };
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
                                  className="font-mono-num w-full bg-transparent text-xs text-[#eceef2] placeholder:text-[#4b5563] focus:outline-none"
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
                onClick={() => onOpenSlotPicker({ kind: 'crest', heroIndex: slotIndex })}
                className="flex items-center justify-between rounded-lg border border-white/[0.07] bg-[#121418] px-3 py-2.5 text-left transition-colors hover:border-white/[0.16]"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="text-[11px] text-[#6b7280]">Крест:</span>
                  {crestDef ? (
                    <>
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${RARITY_DOT_COLOR[crestDef.rarity]}`}
                      />
                      <span
                        className={`truncate text-xs font-medium ${RARITY_TEXT_COLOR[crestDef.rarity]}`}
                      >
                        {crestDef.name}
                      </span>
                    </>
                  ) : (
                    <span className="text-xs text-[#9ca3af]">+ Вибрати Крест</span>
                  )}
                </div>
                <span className="text-[11px] text-[#6b7280]">Порівняти</span>
              </button>
            </div>
          </>
        )}
      </div>

      {/* Compact Final Stat Footer */}
      {heroDef && (
        <div className="font-mono-num mt-4 grid grid-cols-4 gap-2 border-t border-white/[0.06] pt-3 text-[11px] text-[#9ca3af]">
          <div>
            <span className="block text-[10px] text-[#6b7280]">ATK</span>
            <span className="text-[#eceef2]">{formatCompactNumber(breakdown.finalAtk)}</span>
          </div>
          <div>
            <span className="block text-[10px] text-[#6b7280]">HP / Броня</span>
            <span className="text-[#eceef2]">
              {formatCompactNumber(breakdown.finalHp)} · {Math.round(breakdown.finalDefPct)}%
            </span>
          </div>
          <div>
            <span className="block text-[10px] text-[#6b7280]">Крит</span>
            <span className="text-[#eceef2]">
              {Math.round(breakdown.finalCritChancePct)}% / +{Math.round(breakdown.finalCritDmgPct)}%
            </span>
          </div>
          <div>
            <span className="block text-[10px] text-[#6b7280]">Швидкість</span>
            <span className="text-[#eceef2]">{breakdown.finalAtkSpeed.toFixed(2)}/с</span>
          </div>
        </div>
      )}
    </article>
  );
}
