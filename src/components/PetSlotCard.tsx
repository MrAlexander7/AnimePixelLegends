import { useEffect, useState } from 'react';
import { Star, Sparkles } from 'lucide-react';
import type { SquadEvaluation } from '../engine/combatEngine';
import type { EquippedPet, GameCatalog, SlotTarget } from '../types/game';
import {
  formatCompactNumber,
  RARITY_DOT_COLOR,
  RARITY_TEXT_COLOR,
  summarizeStatBlockUa,
} from './uiHelpers';

interface PetSlotCardProps {
  pet: EquippedPet;
  evaluation: SquadEvaluation;
  catalog: GameCatalog;
  onUpdatePet: (patch: Partial<EquippedPet>) => void;
  onOpenSlotPicker: (target: SlotTarget) => void;
}

const PET_ROLL_PRESETS = [
  { grade: 'D', pct: 80 },
  { grade: 'C', pct: 90 },
  { grade: 'B', pct: 100 },
  { grade: 'A', pct: 112 },
  { grade: 'S', pct: 125 },
];

export function PetSlotCard({
  pet,
  evaluation,
  catalog,
  onUpdatePet,
  onOpenSlotPicker,
}: PetSlotCardProps) {
  const petDef = pet.petId ? catalog.pets.find((p) => p.id === pet.petId) : null;
  const amuletDef = pet.amulet?.amuletId
    ? catalog.petAmulets.find((a) => a.id === pet.amulet!.amuletId)
    : null;

  const [rollDraft, setRollDraft] = useState(String(pet.rollPercent));
  useEffect(() => {
    setRollDraft(String(pet.rollPercent));
  }, [pet.rollPercent]);

  return (
    <section className="rounded-2xl border border-[#263554] bg-[#131B2E] p-5 shadow-md">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          {/* Active Pet Picker Button */}
          <div className="flex-1">
            <div className="text-xs font-medium text-[#9FB0C7]">
              Активний Пет (5-й безсмертний слот команди)
            </div>
            <button
              type="button"
              onClick={() => onOpenSlotPicker({ kind: 'pet' })}
              className="mt-1.5 flex min-h-11 w-full items-center justify-between rounded-xl border border-[#263554] bg-[#0B101B] px-3.5 py-2.5 text-left transition-colors hover:border-[#F59E0B]/60"
            >
              <div className="flex min-w-0 items-center gap-2">
                {petDef ? (
                  <>
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${RARITY_DOT_COLOR[petDef.rarity]}`}
                    />
                    <span
                      className={`truncate text-sm font-semibold ${RARITY_TEXT_COLOR[petDef.rarity]}`}
                    >
                      {petDef.name}
                    </span>
                    <span className="rounded bg-[#1A2540] px-1.5 py-0.5 text-[11px] text-[#9FB0C7]">
                      {petDef.rarity}
                    </span>
                  </>
                ) : (
                  <span className="text-sm text-[#9FB0C7]">+ Вибрати активного Пета</span>
                )}
              </div>
              <span className="text-xs font-medium text-[#FCD34D]">Порівняти</span>
            </button>
          </div>

          {/* Pet Amulet / Charm Slot */}
          <div className="flex-1">
            <div className="text-xs font-medium text-[#9FB0C7]">
              Амулет на пета (Pet Charm — множить силу пета й бафає пачку)
            </div>
            <button
              type="button"
              onClick={() => onOpenSlotPicker({ kind: 'petAmulet' })}
              className="mt-1.5 flex min-h-11 w-full items-center justify-between rounded-xl border border-[#263554] bg-[#0B101B] px-3.5 py-2.5 text-left transition-colors hover:border-[#F59E0B]/60"
            >
              <div className="flex min-w-0 items-center gap-2">
                {amuletDef ? (
                  <>
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${RARITY_DOT_COLOR[amuletDef.rarity]}`}
                    />
                    <span
                      className={`truncate text-sm font-semibold ${RARITY_TEXT_COLOR[amuletDef.rarity]}`}
                    >
                      {amuletDef.name}
                    </span>
                    <span className="font-mono-num shrink-0 rounded bg-[#1A2540] px-1.5 py-0.5 text-[11px] text-[#F1F5F9]">
                      +{amuletDef.petStatMultiplierPct}% пету
                    </span>
                  </>
                ) : (
                  <span className="text-sm text-[#9FB0C7]">+ Одягнути Амулет на пета</span>
                )}
              </div>
              <span className="text-xs font-medium text-[#FCD34D]">Змінити</span>
            </button>
          </div>
        </div>

        {/* Pet Roll %, Stars, Shiny Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex min-h-11 items-center gap-1.5 rounded-xl border border-[#263554] bg-[#0B101B] px-3 py-1.5">
            <span className="text-xs text-[#9FB0C7]">Рол %:</span>
            <input
              aria-label="Рол пета у відсотках"
              type="number"
              min={75}
              max={125}
              value={rollDraft}
              onChange={(e) => {
                const raw = e.target.value;
                setRollDraft(raw);
                const num = Number(raw);
                if (raw !== '' && Number.isFinite(num) && num >= 75 && num <= 125) {
                  onUpdatePet({ rollPercent: Math.round(num) });
                }
              }}
              onBlur={() => {
                const num = Number(rollDraft);
                const clamped = Number.isFinite(num)
                  ? Math.max(75, Math.min(125, Math.round(num)))
                  : pet.rollPercent;
                onUpdatePet({ rollPercent: clamped });
                setRollDraft(String(clamped));
              }}
              className="font-mono-num w-12 bg-transparent text-xs font-semibold text-[#F1F5F9] focus:outline-none"
            />
            <div className="flex gap-1">
              {PET_ROLL_PRESETS.map((pr) => (
                <button
                  key={pr.grade}
                  type="button"
                  onClick={() => onUpdatePet({ rollPercent: pr.pct })}
                  className={`font-mono-num min-h-7 rounded px-1.5 text-[11px] font-semibold ${
                    Math.abs(pet.rollPercent - pr.pct) <= 2
                      ? 'bg-[#F59E0B] text-[#0B101B]'
                      : 'text-[#9FB0C7] hover:text-[#F1F5F9]'
                  }`}
                >
                  {pr.grade}
                </button>
              ))}
            </div>
          </div>

          <label className="flex min-h-11 items-center gap-1.5 rounded-xl border border-[#263554] bg-[#0B101B] px-3 text-xs">
            <Star size={14} strokeWidth={1.5} aria-hidden="true" className="text-[#F59E0B]" />
            <select
              aria-label="Зірки пета"
              value={pet.stars}
              onChange={(e) => onUpdatePet({ stars: Number(e.target.value) })}
              className="font-mono-num bg-transparent font-semibold text-[#F1F5F9] focus:outline-none"
            >
              {[0, 1, 2, 3, 4, 5].map((st) => (
                <option key={st} value={st} className="bg-[#0B101B]">
                  {st}★ (+{st * 10}%)
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => onUpdatePet({ shiny: !pet.shiny })}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
              pet.shiny
                ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#FCD34D]'
                : 'border-[#263554] bg-[#0B101B] text-[#9FB0C7] hover:text-[#F1F5F9]'
            }`}
          >
            <Sparkles size={13} strokeWidth={1.5} aria-hidden="true" />
            <span>Shiny (+10%)</span>
          </button>

          <div className="font-mono-num flex min-h-11 items-center rounded-xl border border-[#263554] bg-[#0B101B] px-3.5 text-xs text-[#9FB0C7]">
            <span>
              Сила пета:{' '}
              <strong className="text-[#F1F5F9]">
                {(evaluation.petEffectivenessMult * 100).toFixed(0)}%
              </strong>{' '}
              ({formatCompactNumber(evaluation.petDps)}/с)
            </span>
          </div>
        </div>
      </div>

      {(petDef || amuletDef) && (
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 border-t border-[#263554] pt-3 text-xs text-[#9FB0C7]">
          {petDef && (
            <div>
              <span className="font-medium text-[#F1F5F9]">Базові бафи пета: </span>
              <span>{summarizeStatBlockUa(petDef.teamBuffs).join(' · ')}</span>
              <span className="font-medium text-[#F1F5F9]">
                {' '}
                · Активка ({petDef.activeSkill.intervalSec}с):{' '}
              </span>
              <span>{petDef.activeSkill.descriptionUa}</span>
            </div>
          )}
          {amuletDef && (
            <div>
              <span className="font-medium text-[#F1F5F9]">Бонус амулета команді: </span>
              <span>
                {summarizeStatBlockUa(amuletDef.teamModifiers).join(' · ') ||
                  `+${amuletDef.petStatMultiplierPct}% масштабування статів пета`}
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
