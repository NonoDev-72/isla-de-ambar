// Etiqueta que acompaña al puntero sobre el tablero. El contenido lo decide la modalidad.
import { useEffect, useRef } from 'react';
import type { Game } from '../controller.ts';

export function Tooltip({ game }: { game: Game }) {
  const el = useRef<HTMLDivElement>(null), tip = game.tipFor;
  const place = () => {
    const t = el.current, spot = game.tipFor; if (!t || !spot || t.hidden) return;
    const p = game.scene.spot(spot); if (!p) return;
    const { x, y } = game.scene.project(p), w = t.offsetWidth, ht = t.offsetHeight, up = y - ht - 34, top = innerWidth < 761 ? (document.querySelector('.prompt')?.getBoundingClientRect().bottom ?? 0) : 0;
    t.style.transform = `translate(${Math.round(Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)))}px,${Math.round(up > top + 4 ? up : y + 30)}px)`;
  };
  useEffect(() => { game.scene.onFrame = place; place(); return () => { game.scene.onFrame = null; }; });
  const touch = matchMedia('(hover: none)').matches, mark = tip?.type === 'mark';
  return (
    <div className={`tip${mark ? ' live' : ''}`} ref={el} hidden={!tip} role="status">
      {tip && game.variant.tipContent(game, tip)}
      {mark && (touch ? <button className="primary small" onClick={() => game.scene.confirm()}>Confirmar</button> : <small>Pulsa para confirmar</small>)}
    </div>
  );
}
