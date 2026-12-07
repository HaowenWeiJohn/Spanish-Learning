import * as Phaser from 'phaser';
import type { Lang } from '../content/schema';
import { collides, nearestBuilding, propRect, type Town, type TownBuilding, type TownProp } from './townMap';

export interface TownUnitState {
  unitId: string;
  unlocked: boolean;
  done: boolean;
}

export interface TownCallbacks {
  /** The player walked up to a door (or away from one: null). */
  onNear: (building: TownBuilding | null) => void;
  /** The player pressed Space or Enter at an unlocked door. */
  onEnter: (unitId: string) => void;
  /** The player clicked a prop. */
  onProp: (prop: TownProp) => void;
}

export interface TownSceneConfig {
  town: Town;
  units: TownUnitState[];
  lang: Lang;
  callbacks: () => TownCallbacks;
  /** Called once the town is drawn and accepts input. */
  onReady?: () => void;
}

const SPEED = 200; // pixels per second
const C = {
  ground: 0xe9e4d8,
  path: 0xdccfb6,
  plaza: 0xf3ebdd,
  cobalto: 0x1d4fa0,
  azafran: 0xe9a100,
  buganvilla: 0xb8235a,
  olivo: 0x4f7a2e,
  tinta: 0x1a2230,
  wall: 0xfbf8f2,
  wood: 0x8a5a33,
  water: 0x8fb3e0,
  stone: 0xb9c6d6,
};
const FONT = '"Alegreya Sans", "PingFang SC", "Microsoft YaHei", sans-serif';

export class TownScene extends Phaser.Scene {
  private cfg: TownSceneConfig;
  private player!: Phaser.GameObjects.Container;
  private target: { x: number; y: number } | null = null;
  private keys!: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;
  private near: TownBuilding | null = null;
  private bubble?: Phaser.GameObjects.Container;

  constructor(cfg: TownSceneConfig) {
    super('town');
    this.cfg = cfg;
  }

