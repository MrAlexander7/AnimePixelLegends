# Anime Pixel Legends Raid & Equipment Impact Optimizer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and deploy a Ukrainian-UI web optimizer and built-in equipment/hero/pet codex for Roblox *Anime Pixel Legends* that ranks Gear, Crests, Pets, and Pet Amulets by real 4-hero Raid/Boss impact, explains gear mismatches with farmable/BiS replacements, and auto-deploys to GitHub Pages (`MrAlexander7/AnimePixelLegends`) on every push.

**Architecture:** Client-side React 19 + TypeScript + Vite SPA styled with Tailwind CSS v4. A pure, deterministic two-pass combat & diagnostics engine (`src/engine/`) evaluates a 4-Hero + 1-Pet (+ Pet Amulet) loadout against configurable Boss/Raid encounters in `<1ms`, backed by a complete typed game catalog (`src/data/`) merged with `localStorage` user presets/custom items (`src/store/`), deployed automatically via GitHub Actions to GitHub Pages.

**Tech Stack:** React 19, TypeScript 5, Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react`, Vitest + React Testing Library (`jsdom`), GitHub Actions (`actions/deploy-pages`).

**Spec:** `docs/superpowers/specs/2026-12-29-apl-optimizer-design.md`

## Global Constraints

- UI copy, explanations, diagnostics, and drop-source notes must be in **Ukrainian**, while keeping canonical English in-game entity names (with Ukrainian search tags/aliases).
- `Secret` and `Divine` heroes cannot awaken (`canAwaken: false`, level cap `60`); `Rare`, `Epic`, `Legendary`, and `Mythic` heroes can awaken at Level 60 (`+20%` base HP & ATK, level cap `80`, awakened name & skill bonus).
- Quick 2-click Gear input (`RollGrade: 'D' | 'C' | 'B' | 'A' | 'S' | 'X'`, `upgradeLevel: 0..10`) must work out-of-the-box, with optional exact stat overrides (`customOverrides`).
- Active Pet slot includes `rollPercent: 75..125`, `stars: 0..5`, `shiny: boolean`, and an equipped **Pet Amulet (Charm)** (`petStatMultiplierPct` + `teamModifiers`).
- Static build must use dynamic Vite `base` (`process.env.GITHUB_REPOSITORY ? '/' + process.env.GITHUB_REPOSITORY.split('/')[1] + '/' : './'`) so both local preview and `https://mralexander7.github.io/AnimePixelLegends/` work without broken paths.
- Zero backend server dependencies; all tests (`npm test`) and production build (`npm run build`) must pass cleanly before deployment.

## Review Focus

1. **Switching an awakened Mythic slot to a `Divine`/`Secret` hero (or importing `awakened: true` on `Soul King`):** `resolveHeroBaseStats` and squad state updates must clamp `awakened` to `false` and `level` to `<= 60` whenever `hero.canAwaken === false`.
2. **Equipping two copies of the same Gear ID on one Hero:** Raw rolled stats apply from both pieces, but unique named passive/active effects on that Gear ID apply only once per hero, and `diagnoseSquadLoadout` emits a warning recommending a complementary second piece.
3. **Empty squad (0 heroes) or 0-Tank all-DPS squad:** `evaluateSquadAgainstBoss` never produces `NaN`/`Infinity`; empty squad returns zeroed metrics, and an all-DPS squad designates the first occupied hero slot as frontline so early frontline death accurately penalizes practical boss damage.
4. **Conditional status weapon with 0% team status uptime (e.g., *Mad Clown Scythe* `+35% vs Bleed` when no hero/gear inflicts Bleed):** Engine grants `0%` conditional bonus and `diagnoseSquadLoadout` flags the dead passive in Ukrainian with concrete replacement/enabler options and drop sources.
5. **Corrupted JSON import or deleted custom item IDs / negative `customOverrides`:** `useAppStore` hydration sanitizes unknown entity IDs to `null` instead of crashing, and `resolveGearStats` ignores `NaN` and clamps negative stat overrides to `0`.

---

