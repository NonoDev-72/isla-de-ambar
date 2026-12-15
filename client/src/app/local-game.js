// Partida en este dispositivo: la mesa vive en el navegador y se guarda sola.
import { h, toast, dialog } from '../ui/index.js';
import { Table } from '../../../shared/table.js';
import { RuleError } from '../../../shared/core/errors.js';
import { waitingFor } from '../../../shared/core/turn.js';
import { createGameScreen } from '../game/index.js';
import { app, ctx, stopAll } from './context.js';
import { go } from './router.js';
import { welcome } from './welcome.js';

const LOCAL = 'ambar.local';

/** La partida guardada, si no ha terminado. */
export const loadSavedLocal = () => { try { const s = JSON.parse(localStorage.getItem(LOCAL)); return s?.state?.phase !== 'over' ? s : null; } catch { return null; } };

export function playLocal({ seats, mode, target, state = null }) {
  stopAll();
  const { scene } = ctx;
  const people = seats.flatMap((s, i) => s.kind === 'human' ? [i] : []);
  let viewer = people.length === 1 ? people[0] : null, covering = false;
  scene.setMode('game');
  const show = () => ctx.game?.push(ctx.table.view(viewer ?? 0));
  ctx.table = new Table({
    seats, state, mode, target, seed: 1 + Math.floor(Math.random() * 2 ** 31),
    onChange: t => {
      localStorage.setItem(LOCAL, JSON.stringify({ seats, state: t.state }));
      if (t.state.phase === 'over') localStorage.removeItem(LOCAL);
      const next = waitingFor(t.state).find(p => people.includes(p));
      if (people.length > 1 && next !== undefined && next !== viewer) {
        // Todo el mundo comparte pantalla: se tapa la mano antes de cambiar de persona
        if (covering) return;
        covering = true;
        dialog(`Le toca a ${seats[next].name}`, close => [h('p', 'Pasa el dispositivo. La mano está tapada hasta que pulses.'),
          h('div.acts', h('button.primary', { onclick: close }, `Soy ${seats[next].name}`))],
          { closable: false, cls: 'cover', onclose: () => { covering = false; if (!ctx.game) return; viewer = next; show(); } });
        return;
      }
      if (!covering) show();
    },
  });
  ctx.game = createGameScreen(ctx.table.state.mode, {
    root: app, scene, colors: i => seats[i].color, hotseat: people.length > 1,
    seatNote: i => seats[i].kind === 'bot' ? 'bot' : '',
    act: (p, a) => { try { ctx.table.act(p, a); } catch (e) { if (!(e instanceof RuleError)) throw e; toast(e.message, 'bad'); ctx.game.render(); } },
    onExit: go.home,
    onAgain: () => playLocal({ seats, mode: ctx.table.state.mode, target: ctx.table.state.target }),
  });
  if (import.meta.env.DEV) Object.assign(window, { __ambar: { scene, get game() { return ctx.game; }, get table() { return ctx.table; } } });
  ctx.table.start();
  welcome(ctx.table.state);
}
