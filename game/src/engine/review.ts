import { createEmptyCard, fsrs, Rating, State, type Card, type Grade } from 'ts-fsrs';

/**
 * Fuzz off so the same answers always give the same schedule. Short-term steps off so a
 * word watered today waits at least a day: the garden is a once-a-day ritual.
 */
const scheduler = fsrs({ enable_fuzz: false, enable_short_term: false });

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';
export const REVIEW_RATINGS: readonly ReviewRating[] = ['again', 'hard', 'good', 'easy'];

const GRADES: Record<ReviewRating, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

export interface ReviewCard {
  itemId: string;
  unitId: string;
  card: Card;
}

export type PlantStage = 'seed' | 'sprout' | 'tree' | 'thirsty';

/** A word counts as a tree once FSRS expects it to stick for three weeks. */
const TREE_STABILITY_DAYS = 21;

export function newReviewCard(itemId: string, unitId: string, now: Date): ReviewCard {
  return { itemId, unitId, card: createEmptyCard(now) };
}

export function rate(rc: ReviewCard, rating: ReviewRating, now: Date): ReviewCard {
  return { ...rc, card: scheduler.next(rc.card, now, GRADES[rating]).card };
}

export function isDue(rc: ReviewCard, now: Date): boolean {
  return rc.card.due.getTime() <= now.getTime();
}

export function plantStage(rc: ReviewCard, now: Date): PlantStage {
  if (rc.card.state === State.New) return 'seed';
  if (isDue(rc, now)) return 'thirsty';
  return rc.card.stability >= TREE_STABILITY_DAYS ? 'tree' : 'sprout';
}
