import { useDeferredValue, useMemo, useState } from 'react';
import { Link2, MapPin, Plus, RotateCcw, Search, Sparkles } from 'lucide-react';
import { resolveGearStats } from '../engine/statCalculator';
import type {
  AcquisitionCategory,
  GameCatalog,
  Rarity,
  Role,
  RollGrade,
  SlotTarget,
  SquadLoadout,
} from '../types/game';
import {
  ACQUISITION_LABEL_UA,
  ELEMENT_BADGE_STYLE,
  ELEMENT_LABEL_UA,
  RARITY_DOT_COLOR,
  RARITY_TEXT_COLOR,
  ROLE_LABEL_UA,
  summarizeStatBlockUa,
} from './uiHelpers';

type CodexCategory = 'gear' | 'heroes' | 'teamUps' | 'crests' | 'pets' | 'petAmulets';

interface WikiCodexViewProps {
  catalog: GameCatalog;
  squad: SquadLoadout;
  onQuickEquipToSquad: (
    target: SlotTarget,
    entityId: string,
    opts?: { rollGrade?: RollGrade; upgradeLevel?: number },
  ) => void;
  onQuickPutHeroInSlot: (heroIndex: number, heroId: string) => void;
  onOpenAddCustomModal: () => void;
}

const GRADES: RollGrade[] = ['D', 'C', 'B', 'A', 'S', 'X'];

