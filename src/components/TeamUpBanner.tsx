import { Link2, UserPlus } from 'lucide-react';
import type { SquadEvaluation } from '../engine/combatEngine';
import type { GameCatalog, SquadLoadout } from '../types/game';
import { summarizeStatBlockUa } from './uiHelpers';

interface TeamUpBannerProps {
  squad: SquadLoadout;
  evaluation: SquadEvaluation;
  catalog: GameCatalog;
  onCompleteBondHero: (slotIndex: number, heroId: string) => void;
}

export function TeamUpBanner({
  squad,
  evaluation,
  catalog,
  onCompleteBondHero,
}: TeamUpBannerProps) {
  const { activeTeamUps, nearMissTeamUps } = evaluation;

  const pickTargetSlotForPartner = (missingHeroId: string, bondHeroIds: string[]): number => {
    const emptyIdx = squad.heroes.findIndex((h) => h.heroId === null);
    if (emptyIdx !== -1) return emptyIdx;

    const partnerDef = catalog.heroes.find((h) => h.id === missingHeroId);
    const bondSet = new Set(bondHeroIds);
    // Prefer replacing a slot whose hero is not part of this bond and not part of an already active bond
    for (const idx of partnerDef?.role === 'Tank' ? [0, 1, 2, 3] : [3, 2, 1, 0]) {
      const hid = squad.heroes[idx]?.heroId;
      if (hid && !bondSet.has(hid) && !evaluation.perHeroTeamUp[hid]) {
        return idx;
      }
    }
    return 3;
  };

  return (
    <section className="rounded-2xl border border-[#263554] bg-[#131B2E] px-5 py-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#F1F5F9]">
            <Link2 size={15} strokeWidth={1.5} aria-hidden="true" className="text-[#34D399]" />
            <span>Командні зв’язки Team-Ups ({activeTeamUps.length} активних)</span>
          </span>

          {activeTeamUps.length === 0 ? (
            <span className="text-xs text-[#9FB0C7]">
              Жодна з 26 зв’язок поки не активована — поєднайте пару героїв для бонусу +30%…+70% ATK
            </span>
          ) : (
            activeTeamUps.map((bond) => {
              const pills = summarizeStatBlockUa(bond.bonusStats);
              if (bond.damageReductionPct) {
                pills.push(`-${bond.damageReductionPct}% Вхідної шкоди`);
              }
              return (
                <div
                  key={bond.id}
                  className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-[#34D399]/40 bg-[#34D399]/10 px-3 py-1.5 text-xs"
                >
                  <span className="font-semibold text-[#6EE7B7]">{bond.name}</span>
                  <span className="text-[#9FB0C7]">({bond.nameUa})</span>
                  <span className="font-mono-num font-medium text-[#F1F5F9]">
                    {pills.join(' · ')}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* 1-Click Near-Miss Bond Completion Pills */}
        {nearMissTeamUps.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {nearMissTeamUps.slice(0, 2).map((nm) => {
              const missingId = nm.missingHeroIds[0];
              const missingHero = catalog.heroes.find((h) => h.id === missingId);
              if (!missingHero) return null;
              const targetSlot = pickTargetSlotForPartner(missingId, nm.teamUp.heroIds);

              return (
                <button
                  key={nm.teamUp.id}
                  type="button"
                  onClick={() => onCompleteBondHero(targetSlot, missingId)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#F59E0B]/40 bg-[#1A2540] px-3 py-1.5 text-xs font-medium text-[#FCD34D] transition-colors hover:border-[#F59E0B] hover:bg-[#F59E0B]/15"
                >
                  <UserPlus size={13} strokeWidth={1.5} aria-hidden="true" />
                  <span>
                    Додати {missingHero.name} → «{nm.teamUp.name}» (+
                    {nm.teamUp.bonusStats.atkPct ?? 0}% ATK)
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
