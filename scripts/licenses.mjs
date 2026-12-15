// Genera client/public/licencias.txt y licencias.html con las licencias de lo que se envía al navegador.
// Las licencias MIT y OFL piden acompañar copias del software con su aviso; el bundle
// minificado no los conserva, así que se publican aparte: /licencias (página) y /licencias.txt (texto plano).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const BUNDLED = ['three', 'react', 'react-dom', 'scheduler', '@fontsource-variable/bricolage-grotesque', 'ws'];
const ROLE = { three: 'Motor 3D', react: 'Interfaz', 'react-dom': 'Interfaz', scheduler: 'Interfaz', '@fontsource-variable/bricolage-grotesque': 'Tipografía', ws: 'Servidor (WebSocket)' };
const root = new URL('../', import.meta.url);

const parts = BUNDLED.map(name => {
  const dir = new URL(`node_modules/${name}/`, root);
  const pkg = JSON.parse(readFileSync(new URL('package.json', dir), 'utf8'));
  const text = readFileSync(new URL('LICENSE', dir), 'utf8').trim();
  return `${'='.repeat(72)}\n${name} ${pkg.version} (${pkg.license})\n${'='.repeat(72)}\n\n${text}\n`;
});

const own = readFileSync(new URL('LICENSE', root), 'utf8').trim();
const out = `Isla de Ámbar: licencias
${'='.repeat(72)}

El juego (código, reglas, textos, modelos 3D generados por código y sonidos
sintetizados) se distribuye bajo esta licencia:

${own}

Componentes de terceros incluidos en la web o en el servidor:

${parts.join('\n')}`;

const esc = (t) => t.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const copyright = (t) => t.split('\n').filter(l => /^\s*(copyright\s*(\(c\)|©|\d)|©)/i.test(l)).map(l => l.trim()).slice(0, 3);
const card = (name, version, license, text, role) => `
<article class="card">
  <header><div><h3>${esc(name)}</h3>${role ? `<p class="role">${esc(role)}</p>` : ''}</div><div class="tags"><span class="tag">${esc(license)}</span>${version ? `<span class="ver">v${esc(version)}</span>` : ''}</div></header>
  ${copyright(text).map(l => `<p class="cr">${esc(l)}</p>`).join('')}
  <details><summary>Ver el texto completo de la licencia</summary><pre>${esc(text)}</pre></details>
</article>`;
const cards = BUNDLED.map(name => {
  const dir = new URL(`node_modules/${name}/`, root);
  const pkg = JSON.parse(readFileSync(new URL('package.json', dir), 'utf8'));
  return card(name, pkg.version, pkg.license, readFileSync(new URL('LICENSE', dir), 'utf8').trim(), ROLE[name]);
}).join('');
const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Licencias · Isla de Ámbar</title><meta name="robots" content="noindex">
<style>
:root{--ink:#0e2732;--ink2:#15384a;--line:#2c4a56;--amber:#ffab2e;--soft:#9fb5bd;--text:#e9eef0}
*{box-sizing:border-box}
body{margin:0;font:16px/1.6 system-ui,-apple-system,'Segoe UI',sans-serif;color:var(--text);background:radial-gradient(1100px 520px at 85% -8%,#1d5a6b55,transparent 70%),radial-gradient(800px 480px at -10% 30%,#ffab2e14,transparent 70%),var(--ink)}
main{max-width:52rem;margin:0 auto;padding:28px 20px 72px}
nav{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:14px;margin-bottom:40px}
a{color:#ffc36b;text-underline-offset:3px}nav a{color:var(--soft)}nav a:hover,nav a[aria-current]{color:var(--text)}
.hero h1{font-size:clamp(2.4rem,8vw,3.6rem);line-height:1;margin:0 0 14px;letter-spacing:-.03em}.hero h1 span{color:var(--amber)}
.hero p{color:var(--soft);max-width:38rem;margin:0}
h2{font-size:.8rem;letter-spacing:.14em;text-transform:uppercase;color:var(--amber);margin:44px 0 14px}
.card{background:linear-gradient(180deg,#ffffff0a,#ffffff04);border:1px solid var(--line);border-radius:14px;padding:18px 20px;margin-bottom:12px;transition:border-color .2s,transform .2s}
.card:hover{border-color:#ffab2e88;transform:translateY(-1px)}
.card.own{border-color:#ffab2e88;background:linear-gradient(180deg,#ffab2e14,#ffab2e05)}
.card header{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap}
.card h3{margin:0;font-size:1.15rem}.role{margin:2px 0 0;color:var(--soft);font-size:.85rem}
.tags{display:flex;align-items:center;gap:8px}.tag{background:var(--amber);color:#2a1a00;font-weight:700;font-size:.75rem;padding:2px 10px;border-radius:99px}.ver{color:var(--soft);font-size:.8rem;font-variant-numeric:tabular-nums}
.cr{margin:10px 0 0;color:var(--soft);font-size:.9rem}
details{margin-top:14px}summary{cursor:pointer;color:#ffc36b;font-size:.9rem;list-style:none}summary::-webkit-details-marker{display:none}summary::before{content:'▸ ';display:inline-block;transition:transform .2s}details[open] summary::before{transform:rotate(90deg)}
summary:focus-visible,a:focus-visible{outline:2px solid var(--amber);outline-offset:3px;border-radius:4px}
pre{margin:12px 0 0;padding:14px;background:#08171e;border:1px solid var(--line);border-radius:10px;font:12.5px/1.55 ui-monospace,Menlo,Consolas,monospace;color:#c9d6db;white-space:pre-wrap;overflow-wrap:anywhere;max-height:22rem;overflow:auto}
footer{margin-top:48px;color:var(--soft);font-size:.85rem}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
</style></head>
<body><main>
<nav><a href="/">← Volver al juego</a><a href="/aviso-legal">Aviso legal</a><a href="/privacidad">Privacidad</a><a href="/licencias" aria-current="page">Licencias</a></nav>
<section class="hero"><h1>Licencias de <span>Isla de Ámbar</span></h1>
<p>El juego es software libre. Aquí tienes la licencia del proyecto y las de los componentes de terceros que lo hacen posible.</p></section>
<h2>El juego</h2>
<p style="color:var(--soft);margin:0 0 14px;font-size:.95rem">Código, reglas, textos, modelos 3D generados por código y sonidos sintetizados.</p>
${card('Isla de Ámbar', '', 'MIT', own, '').replace('class="card"', 'class="card own"')}
<h2>Componentes de terceros</h2>${cards}
<footer>También disponible en <a href="/licencias.txt">texto plano</a> · <a href="https://github.com/NonoDev-72/isla-de-ambar">Código fuente</a></footer>
</main></body></html>`;

mkdirSync(new URL('client/public/', root), { recursive: true });
writeFileSync(new URL('client/public/licencias.txt', root), out);
writeFileSync(new URL('client/public/licencias.html', root), html);
console.log(`licencias: ${BUNDLED.length} componentes`);
