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
import {
  collectHeroAdvice,
  diagnoseSquadLoadout,
  getTopSquadUpgrades,
} from './engine/advisorEngine';
import { evaluateSquadAgainstBoss } from './engine/combatEngine';
import { I18nProvider, LOCALES, useI18n } from './i18n';
import { useAppStore } from './store/useAppStore';
import type { SlotTarget } from './types/game';

type ActiveView = 'deck' | 'roster' | 'blueprints' | 'codex';

function AppContent() {
  const store = useAppStore();
  const { locale, setLocale, t } = useI18n();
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
        locale,
      ),
    [
      locale,
      store.accountBuffs,
      store.activeBoss,
      store.effectiveCatalog,
      store.ownedRoster,
      store.squad,
    ],
  );

  const attentionCount = findings.filter((f) => f.severity !== 'tip').length;

  const topUpgrades = useMemo(
    () =>
      getTopSquadUpgrades(
        store.squad,
        store.activeBoss,
        store.effectiveCatalog,
        store.accountBuffs,
        locale,
      ),
    [locale, store.accountBuffs, store.activeBoss, store.effectiveCatalog, store.squad],
  );

  return (
    <div className="min-h-screen bg-[#0D0F13] text-[#F1F5F9]">
      {/* Calm Obsidian Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#14171E]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#F59E0B]" aria-hidden="true" />
            <div>
              <h1 className="font-brand text-sm font-semibold tracking-tight text-[#F1F5F9] sm:text-[15px]">
                {t.brandTitle}
              </h1>
              <p className="text-xs text-[#94A3B8]">{t.brandSubtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <nav aria-label={t.navAria} className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveView('deck')}
                className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                  activeView === 'deck'
                    ? 'bg-[#F59E0B] text-[#0D0F13]'
                    : 'bg-[#1B1F28] text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                <Swords size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>{t.navDeck}</span>
                {attentionCount > 0 && (
                  <span
                    className={`font-mono-num rounded-md px-1.5 py-0.5 text-[11px] font-bold ${
                      activeView === 'deck'
                        ? 'bg-[#0D0F13]/20 text-[#0D0F13]'
                        : 'bg-[#F59E0B]/15 text-[#FCD34D]'
                    }`}
                  >
                    {attentionCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveView('roster')}
                className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                  activeView === 'roster'
                    ? 'bg-[#F59E0B] text-[#0D0F13]'
                    : 'bg-[#1B1F28] text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                <Wand2 size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>{t.navRoster}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveView('blueprints')}
                className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                  activeView === 'blueprints'
                    ? 'bg-[#F59E0B] text-[#0D0F13]'
                    : 'bg-[#1B1F28] text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                <Layers size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>{t.navBlueprints}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveView('codex')}
                className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                  activeView === 'codex'
                    ? 'bg-[#F59E0B] text-[#0D0F13]'
                    : 'bg-[#1B1F28] text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                <BookOpen size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>{t.navCodex}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowCustomModal(true)}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-transparent px-3 text-xs font-medium text-[#94A3B8] transition-colors hover:bg-[#1B1F28] hover:text-[#F1F5F9]"
              >
                <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>{t.navCustom}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowPresetsModal(true)}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-transparent px-3 text-xs font-medium text-[#94A3B8] transition-colors hover:bg-[#1B1F28] hover:text-[#F1F5F9]"
              >
                <FolderKanban size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>
                  {t.navPresets} ({store.savedPresets.length})
                </span>
              </button>
            </nav>

            {/* Segmented UA | EN | RU Language Switcher */}
            <div
              role="group"
              aria-label={t.langGroupAria}
              className="inline-flex items-center rounded-xl border border-white/[0.08] bg-[#0D0F13] p-1"
            >
              {LOCALES.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  aria-pressed={locale === loc.id}
                  onClick={() => setLocale(loc.id)}
                  className={`min-h-8 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                    locale === loc.id
                      ? 'bg-[#1B1F28] text-[#F1F5F9] shadow-sm'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {loc.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        {activeView === 'deck' && (
          <div className="flex flex-col gap-6">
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
              onAutoBuildMonoTeam={() => store.runAutoBuildTeam(locale)}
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
            <section className="flex flex-col gap-6">
              {/* Front Row Zone */}
              <div className="rounded-2xl border border-white/[0.08] bg-[#14171E] p-5">
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Shield
                      size={16}
                      strokeWidth={1.75}
                      aria-hidden="true"
                      className="text-[#F59E0B]"
                    />
                    <h2 className="font-display text-sm font-semibold text-[#F1F5F9]">
                      {t.frontRowHeading}
                    </h2>
                  </div>
                  <span className="text-xs text-[#94A3B8]">{t.frontRowSub}</span>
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
                        onApplyAdvice={(target, entityId) =>
                          store.equipSlotEntity(target, entityId)
                        }
                      />
                    );
                  })}
                </div>
              </div>

              {/* Back Row Zone */}
              <div className="rounded-2xl border border-white/[0.08] bg-[#14171E] p-5">
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Swords
                      size={16}
                      strokeWidth={1.75}
                      aria-hidden="true"
                      className="text-[#38BDF8]"
                    />
                    <h2 className="font-display text-sm font-semibold text-[#F1F5F9]">
                      {t.backRowHeading}
                    </h2>
                  </div>
                  <span className="text-xs text-[#94A3B8]">{t.backRowSub}</span>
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
                        onApplyAdvice={(target, entityId) =>
                          store.equipSlotEntity(target, entityId)
                        }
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
            onRunAutoBuild={() => store.runAutoBuildTeam(locale)}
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

export default function App() {
  return (
    <I18nProvider>
      <AppContent />
    </I18nProvider>
  );
}
