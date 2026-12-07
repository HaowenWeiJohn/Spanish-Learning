import { describe, expect, it } from 'vitest';
import { parseRoute } from './router';

describe('parseRoute', () => {
  it('reads each screen from the address hash', () => {
    expect(parseRoute('')).toEqual({ name: 'map' });
    expect(parseRoute('#/')).toEqual({ name: 'map' });
    expect(parseRoute('#/map')).toEqual({ name: 'map' });
    expect(parseRoute('#/region/a1')).toEqual({ name: 'region', id: 'a1' });
    expect(parseRoute('#/unit/a1-u2')).toEqual({ name: 'unit', id: 'a1-u2' });
    expect(parseRoute('#/garden')).toEqual({ name: 'garden' });
    expect(parseRoute('#/settings')).toEqual({ name: 'settings' });
  });

  it('falls back to the map for anything unknown', () => {
    expect(parseRoute('#/nowhere')).toEqual({ name: 'map' });
    expect(parseRoute('#/unit/')).toEqual({ name: 'map' });
  });
});
