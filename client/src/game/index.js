import { GameScreen } from './GameScreen.js';
import { variantFor } from '../modes/index.js';

/** Crea la pantalla de partida de una modalidad ('classic' | 'amber' | 'tides'). */
export const createGameScreen = (mode, opts) => new GameScreen(opts, variantFor(mode));
