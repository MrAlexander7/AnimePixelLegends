import type {
  AcquisitionCategory,
  ContentMode,
  Element,
  Role,
  StatBlock,
} from '../types/game';
import type { Locale } from './types';

export interface UiDictionary {
  brandTitle: string;
  brandSubtitle: string;
  navAria: string;
  navDeck: string;
  navRoster: string;
  navBlueprints: string;
  navCodex: string;
  navCustom: string;
  navPresets: string;
  langGroupAria: string;

  // Mode Command Header
  targetBossLabel: string;
  difficultyAndResist: string;
  buffsDrawerBtn: string;
  buffsActiveShort: string;
  kitchenAndGuild: string;
  kitchenFoodAria: string;
  noFood: string;
  guildSkillAria: string;
  immunityBurn: string;
  immunityBleed: string;
  immunityControl: string;
  elementalRushRule: string;
  elementalRushOnly: string;
  elementalRushHealCut: string;
  blockedElementSlots: string;
  autoBuildMonoTeam: string;
  pvpScoreTitle: string;
  pvpScoreSub: string;
  pvpBurstTitle: string;
  pvpBurstSub: string;
  pvpFirstUltTitle: string;
  pvpFirstUltSub: string;
  pvpControlTitle: string;
  pvpAntiHealOn: string;
  pvpAntiHealOff: string;
  practicalDmgTitle: string;
  lootBagsReached: string;
  lootBagsNext: string;
  lootBagsMax: string;
  bossKilledIn: string;
  bossDealtPct: string;
  dropPrefix: string;
  teamDpsTitle: string;
  bossArmorPrefix: string;
  petPrefix: string;
  frontlineTitle: string;
  pressurePrefix: string;
  marginPrefix: string;
  statusesTitle: string;
  armorBreakShort: string;
  activeTeamUpsPrefix: string;
  mechanicsPrefix: string;
  secUnit: string;
  perSecUnit: string;

  // Formation & HeroSlotCard
  frontRowHeading: string;
  frontRowSub: string;
  backRowHeading: string;
  backRowSub: string;
  slotLabel: string;
  mainTankBadge: string;
  frontBadge: string;
  backlineBadge: string;
  swapSlotTitle: string;
  heroSlotAria: string;
  selectHeroPlaceholder: string;
  domainLockedBanner: string;
  bondPrefix: string;
  levelLabel: string;
  awakeningLabel: string;
  awakenedText: string;
  unawakenedText: string;
  maxFormLv80: string;
  maxFormTooltip: string;
  awakenedFormPrefix: string;
  selectGearPrompt: string;
  gearClickTitle: string;
  rollGradeAria: string;
  upgradeLevelAria: string;
  exactStatsTitle: string;
  exactStatsAria: string;
  exactStatsHeader: string;
  resetBtn: string;
  crestPrefix: string;
  selectCrestPrompt: string;
  compareBtn: string;
  heroAdviceTitle: string;
  adviceApplyBtn: string;
  adviceApplyAria: string;
  adviceMoreToggle: string;
  adviceLessToggle: string;
  heroOptimalStrip: string;
  ownedBadge: string;
  notInBoxBadge: string;
  hpArmorFooter: string;
  critFooter: string;
  speedFooter: string;

  // TeamUpBanner
  teamUpsHeader: string;
  teamUpsActiveWord: string;
  teamUpsNone: string;
  addHeroToBond: string;
  inBoxBadge: string;
  dmgTakenReduction: string;

  // PetSlotCard
  activePetLabel: string;
  selectPetPrompt: string;
  petAmuletLabel: string;
  equipAmuletPrompt: string;
  toPetSuffix: string;
  changeBtn: string;
  petRollLabel: string;
  petRollAria: string;
  petStarsAria: string;
  petPowerPrefix: string;
  petBaseBuffsPrefix: string;
  petActivePrefix: string;
  amuletTeamBonusPrefix: string;
  amuletScaleFallback: string;

  // DiagnosticsPanel
  noConflictsMsg: string;
  clickSlotHint: string;
  advisorTitle: string;
  advisorSub: string;
  advisorFilterAria: string;
  tabAll: string;
  tabSquad: string;
  tabHeroFallback: string;
  sevCritical: string;
  sevWarning: string;
  sevTip: string;
  allSlotOptions: string;
  whereToGet: string;
  replaceWith: string;
  showAllFindings: string;
  collapseFindings: string;
  topUpgradesHeader: string;

  // MyRosterAutoBuilderView
  rosterTitle: string;
  rosterSubtitle: string;
  runAutoBuildBtn: string;
  quickFillLabel: string;
  fillF2pBtn: string;
  fillAllBtn: string;
  fillSquadOnlyBtn: string;
  sandboxUnlimitedLabel: string;
  maxCrestsLabel: string;
  maxCrestsAria: string;
  gearDefaultsLabel: string;
  rollPrefix: string;
  autoBuildGradeAria: string;
  autoBuildLevelAria: string;
  whyAutoBuiltTitle: string;
  damageWord: string;
  openOnDeckBtn: string;
  farmRoadmapTitle: string;
  subTabHeroes: string;
  subTabGear: string;
  subTabPets: string;
  gearKindsWord: string;
  searchBoxPlaceholder: string;
  filterElementAria: string;
  allElements: string;
  filterRarityAria: string;
  allRarities: string;
  lbTooltip: string;
  awkTitle: string;
  ownedPetsHeading: string;
  ownedAmuletsHeading: string;
  inBoxShort: string;
  notOwnedShort: string;

  // BlueprintsView
  blueprintsTitle: string;
  blueprintsSubtitle: string;
  allBlueprintsBtn: string;
  frontRowShort: string;
  backRowShort: string;
  activePetShort: string;
  roadmapHeading: string;
  loadBlueprintBtn: string;

  // WikiCodexView
  codexTitle: string;
  codexSubtitle: string;
  codexGearTab: string;
  codexHeroesTab: string;
  codexTeamUpsTab: string;
  codexCrestsTab: string;
  codexPetsTab: string;
  codexAmuletsTab: string;
  codexSearchPlaceholder: string;
  codexAllRoles: string;
  codexAllSources: string;
  codexResetFilters: string;
  codexPreviewStats: string;
  codexQuickTarget: string;
  codexSlotWord: string;
  codexNothingFound: string;
  codexEquipBtn: string;
  codexPutHeroBtn: string;
  codexPutBondBtn: string;
  codexBaseLv60: string;
  codexBossBonus: string;
  codexSourcePrefix: string;
  codexAwakeningPrefix: string;
  codexPerRoll: string;
  codexChancePrefix: string;
  codexFeedbackEquipped: string;
  codexFeedbackHero: string;
  codexFeedbackBond: string;

