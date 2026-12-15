// Tirada, pulir el destino y Encapuchado.

import { must } from '../../../core/errors.js';
import { say } from '../../../core/log.js';
import { nudges } from '../queries.js';
import { pay, produce } from '../economy.js';
import { moveRaider } from '../raider.js';

function resolveDice(s) {
  const sum = s.dice.v[0] + s.dice.v[1];
  s.dice.done = true;
  if (sum !== 7) { produce(s, sum); s.phase = 'main'; return; }
  say(s, 'seven', { p: s.turn.p });
  s.phase = 'raider';
}

export const diceActions = {

  roll(s, p, a, rand) {
    must(s.phase === 'roll', 'Ya has tirado los dados.');
    const v = [1 + Math.floor(rand() * 6), 1 + Math.floor(rand() * 6)];
    s.dice = { v, id: s.turn.n, done: false };
    say(s, 'roll', { p, v: [...v] });
    if (s.players[p].hand.amber > 0) s.phase = 'fate'; else resolveDice(s);
  },

  fate(s, p, a) {
    must(s.phase === 'fate', 'Ahora no puedes pulir el destino.');
    if (a.die !== undefined && a.die !== null) {
      must(nudges(s).some(n => n.die === a.die && n.delta === a.delta), 'Ese dado no puede cambiar así.');
      pay(s, p, { amber: 1 });
      s.dice.v[a.die] += a.delta;
      say(s, 'nudge', { p, v: [...s.dice.v] });
    }
    resolveDice(s);
  },

  raider(s, p, a) {
    must(s.phase === 'raider', 'Ahora no puedes mover al Encapuchado.');
    moveRaider(s, p, a);
    s.phase = 'main';
  },

};
