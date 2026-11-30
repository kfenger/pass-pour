import { useEffect, useRef, useState } from 'react';
import { useApp } from '../app-context';
import { addScore, fullDeck, isRed, type PlayingCard } from '../game/engine';
import { cryptoRng, randInt } from '../game/random';
import type { Session } from '../game/types';
import { Avatar, Confetti } from '../ui/kit';
import { sfx } from '../feedback';
import { GameShell } from './SpecialGames';

const addMany = (s: Session, ids: string[], n: number) => ids.reduce((acc, id) => addScore(acc, id, n), s);

/** Deals from a shuffled deck, reshuffling a fresh one when it runs out. */
function useDealer() {
  const deck = useRef<PlayingCard[]>(fullDeck());
  return () => {
    if (deck.current.length === 0) deck.current = fullDeck();
    return deck.current.pop()!;
  };
}

/* ------------------------------ Bussruten (Ride the Bus) ------------------------------ */

const ROWS = 5;
const isFace = (c: PlayingCard) => c.rank === 'J' || c.rank === 'Q' || c.rank === 'K' || c.rank === 'A';
type Slot = { card: PlayingCard; up: boolean };

export function BusGame() {
  const { t, settings, players, session, setSession } = useApp();
  const deal = useDealer();
  const fresh = () => Array.from({ length: ROWS }, (_, r) => Array.from({ length: ROWS - r }, () => ({ card: deal(), up: false })));
  const [rows, setRows] = useState<Slot[][]>(fresh);
  const [row, setRow] = useState(0);
  const [rider, setRider] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const [bad, setBad] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const who = players.length ? players[rider % players.length] : null;
  const done = row >= ROWS;

  const flip = (r: number, i: number) => {
    if (locked || done || r !== row || rows[r][i].up) return;
    const next = rows.map((rw) => rw.map((s) => ({ ...s })));
    next[r][i].up = true;
    setRows(next);
    const c = next[r][i].card;
    if (isFace(c)) {
      const sips = r + 1;
      sfx.fail();
      setBad(`${r}-${i}`);
      setMsg(t.bus.face(t.penalty(settings.drink, sips)));
      if (session && who) setSession(addScore(session, who.id, sips));
      setLocked(true);
      timer.current = setTimeout(() => {
        // turned cards are replaced and the rider starts again from the bottom
        setRows((cur) => cur.map((rw) => rw.map((s) => (s.up ? { card: deal(), up: false } : s))));
        setRow(0);
        setBad(null);
        setLocked(false);
      }, 1600);
    } else {
      sfx.card();
      setMsg(r + 1 >= ROWS ? t.bus.off(who?.name ?? t.common.you) : t.bus.safe);
      if (r + 1 >= ROWS) sfx.success();
      setRow(r + 1);
    }
  };

  const nextRider = () => {
    setRider(rider + 1);
    setRows(fresh());
    setRow(0);
    setMsg(null);
  };

  return (
    <GameShell>
      {done && <Confetti />}
      <div className="card-area" style={{ flexDirection: 'column', gap: 14 }}>
        {who && <div className="chip-btn">🚌 {t.bus.rider(who.name)}</div>}
        <div className="pyramid">
          {rows.map((rw, r) => (
            <div key={r} className={`pyr-row${r === row && !locked ? ' active' : ''}`}>
              <span className="row-label">{r + 1}🍺</span>
              {rw.map((s, i) => (
                <button
                  key={i}
                  className={`mini-card${s.up ? ' up' : ''}${s.up && isRed(s.card) ? ' red' : ''}${bad === `${r}-${i}` ? ' bad' : ''}${r > row && !s.up ? ' dim' : ''}`}
                  onClick={() => flip(r, i)}
                  disabled={r !== row || s.up || locked}
                  aria-label={s.up ? `${s.card.rank}${s.card.suit}` : `${t.bus.row(r + 1)}`}
                >
                  {s.up ? (
                    <span>
                      {s.card.rank}
                      <br />
                      {s.card.suit}
                    </span>
                  ) : (
                    '🍻'
                  )}
                </button>
              ))}
            </div>
          ))}
        </div>
        <p className="event-line" aria-live="polite">
          {msg ?? (done ? '' : `${t.bus.tap} · ${t.bus.row(row + 1)}`)}
        </p>
      </div>
      <div className="game-bottom">
        <button className="btn btn-primary" onClick={nextRider} disabled={locked}>
          {done ? `🚌 ${t.bus.next}` : `🔄 ${t.bus.next}`}
        </button>
      </div>
    </GameShell>
  );
}

