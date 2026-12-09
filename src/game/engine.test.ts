import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GameSimulation,
  clampToArena,
  computeFormationOffset,
  computeScoreAndRank,
  getEndlessSpawnSettings,
  resolveObstaclePush,
} from './engine';
import { ARENA_HEIGHT, ARENA_WIDTH, EXTRACTION_START_TIME, INITIAL_ACORN_COUNT, InputState } from './types';
import { getTranslations, LOCALE_OPTIONS, TRANSLATIONS } from '../i18n';
import {
  MIN_VISIBLE_WORLD_WIDTH,
  REFERENCE_VIEW_HEIGHT,
  REFERENCE_VIEW_WIDTH,
  computeCameraScale,
  getVisibleWorldSize,
  screenToWorld,
  worldToScreen,
} from './camera';

function neutralInput(overrides: Partial<InputState> = {}): InputState {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    huddle: false,
    dashJustPressed: false,
    shockwaveJustPressed: false,
    pointerActive: false,
    pointerWorldX: 0,
    pointerWorldY: 0,
    ...overrides,
  };
}

test('swarm initializes with 50 acorns in cohesive golden-spiral formation and survives opening seconds without input', () => {
  const sim = new GameSimulation();
  sim.startRun('normal');
  assert.equal(sim.getAliveAcorns().length, INITIAL_ACORN_COUNT);

  for (let i = 0; i < 180; i++) {
    sim.step(1 / 60, neutralInput());
  }
  assert.equal(sim.phase, 'playing');
  assert.equal(sim.getAliveAcorns().length, INITIAL_ACORN_COUNT);
});

test('huddling contracts formation radius consistently across slots', () => {
  const normalOffset = computeFormationOffset(25, 50, false);
  const huddleOffset = computeFormationOffset(25, 50, true);
  const normalDist = Math.hypot(normalOffset.x, normalOffset.y);
  const huddleDist = Math.hypot(huddleOffset.x, huddleOffset.y);
  assert.ok(huddleDist < normalDist * 0.7);
});

test('swarm moves cleanly together when directional input is held', () => {
  const sim = new GameSimulation();
  sim.startRun('normal');
  const startCentroid = sim.getSwarmCentroid();

  for (let i = 0; i < 30; i++) {
    sim.step(1 / 60, neutralInput({ right: true }));
  }

  const endCentroid = sim.getSwarmCentroid();
  assert.ok(endCentroid.x > startCentroid.x + 120);
  assert.ok(Math.abs(endCentroid.y - startCentroid.y) < 15);
});

test('dash boosts speed, grants brief invulnerability, and respects cooldown', () => {
  const sim = new GameSimulation();
  sim.startRun('normal');
  sim.step(1 / 60, neutralInput({ right: true, dashJustPressed: true }));
  assert.ok(sim.dashTimer > 0);
  assert.ok(sim.dashCooldown > 1.5);
  assert.ok(sim.acorns[0].invulnTimer > 0);
});

test('shockwave stuns nearby predators and resets their attack token', () => {
  const sim = new GameSimulation();
  sim.startRun('normal');
  const centroid = sim.getSwarmCentroid();
  const squirrel = sim.spawnPredator('squirrel', centroid.x + 90, centroid.y);
  squirrel.hasToken = true;
  squirrel.state = 'windup';

  sim.step(1 / 60, neutralInput({ shockwaveJustPressed: true }));
  assert.equal(squirrel.state, 'stunned');
  assert.equal(squirrel.hasToken, false);
  assert.ok(squirrel.vx > 100);
});

test('predators eat vulnerable acorns and decrement remaining count', () => {
  const sim = new GameSimulation();
  sim.startRun('normal');
  const centroid = sim.getSwarmCentroid();
  const boar = sim.spawnPredator('boar', centroid.x - 10, centroid.y);
  boar.state = 'attack';
  boar.stateTimer = 0.5;
  boar.dirX = 1;
  boar.dirY = 0;
  boar.vx = 600;
  boar.vy = 0;

  sim.step(1 / 60, neutralInput());
  assert.ok(sim.eatenAcorns > 0);
  assert.ok(sim.getAliveAcorns().length < INITIAL_ACORN_COUNT);
});

