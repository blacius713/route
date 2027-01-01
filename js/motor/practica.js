// Lleva una práctica en marcha: las campanas, la voz y la respiración, cada cosa a su hora. Cuenta con el reloj, así que salir un momento no la descuadra.
import { planear, respiracion } from '../logica/practicas.js';
import * as D from '../datos.js';
import { uid } from '../nucleo/util.js';
import { despertarAudio, sonar } from '../nucleo/sonido.js';
import { decir, callar, pantallaEncendida } from '../nucleo/movil.js';
import { vibrar } from '../nucleo/ui.js';

let s = null, ultima = null, reloj = 0, cuadro = 0, fase = '', avisa = () => {}, aire = () => {};
export const enCurso = () => s;
/** La que acaba de terminar: {tipo, min}. */
export const recien = () => ultima;
export const olvidar = () => { ultima = null; };
export const oyentes = (alCambiar, alRespirar) => { avisa = alCambiar; aire = alRespirar; };
/** Segundos hechos, sin contar las pausas. */
export const van = () => (s ? Math.min(s.plan.total, s.hecho + (s.pausa ? 0 : (Date.now() - s.tramo) / 1000)) : 0);

export function empezar(tipo, min) { despertarAudio(); callar(); ultima = null; s = { id: uid('m'), tipo, min, plan: planear(tipo, min), t0: Date.now(), tramo: Date.now(), hecho: 0, pausa: false, i: 0, txt: '' }; marcha(); }
function marcha() { pantallaEncendida('practica', true); clearInterval(reloj); reloj = setInterval(mirar, 100); cancelAnimationFrame(cuadro); if (s.plan.aire) respira(); mirar(); avisa(); }
function quieta() { clearInterval(reloj); cancelAnimationFrame(cuadro); pantallaEncendida('practica', false); callar(); }

function mirar() {
  if (!s || s.pausa) return; const t = van(), ev = s.plan.eventos, c = D.cfgMedita(); let cambia = false;
  while (s.i < ev.length && ev[s.i].t <= t) {
    const e = ev[s.i++]; if (e.voz) { s.txt = e.voz; cambia = true; } if (t - e.t > 3) continue; // vuelves de otra app: lo que ya pasó no se dice de golpe
    if (e.campana && c.campanas) sonar(e.campana); if (e.campana && c.vibrar) vibrar(e.campana === 'fin' ? [60, 140, 60] : 30); if (e.voz && c.voz) decir(e.voz);
  }
  if (t >= s.plan.total) acabar(true); else if (cambia) avisa();
}
function respira() {
  if (!s || s.pausa) return; const r = respiracion(s.plan, van()), f = r ? r.n + r.txt : ''; aire(r); if (f !== fase) { fase = f; if (r && D.cfgMedita().vibrar) vibrar(r.fase === 'inhala' ? 26 : 12); }
  cuadro = requestAnimationFrame(respira);
}
export function pausar() { if (!s || s.pausa) return; s.hecho = van(); s.pausa = true; quieta(); avisa(); }
export function seguir() { if (!s || !s.pausa) return; despertarAudio(); s.tramo = Date.now(); s.pausa = false; marcha(); }
/** Termina. Si has hecho al menos un minuto, queda apuntado. Devuelve los minutos. */
export function acabar(entera = false) {
  if (!s) return 0; const { id, tipo, t0 } = s, min = entera ? s.min : Math.floor(van() / 60); quieta(); s = null; if (min >= 1) { D.apuntarMedita({ id, ini: t0, min, tipo }); ultima = { tipo, min }; } avisa(); return min;
}
