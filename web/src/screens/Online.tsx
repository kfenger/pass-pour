import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ModeIcon } from '../ui/ModeIcon';
import qrcode from 'qrcode-generator';
import { useApp, useBackHandler } from '../app-context';
import { APP_MODES, MODES, PLAYER_COLORS, modeMeta } from '../game/modes';
import { ROOM_CODE_RE, randInt, cryptoRng, roomCode, uid } from '../game/random';
import { MAX_CARD, MAX_NAME, cleanCard, cleanName } from '../sanitize';
import { loadOnlineName, saveOnlineName } from '../store';
import { RoomSession, type RoomError, type RoomSnapshot } from '../online/room';
import { onlineAvailable } from '../online/transport';
import { CardView } from '../ui/CardView';
import { TableView } from './TableGames';
import { boardAnimMs } from '../game/board';
import { miniOptions } from '../game/minigames';
import { RulesSheet } from '../ui/RulesSheet';
import type { AppMode, ModeId } from '../game/types';
import { DrinkOverlay, type DrinkItem } from '../ui/fx';
import { Avatar, NavBar, Segmented, Switch, useWakeLock } from '../ui/kit';
import { Close, Copy, Gear, RoomIcon, Share } from '../ui/icons';
import { sfx } from '../feedback';
import { LevelNote, LevelPicker } from '../ui/Level';

/* ------------------------------ Create / join ------------------------------ */

export function OnlineStart() {
  const { t, route, replace, setRoom, settings, room, appMode } = useApp();
  const tab = route.name === 'online' ? route.tab : 'join';
  const [mode, setMode] = useState<'create' | 'join'>(tab);
  const [name, setName] = useState(loadOnlineName);
  const [code, setCode] = useState(route.name === 'online' ? (route.code ?? '') : '');
  const pin = route.name === 'online' ? route.pin : undefined;
  const linkCode = route.name === 'online' ? route.code : undefined;

  if (!onlineAvailable()) {
    return (
      <main className="screen">
        <NavBar />
        <h1 className="large-title">{t.online.title}</h1>
        <div className="banner">{t.online.unavailable}</div>
      </main>
    );
  }

  const cleanCode = code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const nameOk = !!cleanName(name);
  const canSubmit = nameOk && (mode === 'create' || ROOM_CODE_RE.test(cleanCode));

  const submit = () => {
    if (!canSubmit) return;
    const n = cleanName(name);
    saveOnlineName(n);
    room?.leave();
    const me = { id: uid(), name: n, color: randInt(cryptoRng, PLAYER_COLORS.length) };
    const session =
      mode === 'create'
        ? new RoomSession({
            code: roomCode(),
            me,
            role: 'host',
            settings: { level: settings.level, drink: settings.drink, lang: settings.lang, mode: (route.name === 'online' ? route.mode : undefined) ?? MODES.find((m) => m.online && m.app === appMode)?.id, scale: settings.penaltyScale },
          })
        : new RoomSession({ code: cleanCode, me, role: 'guest', hostPin: cleanCode === linkCode ? pin : undefined });
    setRoom(session);
    sfx.success();
    replace({ name: 'room' });
  };

  return (
    <main className="screen">
      <NavBar />
      <h1 className="large-title">{t.online.title}</h1>
      <p className="subtitle">{t.home.onlineSub}</p>
      <Segmented
        label={t.online.title}
        value={mode}
        options={[
          { value: 'create', label: <span className="seg-ico"><RoomIcon kind="create" />{t.home.createRoom}</span> },
          { value: 'join', label: <span className="seg-ico"><RoomIcon kind="join" />{t.home.joinRoom}</span> },
        ]}
        onChange={setMode}
        large
      />
      <form
        className="join-form"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        {mode === 'join' && (
          <div className="field">
            <label className="field-label" htmlFor="on-code">
              {t.online.code}
            </label>
            <CodeInput id="on-code" value={cleanCode} onChange={setCode} describedBy="code-hint" />
            <p className="field-hint" id="code-hint">
              {t.online.codeHint}
            </p>
          </div>
        )}
        <div className="field">
          <label className="field-label" htmlFor="on-name">
            {t.online.yourName}
          </label>
          <input
            id="on-name"
            className="big-field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={MAX_NAME}
            autoComplete="nickname"
            autoCapitalize="words"
            enterKeyHint="go"
            placeholder={t.players.placeholder}
          />
        </div>
        <button className="btn btn-primary btn-large" type="submit" disabled={!canSubmit}>
          {mode === 'create' ? t.online.create : t.online.join}
        </button>
      </form>
    </main>
  );
}

