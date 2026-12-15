// El Encapuchado: bloquea una casilla y roba.

import { must } from '../../core/errors.js';
import { RES, total } from '../../core/resources.js';
import { say } from '../../core/log.js';
import { targets, victims } from './queries.js';

export function moveRaider(s, p, { tile, victim }, rand) {
  const legal = targets(s, p, 'raider');
  if (!legal.length) { s.raider = null; return; }
  must(legal.includes(tile), 'El Encapuchado no puede ir ahí.');
  const prey = victims(s, p, tile);
  must(prey.length ? prey.includes(victim) : victim == null, 'Elige a quién robar.');
  s.raider = tile;
  say(s, 'raider', { p, tile });
  if (prey.length) {
    const hand = s.players[victim].hand;
    let k = Math.floor(rand() * total(hand));
    const res = RES.find(r => (k -= hand[r]) < 0);
    hand[res]--; s.players[p].hand[res]++;
    say(s, 'steal', { p, from: victim, res });
  }
}
