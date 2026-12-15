// Selectores de modalidad y de puntos para ganar, comunes al menú local y a la sala online.
import { h, icon } from '../ui/index.js';
import { MODES } from '../../../shared/modes/catalog.js';

export const modePicker = (value, set, disabled) => h('fieldset.modes', { disabled }, h('legend', 'Modalidad'), Object.entries(MODES).map(([k, m]) => h('button', { type: 'button', 'aria-pressed': String(k === value), onclick: () => set(k) }, icon({ amber: 'amber', classic: 'settlement', tides: 'ship' }[k], 'big'), h('span', h('b', m.name), h('small', m.text)))));

export const targetPicker = (value, set, disabled) => h('fieldset.pick', { disabled }, h('legend', 'Puntos para ganar'), [8, 10, 12, 15].map(n => h('button', { type: 'button', 'aria-pressed': String(n === value), onclick: () => set(n) }, String(n))));
