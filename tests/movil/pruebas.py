"""Route de principio a fin en un móvil emulado, con datos inventados y sin tocar la hoja real.

    python tests/movil/pruebas.py                 todas
    python tests/movil/pruebas.py foco atras      solo las que lleven esas palabras
    --vieja CARPETA                               añade las que comparan con la versión anterior de la app
    --a-la-vez 3                                  cuántos móviles abre a la vez; de serie, según el ordenador

Hace falta Node 22 o más y Playwright para Python (pip install playwright; playwright install chromium)."""
import asyncio, json, os, pathlib, re, subprocess, sys, time, datetime as dt
from playwright.async_api import async_playwright

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from movil import movil, dia, Fallo  # noqa: E402

RAIZ = pathlib.Path(__file__).resolve().parents[2]
PRUEBAS, H = [], 3600000
ahora = lambda: int(time.time() * 1000)


def prueba(f=None, vieja=False, entero=False):
    """vieja: compara con la versión anterior. entero: necesita el navegador completo, porque el recortado de las demás no enseña notificaciones."""
    def pon(g):
        g.vieja, g.entero = vieja, entero
        PRUEBAS.append(g)
        return g
    return pon(f) if f else pon


def sesion(hace, tipo='push', ejercicio='Press banca', kg=80, reps=6, analizada=True, dura=70):
    ini = int(dt.datetime.fromisoformat(dia(-hace) + 'T18:00').timestamp() * 1000)  # a una hora fija: de madrugada, «hace tres horas» es ayer
    s = {'type': tipo, 'startedAt': ini, 'endedAt': ini + dura * 60000, 'notes': '', 'status': 'done' if analizada else 'pending', 'checkin': {'caf': 'No', 'energy': 4, 'pains': ['Ninguna']},
         'exercises': [{'name': ejercicio, 'sets': [{'kg': kg, 'reps': reps, 'at': ini + 600000, 'tags': {'rir': 2}}, {'kg': kg, 'reps': reps - 1, 'at': ini + 900000, 'tags': {}}]}]}
    if analizada:
        s |= {'analysis': 'Bien.', 'analyzedAt': ini + 2 * H}
    return s


VIDA = lambda: {'sessions/s1': sesion(9), 'sessions/s2': sesion(6, 'pull', 'Remo con barra', 70, 8), 'sessions/s3': sesion(3, 'pierna', 'Sentadilla', 100, 5), 'weights/w1': {'kg': 72.1, 'at': ahora() - 9 * 24 * H, 'source': 'manual'},
                'settings/main': {'accent': '#FF6A1A', 'rest': 150}, 'ramas/all': {'lista': [{'id': 'eco', 'nombre': 'Biología', 'chat': 'https://claude.ai/chat/eco', 'nota': '', 'creada': 1}, {'id': 'club', 'nombre': 'Club', 'chat': '', 'nota': '', 'creada': 1}]}}


RELOJ = lambda: dt.datetime.now().replace(hour=17, minute=0, second=0, microsecond=0)


# cuántos puntos hay pintados a la altura del tronco: cero si la planta no está o está en blanco
PLANTA = "() => { const c = document.querySelector('.ini-dib .pl .base'); if (!c) return 0; const t = document.createElement('canvas'), x = t.getContext('2d', { willReadFrequently: true }); t.width = c.width; x.drawImage(c, 0, -(c.height >> 1)); const p = x.getImageData(0, 0, c.width, 1).data; let n = 0; for (let i = 3; i < p.length; i += 4) n += p[i] > 200; return n; }"


# ---------- la portada ----------
@prueba
async def la_planta(m):
    """La pinta otro hilo, vuelve si el móvil borra los lienzos y sale también donde no se puede usar otro hilo."""
    await m.hoja(VIDA())
    await m.abrir()
    for parte in ('Avance', 'Cuerpo', 'Mente'):
        await m.ve(parte)
    await m.pg.wait_for_function(PLANTA)
    assert len(m.pg.workers) == 1, 'no la ha pintado otro hilo'
    await m.pg.evaluate("() => { for (const c of document.querySelectorAll('.ini-dib .pl-c:not(.viva)')) { c.getContext('2d').clearRect(0, 0, c.width, c.height); c.dispatchEvent(new Event('contextrestored')); } }")
    en_blanco = await m.pg.evaluate(PLANTA)
    assert en_blanco == 0, en_blanco
    await m.pg.wait_for_function(PLANTA)
    await m.toca('[data-a=planta-info]')
    await m.ve('Mente, abajo. Se enciende al meditar')
    await m.toca('#hojas [data-a=hoja-cerrar]')
    await m.ctx.add_init_script('delete window.Worker')
    await m.pagina()
    await m.pg.wait_for_function(PLANTA)
    assert not m.pg.workers, m.pg.workers


# ---------- la clave, los datos y la red ----------
@prueba
async def primera_vez_y_clave(m):
    await m.hoja()
    await m.abrir(con_clave=False)
    await m.ve('Sin conectar')
    await m.toca('[data-a=apuntar]:not([data-destino])')
    await m.teclea('#ap', 'comprar pan mañana')
    await m.ve('Guardar la tarea para mañana')
    await m.toca('form[data-f=apuntar] [type=submit]')
    await m.avisa('Tarea para mañana')
    await m.pagina('#k=' + m.token)
    assert 'k=' not in m.pg.url, m.pg.url
    t = await m.en_hoja(lambda x: next((d['data'] for p, d in x['docs'].items() if p.startswith('tareas/')), None), 'la tarea escrita sin clave')
    assert (t['t'], t['para']) == ('Comprar pan', dia(1)), t
    await m.pagina()
    await m.no_ve('Sin conectar')


@prueba
async def migra_los_datos_de_antes(m):
    """Lo que la versión anterior guardaba en localStorage: documentos, cola sin subir y un entreno a medias."""
    s, en_cola, curso = sesion(2), {'kg': 73.4, 'at': ahora() - H, 'source': 'manual'}, {'id': 'nuevo1', 'type': 'pull', 'startedAt': ahora() - 20 * 60000, 'idx': 0, 'notes': 'A medias', 'exercises': [{'name': 'Remo con barra', 'sets': [{'kg': 70, 'reps': 8, 'at': ahora() - 10 * 60000, 'tags': {}}]}]}
    solo_aqui = sesion(1, 'pierna', 'Sentadilla', 100, 5, analizada=False)
    docs = {'sessions/a': {'data': s, 'at': 1000}}
    await m.hoja({'sessions/a': s})
    antes = '; '.join(f'localStorage.setItem({json.dumps(k)}, {json.dumps(json.dumps(v))})' for k, v in {
        'route.docs.v1': docs, 'route.outbox.v1': [{'id': 'q1', 'op': 'set', 'path': 'weights/w9', 'data': en_cola, 'at': ahora() - H}], 'route.v1': {'sessions': {'a': s, 'perdida': solo_aqui}, 'weights': {'w9': en_cola}, 'batido': {}, 'current': curso, 'curSavedAt': ahora() - 5 * 60000}}.items())
    await m.abrir(antes=antes)
    d = await m.en_hoja(lambda x: {'weights/w9', 'sessions/perdida', 'state/current'} <= set(x['docs']) and x['docs'], 'la cola antigua, el entreno perdido y el que estaba en marcha')
    assert d['weights/w9']['data']['kg'] == 73.4 and d['state/current']['data']['workout']['id'] == 'nuevo1'
    await m.ve('He recuperado')
    await m.toca('#app [data-a=ir][data-ruta=entreno]')
    await m.ve('70 kg × 8')
    q = await m.pg.evaluate("Object.keys(localStorage).filter((k) => ['route.docs.v1', 'route.v1'].includes(k))")
    assert q == [], f'siguen en localStorage: {q}'


@prueba(vieja=True)
async def actualiza_la_app_instalada(m):
    """Quien tenga hoy Route instalada la abre y se encuentra la nueva, sin perder nada y con todo guardado para usarla sin red."""
    await m.pide('/_raiz?cual=vieja')
    await m.hoja({'sessions/a': sesion(2)}, version=1)
    m.vale = ['']  # la antigua no es cosa nuestra
    m.lista = lambda: asyncio.sleep(2.5)
    await m.abrir(sw=True, puerto=m.puerto + 1)
    v = await m.pg.evaluate("navigator.serviceWorker.ready.then(() => caches.keys())")
    assert 'route-v4' in v, v
    await m.pg.reload()
    await asyncio.sleep(1)
    m.vale, m.errores = [], []
    await m.pide('/_raiz?cual=nueva')
    await (await m.ctx.new_cdp_session(m.pg)).send('Network.clearBrowserCache')  # GitHub Pages deja guardar la página diez minutos: han pasado
    del m.lista
    await m.pagina()
    await m.ve('Avance')
    total, copias = len(re.findall(r"^  '", (RAIZ / 'sw.js').read_text('utf-8'), re.M)), 'async () => { const n = {}; for (const k of await caches.keys()) n[k] = (await (await caches.open(k)).keys()).length; return n; }'

    async def hasta(vale, que):
        for _ in range(200):
            k = await m.pg.evaluate(copias)
            if vale(k):
                return
            await asyncio.sleep(.1)
        raise Fallo(f'{que}: {k}')
    await hasta(lambda k: any(x.startswith('route-v5') and n == total for x, n in k.items()), f'la versión nueva no se ha guardado entera ({total} archivos)')
    await asyncio.sleep(1.5)
    await m.no_ve('Hay una versión nueva')  # ya la está viendo
    await m.red(False)
    await m.pagina()
    await m.toca('#app [data-a=ir][data-ruta=tronco]')
    await m.ve('Press banca')
    await hasta(lambda k: 'route-v4' not in k, 'al volver a abrir tiene que mandar la nueva')  # a veces Chrome no suelta la antigua hasta que se cierra la app