test('all acorns eaten transitions to defeat gameover after beat timer', () => {
  const sim = new GameSimulation();
  sim.startRun('normal');
  for (const a of sim.acorns) {
    a.alive = false;
  }
  sim.step(0.05, neutralInput());
  assert.ok(sim.defeatBeatTimer > 0);

  for (let i = 0; i < 15; i++) {
    sim.step(0.05, neutralInput());
  }
  assert.equal(sim.phase, 'gameover');
  assert.equal(sim.outcome, 'defeat');
});

test('sanctuary gate opens at extraction time and rescues acorns to trigger victory', () => {
  const sim = new GameSimulation();
  sim.startRun('normal');
  sim.elapsedTime = EXTRACTION_START_TIME - 0.02;
  sim.step(0.03, neutralInput());
  assert.equal(sim.gate.active, true);

  // Move all acorns into the sanctuary gate
  for (const a of sim.acorns) {
    a.x = sim.gate.x;
    a.y = sim.gate.y;
  }
  sim.guideX = sim.gate.x;
  sim.guideY = sim.gate.y;
  sim.step(0.02, neutralInput());

  assert.equal(sim.rescuedAcorns, INITIAL_ACORN_COUNT);
  assert.equal(sim.phase, 'gameover');
  assert.equal(sim.outcome, 'victory');
  assert.equal(sim.victoryReason, 'burrow');
});

test('obstacle push and arena clamp keep actors inside bounds', () => {
  const clamped = clampToArena({ x: -100, y: ARENA_HEIGHT + 500 }, 15);
  assert.ok(clamped.x > 0 && clamped.y < ARENA_HEIGHT);

  const obstacles = [{ id: 1, x: ARENA_WIDTH / 2, y: ARENA_HEIGHT / 2, radius: 50, kind: 'rock' as const, angle: 0 }];
  const pushed = resolveObstaclePush({ x: ARENA_WIDTH / 2 + 10, y: ARENA_HEIGHT / 2 }, 12, obstacles);
  assert.equal(pushed.hit, true);
  assert.ok(Math.hypot(pushed.x - obstacles[0].x, pushed.y - obstacles[0].y) >= 61.9);
});

test('score and rank reward saving more acorns and victory', () => {
  const sRank = computeScoreAndRank(0, 42, 72, 'victory', 'normal');
  const defeatScore = computeScoreAndRank(0, 0, 20, 'defeat', 'normal');
  assert.equal(sRank.rank, 'S');
  assert.ok(sRank.score > defeatScore.score);
});

test('swarm includes rare angel, panic, and katana variants with distinct abilities', () => {
  const sim = new GameSimulation();
  sim.startRun('normal');
  const snap = sim.getHudSnapshot();
  assert.equal(snap.rareCounts.angel, 2);
  assert.equal(snap.rareCounts.panic, 3);
  assert.equal(snap.rareCounts.katana, 2);

  // Panic gets extended dash i-frames
  const panicAcorn = sim.acorns.find((a) => a.variant === 'panic')!;
  const normalAcorn = sim.acorns.find((a) => a.variant === 'normal')!;
  sim.triggerDash();
  assert.ok(panicAcorn.invulnTimer > normalAcorn.invulnTimer);

  // Katana shield absorbs first bite and stuns attacking predator
  const katanaAcorn = sim.acorns.find((a) => a.variant === 'katana')!;
  katanaAcorn.invulnTimer = 0;
  for (const a of sim.acorns) {
    if (a !== katanaAcorn) a.invulnTimer = 5;
  }
  const squirrel = sim.spawnPredator('squirrel', katanaAcorn.x, katanaAcorn.y);
  squirrel.state = 'attack';
  squirrel.stateTimer = 0.2;
  sim.step(1 / 60, neutralInput());

  assert.equal(katanaAcorn.alive, true);
  assert.equal(katanaAcorn.shield, 0);
  assert.equal(squirrel.state, 'stunned');
});

test('tight huddle slows movement, blocks dash, drains stamina to overheat, and suffers bonus AoE predation', () => {
  const sim = new GameSimulation();
  sim.startRun('normal');

  // Blocks dash while huddling
  sim.step(1 / 60, neutralInput({ huddle: true, dashJustPressed: true }));
  assert.equal(sim.huddling, true);
  assert.equal(sim.dashTimer, 0);

  // Continuous huddle drains energy and triggers overheat
  for (let i = 0; i < 180; i++) {
    sim.step(0.02, neutralInput({ huddle: true }));
  }
  assert.equal(sim.huddleOverheated, true);
  assert.equal(sim.huddling, false);

  // AoE boar deals bonus eat count (+2) when swarm is huddling
  const simHuddle = new GameSimulation();
  simHuddle.startRun('normal');
  simHuddle.step(1 / 60, neutralInput({ huddle: true }));
  const c = simHuddle.getSwarmCentroid();
  for (const a of simHuddle.acorns) {
    a.x = c.x;
    a.y = c.y;
    a.variant = 'normal';
    a.shield = 0;
  }
  const boar = simHuddle.spawnPredator('boar', c.x, c.y);
  boar.state = 'attack';
  boar.stateTimer = 0.4;
  boar.vx = 0;
  boar.vy = 0;
  simHuddle.step(1 / 60, neutralInput({ huddle: true }));
  assert.equal(simHuddle.eatenAcorns, 6);
});

