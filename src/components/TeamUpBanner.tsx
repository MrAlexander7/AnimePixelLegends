import { Link2, UserPlus } from 'lucide-react';
import type { SquadEvaluation } from '../engine/combatEngine';
import { localizeTeamUp, summarizeStatBlock, useI18n } from '../i18n';
import type { BossDef, GameCatalog, OwnedRoster, SquadLoadout } from '../types/game';

interface TeamUpBannerProps {
  squad: SquadLoadout;
  activeBoss: BossDef;
  ownedRoster: OwnedRoster;
  evaluation: SquadEvaluation;
  catalog: GameCatalog;
  onCompleteBondHero: (slotIndex: number, heroId: string) => void;
}

export function TeamUpBanner({
  squad,
  activeBoss,
  ownedRoster,
  evaluation,
  catalog,
  onCompleteBondHero,
}: TeamUpBannerProps) {
  const { locale, t } = useI18n();
  const { activeTeamUps, nearMissTeamUps } = evaluation;

  const eligibleNearMisses = nearMissTeamUps.filter((nm) => {
    if (!activeBoss.requiredCounterElement) return true;
    return nm.teamUp.heroIds.every((hid) => {
      const h = catalog.heroes.find((x) => x.id === hid);
      return h?.element === activeBoss.requiredCounterElement;
    });
  });

  const pickTargetSlotForPartner = (missingHeroId: string, bondHeroIds: string[]): number => {
    const emptyIdx = squad.heroes.findIndex((h) => h.heroId === null);
    if (emptyIdx !== -1) return emptyIdx;

    const partnerDef = catalog.heroes.find((h) => h.id === missingHeroId);
    const bondSet = new Set(bondHeroIds);
    const slotOrder = partnerDef?.role === 'Tank' ? [0, 1, 2, 3] : [3, 2, 1, 0];

    for (const idx of slotOrder) {
      const hid = squad.heroes[idx]?.heroId;
      if (hid && !bondSet.has(hid) && !evaluation.perHeroTeamUp[hid]) {
        return idx;
      }
    }
    for (const idx of slotOrder) {
      const hid = squad.heroes[idx]?.heroId;
      if (!hid || !bondSet.has(hid)) {
        return idx;
      }
    }
    return 3;
  };

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#14171E] px-5 py-3.5">
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F1F5F9]">
            <Link2 size={14} strokeWidth={1.6} aria-hidden="true" className="text-[#34D399]" />
            <span>
              {t.teamUpsHeader} ({activeTeamUps.length} {t.teamUpsActiveWord})
            </span>
          </span>

          {activeTeamUps.length === 0 ? (
            <span className="text-xs text-[#94A3B8]">{t.teamUpsNone}</span>
          ) : (
            activeTeamUps.map((bond) => {
              const pills = summarizeStatBlock(bond.bonusStats, locale);
              if (bond.damageReductionPct) {
                pills.push(`-${bond.damageReductionPct}% ${t.dmgTakenReduction}`);
              }
              const loc = localizeTeamUp(bond, locale);
              return (
                <div
                  key={bond.id}
                  className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-[#34D399]/30 bg-[#34D399]/[0.08] px-3 py-1 text-xs"
                >
                  <span className="font-semibold text-[#6EE7B7]">{bond.name}</span>
                  <span className="text-[#94A3B8]">({loc.subtitle})</span>
                  <span className="font-mono-num font-medium text-[#F1F5F9]">
                    {pills.join(' · ')}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* 1-Click Near-Miss Bond Completion Pills */}
        {eligibleNearMisses.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {eligibleNearMisses.slice(0, 2).map((nm) => {
              const missingId = nm.missingHeroIds[0];
              const missingHero = catalog.heroes.find((h) => h.id === missingId);
              if (!missingHero) return null;
              const targetSlot = pickTargetSlotForPartner(missingId, nm.teamUp.heroIds);
              const isOwned = Boolean(ownedRoster.heroes[missingId]?.owned);

              return (
                <button
                  key={nm.teamUp.id}
                  type="button"
                  onClick={() => onCompleteBondHero(targetSlot, missingId)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#F59E0B]/30 bg-[#1B1F28] px-3 py-1.5 text-xs font-medium text-[#FCD34D] transition-colors hover:border-[#F59E0B]/60 hover:bg-[#F59E0B]/10"
                >
                  <UserPlus size={13} strokeWidth={1.5} aria-hidden="true" />
                  <span>
                    {t.addHeroToBond} {missingHero.name} → {nm.teamUp.name} (+
                    {nm.teamUp.bonusStats.atkPct ?? 0}% ATK)
                  </span>
                  {isOwned && (
                    <span className="rounded bg-[#34D399]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#6EE7B7]">
                      {t.inBoxBadge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
