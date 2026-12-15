// Avisos propios de la isla: robos y títulos.
import { toast } from '../../ui/index.js';
import { RES_NAME } from '../../../../shared/core/resources.js';

export function effect(game, e, v) {
  if (e.t === 'steal' && e.from === v.you) toast(`${v.players[e.p].name} te roba 1 de ${RES_NAME[e.res].toLowerCase()}.`, 'bad');
  if (e.t === 'steal' && e.p === v.you) toast(`Robas 1 de ${RES_NAME[e.res].toLowerCase()} a ${v.players[e.from].name}.`);
  if (e.t === 'route') toast(`${v.players[e.p].name} consigue la Gran Ruta.`);
  if (e.t === 'guard') toast(`${v.players[e.p].name} consigue la Guardia de la Isla.`);
}
