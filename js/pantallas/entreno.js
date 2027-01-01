// El entreno en curso, pensado para usarlo con una mano entre serie y serie.
// Cada toque se guarda en el móvil en ese momento; a la hoja sube cuando dejas de tocar.
import { pantallas, acciones, entradas, envios, pintarPronto } from '../nucleo/pintar.js';
import { esc, hhmm, num, aNum, entre, plural, durTxt, reloj, fechaCorta, haceTxt, plano } from '../nucleo/util.js';
import { TIPOS } from '../nucleo/config.js';
import { ic } from '../nucleo/iconos.js';
import { aro, hoja, rehoja, cerrarHoja, confirmar, aviso, vibrar, medidor } from '../nucleo/ui.js';
import { quitarAviso } from '../nucleo/movil.js';
import { despertarAudio } from '../nucleo/sonido.js';
import * as nav from '../nucleo/nav.js';
import * as D from '../datos.js';
import * as E from '../logica/entreno.js';
import { descanso } from '../motor/descanso.js';
import { botonChat } from './chat.js';
import { etiquetar, masEtiqueta, etiquetasHtml, editarSerie, redondea } from './serie.js';

let ordenando = false, reciente = 0; // reciente: hora de la última serie guardada, para que entre con su animación
const cur = (w) => w.exercises[entre(w.idx || 0, 0, w.exercises.length - 1)];

// ---------- trozos de la pantalla ----------
function barra(w) {
  const d = descanso(w); if (!w.restEndsAt || (d.acabado && Date.now() - w.restEndsAt > 8 * 60000)) return '';
  return `<section class="desc ${d.queda ? '' : 'ya'}" data-clave="desc" aria-label="Descanso"><div class="desc-b" data-tic="barra" style="transform:scaleX(${d.queda / d.total})"></div>
    <span class="desc-t disp num" role="timer" data-tic="desc">${textoDescanso(w, d)}</span>${d.queda ? '<button class="chip" data-a="desc-mas" data-d="-15">−15</button><button class="chip" data-a="desc-mas" data-d="30">+30</button>' : ''}<button class="btn-ic llano" data-a="desc-fuera" aria-label="${d.queda ? 'Saltar el descanso' : 'Quitar'}">${ic(d.queda ? 'saltar' : 'x', 18)}</button></section>`;
}
const textoDescanso = (w, d) => (d.queda ? reloj(d.queda * 1000) : `A por ella<small>${reloj(Date.now() - w.restEndsAt + (w.restLen || 0) * 1000)} desde la última serie</small>`);

function tarjeta(w) {
  const ex = cur(w), d = D.borradorSerie(w, ex), prev = E.anteriores(D.sesiones(), ex.name, w.startedAt), h = prev[0], n = (ex.sets || []).length; let mejor = null;
  for (const x of prev) { const m = E.mejorSerie(x.ex); if (m && (!mejor || m.v > mejor.v)) mejor = m; }
  const misma = h && h.ex.sets[n], sig = w.exercises[(w.idx || 0) + 1], p = D.plan(), plan = p && p.type === w.type && p.objective && p.at < w.startedAt && p.at > (D.sesiones()[0] ? D.sesiones()[0].startedAt : 0) ? p.objective : '';
  return aro(`<div class="aro-dentro" style="padding:14px 16px 16px;gap:12px"><div class="fila entre"><button class="ej-nom" data-a="ej-nombre">${esc(ex.name)}${ic('lapiz', 15)}</button>${w.exercises.length > 1 ? `<button class="btn-ic llano" data-a="ej-quitar" aria-label="Quitar ${esc(ex.name)}">${ic('x', 18)}</button>` : ''}</div>
    ${plan && plano(plan).includes(plano(ex.name)) ? `<div class="objetivo"><span class="etiq">Objetivo de Claude</span><span>${esc(plan)}</span></div>` : ''}
    <div class="cajas"><div><span class="etiq">${h ? 'El ' + fechaCorta(h.s.startedAt) : 'La última vez'}</span><b>${h ? E.seriesTxt(h.ex) : 'Es la primera'}</b></div><div><span class="etiq">Tu mejor serie</span><b>${mejor ? num(mejor.kg, 2) + ' × ' + mejor.reps : '–'}</b></div></div>
    ${n ? `<div class="series">${ex.sets.map((s, i) => `<button class="serie ${s.at === reciente ? 'nueva' : ''}" data-clave="s${s.at || i}" data-a="serie-abrir" data-i="${i}" aria-label="Cambiar la serie ${i + 1}"><i>${i + 1}</i><b>${num(s.kg, 2)} kg × ${s.reps}</b><span class="nota corta">${esc(E.etiquetas(s.tags))}</span><span class="pista num">${s.at ? hhmm(s.at) : ''}</span></button>`).join('')}</div>` : ''}
    <div class="fila entre base-t"><b class="f15">Serie ${n + 1}</b>${misma ? `<span class="nota num">la otra vez, ${num(misma.kg, 2)} × ${misma.reps}</span>` : ''}</div>
    ${medidor('ser', 'kg', d.kg, 2.5, 'kilos')}${medidor('ser', 'reps', d.reps, 1, 'repeticiones')}${etiquetasHtml('ser', d.tags || {})}
    <button class="btn btn-acc guarda" data-a="serie-guardar">Guardar serie</button>
    ${n && sig ? `<button class="btn-llano centro" data-a="ej-elegir" data-i="${(w.idx || 0) + 1}">Siguiente: <b class="soft">${esc(sig.name)}</b></button>` : ''}</div>`, { radio: 26, borde: 2 });
}

