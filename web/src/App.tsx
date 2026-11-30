import { useEffect } from 'react';
import { useApp } from './app-context';
import { Home } from './screens/Home';
import { Players } from './screens/Players';
import { Setup } from './screens/Setup';
import { CardGame } from './screens/CardGame';
import { BombGame, HigherLowerGame, KingsGame, SpinGame } from './screens/SpecialGames';
import { AgeGate, CustomCards, SettingsScreen, Summary } from './screens/Misc';
import { OnlineStart, RoomScreen } from './screens/Online';
import { BusGame, DiceGame, HorseGame } from './screens/MoreGames';
import { Classics } from './screens/Misc';

function Play() {
  const { session, goHome } = useApp();
  useEffect(() => {
    if (!session) goHome();
  }, [session, goHome]);
  if (!session) return null;
  switch (session.mode) {
    case 'bomb':
      return <BombGame />;
    case 'kings':
      return <KingsGame />;
    case 'higher-lower':
      return <HigherLowerGame />;
    case 'spin':
      return <SpinGame />;
    case 'bus':
      return <BusGame />;
    case 'horse':
      return <HorseGame />;
    case 'dice':
      return <DiceGame />;
    default:
      return <CardGame />;
  }
}

export function App() {
  const { route, ageOk } = useApp();
  if (!ageOk) return <div className="app"><AgeGate /></div>;
  let screen;
  switch (route.name) {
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
  return <div className="app">{screen}</div>;
}
