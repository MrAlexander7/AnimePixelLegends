import { useMemo, useState } from 'react';
import {
  BookOpen,
  FolderKanban,
  Layers,
  Plus,
  Shield,
  Swords,
  Wand2,
} from 'lucide-react';
import { BlueprintsView } from './components/BlueprintsView';
import { CustomEntityModal } from './components/CustomEntityModal';
import { DiagnosticsPanel } from './components/DiagnosticsPanel';
import { HeroSlotCard } from './components/HeroSlotCard';
import { ModeCommandHeader } from './components/ModeCommandHeader';
import { MyRosterAutoBuilderView } from './components/MyRosterAutoBuilderView';
import { PetSlotCard } from './components/PetSlotCard';
import { PresetsModal } from './components/PresetsModal';
import { SlotRankerModal } from './components/SlotRankerModal';
import { TeamUpBanner } from './components/TeamUpBanner';
import { WikiCodexView } from './components/WikiCodexView';
import { diagnoseSquadLoadout, getTopSquadUpgrades, collectHeroAdvice } from './engine/advisorEngine';
import { evaluateSquadAgainstBoss } from './engine/combatEngine';
import { useAppStore } from './store/useAppStore';
import type { SlotTarget } from './types/game';

type ActiveView = 'deck' | 'roster' | 'blueprints' | 'codex';

