import { useCallback, useEffect, useRef, useState } from 'react';
import { ModeIcon } from '../ui/ModeIcon';
import { useApp } from '../app-context';
import { addScore, advance, goBack, replaceCurrent, resolveTruthOrDare } from '../game/engine';
import { modeMeta } from '../game/modes';
import type { Player, Session } from '../game/types';
import { CardView } from '../ui/CardView';
import { Avatar, Sheet, useWakeLock } from '../ui/kit';
import { RulesSheet } from '../ui/RulesSheet';
import { ChevronLeft, Close, Trophy } from '../ui/icons';
import { sfx } from '../feedback';

/** Add sips/points to several players at once. */
export function addMany(s: Session, entries: [string, number][]): Session {
  return entries.reduce((acc, [id, n]) => addScore(acc, id, n), s);
}

/** Top bar shared by every game: close, title, rules (i) and scoreboard. */
export function GameTop({ onEnd, onBoard, extra }: { onEnd: () => void; onBoard?: () => void; extra?: React.ReactNode }) {
  const { t, session } = useApp();
  const [rules, setRules] = useState(false);
  if (!session) return null;
  return (
    <div className="game-top">
      <button className="icon-btn" onClick={onEnd} aria-label={t.common.endGame}>
        <Close />
      </button>
      <div className="title">
        <span aria-hidden="true"><ModeIcon id={session.mode} /></span>
        <span>{t.modes[session.mode].name}</span>
      </div>
      <div className="row" style={{ gap: 8 }}>
        {extra}
        <button className="icon-btn" onClick={() => setRules(true)} aria-label={t.rules.open(t.modes[session.mode].name)} style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic', fontWeight: 800 }}>
          i
        </button>
        {onBoard && (
          <button className="icon-btn" onClick={onBoard} aria-label={t.game.scoreboard}>
            <Trophy />
          </button>
        )}
      </div>
      {rules && <RulesSheet mode={session.mode} onClose={() => setRules(false)} />}
    </div>
  );
}

