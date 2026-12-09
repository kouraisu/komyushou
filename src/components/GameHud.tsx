import React from 'react';
import { Volume2, VolumeX, Pause, RotateCcw } from 'lucide-react';
import { EXTRACTION_START_TIME, HudSnapshot } from '../game/types';
import { getTranslations, LocaleCode } from '../i18n';
import { MobileControls } from './MobileControls';

interface GameHudProps {
  locale: LocaleCode;
  hud: HudSnapshot;
  muted: boolean;
  isMobileControls: boolean;
  dashBarRef: React.RefObject<HTMLDivElement | null>;
  shockBarRef: React.RefObject<HTMLDivElement | null>;
  huddleBarRef: React.RefObject<HTMLDivElement | null>;
  timerTextRef: React.RefObject<HTMLSpanElement | null>;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onStickChange: (x: number, y: number) => void;
  onTriggerDash: () => void;
  onTriggerShockwave: () => void;
  onToggleHuddle: (active: boolean) => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  locale,
  hud,
  muted,
  isMobileControls,
  dashBarRef,
  shockBarRef,
  huddleBarRef,
  timerTextRef,
  onToggleMute,
  onPause,
  onRestart,
  onStickChange,
  onTriggerDash,
  onTriggerShockwave,
  onToggleHuddle,
}) => {
  const h = getTranslations(locale).hud;
  const isEndless = hud.difficulty === 'endless';
  const initialSeconds = isEndless
    ? Math.floor(hud.elapsedTime)
    : hud.extractionActive
    ? Math.ceil(hud.extractionTimeLeft)
    : Math.max(0, Math.ceil(EXTRACTION_START_TIME - hud.elapsedTime));

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 sm:p-5">
      {/* Top Perimeter Clusters */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left: Acorn Herd Count */}
        <div className="wood-plaque rounded-lg px-2.5 py-1.5 sm:px-4 sm:py-2.5 flex items-center gap-2 sm:gap-3.5 shrink-0">
          <svg viewBox="0 0 24 24" className="w-6 h-6 sm:w-8 sm:h-8 shrink-0" aria-hidden="true">
            <ellipse cx="12" cy="14.5" rx="6.5" ry="7" fill="#d97706" stroke="#1c1208" strokeWidth="1.8" />
            <path
              d="M4.5 9.5 C4.5 5.5 19.5 5.5 19.5 9.5 C19.5 11.2 16 11.6 12 11.6 C8 11.6 4.5 11.2 4.5 9.5 Z"
              fill="#78350f"
              stroke="#1c1208"
              strokeWidth="1.8"
            />
            <path d="M12 3.2 L12.8 6.2" stroke="#451a03" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <div>
            <div className="text-[10px] sm:text-[11px] font-bold text-[#d6cba8] tracking-wide whitespace-nowrap">
              {h.aliveLabel}
            </div>
            <div className="flex items-baseline gap-1">
              <span
                data-testid="alive-count"
                className={`font-mono-num text-xl sm:text-3xl font-bold leading-none hud-text-stroke ${
                  hud.aliveAcorns <= 10 ? 'text-[#fb7185]' : 'text-[#fef3c7]'
                }`}
              >
                {hud.aliveAcorns}
              </span>
              <span className="font-mono-num text-[11px] sm:text-xs text-[#b5a888]">
                /{hud.initialAcorns}
              </span>
            </div>
            {(hud.rareCounts.angel > 0 || hud.rareCounts.panic > 0 || hud.rareCounts.katana > 0) && (
              <div className="mt-1 text-[10px] text-[#d6cba8] whitespace-nowrap font-mono-num">
                {h.rareSummary(hud.rareCounts.angel, hud.rareCounts.panic, hud.rareCounts.katana)}
              </div>
            )}
          </div>
          {hud.extractionActive && (
            <div className="pl-2 sm:pl-3 border-l border-[#6e5536]">
              <div className="text-[10px] sm:text-[11px] font-bold text-[#6ee7b7] whitespace-nowrap">
                {h.escapedLabel}
              </div>
              <div className="font-mono-num text-lg sm:text-xl font-bold text-[#34d399] leading-none">
                {hud.rescuedAcorns}
              </div>
            </div>
          )}
        </div>

        {/* Top-Center: Wave, Timer & Active Forest Effects */}
        <div className="wood-plaque rounded-lg px-2.5 py-1.5 sm:px-5 sm:py-2 flex flex-col items-center sm:min-w-[180px] shrink-0">
          <div
            className={`text-[10px] sm:text-xs font-bold whitespace-nowrap ${
              hud.dawnCelebration
                ? 'text-[#fde047]'
                : hud.extractionActive
                ? 'text-[#6ee7b7]'
                : hud.bossActive
                ? 'text-[#fda4af]'
                : isEndless
                ? 'text-[#34d399]'
                : 'text-[#fbbf24]'
            }`}
          >
            {hud.dawnCelebration
              ? h.dawnBannerTitle
              : isEndless
              ? hud.bossActive
                ? h.endlessWaveBoss(hud.wave)
                : h.endlessWave(hud.wave)
              : hud.extractionActive
              ? h.burrowOpen
              : hud.bossActive
              ? h.bossBattle
              : h.waveSurvive(hud.wave)}
          </div>
          {hud.dawnCelebration ? (
            <div className="text-[11px] sm:text-xs font-bold text-[#fef3c7] mt-0.5 whitespace-nowrap">
              {h.dawnBannerSub}
            </div>
          ) : (
            <div className="flex items-baseline gap-1 sm:gap-1.5 mt-0.5">
              <span className="text-[10px] sm:text-[11px] text-[#d6cba8] whitespace-nowrap">
                {isEndless
                  ? h.endlessTimerLabel
                  : hud.extractionActive
                  ? h.burrowCloseLabel
                  : h.untilBurrowLabel}
              </span>
              <span
                ref={timerTextRef}
                className="font-mono-num text-base sm:text-xl font-bold text-[#fef3c7] leading-none"
              >
                {h.formatSeconds(initialSeconds)}
              </span>
            </div>
          )}
          {(hud.goldenInvulnLeft > 0 ||
            hud.windBoostLeft > 0 ||
            hud.inMud ||
            hud.bossStuns > 0) && (
            <div className="mt-1 flex flex-wrap items-center justify-center gap-x-2 text-[10px] font-bold whitespace-nowrap">
              {hud.goldenInvulnLeft > 0 && (
                <span className="font-mono-num text-[#fde047]">
                  {h.goldenInvuln(Math.ceil(hud.goldenInvulnLeft))}
                </span>
              )}
              {hud.windBoostLeft > 0 && (
                <span className="font-mono-num text-[#7dd3fc]">
                  {h.windBoost(Math.ceil(hud.windBoostLeft))}
                </span>
              )}
              {hud.inMud && <span className="text-[#d6b48c]">{h.mudSlow}</span>}
              {hud.bossStuns > 0 && (
                <span className="font-mono-num text-[#6ee7b7]">
                  {h.gimmickStun(hud.bossStuns)}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Top-Right: Compact Utility Icon Buttons */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? h.unmuteLabel : h.muteLabel}
            title={muted ? h.unmuteLabel : h.muteLabel}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="wood-plaque w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center text-[#fef3c7] hover:border-[#fbbf24] cursor-pointer transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label={h.pauseLabel}
            title={h.pauseLabel}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="wood-plaque w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center text-[#fef3c7] hover:border-[#fbbf24] cursor-pointer transition-colors"
          >
            <Pause className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label={h.restartLabel}
            title={h.restartLabel}
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="wood-plaque w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center text-[#fef3c7] hover:border-[#fbbf24] cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Controls: Mobile Stick + Action Cluster OR Desktop Action Gauges */}
      {hud.dawnCelebration ? null : isMobileControls ? (
        <MobileControls
          locale={locale}
          hud={hud}
          dashBarRef={dashBarRef}
          shockBarRef={shockBarRef}
          huddleBarRef={huddleBarRef}
          onStickChange={onStickChange}
          onTriggerDash={onTriggerDash}
          onTriggerShockwave={onTriggerShockwave}
          onToggleHuddle={onToggleHuddle}
        />
      ) : (
        <div className="flex items-end justify-between gap-3">
          <div className="pointer-events-auto flex flex-wrap items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onTriggerDash();
              }}
              className="wood-plaque rounded-lg px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-left min-w-[128px] sm:min-w-[144px] w-auto cursor-pointer hover:border-[#fbbf24] transition-colors"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs font-bold text-[#fef3c7] whitespace-nowrap">
                <span>{h.dashTitle}</span>
                <span className="font-mono-num text-[10px] sm:text-[11px] text-[#fbbf24]">[Space]</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#120e0a] overflow-hidden">
                <div
                  ref={dashBarRef}
                  className="h-full w-full bg-[#fbbf24] origin-left"
                  style={{ transform: `scaleX(${hud.dashReadyRatio})` }}
                />
              </div>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onTriggerShockwave();
              }}
              className="wood-plaque rounded-lg px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-left min-w-[128px] sm:min-w-[144px] w-auto cursor-pointer hover:border-[#fbbf24] transition-colors"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs font-bold text-[#fef3c7] whitespace-nowrap">
                <span>{h.shockwaveTitle}</span>
                <span className="font-mono-num text-[10px] sm:text-[11px] text-[#fde047]">[F]</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#120e0a] overflow-hidden">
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
              onPointerDown={() => onToggleHuddle(true)}
              onPointerUp={() => onToggleHuddle(false)}
              onPointerLeave={() => onToggleHuddle(false)}
              className={`wood-plaque rounded-lg px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-left min-w-[128px] sm:min-w-[144px] w-auto cursor-pointer transition-colors ${
                hud.huddling
                  ? 'border-[#fbbf24] bg-[#452b12]/90'
                  : hud.huddleOverheated
                  ? 'border-[#fb7185] bg-[#3b151a]/90'
                  : ''
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-bold text-[#fef3c7] whitespace-nowrap">
                <span>{hud.huddleOverheated ? h.huddleOverheatedTitle : h.huddleTitle}</span>
                <span className="font-mono-num text-[10px] sm:text-[11px] text-[#d6cba8]">[Shift]</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#120e0a] overflow-hidden">
                <div
                  ref={huddleBarRef}
                  className={`h-full w-full origin-left ${
                    hud.huddleOverheated ? 'bg-[#fb7185]' : 'bg-[#fb923c]'
                  }`}
                  style={{ transform: `scaleX(${hud.huddleEnergy})` }}
                />
              </div>
            </button>
          </div>

          <div className="wood-plaque rounded-lg px-3.5 py-2 text-xs text-[#d6cba8] hidden sm:block whitespace-nowrap">
            <span>{h.eatenLabel}</span>
            <span className="mx-1.5 text-[#8c6d46]">·</span>
            <span className="font-mono-num font-bold text-[#fda4af]">
              {h.formatCount(hud.eatenAcorns)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