/**
 * Six big boxes for the room code. One real (transparent) input sits on top,
 * so typing, pasting and the phone keyboard all work normally.
 */
function CodeInput({ id, value, onChange, describedBy }: { id: string; value: string; onChange: (v: string) => void; describedBy?: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <div className={`code-boxes${focused ? ' focused' : ''}`}>
      {Array.from({ length: 6 }, (_, i) => (
        <span key={i} className={`code-box${value[i] ? ' filled' : ''}${focused && i === Math.min(value.length, 5) ? ' active' : ''}`} aria-hidden="true">
          {value[i] ?? ''}
        </span>
      ))}
      <input
        id={id}
        className="code-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        maxLength={12}
        inputMode="text"
        autoCapitalize="characters"
        autoComplete="one-time-code"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="next"
        aria-describedby={describedBy}
      />
    </div>
  );
}

/* ------------------------------ Room ------------------------------ */

function useRoomSnapshot(room: RoomSession | null): RoomSnapshot | null {
  return useSyncExternalStore(
    (cb) => (room ? room.subscribe(cb) : () => undefined),
    () => room?.current ?? null,
  );
}

const themedFor = new WeakMap<RoomSession, ModeId>();

export function RoomScreen() {
  const { t, room, setRoom, goHome, confirm, setAppMode } = useApp();
  const snap = useRoomSnapshot(room);
  useWakeLock();
  // the whole group wears the background of the game the host picked
  // (only when the game changes, so coming back from settings keeps the tab the host was browsing)
  const roomMode = snap?.state?.mode;
  useEffect(() => {
    if (!room || !roomMode || themedFor.get(room) === roomMode) return;
    themedFor.set(room, roomMode);
    setAppMode(modeMeta(roomMode).app);
  }, [room, roomMode, setAppMode]);

  const leave = async () => {
    if (snap?.error || (await confirm({ title: t.online.leave, body: t.online.leaveConfirm, ok: t.online.leave, destructive: true }))) {
      room?.leave();
      setRoom(null);
      // back to the game list of the mode the lobby was showing
      goHome();
    }
  };

  if (!room || !snap) return null;

  if (snap.error) return <RoomErrorView error={snap.error} onExit={leave} />;

  const st = snap.state;
  const joined = st?.players.some((p) => p.id === snap.myId);
  if (!st || !joined) {
    return (
      <main className="gate">
        <div className="bomb ticking" style={{ fontSize: 72 }} aria-hidden="true">
          📡
        </div>
        <h1 className="large-title">{t.online.connecting}</h1>
        <p className="code-display" style={{ fontSize: 28 }}>{room.code}</p>
        <button className="btn btn-secondary" style={{ maxWidth: 300 }} onClick={leave}>
          {t.common.cancel}
        </button>
      </main>
    );
  }

  return (
    <>
      {st.phase === 'lobby' ? <Lobby room={room} snap={snap} onLeave={leave} /> : <OnlineGame room={room} snap={snap} onLeave={leave} />}
      <AlertWatcher snap={snap} />
    </>
  );
}

/**
 * Watches the room's drink alerts. If it's you, your phone shows a big
 * "DRINK!" overlay and vibrates; otherwise you get a small note.
 */
