// Barra de herramientas: crónica, guía, costes, reglas, sonido y salida.
import { useState } from 'react';
import { muted, setMuted } from '../../audio/sound.js';
import { Icon } from '../../ui/icons.tsx';
import { toast } from '../../ui/toast.tsx';
import type { Game } from '../controller.ts';

export function Toolbar({ game }: { game: Game }) {
  const [, redraw] = useState(0);
  const tool = (name: string, label: string, onClick: () => void, badge?: number) => (
    <button className="tool" onClick={onClick} title={label} aria-label={label}><Icon name={name} />{badge ? <i>{badge}</i> : null}</button>
  );
  return (
    <nav className="tools" aria-label="Opciones">
      {tool('chat', game.chatOpen ? 'Ocultar crónica' : 'Ver crónica', () => { game.chatOpen = !game.chatOpen; game.unread = 0; game.refresh(); }, game.unread)}
      {tool('bulb', game.guide ? 'Ocultar la guía' : 'Mostrar la guía', () => {
        game.guide = !game.guide; localStorage.setItem('ambar.guia', game.guide ? '1' : '0'); game.render();
        toast(game.guide ? 'Guía activada.' : 'Guía desactivada. El signo ? sigue disponible.');
      })}
      {tool('hand', 'Costes', () => game.variant.showCosts(game.view))}
      {tool('book', 'Reglas', () => game.variant.showRules(game.view))}
      {tool(muted ? 'mute' : 'sound', muted ? 'Activar sonido' : 'Silenciar', () => { setMuted(!muted); redraw(n => n + 1); })}
      {tool('exit', 'Salir', () => game.onExit())}
    </nav>
  );
}
