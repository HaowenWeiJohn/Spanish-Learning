import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { speakSpanish } from '../../audio/speak';
import type { Lang, Localized, Unit } from '../../content/schema';
import { chooseReply, startMission } from '../../engine/mission';
import { fillName } from '../../engine/text';
import { correctMarker } from '../e2e';
import { SpeakButton } from '../SpeakButton';
import { Scene } from './Scene';

type Line = { who: 'npc'; nodeId: string } | { who: 'me'; text: string };

export function MissionStep({ unit, lang, name, onDone }: { unit: Unit; lang: Lang; name: string; onDone: (firstTry: number, total: number) => void }) {
  const { t } = useTranslation();
  const m = unit.mission;
  const [state, setState] = useState(() => startMission(m));
  const [log, setLog] = useState<Line[]>([{ who: 'npc', nodeId: m.start }]);
  const [tried, setTried] = useState<Set<number>>(new Set());
  const [feedback, setFeedback] = useState<Localized | null>(null);
  const [showTranslation, setShowTranslation] = useState(true);
  const endRef = useRef<HTMLDivElement>(null);

  const node = m.nodes[state.nodeId]!;
  const say = (s: string) => fillName(s, name);

  useEffect(() => {
    speakSpanish(say(node.npc.es));
    endRef.current?.scrollIntoView?.({ block: 'nearest' });
    // Speak each new line once, when the conversation moves on.
  }, [state.nodeId]);

  const choose = (i: number) => {
    const step = chooseReply(m, state, i);
    if (step.outcome === 'retry') {
      setTried(new Set(tried).add(i));
      setFeedback(step.feedback ?? null);
      return;
    }
    setLog([...log, { who: 'me', text: say(node.replies![i]!.es) }, { who: 'npc', nodeId: step.state.nodeId }]);
    setTried(new Set());
    setFeedback(null);
    setState(step.state);
  };

  return (
    <section className="panel mission">
      <div className="mission-head">
        <Scene place={m.scene} npc={m.npc.name} />
        <div className="mission-title">
          <h2>{m.title[lang]}</h2>
          <p className="muted">{t('unit.missionWith', { name: m.npc.name, role: m.npc.role[lang] })}</p>
        </div>
        <button type="button" className="link-btn" onClick={() => setShowTranslation(!showTranslation)}>
          {showTranslation ? t('unit.hideTranslation') : t('unit.showTranslation')}
        </button>
      </div>

      <div className="chat" aria-live="polite">
        {log.map((line, i) => {
          if (line.who === 'me') {
            return (
              <p key={i} className="bubble me" lang="es" data-reply>
                {line.text}
              </p>
            );
          }
          const npcLine = m.nodes[line.nodeId]!.npc;
          return (
            <div key={i} className="bubble npc">
              <span className="who">{m.npc.name}</span>
              <span className="line">
                <SpeakButton text={say(npcLine.es)} size="sm" />
                <span lang="es">{say(npcLine.es)}</span>
              </span>
              {showTranslation && <span className="tr">{say(npcLine[lang])}</span>}
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {feedback && (
        <div className="feedback bad" role="status">
          <strong>{feedback[lang]}</strong>
          <span>{t('unit.tryAgain')}</span>
        </div>
      )}

      {state.done ? (
        <div className="feedback good" role="status">
          <strong>{t('unit.missionDone')}</strong>
          <span>{t('unit.firstTry', { n: state.firstTry, total: state.answered })}</span>
          <button type="button" className="btn" onClick={() => onDone(state.firstTry, state.answered)} autoFocus>
            {t('unit.finishMission')}
          </button>
        </div>
      ) : (
        <div className="replies">
          <p className="question">{t('unit.chooseReply')}</p>
          {node.replies!.map((r, i) => (
            <button
              key={i}
              type="button"
              className={`reply${tried.has(i) ? ' tried' : ''}`}
              disabled={tried.has(i)}
              onClick={() => choose(i)}
              lang="es"
              data-reply
              {...correctMarker(Boolean(r.next))}
            >
              {say(r.es)}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
