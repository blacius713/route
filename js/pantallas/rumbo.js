// Rumbo: hacia dónde vas, qué te puede frenar y qué harás. Y la charla de la semana con Claude, con su principio y su final.
import { pantallas, acciones, entradas, envios, pintarPronto } from '../nucleo/pintar.js';
import { esc, clave, sumarDias, diaTxt, haceTxt, mayus, plural, entre, DIA1, diaSemana } from '../nucleo/util.js';
import { NOMBRE } from '../nucleo/config.js';
import { ic } from '../nucleo/iconos.js';
import { cabecera, cargando, hoja, rehoja, cerrarHoja, aviso, copiar, vibrar, interruptor, contador } from '../nucleo/ui.js';
import { recuerda, recordar, borrador, guardarBorrador } from '../nucleo/memoria.js';
import * as nav from '../nucleo/nav.js';
import * as D from '../datos.js';
import { PRACTICAS, ORDEN } from '../logica/practicas.js';
import { urgente } from '../logica/dudas.js';
import { COLUMNAS, PESTANA } from '../logica/bandeja.js';
import { BASTAN, FRENOS, abiertas, cerradas, tocaMirar, vaAhora, vaPractica, practicaTxt, previsto, mensajeCharla, instruccionesCharla, prontoTxt, muyHablada } from '../logica/rumbo.js';
import { pedirEnlace } from './chat.js';
import { ayuda } from './raices.js';

const VA = [['bien', 'Avanza'], ['atasco', 'Se ha atascado']];
const chipsVa = (r) => { const v = vaAhora(r); return `<div class="fila envuelve ru-va" style="gap:8px">${VA.map(([k, t]) => `<button class="chip ${v === k ? 'on' : ''}" aria-pressed="${v === k}" data-a="ru-va" data-id="${esc(r.id)}" data-v="${k}">${t}</button>`).join('')}</div>`; };
const pie = (r) => (r.plan ? (r.freno ? `<b>Si ${esc(r.freno.charAt(0).toLowerCase() + r.freno.slice(1).replace(/[.\s]+$/, ''))}:</b> ` : '') + esc(r.plan) : 'Le falta un plan por si algo la frena');
/** Una expectativa en la lista, con su «si pasa, haré». Si toca, pregunta cómo va. */
const fila = (r, pregunta) => `<li data-clave="ru-${esc(r.id)}"><button class="rz-d" data-a="ir" data-ruta="rumbo" data-id="${esc(r.id)}"><span class="col grow g2"><span class="rz-t s6">${esc(r.t)}</span><small>${r.para ? mayus(diaTxt(r.para)) + ' · ' : ''}${pie(r)}</small></span>${ic('sigue', 16)}</button>${pregunta ? chipsVa(r) : ''}</li>`;

/** En Mente: lo que esperas y la puerta de la charla. */
export function rumboHtml() {
  const l = abiertas(D.rumbo()), hoy = clave(), ch = D.charla(), fuera = cerradas(D.rumbo());
  return `<section class="seccion" data-clave="rumbo"><div class="sec-cab"><h2>Hacia dónde vas</h2>${l.length ? '<button data-a="ru-nueva">Añadir</button>' : ''}</div>
    ${l.length ? `<ul class="rz-l">${l.map((r) => fila(r, tocaMirar(r, hoy))).join('')}</ul>` : `<button class="fila-b" data-a="ru-nueva">${ic('bandera')}<span class="col grow g2"><b class="f15">¿Qué esperas de los próximos meses?</b><span class="nota">Lo que quieres, lo que te puede frenar y qué harás si pasa</span></span>${ic('sigue', 16)}</button>`}
    <button class="fila-b" data-a="ir" data-ruta="charla">${ic('chat')}<span class="col grow g2"><b class="f15">La charla de la semana</b><span class="nota">${ch.en ? 'La última, ' + haceTxt(ch.en) : 'Pensarlo con Claude: un cuarto de hora y tres decisiones'}</span></span>${ic('sigue', 16)}</button>
    ${fuera.length ? `<details class="plegado"><summary>Cerradas (${fuera.length})</summary><ul class="rz-l">${fuera.slice(0, 30).map((r) => `<li><button class="rz-d" data-a="ir" data-ruta="rumbo" data-id="${esc(r.id)}"><span class="col grow g2"><span class="rz-t">${esc(r.t)}</span><small>${r.lograda ? 'Conseguida' : 'La dejaste'} ${haceTxt(r.cerrada)}</small></span>${ic('sigue', 16)}</button></li>`).join('')}</ul></details>` : ''}</section>`;
}
/** En el repaso de la semana: cómo va cada una. */
export const rumboSemana = () => { const l = abiertas(D.rumbo()); return l.length ? `<section class="seccion" data-clave="rumbo"><h2>¿Cómo va lo que esperas?</h2><ul class="rz-l p-raices">${l.map((r) => fila(r, true)).join('')}</ul></section>` : ''; };

