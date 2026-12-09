import React from 'react';
import { HudSnapshot } from '../game/types';

interface StatusModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export const StatusModal: React.FC<StatusModalProps> = ({
  hud,
  onResume,
  onRestart,
  onReturnTitle,
}) => {
  if (hud.phase !== 'paused' && hud.phase !== 'gameover') {
    return null;
  }

  const isPaused = hud.phase === 'paused';
  const isVictory = hud.phase === 'gameover' && hud.outcome === 'victory';
  const isDawnVictory = isVictory && hud.victoryReason === 'dawn';
  const isEndless = hud.difficulty === 'endless';
  const burrowRescued = Math.max(0, hud.rescuedAcorns - hud.forestSurvivors);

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
            <div className="flex flex-col gap-1">
              <h2 id="modal-heading" className="font-display text-3xl font-black text-[#fef3c7]">
                一時停止
              </h2>
              <p className="text-sm text-[#d6cba8]">
                残りどんぐり <span className="font-mono-num font-bold text-[#fef3c7]">{hud.aliveAcorns}</span> 匹
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={onResume}
                className="font-display w-full py-3 rounded-lg bg-[#f59e0b] hover:bg-[#fbbf24] text-[#1c1208] font-black text-base cursor-pointer transition-colors"
              >
                ゲームを再開
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="w-full py-2.5 rounded-lg bg-[#2e241a] hover:bg-[#3d3023] border border-[#8c6d46] text-[#fef3c7] font-bold text-sm cursor-pointer transition-colors"
              >
                最初からやり直す
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="w-full py-2.5 rounded-lg text-[#d6cba8] hover:text-[#fef3c7] font-bold text-sm cursor-pointer transition-colors"
              >
                タイトルへ戻る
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
                      特殊勝利 · 夜明けまで生存達成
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
                      ? '夜明けの生還！'
                      : isVictory
                      ? '脱出成功！'
                      : isEndless
                      ? 'エンドレス終了！'
                      : '全滅… どんぐり完食！'}
                  </h2>
                  <p className="text-sm text-[#e7e0cc] mt-1 leading-relaxed">
                    {isDawnVictory
                      ? burrowRescued > 0
                        ? '森に朝日が差し込み、外で耐え抜いた仲間も捕食者を退けて生還しました！'
                        : '巣穴に逃げ込まず森の中で朝を迎え、捕食者たちをすべて退散させました！'
                      : isVictory
                      ? '捕食者の追撃を振り切り、森の巣穴へ逃げ切りました。'
                      : isEndless
                      ? `森の中で ${Math.floor(hud.elapsedTime)}秒 生き延びました！`
                      : '森の動物たちにすべてのどんぐりが食べられてしまいました。'}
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
                    RANK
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
                    ? '森で生還'
                    : isVictory
                    ? '脱出どんぐり'
                    : isEndless
                    ? '最高記録'
                    : '到達ウェーブ'}
                </div>
                <div className="font-mono-num text-xl font-bold text-[#fef3c7] mt-1">
                  {isDawnVictory
                    ? `${hud.rescuedAcorns}匹`
                    : isVictory
                    ? `${hud.rescuedAcorns}匹`
                    : isEndless
                    ? `${hud.bestEndlessTime}秒`
                    : `第${hud.wave}波`}
                </div>
              </div>
              <div className="rounded-lg bg-[#15110d] border border-[#5e4931] p-3">
                <div className="text-[11px] text-[#b5a888]">生存時間</div>
                <div className="font-mono-num text-xl font-bold text-[#fef3c7] mt-1">
                  {Math.floor(hud.elapsedTime)}秒
                </div>
              </div>
              <div className="rounded-lg bg-[#15110d] border border-[#5e4931] p-3">
                <div className="text-[11px] text-[#b5a888]">スコア</div>
                <div className="font-mono-num text-xl font-bold text-[#fbbf24] mt-1">
                  {hud.score}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#d6cba8]">
              <span>捕食された数: <strong className="font-mono-num text-[#fda4af]">{hud.eatenAcorns}匹</strong></span>
              {isDawnVictory && (
                <span className="text-[#fde047] font-bold">夜明けボーナス +500</span>
              )}
              {hud.bossStuns > 0 && (
                <span>ギミック撃退: <strong className="font-mono-num text-[#6ee7b7]">{hud.bossStuns}回</strong></span>
              )}
              <span>自己ベスト: <strong className="font-mono-num text-[#fef3c7]">{hud.bestScore}</strong></span>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={onRestart}
                className="font-display w-full py-3 rounded-lg bg-[#f59e0b] hover:bg-[#fbbf24] text-[#1c1208] font-black text-base cursor-pointer transition-colors"
              >
                {isDawnVictory ? 'もう一度遊ぶ' : 'もう一度逃げる'}
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="w-full py-2.5 rounded-lg bg-[#2e241a] hover:bg-[#3d3023] border border-[#8c6d46] text-[#fef3c7] font-bold text-sm cursor-pointer transition-colors"
              >
                タイトルへ戻る
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