function AlertWatcher({ snap }: { snap: RoomSnapshot }) {
  const { t, toast } = useApp();
  const st = snap.state!;
  const seen = useRef<number | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [mine, setMine] = useState<DrinkItem[] | null>(null);
  useEffect(() => {
    const alerts = st.alerts;
    const max = alerts.reduce((m, a) => Math.max(m, a.seq), 0);
    if (seen.current === null) {
      seen.current = max; // don't replay old alerts when joining
      return;
    }
    const fresh = alerts.filter((a) => a.seq > (seen.current ?? 0));
    if (!fresh.length) return;
    seen.current = max;
    const name = (id: string) => st.players.find((p) => p.id === id)?.name ?? '';
    const forMe = fresh.filter((a) => a.id === snap.myId);
    const others = fresh.filter((a) => a.id !== snap.myId);
    // Let the game's own animation play first. Later room updates must not
    // cancel this (they arrive several times a second), so it isn't cleared
    // on re-render — only when the screen goes away.
    const id = setTimeout(() => {
      if (forMe.length) setMine([{ name: name(snap.myId), n: forMe.reduce((s, a) => s + a.n, 0), chug: forMe.some((a) => a.chug) }]);
      else if (others.length) toast(`🍺 ${others.map((a) => `${name(a.id)} ${a.chug ? t.fx.chugShort : t.penalty(st.drink, a.n)}`).join(' · ')}`);
    }, st.mini?.kind === 'board' ? boardAnimMs(st.mini) : 800);
    timers.current.push(id);
  }, [st.alerts]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  return mine ? <DrinkOverlay items={mine} personal onDone={() => setMine(null)} /> : null;
}

function RoomErrorView({ error, onExit }: { error: RoomError; onExit: () => void }) {
  const { t } = useApp();
  useBackHandler(onExit);
  const msg: Record<RoomError, string> = {
    notFound: t.online.notFound,
    kicked: t.online.kicked,
    hostLeft: t.online.hostLeft,
    locked: t.online.full,
    full: t.online.full,
    connection: t.online.error,
  };
  return (
    <main className="gate">
      <div style={{ fontSize: 72 }} aria-hidden="true">
        😕
      </div>
      <p style={{ color: 'var(--text)', fontSize: 18 }}>{msg[error]}</p>
      <button className="btn btn-primary" style={{ maxWidth: 300 }} onClick={onExit}>
        {t.game.home}
      </button>
    </main>
  );
}

function QrCode({ text }: { text: string }) {
  const path = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount();
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    return { d, n };
  }, [text]);
  return (
    <div className="qr">
      <svg viewBox={`0 0 ${path.n} ${path.n}`} shapeRendering="crispEdges" role="img" aria-label="QR">
        <path d={path.d} fill="#000" />
      </svg>
    </div>
  );
}

function Invite({ room }: { room: RoomSession }) {
  const { t, toast } = useApp();
  const [fp, setFp] = useState<string | null>(null);
  useEffect(() => {
    void room.hostFingerprint().then(setFp);
  }, [room]);
  const link = `${location.origin}${location.pathname}${location.search}#/join/${room.code}${fp ? `/${fp}` : ''}`;
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: t.appName, text: t.online.shareText(room.code), url: link });
      else {
        await navigator.clipboard.writeText(link);
        toast(t.common.copied);
      }
    } catch {
      /* cancelled */
    }
  };
  return (
    <div className="invite">
      <div style={{ textAlign: 'center' }}>
        <div className="cell-sub">{t.online.code}</div>
        <div className="code-display" aria-label={room.code.split('').join(' ')}>
          {room.code}
        </div>
      </div>
      <QrCode text={link} />
      <p className="footnote" style={{ textAlign: 'center', margin: 0 }}>
        {t.online.inviteSub}
      </p>
      <div className="row">
        <button
          className="btn btn-secondary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              toast(t.common.copied);
            } catch {
              /* blocked */
            }
          }}
        >
          <Copy width={18} height={18} /> {t.common.copy}
        </button>
        <button className="btn btn-tinted" onClick={share}>
          <Share width={18} height={18} /> {t.common.share}
        </button>
      </div>
    </div>
  );
}

/** Own cards, step 1: everyone writes cards on their own phone, nobody sees who wrote what. */
function OwnCardsWriting({ room, host, count }: { room: RoomSession; host: boolean; count: number }) {
  const { t } = useApp();
  return (
    <div className="stack own-write" style={{ gap: 14 }}>
      <div className="own-write-head">
        <div className="own-write-count" aria-live="polite">
          <b key={count}>{count}</b>
          <span>{t.online.cardsInDeck}</span>
        </div>
        <p>🕶️ {t.online.addCardAnon}</p>
      </div>
      <AddCard room={room} />
      <div className="spacer" />
      {host ? (
        <button
          className="btn btn-primary"
          disabled={count === 0}
          onClick={() => {
            sfx.card();
            room.next();
          }}
        >
          {count === 0 ? t.online.needCards : t.online.dealCards(count)}
        </button>
      ) : (
        <p className="footnote" style={{ textAlign: 'center' }}>{t.online.hostDeals}</p>
      )}
    </div>
  );
}

