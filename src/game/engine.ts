import {
  ARENA_HEIGHT,
  ARENA_MARGIN,
  ARENA_WIDTH,
  Acorn,
  AcornVariant,
  DifficultyMode,
  EXTRACTION_DURATION,
  EXTRACTION_START_TIME,
  FloatingText,
  GameOutcome,
  GamePhase,
  GoldenNut,
  HazardZone,
  HudSnapshot,
  INITIAL_ACORN_COUNT,
  InputState,
  MAX_FLOATING_TEXTS,
  MAX_PARTICLES,
  Obstacle,
  Particle,
  Predator,
  PredatorKind,
  SanctuaryGate,
  StrayAcorn,
  TerrainZone,
  Vec2,
  VictoryReason,
} from './types';
import { getTranslations, LocaleCode } from '../i18n';

export function getInitialAcornVariant(slotIndex: number): AcornVariant {
  if (slotIndex === 6 || slotIndex === 28) return 'angel';
  if (slotIndex === 11 || slotIndex === 22 || slotIndex === 37) return 'panic';
  if (slotIndex === 16 || slotIndex === 41) return 'katana';
  return 'normal';
}

export interface SimCallbacks {
  onDash?: () => void;
  onShockwave?: () => void;
  onChomp?: () => void;
  onTelegraph?: () => void;
  onRescue?: () => void;
  onGateOpen?: () => void;
  onVictory?: () => void;
  onDawnVictory?: () => void;
  onDefeat?: () => void;
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

export function computeFormationOffset(slotIndex: number, totalAlive: number, huddling: boolean): Vec2 {
  if (slotIndex <= 0 || totalAlive <= 1) {
    return { x: 0, y: 0 };
  }
  const spacing = huddling ? 16.5 : 26;
  const r = spacing * Math.sqrt(slotIndex);
  const theta = slotIndex * GOLDEN_ANGLE;
  return {
    x: Math.cos(theta) * r,
    y: Math.sin(theta) * r,
  };
}

export function clampToArena(pos: Vec2, radius: number): Vec2 {
  const minX = ARENA_MARGIN + radius;
  const maxX = ARENA_WIDTH - ARENA_MARGIN - radius;
  const minY = ARENA_MARGIN + radius;
  const maxY = ARENA_HEIGHT - ARENA_MARGIN - radius;
  return {
    x: Math.max(minX, Math.min(maxX, pos.x)),
    y: Math.max(minY, Math.min(maxY, pos.y)),
  };
}

export function resolveObstaclePush(pos: Vec2, radius: number, obstacles: Obstacle[]): { x: number; y: number; hit: boolean } {
  let x = pos.x;
  let y = pos.y;
  let hit = false;
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    const dx = x - obs.x;
    const dy = y - obs.y;
    const minDist = radius + obs.radius;
    const distSq = dx * dx + dy * dy;
    if (distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq) || 0.001;
      const push = minDist - dist;
      x += (dx / dist) * push;
      y += (dy / dist) * push;
      hit = true;
    }
  }
  const clamped = clampToArena({ x, y }, radius);
  if (clamped.x !== x || clamped.y !== y) {
    hit = true;
  }
  return { x: clamped.x, y: clamped.y, hit };
}

export function computeScoreAndRank(
  aliveAcorns: number,
  rescuedAcorns: number,
  elapsedTime: number,
  outcome: GameOutcome,
  difficulty: DifficultyMode,
  bossStuns = 0,
  victoryReason: VictoryReason = 'burrow'
): { score: number; rank: 'S' | 'A' | 'B' | 'C' } {
  const saved = outcome === 'victory' ? rescuedAcorns + aliveAcorns : aliveAcorns + rescuedAcorns;
  const mult = difficulty === 'hard' ? 1.35 : difficulty === 'endless' ? 1.2 : 1;
  const outcomeBonus = outcome === 'victory' ? (victoryReason === 'dawn' ? 2000 : 1500) : 0;
  const gimmickBonus = bossStuns * 350;
  const score = Math.round((saved * 120 + Math.floor(elapsedTime) * 15 + outcomeBonus + gimmickBonus) * mult);
  let rank: 'S' | 'A' | 'B' | 'C' = 'C';
  if (outcome === 'victory') {
    if (saved >= 36) rank = 'S';
    else if (saved >= 22) rank = 'A';
    else if (saved >= 10) rank = 'B';
    else rank = 'C';
  } else {
    if (elapsedTime >= 90) rank = 'S';
    else if (elapsedTime >= 65) rank = 'A';
    else if (elapsedTime >= 45) rank = 'B';
    else rank = 'C';
  }
  return { score, rank };
}

export function getEndlessSpawnSettings(elapsedTime: number): {
  spawnInterval: number;
  maxNonBoss: number;
  burstCount: number;
} {
  const t = Math.max(0, elapsedTime);
  const spawnInterval = Math.max(0.65, Number((3.8 * Math.pow(0.84, t / 15)).toFixed(3)));
  const maxNonBoss = 5 + Math.min(20, Math.floor(t / 12));
  const burstCount = t >= 90 ? 2 : 1;
  return { spawnInterval, maxNonBoss, burstCount };
}

export function createArenaObstacles(): Obstacle[] {
  const cx = ARENA_WIDTH / 2;
  const cy = ARENA_HEIGHT / 2;
  // Wide open center (>= 260px clear radius around spawn)
  return [
    { id: 1, x: cx - 440, y: cy - 260, radius: 56, kind: 'rock', angle: 0.2 },
    { id: 2, x: cx + 440, y: cy - 260, radius: 58, kind: 'log', angle: -0.35 },
    { id: 3, x: cx - 480, y: cy + 250, radius: 60, kind: 'log', angle: 0.45 },
    { id: 4, x: cx + 470, y: cy + 260, radius: 54, kind: 'rock', angle: -0.2 },
    { id: 5, x: cx, y: cy - 410, radius: 52, kind: 'rock', angle: 0.8 },
    { id: 6, x: cx, y: cy + 410, radius: 52, kind: 'rock', angle: -0.6 },
  ];
}

export function pickRandomZoneSpot(radius: number, obstacles: Obstacle[]): Vec2 {
  const gx = ARENA_MARGIN + 180 + Math.random() * (ARENA_WIDTH - ARENA_MARGIN * 2 - 360);
  const gy = ARENA_MARGIN + 180 + Math.random() * (ARENA_HEIGHT - ARENA_MARGIN * 2 - 360);
  const pushed = resolveObstaclePush({ x: gx, y: gy }, radius + 18, obstacles);
  return { x: pushed.x, y: pushed.y };
}

export function createArenaTerrainZones(obstacles: Obstacle[] = createArenaObstacles()): TerrainZone[] {
  const cx = ARENA_WIDTH / 2;
  const cy = ARENA_HEIGHT / 2;
  const windSpot = pickRandomZoneSpot(95, obstacles);
  return [
    // Single timed wind gust zone (appears randomly, fades out, may respawn by chance)
    {
      id: 101,
      kind: 'wind',
      x: windSpot.x,
      y: windSpot.y,
      radius: 95,
      cooldownTimer: 0,
      lifeTimer: 10.0,
      active: true,
      phase: 0,
    },
    // Larger mud bogs (slow both acorns and ground predators)
    { id: 104, kind: 'mud', x: cx - 280, y: cy - 330, radius: 138, cooldownTimer: 0, lifeTimer: 0, active: true, phase: 0.4 },
    { id: 105, kind: 'mud', x: cx + 570, y: cy + 15, radius: 145, cooldownTimer: 0, lifeTimer: 0, active: true, phase: 2.0 },
    { id: 106, kind: 'mud', x: cx - 280, y: cy + 330, radius: 138, cooldownTimer: 0, lifeTimer: 0, active: true, phase: 3.8 },
    // Single hunter pitfall trap (catches Boss/predators AND careless acorns!)
    { id: 107, kind: 'pitfall', x: cx + 240, y: cy - 110, radius: 56, cooldownTimer: 0, lifeTimer: 0, active: true, phase: 0 },
  ];
}

export class GameSimulation {
  public phase: GamePhase = 'title';
  public outcome: GameOutcome = 'none';
  public victoryReason: VictoryReason = 'none';
  public difficulty: DifficultyMode = 'normal';
  public locale: LocaleCode = 'ja';

