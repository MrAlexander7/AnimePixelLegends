import { useMemo, useState } from 'react';
import { X, Search, MapPin, Trash2 } from 'lucide-react';
import { rankCandidatesForSlot } from '../engine/advisorEngine';
import type {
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
  onEquip,
  onClose,
}: SlotRankerModalProps) {
  const initialGear =
    target.kind === 'gear' ? squad.heroes[target.heroIndex]?.gear[target.gearIndex] : null;

  const [query, setQuery] = useState('');
  const [farmableOnly, setFarmableOnly] = useState(false);
  const [previewGrade, setPreviewGrade] = useState<RollGrade>(initialGear?.rollGrade ?? 'A');
  const [previewLevel, setPreviewLevel] = useState<number>(initialGear?.upgradeLevel ?? 6);
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'DPS' | 'Tank' | 'Support'>('ALL');
  const [sortBy, setSortBy] = useState<'practical' | 'dps' | 'ehp'>('practical');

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
      rankCandidatesForSlot(squad, boss, catalog, target, {
        rollGrade: previewGrade,
        upgradeLevel: previewLevel,
        includeTradingOnly: !farmableOnly,
      }),
    [boss, catalog, farmableOnly, previewGrade, previewLevel, squad, target],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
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
  }, [query, ranked, roleFilter, sortBy]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Підбір у слот: ${slotLabelUa}`}
        className="flex max-h-[88vh] w-full max-w-4xl flex-col rounded-2xl border border-white/[0.1] bg-[#17191d] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-[#eceef2]">
              Підбір у слот: {slotLabelUa}
            </h2>
            <p className="mt-0.5 text-xs text-[#9ca3af]">
              Відсортовано за реальним приростом командного урону проти «{boss.nameUa}»
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onEquip(target, null);
                onClose();
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#121418] px-3 text-xs text-[#9ca3af] hover:text-[#e06c6c]"
            >
              <Trash2 size={13} strokeWidth={1.5} />
              <span>Зняти</span>
            </button>
            <button
              type="button"
              aria-label="Закрити вікно підбору"
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#121418] text-[#9ca3af] hover:text-[#eceef2]"
            >
              <X size={16} strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* Filter & Roll Preview Toolbar */}
        <div className="flex flex-wrap items-center gap-3 border-b border-white/[0.08] bg-[#131519] px-6 py-3">
          <div className="relative min-w-[200px] flex-1">
            <Search
              size={15}
              strokeWidth={1.5}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#6b7280]"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Пошук за назвою або місцем дропу"
              className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#17191d] pr-3 pl-9 text-xs text-[#eceef2] placeholder:text-[#6b7280] focus:border-[#d4a44a] focus:outline-none"
            />
          </div>

          {(target.kind === 'gear' || target.kind === 'pet') && (
            <div className="flex items-center rounded-lg border border-white/[0.08] bg-[#17191d] p-0.5 text-xs">
              {(['ALL', 'DPS', 'Tank', 'Support'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={`h-7 rounded-md px-2.5 transition-colors ${
                    roleFilter === r
                      ? 'bg-[#252932] text-[#eceef2]'
                      : 'text-[#9ca3af] hover:text-[#eceef2]'
                  }`}
                >
                  {r === 'ALL' ? 'Усі ролі' : r}
                </button>
              ))}
            </div>
          )}

          {target.kind === 'gear' && (
            <div className="flex items-center gap-1.5 text-xs text-[#9ca3af]">
              <span>Порівняти на:</span>
              <select
                value={previewGrade}
                onChange={(e) => setPreviewGrade(e.target.value as RollGrade)}
                className="font-mono-num h-8 rounded-lg border border-white/[0.08] bg-[#17191d] px-2 text-xs text-[#eceef2]"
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
                className="font-mono-num h-8 rounded-lg border border-white/[0.08] bg-[#17191d] px-2 text-xs text-[#eceef2]"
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
            className="h-8 rounded-lg border border-white/[0.08] bg-[#17191d] px-2.5 text-xs text-[#eceef2]"
          >
            <option value="practical">Сортувати: Реальний урон</option>
            <option value="dps">Сортувати: Чистий DPS</option>
            <option value="ehp">Сортувати: Живучість EHP</option>
          </select>

          {target.kind !== 'crest' && (
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#9ca3af]">
              <input
                type="checkbox"
                checked={farmableOnly}
                onChange={(e) => setFarmableOnly(e.target.checked)}
                className="accent-[#d4a44a]"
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

              return (
                <div
                  key={cand.entityId}
                  className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                    cand.isCurrent
                      ? 'border-[#d4a44a]/45 bg-[#1d2026]'
                      : 'border-white/[0.07] bg-[#121418] hover:border-white/[0.15]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num text-xs text-[#6b7280]">#{idx + 1}</span>
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          RARITY_DOT_COLOR[rarity] ?? 'bg-[#9ca3af]'
                        }`}
                      />
                      <span
                        className={`text-sm font-medium ${
                          RARITY_TEXT_COLOR[rarity] ?? 'text-[#eceef2]'
                        }`}
                      >
                        {cand.name}
                      </span>
                      <span className="rounded bg-[#1d2026] px-1.5 py-0.5 text-[11px] text-[#9ca3af]">
                        {cand.rarity}
                      </span>
                      {cand.role && (
                        <span className="rounded bg-[#1d2026] px-1.5 py-0.5 text-[11px] text-[#9ca3af]">
                          {cand.role}
                        </span>
                      )}
                      {cand.isCurrent && (
                        <span className="rounded bg-[#d4a44a]/15 px-2 py-0.5 text-[11px] font-medium text-[#ebd08c]">
                          Одягнено зараз
                        </span>
                      )}
                    </div>

                    <ul className="mt-1.5 flex flex-col gap-0.5 text-xs text-[#eceef2]/90">
                      {cand.reasonsUa.map((reason) => (
                        <li key={reason} className="text-[#9ca3af]">
                          · {reason}
                        </li>
                      ))}
                    </ul>

                    <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#6b7280]">
                      <MapPin size={12} strokeWidth={1.5} className="shrink-0" />
                      <span>Де вибити: {cand.dropSourceUa}</span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end sm:justify-center">
                    <div className="text-left sm:text-right">
                      <div
                        className={`font-mono-num text-sm font-semibold ${
                          isPositive
                            ? 'text-[#5ec28b]'
                            : isNegative
                              ? 'text-[#e06c6c]'
                              : 'text-[#9ca3af]'
                        }`}
                      >
                        {formatSignedPct(cand.practicalDamageDeltaPct)} урону
                      </div>
                      <div className="font-mono-num text-[11px] text-[#9ca3af]">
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
                      className={`h-8 rounded-lg px-3.5 text-xs font-medium transition-colors ${
                        cand.isCurrent
                          ? 'border border-white/[0.12] bg-[#17191d] text-[#eceef2] hover:bg-[#232730]'
                          : 'bg-[#eceef2] text-[#111214] hover:bg-white'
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
