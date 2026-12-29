# Anime Pixel Legends — Team & Equipment Raid Impact Optimizer (Design Spec)

**Date:** 2026-12-29  
**Game Target:** Roblox — *Anime Pixel Legends* (`Place ID: 127888232241302`)  
**UI Language:** Ukrainian (with canonical English in-game names + Ukrainian search aliases/explanations)

---

## 1. Intent & The Why

Players in *Anime Pixel Legends* assemble a **4-Hero squad + 1 Active Pet (with an equipped Pet Amulet / Charm)**, equipping **2 Gear pieces + 1 Crest per Hero**. When pushing **Raid Bosses, World Bosses, Guild Bosses, and Elemental Rushes**, raw item rarity or sheet stats are deceptive:

1. **Roll Grade & Upgrade Scaling:** Every Gear drop rolls a quality grade (`D`, `C`, `B`, `A`, `S`, `X`) and scales from `+0` to `+10` via enhancements/duplicate limit breaks. A high-roll `+10` piece frequently outperforms an unupgraded higher-rarity `+0` piece with a low roll.
2. **Team-Wide Synergies & Non-Stacking Debuffs:** Gear actives (typically 25s cooldown) and passives interact across all 4 heroes. For example, *Gun Devil's Maw* applies **30% Armor Break** (amplifying the entire squad's boss damage, while a second identical debuff has overlapping/redundant uptime), whereas *Hellfire Fang* and *Fused Devil Scythe* grant **+35% damage vs Burning targets** (massive impact if a hero/item applies Burn, dead passive otherwise).
3. **Pet + Pet Amulet (Charm) Multipliers:** Pets have roll percentages (`75%–125%` / `D–S`), Star upgrades (`0–5★`), `Shiny` (`+10%`), team-wide buffs, active skills, and an equipped **Pet Amulet (Charm)** that boosts pet scaling and/or grants team combat bonuses.
4. **Frontline Survival Threshold:** Against endgame bosses, if the frontline Tank dies before the fight timer expires, fragile DPS units wipe immediately. Swapping a greedy DPS item for survivability/support gear can increase **actual total boss damage dealt** over the run.

**Goal of this project:** Build a fast, zero-backend web application where the player configures their 4-hero squad + pet/amulet in a couple of clicks, picks a Boss/Raid target, and immediately sees **which Gear, Crest, Pet, or Pet Amulet gives the maximum real impact for the team**—with `%` deltas and plain-Ukrainian explanations—and automatically updates live on **GitHub + GitHub Pages** whenever edits are pushed.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
1. **2-Click Quick Loadout Input + Optional Exact Overrides:**
   - Select Hero (`Level 1–80`, `Awakened` toggle, `Limit Break 0–5`).
   - Select 2 Gear items per Hero (`Roll Grade D/C/B/A/S/X` + `Upgrade +0…+10`), with an optional collapsible **"Точні цифри зі статів"** override panel for comparing two specific drops of the same item.
   - Select 1 Crest per Hero.
   - Select 1 Active Pet (`Roll % 75–125` / Grade preset `D…S`, `Stars 0–5★`, `Shiny` toggle) + **1 Pet Amulet (Charm)** equipped on the pet.
2. **Boss & Raid Encounter Selector:**
   - Built-in boss presets (*Owl Empress Raid*, *Gun Devil Raid*, *Abyssal Devil World Boss*, *Golden Sky Emperor*, *Krampus Raid*, *Guild Boss*, *Elemental Rush — Fire / Water / Nature / Light / Dark*).
   - Adjustable encounter parameters: Fight Duration (`60s / 120s / 180s`), Boss Element, Boss Base Mitigation/Armor, and Boss Incoming DPS Tier (Low / Raid Standard / Hard-Endgame) to test frontline survival.
3. **"Що дасть більше імпакту?" Slot Ranker & Advisor:**
   - Clicking any equipment slot (Gear 1, Gear 2, Crest, Pet, or Pet Amulet) opens an instant ranked list of all candidate items sorted by **Practical Team Boss Damage Delta (`%`)** (and toggleable sort by **Sustained Team DPS** or **Frontline EHP**).
   - Allows setting a comparison Roll Grade & Upgrade Level (e.g., *"Show candidates at Roll A +5"* vs my current equipped piece) so players know both **what to equip right now** and **what to farm/upgrade next**.
   - Auto-Advisor banner highlighting the top 3 highest-impact upgrades/swaps across the entire squad (including *"Upgrade existing Weapon X from +3 → +10"* vs *"Reroll Crest on Carry"* vs *"Equip Armor Break item on Slot 3"*).
