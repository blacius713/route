// El hilo aparte que pinta la planta. Recibe los datos y devuelve las capas ya hechas.
import { pinta } from './pintor.js';

onmessage = ({ data: { n, datos } }) => {
  try { const r = pinta(datos); for (const q of r.capas) q.c = q.c.transferToImageBitmap(); postMessage({ n, r }, r.capas.map((q) => q.c)); } catch (e) { postMessage({ n, error: String((e && e.stack) || e) }); }
};
