// Avance: concentrarse, lo que hay que hacer y los frentes que tienes abiertos. Una pantalla con tres pestañas.
import { pantallas, acciones, entradas, envios, pintarPronto } from '../nucleo/pintar.js';
import { esc, clave, sumarDias, diaTxt, mayus, plural } from '../nucleo/util.js';
import { NOMBRE } from '../nucleo/config.js';
import { ic } from '../nucleo/iconos.js';
import { cabecera, vacio, aviso, vibrar } from '../nucleo/ui.js';
import { borrador, guardarBorrador } from '../nucleo/memoria.js';
import * as D from '../datos.js';
import * as F from '../logica/foco.js';
import * as Hoja from '../motor/hoja.js';
import { pendientes, cuandoTxt, semanaQueToca } from '../logica/tareas.js';
import { listaTareas } from './tareas.js';
import { focoHtml, relojTic } from './foco.js';
import { bandejaHtml } from './bandeja.js';

const PESTANAS = [['', 'Foco'], ['tareas', 'Tareas'], ['frentes', 'Frentes']];

pantallas.hojas = {
  parte: 'hojas', unica: true,
  html(p) {
    const cual = PESTANAS.some(([k]) => k === (p.id || '')) ? p.id || '' : '', n = { tareas: D.gruposTareas().hoy.length, frentes: Hoja.avisosBandeja().length };
    return `${cabecera(NOMBRE.hojas, '', { clase: 'chica', derecha: cual === '' ? `<button class="btn-ic" data-a="fo-ajustes" aria-label="Ajustes del foco">${ic('ajustes')}</button>` : cual === 'tareas' ? `<button class="btn-ic" data-a="ir" data-ruta="calendario" aria-label="Calendario">${ic('calendario')}</button>` : '' })}
    <div class="pestanas" role="tablist">${PESTANAS.map(([k, t]) => `<button role="tab" aria-selected="${k === cual}" class="${k === cual ? 'on' : ''}" data-a="ir" data-ruta="hojas" data-id="${k}" data-reemplaza>${t}${n[k] ? `<span class="cuenta">${n[k]}</span>` : ''}</button>`).join('')}</div>
    <div class="pes" data-clave="pes-${cual}" data-pasa="pes:${PESTANAS.findIndex(([k]) => k === cual)}">${cual === 'tareas' ? tareasHtml() : cual === 'frentes' ? frentesHtml() : focoHtml()}</div>`;
  },
  tic: relojTic,
};

