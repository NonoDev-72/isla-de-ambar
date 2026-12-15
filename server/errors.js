// Errores que se muestran a quien juega, y comprobaciones sobre lo que llega por la red.
import { RuleError } from '../shared/core/errors.js';

export class UserError extends Error {}
export const must = (ok, msg) => { if (!ok) throw new UserError(msg); };
export const isUserFacing = err => err instanceof UserError || err instanceof RuleError;
export const cleanName = n => (typeof n === 'string' ? n.replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 16) : '') || 'Invitado';
