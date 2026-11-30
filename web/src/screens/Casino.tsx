import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../app-context';
import { ANTE, BETS, casinoAct, initCasino, minBet, type CasinoAction, type CasinoGame, type CasinoState } from '../game/casino';
import { isRed } from '../game/engine';
import { Avatar, Confetti, useWakeLock } from '../ui/kit';
import { sfx } from '../feedback';
import { GameTop } from './CardGame';
import { BigCard } from './TableGames';

const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

function Die({ value, k }: { value: number; k: string }) {
  return (
    <div key={k} className="die tumble" role="img" aria-label={String(value)}>
      {Array.from({ length: 9 }, (_, i) => (PIPS[value].includes(i) ? <i key={i} /> : <span key={i} />))}
    </div>
  );
}

/** Casino games on one phone: Higher or Lower, Red or Black, Odd or Even, High Card. */
export function CasinoTable({ game }: { game: CasinoGame }) {
  const { t, players: real, session, setSession, confirm, replace } = useApp();
  const players = useMemo(() => (real.length ? real : [{ id: 'you', name: t.common.you, color: 0 }]), [real, t.common.you]);
  const [st, setSt] = useState<CasinoState>(() => initCasino(game, players));
  const [flash, setFlash] = useState(0);
  useWakeLock();

  // chips live on the scoreboard so the results screen can rank them
  useEffect(() => {
    if (session) setSession({ ...session, scores: { ...st.chips } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [st.chips]);

  const act = (a: CasinoAction) => {
    const next = casinoAct(st, a, players);
    if (!next) return;
    setSt(next);
    setFlash((f) => f + 1);
    if (a.a === 'bet') sfx.tap();
    if (next.phase === 'won' || (a.a === 'deal' && next.winners.length)) sfx.success();
    else if (next.phase === 'lost' && a.a !== 'next') sfx.fail();
    else sfx.card();
  };

  const me = players[st.turn % players.length];
  const myChips = st.chips[me.id] ?? 0;
  const name = (id: string) => players.find((p) => p.id === id)?.name ?? '';
  const nextName = (() => {
    for (let k = 1; k <= players.length; k++) {
      const p = players[(st.turn + k) % players.length];
      if ((st.chips[p.id] ?? 0) > 0) return p.name;
    }
    return me.name;
  })();

  const end = async () => {
    if (await confirm({ title: t.common.endGame, body: t.common.endConfirm, ok: t.common.endGame, destructive: true })) replace({ name: 'summary' });
  };

  return (
    <div className="game casino">
      <GameTop onEnd={end} />
      {(st.phase === 'won' && st.pending >= 500) || (game === 'highcard' && st.winners.length && st.pot >= 200) ? <Confetti key={flash} /> : null}

      <div className="chip-strip">
        {players.map((p, i) => (
          <div key={p.id} className={`chip-player${i === st.turn && game !== 'highcard' ? ' on' : ''}${(st.chips[p.id] ?? 0) <= 0 ? ' broke' : ''}`}>
            <Avatar name={p.name} color={p.color} />
            <span className="cp-name">{p.name}</span>
            <span key={st.chips[p.id]} className="cp-chips">🪙 {st.chips[p.id] ?? 0}</span>
          </div>
        ))}
      </div>

      <div className="felt">
        {st.event && st.phase !== 'bet' && (
          <div key={`e${st.round}`} className="casino-event">
            {t.casino.events[st.event]}
            {st.rule && <div className="casino-rule">{t.casino.rules[st.rule]}</div>}
          </div>
        )}

        {game === 'highcard' ? (
          <div className="hc-grid">
            {players.map((p, i) => {
              const c = st.hands[p.id];
              const win = st.winners.includes(p.id);
              return (
                <div key={p.id} className={`hc-seat${win ? ' win' : ''}`}>
                  <div className="hc-card">
                    {c ? (
                      <span key={`${st.round}-${p.id}`} className={`mini-card up flip-in${isRed(c) ? ' red' : ''}`} style={{ animationDelay: `${i * 0.12}s` }}>
                        <span>
                          {c.rank}
                          <br />
                          {c.suit}
                        </span>
                      </span>
                    ) : (
                      <span className="mini-card">🪙</span>
                    )}
                  </div>
                  <span className="cp-name">{win ? '👑 ' : ''}{p.name}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="casino-stage">
            {game === 'oddeven' ? (
              <div className="dice-row">
                <Die value={st.dice?.[0] ?? 1} k={`a${flash}`} />
                <Die value={st.dice?.[1] ?? 1} k={`b${flash}`} />
              </div>
            ) : game === 'updown' ? (
              <BigCard card={st.card} animKey={`${st.round}-${st.doubles}-${st.phase}`} />
            ) : (
              <BigCard card={st.phase === 'bet' || st.phase === 'guess' ? null : st.revealed} animKey={`${st.round}-${st.doubles}`} />
            )}
            {st.phase !== 'bet' && <div className="casino-bet">{t.casino.bet(st.bet)}</div>}
          </div>
        )}

        <div className="casino-msg" aria-live="polite">
          {game === 'highcard' && st.winners.length > 0 && <span className="result-big good">{t.casino.wins(st.winners.map(name).join(' & '), st.pot)}</span>}
          {game !== 'highcard' && st.phase === 'won' && <span className="result-big good">{t.casino.won(st.pending)}</span>}
          {game !== 'highcard' && st.phase === 'lost' && st.bet > 0 && <span className="result-big bad">{t.casino.lost(st.bet)}</span>}
          {game !== 'highcard' && st.phase === 'done' && <span className="result-big good">{t.casino.collected(me.name, st.collected)}</span>}
        </div>
      </div>

      {/* controls */}
      {game === 'highcard' ? (
        <div className="stack" style={{ gap: 6 }}>
          <button className="btn btn-primary btn-large" onClick={() => act({ a: 'deal' })} disabled={players.filter((p) => (st.chips[p.id] ?? 0) > 0).length < 2}>
            🃏 {t.casino.deal}
          </button>
          <p className="hint">{t.casino.dealHint(ANTE)}</p>
        </div>
      ) : st.phase === 'bet' ? (
        <div className="stack" style={{ gap: 8 }}>
          <div className="round-sub" style={{ textAlign: 'center' }}>
            {t.game.yourTurn(me.name)} · {t.casino.yourBet}
          </div>
          {myChips <= 0 ? (
            <button className="btn btn-secondary" onClick={() => act({ a: 'next' })}>{t.casino.broke}</button>
          ) : (
            <div className="bet-row">
              {BETS.filter((b) => b >= minBet(st)).map((b) => (
                <button key={b} className="casino-chip" disabled={b > myChips} onClick={() => act({ a: 'bet', amount: b })}>
                  {b}
                </button>
              ))}
              <button className="casino-chip all" onClick={() => act({ a: 'bet', amount: myChips })}>
                {t.casino.allIn}
              </button>
            </div>
          )}
        </div>
      ) : st.phase === 'guess' ? (
        <div className="stack" style={{ gap: 8 }}>
          <div className="round-sub" style={{ textAlign: 'center' }}>{game === 'updown' ? t.casino.beat : game === 'redblack' ? t.casino.pickColour : t.casino.pickParity}</div>
          <div className="game-bottom">
            {game === 'updown' && (
              <>
                <button className="btn btn-secondary" onClick={() => act({ a: 'guess', choice: 'down' })}>⬇️ {t.ud.down}</button>
                <button className="btn btn-primary" onClick={() => act({ a: 'guess', choice: 'up' })}>⬆️ {t.ud.up}</button>
              </>
            )}
            {game === 'redblack' && (
              <>
                <button className="btn casino-red" onClick={() => act({ a: 'guess', choice: 'red' })}>♥ {t.casino.red}</button>
                <button className="btn casino-black" onClick={() => act({ a: 'guess', choice: 'black' })}>♠ {t.casino.black}</button>
              </>
            )}
            {game === 'oddeven' && (
              <>
                <button className="btn btn-secondary" onClick={() => act({ a: 'guess', choice: 'odd' })}>{t.casino.odd}</button>
                <button className="btn btn-primary" onClick={() => act({ a: 'guess', choice: 'even' })}>{t.casino.even}</button>
              </>
            )}
          </div>
        </div>
      ) : st.phase === 'won' ? (
        <div className="stack" style={{ gap: 8 }}>
          <div className="game-bottom">
            <button className="btn btn-primary" onClick={() => act({ a: 'collect' })}>💰 {t.casino.collect(st.pending)}</button>
            <button className="btn btn-secondary" onClick={() => act({ a: 'double' })}>🎲 {t.casino.double}</button>
          </div>
          <p className="hint">{t.casino.doubleHint}</p>
        </div>
      ) : (
        <button className="btn btn-primary btn-large" onClick={() => act({ a: 'next' })}>
          {t.casino.next(nextName)} →
        </button>
      )}
    </div>
  );
}
