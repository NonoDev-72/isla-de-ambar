// Ficha de un recurso: para qué sirve y cómo conseguir más.
import { h, list } from '../../ui/index.js';
import { RES_NAME } from '../../../../shared/core/resources.ts';
import { resArt } from '../../ui/resource-art.js';

export function showResource(game, r) {
  const uses = game.variant.uses(game, r);
  game.open(RES_NAME[r], () => h('div.help', h('div.bigart', resArt(r), h('b', String(game.hand[r]))), h('h3', 'Para qué sirve'), h('p', `${list(uses)}.`), h('h3', 'Cómo conseguir más'), game.variant.sources(game, r)));
}
