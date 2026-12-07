import { describe, expect, it } from 'vitest';
import { getUnit } from '../content/loader';
import type { Mission } from '../content/schema';
import { chooseReply, startMission } from './mission';

const cafe = getUnit('a1-u2')!.mission;

function indexOf(m: Mission, nodeId: string, es: string): number {
  const i = m.nodes[nodeId]!.replies!.findIndex((r) => r.es === es);
  if (i < 0) throw new Error(`no reply "${es}" at ${nodeId}`);
  return i;
}

describe('missions', () => {
  it('starts at the start node with nothing answered', () => {
    expect(startMission(cafe)).toEqual({ nodeId: 'start', firstTry: 0, answered: 0, done: false, missed: false });
  });

  it('asks to retry with a hint after a wrong reply, and that question no longer counts as first try', () => {
    let s = startMission(cafe);
    const wrong = chooseReply(cafe, s, indexOf(cafe, 'start', 'La cuenta, por favor.'));
    expect(wrong.outcome).toBe('retry');
    expect(wrong.feedback?.en).toMatch(/haven't ordered/);
    expect(wrong.state.nodeId).toBe('start');

    s = chooseReply(cafe, wrong.state, indexOf(cafe, 'start', 'Un café con leche, por favor.')).state;
    expect(s.nodeId).toBe('more');
    expect(s.firstTry).toBe(0);
    expect(s.answered).toBe(1);
  });

  it('completes the café mission along the café con leche path', () => {
    let s = startMission(cafe);
    const path: [string, string][] = [
      ['start', 'Un café con leche, por favor.'],
      ['more', 'No, gracias.'],
      ['served', 'Gracias. ¿Cuánto es?'],
      ['pay', 'Aquí tienes. ¡Gracias!'],
    ];
    let last;
    for (const [node, es] of path) {
      last = chooseReply(cafe, s, indexOf(cafe, node, es));
      s = last.state;
    }
    expect(last?.outcome).toBe('complete');
    expect(s).toMatchObject({ nodeId: 'end', done: true, firstTry: 4, answered: 4 });
  });

  it('ignores replies once the mission is done', () => {
    const done = { nodeId: 'end', firstTry: 4, answered: 4, done: true, missed: false };
    expect(chooseReply(cafe, done, 0)).toEqual({ state: done, outcome: 'complete' });
  });
});
