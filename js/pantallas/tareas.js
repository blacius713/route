// Una tarea: su fila y la hoja para cambiarla. La usan Avance, los frentes y el calendario.
import { acciones, entradas, envios } from '../nucleo/pintar.js';
import { esc, clave, sumarDias, diaTxt, mayus, horaDe } from '../nucleo/util.js';
import { ic } from '../nucleo/iconos.js';
import { hoja, rehoja, cerrarHoja, aviso, interruptor, vibrar } from '../nucleo/ui.js';
import { brota } from '../nucleo/movimiento.js';
import * as nav from '../nucleo/nav.js';
import * as D from '../datos.js';
import * as Foco from '../motor/foco.js';
import { cuandoTxt, semanaQueToca } from '../logica/tareas.js';
import { notaAviso, trasGuardar } from './avisos.js';

export function filaTarea(t, { rama = true, fecha = true } = {}) {
  const m = [], c = fecha && !t.hecha ? cuandoTxt(t, clave()) : ''; if (c && c !== 'Hoy' && c !== 'Esta semana') m.push(`<span class="${c.startsWith('Era') ? 'mal' : ''}">${c}</span>`);
  if (t.hora && !t.hecha && t.para >= clave()) m.push(`<span class="a-las">${ic('campana', 13)}${esc(t.hora)}</span>`);
  if (rama && D.nombreRama(t.rama)) m.push(esc(D.nombreRama(t.rama)));
  return `<li class="tarea ${t.hecha ? 'hecha' : ''}" data-clave="t-${esc(t.id)}"><button class="caja" role="checkbox" aria-checked="${!!t.hecha}" aria-label="${esc(t.t)}" data-a="tarea-hecha" data-id="${esc(t.id)}"><i>${ic('bien', 15)}</i></button>
    <button class="tarea-t" data-a="tarea-abrir" data-id="${esc(t.id)}" aria-label="Cambiar: ${esc(t.t)}"><span>${esc(t.t)}</span>${m.length ? `<small>${m.join(' · ')}</small>` : ''}</button></li>`;
}
export const listaTareas = (l, op) => (l.length ? `<ul class="tareas">${l.map((t) => filaTarea(t, op)).join('')}</ul>` : '');

acciones['tarea-hecha'] = (el) => {
  const id = el.dataset.id, t = D.tareas().find((x) => x.id === id); if (!t) return; const si = !t.hecha;
  el.closest('.tarea').classList.toggle('hecha', si); el.setAttribute('aria-checked', si); vibrar(si ? 18 : 8); if (si) brota(el, ic('hoja', 16)); // se ve marcada un momento antes de cambiar de sitio
  setTimeout(() => D.cambiarTarea(id, (x) => { if (si) x.hecha = Date.now(); else delete x.hecha; }), 320);
  if (si) aviso('Hecha.', { boton: 'Deshacer', alPulsar: () => D.cambiarTarea(id, (x) => { delete x.hecha; }) });
};

// ---------- cambiar una tarea ----------
let s = null;
/** Botones para elegir cuándo. Con `sem` (el lunes elegido o '') sale también «esta semana», para lo que no necesita un día. */
export const elegirDiaHtml = (accion, valor, { sem = null, hoy = clave() } = {}) => {
  const q = semanaQueToca(hoy), dias = [[hoy, 'Hoy'], [sumarDias(hoy, 1), 'Mañana']]; if (valor && !dias.some(([k]) => k === valor)) dias.push([valor, mayus(diaTxt(valor, hoy).replace(/^el /, ''))]);
  return dias.map(([k, n]) => `<button type="button" class="chip ${valor === k ? 'on' : ''}" aria-pressed="${valor === k}" data-a="${accion}" data-v="${k}">${n}</button>`).join('') + (sem === null ? '' : `<button type="button" class="chip ${sem ? 'on' : ''}" aria-pressed="${!!sem}" data-a="${accion}" data-v="sem">${sem && sem !== q.sem ? cuandoTxt({ sem }, hoy) : q.corto}</button>`) + `<label class="chip otra">${ic('calendario', 16)}Otro día<input type="date" value="${valor || ''}" data-c="${accion}" aria-label="Elegir otro día"></label>`;
};
export const elegirRamaHtml = (accion, valor) => { const l = D.ramas(); return l.length ? `<div class="fila tira" style="gap:8px" role="group" aria-label="Frente">${l.map((r) => `<button type="button" class="chip ${valor === r.id ? 'on' : ''}" aria-pressed="${valor === r.id}" data-a="${accion}" data-v="${esc(r.id)}">${esc(r.nombre)}</button>`).join('')}</div>` : ''; };

