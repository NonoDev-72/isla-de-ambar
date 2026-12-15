// Registro de modalidades en la interfaz. Para añadir una: crea su carpeta aquí (ver README.md)
// y regístrala en este archivo, junto a su motor en shared/modes/.
import { island } from './island/index.js';
import { tides } from './tides/index.js';

const VARIANTS = { classic: island, amber: island, tides };

export const variantFor = mode => VARIANTS[mode] ?? island;
