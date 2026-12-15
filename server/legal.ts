// Páginas legales: aviso legal (LSSI art. 10) y política de privacidad (RGPD art. 13).
// Los datos de quien publica el juego llegan por variables de entorno, así no quedan en el repositorio:
//   LEGAL_TITULAR    nombre y apellidos o razón social
//   LEGAL_NIF        NIF o CIF
//   LEGAL_DOMICILIO  dirección postal
//   LEGAL_EMAIL      correo de contacto (también para ejercer derechos de privacidad)
//   LEGAL_HOSTING    opcional: proveedor de alojamiento y país del servidor

export const LEGAL_KEYS = ['LEGAL_TITULAR', 'LEGAL_NIF', 'LEGAL_DOMICILIO', 'LEGAL_EMAIL'] as const;
export type LegalEnv = Partial<Record<(typeof LEGAL_KEYS)[number] | 'LEGAL_HOSTING', string>>;

const PENDING = '<mark>[pendiente de completar]</mark>';
const esc = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const val = (env: LegalEnv, k: keyof LegalEnv) => env[k]?.trim() ? esc(env[k]!.trim()) : PENDING;

/** Variables que faltan; el servidor avisa al arrancar si hay alguna. */
export const missingLegal = (env: LegalEnv) => LEGAL_KEYS.filter(k => !env[k]?.trim());

function page(title: string, body: string) {
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Isla de Ámbar</title><meta name="robots" content="noindex">
<style>body{font:16px/1.6 system-ui,sans-serif;background:#0e2732;color:#e9eef0;margin:0}main{max-width:46rem;margin:0 auto;padding:32px 20px 64px}
h1{color:#ffab2e}h2{margin-top:2em;font-size:1.15em}a{color:#ffc36b}table{border-collapse:collapse;width:100%}td,th{border:1px solid #2c4a56;padding:6px 8px;text-align:left;vertical-align:top}
mark{background:#ffab2e;color:#0e2732;padding:0 4px}nav{margin-bottom:24px}</style></head>
<body><main><nav><a href="/">← Volver al juego</a> · <a href="/aviso-legal">Aviso legal</a> · <a href="/privacidad">Privacidad</a> · <a href="/licencias.txt">Licencias</a></nav>
<h1>${title}</h1>${body}</main></body></html>`;
}

export function legalNotice(env: LegalEnv) {
  return page('Aviso legal', `
<h2>Titular del sitio</h2>
<p>En cumplimiento del artículo 10 de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico (LSSI):</p>
<table>
<tr><th>Titular</th><td>${val(env, 'LEGAL_TITULAR')}</td></tr>
<tr><th>NIF</th><td>${val(env, 'LEGAL_NIF')}</td></tr>
<tr><th>Domicilio</th><td>${val(env, 'LEGAL_DOMICILIO')}</td></tr>
<tr><th>Correo de contacto</th><td>${val(env, 'LEGAL_EMAIL')}</td></tr>
</table>

<h2>Objeto</h2>
<p>Isla de Ámbar es un juego de mesa digital gratuito que se juega en el navegador, en un mismo dispositivo o en salas online. No requiere registro y no tiene compras.</p>

<h2>Propiedad intelectual</h2>
<p>El nombre, las reglas, los textos, los modelos 3D, los sonidos y el resto del contenido del juego son originales. El código fuente se publica bajo licencia MIT. El juego usa componentes de terceros con licencias libres, que se detallan en <a href="/licencias.txt">licencias.txt</a>.</p>

<h2>Uso del chat y de los nombres</h2>
<p>Los nombres y mensajes que se escriben en una sala los ve el resto de personas de esa sala. Cada persona es responsable de lo que escribe: no se permiten contenidos ilegales, ofensivos o que vulneren derechos de terceros. Para avisar de un contenido inadecuado, escribe al correo de contacto.</p>

<h2>Responsabilidad</h2>
<p>El juego se ofrece tal cual, sin garantía de disponibilidad. Las salas viven en la memoria del servidor y pueden perderse si este se reinicia.</p>

<h2>Legislación aplicable</h2>
<p>Este sitio se rige por la legislación española.</p>`);
}

export function privacyPolicy(env: LegalEnv) {
  const hosting = env.LEGAL_HOSTING?.trim() ? esc(env.LEGAL_HOSTING.trim()) : 'el proveedor de alojamiento del servidor';
  return page('Política de privacidad', `
<h2>Responsable</h2>
<p>${val(env, 'LEGAL_TITULAR')} (NIF ${val(env, 'LEGAL_NIF')}), ${val(env, 'LEGAL_DOMICILIO')}. Contacto: ${val(env, 'LEGAL_EMAIL')}.</p>

<h2>Qué datos se tratan y para qué</h2>
<table>
<tr><th>Dato</th><th>Para qué</th><th>Cuánto tiempo</th></tr>
<tr><td>Nombre que eliges para jugar online</td><td>Mostrarlo al resto de la sala</td><td>Mientras exista la sala, solo en memoria</td></tr>
<tr><td>Mensajes del chat</td><td>Entregarlos al resto de la sala. No se guardan en el servidor</td><td>Solo durante el envío</td></tr>
<tr><td>Dirección IP y datos técnicos de la conexión</td><td>Establecer la conexión y proteger el servicio frente a abusos</td><td>Mientras dura la conexión; los registros técnicos del alojamiento, si los hay, según su política</td></tr>
<tr><td>Código de sala y clave de asiento</td><td>Volver a tu sitio si se corta la conexión</td><td>Mientras exista la sala</td></tr>
</table>
<p>Las partidas en un solo dispositivo no envían ningún dato al servidor.</p>
<p>Base jurídica: prestarte el servicio que pides al entrar en una sala (art. 6.1.b RGPD) y el interés legítimo en mantenerlo seguro (art. 6.1.f RGPD).</p>

<h2>Destinatarios</h2>
<p>No se ceden datos a terceros. El servidor está alojado por ${hosting}, que actúa como encargado del tratamiento. No hay publicidad, analítica ni redes sociales, y las fuentes tipográficas se sirven desde este mismo servidor.</p>

<h2>Almacenamiento en tu navegador</h2>
<p>El juego no usa cookies. Guarda en el almacenamiento local de tu navegador (localStorage y sessionStorage) solo lo necesario para funcionar como pides: tu nombre de jugador, la modalidad elegida, la partida local en curso, el sonido, la guía y tu asiento en la sala online. Estos datos no salen de tu dispositivo salvo el nombre y el asiento al jugar online, y puedes borrarlos desde los ajustes del navegador. Al ser estrictamente necesarios para el servicio solicitado, no requieren consentimiento (art. 22.2 LSSI).</p>

<h2>Menores</h2>
<p>Las personas menores de 14 años necesitan el permiso de sus padres o tutores para jugar online (art. 7 de la Ley Orgánica 3/2018).</p>

<h2>Tus derechos</h2>
<p>Puedes ejercer tus derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a ${val(env, 'LEGAL_EMAIL')}. Si crees que no se han respetado, puedes reclamar ante la Agencia Española de Protección de Datos (<a href="https://www.aepd.es">www.aepd.es</a>).</p>`);
}
