// Acciones de la mano en la isla: construir, comprar cartas, ofrendas, soborno y comerciar.
import { getBoard } from '../../../../shared/modes/island/board.js';
import { PIECES, PIECE_NAME, OFFERING_COST, costs, isClassic } from '../../../../shared/modes/island/constants.js';
import { count, targets } from '../../../../shared/modes/island/queries.js';
import { total } from '../../../../shared/core/resources.js';
import { showTrade } from '../../game/dialogs/trade.js';

export function actions(game, action, free) {
  const v = game.view, me = v.you, p = v.players[me];
  const pieces = Object.keys(PIECES).map(k => {
    const why = !(PIECES[k] - count(v, me, k)) ? 'No te quedan piezas' : free && !targets(v, me, k).length ? { lighthouse: 'Necesitas un poblado costero', city: 'Necesitas un poblado', settlement: 'Alarga antes un camino', road: 'No hay sitio' }[k] : '';
    return action(k, PIECE_NAME[k], costs(v)[k], why, () => game.setMode({ kind: k }));
  });
  const next = OFFERING_COST[p.offerings], haunted = v.raider !== null && getBoard(v.seed).tiles[v.raider].verts.some(x => v.buildings[x]?.p === me);
  return [pieces,
    action('card', 'Expedición', costs(v).card, v.deck ? '' : 'No quedan cartas', () => game.do({ type: 'buyCard' })),
    !isClassic(v) && action('offering', 'Ofrenda', next ? { amber: next } : null, next ? '' : 'Ya has hecho las tres', () => game.do({ type: 'offering' })),
    !isClassic(v) && haunted && action('bribe', 'Sobornar', { amber: 1 }, '', () => game.do({ type: 'bribe' })),
    action('trade', 'Comerciar', null, total(p.hand) ? '' : 'No tienes recursos', () => showTrade(game))];
}
