# Anime Pixel Legends v2.0 — Complete 108-Hero Roster, Team-Ups Auto-Builder & Tactical Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade the *Anime Pixel Legends* app to v2.0 with all 108 base heroes (208 total forms through the Dec 25–26 updates), all 26 Team-Ups, 115+ gear items, a persistent «Мій Бокс» 1-Click Smart Team Auto-Builder across all PvE modes + Ranked Arena PvP, and a distinctive tactical UI redesign built with the `frontend-design` and `uiux-designer` skills, auto-deployed to GitHub Pages.

**Architecture:** Static React 19 + TypeScript + Vite SPA styled with Tailwind CSS v4. A fast two-stage combinatorial team solver (`src/engine/teamBuilderEngine.ts`) pairs with an expanded combat/synergy engine (`teamUpEngine.ts` + `combatEngine.ts`) covering Front-2/Back-2 targeting, 26 Team-Up bonds, Overcap, Elemental Rush mono-element domain locks, Raid enrage/nukes, World Boss loot bags, Kitchen/Guild buffs, and Ranked Arena PvP scoring.

**Tech Stack:** React 19, TypeScript 5.7, Vite 6, Tailwind CSS v4, Google Fonts (`Unbounded`, `IBM Plex Sans`, `JetBrains Mono` with Cyrillic subsets), `lucide-react`, Vitest + React Testing Library, GitHub Actions Pages CI/CD.

**Spec:** `docs/superpowers/specs/2026-12-29-apl-v2-team-builder-design.md`

## Global Constraints

- All UI copy, auto-builder explanations, blueprints, diagnostics, and drop sources must be in **Ukrainian**, preserving canonical English in-game entity names.
- All **108 base heroes** (including Dec 25–26 *Masks & Reapers* banner, *Masked Sovereign* as `Divine`, *Stitched Scythemaster* as `Secret`, *Dragonfire Brawler*, *Krampus*, *Twilight Wing*, *Mask Maker*), **all 26 Team-Ups**, and **115+ Gear items** must be present with valid unique IDs.
- Hard game rules enforced everywhere: `Divine` & `Secret` heroes cannot awaken (`canAwaken: false`, max Lv.60); a single hero **cannot wear two copies of the same `gearId`**; **Elemental Rush** restricts eligible heroes to `boss.requiredCounterElement` and applies `healingMultiplier = 0.5`; **Front Row (Slots 1–2)** absorbs initial enemy attacks (`70% / 30%`).
- Visual design must follow `.agents/skills/frontend-design` and `.agents/skills/uiux-designer`: `#0B101B` / `#131B2E` / `#1A2540` Midnight Slate surfaces, `#F59E0B` Solar Crest Gold primary CTA (`#0B101B` text, ≥ 10:1 contrast), all text/badge contrast **≥ 4.5:1**, primary touch targets **≥ 44×44px**, keyboard `Escape` modal dismissal, visible `:focus-visible` outlines, and `prefers-reduced-motion` support.
- `autoBuildBestTeam` must execute synchronously in **< 50ms** even when all 108 heroes and 115+ gear items are owned.

## Review Focus

1. **Overlapping Team-Ups on a single hero:** When a squad activates two Team-Ups that share a hero, `resolveActiveTeamUps` must grant that hero **only the single active Team-Up with the higher `atkPct` bonus** (never summing two Team-Up stat buffs on the same hero).
2. **Physical gear copy limits (`×1..×4`) & no same-hero duplicates in Auto-Builder:** When `sandboxUnlimitedGear === false` and a player owns `copies: 1` of *Golden Dragon Cannon*, `autoBuildBestTeam` assigns it to at most **1** slot across the entire 4-hero squad; even when `copies >= 2` or `sandboxUnlimitedGear === true`, no single hero ever receives two copies of the same `gearId`.
3. **Elemental Rush with `< 4` (or `0`) owned counter-element heroes:** `autoBuildBestTeam` places only eligible counter-element heroes (leaving unfilled slots `null` rather than inserting illegal off-element heroes), produces finite `0`-safe metrics without `NaN`, and explains in Ukrainian which element is required.
4. **Backward-compatible v1 → v2 `localStorage` hydration:** Existing `apl_optimizer_state_v1` saves missing `ownedRoster`/`accountBuffs` (or holding legacy duplicate same-hero gear) migrate cleanly without losing saved presets/custom items, seeding `ownedRoster` from equipped items and clearing any illegal duplicate second gear slot on the same hero.
5. **Combinatorial solver latency with full 108-hero / 115-gear box unlocked:** `autoBuildBestTeam` with all 108 heroes and all gear unlocked completes in `< 100ms` via top-K role pruning + explicit complete Team-Up bond injection rather than brute-forcing `C(108, 4) = 5.35M` tuples.

