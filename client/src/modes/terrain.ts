import { TERRAIN_INFO } from '../assets3d/index.js';

/** Nombre del terreno en castellano (el catálogo vive junto a los modelos 3D). */
export const terrainName = (terrain: string): string => (TERRAIN_INFO as Record<string, { nombre: string }>)[terrain].nombre;
