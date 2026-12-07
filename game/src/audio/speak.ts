/**
 * Spanish audio from the browser's built-in voices. A stand-in until the
 * game has a server with recorded or neural voices.
 *
 * Having the speech API is not enough: headless browsers and some Firefox
 * setups have it with no voices, or with no Spanish voice. The game only
 * counts as able to speak when a Spanish voice exists.
 */

function synth(): SpeechSynthesis | undefined {
  return (globalThis as { speechSynthesis?: SpeechSynthesis }).speechSynthesis;
}

function spanishVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  return voices.find((v) => v.lang.startsWith('es-ES')) ?? voices.find((v) => v.lang.toLowerCase().startsWith('es'));
}

function voice(): SpeechSynthesisVoice | undefined {
  const s = synth();
  if (!s || typeof globalThis.SpeechSynthesisUtterance !== 'function') return undefined;
  try {
    return spanishVoice(s.getVoices());
  } catch {
    return undefined;
  }
}

export function canSpeak(): boolean {
  return Boolean(voice());
}

/** Calls back when the browser finishes loading its voices (Chrome loads them after the page). Returns an unsubscribe. */
export function onVoicesChanged(cb: () => void): () => void {
  const s = synth();
  if (!s || typeof s.addEventListener !== 'function') return () => {};
  s.addEventListener('voiceschanged', cb);
  return () => s.removeEventListener('voiceschanged', cb);
}

export function speakSpanish(text: string): void {
  const s = synth();
  const v = voice();
  if (!s || !v) return;
  try {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = v.lang;
    utterance.voice = v;
    utterance.rate = 0.9;
    s.cancel();
    s.speak(utterance);
  } catch {
    // Audio is a nice-to-have: a speech failure must never break a lesson.
  }
}
