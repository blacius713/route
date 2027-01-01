// La hoja para crear o cambiar algo del calendario.
import { acciones, entradas, envios } from '../nucleo/pintar.js';
import { esc, clave, sumarDias, diaSemana, minDe, horaDe, diaTxt, DIA1, DIAS } from '../nucleo/util.js';
import { TIPOS, TIPOS_AGENDA } from '../nucleo/config.js';
import { ic } from '../nucleo/iconos.js';
import { hoja, rehoja, cerrarHoja, aviso, interruptor, segmentos, vibrar } from '../nucleo/ui.js';
import { ponerHoy } from '../nucleo/memoria.js';
import * as D from '../datos.js';
import * as Hoja from '../motor/hoja.js';
import { enlaceGoogle } from '../logica/agenda.js';
import { ANTES, ANTES_DIA, avisosDe } from '../logica/avisos.js';
import { situacion } from '../motor/avisos.js';
import { notaAviso, trasGuardar } from './avisos.js';
import { elegirRamaHtml } from './tareas.js';

let s = null; // {id, dia, titulo, tipo, fecha, hora, fin, hasta, rep, rama, lugar, nota, plan}
const proximaHora = () => horaDe(Math.min(22 * 60, (new Date().getHours() + 1) * 60));

/** Abre la hoja: con `id`, para cambiar; sin él, para crear a partir de lo que se le pase. */
export function editarEvento(id, { fecha = clave(), dia = null, ...previo } = {}) {
  const e = id ? D.evento(id) : null; if (id && !e) return;
  s = e ? { rep: null, ...JSON.parse(JSON.stringify(e)), id, dia: dia || e.fecha } : { id: null, dia: fecha, titulo: '', tipo: 'estudio', fecha, hora: '', fin: '', hasta: '', rep: null, rama: null, lugar: '', nota: '', plan: null, mas: false, ...previo };
  if (!e && !s.hora) { s.hora = s.tipo === 'estudio' && fecha !== clave() ? '16:00' : proximaHora(); s.fin = horaDe(minDe(s.hora) + (s.tipo === 'estudio' ? 120 : 60)); }
  s.mas = !!(s.lugar || s.nota); hoja(cuerpo(), { parte: 'cielo' });
}

