// Qué hacer en un descanso del foco. Descansa más levantarse y cambiar de sitio que mirar otra pantalla, y una idea concreta
// se hace más que un «descansa». Aquí se elige, y también se mira si llevas demasiado sin parar.
import { clave, mayus, DIAS } from '../nucleo/util.js';

/** t: lo que se propone; corto: su nombre en los ajustes; como: cómo se hace. */
export const IDEAS = {
  anda: { icono: 'pasos', corto: 'Caminar', t: 'Levántate y camina', como: 'Un par de vueltas por casa o por el pasillo.' },
  agua: { icono: 'vaso', corto: 'Agua', t: 'Ve a por agua', como: 'Llena el vaso y bébelo de pie, lejos de la mesa.' },
  estira: { icono: 'estira', corto: 'Estirar', t: 'Estírate de pie', como: 'Cuello, hombros, espalda y piernas. Sin prisa y sin que duela.' },
  ventana: { icono: 'ojo', corto: 'Mirar lejos', t: 'Mira lejos', como: 'Asómate a la ventana y busca lo más lejano que se vea.' },
  respira: { icono: 'viento', corto: 'Respirar', t: 'Respira despacio', como: 'Coge aire por la nariz, coge un poco más y suéltalo largo por la boca. Cinco veces.', practica: 'suspiro' },
  fuera: { icono: 'sitio', corto: 'Salir', t: 'Sal a la calle', como: 'Una vuelta corta, con el móvil en el bolsillo.' },
};
/** Cuándo pega cada una. `movido`: acabas de entrenar. */
const VALE = {
  fuera: ({ min, hora, movido }) => min >= 10 && hora >= 8 && hora < 21 && !movido,
  anda: ({ hora, movido }) => hora >= 7 && hora < 23 && !movido,
  estira: ({ movido }) => !movido,
  ventana: ({ hora }) => hora >= 8 && hora < 20,
};
/**
 * La idea para un descanso de `min` minutos a esa `hora`. Caminar sale uno de cada dos; en medio, la que haga más que no sale.
 * `antes`: las últimas, sin repetir y la más reciente primero. `sin`: las que has quitado. `no`: la que hay puesta, para pedir otra.
 */
export function elegir({ min = 5, hora = 12, antes = [], sin = [], movido = false, no = '' } = {}) {
  const l = Object.keys(IDEAS).filter((k) => !sin.includes(k) && (!VALE[k] || VALE[k]({ min, hora, movido }))), u = antes[0];
  if (!no && l.includes('fuera') && u !== 'fuera') return 'fuera'; if (!no && l.includes('anda') && u !== 'anda' && u !== 'fuera') return 'anda';
  const hace = (k) => (antes.includes(k) ? antes.indexOf(k) : 99), resto = l.filter((k) => k !== (no || u) && (no || (k !== 'anda' && k !== 'fuera'))).sort((a, b) => hace(b) - hace(a)); return resto[0] || l[0] || '';
}

/** Minutos de foco sin un descanso en medio, hasta ahora. `items`: los focos de hoy; `corto`: lo que dura tu descanso corto. */
export function sinParar(items, ahora = Date.now(), corto = 5) {
  const hueco = Math.min(4, corto * 0.8) * 60000; let n = 0, desde = ahora;
  for (const x of [...(items || [])].filter((i) => i.ini && i.min).sort((a, b) => b.ini - a.ini)) { if (desde - (x.ini + x.min * 60000) > hueco) break; n += x.min; desde = x.ini; } return n;
}

/** El paseo a una hora fija, si lo tienes en el calendario: [id, evento]. */
export const paseo = (agenda, hoy = clave()) => agenda.find(([, e]) => e && e.rep && !(e.rep.hasta && e.rep.hasta < hoy) && /(^|\s)(camin|pase[ao]|andar)/i.test(e.titulo || '')) || null;
export function diasTxt(l) {
  const d = [1, 2, 3, 4, 5, 6, 0].filter((x) => (l || []).includes(x)), n = d.map((x) => DIAS[x]); if (n.length === 7) return 'Todos los días'; if (n.length === 5 && d[4] === 5) return 'De lunes a viernes';
  return mayus(n.length > 1 ? n.slice(0, -1).join(', ') + ' y ' + n.at(-1) : n[0] || '');
}