4. **Side-by-Side A/B Item & Build Comparator:**
   - Compare two builds or two specific rolled Gear/Amulet drops side-by-side, showing exact delta in:
     - **Total Boss Damage over Fight** (accounting for tank survival time)
     - **Team DPS (Sustained)**
     - **Frontline Tank EHP & Expected Survival Time**
     - **Ukrainian Breakdown Reasons** (e.g., *"+16.4% урону пачки за рахунок 30% Armor Break"*, *"+28.0% особистого DPS завдяки синергії з Burn від Crimson Lioness"*, *"Попередження: дублювання Armor Break дає лише +3.2% додаткового аптайму"*).
5. **Smart Mismatch Diagnostics & Replacement Advisor ("Чому не підходить і на що замінити"):**
   - Automatically inspects every equipped Gear, Crest, Pet, and Pet Amulet on the squad and flags suboptimal or mismatched choices (`critical` / `warning` / `tip`) with a plain-Ukrainian reason **why** (e.g., Tank gear on a DPS hero; dead conditional passive like `+35% vs Burn` on *Hellfire Fang* when squad Burn uptime is near 0%, or `+35% vs Bleed` on *Mad Clown Scythe* with 0% Bleed; redundant overlapping *Armor Break* items; wrong-role Crest; fragile DPS crest/gear on a frontline Tank that dies early; outgrown early-game gear).
   - For every flagged slot, immediately lists **concrete replacement options** (both accessible Farmable/Craftable upgrades and Endgame Best-in-Slot) with their `+%` team impact gain, exact **Drop Source ("Де взяти")**, and a **1-click "Замінити"** button.
6. **Built-in Full Game Wiki / Equipment & Roster Codex ("База спорядження та героїв без Вікі"):**
   - Dedicated searchable & filterable directory tab containing **all documented Heroes (Rare → Divine + Awakened forms), all Gear (DPS / Tank / Support), all 14 Crests, all Pets (including all Tailed Beasts, Pet Egg, Beast Egg, and Event pets), and Pet Amulets/Charms**.
   - Every entry shows its **exact Drop Source & Acquisition Method** (Raid name, Elemental Rush boss, World Boss, Story Chapter / Blacksmith fragment craft cost, Egg & `%` drop chance, or *Trading Only* for retired items), full stat ranges (`+0` to `+10` interactive preview), Ukrainian description of passives/actives, recommended heroes/roles, and a 1-click **"Приміряти в команду"** action.
7. **Custom Database Editor & Local Persistence:**
   - Save multiple named Squad Presets in `localStorage`.
   - Add or edit custom Heroes, Gear, Crests, Pets, and Pet Amulets directly in the UI (`localStorage` overlay merged cleanly over `src/data/` defaults) + Export/Import full state as JSON.
8. **GitHub Repository + GitHub Pages Live Auto-Update:**
   - Automated `.github/workflows/deploy.yml` building and deploying to **GitHub Pages** on every `git push` to `main`. When the user asks for code/data changes in future chats, committing and pushing updates both GitHub and the live web URL within ~60 seconds.

### Non-Goals
- Reading Roblox memory, network traffic, or automating gameplay inside the Roblox client.
- Trading marketplace / gem price W-F-L calculator.
- Spatial 2D wave-pathing simulation (focus is Boss/Raid combat throughput, cooldown/debuff cycles, and frontline survival).

### Anti-Goals
- Requiring manual typing of 5+ individual numbers before seeing any calculation (Grade + `+Level` presets must work out-of-the-box).
- Calculating isolated single-hero "sheet DPS" that double-counts non-stacking boss debuffs or awards conditional `+35% vs Burn` damage when the squad has 0% Burn uptime.
- Introducing any backend server dependency that would prevent free static hosting on GitHub Pages.

---

## 3. Constraints

