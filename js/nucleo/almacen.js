// Los datos de la app: una copia en el móvil, una cola de cambios sin subir y la hoja como sitio común.
// Reglas:
//  1. Un cambio se guarda en la cola del móvil ANTES de hacer nada más con él. Si eso falla, se avisa.
//  2. Lo pendiente de subir manda sobre lo que diga la hoja; lo que no está pendiente, lo decide la hoja.
//  3. Si los dos han cambiado lo mismo, se fusiona (fusion.js) comparando con la última versión común.
import { clonar, igual, firma } from './util.js';
import { fusionar, fusionable } from './fusion.js';

const LEER_ANTES = 180000; // con el servidor de siempre, si hace más que no se lee la hoja, se lee antes de subir
const MARGEN = 20000; // una lectura pedida justo tras guardar puede venir de antes: no la dejamos pisar lo confirmado

export function crearAlmacen({ api, disco, hayClave = () => true, ahora = () => Date.now(), avisar = () => {}, lote = 8,
  cambios = true, alSaberServidor = () => {}, esperar = (f, ms) => setTimeout(f, ms), cancelar = (t) => clearTimeout(t) }) {
  let docs = new Map();            // ruta -> {data, at}: lo último que sabemos que hay en la hoja
  let cola = [];                   // [{id, op, path, data, at}]: cambios hechos aquí y sin subir
  const confirmados = new Map();   // ruta -> {en, op}: lo que la hoja acaba de aceptar
  const oyentes = new Set();
  let version = 0, subiendo = false, leyendo = null, fallos = 0, reloj = null, trozo = lote, turno = Promise.resolve();
  const estado = { red: 'inicio', leido: 0, error: '', pendientes: 0, disco: true, hoja: '' };

  const poneEstado = (parche) => {
    const antes = JSON.stringify(estado); Object.assign(estado, parche, { pendientes: cola.length });
    if (JSON.stringify(estado) !== antes) avisar(estado);
  };
  const emitir = (rutas) => { version++; oyentes.forEach((f) => { try { f(rutas); } catch (e) { console.error(e); } }); };
  const enCola = (ruta) => { for (let i = cola.length - 1; i >= 0; i--) if (cola[i].path === ruta) return cola[i]; return null; };
  /** Subir y leer van de uno en uno: así una lectura nunca se cruza con una subida a medias. */
  const enFila = (f) => { const p = turno.then(f, f); turno = p.catch(() => {}); return p; };

  function leer(ruta) { const o = enCola(ruta); if (o) return o.op === 'del' ? undefined : o.data; const d = docs.get(ruta); return d ? d.data : undefined; }
  /** Todo lo que cuelga de un prefijo («sessions/»): [[id, datos]…] */
  function lista(prefijo) {
    const out = new Map();
    for (const [p, d] of docs) if (p.startsWith(prefijo)) out.set(p, d.data);
    for (const o of cola) if (o.path.startsWith(prefijo)) { if (o.op === 'del') out.delete(o.path); else out.set(o.path, o.data); }
    return [...out].map(([p, d]) => [p.slice(prefijo.length), d]);
  }

  function guardarCola() { const bien = disco.guardarCola(cola); if (bien !== estado.disco) poneEstado({ disco: bien }); return bien; }

  function encolar(op, ruta, data, espera) {
    // si justo ese documento se está subiendo ahora, esta entrada nueva se queda detrás y se sube después
    cola = cola.filter((o) => o.path !== ruta || o.volando);
    cola.push({ id: Math.random().toString(36).slice(2), op, path: ruta, data: clonar(data), at: ahora() });
    const bien = guardarCola(); poneEstado({}); emitir([ruta]); pronto(espera); return bien;
  }
  const poner = (ruta, data, { espera = 1200 } = {}) => encolar('set', ruta, data, espera);
  const borrar = (ruta, { espera = 1200 } = {}) => encolar('del', ruta, undefined, espera);
  function pronto(ms) { cancelar(reloj); reloj = esperar(() => { subir(); }, ms); }

  /** Sube lo pendiente. Con alSalir no espera turno: Android puede congelar la app en cualquier momento. */
  function subir({ alSalir = false } = {}) { return alSalir ? subirYa(true) : enFila(() => subirYa(false)); }
  /** Sobre qué versión está hecho el cambio. Si en la hoja ya hay otra, el servidor nuevo contesta «stale» y aquí se mezclan las dos. */
  const sobre = (o) => (o.op === 'set' && fusionable(o.path) && !o.path.startsWith('sessions/') && !(o.choques > 1) ? { base: (docs.get(o.path) || {}).at || 0 } : {});
  const espera = () => Math.min(60000, 2000 * 2 ** Math.min(fallos, 5));
  async function subirYa(alSalir) {
    if (!cola.length || !hayClave() || subiendo) return false;
    if (!alSalir && (fallos || (!cambios && ahora() - estado.leido > LEER_ANTES))) { // al volver de un rato sin red, primero se mira qué ha pasado allí
      const bien = await leerHoja(); if (subiendo) return false; if (!bien) { fallos++; pronto(espera()); return false; } if (!cola.length) return true;
    }
    subiendo = true; const envio = cola.slice(0, trozo); envio.forEach((o) => { o.volando = true; });
    let bien = false, viejos = false;
    try {
      const r = await api({ action: 'batch', ops: envio.map((o) => ({ op: o.op, path: o.path, data: o.data, at: o.at, ...sobre(o) })) }, 60000, { alSalir });
      const t = ahora(), tocados = new Map(), quitados = [];
      envio.forEach((o, i) => {
        const res = (r.res || [])[i];
        if (res && res.stale) { o.viejo = true; o.choques = (o.choques || 0) + 1; viejos = true; return; } // en la hoja hay algo más nuevo
        confirmados.set(o.path, { en: t, op: o.op }); o.hecho = true;
        if (o.op === 'del') { docs.delete(o.path); quitados.push(o.path); } else { const d = { data: o.data, at: o.at }; docs.set(o.path, d); tocados.set(o.path, d); }
      });
      cola = cola.filter((o) => !o.hecho); disco.guardarDocs(tocados, quitados); guardarCola();
      fallos = 0; bien = true; poneEstado({ red: 'ok', error: '' });
    } catch (e) {
      fallos++; if (e && e.code === 'timeout' && trozo > 1) trozo = Math.max(1, Math.floor(trozo / 2)); // quizá iba demasiado de golpe
      poneEstado(malo(e));
    }
    envio.forEach((o) => { delete o.volando; }); subiendo = false;
    // si mientras volaba se volvió a cambiar el mismo documento, sobra la versión anterior
    const ultimo = new Map(cola.map((o, i) => [o.path, i])); const antes = cola.length; cola = cola.filter((o, i) => ultimo.get(o.path) === i); if (cola.length !== antes) guardarCola();
    if (viejos) refrescar().then(() => { if (cola.length) pronto(200); });
    else if (cola.length) pronto(bien ? 200 : espera());
    return bien;
  }
  const malo = (e) => { const c = (e && e.code) || 'error'; return c === 'token' ? { red: 'clave', error: '' } : c === 'offline' ? { red: 'sinred', error: '' } : { red: 'error', error: c }; };

  /** Trae lo que haya en la hoja. Si ya hay una lectura en marcha, espera a esa.
      Si falla y queda algo sin subir, se vuelve a probar: con una wifi sin internet nadie avisa de que la conexión ha vuelto. */
  function refrescar() {
    if (!leyendo) leyendo = enFila(leerHoja).then((bien) => { if (!bien && cola.length && hayClave()) { fallos++; pronto(espera()); } return bien; }).finally(() => { leyendo = null; }); return leyendo;
  }
  async function leerHoja() {
    if (!hayClave()) { poneEstado({ red: 'clave' }); return false; }
    const salida = ahora();
    try {
      let srv = null;
      if (cambios && docs.size) { // el servidor nuevo solo manda lo que haya cambiado
        const firmas = {}; for (const [p, d] of docs) firmas[p] = firma(JSON.stringify(d.data));
        try {
          const r = await api({ action: 'cambios', firmas }, 40000); srv = {};
          const fuera = new Set(r.quitados || []); for (const [p, d] of docs) if (!fuera.has(p)) srv[p] = d;
          Object.assign(srv, r.docs || {}); if (r.sheet) estado.hoja = r.sheet;
        } catch (e) { if (e && e.code === 'action') { cambios = false; alSaberServidor(false); srv = null; } else throw e; }
      }
      if (!srv) { const r = await api({ action: 'all' }, 40000); srv = r.docs || {}; if (r.sheet) estado.hoja = r.sheet; if ((r.v >= 2) !== cambios) { cambios = r.v >= 2; alSaberServidor(cambios); } }
      aplicar(srv, salida); poneEstado({ red: 'ok', error: '', leido: ahora() }); if (cola.length && !subiendo) pronto(200); return true; // lo que quedara de otro día sube en cuanto hay hoja
    } catch (e) { poneEstado(malo(e)); return false; }
  }

  function aplicar(srv, salida) {
    for (const [p, c] of confirmados) {
      if (c.en < salida - MARGEN) { confirmados.delete(p); continue; }
      const mio = docs.get(p);
      if (c.op === 'del') delete srv[p]; else if (mio && (!srv[p] || (srv[p].at || 0) < (mio.at || 0))) srv[p] = mio;
    }
    let tocaCola = false; const rutas = [];
    cola = cola.filter((o) => {
      if (o.volando) return true;
      const base = docs.get(o.path), remoto = srv[o.path], nuevo = !!remoto && (remoto.at || 0) > o.at;
      if ((o.viejo || nuevo) && !fusionable(o.path)) { tocaCola = true; rutas.push(o.path); return false; } // allí hay algo más nuevo y esto no se puede mezclar
      if (o.op === 'set' && remoto && !igual(base && base.data, remoto.data)) {
        const f = fusionar(o.path, base && base.data, o.data, remoto.data);
        if (!igual(f, o.data)) { o.data = clonar(f); tocaCola = true; rutas.push(o.path); }
      }
      if (o.viejo || nuevo) { o.at = Math.max(ahora(), ((remoto && remoto.at) || 0) + 1); delete o.viejo; tocaCola = true; }
      return true;
    });
    const tocados = new Map(), quitados = [];
    for (const [p, d] of Object.entries(srv)) { const v = docs.get(p); if (!v || v.at !== d.at || !igual(v.data, d.data)) { tocados.set(p, d); rutas.push(p); } }
    for (const p of docs.keys()) if (!(p in srv)) { quitados.push(p); rutas.push(p); }
    tocados.forEach((d, p) => docs.set(p, d)); quitados.forEach((p) => docs.delete(p));
    if (tocados.size || quitados.length) disco.guardarDocs(tocados, quitados);
    if (tocaCola) guardarCola();
    if (rutas.length) emitir(rutas);
  }

  const limpia = (o) => ({ id: o.id || Math.random().toString(36).slice(2), op: o.op, path: o.path, data: o.data, at: o.at || ahora() });
  async function abrir() { const d = await disco.cargar(); docs = d.docs; cola = d.cola.filter((o) => o && o.path).map(limpia); poneEstado({}); emitir([...docs.keys()]); }
  /** Otra pestaña ha guardado su cola: nos quedamos también con lo suyo para que nadie pise a nadie. */
  function deOtraPestana(otra) {
    const rutas = [];
    for (const o of otra || []) { const mia = enCola(o.path); if (mia && mia.at >= o.at) continue; const d = docs.get(o.path); if (d && d.at >= o.at) continue; cola = cola.filter((x) => x.path !== o.path || x.volando); cola.push(limpia(o)); rutas.push(o.path); }
    if (rutas.length) { poneEstado({}); emitir(rutas); }
  }

  return {
    abrir, leer, lista, poner, borrar, refrescar, subir, estado, deOtraPestana,
    alCambiar: (f) => { oyentes.add(f); return () => oyentes.delete(f); },
    get version() { return version; },
    pendientes: () => cola.length, tiene: (ruta) => docs.has(ruta) || !!enCola(ruta), rutas: () => [...docs.keys()],
    /** Copia completa, con lo pendiente incluido: para descargarla. */
    todo: () => { const out = {}; for (const [p, d] of docs) out[p] = d.data; for (const o of cola) { if (o.op === 'del') delete out[o.path]; else out[o.path] = o.data; } return out; },
  };
}
