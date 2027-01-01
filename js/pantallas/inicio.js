// La planta: lo primero que se ve. El cielo es el día; arriba va Avance (foco y tareas), en medio Cuerpo (entrenos) y abajo Mente (dudas y calma).
import { pantallas, acciones, pintarPronto } from '../nucleo/pintar.js';
import { esc, clave, sumarDias, fechaLarga, plural, durTxt, reloj, faltaTxt, entre, minDe, diaTxt } from '../nucleo/util.js';
import { NOMBRE } from '../nucleo/config.js';
import { ic } from '../nucleo/iconos.js';
import { hoja, aviso, vibrar } from '../nucleo/ui.js';
import { recuerda, recordar } from '../nucleo/memoria.js';
import * as nav from '../nucleo/nav.js';
import * as D from '../datos.js';
import * as F from '../logica/foco.js';
import * as Foco from '../motor/foco.js';
import { contarSeries } from '../logica/entreno.js';
import { proximo, enCurso, examenes } from '../logica/agenda.js';
import { porDecidir, paraRevisar } from '../logica/dudas.js';
import { activos, entrenados } from '../logica/planta.js';
import { vaPractica } from '../logica/rumbo.js';
import { vaTxt } from '../logica/lectura.js';
import { IDEAS } from '../logica/pausa.js';
import * as Hoja from '../motor/hoja.js';
import { toca, horaHabitual } from '../logica/dia.js';
import { tocaRepasar } from '../logica/semana.js';
import { montar } from '../dibujo/planta.js';
import { cielo } from '../dibujo/cielo.js';
import { luzEstado } from './estado.js';

const FILAS = 264; let brotada = false;

function medidas() {
  const e = getComputedStyle(document.documentElement), px = (v) => parseFloat(e.getPropertyValue(v)) || 0;
  const W = Math.min(innerWidth, 480), alto = innerHeight - px('--sat') - px('--sab'), cieloH = alto < 720 ? 92 : 108;
  const resto = entre(alto - cieloH - 134 - FILAS, 216, 420); return { W, cieloH, copa: Math.round(resto * 0.57), raiz: Math.round(resto * 0.43) };
}

/** El texto de dentro del arco: qué está pasando o qué viene. */
function resumenCielo(hoy, ahora) {
  const l = D.eventos(hoy, sumarDias(hoy, 21)), deHoy = l.filter((e) => e.dia === hoy), ya = enCurso(deHoy, ahora), sig = proximo(l, ahora), ex = examenes(l, hoy)[0]; let t, s;
  if (ya) { t = ya.titulo; s = 'Hasta las ' + ya.horaFin; } else if (sig && sig.dia <= sumarDias(hoy, 1)) { t = sig.titulo; s = (sig.dia === hoy ? sig.hora + ' · ' + faltaTxt(sig.ini - ahora) : 'Mañana a las ' + sig.hora); } else {
    const dia = deHoy.filter((e) => e.todoDia)[0]; t = dia ? dia.titulo : sig ? sig.titulo : 'Nada en el calendario'; s = dia ? 'Hoy' : sig ? diaTxt(sig.dia, hoy).replace(/^e/, 'E') + ' a las ' + sig.hora : 'Toca para planear algo';
  }
  if (ex && ex.titulo !== t) s += ' · ' + (ex.faltan === 0 ? 'examen hoy' : ex.faltan === 1 ? 'examen mañana' : 'examen en ' + ex.faltan + ' días');
  return { t, s, deHoy };
}

/** La parte que toca ahora: solo su botón va encendido. */
function parteDeAhora(deHoy, ahora) { const s = D.sesiones(); return toca({ ahora, eventos: deHoy, foco: Foco.enMarcha(), entreno: !!D.actual(), hecho: !!s[0] && clave(s[0].startedAt) === clave(ahora), descansa: !!D.sugerencia().descanso, libre: D.diaLibre(), hora: horaHabitual(s) }); }
let ahoraToca = '';
const fila = (parte, texto, botones, extra = '') => `<div class="ini-fila p-${parte} ${ahoraToca === parte ? 'toca' : ''}"><button class="ini-nom" data-a="ir" data-ruta="${parte}"><span class="disp">${NOMBRE[parte]}</span><span class="ini-txt">${texto}</span></button><div class="ini-bot">${botones}</div>${extra}</div>`;

