// La barrita de abajo: lo que tienes en marcha, estés donde estés.
import { morf } from '../nucleo/pintar.js';
import { despide, llega } from '../nucleo/movimiento.js';
import { esc, reloj, durTxt } from '../nucleo/util.js';
import { ic } from '../nucleo/iconos.js';
import * as D from '../datos.js';
import * as F from '../logica/foco.js';
import * as Foco from '../motor/foco.js';
import { descanso } from '../motor/descanso.js';

const SIN = { foco: ['inicio', 'hojas', 'practica', 'bloqueo'], entreno: ['inicio', 'entreno', 'terminar', 'practica', 'bloqueo'] };
let puesto = '';
export function mini(ruta) {
  const t = Foco.foco(), w = D.actual(), l = [];
  if (w && !SIN.entreno.includes(ruta)) { const d = descanso(w); l.push(`<button class="mini p-tronco" data-clave="m-ent" data-a="ir" data-ruta="${w.endedAt ? 'terminar' : 'entreno'}">${ic('pesa', 18)}<span class="grow corta">${esc(D.tipoTxt(w.type))}</span><b class="num">${d.queda ? 'Descanso ' + reloj(d.queda * 1000) : durTxt(Date.now() - w.startedAt)}</b></button>`); }
  if (t.estado !== 'parado' && !SIN.foco.includes(ruta)) l.push(`<button class="mini p-hojas" data-clave="m-foco" data-a="ir" data-ruta="hojas">${ic(t.estado === 'pausa' ? 'pausa' : 'reloj', 18)}<span class="grow corta">${esc(t.fase === 'foco' ? D.nombreRama(t.rama) || 'Foco' : 'Descanso')}</span><b class="num">${reloj(t.libre ? F.dedicado(t) : F.queda(t))}</b></button>`);
  const html = l.join(''); if (html === puesto) return; puesto = html; const o = document.getElementById('mini'); document.body.classList.toggle('hay-mini', !!html);
  const d = document.createElement('div'), claves = (x) => new Set([...x.children].map((n) => n.dataset.clave)); d.innerHTML = html; const estaban = claves(o), siguen = claves(d);
  for (const n of [...o.children]) if (!siguen.has(n.dataset.clave)) despide(n, { y: 30 }); morf(o, d); for (const n of o.children) if (!estaban.has(n.dataset.clave)) llega(n, { y: 34 });
}
