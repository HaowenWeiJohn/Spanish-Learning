import { beforeEach, describe, expect, it } from 'vitest';
import { getUnit } from '../content/loader';
import { rate } from '../engine/review';
import {
  activeDays,
  allCards,
  completeUnit,
  doneUnitIds,
  loadSettings,
  markActive,
  resetAll,
  saveCard,
  saveSettings,
} from './db';

const NOW = new Date(2026, 11, 7, 10, 0);

beforeEach(async () => {
  await resetAll();
});

describe('settings', () => {
  it('starts with English, the default name and no onboarding', async () => {
    expect(await loadSettings()).toEqual({ lang: 'en', name: 'Alex', onboarded: false });
  });

  it('round-trips what was saved', async () => {
    await saveSettings({ lang: 'zh', name: 'Hao', onboarded: true });
    expect(await loadSettings()).toEqual({ lang: 'zh', name: 'Hao', onboarded: true });
  });
});

describe('completing a unit', () => {
  it('marks the unit done and plants one card per word', async () => {
    await completeUnit('a1-u1', 3, 4, NOW);
    expect(await doneUnitIds()).toEqual(new Set(['a1-u1']));
    const cards = await allCards();
    const words = getUnit('a1-u1')!.vocab.map((v) => v.id).sort();
    expect(cards.map((c) => c.itemId).sort()).toEqual(words);
    expect(cards.every((c) => c.unitId === 'a1-u1')).toBe(true);
  });

  it('does not duplicate or reset cards when a unit is replayed', async () => {
    await completeUnit('a1-u1', 3, 4, NOW);
    const [first] = await allCards();
    await saveCard(rate(first!, 'good', NOW));
    await completeUnit('a1-u1', 4, 4, new Date(2026, 11, 8));
    const cards = await allCards();
    expect(cards).toHaveLength(getUnit('a1-u1')!.vocab.length);
    const again = cards.find((c) => c.itemId === first!.itemId)!;
    expect(again.card.reps).toBe(1);
    expect(again.card.due).toBeInstanceOf(Date);
  });

  it('counts the day as played', async () => {
    await completeUnit('a1-u1', 3, 4, NOW);
    expect(await activeDays()).toEqual(['2026-12-07']);
  });
});

describe('active days', () => {
  it('stores each day once', async () => {
    await markActive(NOW);
    await markActive(new Date(2026, 11, 7, 22, 0));
    await markActive(new Date(2026, 11, 8, 9, 0));
    expect((await activeDays()).sort()).toEqual(['2026-12-07', '2026-12-08']);
  });
});

describe('resetAll', () => {
  it('forgets everything', async () => {
    await saveSettings({ lang: 'zh', name: 'Hao', onboarded: true });
    await completeUnit('a1-u1', 3, 4, NOW);
    await resetAll();
    expect(await loadSettings()).toEqual({ lang: 'en', name: 'Alex', onboarded: false });
    expect(await allCards()).toEqual([]);
    expect(await doneUnitIds()).toEqual(new Set());
  });
});
