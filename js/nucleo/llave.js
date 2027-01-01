// La llave: algo físico que dejas lejos y hay que ir a buscar para salir de un foco antes de tiempo. Vale el código de barras de cualquier
// cosa (un bote de la cocina) o una pegatina NFC. No se guarda lo que pone, solo una huella para reconocerlo.
export const puedeCodigo = () => 'BarcodeDetector' in window && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
export const puedeNfc = () => 'NDEFReader' in window;
export async function huella(txt) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('route·llave·' + txt)); return [...new Uint8Array(b)].slice(0, 16).map((x) => x.toString(16).padStart(2, '0')).join(''); }

/** Enseña la cámara en `video` y resuelve con el primer código que vea. `parar` es una señal de AbortController. */
export async function leerCodigo(video, parar) {
  const flujo = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } }), fin = () => flujo.getTracks().forEach((t) => t.stop());
  if (parar.aborted) { fin(); throw new DOMException('', 'AbortError'); } parar.addEventListener('abort', fin);
  try {
    video.srcObject = flujo; await video.play(); const d = new BarcodeDetector();
    while (!parar.aborted) { let l = []; try { l = await d.detect(video); } catch (e) {} const c = l.find((x) => x.rawValue && x.rawValue.length > 3); if (c) return c.format + ':' + c.rawValue; await new Promise((r) => setTimeout(r, 180)); }
    throw new DOMException('', 'AbortError');
  } finally { fin(); }
}
/** Espera a que acerques una pegatina NFC y resuelve con su número. */
export async function leerNfc(parar) {
  const n = new NDEFReader(); await n.scan({ signal: parar });
  return new Promise((si, no) => { parar.addEventListener('abort', () => no(new DOMException('', 'AbortError'))); n.addEventListener('reading', (e) => { if (e.serialNumber) si('nfc:' + e.serialNumber); }); n.addEventListener('readingerror', () => no(new Error('ilegible'))); });
}
