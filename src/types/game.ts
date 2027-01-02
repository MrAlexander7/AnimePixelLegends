export type Element = 'Fire' | 'Water' | 'Nature' | 'Light' | 'Dark';
export type Role = 'DPS' | 'Tank' | 'Support';
export type Rarity =
  | 'Common'
  | 'Rare'
  | 'Epic'
  | 'Legendary'
  | 'Mythic'
  | 'Limited'
  | 'Secret'
  | 'Divine';
export type RollGrade = 'D' | 'C' | 'B' | 'A' | 'S' | 'X';
export type TierRank = 'S+' | 'S' | 'A' | 'B' | 'C' | 'D';

export type ContentMode =
  | 'Raid'
  | 'ElementalRush'
  | 'WorldBoss'
  | 'GuildBoss'
  | 'Story'
  | 'Infinite'
  | 'ArenaPvP';

export type BossImmunity = 'Burn' | 'Bleed' | 'Control';

export type AcquisitionCategory =
  | 'Raid'
  | 'ElementalRush'
  | 'WorldBoss'
  | 'SecretBoss'
  | 'Blacksmith'
  | 'Story'
  | 'Event'
  | 'Egg'
  | 'TradingOnly';

export interface StatBlock {
  atkFlat?: number;
  atkPct?: number;
  hpFlat?: number;
  hpPct?: number;
  defensePct?: number;
  critChancePct?: number;
  critDmgPct?: number;
  atkSpeedPct?: number;
  specialDmgPct?: number;
  energyGainPct?: number;
  dodgePct?: number;
  healingPct?: number;
  lifestealPct?: number;
  bossDmgPct?: number;
}

export type StatRange = [number, number];
export type GearStatRanges = {
  [K in keyof StatBlock]?: StatRange;
};

export interface StatusInfliction {
  type: 'Burn' | 'Bleed' | 'ArmorBreak' | 'Freeze' | 'TimeStop';
  uptimeContribution: number; // 0..1 over fight cycle
  dotAtkPerSecPct?: number;
  armorBreakPct?: number;
}

export interface ConditionalBonus {
  requiresStatus: 'Burn' | 'Bleed';
  dmgBonusPct: number;
  labelUa: string;
}

export interface RampBonus {
  atkPctPerHit: number;
  maxAtkPct: number;
}

export interface TeamAura {
  atkPct?: number;
  hpPct?: number;
  atkSpeedPct?: number;
  energyGainPct?: number;
  bossDmgPct?: number;
  damageTakenAmpPct?: number;
  healHpPerSecPct?: number;
  damageReductionPct?: number;
}

export interface SurvivalMechanic {
  undyingDurationSec?: number;
  undyingCooldownSec?: number;
  waveResurrect?: boolean;
  selfRevive?: boolean;
  reflectPct?: number;
}

export interface ActiveAbilityDef {
  name: string;
  cooldownSec: number;
  atkMultiplierPct?: number;
  descriptionUa: string;
}

export interface HeroDef {
  id: string;
  name: string;
  legacyAlias?: string;
  awakenedName?: string;
  canAwaken: boolean;
  rarity: Rarity;
  element: Element;
  role: Role;
  attackType: 'Melee' | 'Ranged';
  tier: TierRank;
  baseAtkAt60: number;
  baseHpAt60: number;
  baseDefPct: number;
  baseCritChancePct: number;
  baseCritDmgPct: number;
  baseAtkSpeed: number;
  ultMultiplierPct: number;
  ultCooldownSec: number;
  bossDamageBonusPct: number;
  hasAntiHeal?: boolean;
  hasEnergyLock?: boolean;
  statusInflictions?: StatusInfliction[];
  teamAura?: TeamAura;
  survival?: SurvivalMechanic;
  awakenedBonus?: {
    extraAtkPct?: number;
    extraHpPct?: number;
    extraBossDmgPct?: number;
    extraStatus?: StatusInfliction;
    extraTeamAura?: TeamAura;
    noteUa: string;
  };
  awakeningCostUa?: string;
  dropSourceUa: string;
  summaryUa: string;
  tagsUa: string[];
  addedInPatch?: string;
  isCustom?: boolean;
}

export interface GearDef {
  id: string;
  name: string;
  rarity: Rarity;
  role: Role;
  tier: TierRank;
  acquisitionCategory: AcquisitionCategory;
  dropSourceUa: string;
  dropRateNoteUa?: string;
  recommendedRoles: Role[];
  bestForUa: string;
  statRangesBase: GearStatRanges;
  statRangesMax10?: GearStatRanges;
  passiveName?: string;
  passiveUa: string;
  activeAbility?: ActiveAbilityDef;
  statusInflictions?: StatusInfliction[];
  conditionalBonus?: ConditionalBonus;
  rampBonus?: RampBonus;
  teamAura?: TeamAura;
  survival?: SurvivalMechanic;
  tagsUa: string[];
  isCustom?: boolean;
}

export interface CrestDef {
  id: string;
  name: string;
  aliasName?: string;
  rarity: Rarity;
  dropChancePct: number;
  pityRolls?: number;
  recommendedRoles: Role[];
  stats: StatBlock;
  summaryUa: string;
  dropSourceUa: string;
  isCustom?: boolean;
}