@prueba
async def sin_conexion(m):
    """Entrenar sin red, que Android cierre la app a medias y que la red vuelva sin que nadie lo avise."""
    await m.hoja(VIDA())
    await m.abrir(sw=True)
    await m.pg.evaluate('navigator.serviceWorker.ready')
    await m.en_hoja(lambda x: 'all' in x['pedidas'] or 'cambios' in x['pedidas'], 'la primera lectura')
    await m.pagina()
    await m.red(False)
    await m.caida()  # el «sin red» del navegador emulado deja escapar el último envío de una página que se cierra
    await m.pagina()
    await m.pg.wait_for_function(PLANTA)
    assert m.pg.workers, 'sin red, el hilo de la planta también tiene que estar guardado'
    await m.toca('[data-a=empezar]')
    await m.escribe('#ser-kg', '82,5')
    await m.escribe('#ser-reps', '5')
    await m.toca('[data-a=serie-guardar]')
    await m.ve('82,5 kg × 5')
    await m.atras()
    await m.pagina()
    await m.toca('#app [data-a=ir][data-ruta=entreno]')
    await m.ve('82,5 kg × 5')
    assert 'state/current' not in (await m.mira())['docs'], 'sin red no puede haber llegado nada'
    await m.caida(False)
    await m.red(True)
    w = await m.en_hoja(lambda x: (x['docs'].get('state/current') or {}).get('data', {}).get('workout'), 'el entreno hecho sin red', ms=20000)
    assert w['exercises'][w.get('idx', 0)]['sets'][0]['kg'] == 82.5


@prueba
async def movil_lleno(m):
    """Con la memoria a tope no se pierde lo que escribes."""
    await m.hoja(VIDA())
    await m.abrir()
    await m.pg.evaluate("(() => { let t = 'x'.repeat(200000), i = 0; try { for (;;) localStorage.setItem('relleno' + i++, t); } catch (e) {} t = 'x'.repeat(500); try { for (;;) localStorage.setItem('relleno' + i++, t); } catch (e) {} })()")
    await m.caida()
    m.vale = ['QuotaExceeded', 'quota']
    await m.toca('[data-a=apuntar]:not([data-destino])')
    await m.teclea('#ap', 'esto no se puede perder')
    await m.toca('form[data-f=apuntar] [type=submit]')
    await m.avisa('Tarea guardada')
    await m.caida(False)
    await m.pagina()
    await m.en_hoja(lambda x: any(d['data'].get('t') == 'Esto no se puede perder' for p, d in x['docs'].items() if p.startswith('tareas/')), 'la tarea escrita con el móvil lleno')


@prueba
async def dos_dispositivos(m):
    """Móvil y ordenador a la vez: cada uno cambia una cosa y se quedan las dos."""
    await m.hoja({**VIDA(), 'tareas/t1': {'t': 'Leer el tema', 'creada': 1, 'para': dia(0)}})
    await m.abrir('#/hojas/tareas')
    await m.ve('Leer el tema')
    async with movil(m.nav, m.puerto, 'otro') as pc:
        pc.token = m.token
        await pc.abrir('#/hojas/tareas')
        await pc.ve('Leer el tema')
        await m.red(False)
        await m.toca('[data-a=tarea-hecha]')
        await pc.toca('[data-a=tarea-abrir]')
        await pc.escribe('form[data-f=tarea] textarea, form[data-f=tarea] input[type=text]', 'Leer el tema 5')
        await pc.toca('form[data-f=tarea] [type=submit]')
        await pc.en_hoja(lambda x: x['docs']['tareas/t1']['data']['t'] == 'Leer el tema 5', 'el cambio del ordenador')
        await m.red(True)
        await m.pagina('#/hojas/tareas')
        d = await m.en_hoja(lambda x: x['docs']['tareas/t1']['data'].get('hecha') and x['docs']['tareas/t1']['data'], 'los dos cambios juntos')
        assert d['t'] == 'Leer el tema 5', d


# ---------- tronco ----------
async def entreno_completo(m):
    await m.toca('[data-a=empezar]')
    await m.esta_en('entreno')
    t = await m.texto('#app')
    for i, (kg, reps) in enumerate([('82.5', '6'), ('82,5', '5')]):
        await m.escribe('#ser-kg', kg)
        await m.escribe('#ser-reps', reps)
        if i:
            await m.toca('[data-a=ser-et][data-k=fallo]')
        await m.toca('[data-a=serie-guardar]')
    await m.ve('82,5 kg × 5')
    await m.toca('[data-a=desc-mas][data-d="30"]')
    await m.toca('[data-a=desc-fuera]')
    await m.toca('[data-a=serie-abrir]', n=0)
    await m.toca('#hojas [data-a=mod-mas][data-k=reps][data-d="1"]')
    await m.toca('[data-a=mod-guardar]')
    await m.ve('82,5 kg × 7')
    await m.toca('[data-a=ent-terminar]')
    await m.esta_en('terminar')
    await m.toca('[data-a=ch-energia]', n=3)
    await m.toca('[data-a=ch-caf]', n=1)
    await m.toca('[data-a=ch-fin][data-ir=analizar]')
    await m.esta_en('analizar')
    x = await m.en_hoja(lambda x: next((d['data'] for p, d in x['docs'].items() if p.startswith('sessions/') and p[9:] not in ('s1', 's2', 's3') and x['docs'].get('state/current', {}).get('data', {}).get('workout') is None), None), 'el entreno terminado')
    s = [e for e in x['exercises'] if e['sets']]
    assert [(q['kg'], q['reps']) for q in s[0]['sets']] == [(82.5, 7), (82.5, 5)] and s[0]['sets'][1]['tags'] == {'fallo': True}, s
    return t


@prueba
async def entreno_de_principio_a_fin(m):
    await m.hoja(VIDA(), hojas={'Sesiones': [['id']], 'Series': [['id']]})
    await m.abrir()
    await entreno_completo(m)
    x = await m.mira()
    assert len(x['hojas']['Series']) == 3 and len(x['hojas']['Sesiones']) == 2, x['hojas']['Series']
    await m.atras()
    assert await m.ruta() in ('tronco', 'inicio'), await m.ruta()


@prueba(vieja=True)
async def entreno_con_el_servidor_de_hoy(m):
    """Lo mismo contra el servidor que está publicado ahora: la app nueva no obliga a cambiarlo."""
    await m.hoja(VIDA(), hojas={'Sesiones': [['id']], 'Series': [['id']]}, version=1)
    await m.abrir()
    await entreno_completo(m)
    x = await m.mira()
    assert len(x['hojas']['Series']) == 3 and 'all' in x['pedidas'] and 'cambios' not in x['pedidas'], x['pedidas']
    await m.pagina('#/calendario')
    await m.ve('Añadir')


@prueba
async def analizar_con_claude(m):
    pend = sesion(1, 'push', analizada=False)
    await m.hoja({**VIDA(), 'sessions/hoy': pend}, hojas={'Diario': [['fecha', 'sueno_min', 'fc_reposo'], [dia(0), '430', '55']], 'Analisis': [['sesion_id', 'escrito_en', 'analisis', 'plan_tipo', 'plan_motivo', 'plan_objetivo']]})
    await m.abrir('#/analizar/hoy')
    await m.ve('Abrir Claude', ms=9000)
    e = await m.pg.locator('a[data-a=claude-abierto]').first.get_attribute('href')
    assert e.startswith('https://claude.ai/new?q=') and 'Route' in e, e
    await m.toca('a[data-a=claude-abierto]')
    p = (await m.mira())['hojas']['Peticion']
    assert p[0][0] == 'hoy' and 'Press banca' in ''.join(r[0] for r in p[2:]), p
    await m.pide('/_escribe', {'token': m.token, 'hoja': 'Analisis', 'fila': ['hoy', dt.datetime.now().strftime('%Y-%m-%d %H:%M'), 'Has progresado en banca.', 'pull', 'Toca espalda', 'Remo 72,5×8']})
    await m.visible(False)
    await m.visible(True)
    await m.ve('Has progresado en banca', ms=9000)
    await m.pagina('#/inicio')
    await m.toca('#app [data-a=ir][data-ruta=tronco]')
    await m.ve('Remo 72,5×8')


@prueba
async def peso_y_batido(m):
    await m.hoja(VIDA())
    await m.abrir('#/peso')
    await m.escribe('#pes-kg, [data-e=pes-num]', '72,9')
    await m.toca('[data-a=peso-guardar]')
    w = await m.en_hoja(lambda x: next((d['data'] for p, d in x['docs'].items() if p.startswith('weights/') and p != 'weights/w1'), None), 'el pesaje')
    assert w['kg'] == 72.9
    await m.pagina('#/inicio')
    await m.toca('[data-a=batido]')
    await m.en_hoja(lambda x: 'batido/' + dia(0) in x['docs'], 'el batido')


