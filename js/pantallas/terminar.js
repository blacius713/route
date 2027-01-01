// Al acabar: cuatro preguntas rápidas y a analizar. Lo que marcas se guarda en el propio entreno, así que una llamada no lo borra.
import { pantallas, acciones, entradas } from '../nucleo/pintar.js';
import { esc, num, aNum, durTxt, suma } from '../nucleo/util.js';
import { ic } from '../nucleo/iconos.js';
import { cabecera, aro, segmentos, medidor, vibrar } from '../nucleo/ui.js';
import * as nav from '../nucleo/nav.js';
import * as D from '../datos.js';
import * as E from '../logica/entreno.js';

const CAF = [['Café', null], ['Lata de 250 ml', 80], ['Monster de 500 ml', 160], ['Otra', null]], MOLESTIAS = ['Ninguna', 'Lumbar', 'Rodilla', 'Hombro', 'Codo', 'Otra'], ENERGIA = ['Reventado', 'Cansado', 'Normal', 'Bien', 'A tope'];
const pon = (f) => D.cambiarEntreno((w) => { w.checkin = w.checkin || {}; f(w.checkin); }, 1500);
const ultimoPeso = () => { const l = D.pesos(); return l.length ? l[l.length - 1].kg : 70; };

pantallas.terminar = {
  parte: 'tronco', padre: 'entreno',
  html() {
    const w = D.actual(); if (!w) return { ir: 'tronco' }; const k = w.checkin || {}, toca = E.tocaPesarse(D.ajustes(), D.pesos()), kilos = suma(w.exercises, (e) => E.medida(e, 'vol') || 0), kg = k.kg || ultimoPeso();
    return `${cabecera(D.tipoTxt(w.type) + ' terminado')}
    <div class="tres"><div class="dato"><span class="etiq">Duración</span><b>${durTxt((w.endedAt || Date.now()) - w.startedAt)}</b></div><div class="dato"><span class="etiq">Series</span><b>${E.contarSeries(w)}</b></div><div class="dato"><span class="etiq">Kilos movidos</span><b>${num(kilos, 0)}</b></div></div>
    <section class="seccion"><h2>¿Cómo llegabas al empezar?</h2><div class="energia" role="radiogroup" aria-label="Energía">${ENERGIA.map((t, i) => `<button class="seg ${k.energy === i + 1 ? 'on' : ''}" role="radio" aria-checked="${k.energy === i + 1}" data-a="ch-energia" data-v="${i + 1}"><b>${i + 1}</b><small>${t}</small></button>`).join('')}</div></section>
    <section class="seccion"><h2>¿Cafeína antes?</h2>${segmentos('ch-caf', [['No', 'No'], ['Sí', 'Sí'], ['No sé', 'No sé']], k.caf || '', { etiqueta: 'Cafeína' })}
      ${k.caf === 'Sí' ? `<div class="fila envuelve" style="gap:8px">${CAF.map(([n, mg]) => `<button class="chip ${k.cafTipo === n ? 'on' : ''}" aria-pressed="${k.cafTipo === n}" data-a="ch-tipo" data-v="${n}" data-mg="${mg || ''}">${n}${mg ? ` <span class="pista">${mg} mg</span>` : ''}</button>`).join('')}</div><div class="fila"><label class="nota grow" for="chh">¿A qué hora?</label><input class="campo hora" id="chh" type="time" value="${esc(k.cafHora || '')}" data-c="ch-hora"></div>` : ''}</section>
    <section class="seccion"><h2>¿Alguna molestia?</h2><div class="fila envuelve" style="gap:8px">${MOLESTIAS.map((m) => { const on = (k.pains || []).includes(m); return `<button class="chip ${on ? 'on' : ''}" aria-pressed="${on}" data-a="ch-molestia" data-v="${m}">${m}</button>`; }).join('')}</div></section>
    ${toca ? `<section class="seccion"><h2>Toca pesarse</h2>${k.pesar === false ? '<button class="btn btn-peq" data-a="ch-pesar">Al final sí me peso</button>' : `${medidor('ch', 'kg', kg, 0.1, 'kilos', { dec: 1 })}<div class="dos"><button class="btn btn-peq ${k.pesar ? 'btn-neon' : ''}" data-a="ch-pesar" aria-pressed="${!!k.pesar}">${ic(k.pesar ? 'bien' : 'bascula', 17)}${k.pesar ? num(kg) + ' kg, apuntado' : 'Es mi peso de hoy'}</button><button class="btn btn-peq" data-a="ch-nopesar">Hoy no</button></div>`}</section>` : ''}
    <section class="seccion"><h2><label for="chn">Algo que Claude deba saber</label></h2><textarea id="chn" class="campo" rows="2" data-e="ent-notas" placeholder="Cómo te has sentido, molestias, máquina distinta…">${esc(w.notes || '')}</textarea></section>
    ${aro(`<button class="analiza" data-a="ch-fin" data-ir="analizar"><b>ANALIZAR</b><span class="nota">Se guarda y se lo pasas a Claude</span></button>`, { radio: 26, borde: 2, clase: 'doble' })}
    <button class="btn btn-llano" data-a="ch-fin" data-ir="tronco">Guardar y analizar otro día</button>`;
  },
};
acciones['ch-energia'] = (el) => { pon((k) => { k.energy = +el.dataset.v; }); vibrar(8); };
acciones['ch-caf'] = (el) => pon((k) => { k.caf = el.dataset.v; });
acciones['ch-tipo'] = (el) => pon((k) => { k.cafTipo = el.dataset.v; k.cafMg = +el.dataset.mg || null; });
entradas['ch-hora'] = (el) => pon((k) => { k.cafHora = el.value; });
acciones['ch-molestia'] = (el) => pon((k) => { const v = el.dataset.v, l = k.pains || []; k.pains = v === 'Ninguna' ? (l.includes(v) ? [] : [v]) : l.includes(v) ? l.filter((x) => x !== v) : [...l.filter((x) => x !== 'Ninguna'), v]; });
acciones['ch-mas'] = (el) => { pon((k) => { k.kg = Math.round(((k.kg || ultimoPeso()) + +el.dataset.d) * 10) / 10; k.pesar = true; }); vibrar(5); };
entradas['ch-num'] = (el) => { const v = aNum(el.value); if (v > 30 && v < 250) pon((k) => { k.kg = v; k.pesar = true; }); };
acciones['ch-pesar'] = () => pon((k) => { k.pesar = true; k.kg = k.kg || ultimoPeso(); });
acciones['ch-nopesar'] = () => pon((k) => { k.pesar = false; });
acciones['ch-fin'] = async (el) => { const id = D.cerrarEntreno(); if (!id) return; vibrar([20, 60, 20]); const pila = nav.ahora().pila, hasta = pila.includes('tronco') ? 'tronco' : 'inicio'; if (el.dataset.ir === 'analizar') nav.ir('analizar', { id }, { hasta }); else nav.ir(hasta, {}, { hasta }); };
