import React, { useState } from 'react';

type GuideTab = 'allies' | 'enemies' | 'gimmicks';

interface GuideEntry {
  id: string;
  name: string;
  role: string;
  description: string;
  accentColor: string;
}

const ALLY_ENTRIES: GuideEntry[] = [
  {
    id: 'normal',
    name: 'ふつうのどんぐり',
    role: '基本の群れ',
    description: '50匹の仲間と歩調を合わせて森を駆け抜け、巣穴を目指す。',
    accentColor: '#fbbf24',
  },
  {
    id: 'angel',
    name: '天使どんぐり',
    role: 'バリア · 減速オーラ',
    description: '捕食を1回防ぎ、周囲の天敵の動きを少し遅くする。',
    accentColor: '#fef08a',
  },
  {
    id: 'panic',
    name: 'ぴんくどんぐり',
    role: '高速 · すり抜け回避',
    description: '移動が速くダッシュ無敵が長い。たまに攻撃をかわす。',
    accentColor: '#f9a8d4',
  },
  {
    id: 'katana',
    name: '侍どんぐり',
    role: 'バリア · 反撃スタン',
    description: '1回耐えながら、襲ってきた天敵を斬ってひるませる。',
    accentColor: '#fca5a5',
  },
];

const ENEMY_ENTRIES: GuideEntry[] = [
  {
    id: 'squirrel',
    name: 'リス',
    role: '第1波〜 · 素早い飛びつき',
    description: '近くのどんぐりを狙い、赤い予告線のあと飛びかかる。',
    accentColor: '#fb923c',
  },
  {
    id: 'boar',
    name: 'イノシシ',
    role: '第1波〜 · 直線突進',
    description: '赤い帯の進路へ猛突進。岩や壁にぶつかると気絶する。',
    accentColor: '#d6cba8',
  },
  {
    id: 'fox',
    name: '先読みキツネ',
    role: '10秒〜 · 先回り＆端封じ',
    description: '逃げ先を読んで先回りし、接触でも食べる。端や角で加速。',
    accentColor: '#fdba74',
  },
  {
    id: 'crow',
    name: 'カラス',
    role: '第2波〜 · 上空急降下',
    description: '群れの周りを飛び回り、狙った地点へ上空から急降下。',
    accentColor: '#94a3b8',
  },
  {
    id: 'bear',
    name: 'クマ',
    role: '第2波〜 · 広範囲なぎ払い',
    description: '足は遅いが、赤い大きな円に入った群れをまとめて襲う。',
    accentColor: '#c08457',
  },
  {
    id: 'boss',
    name: '森のヌシ',
    role: '40秒出現 · ボス',
    description: '連続突進・踏みつけ・危険地帯を操る。突進を岩や落とし穴に誘導すると大ひるみ！',
    accentColor: '#fda4af',
  },
];

const GIMMICK_ENTRIES: GuideEntry[] = [
  {
    id: 'wind',
    name: '風ゾーン',
    role: 'ランダムに1つ · 期間限定',
    description: '一定時間だけランダムに出現。入ると群れが加速し、消えた後も確率で再び現れる。',
    accentColor: '#7dd3fc',
  },
  {
    id: 'mud',
    name: '泥沼',
    role: '広いぬかるみ · 足止め',
    description: '大きな泥の沼。上を通るとどんぐりも地上を走る天敵も移動速度が落ちる。',
    accentColor: '#d6b48c',
  },
  {
    id: 'pitfall',
    name: '落とし穴',
    role: 'マップに1つ · 敵で閉鎖',
    description: 'どんぐりは何匹でも落ち、敵が落ちた時だけ15秒間閉じる。ボス以外の地上天敵は一撃！',
    accentColor: '#fde68a',
  },
  {
    id: 'golden',
    name: '黄金の木の実',
    role: '超低確率 · 全員無敵',
    description: 'ごくまれに森へ現れる希少な木の実。拾うと4.5秒間すべてのどんぐりが無敵に。',
    accentColor: '#fde047',
  },
];