# ---------- hojas ----------
@prueba
async def apuntar_entiende_lo_que_escribes(m):
    await m.hoja(VIDA())
    await m.abrir()
    casos = [('repasar tema 3 de biología mañana', 'Guardar la tarea para mañana'), ('reunión del club el viernes a las 18:30', 'Poner en el calendario'), ('me preocupa no llegar al examen', 'Guardar la duda')]
    for txt, boton in casos:
        await m.toca('[data-a=apuntar]:not([data-destino])')
        await m.teclea('#ap', txt)
        await m.ve(boton)
        await m.toca('form[data-f=apuntar] [type=submit]')
    d = await m.en_hoja(lambda x: all(any(p.startswith(q) for p in x['docs']) for q in ('tareas/', 'agenda/', 'dudas/')) and x['docs'], 'las tres cosas')
    t = next(v['data'] for p, v in d.items() if p.startswith('tareas/'))
    e = next(v['data'] for p, v in d.items() if p.startswith('agenda/'))
    assert t['rama'] == 'eco' and t['para'] == dia(1), t
    assert e['hora'] == '18:30' and e['tipo'] == 'reunion' and dt.date.fromisoformat(e['fecha']).weekday() == 4, e


@prueba
async def tareas(m):
    await m.hoja({**VIDA(), 'tareas/v': {'t': 'Atrasada', 'creada': 1, 'para': dia(-3)}, 'tareas/h': {'t': 'De hoy', 'creada': 2, 'para': dia(0)}})
    await m.abrir('#/hojas/tareas')
    await m.toca('[data-a=tareas-atras][data-v=hoy]')
    await m.en_hoja(lambda x: x['docs']['tareas/v']['data']['para'] == dia(0), 'la atrasada, para hoy')
    await m.toca('[data-a=tarea-hecha][data-id=h]')
    await m.en_hoja(lambda x: x['docs']['tareas/h']['data'].get('hecha'), 'la hecha')
    await m.teclea('form[data-f=tarea-nueva] input, form[data-f=tarea-nueva] textarea', 'Otra más')
    await m.pg.keyboard.press('Enter')
    await m.ve('Otra más')
    await m.toca('[data-a=tarea-abrir]', n=0)
    await m.toca('[data-a=ta-borrar]')
    await m.toca('#avisos button', 'Deshacer')
    n = await m.pg.locator('[data-a=tarea-hecha]').count()
    assert n >= 2, n


@prueba
async def frentes(m):
    await m.hoja(VIDA())
    await m.abrir('#/hojas/frentes')
    await m.toca('[data-a=ir][data-ruta=frente][data-id=eco]')
    await m.esta_en('frente')
    await m.escribe('[data-e=fr-nota]', 'Voy por la elasticidad')
    await m.en_hoja(lambda x: x['docs']['ramas/all']['data']['lista'][0].get('nota') == 'Voy por la elasticidad', 'dónde lo dejo')
    await m.toca('[data-a=fr-menu]')
    await m.toca('[data-a=fr-chat]:visible', texto=None)
    await m.escribe('form[data-f=enlace] input', 'esto no es un enlace')
    await m.toca('form[data-f=enlace] [type=submit]')
    await m.escribe('form[data-f=enlace] input', 'https://claude.ai/chat/otro')
    await m.toca('form[data-f=enlace] [type=submit]')
    await m.en_hoja(lambda x: x['docs']['ramas/all']['data']['lista'][0]['chat'] == 'https://claude.ai/chat/otro', 'el enlace del chat')


@prueba
async def bandeja_de_los_chats(m):
    """Lo que un chat de Claude deja en la hoja llega a su frente y entra donde toca con un toque."""
    await m.hoja(VIDA(), hojas={'Bandeja': [['fecha', 'origen', 'tipo', 'texto', 'para', 'hora', 'enlace'], [dia(0), 'Biología', 'tarea', 'Hacer los ejercicios 3 y 4', dia(2), '', ''],
                                            [dia(0), 'Biología', 'examen', 'Parcial de Biología', dia(9), '9:00', ''], [dia(0), 'Club', 'novedad', 'Han abierto plazas para la charla', '', '', 'https://ejemplo.es/charla']]})
    await m.abrir('#/hojas/frentes')
    await m.ve('Te han dejado tus chats')
    await m.toca('[data-a=bj-entra]', 'Guardar tarea')
    await m.toca('[data-a=bj-entra]', 'Al calendario')
    await m.toca('#avisos button', 'Deshacer')
    await m.toca('[data-a=bj-entra]', 'Al calendario')
    d = await m.en_hoja(lambda x: x['docs'] if any(p.startswith('agenda/') for p in x['docs']) and any(p.startswith('tareas/') for p in x['docs']) else None, 'la tarea y el examen')
    t, e = [[v['data'] for p, v in d.items() if p.startswith(k)] for k in ('tareas/', 'agenda/')]
    assert len(t) == len(e) == 1 and (t[0]['rama'], t[0]['para']) == ('eco', dia(2)) and (e[0]['tipo'], e[0]['fecha'], e[0]['hora'], e[0]['rama']) == ('examen', dia(9), '09:00', 'eco'), (t, e)
    await m.toca('[data-a=bj-visto]')
    await m.no_ve('Te han dejado tus chats')
    # vas al chat, le dices «manda esto a Route» y vuelves
    await m.pide('/_escribe', {'token': m.token, 'hoja': 'Bandeja', 'fila': [dia(0), 'Biología', 'tarea', 'Preguntar por la revisión', '', '', '']})
    await m.pg.evaluate("(() => { const r = Date.now; let mas = 0; Date.now = () => r() + mas; window.__salta = (n) => { mas += n; }; })()")
    await m.visible(False)
    await m.pg.evaluate('window.__salta(40000)')
    await m.visible(True)
    await m.ve('Preguntar por la revisión')


@prueba
async def la_charla_de_la_semana(m):
    """Lo que esperas, tus dudas y lo previsto van a Claude solo si lo marcas; lo que decidís vuelve a Mente con un toque."""
    chat = 'https://claude.ai/project/raices'
    await m.hoja({**VIDA(), 'settings/main': {'chatRaices': chat}, 'dudas/a': {'texto': 'Creo que no llego a todo', 'creada': ahora() - 3 * 24 * H, 'estado': 'nueva'}, 'dudas/b': {'texto': 'Esto no se lo cuento a nadie', 'creada': ahora() - 2 * 24 * H, 'estado': 'nueva', 'charlas': 2},
                  'agenda/e': {'titulo': 'Entreno', 'tipo': 'entreno', 'fecha': dia(-3), 'hora': '18:00', 'fin': '19:00'}, 'agenda/f': {'titulo': 'Entreno', 'tipo': 'entreno', 'fecha': dia(-2), 'hora': '18:00', 'fin': '19:00'}})
    await m.abrir('#/raices', permisos=['clipboard-read', 'clipboard-write'])
    await m.toca('[data-a=ru-nueva]')
    await m.teclea('#ru-t0', 'aprobar todo en enero')
    await m.toca('form[data-f=ru-nueva] [type=submit]')
    await m.esta_en('rumbo')
    await m.toca('[data-a=ru-duda]', 'Creo que no llego a todo')
    await m.teclea('#ru-plan', 'Quito una cosa de la lista')
    await m.toca('[data-a=ru-va][data-v=atasco]')
    await m.toca('[data-a=ru-porque][data-v=demasiado]')
    x = await m.en_hoja(lambda x: next((r for r in (x['docs'].get('rumbo/all') or {}).get('data', {}).get('lista', []) if r.get('porque')), None), 'la expectativa')
    assert (x['t'], x['freno'], x['plan'], x['va'], x['porque']) == ('Aprobar todo en enero', 'Creo que no llego a todo', 'Quito una cosa de la lista', 'atasco', 'demasiado'), x
    await m.pagina('#/charla')
    await m.ve('Ya la has hablado 2 veces')
    await m.toca('[data-a=ch-duda][data-id=a]')
    await m.toca('[data-a=ch-copia]')
    t = await m.pg.evaluate('navigator.clipboard.readText()')
    assert 'Aprobar todo en enero' in t and 'Se ha atascado'.lower() in t and 'era demasiado' in t and 'Entrenos del calendario: 1 de 2' in t and '«Creo que no llego a todo»' in t, t
    assert 'nadie' not in t, t
    assert await m.abre(chat) == [chat], m.abiertas
    await m.en_hoja(lambda x: x['docs']['dudas/a']['data'].get('charlas') == 1 and x['docs']['rumbo/all']['data'].get('charlaEn'), 'que ha habido charla')
    await m.toca('details summary', 'Cómo está montada')
    await m.toca('[data-a=ch-instrucciones]')
    t = await m.pg.evaluate('navigator.clipboard.readText()')
    assert '«Bandeja»' in t and '024' in t and 'HOJA_DE_PRUEBA' in t, t
    # Claude escribe en la hoja y vuelves a la app
    for tipo, texto, para in [('rumbo', 'Aprobar todo en enero / Quiero hacerlo perfecto / Entrego la versión de una hora', dia(20)), ('práctica', 'Respiración lenta / 5 min / 4 días / antes de dormir', ''), ('tarea', 'Decidir qué dejo para febrero', dia(1)), ('duda', '¿Estoy haciendo demasiadas cosas?', '')]:
        await m.pide('/_escribe', {'token': m.token, 'hoja': 'Bandeja', 'fila': [dia(0), 'Mente', tipo, texto, para, '', '']}) if tipo != 'rumbo' else [await m.pide('/_escribe', {'token': m.token, 'hoja': 'Bandeja', 'fila': f}) for f in (['fecha', 'origen', 'tipo', 'texto', 'para', 'hora', 'enlace'], [dia(0), 'Mente', tipo, texto, para, '', ''])]
    await m.pagina('#/inicio')
    await m.ve('4 cosas de tu charla')
    await m.pagina('#/hojas/frentes')
    await m.no_ve('Te han dejado tus chats')
    await m.pagina('#/raices')
    await m.toca('[data-a=bj-todo]', 'Guardar 4')
    await m.ve('Llevas') if False else await m.ve('0 de 4 días')
    d = await m.en_hoja(lambda x: x['docs'] if ((x['docs']['rumbo/all']['data'].get('practica') or {}).get('dias') == 4 and len([p for p in x['docs'] if p.startswith('dudas/')]) == 3 and any(p.startswith('tareas/') for p in x['docs'])) else None, 'lo decidido en la charla')
    r = d['rumbo/all']['data']
    assert len(r['lista']) == 1 and r['lista'][0]['freno'] == 'Quiero hacerlo perfecto' and r['lista'][0]['para'] == dia(20) and r['practica']['tipo'] == 'lenta', r


