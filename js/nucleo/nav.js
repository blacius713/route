// Navegación con el historial del navegador, para que el gesto «atrás» de Android haga lo que se espera:
// primero cierra la hoja abierta, luego vuelve a la pantalla de antes y, solo en la planta, sale de la app.
let alCambiar = () => {}; // repinta: 'inicio' | 'adelante' | 'atras' | 'ya' (Android ya ha enseñado su animación de volver)
let hoja = null;          // función que quita de la pantalla la hoja abierta
let alEnlace = null;      // qué hacer cuando llega un enlace de fuera con la app ya abierta (un atajo del icono)
let ultimo = null;        // la última entrada nuestra del historial
let esperando = null, enMarcha = null; // retroceso pedido por nosotros, aún sin terminar

const est = () => history.state || { i: 0, ruta: 'inicio', p: {}, pila: ['inicio'] };
export const ahora = () => { const s = est(); return { ruta: s.ruta || 'inicio', p: s.p || {}, y: s.y || 0, i: s.i || 0, pila: s.pila || ['inicio'] }; };
const anota = (s) => { ultimo = s; return s; };
const url = (ruta, p) => location.pathname + location.search + '#/' + (ruta === 'inicio' ? '' : ruta + (p && p.id ? '/' + encodeURIComponent(p.id) : ''));
export function deUrl(hash = location.hash) {
  const m = String(hash).match(/^#\/([a-z-]+)(?:\/([^/?#]+))?$/);
  return m ? { ruta: m[1], p: m[2] ? { id: decodeURIComponent(m[2]) } : {} } : null;
}
const guardarScroll = () => history.replaceState({ ...est(), y: Math.round(scrollY) }, '');

/** Retrocede n entradas sin repintar y espera a que el navegador lo haga. */
function retroceder(n) {
  enMarcha = new Promise((listo) => {
    const fin = () => { clearTimeout(t); esperando = null; enMarcha = null; listo(); };
    const t = setTimeout(fin, 700); esperando = fin; history.go(-n);
  });
  return enMarcha;
}

export function iniciar(pintar, inicial, enlace = null) {
  alCambiar = pintar; alEnlace = enlace; history.scrollRestoration = 'manual';
  const s = history.state;
  if (s && s.ruta) history.replaceState({ ...s, hoja: undefined }, ''); // recarga: seguimos donde estábamos
  else {
    const u = deUrl() || inicial;
    history.replaceState({ i: 0, ruta: 'inicio', p: {}, pila: ['inicio'] }, '', url('inicio'));
    if (u && u.ruta && u.ruta !== 'inicio') history.pushState({ i: 1, ruta: u.ruta, p: u.p || {}, y: u.y || 0, pila: ['inicio', u.ruta] }, '', url(u.ruta, u.p));
  }
  anota(est());
  addEventListener('popstate', (e) => {
    const ya = !!e.hasUAVisualTransition;
    if (!history.state && ultimo) { // no es un paso nuestro: alguien ha abierto un enlace sobre la app
      const u = deUrl(), b = ultimo; history.replaceState(anota({ i: (b.i || 0) + 1, ruta: b.ruta, p: b.p, pila: (b.pila || ['inicio']).concat(b.ruta) }), '', url(b.ruta, b.p)); if (hoja) { const h = hoja; hoja = null; h(); } if (u && alEnlace) alEnlace(u); return;
    }
    anota(est());
    if (esperando) { esperando(); return; }
    if (hoja) { const h = hoja; hoja = null; h(ya); return; }
    alCambiar(ya ? 'ya' : 'atras');
  });
  alCambiar('inicio');
}

/**
 * Va a una pantalla.
 * `reemplazar`: ocupa el sitio de la actual. `hasta`: antes vuelve hasta esa pantalla, para que «atrás» no pase por las de en medio.
 */
export async function ir(ruta, p = {}, { reemplazar = false, hasta = null } = {}) {
  if (enMarcha) await enMarcha;
  const habia = hoja; if (habia) { hoja = null; habia(); } else guardarScroll();
  let s = est(); const k = hasta ? (s.pila || []).lastIndexOf(hasta) : -1;
  const n = (hasta && k >= 0 ? s.i - k : 0) + (habia && (hasta || reemplazar) ? 1 : 0); // la hoja abierta es una entrada más
  if (n > 0) { await retroceder(n); s = est(); }
  if (hasta && ruta === hasta && k >= 0) { alCambiar('atras'); return; }
  const pila = s.pila || ['inicio'];
  if (reemplazar && !hasta) history.replaceState({ i: s.i, ruta, p, pila: pila.slice(0, -1).concat(ruta) }, '', url(ruta, p));
  else { const nueva = { i: (s.i || 0) + 1, ruta, p, pila: pila.concat(ruta) }; if (habia && !n) history.replaceState(nueva, '', url(ruta, p)); else history.pushState(nueva, '', url(ruta, p)); }
  anota(est()); alCambiar('adelante');
}

/** Flecha de la cabecera. */
export function volver(padre = 'inicio') { if (ahora().i > 0) history.back(); else ir(padre, {}, { reemplazar: true }); }
/** Como volver, pero esperando a haber llegado: para borrar algo justo después de salir de su pantalla. */
export async function atras(padre = 'inicio') { if (enMarcha) await enMarcha; if (ahora().i > 0) { await retroceder(1); alCambiar('atras'); } else await ir(padre, {}, { reemplazar: true }); }
/** La promesa del cambio de pantalla a medias, si lo hay: mientras dura no se pinta. */
export const moviendose = () => enMarcha;

/** Apunta una entrada en el historial para la hoja que se abre; `cerrar` la quita de la pantalla. */
export function conHoja(cerrar) {
  if (hoja) { hoja = cerrar; return; } // ya había una: cambia el contenido y el historial se queda igual
  hoja = cerrar; const meter = () => { guardarScroll(); history.pushState({ ...est(), hoja: true }, ''); };
  if (enMarcha) enMarcha.then(meter); else meter();
}
export const hayHoja = () => !!hoja;
/** Cierra la hoja desde un botón. */
export function sinHoja() { if (!hoja) return Promise.resolve(); const h = hoja; hoja = null; h(); return retroceder(1); }
