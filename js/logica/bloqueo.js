// El bloqueo durante el foco: qué sigue abierto, cuándo una salida es un despiste y cómo se avisa a la app que cierra las demás.
import { clave, suma } from '../nucleo/util.js';
import { siguiente } from './foco.js';

/** Lo que puede seguir abierto: [nombre, nombre corto, icono, enlace, paquete de Android]. Con el paquete, el enlace abre la app y no su web. */
export const APPS = {
  musica: ['YouTube Music', 'Música', 'nota', 'https://music.youtube.com/', 'com.google.android.apps.youtube.music'],
  claude: ['Claude', 'Claude', 'chat', 'https://claude.ai/new', 'com.anthropic.claude'],
  telefono: ['Teléfono', 'Teléfono', 'telefono', 'tel:', ''],
  spotify: ['Spotify', 'Spotify', 'nota', 'https://open.spotify.com/', 'com.spotify.music'],
  drive: ['Google Drive', 'Drive', 'capas', 'https://drive.google.com/', 'com.google.android.apps.docs'],
  notion: ['Notion', 'Notion', 'libro', 'https://www.notion.so/', 'notion.id'],
  correo: ['Gmail', 'Correo', 'correo', 'https://mail.google.com/', 'com.google.android.gm'],
  traductor: ['Traductor', 'Traductor', 'libro', 'https://translate.google.com/', 'com.google.android.apps.translate'],
  mapas: ['Google Maps', 'Mapas', 'sitio', 'https://maps.google.com/', 'com.google.android.apps.maps'],
};
/** Enlace que en Android abre la app y, si no está instalada, su web. */
export function enlaceApp(url, paquete, android) {
  if (!android || !paquete || !/^https:\/\//.test(url)) return url; const u = new URL(url);
  return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;package=${paquete};S.browser_fallback_url=${encodeURIComponent(url)};end`;
}
/** Las apps abiertas, listas para pintar. Si el frente tiene su chat, el botón de Claude lleva a ese chat. Las tuyas son {n: nombre, u: enlace}. */
export function abiertas(apps, { chat = '', android = false } = {}) {
  return (apps || []).map((a) => {
    const x = APPS[a]; if (!x && !(a && a.u)) return null; const url = a === 'claude' && chat ? chat : x ? x[3] : a.u, app = !!(x && x[4] && android);
    return { k: x ? a : a.u, nombre: x ? x[0] : a.n, corto: x ? x[1] : a.n, icono: x ? x[2] : 'enlace', href: enlaceApp(url, x ? x[4] : '', android), pestana: !app && url !== 'tel:' };
  }).filter(Boolean);
}

/** Salidas de emergencia al mes, para cuando no puedes ir a por la llave. */
export const SALIDAS = 3;
export const salidasQueQuedan = (l, hoy = clave()) => Math.max(0, SALIDAS - (l || []).filter((t) => clave(t).slice(0, 7) === hoy.slice(0, 7)).length);

// ---------- salir y volver ----------
/** Segundos: mirar un aviso o bajar la barra de arriba no es irse. */
export const CORTA = 10;
export const limpio = (id) => ({ id, fugas: [], fuera: null, duda: null });
/** Al dejar de verse Route. `app`: por dónde has salido, si ha sido con uno de los botones permitidos. */
export const alIrse = (b, app, ahora) => (b.fuera ? b : { ...b, fuera: { ini: ahora, app: app || null } });
/** Al volver: si ha sido un rato y no por una app permitida, queda por aclarar. Route no puede saber dónde estabas, así que pregunta. */
export function alVolver(b, ahora) {
  if (!b.fuera) return b; const { ini, app } = b.fuera, seg = Math.round((ahora - ini) / 1000), r = { ...b, fuera: null };
  return app || seg < CORTA ? r : { ...r, duda: { ini: b.duda ? b.duda.ini : ini, seg: seg + (b.duda ? b.duda.seg : 0) } };
}
export const aclarar = (b, despiste) => (b.duda ? { ...b, duda: null, fugas: despiste ? [...b.fugas, b.duda.seg] : b.fugas } : b);
/** Lo que se apunta con el foco al terminar. */
export const cuenta = (b) => ({ despistes: b.fugas.length, fuera: Math.round(suma(b.fugas, (s) => s) / 60) });

// ---------- la app que cierra las demás ----------
/** Los ratos cerrados que vienen, [[inicio, fin], …]. El móvil los recibe de una vez y cierra y abre a su hora sin otro toque. */
export function bloques(t, cfg) {
  if (t.estado !== 'corriendo') return []; const cierra = (fase) => fase === 'foco' || (fase === 'corto' && !!cfg.sinMovil), dura = { foco: cfg.trabajo, corto: cfg.corto, largo: cfg.largo };
  const l = [], fin = t.fin || t.tramo + 3 * 3600000; if (cierra(t.fase) && !t.abierto) l.push([t.tramo, fin]); if (t.libre) return l;
  for (let a = fin, x = t; l.length < 12 && a - t.tramo < 4 * 3600000; ) {
    x = siguiente(x, cfg); if (x.fase === 'foco' && !cfg.auto) break; // el descanso empieza solo; el foco siguiente, solo si los encadenas
    const b = a + dura[x.fase] * 60000; if (cierra(x.fase)) l.push([a, b]); a = b;
  }
  return l;
}
export const PAQUETE = 'app.route.bloqueo';
/** Los paquetes de Android de las apps que dejas abiertas en Route: así la lista es una sola. */
export const paquetes = (apps) => (apps || []).map((a) => (APPS[a] || [])[4]).filter(Boolean);
/** El aviso para esa app. Sin bloques, le dice que abra. Si no está instalada, Chrome abre `vuelta`. */
export const enlaceNativo = (l, vuelta, deja = []) => `intent://${l.length ? 'foco?b=' + l.map(([a, b]) => Math.round(a) + '-' + Math.round(b)).join('_') + (deja.length ? '&a=' + deja.join(',') : '') : 'fin'}#Intent;scheme=routebloqueo;package=${PAQUETE};S.browser_fallback_url=${encodeURIComponent(vuelta)};end`;
