import { useState } from 'react';
import { ArrowRight, Compass, Layers, Shield, Swords } from 'lucide-react';
import {
  getElementLabel,
  localizeBlueprint,
  MODE_LABELS,
  useI18n,
} from '../i18n';
import type { ContentMode, GameCatalog } from '../types/game';
import { ELEMENT_BADGE_STYLE, RARITY_TEXT_COLOR } from './uiHelpers';

interface BlueprintsViewProps {
  catalog: GameCatalog;
  onLoadBlueprint: (blueprintId: string) => void;
}

export function BlueprintsView({ catalog, onLoadBlueprint }: BlueprintsViewProps) {
  const { locale, t } = useI18n();
  const blueprints = catalog.blueprints ?? [];
  const [modeFilter, setModeFilter] = useState<'ALL' | ContentMode>('ALL');

  const filtered =
    modeFilter === 'ALL'
      ? blueprints
      : blueprints.filter((b) => b.targetMode === modeFilter);

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-2xl border border-white/[0.08] bg-[#14171E] p-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">
              {t.blueprintsTitle}
            </h2>
            <p className="mt-1 text-sm text-[#94A3B8]">{t.blueprintsSubtitle}</p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['ALL', 'Story', 'Raid', 'ElementalRush', 'WorldBoss', 'ArenaPvP'] as const).map(
              (m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModeFilter(m)}
                  className={`min-h-10 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                    modeFilter === m
                      ? 'bg-[#F59E0B] text-[#0D0F13]'
                      : 'bg-[#1B1F28] text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {m === 'ALL'
                    ? `${t.allBlueprintsBtn} (${blueprints.length})`
                    : MODE_LABELS[locale][m]}
                </button>
              ),
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {filtered.map((bp) => {
          const heroDefs = bp.heroIds.map((id) => catalog.heroes.find((h) => h.id === id));
          const petDef = catalog.pets.find((p) => p.id === bp.petId);
          const loc = localizeBlueprint(bp, catalog, locale);

          return (
            <article
              key={bp.id}
              className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#14171E] p-5"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F59E0B]/12 px-2.5 py-1 text-xs font-semibold text-[#FCD34D]">
                    <Layers size={13} strokeWidth={1.5} aria-hidden="true" />
                    <span>{loc.stageTag}</span>
                  </span>
                  <span className="font-mono-num text-xs text-[#94A3B8]">
                    {MODE_LABELS[locale][bp.targetMode]} · {loc.recommendedPower}
                  </span>
                </div>

                <h3 className="font-display mt-2.5 text-base font-semibold text-[#F1F5F9]">
                  {loc.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">{loc.summary}</p>

                {/* Front-2 / Back-2 Formation Preview */}
                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="rounded-xl border border-white/[0.06] bg-[#0D0F13] p-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#FCD34D]">
                      <Shield size={12} strokeWidth={1.5} aria-hidden="true" />
                      <span>{t.frontRowShort}</span>
                    </div>
                    <div className="mt-1.5 flex flex-col gap-1">
                      {[0, 1].map((idx) => {
                        const h = heroDefs[idx];
                        return (
                          <div
                            key={idx}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <span
                              className={`truncate font-medium ${
                                h ? RARITY_TEXT_COLOR[h.rarity] : 'text-[#94A3B8]'
                              }`}
                            >
                              {idx + 1}.{' '}
                              {bp.awakenedFlags[idx] && h?.awakenedName
                                ? h.awakenedName
                                : h?.name}
                            </span>
                            {h && (
                              <span
                                className={`rounded border px-1.5 py-0.5 text-[10px] ${ELEMENT_BADGE_STYLE[h.element]}`}
                              >
                                {getElementLabel(h.element, locale)}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/[0.06] bg-[#0D0F13] p-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#38BDF8]">
                      <Swords size={12} strokeWidth={1.5} aria-hidden="true" />
                      <span>{t.backRowShort}</span>
                    </div>
                    <div className="mt-1.5 flex flex-col gap-1">
                      {[2, 3].map((idx) => {
                        const h = heroDefs[idx];
                        return (
                          <div
                            key={idx}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <span
                              className={`truncate font-medium ${
                                h ? RARITY_TEXT_COLOR[h.rarity] : 'text-[#94A3B8]'
                              }`}
                            >
                              {idx + 1}.{' '}
                              {bp.awakenedFlags[idx] && h?.awakenedName
                                ? h.awakenedName
                                : h?.name}
                            </span>
                            {h && (
                              <span
                                className={`rounded border px-1.5 py-0.5 text-[10px] ${ELEMENT_BADGE_STYLE[h.element]}`}
                              >
                                {getElementLabel(h.element, locale)}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Substitutions & Roadmap */}
                <div className="mt-3 rounded-xl border border-white/[0.06] bg-[#0D0F13] p-3 text-xs">
                  <div className="font-semibold text-[#F1F5F9]">
                    {t.activePetShort}{' '}
                    <span className="text-[#FCD34D]">{petDef?.name ?? bp.petId}</span>
                  </div>
                  {loc.substitutions.map((sub) => (
                    <p key={sub} className="mt-1 text-[#94A3B8]">
                      · {sub}
                    </p>
                  ))}
                  <div className="mt-2.5 border-t border-white/[0.07] pt-2">
                    <div className="flex items-center gap-1 font-semibold text-[#6EE7B7]">
                      <Compass size={12} strokeWidth={1.5} aria-hidden="true" />
                      <span>{t.roadmapHeading}</span>
                    </div>
                    <ol className="mt-1 flex flex-col gap-0.5 text-[#94A3B8]">
                      {loc.roadmapSteps.map((st, idx) => (
                        <li key={st}>
                          {idx + 1}. {st}
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex justify-end border-t border-white/[0.07] pt-4">
                <button
                  type="button"
                  onClick={() => onLoadBlueprint(bp.id)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#F59E0B] px-5 text-xs font-bold text-[#0D0F13] transition-colors hover:bg-[#FBBF24]"
                >
                  <span>{t.loadBlueprintBtn}</span>
                  <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
