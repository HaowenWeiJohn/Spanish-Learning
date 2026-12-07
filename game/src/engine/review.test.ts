import { describe, expect, it } from 'vitest';
import { isDue, newReviewCard, plantStage, rate } from './review';

const NOW = new Date('2026-12-07T10:00:00');
const minutes = (n: number) => new Date(NOW.getTime() + n * 60_000);
const days = (n: number) => new Date(NOW.getTime() + n * 86_400_000);

describe('review cards', () => {
  it('plants a new word as a seed that is due right away', () => {
    const rc = newReviewCard('hola', 'a1-u1', NOW);
    expect(rc.itemId).toBe('hola');
    expect(rc.unitId).toBe('a1-u1');
    expect(isDue(rc, NOW)).toBe(true);
    expect(plantStage(rc, NOW)).toBe('seed');
  });

  it('stops being due right after a good review, and sprouts', () => {
    const rc = rate(newReviewCard('hola', 'a1-u1', NOW), 'good', NOW);
    expect(isDue(rc, minutes(15))).toBe(false);
    expect(plantStage(rc, minutes(15))).toBe('sprout');
  });

  it('is thirsty once a reviewed word comes due again', () => {
    const rc = rate(newReviewCard('hola', 'a1-u1', NOW), 'good', NOW);
    expect(isDue(rc, days(60))).toBe(true);
    expect(plantStage(rc, days(60))).toBe('thirsty');
  });

  it('grows into a tree after several easy reviews spaced out', () => {
    let rc = newReviewCard('hola', 'a1-u1', NOW);
    let t = NOW;
    for (let i = 0; i < 4; i++) {
      rc = rate(rc, 'easy', t);
      t = rc.card.due;
    }
    expect(rc.card.stability).toBeGreaterThanOrEqual(21);
    expect(plantStage(rc, new Date(rc.card.due.getTime() - 1000))).toBe('tree');
  });

  it('brings a forgotten word back the next day', () => {
    let rc = rate(newReviewCard('hola', 'a1-u1', NOW), 'good', NOW);
    rc = rate(rc, 'again', days(3));
    expect(rc.card.due.getTime()).toBeLessThanOrEqual(days(4).getTime());
  });

  it('keeps a word watered today from wilting again before tomorrow, whatever the rating', () => {
    for (const r of ['again', 'hard', 'good', 'easy'] as const) {
      const rc = rate(newReviewCard('hola', 'a1-u1', NOW), r, NOW);
      expect(isDue(rc, new Date(NOW.getTime() + 23 * 3_600_000)), r).toBe(false);
    }
  });
});
