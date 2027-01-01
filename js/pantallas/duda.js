// Una duda: qué hacer con ella, pregunta a pregunta, y cómo quedó.
import { pantallas, acciones, entradas, envios, pintar } from '../nucleo/pintar.js';
import { esc, clave, sumarDias, diaTxt, haceTxt, mayus, horaDe, minDe } from '../nucleo/util.js';
import { ic } from '../nucleo/iconos.js';
import { cabecera, cargando, hoja, cerrarHoja, aviso, copiar, vibrar } from '../nucleo/ui.js';
import { recuerda, recordar } from '../nucleo/memoria.js';
import * as nav from '../nucleo/nav.js';
import * as D from '../datos.js';
import { VIAS, PASOS, APARCAR, estadoDe, urgente, paraClaude } from '../logica/dudas.js';
import { cuandoTxt, semanaQueToca } from '../logica/tareas.js';
import { elegirDiaHtml, listaTareas } from './tareas.js';
import { filaEvento } from './calendario.js';
import { ayuda, soltar, aparcar, siPaso } from './raices.js';

const pasosDe = (d) => [...(PASOS[d.via] || []), ...(d.via === 'desmontar' ? [{ k: 'revisar', p: '¿Cuándo sabrás si ha pasado?', tipo: 'revisar' }] : [])];
const cerrada = (d) => ['tratada', 'soltada'].includes(estadoDe(d));
const actual = () => D.duda((nav.ahora().p || {}).id);
/** Por qué pregunta va, o −1 si aún está por decidir. */
const pasoDe = (d) => { const x = recuerda('dudaPaso'); return x && x.id === d.id && PASOS[d.via] && !cerrada(d) ? Math.min(x.n, pasosDe(d).length - 1) : -1; };
const irPaso = (d, n) => { recordar('dudaPaso', n < 0 ? null : { id: d.id, n }); pintar(); scrollTo(0, 0); const t = document.getElementById('du-n'); if (t) t.focus(); };
const lleno = (d, s) => (s.tipo === 'prob' ? d.prob != null : s.tipo === 'revisar' ? !!d.revisar : s.tipo === 'cuando' ? !!(d.plan && (d.plan.dia || d.plan.sem)) : !!((d.notas || {})[s.k] || '').trim());
const planTxt = (p) => (!p || (!p.dia && !p.sem) ? '' : (p.dia ? mayus(diaTxt(p.dia)) : cuandoTxt({ sem: p.sem }, clave())) + (p.dia && p.hora ? ' a las ' + p.hora : ''));
const menu = (d) => ({ derecha: `<button class="btn-ic" data-a="du-menu" aria-label="Más opciones">${ic('puntos')}</button>`, sub: d });
const cab = (t, sub) => cabecera(t, sub, menu());

function decidir(d) {
  const sigue = PASOS[d.via] ? pasosDe(d).findIndex((s) => !lleno(d, s)) : -1; return `${cab('Duda', mayus(haceTxt(d.creada)))}<p class="du-t">${esc(d.texto)}</p>${urgente(d.texto) ? ayuda() : ''}
    ${sigue > 0 ? `<button class="btn btn-acc" data-a="du-sigue" data-n="${sigue}">Seguir donde ibas: ${VIAS[d.via].nombre.toLowerCase()}</button>` : ''}
    <section class="seccion"><h2>${sigue > 0 ? 'O cambiar de camino' : '¿Qué quieres hacer con ella?'}</h2><div class="col" style="gap:8px">${Object.entries(VIAS).map(([k, v]) => `<button class="opcion" data-a="du-via" data-v="${k}">${ic(v.icono, 22)}<span class="col grow g2"><b class="f15">${v.nombre}</b><span class="nota">${v.para}</span></span></button>`).join('')}</div></section>
    <div class="dos"><button class="btn btn-peq" data-a="du-aparca">${ic('aparcar', 17)}Ahora no</button><button class="btn btn-peq" data-a="du-claude">${ic('chat', 17)}Con Claude</button></div>`;
}

