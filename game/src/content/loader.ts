import { parse } from 'yaml';
import { regionList, unit as unitSchema, type Region, type Unit } from './schema';

const files = import.meta.glob<string>('./**/*.yaml', { query: '?raw', import: 'default', eager: true });

function parseFile<T>(path: string, schema: { parse: (v: unknown) => T }): T {
  const raw = files[path];
  if (raw === undefined) throw new Error(`Missing content file ${path}`);
  try {
    return schema.parse(parse(raw));
  } catch (err) {
    throw new Error(`Content file ${path} is invalid: ${(err as Error).message}`);
  }
}

const regions: Region[] = parseFile('./regions.yaml', regionList);

/** Problems that only show up across units: repeated ids, or two units with the same number in a region. */
export function checkUnitSet(list: Unit[]): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const slots = new Set<string>();
  for (const u of list) {
    if (ids.has(u.id)) errors.push(`Two units share the id ${u.id}`);
    ids.add(u.id);
    const slot = `${u.region}#${u.order}`;
    if (slots.has(slot)) errors.push(`Two units in ${u.region} share order ${u.order} (${u.id})`);
    slots.add(slot);
  }
  return errors;
}

const units: Unit[] = Object.keys(files)
  .filter((path) => path !== './regions.yaml')
  .map((path) => parseFile(path, unitSchema))
  .sort((a, b) => a.region.localeCompare(b.region) || a.order - b.order);

const unitSetErrors = checkUnitSet(units);
if (unitSetErrors.length) throw new Error(`Course content is invalid: ${unitSetErrors.join('; ')}`);

export function getRegions(): Region[] {
  return regions;
}

export function getAllUnits(): Unit[] {
  return units;
}

export function getUnits(regionId: string): Unit[] {
  return units.filter((u) => u.region === regionId);
}

export function getUnit(id: string): Unit | undefined {
  return units.find((u) => u.id === id);
}
