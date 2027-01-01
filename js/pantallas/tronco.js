// Cuerpo: qué toca hoy, lo que falta por analizar, los accesos de siempre y tus últimos días.
import { pantallas, acciones, pintarPronto } from '../nucleo/pintar.js';
import { esc, clave, sumarDias, diaSemana, fechaCorta, fechaLarga, hhmm, num, plural, durTxt, haceTxt, reloj, minDe, DIA1, mayus, diaTxt, lunesDe, suma } from '../nucleo/util.js';
import { TIPOS, ESPERA_PULSO, NOMBRE } from '../nucleo/config.js';
import { ic } from '../nucleo/iconos.js';
import { cabecera, hoja, cerrarHoja, vibrar } from '../nucleo/ui.js';
import { objeto } from '../dibujo/objeto.js';
import { soloHoy, ponerHoy } from '../nucleo/memoria.js';
import * as nav from '../nucleo/nav.js';
import * as D from '../datos.js';
import * as E from '../logica/entreno.js';
import * as Hoja from '../motor/hoja.js';
import { descanso } from '../motor/descanso.js';
import { accesoChat } from './chat.js';

const DE = { ti: 'Lo has elegido tú', claude: 'Lo dice Claude', calendario: 'Está en tu calendario', tiempo: 'El que más lleva' };

acciones.empezar = (el) => { if (!D.actual()) { D.empezarEntreno(el.dataset.tipo || D.sugerencia().type); ponerHoy('entreno', null); vibrar(15); } nav.ir('entreno'); };
acciones['elegir-tipo'] = () => {
  const s = D.sugerencia(); hoja(`<h2 class="t2">¿Qué entrenas hoy?</h2><div class="col" style="gap:8px">${Object.entries(TIPOS).map(([k, n]) => { const u = E.ultimaDe(D.sesiones(), k); return `<button class="opcion ${k === s.type ? 'on' : ''}" data-a="tipo-hoy" data-v="${k}"><span class="col grow g2"><b class="f16">${n}</b><span class="nota">${u ? 'La última vez, ' + haceTxt(u.startedAt) : 'Todavía ninguno'}</span></span>${ic('sigue')}</button>`; }).join('')}</div>`);
};
acciones['tipo-hoy'] = async (el) => { ponerHoy('entreno', el.dataset.v); await cerrarHoja(); pintarPronto(); };

