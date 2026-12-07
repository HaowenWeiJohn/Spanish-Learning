import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Lang, Unit } from '../../content/schema';
import { SpeakButton } from '../SpeakButton';

export function LearnStep({ unit, lang, onDone }: { unit: Unit; lang: Lang; onDone: () => void }) {
  const { t } = useTranslation();
  const [page, setPage] = useState(0);
  const pages = unit.learn.length + 1; // the explanation cards, then the word list
  const last = page === pages - 1;
  const card = unit.learn[page];

  return (
    <section className="panel learn" aria-live="polite">
      <p className="muted small">
        {page + 1} / {pages}
      </p>

      {card ? (
        <article className="learn-card">
          <h2>{card.title[lang]}</h2>
          <p className="learn-body">{card.body[lang]}</p>
          <aside className="tip">
            <strong>{t('unit.tip')}</strong>
            <p>{card.tip[lang]}</p>
          </aside>
          {card.examples?.length ? (
            <div className="examples">
              <h3>{t('unit.examples')}</h3>
              <ul>
                {card.examples.map((ex) => (
                  <li key={ex.es}>
                    <SpeakButton text={ex.es} size="sm" />
                    <span lang="es" className="es">
                      {ex.es}
                    </span>
                    <span className="muted">{ex[lang]}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </article>
      ) : (
        <article className="learn-card">
          <h2>{t('unit.words')}</h2>
          <ul className="word-list">
            {unit.vocab.map((v) => (
              <li key={v.id}>
                <SpeakButton text={v.es} size="sm" />
                <span lang="es" className="es">
                  {v.es}
                </span>
                <span className="muted">{v[lang]}</span>
              </li>
            ))}
          </ul>
        </article>
      )}

      <div className="panel-actions">
        {page > 0 && (
          <button type="button" className="btn secondary" onClick={() => setPage(page - 1)}>
            {t('nav.back')}
          </button>
        )}
        {last ? (
          <button type="button" className="btn" onClick={onDone}>
            {t('unit.startPractice')}
          </button>
        ) : (
          <button type="button" className="btn" onClick={() => setPage(page + 1)}>
            {t('unit.next')}
          </button>
        )}
      </div>
    </section>
  );
}