- **Tech Stack:** React 19 + TypeScript + Vite + Tailwind CSS + Vitest (unit tests for combat math engine and ranking accuracy).
- **Static Deployment Compatibility:** Vite `base` configured dynamically (`process.env.GITHUB_REPOSITORY ? '/' + repoName + '/' : './'`) so the build works both locally (`npm run dev` / `npm run preview`) and on `https://<username>.github.io/<repo>/` without broken asset paths.
- **Git / GitHub Environment:** Git `2.53.0` and GitHub credentials for `MrAlexander7` (`repo` and `workflow` scopes) are active locally. During setup we will create/connect `https://github.com/MrAlexander7/AnimePixelLegends` and enable automatic GitHub Pages deployment (`https://mralexander7.github.io/AnimePixelLegends/`).
- **Game Formula Transparency:** Because Roblox *Anime Pixel Legends* does not publish server-side Lua source code, combat math uses documented wiki/community stat ranges, cooldowns, status durations, and transparent multiplicative buckets—and exposes a breakdown panel + custom item editor so numbers can be tuned effortlessly after game patches.

---

## 4. Approaches Considered

1. **Approach 1 (Selected): Static Web SPA (React + TypeScript + Vite + Tailwind) + GitHub Pages CI/CD**
   - *Pros:* Instant `<5ms` client-side recalculations across all items, works in any desktop/mobile browser next to Roblox, zero server maintenance, automatic live updates on GitHub Pages upon every `git push`.
   - *Cons:* Runs in a browser tab rather than as a transparent OS window overlay on top of fullscreen Roblox.
2. **Approach 2 (Rejected): Windows Desktop Overlay (Tauri / Electron)**
   - *Pros:* Always-on-top window over single-monitor fullscreen Roblox.
   - *Cons:* Heavy native build toolchain, Windows-only `.exe` redistribution instead of instant live web updates via GitHub Pages.
3. **Approach 3 (Rejected): Web App + Local Python FastAPI OCR & Wiki Scraper**
   - *Pros:* Clipboard screenshot OCR for item stats.
   - *Cons:* Requires launching two local processes and breaks pure static hosting on GitHub Pages.

---

## 5. Architecture & Combat Calculation Specification (User-Decided Scope + Deterministic Model)

### 5.1 Entity & Slot Schema (`src/types/`)

- **Elements:** `'Fire' | 'Water' | 'Nature' | 'Light' | 'Dark'`
  - *Elemental Matchup Table:* Fire > Nature > Water > Fire (`1.25x` advantage, `0.85x` disadvantage); Light <-> Dark (`1.25x` offensive advantage against target, `1.15x` incoming boss damage penalty when tanking opposite Light/Dark). Neutral = `1.0x`.
- **Roles:** `'DPS' | 'Tank' | 'Support'`
- **Rarities:** `'Rare' | 'Epic' | 'Legendary' | 'Mythic' | 'Limited' | 'Secret' | 'Divine'`

#### Hero Slot (`4 slots` in Squad, unique heroes)
- `heroId`: Reference to catalog Hero (`baseAtkAt60`, `baseHpAt60`, `baseDefPct`, `baseCritChance`, `baseCritDmg`, `baseAtkSpeed`, `ultMultiplier`, `ultCooldownBase`, `element`, `role`, `bossDamageBonusPct`, `innateEffects[]` such as Burn application, Time-Stop/Freeze CC, Team ATK buff, Team Energy gen, Self-Revive/Heal).
- `level`: `1..80` (default `60`, or `80` when `awakened = true`; linear/curve scaling normalized around Lv.60 baseline, `+1.5%` base stats per level above 60 in addition to Awakening bonus).
- `awakened`: `boolean` (**Game Rule:** Only `Rare`, `Epic`, `Legendary`, and `Mythic` heroes can awaken at Level 60 -> unlocking Level 80 cap, `+20%` base HP & ATK, awakened title, and upgraded skill; `Secret` and `Divine` heroes have `canAwaken: false` and UI disables Awakening toggle for them).
- `limitBreak`: `0..5` (`+10%` base HP & ATK per step).
- `gear`: `[EquippedGear | null, EquippedGear | null]`
  - Rule: Two copies of the *exact same gear ID* on the same hero cannot double-trigger unique named passives/actives (UI warns and engine deduplicates named passive/active per hero).
