// La curva de un muelle de verdad, escrita para CSS. Lo que hace que algo parezca tener peso no es que dure más, sino cómo frena.
// Los números (cuánto se amortigua y con qué fuerza tira) son los que publica Material 3 para Android.

/** `freno`: 1 llega y se para, por debajo se pasa un poco y vuelve. `fuerza`: cuanto más alta, más deprisa. */
export function muelle(freno, fuerza, pasos = 28) {
  const w = Math.sqrt(fuerza), fin = 7 / (freno * w), d = w * Math.sqrt(1 - freno * freno), p = [];
  for (let i = 0; i <= pasos; i++) { const t = (fin * i) / pasos; p.push(i === pasos ? 1 : Math.round((1 - Math.exp(-freno * w * t) * (Math.cos(d * t) + ((freno * w) / d) * Math.sin(d * t))) * 1000) / 1000); }
  return { duration: Math.round(fin * 1000), easing: `linear(${p.join(', ')})` };
}
/** Lo que se toca: botones, casillas, interruptores. Rebota un poco. */
export const TOQUE = muelle(0.6, 800);
/** Lo que cambia de sitio dentro de una pantalla: filas, pestañas, la hoja que sueltas a medias. */
export const PIEZA = muelle(0.8, 380);
/** Una pantalla entera. */
export const PANTALLA = muelle(0.9, 300);
