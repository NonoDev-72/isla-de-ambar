import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, applyAction, viewFor, targets, NEAR, score, BUILD, boardings } from '../shared/modes/tides/engine.ts';
import { botAction } from '../shared/modes/tides/bot/index.ts';
import { waitingFor, RES, RuleError } from '../shared/modes/island/engine.ts';
import { seeded } from '../shared/core/random.ts';
import type { Level } from '../shared/core/types.ts';
import type { TidesState } from '../shared/modes/tides/types.ts';

function run(n: number, seed: number, stop: (s: TidesState) => boolean = () => false, level?: Level) {
  const rand = seeded(seed); let s = createGame({ players: [...'ABCD'].slice(0, n), seed, rand }), i = 0;
  while (s.phase !== 'over' && !stop(s) && i++ < 9000) {
    const p = waitingFor(s)[0]; s = applyAction(s, p, botAction(viewFor(s, p), p, level)!, rand);
    assert.ok(s.players.every(x => RES.every(r => x.hand[r] >= 0)));
    const at = [...s.ships, ...s.corsairs].map(x => x.at);
    assert.equal(new Set(at).size, at.length, 'un barco por casilla'); assert.ok(at.every(x => s.hexes[x].kind === 'sea'));
  }
  return s;
}
const denied = (f: () => unknown) => assert.throws(f, (e: unknown) => e instanceof RuleError);

test('mareas: 90 partidas entre bots terminan', () => {
  const t: number[] = [], sum = { trofeos: 0, encargos: 0, hallazgos: 0 }, types: Record<string, number> = {};
  for (let i = 1; i <= 90; i++) {
    const s = run(2 + i % 3, i, undefined, i % 6 ? 'normal' : 'easy');
    assert.equal(s.phase, 'over', `semilla ${i}`); assert.ok(score(s, s.winner!) >= 12); t.push(s.turn.n);
    s.players.forEach(x => { sum.trofeos += x.trophies; sum.encargos += x.orders; sum.hallazgos += x.found; });
    Object.values(s.buildings).forEach(b => { types[b.type] = (types[b.type] ?? 0) + 1; });
  }
  t.sort((a, b) => a - b); console.log('mareas, turnos:', t[0], t[45], t.at(-1), sum, types);
});
test('mareas: la vista no revela islas ocultas ni manos', () => {
  const s = run(3, 4, x => x.phase === 'roll'), v = viewFor(s, 0);
  const fog = v.hexes.filter(h => h.fog);
  assert.ok(fog.length && fog.every(h => h.terrain === undefined && h.num === undefined));
  assert.ok(v.players[1].hand === undefined && v.corsairs.every(c => (c as { hold?: unknown }).hold === undefined));
});
test('mareas: navegar, explorar, construir y abordar', () => {
  let s = run(2, 7, x => x.phase === 'main'); const p = s.turn.p, x = s.ships.find(y => y.p === p)!;
  for (const r of RES) s.players[p].hand[r] = 3;
  delete x.used;
  const fogSea = s.hexes.find(h => h.kind === 'sea' && NEAR[h.id].some(n => s.hexes[n].fog) && targets(s, p, 'sail', x.id).includes(h.id));
  const to = fogSea?.id ?? targets(s, p, 'sail', x.id)[0], t = applyAction(s, p, { type: 'sail', ship: x.id, at: to });
  if (fogSea) assert.ok(t.players[p].found > s.players[p].found);
  denied(() => applyAction(t, p, { type: 'sail', ship: x.id, at: x.at }));
  const home = targets(s, p, 'watch')[0], w = applyAction(s, p, { type: 'build', piece: 'watch', at: home });
  assert.equal(score(w, p), score(s, p) + 1);
  denied(() => applyAction(w, p, { type: 'build', piece: 'farm', at: home }));
  denied(() => applyAction(s, p, { type: 'build', piece: 'toString', at: home }));
  s.corsairs[0] = { at: NEAR[x.at].find(n => s.hexes[n].kind === 'sea' && !s.ships.some(y => y.at === n) && s.corsairs[1].at !== n)!, hold: { ...s.corsairs[0].hold, ore: 2 } };
  const f = boardings(s, p).find(b => b.corsair === 0)!, win = applyAction(s, p, { type: 'board', ship: f.ship, corsair: 0 }, () => 0.99);
  assert.equal(win.players[p].trophies, 1); assert.equal(win.players[p].hand.ore, 5); assert.equal(win.players[p].hand.amber, 4);
  assert.equal(applyAction(s, p, { type: 'board', ship: f.ship, corsair: 0 }, () => 0).players[p].trophies, 0);
  assert.ok(BUILD.refuge.max);
});
