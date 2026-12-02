import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../app-context';
import { isRed, type PlayingCard } from '../game/engine';
import {
  BIG_BLIND, REBUY, RED_NUMBERS, SMALL_BLIND, WHEEL, bestHand, bjCanSplit, bjValue,
  type BJHand, type BlackjackPub, type CTurnPub, type PokerPub, type RBetType, type RoulettePub,
} from '../game/casinoGames';
import { ANTE, BETS, type CasinoAction } from '../game/casino';
import type { MiniAction } from '../game/minigames';
import type { Player } from '../game/types';
import { Avatar } from '../ui/kit';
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

      <div className="game-bottom col" style={{ marginTop: 10 }}>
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

/** A card that slides in from the dealing shoe (top right of the table). */
function Dealt({ delay, children }: { delay: number; children: React.ReactNode }) {
  return (
    <span className="bj-dealt" style={{ animationDelay: `${delay}s` }}>
      {children}
    </span>
  );
}

export function BlackjackView(props: CasinoProps & { pub: BlackjackPub }) {
  const { t } = useApp();
  const tb = t.table.blackjack;
  const { pub } = props;
  const { id, setActing } = useActing(props);
  const [chip, setChip] = useState(25);
  const name = (pid: string) => (props.online && pid === props.me ? t.table.you : (props.players.find((p) => p.id === pid)?.name ?? ''));
  const withId = <T extends object>(a: T) => (props.online ? a : { ...a, id });
  const autopilot = !props.online || props.isHost;
  const n = pub.order.length;

  // the dealer plays by itself: the host's phone takes one dealer step at a time
  useEffect(() => {
    if (!autopilot) return;
    if (pub.phase === 'dealer') {
      const timer = setTimeout(() => props.act({ a: 'bjdealer' }), pub.holeDown ? 1300 : 1100);
      return () => clearTimeout(timer);
    }
    if (pub.phase === 'play' || pub.phase === 'insurance') {
      // someone left in the middle of a round: carry on without them
      const timer = setInterval(() => props.act({ a: 'bjdealer' }), 4000);
      return () => clearInterval(timer);
    }
  }, [autopilot, pub.phase, pub.dealer.length, pub.holeDown]); // eslint-disable-line react-hooks/exhaustive-deps

  // results stay on screen a moment before the next round can start
  const [canNext, setCanNext] = useState(pub.phase === 'done');
  useEffect(() => {
    if (pub.phase !== 'done') {
      setCanNext(false);
      return;
    }
    const timer = setTimeout(() => setCanNext(true), 2600);
    return () => clearTimeout(timer);
  }, [pub.phase, pub.rounds]);

  // my last bet, offered again next round
  const lastBet = useRef(0);
  const myHands = id ? pub.hands[id] : undefined;
  if (myHands?.length) lastBet.current = myHands[0].doubled ? myHands[0].bet / 2 : myHands[0].bet;

  // sounds
  useEffect(() => {
    if (pub.phase === 'play' || pub.phase === 'insurance') sfx.card();
  }, [pub.rounds, pub.phase === 'play' || pub.phase === 'insurance']); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (pub.phase === 'dealer' || pub.dealer.length > 1) sfx.card();
  }, [pub.dealer.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // my result this round
  const net = (() => {
    if (!id || !myHands) return null;
    const staked = myHands.reduce((s, h) => s + h.bet, 0) + (pub.insurance[id] ?? 0);
    const dealerBJ = pub.dealer.length === 2 && bjValue(pub.dealer).total === 21;
    const back = myHands.reduce((s, h) => s + h.payout, 0) + (dealerBJ ? (pub.insurance[id] ?? 0) * 3 : 0);
    return back - staked;
  })();
  useEffect(() => {
    if (pub.phase !== 'done' || net === null) return;
    const timer = setTimeout(() => (net > 0 ? sfx.success() : net < 0 ? sfx.fail() : sfx.tap()), 500);
    return () => clearTimeout(timer);
  }, [pub.phase, pub.rounds]); // eslint-disable-line react-hooks/exhaustive-deps

  const dealerV = bjValue(pub.holeDown ? pub.dealer.slice(0, 1) : pub.dealer).total;
  const placeBet = (amt: number) => {
    if (!id) return;
    sfx.tap();
    props.act(withId({ a: 'bjbet' as const, amt }));
  };
  const ready = pub.ready ?? [];
  const iAmReady = !!id && ready.includes(id);
  const readyN = props.players.filter((p) => ready.includes(p.id)).length;
  const myBet = id ? (pub.bets[id] ?? 0) : 0;
  const myChips = id ? (pub.chips[id] ?? 0) : 0;
  const activeIdx = id ? (pub.active[id] ?? 0) : 0;
  const myHand = myHands?.[activeIdx];
  const myTurn = pub.phase === 'play' && !!myHand && myHand.status === 'playing';
  const bestHandOf = (hs: BJHand[]) => hs.find((h) => h.result === 'bj') ?? hs.find((h) => h.result === 'win') ?? hs.find((h) => h.result === 'push') ?? hs[0];
  // seats: me first, then the others in table order
  const seats = id && pub.order.includes(id) ? [id, ...pub.order.filter((x) => x !== id)] : pub.order;
  // deal order at the table: card 1 to everyone, dealer up card, card 2 to everyone, hole card
  const dealDelay = (seat: number, card: number) => (card === 0 ? seat : n + 1 + seat) * 0.28;

  return (
    <>
      <ChipBar chips={pub.chips} players={props.players} me={props.me} active={id} onPick={pub.phase === 'bet' ? setActing : undefined} act={props.act} online={props.online} ready={pub.phase === 'bet' ? ready : undefined} />
      <div className={`felt blackjack ph-${pub.phase}`}>
        <div className="bj-shoe" aria-hidden="true" />
        <div className="bj-dealer">
          <div className="bj-label">
            🤵 {tb.dealer}
            {pub.dealer.length > 0 && <b className="bj-dealer-total"> · {dealerV}</b>}
          </div>
          <div className="bj-cards">
            {pub.dealer.map((c, i) => (
              <Dealt key={`${pub.rounds}-d${i}`} delay={i === 0 ? n * 0.28 : 0}>
                <Card c={c} />
              </Dealt>
            ))}
            {pub.holeDown && (
              <Dealt key={`${pub.rounds}-hole`} delay={(2 * n + 1) * 0.28}>
                <span className="mini-card bj-back" aria-label="?" />
              </Dealt>
            )}
          </div>
          <div className="bj-dealer-msg" aria-live="polite">
            {pub.phase === 'insurance' && tb.insQ}
            {pub.phase === 'dealer' && tb.dealerTurn}
            {pub.phase === 'done' && (dealerV > 21 ? tb.dealerBust : tb.dealerHas(dealerV))}
          </div>
        </div>

        {pub.phase === 'bet' ? (
          <div className="bj-seats">
            {props.players
              .filter((p) => (pub.bets[p.id] ?? 0) > 0)
              .map((p) => (
                <div key={p.id} className={`bj-seat bet${ready.includes(p.id) ? ' is-ready' : ''}`}>
                  <div className="bj-who">{name(p.id)}</div>
                  <div className="bj-stake">🪙 {pub.bets[p.id]}</div>
                  {ready.includes(p.id) && <div className="bj-badge ok">✓</div>}
                </div>
              ))}
          </div>
        ) : (
          <div className="bj-seats">
            {seats.map((pid, seat) => {
              const hs = pub.hands[pid];
              if (!hs) return null;
              const mine = pid === id;
              const done = hs.every((h) => h.status !== 'playing');
              const res = pub.phase === 'done' ? bestHandOf(hs).result : null;
              const last = pub.last[pid];
              return (
                <div key={pid} className={`bj-seat${mine ? ' mine' : ''}${res ? ` res-${res}` : ''}`}>
                  <div className="bj-who">
                    <span>{name(pid)}</span>
                    {pub.phase === 'play' && <span className={`bj-state${done ? ' done' : ''}`}>{done ? `✓ ${tb.finished}` : tb.playing}</span>}
                  </div>
                  {hs.map((h, hi) => {
                    const v = bjValue(h.cards).total;
                    const isActive = pub.phase === 'play' && hs.length > 1 && hi === (pub.active[pid] ?? 0) && h.status === 'playing';
                    return (
                      <div key={hi} className={`bj-hand${isActive ? ' active' : ''}${h.result ? ` r-${h.result}` : ''}`}>
                        <div className="bj-cards">
                          {h.cards.map((c, i) => (
                            <Dealt key={`${pub.rounds}-${pid}-${hi}-${i}`} delay={hi === 0 && i < 2 && !h.split ? dealDelay(seat, i) : 0}>
                              <Card c={c} small={!mine} />
                            </Dealt>
                          ))}
                        </div>
                        <div className="bj-total">
                          <span className="bj-v">{v}</span>
                          <span className="bj-stake">🪙 {h.bet}{h.doubled ? ' ×2' : ''}</span>
                          {h.result ? (
                            <b key={`r${pub.rounds}`} className={`bj-tag t-${h.result}`} style={{ animationDelay: `${0.25 + hi * 0.2}s` }}>
                              {tb.results[h.result]}
                              {h.payout > 0 && ` +${h.payout}`}
                            </b>
                          ) : h.status === 'bust' ? (
                            <b className="bj-tag t-lose">{tb.bust}</b>
                          ) : h.status === 'blackjack' ? (
                            <b className="bj-tag t-bj">{tb.blackjack}</b>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                  {last && pub.phase !== 'done' && (
                    <span key={`${last}-${hs.reduce((s, h) => s + h.cards.length, 0)}`} className={`bj-last l-${last}`}>
                      {tb.last[last]}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* results */}
      {pub.phase === 'done' && (
        <div className="bj-result-wrap" aria-live="polite">
          {net === null ? (
            <div className="bj-result neutral">{tb.sittingOut}</div>
          ) : (
            <div key={pub.rounds} className={`bj-result ${net > 0 ? (myHands?.some((h) => h.result === 'bj') ? 'bj' : 'win') : net < 0 ? 'lose' : 'push'}`}>
              {net > 0 ? (myHands?.some((h) => h.result === 'bj') ? tb.youBJ(net) : tb.youWin(net)) : net < 0 ? tb.youLose(-net) : tb.youPush}
            </div>
          )}
        </div>
      )}

      {/* betting */}
      {pub.phase === 'bet' && id && (
        <div className="stack" style={{ gap: 8 }}>
          <div className="round-sub" style={{ textAlign: 'center' }}>
            {tb.bet}: <b>{myBet}</b>
          </div>
          <ChipPicker value={chip} onChange={(c) => { setChip(c); placeBet(myBet + c); }} max={myChips} />
          <div className="row" style={{ justifyContent: 'center', gap: 8 }}>
            {myBet === 0 && lastBet.current > 0 && lastBet.current <= myChips && (
              <button className="btn btn-tinted btn-small" onClick={() => placeBet(lastBet.current)}>
                🔁 {tb.sameBet(lastBet.current)}
              </button>
            )}
            {myBet > 0 && (
              <button className="btn btn-secondary btn-small" onClick={() => placeBet(0)}>
                {tb.clearBet}
              </button>
            )}
          </div>
        </div>
      )}

      <div className="game-bottom col" style={{ marginTop: 10 }}>
        {pub.phase === 'bet' && (
          <>
            <button
              className={`btn ${iAmReady ? 'btn-secondary' : 'btn-primary'}`}
              onClick={() => {
                sfx.tap();
                props.act(withId({ a: 'bjready' as const }));
              }}
            >
              {iAmReady ? tb.notReady : myBet ? tb.ready : tb.sitOut}
            </button>
            <p className="hint" style={{ textAlign: 'center' }}>{tb.readyCount(readyN, props.players.length)}</p>
          </>
        )}

        {pub.phase === 'insurance' && (
          id && pub.order.includes(id) && !(id in pub.insurance) ? (
            <div className="row" style={{ gap: 8 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => props.act(withId({ a: 'bjins' as const, take: false }))}>
                {tb.insNo}
              </button>
              <button
                className="btn btn-tinted"
                style={{ flex: 1 }}
                disabled={myChips < Math.floor((myHands?.[0]?.bet ?? 0) / 2) || Math.floor((myHands?.[0]?.bet ?? 0) / 2) < 1}
                onClick={() => props.act(withId({ a: 'bjins' as const, take: true }))}
              >
                🛡️ {tb.insYes(Math.floor((myHands?.[0]?.bet ?? 0) / 2))}
              </button>
            </div>
          ) : (
            <p className="hint" style={{ textAlign: 'center' }}>{tb.insWait}</p>
          )
        )}

        {pub.phase === 'play' && (
          myTurn && myHand ? (
            <>
              <p className="hint bj-your-move" style={{ textAlign: 'center' }}>
                {tb.yourMove}
                {myHands && myHands.length > 1 && ` · ${tb.handOf(activeIdx + 1, myHands.length)}`}
              </p>
              <div className="bj-actions">
                <button className="btn btn-secondary" onClick={() => { sfx.tap(); props.act(withId({ a: 'stand' as const })); }}>✋ {tb.stand}</button>
                <button className="btn btn-tinted" disabled={myHand.cards.length !== 2 || myChips < myHand.bet} onClick={() => props.act(withId({ a: 'double' as const }))}>
                  ×2 {tb.double}
                </button>
                {myHands && bjCanSplit(myHand, myHands.length) && (
                  <button className="btn btn-tinted" disabled={myChips < myHand.bet} onClick={() => props.act(withId({ a: 'split' as const }))}>
                    ✂️ {tb.split}
                  </button>
                )}
                <button className="btn btn-primary" onClick={() => { sfx.card(); props.act(withId({ a: 'hit' as const })); }}>🂠 {tb.hit}</button>
              </div>
            </>
          ) : (
            <p className="hint" style={{ textAlign: 'center' }}>{tb.waitOthers}</p>
          )
        )}

        {pub.phase === 'dealer' && <p className="hint" style={{ textAlign: 'center' }}>{tb.dealerTurn}</p>}

        {pub.phase === 'done' && (
          <button className="btn btn-primary" disabled={!canNext} onClick={() => props.act({ a: 'bjnext' })}>
            🪙 {tb.next}
          </button>
        )}
      </div>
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
  const strength = useMemo(() => (myCards && pub.board.length >= 3 ? bestHand([...myCards, ...pub.board])[0] : null), [myCards, pub.board]);

  return (
    <>
      <ChipBar chips={pub.chips} players={props.players} me={props.me} active={actor} act={props.act} online={props.online} />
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
