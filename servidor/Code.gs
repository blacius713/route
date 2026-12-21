/**
 * Route API — guarda y lee los datos de la app Route en la hoja "Route Salud".
 * Despliegue: Implementar > Nueva implementación > Aplicación web
 *   Ejecutar como: Yo · Quién tiene acceso: Cualquier usuario
 * Propiedad del script ROUTE_TOKEN: la clave que usa la app (la crea configurar()).
 */
const SHEET_ID = '__SHEET_ID__';
const TZ = 'Europe/Madrid';
const DB = 'RouteDB';          // path | updatedAt | json (troceado en columnas C…)
const AN = 'Analisis';         // sesion_id | escrito_en | analisis | plan_tipo | plan_motivo | plan_objetivo
const PET = 'Peticion';        // A1: id · A2: creado · A3…: contexto troceado
const CHUNK = 45000;

/** Ejecuta esto una vez desde el editor: crea la clave y las pestañas. */
function configurar() {
  const p = PropertiesService.getScriptProperties();
  let tok = p.getProperty('ROUTE_TOKEN');
  if (!tok) { tok = Utilities.getUuid().replace(/-/g, ''); p.setProperty('ROUTE_TOKEN', tok); }
  hoja_(DB, ['path', 'updatedAt', 'json']);
  hoja_(AN, ['sesion_id', 'escrito_en', 'analisis', 'plan_tipo', 'plan_motivo', 'plan_objetivo']);
  hoja_(PET, ['id']);
  hoja_(COM, COM_CAB);
  hoja_(HAB, ['fecha', 'habito', 'valor', 'notas']);
  Logger.log('Clave de Route: ' + tok);
  return tok;
}

function doGet(e) { return handle_((e && e.parameter) || {}); }
function doPost(e) {
  let p = {};
  try { p = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (x) { return out_({ ok: false, error: 'json' }); }
  return handle_(p);
}

function handle_(p) {
  const tok = PropertiesService.getScriptProperties().getProperty('ROUTE_TOKEN');
  if (!tok || p.token !== tok) return out_({ ok: false, error: 'token' });
  try {
    if (p.action === 'ping') return out_({ ok: true, now: Date.now() });
    if (p.action === 'all') return out_({ ok: true, docs: all_(), now: Date.now(), sheet: SHEET_ID });
    if (p.action === 'values') return out_({ ok: true, values: values_(p.range) });
    if (p.action === 'impactos') return out_({ ok: true, filas: impactos_() });
    if (p.action === 'batch') {
      const lock = LockService.getScriptLock(); lock.waitLock(25000);
      try {
        const res = (p.ops || []).map(applyOp_);
        SpreadsheetApp.flush();
        return out_({ ok: true, res: res, now: Date.now() });
      } finally { lock.releaseLock(); }
    }
    if (p.action === 'peticion') {
      const lock = LockService.getScriptLock(); lock.waitLock(25000);
      try { peticion_(String(p.id || ''), String(p.texto || '')); return out_({ ok: true }); }
      finally { lock.releaseLock(); }
    }
    return out_({ ok: false, error: 'action' });
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message || err) });
  }
}

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function ss_() { return SpreadsheetApp.openById(SHEET_ID); }
function hoja_(nombre, cab) {
  const ss = ss_(); let h = ss.getSheetByName(nombre);
  if (!h) { h = ss.insertSheet(nombre); h.getRange(1, 1, 1, cab.length).setValues([cab]); h.setFrozenRows(1); }
  return h;
}

// ---------- documentos ----------
function leerDb_() {
  const h = hoja_(DB, ['path', 'updatedAt', 'json']);
  const n = h.getLastRow(), m = Math.max(3, h.getLastColumn());
  const rows = n > 1 ? h.getRange(2, 1, n - 1, m).getValues() : [];
  return { h: h, rows: rows };
}
function rowJson_(r) { let s = ''; for (let j = 2; j < r.length; j++) s += r[j] === '' || r[j] == null ? '' : String(r[j]); return s; }

