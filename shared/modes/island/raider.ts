// El Encapuchado: bloquea una casilla y, al llegar, su dueño cobra un tributo del banco.

import { must } from '../../core/errors.ts';
import { bag } from '../../core/resources.ts';
import { say } from '../../core/log.ts';
import { produces } from './constants.ts';
import { getBoard } from './board.ts';
import { targets } from './queries.ts';
import { grant } from './economy.ts';
import type { Action } from '../../core/types.ts';
import type { IslandState } from './types.ts';

export function moveRaider(s: IslandState, p: number, { tile }: Action) {
  const legal = targets(s, p, 'raider');
  if (!legal.length) { s.raider = null; return; }
  must(legal.includes(tile), 'El Encapuchado no puede ir ahí.');
  s.raider = tile;
  say(s, 'raider', { p, tile });
  const res = produces(s, getBoard(s.seed).tiles[tile]), got = bag();
  if (res) got[res] = grant(s, p, res, 1);
  say(s, 'tribute', { p, res, got });
}
