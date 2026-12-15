// Qué motor y qué bot usa cada modalidad. Mesa y servidor solo conocen esta interfaz.

import * as island from './island/engine.ts';
import * as tides from './tides/engine.ts';
import { botAction as islandBot } from './island/bot/index.ts';
import { botAction as tidesBot } from './tides/bot/index.ts';
import type { Rules } from '../core/types.ts';
export { MODES } from './catalog.ts';

const rules = (engine: Omit<Rules<any, any>, 'botAction'>, botAction: Rules<any, any>['botAction']): Rules<any, any> => ({ createGame: engine.createGame, applyAction: engine.applyAction, viewFor: engine.viewFor, botAction });
const ISLAND = rules(island, islandBot), TIDES = rules(tides, tidesBot);

export const rulesFor = (mode?: string): Rules<any, any> => mode === 'tides' ? TIDES : ISLAND;