  // Modals
  rankerTitlePrefix: string;
  rankerSubtitlePrefix: string;
  unequipBtn: string;
  closeBtnAria: string;
  rankerSearchPlaceholder: string;
  farmableOnlyLabel: string;
  sortPractical: string;
  sortDps: string;
  sortEhp: string;
  equippedBadge: string;
  equipBtnPrefix: string;
  duplicateWarnBadge: string;
  presetsTitle: string;
  presetNameAria: string;
  presetNamePlaceholder: string;
  savePresetBtn: string;
  loadBtn: string;
  deletePresetAria: string;
  exportImportHint: string;
  exportJsonBtn: string;
  importJsonBtn: string;
  jsonPlaceholder: string;
  presetSavedMsg: string;
  jsonCopiedMsg: string;
  resetDoneMsg: string;
  importOkMsg: string;
  importErrFallback: string;
  customTitle: string;
  customGearTab: string;
  customAmuletTab: string;
  customNameLabel: string;
  customRarityLabel: string;
  customRoleLabel: string;
  customSourceLabel: string;
  customPassiveLabel: string;
  customSaveBtn: string;
  customMaxEnergyLabel: string;
  customCancelBtn: string;
}

export const UI_STRINGS: Record<Locale, UiDictionary> = {
  ua: {
    brandTitle: 'Anime Pixel Legends — Тактичний Командний Центр',
    brandSubtitle: '108 героїв · 26 Team-Ups · 29 петів · Автозбір із «Мого Боксу»',
    navAria: 'Головна навігація',
    navDeck: 'Командний Центр',
    navRoster: 'Мій Бокс та Автозбірка',
    navBlueprints: 'Готові Мета-Шаблони',
    navCodex: 'База спорядження та героїв',
    navCustom: 'Своя річ',
    navPresets: 'Пресети',
    langGroupAria: 'Вибір мови інтерфейсу',

    targetBossLabel: 'Цільовий бос або режим',
    difficultyAndResist: 'Складність',
    buffsDrawerBtn: 'Бафи, імунітети та механіка',
    buffsActiveShort: 'активно',
    kitchenAndGuild: 'Кухня (5г баф) та Скіли Гільдії Lv.75',
    kitchenFoodAria: 'Активна страва кухні',
    noFood: 'Без їжі (Кухня)',
    guildSkillAria: 'Рівень скілів гільдії',
    immunityBurn: 'Імун Burn',
    immunityBleed: 'Імун Bleed',
    immunityControl: 'Імун Контроль',
    elementalRushRule: 'Суворе правило Elemental Rush:',
    elementalRushOnly: 'вхід дозволено ТІЛЬКИ героям стихії',
    elementalRushHealCut: 'а все лікування знижене на 50%.',
    blockedElementSlots: 'Заблоковано слотів не тієї стихії:',
    autoBuildMonoTeam: 'Зібрати дозволену моно-команду',
    pvpScoreTitle: 'PvP Оцінка Арени',
    pvpScoreSub: 'Комплексний індекс дуелі',
    pvpBurstTitle: 'Стартовий 10с Бурст',
    pvpBurstSub: 'Пробиття передніх 2 слотів',
    pvpFirstUltTitle: 'Швидкість першої ульти',
    pvpFirstUltSub: 'Хто перший кастує — забирає темп',
    pvpControlTitle: 'Контроль та Антихіл',
    pvpAntiHealOn: 'Антихіл активний',
    pvpAntiHealOff: 'Без антихілу',
    practicalDmgTitle: 'Реальний урон за бій',
    lootBagsReached: 'Loot Bags:',
    lootBagsNext: 'наступний на',
    lootBagsMax: 'максимум',
    bossKilledIn: 'вбито за ~',
    bossDealtPct: 'знято',
    dropPrefix: 'Дроп:',
    teamDpsTitle: 'Командний DPS',
    bossArmorPrefix: 'Броня боса:',
    petPrefix: 'Пет:',
    frontlineTitle: 'Передня лінія (1–2)',
    pressurePrefix: 'Тиск:',
    marginPrefix: 'Запас ×',
    statusesTitle: 'Статуси по босу',
    armorBreakShort: 'Броні',
    activeTeamUpsPrefix: 'Team-Ups:',
    mechanicsPrefix: 'Механіка:',
    secUnit: 'с',
    perSecUnit: '/с',

    frontRowHeading: 'Передня лінія (Слоти 1–2)',
    frontRowSub: 'Приймають удар першими — Танк та бійці ближнього бою',
    backRowHeading: 'Задня лінія (Слоти 3–4)',
    backRowSub: 'Захищений беклайн — Ranged керрі та Сапорти',
    slotLabel: 'Слот',
    mainTankBadge: 'Головний Танк',
    frontBadge: 'Фронт',
    backlineBadge: 'Беклайн',
    swapSlotTitle: 'Поміняти місцями зі Слотом',
    heroSlotAria: 'Герой слота',
    selectHeroPlaceholder: '— Вибрати героя —',
    domainLockedBanner: 'Заблоковано стихією домену Elemental Rush (0 DPS)',
    bondPrefix: 'Зв’язка:',
    levelLabel: 'Рівень',
    awakeningLabel: 'Awakening',
    awakenedText: 'Пробуджений',
    unawakenedText: 'Звичайний',
    maxFormLv80: 'Макс форма (Lv.80)',
    maxFormTooltip: 'Divine та Secret герої вже в максимальній формі від природи (кап Lv.80)',
    awakenedFormPrefix: 'Пробудження:',
    selectGearPrompt: '+ Вибрати спорядження',
    gearClickTitle: 'натисніть, щоб порівняти варіанти',
    rollGradeAria: 'Ранг ролу',
    upgradeLevelAria: 'Заточка',
    exactStatsTitle: 'Точні цифри зі статів предмета',
    exactStatsAria: 'Налаштувати точні стати предмета',
    exactStatsHeader: 'Точні цифри з вашого дропу',
    resetBtn: 'Скинути',
    crestPrefix: 'Крест:',
    selectCrestPrompt: '+ Вибрати Крест',
    compareBtn: 'Порівняти',
    heroAdviceTitle: 'Поради для цього героя',
    adviceApplyBtn: 'Застосувати',
    adviceApplyAria: 'Порада: взяти',
    adviceMoreToggle: 'ще',
    adviceLessToggle: 'згорнути',
    heroOptimalStrip: '✓ Екіпіровка та крест цього героя вже оптимальні під поточний режим',
    ownedBadge: 'у вас є',
    notInBoxBadge: 'немає в Боксі',
    hpArmorFooter: 'HP / Броня',
    critFooter: 'Крит',
    speedFooter: 'Швидкість',

    teamUpsHeader: 'Зв’язки Team-Ups',
    teamUpsActiveWord: 'активних',
    teamUpsNone: 'Поки не активовані — поєднайте пару героїв для бонусу ATK',
    addHeroToBond: 'Додати',
    inBoxBadge: 'Є в боксі',
    dmgTakenReduction: 'Вхідної шкоди',

    activePetLabel: 'Активний Пет',
    selectPetPrompt: '+ Вибрати активного Пета',
    petAmuletLabel: 'Амулет / Чарм пета (Pet Charm)',
    equipAmuletPrompt: '+ Одягнути Амулет на пета',
    toPetSuffix: 'пету',
    changeBtn: 'Змінити',
    petRollLabel: 'Рол %:',
    petRollAria: 'Рол пета у відсотках',
    petStarsAria: 'Зірки пета',
    petPowerPrefix: 'Сила пета:',
    petBaseBuffsPrefix: 'Бафи:',
    petActivePrefix: 'Активка',
    amuletTeamBonusPrefix: 'Чарм команді:',
    amuletScaleFallback: 'масштабування статів пета',

    noConflictsMsg: 'Конфліктів у збірці немає — пасивки працюють, передня лінія тримає бій',
    clickSlotHint: 'Натисніть на будь-який слот для порівняння за % імпакту',
    advisorTitle: 'Тактичний радник: що підсилити',
    advisorSub: 'Доступний фарм у грі та топові BiS варіанти',
    advisorFilterAria: 'Фільтр порад по героях',
    tabAll: 'Усі',
    tabSquad: 'Пет і загальне',
    tabHeroFallback: 'Герой',
    sevCritical: 'Критична помилка',
    sevWarning: 'Невідповідний слот або позиція',
    sevTip: 'Точка росту',
    allSlotOptions: 'Усі варіанти',
    whereToGet: 'Де взяти:',
    replaceWith: 'Замінити на',
    showAllFindings: 'Показати всі поради',
    collapseFindings: 'Показати лише головні',
    topUpgradesHeader: 'Топ точки росту команди (заточка +10 / Limit Break / пробудження / чарм)',

    rosterTitle: 'Автозбір найкращої команди з ваших героїв («Мій Бокс»)',
    rosterSubtitle: 'Відмітьте своїх героїв, Limit Break і копії шмоту — алгоритм підбере найсильнішу четвірку під',
    runAutoBuildBtn: 'Зібрати топ-команду під поточний режим',
    quickFillLabel: 'Швидке заповнення:',
    fillF2pBtn: 'F2P Rare–Legendary + Krampus',
    fillAllBtn: 'Усі 108 героїв',
    fillSquadOnlyBtn: 'Лише поточна пачка',
    sandboxUnlimitedLabel: 'Пісочниця без ліміту копій шмоту',
    maxCrestsLabel: 'Макс Крести:',
    maxCrestsAria: 'Максимальний тір крестів для автозбірки',
    gearDefaultsLabel: 'Шмот:',
    rollPrefix: 'Рол',
    autoBuildGradeAria: 'Ранг ролу для автозбірки',
    autoBuildLevelAria: 'Заточка шмоту для автозбірки',
    whyAutoBuiltTitle: 'Чому автозбирач обрав цю четвірку',
    damageWord: 'урону',
    openOnDeckBtn: 'Відкрити в Командному Центрі',
    farmRoadmapTitle: 'План подальшого фарму (3 кроки)',
    subTabHeroes: 'Мої Герої',
    subTabGear: 'Копії Спорядження',
    subTabPets: 'Мої Пети та Чарми',
    gearKindsWord: 'видів',
    searchBoxPlaceholder: 'Пошук у боксі...',
    filterElementAria: 'Фільтр стихії у боксі',
    allElements: 'Усі стихії',
    filterRarityAria: 'Фільтр рідкості у боксі',
    allRarities: 'Усі рідкості',
    lbTooltip: 'Limit Break (+10% статів за рівень)',
    awkTitle: 'Пробудження',
    ownedPetsHeading: 'Наявні Пети',
    ownedAmuletsHeading: 'Наявні Чарми Петів',
    inBoxShort: 'Є в боксі',
    notOwnedShort: 'Немає',

    blueprintsTitle: 'Готові Мета-Шаблони команд',
    blueprintsSubtitle: 'Завантажте перевірений кістяк команди в 1 клік разом із босом і розстановкою.',
    allBlueprintsBtn: 'Усі шаблони',
    frontRowShort: 'Передня лінія (1–2)',
    backRowShort: 'Задня лінія (3–4)',
    activePetShort: 'Активний пет:',
    roadmapHeading: 'План розвитку:',
    loadBlueprintBtn: 'Завантажити шаблон у команду',

    codexTitle: 'База спорядження, героїв та петів',
    codexSubtitle: 'Повний довідник дропів, статів і зв’язок без пошуку у вікі.',
    codexGearTab: 'Спорядження',
    codexHeroesTab: 'Герої',
    codexTeamUpsTab: 'Team-Ups',
    codexCrestsTab: 'Крести',
    codexPetsTab: 'Пети',
    codexAmuletsTab: 'Чарми петів',
    codexSearchPlaceholder: 'Пошук за назвою або дропом...',
    codexAllRoles: 'Усі ролі',
    codexAllSources: 'Усі джерела',
    codexResetFilters: 'Скинути',
    codexPreviewStats: 'Прев’ю статів:',
    codexQuickTarget: 'Швидко одягнути на:',
    codexSlotWord: 'Слот',
    codexNothingFound: 'За поточними фільтрами нічого не знайдено.',
    codexEquipBtn: 'Одягнути',
    codexPutHeroBtn: 'Поставити у Слот',
    codexPutBondBtn: 'Поставити зв’язку в команду',
    codexBaseLv60: 'База Lv.60:',
    codexBossBonus: 'по босах',
    codexSourcePrefix: 'Джерело:',
    codexAwakeningPrefix: 'Пробудження',
    codexPerRoll: 'за рол',
    codexChancePrefix: 'Шанс:',
    codexFeedbackEquipped: 'Одягнуто у команду',
    codexFeedbackHero: 'Поставлено у слот',
    codexFeedbackBond: 'Учасників зв’язки поставлено в команду',

    rankerTitlePrefix: 'Підбір у слот:',
    rankerSubtitlePrefix: 'Відсортовано за реальним приростом імпакту проти',
    unequipBtn: 'Зняти',
    closeBtnAria: 'Закрити вікно',
    rankerSearchPlaceholder: 'Пошук предмета або джерела...',
    farmableOnlyLabel: 'Лише фармові (без TradingOnly)',
    sortPractical: 'За реальним уроном',
    sortDps: 'За чистим DPS',
    sortEhp: 'За живучістю (EHP)',
    equippedBadge: 'Одягнуто',
    equipBtnPrefix: 'Одягнути',
    duplicateWarnBadge: 'Дублікат на герої',
    presetsTitle: 'Пресети команд та резервна копія JSON',
    presetNameAria: 'Назва нового пресету',
    presetNamePlaceholder: 'Назва пресету (напр. Пачка під Siege Golem)',
    savePresetBtn: 'Зберегти поточну пачку',
    loadBtn: 'Завантажити',
    deletePresetAria: 'Видалити пресет',
    exportImportHint: 'Експорт / імпорт збірок, «Мого Боксу» і кастомних речей',
    exportJsonBtn: 'Експортувати JSON',
    importJsonBtn: 'Імпортувати JSON',
    jsonPlaceholder: 'Вставте збережений JSON...',
    presetSavedMsg: 'Пресет збережено в браузері',
    jsonCopiedMsg: 'JSON згенеровано та скопійовано',
    resetDoneMsg: 'Скинуто до стартової команди',
    importOkMsg: 'Успішно імпортовано',
    importErrFallback: 'Помилка імпорту',
    customTitle: 'Додати нову річ у базу',
    customGearTab: 'Спорядження (Gear)',
    customAmuletTab: 'Чарм пета (Pet Charm)',
    customNameLabel: 'Назва предмета',
    customRarityLabel: 'Рідкість',
    customRoleLabel: 'Основна роль',
    customSourceLabel: 'Де випадає',
    customPassiveLabel: 'Опис пасивки / бонусу',
    customSaveBtn: 'Зберегти в мою базу',
    customMaxEnergyLabel: 'Макс Energy Gain %',
    customCancelBtn: 'Скасувати',
  },

  en: {
    brandTitle: 'Anime Pixel Legends — Tactical Command Deck',
    brandSubtitle: '108 Heroes · 26 Team-Ups · 29 Pets · Auto-Builder from My Box',
    navAria: 'Main navigation',
    navDeck: 'Command Center',
    navRoster: 'My Box & Auto-Build',
    navBlueprints: 'Meta Blueprints',
    navCodex: 'Gear & Hero Database',
    navCustom: 'Custom Item',
    navPresets: 'Presets',
    langGroupAria: 'Interface language selector',

    targetBossLabel: 'Target Boss or Mode',
    difficultyAndResist: 'Difficulty',
    buffsDrawerBtn: 'Buffs, Immunities & Mechanics',
    buffsActiveShort: 'active',
    kitchenAndGuild: 'Kitchen (5h food) & Lv.75 Guild Skills',
    kitchenFoodAria: 'Active Kitchen Food',
    noFood: 'No food (Kitchen)',
    guildSkillAria: 'Guild Skill Tier',
    immunityBurn: 'Burn Immune',
    immunityBleed: 'Bleed Immune',
    immunityControl: 'Control Immune',
    elementalRushRule: 'Strict Elemental Rush Rule:',
    elementalRushOnly: 'ONLY heroes of element',
    elementalRushHealCut: 'are allowed, and all healing is reduced by 50%.',
    blockedElementSlots: 'Blocked off-element slots:',
    autoBuildMonoTeam: 'Auto-build legal mono team',
    pvpScoreTitle: 'PvP Arena Score',
    pvpScoreSub: 'Overall duel index',
    pvpBurstTitle: 'Opening 10s Burst',
    pvpBurstSub: 'Front 2-slot breakthrough',
    pvpFirstUltTitle: 'First Ultimate Timing',
    pvpFirstUltSub: 'First cast wins tempo',
    pvpControlTitle: 'Control & Anti-Heal',
    pvpAntiHealOn: 'Anti-Heal active',
    pvpAntiHealOff: 'No Anti-Heal',
    practicalDmgTitle: 'Practical Fight Damage',
    lootBagsReached: 'Loot Bags:',
    lootBagsNext: 'next at',
    lootBagsMax: 'max',
    bossKilledIn: 'cleared in ~',
    bossDealtPct: 'dealt',
    dropPrefix: 'Drop:',
    teamDpsTitle: 'Team Sustained DPS',
    bossArmorPrefix: 'Boss Armor:',
    petPrefix: 'Pet:',
    frontlineTitle: 'Front Row (1–2)',
    pressurePrefix: 'Pressure:',
    marginPrefix: 'Margin ×',
    statusesTitle: 'Boss Debuffs',
    armorBreakShort: 'Armor',
    activeTeamUpsPrefix: 'Team-Ups:',
    mechanicsPrefix: 'Mechanics:',
    secUnit: 's',
    perSecUnit: '/s',

    frontRowHeading: 'Front Row (Slots 1–2)',
    frontRowSub: 'Takes enemy hits first — Tank & Melee fighters',
    backRowHeading: 'Back Row (Slots 3–4)',
    backRowSub: 'Protected backline — Ranged carries & Supports',
    slotLabel: 'Slot',
    mainTankBadge: 'Main Tank',
    frontBadge: 'Front',
    backlineBadge: 'Backline',
    swapSlotTitle: 'Swap with Slot',
    heroSlotAria: 'Hero Slot',
    selectHeroPlaceholder: '— Select Hero —',
    domainLockedBanner: 'Blocked by Elemental Rush domain element (0 DPS)',
    bondPrefix: 'Bond:',
    levelLabel: 'Level',
    awakeningLabel: 'Awakening',
    awakenedText: 'Awakened',
    unawakenedText: 'Base',
    maxFormLv80: 'Max Form (Lv.80)',
    maxFormTooltip: 'Divine and Secret heroes arrive in max form naturally (Lv.80 cap)',
    awakenedFormPrefix: 'Awakened:',
    selectGearPrompt: '+ Select Gear',
    gearClickTitle: 'click to compare upgrades',
    rollGradeAria: 'Roll grade',
    upgradeLevelAria: 'Upgrade level',
    exactStatsTitle: 'Enter exact rolled stats',
    exactStatsAria: 'Configure exact stats for gear',
    exactStatsHeader: 'Exact stats from your drop',
    resetBtn: 'Reset',
    crestPrefix: 'Crest:',
    selectCrestPrompt: '+ Select Crest',
    compareBtn: 'Compare',
    heroAdviceTitle: 'Advice for this hero',
    adviceApplyBtn: 'Apply',
    adviceApplyAria: 'Advice: equip',
    adviceMoreToggle: 'more',
    adviceLessToggle: 'less',
    heroOptimalStrip: '✓ Gear and crest on this hero are already optimal for this mode',
    ownedBadge: 'Owned',
    notInBoxBadge: 'Not in Box',
    hpArmorFooter: 'HP / Armor',
    critFooter: 'Crit',
    speedFooter: 'Speed',

    teamUpsHeader: 'Team-Up Bonds',
    teamUpsActiveWord: 'active',
    teamUpsNone: 'No Team-Up active yet — pair linked heroes for bonus ATK',
    addHeroToBond: 'Add',
    inBoxBadge: 'In Box',
    dmgTakenReduction: 'DMG Taken',

    activePetLabel: 'Active Pet',
    selectPetPrompt: '+ Select Active Pet',
    petAmuletLabel: 'Pet Charm',
    equipAmuletPrompt: '+ Equip Pet Charm',
    toPetSuffix: 'to pet',
    changeBtn: 'Change',
    petRollLabel: 'Roll %:',
    petRollAria: 'Pet roll percent',
    petStarsAria: 'Pet stars',
    petPowerPrefix: 'Pet Power:',
    petBaseBuffsPrefix: 'Buffs:',
    petActivePrefix: 'Active',
    amuletTeamBonusPrefix: 'Charm team bonus:',
    amuletScaleFallback: 'pet stat scaling',

    noConflictsMsg: 'No build conflicts — passives active and frontline holds the fight',
    clickSlotHint: 'Click any slot to compare upgrades by % impact',
    advisorTitle: 'Tactical Advisor: Upgrades & Fixes',
    advisorSub: 'Farmable drops and top BiS options',
    advisorFilterAria: 'Filter advice by hero',
    tabAll: 'All',
    tabSquad: 'Pet & General',
    tabHeroFallback: 'Hero',
    sevCritical: 'Critical Issue',
    sevWarning: 'Slot or Role Mismatch',
    sevTip: 'Upgrade Opportunity',
    allSlotOptions: 'All options',
    whereToGet: 'Source:',
    replaceWith: 'Replace with',
    showAllFindings: 'Show all tips',
    collapseFindings: 'Show top only',
    topUpgradesHeader: 'Top Squad Growth Steps (+10 Enhance / Limit Break / Awakening / Charm)',

    rosterTitle: 'Auto-Build Best Team From Your Box',
    rosterSubtitle: 'Check your owned heroes, Limit Break, and gear copies — the solver builds the strongest 4-hero squad for',
    runAutoBuildBtn: 'Auto-Build Best Team for Current Mode',
    quickFillLabel: 'Quick fill:',
    fillF2pBtn: 'F2P Rare–Legendary + Krampus',
    fillAllBtn: 'All 108 Heroes',
    fillSquadOnlyBtn: 'Current Squad Only',
    sandboxUnlimitedLabel: 'Sandbox unlimited gear copies',
    maxCrestsLabel: 'Max Crests:',
    maxCrestsAria: 'Max crest tier for auto-build',
    gearDefaultsLabel: 'Gear:',
    rollPrefix: 'Roll',
    autoBuildGradeAria: 'Default roll grade for auto-build',
    autoBuildLevelAria: 'Default upgrade level for auto-build',
    whyAutoBuiltTitle: 'Why the auto-builder picked this squad',
    damageWord: 'damage',
    openOnDeckBtn: 'Open in Command Center',
    farmRoadmapTitle: 'Next Farm Steps (3 steps)',
    subTabHeroes: 'My Heroes',
    subTabGear: 'Gear Copies',
    subTabPets: 'My Pets & Charms',
    gearKindsWord: 'types',
    searchBoxPlaceholder: 'Search in box...',
    filterElementAria: 'Filter by element in box',
    allElements: 'All Elements',
    filterRarityAria: 'Filter by rarity in box',
    allRarities: 'All Rarities',
    lbTooltip: 'Limit Break (+10% stats per level)',
    awkTitle: 'Awakening',
    ownedPetsHeading: 'Owned Pets',
    ownedAmuletsHeading: 'Owned Pet Charms',
    inBoxShort: 'Owned',
    notOwnedShort: 'Missing',

    blueprintsTitle: 'Curated Meta Blueprints',
    blueprintsSubtitle: 'Load a proven 4-hero squad in 1 click with target boss and Front/Back positioning.',
    allBlueprintsBtn: 'All Blueprints',
    frontRowShort: 'Front Row (1–2)',
    backRowShort: 'Back Row (3–4)',
    activePetShort: 'Active Pet:',
    roadmapHeading: 'Progression Steps:',
    loadBlueprintBtn: 'Load Blueprint into Squad',

    codexTitle: 'Gear, Hero & Pet Database',
    codexSubtitle: 'Complete reference of drops, stats, and Team-Ups without searching the wiki.',
    codexGearTab: 'Gear',
    codexHeroesTab: 'Heroes',
    codexTeamUpsTab: 'Team-Ups',
    codexCrestsTab: 'Crests',
    codexPetsTab: 'Pets',
    codexAmuletsTab: 'Pet Charms',
    codexSearchPlaceholder: 'Search by name or drop source...',
    codexAllRoles: 'All Roles',
    codexAllSources: 'All Sources',
    codexResetFilters: 'Reset',
    codexPreviewStats: 'Stat preview:',
    codexQuickTarget: 'Quick equip to:',
    codexSlotWord: 'Slot',
    codexNothingFound: 'No items match the current filters.',
    codexEquipBtn: 'Equip',
    codexPutHeroBtn: 'Place in Slot',
    codexPutBondBtn: 'Place Team-Up in Squad',
    codexBaseLv60: 'Base Lv.60:',
    codexBossBonus: 'vs Boss',
    codexSourcePrefix: 'Source:',
    codexAwakeningPrefix: 'Awakening',
    codexPerRoll: 'per roll',
    codexChancePrefix: 'Rate:',
    codexFeedbackEquipped: 'Equipped to squad',
    codexFeedbackHero: 'Placed in slot',
    codexFeedbackBond: 'Team-Up members placed in squad',

    rankerTitlePrefix: 'Slot Ranker:',
    rankerSubtitlePrefix: 'Ranked by real squad impact gain vs',
    unequipBtn: 'Unequip',
    closeBtnAria: 'Close modal',
    rankerSearchPlaceholder: 'Search item or source...',
    farmableOnlyLabel: 'Farmable only (hide TradingOnly)',
    sortPractical: 'By Practical Damage',
    sortDps: 'By Raw DPS',
    sortEhp: 'By Survivability (EHP)',
    equippedBadge: 'Equipped',
    equipBtnPrefix: 'Equip',
    duplicateWarnBadge: 'Duplicate on hero',
    presetsTitle: 'Squad Presets & JSON Backup',
    presetNameAria: 'New preset name',
    presetNamePlaceholder: 'Preset name (e.g. Siege Golem Squad)',
    savePresetBtn: 'Save Current Squad',
    loadBtn: 'Load',
    deletePresetAria: 'Delete preset',
    exportImportHint: 'Export / import squads, My Box, and custom items',
    exportJsonBtn: 'Export JSON',
    importJsonBtn: 'Import JSON',
    jsonPlaceholder: 'Paste saved JSON here...',
    presetSavedMsg: 'Preset saved in browser',
    jsonCopiedMsg: 'JSON generated and copied',
    resetDoneMsg: 'Reset to starter squad',
    importOkMsg: 'Imported successfully',
    importErrFallback: 'Import error',
    customTitle: 'Add Custom Item to Database',
    customGearTab: 'Gear',
    customAmuletTab: 'Pet Charm',
    customNameLabel: 'Item Name',
    customRarityLabel: 'Rarity',
    customRoleLabel: 'Primary Role',
    customSourceLabel: 'Drop Source',
    customPassiveLabel: 'Passive / Bonus Description',
    customSaveBtn: 'Save to My Database',
    customMaxEnergyLabel: 'Max Energy Gain %',
    customCancelBtn: 'Cancel',
  },

  ru: {
    brandTitle: 'Anime Pixel Legends — Тактический Командный Центр',
    brandSubtitle: '108 героев · 26 Team-Ups · 29 питомцев · Автосборка из «Моего Бокса»',
    navAria: 'Главная навигация',
    navDeck: 'Командный центр',
    navRoster: 'Мой Бокс и Автосборка',
    navBlueprints: 'Готовые Мета-Шаблоны',
    navCodex: 'База снаряжения и героев',
    navCustom: 'Своя вещь',
    navPresets: 'Пресеты',
    langGroupAria: 'Выбор языка интерфейса',

    targetBossLabel: 'Целевой босс или режим',
    difficultyAndResist: 'Сложность',
    buffsDrawerBtn: 'Баффы, иммунитеты и механика',
    buffsActiveShort: 'активно',
    kitchenAndGuild: 'Кухня (5ч бафф) и Навыки Гильдии Lv.75',
    kitchenFoodAria: 'Активное блюдо кухни',
    noFood: 'Без еды (Кухня)',
    guildSkillAria: 'Уровень навыков гильдии',
    immunityBurn: 'Иммун Burn',
    immunityBleed: 'Иммун Bleed',
    immunityControl: 'Иммун Контроль',
    elementalRushRule: 'Строгое правило Elemental Rush:',
    elementalRushOnly: 'вход разрешён ТОЛЬКО героям стихии',
    elementalRushHealCut: 'а всё лечение снижено на 50%.',
    blockedElementSlots: 'Заблокировано слотов не той стихии:',
    autoBuildMonoTeam: 'Собрать допустимую моно-команду',
    pvpScoreTitle: 'PvP Рейтинг Арены',
    pvpScoreSub: 'Комплексный индекс дуэли',
    pvpBurstTitle: 'Стартовый 10с Бурст',
    pvpBurstSub: 'Пробитие передних 2 слотов',
    pvpFirstUltTitle: 'Скорость первой ульты',
    pvpFirstUltSub: 'Кто первый кастует — забирает темп',
    pvpControlTitle: 'Контроль и Антихил',
    pvpAntiHealOn: 'Антихил активен',
    pvpAntiHealOff: 'Без антихила',
    practicalDmgTitle: 'Реальный урон за бой',
    lootBagsReached: 'Loot Bags:',
    lootBagsNext: 'следующий на',
    lootBagsMax: 'максимум',
    bossKilledIn: 'убит за ~',
    bossDealtPct: 'снято',
    dropPrefix: 'Дроп:',
    teamDpsTitle: 'Командный DPS',
    bossArmorPrefix: 'Броня босса:',
    petPrefix: 'Питомец:',
    frontlineTitle: 'Передняя линия (1–2)',
    pressurePrefix: 'Давление:',
    marginPrefix: 'Запас ×',
    statusesTitle: 'Статусы на боссе',
    armorBreakShort: 'Брони',
    activeTeamUpsPrefix: 'Team-Ups:',
    mechanicsPrefix: 'Механика:',
    secUnit: 'с',
    perSecUnit: '/с',

    frontRowHeading: 'Передняя линия (Слоты 1–2)',
    frontRowSub: 'Принимают удар первыми — Танк и бойцы ближнего боя',
    backRowHeading: 'Задняя линия (Слоты 3–4)',
    backRowSub: 'Защищённый бэклайн — Ranged керри и Саппорты',
    slotLabel: 'Слот',
    mainTankBadge: 'Главный Танк',
    frontBadge: 'Фронт',
    backlineBadge: 'Бэклайн',
    swapSlotTitle: 'Поменять местами со Слотом',
    heroSlotAria: 'Герой слота',
    selectHeroPlaceholder: '— Выбрать героя —',
    domainLockedBanner: 'Заблокировано стихией домена Elemental Rush (0 DPS)',
    bondPrefix: 'Связка:',
    levelLabel: 'Уровень',
    awakeningLabel: 'Awakening',
    awakenedText: 'Пробуждён',
    unawakenedText: 'Обычный',
    maxFormLv80: 'Макс форма (Lv.80)',
    maxFormTooltip: 'Divine и Secret герои уже в максимальной форме от природы (кап Lv.80)',
    awakenedFormPrefix: 'Пробуждение:',
    selectGearPrompt: '+ Выбрать снаряжение',
    gearClickTitle: 'нажмите, чтобы сравнить варианты',
    rollGradeAria: 'Ранг ролла',
    upgradeLevelAria: 'Заточка',
    exactStatsTitle: 'Точные цифры из статов предмета',
    exactStatsAria: 'Настроить точные статы предмета',
    exactStatsHeader: 'Точные цифры вашего дропа',
    resetBtn: 'Сбросить',
    crestPrefix: 'Крест:',
    selectCrestPrompt: '+ Выбрать Крест',
    compareBtn: 'Сравнить',
    heroAdviceTitle: 'Советы для этого героя',
    adviceApplyBtn: 'Применить',
    adviceApplyAria: 'Совет: надеть',
    adviceMoreToggle: 'ещё',
    adviceLessToggle: 'свернуть',
    heroOptimalStrip: '✓ Экипировка и крест этого героя уже оптимальны для текущего режима',
    ownedBadge: 'есть у вас',
    notInBoxBadge: 'нет в Боксе',
    hpArmorFooter: 'HP / Броня',
    critFooter: 'Крит',
    speedFooter: 'Скорость',

    teamUpsHeader: 'Связки Team-Ups',
    teamUpsActiveWord: 'активных',
    teamUpsNone: 'Пока не активированы — объедините пару героев для бонуса ATK',
    addHeroToBond: 'Добавить',
    inBoxBadge: 'Есть в боксе',
    dmgTakenReduction: 'Входящего урона',

    activePetLabel: 'Активный Питомец',
    selectPetPrompt: '+ Выбрать активного Питомца',
    petAmuletLabel: 'Амулет / Чарм питомца (Pet Charm)',
    equipAmuletPrompt: '+ Надеть Чарм на питомца',
    toPetSuffix: 'питомцу',
    changeBtn: 'Изменить',
    petRollLabel: 'Ролл %:',
    petRollAria: 'Ролл питомца в процентах',
    petStarsAria: 'Звёзды питомца',
    petPowerPrefix: 'Сила питомца:',
    petBaseBuffsPrefix: 'Баффы:',
    petActivePrefix: 'Активка',
    amuletTeamBonusPrefix: 'Чарм команде:',
    amuletScaleFallback: 'усиление статов питомца',

    noConflictsMsg: 'Конфликтов в сборке нет — пассивки работают, передняя линия держит бой',
    clickSlotHint: 'Нажмите на любой слот для сравнения по % импакта',
    advisorTitle: 'Тактический советник: что усилить',
    advisorSub: 'Доступный фарм в игре и топовые BiS варианты',
    advisorFilterAria: 'Фильтр советов по героям',
    tabAll: 'Все',
    tabSquad: 'Питомец и общее',
    tabHeroFallback: 'Герой',
    sevCritical: 'Критическая ошибка',
    sevWarning: 'Неподходящий слот или позиция',
    sevTip: 'Точка роста',
    allSlotOptions: 'Все варианты',
    whereToGet: 'Где взять:',
    replaceWith: 'Заменить на',
    showAllFindings: 'Показать все советы',
    collapseFindings: 'Показать только главные',
    topUpgradesHeader: 'Топ точки роста команды (заточка +10 / Limit Break / пробуждение / чарм)',

    rosterTitle: 'Автосборка лучшей команды из ваших героев («Мой Бокс»)',
    rosterSubtitle: 'Отметьте своих героев, Limit Break и копии снаряжения — алгоритм соберёт сильнейшую четвёрку под',
    runAutoBuildBtn: 'Собрать топ-команду под текущий режим',
    quickFillLabel: 'Быстрое заполнение:',
    fillF2pBtn: 'F2P Rare–Legendary + Krampus',
    fillAllBtn: 'Все 108 героев',
    fillSquadOnlyBtn: 'Только текущая команда',
    sandboxUnlimitedLabel: 'Песочница без лимита копий снаряжения',
    maxCrestsLabel: 'Макс Кресты:',
    maxCrestsAria: 'Максимальный тир крестов для автосборки',
    gearDefaultsLabel: 'Снаряжение:',
    rollPrefix: 'Ролл',
    autoBuildGradeAria: 'Ранг ролла для автосборки',
    autoBuildLevelAria: 'Заточка снаряжения для автосборки',
    whyAutoBuiltTitle: 'Почему автосборщик выбрал эту четвёрку',
    damageWord: 'урона',
    openOnDeckBtn: 'Открыть в Командном центре',
    farmRoadmapTitle: 'План дальнейшего фарма (3 шага)',
    subTabHeroes: 'Мои Герои',
    subTabGear: 'Копии Снаряжения',
    subTabPets: 'Мои Питомцы и Чармы',
    gearKindsWord: 'видов',
    searchBoxPlaceholder: 'Поиск в боксе...',
    filterElementAria: 'Фильтр стихии в боксе',
    allElements: 'Все стихии',
    filterRarityAria: 'Фильтр редкости в боксе',
    allRarities: 'Все редкости',
    lbTooltip: 'Limit Break (+10% статов за уровень)',
    awkTitle: 'Пробуждение',
    ownedPetsHeading: 'Доступные Питомцы',
    ownedAmuletsHeading: 'Доступные Чармы Питомцев',
    inBoxShort: 'Есть в боксе',
    notOwnedShort: 'Нет',

    blueprintsTitle: 'Готовые Мета-Шаблоны команд',
    blueprintsSubtitle: 'Загрузите проверенный костяк команды в 1 клик вместе с боссом и расстановкой.',
    allBlueprintsBtn: 'Все шаблоны',
    frontRowShort: 'Передняя линия (1–2)',
    backRowShort: 'Задняя линия (3–4)',
    activePetShort: 'Активный питомец:',
    roadmapHeading: 'План развития:',
    loadBlueprintBtn: 'Загрузить шаблон в команду',

    codexTitle: 'База снаряжения, героев и питомцев',
    codexSubtitle: 'Полный справочник дропов, статов и связок без поиска по вики.',
    codexGearTab: 'Снаряжение',
    codexHeroesTab: 'Герои',
    codexTeamUpsTab: 'Team-Ups',
    codexCrestsTab: 'Кресты',
    codexPetsTab: 'Питомцы',
    codexAmuletsTab: 'Чармы питомцев',
    codexSearchPlaceholder: 'Поиск по названию или дропу...',
    codexAllRoles: 'Все роли',
    codexAllSources: 'Все источники',
    codexResetFilters: 'Сбросить',
    codexPreviewStats: 'Превью статов:',
    codexQuickTarget: 'Быстро надеть на:',
    codexSlotWord: 'Слот',
    codexNothingFound: 'По текущим фильтрам ничего не найдено.',
    codexEquipBtn: 'Надеть',
    codexPutHeroBtn: 'Поставить в Слот',
    codexPutBondBtn: 'Поставить связку в команду',
    codexBaseLv60: 'База Lv.60:',
    codexBossBonus: 'по боссам',
    codexSourcePrefix: 'Источник:',
    codexAwakeningPrefix: 'Пробуждение',
    codexPerRoll: 'за ролл',
    codexChancePrefix: 'Шанс:',
    codexFeedbackEquipped: 'Надето в команду',
    codexFeedbackHero: 'Поставлено в слот',
    codexFeedbackBond: 'Участники связки поставлены в команду',

    rankerTitlePrefix: 'Подбор в слот:',
    rankerSubtitlePrefix: 'Отсортировано по реальному приросту импакта против',
    unequipBtn: 'Снять',
    closeBtnAria: 'Закрыть окно',
    rankerSearchPlaceholder: 'Поиск предмета или источника...',
    farmableOnlyLabel: 'Только фармовые (без TradingOnly)',
    sortPractical: 'По реальному урону',
    sortDps: 'По чистому DPS',
    sortEhp: 'По выживаемости (EHP)',
    equippedBadge: 'Надето',
    equipBtnPrefix: 'Надеть',
    duplicateWarnBadge: 'Дубликат на герое',
    presetsTitle: 'Пресеты команд и резервная копия JSON',
    presetNameAria: 'Название нового пресета',
    presetNamePlaceholder: 'Название пресета (напр. Команда под Siege Golem)',
    savePresetBtn: 'Сохранить текущую команду',
    loadBtn: 'Загрузить',
    deletePresetAria: 'Удалить пресет',
    exportImportHint: 'Экспорт / импорт сборок, «Моего Бокса» и кастомных вещей',
    exportJsonBtn: 'Экспортировать JSON',
    importJsonBtn: 'Импортировать JSON',
    jsonPlaceholder: 'Вставьте сохранённый JSON...',
    presetSavedMsg: 'Пресет сохранён в браузере',
    jsonCopiedMsg: 'JSON сгенерирован и скопирован',
    resetDoneMsg: 'Сброшено к стартовой команде',
    importOkMsg: 'Успешно импортировано',
    importErrFallback: 'Ошибка импорта',
    customTitle: 'Добавить новую вещь в базу',
    customGearTab: 'Снаряжение (Gear)',
    customAmuletTab: 'Чарм питомца (Pet Charm)',
    customNameLabel: 'Название предмета',
    customRarityLabel: 'Редкость',
    customRoleLabel: 'Основная роль',
    customSourceLabel: 'Где выпадает',
    customPassiveLabel: 'Описание пассивки / бонуса',
    customSaveBtn: 'Сохранить в мою базу',
    customMaxEnergyLabel: 'Макс Energy Gain %',
    customCancelBtn: 'Отмена',
  },
};

