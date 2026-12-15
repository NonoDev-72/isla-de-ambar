# Arquitectura

## Idea central

El servidor manda. El navegador solo pinta lo que recibe y envía *acciones*. Cada acción pasa por el motor de reglas, que la valida y devuelve el estado nuevo o un `RuleError`. Cada persona recibe una *vista* (`viewFor`) sin las manos ajenas ni lo oculto. El mismo motor funciona en el navegador para las partidas locales.

```
navegador ── acción ──▶ servidor ──▶ motor (shared/modes/*) ──▶ estado
     ▲                                                          │
     └──────────────── vista de cada jugador ◀──────────────────┘
```

## Sincronización online

El servidor es la única fuente de verdad y envía la vista completa de cada persona tras cada cambio. Como la conexión puede morir sin aviso (móvil bloqueado, cambio de pestaña), `client/src/net/client.js` manda un `ping` cada 10 s y reconecta si el servidor lleva 25 s callado. Al volver a la pestaña pide `sync`, y el servidor devuelve la sala y la partida actuales. `Game.push` (`game/controller.ts`) descarta estados repetidos o más antiguos que el que ya se ve.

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

`index.ts` solo compone. `http.ts` sirve `dist/`, `/salud`, `/licencias` y las páginas de `legal.ts` (aviso legal y privacidad); `rooms.ts` guarda las salas en memoria; `sockets.ts` aplica límite de ritmo y latido; `messages/lobby.ts` y `messages/seated.ts` atienden cada tipo de mensaje; `errors.ts` separa errores para el usuario de los internos; `types.ts` define los mensajes y las salas.

## client/src/

La interfaz es React con TypeScript (`.tsx`). La escena 3D, la red y el audio siguen siendo JavaScript imperativo y React solo los rodea.

- `main.tsx`: crea la escena 3D, monta `App` y abre la primera pantalla.
- `App.tsx`: pinta la pantalla actual (`app/nav.ts`), los avisos y los diálogos.
- `app/`: pantallas de menú (`Home`, `LocalSetup`, `OnlineMenu`, `Lobby`) y las sesiones (`local-game`, `online-game`). Se llaman entre sí mediante `app/router.ts` para evitar importaciones circulares.
- `game/controller.ts`: la clase `Game`. Recibe las vistas del motor, las anima en orden y avisa a React (`useGame`). No dibuja nada.
- `game/components/` y `game/dialogs/`: componentes React que leen de `game`. `GameView.tsx` los reúne.
- `game/effects.ts` y `components/FxLayer.tsx`: letreros, puntos y recursos que vuelan. Cada efecto se apunta en `game.fx` y se pinta en la capa.
- `ui/`: piezas comunes (`Icon`, `Chip`, `ResArt`), diálogos (`openDialog`) y avisos (`toast`).
- `styles/motion.css`: todas las animaciones nuevas, con un bloque final para «movimiento reducido».
- `modes/`: lo que cambia entre modalidades. Ver más abajo.
- `scene/`: la clase `Scene` se reparte en mixins (`island-board`, `sea-chart`, `selection`, `camera`...), cada uno con una responsabilidad.
- `assets3d/`: geometría procedural; `index.js` es la API.
- `styles/`: CSS por componente; `index.css` fija el orden de carga (`responsive` va el último).

## Añadir una modalidad

1. **Reglas**: carpeta `shared/modes/<nombre>/` con un `engine.ts` que exporte lo mismo que el de `island`. Puedes apoyarte en `core/`.
2. **Catálogo**: añade la entrada en `shared/modes/catalog.ts` y el motor en `shared/modes/index.ts`.
3. **Interfaz**: carpeta `client/src/modes/<nombre>/` con un `index.tsx` que exporte un objeto «variante» (tipo `Variant` en `client/src/types.ts`).
4. **Registro**: añádela en `client/src/modes/index.ts`.
5. **Tests**: copia el estilo de `test/tides.test.ts` (partidas completas entre bots, la vista no filtra secretos).

### La variante

La pantalla de partida no sabe nada de ninguna modalidad: pregunta a su variante. Los métodos que muestran algo devuelven JSX. Campos que debe tener (los de `modes/island/index.tsx` sirven de ejemplo):

- Datos: `help`, `noSum`, `sounds`, `resources(view)`, `costOf(view, k)`, `rate(game, r)`.
- Reglas e ayuda: `bot(view)`, `showRules(view)`, `showCosts(view)`, `describe(game, a)`, `hint(game, a)`.
- Tablero: `syncBoard`, `reap`, `renderTargets`, `tipContent`, y opcionalmente `detach` y `effect`.
- Textos: `logLines`, `topic`, `situation`, y opcionalmente `badge`.
- Jugadores y recursos: `stats`, `playerFacts`, `tally`, `sources`, `uses`.
- Mano: `actions`, y opcionalmente `cards`.

## Comprobar que no se rompe nada

`npm run typecheck` revisa los tipos y `npm test` cubre reglas, bots y servidor. La interfaz y el 3D no tienen tests automáticos: prueba a mano una partida local de cada modalidad (con bots, para ir rápido) antes de abrir la PR.
