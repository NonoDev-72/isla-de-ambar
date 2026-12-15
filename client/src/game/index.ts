import { variantFor } from '../modes/index.ts';
import { Game, type GameOptions } from './controller.ts';

/** Crea la partida de una modalidad ('amber' | 'tides'). */
export const createGameScreen = (mode: string, opts: GameOptions) => new Game(opts, variantFor(mode));
