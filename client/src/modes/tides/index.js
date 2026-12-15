// Modalidad «Mareas y Corsarios».
// Un objeto con todo lo que GameScreen necesita saber de ella (ver modes/README.md).
import { dialog } from '../../ui/index.js';
import { RES } from '../../../../shared/core/resources.ts';
import { BUILD } from '../../../../shared/modes/tides/constants.ts';
import { bankRate } from '../../../../shared/modes/tides/queries.ts';
import { botAction } from '../../../../shared/modes/tides/bot/index.ts';
import { HELP } from './help.js';
import { showTidesRules, buildTable } from './rules.js';
import { syncBoard, detach, reap } from './board.js';
import { logLines } from './log.js';
import { effect } from './effects.js';
import { topic, badge, situation } from './prompt.js';
import { stats, playerFacts, tally } from './players.js';
import { sources, uses } from './resources.js';
import { actions } from './actions.js';
import { renderTargets } from './targets.js';
import { describe, hint } from './hints.js';
import { tipContent } from './tooltip.js';

export const tides = {
  help: HELP, noSum: true, sounds: { sail: 'card', plunder: 'raider', deliver: 'amber', explore: 'amber', board: 'build' },
  resources: () => RES,
  costOf: (view, k) => BUILD[k]?.cost ?? (k === 'board' ? { grain: 1 } : undefined),
  rate: game => bankRate(game.view, game.view.you),
  bot: view => botAction(view, view.you),
  showRules: view => showTidesRules(view?.target),
  showCosts: () => dialog('Costes', buildTable, { cls: 'wide' }),
  syncBoard, detach, reap, effect, logLines,
  topic, badge, situation, stats, playerFacts, tally,
  sources, uses, actions, renderTargets,
  describe, hint, tipContent,
};
