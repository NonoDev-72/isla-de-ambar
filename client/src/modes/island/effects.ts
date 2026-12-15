// Avisos propios de la isla: títulos.
import { toast } from '../../ui/toast.tsx';
import { banner } from '../../game/effects.ts';
import type { Game } from '../../game/controller.ts';
import type { LogEvent, View } from '../../types.ts';

export function effect(_game: Game, e: LogEvent, v: View) {
  if (e.t === 'route') { toast(`${v.players[e.p].name} consigue la Gran Ruta.`); banner(_game, '¡Gran Ruta!', 'title'); }
}
