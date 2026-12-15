// Ficha de ayuda de una acción o de la situación actual.
import type { ReactNode } from 'react';
import { Icon } from '../../ui/icons.tsx';
import { Chips } from '../../ui/Chip.tsx';
import type { Game } from '../controller.ts';

export function showHelp(game: Game, key: string, more?: ReactNode) {
  const x = game.variant.help[key]; if (!x) return;
  const cost = game.variant.costOf(game.view, key);
  game.open(x.title, close => (
    <div className="help">
      <div className="what"><Icon name={x.icon} size="huge" /><p>{x.what}</p></div>
      {cost && <p>Cuesta <Chips bag={cost} /></p>}
      {more}
      <h3>Cómo se hace</h3>
      <ol>{x.how.map(s => <li key={s}>{s}</li>)}</ol>
      <p className="tipbox"><Icon name="bulb" /><span><b>Consejo: </b>{x.tip}</span></p>
      <div className="acts"><button onClick={() => { close(); game.variant.showRules(game.view); }}>Ver todas las reglas</button></div>
    </div>
  ));
}