// ---------- tareas ----------
function tareasHtml() {
  const g = D.gruposTareas(), hoy = clave(), hechasHoy = g.hechas.filter((t) => clave(t.hecha) === hoy), antes = g.hechas.filter((t) => clave(t.hecha) < hoy).slice(0, 30), nada = !pendientes(g).length, n = g.atrasadas.length;
  const bloque = (n, l, op) => (l.length ? `<section class="seccion" data-clave="${esc(n)}" style="gap:4px"><h2>${n}</h2>${listaTareas(l, op)}</section>` : ''); const pista = leido(borrador('tarea'));
  return `<form class="nueva" data-f="tarea-nueva"><input id="tn" class="campo" data-e="tarea-nueva" value="${esc(borrador('tarea'))}" placeholder="Añadir tarea" aria-label="Añadir tarea" autocomplete="off" enterkeyhint="done"><button class="btn-ic on" type="submit" aria-label="Guardar la tarea">${ic('mas')}</button></form>
    ${pista ? `<p class="nota" style="margin-top:-8px">${pista}</p>` : ''}
    ${n ? `<section class="tarjeta atras" data-clave="atras"><h2 class="f16 s6">${n === 1 ? 'Se quedó atrás' : 'Se quedaron atrás'}</h2>${listaTareas(g.atrasadas)}<div class="fila envuelve" style="gap:8px"><button class="chip" data-a="tareas-atras" data-v="hoy">A hoy</button><button class="chip" data-a="tareas-atras" data-v="sem">${semanaQueToca(hoy).corto}</button><button class="chip" data-a="tareas-atras" data-v="">Sin fecha</button></div></section>` : ''}
    ${bloque('Hoy', [...g.hoy, ...hechasHoy])}${bloque('Esta semana', g.semana)}${bloque('Más adelante', g.luego)}${bloque('Sin fecha', g.libres)}
    ${nada ? vacio('lista', hechasHoy.length ? 'Todo hecho por hoy' : 'Nada pendiente', hechasHoy.length ? 'Lo de hoy está. Lo demás puede esperar.' : 'Escribe arriba lo que tengas en la cabeza. Si pones «mañana» o el nombre de un frente, se coloca solo.') : ''}
    ${antes.length ? `<details class="plegado"><summary>Hechas (${antes.length})</summary>${listaTareas(antes)}</details>` : ''}
    <button class="fila-b" data-a="ir" data-ruta="semana">${ic('repetir')}<span class="col grow g2"><b class="f15">Repasar la semana</b><span class="nota">Lo hecho, lo que se quedó atrás y lo que viene</span></span>${ic('sigue', 16)}</button>`;
}
acciones['tareas-atras'] = (el) => {
  const v = el.dataset.v, hoy = clave(), q = semanaQueToca(hoy), l = D.gruposTareas().atrasadas.map((t) => ({ id: t.id, para: t.para, sem: t.sem })); vibrar(12);
  for (const x of l) D.cambiarTarea(x.id, (t) => { delete t.para; delete t.sem; if (v === 'hoy') t.para = hoy; if (v === 'sem') t.sem = q.sem; });
  aviso(v === 'hoy' ? 'Pasan a hoy.' : v === 'sem' ? q.nombre + '.' : 'Se quedan sin fecha.', { boton: 'Deshacer', alPulsar: () => l.forEach((x) => D.cambiarTarea(x.id, (t) => { delete t.para; delete t.sem; if (x.para) t.para = x.para; if (x.sem) t.sem = x.sem; })) });
};
/** Qué se ha entendido de lo que escribes, antes de guardarlo. */
function leido(txt) { if (!txt.trim()) return ''; const r = D.entender(txt), m = []; if (r.fecha) m.push('Para ' + diaTxt(r.fecha)); else if (r.sem) m.push(cuandoTxt({ sem: r.sem }, clave())); if (r.rama) m.push(esc(D.nombreRama(r.rama))); return m.join(' · '); }
entradas['tarea-nueva'] = (el) => { guardarBorrador('tarea', el.value); pintarPronto(); };
envios['tarea-nueva'] = () => {
  const c = document.getElementById('tn'), txt = c.value.trim(); if (!txt) { c.focus(); return; } const r = D.entender(txt);
  D.guardarTarea({ t: mayus(r.texto || txt) + (r.hora ? ' (' + r.hora + ')' : ''), rama: r.rama || null, para: r.fecha || null, ...(r.sem ? { sem: r.sem } : {}) }); guardarBorrador('tarea', ''); c.value = ''; vibrar(12); pintarPronto();
};

