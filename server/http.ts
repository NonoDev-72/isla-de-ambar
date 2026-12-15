// Sirve la web compilada (dist/), las páginas legales y la comprobación de salud para el despliegue.
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { legalNotice, privacyPolicy } from './legal.ts';
import type { LegalEnv } from './legal.ts';

const MIME: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8' };
const decodeSafe = (s: string): string | null => { try { return decodeURIComponent(s); } catch { return null; } };

export function createHttpHandler(dist: string, env: LegalEnv = process.env) {
  const legal: Record<string, () => string> = { '/aviso-legal': () => legalNotice(env), '/privacidad': () => privacyPolicy(env) };
  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    let path = decodeSafe(new URL(req.url ?? '/', 'http://x').pathname);
    if (path === '/licencias') path = '/licencias.html';
    if (path === '/salud') { res.end('ok'); return; }
    if (!['GET', 'HEAD'].includes(req.method ?? '') || path === null) { res.writeHead(400).end(); return; }
    if (Object.hasOwn(legal, path)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
      res.end(legal[path]()); return;
    }
    const file = normalize(join(dist, path === '/' ? 'index.html' : path));
    if (!file.startsWith(dist + sep)) { res.writeHead(403).end(); return; }
    try {
      const body = await readFile(file);
      res.writeHead(200, {
        'Content-Type': MIME[extname(file)] ?? 'application/octet-stream',
        'Cache-Control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(body);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end(path === '/' ? 'Falta compilar la web: ejecuta npm run build' : 'No encontrado');
    }
  };
}