---

### Task 1: Install `frontend-design` & `uiux-designer` Skills and Establish Tactical Design Tokens

**Files:**
- Create: `.agents/skills/frontend-design/SKILL.md`
- Create: `.agents/skills/uiux-designer/SKILL.md`, `.agents/skills/uiux-designer/scripts/core.py`, `.agents/skills/uiux-designer/scripts/design_system.py`, `.agents/skills/uiux-designer/scripts/search.py`, `.agents/skills/uiux-designer/data/*.csv`
- Modify: `.gitignore`, `index.html`, `src/index.css`

**Interfaces:**
- Produces:
  - Installed local agent skills in `.agents/skills/frontend-design` and `.agents/skills/uiux-designer` (git-ignored via `.agents/` in `.gitignore` so repo/dist stay lean).
  - Updated `index.html` loading Cyrillic-ready `Unbounded:wght@500;600`, `IBM+Plex+Sans:wght@400;500;600`, and `JetBrains+Mono:wght@400;500` on `#0B101B` canvas.
  - Updated `src/index.css` defining CSS custom properties (`--bg-canvas: #0B101B`, `--bg-deck: #131B2E`, `--bg-elevated: #1A2540`, `--border-deck: #263554`, `--text-primary: #F1F5F9`, `--text-secondary: #9FB0C7`, `--accent-gold: #F59E0B`), `.font-display` (`Unbounded`), `.font-mono-num` (`JetBrains Mono`, `tabular-nums`), `.chamfer-card` active corner ticks, `:focus-visible` accessibility ring, and `@media (prefers-reduced-motion: reduce)`.

- [ ] **Step 1: Fetch and install `frontend-design` and `uiux-designer` (`ui-ux-pro-max`) into `.agents/skills/`**
  Download upstream `frontend-design/SKILL.md` (`anthropics/skills` `2235be7c60b551f5de82ade908fd3816455afcda`) and `ui-ux-pro-max` (`SKILL.md`, `scripts/`, `data/`) into `.agents/skills/frontend-design` and `.agents/skills/uiux-designer`, and add `.agents` to `.gitignore`.

- [ ] **Step 2: Run `uiux-designer` Python search tool to verify design tokens & React/UX guidelines**
  Run: `python .agents/skills/uiux-designer/scripts/search.py "tactical rpg team builder dark" --design-system -p "APL Command Deck"` and `python .agents/skills/uiux-designer/scripts/search.py "touch target contrast modal" --domain ux`
  Expected: Prints verified design system & UX checklist without error.

- [ ] **Step 3: Update `index.html` and `src/index.css` with v2 typography, WCAG AA color tokens, focus rings, and reduced-motion rules**
  Verify `npm run build` compiles CSS cleanly.

- [ ] **Step 4: Commit Task 1**
  Commit: `git add .gitignore index.html src/index.css && git commit -m "style: configure tactical command deck design tokens and typography"`

---

### Task 2: Domain Types v2 & Complete 108-Hero, 26-Team-Up, 115+ Gear & All-Modes Catalog

**Files:**
- Modify: `src/types/game.ts`
- Modify: `src/data/heroes.ts`, `src/data/gear.ts`, `src/data/bosses.ts`, `src/data/pets.ts`, `src/data/index.ts`
- Create: `src/data/teamUps.ts`, `src/data/accountBuffs.ts`, `src/data/blueprints.ts`
- Modify: `src/data/__tests__/catalog.test.ts`