@prueba
async def tus_chats_a_un_toque(m):
    """Desde Ajustes se abre el chat donde se hace la app y se añaden los demás. Los de Mente salen en Mente, y lo que mandan entra con un toque."""
    await m.hoja(VIDA(), hojas={'Bandeja': [['fecha', 'origen', 'tipo', 'texto', 'para', 'hora', 'enlace'], [dia(0), 'Observación', 'reto', 'Describir a alguien sin volver a mirarlo', dia(1), '', ''],
                                            [dia(0), 'Observación', 'lectura', 'Manual del buen observador / Clara Nuño', '', '', ''], [dia(0), 'Biología', 'tarea', 'Hacer los ejercicios 3 y 4', '', '', '']]})
    await m.abrir('#/ajustes', permisos=['clipboard-read', 'clipboard-write'])
    await m.toca('[data-a=chat-route]')
    await m.escribe('form[data-f=enlace] input', 'https://claude.ai/share/copia')
    await m.toca('form[data-f=enlace] [type=submit]')
    await m.avisa('copia pública')
    await m.escribe('form[data-f=enlace] input', 'https://claude.ai/code/sesion-de-prueba')
    await m.toca('form[data-f=enlace] [type=submit]')
    await m.en_hoja(lambda x: x['docs']['settings/main']['data'].get('chatRoute') == 'https://claude.ai/code/sesion-de-prueba', 'el enlace de los cambios')
    await m.toca('a.fila-b', 'Pedir un cambio en Route')
    await m.abre('claude.ai/code/sesion-de-prueba')
    await m.toca('.fila-b', 'Tus chats')
    await m.esta_en('ajustes')
    await m.toca('[data-a=ch-nuevo]')
    await m.teclea('#chn-n', 'observación')
    await m.escribe('#chn-u', 'https://claude.ai/chat/obs')
    await m.toca('form[data-f=ch-nuevo] [type=submit]')
    await m.ve('Conectar Observación')
    await m.toca('[data-a=bj-copia]')
    t = await m.pg.evaluate('navigator.clipboard.readText()')
    assert 'origen: Observación' in t and 'reto, tarea, lectura' in t and 'HOJA_DE_PRUEBA' in t, t
    await m.abre('claude.ai/chat/obs')
    r = await m.en_hoja(lambda x: next((r for r in x['docs']['ramas/all']['data']['lista'] if r['nombre'] == 'Observación'), None), 'el chat nuevo')
    assert r['parte'] == 'raices' and r['chat'] == 'https://claude.ai/chat/obs', r
    await m.toca('#hojas [data-a=hoja-cerrar]')
    await m.ve('Observación', '.ch-l')
    # lo suyo sale en Mente, y lo del frente, en Avance
    await m.pagina('#/hojas/frentes')
    await m.ve('Hacer los ejercicios 3 y 4')
    await m.no_ve('Observación')
    await m.pagina('#/raices')
    await m.no_ve('Hacer los ejercicios 3 y 4')
    await m.toca('[data-a=bj-entra]', 'Aceptar el reto')
    await m.toca('[data-a=bj-entra]', 'A mis lecturas')
    d = await m.en_hoja(lambda x: x['docs'] if 'libros/all' in x['docs'] and any(p.startswith('tareas/') for p in x['docs']) else None, 'el reto y el libro')
    l, t = d['libros/all']['data']['lista'], [v['data'] for p, v in d.items() if p.startswith('tareas/')]
    assert (l[0]['t'], l[0]['autor']) == ('Manual del buen observador', 'Clara Nuño') and (t[0]['rama'], t[0]['para']) == (r['id'], dia(1)), (l, t)
    await m.toca('[data-a=ir][data-ruta=frente]', 'Observación')
    await m.ve('Describir a alguien sin volver a mirarlo')
    await m.atras()
    await m.esta_en('raices')


@prueba
async def habito_de_lectura(m):
    """Un objetivo por semana, un libro, la página por la que vas y un rato con el temporizador: todo suma en el mismo sitio."""
    mes, hoy = 'lectura/' + dia(0)[:7], 'foco/' + dia(0)
    pon = lambda sel, n: m.pg.locator(sel).first.evaluate('(c, n) => { c.focus(); c.value = n; c.blur(); c.dispatchEvent(new Event("change", { bubbles: true })); }', str(n))
    leidas = lambda x: sum(i.get('pag', 0) for i in (x['docs'].get(mes) or {}).get('data', {}).get('items', []))
    await m.hoja(VIDA())
    await m.abrir('#/raices', reloj=RELOJ())
    await m.toca('[data-a=le-objetivo]')
    await m.ve('4 días')
    await m.toca('[data-a=le-mas]', n=0)
    await m.ve('3 días', '#hojas')
    await m.toca('[data-a=le-o-si]')
    await m.esta_en('leer')
    await m.ve('¿Qué estás leyendo?')
    await m.teclea('#le-n', 'cuaderno de mareas / Inés Olmo')
    await m.toca('form[data-f=le-nuevo] [type=submit]')
    await m.ve('Cuaderno de mareas', '.le-t')
    await pon('#le-d', 248)
    await pon('#le-p', 30)
    await m.avisa('30 páginas más hoy')
    await m.en_hoja(lambda x: leidas(x) == 30 and x['docs']['libros/all']['data']['lista'][0].get('de') == 248, 'las páginas de hoy')
    await pon('#le-p', 300)
    await m.avisa('Última página')
    await pon('#le-p', 30)
    await m.avisa('Corregido')
    await m.en_hoja(lambda x: leidas(x) == 30 and x['docs']['libros/all']['data']['lista'][0]['pag'] == 30, 'la página corregida')
    await m.toca('[data-a=le-ahora]')
    await m.esta_en('bloqueo')
    await m.ve('Cuaderno de mareas')
    await m.pasa(1502)
    await m.ve('de lectura')
    await pon('#fo-pag', 55)
    x = await m.en_hoja(lambda x: x['docs'] if leidas(x) == 55 and hoy in x['docs'] else None, 'el rato y sus páginas')
    f = x[hoy]['data']['items'][0]
    assert (f['rama'], f['min'], f['completo']) == ('leer', 25, True), f
    await m.pagina('#/raices')
    await m.ve('1 de 3 días')
    await m.ve('Página 55 de 248')
    await m.toca('[data-a=ir][data-ruta=leer]')
    await m.toca('[data-a=le-menu]')
    await m.toca('[data-a=le-acaba]')
    await m.ve('¿Qué estás leyendo?')
    await m.ve('Leídos (1)')
    await m.toca('#avisos button', 'Deshacer')
    await m.ve('Cuaderno de mareas', '.le-t')
    await m.toca('[data-a=le-apunta][data-dia="1"]')
    await m.toca('[data-a=le-min][data-v="20"]')
    await m.toca('form[data-f=le-rato] [type=submit]')
    await m.en_hoja(lambda x: any(i['min'] == 20 for k, v in x['docs'].items() if k.startswith('lectura/') for i in v['data']['items']), 'lo de ayer')


