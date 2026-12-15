// Tres ideas para la primera partida. Solo se enseña una vez por modalidad.
import { h, icon, dialog } from '../ui/index.js';
import { variantFor } from '../modes/index.js';

export function welcome({ target, mode }) {
  const seen = `ambar.visto${mode === 'tides' ? '.mar' : ''}`;
  if (localStorage.getItem(seen)) return;
  localStorage.setItem(seen, '1');
  const sea = mode === 'tides', step = (ic, title, text) => h('li', icon(ic, 'huge'), h('div', h('b', title), h('p', text)));
  dialog('Tu primera partida', close => h('div.welcome', h('ul',
    sea ? step('refuge', 'Funda y recoge', 'Cada construcción ocupa una casilla y da su recurso cuando sale su número.') : step('settlement', 'Funda donde haya buenos números', 'Cada casilla da recursos cuando los dados suman su número.'),
    sea ? step('ship', 'Sal a navegar', `Descubre islas, entrega encargos y aborda corsarios. Gana quien llegue a ${target}.`) : step('road', 'Construye con lo que recojas', `${mode === 'classic' ? 'Poblados, villas y faros' : 'Poblados, villas, faros y ofrendas'} dan puntos. Gana quien llegue a ${target}.`),
    step('bulb', 'Pide ayuda cuando quieras', 'Arriba verás qué te toca. El signo ? explica cada acción y la pista te propone una jugada.')),
  h('div.acts', h('button.primary', { onclick: close }, 'Empezar'), h('button', { onclick: () => variantFor(mode).showRules({ target, mode }) }, 'Leer las reglas'))));
}
