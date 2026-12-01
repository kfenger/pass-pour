import { useEffect, useRef, useState, type ReactNode } from 'react';
import { SnusIcon } from './ModeIcon';
import type { Card, DrinkMode } from '../game/types';
import type { Strings } from '../i18n';
import { sfx } from '../feedback';
import { scaleSips } from '../game/engine';

export const KIND_STYLE: Record<Card['kind'], { color: string; emoji: string }> = {
  'drink-if': { color: '#FF9F0A', emoji: '🍻' },
  never: { color: '#30D158', emoji: '🙊' },
  'most-likely': { color: '#0A84FF', emoji: '👉' },
  wyr: { color: '#BF5AF2', emoji: '⚖️' },
  'td-turn': { color: '#FF375F', emoji: '🎭' },
  truth: { color: '#FF375F', emoji: '🤫' },
  dare: { color: '#FF2D55', emoji: '😈' },
  challenge: { color: '#FF6A3D', emoji: '⚡️' },
  rule: { color: '#5E5CE6', emoji: '📜' },
  category: { color: '#E5A000', emoji: '🧠' },
  custom: { color: '#AC8E68', emoji: '✍️' },
  'hot-seat': { color: '#FF453A', emoji: '🔥' },
  spin: { color: '#00B5AD', emoji: '🍾' },
  water: { color: '#40C8E0', emoji: '💧' },
  snus: { color: '#1F8A70', emoji: '🫳' },
  toast: { color: '#E5A000', emoji: '🥂' },
  who: { color: '#1F8A70', emoji: '🫵' },
  b2b: { color: '#8E44AD', emoji: '🪑' },
  xmas: { color: '#B3261E', emoji: '🎄' },
  quiz: { color: '#2471A3', emoji: '❄️' },
  santa: { color: '#B03A2E', emoji: '🎅' },
  'santa-pen': { color: '#922B21', emoji: '🎅' },
  chaos: { color: '#1E6B45', emoji: '🌀' },
};

export interface WyrState {
  selected?: 'a' | 'b';
  counts?: { a: number; b: number };
  onPick?: (c: 'a' | 'b') => void;
}

interface Props {
  card: Card;
  t: Strings;
  drink: DrinkMode;
  /** drinks multiplier (1x / 2x / 3x) */
  scale?: number;
  /** changes whenever a new card is shown, to replay the enter animation */
  animKey: string | number;
  dir?: 1 | -1;
  onTruthOrDare?: (c: 'truth' | 'dare') => void;
  wyr?: WyrState;
  /** extra content rendered under the main text (e.g. votes) */
  extra?: ReactNode;
  onSwipe?: (dir: 1 | -1) => void;
  /** online room: votes happen on each phone */
  online?: boolean;
}

export function CardView({ card, t, drink, animKey, dir = 1, onTruthOrDare, wyr, extra, onSwipe, online, scale = 1 }: Props) {
  const style = KIND_STYLE[card.kind];
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; id: number; moved: boolean } | null>(null);
  const [dx, setDx] = useState(0);

  useEffect(() => setDx(0), [animKey]);

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const mx = e.clientX - d.x;
    if (!d.moved && Math.abs(mx) > 8 && Math.abs(mx) > Math.abs(e.clientY - d.y)) {
      d.moved = true;
      ref.current?.setPointerCapture(e.pointerId);
    }
    if (d.moved) setDx(mx);
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId || !onSwipe) return;
    if (!d.moved) {
      // plain tap = next card (except on cards where you interact or a timer runs)
      if (card.kind !== 'hot-seat' && card.kind !== 'td-turn') onSwipe(1);
      return;
    }
    const mx = e.clientX - d.x;
    if (mx < -70) onSwipe(1);
    else if (mx > 70) onSwipe(-1);
    else setDx(0);
  };

  const text = mainText(card, t, drink);
  const long = (text?.length ?? 0) > 95;

  return (
    <div
      ref={ref}
      key={animKey}
      className={`play-card ${dir === 1 ? 'enter' : 'enter-back'}`}
      style={{
        ['--tile' as string]: style.color,
        transform: dx ? `translateX(${dx}px) rotate(${dx / 25}deg)` : undefined,
        transition: dx ? 'none' : 'transform 0.3s var(--ease)',
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        drag.current = null;
        setDx(0);
      }}
      aria-live="polite"
    >
      <div className="card-kicker">
        <span aria-hidden="true">{card.kind === 'snus' ? <SnusIcon /> : style.emoji}</span>
        <span>{kicker(card, t)}</span>
        {scale > 1 && <span className="scale-chip" title="×">🍺 {scale}x</span>}
      </div>
      <div className="card-body">
        {heading(card, t, drink) && <div className="card-heading">{heading(card, t, drink)}</div>}
        {card.kind === 'wyr' ? (
          <WyrOptions card={card} t={t} wyr={wyr} />
        ) : card.kind === 'hot-seat' ? (
          <HotSeat questions={card.questions} t={t} />
        ) : (
          text && <div className={`card-text${long ? ' long' : ''}`}>{text}</div>
        )}
        {card.kind === 'td-turn' && onTruthOrDare && (
          <div className="card-actions" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <button className="card-btn" onClick={() => onTruthOrDare('truth')}>
              🤫 {t.cardTitle.truth}
            </button>
            <button className="card-btn" onClick={() => onTruthOrDare('dare')}>
              😈 {t.cardTitle.dare}
            </button>
          </div>
        )}
        {extra}
      </div>
      {footer(card, t, drink, online, scale) && <div className="card-foot">{footer(card, t, drink, online, scale)}</div>}
    </div>
  );
}

