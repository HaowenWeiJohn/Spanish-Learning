import { describe, expect, it } from 'vitest';
import { getUnits } from '../content/loader';
import { collides, nearestBuilding, TOWN_A1 } from './townMap';

const cafe = TOWN_A1.buildings.find((b) => b.unitId === 'a1-u2')!;

describe('the A1 town', () => {
  it('has exactly one building for every A1 unit, at that unit’s place', () => {
    for (const unit of getUnits('a1')) {
      const matches = TOWN_A1.buildings.filter((b) => b.unitId === unit.id);
      expect(matches, unit.id).toHaveLength(1);
      expect(matches[0]!.place).toBe(unit.place);
    }
  });

  it('labels every building and prop in Spanish, English and Chinese', () => {
    for (const thing of [...TOWN_A1.buildings.map((b) => b.label), ...TOWN_A1.props]) {
      expect(thing.es.trim()).not.toBe('');
      expect(thing.en.trim()).not.toBe('');
      expect(thing.zh.trim()).not.toBe('');
    }
  });

  it('starts the player somewhere open', () => {
    expect(collides(TOWN_A1.spawn.x, TOWN_A1.spawn.y, TOWN_A1)).toBe(false);
  });

  it('keeps every door reachable', () => {
    for (const b of TOWN_A1.buildings) expect(collides(b.door.x, b.door.y, TOWN_A1), b.unitId).toBe(false);
  });
});

describe('nearestBuilding', () => {
  it('finds the café when the player stands at its door', () => {
    expect(nearestBuilding(cafe.door.x, cafe.door.y + 10, TOWN_A1.buildings)?.unitId).toBe('a1-u2');
  });

  it('finds nothing in the middle of an empty street', () => {
    expect(nearestBuilding(TOWN_A1.spawn.x, TOWN_A1.spawn.y, TOWN_A1.buildings)).toBeNull();
  });
});

describe('collides', () => {
  it('blocks walking into a building or off the map', () => {
    expect(collides(cafe.x + cafe.w / 2, cafe.y + cafe.h / 2, TOWN_A1)).toBe(true);
    expect(collides(-5, 100, TOWN_A1)).toBe(true);
    expect(collides(100, TOWN_A1.height + 5, TOWN_A1)).toBe(true);
  });
});
