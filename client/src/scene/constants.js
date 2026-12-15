// Constantes de la escena.

export const GAP = 1.02, SQ = Math.sqrt(3) / 2, SEA = 0x23708f;

export const calm = matchMedia('(prefers-reduced-motion: reduce)');

export const ease = t => 1 - (1 - t) ** 3;
