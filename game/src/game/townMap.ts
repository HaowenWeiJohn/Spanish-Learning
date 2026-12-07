import type { Glossed, Place } from '../content/schema';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A place in town where a unit starts. Walk to its door to go in. */
export interface TownBuilding extends Rect {
  unitId: string;
  place: Place;
  kind: 'npc' | 'building';
  label: Glossed;
  door: { x: number; y: number };
}

/** Something you can click to hear its Spanish name. x/y is its centre. */
export interface TownProp extends Glossed {
  id: string;
  kind: 'fountain' | 'tree' | 'bench' | 'lamp' | 'cat' | 'flowers' | 'house' | 'bike';
  x: number;
  y: number;
  w: number;
  h: number;
  solid: boolean;
}

export interface Town {
  width: number;
  height: number;
  spawn: { x: number; y: number };
  buildings: TownBuilding[];
  props: TownProp[];
}

export const PLAYER_RADIUS = 14;
export const DOOR_RADIUS = 48;

export const TOWN_A1: Town = {
  width: 960,
  height: 600,
  spawn: { x: 480, y: 540 },
  buildings: [
    {
      unitId: 'a1-u1',
      place: 'plaza',
      kind: 'npc',
      label: { es: 'La plaza', en: 'the plaza', zh: '广场' },
      x: 550,
      y: 275,
      w: 28,
      h: 40,
      door: { x: 564, y: 342 },
    },
    {
      unitId: 'a1-u2',
      place: 'cafe',
      kind: 'building',
      label: { es: 'El café', en: 'the café', zh: '咖啡馆' },
      x: 670,
      y: 50,
      w: 230,
      h: 150,
      door: { x: 785, y: 224 },
    },
    {
      unitId: 'a1-u3',
      place: 'school',
      kind: 'building',
      label: { es: 'La escuela', en: 'the school', zh: '学校' },
      x: 60,
      y: 50,
      w: 230,
      h: 150,
      door: { x: 175, y: 224 },
    },
  ],
  props: [
    { id: 'fuente', es: 'la fuente', en: 'the fountain', zh: '喷泉', kind: 'fountain', x: 480, y: 300, w: 110, h: 80, solid: true },
    { id: 'arbol', es: 'el árbol', en: 'the tree', zh: '树', kind: 'tree', x: 360, y: 180, w: 50, h: 50, solid: true },
    { id: 'arbol2', es: 'el árbol', en: 'the tree', zh: '树', kind: 'tree', x: 600, y: 430, w: 50, h: 50, solid: true },
    { id: 'banco', es: 'el banco', en: 'the bench', zh: '长椅', kind: 'bench', x: 380, y: 400, w: 70, h: 24, solid: true },
    { id: 'farola', es: 'la farola', en: 'the street lamp', zh: '路灯', kind: 'lamp', x: 590, y: 200, w: 14, h: 14, solid: true },
    { id: 'gato', es: 'el gato', en: 'the cat', zh: '猫', kind: 'cat', x: 250, y: 330, w: 30, h: 20, solid: false },
    { id: 'flores', es: 'las flores', en: 'the flowers', zh: '花', kind: 'flowers', x: 720, y: 310, w: 70, h: 30, solid: false },
    { id: 'casa', es: 'la casa', en: 'the house', zh: '房子', kind: 'house', x: 150, y: 480, w: 160, h: 90, solid: true },
    { id: 'bicicleta', es: 'la bicicleta', en: 'the bicycle', zh: '自行车', kind: 'bike', x: 830, y: 480, w: 56, h: 28, solid: false },
  ],
};

export function propRect(p: TownProp): Rect {
  return { x: p.x - p.w / 2, y: p.y - p.h / 2, w: p.w, h: p.h };
}

function solidRects(town: Town): Rect[] {
  return [...town.buildings, ...town.props.filter((p) => p.solid).map(propRect)];
}

/** True when a player standing at (x, y) would overlap a wall, a solid prop, or the map edge. */
export function collides(x: number, y: number, town: Town, r = PLAYER_RADIUS): boolean {
  if (x < r || y < r || x > town.width - r || y > town.height - r) return true;
  return solidRects(town).some((b) => x > b.x - r && x < b.x + b.w + r && y > b.y - r && y < b.y + b.h + r);
}

/** The building whose door is closest to (px, py), if one is within reach. */
export function nearestBuilding(px: number, py: number, buildings: TownBuilding[], radius = DOOR_RADIUS): TownBuilding | null {
  let best: TownBuilding | null = null;
  let bestDist = radius;
  for (const b of buildings) {
    const d = Math.hypot(b.door.x - px, b.door.y - py);
    if (d <= bestDist) {
      best = b;
      bestDist = d;
    }
  }
  return best;
}
