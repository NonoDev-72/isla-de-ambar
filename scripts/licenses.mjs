// Genera client/public/licencias.txt con las licencias de lo que se envía al navegador.
// Las licencias MIT y OFL piden acompañar copias del software con su aviso; el bundle
// minificado no los conserva, así que se publican aparte en /licencias.txt.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const BUNDLED = ['three', 'react', 'react-dom', 'scheduler', '@fontsource-variable/bricolage-grotesque', 'ws'];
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

mkdirSync(new URL('client/public/', root), { recursive: true });
writeFileSync(new URL('client/public/licencias.txt', root), out);
console.log(`licencias.txt: ${BUNDLED.length} componentes`);