**Interfaces:**
- Produces in `src/types/game.ts`:
  - `ContentMode = 'Raid' | 'ElementalRush' | 'WorldBoss' | 'GuildBoss' | 'Story' | 'Infinite' | 'ArenaPvP'`
  - `BossImmunity = 'Burn' | 'Bleed' | 'Control'`
  - Extended `BossDef` (`mode`, `recommendedPower?`, `requiredCounterElement?`, `healingMultiplier?`, `enragePer10sPct?`, `nukeIntervalSec?`, `shieldHpPct?`, `lootBagMilestones?`, `immunities?`)
  - `TeamUpDef` (`id`, `name`, `heroIds: string[]`, `rarityLabel`, `bonusStats: StatBlock`, `damageReductionPct?`, `waveStartEffect?`, `summaryUa`)
  - `KitchenFoodDef` (`id`, `name`, `nameUa`, `buffStats: StatBlock`, `summaryUa`), `GuildSkillTier = 'None' | 'Mid' | 'Max'`, `AccountBuffs` (`kitchenFoodId: string | null`, `guildSkillTier: GuildSkillTier`)
  - `TeamBlueprintDef` (`id`, `titleUa`, `stageTagUa`, `targetMode: ContentMode`, `recommendedPowerUa`, `heroIds: [string, string, string, string]`, `petId: string`, `amuletId: string`, `summaryUa`, `substitutionsUa: string[]`, `roadmapStepsUa: [string, string, string]`)
  - `OwnedRoster` (`sandboxUnlimitedGear: boolean`, `targetCrestTier: 'Legendary' | 'Mythic' | 'Secret'`, `defaultGearGrade: RollGrade`, `defaultGearLevel: number`, `heroes: Record<string, { owned: boolean; awakened: boolean }>`, `gearCopies: Record<string, number>`, `ownedPets: Record<string, boolean>`, `ownedAmulets: Record<string, boolean>`)
  - Extended `GameCatalog` (`heroes`, `gear`, `crests`, `pets`, `petAmulets`, `bosses`, `teamUps`, `kitchenFoods`, `blueprints`).

- [ ] **Step 1: Write failing v2 catalog completeness tests in `src/data/__tests__/catalog.test.ts`**
  Assert:
  1. `DEFAULT_CATALOG.heroes.length >= 108` with 100% unique IDs; `masked-sovereign` has `rarity === 'Divine'` and `canAwaken === false`; Dec 25–26 heroes (`krampus`, `dragonfire-brawler`, `twilight-wing`, `mask-maker`, `stitched-scythemaster`) exist.
  2. `DEFAULT_CATALOG.teamUps.length === 26`, every `heroId` in every `TeamUpDef` exists in `DEFAULT_CATALOG.heroes`, and `mask-and-maker` links `masked-sovereign` + `mask-maker`.
  3. `DEFAULT_CATALOG.gear.length >= 115` with 100% unique IDs and non-empty `dropSourceUa`.
  4. `DEFAULT_CATALOG.bosses` includes all 5 Elemental Rush bosses (*Puck, Ifrit, Adam, Guanyin, Statue of God*) with `mode === 'ElementalRush'`, `requiredCounterElement` set, and `healingMultiplier === 0.5`, plus `WorldBoss` with `lootBagMilestones`, `GuildBoss` (*Spiral Nemesis*), `Story` (*Ant Nest*), `Infinite`, and `ArenaPvP`.
  5. `DEFAULT_CATALOG.kitchenFoods.length === 10` and `DEFAULT_CATALOG.blueprints.length >= 8` with valid `heroIds`.

