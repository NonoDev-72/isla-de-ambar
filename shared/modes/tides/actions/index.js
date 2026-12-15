import { tradeActions } from '../../../core/trade.js';
import { setupActions } from './setup.js';
import { turnActions } from './turn.js';
import { buildActions } from './build.js';
import { seaActions } from './sea.js';

export const ACTIONS = { ...setupActions, ...turnActions, ...buildActions, ...seaActions, ...tradeActions };
