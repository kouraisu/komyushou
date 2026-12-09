import { getTranslations } from '../i18n';
import { getVisibleWorldSize, worldToScreen } from './camera';
import { GameSimulation } from './engine';
import {
  ARENA_HEIGHT,
  ARENA_MARGIN,
  ARENA_WIDTH,
  Acorn,
  AcornVariant,
  GoldenNut,
  Obstacle,
  Predator,
  TerrainZone,
} from './types';

const CANVAS_FONT_STACK =
  '"M PLUS Rounded 1c", "Noto Sans JP", "Noto Sans SC", "Noto Sans KR", "Noto Sans Georgian", "Noto Sans Canadian Aboriginal", "Noto Sans", sans-serif';

interface FloorDetail {
  x: number;
  y: number;
  r: number;
  kind: 'moss' | 'leaf' | 'pebble';
  rot: number;
  hue: string;
}

const FLOOR_DETAILS: FloorDetail[] = (() => {
  const list: FloorDetail[] = [];
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 140; i++) {
    const kindRoll = rand();
    const kind: FloorDetail['kind'] =
      kindRoll < 0.45 ? 'moss' : kindRoll < 0.8 ? 'leaf' : 'pebble';
    list.push({
      x: ARENA_MARGIN + rand() * (ARENA_WIDTH - ARENA_MARGIN * 2),
      y: ARENA_MARGIN + rand() * (ARENA_HEIGHT - ARENA_MARGIN * 2),
      r: kind === 'moss' ? 28 + rand() * 44 : 5 + rand() * 7,
      kind,
      rot: rand() * Math.PI * 2,
      hue:
        kind === 'moss'
          ? rand() > 0.5
            ? 'rgba(56, 94, 48, 0.36)'
            : 'rgba(38, 68, 34, 0.32)'
          : kind === 'leaf'
          ? rand() > 0.5
            ? 'rgba(180, 114, 44, 0.45)'
            : 'rgba(148, 92, 38, 0.4)'
          : 'rgba(105, 108, 98, 0.38)',
    });
  }
  return list;
})();

let cachedArenaCanvas: HTMLCanvasElement | null = null;

function getStaticArenaCanvas(): HTMLCanvasElement {
  if (cachedArenaCanvas) return cachedArenaCanvas;
  const off = document.createElement('canvas');
  off.width = ARENA_WIDTH;
  off.height = ARENA_HEIGHT;
  const octx = off.getContext('2d');
  if (!octx) return off;

  // Arena forest floor
  octx.fillStyle = '#2d472b';
  octx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  // Sun-dappled warm clearing center glow
  const gladeGrad = octx.createRadialGradient(
    ARENA_WIDTH / 2,
    ARENA_HEIGHT / 2,
    120,
    ARENA_WIDTH / 2,
    ARENA_HEIGHT / 2,
    980
  );
  gladeGrad.addColorStop(0, 'rgba(154, 184, 88, 0.22)');
  gladeGrad.addColorStop(0.6, 'rgba(84, 118, 56, 0.08)');
  gladeGrad.addColorStop(1, 'rgba(18, 30, 18, 0.36)');
  octx.fillStyle = gladeGrad;
  octx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  // Subtle floor details (moss patches, fallen autumn leaves, pebbles)
  for (let i = 0; i < FLOOR_DETAILS.length; i++) {
    const d = FLOOR_DETAILS[i];
    octx.save();
    octx.translate(d.x, d.y);
    octx.rotate(d.rot);
    octx.fillStyle = d.hue;
    if (d.kind === 'moss') {
      octx.beginPath();
      octx.ellipse(0, 0, d.r, d.r * 0.7, 0, 0, Math.PI * 2);
      octx.fill();
    } else if (d.kind === 'leaf') {
      octx.beginPath();
      octx.ellipse(0, 0, d.r, d.r * 0.46, 0, 0, Math.PI * 2);
      octx.fill();
    } else {
      octx.beginPath();
      octx.arc(0, 0, d.r * 0.6, 0, Math.PI * 2);
      octx.fill();
    }
    octx.restore();
  }

  // Forest perimeter border trees & mossy hedge
  drawArenaBorder(octx);

  cachedArenaCanvas = off;
  return off;
}

