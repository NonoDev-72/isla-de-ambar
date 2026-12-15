// Pantalla de partida: reparte el dibujado entre los componentes de components/.
import { useEffect, useLayoutEffect, useRef } from 'react';
import type { Game } from './controller.ts';
import { useGame } from './useGame.ts';
import { Players } from './components/Players.tsx';
import { Prompt } from './components/Prompt.tsx';
import { Toolbar } from './components/Toolbar.tsx';
import { Chronicle } from './components/Chronicle.tsx';
import { TradeOffer } from './components/TradeOffer.tsx';
import { Dock } from './components/Dock.tsx';
import { Tooltip } from './components/Tooltip.tsx';
import { FxLayer } from './components/FxLayer.tsx';

export function GameView({ game }: { game: Game }) {
  useGame(game);
  const root = useRef<HTMLDivElement>(null);
  // los paneles flotantes se apoyan sobre la mano, cuya altura cambia con las cartas
  useLayoutEffect(() => {
    const app = document.getElementById('app')!, box = root.current;
    const dock = box?.querySelector('.dock'), prompt = box?.querySelector('.prompt');
    if (!box || !dock || !prompt) return;
    const measure = () => { for (const k of ['dock', 'prompt']) app.style.setProperty(`--${k}`, `${(box.querySelector(`.${k}`) as HTMLElement | null)?.offsetHeight ?? 0}px`); };
    const ro = new ResizeObserver(measure);
    ro.observe(dock); ro.observe(prompt);
    return () => ro.disconnect();
  }, [game.view]);
  useEffect(() => () => { document.getElementById('app')?.style.removeProperty('--dock'); }, []);
  if (!game.view) return null;
  return (
    <div className="game" ref={root}>
      <Players game={game} />
      <Prompt game={game} />
      <Toolbar game={game} />
      <Chronicle game={game} />
      <TradeOffer game={game} />
      <Dock game={game} />
      <Tooltip game={game} />
      <FxLayer items={game.fx} />
    </div>
  );
}
