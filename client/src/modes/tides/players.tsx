// Marcadores, ficha y desglose final de cada jugador del mar.
import { BUILD, ORDER_POINTS, HEAVY } from '../../../../shared/modes/tides/constants.ts';
import { pieces } from '../../../../shared/modes/tides/queries.ts';
import { Icon } from '../../ui/icons.tsx';
import type { Game } from '../../game/controller.ts';
import type { Row, View } from '../../types.ts';
import { EFFECT } from './text.ts';

export const stats = (_game: Game, p: View, i: number, v: View) => <>
  <span title="Construcciones"><Icon name="refuge" />{Object.values<{ p: number }>(v.buildings).filter(b => b.p === i).length}</span>
  <span title="Barcos"><Icon name="ship" />{pieces(v, i, 'ship')}</span>
  <span title="Encargos entregados"><Icon name="anchor" />{p.orders}</span>
  <span title="Corsarios vencidos"><Icon name="corsair" />{p.trophies}</span>
</>;

export function playerFacts(game: Game, i: number, row: Row) {
  const v = game.view, p = v.players[i];
  return <>
    {row('star', 'Puntos', `${p.points} de ${v.target}`, 'Todo está a la vista')}
    {row('hand', 'Recursos', p.handCount, p.handCount > HEAVY ? `Más de ${HEAVY}: los corsarios le robarían 2` : 'Los corsarios persiguen a quien más lleva')}
    {row('anchor', 'Encargos', p.orders, `${ORDER_POINTS} puntos cada uno`)}
    {row('corsair', 'Corsarios vencidos', p.trophies, '1 punto cada uno')}
    {Object.entries(BUILD).map(([k, b]) => row(k, b.name, `${pieces(v, i, k)} de ${b.max}`, EFFECT[k]))}
  </>;
}

export function tally(game: Game, i: number) {
  const v = game.view, p = v.players[i], n = (k: string) => pieces(v, i, k) * BUILD[k as keyof typeof BUILD].points;
  return { Refugios: n('refuge'), Haciendas: n('farm'), Lonjas: n('market'), Astilleros: n('shipyard'), Atalayas: n('watch'), Encargos: p.orders * ORDER_POINTS, Corsarios: p.trophies };
}
