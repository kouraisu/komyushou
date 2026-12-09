import React, { useRef } from 'react';
import { HudSnapshot } from '../game/types';
import { getTranslations, LocaleCode } from '../i18n';

interface MobileControlsProps {
  locale: LocaleCode;
  hud: HudSnapshot;
  dashBarRef: React.RefObject<HTMLDivElement | null>;
  shockBarRef: React.RefObject<HTMLDivElement | null>;
  huddleBarRef: React.RefObject<HTMLDivElement | null>;
  onStickChange: (x: number, y: number) => void;
  onTriggerDash: () => void;
  onTriggerShockwave: () => void;
  onToggleHuddle: (active: boolean) => void;
}

const STICK_MAX_RADIUS = 40;

export const MobileControls: React.FC<MobileControlsProps> = ({
  locale,
  hud,
  dashBarRef,
  shockBarRef,
  huddleBarRef,
  onStickChange,
  onTriggerDash,
  onTriggerShockwave,
  onToggleHuddle,
}) => {
  const m = getTranslations(locale).mobile;
  const stickBaseRef = useRef<HTMLDivElement | null>(null);
  const stickKnobRef = useRef<HTMLDivElement | null>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const huddlePointerIdRef = useRef<number | null>(null);

  const updateStickFromPointer = (clientX: number, clientY: number) => {
    const base = stickBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > STICK_MAX_RADIUS) {
      dx = (dx / dist) * STICK_MAX_RADIUS;
      dy = (dy / dist) * STICK_MAX_RADIUS;
    }
    if (stickKnobRef.current) {
      stickKnobRef.current.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    }
    onStickChange(dx / STICK_MAX_RADIUS, dy / STICK_MAX_RADIUS);
  };

  const resetStick = () => {
    stickPointerIdRef.current = null;
    if (stickKnobRef.current) {
      stickKnobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
    onStickChange(0, 0);
  };

  const handleStickPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    if (stickPointerIdRef.current !== null) return;
    stickPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer capture
    }
    updateStickFromPointer(e.clientX, e.clientY);
  };

  const handleStickPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateStickFromPointer(e.clientX, e.clientY);
  };

  const handleStickPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    resetStick();
  };

  const handleHuddleDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    huddlePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }
    onToggleHuddle(true);
  };

  const handleHuddleUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (huddlePointerIdRef.current !== null && huddlePointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    huddlePointerIdRef.current = null;
    onToggleHuddle(false);
  };

  return (
    <div
      data-testid="mobile-controls"
      className="pointer-events-none flex items-end justify-between gap-2 pb-1"
    >
      {/* Bottom-Left: Virtual Analog Stick */}
      <div
        ref={stickBaseRef}
        data-testid="virtual-stick"
        role="application"
        aria-label={m.stickAria}
        onPointerDown={handleStickPointerDown}
        onPointerMove={handleStickPointerMove}
        onPointerUp={handleStickPointerUp}
        onPointerCancel={handleStickPointerUp}
        onLostPointerCapture={handleStickPointerUp}
        className="pointer-events-auto relative w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-[#1d1711]/72 border-2 border-[#8c6d46]/90 shadow-[0_6px_18px_rgba(8,12,8,0.55)] flex items-center justify-center touch-none select-none shrink-0"
      >
        {/* Cardinal directional pips */}
        <span className="absolute top-2 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#d6cba8]/50" />
        <span className="absolute bottom-2 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#d6cba8]/50" />
        <span className="absolute left-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[#d6cba8]/50" />
        <span className="absolute right-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[#d6cba8]/50" />

        {/* Thumb knob */}
        <div
          ref={stickKnobRef}
          className="w-12 h-12 rounded-full bg-[#d97706]/95 border-2 border-[#fef3c7]/85 shadow-md pointer-events-none"
          style={{ transform: 'translate3d(0px, 0px, 0)' }}
        />
      </div>

      {/* Bottom-Right: Thumb Action Buttons */}
      <div className="pointer-events-auto flex items-end gap-1.5 sm:gap-2 touch-none select-none">
        <button
          type="button"
          tabIndex={-1}
          aria-label={m.huddleAria}
          onPointerDown={handleHuddleDown}
          onPointerUp={handleHuddleUp}
          onPointerCancel={handleHuddleUp}
          onLostPointerCapture={handleHuddleUp}
          className={`wood-plaque rounded-xl min-w-[68px] w-auto h-16 px-2 py-2 flex flex-col items-center justify-between cursor-pointer touch-none transition-colors ${
            hud.huddling
              ? 'border-[#fbbf24] bg-[#452b12]/95'
              : hud.huddleOverheated
              ? 'border-[#fb7185] bg-[#3b151a]/95'
              : ''
          }`}
        >
          <span className="text-[11px] font-bold text-[#fef3c7] leading-tight whitespace-nowrap">
            {hud.huddleOverheated ? m.huddleOverheatedShort : m.huddleShort}
          </span>
          <span className="text-[10px] text-[#d6cba8] whitespace-nowrap">{m.holdHint}</span>
          <div className="h-1.5 w-full rounded-full bg-[#120e0a] overflow-hidden">
            <div
              ref={huddleBarRef}
              className={`h-full w-full origin-left ${
                hud.huddleOverheated ? 'bg-[#fb7185]' : 'bg-[#fb923c]'
              }`}
              style={{ transform: `scaleX(${hud.huddleEnergy})` }}
            />
          </div>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label={m.shockwaveAria}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            onTriggerShockwave();
          }}
          className="wood-plaque rounded-xl min-w-[68px] w-auto h-16 px-2 py-2 flex flex-col items-center justify-between cursor-pointer touch-none active:scale-95 transition-transform"
        >
          <span className="text-[11px] font-bold text-[#fde047] leading-tight whitespace-nowrap">
            {m.shockwaveShort}
          </span>
          <span className="text-[10px] text-[#d6cba8] whitespace-nowrap">{m.shockwaveHint}</span>
          <div className="h-1.5 w-full rounded-full bg-[#120e0a] overflow-hidden">
            <div
              ref={shockBarRef}
              className="h-full w-full bg-[#fde047] origin-left"
              style={{ transform: `scaleX(${hud.shockwaveReadyRatio})` }}
            />
          </div>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label={m.dashAria}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            onTriggerDash();
          }}
          className="wood-plaque border-[#fbbf24] rounded-xl min-w-[74px] w-auto h-[72px] px-2.5 py-2 flex flex-col items-center justify-between cursor-pointer touch-none active:scale-95 transition-transform"
        >
          <span className="font-display text-xs font-black text-[#fbbf24] leading-tight whitespace-nowrap">
            {m.dashShort}
          </span>
          <span className="text-[10px] text-[#fef3c7] whitespace-nowrap">{m.dashHint}</span>
          <div className="h-1.5 w-full rounded-full bg-[#120e0a] overflow-hidden">
            <div
              ref={dashBarRef}
              className="h-full w-full bg-[#fbbf24] origin-left"
              style={{ transform: `scaleX(${hud.dashReadyRatio})` }}
            />
          </div>
        </button>
      </div>
    </div>
  );
};
