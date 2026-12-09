export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';
export type GameOutcome = 'none' | 'victory' | 'defeat';
export type VictoryReason = 'none' | 'burrow' | 'dawn';
export type DifficultyMode = 'normal' | 'hard' | 'endless';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Obstacle {
  id: number;
  x: number;
  y: number;
  radius: number;
  kind: 'rock' | 'log';
  angle: number;
}

export type TerrainZoneKind = 'wind' | 'mud' | 'pitfall';

export interface TerrainZone {
  id: number;
  kind: TerrainZoneKind;
  x: number;
  y: number;
  radius: number;
  cooldownTimer: number;
  lifeTimer: number;
  active: boolean;
  phase: number;
}

export interface GoldenNut {
  id: number;
  x: number;
  y: number;
  bobPhase: number;
  active: boolean;
}

export type AcornVariant = 'normal' | 'angel' | 'panic' | 'katana';

export interface Acorn {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  slotIndex: number;
  gaitPhase: number;
  scaleX: number;
  scaleY: number;
  invulnTimer: number;
  alive: boolean;
  rescued: boolean;
  variant: AcornVariant;
  shield: number;
  /** Visual bob offset so acorns don't animate in robotic lockstep */
  seed: number;
}

export type PredatorKind = 'squirrel' | 'boar' | 'crow' | 'bear' | 'fox' | 'boss';
export type PredatorAIState = 'hunt' | 'windup' | 'attack' | 'chew' | 'stunned';
export type BossPattern = 'charge' | 'stomp' | 'barrage';

export interface Predator {
  id: number;
  kind: PredatorKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  facing: number;
  state: PredatorAIState;
  stateTimer: number;
  /** Target point for windup/charge/dive */
  targetX: number;
  targetY: number;
  /** Direction vector for linear charge (boar) or swipe (bear) */
  dirX: number;
  dirY: number;
  eatenCount: number;
  gaitPhase: number;
  flashTimer: number;
  scaleX: number;
  scaleY: number;
  hasToken: boolean;
  orbitAngle: number;
  bossPattern?: BossPattern;
  bossStep?: number;
}

export interface HazardZone {
  id: number;
  x: number;
  y: number;
  radius: number;
  timer: number;
  maxTimer: number;
  active: boolean;
}

export interface StrayAcorn {
  id: number;
  x: number;
  y: number;
  bobPhase: number;
  active: boolean;
  variant: AcornVariant;
}

export interface SanctuaryGate {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  openProgress: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'dust' | 'shell' | 'leaf' | 'spark' | 'ring';
}

export interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  stickX?: number;
  stickY?: number;
  huddle: boolean;
  dashJustPressed: boolean;
  shockwaveJustPressed: boolean;
  pointerActive: boolean;
  pointerWorldX: number;
  pointerWorldY: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  outcome: GameOutcome;
  victoryReason: VictoryReason;
  dawnCelebration: boolean;
  difficulty: DifficultyMode;
  aliveAcorns: number;
  rescuedAcorns: number;
  forestSurvivors: number;
  initialAcorns: number;
  eatenAcorns: number;
  elapsedTime: number;
  extractionTimeLeft: number;
  wave: number;
  bossActive: boolean;
  extractionActive: boolean;
  dashReadyRatio: number;
  shockwaveReadyRatio: number;
  huddling: boolean;
  huddleEnergy: number;
  huddleOverheated: boolean;
  predatorCount: number;
  score: number;
  bestScore: number;
  bestEndlessTime: number;
  bossStuns: number;
  goldenInvulnLeft: number;
  windBoostLeft: number;
  inMud: boolean;
  rank: 'S' | 'A' | 'B' | 'C';
  rareCounts: {
    angel: number;
    panic: number;
    katana: number;
  };
}

export const ARENA_WIDTH = 2200;
export const ARENA_HEIGHT = 1500;
export const ARENA_MARGIN = 92;
export const INITIAL_ACORN_COUNT = 50;
export const EXTRACTION_START_TIME = 60;
export const EXTRACTION_DURATION = 30;
export const MAX_PARTICLES = 240;
export const MAX_FLOATING_TEXTS = 32;
