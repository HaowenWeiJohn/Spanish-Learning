import { afterEach, describe, expect, it, vi } from 'vitest';
import { canSpeak, onVoicesChanged, speakSpanish } from './speak';

type FakeVoice = { lang: string; name: string };

function fakeSpeech(voices: FakeVoice[]) {
  const spoken: { text: string; lang: string; voice: unknown }[] = [];
  const listeners: (() => void)[] = [];
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      lang = '';
      rate = 1;
      voice: unknown = null;
      constructor(public text: string) {}
    },
  );
  vi.stubGlobal('speechSynthesis', {
    getVoices: () => voices,
    cancel: () => {},
    speak: (u: { text: string; lang: string; voice: unknown }) => spoken.push(u),
    addEventListener: (type: string, cb: () => void) => type === 'voiceschanged' && listeners.push(cb),
    removeEventListener: (_: string, cb: () => void) => listeners.splice(listeners.indexOf(cb), 1),
  });
  return { spoken, fireVoicesChanged: () => listeners.forEach((l) => l()), listeners };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('speakSpanish', () => {
  it('does nothing, without throwing, when the browser has no speech', () => {
    vi.stubGlobal('speechSynthesis', undefined);
    expect(canSpeak()).toBe(false);
    expect(() => speakSpanish('hola')).not.toThrow();
  });

  it('prefers a Spain Spanish voice when the browser has one', () => {
    const voices = [
      { lang: 'en-US', name: 'English' },
      { lang: 'es-MX', name: 'Mexico' },
      { lang: 'es-ES', name: 'Spain' },
    ];
    const { spoken } = fakeSpeech(voices);
    expect(canSpeak()).toBe(true);
    speakSpanish('¡Hola!');
    expect(spoken).toHaveLength(1);
    expect(spoken[0]).toMatchObject({ text: '¡Hola!', lang: 'es-ES', voice: voices[2] });
  });

  it('cannot speak Spanish when the browser has speech but no voices yet', () => {
    const { spoken } = fakeSpeech([]);
    expect(canSpeak()).toBe(false);
    speakSpanish('hola');
    expect(spoken).toHaveLength(0);
  });

  it('cannot speak Spanish with only non-Spanish voices', () => {
    fakeSpeech([
      { lang: 'en-US', name: 'English' },
      { lang: 'zh-CN', name: 'Chinese' },
    ]);
    expect(canSpeak()).toBe(false);
  });

  it('uses any Spanish voice when there is no Spain one', () => {
    const { spoken } = fakeSpeech([{ lang: 'es-MX', name: 'Mexico' }]);
    expect(canSpeak()).toBe(true);
    speakSpanish('hola');
    expect(spoken[0]).toMatchObject({ lang: 'es-MX' });
  });

  it('tells listeners when the browser finishes loading its voices', () => {
    const { fireVoicesChanged, listeners } = fakeSpeech([]);
    const cb = vi.fn();
    const stop = onVoicesChanged(cb);
    fireVoicesChanged();
    expect(cb).toHaveBeenCalledTimes(1);
    stop();
    expect(listeners).toHaveLength(0);
  });
});
