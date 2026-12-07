import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Lang, Unit } from '../../content/schema';
import { completeUnit } from '../../storage/db';
import { useGame } from '../GameContext';
import { href } from '../router';

export function GrowStep({ unit, lang, firstTry, total }: { unit: Unit; lang: Lang; firstTry: number; total: number }) {
  const { t } = useTranslation();
  const { cards, refresh } = useGame();
  const started = useRef(false);
  const [saveState, setSaveState] = useState<'saving' | 'saved' | 'failed'>('saving');
  // Count the new words before saving, since saving plants them.
  const [planted] = useState(() => unit.vocab.filter((v) => !cards.some((c) => c.unitId === unit.id && c.itemId === v.id)).length);

  const save = useCallback(async () => {
    setSaveState('saving');
    try {
      await completeUnit(unit.id, firstTry, total, new Date());
      setSaveState('saved');
      await refresh();
    } catch {
      setSaveState('failed');
    }
  }, [unit.id, firstTry, total, refresh]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void save();
  }, [save]);

  return (
    <section className="panel grow">
      <h2 className="grow-title">{t('unit.complete')}</h2>
      {saveState === 'failed' && (
        <div className="feedback bad" role="alert">
          <strong>{t('errors.save')}</strong>
          <button type="button" className="btn" onClick={() => void save()}>
            {t('errors.retry')}
          </button>
        </div>
      )}
      {saveState === 'saved' && planted > 0 && <p className="planted">{t('unit.planted', { count: planted })}</p>}
      <ul className="seedlings">
        {unit.vocab.map((v) => (
          <li key={v.id}>
            <span className="plant-icon" aria-hidden="true">
              🌱
            </span>
            <span lang="es" className="es">
              {v.es}
            </span>
            <span className="muted small">{v[lang]}</span>
          </li>
        ))}
      </ul>
      <div className="panel-actions">
        <a className="btn secondary" href={href.region(unit.region)}>
          {t('unit.backToTown')}
        </a>
        <a className="btn saffron" href={href.garden()}>
          {t('unit.toGarden')}
        </a>
      </div>
    </section>
  );
}