@prueba(entero=True)
async def avisos_en_el_movil(m):
    """Con la app delante, el aviso sale dentro. Con la app cerrada, sale como notificación y su botón hace lo suyo sin abrirla."""
    await m.hoja({**VIDA(), 'tareas/a': {'t': 'Llamar al dentista', 'creada': 1, 'para': dia(0), 'hora': '17:10', 'rama': None}, 'tareas/b': {'t': 'Comprar cuerdas', 'creada': 2, 'para': dia(0), 'hora': '23:50', 'rama': None}})
    m.vale.append('Push API in incognito')  # de prueba no hay a quién pedirle la dirección: se hace la llamada a mano
    await m.abrir('#/avisos', sw=True, reloj=RELOJ(), permisos=['notifications'])
    await m.ve('Llamar al dentista')
    await m.pasa(602)
    await m.avisa('Llamar al dentista')
    await m.toca('#avisos button', 'Hecha')
    await m.en_hoja(lambda x: x['docs']['tareas/a']['data'].get('hecha'), 'la tarea hecha desde el aviso')
    # cerrada: la lista ya está en el móvil y la llamada que llega de fuera viene vacía
    cdp, regs = await m.ctx.new_cdp_session(m.pg), []
    cdp.on('ServiceWorker.workerRegistrationUpdated', lambda e: regs.extend(e['registrations']))
    await cdp.send('ServiceWorker.enable')
    await m.pg.evaluate("(t) => caches.open('route-avisos').then((c) => c.put('lista', new Response(JSON.stringify([{ id: 't:b', t, hasta: t + 3600000, titulo: 'Comprar cuerdas', cuerpo: 'La tienes para hoy.', ruta: 'tareas', botones: [['hecha', 'Hecha'], ['luego+60', 'En 1 hora']] }]))))", ahora())
    await m.pg.goto('about:blank')
    await cdp.send('ServiceWorker.deliverPushMessage', {'origin': m.origen, 'registrationId': regs[-1]['registrationId'], 'data': ''})
    sw = m.ctx.service_workers[0]
    for _ in range(60):
        l = await sw.evaluate("self.registration.getNotifications().then((l) => l.map((n) => [n.title, n.body, n.actions.map((a) => a.title)]))")
        if l:
            break
        await asyncio.sleep(.1)
    assert l == [['Comprar cuerdas', 'La tienes para hoy.', ['Hecha', 'En 1 hora']]], l
    await sw.evaluate("async () => { const [n] = await self.registration.getNotifications(), e = new NotificationEvent('notificationclick', { notification: n, action: 'hecha' }); let p; e.waitUntil = (x) => { p = x; }; self.dispatchEvent(e); await p; }")
    assert not await sw.evaluate('self.registration.getNotifications().then((l) => l.length)'), 'la notificación sigue puesta'
    await m.pagina('#/hojas')
    await m.en_hoja(lambda x: x['docs']['tareas/b']['data'].get('hecha'), 'la tarea hecha desde la notificación')


# ---------- foco y bloqueo ----------


@prueba
async def foco_con_bloqueo(m):
    await m.hoja(VIDA())
    await m.abrir(reloj=RELOJ(), permisos=['notifications'])
    await m.toca('[data-a=ini-foco]')
    if await m.ruta() != 'bloqueo':
        await m.toca('.fo .btn-acc')
    await m.esta_en('bloqueo')
    await m.ve('Hasta las 17:25')
    for r in ('inicio', 'tronco', 'calendario'):  # por mucho que se intente, siempre lleva al mismo sitio
        await m.pg.evaluate(f"import('/js/nucleo/nav.js').then((n) => n.ir('{r}'))")
        await m.pg.wait_for_timeout(250)
        assert await m.ruta() == 'bloqueo', r
    await m.atras()
    assert await m.ruta() == 'bloqueo', 'el gesto de atrás se salta el bloqueo'
    h = await m.pg.locator('a[data-a=bl-abre]').evaluate_all('(l) => l.map((a) => a.href)')
    assert any('package=com.google.android.apps.youtube.music' in x and x.startswith('intent://') for x in h), h
    await m.pasa(300)
    await m.visible(False)  # se va a otra app…
    await m.pasa(95)
    await m.visible(True)  # …y vuelve
    await m.toca('[data-a=bl-aclara]', 'Un despiste')
    await m.toca('[data-a=bl-salir]')
    await m.ve('Mantén pulsado')
    await m.no_ve('Seguir concentrado')
    await m.mantiene('[data-a=bl-salir]', 1700)
    await m.ve('Seguir concentrado')
    await m.toca('#hojas [data-a=hoja-cerrar]')
    await m.pasa(1200)
    f = await m.en_hoja(lambda x: (x['docs'].get('foco/' + dia(0)) or {}).get('data', {}).get('items'), 'el foco terminado')
    assert f[0]['min'] == 25 and f[0]['completo'] and f[0]['despistes'] == 1 and f[0]['fuera'] >= 1, f
    await m.pg.wait_for_timeout(500)
    assert await m.ruta() != 'bloqueo', 'sigue cerrado después de terminar'


@prueba
async def foco_apuntar_sin_salir(m):
    await m.hoja(VIDA())
    await m.abrir('#/hojas', reloj=RELOJ())
    await m.toca('[data-a=fo-que]')
    await m.toca('#hojas [data-a=fo-en]', 'Biología')
    await m.toca('.fo .btn-acc')
    await m.esta_en('bloqueo')
    await m.ve('Biología')
    await m.toca('[data-a=apuntar]')
    await m.teclea('#ap', 'llamar a mi abuela')
    await m.toca('form[data-f=apuntar] [type=submit]')
    await m.avisa('Sigue con lo tuyo')
    assert await m.ruta() == 'bloqueo'
    await m.mantiene('[data-a=bl-salir]', 1700)
    await m.toca('[data-a=bl-pausa]')
    await m.pg.wait_for_timeout(300)
    assert await m.ruta() != 'bloqueo', 'en pausa se puede usar Route'
    await m.pagina()
    await m.ve('En pausa') if await m.ruta() == 'hojas' else None


@prueba
async def foco_alargar_sonido_y_descartar(m):
    """Cinco minutos más, un fondo que suena mientras dura y un foco descartado por error que se recupera."""
    suena = "import('/js/nucleo/sonido.js').then((s) => s.fondoPuesto())"
    await m.hoja({**VIDA(), 'settings/foco': {'trabajo': 25, 'bloqueo': 'no'}})
    await m.abrir('#/hojas', reloj=RELOJ())
    await m.toca('[data-a=fo-son]')
    await m.toca('[data-a=fo-son-si][data-v=lluvia]')
    assert await m.pg.evaluate(suena) == 'lluvia', 'no suena la prueba'
    await m.toca('#hojas [data-a=hoja-cerrar]')
    await m.toca('.fo .btn-acc')
    await m.pasa(60)
    await m.ve(re.compile(r'^2[34]:\d\d$'), '.fo')
    assert await m.pg.evaluate(suena) == 'lluvia', 'no suena durante el foco'
    await m.toca('[data-a=fo-mas]')
    await m.ve(re.compile(r'^2[89]:\d\d$'), '.fo')
    await m.toca('[data-a=fo-tira]')
    await m.avisa('Foco descartado')
    assert await m.pg.evaluate(suena) == '', 'sigue sonando sin foco'
    await m.toca('#avisos button', 'Deshacer')
    await m.ve(re.compile(r'^2[89]:\d\d$'), '.fo')
    await m.pasa(1740)
    f = await m.en_hoja(lambda x: (x['docs'].get('foco/' + dia(0)) or {}).get('data', {}).get('items'), 'el foco recuperado')
    assert len(f) == 1 and f[0]['min'] == 30 and f[0]['completo'], f


@prueba
async def descanso_que_empieza_solo(m):
    """Al acabar un foco, el descanso arranca sin tocar nada, propone algo y deja apuntar dónde lo dejas."""
    await m.hoja({**VIDA(), 'settings/foco': {'trabajo': 25, 'bloqueo': 'no'}})
    await m.abrir('#/hojas', reloj=RELOJ())
    await m.toca('[data-a=fo-que]')
    await m.toca('#hojas [data-a=fo-en]', 'Biología')
    await m.toca('.fo .btn-acc')
    await m.pasa(25 * 60 + 1)
    await m.ve('Hasta las 17:30', '.fo')
    uno = await m.texto('.fo-idea b')
    await m.escribe('#fo-nota', 'El ejercicio 4')
    await m.toca('[data-a=pa-otra]')
    dos = await m.texto('.fo-idea b')
    assert uno == 'Levántate y camina' and dos and dos != uno, (uno, dos)
    await m.en_hoja(lambda x: x['docs']['ramas/all']['data']['lista'][0].get('nota') == 'El ejercicio 4', 'dónde lo dejas, apuntado en el descanso')
    await m.toca('[data-a=volver]')
    await m.ve(dos)  # la portada también lo dice
    await m.toca('.ini-fila.p-hojas .btn-parte')
    await m.pasa(5 * 60)
    await m.ve('Listo para empezar', '.fo')
    assert await m.pg.input_value('#fo-nota') == 'El ejercicio 4', 'la nota tiene que seguir a mano hasta el foco siguiente'
    await m.toca('.fo .btn-acc')
    await m.no_ve('¿Dónde lo dejas?')


@prueba
async def descanso_sin_movil(m):
    """Con el bloqueo también en el descanso corto: qué hacer y poco más. En el descanso no se vigila si te vas."""
    await m.hoja({**VIDA(), 'settings/foco': {'trabajo': 25, 'sinMovil': True}})
    await m.abrir('#/hojas', reloj=RELOJ(), permisos=['notifications'])
    await m.toca('.fo .btn-acc')
    await m.esta_en('bloqueo')
    await m.pasa(25 * 60 + 1)
    await m.ve('Descanso hasta las 17:30')
    assert await m.ruta() == 'bloqueo' and not await m.pg.locator('a[data-a=bl-abre]').count()
    await m.visible(False)
    await m.pasa(60)
    await m.visible(True)
    await m.no_ve('¿Qué ha pasado?')
    await m.mantiene('[data-a=bl-salir]', 1700)
    await m.toca('[data-a=bl-abrir]')
    await m.esta_en('hojas')
    await m.ve('Hasta las 17:30', '.fo')
    await m.pasa(5 * 60)
    f = await m.en_hoja(lambda x: (x['docs'].get('foco/' + dia(0)) or {}).get('data', {}).get('items'), 'el foco')
    assert len(f) == 1 and f[0]['despistes'] == 0, f


