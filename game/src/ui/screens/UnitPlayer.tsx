import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getUnit, getUnits } from '../../content/loader';
import type { Unit } from '../../content/schema';
import { isUnitUnlocked } from '../../engine/progress';
import { useGame } from '../GameContext';
import { href } from '../router';
import { TopBar } from '../TopBar';
import { GrowStep } from '../unit/GrowStep';
import { LearnStep } from '../unit/LearnStep';
import { MissionStep } from '../unit/MissionStep';
import { PracticeStep } from '../unit/PracticeStep';

const STEPS = ['learn', 'practice', 'mission', 'grow'] as const;
type Step = (typeof STEPS)[number];

export function UnitPlayer({ id }: { id: string }) {
  const { t } = useTranslation();
  const { done } = useGame();
  const unit = getUnit(id);

  if (!unit || !isUnitUnlocked(getUnits(unit.region), done, unit.id)) {
    return (
      <>
        <TopBar current="map" />
        <main className="page narrow">
          <p className="notice">{unit ? t('region.locked') : t('unit.notFound')}</p>
          <a className="btn" href={unit ? href.region(unit.region) : href.map()}>
            {t('nav.back')}
          </a>
        </main>
      </>
    );
  }
  // The key restarts the unit cleanly when moving between units.
  return <UnitRun key={unit.id} unit={unit} />;
}

function UnitRun({ unit }: { unit: Unit }) {
  const { t } = useTranslation();
  const { lang, settings } = useGame();
  const [step, setStep] = useState<Step>('learn');
  const [score, setScore] = useState({ firstTry: 0, total: 0 });

  const addScore = (firstTry: number, total: number) => setScore((s) => ({ firstTry: s.firstTry + firstTry, total: s.total + total }));

  return (
    <>
      <TopBar current="map" />
      <main className="page unit-page">
        <div className="unit-head">
          <a className="link-btn" href={href.region(unit.region)}>
            ← {t('unit.leave')}
          </a>
          <p className="muted small">
            {unit.region.toUpperCase()} · {t('region.unitN', { n: unit.order })}
          </p>
          <h1 className="unit-title" lang="es">
            {unit.title.es}
          </h1>
          <p className="muted">{unit.title[lang]}</p>
          <ol className="steps">
            {STEPS.map((s, i) => (
              <li key={s} data-step={s} aria-current={s === step ? 'step' : undefined} className={STEPS.indexOf(step) > i ? 'past' : undefined}>
                <span className="step-n">{i + 1}</span>
                {t(`unit.steps.${s}`)}
              </li>
            ))}
          </ol>
        </div>

        {step === 'learn' && <LearnStep unit={unit} lang={lang} onDone={() => setStep('practice')} />}
        {step === 'practice' && (
          <PracticeStep
            unit={unit}
            lang={lang}
            onDone={(f, n) => {
              addScore(f, n);
              setStep('mission');
            }}
          />
        )}
        {step === 'mission' && (
          <MissionStep
            unit={unit}
            lang={lang}
            name={settings.name}
            onDone={(f, n) => {
              addScore(f, n);
              setStep('grow');
            }}
          />
        )}
        {step === 'grow' && <GrowStep unit={unit} lang={lang} firstTry={score.firstTry} total={score.total} />}
      </main>
    </>
  );
}