function preguntar(d, n) {
  const l = pasosDe(d), s = l[n], v = (d.notas || {})[s.k] || '', hoy = clave(), fin = n === l.length - 1, si = lleno(d, s); let campo;
  if (s.tipo === 'prob') campo = `<output class="disp du-prob" for="du-n">${d.prob == null ? '–' : d.prob + ' %'}</output><div><input id="du-n" type="range" min="0" max="100" step="5" value="${d.prob ?? 50}" style="--p:${d.prob ?? 50}%" data-e="du-prob" aria-label="Probabilidad"><div class="fila entre pista"><span>Casi imposible</span><span>Casi seguro</span></div></div>`;
  else if (s.tipo === 'revisar') campo = `<p class="nota f15">Ese día te lo pregunto. Con el tiempo verás cuántas veces acierta el miedo.</p><div class="fila envuelve" style="gap:8px">${[[sumarDias(hoy, 7), 'En una semana'], [sumarDias(hoy, 30), 'En un mes']].map(([k, t]) => `<button class="chip ${d.revisar === k ? 'on' : ''}" aria-pressed="${d.revisar === k}" data-a="du-rev" data-v="${k}">${t}</button>`).join('')}<label class="chip otra ${d.revisar && ![7, 30].some((x) => sumarDias(hoy, x) === d.revisar) ? 'on' : ''}">${ic('calendario', 16)}${d.revisar && ![7, 30].some((x) => sumarDias(hoy, x) === d.revisar) ? mayus(diaTxt(d.revisar)) : 'Otro día'}<input type="date" min="${hoy}" value="${d.revisar || ''}" data-c="du-rev" aria-label="Elegir otro día"></label></div>`;
  else if (s.tipo === 'cuando') { const p = d.plan || {}, acc = ((d.notas || {}).accion || '').trim(); campo = `${acc ? `<p class="f16 soft">${esc(mayus(acc))}</p>` : ''}<div class="fila envuelve" style="gap:8px">${elegirDiaHtml('du-dia', p.dia || null, { sem: p.sem || '' })}</div>${p.dia ? `<div class="fila"><label class="nota grow" for="du-h">¿A una hora? Entonces va al calendario</label><input id="du-h" class="campo hora" type="time" value="${p.hora || ''}" data-c="du-hora"></div>` : ''}<p class="pista">Decidir de antemano cuándo y dónde hace mucho más fácil que ocurra.</p>`; }
  else campo = `<textarea id="du-n" class="campo" rows="4" data-e="du-nota" data-k="${s.k}" placeholder="${esc(s.ej || '')}" aria-label="${esc(s.p)}">${esc(v)}</textarea>`;
  return `${cab(VIAS[d.via].nombre, `Pregunta ${n + 1} de ${l.length}`)}<div class="du-pasos" aria-hidden="true">${l.map((x, i) => `<i class="${i === n ? 'ya' : i < n || lleno(d, x) ? 'on' : ''}"></i>`).join('')}</div>
    <p class="nota f15 du-cita">${esc(d.texto)}</p>${urgente(v) ? ayuda() : ''}<section class="col du-paso" data-clave="paso-${s.k}"><h2 class="du-p">${s.p}</h2>${campo}</section>
    <div class="dos"><button class="btn" data-a="du-paso" data-n="${n - 1}">${n ? 'Atrás' : 'Otro camino'}</button><button class="btn btn-acc" data-a="${fin ? 'du-fin' : 'du-paso'}" data-n="${n + 1}">${fin ? 'Terminar' : si ? 'Siguiente' : 'Saltar'}</button></div>`;
}

