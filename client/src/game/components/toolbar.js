// Barra de herramientas: crónica, guía, costes, reglas, sonido y salida.
import { h, icon, toast } from '../../ui/index.js';
import { muted, setMuted } from '../../audio/sound.js';

export function renderToolbar(game) {
  const b = (name, label, onclick, badge) => h('button.tool', { onclick, title: label, 'aria-label': label }, icon(name), badge ? h('i', String(badge)) : null);
  game.el.tools.replaceChildren(
    b('chat', game.chatOpen ? 'Ocultar crónica' : 'Ver crónica', () => { game.chatOpen = !game.chatOpen; game.unread = 0; renderToolbar(game); }, game.unread),
    b('bulb', game.guide ? 'Ocultar la guía' : 'Mostrar la guía', () => { game.guide = !game.guide; localStorage.setItem('ambar.guia', game.guide ? '1' : '0'); renderToolbar(game); if (game.view) game.render(); toast(game.guide ? 'Guía activada.' : 'Guía desactivada. El signo ? sigue disponible.'); }),
    b('hand', 'Costes', () => game.variant.showCosts(game.view)),
    b('book', 'Reglas', () => game.variant.showRules(game.view)),
    b(muted ? 'mute' : 'sound', muted ? 'Activar sonido' : 'Silenciar', () => { setMuted(!muted); renderToolbar(game); }),
    b('exit', 'Salir', () => game.onExit()));
  game.el.side.hidden = !game.chatOpen;
}
