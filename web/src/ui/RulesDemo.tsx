import type { ModeId } from '../game/types';
import { useApp } from '../app-context';

/**
 * Short looping animations that show how a game works — a tiny "video"
 * made of CSS, so it costs no download and works offline.
 */
export const DEMO_MODES: ModeId[] = ['snus', 'bus', 'horse', 'dice', 'kings', 'higher-lower', 'bomb', 'most-likely'];

const Card = ({ v, red, className = '' }: { v: string; red?: boolean; className?: string }) => (
  <span className={`demo-card ${red ? 'red' : ''} ${className}`}>{v}</span>
);
const Back = ({ className = '' }: { className?: string }) => <span className={`demo-card back ${className}`} />;

const Face = ({ c, className = '' }: { c: string; className?: string }) => (
  <span className={`demo-face ${className}`} style={{ background: c }} />
);

export function RulesDemo({ mode }: { mode: ModeId }) {
  const { t } = useApp();
  let stage: React.ReactNode = null;
  switch (mode) {
    case 'snus':
      stage = (
        <div className="demo snus">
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
        <div className="demo bus">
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
        <div className="demo horse">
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
        <div className="demo dice">
          <span className="d-die d1">⚂</span>
          <span className="d-die d2">⚃</span>
          <span className="pop pop-dice">3 + 4 = 7 → 👈 🍺</span>
        </div>
      );
      break;
    case 'kings':
      stage = (
        <div className="demo kings">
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
        <div className="demo hl">
          <Card v="5♠" className="hl-a" />
          <span className="hl-arrow">⬆️</span>
          <Card v="9♥" red className="hl-b" />
          <span className="pop pop-hl">✓</span>
        </div>
      );
      break;
    case 'bomb':
      stage = (
        <div className="demo bomb">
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
        <div className="demo ml">
          <Face c="#FF375F" className="m1" />
          <Face c="#FF9F0A" className="m2" />
          <Face c="#0A84FF" className="m3 target" />
          <span className="pt pt1">👉</span>
          <span className="pt pt2">👉</span>
          <span className="pop pop-ml">+2 🍺</span>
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