function filaHojas() {
  const t = Foco.foco(), r = D.resumenFoco(), g = D.gruposTareas(), hoy = g.hoy.length, idea = t.fase !== 'foco' && IDEAS[t.idea]; let txt;
  if (t.estado !== 'parado') txt = `<b class="num" data-tic="foco">${tiempoFoco(t)}</b> ${t.estado === 'pausa' ? 'en pausa' : t.fase === 'foco' ? esc(D.nombreRama(t.rama)) || 'de foco' : 'de descanso'}${idea ? '<br>' + idea.t : ''}`;
  else { const p = []; if (r.hoy) p.push(F.minTxt(r.hoy) + ' de foco'); else if (D.diaLibre()) p.push('Hoy, <b>día libre</b>'); if (hoy) p.push(plural(hoy, 'tarea hoy', 'tareas hoy')); else if (g.atrasadas.length) p.push(plural(g.atrasadas.length, 'tarea atrasada', 'tareas atrasadas')); else if (g.semana.length) p.push(g.semana.length + ' esta semana'); txt = p.join('<br>') || 'Foco, tareas<br>y frentes'; }
  const b = t.estado === 'parado' ? `<button class="btn btn-parte" data-a="ini-foco">${ic('play', 15)}Foco</button>` : `<button class="btn btn-parte on" data-a="ir" data-ruta="hojas">${ic(t.estado === 'pausa' ? 'pausa' : 'reloj', 16)}Ver</button>`;
  return fila('hojas', txt, b + `<button class="btn-ic" data-a="ir" data-ruta="hojas" data-id="tareas" aria-label="Tareas${hoy ? ', ' + hoy + ' para hoy' : ''}">${ic('lista')}${hoy ? `<span class="globo">${hoy}</span>` : ''}</button>`);
}
const tiempoFoco = (t) => reloj(t.libre ? F.dedicado(t) : F.queda(t));

function filaTronco(hoy) {
  const w = D.actual(), s = D.sesiones()[0], hecho = s && clave(s.startedAt) === hoy ? s : null, sug = D.sugerencia(), st = D.ajustes(); let txt, b;
  if (w) { const n = contarSeries(w); txt = `<b>${esc(D.tipoTxt(w.type))}</b> en marcha<br><span data-tic="entreno">${durTxt(Date.now() - w.startedAt)}</span> · ${plural(n, 'serie', 'series')}`; b = `<button class="btn btn-parte on" data-a="ir" data-ruta="${w.endedAt ? 'terminar' : 'entreno'}">${ic('play', 15)}Seguir</button>`; }
  else if (hecho && !hecho.analysis) { txt = `<b>${esc(D.tipoTxt(hecho.type))}</b> hecho<br>Falta analizarlo`; b = `<button class="btn btn-parte" data-a="ir" data-ruta="analizar" data-id="${esc(hecho.id)}">${ic('pulso', 16)}Analizar</button>`; }
  else if (hecho) { txt = `Hoy, <b>${esc(D.tipoTxt(hecho.type))}</b><br>Después, ${esc(D.tipoTxt(sug.type).toLowerCase())}`; b = `<button class="btn btn-parte" data-a="ir" data-ruta="resumen" data-id="${esc(hecho.id)}">${ic('bien', 16)}Ver</button>`; }
  else { txt = sug.descanso ? `Hoy, <b>descanso</b><br>Después, ${esc(D.tipoTxt(sug.type).toLowerCase())}` : `Hoy toca <b>${esc(D.tipoTxt(sug.type))}</b><br>${{ claude: 'Lo dice Claude', ti: 'Lo has elegido tú', calendario: 'Está en el calendario' }[sug.de] || 'El que más lleva'}`; b = `<button class="btn btn-parte" data-a="empezar" data-tipo="${esc(sug.type)}">${ic('play', 15)}Empezar</button>`; }
  const bat = D.batidos().has(hoy), toca = st.batido && !bat && new Date().getHours() * 60 + new Date().getMinutes() >= (minDe(st.batidoHora) ?? 960) - 60;
  return fila('tronco', txt, b + (st.batido ? `<button class="btn-ic ${bat ? 'on' : ''}" data-a="batido" data-k="${hoy}" aria-pressed="${bat}" aria-label="Batido de hoy">${ic(bat ? 'bien' : 'vaso')}${toca ? '<span class="globo punto-solo"></span>' : ''}</button>` : st.chatEntreno ? `<a class="btn-ic" href="${esc(st.chatEntreno)}" target="_blank" rel="noopener" aria-label="Abrir el chat de los entrenos en Claude">${ic('chat')}</a>` : `<button class="btn-ic" data-a="ir" data-ruta="peso" aria-label="Peso">${ic('bascula')}</button>`));
}

