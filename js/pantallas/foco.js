// El temporizador de foco: la primera pestaña de Avance.
import { acciones, entradas, pintarPronto } from '../nucleo/pintar.js';
import { esc, clave, reloj, plural, hhmm, sumarDias, diaSemana, DIA1, DIAS } from '../nucleo/util.js';
import { ic } from '../nucleo/iconos.js';
import { hoja, rehoja, cerrarHoja, aviso, interruptor, segmentos, vibrar, cifras, ponCifras } from '../nucleo/ui.js';
import { FONDOS, ponerFondo, volumenFondo, sonar } from '../nucleo/sonido.js';
import { puedeEncendida } from '../nucleo/movil.js';
import * as Avisos from '../motor/avisos.js';
import * as nav from '../nucleo/nav.js';
import * as D from '../datos.js';
import * as F from '../logica/foco.js';
import * as Foco from '../motor/foco.js';
import { pendientes } from '../logica/tareas.js';
import { abiertas } from '../logica/bloqueo.js';
import { LEER, porDonde } from '../logica/lectura.js';
import { objeto } from '../dibujo/objeto.js';
import { ideaHtml } from './pausa.js';

const minutos = (t, c) => (t.libre ? 0 : t.dura || (t.fase === 'foco' ? c.trabajo : t.fase === 'corto' ? c.corto : c.largo));
/** Lo que marca: lo que queda o, en modo libre, lo que llevas. */
const marca = (t, c) => (t.estado === 'parado' ? (t.libre ? '0:00' : reloj(minutos(t, c) * 60000)) : reloj(t.libre ? Math.floor(F.dedicado(t) / 1000) * 1000 : F.queda(t)));
const hecho = (t) => (t.estado === 'parado' ? 0 : t.libre ? (F.dedicado(t) % 3600000) / 3600000 : t.dur ? F.dedicado(t) / t.dur : 0);
/** La corona con el tiempo dentro: las hojas se van encendiendo según pasa. `pie` es lo que va debajo de los números. */
export function relojHtml(t, c, { pie = '', boton = '' } = {}) {
  const dentro = `${objeto('corona', 'toda')}<span class="fo-t"><span class="fo-n disp num" data-tic="tiempo" role="timer">${cifras(marca(t, c))}</span>${pie}</span>`;
  return boton ? `<button class="fo-aro" data-a="fo-toca" aria-label="${boton}">${dentro}</button>` : `<div class="fo-aro">${dentro}</div>`;
}
const tarea = (id) => (id ? D.tareas().find((x) => x.id === id) || null : null);
/** En qué estás: la tarea o, si es un rato de lectura, el libro. */
export const enLoQue = (t) => tarea(t.tarea) || (t.rama === LEER ? D.leyendo() : null);

