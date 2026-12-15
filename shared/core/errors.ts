// Error de reglas: su mensaje se muestra tal cual a quien juega.

export class RuleError extends Error {}

/** Lanza un RuleError si `ok` es falso; además, estrecha el tipo igual que un `if`. */
export function must(ok: unknown, msg: string): asserts ok {
  if (!ok) throw new RuleError(msg);
}
