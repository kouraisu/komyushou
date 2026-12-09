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
  const isEndless = hud.difficulty === 'endless';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-6 bg-[#0d140d]/65">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-heading"
        className="wood-plaque rounded-xl p-7 sm:p-8 w-full max-w-md flex flex-col gap-6"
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
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2
                  id="modal-heading"
                  className={`font-display text-3xl font-black ${
                    isVictory ? 'text-[#6ee7b7]' : isEndless ? 'text-[#fbbf24]' : 'text-[#fda4af]'
                  }`}
                >
                  {isVictory ? '脱出成功！' : isEndless ? 'エンドレス終了！' : '全滅… どんぐり完食！'}
                </h2>
                <p className="text-sm text-[#d6cba8] mt-1">
                  {isVictory
                    ? '捕食者の追撃を振り切り、森の巣穴へ逃げ切りました。'
                    : isEndless
                    ? `森の中で ${Math.floor(hud.elapsedTime)}秒 生き延びました！`
                    : '森の動物たちにすべてのどんぐりが食べられてしまいました。'}
                </p>
              </div>
              {(isVictory || isEndless) && (
                <div className="flex flex-col items-center justify-center w-14 h-14 rounded-lg bg-[#064e3b] border border-[#34d399] shrink-0">
                  <span className="text-[10px] font-bold text-[#a7f3d0]">RANK</span>
                  <span className="font-display text-2xl font-black text-[#fef3c7] leading-none">
                    {hud.rank}
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg bg-[#15110d] border border-[#5e4931] p-3">
                <div className="text-[11px] text-[#b5a888]">
                  {isVictory ? '脱出どんぐり' : isEndless ? '最高記録' : '到達ウェーブ'}
                </div>
                <div className="font-mono-num text-xl font-bold text-[#fef3c7] mt-1">
                  {isVictory ? `${hud.rescuedAcorns}匹` : isEndless ? `${hud.bestEndlessTime}秒` : `第${hud.wave}波`}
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
                もう一度逃げる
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
