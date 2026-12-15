// Partida online: la conexión con el servidor, la sala y la pantalla de juego.
import { h, toast, dialog } from '../ui/index.js';
import { Net } from '../net/client.js';
import { createGameScreen } from '../game/index.js';
import { app, ctx, stopAll } from './context.js';
import { go } from './router.js';
import { showLobby } from './lobby.js';
import { welcome } from './welcome.js';

export function connect(first, seat = null) {
  stopAll();
  const { scene } = ctx;
  ctx.net = new Net({
    room(m) {
      const was = ctx.room; ctx.room = m;
      if (was) m.seats.forEach((s, i) => { if (m.playing && was.seats[i]?.online && !s.online) toast(`${s.name} se ha desconectado. Un bot le cubrirá hasta que vuelva.`, 'bad'); });
      if (!m.playing) { ctx.game?.destroy(); ctx.game = null; showLobby({ room: ctx.room, net: ctx.net, onLeave: leave }); } else if (ctx.game?.view) ctx.game.renderPlayers();
    },
    state(m) {
      if (!ctx.game) {
        const room = ctx.room; // la sala se renueva con cada mensaje: los asientos se leen siempre de ctx.room
        scene.setMode('game');
        ctx.game = createGameScreen(m.view.mode, {
          root: app, scene, colors: i => ctx.room.seats[i].color,
          seatNote: i => ctx.room.seats[i].kind === 'bot' ? 'bot' : ctx.room.seats[i].online ? '' : 'ausente',
          act: (p, action) => { if (!ctx.net.send({ t: 'act', action })) toast('Sin conexión: tu jugada no se ha enviado. Reconectando…', 'bad'); },
          onChat: text => ctx.net.send({ t: 'chat', text }),
          onExit: force => force ? leave() : dialog('¿Salir de la partida?', close => [h('p', 'Un bot seguirá por ti y no podrás volver a tu asiento.'), h('div.acts', h('button.primary', { onclick: () => { close(); leave(); } }, 'Salir'), h('button', { onclick: close }, 'Seguir jugando'))]),
          onAgain: room.you === room.host ? () => ctx.net.send({ t: 'again' }) : null,
        });
      }
      const firstState = !ctx.game.view && !ctx.game.queue.length;
      ctx.game.push(m.view, m.now);
      if (firstState) welcome(m.view);
    },
    chat(m) { if (ctx.game) ctx.game.chat(m); else toast(`${ctx.room.seats[m.from].name}: ${m.text}`); },
    error(m) { toast(m.msg, 'bad'); ctx.game?.view && ctx.game.render(); },
    gone(m) { go.home(); toast(m.kicked ? 'Te han quitado de la sala.' : 'Esa sala ya no existe.', 'bad'); },
    replaced() { go.home(); toast('Has abierto la partida en otra pestaña.', 'bad'); },
    online(ok) { document.body.classList.toggle('offline', !ok); if (!ok) toast('Sin conexión. Reintentando…', 'bad'); },
  });
  if (seat) ctx.net.rejoin(seat); else { ctx.net.seat = null; ctx.net.open(first); }
}

export function leave() { ctx.net?.leave(); ctx.net = null; go.home(); }