/** La hora a la que se pone un aviso si no dices otra: la siguiente en punto, si es para hoy; a las nueve, si es para otro día. */
export const horaAviso = (dia, ahora = new Date()) => (dia && dia !== clave(ahora) ? '09:00' : horaDe(Math.min(23 * 60, (ahora.getHours() + 1) * 60)));
/** «Recuérdamelo», con su hora. Sirve también en Apuntar. */
export const recuerdaHtml = (x, hora) => `<div>${interruptor(x + '-av', !!hora, 'Recuérdamelo')}${hora ? `<div class="fila" style="padding-bottom:10px"><label class="nota grow" for="${x}-rh">A las</label><input class="campo hora" id="${x}-rh" type="time" value="${esc(hora)}" data-c="${x}-rhora"></div>${notaAviso()}` : ''}</div>`;
const cuerpo = () => `<form data-f="tarea" class="col p-hojas" style="gap:14px"><h2 class="t2">Tarea</h2><textarea class="campo" id="ta-t" data-e="ta-texto" rows="2" aria-label="Qué hay que hacer">${esc(s.t)}</textarea>
  <div class="fila envuelve" style="gap:8px">${elegirDiaHtml('ta-dia', s.para, { sem: s.sem || '' })}</div>${recuerdaHtml('ta', s.hora)}${elegirRamaHtml('ta-rama', s.rama)}
  <button class="btn btn-acc" type="submit">Guardar</button><div class="dos"><button type="button" class="btn btn-peq" data-a="ta-foco">${ic('play', 15)}Foco con esta</button><button type="button" class="btn btn-peq btn-mal" data-a="ta-borrar">${ic('basura', 17)}Borrar</button></div></form>`;
acciones['tarea-abrir'] = (el) => { const t = D.tareas().find((x) => x.id === el.dataset.id); if (!t) return; s = { ...t }; hoja(cuerpo(), { parte: 'hojas' }); };
entradas['ta-texto'] = (el) => { s.t = el.value; };
acciones['ta-dia'] = (el) => { const v = el.dataset.v; if (v === 'sem') { s.sem = s.sem ? null : semanaQueToca(clave()).sem; s.para = null; } else { s.para = s.para === v ? null : v; s.sem = null; } if (!s.para) s.hora = ''; rehoja(cuerpo()); };
acciones['ta-av'] = () => { if (s.hora) s.hora = ''; else { if (!s.para) { s.para = clave(); s.sem = null; } s.hora = horaAviso(s.para); } vibrar(8); rehoja(cuerpo()); };
entradas['ta-rhora'] = (el) => { if (el.value) s.hora = el.value; };
entradas['ta-dia'] = (el) => { s.para = el.value || null; s.sem = null; rehoja(cuerpo()); };
acciones['ta-rama'] = (el) => { s.rama = s.rama === el.dataset.v ? null : el.dataset.v; rehoja(cuerpo()); };
const guardar = () => { const { id, t, para, sem, rama, hora } = s; if (t.trim()) D.cambiarTarea(id, (x) => { x.t = t.trim(); x.para = para || null; x.rama = rama || null; if (sem && !para) x.sem = sem; else delete x.sem; if (para && hora) x.hora = hora; else delete x.hora; }); };
envios.tarea = async () => { guardar(); const o = trasGuardar(!!s.hora); await cerrarHoja(); if (o) aviso('Guardada. Falta tu permiso para avisarte.', o); };
acciones['ta-borrar'] = async () => { const id = s.id; await cerrarHoja(); const deshacer = D.borrarTarea(id); aviso('Tarea borrada.', { boton: 'Deshacer', alPulsar: deshacer }); };
acciones['ta-foco'] = () => { guardar(); const t = Foco.foco(); if (!Foco.enFoco()) Foco.empezar({ fase: 'foco', libre: false, rama: s.rama || null, tarea: s.id }); else Foco.cambiar({ rama: s.rama || t.rama, tarea: s.id }); nav.ir('hojas'); };
