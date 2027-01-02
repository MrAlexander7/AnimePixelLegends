import { useEffect, useState } from 'react';
import { Sparkles, Star } from 'lucide-react';
import type { SquadEvaluation } from '../engine/combatEngine';
import { localizePet, summarizeStatBlock, useI18n } from '../i18n';
import type { EquippedPet, GameCatalog, SlotTarget } from '../types/game';
import {
  formatCompactNumber,
  RARITY_DOT_COLOR,
  RARITY_TEXT_COLOR,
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
  const { locale, t } = useI18n();
  const petDef = pet.petId ? catalog.pets.find((p) => p.id === pet.petId) : null;
  const amuletDef = pet.amulet?.amuletId
    ? catalog.petAmulets.find((a) => a.id === pet.amulet!.amuletId)
    : null;
  const petLoc = petDef ? localizePet(petDef, locale) : null;

  const [rollDraft, setRollDraft] = useState(String(pet.rollPercent));
  useEffect(() => {
    setRollDraft(String(pet.rollPercent));
  }, [pet.rollPercent]);

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#14171E] p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          {/* Active Pet Picker Button */}
          <div className="flex-1">
            <div className="text-xs font-medium text-[#94A3B8]">{t.activePetLabel}</div>
            <button
              type="button"
              onClick={() => onOpenSlotPicker({ kind: 'pet' })}
              className="mt-1.5 flex min-h-11 w-full items-center justify-between rounded-xl border border-white/[0.08] bg-[#0D0F13] px-3.5 py-2 text-left transition-colors hover:border-[#F59E0B]/50"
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
                    <span className="rounded bg-[#1B1F28] px-1.5 py-0.5 text-[11px] text-[#94A3B8]">
                      {petDef.rarity}
                    </span>
                  </>
                ) : (
                  <span className="text-sm text-[#94A3B8]">{t.selectPetPrompt}</span>
                )}
              </div>
              <span className="text-xs font-medium text-[#FCD34D]">{t.compareBtn}</span>
            </button>
          </div>

          {/* Pet Amulet / Charm Slot */}
          <div className="flex-1">
            <div className="text-xs font-medium text-[#94A3B8]">{t.petAmuletLabel}</div>
            <button
              type="button"
              onClick={() => onOpenSlotPicker({ kind: 'petAmulet' })}
              className="mt-1.5 flex min-h-11 w-full items-center justify-between rounded-xl border border-white/[0.08] bg-[#0D0F13] px-3.5 py-2 text-left transition-colors hover:border-[#F59E0B]/50"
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
                    <span className="font-mono-num shrink-0 rounded bg-[#1B1F28] px-1.5 py-0.5 text-[11px] text-[#CBD5E1]">
                      +{amuletDef.petStatMultiplierPct}% {t.toPetSuffix}
                    </span>
                  </>
                ) : (
                  <span className="text-sm text-[#94A3B8]">{t.equipAmuletPrompt}</span>
                )}
              </div>
              <span className="text-xs font-medium text-[#FCD34D]">{t.changeBtn}</span>
            </button>
          </div>
        </div>

        {/* Pet Roll %, Stars, Shiny Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex min-h-11 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0D0F13] px-3 py-1.5">
            <span className="text-xs text-[#94A3B8]">{t.petRollLabel}</span>
            <input
              aria-label={t.petRollAria}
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
                      ? 'bg-[#F59E0B] text-[#0D0F13]'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {pr.grade}
                </button>
              ))}
            </div>
          </div>

          <label className="flex min-h-11 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0D0F13] px-3 text-xs">
            <Star size={13} strokeWidth={1.5} aria-hidden="true" className="text-[#F59E0B]" />
            <select
              aria-label={t.petStarsAria}
              value={pet.stars}
              onChange={(e) => onUpdatePet({ stars: Number(e.target.value) })}
              className="font-mono-num bg-transparent font-semibold text-[#F1F5F9] focus:outline-none"
            >
              {[0, 1, 2, 3, 4, 5].map((st) => (
                <option key={st} value={st} className="bg-[#0D0F13]">
                  {st}★ (+{st * 10}%)
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => onUpdatePet({ shiny: !pet.shiny })}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
              pet.shiny
                ? 'border-[#F59E0B]/60 bg-[#F59E0B]/15 text-[#FCD34D]'
                : 'border-white/[0.08] bg-[#0D0F13] text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            <Sparkles size={13} strokeWidth={1.5} aria-hidden="true" />
            <span>Shiny (+10%)</span>
          </button>

          <div className="font-mono-num flex min-h-11 items-center rounded-xl border border-white/[0.08] bg-[#0D0F13] px-3 text-xs text-[#94A3B8]">
            <span>
              {t.petPowerPrefix}{' '}
              <strong className="text-[#F1F5F9]">
                {(evaluation.petEffectivenessMult * 100).toFixed(0)}%
              </strong>{' '}
              ({formatCompactNumber(evaluation.petDps)}
              {t.perSecUnit})
            </span>
          </div>
        </div>
      </div>

      {(petDef || amuletDef) && (
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 border-t border-white/[0.07] pt-3 text-xs text-[#94A3B8]">
          {petDef && petLoc && (
            <div>
              <span className="font-medium text-[#CBD5E1]">{t.petBaseBuffsPrefix} </span>
              <span>{summarizeStatBlock(petDef.teamBuffs, locale).join(' · ')}</span>
              <span className="font-medium text-[#CBD5E1]">
                {' '}
                · {t.petActivePrefix} ({petDef.activeSkill.intervalSec}
                {t.secUnit}):{' '}
              </span>
              <span>{petLoc.activeDesc}</span>
            </div>
          )}
          {amuletDef && (
            <div>
              <span className="font-medium text-[#CBD5E1]">{t.amuletTeamBonusPrefix} </span>
              <span>
                {summarizeStatBlock(amuletDef.teamModifiers, locale).join(' · ') ||
                  `+${amuletDef.petStatMultiplierPct}% ${t.amuletScaleFallback}`}
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