acciones['ru-nueva'] = () => { const n = abiertas(D.rumbo()).length; hoja(`<form data-f="ru-nueva" class="col" style="gap:14px"><h2 class="t2">¿Qué esperas?</h2><p class="nota f15">${n >= BASTAN ? `Ya tienes ${n}. Con tres a la vez suele bastar para que alguna avance.` : 'Algo que quieras y que veas posible en los próximos meses.'}</p><textarea class="campo" id="ru-t0" rows="2" placeholder="Aprobar Estadística a la primera" aria-label="Qué esperas" autofocus></textarea><button class="btn btn-acc" type="submit">Seguir</button></form>`, { parte: 'raices' }); };
envios['ru-nueva'] = async () => { const c = document.getElementById('ru-t0'), t = c.value.trim(); if (!t) { c.focus(); return; } const id = D.crearExpectativa({ t: mayus(t) }); vibrar(12); await cerrarHoja(); nav.ir('rumbo', { id }); };

const actual = () => D.expectativa((nav.ahora().p || {}).id);
const campo = (r, k, p, ej, abajo = '') => `<section class="seccion" data-clave="ru-${k}"><h2><label for="ru-${k}">${p}</label></h2><textarea id="ru-${k}" class="campo" rows="2" data-e="ru-campo" data-k="${k}" placeholder="${esc(ej)}">${esc(r[k] || '')}</textarea>${abajo}</section>`;
pantallas.rumbo = {
  parte: 'raices', padre: 'raices',
  html(p) {
    const r = D.expectativa(p.id); if (!r) return D.hayDatos() ? { ir: 'raices' } : cabecera('Rumbo') + cargando('Abriendo', 'Traigo tus datos de la hoja.');
    const l = D.dudasAbiertas().slice(0, 4), v = vaAhora(r), que = `<label class="chip otra ${r.para ? 'on' : ''}">${ic('calendario', 16)}${r.para ? mayus(diaTxt(r.para)) : 'Poner fecha'}<input type="date" value="${r.para || ''}" data-c="ru-para" aria-label="Para cuándo"></label>`;
    return `${cabecera(r.cerrada ? (r.lograda ? 'Conseguida' : 'La dejaste') : 'Lo que esperas', mayus(haceTxt(r.cerrada || r.creada)), { derecha: `<button class="btn-ic" data-a="ru-menu" aria-label="Más opciones">${ic('puntos')}</button>` })}
    <section class="col" style="gap:10px"><textarea id="ru-t" class="campo ru-t" rows="1" data-e="ru-campo" data-k="t" aria-label="Lo que esperas">${esc(r.t)}</textarea><div class="fila">${que}${r.para ? '<button class="btn-llano" data-a="ru-sinfecha">Quitar la fecha</button>' : ''}</div></section>
    ${v === 'atasco' && !r.cerrada ? `<section class="tarjeta luz" data-clave="atasco"><h2 class="f16 s6">¿Qué la ha frenado?</h2><div class="fila envuelve" style="gap:8px">${Object.entries(FRENOS).map(([k, t]) => `<button class="chip ${r.porque === k ? 'on' : ''}" aria-pressed="${r.porque === k}" data-a="ru-porque" data-v="${k}">${t}</button>`).join('')}<button class="chip" data-a="ru-cierra" data-v="">Ya no me importa</button></div>${r.porque === 'demasiado' ? '<p class="nota f15">Hazla más pequeña arriba: ¿qué versión te cabe esta semana?</p>' : r.porque === 'cruzo' ? '<p class="nota f15">Escribe aquí debajo qué se cruzó y qué harás la próxima vez.</p>' : ''}</section>` : ''}
    ${campo(r, 'nota', '¿En qué lo notarías?', 'Salgo del examen sabiendo que lo he dado todo')}
    ${campo(r, 'freno', '¿Qué te puede frenar?', 'Me quedo en blanco. Lo dejo para el último día', l.length && !r.freno ? `<div class="col g6"><span class="pista">O una duda que ya tienes:</span><div class="fila envuelve" style="gap:8px">${l.map((d) => `<button class="chip ru-duda" data-a="ru-duda" data-id="${esc(d.id)}"><span class="corta">${esc(d.texto)}</span></button>`).join('')}</div></div>` : '')}
    ${campo(r, 'plan', 'Y si pasa, ¿qué harás?', 'Paso al ejercicio siguiente y vuelvo en diez minutos', '<p class="pista">Cuanto más concreto, más fácil que ocurra: qué harás, dónde y en qué momento.</p>')}
    ${urgente([r.t, r.freno, r.plan].join(' ')) ? ayuda() : ''}
    ${r.cerrada ? '<button class="btn" data-a="ru-reabre">Volver a abrirla</button>' : `<section class="seccion"><h2>¿Cómo va?</h2>${chipsVa(r)}</section><div class="dos"><button class="btn btn-peq" data-a="ru-cierra" data-v="1">${ic('bien', 17)}Conseguida</button><button class="btn btn-peq btn-acc" data-a="volver">Listo</button></div>`}`;
  },
};
entradas['ru-campo'] = (el) => { const r = actual(), k = el.dataset.k; if (!r || (k === 't' && !el.value.trim())) return; D.cambiarExpectativa(r.id, (x) => { x[k] = el.value; }); };
entradas['ru-para'] = (el) => D.cambiarExpectativa(actual().id, (x) => { if (el.value) x.para = el.value; else delete x.para; });
acciones['ru-sinfecha'] = () => D.cambiarExpectativa(actual().id, (x) => { delete x.para; });
acciones['ru-duda'] = (el) => { const d = D.duda(el.dataset.id); if (d) D.cambiarExpectativa(actual().id, (x) => { x.freno = d.texto; x.duda = d.id; }); };
acciones['ru-va'] = (el) => {
  const { id, v } = el.dataset; D.cambiarExpectativa(id, (x) => { x.va = v; x.vaEn = Date.now(); delete x.porque; }); vibrar(10); if (v === 'bien') aviso('Apuntado. Te pregunto en una semana.'); else if (nav.ahora().ruta !== 'rumbo') nav.ir('rumbo', { id }); else scrollTo({ top: 0, behavior: 'smooth' });
};
acciones['ru-porque'] = (el) => { const v = el.dataset.v; D.cambiarExpectativa(actual().id, (x) => { x.porque = v; }); vibrar(6); setTimeout(() => { const c = document.getElementById(v === 'demasiado' ? 'ru-t' : 'ru-freno'); if (c) c.focus(); }, 60); };
acciones['ru-cierra'] = async (el) => { const id = actual().id, si = !!el.dataset.v, antes = D.expectativa(id); D.cambiarExpectativa(id, (x) => { x.cerrada = Date.now(); if (si) x.lograda = 1; }); vibrar(si ? [12, 60, 18] : 10); await nav.atras('raices'); aviso(si ? 'Conseguida. Enhorabuena.' : 'Fuera de tu rumbo. Dejar algo también es decidir.', { boton: 'Deshacer', alPulsar: () => D.cambiarExpectativa(id, (x) => { delete x.cerrada; if (!antes.lograda) delete x.lograda; }) }); };
acciones['ru-reabre'] = () => { D.cambiarExpectativa(actual().id, (x) => { delete x.cerrada; delete x.lograda; x.vaEn = Date.now(); delete x.va; }); aviso('Otra vez en marcha.'); };
acciones['ru-menu'] = () => { const r = actual(); hoja(`<h2 class="t2">${esc(r.t)}</h2>${r.cerrada ? '' : '<button class="btn" data-a="ru-deja">Ya no la quiero</button>'}<button class="btn btn-mal" data-a="ru-borra">${ic('basura', 17)}Borrarla</button>`, { parte: 'raices' }); };
acciones['ru-deja'] = async (el) => { await cerrarHoja(); el.dataset.v = ''; acciones['ru-cierra'](el); };
acciones['ru-borra'] = async () => { const id = actual().id; await cerrarHoja(); await nav.atras('raices'); aviso('Borrada.', { boton: 'Deshacer', alPulsar: D.borrarExpectativa(id) }); };

