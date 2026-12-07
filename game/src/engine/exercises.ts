import type { Lang, PracticeItem, Unit, VocabItem } from '../content/schema';
import { normalize, stripPunctuation } from './text';

export type Exercise =
  | { kind: 'choose-meaning'; prompt: string; options: string[]; answer: string }
  | { kind: 'listen-pick'; audio: string; options: string[]; answer: string }
  | { kind: 'build-sentence'; prompt: string; tiles: string[]; answer: string }
  | { kind: 'fill-blank'; before: string; after: string; gloss: string; options: string[]; answer: string };

const MAX_DISTRACTORS = 3;

export function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

function findVocab(unit: Unit, id: string): VocabItem {
  const v = unit.vocab.find((x) => x.id === id);
  if (!v) throw new Error(`Unit ${unit.id} has no word "${id}"`);
  return v;
}

/** The answer plus up to three other values from the unit, in random order. */
function choicesFor(answer: string, pool: string[], rng: () => number): string[] {
  const others = [...new Set(pool)].filter((p) => p !== answer);
  return shuffle([answer, ...shuffle(others, rng).slice(0, MAX_DISTRACTORS)], rng);
}

export function buildExercise(item: PracticeItem, unit: Unit, lang: Lang, rng: () => number): Exercise {
  switch (item.type) {
    case 'choose-meaning': {
      const v = findVocab(unit, item.vocab);
      return {
        kind: 'choose-meaning',
        prompt: v.es,
        answer: v[lang],
        options: choicesFor(v[lang], unit.vocab.map((x) => x[lang]), rng),
      };
    }
    case 'listen-pick': {
      const v = findVocab(unit, item.vocab);
      return {
        kind: 'listen-pick',
        audio: v.es,
        answer: v.es,
        options: choicesFor(v.es, unit.vocab.map((x) => x.es), rng),
      };
    }
    case 'build-sentence': {
      const words = item.es.split(/\s+/).map(stripPunctuation).filter(Boolean);
      return { kind: 'build-sentence', prompt: item[lang], answer: item.es, tiles: shuffle([...words, ...item.distractors], rng) };
    }
    case 'fill-blank':
      return {
        kind: 'fill-blank',
        before: item.before,
        after: item.after,
        gloss: item[lang],
        answer: item.answer,
        options: shuffle(item.options, rng),
      };
  }
}

/** True when text starts with punctuation that sits right after the previous word. */
export function startsWithClosingPunctuation(text: string): boolean {
  return /^[.,;:!?…]/.test(text);
}

/** The full sentence of a fill-blank, with no space before closing punctuation. */
export function filledSentence(before: string, answer: string, after: string): string {
  const head = before ? `${before} ${answer}` : answer;
  if (!after) return head;
  return startsWithClosingPunctuation(after) ? `${head}${after}` : `${head} ${after}`;
}

/** The Spanish to read aloud once an exercise is answered: always Spanish, never the learner's language. */
export function spokenSpanish(ex: Exercise): string {
  switch (ex.kind) {
    case 'choose-meaning':
      return ex.prompt;
    case 'fill-blank':
      return filledSentence(ex.before, ex.answer, ex.after);
    default:
      return ex.answer;
  }
}

export function isCorrect(ex: Exercise, response: string): boolean {
  return normalize(response) === normalize(ex.answer);
}
