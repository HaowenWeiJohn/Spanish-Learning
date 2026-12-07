import Dexie, { type EntityTable } from 'dexie';
import { getUnit } from '../content/loader';
import type { Lang } from '../content/schema';
import { localDay } from '../engine/progress';
import { newReviewCard, type ReviewCard } from '../engine/review';
import { DEFAULT_NAME } from '../engine/text';

export interface Settings {
  lang: Lang;
  name: string;
  onboarded: boolean;
}

const DEFAULT_SETTINGS: Settings = { lang: 'en', name: DEFAULT_NAME, onboarded: false };

interface SettingsRow extends Settings {
  id: 'me';
}

interface UnitRow {
  unitId: string;
  bestFirstTry: number;
  total: number;
  completedAt: Date;
}

interface CardRow extends ReviewCard {
  key: string;
}

interface DayRow {
  day: string;
}

class GameDB extends Dexie {
  settings!: EntityTable<SettingsRow, 'id'>;
  units!: EntityTable<UnitRow, 'unitId'>;
  cards!: EntityTable<CardRow, 'key'>;
  days!: EntityTable<DayRow, 'day'>;

  constructor() {
    super('de-cero-a-experto');
    this.version(1).stores({
      settings: 'id',
      units: 'unitId',
      cards: 'key, unitId',
      days: 'day',
    });
  }
}

const db = new GameDB();

const cardKey = (rc: Pick<ReviewCard, 'unitId' | 'itemId'>) => `${rc.unitId}:${rc.itemId}`;

export async function loadSettings(): Promise<Settings> {
  const row = await db.settings.get('me');
  if (!row) return { ...DEFAULT_SETTINGS };
  return { lang: row.lang, name: row.name, onboarded: row.onboarded };
}

export async function saveSettings(s: Settings): Promise<void> {
  await db.settings.put({ id: 'me', lang: s.lang, name: s.name, onboarded: s.onboarded });
}

/** Records a finished unit, plants its words in the garden (once) and counts the day as played. */
export async function completeUnit(unitId: string, firstTry: number, total: number, now: Date): Promise<void> {
  const unit = getUnit(unitId);
  if (!unit) throw new Error(`Unknown unit ${unitId}`);

  await db.transaction('rw', db.units, db.cards, db.days, async () => {
    const prev = await db.units.get(unitId);
    await db.units.put({
      unitId,
      bestFirstTry: Math.max(prev?.bestFirstTry ?? 0, firstTry),
      total,
      completedAt: now,
    });

    const fresh = unit.vocab.map((v) => newReviewCard(v.id, unitId, now));
    const existing = new Set((await db.cards.where('unitId').equals(unitId).primaryKeys()) as string[]);
    await db.cards.bulkAdd(fresh.filter((rc) => !existing.has(cardKey(rc))).map((rc) => ({ ...rc, key: cardKey(rc) })));

    await db.days.put({ day: localDay(now) });
  });
}

export async function doneUnitIds(): Promise<Set<string>> {
  return new Set((await db.units.toCollection().primaryKeys()) as string[]);
}

export async function allCards(): Promise<ReviewCard[]> {
  const rows = await db.cards.toArray();
  return rows.map(({ itemId, unitId, card }) => ({ itemId, unitId, card }));
}

export async function saveCard(rc: ReviewCard): Promise<void> {
  await db.cards.put({ itemId: rc.itemId, unitId: rc.unitId, card: rc.card, key: cardKey(rc) });
}

export async function markActive(now: Date): Promise<void> {
  await db.days.put({ day: localDay(now) });
}

export async function activeDays(): Promise<string[]> {
  return (await db.days.toCollection().primaryKeys()) as string[];
}

export async function resetAll(): Promise<void> {
  await Promise.all([db.settings.clear(), db.units.clear(), db.cards.clear(), db.days.clear()]);
}
