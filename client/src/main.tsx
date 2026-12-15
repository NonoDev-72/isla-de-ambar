// Arranque de la aplicación: crea la escena 3D, registra las pantallas y abre la primera.
import '@fontsource-variable/bricolage-grotesque';
import './styles/index.css';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { Scene } from './scene/Scene.js';
import { Net } from './net/client.js';
import { ctx } from './app/context.ts';
import { nav } from './app/nav.ts';
import { go } from './app/router.ts';
import { home } from './app/Home.tsx';
import { playLocal } from './app/local-game.tsx';
import { connect } from './app/online-game.tsx';
import { showMenu } from './app/nav.ts';

Object.assign(go, {
  home,
  localSetup: () => showMenu({ name: 'localSetup' }),
  playLocal,
  onlineMenu: (code = '') => { ctx.game?.destroy(); ctx.game = null; showMenu({ name: 'onlineMenu', code }); },
  connect,
});

createRoot(document.getElementById('root')!).render(<App />);

try {
  ctx.scene = new Scene(document.getElementById('stage'));
} catch (e) {
  console.error(e);
  nav.set({ name: 'nogl' });
}
if (ctx.scene) {
  const code = new URLSearchParams(location.search).get('sala')?.toUpperCase().slice(0, 5), here = Net.savedHere();
  home();
  if (here && (!code || here.code === code)) connect(null, here); else if (code) go.onlineMenu(code);
}
