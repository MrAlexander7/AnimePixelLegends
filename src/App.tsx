import { useMemo, useState } from 'react';
import { Swords, BookOpen, FolderKanban, Plus } from 'lucide-react';
import { BossEncounterBar } from './components/BossEncounterBar';
import { CustomEntityModal } from './components/CustomEntityModal';
import { DiagnosticsPanel } from './components/DiagnosticsPanel';
import { HeroSlotCard } from './components/HeroSlotCard';
import { PetSlotCard } from './components/PetSlotCard';
import { PresetsModal } from './components/PresetsModal';
import { SlotRankerModal } from './components/SlotRankerModal';
import { WikiCodexView } from './components/WikiCodexView';
import { diagnoseSquadLoadout, getTopSquadUpgrades } from './engine/advisorEngine';
import { evaluateSquadAgainstBoss } from './engine/combatEngine';
import { useAppStore } from './store/useAppStore';
import type { SlotTarget } from './types/game';

export default function App() {
  const store = useAppStore();
  const [activeTab, setActiveTab] = useState<'optimizer' | 'codex'>('optimizer');
  const [pickerTarget, setPickerTarget] = useState<SlotTarget | null>(null);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [showPresetsModal, setShowPresetsModal] = useState(false);

  const evaluation = useMemo(
    () =>
      evaluateSquadAgainstBoss(
        store.squad,
        store.activeBoss,
        store.effectiveCatalog,
      ),
    [store.activeBoss, store.effectiveCatalog, store.squad],
  );

  const findings = useMemo(
    () =>
      diagnoseSquadLoadout(
        store.squad,
        store.activeBoss,
        store.effectiveCatalog,
      ),
    [store.activeBoss, store.effectiveCatalog, store.squad],
  );

  const topUpgrades = useMemo(
    () =>
      getTopSquadUpgrades(
        store.squad,
        store.activeBoss,
        store.effectiveCatalog,
      ),
    [store.activeBoss, store.effectiveCatalog, store.squad],
  );

  return (
    <div className="min-h-screen bg-[#111214] text-[#eceef2]">
      {/* Quiet Tactical Header */}
      <header className="border-b border-white/[0.08] bg-[#14161a]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-6 py-3.5">
          <div className="flex items-center gap-3">
            <span className="h-2.5 w-2.5 rounded-full bg-[#d4a44a]" />
            <div>
              <h1 className="text-sm font-semibold text-[#eceef2]">
                Anime Pixel Legends — Оптимізатор рейдової команди та спорядження
              </h1>
              <p className="text-xs text-[#6b7280]">
                Калькулятор імпакту 4 героїв, шмоту, крестів, петів і амулетів + повна база дропу
              </p>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('optimizer')}
              className={`inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-xs font-medium transition-colors ${
                activeTab === 'optimizer'
                  ? 'bg-[#eceef2] text-[#111214]'
                  : 'border border-white/[0.08] bg-[#17191d] text-[#9ca3af] hover:text-[#eceef2]'
              }`}
            >
              <Swords size={15} strokeWidth={1.5} />
              <span>Оптимізатор рейдів</span>
              {findings.length > 0 && (
                <span
                  className={`font-mono-num rounded px-1.5 py-0.5 text-[11px] ${
                    activeTab === 'optimizer'
                      ? 'bg-[#111214]/15 text-[#111214]'
                      : 'bg-[#d4a44a]/20 text-[#ebd08c]'
                  }`}
                >
                  {findings.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('codex')}
              className={`inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-xs font-medium transition-colors ${
                activeTab === 'codex'
                  ? 'bg-[#eceef2] text-[#111214]'
                  : 'border border-white/[0.08] bg-[#17191d] text-[#9ca3af] hover:text-[#eceef2]'
              }`}
            >
              <BookOpen size={15} strokeWidth={1.5} />
              <span>База спорядження та героїв (Вікі)</span>
            </button>

            <button
              type="button"
              onClick={() => setShowCustomModal(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#17191d] px-3 text-xs text-[#9ca3af] hover:text-[#eceef2]"
            >
              <Plus size={15} strokeWidth={1.5} />
              <span>Своя річ</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPresetsModal(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#17191d] px-3 text-xs text-[#9ca3af] hover:text-[#eceef2]"
            >
              <FolderKanban size={15} strokeWidth={1.5} />
              <span>Пресети ({store.savedPresets.length})</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px] px-6 py-6">
        {activeTab === 'optimizer' ? (
          <div className="flex flex-col gap-5">
            <BossEncounterBar
              bosses={store.effectiveCatalog.bosses}
              activeBossId={store.activeBossId}
              activeBoss={store.activeBoss}
              bossOverrides={store.bossOverrides}
              evaluation={evaluation}
              onSelectBoss={store.selectBoss}
              onUpdateOverrides={store.updateBossOverrides}
            />

            <DiagnosticsPanel
              findings={findings}
              topUpgrades={topUpgrades}
              onApplyReplacement={(target, entityId) =>
                store.equipSlotEntity(target, entityId)
              }
              onOpenSlotPicker={setPickerTarget}
            />

            {/* 4 Hero Cards */}
            <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              {([0, 1, 2, 3] as const).map((idx) => (
                <HeroSlotCard
                  key={idx}
                  slotIndex={idx}
                  slot={store.squad.heroes[idx]}
                  breakdown={evaluation.heroBreakdowns[idx]}
                  isFrontline={evaluation.frontlineSlotIndex === idx}
                  teamTotalDps={evaluation.teamSustainedDps}
                  catalog={store.effectiveCatalog}
                  onUpdateHeroSlot={(patch) => store.updateHeroSlot(idx, patch)}
                  onUpdateGear={(gIdx, nextGear) =>
                    store.updateHeroGear(idx, gIdx, nextGear)
                  }
                  onOpenSlotPicker={setPickerTarget}
                />
              ))}
            </section>

            {/* Active Pet + Pet Amulet Card */}
            <PetSlotCard
              pet={store.squad.pet}
              evaluation={evaluation}
              catalog={store.effectiveCatalog}
              onUpdatePet={store.updatePet}
              onOpenSlotPicker={setPickerTarget}
            />
          </div>
        ) : (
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
