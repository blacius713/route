// Lleva el bloqueo mientras hay un foco en marcha. Una web no puede cerrar otras apps: esto cierra Route, te avisa si te vas y, si tienes
// instalada la app que sí puede, le dice hasta qué hora.
import * as D from '../datos.js';
import * as Foco from './foco.js';
import * as B from '../logica/bloqueo.js';
import { queda } from '../logica/foco.js';
import { recuerda, recordar } from '../nucleo/memoria.js';
import { notificar, quitarAviso } from '../nucleo/movil.js';
import { pintarPronto, vigia } from '../nucleo/pintar.js';
import { huella } from '../nucleo/llave.js';

export const esAndroid = /Android/.test(navigator.userAgent);
/** En el foco y, si así lo has puesto, también en el descanso corto. */
export const cerrado = () => { const t = Foco.foco(), c = D.cfgFoco(); return t.estado === 'corriendo' && c.bloqueo !== 'no' && (t.fase === 'foco' || (t.fase === 'corto' && !!c.sinMovil && !t.abierto)); };
/** Solo en el foco se mira si te vas: en el descanso da igual dónde estés. */
const vigila = () => cerrado() && Foco.foco().fase === 'foco';
const estado = () => { const b = recuerda('bloqueo'), t = Foco.foco(); return b && b.id === t.id ? b : B.limpio(t.id); };
const poner = (b) => recordar('bloqueo', b, { luego: false });
/** Una salida larga sin aclarar: {ini, seg}. */
export const porAclarar = () => (vigila() ? estado().duda : null);
export function aclarar(despiste) { poner(B.aclarar(estado(), despiste)); pintarPronto(); }

/** Con el foco cerrado, cualquier pantalla lleva a la del bloqueo. */
vigia.desvio = (ruta) => (cerrado() && ruta !== 'bloqueo' ? { ruta: 'bloqueo' } : null);

let por = null, olvida = 0;
/** Sales por uno de los botones permitidos: no cuenta como irse. */
export function salePor(k) { por = k; clearTimeout(olvida); olvida = setTimeout(() => { if (document.visibilityState === 'visible') por = null; }, 5000); }
document.addEventListener('visibilitychange', () => {
  if (!vigila()) return; if (document.visibilityState === 'hidden') {
    poner(B.alIrse(estado(), por, Date.now())); const t = Foco.foco(), min = Math.ceil(queda(t) / 60000);
    if (!por && !D.cfgFoco().nativo) notificar('Sigues en foco', { cuerpo: t.libre ? 'Toca para volver.' : (min === 1 ? 'Queda 1 minuto.' : `Quedan ${min} minutos.`) + ' Toca para volver.', ruta: 'bloqueo', etiqueta: 'foco', callado: true }); return;
  }
  por = null; quitarAviso('foco'); poner(B.alVolver(estado(), Date.now())); pintarPronto();
});

// ---------- la llave ----------
export const llave = () => D.cfgFoco().llave || null;
export const salidas = () => B.salidasQueQuedan(D.cfgFoco().salidas);
export async function guardarLlave(leido, tipo) { D.ajustarFoco('llave', { h: await huella(leido), tipo, creada: Date.now() }); D.ajustarFoco('bloqueo', 'llave'); }
export const abre = async (leido) => { const l = llave(); return !!l && l.h === (await huella(leido)); };
export function gastarSalida() { D.ajustarFoco('salidas', [...(D.cfgFoco().salidas || []), Date.now()].slice(-12)); }

// ---------- la app que cierra las demás ----------
let dicho = '';
/** Le cuenta el plan. Android solo deja hacerlo justo después de un toque tuyo; por eso, si los focos van encadenados, se manda la serie entera. */
export function contarAlMovil() {
  const c = D.cfgFoco(); if (!c.nativo || !esAndroid) return; const l = c.bloqueo === 'no' ? [] : B.bloques(Foco.foco(), c), deja = B.paquetes(c.apps), firma = l.length ? l.map((x) => x.join('-')).join('_') + deja : '';
  if (firma === dicho || (!firma && !dicho) || !(navigator.userActivation && navigator.userActivation.isActive)) return; dicho = firma; salePor('nativo'); location.href = B.enlaceNativo(l, location.origin + location.pathname + '#/hojas', deja);
}
Foco.alCambiar(contarAlMovil);
