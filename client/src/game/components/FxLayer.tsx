// Capa de efectos sobre la partida: lo ganado que flota, puntos, letreros y recursos que vuelan.
import { useLayoutEffect, useRef } from 'react';
import { BagChips } from '../../ui/Chip.tsx';
import { Icon } from '../../ui/icons.tsx';
import type { Fx } from '../controller.ts';

/** Un recurso sale volando de su casilla a la mano de quien lo recibe. */
function Seed({ fx }: { fx: Extract<Fx, { kind: 'seed' }> }) {
  const el = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const { from, to, delay } = fx;
    el.current?.animate([
      { transform: `translate(${from.x}px,${from.y}px) scale(.3)`, opacity: 0 },
      { transform: `translate(${from.x}px,${from.y - 46}px) scale(1.25)`, opacity: 1, offset: 0.3 },
      { transform: `translate(${to.x}px,${to.y}px) scale(.6)`, opacity: 0.9 },
    ], { duration: 1000, delay: delay * 90, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'both' });
  }, [fx]);
  return <span ref={el} className={`seed r-${fx.res}`}><Icon name={fx.res} /></span>;
}

export function FxLayer({ items }: { items: Fx[] }) {
  return (
    <div className="fly" aria-hidden="true">
      {items.map(f => {
        if (f.kind === 'seed') return <Seed key={f.id} fx={f} />;
        if (f.kind === 'banner') return <div key={f.id} className={`banner${f.tone ? ' ' + f.tone : ''}`}>{f.text}</div>;
        if (f.kind === 'points') return <div key={f.id} className="score" style={{ left: f.x, top: f.y }}>{`+${f.n}`}</div>;
        return <div key={f.id} className="gain" style={{ left: f.x, top: f.y }}><BagChips bag={f.got} /></div>;
      })}
    </div>
  );
}