const MODOS = [['foco', 'Foco', 'trabajo'], ['corto', 'Corto', 'corto'], ['largo', 'Largo', 'largo'], ['libre', 'Libre', '']];
function temporizador() {
  const t = Foco.foco(), c = D.cfgFoco(), parado = t.estado === 'parado', es = t.libre ? 'libre' : t.fase, n = t.ciclo % c.ciclos, foco = t.fase === 'foco';
  const estado = t.estado === 'pausa' ? 'En pausa' : parado ? (foco ? (t.libre ? 'Sin límite de tiempo' : D.diaLibre() ? 'Hoy es tu día libre' : 'Listo para empezar') : F.FASES[t.fase]) : t.libre ? (t.toques ? 'Buen momento para parar' : 'Para cuando quieras') : 'Hasta las ' + hhmm(t.fin);
  return `<section class="fo ${foco ? '' : 'p-cielo'} ${t.estado}" data-clave="fo" aria-label="Temporizador">
    ${relojHtml(t, c, { boton: parado ? 'Empezar' : t.estado === 'pausa' ? 'Seguir' : 'Pausar', pie: `<span class="nota">${estado}</span>
      <span class="fo-pips" aria-label="${plural(n, 'foco hecho', 'focos hechos')} de ${c.ciclos}">${Array.from({ length: c.ciclos }, (_, i) => `<i class="${i < n || (t.fase === 'largo') ? 'on' : i === n && foco && !parado ? 'ya' : ''}"></i>`).join('')}</span>` })}
    ${parado ? `<div class="fo-fases" role="radiogroup" aria-label="Qué toca">${MODOS.map(([v, n, k]) => `<button class="${v === es ? 'on' : ''}" role="radio" aria-checked="${v === es}" data-a="fo-fase" data-v="${v}">${n}<small>${k ? c[k] + ' min' : 'sin fin'}</small></button>`).join('')}</div>` : foco ? '' : `<b class="fo-fase">${F.FASES[t.fase]}</b>`}
    ${foco ? enQue(t) + (parado ? sinDescanso() : '') : parado ? '' : ideaHtml(t)}
    ${parado ? `<button class="btn btn-acc" data-a="fo-toca">${ic('play', 16)}${foco ? 'Empezar' : 'Empezar el descanso'}</button>${foco ? '' : '<button class="btn-llano centro" data-a="fo-fase" data-v="foco">Saltar el descanso</button>'}` : `<button class="btn ${t.estado === 'pausa' ? 'btn-acc' : 'btn-neon'}" data-a="fo-toca">${ic(t.estado === 'pausa' ? 'play' : 'pausa', 16)}${t.estado === 'pausa' ? 'Seguir' : 'Pausar'}</button>
    <div class="fo-mas">${t.libre ? '' : '<button class="btn btn-peq" data-a="fo-mas">+5 min</button>'}<button class="btn btn-peq" data-a="fo-fin">${foco ? 'Terminar ya' : 'Saltar'}</button>${foco ? '<button class="btn btn-peq" data-a="fo-tira">Descartar</button>' : ''}</div>`}</section>`;
}
function enQue(t) {
  const x = enLoQue(t), r = D.nombreRama(t.rama); return `<button class="fo-que" data-a="fo-que">${x || r ? `<span class="col"><b class="corta">${esc(x ? x.t : r)}</b>${x && r ? `<span class="nota corta">${esc(r)}</span>` : ''}</span>` : '<span>¿En qué te pones?</span>'}${ic('sigue', 16)}</button>${pideExamen(t)}`;
}
/** Saltarse un descanso es normal; tres seguidos, no. */
function sinDescanso() { const n = D.sinParar(); return n < 90 ? '' : `<button class="chip fo-ex p-cielo" data-a="fo-descansa">${ic('pasos', 15)}<span class="corta">Llevas ${F.minTxt(n)} sin parar. Descansa ${D.cfgFoco().largo} min</span></button>`; }
/** Con un examen cerca y nada elegido, se propone su frente. */
function pideExamen(t) {
  if (t.rama || t.tarea) return ''; const e = D.examenesCerca().find((x) => x.rama && x.faltan <= 10 && D.rama(x.rama)); if (!e) return '';
  return `<button class="chip fo-ex" data-a="fo-en" data-r="${esc(e.rama)}">${ic('bandera', 15)}<span class="corta">${esc(D.nombreRama(e.rama))}: examen ${e.faltan === 0 ? 'hoy' : e.faltan === 1 ? 'mañana' : 'en ' + e.faltan + ' días'}</span></button>`;
}

