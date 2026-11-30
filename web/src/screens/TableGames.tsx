import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../app-context';
import { addScore, isRed, type PlayingCard } from '../game/engine';
import {
  HORSE_FINISH, HOST, RING_SIZE, SUIT_LIST, applyMini, initMini, ringLeft, turnPlayer,
  type Drink, type MiniAction, type MiniKind, type MiniPub, type MiniState,
} from '../game/minigames';
import { PACKS } from '../i18n';
import type { Player } from '../game/types';
import { Avatar, Confetti } from '../ui/kit';
import { DrinkOverlay, TurnBanner, type DrinkItem } from '../ui/fx';
import { sfx } from '../feedback';
import { GameShell, PickPlayer } from './SpecialGames';

export interface TableProps {
  pub: MiniPub;
  players: Player[];
  /** my player id (online); null when playing on one phone */
  me: string | null;
  isHost: boolean;
  online: boolean;
  /** host is acting for a player who left their phone */
  override?: boolean;
  act: (a: MiniAction) => void;
}

/** Group drinks per player into overlay rows. */
export function drinkItems(drinks: Drink[], players: Player[]): DrinkItem[] {
  const map = new Map<string, DrinkItem>();
  for (const d of drinks) {
    const p = players.find((x) => x.id === d.id);
    if (!p) continue;
    const cur = map.get(d.id) ?? { name: p.name, n: 0, chug: false };
    cur.n += d.n;
    cur.chug ||= !!d.chug;
    map.set(d.id, cur);
  }
  return [...map.values()];
}

/** Strict turns: online only the player whose turn it is may act (the host too), unless the host overrides. */
function useCanAct(props: TableProps) {
  return (p: Player | null) => !props.online || !!props.override || (!!p && p.id === props.me);
}

/* ---------------- shared bits ---------------- */

export function BigCard({ card, animKey, className = '' }: { card: PlayingCard | null; animKey?: string | number; className?: string }) {
  if (!card) return <div className={`pcard back ${className}`} aria-hidden="true">🍻</div>;
  return (
    <div key={animKey} className={`pcard flip-in${isRed(card) ? ' red' : ''} ${className}`} role="img" aria-label={`${card.rank} ${card.suit}`}>
      <div className="corner">
        {card.rank}
        <br />
        {card.suit}
      </div>
      <div className="center">{card.suit}</div>
      <div className="corner end">
        {card.rank}
        <br />
        {card.suit}
      </div>
    </div>
  );
}

