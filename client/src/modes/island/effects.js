// Avisos propios de la isla: títulos.
import { toast } from '../../ui/index.js';

export function effect(game, e, v) {
  if (e.t === 'route') toast(`${v.players[e.p].name} consigue la Gran Ruta.`);
}
