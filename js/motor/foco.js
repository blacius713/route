// Lleva el temporizador de foco en marcha, estés en la pantalla que estés.
import * as F from '../logica/foco.js';
import * as D from '../datos.js';
import { recuerda, recordar } from '../nucleo/memoria.js';
import { sonar, ponerFondo, quitarFondo, fondoPuesto, volumenFondo, despertarAudio } from '../nucleo/sonido.js';
import { pantallaEncendida, notificar, quitarAviso } from '../nucleo/movil.js';
import { pintarPronto } from '../nucleo/pintar.js';
import { vibrar } from '../nucleo/ui.js';
import { cuenta } from '../logica/bloqueo.js';
import { IDEAS, elegir } from '../logica/pausa.js';

export const foco = () => recuerda('foco') || F.parado();
export const enMarcha = () => foco().estado !== 'parado';
/** En un foco, corriendo o en pausa. Un descanso no cuenta: desde él se puede empezar otro. */
export const enFoco = () => enMarcha() && foco().fase === 'foco';
/** Lo último que ha terminado, para preguntar dónde lo dejas. */
export const reciente = () => recuerda('focoHecho');
export const olvidarReciente = () => { recordar('focoHecho', null); pintarPronto(); };
export const cambiarReciente = (parche) => { const r = reciente(); if (r) { recordar('focoHecho', { ...r, ...parche }); pintarPronto(); } };

let oyente = null;
/** Avisa cada vez que el temporizador arranca, para o cambia de duración. */
export const alCambiar = (f) => { oyente = f; };
function poner(t) { recordar('foco', t); efectos(); if (oyente) oyente(t); pintarPronto(); }
/** Pone o quita sonido y pantalla encendida según lo que esté pasando. */
export function efectos() {
  const t = foco(), c = D.cfgFoco(), corre = t.estado === 'corriendo';
  pantallaEncendida('foco', corre && c.pantalla && t.fase !== 'largo'); // con la pantalla apagada, la campana puede llegar tarde. En el largo no: a lo mejor te llevas el móvil
  if (corre && c.sonido && (t.fase !== 'largo' || c.auto)) {
    const vol = c.volumen * (t.fase === 'foco' ? 1 : 0.3); if (fondoPuesto() === c.sonido) volumenFondo(vol);
    else ponerFondo(c.sonido, vol, t.fase === 'foco' ? D.nombreRama(t.rama) || 'Foco' : 'Descanso').then((bien) => { if (!bien) alTocar(); });
  } else quitarFondo();
}
let esperando = false;
/** Tras recargar, Android no deja sonar nada hasta el primer toque. */
function alTocar() { if (esperando) return; esperando = true; document.addEventListener('pointerdown', () => { esperando = false; efectos(); }, { once: true }); }

/** A un descanso le pone algo que hacer, y lo recuerda para no repetirlo. */
function conIdea(t, no = '') {
  if (t.fase === 'foco') return t; const c = D.cfgFoco(), ahora = Date.now(), antes = recuerda('ideas') || [], s = D.sesiones()[0];
  const idea = elegir({ min: t.dur / 60000, hora: new Date(ahora).getHours(), antes, sin: c.sinIdeas || [], movido: !!s && ahora - (s.endedAt || s.startedAt) < 3 * 3600000, no }); if (idea) recordar('ideas', [idea, ...antes.filter((k) => k !== idea)]); return { ...t, idea };
}
export function otraIdea() { const t = foco(); if (enMarcha() && t.fase !== 'foco') { recordar('foco', conIdea(t, t.idea)); pintarPronto(); } }