// ---------- el objetivo de práctica ----------
/** Bajo la práctica del día: los siete días de esta semana y lo que te propusiste. */
export function objetivoHtml() {
  const o = D.practicaPuesta(), v = vaPractica(o, D.diasMedita()); if (!v) return `<button class="btn-llano centro" data-a="ru-practica">Ponerte un objetivo de práctica</button>`;
  return `<button class="ru-obj" data-a="ru-practica" aria-label="Tu objetivo: ${esc(practicaTxt(o))}. Llevas ${v.hechos} de ${v.de}. Cambiarlo"><span class="ru-dias" aria-hidden="true">${v.dias.map((d) => `<i class="${d.si ? 'si' : ''} ${d.hoy ? 'hoy' : ''}">${DIA1[diaSemana(d.k)]}</i>`).join('')}</span><span class="nota">${v.cumplido ? 'Objetivo de la semana, hecho' : `${v.hechos} de ${plural(v.de, 'día', 'días')}`}</span></button>`;
}
let s = null; // lo que se está eligiendo en la hoja del objetivo
const objetivo = () => `<h2 class="t2">Tu objetivo de práctica</h2><p class="nota f15">Que sea fácil de cumplir. Cuenta hacerlo, da igual cómo te salga ese día.</p>
  <div class="fila envuelve" style="gap:8px">${ORDEN.map((k) => `<button class="chip ${s.tipo === k ? 'on' : ''}" aria-pressed="${s.tipo === k}" data-a="ru-p" data-k="tipo" data-v="${k}">${ic(PRACTICAS[k].icono, 16)}${PRACTICAS[k].nombre}</button>`).join('')}</div>
  <div class="fila envuelve" style="gap:8px" role="group" aria-label="Minutos">${PRACTICAS[s.tipo].minutos.map((m) => `<button class="chip ${s.min === m ? 'on' : ''}" aria-pressed="${s.min === m}" data-a="ru-p" data-k="min" data-v="${m}">${m} min</button>`).join('')}</div>
  <div class="fila entre"><span class="f15">Días por semana</span>${contador('ru-dias', s.dias, { nombre: 'días', ancho: '170px' })}</div>
  <label class="col g6"><span class="f15">¿Pegado a qué momento?</span><input class="campo" id="ru-cuando" data-e="ru-cuando" value="${esc(s.cuando)}" placeholder="Después de lavarme los dientes" autocomplete="off" enterkeyhint="done"></label>
  <button class="btn btn-acc" data-a="ru-p-si">Guardar</button>${D.practicaPuesta() ? '<button class="btn-llano centro" data-a="ru-p-no">Quitar el objetivo</button>' : ''}`;
