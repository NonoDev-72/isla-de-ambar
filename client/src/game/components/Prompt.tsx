// Aviso de turno: qué toca ahora, los pasos, la ayuda, la pista y el reloj.
import { useEffect, useState, type ReactNode } from 'react';
import { currentPlayer } from '../../../../shared/core/turn.ts';
import { Icon } from '../../ui/icons.tsx';
import type { PromptButton, View } from '../../types.ts';
import type { Game } from '../controller.ts';
import { showHelp } from '../dialogs/Help.tsx';
import { askHint } from '../hints.ts';

/** Cuenta atrás de la decisión, si la sala tiene tiempo límite. */
function Clock({ game }: { game: Game }) {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick(n => n + 1), 500); return () => clearInterval(t); }, []);
  const d = game.view.deadline, left = d ? Math.max(0, Math.ceil((d - Date.now() - game.offset) / 1000)) : null;
  return <span className={`clock${left !== null && left <= 10 ? ' late' : ''}`}>{left === null ? '' : `${left} s`}</span>;
}

export function Prompt({ game }: { game: Game }) {
  const v = game.view as View, me = v.you, cur = currentPlayer(v), name = v.players[cur].name, sum = v.dice ? v.dice.v[0] + v.dice.v[1] : null;
  const btn: PromptButton = (k, text, onClick, cls = 'primary') => <button key={k} className={cls} data-k={k} onClick={onClick}>{text}</button>;
  const topic = game.variant.topic(game);
  const { text, extra, at, names } = game.variant.situation(game, v, btn, { me, cur, name, sum });
  const lead = game.variant.help[topic]?.lead;

  if (game.saying) return <section className="prompt" aria-live="polite"><p className="now">{game.saying}</p></section>;
  return (
    <section className={`prompt${game.mine ? ' mine' : ''}`} aria-live="polite">
      {cur === me && at !== undefined && <ol className="steps">{names.map((s, i) => <li key={s} className={i < at ? 'done' : i === at ? 'on' : undefined}>{i < at ? <Icon name="check" /> : <i>{i + 1}</i>}{s}</li>)}</ol>}
      <p className="now">
        {sum && v.phase === 'main' && !game.variant.noSum && <span key={sum} className="sum" title={`Dados: ${v.dice.v.join(' + ')}`}>{sum}</span>}
        {text}<Clock game={game} />
      </p>
      {game.guide && lead && v.phase !== 'over' && <p className="lead2">{lead}</p>}
      {game.variant.badge?.(game)}
      {game.hint && (
        <div className="hint"><Icon name="bulb" size="big" /><p>{game.hint.text}</p>
          {game.hint.run && <button className="primary small" data-k="dohint" onClick={game.hint.run}>{game.hint.label ?? 'Hacerlo'}</button>}</div>
      )}
      {extra.length > 0 && <div className="acts">{extra as ReactNode[]}</div>}
      {v.phase !== 'over' && (
        <div className="aid">
          <button className="ghost small" data-k="why" onClick={() => showHelp(game, topic)}>? Ayuda</button>
          {game.mine && !v.trade && !game.mode && v.phase !== 'roll' && <button className="ghost small" data-k="hint" onClick={() => askHint(game)}><Icon name="bulb" />Dame una pista</button>}
        </div>
      )}
    </section>
  );
}
