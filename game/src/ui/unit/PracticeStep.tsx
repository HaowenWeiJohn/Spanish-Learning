import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { canSpeak, speakSpanish } from '../../audio/speak';
import type { Lang, Unit } from '../../content/schema';
import { buildExercise, isCorrect, spokenSpanish, startsWithClosingPunctuation, type Exercise } from '../../engine/exercises';
import { normalize } from '../../engine/text';
import { correctMarker, orderMarker } from '../e2e';
import { SpeakButton } from '../SpeakButton';

interface Result {
  correct: boolean;
  response: string;
  requeued: boolean;
}

export function PracticeStep({ unit, lang, onDone }: { unit: Unit; lang: Lang; onDone: (firstTry: number, total: number) => void }) {
  const { t } = useTranslation();
  const playable = useMemo(
    () => unit.practice.map((_, i) => i).filter((i) => canSpeak() || unit.practice[i]!.type !== 'listen-pick'),
    [unit],
  );
  const [queue, setQueue] = useState<number[]>(playable);
  const [pos, setPos] = useState(0);
  const [missed, setMissed] = useState<Set<number>>(new Set());
  const [firstTry, setFirstTry] = useState(0);
  const [result, setResult] = useState<Result | null>(null);

  const itemIndex = queue[pos]!;
  // pos is a dependency on purpose: an item that comes back is shuffled afresh.
  const exercise = useMemo(() => buildExercise(unit.practice[itemIndex]!, unit, lang, Math.random), [unit, itemIndex, lang, pos]);

  const answer = (response: string) => {
    if (result) return;
    const correct = isCorrect(exercise, response);
    const firstMiss = !correct && !missed.has(itemIndex);
    if (correct && !missed.has(itemIndex)) setFirstTry((n) => n + 1);
    if (firstMiss) {
      setMissed(new Set(missed).add(itemIndex));
      setQueue([...queue, itemIndex]);
    }
    if (correct) speakSpanish(spokenSpanish(exercise));
    setResult({ correct, response, requeued: firstMiss });
  };

  const next = () => {
    if (pos + 1 >= queue.length) {
      onDone(firstTry, playable.length);
      return;
    }
    setPos(pos + 1);
    setResult(null);
  };

  return (
    <section className="panel practice">
      <div className="practice-progress">
        <span className="muted small">{t('unit.progress', { n: pos + 1, total: queue.length })}</span>
        <div className="bar" aria-hidden="true">
          <span style={{ width: `${(pos / queue.length) * 100}%` }} />
        </div>
      </div>

      <ExerciseView key={`${pos}-${itemIndex}`} ex={exercise} result={result} onAnswer={answer} />

      {result && (
        <div className={`feedback ${result.correct ? 'good' : 'bad'}`} role="status">
          {result.correct ? (
            <strong>{t('unit.correct')}</strong>
          ) : (
            <>
              <strong>{t('unit.wrong')}</strong>
              <span lang={exercise.kind === 'choose-meaning' ? undefined : 'es'} className="answer">
                {exercise.answer}
              </span>
              {result.requeued && <span className="muted small">{t('unit.comesBack')}</span>}
            </>
          )}
          <button type="button" className="btn" onClick={next} autoFocus>
            {t('unit.continue')}
          </button>
        </div>
      )}
    </section>
  );
}

function optionClass(option: string, ex: Exercise, result: Result | null): string {
  if (!result) return 'option';
  if (normalize(option) === normalize(ex.answer)) return 'option right';
  if (normalize(option) === normalize(result.response)) return 'option wrong';
  return 'option';
}

