// Partida online: la conexión con el servidor, la sala y la pantalla de juego.
import { Net } from '../net/client.js';
import { openDialog } from '../ui/dialog.tsx';
import { toast } from '../ui/toast.tsx';
import { createGameScreen } from '../game/index.ts';
import { ctx, stopAll } from './context.ts';
import { nav, showMenu } from './nav.ts';
import { go } from './router.ts';
import { welcome } from './welcome.tsx';

/* eslint-disable @typescript-eslint/no-explicit-any */
export function connect(first: { t: string; [k: string]: any } | null, seat: { code: string; token: string } | null = null) {
  stopAll();
  const { scene } = ctx;
  ctx.net = new Net({
    room(m: any) {
      const was = ctx.room; ctx.room = m;
      if (was) m.seats.forEach((s: any, i: number) => { if (m.playing && was.seats[i]?.online && !s.online) toast(`${s.name} se ha desconectado. Un bot le cubrirá hasta que vuelva.`, 'bad'); });
      if (!m.playing) { ctx.game?.destroy(); ctx.game = null; showMenu({ name: 'lobby', room: ctx.room, net: ctx.net, onLeave: leave }); }
      else if (ctx.game?.view) ctx.game.refresh();
    },
    state(m: any) {
      if (!ctx.game) {
        const room = ctx.room; // la sala se renueva con cada mensaje: los asientos se leen siempre de ctx.room
        scene.setMode('game');
        ctx.game = createGameScreen(m.view.mode, {
          scene, colors: i => ctx.room.seats[i].color,
          seatNote: i => ctx.room.seats[i].kind === 'bot' ? 'bot' : ctx.room.seats[i].online ? '' : 'ausente',
          act: (_p, action) => { if (!ctx.net.send({ t: 'act', action })) toast('Sin conexión: tu jugada no se ha enviado. Reconectando…', 'bad'); },
          onChat: text => ctx.net.send({ t: 'chat', text }),
          onExit: force => force ? leave() : openDialog('¿Salir de la partida?', close => <>
            <p>Un bot seguirá por ti y no podrás volver a tu asiento.</p>
            <div className="acts"><button className="primary" onClick={() => { close(); leave(); }}>Salir</button><button onClick={close}>Seguir jugando</button></div>
          </>),
          onAgain: room.you === room.host ? () => ctx.net.send({ t: 'again' }) : null,
        });
        nav.set({ name: 'game', game: ctx.game });
      }
      const game = ctx.game, firstState = !game.view && !game.queue.length;
      game.push(m.view, m.now);
      if (firstState) welcome(m.view);
    },
    chat(m: any) { if (ctx.game) ctx.game.chat(m); else toast(`${ctx.room.seats[m.from].name}: ${m.text}`); },
    error(m: any) { toast(m.msg, 'bad'); if (ctx.game?.view) ctx.game.render(); },
    gone(m: any) { go.home(); toast(m.kicked ? 'Te han quitado de la sala.' : 'Esa sala ya no existe.', 'bad'); },
    replaced() { go.home(); toast('Has abierto la partida en otra pestaña.', 'bad'); },
    online(ok: boolean) { document.body.classList.toggle('offline', !ok); if (!ok) toast('Sin conexión. Reintentando…', 'bad'); },
  });
  if (seat) ctx.net.rejoin(seat); else { ctx.net.seat = null; ctx.net.open(first); }
}

export function leave() { ctx.net?.leave(); ctx.net = null; go.home(); }