/** Lo de hoy: el nombre en grande y, a la derecha, el corte del tronco. */
const heroe = (arriba, nombre, cuerpo, botones) => `<section class="tr-hoy"><div class="tr-alto"><button class="tr-rodaja" data-a="tr-anillos" aria-label="Tus últimas doce semanas">${objeto('rodaja')}</button><span class="nota">${arriba}</span><span class="tr-grande disp ${nombre.length > 7 ? 'largo' : ''}">${esc(nombre)}</span></div>${cuerpo}<div class="tr-bot">${botones}</div></section>`;
function ahoraOHoy() {
  const w = D.actual();
  if (w) {
    const d = descanso(w), n = E.contarSeries(w); return heroe(`En marcha desde las ${hhmm(w.startedAt)}`, D.tipoTxt(w.type), `<p class="nota f15"><span data-tic="lleva">${durTxt(Date.now() - w.startedAt)}</span> · ${plural(n, 'serie', 'series')}<span data-tic="desc">${d.queda ? ' · descanso ' + reloj(d.queda * 1000) : ''}</span></p>`,
      `<button class="btn btn-acc" data-a="ir" data-ruta="${w.endedAt ? 'terminar' : 'entreno'}">${ic('play', 16)}Seguir</button>`);
  }
  const s = D.sugerencia(), ya = D.sesiones()[0], hoy = ya && clave(ya.startedAt) === clave();
  if (s.descanso) return heroe('Hoy', 'Descanso', `<p class="nota f15">${esc(s.descanso)}</p><div class="objetivo"><span class="etiq">Lo siguiente</span><span>${esc(D.tipoTxt(s.type))}${s.objective ? '. ' + esc(s.objective) : ''}</span></div>`,
    `<button class="btn grow" data-a="empezar" data-tipo="${esc(s.type)}">${ic('play', 16)}Entrenar igualmente</button><button class="btn" data-a="elegir-tipo">Otro</button>`);
  return heroe(`${hoy ? 'Lo siguiente' : 'Hoy toca'}<br>${DE[s.de]}`, D.tipoTxt(s.type), `${s.reason ? `<p class="nota f15">${esc(s.reason)}</p>` : ''}${s.objective ? `<div class="objetivo"><span class="etiq">Objetivo principal</span><span>${esc(s.objective)}</span></div>` : ''}${s.pista && !hoy ? `<p class="nota">${esc(s.pista)}</p>` : ''}`,
    `<button class="btn btn-acc" data-a="empezar" data-tipo="${esc(s.type)}">${ic('play', 16)}Empezar</button><button class="btn" data-a="elegir-tipo">Cambiar</button>`);
}
/** Qué se lee en los anillos, y lo mismo en números. */
acciones['tr-anillos'] = () => {
  const hoy = clave(), lunes = lunesDe(hoy), l = D.sesiones(), de = (n) => { const a = sumarDias(lunes, -7 * n), q = l.filter((s) => { const k = clave(s.startedAt); return k >= a && k < sumarDias(a, 7); }); return [plural(q.length, 'entreno', 'entrenos'), plural(suma(q, E.contarSeries), 'serie', 'series')]; };
  hoja(`<h2 class="t2">Cada anillo es una semana</h2><p class="nota f15">El de fuera es esta. Cuantas más series, más ancho crece, y lo entrenado se enciende.</p><div class="grupo">${[['Esta semana', 0], ['La pasada', 1], ['Hace dos', 2], ['Hace tres', 3]].map(([t, n]) => { const [a, b] = de(n); return `<div class="fila entre an-f"><span class="f15">${t}</span><span class="nota num">${a} · ${b}</span></div>`; }).join('')}</div><button class="btn" data-a="ir" data-ruta="historial">Ver el historial</button>`, { parte: 'tronco' });
};

function porAnalizar() {
  const l = D.sinAnalizar(); if (!l.length) return '';
  if (l.length === 1) {
    const s = l[0], fin = s.endedAt + ESPERA_PULSO * 60000, espera = Date.now() < fin; return `<button class="fila-b luz" data-a="ir" data-ruta="analizar" data-id="${esc(s.id)}">${ic('pulso', 22)}<span class="col grow g2"><b class="f15">Analizar ${esc(D.tipoTxt(s.type).toLowerCase())} del ${fechaCorta(s.startedAt)}</b><span class="nota">${espera ? 'La bajada de pulso estará hacia las ' + hhmm(fin) + ', o algo después' : 'Con Claude, en un par de toques'}</span></span>${ic('sigue')}</button>`;
  }
  return `<section class="tarjeta luz"><h2 class="f16 s6">Tienes ${l.length} entrenos sin analizar</h2><ul class="col g4">${l.map((s) => `<li><button class="tr-pend" data-a="ir" data-ruta="analizar" data-id="${esc(s.id)}"><span class="grow">${esc(D.tipoTxt(s.type))}, ${fechaCorta(s.startedAt)}</span><span class="nota">${plural(E.contarSeries(s), 'serie', 'series')}</span>${ic('sigue', 16)}</button></li>`).join('')}</ul>
    <button class="btn btn-acc" data-a="ir" data-ruta="analizar" data-id="varias">Analizar los ${l.length} de golpe</button></section>`;
}

