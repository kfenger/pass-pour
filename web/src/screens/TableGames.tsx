import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../app-context';
import { addScore, isRed, type PlayingCard } from '../game/engine';
import {
  HORSE_FINISH, HOST, SUIT_LIST, applyMini, initMini, turnPlayer,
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

function useCanAct(props: TableProps) {
  return (p: Player | null) => !props.online || props.isHost || (!!p && p.id === props.me);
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
  const flipped = pub.up.flat().filter(Boolean).length;

  useEffect(() => {
    if (pub.status === 'bust') sfx.fail();
    else if (pub.status === 'off') sfx.success();
    else if (flipped) sfx.card();
  }, [pub.status, flipped]);

  return (
    <>
      {pub.status === 'off' && (
        <>
          <Confetti />
          <div className="drive-off" aria-hidden="true">🚌💨</div>
        </>
      )}
      <div className="card-area" style={{ flexDirection: 'column', gap: 12 }}>
        {props.online && rider ? <TurnBanner mine={rider.id === props.me} name={rider.name} /> : rider && <div className="chip-btn">🚌 {t.bus.rider(rider.name)}</div>}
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
          {pub.status === 'bust' && <span className="result-big bad">{t.bus.face(t.penalty(settings.drink, (pub.bust?.[0] ?? 0) + 1))}</span>}
          {pub.status === 'off' && <span className="result-big good">{t.bus.off(rider?.name ?? t.common.you)}</span>}
          {pub.status === 'play' && (pub.row > 0 ? `${t.bus.safe} · ${t.bus.row(pub.row + 1)}` : `${t.bus.tap} · ${t.bus.row(1)}`)}
        </p>
      </div>
      <div className="game-bottom">
        {pub.status === 'bust' ? (
          <button className="btn btn-primary" onClick={() => props.act({ a: 'retry' })} disabled={!mine}>
            🔁 {t.bus.retry}
          </button>
        ) : (
          <button className={`btn ${pub.status === 'off' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => props.act({ a: 'nextRider' })} disabled={!mine}>
            🚌 {t.bus.next}
          </button>
        )}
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

export function HlView(props: TableProps) {
  const { t, settings } = useApp();
  const pub = props.pub as Extract<MiniPub, { kind: 'hl' }>;
  const canAct = useCanAct(props);
  const turn = turnPlayer(pub, props.players);
  const mine = canAct(turn);
  const nextP = props.players.length > 1 && turn ? props.players[(props.players.indexOf(turn) + 1) % props.players.length] : null;
  const result = useDelayed(pub.result, pub.flips, 380);

  useEffect(() => {
    if (!pub.flips) return;
    sfx.card();
    const id = setTimeout(() => (pub.result === 'correct' ? sfx.success() : sfx.fail()), 380);
    return () => clearTimeout(id);
  }, [pub.flips]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="card-area" style={{ flexDirection: 'column', gap: 14, textAlign: 'center' }}>
        {props.online && turn ? <TurnBanner mine={turn.id === props.me} name={turn.name} /> : turn && <div className="chip-btn">{t.game.yourTurn(turn.name)}</div>}
        <div className="row" style={{ justifyContent: 'center', gap: 14 }}>
          {pub.prev && (
            <div style={{ transform: 'scale(0.55)', margin: '0 -40px', opacity: 0.6 }}>
              <BigCard card={pub.prev} animKey={`p${pub.flips}`} />
            </div>
          )}
          <BigCard card={pub.card} animKey={pub.flips} className={result === 'wrong' ? 'shake glow-bad' : result === 'correct' ? 'glow-good' : ''} />
        </div>
        <div style={{ fontWeight: 700 }}>{t.game.streak(pub.streak)}</div>
        <div style={{ minHeight: 34 }} aria-live="polite">
          {result === 'correct' && <span className="result-big good">✓ {t.game.correct}</span>}
          {result === 'wrong' && <span className="result-big bad">{t.game.wrong(t.penalty(settings.drink, pub.pen))}</span>}
          {result === 'same' && <span className="result-big bad">{t.game.same}</span>}
        </div>
      </div>
      <div className="stack" style={{ gap: 10 }}>
        <div className="game-bottom">
          <button className="btn btn-secondary" onClick={() => props.act({ a: 'guess', dir: 'down' })} disabled={!mine}>
            ⬇️ {t.game.lower}
          </button>
          <button className="btn btn-primary" onClick={() => props.act({ a: 'guess', dir: 'up' })} disabled={!mine}>
            ⬆️ {t.game.higher}
          </button>
        </div>
        {nextP && mine && (
          <button className="btn btn-tinted" onClick={() => props.act({ a: 'pass' })}>
            {t.game.passOn(nextP.name)} →
          </button>
        )}
      </div>
    </>
  );
}

/* ---------------- Ring of Fire ---------------- */

export function KingsView(props: TableProps) {
  const { t, settings } = useApp();
  const pub = props.pub as Extract<MiniPub, { kind: 'kings' }>;
  const canAct = useCanAct(props);
  const [pickBreaker, setPickBreaker] = useState(false);
  const turn = turnPlayer(pub, props.players);
  const drawer = pub.count > 0 && props.players.length ? props.players[(pub.turn - 1 + props.players.length) % props.players.length] : null;
  const rules = PACKS[settings.lang].kings;
  const rule = pub.drawn ? rules[pub.drawn.rank] : null;
  const over = pub.left === 0 || pub.kings >= 4;
  const breaker = props.players.find((p) => p.id === pub.breaker);

  useEffect(() => {
    if (!pub.count) return;
    if (pub.event === 'king4') sfx.boom();
    else if (pub.drawn?.rank === 'K') sfx.success();
    else sfx.card();
  }, [pub.count]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (pub.event === 'ring') sfx.boom();
  }, [pub.event, pub.breaker]);

  const slots = useMemo(() => Array.from({ length: 52 }, (_, i) => {
    const a = (i / 52) * Math.PI * 2 - Math.PI / 2;
    return { left: 50 + 45 * Math.cos(a), top: 50 + 45 * Math.sin(a), rot: (i / 52) * 360 + 90 };
  }), []);

  return (
    <>
      {pub.event === 'king4' && <Confetti />}
      <p className="footnote" style={{ textAlign: 'center', margin: '0 0 4px' }}>
        {t.game.kingsLeft(pub.left)} · 👑 {pub.kings}/4
      </p>
      <div className="card-area" style={{ flexDirection: 'column', gap: 10, textAlign: 'center' }}>
        {props.online && turn && !over ? <TurnBanner mine={turn.id === props.me} name={turn.name} /> : turn && !over && <div className="chip-btn">{t.game.yourTurn(turn.name)}</div>}
        <div className={`ring${pub.event === 'ring' ? ' ring-broken' : ''}`} key={pub.round}>
          {slots.map((s, i) => (
            <span
              key={i}
              className={`ring-card deal-in${i >= pub.left ? ' gone' : ''}`}
              style={{ left: `${s.left}%`, top: `${s.top}%`, transform: `translate(-50%, -50%) rotate(${s.rot}deg)`, ['--i' as string]: i * 0.4 }}
            />
          ))}
          <div className="ring-center">
            {pub.drawn ? (
              <BigCard card={pub.drawn} animKey={pub.count} />
            ) : (
              <div>
                <div className="cup">🍺</div>
                <div className="cup-fill">{t.kings.cup}</div>
              </div>
            )}
          </div>
        </div>
        <div style={{ minHeight: 70 }} aria-live="polite">
          {pub.event === 'ring' && breaker ? (
            <div className="result-big bad">{t.kings.broken(breaker.name)}</div>
          ) : rule ? (
            <div key={pub.count} className="drink-row">
              <div className="card-text" style={{ fontSize: 24 }}>{rule.title}{drawer ? ` · ${drawer.name}` : ''}</div>
              <div style={{ color: 'var(--text-2)', fontSize: 16 }}>{pub.event === 'king4' ? t.game.kingsCup : rule.text}</div>
            </div>
          ) : null}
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
          <button className="btn btn-primary" onClick={() => props.act({ a: 'newDeck' })} disabled={props.online && !props.isHost}>
            🔄 {t.game.playAgain}
          </button>
        ) : (
          <button className="btn btn-primary" onClick={() => props.act({ a: 'draw' })} disabled={!canAct(turn)}>
            🃏 {t.game.draw}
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
      const res = applyMini(ref.current, a, HOST, players);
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
