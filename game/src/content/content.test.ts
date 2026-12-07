import { describe, expect, it } from 'vitest';
import { checkUnitSet, getAllUnits, getRegions, getUnit, getUnits } from './loader';
import { unit as unitSchema, type Localized, type Mission, type Unit } from './schema';

function allUnits(): Unit[] {
  return getAllUnits();
}

/** A deep copy of a real unit, to break on purpose. */
function copyOf(id: string): Unit {
  return structuredClone(getUnit(id)!);
}

function problems(u: Unit): string {
  const r = unitSchema.safeParse(u);
  return r.success ? '' : r.error.issues.map((i) => i.message).join(' | ');
}

/** Walks any value and yields every object that has exactly the `en`/`zh` shape. */
function* localizedValues(value: unknown): Generator<Localized> {
  if (Array.isArray(value)) {
    for (const v of value) yield* localizedValues(v);
  } else if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    if ('en' in obj && 'zh' in obj) yield obj as unknown as Localized;
    for (const v of Object.values(obj)) yield* localizedValues(v);
  }
}

function reachableNodes(m: Mission): Set<string> {
  const seen = new Set<string>();
  const queue = [m.start];
  while (queue.length) {
    const id = queue.shift()!;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const r of m.nodes[id]?.replies ?? []) if (r.next) queue.push(r.next);
  }
  return seen;
}

describe('course content', () => {
  it('lists six regions with only A1 open', () => {
    const regions = getRegions();
    expect(regions.map((r) => r.id)).toEqual(['a1', 'a2', 'b1', 'b2', 'c1', 'c2']);
    expect(regions.filter((r) => r.open).map((r) => r.id)).toEqual(['a1']);
  });

  it('has the three A1 units in order', () => {
    expect(getUnits('a1').map((u) => u.id)).toEqual(['a1-u1', 'a1-u2', 'a1-u3']);
    expect(getUnit('a1-u2')?.place).toBe('cafe');
    expect(getUnit('nope')).toBeUndefined();
  });

  it('points every practice item at a word from its own unit', () => {
    for (const unit of allUnits()) {
      const ids = new Set(unit.vocab.map((v) => v.id));
      for (const item of unit.practice) {
        if (item.type === 'choose-meaning' || item.type === 'listen-pick') {
          expect(ids, `${unit.id} practice -> ${item.vocab}`).toContain(item.vocab);
        }
      }
    }
  });

  it('keeps each fill-blank answer among its options', () => {
    for (const unit of allUnits()) {
      for (const item of unit.practice) {
        if (item.type === 'fill-blank') expect(item.options, unit.id).toContain(item.answer);
      }
    }
  });

  it('gives every unit at least 4 words and 8 practice items', () => {
    for (const unit of allUnits()) {
      expect(unit.vocab.length, unit.id).toBeGreaterThanOrEqual(4);
      expect(unit.practice.length, unit.id).toBeGreaterThanOrEqual(8);
    }
  });

  it('only links mission replies to nodes that exist', () => {
    for (const unit of allUnits()) {
      const m = unit.mission;
      expect(m.nodes[m.start], `${unit.id} start`).toBeDefined();
      for (const [id, node] of Object.entries(m.nodes)) {
        for (const r of node.replies ?? []) {
          if (r.next) expect(m.nodes[r.next], `${unit.id} ${id} -> ${r.next}`).toBeDefined();
        }
      }
    }
  });

  it('lets every mission reach an ending, with an accepted reply at every question', () => {
    for (const unit of allUnits()) {
      const m = unit.mission;
      const reachable = reachableNodes(m);
      const endings = [...reachable].filter((id) => !m.nodes[id]!.replies?.length);
      expect(endings.length, `${unit.id} ending`).toBeGreaterThan(0);
      for (const id of reachable) {
        const replies = m.nodes[id]!.replies;
        if (replies?.length) {
          expect(replies.some((r) => r.next), `${unit.id} ${id} accepted reply`).toBe(true);
          for (const r of replies) expect(Boolean(r.next) !== Boolean(r.feedback), `${unit.id} ${id} "${r.es}"`).toBe(true);
        }
      }
    }
  });

  it('has every learner-facing text in both English and Chinese', () => {
    const everything = [getRegions(), allUnits()];
    let count = 0;
    for (const loc of localizedValues(everything)) {
      count++;
      expect(loc.en.trim(), JSON.stringify(loc)).not.toBe('');
      expect(loc.zh.trim(), JSON.stringify(loc)).not.toBe('');
    }
    expect(count).toBeGreaterThan(50);
  });
});

describe('content checks catch typos before players see them', () => {
  it('accepts the real units', () => {
    for (const u of allUnits()) expect(problems(u), u.id).toBe('');
  });

  it('rejects a misspelled region', () => {
    const u = copyOf('a1-u1');
    (u as { region: string }).region = 'a7';
    expect(problems(u)).not.toBe('');
  });

  it('rejects two words with the same id in a unit', () => {
    const u = copyOf('a1-u1');
    u.vocab[1] = { ...u.vocab[1]!, id: u.vocab[0]!.id };
    expect(problems(u)).toMatch(/duplicate word id/i);
  });

  it('rejects two words with the same meaning, which would make a question ambiguous', () => {
    const u = copyOf('a1-u1');
    u.vocab[1] = { ...u.vocab[1]!, zh: u.vocab[0]!.zh };
    expect(problems(u)).toMatch(/same meaning/i);
  });

  it('rejects a practice item that names a missing word', () => {
    const u = copyOf('a1-u1');
    u.practice[0] = { type: 'choose-meaning', vocab: 'nope' };
    expect(problems(u)).toMatch(/nope/);
  });

  it('rejects a mission reply that leads nowhere', () => {
    const u = copyOf('a1-u2');
    u.mission.nodes.start!.replies![1] = { es: 'Un café, por favor.', next: 'nowhere' };
    expect(problems(u)).toMatch(/nowhere/);
  });

  it('rejects a reply that is both accepted and rejected', () => {
    const u = copyOf('a1-u2');
    u.mission.nodes.start!.replies![1] = { es: 'Un café.', next: 'more', feedback: { en: 'x', zh: 'x' } };
    expect(problems(u)).not.toBe('');
  });

  it('rejects two units with the same id or the same number in a region', () => {
    const a = copyOf('a1-u1');
    const b = copyOf('a1-u2');
    expect(checkUnitSet([a, { ...b, id: a.id }]).join(' ')).toMatch(/a1-u1/);
    expect(checkUnitSet([a, { ...b, order: a.order }]).join(' ')).toMatch(/order/i);
    expect(checkUnitSet(allUnits())).toEqual([]);
  });
});
