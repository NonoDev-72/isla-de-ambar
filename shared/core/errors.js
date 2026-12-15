// Error de reglas: su mensaje se muestra tal cual a quien juega.

export class RuleError extends Error {}
export const must = (ok, msg) => { if (!ok) throw new RuleError(msg); };