acciones['ru-practica'] = () => { s = { tipo: 'atencion', min: 5, dias: 3, cuando: '', ...(D.practicaPuesta() || {}) }; hoja(objetivo(), { parte: 'raices' }); };
acciones['ru-p'] = (el) => { const k = el.dataset.k, v = el.dataset.v; s[k] = k === 'min' ? +v : v; const m = PRACTICAS[s.tipo].minutos; if (!m.includes(s.min)) s.min = m[Math.min(1, m.length - 1)]; vibrar(6); rehoja(objetivo()); };
acciones['ru-dias'] = (el) => { s.dias = entre(s.dias + +el.dataset.d, 1, 7); vibrar(6); rehoja(objetivo()); };
entradas['ru-cuando'] = (el) => { s.cuando = el.value; };
acciones['ru-p-si'] = async () => { D.ponerPractica({ ...s, cuando: s.cuando.trim(), desde: clave() }); vibrar(12); await cerrarHoja(); aviso('Objetivo puesto.'); };
acciones['ru-p-no'] = async () => { await cerrarHoja(); aviso('Sin objetivo.', { boton: 'Deshacer', alPulsar: D.ponerPractica(null) }); };

// ---------- la charla de la semana ----------
const eleccion = () => ({ rumbo: true, semana: true, dudas: [], ...(recuerda('charla') || {}) });
const elige = (f) => { const e = eleccion(); f(e); recordar('charla', e); pintarPronto(); };
function loQueLlevas() {
  const e = eleccion(), hoy = clave(), pr = D.practicaPuesta(), lineas = previsto({ eventos: D.eventos(sumarDias(hoy, -6), hoy), foco: D.diasFoco(), medita: D.diasMedita(), tareas: D.tareas(), practica: pr, lectura: { obj: D.objetivoLectura(), items: D.ratosLeer() } }, hoy), dudas = D.dudasAbiertas().filter((d) => e.dudas.includes(d.id)), rumbo = abiertas(D.rumbo());
  return { e, lineas, rumbo, dudas, texto: mensajeCharla({ rumbo: e.rumbo ? rumbo : [], lineas: e.semana ? lineas : [], practica: e.semana ? pr : null, dudas, nota: borrador('charla') }, hoy) };
}
const paso = (n, t, b) => `<li><i>${n}</i><div class="col grow" style="gap:8px"><p class="f15">${t}</p>${b}</div></li>`;
/** Se monta una vez: un proyecto aparte, para que no se mezcle con los entrenos ni con las clases. */
function montar(chat) {
  return `<ol class="ch-pasos">${paso(1, `En claude.ai, crea un proyecto y llámalo ${NOMBRE.raices}. Va aparte del chat de entrenos: cada uno, con sus instrucciones y su memoria.`, `<a class="btn btn-peq" href="https://claude.ai/projects" target="_blank" rel="noopener">${ic('enlace', 17)}Abrir Claude</a>`)}
    ${paso(2, 'Pega esto en las instrucciones del proyecto.', `<button class="btn btn-peq" data-a="ch-instrucciones">${ic('copiar', 17)}Copiar las instrucciones</button>`)}
    ${paso(3, 'Guarda aquí el enlace del proyecto.', `<button class="btn btn-peq ${chat ? '' : 'btn-neon'}" data-a="ch-enlace">${ic('enlace', 17)}${chat ? 'Cambiar el enlace' : 'Poner el enlace'}</button>`)}</ol>
    <p class="nota">Dos ajustes que merecen la pena antes de contarle nada: en la privacidad de Claude, quita que usen tus chats para mejorar sus modelos; y en la memoria del proyecto, quita que use la de tu cuenta.</p>`;
}
pantallas.charla = {
  parte: 'raices', padre: 'raices',
  html() {
    const chat = D.ajustes().chatRaices, q = loQueLlevas(), ch = D.charla(), pronto = prontoTxt(ch.en), abiertas = D.dudasAbiertas(), nota = borrador('charla'), sw = (k, t, p) => interruptor('ch-sw', q.e[k], t, p, `data-k="${k}"`);
    return `${cabecera('La charla de la semana', 'Un cuarto de hora, una vez por semana')}
    ${urgente([nota, ...q.dudas.map((d) => d.texto)].join(' ')) ? ayuda() : ''}
    ${chat ? '' : `<section class="tarjeta luz" data-clave="montar"><h2 class="f16 s6">Montarla, una sola vez</h2>${montar('')}</section>`}
    ${pronto ? `<p class="nota f15">${pronto} Si es por lo mismo, prueba antes a escribirlo en ${NOMBRE.raices} y dejarlo reposar.</p>` : ''}
    <section class="seccion" data-clave="lleva"><h2>Qué le cuentas</h2><div class="grupo ch-sw">${q.rumbo.length ? sw('rumbo', 'Lo que esperas', plural(q.rumbo.length, 'cosa', 'cosas') + ', con su freno y su plan') : ''}${sw('semana', 'Lo previsto y lo hecho', q.lineas.map((l) => `${l.txt}: ${l.hecho} de ${l.de}`).join('<br>') || 'Esta semana no habías puesto nada en el calendario')}</div></section>
    ${abiertas.length ? `<section class="seccion" data-clave="dudas"><h2>Tus dudas</h2><p class="nota">Solo van las que marques. Con una o dos hay de sobra.</p><div class="grupo ch-sw">${abiertas.slice(0, 12).map((d) => interruptor('ch-duda', q.e.dudas.includes(d.id), esc(d.texto), muyHablada(d) ? `Ya la has hablado ${d.charlas} veces. Quizá le falte un paso o una persona, no otra respuesta` : d.charlas ? 'Ya la has hablado una vez' : '', `data-id="${esc(d.id)}"`)).join('')}</div></section>` : ''}
    <section class="seccion"><h2><label for="ch-n">¿Algo más?</label></h2><textarea id="ch-n" class="campo" rows="2" data-e="ch-nota" placeholder="Lo que haya cambiado, lo que te pesa, lo que quieres decidir">${esc(nota)}</textarea></section>
    <details class="plegado" data-clave="ver"><summary>Ver lo que se copia</summary><p class="ch-ver">${esc(q.texto)}</p></details>
    <button class="btn btn-acc" data-a="ch-copia">${ic('copiar', 17)}${chat ? 'Copiar y abrir el chat' : 'Copiar'}</button>
    <p class="nota">Cuando acabéis, dile <b class="soft">«manda esto a Route»</b> y vuelve: lo que hayas decidido te espera en ${NOMBRE.raices}.</p>
    <details class="plegado"><summary>Para qué sirve y para qué no</summary><ul class="ch-no"><li>Sirve para ordenar: qué quieres, qué te frena y qué vas a hacer esta semana.</li><li>No sirve para calmarte preguntando lo mismo. Alivia un rato y la duda suele volver.</li><li>Si hay otra persona en medio, Claude solo oye tu versión.</li><li>Si llevas más de dos semanas mal, duermes o comes peor, o no puedes con el día a día, háblalo con alguien: tu médico o el servicio de psicología de tu universidad. El <a href="tel:024">024</a> atiende gratis a cualquier hora.</li></ul></details>
    ${chat ? `<details class="plegado"><summary>Cómo está montada</summary>${montar(chat)}</details>` : ''}`;
  },
};
acciones['ch-sw'] = (el) => { vibrar(6); elige((e) => { e[el.dataset.k] = !e[el.dataset.k]; }); };
acciones['ch-duda'] = (el) => { const id = el.dataset.id; vibrar(6); elige((e) => { e.dudas = e.dudas.includes(id) ? e.dudas.filter((x) => x !== id) : [...e.dudas, id]; }); };
entradas['ch-nota'] = (el) => { guardarBorrador('charla', el.value); pintarPronto(); };
acciones['ch-instrucciones'] = async () => aviso((await copiar(instruccionesCharla(D.elAlmacen().estado.hoja, COLUMNAS, PESTANA))) ? 'Copiadas. Pégalas en las instrucciones del proyecto.' : 'El móvil no me ha dejado copiar.');
acciones['ch-enlace'] = () => pedirEnlace({ titulo: 'El proyecto ' + NOMBRE.raices, valor: D.ajustes().chatRaices, parte: 'raices', tipo: 'project', guardar: (u) => D.ajustar('chatRaices', u) });
acciones['ch-copia'] = async () => {
  const q = loQueLlevas(), chat = D.ajustes().chatRaices; if (!(await copiar(q.texto))) { aviso('El móvil no me ha dejado copiar.'); return; } D.apuntarCharla(q.dudas.map((d) => d.id)); guardarBorrador('charla', ''); recordar('charla', null); vibrar(12); pintarPronto();
  aviso(chat ? 'Copiado. Pégalo en un chat nuevo del proyecto.' : 'Copiado.'); if (chat) window.open(chat, '_blank', 'noopener');
};