function AddCard({ room }: { room: RoomSession }) {
  const { t, toast } = useApp();
  const [text, setText] = useState('');
  return (
    <form
      className="row"
      onSubmit={(e) => {
        e.preventDefault();
        if (room.addCard(text)) {
          setText('');
          toast(t.online.addCardSent);
        }
      }}
    >
      <input className="text-field" value={text} onChange={(e) => setText(e.target.value)} maxLength={MAX_CARD} placeholder={t.online.addCard} aria-label={t.online.addCard} />
      <button className="btn btn-tinted" style={{ width: 'auto' }} type="submit" disabled={!cleanCard(text)}>
        {t.common.add}
      </button>
    </form>
  );
}

function Lobby({ room, snap, onLeave }: { room: RoomSession; snap: RoomSnapshot; onLeave: () => void }) {
  const { t, settings, appMode, setAppMode, push } = useApp();
  const st = snap.state!;
  const host = snap.isHost;
  const [rulesFor, setRulesFor] = useState<ModeId | null>(null);
  // one group works across modes: Party games and Casino tables in the same room
  // Julebord is listed too: its games are one-phone only, so they show the leave-group warning
  const groups = APP_MODES.filter((a) => MODES.some((m) => !m.soon && m.app === a.id));
  const [tab, setTab] = useState<AppMode>(() => (groups.some((g) => g.id === appMode) ? appMode : modeMeta(st.mode).app));
  useBackHandler(onLeave); // swiping back = "Leave group" (the lobby is the bottom of a group)
  // the host's background follows the mode being browsed
  useEffect(() => setAppMode(tab), [tab, setAppMode]);
  const onlineModes = MODES.filter((m) => m.online && m.app === tab);
  const offline = MODES.filter((m) => !m.online && !m.soon && m.app === tab);
  const [blocked, setBlocked] = useState<ModeId | null>(null);
  const short = Math.max(0, modeMeta(st.mode).min - st.players.length);
  // warnings belong to the mode you're looking at: switching mode clears them
  useEffect(() => setBlocked(null), [tab]);
  const pickedHere = modeMeta(st.mode).app === tab;

  return (
    <main className="screen">
      {/* in a group the lobby is home: no way back to the modes without leaving the group */}
      <NavBar
        left={
          <button className="leave-chip" onClick={onLeave}>
            🚪 {t.online.leaveGroup}
          </button>
        }
        title={t.online.lobby}
        right={
          <button className="icon-btn" onClick={() => push({ name: 'settings' })} aria-label={t.common.settings}>
            <Gear />
          </button>
        }
      />
      {snap.hostSlow && <div className="banner">{t.online.connecting}</div>}

      {host ? <Invite room={room} /> : (
        <div className="invite" style={{ textAlign: 'center' }}>
          <div className="code-display">{room.code}</div>
          <div style={{ fontSize: 40 }} aria-hidden="true"><ModeIcon id={st.mode} /></div>
          <b>{t.modes[st.mode].name}</b>
          {modeMeta(st.mode).app !== 'casino' && (
            <>
              {modeMeta(st.mode).app !== 'board' && <LevelNote value={st.level} readOnly />}
              <div className="level-note">🍺 {t.penaltyScale.title}: <b>{t.penaltyScale.options[st.scale - 1]}</b></div>
            </>
          )}
          <button className="btn btn-secondary btn-small" style={{ alignSelf: 'center' }} onClick={() => setRulesFor(st.mode)}>
            ⓘ {t.rules.title}
          </button>
          <p className="footnote" style={{ margin: 0 }}>{t.online.waiting}</p>
        </div>
      )}

      <h2 className="section-title">
        {t.common.players} · {t.online.players(st.players.length)}
      </h2>
      <div className="group">
        {st.players.map((p) => (
          <div className="cell" key={p.id}>
            <Avatar name={p.name} color={p.color} />
            <span className="cell-main">
              <div className="cell-title">{p.name}</div>
              {(p.id === st.hostId || p.id === snap.myId) && (
                <div className="cell-sub">
                  {[p.id === st.hostId ? t.common.host : null, p.id === snap.myId ? t.common.you : null].filter(Boolean).join(' · ')}
                </div>
              )}
            </span>
            {host && p.id !== snap.myId && (
              <button className="btn btn-danger btn-small" onClick={() => room.kick(p.id)}>
                {t.online.kick}
              </button>
            )}
          </div>
        ))}
        {host && (
          <div className="cell">
            <span className="cell-icon" style={{ background: '#8E8E93', color: '#fff' }}>🔒</span>
            <span className="cell-main">
              <div className="cell-title">{t.online.lock}</div>
              {st.locked && <div className="cell-sub">{t.online.locked}</div>}
            </span>
            <Switch label={t.online.lock} checked={st.locked} onChange={(locked) => room.setOptions({ locked })} />
          </div>
        )}
      </div>

      {host && modeMeta(st.mode).app !== 'casino' && (
        <>
          {modeMeta(st.mode).app !== 'board' && (
            <>
              <h2 className="section-title">{t.setup.intensity}</h2>
              <LevelPicker value={st.level} onChange={(level) => room.setOptions({ level })} />
            </>
          )}
          <h2 className="section-title">🍺 {t.penaltyScale.title}</h2>
          <Segmented<1 | 2 | 3>
            label={t.penaltyScale.title}
            value={st.scale}
            options={([1, 2, 3] as const).map((v, i) => ({ value: v, label: t.penaltyScale.options[i] }))}
            onChange={(scale) => room.setOptions({ scale })}
          />
          <p className="footnote">{t.penaltyScale.roomNote}</p>
        </>
      )}

      {host && (
        <>
          {groups.length > 1 && <h2 className="section-title">{t.online.chooseMode}</h2>}
          {groups.length > 1 && (
            // the three modes as big, clear cards: colour, emoji, name and how many games play in a group
            <div className="lobby-modes" role="group" aria-label={t.online.chooseMode}>
              {groups.map((g) => {
                const n = MODES.filter((m) => m.online && m.app === g.id).length;
                return (
                  <button
                    key={g.id}
                    className={`lobby-mode lm-${g.id}`}
                    style={{ ['--tile' as string]: g.color }}
                    aria-pressed={tab === g.id}
                    onClick={() => setTab(g.id)}
                  >
                    <span className="lobby-mode-emoji" aria-hidden="true">{g.emoji}</span>
                    <b>{t.start[g.id].name}</b>
                    <small>{n > 0 ? t.online.groupGames(n) : `📱 ${t.home.onePhoneOnly}`}</small>
                  </button>
                );
              })}
            </div>
          )}
          <h2 className="section-title">{t.online.chooseGame}</h2>
          {onlineModes.length === 0 && <p className="footnote">📱 {t.online.onePhoneTab}</p>}
          <div className="mode-grid lobby-games">
            {onlineModes.map((m) => (
              <div key={m.id} className={`tile-wrap${st.mode === m.id ? ' picked' : ''}`}>
                {st.mode === m.id && <span className="picked-badge">✓ {t.online.pickedGame}</span>}
                <button
                  className="mode-tile"
                  style={{ ['--tile' as string]: m.color, minHeight: 96 }}
                  aria-pressed={st.mode === m.id}
                  onClick={() => {
                    setBlocked(null);
                    room.setOptions({ mode: m.id });
                  }}
                >
                  <span className="mode-emoji" style={{ fontSize: 26 }} aria-hidden="true"><ModeIcon id={m.id} /></span>
                  <div className="mode-name" style={{ fontSize: 16 }}>{t.modes[m.id].name}</div>
                  {m.min > 1 && (
                    <div className={`mode-meta${st.players.length < m.min ? ' short' : ''}`}>
                      👥 {st.players.length < m.min ? t.online.needMore(m.min - st.players.length) : `${m.min}+`}
                    </div>
                  )}
                </button>
                <button className="tile-info" onClick={() => setRulesFor(m.id)} aria-label={t.rules.open(t.modes[m.id].name)}>
                  i
                </button>
              </div>
            ))}
            {offline.length > 0 && onlineModes.length > 0 && (
              <div className="grid-divider" role="separator">
                <span>📱 {t.home.onePhoneSection}</span>
              </div>
            )}
            {offline.map((m) => (
              // one-phone games can't run in a group: shown, but not startable
              <div key={m.id} className="tile-wrap dim">
                <button className="mode-tile" style={{ ['--tile' as string]: m.color, minHeight: 96 }} onClick={() => setBlocked(m.id)}>
                  <span className="mode-emoji" style={{ fontSize: 26 }} aria-hidden="true"><ModeIcon id={m.id} /></span>
                  <div className="mode-name" style={{ fontSize: 16 }}>{t.modes[m.id].name}</div>
                  <div className="soon-badge">🚪 {t.online.leaveToPlay}</div>
                </button>
              </div>
            ))}
          </div>
          {blocked && (
            <div className="banner warn-banner" role="alert">
              <b>{t.modes[blocked].name}</b>: {t.online.onePhoneWhy}
              <div className="row" style={{ gap: 8, marginTop: 8 }}>
                <button className="btn btn-secondary btn-small" onClick={() => setBlocked(null)}>
                  {t.common.cancel}
                </button>
                <button className="btn btn-danger btn-small" onClick={onLeave}>
                  🚪 {t.online.leaveGroup}
                </button>
              </div>
            </div>
          )}
          <div className="spacer" />
          {short > 0 && pickedHere && (
            <div className="banner warn-banner" role="alert">
              ⚠️ {t.online.tooFew(t.modes[st.mode].name, modeMeta(st.mode).min, st.players.length)}
            </div>
          )}
          <button
            className="btn btn-primary"
            style={{ marginTop: 26 }}
            disabled={st.players.length < modeMeta(st.mode).min}
            onClick={() => {
              sfx.success();
              // cards are drawn in the host's language
              room.setOptions({ lang: settings.lang, drink: settings.drink });
              room.start(st.mode, miniOptions(settings));
            }}
          >
            {short > 0 ? t.online.waitingMore(short) : `${t.online.start} · ${t.modes[st.mode].name}`}
          </button>
        </>
      )}
      {rulesFor && <RulesSheet mode={rulesFor} onClose={() => setRulesFor(null)} />}
    </main>
  );
}