/** Al terminar: de qué era y dónde lo dejas. Escribirlo ayuda a soltarlo y a volver después. */
function terminado() {
  const u = Foco.reciente(); if (!u || Foco.enFoco() || Date.now() - u.en > 12 * 3600000) return ''; const r = D.rama(u.rama), x = tarea(u.tarea), k = clave(u.dia), l = D.frentes(), leo = u.rama === LEER, b = leo && D.leyendo();
  return `<section class="tarjeta luz" data-clave="hecho"><div class="fila entre" style="margin:-8px -8px -14px 0"><h2 class="f16 s6">${F.minTxt(u.min)} ${r ? 'de ' + esc(r.nombre) : leo ? 'de lectura' : 'de foco'}</h2><button class="btn-ic llano" data-a="fo-listo" aria-label="Quitar">${ic('x', 18)}</button></div>
    ${u.despistes === undefined ? '' : `<p class="nota">${u.despistes ? plural(u.despistes, 'despiste', 'despistes') + (u.fuera ? ', ' + F.minTxt(u.fuera) + ' fuera' : '') : 'Sin un solo despiste.'}</p>`}
    ${Date.now() - u.en > 120000 && Date.now() - u.en < 12 * 3600000 ? `<p class="nota">Terminó a las ${hhmm(u.en)}${k === clave() ? '' : ' del día anterior'}.</p>` : ''}
    ${b ? `<label class="fila entre"><span class="col g2"><span class="f15">¿Por qué página vas?</span><span class="nota corta">${esc(b.t)}${b.pag ? '. ' + porDonde(b) : ''}</span></span><input class="campo hora num le-num" id="fo-pag" type="number" inputmode="numeric" min="0" data-todo data-c="le-pagina" data-id="${esc(b.id)}" value="${b.pag || ''}" placeholder="–" enterkeyhint="done"></label>` : ''}
    ${!r && !leo && l.length ? `<p class="nota">¿De qué era?</p><div class="fila tira" style="gap:8px">${l.map((q) => `<button class="chip" data-a="fo-era" data-v="${esc(q.id)}">${esc(q.nombre)}</button>`).join('')}${D.lee() ? `<button class="chip" data-a="fo-era" data-v="${LEER}">Lectura</button>` : ''}</div>` : ''}
    ${r ? `<div class="col g6"><label class="etiq" for="fo-nota">¿Dónde lo dejas?</label><textarea id="fo-nota" class="campo" rows="2" data-e="fo-nota" data-id="${esc(r.id)}" placeholder="La próxima vez, empezar por…">${esc(r.nota || '')}</textarea></div>` : ''}
    ${x && !x.hecha ? `<button class="btn btn-peq" data-a="fo-hecha" data-id="${esc(x.id)}">${ic('bien', 17)}<span class="corta">Hecha: ${esc(x.t)}</span></button>` : ''}</section>`;
}

let barra = 0; // día tocado en la gráfica; 0 es hoy
function semana() {
  const r = D.resumenFoco(), hoy = clave(), tope = Math.max(60, ...r.semana), l = Object.entries(r.ramas).sort((a, b) => b[1] - a[1]).slice(0, 5); if (!r.total) return `<p class="nota centro">Aquí verás el tiempo de cada día y de cada frente.</p>`;
  const k = sumarDias(hoy, -barra), dia = barra === 0 ? 'Hoy' : barra === 1 ? 'Ayer' : 'El ' + DIAS[diaSemana(k)];
  return `<section class="tarjeta" data-clave="sem"><div class="fila entre base-t"><h2 class="f16 s6">${dia}, ${r.semana[barra] ? F.minTxt(r.semana[barra]) : 'nada'}</h2><span class="nota">${F.minTxt(r.total)} en 7 días</span></div>
    <div class="fo-sem" role="group" aria-label="Minutos de foco por día">${r.semana.map((v, i) => ({ v, i })).reverse().map(({ v, i }) => `<button data-a="fo-barra" data-i="${i}" class="${i === barra ? 'on' : ''}" aria-label="${i === 0 ? 'hoy' : DIAS[diaSemana(sumarDias(hoy, -i))]}: ${v} minutos"><span class="fo-b"><i style="height:${v ? Math.max(4, (v / tope) * 100).toFixed(0) : 0}%"></i></span><small>${i === 0 ? 'Hoy' : DIA1[diaSemana(sumarDias(hoy, -i))]}</small></button>`).join('')}</div>
    ${l.length > 1 || (l[0] && l[0][0]) ? `<ul class="fo-ramas">${l.map(([id, m]) => `<li><span class="corta">${esc(D.nombreRama(id) || 'Sin frente')}</span><span class="num nota">${F.minTxt(m)}</span><i style="width:${((m / l[0][1]) * 100).toFixed(0)}%"></i></li>`).join('')}</ul>` : ''}</section>`;
}

