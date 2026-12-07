const PUNCTUATION = /[¡!¿?.,;:…“”"«»]/g;

/** Lowercases and strips punctuation and extra spaces, but keeps accents: "habló" is not "hablo". */
export function normalize(s: string): string {
  return s.toLocaleLowerCase('es').replace(PUNCTUATION, ' ').replace(/\s+/g, ' ').trim();
}

/** Removes punctuation from a single word while keeping its case, for word tiles. */
export function stripPunctuation(word: string): string {
  return word.replace(PUNCTUATION, '').trim();
}

const NAME_MAX = 20;
export const DEFAULT_NAME = 'Alex';

export function cleanName(raw: string | undefined): string {
  const name = (raw ?? '').trim().slice(0, NAME_MAX).trim();
  return name || DEFAULT_NAME;
}

export function fillName(s: string, name: string): string {
  return s.replaceAll('{name}', name);
}