export default function App() {
  const store = useAppStore();
  const [activeView, setActiveView] = useState<ActiveView>('deck');
  const [pickerTarget, setPickerTarget] = useState<SlotTarget | null>(null);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [showPresetsModal, setShowPresetsModal] = useState(false);

  const evaluation = useMemo(
    () =>
      evaluateSquadAgainstBoss(
        store.squad,
        store.activeBoss,
        store.effectiveCatalog,
        store.accountBuffs,
      ),
    [store.accountBuffs, store.activeBoss, store.effectiveCatalog, store.squad],
  );

  const findings = useMemo(
    () =>
      diagnoseSquadLoadout(
        store.squad,
        store.activeBoss,
        store.effectiveCatalog,
        store.accountBuffs,
        store.ownedRoster,
      ),
    [store.accountBuffs, store.activeBoss, store.effectiveCatalog, store.ownedRoster, store.squad],
  );

  const attentionCount = findings.filter((f) => f.severity !== 'tip').length;

  const topUpgrades = useMemo(
    () =>
      getTopSquadUpgrades(
        store.squad,
        store.activeBoss,
        store.effectiveCatalog,
        store.accountBuffs,
      ),
    [store.accountBuffs, store.activeBoss, store.effectiveCatalog, store.squad],
  );

  return (
    <div className="min-h-screen bg-[#0B101B] text-[#F1F5F9]">
      {/* Tactical Command Deck Header */}
      <header className="border-b border-[#263554] bg-[#131B2E]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="h-3 w-3 rounded-sm bg-[#F59E0B]" aria-hidden="true" />
            <div>
              <h1 className="font-display text-sm font-semibold text-[#F1F5F9] sm:text-base">
                Anime Pixel Legends — Тактичний Командний Центр v2.0
              </h1>
              <p className="text-xs text-[#9FB0C7]">
                Усі 108 героїв (Патч 26.12) · 26 Team-Ups · Автозбір із «Мого Боксу» · Рейди,
                Elemental Rush і PvP
              </p>
            </div>
          </div>

          <nav aria-label="Головна навігація" className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveView('deck')}
              className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                activeView === 'deck'
                  ? 'bg-[#F59E0B] text-[#0B101B]'
                  : 'border border-[#263554] bg-[#0B101B] text-[#9FB0C7] hover:text-[#F1F5F9]'
              }`}
            >
              <Swords size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>Командний Центр</span>
              {attentionCount > 0 && (
                <span
                  className={`font-mono-num rounded-md px-1.5 py-0.5 text-[11px] font-bold ${
                    activeView === 'deck'
                      ? 'bg-[#0B101B]/20 text-[#0B101B]'
                      : 'bg-[#F59E0B]/20 text-[#FCD34D]'
                  }`}
                >
                  {attentionCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveView('roster')}
              className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                activeView === 'roster'
                  ? 'bg-[#F59E0B] text-[#0B101B]'
                  : 'border border-[#263554] bg-[#0B101B] text-[#9FB0C7] hover:text-[#F1F5F9]'
              }`}
            >
              <Wand2 size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>Мій Бокс та Автозбірка</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveView('blueprints')}
              className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                activeView === 'blueprints'
                  ? 'bg-[#F59E0B] text-[#0B101B]'
                  : 'border border-[#263554] bg-[#0B101B] text-[#9FB0C7] hover:text-[#F1F5F9]'
              }`}
            >
              <Layers size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>Готові Мета-Шаблони</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveView('codex')}
              className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                activeView === 'codex'
                  ? 'bg-[#F59E0B] text-[#0B101B]'
                  : 'border border-[#263554] bg-[#0B101B] text-[#9FB0C7] hover:text-[#F1F5F9]'
              }`}
            >
              <BookOpen size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>База спорядження та героїв (Вікі)</span>
            </button>

            <button
              type="button"
              onClick={() => setShowCustomModal(true)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#263554] bg-[#0B101B] px-3 text-xs font-medium text-[#9FB0C7] hover:text-[#F1F5F9]"
            >
              <Plus size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>Своя річ</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPresetsModal(true)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#263554] bg-[#0B101B] px-3 text-xs font-medium text-[#9FB0C7] hover:text-[#F1F5F9]"
            >
              <FolderKanban size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>Пресети ({store.savedPresets.length})</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        {activeView === 'deck' && (
          <div className="flex flex-col gap-5">
            <ModeCommandHeader
              bosses={store.effectiveCatalog.bosses}
              activeBossId={store.activeBossId}
              activeBoss={store.activeBoss}
              bossOverrides={store.bossOverrides}
              bossImmunities={store.bossImmunities}
              accountBuffs={store.accountBuffs}
              kitchenFoods={store.effectiveCatalog.kitchenFoods ?? []}
              evaluation={evaluation}
              onSelectBoss={store.selectBoss}
              onUpdateOverrides={store.updateBossOverrides}
              onToggleBossImmunity={store.toggleBossImmunity}
              onUpdateAccountBuffs={store.updateAccountBuffs}
              onAutoBuildMonoTeam={() => store.runAutoBuildTeam()}
            />

            <TeamUpBanner
              squad={store.squad}
              activeBoss={store.activeBoss}
              ownedRoster={store.ownedRoster}
              evaluation={evaluation}
              catalog={store.effectiveCatalog}
              onCompleteBondHero={(slotIdx, heroId) =>
                store.updateHeroSlot(slotIdx, { heroId })
              }
            />

            {/* Signature 2x2 Tactical Formation Board: Front Row (Slots 1-2) & Back Row (Slots 3-4) */}
            <section className="flex flex-col gap-5">
              {/* Front Row Zone */}
              <div className="rounded-2xl border border-[#F59E0B]/35 bg-[#131B2E]/60 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Shield
                      size={16}
                      strokeWidth={1.75}
                      aria-hidden="true"
                      className="text-[#F59E0B]"
                    />
                    <h2 className="font-display text-xs font-semibold tracking-wide text-[#FCD34D] sm:text-sm">
                      Передня лінія (Слоти 1–2 · Приймають удар ворогів першими)
                    </h2>
                  </div>
                  <span className="text-xs text-[#9FB0C7]">
                    Ставте сюди Танка та бійців ближнього бою
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {([0, 1] as const).map((idx) => {
                    const hid = store.squad.heroes[idx].heroId;
                    return (
                      <HeroSlotCard
                        key={idx}
                        slotIndex={idx}
                        slot={store.squad.heroes[idx]}
                        breakdown={evaluation.heroBreakdowns[idx]}
                        isFrontlineAnchor={evaluation.frontlineSlotIndex === idx}
                        activeTeamUp={hid ? evaluation.perHeroTeamUp[hid] : undefined}
                        teamTotalDps={evaluation.teamSustainedDps}
                        catalog={store.effectiveCatalog}
                        onUpdateHeroSlot={(patch) => store.updateHeroSlot(idx, patch)}
                        onSwapSlot={(targetIdx) => store.swapHeroSlots(idx, targetIdx)}
                        onUpdateGear={(gIdx, nextGear) =>
                          store.updateHeroGear(idx, gIdx, nextGear)
                        }
                        onOpenSlotPicker={setPickerTarget}
                        advice={collectHeroAdvice(findings, topUpgrades, idx)}
                        onApplyAdvice={(target, entityId) => store.equipSlotEntity(target, entityId)}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Back Row Zone */}
              <div className="rounded-2xl border border-[#263554] bg-[#131B2E]/60 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Swords
                      size={16}
                      strokeWidth={1.75}
                      aria-hidden="true"
                      className="text-[#38BDF8]"
                    />
                    <h2 className="font-display text-xs font-semibold tracking-wide text-[#7DD3FC] sm:text-sm">
                      Задня лінія (Слоти 3–4 · Захищений беклайн)
                    </h2>
                  </div>
                  <span className="text-xs text-[#9FB0C7]">
                    Безпечна зона для крихких Ranged керрі та Сапортів
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {([2, 3] as const).map((idx) => {
                    const hid = store.squad.heroes[idx].heroId;
                    return (
                      <HeroSlotCard
                        key={idx}
                        slotIndex={idx}
                        slot={store.squad.heroes[idx]}
                        breakdown={evaluation.heroBreakdowns[idx]}
                        isFrontlineAnchor={evaluation.frontlineSlotIndex === idx}
                        activeTeamUp={hid ? evaluation.perHeroTeamUp[hid] : undefined}
                        teamTotalDps={evaluation.teamSustainedDps}
                        catalog={store.effectiveCatalog}
                        onUpdateHeroSlot={(patch) => store.updateHeroSlot(idx, patch)}
                        onSwapSlot={(targetIdx) => store.swapHeroSlots(idx, targetIdx)}
                        onUpdateGear={(gIdx, nextGear) =>
                          store.updateHeroGear(idx, gIdx, nextGear)
                        }
                        onOpenSlotPicker={setPickerTarget}
                        advice={collectHeroAdvice(findings, topUpgrades, idx)}
                        onApplyAdvice={(target, entityId) => store.equipSlotEntity(target, entityId)}
                      />
                    );
                  })}
                </div>
              </div>
            </section>

            <PetSlotCard
              pet={store.squad.pet}
              evaluation={evaluation}
              catalog={store.effectiveCatalog}
              onUpdatePet={store.updatePet}
              onOpenSlotPicker={setPickerTarget}
            />

            <DiagnosticsPanel
              findings={findings}
              topUpgrades={topUpgrades}
              onApplyReplacement={(target, entityId) =>
                store.equipSlotEntity(target, entityId)
              }
              onOpenSlotPicker={setPickerTarget}
            />
          </div>
        )}

        {activeView === 'roster' && (
          <MyRosterAutoBuilderView
            ownedRoster={store.ownedRoster}
            activeBoss={store.activeBoss}
            catalog={store.effectiveCatalog}
            lastResult={store.lastAutoBuildResult}
            onToggleHero={store.toggleOwnedHero}
            onToggleHeroAwakened={store.toggleOwnedHeroAwakened}
            onSetHeroLimitBreak={store.setOwnedHeroLimitBreak}
            onBulkSetHeroes={store.bulkSetOwnedHeroes}
            onSetGearCopies={store.setOwnedGearCopies}
            onTogglePet={store.toggleOwnedPet}
            onToggleAmulet={store.toggleOwnedAmulet}
            onUpdateRosterOptions={store.updateRosterOptions}
            onRunAutoBuild={store.runAutoBuildTeam}
            onJumpToDeck={() => setActiveView('deck')}
          />
        )}

        {activeView === 'blueprints' && (
          <BlueprintsView
            catalog={store.effectiveCatalog}
            onLoadBlueprint={(bpId) => {
              store.applyBlueprint(bpId);
              setActiveView('deck');
            }}
          />
        )}

        {activeView === 'codex' && (
          <WikiCodexView
            catalog={store.effectiveCatalog}
            squad={store.squad}
            onQuickEquipToSquad={store.equipSlotEntity}
            onQuickPutHeroInSlot={(heroIdx, heroId) =>
              store.updateHeroSlot(heroIdx, { heroId })
            }
            onOpenAddCustomModal={() => setShowCustomModal(true)}
          />
        )}
      </main>

      {/* Modals */}
      {pickerTarget && (
        <SlotRankerModal
          target={pickerTarget}
          squad={store.squad}
          boss={store.activeBoss}
          catalog={store.effectiveCatalog}
          accountBuffs={store.accountBuffs}
          onEquip={store.equipSlotEntity}
          onClose={() => setPickerTarget(null)}
        />
      )}

      {showCustomModal && (
        <CustomEntityModal
          onAddGear={store.upsertCustomGear}
          onAddPetAmulet={store.upsertCustomPetAmulet}
          onClose={() => setShowCustomModal(false)}
        />
      )}

      {showPresetsModal && (
        <PresetsModal
          currentName={store.squad.name}
          presets={store.savedPresets}
          onSavePreset={store.saveCurrentAsPreset}
          onLoadPreset={store.loadPreset}
          onDeletePreset={store.deletePreset}
          onResetStarter={store.resetToStarterSquad}
          onExportJson={store.exportStateJson}
          onImportJson={store.importStateJson}
          onClose={() => setShowPresetsModal(false)}
        />
      )}
    </div>
  );
}
