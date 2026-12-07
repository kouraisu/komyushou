import React from 'react';
import { DifficultyMode } from '../game/types';

interface TitleOverlayProps {
  difficulty: DifficultyMode;
  bestScore: number;
  onSelectDifficulty: (mode: DifficultyMode) => void;
  onStart: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  difficulty,
  bestScore,
  onSelectDifficulty,
  onStart,
}) => {
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between">
      {/* Calm woodland shadow scrim on left third so typography stays crisp without blurring the live forest */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(95deg, rgba(16, 25, 16, 0.90) 0%, rgba(16, 25, 16, 0.68) 44%, rgba(16, 25, 16, 0.14) 100%)',
        }}
      />

      {/* Main Title Anchor */}
      <div className="relative z-10 flex-1 flex items-center px-8 md:px-16 max-w-2xl">
        <div className="pointer-events-auto flex flex-col items-start gap-6">
          {/* Bespoke Inline SVG Acorn Crest & Display Title Lockup */}
          <div className="flex items-center gap-4">
            <svg
              viewBox="0 0 64 64"
              className="w-16 h-16 shrink-0 drop-shadow-[0_4px_10px_rgba(0,0,0,0.55)]"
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
              <h1 className="font-display text-4xl sm:text-5xl font-black tracking-tight text-[#fef3c7] hud-text-stroke leading-tight">
                どんぐりパニック！
              </h1>
              <p className="font-display text-lg sm:text-xl font-bold text-[#fbbf24] mt-0.5">
                〜森の逃走劇〜
              </p>
            </div>
          </div>

          <p className="text-base sm:text-lg text-[#e7e0cc] leading-relaxed max-w-md">
            50匹のどんぐりをひとつの群れで操り、次々と襲いかかるリス・イノシシ・カラス・クマから1匹でも多く逃げ切れ。
          </p>

          {/* Difficulty Selection */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold tracking-wider text-[#d6cba8]">難易度</span>
            <div className="inline-flex p-1 rounded-lg bg-[#1d1711]/90 border border-[#6e5536]">
              <button
                type="button"
                onClick={() => onSelectDifficulty('normal')}
                className={`px-4 py-2 text-sm font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  difficulty === 'normal'
                    ? 'bg-[#d97706] text-[#1c1208]'
                    : 'text-[#d6cba8] hover:text-[#fef3c7]'
                }`}
              >
                ふつう
              </button>
              <button
                type="button"
                onClick={() => onSelectDifficulty('hard')}
                className={`px-4 py-2 text-sm font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  difficulty === 'hard'
                    ? 'bg-[#e11d48] text-white'
                    : 'text-[#d6cba8] hover:text-[#fef3c7]'
                }`}
              >
                ハード（猛追）
              </button>
            </div>
          </div>

          {/* Primary Action & Best Score */}
          <div className="flex flex-wrap items-center gap-5 pt-1">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="font-display px-8 py-3.5 rounded-lg bg-[#f59e0b] hover:bg-[#fbbf24] active:translate-y-0.5 text-[#1c1208] text-lg font-black shadow-[0_6px_0_#92400e] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fde047]"
            >
              ゲームスタート
            </button>

            {bestScore > 0 && (
              <div className="text-sm text-[#d6cba8]">
                <span>自己ベスト</span>
                <span className="mx-2 text-[#8c6d46]">·</span>
                <span className="font-mono-num font-bold text-[#fef3c7] text-base">
                  {bestScore}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Flat inline bottom control hint */}
      <div className="relative z-10 px-8 md:px-16 pb-6 text-xs sm:text-sm text-[#d6cba8]/90">
        WASD / 矢印・ドラッグ: 群れ移動 · Space: ダッシュ · Shift: 密集陣形 · F: 衝撃波 · Esc: ポーズ
      </div>
    </div>
  );
};
