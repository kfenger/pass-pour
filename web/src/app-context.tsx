import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppMode, ModeId, Player, Session, Settings } from './game/types';
import { scaleSips } from './game/engine';
import { JUL } from './content/jul';
import { STRINGS, type Strings, PACKS } from './i18n';
import * as store from './store';
import { configureFeedback } from './feedback';
import type { DrawCtx } from './game/engine';
import type { RoomSession } from './online/room';
import { ROOM_CODE_RE } from './game/random';

export type Route =
  | { name: 'start' }
  | { name: 'home' }
  | { name: 'players'; then?: ModeId }
  | { name: 'setup'; mode: ModeId }
  | { name: 'play' }
  | { name: 'summary' }
  | { name: 'settings' }
  | { name: 'custom' }
  | { name: 'classics' }
  | { name: 'online'; tab: 'create' | 'join'; code?: string; pin?: string; mode?: ModeId }
  | { name: 'room' };

interface ConfirmOpts {
  title: string;
  body?: string;
  ok?: string;
  cancel?: string;
  destructive?: boolean;
}

interface AppValue {
  t: Strings;
  settings: Settings;
  setSettings: (patch: Partial<Settings>) => void;
  players: Player[];
  setPlayers: (p: Player[]) => void;
  custom: string[];
  setCustom: (c: string[]) => void;
  session: Session | null;
  setSession: (s: Session | null) => void;
  route: Route;
  push: (r: Route) => void;
  replace: (r: Route) => void;
  back: () => void;
  goHome: () => void;
  confirm: (o: ConfirmOpts) => Promise<boolean>;
  toast: (text: string) => void;
  drawCtx: () => DrawCtx;
  room: RoomSession | null;
  setRoom: (r: RoomSession | null) => void;
  ageOk: 'drinks' | null;
  setAgeOk: (v: 'drinks') => void;
  /** the start-screen mode the player picked (Fest, Christmas, Casino) */
  appMode: AppMode;
  setAppMode: (m: AppMode) => void;
  /** casino chips on this phone, carried over between casino games */
  chips: Record<string, number>;
  setChips: (c: Record<string, number>) => void;
}

const Ctx = createContext<AppValue | null>(null);
let historySeeded = false;

export function useApp(): AppValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp outside provider');
  return v;
}