// ---------- frentes ----------
const proximaDe = (id) => { const hoy = clave(); return D.eventos(hoy, sumarDias(hoy, 60)).find((e) => e.rama === id && !e.hecho && e.fin > Date.now()); };
export function tarjetaRama(r, min) {
  const p = pendientes(D.gruposTareas(r.id)).length, e = proximaDe(r.id), m = [p ? plural(p, 'tarea', 'tareas') : '', min ? F.minTxt(min) + ' esta semana' : ''].filter(Boolean);
  return `<li class="fr" data-clave="r-${esc(r.id)}"><button class="fr-b" data-a="ir" data-ruta="frente" data-id="${esc(r.id)}"><b class="f16">${esc(r.nombre)}</b>${r.nota ? `<span class="fr-n">${esc(r.nota)}</span>` : ''}${e ? `<span class="nota">${mayus(diaTxt(e.dia))}${e.todoDia ? '' : ' a las ' + e.hora}: ${esc(e.titulo)}</span>` : ''}${m.length || r.parte !== 'raices' ? `<span class="nota">${m.join(' · ') || 'Sin tareas pendientes'}</span>` : ''}</button>
    ${r.chat ? `<a class="btn-ic" href="${esc(r.chat)}" target="_blank" rel="noopener" aria-label="Abrir el chat de ${esc(r.nombre)}">${ic('chat')}</a>` : `<button class="btn-ic llano" data-a="fr-chat" data-id="${esc(r.id)}" aria-label="Poner el chat de ${esc(r.nombre)}">${ic('enlace')}</button>`}</li>`;
}
/** Los cerrados, por si vuelven. */
export const cerradosHtml = (l, titulo = 'Cerrados') => (l.length ? `<details class="plegado"><summary>${titulo} (${l.length})</summary><ul class="col g6">${l.map((r) => `<li class="fila"><span class="grow f15 soft corta">${esc(r.nombre)}</span><button class="btn btn-peq" data-a="rama-abrir" data-id="${esc(r.id)}">Reabrir</button><button class="btn-ic llano" data-a="rama-borrar" data-id="${esc(r.id)}" aria-label="Borrar ${esc(r.nombre)}">${ic('basura', 18)}</button></li>`).join('')}</ul></details>` : '');
function frentesHtml() {
  const l = D.frentes(), min = D.resumenFoco().ramas;
  return `${bandejaHtml(Hoja.avisosBandeja())}${l.length ? `<ul class="frs">${l.map((r) => tarjetaRama(r, min[r.id])).join('')}</ul>` : vacio('capas', 'Lo que llevas a la vez', 'Un frente es una asignatura, unas prácticas, un club… Cada uno tiene su chat de Claude, sus tareas, sus fechas y una nota de dónde lo dejaste.')}
    <form class="nueva" data-f="rama-nueva"><input id="rn" class="campo" data-e="rama-nueva" value="${esc(borrador('rama'))}" placeholder="${l.length ? 'Otro frente' : 'Estadística, Prácticas, Club…'}" aria-label="Nuevo frente" autocomplete="off" enterkeyhint="done"><button class="btn-ic on" type="submit" aria-label="Crear">${ic('mas')}</button></form>
    ${l.length ? `<button class="fila-b" data-a="bj-como">${ic('bandeja')}<span class="col grow g2"><b class="f15">Que tus chats manden cosas aquí</b><span class="nota">Tareas, fechas y novedades, sin copiar nada</span></span>${ic('sigue', 16)}</button>` : '<p class="pista">Puedes poner varios de una vez, separados por comas.</p>'}
    ${cerradosHtml(D.ramasCerradas().filter((r) => r.parte !== 'raices'))}`;
}
acciones['rama-abrir'] = (el) => { D.abrirRama(el.dataset.id); aviso(D.nombreRama(el.dataset.id) + ', abierto otra vez.'); };
acciones['rama-borrar'] = (el) => { const n = D.nombreRama(el.dataset.id); aviso(n + ', borrado.', { boton: 'Deshacer', ms: 9000, alPulsar: D.borrarRama(el.dataset.id) }); };
entradas['rama-nueva'] = (el) => guardarBorrador('rama', el.value);
envios['rama-nueva'] = () => { const c = document.getElementById('rn'), txt = c.value.trim(); if (!txt) { c.focus(); return; } const n = D.crearRamas(txt); guardarBorrador('rama', ''); c.value = ''; if (document.activeElement) document.activeElement.blur(); aviso(n.length ? (n.length === 1 ? n[0].nombre + ', creado.' : n.length + ' frentes creados.') : 'Ya lo tenías.'); pintarPronto(); };