function kicker(card: Card, t: Strings): string {
  const c = t.cardTitle;
  switch (card.kind) {
    case 'drink-if':
      return t.modes['drink-if'].name;
    case 'never':
      return t.modes.never.name;
    case 'most-likely':
      return t.modes['most-likely'].name;
    case 'wyr':
      return t.modes.wyr.name;
    case 'td-turn':
      return t.modes['truth-dare'].name;
    case 'truth':
      return `${c.truth} · ${card.player}`;
    case 'dare':
      return `${c.dare} · ${card.player}`;
    case 'challenge':
      return c.challenge;
    case 'rule':
      return c.rule;
    case 'category':
      return c.category;
    case 'custom':
      return c.custom;
    case 'hot-seat':
      return '🔥';
    case 'spin':
      return t.modes.spin.name;
    case 'water':
      return c.water;
    case 'snus':
      return t.snus.question(card.n);
    case 'toast':
      return card.n >= 10 ? t.snus.finalTitle : t.snus.toastTitle(card.n);
    case 'who':
      return t.modes.snus.name;
    case 'b2b':
      return t.modes.b2b.name;
    case 'xmas':
      return `${t.jul.challenge} · ${card.player}`;
    case 'quiz':
      return `${t.jul.quiz} · ${card.player}`;
    case 'santa':
      return t.jul.newSanta;
    case 'santa-pen':
      return t.jul.santaPen;
    case 'chaos':
      return t.jul.chaos;
  }
}

function heading(card: Card, t: Strings, drink: DrinkMode): string | null {
  const c = t.cardTitle;
  switch (card.kind) {
    case 'drink-if':
      return c.drinkIf(drink);
    case 'never':
      return c.never;
    case 'most-likely':
      return c.mostLikely;
    case 'wyr':
      return c.wyr;
    case 'hot-seat':
      return c.hotSeat(card.player);
    case 'spin':
      return c.spinFor(card.player);
    case 'b2b':
      return t.b2b.pair(card.a, card.b);
    default:
      return null;
  }
}

function mainText(card: Card, t: Strings, drink: DrinkMode): string | null {
  switch (card.kind) {
    case 'wyr':
    case 'hot-seat':
      return null;
    case 'td-turn':
      return t.cardTitle.tdTurn(card.player);
    case 'category':
      return card.text;
    case 'water':
      return t.cardTitle.waterText;
    case 'toast':
      return card.n >= 10 ? t.snus.finalText : t.snus.toast(card.n);
    case 'quiz':
      return card.q;
    case 'drink-if':
    case 'never':
    case 'most-likely':
      return capitalize(card.text) + (card.kind === 'never' ? '.' : '');
    default:
      void drink;
      return card.text;
  }
}

function footer(card: Card, t: Strings, drink: DrinkMode, online?: boolean, scale = 1): string | null {
  const c = t.cardTitle;
  switch (card.kind) {
    case 'never':
      return c.neverRule(drink);
    case 'most-likely':
      return online ? c.mostLikelyOnline(drink) : c.mostLikelyRule(drink);
    case 'wyr':
      return online ? c.wyrOnline(drink) : c.wyrRule(drink);
    case 'truth':
    case 'dare':
      return c.forfeit(t.penalty(drink, scaleSips(3, scale)));
    case 'category':
      return c.categoryRule(card.player, t.penalty(drink, scaleSips(2, scale)));
    case 'hot-seat':
      return c.hotSeatRule;
    case 'who':
      return t.cardTitle.mostLikelyRule(drink);
    case 'b2b':
      return t.b2b.raise;
    default:
      return null;
  }
}

const capitalize = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

function WyrOptions({ card, t, wyr }: { card: Extract<Card, { kind: 'wyr' }>; t: Strings; wyr?: WyrState }) {
  const total = wyr?.counts ? wyr.counts.a + wyr.counts.b : 0;
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  const option = (key: 'a' | 'b', label: string) => (
    <button
      className={`card-btn wyr-option${wyr?.selected === key ? ' selected' : ''}`}
      onClick={() => {
        sfx.tap();
        wyr?.onPick?.(key);
      }}
      tabIndex={wyr?.onPick ? 0 : -1}
      style={!wyr?.onPick ? { pointerEvents: 'none' } : undefined}
    >
      {wyr?.counts && <i className="wyr-bar" style={{ width: `${pct(wyr.counts[key])}%` }} />}
      <span>
        {capitalize(label)}
        {wyr?.counts && ` · ${pct(wyr.counts[key])}%`}
      </span>
    </button>
  );
  return (
    <div className="card-actions">
      {option('a', card.a)}
      <div className="wyr-or">{t.cardTitle.wyrOr}</div>
      {option('b', card.b)}
    </div>
  );
}

function HotSeat({ questions, t }: { questions: string[]; t: Strings }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (left === null || left <= 0) return;
    const id = setTimeout(() => {
      setLeft(left - 1);
      if (left - 1 <= 5 && left - 1 > 0) sfx.tick();
      if (left - 1 === 0) sfx.fail();
    }, 1000);
    return () => clearTimeout(id);
  }, [left]);
  return (
    <div className="stack" style={{ gap: 10 }}>
      <ol style={{ margin: 0, paddingLeft: 22, fontSize: 19, fontWeight: 650, lineHeight: 1.45 }}>
        {questions.map((q, i) => (
          <li key={i}>{q}</li>
        ))}
      </ol>
      {left === null ? (
        <button className="card-btn" onClick={() => setLeft(30)}>
          ⏱ {t.game.start} · 30s
        </button>
      ) : (
        <div className="stack" style={{ gap: 6 }}>
          <div className="timer" style={{ fontSize: 28, textAlign: 'center' }}>
            {left > 0 ? `${left}s` : t.game.timeUp}
          </div>
          <div className="progress">
            <i style={{ width: `${(left / 30) * 100}%` }} />
          </div>
        </div>
      )}
    </div>
  );
}
