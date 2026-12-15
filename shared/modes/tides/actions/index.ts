import { tradeActions } from '../../../core/trade.ts';
import { setupActions } from './setup.ts';
import { turnActions } from './turn.ts';
import { buildActions } from './build.ts';
import { seaActions } from './sea.ts';

export const ACTIONS = { ...setupActions, ...turnActions, ...buildActions, ...seaActions, ...tradeActions };
