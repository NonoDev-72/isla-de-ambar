import { tradeActions } from '../../../core/trade.js';
import { setupActions } from './setup.js';
import { diceActions } from './dice.js';
import { buildActions } from './build.js';
import { cardActions } from './cards.js';
import { turnActions } from './turn.js';

export const ACTIONS = { ...setupActions, ...diceActions, ...buildActions, ...cardActions, ...turnActions, ...tradeActions };
