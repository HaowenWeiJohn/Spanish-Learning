import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Lang } from '../../content/schema';
import { cleanName } from '../../engine/text';
import { i18n, setLang } from '../../i18n';
import { useGame } from '../GameContext';
import { go, href } from '../router';

const LANG_CHOICES: { lang: Lang; label: string; hint: string }[] = [
  { lang: 'en', label: 'English', hint: 'Explanations and tips in English' },
  { lang: 'zh', label: '简体中文', hint: '用中文讲解，提示专为中文母语者编写' },
];

export function Onboarding() {
  const { t } = useTranslation();
  const { updateSettings } = useGame();
  const [lang, setChosen] = useState<Lang | null>(null);
  const [name, setName] = useState('');

  const choose = (l: Lang) => {
    setLang(l);
    setChosen(l);
  };

  const start = async () => {
    if (!lang) return;
    await updateSettings({ lang, name: cleanName(name), onboarded: true });
    go(href.map());
  };

  return (
    <main className="onboarding">
      <div className="onboarding-band azulejo" aria-hidden="true" />
      <div className="onboarding-card">
        <h1 className="game-title">De cero a experto</h1>
        <p className="hola" lang="es">
          ¡Hola!
        </p>

        {lang === null ? (
          <section aria-labelledby="which-lang">
            <h2 id="which-lang" className="question">
              <span>{i18n.getFixedT('en')('onboarding.whichLang')}</span>
              <span lang="zh-Hans">{i18n.getFixedT('zh')('onboarding.whichLang')}</span>
            </h2>
            <div className="choice-list">
              {LANG_CHOICES.map((c) => (
                <button key={c.lang} type="button" className="choice" onClick={() => choose(c.lang)} lang={c.lang === 'zh' ? 'zh-Hans' : 'en'}>
                  <strong>{c.label}</strong>
                  <span className="muted">{c.hint}</span>
                </button>
              ))}
              <div className="choice disabled" aria-disabled="true" lang="zh-Hant">
                <strong>繁體中文</strong>
                <span className="muted">Coming later · 即將推出</span>
              </div>
            </div>
          </section>
        ) : (
          <form
            className="onboarding-form"
            onSubmit={(e) => {
              e.preventDefault();
              void start();
            }}
          >
            <label className="field">
              <span className="question">{t('onboarding.nameQuestion')}</span>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('onboarding.namePlaceholder')} maxLength={40} autoComplete="given-name" />
              <span className="muted small">{t('onboarding.nameHint')}</span>
            </label>

            <fieldset className="field">
              <legend className="question">{t('onboarding.startWhere')}</legend>
              <label className="choice selected">
                <input type="radio" name="start" defaultChecked />
                <span>
                  <strong>{t('onboarding.fromZero')}</strong>
                  <span className="muted">{t('onboarding.fromZeroHint')}</span>
                </span>
              </label>
              <label className="choice disabled">
                <input type="radio" name="start" disabled />
                <span>
                  <strong>{t('onboarding.placement')}</strong>
                  <span className="muted">{t('onboarding.comingLater')}</span>
                </span>
              </label>
            </fieldset>

            <button type="submit" className="btn block">
              {t('onboarding.start')}
            </button>
            <button type="button" className="link-btn" onClick={() => setChosen(null)}>
              ← English / 中文
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
