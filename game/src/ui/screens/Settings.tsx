import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCanSpeak } from '../../audio/useCanSpeak';
import type { Lang } from '../../content/schema';
import { cleanName } from '../../engine/text';
import { resetAll } from '../../storage/db';
import { useGame } from '../GameContext';
import { go, href } from '../router';
import { TopBar } from '../TopBar';

const LANG_LABELS: Record<Lang, string> = { en: 'English', zh: '简体中文' };

export function Settings() {
  const { t } = useTranslation();
  const { settings, updateSettings, refresh } = useGame();
  const [lang, setLangChoice] = useState<Lang>(settings.lang);
  const [name, setName] = useState(settings.name);
  const [saved, setSaved] = useState(false);
  const voiceAvailable = useCanSpeak();

  const save = async () => {
    await updateSettings({ ...settings, lang, name: cleanName(name) });
    setSaved(true);
  };

  const erase = async () => {
    if (!window.confirm(t('settings.resetConfirm'))) return;
    await resetAll();
    await refresh();
    go(href.map());
  };

  return (
    <>
      <TopBar current="settings" />
      <main className="page narrow">
        <h1 className="screen-title">{t('settings.title')}</h1>
        <form
          className="settings-form"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <fieldset className="field">
            <legend className="question">{t('settings.language')}</legend>
            {(Object.keys(LANG_LABELS) as Lang[]).map((l) => (
              <label key={l} className={`choice${lang === l ? ' selected' : ''}`}>
                <input
                  type="radio"
                  name="lang"
                  value={l}
                  checked={lang === l}
                  onChange={() => {
                    setLangChoice(l);
                    setSaved(false);
                  }}
                />
                <strong>{LANG_LABELS[l]}</strong>
              </label>
            ))}
          </fieldset>

          <label className="field">
            <span className="question">{t('settings.name')}</span>
            <input
              value={name}
              maxLength={40}
              onChange={(e) => {
                setName(e.target.value);
                setSaved(false);
              }}
            />
          </label>

          <div className="row">
            <button type="submit" className="btn">
              {t('settings.save')}
            </button>
            {saved && (
              <span className="saved" role="status">
                {t('settings.saved')}
              </span>
            )}
          </div>
        </form>

        <section className="settings-section">
          <h2>{t('settings.voice')}</h2>
          <p className="muted">{voiceAvailable ? t('settings.voiceOk') : t('settings.voiceMissing')}</p>
        </section>

        <section className="settings-section">
          <button type="button" className="btn secondary danger" onClick={() => void erase()}>
            {t('settings.reset')}
          </button>
        </section>
      </main>
    </>
  );
}
