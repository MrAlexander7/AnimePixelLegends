import { describe, expect, it } from 'vitest';
import { DEFAULT_CATALOG } from '../../data';
import type { TeamUpDef } from '../../types/game';
import { resolveSquadTeamUps } from '../teamUpEngine';

describe('teamUpEngine', () => {
  const teamUps = DEFAULT_CATALOG.teamUps ?? [];

  it('activates Duo and Trio Team-Ups regardless of slot position and suggests near-misses', () => {
    const resDuo = resolveSquadTeamUps(
      ['pure-white-devil', 'soul-king', 'sorcerer-king', null],
      teamUps,
    );

    expect(resDuo.activeTeamUps.map((t) => t.id)).toContain('supreme-being-and-overseer');
    expect(resDuo.perHeroWinningTeamUp['pure-white-devil']?.id).toBe('supreme-being-and-overseer');
    expect(resDuo.perHeroWinningTeamUp['sorcerer-king']?.id).toBe('supreme-being-and-overseer');
    expect(resDuo.perHeroWinningTeamUp['soul-king']).toBeUndefined();

    const resTrio = resolveSquadTeamUps(
      ['black-leg-cook', 'masked-sovereign', 'rubber-pirate', 'three-sword-swordsman'],
      teamUps,
    );
    expect(resTrio.activeTeamUps.map((t) => t.id)).toContain('monster-trio');
    expect(resTrio.perHeroWinningTeamUp['rubber-pirate']?.id).toBe('monster-trio');
    // Masked Sovereign is missing Mask Maker -> nearMissSuggestions includes mask-and-maker
    const maskNearMiss = resTrio.nearMissSuggestions.find(
      (n) => n.teamUp.id === 'mask-and-maker',
    );
    expect(maskNearMiss).toBeDefined();
    expect(maskNearMiss?.missingHeroIds).toEqual(['mask-maker']);
  });

  it('grants a shared hero ONLY the single active Team-Up with the highest atkPct when overlapping (Review Focus #1)', () => {
    const overlappingTeamUps: TeamUpDef[] = [
      {
        id: 'bond-low',
        name: 'Low Bond',
        nameUa: 'Слабша зв’язка',
        heroIds: ['soul-king', 'krampus'],
        rarityLabel: 'Test',
        bonusStats: { atkPct: 30, specialDmgPct: 25 },
        summaryUa: '+30% ATK',
      },
      {
        id: 'bond-high',
        name: 'High Bond',
        nameUa: 'Сильніша зв’язка',
        heroIds: ['soul-king', 'masked-sovereign'],
        rarityLabel: 'Test',
        bonusStats: { atkPct: 65, critDmgPct: 40 },
        summaryUa: '+65% ATK',
      },
    ];

    const res = resolveSquadTeamUps(
      ['soul-king', 'krampus', 'masked-sovereign', null],
      overlappingTeamUps,
    );

    // Both bonds are active across the squad...
    expect(res.activeTeamUps.length).toBe(2);
    // ...but Soul King receives ONLY bond-high (+65% ATK), while Krampus receives bond-low (+30% ATK)
    expect(res.perHeroWinningTeamUp['soul-king']?.id).toBe('bond-high');
    expect(res.perHeroWinningTeamUp['krampus']?.id).toBe('bond-low');
    expect(res.perHeroWinningTeamUp['masked-sovereign']?.id).toBe('bond-high');
  });
});
