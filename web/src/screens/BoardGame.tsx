import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../app-context';
import {
  BOARD,
  BOARD_DIE_MS as DIE_MS,
  BOARD_GOAL,
  BOARD_H,
  BOARD_HOP_MS as HOP_MS,
  BOARD_JUMP_MS as JUMP_MS,
  BOARD_ROLL_MS as ROLL_MS,
  BOARD_W,
  squarePos,
  trackPath,
  type BoardEvent,
  type BoardPub,
  type SquareKind,
} from '../game/board';
import { turnPlayer } from '../game/minigames';
import { PLAYER_COLORS } from '../game/modes';
import { sfx } from '../feedback';
import type { TableProps } from './TableGames';

/** How each kind of square looks. */
const LOOK: Record<SquareKind, { e: string; c: string }> = {
  start: { e: '🚩', c: '#48484A' },
  goal: { e: '🏁', c: '#D4A017' },
  drink: { e: '🍺', c: '#E8920C' },
  give: { e: '🎯', c: '#E0245E' },
  all: { e: '🍻', c: '#F27F0C' },
  neighbors: { e: '↔️', c: '#1E9BB5' },
  ladder: { e: '🚀', c: '#1FA34A' },
  slide: { e: '🛝', c: '#D63A2F' },
  again: { e: '🎲', c: '#1A6FE0' },
  skip: { e: '🛑', c: '#6E6E73' },
  duo: { e: '👯', c: '#D6338A' },
  buddy: { e: '🤝', c: '#A347D6' },
  swap: { e: '🔄', c: '#5250D6' },
  rule: { e: '📜', c: '#94754F' },
  challenge: { e: '⭐', c: '#C9A100' },
};

/** square centre as CSS percentages of the board */
const at = (i: number) => {
  const p = squarePos(i);
  return { x: (p.x / BOARD_W) * 100, y: (p.y / BOARD_H) * 100 };
};

const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

/** A die that really tumbles: the faces flicker while it rolls, then it lands on the result. */
function BoardDie({ value, rolls }: { value: number; rolls: number }) {
  const [face, setFace] = useState(value);
  const [rolling, setRolling] = useState(false);
  const last = useRef(rolls);
  useEffect(() => {
    if (rolls === last.current || rolls === 0) {
      last.current = rolls;
      setFace(value);
      return;
    }
    last.current = rolls;
    setRolling(true);
    sfx.dice();
    let prev = face;
    const flick = setInterval(() => {
      let f = 1 + Math.floor(Math.random() * 6);
      if (f === prev) f = (f % 6) + 1;
      prev = f;
      setFace(f);
    }, 95);
    const stop = setTimeout(() => {
      clearInterval(flick);
      setFace(value);
      setRolling(false);
    }, ROLL_MS);
    return () => {
      clearInterval(flick);
      clearTimeout(stop);
    };
  }, [rolls]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={`bdie-wrap${rolling ? ' rolling' : ''}`}>
      <div key={rolling ? 'r' : `l${rolls}`} className={`die bdie${rolling ? ' rolling' : rolls ? ' landed' : ''}`} role="img" aria-label={String(face)}>
        {Array.from({ length: 9 }, (_, i) => (PIPS[face].includes(i) ? <i key={i} /> : <span key={i} />))}
      </div>
      <span className="bdie-shadow" aria-hidden="true" />
    </div>
  );
}

