// Un frente, o un chat de Mente: su enlace, dónde lo dejaste, qué falta y qué fechas tiene.
import { pantallas, acciones, entradas, envios } from '../nucleo/pintar.js';
import { esc, clave, sumarDias, diaTxt, fechaCorta, haceTxt, mayus } from '../nucleo/util.js';
import { ic } from '../nucleo/iconos.js';
import { cabecera, cargando, hoja, cerrarHoja, aviso, copiar } from '../nucleo/ui.js';
import * as nav from '../nucleo/nav.js';
import * as D from '../datos.js';
import * as F from '../logica/foco.js';
import * as Foco from '../motor/foco.js';
import * as Hoja from '../motor/hoja.js';
import { resumenParaChat } from '../logica/bandeja.js';
import { lecturaTxt } from '../logica/lectura.js';
import { pendientes, cuandoTxt } from '../logica/tareas.js';
import { listaTareas } from './tareas.js';
import { filaEvento } from './calendario.js';
import { editarEvento } from './evento.js';
import { pedirEnlace } from './chat.js';
import { ponerNota } from './foco.js';
import { bandejaHtml } from './bandeja.js';

const fechasDe = (id) => { const hoy = clave(); return D.eventos(hoy, sumarDias(hoy, 90)).filter((e) => e.rama === id && !e.hecho && e.fin > Date.now()); };
const eId = () => (nav.ahora().p || {}).id;
const deMente = (id = eId()) => (D.rama(id) || {}).parte === 'raices', parteDe = (id) => (deMente(id) ? 'raices' : 'hojas'), hermanos = (id) => (deMente(id) ? D.chatsMente() : D.frentes());

pantallas.frente = {
  get parte() { return parteDe(); }, get padre() { return parteDe(); },
  html(p) {
    const r = D.rama(p.id); if (!r) return D.hayDatos() ? { ir: 'hojas', p: { id: 'frentes' } } : cabecera('Frente') + cargando('Abriendo', 'Traigo tus datos de la hoja.');
    const g = D.gruposTareas(r.id), pend = pendientes(g), hechas = g.hechas.slice(0, 20), todas = fechasDe(r.id), vistos = new Set(), fechas = todas.filter((e) => e.tipo === 'examen' || !vistos.has(e.titulo) && vistos.add(e.titulo)).slice(0, 5), min = D.resumenFoco().ramas[r.id] || 0, bj = Hoja.todosLosAvisos().filter((a) => a.rama === r.id);
    return `${cabecera(r.nombre, min ? F.minTxt(min) + ' de foco en los últimos siete días' : '', { derecha: `<button class="btn-ic" data-a="fr-menu" data-id="${esc(r.id)}" aria-label="Más opciones">${ic('puntos')}</button>` })}
    <div class="dos">${r.chat ? `<a class="btn btn-acc" href="${esc(r.chat)}" target="_blank" rel="noopener">${ic('chat', 18)}Abrir el chat</a>` : `<button class="btn btn-acc" data-a="fr-chat" data-id="${esc(r.id)}">${ic('enlace', 18)}Poner su chat</button>`}<button class="btn" data-a="fr-foco" data-id="${esc(r.id)}">${ic('play', 16)}Foco</button></div>
    ${bandejaHtml(bj)}
    <section class="seccion"><div class="sec-cab"><h2><label for="fr-n">Dónde lo dejé</label></h2>${r.nota && r.notaEn ? `<span class="pista">${mayus(haceTxt(r.notaEn))}</span>` : ''}</div><textarea id="fr-n" class="campo" rows="3" data-e="fr-nota" data-id="${esc(r.id)}" placeholder="Lo siguiente es… Me falta entender… He quedado en…">${esc(r.nota || '')}</textarea></section>
    <section class="seccion" style="gap:6px"><h2>${deMente() ? 'Retos y tareas' : 'Tareas'}</h2>${listaTareas(pend, { rama: false })}<form class="nueva" data-f="fr-tarea"><input id="ft" class="campo" placeholder="Añadir tarea" aria-label="Añadir tarea a ${esc(r.nombre)}" autocomplete="off" enterkeyhint="done"><button class="btn-ic on" type="submit" aria-label="Guardar la tarea">${ic('mas')}</button></form>${hechas.length ? `<details class="plegado"><summary>Hechas (${hechas.length})</summary>${listaTareas(hechas, { rama: false })}</details>` : ''}</section>
    <section class="seccion"><div class="sec-cab"><h2>Fechas</h2><button data-a="fr-fecha" data-id="${esc(r.id)}">Añadir</button></div>${fechas.length ? `<ul class="evs">${fechas.map((e) => filaEvento(e, { dia: true })).join('')}</ul>` : '<p class="nota">Ni exámenes ni reuniones a la vista.</p>'}</section>
    <button class="fila-b" data-a="fr-copia" data-id="${esc(r.id)}">${ic('copiar')}<span class="col grow g2"><b class="f15">Copiar cómo va y abrir el chat</b><span class="nota">${deMente() ? 'La nota, los retos, las fechas y lo que lees' : 'La nota, las tareas y las fechas'}, para no tener que explicarlo</span></span></button>
    <button class="fila-b" data-a="bj-como" data-id="${esc(r.id)}">${ic('bandeja')}<span class="col grow g2"><b class="f15">Que este chat mande cosas aquí</b><span class="nota">Se le pega un mensaje una vez</span></span></button>`;
  },
};

