import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../app-context';
import { isRed, type PlayingCard } from '../game/engine';
import {
  BIG_BLIND, REBUY, RED_NUMBERS, SMALL_BLIND, WHEEL, bestHand, bjValue,
  type BlackjackPub, type CTurnPub, type PokerPub, type RBetType, type RoulettePub,
} from '../game/casinoGames';
import { ANTE, BETS, type CasinoAction } from '../game/casino';
import type { MiniAction } from '../game/minigames';
import type { Player } from '../game/types';
import { Avatar, Confetti } from '../ui/kit';
import { TurnBanner } from '../ui/fx';
import { sfx } from '../feedback';

export interface CasinoProps {
  players: Player[];
  me: string | null;
  isHost: boolean;
  online: boolean;
  override?: boolean;
  act: (a: MiniAction) => void;
  /** Poker: my hole cards (online) */
  holes?: PlayingCard[] | null;
  /** Poker on one phone: everyone's hole cards (shown only while held) */
  localHoles?: Record<string, PlayingCard[]>;
}

const CHIP_SIZES = [10, 25, 50, 100, 250];

/* ------------------------------ shared bits ------------------------------ */

function Card({ c, hidden, delay = 0, small }: { c?: PlayingCard | null; hidden?: boolean; delay?: number; small?: boolean }) {
  if (!c || hidden) return <span className={`mini-card deal-in${small ? ' sm' : ''}`} style={{ animationDelay: `${delay}s` }}>🂠</span>;
  return (
    <span className={`mini-card up flip-in${isRed(c) ? ' red' : ''}${small ? ' sm' : ''}`} style={{ animationDelay: `${delay}s` }}>
      <span>
        {c.rank}
        <br />
        {c.suit}
      </span>
    </span>
  );
}

/** Everyone's chips; on one phone, tap a player to act as them. */
function ChipBar({ chips, players, me, active, onPick, act, online, ready }: { chips: Record<string, number>; players: Player[]; me: string | null; active?: string | null; onPick?: (id: string) => void; act: (a: MiniAction) => void; online: boolean; ready?: string[] }) {
  const { t } = useApp();
  const mineBroke = me && (chips[me] ?? 0) < 10;
  return (
    <div className="stack" style={{ gap: 6 }}>
      <div className="chip-strip">
        {players.map((p) => (
          <button
            key={p.id}
            className={`chip-player${p.id === active ? ' on' : ''}${(chips[p.id] ?? 0) < 10 ? ' broke' : ''}`}
            onClick={() => onPick?.(p.id)}
            disabled={!onPick}
            style={{ opacity: 1 }}
          >
            <Avatar name={p.name} color={p.color} />
            <span className="cp-name">{online && p.id === me ? t.table.you : p.name}</span>
            <span key={chips[p.id]} className="cp-chips">🪙 {chips[p.id] ?? 0}</span>
            {ready?.includes(p.id) && <span className="cp-ready" aria-label="ready">✓</span>}
          </button>
        ))}
      </div>
      {online && mineBroke && (
        <button className="btn btn-tinted btn-small" style={{ alignSelf: 'center' }} onClick={() => act({ a: 'rebuy' })}>
          🪙 {t.table.rebuy(REBUY)}
        </button>
      )}
      {!online && active && (chips[active] ?? 0) < 10 && (
        <button className="btn btn-tinted btn-small" style={{ alignSelf: 'center' }} onClick={() => act({ a: 'rebuy', id: active })}>
          🪙 {t.table.rebuy(REBUY)}
        </button>
      )}
    </div>
  );
}

function ChipPicker({ value, onChange, max }: { value: number; onChange: (v: number) => void; max: number }) {
  return (
    <div className="bet-row">
      {CHIP_SIZES.map((c) => (
        <button key={c} className={`casino-chip${value === c ? ' picked' : ''}`} disabled={c > max} onClick={() => onChange(c)}>
          {c}
        </button>
      ))}
    </div>
  );
}

/** One phone: which player is betting right now. */
function useActing(props: CasinoProps) {
  const [acting, setActing] = useState<string | null>(props.players[0]?.id ?? null);
  const id = props.online ? props.me : acting;
  return { id, setActing: props.online ? undefined : setActing };
}