function filaRaices(hoy) {
  const l = D.dudas(), n = porDecidir(l).length, r = paraRevisar(l, hoy).length, bj = Hoja.avisosRaices(), b = bj.length, v = vaPractica(D.practicaPuesta(), D.diasMedita(), hoy); const p = []; if (b) p.push(plural(b, 'cosa', 'cosas') + (bj.some((a) => a.rama) ? ' de tus chats' : ' de tu charla')); if (n) p.push(n + ' por decidir'); if (r) p.push(r + ' que revisar'); if (v && !v.hoy && !v.cumplido) p.push(`Calma: ${v.hechos} de ${v.de} días`); const le = D.lectura(hoy); if (le.que && !le.hoy && !le.cumplido) p.push('Lectura: ' + vaTxt(le));
  return fila('raices', p.slice(0, 2).join('<br>') || 'Dudas y calma', `<button class="btn btn-parte" data-a="apuntar" data-destino="duda">${ic('lapiz', 16)}Escribir</button><button class="btn-ic" data-a="ir" data-ruta="practica" data-id="suspiro" aria-label="Respirar un minuto">${ic('viento')}</button>`);
}

let letras = false, sueloAntes = 0; Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 900))]).then(() => { letras = true; if (!brotada) ponerPlanta(); });
/** Al final del día o de la semana, junto a «Apunta», el repaso que toca. */
function repasoQueToca(ahora) {
  const h = new Date(ahora).getHours(), dia = clave(ahora - 5 * 3600000), r = D.repaso(); if (tocaRepasar(r.ultimo, ahora)) return ['semana', 'calendario', 'Repasar la semana', 'p-cielo'];
  return (h >= 21 || h < 4) && r.cierre !== dia ? ['cierre', 'luna', 'Cerrar el día', 'p-raices'] : null;
}
/** Dibuja la planta en su sitio, cuando ya se sabe lo que ocupan las letras. La tierra va justo entre los botones del tronco y los de las raíces. */
function ponerPlanta() {
  const c = document.querySelector('.ini-dib'); if (!c || !letras) return; const s = c.parentNode, m = medidas(), a = s.querySelector('.ini-fila.p-tronco'), b = s.querySelector('.ini-fila.p-raices'), alto = Math.round((m.copa + (a.offsetTop + a.offsetHeight + b.offsetTop) / 2) / 4) * 4; // medidas de la página, no de lo que se ve: al entrar, la pantalla viene un poco encogida
  const suelo = Math.abs(alto - sueloAntes) <= 6 ? sueloAntes : alto; sueloAntes = suelo; // un par de píxeles no merecen pintarla otra vez
  montar(c, { W: m.W, copa: m.copa, filas: FILAS, raiz: m.raiz, suelo, vida: D.vidaPlanta(clave()), st: D.ajustes() }, { brota: !brotada, marcha: Foco.enMarcha() ? 'hojas' : D.actual() ? 'tronco' : '' }); brotada = true;
}