function ejercicios(w) {
  return `<section class="seccion"><div class="sec-cab"><h2>Ejercicios</h2>${w.exercises.length > 1 ? `<button data-a="ej-ordenar">${ordenando ? 'Hecho' : 'Ordenar'}</button>` : ''}</div><div class="ejs">${w.exercises.map((e, i) => { const n = (e.sets || []).length, h = n ? null : E.anteriores(D.sesiones(), e.name, w.startedAt)[0];
    return `<div class="ej ${i === w.idx ? 'on' : ''}" data-clave="e-${esc(plano(e.name))}"><button data-a="ej-elegir" data-i="${i}" ${i === w.idx ? 'aria-current="true"' : ''}><b>${esc(e.name)}</b><span class="nota num corta">${n ? E.seriesTxt(e) : h ? 'Última: ' + E.seriesTxt(h.ex) : 'Sin historial'}</span></button>
      ${ordenando ? `<button class="btn-ic llano" data-a="ej-mover" data-i="${i}" data-d="-1" ${i ? '' : 'disabled style="opacity:.3"'} aria-label="Subir ${esc(e.name)}">${ic('arriba')}</button><button class="btn-ic llano" data-a="ej-mover" data-i="${i}" data-d="1" ${i < w.exercises.length - 1 ? '' : 'disabled style="opacity:.3"'} aria-label="Bajar ${esc(e.name)}">${ic('abajo')}</button>` : `<span class="hechas" aria-label="${plural(n, 'serie', 'series')}">${'<i></i>'.repeat(Math.min(n, 6))}</span>`}</div>`; }).join('')}</div>
    <button class="btn btn-peq" data-a="ej-nuevo">${ic('mas', 18)}Añadir ejercicio</button></section>`;
}

pantallas.entreno = {
  parte: 'tronco', padre: 'tronco',
  html() {
    const w = D.actual(); if (!w) return { ir: 'tronco' };
    return `<header class="cab"><button class="btn-ic" data-a="volver" aria-label="Volver">${ic('atras')}</button><button class="cab-t ent-tipo" data-a="ent-tipo" aria-label="${esc(D.tipoTxt(w.type))}. Cambiar el tipo"><h1 class="t1">${esc(D.tipoTxt(w.type))}${ic('abajo', 18)}</h1><span class="nota num" data-tic="lleva">${lleva(w)}</span></button>${botonChat()}<button class="btn-ic" data-a="ent-menu" aria-label="Más opciones">${ic('puntos')}</button></header>
    ${barra(w)}${tarjeta(w)}${ejercicios(w)}
    <section class="seccion"><h2><label for="notas">Notas</label></h2><textarea id="notas" class="campo" rows="3" data-e="ent-notas" placeholder="Cómo te has sentido, molestias, máquina distinta…">${esc(w.notes || '')}</textarea></section>
    <button class="btn btn-neon" data-a="ent-terminar">Terminar entreno</button>`;
  },
  tic() {
    const w = D.actual(); if (!w) return; const q = (n) => document.querySelector(`#app [data-tic=${n}]`), d = descanso(w), t = q('desc'), b = q('barra'), l = q('lleva'); if (l) l.textContent = lleva(w);
    if (t) { const html = textoDescanso(w, d); if (t.innerHTML !== html) t.innerHTML = html; } if (b) b.style.transform = `scaleX(${d.queda / d.total})`;
    if (d.acabado !== this.antes) { if (this.antes !== undefined) pintarPronto(); this.antes = d.acabado; }
  },
  /** Volver aquí desde «terminado» es seguir entrenando. */
  alEntrar() { const w = D.actual(); if (w && w.endedAt) D.cambiarEntreno((x) => { delete x.endedAt; }); this.antes = undefined; },
  alSalir() { ordenando = false; const w = D.actual(); if (w) D.recordarPlantilla(w); },
};
const lleva = (w) => 'desde las ' + hhmm(w.startedAt) + ' · ' + durTxt(Date.now() - w.startedAt);
const cambiarBorrador = (f) => D.cambiarEntreno((w) => { const ex = cur(w); ex.draft = { ...D.borradorSerie(w, ex) }; ex.draft.tags = ex.draft.tags || {}; f(ex.draft, ex); });

