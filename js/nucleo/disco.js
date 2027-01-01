// Dónde se guarda la copia del móvil.
// Los documentos van a IndexedDB (cabe mucho más y solo se escribe lo que cambia); la cola de cambios sin subir,
// a localStorage, que es inmediato: cuando la función vuelve, ya está a salvo aunque Android cierre la app.
const abrirBD = (nombre) => new Promise((bien, mal) => {
  if (typeof indexedDB === 'undefined') { mal(new Error('sin IndexedDB')); return; }
  const t = setTimeout(() => mal(new Error('IndexedDB no contesta')), 4000);
  const p = indexedDB.open(nombre, 1);
  p.onupgradeneeded = () => { p.result.createObjectStore('docs', { keyPath: 'path' }); p.result.createObjectStore('varios'); };
  p.onsuccess = () => { clearTimeout(t); bien(p.result); };
  p.onerror = () => { clearTimeout(t); mal(p.error); };
  p.onblocked = () => { clearTimeout(t); mal(new Error('IndexedDB bloqueada')); };
});
const espera = (tx) => new Promise((bien, mal) => { tx.oncomplete = () => bien(true); tx.onerror = () => mal(tx.error); tx.onabort = () => mal(tx.error); });
const pide = (req) => new Promise((bien, mal) => { req.onsuccess = () => bien(req.result); req.onerror = () => mal(req.error); });

export async function abrirDisco(prefijo = 'route', ls = globalThis.localStorage) {
  const K = { cola: prefijo + '.outbox.v1', docs: prefijo + '.docs.v1', antiguo: prefijo + '.v1' };
  const lee = (k, d) => { try { return JSON.parse(ls.getItem(k) || 'null') ?? d; } catch (e) { return d; } };
  let bd = null; try { bd = await abrirBD(prefijo); } catch (e) { console.warn('Sin IndexedDB, uso localStorage', e); }
  if (bd) bd.onversionchange = () => bd.close();
  let deReserva = null; // solo si no hay IndexedDB

  async function cargar() {
    const docs = new Map();
    if (bd) { try { for (const d of await pide(bd.transaction('docs').objectStore('docs').getAll())) docs.set(d.path, { data: d.data, at: d.at }); } catch (e) { console.warn(e); } }
    // la versión anterior de Route los guardaba enteros en localStorage
    const previos = lee(K.docs, null);
    if (previos) {
      const nuevos = new Map();
      for (const [p, d] of Object.entries(previos)) if (d && d.data !== undefined && (!docs.has(p) || (docs.get(p).at || 0) < (d.at || 0))) { docs.set(p, d); nuevos.set(p, d); }
      if (bd) { try { await escribir(nuevos, []); ls.removeItem(K.docs); } catch (e) { console.warn('No he podido pasar los datos a IndexedDB; se quedan donde estaban', e); } }
    }
    if (!docs.size) { // último recurso: la copia de trabajo de la versión anterior
      const v = lee(K.antiguo, null);
      if (v) for (const [col, pre] of [['sessions', 'sessions/'], ['weights', 'weights/']]) for (const [id, d] of Object.entries(v[col] || {})) docs.set(pre + id, { data: d, at: 0 });
    }
    if (!bd) deReserva = docs;
    let cola = lee(K.cola, []); if (!Array.isArray(cola)) cola = [];
    if (bd) { try { const otra = await pide(bd.transaction('varios').objectStore('varios').get('cola')); if (Array.isArray(otra)) for (const o of otra) { const i = cola.findIndex((x) => x.path === o.path); if (i < 0) cola.push(o); else if (cola[i].at < o.at) cola[i] = o; } } catch (e) {} }
    return { docs, cola };
  }
  async function escribir(tocados, quitados) {
    const tx = bd.transaction('docs', 'readwrite'), s = tx.objectStore('docs');
    tocados.forEach((d, path) => s.put({ path, data: d.data, at: d.at })); quitados.forEach((p) => s.delete(p));
    return espera(tx);
  }
  function guardarDocs(tocados, quitados) {
    if (bd) return escribir(tocados, quitados).catch((e) => { console.warn('disco', e); return false; });
    // sin IndexedDB: la copia de la hoja es prescindible (se vuelve a bajar), así que si no cabe no pasa nada
    tocados.forEach((d, p) => deReserva.set(p, d)); quitados.forEach((p) => deReserva.delete(p));
    try { ls.setItem(K.docs, JSON.stringify(Object.fromEntries(deReserva))); } catch (e) { try { ls.removeItem(K.docs); } catch (x) {} }
    return Promise.resolve(true);
  }
  /** Devuelve true si la cola ha quedado guardada en el móvil. */
  function guardarCola(cola) {
    const txt = JSON.stringify(cola.map(({ id, op, path, data, at }) => ({ id, op, path, data, at })));
    try { ls.setItem(K.cola, txt); limpiaReserva(); return true; } catch (e) {}
    // no cabe: lo primero que sobra es la copia de documentos en localStorage, que está en la hoja
    try { ls.removeItem(K.docs); ls.setItem(K.cola, txt); return true; } catch (e) {}
    if (bd) { try { const tx = bd.transaction('varios', 'readwrite'); tx.objectStore('varios').put(JSON.parse(txt), 'cola'); reservaUsada = true; ls.removeItem(K.cola); return true; } catch (e) {} }
    return false;
  }
  let reservaUsada = !!bd;
  function limpiaReserva() { if (!bd || !reservaUsada) return; reservaUsada = false; try { bd.transaction('varios', 'readwrite').objectStore('varios').delete('cola'); } catch (e) {} }

  return {
    tipo: bd ? 'indexeddb' : 'localstorage', cargar, guardarDocs, guardarCola,
    antiguo: () => lee(K.antiguo, null),
    /** Guarda aparte la copia de la versión anterior y la quita de localStorage. */
    async jubilarAntiguo() {
      const txt = ls.getItem(K.antiguo); if (!txt) return;
      if (bd) { const tx = bd.transaction('varios', 'readwrite'); tx.objectStore('varios').put({ en: Date.now(), txt }, 'antiguo'); await espera(tx); ls.removeItem(K.antiguo); }
    },
  };
}
