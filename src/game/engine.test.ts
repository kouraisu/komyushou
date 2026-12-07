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
