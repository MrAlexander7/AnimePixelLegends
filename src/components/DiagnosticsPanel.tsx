import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  MapPin,
  TrendingUp,
} from 'lucide-react';
import type { DiagnosticFinding, SquadUpgradeTip } from '../engine/advisorEngine';
import { useI18n } from '../i18n';
import type { SlotTarget } from '../types/game';
import { formatSignedPct } from './uiHelpers';

interface DiagnosticsPanelProps {
  findings: DiagnosticFinding[];
  topUpgrades: SquadUpgradeTip[];
  onApplyReplacement: (target: SlotTarget, entityId: string) => void;
  onOpenSlotPicker: (target: SlotTarget) => void;
}

type TabKey = 'all' | `hero-${number}` | 'squad';

function findingTabKey(f: DiagnosticFinding): TabKey {
  const t = f.slotTarget;
  return t.kind === 'gear' || t.kind === 'crest' ? `hero-${t.heroIndex}` : 'squad';
}

export function DiagnosticsPanel({
  findings,
  topUpgrades,
  onApplyReplacement,
  onOpenSlotPicker,
}: DiagnosticsPanelProps) {
  const { t } = useI18n();
  const [tab, setTab] = useState<TabKey>('all');
  const [expandedAll, setExpandedAll] = useState(false);

  const stripTips = topUpgrades.slice(0, 3);
  if (findings.length === 0) {
    return (
      <section className="rounded-2xl border border-white/[0.08] bg-[#14171E] px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 text-sm font-medium text-[#F1F5F9]">
            <CheckCircle2
              size={17}
              strokeWidth={1.75}
              aria-hidden="true"
              className="text-[#34D399]"
            />
            <span>{t.noConflictsMsg}</span>
          </div>
          <span className="text-xs text-[#94A3B8]">{t.clickSlotHint}</span>
        </div>
        {stripTips.length > 0 && (
          <div className="mt-3 grid grid-cols-1 gap-2 border-t border-white/[0.07] pt-3 md:grid-cols-3">
            {stripTips.map((tip) => (
              <div
                key={tip.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-[#0D0F13] px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="truncate font-semibold text-[#F1F5F9]">
                    {tip.titleUa}
                  </div>
                  <div className="truncate text-[11px] text-[#94A3B8]">
                    {tip.detailUa}
                  </div>
                </div>
                <span className="font-mono-num shrink-0 font-semibold text-[#34D399]">
                  {formatSignedPct(tip.gainPct)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  const groups = new Map<TabKey, { label: string; count: number }>();
  for (const f of findings) {
    const key = findingTabKey(f);
    const label =
      key === 'squad'
        ? t.tabSquad
        : `${Number(key.slice(5)) + 1}. ${f.heroNameUa ?? t.tabHeroFallback}`;
    const cur = groups.get(key);
    groups.set(key, { label, count: (cur?.count ?? 0) + 1 });
  }
  const orderedGroups = [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  const activeTab: TabKey = tab === 'all' || groups.has(tab) ? tab : 'all';
  const filteredFindings =
    activeTab === 'all' ? findings : findings.filter((f) => findingTabKey(f) === activeTab);

  // Progressive disclosure in 'all' tab: ALWAYS show all critical/warning items, cap extra 'tip' cards past 4
  const urgentFindings = filteredFindings.filter((f) => f.severity !== 'tip');
  const tipFindings = filteredFindings.filter((f) => f.severity === 'tip');
  const shouldCap = activeTab === 'all' && !expandedAll && tipFindings.length > Math.max(0, 4 - urgentFindings.length);
  const visibleFindings = shouldCap
    ? [...urgentFindings, ...tipFindings.slice(0, Math.max(2, 4 - urgentFindings.length))]
    : filteredFindings;
  const hiddenCount = filteredFindings.length - visibleFindings.length;

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#14171E] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertTriangle
            size={16}
            strokeWidth={1.75}
            aria-hidden="true"
            className="text-[#F59E0B]"
          />
          <h2 className="font-display text-sm font-semibold text-[#F1F5F9]">
            {t.advisorTitle} ({findings.length})
          </h2>
        </div>
        <span className="text-xs text-[#94A3B8]">{t.advisorSub}</span>
      </div>

      <div
        role="tablist"
        aria-label={t.advisorFilterAria}
        className="mt-3 flex flex-wrap gap-1.5"
      >
        {([['all', { label: t.tabAll, count: findings.length }], ...orderedGroups] as [
          TabKey,
          { label: string; count: number },
        ][]).map(([key, g]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={activeTab === key}
            onClick={() => setTab(key)}
            className={`min-h-9 rounded-lg px-3 text-xs font-semibold transition-colors ${
              activeTab === key
                ? 'bg-[#F59E0B] text-[#0D0F13]'
                : 'bg-[#1B1F28] text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            {g.label} ({g.count})
          </button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 xl:grid-cols-2">
        {visibleFindings.map((f) => {
          const borderAccent =
            f.severity === 'critical'
              ? 'border-[#FB7185]/40'
              : f.severity === 'warning'
                ? 'border-[#F59E0B]/35'
                : 'border-white/[0.07]';

          const badgeText =
            f.severity === 'critical'
              ? t.sevCritical
              : f.severity === 'warning'
                ? t.sevWarning
                : t.sevTip;

          const badgeColor =
            f.severity === 'critical'
              ? 'text-[#FDA4AF]'
              : f.severity === 'warning'
                ? 'text-[#FCD34D]'
                : 'text-[#94A3B8]';

          return (
            <div
              key={f.id}
              className={`flex flex-col justify-between rounded-xl border ${borderAccent} bg-[#0D0F13] p-4`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-semibold ${badgeColor}`}>
                    {badgeText}
                  </span>
                  {!f.id.startsWith('mispositioned-frontline-') &&
                    !f.id.startsWith('ineligible-element-') && (
                      <button
                        type="button"
                        onClick={() => onOpenSlotPicker(f.slotTarget)}
                        className="text-xs font-medium text-[#94A3B8] underline-offset-2 hover:text-[#F1F5F9] hover:underline"
                      >
                        {t.allSlotOptions}
                      </button>
                    )}
                </div>
                <div className="mt-1 text-sm font-semibold text-[#F1F5F9]">
                  {f.titleUa}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                  {f.reasonUa}
                </p>
              </div>

              {f.replacements.length > 0 && (
                <div className="mt-3 flex flex-col gap-2 border-t border-white/[0.07] pt-3">
                  {f.replacements.map((rep) => (
                    <div
                      key={rep.entityId}
                      className="flex flex-col gap-2 rounded-xl border border-white/[0.06] bg-[#14171E] p-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-[#F1F5F9]">
                            {rep.name}
                          </span>
                          {rep.ownedCopies !== undefined && (
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                rep.ownedCopies > 0
                                  ? 'bg-[#34D399]/15 text-[#6EE7B7]'
                                  : 'bg-[#1B1F28] text-[#94A3B8]'
                              }`}
                            >
                              {rep.ownedCopies > 0 ? t.ownedBadge : t.notInBoxBadge}
                            </span>
                          )}
                          <span className="rounded bg-[#1B1F28] px-1.5 py-0.5 text-[11px] text-[#94A3B8]">
                            {rep.labelUa}
                          </span>
                          <span className="font-mono-num text-xs font-semibold text-[#34D399]">
                            {formatSignedPct(rep.impactDeltaPct)} {t.damageWord}
                          </span>
                          {Math.abs(rep.ehpDeltaPct) >= 3 && (
                            <span className="font-mono-num text-xs text-[#94A3B8]">
                              ({formatSignedPct(rep.ehpDeltaPct)} EHP)
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-1 text-[11px] text-[#94A3B8]">
                          <MapPin
                            size={12}
                            strokeWidth={1.5}
                            aria-hidden="true"
                            className="shrink-0 text-[#F59E0B]"
                          />
                          <span className="truncate">
                            {t.whereToGet} {rep.dropSourceUa}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        aria-label={`${t.replaceWith} ${rep.name}`}
                        onClick={() => onApplyReplacement(f.slotTarget, rep.entityId)}
                        className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#F59E0B] px-3.5 text-xs font-bold text-[#0D0F13] transition-colors hover:bg-[#FBBF24]"
                      >
                        <span>
                          {t.replaceWith} {rep.name}
                        </span>
                        <ArrowRight size={13} strokeWidth={2} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {activeTab === 'all' && (hiddenCount > 0 || expandedAll) && (
        <div className="mt-3 flex justify-center">
          <button
            type="button"
            onClick={() => setExpandedAll((v) => !v)}
            className="min-h-9 rounded-xl border border-white/[0.08] bg-[#1B1F28] px-4 text-xs font-medium text-[#CBD5E1] transition-colors hover:text-[#F1F5F9]"
          >
            {expandedAll
              ? t.collapseFindings
              : `${t.showAllFindings} (+${hiddenCount})`}
          </button>
        </div>
      )}

      {topUpgrades.length > 0 && (
        <div className="mt-4 border-t border-white/[0.07] pt-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#94A3B8]">
            <TrendingUp size={14} strokeWidth={1.5} aria-hidden="true" />
            <span>{t.topUpgradesHeader}</span>
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
            {topUpgrades.slice(0, 6).map((tip) => (
              <div
                key={tip.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#0D0F13] px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="truncate font-semibold text-[#F1F5F9]">
                    {tip.titleUa}
                  </div>
                  <div className="truncate text-[11px] text-[#94A3B8]">
                    {tip.detailUa}
                  </div>
                </div>
                <span className="font-mono-num shrink-0 font-semibold text-[#34D399]">
                  {formatSignedPct(tip.gainPct)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
