import { i18n, initI18n } from './i18n';
import { GameProvider, useGame } from './ui/GameContext';
import { useRoute } from './ui/router';
import { Garden } from './ui/screens/Garden';
import { JourneyMap } from './ui/screens/JourneyMap';
import { Onboarding } from './ui/screens/Onboarding';
import { Region } from './ui/screens/Region';
import { Settings } from './ui/screens/Settings';
import { UnitPlayer } from './ui/screens/UnitPlayer';

initI18n('en');

function Screens() {
  const game = useGame();
  const route = useRoute();

  if (game.loading) {
    return (
      <main className="loading">
        <h1 className="game-title">De cero a experto</h1>
      </main>
    );
  }
  if (game.error) {
    // Settings could not be read, so the player's language is unknown: say it in both.
    return (
      <main className="loading">
        <div className="panel load-error" role="alert">
          <h1 className="game-title">De cero a experto</h1>
          <p>{i18n.getFixedT('en')('errors.load')}</p>
          <p lang="zh-Hans">{i18n.getFixedT('zh')('errors.load')}</p>
          <button type="button" className="btn" onClick={() => void game.refresh()}>
            {i18n.getFixedT('en')('errors.retry')} / {i18n.getFixedT('zh')('errors.retry')}
          </button>
        </div>
      </main>
    );
  }
  if (!game.settings.onboarded) return <Onboarding />;

  switch (route.name) {
    case 'settings':
      return <Settings />;
    case 'garden':
      return <Garden />;
    case 'region':
      return <Region id={route.id} />;
    case 'unit':
      return <UnitPlayer id={route.id} />;
    default:
      return <JourneyMap />;
  }
}

export default function App() {
  return (
    <GameProvider>
      <Screens />
    </GameProvider>
  );
}
