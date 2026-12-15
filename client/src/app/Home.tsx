// Pantalla de inicio.
import { Net } from '../net/client.js';
import { go } from './router.ts';
import { loadSavedLocal } from './local-game.tsx';
import { showRules } from '../modes/island/rules.tsx';
import { ctx, stopAll } from './context.ts';
import { showMenu } from './nav.ts';

/** Vuelve al inicio: cierra lo que hubiera y pone una isla nueva a girar. */
export function home() {
  stopAll();
  if (location.search) history.replaceState(null, '', location.pathname);
  const { scene } = ctx;
  scene.empty(scene.pieces); scene.placed.clear(); scene.seed = null; scene.setBoard(1 + Math.floor(Math.random() * 1e6));
  showMenu({ name: 'home' });
}

export function Home() {
  const saved = loadSavedLocal(), seat = Net.saved();
  return <>
    <div className="home-main">
    <h1>Isla de <span>Ámbar</span></h1>
    <p className="lead">Funda poblados, comercia y gánate el favor de la laguna. De 2 a 4 personas.</p>
    <div className="stack">
      {saved && <button className="primary" onClick={() => go.playLocal(saved)}>Continuar partida</button>}
      {seat && <button className="primary" onClick={() => go.connect(null, seat)}>{`Volver a la sala ${seat.code}`}</button>}
      <button className={saved || seat ? undefined : 'primary'} onClick={() => go.localSetup()}>Jugar en este dispositivo</button>
      <button onClick={() => go.onlineMenu()}>Jugar online</button>
      <button className="ghost" onClick={() => showRules()}>Cómo se juega</button>
    </div>
    <LegalLinks />
    </div>
    <p className="copy">© 2026 NonoDev-72 · <a href="/licencias.txt" target="_blank" rel="noopener">Licencia MIT</a></p>
  </>;
}

/** Enlaces al aviso legal, la privacidad y las licencias (los sirve el servidor). */
export function LegalLinks() {
  return <nav className="legal" aria-label="Información legal">
    <a href="/aviso-legal" target="_blank" rel="noopener">Aviso legal</a>
    <a href="/privacidad" target="_blank" rel="noopener">Privacidad</a>
    <a href="/licencias.txt" target="_blank" rel="noopener">Licencias</a>
  </nav>;
}