/** Primera vez: copia los datos de la Route antigua (pestaña Migracion, JSON comprimido) a RouteDB. */
function migrar_() {
  const hm = ss_().getSheetByName('Migracion'); if (!hm) return false;
  const b64 = hm.getRange('A1:A10').getDisplayValues().map(function (r) { return r[0]; }).join('');
  if (!b64) return false;
  const json = Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(b64), 'application/x-gzip')).getDataAsString('UTF-8');
  const docs = JSON.parse(json);
  const h = hoja_(DB, ['path', 'updatedAt', 'json']);
  const vals = Object.keys(docs).map(function (p) {
    const s = JSON.stringify(docs[p].data); const parts = [];
    for (let i = 0; i < s.length; i += CHUNK) parts.push(s.slice(i, i + CHUNK));
    return [p, docs[p].at || Date.now()].concat(parts);
  });
  const w = Math.max.apply(null, vals.map(function (v) { return v.length; }));
  vals.forEach(function (v) { while (v.length < w) v.push(''); });
  const rg = h.getRange(2, 1, vals.length, w); rg.setNumberFormat('@'); h.getRange(2, 2, vals.length, 1).setNumberFormat('0');
  rg.setValues(vals);
  hm.getRange('A1:A10').clearContent(); hm.getRange('B1').setValue('Migrado ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'));
  SpreadsheetApp.flush();
  return true;
}

function all_() {
  let { rows } = leerDb_();
  if (!rows.some(function (r) { return r[0]; })) {
    const lock = LockService.getScriptLock(); lock.waitLock(25000);
    try { if (migrar_()) rows = leerDb_().rows; } finally { lock.releaseLock(); }
  }
  const docs = {};
  rows.forEach(function (r) {
    if (!r[0]) return;
    try { docs[String(r[0])] = { data: JSON.parse(rowJson_(r)), at: +r[1] || 0 }; } catch (e) {}
  });
  mergeAnalisis_(docs);
  try { pesosFoto_(docs); } catch (e) {}
  try { const cd = comidasPorDia_(); Object.keys(cd).forEach(function (d) { docs['comidas/' + d] = { data: cd[d], at: 0 }; }); } catch (e) {}
  return docs;
}

function applyOp_(op) {
  const path = String(op.path || ''); if (!path) return { ok: false };
  const { h, rows } = leerDb_();
  let idx = -1; for (let i = 0; i < rows.length; i++) if (String(rows[i][0]) === path) { idx = i; break; }
  if (op.op === 'del') {
    if (idx >= 0) h.deleteRow(idx + 2);
    return { ok: true };
  }
  const at = +op.at || Date.now();
  if (idx >= 0 && (+rows[idx][1] || 0) > at) return { ok: true, stale: true }; // ya hay algo más nuevo
  const json = JSON.stringify(op.data == null ? null : op.data);
  const parts = []; for (let i = 0; i < json.length; i += CHUNK) parts.push(json.slice(i, i + CHUNK));
  if (!parts.length) parts.push('null');
  const width = Math.max(h.getLastColumn() - 2, parts.length, 1);
  const vals = [path, at].concat(parts); while (vals.length < width + 2) vals.push('');
  const rowN = idx >= 0 ? idx + 2 : h.getLastRow() + 1;
  const rng = h.getRange(rowN, 1, 1, vals.length);
  rng.setNumberFormat('@'); h.getRange(rowN, 2).setNumberFormat('0');
  rng.setValues([vals]);
  if (/^sessions\/[^/]+$/.test(path) && op.data && op.data.endedAt) {
    try { espejoSesion_(path.slice(9), op.data); } catch (e) { console.warn('espejo', e); }
  }
  return { ok: true };
}

