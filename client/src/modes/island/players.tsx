// Marcadores, ficha y desglose final de cada jugador de la isla.
import { count } from '../../../../shared/modes/island/queries.ts';
import { ROUTE_MIN } from '../../../../shared/modes/island/constants.ts';
import { Icon } from '../../ui/icons.tsx';
import { plural } from '../../ui/text.ts';
import type { Game } from '../../game/controller.ts';
import type { Row, View } from '../../types.ts';

export const stats = (_game: Game, p: View, i: number, v: View) => <>
  <span title="Cartas de expedición"><Icon name="card" />{p.cardCount}</span>
  <span className={v.route === i ? 'title' : undefined} title={v.route === i ? 'Gran Ruta: 2 puntos' : 'Ruta más larga'}><Icon name="road" />{p.route}</span>
  <span title="Ofrendas"><Icon name="offering" />{p.offerings}</span>
</>;

export function playerFacts(game: Game, i: number, row: Row) {
  const v = game.view, p = v.players[i];
  return <>
    {row('star', 'Puntos de prestigio', `${p.points} de ${v.target}`, 'Todo está a la vista')}
    {row('hand', 'Recursos', p.handCount, 'Nadie pierde recursos por llevar muchos')}
    {row('card', 'Cartas de expedición', p.cardCount, 'Sin jugar todavía')}
    {row('road', 'Ruta más larga', p.route, v.route === i ? 'Tiene la Gran Ruta: 2 puntos' : `Desde ${ROUTE_MIN}, la más larga gana 2 puntos`)}
    {row('offering', 'Ofrendas', `${p.offerings} de 3`, '1 punto cada una')}
    <p className="note">{`En el tablero: ${plural(count(v, i, 'settlement'), 'poblado', 'poblados')}, ${plural(count(v, i, 'city'), 'villa', 'villas')} y ${plural(count(v, i, 'lighthouse'), 'faro', 'faros')}.`}</p>
  </>;
}

export function tally(game: Game, i: number) {
  const v = game.view, p = v.players[i];
  return { Poblados: count(v, i, 'settlement'), Villas: count(v, i, 'city') * 2, Faros: count(v, i, 'lighthouse') * 2, Ofrendas: p.offerings, 'Gran Ruta': v.route === i ? 2 : 0 };
}