/* ------------------------------ Roulette ------------------------------ */

export function RouletteView(props: CasinoProps & { pub: RoulettePub }) {
  const { t } = useApp();
  const { pub } = props;
  const { id, setActing } = useActing(props);
  const [chip, setChip] = useState(25);
  const [rotation, setRotation] = useState(0);
  const [landed, setLanded] = useState(pub.phase === 'result');

  // spin the wheel to the result
  useEffect(() => {
    if (pub.result === null || pub.phase !== 'result') {
      setLanded(false);
      return;
    }
    const idx = WHEEL.indexOf(pub.result);
    const seg = 360 / WHEEL.length;
    setRotation((r) => r - (r % 360) + 360 * 6 - idx * seg);
    setLanded(false);
    sfx.spin();
    const timer = setTimeout(() => {
      setLanded(true);
      sfx.success();
    }, 4200);
    return () => clearTimeout(timer);
  }, [pub.spins]); // eslint-disable-line react-hooks/exhaustive-deps

  const myBets = (id && pub.bets[id]) || [];
  const onSpot = (t: RBetType, n?: number) => myBets.filter((b) => b.t === t && (t !== 'num' || b.n === n)).reduce((s, b) => s + b.amt, 0);
  const bet = (type: RBetType, n?: number) => {
    if (!id || pub.phase !== 'bet') return;
    sfx.tap();
    props.act({ a: 'rbet', t: type, ...(n !== undefined ? { n } : {}), amt: chip, ...(props.online ? {} : { id }) });
  };
  const myChips = id ? (pub.chips[id] ?? 0) : 0;
  const result = landed ? pub.result : null;
  const ready = pub.ready ?? [];
  const iAmReady = !!props.me && ready.includes(props.me);
  const readyN = props.players.filter((p) => ready.includes(p.id)).length;
  const name = (pid: string) => props.players.find((p) => p.id === pid)?.name ?? '';

  return (
    <>
      <ChipBar chips={pub.chips} players={props.players} me={props.me} active={id} onPick={setActing} act={props.act} online={props.online} ready={props.online ? pub.ready : undefined} />
      <div className="felt roulette">
        <div className="wheel-wrap">
          <svg className="wheel" viewBox="-100 -100 200 200" style={{ transform: `rotate(${rotation}deg)` }} aria-hidden="true">
            {WHEEL.map((n, i) => {
              const seg = (Math.PI * 2) / WHEEL.length;
              const a0 = i * seg - Math.PI / 2 - seg / 2;
              const a1 = a0 + seg;
              const p = (a: number, r: number) => `${r * Math.cos(a)} ${r * Math.sin(a)}`;
              const fill = n === 0 ? '#1e8449' : RED_NUMBERS.has(n) ? '#c0392b' : '#1c1c1e';
              const mid = a0 + seg / 2;
              return (
                <g key={n}>
                  <path d={`M0 0 L${p(a0, 96)} A96 96 0 0 1 ${p(a1, 96)} Z`} fill={fill} stroke="#d4ac0d" strokeWidth="0.6" />
                  <text x={78 * Math.cos(mid)} y={78 * Math.sin(mid)} fill="#fff" fontSize="8" fontWeight="800" textAnchor="middle" dominantBaseline="middle" transform={`rotate(${(mid * 180) / Math.PI + 90} ${78 * Math.cos(mid)} ${78 * Math.sin(mid)})`}>
                    {n}
                  </text>
                </g>
              );
            })}
            <circle r="52" fill="#6e2c00" stroke="#d4ac0d" strokeWidth="2" />
            <circle r="14" fill="#d4ac0d" />
          </svg>
          <span key={pub.spins} className={`ball-orbit${pub.phase === 'result' && !landed ? ' spinning' : ''}`} aria-hidden="true">
            <span className="wheel-ball" />
          </span>
          {result !== null && (
            <span className={`wheel-result ${result === 0 ? 'green' : RED_NUMBERS.has(result) ? 'red' : 'black'}`}>{result}</span>
          )}
        </div>
        {pub.history.length > 0 && (
          <div className="roulette-history">
            {pub.history.slice(landed ? 0 : 1).map((n, i) => (
              <span key={i} className={n === 0 ? 'green' : RED_NUMBERS.has(n) ? 'red' : 'black'}>{n}</span>
            ))}
          </div>
        )}
        <div className="casino-msg" aria-live="polite">
          {landed && id && (pub.wins[id] ?? 0) > 0 && <span className="result-big good">{t.table.roulette.win(pub.wins[id])}</span>}
          {landed && id && pub.bets[id] && !pub.wins[id] && <span className="small-note">{t.table.roulette.lose}</span>}
          {landed &&
            Object.entries(pub.wins)
              .filter(([pid, w]) => w > 0 && pid !== id)
              .map(([pid, w]) => (
                <div key={pid} className="small-note">
                  {name(pid)} +{w}
                </div>
              ))}
          {!landed && pub.phase === 'result' && <span className="small-note">{t.table.roulette.spinning}</span>}
        </div>
      </div>

      {pub.phase === 'bet' && id && (
        <div className="roulette-board">
          <ChipPicker value={chip} onChange={setChip} max={myChips} />
          <div className="outside-bets">
            {(['red', 'black', 'odd', 'even', 'low', 'high', 'd1', 'd2', 'd3'] as RBetType[]).map((b) => (
              <button key={b} className={`rbet ${b}`} onClick={() => bet(b)} disabled={chip > myChips}>
                {t.table.roulette.bets[b]}
                {onSpot(b) > 0 && <span className="rbet-chip">{onSpot(b)}</span>}
              </button>
            ))}
          </div>
          <div className="number-grid" aria-label={t.table.roulette.pickNumber}>
            <button className="num green zero" onClick={() => bet('num', 0)} disabled={chip > myChips}>
              0{onSpot('num', 0) > 0 && <span className="rbet-chip">{onSpot('num', 0)}</span>}
            </button>
            {Array.from({ length: 36 }, (_, i) => i + 1).map((n) => (
              <button key={n} className={`num ${RED_NUMBERS.has(n) ? 'red' : 'black'}`} onClick={() => bet('num', n)} disabled={chip > myChips}>
                {n}
                {onSpot('num', n) > 0 && <span className="rbet-chip">{onSpot('num', n)}</span>}
              </button>
            ))}
          </div>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="small-note">{t.table.roulette.myBets(myBets.reduce((s, b) => s + b.amt, 0))}</span>
            {myBets.length > 0 && (
              <button className="btn btn-secondary btn-small" onClick={() => props.act({ a: 'rclear', ...(props.online ? {} : { id }) })}>
                {t.table.roulette.clear}
              </button>
            )}
          </div>
        </div>
      )}

      <div className="game-bottom" style={{ marginTop: 10, flexDirection: 'column', alignItems: 'stretch' }}>
        {pub.phase === 'bet' ? (
          props.online ? (
            <>
              <button
                className={`btn ${iAmReady ? 'btn-secondary' : 'btn-primary'}`}
                disabled={!iAmReady && !myBets.length}
                onClick={() => {
                  sfx.tap();
                  props.act({ a: 'rready' });
                }}
              >
                {iAmReady ? t.table.roulette.notReady : myBets.length ? t.table.roulette.ready : t.table.roulette.needBet}
              </button>
              <p className="hint" style={{ textAlign: 'center' }}>{t.table.roulette.readyCount(readyN, props.players.length)}</p>
              {props.isHost && Object.keys(pub.bets).length > 0 && (
                <button className="override-chip" style={{ alignSelf: 'center' }} onClick={() => props.act({ a: 'rspin' })}>
                  🎡 {t.table.roulette.spinNow}
                </button>
              )}
            </>
          ) : (
            <button className="btn btn-primary" disabled={!Object.keys(pub.bets).length} onClick={() => props.act({ a: 'rspin' })}>
              🎡 {Object.keys(pub.bets).length ? t.table.roulette.spin : t.table.roulette.needBet}
            </button>
          )
        ) : (
          <button className="btn btn-primary" disabled={!landed} onClick={() => props.act({ a: 'rnext' })}>
            🪙 {t.table.roulette.next}
          </button>
        )}
      </div>
    </>
  );
}