function fitbitParada() {
  const u = Hoja.fitbitParada(), url = D.ajustes().fitbitRenovar; if (!u) return '';
  return `<section class="tarjeta avisa"><div class="fila">${ic('aviso', 20)}<b class="f15">La Fitbit no llega ${haceTxt(u) === 'ayer' ? 'desde ayer' : 'desde ' + haceTxt(u)}</b></div><p class="nota">Sin ella, los análisis van sin pulso ni sueño. Casi siempre es el permiso de Google, que ha caducado.</p>${url ? `<a class="btn btn-peq" href="${esc(url)}" target="_blank" rel="noopener">Renovar el permiso</a>` : '<button class="btn btn-peq" data-a="ir" data-ruta="estado">Ver cómo se arregla</button>'}</section>`;
}

const DIAS_TIRA = 42, CORTO = { push: 'Push', pull: 'Pull', pierna: 'Pierna', torso: 'Torso', accesorios: 'Acc.' };
const diaSel = () => soloHoy('troncoDia') || clave();
function tira(sel, hoy) {
  const por = {}; for (const s of D.sesiones()) { const k = clave(s.startedAt); if (k < sumarDias(hoy, -DIAS_TIRA)) break; por[k] = por[k] || s; } const b = D.batidos(); let h = '';
  for (let n = DIAS_TIRA - 1; n >= 0; n--) { const k = sumarDias(hoy, -n), s = por[k]; h += `<button class="dia ${k === sel ? 'sel' : ''} ${s ? 'con' : ''}" data-a="tr-dia" data-k="${k}" aria-pressed="${k === sel}" aria-label="${mayus(diaTxt(k, hoy))}${s ? ', ' + D.tipoTxt(s.type) : ', sin entreno'}"><small>${k === hoy ? 'Hoy' : DIA1[diaSemana(k)]}</small><b class="num">${+k.slice(8)}</b><span>${s ? esc(CORTO[s.type] || s.type) : ''}</span>${b.has(k) ? '<i aria-label="batido"></i>' : ''}</button>`; }
  return `<div class="tira dias" data-clave="dias">${h}</div>`;
}
function panel(sel, hoy) {
  const f = Hoja.diaFitbit(sel), l = D.sesiones().filter((s) => clave(s.startedAt) === sel), peso = D.pesos().filter((w) => clave(w.at) === sel).pop(), st = D.ajustes(), bat = D.batidos().get(sel);
  const m = f ? [f.sueno_min && ['Sueño', Math.floor(f.sueno_min / 60) + ' h ' + String(Math.round(f.sueno_min) % 60).padStart(2, '0'), f.inicio_sueno && f.fin_sueno ? String(f.inicio_sueno).slice(0, 5) + '–' + String(f.fin_sueno).slice(0, 5) : ''], f.recuperacion && ['Recuperación', num(f.recuperacion, 0), f.semaforo || ''], f.vfc_ms && ['VFC', num(f.vfc_ms, 0) + ' ms', 'variabilidad'], f.fc_reposo && ['En reposo', num(f.fc_reposo, 0), 'pulsaciones']].filter(Boolean) : [];
  return `<section class="tarjeta" data-clave="panel" aria-label="${mayus(diaTxt(sel, hoy))}"><div class="fila entre"><h2 class="f16 s6">${sel === hoy ? 'Hoy' : fechaLarga(new Date(sel + 'T12:00').getTime())}</h2>${sel !== hoy ? '<button class="chip" data-a="tr-dia" data-k="" style="min-height:36px">Volver a hoy</button>' : f && f.pasos ? `<span class="nota num">${num(f.pasos, 0)} pasos</span>` : ''}</div>
    ${m.length ? `<div class="medidas">${m.map(([n, v, p]) => `<div><span class="etiq">${n}</span><b class="num">${esc(v)}</b><small>${esc(p)}</small></div>`).join('')}</div>` : `<p class="nota">${Hoja.cargandoFitbit() ? 'Leyendo la Fitbit…' : 'Sin datos de la Fitbit ese día.'}</p>`}
    ${l.map((s) => `<button class="tr-pend" data-a="ir" data-ruta="resumen" data-id="${esc(s.id)}">${ic('pesa', 18)}<span class="grow">${esc(D.tipoTxt(s.type))}, ${D.rangoHoras(s)}</span><span class="nota">${plural(E.contarSeries(s), 'serie', 'series')}</span>${ic('sigue', 16)}</button>`).join('')}
    ${st.batido || peso ? `<div class="fila entre">${st.batido ? `<button class="chip ${bat ? 'on' : ''}" data-a="batido" data-k="${sel}" aria-pressed="${!!bat}">${ic(bat ? 'bien' : 'vaso', 16)}${bat ? 'Batido' + (bat.at && clave(bat.at) === sel ? ' a las ' + hhmm(bat.at) : ' tomado') : sel === hoy && ahoraMin() >= (minDe(st.batidoHora) ?? 960) - 60 ? 'Toca el batido' : 'Apuntar batido'}</button>` : '<span></span>'}${peso ? `<span class="nota num">${num(peso.kg)} kg</span>` : ''}</div>` : ''}</section>`;
}
const ahoraMin = () => new Date().getHours() * 60 + new Date().getMinutes();

