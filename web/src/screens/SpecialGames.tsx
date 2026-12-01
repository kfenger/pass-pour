import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../app-context';
import { fuseSeconds, resolveTruthOrDare } from '../game/engine';
import { modeMeta } from '../game/modes';
import { shuffle, cryptoRng } from '../game/random';
import { PACKS } from '../i18n';
import { Avatar, useWakeLock } from '../ui/kit';
import { sfx } from '../feedback';
import { GameTop, Scoreboard } from './CardGame';
import { addScore } from '../game/engine';
import type { Player } from '../game/types';

export function GameShell({ children, extraTop }: { children: React.ReactNode; extraTop?: React.ReactNode }) {
  const { t, session, setSession, confirm, replace, goHome } = useApp();
  const [board, setBoard] = useState(false);
  useWakeLock();
  if (!session) return null;
  const meta = modeMeta(session.mode);
  const end = async () => {
    if (!(await confirm({ title: t.common.endGame, body: t.common.endConfirm, ok: t.common.endGame, destructive: true }))) return;
    // games without a scoreboard just end — no results screen
    if (meta.scoring) replace({ name: 'summary' });
    else {
      goHome();
      // clear the game once we're back home (clearing first would also pop the play screen)
      setTimeout(() => setSession(null), 400);
    }
  };
  return (
    <div className="game">
      <GameTop onEnd={end} onBoard={meta.scoring ? () => setBoard(true) : undefined} />
      {extraTop}
      {children}
      {board && <Scoreboard session={session} onChange={setSession} onClose={() => setBoard(false)} />}
    </div>
  );
}

