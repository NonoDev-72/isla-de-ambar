// Arranca a la vez el servidor de partidas (8787) y Vite con recarga en caliente (5173).
import { createServer as createVite } from 'vite';
import { createServer } from '../server/index.ts';
import './licenses.mjs';

createServer().server.listen(8787, () => console.log('Servidor de partidas en el puerto 8787'));
const vite = await createVite();
await vite.listen();
vite.printUrls();
