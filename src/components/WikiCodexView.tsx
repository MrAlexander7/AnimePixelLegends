import { useMemo, useState } from 'react';
import { Search, MapPin, Plus, Sparkles } from 'lucide-react';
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
  ELEMENT_LABEL_UA,
  RARITY_DOT_COLOR,
  RARITY_TEXT_COLOR,
  ROLE_LABEL_UA,
  summarizeStatBlockUa,
} from './uiHelpers';

type CodexCategory = 'gear' | 'heroes' | 'crests' | 'pets' | 'petAmulets';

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
  const [roleFilter, setRoleFilter] = useState<'ALL' | Role>('ALL');
  const [rarityFilter, setRarityFilter] = useState<'ALL' | Rarity>('ALL');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | AcquisitionCategory>('ALL');
  const [previewGrade, setPreviewGrade] = useState<RollGrade>('S');
  const [previewLevel, setPreviewLevel] = useState<number>(10);
  const [targetHeroIdx, setTargetHeroIdx] = useState<number>(1);
  const [targetGearIdx, setTargetGearIdx] = useState<0 | 1>(0);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedbackBanner(msg);
    window.setTimeout(() => setFeedbackBanner(null), 2600);
  };

  const q = query.trim().toLowerCase();

  const filteredGear = useMemo(() => {
    return catalog.gear.filter((g) => {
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
    });
  }, [catalog.gear, q, rarityFilter, roleFilter, sourceFilter]);

  const filteredHeroes = useMemo(() => {
    return catalog.heroes.filter((h) => {
      if (roleFilter !== 'ALL' && h.role !== roleFilter) return false;
      if (rarityFilter !== 'ALL' && h.rarity !== rarityFilter) return false;
      if (!q) return true;
      return (
        h.name.toLowerCase().includes(q) ||
        (h.awakenedName?.toLowerCase().includes(q) ?? false) ||
        h.summaryUa.toLowerCase().includes(q) ||
        h.dropSourceUa.toLowerCase().includes(q) ||
        h.tagsUa.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [catalog.heroes, q, rarityFilter, roleFilter]);

  const filteredCrests = useMemo(() => {
    return catalog.crests.filter((c) => {
      if (roleFilter !== 'ALL' && !c.recommendedRoles.includes(roleFilter)) return false;
      if (rarityFilter !== 'ALL' && c.rarity !== rarityFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.aliasName?.toLowerCase().includes(q) ?? false) ||
        c.summaryUa.toLowerCase().includes(q)
      );
    });
  }, [catalog.crests, q, rarityFilter, roleFilter]);

  const filteredPets = useMemo(() => {
    return catalog.pets.filter((p) => {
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
    });
  }, [catalog.pets, q, rarityFilter, roleFilter, sourceFilter]);

  const filteredAmulets = useMemo(() => {
    return catalog.petAmulets.filter((a) => {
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
    });
  }, [catalog.petAmulets, q, rarityFilter, roleFilter, sourceFilter]);

  return (
    <div className="flex flex-col gap-5">
      {/* Top Codex Bar */}
      <section className="rounded-xl border border-white/[0.08] bg-[#17191d] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#eceef2]">
              Повна база спорядження, героїв, крестів та петів
            </h2>
            <p className="mt-0.5 text-xs text-[#9ca3af]">
              Усі предмети з місцями дропу, умовами крафту, пасивками та приміркою в команду без пошуку у зовнішній вікі
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenAddCustomModal}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#121418] px-3.5 text-xs font-medium text-[#eceef2] hover:bg-[#1e222a]"
          >
            <Plus size={15} strokeWidth={1.5} />
            <span>Додати нову річ (після апдейту)</span>
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="mt-4 flex flex-wrap gap-1.5 border-b border-white/[0.07] pb-4">
          {(
            [
              { id: 'gear', label: `Спорядження (${catalog.gear.length})` },
              { id: 'heroes', label: `Герої (${catalog.heroes.length})` },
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
              className={`h-8 rounded-lg px-3 text-xs font-medium transition-colors ${
                category === tab.id
                  ? 'bg-[#eceef2] text-[#111214]'
                  : 'bg-[#121418] text-[#9ca3af] hover:text-[#eceef2]'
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
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#6b7280]"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Пошук: назва, бос, рейд, burn, bleed, коваль, курама..."
              className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#111214] pr-3 pl-9 text-xs text-[#eceef2] placeholder:text-[#6b7280] focus:border-[#d4a44a] focus:outline-none"
            />
          </div>

          <div className="flex items-center rounded-lg border border-white/[0.08] bg-[#111214] p-0.5 text-xs">
            {(['ALL', 'DPS', 'Tank', 'Support'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`h-8 rounded-md px-2.5 transition-colors ${
                  roleFilter === r
                    ? 'bg-[#232730] text-[#eceef2]'
                    : 'text-[#9ca3af] hover:text-[#eceef2]'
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
            className="h-9 rounded-lg border border-white/[0.08] bg-[#111214] px-3 text-xs text-[#eceef2]"
          >
            <option value="ALL">Усі рідкості</option>
            {(['Divine', 'Secret', 'Limited', 'Mythic', 'Legendary', 'Epic', 'Rare', 'Common'] as const).map(
              (rar) => (
                <option key={rar} value={rar}>
                  {rar}
                </option>
              ),
            )}
          </select>

          {(category === 'gear' || category === 'pets' || category === 'petAmulets') && (
            <select
              aria-label="Фільтр за джерелом дропу"
              value={sourceFilter}
              onChange={(e) =>
                setSourceFilter(e.target.value as 'ALL' | AcquisitionCategory)
              }
              className="h-9 rounded-lg border border-white/[0.08] bg-[#111214] px-3 text-xs text-[#eceef2]"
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
            <div className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#111214] px-2.5 py-1 text-xs text-[#9ca3af]">
              <span>Куди приміряти:</span>
              <select
                value={targetHeroIdx}
                onChange={(e) => setTargetHeroIdx(Number(e.target.value))}
                className="bg-transparent font-medium text-[#eceef2] focus:outline-none"
              >
                {[0, 1, 2, 3].map((idx) => {
                  const h = catalog.heroes.find((x) => x.id === squad.heroes[idx]?.heroId);
                  return (
                    <option key={idx} value={idx} className="bg-[#111214]">
                      Слот {idx + 1} ({h?.name ?? 'Порожньо'})
                    </option>
                  );
                })}
              </select>
              {category === 'gear' && (
                <select
                  value={targetGearIdx}
                  onChange={(e) => setTargetGearIdx(Number(e.target.value) as 0 | 1)}
                  className="bg-transparent font-medium text-[#eceef2] focus:outline-none"
                >
                  <option value={0} className="bg-[#111214]">
                    Шмотка 1
                  </option>
                  <option value={1} className="bg-[#111214]">
                    Шмотка 2
                  </option>
                </select>
              )}
            </div>
          )}

          {category === 'gear' && (
            <div className="flex items-center gap-1.5 text-xs text-[#9ca3af]">
              <span>Стати на:</span>
              <select
                value={previewGrade}
                onChange={(e) => setPreviewGrade(e.target.value as RollGrade)}
                className="font-mono-num h-8 rounded-lg border border-white/[0.08] bg-[#111214] px-2 text-xs text-[#eceef2]"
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
                className="font-mono-num h-8 rounded-lg border border-white/[0.08] bg-[#111214] px-2 text-xs text-[#eceef2]"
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
          <div className="mt-3 rounded-lg border border-[#5ec28b]/30 bg-[#5ec28b]/10 px-3.5 py-2 text-xs text-[#86cba1]">
            {feedbackBanner}
          </div>
        )}
      </section>

      {/* GEAR DIRECTORY */}
      {category === 'gear' && (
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
                className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#17191d] p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${RARITY_DOT_COLOR[g.rarity]}`}
                        />
                        <h3 className={`text-sm font-semibold ${RARITY_TEXT_COLOR[g.rarity]}`}>
                          {g.name}
                        </h3>
                        <span className="rounded bg-[#22262f] px-1.5 py-0.5 text-[11px] text-[#eceef2]">
                          Tier {g.tier}
                        </span>
                        <span className="rounded bg-[#121418] px-1.5 py-0.5 text-[11px] text-[#9ca3af]">
                          {g.rarity} · {ROLE_LABEL_UA[g.role]}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-medium ${
                        g.acquisitionCategory === 'TradingOnly'
                          ? 'bg-[#e06c6c]/15 text-[#e88b8b]'
                          : 'bg-[#232730] text-[#eceef2]'
                      }`}
                    >
                      {ACQUISITION_LABEL_UA[g.acquisitionCategory]}
                    </span>
                  </div>

                  {/* Drop Source Box */}
                  <div className="mt-3 rounded-lg border border-white/[0.06] bg-[#121418] px-3 py-2 text-xs">
                    <div className="flex items-center gap-1.5 font-medium text-[#eceef2]">
                      <MapPin size={13} strokeWidth={1.5} className="text-[#d4a44a]" />
                      <span>Де вибити: {g.dropSourceUa}</span>
                    </div>
                    {g.dropRateNoteUa && (
                      <div className="mt-0.5 pl-5 text-[11px] text-[#9ca3af]">
                        Шанс / Примітка: {g.dropRateNoteUa}
                      </div>
                    )}
                  </div>

                  {/* Stats at Preview Roll/Level */}
                  <div className="font-mono-num mt-3 flex flex-wrap gap-1.5 text-xs">
                    {summarizeStatBlockUa(previewStats).map((st) => (
                      <span
                        key={st}
                        className="rounded border border-white/[0.07] bg-[#121418] px-2 py-0.5 text-[#eceef2]"
                      >
                        {st}
                      </span>
                    ))}
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-[#eceef2]/90">
                    <span className="text-[#6b7280]">Пасивка: </span>
                    {g.passiveUa}
                  </p>
                  {g.activeAbility && (
                    <p className="mt-1 text-xs leading-relaxed text-[#9ca3af]">
                      <span className="text-[#6b7280]">
                        Активка ({g.activeAbility.cooldownSec}с КД):{' '}
                      </span>
                      {g.activeAbility.descriptionUa}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-[#9ca3af]">
                    <span className="text-[#6b7280]">Кому підходить: </span>
                    {g.bestForUa}
                  </p>
                </div>

                <div className="mt-4 flex justify-end border-t border-white/[0.06] pt-3">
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
                    className="h-8 rounded-lg bg-[#eceef2] px-3.5 text-xs font-medium text-[#111214] hover:bg-white"
                  >
                    Приміряти у Слот {targetHeroIdx + 1} (Шмотка {targetGearIdx + 1})
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* HEROES DIRECTORY */}
      {category === 'heroes' && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredHeroes.map((h) => (
            <article
              key={h.id}
              className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#17191d] p-5"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${RARITY_DOT_COLOR[h.rarity]}`} />
                    <h3 className={`text-sm font-semibold ${RARITY_TEXT_COLOR[h.rarity]}`}>
                      {h.name}
                    </h3>
                    {h.awakenedName && (
                      <span className="inline-flex items-center gap-1 rounded bg-[#d4a44a]/15 px-2 py-0.5 text-[11px] font-medium text-[#ebd08c]">
                        <Sparkles size={11} strokeWidth={1.5} />
                        {h.awakenedName}
                      </span>
                    )}
                  </div>
                  <span className="rounded bg-[#22262f] px-2 py-0.5 text-[11px] text-[#eceef2]">
                    Tier {h.tier} · {ROLE_LABEL_UA[h.role]} · {ELEMENT_LABEL_UA[h.element]}
                  </span>
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-[#eceef2]/90">{h.summaryUa}</p>

                {h.awakenedBonus && (
                  <p className="mt-1.5 text-xs text-[#9ca3af]">
                    <span className="text-[#d4a44a]">Пробудження ({h.awakeningCostUa}): </span>
                    {h.awakenedBonus.noteUa}
                  </p>
                )}

                <div className="font-mono-num mt-3 flex flex-wrap gap-2 text-[11px] text-[#9ca3af]">
                  <span>База Lv.60: {h.baseAtkAt60} ATK</span>
                  <span>·</span>
                  <span>{h.baseHpAt60} HP</span>
                  <span>·</span>
                  <span>Крит {h.baseCritChancePct}%</span>
                  {h.bossDamageBonusPct > 0 && (
                    <>
                      <span>·</span>
                      <span className="text-[#ebd08c]">+{h.bossDamageBonusPct}% по босах</span>
                    </>
                  )}
                </div>

                <div className="mt-2 text-[11px] text-[#6b7280]">
                  Джерело: {h.dropSourceUa}
                </div>
              </div>

              <div className="mt-4 flex justify-end border-t border-white/[0.06] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    onQuickPutHeroInSlot(targetHeroIdx, h.id);
                    showFeedback(`Поставлено «${h.name}» у Слот ${targetHeroIdx + 1}`);
                  }}
                  className="h-8 rounded-lg bg-[#eceef2] px-3.5 text-xs font-medium text-[#111214] hover:bg-white"
                >
                  Поставити у Слот {targetHeroIdx + 1}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* CRESTS DIRECTORY */}
      {category === 'crests' && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredCrests.map((c) => (
            <article
              key={c.id}
              className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#17191d] p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${RARITY_DOT_COLOR[c.rarity]}`} />
                    <h3 className={`text-sm font-semibold ${RARITY_TEXT_COLOR[c.rarity]}`}>
                      {c.name}
                    </h3>
                    {c.aliasName && (
                      <span className="text-xs text-[#6b7280]">({c.aliasName})</span>
                    )}
                  </div>
                  <span className="font-mono-num text-xs text-[#9ca3af]">
                    {c.rarity} · {c.dropChancePct}% за рол
                  </span>
                </div>

                <div className="font-mono-num mt-3 flex flex-wrap gap-1.5 text-xs">
                  {summarizeStatBlockUa(c.stats).map((st) => (
                    <span
                      key={st}
                      className="rounded border border-white/[0.07] bg-[#121418] px-2 py-0.5 text-[#eceef2]"
                    >
                      {st}
                    </span>
                  ))}
                </div>

                <p className="mt-2.5 text-xs text-[#9ca3af]">{c.summaryUa}</p>
                <div className="mt-1.5 text-[11px] text-[#6b7280]">{c.dropSourceUa}</div>
              </div>

              <div className="mt-4 flex justify-end border-t border-white/[0.06] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    onQuickEquipToSquad({ kind: 'crest', heroIndex: targetHeroIdx }, c.id);
                    showFeedback(`Встановлено крест «${c.name}» у Слот ${targetHeroIdx + 1}`);
                  }}
                  className="h-8 rounded-lg bg-[#eceef2] px-3.5 text-xs font-medium text-[#111214] hover:bg-white"
                >
                  Одягнути у Слот {targetHeroIdx + 1}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* PETS DIRECTORY */}
      {category === 'pets' && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredPets.map((p) => (
            <article
              key={p.id}
              className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#17191d] p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${RARITY_DOT_COLOR[p.rarity]}`} />
                    <h3 className={`text-sm font-semibold ${RARITY_TEXT_COLOR[p.rarity]}`}>
                      {p.name}
                    </h3>
                    <span className="rounded bg-[#22262f] px-1.5 py-0.5 text-[11px] text-[#eceef2]">
                      Tier {p.tier}
                    </span>
                  </div>
                  <span className="text-xs text-[#9ca3af]">
                    {p.rarity} · {ROLE_LABEL_UA[p.role]}
                  </span>
                </div>

                <div className="mt-2.5 rounded-lg border border-white/[0.06] bg-[#121418] px-3 py-2 text-xs">
                  <div className="text-[#eceef2]">Звідки вилуплюється: {p.eggSourceUa}</div>
                  <div className="mt-0.5 text-[11px] text-[#9ca3af]">
                    Шанс: {p.dropChanceNoteUa}
                  </div>
                </div>

                <div className="font-mono-num mt-3 flex flex-wrap gap-1.5 text-xs">
                  {summarizeStatBlockUa(p.teamBuffs).map((st) => (
                    <span
                      key={st}
                      className="rounded border border-white/[0.07] bg-[#121418] px-2 py-0.5 text-[#eceef2]"
                    >
                      {st}
                    </span>
                  ))}
                </div>

                <p className="mt-2.5 text-xs text-[#9ca3af]">{p.summaryUa}</p>
                <p className="mt-1 text-xs text-[#6b7280]">
                  Активка ({p.activeSkill.intervalSec}с): {p.activeSkill.descriptionUa}
                </p>
              </div>

              <div className="mt-4 flex justify-end border-t border-white/[0.06] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    onQuickEquipToSquad({ kind: 'pet' }, p.id);
                    showFeedback(`Зроблено активним петом «${p.name}»`);
                  }}
                  className="h-8 rounded-lg bg-[#eceef2] px-3.5 text-xs font-medium text-[#111214] hover:bg-white"
                >
                  Зробити активним петом
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* PET AMULETS DIRECTORY */}
      {category === 'petAmulets' && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredAmulets.map((a) => (
            <article
              key={a.id}
              className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#17191d] p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${RARITY_DOT_COLOR[a.rarity]}`} />
                    <h3 className={`text-sm font-semibold ${RARITY_TEXT_COLOR[a.rarity]}`}>
                      {a.name}
                    </h3>
                  </div>
                  <span className="font-mono-num rounded bg-[#22262f] px-2 py-0.5 text-xs text-[#ebd08c]">
                    +{a.petStatMultiplierPct}% до статів пета
                  </span>
                </div>

                <div className="mt-2.5 rounded-lg border border-white/[0.06] bg-[#121418] px-3 py-2 text-xs text-[#eceef2]">
                  Де взяти: {a.dropSourceUa}
                </div>

                {summarizeStatBlockUa(a.teamModifiers).length > 0 && (
                  <div className="font-mono-num mt-3 flex flex-wrap gap-1.5 text-xs">
                    {summarizeStatBlockUa(a.teamModifiers).map((st) => (
                      <span
                        key={st}
                        className="rounded border border-white/[0.07] bg-[#121418] px-2 py-0.5 text-[#eceef2]"
                      >
                        {st} команді
                      </span>
                    ))}
                  </div>
                )}

                <p className="mt-2.5 text-xs text-[#9ca3af]">{a.summaryUa}</p>
              </div>

              <div className="mt-4 flex justify-end border-t border-white/[0.06] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    onQuickEquipToSquad({ kind: 'petAmulet' }, a.id);
                    showFeedback(`Одягнено амулет «${a.name}» на активного пета`);
                  }}
                  className="h-8 rounded-lg bg-[#eceef2] px-3.5 text-xs font-medium text-[#111214] hover:bg-white"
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
