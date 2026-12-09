import React from 'react';
import { Globe } from 'lucide-react';
import { DifficultyMode } from '../game/types';
import { getTranslations, LOCALE_OPTIONS, LocaleCode } from '../i18n';
import { CharacterGuide } from './CharacterGuide';

interface TitleOverlayProps {
  locale: LocaleCode;
  difficulty: DifficultyMode;
  bestScore: number;
  bestEndlessTime: number;
  onChangeLocale: (locale: LocaleCode) => void;
  onSelectDifficulty: (mode: DifficultyMode) => void;
  onStart: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  locale,
  difficulty,
  bestScore,
  bestEndlessTime,
  onChangeLocale,
  onSelectDifficulty,
  onStart,
}) => {
  const t = getTranslations(locale);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between overflow-y-auto">
      {/* Calm woodland shadow scrim so typography stays crisp without blurring the live forest */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(95deg, rgba(16, 25, 16, 0.90) 0%, rgba(16, 25, 16, 0.68) 48%, rgba(16, 25, 16, 0.24) 100%)',
        }}
      />

      {/* Top Language Selector Bar */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 md:px-14 pt-4 sm:pt-5 flex justify-end">
        <label className="pointer-events-auto wood-plaque rounded-lg px-2.5 py-1.5 flex items-center gap-2 text-xs text-[#fef3c7] cursor-pointer hover:border-[#fbbf24] transition-colors">
          <Globe className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
          <span className="sr-only">{t.hud.languageLabel}</span>
          <select
            data-testid="locale-select"
            aria-label={t.hud.languageLabel}
            value={locale}
            onChange={(e) => onChangeLocale(e.target.value as LocaleCode)}
            className="bg-transparent text-[#fef3c7] font-bold text-xs outline-none cursor-pointer pr-1"
          >
            {LOCALE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code} className="bg-[#1d1711] text-[#fef3c7]">
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Main Title & Character Guide Container */}
      <div className="relative z-10 flex-1 w-full max-w-6xl mx-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 lg:gap-10 px-5 sm:px-8 md:px-14 py-4 sm:py-6">
        <div className="pointer-events-auto flex flex-col items-start gap-5 max-w-xl">
          {/* Bespoke Inline SVG Acorn Crest & Display Title Lockup */}
          <div className="flex items-center gap-4">
            <svg
              viewBox="0 0 64 64"
              className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 drop-shadow-[0_4px_10px_rgba(0,0,0,0.55)]"
              aria-hidden="true"
            >
              <path
                d="M32 6 C33 10 35 13 35 16 L29 16 C29 13 31 10 32 6 Z"
                fill="#5c3415"
                stroke="#1c1208"
                strokeWidth="2.5"
              />
              <ellipse
                cx="32"
                cy="38"
                rx="17"
                ry="19"
                fill="#d97706"
                stroke="#1c1208"
                strokeWidth="3"
              />
              <ellipse cx="26" cy="36" rx="4" ry="8" fill="rgba(255,244,214,0.22)" />
              <path
                d="M12 25 C12 15 52 15 52 25 C52 29 45 30 32 30 C19 30 12 29 12 25 Z"
                fill="#78350f"
                stroke="#1c1208"
                strokeWidth="3"
              />
              <circle cx="26" cy="39" r="2.6" fill="#1c1008" />
              <circle cx="38" cy="39" r="2.6" fill="#1c1008" />
              <circle cx="25.2" cy="38.2" r="0.9" fill="#ffffff" />
              <circle cx="37.2" cy="38.2" r="0.9" fill="#ffffff" />
            </svg>
            <div>
              <h1 className="font-display text-3xl sm:text-5xl font-black tracking-tight text-[#fef3c7] hud-text-stroke leading-tight">
                {t.title.mainTitle}
              </h1>
              <p className="font-display text-base sm:text-xl font-bold text-[#fbbf24] mt-0.5">
                {t.title.subtitle}
              </p>
            </div>
          </div>

          <p className="text-sm sm:text-base text-[#e7e0cc] leading-relaxed max-w-lg">
            {t.title.description}
          </p>

          {/* Difficulty Selection */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold tracking-wider text-[#d6cba8]">{t.title.modeLabel}</span>
            <div className="inline-flex flex-wrap p-1 rounded-lg bg-[#1d1711]/90 border border-[#6e5536] gap-0.5">
              <button
                type="button"
                onClick={() => onSelectDifficulty('normal')}
                className={`px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  difficulty === 'normal'
                    ? 'bg-[#d97706] text-[#1c1208]'
                    : 'text-[#d6cba8] hover:text-[#fef3c7]'
                }`}
              >
                {t.title.modeNormal}
              </button>
              <button
                type="button"
                onClick={() => onSelectDifficulty('hard')}
                className={`px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  difficulty === 'hard'
                    ? 'bg-[#e11d48] text-white'
                    : 'text-[#d6cba8] hover:text-[#fef3c7]'
                }`}
              >
                {t.title.modeHard}
              </button>
              <button
                type="button"
                onClick={() => onSelectDifficulty('endless')}
                className={`px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  difficulty === 'endless'
                    ? 'bg-[#059669] text-white'
                    : 'text-[#d6cba8] hover:text-[#fef3c7]'
                }`}
              >
                {t.title.modeEndless}
              </button>
            </div>
          </div>

          {/* Primary Action & Best Score */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="font-display px-8 py-3.5 rounded-lg bg-[#f59e0b] hover:bg-[#fbbf24] active:translate-y-0.5 text-[#1c1208] text-lg font-black shadow-[0_6px_0_#92400e] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fde047]"
            >
              {t.title.startButton}
            </button>

            {(bestScore > 0 || bestEndlessTime > 0) && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#d6cba8]">
                {bestScore > 0 && (
                  <div>
                    <span>{t.title.bestScore}</span>
                    <span className="mx-1.5 text-[#8c6d46]">·</span>
                    <span className="font-mono-num font-bold text-[#fef3c7] text-base">
                      {bestScore}
                    </span>
                  </div>
                )}
                {bestEndlessTime > 0 && (
                  <div>
                    <span>{t.title.bestEndless}</span>
                    <span className="mx-1.5 text-[#8c6d46]">·</span>
                    <span className="font-mono-num font-bold text-[#6ee7b7] text-base">
                      {t.hud.formatSeconds(bestEndlessTime)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Character & Predator Roster */}
        <CharacterGuide locale={locale} />
      </div>

      {/* Flat inline bottom control hint */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 md:px-14 pb-5 text-xs sm:text-sm text-[#d6cba8]/90">
        {t.title.controlsHint}
      </div>
    </div>
  );
};