@prueba
async def foco_que_acaba_con_la_app_cerrada(m):
    """Android cierra la app a medias: al volver, el foco está apuntado y el descanso va por donde iría."""
    async def cierra(minutos):
        await m.pg.close()
        m.pg = None
        await m.ctx.clock.fast_forward(minutos * 60000)
        await m.pagina('#/hojas')
    await m.hoja({**VIDA(), 'settings/foco': {'trabajo': 25, 'bloqueo': 'no'}})
    await m.abrir('#/hojas', reloj=RELOJ())
    await m.toca('.fo .btn-acc')
    await cierra(27)
    await m.ve('Hasta las 17:30', '.fo')
    await m.toca('.fo [data-a=fo-fin]')
    await m.toca('.fo .btn-acc')
    await cierra(60)
    await m.ve('Listo para empezar', '.fo')
    f = await m.en_hoja(lambda x: len((x['docs'].get('foco/' + dia(0)) or {}).get('data', {}).get('items', [])) == 2 and x['docs']['foco/' + dia(0)]['data']['items'], 'los dos focos')
    assert [x['min'] for x in f] == [25, 25], f
    await m.toca('[data-a=fo-fase][data-v=libre]')
    await m.toca('.fo .btn-acc')
    await m.pasa(50 * 60 + 2)
    await m.ve('Buen momento para parar', '.fo')


@prueba
async def descansos_a_tu_gusto(m):
    """Quitar una idea, poner un día libre, cambiar de ritmo y un paseo fijo que avise."""
    d = (dt.date.today().weekday() + 1) % 7
    await m.hoja(VIDA())
    await m.abrir('#/hojas')
    await m.toca('[data-a=pa-ver]')
    await m.toca('[data-a=pa-idea][data-v=ventana]')
    await m.toca(f'[data-a=pa-libre][data-d="{d}"]')
    c = await m.en_hoja(lambda x: (x['docs'].get('settings/foco') or {}).get('data', {}).get('libres') and x['docs']['settings/foco']['data'], 'el día libre')
    assert c['libres'] == [d] and c['sinIdeas'] == ['ventana'], c
    await m.toca('[data-a=pa-paseo]')
    assert await m.pg.input_value('#ev-t') == 'Caminar 15 minutos'
    await m.toca('form[data-f=evento] [type=submit]')
    e = await m.en_hoja(lambda x: next((v['data'] for p, v in x['docs'].items() if p.startswith('agenda/')), None), 'el paseo')
    assert e['rep']['dias'] == [1, 2, 3, 4, 5] and (e['hora'], e['fin']) == ('15:30', '15:45'), e
    await m.toca('#avisos button', 'A Google')
    await m.abre('calendar.google.com', 'BYDAY%3DMO%2CTU%2CWE%2CTH%2CFR')
    await m.toca('[data-a=pa-ver]')
    await m.ve('De lunes a viernes a las 15:30')
    await m.toca('#hojas [data-a=fo-ajustes]')
    await m.toca('[data-a=fo-ritmo][data-v=medio]')
    c = await m.en_hoja(lambda x: x['docs']['settings/foco']['data'].get('ciclos') == 2 and x['docs']['settings/foco']['data'], 'el ritmo')
    assert (c['trabajo'], c['corto'], c['largo']) == (50, 10, 25), c
    await m.pagina('#/inicio')
    await m.ve('día libre')


@prueba
async def llave_para_salir(m):
    lector = "window.BarcodeDetector = class { static async getSupportedFormats() { return ['qr_code', 'ean_13']; } async detect() { return window.__codigo ? [{ rawValue: window.__codigo, format: 'ean_13' }] : []; } };"
    await m.hoja({**VIDA(), 'settings/foco': {'trabajo': 25}})
    await m.abrir('#/hojas', reloj=RELOJ(), permisos=['camera'])
    await m.ctx.add_init_script(lector)
    await m.pagina('#/hojas')
    await m.toca('[data-a=bl-ajustes]')
    await m.toca('[data-a=bl-nivel][data-v=llave]')
    await m.toca('[data-a=bl-crea]')
    await m.pg.evaluate("window.__codigo = '8410000000001'")
    await m.toca('[data-a=bl-graba][data-v=codigo]')
    c = await m.en_hoja(lambda x: (x['docs'].get('settings/foco') or {}).get('data', {}).get('llave') and x['docs']['settings/foco']['data'], 'la llave')
    assert c['bloqueo'] == 'llave' and '8410000000001' not in json.dumps(c), c
    await m.pagina('#/hojas')
    await m.toca('.fo .btn-acc')
    await m.esta_en('bloqueo')
    await m.pasa(60)
    await m.pg.evaluate("window.__codigo = '999'")
    await m.mantiene('[data-a=bl-salir]', 1700)
    await m.pg.wait_for_timeout(700)
    assert await m.ruta() == 'bloqueo', 'se abre con otro código'
    await m.pg.evaluate("window.__codigo = '8410000000001'")
    await m.pg.wait_for_timeout(900)
    await m.pasa(1)
    t = await m.texto('body')
    assert 'Pausar' in t or 'Terminar' in t, t[:400]


# ---------- raíces ----------
@prueba
async def duda_que_acaba_en_el_calendario(m):
    await m.hoja(VIDA())
    await m.abrir('#/raices')
    await m.teclea('#dn', 'No sé si apuntarme al viaje de fin de curso')
    await m.toca('form[data-f=duda-nueva] [type=submit]')
    await m.ve('No sé si apuntarme al viaje de fin de curso')
    if await m.ruta() != 'duda':
        await m.toca('[data-a=ir][data-ruta=duda]')
    await m.toca('[data-a=du-via][data-v=resolver]')
    await m.escribe('#du-n', 'algo') if await m.pg.locator('#du-n').count() and not await m.pg.locator('.du-p', has_text='paso').count() else None
    for _ in range(6):
        if await m.pg.locator('[data-a=du-dia]').count():
            break
        if not await m.pg.locator('#du-n').input_value():
            await m.escribe('#du-n', 'Preguntar cuánto cuesta y quién va')
        await m.toca('.dos .btn', n=1)
    await m.toca('[data-a=du-dia][data-v="' + dia(1) + '"]')
    await m.escribe('#du-h', '19:00')
    await m.pg.locator('#du-h').dispatch_event('change')
    for _ in range(5):
        if not await m.pg.locator('.du-pasos').count():
            break
        if await m.pg.locator('#du-n').count() and not await m.pg.locator('#du-n').input_value():
            await m.escribe('#du-n', 'Me agobio y lo dejo: mando un audio')
        await m.toca('.dos .btn', n=1)
    e = await m.en_hoja(lambda x: next((d['data'] for p, d in x['docs'].items() if p.startswith('agenda/')), None), 'el paso en el calendario')
    assert (e['fecha'], e['hora']) == (dia(1), '19:00'), e
    q = await m.en_hoja(lambda x: next((d['data'] for p, d in x['docs'].items() if p.startswith('dudas/') and d['data'].get('estado') == 'tratada'), None), 'la duda tratada')
    assert q['evento'], q


@prueba
async def practica_entera(m):
    await m.hoja(VIDA())
    await m.abrir('#/practica/suspiro', reloj=RELOJ())
    await m.toca('[data-a=pr-empieza]')
    await m.pasa(5)
    await m.toca('[data-a=pr-pausa]')
    await m.pasa(600)
    await m.toca('[data-a=pr-pausa]')
    for _ in range(40):
        await m.pasa(15)
        if await m.pg.locator('[data-a=volver]', has_text='Listo').count():
            break
    d = await m.en_hoja(lambda x: (x['docs'].get('medita/' + dia(0)) or {}).get('data', {}).get('items'), 'la práctica')
    assert d[0]['tipo'] == 'suspiro' and 1 <= d[0]['min'] <= 6, d
    await m.toca('[data-a=volver]', 'Listo')
    assert await m.ruta() in ('raices', 'inicio')


@prueba
async def cerrar_el_dia(m):
    await m.hoja({**VIDA(), 'tareas/h': {'t': 'De hoy sin hacer', 'creada': 2, 'para': dia(0)}})
    await m.abrir('#/cierre', reloj=dt.datetime.now().replace(hour=23, minute=5))
    await m.escribe('[data-e=ci-manana]', 'Imprimir los apuntes\nGimnasio a las 18:00')
    await m.escribe('[data-e=ci-ronda]', 'Si me dará tiempo')
    await m.toca('[data-a=ci-cierra]')
    d = await m.en_hoja(lambda x: any(p.startswith('agenda/') for p in x['docs']) and any(p.startswith('dudas/') for p in x['docs']) and x['docs'], 'lo de mañana y lo que ronda')
    e = next(v['data'] for p, v in d.items() if p.startswith('agenda/'))
    t = [v['data'] for p, v in d.items() if p.startswith('tareas/') and v['data']['t'] == 'Imprimir los apuntes']
    assert (e['titulo'], e['fecha'], e['hora']) == ('Gimnasio', dia(1), '18:00') and t and t[0]['para'] == dia(1), (e, t)


