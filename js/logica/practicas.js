// Las prácticas de Mente: guiones propios y el reparto en el tiempo.
// Cada frase lleva un nivel: 1 va siempre; 2 y 3 solo entran si la sesión es lo bastante larga para dejar silencio alrededor.

const R = (fases) => ({ fases, ciclo: fases.reduce((s, f) => s + f.d, 0) });
export const PRACTICAS = {
  suspiro: {
    nombre: 'Suspiro cíclico', icono: 'viento', minutos: [1, 3, 5], corto: 'Bajar la tensión rápido',
    que: 'Dos inhalaciones seguidas por la nariz y una exhalación larga por la boca.',
    porque: 'En un ensayo con 111 personas, cinco minutos al día de ejercicios de respiración mejoraron el ánimo más que la meditación de atención, y este fue el que mejor funcionó.',
    fuente: 'https://pubmed.ncbi.nlm.nih.gov/36630953/',
    aire: R([{ f: 'inhala', d: 3, hasta: 0.85, txt: 'Coge aire' }, { f: 'inhala', d: 1.2, hasta: 1, txt: 'un poco más' }, { f: 'exhala', d: 6.3, hasta: 0, txt: 'y suelta' }]),
    antes: 'Coge aire por la nariz. Cuando parezca que ya no cabe, coge un poco más. Y suéltalo largo, por la boca.', medio: 'Sin forzar. Que salir dure el doble que entrar.', fin: 'Listo. Nota un momento cómo te has quedado.',
  },
  lenta: {
    nombre: 'Respiración lenta', icono: 'luna', minutos: [2, 5, 10], corto: 'Antes de dormir o de un examen',
    que: 'Cuatro segundos para coger aire y seis para soltarlo.', porque: 'Respirar despacio, con la salida más larga que la entrada, suele calmar. Si te mareas, vuelve a tu ritmo normal.',
    aire: R([{ f: 'inhala', d: 4, hasta: 1, txt: 'Coge aire' }, { f: 'exhala', d: 6, hasta: 0, txt: 'Suelta' }]),
    antes: 'Cuatro segundos para coger aire y seis para soltarlo. Por la nariz, y sin llenarte del todo.', medio: 'Deja que el aire salga solo, sin empujar.', fin: 'Ya está. Sigue a tu ritmo.',
  },
  atencion: {
    nombre: 'Atención a la respiración', icono: 'ojo', minutos: [3, 5, 10], corto: 'Entrenar volver a lo que importa',
    que: 'Notar el aire, irse a otra cosa y volver. Lo que se entrena es volver.', porque: 'Para empezar, las sesiones cortas funcionan al menos igual de bien que las largas.', fuente: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10673854/',
    guion: [
      [1, 'Busca una postura cómoda, con la espalda recta pero sin rigidez. Cierra los ojos o deja la mirada quieta en un punto.', 1],
      [2, 'Nota el peso del cuerpo donde se apoya. Durante unos minutos no hay nada más que hacer.', 1],
      [1, 'Busca dónde sientes mejor la respiración: la nariz, el pecho o la barriga. Quédate ahí.', 2],
      [2, 'No la cambies. Deja que el aire entre y salga como quiera, y acompáñalo.', 2],
      [1, 'Te irás a pensar en otra cosa. Pasa siempre y no es un fallo: darte cuenta es justo el ejercicio.', 3],
      [3, 'Cuando ocurra, ponle nombre por dentro: pensando. Y vuelve al aire, sin prisa.', 3],
      [2, 'Sigue una respiración entera: el principio, el medio, el final y la pausa de después.', 3],
      [3, 'Si aparece una sensación incómoda, mírala un momento con curiosidad. Luego, vuelve.', 3],
      [1, '¿Dónde está ahora tu atención? Sea donde sea, tráela de vuelta con suavidad.', 3],
      [3, 'Nota la diferencia entre el aire que entra, más fresco, y el que sale, más templado.', 3],
      [2, 'Unas respiraciones más así, de una en una.', 3],
      [1, 'Abre la atención al cuerpo entero, a los sonidos, a la habitación.', 1.5],
      [1, 'Cuando quieras, mueve las manos y abre los ojos.', 0.5],
    ],
  },
  cuerpo: {
    nombre: 'Recorrido por el cuerpo', icono: 'capas', minutos: [5, 10, 15], corto: 'Soltar el cuerpo tras el día o el entreno',
    que: 'De los pies a la cabeza, notando cada zona sin arreglar nada.', porque: 'Va bien en la cama y a última hora. Si te duermes, también vale.',
    guion: [
      [1, 'Colócate de forma que el cuerpo no tenga que sujetarse. Cierra los ojos si te apetece.', 1],
      [1, 'Vamos a recorrerlo de abajo arriba. No hay que relajar nada a la fuerza: solo notar lo que haya.', 1],
      [1, 'Los pies. El peso, la temperatura, el roce con lo que tocan.', 2],
      [2, 'Los tobillos y los gemelos. Si hay cansancio, nótalo sin juzgarlo.', 2],
      [1, 'Las rodillas y los muslos. Deja que pesen.', 2],
      [1, 'La cadera y la zona baja de la espalda. Imagina que el aire llega hasta ahí y hace un poco de sitio.', 2.5],
      [2, 'La barriga. Cómo sube y baja sola.', 2],
      [3, 'El pecho y la parte alta de la espalda. Quizá notes el latido; quizá no. Las dos cosas valen.', 2],
      [1, 'Las manos, dedo a dedo. Luego, las muñecas y los brazos.', 2],
      [1, 'Los hombros. Si están subidos, déjalos caer la próxima vez que sueltes el aire.', 2],
      [1, 'El cuello y la mandíbula. Separa un poco los dientes.', 2],
      [2, 'Los ojos, la frente, la cabeza entera. Suaviza la cara, como cuando nadie mira.', 2],
      [3, 'Si alguna zona se queja, pasa un momento con ella y sigue. No hay que arreglarla ahora.', 2],
      [1, 'Ahora, el cuerpo entero a la vez, respirando.', 3],
      [1, 'Vuelve poco a poco. Mueve los dedos, respira hondo y abre los ojos cuando quieras.', 0.5],
    ],
  },
  rio: {
    nombre: 'Hojas en el río', icono: 'hoja', minutos: [3, 5, 10], corto: 'Cuando algo no deja de dar vueltas',
    que: 'Dejar cada pensamiento en una hoja y mirar cómo se lo lleva el agua.', porque: 'Es un ejercicio clásico de la terapia de aceptación: no se discute con el pensamiento, se le quita el mando.',
    guion: [
      [1, 'Busca una postura cómoda y deja que la respiración vaya a su ritmo.', 1],
      [1, 'Imagina un río tranquilo. De vez en cuando, pasa una hoja flotando.', 1.5],
      [1, 'Cuando aparezca un pensamiento, ponlo en una hoja y mira cómo se lo lleva la corriente. Da igual si es bueno, malo o tonto.', 3],
      [2, 'No empujes el río ni corras detrás de ninguna hoja.', 2.5],
      [2, 'Si una vuelve, ponla otra vez en el agua. Puede volver las veces que quiera.', 3],
      [1, 'Si te descubres dentro del río, dándole vueltas a algo, no pasa nada. Sal a la orilla y sigue mirando.', 3],
      [3, 'Quizá aparezca: esto no me sale. Ese también es un pensamiento. A la hoja.', 3],
      [3, 'Fíjate en que hay alguien que mira. Los pensamientos pasan; quien mira se queda.', 3],
      [1, 'Deja el río y vuelve un momento a la respiración.', 1.5],
      [1, 'Abre los ojos. Lo importante seguirá aquí si lo necesitas. Lo demás puede irse.', 0.5],
    ],
  },
  silencio: { nombre: 'Silencio', icono: 'campana', minutos: [3, 5, 10, 20], corto: 'Solo una campana al empezar y al acabar', que: 'Sin voz ni instrucciones, para cuando ya sabes lo que quieres hacer.', porque: 'En las sesiones largas suena una campana suave a la mitad.', guion: [] },
};
export const ORDEN = ['suspiro', 'lenta', 'atencion', 'rio', 'cuerpo', 'silencio'];

