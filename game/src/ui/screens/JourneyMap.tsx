import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { getRegions, getUnits } from '../../content/loader';
import { useGame } from '../GameContext';
import { href } from '../router';
import { TopBar } from '../TopBar';

export function JourneyMap() {
  const { t } = useTranslation();
  const { lang, done, streak, dueCount } = useGame();
  const regions = getRegions();
  const a1Units = getUnits('a1');
  const a1Done = a1Units.filter((u) => done.has(u.id)).length;

  return (
    <>
      <TopBar current="map" />
      <main className="page">
        <h1 className="screen-title">{t('map.title')}</h1>
        <p className="lede">{t('map.subtitle')}</p>

        <section className="status-strip">
          <p className="stat">
            <span className="stat-dot" style={{ '--c': 'var(--buganvilla)' } as CSSProperties} aria-hidden="true" />
            {t('map.streak', { count: streak })}
          </p>
          <p className="stat">
            <span className="stat-dot" aria-hidden="true" />
            {t('map.unitsDone', { done: a1Done, total: a1Units.length })}
          </p>
          <p className="stat">
            <span className="stat-dot" style={{ '--c': 'var(--olivo)' } as CSSProperties} aria-hidden="true" />
            {dueCount ? t('map.gardenDue', { count: dueCount }) : t('map.gardenNone')}
          </p>
          <a className="btn saffron" href={href.garden()}>
            {t('map.openGarden')}
          </a>
        </section>

        <div className="journey">
          <svg className="journey-path" viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true">
            <path
              d="M50 30 C100 30,100 78,150 78 S200 30,250 30 S300 78,350 78 S400 30,450 30 S500 78,550 78"
              fill="none"
              stroke="var(--cobalto)"
              strokeWidth="3"
              strokeDasharray="2 9"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <ol className="stops">
            {regions.map((r) => (
              <li key={r.id} className={`stop level-${r.id}${r.open ? ' open' : ''}`}>
                <div className="level-badge">{r.id.toUpperCase()}</div>
                <div className="stop-card">
                  <div className="azulejo stop-band" aria-hidden="true" />
                  <div className="stop-body">
                    <h2 lang="es">{r.place}</h2>
                    <p>{r.can[lang]}</p>
                    <p className="meta">
                      {r.hours[lang]}
                      <br />
                      {t('map.accent')}: {r.accent[lang]}
                    </p>
                    {r.open ? (
                      <a className="btn block" href={href.region(r.id)}>
                        {t('map.enter', { place: r.place })}
                      </a>
                    ) : (
                      <p className="coming">{t('map.comingLater')}</p>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <p className="muted small">{t('map.hoursNote')}</p>
      </main>
    </>
  );
}