export function focoHtml() {
  const c = D.cfgFoco(), l = c.bloqueo === 'no' ? [] : abiertas(c.apps).map((a) => a.corto), dato = (a, n, v, pista = '') => `<button data-a="${a}" aria-label="${n}: ${esc(v + pista)}"><span class="etiq">${n}</span><b>${esc(v)}</b></button>`; return `${terminado()}${temporizador()}
    <div class="fo-spec">${dato('bl-ajustes', 'Bloqueo', { no: 'Sin bloqueo', suave: 'Suave', llave: 'Con llave' }[c.bloqueo], l.length ? '. Abierto: ' + l.join(', ') : '')}${dato('pa-ver', 'Descansos', `${c.corto} y ${c.largo} min`)}${dato('fo-son', 'Sonido', FONDOS[c.sonido] || 'Silencio')}</div>${semana()}`;
}
export function relojTic() {
  const t = Foco.foco(); ponCifras(document.querySelector('#app .pantalla:not(.sale) [data-tic=tiempo]'), marca(t, D.cfgFoco())); const o = document.querySelector('#app .pantalla:not(.sale) .corona'); if (o) ponLuz(o, t.estado === 'parado' ? 100 : Math.floor(hecho(t) * 360) / 3.6);
}
/** Cuánta corona está encendida, de 0 a 100. Solo se mueve de grado en grado, y solo se anima cuando pega un salto: animarla cada segundo tendría al móvil repintando el foco entero. */
function ponLuz(o, p) { if (o.lleno === p) return; const salta = o.lleno !== undefined && Math.abs(p - o.lleno) > 1; o.classList.toggle('salto', salta); o.classList.toggle('toda', p >= 100 && !salta); o.classList.toggle('nada', p <= 0 && !salta); o.style.setProperty('--lleno', p); o.lleno = p; }

// ---------- mandos ----------
acciones['fo-fase'] = (el) => { Foco.elegirFase(el.dataset.v); vibrar(8); };
acciones['fo-toca'] = () => { const e = Foco.foco().estado; if (e === 'corriendo') Foco.pausar(); else if (e === 'pausa') Foco.seguir(); else Foco.arrancar(); };
acciones['fo-descansa'] = () => Foco.descansar();
acciones['fo-mas'] = () => { Foco.alargar(5); vibrar(8); };
acciones['fo-fin'] = () => { const t = Foco.foco(), corto = t.fase === 'foco' && F.dedicado(t) < 30000; Foco.acabarYa(); if (corto) aviso('Menos de un minuto: no se apunta.'); if (scrollY > 40) scrollTo({ top: 0, behavior: 'smooth' }); };
acciones['fo-tira'] = () => aviso('Foco descartado.', { boton: 'Deshacer', alPulsar: Foco.descartar() });
acciones['fo-barra'] = (el) => { barra = +el.dataset.i; pintarPronto(); };
acciones['fo-listo'] = () => Foco.olvidarReciente();
acciones['fo-era'] = (el) => { const u = Foco.reciente(), id = el.dataset.v; D.cambiarFoco(clave(u.dia), u.id, (x) => { x.rama = id; }); Foco.cambiarReciente({ rama: id }); };
acciones['fo-hecha'] = (el) => { D.cambiarTarea(el.dataset.id, (x) => { x.hecha = Date.now(); }); Foco.cambiar({ tarea: null }); vibrar(18); aviso('Hecha.'); };
entradas['fo-nota'] = (el) => ponerNota(el.dataset.id, el.value);
export function ponerNota(id, txt) { D.cambiarRama(id, (r) => { r.nota = txt; r.notaEn = Date.now(); }); }

