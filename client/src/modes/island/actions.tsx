// Acciones de la mano en la isla: construir, comprar cartas, ofrendas, soborno y comerciar.
import { getBoard } from '../../../../shared/modes/island/board.ts';
import { PIECES, PIECE_NAME, OFFERING_COST, costs } from '../../../../shared/modes/island/constants.ts';
import { count, targets } from '../../../../shared/modes/island/queries.ts';
import { total } from '../../../../shared/core/resources.ts';
import type { Cost } from '../../../../shared/core/types.ts';
import type { Game } from '../../game/controller.ts';
import { showTrade } from '../../game/dialogs/Trade.tsx';
import type { MakeAction } from '../../types.ts';

const NO_SITE: Record<string, string> = { lighthouse: 'Necesitas un poblado costero', city: 'Necesitas un poblado', settlement: 'Alarga antes un camino', road: 'No hay sitio' };

export function actions(game: Game, action: MakeAction, free: boolean) {
  const v = game.view, me = v.you, p = v.players[me];
  const pieces = Object.keys(PIECES).map(k => {
    const why = !(PIECES[k as keyof typeof PIECES] - count(v, me, k)) ? 'No te quedan piezas' : free && !targets(v, me, k).length ? NO_SITE[k] : '';
    return action(k, PIECE_NAME[k as keyof typeof PIECE_NAME], (costs(v) as Record<string, Cost>)[k], why, () => game.setMode({ kind: k }));
  });
  const next = OFFERING_COST[p.offerings], haunted = v.raider !== null && getBoard(v.seed).tiles[v.raider].verts.some((x: number) => v.buildings[x]?.p === me);
  return <>
    {pieces}
    {action('card', 'Expedición', costs(v).card, v.deck ? '' : 'No quedan cartas', () => game.do({ type: 'buyCard' }))}
    {action('offering', 'Ofrenda', next ? { amber: next } : null, next ? '' : 'Ya has hecho las tres', () => game.do({ type: 'offering' }))}
    {haunted && action('bribe', 'Sobornar', { amber: 1 }, '', () => game.do({ type: 'bribe' }))}
    {action('trade', 'Comerciar', null, total(p.hand) ? '' : 'No tienes recursos', () => showTrade(game))}
  </>;
}