export function BoardView(props: TableProps) {
  const { t } = useApp();
  const pub = props.pub as BoardPub;
  const players = props.players;
  const turn = turnPlayer(pub, players);
  const canAct = !props.online || !!props.override || (!!turn && turn.id === props.me);
  const name = (id?: string | null) => players.find((p) => p.id === id)?.name ?? '?';
  const names = (ids: string[] = []) => {
    const n = ids.map(name);
    return n.length > 1 ? `${n.slice(0, -1).join(', ')} ${t.board.and} ${n[n.length - 1]}` : (n[0] ?? '');
  };
  const color = (c: number) => PLAYER_COLORS[c % PLAYER_COLORS.length];

  /* ---- pawn animation: the die rolls and rests, the pawn hops square by square, then shortcut / slide, then the square's card ---- */
  const [shown, setShown] = useState<Record<string, number>>(pub.pos);
  const [stage, setStage] = useState<'rolling' | 'moving' | 'event'>('event');
  const [flying, setFlying] = useState(false);
  const [resetting, setResetting] = useState(false);
  const lastRolls = useRef(pub.rolls);
  useEffect(() => {
    if (pub.rolls === lastRolls.current || pub.rolls < lastRolls.current || !pub.mover) {
      // a pick, a swap or a new game: just follow (CSS glides the pawns)
      const fresh = pub.rolls < lastRolls.current;
      lastRolls.current = pub.rolls;
      setShown(pub.pos);
      setStage('event');
      setFlying(false);
      if (fresh) {
        // new game: every pawn slides home before the first throw
        setResetting(true);
        sfx.card();
        const id = setTimeout(() => setResetting(false), 1300);
        return () => clearTimeout(id);
      }
      return;
    }
    lastRolls.current = pub.rolls;
    const mover = pub.mover;
    const timers: ReturnType<typeof setTimeout>[] = [];
    setStage('rolling');
    setResetting(false);
    let ms = DIE_MS;
    timers.push(setTimeout(() => setStage('moving'), DIE_MS - 50));
    pub.hops.forEach((h) => {
      timers.push(setTimeout(() => {
        setShown((s) => ({ ...s, [mover]: h }));
        sfx.hop();
      }, ms));
      ms += HOP_MS;
    });
    if (pub.jump !== null) {
      ms += 400;
      const to = pub.jump;
      timers.push(setTimeout(() => {
        setFlying(true);
        setShown((s) => ({ ...s, [mover]: to }));
        sfx.card();
      }, ms));
      ms += JUMP_MS;
    }
    timers.push(setTimeout(() => {
      setFlying(false);
      setShown(pub.pos);
      setStage('event');
      if (pub.phase === 'done') sfx.success();
    }, ms + 150));
    return () => timers.forEach(clearTimeout);
  }, [pub.seq]); // eslint-disable-line react-hooks/exhaustive-deps

  const busy = stage !== 'event';
  const landed = pub.events[0]?.sq ?? null;

  /** who drinks on the card that's showing: their pawns cheer */
  const drinkers = useMemo(() => {
    const s = new Set<string>();
    if (stage !== 'event') return s;
    for (const e of pub.events) {
      if (e.k === 'drink' || e.k === 'slide') s.add(e.id);
      if (e.k === 'duo' || e.k === 'neighbors' || e.k === 'bump') e.ids?.forEach((id) => s.add(id));
      if (e.k === 'all') players.forEach((p) => s.add(p.id));
      if (e.k === 'goal') players.forEach((p) => p.id !== e.id && s.add(p.id));
      if (e.k === 'give' && e.target) s.add(e.target);
      if (e.k === 'buddy' && e.target) [e.id, e.target].forEach((id) => s.add(id));
    }
    return s;
  }, [pub.events, stage, players]);

  /* ---- pawns: several on one square sit side by side ---- */
  const pawns = useMemo(() => {
    const bySquare = new Map<number, string[]>();
    for (const p of players) {
      const sq = shown[p.id] ?? pub.pos[p.id] ?? 0;
      bySquare.set(sq, [...(bySquare.get(sq) ?? []), p.id]);
    }
    return players.map((p) => {
      const sq = shown[p.id] ?? pub.pos[p.id] ?? 0;
      const group = bySquare.get(sq)!;
      const k = group.indexOf(p.id);
      const spread = group.length > 1 ? 3.2 : 0;
      const angle = (k / group.length) * Math.PI * 2 - Math.PI / 2;
      const c = at(sq);
      return { p, sq, x: c.x + Math.cos(angle) * spread, y: c.y + Math.sin(angle) * spread * (BOARD_W / BOARD_H) };
    });
  }, [players, shown, pub.pos]);

  /* ---- the track and the shortcut / slide arrows ---- */
  const track = useMemo(() => trackPath(), []);
  const jumps = useMemo(
    () =>
      BOARD.map((s, i) => ({ s, i }))
        .filter(({ s }) => s.to !== undefined)
        .map(({ s, i }) => {
          const a = squarePos(i);
          const b = squarePos(s.to!);
          const bend = s.k === 'ladder' ? 7 : -7;
          const mx = (a.x + b.x) / 2 + bend;
          const my = (a.y + b.y) / 2;
          return { k: s.k, d: `M${a.x},${a.y} Q${mx},${my} ${b.x},${b.y}` };
        }),
    [],
  );

  const text = (e: BoardEvent): string => {
    const p = name(e.id);
    const to = BOARD[e.sq]?.to ?? 0;
    switch (e.k) {
      case 'drink': return t.board.ev.drink(p);
      case 'all': return t.board.ev.all;
      case 'neighbors': return t.board.ev.neighbors(names(e.ids));
      case 'duo': return t.board.ev.duo(names(e.ids));
      case 'ladder': return t.board.ev.ladder(p, to);
      case 'slide': return t.board.ev.slide(p, to);
      case 'again': return t.board.ev.again(p);
      case 'skip': return t.board.ev.skip(p);
      case 'rule': return t.board.ev.rule(p);
      case 'give': return e.target ? t.board.ev.gave(p, name(e.target)) : t.board.ev.give(p);
      case 'buddy': return e.target ? t.board.ev.buddied(p, name(e.target)) : t.board.ev.buddy(p);
      case 'swap': return e.target ? t.board.ev.swapped(p, name(e.target)) : t.board.ev.swap(p);
      case 'bump': return t.board.ev.bump(names(e.ids));
      case 'goal': return t.board.ev.goal(p);
      case 'challenge': return t.board.challengeTitle(p);
      default: return '';
    }
  };

  const main = pub.events[0];
  const look = main && main.k !== 'bump' ? LOOK[main.k] : null;
  const challenge = pub.events.find((e) => e.k === 'challenge');
  const pickEv = pub.events.find((e) => e.k === 'give' || e.k === 'buddy' || e.k === 'swap');
  const winner = pub.winner ? players.find((p) => p.id === pub.winner) : null;
  const myTurn = props.online && !!turn && turn.id === props.me;

  return (
    <div className="board-game">
      <div className="board-players">
        {players.map((p) => (
          <span key={p.id} className={`bp-chip${(busy ? pub.mover === p.id : turn?.id === p.id && pub.phase !== 'done') ? ' on' : ''}${drinkers.has(p.id) ? ' sips' : ''}`}>
            <i style={{ background: color(p.color) }}>{Array.from(p.name)[0]}</i>
            {p.name}
            {props.online && p.id === props.me && <small>({t.board.youAre})</small>}
            <b>{(shown[p.id] ?? 0) === BOARD_GOAL ? '🏁' : shown[p.id] ?? 0}</b>
            {pub.skip.includes(p.id) && <span aria-hidden="true">🛑</span>}
          </span>
        ))}
      </div>

      <div className={`board${busy ? ' busy' : ''}${resetting ? ' resetting' : ''}`} style={{ aspectRatio: `${BOARD_W} / ${BOARD_H}` }}>
        <svg className="board-lines" viewBox={`0 0 ${BOARD_W} ${BOARD_H}`} aria-hidden="true">
          <path d={track} className="board-road" />
          <path d={track} className="board-road-line" />
          {jumps.map((j, i) => (
            <path key={i} d={j.d} className={`board-jump ${j.k}`} />
          ))}
        </svg>
        {BOARD.map((s, i) => {
          const c = at(i);
          const lk = LOOK[s.k];
          return (
            <div
              key={i}
              className={`bsq k-${s.k}${stage === 'event' && landed === i ? ' landed' : ''}`}
              style={{ left: `${c.x}%`, top: `${c.y}%`, ['--c' as string]: lk.c, animationDelay: `${i * 18}ms` }}
              title={t.board.square[s.k]}
            >
              <span className="bsq-e" aria-hidden="true">{lk.e}</span>
              <span className="bsq-n">{s.k === 'start' ? t.board.start : s.k === 'goal' ? t.board.goal : i}</span>
            </div>
          );
        })}
        {pawns.map(({ p, sq, x, y }) => (
          <span
            key={p.id}
            className={`pawn${props.online && p.id === props.me ? ' me' : ''}${flying && p.id === pub.mover ? ' flying' : ''}${turn?.id === p.id && !busy && pub.phase !== 'done' ? ' turn' : ''}${drinkers.has(p.id) ? ' cheers' : ''}`}
            style={{ left: `${x}%`, top: `${y}%`, ['--pc' as string]: color(p.color) }}
            aria-label={`${p.name}: ${sq}`}
          >
            <span key={sq} className="pawn-in">{Array.from(p.name)[0]}</span>
          </span>
        ))}
        {winner && stage === 'event' && (
          <div className="board-win" aria-live="polite">
            {Array.from({ length: 18 }, (_, i) => (
              <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 6) * 0.18}s` }}>{['🎉', '🍻', '⭐', '🏆'][i % 4]}</i>
            ))}
            <div className="board-win-card">
              <span>🏆</span>
              <b>{t.board.winner(winner.name)}</b>
            </div>
          </div>
        )}
      </div>

      <div className="board-bottom">
        <BoardDie value={pub.die} rolls={pub.rolls} />
        <div className="board-info" aria-live="polite">
          {stage === 'event' && main ? (
            <div key={pub.seq} className="board-event" style={look ? { ['--c' as string]: look.c } : undefined}>
              {look && <span className="be-icon" aria-hidden="true">{look.e}</span>}
              <span className="be-text">
                <b>{t.board.square[main.k] ?? ''}</b>
                {pub.events.map((e, i) => (
                  <span key={i}>{text(e)}</span>
                ))}
                {/* a challenge: no buttons, just do it — refusing costs 3 */}
                {challenge && challenge.ch !== undefined && (
                  <>
                    <span className="be-challenge">{t.board.challenges[challenge.ch]}</span>
                    <small>{t.board.challengeRefuse}</small>
                  </>
                )}
              </span>
            </div>
          ) : (
            <div className="board-event muted">{busy ? t.board.rolling : turn ? `🎲 ${turn.name}` : ''}</div>
          )}
        </div>
      </div>

      <div className="board-actions">
        {pub.phase === 'pick' && pickEv && !busy ? (
          canAct ? (
            <div className="board-pick">
              <b>
                {!props.online && turn ? `${turn.name}: ` : ''}
                {pickEv.k === 'give' ? t.board.pickGive : pickEv.k === 'buddy' ? t.board.pickBuddy : t.board.pickSwap}
              </b>
              <div className="board-pick-grid">
                {players.filter((p) => p.id !== turn?.id).map((p) => (
                  <button key={p.id} className="btn btn-secondary" onClick={() => { sfx.tap(); props.act({ a: 'boardPick', id: p.id }); }}>
                    <i style={{ background: color(p.color) }}>{Array.from(p.name)[0]}</i>
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="footnote board-wait">{t.board.picking(turn?.name ?? '')}</p>
          )
        ) : pub.phase === 'done' ? (
          props.isHost ? (
            <button className="btn btn-primary" disabled={busy} onClick={() => props.act({ a: 'boardNew' })}>{t.board.newGame}</button>
          ) : (
            <p className="footnote board-wait">{t.board.hostRestarts}</p>
          )
        ) : (
          <button className={`btn btn-primary board-roll${myTurn ? ' mine' : ''}`} disabled={busy || resetting || !canAct || pub.phase !== 'roll'} onClick={() => props.act({ a: 'boardRoll' })}>
            {canAct ? (props.online ? `🎲 ${t.board.roll}` : t.board.rollFor(turn?.name ?? '')) : t.fx.waitingFor(turn?.name ?? '')}
          </button>
        )}
      </div>
    </div>
  );
}
