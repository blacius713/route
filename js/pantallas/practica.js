// Una práctica: elegir cuánto, hacerla y terminar. Mientras dura, la pantalla se queda en negro con lo justo.
import { pantallas, acciones, pintarPronto } from '../nucleo/pintar.js';
import { esc, clave, sumarDias, suma, plural, reloj } from '../nucleo/util.js';
import { ic } from '../nucleo/iconos.js';
import { cabecera, segmentos, interruptor, aviso, vibrar } from '../nucleo/ui.js';
import { hayVoz } from '../nucleo/movil.js';
import { sonar } from '../nucleo/sonido.js';
import * as nav from '../nucleo/nav.js';
import * as D from '../datos.js';
import * as M from '../motor/practica.js';
import { PRACTICAS } from '../logica/practicas.js';
import { vaPractica } from '../logica/rumbo.js';
import { rio, alAgua } from '../dibujo/rio.js';
import { objeto } from '../dibujo/objeto.js';

const minutos = (tipo) => { const l = PRACTICAS[tipo].minutos, m = (D.cfgMedita().min || {})[tipo]; return l.includes(m) ? m : l[0]; };
const dibujo = (tipo, clase = '') => (tipo === 'rio' ? `<div class="pr-rio ${clase}" data-a="pr-suelta" data-clave="dib" data-fijo="rio">${rio()}</div>` : `<div class="pr-dib ${clase}" data-clave="dib" data-fijo="dib${clase}">${objeto('piedra', 'viva')}</div>`);

function antes(tipo, P) {
  const c = D.cfgMedita(), voz = P.aire || P.guion.length; return `${cabecera(P.nombre, P.corto)}${dibujo(tipo, 'quieto')}<p class="f16 soft centro pr-que">${P.que}</p>
    ${segmentos('pr-min', P.minutos.map((m) => [m, m + ' min']), minutos(tipo), { etiqueta: 'Cuánto tiempo' })}<button class="btn btn-acc" data-a="pr-empieza">${ic('play', 16)}Empezar</button>
    <div>${voz ? interruptor('pr-sw', c.voz && hayVoz(), 'Voz', hayVoz() ? 'La del móvil. También se lee en pantalla' : 'Tu móvil no tiene voz en español: se lee en pantalla', 'data-k="voz"') : ''}${interruptor('pr-sw', c.campanas, 'Campanas', '', 'data-k="campanas"')}${interruptor('pr-sw', c.vibrar, 'Vibrar', P.aire ? 'Un toque al coger aire y otro al soltarlo, para cerrar los ojos' : 'Al empezar y al acabar', 'data-k="vibrar"')}</div>
    <p class="nota">${P.porque}${P.fuente ? ` <a href="${P.fuente}" target="_blank" rel="noopener">El estudio</a>.` : ''}</p><p class="pista">A algunas personas meditar les sienta mal: más ansiedad o malestar. Si te pasa, para y haz otra cosa; no es que lo hagas mal.</p>`;
}
function marcha(s, tipo, P) {
  const largo = s.txt.length > 20 ? s.txt : ''; return `<h1 class="sr">${P.nombre}</h1><div class="fila entre"><button class="btn-ic llano" data-a="pr-deja" aria-label="Terminar">${ic('x')}</button><span class="num nota f15" data-tic="queda" role="timer"></span><span style="width:44px"></span></div>
    <div class="pr-centro">${dibujo(tipo, P.aire ? '' : 'vivo')}<div class="pr-pie">${P.aire ? '<b class="pr-fase" data-fijo="fase"></b>' : ''}<p class="pr-txt" role="status" data-clave="t${s.i}">${esc(largo)}</p></div></div>${tipo === 'rio' ? '<p class="pista centro">Toca el agua para soltar un pensamiento en una hoja</p>' : ''}
    <button class="btn-llano centro pr-pausa" data-a="pr-pausa">${ic(s.pausa ? 'play' : 'pausa', 18)}${s.pausa ? 'Seguir' : 'Pausar'}</button>`;
}
function hecha(u, P) {
  const hoy = clave(), sem = D.diasMedita().filter(([k]) => k > sumarDias(hoy, -7) && k <= hoy), tot = suma(sem, ([, d]) => suma(d.items || [], (x) => x.min)), v = vaPractica(D.practicaPuesta(), D.diasMedita()); return `<div class="pr-centro">${dibujo('fin', 'lleno')}<h1 class="t1 centro">${plural(u.min, 'minuto', 'minutos')} para ti</h1><p class="nota f15 centro">${v ? (v.cumplido ? 'Objetivo de la semana, hecho.' : `Llevas ${v.hechos} de ${v.de} días esta semana.`) : tot > u.min ? `${tot} en los últimos siete días.` : P.nombre + '.'}</p></div>
    <button class="btn btn-acc" data-a="volver">Listo</button><button class="btn" data-a="apuntar" data-destino="duda">${ic('lapiz', 17)}Escribir lo que haya salido</button>`;
}

pantallas.practica = {
  parte: 'raices', padre: 'raices', clase: 'practica',
  html(p) { const P = PRACTICAS[p.id], s = M.enCurso(), u = M.recien(); if (!P) return { ir: 'raices' }; document.body.classList.toggle('en-practica', !!s); return s && s.tipo === p.id ? marcha(s, p.id, P) : u && u.tipo === p.id ? hecha(u, P) : antes(p.id, P); },
  tic() { const s = M.enCurso(), q = document.querySelector('[data-tic=queda]'); if (s && q) q.textContent = reloj(Math.max(0, s.plan.total - M.van()) * 1000); },
  alSalir() { document.body.classList.remove('en-practica'); if (M.enCurso()) { const n = M.acabar(); if (n) aviso(plural(n, 'minuto apuntado.', 'minutos apuntados.')); } M.olvidar(); },
};
let dicho = null;
M.oyentes(() => { const s = M.enCurso(); if (s && s.tipo === 'rio' && s.txt !== dicho) { dicho = s.txt; const r = document.querySelector('.pr-rio'); if (r) alAgua(r, 20, r.clientHeight * (0.3 + Math.random() * 0.4)); } pintarPronto(); }, (r) => {
  const d = document.querySelector('.pr-dib'); if (!d) return; d.style.setProperty('--aire', r ? r.aire.toFixed(3) : '0.2'); const f = document.querySelector('.pr-fase'), t = r ? r.txt : ''; if (f && f.textContent !== t) f.textContent = t;
});

acciones['pr-min'] = (el) => { const tipo = nav.ahora().p.id; D.ajustarMedita('min', { ...(D.cfgMedita().min || {}), [tipo]: +el.dataset.v }); vibrar(6); };
acciones['pr-sw'] = (el) => { const k = el.dataset.k, v = !D.cfgMedita()[k]; D.ajustarMedita(k, v); if (v && k === 'campanas') sonar('media'); if (v && k === 'vibrar') vibrar(40); };
acciones['pr-empieza'] = () => { const tipo = nav.ahora().p.id; dicho = null; M.empezar(tipo, minutos(tipo)); scrollTo(0, 0); };
acciones['pr-pausa'] = () => { const s = M.enCurso(); if (!s) return; if (s.pausa) M.seguir(); else M.pausar(); };
acciones['pr-deja'] = () => { if (!M.acabar()) aviso('Menos de un minuto: no se apunta.'); };
acciones['pr-suelta'] = (el, ev) => { if (!M.enCurso()) return; const c = el.getBoundingClientRect(); alAgua(el, ev.clientX - c.left, ev.clientY - c.top); vibrar(6); };
