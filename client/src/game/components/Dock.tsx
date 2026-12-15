// La mano: recursos, cartas y acciones. Las acciones concretas las aporta la modalidad.
import { RES_NAME } from '../../../../shared/core/resources.ts';
import { currentPlayer } from '../../../../shared/core/turn.ts';
import type { Res } from '../../../../shared/core/types.ts';
import { ResArt } from '../../ui/ResArt.tsx';
import type { View } from '../../types.ts';
import type { Game } from '../controller.ts';
import { showResource } from '../dialogs/Resource.tsx';
import { makeAction } from './ActionCard.tsx';

export function Dock({ game }: { game: Game }) {
  const v = game.view as View, me = v.you, p = v.players[me], free = v.phase === 'main' && currentPlayer(v) === me && !v.trade, old = game.lastHand;
  const bump = (r: Res) => old && old.you === me && p.hand[r] > old.hand[r];
  game.lastHand = { you: me, hand: { ...p.hand } };
  const cards = game.variant.cards?.(game, free);
  return (
    <section className={`dock${free ? '' : ' idle'}`} aria-label="Tu mano y acciones">
      <div className="row">
        <div className="hand" role="group" aria-label="Tus recursos">
          {game.variant.resources(v).map(r => (
            <button key={r} className={`res r-${r}${p.hand[r] ? '' : ' none'}${bump(r) ? ' bump' : ''}`} data-k={`r${r}`} title={`${RES_NAME[r]}: para qué sirve y cómo conseguirlo`}
              aria-label={`${p.hand[r]} de ${RES_NAME[r]}. Ver detalles`} onClick={() => showResource(game, r)}>
              <ResArt res={r} /><b key={p.hand[r]}>{p.hand[r]}</b><small>{RES_NAME[r]}</small>
            </button>
          ))}
        </div>
        {cards}
      </div>
      <div className="builds">{game.variant.actions(game, makeAction(game, free), free)}</div>
    </section>
  );
}
