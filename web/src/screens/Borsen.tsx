import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../app-context';
import { STOCKS, STOCK_IDS, portfolioValue, type BorsenPub, type PrivateView, type StockId } from '../game/borsen';
import type { RoomSession, RoomSnapshot } from '../online/room';
import { Avatar, Confetti } from '../ui/kit';
import { sfx } from '../feedback';

const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

function useNow(active: boolean) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

function Sparkline({ data, color }: { data: number[]; color: string }) {
  const w = 120;
  const h = 36;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const pts = data.map((v, i) => `${(i / Math.max(1, data.length - 1)) * w},${h - ((v - min) / span) * (h - 4) - 2}`).join(' ');
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/** The shared market screen (TV / laptop) — also shown on the host's phone. */
export function MarketScreen({ pub, room, snap }: { pub: BorsenPub; room: RoomSession; snap: RoomSnapshot }) {
  const { t, settings } = useApp();
  const st = snap.state!;
  const now = useNow(pub.phase === 'trade');
  const name = (id: string) => st.players.find((p) => p.id === id)?.name ?? '';
  const ranked = [...pub.ids].sort((a, b) => (pub.totals[b] ?? 0) - (pub.totals[a] ?? 0));
  const voters = Object.keys(pub.votes).length;

  useEffect(() => {
    if (pub.phase === 'reveal') sfx.boom();
    if (pub.phase === 'final') sfx.success();
  }, [pub.phase, pub.round]);

  return (
    <div className="market">
      {pub.phase === 'final' && <Confetti />}
      <div className="market-head">
        <div>
          <div className="market-title">📈 Børsen</div>
          <div className="market-sub">
            {t.borsen.round(pub.round, pub.config.rounds)} · {t.borsen.phases[pub.phase]}
          </div>
        </div>
        {pub.phase === 'trade' && pub.endsAt && (
          <div className={`market-timer${pub.endsAt - now < 15000 ? ' hurry' : ''}`}>
            <span>{t.borsen.timeLeft}</span>
            <b>{mmss(pub.endsAt - now)}</b>
          </div>
        )}
      </div>

      <div className="stock-board">
        {STOCKS.map((s, i) => {
          const ch = pub.changes?.[s.id];
          return (
            <div key={s.id} className={`stock-row${ch !== undefined ? (ch >= 0 ? ' up' : ' down') : ''}`} style={{ ['--i' as string]: i }}>
              <span className="stock-emoji" aria-hidden="true">{s.emoji}</span>
              <span className="stock-name">
                <b>{t.borsen.names[s.id]}</b>
                <small>{s.id}</small>
              </span>
              <Sparkline data={pub.history[s.id]} color={s.color} />
              <span key={`${pub.round}-${pub.phase}`} className="stock-price">{pub.prices[s.id]}</span>
              {ch !== undefined && (
                <span className="stock-change" style={{ animationDelay: `${i * 0.25}s` }}>
                  {ch >= 0 ? '▲' : '▼'} {Math.abs(ch)}%
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="market-panel">
        {pub.phase === 'trade' && <div className="market-note">🗣️ {t.borsen.readyCount(pub.ready.length, pub.ids.length)}</div>}
        {pub.phase === 'reveal' && (
          <div className="market-note">
            🕵️ {t.borsen.voteHint} · {t.borsen.votes(voters, pub.ids.length)}
          </div>
        )}
        {pub.phase === 'vote' && pub.insider && (
          <div className={`market-insider ${pub.caught ? 'caught' : 'escaped'}`}>
            <div>🕵️ {t.borsen.insiderWas(name(pub.insider))}</div>
            <small>{pub.caught ? t.borsen.caught : t.borsen.escaped}</small>
          </div>
        )}
        {pub.phase === 'final' && ranked[0] && (
          <div className="market-insider caught">
            <div>🏆 {t.borsen.winner(name(ranked[0]))}</div>
            <small>{t.borsen.winnerGives(name(ranked[0]), t.penalty(settings.drink, pub.config.winner))}</small>
          </div>
        )}

        <div className="leader">
          {ranked.map((id, i) => {
            const p = st.players.find((x) => x.id === id);
            const d = pub.deltas[id];
            return (
              <div key={id} className="leader-row">
                <span className="rank">{['🥇', '🥈', '🥉'][i] ?? i + 1}</span>
                {p && <Avatar name={p.name} color={p.color} />}
                <span className="leader-name">{name(id)}</span>
                <span className="leader-total">{pub.totals[id] ?? 0}</span>
                {d !== undefined && pub.phase !== 'trade' && <span className={`leader-delta ${d >= 0 ? 'up' : 'down'}`}>{d >= 0 ? `+${d}` : d}</span>}
              </div>
            );
          })}
        </div>
      </div>

      {snap.isHost && (
        <div className="market-controls">
          {pub.phase === 'trade' && <button className="btn btn-secondary" onClick={() => room.borsenHost({ a: 'reveal' })}>⏩ {t.borsen.endTrading}</button>}
          {pub.phase === 'reveal' && <button className="btn btn-primary" onClick={() => room.borsenHost({ a: 'closeVote' })}>🕵️ {t.borsen.revealInsider}</button>}
          {pub.phase === 'vote' && (
            <button className="btn btn-primary" onClick={() => room.borsenHost({ a: 'next' })}>
              {pub.round >= pub.config.rounds ? `🏆 ${t.borsen.seeResult}` : `➡️ ${t.borsen.nextRound}`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** A player's own phone: secret tips, portfolio and trading. */
export function TraderView({ pub, view, room, snap }: { pub: BorsenPub; view: PrivateView | null; room: RoomSession; snap: RoomSnapshot }) {
  const { t, settings } = useApp();
  const st = snap.state!;
  const me = snap.myId;
  const now = useNow(pub.phase === 'trade');
  const fresh = view && view.round === pub.round ? view : null;
  const value = fresh ? portfolioValue(fresh.portfolio, pub.prices) : null;
  const myVote = pub.votes[me];
  const ready = pub.ready.includes(me);
  const delta = pub.deltas[me];
  const trade = (stock: StockId, qty: number) => {
    sfx.tap();
    room.borsen({ a: 'trade', stock, qty });
  };
  const name = (id: string) => st.players.find((p) => p.id === id)?.name ?? '';
  const ranked = useMemo(() => [...pub.ids].sort((a, b) => (pub.totals[b] ?? 0) - (pub.totals[a] ?? 0)), [pub.ids, pub.totals]);

  return (
    <div className="trader">
      <div className="trader-head">
        <b>{t.borsen.round(pub.round, pub.config.rounds)}</b>
        {pub.phase === 'trade' && pub.endsAt && <span className="market-timer small"><b>{mmss(pub.endsAt - now)}</b></span>}
      </div>

      {pub.phase === 'trade' && (
        <>
          {!fresh ? (
            <div className="banner">{t.borsen.waitingTips}</div>
          ) : (
            <div className={`tips${fresh.insider ? ' insider' : ''}`}>
              {fresh.insider && <div className="insider-banner">🕵️ {t.borsen.youInsider}</div>}
              <div className="tips-title">🤫 {t.borsen.tips}</div>
              {fresh.tips.map((tip, i) => (
                <div key={i} className={`tip ${tip.dir}`}>
                  <span className="tip-tag">{fresh.insider ? t.borsen.insiderTip : t.borsen.rumour}</span>
                  {STOCKS.find((s) => s.id === tip.stock)?.emoji} {tip.dir === 'up' ? t.borsen.tipUp(t.borsen.names[tip.stock]) : t.borsen.tipDown(t.borsen.names[tip.stock])}
                </div>
              ))}
              {!fresh.insider && <div className="footnote">{t.borsen.rumourHint}</div>}
            </div>
          )}

          {fresh && (
            <>
              <div className="portfolio-sum">
                <div>
                  <small>{t.borsen.cash}</small>
                  <b>{fresh.portfolio.cash}</b>
                </div>
                <div>
                  <small>{t.borsen.value}</small>
                  <b>{value}</b>
                </div>
              </div>
              <div className="trade-list">
                {STOCK_IDS.map((sid) => {
                  const s = STOCKS.find((x) => x.id === sid)!;
                  const own = fresh.portfolio.shares[sid] ?? 0;
                  const price = pub.prices[sid];
                  return (
                    <div key={sid} className="trade-row">
                      <span className="stock-emoji">{s.emoji}</span>
                      <span className="stock-name">
                        <b>{t.borsen.names[sid]}</b>
                        <small>
                          {price} · {t.borsen.own(own)}
                        </small>
                      </span>
                      <div className="trade-btns">
                        <button className="tbtn sell" disabled={ready || own < 1} onClick={() => trade(sid, -Math.min(5, own))}>−5</button>
                        <button className="tbtn sell" disabled={ready || own < 1} onClick={() => trade(sid, -1)}>−1</button>
                        <button className="tbtn buy" disabled={ready || fresh.portfolio.cash < price} onClick={() => trade(sid, 1)}>+1</button>
                        <button className="tbtn buy" disabled={ready || fresh.portfolio.cash < price * 5} onClick={() => trade(sid, 5)}>+5</button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <button className="btn btn-primary" disabled={ready} onClick={() => room.borsen({ a: 'ready' })}>
                {ready ? t.borsen.doneWaiting : `✅ ${t.borsen.done}`}
              </button>
            </>
          )}
        </>
      )}

      {(pub.phase === 'reveal' || pub.phase === 'vote') && (
        <>
          <div className={`my-result ${delta !== undefined && delta >= 0 ? 'up' : 'down'}`}>
            <small>{t.borsen.yourResult}</small>
            <b>{delta === undefined ? '—' : delta >= 0 ? `+${delta}` : delta}</b>
            <span>
              {t.borsen.value}: {pub.totals[me] ?? 0}
            </span>
          </div>
          {delta !== undefined && delta > 0 && <div className="banner">🍻 {t.borsen.giveOut(t.penalty(settings.drink, pub.config.profit))}</div>}

          {pub.phase === 'reveal' && (
            <div className="pick-panel">
              <div className="pick-title">🕵️ {t.borsen.voteInsider}</div>
              <div className="pick-grid" style={{ marginTop: 8 }}>
                {pub.ids
                  .filter((id) => id !== me)
                  .map((id) => {
                    const p = st.players.find((x) => x.id === id);
                    return (
                      <button key={id} className={`pick-btn${myVote === id ? ' chosen' : ''}`} onClick={() => room.borsen({ a: 'vote', target: id })}>
                        {p && <Avatar name={p.name} color={p.color} />}
                        <span>{name(id)}</span>
                        {myVote === id && <span className="n">✓</span>}
                      </button>
                    );
                  })}
              </div>
            </div>
          )}
          {pub.phase === 'vote' && pub.insider && (
            <div className={`market-insider ${pub.caught ? 'caught' : 'escaped'}`}>
              <div>🕵️ {t.borsen.insiderWas(pub.insider === me ? t.common.you : name(pub.insider))}</div>
              <small>{pub.caught ? t.borsen.caught : t.borsen.escaped}</small>
            </div>
          )}
          <button className="btn btn-danger btn-small" style={{ alignSelf: 'center' }} disabled={pub.fooled.includes(me)} onClick={() => room.borsen({ a: 'fooled' })}>
            😵 {pub.fooled.includes(me) ? t.borsen.fooledDone : t.borsen.fooled}
          </button>
        </>
      )}

      {pub.phase === 'final' && (
        <div className="stack" style={{ gap: 8 }}>
          {ranked[0] === me && <Confetti />}
          <div className="my-result up">
            <small>#{ranked.indexOf(me) + 1}</small>
            <b>{pub.totals[me] ?? 0}</b>
            <span>{t.borsen.winner(ranked[0] === me ? t.common.you : name(ranked[0]))}</span>
          </div>
        </div>
      )}
    </div>
  );
}

/** Online game body for Børsen: market for the host, trading for the players. */
export function BorsenGame({ room, snap }: { room: RoomSession; snap: RoomSnapshot }) {
  const st = snap.state!;
  const pub = st.borsen!;
  const playing = pub.ids.includes(snap.myId);
  return (
    <div className="borsen">
      {snap.isHost && <MarketScreen pub={pub} room={room} snap={snap} />}
      {playing && <TraderView pub={pub} view={snap.borsenView} room={room} snap={snap} />}
      {!snap.isHost && !playing && <MarketScreen pub={pub} room={room} snap={snap} />}
    </div>
  );
}