function OnlineGame({ room, snap, onLeave }: { room: RoomSession; snap: RoomSnapshot; onLeave: () => void }) {
  const { t, confirm } = useApp();
  const st = snap.state!;
  const host = snap.isHost;
  // the host never leaves the group by closing a game — everyone goes back to the lobby
  const endGame = async () => {
    if (await confirm({ title: t.online.endToLobby, body: t.online.endConfirm, ok: t.online.endToLobby })) room.backToLobby();
  };
  const [rules, setRules] = useState(false);
  const [override, setOverride] = useState(false);
  useBackHandler(host ? endGame : onLeave); // swiping back = the ✕ button
  const card = st.card;
  const myVote = st.votes[snap.myId];
  const voters = Object.keys(st.votes).length;

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const v of Object.values(st.votes)) c[v] = (c[v] ?? 0) + 1;
    return c;
  }, [st.votes]);

  const top = Math.max(0, ...st.players.map((p) => counts[p.id] ?? 0));
  let extra: React.ReactNode = null;
  if (card?.kind === 'most-likely') {
    extra = (
      <div className="stack" style={{ gap: 8 }}>
        <div className="vote-grid">
          {st.players.map((p) => (
            <button
              key={p.id}
              className={`card-btn${myVote === p.id ? ' selected' : ''}`}
              style={st.revealed ? { pointerEvents: 'none', ...(top > 0 && counts[p.id] === top ? { background: '#fff', boxShadow: '0 0 0 3px #FFD60A' } : { opacity: 0.75 }) } : undefined}
              aria-disabled={st.revealed}
              onClick={() => {
                sfx.tap();
                room.vote(p.id);
              }}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
              {st.revealed && <b>{top > 0 && counts[p.id] === top ? '🍻 ' : ''}{counts[p.id] ?? 0}</b>}
            </button>
          ))}
        </div>
        <div className="card-foot">{st.revealed ? t.online.results : t.online.votes(voters, st.players.length)}</div>
      </div>
    );
  } else if (card?.kind === 'wyr') {
    extra = <div className="card-foot">{st.revealed ? t.online.results : t.online.votes(voters, st.players.length)}</div>;
  } else if (card?.kind === 'td-turn' && st.turnId !== snap.myId && !host) {
    extra = <div className="card-foot">{t.online.waitingFor(card.player)}</div>;
  }

  const canChooseTD = card?.kind === 'td-turn' && (st.turnId === snap.myId || host);
  const voting = (card?.kind === 'most-likely' || card?.kind === 'wyr') && !st.revealed;

  return (
    <div className="game">
      <div className="game-top">
        <button className="icon-btn" onClick={host ? endGame : onLeave} aria-label={host ? t.online.endToLobby : t.online.leave}>
          <Close />
        </button>
        <div className="title">
          <span aria-hidden="true"><ModeIcon id={st.mode} /></span>
          <span>
            {t.modes[st.mode].name} · {room.code}
            {st.scale > 1 && <span className="scale-chip">🍺 {st.scale}x</span>}
          </span>
        </div>
        <button className="icon-btn" onClick={() => setRules(true)} aria-label={t.rules.open(t.modes[st.mode].name)} style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic', fontWeight: 800 }}>
          i
        </button>
      </div>
      {snap.hostSlow && <div className="banner">{t.online.connecting}</div>}
      {st.rules.length > 0 && (
        <div className="rules-bar">
          {st.rules.map((r, i) => (
            <span className="rule-chip" key={i}>
              📜 {r}
            </span>
          ))}
        </div>
      )}
      {st.mini ? (
        <>
          <TableView
            pub={st.mini}
            players={st.players}
            me={snap.myId}
            isHost={host}
            online
            override={host && override}
            act={(x) => room.act(x, host && override)}
            holes={st.mini.kind === 'poker' && snap.holes?.hand === st.mini.hands ? snap.holes.cards : null}
          />
          {host && (
            <div className="row" style={{ justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button className="override-chip" aria-pressed={override} onClick={() => setOverride(!override)}>
                🛠 {override ? t.online.overrideOn : t.online.override}
              </button>
              <button className="override-chip" onClick={() => room.backToLobby()}>
                {t.online.endToLobby}
              </button>
            </div>
          )}
        </>
      ) : st.mode === 'custom' && !card ? (
        <OwnCardsWriting room={room} host={host} count={st.customCount} />
      ) : (
        <>
      <div className="card-area">
        {card && (
          <CardView
            card={card}
            t={t}
            drink={st.drink}
            scale={st.scale}
            animKey={st.cardNo}
            online
            onSwipe={host ? (d) => d === 1 && room.next() : undefined}
            onTruthOrDare={canChooseTD ? (c) => room.chooseTruthOrDare(c) : undefined}
            wyr={
              card.kind === 'wyr'
                ? {
                    selected: myVote === 'a' || myVote === 'b' ? myVote : undefined,
                    counts: st.revealed ? { a: counts.a ?? 0, b: counts.b ?? 0 } : undefined,
                    onPick: st.revealed ? undefined : (c) => room.vote(c),
                  }
                : undefined
            }
            extra={extra}
          />
        )}
      </div>
      {host ? (
        <div className="stack" style={{ gap: 8 }}>
          <div className="game-bottom">
            <button className="btn btn-secondary" style={{ flex: '0 0 auto', width: 'auto' }} onClick={() => room.backToLobby()}>
              {t.online.endToLobby}
            </button>
            {voting ? (
              <button className="btn btn-primary" onClick={() => room.reveal()}>
                {t.online.revealVotes}
              </button>
            ) : (
              <button
                className="btn btn-primary"
                onClick={() => {
                  sfx.card();
                  room.next();
                }}
              >
                {t.common.next}
              </button>
            )}
          </div>
        </div>
      ) : (
        <p className="hint">{voting && !myVote ? `👆 ${t.online.vote}` : t.online.hostFlips}</p>
      )}
        </>
      )}
      {rules && <RulesSheet mode={st.mode} onClose={() => setRules(false)} />}
    </div>
  );
}