/* ------------------------------ Blackjack ------------------------------ */

export function BlackjackView(props: CasinoProps & { pub: BlackjackPub }) {
  const { t } = useApp();
  const { pub } = props;
  const { id, setActing } = useActing(props);
  const [chip, setChip] = useState(25);
  const host = !props.online || props.isHost;
  const turnId = pub.phase === 'play' ? pub.order[pub.turn] : null;
  const turnP = props.players.find((p) => p.id === turnId) ?? null;
  const canAct = !!turnId && (!props.online || props.override || turnId === props.me);
  const myHand = id ? pub.hands[id] : undefined;
  const name = (pid: string) => props.players.find((p) => p.id === pid)?.name ?? '';
  const dealerV = bjValue(pub.dealer).total;

  useEffect(() => {
    if (pub.phase === 'done') sfx.card();
  }, [pub.phase, pub.rounds]);

  const placeBet = (amt: number) => {
    if (!id) return;
    sfx.tap();
    props.act({ a: 'bjbet', amt, ...(props.online ? {} : { id }) });
  };

  return (
    <>
      <ChipBar chips={pub.chips} players={props.players} me={props.me} active={pub.phase === 'bet' ? id : turnId} onPick={pub.phase === 'bet' ? setActing : undefined} act={props.act} online={props.online} />
      <div className="felt blackjack">
        <div className="bj-dealer">
          <div className="bj-label">🤵 {t.table.blackjack.dealer}{pub.phase === 'done' && ` · ${dealerV}`}</div>
          <div className="bj-cards">
            {pub.dealer.map((c, i) => (
              <Card key={`${pub.rounds}-d${i}`} c={c} delay={i * 0.15} />
            ))}
            {pub.phase === 'play' && <Card hidden />}
          </div>
        </div>
        <div className="bj-hands">
          {pub.order.map((pid) => {
            const h = pub.hands[pid];
            const v = bjValue(h.cards).total;
            const tag = h.result ? t.table.blackjack.results[h.result] : h.status === 'bust' ? t.table.blackjack.bust : h.status === 'blackjack' ? t.table.blackjack.blackjack : '';
            return (
              <div key={pid} className={`bj-hand${pid === turnId ? ' turn' : ''}${h.result === 'win' || h.result === 'bj' ? ' win' : h.result === 'lose' ? ' lose' : ''}`}>
                <div className="bj-who">
                  {props.online && pid === props.me ? t.table.you : name(pid)} · 🪙{h.bet}
                  {h.doubled && ' ×2'}
                </div>
                <div className="bj-cards">
                  {h.cards.map((c, i) => (
                    <Card key={`${pub.rounds}-${pid}-${i}`} c={c} small delay={i < 2 ? 0.1 * i : 0} />
                  ))}
                </div>
                <div className="bj-total">
                  {v}
                  {tag && <b> · {tag}</b>}
                  {h.payout > 0 && <span className="bj-pay"> +{h.payout}</span>}
                </div>
              </div>
            );
          })}
          {pub.phase === 'bet' &&
            Object.entries(pub.bets).map(([pid, amt]) => (
              <div key={pid} className="bj-hand">
                <div className="bj-who">{name(pid)}</div>
                <div className="bj-total">🪙 {amt}</div>
              </div>
            ))}
        </div>
      </div>

      {pub.phase === 'bet' && id && (
        <div className="stack" style={{ gap: 8 }}>
          <div className="round-sub" style={{ textAlign: 'center' }}>
            {t.table.blackjack.bet}: <b>{pub.bets[id] ?? 0}</b>
          </div>
          <ChipPicker value={chip} onChange={(c) => { setChip(c); placeBet((pub.bets[id] ?? 0) + c); }} max={(pub.chips[id] ?? 0)} />
          {(pub.bets[id] ?? 0) > 0 && (
            <button className="btn btn-secondary btn-small" style={{ alignSelf: 'center' }} onClick={() => placeBet(0)}>
              {t.table.blackjack.clearBet}
            </button>
          )}
        </div>
      )}

      {pub.phase === 'play' && (
        <>
          {props.online && turnP && <TurnBanner mine={turnP.id === props.me} name={turnP.name} />}
          {!props.online && turnP && <div className="round-sub" style={{ textAlign: 'center' }}>{t.game.yourTurn(turnP.name)}</div>}
          <div className="game-bottom">
            <button className="btn btn-secondary" disabled={!canAct} onClick={() => props.act({ a: 'stand' })}>✋ {t.table.blackjack.stand}</button>
            <button className="btn btn-tinted" disabled={!canAct || (turnId ? pub.hands[turnId].cards.length !== 2 || (pub.chips[turnId] ?? 0) < pub.hands[turnId].bet : true)} onClick={() => props.act({ a: 'double' })}>
              ×2 {t.table.blackjack.double}
            </button>
            <button className="btn btn-primary" disabled={!canAct} onClick={() => props.act({ a: 'hit' })}>🂠 {t.table.blackjack.hit}</button>
          </div>
        </>
      )}

      {pub.phase !== 'play' && (
        <div className="game-bottom" style={{ marginTop: 10 }}>
          {host ? (
            pub.phase === 'bet' ? (
              <button className="btn btn-primary" disabled={!Object.keys(pub.bets).length} onClick={() => props.act({ a: 'bjdeal' })}>
                🂡 {t.table.blackjack.deal} · {t.table.blackjack.waitBets(Object.keys(pub.bets).length)}
              </button>
            ) : (
              <button className="btn btn-primary" onClick={() => props.act({ a: 'bjnext' })}>🪙 {t.table.blackjack.next}</button>
            )
          ) : (
            <p className="hint" style={{ flex: 1 }}>{myHand?.result ? t.table.blackjack.results[myHand.result] : t.table.waitHost}</p>
          )}
        </div>
      )}
      {pub.phase === 'done' && id && (myHand?.result === 'win' || myHand?.result === 'bj') && <Confetti />}
    </>
  );
}

