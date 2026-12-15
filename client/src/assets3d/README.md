# Assets 3D

Casillas, piezas y dados low-poly generados por código con Three.js. No hay modelos ni texturas externas. `index.js` es la API pública; el resto de archivos son internos.

## Archivos
- `constants.js`, `materials.js`, `layout.js`: medidas, materiales y coordenadas del hexágono.
- `tiles/`: casillas (`base`, `sea`, `harbor`) y su decoración por terreno en `tiles/decor/`.
- `token.js`: ficha numérica (el número se dibuja en un canvas).
- `pieces/`: poblado/villa/camino (`player`), Encapuchado (`robber`), faro y santuario.
- `sea/`: piezas de Mareas y Corsarios (barcos, corsarios, boyas, carteles).
- `dice.js`: dado y su rotación para cada valor.
- `bake.js`: fusiona mallas por material (~100 → ~7 draw calls por casilla).

## API rápida
```js
import * as A from './index.js';
A.createTile('forest' | 'hills' | 'pasture' | 'fields' | 'mountains' | 'desert' | 'sea', { seed })
A.createHarbor(resource | null, { facing: 0-5 })
A.createNumberToken(n)               // 2-12
A.createSettlement(color) / A.createCity(color) / A.createRoad(color)
A.createDie({ color, pipColor });  die.userData.body.rotation.copy(A.dieRotationFor(v))
A.bakeStatic(obj)
```

## Convenciones
- Hexágono pointy-top, radio 1. La cara superior de la casilla está en `TILE_TOP`.
- El centro de cada casilla queda libre (radio ~0.35) para la ficha y el Encapuchado.
- Colores de jugador: `PLAYER_COLORS` (rojo, azul, marfil, violeta).
- Si cambias una pieza, comprueba que sigue encajando con la escena en una partida local.