function comoQueda(d) {
  const n = d.notas || {}, v = VIAS[d.via] || VIAS.soltar, l = (PASOS[d.via] || []).filter((s) => s.tipo !== 'prob' && s.tipo !== 'cuando' && s.k !== 'cierre' && !(s.k === 'accion') && (n[s.k] || '').trim()), t = d.tarea && D.tareas().find((x) => x.id === d.tarea), ev = d.evento && d.plan && d.plan.dia && D.eventos(d.plan.dia, d.plan.dia).find((e) => e.id === d.evento), PASO = { no: 'y no pasó', parte: 'y pasó en parte', si: 'y pasó' };
  const suelta = estadoDe(d) === 'soltada', plan = d.via === 'resolver' && (t || ev || (n.accion || '').trim());
  return `${cab(v.hecho, mayus(haceTxt(d.tratada || d.creada)))}<p class="du-t">${esc(d.texto)}</p>
    ${(n.cierre || '').trim() ? `<section class="tarjeta luz"><h2 class="etiq">Cómo queda</h2><p class="du-c">${esc(n.cierre)}</p></section>` : ''}
    ${plan ? `<section class="seccion"><h2>El siguiente paso</h2>${ev ? `<ul class="evs">${filaEvento(ev, { dia: true })}</ul>` : t ? listaTareas([t]) : `<p class="parrafo">${esc(n.accion)}</p>`}</section>` : ''}
    ${d.prob != null ? `<section class="tarjeta"><p class="f15">Le diste un <b>${d.prob} %</b>${d.paso ? ' ' + PASO[d.paso] + '.' : d.revisar && d.revisar > clave() ? `. Te preguntaré ${diaTxt(d.revisar)}.` : '. ¿Ha pasado?'}</p>${d.paso || (d.revisar && d.revisar > clave()) ? '' : `<div class="tres">${[['no', 'No'], ['parte', 'En parte'], ['si', 'Sí']].map(([k, x]) => `<button class="btn btn-peq" data-a="du-pasado" data-v="${k}">${x}</button>`).join('')}</div>`}</section>` : ''}
    ${suelta ? `<button class="fila-b" data-a="ir" data-ruta="practica" data-id="rio">${ic('hoja')}<span class="col grow g2"><b class="f15">Hojas en el río</b><span class="nota">Si vuelve a dar vueltas, tres minutos mirando cómo se va</span></span>${ic('sigue', 16)}</button>` : ''}
    ${l.length ? `<section class="seccion"><h2>Lo que escribiste</h2><dl class="du-qa">${l.map((s) => `<div><dt>${s.p}</dt><dd>${esc(n[s.k])}</dd></div>`).join('')}</dl></section>` : ''}
    <div class="dos"><button class="btn btn-peq" data-a="du-abre">${ic('repetir', 17)}Volver a abrirla</button><button class="btn btn-peq" data-a="du-claude">${ic('chat', 17)}Con Claude</button></div>`;
}

pantallas.duda = {
  parte: 'raices', padre: 'raices',
  html(p) { const d = D.duda(p.id); if (!d) return D.hayDatos() ? { ir: 'raices' } : cabecera('Duda') + cargando('Abriendo', 'Traigo tus datos de la hoja.'); const n = pasoDe(d); return n >= 0 ? preguntar(d, n) : cerrada(d) ? comoQueda(d) : decidir(d); },
};

acciones['du-via'] = (el) => { const d = actual(), v = el.dataset.v; vibrar(10); if (v === 'soltar') { soltar(d.id); return; } D.cambiarDuda(d.id, (x) => { x.via = v; if (estadoDe(x) === 'aparcada') { x.estado = 'nueva'; delete x.revisar; } }); irPaso(D.duda(d.id), 0); };
acciones['du-sigue'] = acciones['du-paso'] = (el) => irPaso(actual(), +el.dataset.n);
entradas['du-nota'] = (el) => D.cambiarDuda(actual().id, (x) => { x.notas = { ...(x.notas || {}), [el.dataset.k]: el.value }; });
entradas['du-prob'] = (el) => D.cambiarDuda(actual().id, (x) => { x.prob = +el.value; });
acciones['du-rev'] = (el) => D.cambiarDuda(actual().id, (x) => { if (x.revisar === el.dataset.v) delete x.revisar; else x.revisar = el.dataset.v; });
entradas['du-rev'] = (el) => { if (el.value) D.cambiarDuda(actual().id, (x) => { x.revisar = el.value; }); };
const plan = (f) => D.cambiarDuda(actual().id, (x) => { const p = { ...(x.plan || {}) }; f(p); x.plan = p; });
acciones['du-dia'] = (el) => plan((p) => { const v = el.dataset.v; if (v === 'sem') { p.sem = p.sem ? null : semanaQueToca(clave()).sem; p.dia = null; } else { p.dia = p.dia === v ? null : v; p.sem = null; } });
entradas['du-dia'] = (el) => { if (el.value) plan((p) => { p.dia = el.value; p.sem = null; }); };
entradas['du-hora'] = (el) => plan((p) => { p.hora = el.value || null; });

