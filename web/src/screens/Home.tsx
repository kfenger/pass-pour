import { useEffect, useState } from 'react';
import { useApp } from '../app-context';
import { MODES } from '../game/modes';
import { onlineAvailable } from '../online/transport';
import { Gear, Users, Share } from '../ui/icons';
import { Sheet } from '../ui/kit';
import { RulesSheet } from '../ui/RulesSheet';
import type { ModeId } from '../game/types';
import { sfx } from '../feedback';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

let deferredInstall: InstallPromptEvent | null = null;
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstall = e as InstallPromptEvent;
  });
}

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export function Home() {
  const { t, push, players, session, custom, room } = useApp();
  const [install, setInstall] = useState(false);
  const [rulesFor, setRulesFor] = useState<ModeId | null>(null);
  const [canInstall, setCanInstall] = useState(!isStandalone());

  useEffect(() => {
    const onInstalled = () => setCanInstall(false);
    window.addEventListener('appinstalled', onInstalled);
    return () => window.removeEventListener('appinstalled', onInstalled);
  }, []);

  const resumable = session && session.history.length > 0;

  return (
    <main className="screen">
      <div className="row" style={{ justifyContent: 'flex-end', minHeight: 44 }}>
        <button className="chip-btn" onClick={() => push({ name: 'players' })}>
          <Users width={18} height={18} />
          {t.home.playersChip(players.length)}
        </button>
        <button className="icon-btn" onClick={() => push({ name: 'settings' })} aria-label={t.common.settings}>
          <Gear />
        </button>
      </div>

      <div className="hero">
        <img className="hero-logo" src="./icons/icon-192.png" alt="" width={64} height={64} />
        <div>
          <h1 className="brand">{t.appName}</h1>
          <div className="brand-sub">{t.tagline}</div>
        </div>
      </div>

      {room && !room.current.error && (
        <button className="resume" onClick={() => push({ name: 'room' })}>
          <span style={{ fontSize: 30 }} aria-hidden="true">📡</span>
          <span style={{ flex: 1 }}>
            <b>{t.online.lobby}</b>
            <span>{room.code}</span>
          </span>
          <span aria-hidden="true">›</span>
        </button>
      )}

      {resumable && (
        <button className="resume" onClick={() => push({ name: 'play' })}>
          <span style={{ fontSize: 30 }} aria-hidden="true">
            {MODES.find((m) => m.id === session.mode)?.emoji}
          </span>
          <span style={{ flex: 1 }}>
            <b>{t.home.resume}</b>
            <span>{t.home.resumeSub(t.modes[session.mode].name, session.pos + 1)}</span>
          </span>
          <span aria-hidden="true">›</span>
        </button>
      )}

      {onlineAvailable() && (
        <>
          <h2 className="section-title">{t.home.online}</h2>
          <div className="big-choice">
            <button className="choice-card" onClick={() => push({ name: 'online', tab: 'create' })}>
              <span className="ico" aria-hidden="true">📡</span>
              <b>{t.home.createRoom}</b>
              <span>{t.home.onlineSub}</span>
            </button>
            <button className="choice-card" onClick={() => push({ name: 'online', tab: 'join' })}>
              <span className="ico" aria-hidden="true">📲</span>
              <b>{t.home.joinRoom}</b>
              <span>{t.online.codeHint}</span>
            </button>
          </div>
        </>
      )}

      <h2 className="section-title">
        {t.home.games} · {t.home.passPlaySub}
      </h2>
      <div className="mode-grid">
        {MODES.filter((m) => m.id !== 'custom').map((m, i) => (
          <div key={m.id} className={`tile-wrap${i < 2 ? ' wide' : ''}`}>
            <button
              className="mode-tile"
              style={{ ['--tile' as string]: m.color }}
              onClick={() => {
                sfx.tap();
                push({ name: 'setup', mode: m.id });
              }}
            >
              <span className="mode-emoji" aria-hidden="true">{m.emoji}</span>
              <span>
                <div className="mode-name">{t.modes[m.id].name}</div>
                <div className="mode-blurb">{t.modes[m.id].blurb}</div>
                {m.min > 0 && <div className="mode-meta">👥 {m.min}+</div>}
              </span>
            </button>
            <button className="tile-info" onClick={() => setRulesFor(m.id)} aria-label={t.rules.open(t.modes[m.id].name)}>
              i
            </button>
          </div>
        ))}
        <button className="mode-tile wide" style={{ ['--tile' as string]: '#AC8E68' }} onClick={() => push({ name: 'custom' })}>
          <span className="mode-emoji" aria-hidden="true">✍️</span>
          <span>
            <div className="mode-name">{t.home.customDeck}</div>
            <div className="mode-blurb">{t.home.customDeckSub(custom.length)}</div>
          </span>
        </button>
        <button className="mode-tile wide" style={{ ['--tile' as string]: '#3A3A3C' }} onClick={() => push({ name: 'classics' })}>
          <span className="mode-emoji" aria-hidden="true">📖</span>
          <span>
            <div className="mode-name">{t.rules.classics}</div>
            <div className="mode-blurb">{t.rules.classicsSub}</div>
          </span>
        </button>
      </div>

      {canInstall && (
        <>
          <h2 className="section-title">App</h2>
          <div className="group">
            <button className="cell" onClick={() => setInstall(true)}>
              <span className="cell-icon" style={{ background: 'var(--accent-grad)', color: '#fff' }}>
                <Share width={18} height={18} />
              </span>
              <span className="cell-main">
                <div className="cell-title">{t.home.install}</div>
                <div className="cell-sub">{t.home.installSub}</div>
              </span>
            </button>
          </div>
        </>
      )}

      <p className="footnote" style={{ textAlign: 'center', marginTop: 28 }}>
        {t.settings.responsible}
      </p>

      {rulesFor && <RulesSheet mode={rulesFor} onClose={() => setRulesFor(null)} />}

      {install && (
        <Sheet title={t.installHelp.title} onClose={() => setInstall(false)}>
          {isIOS() ? (
            <ol className="stack" style={{ paddingLeft: 22, margin: '8px 0 16px' }}>
              {t.installHelp.ios.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
          ) : (
            <div className="stack">
              <p>{t.installHelp.android}</p>
              {deferredInstall && (
                <button
                  className="btn btn-primary"
                  onClick={async () => {
                    await deferredInstall?.prompt();
                    deferredInstall = null;
                    setInstall(false);
                  }}
                >
                  {t.installHelp.installNow}
                </button>
              )}
            </div>
          )}
        </Sheet>
      )}
    </main>
  );
}