### Task 1: Project Scaffolding, Domain Types & Complete Game Database

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`, `.github/workflows/deploy.yml`
- Create: `src/index.css`, `src/types/game.ts`
- Create: `src/data/heroes.ts`, `src/data/gear.ts`, `src/data/crests.ts`, `src/data/pets.ts`, `src/data/petAmulets.ts`, `src/data/bosses.ts`, `src/data/index.ts`
- Test: `src/data/__tests__/catalog.test.ts`

**Interfaces:**
- Produces:
  - Domain types in `src/types/game.ts`: `Element`, `Role`, `Rarity`, `RollGrade`, `AcquisitionCategory` (`'Raid' | 'ElementalRush' | 'WorldBoss' | 'SecretBoss' | 'Blacksmith' | 'Story' | 'Event' | 'Egg' | 'TradingOnly'`), `StatBlock`, `HeroDef`, `GearDef`, `CrestDef`, `PetDef`, `PetAmuletDef`, `BossDef`, `EquippedGear`, `EquippedHeroSlot`, `EquippedPetAmulet`, `EquippedPet`, `SquadLoadout`, `GameCatalog`.
  - Seeded data exports in `src/data/index.ts`: `DEFAULT_CATALOG: GameCatalog` (35+ Heroes across Rare→Divine with Awakened forms & Ukrainian notes, 28+ Gear items across DPS/Tank/Support with exact drop sources & availability flags, all 14 official Crests with exact stats & roll rates, 22+ Pets including all 9 Tailed Beasts + Egg rates, 12+ Pet Amulets/Charms, 8 Boss/Raid presets) and `DEFAULT_STARTER_SQUAD: SquadLoadout`.

- [ ] **Step 1: Initialize Vite + React + TypeScript + Tailwind v4 + Vitest workspace & GitHub Pages workflow**
  Create `package.json` (scripts: `dev`, `build`, `preview`, `test: "vitest run"`), `tsconfig.json`, `vite.config.ts` (dynamic `base` for `GITHUB_REPOSITORY` + Vitest `jsdom` config), `.gitignore`, `index.html` (Ukrainian title `"Anime Pixel Legends — Оптимізатор Команди та Спорядження"`), `src/index.css` (`@import "tailwindcss";` + dark tactical theme tokens), and `.github/workflows/deploy.yml` triggering on `push` to `main` (`npm ci`, `npm test`, `npm run build`, `actions/upload-pages-artifact@v3`, `actions/deploy-pages@v4`). Install dependencies via `npm install`.

- [ ] **Step 2: Write the failing catalog integrity test in `src/data/__tests__/catalog.test.ts`**
```ts
import { describe, expect, it } from 'vitest';
import { DEFAULT_CATALOG, DEFAULT_STARTER_SQUAD } from '../index';

