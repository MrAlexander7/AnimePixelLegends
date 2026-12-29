import type { TeamUpDef } from '../types/game';

export interface NearMissTeamUpSuggestion {
  teamUp: TeamUpDef;
  presentHeroIds: string[];
  missingHeroIds: string[];
}

export interface ActiveTeamUpResolution {
  activeTeamUps: TeamUpDef[];
  perHeroWinningTeamUp: Record<string, TeamUpDef>;
  nearMissSuggestions: NearMissTeamUpSuggestion[];
}

function teamUpPriorityScore(bond: TeamUpDef): number {
  const atk = bond.bonusStats.atkPct ?? 0;
  const tieBreaker =
    (bond.damageReductionPct ?? 0) * 0.01 +
    (bond.bonusStats.specialDmgPct ?? 0) * 0.005 +
    (bond.bonusStats.critDmgPct ?? 0) * 0.005 +
    (bond.bonusStats.hpPct ?? 0) * 0.002;
  return atk + tieBreaker;
}

/**
 * Resolves active Team-Up bonds for a 4-hero squad.
 * Game rule:
 * - Works regardless of whether the required heroes are awakened or unawakened (matched by base heroId).
 * - If a single hero participates in multiple active Team-Ups simultaneously, ONLY the single
 *   active Team-Up with the highest ATK% bonus applies to that hero (Review Focus #1).
 */
export function resolveSquadTeamUps(
  squadHeroIds: (string | null)[],
  teamUps: TeamUpDef[],
): ActiveTeamUpResolution {
  const presentSet = new Set(
    squadHeroIds.filter((id): id is string => typeof id === 'string' && id.length > 0),
  );

  const activeTeamUps: TeamUpDef[] = [];
  const nearMissSuggestions: NearMissTeamUpSuggestion[] = [];

  for (const bond of teamUps) {
    if (bond.heroIds.length < 2) continue;
    const presentHeroIds = bond.heroIds.filter((id) => presentSet.has(id));
    const missingHeroIds = bond.heroIds.filter((id) => !presentSet.has(id));

    if (missingHeroIds.length === 0) {
      activeTeamUps.push(bond);
    } else if (presentHeroIds.length >= 1 && missingHeroIds.length === 1) {
      nearMissSuggestions.push({
        teamUp: bond,
        presentHeroIds,
        missingHeroIds,
      });
    }
  }

  activeTeamUps.sort((a, b) => teamUpPriorityScore(b) - teamUpPriorityScore(a));
  nearMissSuggestions.sort(
    (a, b) => (b.teamUp.bonusStats.atkPct ?? 0) - (a.teamUp.bonusStats.atkPct ?? 0),
  );

  const perHeroWinningTeamUp: Record<string, TeamUpDef> = {};
  for (const bond of activeTeamUps) {
    for (const heroId of bond.heroIds) {
      const existing = perHeroWinningTeamUp[heroId];
      if (!existing || teamUpPriorityScore(bond) > teamUpPriorityScore(existing)) {
        perHeroWinningTeamUp[heroId] = bond;
      }
    }
  }

  return {
    activeTeamUps,
    perHeroWinningTeamUp,
    nearMissSuggestions,
  };
}
