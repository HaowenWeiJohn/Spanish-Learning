import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { speakSpanish } from '../../audio/speak';
import { getUnit } from '../../content/loader';
import type { Lang, VocabItem } from '../../content/schema';
import { isDue, plantStage, rate, REVIEW_RATINGS, type PlantStage, type ReviewCard, type ReviewRating } from '../../engine/review';
import { markActive, saveCard } from '../../storage/db';
import { useGame } from '../GameContext';
import { href } from '../router';
import { SpeakButton } from '../SpeakButton';
import { TopBar } from '../TopBar';

const PLANT: Record<PlantStage, string> = { seed: '🌱', sprout: '🌿', tree: '🌳', thirsty: '🥀' };

function wordFor(rc: ReviewCard): VocabItem | undefined {
  return getUnit(rc.unitId)?.vocab.find((v) => v.id === rc.itemId);
}

export function Garden() {
  const { t } = useTranslation();
  const { cards, lang, refresh } = useGame();
  const [session, setSession] = useState<ReviewCard[] | null>(null);
  const now = new Date();
  const due = cards.filter((c) => isDue(c, now));

  const finish = async () => {
    setSession(null);
    await refresh();
  };

  return (
    <>
      <TopBar current="garden" />
      <main className="page">
        <h1 className="screen-title">{t('garden.title')}</h1>
        <p className="lede">{t('garden.subtitle')}</p>

        {session ? (
          <ReviewSession queue={session} lang={lang} onFinish={() => void finish()} />
        ) : cards.length === 0 ? (
          <div className="panel empty">
            <p>{t('garden.empty')}</p>
            <a className="btn" href={href.map()}>
              {t('nav.journey')}
            </a>
          </div>
        ) : (
          <>
            <div className="garden-status">
              <p className="question">{due.length ? t('garden.due', { count: due.length }) : t('garden.noneDue')}</p>
              {due.length > 0 && (
                <button type="button" className="btn saffron" onClick={() => setSession(due)}>
                  {t('garden.water')}
                </button>
              )}
            </div>
            <ul className="plants">
              {cards.map((rc) => {
                const word = wordFor(rc);
                if (!word) return null;
                const stage = plantStage(rc, now);
                return (
                  <li key={`${rc.unitId}:${rc.itemId}`} className={`plant stage-${stage}`} data-plant={stage}>
                    <span className="plant-icon" aria-hidden="true">
                      {PLANT[stage]}
                    </span>
                    <span lang="es" className="es">
                      {word.es}
                    </span>
                    <span className="muted small">{word[lang]}</span>
                    <span className="stage-label">{t(`garden.stages.${stage}`)}</span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </main>
    </>
  );
}

function ReviewSession({ queue, lang, onFinish }: { queue: ReviewCard[]; lang: Lang; onFinish: () => void }) {
  const { t } = useTranslation();
  const [pos, setPos] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const current = queue[pos];
  const word = current ? wordFor(current) : undefined;

  useEffect(() => {
    if (word) speakSpanish(word.es);
  }, [word]);

  const grade = async (r: ReviewRating) => {
    if (!current) return;
    const now = new Date();
    try {
      await saveCard(rate(current, r, now));
      await markActive(now);
    } catch {
      setSaveFailed(true);
      return;
    }
    setSaveFailed(false);
    setRevealed(false);
    setPos(pos + 1);
  };

  return (
    <section className="panel review">
      {saveFailed && (
        <p className="feedback bad" role="alert">
          {t('errors.save')}
        </p>
      )}
      {current && word ? (
        <>
          <p className="muted small">{t('garden.remaining', { count: queue.length - pos })}</p>
          <p className="prompt-es">
            <SpeakButton text={word.es} />
            <span lang="es">{word.es}</span>
          </p>
          {revealed ? (
            <>
              <p className="meaning">{word[lang]}</p>
              <p className="question">{t('garden.howWell')}</p>
              <div className="ratings">
                {REVIEW_RATINGS.map((r) => (
                  <button key={r} type="button" className={`btn rating-${r}`} onClick={() => void grade(r)}>
                    {t(`garden.ratings.${r}`)}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <button type="button" className="btn" onClick={() => setRevealed(true)} autoFocus>
              {t('garden.showMeaning')}
            </button>
          )}
        </>
      ) : (
        <p className="question done-msg" role="status">
          {t('garden.sessionDone')}
        </p>
      )}
      <div className="panel-actions">
        <button type="button" className="btn secondary" onClick={onFinish}>
          {t('garden.finish')}
        </button>
      </div>
    </section>
  );
}