export function empezar(op = {}) {
  despertarAudio(); quitarAviso('foco'); const t = foco(), fase = op.fase || t.fase || 'foco'; if (fase === 'foco') recordar('focoHecho', null); // en el descanso aún puedes apuntar dónde lo dejas
  poner(conIdea(F.empezar(D.cfgFoco(), { ciclo: fase === 'foco' && t.fase === 'largo' ? 0 : t.ciclo || 0, ...op, fase }))); vibrar(15);
}
/** Un descanso largo, ahora. */
export function descansar() { const t = foco(); empezar({ fase: 'largo', rama: t.rama || null, tarea: t.tarea || null }); }
/** Abre el móvil antes de que acabe un descanso cerrado. El descanso sigue. */
export function abrir() { poner({ ...foco(), abierto: true }); }
export function pausar() { poner(F.pausar(foco())); vibrar(10); }
export function seguir() { despertarAudio(); poner(F.seguir(foco())); vibrar(10); }
export function alargar(min) { poner(F.alargar(foco(), min)); }
export function cambiar(parche) { recordar('foco', { ...foco(), ...parche }); pintarPronto(); }
/** Termina ahora: apunta lo que lleves (si es foco) y pasa a lo siguiente. */
export function acabarYa() { acabar(Date.now(), true); }
/** Lo para sin apuntar nada. Devuelve cómo deshacerlo: como cuenta con el reloj, sigue donde iría. */
export function descartar() { const t = foco(); poner({ ...F.parado('foco', t.ciclo), libre: t.libre, rama: t.rama, tarea: t.tarea }); return () => { if (!enMarcha()) poner(t); }; }
/** Deja preparada otra fase sin arrancarla: foco, corto, largo o libre (sin límite de tiempo). */
export function elegirFase(fase) { const t = foco(); if (t.estado === 'parado') poner({ ...F.parado(fase === 'libre' ? 'foco' : fase, t.ciclo), libre: fase === 'libre', rama: t.rama, tarea: t.tarea }); }
/** Arranca lo que esté preparado. */
export function arrancar() { const t = foco(); empezar({ libre: !!t.libre && t.fase === 'foco', dura: t.dura || 0, rama: t.rama || null, tarea: t.tarea || null }); }

function acabar(ahora, aMano) {
  const t = foco(), c = D.cfgFoco(); if (t.estado === 'parado') return; const { registro, sigue } = F.terminar(t, c, ahora), tarde = !aMano && ahora - t.fin > 90000, de = { rama: t.rama, tarea: t.tarea };
  const b = recuerda('bloqueo'); if (registro && b && b.id === t.id) Object.assign(registro, cuenta(b)); else if (registro && c.bloqueo !== 'no') registro.despistes = 0;
  if (registro) { D.apuntarFoco(registro); recordar('focoHecho', { id: registro.id, dia: registro.ini, min: registro.min, despistes: registro.despistes, fuera: registro.fuera, rama: registro.rama, tarea: registro.tarea, en: tarde ? t.fin : ahora }); }
  // El descanso empieza solo: si hubiera que pedirlo, se saltaría. El foco siguiente espera tu toque, salvo que los encadenes.
  let n = null, luego = sigue; if (!aMano && (sigue.fase !== 'foco' || (c.auto && !tarde))) {
    n = F.empezar(c, { ...sigue, ...de }, tarde ? t.fin : ahora); if (n.fin > ahora) n = conIdea(n); else { luego = F.siguiente(n, c); n = null; } // con la app cerrada, el descanso también puede haber pasado ya
  }
  if (!aMano && !tarde) {
    if (c.campana) sonar(t.fase === 'foco' ? 'foco' : 'descanso'); vibrar(t.fase === 'foco' ? [160, 90, 160, 90, 240] : [120, 80, 120]);
    notificar(t.fase === 'foco' ? 'Foco terminado: ' + (registro ? registro.min : 0) + ' min' : 'Se acabó el descanso', { cuerpo: t.fase !== 'foco' ? (n ? 'Empieza el siguiente.' : '¿Otro foco?') : `Descansa ${Math.round(n.dur / 60000)} minutos.${n.idea ? ' ' + IDEAS[n.idea].t + '.' : ''}`, ruta: 'hojas', etiqueta: 'foco' });
  }
  if (n) { recordar('foco', n); efectos(); pintarPronto(); return; }
  poner({ ...F.parado(luego.fase, luego.ciclo), ...de, ...(t.libre && registro ? { dura: F.descansoLibre(registro.min) } : {}) }); // tras un rato libre, el descanso va en proporción
}
/** Sin límite de tiempo no hay campana: cada 50 minutos, un toque para que pares cuando te venga bien. */
const RATO = 50; function rato(t, ahora) {
  const lleva = F.dedicado(t, ahora) / 60000, n = Math.floor(lleva / RATO); if (n <= (t.toques || 0)) return; recordar('foco', { ...t, toques: n }); pintarPronto(); if (lleva - n * RATO > 1.5) return; // la app estaba cerrada: a destiempo no suena
  if (D.cfgFoco().campana) sonar('descanso'); vibrar([70, 60, 70]); notificar('Llevas ' + F.minTxt(n * RATO), { cuerpo: 'Cuando acabes lo que tienes entre manos, para un poco.', ruta: 'hojas', etiqueta: 'foco' });
}
/** Cada segundo y al volver a la app. */
export function latido(ahora = Date.now()) { const t = foco(); if (F.vencido(t, ahora)) acabar(ahora, false); else if (t.libre && t.estado === 'corriendo') rato(t, ahora); }