# ---------- calendario, navegación y ajustes ----------
@prueba
async def calendario_y_google(m):
    ini = int(dt.datetime.fromisoformat(dia(1) + 'T10:00').timestamp() * 1000)
    await m.hoja(VIDA(), calendarios=[{'nombre': 'Personal', 'eventos': []}])
    await m.abrir('#/calendario')
    await m.toca('[data-a=cal-dia][data-k="' + dia(1) + '"]') if await m.pg.locator('[data-a=cal-dia][data-k="' + dia(1) + '"]').count() else None
    await m.toca('header [data-a=cal-nuevo], [data-a=cal-nuevo]')
    await m.escribe('#ev-t', 'Clase de Biología')
    await m.toca('[data-a=ev-rep]')
    await m.toca('form[data-f=evento] [type=submit]')
    e = await m.en_hoja(lambda x: next((d['data'] for p, d in x['docs'].items() if p.startswith('agenda/')), None), 'la clase')
    assert e['rep']['dias'] and e['titulo'] == 'Clase de Biología', e
    c = await m.en_hoja(lambda x: next((k for k in x['calendarios'] if k['nombre'] == 'Route' and k['eventos']), None), 'la copia en Google')
    assert c['eventos'][0]['titulo'] == 'Clase de Biología'
    await m.toca('[data-a=cal-abrir]')
    await m.ve('Se copia solo')
    await m.toca('[data-a=ev-borrar]')
    await m.toca('[data-a=ev-todos]')
    await m.en_hoja(lambda x: not any(p.startswith('agenda/') for p in x['docs']) and not next(k for k in x['calendarios'] if k['nombre'] == 'Route')['eventos'], 'el borrado, también en Google')
    await m.toca('#avisos button', 'Deshacer')
    await m.en_hoja(lambda x: any(p.startswith('agenda/') for p in x['docs']), 'deshacer el borrado')
    del ini


@prueba
async def calendario_se_desliza(m):
    """De lado cambia de mes o de semana; de arriba abajo, no."""
    DIAS = ".cal-dias:not([inert])"  # mientras se cambia hay dos: la que entra y la que se va
    async def titulo():
        return await m.texto('.cal h2'), await m.pg.locator(DIAS).get_attribute('data-clave')

    async def llega(vale, que):
        for _ in range(60):
            t = await titulo()
            if vale(t):
                return t
            await asyncio.sleep(.05)
        raise Fallo(f'{que}: {t}')
    await m.hoja(VIDA())
    await m.abrir('#/calendario')
    hoy = await titulo()
    await m.desliza(DIAS, -190)
    await llega(lambda t: t != hoy, 'no cambia de mes')
    await m.desliza(DIAS, 190)
    await llega(lambda t: t == hoy, 'no vuelve al mes de hoy')
    await m.desliza(DIAS, 30, 150)
    await asyncio.sleep(.5)
    assert await titulo() == hoy, 'cambia al subir y bajar'
    await m.toca('[data-a=cal-vista]')
    semana = await llega(lambda t: t[1].endswith('s'), 'no pasa a la semana')
    await m.desliza(DIAS, -190)
    await llega(lambda t: t != semana, 'no cambia de semana')
    await m.toca('[data-a=cal-hoy]')
    await llega(lambda t: t == semana, 'no vuelve a esta semana')


@prueba
async def google_se_ve_y_se_puede_dejar_de_copiar(m):
    ini = int(dt.datetime.fromisoformat(dia(1) + 'T10:00').timestamp() * 1000)
    await m.hoja({**VIDA(), 'agenda/e1': {'titulo': 'Reunión del club', 'tipo': 'reunion', 'fecha': dia(1), 'hora': '18:00', 'fin': '19:00'}}, calendarios=[{'nombre': 'Personal', 'eventos': [{'titulo': 'Dentista', 'ini': ini, 'fin': ini + H, 'lugar': 'Centro'}]}])
    await m.abrir('#/calendario')
    await m.toca('[data-a=cal-dia][data-k="' + dia(1) + '"]')
    await m.ve('Dentista')
    await m.pagina('#/estado')
    await m.toca('[data-a=aj-sw][data-k=copiaGoogle]')
    await m.en_hoja(lambda x: x['docs']['settings/main']['data'].get('copiaGoogle') is False and not any(c['eventos'] for c in x['calendarios'] if c['nombre'] == 'Route'), 'quitar la copia de Google')


@prueba
async def atras_nunca_se_sale(m):
    await m.hoja(VIDA())
    await m.abrir()
    await m.toca('#app [data-a=ir][data-ruta=ajustes]')
    await m.toca('[data-a=ir][data-id=aspecto]')
    await m.atras()
    await m.ve('Acerca de Route')
    await m.toca('[data-a=fo-ajustes]')
    await m.pg.locator('#hojas .hoja').first.wait_for(state='visible')
    await m.atras()  # cierra la hoja y se queda donde estaba
    assert await m.pg.locator('#hojas .hoja').count() == 0 and await m.ruta() == 'ajustes'
    await m.atras()
    await m.esta_en('inicio')
    await m.toca('[data-a=apuntar]:not([data-destino])')
    await m.teclea('#ap', 'algo a medias')
    await m.atras()
    assert await m.ruta() == 'inicio'
    await m.toca('[data-a=apuntar]:not([data-destino])')
    assert await m.pg.locator('#ap').input_value() == 'algo a medias', 'se pierde lo que estabas escribiendo'


@prueba
async def ajustes_y_copia_de_seguridad(m):
    await m.hoja(VIDA())
    await m.abrir('#/ajustes/aspecto')
    await m.toca('[data-a=aj-color]', n=6)
    await m.toca('[data-a=aj-pon][data-k=colores][data-v=uno]')
    await m.en_hoja(lambda x: x['docs']['settings/main']['data'].get('accent') == '#22D3EE' and x['docs']['settings/main']['data'].get('colores') == 'uno', 'el color')
    await m.pagina('#/ajustes/rutinas')
    await m.escribe('#ru-push', 'Press banca\nFondos')
    await m.pg.locator('#ru-push').dispatch_event('change')
    await m.en_hoja(lambda x: (x['docs'].get('templates/all') or {}).get('data', {}).get('push') == ['Press banca', 'Fondos'], 'la rutina')
    await m.pagina('#/ajustes/datos')
    async with m.pg.expect_download() as d:
        await m.toca('[data-a=aj-baja]')
    copia = json.loads(pathlib.Path(await (await d.value).path()).read_text('utf-8'))
    assert copia['docs']['sessions/s1']['type'] == 'push' and m.token not in json.dumps(copia), 'la copia no debe llevar la clave'
    copia['docs']['weights/recuperado'] = {'kg': 70, 'at': 1000, 'source': 'manual'}
    await m.pg.locator('[data-c=aj-trae]').set_input_files({'name': 'c.json', 'mimeType': 'application/json', 'buffer': json.dumps(copia).encode()})
    await m.toca('#hojas button', 'Añadir')
    await m.en_hoja(lambda x: 'weights/recuperado' in x['docs'], 'lo recuperado')
    await m.toca('[data-a=aj-olvida]')
    await m.toca('#hojas button', 'Quitarlo todo')
    await m.pg.wait_for_timeout(1200)
    q = await m.pg.evaluate("Object.keys(localStorage).filter((k) => k.startsWith('route.')).filter((k) => k !== 'route.ui.v2')")
    assert 'route.token' not in q, q


@prueba
async def compartir_y_atajos(m):
    """Lo que se comparte desde otra app acaba en «Apuntar», y los atajos del icono abren lo suyo."""
    await m.hoja(VIDA())
    await m.abrir(sw=True)
    await m.pg.evaluate('navigator.serviceWorker.ready')
    await m.pagina()
    await m.pg.evaluate("(() => { const f = document.createElement('form'); f.method = 'POST'; f.action = './compartir'; f.enctype = 'multipart/form-data'; for (const [k, v] of [['titulo', 'Beca'], ['texto', 'Plazo hasta el 20 de enero'], ['enlace', 'https://ejemplo.es/beca']]) { const i = document.createElement('input'); i.name = k; i.value = v; f.append(i); } document.body.append(f); f.submit(); })()")
    await m.pg.locator('#ap').wait_for(state='visible', timeout=8000)
    v = await m.pg.locator('#ap').input_value()
    assert 'Beca' in v and 'https://ejemplo.es/beca' in v and 'compartido' not in m.pg.url, (v, m.pg.url)
    await m.pagina('#/practica/suspiro')
    await m.esta_en('practica')
    await m.pagina('#/apuntar')
    await m.pg.locator('#ap').wait_for(state='visible')


