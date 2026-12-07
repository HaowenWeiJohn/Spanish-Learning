import { useTranslation } from 'react-i18next';
import { speakSpanish } from '../audio/speak';
import { useCanSpeak } from '../audio/useCanSpeak';

/** A round play button that reads Spanish text aloud. Renders nothing when the browser can't speak. */
export function SpeakButton({ text, size = 'md' }: { text: string; size?: 'sm' | 'md' | 'lg' }) {
  const { t } = useTranslation();
  const available = useCanSpeak();
  if (!available) return null;
  return (
    <button type="button" className={`speak speak-${size}`} onClick={() => speakSpanish(text)} aria-label={`${t('audio.play')}: ${text}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
        <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </button>
  );
}
