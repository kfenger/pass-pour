import type { ModeId } from '../game/types';
import { useApp } from '../app-context';

/**
 * Short looping animations that show how a game works — a tiny "video"
 * made of CSS, so it costs no download and works offline.
 */
/** every game has its own little demo */
export const DEMO_MODES: ModeId[] = [
  'snus', 'mix', 'drink-if', 'never', 'most-likely', 'wyr', 'truth-dare', 'higher-lower', 'opus', 'b2b', 'bomb', 'kings', 'bus', 'dice', 'spin', 'custom',
  'jul-mix', 'jul-quiz', 'jul-never', 'jul-likely',
  'c-roulette', 'c-blackjack', 'c-poker', 'horse', 'c-highcard', 'c-updown', 'c-redblack', 'c-oddeven',
  'board',
];

const Card = ({ v, red, className = '' }: { v: string; red?: boolean; className?: string }) => (
  <span className={`demo-card ${red ? 'red' : ''} ${className}`}>{v}</span>
);
const Back = ({ className = '' }: { className?: string }) => <span className={`demo-card back ${className}`} />;

const Face = ({ c, className = '' }: { c: string; className?: string }) => (
  <span className={`demo-face ${className}`} style={{ background: c }} />
);


/** A stack of cards: the first is swiped away and the next one appears. */
function Swipe({ a, b, color, pop }: { a: React.ReactNode; b: React.ReactNode; color: string; pop?: React.ReactNode }) {
  return (
    <div className="demo demo-swipe">
      <span className="sw-card sw-under" style={{ background: color }} />
      <span className="sw-card sw-b" style={{ background: color }}>{b}</span>
      <span className="sw-card sw-a" style={{ background: color }}>{a}</span>
      <span className="finger sw-finger">👆</span>
      {pop && <span className="pop pop-sw">{pop}</span>}
    </div>
  );
}

/** Faces in a row; some of them drink. */
function Drinkers({ q, color, drink }: { q: React.ReactNode; color: string; drink: number[] }) {
  const faces = ['#FF375F', '#FF9F0A', '#30D158', '#0A84FF'];
  return (
    <div className="demo demo-drinkers">
      <span className="dr-card" style={{ background: color }}>{q}</span>
      {faces.map((c, i) => (
        <span key={c} className="dr-slot" style={{ left: `${14 + i * 22}%` }}>
          <Face c={c} />
          {drink.includes(i) && <span className="dr-sip" style={{ animationDelay: `${0.1 * i}s` }}>🍺</span>}
        </span>
      ))}
    </div>
  );
}