function renderPortrait(id: string): React.ReactNode {
  switch (id) {
    case 'normal':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <path d="M20 5 L21.5 10" stroke="#451a03" strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="20" cy="23" rx="9" ry="10" fill="#d97706" stroke="#1c1208" strokeWidth="2" />
          <path d="M9.5 15.5 C9.5 10 30.5 10 30.5 15.5 C30.5 18 26 18.5 20 18.5 C14 18.5 9.5 18 9.5 15.5 Z" fill="#78350f" stroke="#1c1208" strokeWidth="2" />
          <circle cx="17" cy="23.5" r="1.5" fill="#1c1008" />
          <circle cx="23" cy="23.5" r="1.5" fill="#1c1008" />
        </svg>
      );
    case 'angel':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <path d="M12 20 Q4 13 3 18 Q6 24 12 24 Z" fill="#ffffff" stroke="#1c1208" strokeWidth="1.5" />
          <path d="M28 20 Q36 13 37 18 Q34 24 28 24 Z" fill="#ffffff" stroke="#1c1208" strokeWidth="1.5" />
          <ellipse cx="20" cy="23.5" rx="8.5" ry="9.5" fill="#d97706" stroke="#1c1208" strokeWidth="2" />
          <path d="M10.5 16.5 C10.5 11.5 29.5 11.5 29.5 16.5 C29.5 18.8 25 19.2 20 19.2 C15 19.2 10.5 18.8 10.5 16.5 Z" fill="#78350f" stroke="#1c1208" strokeWidth="2" />
          <ellipse cx="20" cy="7.5" rx="7.5" ry="2.2" fill="none" stroke="#facc15" strokeWidth="2.2" />
          <circle cx="17" cy="24" r="1.4" fill="#1c1008" />
          <circle cx="23" cy="24" r="1.4" fill="#1c1008" />
        </svg>
      );
    case 'panic':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <path d="M20 5 L21.5 10" stroke="#451a03" strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="20" cy="23" rx="9" ry="10" fill="#f472b6" stroke="#1c1208" strokeWidth="2" />
          <path d="M9.5 15.5 C9.5 10 30.5 10 30.5 15.5 C30.5 18 26 18.5 20 18.5 C14 18.5 9.5 18 9.5 15.5 Z" fill="#8b6f5c" stroke="#1c1208" strokeWidth="2" />
          <path d="M13.5 19.6 L17.2 18.6 M26.5 19.6 L22.8 18.6" stroke="#1c1008" strokeWidth="1.2" strokeLinecap="round" />
          <g transform="translate(16.2, 22.8)">
            <path
              d="M0,0 L0.11,0.11 L0,0.33 L-0.34,0.34 L-0.65,0 L-0.57,-0.57 L0,-0.98 L0.80,-0.80 L1.30,0 L1.03,1.03 L0,1.63 L-1.26,1.26 L-1.95,0 L-1.49,-1.49 L0,-2.28 L1.72,-1.72 L2.55,0"
              fill="none"
              stroke="#1c1008"
              strokeWidth="1.15"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          <g transform="translate(23.8, 22.8)">
            <path
              d="M0,0 L0.11,0.11 L0,0.33 L-0.34,0.34 L-0.65,0 L-0.57,-0.57 L0,-0.98 L0.80,-0.80 L1.30,0 L1.03,1.03 L0,1.63 L-1.26,1.26 L-1.95,0 L-1.49,-1.49 L0,-2.28 L1.72,-1.72 L2.55,0"
              fill="none"
              stroke="#1c1008"
              strokeWidth="1.15"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          <ellipse cx="20" cy="28" rx="3" ry="2" fill="#ef4444" stroke="#1c1008" strokeWidth="1" />
        </svg>
      );
    case 'katana':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <ellipse cx="20" cy="32" rx="12" ry="4" fill="rgba(185,28,28,0.7)" />
          <ellipse cx="19" cy="23" rx="8.8" ry="9.8" fill="#d97706" stroke="#1c1208" strokeWidth="2" />
          <path d="M9 15.5 C9 10 29 10 29 15.5 C29 18 25 18.5 19 18.5 C13 18.5 9 18 9 15.5 Z" fill="#78350f" stroke="#1c1208" strokeWidth="2" />
          <g transform="translate(23,21) rotate(-35)">
            <rect x="0" y="-1.5" width="5" height="3" fill="#e2e8f0" stroke="#1c1008" strokeWidth="1" />
            <rect x="5" y="-3" width="2" height="6" fill="#334155" />
            <rect x="7" y="-1.6" width="7" height="3.2" fill="#94a3b8" stroke="#1c1008" strokeWidth="1" />
          </g>
          <circle cx="16" cy="23.5" r="1.5" fill="#1c1008" />
          <circle cx="21.5" cy="23.5" r="1.5" fill="#1c1008" />
        </svg>
      );
    case 'squirrel':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <ellipse cx="11" cy="17" rx="6.5" ry="9.5" transform="rotate(-25 11 17)" fill="#c2410c" stroke="#291206" strokeWidth="2" />
          <ellipse cx="22" cy="24" rx="9" ry="8" fill="#ea580c" stroke="#291206" strokeWidth="2" />
          <polygon points="22,16 25,9 28,16" fill="#ea580c" stroke="#291206" strokeWidth="1.8" />
          <circle cx="26.5" cy="22" r="1.6" fill="#1c1008" />
        </svg>
      );
    case 'boar':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <ellipse cx="18" cy="22" rx="12" ry="9.5" fill="#573b2c" stroke="#1f120b" strokeWidth="2" />
          <ellipse cx="16" cy="14" rx="7" ry="2.5" fill="#332016" />
          <ellipse cx="30" cy="23.5" rx="3.5" ry="4.5" fill="#9a6b54" stroke="#1f120b" strokeWidth="1.6" />
          <polygon points="27,26 34,20 30,28" fill="#fef3c7" stroke="#1f120b" strokeWidth="1.2" />
          <circle cx="24" cy="19.5" r="1.7" fill="#f43f5e" />
        </svg>
      );
    case 'fox':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <ellipse cx="10" cy="21" rx="7.5" ry="4.5" transform="rotate(-20 10 21)" fill="#ea580c" stroke="#291206" strokeWidth="1.8" />
          <ellipse cx="5" cy="19" rx="3" ry="2.2" transform="rotate(-20 5 19)" fill="#fffbeb" />
          <ellipse cx="21" cy="23" rx="9.5" ry="7" fill="#f97316" stroke="#291206" strokeWidth="2" />
          <polygon points="21,16 24,8 28,17" fill="#f97316" stroke="#291206" strokeWidth="1.8" />
          <polygon points="22.8,11.5 24,8 25.8,11.5" fill="#291206" />
          <polygon points="27,20 35,23.5 27,27" fill="#fffbeb" stroke="#291206" strokeWidth="1.5" />
          <circle cx="26.5" cy="20.5" r="1.6" fill="#fef08a" />
        </svg>
      );
    case 'crow':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <path d="M16 22 Q8 11 4 19 Q10 25 16 24 Z" fill="#1e293b" stroke="#090d16" strokeWidth="1.8" />
          <ellipse cx="21" cy="22" rx="8.5" ry="6.2" fill="#1e293b" stroke="#090d16" strokeWidth="2" />
          <polygon points="28,20 36,22.5 28,25" fill="#facc15" stroke="#090d16" strokeWidth="1.5" />
          <circle cx="25" cy="20.5" r="1.4" fill="#f8fafc" />
        </svg>
      );
    case 'bear':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <circle cx="13" cy="11" r="4" fill="#6b442a" stroke="#24140a" strokeWidth="1.8" />
          <circle cx="27" cy="11" r="4" fill="#6b442a" stroke="#24140a" strokeWidth="1.8" />
          <circle cx="20" cy="22" r="12.5" fill="#6b442a" stroke="#24140a" strokeWidth="2.2" />
          <ellipse cx="24" cy="24" rx="5.5" ry="4.2" fill="#b0825b" stroke="#24140a" strokeWidth="1.6" />
          <circle cx="27" cy="23" r="1.8" fill="#1a0e07" />
          <circle cx="23" cy="18.5" r="1.5" fill="#1a0e07" />
        </svg>
      );
    case 'wind':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <circle cx="20" cy="20" r="14" fill="rgba(56,189,248,0.18)" />
          <path d="M10 17 A10 10 0 0 1 28 13" fill="none" stroke="#7dd3fc" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M29 22 A10 10 0 0 1 11 26" fill="none" stroke="#6ee7b7" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M15 20 A5 5 0 0 1 25 20" fill="none" stroke="#bae6fd" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'mud':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <ellipse cx="20" cy="21" rx="14" ry="10.5" fill="#442b16" stroke="#28180c" strokeWidth="2" />
          <ellipse cx="17" cy="22" rx="8" ry="5" fill="#2e1c0e" />
          <circle cx="25" cy="18" r="2.2" fill="#a1764c" opacity="0.65" />
          <circle cx="14" cy="23" r="1.6" fill="#a1764c" opacity="0.55" />
        </svg>
      );
    case 'pitfall':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <circle cx="20" cy="20" r="12.5" fill="#140c07" stroke="#fbbf24" strokeWidth="2" strokeDasharray="4 3" />
          <line x1="11" y1="16" x2="29" y2="24" stroke="#925e2e" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="13" y1="27" x2="27" y2="13" stroke="#925e2e" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'golden':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <circle cx="20" cy="21" r="14" fill="rgba(250,204,21,0.22)" />
          <path d="M20 6 L21.5 11" stroke="#78350f" strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="20" cy="24" rx="8.5" ry="9.5" fill="#facc15" stroke="#451a03" strokeWidth="2" />
          <ellipse cx="17" cy="22" rx="2.2" ry="4" fill="#fef9c3" />
          <path d="M10 17 C10 11.5 30 11.5 30 17 C30 19.2 25.5 19.6 20 19.6 C14.5 19.6 10 19.2 10 17 Z" fill="#b45309" stroke="#451a03" strokeWidth="2" />
        </svg>
      );
    case 'boss':
    default:
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <path d="M14 11 L10 4 L7 6 M11 7 L14 4" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <path d="M26 11 L30 4 L33 6 M29 7 L26 4" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <circle cx="11.5" cy="13" r="3.6" fill="#3b2314" stroke="#140b05" strokeWidth="1.6" />
          <circle cx="28.5" cy="13" r="3.6" fill="#3b2314" stroke="#140b05" strokeWidth="1.6" />
          <circle cx="20" cy="23" r="13" fill="#2e1a10" stroke="#140b05" strokeWidth="2.2" />
          <path d="M14 15 L22 19" stroke="#e11d48" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="24" cy="25" rx="5.8" ry="4.4" fill="#7c5338" stroke="#140b05" strokeWidth="1.6" />
          <circle cx="23.5" cy="19.5" r="1.9" fill="#f43f5e" />
          <circle cx="28" cy="24" r="1.8" fill="#140b05" />
        </svg>
      );
  }
}

