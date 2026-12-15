// Arranque de la aplicación: crea la escena 3D, registra las pantallas y abre la primera.
import '@fontsource-variable/bricolage-grotesque';
import './styles/index.css';
import { h } from './ui/index.js';
import { Scene } from './scene/Scene.js';
import { Net } from './net/client.js';
import { app, ctx } from './app/context.js';
import { go } from './app/router.js';
import { home } from './app/home.js';
import { localSetup } from './app/local-setup.js';
import { playLocal } from './app/local-game.js';
import { onlineMenu } from './app/online-menu.js';
import { connect } from './app/online-game.js';

Object.assign(go, { home, localSetup, playLocal, onlineMenu, connect });

try {
  ctx.scene = new Scene(document.getElementById('stage'));
} catch (e) {
  console.error(e);
  app.replaceChildren(h('div.menu', h('h1', 'Isla de Ámbar'), h('p', 'Este navegador no puede mostrar gráficos 3D. Activa la aceleración por hardware o prueba con otro.')));
}
if (ctx.scene) {
  const code = new URLSearchParams(location.search).get('sala')?.toUpperCase().slice(0, 5), here = Net.savedHere();
  home();
  if (here && (!code || here.code === code)) connect(null, here); else if (code) onlineMenu(code);
}