function cuerpo() {
  const nuevo = !s.id, todo = !s.hora, r = s.rep;
  return `<form data-f="evento" class="col" style="gap:14px"><h2 class="t2">${nuevo ? 'Nuevo en el calendario' : 'Cambiar'}</h2>
    <input class="campo" id="ev-t" data-e="ev-campo" data-k="titulo" value="${esc(s.titulo)}" placeholder="${{ estudio: 'Repasar el tema 4', examen: 'Parcial de…', reunion: 'Reunión con…', entreno: 'Entreno', otro: 'Qué es' }[s.tipo]}" aria-label="Título" autocomplete="off" enterkeyhint="done" ${nuevo ? 'autofocus' : ''}>
    <div class="fila envuelve" style="gap:8px" role="radiogroup" aria-label="Tipo">${Object.entries(TIPOS_AGENDA).map(([k, x]) => `<button type="button" class="chip ${s.tipo === k ? 'on' : ''}" role="radio" aria-checked="${s.tipo === k}" data-a="ev-tipo" data-v="${k}"><i class="punto" style="--c:${x.color}"></i>${x.nombre}</button>`).join('')}</div>
    ${s.tipo === 'entreno' ? `<div class="fila tira" style="gap:8px" role="group" aria-label="Qué entreno">${Object.entries(TIPOS).map(([k, n]) => `<button type="button" class="chip ${s.plan === k ? 'on' : ''}" aria-pressed="${s.plan === k}" data-a="ev-plan" data-v="${k}">${n}</button>`).join('')}</div>` : ''}
    <div class="fila"><label class="nota grow" for="ev-f">${r ? 'Desde' : 'Día'}</label><input class="campo hora" id="ev-f" type="date" required value="${s.fecha}" data-c="ev-fecha"></div>
    <div>${interruptor('ev-todo', todo, 'Todo el día')}${todo ? (r ? '' : `<div class="fila" style="padding:4px 0 10px"><label class="nota grow" for="ev-hasta">Hasta (si dura varios días)</label><input class="campo hora" id="ev-hasta" type="date" min="${s.fecha}" value="${s.hasta || ''}" data-c="ev-campo" data-k="hasta"></div>`)
    : `<div class="fila" style="padding:4px 0 10px"><label class="nota grow" for="ev-h">De</label><input class="campo hora" id="ev-h" type="time" value="${s.hora}" data-c="ev-hora"><label class="nota" for="ev-h2">a</label><input class="campo hora" id="ev-h2" type="time" value="${s.fin}" data-c="ev-campo" data-k="fin"></div>`}
    ${interruptor('ev-rep', !!r, 'Se repite', r ? '' : 'Clases, entrenos fijos, reuniones de cada semana')}
    ${r ? `<div class="col g12" style="padding:4px 0 10px"><div class="siete" role="group" aria-label="Días">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button type="button" class="dia-c ${r.dias.includes(d) ? 'on' : ''}" aria-pressed="${r.dias.includes(d)}" aria-label="${DIAS[d]}" data-a="ev-dsem" data-d="${d}">${DIA1[d]}</button>`).join('')}</div>${segmentos('ev-cada', [['1', 'Cada semana'], ['2', 'Una sí y otra no']], String(r.cada || 1))}<div class="fila"><label class="nota grow" for="ev-rh">Hasta (si se acaba)</label><input class="campo hora" id="ev-rh" type="date" min="${s.fecha}" value="${r.hasta || ''}" data-c="ev-rhasta"></div></div>` : ''}</div>
    <div class="col av-antes" style="gap:10px"><h3 class="etiq">Avísame</h3><div class="fila envuelve" style="gap:8px" role="group" aria-label="Cuándo avisar">${opciones().map(([v, n]) => { const si = avisosDe(s).includes(v); return `<button type="button" class="chip ${si ? 'on' : ''}" aria-pressed="${si}" data-a="ev-av" data-v="${v}">${n}</button>`; }).join('')}</div>${suena() && !copia() ? notaAviso(' Para asegurarte, ponlo también en Google Calendar.') : ''}</div>
    ${s.tipo !== 'entreno' ? elegirRamaHtml('ev-rama', s.rama) : ''}
    ${s.mas ? `<input class="campo" data-e="ev-campo" data-k="lugar" value="${esc(s.lugar || '')}" placeholder="Dónde" aria-label="Lugar" autocomplete="off"><textarea class="campo" rows="2" data-e="ev-campo" data-k="nota" placeholder="Nota" aria-label="Nota">${esc(s.nota || '')}</textarea>` : '<button type="button" class="btn-llano" data-a="ev-mas">Añadir lugar o nota</button>'}
    <button class="btn btn-acc" type="submit">Guardar</button>
    ${nuevo ? '' : `${s.tipo === 'examen' ? `<button type="button" class="btn btn-peq" data-a="ev-planear">${ic('repetir', 17)}Planear el estudio hasta ese día</button>` : ''}<div class="dos">${copia() ? '<span></span>' : `<a class="btn btn-peq" href="${esc(enlaceGoogle(limpio()))}" target="_blank" rel="noopener">${ic('calendario', 17)}A Google</a>`}<button type="button" class="btn btn-peq btn-mal" data-a="ev-borrar">${ic('basura', 17)}Borrar</button></div><p class="pista">${copia() ? 'Se copia solo en el calendario «Route» de tu Google.' : '«A Google» lo abre ya escrito en Google Calendar: con eso te avisa aunque Route esté cerrada.'}</p>`}</form>`;
}
const opciones = () => (s.hora ? ANTES : ANTES_DIA), suena = () => avisosDe(s).some((v) => opciones().some(([k]) => k === v));
const copia = () => Hoja.hayGoogle() && D.ajustes().copiaGoogle;
const limpio = () => {
  const o = { titulo: s.titulo.trim() || (s.tipo === 'entreno' ? 'Entreno' + (s.plan ? ' de ' + TIPOS[s.plan].toLowerCase() : '') : TIPOS_AGENDA[s.tipo].nombre), tipo: s.tipo, fecha: s.fecha, hora: s.hora || '', fin: s.hora ? s.fin || horaDe(minDe(s.hora) + 60) : '' };
  if (!s.hora && !s.rep && s.hasta && s.hasta > s.fecha) o.hasta = s.hasta; if (s.rep && s.rep.dias.length) { o.rep = { dias: s.rep.dias, cada: s.rep.cada || 1 }; if (s.rep.hasta) o.rep.hasta = s.rep.hasta; if (s.menos) o.menos = s.menos; }
  if (s.rama && s.tipo !== 'entreno') o.rama = s.rama; if (s.lugar) o.lugar = s.lugar; if (s.nota) o.nota = s.nota; if (s.tipo === 'entreno' && s.plan) o.plan = s.plan; if (Array.isArray(s.av)) o.av = s.av.map(String).filter((v) => opciones().some(([k]) => k === v)); return o;
};
const re = () => rehoja(cuerpo());

entradas['ev-campo'] = (el) => { s[el.dataset.k] = el.value; if (el.type === 'date' || el.type === 'time') re(); };
entradas['ev-fecha'] = (el) => { if (!el.value) return; if (s.rep && s.rep.dias.length === 1 && s.rep.dias[0] === diaSemana(s.fecha)) s.rep.dias = [diaSemana(el.value)]; s.fecha = el.value; re(); };
entradas['ev-hora'] = (el) => { const dura = s.hora && s.fin ? (minDe(s.fin) - minDe(s.hora) + 1440) % 1440 || 60 : 60; s.hora = el.value; s.fin = el.value ? horaDe(minDe(el.value) + dura) : ''; re(); };
acciones['ev-tipo'] = (el) => { s.tipo = el.dataset.v; re(); };
acciones['ev-plan'] = (el) => { s.plan = s.plan === el.dataset.v ? null : el.dataset.v; re(); };
acciones['ev-rama'] = (el) => { s.rama = s.rama === el.dataset.v ? null : el.dataset.v; re(); };
acciones['ev-todo'] = () => { if (s.hora) { s.antes = [s.hora, s.fin]; s.hora = s.fin = ''; } else { [s.hora, s.fin] = s.antes || [proximaHora(), horaDe(minDe(proximaHora()) + 60)]; } re(); };
acciones['ev-rep'] = () => { s.rep = s.rep ? null : { dias: [diaSemana(s.fecha)], cada: 1 }; re(); };
acciones['ev-dsem'] = (el) => { const d = +el.dataset.d, l = s.rep.dias; s.rep.dias = l.includes(d) ? l.filter((x) => x !== d) : [...l, d]; re(); };
acciones['ev-cada'] = (el) => { s.rep.cada = +el.dataset.v; re(); };
entradas['ev-rhasta'] = (el) => { s.rep.hasta = el.value || ''; re(); };
acciones['ev-av'] = (el) => { const v = el.dataset.v, l = avisosDe(s); s.av = l.includes(v) ? l.filter((x) => x !== v) : [...l, v]; vibrar(6); re(); };
acciones['ev-mas'] = () => { s.mas = true; re(); };

envios.evento = async () => {
  const e = limpio(); if (s.rep && !s.rep.dias.length) { aviso('Elige algún día de la semana.'); return; }
  if (e.rep && !e.rep.dias.includes(diaSemana(e.fecha))) while (!e.rep.dias.includes(diaSemana(e.fecha))) e.fecha = sumarDias(e.fecha, 1); // el primero de verdad
  D.guardarEvento(s.id, e); if (!s.id) ponerHoy('calDia', e.fecha); const nuevo = !s.id, pide = trasGuardar(suena()), avisa = nuevo && e.hora && suena() && !copia() && situacion() !== 'total'; await cerrarHoja();
  aviso(nuevo ? 'En el calendario: ' + diaTxt(e.fecha) + (e.hora ? ' a las ' + e.hora : '') + '.' : 'Cambiado.', pide || (avisa ? { boton: 'A Google', alPulsar: () => window.open(enlaceGoogle(e), '_blank', 'noopener') } : {})); // sin la parte de Google, Route no puede avisar con la app cerrada
};
/** Desde un examen: sesiones de estudio que se repiten hasta la víspera. */
acciones['ev-planear'] = () => {
  const hoy = clave(), vispera = sumarDias(s.fecha, -1); if (vispera < hoy) { aviso('Ya no queda hueco antes del examen.'); return; }
  editarEvento(null, { fecha: hoy, tipo: 'estudio', titulo: 'Estudiar: ' + s.titulo, rama: s.rama || null, hora: '16:00', fin: '18:00', rep: { dias: [1, 3, 5], cada: 1, hasta: vispera } });
};
acciones['ev-borrar'] = () => {
  if (!s.rep) { borrar(); return; }
  hoja(`<h2 class="t2">¿Qué quito?</h2><button class="btn" data-a="ev-solo">Solo ${esc(diaTxt(s.dia))}</button><button class="btn btn-mal" data-a="ev-todos">La serie entera</button><button class="btn-llano" data-a="hoja-cerrar">Cancelar</button>`, { parte: 'cielo' });
};
async function borrar() { const id = s.id; await cerrarHoja(); const deshacer = D.borrarEvento(id); aviso('Borrado del calendario.', { boton: 'Deshacer', alPulsar: deshacer }); }
acciones['ev-todos'] = borrar;
acciones['ev-solo'] = async () => { const { id, dia } = s; await cerrarHoja(); const deshacer = D.saltarDia(id, dia); aviso('Quitado solo ese día.', { boton: 'Deshacer', alPulsar: deshacer }); };
