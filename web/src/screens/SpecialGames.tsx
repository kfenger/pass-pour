import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../app-context';
import { advance, fullDeck, fuseSeconds, isRed, rankValue, type PlayingCard } from '../game/engine';
import { modeMeta } from '../game/modes';
import { shuffle, cryptoRng } from '../game/random';
import { PACKS } from '../i18n';
import { CardView } from '../ui/CardView';
import { Avatar, Confetti, useWakeLock } from '../ui/kit';
import { sfx } from '../feedback';
import { GameTop, Scoreboard } from './CardGame';
import { addScore } from '../game/engine';
import type { Player } from '../game/types';

export function GameShell({ children, extraTop }: { children: React.ReactNode; extraTop?: React.ReactNode }) {
  const { t, session, setSession, confirm, replace } = useApp();
  const [board, setBoard] = useState(false);
  useWakeLock();
  if (!session) return null;
  const meta = modeMeta(session.mode);
  const end = async () => {
    if (await confirm({ title: t.common.endGame, body: t.common.endConfirm, ok: t.common.endGame, destructive: true })) replace({ name: 'summary' });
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

export function SpinGame() {
  const { t, settings, session, setSession, drawCtx, players } = useApp();
  const [rotation, setRotation] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'spinning' | 'shown'>(session?.history.length ? 'shown' : 'idle');
  const [winner, setWinner] = useState<string | null>(session?.history[session.pos]?.kind === 'spin' ? (session.history[session.pos] as { player: string }).player : null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!session) return null;

  const spin = () => {
    const nextS = advance({ ...session, pos: session.history.length - 1 }, drawCtx(), settings.waterEvery);
    const card = nextS.history[nextS.pos];
    if (card.kind !== 'spin') {
      setSession(nextS);
      setPhase('shown');
      setWinner(null);
      return;
    }
    const idx = Math.max(0, players.findIndex((p) => p.name === card.player));
    const target = (idx * 360) / Math.max(1, players.length);
    const current = ((rotation % 360) + 360) % 360;
    setRotation(rotation + 360 * 4 + ((target - current + 360) % 360));
    setPhase('spinning');
    setWinner(null);
    sfx.spin();
    timer.current = setTimeout(() => {
      setSession(nextS);
      setWinner(card.player);
      setPhase('shown');
      sfx.success();
    }, 3300);
  };

  const card = phase === 'shown' ? session.history[session.pos] : null;
  const n = Math.max(1, players.length);

  return (
    <GameShell>
      <div className="card-area" style={{ flexDirection: 'column', gap: 16 }}>
        {card ? (
          <CardView card={card} t={t} drink={settings.drink} animKey={session.history.length} />
        ) : (
          <div className="bottle-wrap">
            <div className="bottle-ring">
              {players.map((p, i) => {
                const a = ((i * 360) / n - 90) * (Math.PI / 180);
                return (
                  <span key={p.id} className={`bottle-name${winner === p.name ? ' on' : ''}`} style={{ left: `${50 + 44 * Math.cos(a)}%`, top: `${50 + 44 * Math.sin(a)}%` }}>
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
        )}
      </div>
      <div className="game-bottom">
        <button className="btn btn-primary" onClick={() => (phase === 'shown' ? setPhase('idle') : spin())} disabled={phase === 'spinning'}>
          {phase === 'shown' ? t.game.spinAgain : `🍾 ${t.game.spin}`}
        </button>
      </div>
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

/* ------------------------------ Ring of Fire ------------------------------ */

function PlayingCardView({ card, flipKey }: { card: PlayingCard | null; flipKey?: number }) {
  if (!card) return <div className="pcard back" aria-hidden="true">🍻</div>;
  return (
    <div className={`pcard flip${isRed(card) ? ' red' : ''}`} key={flipKey} role="img" aria-label={`${card.rank} ${card.suit}`}>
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

export function KingsGame() {
  const { t, settings, players } = useApp();
  const [deck, setDeck] = useState(() => fullDeck());
  const [drawn, setDrawn] = useState<PlayingCard | null>(null);
  const [kings, setKings] = useState(0);
  const [count, setCount] = useState(0);
  const rules = PACKS[settings.lang].kings;

  const draw = () => {
    if (deck.length === 0 || kings >= 4) {
      setDeck(fullDeck());
      setDrawn(null);
      setKings(0);
      return;
    }
    const [c, ...rest] = deck;
    setDeck(rest);
    setDrawn(c);
    setCount((n) => n + 1);
    if (c.rank === 'K') {
      setKings((k) => k + 1);
      if (kings + 1 === 4) sfx.boom();
      else sfx.success();
    } else sfx.card();
  };

  const rule = drawn ? rules[drawn.rank] : null;
  const fourth = drawn?.rank === 'K' && kings === 4;
  const turn = players.length && count > 0 ? players[(count - 1) % players.length] : null;

  return (
    <GameShell extraTop={<p className="footnote" style={{ textAlign: 'center' }}>{t.game.kingsLeft(deck.length)} · {t.game.kingsCount(kings)}</p>}>
      {fourth && <Confetti />}
      <div className="card-area" style={{ flexDirection: 'column', gap: 12, textAlign: 'center' }}>
        {turn && <div className="chip-btn">{t.game.yourTurn(turn.name)}</div>}
        <PlayingCardView card={drawn} flipKey={count} />
        {rule && (
          <div className="stack" style={{ gap: 4, maxWidth: 420 }} aria-live="polite">
            <div className="card-text" style={{ fontSize: 26 }}>{rule.title}</div>
            <div style={{ color: 'var(--text-2)', fontSize: 16 }}>{fourth ? t.game.kingsCup : rule.text}</div>
          </div>
        )}
      </div>
      <div className="game-bottom">
        <button className="btn btn-primary" onClick={draw}>
          {deck.length === 0 || kings >= 4 ? `🔄 ${t.game.playAgain}` : `🃏 ${t.game.draw}`}
        </button>
      </div>
    </GameShell>
  );
}

/* ------------------------------ Higher or Lower ------------------------------ */

export function HigherLowerGame() {
  const { t, settings, players, session, setSession } = useApp();
  const [deck, setDeck] = useState(() => fullDeck());
  const [current, setCurrent] = useState<PlayingCard>(() => deck[0]);
  const [pos, setPos] = useState(1);
  const [streak, setStreak] = useState(0);
  const [result, setResult] = useState<'correct' | 'wrong' | 'same' | null>(null);
  const [penalty, setPenalty] = useState(1);
  const [turn, setTurn] = useState(0);
  const [flip, setFlip] = useState(0);

  const guess = (g: 'higher' | 'lower') => {
    let d = deck;
    let p = pos;
    if (p >= d.length) {
      d = fullDeck();
      p = 0;
      setDeck(d);
    }
    const nextCard = d[p];
    const diff = rankValue(nextCard) - rankValue(current);
    setCurrent(nextCard);
    setPos(p + 1);
    setFlip((f) => f + 1);
    const who = players.length ? players[turn % players.length] : null;
    if (diff === 0) {
      setResult('same');
      if (session) setSession(players.reduce((acc, p) => addScore(acc, p.id, 1), session));
      sfx.fail();
    } else if ((diff > 0) === (g === 'higher')) {
      setResult('correct');
      setStreak((s) => s + 1);
      sfx.success();
    } else {
      setPenalty(Math.max(1, streak));
      if (session && who) setSession(addScore(session, who.id, Math.max(1, streak)));
      setResult('wrong');
      setStreak(0);
      sfx.fail();
    }
  };

  const player = players.length ? players[turn % players.length] : null;
  const nextPlayer = players.length ? players[(turn + 1) % players.length] : null;

  return (
    <GameShell>
      <div className="card-area" style={{ flexDirection: 'column', gap: 16, textAlign: 'center' }}>
        {player && <div className="chip-btn">{t.game.yourTurn(player.name)}</div>}
        <PlayingCardView card={current} flipKey={flip} />
        <div style={{ fontWeight: 700 }}>{t.game.streak(streak)}</div>
        <div style={{ minHeight: 26, fontWeight: 700, fontSize: 18 }} aria-live="polite">
          {result === 'correct' && t.game.correct}
          {result === 'wrong' && t.game.wrong(t.penalty(settings.drink, penalty))}
          {result === 'same' && t.game.same}
        </div>
      </div>
      <div className="stack" style={{ gap: 10 }}>
        <div className="game-bottom">
          <button className="btn btn-secondary" onClick={() => guess('lower')}>
            ⬇️ {t.game.lower}
          </button>
          <button className="btn btn-primary" onClick={() => guess('higher')}>
            ⬆️ {t.game.higher}
          </button>
        </div>
        {nextPlayer && players.length > 1 && (
          <button
            className="btn btn-tinted"
            onClick={() => {
              setTurn(turn + 1);
              setStreak(0);
              setResult(null);
              sfx.tap();
            }}
          >
            {t.game.passOn(nextPlayer.name)} →
          </button>
        )}
      </div>
    </GameShell>
  );
}
