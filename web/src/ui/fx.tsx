import { useEffect } from 'react';
import { useApp } from '../app-context';
import { vibrate } from '../feedback';

export interface DrinkItem {
  name: string;
  n: number;
  chug?: boolean;
}

/** A glass that drains while you look at it. */
export function Glass({ chug }: { chug?: boolean }) {
  return (
    <svg className={`glass${chug ? ' chug' : ''}`} viewBox="0 0 100 130" aria-hidden="true">
      <defs>
        <clipPath id="glass-clip">
          <path d="M14 10 H86 L76 118 a8 8 0 0 1 -8 7 H32 a8 8 0 0 1 -8 -7 Z" />
        </clipPath>
        <linearGradient id="beer" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFD35C" />
          <stop offset="1" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <g clipPath="url(#glass-clip)">
        <rect className="liquid" x="0" y="0" width="100" height="130" fill="url(#beer)" />
        <rect className="foam" x="0" y="0" width="100" height="12" fill="#FFF8E7" />
        <circle className="bubble b1" cx="35" cy="110" r="3" fill="#fff" opacity=".7" />
        <circle className="bubble b2" cx="58" cy="115" r="2.5" fill="#fff" opacity=".7" />
        <circle className="bubble b3" cx="70" cy="108" r="2" fill="#fff" opacity=".7" />
      </g>
      <path d="M14 10 H86 L76 118 a8 8 0 0 1 -8 7 H32 a8 8 0 0 1 -8 -7 Z" fill="none" stroke="#fff" strokeWidth="5" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Full-screen "drink!" moment. `personal` = shown on the drinker's own phone
 * in an online room (bigger and louder).
 */
export function DrinkOverlay({ items, personal, onDone }: { items: DrinkItem[]; personal?: boolean; onDone: () => void }) {
  const { t, settings } = useApp();
  const chug = items.some((i) => i.chug);
  useEffect(() => {
    vibrate(personal ? [120, 60, 120, 60, 240] : [60, 40, 60]);
    const id = setTimeout(onDone, personal ? 3200 : 2400);
    return () => clearTimeout(id);
  }, [onDone, personal]);
  if (!items.length) return null;
  const points = settings.drink === 'points';
  return (
    <div className={`drink-overlay${personal ? ' personal' : ''}`} onClick={onDone} role="alert">
      <div className="drink-card">
        <Glass chug={chug} />
        {personal ? (
          <>
            <div className="drink-title">{chug ? t.fx.chugYou : t.fx.drinkYou}</div>
            <div className="drink-sub">{chug ? t.fx.chugText : t.penalty(settings.drink, items[0].n)}</div>
          </>
        ) : (
          <>
            <div className="drink-title">{points ? '⭐' : chug ? t.fx.chug : t.fx.cheers}</div>
            <div className="drink-list">
              {items.slice(0, 8).map((d, i) => (
                <div key={i} className="drink-row" style={{ animationDelay: `${0.15 + i * 0.08}s` }}>
                  <b>{d.name}</b> {d.chug ? t.fx.chugShort : t.penalty(settings.drink, d.n)}
                </div>
              ))}
              {items.length > 8 && <div className="drink-row">+{items.length - 8}</div>}
            </div>
          </>
        )}
        <div className="drink-tap">{t.fx.tapToClose}</div>
      </div>
    </div>
  );
}

/** Big banner telling a player it's their turn (online). */
export function TurnBanner({ mine, name }: { mine: boolean; name: string }) {
  const { t } = useApp();
  return <div className={`turn-banner${mine ? ' mine' : ''}`}>{mine ? `👉 ${t.fx.yourTurn}` : t.fx.waitingFor(name)}</div>;
}
