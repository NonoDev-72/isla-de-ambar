// Partida en este dispositivo: la mesa vive en el navegador y se guarda sola.
import { Table } from '../../../shared/table.ts';
import { RuleError } from '../../../shared/core/errors.ts';
import { waitingFor } from '../../../shared/core/turn.ts';
import { openDialog } from '../ui/dialog.tsx';
import { toast } from '../ui/toast.tsx';
import { createGameScreen } from '../game/index.ts';
import { ctx, stopAll } from './context.ts';
import { nav } from './nav.ts';
import { go, type LocalOptions } from './router.ts';
import { welcome } from './welcome.tsx';

const LOCAL = 'ambar.local';

/** La partida guardada, si no ha terminado. */
export const loadSavedLocal = () => { try { const s = JSON.parse(localStorage.getItem(LOCAL)!); return s?.state?.phase !== 'over' ? s : null; } catch { return null; } };

export function playLocal({ seats, mode, target, state = null }: LocalOptions) {
  stopAll();
  const { scene } = ctx;
  const people = seats.flatMap((s, i) => s.kind === 'human' ? [i] : []);
  let viewer: number | null = people.length === 1 ? people[0] : null, covering = false;
  scene.setMode('game');
  const show = () => ctx.game?.push(ctx.table!.view(viewer ?? 0));
  ctx.table = new Table({
    seats: seats as ConstructorParameters<typeof Table>[0]['seats'], state: state as ConstructorParameters<typeof Table>[0]['state'], mode, target, seed: 1 + Math.floor(Math.random() * 2 ** 31),
    onChange: t => {
      localStorage.setItem(LOCAL, JSON.stringify({ seats, state: t.state }));
      if (t.state.phase === 'over') localStorage.removeItem(LOCAL);
      const next = waitingFor(t.state).find(p => people.includes(p));
      if (people.length > 1 && next !== undefined && next !== viewer) {
        // Todo el mundo comparte pantalla: se tapa la mano antes de cambiar de persona
        if (covering) return;
        covering = true;
        openDialog(`Le toca a ${seats[next].name}`, close => <>
          <p>Pasa el dispositivo. La mano está tapada hasta que pulses.</p>
          <div className="acts"><button className="primary" onClick={close}>{`Soy ${seats[next].name}`}</button></div>
        </>, { closable: false, cls: 'cover', onclose: () => { covering = false; if (!ctx.game) return; viewer = next; show(); } });
        return;
      }
      if (!covering) show();
    },
  });
  ctx.game = createGameScreen(ctx.table.state.mode, {
    scene, colors: i => seats[i].color!, hotseat: people.length > 1,
    seatNote: i => seats[i].kind === 'bot' ? 'bot' : '',
    act: (p, a) => { try { ctx.table!.act(p, a); } catch (e) { if (!(e instanceof RuleError)) throw e; toast(e.message, 'bad'); ctx.game!.render(); } },
    onExit: () => openDialog('¿Salir de la partida?', close => <>
      <p>Un bot seguirá por ti y no podrás volver a tu asiento.</p>
      <div className="acts">
        <button className="primary" onClick={() => { close(); go.home(); }}>Salir</button>
        <button onClick={close}>Seguir jugando</button>
      </div>
    </>),
    onAgain: () => playLocal({ seats, mode: ctx.table!.state.mode, target: ctx.table!.state.target }),
  });
  nav.set({ name: 'game', game: ctx.game });
  if (import.meta.env.DEV) Object.assign(window, { __ambar: { scene, get game() { return ctx.game; }, get table() { return ctx.table; } } });
  ctx.table.start();
  welcome(ctx.table.state);
}
