// Acciones de la mano en el mar: navegar, entregar, abordar, construir y comerciar.
import { BUILD, UPGRADES, ORDER_POINTS } from '../../../../shared/modes/tides/constants.ts';
import { targets, pieces, boardings, deliveries } from '../../../../shared/modes/tides/queries.ts';
import { total } from '../../../../shared/core/resources.ts';
import { showTrade } from '../../game/dialogs/trade.js';
import { chooseDelivery, chooseFight } from './dialogs.js';

export function actions(game, action, free) {
  const v = game.view, me = v.you, mine = v.ships.filter(s => s.p === me), idle = mine.filter(s => !s.used), near = deliveries(v, me), fights = boardings(v, me);
  const go = () => game.setMode(idle.length > 1 ? { kind: 'pickShip' } : { kind: 'sail', ship: idle[0].id, card: true });
  const order = near.find(d => d.ok) ?? near[0];
  return [
    action('sail', 'Navegar', null, !mine.length ? 'No tienes barcos' : !idle.length ? 'Ya han navegado' : '', go, 'Gratis'),
    action('deliver', 'Entregar', order ? v.ports[order.port].order : null, order ? '' : 'Acerca un barco a un puerto', () => chooseDelivery(game, near.filter(d => d.ok)), `+${ORDER_POINTS} puntos`),
    action('board', 'Abordar', { grain: 1 }, fights.length ? '' : 'Acerca un barco a un corsario', () => chooseFight(game, fights), '+1 punto'),
    ...Object.entries(BUILD).map(([k, b]) => action(k, b.name, b.cost, pieces(v, me, k) >= b.max ? 'No te quedan piezas' : free && !targets(v, me, k).length ? (k === 'refuge' ? 'Acércate a tierra libre' : k === 'ship' ? 'No hay mar libre al lado' : UPGRADES.includes(k) ? (k === 'farm' || k === 'watch' ? 'Necesitas un refugio' : 'Necesitas un refugio costero') : '') : '', () => game.setMode({ kind: k }))),
    action('trade', 'Comerciar', null, total(game.hand) ? '' : 'No tienes recursos', () => showTrade(game)),
  ];
}
