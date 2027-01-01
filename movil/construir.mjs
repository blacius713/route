// Construye el APK sin Gradle: aapt2 → javac → d8 → zipalign → apksigner.
//   node movil/construir.mjs https://tu-usuario.github.io/tu-repositorio/
// Hace falta un JDK 17 o más y el SDK de Android (ANDROID_HOME) con build-tools y una plataforma.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const VERSION = 1, AQUI = dirname(fileURLToPath(import.meta.url)), SALIDA = join(AQUI, 'salida'), WIN = process.platform === 'win32';
const fin = (t) => { console.error(t); process.exit(1); };
const andar = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? andar(p) : [p]; });
const ultima = (d, r) => (existsSync(d) ? readdirSync(d) : []).filter((n) => r.test(n)).sort(new Intl.Collator('en', { numeric: true }).compare).pop();
const corre = (que, args) => execFileSync(que, args, { cwd: AQUI, stdio: 'inherit' });

const route = process.argv[2] || '', sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || '';
if (!/^https:\/\/[\w.-]+\/[\w./-]*$/.test(route)) fin('Falta la dirección de Route, por ejemplo: node movil/construir.mjs https://tu-usuario.github.io/route/');
if (!existsSync(sdk)) fin('No encuentro el SDK de Android: define ANDROID_HOME.');
const bt = ultima(join(sdk, 'build-tools'), /^\d+(\.\d+)*$/), pl = ultima(join(sdk, 'platforms'), /^android-\d+$/); if (!bt || !pl) fin('Al SDK le faltan build-tools o una plataforma.');
const BT = join(sdk, 'build-tools', bt), JAR = join(sdk, 'platforms', pl, 'android.jar'), bin = (n) => join(BT, n + (WIN ? '.exe' : '')), java = (n) => (process.env.JAVA_HOME ? join(process.env.JAVA_HOME, 'bin', n + (WIN ? '.exe' : '')) : n);

rmSync(SALIDA, { recursive: true, force: true }); for (const d of ['res/values', 'planos', 'gen', 'clases', 'dex']) mkdirSync(join(SALIDA, d), { recursive: true });
writeFileSync(join(SALIDA, 'res/values/direccion.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <string name="direccion" translatable="false">${route}</string>\n</resources>\n`);

corre(bin('aapt2'), ['compile', '-o', join(SALIDA, 'planos'), ...andar(join(AQUI, 'res')), ...andar(join(SALIDA, 'res'))]);
corre(bin('aapt2'), ['link', '-o', join(SALIDA, 'base.apk'), '-I', JAR, '--manifest', join(AQUI, 'AndroidManifest.xml'), '--java', join(SALIDA, 'gen'), '--min-sdk-version', '26', '--target-sdk-version', pl.slice(8), '--version-code', String(VERSION), '--version-name', `1.${VERSION - 1}`, '--auto-add-overlay', ...andar(join(SALIDA, 'planos'))]);
corre(java('javac'), ['--release', '11', '-encoding', 'UTF-8', '-Xlint:deprecation', '-classpath', JAR, '-d', join(SALIDA, 'clases'), ...andar(join(AQUI, 'src')), ...andar(join(SALIDA, 'gen'))]);
corre(java('java'), ['-cp', join(BT, 'lib', 'd8.jar'), 'com.android.tools.r8.D8', '--release', '--min-api', '26', '--lib', JAR, '--output', join(SALIDA, 'dex'), ...andar(join(SALIDA, 'clases'))]);
corre(java('jar'), ['uMf', join(SALIDA, 'base.apk'), '-C', join(SALIDA, 'dex'), 'classes.dex']);
corre(bin('zipalign'), ['-f', '4', join(SALIDA, 'base.apk'), join(SALIDA, 'alineado.apk')]);

// La firma: siempre la misma clave para que las versiones nuevas se instalen encima. Vive fuera del repositorio y no se sube.
const clave = process.env.CLAVE_FIRMA || join(homedir(), '.route-bloqueo.keystore'), pase = process.env.CLAVE_PASE || 'route-bloqueo';
if (!existsSync(clave)) corre(java('keytool'), ['-genkeypair', '-keystore', clave, '-storepass', pase, '-keypass', pase, '-alias', 'route', '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000', '-dname', 'CN=Route Bloqueo']);
corre(java('java'), ['-jar', join(BT, 'lib', 'apksigner.jar'), 'sign', '--ks', clave, '--ks-key-alias', 'route', '--ks-pass', 'pass:' + pase, '--out', join(SALIDA, 'route-bloqueo.apk'), join(SALIDA, 'alineado.apk')]);
corre(java('java'), ['-jar', join(BT, 'lib', 'apksigner.jar'), 'verify', join(SALIDA, 'route-bloqueo.apk')]);
console.log('Listo: movil/salida/route-bloqueo.apk');