// ---------- en qué ----------
acciones['fo-que'] = () => {
  const t = Foco.foco(), l = pendientes(D.gruposTareas()).slice(0, 7), r = D.frentes();
  hoja(`<h2 class="t2">¿En qué te pones?</h2>${r.length || D.lee() ? `<div class="fila envuelve" style="gap:8px">${r.map((x) => `<button class="chip ${!t.tarea && t.rama === x.id ? 'on' : ''}" data-a="fo-en" data-r="${esc(x.id)}">${esc(x.nombre)}</button>`).join('')}${D.lee() ? `<button class="chip ${t.rama === LEER ? 'on' : ''}" data-a="fo-en" data-r="${LEER}">${ic('libro', 16)}Lectura</button>` : ''}</div>` : ''}
    ${l.length ? `<h3 class="etiq">O en una tarea</h3><div class="col" style="gap:8px">${l.map((x) => `<button class="opcion ${t.tarea === x.id ? 'on' : ''}" data-a="fo-en" data-t="${esc(x.id)}" data-r="${esc(x.rama || '')}"><span class="col grow g2"><b class="f15">${esc(x.t)}</b>${D.nombreRama(x.rama) ? `<span class="nota">${esc(D.nombreRama(x.rama))}</span>` : ''}</span></button>`).join('')}</div>` : ''}
    ${r.length || l.length ? '' : '<p class="nota f15">Cuando tengas frentes o tareas, podrás elegirlos aquí y ver cuánto tiempo le dedicas a cada cosa.</p><button class="btn" data-a="ir" data-ruta="hojas" data-id="frentes" data-reemplaza>Crear mis frentes</button>'}
    ${t.rama || t.tarea ? '<button class="btn-llano centro" data-a="fo-en">Nada en concreto</button>' : ''}`, { parte: 'hojas' });
};
acciones['fo-en'] = async (el) => { await cerrarHoja(); Foco.cambiar({ rama: el.dataset.r || null, tarea: el.dataset.t || null }); };

// ---------- sonido ----------
let prueba = 0;
const cuerpoSon = () => { const c = D.cfgFoco(); return `<h2 class="t2">Sonido de fondo</h2><div class="dos" role="radiogroup" aria-label="Sonido">${[['', 'Silencio'], ...Object.entries(FONDOS)].map(([k, n]) => `<button class="opcion ${k === c.sonido ? 'on' : ''}" role="radio" aria-checked="${k === c.sonido}" data-a="fo-son-si" data-v="${k}">${ic(k ? 'sonido' : 'mudo', 18)}<b class="f15">${n}</b></button>`).join('')}</div>
  <label class="etiq" for="fo-v">Volumen</label><input id="fo-v" type="range" min="0" max="100" value="${Math.round(c.volumen * 100)}" style="--p:${Math.round(c.volumen * 100)}%" data-e="fo-vol" data-c="fo-vol-fin"><p class="pista">Se hace en el propio móvil, sin descargar nada. Además, con un sonido puesto Android no duerme la app y la campana suena a su hora aunque apagues la pantalla.</p>`; };
acciones['fo-son'] = () => hoja(cuerpoSon(), { parte: 'hojas', cerrar: () => { clearTimeout(prueba); Foco.efectos(); } });
acciones['fo-son-si'] = (el) => { const v = el.dataset.v; D.ajustarFoco('sonido', v); rehoja(cuerpoSon()); clearTimeout(prueba); if (Foco.foco().estado === 'corriendo') { Foco.efectos(); return; } if (v) { ponerFondo(v, D.cfgFoco().volumen, 'Prueba'); prueba = setTimeout(() => Foco.efectos(), 6000); } else Foco.efectos(); };
entradas['fo-vol'] = (el) => volumenFondo(+el.value / 100);
entradas['fo-vol-fin'] = (el) => D.ajustarFoco('volumen', +el.value / 100);

