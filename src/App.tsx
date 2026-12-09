import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { StatusModal } from './components/StatusModal';
import { TitleOverlay } from './components/TitleOverlay';
import { soundEngine } from './game/audio';
import { screenToWorld } from './game/camera';
import { GameSimulation } from './game/engine';
import { renderSimulation } from './game/renderer';
import { DifficultyMode, EXTRACTION_START_TIME, HudSnapshot, InputState } from './game/types';
import { getTranslations, loadSavedLocale, LocaleCode, saveLocale } from './i18n';

const BEST_SCORE_STORAGE_KEY = 'donguri_panic_best_score';
const BEST_ENDLESS_STORAGE_KEY = 'donguri_panic_best_endless_time';

function loadBestScore(): number {
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_STORAGE_KEY);
    return raw ? Math.max(0, parseInt(raw, 10) || 0) : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score: number): void {
  try {
    window.localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(score));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

function loadBestEndlessTime(): number {
  try {
    const raw = window.localStorage.getItem(BEST_ENDLESS_STORAGE_KEY);
    return raw ? Math.max(0, parseInt(raw, 10) || 0) : 0;
  } catch {
    return 0;
  }
}

function saveBestEndlessTime(seconds: number): void {
  try {
    window.localStorage.setItem(BEST_ENDLESS_STORAGE_KEY, String(seconds));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dashBarRef = useRef<HTMLDivElement | null>(null);
  const shockBarRef = useRef<HTMLDivElement | null>(null);
  const huddleBarRef = useRef<HTMLDivElement | null>(null);
  const timerTextRef = useRef<HTMLSpanElement | null>(null);

  const simRef = useRef<GameSimulation | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const inputRef = useRef<InputState>({
    up: false,
    down: false,
    left: false,
    right: false,
    stickX: 0,
    stickY: 0,
    huddle: false,
    dashJustPressed: false,
    shockwaveJustPressed: false,
    pointerActive: false,
    pointerWorldX: 0,
    pointerWorldY: 0,
  });
  const pointerClientRef = useRef<{
    active: boolean;
    pointerId: number | null;
    clientX: number;
    clientY: number;
  }>({
    active: false,
    pointerId: null,
    clientX: 0,
    clientY: 0,
  });
  const touchHuddleRef = useRef(false);

  const [muted, setMuted] = useState(false);
  const [locale, setLocale] = useState<LocaleCode>(() => loadSavedLocale());
  const localeRef = useRef<LocaleCode>(locale);
  const [difficulty, setDifficulty] = useState<DifficultyMode>('normal');
  const [isMobileControls, setIsMobileControls] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const hasTouch = navigator.maxTouchPoints > 0;
    return window.innerWidth < 768 || (coarse && hasTouch);
  });

  if (!simRef.current) {
    simRef.current = new GameSimulation(
      {
        onDash: () => soundEngine.playDash(),
        onShockwave: () => soundEngine.playShockwave(),
        onChomp: () => soundEngine.playChomp(),
        onTelegraph: () => soundEngine.playTelegraph(),
        onRescue: () => soundEngine.playRescue(),
        onGateOpen: () => soundEngine.playGateOpen(),
        onVictory: () => soundEngine.playVictory(),
        onDawnVictory: () => soundEngine.playDawnVictory(),
        onDefeat: () => soundEngine.playDefeat(),
      },
      loadBestScore(),
      loadBestEndlessTime()
    );
    simRef.current.locale = localeRef.current;
  }

  const [hud, setHud] = useState<HudSnapshot>(() => simRef.current!.getHudSnapshot());

  const syncBodyState = useCallback((phase: HudSnapshot['phase']) => {
    document.body.dataset.state = phase;
  }, []);

  const clearInputs = useCallback(() => {
    keysRef.current.clear();
    inputRef.current.up = false;
    inputRef.current.down = false;
    inputRef.current.left = false;
    inputRef.current.right = false;
    inputRef.current.stickX = 0;
    inputRef.current.stickY = 0;
    inputRef.current.huddle = false;
    inputRef.current.dashJustPressed = false;
    inputRef.current.shockwaveJustPressed = false;
    inputRef.current.pointerActive = false;
    pointerClientRef.current.active = false;
    pointerClientRef.current.pointerId = null;
    touchHuddleRef.current = false;
  }, []);

  const syncHudSnapshot = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    const snap = sim.getHudSnapshot();
    syncBodyState(snap.phase);
    if (snap.bestScore > loadBestScore()) {
      saveBestScore(snap.bestScore);
    }
    if (snap.bestEndlessTime > loadBestEndlessTime()) {
      saveBestEndlessTime(snap.bestEndlessTime);
    }
    setHud(snap);
  }, [syncBodyState]);

  const startOrRestart = useCallback(
    (mode?: DifficultyMode) => {
      const sim = simRef.current;
      if (!sim) return;
      clearInputs();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      sim.startRun(mode ?? difficulty);
      syncHudSnapshot();
      canvasRef.current?.focus();
    },
    [clearInputs, difficulty, syncHudSnapshot]
  );

  const togglePause = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    if (sim.phase === 'playing') {
      sim.phase = 'paused';
      clearInputs();
      syncHudSnapshot();
    } else if (sim.phase === 'paused') {
      sim.phase = 'playing';
      clearInputs();
      syncHudSnapshot();
      canvasRef.current?.focus();
    }
  }, [clearInputs, syncHudSnapshot]);

  const returnToTitle = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    clearInputs();
    sim.resetWorld('title', difficulty);
    syncHudSnapshot();
  }, [clearInputs, difficulty, syncHudSnapshot]);

  const handleSelectDifficulty = useCallback(
    (mode: DifficultyMode) => {
      setDifficulty(mode);
      if (simRef.current) {
        simRef.current.difficulty = mode;
        syncHudSnapshot();
      }
    },
    [syncHudSnapshot]
  );

  const handleToggleMute = useCallback(() => {
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
  }, []);

  const handleChangeLocale = useCallback((nextLocale: LocaleCode) => {
    saveLocale(nextLocale);
    localeRef.current = nextLocale;
    setLocale(nextLocale);
    if (simRef.current) {
      simRef.current.locale = nextLocale;
    }
  }, []);

  useEffect(() => {
    localeRef.current = locale;
    if (simRef.current) {
      simRef.current.locale = locale;
    }
    const t = getTranslations(locale);
    document.documentElement.lang = locale;
    document.title = t.meta.title;
    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector<HTMLMetaElement>(selector);
      if (el) el.content = content;
    };
    setMeta('meta[name="description"]', t.meta.description);
    setMeta('meta[property="og:title"]', t.meta.title);
    setMeta('meta[property="og:description"]', t.meta.description);

    if (timerTextRef.current && simRef.current) {
      const s = simRef.current;
      const sec =
        s.difficulty === 'endless'
          ? Math.floor(s.elapsedTime)
          : s.gate.active
          ? Math.ceil(s.extractionTimeLeft)
          : Math.max(0, Math.ceil(EXTRACTION_START_TIME - s.elapsedTime));
      timerTextRef.current.textContent = t.hud.formatSeconds(sec);
    }
  }, [locale]);

  // Autostart support (?autostart=1)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startOrRestart(difficulty);
    } else {
      syncBodyState('title');
    }
  }, [difficulty, startOrRestart, syncBodyState]);

  // Auto-detect mobile width / touch capabilities
  useEffect(() => {
    const checkMobile = () => {
      const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
      const hasTouch = navigator.maxTouchPoints > 0;
      setIsMobileControls((prev) => prev || window.innerWidth < 768 || (coarse && hasTouch));
    };
    const onResize = () => {
      const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
      const hasTouch = navigator.maxTouchPoints > 0;
      setIsMobileControls(window.innerWidth < 768 || (coarse && hasTouch));
    };
    checkMobile();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Keyboard listeners + focus loss hygiene
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const sim = simRef.current;
      if (!sim) return;
      const code = e.code;

      if (sim.phase === 'title') {
        if (code === 'Enter' || code === 'Space') {
          e.preventDefault();
          startOrRestart();
        }
        return;
      }

      if (code === 'Escape' || code === 'KeyP') {
        if (sim.phase === 'playing' || sim.phase === 'paused') {
          e.preventDefault();
          togglePause();
        }
        return;
      }

      if (code === 'KeyM') {
        e.preventDefault();
        handleToggleMute();
        return;
      }

      if (code === 'KeyR' && (sim.phase === 'playing' || sim.phase === 'paused')) {
        e.preventDefault();
        startOrRestart();
        return;
      }

      if (sim.phase === 'gameover' && (code === 'Enter' || code === 'Space')) {
        e.preventDefault();
        startOrRestart();
        return;
      }

      if (sim.phase !== 'playing') return;

      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }

      if (!e.repeat) {
        if (code === 'Space') {
          inputRef.current.dashJustPressed = true;
        } else if (code === 'KeyF') {
          inputRef.current.shockwaveJustPressed = true;
        }
      }

      keysRef.current.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onWindowBlur = () => {
      clearInputs();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        clearInputs();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [clearInputs, handleToggleMute, startOrRestart, togglePause]);

  // Isolated 60Hz Canvas Simulation & Render Loop (mounted once)
  useEffect(() => {
    const canvas = canvasRef.current;
    const sim = simRef.current;
    if (!canvas || !sim) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let viewportW = window.innerWidth;
    let viewportH = window.innerHeight;

    const updateCanvasSize = () => {
      const rect = canvas.getBoundingClientRect();
      viewportW = Math.max(320, Math.round(rect.width || window.innerWidth));
      viewportH = Math.max(240, Math.round(rect.height || window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(viewportW * dpr);
      canvas.height = Math.round(viewportH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    updateCanvasSize();
    const resizeObserver = new ResizeObserver(updateCanvasSize);
    resizeObserver.observe(canvas);

    let lastTime = performance.now();
    let lastAlive = sim.getAliveAcorns().length;
    let lastRescued = sim.rescuedAcorns;
    let lastWave = sim.wave;
    let lastBossActive = sim.predators.some((p) => p.kind === 'boss');
    let lastPhase = sim.phase;
    let lastGate = sim.gate.active;
    let lastHuddling = sim.huddling;
    let lastOverheated = sim.huddleOverheated;
    let lastGoldenSec = Math.ceil(sim.goldenInvulnTimer);
    let lastWindSec = Math.ceil(sim.windBoostTimer);
    let lastInMud = sim.inMud;
    let lastBossStuns = sim.bossStuns;
    let lastDawnCelebration = sim.dawnCelebrationTimer > 0;
    let lastSecond = -1;
    let lastDashPct = -1;
    let lastShockPct = -1;
    let lastHuddlePct = -1;
    let pausedDrawn = false;
    let rafId = 0;

    let timeoutId = 0;

    const scheduleNext = (renderMs: number) => {
      if (renderMs >= 14) {
        timeoutId = window.setTimeout(() => {
          rafId = requestAnimationFrame(loop);
        }, 16);
      } else {
        rafId = requestAnimationFrame(loop);
      }
    };

    const loop = (now: number) => {
      const frameStart = performance.now();
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;

      const keys = keysRef.current;
      const inp = inputRef.current;
      inp.up = keys.has('KeyW') || keys.has('ArrowUp');
      inp.down = keys.has('KeyS') || keys.has('ArrowDown');
      inp.left = keys.has('KeyA') || keys.has('ArrowLeft');
      inp.right = keys.has('KeyD') || keys.has('ArrowRight');
      inp.huddle =
        keys.has('ShiftLeft') ||
        keys.has('ShiftRight') ||
        keys.has('KeyE') ||
        touchHuddleRef.current;

      if (pointerClientRef.current.active) {
        const rect = canvas.getBoundingClientRect();
        const localX = pointerClientRef.current.clientX - rect.left;
        const localY = pointerClientRef.current.clientY - rect.top;
        const worldPt = screenToWorld(localX, localY, sim.cameraX, sim.cameraY, viewportW, viewportH);
        inp.pointerActive = true;
        inp.pointerWorldX = worldPt.x;
        inp.pointerWorldY = worldPt.y;
      } else {
        inp.pointerActive = false;
      }

      sim.step(rawDt, inp);
      inp.dashJustPressed = false;
      inp.shockwaveJustPressed = false;

      // Update fast-changing HUD bars & integer seconds via DOM refs only when changed
      const dashPct = Math.round(Math.max(0, Math.min(1, 1 - sim.dashCooldown / 2.0)) * 100);
      if (dashBarRef.current && (dashPct !== lastDashPct || dashBarRef.current.dataset.init !== '1')) {
        lastDashPct = dashPct;
        dashBarRef.current.dataset.init = '1';
        dashBarRef.current.style.transform = `scaleX(${dashPct / 100})`;
      }
      const shockPct = Math.round(Math.max(0, Math.min(1, 1 - sim.shockwaveCooldown / 5.5)) * 100);
      if (shockBarRef.current && (shockPct !== lastShockPct || shockBarRef.current.dataset.init !== '1')) {
        lastShockPct = shockPct;
        shockBarRef.current.dataset.init = '1';
        shockBarRef.current.style.transform = `scaleX(${shockPct / 100})`;
      }
      const huddlePct = Math.round(Math.max(0, Math.min(1, sim.huddleEnergy)) * 100);
      if (huddleBarRef.current && (huddlePct !== lastHuddlePct || huddleBarRef.current.dataset.init !== '1')) {
        lastHuddlePct = huddlePct;
        huddleBarRef.current.dataset.init = '1';
        huddleBarRef.current.style.transform = `scaleX(${huddlePct / 100})`;
      }
      const sec =
        sim.difficulty === 'endless'
          ? Math.floor(sim.elapsedTime)
          : sim.gate.active
          ? Math.ceil(sim.extractionTimeLeft)
          : Math.max(0, Math.ceil(EXTRACTION_START_TIME - sim.elapsedTime));
      if (timerTextRef.current && sec !== lastSecond) {
        lastSecond = sec;
        timerTextRef.current.textContent = getTranslations(localeRef.current).hud.formatSeconds(sec);
      }

      // Sync React HUD only on discrete state transitions
      const aliveNow = sim.getAliveAcorns().length;
      const bossActiveNow = sim.predators.some((p) => p.kind === 'boss');
      const goldenSecNow = Math.ceil(sim.goldenInvulnTimer);
      const windSecNow = Math.ceil(sim.windBoostTimer);
      const dawnCelebrationNow = sim.dawnCelebrationTimer > 0;
      if (
        aliveNow !== lastAlive ||
        sim.rescuedAcorns !== lastRescued ||
        sim.wave !== lastWave ||
        bossActiveNow !== lastBossActive ||
        sim.phase !== lastPhase ||
        sim.gate.active !== lastGate ||
        sim.huddling !== lastHuddling ||
        sim.huddleOverheated !== lastOverheated ||
        goldenSecNow !== lastGoldenSec ||
        windSecNow !== lastWindSec ||
        sim.inMud !== lastInMud ||
        sim.bossStuns !== lastBossStuns ||
        dawnCelebrationNow !== lastDawnCelebration
      ) {
        lastAlive = aliveNow;
        lastRescued = sim.rescuedAcorns;
        lastWave = sim.wave;
        lastBossActive = bossActiveNow;
        lastPhase = sim.phase;
        lastGate = sim.gate.active;
        lastHuddling = sim.huddling;
        lastOverheated = sim.huddleOverheated;
        lastGoldenSec = goldenSecNow;
        lastWindSec = windSecNow;
        lastInMud = sim.inMud;
        lastBossStuns = sim.bossStuns;
        lastDawnCelebration = dawnCelebrationNow;
        pausedDrawn = false;
        syncHudSnapshot();
      }

      if (sim.phase !== 'paused' || !pausedDrawn) {
        renderSimulation(ctx, sim, viewportW, viewportH, now / 1000);
        if (sim.phase === 'paused') {
          pausedDrawn = true;
        }
      }
      scheduleNext(performance.now() - frameStart);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timeoutId);
      resizeObserver.disconnect();
    };
  }, [syncHudSnapshot]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'touch') {
      setIsMobileControls(true);
    }
    if (simRef.current?.phase !== 'playing') return;
    if (e.button === 2) {
      touchHuddleRef.current = true;
      return;
    }
    if (pointerClientRef.current.active) return;
    pointerClientRef.current = {
      active: true,
      pointerId: e.pointerId,
      clientX: e.clientX,
      clientY: e.clientY,
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!pointerClientRef.current.active) return;
    if (pointerClientRef.current.pointerId !== e.pointerId) return;
    pointerClientRef.current.clientX = e.clientX;
    pointerClientRef.current.clientY = e.clientY;
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button === 2) {
      touchHuddleRef.current = false;
      return;
    }
    if (pointerClientRef.current.pointerId === e.pointerId || e.type === 'pointercancel') {
      pointerClientRef.current.active = false;
      pointerClientRef.current.pointerId = null;
    }
  };

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#1b2b1b]">
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        tabIndex={0}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        onContextMenu={(e) => e.preventDefault()}
        className="block w-full h-full outline-none touch-none"
      />

      {hud.phase === 'title' && (
        <TitleOverlay
          locale={locale}
          difficulty={difficulty}
          bestScore={hud.bestScore}
          bestEndlessTime={hud.bestEndlessTime}
          onChangeLocale={handleChangeLocale}
          onSelectDifficulty={handleSelectDifficulty}
          onStart={() => startOrRestart(difficulty)}
        />
      )}

      {(hud.phase === 'playing' || hud.phase === 'paused') && (
        <GameHud
          locale={locale}
          hud={hud}
          muted={muted}
          isMobileControls={isMobileControls}
          dashBarRef={dashBarRef}
          shockBarRef={shockBarRef}
          huddleBarRef={huddleBarRef}
          timerTextRef={timerTextRef}
          onToggleMute={handleToggleMute}
          onPause={togglePause}
          onRestart={() => startOrRestart(difficulty)}
          onStickChange={(x, y) => {
            inputRef.current.stickX = x;
            inputRef.current.stickY = y;
          }}
          onTriggerDash={() => {
            inputRef.current.dashJustPressed = true;
          }}
          onTriggerShockwave={() => {
            inputRef.current.shockwaveJustPressed = true;
          }}
          onToggleHuddle={(active) => {
            touchHuddleRef.current = active;
          }}
        />
      )}

      <StatusModal
        locale={locale}
        hud={hud}
        onChangeLocale={handleChangeLocale}
        onResume={togglePause}
        onRestart={() => startOrRestart(difficulty)}
        onReturnTitle={returnToTitle}
      />
    </main>
  );
}