  create(): void {
    const { town } = this.cfg;
    this.drawGround(town);
    for (const p of town.props) this.drawProp(p);
    for (const b of town.buildings) this.drawBuilding(b);
    this.player = this.drawPlayer(town.spawn.x, town.spawn.y);

    const kb = this.input.keyboard!;
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = kb.addKeys({
      up: K.UP,
      down: K.DOWN,
      left: K.LEFT,
      right: K.RIGHT,
      w: K.W,
      a: K.A,
      s: K.S,
      d: K.D,
    }) as TownScene['keys'];
    // Space and Enter belong to the town while it has focus: without this, Space scrolls the page.
    kb.addCapture([K.SPACE, K.ENTER]);
    // Listen to the key event itself: a quick tap can start and end between two frames.
    kb.on('keydown-SPACE', () => this.enterDoor());
    kb.on('keydown-ENTER', () => this.enterDoor());

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (over.length === 0) this.target = { x: pointer.worldX, y: pointer.worldY };
    });

    this.cfg.onReady?.();
  }

  update(_time: number, delta: number): void {
    const { town } = this.cfg;
    const k = this.keys;
    let dx = (k.right.isDown || k.d.isDown ? 1 : 0) - (k.left.isDown || k.a.isDown ? 1 : 0);
    let dy = (k.down.isDown || k.s.isDown ? 1 : 0) - (k.up.isDown || k.w.isDown ? 1 : 0);

    if (dx || dy) {
      this.target = null;
    } else if (this.target) {
      const tx = this.target.x - this.player.x;
      const ty = this.target.y - this.player.y;
      if (Math.hypot(tx, ty) < 4) this.target = null;
      else {
        dx = tx;
        dy = ty;
      }
    }

    if (dx || dy) {
      const len = Math.hypot(dx, dy);
      const step = (SPEED * delta) / 1000;
      const mx = (dx / len) * step;
      const my = (dy / len) * step;
      let moved = false;
      if (!collides(this.player.x + mx, this.player.y, town)) {
        this.player.x += mx;
        moved = true;
      }
      if (!collides(this.player.x, this.player.y + my, town)) {
        this.player.y += my;
        moved = true;
      }
      if (!moved) this.target = null;
    }

    this.checkDoor();
  }

  private enterDoor(): void {
    if (this.near && this.unitState(this.near.unitId)?.unlocked) this.cfg.callbacks().onEnter(this.near.unitId);
  }

  /** Test hook: put the player at a door at once. */
  walkToDoor(unitId: string): void {
    const b = this.cfg.town.buildings.find((x) => x.unitId === unitId);
    if (!b) return;
    this.target = null;
    this.player.setPosition(b.door.x, b.door.y);
    this.checkDoor();
  }

  private unitState(unitId: string): TownUnitState | undefined {
    return this.cfg.units.find((u) => u.unitId === unitId);
  }

  private checkDoor(): void {
    const near = nearestBuilding(this.player.x, this.player.y, this.cfg.town.buildings);
    if (near !== this.near) {
      this.near = near;
      this.cfg.callbacks().onNear(near);
    }
  }

  private drawGround(town: Town): void {
    const g = this.add.graphics();
    g.fillStyle(C.ground).fillRect(0, 0, town.width, town.height);
    g.lineStyle(44, C.path, 1);
    const plaza = town.props.find((p) => p.kind === 'fountain')!;
    for (const b of town.buildings) g.lineBetween(plaza.x, plaza.y, b.door.x, b.door.y);
    g.lineBetween(plaza.x, plaza.y, town.spawn.x, town.height);
    g.fillStyle(C.plaza).fillCircle(plaza.x, plaza.y + 10, 150);
    g.lineStyle(3, C.path).strokeCircle(plaza.x, plaza.y + 10, 150);
  }

  private label(x: number, y: number, text: string, size = 16, color = '#1A2230'): Phaser.GameObjects.Text {
    return this.add.text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: 'bold' }).setOrigin(0.5);
  }

  private drawBuilding(b: TownBuilding): void {
    const state = this.unitState(b.unitId);
    const locked = !state?.unlocked;
    const g = this.add.graphics();

    if (b.kind === 'building') {
      const roof = b.place === 'cafe' ? C.buganvilla : C.cobalto;
      g.fillStyle(C.wall).fillRect(b.x, b.y + 30, b.w, b.h - 30);
      g.lineStyle(3, C.tinta).strokeRect(b.x, b.y + 30, b.w, b.h - 30);
      g.fillStyle(roof).fillTriangle(b.x - 12, b.y + 34, b.x + b.w / 2, b.y - 14, b.x + b.w + 12, b.y + 34);
      if (b.place === 'cafe') {
        for (let i = 0; i < 10; i++) {
          g.fillStyle(i % 2 ? 0xffffff : C.azafran).fillRect(b.x + i * (b.w / 10), b.y + 34, b.w / 10, 18);
        }
      } else {
        g.fillStyle(0x2f4a3a).fillRect(b.x + 20, b.y + 50, 70, 40);
        g.fillStyle(0xcfe1f7).fillRect(b.x + b.w - 70, b.y + 50, 50, 40);
      }
      g.fillStyle(C.wood).fillRect(b.door.x - 18, b.y + b.h - 56, 36, 56);
      g.fillStyle(C.azafran).fillCircle(b.door.x + 10, b.y + b.h - 28, 3);
      this.label(b.x + b.w / 2, b.y + 14, b.label.es, 19, '#FFFFFF').setDepth(2);
    } else {
      // The plaza unit is a person: Lucía, waiting by the fountain.
      g.fillStyle(C.buganvilla).fillRoundedRect(b.x, b.y + 16, b.w, b.h - 16, 10);
      g.fillStyle(0xd9a77c).fillCircle(b.x + b.w / 2, b.y + 10, 11);
      g.fillStyle(0x3b2416).fillCircle(b.x + b.w / 2, b.y + 4, 9);
      this.label(b.x + b.w / 2, b.y - 26, b.label.es, 18);
    }

    if (locked) this.drawLock(b.door.x, b.kind === 'building' ? b.y + b.h - 34 : b.y - 52);
    if (state?.done) this.drawCheck(b.kind === 'building' ? b.x + b.w - 6 : b.x + b.w + 16, b.kind === 'building' ? b.y + 42 : b.y + 20);

    const zone = this.add.zone(b.x + b.w / 2, b.y + b.h / 2, b.w, b.h).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => {
      this.target = { x: b.door.x, y: b.door.y };
    });
  }

  private drawLock(x: number, y: number): void {
    const g = this.add.graphics().setDepth(3);
    g.fillStyle(C.tinta, 0.85).fillRoundedRect(x - 14, y - 4, 28, 22, 4);
    g.lineStyle(4, C.tinta, 0.85).strokeCircle(x, y - 6, 8);
    g.fillStyle(C.azafran).fillCircle(x, y + 7, 3);
  }

  private drawCheck(x: number, y: number): void {
    const g = this.add.graphics().setDepth(3);
    g.fillStyle(C.olivo).fillCircle(x, y, 14);
    g.lineStyle(4, 0xffffff).beginPath().moveTo(x - 7, y).lineTo(x - 2, y + 5).lineTo(x + 7, y - 5).strokePath();
  }

  private drawProp(p: TownProp): void {
    const g = this.add.graphics();
    const r = propRect(p);
    switch (p.kind) {
      case 'fountain':
        g.fillStyle(C.stone).fillEllipse(p.x, p.y + 10, p.w, p.h - 10);
        g.fillStyle(C.water).fillEllipse(p.x, p.y + 8, p.w - 20, p.h - 30);
        g.fillStyle(C.stone).fillRect(p.x - 6, p.y - 30, 12, 36);
        g.fillStyle(C.water).fillCircle(p.x, p.y - 34, 9);
        break;
      case 'tree':
        g.fillStyle(C.wood).fillRect(p.x - 5, p.y, 10, 22);
        g.fillStyle(C.olivo).fillCircle(p.x, p.y - 6, 26);
        break;
      case 'bench':
        g.fillStyle(C.wood).fillRoundedRect(r.x, r.y, r.w, 10, 3).fillRect(r.x + 6, r.y + 10, 6, 14).fillRect(r.x + r.w - 12, r.y + 10, 6, 14);
        break;
      case 'lamp':
        g.fillStyle(C.tinta).fillRect(p.x - 3, p.y - 46, 6, 54);
        g.fillStyle(C.azafran).fillCircle(p.x, p.y - 50, 9);
        break;
      case 'cat':
        g.fillStyle(0x3a3a3a).fillEllipse(p.x, p.y, 28, 16).fillCircle(p.x + 14, p.y - 8, 8);
        g.fillTriangle(p.x + 9, p.y - 13, p.x + 12, p.y - 22, p.x + 16, p.y - 14);
        g.fillTriangle(p.x + 15, p.y - 14, p.x + 20, p.y - 22, p.x + 21, p.y - 11);
        break;
      case 'flowers':
        for (let i = 0; i < 6; i++) {
          g.fillStyle(C.olivo).fillRect(r.x + 6 + i * 11, p.y, 3, 14);
          g.fillStyle(i % 2 ? C.buganvilla : C.azafran).fillCircle(r.x + 7 + i * 11, p.y - 2, 6);
        }
        break;
      case 'house':
        g.fillStyle(C.wall).fillRect(r.x, r.y + 20, r.w, r.h - 20);
        g.lineStyle(3, C.tinta).strokeRect(r.x, r.y + 20, r.w, r.h - 20);
        g.fillStyle(0xc65d3b).fillTriangle(r.x - 10, r.y + 24, p.x, r.y - 16, r.x + r.w + 10, r.y + 24);
        g.fillStyle(C.cobalto).fillRect(p.x - 14, r.y + r.h - 38, 28, 38);
        g.fillStyle(0xcfe1f7).fillRect(r.x + 16, r.y + 34, 26, 22).fillRect(r.x + r.w - 42, r.y + 34, 26, 22);
        break;
      case 'bike':
        g.lineStyle(4, C.tinta).strokeCircle(p.x - 16, p.y + 4, 11).strokeCircle(p.x + 16, p.y + 4, 11);
        g.lineStyle(4, C.buganvilla).lineBetween(p.x - 16, p.y + 4, p.x, p.y - 8).lineBetween(p.x, p.y - 8, p.x + 16, p.y + 4);
        break;
    }

    const zone = this.add.zone(p.x, p.y, Math.max(p.w, 36), Math.max(p.h, 36)).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => {
      this.showBubble(p);
      this.cfg.callbacks().onProp(p);
    });
  }

  private showBubble(p: TownProp): void {
    this.bubble?.destroy();
    const text = this.add.text(0, 0, `${p.es}\n${p[this.cfg.lang]}`, {
      fontFamily: FONT,
      fontSize: '17px',
      color: '#1A2230',
      align: 'center',
      fontStyle: 'bold',
    });
    text.setOrigin(0.5);
    const w = text.width + 24;
    const h = text.height + 14;
    const bg = this.add.graphics();
    bg.fillStyle(0xffffff).fillRoundedRect(-w / 2, -h / 2, w, h, 10);
    bg.lineStyle(2, C.cobalto).strokeRoundedRect(-w / 2, -h / 2, w, h, 10);
    const y = Math.max(h, p.y - p.h / 2 - h / 2 - 12);
    this.bubble = this.add.container(p.x, y, [bg, text]).setDepth(10);
    this.time.delayedCall(2500, () => this.bubble?.destroy());
  }

  private drawPlayer(x: number, y: number): Phaser.GameObjects.Container {
    const body = this.add.circle(0, 0, 14, C.cobalto).setStrokeStyle(3, 0xffffff);
    const tag = this.add.text(0, -26, 'tú', { fontFamily: FONT, fontSize: '15px', color: '#1D4FA0', fontStyle: 'bold' }).setOrigin(0.5);
    return this.add.container(x, y, [body, tag]).setDepth(5);
  }
}
