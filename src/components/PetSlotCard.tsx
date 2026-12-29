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
    <section className="rounded-xl border border-white/[0.08] bg-[#17191d] p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          {/* Active Pet Picker Button */}
          <div className="flex-1">
            <div className="text-xs text-[#9ca3af]">Активний Пет (5-й безсмертний слот команди)</div>
            <button
              type="button"
              onClick={() => onOpenSlotPicker({ kind: 'pet' })}
              className="mt-1.5 flex w-full items-center justify-between rounded-lg border border-white/[0.1] bg-[#111214] px-3.5 py-2.5 text-left transition-colors hover:border-white/[0.2]"
            >
              <div className="flex min-w-0 items-center gap-2">
                {petDef ? (
                  <>
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${RARITY_DOT_COLOR[petDef.rarity]}`}
                    />
                    <span className={`truncate text-sm font-medium ${RARITY_TEXT_COLOR[petDef.rarity]}`}>
                      {petDef.name}
                    </span>
                    <span className="rounded bg-[#1d2026] px-1.5 py-0.5 text-[11px] text-[#9ca3af]">
                      {petDef.rarity}
                    </span>
                  </>
                ) : (
                  <span className="text-sm text-[#9ca3af]">+ Вибрати активного Пета</span>
                )}
              </div>
              <span className="text-xs text-[#9ca3af]">Порівняти імпакт</span>
            </button>
          </div>

          {/* Pet Amulet / Charm Slot */}
          <div className="flex-1">
            <div className="text-xs text-[#9ca3af]">
              Амулет на пета (Pet Charm — множить силу пета й бафає пачку)
            </div>
            <button
              type="button"
              onClick={() => onOpenSlotPicker({ kind: 'petAmulet' })}
              className="mt-1.5 flex w-full items-center justify-between rounded-lg border border-white/[0.1] bg-[#111214] px-3.5 py-2.5 text-left transition-colors hover:border-white/[0.2]"
            >
              <div className="flex min-w-0 items-center gap-2">
                {amuletDef ? (
                  <>
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${RARITY_DOT_COLOR[amuletDef.rarity]}`}
                    />
                    <span
                      className={`truncate text-sm font-medium ${RARITY_TEXT_COLOR[amuletDef.rarity]}`}
                    >
                      {amuletDef.name}
                    </span>
                    <span className="font-mono-num shrink-0 rounded bg-[#1d2026] px-1.5 py-0.5 text-[11px] text-[#eceef2]">
                      +{amuletDef.petStatMultiplierPct}% пету
                    </span>
                  </>
                ) : (
                  <span className="text-sm text-[#9ca3af]">+ Одягнути Амулет на пета</span>
                )}
              </div>
              <span className="text-xs text-[#9ca3af]">Змінити</span>
            </button>
          </div>
        </div>

        {/* Pet Roll %, Stars, Shiny Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 rounded-lg border border-white/[0.07] bg-[#121418] px-2.5 py-1.5">
            <span className="text-xs text-[#6b7280]">Рол %:</span>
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
              className="font-mono-num w-12 bg-transparent text-xs font-medium text-[#eceef2] focus:outline-none"
            />
            <div className="flex gap-0.5">
              {PET_ROLL_PRESETS.map((pr) => (
                <button
                  key={pr.grade}
                  type="button"
                  onClick={() => onUpdatePet({ rollPercent: pr.pct })}
                  className={`font-mono-num rounded px-1.5 py-0.5 text-[11px] ${
                    Math.abs(pet.rollPercent - pr.pct) <= 2
                      ? 'bg-[#232730] text-[#eceef2]'
                      : 'text-[#6b7280] hover:text-[#eceef2]'
                  }`}
                >
                  {pr.grade}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-1.5 rounded-lg border border-white/[0.07] bg-[#121418] px-2.5 py-1.5 text-xs">
            <Star size={13} strokeWidth={1.5} className="text-[#d4a44a]" />
            <select
              aria-label="Зірки пета"
              value={pet.stars}
              onChange={(e) => onUpdatePet({ stars: Number(e.target.value) })}
              className="font-mono-num bg-transparent font-medium text-[#eceef2] focus:outline-none"
            >
              {[0, 1, 2, 3, 4, 5].map((st) => (
                <option key={st} value={st} className="bg-[#111214]">
                  {st}★ (+{st * 10}%)
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => onUpdatePet({ shiny: !pet.shiny })}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
              pet.shiny
                ? 'border-[#d4a44a]/50 bg-[#d4a44a]/10 text-[#ebd08c]'
                : 'border-white/[0.07] bg-[#121418] text-[#9ca3af] hover:text-[#eceef2]'
            }`}
          >
            <Sparkles size={13} strokeWidth={1.5} />
            <span>Shiny (+10%)</span>
          </button>

          <div className="font-mono-num rounded-lg border border-white/[0.07] bg-[#121418] px-3 py-1.5 text-xs text-[#9ca3af]">
            Сила пета:{' '}
            <span className="font-medium text-[#eceef2]">
              {(evaluation.petEffectivenessMult * 100).toFixed(0)}%
            </span>{' '}
            ({formatCompactNumber(evaluation.petDps)}/с)
          </div>
        </div>
      </div>

      {(petDef || amuletDef) && (
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 border-t border-white/[0.06] pt-3 text-xs text-[#9ca3af]">
          {petDef && (
            <div>
              <span className="text-[#6b7280]">Базові бафи пета: </span>
              <span>{summarizeStatBlockUa(petDef.teamBuffs).join(' · ')}</span>
              <span className="text-[#6b7280]"> · Активка ({petDef.activeSkill.intervalSec}с): </span>
              <span>{petDef.activeSkill.descriptionUa}</span>
            </div>
          )}
          {amuletDef && (
            <div>
              <span className="text-[#6b7280]">Бонус амулета команді: </span>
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