export const ELEMENT_LABELS: Record<Locale, Record<Element, string>> = {
  ua: { Fire: 'Вогонь', Water: 'Вода', Nature: 'Природа', Light: 'Світло', Dark: 'Темрява' },
  en: { Fire: 'Fire', Water: 'Water', Nature: 'Nature', Light: 'Light', Dark: 'Dark' },
  ru: { Fire: 'Огонь', Water: 'Вода', Nature: 'Природа', Light: 'Свет', Dark: 'Тьма' },
};

export const ROLE_LABELS: Record<Locale, Record<Role, string>> = {
  ua: { DPS: 'DPS', Tank: 'Танк', Support: 'Сапорт' },
  en: { DPS: 'DPS', Tank: 'Tank', Support: 'Support' },
  ru: { DPS: 'DPS', Tank: 'Танк', Support: 'Саппорт' },
};

export const MODE_LABELS: Record<Locale, Record<ContentMode, string>> = {
  ua: {
    Raid: 'Рейди',
    ElementalRush: 'Elemental Rush',
    WorldBoss: 'World Boss',
    GuildBoss: 'Бос Гільдії',
    Story: 'Сюжет',
    Infinite: 'Infinite Хвилі',
    ArenaPvP: 'Arena PvP',
  },
  en: {
    Raid: 'Raids',
    ElementalRush: 'Elemental Rush',
    WorldBoss: 'World Boss',
    GuildBoss: 'Guild Boss',
    Story: 'Story',
    Infinite: 'Infinite',
    ArenaPvP: 'Arena PvP',
  },
  ru: {
    Raid: 'Рейды',
    ElementalRush: 'Elemental Rush',
    WorldBoss: 'World Boss',
    GuildBoss: 'Босс Гильдии',
    Story: 'Сюжет',
    Infinite: 'Бесконечный',
    ArenaPvP: 'Arena PvP',
  },
};

