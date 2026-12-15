# Contribuir

¡Gracias por querer ayudar! Esta guía es corta a propósito.

## Primeros pasos

    npm install
    npm run dev     # http://localhost:5173, con recarga en caliente
    npm test        # reglas, bots y servidor (unos 20 s)
    npm run typecheck   # tipos de shared/, server/ y test/

Necesitas Node 22.18 o superior.

Antes de empezar lee [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md): explica dónde vive cada cosa.

## Dónde tocar según lo que quieras hacer

| Quiero... | Mira en... |
|---|---|
| Cambiar una regla o un coste | `shared/modes/<modalidad>/` (y su test) |
| Mejorar un bot | `shared/modes/<modalidad>/bot/` |
| Cambiar un texto de ayuda o de la crónica | `client/src/modes/<modalidad>/` (`help.js`, `log.js`) |
| Retocar un componente de la pantalla | `client/src/game/components/` y `client/src/styles/` |
| Añadir o cambiar una pieza o casilla 3D | `client/src/assets3d/` |
| Añadir una modalidad | sección «Añadir una modalidad» de la arquitectura |
| Tocar salas o conexión | `server/` |

## Reglas del juego

- `shared/` no puede importar nada de `client/` ni de `server/`, ni usar APIs del navegador.
- Toda jugada nueva se valida en el motor con `must(...)`. El cliente nunca es de fiar.
- Las vistas (`viewFor`) no pueden revelar manos ajenas ni nada oculto. Hay tests que lo vigilan.
- El azar sale siempre de `core/random.ts` con semilla, para que las partidas se puedan reproducir.

## Estilo

- `shared/`, `server/` y `test/` están en TypeScript estricto; `client/` sigue en JavaScript con módulos ES, sin framework. Los imports relativos llevan la extensión `.ts`, y no se usan `enum`, `namespace` ni propiedades de parámetro (Node solo borra los tipos, no los transforma). Archivos cortos: una responsabilidad por archivo.
- Cada archivo empieza con un comentario de una línea que dice para qué sirve.
- El texto visible y los comentarios, en español.
- Se respeta el estilo del entorno (comillas simples, punto y coma, sangría de 2 espacios; ver `.editorconfig`).

## Commits y pull requests

- Commits pequeños, uno por cambio lógico, con el formato `tipo(ámbito): descripción`.
  Tipos: `feat`, `fix`, `perf`, `build`, `ci`, `docs`, `refactor`, `style`, `test`, `chore`.
  Título en imperativo, hasta 50 caracteres y sin punto final. Ejemplo: `fix(server): cierra el proceso al recibir señal`.
- Una PR por tema. Explica qué cambia y cómo lo has probado.
- Antes de abrirla: `npm run typecheck`, `npm test` y `npm run build` tienen que pasar.
- Si tocas la interfaz o el 3D, prueba una partida local de cada modalidad y añade una captura.
