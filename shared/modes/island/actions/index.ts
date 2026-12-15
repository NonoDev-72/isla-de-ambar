import { tradeActions } from '../../../core/trade.ts';
import { setupActions } from './setup.ts';
import { diceActions } from './dice.ts';
import { buildActions } from './build.ts';
import { cardActions } from './cards.ts';
import { turnActions } from './turn.ts';

export const ACTIONS = { ...setupActions, ...diceActions, ...buildActions, ...cardActions, ...turnActions, ...tradeActions };