export interface PetDef {
  id: string;
  name: string;
  rarity: Rarity;
  role: Role;
  tier: TierRank;
  acquisitionCategory: AcquisitionCategory;
  eggSourceUa: string;
  dropChanceNoteUa: string;
  teamBuffs: StatBlock;
  statusInflictions?: StatusInfliction[];
  healTeamHpPerSecPct?: number;
  activeSkill: {
    name: string;
    intervalSec: number;
    atkMultiplierPct?: number;
    energyRestorePct?: number;
    descriptionUa: string;
  };
  summaryUa: string;
  tagsUa: string[];
  isCustom?: boolean;
}

export interface PetAmuletDef {
  id: string;
  name: string;
  rarity: Rarity;
  acquisitionCategory: AcquisitionCategory;
  dropSourceUa: string;
  petStatMultiplierPct: number;
  teamModifiers: StatBlock;
  recommendedRoles: Role[];
  summaryUa: string;
  tagsUa: string[];
  isCustom?: boolean;
}

export interface TeamUpDef {
  id: string;
  name: string;
  nameUa: string;
  heroIds: string[];
  rarityLabel: string;
  bonusStats: StatBlock;
  damageReductionPct?: number;
  waveStartEffect?: {
    type: 'ArmorBreak' | 'Weaken' | 'Bleed' | 'Slow';
    valuePct: number;
    durationSec: number;
  };
  summaryUa: string;
}

export interface KitchenFoodDef {
  id: string;
  name: string;
  nameUa: string;
  buffStats: StatBlock;
  damageReductionPct?: number;
  summaryUa: string;
}

export type GuildSkillTier = 'None' | 'Mid' | 'Max';

export interface AccountBuffs {
  kitchenFoodId: string | null;
  guildSkillTier: GuildSkillTier;
}

export interface LootBagMilestone {
  damage: number;
  bags: number;
  rewardUa: string;
}

export interface BossDef {
  id: string;
  name: string;
  nameUa: string;
  mode: ContentMode;
  categoryUa: string;
  element: Element;
  durationSec: number;
  baseArmor: number;
  dpsPressure: number;
  targetHp?: number;
  recommendedPower?: number;
  requiredCounterElement?: Element;
  healingMultiplier?: number;
  enragePer10sPct?: number;
  nukeIntervalSec?: number;
  shieldHpPct?: number;
  lootBagMilestones?: LootBagMilestone[];
  immunities?: BossImmunity[];
  mechanicsUa: string;
  notableDropsUa: string;
}

export interface TeamBlueprintDef {
  id: string;
  titleUa: string;
  stageTagUa: string;
  targetMode: ContentMode;
  bossId: string;
  recommendedPowerUa: string;
  heroIds: [string, string, string, string];
  awakenedFlags: [boolean, boolean, boolean, boolean];
  gearPairs: [[string, string], [string, string], [string, string], [string, string]];
  crestIds: [string, string, string, string];
  petId: string;
  amuletId: string;
  summaryUa: string;
  substitutionsUa: string[];
  roadmapStepsUa: [string, string, string];
}

export interface OwnedRoster {
  sandboxUnlimitedGear: boolean;
  targetCrestTier: 'Legendary' | 'Mythic' | 'Secret';
  defaultGearGrade: RollGrade;
  defaultGearLevel: number;
  heroes: Record<string, { owned: boolean; awakened: boolean; limitBreak?: number }>;
  gearCopies: Record<string, number>; // 0..4 physical copies
  ownedPets: Record<string, boolean>;
  ownedAmulets: Record<string, boolean>;
}

export interface EquippedGear {
  gearId: string;
  rollGrade: RollGrade;
  upgradeLevel: number; // 0..10
  customOverrides?: Partial<StatBlock>;
}

export interface EquippedHeroSlot {
  heroId: string | null;
  level: number; // 1..80
  awakened: boolean;
  limitBreak: number; // 0..5
  gear: [EquippedGear | null, EquippedGear | null];
  crestId: string | null;
}

export interface EquippedPetAmulet {
  amuletId: string;
  rollGrade?: RollGrade;
  customOverrides?: Partial<StatBlock>;
}

export interface EquippedPet {
  petId: string | null;
  rollPercent: number; // 75..125
  stars: number; // 0..5
  shiny: boolean;
  amulet: EquippedPetAmulet | null;
}

export interface SquadLoadout {
  id: string;
  name: string;
  heroes: [EquippedHeroSlot, EquippedHeroSlot, EquippedHeroSlot, EquippedHeroSlot];
  pet: EquippedPet;
}

export interface GameCatalog {
  heroes: HeroDef[];
  gear: GearDef[];
  crests: CrestDef[];
  pets: PetDef[];
  petAmulets: PetAmuletDef[];
  bosses: BossDef[];
  teamUps: TeamUpDef[];
  kitchenFoods: KitchenFoodDef[];
  blueprints: TeamBlueprintDef[];
}

export type SlotTarget =
  | { kind: 'gear'; heroIndex: number; gearIndex: 0 | 1 }
  | { kind: 'crest'; heroIndex: number }
  | { kind: 'pet' }
  | { kind: 'petAmulet' };