/** Card-stream games: Snusboksen, Party Mix, Drink If, Never, Most Likely, WYR, Truth or Dare, Back to Back, Hot Seat, House Rules. */
export function CardGame() {
  const { t, settings, session, setSession, drawCtx, players, confirm, replace, goHome } = useApp();
  const [dir, setDir] = useState<1 | -1>(1);
  const [board, setBoard] = useState(false);
  const [event, setEvent] = useState<string | null>(null);
  useWakeLock();

  // Draw the first card when a new session starts.
  useEffect(() => {
    if (session && session.history.length === 0) setSession(advance(session, drawCtx(), settings.waterEvery));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.startedAt]);

  // A fast double-tap must not also answer the card that just appeared.
  const lastTap = useRef(0);
  const guard = () => {
    const now = Date.now();
    if (now - lastTap.current < 280) return false;
    lastTap.current = now;
    return true;
  };

  const step = useCallback(
    (from: Session) => {
      if (!guard()) return false;
      sfx.card();
      setDir(1);
      setEvent(null);
      let next = advance(from, drawCtx(), settings.waterEvery);
      const card = next.history[next.pos];
      const isNew = from.pos === from.history.length - 1; // not just re-showing a card we went back from
      // Snusboksen toast: everyone drinks, counted automatically
      if (card?.kind === 'toast' && isNew) sfx.success();
      setSession(next);
      return true;
    },
    [drawCtx, settings.waterEvery, setSession, players],
  );

  const next = useCallback(() => session && step(session), [session, step]);

  const prev = useCallback(() => {
    if (!session || session.pos <= 0 || !guard()) return;
    sfx.tap();
    setDir(-1);
    setEvent(null);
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
  const latest = session.pos === session.history.length - 1;
  const finished = card?.kind === 'toast' && card.n >= 10;

  const end = async () => {
    if (await confirm({ title: t.common.endGame, body: t.common.endConfirm, ok: t.common.endGame, destructive: true })) {
      // games without a scoreboard just end — no results screen
      if (meta.scoring) replace({ name: 'summary' });
      else {
        goHome();
        // clear the game once we're back home (clearing first would also pop the play screen)
        setTimeout(() => setSession(null), 400);
      }
    }
  };

  /** Snusboksen: the box went to `p`. Receiver 2, neighbours 1, throw-back = both chug. */
  const boxTo = (p: Player) => {
    const n = players.length;
    const i = players.findIndex((x) => x.id === p.id);
    const left = players[(i - 1 + n) % n];
    const right = players[(i + 1) % n];
    const holder = players.find((x) => x.id === session.holder) ?? null;
    let s = session;
    let msg: string;
    if (holder && session.thrower === p.id && holder.id !== p.id) {
      s = addMany(s, [[p.id, 5], [holder.id, 5]]);
      msg = t.snus.throwBack(p.name, holder.name);
      sfx.boom();
    } else {
      s = addMany(s, [[p.id, 2], ...(left && left.id !== p.id ? [[left.id, 1] as [string, number]] : []), ...(right && right.id !== p.id && right.id !== left?.id ? [[right.id, 1] as [string, number]] : [])]);
      msg = t.snus.gave(p.name, left?.name ?? '', right?.name ?? '');
    }
    s = { ...s, thrower: holder?.id ?? null, holder: p.id };
    if (step(s))
      setEvent(msg);
  };

  const refuse = () => {
    if (card?.kind !== 'truth' && card?.kind !== 'dare') return;
    const p = players.find((x) => x.name === card.player);
    if (p) {
      if (step(addScore(session, p.id, 3)))
        setEvent(t.scoring.counted(p.name, 3));
    } else next();
  };

  // Snusboksen is just the questions now: no picking who got the box, no scores
  const showPick = false;
  const jul = session.mode.startsWith('jul-');
  const santa = players.find((p) => p.id === session.santa);

  /** Christmas: a challenge or quiz answer was judged. */
  const judge = (ok: boolean) => {
    if (card?.kind !== 'xmas' && card?.kind !== 'quiz') return;
    const p = players.find((x) => x.name === card.player);
    let s2 = session;
    let msg: string | null = null;
    if (!ok && p) {
      s2 = addScore(s2, p.id, 2);
      msg = t.scoring.counted(p.name, 2);
    } else if (ok && p) {
      msg = card.kind === 'quiz' ? t.jul.rightGive(p.name, t.penalty(settings.drink, 1)) : null;
    }
    if (step(s2) && msg) setEvent(msg);
  };

  const julPanel =
    jul && latest && card && players.length > 0
      ? card.kind === 'xmas'
        ? (
          <div className="game-bottom">
            <button className="btn btn-danger" onClick={() => judge(false)}>✗ {t.jul.failed}</button>
            <button className="btn btn-primary" onClick={() => judge(true)}>✓ {t.jul.did}</button>
          </div>
        )
        : card.kind === 'quiz'
          ? (
            <QuizPanel
              key={session.history.length}
              answer={card.a}
              onJudge={judge}
              right={t.jul.rightOutcome(card.player, t.penalty(settings.drink, 1))}
              wrong={t.jul.wrongOutcome(card.player, t.penalty(settings.drink, 2))}
            />
          )
          : card.kind === 'santa-pen'
            ? (
              <PickPlayerPanel
                title={t.jul.santaPick(card.player)}
                players={players.filter((p) => p.id !== session.santa)}
                onPick={(p) => {
                  if (step(addScore(session, p.id, 2)))
                    setEvent(t.scoring.counted(p.name, 2));
                }}
              />
            )
            : null
      : null;

  return (
    <div className="game">
      <GameTop
        onEnd={end}
        onBoard={meta.scoring ? () => setBoard(true) : undefined}
      />
      {card?.kind === 'quiz' && latest && (
        <div className="quiz-for" key={session.pos}>
          <span className="qf-label">📣 {t.jul.quizFor}</span>
          <span className="qf-name">
            {(() => {
              const p = players.find((x) => x.name === card.player);
              return p ? <Avatar name={p.name} color={p.color} /> : null;
            })()}
            {card.player}
          </span>
          <span className="qf-hint">{t.jul.readAloud}</span>
        </div>
      )}
      {santa && (session.santaLeft ?? 0) > 0 && <div className="santa-badge">🎅 {t.jul.santaBadge(santa.name, session.santaLeft ?? 0)}</div>}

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
            onSwipe={showPick || finished || julPanel ? undefined : (d) => (d === 1 ? next() : prev())}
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

      {event && <p className="event-line" aria-live="polite">{event}</p>}

      {julPanel ? (
        julPanel
      ) : showPick ? (
        <div className="pick-panel">
          <div className="pick-title">🫳 {t.snus.gotIt}</div>
          <div className="pick-hint">{t.snus.gotItHint}</div>
          <div className="pick-grid">
            {players.map((p) => (
              <button key={p.id} className="pick-btn" onClick={() => boxTo(p)}>
                <Avatar name={p.name} color={p.color} />
                <span>{p.name}</span>
                <span className="n">{session.scores[p.id] ?? 0}</span>
              </button>
            ))}
          </div>
          <div className="game-bottom" style={{ marginTop: 10 }}>
            <button className="round-btn" onClick={prev} disabled={session.pos <= 0} aria-label={t.common.back}>
              <ChevronLeft />
            </button>
            <button className="btn btn-secondary" onClick={next}>
              {t.snus.skip}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="game-bottom">
            <button className="round-btn" onClick={prev} disabled={session.pos <= 0} aria-label={t.common.back}>
              <ChevronLeft />
            </button>
            {(card?.kind === 'truth' || card?.kind === 'dare') && latest && players.some((p) => p.name === card.player) && (
              <button className="btn btn-danger" style={{ flex: '0 0 auto', width: 'auto' }} onClick={refuse}>
                🚫 {t.scoring.refuse(t.penalty(settings.drink, 3))}
              </button>
            )}
            {finished ? (
              <button className="btn btn-primary" onClick={() => (meta.scoring ? replace({ name: 'summary' }) : goHome())}>
                {meta.scoring ? `🏆 ${t.game.results}` : `🏁 ${t.common.done}`}
              </button>
            ) : (
              <button className="btn btn-primary" onClick={next}>
                {t.common.next}
              </button>
            )}
          </div>
          <p className="hint">{t.game.tapHint}</p>
        </>
      )}

      {board && <Scoreboard session={session} onChange={setSession} onClose={() => setBoard(false)} />}
    </div>
  );
}

/** The quiz master holds the phone: reads the question, checks the answer, taps the result. */
function QuizPanel({ answer, onJudge, right, wrong }: { answer: string; onJudge: (ok: boolean) => void; right: string; wrong: string }) {
  const { t } = useApp();
  const [shown, setShown] = useState(false);
  return shown ? (
    <div className="stack" style={{ gap: 10 }}>
      <div className="quiz-answer">
        <span>{t.jul.answer}:</span> <b>{answer}</b>
      </div>
      <div className="quiz-outcomes">
        <button className="quiz-out bad" onClick={() => onJudge(false)}>
          <b>✗ {t.jul.wrong}</b>
          <span>{wrong}</span>
        </button>
        <button className="quiz-out good" onClick={() => onJudge(true)}>
          <b>✓ {t.jul.right}</b>
          <span>{right}</span>
        </button>
      </div>
    </div>
  ) : (
    <div className="stack" style={{ gap: 8 }}>
      <div className="quiz-stakes">
        <span>✓ {right}</span>
        <span>✗ {wrong}</span>
      </div>
      <div className="game-bottom">
        <button className="btn btn-primary" onClick={() => setShown(true)}>👀 {t.jul.showAnswer}</button>
      </div>
    </div>
  );
}

function PickPlayerPanel({ title, players, onPick }: { title: string; players: Player[]; onPick: (p: Player) => void }) {
  return (
    <div className="pick-panel">
      <div className="pick-title">{title}</div>
      <div className="pick-grid" style={{ marginTop: 8 }}>
        {players.map((p) => (
          <button key={p.id} className="pick-btn" onClick={() => onPick(p)}>
            <Avatar name={p.name} color={p.color} />
            <span>{p.name}</span>
          </button>
        ))}
      </div>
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
          {[...players]
            .sort((a, b) => (session.scores[b.id] ?? 0) - (session.scores[a.id] ?? 0))
            .map((p) => (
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
