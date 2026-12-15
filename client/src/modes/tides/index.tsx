// Modalidad «Mareas y Corsarios».
// Un objeto con todo lo que la pantalla de partida necesita saber de ella (ver modes/README.md).
import { RES } from '../../../../shared/core/resources.ts';
import { BUILD } from '../../../../shared/modes/tides/constants.ts';
import { bankRate } from '../../../../shared/modes/tides/queries.ts';
import { botAction } from '../../../../shared/modes/tides/bot/index.ts';
import { openDialog } from '../../ui/dialog.tsx';
import type { Variant } from '../../types.ts';
import { HELP } from './help.ts';
import { showTidesRules, buildTable } from './rules.tsx';
import { syncBoard, detach, reap } from './board.ts';
import { logLines } from './log.tsx';
import { effect } from './effects.ts';
import { topic, badge, situation } from './prompt.tsx';
import { stats, playerFacts, tally } from './players.tsx';
import { sources, uses } from './resources.tsx';
import { actions } from './actions.tsx';
import { renderTargets } from './targets.ts';
import { describe, hint } from './hints.ts';
import { tipContent } from './tooltip.tsx';

export const tides: Variant = {
  help: HELP, noSum: true, sounds: { sail: 'card', plunder: 'raider', deliver: 'amber', explore: 'amber', board: 'build' },
  resources: () => RES,
  costOf: (view, k) => BUILD[k as keyof typeof BUILD]?.cost ?? (k === 'board' ? { grain: 1 } : undefined),
  rate: game => bankRate(game.view, game.view.you),
  bot: view => botAction(view, view.you),
  showRules: view => showTidesRules(view?.target),
  showCosts: () => { openDialog('Costes', buildTable, { cls: 'wide' }); },
  syncBoard, detach, reap, effect, logLines,
  topic, badge, situation, stats, playerFacts, tally,
  sources, uses, actions, renderTargets,
  describe, hint, tipContent,
};
