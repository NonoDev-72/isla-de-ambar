// Raíz de la interfaz: la pantalla actual, los avisos y los diálogos.
import type { ReactNode } from 'react';
import { nav } from './app/nav.ts';
import { Home } from './app/Home.tsx';
import { LocalSetup } from './app/LocalSetup.tsx';
import { OnlineMenu } from './app/OnlineMenu.tsx';
import { Lobby } from './app/Lobby.tsx';
import { GameView } from './game/GameView.tsx';
import { ErrorBoundary } from './ui/ErrorBoundary.tsx';
import { go } from './app/router.ts';
import { Toasts } from './ui/toast.tsx';
import { DialogHost } from './ui/dialog.tsx';

const Menu = ({ name, children }: { name: string; children: ReactNode }) => <div className="menu" key={name}>{children}</div>;

export function App() {
  const s = nav.use();
  return <>
    <main id="app"><ErrorBoundary onReset={() => go.home()}>
      {s.name === 'home' && <Menu name="home"><Home /></Menu>}
      {s.name === 'localSetup' && <Menu name="local"><LocalSetup /></Menu>}
      {s.name === 'onlineMenu' && <Menu name="online"><OnlineMenu code={s.code} /></Menu>}
      {s.name === 'lobby' && <Menu name="lobby"><Lobby room={s.room} net={s.net} onLeave={s.onLeave} /></Menu>}
      {s.name === 'nogl' && <Menu name="nogl"><h1>Isla de Ámbar</h1><p>Este navegador no puede mostrar gráficos 3D. Activa la aceleración por hardware o prueba con otro.</p></Menu>}
      {s.name === 'game' && <GameView game={s.game} />}
    </ErrorBoundary></main>
    <Toasts />
    <DialogHost />
  </>;
}