pantallas.inicio = {
  parte: 'tronco', clase: 'inicio',
  html() {
    const hoy = clave(), ahora = Date.now(), m = medidas(), c = resumenCielo(hoy, ahora), v = D.vidaPlanta(hoy);
    ahoraToca = parteDeAhora(c.deHoy, ahora); const rep = repasoQueToca(ahora);
    const semana = `Últimos siete días: ${plural(v.productivos, 'día', 'días')} con foco o tareas, ${entrenados(v.tronco)} con entreno y ${activos(v.raices)} con calma o lectura.`;
    return `<header class="ini-cab"><h1>${fechaLarga(ahora)}</h1>${luzEstado()}<button class="btn-ic llano" data-a="ir" data-ruta="ajustes" aria-label="Ajustes">${ic('ajustes')}</button></header>
    <button class="ini-cielo p-cielo" style="height:${m.cieloH}px" data-a="ir" data-ruta="calendario" aria-label="Calendario. ${esc(c.t + '. ' + c.s)}">${cielo({ W: m.W, alto: m.cieloH, eventos: c.deHoy, ahora })}<span class="ini-cielo-t"><b class="corta">${esc(c.t)}</b><span>${esc(c.s)}</span></span></button>
    <section class="ini-planta" aria-label="Tu planta" style="height:${m.copa + FILAS + m.raiz}px"><p class="sr">${semana}</p>
      <div class="ini-dib" data-clave="dib" data-fijo="planta" aria-hidden="true"></div>
      <button class="ini-zona" style="top:0;height:${m.copa}px" data-a="planta-info" aria-label="Qué significa la planta"></button>
      <button class="ini-zona" style="bottom:0;height:${m.raiz}px" data-a="ir" data-ruta="raices" tabindex="-1" aria-hidden="true"></button>
      <div class="ini-filas" style="top:${m.copa}px;height:${FILAS}px">${filaHojas()}${filaTronco(hoy)}${filaRaices(hoy)}</div></section>
    <div class="ini-pie"><button class="captura" data-a="apuntar" aria-label="Apunta una tarea, una duda o un plan">${ic('mas', 18)}<span>${rep ? 'Apunta algo' : 'Apunta una tarea o una duda'}</span></button>${rep ? `<button class="captura rep ${rep[3]}" data-a="ir" data-ruta="${rep[0]}">${ic(rep[1], 18)}<span>${rep[2]}</span></button>` : ''}</div>`;
  },
  alEntrar() { if (!recuerda('plantaVista') && D.sesiones().length) setTimeout(() => { if (nav.ahora().ruta === 'inicio' && !nav.hayHoja()) explicar(); }, 1600); },
  tic() {
    if (brotada) ponerPlanta(); else setTimeout(ponerPlanta, 40); // la primera vez, primero lo que se lee y luego el dibujo
    const q = (n) => document.querySelector(`[data-tic="${n}"]`), a = q('foco'), b = q('entreno'), w = D.actual(); if (a) a.textContent = tiempoFoco(Foco.foco()); if (b && w) b.textContent = durTxt(Date.now() - w.startedAt);
    const m = new Date().getMinutes(); if (m !== this.min) { if (this.min !== undefined) pintarPronto(); this.min = m; } // el sol se mueve
  },
};

acciones['ini-foco'] = () => { Foco.empezar({ fase: 'foco', libre: false }); nav.ir('hojas'); };
function explicar() {
  recordar('plantaVista', Date.now()); const v = D.vidaPlanta();
  hoja(`<h2 class="t2">Tu semana, en siete hilos</h2><p class="nota f15">Cada hilo es un día. El del centro es hoy y, cuanto más lejos, más atrás.</p>
    <div class="col g12"><div class="fila p-hojas">${ic('hoja', 22, 'style="color:var(--core)"')}<span class="grow f15"><b>${NOMBRE.hojas}</b>, arriba. Se enciende con el foco y las tareas.</span><b class="num core">${v.productivos} de 7</b></div>
    <div class="fila p-tronco">${ic('pesa', 22, 'style="color:var(--core)"')}<span class="grow f15"><b>${NOMBRE.tronco}</b>, en medio. Se enciende al entrenar.</span><b class="num core">${entrenados(v.tronco)} de 7</b></div>
    <div class="fila p-raices">${ic('raiz', 22, 'style="color:var(--core)"')}<span class="grow f15"><b>${NOMBRE.raices}</b>, abajo. Se enciende al meditar, leer o escribir una duda.</span><b class="num core">${activos(v.raices)} de 7</b></div></div>
    <p class="nota">Si un día tiene las tres cosas, la luz recorre el hilo entero. Descansar también cuenta: el día después de entrenar y tu día libre brillan suave. Y aquí nada se marchita ni se pierden rachas.</p><button class="btn btn-acc" data-a="hoja-cerrar">Entendido</button>`);
}
acciones['planta-info'] = explicar;
acciones.batido = (el) => { const k = el.dataset.k, si = !D.batidos().has(k); D.ponerBatido(k, si); vibrar(12); aviso(si ? 'Batido apuntado.' : 'Batido quitado.'); };
