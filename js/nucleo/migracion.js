// La versión anterior guardaba, además, una copia de trabajo en «route.v1». Si algo se quedó solo ahí
// (por ejemplo, porque el móvil estaba lleno), hay que subirlo antes de jubilar esa copia.

/** Lo que está en la copia antigua y no está ni en la hoja ni en la cola. Función pura: devuelve [ruta, datos]. */
export function rescatar(antiguo, almacen) {
  if (!antiguo) return [];
  const out = [], borrados = new Set((almacen.leer('state/deleted') || {}).ids || []);
  for (const [id, s] of Object.entries(antiguo.sessions || {})) if (s && s.startedAt && !almacen.tiene('sessions/' + id) && !borrados.has(id)) out.push(['sessions/' + id, s]);
  // los pesajes con foto (f + fecha) los vuelve a crear la hoja sola
  for (const [id, w] of Object.entries(antiguo.weights || {})) if (w && w.kg && !/^f\d{8}/.test(id) && !almacen.tiene('weights/' + id)) out.push(['weights/' + id, w]);
  for (const [k, at] of Object.entries(antiguo.batido || {})) if (at && !almacen.tiene('batido/' + k)) out.push(['batido/' + k, { at }]);
  const cur = antiguo.current, aqui = almacen.leer('state/current');
  if (cur && cur.id && (antiguo.curSavedAt || 0) > ((aqui && aqui.savedAt) || 0) && !almacen.tiene('sessions/' + cur.id)) out.push(['state/current', { workout: cur, savedAt: antiguo.curSavedAt }]);
  if (antiguo.settings && !almacen.tiene('settings/main')) out.push(['settings/main', antiguo.settings]);
  if (antiguo.templates && !almacen.tiene('templates/all')) out.push(['templates/all', antiguo.templates]);
  return out;
}