// ---------- la serie que estás haciendo ----------
acciones['ser-mas'] = (el) => { const k = el.dataset.k; cambiarBorrador((d) => { d[k] = Math.max(0, redondea((+d[k] || 0) + +el.dataset.d)); }); vibrar(5); const c = document.getElementById('ser-' + k); if (c && c === document.activeElement) c.blur(); };
entradas['ser-num'] = (el) => { const v = aNum(el.value); cambiarBorrador((d) => { d[el.dataset.k] = v == null ? 0 : el.dataset.k === 'reps' ? Math.round(v) : v; }); };
acciones['ser-et'] = (el) => cambiarBorrador((d) => etiquetar(d.tags, el.dataset.k, d.kg));
acciones['ser-et-mas'] = (el) => cambiarBorrador((d) => masEtiqueta(d.tags, el.dataset.k, el.dataset.s, +el.dataset.d));

acciones['serie-guardar'] = () => {
  const w = D.actual(), ex = cur(w), d = D.borradorSerie(w, ex); if (!(+d.reps > 0)) { aviso('Pon las repeticiones.'); const c = document.getElementById('ser-reps'); if (c) c.focus(); return; } despertarAudio();
  const ahora = Date.now(), seg = D.ajustes().rest, v = E.fuerza(+d.kg, +d.reps); let tope = 0; for (const x of E.anteriores(D.sesiones(), ex.name, w.startedAt)) tope = Math.max(tope, (E.mejorSerie(x.ex) || {}).v || 0); const hoy = Math.max(0, ...(ex.sets || []).map((s) => E.fuerza(+s.kg, +s.reps)));
  reciente = ahora; if (document.activeElement) document.activeElement.blur();
  D.cambiarEntreno((x) => { const e = cur(x); e.sets = [...(e.sets || []), { kg: +d.kg || 0, reps: +d.reps, tags: d.tags || {}, at: ahora }]; e.draft = { kg: +d.kg || 0, reps: +d.reps, tags: {} }; x.restLen = seg; x.restEndsAt = ahora + seg * 1000; }, 1500);
  if (tope && v > tope && v > hoy) { vibrar([30, 60, 30, 60, 60]); aviso(`Tu mejor serie de ${ex.name}: ${num(d.kg, 2)} × ${d.reps}.`, { ms: 4500 }); } else vibrar(15);
};
acciones['desc-mas'] = (el) => { const n = +el.dataset.d; D.cambiarEntreno((w) => { const nuevo = Math.max(Date.now() + 1000, w.restEndsAt + n * 1000); w.restLen = Math.max(5, (w.restLen || 150) + Math.round((nuevo - w.restEndsAt) / 1000)); w.restEndsAt = nuevo; }); vibrar(8); };
acciones['desc-fuera'] = () => { quitarAviso('descanso'); D.cambiarEntreno((w) => { w.restEndsAt = 0; }); };

// ---------- cambiar una serie ya guardada ----------
acciones['serie-abrir'] = (el) => {
  const i = +el.dataset.i, nombre = cur(D.actual()).name, en = (f) => D.cambiarEntreno((w) => { const e = w.exercises.find((x) => x.name === nombre); if (e) f(e.sets); });
  editarSerie(cur(D.actual()).sets[i], { titulo: 'Serie ' + (i + 1), guardar: (s) => en((l) => { Object.assign(l[i], s); }), borrar: () => { let q; en((l) => { q = l.splice(i, 1)[0]; }); return () => en((l) => { l.splice(i, 0, q); }); } });
};