acciones['du-fin'] = () => {
  const d = actual(), n = d.notas || {}, p = d.plan || {}, acc = mayus((n.accion || '').trim()).slice(0, 160), txt = d.via === 'resolver' ? planTxt(p) : ''; let { tarea = null, evento = null } = d; const hay = (l, id) => id && l().some((x) => x.id === id);
  if (d.via === 'resolver' && acc) { // con hora va al calendario; sin hora, a las tareas
    if (p.dia && p.hora) { evento = D.guardarEvento(evento, { titulo: acc, tipo: 'otro', fecha: p.dia, hora: p.hora, fin: horaDe(minDe(p.hora) + 30) }); if (hay(D.tareas, tarea)) D.borrarTarea(tarea); tarea = null; } else {
      const t = { t: acc, para: p.dia || null, ...(p.sem && !p.dia ? { sem: p.sem } : {}) }; if (hay(D.tareas, tarea)) D.cambiarTarea(tarea, (x) => { delete x.sem; Object.assign(x, t); }); else tarea = D.guardarTarea({ ...t, rama: null }); if (evento) { D.borrarEvento(evento); evento = null; }
    }
  }
  D.cambiarDuda(d.id, (x) => { x.estado = 'tratada'; x.tratada = Date.now(); if (x.via !== 'desmontar') delete x.revisar; if (tarea) x.tarea = tarea; else delete x.tarea; if (evento) x.evento = evento; else delete x.evento; if (txt) x.notas = { ...(x.notas || {}), cuando: txt }; });
  vibrar([12, 60, 18]); irPaso(d, -1); aviso(evento ? 'En el calendario: ' + txt.toLowerCase() + '.' : tarea ? 'Y ya está en tus tareas' + (txt ? ', para ' + txt.toLowerCase() : '') + '.' : VIAS[d.via].hecho + '.');
};
acciones['du-pasado'] = (el) => siPaso(actual().id, el.dataset.v);
acciones['du-abre'] = () => { const d = actual(); D.cambiarDuda(d.id, (x) => { x.estado = 'nueva'; delete x.tratada; delete x.paso; if (x.via === 'soltar') delete x.via; }); recordar('dudaPaso', null); aviso('Vuelve a estar por decidir.'); };
acciones['du-aparca'] = () => hoja(`<h2 class="t2">¿Hasta cuándo?</h2><p class="nota f15">Darle una cita concreta ayuda a no pensarla mientras tanto.</p><div class="col" style="gap:8px">${APARCAR().map(([t, k]) => `<button class="btn" data-a="du-hasta" data-v="${k}">${t}</button>`).join('')}</div>`, { parte: 'raices' });
acciones['du-hasta'] = async (el) => { const id = actual().id; await cerrarHoja(); await nav.atras('raices'); aparcar(id, el.dataset.v); };
/** El texto va por el portapapeles, no en el enlace: así no queda en ningún historial. */
acciones['du-claude'] = async () => { const bien = await copiar(paraClaude(actual())); if (!bien) { aviso('El móvil no me ha dejado copiar.'); return; } aviso('Copiado. Pégalo en Claude.'); window.open('https://claude.ai/new', '_blank', 'noopener'); };

acciones['du-menu'] = () => { const d = actual(); hoja(`<form data-f="du-texto" class="col" style="gap:14px"><h2 class="t2">Cambiar la duda</h2><textarea class="campo" id="du-x" rows="3" aria-label="Texto">${esc(d.texto)}</textarea><button class="btn btn-acc" type="submit">Guardar</button></form><button class="btn btn-mal btn-peq" data-a="du-borrar">${ic('basura', 17)}Borrarla</button>`, { parte: 'raices' }); };
envios['du-texto'] = async () => { const id = actual().id, t = document.getElementById('du-x').value.trim(); await cerrarHoja(); if (t) D.cambiarDuda(id, (x) => { x.texto = t; }); };
acciones['du-borrar'] = async () => { const id = actual().id; await cerrarHoja(); await nav.atras('raices'); aviso('Borrada.', { boton: 'Deshacer', alPulsar: D.borrarDuda(id) }); };
