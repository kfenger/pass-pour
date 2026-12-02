import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../app-context';
import { fuseSeconds, scaleSips } from '../game/engine';
import { SPIN_TASKS, type SpinTask } from '../content/spin';
import { modeMeta } from '../game/modes';
import { shuffle, cryptoRng } from '../game/random';
import { PACKS } from '../i18n';
import { Avatar, useWakeLock } from '../ui/kit';
import { sfx } from '../feedback';
import { GameTop, Scoreboard } from './CardGame';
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
 * Spin the bottle: the spinner spins, the bottle points at someone and the
 * task + its penalty show under the bottle. No buttons to confirm — the one
 * the bottle picked simply spins next. The bottle stays mounted so it
 * animates on every spin.
 */
export function SpinGame() {
  const { t, settings, session, players } = useApp();
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [spinner, setSpinner] = useState(() => Math.floor(Math.random() * Math.max(1, players.length)));
  const [target, setTarget] = useState<number | null>(null);
  const [task, setTask] = useState<SpinTask | null>(null);
  const bag = useRef<number[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!session) return null;
  const n = Math.max(1, players.length);
  const sp = players[spinner % n];
  const tg = target !== null ? players[target % n] : null;

  const spin = () => {
    if (players.length < 2 || spinning) return;
    const from = spinner % n;
    // never the spinner themself
    let idx = Math.floor(Math.random() * (players.length - 1));
    if (idx >= from) idx += 1;
    const angle = (idx * 360) / n;
    const current = ((rotation % 360) + 360) % 360;
    setRotation(rotation + 360 * 4 + ((angle - current + 360) % 360));
    setSpinning(true);
    setTarget(null);
    setTask(null);
    sfx.spin();
    timer.current = setTimeout(() => {
      // every task once before any repeats
      const all = SPIN_TASKS[settings.lang];
      if (!bag.current.length) bag.current = shuffle(cryptoRng, all.map((_, i) => i));
      const pickT = all[bag.current.pop()!];
      setTask({
        ...pickT,
        text: pickT.text.replace(/\{p\}/g, players[idx].name).replace(/\{s\}/g, players[from]?.name ?? ''),
      });
      setTarget(idx);
      setSpinner(idx); // the one the bottle picked spins next
      setSpinning(false);
      sfx.success();
    }, 3300);
  };

  const penText = (p: SpinTask['pen']) =>
    p === 'chug' ? t.spin.chug : p === 'shot' ? t.spin.shot : t.penalty(settings.drink, scaleSips(p, settings.penaltyScale));

  return (
    <GameShell>
      <div className="card-area spin-area">
        <div className="spin-who">{task && tg ? `🍾 ${t.spin.pointsAt(tg.name)}` : sp ? t.spin.turn(sp.name) : ''}</div>
        <div className={`bottle-wrap${task ? ' small' : ''}`}>
          <div className="bottle-ring">
            {players.map((p, i) => {
              const a = ((i * 360) / n - 90) * (Math.PI / 180);
              const cls = task && i === target ? ' on' : !task && i === spinner % n ? ' spinner' : '';
              return (
                <span
                  key={p.id}
                  className={`bottle-name${cls}`}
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
        {task && tg && (
          <div className="spin-card dare" key={task.text}>
            <div className="spin-card-text">{task.text}</div>
            <div className="spin-card-pen">
              <span>{t.spin.ifNot}</span>
              <b>🍺 {penText(task.pen)}</b>
            </div>
          </div>
        )}
      </div>
      <div className="game-bottom">
        <button className="btn btn-primary" onClick={spin} disabled={spinning || players.length < 2}>
          🍾 {task ? `${t.spin.spinAgain} · ${sp?.name ?? ''}` : t.game.spin}
        </button>
      </div>
    </GameShell>
  );
}

/* ------------------------------ The Bomb ------------------------------ */

export function BombGame() {
  const { t, settings } = useApp();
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

