import React from 'react';
import { Globe } from 'lucide-react';
import { HudSnapshot } from '../game/types';
import { getTranslations, LOCALE_OPTIONS, LocaleCode } from '../i18n';

interface StatusModalProps {
  locale: LocaleCode;
  hud: HudSnapshot;
  onChangeLocale: (locale: LocaleCode) => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export const StatusModal: React.FC<StatusModalProps> = ({
  locale,
  hud,
  onChangeLocale,
  onResume,
  onRestart,
  onReturnTitle,
}) => {
  if (hud.phase !== 'paused' && hud.phase !== 'gameover') {
    return null;
  }

  const t = getTranslations(locale);
  const m = t.modal;
  const h = t.hud;
  const isPaused = hud.phase === 'paused';
  const isVictory = hud.phase === 'gameover' && hud.outcome === 'victory';
  const isDawnVictory = isVictory && hud.victoryReason === 'dawn';
  const isEndless = hud.difficulty === 'endless';
  const burrowRescued = Math.max(0, hud.rescuedAcorns - hud.forestSurvivors);

  const localeSelect = (
    <label className="inline-flex items-center gap-1.5 rounded-lg bg-[#15110d] border border-[#5e4931] px-2.5 py-1 text-xs text-[#fef3c7] cursor-pointer hover:border-[#fbbf24] transition-colors">
      <Globe className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
      <span className="sr-only">{h.languageLabel}</span>
      <select
        aria-label={h.languageLabel}
        value={locale}
        onChange={(e) => onChangeLocale(e.target.value as LocaleCode)}
        className="bg-transparent text-[#fef3c7] font-bold text-xs outline-none cursor-pointer"
      >
        {LOCALE_OPTIONS.map((opt) => (
          <option key={opt.code} value={opt.code} className="bg-[#1d1711] text-[#fef3c7]">
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div
      className={`fixed inset-0 z-30 flex items-center justify-center p-6 ${
        isDawnVictory ? 'bg-[#2a1f07]/50' : 'bg-[#0d140d]/65'
      }`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-heading"
        className={`wood-plaque rounded-xl p-7 sm:p-8 w-full max-w-md flex flex-col gap-6 ${
          isDawnVictory ? 'border-[#fbbf24] shadow-[0_0_40px_rgba(253,224,71,0.22)]' : ''
        }`}
      >
        {isPaused ? (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1 min-w-0">
                <h2 id="modal-heading" className="font-display text-3xl font-black text-[#fef3c7]">
                  {m.pausedTitle}
                </h2>
                <p className="text-sm text-[#d6cba8]">
                  {m.remainingAcornsPrefix}{' '}
                  <span className="font-mono-num font-bold text-[#fef3c7]">
                    {h.formatCount(hud.aliveAcorns)}
                  </span>
                  {m.remainingAcornsSuffix ? ` ${m.remainingAcornsSuffix}` : ''}
                </p>
              </div>
              {localeSelect}
            </div>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={onResume}
                className="font-display w-full py-3 rounded-lg bg-[#f59e0b] hover:bg-[#fbbf24] text-[#1c1208] font-black text-base cursor-pointer transition-colors"
              >
                {m.resumeBtn}
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="w-full py-2.5 rounded-lg bg-[#2e241a] hover:bg-[#3d3023] border border-[#8c6d46] text-[#fef3c7] font-bold text-sm cursor-pointer transition-colors"
              >
                {m.restartBtn}
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="w-full py-2.5 rounded-lg text-[#d6cba8] hover:text-[#fef3c7] font-bold text-sm cursor-pointer transition-colors"
              >
                {m.returnTitleBtn}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                {isDawnVictory && (
                  <svg
                    viewBox="0 0 48 48"
                    className="w-12 h-12 shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    <circle cx="24" cy="24" r="22" fill="rgba(253, 224, 71, 0.14)" />
                    <path
                      d="M24 5 L24 10 M11 10 L14.5 13.5 M37 10 L33.5 13.5 M6 23 L11 23 M42 23 L37 23"
                      stroke="#fde047"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M13 28 A11 11 0 0 1 35 28 Z"
                      fill="#facc15"
                      stroke="#92400e"
                      strokeWidth="1.8"
                    />
                    <path
                      d="M6 34 Q15 26 24 31 Q33 26 42 34 L42 40 L6 40 Z"
                      fill="#166534"
                      stroke="#052e16"
                      strokeWidth="1.8"
                    />
                    <ellipse cx="24" cy="34" rx="4.5" ry="5" fill="#d97706" stroke="#1c1208" strokeWidth="1.5" />
                    <path
                      d="M18.5 30.5 C18.5 27.5 29.5 27.5 29.5 30.5 Z"
                      fill="#78350f"
                      stroke="#1c1208"
                      strokeWidth="1.5"
                    />
                  </svg>
                )}
                <div className="min-w-0">
                  {isDawnVictory && (
                    <div className="text-[11px] font-bold text-[#fde047] tracking-wide mb-0.5">
                      {m.dawnKicker}
                    </div>
                  )}
                  <h2
                    id="modal-heading"
                    className={`font-display text-3xl font-black leading-tight ${
                      isDawnVictory
                        ? 'text-[#fde047]'
                        : isVictory
                        ? 'text-[#6ee7b7]'
                        : isEndless
                        ? 'text-[#fbbf24]'
                        : 'text-[#fda4af]'
                    }`}
                  >
                    {isDawnVictory
                      ? m.dawnTitle
                      : isVictory
                      ? m.burrowTitle
                      : isEndless
                      ? m.endlessTitle
                      : m.defeatTitle}
                  </h2>
                  <p className="text-sm text-[#e7e0cc] mt-1 leading-relaxed">
                    {isDawnVictory
                      ? burrowRescued > 0
                        ? m.dawnSubMixed
                        : m.dawnSubPure
                      : isVictory
                      ? m.burrowSub
                      : isEndless
                      ? m.endlessSub(Math.floor(hud.elapsedTime))
                      : m.defeatSub}
                  </p>
                </div>
              </div>
              {(isVictory || isEndless) && (
                <div
                  className={`flex flex-col items-center justify-center w-14 h-14 rounded-lg border shrink-0 ${
                    isDawnVictory
                      ? 'bg-[#78350f] border-[#fde047]'
                      : 'bg-[#064e3b] border-[#34d399]'
                  }`}
                >
                  <span
                    className={`text-[10px] font-bold ${
                      isDawnVictory ? 'text-[#fef08a]' : 'text-[#a7f3d0]'
                    }`}
                  >
                    {m.rankLabel}
                  </span>
                  <span className="font-display text-2xl font-black text-[#fef3c7] leading-none">
                    {hud.rank}
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg bg-[#15110d] border border-[#5e4931] p-3">
                <div className="text-[11px] text-[#b5a888]">
                  {isDawnVictory
                    ? m.statDawnSaved
                    : isVictory
                    ? m.statBurrowSaved
                    : isEndless
                    ? m.statEndlessBest
                    : m.statWaveReached}
                </div>
                <div className="font-mono-num text-xl font-bold text-[#fef3c7] mt-1">
                  {isDawnVictory
                    ? h.formatCount(hud.rescuedAcorns)
                    : isVictory
                    ? h.formatCount(hud.rescuedAcorns)
                    : isEndless
                    ? h.formatSeconds(hud.bestEndlessTime)
                    : m.formatWaveValue(hud.wave)}
                </div>
              </div>
              <div className="rounded-lg bg-[#15110d] border border-[#5e4931] p-3">
                <div className="text-[11px] text-[#b5a888]">{m.statSurvivalTime}</div>
                <div className="font-mono-num text-xl font-bold text-[#fef3c7] mt-1">
                  {h.formatSeconds(Math.floor(hud.elapsedTime))}
                </div>
              </div>
              <div className="rounded-lg bg-[#15110d] border border-[#5e4931] p-3">
                <div className="text-[11px] text-[#b5a888]">{m.statScore}</div>
                <div className="font-mono-num text-xl font-bold text-[#fbbf24] mt-1">
                  {hud.score}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#d6cba8]">
              <span>
                {m.eatenTotalLabel}:{' '}
                <strong className="font-mono-num text-[#fda4af]">{h.formatCount(hud.eatenAcorns)}</strong>
              </span>
              {isDawnVictory && (
                <span className="text-[#fde047] font-bold">{m.dawnBonusLabel}</span>
              )}
              {hud.bossStuns > 0 && (
                <span>
                  {m.gimmickStunsLabel}:{' '}
                  <strong className="font-mono-num text-[#6ee7b7]">{h.formatTimes(hud.bossStuns)}</strong>
                </span>
              )}
              <span>
                {m.bestScoreLabel}: <strong className="font-mono-num text-[#fef3c7]">{hud.bestScore}</strong>
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={onRestart}
                className="font-display w-full py-3 rounded-lg bg-[#f59e0b] hover:bg-[#fbbf24] text-[#1c1208] font-black text-base cursor-pointer transition-colors"
              >
                {isDawnVictory ? m.playAgainBtn : m.escapeAgainBtn}
              </button>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={onReturnTitle}
                  className="flex-1 py-2.5 rounded-lg bg-[#2e241a] hover:bg-[#3d3023] border border-[#8c6d46] text-[#fef3c7] font-bold text-sm cursor-pointer transition-colors"
                >
                  {m.returnTitleBtn}
                </button>
                {localeSelect}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