test('predictive fox intercepts escape path, surges near corners, and contact-eats', () => {
  const sim = new GameSimulation();
  sim.startRun('normal');

  // Move swarm right to build rightward velocity
  for (let i = 0; i < 20; i++) {
    sim.step(1 / 60, neutralInput({ right: true }));
  }
  const c = sim.getSwarmCentroid();
  const fox = sim.spawnPredator('fox', c.x, c.y - 220);
  sim.step(1 / 60, neutralInput({ right: true }));
  // Fox should steer ahead (positive x velocity) toward predicted path
  assert.ok(fox.vx > 20);

  // Corner camping triggers speed boost (>290 px/s)
  sim.guideX = 120;
  sim.guideY = 120;
  for (const a of sim.acorns) {
    a.x = 120;
    a.y = 120;
    a.variant = 'normal';
    a.shield = 0;
  }
  const cornerFox = sim.spawnPredator('fox', 520, 520);
  sim.step(1 / 60, neutralInput());
  assert.ok(Math.hypot(cornerFox.vx, cornerFox.vy) > 330);

  // Contact during hunt eats an acorn
  const contactFox = sim.spawnPredator('fox', 120, 120);
  sim.step(1 / 60, neutralInput());
  assert.ok(contactFox.eatenCount >= 1);
  assert.equal(contactFox.state, 'chew');
});

test('boss spawns at 40s, cycles charge/stomp/barrage patterns, and barrage hazard zones detonate', () => {
  const sim = new GameSimulation();
  sim.startRun('normal');
  sim.elapsedTime = 39.98;
  sim.step(0.03, neutralInput());

  assert.equal(sim.bossSpawned, true);
  const boss = sim.predators.find((p) => p.kind === 'boss');
  assert.ok(boss);
  assert.equal(sim.getHudSnapshot().bossActive, true);

  // Force boss barrage execution to spawn HazardZones
  const c = sim.getSwarmCentroid();
  boss.bossPattern = 'barrage';
  boss.state = 'windup';
  boss.stateTimer = 0.01;
  sim.step(0.02, neutralInput());

  assert.ok(sim.hazardZones.length === 5);

  // Place a vulnerable acorn inside the first hazard zone and let it detonate
  const hz = sim.hazardZones[0];
  const victim = sim.acorns.find((a) => a.variant === 'normal' && a.alive)!;
  victim.x = hz.x;
  victim.y = hz.y;
  victim.invulnTimer = 0;
  const eatenBefore = sim.eatenAcorns;

  for (let i = 0; i < 65; i++) {
    sim.step(0.02, neutralInput());
  }
  assert.ok(sim.eatenAcorns > eatenBefore);
});

test('virtual analog stick and canvas hold steer swarm in pressed direction', () => {
  const sim = new GameSimulation();
  sim.startRun('normal');
  const startGuideX = sim.guideX;
  const start = sim.getSwarmCentroid();

  // Tiny deadzone jitter should not move guide
  sim.step(1 / 60, neutralInput({ stickX: 0.04, stickY: -0.04 }));
  assert.equal(sim.guideX, startGuideX);

  // Diagonal stick down-right moves swarm cleanly
  for (let i = 0; i < 30; i++) {
    sim.step(1 / 60, neutralInput({ stickX: 0.8, stickY: 0.6 }));
  }
  const mid = sim.getSwarmCentroid();
  assert.ok(mid.x > start.x + 80);
  assert.ok(mid.y > start.y + 60);

  // Holding pointer/touch left of swarm steers swarm left
  for (let i = 0; i < 30; i++) {
    sim.step(
      1 / 60,
      neutralInput({
        pointerActive: true,
        pointerWorldX: sim.guideX - 240,
        pointerWorldY: sim.guideY,
      })
    );
  }
  const end = sim.getSwarmCentroid();
  assert.ok(end.x < mid.x - 80);
});

