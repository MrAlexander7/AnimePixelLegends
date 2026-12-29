# Anime Pixel Legends v2.0 — Complete 108-Hero Roster, Team-Up Auto-Builder & Tactical UI Redesign (Design Spec)

**Date:** 2026-12-29  
**Game Target:** Roblox — *Anime Pixel Legends* (`Place ID: 127888232241302`, synchronized through **25–26 December 2026** *Masks & Reapers* + *Update 5: Guild Rework*)  
**Design Skills Applied:** `frontend-design` (5-phase Design Thesis + Swap Test + Visual Critique) & `uiux-designer` (`ui-ux-pro-max` Priority 1–10 UX, Accessibility, Contrast ≥ 4.5:1, 44×44px Touch Targets, Typography & Color Tokens)

---

## 1. Intent & The Why

Version 1.0 solved single-slot equipment impact comparison on Raid Bosses, but players still face a bigger core challenge: **assembling cohesive, high-performing 4-hero teams for every content mode in the game without digging through Discord patch notes and 400+ wiki pages**, especially after the **25–26 December 2026 updates** (*Masks & Reapers* banner + *Guild Rework / Owl Empress Raid*).

In *Anime Pixel Legends*, a strong team is defined by five interlocking systems:
1. **Complete Roster & Awakenings (108 Base Heroes / 208 Total Forms):** Including all 12 new *Masks & Reapers* limited fighters (*Masked Sovereign* [Divine], *Stitched Scythemaster* [Secret], *Twilight Wing* [Mythic], *Mask Maker* [Mythic], *Crescent Gourmet*, *Pale Lancer*, *Silent Raven*, *Violet Reader*, *Midnight Wing*, *Rookie Reaper*, *Iron Inquisitor*, *Petal Sprout*), *Dragonfire Brawler* (Dec 26 Reaper Guild Pass Mythic), and *Krampus* (Dec 25 Raid Mythic Support with *Puppet Strings* boss control).
2. **Official Team-Ups (26 Hero Bonds):** Pairing specific linked duo or trio heroes grants massive per-hero buffs (from **+30% up to +70% ATK**, `+20%` Damage Reduction, and wave-start `25% Armor Break`, `25% Weaken`, or `Bleed`), often allowing a bonded F2P Legendary/Epic pair to outperform unbonded higher-rarity units. Only one Team-Up applies per hero at a time (the active one with the highest ATK bonus), and bonuses work identically whether heroes are awakened or unawakened.
3. **Front-2 / Back-2 Positioning & Mode-Specific Rules:**
   - Enemies attack **Front Row (Slots 1 & 2)** first before reaching **Back Row (Slots 3 & 4)**.
   - **Elemental Rush** (*Puck, Ifrit, Adam, Guanyin, Statue of God*) enforces **strict mono-element entry** (only the boss's counter-element can enter!) and **halves all healing (`-50%`)**.
   - **Raids** (*Owl Empress, Arsenal Horror, Siege Golem, Krampus*) enrage (`+15%` boss damage every `10s`), fire heavy nukes at `18s` and every `26s`, and gain a `20% HP` shield.
   - **World Boss (*Abyssal Devil*)** rewards **Loot Bags** at exact damage milestones (`500K`, `5M`, `25M`, `100M+`).
   - **Ranked Arena (PvP)** prioritizes opening Burst, Speed/First-Ult timing, Crowd Control (*Time-Stop, Freeze, Puppet Strings, Energy Lock*), and Anti-Heal over slow 180s ramp.
4. **Hard Equipment Rules (Update 3.2–5):** A single hero **cannot equip two copies of the exact same Gear ID** (hard rule enforced in UI & solver), and **Overcap** converts every `10%` above Crit Chance / Dodge / Defense caps into `+1%` bonus ATK or HP (up to `+10%`).
5. **Account-Wide Buffs (Kitchen Food + Dec 26 Guild Skills):** 10 Kitchen foods and 15 Guild Skills across 3 trees shift team breakpoints.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
1. **100% Complete Game Roster & Dec 26 Catalog (`src/data/`):**
   - **All 108 Base Heroes** (with all documented Awakened transformations = 195–208 named forms, accurate rarities including *Masked Sovereign* as `Divine`, *Absolute Despair* in Reaper Chests, *Krampus* as Water Mythic Support, *Phantom Knight → Thousand Blades Knight* as Light Mythic Tank, *Silver Princess → Goddess of Light*, etc., and updated Dec 26 `6,000 Awakening Stones` Mythic awakening costs).
   - **All 26 Official Team-Ups** (all 25 wiki-documented duo/trio bonds + the Dec 25 *Mask and Maker* bond between *Masked Sovereign* & *Mask Maker*).
   - **115+ Gear Pieces** (all 108 developer tier-list Legendary/Mythic/Limited/Secret items + Divine *Golden Dragon Cannon*, *Glacier Leash*, *Mask of the Owl Empress* & Owl Empress raid gear, Reaper gear, and key Story craftables with exact map/material sources).
   - **All 14 Crests, 22+ Pets (incl. Winter Egg & Dec 26 *Reaper Raven*), and 12+ Pet Amulets/Charms.**
2. **«Мій Бокс» (My Roster) + 1-Click Smart Team Auto-Builder (`src/engine/teamBuilderEngine.ts`):**
   - Persistent **"Мій Бокс"** drawer/tab where players toggle which Heroes (and optionally Gear/Pets, with `"Усі базові F2P"`, `"Відмітити за рідкістю"`, or `"Використовувати весь відкритий шмот"`) they own.
   - **1-Click «Автозбірка найкращої команди під контент»** button: given the active Mode/Boss and the player's owned roster, automatically selects and positions the optimal 4-hero squad (**Slots 1–2 Frontline Tank/Bruiser + Slots 3–4 Backline Carry/Support**), maximizing active **Team-Up Bonds**, enforcing **Elemental Rush mono-element restrictions** when active, and auto-distributing non-duplicate Gear, Crests, Pet, and Pet Amulet across the 4 slots.
   - Explains in plain Ukrainian *why* those 4 heroes and positions were chosen (active Team-Ups, Front-2 survival, Burn/Bleed/Armor Break coverage, Elemental match).
3. **Interactive Team-Up Bond Visualizer & Partner Suggestions:**
   - Live Team-Up Bond indicators connecting active paired/trio heroes on the 2×2 Formation Deck.
   - **"Кого додати для зв'язки?"** hints on each hero card showing available Team-Up partners (and highlighting which partners are already in the user's "Мій Бокс").
4. **Curated Content Blueprints & Progression Roadmap:**
   - Built-in 1-click Meta & F2P Team Blueprints (*F2P Старт із Team-Up +70% ATK*, *Перші Рейди 20k→69k*, *Owl Empress & Reaper Мета 26.12*, *Burn-пачка*, *Bleed-пачка*, *5 Моно-стихійних пачок під Elemental Rush*, *Ranked Arena PvP Контроль/Бурст*) with budget slot substitutions and a 3-step **"Що фармити далі"** progression guide.
5. **All Content Modes Including Ranked Arena (PvP) + Kitchen & Guild Buffs:**
   - Mode Switcher supporting **Raids** (*Owl Empress, Arsenal Horror, Siege Golem, Krampus*), **Elemental Rush** (*Puck, Ifrit, Adam, Guanyin, Statue of God* — enforcing mono-element & `-50%` healing), **World Boss** (*Abyssal Devil* with Loot Bag counter `1..4+ bags`), **Guild Boss** (*Spiral Nemesis 30M HP*), **Story / World 2 Abyss** (*up to Ant Nest 480k*), **Infinite Mode**, and **Ranked Arena (PvP)** (scoring Burst Window 15s, First-Ult Speed, Control/Energy-Lock score, Anti-Heal, and Front-2 EHP).
   - Compact **Kitchen Food & Guild Skills (Update 5)** buff bar so players can toggle active account buffs.
6. **Full UI/UX Redesign via `frontend-design` & `uiux-designer` Installed in `.agents/skills/`:**
   - Install both open-source skills locally into `.agents/skills/frontend-design` and `.agents/skills/uiux-designer`, run `uiux-designer`'s Python design-system & UX rules audit, and execute a cohesive visual redesign obeying Section 5 below.

### Non-Goals & Anti-Goals
- **Non-Goals:** Reading Roblox client memory, live Auction House gem scraping, or automated macroing.
- **Anti-Goals:** Generic purple-gradient AI dashboard chrome; small `<36px` cramped tap targets; allowing illegal loadouts that the real game forbids (such as 2 identical Gear pieces on the same hero, duplicate heroes across slots, or wrong-element heroes inside Elemental Rush without an explicit lock/warning).

---

## 3. Constraints

- **Stack & Hosting:** Static React 19 + TypeScript + Vite + Tailwind CSS v4 + Vitest, auto-deployed to `https://mralexander7.github.io/AnimePixelLegends/` via GitHub Actions on every push to `main`.
- **Performance Budget:** Auto-building a 4-hero + 8-gear squad out of up to 108 owned heroes and 115+ gear items must complete synchronously in **< 35ms** on client hardware (using role/score pre-filtering + exact combinatorial evaluation over top candidates + Team-Up bond graph).
- **Accessibility & Touch Floor (`uiux-designer` P1 & P2):** All text/badge pairs must maintain **≥ 4.5:1** WCAG AA contrast; primary interactive controls must meet **44×44px** touch targets on mobile/tablet; keyboard navigation (`Escape` modal close, `:focus-visible` outline) and `prefers-reduced-motion` must be respected.

---

## 4. Approaches Considered

1. **Approach 1 (Selected): Integrated «Tactical Command Deck» + Persistent «My Roster» 1-Click Auto-Builder**
   - Combines Mode Switcher (PvE + Ranked Arena PvP), 2×2 Front/Back Formation Deck with live Team-Up Bond rails, 1-Click Auto-Builder from owned heroes, Meta Blueprints, Mismatch Advisor, and Full 108-Hero / 115-Gear Wiki Codex in one responsive app.
2. **Approach 2 (Rejected): Multi-Step Onboarding Wizard**
   - Too slow for iterative slot tweaking and boss switching once a player already set up their roster.
3. **Approach 3 (Rejected): Separate Mode-Specific Calculators**
   - Forces duplicate roster/gear entry across Raids, Elemental Rush, and PvP pages.

---

## 5. Visual Design Thesis (`frontend-design` + `uiux-designer`)

### 5.1 Design Thesis & World
- **World:** *Tactical Pixel-Armory Command Deck* — an authoritative night-operations battle planner built around a 2-Front / 2-Back formation board, elemental domain seals, and illuminated hero bond circuits.
- **Color System (6 Named Hex Tokens, WCAG AA ≥ 4.5:1):**
  - `Canvas Ink`: `#0B101B` (deep midnight slate canvas)
  - `Deck Surface`: `#131B2E` (formation cards & panels) / `#1A2540` (elevated active slot & hover surface)
  - `Structural Rule`: `#263554` (crisp 1px hairlines + 2px pixel-chamfer corner ticks on active hero slots)
  - `Primary Chalk`: `#F1F5F9` (headlines, figures, hero names — 15.2:1 contrast)
  - `Tactical Slate`: `#9FB0C7` (secondary copy & drop sources — 6.8:1 contrast on `#131B2E`)
  - `Solar Crest Gold`: `#F59E0B` (`#0B101B` dark text on primary buttons = 10.4:1 contrast; `#FBBF24` on dark cards = 9.8:1)
  - *Semantic Signals:* `#34D399` (Active Team-Up Bond & `+Impact`), `#FB7185` (Enrage Wipe / Illegal Slot / `-Impact`), `#38BDF8` (PvP Control / Shield / Elemental Lock).
- **Typography Pairing (Full Ukrainian Cyrillic Support):**
  - *Display / Tactical Headers:* **`Unbounded`** (`500/600`, tight display scale for mode titles, formation zone headers, and KPI callouts — geometric arcade-tactical character).
  - *Body / Ukrainian Explanations:* **`IBM Plex Sans`** (`400/500/600`, `14–16px`, `1.5` line-height — effortless Cyrillic readability during long raid sessions).
  - *Data / Rolls / Timers:* **`JetBrains Mono`** (`tabular-nums` for DPS, EHP, `[S · +10]`, drop `%`, and raid timers).
- **Layout & Signature Element (Swap-Test Verified):**
  - **2×2 Formation Grid (`Передня лінія: Слоти 1–2 [Під ударом]` | `Задня лінія: Слоти 3–4 [Беклайн]`) + Companion Pet/Amulet Dock**, connected by **Active Team-Up Bond Strips** displaying active bond badges (`+30%..+70% ATK`) and 1-click **"Додати пару зі свого Боксу"** chips.
  - Passes the **Swap Test**: removing the title still unmistakably identifies a 4-unit front/back elemental squad RPG with Team-Up bonds, Raid Enrage/Nuke timers, Elemental Rush domain locks, and World Boss loot-bag milestones.

---

## 6. Combat, Team-Up & Auto-Builder Mechanics (`src/engine/`)

1. **Team-Up Resolution (`resolveActiveTeamUps(heroIds, teamUpsCatalog)`):**
   - Checks all 26 Team-Ups; a Team-Up is active when **all** of its `heroIds` (2 for duos, 3 for trios) are present in the 4-hero squad (works identically whether awakened or unawakened).
   - If a hero belongs to two active Team-Ups simultaneously, only the one with the **higher `atkPct` bonus** applies to that hero (matching the exact documented in-game rule!).
   - Applies per-hero `atkPct`, `hpPct`, `atkSpeedPct`, `critChancePct`, `critDmgPct`, `specialDmgPct`, `energyGainPct`, `lifestealPct`, `dodgePct`, `damageReductionPct`, and wave-start debuffs (`ArmorBreak 25%`, `Weaken 25%` reducing boss incoming DPS, `Bleed`, `Slow`).
2. **Hard Game Rules & Overcap (`Update 3.2–5`):**
   - **No Same-Hero Duplicate Gear:** Equipping the same `gearId` in Slot 0 and Slot 1 of the same hero is blocked in `SlotRankerModal` / Auto-Builder (or automatically swapped if already in the other slot of that hero), and flagged as illegal if imported via legacy JSON. (Different heroes *can* wear copies of the same gear ID.)
   - **Front-2 Damage Distribution:** Slots 0 and 1 share frontline pressure (`70%` primary Tank in Slot 0, `30%` secondary off-tank/bruiser in Slot 1; if Slot 0 is empty, Slot 1 takes `100%`), rewarding placing Tank + durable Fighter in Slots 1–2 and fragile Ranged DPS/Support in Slots 3–4!
   - **Overcap Conversion:** Every `10%` of Crit Chance above `100%` (or Defense above `80%` / Dodge above `60%`) grants `+1%` bonus ATK (for Crit) or `+1%` bonus HP (for Def/Dodge), capped at `+10%` each.
   - **Mode Modifiers:**
     - *Elemental Rush:* `healingMultiplier = 0.5`; heroes whose `element !== boss.requiredCounterElement` deal `0` damage (ineligible) and trigger a critical mode lock banner with 1-click **"Зібрати дозволену моно-команду"**.
     - *Raids:* Models Enrage (`+15%` incoming boss DPS per 10s averaged over fight + `18s/26s` nuke survival check against Frontline EHP) and `20% HP` boss shield factor.
     - *World Boss:* Computes total 180s damage and maps to **Loot Bag Tier** (`<500K: 0`, `500K+: 1`, `5M+: 2`, `25M+: 3`, `100M+: 4+ мішків`).
     - *Ranked Arena (PvP):* Evaluates a 25s PvP Arena Score combining **Opening 10s Burst DPS (45%)**, **Control & Energy-Lock / Anti-Heal Utility (25%)**, **First-Ult Cycle Speed (15%)**, and **Front-2 Survival EHP (15%)**.
   - **Kitchen & Guild Buffs:** Optional account buff state (`kitchenBuffId`, `guildSkillTier: 'None' | 'Mid (Lv.35)' | 'Max (Lv.75)'`) adding documented team-wide ATK / HP / Boss DMG / Energy multipliers.
3. **1-Click Smart Team Auto-Builder (`autoBuildBestTeam(ownedRoster, modeConfig, catalog)`):**
   - **Builder's Call — Owned Hero Awakening & Gear Copy Counts in «Мій Бокс»:**
     - Each owned Hero in `OwnedRoster` stores `{ owned: boolean; awakened: boolean }` with an inline 1-click `[Awk]` toggle on its card (plus bulk actions *"Пробудити всіх Rare–Legendary"* and *"Пробудити всіх Mythic"*), so unawakened `Lv.60` Mythics (requiring 6,000 Awakening Stones) are scored honestly against awakened F2P bonded pairs.
     - Each owned Gear piece in `OwnedRoster` stores a physical copy count `copies: 0..4` (clicking once sets `×1` copy, with `+ / -` stepper up to `×4`), plus a 1-click mode toggle **"Пісочниця (весь шмот без ліміту копій)"** for pure meta theorycrafting. In *"Мій шмот"* mode, Auto-Builder distributes physical copies across the 4 heroes without cloning a single `×1` Secret/Divine weapon onto multiple heroes (and never puts 2 identical Gear IDs on the same hero). Target Auto-Builder Crest tier is selectable (`Legendary 1%` / `Mythic 0.1%` / `Secret BiS`).
   - **Builder's Call — Optional Boss Status Immunity Toggles:**
     - `BossDef` supports `immunities?: ('Burn' | 'Bleed' | 'Control')[]` (default `[]` unless documented or toggled by the player in the Boss Bar), zeroing matching status uptime when active so future status-immune raid phases or PvP cleanses are supported without inventing undocumented boss immunities.
   - Filters `catalog.heroes` to `ownedHeroes` (and further filters to `requiredCounterElement` in Elemental Rush).
   - Evaluates candidate 4-hero combinations using a fast two-stage solver:
     - Stage 1: Scores individual owned heroes (respecting each hero's `awakened` flag) for the target mode + enumerates all **complete Team-Up duos/trios** available inside `ownedHeroes` so high-synergy F2P bonds (`+50%..+70% ATK`) are ALWAYS tested!
     - Stage 2: Builds candidate 4-hero lineups ensuring role balance (`>= 1` Frontline Tank/Bruiser when available + `>= 1` Support/Healer on high-pressure modes + top DPS/Team-Up carries), orders them optimally into **Front Row (Slots 1–2: highest EHP/Tank)** and **Back Row (Slots 3–4: fragile DPS/Support)**, assigns best available non-duplicate Gear copies, Crests, Pet, and Pet Amulet, and returns the highest-scoring squad + Ukrainian explanation summary!

---

## 7. What Is Left to the Builder

- Exact base stat curves for lower-rarity Rare/Epic/Legendary heroes and secondary C/D-tier gear items where public wiki pages only list rarity, developer tier (`S` through `D`), role, awakening cost, and drop source — derive consistent, monotonic stat templates strictly calibrated by `(Rarity × Developer Tier × Role)` while preserving all explicitly documented exact numbers (*Soul King*, *Masked Sovereign*, *Abyssal Carapace*, *Glacier Leash*, *Arsenal Horror's Maw*, *Hellfire Fang*, all 14 *Crests*, all 26 *Team-Ups*, all *Awakening* pairs & costs, and all *Drop Sources*).
- Exact sub-navigation tabs layout (`Командний Центр`, `Мій Бокс та Автозбірка`, `Готові Мета-Шаблони`, `Повна Вікі-База (108 героїв / 115+ шмоток)`), provided primary flows take 1–2 clicks and pass responsive checks at `390px` and `1440px`.
