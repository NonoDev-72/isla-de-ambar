// Ficha de recurso con cantidad opcional.

import { RES_NAME } from '../../../shared/core/resources.ts';
import { h } from './h.js';
import { icon } from './icons.js';

/** Ficha de recurso con cantidad opcional. */
export const chip = (res, n) => h(`span.chip.r-${res}`, { title: RES_NAME[res], 'aria-label': `${n ?? ''} ${RES_NAME[res]}` }, icon(res), n !== undefined && h('b', String(n)));

export const bagChips = bag => Object.entries(bag).filter(([, n]) => n).map(([r, n]) => chip(r, n));