export function renderSimulation(
  ctx: CanvasRenderingContext2D,
  sim: GameSimulation,
  viewportW: number,
  viewportH: number,
  nowSec: number
): void {
  ctx.save();

  // Outer forest frame background
  ctx.fillStyle = '#1b2b1b';
  ctx.fillRect(0, 0, viewportW, viewportH);

  // Camera shake from trauma^2
  const shakeMag = sim.trauma * sim.trauma * 14;
  const shakeX = shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
  const shakeY = shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * shakeMag : 0;

  const { width: worldViewW, height: worldViewH, scale } = getVisibleWorldSize(viewportW, viewportH);
  const camCenterX = sim.cameraX + shakeX;
  const camCenterY = sim.cameraY + shakeY;
  const camLeft = camCenterX - worldViewW / 2;
  const camTop = camCenterY - worldViewH / 2;

  ctx.translate(viewportW / 2, viewportH / 2);
  ctx.scale(scale, scale);
  ctx.translate(-camCenterX, -camCenterY);

  // Draw only the visible slice of the cached static forest floor
  const sx = Math.max(0, Math.floor(camLeft));
  const sy = Math.max(0, Math.floor(camTop));
  const maxRight = Math.min(ARENA_WIDTH, Math.ceil(camLeft + worldViewW + 4));
  const maxBottom = Math.min(ARENA_HEIGHT, Math.ceil(camTop + worldViewH + 4));
  const sw = maxRight - sx;
  const sh = maxBottom - sy;
  if (sw > 0 && sh > 0) {
    ctx.drawImage(getStaticArenaCanvas(), sx, sy, sw, sh, sx, sy, sw, sh);
  }

  const canvasText = getTranslations(sim.locale).canvas;

  // Forest terrain gimmicks (wind zones, mud bogs, hunter pitfalls)
  for (let i = 0; i < sim.terrainZones.length; i++) {
    const tz = sim.terrainZones[i];
    if (!tz.active) continue;
    drawTerrainZone(ctx, tz, nowSec, canvasText);
  }

  // Sanctuary Gate (when active)
  if (sim.gate.active) {
    drawSanctuaryGate(ctx, sim.gate.x, sim.gate.y, sim.gate.radius, sim.gate.openProgress, nowSec, canvasText.sanctuaryGate);
  }

  // Swarm Guide Ring on ground
  if (sim.phase === 'playing' || sim.phase === 'paused') {
    drawGuideRing(ctx, sim, nowSec);
  }

  // Shockwave expanding ring
  if (sim.shockwaveRingTimer > 0) {
    const progress = 1 - sim.shockwaveRingTimer / 0.38;
    const ringR = 25 + progress * 195;
    ctx.save();
    ctx.strokeStyle = `rgba(253, 224, 71, ${(1 - progress) * 0.85})`;
    ctx.lineWidth = 6 * (1 - progress) + 2;
    ctx.beginPath();
    ctx.arc(sim.shockwaveRingX, sim.shockwaveRingY, ringR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Predator telegraphs & barrage hazard zones on ground (drawn under actors for high readability)
  for (let i = 0; i < sim.hazardZones.length; i++) {
    const hz = sim.hazardZones[i];
    if (!hz.active) continue;
    const progress = Math.max(0, Math.min(1, 1 - hz.timer / hz.maxTimer));
    ctx.save();
    ctx.fillStyle = `rgba(225, 29, 72, ${0.18 + progress * 0.24})`;
    ctx.beginPath();
    ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(251, 113, 133, 0.25)';
    ctx.beginPath();
    ctx.arc(hz.x, hz.y, hz.radius * progress, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (let i = 0; i < sim.predators.length; i++) {
    drawPredatorTelegraph(ctx, sim.predators[i], nowSec);
  }

  // Stray collectible acorns
  for (let i = 0; i < sim.strays.length; i++) {
    const s = sim.strays[i];
    if (!s.active) continue;
    drawStrayAcorn(ctx, s.x, s.y, s.bobPhase, s.variant);
  }

  // Golden Nut invulnerability pickups
  for (let i = 0; i < sim.goldenNuts.length; i++) {
    const gn = sim.goldenNuts[i];
    if (!gn.active) continue;
    drawGoldenNut(ctx, gn, nowSec, canvasText.goldenNut);
  }

  // Obstacles (rocks & fallen logs)
  for (let i = 0; i < sim.obstacles.length; i++) {
    drawObstacle(ctx, sim.obstacles[i]);
  }

  // Alive Acorns (sorted gently by Y for depth)
  const goldenInvuln = sim.goldenInvulnTimer > 0;
  const dawnActive = sim.dawnSunProgress > 0;
  const dawnHopAmp = sim.dawnCelebrationTimer > 0 ? 8.5 : dawnActive ? 4 : 0;
  const aliveAcorns = sim.getAliveAcorns().sort((a, b) => a.y - b.y);
  for (let i = 0; i < aliveAcorns.length; i++) {
    drawAcorn(ctx, aliveAcorns[i], sim.dashTimer > 0, goldenInvuln || dawnActive, dawnHopAmp, nowSec);
  }

  // Ground predators (non-flying)
  for (let i = 0; i < sim.predators.length; i++) {
    const p = sim.predators[i];
    if (p.kind !== 'crow') {
      drawPredator(ctx, p, nowSec, canvasText.chewing);
    }
  }

  // Flying crows drawn above acorns/obstacles
  for (let i = 0; i < sim.predators.length; i++) {
    const p = sim.predators[i];
    if (p.kind === 'crow') {
      drawPredator(ctx, p, nowSec, canvasText.chewing);
    }
  }

  // Pooled particles
  for (let i = 0; i < sim.particles.length; i++) {
    const pt = sim.particles[i];
    if (!pt.active) continue;
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Floating texts
  ctx.save();
  ctx.font = `800 16px ${CANVAS_FONT_STACK}`;
  ctx.textAlign = 'center';
  for (let i = 0; i < sim.floatingTexts.length; i++) {
    const ft = sim.floatingTexts[i];
    if (!ft.active) continue;
    const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#1c1610';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.restore();

  ctx.restore();

  // Dawn sunrise sunbeams & warm morning glow for special time-out survival victory
  if (sim.dawnSunProgress > 0) {
    drawDawnVictoryAtmosphere(ctx, viewportW, viewportH, sim.dawnSunProgress, nowSec);
  }

  // Off-screen Sanctuary Gate directional indicator in screen space
  if (sim.phase === 'playing' && sim.gate.active) {
    const { x: screenX, y: screenY } = worldToScreen(
      sim.gate.x,
      sim.gate.y,
      camCenterX,
      camCenterY,
      viewportW,
      viewportH
    );
    if (screenX < 40 || screenX > viewportW - 40 || screenY < 40 || screenY > viewportH - 40) {
      drawOffscreenGateIndicator(ctx, viewportW, viewportH, screenX, screenY, nowSec, canvasText.toGateArrow);
    }
  }
}

function drawDawnVictoryAtmosphere(
  ctx: CanvasRenderingContext2D,
  viewportW: number,
  viewportH: number,
  progress: number,
  nowSec: number
): void {
  const ease = Math.min(1, progress * (2 - progress));
  ctx.save();

  // Warm morning sky bloom from upper-left canopy
  const sunX = viewportW * 0.16;
  const sunY = viewportH * 0.08;
  const bloom = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, Math.max(viewportW, viewportH) * 0.95);
  bloom.addColorStop(0, `rgba(254, 249, 195, ${0.42 * ease})`);
  bloom.addColorStop(0.35, `rgba(253, 224, 71, ${0.22 * ease})`);
  bloom.addColorStop(0.75, `rgba(251, 146, 60, ${0.1 * ease})`);
  bloom.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, viewportW, viewportH);

  // Diagonal shimmering forest sunbeams
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const pulse = 0.72 + 0.28 * Math.sin(nowSec * 1.8 + i * 1.3);
    const startX = viewportW * (0.04 + i * 0.19);
    const beamTopW = 36 + i * 8;
    const beamBotW = 140 + i * 24;
    const shiftX = viewportH * 0.42;
    const grad = ctx.createLinearGradient(startX, 0, startX + shiftX, viewportH);
    grad.addColorStop(0, `rgba(254, 240, 138, ${0.18 * ease * pulse})`);
    grad.addColorStop(0.65, `rgba(253, 224, 71, ${0.07 * ease * pulse})`);
    grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(startX, 0);
    ctx.lineTo(startX + beamTopW, 0);
    ctx.lineTo(startX + shiftX + beamBotW, viewportH);
    ctx.lineTo(startX + shiftX, viewportH);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawArenaBorder(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.fillStyle = '#182819';
  // Top, Bottom, Left, Right dark woodland rim
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_MARGIN);
  ctx.fillRect(0, ARENA_HEIGHT - ARENA_MARGIN, ARENA_WIDTH, ARENA_MARGIN);
  ctx.fillRect(0, 0, ARENA_MARGIN, ARENA_HEIGHT);
  ctx.fillRect(ARENA_WIDTH - ARENA_MARGIN, 0, ARENA_MARGIN, ARENA_HEIGHT);

  ctx.strokeStyle = '#4c6d3f';
  ctx.lineWidth = 5;
  ctx.strokeRect(
    ARENA_MARGIN,
    ARENA_MARGIN,
    ARENA_WIDTH - ARENA_MARGIN * 2,
    ARENA_HEIGHT - ARENA_MARGIN * 2
  );

  // Scalloped tree canopy silhouettes along the rim
  ctx.fillStyle = '#203620';
  const step = 110;
  for (let x = ARENA_MARGIN; x <= ARENA_WIDTH - ARENA_MARGIN; x += step) {
    ctx.beginPath();
    ctx.arc(x, ARENA_MARGIN - 24, 48, 0, Math.PI * 2);
    ctx.arc(x + 30, ARENA_HEIGHT - ARENA_MARGIN + 24, 52, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let y = ARENA_MARGIN; y <= ARENA_HEIGHT - ARENA_MARGIN; y += step) {
    ctx.beginPath();
    ctx.arc(ARENA_MARGIN - 24, y, 48, 0, Math.PI * 2);
    ctx.arc(ARENA_WIDTH - ARENA_MARGIN + 24, y + 30, 52, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGuideRing(ctx: CanvasRenderingContext2D, sim: GameSimulation, nowSec: number): void {
  const aliveCount = sim.getAliveAcorns().length;
  const approxR = sim.huddling
    ? Math.max(30, 17 * Math.sqrt(Math.max(1, aliveCount)))
    : Math.max(44, 26 * Math.sqrt(Math.max(1, aliveCount)));

  ctx.save();
  ctx.translate(sim.guideX, sim.guideY);

  if (sim.goldenInvulnTimer > 0) {
    const aura = ctx.createRadialGradient(0, 0, approxR * 0.25, 0, 0, approxR * 1.18);
    aura.addColorStop(0, 'rgba(253, 224, 71, 0.22)');
    aura.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, approxR * 1.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (sim.inMud) {
    ctx.fillStyle = 'rgba(92, 58, 28, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, approxR * 0.92, 0, Math.PI * 2);
    ctx.fill();
  }

  if (sim.windBoostTimer > 0) {
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([14, 10]);
    ctx.lineDashOffset = nowSec * 65;
    ctx.beginPath();
    ctx.arc(0, 0, approxR + 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.strokeStyle =
    sim.goldenInvulnTimer > 0
      ? 'rgba(253, 224, 71, 0.85)'
      : sim.huddling
      ? 'rgba(251, 191, 36, 0.68)'
      : 'rgba(244, 238, 214, 0.36)';
  ctx.lineWidth = sim.goldenInvulnTimer > 0 || sim.huddling ? 3 : 2;
  ctx.setLineDash(sim.huddling ? [8, 6] : [10, 10]);
  ctx.lineDashOffset = -nowSec * 28;
  ctx.beginPath();
  ctx.arc(0, 0, approxR, 0, Math.PI * 2);
  ctx.stroke();

  // Center beacon pip
  ctx.setLineDash([]);
  ctx.fillStyle =
    sim.goldenInvulnTimer > 0
      ? 'rgba(253, 224, 71, 0.95)'
      : sim.huddling
      ? 'rgba(251, 191, 36, 0.85)'
      : 'rgba(254, 243, 199, 0.65)';
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTerrainZone(
  ctx: CanvasRenderingContext2D,
  zone: TerrainZone,
  nowSec: number,
  labels: { windZone: string; mudBog: string; pitfall: string; closed: string }
): void {
  ctx.save();
  ctx.translate(zone.x, zone.y);

  if (zone.kind === 'wind') {
    const fade = zone.lifeTimer > 0 && zone.lifeTimer < 2.2 ? Math.max(0.25, zone.lifeTimer / 2.2) : 1;
    ctx.globalAlpha = fade;
    const grad = ctx.createRadialGradient(0, 0, zone.radius * 0.1, 0, 0, zone.radius);
    grad.addColorStop(0, 'rgba(110, 231, 183, 0.24)');
    grad.addColorStop(0.7, 'rgba(56, 189, 248, 0.16)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, zone.radius, 0, Math.PI * 2);
    ctx.fill();

    // Swirling wind streamlines
    const spin = nowSec * 2.6 + zone.phase;
    for (let i = 0; i < 3; i++) {
      const a0 = spin + (i * Math.PI * 2) / 3;
      const r = zone.radius * (0.42 + i * 0.18);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(125, 211, 252, 0.68)' : 'rgba(167, 243, 208, 0.62)';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r, a0, a0 + 1.25);
      ctx.stroke();
    }

    // Remaining active time arc around outer wind boundary
    const lifeRatio = Math.max(0, Math.min(1, zone.lifeTimer / 10));
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.48)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, zone.radius - 3, -Math.PI / 2, -Math.PI / 2 + lifeRatio * Math.PI * 2);
    ctx.stroke();

    ctx.font = `800 12px ${CANVAS_FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(12, 28, 32, 0.78)';
    ctx.strokeText(labels.windZone, 0, zone.radius - 10);
    ctx.fillStyle = 'rgba(186, 230, 253, 0.88)';
    ctx.fillText(labels.windZone, 0, zone.radius - 10);
  } else if (zone.kind === 'mud') {
    // Organic bog puddle silhouette
    ctx.fillStyle = 'rgba(68, 43, 22, 0.74)';
    ctx.strokeStyle = 'rgba(40, 24, 12, 0.78)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, zone.radius, zone.radius * 0.86, zone.phase, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(46, 28, 14, 0.62)';
    ctx.beginPath();
    ctx.ellipse(-zone.radius * 0.18, zone.radius * 0.08, zone.radius * 0.58, zone.radius * 0.44, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Subtle mud sheen & bubbles
    const bubble = (Math.sin(nowSec * 3.2 + zone.phase) + 1) * 0.5;
    ctx.fillStyle = 'rgba(161, 118, 76, 0.32)';
    ctx.beginPath();
    ctx.arc(zone.radius * 0.24, -zone.radius * 0.22, 4 + bubble * 3.5, 0, Math.PI * 2);
    ctx.arc(-zone.radius * 0.3, zone.radius * 0.18, 3 + (1 - bubble) * 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = `800 12px ${CANVAS_FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(20, 12, 6, 0.82)';
    ctx.strokeText(labels.mudBog, 0, 4);
    ctx.fillStyle = 'rgba(214, 180, 140, 0.86)';
    ctx.fillText(labels.mudBog, 0, 4);
  } else {
    // Pitfall trap (open for unlimited acorns & predators; closes for 15s only when an enemy falls in)
    const isOpen = zone.cooldownTimer <= 0;
    ctx.fillStyle = isOpen ? 'rgba(16, 9, 5, 0.9)' : 'rgba(26, 18, 12, 0.42)';
    ctx.beginPath();
    ctx.arc(0, 0, zone.radius, 0, Math.PI * 2);
    ctx.fill();

    if (isOpen) {
      // Inner depth rim shadow
      ctx.strokeStyle = 'rgba(72, 44, 22, 0.8)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 3, 0, Math.PI * 2);
      ctx.stroke();

      // Criss-cross twig disguise + amber hazard rim
      ctx.strokeStyle = 'rgba(146, 94, 46, 0.72)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-zone.radius * 0.75, -zone.radius * 0.3);
      ctx.lineTo(zone.radius * 0.75, zone.radius * 0.3);
      ctx.moveTo(-zone.radius * 0.55, zone.radius * 0.55);
      ctx.lineTo(zone.radius * 0.6, -zone.radius * 0.55);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(251, 191, 36, 0.82)';
      ctx.lineWidth = 2.8;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = `800 11px ${CANVAS_FONT_STACK}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#140c07';
      ctx.strokeText(labels.pitfall, 0, zone.radius + 14);
      ctx.fillStyle = '#fde68a';
      ctx.fillText(labels.pitfall, 0, zone.radius + 14);
    } else {
      const readyProgress = Math.max(0, Math.min(1, 1 - zone.cooldownTimer / 15));
      ctx.strokeStyle = 'rgba(168, 162, 158, 0.52)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius, -Math.PI / 2, -Math.PI / 2 + readyProgress * Math.PI * 2);
      ctx.stroke();

      ctx.font = `800 11px ${CANVAS_FONT_STACK}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#140c07';
      ctx.strokeText(labels.closed, 0, 4);
      ctx.fillStyle = 'rgba(214, 203, 168, 0.85)';
      ctx.fillText(labels.closed, 0, 4);
    }
  }

  ctx.restore();
}

function drawGoldenNut(ctx: CanvasRenderingContext2D, gn: GoldenNut, nowSec: number, label: string): void {
  const bob = Math.sin(gn.bobPhase) * 4.5;
  ctx.save();
  ctx.translate(gn.x, gn.y + bob);

  const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 32);
  halo.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
  halo.addColorStop(0.55, 'rgba(250, 204, 21, 0.34)');
  halo.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.fill();

  // Rotating sun-rays
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.9)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const a = nowSec * 2.2 + (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 16, Math.sin(a) * 16);
    ctx.lineTo(Math.cos(a) * 23, Math.sin(a) * 23);
    ctx.stroke();
  }

  // Golden nut body
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, 2, 11.5, 12.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Gloss highlight
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.ellipse(-4, 0, 3, 5.5, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Cap & stem
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.ellipse(0, -7, 12.5, 5.8, 0, Math.PI, Math.PI * 2);
  ctx.quadraticCurveTo(12.5, -3.5, 0, -3.5);
  ctx.quadraticCurveTo(-12.5, -3.5, -12.5, -7);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(2, -16);
  ctx.stroke();

  ctx.font = `900 12px ${CANVAS_FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#451a03';
  ctx.strokeText(label, 0, -24);
  ctx.fillStyle = '#fef08a';
  ctx.fillText(label, 0, -24);
  ctx.restore();
}

function drawSanctuaryGate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  openProgress: number,
  nowSec: number,
  label: string
): void {
  ctx.save();
  ctx.translate(x, y);
  const pulse = 1 + Math.sin(nowSec * 5) * 0.05;
  const r = radius * (0.4 + 0.6 * openProgress) * pulse;

  const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.45);
  glow.addColorStop(0, 'rgba(52, 211, 153, 0.55)');
  glow.addColorStop(0.65, 'rgba(16, 185, 129, 0.25)');
  glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
  ctx.fill();

  // Ancient hollow oak ring
  ctx.fillStyle = '#4a3525';
  ctx.strokeStyle = '#1c1610';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Safe emerald sanctuary interior
  ctx.fillStyle = '#064e3b';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#6ee7b7';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  ctx.lineDashOffset = -nowSec * 36;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.font = `900 18px ${CANVAS_FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#052e16';
  ctx.strokeText(label, 0, -r - 12);
  ctx.fillStyle = '#6ee7b7';
  ctx.fillText(label, 0, -r - 12);
  ctx.restore();
}

function drawOffscreenGateIndicator(
  ctx: CanvasRenderingContext2D,
  viewportW: number,
  viewportH: number,
  screenX: number,
  screenY: number,
  nowSec: number,
  label: string
): void {
  const cx = viewportW / 2;
  const cy = viewportH / 2;
  const angle = Math.atan2(screenY - cy, screenX - cx);
  const pad = 74;
  const maxX = viewportW / 2 - pad;
  const maxY = viewportH / 2 - pad;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const scale = Math.min(
    cos !== 0 ? Math.abs(maxX / cos) : Infinity,
    sin !== 0 ? Math.abs(maxY / sin) : Infinity
  );
  const ix = cx + cos * scale;
  const iy = cy + sin * scale;

  ctx.save();
  ctx.translate(ix, iy);
  const bounce = Math.sin(nowSec * 7) * 4;
  ctx.rotate(angle);
  ctx.translate(bounce, 0);

  ctx.fillStyle = '#10b981';
  ctx.strokeStyle = '#052e16';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -13);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-10, 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.rotate(-angle);
  ctx.font = `800 13px ${CANVAS_FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#052e16';
  ctx.strokeText(label, 0, -20);
  ctx.fillStyle = '#a7f3d0';
  ctx.fillText(label, 0, -20);
  ctx.restore();
}

function drawObstacle(ctx: CanvasRenderingContext2D, obs: Obstacle): void {
  ctx.save();
  ctx.translate(obs.x, obs.y);
  ctx.rotate(obs.angle);

  // Drop shadow
  ctx.fillStyle = 'rgba(12, 18, 12, 0.38)';
  ctx.beginPath();
  ctx.ellipse(6, 10, obs.radius * 1.02, obs.radius * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();

  if (obs.kind === 'rock') {
    ctx.fillStyle = '#5c665a';
    ctx.strokeStyle = '#272c26';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, obs.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Moss cap on boulder
    ctx.fillStyle = '#4e733b';
    ctx.beginPath();
    ctx.ellipse(-obs.radius * 0.18, -obs.radius * 0.25, obs.radius * 0.55, obs.radius * 0.35, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Highlight rim
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.arc(-obs.radius * 0.26, -obs.radius * 0.32, obs.radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Fallen moss log
    ctx.fillStyle = '#5c4028';
    ctx.strokeStyle = '#26180d';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-obs.radius * 1.05, -obs.radius * 0.72, obs.radius * 2.1, obs.radius * 1.44, 24);
    ctx.fill();
    ctx.stroke();

    // Bark ridges
    ctx.strokeStyle = '#3f2917';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-obs.radius * 0.65, -obs.radius * 0.2);
    ctx.lineTo(obs.radius * 0.55, -obs.radius * 0.2);
    ctx.moveTo(-obs.radius * 0.45, obs.radius * 0.22);
    ctx.lineTo(obs.radius * 0.7, obs.radius * 0.22);
    ctx.stroke();

    // Moss stripe
    ctx.fillStyle = '#517a3b';
    ctx.beginPath();
    ctx.ellipse(-10, -obs.radius * 0.34, obs.radius * 0.52, obs.radius * 0.2, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawStrayAcorn(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bobPhase: number,
  variant: AcornVariant
): void {
  const bob = Math.sin(bobPhase) * 4;
  ctx.save();
  ctx.translate(x, y + bob);

  // Beacon glow
  ctx.fillStyle =
    variant === 'angel'
      ? 'rgba(250, 204, 21, 0.34)'
      : variant === 'panic'
      ? 'rgba(244, 114, 182, 0.34)'
      : variant === 'katana'
      ? 'rgba(239, 68, 68, 0.32)'
      : 'rgba(253, 224, 71, 0.26)';
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = variant === 'normal' ? '#fef08a' : '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 17 + Math.sin(bobPhase * 1.5) * 2, 0, Math.PI * 2);
  ctx.stroke();

  const sprite = getAcornSprite(variant, false, true);
  ctx.drawImage(sprite, -28, -28);
  ctx.restore();
}

const cachedAcornSprites = new Map<string, HTMLCanvasElement>();

function getAcornSprite(
  variant: AcornVariant,
  excited: boolean,
  shielded: boolean
): HTMLCanvasElement {
  const key = `${variant}-${excited ? 1 : 0}-${shielded ? 1 : 0}`;
  const hit = cachedAcornSprites.get(key);
  if (hit) return hit;

  const sprite = document.createElement('canvas');
  sprite.width = 56;
  sprite.height = 56;
  const sctx = sprite.getContext('2d');
  if (sctx) {
    sctx.translate(28, 28);
    drawAcornBody(sctx, variant, excited, shielded);
  }
  cachedAcornSprites.set(key, sprite);
  return sprite;
}

function drawAcorn(
  ctx: CanvasRenderingContext2D,
  acorn: Acorn,
  isDashing: boolean,
  goldenInvuln: boolean,
  dawnHopAmp: number,
  nowSec: number
): void {
  const gaitHop = Math.abs(Math.sin(acorn.gaitPhase)) * 3.5;
  const dawnHop =
    dawnHopAmp > 0 ? Math.abs(Math.sin(nowSec * 10 + acorn.seed * Math.PI * 2)) * dawnHopAmp : 0;
  const hop = Math.max(gaitHop, dawnHop);
  ctx.save();
  ctx.translate(acorn.x, acorn.y);

  // Katana crimson splash puddle on the ground
  if (acorn.variant === 'katana') {
    ctx.fillStyle = 'rgba(153, 27, 27, 0.72)';
    ctx.beginPath();
    ctx.ellipse(0, 7, 15, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Ground shadow
    ctx.fillStyle = 'rgba(14, 20, 14, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 7, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.translate(0, -hop);
  if (goldenInvuln) {
    ctx.fillStyle = 'rgba(253, 224, 71, 0.34)';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
  }
  if (acorn.scaleX !== 1 || acorn.scaleY !== 1) {
    ctx.scale(acorn.scaleX, acorn.scaleY);
  }

  const sprite = getAcornSprite(
    acorn.variant,
    isDashing || goldenInvuln || acorn.invulnTimer > 0,
    acorn.shield > 0
  );
  ctx.drawImage(sprite, -28, -28);
  ctx.restore();
}

function drawAcornBody(
  ctx: CanvasRenderingContext2D,
  variant: AcornVariant,
  excited: boolean,
  shielded: boolean
): void {
  ctx.save();

  // Angel golden rays & feathered wings (drawn behind the body, preserving acorn silhouette)
  if (variant === 'angel') {
    if (shielded) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + 0.3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * 15, Math.sin(ang) * 14);
        ctx.lineTo(Math.cos(ang) * 21, Math.sin(ang) * 19);
        ctx.stroke();
      }
    }

    // Left & Right feathered white wings
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#291708';
    ctx.lineWidth = 1.8;
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.scale(dir, 1);
      ctx.beginPath();
      ctx.moveTo(8, -1);
      ctx.quadraticCurveTo(17, -9, 23, -5);
      ctx.quadraticCurveTo(21, 1, 18, 2);
      ctx.quadraticCurveTo(20, 5, 16, 6);
      ctx.quadraticCurveTo(13, 8, 8, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Nut body (same exact silhouette; pink tint for panic variant)
  ctx.fillStyle = variant === 'panic' ? '#f472b6' : '#d97706';
  ctx.strokeStyle = '#291708';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, 2, 9.5, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Bottom tip
  ctx.fillStyle = variant === 'panic' ? '#db2777' : '#b45309';
  ctx.beginPath();
  ctx.arc(0, 10.5, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Acorn cap (hat)
  ctx.fillStyle = variant === 'panic' ? '#8b6f5c' : '#78350f';
  ctx.strokeStyle = '#291708';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, -5.5, 10.5, 5.2, 0, Math.PI, Math.PI * 2);
  ctx.quadraticCurveTo(10.5, -2.5, 0, -2.5);
  ctx.quadraticCurveTo(-10.5, -2.5, -10.5, -5.5);
  ctx.fill();
  ctx.stroke();

  // Stem
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(1.5, -14);
  ctx.stroke();

  // Face expressions
  if (variant === 'panic') {
    // Worried eyebrows
    ctx.strokeStyle = '#1c1008';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-6, -0.5);
    ctx.lineTo(-2.5, -1.6);
    ctx.moveTo(6, -0.5);
    ctx.lineTo(2.5, -1.6);
    ctx.stroke();

    // Swirly dizzy eyes directly on pink face
    for (const ex of [-3.8, 3.8]) {
      ctx.strokeStyle = '#1c1008';
      ctx.lineWidth = 1.15;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      const turns = 24;
      for (let s = 0; s <= turns; s++) {
        const t = (s / turns) * Math.PI * 4;
        const r = (s / turns) * 2.6;
        const px = ex + Math.cos(t) * r;
        const py = 2.3 + Math.sin(t) * r;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Open wavy red panicked mouth
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#1c1008';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 7.2, 3.4, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Classic cute eyes
    ctx.fillStyle = '#1c1008';
    const eyeY = 2.2;
    const eyeR = excited ? 2.0 : 1.5;
    ctx.beginPath();
    ctx.arc(-3.2, eyeY, eyeR, 0, Math.PI * 2);
    ctx.arc(3.2, eyeY, eyeR, 0, Math.PI * 2);
    ctx.fill();

    if (excited) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-3.6, eyeY - 0.6, 0.7, 0, Math.PI * 2);
      ctx.arc(2.8, eyeY - 0.6, 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Angel golden halo floating above the cap
  if (variant === 'angel') {
    ctx.strokeStyle = shielded ? '#facc15' : 'rgba(250, 204, 21, 0.45)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0.5, -16, 8.5, 2.6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Katana sword sticking out of the nut body
  if (variant === 'katana') {
    ctx.save();
    ctx.translate(4, 1);
    ctx.rotate(-0.68);
    // Blood droplet line on entry
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-1, 1);
    ctx.lineTo(-1, 5.5);
    ctx.stroke();
    // Silver blade stub
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#1c1008';
    ctx.lineWidth = 1.6;
    ctx.fillRect(0, -1.8, 6, 3.6);
    ctx.strokeRect(0, -1.8, 6, 3.6);
    // Tsuba guard
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(6, 0, 1.8, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Hilt with diamond wrap
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(7.6, -2.1, 8, 4.2);
    ctx.strokeRect(7.6, -2.1, 8, 4.2);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(9.5, -0.8, 1.6, 1.6);
    ctx.fillRect(12.5, -0.8, 1.6, 1.6);
    ctx.restore();
  }

  ctx.restore();
}

function drawPredatorTelegraph(ctx: CanvasRenderingContext2D, p: Predator, nowSec: number): void {
  if (p.state !== 'windup') return;

  ctx.save();
  if (p.kind === 'boar') {
    const endX = p.x + p.dirX * 480;
    const endY = p.y + p.dirY * 480;
    ctx.strokeStyle = 'rgba(225, 29, 72, 0.34)';
    ctx.lineWidth = p.radius * 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(254, 205, 211, 0.85)';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.lineDashOffset = -nowSec * 90;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(endX, endY);
    ctx.stroke();
  } else if (p.kind === 'crow') {
    const progress = Math.max(0, Math.min(1, 1 - p.stateTimer / 0.78));
    ctx.fillStyle = 'rgba(225, 29, 72, 0.22)';
    ctx.beginPath();
    ctx.arc(p.targetX, p.targetY, 44, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.targetX, p.targetY, 44 * (1 - progress * 0.65), 0, Math.PI * 2);
    ctx.stroke();
  } else if (p.kind === 'bear') {
    ctx.fillStyle = 'rgba(225, 29, 72, 0.26)';
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.targetX, p.targetY, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (p.kind === 'squirrel') {
    ctx.strokeStyle = 'rgba(251, 113, 133, 0.75)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + p.dirX * 105, p.y + p.dirY * 105);
    ctx.stroke();
  } else if (p.kind === 'fox') {
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -nowSec * 70;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.targetX, p.targetY);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(251, 146, 60, 0.22)';
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.targetX, p.targetY, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (p.kind === 'boss') {
    const pattern = p.bossPattern ?? 'charge';
    if (pattern === 'charge') {
      const endX = p.x + p.dirX * 560;
      const endY = p.y + p.dirY * 560;
      ctx.strokeStyle = 'rgba(225, 29, 72, 0.36)';
      ctx.lineWidth = p.radius * 1.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(254, 205, 211, 0.9)';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([16, 10]);
      ctx.lineDashOffset = -nowSec * 110;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(endX, endY);
      ctx.stroke();
    } else if (pattern === 'stomp') {
      const progress = Math.max(0, Math.min(1, 1 - p.stateTimer / 0.85));
      ctx.fillStyle = 'rgba(225, 29, 72, 0.24)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 200, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 200, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(251, 113, 133, 0.26)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 200 * progress, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([10, 6]);
      ctx.lineDashOffset = nowSec * 60;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 22, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPredator(ctx: CanvasRenderingContext2D, p: Predator, nowSec: number, chewingLabel: string): void {
  ctx.save();
  ctx.translate(p.x, p.y);

  // Ground shadow
  const shadowOffsetY = p.kind === 'crow' && p.state !== 'attack' ? 28 : 10;
  ctx.fillStyle = 'rgba(10, 16, 10, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, shadowOffsetY, p.radius * 0.95, p.radius * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  const bounce = p.state === 'chew' ? Math.sin(p.gaitPhase) * 3 : Math.abs(Math.sin(p.gaitPhase)) * 3;
  ctx.translate(0, -bounce);
  ctx.scale(p.scaleX, p.scaleY);

  const flipX = Math.cos(p.facing) < 0 ? -1 : 1;
  ctx.save();
  ctx.scale(flipX, 1);

  const isFlashing = p.flashTimer > 0;

  if (p.kind === 'squirrel') {
    // Bushy curled tail
    ctx.fillStyle = isFlashing ? '#fef08a' : '#c2410c';
    ctx.strokeStyle = '#291206';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(-14, -8, 12, 16, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Body
    ctx.fillStyle = isFlashing ? '#fef08a' : '#ea580c';
    ctx.beginPath();
    ctx.ellipse(2, 2, 15, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ears
    ctx.beginPath();
    ctx.moveTo(4, -10);
    ctx.lineTo(8, -18);
    ctx.lineTo(12, -9);
    ctx.fill();
    ctx.stroke();

    // Cheek puff when chewing
    if (p.state === 'chew') {
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(10, 4, 6 + Math.sin(nowSec * 22) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eye
    ctx.fillStyle = '#1c1008';
    ctx.beginPath();
    ctx.arc(10, -2, 2.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'boar') {
    // Bristly dark brown body
    ctx.fillStyle = isFlashing ? '#fef08a' : '#573b2c';
    ctx.strokeStyle = '#1f120b';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 27, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ridge mane
    ctx.fillStyle = '#332016';
    ctx.beginPath();
    ctx.ellipse(-4, -14, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Snout
    ctx.fillStyle = '#9a6b54';
    ctx.beginPath();
    ctx.ellipse(24, 3, 7, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tusks
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(19, 8);
    ctx.lineTo(29, -2);
    ctx.lineTo(23, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Angry eye
    ctx.fillStyle = p.state === 'windup' || p.state === 'attack' ? '#f43f5e' : '#1c1008';
    ctx.beginPath();
    ctx.arc(13, -5, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'crow') {
    const flap = Math.sin(p.gaitPhase) * 9;
    // Left & right wings
    ctx.fillStyle = isFlashing ? '#fef08a' : '#1e293b';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.quadraticCurveTo(-18, -18 + flap, -26, -4 + flap);
    ctx.quadraticCurveTo(-14, 6, -4, 4);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(2, 0, 14, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sharp yellow beak
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(14, -2);
    ctx.lineTo(25, 2);
    ctx.lineTo(14, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Eye
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(9, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'fox') {
    // Sleek bushy orange tail with white tip
    ctx.fillStyle = isFlashing ? '#fef08a' : '#ea580c';
    ctx.strokeStyle = '#291206';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(-18, -3, 14, 8, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.ellipse(-26, -7, 6, 4.5, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Agile fox body
    ctx.fillStyle = isFlashing ? '#fef08a' : '#f97316';
    ctx.beginPath();
    ctx.ellipse(0, 1, 18, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pointed dark-tipped ears
    ctx.fillStyle = isFlashing ? '#fef08a' : '#f97316';
    ctx.beginPath();
    ctx.moveTo(2, -10);
    ctx.lineTo(7, -23);
    ctx.lineTo(13, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#291206';
    ctx.beginPath();
    ctx.moveTo(5.5, -17);
    ctx.lineTo(7, -23);
    ctx.lineTo(9.5, -17);
    ctx.closePath();
    ctx.fill();

    // Pointed muzzle
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.moveTo(12, -4);
    ctx.lineTo(25, 2);
    ctx.lineTo(12, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Nose & keen eyes
    ctx.fillStyle = '#1c1008';
    ctx.beginPath();
    ctx.arc(24, 2, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = p.state === 'windup' || p.state === 'attack' ? '#f43f5e' : '#fef08a';
    ctx.beginPath();
    ctx.arc(11, -3, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'boss') {
    // 森のヌシ (Forest King Boss)
    // Golden antler crown
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, -38);
    ctx.lineTo(-22, -56);
    ctx.lineTo(-30, -52);
    ctx.moveTo(-20, -49);
    ctx.lineTo(-14, -58);
    ctx.moveTo(12, -38);
    ctx.lineTo(22, -56);
    ctx.lineTo(30, -52);
    ctx.moveTo(20, -49);
    ctx.lineTo(14, -58);
    ctx.stroke();

    // Broad ears
    ctx.fillStyle = isFlashing ? '#fef08a' : '#3b2314';
    ctx.strokeStyle = '#140b05';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-22, -34, 12, 0, Math.PI * 2);
    ctx.arc(22, -34, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Massive dark furred body
    ctx.fillStyle = isFlashing ? '#fef08a' : '#2e1a10';
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crimson scar band
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, -22);
    ctx.lineTo(6, -8);
    ctx.stroke();

    // Muzzle & fangs
    ctx.fillStyle = '#7c5338';
    ctx.strokeStyle = '#140b05';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(20, 6, 17, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(18, 14);
    ctx.lineTo(22, 6);
    ctx.lineTo(25, 14);
    ctx.closePath();
    ctx.fill();

    // Glowing crimson eyes
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(15, -10, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#140b05';
    ctx.beginPath();
    ctx.arc(31, 4, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Bear
    ctx.fillStyle = isFlashing ? '#fef08a' : '#6b442a';
    ctx.strokeStyle = '#24140a';
    ctx.lineWidth = 3.5;

    // Ears
    ctx.beginPath();
    ctx.arc(-14, -25, 9, 0, Math.PI * 2);
    ctx.arc(14, -25, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Big body
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Muzzle
    ctx.fillStyle = '#b0825b';
    ctx.beginPath();
    ctx.ellipse(16, 4, 13, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Nose & eyes
    ctx.fillStyle = '#1a0e07';
    ctx.beginPath();
    ctx.arc(23, 2, 4, 0, Math.PI * 2);
    ctx.arc(11, -8, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Status icon above predator (Windup "!", Chewing label, Stunned "★")
  if (p.state === 'windup') {
    ctx.font = `900 18px ${CANVAS_FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#4c0519';
    ctx.strokeText('!', 0, -p.radius - 12);
    ctx.fillStyle = '#fda4af';
    ctx.fillText('!', 0, -p.radius - 12);
  } else if (p.state === 'stunned') {
    const spin = nowSec * 6;
    ctx.fillStyle = '#fde047';
    for (let s = 0; s < 3; s++) {
      const ang = spin + (s * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * 16, -p.radius - 12 + Math.sin(ang) * 5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p.state === 'chew') {
    ctx.font = `800 13px ${CANVAS_FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1c1610';
    ctx.strokeText(chewingLabel, 0, -p.radius - 10);
    ctx.fillStyle = '#fed7aa';
    ctx.fillText(chewingLabel, 0, -p.radius - 10);
  }

  ctx.restore();
}
