import { Fragment, useEffect, useState } from 'react';
import { ModeIcon } from '../ui/ModeIcon';
import { useApp } from '../app-context';
import { APP_MODES, modeMeta, modesFor } from '../game/modes';
import { onlineAvailable } from '../online/transport';
import { Gear, RoomIcon, Users, Share } from '../ui/icons';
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
  const { t, push, players, session, room, back, appMode } = useApp();
  const appMeta = APP_MODES.find((m) => m.id === appMode)!;
  // Casino is a group game: every table is played in a room, each on their own phone
  const casino = appMode === 'casino';
  const inRoom = !!room && !room.current?.error;

  // order: Party Mix, Snusboksen, the rest — games that aren't ready yet last
  const all = modesFor(appMode);
  const first = ['mix', 'snus'].map((id) => all.find((m) => m.id === id)).filter((m): m is (typeof all)[number] => !!m);
  const ordered = [...first, ...all.filter((m) => !first.includes(m) && !m.soon)];
  // playable right now first, then (behind a thin divider) the ones that need the other setup, then "coming soon"
  const fits = (m: (typeof all)[number]) => (inRoom ? m.online : !m.onlineOnly);
  const games = [...ordered.filter(fits), ...ordered.filter((m) => !fits(m)), ...all.filter((m) => m.soon)];
  const dividerAt = (i: number) => {
    const m = games[i];
    const prev = games[i - 1];
    if (!prev) return null;
    if (m.soon && !prev.soon) return `⏳ ${t.home.soon}`;
    if (!m.soon && fits(prev) && !fits(m)) return inRoom ? `📱 ${t.home.onePhoneSection}` : `👥 ${t.home.groupSection}`;
    return null;
  };
  const [install, setInstall] = useState(false);
  const [rulesFor, setRulesFor] = useState<ModeId | null>(null);
  const [canInstall, setCanInstall] = useState(!isStandalone());

  useEffect(() => {
    const onInstalled = () => setCanInstall(false);
    window.addEventListener('appinstalled', onInstalled);
    return () => window.removeEventListener('appinstalled', onInstalled);
  }, []);

  const resumable = session && session.history.length > 0 && modeMeta(session.mode).app === appMode;

  return (
    <main className="screen">
      <div className="row" style={{ justifyContent: 'flex-end', minHeight: 44 }}>
        <button className="nav-btn" style={{ marginRight: 'auto', marginLeft: -8 }} onClick={back}>
          ‹ {t.start.modes}
        </button>
        {inRoom && (
          <button className="chip-btn room-chip" onClick={() => push({ name: 'room' })} aria-label={t.online.lobby}>
            📡 {room.code}
          </button>
        )}
        {/* one-phone players don't matter while you are in a group */}
        {!inRoom && (
          <button className="chip-btn" onClick={() => push({ name: 'players' })}>
            <Users width={18} height={18} />
            {t.home.playersChip(players.length)}
          </button>
        )}
        <button className="icon-btn" onClick={() => push({ name: 'settings' })} aria-label={t.common.settings}>
          <Gear />
        </button>
      </div>

      <div className="hero">
        <span className="hero-logo mode-logo" style={{ ['--tile' as string]: appMeta.color }} aria-hidden="true">
          {appMeta.emoji}
        </span>
        <div>
          <h1 className="brand">{t.start[appMode].name}</h1>
          <div className="brand-sub">{t.start[appMode].sub}</div>
        </div>
      </div>


      {resumable && (
        <button className="resume" onClick={() => push({ name: 'play' })}>
          <span style={{ fontSize: 30 }} aria-hidden="true">
            <ModeIcon id={session.mode} />
          </span>
          <span style={{ flex: 1 }}>
            <b>{t.home.resume}</b>
            <span>{t.home.resumeSub(t.modes[session.mode].name, session.pos + 1)}</span>
          </span>
          <span aria-hidden="true">›</span>
        </button>
      )}

      {appMode === 'jul' && (
        <div className="xmas-lights" aria-hidden="true">
          {['#e74c3c', '#e8c25a', '#2ecc71', '#5dade2', '#e74c3c', '#e8c25a', '#2ecc71', '#5dade2', '#e74c3c', '#e8c25a'].map((c, i) => (
            <i key={i} style={{ ['--c' as string]: c, ['--d' as string]: `${(i % 4) * 0.8}s` }} />
          ))}
        </div>
      )}

      {appMode === 'casino' && <div className="banner casino-banner">🪙 {t.casino.intro}</div>}

      {onlineAvailable() && !inRoom && (appMode === 'fest' || appMode === 'casino') && (
        <>
          <h2 className="section-title">{t.home.online}</h2>
          <div className="big-choice">
            <button className="choice-card" onClick={() => push({ name: 'online', tab: 'create' })}>
              <RoomIcon kind="create" />
              <b>{t.home.createRoom}</b>
              <span>{t.home.onlineSub}</span>
            </button>
            <button className="choice-card" onClick={() => push({ name: 'online', tab: 'join' })}>
              <RoomIcon kind="join" />
              <b>{t.home.joinRoom}</b>
              <span>{t.online.codeHint}</span>
            </button>
          </div>
        </>
      )}

      {games.length > 0 && (
      <h2 className="section-title">
        {casino ? t.home.casinoTables : inRoom ? t.home.gamesInGroup : `${t.home.games} · ${t.home.passPlaySub}`}
      </h2>
      )}
      <div className="mode-grid">
        {appMode === 'fest' && (
          <button className="mode-tile wide classics-tile" style={{ ['--tile' as string]: '#48484A' }} onClick={() => push({ name: 'classics' })}>
            <span className="mode-emoji" aria-hidden="true">📖</span>
            <span>
              <div className="mode-name">{t.rules.classics}</div>
              <div className="mode-blurb">{t.rules.classicsSub}</div>
            </span>
          </button>
        )}
        {games.map((m, i) => {
          // in a group: one-phone games are dimmed; not in a group: group-only games are dimmed
          const needsGroup = !!m.onlineOnly && !inRoom;
          const onePhone = inRoom && !m.online && !m.soon;
          const wide = appMode === 'fest' ? m.id === 'mix' : i === 0;
          const divider = dividerAt(i);
          return (
          <Fragment key={m.id}>
          {divider && (
            <div className="grid-divider" role="separator">
              <span>{divider}</span>
            </div>
          )}
          <div className={`tile-wrap${wide ? ' wide' : ''}${m.soon ? ' soon' : ''}${needsGroup || onePhone ? ' dim' : ''}`}>
            <button
              className="mode-tile"
              style={{ ['--tile' as string]: m.color }}
              onClick={() => {
                sfx.tap();
                // not playable yet: show how to play it with real cards
                if (m.soon) {
                  setRulesFor(m.id);
                  return;
                }
                if (inRoom && m.online) {
                  // in a group: the host picks this game, everyone goes to the lobby
                  if (room.isHost) room.setOptions({ mode: m.id });
                  push({ name: 'room' });
                } else if (m.onlineOnly) push({ name: 'online', tab: 'create', mode: m.id }); // needs a group: make one
                else push({ name: 'setup', mode: m.id });
              }}
            >
              <span className="mode-emoji" aria-hidden="true"><ModeIcon id={m.id} /></span>
              <span>
                <div className="mode-name">{t.modes[m.id].name}</div>
                <div className="mode-blurb">{t.modes[m.id].blurb}</div>
                {m.soon ? (
                  <div className="soon-badge">⏳ {t.home.soon}</div>
                ) : needsGroup ? (
                  <div className="soon-badge">👥 {t.home.needsGroup}</div>
                ) : onePhone ? (
                  <div className="soon-badge">📱 {t.home.onePhoneOnly}</div>
                ) : (
                  m.min > 0 && <div className="mode-meta">👥 {m.min}+</div>
                )}
              </span>
            </button>
            <button className="tile-info" onClick={() => setRulesFor(m.id)} aria-label={t.rules.open(t.modes[m.id].name)}>
              i
            </button>
          </div>
          </Fragment>
          );
        })}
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

/* ------------------------------ Start: choose a mode ------------------------------ */

export function StartScreen() {
  const { t, push, setAppMode } = useApp();
  return (
    <main className="screen start">
      <div className="row" style={{ justifyContent: 'flex-end', minHeight: 44 }}>
        <button className="icon-btn" onClick={() => push({ name: 'settings' })} aria-label={t.common.settings}>
          <Gear />
        </button>
      </div>
      <div className="start-hero">
        <img className="start-logo" src="./icons/icon-192.png" alt="" width={112} height={112} />
        <h1 className="brand wordmark" style={{ fontSize: 40 }}>{t.appName}</h1>
        <div className="brand-tagline">{t.tagline}</div>
        <div className="brand-sub">{t.start.title}</div>
      </div>
      <div className="stack" style={{ gap: 14 }}>
        {APP_MODES.map((m, i) => (
          <button
            key={m.id}
            className={`app-mode deal-in mode-${m.id}`}
            style={{ ['--tile' as string]: m.color, ['--i' as string]: i * 2 }}
            onClick={() => {
              sfx.success();
              setAppMode(m.id);
              push({ name: 'home' });
            }}
          >
            <span className="app-mode-emoji" aria-hidden="true">{m.emoji}</span>
            <span style={{ flex: 1 }}>
              <span className="app-mode-name">{t.start[m.id].name}</span>
              <span className="app-mode-sub">{t.start[m.id].sub}</span>
            </span>
            <span className="app-mode-go" aria-hidden="true">›</span>
          </button>
        ))}
        <p className="footnote" style={{ textAlign: 'center' }}>{t.start.more}</p>
      </div>
      <div className="spacer" />
      <p className="footnote" style={{ textAlign: 'center', marginTop: 24 }}>{t.settings.responsible}</p>
    </main>
  );
}
