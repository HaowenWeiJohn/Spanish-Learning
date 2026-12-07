import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { speakSpanish } from '../../audio/speak';
import { getRegions, getUnits } from '../../content/loader';
import { isUnitUnlocked } from '../../engine/progress';
import { TOWN_A1, type TownBuilding, type TownProp } from '../../game/townMap';
import { useGame } from '../GameContext';
import { go, href } from '../router';
import { TopBar } from '../TopBar';

// Phaser is large: load it only when a town is opened.
const TownCanvas = lazy(() => import('../../game/TownCanvas').then((m) => ({ default: m.TownCanvas })));

export function Region({ id }: { id: string }) {
  const { t } = useTranslation();
  const { lang, done } = useGame();
  const region = getRegions().find((r) => r.id === id);
  const units = useMemo(() => getUnits(id), [id]);
  const [status, setStatus] = useState<string>('');

  const unitStates = useMemo(
    () => units.map((u) => ({ unitId: u.id, unlocked: isUnitUnlocked(units, done, u.id), done: done.has(u.id) })),
    [units, done],
  );

  const buildingName = (unitId: string) => TOWN_A1.buildings.find((b) => b.unitId === unitId)?.label.es ?? unitId;

  const onNear = useCallback(
    (b: TownBuilding | null) => {
      if (!b) return setStatus('');
      const idx = units.findIndex((u) => u.id === b.unitId);
      const unlocked = isUnitUnlocked(units, done, b.unitId);
      setStatus(unlocked ? t('region.doorPrompt', { name: b.label.es }) : t('region.lockedDoor', { name: buildingName(units[idx - 1]?.id ?? '') }));
    },
    [units, done, t],
  );
  const onEnter = useCallback((unitId: string) => go(href.unit(unitId)), []);
  const onProp = useCallback(
    (p: TownProp) => {
      speakSpanish(p.es);
      setStatus(`${p.es} · ${p[lang]}`);
    },
    [lang],
  );

  if (!region || !region.open) {
    return (
      <>
        <TopBar current="map" />
        <main className="page narrow">
          <p className="notice">{t('map.comingLater')}</p>
          <a className="btn" href={href.map()}>
            {t('nav.back')}
          </a>
        </main>
      </>
    );
  }

  return (
    <>
      <TopBar current="map" />
      <main className="page region-page">
        <a className="link-btn" href={href.map()}>
          ← {t('nav.journey')}
        </a>
        <h1 className="screen-title" lang="es">
          {region.place}
        </h1>
        <p className="lede">{t('region.walkHint')}</p>

        <div className="region-layout">
          <div className="town-wrap">
            <Suspense fallback={<div className="town-canvas" aria-busy="true" />}>
              <TownCanvas
                town={TOWN_A1}
                units={unitStates}
                lang={lang}
                label={t('region.canvasLabel', { place: region.place })}
                onNear={onNear}
                onEnter={onEnter}
                onProp={onProp}
              />
            </Suspense>
            <p className="town-status" role="status" aria-live="polite">
              {status}
            </p>
          </div>

          <aside className="unit-list-wrap">
            <h2>{t('region.units')}</h2>
            <ol className="unit-list" aria-label={t('region.units')}>
              {units.map((u) => {
                const unlocked = isUnitUnlocked(units, done, u.id);
                const finished = done.has(u.id);
                return (
                  <li key={u.id} className={`unit-item${finished ? ' done' : ''}${unlocked ? '' : ' locked'}`}>
                    <span className="unit-n">{u.order}</span>
                    <span className="unit-names">
                      <strong lang="es">{u.title.es}</strong>
                      <span className="muted small">
                        {u.title[lang]} · {buildingName(u.id)}
                      </span>
                      {finished && <span className="done-tag">✓ {t('region.done')}</span>}
                      {!unlocked && <span className="muted small">{t('region.locked')}</span>}
                    </span>
                    {unlocked && (
                      <a className={`btn ${finished ? 'secondary' : ''}`} href={href.unit(u.id)}>
                        {finished ? t('region.replay') : t('region.play')}
                      </a>
                    )}
                  </li>
                );
              })}
            </ol>
          </aside>
        </div>
      </main>
    </>
  );
}
