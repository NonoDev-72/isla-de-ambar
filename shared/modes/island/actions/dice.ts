// Tirada, pulir el destino y Encapuchado.

import { must } from '../../../core/errors.ts';
import { say } from '../../../core/log.ts';
import { nudges } from '../queries.ts';
import { pay, produce } from '../economy.ts';
import { moveRaider } from '../raider.ts';
import type { Action, Rand } from '../../../core/types.ts';
import type { IslandState } from '../types.ts';

function resolveDice(s: IslandState) {
  const dice = s.dice!, sum = dice.v[0] + dice.v[1];
  dice.done = true;
  if (sum !== 7) { produce(s, sum); s.phase = 'main'; return; }
  say(s, 'seven', { p: s.turn.p });
  s.phase = 'raider';
}

export const diceActions = {

  roll(s: IslandState, p: number, a: Action, rand: Rand) {
    must(s.phase === 'roll', 'Ya has tirado los dados.');
    const v = [1 + Math.floor(rand() * 6), 1 + Math.floor(rand() * 6)];
    s.dice = { v, id: s.turn.n, done: false };
    say(s, 'roll', { p, v: [...v] });
    if (s.players[p].hand.amber > 0) s.phase = 'fate'; else resolveDice(s);
  },

  fate(s: IslandState, p: number, a: Action) {
    must(s.phase === 'fate', 'Ahora no puedes pulir el destino.');
    if (a.die !== undefined && a.die !== null) {
      must(nudges(s).some(n => n.die === a.die && n.delta === a.delta), 'Ese dado no puede cambiar así.');
      pay(s, p, { amber: 1 });
      const dice = s.dice!;
      dice.v[a.die] += a.delta;
      say(s, 'nudge', { p, v: [...dice.v] });
    }
    resolveDice(s);
  },

  raider(s: IslandState, p: number, a: Action) {
    must(s.phase === 'raider', 'Ahora no puedes mover al Encapuchado.');
    moveRaider(s, p, a);
    s.phase = 'main';
  },

};
