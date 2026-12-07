import * as Phaser from 'phaser';
import { useEffect, useRef, useState } from 'react';
import type { Lang } from '../content/schema';
import { E2E } from '../ui/e2e';
import type { Town } from './townMap';
import { TownScene, type TownCallbacks, type TownUnitState } from './TownScene';

interface Props extends TownCallbacks {
  town: Town;
  units: TownUnitState[];
  lang: Lang;
  label: string;
}

declare global {
  interface Window {
    __town?: { walkToDoor: (unitId: string) => void };
  }
}

/** Mounts the Phaser town inside a focusable box. Keys only move the player while the town has focus. */
export function TownCanvas({ town, units, lang, label, onNear, onEnter, onProp }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const callbacks = useRef<TownCallbacks>({ onNear, onEnter, onProp });
  callbacks.current = { onNear, onEnter, onProp };
  const unitsKey = JSON.stringify(units);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    setReady(false);
    const scene: TownScene = new TownScene({
      town,
      units: JSON.parse(unitsKey) as TownUnitState[],
      lang,
      callbacks: () => callbacks.current,
      onReady: () => {
        setReady(true);
        if (E2E) window.__town = { walkToDoor: (id) => scene.walkToDoor(id) };
      },
    });
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: el,
      width: town.width,
      height: town.height,
      backgroundColor: '#E9E4D8',
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      input: { keyboard: { target: el } },
      audio: { noAudio: true },
      banner: false,
      scene,
    });
    // Phaser re-measures the canvas only every 500 ms. Re-measure before each press so a
    // click right after the page reflows (fonts loading, scrolling) lands where it was aimed.
    const remeasure = () => game.scale.updateBounds();
    const pressEvents = ['pointerdown', 'mousedown', 'touchstart'] as const;
    for (const e of pressEvents) el.addEventListener(e, remeasure, true);
    el.focus({ preventScroll: true });
    return () => {
      for (const e of pressEvents) el.removeEventListener(e, remeasure, true);
      game.destroy(true);
      if (E2E) delete window.__town;
    };
  }, [town, unitsKey, lang]);

  return <div ref={host} className="town-canvas" data-ready={ready} tabIndex={0} role="application" aria-label={label} />;
}
