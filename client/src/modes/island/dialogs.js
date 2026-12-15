// Diálogos de la isla: elegir un recurso.
import { h, chip } from '../../ui/index.js';
import { RES_NAME } from '../../../../shared/core/resources.js';

export function pickResource(game, done) {
  game.open('Elige un recurso', close => h('div.choices', game.variant.resources(game.view).map(r => h('button', { disabled: game.view.bank && !game.view.bank[r], onclick: () => { close(); done(r); } }, chip(r), RES_NAME[r]))));
}