export function RulesDemo({ mode }: { mode: ModeId }) {
  const { t } = useApp();
  let stage: React.ReactNode = null;
  switch (mode) {
    case 'snus':
      stage = (
        <div className="demo demo-snus">
          <Face c="#FF375F" className="p1" />
          <Face c="#FF9F0A" className="p2" />
          <Face c="#30D158" className="p3" />
          <Face c="#0A84FF" className="p4" />
          <span className="demo-q">“?”</span>
          <span className="snus-box" />
          <span className="pop pop-main">+2 🍺</span>
          <span className="pop pop-l">+1</span>
          <span className="pop pop-r">+1</span>
        </div>
      );
      break;
    case 'bus':
      stage = (
        <div className="demo demo-bus">
          <div className="d-row r3"><Back /></div>
          <div className="d-row r2"><Back /><Back /></div>
          <div className="d-row r1">
            <Back className="hide1" />
            <Card v="7♣" className="show1" />
            <Back />
          </div>
          <div className="d-row r2b">
            <Back className="hide2" />
            <Card v="K♦" red className="show2 bad" />
          </div>
          <span className="finger">👆</span>
          <span className="pop pop-bus">🍺 2</span>
        </div>
      );
      break;
    case 'horse':
      stage = (
        <div className="demo demo-horse">
          {['♠', '♥', '♦', '♣'].map((s, i) => (
            <div className="d-lane" key={s}>
              <span className={`d-horse h${i}`}>
                <span className="runner">🐎</span>
                <b className={i === 1 || i === 2 ? 'red' : ''}>{s}</b>
              </span>
            </div>
          ))}
          <span className="pop pop-horse">🏆 ♦</span>
        </div>
      );
      break;
    case 'dice':
      stage = (
        <div className="demo demo-dice">
          <span className="d-die d1">⚂</span>
          <span className="d-die d2">⚃</span>
          <span className="pop pop-dice">3 + 4 = 7 → 👈 🍺</span>
        </div>
      );
      break;
    case 'board':
      stage = (
        <div className="demo demo-board">
          {['🚩', '🍺', '↔️', '🚀', '🎯', '🍻'].map((e, i) => (
            <span key={i} className={`db-sq s${i}`}>{e}</span>
          ))}
          <span className="db-die">⚂</span>
          <span className="db-pawn" />
          <span className="pop pop-board">🍻 +1</span>
        </div>
      );
      break;
    case 'kings':
      stage = (
        <div className="demo demo-kings">
          {Array.from({ length: 18 }, (_, i) => {
            const a = (i / 18) * Math.PI * 2 - Math.PI / 2;
            return (
              <span
                key={i}
                className={`demo-card back ring-dot${i === 4 ? ' taken' : ''}`}
                style={{ left: `${50 + 40 * Math.cos(a)}%`, top: `${50 + 40 * Math.sin(a)}%`, transform: `translate(-50%, -50%) rotate(${(i / 18) * 360 + 90}deg)` }}
              />
            );
          })}
          <span className="d-cup">🍺</span>
          <Card v="K♥" red className="d-drawn" />
          <span className="pop pop-kings">👑 1/4</span>
        </div>
      );
      break;
    case 'higher-lower':
      stage = (
        <div className="demo demo-hl">
          <Card v="5♠" className="hl-a" />
          <span className="hl-arrow">⬆️</span>
          <Card v="9♥" red className="hl-b" />
          <span className="pop pop-hl">✓</span>
        </div>
      );
      break;
    case 'bomb':
      stage = (
        <div className="demo demo-bomb">
          <Face c="#FF375F" className="b1" />
          <Face c="#30D158" className="b2" />
          <Face c="#0A84FF" className="b3" />
          <span className="d-bomb">💣</span>
          <span className="d-boom">💥</span>
        </div>
      );
      break;
    case 'most-likely':
      stage = (
        <div className="demo demo-ml">
          <Face c="#FF375F" className="m1" />
          <Face c="#FF9F0A" className="m2" />
          <Face c="#0A84FF" className="m3 target" />
          <span className="pt pt1">👉</span>
          <span className="pt pt2">👉</span>
          <span className="pop pop-ml">+2 🍺</span>
        </div>
      );
      break;
    case 'mix':
      stage = <Swipe color="#FF2D55" a="🍻" b="🎲" pop="+2 🍺" />;
      break;
    case 'drink-if':
      stage = <Drinkers color="#FF9F0A" q="🍺 if… 👟" drink={[0, 2]} />;
      break;
    case 'never':
    case 'jul-never':
      stage = <Drinkers color={mode === 'never' ? '#30B0C7' : '#1E8449'} q={mode === 'never' ? '🙅 …?' : '🎅 …?'} drink={[1, 3]} />;
      break;
    case 'custom':
      stage = <Swipe color="#AC8E68" a="✍️" b="📝" />;
      break;
    case 'jul-mix':
      stage = <Swipe color="#B3261E" a="🎄" b="🎅" pop="🎅 +2" />;
      break;
    case 'jul-likely':
      stage = (
        <div className="demo demo-ml">
          <Face c="#C0392B" className="m1" />
          <Face c="#1E8449" className="m2" />
          <Face c="#D4AC0D" className="m3 target" />
          <span className="pt pt1">👉</span>
          <span className="pt pt2">👉</span>
          <span className="pop pop-ml">🦌 +2 🍺</span>
        </div>
      );
      break;
    case 'wyr':
      stage = (
        <div className="demo demo-wyr">
          <span className="wyr-opt a">A</span>
          <span className="wyr-opt b">B</span>
          <span className="finger wyr-f1">👆</span>
          <span className="finger wyr-f2">👆</span>
          <span className="finger wyr-f3">👆</span>
          <span className="pop pop-wyr">B 🍺</span>
        </div>
      );
      break;
    case 'truth-dare':
      stage = (
        <div className="demo demo-td">
          <span className="td-btn t">🤔</span>
          <span className="td-btn d">🔥</span>
          <span className="finger td-finger">👆</span>
          <span className="td-card">🔥 !</span>
        </div>
      );
      break;
    case 'b2b':
      stage = (
        <div className="demo demo-b2b">
          <Face c="#FF375F" className="bb1" />
          <Face c="#0A84FF" className="bb2" />
          <span className="bb-hand h1">✋</span>
          <span className="bb-hand h2">✋</span>
          <span className="pop pop-b2b">≠ → 🍺🍺</span>
        </div>
      );
      break;
    case 'spin':
      stage = (
        <div className="demo demo-spin">
          {['#FF375F', '#FF9F0A', '#30D158', '#0A84FF'].map((c, i) => (
            <Face key={c} c={c} className={`sp${i}`} />
          ))}
          <span className="sp-bottle">🍾</span>
          <span className="pop pop-spin">🎤 / 🍺</span>
        </div>
      );
      break;
    case 'opus':
      stage = (
        <div className="demo demo-opus">
          <span className="op-eq"><i /><i /><i /><i /><i /></span>
          <Face c="#FF375F" className="op1" />
          <Face c="#30D158" className="op2" />
          <Face c="#0A84FF" className="op3" />
          <span className="op-die">🎲</span>
          <span className="pop op-six">6!</span>
          <span className="op-boom">💥</span>
        </div>
      );
      break;
    case 'jul-quiz':
      stage = (
        <div className="demo demo-quizflip">
          <span className="qd-card">
            <span className="qd-face qd-front">❄️ ?</span>
            <span className="qd-face qd-back">✨ !</span>
          </span>
          <span className="finger qd-finger">👆</span>
        </div>
      );
      break;
    case 'c-roulette':
      stage = (
        <div className="demo demo-roul">
          <span className="rl-wheel" />
          <span className="rl-ball" />
          <span className="rl-chip">25</span>
          <span className="pop pop-roul">🔴 ×2</span>
        </div>
      );
      break;
    case 'c-blackjack':
      stage = (
        <div className="demo demo-bj">
          <Back className="bj-d1" />
          <Card v="9♠" className="bj-d2" />
          <Card v="A♥" red className="bj-p1" />
          <Card v="K♣" className="bj-p2" />
          <span className="pop pop-bj">21! 🪙 ×2.5</span>
        </div>
      );
      break;
    case 'c-poker':
      stage = (
        <div className="demo demo-pk">
          {['Q♥', '7♣', 'Q♠', '2♦', 'K♥'].map((v, i) => (
            <Card key={v} v={v} red={v.includes('♥') || v.includes('♦')} className={`pk-b b${i}`} />
          ))}
          <Card v="Q♦" red className="pk-h h1" />
          <Card v="K♠" className="pk-h h2" />
          <span className="pop pop-pk">🏆 🪙</span>
        </div>
      );
      break;
    case 'c-highcard':
      stage = (
        <div className="demo demo-hc">
          <Card v="5♣" className="hc1" />
          <Card v="K♥" red className="hc2 best" />
          <Card v="9♠" className="hc3" />
          <span className="pop pop-hc">🪙🪙🪙</span>
        </div>
      );
      break;
    case 'c-updown':
      stage = (
        <div className="demo demo-hl">
          <Card v="6♣" className="hl-a" />
          <span className="hl-arrow">⬆️</span>
          <Card v="J♦" red className="hl-b" />
          <span className="pop pop-hl">🪙 ×2</span>
        </div>
      );
      break;
    case 'c-redblack':
      stage = (
        <div className="demo demo-rb">
          <span className="rb-pick red">🔴</span>
          <span className="rb-pick black">⚫</span>
          <span className="finger rb-finger">👆</span>
          <Card v="Q♥" red className="rb-card" />
          <span className="pop pop-rb">✓ 🪙 ×2</span>
        </div>
      );
      break;
    case 'c-oddeven':
      stage = (
        <div className="demo demo-dice">
          <span className="d-die d1">⚂</span>
          <span className="d-die d2">⚃</span>
          <span className="pop pop-dice">3 + 4 = 7 🍀 ×3</span>
        </div>
      );
      break;
    default:
      return null;
  }
  return (
    <figure className="demo-wrap" aria-label={t.rules.demo}>
      {stage}
      <figcaption>▶ {t.rules.demo}</figcaption>
    </figure>
  );
}

