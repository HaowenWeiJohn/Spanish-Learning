import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getUnit } from '../../content/loader';
import { initI18n } from '../../i18n';
import { PracticeStep } from './PracticeStep';

const audio = vi.hoisted(() => ({ speakSpanish: vi.fn(), canSpeak: vi.fn(() => true) }));
vi.mock('../../audio/speak', () => ({
  speakSpanish: audio.speakSpanish,
  canSpeak: audio.canSpeak,
  onVoicesChanged: () => () => {},
}));

beforeEach(() => {
  audio.speakSpanish.mockClear();
  initI18n('zh');
});

describe('PracticeStep', () => {
  it('reads the Spanish word aloud after a correct meaning, never the Chinese', () => {
    render(<PracticeStep unit={getUnit('a1-u1')!} lang="zh" onDone={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '你好' }));
    expect(audio.speakSpanish).toHaveBeenCalledWith('hola');
    expect(audio.speakSpanish).not.toHaveBeenCalledWith('你好');
  });

  it('skips listening questions when there is no Spanish voice', () => {
    audio.canSpeak.mockReturnValue(false);
    render(<PracticeStep unit={getUnit('a1-u1')!} lang="zh" onDone={() => {}} />);
    // Unit 1 has 12 items, 3 of them listening questions.
    expect(screen.getByText('第 1/9 题')).toBeInTheDocument();
    audio.canSpeak.mockReturnValue(true);
  });
});
