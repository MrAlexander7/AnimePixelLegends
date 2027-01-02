import { useDeferredValue, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Compass,
  Search,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type { AutoBuildResult } from '../engine/teamBuilderEngine';
import {
  getElementLabel,
  getRoleLabel,
  localizeBoss,
  localizeGear,
  useI18n,
} from '../i18n';
import type {
  BossDef,
  Element,
  GameCatalog,
  OwnedRoster,
  Rarity,
  RollGrade,
} from '../types/game';
import {
  ELEMENT_BADGE_STYLE,
  formatCompactNumber,
  RARITY_DOT_COLOR,
  RARITY_TEXT_COLOR,
} from './uiHelpers';

interface MyRosterAutoBuilderViewProps {
  ownedRoster: OwnedRoster;
  activeBoss: BossDef;
  catalog: GameCatalog;
  lastResult: AutoBuildResult | null;
  onToggleHero: (heroId: string) => void;
  onToggleHeroAwakened: (heroId: string) => void;
  onSetHeroLimitBreak: (heroId: string, limitBreak: number) => void;
  onBulkSetHeroes: (mode: 'f2p_rare_leg' | 'all' | 'clear_except_squad' | 'none') => void;
  onSetGearCopies: (gearId: string, copies: number) => void;
  onTogglePet: (petId: string) => void;
  onToggleAmulet: (amuletId: string) => void;
  onUpdateRosterOptions: (
    patch: Partial<
      Pick<
        OwnedRoster,
        | 'sandboxUnlimitedGear'
        | 'targetCrestTier'
        | 'defaultGearGrade'
        | 'defaultGearLevel'
      >
    >,
  ) => void;
  onRunAutoBuild: () => AutoBuildResult;
  onJumpToDeck: () => void;
}

const GRADES: RollGrade[] = ['C', 'B', 'A', 'S', 'X'];

export function MyRosterAutoBuilderView({
  ownedRoster,
  activeBoss,
  catalog,
  lastResult,
  onToggleHero,
  onToggleHeroAwakened,
  onSetHeroLimitBreak,
  onBulkSetHeroes,
  onSetGearCopies,
  onTogglePet,
  onToggleAmulet,
  onUpdateRosterOptions,
  onRunAutoBuild,
  onJumpToDeck,
}: MyRosterAutoBuilderViewProps) {
  const { locale, t } = useI18n();
  const [subTab, setSubTab] = useState<'heroes' | 'gear' | 'pets'>('heroes');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [elementFilter, setElementFilter] = useState<'ALL' | Element>('ALL');
  const [rarityFilter, setRarityFilter] = useState<'ALL' | Rarity>('ALL');
  const [builtBanner, setBuiltBanner] = useState<AutoBuildResult | null>(lastResult);

  const bossLoc = localizeBoss(activeBoss, locale);

  const ownedHeroCount = useMemo(
    () => catalog.heroes.filter((h) => ownedRoster.heroes[h.id]?.owned).length,
    [catalog.heroes, ownedRoster.heroes],
  );
  const ownedGearTypesCount = useMemo(
    () => Object.values(ownedRoster.gearCopies).filter((c) => c > 0).length,
    [ownedRoster.gearCopies],
  );

  const q = deferredQuery.trim().toLowerCase();

  const filteredHeroes = useMemo(
    () =>
      catalog.heroes.filter((h) => {
        if (elementFilter !== 'ALL' && h.element !== elementFilter) return false;
        if (rarityFilter !== 'ALL' && h.rarity !== rarityFilter) return false;
        if (!q) return true;
        return (
          h.name.toLowerCase().includes(q) ||
          (h.awakenedName?.toLowerCase().includes(q) ?? false) ||
          (h.legacyAlias?.toLowerCase().includes(q) ?? false) ||
          h.tagsUa.some((tg) => tg.toLowerCase().includes(q))
        );
      }),
    [catalog.heroes, elementFilter, q, rarityFilter],
  );

  const filteredGear = useMemo(
    () =>
      catalog.gear.filter((g) => {
        if (rarityFilter !== 'ALL' && g.rarity !== rarityFilter) return false;
        if (!q) return true;
        return (
          g.name.toLowerCase().includes(q) ||
          localizeGear(g, locale).dropSource.toLowerCase().includes(q) ||
          g.tagsUa.some((tg) => tg.toLowerCase().includes(q))
        );
      }),
    [catalog.gear, locale, q, rarityFilter],
  );

  const activeResult = builtBanner ?? lastResult;

  return (
    <div className="flex flex-col gap-5">
      {/* Top Auto-Builder Action Deck */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#14171E] p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">
              {t.rosterTitle}
            </h2>
            <p className="mt-1 text-sm text-[#94A3B8]">
              {t.rosterSubtitle} <strong className="text-[#F1F5F9]">{bossLoc.name}</strong>.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              const res = onRunAutoBuild();
              setBuiltBanner(res);
            }}
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2.5 rounded-xl bg-[#F59E0B] px-6 text-sm font-bold text-[#0D0F13] transition-colors hover:bg-[#FBBF24]"
          >
            <Wand2 size={17} strokeWidth={2} aria-hidden="true" />
            <span>{t.runAutoBuildBtn}</span>
          </button>
        </div>

        {/* Roster Presets & Gear/Crest Budget Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[#94A3B8]">{t.quickFillLabel}</span>
            <button
              type="button"
              onClick={() => onBulkSetHeroes('f2p_rare_leg')}
              className="min-h-10 rounded-xl border border-white/[0.08] bg-[#0D0F13] px-3 font-medium text-[#F1F5F9] hover:border-[#F59E0B]/50"
            >
              {t.fillF2pBtn}
            </button>
            <button
              type="button"
              onClick={() => onBulkSetHeroes('all')}
              className="min-h-10 rounded-xl border border-white/[0.08] bg-[#0D0F13] px-3 font-medium text-[#F1F5F9] hover:border-[#F59E0B]/50"
            >
              {t.fillAllBtn}
            </button>
            <button
              type="button"
              onClick={() => onBulkSetHeroes('clear_except_squad')}
              className="min-h-10 rounded-xl border border-white/[0.08] bg-[#0D0F13] px-3 text-[#94A3B8] hover:text-[#F1F5F9]"
            >
              {t.fillSquadOnlyBtn}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0D0F13] px-3 text-[#F1F5F9]">
              <input
                type="checkbox"
                checked={ownedRoster.sandboxUnlimitedGear}
                onChange={(e) =>
                  onUpdateRosterOptions({ sandboxUnlimitedGear: e.target.checked })
                }
                className="accent-[#F59E0B]"
              />
              <span>{t.sandboxUnlimitedLabel}</span>
            </label>

            <label className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0D0F13] px-3 text-[#94A3B8]">
              <span>{t.maxCrestsLabel}</span>
              <select
                aria-label={t.maxCrestsAria}
                value={ownedRoster.targetCrestTier}
                onChange={(e) =>
                  onUpdateRosterOptions({
                    targetCrestTier: e.target.value as OwnedRoster['targetCrestTier'],
                  })
                }
                className="bg-transparent font-semibold text-[#F1F5F9] focus:outline-none"
              >
                <option value="Legendary" className="bg-[#0D0F13]">
                  Legendary (1%)
                </option>
                <option value="Mythic" className="bg-[#0D0F13]">
                  Mythic (0.25%)
                </option>
                <option value="Secret" className="bg-[#0D0F13]">
                  Secret BiS (0.05%)
                </option>
              </select>
            </label>

            <div className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0D0F13] px-3 text-[#94A3B8]">
              <span>{t.gearDefaultsLabel}</span>
              <select
                aria-label={t.autoBuildGradeAria}
                value={ownedRoster.defaultGearGrade}
                onChange={(e) =>
                  onUpdateRosterOptions({
                    defaultGearGrade: e.target.value as RollGrade,
                  })
                }
                className="font-mono-num bg-transparent font-semibold text-[#F1F5F9] focus:outline-none"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g} className="bg-[#0D0F13]">
                    {t.rollPrefix} {g}
                  </option>
                ))}
              </select>
              <select
                aria-label={t.autoBuildLevelAria}
                value={ownedRoster.defaultGearLevel}
                onChange={(e) =>
                  onUpdateRosterOptions({
                    defaultGearLevel: Number(e.target.value),
                  })
                }
                className="font-mono-num bg-transparent font-semibold text-[#F1F5F9] focus:outline-none"
              >
                {[0, 2, 4, 6, 8, 10].map((lvl) => (
                  <option key={lvl} value={lvl} className="bg-[#0D0F13]">
                    +{lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Auto-Build Output Summary + 3-Step Farm Roadmap */}
        {activeResult && (
          <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-[#34D399]/30 bg-[#0D0F13] p-4 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#6EE7B7]">
                  {t.whyAutoBuiltTitle} (
                  {formatCompactNumber(activeResult.evaluation.practicalTotalBossDamage)}{' '}
                  {t.damageWord})
                </h3>
                <button
                  type="button"
                  onClick={onJumpToDeck}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#1B1F28] px-3 text-xs font-semibold text-[#FCD34D] hover:bg-[#252A36]"
                >
                  <span>{t.openOnDeckBtn}</span>
                  <ArrowRight size={13} strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>

              {activeResult.missingElementWarningUa && (
                <div className="mt-2 flex items-start gap-2 rounded-lg border border-[#FB7185]/35 bg-[#FB7185]/10 p-2.5 text-xs text-[#FDA4AF]">
                  <AlertCircle size={14} strokeWidth={1.5} className="mt-0.5 shrink-0" />
                  <span>{activeResult.missingElementWarningUa}</span>
                </div>
              )}

              <ul className="mt-2.5 flex flex-col gap-1.5 text-xs text-[#F1F5F9]">
                {activeResult.reasonsUa.map((r) => (
                  <li key={r} className="flex items-start gap-2">
                    <Check size={14} strokeWidth={2} className="mt-0.5 shrink-0 text-[#34D399]" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-white/[0.07] pt-3 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-4">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-[#FCD34D]">
                <Compass size={15} strokeWidth={1.5} aria-hidden="true" />
                <span>{t.farmRoadmapTitle}</span>
              </div>
              <ol className="mt-2.5 flex flex-col gap-1.5 text-xs text-[#94A3B8]">
                {activeResult.farmNextStepsUa.map((step, i) => (
                  <li key={step} className="flex items-start gap-2">
                    <span className="font-mono-num font-bold text-[#F59E0B]">{i + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </section>

      {/* Selector Sub-Tabs & Search */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#14171E] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSubTab('heroes')}
              className={`min-h-10 rounded-xl px-4 text-xs font-semibold transition-colors ${
                subTab === 'heroes'
                  ? 'bg-[#F59E0B] text-[#0D0F13]'
                  : 'bg-[#1B1F28] text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {t.subTabHeroes} ({ownedHeroCount} / {catalog.heroes.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('gear')}
              className={`min-h-10 rounded-xl px-4 text-xs font-semibold transition-colors ${
                subTab === 'gear'
                  ? 'bg-[#F59E0B] text-[#0D0F13]'
                  : 'bg-[#1B1F28] text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {t.subTabGear} ({ownedGearTypesCount} {t.gearKindsWord})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('pets')}
              className={`min-h-10 rounded-xl px-4 text-xs font-semibold transition-colors ${
                subTab === 'pets'
                  ? 'bg-[#F59E0B] text-[#0D0F13]'
                  : 'bg-[#1B1F28] text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {t.subTabPets}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[220px]">
              <Search
                size={15}
                strokeWidth={1.5}
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#94A3B8]"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchBoxPlaceholder}
                className="min-h-10 w-full rounded-xl border border-white/[0.08] bg-[#0D0F13] pr-3 pl-9 text-xs text-[#F1F5F9] placeholder:text-[#94A3B8]"
              />
            </div>

            {subTab === 'heroes' && (
              <select
                aria-label={t.filterElementAria}
                value={elementFilter}
                onChange={(e) => setElementFilter(e.target.value as 'ALL' | Element)}
                className="min-h-10 rounded-xl border border-white/[0.08] bg-[#0D0F13] px-3 text-xs text-[#F1F5F9]"
              >
                <option value="ALL" className="bg-[#0D0F13]">
                  {t.allElements}
                </option>
                {(['Fire', 'Water', 'Nature', 'Light', 'Dark'] as const).map((el) => (
                  <option key={el} value={el} className="bg-[#0D0F13]">
                    {getElementLabel(el, locale)} ({el})
                  </option>
                ))}
              </select>
            )}

            <select
              aria-label={t.filterRarityAria}
              value={rarityFilter}
              onChange={(e) => setRarityFilter(e.target.value as 'ALL' | Rarity)}
              className="min-h-10 rounded-xl border border-white/[0.08] bg-[#0D0F13] px-3 text-xs text-[#F1F5F9]"
            >
              <option value="ALL" className="bg-[#0D0F13]">
                {t.allRarities}
              </option>
              {(['Divine', 'Secret', 'Mythic', 'Legendary', 'Epic', 'Rare'] as const).map((r) => (
                <option key={r} value={r} className="bg-[#0D0F13]">
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* HEROES GRID */}
        {subTab === 'heroes' && (
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {filteredHeroes.map((h) => {
              const entry = ownedRoster.heroes[h.id];
              const isOwned = Boolean(entry?.owned);
              const isAwk = Boolean(entry?.awakened && h.canAwaken);
              const lb = entry?.limitBreak ?? 0;

              return (
                <div
                  key={h.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border p-3 transition-colors ${
                    isOwned
                      ? 'border-[#F59E0B]/45 bg-[#1B1F28]'
                      : 'border-white/[0.07] bg-[#0D0F13] opacity-80 hover:opacity-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleHero(h.id)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                        isOwned
                          ? 'border-[#F59E0B] bg-[#F59E0B] text-[#0D0F13]'
                          : 'border-white/15 bg-[#14171E]'
                      }`}
                    >
                      {isOwned && <Check size={13} strokeWidth={2.5} />}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${RARITY_DOT_COLOR[h.rarity]}`}
                        />
                        <span
                          className={`truncate text-xs font-semibold ${RARITY_TEXT_COLOR[h.rarity]}`}
                        >
                          {h.name}
                        </span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#94A3B8]">
                        <span>{getRoleLabel(h.role, locale)}</span>
                        <span>·</span>
                        <span className={`rounded border px-1 ${ELEMENT_BADGE_STYLE[h.element]}`}>
                          {getElementLabel(h.element, locale)}
                        </span>
                        <span>· Tier {h.tier}</span>
                      </div>
                    </div>
                  </button>

                  {isOwned && (
                    <label
                      className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-white/[0.08] bg-[#0D0F13] px-1.5 text-[11px] text-[#94A3B8]"
                      title={t.lbTooltip}
                    >
                      <span>LB</span>
                      <select
                        aria-label={`Limit Break ${h.name}`}
                        value={lb}
                        onChange={(e) => onSetHeroLimitBreak(h.id, Number(e.target.value))}
                        className="font-mono-num bg-transparent font-semibold text-[#F1F5F9] focus:outline-none"
                      >
                        {[0, 1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n} className="bg-[#0D0F13]">
                            +{n}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  {h.canAwaken ? (
                    <button
                      type="button"
                      title={h.awakenedName ? `${t.awkTitle}: ${h.awakenedName}` : t.awkTitle}
                      onClick={() => onToggleHeroAwakened(h.id)}
                      className={`inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition-colors ${
                        isAwk
                          ? 'border-[#F59E0B]/60 bg-[#F59E0B]/15 text-[#FCD34D]'
                          : 'border-white/[0.08] bg-[#0D0F13] text-[#94A3B8] hover:text-[#F1F5F9]'
                      }`}
                    >
                      <Sparkles size={11} strokeWidth={1.5} aria-hidden="true" />
                      <span>Awk</span>
                    </button>
                  ) : (
                    (h.rarity === 'Divine' || h.rarity === 'Secret') && (
                      <span
                        title={t.maxFormTooltip}
                        className="inline-flex min-h-9 shrink-0 items-center rounded-lg bg-[#34D399]/10 px-2 text-[11px] font-semibold text-[#6EE7B7]"
                      >
                        Lv.80 Max
                      </span>
                    )
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* GEAR COPIES GRID */}
        {subTab === 'gear' && (
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredGear.map((g) => {
              const copies = ownedRoster.gearCopies[g.id] ?? 0;
              return (
                <div
                  key={g.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                    copies > 0
                      ? 'border-[#F59E0B]/40 bg-[#1B1F28]'
                      : 'border-white/[0.07] bg-[#0D0F13]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${RARITY_DOT_COLOR[g.rarity]}`}
                      />
                      <span
                        className={`truncate text-xs font-semibold ${RARITY_TEXT_COLOR[g.rarity]}`}
                      >
                        {g.name}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-[#94A3B8]">
                      Tier {g.tier} · {getRoleLabel(g.role, locale)} ·{' '}
                      {localizeGear(g, locale).dropSource}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {[0, 1, 2, 3, 4].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => onSetGearCopies(g.id, cnt)}
                        className={`font-mono-num min-h-9 min-w-8 rounded-lg text-xs font-semibold ${
                          copies === cnt
                            ? 'bg-[#F59E0B] text-[#0D0F13]'
                            : 'bg-[#14171E] text-[#94A3B8] hover:text-[#F1F5F9]'
                        }`}
                      >
                        ×{cnt}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* PETS & AMULETS GRID */}
        {subTab === 'pets' && (
          <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div>
              <h3 className="mb-2.5 text-xs font-semibold text-[#F1F5F9]">
                {t.ownedPetsHeading} ({catalog.pets.length})
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {catalog.pets.map((p) => {
                  const owned = Boolean(ownedRoster.ownedPets[p.id]);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onTogglePet(p.id)}
                      className={`flex min-h-11 items-center justify-between rounded-xl border px-3 py-2 text-left text-xs ${
                        owned
                          ? 'border-[#F59E0B]/45 bg-[#1B1F28] text-[#F1F5F9]'
                          : 'border-white/[0.07] bg-[#0D0F13] text-[#94A3B8]'
                      }`}
                    >
                      <span className={`truncate font-semibold ${RARITY_TEXT_COLOR[p.rarity]}`}>
                        {p.name}
                      </span>
                      <span className="font-mono-num text-[11px]">
                        {owned ? t.inBoxShort : t.notOwnedShort}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="mb-2.5 text-xs font-semibold text-[#F1F5F9]">
                {t.ownedAmuletsHeading} ({catalog.petAmulets.length})
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {catalog.petAmulets.map((a) => {
                  const owned = Boolean(ownedRoster.ownedAmulets[a.id]);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => onToggleAmulet(a.id)}
                      className={`flex min-h-11 items-center justify-between rounded-xl border px-3 py-2 text-left text-xs ${
                        owned
                          ? 'border-[#F59E0B]/45 bg-[#1B1F28] text-[#F1F5F9]'
                          : 'border-white/[0.07] bg-[#0D0F13] text-[#94A3B8]'
                      }`}
                    >
                      <span className={`truncate font-semibold ${RARITY_TEXT_COLOR[a.rarity]}`}>
                        {a.name}
                      </span>
                      <span className="font-mono-num text-[11px]">
                        +{a.petStatMultiplierPct}%
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
