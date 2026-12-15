// Modalidad «Isla»: sirve para la clásica y para Isla de Ámbar.
// Un objeto con todo lo que GameScreen necesita saber de ella (ver modes/README.md).
import { dialog } from '../../ui/index.js';
import { resOf, costs } from '../../../../shared/modes/island/constants.js';
import { bankRate } from '../../../../shared/modes/island/queries.js';
import { botAction } from '../../../../shared/modes/island/bot/index.js';
import { HELP } from './help.js';
import { showRules, costTable } from './rules.js';
import { syncBoard, reap } from './board.js';
import { logLines } from './log.js';
import { effect } from './effects.js';
import { topic, situation } from './prompt.js';
import { stats, playerFacts, tally } from './players.js';
import { sources, uses } from './resources.js';
import { actions } from './actions.js';
import { cards } from './cards.js';
import { forced } from './dialogs.js';
import { renderTargets } from './targets.js';
import { describe, hint } from './hints.js';
import { tipContent } from './tooltip.js';

export const island = {
  help: HELP, noSum: false, sounds: {},
  resources: resOf,
  costOf: (view, k) => costs(view)[k],
  rate: (game, r) => bankRate(game.view, game.view.you, r),
  bot: view => botAction(view, view.you),
  showRules: view => showRules(view?.target, view?.mode),
  showCosts: view => dialog('Costes', () => costTable(view?.target, view?.mode)),
  syncBoard, reap, effect, logLines,
  topic, situation, stats, playerFacts, tally,
  sources, uses, actions, cards, forced, renderTargets,
  describe, hint, tipContent,
};