test('single random wind zone boosts speed and expires, while enlarged mud bog slows guide and predators', () => {
  const windSim = new GameSimulation();
  windSim.startRun('normal');
  const windZones = windSim.terrainZones.filter((z) => z.kind === 'wind');
  assert.equal(windZones.length, 1);
  const windZone = windZones[0];
  assert.equal(windZone.active, true);
  windZone.x = ARENA_WIDTH / 2;
  windZone.y = ARENA_HEIGHT / 2;
  windSim.guideX = windZone.x;
  windSim.guideY = windZone.y;
  windSim.step(1 / 60, neutralInput({ right: true }));
  assert.ok(windSim.windBoostTimer > 2.4);

  const windMoveStart = windSim.guideX;
  for (let i = 0; i < 15; i++) {
    windSim.step(1 / 60, neutralInput({ right: true }));
  }
  const windDelta = windSim.guideX - windMoveStart;

  // Let remaining wind lifeTimer expire -> wind zone disappears
  windZone.lifeTimer = 0.02;
  windSim.step(0.05, neutralInput());
  assert.equal(windZone.active, false);

  const mudSim = new GameSimulation();
  mudSim.startRun('normal');
  const mudZone = mudSim.terrainZones.find((z) => z.kind === 'mud')!;
  assert.ok(mudZone.radius >= 135);
  mudSim.guideX = mudZone.x;
  mudSim.guideY = mudZone.y;
  const mudSquirrel = mudSim.spawnPredator('squirrel', mudZone.x, mudZone.y);
  mudSim.step(1 / 60, neutralInput({ right: true }));
  assert.equal(mudSim.inMud, true);
  assert.ok(Math.hypot(mudSquirrel.vx, mudSquirrel.vy) < 190);

  const mudMoveStart = mudSim.guideX;
  for (let i = 0; i < 15; i++) {
    mudSim.step(1 / 60, neutralInput({ right: true }));
  }
  const mudDelta = mudSim.guideX - mudMoveStart;
  assert.ok(windDelta > mudDelta * 1.8);
});

test('golden nut grants full-herd invulnerability against predator attacks', () => {
  const sim = new GameSimulation();
  sim.startRun('normal');
  const c = sim.getSwarmCentroid();
  sim.goldenNuts.push({ id: 999, x: c.x, y: c.y, bobPhase: 0, active: true });
  sim.step(1 / 60, neutralInput());

  assert.ok(sim.goldenInvulnTimer > 4.0);
  const boar = sim.spawnPredator('boar', c.x, c.y);
  boar.state = 'attack';
  boar.stateTimer = 0.4;
  sim.step(1 / 60, neutralInput());

  assert.equal(sim.eatenAcorns, 0);
  assert.equal(sim.getAliveAcorns().length, INITIAL_ACORN_COUNT);
});

