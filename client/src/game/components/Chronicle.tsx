// Crónica de la partida y chat.
import { useEffect, useRef } from 'react';
import type { Game } from '../controller.ts';

export function Chronicle({ game }: { game: Game }) {
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => { const l = log.current; if (l) l.scrollTop = l.scrollHeight; }, [game.lines, game.chatOpen]);
  return (
    <section className="side" aria-label="Crónica" hidden={!game.chatOpen}>
      <div className="log" ref={log} tabIndex={0} aria-label="Crónica de la partida">
        {game.lines.map(l => <p key={l.id} className={l.cls || undefined}>{l.content}</p>)}
      </div>
      {game.onChat && (
        <form className="chat" onSubmit={e => { e.preventDefault(); const i = e.currentTarget.elements.namedItem('text') as HTMLInputElement; if (i.value.trim()) game.onChat!(i.value); i.value = ''; }}>
          <input name="text" maxLength={200} placeholder="Escribe a la mesa" aria-label="Mensaje" autoComplete="off" /><button>Enviar</button>
        </form>
      )}
    </section>
  );
}
