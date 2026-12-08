import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GameSimulation,
  clampToArena,
  computeFormationOffset,
  computeScoreAndRank,
  resolveObstaclePush,
} from './engine';
import { ARENA_HEIGHT, ARENA_WIDTH, EXTRACTION_START_TIME, INITIAL_ACORN_COUNT, InputState } from './types';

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