/** "Who …?" player buttons that add sips automatically. */
export function PickPlayer({ title, onPick }: { title: string; onPick: (p: Player) => void }) {
  const { players, session } = useApp();
  if (!players.length) return null;
  return (
    <div className="pick-panel">
      <div className="pick-title">{title}</div>
      <div className="pick-grid" style={{ marginTop: 8 }}>
        {players.map((p) => (
          <button key={p.id} className="pick-btn" onClick={() => onPick(p)}>
            <Avatar name={p.name} color={p.color} />
            <span>{p.name}</span>
            <span className="n">{session?.scores[p.id] ?? 0}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------ Spin the bottle ------------------------------ */

/**
 * Spin the bottle: the spinner spins, the bottle picks someone, that person
 * chooses truth or dare and gets a card made for them. Done = nothing,
 * refuse = 3 sips. The one the bottle picked spins next.
 */
export function SpinGame() {
  const { t, settings, session, setSession, drawCtx, players } = useApp();
  const [rotation, setRotation] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'spinning' | 'choose' | 'card' | 'done'>('idle');
  const [spinner, setSpinner] = useState(() => Math.floor(Math.random() * Math.max(1, players.length)));
  const [target, setTarget] = useState<number | null>(null);
  const [task, setTask] = useState<{ kind: 'truth' | 'dare'; text: string } | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!session) return null;
  const n = Math.max(1, players.length);
  const sp = players[spinner % n];
  const tg = target !== null ? players[target] : null;

  const spin = () => {
    if (players.length < 2) return;
    // never the spinner themself
    let idx = Math.floor(Math.random() * (players.length - 1));
    if (idx >= spinner % n) idx += 1;
    const angle = (idx * 360) / n;
    const current = ((rotation % 360) + 360) % 360;
    setRotation(rotation + 360 * 4 + ((angle - current + 360) % 360));
    setPhase('spinning');
    setTarget(null);
    setTask(null);
    setResult(null);
    sfx.spin();
    timer.current = setTimeout(() => {
      setTarget(idx);
      setPhase('choose');
      sfx.success();
    }, 3300);
  };

  const choose = (kind: 'truth' | 'dare') => {
    if (!tg) return;
    sfx.card();
    const card = resolveTruthOrDare(kind, tg.name, session.deck, drawCtx());
    setTask({ kind, text: 'text' in card ? card.text : '' });
    setPhase('card');
  };

  const finish = (done: boolean) => {
    if (!tg) return;
    if (!done) {
      setSession(addScore(session, tg.id, 3));
      setResult(t.spin.refused(tg.name, t.penalty(settings.drink, 3)));
      sfx.fail();
    } else {
      setResult(t.spin.did(tg.name));
      sfx.success();
    }
    setPhase('done');
    // the one the bottle picked spins next
    setSpinner(target ?? spinner);
  };

  return (
    <GameShell>
      <div className="card-area" style={{ flexDirection: 'column', gap: 14 }}>
        {phase === 'idle' || phase === 'spinning' || phase === 'choose' ? (
          <>
            <div className="spin-who">{phase === 'choose' && tg ? t.spin.pointsAt(tg.name) : sp ? t.spin.turn(sp.name) : ''}</div>
            <div className="bottle-wrap">
              <div className="bottle-ring">
                {players.map((p, i) => {
                  const a = ((i * 360) / n - 90) * (Math.PI / 180);
                  return (
                    <span
                      key={p.id}
                      className={`bottle-name${target === i && phase === 'choose' ? ' on' : ''}${i === spinner % n && phase !== 'choose' ? ' spinner' : ''}`}
                      style={{ left: `${50 + 44 * Math.cos(a)}%`, top: `${50 + 44 * Math.sin(a)}%` }}
                    >
                      {p.name}
                    </span>
                  );
                })}
              </div>
              <div className="bottle" style={{ transform: `rotate(${rotation}deg)` }}>
                <svg viewBox="0 0 60 160" width="54" height="144" aria-hidden="true">
                  <defs>
                    <linearGradient id="bt" x1="0" x2="1">
                      <stop offset="0" stopColor="#1f8f5f" />
                      <stop offset="0.5" stopColor="#34c77b" />
                      <stop offset="1" stopColor="#1a7a50" />
                    </linearGradient>
                  </defs>
                  <rect x="22" y="4" width="16" height="12" rx="3" fill="#FFC24B" />
                  <path d="M23 16h14v30c0 8 15 14 15 32v68a10 10 0 01-10 10H18a10 10 0 01-10-10V78c0-18 15-24 15-32z" fill="url(#bt)" />
                  <rect x="14" y="92" width="32" height="34" rx="4" fill="#fff" opacity=".9" />
                </svg>
              </div>
            </div>
          </>
        ) : phase === 'card' && task && tg ? (
          <div className={`spin-card ${task.kind}`}>
            <div className="spin-card-who">
              {task.kind === 'truth' ? '🤫' : '🌰'} {task.kind === 'truth' ? t.cardTitle.truth : t.cardTitle.dare} · <b>{tg.name}</b>
            </div>
            <div className="spin-card-text">{task.text}</div>
            <div className="spin-card-rule">{t.spin.rule(t.penalty(settings.drink, 3))}</div>
          </div>
        ) : (
          <div className="spin-result">
            <div className="result-big">{result}</div>
            {sp && <div className="small-note">{t.spin.next(sp.name)}</div>}
          </div>
        )}
      </div>
      <div className="game-bottom">
        {phase === 'choose' ? (
          <>
            <button className="btn btn-secondary" onClick={() => choose('truth')}>
              🤫 {t.cardTitle.truth}
            </button>
            <button className="btn btn-primary" onClick={() => choose('dare')}>
              🌰 {t.cardTitle.dare}
            </button>
          </>
        ) : phase === 'card' ? (
          <>
            <button className="btn btn-danger" onClick={() => finish(false)}>
              ✗ {t.spin.refuse}
            </button>
            <button className="btn btn-primary" onClick={() => finish(true)}>
              ✓ {t.spin.done}
            </button>
          </>
        ) : (
          <button className="btn btn-primary" onClick={spin} disabled={phase === 'spinning' || players.length < 2}>
            🍾 {t.game.spin}
          </button>
        )}
      </div>
      {phase === 'choose' && tg && <p className="hint">{t.spin.chooseHint(tg.name)}</p>}
    </GameShell>
  );
}

/* ------------------------------ The Bomb ------------------------------ */

export function BombGame() {
  const { t, settings, session, setSession } = useApp();
  const [counted, setCounted] = useState<string | null>(null);
  const categories = useMemo(() => shuffle(cryptoRng, PACKS[settings.lang].categories), [settings.lang]);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'ticking' | 'boom'>('idle');
  const [flash, setFlash] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clear, []);

  const light = () => {
    clear();
    setCounted(null);
    setPhase('ticking');
    const fuse = fuseSeconds() * 1000;
    const start = Date.now();
    // ticks speed up as the fuse burns, without revealing the exact time
    const tick = () => {
      const elapsed = Date.now() - start;
      if (elapsed >= fuse) return;
      sfx.tick();
      const gap = Math.max(140, 900 - (elapsed / fuse) * 760);
      timers.current.push(setTimeout(tick, gap));
    };
    tick();
    timers.current.push(
      setTimeout(() => {
        clear();
        setPhase('boom');
        setFlash((f) => f + 1);
        sfx.boom();
      }, fuse),
    );
  };

  return (
    <GameShell>
      <div className="card-area" style={{ flexDirection: 'column', textAlign: 'center', gap: 18 }}>
        <div className="section-title" style={{ margin: 0 }}>{t.cardTitle.category}</div>
        <div className="card-text" style={{ fontSize: 30 }}>{categories[i % categories.length]}</div>
        <div className={`bomb${phase === 'ticking' ? ' ticking' : ''}${phase === 'boom' ? ' boom' : ''}`} aria-hidden="true">
          {phase === 'boom' ? '💥' : '💣'}
        </div>
        <div style={{ minHeight: 56, fontWeight: 700, fontSize: 18 }} aria-live="assertive">
          {phase === 'ticking' && t.game.bombPass}
          {phase === 'boom' && (
            <>
              <div style={{ fontSize: 34, fontWeight: 900 }}>{t.game.bombBoom}</div>
              <div style={{ color: 'var(--text-2)', fontWeight: 600 }}>{t.game.bombLoser(t.penalty(settings.drink, 3))}</div>
            </>
          )}
        </div>
      </div>
      {flash > 0 && phase === 'boom' && <div className="flash" key={flash} />}
      {phase === 'boom' && session && !counted && (
        <PickPlayer
          title={`💥 ${t.scoring.whoHeld}`}
          onPick={(p) => {
            setSession(addScore(session, p.id, 3));
            setCounted(t.scoring.counted(p.name, 3));
            sfx.tap();
          }}
        />
      )}
      {phase === 'boom' && counted && <p className="event-line">{counted}</p>}
      <div className="game-bottom">
        {phase === 'boom' ? (
          <button
            className="btn btn-primary"
            onClick={() => {
              setI(i + 1);
              setPhase('idle');
            }}
          >
            {t.game.newCategory}
          </button>
        ) : (
          <>
            <button className="btn btn-secondary" onClick={() => setI(i + 1)} disabled={phase === 'ticking'}>
              🔀 {t.game.newCategory}
            </button>
            <button className="btn btn-primary" onClick={light} disabled={phase === 'ticking'}>
              🔥 {t.game.bombTap}
            </button>
          </>
        )}
      </div>
    </GameShell>
  );
}