// ---------- ejercicios ----------
acciones['ej-elegir'] = (el) => { D.cambiarEntreno((w) => { w.idx = +el.dataset.i; }); vibrar(8); const a = document.querySelector('#app .aro'); if (a && a.getBoundingClientRect().top < 0) scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
acciones['ej-ordenar'] = () => { ordenando = !ordenando; pintarPronto(); };
acciones['ej-mover'] = (el) => { const i = +el.dataset.i, j = i + +el.dataset.d; D.cambiarEntreno((w) => { if (j < 0 || j >= w.exercises.length) return; const actual = cur(w); [w.exercises[i], w.exercises[j]] = [w.exercises[j], w.exercises[i]]; w.idx = w.exercises.indexOf(actual); }); D.recordarPlantilla(); };
acciones['ej-quitar'] = () => {
  const w = D.actual(), ex = cur(w), quitar = () => { const i = w.idx || 0; D.cambiarEntreno((x) => { x.exercises.splice(i, 1); x.idx = Math.min(i, x.exercises.length - 1); }); D.recordarPlantilla(); aviso(`${ex.name}, fuera.`, { boton: 'Deshacer', alPulsar: () => { D.cambiarEntreno((x) => { x.exercises.splice(i, 0, ex); x.idx = i; }); D.recordarPlantilla(); } }); };
  if ((ex.sets || []).length) confirmar(`¿Quitar ${ex.name} y sus ${plural(ex.sets.length, 'serie', 'series')}?`, 'Quitar', quitar); else quitar();
};

let modo = 'nuevo', filtro = '';
function cuerpoEj() {
  const w = D.actual(), ya = new Set(w.exercises.map((e) => plano(e.name))), f = plano(filtro), l = D.nombresEjercicios().filter((n) => !ya.has(plano(n)) && (!f || plano(n).includes(f))).slice(0, 40), exacto = l.some((n) => plano(n) === f);
  return `<form data-f="ej" class="col" style="gap:14px"><h2 class="t2">${modo === 'nuevo' ? 'Añadir ejercicio' : 'Cambiar ' + esc(cur(w).name)}</h2><input class="campo" id="ej-n" data-e="ej-filtro" value="${esc(filtro)}" placeholder="Escribe o elige" aria-label="Nombre del ejercicio" autocomplete="off" enterkeyhint="done">
    ${filtro.trim() && !exacto ? `<button class="btn btn-neon" type="submit">${modo === 'nuevo' ? 'Añadir' : 'Llamarlo'} «${esc(filtro.trim())}»</button>` : ''}<div class="fila envuelve" style="gap:8px">${l.map((n) => `<button type="button" class="chip" data-a="ej-poner" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div></form>`;
}
acciones['ej-nuevo'] = () => { modo = 'nuevo'; filtro = ''; hoja(cuerpoEj()); };
acciones['ej-nombre'] = () => { modo = 'cambiar'; filtro = ''; hoja(cuerpoEj()); };
entradas['ej-filtro'] = (el) => { filtro = el.value; rehoja(cuerpoEj()); };
async function ponerEj(n) {
  if (!n) return; if (D.actual().exercises.some((e, i) => plano(e.name) === plano(n) && !(modo === 'cambiar' && i === D.actual().idx))) { aviso('Ese ejercicio ya está en la lista.'); return; } await cerrarHoja();
  D.cambiarEntreno((w) => { if (modo === 'nuevo') { w.exercises.push({ name: n, sets: [] }); w.idx = w.exercises.length - 1; } else { const e = cur(w); e.name = n; if (!(e.sets || []).length) delete e.draft; } }); D.recordarPlantilla(); if (modo === 'nuevo') scrollTo({ top: 0, behavior: 'smooth' });
}
acciones['ej-poner'] = (el) => ponerEj(el.dataset.n);
envios.ej = () => ponerEj(filtro.trim());

// ---------- el entreno entero ----------
entradas['ent-notas'] = (el) => { D.cambiarEntreno((w) => { w.notes = el.value; }); };
acciones['ent-tipo'] = () => { const w = D.actual(); hoja(`<h2 class="t2">¿Qué entreno es?</h2><div class="col" style="gap:8px">${Object.entries(TIPOS).map(([k, n]) => { const u = E.ultimaDe(D.sesiones(), k); return `<button class="opcion ${k === w.type ? 'on' : ''}" data-a="ent-tipo-si" data-v="${k}"><span class="col grow g2"><b class="f16">${n}</b><span class="nota">${u ? 'La última vez, ' + haceTxt(u.startedAt) : 'Todavía ninguno'}</span></span></button>`; }).join('')}</div>`); };
acciones['ent-tipo-si'] = async (el) => {
  const t = el.dataset.v, w = D.actual(), vacio = !E.contarSeries(w); await cerrarHoja(); if (t === w.type) return;
  D.cambiarEntreno((x) => { x.type = t; if (vacio) { x.exercises = (D.plantillas()[t] || []).map((n) => ({ name: n, sets: [] })); if (!x.exercises.length) x.exercises = [{ name: 'Ejercicio', sets: [] }]; x.idx = 0; } });
  aviso(vacio ? `Ahora es ${TIPOS[t]}, con sus ejercicios.` : `Ahora es ${TIPOS[t]}. Los ejercicios se quedan como estaban.`);
};
acciones['ent-menu'] = () => hoja(`<h2 class="sr">Más opciones</h2><button class="fila-b" data-a="copiar-entreno">${ic('copiar')}<span class="col grow g2"><b class="f15">Copiar para el chat</b><span class="nota">Lo que llevas, en texto, listo para pegar en Claude</span></span></button>
  <button class="fila-b" data-a="ir" data-ruta="preguntar">${ic('duda')}<span class="col grow g2"><b class="f15">Preguntar a Claude</b><span class="nota">Con tus datos y este entreno</span></span></button>
  <button class="fila-b" data-a="ent-reiniciar">${ic('refrescar')}<span class="grow f15 s6">Reiniciar</span></button><button class="fila-b" data-a="ent-descartar">${ic('basura')}<span class="grow f15 s6">Descartar este entreno</span></button>`);
acciones['ent-reiniciar'] = () => hoja(`<h2 class="t2">¿Qué reinicio?</h2><button class="btn" data-a="ent-hora">Solo la hora de inicio</button><button class="btn btn-mal" data-a="ent-cero">Empezar de cero, sin series</button><button class="btn-llano centro" data-a="hoja-cerrar">Cancelar</button>`);
acciones['ent-hora'] = async () => { await cerrarHoja(); const antes = D.actual().startedAt; D.cambiarEntreno((w) => { w.startedAt = Date.now(); }); aviso('Empieza a contar ahora.', { boton: 'Deshacer', alPulsar: () => D.cambiarEntreno((w) => { w.startedAt = antes; }) }); };
acciones['ent-cero'] = async () => { await cerrarHoja(); const antes = JSON.parse(JSON.stringify(D.actual())); D.cambiarEntreno((w) => { w.startedAt = Date.now(); w.restEndsAt = 0; w.notes = ''; w.idx = 0; w.exercises.forEach((e) => { e.sets = []; delete e.draft; }); }); aviso('Entreno a cero.', { boton: 'Deshacer', alPulsar: () => D.cambiarEntreno((w) => { Object.assign(w, antes); }) }); };
acciones['ent-descartar'] = async () => { await cerrarHoja(); quitarAviso('descanso'); const deshacer = D.descartarEntreno(); await nav.ir('tronco', {}, { hasta: nav.ahora().pila.includes('tronco') ? 'tronco' : 'inicio' }); aviso('Entreno descartado.', { boton: 'Deshacer', ms: 9000, alPulsar: () => { deshacer(); nav.ir('entreno'); } }); };
acciones['ent-terminar'] = () => {
  if (!E.contarSeries(D.actual())) { aviso('Aún no has guardado ninguna serie.'); return; } const w = D.actual(), ex = cur(w), d = ex.draft, a = (d && Object.keys(d.tags || {}).length) ? 1 : 0;
  const cerrar = () => { D.cambiarEntreno((x) => { x.endedAt = Date.now(); x.restEndsAt = 0; }, 300); quitarAviso('descanso'); nav.ir('terminar'); }; if (a) confirmar('Has empezado a escribir una serie y no la has guardado.', 'Terminar sin ella', cerrar, { peligro: false }); else cerrar();
};
