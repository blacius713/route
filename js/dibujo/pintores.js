// Quién pinta cada cosa. Lo usan el hilo aparte (obrero.js) y, si ese hilo falla, la propia página. Aquí no se toca la pantalla.
import { pinta } from './pintor.js';
import { planta } from './botanica.js';
import { corona, rodaja, piedra, libro } from './piezas.js';

const PIEZAS = { corona, rodaja, piedra, libro };
/** `que`: 'planta' o el nombre de un objeto. Devuelve siempre capas: [{c: lienzo, clase, y0, alto, op}]. */
export function haz({ que, ...q }) {
  if (que === 'planta') return q.estilo === 'neon' ? pinta(q) : planta(q);
  const r = PIEZAS[que]({ ...q, estilo: q.estilo === 'neon' ? 'noche' : q.estilo }); // en neón, los objetos son los de noche con sus colores
  return { capas: r.capas.map((c, i) => ({ c, clase: i ? 'enc' : 'apa', y0: 0, alto: r.H, op: 1 })) };
}