/* ------------------------------ Poker ------------------------------ */

function HoldToPeek({ label, cards }: { label: string; cards: PlayingCard[] }) {
  const [on, setOn] = useState(false);
  return (
    <button
      className={`peek${on ? ' on' : ''}`}
      onPointerDown={() => setOn(true)}
      onPointerUp={() => setOn(false)}
      onPointerLeave={() => setOn(false)}
      onPointerCancel={() => setOn(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {on ? (
        <span className="peek-cards">
          {cards.map((c, i) => (
            <Card key={i} c={c} />
          ))}
        </span>
      ) : (
        <span>👀 {label}</span>
      )}
    </button>
  );
}

export function PokerView(props: CasinoProps & { pub: PokerPub }) {
  const { t } = useApp();
  const { pub } = props;
  const host = !props.online || props.isHost;
  const live = ['preflop', 'flop', 'turn', 'river'].includes(pub.phase);
  const actor = live ? pub.order[pub.toAct] : null;
  const actorP = props.players.find((p) => p.id === actor) ?? null;
  const canAct = !!actor && (!props.online || props.override || actor === props.me);
  const seat = actor ? pub.seats[actor] : null;
  const toCall = seat ? Math.max(0, pub.currentBet - seat.bet) : 0;
  const stack = actor ? (pub.chips[actor] ?? 0) : 0;
  const minTo = pub.currentBet + pub.minRaise;
  const potTo = pub.currentBet + Math.max(pub.minRaise, pub.pot + toCall);
  const name = (pid: string) => props.players.find((p) => p.id === pid)?.name ?? '';
  const prevPhase = useRef(pub.phase);

  useEffect(() => {
    if (pub.phase !== prevPhase.current) {
      if (pub.phase === 'showdown') sfx.success();
      else sfx.card();
      prevPhase.current = pub.phase;
    }
  }, [pub.phase]);

  const myCards = props.online ? props.holes ?? null : null;
  const winnerIds = new Set(pub.winners.map((w) => w.id));
  const iWon = props.online && props.me && winnerIds.has(props.me);
  const strength = useMemo(() => (myCards && pub.board.length >= 3 ? bestHand([...myCards, ...pub.board])[0] : null), [myCards, pub.board]);

  return (
    <>
      <ChipBar chips={pub.chips} players={props.players} me={props.me} active={actor} act={props.act} online={props.online} />
      {(iWon || (!props.online && pub.phase === 'showdown')) && <Confetti key={pub.hands} />}
      <div className="felt poker">
        <div className="poker-top">
          <span>{t.table.poker.phases[pub.phase]}</span>
          <span className="poker-pot">🪙 {t.table.poker.pot(pub.pot)}</span>
          <span>{t.table.poker.blinds(SMALL_BLIND, BIG_BLIND)}</span>
        </div>
        <div className="board">
          {Array.from({ length: 5 }, (_, i) => (
            <Card key={`${pub.hands}-${i}-${pub.board[i] ? 'u' : 'd'}`} c={pub.board[i]} hidden={!pub.board[i]} delay={i < 3 ? i * 0.12 : 0} />
          ))}
        </div>
        {pub.last && live && (
          <div className="small-note" style={{ color: '#fff' }}>
            {name(pub.last.id)} {t.table.poker.last[pub.last.a]}
            {pub.last.a === 'raise' || pub.last.a === 'call' || pub.last.a === 'allin' ? ` ${pub.last.amt}` : ''}
          </div>
        )}
        {pub.phase === 'showdown' &&
          pub.winners.map((w) => (
            <div key={w.id} className="result-big good">
              🏆 {t.table.poker.wins(name(w.id), w.amount)} <small>· {w.cat < 0 ? t.table.poker.everyoneFolded : t.table.poker.hand[w.cat]}</small>
            </div>
          ))}
      </div>

      <div className="poker-seats">
        {pub.order.map((pid, i) => {
          const s = pub.seats[pid];
          const shown = pub.shown[pid];
          return (
            <div key={pid} className={`poker-seat${pid === actor ? ' turn' : ''}${s.folded ? ' folded' : ''}${winnerIds.has(pid) ? ' win' : ''}`}>
              <span className="ps-name">
                {i === 0 && <span className="dealer-btn">D</span>}
                {props.online && pid === props.me ? t.table.you : name(pid)}
              </span>
              <span className="ps-stack">🪙 {pub.chips[pid] ?? 0}</span>
              {s.bet > 0 && <span className="ps-bet">{s.bet}</span>}
              {s.folded && <span className="ps-tag">{t.table.poker.folded}</span>}
              {s.allIn && !s.folded && <span className="ps-tag all">{t.table.poker.allInTag}</span>}
              {shown && (
                <span className="ps-shown">
                  {shown.map((c, k) => (
                    <Card key={k} c={c} small />
                  ))}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* my cards */}
      {props.online && myCards && live && pub.seats[props.me ?? '']?.folded === false && (
        <div className="my-holes">
          <span className="small-note">{t.table.poker.yourCards}{strength !== null && ` · ${t.table.poker.hand[strength]}`}</span>
          <div className="row" style={{ gap: 8, justifyContent: 'center' }}>
            {myCards.map((c, i) => (
              <Card key={`${pub.hands}-${i}`} c={c} />
            ))}
          </div>
        </div>
      )}
      {!props.online && live && actor && props.localHoles?.[actor] && <HoldToPeek label={t.table.poker.peekLocal(name(actor))} cards={props.localHoles[actor]} />}

      {live ? (
        <>
          {props.online && actorP && <TurnBanner mine={actorP.id === props.me} name={actorP.name} />}
          <div className="poker-actions">
            <button className="btn btn-danger" disabled={!canAct} onClick={() => props.act({ a: 'fold' })}>{t.table.poker.fold}</button>
            {toCall === 0 ? (
              <button className="btn btn-secondary" disabled={!canAct} onClick={() => props.act({ a: 'check' })}>{t.table.poker.check}</button>
            ) : (
              <button className="btn btn-secondary" disabled={!canAct} onClick={() => props.act({ a: 'call' })}>{t.table.poker.call(Math.min(toCall, stack))}</button>
            )}
            {stack + (seat?.bet ?? 0) > minTo && (
              <button className="btn btn-tinted" disabled={!canAct} onClick={() => props.act({ a: 'raise', to: minTo })}>{t.table.poker.raise(minTo)}</button>
            )}
            {stack + (seat?.bet ?? 0) > potTo && potTo > minTo && (
              <button className="btn btn-tinted" disabled={!canAct} onClick={() => props.act({ a: 'raise', to: potTo })}>{t.table.poker.raise(potTo)}</button>
            )}
            <button className="btn btn-primary" disabled={!canAct || stack <= 0} onClick={() => props.act({ a: 'allin' })}>{t.table.poker.allin}</button>
          </div>
        </>
      ) : (
        <div className="game-bottom" style={{ marginTop: 10 }}>
          {host ? (
            <button className="btn btn-primary" disabled={props.players.filter((p) => (pub.chips[p.id] ?? 0) > 0).length < 2} onClick={() => props.act({ a: 'pdeal' })}>
              🃏 {pub.hands ? t.table.poker.nextHand : t.table.poker.deal}
            </button>
          ) : (
            <p className="hint" style={{ flex: 1 }}>{t.table.waitHost}</p>
          )}
        </div>
      )}
    </>
  );
}

/* ------------------------- Turn games (ccard) ------------------------- */

export function CTurnView(props: CasinoProps & { pub: CTurnPub }) {
  const { t } = useApp();
  const st = props.pub;
  const game = st.game;
  const host = !props.online || props.isHost;
  const me = props.players[st.turn % Math.max(1, props.players.length)];
  const canAct = game === 'highcard' ? host : !props.online || props.override || me?.id === props.me;
  const myChips = me ? (st.chips[me.id] ?? 0) : 0;
  const name = (id: string) => props.players.find((p) => p.id === id)?.name ?? '';
  const send = (move: CasinoAction) => {
    sfx.tap();
    props.act({ a: 'cc', move });
  };
  const nextName = (() => {
    for (let k = 1; k <= props.players.length; k++) {
      const p = props.players[(st.turn + k) % props.players.length];
      if ((st.chips[p.id] ?? 0) > 0) return p.name;
    }
    return me?.name ?? '';
  })();

  useEffect(() => {
    if (st.phase === 'won') sfx.success();
    else if (st.phase === 'lost' && st.bet > 0) sfx.fail();
  }, [st.phase, st.round]);

  return (
    <>
      <ChipBar chips={st.chips} players={props.players} me={props.me} active={game === 'highcard' ? null : me?.id} act={props.act} online={props.online} />
      {((st.phase === 'won' && st.pending >= 500) || (game === 'highcard' && st.winners.length > 0 && st.pot >= 200)) && <Confetti key={st.round} />}
      <div className="felt">
        {st.event && st.phase !== 'bet' && (
          <div key={`e${st.round}`} className="casino-event">
            {t.casino.events[st.event]}
            {st.rule && <div className="casino-rule">{t.casino.rules[st.rule]}</div>}
          </div>
        )}
        {game === 'highcard' ? (
          <div className="hc-grid">
            {props.players.map((p, i) => {
              const c = st.hands[p.id];
              const win = st.winners.includes(p.id);
              return (
                <div key={p.id} className={`hc-seat${win ? ' win' : ''}`}>
                  <div className="hc-card">{c ? <Card key={`${st.round}-${p.id}`} c={c} delay={i * 0.12} /> : <span className="mini-card">🪙</span>}</div>
                  <span className="cp-name">{win ? '👑 ' : ''}{p.name}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="casino-stage">
            {game === 'oddeven' ? (
              <div className="dice-row" style={{ fontSize: 64 }}>
                {st.dice ? <span key={st.round + st.doubles}>{['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][st.dice[0] - 1]} {['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][st.dice[1] - 1]}</span> : '🎲🎲'}
              </div>
            ) : (
              <Card c={game === 'updown' ? st.card : st.phase === 'bet' || st.phase === 'guess' ? null : st.revealed} hidden={game === 'redblack' && (st.phase === 'bet' || st.phase === 'guess')} />
            )}
            {st.phase !== 'bet' && <div className="casino-bet">{t.casino.bet(st.bet)}</div>}
          </div>
        )}
        <div className="casino-msg" aria-live="polite">
          {game === 'highcard' && st.winners.length > 0 && <span className="result-big good">{t.casino.wins(st.winners.map(name).join(' & '), st.pot)}</span>}
          {game !== 'highcard' && st.phase === 'won' && <span className="result-big good">{t.casino.won(st.pending)}</span>}
          {game !== 'highcard' && st.phase === 'lost' && st.bet > 0 && <span className="result-big bad">{t.casino.lost(st.bet)}</span>}
          {game !== 'highcard' && st.phase === 'done' && <span className="result-big good">{t.casino.collected(me?.name ?? '', st.collected)}</span>}
        </div>
      </div>

      {props.online && game !== 'highcard' && me && <TurnBanner mine={me.id === props.me} name={me.name} />}

      {game === 'highcard' ? (
        <div className="stack" style={{ gap: 6 }}>
          <button className="btn btn-primary btn-large" disabled={!canAct || props.players.filter((p) => (st.chips[p.id] ?? 0) > 0).length < 2} onClick={() => send({ a: 'deal' })}>
            🃏 {t.casino.deal}
          </button>
          <p className="hint">{t.casino.dealHint(ANTE)}</p>
        </div>
      ) : st.phase === 'bet' ? (
        <div className="stack" style={{ gap: 8 }}>
          {!props.online && <div className="round-sub" style={{ textAlign: 'center' }}>{t.game.yourTurn(me?.name ?? '')} · {t.casino.yourBet}</div>}
          {myChips <= 0 ? (
            <button className="btn btn-secondary" disabled={!canAct} onClick={() => send({ a: 'next' })}>{t.casino.broke}</button>
          ) : (
            <div className="bet-row">
              {BETS.filter((b) => b >= (st.rule === 'min50' ? 50 : BETS[0])).map((b) => (
                <button key={b} className="casino-chip" disabled={!canAct || b > myChips} onClick={() => send({ a: 'bet', amount: b })}>
                  {b}
                </button>
              ))}
              <button className="casino-chip all" disabled={!canAct} onClick={() => send({ a: 'bet', amount: myChips })}>
                {t.casino.allIn}
              </button>
            </div>
          )}
        </div>
      ) : st.phase === 'guess' ? (
        <div className="game-bottom">
          {game === 'updown' && (
            <>
              <button className="btn btn-secondary" disabled={!canAct} onClick={() => send({ a: 'guess', choice: 'down' })}>⬇️ {t.ud.down}</button>
              <button className="btn btn-primary" disabled={!canAct} onClick={() => send({ a: 'guess', choice: 'up' })}>⬆️ {t.ud.up}</button>
            </>
          )}
          {game === 'redblack' && (
            <>
              <button className="btn casino-red" disabled={!canAct} onClick={() => send({ a: 'guess', choice: 'red' })}>♥ {t.casino.red}</button>
              <button className="btn casino-black" disabled={!canAct} onClick={() => send({ a: 'guess', choice: 'black' })}>♠ {t.casino.black}</button>
            </>
          )}
          {game === 'oddeven' && (
            <>
              <button className="btn btn-secondary" disabled={!canAct} onClick={() => send({ a: 'guess', choice: 'odd' })}>{t.casino.odd}</button>
              <button className="btn btn-primary" disabled={!canAct} onClick={() => send({ a: 'guess', choice: 'even' })}>{t.casino.even}</button>
            </>
          )}
        </div>
      ) : st.phase === 'won' ? (
        <div className="stack" style={{ gap: 6 }}>
          <div className="game-bottom">
            <button className="btn btn-primary" disabled={!canAct} onClick={() => send({ a: 'collect' })}>💰 {t.casino.collect(st.pending)}</button>
            <button className="btn btn-secondary" disabled={!canAct} onClick={() => send({ a: 'double' })}>🎲 {t.casino.double}</button>
          </div>
          <p className="hint">{t.casino.doubleHint}</p>
        </div>
      ) : (
        <button className="btn btn-primary btn-large" disabled={!canAct} onClick={() => send({ a: 'next' })}>
          {t.casino.next(nextName)} →
        </button>
      )}
    </>
  );
}
