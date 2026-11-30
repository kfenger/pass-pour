import { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '../app-context';
import { addScore, advance, goBack, replaceCurrent, resolveTruthOrDare } from '../game/engine';
import { modeMeta } from '../game/modes';
import type { Session } from '../game/types';
import { CardView } from '../ui/CardView';
import { Avatar, Sheet, useWakeLock } from '../ui/kit';
import { ChevronLeft, Close, Trophy } from '../ui/icons';
import { sfx } from '../feedback';

/** Card-stream games: Party Mix, Drink If, Never, Most Likely, WYR, Truth or Dare, Hot Seat, House Rules. */
export function CardGame() {
  const { t, settings, session, setSession, drawCtx, players, confirm, replace } = useApp();
  const [dir, setDir] = useState<1 | -1>(1);
  const [board, setBoard] = useState(false);
  useWakeLock();

  // Draw the first card when a new session starts.
  useEffect(() => {
    if (session && session.history.length === 0) setSession(advance(session, drawCtx(), settings.waterEvery));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.startedAt]);

  const next = useCallback(() => {
    if (!session) return;
    sfx.card();
    setDir(1);
    setSession(advance(session, drawCtx(), settings.waterEvery));
  }, [session, setSession, drawCtx, settings.waterEvery]);

  const prev = useCallback(() => {
    if (!session || session.pos <= 0) return;
    sfx.tap();
    setDir(-1);
    setSession(goBack(session));
  }, [session, setSession]);

  // Keyboard support (desktop / external keyboards)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        next();
      } else if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev]);

  if (!session) return null;
  const card = session.history[session.pos];
  const meta = modeMeta(session.mode);

  const end = async () => {
    if (await confirm({ title: t.common.endGame, body: t.common.endConfirm, ok: t.common.endGame, destructive: true })) {
      replace({ name: 'summary' });
    }
  };

  return (
    <div className="game">
      <div className="game-top">
        <button className="icon-btn" onClick={end} aria-label={t.common.endGame}>
          <Close />
        </button>
        <div className="title">
          <span aria-hidden="true">{meta.emoji}</span>
          <span>{t.modes[session.mode].name}</span>
        </div>
        <button className="icon-btn" onClick={() => setBoard(true)} aria-label={t.game.scoreboard}>
          <Trophy />
        </button>
      </div>

      {session.rules.length > 0 && (
        <div className="rules-bar" aria-label={t.cardTitle.activeRules}>
          {session.rules.map((r, i) => (
            <span className="rule-chip" key={i}>
              📜 {r}
            </span>
          ))}
        </div>
      )}

      <div className="card-area">
        {card && (
          <CardView
            card={card}
            t={t}
            drink={settings.drink}
            animKey={`${session.startedAt}-${session.pos}-${session.history.length}`}
            dir={dir}
            onSwipe={(d) => (d === 1 ? next() : prev())}
            onTruthOrDare={(choice) => {
              if (card.kind !== 'td-turn') return;
              sfx.card();
              const deck = { bags: { ...session.deck.bags }, turn: session.deck.turn };
              const resolved = resolveTruthOrDare(choice, card.player, deck, drawCtx());
              setSession({ ...replaceCurrent(session, resolved), deck });
            }}
          />
        )}
      </div>

      {players.length > 0 && <ScoreStrip session={session} onChange={setSession} />}

      <div className="game-bottom">
        <button className="round-btn" onClick={prev} disabled={session.pos <= 0} aria-label={t.common.back}>
          <ChevronLeft />
        </button>
        <button className="btn btn-primary" onClick={next}>
          {t.common.next}
        </button>
      </div>
      <p className="hint">{t.game.tapHint}</p>

      {board && <Scoreboard session={session} onChange={setSession} onClose={() => setBoard(false)} />}
    </div>
  );
}

export function ScoreStrip({ session, onChange }: { session: Session; onChange: (s: Session) => void }) {
  const { players, settings, t } = useApp();
  const [bumped, setBumped] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  return (
    <div className="score-strip" aria-label={t.game.scoreHint(settings.drink)}>
      {players.map((p) => (
        <button
          key={p.id}
          className={`score-chip${bumped === p.id ? ' bump' : ''}`}
          onClick={() => {
            sfx.tap();
            onChange(addScore(session, p.id, 1));
            setBumped(p.id);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => setBumped(null), 400);
          }}
          aria-label={`${p.name}: ${session.scores[p.id] ?? 0} ${t.game.sipsLabel(settings.drink)}, +1`}
        >
          <Avatar name={p.name} color={p.color} />
          {p.name}
          <span className="n">{session.scores[p.id] ?? 0}</span>
        </button>
      ))}
    </div>
  );
}

export function Scoreboard({ session, onChange, onClose }: { session: Session; onChange: (s: Session) => void; onClose: () => void }) {
  const { players, settings, t } = useApp();
  return (
    <Sheet title={t.game.scoreboard} onClose={onClose}>
      <p className="footnote" style={{ marginBottom: 12 }}>
        {t.game.scoreHint(settings.drink)}
      </p>
      {players.length === 0 ? (
        <div className="empty">{t.players.empty}</div>
      ) : (
        <div className="group">
          {players.map((p) => (
            <div className="cell" key={p.id}>
              <Avatar name={p.name} color={p.color} />
              <span className="cell-main cell-title">{p.name}</span>
              <button className="icon-btn" onClick={() => onChange(addScore(session, p.id, -1))} aria-label={`${p.name} −1`}>
                −
              </button>
              <span style={{ minWidth: 28, textAlign: 'center', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{session.scores[p.id] ?? 0}</span>
              <button className="icon-btn" onClick={() => onChange(addScore(session, p.id, 1))} aria-label={`${p.name} +1`}>
                +
              </button>
            </div>
          ))}
        </div>
      )}
    </Sheet>
  );
}
