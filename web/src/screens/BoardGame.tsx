import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../app-context';
import { BOARD, BOARD_COLS, BOARD_DIE_MS as DIE_MS, BOARD_GOAL, BOARD_HOP_MS as HOP_MS, BOARD_JUMP_MS as JUMP_MS, BOARD_SIZE, squareCell, type BoardEvent, type BoardPub, type SquareKind } from '../game/board';
import { turnPlayer } from '../game/minigames';
import { PLAYER_COLORS } from '../game/modes';
import { TurnBanner } from '../ui/fx';
import { sfx } from '../feedback';
import { Die, type TableProps } from './TableGames';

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
  water: { e: '💧', c: '#3BA7D9' },
  buddy: { e: '🤝', c: '#A347D6' },
  swap: { e: '🔄', c: '#5250D6' },
  rule: { e: '📜', c: '#94754F' },
  challenge: { e: '⭐', c: '#C9A100' },
};

/** centre of a square in board percent (x from left, y from top) */
function centre(i: number) {
  const { col, row } = squareCell(i);
  const size = 100 / BOARD_COLS;
  return { x: col * size + size / 2, y: 100 - (row * size + size / 2) };
}

export function BoardView(props: TableProps) {
  const { t } = useApp();
  const pub = props.pub as BoardPub;
  const players = props.players;
  const turn = turnPlayer(pub, players);
  const canAct = !props.online || !!props.override || (!!turn && turn.id === props.me);
  const name = (id?: string | null) => players.find((p) => p.id === id)?.name ?? '?';

  /* ---- pawn animation: hop square by square, then shortcut / slide, then show what happened ---- */
  const [shown, setShown] = useState<Record<string, number>>(pub.pos);
  const [stage, setStage] = useState<'moving' | 'event'>('event');
  const [flying, setFlying] = useState(false);
  const lastRolls = useRef(pub.rolls);
  useEffect(() => {
    if (pub.rolls === lastRolls.current) {
      // a pick, a swap or a new game: just follow (CSS glides the pawns)
      setShown(pub.pos);
      setStage('event');
      setFlying(false);
      return;
    }
    lastRolls.current = pub.rolls;
    const mover = pub.mover;
    if (!mover) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    setStage('moving');
    sfx.spin();
    let at = DIE_MS;
    pub.hops.forEach((h) => {
      timers.push(setTimeout(() => {
        setShown((s) => ({ ...s, [mover]: h }));
        sfx.tap();
      }, at));
      at += HOP_MS;
    });
    if (pub.jump !== null) {
      at += 250;
      const to = pub.jump;
      timers.push(setTimeout(() => {
        setFlying(true);
        setShown((s) => ({ ...s, [mover]: to }));
        sfx.card();
      }, at));
      at += JUMP_MS;
    }
    timers.push(setTimeout(() => {
      setFlying(false);
      setShown(pub.pos);
      setStage('event');
      if (pub.phase === 'done') sfx.success();
    }, at + 100));
    return () => timers.forEach(clearTimeout);
  }, [pub.seq]); // eslint-disable-line react-hooks/exhaustive-deps

  const busy = stage === 'moving';
  const landed = pub.events[0]?.sq ?? null;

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
      const spread = group.length > 1 ? 4.2 : 0;
      const angle = (k / group.length) * Math.PI * 2;
      const c = centre(sq);
      return { p, sq, x: c.x + Math.cos(angle) * spread, y: c.y + Math.sin(angle) * spread };
    });
  }, [players, shown, pub.pos]);

  /* ---- the snake track and the shortcut / slide arrows ---- */
  const track = useMemo(() => Array.from({ length: BOARD_SIZE }, (_, i) => centre(i)).map((c) => `${c.x * 6},${c.y * 6}`).join(' '), []);
  const jumps = useMemo(
    () =>
      BOARD.map((s, i) => ({ s, i }))
        .filter(({ s }) => s.to !== undefined)
        .map(({ s, i }) => {
          const a = centre(i);
          const b = centre(s.to!);
          const mx = (a.x + b.x) / 2 + (s.k === 'ladder' ? 9 : -9);
          const my = (a.y + b.y) / 2;
          return { k: s.k, d: `M${a.x * 6},${a.y * 6} Q${mx * 6},${my * 6} ${b.x * 6},${b.y * 6}` };
        }),
    [],
  );

  const text = (e: BoardEvent): string => {
    const p = name(e.id);
    const to = BOARD[e.sq]?.to ?? 0;
    switch (e.k) {
      case 'drink': return t.board.ev.drink(p);
      case 'all': return t.board.ev.all;
      case 'neighbors': return t.board.ev.neighbors((e.ids ?? []).map(name).join(' & '));
      case 'ladder': return t.board.ev.ladder(p, to);
      case 'slide': return t.board.ev.slide(p, to);
      case 'again': return t.board.ev.again(p);
      case 'skip': return t.board.ev.skip(p);
      case 'water': return t.board.ev.water(p);
      case 'rule': return t.board.ev.rule(p);
      case 'give': return e.target ? t.board.ev.gave(p, name(e.target)) : t.board.ev.give(p);
      case 'buddy': return e.target ? t.board.ev.buddied(p, name(e.target)) : t.board.ev.buddy(p);
      case 'swap': return e.target ? t.board.ev.swapped(p, name(e.target)) : t.board.ev.swap(p);
      case 'bump': return t.board.ev.bump((e.ids ?? []).map(name).join(' & '));
      case 'goal': return t.board.ev.goal(p);
      case 'challenge': return e.done === true ? t.board.ev.chDone(p) : e.done === false ? t.board.ev.chDrank(p) : t.board.challengeTitle(p);
      default: return '';
    }
  };

  const main = pub.events[0];
  const look = main && main.k !== 'bump' ? LOOK[main.k] : null;
  const challenge = pub.events.find((e) => e.k === 'challenge');
  const pickEv = pub.events.find((e) => e.k === 'give' || e.k === 'buddy' || e.k === 'swap');
  const winner = pub.winner ? players.find((p) => p.id === pub.winner) : null;

  return (
    <div className="board-game">
      {props.online && turn && pub.phase !== 'done' && <TurnBanner mine={turn.id === props.me} name={turn.name} />}

      <div className="board-players">
        {players.map((p) => (
          <span key={p.id} className={`bp-chip${turn?.id === p.id ? ' on' : ''}`}>
            <i style={{ background: PLAYER_COLORS[p.color % PLAYER_COLORS.length] }}>{Array.from(p.name)[0]}</i>
            {p.name}
            {p.id === props.me && <small>({t.board.youAre})</small>}
            <b>{pub.pos[p.id] === BOARD_GOAL ? '🏁' : pub.pos[p.id] ?? 0}</b>
            {pub.skip.includes(p.id) && <span aria-hidden="true">🛑</span>}
          </span>
        ))}
      </div>

      <div className={`board${busy ? ' busy' : ''}`}>
        <svg className="board-lines" viewBox="0 0 600 600" aria-hidden="true">
          <polyline points={track} className="board-track" />
          {jumps.map((j, i) => (
            <path key={i} d={j.d} className={`board-jump ${j.k}`} />
          ))}
        </svg>
        {BOARD.map((s, i) => {
          const { col, row } = squareCell(i);
          const lk = LOOK[s.k];
          return (
            <div
              key={i}
              className={`bsq k-${s.k}${stage === 'event' && landed === i ? ' landed' : ''}`}
              style={{ left: `${(col * 100) / BOARD_COLS}%`, bottom: `${(row * 100) / BOARD_COLS}%`, ['--c' as string]: lk.c }}
              title={t.board.square[s.k]}
            >
              <span className="bsq-e" aria-hidden="true">{lk.e}</span>
              <span className="bsq-n">{s.k === 'start' ? t.board.start : s.k === 'goal' ? t.board.goal : s.to !== undefined ? `${i}→${s.to}` : i}</span>
            </div>
          );
        })}
        {pawns.map(({ p, sq, x, y }) => (
          <span
            key={p.id}
            className={`pawn${p.id === props.me ? ' me' : ''}${flying && p.id === pub.mover ? ' flying' : ''}${turn?.id === p.id && !busy ? ' turn' : ''}`}
            style={{ left: `${x}%`, top: `${y}%`, ['--pc' as string]: PLAYER_COLORS[p.color % PLAYER_COLORS.length] }}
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
        <div className="board-die" aria-live="polite">
          <Die value={pub.die} animKey={`b${pub.rolls}`} />
        </div>
        <div className="board-info">
          {stage === 'event' && main ? (
            <div key={pub.seq} className="board-event" style={look ? { ['--c' as string]: look.c } : undefined}>
              {look && <span className="be-icon" aria-hidden="true">{look.e}</span>}
              <span className="be-text">
                <b>{t.board.square[main.k] ?? ''}</b>
                {pub.events.map((e, i) => (
                  <span key={i}>{text(e)}</span>
                ))}
              </span>
            </div>
          ) : (
            <div className="board-event muted">{busy ? t.board.rolling : turn ? `🎲 ${turn.name}` : ''}</div>
          )}
        </div>
      </div>

      {/* what happens next */}
      {!busy && pub.phase === 'pick' && pickEv && (
        canAct ? (
          <div className="board-pick">
            <b>{pickEv.k === 'give' ? t.board.pickGive : pickEv.k === 'buddy' ? t.board.pickBuddy : t.board.pickSwap}</b>
            <div className="board-pick-grid">
              {players.filter((p) => p.id !== turn?.id).map((p) => (
                <button key={p.id} className="btn btn-secondary" onClick={() => { sfx.tap(); props.act({ a: 'boardPick', id: p.id }); }}>
                  <i style={{ background: PLAYER_COLORS[p.color % PLAYER_COLORS.length] }}>{Array.from(p.name)[0]}</i>
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <p className="footnote board-wait">{t.board.picking(turn?.name ?? '')}</p>
        )
      )}
      {!busy && pub.phase === 'challenge' && challenge && (
        <div className="board-challenge">
          <span className="bc-star" aria-hidden="true">⭐</span>
          <p>{t.board.challenges[challenge.ch ?? 0]}</p>
          {canAct ? (
            <div className="row" style={{ gap: 8 }}>
              <button className="btn btn-secondary" onClick={() => props.act({ a: 'boardChallenge', done: false })}>{t.board.challengeDrink}</button>
              <button className="btn btn-primary" onClick={() => { sfx.success(); props.act({ a: 'boardChallenge', done: true }); }}>{t.board.challengeDone}</button>
            </div>
          ) : (
            <p className="footnote">{t.board.challengeWait(turn?.name ?? '')}</p>
          )}
        </div>
      )}

      <div className="game-bottom">
        {pub.phase === 'done' ? (
          props.isHost ? (
            <button className="btn btn-primary" disabled={busy} onClick={() => props.act({ a: 'boardNew' })}>{t.board.newGame}</button>
          ) : (
            <p className="footnote" style={{ textAlign: 'center', flex: 1 }}>{t.board.hostRestarts}</p>
          )
        ) : pub.phase === 'roll' ? (
          <button className="btn btn-primary board-roll" disabled={busy || !canAct} onClick={() => props.act({ a: 'boardRoll' })}>
            🎲 {canAct ? t.board.roll : t.fx.waitingFor(turn?.name ?? '')}
          </button>
        ) : null}
      </div>
    </div>
  );
}
