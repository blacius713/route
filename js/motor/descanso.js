// Descanso entre series: cuenta atrás, vibración al acabar y pantalla encendida mientras dura.
import * as D from '../datos.js';
import { recuerda, recordar } from '../nucleo/memoria.js';
import { sonar } from '../nucleo/sonido.js';
import { pantallaEncendida, notificar } from '../nucleo/movil.js';
import { vibrar } from '../nucleo/ui.js';

/** {queda, total, acabado}: segundos que quedan del descanso; acabado, si ya terminó y toca la serie. */
export function descanso(w = D.actual(), ahora = Date.now()) {
  if (!w || !w.restEndsAt) return { queda: 0, total: 0, acabado: false };
  const queda = Math.max(0, Math.ceil((w.restEndsAt - ahora) / 1000)); return { queda, total: w.restLen || 150, acabado: queda === 0 };
}
export function latido(ahora = Date.now()) {
  const w = D.actual(), d = descanso(w, ahora); pantallaEncendida('descanso', d.queda > 0 && D.ajustes().pantallaDescanso);
  if (!w || !d.acabado || recuerda('descansoAvisado') === w.restEndsAt) return;
  recordar('descansoAvisado', w.restEndsAt); if (ahora - w.restEndsAt > 20000) return; // si acabó hace rato, ya no hace falta
  vibrar([140, 80, 140]); if (D.ajustes().pitidoDescanso) sonar('pitido');
  const ex = w.exercises[w.idx]; notificar('A por la serie', { cuerpo: ex ? ex.name + ' · serie ' + ((ex.sets || []).length + 1) : '', ruta: 'entreno', etiqueta: 'descanso' });
}