acciones['fr-chat'] = (el) => { const id = el.dataset.id || eId(), r = D.rama(id); pedirEnlace({ titulo: 'El chat de ' + r.nombre, valor: r.chat || '', parte: parteDe(id), guardar: (u) => D.cambiarRama(id, (x) => { if (u) x.chat = u; else delete x.chat; }) }); };
acciones['fr-foco'] = (el) => { const id = el.dataset.id; if (Foco.enFoco()) Foco.cambiar({ rama: id, tarea: null }); else Foco.empezar({ fase: 'foco', libre: false, rama: id, tarea: null }); nav.ir('hojas'); };
acciones['fr-fecha'] = (el) => editarEvento(null, { rama: el.dataset.id, fecha: clave(), tipo: 'estudio' });
entradas['fr-nota'] = (el) => ponerNota(el.dataset.id, el.value);
envios['fr-tarea'] = () => { const c = document.getElementById('ft'), t = c.value.trim(); if (!t) { c.focus(); return; } D.guardarTarea({ t: mayus(t), rama: eId(), para: null }); c.value = ''; };
acciones['fr-copia'] = async (el) => {
  const r = D.rama(el.dataset.id), g = D.gruposTareas(r.id), min = D.resumenFoco().ramas[r.id];
  const txt = resumenParaChat({ nombre: r.nombre, nota: r.nota, hoy: fechaCorta(Date.now()), tareas: pendientes(g).map((t) => { const c = cuandoTxt(t, clave()); return t.t + (c ? ' (' + c.toLowerCase() + ')' : ''); }), fechas: fechasDe(r.id).slice(0, 6).map((e) => e.titulo + ', ' + diaTxt(e.dia) + (e.todoDia ? '' : ' a las ' + e.hora)), minutos: min ? F.minTxt(min) : '', lectura: deMente(r.id) && D.lee() ? lecturaTxt({ libro: D.leyendo(), objetivo: D.objetivoLectura(), va: D.lectura(), luego: D.libros().filter((b) => !b.acabado && !b.empezado) }) : '' });
  if (!(await copiar(txt))) { aviso('El móvil no me ha dejado copiar.'); return; } aviso(r.chat ? 'Copiado. Pégalo en el chat.' : 'Copiado.'); if (r.chat) window.open(r.chat, '_blank', 'noopener');
};

acciones['fr-menu'] = (el) => { const id = el.dataset.id, r = D.rama(id), m = deMente(id); hoja(`<form data-f="fr-nombre" class="col" style="gap:14px"><h2 class="t2">${m ? 'Cambiar este chat' : 'Cambiar el frente'}</h2><input class="campo" id="fr-nom" value="${esc(r.nombre)}" aria-label="Nombre" autocomplete="off" enterkeyhint="done"><button class="btn btn-acc" type="submit">Guardar</button></form>
  <button class="fila-b" data-a="fr-chat">${ic('enlace')}<span class="grow f15 s6">${r.chat ? 'Cambiar el enlace' : 'Poner su enlace'}</span></button>${hermanos(id)[0].id === id ? '' : `<button class="fila-b" data-a="fr-primero">${ic('arriba')}<span class="grow f15 s6">Ponerlo el primero</span></button>`}<button class="fila-b" data-a="fr-borrar">${ic('soltar')}<span class="col grow g2"><b class="f15">${m ? 'Quitar este chat' : 'Cerrar este frente'}</b><span class="nota">Sus tareas y fechas se quedan, y lo puedes reabrir</span></span></button>`, { parte: parteDe(id) }); };
envios['fr-nombre'] = async () => { const id = eId(), n = document.getElementById('fr-nom').value.trim(); await cerrarHoja(); if (n) D.cambiarRama(id, (r) => { r.nombre = n; }); };
acciones['fr-primero'] = async () => { const id = eId(); await cerrarHoja(); D.cambiarRamas((l) => [...l.filter((r) => r.id === id), ...l.filter((r) => r.id !== id)]); aviso('Sale el primero.'); };
acciones['fr-borrar'] = async () => { const id = eId(), n = D.nombreRama(id), m = deMente(id); await cerrarHoja(); await nav.atras(parteDe(id)); aviso(n + (m ? ', fuera de Mente.' : ', cerrado.'), { boton: 'Deshacer', ms: 9000, alPulsar: D.cerrarRama(id) }); };