describe('DEFAULT_CATALOG integrity', () => {
  it('includes complete roster across all categories without duplicate IDs', () => {
    expect(DEFAULT_CATALOG.heroes.length).toBeGreaterThanOrEqual(35);
    expect(DEFAULT_CATALOG.gear.length).toBeGreaterThanOrEqual(28);
    expect(DEFAULT_CATALOG.crests).toHaveLength(14);
    expect(DEFAULT_CATALOG.pets.length).toBeGreaterThanOrEqual(22);
    expect(DEFAULT_CATALOG.petAmulets.length).toBeGreaterThanOrEqual(12);
    expect(DEFAULT_CATALOG.bosses.length).toBeGreaterThanOrEqual(8);

    const uniqueIds = (items: { id: string }[]) => new Set(items.map((i) => i.id)).size === items.length;
    expect(uniqueIds(DEFAULT_CATALOG.heroes)).toBe(true);
    expect(uniqueIds(DEFAULT_CATALOG.gear)).toBe(true);
    expect(uniqueIds(DEFAULT_CATALOG.crests)).toBe(true);
    expect(uniqueIds(DEFAULT_CATALOG.pets)).toBe(true);
    expect(uniqueIds(DEFAULT_CATALOG.petAmulets)).toBe(true);
  });

  it('enforces canAwaken=false on Divine and Secret heroes and provides awakenedName for Rare..Mythic', () => {
    for (const h of DEFAULT_CATALOG.heroes) {
      if (h.rarity === 'Divine' || h.rarity === 'Secret') {
        expect(h.canAwaken).toBe(false);
      } else {
        expect(h.canAwaken).toBe(true);
        expect(h.awakenedName?.length).toBeGreaterThan(0);
      }
    }
  });

  it('documents dropSourceUa and acquisitionCategory on every gear, pet, and pet amulet', () => {
    for (const g of DEFAULT_CATALOG.gear) {
      expect(g.dropSourceUa.length).toBeGreaterThan(5);
      expect(g.recommendedRoles.length).toBeGreaterThan(0);
    }
    expect(DEFAULT_STARTER_SQUAD.heroes).toHaveLength(4);
  });
});
```

- [ ] **Step 3: Run test to verify it fails**
  Run: `npm test`
  Expected: FAIL (`Cannot find module '../index'`).

- [ ] **Step 4: Implement `src/types/game.ts` and all catalog modules in `src/data/`**
  Populate all documented entities from Section 6 of the spec (exact documented stats for *Void Monarch*, *Celestial Sovereign*, *Drums of Liberation*, *Twin Dragon Sovereign*, *Moonlight Miracle*, *Eternal Dragon*, etc.; *Golden Dragon Cannon*, *Arsenal Horror's Maw*, *Hellfire Fang*, *Fused Devil Scythe*, *Mad Clown Scythe*, *Staff of Seven Jewels*, *Glacier Leash*, *One-Eyed Mask*, *Mask of the Owl Empress*, *Abyssal Carapace*, *Arsenal Horror Heart*, *Undying Rose Bulwark*, *Crown of the Black Eclipse*, *Twin Soul Pendant*, *Lanza del Relampago*, *Palehorn Helm*, etc.; all Rare→Divine heroes with awakened transformations; all 9 Tailed Beasts + *Ten-Tails*, *Wish Dragon*, *Frost Chimera*, *Cursed Queen*, *Aurora Wolf*, *Reaper Raven*, etc.; Pet Amulets/Charms including *Dark Krampus Amulet*; and 8 Boss presets).

- [ ] **Step 5: Run test to verify it passes and commit**
  Run: `npm test`
  Expected: PASS.
  Commit: `git add . && git commit -m "feat: scaffold project and add complete APL game catalog"`

---

### Task 2: Stat Resolution Engine (Heroes, Gear Rolls `+0..+10`, Crests, Pets & Pet Amulets)

**Files:**
- Create: `src/engine/statCalculator.ts`
- Test: `src/engine/__tests__/statCalculator.test.ts`

**Interfaces:**
- Consumes: `HeroDef`, `GearDef`, `CrestDef`, `PetDef`, `PetAmuletDef`, `EquippedHeroSlot`, `EquippedGear`, `EquippedPet`, `RollGrade`, `StatBlock` from `src/types/game.ts`.
- Produces:
  - `ROLL_GRADE_FACTOR: Record<RollGrade, number>` (`{ D: 0.2, C: 0.4, B: 0.6, A: 0.8, S: 0.93, X: 1.0 }`)
  - `resolveGearStats(gearDef: GearDef, equipped: EquippedGear): StatBlock`
  - `resolveHeroBaseStats(heroDef: HeroDef, slot: Pick<EquippedHeroSlot, 'level' | 'awakened' | 'limitBreak'>): { baseAtk: number; baseHp: number; effectiveLevel: number; isAwakened: boolean }`
  - `resolvePetEffectiveness(petDef: PetDef, equippedPet: EquippedPet, amuletDef: PetAmuletDef | null): { multiplier: number; teamBuffs: StatBlock; activeDpsFactor: number }`

- [ ] **Step 1: Write failing unit tests in `src/engine/__tests__/statCalculator.test.ts`**
  Include assertions for:
  1. `RollGrade` interpolation (`X` at `+10` on *Abyssal Carapace* yields `hp === 3458` and `defensePct === 51`; `S` > `A` > `C` > `D`; high-roll `+10` Legendary exceeds low-roll `D +0` Secret raw stat).
  2. Awakening & Level clamp (**Review Focus #1**): passing `{ level: 80, awakened: true, limitBreak: 0 }` for *Soul King* (`canAwaken: false`) clamps `isAwakened === false` and `effectiveLevel === 60`; passing `{ level: 80, awakened: true, limitBreak: 2 }` for a Mythic applies `+20%` awakening, level `60->80` scaling, and `+20%` limit break.
  3. Pet + Pet Amulet effectiveness: `rollPercent=125`, `stars=5` (`1.5x`), `shiny=true` (`1.1x`), and *Dark Krampus Amulet* (`+12%` pet boost + direct `teamModifiers`) multiplies pet passive/active buffs accurately and merges direct amulet team modifiers.
  4. Override sanitization (**Review Focus #5**): negative or `NaN` values in `equipped.customOverrides` are clamped to `>= 0` / ignored without producing `NaN`.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run src/engine/__tests__/statCalculator.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `src/engine/statCalculator.ts`**
  Implement pure deterministic formulas matching Section 5.1 of the spec.

- [ ] **Step 4: Run test to verify it passes and commit**
  Run: `npx vitest run src/engine/__tests__/statCalculator.test.ts`
  Expected: PASS.
  Commit: `git add src/engine && git commit -m "feat: implement hero, gear roll, crest, and pet amulet stat calculator"`

---

### Task 3: Two-Pass Boss Combat & Frontline Survivability Engine

**Files:**
- Create: `src/engine/combatEngine.ts`
- Test: `src/engine/__tests__/combatEngine.test.ts`

**Interfaces:**
- Consumes: `SquadLoadout`, `BossDef`, `GameCatalog` from `src/types/game.ts`; `resolveGearStats`, `resolveHeroBaseStats`, `resolvePetEffectiveness` from `src/engine/statCalculator.ts`.
- Produces:
  - `getElementMultiplier(attacker: Element, defender: Element): number`
  - `evaluateSquadAgainstBoss(squad: SquadLoadout, boss: BossDef, catalog: GameCatalog): SquadEvaluation`
    where `SquadEvaluation` contains `teamSustainedDps`, `practicalTotalBossDamage`, `frontlineEhp`, `expectedSurvivalSec`, `survivesFullFight: boolean`, `practicalDamageFactor`, `statusUptimes: { burn: number; bleed: number; armorBreakPct: number; armorBreakUptime: number; control: number }`, `heroBreakdowns: HeroCombatBreakdown[]`, `petDps: number`.

- [ ] **Step 1: Write failing unit tests in `src/engine/__tests__/combatEngine.test.ts`**
  Include assertions for:
  1. Team-wide Burn synergy: equipping *Hellfire Fang* (`+35% vs Burn`) alongside *Crimson Lioness* yields higher marginal DPS gain than equipping it when no ally inflicts Burn.
  2. Non-stacking Armor Break: adding a first *Arsenal Horror's Maw* (`30% Armor Break`) boosts allies' damage against an armored boss significantly more than adding a third overlapping Armor Break item.
  3. Duplicate same-gear passive deduplication on one hero (**Review Focus #2**): equipping two *Fused Devil Scythe* copies on Hero 1 applies raw stats twice, but only applies its `+35% vs Burn` conditional passive once.
  4. Frontline wipe threshold: against an Abyss/Hard boss (`dpsPressure` lethal to an un-geared frontline), equipping *Abyssal Carapace* + *Celestial Sovereign* on the Tank raises `expectedSurvivalSec` and **increases `practicalTotalBossDamage`** even though raw sheet DPS is lower than putting DPS gear on the Tank.
  5. Empty squad & 0-Tank safety (**Review Focus #3**): all-empty 4-slot squad returns `0` without `NaN`; 4-DPS squad picks first active hero as frontline without throwing.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run src/engine/__tests__/combatEngine.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `src/engine/combatEngine.ts`**
  Implement Pass 1 (team auras & status/debuff uptimes), Pass 2 (frontline EHP, sustain, resurrect buffer like *Arsenal Horror Heart*, `expectedSurvivalSec`, `practicalDamageFactor`), and Pass 3 (per-hero basic, ult cycle, gear active, ramping passive, conditional synergy, elemental & armor mitigation throughput + pet active DPS).

- [ ] **Step 4: Run test to verify it passes and commit**
  Run: `npx vitest run src/engine/__tests__/combatEngine.test.ts`
  Expected: PASS.
  Commit: `git add src/engine && git commit -m "feat: implement two-pass raid boss combat and frontline survival engine"`

---

### Task 4: Slot Impact Ranker & Smart Gear Mismatch Diagnostics Advisor

**Files:**
- Create: `src/engine/advisorEngine.ts`
- Test: `src/engine/__tests__/advisorEngine.test.ts`

**Interfaces:**
- Consumes: `SquadLoadout`, `BossDef`, `GameCatalog` from `src/types/game.ts`; `evaluateSquadAgainstBoss`, `SquadEvaluation` from `src/engine/combatEngine.ts`.
- Produces:
  - `SlotTarget`: `{ kind: 'gear'; heroIndex: number; gearIndex: 0 | 1 } | { kind: 'crest'; heroIndex: number } | { kind: 'pet' } | { kind: 'petAmulet' }`
  - `rankCandidatesForSlot(squad: SquadLoadout, boss: BossDef, catalog: GameCatalog, target: SlotTarget, previewOptions?: { rollGrade?: RollGrade; upgradeLevel?: number; includeTradingOnly?: boolean }): RankedCandidate[]`
    (each item includes `entityId`, `practicalDamageDeltaPct`, `sustainedDpsDeltaPct`, `ehpDeltaPct`, `reasonsUa: string[]`, `isCurrent: boolean`).
  - `diagnoseSquadLoadout(squad: SquadLoadout, boss: BossDef, catalog: GameCatalog): DiagnosticFinding[]`
    (each finding includes `severity: 'critical' | 'warning' | 'tip'`, `slotTarget: SlotTarget`, `titleUa`, `reasonUa`, `replacements: { entityId: string; name: string; labelUa: string; dropSourceUa: string; impactDeltaPct: number }[]`).

- [ ] **Step 1: Write failing unit tests in `src/engine/__tests__/advisorEngine.test.ts`**
  Include assertions for:
  1. `rankCandidatesForSlot` ranks DPS gear higher than Tank gear for a backline DPS slot when frontline survives, and outputs non-empty Ukrainian `reasonsUa`.
  2. Dead conditional passive detection (**Review Focus #4**): equipping *Mad Clown Scythe* (`+35% vs Bleed`) in a squad with `0` Bleed sources produces a `'warning'`/`'critical'` finding explaining in Ukrainian that Bleed uptime is `0%`, with at least one Farmable replacement (*Arsenal Horror's Maw* / *Staff of Seven Jewels*) including `dropSourceUa` and positive `impactDeltaPct`.
  3. Role mismatch & duplicate gear detection (**Review Focus #2**): equipping Tank armor (*Palehorn Helm*) on *Soul King* (backline DPS), or equipping two identical *Hellfire Fang* pieces on one hero, produces a clear Ukrainian mismatch finding with replacement options.
  4. Dying frontline diagnostic: when `survivesFullFight === false`, diagnostics flag the frontline Tank's weak gear/crest and recommend defensive replacements (*Abyssal Carapace*, *Arsenal Horror Heart*, *Palehorn Helm*, *Celestial Sovereign* / *Eternal Dragon*).

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run src/engine/__tests__/advisorEngine.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `src/engine/advisorEngine.ts`**
  Implement fast delta ranking across all catalog items for any slot (including Pet and Pet Amulet slots) and rule-based + simulation-backed mismatch diagnostics that always attach both **Farmable Now** (`acquisitionCategory !== 'TradingOnly'`) and **Best-in-Slot Endgame** replacement suggestions with exact drop sources.

- [ ] **Step 4: Run test to verify it passes and commit**
  Run: `npx vitest run src/engine/__tests__/advisorEngine.test.ts`
  Expected: PASS.
  Commit: `git add src/engine && git commit -m "feat: add slot impact ranker and Ukrainian gear mismatch advisor"`

---

### Task 5: Persistent App Store (Presets, Custom Items Overlay & Safe JSON Import/Export)

**Files:**
- Create: `src/store/useAppStore.ts`
- Test: `src/store/__tests__/useAppStore.test.ts`

**Interfaces:**
- Consumes: `DEFAULT_CATALOG`, `DEFAULT_STARTER_SQUAD` from `src/data/index.ts`; `GameCatalog`, `SquadLoadout`, `BossDef`, `SlotTarget` from `src/types/game.ts`.
- Produces:
  - `sanitizeSquadAgainstCatalog(squad: unknown, catalog: GameCatalog): SquadLoadout`
  - `useAppStore()` React hook managing: `squad`, `activeBoss`, `customBossOverrides`, `savedPresets`, `customEntities` (merged into `effectiveCatalog`), actions `updateHeroSlot`, `equipSlotEntity`, `updatePet`, `savePreset`, `loadPreset`, `deletePreset`, `upsertCustomEntity`, `exportStateJson`, `importStateJson`.

- [ ] **Step 1: Write failing unit tests in `src/store/__tests__/useAppStore.test.ts`**
  Include assertions for:
  1. Switching a hero slot from an awakened Mythic (`level: 80, awakened: true`) to *Soul King* (`Divine`) automatically resets `awakened: false` and `level: 60` (**Review Focus #1**).
  2. `importStateJson` with malformed JSON returns `{ ok: false, errorUa }` without mutating state, and `sanitizeSquadAgainstCatalog` with unknown/deleted `gearId` or `amuletId` safely nulls out invalid references instead of crashing (**Review Focus #5**).
  3. Adding a custom Pet Amulet or Raid Gear item merges it into `effectiveCatalog` and persists to `localStorage`.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run src/store/__tests__/useAppStore.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `src/store/useAppStore.ts`**
  Implement `localStorage` persistence (`apl_optimizer_v1`), automatic sanitization, 1-click slot replacement action (used directly by Diagnostics & Wiki Codex `"Одягнути"` buttons), preset management, and custom entity upsert.

- [ ] **Step 4: Run test to verify it passes and commit**
  Run: `npx vitest run src/store/__tests__/useAppStore.test.ts`
  Expected: PASS.
  Commit: `git add src/store && git commit -m "feat: implement persistent squad presets, custom catalog overlay, and safe JSON import"`

---

### Task 6: Tactical Optimizer UI, Mismatch Advisor & Built-in Wiki Codex

**Files:**
- Create: `src/components/BossEncounterBar.tsx`
- Create: `src/components/DiagnosticsPanel.tsx`
- Create: `src/components/HeroSlotCard.tsx`
- Create: `src/components/PetSlotCard.tsx`
- Create: `src/components/SlotRankerModal.tsx`
- Create: `src/components/WikiCodexView.tsx`
- Create: `src/components/CustomEntityModal.tsx`
- Create: `src/components/PresetsModal.tsx`
- Modify: `src/App.tsx`, `src/main.tsx`
- Test: `src/__tests__/App.test.tsx`

**Interfaces:**
- Consumes: `useAppStore` (`src/store/useAppStore.ts`), `evaluateSquadAgainstBoss` (`src/engine/combatEngine.ts`), `rankCandidatesForSlot` & `diagnoseSquadLoadout` (`src/engine/advisorEngine.ts`).
- Produces: Complete multi-tab Ukrainian web application:
  1. **Вкладка «Оптимізатор Команди та Рейдів»:**
     - `BossEncounterBar`: Boss/Raid selector, Element picker, Duration (`60с / 120с / 180с`), Difficulty/DPS pressure (`Normal / Nightmare / Abyss`), and live KPI cards (`Реальний урон за бій`, `Командний DPS`, `Живучість фронту EHP & Таймер виживання`, active status uptimes `Burn / Bleed / Armor Break / Контроль`).
     - `DiagnosticsPanel`: Collapsible/highlighted **"Аналіз збірки: що не підходить і чим замінити"** cards showing exact mismatch reasons in Ukrainian, where replacement items drop, `+X%` impact gain, and 1-click **"Замінити"** buttons.
     - 4 `HeroSlotCard`s + `PetSlotCard` (with dedicated **Амулет пета / Pet Charm** slot, `Roll %`, `0–5★`, `Shiny`), inline Roll Grade (`D..X`) & `+0..+10` selectors, collapsible exact stat override inputs, and per-hero DPS share bar.
     - `SlotRankerModal`: Clicking any slot opens ranked candidates with `+% Урону по босу`, `+% EHP`, filter `"Тільки те, що фармиться зараз"` vs `"Включно з Трейдом"`, target Roll/`+Level` preview, and Ukrainian synergy explanation bullets.
  2. **Вкладка «База Спорядження та Героїв (Вікі)» (`WikiCodexView`):**
     - Sub-tabs: `Спорядження (Gear)`, `Герої (+ Пробудження)`, `Крести (всі 14)`, `Пети`, `Амулети петів`.
     - Search (EN + UA keywords) + filters by Role (`DPS / Tank / Support`), Rarity, and Drop Source (`Рейди`, `Elemental Rush`, `World Boss`, `Крафт / Сюжет`, `Яйця / Івенти`, `Тільки Трейд`).
     - Interactive `+0..+10` & Grade `D..X` stat preview on Gear cards, prominent **"Де вибити / Як отримати"** badge, **"Кому найкраще підходить"**, 1-click **"Одягнути в команду"**, and **"+ Додати нову річ (після апдейту)"** (`CustomEntityModal`).

- [ ] **Step 1: Write failing integration test in `src/__tests__/App.test.tsx`**
  Test that:
  1. App renders starter 4-hero squad + Pet + Pet Amulet, live Boss KPI metrics, and switches cleanly to the **"База знань (Вікі)"** tab showing Gear items with their Ukrainian drop sources (`Arsenal Horror`, `Elemental Rush`, `Blacksmith`).
  2. Clicking a Hero Gear slot opens `SlotRankerModal` with ranked candidates and `%` impact deltas, and clicking **"Одягнути"** updates the squad and recalculates Team Boss Damage.
  3. Equipping a mismatched item (e.g. *Mad Clown Scythe* with 0% Bleed or Tank helm on carry DPS) renders a mismatch warning in `DiagnosticsPanel` with a working 1-click replacement button.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run src/__tests__/App.test.tsx`
  Expected: FAIL.