export const CharacterGuide: React.FC = () => {
  const [tab, setTab] = useState<GuideTab>('enemies');
  const entries =
    tab === 'allies'
      ? ALLY_ENTRIES
      : tab === 'gimmicks'
      ? GIMMICK_ENTRIES
      : ENEMY_ENTRIES;

  return (
    <section
      aria-label="キャラクター・ギミック図鑑"
      className="wood-plaque rounded-xl p-4 sm:p-5 w-full max-w-md pointer-events-auto flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-sm sm:text-base font-black text-[#fef3c7] whitespace-nowrap">
          森の図鑑
        </h2>
        <div
          role="tablist"
          aria-label="図鑑カテゴリ"
          className="inline-flex p-0.5 rounded-lg bg-[#14100b] border border-[#6e5536]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'enemies'}
            onClick={() => setTab('enemies')}
            className={`px-2.5 py-1 text-[11px] sm:text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'enemies'
                ? 'bg-[#e11d48] text-white'
                : 'text-[#d6cba8] hover:text-[#fef3c7]'
            }`}
          >
            天敵 (6)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'allies'}
            onClick={() => setTab('allies')}
            className={`px-2.5 py-1 text-[11px] sm:text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'allies'
                ? 'bg-[#d97706] text-[#1c1208]'
                : 'text-[#d6cba8] hover:text-[#fef3c7]'
            }`}
          >
            なかま (4)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'gimmicks'}
            onClick={() => setTab('gimmicks')}
            className={`px-2.5 py-1 text-[11px] sm:text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'gimmicks'
                ? 'bg-[#059669] text-white'
                : 'text-[#d6cba8] hover:text-[#fef3c7]'
            }`}
          >
            ギミック (4)
          </button>
        </div>
      </div>

      <ul className="divide-y divide-[#6e5536]/45">
        {entries.map((entry) => (
          <li key={entry.id} className="py-2 first:pt-0.5 last:pb-0 flex items-center gap-3">
            {renderPortrait(entry.id)}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span
                  className="font-display text-sm font-black leading-tight"
                  style={{ color: entry.accentColor }}
                >
                  {entry.name}
                </span>
                <span className="text-[11px] text-[#b5a888] leading-tight">
                  {entry.role}
                </span>
              </div>
              <p className="text-xs text-[#e7e0cc] leading-snug mt-0.5">
                {entry.description}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};
