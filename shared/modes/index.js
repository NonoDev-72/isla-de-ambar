// Qué motor y qué bot usa cada modalidad. Mesa y servidor solo conocen esta interfaz.

import * as island from './island/engine.js';
import * as tides from './tides/engine.js';
import { botAction as islandBot } from './island/bot/index.js';
import { botAction as tidesBot } from './tides/bot/index.js';
export { MODES } from './catalog.js';

const rules = (engine, botAction) => ({ createGame: engine.createGame, applyAction: engine.applyAction, viewFor: engine.viewFor, botAction });
const ISLAND = rules(island, islandBot), TIDES = rules(tides, tidesBot);

export const rulesFor = mode => mode === 'tides' ? TIDES : ISLAND;