// ---------- análisis que escribe Claude ----------
function aMs_(v) {
  if (v instanceof Date) return v.getTime();
  const s = String(v || '').trim(); if (!s) return 0;
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]).getTime();
  const t = Date.parse(s); return isNaN(t) ? 0 : t;
}
function mergeAnalisis_(docs) {
  const h = ss_().getSheetByName(AN); if (!h || h.getLastRow() < 2) return;
  const rows = h.getRange(2, 1, h.getLastRow() - 1, 6).getValues();
  let planAt = docs['plan/next'] ? (+docs['plan/next'].data.at || docs['plan/next'].at || 0) : 0;
  rows.forEach(function (r) {
    const id = String(r[0] || '').trim(), at = aMs_(r[1]) || 1, txt = String(r[2] || '').trim();
    const d = docs['sessions/' + id];
    if (d && txt && (!d.data.analyzedAt || d.data.analyzedAt <= at || !d.data.analysis)) {
      d.data.analysis = txt; d.data.status = 'done'; d.data.analyzedAt = at; d.at = Math.max(d.at, at);
    }
    if (r[3] && at > planAt) {
      docs['plan/next'] = { data: { type: String(r[3]), reason: String(r[4] || ''), objective: String(r[5] || ''), at: at }, at: at };
      planAt = at;
    }
  });
}

// ---------- lectura de rangos (Fitbit) ----------
function values_(range) {
  const v = ss_().getRange(String(range)).getDisplayValues();
  while (v.length && v[v.length - 1].every(function (c) { return c === ''; })) v.pop();
  return v;
}