- `crestId`: `string | null`

#### Equipped Gear
- `gearId`: Reference to catalog Gear (`role`, `rarity`, `source`, `statRangesAtBase`, `statRangesAtMax10`, `passiveEffect`, `activeAbility`).
- `rollGrade`: `'D' | 'C' | 'B' | 'A' | 'S' | 'X'`
  - Roll interpolation factor `r` within `[min, max]` roll spread: `D = 0.20`, `C = 0.40`, `B = 0.60`, `A = 0.80`, `S = 0.93`, `X = 1.00`.
- `upgradeLevel`: `0..10`
  - Enhancement & duplicate Limit Break factor `u = upgradeLevel / 10` scaling smoothly between base (`+0`) and max (`+10`) documented stat ranges (default `+10` multiplier `= 1.0 + 0.10 * upgradeLevel` for flat/percent stats when explicit `+10` range is derived from `+10%` per copy, or exact interpolation when explicit `+10` ceiling is known like *Abyssal Carapace*).
- `customOverrides?`: Partial stat dictionary (`atk`, `critChance`, `critDmg`, `atkSpeed`, `specialDmg`, `hp`, `defense`, `healing`, `dodge`, `energyGain`, `bossDmg`). When provided for a stat, overrides the formula value for that slot.

#### Crest
- Percentage stat modifiers (`hpPct`, `atkPct`, `specialPct`, `defensePct`, `speedPct`, `energyGainPct`, `dodgePct`, `critChancePct`, `critDmgPct`, `bossDmgPct`) + rarity & drop/pity metadata.

#### Active Pet + Pet Amulet (Charm)
- `petId`: Reference to catalog Pet (`rarity`, `role`, `teamBuffs`, `activeSkill` with `intervalSec`, `atkMultiplier` or `teamEnergyRestore` or `teamHealPct`).
- `rollPercent`: `75..125` (with quick grade buttons `D=80%`, `C=90%`, `B=100%`, `A=112%`, `S=125%`).
- `stars`: `0..5` (`+10%` pet output per star).
- `shiny`: `boolean` (`+10%` pet output).
- `amulet` (`EquippedPetAmulet | null`):
  - `amuletId`: Reference to catalog Pet Amulet / Charm (covers both Pet Charms/Skins like *Rare/Epic/Legendary/Mythic/Secret Dark Krampus Charm*, *Santa Saw Pup*, *Frost Crystal Charms*, and raid/event Pet Amulets).
  - `petStatMultiplierPct`: Boosts the equipped Pet's passive & active stats (e.g. `+2%` to `+15%`).
  - `teamModifiers`: Direct team-wide bonuses (`atkPct`, `hpPct`, `bossDmgPct`, `critDmgPct`, `speedPct`, `energyGainPct`) + optional `rollGrade` (`D..X`) / `customOverrides` so any newly released Pet Amulet with rolled or percentage stats is fully modeled.
  - Total Pet Effectiveness Multiplier:
    `(rollPercent / 100) * (1 + 0.10 * stars) * (shiny ? 1.10 : 1.0) * (1 + amulet.petStatMultiplierPct / 100)`.

### 5.2 Deterministic Boss Encounter Cycle Engine (`src/engine/combatEngine.ts`)

Evaluates `Squad + Pet/Amulet` against `BossConfig` (`durationSec`, `element`, `baseArmor`, `dpsPressure`) in `<1ms` per evaluation (enabling ranking 50+ items instantaneously):

1. **Pass 1 — Team Auras & Boss Debuff / Status Uptime:**
   - Aggregates team-wide buffs from Support heroes, Support gear actives/passives, Active Pet, and Pet Amulet.
   - Computes Boss Status Uptimes (`0..1`) over `durationSec`:
     - `burnUptime`: Combined independent uptime `1 - Π(1 - u_i)` from all heroes/gear applying Burn (*Crimson Lioness*, *The One*, *Hellfire Fang*, *Fused Devil Scythe*, etc.).
     - `bleedUptime` & total Bleed DoT DPS.
     - `armorBreakEffective`: Computes effective non-stacking Armor Break reduction over time (taking the strongest active Armor Break window + non-overlapping secondary windows capped at `100%` uptime, never naively summing two 30% breaks to 60%).
     - `bossControlUptime`: Time-Stop / Freeze / Slow windows (*Soul King*, *Fused Devil Scythe*) that pause or reduce Boss incoming attacks.
     - `teamEnergyBonusPerSec`: Flat & `%` energy generation delivered to allies.
