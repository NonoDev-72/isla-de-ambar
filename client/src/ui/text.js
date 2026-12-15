// Pequeños formateadores de texto en español.

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
/** Une con comas y «y»: ['a', 'b', 'c'] → «a, b y c». */
export const list = a => a.length > 1 ? `${a.slice(0, -1).join(', ')} y ${a.at(-1)}` : a[0] ?? '';
