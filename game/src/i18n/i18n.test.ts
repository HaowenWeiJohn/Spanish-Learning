import { describe, expect, it } from 'vitest';
import en from './en.json';
import zh from './zh.json';
import { i18n, initI18n, setLang } from './index';

function flatten(obj: object, prefix = ''): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object') Object.assign(out, flatten(v, key));
    else out[key] = v;
  }
  return out;
}

describe('interface text', () => {
  it('has the same keys in English and Chinese', () => {
    expect(Object.keys(flatten(zh)).sort()).toEqual(Object.keys(flatten(en)).sort());
  });

  it('has no empty strings', () => {
    for (const [key, value] of Object.entries({ ...flatten(en), ...flatten(zh) })) {
      expect(typeof value, key).toBe('string');
      expect((value as string).trim(), key).not.toBe('');
    }
  });

  it('keeps the same {{placeholders}} in both languages', () => {
    const fe = flatten(en) as Record<string, string>;
    const fz = flatten(zh) as Record<string, string>;
    const vars = (s: string) => (s.match(/{{\w+}}/g) ?? []).sort();
    for (const key of Object.keys(fe)) expect(vars(fz[key]!), key).toEqual(vars(fe[key]!));
  });

  it('switches language', () => {
    initI18n('en');
    expect(i18n.t('nav.settings')).toBe('Settings');
    setLang('zh');
    expect(i18n.t('nav.settings')).toBe('设置');
    setLang('en');
  });
});