2. **Pass 2 — Frontline Survivability (`EHP` & `expectedSurvivalSec`):**
   - Selects primary frontline unit (designated Tank slot 1, or highest EHP Tank-role hero).
   - Computes `FinalHP`, `DamageReduction` (capped at `80%`), `Dodge` (capped at `60%`), `Undying` duty cycle (e.g. *Abyssal Carapace* `3s / 25s`), Self-Revive buffer, and Team Healing/Shielding per second (scaled by `healing` stats).
   - Computes `effectiveIncomingBossDPS = boss.dpsPressure * (1 - bossControlUptime * 0.65) * elementalDamageTakenMult * (1 - DamageReduction) * (1 - Dodge) * (1 - undyingDutyCycle)`.
   - `netDrainPerSec = max(1, effectiveIncomingBossDPS - teamSustainHPS)`.
   - `expectedSurvivalSec = min(durationSec, FrontlinePoolHP / netDrainPerSec)`.
   - `combatUptimeFactor`: If frontline survives `durationSec`, `1.0`. If frontline falls at `t_dead < durationSec`, remaining backline survives a brief grace window (`min(durationSec - t_dead, 8s)` at reduced efficiency) so `practicalDamageFactor = (t_dead + grace * 0.5) / durationSec`, surfacing realistic value for Tank/Support gear on Lethal raids!
