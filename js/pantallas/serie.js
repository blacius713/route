// Una serie: kilos, repeticiones y cómo ha sido. Lo usan el entreno en curso y la corrección de series ya guardadas.
import { acciones, entradas } from '../nucleo/pintar.js';
import { esc, num, aNum, entre, clonar } from '../nucleo/util.js';
import { hoja, rehoja, cerrarHoja, aviso, vibrar, medidor } from '../nucleo/ui.js';

const ETIQ = [['rir', 'RIR'], ['fallo', 'Fallo'], ['ftec', 'Fallo técnico'], ['parcial', 'Parciales'], ['asistida', 'Asistidas'], ['drop', 'Dropset']];
const puesta = (t, k) => t[k] != null && t[k] !== false;
export const redondea = (v) => Math.round(v * 100) / 100;

/** Pone o quita una etiqueta. Fallo y fallo técnico no van juntos, y con fallo no quedan repeticiones en reserva. */
export function etiquetar(t, k, kg) {
  if (puesta(t, k)) { delete t[k]; return; }
  if (k === 'fallo' || k === 'ftec') { delete t.fallo; delete t.ftec; delete t.rir; t[k] = true; } else if (k === 'rir') { delete t.fallo; delete t.ftec; t.rir = 2; } else if (k === 'drop') t.drop = { kg: Math.round((kg * 0.8) / 2.5) * 2.5, reps: 8 }; else t[k] = 1;
}
export function masEtiqueta(t, k, sub, d) { if (k === 'drop') t.drop[sub] = Math.max(0, redondea((+t.drop[sub] || 0) + d)); else t[k] = entre((+t[k] || 0) + d, k === 'rir' ? 0 : 1, 20); }

const linea = (dst, k, sub, nombre, v, paso) => `<div class="valor-et"><span>${nombre}</span><button type="button" class="paso" data-a="${dst}-et-mas" data-k="${k}" data-s="${sub}" data-d="${-paso}" data-repite aria-label="Menos: ${nombre}">−</button><b class="num">${num(v, 2)}</b><button type="button" class="paso" data-a="${dst}-et-mas" data-k="${k}" data-s="${sub}" data-d="${paso}" data-repite aria-label="Más: ${nombre}">+</button></div>`;
export const etiquetasHtml = (dst, t) => `<div class="col g6"><div class="fila envuelve" style="gap:7px" role="group" aria-label="Cómo ha sido la serie">${ETIQ.map(([k, n]) => `<button type="button" class="chip ${puesta(t, k) ? 'on' : ''}" aria-pressed="${puesta(t, k)}" data-a="${dst}-et" data-k="${k}">${n}</button>`).join('')}</div>
  ${puesta(t, 'rir') ? linea(dst, 'rir', '', 'Repeticiones en reserva', t.rir, 1) : ''}${puesta(t, 'parcial') ? linea(dst, 'parcial', '', 'Parciales al final', t.parcial, 1) : ''}${puesta(t, 'asistida') ? linea(dst, 'asistida', '', 'Con ayuda', t.asistida, 1) : ''}${t.drop ? linea(dst, 'drop', 'kg', 'Dropset: kilos', t.drop.kg || 0, 2.5) + linea(dst, 'drop', 'reps', 'Dropset: repeticiones', t.drop.reps || 0, 1) : ''}</div>`;

// ---------- corregir una serie guardada ----------
let sel = null; // {titulo, kg, reps, tags, guardar, borrar}
const cuerpo = () => `<h2 class="t2">${esc(sel.titulo)}</h2>${medidor('mod', 'kg', sel.kg, 2.5, 'kilos')}${medidor('mod', 'reps', sel.reps, 1, 'repeticiones')}${etiquetasHtml('mod', sel.tags)}<button class="btn btn-acc" data-a="mod-guardar">Guardar cambios</button><button class="btn-llano centro" data-a="mod-borrar">Borrar esta serie</button>`;
/** guardar(serie) recibe {kg, reps, tags}; borrar() la quita y devuelve cómo deshacerlo. */
export function editarSerie(s, { titulo, guardar, borrar }) { sel = { titulo, kg: +s.kg || 0, reps: +s.reps || 0, tags: clonar(s.tags || {}), guardar, borrar }; hoja(cuerpo()); }
acciones['mod-mas'] = (el) => { sel[el.dataset.k] = Math.max(0, redondea(sel[el.dataset.k] + +el.dataset.d)); vibrar(5); rehoja(cuerpo()); };
entradas['mod-num'] = (el) => { sel[el.dataset.k] = aNum(el.value) || 0; };
acciones['mod-et'] = (el) => { etiquetar(sel.tags, el.dataset.k, sel.kg); rehoja(cuerpo()); };
acciones['mod-et-mas'] = (el) => { masEtiqueta(sel.tags, el.dataset.k, el.dataset.s, +el.dataset.d); rehoja(cuerpo()); };
acciones['mod-guardar'] = async () => { if (!(sel.reps > 0)) { aviso('Pon las repeticiones.'); return; } const s = sel; await cerrarHoja(); s.guardar({ kg: s.kg, reps: Math.round(s.reps), tags: s.tags }); };
acciones['mod-borrar'] = async () => { const s = sel; await cerrarHoja(); aviso('Serie borrada.', { boton: 'Deshacer', alPulsar: s.borrar() }); };