export const ACQUISITION_LABELS: Record<Locale, Record<AcquisitionCategory, string>> = {
  ua: {
    Raid: 'Рейд',
    ElementalRush: 'Elemental Rush',
    WorldBoss: 'World Boss',
    SecretBoss: 'Secret Boss',
    Blacksmith: 'Коваль (Крафт)',
    Story: 'Сюжет',
    Egg: 'Яйце (Пет)',
    Event: 'Івент / Сезон',
    TradingOnly: 'Тільки Біржа',
  },
  en: {
    Raid: 'Raid',
    ElementalRush: 'Elemental Rush',
    WorldBoss: 'World Boss',
    SecretBoss: 'Secret Boss',
    Blacksmith: 'Blacksmith Craft',
    Story: 'Story',
    Egg: 'Pet Egg',
    Event: 'Event / Season',
    TradingOnly: 'Exchange Only',
  },
  ru: {
    Raid: 'Рейд',
    ElementalRush: 'Elemental Rush',
    WorldBoss: 'World Boss',
    SecretBoss: 'Secret Boss',
    Blacksmith: 'Кузнец (Крафт)',
    Story: 'Сюжет',
    Egg: 'Яйцо (Питомец)',
    Event: 'Ивент / Сезон',
    TradingOnly: 'Только Биржа',
  },
};

