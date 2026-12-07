import { describe, expect, it } from 'vitest';
import { getUnits } from '../content/loader';
import { isUnitUnlocked, localDay, streak } from './progress';

describe('localDay', () => {
  it('uses the local calendar date', () => {
    expect(localDay(new Date(2026, 11, 7, 23, 59))).toBe('2026-12-07');
    expect(localDay(new Date(2026, 0, 3, 0, 1))).toBe('2026-01-03');
  });
});

describe('streak', () => {
  it('counts consecutive days ending today', () => {
    expect(streak(['2026-12-06', '2026-12-07'], '2026-12-07')).toBe(2);
    expect(streak(['2026-11-30', '2026-12-01', '2026-12-02'], '2026-12-02')).toBe(3);
  });

  it('keeps yesterday’s streak alive until you play today', () => {
    expect(streak(['2026-12-05', '2026-12-06'], '2026-12-07')).toBe(2);
  });

  it('resets after a skipped day', () => {
    expect(streak(['2026-12-05', '2026-12-07'], '2026-12-07')).toBe(1);
    expect(streak(['2026-12-04'], '2026-12-07')).toBe(0);
  });

  it('is zero with no days, and ignores duplicates and order', () => {
    expect(streak([], '2026-12-07')).toBe(0);
    expect(streak(['2026-12-07', '2026-12-06', '2026-12-07'], '2026-12-07')).toBe(2);
  });
});

describe('isUnitUnlocked', () => {
  const units = getUnits('a1');

  it('always unlocks the first unit', () => {
    expect(isUnitUnlocked(units, new Set(), 'a1-u1')).toBe(true);
  });

  it('locks a unit until the one before it is done', () => {
    expect(isUnitUnlocked(units, new Set(), 'a1-u2')).toBe(false);
    expect(isUnitUnlocked(units, new Set(['a1-u1']), 'a1-u2')).toBe(true);
    expect(isUnitUnlocked(units, new Set(['a1-u1']), 'a1-u3')).toBe(false);
  });

  it('treats an unknown unit as locked', () => {
    expect(isUnitUnlocked(units, new Set(['a1-u1']), 'zz')).toBe(false);
  });
});
