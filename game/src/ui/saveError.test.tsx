import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getUnit } from '../content/loader';
import { initI18n } from '../i18n';
import { completeUnit as realCompleteUnit, resetAll } from '../storage/db';
import { GameProvider } from './GameContext';
import { Garden } from './screens/Garden';
import { GrowStep } from './unit/GrowStep';

const fail = vi.hoisted(() => ({ complete: false, saveCard: false }));

vi.mock('../storage/db', async (importOriginal) => {
  const real = await importOriginal<typeof import('../storage/db')>();
  return {
    ...real,
    completeUnit: vi.fn((...args: Parameters<typeof real.completeUnit>) =>
      fail.complete ? Promise.reject(new Error('quota')) : real.completeUnit(...args),
    ),
    saveCard: vi.fn((...args: Parameters<typeof real.saveCard>) => (fail.saveCard ? Promise.reject(new Error('quota')) : real.saveCard(...args))),
  };
});

beforeEach(async () => {
  fail.complete = false;
  fail.saveCard = false;
  await resetAll();
  initI18n('en');
});

describe('when progress cannot be saved', () => {
  it('does not claim the unit was saved, and lets the player retry', async () => {
    fail.complete = true;
    render(
      <GameProvider>
        <GrowStep unit={getUnit('a1-u1')!} lang="en" firstTry={3} total={4} />
      </GameProvider>,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent("Your progress couldn't be saved.");
    expect(screen.queryByText('11 words added to your garden')).toBeNull();

    fail.complete = false;
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('11 words added to your garden')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('tells the player when a garden review could not be saved', async () => {
    await realCompleteUnit('a1-u1', 3, 4, new Date());
    fail.saveCard = true;
    render(
      <GameProvider>
        <Garden />
      </GameProvider>,
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Water them' }));
    fireEvent.click(screen.getByRole('button', { name: 'Show meaning' }));
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("Your progress couldn't be saved.");
  });
});
