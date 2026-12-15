// Pantalla de inicio.
import { h } from '../ui/index.js';
import { Net } from '../net/client.js';
import { ctx, stopAll, screen } from './context.js';
import { go } from './router.js';
import { loadSavedLocal } from './local-game.js';
import { showRules } from '../modes/island/rules.js';

export function home() {
  stopAll();
  if (location.search) history.replaceState(null, '', location.pathname);
  const { scene } = ctx;
  scene.empty(scene.pieces); scene.placed.clear(); scene.seed = null; scene.setBoard(1 + Math.floor(Math.random() * 1e6));
  const saved = loadSavedLocal(), seat = Net.saved();
  screen(h('h1', 'Isla de ', h('span', 'Ámbar')), h('p.lead', 'Funda poblados, comercia y gánate el favor de la laguna. De 2 a 4 personas.'),
    h('div.stack',
      saved && h('button.primary', { onclick: () => go.playLocal(saved) }, 'Continuar partida'),
      seat && h('button.primary', { onclick: () => go.connect(null, seat) }, `Volver a la sala ${seat.code}`),
      h(`button${saved || seat ? '' : '.primary'}`, { onclick: () => go.localSetup() }, 'Jugar en este dispositivo'),
      h('button', { onclick: () => go.onlineMenu() }, 'Jugar online'),
      h('button.ghost', { onclick: () => showRules() }, 'Cómo se juega')));
}