@prueba
async def sale_una_version_nueva(m):
    await m.hoja(VIDA())
    await m.abrir(sw=True, puerto=m.puerto + 2)
    await m.pg.evaluate('navigator.serviceWorker.ready')
    await m.pagina()
    v = await m.pg.evaluate("caches.keys().then((k) => k.find((x) => x.startsWith('route-v5')))")
    sw = (RAIZ / 'sw.js').read_text('utf-8')
    otro = re.search(r"const V = '([^']+)'", sw).group(1)
    assert v == otro, (v, otro)
    await m.pide('/_parche', {'archivo': 'sw.js', 'busca': otro, 'pon': 'route-v5-siguiente'})
    try:
        await m.pg.evaluate('navigator.serviceWorker.getRegistration().then((r) => r.update())')
        await m.ve('Hay una versión nueva', ms=9000)
        await m.toca('#avisos button', 'Actualizar', espera=False)
        for _ in range(80):
            await asyncio.sleep(.1)
            try:
                if (await m.pg.evaluate("caches.keys()")).count('route-v5-siguiente') and await m.pg.evaluate("caches.keys().then((k) => !k.includes('" + otro + "'))"):
                    break
            except Exception:
                pass
        else:
            raise Fallo('no se ha actualizado')
        await m.lista()
    finally:
        await m.pide('/_parche', {'archivo': 'sw.js', 'busca': '', 'pon': ''})


ESTRECHO = """() => {
  const mal = [], W = innerWidth, t = (e) => (e.getAttribute('aria-label') || e.innerText || e.id || e.className).trim().slice(0, 40);
  if (document.documentElement.scrollWidth > W) mal.push('se sale: ' + document.documentElement.scrollWidth + ' de ' + W);
  for (const b of document.querySelectorAll('#app button, #app a, #app input, #app textarea, #app summary')) {
    const r = b.getBoundingClientRect(), fijo = (b.closest('p, li') && b.tagName === 'A' && !b.classList.length) || b.closest('.fila-sw'); // un enlace dentro de una frase, o un interruptor: ahí se toca la fila entera
    if (!r.width || !r.height || fijo || b.closest('.tira') || /^(date|time|file)$/.test(b.type)) continue;
    if (r.right > W + 1 || r.left < -1) mal.push('fuera: ' + t(b)); if (r.height < 34 || r.width < 30) mal.push('pequeño ' + Math.round(r.width) + '×' + Math.round(r.height) + ': ' + t(b));
    if (b.scrollWidth > b.clientWidth + 2 && !/INPUT|TEXTAREA/.test(b.tagName) && getComputedStyle(b).overflowX !== 'visible') mal.push('cortado: ' + t(b));
  }
  return mal; }"""


@prueba
async def cabe_en_un_movil_estrecho(m):
    """Con textos largos, ninguna pantalla se sale a lo ancho ni deja botones fuera o demasiado pequeños para el dedo."""
    largo, junto = 'Preparar la presentación del trabajo en grupo de la optativa del segundo cuatrimestre', 'https://ejemplo.com/una-direccion-larguisima-que-no-tiene-espacios-y-sigue-y-sigue'
    docs = {**VIDA(), 'tareas/a': {'t': largo, 'creada': 1, 'para': dia(0), 'rama': 'eco'}, 'tareas/b': {'t': junto, 'creada': 2, 'para': dia(-3), 'rama': None}, 'dudas/a': {'texto': largo + ' ' + junto, 'creada': ahora() - 24 * H, 'estado': 'nueva'}, 'sessions/s4': sesion(1, 'push', 'Tríceps polea unilateral con cuerda y agarre neutro', 102.5, 12, analizada=False),
            'agenda/a': {'titulo': largo, 'tipo': 'examen', 'fecha': dia(3), 'hora': '10:00', 'fin': '12:00', 'rama': 'eco', 'lugar': 'Aula magna del edificio central'}, 'agenda/b': {'titulo': junto, 'tipo': 'reunion', 'fecha': dia(0), 'hora': '23:00', 'fin': '23:30'},
            'rumbo/all': {'lista': [{'id': 'x', 't': largo, 'freno': junto, 'plan': largo, 'creada': 1, 'va': 'atasco', 'vaEn': ahora()}], 'practica': {'tipo': 'cuerpo', 'min': 10, 'dias': 7, 'cuando': largo}},
            'state/current': {'workout': {'id': 'w', 'type': 'push', 'startedAt': ahora() - 20 * 60000, 'idx': 0, 'notes': '', 'exercises': [{'name': 'Tríceps polea unilateral con cuerda y agarre neutro', 'sets': [{'kg': 102.5, 'reps': 12, 'at': ahora() - 5 * 60000, 'tags': {'rir': 1}}]}]}, 'savedAt': ahora()}}
    docs['ramas/all']['lista'][0]['nombre'] = 'Biología molecular y celular aplicada'
    docs['ramas/all']['lista'].append({'id': 'men', 'nombre': 'Observación de gestos y conversaciones', 'parte': 'raices', 'chat': '', 'nota': largo, 'creada': 1})
    docs |= {'libros/all': {'objetivo': {'que': 'min', 'n': 450}, 'lista': [{'id': 'l1', 't': largo, 'autor': largo, 'pag': 1132, 'de': 1248, 'creada': 1, 'empezado': 2}, {'id': 'l2', 't': junto, 'autor': largo, 'creada': 1}]}, 'lectura/' + dia(0)[:7]: {'items': [{'id': 'e', 'ini': ahora() - 1000, 'min': 95, 'pag': 40, 'libro': 'l1'}]}}
    rutas = ['inicio', 'tronco', 'peso', 'historial', 'resumen/s3', 'analizar/s4', 'preguntar', 'entreno', 'terminar', 'hojas', 'hojas/tareas', 'hojas/frentes', 'frente/eco', 'calendario', 'semana', 'raices', 'leer', 'frente/men', 'duda/a', 'practica/cuerpo', 'charla', 'rumbo/x', 'cierre', 'estado', 'ajustes', 'ajustes/aspecto', 'ajustes/tronco', 'ajustes/rutinas', 'ajustes/datos', 'ajustes/acerca', 'ajustes/chats', 'avisos']
    await m.hoja(docs)
    await m.abrir(w=360, h=640)
    await m.pg.emulate_media(reduced_motion='reduce')  # se mide lo que queda quieto, no lo que aún está entrando
    mal = []
    for w, h in ((360, 640), (320, 568)):
        await m.pg.set_viewport_size({'width': w, 'height': h})
        for r in rutas:
            ruta, _, i = r.partition('/')
            await m.pg.evaluate("([r, id]) => import('/js/nucleo/nav.js').then((n) => n.ir(r, id ? { id } : {}))", [ruta, i])
            await m.pg.wait_for_timeout(230)
            assert await m.ruta() == ruta, f'no abre {r}: está en {await m.ruta()}'
            mal += [f'{w} {r} → {x}' for x in await m.pg.evaluate(ESTRECHO)]
    assert not mal, f'{len(mal)}: ' + ' | '.join(mal)


async def principal(filtros, vieja, puerto=8900, a_la_vez=0):
    srv = subprocess.Popen(['node', str(RAIZ / 'tests/servidor/local.mjs'), str(puerto)] + ([vieja] if vieja else []), stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding='utf-8')
    if 'listo' not in srv.stdout.readline():
        sys.exit('El servidor de pruebas no arranca: ' + srv.stderr.read()[:600])
    l = [p for p in PRUEBAS if (vieja or not p.vieja) and (not filtros or any(f in p.__name__ for f in filtros))]
    mal, t0, sem = [], time.time(), asyncio.Semaphore(a_la_vez or min(6, max(2, (os.cpu_count() or 4) // 3)))  # cada uno pinta su planta: con más, las esperas se quedan cortas

    async def una(nav, f):
        async with sem:
            t = time.time()
            try:
                async with movil(nav, puerto, f.__name__) as m:
                    try:
                        await asyncio.wait_for(f(m), 60)
                    except Exception:
                        try:
                            (RAIZ / 'tests/movil/fallos').mkdir(exist_ok=True)
                            await m.pg.screenshot(path=str(RAIZ / f'tests/movil/fallos/{f.__name__}.png'))
                        except Exception:
                            pass
                        raise
                print(f'✔ {f.__name__} ({time.time() - t:.0f} s)', flush=True)
            except Exception as x:
                mal.append(f.__name__)
                print(f'✖ {f.__name__}: {type(x).__name__}: {str(x)[:2400]}' + (' · CONSOLA: ' + ' | '.join(dict.fromkeys(m.errores))[:900] if m.errores and 'consola' not in str(x) else ''), flush=True)
    try:
        async with async_playwright() as p:
            args = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--host-resolver-rules=MAP script.google.com ~NOTFOUND']
            nav = await p.chromium.launch(headless=True, args=args)
            ent = await p.chromium.launch(channel='chromium', headless=True, args=args + ['--disable-features=NativeNotifications']) if any(f.entero for f in l) else None  # las notificaciones se quedan dentro: no salen en tu ordenador
            await asyncio.gather(*[una(ent if f.entero else nav, f) for f in l])
            for n in filter(None, (nav, ent)):
                await n.close()
    finally:
        srv.terminate()
    print(f'{len(l) - len(mal)} de {len(l)} bien, en {time.time() - t0:.0f} s' + (': fallan ' + ', '.join(mal) if mal else ''))
    return 1 if mal else 0


if __name__ == '__main__':
    a = sys.argv[1:]
    v = a[a.index('--vieja') + 1] if '--vieja' in a else ''
    num = lambda op, d: int(a[a.index(op) + 1]) if op in a else d
    sys.exit(asyncio.run(principal([x for i, x in enumerate(a) if not x.startswith('--') and (i == 0 or not a[i - 1].startswith('--'))], v, num('--puerto', 8900), num('--a-la-vez', 0))))
