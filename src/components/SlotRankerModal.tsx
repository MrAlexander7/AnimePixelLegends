import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { MapPin, Search, Trash2, X } from 'lucide-react';
import { rankCandidatesForSlot } from '../engine/advisorEngine';
import type {
  AccountBuffs,
  BossDef,
  GameCatalog,
  Rarity,
  RollGrade,
  SlotTarget,
  SquadLoadout,
} from '../types/game';
import {
  formatSignedPct,
  RARITY_DOT_COLOR,
  RARITY_TEXT_COLOR,
} from './uiHelpers';

interface SlotRankerModalProps {
  target: SlotTarget;
  squad: SquadLoadout;
  boss: BossDef;
  catalog: GameCatalog;
  accountBuffs?: AccountBuffs;
  onEquip: (
    target: SlotTarget,
    entityId: string | null,
    opts?: { rollGrade?: RollGrade; upgradeLevel?: number },
  ) => void;
  onClose: () => void;
}

const GRADES: RollGrade[] = ['D', 'C', 'B', 'A', 'S', 'X'];

export function SlotRankerModal({
  target,
  squad,
  boss,
  catalog,
  accountBuffs,
  onEquip,
  onClose,
}: SlotRankerModalProps) {
  const initialGear =
    target.kind === 'gear' ? squad.heroes[target.heroIndex]?.gear[target.gearIndex] : null;
  const siblingGearId =
    target.kind === 'gear'
      ? squad.heroes[target.heroIndex]?.gear[target.gearIndex === 0 ? 1 : 0]?.gearId ?? null
      : null;

  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [farmableOnly, setFarmableOnly] = useState(false);
  const [previewGrade, setPreviewGrade] = useState<RollGrade>(initialGear?.rollGrade ?? 'A');
  const [previewLevel, setPreviewLevel] = useState<number>(initialGear?.upgradeLevel ?? 6);
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'DPS' | 'Tank' | 'Support'>('ALL');
  const [sortBy, setSortBy] = useState<'practical' | 'dps' | 'ehp'>('practical');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const slotLabelUa = useMemo(() => {
    if (target.kind === 'gear') {
      const h = catalog.heroes.find((x) => x.id === squad.heroes[target.heroIndex]?.heroId);
      return `Спорядження ${target.gearIndex + 1} (${h?.name ?? `Герой ${target.heroIndex + 1}`})`;
    }
    if (target.kind === 'crest') {
      const h = catalog.heroes.find((x) => x.id === squad.heroes[target.heroIndex]?.heroId);
      return `Крест (${h?.name ?? `Герой ${target.heroIndex + 1}`})`;
    }
    if (target.kind === 'pet') return 'Активний Пет команди';
    return 'Амулет на пета (Pet Charm)';
  }, [catalog.heroes, squad.heroes, target]);

  const ranked = useMemo(
    () =>
      rankCandidatesForSlot(
        squad,
        boss,
        catalog,
        target,
        {
          rollGrade: previewGrade,
          upgradeLevel: previewLevel,
          includeTradingOnly: !farmableOnly,
        },
        accountBuffs,
      ),
    [accountBuffs, boss, catalog, farmableOnly, previewGrade, previewLevel, squad, target],
  );

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const list = ranked.filter((item) => {
      if (roleFilter !== 'ALL' && item.role && item.role !== roleFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.dropSourceUa.toLowerCase().includes(q) ||
        item.reasonsUa.some((r) => r.toLowerCase().includes(q))
      );
    });
    if (sortBy === 'dps') {
      return [...list].sort((a, b) => b.sustainedDpsDeltaPct - a.sustainedDpsDeltaPct);
    }
    if (sortBy === 'ehp') {
      return [...list].sort((a, b) => b.ehpDeltaPct - a.ehpDeltaPct);
    }
    return list;
  }, [deferredQuery, ranked, roleFilter, sortBy]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Підбір у слот: ${slotLabelUa}`}
        className="flex max-h-[88vh] w-full max-w-4xl flex-col rounded-2xl border border-[#263554] bg-[#131B2E] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#263554] px-6 py-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F1F5F9]">
              Підбір у слот: {slotLabelUa}
            </h2>
            <p className="mt-0.5 text-xs text-[#9FB0C7]">
              Відсортовано за реальним приростом командного імпакту проти «{boss.nameUa}»
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onEquip(target, null);
                onClose();
              }}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#263554] bg-[#0B101B] px-3.5 text-xs font-medium text-[#9FB0C7] hover:text-[#FDA4AF]"
            >
              <Trash2 size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>Зняти</span>
            </button>
            <button
              type="button"
              aria-label="Закрити вікно підбору"
              onClick={onClose}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[#263554] bg-[#0B101B] text-[#9FB0C7] hover:text-[#F1F5F9]"
            >
              <X size={17} strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* Filter & Roll Preview Toolbar */}
        <div className="flex flex-wrap items-center gap-3 border-b border-[#263554] bg-[#0B101B] px-6 py-3">
          <div className="relative min-w-[200px] flex-1">
            <Search
              size={15}
              strokeWidth={1.5}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#9FB0C7]"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Пошук за назвою або місцем дропу"
              className="min-h-10 w-full rounded-xl border border-[#263554] bg-[#131B2E] pr-3 pl-9 text-xs text-[#F1F5F9] placeholder:text-[#9FB0C7]"
            />
          </div>

          {(target.kind === 'gear' || target.kind === 'pet') && (
            <div className="flex items-center rounded-xl border border-[#263554] bg-[#131B2E] p-0.5 text-xs">
              {(['ALL', 'DPS', 'Tank', 'Support'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={`min-h-9 rounded-lg px-2.5 font-medium transition-colors ${
                    roleFilter === r
                      ? 'bg-[#F59E0B] text-[#0B101B]'
                      : 'text-[#9FB0C7] hover:text-[#F1F5F9]'
                  }`}
                >
                  {r === 'ALL' ? 'Усі ролі' : r}
                </button>
              ))}
            </div>
          )}

          {target.kind === 'gear' && (
            <div className="flex items-center gap-1.5 text-xs text-[#9FB0C7]">
              <span>Порівняти на:</span>
              <select
                value={previewGrade}
                onChange={(e) => setPreviewGrade(e.target.value as RollGrade)}
                className="font-mono-num min-h-9 rounded-xl border border-[#263554] bg-[#131B2E] px-2 text-xs text-[#F1F5F9]"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    Рол {g}
                  </option>
                ))}
              </select>
              <select
                value={previewLevel}
                onChange={(e) => setPreviewLevel(Number(e.target.value))}
                className="font-mono-num min-h-9 rounded-xl border border-[#263554] bg-[#131B2E] px-2 text-xs text-[#F1F5F9]"
              >
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((lvl) => (
                  <option key={lvl} value={lvl}>
                    +{lvl}
                  </option>
                ))}
              </select>
            </div>
          )}

          <select
            aria-label="Сортування кандидатів"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'practical' | 'dps' | 'ehp')}
            className="min-h-9 rounded-xl border border-[#263554] bg-[#131B2E] px-2.5 text-xs text-[#F1F5F9]"
          >
            <option value="practical">Сортувати: Реальний урон</option>
            <option value="dps">Сортувати: Чистий DPS</option>
            <option value="ehp">Сортувати: Живучість EHP</option>
          </select>

          {target.kind !== 'crest' && (
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#9FB0C7]">
              <input
                type="checkbox"
                checked={farmableOnly}
                onChange={(e) => setFarmableOnly(e.target.checked)}
                className="accent-[#F59E0B]"
              />
              <span>Сховати речі «Тільки Трейд»</span>
            </label>
          )}
        </div>

        {/* Ranked Candidates List */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="flex flex-col gap-2.5">
            {filtered.map((cand, idx) => {
              const rarity = cand.rarity as Rarity;
              const isPositive = cand.practicalDamageDeltaPct > 0.05;
              const isNegative = cand.practicalDamageDeltaPct < -0.05;
              const isSiblingEquipped = siblingGearId === cand.entityId;

              return (
                <div
                  key={cand.entityId}
                  className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                    cand.isCurrent
                      ? 'border-[#F59E0B]/60 bg-[#1A2540]'
                      : 'border-[#263554] bg-[#0B101B] hover:border-[#F59E0B]/40'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num text-xs text-[#9FB0C7]">
                        #{idx + 1}
                      </span>
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          RARITY_DOT_COLOR[rarity] ?? 'bg-[#9FB0C7]'
                        }`}
                      />
                      <span
                        className={`text-sm font-semibold ${
                          RARITY_TEXT_COLOR[rarity] ?? 'text-[#F1F5F9]'
                        }`}
                      >
                        {cand.name}
                      </span>
                      <span className="rounded bg-[#131B2E] px-1.5 py-0.5 text-[11px] text-[#9FB0C7]">
                        {cand.rarity}
                      </span>
                      {cand.role && (
                        <span className="rounded bg-[#131B2E] px-1.5 py-0.5 text-[11px] text-[#9FB0C7]">
                          {cand.role}
                        </span>
                      )}
                      {cand.isCurrent && (
                        <span className="rounded bg-[#F59E0B]/20 px-2 py-0.5 text-[11px] font-semibold text-[#FCD34D]">
                          Одягнено зараз
                        </span>
                      )}
                      {isSiblingEquipped && !cand.isCurrent && (
                        <span className="rounded bg-[#38BDF8]/15 px-2 py-0.5 text-[11px] text-[#7DD3FC]">
                          В іншому слоті цього героя (поміняє місцями)
                        </span>
                      )}
                    </div>

                    <ul className="mt-1.5 flex flex-col gap-0.5 text-xs text-[#9FB0C7]">
                      {cand.reasonsUa.map((reason) => (
                        <li key={reason}>· {reason}</li>
                      ))}
                    </ul>

                    <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#9FB0C7]">
                      <MapPin
                        size={12}
                        strokeWidth={1.5}
                        aria-hidden="true"
                        className="shrink-0 text-[#F59E0B]"
                      />
                      <span>Де вибити: {cand.dropSourceUa}</span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end sm:justify-center">
                    <div className="text-left sm:text-right">
                      <div
                        className={`font-mono-num text-sm font-semibold ${
                          isPositive
                            ? 'text-[#34D399]'
                            : isNegative
                              ? 'text-[#FDA4AF]'
                              : 'text-[#9FB0C7]'
                        }`}
                      >
                        {formatSignedPct(cand.practicalDamageDeltaPct)} урону
                      </div>
                      <div className="font-mono-num text-[11px] text-[#9FB0C7]">
                        DPS {formatSignedPct(cand.sustainedDpsDeltaPct)} · EHP{' '}
                        {formatSignedPct(cand.ehpDeltaPct)}
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-label={`Одягнути ${cand.name}`}
                      onClick={() => {
                        onEquip(target, cand.entityId, {
                          rollGrade: previewGrade,
                          upgradeLevel: previewLevel,
                        });
                        onClose();
                      }}
                      className={`min-h-10 rounded-xl px-4 text-xs font-bold transition-colors ${
                        cand.isCurrent
                          ? 'border border-[#263554] bg-[#131B2E] text-[#F1F5F9] hover:bg-[#1A2540]'
                          : 'bg-[#F59E0B] text-[#0B101B] hover:bg-[#FBBF24]'
                      }`}
                    >
                      {cand.isCurrent ? 'Оновити рол' : 'Одягнути'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