/** Reveal something a moment after a state change (lets the animation play first). */
function useDelayed<T>(value: T, key: unknown, ms: number): T | null {
  const [shown, setShown] = useState<T | null>(value);
  useEffect(() => {
    setShown(null);
    const id = setTimeout(() => setShown(value), ms);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return shown;
}

/* ---------------- Three Man ---------------- */

const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

function Die({ value, animKey }: { value: number; animKey: string }) {
  return (
    <div key={animKey} className={`die tumble${value === 3 ? ' three' : ''}`} role="img" aria-label={String(value)}>
      {Array.from({ length: 9 }, (_, i) => (PIPS[value].includes(i) ? <i key={i} /> : <span key={i} />))}
    </div>
  );
}

export function DiceView(props: TableProps) {
  const { t } = useApp();
  const pub = props.pub as Extract<MiniPub, { kind: 'dice' }>;
  const canAct = useCanAct(props);
  const turn = turnPlayer(pub, props.players);
  const events = useDelayed(pub.events, pub.rolls, 650);
  const tm = props.players.find((p) => p.id === pub.threeMan);

  useEffect(() => {
    if (pub.rolls) sfx.spin();
  }, [pub.rolls]);

  const text = (e: (typeof pub.events)[number]) => {
    switch (e.k) {
      case 'newThree':
        return t.dice.newThree(e.p ?? '');
      case 'three':
        return t.dice.three(e.p ?? '', e.n ?? 1);
      case 'seven':
        return t.dice.seven(e.p ?? '');
      case 'eleven':
        return t.dice.eleven(e.p ?? '');
      case 'nine':
        return t.dice.nine;
      case 'double':
        return t.dice.double(e.n ?? 1);
      case 'nothing':
        return t.dice.nothing(e.p ?? '');
      case 'again':
        return t.dice.again;
    }
  };

  return (
    <>
      <div className="card-area" style={{ flexDirection: 'column', gap: 16, textAlign: 'center' }}>
        {props.online && turn && <TurnBanner mine={turn.id === props.me} name={turn.name} />}
        <div className="badge-line">
          {!props.online && turn && <span className="chip-btn">🎲 {t.game.yourTurn(turn.name)}</span>}
          <span className="chip-btn">3️⃣ {tm ? `${t.dice.threeMan}: ${tm.name}` : t.dice.none}</span>
        </div>
        <div className="dice-row">
          <Die value={pub.d[0]} animKey={`a${pub.rolls}`} />
          <Die value={pub.d[1]} animKey={`b${pub.rolls}`} />
        </div>
        <div className="stack" style={{ gap: 6, minHeight: 96 }} aria-live="polite">
          {(events ?? []).map((e, i, all) => (
            <div key={`${pub.rolls}-${i}`} className="drink-row" style={{ animationDelay: `${i * 0.1}s`, fontWeight: i === all.length - 1 ? 600 : 800, fontSize: 18, color: i === all.length - 1 ? 'var(--text-2)' : 'var(--text)' }}>
              {text(e)}
            </div>
          ))}
        </div>
      </div>
      <div className="game-bottom">
        <button className="btn btn-primary" onClick={() => props.act({ a: 'roll' })} disabled={!canAct(turn)}>
          🎲 {canAct(turn) ? t.dice.roll : t.fx.waitingFor(turn?.name ?? '')}
        </button>
      </div>
    </>
  );
}

/* ---------------- Ride the Bus ---------------- */

export function BusView(props: TableProps) {
  const { t, settings } = useApp();
  const pub = props.pub as Extract<MiniPub, { kind: 'bus' }>;
  const canAct = useCanAct(props);
  const rider = turnPlayer(pub, props.players);
  const mine = canAct(rider);
  const meIsRider = !props.online || rider?.id === props.me;
  const flipped = pub.up.flat().filter(Boolean).length;
  const name = (id: string) => props.players.find((p) => p.id === id)?.name ?? '';

  useEffect(() => {
    if (pub.phase !== 'ride') return;
    if (pub.status === 'bust') sfx.fail();
    else if (pub.status === 'off') sfx.success();
    else if (flipped) sfx.card();
  }, [pub.status, flipped, pub.phase]);
  const picked = Object.keys(pub.picks).length;
  useEffect(() => {
    if (picked) sfx.card();
  }, [picked]);

  /* ---- who takes the bus: everyone draws, lowest card rides ---- */
  if (pub.phase === 'pick') {
    const tie = pub.contenders.length < props.players.length && pub.pickRound > 1;
    const iCanPick = props.online && props.me && pub.contenders.includes(props.me) && !pub.picks[props.me];
    return (
      <>
        <div className="card-area" style={{ flexDirection: 'column', gap: 14, justifyContent: 'flex-start' }}>
          <div className="round-head">
            <div className="round-title">🚌 {t.bus.whoRides}</div>
            <div className="round-sub">{tie ? t.bus.tie(pub.contenders.map(name).join(' & ')) : t.bus.pickHint}</div>
          </div>
          <div className="pick-cards">
            {props.players.map((p, i) => {
              const c = pub.picks[p.id];
              const inDraw = pub.contenders.includes(p.id);
              const can = inDraw && !c && (props.online ? props.override || p.id === props.me : true);
              return (
                <button
                  key={`${p.id}-${pub.pickRound}`}
                  className={`pick-card deal-in${!inDraw ? ' out' : ''}`}
                  style={{ ['--i' as string]: i }}
                  disabled={!can}
                  onClick={() => props.act(props.online && !props.override ? { a: 'pick' } : { a: 'pick', id: p.id })}
                >
                  <span className={`mini-card ${c ? 'up flip-in' : ''}${c && isRed(c) ? ' red' : ''}`}>
                    {c ? (
                      <span>
                        {c.rank}
                        <br />
                        {c.suit}
                      </span>
                    ) : (
                      '🍻'
                    )}
                  </span>
                  <span className="pick-name">{p.id === props.me ? t.common.you : p.name}</span>
                </button>
              );
            })}
          </div>
          <p className="footnote" style={{ textAlign: 'center' }}>{t.bus.lowestRides}</p>
        </div>
        <div className="game-bottom">
          {props.online ? (
            <button className="btn btn-primary" onClick={() => props.act({ a: 'pick' })} disabled={!iCanPick}>
              🃏 {iCanPick ? t.bus.drawYours : t.bus.waitDraw}
            </button>
          ) : (
            <p className="hint" style={{ flex: 1 }}>{t.bus.tapEach}</p>
          )}
        </div>
      </>
    );
  }

  const riderCard = rider ? pub.picks[rider.id] : undefined;
  return (
    <>
      {pub.status === 'off' && (
        <>
          {meIsRider && <Confetti />}
          <div className="drive-off" aria-hidden="true">🚌💨</div>
        </>
      )}
      <div className="card-area" style={{ flexDirection: 'column', gap: 10 }}>
        {props.online && rider ? <TurnBanner mine={rider.id === props.me} name={rider.name} /> : null}
        {rider && (
          <div className="round-sub" style={{ textAlign: 'center' }}>
            🚌 {t.bus.chosen(rider.name, riderCard ? `${riderCard.rank}${riderCard.suit}` : '')}
          </div>
        )}
        <div className={`pyramid${pub.status === 'bust' ? ' shake' : ''}`} key={`p${pub.deals}`}>
          {pub.up.map((row, r) => (
            <div key={r} className={`pyr-row${r === pub.row && pub.status === 'play' && mine ? ' active' : ''}`}>
              <span className="row-label">{r + 1}🍺</span>
              {row.map((c, i) => {
                const bad = pub.bust && pub.bust[0] === r && pub.bust[1] === i;
                const idx = [0, 5, 9, 12, 14][r] + i; // deal bottom row first
                return (
                  <button
                    key={`${pub.deals}-${r}-${i}-${c ? 'u' : 'd'}`}
                    className={`mini-card ${c ? 'up flip-in' : 'deal-in'}${c && isRed(c) ? ' red' : ''}${bad ? ' bad glow-bad' : ''}${r > pub.row && !c ? ' dim' : ''}`}
                    style={{ ['--i' as string]: idx }}
                    onClick={() => props.act({ a: 'flip', r, i })}
                    disabled={!mine || r !== pub.row || !!c || pub.status !== 'play'}
                    aria-label={c ? `${c.rank}${c.suit}` : t.bus.row(r + 1)}
                  >
                    {c ? (
                      <span>
                        {c.rank}
                        <br />
                        {c.suit}
                      </span>
                    ) : (
                      '🍻'
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <p className="event-line" aria-live="polite">
          {pub.status === 'bust' &&
            (meIsRider ? (
              <span className="result-big bad">{t.bus.face(t.penalty(settings.drink, (pub.bust?.[0] ?? 0) + 1))}</span>
            ) : (
              <span className="small-note">{t.bus.otherBust(rider?.name ?? '', t.penalty(settings.drink, (pub.bust?.[0] ?? 0) + 1))}</span>
            ))}
          {pub.status === 'off' && <span className="result-big good">{t.bus.off(rider?.name ?? t.common.you)}</span>}
          {pub.status === 'play' && (pub.row > 0 ? `${t.bus.safe} · ${t.bus.row(pub.row + 1)}` : `${t.bus.tap} · ${t.bus.row(1)}`)}
        </p>
      </div>
      <div className="game-bottom">
        {pub.status === 'bust' && (
          <button className="btn btn-primary" onClick={() => props.act({ a: 'retry' })} disabled={!mine}>
            🔁 {mine ? t.bus.retry : t.fx.waitingFor(rider?.name ?? '')}
          </button>
        )}
        {pub.status === 'off' && (
          <button className="btn btn-primary" onClick={() => props.act({ a: 'newRound' })} disabled={!mine}>
            🃏 {t.bus.newRound}
          </button>
        )}
        {pub.status === 'play' && <p className="hint" style={{ flex: 1 }}>{mine ? t.bus.tap : t.fx.waitingFor(rider?.name ?? '')}</p>}
      </div>
    </>
  );
}

/* ---------------- Horse Race ---------------- */


export function HorseView(props: TableProps) {
  const { t, settings } = useApp();
  const pub = props.pub as Extract<MiniPub, { kind: 'horse' }>;
  const host = !props.online || props.isHost;
  const myBet = props.me ? pub.bets[props.me] : undefined;

  useEffect(() => {
    if (pub.phase === 'race' && pub.last) sfx.tick();
    if (pub.phase === 'done') sfx.boom();
  }, [pub.pos.join(','), pub.phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const name = (id: string) => props.players.find((p) => p.id === id)?.name ?? '';

  return (
    <>
      {pub.phase === 'done' && (!props.online || (!!props.me && pub.backers.includes(props.me))) && <Confetti />}
      <div className="card-area" style={{ flexDirection: 'column', gap: 12, justifyContent: 'flex-start', overflowY: 'auto' }}>
        <div className={`track${pub.phase === 'race' ? ' racing' : ''}`} aria-live="polite">
          {SUIT_LIST.map((suit, i) => (
            <div key={suit} className={`lane deal-in${pub.winner === i ? ' win' : ''}`} style={{ ['--i' as string]: i }}>
              <i className="finish" />
              <span className="horse" style={{ left: `calc(${pub.pos[i] / HORSE_FINISH} * (100% - 76px) + 6px)` }}>
                <span className="runner" aria-hidden="true">🐎</span>
                <span className={`suit${i === 1 || i === 2 ? ' red' : ''}`}>{suit}</span>
              </span>
            </div>
          ))}
        </div>

        {pub.phase === 'race' && pub.last && (
          <div key={pub.pos.join(',')} className="chip-btn last-card" style={{ fontSize: 20 }}>
            🃏 <span style={{ color: isRed(pub.last) ? '#e0245e' : undefined }}>{pub.last.rank}{pub.last.suit}</span>
          </div>
        )}

        {pub.phase === 'done' && pub.winner !== null && (
          <div className="stack" style={{ gap: 4, textAlign: 'center', width: '100%' }}>
            <div className="result-big good">{t.horse.winner(SUIT_LIST[pub.winner])}</div>
            <div style={{ fontWeight: 700 }}>{pub.backers.length ? t.horse.giveOut(pub.backers.map(name).join(', ')) : t.horse.nobody}</div>
            {pub.losers.map((l) => (
              <div key={l.id} className="drink-row" style={{ color: l.id === props.me ? 'var(--danger)' : 'var(--text-2)', fontWeight: l.id === props.me ? 800 : 500 }}>
                {name(l.id)} {SUIT_LIST[pub.bets[l.id] ?? 0]}: {t.penalty(settings.drink, l.n)}
              </div>
            ))}
          </div>
        )}

        {pub.phase === 'bets' && props.online && props.me && (
          <div className="pick-panel" style={{ width: '100%' }}>
            <div className="pick-title">🐎 {t.horse.yourHorse}</div>
            <div className="segmented large" style={{ marginTop: 8 }}>
              {SUIT_LIST.map((s, i) => (
                <button key={s} aria-pressed={myBet === i} onClick={() => props.act({ a: 'bet', suit: i })} style={{ fontSize: 24, color: i === 1 || i === 2 ? '#e0245e' : undefined }}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {pub.phase === 'bets' && (
          <div className="pick-panel" style={{ width: '100%' }}>
            <div className="pick-title">🐎 {t.horse.bets}</div>
            {!props.online && <div className="pick-hint">{t.horse.betsHint}</div>}
            <div className="pick-grid" style={{ marginTop: props.online ? 8 : 0 }}>
              {props.players.map((p) => (
                <button
                  key={p.id}
                  className="pick-btn"
                  disabled={props.online}
                  style={props.online ? { opacity: 1 } : undefined}
                  onClick={() => props.act({ a: 'bet', id: p.id, suit: ((pub.bets[p.id] ?? 0) + 1) % 4 })}
                >
                  <Avatar name={p.name} color={p.color} />
                  <span>{p.name}</span>
                  <span className="n" style={{ fontSize: 22, color: pub.bets[p.id] === 1 || pub.bets[p.id] === 2 ? '#e0245e' : 'var(--text)' }}>
                    {SUIT_LIST[pub.bets[p.id] ?? 0]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="game-bottom">
        {host ? (
          pub.phase === 'done' ? (
            <button className="btn btn-primary" onClick={() => props.act({ a: 'newRace' })}>
              🐎 {t.horse.again}
            </button>
          ) : (
            <button className="btn btn-primary" onClick={() => props.act({ a: 'start' })} disabled={pub.phase === 'race'}>
              🏁 {pub.phase === 'race' ? t.horse.racing : t.horse.start}
            </button>
          )
        ) : (
          <p className="hint" style={{ flex: 1 }}>{pub.phase === 'race' ? t.horse.racing : t.online.hostFlips}</p>
        )}
      </div>
    </>
  );
}

/* ---------------- Higher or Lower ---------------- */

function MiniCard({ c, i, latest }: { c: PlayingCard; i: number; latest?: boolean }) {
  return (
    <span className={`mini-card up${isRed(c) ? ' red' : ''}${latest ? ' flip-in latest' : ''}`} style={{ ['--i' as string]: i }}>
      <span>
        {c.rank}
        <br />
        {c.suit}
      </span>
    </span>
  );
}

export function HlView(props: TableProps) {
  const { t, settings } = useApp();
  const pub = props.pub as Extract<MiniPub, { kind: 'hl' }>;
  const canAct = useCanAct(props);
  const turn = turnPlayer(pub, props.players);
  const mine = canAct(turn);
  const lastPlayer = props.players.find((p) => p.id === pub.last);
  const iAmLast = !props.online || pub.last === props.me;
  const result = useDelayed(pub.result, pub.flips + (pub.over ? 1000 : 0), 380);
  const stripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    stripRef.current?.scrollTo({ left: stripRef.current.scrollWidth, behavior: 'smooth' });
  }, [pub.round.length]);
  useEffect(() => {
    if (!pub.flips) return;
    sfx.card();
    const id = setTimeout(() => (pub.result === 'correct' ? sfx.success() : pub.result === 'passed' ? sfx.tap() : sfx.fail()), 380);
    return () => clearTimeout(id);
  }, [pub.flips]); // eslint-disable-line react-hooks/exhaustive-deps

  const roundLabel = pub.over ? t.hl.roundOf(lastPlayer?.name ?? '') : t.hl.roundOf(turn?.name ?? '');

  return (
    <>
      <div className="card-area" style={{ flexDirection: 'column', gap: 12, textAlign: 'center' }}>
        {props.online && turn && <TurnBanner mine={turn.id === props.me} name={turn.name} />}
        {!props.online && turn && !pub.over && <div className="chip-btn">{t.game.yourTurn(turn.name)}</div>}

        <BigCard card={pub.card} animKey={pub.flips} className={result === 'wrong' ? 'shake glow-bad' : result === 'correct' ? 'glow-good' : ''} />

        <div className="round-strip-wrap">
          <div className="round-label">
            {roundLabel} · {t.hl.cards(pub.round.length)} · {t.game.streak(pub.streak)}
          </div>
          <div className="round-strip" ref={stripRef}>
            {pub.round.map((c, i) => (
              <MiniCard key={`${pub.flips}-${i}`} c={c} i={i} latest={i === pub.round.length - 1} />
            ))}
          </div>
        </div>

        <div style={{ minHeight: 30 }} aria-live="polite">
          {result === 'correct' && <span className="result-big good">✓ {t.game.correct}</span>}
          {result === 'same' && (iAmLast ? <span className="result-big bad">{t.game.same}</span> : <span className="small-note">{t.game.same}</span>)}
          {result === 'wrong' &&
            (iAmLast ? (
              <span className="result-big bad">{t.game.wrong(t.penalty(settings.drink, pub.pen))}</span>
            ) : (
              <span className="small-note">{t.hl.otherWrong(lastPlayer?.name ?? '', t.penalty(settings.drink, pub.pen))}</span>
            ))}
          {result === 'passed' && <span className="small-note">{t.hl.passed(lastPlayer?.name ?? '')}</span>}
        </div>
      </div>

      {pub.over ? (
        <div className="round-over">
          <div className="round-over-title">🏁 {t.hl.roundOver}</div>
          <div className="round-over-next">{t.hl.next(turn?.name ?? '')}</div>
          <button className="btn btn-primary" onClick={() => props.act({ a: 'newRound' })} disabled={!mine}>
            {!mine ? t.fx.waitingFor(turn?.name ?? '') : props.online ? `🃏 ${t.hl.startRound}` : `🃏 ${t.game.yourTurn(turn?.name ?? '')}`}
          </button>
        </div>
      ) : (
        <div className="stack" style={{ gap: 10 }}>
          <div className="game-bottom">
            <button className="btn btn-secondary" onClick={() => props.act({ a: 'guess', dir: 'down' })} disabled={!mine}>
              ⬇️ {t.game.lower}
            </button>
            <button className="btn btn-primary" onClick={() => props.act({ a: 'guess', dir: 'up' })} disabled={!mine}>
              ⬆️ {t.game.higher}
            </button>
          </div>
          {props.players.length > 1 && (
            <button className="btn btn-tinted" onClick={() => props.act({ a: 'pass' })} disabled={!mine || pub.round.length < 2}>
              ✋ {t.hl.stop}
            </button>
          )}
        </div>
      )}
    </>
  );
}

/* ---------------- Ring of Fire ---------------- */

/** Ring slot positions in % of the ring box. */
const SLOTS = Array.from({ length: RING_SIZE }, (_, i) => {
  const a = (i / RING_SIZE) * Math.PI * 2 - Math.PI / 2;
  // cards point outwards like a real ring of cards around a glass
  return { left: 50 + 44 * Math.cos(a), top: 50 + 44 * Math.sin(a), rot: (i / RING_SIZE) * 360 };
});

export function KingsView(props: TableProps) {
  const { t, settings } = useApp();
  const pub = props.pub as Extract<MiniPub, { kind: 'kings' }>;
  const canAct = useCanAct(props);
  const [pickBreaker, setPickBreaker] = useState(false);
  const turn = turnPlayer(pub, props.players);
  const mine = canAct(turn);
  const drawer = props.players.find((p) => p.id === pub.drawer);
  const rules = PACKS[settings.lang].kings;
  const top = pub.pile[pub.pile.length - 1];
  const rule = top ? rules[top.c.rank] : null;
  const left = ringLeft(pub);
  const over = left === 0 || pub.kings >= 4;
  const breaker = props.players.find((p) => p.id === pub.breaker);
  const meBroke = !props.online || pub.breaker === props.me;
  const meDrew = !props.online || pub.drawer === props.me;

  useEffect(() => {
    if (!pub.count) return;
    if (pub.event === 'king4') sfx.boom();
    else if (top?.c.rank === 'K') sfx.success();
    else sfx.card();
  }, [pub.count]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (pub.event === 'ring') sfx.boom();
  }, [pub.event, pub.breaker]);

  const drawRandom = () => {
    const free = pub.ring.split('').flatMap((c, i) => (c === '1' ? [i] : []));
    if (free.length) props.act({ a: 'draw', slot: free[Math.floor(Math.random() * free.length)] });
  };

  return (
    <>
      {pub.event === 'king4' && meDrew && <Confetti />}
      <p className="footnote" style={{ textAlign: 'center', margin: '0 0 4px' }}>
        {t.game.kingsLeft(left)} · 👑 {pub.kings}/4
      </p>
      <div className="card-area" style={{ flexDirection: 'column', gap: 10, textAlign: 'center' }}>
        {props.online && turn && !over ? <TurnBanner mine={turn.id === props.me} name={turn.name} /> : turn && !over && <div className="chip-btn">{t.game.yourTurn(turn.name)}</div>}
        <div className={`ring${pub.event === 'ring' ? ' ring-broken' : ''}${mine && !over ? ' can-draw' : ''}`} key={pub.round}>
          {SLOTS.map((s, i) => (
            <button
              key={i}
              className={`ring-card deal-in${pub.ring[i] === '0' ? ' gone' : ''}`}
              style={{ left: `${s.left}%`, top: `${s.top}%`, ['--rot' as string]: `${s.rot}deg`, ['--i' as string]: i * 0.35 }}
              disabled={!mine || over || pub.ring[i] === '0'}
              onClick={() => props.act({ a: 'draw', slot: i })}
              aria-label={t.game.draw}
            />
          ))}
          <div className="ring-center">
            <div className="cup" aria-hidden="true">
              🍺
              <span className="cup-level" style={{ height: `${pub.kings * 25}%` }} />
            </div>
            {pub.pile.map((p, i) => {
              const s = SLOTS[p.s];
              const latest = i === pub.pile.length - 1;
              return (
                <div
                  key={`${pub.round}-${p.s}`}
                  className={`pile-card${latest ? ' fly-in' : ''}${isRed(p.c) ? ' red' : ''}`}
                  style={{
                    transform: `translate(-50%, -50%) translate(${p.x}px, ${p.y}px) rotate(${p.r}deg)`,
                    ['--fx' as string]: `${((s.left - 50) / 56) * 100}%`,
                    ['--fy' as string]: `${((s.top - 50) / 56) * 100}%`,
                    ['--fr' as string]: `${s.rot}deg`,
                    zIndex: i + 1,
                  }}
                  aria-label={`${p.c.rank}${p.c.suit}`}
                >
                  <span className="pc-corner">
                    {p.c.rank}
                    <br />
                    {p.c.suit}
                  </span>
                  <span className="pc-suit">{p.c.suit}</span>
                </div>
              );
            })}
          </div>
        </div>
        <div style={{ minHeight: 68 }} aria-live="polite">
          {pub.event === 'ring' && breaker ? (
            meBroke ? <div className="result-big bad">{t.kings.broken(breaker.name)}</div> : <div className="small-note">{t.kings.broken(breaker.name)}</div>
          ) : rule && top ? (
            <div key={pub.count} className="drink-row">
              <div className="card-text" style={{ fontSize: 22 }}>
                {top.c.rank}
                {top.c.suit} · {rule.title}
                {drawer ? ` · ${drawer.name}` : ''}
              </div>
              <div style={{ color: 'var(--text-2)', fontSize: 15 }}>{pub.event === 'king4' ? t.game.kingsCup : rule.text}</div>
            </div>
          ) : (
            <div className="small-note">{mine ? t.kings.tapRing : turn ? t.fx.waitingFor(turn.name) : ''}</div>
          )}
        </div>
      </div>
      {pickBreaker && !props.online && (
        <PickPlayer
          title={`⭕ ${t.kings.whoBroke}`}
          onPick={(p) => {
            props.act({ a: 'broke', id: p.id });
            setPickBreaker(false);
          }}
        />
      )}
      <div className="game-bottom" style={{ marginTop: 8 }}>
        <button
          className="btn btn-danger"
          style={{ flex: '0 0 auto', width: 'auto' }}
          disabled={over}
          onClick={() => (props.online ? props.act({ a: 'broke' }) : setPickBreaker(!pickBreaker))}
        >
          ⭕ {props.online ? t.kings.iBroke : t.kings.broke}
        </button>
        {over ? (
          <button className="btn btn-primary" onClick={() => props.act({ a: 'newDeck' })} disabled={!mine && !(props.online && props.isHost)}>
            🔄 {t.game.playAgain}
          </button>
        ) : (
          <button className="btn btn-primary" onClick={drawRandom} disabled={!mine}>
            🃏 {mine ? t.kings.drawAny : t.fx.waitingFor(turn?.name ?? '')}
          </button>
        )}
      </div>
    </>
  );
}

export function TableView(props: TableProps) {
  switch (props.pub.kind) {
    case 'dice':
      return <DiceView {...props} />;
    case 'bus':
      return <BusView {...props} />;
    case 'horse':
      return <HorseView {...props} />;
    case 'hl':
      return <HlView {...props} />;
    case 'kings':
      return <KingsView {...props} />;
  }
}

/* ---------------- one-phone wrapper ---------------- */

const ALERT_DELAY: Record<MiniKind, number> = { dice: 1000, bus: 700, horse: 900, hl: 600, kings: 700 };

export function LocalTable({ kind }: { kind: MiniKind }) {
  const { t, players: real, session, setSession } = useApp();
  const players = useMemo(() => (real.length ? real : [{ id: 'you', name: t.common.you, color: 0 }]), [real, t.common.you]);
  const [st, setSt] = useState<MiniState>(() => initMini(kind, players));
  const ref = useRef(st);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const [alert, setAlert] = useState<DrinkItem[] | null>(null);
  const alertTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(alertTimer.current), []);

  const act = useCallback(
    (a: MiniAction) => {
      const res = applyMini(ref.current, a, HOST, players, { host: true });
      if (!res) return;
      ref.current = res.st;
      setSt(res.st);
      if (res.drinks.length) {
        let s = sessionRef.current;
        for (const d of res.drinks) if (s && real.some((p) => p.id === d.id)) s = addScore(s, d.id, d.chug ? 5 : d.n);
        if (s) setSession(s);
        const items = drinkItems(res.drinks, players);
        clearTimeout(alertTimer.current);
        alertTimer.current = setTimeout(() => setAlert(items), ALERT_DELAY[kind]);
      }
    },
    [players, real, setSession, kind],
  );

  // the horse race runs itself
  const racing = st.pub.kind === 'horse' && st.pub.phase === 'race';
  useEffect(() => {
    if (!racing) return;
    const id = setInterval(() => act({ a: 'tick' }), 600);
    return () => clearInterval(id);
  }, [racing, act]);

  return (
    <GameShell>
      <TableView pub={st.pub} players={players} me={null} isHost online={false} act={act} />
      {alert && <DrinkOverlay items={alert} onDone={() => setAlert(null)} />}
    </GameShell>
  );
}