// ---------- ajustes del foco ----------
const fila = (k, n, v, u) => `<div class="fila"><span class="grow f15">${n}</span><button class="paso" data-a="fo-cfg" data-k="${k}" data-d="-1" data-repite aria-label="Menos: ${n}">−</button><b class="num centro" style="min-width:64px">${v}${u}</b><button class="paso" data-a="fo-cfg" data-k="${k}" data-d="1" data-repite aria-label="Más: ${n}">+</button></div>`;
const cuerpoCfg = () => {
  const c = D.cfgFoco(), p = Avisos.situacion(), si = D.cfgAvisos().foco && ['abierta', 'total'].includes(p); return `<h2 class="t2">Cómo es tu foco</h2>${segmentos('fo-ritmo', Object.entries(RITMOS).map(([k, r]) => [k, `${r.trabajo} y ${r.corto}`, r.para]), cual(c), { etiqueta: 'Ritmo' })}<div class="col g12">${fila('trabajo', 'Foco', c.trabajo, ' min')}${fila('corto', 'Descanso corto', c.corto, ' min')}${fila('largo', 'Descanso largo', c.largo, ' min')}${fila('ciclos', 'Largo cada', c.ciclos, '')}</div><p class="pista">Al descanso largo llegas con ${F.minTxt(c.trabajo * c.ciclos)} de foco.${c.corto < 15 && c.trabajo * c.ciclos > 120 ? ' Es mucho: prueba con un ciclo menos.' : ''} No hay un ritmo mejor para todo el mundo: si te cortas a medias, alarga; si te distraes, acorta.</p>
  <div>${interruptor('fo-sw', c.auto, 'Encadenar los focos', 'Al acabar el descanso, el siguiente empieza solo', 'data-k="auto"')}${interruptor('fo-sw', c.campana, 'Campana al terminar', '', 'data-k="campana"')}${puedeEncendida() ? interruptor('fo-sw', c.pantalla, 'Pantalla encendida', 'En el foco y en el descanso corto', 'data-k="pantalla"') : ''}
  ${p === 'no' ? '' : interruptor('fo-avisos', si, 'Avisarme si estoy en otra app', p === 'negado' ? 'Android los tiene bloqueados. Mira cómo activarlos en Ajustes → Avisos' : 'Una notificación al terminar')}</div>
  ${p === 'total' && si ? '' : '<p class="pista">Con la pantalla apagada y sin sonido de fondo, Android puede retrasar la campana. El tiempo se cuenta bien igualmente.</p>'}`;
};
export const ajustesFoco = () => hoja(cuerpoCfg(), { parte: 'hojas' });
acciones['fo-ajustes'] = ajustesFoco;
/** Tres ritmos de partida. Cuanto más largo el foco, más largo el descanso. */
const RITMOS = { clasico: { trabajo: 25, corto: 5, largo: 15, ciclos: 4, para: 'el clásico' }, medio: { trabajo: 50, corto: 10, largo: 25, ciclos: 2, para: 'para estudiar' }, fondo: { trabajo: 90, corto: 20, largo: 30, ciclos: 2, para: 'a fondo' } };
const DE_RITMO = ['trabajo', 'corto', 'largo', 'ciclos'], cual = (c) => Object.keys(RITMOS).find((k) => DE_RITMO.every((x) => RITMOS[k][x] === c[x])) || '';
acciones['fo-ritmo'] = (el) => { const r = RITMOS[el.dataset.v]; for (const k of DE_RITMO) if (D.cfgFoco()[k] !== r[k]) D.ajustarFoco(k, r[k]); vibrar(8); rehoja(cuerpoCfg()); };
const TOPES = { trabajo: [5, 120, 5], corto: [1, 30, 1], largo: [5, 60, 5], ciclos: [2, 8, 1] };
acciones['fo-cfg'] = (el) => { const k = el.dataset.k, [a, b, paso] = TOPES[k], v = D.cfgFoco()[k], n = Math.min(b, Math.max(a, v + paso * +el.dataset.d)); if (n !== v) { D.ajustarFoco(k, n); vibrar(5); } rehoja(cuerpoCfg()); };
acciones['fo-sw'] = (el) => { const k = el.dataset.k, v = !D.cfgFoco()[k]; D.ajustarFoco(k, v); if (k === 'campana' && v) sonar('foco'); Foco.efectos(); rehoja(cuerpoCfg()); };
acciones['fo-avisos'] = async () => {
  const puede = ['abierta', 'total'].includes(Avisos.situacion()), si = !(puede && D.cfgAvisos().foco); D.ajustarAvisos('foco', si); const p = si ? await Avisos.encender() : '';
  aviso(!si ? 'Sin aviso al terminar.' : ['abierta', 'total'].includes(p) ? 'Listo: te avisaré cuando termine.' : p === 'negado' ? 'Android los tiene bloqueados. Mira cómo activarlos en Ajustes → Avisos.' : 'Sin avisos por ahora.'); if (nav.hayHoja()) rehoja(cuerpoCfg());
};
