import { useEffect, useMemo } from 'react';
import { useApp } from './app-context';
import { Home, StartScreen } from './screens/Home';
import { Players } from './screens/Players';
import { Setup } from './screens/Setup';
import { CardGame } from './screens/CardGame';
import { BombGame, SpinGame } from './screens/SpecialGames';
import { AgeGate, CustomCards, SettingsScreen, Summary } from './screens/Misc';
import { OnlineStart, RoomScreen } from './screens/Online';
import { LocalTable } from './screens/TableGames';
import { CasinoTable } from './screens/Casino';
import { isCasino } from './game/modes';
import { MINI_OF } from './game/minigames';
import { Classics } from './screens/Misc';

function Play() {
  const { session, goHome } = useApp();
  useEffect(() => {
    if (!session) goHome();
  }, [session, goHome]);
  if (!session) return null;
  if (isCasino(session.mode)) {
    const game = ({ 'c-updown': 'updown', 'c-highcard': 'highcard', 'c-redblack': 'redblack', 'c-oddeven': 'oddeven' } as const)[session.mode as 'c-updown'];
    return <CasinoTable key={session.startedAt} game={game} />;
  }
  const mini = MINI_OF[session.mode];
  if (mini) return <LocalTable key={session.startedAt} kind={mini} />;
  switch (session.mode) {
    case 'bomb':
      return <BombGame />;
    case 'spin':
      return <SpinGame />;
    default:
      return <CardGame />;
  }
}

export function App() {
  const { route, ageOk, appMode } = useApp();
  if (!ageOk) return <div className="app"><AgeGate /></div>;
  let screen;
  switch (route.name) {
    case 'start':
      screen = <StartScreen />;
      break;
    case 'home':
      screen = <Home />;
      break;
    case 'players':
      screen = <Players />;
      break;
    case 'setup':
      screen = <Setup key={route.mode} />;
      break;
    case 'play':
      screen = <Play />;
      break;
    case 'summary':
      screen = <Summary />;
      break;
    case 'settings':
      screen = <SettingsScreen />;
      break;
    case 'custom':
      screen = <CustomCards />;
      break;
    case 'classics':
      screen = <Classics />;
      break;
    case 'online':
      screen = <OnlineStart key={route.tab + (route.code ?? '')} />;
      break;
    case 'room':
      screen = <RoomScreen />;
      break;
  }
  return (
    <div className={`app theme-${appMode}`}>
      {appMode === 'jul' && <Snow />}
      {screen}
    </div>
  );
}

/** Gentle snowfall for the Christmas mode. */
function Snow() {
  const flakes = useMemo(
    () => Array.from({ length: 28 }, (_, i) => ({ left: (i * 37) % 100, delay: (i * 0.7) % 9, dur: 7 + ((i * 1.3) % 6), size: 3 + (i % 4) })),
    [],
  );
  return (
    <div className="snow" aria-hidden="true">
      {flakes.map((f, i) => (
        <i key={i} style={{ left: `${f.left}%`, animationDelay: `${f.delay}s`, animationDuration: `${f.dur}s`, width: f.size, height: f.size }} />
      ))}
    </div>
  );
}
