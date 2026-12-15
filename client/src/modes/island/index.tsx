// Modalidad «Isla de Ámbar».
// Un objeto con todo lo que la pantalla de partida necesita saber de ella (ver modes/README.md).
import { costs, resOf } from '../../../../shared/modes/island/constants.ts';
import { bankRate } from '../../../../shared/modes/island/queries.ts';
import { botAction } from '../../../../shared/modes/island/bot/index.ts';
import type { Cost } from '../../../../shared/core/types.ts';
import { openDialog } from '../../ui/dialog.tsx';
import type { Variant } from '../../types.ts';
import { HELP } from './help.ts';
import { showRules, costTable } from './rules.tsx';
import { syncBoard, reap } from './board.ts';
import { logLines } from './log.tsx';
import { effect } from './effects.ts';
import { topic, situation } from './prompt.tsx';
import { stats, playerFacts, tally } from './players.tsx';
import { sources, uses } from './resources.tsx';
import { actions } from './actions.tsx';
import { cards } from './cards.tsx';
import { renderTargets } from './targets.ts';
import { describe, hint } from './hints.ts';
import { tipContent } from './tooltip.tsx';

export const island: Variant = {
  help: HELP, noSum: false, sounds: {},
  resources: resOf,
  costOf: (view, k) => (costs(view) as Record<string, Cost>)[k],
  rate: (game, r) => bankRate(game.view, game.view.you, r),
  bot: view => botAction(view, view.you),
  showRules: view => showRules(view?.target),
  showCosts: view => { openDialog('Costes', () => costTable(view?.target)); },
  syncBoard, reap, effect, logLines,
  topic, situation, stats, playerFacts, tally,
  sources, uses, actions, cards, renderTargets,
  describe, hint, tipContent,
};