function Options({ ex, options, result, onAnswer, spanish }: { ex: Exercise; options: string[]; result: Result | null; onAnswer: (s: string) => void; spanish: boolean }) {
  return (
    <div className="options">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          className={optionClass(o, ex, result)}
          disabled={Boolean(result)}
          onClick={() => onAnswer(o)}
          lang={spanish ? 'es' : undefined}
          {...correctMarker(normalize(o) === normalize(ex.answer))}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

function ExerciseView({ ex, result, onAnswer }: { ex: Exercise; result: Result | null; onAnswer: (s: string) => void }) {
  const { t } = useTranslation();

  useEffect(() => {
    if (ex.kind === 'listen-pick') speakSpanish(ex.audio);
  }, [ex]);

  switch (ex.kind) {
    case 'choose-meaning':
      return (
        <div className="exercise">
          <h2 className="ex-title">{t('unit.chooseMeaning')}</h2>
          <p className="prompt-es">
            <SpeakButton text={ex.prompt} />
            <span lang="es">{ex.prompt}</span>
          </p>
          <Options ex={ex} options={ex.options} result={result} onAnswer={onAnswer} spanish={false} />
        </div>
      );
    case 'listen-pick':
      return (
        <div className="exercise">
          <h2 className="ex-title">{t('unit.listenPick')}</h2>
          <div className="listen">
            <SpeakButton text={ex.audio} size="lg" />
          </div>
          <Options ex={ex} options={ex.options} result={result} onAnswer={onAnswer} spanish />
        </div>
      );
    case 'fill-blank':
      return (
        <div className="exercise">
          <h2 className="ex-title">{t('unit.fillBlank')}</h2>
          <p className="sentence" lang="es">
            {ex.before && <span>{ex.before} </span>}
            <span className="blank">{result ? ex.answer : ' '}</span>
            {ex.after && (
              <span>
                {startsWithClosingPunctuation(ex.after) ? '' : ' '}
                {ex.after}
              </span>
            )}
          </p>
          <p className="gloss">{ex.gloss}</p>
          <Options ex={ex} options={ex.options} result={result} onAnswer={onAnswer} spanish />
        </div>
      );
    case 'build-sentence':
      return <BuildSentence ex={ex} result={result} onAnswer={onAnswer} />;
  }
}

function BuildSentence({ ex, result, onAnswer }: { ex: Extract<Exercise, { kind: 'build-sentence' }>; result: Result | null; onAnswer: (s: string) => void }) {
  const { t } = useTranslation();
  const [chosen, setChosen] = useState<number[]>([]);
  const answerWords = useMemo(() => normalize(ex.answer).split(' '), [ex.answer]);

  // For tests: the position of each tile in the answer, or -1 for a distractor.
  const orders = useMemo(() => {
    const used = new Set<number>();
    return ex.tiles.map((tile) => {
      const i = answerWords.findIndex((w, idx) => !used.has(idx) && w === normalize(tile));
      if (i >= 0) used.add(i);
      return i;
    });
  }, [ex.tiles, answerWords]);

  const response = chosen.map((i) => ex.tiles[i]).join(' ');

  return (
    <div className="exercise">
      <h2 className="ex-title">{t('unit.buildSentence')}</h2>
      <p className="gloss big">{ex.prompt}</p>
      <div className="built" lang="es" aria-label={t('unit.buildSentence')}>
        {chosen.length === 0 && <span className="built-empty">…</span>}
        {chosen.map((i, n) => (
          <button key={`${i}-${n}`} type="button" className="tile placed" disabled={Boolean(result)} onClick={() => setChosen(chosen.filter((_, k) => k !== n))}>
            {ex.tiles[i]}
          </button>
        ))}
      </div>
      <div className="tiles" lang="es">
        {ex.tiles.map((tile, i) =>
          chosen.includes(i) ? (
            <span key={i} className="tile ghost" aria-hidden="true">
              {tile}
            </span>
          ) : (
            <button key={i} type="button" className="tile" disabled={Boolean(result)} onClick={() => setChosen([...chosen, i])} {...orderMarker(orders[i]!)}>
              {tile}
            </button>
          ),
        )}
      </div>
      {!result && (
        <div className="panel-actions">
          <button type="button" className="btn secondary" onClick={() => setChosen([])} disabled={!chosen.length}>
            {t('unit.clear')}
          </button>
          <button type="button" className="btn" onClick={() => onAnswer(response)} disabled={!chosen.length}>
            {t('unit.check')}
          </button>
        </div>
      )}
    </div>
  );
}
