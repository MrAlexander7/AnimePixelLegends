import { useDeferredValue, useMemo, useState } from 'react';
import { Link2, MapPin, Plus, RotateCcw, Search, Sparkles } from 'lucide-react';
import { resolveGearStats } from '../engine/statCalculator';
import {
  ACQUISITION_LABELS,
  getElementLabel,
  getRoleLabel,
  localizeAmulet,
  localizeCrest,
  localizeGear,
  localizeHero,
  localizePet,
  localizeTeamUp,
  summarizeStatBlock,
  useI18n,
} from '../i18n';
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
  ELEMENT_BADGE_STYLE,
  RARITY_DOT_COLOR,
  RARITY_TEXT_COLOR,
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
  const { locale, t } = useI18n();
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
        const loc = localizeGear(g, locale);
        return (
          g.name.toLowerCase().includes(q) ||
          loc.dropSource.toLowerCase().includes(q) ||
          loc.passive.toLowerCase().includes(q) ||
          g.tagsUa.some((tg) => tg.toLowerCase().includes(q))
        );
      }),
    [catalog.gear, locale, q, rarityFilter, roleFilter, sourceFilter],
  );

  const filteredHeroes = useMemo(
    () =>
      catalog.heroes.filter((h) => {
        if (roleFilter !== 'ALL' && h.role !== roleFilter) return false;
        if (rarityFilter !== 'ALL' && h.rarity !== rarityFilter) return false;
        if (!q) return true;
        const loc = localizeHero(h, locale);
        return (
          h.name.toLowerCase().includes(q) ||
          (h.awakenedName?.toLowerCase().includes(q) ?? false) ||
          (h.legacyAlias?.toLowerCase().includes(q) ?? false) ||
          loc.summary.toLowerCase().includes(q) ||
          loc.dropSource.toLowerCase().includes(q) ||
          h.tagsUa.some((tg) => tg.toLowerCase().includes(q))
        );
      }),
    [catalog.heroes, locale, q, rarityFilter, roleFilter],
  );

  const filteredTeamUps = useMemo(
    () =>
      teamUps.filter((bond) => {
        if (!q) return true;
        const loc = localizeTeamUp(bond, locale);
        const heroNames = bond.heroIds
          .map((id) => catalog.heroes.find((h) => h.id === id)?.name ?? id)
          .join(' ')
          .toLowerCase();
        return (
          bond.name.toLowerCase().includes(q) ||
          loc.subtitle.toLowerCase().includes(q) ||
          loc.summary.toLowerCase().includes(q) ||
          heroNames.includes(q)
        );
      }),
    [catalog.heroes, locale, q, teamUps],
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
          localizeCrest(c, locale).summary.toLowerCase().includes(q)
        );
      }),
    [catalog.crests, locale, q, rarityFilter, roleFilter],
  );

  const filteredPets = useMemo(
    () =>
      catalog.pets.filter((p) => {
        if (roleFilter !== 'ALL' && p.role !== roleFilter) return false;
        if (rarityFilter !== 'ALL' && p.rarity !== rarityFilter) return false;
        if (sourceFilter !== 'ALL' && p.acquisitionCategory !== sourceFilter) return false;
        if (!q) return true;
        const loc = localizePet(p, locale);
        return (
          p.name.toLowerCase().includes(q) ||
          loc.eggSource.toLowerCase().includes(q) ||
          loc.summary.toLowerCase().includes(q) ||
          p.tagsUa.some((tg) => tg.toLowerCase().includes(q))
        );
      }),
    [catalog.pets, locale, q, rarityFilter, roleFilter, sourceFilter],
  );

  const filteredAmulets = useMemo(
    () =>
      catalog.petAmulets.filter((a) => {
        if (roleFilter !== 'ALL' && !a.recommendedRoles.includes(roleFilter)) return false;
        if (rarityFilter !== 'ALL' && a.rarity !== rarityFilter) return false;
        if (sourceFilter !== 'ALL' && a.acquisitionCategory !== sourceFilter) return false;
        if (!q) return true;
        const loc = localizeAmulet(a, locale);
        return (
          a.name.toLowerCase().includes(q) ||
          loc.dropSource.toLowerCase().includes(q) ||
          loc.summary.toLowerCase().includes(q) ||
          a.tagsUa.some((tg) => tg.toLowerCase().includes(q))
        );
      }),
    [catalog.petAmulets, locale, q, rarityFilter, roleFilter, sourceFilter],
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

  const rarityAria =
    locale === 'ua'
      ? 'Фільтр за рідкістю'
      : locale === 'en'
        ? 'Filter by rarity'
        : 'Фильтр по редкости';

  const sourceAria =
    locale === 'ua'
      ? 'Фільтр за джерелом дропу'
      : locale === 'en'
        ? 'Filter by drop source'
        : 'Фильтр по источнику дропа';

  return (
    <div className="flex flex-col gap-5">
      {/* Top Codex Bar */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#14171E] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F1F5F9]">
              {t.codexTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">{t.codexSubtitle}</p>
          </div>

          <button
            type="button"
            onClick={onOpenAddCustomModal}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0D0F13] px-4 text-xs font-semibold text-[#F1F5F9] hover:border-[#F59E0B]/50"
          >
            <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
            <span>{t.navCustom}</span>
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="mt-4 flex flex-wrap gap-1.5 border-b border-white/[0.07] pb-4">
          {(
            [
              { id: 'gear', label: `${t.codexGearTab} (${catalog.gear.length})` },
              { id: 'heroes', label: `${t.codexHeroesTab} (${catalog.heroes.length})` },
              { id: 'teamUps', label: `${t.codexTeamUpsTab} (${teamUps.length})` },
              { id: 'crests', label: `${t.codexCrestsTab} (${catalog.crests.length})` },
              { id: 'pets', label: `${t.codexPetsTab} (${catalog.pets.length})` },
              { id: 'petAmulets', label: `${t.codexAmuletsTab} (${catalog.petAmulets.length})` },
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
                  ? 'bg-[#F59E0B] text-[#0D0F13]'
                  : 'bg-[#1B1F28] text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search & Filters */}
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1">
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
              placeholder={t.codexSearchPlaceholder}
              className="min-h-10 w-full rounded-xl border border-white/[0.08] bg-[#0D0F13] pr-3 pl-9 text-xs text-[#F1F5F9] placeholder:text-[#94A3B8]"
            />
          </div>

          {category !== 'teamUps' && (
            <>
              <div className="flex items-center rounded-xl border border-white/[0.08] bg-[#0D0F13] p-0.5 text-xs">
                {(['ALL', 'DPS', 'Tank', 'Support'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRoleFilter(r)}
                    className={`min-h-9 rounded-lg px-2.5 font-medium transition-colors ${
                      roleFilter === r
                        ? 'bg-[#1B1F28] text-[#F1F5F9]'
                        : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {r === 'ALL' ? t.codexAllRoles : getRoleLabel(r, locale)}
                  </button>
                ))}
              </div>

              <select
                aria-label={rarityAria}
                value={rarityFilter}
                onChange={(e) => setRarityFilter(e.target.value as 'ALL' | Rarity)}
                className="min-h-10 rounded-xl border border-white/[0.08] bg-[#0D0F13] px-3 text-xs text-[#F1F5F9]"
              >
                <option value="ALL" className="bg-[#0D0F13]">
                  {t.allRarities}
                </option>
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
                  <option key={rar} value={rar} className="bg-[#0D0F13]">
                    {rar}
                  </option>
                ))}
              </select>
            </>
          )}

          {(category === 'gear' || category === 'pets' || category === 'petAmulets') && (
            <select
              aria-label={sourceAria}
              value={sourceFilter}
              onChange={(e) =>
                setSourceFilter(e.target.value as 'ALL' | AcquisitionCategory)
              }
              className="min-h-10 rounded-xl border border-white/[0.08] bg-[#0D0F13] px-3 text-xs text-[#F1F5F9]"
            >
              <option value="ALL" className="bg-[#0D0F13]">
                {t.codexAllSources}
              </option>
              {(
                [
                  'Raid',
                  'ElementalRush',
                  'WorldBoss',
                  'SecretBoss',
                  'Blacksmith',
                  'Story',
                  'Egg',
                  'Event',
                  'TradingOnly',
                ] as const
              ).map((src) => (
                <option key={src} value={src} className="bg-[#0D0F13]">
                  {ACQUISITION_LABELS[locale][src]}
                </option>
              ))}
            </select>
          )}

          {(category === 'gear' || category === 'heroes' || category === 'crests') && (
            <div className="flex min-h-10 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0D0F13] px-3 text-xs text-[#94A3B8]">
              <span>{t.codexQuickTarget}</span>
              <select
                value={targetHeroIdx}
                onChange={(e) => setTargetHeroIdx(Number(e.target.value))}
                className="bg-transparent font-semibold text-[#F1F5F9] focus:outline-none"
              >
                {[0, 1, 2, 3].map((idx) => {
                  const h = catalog.heroes.find((x) => x.id === squad.heroes[idx]?.heroId);
                  return (
                    <option key={idx} value={idx} className="bg-[#0D0F13]">
                      {t.codexSlotWord} {idx + 1} ({h?.name ?? '—'})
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
                  <option value={0} className="bg-[#0D0F13]">
                    #1
                  </option>
                  <option value={1} className="bg-[#0D0F13]">
                    #2
                  </option>
                </select>
              )}
            </div>
          )}

          {category === 'gear' && (
            <div className="flex items-center gap-1.5 text-xs text-[#94A3B8]">
              <span>{t.codexPreviewStats}</span>
              <select
                value={previewGrade}
                onChange={(e) => setPreviewGrade(e.target.value as RollGrade)}
                className="font-mono-num min-h-10 rounded-xl border border-white/[0.08] bg-[#0D0F13] px-2 text-xs text-[#F1F5F9]"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g} className="bg-[#0D0F13]">
                    {t.rollPrefix} {g}
                  </option>
                ))}
              </select>
              <select
                value={previewLevel}
                onChange={(e) => setPreviewLevel(Number(e.target.value))}
                className="font-mono-num min-h-10 rounded-xl border border-white/[0.08] bg-[#0D0F13] px-2 text-xs text-[#F1F5F9]"
              >
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((lvl) => (
                  <option key={lvl} value={lvl} className="bg-[#0D0F13]">
                    +{lvl}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {feedbackBanner && (
          <div className="mt-3 rounded-xl border border-[#34D399]/35 bg-[#34D399]/10 px-3.5 py-2 text-xs font-medium text-[#6EE7B7]">
            {feedbackBanner}
          </div>
        )}
      </section>

      {/* Actionable Empty State */}
      {activeListLen === 0 && (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-white/[0.08] bg-[#14171E] p-10 text-center">
          <p className="text-sm font-semibold text-[#F1F5F9]">{t.codexNothingFound}</p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#F59E0B] px-4 text-xs font-bold text-[#0D0F13]"
          >
            <RotateCcw size={14} strokeWidth={2} aria-hidden="true" />
            <span>{t.codexResetFilters}</span>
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
            const loc = localizeGear(g, locale);

            return (
              <article
                key={g.id}
                className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#14171E] p-5"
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
                      <span className="rounded bg-[#1B1F28] px-1.5 py-0.5 text-[11px] font-medium text-[#CBD5E1]">
                        Tier {g.tier}
                      </span>
                      <span className="text-[11px] text-[#94A3B8]">
                        {g.rarity} · {getRoleLabel(g.role, locale)}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-semibold ${
                        g.acquisitionCategory === 'TradingOnly'
                          ? 'bg-[#FB7185]/15 text-[#FDA4AF]'
                          : 'bg-[#1B1F28] text-[#CBD5E1]'
                      }`}
                    >
                      {ACQUISITION_LABELS[locale][g.acquisitionCategory]}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-1.5 rounded-xl border border-white/[0.06] bg-[#0D0F13] px-3 py-2 text-xs text-[#CBD5E1]">
                    <MapPin
                      size={13}
                      strokeWidth={1.5}
                      aria-hidden="true"
                      className="shrink-0 text-[#F59E0B]"
                    />
                    <span>
                      {t.whereToGet} {loc.dropSource}
                    </span>
                  </div>

                  <div className="font-mono-num mt-3 text-xs text-[#CBD5E1]">
                    {summarizeStatBlock(previewStats, locale).join(' · ')}
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-[#94A3B8]">{loc.passive}</p>
                  <p className="mt-1.5 text-xs text-[#94A3B8]">{loc.bestFor}</p>
                </div>

                <div className="mt-4 flex justify-end border-t border-white/[0.07] pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      onQuickEquipToSquad(
                        { kind: 'gear', heroIndex: targetHeroIdx, gearIndex: targetGearIdx },
                        g.id,
                        { rollGrade: previewGrade, upgradeLevel: previewLevel },
                      );
                      showFeedback(
                        `${t.codexFeedbackEquipped}: ${g.name} (${previewGrade} +${previewLevel})`,
                      );
                    }}
                    className="min-h-10 rounded-xl bg-[#F59E0B] px-4 text-xs font-bold text-[#0D0F13] hover:bg-[#FBBF24]"
                  >
                    {t.codexEquipBtn} → {t.codexSlotWord} {targetHeroIdx + 1} (#{targetGearIdx + 1})
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* HEROES DIRECTORY */}
      {category === 'heroes' && filteredHeroes.length > 0 && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredHeroes.map((h) => {
            const loc = localizeHero(h, locale);
            return (
              <article
                key={h.id}
                className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#14171E] p-5"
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
                        <span className="text-xs text-[#94A3B8]">({h.legacyAlias})</span>
                      )}
                      {h.awakenedName && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#F59E0B]/12 px-2 py-0.5 text-[11px] font-semibold text-[#FCD34D]">
                          <Sparkles size={11} strokeWidth={1.5} aria-hidden="true" />
                          {h.awakenedName}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <span className="rounded bg-[#1B1F28] px-2 py-0.5 font-medium text-[#CBD5E1]">
                        Tier {h.tier} · {getRoleLabel(h.role, locale)}
                      </span>
                      <span
                        className={`rounded border px-2 py-0.5 font-semibold ${ELEMENT_BADGE_STYLE[h.element]}`}
                      >
                        {getElementLabel(h.element, locale)}
                      </span>
                    </div>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-[#CBD5E1]">{loc.summary}</p>

                  {loc.awakeningNote && (
                    <p className="mt-1.5 text-xs text-[#94A3B8]">
                      <span className="font-semibold text-[#FCD34D]">
                        {t.codexAwakeningPrefix}
                        {loc.awakeningCost ? ` (${loc.awakeningCost})` : ''}:{' '}
                      </span>
                      {loc.awakeningNote}
                    </p>
                  )}

                  <div className="font-mono-num mt-3 flex flex-wrap gap-2 text-[11px] text-[#94A3B8]">
                    <span>
                      {t.codexBaseLv60} {h.baseAtkAt60} ATK
                    </span>
                    <span>·</span>
                    <span>{h.baseHpAt60} HP</span>
                    <span>·</span>
                    <span>
                      {t.critFooter} {h.baseCritChancePct}%
                    </span>
                    {h.bossDamageBonusPct > 0 && (
                      <>
                        <span>·</span>
                        <span className="text-[#FCD34D]">
                          +{h.bossDamageBonusPct}% {t.codexBossBonus}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="mt-2 text-[11px] text-[#94A3B8]">
                    {t.codexSourcePrefix} {loc.dropSource}
                  </div>
                </div>

                <div className="mt-4 flex justify-end border-t border-white/[0.07] pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      onQuickPutHeroInSlot(targetHeroIdx, h.id);
                      showFeedback(`${t.codexFeedbackHero} ${targetHeroIdx + 1}: ${h.name}`);
                    }}
                    className="min-h-10 rounded-xl bg-[#F59E0B] px-4 text-xs font-bold text-[#0D0F13] hover:bg-[#FBBF24]"
                  >
                    {t.codexPutHeroBtn} {targetHeroIdx + 1}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* TEAM-UPS DIRECTORY */}
      {category === 'teamUps' && filteredTeamUps.length > 0 && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredTeamUps.map((bond) => {
            const members = bond.heroIds.map((hid) =>
              catalog.heroes.find((h) => h.id === hid),
            );
            const statPills = summarizeStatBlock(bond.bonusStats, locale);
            if (bond.damageReductionPct) {
              statPills.push(`-${bond.damageReductionPct}% ${t.dmgTakenReduction}`);
            }
            const loc = localizeTeamUp(bond, locale);

            return (
              <article
                key={bond.id}
                className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#14171E] p-5"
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
                      <h3 className="text-sm font-semibold text-[#6EE7B7]">{bond.name}</h3>
                      <span className="text-xs text-[#94A3B8]">({loc.subtitle})</span>
                    </div>
                    <span className="rounded-lg bg-[#1B1F28] px-2 py-0.5 text-[11px] font-semibold text-[#FCD34D]">
                      {bond.rarityLabel}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {members.map((m, idx) => (
                      <span
                        key={bond.heroIds[idx]}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.07] bg-[#0D0F13] px-3 py-1.5 text-xs font-semibold text-[#F1F5F9]"
                      >
                        {m && (
                          <span
                            className={`h-2 w-2 rounded-full ${RARITY_DOT_COLOR[m.rarity]}`}
                          />
                        )}
                        <span>{m?.name ?? bond.heroIds[idx]}</span>
                      </span>
                    ))}
                  </div>

                  <div className="font-mono-num mt-3 text-xs font-medium text-[#CBD5E1]">
                    {statPills.join(' · ')}
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">{loc.summary}</p>
                </div>

                <div className="mt-4 flex justify-end border-t border-white/[0.07] pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      bond.heroIds.forEach((hid, idx) => {
                        if (idx < 4) onQuickPutHeroInSlot(idx, hid);
                      });
                      showFeedback(`${t.codexFeedbackBond}: ${bond.name}`);
                    }}
                    className="min-h-10 rounded-xl bg-[#F59E0B] px-4 text-xs font-bold text-[#0D0F13] hover:bg-[#FBBF24]"
                  >
                    {t.codexPutBondBtn}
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
          {filteredCrests.map((c) => {
            const loc = localizeCrest(c, locale);
            return (
              <article
                key={c.id}
                className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#14171E] p-5"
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
                        <span className="text-xs text-[#94A3B8]">({c.aliasName})</span>
                      )}
                    </div>
                    <span className="font-mono-num text-xs text-[#94A3B8]">
                      {c.rarity} · {c.dropChancePct}% {t.codexPerRoll}
                    </span>
                  </div>

                  <div className="font-mono-num mt-3 text-xs text-[#CBD5E1]">
                    {summarizeStatBlock(c.stats, locale).join(' · ')}
                  </div>

                  <p className="mt-2 text-xs text-[#94A3B8]">{loc.summary}</p>
                  <div className="mt-1.5 text-[11px] text-[#94A3B8]">{loc.dropSource}</div>
                </div>

                <div className="mt-4 flex justify-end border-t border-white/[0.07] pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      onQuickEquipToSquad({ kind: 'crest', heroIndex: targetHeroIdx }, c.id);
                      showFeedback(`${t.codexFeedbackEquipped}: ${c.name}`);
                    }}
                    className="min-h-10 rounded-xl bg-[#F59E0B] px-4 text-xs font-bold text-[#0D0F13] hover:bg-[#FBBF24]"
                  >
                    {t.codexEquipBtn} → {t.codexSlotWord} {targetHeroIdx + 1}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* PETS DIRECTORY */}
      {category === 'pets' && filteredPets.length > 0 && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredPets.map((p) => {
            const loc = localizePet(p, locale);
            return (
              <article
                key={p.id}
                className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#14171E] p-5"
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
                      <span className="rounded bg-[#1B1F28] px-1.5 py-0.5 text-[11px] text-[#CBD5E1]">
                        Tier {p.tier}
                      </span>
                    </div>
                    <span className="text-xs text-[#94A3B8]">
                      {p.rarity} · {getRoleLabel(p.role, locale)}
                    </span>
                  </div>

                  <div className="mt-2.5 rounded-xl border border-white/[0.06] bg-[#0D0F13] px-3 py-2 text-xs">
                    <div className="text-[#CBD5E1]">
                      {t.codexSourcePrefix} {loc.eggSource}
                    </div>
                    {loc.dropRate && (
                      <div className="mt-0.5 text-[11px] text-[#94A3B8]">
                        {t.codexChancePrefix} {loc.dropRate}
                      </div>
                    )}
                  </div>

                  <div className="font-mono-num mt-3 text-xs text-[#CBD5E1]">
                    {summarizeStatBlock(p.teamBuffs, locale).join(' · ')}
                  </div>

                  <p className="mt-2 text-xs text-[#94A3B8]">{loc.summary}</p>
                  <p className="mt-1 text-xs text-[#94A3B8]">
                    {t.petActivePrefix} ({p.activeSkill.intervalSec}
                    {t.secUnit}): {loc.activeDesc}
                  </p>
                </div>

                <div className="mt-4 flex justify-end border-t border-white/[0.07] pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      onQuickEquipToSquad({ kind: 'pet' }, p.id);
                      showFeedback(`${t.codexFeedbackEquipped}: ${p.name}`);
                    }}
                    className="min-h-10 rounded-xl bg-[#F59E0B] px-4 text-xs font-bold text-[#0D0F13] hover:bg-[#FBBF24]"
                  >
                    {t.codexEquipBtn} ({t.activePetLabel})
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* PET AMULETS DIRECTORY */}
      {category === 'petAmulets' && filteredAmulets.length > 0 && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredAmulets.map((a) => {
            const loc = localizeAmulet(a, locale);
            const mods = summarizeStatBlock(a.teamModifiers, locale);
            return (
              <article
                key={a.id}
                className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#14171E] p-5"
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
                    <span className="font-mono-num rounded bg-[#1B1F28] px-2 py-0.5 text-xs font-semibold text-[#FCD34D]">
                      +{a.petStatMultiplierPct}% {t.toPetSuffix}
                    </span>
                  </div>

                  <div className="mt-2.5 rounded-xl border border-white/[0.06] bg-[#0D0F13] px-3 py-2 text-xs text-[#CBD5E1]">
                    {t.whereToGet} {loc.dropSource}
                  </div>

                  {mods.length > 0 && (
                    <div className="font-mono-num mt-3 text-xs text-[#CBD5E1]">
                      {mods.join(' · ')}
                    </div>
                  )}

                  <p className="mt-2 text-xs text-[#94A3B8]">{loc.summary}</p>
                </div>

                <div className="mt-4 flex justify-end border-t border-white/[0.07] pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      onQuickEquipToSquad({ kind: 'petAmulet' }, a.id);
                      showFeedback(`${t.codexFeedbackEquipped}: ${a.name}`);
                    }}
                    className="min-h-10 rounded-xl bg-[#F59E0B] px-4 text-xs font-bold text-[#0D0F13] hover:bg-[#FBBF24]"
                  >
                    {t.codexEquipBtn} ({t.petAmuletLabel})
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
