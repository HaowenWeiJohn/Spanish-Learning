import { describe, expect, it } from 'vitest';
import { cleanName, fillName, normalize } from './text';

describe('normalize', () => {
  it('ignores case, spacing and Spanish punctuation', () => {
    expect(normalize('¡Hola!')).toBe('hola');
    expect(normalize('  ¿Cómo  te llamas? ')).toBe('cómo te llamas');
    expect(normalize('Un café con leche, por favor.')).toBe('un café con leche por favor');
  });

  it('keeps accents, because they change meaning', () => {
    expect(normalize('Habló')).not.toBe(normalize('hablo'));
  });
});

describe('cleanName', () => {
  it('falls back to Alex when the name is missing or blank', () => {
    expect(cleanName(undefined)).toBe('Alex');
    expect(cleanName('   ')).toBe('Alex');
  });

  it('trims and caps the name at 20 characters', () => {
    expect(cleanName('  Hao  ')).toBe('Hao');
    expect(cleanName('x'.repeat(30))).toHaveLength(20);
  });
});

describe('fillName', () => {
  it('puts the player name into every {name} slot', () => {
    expect(fillName('¡Mucho gusto, {name}! Me llamo {name}.', 'Hao')).toBe('¡Mucho gusto, Hao! Me llamo Hao.');
  });
});