test('single pitfall catches both boss and careless acorns, and rock crashes stun boss', () => {
  const sim = new GameSimulation();
  sim.startRun('normal');
  const pitfalls = sim.terrainZones.filter((z) => z.kind === 'pitfall');
  assert.equal(pitfalls.length, 1);

  const rock = sim.obstacles[0];
  const boss = sim.spawnPredator('boss', rock.x - rock.radius - 45, rock.y);
  boss.bossPattern = 'charge';
  boss.state = 'attack';
  boss.stateTimer = 0.5;
  boss.dirX = 1;
  boss.dirY = 0;
  boss.vx = 660;
  boss.vy = 0;

  for (let i = 0; i < 10; i++) {
    sim.step(1 / 60, neutralInput());
    if ((boss.state as string) === 'stunned') break;
  }
  assert.equal(boss.state as string, 'stunned');
  assert.equal(sim.bossStuns, 1);

  const pit = pitfalls[0];

  // 1. Unlimited acorns fall in WITHOUT closing the trap (cooldownTimer remains 0)
  for (let i = 0; i < 10; i++) {
    sim.acorns[i].x = pit.x;
    sim.acorns[i].y = pit.y;
  }
  sim.step(1 / 60, neutralInput());
  assert.equal(sim.getAliveAcorns().length, INITIAL_ACORN_COUNT - 10);
  assert.equal(pit.cooldownTimer, 0);

  // Additional acorns continue falling in immediately
  for (let i = 10; i < 15; i++) {
    sim.acorns[i].x = pit.x;
    sim.acorns[i].y = pit.y;
  }
  sim.step(1 / 60, neutralInput());
  assert.equal(sim.getAliveAcorns().length, INITIAL_ACORN_COUNT - 15);
  assert.equal(pit.cooldownTimer, 0);

  // 2. Non-boss ground predator falling in eliminates it AND closes the trap (cooldown > 14)
  const huntingFox = sim.spawnPredator('fox', pit.x, pit.y);
  const flyingCrow = sim.spawnPredator('crow', pit.x, pit.y);
  sim.step(1 / 60, neutralInput());
  assert.equal(sim.predators.includes(huntingFox), false);
  assert.equal(sim.predators.includes(flyingCrow), true);
  assert.ok(pit.cooldownTimer > 14);

  // While closed, acorns crossing the closed trap do NOT fall in
  sim.acorns[15].x = pit.x;
  sim.acorns[15].y = pit.y;
  sim.step(1 / 60, neutralInput());
  assert.equal(sim.getAliveAcorns().length, INITIAL_ACORN_COUNT - 15);

  // 3. When reopened, Boss falling in stuns Boss, spawns stray, and closes the trap
  pit.cooldownTimer = 0;
  const straysBefore = sim.strays.length;
  boss.state = 'hunt';
  boss.stateTimer = 2.0;
  boss.x = pit.x;
  boss.y = pit.y;
  sim.step(1 / 60, neutralInput());

  assert.equal(boss.state as string, 'stunned');
  assert.equal(sim.bossStuns, 2);
  assert.ok(pit.cooldownTimer > 14);
  assert.ok(sim.strays.length > straysBefore);
});

test('endless mode disables sanctuary gate, scales waves indefinitely, and records bestEndlessTime', () => {
  const sim = new GameSimulation();
  sim.startRun('endless');
  sim.elapsedTime = EXTRACTION_START_TIME + 5;
  sim.step(0.05, neutralInput());

  assert.equal(sim.gate.active, false);
  assert.ok(sim.wave >= 4);
  assert.equal(sim.bossSpawned, true);

  for (const a of sim.acorns) {
    a.alive = false;
  }
  sim.step(0.05, neutralInput());
  for (let i = 0; i < 15; i++) {
    sim.step(0.05, neutralInput());
  }
  assert.equal(sim.phase, 'gameover');
  assert.equal(sim.outcome, 'defeat');
  assert.ok(sim.bestEndlessTime >= 65);
});

test('surviving extraction timer outside burrow triggers special dawn victory cutscene and dawn outcome', () => {
  const sim = new GameSimulation();
  sim.startRun('normal');
  sim.elapsedTime = EXTRACTION_START_TIME - 0.02;
  sim.step(0.03, neutralInput());
  assert.equal(sim.gate.active, true);

  // Move acorns away from the gate and spawn a predator to verify retreat during cutscene
  const squirrel = sim.spawnPredator('squirrel', sim.guideX + 80, sim.guideY);
  sim.extractionTimeLeft = 0.01;
  sim.step(0.02, neutralInput());

  assert.equal(sim.phase, 'playing');
  assert.ok(sim.dawnCelebrationTimer > 1.5);
  assert.equal(sim.victoryReason, 'dawn');
  assert.equal(sim.gate.active, false);
  assert.equal(squirrel.state, 'stunned');
  assert.ok(Math.hypot(squirrel.vx, squirrel.vy) > 400);

  // Step through the 1.85s sunrise cutscene
  for (let i = 0; i < 45; i++) {
    sim.step(0.05, neutralInput());
  }

  assert.equal(sim.phase, 'gameover');
  assert.equal(sim.outcome, 'victory');
  assert.equal(sim.victoryReason, 'dawn');
  assert.equal(sim.forestSurvivors, INITIAL_ACORN_COUNT);
  assert.equal(sim.rescuedAcorns, INITIAL_ACORN_COUNT);
  assert.equal(sim.dawnSunProgress, 1);

  const dawnScore = computeScoreAndRank(0, INITIAL_ACORN_COUNT, 90, 'victory', 'normal', 0, 'dawn').score;
  const burrowScore = computeScoreAndRank(0, INITIAL_ACORN_COUNT, 90, 'victory', 'normal', 0, 'burrow').score;
  assert.ok(dawnScore > burrowScore);
});

