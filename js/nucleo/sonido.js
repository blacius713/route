// Sonido hecho en el propio móvil: campanas y ruido de fondo. No se descarga ni un archivo de audio.
let ctx = null;
/** Hay que llamarlo desde un toque: los navegadores no dejan sonar nada antes. */
export function despertarAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    if (ctx.state !== 'running') ctx.resume();
  } catch (e) { ctx = null; }
  return ctx;
}
const listo = () => ctx && ctx.state === 'running';

/** Un golpe de cuenco: varios parciales que se apagan a distinta velocidad. */
function golpe({ f = 392, dura = 4, vol = 0.3, en = 0, parciales = [[1, 1, 1], [2.71, 0.42, 0.62], [4.9, 0.16, 0.34], [7.6, 0.06, 0.18]] }) {
  const t = ctx.currentTime + en, s = ctx.createGain(); s.gain.value = vol; s.connect(ctx.destination);
  for (const [m, a, d] of parciales) for (const desafine of [-0.6, 0.6]) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * m + desafine; // dos casi iguales: ese latido suave de las campanas
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a / 2, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dura * d);
    o.connect(g); g.connect(s); o.start(t); o.stop(t + dura * d + 0.05);
  }
}
export const TIMBRES = {
  inicio: () => golpe({ f: 264, dura: 7, vol: 0.32 }),
  media: () => golpe({ f: 330, dura: 5, vol: 0.2 }),
  fin: () => { golpe({ f: 264, dura: 7, vol: 0.32 }); golpe({ f: 264, dura: 8, vol: 0.26, en: 2.6 }); golpe({ f: 198, dura: 9, vol: 0.26, en: 5.2 }); },
  foco: () => { golpe({ f: 523, dura: 2.6, vol: 0.34 }); golpe({ f: 659, dura: 3.4, vol: 0.34, en: 0.32 }); },
  descanso: () => { golpe({ f: 659, dura: 2.2, vol: 0.32 }); golpe({ f: 440, dura: 3.2, vol: 0.32, en: 0.32 }); },
  pitido: () => { for (const [en, f] of [[0, 880], [0.16, 880], [0.32, 1175]]) golpe({ f, dura: 0.35, vol: 0.4, en, parciales: [[1, 1, 1], [2, 0.3, 0.5]] }); },
};
export function sonar(cual) { if (!despertarAudio()) return false; try { if (listo()) TIMBRES[cual](); else ctx.resume().then(() => TIMBRES[cual]()).catch(() => {}); return true; } catch (e) { return false; } }

// ---------- ruido de fondo ----------
export const FONDOS = { marron: 'Ruido marrón', lluvia: 'Lluvia', mar: 'Mar', rosa: 'Ruido rosa' };
const FM = 16000, LARGO = 24, CRUCE = 3; // segundos que suena cada mitad y lo que se solapan
const hechos = {};

function muestras(tipo) {
  // Cada archivo tiene la mitad en silencio. Suenan dos copias desfasadas: cuando una vuelve a empezar está callada,
  // así que el salto del bucle no se oye y no hace falta ningún temporizador.
  const n = LARGO * FM, periodo = 2 * (LARGO - CRUCE) * FM, out = new Float32Array(periodo); let b0 = 0, b1 = 0, b2 = 0, marr = 0, gota = 0, tono = 0, fase = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1; let v;
    b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; const rosa = (b0 + b1 + b2 + w * 0.1848) * 0.14;
    marr = (marr + 0.022 * w) / 1.022;
    if (tipo === 'marron') v = marr * 3.4;
    else if (tipo === 'rosa') v = rosa * 1.5;
    else if (tipo === 'mar') { const o = (Math.sin((2 * Math.PI * i) / (FM * 10.5)) + Math.sin((2 * Math.PI * i) / (FM * 7) + 1)) / 2; v = (marr * 2.6 + rosa * 0.8) * (0.28 + 0.72 * Math.max(0, 0.5 + 0.5 * o) ** 2); } else {
      if (Math.random() < 0.0011) { gota = 0.12 + Math.random() * 0.25; tono = 1400 + Math.random() * 3200; fase = 0; } gota *= 0.992; fase += (2 * Math.PI * tono) / FM; v = rosa * 0.95 + marr * 0.7 + Math.sin(fase) * gota * 0.22;
    }
    const e = Math.min(1, i / (CRUCE * FM), (n - i) / (CRUCE * FM)); out[i] = v * Math.sin((Math.PI / 2) * e); // entrada y salida de igual potencia
  }
  return out;
}
function wav(m) {
  const b = new ArrayBuffer(44 + m.length * 2), d = new DataView(b), s = (o, t) => [...t].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
  s(0, 'RIFF'); d.setUint32(4, 36 + m.length * 2, true); s(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, FM, true); d.setUint32(28, FM * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); s(36, 'data'); d.setUint32(40, m.length * 2, true);
  const v = new Int16Array(b, 44); for (let i = 0; i < m.length; i++) v[i] = Math.max(-1, Math.min(1, m[i])) * 32000;
  return new Blob([b], { type: 'audio/wav' });
}

let suena = null, bajando = 0;
/**
 * Pone un fondo. Va por <audio>, no por Web Audio: así Android trata la app como si pusiera música,
 * no la congela con la pantalla apagada y la campana suena a su hora.
 */
export async function ponerFondo(tipo, vol = 0.5, titulo = 'Foco') {
  clearInterval(bajando);
  if (suena && suena.tipo === tipo) { volumenFondo(vol); try { await Promise.all(suena.a.map((x) => x.play())); return true; } catch (e) { return false; } }
  quitarFondo({ seco: true }); if (!FONDOS[tipo]) return false;
  const url = hechos[tipo] || (hechos[tipo] = URL.createObjectURL(wav(muestras(tipo))));
  const a = [0, LARGO - CRUCE].map((t) => { const x = new Audio(url); x.loop = true; x.volume = vol; x.currentTime = t; return x; });
  suena = { tipo, a };
  try {
    await Promise.all(a.map((x) => x.play()));
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: titulo, artist: 'Route', artwork: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }] });
    return true;
  } catch (e) { suena = null; return false; }
}
export function volumenFondo(v) { if (suena) suena.a.forEach((x) => { x.volume = Math.min(1, Math.max(0, v)); }); }
export const fondoPuesto = () => (suena ? suena.tipo : '');
export function quitarFondo({ seco = false } = {}) {
  clearInterval(bajando); if (!suena) return; const s = suena; suena = null;
  const fin = () => { s.a.forEach((x) => { x.pause(); x.removeAttribute('src'); }); if ('mediaSession' in navigator && !suena) navigator.mediaSession.metadata = null; };
  if (seco) { fin(); return; }
  let n = 12; const v = s.a[0].volume; bajando = setInterval(() => { n--; s.a.forEach((x) => { x.volume = Math.max(0, (v * n) / 12); }); if (n <= 0) { clearInterval(bajando); fin(); } }, 60);
}