/** Deep link: #/join/ABC123 or #/join/ABC123/<hostKeyFingerprint> */
/** The app opens straight in Fest; ‹ Modes leads to the mode chooser. */
function initialRoutes(): Route[] {
  const m = location.hash.match(/^#\/join\/([A-Za-z0-9]{6})(?:\/([A-Za-z0-9_-]{8,32}))?$/);
  if (m) {
    const code = m[1].toUpperCase();
    history.replaceState({ d: 0 }, '', location.pathname + location.search);
    if (ROOM_CODE_RE.test(code)) return [{ name: 'start' }, { name: 'home' }, { name: 'online', tab: 'join', code, pin: m[2] }];
  }
  return [{ name: 'start' }, { name: 'home' }];
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettingsState] = useState(store.loadSettings);
  const [players, setPlayersState] = useState(store.loadPlayers);
  const [custom, setCustomState] = useState(store.loadCustom);
  const [session, setSessionState] = useState(store.loadSession);
  const [ageOk, setAgeOkState] = useState(store.loadAgeOk);
  const [stack, setStack] = useState<Route[]>(initialRoutes);
  const [room, setRoom] = useState<RoomSession | null>(null);
  const [appMode, setAppMode] = useState<AppMode>('fest');
  const [chips, setChips] = useState<Record<string, number>>({});
  const [dialog, setDialog] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const t = STRINGS[settings.lang];

  /* ---- persistence ---- */
  const setSettings = useCallback((patch: Partial<Settings>) => {
    setSettingsState((s) => {
      const next = { ...s, ...patch };
      store.saveSettings(next);
      return next;
    });
  }, []);
  const setPlayers = useCallback((p: Player[]) => {
    setPlayersState(p);
    store.savePlayers(p);
  }, []);
  const setCustom = useCallback((c: string[]) => {
    setCustomState(c);
    store.saveCustom(c);
  }, []);
  const setSession = useCallback((s: Session | null) => {
    setSessionState(s);
    store.saveSession(s);
  }, []);
  const setAgeOk = useCallback((v: 'drinks') => {
    setAgeOkState(v);
    store.saveAgeOk(v);
  }, []);

  /* ---- theme, language, feedback ---- */
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const apply = () => {
      const light = settings.theme === 'light' || (settings.theme === 'system' && mq.matches);
      document.documentElement.dataset.theme = light ? 'light' : 'dark';
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#f2f2f7' : '#000000');
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [settings.theme]);

  useEffect(() => {
    document.documentElement.lang = settings.lang === 'no' ? 'nb' : 'en';
  }, [settings.lang]);

  useEffect(() => configureFeedback(settings.sound, settings.haptics), [settings.sound, settings.haptics]);

  /* ---- navigation backed by browser history (Android back button / iOS swipe) ---- */
  const stackRef = useRef(stack);
  const setNav = useCallback((s: Route[]) => {
    stackRef.current = s;
    setStack(s);
  }, []);

  useEffect(() => {
    const initial = stackRef.current;
    if (!historySeeded) {
      historySeeded = true; // React StrictMode runs effects twice in development
      history.replaceState({ d: 0 }, '');
      for (let i = 1; i < initial.length; i++) history.pushState({ d: i }, '');
    }
    const onPop = (e: PopStateEvent) => {
      const d = typeof e.state?.d === 'number' ? e.state.d : 0;
      const s = stackRef.current;
      if (d + 1 < s.length) setNav(s.slice(0, Math.max(1, d + 1)));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [setNav]);

  const push = useCallback(
    (r: Route) => {
      history.pushState({ d: stackRef.current.length }, '');
      setNav([...stackRef.current, r]);
      window.scrollTo(0, 0);
    },
    [setNav],
  );
  const replace = useCallback(
    (r: Route) => {
      setNav([...stackRef.current.slice(0, -1), r]);
      window.scrollTo(0, 0);
    },
    [setNav],
  );
  const back = useCallback(() => {
    if (stackRef.current.length > 1) history.back();
  }, []);
  /** Back to the game list (the screen after the mode picker). */
  const goHome = useCallback(() => {
    const home = stackRef.current.findIndex((r) => r.name === 'home');
    const n = stackRef.current.length - 1 - Math.max(0, home);
    if (n > 0) history.go(-n);
  }, []);

  /* ---- dialogs & toasts ---- */
  const confirm = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setDialog({ ...o, resolve })), []);
  const toast = useCallback((text: string) => {
    setToastText(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastText(null), 2200);
  }, []);

  const drawCtx = useCallback(
    (): DrawCtx => ({
      pack: PACKS[settings.lang],
      level: settings.level,
      players,
      custom,
      penalty: (n) => t.penalty(settings.drink, scaleSips(n, settings.penaltyScale)),
      someone: t.common.someone,
      jul: JUL[settings.lang],
    }),
    [settings.lang, settings.level, settings.drink, settings.penaltyScale, players, custom, t],
  );

  const value = useMemo<AppValue>(
    () => ({
      t, settings, setSettings, players, setPlayers, custom, setCustom, session, setSession,
      route: stack[stack.length - 1], push, replace, back, goHome, confirm, toast, drawCtx,
      room, setRoom, ageOk, setAgeOk, appMode, setAppMode, chips, setChips,
    }),
    [t, settings, setSettings, players, setPlayers, custom, setCustom, session, setSession, stack, push, replace, back, goHome, confirm, toast, drawCtx, room, ageOk, setAgeOk, appMode, chips],
  );

  const close = (v: boolean) => {
    dialog?.resolve(v);
    setDialog(null);
  };

  return (
    <Ctx.Provider value={value}>
      {children}
      {dialog && (
        <div className="backdrop center" onClick={() => close(false)}>
          <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title" onClick={(e) => e.stopPropagation()}>
            <div className="dialog-body">
              <h3 id="dlg-title">{dialog.title}</h3>
              {dialog.body && <p>{dialog.body}</p>}
            </div>
            <div className="dialog-actions">
              <button onClick={() => close(false)}>{dialog.cancel ?? t.common.cancel}</button>
              <button className={dialog.destructive ? 'destructive bold' : 'bold'} onClick={() => close(true)} autoFocus>
                {dialog.ok ?? t.common.yes}
              </button>
            </div>
          </div>
        </div>
      )}
      {toastText && (
        <div className="toast" role="status">
          {toastText}
        </div>
      )}
    </Ctx.Provider>
  );
}
