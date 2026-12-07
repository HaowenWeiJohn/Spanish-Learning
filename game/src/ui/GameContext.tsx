import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Lang } from '../content/schema';
import { localDay, streak as countStreak } from '../engine/progress';
import { isDue, type ReviewCard } from '../engine/review';
import { setLang } from '../i18n';
import { activeDays, allCards, doneUnitIds, loadSettings, saveSettings, type Settings } from '../storage/db';

interface GameState {
  loading: boolean;
  /** Saved progress could not be read (storage blocked, private mode). */
  error: boolean;
  settings: Settings;
  done: Set<string>;
  cards: ReviewCard[];
  streak: number;
}

interface Game extends GameState {
  lang: Lang;
  dueCount: number;
  refresh: () => Promise<void>;
  updateSettings: (s: Settings) => Promise<void>;
}

const GameContext = createContext<Game | null>(null);

const INITIAL: GameState = {
  loading: true,
  error: false,
  settings: { lang: 'en', name: 'Alex', onboarded: false },
  done: new Set(),
  cards: [],
  streak: 0,
};

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameState>(INITIAL);

  const refresh = useCallback(async () => {
    try {
      const [settings, done, cards, days] = await Promise.all([loadSettings(), doneUnitIds(), allCards(), activeDays()]);
      setLang(settings.lang);
      setState({ loading: false, error: false, settings, done, cards, streak: countStreak(days, localDay(new Date())) });
    } catch {
      setState((s) => ({ ...s, loading: false, error: true }));
    }
  }, []);

  const updateSettings = useCallback(
    async (s: Settings) => {
      await saveSettings(s);
      await refresh();
    },
    [refresh],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const game = useMemo<Game>(() => {
    const now = new Date();
    return {
      ...state,
      lang: state.settings.lang,
      dueCount: state.cards.filter((c) => isDue(c, now)).length,
      refresh,
      updateSettings,
    };
  }, [state, refresh, updateSettings]);

  return <GameContext.Provider value={game}>{children}</GameContext.Provider>;
}

export function useGame(): Game {
  const game = useContext(GameContext);
  if (!game) throw new Error('useGame must be used inside <GameProvider>');
  return game;
}