- [ ] **Step 3: Implement all UI components and `src/App.tsx`**
  Build clean, high-contrast dark tactical UI with rarity color accents, zero visual clutter, responsive grid for side-by-side play next to Roblox, and crisp Ukrainian copy.

- [ ] **Step 4: Run full test suite and production build verification**
  Run: `npm test && npm run build`
  Expected: All unit & UI integration tests PASS, TypeScript `tsc -b` + `vite build` succeed with 0 errors.

- [ ] **Step 5: Commit UI implementation**
  Commit: `git add . && git commit -m "feat: build Ukrainian raid optimizer UI, mismatch advisor, and built-in wiki codex"`

---

### Task 7: GitHub Repository Creation (`MrAlexander7/AnimePixelLegends`) & Live GitHub Pages Deployment

**Files:**
- Modify (only if needed for repo name alignment): `README.md`

**Interfaces:**
- Consumes: Authenticated GitHub credentials for `MrAlexander7` (`repo` & `workflow` scopes) and `.github/workflows/deploy.yml` from Task 1.
- Produces: Public GitHub repository `https://github.com/MrAlexander7/AnimePixelLegends` with `main` branch pushed and GitHub Pages (`build_type: "workflow"`) active at `https://mralexander7.github.io/AnimePixelLegends/`.

- [ ] **Step 1: Add concise Ukrainian `README.md` documenting local run & auto-deploy workflow**
  Include live GitHub Pages URL, how to run locally (`npm install && npm run dev`), and how future edits pushed to `main` auto-update the live site. Commit `README.md`.

- [ ] **Step 2: Create `MrAlexander7/AnimePixelLegends` remote repository and push `main`**
  Create public repo `AnimePixelLegends` under `MrAlexander7` via GitHub REST API (using system git credential helper without printing credentials), set `git remote add origin https://github.com/MrAlexander7/AnimePixelLegends.git`, and run `git push -u origin main`.

- [ ] **Step 3: Enable GitHub Pages (`build_type: "workflow"`) and verify Actions deployment run**
  Enable Pages via `POST /repos/MrAlexander7/AnimePixelLegends/pages` (`{"build_type":"workflow"}`), trigger/verify the `Deploy to GitHub Pages` workflow run completes with `conclusion: "success"`, and verify HTTP `200` on `https://mralexander7.github.io/AnimePixelLegends/`.
