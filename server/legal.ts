// Páginas legales: aviso legal y política de privacidad.
// Isla de Ámbar es un proyecto personal sin fines comerciales: no muestra datos de quien lo publica.
// Opcional: CONTACT_EMAIL, un correo de contacto (puede ser genérico). Sin él, se enlaza a las incidencias del repositorio.

export type LegalEnv = Partial<Record<'CONTACT_EMAIL', string>>;

const ISSUES = 'https://github.com/NonoDev-72/isla-de-ambar/issues';
const esc = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
function contact(env: LegalEnv) {
  const mail = env.CONTACT_EMAIL?.trim();
  return mail ? `<a href="mailto:${esc(mail)}">${esc(mail)}</a>` : `<a href="${ISSUES}">las incidencias del repositorio en GitHub</a>`;
}

function page(title: string, body: string) {
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Isla de Ámbar</title><meta name="robots" content="noindex">
<style>body{font:16px/1.6 system-ui,sans-serif;background:#0e2732;color:#e9eef0;margin:0}main{max-width:46rem;margin:0 auto;padding:32px 20px 64px}
h1{color:#ffab2e}h2{margin-top:2em;font-size:1.15em}a{color:#ffc36b}table{border-collapse:collapse;width:100%}td,th{border:1px solid #2c4a56;padding:6px 8px;text-align:left;vertical-align:top}
nav{margin-bottom:24px}</style></head>
<body><main><nav><a href="/">← Volver al juego</a> · <a href="/aviso-legal">Aviso legal</a> · <a href="/privacidad">Privacidad</a> · <a href="/licencias">Licencias</a></nav>
<h1>${title}</h1>${body}</main></body></html>`;
}

export function legalNotice(env: LegalEnv) {
  return page('Aviso legal', `
<h2>Qué es</h2>
<p>Isla de Ámbar es un proyecto personal hecho por afición, sin ánimo de lucro ni actividad comercial: es gratuito, no tiene anuncios, compras ni registro, y no está vinculado a ninguna empresa. Contacto: ${contact(env)}.</p>

<h2>Propiedad intelectual</h2>
<p>El nombre, las reglas, los textos, los modelos 3D, los sonidos y el resto del contenido del juego son originales. El código fuente se publica bajo licencia MIT. El juego usa componentes de terceros con licencias libres, que se detallan en la <a href="/licencias">página de licencias</a>.</p>

<h2>Uso del chat y de los nombres</h2>
<p>Los nombres y mensajes que se escriben en una sala los ve el resto de personas de esa sala. Cada persona es responsable de lo que escribe: no se permiten contenidos ilegales, ofensivos o que vulneren derechos de terceros. Para avisar de un contenido inadecuado, usa el contacto de arriba.</p>

<h2>Responsabilidad</h2>
<p>El juego se ofrece tal cual, sin garantía de disponibilidad. Las salas viven en la memoria del servidor y pueden perderse si este se reinicia.</p>`);
}

export function privacyPolicy(env: LegalEnv) {
  return page('Política de privacidad', `
<p>Isla de Ámbar no pide registro, no usa cookies, ni analítica, ni publicidad, y no guarda datos personales en el servidor.</p>

<h2>Qué pasa al jugar online</h2>
<table>
<tr><th>Dato</th><th>Para qué</th><th>Cuánto tiempo</th></tr>
<tr><td>Nombre que eliges para jugar (puede ser un apodo)</td><td>Mostrarlo al resto de la sala</td><td>Mientras exista la sala, solo en memoria</td></tr>
<tr><td>Mensajes del chat</td><td>Entregarlos al resto de la sala</td><td>No se guardan</td></tr>
<tr><td>Dirección IP de la conexión</td><td>Es necesaria técnicamente para conectarse; el juego no la registra</td><td>Mientras dura la conexión</td></tr>
</table>
<p>Las partidas en un solo dispositivo no envían ningún dato al servidor. No se ceden datos a nadie, y las fuentes tipográficas se sirven desde este mismo servidor.</p>

<h2>Almacenamiento en tu navegador</h2>
<p>El juego guarda en el almacenamiento local de tu navegador solo lo necesario para funcionar: tu nombre de jugador, la modalidad elegida, la partida local en curso, el sonido, la guía y tu asiento en la sala online. Puedes borrarlo desde los ajustes del navegador. Al ser estrictamente necesario para el servicio, no requiere consentimiento.</p>

<h2>Menores</h2>
<p>Las personas menores de 14 años necesitan el permiso de sus padres o tutores para jugar online.</p>

<h2>Dudas</h2>
<p>Para cualquier duda o para pedir que se borre algo, usa ${contact(env)}.</p>`);
}
