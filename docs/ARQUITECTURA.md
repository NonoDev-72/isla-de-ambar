# Arquitectura

## Idea central

El servidor manda. El navegador solo pinta lo que recibe y envía *acciones*. Cada acción pasa por el motor de reglas, que la valida y devuelve el estado nuevo o un `RuleError`. Cada persona recibe una *vista* (`viewFor`) sin las manos ajenas ni lo oculto. El mismo motor funciona en el navegador para las partidas locales.

```
navegador ── acción ──▶ servidor ──▶ motor (shared/modes/*) ──▶ estado
     ▲                                                          │
     └──────────────── vista de cada jugador ◀──────────────────┘
```

## Sincronización online

El servidor es la única fuente de verdad y envía la vista completa de cada persona tras cada cambio. Como la conexión puede morir sin aviso (móvil bloqueado, cambio de pestaña), `client/src/net/client.js` manda un `ping` cada 10 s y reconecta si el servidor lleva 25 s callado. Al volver a la pestaña pide `sync`, y el servidor devuelve la sala y la partida actuales. `GameScreen.push` descarta estados repetidos o más antiguos que el que ya se ve.

## shared/

Sin dependencias de navegador ni de Node. Es TypeScript puro, determinista y con azar sembrado (`core/random.ts`). Los tipos comunes están en `core/types.ts` y los de cada modalidad en `modes/<nombre>/types.ts`. Los bots reciben la *vista* de su asiento, no el estado completo, así que las consultas aceptan cualquiera de los dos (`IslandRead`, `TidesRead`).

| Carpeta | Qué hay |
|---|---|
| `core/` | `errors` (`RuleError`, `must`), `resources`, `random`, `turn`, `log`, `actions` (despachador `makeApplyAction`), `trade` (comercio común), `bot-utils` |
| `modes/catalog.ts` | nombre, texto y puntos por defecto de cada modalidad |
| `modes/index.ts` | `rulesFor(mode)` devuelve el motor de una modalidad |
| `modes/island/` | Isla de Ámbar: `board`, `constants`, `queries`, `economy`, `actions/`, `bot/`, `engine.ts` (API pública) |
| `modes/tides/` | Mareas y Corsarios, con la misma forma |
| `table.ts` | mesa: turnos, bots, temporizador y vistas |

Cada motor expone lo mismo: `createGame`, `applyAction`, `viewFor` y su bot (`bot/index.ts`).

## server/

`index.js` solo compone. `http.js` sirve `dist/` y `/salud`; `rooms.js` guarda las salas en memoria; `sockets.js` aplica límite de ritmo y latido; `messages/lobby.js` y `messages/seated.js` atienden cada tipo de mensaje; `errors.js` separa errores para el usuario de los internos.

## client/src/

- `main.js`: crea la escena y registra las pantallas.
- `app/`: menús y sesiones. Se llaman entre sí mediante `app/router.js` para evitar importaciones circulares.
- `game/`: `GameScreen` es el controlador. Los componentes (`components/`) y los diálogos (`dialogs/`) son funciones que reciben `game`.
- `modes/`: lo que cambia entre modalidades. Ver más abajo.
- `scene/`: la clase `Scene` se reparte en mixins (`island-board`, `sea-chart`, `selection`, `camera`...), cada uno con una responsabilidad.
- `assets3d/`: geometría procedural; `index.js` es la API.
- `styles/`: CSS por componente; `index.css` fija el orden de carga (`responsive` va el último).

## Añadir una modalidad

1. **Reglas**: carpeta `shared/modes/<nombre>/` con un `engine.ts` que exporte lo mismo que el de `island`. Puedes apoyarte en `core/`.
2. **Catálogo**: añade la entrada en `shared/modes/catalog.ts` y el motor en `shared/modes/index.ts`.
3. **Interfaz**: carpeta `client/src/modes/<nombre>/` con un `index.js` que exporte un objeto «variante».
4. **Registro**: añádela en `client/src/modes/index.js`.
5. **Tests**: copia el estilo de `test/tides.test.ts` (partidas completas entre bots, la vista no filtra secretos).

### La variante

`GameScreen` no sabe nada de ninguna modalidad: pregunta a su variante. Campos que debe tener (los de `modes/island/index.js` sirven de ejemplo):

- Datos: `help`, `noSum`, `sounds`, `resources(view)`, `costOf(view, k)`, `rate(game, r)`.
- Reglas e ayuda: `bot(view)`, `showRules(view)`, `showCosts(view)`, `describe(game, a)`, `hint(game, a)`.
- Tablero: `syncBoard`, `reap`, `renderTargets`, `tipContent`, y opcionalmente `detach` y `effect`.
- Textos: `logLines`, `topic`, `situation`, y opcionalmente `badge`.
- Jugadores y recursos: `stats`, `playerFacts`, `tally`, `sources`, `uses`.
- Mano: `actions`, y opcionalmente `cards`.

## Comprobar que no se rompe nada

`npm run typecheck` revisa los tipos y `npm test` cubre reglas, bots y servidor. La interfaz y el 3D no tienen tests automáticos: prueba a mano una partida local de cada modalidad (con bots, para ir rápido) antes de abrir la PR.
