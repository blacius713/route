// El calendario es el cielo de la planta: está por encima de las tres partes porque las cruza.
// Arriba, el mes o la semana; debajo, lo del día elegido y lo que viene.
import { pantallas, acciones, pintarPronto } from '../nucleo/pintar.js';
import { esc, clave, sumarDias, diaSemana, lunesDe, mayus, DIAS, DIA1, MESES, diaTxt, plural, faltaTxt } from '../nucleo/util.js';
import { TIPOS_AGENDA } from '../nucleo/config.js';
import { ic } from '../nucleo/iconos.js';
import { cabecera, vacio, hoja, vibrar } from '../nucleo/ui.js';
import { soloHoy, ponerHoy, recuerda, recordar } from '../nucleo/memoria.js';
import { deLado } from '../nucleo/movimiento.js';
import * as nav from '../nucleo/nav.js';
import * as D from '../datos.js';
import * as Foco from '../motor/foco.js';
import { examenes } from '../logica/agenda.js';
import { listaTareas } from './tareas.js';
import { editarEvento } from './evento.js';

const elegido = () => soloHoy('calDia') || clave();
const elegir = (k) => { ponerHoy('calDia', k); pintarPronto(); };
const vista = () => recuerda('calVista', 'mes');

const primero = (sel) => lunesDe(vista() === 'semana' ? sel : sel.slice(0, 7) + '-01'), claveDias = (sel) => primero(sel) + (vista() === 'semana' ? 's' : 'm');
/** Las casillas de un mes o de una semana. */
function casillas(sel, hoy) {
  const semana = vista() === 'semana', mes = sel.slice(0, 7), desde = primero(sel); let hasta = sumarDias(desde, 6);
  if (!semana) while (sumarDias(hasta, 1).slice(0, 7) === mes) hasta = sumarDias(hasta, 7);
  const por = {}; for (const e of D.eventos(desde, hasta)) (por[e.dia] = por[e.dia] || []).push(e); const tareas = {}; for (const t of D.tareas()) if (t.para && !t.hecha) tareas[t.para] = (tareas[t.para] || 0) + 1;
  let celdas = ''; for (let k = desde; k <= hasta; k = sumarDias(k, 1)) {
    const l = por[k] || [], tipos = [...new Set(l.map((e) => e.tipo))].sort((a, b) => (a === 'examen' ? -1 : b === 'examen' ? 1 : 0)).slice(0, 4), n = l.length + (tareas[k] || 0), ex = l.some((e) => e.tipo === 'examen');
    celdas += `<button class="cal-d ${k === sel ? 'sel' : ''} ${k === hoy ? 'hoy' : ''} ${!semana && k.slice(0, 7) !== mes ? 'fuera' : ''} ${ex ? 'con-ex' : ''}" data-clave="d${k}" data-a="cal-dia" data-k="${k}" ${k === hoy ? 'aria-current="date"' : ''} aria-pressed="${k === sel}" aria-label="${DIAS[diaSemana(k)]} ${+k.slice(8)} de ${MESES[+k.slice(5, 7) - 1]}${n ? ', ' + plural(n, 'cosa', 'cosas') : ''}${ex ? ', examen' : ''}"><span>${+k.slice(8)}</span><span class="cal-p">${tipos.map((t) => `<i style="--c:${TIPOS_AGENDA[t].color}"></i>`).join('')}${tareas[k] ? '<i class="hueco"></i>' : ''}</span></button>`;
  }
  return `<div class="cal-dias" data-clave="${claveDias(sel)}" data-pasa="cal:${desde.replace(/-/g, '')}:tira">${celdas}</div>`;
}
function rejilla(sel, hoy) {
  const semana = vista() === 'semana', a = primero(sel), b = sumarDias(a, 6), mesDe = (k) => MESES[+k.slice(5, 7) - 1];
  const t = semana ? (a.slice(0, 7) === b.slice(0, 7) ? `${+a.slice(8)} al ${+b.slice(8)} ${mesDe(b).slice(0, 3)}` : `${+a.slice(8)} ${mesDe(a).slice(0, 3)} al ${+b.slice(8)} ${mesDe(b).slice(0, 3)}`) : mayus(mesDe(sel)) + (sel.slice(0, 4) === hoy.slice(0, 4) ? '' : ' ' + sel.slice(0, 4));
  return `<section class="cal" data-clave="cal" aria-label="Calendario de ${t}"><div class="cal-cab"><h2 class="grow disp f16">${t}</h2>${sel !== hoy ? '<button class="chip" data-a="cal-hoy">Hoy</button>' : ''}<button class="btn-ic llano" data-a="cal-mueve" data-d="-1" aria-label="${semana ? 'Semana' : 'Mes'} anterior">${ic('atras')}</button><button class="btn-ic llano" data-a="cal-mueve" data-d="1" aria-label="${semana ? 'Semana' : 'Mes'} siguiente">${ic('sigue')}</button></div>
    <div class="cal-sem" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<span>${DIA1[d]}</span>`).join('')}</div><div class="cal-v">${casillas(sel, hoy)}</div>
    <button class="cal-asa" data-a="cal-vista" aria-label="${semana ? 'Ver el mes entero' : 'Ver solo la semana'}">${ic(semana ? 'abajo' : 'arriba', 18)}</button></section>`;
}

/** Una cosa del calendario en una línea. */
export function filaEvento(e, { ahora = Date.now(), dia = false } = {}) {
  const T = TIPOS_AGENDA[e.tipo], ya = !e.todoDia && !e.hecho && e.ini <= ahora && ahora < e.fin, pasado = !e.hecho && e.fin < ahora, m = [T.nombre]; if (e.rama && D.nombreRama(e.rama)) m.push(D.nombreRama(e.rama)); if (e.lugar) m.push(e.lugar); if (e.origen === 'google') m.push(e.cal);
  if (dia) m.unshift(mayus(diaTxt(e.dia))); const play = e.dia === clave() && !pasado && !e.hecho && ['estudio', 'entreno'].includes(e.tipo);
  return `<li class="ev ${ya ? 'ya' : ''} ${pasado ? 'pasado' : ''}" data-clave="${esc(e.clave)}" style="--c:${T.color}"><button class="ev-b" data-a="cal-abrir" data-clave-ev="${esc(e.clave)}" data-dia="${e.dia}">
      <span class="ev-h num">${e.todoDia ? 'Todo<br>el día' : `<b>${e.hora}</b>${e.horaFin}`}</span><i class="ev-c" aria-hidden="true"></i><span class="col grow g2"><span class="ev-t">${e.hecho ? ic('bien', 15) : ''}<span>${esc(e.titulo)}</span></span><small>${esc(m.join(' · '))}${ya ? ' · <b>ahora</b>' : ''}</small></span></button>
    ${play ? `<button class="btn-ic" data-a="${e.tipo === 'entreno' ? 'empezar' : 'cal-foco'}" ${e.tipo === 'entreno' ? `data-tipo="${esc(e.plan || '')}"` : `data-rama="${esc(e.rama || '')}"`} aria-label="Empezar ${e.tipo === 'entreno' ? 'el entreno' : 'un foco'}">${ic('play', 16)}</button>` : ''}</li>`;
}

function delDia(sel, hoy) {
  const l = D.eventos(sel, sel), t = D.tareas().filter((x) => x.para === sel && (!x.hecha || clave(x.hecha) === sel)), nombre = sel === hoy ? 'Hoy' : sel === sumarDias(hoy, 1) ? 'Mañana' : mayus(DIAS[diaSemana(sel)]) + ' ' + +sel.slice(8);
  return `<section class="seccion" aria-label="${nombre}"><div class="sec-cab"><h2 class="f16">${nombre}</h2><button data-a="cal-nuevo" data-k="${sel}">Añadir</button></div>
    ${l.length ? `<ul class="evs">${l.map((e) => filaEvento(e)).join('')}</ul>` : ''}${listaTareas(t, { fecha: false })}
    ${l.length || t.length ? '' : `<p class="nota">${sel < hoy ? 'No hay nada apuntado ese día.' : 'Día libre. Déjalo así o ponle algo.'}</p>`}</section>`;
}
function loQueViene(sel, hoy) {
  const desde = sumarDias(sel > hoy ? sel : hoy, 1), l = D.eventos(desde, sumarDias(desde, 20)).filter((e) => !e.hecho), dias = [...new Set(l.map((e) => e.dia))].slice(0, 5); if (!dias.length) return '';
  return `<section class="seccion"><h2>Lo que viene</h2>${dias.map((k) => `<div class="col g6" data-clave="v${k}"><h3 class="etiq">${k === sumarDias(hoy, 1) ? 'Mañana' : mayus(DIAS[diaSemana(k)]) + ' ' + +k.slice(8) + ' de ' + MESES[+k.slice(5, 7) - 1]}</h3><ul class="evs">${l.filter((e) => e.dia === k).map((e) => filaEvento(e)).join('')}</ul></div>`).join('')}</section>`;
}

pantallas.calendario = {
  parte: 'cielo',
  html() {
    const hoy = clave(), sel = elegido(), ex = examenes(D.eventos(hoy, sumarDias(hoy, 150)), hoy).slice(0, 6), vacia = !D.agenda().length;
    return `${cabecera('Calendario', '', { derecha: `<button class="btn-ic" data-a="cal-nuevo" data-k="${sel}" aria-label="Añadir al calendario">${ic('mas')}</button>` })}
    ${ex.length ? `<div class="tira fila" role="list" aria-label="Exámenes">${ex.map((e) => `<button role="listitem" class="examen" data-a="cal-dia" data-k="${e.dia}"><span class="ex-n ${e.faltan === 0 ? 'hoy' : ''}"><b class="disp num">${e.faltan === 0 ? 'Hoy' : e.faltan}</b>${e.faltan === 0 ? '' : `<small>${e.faltan === 1 ? 'día' : 'días'}</small>`}</span><span class="col g2"><span class="f15 s6 corta">${esc(e.titulo)}</span><small>${e.faltan === 0 ? e.hora || 'Todo el día' : mayus(diaTxt(e.dia, hoy)) + (e.hora && !e.todoDia ? ', ' + e.hora : '')}</small></span></button>`).join('')}</div>` : ''}
    ${rejilla(sel, hoy)}${delDia(sel, hoy)}${loQueViene(sel, hoy)}
    ${vacia ? vacio('calendario', 'Tu semana, en un sitio', 'Pon tus clases, exámenes y reuniones. Los entrenos que hagas salen solos.', '<button class="btn btn-acc btn-peq" data-a="cal-nuevo">Añadir lo primero</button>') : ''}`;
  },
  alEntrar() { // los meses (o las semanas) se pasan con el dedo
    const c = document.querySelector('#app .pantalla:not(.sale) .cal'); if (!c) return;
    deLado(c, { pieza: () => c.querySelector('.cal-dias:not([data-sale])'), vecina: (d) => { const t = document.createElement('template'); t.innerHTML = casillas(destino(d), clave()); return t.content.firstElementChild; }, pasa: mueve });
  },
};
/** Qué día queda elegido al pasar de página: el mismo de la otra semana, o el 1 del otro mes (hoy, si es este mes). */
function destino(d) {
  const sel = elegido(), hoy = clave(); if (vista() === 'semana') return sumarDias(sel, 7 * d);
  const [a, m] = sel.split('-').map(Number), k = clave(new Date(a, m - 1 + d, 1, 12).getTime()); return k.slice(0, 7) === hoy.slice(0, 7) ? hoy : k;
}
const mueve = (d) => elegir(destino(d));
acciones['cal-mueve'] = (el) => mueve(+el.dataset.d);
acciones['cal-dia'] = (el) => { elegir(el.dataset.k); vibrar(6); };
acciones['cal-hoy'] = () => elegir(clave());
acciones['cal-vista'] = () => {
  const r = document.querySelector('#app .pantalla:not(.sale) .cal-dias'); recordar('calVista', vista() === 'semana' ? 'mes' : 'semana');
  if (r) r.dataset.clave = claveDias(elegido()); pintarPronto(); // es la misma rejilla: se pliega sobre la semana elegida en vez de cambiarse por otra
};
acciones['cal-nuevo'] = (el) => editarEvento(null, { fecha: el.dataset.k || elegido() });
acciones['cal-foco'] = (el) => { if (!Foco.enFoco()) Foco.empezar({ fase: 'foco', libre: false, rama: el.dataset.rama || null, tarea: null }); nav.ir('hojas'); };
acciones['cal-abrir'] = (el) => {
  const e = D.eventos(el.dataset.dia, el.dataset.dia).find((x) => x.clave === el.dataset.claveEv); if (!e) return;
  if (e.origen === 'sesion') { nav.ir('resumen', { id: e.id }); return; } if (e.sesion) { nav.ir('resumen', { id: e.sesion }); return; }
  if (e.origen === 'route') { editarEvento(e.id, { dia: e.dia }); return; }
  hoja(`<h2 class="t2">${esc(e.titulo)}</h2><p class="nota f15">${mayus(diaTxt(e.dia))}${e.todoDia ? ', todo el día' : ', de ' + e.hora + ' a ' + e.horaFin}${e.ini > Date.now() && e.ini - Date.now() < 36000000 ? ' (' + faltaTxt(e.ini - Date.now()) + ')' : ''}${e.lugar ? '<br>' + esc(e.lugar) : ''}</p><p class="pista">Viene de Google Calendar (${esc(e.cal)}). Se cambia allí.</p><a class="btn" href="https://calendar.google.com/calendar/r/day/${e.dia.replace(/-0?/g, '/')}" target="_blank" rel="noopener">Abrir Google Calendar</a>`, { parte: 'cielo' });
};
