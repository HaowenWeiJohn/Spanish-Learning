import type { Localized, Mission } from '../content/schema';

export interface MissionState {
  nodeId: string;
  /** Questions answered correctly on the first attempt. */
  firstTry: number;
  /** Questions answered correctly in total. */
  answered: number;
  done: boolean;
  /** Whether the player already got the current question wrong once. */
  missed: boolean;
}

export type MissionOutcome = 'advance' | 'retry' | 'complete';

export interface MissionStep {
  state: MissionState;
  outcome: MissionOutcome;
  feedback?: Localized;
}

function isEnding(m: Mission, nodeId: string): boolean {
  return !m.nodes[nodeId]?.replies?.length;
}

export function startMission(m: Mission): MissionState {
  return { nodeId: m.start, firstTry: 0, answered: 0, done: isEnding(m, m.start), missed: false };
}

export function chooseReply(m: Mission, s: MissionState, replyIndex: number): MissionStep {
  if (s.done) return { state: s, outcome: 'complete' };

  const reply = m.nodes[s.nodeId]?.replies?.[replyIndex];
  if (!reply) throw new Error(`No reply ${replyIndex} at mission node "${s.nodeId}"`);

  if (!reply.next) {
    return { state: { ...s, missed: true }, outcome: 'retry', feedback: reply.feedback };
  }

  const done = isEnding(m, reply.next);
  return {
    state: {
      nodeId: reply.next,
      firstTry: s.firstTry + (s.missed ? 0 : 1),
      answered: s.answered + 1,
      done,
      missed: false,
    },
    outcome: done ? 'complete' : 'advance',
  };
}