3. **Pass 3 — Per-Hero & Pet Boss Damage Throughput:**
   - For each Hero:
     - `FinalATK = BaseATK * (1 + sumAtkPct)` + flat `GearATK * (1 + crestAndAuraAtkPct)`.
     - Ramping ATK passives (e.g., *Gun Devil's Maw* `+4%/hit` up to `+40%`) computed accurately over `totalHits = durationSec * FinalAtkSpeed` (`averageRampBonus` over the fight).
     - `CritMultiplier = 1 + min(1.0, FinalCritChance) * (FinalCritDamage - 1.0)` (baseline Crit Damage `1.50x` + bonus Crit Damage%).
     - `BasicDPS = FinalATK * FinalAtkSpeed * CritMultiplier`.
     - `UltCycleTime = HeroUltBaseCD / (1 + FinalEnergyGainPct + teamEnergyFactor)`.
     - `UltDPS = (FinalATK * HeroUltMult * (1 + FinalSpecialDmgPct) * CritMultiplier) / UltCycleTime`.
     - `GearActiveDPS`: Sum of equipped gear offensive actives (`(FinalATK * activeMult * (1 + FinalSpecialDmgPct)) / activeCD`) + status DoTs (`Burn` / `Bleed` scaled appropriately).
     - `ConditionalSynergyMult = 1 + sumConditionalBonuses` (e.g., `+0.35 * squad.burnUptime` for *Hellfire Fang* / *Fused Devil Scythe*).
     - `TargetMult = ElementalOffenseMult * (1 + HeroAndGearBossDmgPct) * BossMitigationMult(boss.baseArmor, armorBreakEffective)`.
     - `HeroSustainedDPS = (BasicDPS + UltDPS + GearActiveDPS) * ConditionalSynergyMult * TargetMult`.
   - Plus `PetActiveDPS` from offensive pets (*Ten-Tails*, *Cursed Queen*, *Reaper Raven*) scaled by Pet Effectiveness Multiplier.
   - `TeamSustainedDPS = sum(HeroSustainedDPS) + PetActiveDPS`.
   - `PracticalTotalBossDamage = TeamSustainedDPS * durationSec * practicalDamageFactor`.

---

## 6. Comprehensive Seeded Game Database (`src/data/`)

Shipped out-of-the-box with the full documented *Anime Pixel Legends* catalog and drop-source guide (plus UI Custom Editor for future patches):
- **Heroes (35+ covering Rare → Divine + Awakened transformations):**
  - *Divine (cannot awaken):* *Soul King*.
  - *Secret (cannot awaken):* *Number One Hero*, *Crimson Lioness*, *Final Moon Fang*, *Contract Queen*, *Absolute Despair*, *Masked Sovereign*, *Stitched Scythemaster*.
  - *Mythic (with Awakened forms):* *Pure-White Devil ➔ Guardian Overseer*, *Wind Spirit Mage ➔ Spirit Saint*, *Ashen Knight Commander ➔ Knight of the Severed Universe*, *Anti-Magic Swordsman ➔ All-Creation Devil*, *Lion of Pride ➔ The One*, *Sorcerer King ➔ Overlord of Death*, *Phantom Knight ➔ Thousand Blades Knight*, *White Hawk ➔ Wing of Darkness*, *Demon Lord of the Tempest ➔ Void God Tempest*, *Cosmic Fear Monster ➔ Awakened Cosmic Monster*, *Dragonfire Brawler ➔ Infernal Dragon Fist*, *Gangstar ➔ Requiem Gangstar*.
  - *Legendary (with Awakened forms):* *Stone World Scientist ➔ Grand Kingdom Scientist*, *Water Goddess ➔ Goddess of the Sacred Flood*, *Hairpin Healer ➔ Rejection Princess*, *Limitless Sorcerer ➔ Six-Eyes Honored One*, *Sun God ➔ Sun God Pirate*, *Nine-Tails Sage ➔ Six Paths Sage*, *Serious Hero ➔ Caped Baldy*, *Sky Dragon Slayer ➔ Dragon Force Slayer*, *Archmage of Ruin ➔ Crimson Explosion Mage*.
  - *Epic & Rare (F2P Awakening carries):* *Masked Swordsman ➔ Hollow Mask Vizard*, *Butterfly Healer ➔ Insect Pillar*, *Thunder Slayer ➔ Thunder God Speed*, *Flame Swordsman ➔ Flame Hashira*, *Shadow Assassin ➔ Monarch of Shadows*, *Green Beast ➔ Eight Gates Master*, *Copy Ninja ➔ Sharingan Hokage*, *Desert Gourd Mage ➔ Sand Sovereign*.
- **Gear (28+ across DPS / Tank / Support with Drop Sources & Availability Tags):**
  - *DPS:* *Golden Dragon Cannon* (Divine — Golden Sky Emperor Boss), *Arsenal Horror's Maw / Gun Devil's Maw* (Secret — Arsenal Horror Raid), *Hellfire Fang* (Secret — Ifrit Elemental Rush), *Fused Devil Scythe* (Secret — Twin Devils / Trading), *Mad Clown Scythe* (Secret — Ant Nest / Trading, `+35% vs Bleed`), *Staff of Seven Jewels* (Secret — Siege Golem Raid), *Glacier Leash* (Secret — Krampus Raid), *One-Eyed Mask* (Secret — Reaper Chest 0.3% / Trading), *Mask of the Owl Empress* (Secret — Owl Empress Raid), *Hand of God Charm* (Secret — Boss / Trading), *Arsenal Horror Rifle* (Mythic — Arsenal Horror Raid), *Lance of the First* (Mythic — Siege Golem Raid), *Frostlord BioBracer* (Legendary — Story / Craft), *Lanza del Relampago* (Legendary — World 2 Story Drop), *Ribcage Arm Cannon* (Epic — Early Story / Blacksmith).
  - *Tank:* *Abyssal Carapace* (Secret — Abyssal Devil World Boss), *Arsenal Horror Heart* (Secret — Arsenal Horror Raid, wave resurrect), *Undying Rose Bulwark* (Secret/Limited — Event / Trading Only), *Twin Devil Mantle* (Secret — Twin Devils / Trading), *Owl Empress Feather Cloak* (Mythic — Owl Empress Raid), *Witch's Hat* (Legendary — Story / Craft), *Cosmos Shroud* (Legendary — Story / Event), *Palehorn Helm* (Legendary — Blacksmith 150 Hollow Desert Ch.7 fragments), *Ribcage Plate* (Epic — Early Story).
  - *Support:* *Crown of the Black Eclipse* (Secret — Void Event / Trading Only), *Cloud Lotus Throne* (Secret — Golden Sky Emperor Boss), *Twin Soul Pendant* (Secret — Twin Devils / Trading), *Heavenly Dragon Mantle* (Secret — Raid / Exchange), *Owl Empress Soul Lantern* (Mythic — Owl Empress Raid), *Eclipse Scepter* (Mythic — Elemental Raid), *Hexlord Staff* (Legendary — Story / Craft), *Arachne Spider Brooch* (Epic — Early Story).
- **All 14 Official Crests:**
  - *Secret (0.001%, 10k pity):* *Void Monarch*, *Celestial Sovereign*.
  - *Mythic (0.1%):* *Drums of Liberation (Drums of the Sun)*, *Twin Dragon Sovereign*, *Moonlight Miracle*.
  - *Legendary (1%):* *Eternal Dragon (Everlasting Dragon)*, *Phoenix of Rebirth*, *Perfect Susanoo*.
  - *Epic (10%):* *Crimson Insight*, *Frozen Soul*, *Water Breathing*.
  - *Common/Rare (88.9%):* *Wings of Freedom*, *Thunder Breathing*, *Will of Fire*.
- **Pets (22+ across Pet Egg, Beast Egg, Winter/Frost & Season):**
  - *Divine:* *Wish Dragon* (Pet Egg `0.001%`), *Frost Chimera* (Frost Crystals).
  - *Secret:* *Ten-Tails* (Beast Egg `0.5%`), *Cursed Queen* (Pet Egg `0.01%`), *Aurora Wolf* (Winter Egg), *Reaper Raven* (Guild Reaper Season).
  - *Mythic (All 9 Tailed Beasts + Meta):* *One-Tail Tanuki*, *Two-Tail Cat*, *Three-Tail Turtle*, *Four-Tail Ape*, *Five-Tail Horse*, *Six-Tail Slug*, *Seven-Tail Beetle*, *Eight-Tail Ox*, *Nine-Tail Chakra Fox*, *Wheel Guardian*.
  - *Legendary / Epic / Rare:* *Monkey King* (Pet Egg `11%`), *Santa Saw Pup* (Pixelmas), *Sky Cat*, *Boss Toad*, *Sage Cat*, *Pilot Duck*.
- **Pet Amulets / Charms (12+):** *Dark Krampus Amulet / Charm* (Secret), *Frost Crystal Sovereign Amulet* (Secret), *Golden Sky Pet Amulet* (Secret), *Reaper Soul Pet Charm* (Mythic), *Pixelmas Bell Amulet* (Mythic), *Beast Chakra Amulet* (Mythic), *Owl Feather Pet Charm* (Mythic), *Santa Saw Charm* (Legendary `+6%`), *Mythic Pet Skin/Charm* (`+8%`), *Legendary Pet Charm* (`+6%`), *Epic Pet Charm* (`+4%`), *Rare Pet Charm* (`+2%`).
- **Boss / Raid Presets (8):** *Owl Empress Raid*, *Arsenal Horror (Gun Devil) Raid*, *Siege Golem Raid*, *Abyssal Devil (World Boss)*, *Golden Sky Emperor (Secret Boss)*, *Krampus Raid*, *Weekly Guild Boss*, *Elemental Rush (Selectable Element)*.

---

## 7. What Is Left to the Builder

- Visual styling details (recommend dark pixel-anime tactical dashboard theme with clear rarity color borders: Divine Gold/Prismatic, Secret Crimson, Mythic Purple, Legendary Amber, Epic Blue, Rare Green; mobile & desktop responsive layout so it fits neatly in a half-screen browser window next to Roblox).
- Exact layout of the Slot Picker Drawer vs Modal, as long as ranking deltas (`+X% Загального урону по босу`, `+Y% DPS`, `+Z% Живучості танка`) and Ukrainian synergy explanations are visible without extra clicks.
- Exact baseline tuning numbers for secondary progression heroes/items where public wikis only list qualitative descriptions, provided all documented numbers (*Void Monarch*, *Drums of the Sun*, *Everlasting Dragon*, *Gun Devil's Maw*, *Abyssal Carapace*, *Hellfire Fang*, *Fused Devil Scythe*, *Soul King*, Pet Roll/Star/Shiny/Charm percentages) match documented values and all items remain editable via the UI Custom Database Editor.
