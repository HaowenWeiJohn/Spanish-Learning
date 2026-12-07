import { z } from 'zod';

/** The languages a player can learn in. */
export const LANGS = ['en', 'zh'] as const;
export type Lang = (typeof LANGS)[number];

const text = z.string().trim().min(1);

export const localized = z.object({ en: text, zh: text });
export type Localized = z.infer<typeof localized>;

/** A Spanish line with its meaning in every support language. */
export const glossed = z.object({ es: text, en: text, zh: text });
export type Glossed = z.infer<typeof glossed>;

export const vocabItem = glossed.extend({ id: text });
export type VocabItem = z.infer<typeof vocabItem>;

export const learnCard = z.object({
  id: text,
  title: localized,
  body: localized,
  tip: localized,
  examples: z.array(glossed).optional(),
});
export type LearnCard = z.infer<typeof learnCard>;

export const practiceItem = z.discriminatedUnion('type', [
  z.object({ type: z.literal('choose-meaning'), vocab: text }),
  z.object({ type: z.literal('listen-pick'), vocab: text }),
  z.object({
    type: z.literal('build-sentence'),
    es: text,
    en: text,
    zh: text,
    distractors: z.array(text).default([]),
  }),
  z.object({
    type: z.literal('fill-blank'),
    before: z.string(),
    after: z.string(),
    answer: text,
    options: z.array(text).min(2),
    en: text,
    zh: text,
  }),
]);
export type PracticeItem = z.infer<typeof practiceItem>;

export const reply = z.object({
  es: text,
  next: text.optional(),
  feedback: localized.optional(),
});
export type Reply = z.infer<typeof reply>;

export const missionNode = z.object({
  npc: glossed,
  replies: z.array(reply).optional(),
});
export type MissionNode = z.infer<typeof missionNode>;

export const PLACES = ['plaza', 'cafe', 'school'] as const;
export type Place = (typeof PLACES)[number];

export const mission = z.object({
  title: localized,
  npc: z.object({ name: text, role: localized }),
  scene: z.enum(PLACES),
  start: text,
  nodes: z.record(z.string(), missionNode),
});
export type Mission = z.infer<typeof mission>;

export const REGION_IDS = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'] as const;
export type RegionId = (typeof REGION_IDS)[number];

/** Values that appear more than once. */
function duplicates(values: string[]): string[] {
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const v of values) {
    if (seen.has(v)) repeated.add(v);
    seen.add(v);
  }
  return [...repeated];
}

export const unit = z
  .object({
    id: text,
    region: z.enum(REGION_IDS),
    order: z.number().int().positive(),
    place: z.enum(PLACES),
    title: glossed,
    learn: z.array(learnCard).min(1),
    vocab: z.array(vocabItem).min(1),
    practice: z.array(practiceItem).min(1),
    mission,
  })
  // Content typos must fail loudly here (and in tests), never in front of a player.
  .superRefine((u, ctx) => {
    const issue = (message: string) => ctx.addIssue({ code: 'custom', message: `${u.id}: ${message}` });

    for (const id of duplicates(u.vocab.map((v) => v.id))) issue(`duplicate word id "${id}"`);
    for (const key of ['es', 'en', 'zh'] as const) {
      for (const same of duplicates(u.vocab.map((v) => v[key]))) issue(`two words have the same meaning "${same}" (${key})`);
    }

    const words = new Set(u.vocab.map((v) => v.id));
    for (const item of u.practice) {
      if ((item.type === 'choose-meaning' || item.type === 'listen-pick') && !words.has(item.vocab)) {
        issue(`practice item names a missing word "${item.vocab}"`);
      }
      if (item.type === 'fill-blank' && !item.options.includes(item.answer)) {
        issue(`fill-blank answer "${item.answer}" is not among its options`);
      }
    }

    const nodes = u.mission.nodes;
    if (!nodes[u.mission.start]) issue(`mission start "${u.mission.start}" does not exist`);
    for (const [nodeId, node] of Object.entries(nodes)) {
      for (const r of node.replies ?? []) {
        if (r.next && !nodes[r.next]) issue(`reply "${r.es}" at "${nodeId}" leads to missing node "${r.next}"`);
        if (Boolean(r.next) === Boolean(r.feedback)) issue(`reply "${r.es}" at "${nodeId}" needs exactly one of next or feedback`);
      }
    }
  });
export type Unit = z.infer<typeof unit>;

export const region = z.object({
  id: z.enum(REGION_IDS),
  place: text,
  can: localized,
  accent: localized,
  hours: localized,
  open: z.boolean(),
});
export type Region = z.infer<typeof region>;

export const regionList = z.array(region);