export function summarizeStatBlock(stats: StatBlock, locale: Locale = 'ua'): string[] {
  const r = (v: number) => Math.round(v * 10) / 10;
  const out: string[] = [];
  const L =
    locale === 'en'
      ? {
          def: 'Armor',
          cc: 'Crit',
          cd: 'Crit DMG',
          spd: 'Speed',
          spec: 'Special',
          en: 'Energy',
          dodge: 'Dodge',
          heal: 'Healing',
          ls: 'Lifesteal',
          boss: 'Boss DMG',
        }
      : locale === 'ru'
        ? {
            def: 'Броня',
            cc: 'Крит шанс',
            cd: 'Крит урон',
            spd: 'Скорость',
            spec: 'Special',
            en: 'Энергия',
            dodge: 'Уклонение',
            heal: 'Лечение',
            ls: 'Вампиризм',
            boss: 'По боссам',
          }
        : {
            def: 'Броні',
            cc: 'Крит шанс',
            cd: 'Крит урон',
            spd: 'Швидкість',
            spec: 'Special',
            en: 'Енергія',
            dodge: 'Ухилення',
            heal: 'Лікування',
            ls: 'Вампіризм',
            boss: 'По босах',
          };

  if (stats.atkFlat) out.push(`+${Math.round(stats.atkFlat)} ATK`);
  if (stats.atkPct) out.push(`+${r(stats.atkPct)}% ATK`);
  if (stats.hpFlat) out.push(`+${Math.round(stats.hpFlat)} HP`);
  if (stats.hpPct) out.push(`+${r(stats.hpPct)}% HP`);
  if (stats.defensePct) out.push(`+${r(stats.defensePct)}% ${L.def}`);
  if (stats.critChancePct) out.push(`+${r(stats.critChancePct)}% ${L.cc}`);
  if (stats.critDmgPct) out.push(`+${r(stats.critDmgPct)}% ${L.cd}`);
  if (stats.atkSpeedPct) out.push(`+${r(stats.atkSpeedPct)}% ${L.spd}`);
  if (stats.specialDmgPct) out.push(`+${r(stats.specialDmgPct)}% ${L.spec}`);
  if (stats.energyGainPct) out.push(`+${r(stats.energyGainPct)}% ${L.en}`);
  if (stats.dodgePct) out.push(`+${r(stats.dodgePct)}% ${L.dodge}`);
  if (stats.healingPct) out.push(`+${r(stats.healingPct)}% ${L.heal}`);
  if (stats.lifestealPct) out.push(`+${r(stats.lifestealPct)}% ${L.ls}`);
  if (stats.bossDmgPct) out.push(`+${r(stats.bossDmgPct)}% ${L.boss}`);
  return out;
}
