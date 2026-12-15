// Errores que se muestran a quien juega, y comprobaciones sobre lo que llega por la red.
import { RuleError } from '../shared/core/errors.ts';

export class UserError extends Error {}

export function must(ok: unknown, msg: string): asserts ok {
  if (!ok) throw new UserError(msg);
}
export const isUserFacing = (err: unknown): boolean => err instanceof UserError || err instanceof RuleError;
export const cleanName = (n: unknown): string => (typeof n === 'string' ? n.replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 16) : '') || 'Invitado';
