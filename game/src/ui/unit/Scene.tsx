import type { CSSProperties } from 'react';
import type { Place } from '../../content/schema';

const NPC_LOOK: Record<string, { shirt: string; hair: string; skin: string }> = {
  Lucía: { shirt: 'var(--buganvilla)', hair: '#3b2416', skin: '#d9a77c' },
  'Doña Carmen': { shirt: 'var(--olivo)', hair: '#9a9a9a', skin: '#c68b5e' },
  Mateo: { shirt: 'var(--cobalto)', hair: '#1f1a17', skin: '#b97a50' },
};

/** A small illustrated backdrop for a mission, drawn with CSS. */
export function Scene({ place, npc }: { place: Place; npc: string }) {
  const look = NPC_LOOK[npc] ?? { shirt: 'var(--cobalto)', hair: '#2b2b2b', skin: '#c68b5e' };
  const style = { '--shirt': look.shirt, '--hair': look.hair, '--skin': look.skin } as CSSProperties;
  return (
    <div className={`scene scene-${place}`} aria-hidden="true">
      {place === 'plaza' && (
        <>
          <div className="sun" />
          <div className="tree t1" />
          <div className="tree t2" />
          <div className="fountain">
            <div className="spout" />
          </div>
        </>
      )}
      {place === 'cafe' && (
        <>
          <div className="awning" />
          <div className="shelf">
            <span />
            <span />
            <span />
          </div>
          <div className="cup" />
        </>
      )}
      {place === 'school' && (
        <div className="chalkboard">
          <span lang="es">¡Hola, clase!</span>
          <span lang="es">yo hablo · tú hablas</span>
        </div>
      )}
      <div className="npc" style={style}>
        <div className="npc-hair" />
        <div className="npc-head" />
        <div className="npc-body" />
      </div>
      <div className="ground" />
    </div>
  );
}