test('endless mode increases predator spawn frequency and max count over time', () => {
  const early = getEndlessSpawnSettings(10);
  const mid = getEndlessSpawnSettings(50);
  const late = getEndlessSpawnSettings(100);

  assert.ok(mid.spawnInterval < early.spawnInterval);
  assert.ok(late.spawnInterval < mid.spawnInterval);
  assert.ok(mid.maxNonBoss > early.maxNonBoss);
  assert.ok(late.maxNonBoss > mid.maxNonBoss);
  assert.equal(early.burstCount, 1);
  assert.equal(late.burstCount, 2);

  // Verify live simulation spawns predators faster at 100s than at 10s
  const simEarly = new GameSimulation();
  simEarly.startRun('endless');
  for (const a of simEarly.acorns) a.invulnTimer = 999;
  simEarly.elapsedTime = 10;
  const earlyInitialCount = simEarly.predators.length;
  for (let i = 0; i < 60 * 6; i++) {
    simEarly.step(1 / 60, neutralInput());
  }
  const earlySpawned = simEarly.predators.length - earlyInitialCount;

  const simLate = new GameSimulation();
  simLate.startRun('endless');
  for (const a of simLate.acorns) a.invulnTimer = 999;
  simLate.elapsedTime = 100;
  simLate.bossSpawned = true;
  const lateInitialCount = simLate.predators.length;
  for (let i = 0; i < 60 * 6; i++) {
    simLate.step(1 / 60, neutralInput());
  }
  const lateSpawned = simLate.predators.length - lateInitialCount;

  assert.ok(lateSpawned > earlySpawned * 2);
});

test('all 12 locales are registered and GameSimulation emits localized floating text', () => {
  assert.equal(LOCALE_OPTIONS.length, 12);
  const expectedCodes = ['ja', 'en', 'de', 'iu', 'ru', 'sl', 'ain', 'lv', 'ka', 'fr', 'zh', 'ko'];
  for (const code of expectedCodes) {
    assert.ok(LOCALE_OPTIONS.some((opt) => opt.code === code), `missing option ${code}`);
    const dict = TRANSLATIONS[code as keyof typeof TRANSLATIONS];
    assert.ok(dict.title.mainTitle.length > 0);
    assert.ok(dict.canvas.pitfall.length > 0);
    assert.ok(dict.floating.acornPitfall(3).length > 0);
    assert.ok(dict.hud.formatSeconds(12).length > 0);
  }

  const sim = new GameSimulation();
  sim.locale = 'en';
  sim.startRun('normal');
  const c = sim.getSwarmCentroid();
  const squirrel = sim.spawnPredator('squirrel', c.x + 80, c.y);
  sim.step(1 / 60, neutralInput({ shockwaveJustPressed: true }));

  assert.equal(squirrel.state, 'stunned');
  assert.ok(
    sim.floatingTexts.some((ft) => ft.text === getTranslations('en').floating.stunned)
  );
});

test('camera scaling keeps visible world size consistent across desktop and mobile screens and preserves pointer mapping', () => {
  const hd = getVisibleWorldSize(1280, 720);
  const fhd = getVisibleWorldSize(1920, 1080);
  const qhd = getVisibleWorldSize(2560, 1440);
  const phoneLandscape = getVisibleWorldSize(844, 390);
  const phonePortrait = getVisibleWorldSize(390, 844);

  assert.ok(Math.abs(hd.width - REFERENCE_VIEW_WIDTH) < 1e-6);
  assert.ok(Math.abs(hd.height - REFERENCE_VIEW_HEIGHT) < 1e-6);
  assert.ok(Math.abs(fhd.width - REFERENCE_VIEW_WIDTH) < 1e-6);
  assert.ok(Math.abs(qhd.width - REFERENCE_VIEW_WIDTH) < 1e-6);
  assert.ok(Math.abs(phoneLandscape.width * phoneLandscape.height - REFERENCE_VIEW_WIDTH * REFERENCE_VIEW_HEIGHT) < 5);
  assert.ok(phonePortrait.width >= MIN_VISIBLE_WORLD_WIDTH - 1e-6);
  assert.ok(computeCameraScale(390, 844) < computeCameraScale(1920, 1080));

  const camX = 1100;
  const camY = 750;
  const worldPt = screenToWorld(90, 140, camX, camY, 390, 844);
  const backToScreen = worldToScreen(worldPt.x, worldPt.y, camX, camY, 390, 844);
  assert.ok(Math.abs(backToScreen.x - 90) < 1e-6);
  assert.ok(Math.abs(backToScreen.y - 140) < 1e-6);
});
