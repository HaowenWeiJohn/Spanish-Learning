import { describe, expect, it } from 'vitest';
import { getUnit } from '../content/loader';
import type { PracticeItem, Unit } from '../content/schema';
import { buildExercise, filledSentence, isCorrect, spokenSpanish } from './exercises';

function seeded(seed = 1): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const u1 = getUnit('a1-u1') as Unit;

describe('buildExercise', () => {
  it('builds a choose-meaning question in the learner language', () => {
    const ex = buildExercise({ type: 'choose-meaning', vocab: 'hola' }, u1, 'zh', seeded());
    expect(ex.kind).toBe('choose-meaning');
    if (ex.kind !== 'choose-meaning') return;
    expect(ex.prompt).toBe('hola');
    expect(ex.answer).toBe('你好');
    expect(ex.options).toHaveLength(4);
    expect(new Set(ex.options).size).toBe(4);
    expect(ex.options).toContain('你好');
  });

  it('builds a listen-pick question whose options are Spanish', () => {
    const ex = buildExercise({ type: 'listen-pick', vocab: 'adios' }, u1, 'en', seeded(7));
    expect(ex.kind).toBe('listen-pick');
    if (ex.kind !== 'listen-pick') return;
    expect(ex.audio).toBe('adiós');
    expect(ex.answer).toBe('adiós');
    expect(ex.options).toContain('adiós');
    const spanish = new Set(u1.vocab.map((v) => v.es));
    for (const o of ex.options) expect(spanish).toContain(o);
  });

  it('gives build-sentence tiles for every word plus the distractors, without punctuation', () => {
    const item: PracticeItem = {
      type: 'build-sentence',
      es: 'Buenas tardes, ¿cómo te llamas?',
      en: 'Good afternoon, what is your name?',
      zh: '下午好，你叫什么名字？',
      distractors: ['noches'],
    };
    const ex = buildExercise(item, u1, 'en', seeded());
    expect(ex.kind).toBe('build-sentence');
    if (ex.kind !== 'build-sentence') return;
    expect(ex.prompt).toBe('Good afternoon, what is your name?');
    expect([...ex.tiles].sort()).toEqual(['Buenas', 'cómo', 'llamas', 'noches', 'tardes', 'te'].sort());
  });

  it('builds a fill-blank with the gloss in the learner language', () => {
    const item: PracticeItem = {
      type: 'fill-blank',
      before: 'Mucho',
      after: '.',
      answer: 'gusto',
      options: ['gusto', 'gracias', 'luego'],
      en: 'Nice to meet you.',
      zh: '很高兴认识你。',
    };
    const ex = buildExercise(item, u1, 'zh', seeded());
    expect(ex).toMatchObject({ kind: 'fill-blank', before: 'Mucho', after: '.', gloss: '很高兴认识你。', answer: 'gusto' });
    if (ex.kind !== 'fill-blank') return;
    expect([...ex.options].sort()).toEqual(['gracias', 'gusto', 'luego']);
  });

  it('throws when a practice item names a word the unit does not have', () => {
    expect(() => buildExercise({ type: 'choose-meaning', vocab: 'nope' }, u1, 'en', seeded())).toThrow(/nope/);
  });
});

describe('isCorrect', () => {
  it('accepts a built sentence regardless of case and punctuation', () => {
    const ex = buildExercise(
      { type: 'build-sentence', es: 'Me llamo Ana.', en: 'My name is Ana.', zh: '我叫安娜。', distractors: [] },
      u1,
      'en',
      seeded(),
    );
    expect(isCorrect(ex, 'me llamo Ana')).toBe(true);
    expect(isCorrect(ex, 'llamo me Ana')).toBe(false);
  });

  it('rejects a wrong accent', () => {
    const ex = buildExercise(
      { type: 'fill-blank', before: 'Yo', after: 'inglés.', answer: 'hablo', options: ['hablo', 'hablas'], en: 'I speak English.', zh: '我说英语。' },
      u1,
      'en',
      seeded(),
    );
    expect(isCorrect(ex, 'hablo')).toBe(true);
    expect(isCorrect(ex, 'habló')).toBe(false);
  });
});

describe('filledSentence', () => {
  it('puts no space before closing punctuation', () => {
    expect(filledSentence('¿Cómo te', 'llamas', '?')).toBe('¿Cómo te llamas?');
    expect(filledSentence('Mucho', 'gusto', '.')).toBe('Mucho gusto.');
  });

  it('joins words with single spaces, even with nothing before the blank', () => {
    expect(filledSentence('', 'la', 'leche')).toBe('la leche');
    expect(filledSentence('Ella', 'trabaja', 'en un café.')).toBe('Ella trabaja en un café.');
  });
});

describe('spokenSpanish', () => {
  it('always says Spanish, never the learner language', () => {
    const meaning = buildExercise({ type: 'choose-meaning', vocab: 'buenos-dias' }, u1, 'zh', seeded());
    expect(spokenSpanish(meaning)).toBe('buenos días');
    const blank = buildExercise(
      { type: 'fill-blank', before: '¿Cómo te', after: '?', answer: 'llamas', options: ['llamas', 'llamo'], en: 'What is your name?', zh: '你叫什么名字？' },
      u1,
      'en',
      seeded(),
    );
    expect(spokenSpanish(blank)).toBe('¿Cómo te llamas?');
    const sentence = buildExercise({ type: 'build-sentence', es: 'Me llamo Ana.', en: 'My name is Ana.', zh: '我叫安娜。', distractors: [] }, u1, 'en', seeded());
    expect(spokenSpanish(sentence)).toBe('Me llamo Ana.');
  });
});