export function WikiCodexView({
  catalog,
  squad,
  onQuickEquipToSquad,
  onQuickPutHeroInSlot,
  onOpenAddCustomModal,
}: WikiCodexViewProps) {
  const [category, setCategory] = useState<CodexCategory>('gear');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [roleFilter, setRoleFilter] = useState<'ALL' | Role>('ALL');
  const [rarityFilter, setRarityFilter] = useState<'ALL' | Rarity>('ALL');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | AcquisitionCategory>('ALL');
  const [previewGrade, setPreviewGrade] = useState<RollGrade>('S');
  const [previewLevel, setPreviewLevel] = useState<number>(10);
  const [targetHeroIdx, setTargetHeroIdx] = useState<number>(1);
  const [targetGearIdx, setTargetGearIdx] = useState<0 | 1>(0);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const teamUps = catalog.teamUps ?? [];

  const showFeedback = (msg: string) => {
    setFeedbackBanner(msg);
    window.setTimeout(() => setFeedbackBanner(null), 2600);
  };

  const resetFilters = () => {
    setQuery('');
    setRoleFilter('ALL');
    setRarityFilter('ALL');
    setSourceFilter('ALL');
  };

  const q = deferredQuery.trim().toLowerCase();

  const filteredGear = useMemo(
    () =>
      catalog.gear.filter((g) => {
        if (roleFilter !== 'ALL' && g.role !== roleFilter) return false;
        if (rarityFilter !== 'ALL' && g.rarity !== rarityFilter) return false;
        if (sourceFilter !== 'ALL' && g.acquisitionCategory !== sourceFilter) return false;
        if (!q) return true;
        return (
          g.name.toLowerCase().includes(q) ||
          g.dropSourceUa.toLowerCase().includes(q) ||
          g.passiveUa.toLowerCase().includes(q) ||
          g.bestForUa.toLowerCase().includes(q) ||
          g.tagsUa.some((t) => t.toLowerCase().includes(q))
        );
      }),
    [catalog.gear, q, rarityFilter, roleFilter, sourceFilter],
  );

  const filteredHeroes = useMemo(
    () =>
      catalog.heroes.filter((h) => {
        if (roleFilter !== 'ALL' && h.role !== roleFilter) return false;
        if (rarityFilter !== 'ALL' && h.rarity !== rarityFilter) return false;
        if (!q) return true;
        return (
          h.name.toLowerCase().includes(q) ||
          (h.awakenedName?.toLowerCase().includes(q) ?? false) ||
          (h.legacyAlias?.toLowerCase().includes(q) ?? false) ||
          h.summaryUa.toLowerCase().includes(q) ||
          h.dropSourceUa.toLowerCase().includes(q) ||
          h.tagsUa.some((t) => t.toLowerCase().includes(q))
        );
      }),
    [catalog.heroes, q, rarityFilter, roleFilter],
  );

  const filteredTeamUps = useMemo(
    () =>
      teamUps.filter((t) => {
        if (!q) return true;
        const heroNames = t.heroIds
          .map((id) => catalog.heroes.find((h) => h.id === id)?.name ?? id)
          .join(' ')
          .toLowerCase();
        return (
          t.name.toLowerCase().includes(q) ||
          t.nameUa.toLowerCase().includes(q) ||
          t.summaryUa.toLowerCase().includes(q) ||
          heroNames.includes(q)
        );
      }),
    [catalog.heroes, q, teamUps],
  );

  const filteredCrests = useMemo(
    () =>
      catalog.crests.filter((c) => {
        if (roleFilter !== 'ALL' && !c.recommendedRoles.includes(roleFilter)) return false;
        if (rarityFilter !== 'ALL' && c.rarity !== rarityFilter) return false;
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          (c.aliasName?.toLowerCase().includes(q) ?? false) ||
          c.summaryUa.toLowerCase().includes(q)
        );
      }),
    [catalog.crests, q, rarityFilter, roleFilter],
  );

  const filteredPets = useMemo(
    () =>
      catalog.pets.filter((p) => {
        if (roleFilter !== 'ALL' && p.role !== roleFilter) return false;
        if (rarityFilter !== 'ALL' && p.rarity !== rarityFilter) return false;
        if (sourceFilter !== 'ALL' && p.acquisitionCategory !== sourceFilter) return false;
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.eggSourceUa.toLowerCase().includes(q) ||
          p.summaryUa.toLowerCase().includes(q) ||
          p.tagsUa.some((t) => t.toLowerCase().includes(q))
        );
      }),
    [catalog.pets, q, rarityFilter, roleFilter, sourceFilter],
  );

  const filteredAmulets = useMemo(
    () =>
      catalog.petAmulets.filter((a) => {
        if (roleFilter !== 'ALL' && !a.recommendedRoles.includes(roleFilter)) return false;
        if (rarityFilter !== 'ALL' && a.rarity !== rarityFilter) return false;
        if (sourceFilter !== 'ALL' && a.acquisitionCategory !== sourceFilter) return false;
        if (!q) return true;
        return (
          a.name.toLowerCase().includes(q) ||
          a.dropSourceUa.toLowerCase().includes(q) ||
          a.summaryUa.toLowerCase().includes(q) ||
          a.tagsUa.some((t) => t.toLowerCase().includes(q))
        );
      }),
    [catalog.petAmulets, q, rarityFilter, roleFilter, sourceFilter],
  );

  const activeListLen =
    category === 'gear'
      ? filteredGear.length
      : category === 'heroes'
        ? filteredHeroes.length
        : category === 'teamUps'
          ? filteredTeamUps.length
          : category === 'crests'
            ? filteredCrests.length
            : category === 'pets'
              ? filteredPets.length
              : filteredAmulets.length;

  return (
    <div className="flex flex-col gap-5">
      {/* Top Codex Bar */}
      <section className="rounded-2xl border border-[#263554] bg-[#131B2E] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F1F5F9]">
              Повна база спорядження, усіх 108 героїв, 26 Team-Ups, крестів та петів
            </h2>
            <p className="mt-0.5 text-xs text-[#9FB0C7]">
              Усі предмети та бійці включно з оновленням 25–26.12 (Masks & Reapers / Krampus /
              Reaper Pass) із точними місцями дропу та миттєвою приміркою
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenAddCustomModal}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#263554] bg-[#0B101B] px-4 text-xs font-semibold text-[#F1F5F9] hover:border-[#F59E0B]/60"
          >
            <Plus size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>Додати нову річ (після апдейту)</span>
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="mt-4 flex flex-wrap gap-2 border-b border-[#263554] pb-4">
          {(
            [
              { id: 'gear', label: `Спорядження (${catalog.gear.length})` },
              { id: 'heroes', label: `Герої (${catalog.heroes.length})` },
              { id: 'teamUps', label: `Team-Ups (${teamUps.length})` },
              { id: 'crests', label: `Крести (${catalog.crests.length})` },
              { id: 'pets', label: `Пети (${catalog.pets.length})` },
              { id: 'petAmulets', label: `Амулети петів (${catalog.petAmulets.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setCategory(tab.id);
                setSourceFilter('ALL');
              }}
              className={`min-h-10 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                category === tab.id
                  ? 'bg-[#F59E0B] text-[#0B101B]'
                  : 'border border-[#263554] bg-[#0B101B] text-[#9FB0C7] hover:text-[#F1F5F9]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search & Filters */}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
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
              placeholder="Пошук: назва, бос, рейд, burn, bleed, канекі, крампус, коваль..."
              className="min-h-11 w-full rounded-xl border border-[#263554] bg-[#0B101B] pr-3 pl-9 text-xs text-[#F1F5F9] placeholder:text-[#9FB0C7]"
            />
          </div>

          {category !== 'teamUps' && (
            <>
              <div className="flex items-center rounded-xl border border-[#263554] bg-[#0B101B] p-0.5 text-xs">
                {(['ALL', 'DPS', 'Tank', 'Support'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRoleFilter(r)}
                    className={`min-h-9 rounded-lg px-2.5 font-medium transition-colors ${
                      roleFilter === r
                        ? 'bg-[#1A2540] text-[#F1F5F9]'
                        : 'text-[#9FB0C7] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {r === 'ALL' ? 'Усі ролі' : ROLE_LABEL_UA[r]}
                  </button>
                ))}
              </div>

              <select
                aria-label="Фільтр за рідкістю"
                value={rarityFilter}
                onChange={(e) => setRarityFilter(e.target.value as 'ALL' | Rarity)}
                className="min-h-11 rounded-xl border border-[#263554] bg-[#0B101B] px-3 text-xs text-[#F1F5F9]"
              >
                <option value="ALL">Усі рідкості</option>
                {(
                  [
                    'Divine',
                    'Secret',
                    'Limited',
                    'Mythic',
                    'Legendary',
                    'Epic',
                    'Rare',
                    'Common',
                  ] as const
                ).map((rar) => (
                  <option key={rar} value={rar}>
                    {rar}
                  </option>
                ))}
              </select>
            </>
          )}

          {(category === 'gear' || category === 'pets' || category === 'petAmulets') && (
            <select
              aria-label="Фільтр за джерелом дропу"
              value={sourceFilter}
              onChange={(e) =>
                setSourceFilter(e.target.value as 'ALL' | AcquisitionCategory)
              }
              className="min-h-11 rounded-xl border border-[#263554] bg-[#0B101B] px-3 text-xs text-[#F1F5F9]"
            >
              <option value="ALL">Усі джерела отримання</option>
              <option value="Raid">Постійні Рейди</option>
              <option value="ElementalRush">Elemental Rush</option>
              <option value="WorldBoss">World Boss</option>
              <option value="SecretBoss">Secret Boss</option>
              <option value="Blacksmith">Крафт у Коваля</option>
              <option value="Story">Сюжет (Story)</option>
              <option value="Egg">Яйця (Pet / Beast Egg)</option>
              <option value="Event">Івенти / Сезон Гільдії</option>
              <option value="TradingOnly">Тільки Трейд (Виведені)</option>
            </select>
          )}

          {/* Target Slot Selector for Quick Equip */}
          {(category === 'gear' || category === 'heroes' || category === 'crests') && (
            <div className="flex min-h-11 items-center gap-1.5 rounded-xl border border-[#263554] bg-[#0B101B] px-3 text-xs text-[#9FB0C7]">
              <span>Куди приміряти:</span>
              <select
                value={targetHeroIdx}
                onChange={(e) => setTargetHeroIdx(Number(e.target.value))}
                className="bg-transparent font-semibold text-[#F1F5F9] focus:outline-none"
              >
                {[0, 1, 2, 3].map((idx) => {
                  const h = catalog.heroes.find((x) => x.id === squad.heroes[idx]?.heroId);
                  return (
                    <option key={idx} value={idx} className="bg-[#0B101B]">
                      Слот {idx + 1} ({h?.name ?? 'Порожньо'})
                    </option>
                  );
                })}
              </select>
              {category === 'gear' && (
                <select
                  value={targetGearIdx}
                  onChange={(e) => setTargetGearIdx(Number(e.target.value) as 0 | 1)}
                  className="bg-transparent font-semibold text-[#F1F5F9] focus:outline-none"
                >
                  <option value={0} className="bg-[#0B101B]">
                    Шмотка 1
                  </option>
                  <option value={1} className="bg-[#0B101B]">
                    Шмотка 2
                  </option>
                </select>
              )}
            </div>
          )}

          {category === 'gear' && (
            <div className="flex items-center gap-1.5 text-xs text-[#9FB0C7]">
              <span>Стати на:</span>
              <select
                value={previewGrade}
                onChange={(e) => setPreviewGrade(e.target.value as RollGrade)}
                className="font-mono-num min-h-10 rounded-xl border border-[#263554] bg-[#0B101B] px-2 text-xs text-[#F1F5F9]"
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
                className="font-mono-num min-h-10 rounded-xl border border-[#263554] bg-[#0B101B] px-2 text-xs text-[#F1F5F9]"
              >
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((lvl) => (
                  <option key={lvl} value={lvl}>
                    +{lvl}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {feedbackBanner && (
          <div className="mt-3 rounded-xl border border-[#34D399]/40 bg-[#34D399]/12 px-3.5 py-2 text-xs font-medium text-[#6EE7B7]">
            {feedbackBanner}
          </div>
        )}
      </section>

      {/* Actionable Empty State */}
      {activeListLen === 0 && (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#263554] bg-[#131B2E] p-10 text-center">
          <p className="text-sm font-semibold text-[#F1F5F9]">
            За вашим запитом та обраними фільтрами нічого не знайдено
          </p>
          <p className="text-xs text-[#9FB0C7]">
            Спробуйте змінити рідкість, роль або скинути пошуковий фільтр
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#F59E0B] px-4 text-xs font-bold text-[#0B101B]"
          >
            <RotateCcw size={14} strokeWidth={2} aria-hidden="true" />
            <span>Скинути всі фільтри</span>
          </button>
        </div>
      )}

      {/* GEAR DIRECTORY */}
      {category === 'gear' && filteredGear.length > 0 && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredGear.map((g) => {
            const previewStats = resolveGearStats(g, {
              gearId: g.id,
              rollGrade: previewGrade,
              upgradeLevel: previewLevel,
            });

            return (
              <article
                key={g.id}
                className="flex flex-col justify-between rounded-2xl border border-[#263554] bg-[#131B2E] p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${RARITY_DOT_COLOR[g.rarity]}`}
                      />
                      <h3 className={`text-sm font-semibold ${RARITY_TEXT_COLOR[g.rarity]}`}>
                        {g.name}
                      </h3>
                      <span className="rounded bg-[#1A2540] px-1.5 py-0.5 text-[11px] font-medium text-[#F1F5F9]">
                        Tier {g.tier}
                      </span>
                      <span className="rounded bg-[#0B101B] px-1.5 py-0.5 text-[11px] text-[#9FB0C7]">
                        {g.rarity} · {ROLE_LABEL_UA[g.role]}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-semibold ${
                        g.acquisitionCategory === 'TradingOnly'
                          ? 'bg-[#FB7185]/15 text-[#FDA4AF]'
                          : 'bg-[#1A2540] text-[#F1F5F9]'
                      }`}
                    >
                      {ACQUISITION_LABEL_UA[g.acquisitionCategory]}
                    </span>
                  </div>

                  <div className="mt-3 rounded-xl border border-[#263554] bg-[#0B101B] px-3 py-2 text-xs">
                    <div className="flex items-center gap-1.5 font-medium text-[#F1F5F9]">
                      <MapPin
                        size={13}
                        strokeWidth={1.5}
                        aria-hidden="true"
                        className="text-[#F59E0B]"
                      />
                      <span>Де вибити: {g.dropSourceUa}</span>
                    </div>
                    {g.dropRateNoteUa && (
                      <div className="mt-0.5 pl-5 text-[11px] text-[#9FB0C7]">
                        Шанс / Примітка: {g.dropRateNoteUa}
                      </div>
                    )}
                  </div>

                  <div className="font-mono-num mt-3 flex flex-wrap gap-1.5 text-xs">
                    {summarizeStatBlockUa(previewStats).map((st) => (
                      <span
                        key={st}
                        className="rounded-lg border border-[#263554] bg-[#0B101B] px-2 py-0.5 text-[#F1F5F9]"
                      >
                        {st}
                      </span>
                    ))}
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-[#F1F5F9]">
                    <span className="text-[#9FB0C7]">Пасивка: </span>
                    {g.passiveUa}
                  </p>
                  {g.activeAbility && (
                    <p className="mt-1 text-xs leading-relaxed text-[#9FB0C7]">
                      <span className="font-medium text-[#F1F5F9]">
                        Активка ({g.activeAbility.cooldownSec}с КД):{' '}
                      </span>
                      {g.activeAbility.descriptionUa}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-[#9FB0C7]">
                    <span className="font-medium text-[#F1F5F9]">Кому підходить: </span>
                    {g.bestForUa}
                  </p>
                </div>

                <div className="mt-4 flex justify-end border-t border-[#263554] pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      onQuickEquipToSquad(
                        { kind: 'gear', heroIndex: targetHeroIdx, gearIndex: targetGearIdx },
                        g.id,
                        { rollGrade: previewGrade, upgradeLevel: previewLevel },
                      );
                      showFeedback(
                        `Одягнено «${g.name}» (${previewGrade} +${previewLevel}) у Слот ${targetHeroIdx + 1}`,
                      );
                    }}
                    className="min-h-10 rounded-xl bg-[#F59E0B] px-4 text-xs font-bold text-[#0B101B] hover:bg-[#FBBF24]"
                  >
                    Приміряти у Слот {targetHeroIdx + 1} (Шмотка {targetGearIdx + 1})
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* HEROES DIRECTORY (108 Heroes) */}
      {category === 'heroes' && filteredHeroes.length > 0 && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredHeroes.map((h) => (
            <article
              key={h.id}
              className="flex flex-col justify-between rounded-2xl border border-[#263554] bg-[#131B2E] p-5"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${RARITY_DOT_COLOR[h.rarity]}`}
                    />
                    <h3 className={`text-sm font-semibold ${RARITY_TEXT_COLOR[h.rarity]}`}>
                      {h.name}
                    </h3>
                    {h.legacyAlias && (
                      <span className="text-xs text-[#9FB0C7]">({h.legacyAlias})</span>
                    )}
                    {h.awakenedName && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#F59E0B]/15 px-2 py-0.5 text-[11px] font-semibold text-[#FCD34D]">
                        <Sparkles size={11} strokeWidth={1.5} aria-hidden="true" />
                        {h.awakenedName}
                      </span>
                    )}
                    {h.addedInPatch && (
                      <span className="rounded-lg border border-[#34D399]/40 bg-[#34D399]/12 px-1.5 py-0.5 text-[10px] font-semibold text-[#6EE7B7]">
                        Патч {h.addedInPatch}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span className="rounded bg-[#1A2540] px-2 py-0.5 font-medium text-[#F1F5F9]">
                      Tier {h.tier} · {ROLE_LABEL_UA[h.role]}
                    </span>
                    <span
                      className={`rounded border px-2 py-0.5 font-semibold ${ELEMENT_BADGE_STYLE[h.element]}`}
                    >
                      {ELEMENT_LABEL_UA[h.element]}
                    </span>
                  </div>
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-[#F1F5F9]">
                  {h.summaryUa}
                </p>

                {h.awakenedBonus && (
                  <p className="mt-1.5 text-xs text-[#9FB0C7]">
                    <span className="font-semibold text-[#FCD34D]">
                      Пробудження ({h.awakeningCostUa}):{' '}
                    </span>
                    {h.awakenedBonus.noteUa}
                  </p>
                )}

                <div className="font-mono-num mt-3 flex flex-wrap gap-2 text-[11px] text-[#9FB0C7]">
                  <span>База Lv.60: {h.baseAtkAt60} ATK</span>
                  <span>·</span>
                  <span>{h.baseHpAt60} HP</span>
                  <span>·</span>
                  <span>Крит {h.baseCritChancePct}%</span>
                  {h.bossDamageBonusPct > 0 && (
                    <>
                      <span>·</span>
                      <span className="text-[#FCD34D]">
                        +{h.bossDamageBonusPct}% по босах
                      </span>
                    </>
                  )}
                </div>

                <div className="mt-2 text-[11px] text-[#9FB0C7]">
                  Джерело: {h.dropSourceUa}
                </div>
              </div>

              <div className="mt-4 flex justify-end border-t border-[#263554] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    onQuickPutHeroInSlot(targetHeroIdx, h.id);
                    showFeedback(`Поставлено «${h.name}» у Слот ${targetHeroIdx + 1}`);
                  }}
                  className="min-h-10 rounded-xl bg-[#F59E0B] px-4 text-xs font-bold text-[#0B101B] hover:bg-[#FBBF24]"
                >
                  Поставити у Слот {targetHeroIdx + 1}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* TEAM-UPS DIRECTORY (26 Bonds) */}
      {category === 'teamUps' && filteredTeamUps.length > 0 && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredTeamUps.map((bond) => {
            const members = bond.heroIds.map((hid) =>
              catalog.heroes.find((h) => h.id === hid),
            );
            const statPills = summarizeStatBlockUa(bond.bonusStats);
            if (bond.damageReductionPct) {
              statPills.push(`-${bond.damageReductionPct}% Вхідної шкоди`);
            }

            return (
              <article
                key={bond.id}
                className="chamfer-card flex flex-col justify-between rounded-2xl border border-[#263554] bg-[#131B2E] p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Link2
                        size={15}
                        strokeWidth={1.75}
                        aria-hidden="true"
                        className="text-[#34D399]"
                      />
                      <h3 className="text-sm font-semibold text-[#6EE7B7]">
                        {bond.name}
                      </h3>
                      <span className="text-xs text-[#9FB0C7]">({bond.nameUa})</span>
                    </div>
                    <span className="rounded-lg bg-[#1A2540] px-2 py-0.5 text-[11px] font-semibold text-[#FCD34D]">
                      {bond.rarityLabel}
                    </span>
                  </div>

                  {/* Required Heroes */}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {members.map((m, idx) => (
                      <span
                        key={bond.heroIds[idx]}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#263554] bg-[#0B101B] px-3 py-1.5 text-xs font-semibold text-[#F1F5F9]"
                      >
                        {m && (
                          <span
                            className={`h-2 w-2 rounded-full ${RARITY_DOT_COLOR[m.rarity]}`}
                          />
                        )}
                        <span>{m?.name ?? bond.heroIds[idx]}</span>
                        {m?.legacyAlias && (
                          <span className="text-[11px] text-[#9FB0C7]">
                            ({m.legacyAlias})
                          </span>
                        )}
                        {m?.awakenedName && (
                          <span className="text-[11px] text-[#9FB0C7]">
                            ({m.awakenedName})
                          </span>
                        )}
                      </span>
                    ))}
                  </div>

                  <div className="font-mono-num mt-3 flex flex-wrap gap-1.5 text-xs">
                    {statPills.map((p) => (
                      <span
                        key={p}
                        className="rounded-lg border border-[#34D399]/35 bg-[#34D399]/10 px-2 py-0.5 font-semibold text-[#F1F5F9]"
                      >
                        {p}
                      </span>
                    ))}
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-[#9FB0C7]">
                    {bond.summaryUa}
                  </p>
                </div>

                <div className="mt-4 flex justify-end border-t border-[#263554] pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      bond.heroIds.forEach((hid, idx) => {
                        if (idx < 4) onQuickPutHeroInSlot(idx, hid);
                      });
                      showFeedback(
                        `Поставлено учасників зв’язки «${bond.name}» у перші слоти команди`,
                      );
                    }}
                    className="min-h-10 rounded-xl bg-[#F59E0B] px-4 text-xs font-bold text-[#0B101B] hover:bg-[#FBBF24]"
                  >
                    Поставити зв’язку в команду
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* CRESTS DIRECTORY */}
      {category === 'crests' && filteredCrests.length > 0 && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredCrests.map((c) => (
            <article
              key={c.id}
              className="flex flex-col justify-between rounded-2xl border border-[#263554] bg-[#131B2E] p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${RARITY_DOT_COLOR[c.rarity]}`}
                    />
                    <h3 className={`text-sm font-semibold ${RARITY_TEXT_COLOR[c.rarity]}`}>
                      {c.name}
                    </h3>
                    {c.aliasName && (
                      <span className="text-xs text-[#9FB0C7]">({c.aliasName})</span>
                    )}
                  </div>
                  <span className="font-mono-num text-xs text-[#9FB0C7]">
                    {c.rarity} · {c.dropChancePct}% за рол
                  </span>
                </div>

                <div className="font-mono-num mt-3 flex flex-wrap gap-1.5 text-xs">
                  {summarizeStatBlockUa(c.stats).map((st) => (
                    <span
                      key={st}
                      className="rounded-lg border border-[#263554] bg-[#0B101B] px-2 py-0.5 text-[#F1F5F9]"
                    >
                      {st}
                    </span>
                  ))}
                </div>

                <p className="mt-2.5 text-xs text-[#9FB0C7]">{c.summaryUa}</p>
                <div className="mt-1.5 text-[11px] text-[#9FB0C7]">{c.dropSourceUa}</div>
              </div>

              <div className="mt-4 flex justify-end border-t border-[#263554] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    onQuickEquipToSquad({ kind: 'crest', heroIndex: targetHeroIdx }, c.id);
                    showFeedback(`Встановлено крест «${c.name}» у Слот ${targetHeroIdx + 1}`);
                  }}
                  className="min-h-10 rounded-xl bg-[#F59E0B] px-4 text-xs font-bold text-[#0B101B] hover:bg-[#FBBF24]"
                >
                  Одягнути у Слот {targetHeroIdx + 1}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* PETS DIRECTORY */}
      {category === 'pets' && filteredPets.length > 0 && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredPets.map((p) => (
            <article
              key={p.id}
              className="flex flex-col justify-between rounded-2xl border border-[#263554] bg-[#131B2E] p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${RARITY_DOT_COLOR[p.rarity]}`}
                    />
                    <h3 className={`text-sm font-semibold ${RARITY_TEXT_COLOR[p.rarity]}`}>
                      {p.name}
                    </h3>
                    <span className="rounded bg-[#1A2540] px-1.5 py-0.5 text-[11px] text-[#F1F5F9]">
                      Tier {p.tier}
                    </span>
                  </div>
                  <span className="text-xs text-[#9FB0C7]">
                    {p.rarity} · {ROLE_LABEL_UA[p.role]}
                  </span>
                </div>

                <div className="mt-2.5 rounded-xl border border-[#263554] bg-[#0B101B] px-3 py-2 text-xs">
                  <div className="text-[#F1F5F9]">Звідки вилуплюється: {p.eggSourceUa}</div>
                  <div className="mt-0.5 text-[11px] text-[#9FB0C7]">
                    Шанс: {p.dropChanceNoteUa}
                  </div>
                </div>

                <div className="font-mono-num mt-3 flex flex-wrap gap-1.5 text-xs">
                  {summarizeStatBlockUa(p.teamBuffs).map((st) => (
                    <span
                      key={st}
                      className="rounded-lg border border-[#263554] bg-[#0B101B] px-2 py-0.5 text-[#F1F5F9]"
                    >
                      {st}
                    </span>
                  ))}
                </div>

                <p className="mt-2.5 text-xs text-[#9FB0C7]">{p.summaryUa}</p>
                <p className="mt-1 text-xs text-[#9FB0C7]">
                  Активка ({p.activeSkill.intervalSec}с): {p.activeSkill.descriptionUa}
                </p>
              </div>

              <div className="mt-4 flex justify-end border-t border-[#263554] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    onQuickEquipToSquad({ kind: 'pet' }, p.id);
                    showFeedback(`Зроблено активним петом «${p.name}»`);
                  }}
                  className="min-h-10 rounded-xl bg-[#F59E0B] px-4 text-xs font-bold text-[#0B101B] hover:bg-[#FBBF24]"
                >
                  Зробити активним петом
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* PET AMULETS DIRECTORY */}
      {category === 'petAmulets' && filteredAmulets.length > 0 && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredAmulets.map((a) => (
            <article
              key={a.id}
              className="flex flex-col justify-between rounded-2xl border border-[#263554] bg-[#131B2E] p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${RARITY_DOT_COLOR[a.rarity]}`}
                    />
                    <h3 className={`text-sm font-semibold ${RARITY_TEXT_COLOR[a.rarity]}`}>
                      {a.name}
                    </h3>
                  </div>
                  <span className="font-mono-num rounded bg-[#1A2540] px-2 py-0.5 text-xs font-semibold text-[#FCD34D]">
                    +{a.petStatMultiplierPct}% до статів пета
                  </span>
                </div>

                <div className="mt-2.5 rounded-xl border border-[#263554] bg-[#0B101B] px-3 py-2 text-xs text-[#F1F5F9]">
                  Де взяти: {a.dropSourceUa}
                </div>

                {summarizeStatBlockUa(a.teamModifiers).length > 0 && (
                  <div className="font-mono-num mt-3 flex flex-wrap gap-1.5 text-xs">
                    {summarizeStatBlockUa(a.teamModifiers).map((st) => (
                      <span
                        key={st}
                        className="rounded-lg border border-[#263554] bg-[#0B101B] px-2 py-0.5 text-[#F1F5F9]"
                      >
                        {st} команді
                      </span>
                    ))}
                  </div>
                )}

                <p className="mt-2.5 text-xs text-[#9FB0C7]">{a.summaryUa}</p>
              </div>

              <div className="mt-4 flex justify-end border-t border-[#263554] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    onQuickEquipToSquad({ kind: 'petAmulet' }, a.id);
                    showFeedback(`Одягнено амулет «${a.name}» на активного пета`);
                  }}
                  className="min-h-10 rounded-xl bg-[#F59E0B] px-4 text-xs font-bold text-[#0B101B] hover:bg-[#FBBF24]"
                >
                  Одягнути на активного пета
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
