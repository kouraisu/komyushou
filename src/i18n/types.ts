export type LocaleCode =
  | 'ja'
  | 'en'
  | 'de'
  | 'iu'
  | 'ru'
  | 'sl'
  | 'ain'
  | 'lv'
  | 'ka'
  | 'fr'
  | 'zh'
  | 'ko';

export interface LocaleOption {
  code: LocaleCode;
  label: string;
}

export const LOCALE_OPTIONS: LocaleOption[] = [
  { code: 'ja', label: '日本語' },
  { code: 'en', label: 'English' },
  { code: 'de', label: 'Deutsch' },
  { code: 'fr', label: 'Français' },
  { code: 'ru', label: 'Русский' },
  { code: 'sl', label: 'Slovenščina' },
  { code: 'lv', label: 'Latviešu' },
  { code: 'ka', label: 'ქართული' },
  { code: 'iu', label: 'ᐃᓄᒃᑎᑐᑦ' },
  { code: 'ain', label: 'アイヌ・イタㇰ' },
  { code: 'zh', label: '中文（简体）' },
  { code: 'ko', label: '한국어' },
];

export interface GuideEntryCopy {
  name: string;
  role: string;
  description: string;
}

export interface TranslationDict {
  meta: {
    title: string;
    description: string;
  };
  title: {
    mainTitle: string;
    subtitle: string;
    description: string;
    modeLabel: string;
    modeNormal: string;
    modeHard: string;
    modeEndless: string;
    startButton: string;
    bestScore: string;
    bestEndless: string;
    controlsHint: string;
  };
  guide: {
    ariaLabel: string;
    title: string;
    tabListAria: string;
    tabEnemies: (count: number) => string;
    tabAllies: (count: number) => string;
    tabGimmicks: (count: number) => string;
    entries: {
      normal: GuideEntryCopy;
      angel: GuideEntryCopy;
      panic: GuideEntryCopy;
      katana: GuideEntryCopy;
      squirrel: GuideEntryCopy;
      boar: GuideEntryCopy;
      fox: GuideEntryCopy;
      crow: GuideEntryCopy;
      bear: GuideEntryCopy;
      boss: GuideEntryCopy;
      wind: GuideEntryCopy;
      mud: GuideEntryCopy;
      pitfall: GuideEntryCopy;
      golden: GuideEntryCopy;
    };
  };
  hud: {
    aliveLabel: string;
    rareSummary: (angel: number, panic: number, katana: number) => string;
    escapedLabel: string;
    dawnBannerTitle: string;
    dawnBannerSub: string;
    endlessWaveBoss: (wave: number) => string;
    endlessWave: (wave: number) => string;
    burrowOpen: string;
    bossBattle: string;
    waveSurvive: (wave: number) => string;
    endlessTimerLabel: string;
    burrowCloseLabel: string;
    untilBurrowLabel: string;
    formatSeconds: (sec: number) => string;
    formatCount: (count: number) => string;
    formatTimes: (times: number) => string;
    goldenInvuln: (sec: number) => string;
    windBoost: (sec: number) => string;
    mudSlow: string;
    gimmickStun: (count: number) => string;
    muteLabel: string;
    unmuteLabel: string;
    pauseLabel: string;
    restartLabel: string;
    languageLabel: string;
    dashTitle: string;
    shockwaveTitle: string;
    huddleTitle: string;
    huddleOverheatedTitle: string;
    eatenLabel: string;
  };
  mobile: {
    stickAria: string;
    huddleAria: string;
    huddleShort: string;
    huddleOverheatedShort: string;
    holdHint: string;
    shockwaveAria: string;
    shockwaveShort: string;
    shockwaveHint: string;
    dashAria: string;
    dashShort: string;
    dashHint: string;
  };
  modal: {
    pausedTitle: string;
    remainingAcornsPrefix: string;
    remainingAcornsSuffix: string;
    resumeBtn: string;
    restartBtn: string;
    returnTitleBtn: string;
    dawnKicker: string;
    dawnTitle: string;
    dawnSubMixed: string;
    dawnSubPure: string;
    burrowTitle: string;
    burrowSub: string;
    endlessTitle: string;
    endlessSub: (sec: number) => string;
    defeatTitle: string;
    defeatSub: string;
    rankLabel: string;
    statDawnSaved: string;
    statBurrowSaved: string;
    statEndlessBest: string;
    statWaveReached: string;
    formatWaveValue: (wave: number) => string;
    statSurvivalTime: string;
    statScore: string;
    eatenTotalLabel: string;
    dawnBonusLabel: string;
    gimmickStunsLabel: string;
    bestScoreLabel: string;
    playAgainBtn: string;
    escapeAgainBtn: string;
  };
  canvas: {
    windZone: string;
    mudBog: string;
    pitfall: string;
    closed: string;
    goldenNut: string;
    sanctuaryGate: string;
    toGateArrow: string;
    chewing: string;
  };
  floating: {
    huddleOverheat: string;
    windBoost: string;
    stunned: string;
    bossSpawn: string;
    gateOpen: string;
    escaped: string;
    strayAngel: string;
    strayPanic: string;
    strayKatana: string;
    strayNormal: string;
    goldenPickup: string;
    panicDodge: string;
    katanaSlash: string;
    angelGuard: string;
    katanaGuard: string;
    chomp: string;
    boarCrash: string;
    bossCrash: string;
    windReappear: string;
    bossPitfall: string;
    enemyPitfall: string;
    acornPitfall: (fallen: number) => string;
    bossDawnRetreat: string;
    enemyDawnRetreat: string;
    dawnArrived: string;
  };
}
