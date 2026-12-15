// Registro de modalidades en la interfaz. Para añadir una: crea su carpeta aquí (ver README.md)
// y regístrala en este archivo, junto a su motor en shared/modes/.
import type { Variant } from '../types.ts';
import { island } from './island/index.tsx';
import { tides } from './tides/index.tsx';

const VARIANTS: Record<string, Variant> = { amber: island, tides };

export const variantFor = (mode: string): Variant => VARIANTS[mode] ?? island;
