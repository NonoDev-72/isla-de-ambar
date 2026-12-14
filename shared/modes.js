// Qué motor y qué bot usa cada modalidad. Mesa y servidor solo conocen esta interfaz.
import * as island from './engine.js';
import * as tides from './tides.js';
import { botAction as islandBot } from './bot.js';
import { botAction as tidesBot } from './tides-bot.js';

export const rulesFor = mode => mode === 'tides'
  ? { createGame: tides.createGame, applyAction: tides.applyAction, viewFor: tides.viewFor, botAction: tidesBot }
  : { createGame: island.createGame, applyAction: island.applyAction, viewFor: island.viewFor, botAction: islandBot };