function ultima() {
  const s = D.sesiones()[0]; if (!s) return ''; const l = s.exercises.filter((e) => (e.sets || []).length);
  return `<section class="seccion"><div class="sec-cab"><h2>Último entreno</h2><button data-a="ir" data-ruta="historial">Ver todos</button></div><button class="tarjeta tr-ult" data-a="ir" data-ruta="resumen" data-id="${esc(s.id)}"><span class="fila entre"><b class="f16">${esc(D.tipoTxt(s.type))}</b><span class="nota">${mayus(diaTxt(clave(s.startedAt)))} · ${durTxt((s.endedAt || s.startedAt) - s.startedAt)}</span></span>
    ${l.slice(0, 4).map((e) => `<span class="fila entre f13"><span class="soft corta">${esc(e.name)}</span><span class="num muted">${E.seriesTxt(e)}</span></span>`).join('')}${l.length > 4 ? `<span class="pista">y ${l.length - 4} más</span>` : ''}</button></section>`;
}

pantallas.tronco = {
  parte: 'tronco',
  html() {
    const hoy = clave(), sel = diaSel(), nadie = !D.sesiones().length;
    return `${cabecera(NOMBRE.tronco, '', { clase: 'chica' })}${ahoraOHoy()}${porAnalizar()}${fitbitParada()}
    <div class="tr-acc">${accesoChat()}<button class="acceso" data-a="ir" data-ruta="preguntar">${ic('duda', 20)}<span>Preguntar</span></button><button class="acceso" data-a="ir" data-ruta="peso">${ic('bascula', 20)}<span>Peso</span></button></div>
    ${nadie ? '' : tira(sel, hoy) + panel(sel, hoy) + ultima()}`;
  },
  tic() { const t = document.querySelector('.dias'); if (t && t !== colocada) { colocada = t; alDia(t); } const w = D.actual(); if (!w) return; const a = document.querySelector('#app [data-tic=lleva]'), b = document.querySelector('#app [data-tic=desc]'), d = descanso(w); if (a) a.textContent = durTxt(Date.now() - w.startedAt); if (b) b.textContent = d.queda ? ' · descanso ' + reloj(d.queda * 1000) : ''; },
};
let colocada = null; // la tira de días que ya se ha llevado a su sitio
/** Lleva la tira al día elegido (al abrir, hoy: el final). */
function alDia(t, suave = false) { const s = t.querySelector('.sel'); if (s) t.scrollTo({ left: s.offsetLeft - (t.clientWidth - s.offsetWidth) / 2, behavior: suave ? 'smooth' : 'instant' }); }
acciones['tr-dia'] = (el) => { ponerHoy('troncoDia', el.dataset.k || null); pintarPronto(); if (!el.dataset.k) requestAnimationFrame(() => requestAnimationFrame(() => { const t = document.querySelector('.dias'); if (t) alDia(t, true); })); };