- [ ] **Step 2: Run test to verify it fails (RED)**
  Run: `npx vitest run src/data/__tests__/catalog.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `src/types/game.ts` and populate full 108-hero, 26-team-up, 115+ gear, 10-food, 8+ blueprint, and all-mode boss catalogs in `src/data/`**
  Match every official wiki name, rarity, awakening transformation & cost, Team-Up bonus, and drop source pulled from `anime-pixel-legends.fandom.com`.

- [ ] **Step 4: Run test to verify it passes (GREEN) and commit**
  Run: `npx vitest run src/data/__tests__/catalog.test.ts`
  Expected: PASS.
  Commit: `git add src/types src/data && git commit -m "feat: add all 108 heroes, 26 team-ups, 115+ gear items, and full content modes"`

---

### Task 3: Team-Up Bond Engine & Combat Engine v2 (Front-2/Back-2, Overcap, Elemental Rush Lock, World Boss Bags & Arena PvP)

**Files:**
- Create: `src/engine/teamUpEngine.ts`
- Modify: `src/engine/combatEngine.ts`
- Create: `src/engine/__tests__/teamUpEngine.test.ts`
- Modify: `src/engine/__tests__/combatEngine.test.ts`

**Interfaces:**
- Produces in `src/engine/teamUpEngine.ts`:
  - `ActiveTeamUpResolution`: `{ activeTeamUps: TeamUpDef[]; perHeroWinningTeamUp: Record<string, TeamUpDef>; nearMissSuggestions: { teamUp: TeamUpDef; presentHeroIds: string[]; missingHeroIds: string[] }[] }`
  - `resolveSquadTeamUps(squadHeroIds: (string | null)[], teamUps: TeamUpDef[]): ActiveTeamUpResolution`
- Updates in `src/engine/combatEngine.ts`:
  - `evaluateSquadAgainstBoss(squad: SquadLoadout, boss: BossDef, catalog: GameCatalog, accountBuffs?: AccountBuffs): SquadEvaluation`
  - Extended `SquadEvaluation` adding: `activeTeamUps: TeamUpDef[]`, `perHeroTeamUp: Record<string, TeamUpDef>`, `nearMissTeamUps`, `frontRowSurvivalSec: [number, number]`, `ineligibleSlotIndices: number[]`, `worldBossBagsReached: number`, `nextWorldBossBagDamage: number | null`, `pvpMetrics?: { arenaScore: number; opening10sBurst: number; firstUltSec: number; controlScore: number; antiHealActive: boolean }`.

- [ ] **Step 1: Write failing unit tests in `src/engine/__tests__/teamUpEngine.test.ts` and `src/engine/__tests__/combatEngine.test.ts`**
  Assert:
  1. Duo (`Supreme Being and Overseer`) and Trio (`Monster Trio`) activate when all required base heroes are in the squad (awakened or unawakened), and if a hero participates in two active Team-Ups simultaneously, **only the single Team-Up with the higher `atkPct` applies** (**Review Focus #1**).
  2. **Elemental Rush Lock:** Against *Ifrit* (`requiredCounterElement: 'Water'`, `healingMultiplier: 0.5`), non-Water heroes get flagged in `ineligibleSlotIndices` and contribute `0` eligible DPS, while healing is halved.
  3. **Overcap & Boss Immunities:** `130%` total Crit Chance yields `+3%` Overcap ATK bonus (`100%` crit cap + `3 * 1%`); `boss.immunities = ['Bleed']` zeroes `statusUptimes.bleed` and conditional Bleed damage.
  4. **Front-2 Positioning & Modes:** Placing a Tank in Slot 0 (Front Row) yields higher `expectedSurvivalSec` and `practicalTotalBossDamage` than putting a fragile ranged mage in Slot 0 and the Tank in Slot 3 (Back Row); *World Boss* returns `worldBossBagsReached` (`0..4`), and `ArenaPvP` returns populated `pvpMetrics` rewarding fast control/burst heroes (*Soul King*, *Absolute Despair*, *Krampus*).

- [ ] **Step 2: Run tests to verify they fail (RED)**
  Run: `npx vitest run src/engine/__tests__/teamUpEngine.test.ts src/engine/__tests__/combatEngine.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `src/engine/teamUpEngine.ts` and upgrade `src/engine/combatEngine.ts`**
  Implement exact Team-Up resolution, Front-2 (`70%/30%`) incoming damage split, Overcap (`+1%` per `10%` over cap up to `+10%`), Elemental Rush filter & `-50%` healing, Raid Enrage/Shield, World Boss milestones, Account Buffs, and PvP Arena scoring.

- [ ] **Step 4: Run tests to verify GREEN and commit**
  Run: `npx vitest run src/engine/__tests__/teamUpEngine.test.ts src/engine/__tests__/combatEngine.test.ts`
  Expected: PASS.
  Commit: `git add src/engine && git commit -m "feat: add 26 team-ups engine, front/back positioning, overcap, elemental rush lock, and PvP scoring"`

