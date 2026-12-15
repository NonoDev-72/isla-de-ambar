# Isla de Ámbar

Juego de mesa 3D para navegador, de 2 a 4 personas. Diseño, reglas, nombres y arte propios.
Los nombres de terrenos y los colores son provisionales.

## Arrancar

    npm install     # solo la primera vez
    npm run play    # compila y sirve el juego en http://localhost:8787

Para jugar desde otros aparatos de la misma red wifi: `http://IP-DE-ESTE-ORDENADOR:8787`.

    npm run dev     # desarrollo, con recarga en caliente en http://localhost:5173
    npm test        # reglas, bots y servidor
    npm run typecheck   # comprueba los tipos de shared/, server/ y test/

Hace falta Node 22.18 o superior: ejecuta los archivos `.ts` directamente, sin compilar el servidor.

## Desplegar en Dokploy

1. Crea una **Application** y conéctala a este repositorio, rama `main`.
2. En **Build Type** elige `Dockerfile` (ruta `Dockerfile`, contexto `.`).
3. En **Domains** añade tu dominio con puerto del contenedor `8787` y HTTPS con Let's Encrypt. Los WebSockets (`/ws`) funcionan sin configuración extra.
4. En **Environment** añade los datos del aviso legal (mira «Aspectos legales» más abajo).
5. Pulsa **Deploy**.

No necesita volúmenes ni base de datos. Usa **una sola réplica**: las salas viven en la memoria del proceso, y cada despliegue las reinicia.

## Modos

- **En este dispositivo**: personas y bots (normal o fácil). Con varias personas se tapa la mano al cambiar de turno. La partida se guarda sola en el navegador.
- **Online**: salas con código y enlace, chat y tiempo por decisión. Si alguien se desconecta más de 20 s, un bot le cubre hasta que vuelva.

## Modalidades

- **Isla de Ámbar**: construye en una isla irregular con una laguna central, retoca los dados con ámbar y haz ofrendas. 12 puntos por defecto.
- **Mareas y Corsarios**: modo naval con reglas y construcciones propias, 15 puntos por defecto.

### Mareas y Corsarios en breve

Cada construcción ocupa una casilla entera y produce cuando el dado claro saca su número (1 a 6). El dado ámbar es el viento: 1-2 mueve a los corsarios, 3-4 baja la marea y 5-6 la sube. La marea decide si los barcos avanzan 2, 3 o 4 casillas.

| Construcción | Coste | Efecto |
|---|---|---|
| Refugio | 1 madera, 1 arcilla, 1 lana | 1 punto, recoge 1 |
| Hacienda | 1 arcilla, 2 grano | 2 puntos, recoge 2 |
| Lonja | 1 madera, 1 grano, 1 lana | 2 puntos, banco a 2:1, en la costa |
| Astillero | 2 madera, 1 mineral | 2 puntos, barcos +1 casilla, en la costa |
| Atalaya | 1 arcilla, 2 mineral | 2 puntos, protege alrededor y +1 al abordar |
| Balandra | 2 madera, 1 lana | Barco: explora, entrega y aborda |

Hacienda, lonja, astillero y atalaya sustituyen a un refugio. Entregar un encargo en un puerto da 2 puntos y vencer a un corsario, 1 punto y su botín.

## Ayuda en la partida

Panel de guía con lo que toca, signo `?` en cada acción, pista con una jugada propuesta y explicación de cada casilla, recurso y jugador al pulsarlos. La bombilla oculta los textos de la guía.

## Reglas de Isla de Ámbar en breve

Gana quien llegue a los puntos elegidos (8, 10, 12 o 15) en su turno.

| Elemento | Coste | Efecto |
|---|---|---|
| Camino | 1 madera, 1 lana | Conecta |
| Poblado | 1 madera, 2 arcilla, 1 grano | 1 punto, produce 1 |
| Villa | 1 lana, 1 grano, 2 mineral | 2 puntos, produce 2 |
| Faro | 2 arcilla, 1 mineral, 1 ámbar | 2 puntos, solo en costa; banco 3:1 y protege sus casillas |
| Expedición | 1 lana, 1 ámbar | Roba una carta (Vigía, Estación fértil, Atajo, Viento a favor o Marea de ámbar) |
| Ofrenda | 2, 3 y 4 de ámbar | 1 punto cada una |

- La isla es distinta en cada partida y rodea una laguna central.
- Tras tirar se puede pagar 1 de ámbar para cambiar la suma en 1.
- Con un 7 nadie descarta ni pierde nada: quien tiró mueve al Encapuchado, que bloquea una casilla, y cobra del banco 1 recurso de ese terreno. Se le puede sobornar con 1 de ámbar.
- La Gran Ruta (desde 6 caminos seguidos) da 2 puntos.

Las reglas completas están dentro del juego. Costes y cantidades se ajustan en `shared/modes/island/constants.ts`.

## Estructura

    shared/    reglas del juego; las usan navegador y servidor
      core/      piezas comunes: errores, recursos, azar, turnos, comercio, bots
      modes/     un motor por modalidad (island/, tides/) y el catálogo
      table.ts   la mesa: turnos, bots y vistas por jugador
    server/    salas por WebSocket (http, rooms, sockets, messages/)
    client/src/
      app/       pantallas de menú y arranque de partidas (React)
      game/      pantalla de juego: controlador y componentes React (barra, mano, crónica...)
      modes/     lo propio de cada modalidad en la interfaz
      scene/     escena Three.js (tablero, cámara, selección, dados)
      assets3d/  casillas, piezas y dados generados por código
      ui/ audio/ net/ styles/
    test/      reglas, bots y servidor

Cómo encaja todo está en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md). Si quieres colaborar, empieza por [CONTRIBUTING.md](CONTRIBUTING.md). Para avisar de un fallo de seguridad, mira [SECURITY.md](SECURITY.md).

Las salas online viven en memoria: si se reinicia el servidor, se pierden.

## Aspectos legales

El juego sirve tres páginas: `/aviso-legal` (LSSI), `/privacidad` (RGPD) y `/licencias.txt` (licencias propias y de terceros), enlazadas desde la pantalla de inicio. Los datos de quien publica se leen de variables de entorno para no dejarlos en el repositorio:

| Variable | Qué poner |
|---|---|
| `LEGAL_TITULAR` | Nombre y apellidos o razón social |
| `LEGAL_NIF` | NIF o CIF |
| `LEGAL_DOMICILIO` | Dirección postal |
| `LEGAL_EMAIL` | Correo de contacto y para ejercer derechos de privacidad |
| `LEGAL_HOSTING` | Opcional: proveedor de alojamiento y país del servidor |

Si falta alguna, la página lo marca como pendiente y el servidor avisa al arrancar. `licencias.txt` se genera en cada `npm run build` con `scripts/licenses.mjs`; si añades una dependencia que acabe en el navegador, añádela a su lista.

El juego no usa cookies ni analítica, y las fuentes se sirven desde el propio servidor. Lo que guarda en el navegador (`localStorage`/`sessionStorage`) es solo lo necesario para funcionar, así que no hace falta banner de cookies. Si algún día añades analítica, publicidad o recursos de otros dominios, habrá que revisar la privacidad y pedir consentimiento.

## Licencia

[MIT](LICENSE). Puedes usar, modificar y compartir el juego libremente.
