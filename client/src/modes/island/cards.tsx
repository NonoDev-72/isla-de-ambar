// Cartas de expedición: la fila junto a la mano y la ficha de cada carta.
import { currentPlayer } from '../../../../shared/core/turn.ts';
import { CARDS, PIECES } from '../../../../shared/modes/island/constants.ts';
import { count, targets } from '../../../../shared/modes/island/queries.ts';
import type { Card } from '../../../../shared/modes/island/types.ts';
import { Icon } from '../../ui/icons.tsx';
import type { Game } from '../../game/controller.ts';
import { pickResource } from './dialogs.tsx';

/** Fila de cartas de la mano, o null si no hay ninguna. */
export function cards(game: Game, free: boolean) {
  const v = game.view, p = v.players[v.you];
  const groups = Object.entries(((p.cards ?? []) as Card[]).reduce<Record<string, Card[]>>((m, c) => { (m[c.type] ??= []).push(c); return m; }, {}));
  const canPlay = (l: Card[]) => free && !v.turn.played && l.some(c => c.turn < v.turn.n);
  if (!groups.length) return null;
  return (
    <div className="cards">
      {groups.map(([type, l]) => (
        <button key={type} className={`xcard${canPlay(l) ? ' ready' : ''}`} data-k={`c${type}`} onClick={() => showCard(game, type)}>
          <Icon name={type === 'lookout' ? 'shield' : 'card'} />
          <span>{CARDS[type as keyof typeof CARDS].name}<small>{canPlay(l) ? 'Se puede jugar' : 'Más tarde'}</small></span>
          {l.length > 1 && <b>{`×${l.length}`}</b>}
        </button>
      ))}
    </div>
  );
}

export function showCard(game: Game, type: string) {
  const v = game.view, me = v.players[v.you], own = me.cards.filter((c: Card) => c.type === type), card = CARDS[type as keyof typeof CARDS];
  const why = currentPlayer(v) !== v.you || v.phase !== 'main' || v.trade ? 'Podrás jugarla en tu turno, después de tirar.' : v.turn.played ? 'Ya has jugado una carta este turno.' : !own.some((c: Card) => c.turn < v.turn.n) ? 'La has comprado este turno. Espera al siguiente.' : '';
  const play = () => {
    if (type === 'lookout') { if (targets(v, v.you, 'raider').length) game.setMode({ kind: 'raider', card: true }); else game.do({ type: 'playCard', card: type }); }
    else if (type === 'season') game.setMode({ kind: 'season', card: true });
    else if (type === 'shortcut') { if (count(v, v.you, 'road') < PIECES.road && targets(v, v.you, 'road').length) game.setMode({ kind: 'shortcut', card: true }); else pickResource(game, res => game.do({ type: 'playCard', card: type, res })); }
    else game.do({ type: 'playCard', card: type });
  };
  game.open(card.name, close => <>
    <p>{card.text}</p>
    {why ? <p className="note">{why}</p> : <div className="acts"><button className="primary" onClick={() => { close(); play(); }}>Jugar carta</button></div>}
  </>);
}
