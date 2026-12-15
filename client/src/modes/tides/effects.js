// Avisos propios del mar: saqueos, abordajes y viento de corsarios.
import { toast } from '../../ui/index.js';
import { play } from '../../audio/sound.js';

export function effect(game, e, v) {
  if (e.t === 'plunder' && e.p === v.you) toast(`Los corsarios te roban ${e.n === 1 ? '1 recurso' : `${e.n} recursos`}. Abórdalos para recuperarlo.`, 'bad');
  if (e.t === 'board') toast(e.won ? `${game.who(v, e.p)}: ${e.d} + ${e.power}. ¡Corsario vencido!` : `${game.who(v, e.p)}: ${e.d} + ${e.power}. El corsario resiste.`, e.won ? '' : 'bad');
  if (e.t === 'wind' && e.kind === 'corsairs') play('raider');
}