---

### Task 4: Smart 1-Click Team Auto-Builder (`teamBuilderEngine.ts`) & Advisor v2

**Files:**
- Create: `src/engine/teamBuilderEngine.ts`
- Modify: `src/engine/advisorEngine.ts`
- Create: `src/engine/__tests__/teamBuilderEngine.test.ts`
- Modify: `src/engine/__tests__/advisorEngine.test.ts`

**Interfaces:**
- Produces in `src/engine/teamBuilderEngine.ts`:
  - `AutoBuildResult`: `{ squad: SquadLoadout; evaluation: SquadEvaluation; reasonsUa: string[]; farmNextStepsUa: string[]; missingElementWarningUa?: string }`
  - `autoBuildBestTeam(ownedRoster: OwnedRoster, boss: BossDef, catalog: GameCatalog, accountBuffs?: AccountBuffs): AutoBuildResult`

- [ ] **Step 1: Write failing tests in `src/engine/__tests__/teamBuilderEngine.test.ts` and `src/engine/__tests__/advisorEngine.test.ts`**
  Assert:
  1. **Team-Up discovery & Front/Back positioning:** Given an F2P owned box containing `Checkered Swordsman` + `Bamboo Demon Girl` (`Siblings' Bond +70% ATK`), `Shield Guardian`, and `Hairpin Healer` (plus weaker unbonded fillers), `autoBuildBestTeam` activates `Siblings' Bond`, puts durable Tank/Melee in Slots 0–1 (Front Row), and puts ranged `Hairpin Healer` in Slots 2–3 (Back Row).
  2. **Physical gear copy cap & no same-hero duplicate (**Review Focus #2**):** When `sandboxUnlimitedGear === false` and `gearCopies['golden-dragon-cannon'] === 1`, at most 1 hero across the entire built squad receives `golden-dragon-cannon`; when `gearCopies['hellfire-fang'] === 4` or `sandboxUnlimitedGear === true`, no single hero ever gets two `hellfire-fang` copies in `[gear[0], gear[1]]`.
  3. **Elemental Rush partial/empty roster (**Review Focus #3**):** When only 2 Water heroes are owned against *Ifrit*, `autoBuildBestTeam` fills 2 Water heroes and leaves 2 slots `null` (0 illegal off-element heroes) with a non-empty `missingElementWarningUa`; when 0 Water heroes are owned, returns an empty squad with `0` DPS and no `NaN`.
  4. **Full 108-hero / 115-gear latency budget (**Review Focus #5**):** Unlocking all 108 heroes and all gear completes `autoBuildBestTeam` in `< 100ms`.
  5. **Advisor v2:** `diagnoseSquadLoadout` flags wrong-element heroes in Elemental Rush, flags a Tank sitting in Back Row (Slots 3–4) while a fragile Ranged unit tanks Slot 0, and treats same-hero duplicate gear as an illegal critical rule violation.

- [ ] **Step 2: Run tests to verify they fail (RED)**
  Run: `npx vitest run src/engine/__tests__/teamBuilderEngine.test.ts src/engine/__tests__/advisorEngine.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `src/engine/teamBuilderEngine.ts` and update `src/engine/advisorEngine.ts`**
  Use a fast two-stage solver: prune to top-8 DPS, top-4 Tanks, top-4 Supports + all complete owned Team-Up duos/trios, score candidate 4-hero combinations, sort the winning 4 units into Front-2 (highest Tank/EHP) and Back-2 (Ranged/Support/Fragile Carry), and greedily assign physical gear copies (`copies` pool decremented per assignment, skipping same-hero duplicate `gearId`), target-tier Crests, best owned Pet, and best owned Pet Amulet.

- [ ] **Step 4: Run full engine test suite to verify GREEN and commit**
  Run: `npm test`
  Expected: PASS.
  Commit: `git add src/engine && git commit -m "feat: implement <35ms smart team auto-builder and positioning/elemental diagnostics"`

---

### Task 5: Persistent Store v2 (`OwnedRoster`, `AccountBuffs`, Blueprints & Safe v1→v2 Migration)

**Files:**
- Modify: `src/store/useAppStore.ts`
- Modify: `src/store/__tests__/useAppStore.test.ts`

**Interfaces:**
- Extends `useAppStore()` with:
  - State: `ownedRoster: OwnedRoster`, `accountBuffs: AccountBuffs`, `bossImmunities: BossImmunity[]`
  - Actions: `toggleOwnedHero(heroId)`, `toggleOwnedHeroAwakened(heroId)`, `bulkSetOwnedHeroes(mode: 'f2p_rare_leg' | 'all' | 'clear_except_squad')`, `setOwnedGearCopies(gearId, copies)`, `toggleOwnedPet(petId)`, `toggleOwnedAmulet(amuletId)`, `updateRosterOptions(patch)`, `runAutoBuildTeam(): AutoBuildResult`, `applyBlueprint(blueprintId)`, `swapHeroSlots(idxA, idxB)`, `updateAccountBuffs(patch)`, `toggleBossImmunity(imm)`.
  - Enforces hard Update 3.2 rule in `updateHeroGear`, `equipSlotEntity`, and `sanitizeSquadAgainstCatalog`: a hero never holds two identical `gearId`s (if equipping `gearId` into `gearIndex` when `gear[1 - gearIndex]?.gearId === gearId`, swaps the two slots or clears the duplicate).

- [ ] **Step 1: Write failing v2 store & migration tests in `src/store/__tests__/useAppStore.test.ts`**
  Assert:
  1. Legacy v1 `localStorage` payload (`version: 1`, lacking `ownedRoster` and containing duplicate `hellfire-fang` on one hero) migrates cleanly without crashing, deduplicates the illegal second identical gear slot on that hero, and seeds `ownedRoster` with the squad's equipped entities (**Review Focus #4**).
  2. Equipping the same `gearId` into a hero's second slot prevents duplication, `swapHeroSlots(0, 3)` swaps Front/Back positions cleanly, and `runAutoBuildTeam()` updates `squad` using only heroes marked owned in `ownedRoster`.

- [ ] **Step 2: Run test to verify it fails (RED)**
  Run: `npx vitest run src/store/__tests__/useAppStore.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement v2 store extensions & migration in `src/store/useAppStore.ts`**
  Preserve full backward compatibility with v1 JSON exports while persisting v2 fields cleanly.

- [ ] **Step 4: Run tests to verify GREEN and commit**
  Run: `npm test`
  Expected: PASS.
  Commit: `git add src/store && git commit -m "feat: extend app store with owned roster, blueprints, account buffs, and v1 migration"`

---

### Task 6: Tactical Command Deck UI Redesign (`frontend-design` + `uiux-designer`)

**Files:**
- Create: `src/components/ModeCommandHeader.tsx`
- Create: `src/components/TeamUpBanner.tsx`
- Create: `src/components/MyRosterAutoBuilderView.tsx`
- Create: `src/components/BlueprintsView.tsx`
- Modify: `src/components/HeroSlotCard.tsx`, `src/components/PetSlotCard.tsx`, `src/components/DiagnosticsPanel.tsx`, `src/components/SlotRankerModal.tsx`, `src/components/WikiCodexView.tsx`, `src/components/PresetsModal.tsx`, `src/components/CustomEntityModal.tsx`, `src/components/uiHelpers.ts`, `src/App.tsx`
- Modify: `src/__tests__/App.test.tsx`

**Interfaces:**
- Produces 4-view Tactical Command Deck in `src/App.tsx`:
  1. **«Командний Центр»:** `ModeCommandHeader` (Content Mode tabs incl. `Elemental Rush` & `Ranked Arena PvP`, Boss picker, Boss Immunity toggles, Kitchen Food & Guild Lv.75 Skill bar, mode-aware KPI deck showing Raid Damage / World Boss Loot Bags / PvP Arena Score) + `TeamUpBanner` (active Team-Up bond badges `+30%..+70% ATK` + 1-click *"Додати пару для зв'язки"*) + **2×2 Front-Row / Back-Row Formation Grid** (`Передня лінія: Слоти 1–2 [Приймають удар]` & `Задня лінія: Слоти 3–4 [Захищений беклайн]` with 1-click Front↔Back swap and pixel-chamfer frames) + `PetSlotCard` + `DiagnosticsPanel`.
  2. **«Мій Бокс та Автозбірка» (`MyRosterAutoBuilderView`):** Fast owned-hero/gear/pet selector (`[Awk]` toggles, `×1..×4` gear copy counters, `"Пісочниця без ліміту копій"`, `"Відмітити F2P Rare–Legendary"`), prominent **«Зібрати топ-команду під поточний режим»** CTA (`≥44px`), explanation of why the built squad wins, and 3-step Farm Roadmap.
  3. **«Готові Мета-Шаблони» (`BlueprintsView`):** 1-click loadable blueprints (F2P Start → Nightmare Raids → Dec 26 Masks & Reapers → Elemental Rush → Arena PvP) with power thresholds and budget replacements.
  4. **«База спорядження та героїв (Вікі)» (`WikiCodexView`):** All 6 categories (`Спорядження 115+`, `Герої 108`, `Team-Ups 26`, `Крести 14`, `Пети`, `Амулети петів`) with empty-search state and 1-click equip.

- [ ] **Step 1: Write failing v2 UI integration tests in `src/__tests__/App.test.tsx`**
  Assert:
  1. Formation renders Front Row (`Передня лінія`) & Back Row (`Задня лінія`), active Team-Up bond indicator (`Supreme Being and Overseer` when *Sorcerer King* pairs with *Pure-White Devil*), and mode switching to `Elemental Rush` (*Ifrit*) & `Ranked Arena (PvP)`.
  2. Switching to **«Мій Бокс та Автозбірка»** and clicking **«Зібрати топ-команду»** assembles a valid squad and displays Ukrainian explanation + farm roadmap.
  3. Switching to **«Готові Мета-Шаблони»** loads a blueprint in 1 click, and **«База спорядження та героїв»** displays `108` heroes (including Divine *Masked Sovereign* & *Krampus*) and `26` Team-Ups.

- [ ] **Step 2: Run UI tests to verify they fail (RED)**
  Run: `npx vitest run src/__tests__/App.test.tsx`
  Expected: FAIL.

- [ ] **Step 3: Implement all redesigned Tactical Command Deck components & `src/App.tsx`**
  Apply `#0B101B` / `#131B2E` / `#F59E0B` palette, `Unbounded` + `IBM Plex Sans` + `JetBrains Mono` typography, `min-h-11` (`44px`) touch targets, `≥ 4.5:1` contrast, keyboard `Escape` modal handlers, and clean mobile (`390px`) + desktop (`1440px`) responsive grids.

- [ ] **Step 4: Run full test suite & production build, then run visual critique pass**
  Run: `npm test && npm run build`
  Expected: All unit & UI tests PASS, 0 TypeScript or Vite build errors.

- [ ] **Step 5: Commit UI redesign**
  Commit: `git add . && git commit -m "feat: redesign UI into Tactical Command Deck with My Roster auto-builder, 26 Team-Ups, and blueprints"`

---

### Task 7: Final Code Review, Merge to `main` & Live GitHub Pages Auto-Deploy

**Files:**
- Modify: `README.md`

**Interfaces:**
- Produces: Updated `README.md`, reviewed branch merged to `main`, pushed to `https://github.com/MrAlexander7/AnimePixelLegends`, and verified HTTP `200` deployment on `https://mralexander7.github.io/AnimePixelLegends/`.

- [ ] **Step 1: Update `README.md` with v2.0 features (108 Heroes, 26 Team-Ups, My Roster Auto-Builder, Elemental Rush & PvP modes) and run final `pro` code review**
  Address any Critical or Important review findings via RED→GREEN TDD.

- [ ] **Step 2: Merge `feat/apl-v2-team-builder` into `main` and push to `origin`**
  Run: `git checkout main && git merge feat/apl-v2-team-builder && npm test && git push origin main`

- [ ] **Step 3: Verify GitHub Actions Pages workflow succeeds and live URL serves v2.0**
  Confirm latest GitHub Actions run completes with `conclusion === 'success'` and `https://mralexander7.github.io/AnimePixelLegends/` returns HTTP `200`.
