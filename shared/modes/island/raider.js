// El Encapuchado: bloquea una casilla y, al llegar, su dueño cobra un tributo del banco.

import { must } from '../../core/errors.js';
import { bag } from '../../core/resources.js';
import { say } from '../../core/log.js';
import { produces } from './constants.js';
import { getBoard } from './board.js';
import { targets } from './queries.js';
import { grant } from './economy.js';

export function moveRaider(s, p, { tile }) {
  const legal = targets(s, p, 'raider');
  if (!legal.length) { s.raider = null; return; }
  must(legal.includes(tile), 'El Encapuchado no puede ir ahí.');
  s.raider = tile;
  say(s, 'raider', { p, tile });
  const res = produces(s, getBoard(s.seed).tiles[tile]), got = bag();
  if (res) got[res] = grant(s, p, res, 1);
  say(s, 'tribute', { p, res, got });
}