/* ------------------------------ Hesteløpet (Horse Race) ------------------------------ */

const SUITS = ['♠', '♥', '♦', '♣'] as const;
const FINISH = 7;

export function HorseGame() {
  const { t, players, session, setSession, settings } = useApp();
  const deal = useDealer();
  const [bets, setBets] = useState<Record<string, number>>(() => Object.fromEntries(players.map((p, i) => [p.id, i % 4])));
  const [pos, setPos] = useState([0, 0, 0, 0]);
  const [phase, setPhase] = useState<'bets' | 'race' | 'done'>('bets');
  const [last, setLast] = useState<PlayingCard | null>(null);
  const [winner, setWinner] = useState<number | null>(null);
  const [result, setResult] = useState<string[]>([]);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);

  const start = () => {
    setPos([0, 0, 0, 0]);
    setWinner(null);
    setResult([]);
    setPhase('race');
    sfx.success();
    const p = [0, 0, 0, 0];
    timer.current = setInterval(() => {
      const c = deal();
      const s = SUITS.indexOf(c.suit);
      p[s] += 1;
      setLast(c);
      setPos([...p]);
      sfx.tick();
      if (p[s] >= FINISH) {
        clearInterval(timer.current);
        finish(s, [...p]);
      }
    }, 650);
  };

  const finish = (w: number, p: number[]) => {
    setWinner(w);
    setPhase('done');
    sfx.boom();
    const lines: string[] = [];
    let s = session;
    const backers = players.filter((pl) => bets[pl.id] === w);
    for (const pl of players) {
      const mine = bets[pl.id];
      if (mine === w) continue;
      const sips = Math.min(5, Math.max(1, FINISH - p[mine]));
      lines.push(`${pl.name} ${SUITS[mine]}: ${t.penalty(settings.drink, sips)}`);
      if (s) s = addScore(s, pl.id, sips);
    }
    if (backers.length) lines.unshift(t.horse.giveOut(backers.map((b) => b.name).join(', ')));
    else if (s) {
      lines.unshift(t.horse.nobody);
      s = addMany(s, players.map((pl) => pl.id), 1);
    }
    if (s) setSession(s);
    setResult(lines);
  };

  return (
    <GameShell>
      {phase === 'done' && <Confetti />}
      <div className="card-area" style={{ flexDirection: 'column', gap: 12, justifyContent: 'flex-start', overflowY: 'auto' }}>
        <div className="track" aria-live="polite">
          {SUITS.map((suit, i) => (
            <div key={suit} className={`lane${winner === i ? ' win' : ''}`}>
              <i className="finish" />
              <span className="horse" style={{ left: `calc(${pos[i] / FINISH} * (100% - 76px) + 6px)` }}>
                <span className="runner" aria-hidden="true">🐎</span><span className={`suit${i === 1 || i === 2 ? ' red' : ''}`}>{suit}</span>
              </span>
            </div>
          ))}
        </div>
        {phase === 'race' && <div className="chip-btn">🃏 {last ? `${last.rank}${last.suit}` : t.horse.racing}</div>}
        {phase === 'done' && winner !== null && (
          <div className="stack" style={{ gap: 4, textAlign: 'center', width: '100%' }}>
            <div className="card-text" style={{ fontSize: 26 }}>{t.horse.winner(SUITS[winner])}</div>
            {result.map((l, i) => (
              <div key={i} style={{ color: i === 0 ? 'var(--text)' : 'var(--text-2)', fontWeight: i === 0 ? 700 : 500 }}>
                {l}
              </div>
            ))}
          </div>
        )}
        {phase === 'bets' && (
          <div className="pick-panel" style={{ width: '100%' }}>
            <div className="pick-title">🐎 {t.horse.bets}</div>
            <div className="pick-hint">{t.horse.betsHint}</div>
            <div className="pick-grid">
              {players.map((p) => (
                <button key={p.id} className="pick-btn" onClick={() => setBets({ ...bets, [p.id]: ((bets[p.id] ?? 0) + 1) % 4 })}>
                  <Avatar name={p.name} color={p.color} />
                  <span>{p.name}</span>
                  <span className="n" style={{ fontSize: 22, color: bets[p.id] === 1 || bets[p.id] === 2 ? '#e0245e' : 'var(--text)' }}>
                    {SUITS[bets[p.id] ?? 0]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="game-bottom">
        <button className="btn btn-primary" onClick={start} disabled={phase === 'race'}>
          {phase === 'done' ? `🔄 ${t.horse.again}` : `🏁 ${t.horse.start}`}
        </button>
      </div>
      {phase === 'done' && (
        <button className="btn btn-secondary" style={{ marginTop: 8 }} onClick={() => setPhase('bets')}>
          🐎 {t.horse.bets}
        </button>
      )}
    </GameShell>
  );
}

/* ------------------------------ Terningen (Three Man) ------------------------------ */

const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

function Die({ value, rollKey }: { value: number; rollKey: number }) {
  return (
    <div key={rollKey} className={`die rolling${value === 3 ? ' three' : ''}`} role="img" aria-label={String(value)}>
      {Array.from({ length: 9 }, (_, i) => (PIPS[value].includes(i) ? <i key={i} /> : <span key={i} />))}
    </div>
  );
}

export function DiceGame() {
  const { t, players, session, setSession } = useApp();
  const [dice, setDice] = useState<[number, number]>([1, 1]);
  const [rollKey, setRollKey] = useState(0);
  const [roller, setRoller] = useState(0);
  const [threeMan, setThreeMan] = useState<string | null>(null);
  const [events, setEvents] = useState<string[]>([]);
  const [pass, setPass] = useState(false);
  const n = players.length;

  const roll = () => {
    if (!session || n === 0) return;
    let r = roller;
    if (pass) {
      r = (roller + 1) % n;
      setRoller(r);
      setPass(false);
    }
    const d1 = 1 + randInt(cryptoRng, 6);
    const d2 = 1 + randInt(cryptoRng, 6);
    setDice([d1, d2]);
    setRollKey((k) => k + 1);
    const me = players[r];
    const left = players[(r + 1) % n];
    const right = players[(r - 1 + n) % n];
    const sum = d1 + d2;
    const out: string[] = [];
    let s = session;
    let tm = threeMan;
    const threes = (d1 === 3 ? 1 : 0) + (d2 === 3 ? 1 : 0);
    if (threes > 0) {
      const holder = players.find((p) => p.id === tm);
      if (!holder) {
        tm = me.id;
        setThreeMan(me.id);
        out.push(t.dice.newThree(me.name));
      } else {
        s = addScore(s, holder.id, threes);
        out.push(t.dice.three(holder.name, threes));
      }
    }
    if (sum === 7) {
      s = addScore(s, left.id, 1);
      out.push(t.dice.seven(left.name));
    }
    if (sum === 11) {
      s = addScore(s, right.id, 1);
      out.push(t.dice.eleven(right.name));
    }
    if (sum === 9) {
      s = addMany(s, players.map((p) => p.id), 1);
      out.push(t.dice.nine);
    }
    if (d1 === d2) out.push(t.dice.double(d1));
    if (out.length === 0) {
      out.push(t.dice.nothing(players[(r + 1) % n].name));
      setPass(true);
      sfx.tap();
    } else {
      out.push(t.dice.again);
      sfx.success();
    }
    setSession(s);
    setEvents(out);
  };

  const me = n ? players[(pass ? roller + 1 : roller) % n] : null;
  const tmName = players.find((p) => p.id === threeMan)?.name;

  return (
    <GameShell>
      <div className="card-area" style={{ flexDirection: 'column', gap: 18, textAlign: 'center' }}>
        <div className="badge-line">
          {me && <span className="chip-btn">🎲 {t.game.yourTurn(me.name)}</span>}
          <span className="chip-btn">3️⃣ {tmName ? `${t.dice.threeMan}: ${tmName}` : t.dice.none}</span>
        </div>
        <div className="dice-row">
          <Die value={dice[0]} rollKey={rollKey * 2} />
          <Die value={dice[1]} rollKey={rollKey * 2 + 1} />
        </div>
        <div className="stack" style={{ gap: 6, minHeight: 90 }} aria-live="polite">
          {events.map((e, i) => (
            <div key={`${rollKey}-${i}`} style={{ fontWeight: i === events.length - 1 ? 600 : 750, fontSize: 18, color: i === events.length - 1 ? 'var(--text-2)' : 'var(--text)' }}>
              {e}
            </div>
          ))}
        </div>
      </div>
      <div className="game-bottom">
        <button className="btn btn-primary" onClick={roll}>
          🎲 {t.dice.roll}
        </button>
      </div>
    </GameShell>
  );
}
