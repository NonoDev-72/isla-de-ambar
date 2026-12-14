import { RES_NAME } from '../../shared/engine.js';

/** h('button.primary', { onclick }, 'Texto', nodo…). El texto nunca se interpreta como HTML. */
export function h(spec, props, ...kids) {
  const [tag, ...cls] = spec.split('.');
  const el = document.createElement(tag || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (props && (props.nodeType || typeof props !== 'object' || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(Infinity).filter(k => k !== null && k !== undefined && k !== false));
  return el;
}

export const PATHS = {
  wood: 'M12 1 5 10h3l-4 7h6v5h4v-5h6l-4-7h3z',
  clay: 'M3 5h8v6H3zM13 5h8v6h-8zM3 13h4v6H3zM9 13h8v6H9zM19 13h2v6h-2z',
  wool: 'M7 18v4h2v-4zM15 18v4h2v-4zM6 8a4 4 0 0 1 7-2 4 4 0 0 1 6 4 4 4 0 0 1-2 8H7A5 5 0 0 1 6 8z',
  grain: 'M11 22v-6h2v6zM12 1c2 2 2 4 0 6-2-2-2-4 0-6zM6 5c3 0 5 2 5 5-3 0-5-2-5-5zM18 5c0 3-2 5-5 5 0-3 2-5 5-5zM6 11c3 0 5 2 5 5-3 0-5-2-5-5zM18 11c0 3-2 5-5 5 0-3 2-5 5-5z',
  ore: 'M9 4 15 3l2 6-5 3-5-3zM6 10l5 4v7H6l-4-5zM18 10l4 6-4 5h-5v-7z',
  amber: 'M12 2c4 5 7 8.500 7 12.500a7 7 0 0 1-14 0C5 10.500 8 7 12 2z',
  road: 'M9 3h2v4h2V3h2l4 18h-6v-5h-2v5H5zM11 9v4h2V9z',
  settlement: 'M12 4 3 12h3v8h4v-5h4v5h4v-8h3z',
  city: 'M2 21V11l5-4 5 4V6l4-4 4 4v15h-6v-4h-3v4z',
  lighthouse: 'M9 6l3-4 3 4zM9 7h6v3H9zM9 11h6l2 10H7zM2 7l5 1v1l-5 1zM22 7l-5 1v1l5 1z',
  card: 'M6 2h12l1 1v18l-1 1H6l-1-1V3zM12 7l-3.500 5 3.500 5 3.500-5z',
  offering: 'M12 1c3 3 4.500 5 4.500 7.500a4.500 4.500 0 0 1-9 0C7.500 6 9 4 12 1zM3 15h18l-3 6H6z',
  trade: 'M3 8h12V4l6 6-6 6v-4H3zM21 17H9v-3l-5 5 5 4v-3h12z',
  bribe: 'M12 2a5 5 0 0 1 5 5l3 14H4L7 7a5 5 0 0 1 5-5zM9.500 7v3h5V7z',
  dice: 'M4 3h16l1 1v16l-1 1H4l-1-1V4zM8 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM16 14a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  bulb: 'M12 1a7 7 0 0 1 4 12.800V17H8v-3.200A7 7 0 0 1 12 1zM8 18h8v2H8zM10 21h4v2h-4z',
  check: 'M4 12l3-3 4 4 7-8 3 3-10 11z',
  refuge: 'M12 3c5 2 8 5 9 9h-3v8h-4v-5h-4v5H6v-8H3c1-4 4-7 9-9z',
  farm: 'M2 21v-8l5-4 5 4v8zM16 11h3l2 10h-7zM16.500 9 13 3l2-1 2.500 5L21 2l1 2-4 5z',
  market: 'M3 4h18l1 6a2.500 2.500 0 0 1-5 0 2.500 2.500 0 0 1-5 0 2.500 2.500 0 0 1-5 0 2.500 2.500 0 0 1-5 0zM4 14h16v7H4zM7 16v3h10v-3z',
  shipyard: 'M2 14h20l-4 7H6zM5 12V3h12v2H8v7zM14 5h2v4h2v3h-6V9h2z',
  watch: 'M12 1l2 4h-4zM6 6h3v2h2V6h2v2h2V6h3v5l-2 1 1 10H7l1-10-2-1zM11 15v4h2v-4z',
  ship: 'M11 2v13H3zM13 5l7 10h-7zM2 17h20l-4 5H6z',
  corsair: 'M11 1h2v2h6l-1 5 1 5h-6v3h9l-4 6H6l-4-6h9v-3H5l1-5-1-5h6z',
  anchor: 'M12 1a3 3 0 0 1 1.500 5.600V9H17v2h-3.500v8c3-.5 5-2.500 5.500-5l-2 1 3-5 2 5-1.500-.5C20 19 16 22 12 23c-4-1-8-4-8.500-8.500L2 15l2-5 3 5-2-1c.5 2.500 2.500 4.500 5.500 5v-8H7V9h3.500V6.600A3 3 0 0 1 12 1z',
  sail: 'M2 8c3-3 5-3 7 0s4 3 6 0 4-3 7 0v3c-3-3-5-3-7 0s-4 3-6 0-4-3-7 0zM2 15c3-3 5-3 7 0s4 3 6 0 4-3 7 0v3c-3-3-5-3-7 0s-4 3-6 0-4-3-7 0z',
  wave: 'M2 8c3-3 5-3 7 0s4 3 6 0 4-3 7 0v3c-3-3-5-3-7 0s-4 3-6 0-4-3-7 0zM2 15c3-3 5-3 7 0s4 3 6 0 4-3 7 0v3c-3-3-5-3-7 0s-4 3-6 0-4-3-7 0z',
  deliver: 'M3 8l9-5 9 5v9l-9 5-9-5zM12 5 6 8.300l6 3.300 6-3.300zM11 13.500 5 10v6l6 3.500z',
  board: 'M3 2l11 11-1.500 1.500L3 5zM21 2v3l-9 9-1.500-1.500zM5 13l6 6-2 1-1.500-1.500L4 22l-2-2 3.500-3.500L4 15zM19 13l1 2-1.500 1.500L22 20l-2 2-3.500-3.500L15 20l-2-1z',
  star: 'M12 2l3 7 7 .6-5.400 4.800L18.300 22 12 17.800 5.700 22l1.700-7.600L2 9.600 9 9z',
  hand: 'M4 6l9-3 2 1 1 12-9 4-2-1zM17 6l4 2-3 12-3 1 2-5z',
  shield: 'M12 2l8 3v6c0 5-3 9-8 11-5-2-8-6-8-11V5z',
  sound: 'M3 9h4l6-5v16l-6-5H3zM16 8c2 2 2 6 0 8zM18 5c5 4 5 10 0 14z',
  mute: 'M3 9h4l6-5v16l-6-5H3zM16 9l6 6-1 1-6-6zM22 9l-6 6-1-1 6-6z',
  book: 'M3 4c4-1 7 0 8 2v15c-2-2-5-2-8-1zM21 4c-4-1-7 0-8 2v15c2-2 5-2 8-1z',
  chat: 'M3 4h18v13H10l-5 4v-4H3z',
  exit: 'M4 3h9v4h-2V5H6v14h5v-2h2v4H4zM15 7l6 5-6 5v-4H9v-2h6z',
};

export function icon(name, cls = '') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', `icon ${cls}`);
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', PATHS[name]); p.setAttribute('fill-rule', 'evenodd');
  svg.append(p);
  return svg;
}

/** Ficha de recurso con cantidad opcional. */
export const chip = (res, n) => h(`span.chip.r-${res}`, { title: RES_NAME[res], 'aria-label': `${n ?? ''} ${RES_NAME[res]}` }, icon(res), n !== undefined && h('b', String(n)));
export const bagChips = bag => Object.entries(bag).filter(([, n]) => n).map(([r, n]) => chip(r, n));

export function toast(text, kind = '') {
  const el = h(`div.toast${kind ? '.' + kind : ''}`, text);
  const box = document.getElementById('toasts');
  box.append(el);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => el.remove(), 3800);
}

/** Abre un <dialog>. `build(cerrar)` devuelve el contenido. */
export function dialog(title, build, { closable = true, cls = '', onclose } = {}) {
  const d = h(`dialog${cls ? '.' + cls : ''}`, { 'aria-label': title });
  const close = () => { if (d.open) d.close(); };
  d.append(h('header', h('h2', title), closable && h('button.ghost.small', { onclick: close }, 'Cerrar')), h('div.body', build(close)));
  d.addEventListener('cancel', e => { if (!closable) e.preventDefault(); });
  d.addEventListener('close', () => { d.remove(); onclose?.(); });
  if (closable) d.addEventListener('click', e => { if (e.target === d) close(); });
  document.body.append(d);
  d.showModal();
  return { el: d, close };
}