/** Classic games that have a little animation of their own. */
export function ClassicDemo({ id }: { id: string }) {
  const { t } = useApp();
  if (id !== 'edge') return null;
  return (
    <figure className="demo-wrap" aria-label={t.rules.demo}>
      {/* seen from the side: the hand is hooked over the table edge. Only the middle finger lies
          on top (no stretching); the other fingers and the thumb grip under the table top.
          The finger reaches the glass, so the glass gets pushed further in. */}
      <div className="demo demo-edge">
        <svg viewBox="0 0 360 160" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
          <defs>
            <linearGradient id="edge-wood" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#b07a44" />
              <stop offset="0.2" stopColor="#8a5a32" />
              <stop offset="1" stopColor="#6e4524" />
            </linearGradient>
          </defs>
          <rect className="edge-leg" x="120" y="108" width="12" height="60" />
          <rect x="-10" y="92" width="240" height="18" rx="3" fill="url(#edge-wood)" />
          <g className="edge-glass">
            <text x="150" y="90" fontSize="30">🍺</text>
          </g>
          <g className="edge-hand">
            {/* sleeve and forearm, coming up from below */}
            <path className="sleeve" d="M372 190 L318 150" />
            <path className="skin arm" d="M322 154 L254 108" />
            {/* the other fingers and the thumb: down over the edge, gripping under the table top */}
            <path className="skin finger under" d="M238 100 L235 118 L214 119" />
            <path className="skin finger under2" d="M246 104 L243 125 L222 127" />
            <path className="skin thumb" d="M256 116 L246 136 L226 136" />
            {/* back of the hand, hooked over the corner */}
            <ellipse className="skin-fill" cx="245" cy="102" rx="17" ry="15" />
            {/* the middle finger: flat on top of the table, pointing in */}
            <path className="skin finger mid" d="M238 87.5 L186 87.5" />
            <ellipse className="nail" cx="187" cy="85.8" rx="4.5" ry="1.8" />
          </g>
        </svg>
        <span className="pop edge-pop">👉 ✓</span>
      </div>
      <figcaption>▶ {t.rules.demo}</figcaption>
    </figure>
  );
}
