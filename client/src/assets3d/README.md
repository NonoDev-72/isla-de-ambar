# Isla de Ámbar · assets 3D (v1)

Set original de assets low-poly para el tablero hexagonal, generados por código con Three.js r187.

## Archivos
- `assets.js`: módulo ES con todas las piezas. Es la fuente principal.
- `index.html`: visor (tablero montado + catálogo, `#catalogo`). Carga Three desde jsDelivr.
- `glb/`: 22 modelos exportados (casillas, muelle, poblado/ciudad/camino en 4 colores, ladrón, dado). ~1 MB en total.

## API rápida
```js
import * as A from './assets.js';
A.createTile('forest' | 'hills' | 'pasture' | 'fields' | 'mountains' | 'desert' | 'sea', { seed })
A.createHarbor(resource | null, { facing: 0-5 })
A.createNumberToken(n)               // 2-12, número dibujado en canvas
A.createSettlement(color) / A.createCity(color) / A.createRoad(color)
A.createRobber()
A.createDie({ color, pipColor });  die.userData.body.rotation.copy(A.dieRotationFor(v))
A.bakeStatic(obj)                    // fusiona mallas por material (~100 → ~7 draw calls por casilla)
A.axialToWorld(q, r), A.hexCorners(center), A.standardLayout(), A.seaRing()
```

## Convenciones
- Hexágono pointy-top, radio 1. Cara superior de la casilla en `A.TILE_TOP` (las piezas se apoyan ahí).
- El centro de cada casilla queda libre (radio ~0.35) para la ficha numérica y el ladrón.
- Colores de jugador: `A.PLAYER_COLORS` (rojo, azul, marfil, violeta).

## Regenerar GLB
`node export.mjs <carpeta>` (requiere `npm i three@0.187.0` y un polyfill de FileReader; `export.mjs`). Las fichas numéricas no se exportan porque su número es una textura de canvas.