// ---------- petición para el chat de Claude ----------
function peticion_(id, texto) {
  const h = hoja_(PET, ['id']);
  h.clearContents();
  const parts = []; for (let i = 0; i < texto.length; i += CHUNK) parts.push([texto.slice(i, i + CHUNK)]);
  const vals = [[id], [Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm')]].concat(parts);
  const rng = h.getRange(1, 1, vals.length, 1); rng.setNumberFormat('@'); rng.setValues(vals);
}

// ---------- copia legible en Sesiones y Series ----------
function f_(t) { return t ? Utilities.formatDate(new Date(t), TZ, 'yyyy-MM-dd HH:mm') : ''; }
function v_(x) { return x == null ? '' : x; }
function e1_(kg, r) { return kg * (1 + r / 30); }
function espejoSesion_(id, s) {
  const ss = ss_(), c = s.checkin || {};
  const rest = {}; Object.keys(s).forEach(function (k) { if (['analysis', 'preguntas', 'respuestas', 'fitbit', 'backedUp'].indexOf(k) < 0) rest[k] = s[k]; });
  const qa = (s.preguntas || []).map(function (q, i) { return 'P: ' + q + '\nR: ' + ((s.respuestas || [])[i] || ''); }).join('\n');
  const ses = [id, v_(s.type), f_(s.startedAt), f_(s.endedAt), s.endedAt ? Math.round((s.endedAt - s.startedAt) / 60000) : '', v_(s.status), s.source || 'app',
    v_(c.caf), v_(c.cafTipo), v_(c.cafMg), v_(c.cafHora), v_(c.energy), '', (c.pains || []).join(', '), v_(s.notes), f_(s.analyzedAt),
    ((qa ? qa + '\n\n' : '') + (s.analysis || '')).slice(0, 49000), JSON.stringify(rest).slice(0, 49000)];
  const hs = ss.getSheetByName('Sesiones');
  if (hs) {
    const n = hs.getLastRow(); const ids = n > 1 ? hs.getRange(2, 1, n - 1, 1).getDisplayValues().map(function (r) { return r[0]; }) : [];
    const i = ids.indexOf(id); const row = i >= 0 ? i + 2 : n + 1;
    const rg = hs.getRange(row, 1, 1, ses.length); rg.setNumberFormat('@'); rg.setValues([ses]);
  }
  const hr = ss.getSheetByName('Series'); if (!hr) return;
  const day = Utilities.formatDate(new Date(s.startedAt), TZ, 'yyyy-MM-dd');
  const series = [];
  (s.exercises || []).forEach(function (e, i) {
    (e.sets || []).forEach(function (st, j) {
      const t = st.tags || {};
      series.push([id, day, i + 1, e.name, j + 1, st.at ? Utilities.formatDate(new Date(st.at), TZ, 'HH:mm') : '', +st.kg || 0, +st.reps || 0,
        t.rir != null && t.rir !== false ? t.rir : '', t.fallo ? 'sí' : '', t.ftec ? 'sí' : '', v_(t.parcial), v_(t.asistida),
        t.drop ? v_(t.drop.kg) : '', t.drop ? v_(t.drop.reps) : '', +st.reps > 0 && +st.reps <= 12 ? Math.round(e1_(+st.kg, +st.reps) * 10) / 10 : '']);
    });
  });
  const n = hr.getLastRow();
  if (n > 1) {
    const ids = hr.getRange(2, 1, n - 1, 1).getDisplayValues().map(function (r) { return r[0]; });
    // borra las filas de esta sesión, de abajo arriba y por bloques
    let i = ids.length - 1;
    while (i >= 0) {
      if (ids[i] !== id) { i--; continue; }
      let j = i; while (j - 1 >= 0 && ids[j - 1] === id) j--;
      hr.deleteRows(j + 2, i - j + 1); i = j - 1;
    }
  }
  if (series.length) hr.getRange(hr.getLastRow() + 1, 1, series.length, series[0].length).setValues(series);
}

// =====================================================================
// NUTRICIÓN Y HÁBITOS (preparado, aún sin pantalla en la app)
// Comidas: las escribe Claude a partir de una foto del plato o de la etiqueta.
// Habitos: diario tipo WHOOP (alcohol, pantallas, estrés…), sí/no o número.
// Impactos: asociación entre lo que haces un día y el sueño/recuperación de esa noche.
// =====================================================================
const COM = 'Comidas';   // fecha | hora | tipo | descripcion | gramos | kcal | prot_g | carb_g | grasa_g | fuente | confianza | sin_gluten | notas
const HAB = 'Habitos';   // fecha | habito | valor | notas
const IMP = 'Impactos';
const COM_CAB = ['fecha', 'hora', 'tipo', 'descripcion', 'gramos', 'kcal', 'prot_g', 'carb_g', 'grasa_g', 'fuente', 'confianza', 'sin_gluten', 'notas'];

function tabla_(nombre) {
  const h = ss_().getSheetByName(nombre); if (!h || h.getLastRow() < 2) return [];
  const v = h.getDataRange().getDisplayValues(); const cab = v[0];
  return v.slice(1).filter(function (r) { return r[0]; }).map(function (r) { const o = {}; cab.forEach(function (c, i) { o[c] = r[i]; }); return o; });
}
function hm_(s) { const m = String(s || '').match(/(\d{1,2}):(\d{2})/); return m ? +m[1] * 60 + +m[2] : NaN; }
function num2_(x) { const v = parseFloat(String(x).replace(',', '.')); return isNaN(v) ? NaN : v; }
function sumarDias_(fecha, n) { const d = new Date(fecha + 'T12:00:00'); d.setDate(d.getDate() + n); return Utilities.formatDate(d, TZ, 'yyyy-MM-dd'); }
function diaDe_(t) { return Utilities.formatDate(new Date(t), TZ, 'yyyy-MM-dd'); }
function minDe_(t) { const s = Utilities.formatDate(new Date(t), TZ, 'HH:mm'); return hm_(s); }

/** Comidas agrupadas por día, para la app (docs comidas/AAAA-MM-DD). */
function comidasPorDia_() {
  const out = {};
  tabla_(COM).forEach(function (c) {
    const d = out[c.fecha] || (out[c.fecha] = { items: [], kcal: 0, prot: 0, carb: 0, grasa: 0 });
    d.items.push(c);
    ['kcal', 'prot', 'carb', 'grasa'].forEach(function (k, i) { const v = num2_(c[['kcal', 'prot_g', 'carb_g', 'grasa_g'][i]]); if (!isNaN(v)) d[k] += v; });
  });
  return out;
}

// cuantil 97,5 % de la t de Student (aproximado) para el IC del 95 %
function t975_(df) {
  const tab = { 1: 12.71, 2: 4.30, 3: 3.18, 4: 2.78, 5: 2.57, 6: 2.45, 7: 2.36, 8: 2.31, 9: 2.26, 10: 2.23, 12: 2.18, 15: 2.13, 20: 2.09, 25: 2.06, 30: 2.04, 40: 2.02, 60: 2.00, 120: 1.98 };
  const ks = Object.keys(tab).map(Number).sort(function (a, b) { return a - b; });
  for (let i = 0; i < ks.length; i++) if (df <= ks[i]) return tab[ks[i]];
  return 1.96;
}
function media_(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }
function var_(a) { const m = media_(a); return a.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / (a.length - 1); }

/**
 * Para cada conducta con al menos 5 días "sí" y 5 "no" en los últimos 90 días (el mismo mínimo que usa WHOOP),
 * compara el sueño y la recuperación de esa noche entre los días sí y los días no.
 * Es una asociación con pocos datos: no demuestra causa. Escribe la pestaña Impactos.
 */
function impactos_() {
  const diario = {}; tabla_('Diario').forEach(function (r) { diario[r.fecha] = r; });
  const docs = all_(); const dias = {};
  const f = function (d) { return dias[d] || (dias[d] = {}); };
  // comidas: lo comido antes de las 04:00 cuenta para el día anterior
  tabla_(COM).forEach(function (c) {
    let d = c.fecha, m = hm_(c.hora); if (isNaN(m)) return; if (m < 240) { d = sumarDias_(d, -1); m += 1440; }
    const x = f(d); x.ultima = Math.max(x.ultima || 0, m); x.nCom = (x.nCom || 0) + 1;
    const k = num2_(c.kcal); if (!isNaN(k)) x.kcal = (x.kcal || 0) + k;
    const p = num2_(c.prot_g); if (!isNaN(p)) x.prot = (x.prot || 0) + p;
  });
  // la noche que empieza el día D es la fila de Diario de D+1
  Object.keys(diario).forEach(function (d1) {
    const r = diario[d1]; let ini = hm_(r.inicio_sueno); if (isNaN(ini)) return; if (ini < 720) ini += 1440;
    f(sumarDias_(d1, -1)).dormir = ini;
  });
  Object.keys(docs).forEach(function (p) {
    const d = docs[p].data;
    if (/^sessions\//.test(p) && d && d.startedAt) {
      const x = f(diaDe_(d.startedAt)); x.entreno = true;
      if (d.endedAt) { let e = minDe_(d.endedAt); if (diaDe_(d.endedAt) !== diaDe_(d.startedAt)) e += 1440; x.finEntreno = e; }
      const c = d.checkin || {};
      if (c.caf === 'No') x.cafNo = true; else if (c.caf === 'Sí' && !isNaN(hm_(c.cafHora))) x.cafMin = Math.max(x.cafMin || 0, hm_(c.cafHora));
    }
    if (/^batido\//.test(p)) f(p.slice(7)).batido = true;
  });
  tabla_(HAB).forEach(function (h) {
    const v = String(h.valor || '').trim().toLowerCase(); const x = f(h.fecha); x.hab = x.hab || {};
    x.hab[h.habito] = /^(s[ií]|si|1|true|x)$/.test(v) ? true : /^(no|0|false)$/.test(v) ? false : num2_(v);
  });
  // umbrales personales (mediana) para las cantidades
  const med = function (k) { const a = Object.keys(dias).map(function (d) { return dias[d][k]; }).filter(function (v) { return v > 0; }).sort(function (a, b) { return a - b; }); return a.length ? a[Math.floor(a.length / 2)] : NaN; };
  const mk = med('kcal'), mp = med('prot');
  const conductas = {
    'Última comida a menos de 3 h de dormir': function (x) { return x.ultima != null && x.dormir != null ? x.dormir - x.ultima < 180 : null; },
    'Entreno ese día': function (x) { return x.dormir != null ? !!x.entreno : null; },
    'Entreno que acaba a menos de 3 h de dormir': function (x) { return x.dormir != null ? (x.finEntreno != null && x.dormir - x.finEntreno < 180) : null; },
    'Café después de las 15:00': function (x) { return x.cafMin != null ? x.cafMin >= 900 : x.cafNo ? false : null; },
    'Batido': function (x) { return x.dormir != null ? !!x.batido : null; },
    'Calorías por encima de tu mediana': function (x) { return x.kcal > 0 && x.nCom >= 3 && !isNaN(mk) ? x.kcal > mk : null; },
    'Proteína por encima de tu mediana': function (x) { return x.prot > 0 && x.nCom >= 3 && !isNaN(mp) ? x.prot > mp : null; }
  };
  const habs = {}; Object.keys(dias).forEach(function (d) { Object.keys(dias[d].hab || {}).forEach(function (h) { if (typeof dias[d].hab[h] === 'boolean') habs[h] = 1; }); });
  Object.keys(habs).forEach(function (h) { conductas[h] = function (x) { return x.hab && typeof x.hab[h] === 'boolean' ? x.hab[h] : null; }; });
  const resultados = {
    'Sueño (min)': function (r) { return num2_(r.sueno_min); },
    'VFC (ms)': function (r) { return num2_(r.vfc_ms); },
    'FC en reposo': function (r) { return num2_(r.fc_reposo); },
    'Recuperación': function (r) { return num2_(r.recuperacion); }
  };
  const desde = sumarDias_(diaDe_(Date.now()), -90);
  const filas = []; const ahora = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
  Object.keys(conductas).forEach(function (nom) {
    Object.keys(resultados).forEach(function (res) {
      const si = [], no = [];
      Object.keys(dias).forEach(function (d) {
        if (d < desde) return; const r = diario[sumarDias_(d, 1)]; if (!r) return;
        const b = conductas[nom](dias[d]); if (b === null || b === undefined) return;
        const y = resultados[res](r); if (isNaN(y) || y <= 0 && res !== 'Recuperación') return;
        (b ? si : no).push(y);
      });
      if (si.length < 5 || no.length < 5) { filas.push([ahora, nom, res, si.length, no.length, '', '', '', '', '', 'faltan datos (mínimo 5 sí y 5 no en 90 días)']); return; }
      const ms = media_(si), mn = media_(no), vs = var_(si) / si.length, vn = var_(no) / no.length;
      const se = Math.sqrt(vs + vn), df = Math.pow(vs + vn, 2) / (vs * vs / (si.length - 1) + vn * vn / (no.length - 1));
      const dif = ms - mn, t = t975_(Math.floor(df)), lo = dif - t * se, hi = dif + t * se;
      const r1 = function (v) { return Math.round(v * 10) / 10; };
      filas.push([ahora, nom, res, si.length, no.length, r1(ms), r1(mn), r1(dif), r1(lo), r1(hi), lo > 0 || hi < 0 ? 'diferencia probable (asociación, no causa)' : 'sin señal clara']);
    });
  });
  const h = hoja_(IMP, ['actualizado', 'conducta', 'resultado', 'n_si', 'n_no', 'media_si', 'media_no', 'diferencia', 'ic95_bajo', 'ic95_alto', 'lectura']);
  if (h.getLastRow() > 1) h.getRange(2, 1, h.getLastRow() - 1, 11).clearContent();
  if (filas.length) h.getRange(2, 1, filas.length, 11).setValues(filas);
  return filas;
}

/** Ejecútalo a mano desde el editor para probar el análisis de impactos. */
function calcularImpactos() { const f = impactos_(); Logger.log(f.length + ' filas en Impactos'); }

// ---------- pesajes leídos de la foto de la báscula (los escribe Claude en PesosFoto) ----------
// fecha | hora | momento | kg | grasa_pct | musculo_kg | agua_pct | otros | notas
function pesosFoto_(docs) {
  tabla_('PesosFoto').forEach(function (r) {
    const kg = num2_(r.kg); if (isNaN(kg) || !r.fecha) return;
    const at = aMs_(r.fecha + ' ' + (r.hora || '12:00'));
    const id = 'weights/f' + r.fecha.replace(/-/g, '') + String(r.hora || '').replace(':', '');
    const d = { kg: kg, at: at, source: 'foto', momento: r.momento || '' };
    ['grasa_pct', 'musculo_kg', 'agua_pct'].forEach(function (k, i) { const v = num2_(r[k]); if (!isNaN(v)) d[['grasa', 'musculo', 'agua'][i]] = v; });
    if (r.otros) d.otros = r.otros;
    docs[id] = { data: d, at: at };
  });
}