  public obstacles: Obstacle[] = createArenaObstacles();
  public terrainZones: TerrainZone[] = createArenaTerrainZones();
  public acorns: Acorn[] = [];
  public predators: Predator[] = [];
  public hazardZones: HazardZone[] = [];
  public strays: StrayAcorn[] = [];
  public goldenNuts: GoldenNut[] = [];
  public gate: SanctuaryGate = {
    active: false,
    x: ARENA_WIDTH - 240,
    y: ARENA_HEIGHT / 2,
    radius: 78,
    openProgress: 0,
  };

  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];
  private particleCursor = 0;
  private textCursor = 0;

  public guideX = ARENA_WIDTH / 2;
  public guideY = ARENA_HEIGHT / 2;
  public cameraX = ARENA_WIDTH / 2;
  public cameraY = ARENA_HEIGHT / 2;

  public elapsedTime = 0;
  public extractionTimeLeft = EXTRACTION_DURATION;
  public wave = 1;
  public bossSpawned = false;
  public titlePanTime = 0;

  public dashTimer = 0;
  public dashCooldown = 0;
  public dashBufferTimer = 0;

  public shockwaveCooldown = 0;
  public shockwaveRingTimer = 0;
  public shockwaveRingX = 0;
  public shockwaveRingY = 0;

  public windBoostTimer = 0;
  public goldenInvulnTimer = 0;
  public inMud = false;
  public bossStuns = 0;

  public huddling = false;
  public huddleEnergy = 1;
  public huddleOverheated = false;
  public hitstopTimer = 0;
  public trauma = 0;
  public defeatBeatTimer = 0;
  public dawnCelebrationTimer = 0;
  public dawnSunProgress = 0;

  public rescuedAcorns = 0;
  public forestSurvivors = 0;
  public eatenAcorns = 0;
  public bestScore = 0;
  public bestEndlessTime = 0;

  private nextEntityId = 1;
  private spawnTimer = 1.4;
  private straySpawnTimer = 6.0;
  private goldenNutSpawnTimer = 11.0;
  private swarmVx = 0;
  private swarmVy = 0;
  private callbacks: SimCallbacks;

  constructor(
    callbacks: SimCallbacks = {},
    initialBestScore = 0,
    initialBestEndlessTime = 0
  ) {
    this.callbacks = callbacks;
    this.bestScore = initialBestScore;
    this.bestEndlessTime = initialBestEndlessTime;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 4,
        life: 0,
        maxLife: 1,
        color: '#ffffff',
        kind: 'dust',
      });
    }
    for (let i = 0; i < MAX_FLOATING_TEXTS; i++) {
      this.floatingTexts.push({
        active: false,
        x: 0,
        y: 0,
        vy: -30,
        text: '',
        color: '#ffffff',
        life: 0,
        maxLife: 0.9,
      });
    }
    this.resetWorld('title');
  }

  public resetWorld(targetPhase: GamePhase, difficulty: DifficultyMode = this.difficulty): void {
    this.phase = targetPhase;
    this.difficulty = difficulty;
    this.outcome = 'none';
    this.victoryReason = 'none';
    this.obstacles = createArenaObstacles();
    this.terrainZones = createArenaTerrainZones(this.obstacles);
    this.acorns = [];
    this.predators = [];
    this.hazardZones = [];
    this.strays = [];
    this.goldenNuts = [];
    this.guideX = ARENA_WIDTH / 2;
    this.guideY = ARENA_HEIGHT / 2;
    this.cameraX = this.guideX;
    this.cameraY = this.guideY;
    this.swarmVx = 0;
    this.swarmVy = 0;
    this.elapsedTime = 0;
    this.extractionTimeLeft = EXTRACTION_DURATION;
    this.wave = 1;
    this.bossSpawned = false;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashBufferTimer = 0;
    this.shockwaveCooldown = 0;
    this.shockwaveRingTimer = 0;
    this.windBoostTimer = 0;
    this.goldenInvulnTimer = 0;
    this.inMud = false;
    this.bossStuns = 0;
    this.huddling = false;
    this.huddleEnergy = 1;
    this.huddleOverheated = false;
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.defeatBeatTimer = 0;
    this.dawnCelebrationTimer = 0;
    this.dawnSunProgress = 0;
    this.rescuedAcorns = 0;
    this.forestSurvivors = 0;
    this.eatenAcorns = 0;
    this.spawnTimer = targetPhase === 'playing' ? 1.6 : 999;
    this.straySpawnTimer = 5.5;
    this.goldenNutSpawnTimer = 20.0;
    this.gate = {
      active: false,
      x: ARENA_WIDTH - 240,
      y: ARENA_HEIGHT / 2,
      radius: 78,
      openProgress: 0,
    };

    for (let i = 0; i < MAX_PARTICLES; i++) this.particles[i].active = false;
    for (let i = 0; i < MAX_FLOATING_TEXTS; i++) this.floatingTexts[i].active = false;

    for (let i = 0; i < INITIAL_ACORN_COUNT; i++) {
      const off = computeFormationOffset(i, INITIAL_ACORN_COUNT, false);
      const variant = getInitialAcornVariant(i);
      this.acorns.push({
        id: this.nextEntityId++,
        x: this.guideX + off.x,
        y: this.guideY + off.y,
        vx: 0,
        vy: 0,
        radius: 10.5,
        slotIndex: i,
        gaitPhase: (i * 0.45) % (Math.PI * 2),
        scaleX: 1,
        scaleY: 1,
        invulnTimer: 0,
        alive: true,
        rescued: false,
        variant,
        shield: variant === 'angel' || variant === 'katana' ? 1 : 0,
        seed: (i * 0.6180339) % 1,
      });
    }

    if (targetPhase === 'title') {
      // Decorative ambient squirrels patrolling distant corners on title screen
      this.spawnPredator('squirrel', ARENA_WIDTH / 2 - 420, ARENA_HEIGHT / 2 - 220);
      this.spawnPredator('squirrel', ARENA_WIDTH / 2 + 430, ARENA_HEIGHT / 2 + 210);
      this.spawnPredator('crow', ARENA_WIDTH / 2 + 280, ARENA_HEIGHT / 2 - 280);
    } else if (targetPhase === 'playing') {
      // Approachable opening: spawn 2 initial squirrels in far corners for 3.5+ seconds of safe breathing room
      this.spawnPredator('squirrel', ARENA_MARGIN + 90, ARENA_MARGIN + 90);
      this.spawnPredator('squirrel', ARENA_WIDTH - ARENA_MARGIN - 90, ARENA_HEIGHT - ARENA_MARGIN - 90);
    }
  }

  public startRun(difficulty: DifficultyMode = this.difficulty): void {
    this.resetWorld('playing', difficulty);
  }

  public getAliveAcorns(): Acorn[] {
    return this.acorns.filter((a) => a.alive && !a.rescued);
  }

  public getSwarmCentroid(): Vec2 {
    let sx = 0;
    let sy = 0;
    let count = 0;
    for (let i = 0; i < this.acorns.length; i++) {
      const a = this.acorns[i];
      if (a.alive && !a.rescued) {
        sx += a.x;
        sy += a.y;
        count++;
      }
    }
    if (count === 0) return { x: this.guideX, y: this.guideY };
    return { x: sx / count, y: sy / count };
  }

  public getActiveAttackTokenCount(): number {
    let tokens = 0;
    for (let i = 0; i < this.predators.length; i++) {
      if (this.predators[i].hasToken) tokens++;
    }
    return tokens;
  }

  public getMaxAttackTokens(): number {
    return this.difficulty === 'hard' ? 4 : 3;
  }

  public spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    maxLife: number,
    color: string,
    kind: Particle['kind'] = 'dust'
  ): void {
    const p = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.size = size;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.color = color;
    p.kind = kind;
  }

  public spawnFloatingText(x: number, y: number, text: string, color: string): void {
    const ft = this.floatingTexts[this.textCursor];
    this.textCursor = (this.textCursor + 1) % MAX_FLOATING_TEXTS;
    ft.active = true;
    ft.x = x;
    ft.y = y;
    ft.vy = -38;
    ft.text = text;
    ft.color = color;
    ft.life = 0.85;
    ft.maxLife = 0.85;
  }

  public spawnPredator(kind: PredatorKind, x: number, y: number): Predator {
    const configs: Record<PredatorKind, { radius: number }> = {
      squirrel: { radius: 19 },
      boar: { radius: 27 },
      crow: { radius: 20 },
      bear: { radius: 36 },
      fox: { radius: 21 },
      boss: { radius: 50 },
    };
    const predator: Predator = {
      id: this.nextEntityId++,
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      radius: configs[kind].radius,
      facing: 0,
      state: 'hunt',
      stateTimer: kind === 'boss' ? 0.7 : 0,
      targetX: x,
      targetY: y,
      dirX: 1,
      dirY: 0,
      eatenCount: 0,
      gaitPhase: 0,
      flashTimer: 0,
      scaleX: 1,
      scaleY: 1,
      hasToken: false,
      orbitAngle: Math.random() * Math.PI * 2,
      bossPattern: kind === 'boss' ? 'charge' : undefined,
      bossStep: kind === 'boss' ? 0 : undefined,
    };
    this.predators.push(predator);
    return predator;
  }

  private spawnPredatorAtEdge(kind: PredatorKind): Predator {
    const side = Math.floor(Math.random() * 4);
    let x = ARENA_MARGIN + 30;
    let y = ARENA_MARGIN + 30;
    if (side === 0) {
      x = ARENA_MARGIN + 40 + Math.random() * (ARENA_WIDTH - ARENA_MARGIN * 2 - 80);
      y = ARENA_MARGIN + 24;
    } else if (side === 1) {
      x = ARENA_WIDTH - ARENA_MARGIN - 24;
      y = ARENA_MARGIN + 40 + Math.random() * (ARENA_HEIGHT - ARENA_MARGIN * 2 - 80);
    } else if (side === 2) {
      x = ARENA_MARGIN + 40 + Math.random() * (ARENA_WIDTH - ARENA_MARGIN * 2 - 80);
      y = ARENA_HEIGHT - ARENA_MARGIN - 24;
    } else {
      x = ARENA_MARGIN + 24;
      y = ARENA_MARGIN + 40 + Math.random() * (ARENA_HEIGHT - ARENA_MARGIN * 2 - 80);
    }
    return this.spawnPredator(kind, x, y);
  }

  public step(rawDt: number, input: InputState): void {
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    // Visual-only effects continue in real dt
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    this.shockwaveRingTimer = Math.max(0, this.shockwaveRingTimer - dt);
    this.updateParticlesAndTexts(dt);

    if (this.phase === 'title') {
      this.titlePanTime += dt;
      this.guideX = ARENA_WIDTH / 2 + Math.cos(this.titlePanTime * 0.45) * 140;
      this.guideY = ARENA_HEIGHT / 2 + Math.sin(this.titlePanTime * 0.65) * 85;
      this.updateAcorns(dt, false);
      this.cameraX += (this.guideX - this.cameraX) * Math.min(1, dt * 4);
      this.cameraY += (this.guideY - this.cameraY) * Math.min(1, dt * 4);
      // Gentle idle patrol for title predators
      for (let i = 0; i < this.predators.length; i++) {
        const p = this.predators[i];
        p.orbitAngle += dt * 0.7;
        p.vx = Math.cos(p.orbitAngle) * 55;
        p.vy = Math.sin(p.orbitAngle) * 55;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.facing = Math.atan2(p.vy, p.vx);
        p.gaitPhase += dt * 6;
      }
      return;
    }

    if (this.phase !== 'playing') {
      return;
    }

    if (this.defeatBeatTimer > 0) {
      this.defeatBeatTimer -= dt;
      if (this.defeatBeatTimer <= 0) {
        this.finishRun('defeat');
      }
      return;
    }

    if (this.dawnCelebrationTimer > 0) {
      this.dawnCelebrationTimer = Math.max(0, this.dawnCelebrationTimer - dt);
      this.dawnSunProgress = Math.min(1, 1 - this.dawnCelebrationTimer / 1.85);
      const centroid = this.getSwarmCentroid();
      this.cameraX += (centroid.x - this.cameraX) * Math.min(1, dt * 4);
      this.cameraY += (centroid.y - this.cameraY) * Math.min(1, dt * 4);

      // Startled predators flee rapidly toward forest edges
      for (let i = 0; i < this.predators.length; i++) {
        const p = this.predators[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.facing = Math.atan2(p.vy, p.vx);
        p.gaitPhase += dt * 16;
      }

      // Surviving acorns celebrate with golden dawn sparkles
      if (Math.random() < dt * 22) {
        const aliveList = this.getAliveAcorns();
        if (aliveList.length > 0) {
          const pick = aliveList[Math.floor(Math.random() * aliveList.length)];
          this.spawnParticle(
            pick.x + (Math.random() - 0.5) * 18,
            pick.y - 8,
            (Math.random() - 0.5) * 65,
            -60 - Math.random() * 90,
            4.5,
            0.55,
            Math.random() > 0.4 ? '#fde047' : '#fef9c3',
            'spark'
          );
        }
      }

      if (this.dawnCelebrationTimer <= 0) {
        const aliveCount = this.getAliveAcorns().length;
        this.rescuedAcorns += aliveCount;
        this.finishRun('victory', 'dawn');
      }
      return;
    }

    // Hitstop pauses gameplay simulation momentarily on heavy chomps/shockwaves
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      for (let i = 0; i < this.predators.length; i++) {
        this.predators[i].flashTimer = Math.max(0, this.predators[i].flashTimer - dt);
      }
      return;
    }

    this.elapsedTime += dt;
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.dashTimer = Math.max(0, this.dashTimer - dt);
    this.shockwaveCooldown = Math.max(0, this.shockwaveCooldown - dt);
    this.windBoostTimer = Math.max(0, this.windBoostTimer - dt);
    this.goldenInvulnTimer = Math.max(0, this.goldenInvulnTimer - dt);

    if (input.dashJustPressed) {
      this.dashBufferTimer = 0.12;
    } else {
      this.dashBufferTimer = Math.max(0, this.dashBufferTimer - dt);
    }

    // Tight huddle stamina & overheat weakness
    if (input.huddle && !this.huddleOverheated && this.huddleEnergy > 0) {
      this.huddling = true;
      this.huddleEnergy = Math.max(0, this.huddleEnergy - dt * 0.36);
      if (this.huddleEnergy <= 0) {
        this.huddleOverheated = true;
        this.huddling = false;
        const c = this.getSwarmCentroid();
        this.spawnFloatingText(c.x, c.y - 28, getTranslations(this.locale).floating.huddleOverheat, '#fb923c');
      }
    } else {
      this.huddling = false;
      this.huddleEnergy = Math.min(1, this.huddleEnergy + dt * 0.28);
      if (this.huddleOverheated && this.huddleEnergy >= 0.45) {
        this.huddleOverheated = false;
      }
    }

    if (this.dashBufferTimer > 0 && this.dashCooldown <= 0 && this.dashTimer <= 0 && !this.huddling) {
      this.triggerDash();
    }

    if (input.shockwaveJustPressed && this.shockwaveCooldown <= 0) {
      this.triggerShockwave();
    }

    // Check Wind & Mud terrain zones for the swarm guide
    let touchingWind = false;
    let touchingMud = false;
    for (let i = 0; i < this.terrainZones.length; i++) {
      const tz = this.terrainZones[i];
      if (!tz.active) continue;
      if (tz.kind === 'wind' && Math.hypot(this.guideX - tz.x, this.guideY - tz.y) <= tz.radius) {
        touchingWind = true;
      } else if (tz.kind === 'mud' && Math.hypot(this.guideX - tz.x, this.guideY - tz.y) <= tz.radius) {
        touchingMud = true;
      }
    }
    if (touchingWind) {
      if (this.windBoostTimer <= 0.35) {
        this.spawnFloatingText(this.guideX, this.guideY - 26, getTranslations(this.locale).floating.windBoost, '#38bdf8');
      }
      this.windBoostTimer = 2.6;
    }
    this.inMud = touchingMud;

    // Guide steering (Keyboard -> Virtual Stick -> Canvas Press/Drag Hold)
    let moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let moveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);

    if (moveX !== 0 || moveY !== 0) {
      const len = Math.hypot(moveX, moveY) || 1;
      moveX /= len;
      moveY /= len;
    } else if (
      input.stickX !== undefined &&
      input.stickY !== undefined &&
      Math.hypot(input.stickX, input.stickY) > 0.1
    ) {
      const mag = Math.hypot(input.stickX, input.stickY);
      const scale = Math.min(1, Math.max(0.45, mag));
      moveX = (input.stickX / mag) * scale;
      moveY = (input.stickY / mag) * scale;
    } else if (input.pointerActive) {
      const dx = input.pointerWorldX - this.guideX;
      const dy = input.pointerWorldY - this.guideY;
      const dist = Math.hypot(dx, dy);
      if (dist > 10) {
        moveX = dx / dist;
        moveY = dy / dist;
      }
    }

    // Huddling & mud slow movement; wind boost speeds up movement
    const prevGuideX = this.guideX;
    const prevGuideY = this.guideY;
    let terrainMult = 1;
    if (this.windBoostTimer > 0) terrainMult *= 1.35;
    if (this.inMud) terrainMult *= 0.64;
    const baseSpeed = (this.huddling ? 250 : 375) * terrainMult;
    const speed = this.dashTimer > 0 ? baseSpeed * 1.9 : baseSpeed;
    this.guideX += moveX * speed * dt;
    this.guideY += moveY * speed * dt;

    const pushedGuide = resolveObstaclePush({ x: this.guideX, y: this.guideY }, 24, this.obstacles);
    this.guideX = pushedGuide.x;
    this.guideY = pushedGuide.y;

    if (dt > 0) {
      const instVx = (this.guideX - prevGuideX) / dt;
      const instVy = (this.guideY - prevGuideY) / dt;
      const velLerp = Math.min(1, dt * 8);
      this.swarmVx += (instVx - this.swarmVx) * velLerp;
      this.swarmVy += (instVy - this.swarmVy) * velLerp;
    }

    this.updateWaveAndSpawning(dt);
    this.updateAcorns(dt, true);
    this.updateStrayAcorns(dt);
    this.updateGoldenNuts(dt);
    this.updatePredators(dt);
    this.updateTerrainZones(dt);
    this.updateHazardZones(dt);
    this.updateGateAndOutcome(dt);

    const centroid = this.getSwarmCentroid();
    this.cameraX += (centroid.x - this.cameraX) * Math.min(1, dt * 6.5);
    this.cameraY += (centroid.y - this.cameraY) * Math.min(1, dt * 6.5);
  }

  public triggerDash(): void {
    this.dashTimer = 0.32;
    this.dashCooldown = 2.0;
    this.dashBufferTimer = 0;
    for (let i = 0; i < this.acorns.length; i++) {
      const a = this.acorns[i];
      if (!a.alive || a.rescued) continue;
      const bonusInvuln = a.variant === 'panic' ? 0.55 : 0.28;
      a.invulnTimer = Math.max(a.invulnTimer, bonusInvuln);
      a.scaleX = 1.24;
      a.scaleY = 0.78;
      if (i % 3 === 0) {
        this.spawnParticle(
          a.x,
          a.y + 6,
          (Math.random() - 0.5) * 70,
          (Math.random() - 0.5) * 70,
          5 + Math.random() * 4,
          0.35,
          a.variant === 'angel' ? '#fde047' : a.variant === 'panic' ? '#f472b6' : '#d8c394',
          'dust'
        );
      }
    }
    this.callbacks.onDash?.();
  }

  public triggerShockwave(): void {
    const centroid = this.getSwarmCentroid();
    this.shockwaveCooldown = 5.5;
    this.shockwaveRingTimer = 0.38;
    this.shockwaveRingX = centroid.x;
    this.shockwaveRingY = centroid.y;
    this.trauma = Math.min(1, this.trauma + 0.32);

    const stunRadius = 210;
    let stunnedAny = false;
    for (let i = 0; i < this.predators.length; i++) {
      const p = this.predators[i];
      const dx = p.x - centroid.x;
      const dy = p.y - centroid.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= stunRadius + p.radius) {
        const nx = dist > 0.001 ? dx / dist : 1;
        const ny = dist > 0.001 ? dy / dist : 0;
        const knock = p.kind === 'boss' ? 140 : 360;
        p.vx = nx * knock;
        p.vy = ny * knock;
        p.state = 'stunned';
        p.stateTimer = p.kind === 'boss' ? 0.35 : 1.05;
        p.hasToken = false;
        p.flashTimer = 0.14;
        stunnedAny = true;
        this.spawnFloatingText(p.x, p.y - p.radius - 10, getTranslations(this.locale).floating.stunned, '#fde047');
      }
    }

    if (stunnedAny) {
      this.hitstopTimer = 0.04;
    }

    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      this.spawnParticle(
        centroid.x + Math.cos(ang) * 24,
        centroid.y + Math.sin(ang) * 24,
        Math.cos(ang) * 220,
        Math.sin(ang) * 220,
        6,
        0.4,
        '#fde047',
        'leaf'
      );
    }
    this.callbacks.onShockwave?.();
  }

  private updateWaveAndSpawning(dt: number): void {
    if (this.difficulty === 'endless') {
      this.wave = Math.floor(this.elapsedTime / 20) + 1;
    } else if (this.elapsedTime < 20) {
      this.wave = 1;
    } else if (this.elapsedTime < 40) {
      this.wave = 2;
    } else {
      this.wave = 3;
    }

    if (this.elapsedTime >= 40 && !this.bossSpawned) {
      this.bossSpawned = true;
      this.spawnPredatorAtEdge('boss');
      const centroid = this.getSwarmCentroid();
      this.spawnFloatingText(centroid.x, centroid.y - 45, getTranslations(this.locale).floating.bossSpawn, '#fda4af');
      this.trauma = Math.min(1, this.trauma + 0.45);
      this.callbacks.onGateOpen?.();
    }

    if (
      this.difficulty !== 'endless' &&
      !this.gate.active &&
      this.elapsedTime >= EXTRACTION_START_TIME
    ) {
      this.openSanctuaryGate();
    }

    const hardBonus = this.difficulty === 'hard' ? 2 : 0;
    const endlessSettings =
      this.difficulty === 'endless' ? getEndlessSpawnSettings(this.elapsedTime) : null;
    const nonBossCount = this.predators.filter((p) => p.kind !== 'boss').length;
    const maxNonBoss = endlessSettings
      ? endlessSettings.maxNonBoss
      : this.wave === 1
      ? 5 + hardBonus
      : this.wave === 2
      ? 8 + hardBonus
      : 4 + hardBonus;
    const spawnInterval = endlessSettings
      ? endlessSettings.spawnInterval
      : this.wave === 1
      ? 4.8
      : this.wave === 2
      ? 3.5
      : 3.4;

    if (endlessSettings) {
      this.spawnTimer = Math.min(this.spawnTimer, spawnInterval);
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && nonBossCount < maxNonBoss) {
      this.spawnTimer = this.difficulty === 'hard' ? spawnInterval * 0.8 : spawnInterval;
      const toSpawn = endlessSettings
        ? Math.min(endlessSettings.burstCount, maxNonBoss - nonBossCount)
        : 1;
      for (let s = 0; s < toSpawn; s++) {
        const roll = Math.random();
        let kind: PredatorKind = 'squirrel';
        if (this.wave === 1) {
          if (this.elapsedTime >= 10 && roll < 0.35) kind = 'fox';
          else if (roll < 0.72) kind = 'squirrel';
          else kind = 'boar';
        } else if (this.wave === 2) {
          if (roll < 0.25) kind = 'squirrel';
          else if (roll < 0.48) kind = 'boar';
          else if (roll < 0.72) kind = 'crow';
          else if (roll < 0.9) kind = 'fox';
          else kind = 'bear';
        } else {
          if (roll < 0.22) kind = 'squirrel';
          else if (roll < 0.44) kind = 'boar';
          else if (roll < 0.72) kind = 'fox';
          else if (roll < 0.9) kind = 'crow';
          else kind = 'bear';
        }
        this.spawnPredatorAtEdge(kind);
      }
    }

    this.straySpawnTimer -= dt;
    if (this.straySpawnTimer <= 0) {
      this.straySpawnTimer = 7.5;
      const activeStrays = this.strays.filter((s) => s.active).length;
      if (activeStrays < 3) {
        this.spawnRandomStrayAcorn();
      }
    }

    this.goldenNutSpawnTimer -= dt;
    if (this.goldenNutSpawnTimer <= 0) {
      this.goldenNutSpawnTimer = 18.0;
      const activeNuts = this.goldenNuts.filter((n) => n.active).length;
      const spawnChance = this.difficulty === 'endless' ? 0.14 : 0.1;
      if (activeNuts === 0 && Math.random() < spawnChance) {
        const gx = ARENA_MARGIN + 180 + Math.random() * (ARENA_WIDTH - ARENA_MARGIN * 2 - 360);
        const gy = ARENA_MARGIN + 180 + Math.random() * (ARENA_HEIGHT - ARENA_MARGIN * 2 - 360);
        const pushed = resolveObstaclePush({ x: gx, y: gy }, 30, this.obstacles);
        this.goldenNuts.push({
          id: this.nextEntityId++,
          x: pushed.x,
          y: pushed.y,
          bobPhase: Math.random() * Math.PI * 2,
          active: true,
        });
      }
    }
  }

  private spawnRandomStrayAcorn(nearX?: number, nearY?: number): void {
    const sx =
      nearX !== undefined
        ? nearX + (Math.random() - 0.5) * 140
        : ARENA_MARGIN + 150 + Math.random() * (ARENA_WIDTH - ARENA_MARGIN * 2 - 300);
    const sy =
      nearY !== undefined
        ? nearY + (Math.random() - 0.5) * 140
        : ARENA_MARGIN + 150 + Math.random() * (ARENA_HEIGHT - ARENA_MARGIN * 2 - 300);
    const pushed = resolveObstaclePush({ x: sx, y: sy }, 28, this.obstacles);
    const rRoll = Math.random();
    let strayVariant: AcornVariant = 'normal';
    if (rRoll < 0.09) strayVariant = 'angel';
    else if (rRoll < 0.18) strayVariant = 'panic';
    else if (rRoll < 0.27) strayVariant = 'katana';
    this.strays.push({
      id: this.nextEntityId++,
      x: pushed.x,
      y: pushed.y,
      bobPhase: Math.random() * Math.PI * 2,
      active: true,
      variant: strayVariant,
    });
  }

  private openSanctuaryGate(): void {
    const centroid = this.getSwarmCentroid();
    const corners: Vec2[] = [
      { x: ARENA_MARGIN + 150, y: ARENA_MARGIN + 150 },
      { x: ARENA_WIDTH - ARENA_MARGIN - 150, y: ARENA_MARGIN + 150 },
      { x: ARENA_MARGIN + 150, y: ARENA_HEIGHT - ARENA_MARGIN - 150 },
      { x: ARENA_WIDTH - ARENA_MARGIN - 150, y: ARENA_HEIGHT - ARENA_MARGIN - 150 },
    ];
    let bestCorner = corners[0];
    let bestDist = -1;
    for (const c of corners) {
      const d = Math.hypot(c.x - centroid.x, c.y - centroid.y);
      if (d > bestDist) {
        bestDist = d;
        bestCorner = c;
      }
    }
    this.gate.active = true;
    this.gate.x = bestCorner.x;
    this.gate.y = bestCorner.y;
    this.gate.openProgress = 0;
    this.spawnFloatingText(centroid.x, centroid.y - 45, getTranslations(this.locale).floating.gateOpen, '#34d399');
    this.callbacks.onGateOpen?.();
  }

  private updateAcorns(dt: number, allowGateRescue: boolean): void {
    // Re-index alive acorns cleanly so formation stays compact without holes
    let slot = 0;
    const aliveList: Acorn[] = [];
    for (let i = 0; i < this.acorns.length; i++) {
      const a = this.acorns[i];
      if (a.alive && !a.rescued) {
        a.slotIndex = slot++;
        aliveList.push(a);
      }
    }
    const totalAlive = aliveList.length;

    for (let i = 0; i < aliveList.length; i++) {
      const a = aliveList[i];
      a.invulnTimer = Math.max(0, a.invulnTimer - dt);
      a.scaleX += (1 - a.scaleX) * Math.min(1, dt * 12);
      a.scaleY += (1 - a.scaleY) * Math.min(1, dt * 12);

      const offset = computeFormationOffset(a.slotIndex, totalAlive, this.huddling);
      const targetX = this.guideX + offset.x;
      const targetY = this.guideY + offset.y;

      const dx = targetX - a.x;
      const dy = targetY - a.y;
      const dist = Math.hypot(dx, dy);

      // Spring-damper attraction toward deterministic formation slot (rare variants move faster)
      const variantSpeedMult =
        a.variant === 'panic' ? 1.35 : a.variant === 'angel' ? 1.2 : 1.0;
      const windMult = this.windBoostTimer > 0 ? 1.28 : 1.0;
      const maxSlotSpeed = (this.dashTimer > 0 ? 780 : 540) * variantSpeedMult * windMult;
      const desiredSpeed = Math.min(maxSlotSpeed, dist * 7.2 * variantSpeedMult);
      const desiredVx = dist > 0.5 ? (dx / dist) * desiredSpeed : 0;
      const desiredVy = dist > 0.5 ? (dy / dist) * desiredSpeed : 0;

      const accel = Math.min(1, dt * 13);
      a.vx += (desiredVx - a.vx) * accel;
      a.vy += (desiredVy - a.vy) * accel;

      // Mild local separation so acorns don't stack on top of each other
      for (let j = i + 1; j < aliveList.length; j++) {
        const b = aliveList[j];
        const sdx = a.x - b.x;
        const sdy = a.y - b.y;
        const minSep = this.huddling ? 15 : 21;
        const dSq = sdx * sdx + sdy * sdy;
        if (dSq > 0.001 && dSq < minSep * minSep) {
          const d = Math.sqrt(dSq);
          const push = ((minSep - d) / minSep) * 180 * dt;
          const nx = sdx / d;
          const ny = sdy / d;
          a.vx += nx * push;
          a.vy += ny * push;
          b.vx -= nx * push;
          b.vy -= ny * push;
        }
      }

      a.x += a.vx * dt;
      a.y += a.vy * dt;

      const movedDist = Math.hypot(a.vx, a.vy) * dt;
      a.gaitPhase += movedDist * 0.16;

      const resolved = resolveObstaclePush({ x: a.x, y: a.y }, a.radius, this.obstacles);
      a.x = resolved.x;
      a.y = resolved.y;

      if (allowGateRescue && this.gate.active) {
        const gd = Math.hypot(a.x - this.gate.x, a.y - this.gate.y);
        if (gd <= this.gate.radius) {
          a.rescued = true;
          a.alive = false;
          this.rescuedAcorns++;
          this.spawnFloatingText(a.x, a.y - 16, getTranslations(this.locale).floating.escaped, '#34d399');
          for (let k = 0; k < 5; k++) {
            this.spawnParticle(
              a.x,
              a.y,
              (Math.random() - 0.5) * 110,
              -40 - Math.random() * 80,
              4.5,
              0.45,
              '#6ee7b7',
              'spark'
            );
          }
          this.callbacks.onRescue?.();
        }
      }
    }
  }

  private updateStrayAcorns(dt: number): void {
    const aliveList = this.getAliveAcorns();
    for (let i = 0; i < this.strays.length; i++) {
      const s = this.strays[i];
      if (!s.active) continue;
      s.bobPhase += dt * 4;
      for (let j = 0; j < aliveList.length; j++) {
        const a = aliveList[j];
        if (Math.hypot(a.x - s.x, a.y - s.y) < 32) {
          s.active = false;
          const newIndex = aliveList.length;
          this.acorns.push({
            id: this.nextEntityId++,
            x: s.x,
            y: s.y,
            vx: 0,
            vy: 0,
            radius: 10.5,
            slotIndex: newIndex,
            gaitPhase: 0,
            scaleX: 1.3,
            scaleY: 0.75,
            invulnTimer: 0.5,
            alive: true,
            rescued: false,
            variant: s.variant,
            shield: s.variant === 'angel' || s.variant === 'katana' ? 1 : 0,
            seed: Math.random(),
          });
          const ft = getTranslations(this.locale).floating;
          const joinText =
            s.variant === 'angel'
              ? ft.strayAngel
              : s.variant === 'panic'
              ? ft.strayPanic
              : s.variant === 'katana'
              ? ft.strayKatana
              : ft.strayNormal;
          this.spawnFloatingText(s.x, s.y - 20, joinText, '#fde047');
          for (let k = 0; k < 7; k++) {
            this.spawnParticle(
              s.x,
              s.y,
              (Math.random() - 0.5) * 130,
              (Math.random() - 0.5) * 130,
              5,
              0.45,
              '#fbbf24',
              'spark'
            );
          }
          this.callbacks.onRescue?.();
          break;
        }
      }
    }
  }

  private updateGoldenNuts(dt: number): void {
    if (this.goldenNuts.length === 0) return;
    const aliveList = this.getAliveAcorns();
    for (let i = 0; i < this.goldenNuts.length; i++) {
      const gn = this.goldenNuts[i];
      if (!gn.active) continue;
      gn.bobPhase += dt * 4.5;
      for (let j = 0; j < aliveList.length; j++) {
        const a = aliveList[j];
        if (Math.hypot(a.x - gn.x, a.y - gn.y) < 34) {
          gn.active = false;
          this.goldenInvulnTimer = 4.5;
          for (let k = 0; k < aliveList.length; k++) {
            aliveList[k].invulnTimer = Math.max(aliveList[k].invulnTimer, 4.5);
          }
          this.spawnFloatingText(gn.x, gn.y - 24, getTranslations(this.locale).floating.goldenPickup, '#fde047');
          for (let k = 0; k < 16; k++) {
            const ang = (k / 16) * Math.PI * 2;
            const spd = 90 + Math.random() * 140;
            this.spawnParticle(
              gn.x,
              gn.y,
              Math.cos(ang) * spd,
              Math.sin(ang) * spd,
              5.5,
              0.55,
              '#fde047',
              'spark'
            );
          }
          this.callbacks.onRescue?.();
          break;
        }
      }
    }
  }

  private findNearestAliveAcorn(x: number, y: number, aliveList: Acorn[]): Acorn | null {
    let nearest: Acorn | null = null;
    let bestDistSq = Infinity;
    for (let i = 0; i < aliveList.length; i++) {
      const a = aliveList[i];
      const dx = a.x - x;
      const dy = a.y - y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        nearest = a;
      }
    }
    return nearest;
  }

  private tryEatAcornsInRadius(
    x: number,
    y: number,
    radius: number,
    maxEat: number,
    attacker?: Predator
  ): number {
    if (this.goldenInvulnTimer > 0) {
      return 0;
    }
    let eaten = 0;
    for (let i = 0; i < this.acorns.length; i++) {
      if (eaten >= maxEat) break;
      const a = this.acorns[i];
      if (!a.alive || a.rescued || a.invulnTimer > 0) continue;
      const dist = Math.hypot(a.x - x, a.y - y);
      if (dist <= radius + a.radius) {
        // Panic pink acorn has a slippery panic dodge chance (40%)
        if (a.variant === 'panic' && Math.random() < 0.4) {
          a.invulnTimer = 0.45;
          a.scaleX = 1.32;
          a.scaleY = 0.72;
          const dx = a.x - x;
          const dy = a.y - y;
          const len = Math.hypot(dx, dy) || 1;
          a.vx += (dx / len) * 260;
          a.vy += (dy / len) * 260;
          this.spawnFloatingText(a.x, a.y - 16, getTranslations(this.locale).floating.panicDodge, '#f9a8d4');
          continue;
        }

        // Katana counter-stuns attacking predator on contact!
        if (a.variant === 'katana' && attacker && attacker.state !== 'stunned') {
          attacker.state = 'stunned';
          attacker.stateTimer = attacker.kind === 'boss' ? 0.35 : 1.3;
          attacker.hasToken = false;
          attacker.flashTimer = 0.16;
          const dx = attacker.x - a.x;
          const dy = attacker.y - a.y;
          const len = Math.hypot(dx, dy) || 1;
          const knock = attacker.kind === 'boss' ? 110 : 240;
          attacker.vx = (dx / len) * knock;
          attacker.vy = (dy / len) * knock;
          this.spawnFloatingText(attacker.x, attacker.y - attacker.radius - 10, getTranslations(this.locale).floating.katanaSlash, '#ef4444');
        }

        // Angel & Katana shield absorbs 1 bite
        if (a.shield > 0) {
          a.shield--;
          a.invulnTimer = 0.85;
          a.scaleX = 1.25;
          a.scaleY = 0.78;
          const ft = getTranslations(this.locale).floating;
          this.spawnFloatingText(
            a.x,
            a.y - 16,
            a.variant === 'angel' ? ft.angelGuard : ft.katanaGuard,
            a.variant === 'angel' ? '#fde047' : '#fca5a5'
          );
          for (let k = 0; k < 8; k++) {
            const ang = (k / 8) * Math.PI * 2;
            this.spawnParticle(
              a.x,
              a.y,
              Math.cos(ang) * 120,
              Math.sin(ang) * 120,
              4.5,
              0.35,
              a.variant === 'angel' ? '#fef08a' : '#f87171',
              'spark'
            );
          }
          continue;
        }

        a.alive = false;
        eaten++;
        this.eatenAcorns++;
        this.spawnFloatingText(a.x, a.y - 12, getTranslations(this.locale).floating.chomp, '#fb7185');
        for (let k = 0; k < 12; k++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 60 + Math.random() * 140;
          this.spawnParticle(
            a.x,
            a.y,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd,
            4 + Math.random() * 3,
            0.45,
            a.variant === 'panic' ? '#f472b6' : k % 2 === 0 ? '#a16207' : '#d97706',
            'shell'
          );
        }
      }
    }
    if (eaten > 0) {
      this.hitstopTimer = 0.035;
      this.trauma = Math.min(1, this.trauma + 0.25);
      this.callbacks.onChomp?.();
    }
    return eaten;
  }

  private isNearShieldedAngel(x: number, y: number): boolean {
    for (let i = 0; i < this.acorns.length; i++) {
      const a = this.acorns[i];
      if (a.alive && !a.rescued && a.variant === 'angel' && a.shield > 0) {
        if (Math.hypot(a.x - x, a.y - y) <= 95) return true;
      }
    }
    return false;
  }

  private isInMud(x: number, y: number): boolean {
    for (let i = 0; i < this.terrainZones.length; i++) {
      const tz = this.terrainZones[i];
      if (tz.kind === 'mud' && Math.hypot(x - tz.x, y - tz.y) <= tz.radius) {
        return true;
      }
    }
    return false;
  }

  private updatePredators(dt: number): void {
    const aliveList = this.getAliveAcorns();
    const centroid = this.getSwarmCentroid();
    const endlessBonus =
      this.difficulty === 'endless' ? Math.min(0.45, Math.max(0, this.elapsedTime - 40) * 0.005) : 0;
    const baseSpeedScale = (this.difficulty === 'hard' ? 1.15 : 1.0) + endlessBonus;

    for (let i = 0; i < this.predators.length; i++) {
      const p = this.predators[i];
      let speedScale =
        p.state === 'hunt' && this.isNearShieldedAngel(p.x, p.y)
          ? baseSpeedScale * 0.78
          : baseSpeedScale;
      if (p.kind !== 'crow' && p.state === 'hunt' && this.isInMud(p.x, p.y)) {
        speedScale *= 0.76;
      }
      p.flashTimer = Math.max(0, p.flashTimer - dt);
      p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 10);
      p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 10);

      if (p.state === 'stunned') {
        p.stateTimer -= dt;
        p.vx *= Math.pow(0.06, dt);
        p.vy *= Math.pow(0.06, dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const resolved = resolveObstaclePush({ x: p.x, y: p.y }, p.radius, this.obstacles);
        p.x = resolved.x;
        p.y = resolved.y;
        if (p.stateTimer <= 0) {
          p.state = 'hunt';
          if (p.kind === 'boss') {
            p.stateTimer = 0.65;
          }
        }
        continue;
      }

      if (p.state === 'chew') {
        p.stateTimer -= dt;
        p.vx *= Math.pow(0.04, dt);
        p.vy *= Math.pow(0.04, dt);
        p.gaitPhase += dt * 18;
        if (p.stateTimer <= 0) {
          p.state = 'hunt';
          if (p.kind === 'boss') {
            p.stateTimer = 0.65;
          }
        }
        continue;
      }

      if (aliveList.length === 0) {
        p.vx *= Math.pow(0.1, dt);
        p.vy *= Math.pow(0.1, dt);
        continue;
      }

      if (p.kind === 'squirrel') {
        this.updateSquirrel(p, dt, aliveList, speedScale);
      } else if (p.kind === 'boar') {
        this.updateBoar(p, dt, aliveList, centroid, speedScale);
      } else if (p.kind === 'crow') {
        this.updateCrow(p, dt, aliveList, centroid, speedScale);
      } else if (p.kind === 'fox') {
        this.updateFox(p, dt, aliveList, centroid, speedScale);
      } else if (p.kind === 'boss') {
        this.updateBoss(p, dt, centroid, speedScale);
      } else {
        this.updateBear(p, dt, centroid, speedScale);
      }
    }
  }

  private updateSquirrel(p: Predator, dt: number, aliveList: Acorn[], speedScale: number): void {
    const target = this.findNearestAliveAcorn(p.x, p.y, aliveList);
    if (!target) return;

    if (p.state === 'hunt') {
      const dx = target.x - p.x;
      const dy = target.y - p.y;
      const dist = Math.hypot(dx, dy) || 1;
      const spd = 235 * speedScale;
      p.vx = (dx / dist) * spd;
      p.vy = (dy / dist) * spd;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.facing = Math.atan2(p.vy, p.vx);
      p.gaitPhase += Math.hypot(p.vx, p.vy) * dt * 0.08;
      const res = resolveObstaclePush({ x: p.x, y: p.y }, p.radius, this.obstacles);
      p.x = res.x;
      p.y = res.y;

      if (dist <= 95 && this.getActiveAttackTokenCount() < this.getMaxAttackTokens()) {
        p.state = 'windup';
        p.stateTimer = 0.34;
        p.hasToken = true;
        p.targetX = target.x;
        p.targetY = target.y;
        p.dirX = dx / dist;
        p.dirY = dy / dist;
        p.scaleX = 1.18;
        p.scaleY = 0.82;
        this.callbacks.onTelegraph?.();
      }
    } else if (p.state === 'windup') {
      p.stateTimer -= dt;
      p.vx = 0;
      p.vy = 0;
      if (p.stateTimer <= 0) {
        p.state = 'attack';
        p.stateTimer = 0.28;
        p.vx = p.dirX * 520 * speedScale;
        p.vy = p.dirY * 520 * speedScale;
        p.scaleX = 1.25;
        p.scaleY = 0.78;
      }
    } else if (p.state === 'attack') {
      p.stateTimer -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const res = resolveObstaclePush({ x: p.x, y: p.y }, p.radius, this.obstacles);
      p.x = res.x;
      p.y = res.y;
      const ate = this.tryEatAcornsInRadius(p.x, p.y, p.radius + 8, 2, p);
      if (ate > 0) {
        p.eatenCount += ate;
        p.hasToken = false;
        p.state = 'chew';
        p.stateTimer = 0.95;
      } else if (p.stateTimer <= 0) {
        p.hasToken = false;
        p.state = 'hunt';
      }
    }
  }

  private updateBoar(
    p: Predator,
    dt: number,
    _aliveList: Acorn[],
    centroid: Vec2,
    speedScale: number
  ): void {
    const dx = centroid.x - p.x;
    const dy = centroid.y - p.y;
    const dist = Math.hypot(dx, dy) || 1;

    if (p.state === 'hunt') {
      const spd = 165 * speedScale;
      p.vx = (dx / dist) * spd;
      p.vy = (dy / dist) * spd;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.facing = Math.atan2(p.vy, p.vx);
      p.gaitPhase += Math.hypot(p.vx, p.vy) * dt * 0.07;
      const res = resolveObstaclePush({ x: p.x, y: p.y }, p.radius, this.obstacles);
      p.x = res.x;
      p.y = res.y;

      if (dist <= 390 && this.getActiveAttackTokenCount() < this.getMaxAttackTokens()) {
        p.state = 'windup';
        p.stateTimer = 0.72;
        p.hasToken = true;
        p.dirX = dx / dist;
        p.dirY = dy / dist;
        p.facing = Math.atan2(p.dirY, p.dirX);
        p.targetX = p.x + p.dirX * 480;
        p.targetY = p.y + p.dirY * 480;
        this.callbacks.onTelegraph?.();
      }
    } else if (p.state === 'windup') {
      p.stateTimer -= dt;
      p.vx = 0;
      p.vy = 0;
      if (Math.random() < 0.35) {
        this.spawnParticle(
          p.x - p.dirX * 18,
          p.y - p.dirY * 18,
          -p.dirX * 70 + (Math.random() - 0.5) * 40,
          -p.dirY * 70 + (Math.random() - 0.5) * 40,
          5,
          0.3,
          '#b49a74',
          'dust'
        );
      }
      if (p.stateTimer <= 0) {
        p.state = 'attack';
        p.stateTimer = 0.65;
        p.vx = p.dirX * 740 * speedScale;
        p.vy = p.dirY * 740 * speedScale;
      }
    } else if (p.state === 'attack') {
      p.stateTimer -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.gaitPhase += 28 * dt;
      // Tight Huddle leaves the packed herd vulnerable to sweeping AoE predators (+2 maxEat)
      const boarMaxEat = this.huddling ? 6 : 4;
      const ate = this.tryEatAcornsInRadius(p.x, p.y, p.radius + 6, boarMaxEat, p);
      if (ate > 0) {
        p.eatenCount += ate;
      }
      const res = resolveObstaclePush({ x: p.x, y: p.y }, p.radius, this.obstacles);
      p.x = res.x;
      p.y = res.y;
      if (res.hit) {
        // Crashed into rock/wall -> dizzy stun!
        p.hasToken = false;
        p.state = 'stunned';
        p.stateTimer = 1.15;
        this.trauma = Math.min(1, this.trauma + 0.18);
        this.spawnFloatingText(p.x, p.y - 32, getTranslations(this.locale).floating.boarCrash, '#fca5a5');
      } else if (p.stateTimer <= 0) {
        p.hasToken = false;
        p.state = 'chew';
        p.stateTimer = 0.6;
      }
    }
  }

  private updateCrow(
    p: Predator,
    dt: number,
    aliveList: Acorn[],
    centroid: Vec2,
    speedScale: number
  ): void {
    if (p.state === 'hunt') {
      p.orbitAngle += dt * 1.35 * speedScale;
      const orbitR = 230;
      const desiredX = centroid.x + Math.cos(p.orbitAngle) * orbitR;
      const desiredY = centroid.y + Math.sin(p.orbitAngle) * orbitR;
      const dx = desiredX - p.x;
      const dy = desiredY - p.y;
      const d = Math.hypot(dx, dy) || 1;
      const spd = 275 * speedScale;
      p.vx = (dx / d) * Math.min(spd, d * 4);
      p.vy = (dy / d) * Math.min(spd, d * 4);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.facing = Math.atan2(p.vy, p.vx);
      p.gaitPhase += dt * 11;

      if (Math.hypot(p.x - centroid.x, p.y - centroid.y) < 320 && this.getActiveAttackTokenCount() < this.getMaxAttackTokens()) {
        const target = this.findNearestAliveAcorn(p.x, p.y, aliveList);
        if (target) {
          p.state = 'windup';
          p.stateTimer = 0.78;
          p.hasToken = true;
          p.targetX = target.x;
          p.targetY = target.y;
          this.callbacks.onTelegraph?.();
        }
      }
    } else if (p.state === 'windup') {
      p.stateTimer -= dt;
      const dx = p.targetX - p.x;
      const dy = p.targetY - p.y;
      p.x += dx * Math.min(1, dt * 2.2);
      p.y += dy * Math.min(1, dt * 2.2);
      p.facing = Math.atan2(dy, dx);
      p.gaitPhase += dt * 16;
      if (p.stateTimer <= 0) {
        p.state = 'attack';
        p.stateTimer = 0.22;
      }
    } else if (p.state === 'attack') {
      p.stateTimer -= dt;
      p.x += (p.targetX - p.x) * Math.min(1, dt * 18);
      p.y += (p.targetY - p.y) * Math.min(1, dt * 18);
      if (p.stateTimer <= 0.12) {
        const crowMaxEat = this.huddling ? 4 : 2;
        const ate = this.tryEatAcornsInRadius(p.targetX, p.targetY, 44, crowMaxEat, p);
        if (ate > 0) {
          p.eatenCount += ate;
          p.hasToken = false;
          p.state = 'chew';
          p.stateTimer = 0.85;
          return;
        }
      }
      if (p.stateTimer <= 0) {
        p.hasToken = false;
        p.state = 'hunt';
      }
    }
  }

  private updateBear(p: Predator, dt: number, centroid: Vec2, speedScale: number): void {
    const dx = centroid.x - p.x;
    const dy = centroid.y - p.y;
    const dist = Math.hypot(dx, dy) || 1;

    if (p.state === 'hunt') {
      const spd = 138 * speedScale;
      p.vx = (dx / dist) * spd;
      p.vy = (dy / dist) * spd;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.facing = Math.atan2(p.vy, p.vx);
      p.gaitPhase += Math.hypot(p.vx, p.vy) * dt * 0.05;
      const res = resolveObstaclePush({ x: p.x, y: p.y }, p.radius, this.obstacles);
      p.x = res.x;
      p.y = res.y;

      if (dist <= 135 && this.getActiveAttackTokenCount() < this.getMaxAttackTokens()) {
        p.state = 'windup';
        p.stateTimer = 0.65;
        p.hasToken = true;
        p.dirX = dx / dist;
        p.dirY = dy / dist;
        p.facing = Math.atan2(p.dirY, p.dirX);
        p.targetX = p.x + p.dirX * 65;
        p.targetY = p.y + p.dirY * 65;
        p.scaleX = 0.9;
        p.scaleY = 1.15;
        this.callbacks.onTelegraph?.();
      }
    } else if (p.state === 'windup') {
      p.stateTimer -= dt;
      p.vx = 0;
      p.vy = 0;
      if (p.stateTimer <= 0) {
        p.state = 'attack';
        p.stateTimer = 0.25;
        p.scaleX = 1.25;
        p.scaleY = 0.8;
        const bearMaxEat = this.huddling ? 6 : 4;
        const ate = this.tryEatAcornsInRadius(p.targetX, p.targetY, 72, bearMaxEat, p);
        if (ate > 0) {
          p.eatenCount += ate;
        }
        this.trauma = Math.min(1, this.trauma + 0.2);
      }
    } else if (p.state === 'attack') {
      p.stateTimer -= dt;
      if (p.stateTimer <= 0) {
        p.hasToken = false;
        p.state = 'chew';
        p.stateTimer = 0.85;
      }
    }
  }

  private updateFox(
    p: Predator,
    dt: number,
    aliveList: Acorn[],
    centroid: Vec2,
    speedScale: number
  ): void {
    const predicted = clampToArena(
      {
        x: centroid.x + this.swarmVx * 0.55,
        y: centroid.y + this.swarmVy * 0.55,
      },
      p.radius
    );

    const nearCornerOrEdge =
      centroid.x < ARENA_MARGIN + 175 ||
      centroid.x > ARENA_WIDTH - ARENA_MARGIN - 175 ||
      centroid.y < ARENA_MARGIN + 175 ||
      centroid.y > ARENA_HEIGHT - ARENA_MARGIN - 175;
    const cornerMult = nearCornerOrEdge ? 1.28 : 1.0;

    if (p.state === 'hunt') {
      const dx = predicted.x - p.x;
      const dy = predicted.y - p.y;
      const dist = Math.hypot(dx, dy) || 1;
      const spd = 290 * speedScale * cornerMult;
      p.vx = (dx / dist) * spd;
      p.vy = (dy / dist) * spd;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.facing = Math.atan2(p.vy, p.vx);
      p.gaitPhase += Math.hypot(p.vx, p.vy) * dt * 0.09;

      const res = resolveObstaclePush({ x: p.x, y: p.y }, p.radius, this.obstacles);
      p.x = res.x;
      p.y = res.y;

      // Contact-eat any acorn the fox brushes past while flanking
      const contactAte = this.tryEatAcornsInRadius(p.x, p.y, p.radius + 3, 1, p);
      if (contactAte > 0) {
        p.eatenCount += contactAte;
        p.hasToken = false;
        p.state = 'chew';
        p.stateTimer = 0.35;
        return;
      }

      const nearest = this.findNearestAliveAcorn(p.x, p.y, aliveList);
      const nearestDist = nearest ? Math.hypot(nearest.x - p.x, nearest.y - p.y) : Infinity;
      if (
        (dist <= 190 || nearestDist <= 150) &&
        this.getActiveAttackTokenCount() < this.getMaxAttackTokens()
      ) {
        const aimX = dist <= 190 ? predicted.x : nearest!.x;
        const aimY = dist <= 190 ? predicted.y : nearest!.y;
        const adx = aimX - p.x;
        const ady = aimY - p.y;
        const ad = Math.hypot(adx, ady) || 1;
        p.state = 'windup';
        p.stateTimer = 0.42;
        p.hasToken = true;
        p.targetX = aimX;
        p.targetY = aimY;
        p.dirX = adx / ad;
        p.dirY = ady / ad;
        p.facing = Math.atan2(p.dirY, p.dirX);
        p.scaleX = 1.18;
        p.scaleY = 0.82;
        this.callbacks.onTelegraph?.();
      }
    } else if (p.state === 'windup') {
      p.stateTimer -= dt;
      p.vx = 0;
      p.vy = 0;
      // Continuously refine intercept aim slightly during windup
      p.targetX = predicted.x;
      p.targetY = predicted.y;
      if (p.stateTimer <= 0) {
        const adx = p.targetX - p.x;
        const ady = p.targetY - p.y;
        const ad = Math.hypot(adx, ady) || 1;
        p.dirX = adx / ad;
        p.dirY = ady / ad;
        p.facing = Math.atan2(p.dirY, p.dirX);
        p.state = 'attack';
        p.stateTimer = 0.3;
        const pounceSpd = 580 * speedScale * cornerMult;
        p.vx = p.dirX * pounceSpd;
        p.vy = p.dirY * pounceSpd;
        p.scaleX = 1.28;
        p.scaleY = 0.76;
      }
    } else if (p.state === 'attack') {
      p.stateTimer -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.gaitPhase += 26 * dt;
      const res = resolveObstaclePush({ x: p.x, y: p.y }, p.radius, this.obstacles);
      p.x = res.x;
      p.y = res.y;
      const ate = this.tryEatAcornsInRadius(p.x, p.y, p.radius + 7, 2, p);
      if (ate > 0) {
        p.eatenCount += ate;
        p.hasToken = false;
        p.state = 'chew';
        p.stateTimer = 0.45;
      } else if (p.stateTimer <= 0) {
        p.hasToken = false;
        p.state = 'hunt';
      }
    }
  }

  private updateBoss(p: Predator, dt: number, centroid: Vec2, speedScale: number): void {
    const pattern = p.bossPattern ?? 'charge';
    const step = p.bossStep ?? 0;

    if (p.state === 'hunt') {
      const dx = centroid.x - p.x;
      const dy = centroid.y - p.y;
      const dist = Math.hypot(dx, dy) || 1;
      const spd = 165 * speedScale;
      p.vx = (dx / dist) * spd;
      p.vy = (dy / dist) * spd;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.facing = Math.atan2(p.vy, p.vx);
      p.gaitPhase += Math.hypot(p.vx, p.vy) * dt * 0.05;
      const res = resolveObstaclePush({ x: p.x, y: p.y }, p.radius, this.obstacles);
      p.x = res.x;
      p.y = res.y;

      p.stateTimer -= dt;
      if (p.stateTimer <= 0) {
        p.state = 'windup';
        p.hasToken = true;
        if (pattern === 'charge') {
          const aimX = centroid.x + this.swarmVx * 0.25;
          const aimY = centroid.y + this.swarmVy * 0.25;
          const adx = aimX - p.x;
          const ady = aimY - p.y;
          const ad = Math.hypot(adx, ady) || 1;
          p.dirX = adx / ad;
          p.dirY = ady / ad;
          p.facing = Math.atan2(p.dirY, p.dirX);
          p.targetX = p.x + p.dirX * 560;
          p.targetY = p.y + p.dirY * 560;
          p.stateTimer = 0.62;
        } else if (pattern === 'stomp') {
          p.targetX = p.x;
          p.targetY = p.y;
          p.stateTimer = 0.85;
          p.scaleX = 0.88;
          p.scaleY = 1.16;
        } else {
          // barrage
          p.targetX = centroid.x;
          p.targetY = centroid.y;
          p.stateTimer = 0.55;
          p.scaleX = 1.12;
          p.scaleY = 0.9;
        }
        this.callbacks.onTelegraph?.();
      }
    } else if (p.state === 'windup') {
      p.stateTimer -= dt;
      p.vx = 0;
      p.vy = 0;
      if (p.stateTimer <= 0) {
        p.state = 'attack';
        if (pattern === 'charge') {
          p.stateTimer = 0.52;
          p.vx = p.dirX * 660 * speedScale;
          p.vy = p.dirY * 660 * speedScale;
          p.scaleX = 1.2;
          p.scaleY = 0.84;
        } else if (pattern === 'stomp') {
          p.stateTimer = 0.25;
          p.scaleX = 1.28;
          p.scaleY = 0.78;
          const stompMaxEat = this.huddling ? 6 : 4;
          const ate = this.tryEatAcornsInRadius(p.x, p.y, 200, stompMaxEat, p);
          if (ate > 0) {
            p.eatenCount += ate;
          }
          this.trauma = Math.min(1, this.trauma + 0.35);
          for (let k = 0; k < 16; k++) {
            const ang = (k / 16) * Math.PI * 2;
            this.spawnParticle(
              p.x + Math.cos(ang) * 40,
              p.y + Math.sin(ang) * 40,
              Math.cos(ang) * 260,
              Math.sin(ang) * 260,
              6,
              0.42,
              '#fb7185',
              'dust'
            );
          }
        } else {
          // barrage: drop 5 telegraphed hazard rings around & ahead of swarm
          p.stateTimer = 0.3;
          const ahead = clampToArena(
            {
              x: centroid.x + this.swarmVx * 0.4,
              y: centroid.y + this.swarmVy * 0.4,
            },
            62
          );
          const spots: Vec2[] = [ahead];
          const baseAng = Math.atan2(this.swarmVy, this.swarmVx);
          for (let k = 0; k < 4; k++) {
            const ang = baseAng + (k * Math.PI) / 2 + 0.4;
            spots.push(
              clampToArena(
                {
                  x: centroid.x + Math.cos(ang) * 135,
                  y: centroid.y + Math.sin(ang) * 135,
                },
                62
              )
            );
          }
          for (let k = 0; k < spots.length; k++) {
            this.hazardZones.push({
              id: this.nextEntityId++,
              x: spots[k].x,
              y: spots[k].y,
              radius: 62,
              timer: 0.95,
              maxTimer: 0.95,
              active: true,
            });
          }
        }
      }
    } else if (p.state === 'attack') {
      p.stateTimer -= dt;
      if (pattern === 'charge') {
        const nextX = p.x + p.vx * dt;
        const nextY = p.y + p.vy * dt;
        let hitObstacle = false;
        for (let o = 0; o < this.obstacles.length; o++) {
          const obs = this.obstacles[o];
          if (Math.hypot(nextX - obs.x, nextY - obs.y) < p.radius + obs.radius) {
            hitObstacle = true;
            break;
          }
        }
        p.x = nextX;
        p.y = nextY;
        p.gaitPhase += 24 * dt;
        const chargeMaxEat = this.huddling ? 6 : 4;
        const ate = this.tryEatAcornsInRadius(p.x, p.y, p.radius + 8, chargeMaxEat, p);
        if (ate > 0) {
          p.eatenCount += ate;
        }
        const res = resolveObstaclePush({ x: p.x, y: p.y }, p.radius, this.obstacles);
        p.x = res.x;
        p.y = res.y;

        if (hitObstacle) {
          p.hasToken = false;
          p.state = 'stunned';
          p.stateTimer = 1.8;
          p.vx = -p.dirX * 140;
          p.vy = -p.dirY * 140;
          p.flashTimer = 0.22;
          this.bossStuns++;
          this.trauma = Math.min(1, this.trauma + 0.32);
          this.spawnFloatingText(p.x, p.y - p.radius - 14, getTranslations(this.locale).floating.bossCrash, '#fde047');
          return;
        }
      }

      if (p.stateTimer <= 0) {
        p.hasToken = false;
        if (pattern === 'charge') {
          if (step === 0) {
            p.bossStep = 1;
            p.state = 'hunt';
            p.stateTimer = 0.25;
          } else {
            p.bossStep = 0;
            p.bossPattern = 'stomp';
            p.state = 'chew';
            p.stateTimer = 0.55;
          }
        } else if (pattern === 'stomp') {
          p.bossStep = 0;
          p.bossPattern = 'barrage';
          p.state = 'chew';
          p.stateTimer = 0.55;
        } else {
          p.bossStep = 0;
          p.bossPattern = 'charge';
          p.state = 'chew';
          p.stateTimer = 0.65;
        }
      }
    }
  }

  private updateTerrainZones(dt: number): void {
    for (let i = 0; i < this.terrainZones.length; i++) {
      const tz = this.terrainZones[i];
      tz.phase += dt;
      if (tz.cooldownTimer > 0) {
        tz.cooldownTimer = Math.max(0, tz.cooldownTimer - dt);
      }

      if (tz.kind === 'wind') {
        if (tz.active) {
          tz.lifeTimer -= dt;
          if (tz.lifeTimer <= 0) {
            tz.active = false;
            tz.lifeTimer = 0;
            tz.cooldownTimer = 8.0;
          }
        } else if (tz.cooldownTimer <= 0) {
          if (Math.random() < 0.42) {
            const spot = pickRandomZoneSpot(tz.radius, this.obstacles);
            tz.x = spot.x;
            tz.y = spot.y;
            tz.active = true;
            tz.lifeTimer = 10.0;
            this.spawnFloatingText(tz.x, tz.y - 24, getTranslations(this.locale).floating.windReappear, '#7dd3fc');
          } else {
            tz.cooldownTimer = 7.0;
          }
        }
        continue;
      }

      if (tz.kind === 'pitfall' && tz.active && tz.cooldownTimer <= 0) {
        // 1. Any non-flying predator touching the open pitfall falls in and CLOSES the trap
        for (let j = this.predators.length - 1; j >= 0; j--) {
          const p = this.predators[j];
          if (p.kind === 'crow' || p.state === 'stunned') continue;
          const dist = Math.hypot(p.x - tz.x, p.y - tz.y);

          if (p.kind === 'boss') {
            if (dist <= tz.radius + 14) {
              tz.cooldownTimer = 15.0;
              p.state = 'stunned';
              p.stateTimer = 2.6;
              p.hasToken = false;
              const nx = dist > 0.001 ? (p.x - tz.x) / dist : 1;
              const ny = dist > 0.001 ? (p.y - tz.y) / dist : 0;
              p.vx = nx * 160;
              p.vy = ny * 160;
              p.flashTimer = 0.25;
              this.bossStuns++;
              this.trauma = Math.min(1, this.trauma + 0.36);
              this.spawnFloatingText(p.x, p.y - p.radius - 16, getTranslations(this.locale).floating.bossPitfall, '#fde047');
              this.spawnRandomStrayAcorn(tz.x, tz.y);
              for (let k = 0; k < 12; k++) {
                const ang = (k / 12) * Math.PI * 2;
                this.spawnParticle(tz.x, tz.y, Math.cos(ang) * 140, Math.sin(ang) * 140, 5, 0.4, '#d6cba8', 'dust');
              }
              break;
            }
            continue;
          }

          // Non-boss ground predators (squirrel, boar, fox, bear) fall straight in and close the trap
          if (dist <= tz.radius + p.radius * 0.25) {
            tz.cooldownTimer = 15.0;
            p.hasToken = false;
            this.predators.splice(j, 1);
            this.trauma = Math.min(1, this.trauma + 0.14);
            this.spawnFloatingText(tz.x, tz.y - 24, getTranslations(this.locale).floating.enemyPitfall, '#6ee7b7');
            for (let k = 0; k < 12; k++) {
              const ang = (k / 12) * Math.PI * 2;
              this.spawnParticle(tz.x, tz.y, Math.cos(ang) * 135, Math.sin(ang) * 135, 5, 0.4, '#d6cba8', 'dust');
            }
            break;
          }
        }

        // 2. While trap remains open, unlimited acorns can fall in WITHOUT closing it
        if (tz.cooldownTimer <= 0 && this.goldenInvulnTimer <= 0) {
          let fallen = 0;
          for (let j = 0; j < this.acorns.length; j++) {
            const a = this.acorns[j];
            if (!a.alive || a.rescued) continue;
            if (Math.hypot(a.x - tz.x, a.y - tz.y) <= tz.radius * 0.85) {
              a.alive = false;
              this.eatenAcorns++;
              fallen++;
            }
          }
          if (fallen > 0) {
            this.trauma = Math.min(1, this.trauma + Math.min(0.25, 0.06 * fallen));
            this.spawnFloatingText(tz.x, tz.y - 26, getTranslations(this.locale).floating.acornPitfall(fallen), '#fb7185');
            for (let k = 0; k < Math.min(14, 4 + fallen * 2); k++) {
              const ang = (k / Math.min(14, 4 + fallen * 2)) * Math.PI * 2;
              this.spawnParticle(
                tz.x,
                tz.y,
                Math.cos(ang) * 120,
                Math.sin(ang) * 120,
                4.5,
                0.38,
                '#a8865e',
                'dust'
              );
            }
            this.callbacks.onChomp?.();
          }
        }
      }
    }
  }

  private updateHazardZones(dt: number): void {
    if (this.hazardZones.length === 0) return;
    let hasInactive = false;
    for (let i = 0; i < this.hazardZones.length; i++) {
      const hz = this.hazardZones[i];
      if (!hz.active) {
        hasInactive = true;
        continue;
      }
      hz.timer -= dt;
      if (hz.timer <= 0) {
        hz.active = false;
        hasInactive = true;
        const maxEat = this.huddling ? 5 : 3;
        this.tryEatAcornsInRadius(hz.x, hz.y, hz.radius, maxEat);
        this.trauma = Math.min(1, this.trauma + 0.16);
        for (let k = 0; k < 10; k++) {
          const ang = (k / 10) * Math.PI * 2;
          const spd = 70 + Math.random() * 140;
          this.spawnParticle(
            hz.x + Math.cos(ang) * 14,
            hz.y + Math.sin(ang) * 14,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd,
            5,
            0.42,
            k % 2 === 0 ? '#f43f5e' : '#fb7185',
            'spark'
          );
        }
      }
    }
    if (hasInactive) {
      this.hazardZones = this.hazardZones.filter((h) => h.active);
    }
  }

  private updateGateAndOutcome(dt: number): void {
    const aliveCount = this.getAliveAcorns().length;

    if (this.gate.active) {
      this.gate.openProgress = Math.min(1, this.gate.openProgress + dt * 1.8);
      this.extractionTimeLeft = Math.max(0, this.extractionTimeLeft - dt);

      if (aliveCount === 0) {
        if (this.rescuedAcorns > 0) {
          this.finishRun('victory', 'burrow');
        } else {
          this.defeatBeatTimer = 0.45;
        }
        return;
      }

      if (this.extractionTimeLeft <= 0) {
        if (aliveCount > 0) {
          this.startDawnVictoryCutscene(aliveCount);
        } else if (this.rescuedAcorns > 0) {
          this.finishRun('victory', 'burrow');
        } else {
          this.defeatBeatTimer = 0.45;
        }
      }
    } else if (aliveCount === 0) {
      this.defeatBeatTimer = 0.45;
    }
  }

  private startDawnVictoryCutscene(aliveCount: number): void {
    this.gate.active = false;
    this.hazardZones = [];
    this.victoryReason = 'dawn';
    this.forestSurvivors = aliveCount;
    this.dawnCelebrationTimer = 1.85;
    this.dawnSunProgress = 0.05;

    const centroid = this.getSwarmCentroid();
    for (let i = 0; i < this.acorns.length; i++) {
      const a = this.acorns[i];
      if (!a.alive || a.rescued) continue;
      a.invulnTimer = 3.0;
      a.scaleX = 0.82;
      a.scaleY = 1.32;
    }

    let retreatLabels = 0;
    for (let i = 0; i < this.predators.length; i++) {
      const p = this.predators[i];
      p.hasToken = false;
      p.state = 'stunned';
      p.stateTimer = 3.0;
      const dx = p.x - centroid.x;
      const dy = p.y - centroid.y;
      const dist = Math.hypot(dx, dy) || 1;
      const fleeSpeed = p.kind === 'boss' ? 420 : 520;
      p.vx = (dx / dist) * fleeSpeed;
      p.vy = (dy / dist) * fleeSpeed;
      if (retreatLabels < 3) {
        const ft = getTranslations(this.locale).floating;
        this.spawnFloatingText(
          p.x,
          p.y - p.radius - 14,
          p.kind === 'boss' ? ft.bossDawnRetreat : ft.enemyDawnRetreat,
          '#fde047'
        );
        retreatLabels++;
      }
    }

    for (let k = 0; k < 28; k++) {
      const ang = (k / 28) * Math.PI * 2;
      const spd = 90 + Math.random() * 220;
      this.spawnParticle(
        centroid.x,
        centroid.y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd - 35,
        5.5,
        0.75,
        k % 2 === 0 ? '#fde047' : '#fef08a',
        'spark'
      );
    }

    this.spawnFloatingText(centroid.x, centroid.y - 54, getTranslations(this.locale).floating.dawnArrived, '#fde047');
    this.callbacks.onDawnVictory?.();
  }

  public finishRun(
    outcome: GameOutcome,
    victoryReason: VictoryReason = outcome === 'victory' ? 'burrow' : 'none'
  ): void {
    this.phase = 'gameover';
    this.outcome = outcome;
    this.victoryReason = outcome === 'victory' ? victoryReason : 'none';
    if (this.victoryReason === 'dawn') {
      this.dawnSunProgress = 1;
    }
    const aliveCount = this.getAliveAcorns().length;
    const { score } = computeScoreAndRank(
      aliveCount,
      this.rescuedAcorns,
      this.elapsedTime,
      outcome,
      this.difficulty,
      this.bossStuns,
      this.victoryReason
    );
    if (score > this.bestScore) {
      this.bestScore = score;
    }
    if (this.difficulty === 'endless' && Math.floor(this.elapsedTime) > this.bestEndlessTime) {
      this.bestEndlessTime = Math.floor(this.elapsedTime);
    }
    if (outcome === 'victory') {
      if (this.victoryReason !== 'dawn') {
        this.callbacks.onVictory?.();
      }
    } else {
      this.callbacks.onDefeat?.();
    }
  }

  private updateParticlesAndTexts(dt: number): void {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.25, dt);
      p.vy *= Math.pow(0.25, dt);
    }

    for (let i = 0; i < MAX_FLOATING_TEXTS; i++) {
      const ft = this.floatingTexts[i];
      if (!ft.active) continue;
      ft.life -= dt;
      if (ft.life <= 0) {
        ft.active = false;
        continue;
      }
      ft.y += ft.vy * dt;
    }
  }

  public getHudSnapshot(): HudSnapshot {
    let aliveAcorns = 0;
    let angel = 0;
    let panic = 0;
    let katana = 0;
    for (let i = 0; i < this.acorns.length; i++) {
      const a = this.acorns[i];
      if (a.alive && !a.rescued) {
        aliveAcorns++;
        if (a.variant === 'angel') angel++;
        else if (a.variant === 'panic') panic++;
        else if (a.variant === 'katana') katana++;
      }
    }
    const { score, rank } = computeScoreAndRank(
      aliveAcorns,
      this.rescuedAcorns,
      this.elapsedTime,
      this.outcome,
      this.difficulty,
      this.bossStuns,
      this.victoryReason
    );
    return {
      phase: this.phase,
      outcome: this.outcome,
      victoryReason: this.victoryReason,
      dawnCelebration: this.dawnCelebrationTimer > 0,
      difficulty: this.difficulty,
      aliveAcorns,
      rescuedAcorns: this.rescuedAcorns,
      forestSurvivors: this.forestSurvivors,
      initialAcorns: INITIAL_ACORN_COUNT,
      eatenAcorns: this.eatenAcorns,
      elapsedTime: this.elapsedTime,
      extractionTimeLeft: this.extractionTimeLeft,
      wave: this.wave,
      bossActive: this.predators.some((p) => p.kind === 'boss'),
      extractionActive: this.gate.active,
      dashReadyRatio: Math.max(0, Math.min(1, 1 - this.dashCooldown / 2.0)),
      shockwaveReadyRatio: Math.max(0, Math.min(1, 1 - this.shockwaveCooldown / 5.5)),
      huddling: this.huddling,
      huddleEnergy: this.huddleEnergy,
      huddleOverheated: this.huddleOverheated,
      predatorCount: this.predators.length,
      score,
      bestScore: this.bestScore,
      bestEndlessTime: this.bestEndlessTime,
      bossStuns: this.bossStuns,
      goldenInvulnLeft: this.goldenInvulnTimer,
      windBoostLeft: this.windBoostTimer,
      inMud: this.inMud,
      rank,
      rareCounts: { angel, panic, katana },
    };
  }
}
