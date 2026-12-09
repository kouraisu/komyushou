import React from 'react';
import { DifficultyMode } from '../game/types';
import { CharacterGuide } from './CharacterGuide';

interface TitleOverlayProps {
  difficulty: DifficultyMode;
  bestScore: number;
  bestEndlessTime: number;
  onSelectDifficulty: (mode: DifficultyMode) => void;
  onStart: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  difficulty,
  bestScore,
  bestEndlessTime,
  onSelectDifficulty,
  onStart,
}) => {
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

      {/* Main Title & Character Guide Container */}
      <div className="relative z-10 flex-1 w-full max-w-6xl mx-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 lg:gap-10 px-5 sm:px-8 md:px-14 py-6 sm:py-8">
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
                どんぐりパニック！
              </h1>
              <p className="font-display text-base sm:text-xl font-bold text-[#fbbf24] mt-0.5">
                〜森の逃走劇〜
              </p>
            </div>
          </div>

          <p className="text-sm sm:text-base text-[#e7e0cc] leading-relaxed max-w-lg">
            50匹のどんぐりをひとつの群れで操り、先読みキツネやボス「森のヌシ」から逃げ切れ！森の「風ゾーン」「泥沼」「落とし穴」や無敵になる「黄金の木の実」を活かし、巣穴脱出やエンドレス記録に挑もう。
          </p>

          {/* Difficulty Selection */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold tracking-wider text-[#d6cba8]">モード・難易度</span>
            <div className="inline-flex p-1 rounded-lg bg-[#1d1711]/90 border border-[#6e5536]">
              <button
                type="button"
                onClick={() => onSelectDifficulty('normal')}
                className={`px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
                className={`px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  difficulty === 'hard'
                    ? 'bg-[#e11d48] text-white'
                    : 'text-[#d6cba8] hover:text-[#fef3c7]'
                }`}
              >
                ハード（猛追）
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
                エンドレス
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
              ゲームスタート
            </button>

            {(bestScore > 0 || bestEndlessTime > 0) && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#d6cba8]">
                {bestScore > 0 && (
                  <div>
                    <span>自己ベスト</span>
                    <span className="mx-1.5 text-[#8c6d46]">·</span>
                    <span className="font-mono-num font-bold text-[#fef3c7] text-base">
                      {bestScore}
                    </span>
                  </div>
                )}
                {bestEndlessTime > 0 && (
                  <div>
                    <span>エンドレス最高</span>
                    <span className="mx-1.5 text-[#8c6d46]">·</span>
                    <span className="font-mono-num font-bold text-[#6ee7b7] text-base">
                      {bestEndlessTime}秒
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Character & Predator Roster */}
        <CharacterGuide />
      </div>

      {/* Flat inline bottom control hint */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 md:px-14 pb-5 text-xs sm:text-sm text-[#d6cba8]/90">
        PC: WASD/矢印・クリック長押し · Space: ダッシュ · Shift: 密集 · F: 衝撃波 ｜ スマホ: 左スティック＆画面長押し移動 · 右ボタンでアクション
      </div>
    </div>
  );
};