/** Cuál proponer ahora y por qué: [tipo, motivo]. `examen`: días que faltan para el próximo, o null. */
export function sugerida({ hora, examen = null, entrenado = false, dudas = 0, ultima = null }) {
  if (hora >= 22 || hora < 5) return ['lenta', 'Para ir bajando antes de dormir'];
  if (examen === 0 || examen === 1) return ['suspiro', (examen ? 'Mañana' : 'Hoy') + ' tienes examen. Con un minuto ya se nota'];
  if (entrenado) return ['cuerpo', 'Para soltar el cuerpo después de entrenar'];
  if (dudas >= 3) return ['rio', 'Hay varias cosas dando vueltas'];
  return PRACTICAS[ultima] ? [ultima, 'La última que hiciste'] : ['atencion', 'Unos minutos para volver a lo que importa'];
}

/** Segundos que tarda la voz en decir una frase, tirando a largo para que no se pisen. */
export const tardaEnDecir = (t) => 0.8 + t.length / 12.5;

/** Reparte la práctica en el tiempo: {total, eventos:[{t, voz|campana}], aire?:{desde, ciclos, ciclo, fases}} */
export function planear(tipo, minutos) {
  const p = PRACTICAS[tipo], total = minutos * 60, ev = [{ t: 0, campana: 'inicio' }]; let aire = null;
  if (p.aire) {
    const desde = 2.5 + tardaEnDecir(p.antes) + 1.5, cierre = tardaEnDecir(p.fin) + 3; const ciclos = Math.floor((total - desde - cierre) / p.aire.ciclo);
    ev.push({ t: 2.5, voz: p.antes });
    for (let c = 0; c < Math.min(2, ciclos); c++) { let t = desde + c * p.aire.ciclo; for (const f of p.aire.fases) { ev.push({ t, voz: f.txt }); t += f.d; } }
    if (ciclos >= 9) ev.push({ t: desde + Math.round(ciclos / 2) * p.aire.ciclo - 0.2 - Math.min(5, tardaEnDecir(p.medio)), voz: p.medio });
    if (ciclos >= 4) ev.push({ t: desde + (ciclos - 1) * p.aire.ciclo - 1.4, voz: 'La última.' });
    ev.push({ t: desde + ciclos * p.aire.ciclo + 1, voz: p.fin }); aire = { desde, ciclos, ciclo: p.aire.ciclo, fases: p.aire.fases };
  } else if (p.guion.length) {
    // el nivel más completo que deje al menos la mitad del tiempo en silencio
    let g = []; for (const n of [3, 2, 1]) { g = p.guion.filter((x) => x[0] <= n); if (g.reduce((s, x) => s + tardaEnDecir(x[1]), 0) <= total * 0.5) break; }
    const habla = g.reduce((s, x) => s + tardaEnDecir(x[1]), 0), pesos = g.reduce((s, x) => s + x[2], 0), hueco = (total - 4 - 2 - habla) / pesos; let t = 4;
    for (const [, txt, w] of g) { ev.push({ t, voz: txt }); t += tardaEnDecir(txt) + w * hueco; }
  } else if (minutos >= 10) ev.push({ t: total / 2, campana: 'media' });
  ev.push({ t: total, campana: 'fin' });
  return { total, eventos: ev.sort((a, b) => a.t - b.t), aire };
}

/** En qué punto de la respiración estamos: {fase, txt, p (0-1), aire (0 vacío, 1 lleno), n} o null si aún no toca. */
export function respiracion(plan, t) {
  const a = plan.aire; if (!a || t < a.desde || t >= a.desde + a.ciclos * a.ciclo) return null;
  const n = Math.floor((t - a.desde) / a.ciclo); let r = (t - a.desde) - n * a.ciclo, de = 0;
  for (const f of a.fases) { if (r < f.d) { const p = r / f.d, s = (1 - Math.cos(Math.PI * p)) / 2; return { fase: f.f, txt: f.txt, p, aire: de + (f.hasta - de) * s, n, quedan: a.ciclos - n }; } r -= f.d; de = f.hasta; }
  return null;
}
