import { Clock, Shield, Crosshair, Flame, Activity } from 'lucide-react';
import type { SquadEvaluation } from '../engine/combatEngine';
import type { BossConfigOverrides } from '../store/useAppStore';
import type { BossDef, Element } from '../types/game';
import { ELEMENT_LABEL_UA, formatCompactNumber } from './uiHelpers';

interface BossEncounterBarProps {
  bosses: BossDef[];
  activeBossId: string;
  activeBoss: BossDef;
  bossOverrides: BossConfigOverrides;
  evaluation: SquadEvaluation;
  onSelectBoss: (bossId: string) => void;
  onUpdateOverrides: (patch: Partial<BossConfigOverrides>) => void;
}

const ELEMENTS: Element[] = ['Fire', 'Water', 'Nature', 'Light', 'Dark'];
const DURATIONS = [60, 120, 180];
const DIFFICULTIES: BossConfigOverrides['difficultyTier'][] = ['Normal', 'Nightmare', 'Abyss'];

const HERO_BAR_COLORS = ['bg-[#5c94d8]', 'bg-[#d4a44a]', 'bg-[#d96b5b]', 'bg-[#63b384]'];

export function BossEncounterBar({
  bosses,
  activeBossId,
  activeBoss,
  bossOverrides,
  evaluation,
  onSelectBoss,
  onUpdateOverrides,
}: BossEncounterBarProps) {
  const totalDps = Math.max(1, evaluation.teamSustainedDps);

  return (
    <section className="rounded-xl border border-white/[0.08] bg-[#17191d] p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-xs text-[#9ca3af]">
            <Crosshair size={16} strokeWidth={1.5} className="text-[#9ca3af]" />
            <span>Цільовий бос або рейд</span>
            <span className="text-[#6b7280]">·</span>
            <span className="text-[#9ca3af]">{activeBoss.categoryUa}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Вибір боса або рейду"
              value={activeBossId}
              onChange={(e) => onSelectBoss(e.target.value)}
              className="h-9 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-sm font-medium text-[#eceef2] focus:border-[#d4a44a] focus:outline-none"
            >
              {bosses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.nameUa}
                </option>
              ))}
            </select>

            <div className="flex items-center rounded-lg border border-white/[0.08] bg-[#111214] p-0.5">
              {DIFFICULTIES.map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => onUpdateOverrides({ difficultyTier: tier })}
                  className={`h-8 rounded-md px-2.5 text-xs font-medium transition-colors ${
                    bossOverrides.difficultyTier === tier
                      ? 'bg-[#232730] text-[#eceef2]'
                      : 'text-[#9ca3af] hover:text-[#eceef2]'
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>

            <select
              aria-label="Стихія боса"
              value={activeBoss.element}
              onChange={(e) => onUpdateOverrides({ element: e.target.value as Element })}
              className="h-9 rounded-lg border border-white/[0.08] bg-[#111214] px-2.5 text-xs text-[#eceef2] focus:border-[#d4a44a] focus:outline-none"
            >
              {ELEMENTS.map((el) => (
                <option key={el} value={el}>
                  Стихія: {ELEMENT_LABEL_UA[el]} ({el})
                </option>
              ))}
            </select>

            <div className="flex items-center rounded-lg border border-white/[0.08] bg-[#111214] p-0.5">
              {DURATIONS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onUpdateOverrides({ durationSec: sec })}
                  className={`font-mono-num h-8 rounded-md px-2.5 text-xs transition-colors ${
                    activeBoss.durationSec === sec
                      ? 'bg-[#232730] text-[#eceef2]'
                      : 'text-[#9ca3af] hover:text-[#eceef2]'
                  }`}
                >
                  {sec}с
                </button>
              ))}
            </div>
          </div>
          <p className="mt-0.5 text-xs text-[#9ca3af]">{activeBoss.mechanicsUa}</p>
        </div>

        <div className="text-xs text-[#9ca3af] lg:max-w-xs lg:text-right">
          <span className="text-[#6b7280]">Ключовий дроп боса: </span>
          <span className="text-[#eceef2]">{activeBoss.notableDropsUa}</span>
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg border border-white/[0.07] bg-[#121418] p-4">
          <div className="text-xs text-[#9ca3af]">Реальний урон за бій ({activeBoss.durationSec}с)</div>
          <div className="font-mono-num mt-1 text-2xl font-semibold text-[#d4a44a]">
            {formatCompactNumber(evaluation.practicalTotalBossDamage)}
          </div>
          <div className="mt-1 text-xs text-[#6b7280]">
            Ефективність реалізації: {Math.round(evaluation.practicalDamageFactor * 100)}%
          </div>
        </div>

        <div className="rounded-lg border border-white/[0.07] bg-[#121418] p-4">
          <div className="flex items-center gap-1.5 text-xs text-[#9ca3af]">
            <Activity size={14} strokeWidth={1.5} />
            <span>Командний DPS</span>
          </div>
          <div className="font-mono-num mt-1 text-2xl font-semibold text-[#eceef2]">
            {formatCompactNumber(evaluation.teamSustainedDps)}/с
          </div>
          <div className="mt-1 text-xs text-[#6b7280]">
            Вклад пета: {formatCompactNumber(evaluation.petDps)}/с
          </div>
        </div>

        <div className="rounded-lg border border-white/[0.07] bg-[#121418] p-4">
          <div className="flex items-center gap-1.5 text-xs text-[#9ca3af]">
            <Shield size={14} strokeWidth={1.5} />
            <span>Живучість фронту (EHP)</span>
          </div>
          <div className="font-mono-num mt-1 text-2xl font-semibold text-[#eceef2]">
            {formatCompactNumber(evaluation.frontlineEhp)}
          </div>
          <div className="mt-1 text-xs text-[#6b7280]">
            Броня боса: {Math.round(activeBoss.baseArmor * 100)}%
          </div>
        </div>

        <div className="rounded-lg border border-white/[0.07] bg-[#121418] p-4">
          <div className="flex items-center gap-1.5 text-xs text-[#9ca3af]">
            <Clock size={14} strokeWidth={1.5} />
            <span>Час життя фронтлайну</span>
          </div>
          <div
            className={`font-mono-num mt-1 text-2xl font-semibold ${
              evaluation.survivesFullFight ? 'text-[#5ec28b]' : 'text-[#e06c6c]'
            }`}
          >
            {Math.round(evaluation.expectedSurvivalSec)}с / {activeBoss.durationSec}с
          </div>
          <div className="mt-1 text-xs text-[#9ca3af]">
            {evaluation.survivesFullFight
              ? 'Танк витримує весь бій'
              : 'Танк падає раніше — втрата урону'}
          </div>
        </div>
      </div>

      {/* Team Damage Share Bar + Active Debuffs */}
      <div className="mt-4 flex flex-col gap-3 border-t border-white/[0.06] pt-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs text-[#9ca3af]">
            <span>Частка урону по героях та пету</span>
          </div>
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#111214]">
            {evaluation.heroBreakdowns.map((hb, idx) => {
              const pct = (hb.sustainedDps / totalDps) * 100;
              if (pct <= 0.2) return null;
              return (
                <div
                  key={hb.slotIndex}
                  style={{ width: `${pct}%` }}
                  title={`${hb.displayName}: ${pct.toFixed(1)}%`}
                  className={`${HERO_BAR_COLORS[idx]} transition-[opacity]`}
                />
              );
            })}
            {evaluation.petDps > 0 && (
              <div
                style={{ width: `${(evaluation.petDps / totalDps) * 100}%` }}
                title={`Пет: ${((evaluation.petDps / totalDps) * 100).toFixed(1)}%`}
                className="bg-[#a474db]"
              />
            )}
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-[#9ca3af]">
            {evaluation.heroBreakdowns.map((hb, idx) =>
              hb.heroId ? (
                <span key={hb.slotIndex} className="inline-flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${HERO_BAR_COLORS[idx]}`} />
                  <span>{hb.displayName}</span>
                  <span className="font-mono-num text-[#6b7280]">
                    {((hb.sustainedDps / totalDps) * 100).toFixed(0)}%
                  </span>
                </span>
              ) : null,
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.07] bg-[#121418] px-2.5 py-1 text-[#9ca3af]">
            <Flame size={14} strokeWidth={1.5} />
            <span>Burn:</span>
            <span className="font-mono-num text-[#eceef2]">
              {Math.round(evaluation.statusUptimes.burn * 100)}%
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.07] bg-[#121418] px-2.5 py-1 text-[#9ca3af]">
            <span>Bleed:</span>
            <span className="font-mono-num text-[#eceef2]">
              {Math.round(evaluation.statusUptimes.bleed * 100)}%
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.07] bg-[#121418] px-2.5 py-1 text-[#9ca3af]">
            <span>Armor Break:</span>
            <span className="font-mono-num text-[#eceef2]">
              {evaluation.statusUptimes.armorBreakPct}% ({Math.round(evaluation.statusUptimes.armorBreakUptime * 100)}% бою)
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.07] bg-[#121418] px-2.5 py-1 text-[#9ca3af]">
            <span>Контроль боса:</span>
            <span className="font-mono-num text-[#eceef2]">
              {Math.round(evaluation.statusUptimes.control * 100)}%
            </span>
          </span>
        </div>
      </div>
    </section>
  );
}
