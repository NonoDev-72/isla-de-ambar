// Medidas, paleta y nombres del set de assets 3D.

export const HEX_RADIUS = 1;

export const TILE_HEIGHT = 0.22;

export const TILE_TOP = TILE_HEIGHT + 0.05;

export const SEA_TOP = 0.12;

export const SQ3 = Math.sqrt(3);

// ---------------------------------------------------------------- paleta
export const PALETTE = {
  soil: 0x6b4f3a, soilDark: 0x4e3929,
  forest: 0x4f7a3a, pine: 0x2f5d3a, pine2: 0x3d7046, leaf: 0x6f9a3c, trunk: 0x6a4528,
  hills: 0xc9774a, clay: 0xb5532f, brick: 0xa8442a, kiln: 0x8c5a43,
  pasture: 0x8cc152, bush: 0x5f9a3a, wool: 0xf4f1ea, sheepFace: 0x2b2522, fence: 0x9a7650,
  fields: 0xe3b54a, wheat: 0xf0cc5c, wheatDark: 0xc99a2e, hay: 0xd9b04a,
  mountains: 0x8a8f96, rock: 0x6f747c, rockDark: 0x575b62, snow: 0xf3f6f8, ore: 0x5c8fd6,
  desert: 0xe8cf94, dune: 0xdcbf7f, cactus: 0x5d8f4e, bone: 0xece3cf,
  sea: 0x2f8fb8, seaDeep: 0x23708f, foam: 0xe6f4f8, wood: 0x8a6240, woodDark: 0x5e3f27,
  token: 0xf3e6c8, tokenRim: 0xb89563,
  robber: 0x2a2730, robberCloth: 0x3b3644, lantern: 0xffc35a,
};

export const PLAYER_COLORS = {
  rojo: 0xc8402f,
  azul: 0x2f6fd0,
  marfil: 0xeee3c8,
  violeta: 0x7b4bb3,
};

export const PIECE_SCALE = 1.35; // tamaño de poblados/ciudades respecto al hexágono

export const TERRAINS = ['forest', 'hills', 'pasture', 'fields', 'mountains', 'desert'];

export const TERRAIN_INFO = {
  forest:    { nombre: 'Bosque',  recurso: 'Madera' },
  hills:     { nombre: 'Barrizal', recurso: 'Arcilla' },
  pasture:   { nombre: 'Pradera', recurso: 'Lana' },
  fields:    { nombre: 'Trigal',  recurso: 'Grano' },
  mountains: { nombre: 'Cumbres', recurso: 'Mineral' },
  desert:    { nombre: 'Desierto', recurso: '—' },
  sea:       { nombre: 'Mar',     recurso: '—' },
};
