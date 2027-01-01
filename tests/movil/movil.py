"""Un móvil emulado para las pruebas: toca con el dedo, escribe, da a «atrás», se queda sin red y mira qué ha llegado a la hoja."""
import asyncio, json, re, datetime as dt
from contextlib import asynccontextmanager

UA = 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'
LETRAS = {}


def dia(n=0, de=None):
    return ((de or dt.date.today()) + dt.timedelta(days=n)).isoformat()


class Fallo(AssertionError):
    pass


class Movil:
    """Un contexto de navegador con su propia clave y su propia hoja."""

    def __init__(self, navegador, puerto, nombre):
        self.nav, self.puerto, self.base = navegador, puerto, f'http://127.0.0.1:{puerto}'
        self.token = 'k' + re.sub(r'\W|_', '', nombre)
        self.errores, self.abiertas, self.pg, self.ctx = [], [], None, None
        self.vale = []  # trozos de mensajes de error que en esa prueba son esperables

    # ---------- preparar ----------
    async def hoja(self, docs=None, **mas):
        """Crea la hoja en memoria. docs: {ruta: datos} o {ruta: (datos, at)}"""
        d = {k: {'data': v[0], 'at': v[1]} if isinstance(v, tuple) else {'data': v, 'at': 1000} for k, v in (docs or {}).items()}
        r = await self.pide('/_prepara', {'token': self.token, 'docs': d, **mas})
        assert r['ok']

    async def pide(self, ruta, cuerpo=None):
        c = self.ctx or await self.nav.new_context()
        r = await (c.request.post(self.base + ruta, data=json.dumps(cuerpo)) if cuerpo is not None else c.request.get(self.base + ruta))
        t = await r.text()
        if not self.ctx:
            await c.close()
        if r.status != 200:
            raise Fallo(f'{ruta}: {t[:300]}')
        return json.loads(t)

    async def mira(self):
        """Lo que hay ahora en la hoja."""
        return await self.pide('/_mira?token=' + self.token)

    async def abrir(self, hash='', w=412, h=868, reloj=None, sw=False, memoria=None, antes='', con_clave=True, puerto=None, permisos=None):
        puerto = puerto or self.puerto
        self.origen = f'http://127.0.0.1:{puerto}'
        self.ctx = await self.nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=True, has_touch=True, user_agent=UA, locale='es-ES',
                                              timezone_id='Europe/Madrid', color_scheme='dark', service_workers='allow' if sw else 'block', permissions=permisos or [])
        if not sw:  # con service worker, interceptar la red deja a medias el cambio de versión: es cosa de Playwright, no de la app
            await self.ctx.route(re.compile(r'https://fonts\.g'), self._letra)
            await self.ctx.route(re.compile(r'https://(claude\.ai|music\.youtube|calendar\.google)'), self._fuera)
        if reloj:
            await self.ctx.clock.install(time=reloj)
        mem = {'plantaVista': 1, **(memoria or {})}
        ini = f"try {{ if (!localStorage.getItem('__puesto')) {{ localStorage.setItem('__puesto', '1'); {'' if not con_clave else f'localStorage.setItem(`route.token`, `{self.token}`);'} localStorage.setItem('route.ui.v2', {json.dumps(json.dumps(mem))}); {antes} }} }} catch (e) {{}}"
        await self.ctx.add_init_script(ini)
        return await self.pagina(hash)

    async def pagina(self, hash=''):
        """Otra vez desde cero, como si Android hubiera cerrado la app."""
        if self.pg:
            await self.pg.close()
        self.pg = await self.ctx.new_page()
        self.pg.on('console', lambda m: self._apunta(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
        self.pg.on('pageerror', lambda x: self._apunta('EXCEPCIÓN: ' + str(x)))
        self.pg.on('popup', lambda p: self.abiertas.append(p.url))
        await self.pg.goto(self.origen + '/' + hash)
        await self.lista()
        return self

    async def lista(self):
        for _ in range(300):
            if await self.pg.evaluate('window.routeListo === true'):
                return
            await asyncio.sleep(.05)
        raise Fallo('la app no arranca: ' + (await self.texto())[:300])

    def _apunta(self, t):
        if not any(v in t for v in self.vale + ['Service Worker registration blocked', 'net::ERR_INTERNET_DISCONNECTED', 'net::ERR_FAILED', 'Failed to load resource: net::']):
            self.errores.append(t)

    async def red(self, hay):
        """Con conexión o sin ella. `caida` es otra cosa: el móvil cree que hay red, pero la hoja no contesta."""
        await self.ctx.set_offline(not hay)

    async def caida(self, si=True):
        await self.pide('/_red?token=' + self.token + '&hay=' + ('0' if si else '1'))

    async def _letra(self, ruta):
        u = ruta.request.url
        if u not in LETRAS:
            try:
                r = await ruta.fetch()
                LETRAS[u] = (r.status, r.headers, await r.body())
            except Exception:
                await ruta.abort()
                return
        s, h, c = LETRAS[u]
        await ruta.fulfill(status=s, headers=h, body=c)

    async def _fuera(self, ruta):
        await ruta.fulfill(status=200, content_type='text/html', body='<title>otra app</title>')

    # ---------- usar ----------
    def q(self, sel, texto=None, exacto=False):
        l = self.pg.locator(sel)
        if texto is not None:
            l = l.filter(has_text=re.compile('^' + re.escape(texto) + '$') if exacto else texto)
        return l.first

    async def toca(self, sel, texto=None, n=None, espera=True):
        l = self.q(sel, texto) if n is None else self.pg.locator(sel).nth(n)
        try:
            await l.tap(timeout=6000)
        except Exception as x:
            raise Fallo(f'no puedo tocar {sel} {texto or ""}: {str(x).splitlines()[0]} · en pantalla: {(await self.texto())[:200]!r}') from None
        if espera:
            await self.pg.wait_for_timeout(320)
            if await self.pg.locator('.pantalla .codigo').count():
                raise Fallo('la pantalla ha fallado: ' + await self.texto('.pantalla .codigo'))
            a = await self.pg.evaluate('[document.documentElement.scrollWidth, innerWidth]')
            if a[0] > a[1]:
                raise Fallo(f'tras tocar {sel}, la pantalla se sale a lo ancho: {a}')

    async def escribe(self, sel, texto):
        await self.pg.locator(sel).first.fill(texto, timeout=6000)
        await self.pg.wait_for_timeout(120)

    async def teclea(self, sel, texto):
        await self.pg.locator(sel).first.tap(timeout=6000)
        await self.pg.keyboard.type(texto)
        await self.pg.wait_for_timeout(120)

    async def atras(self):
        """El gesto de «atrás» de Android."""
        await self.pg.evaluate('history.back()')
        await self.pg.wait_for_timeout(420)

    async def ve(self, texto, sel='body', ms=6000):
        try:
            await self.pg.locator(sel).get_by_text(texto).first.wait_for(state='visible', timeout=ms)
        except Exception:
            raise Fallo(f'no veo {texto!r} · en pantalla: {(await self.texto())[:300]!r}') from None

    async def avisa(self, texto, ms=6000):
        """El aviso breve de abajo."""
        await self.ve(texto, '#avisos', ms)

    async def abre(self, *trozos, ms=6000):
        """Espera a que la app abra una dirección con esos trozos: el aviso del navegador puede llegar un poco después del toque."""
        for _ in range(ms // 50):
            if self.abiertas and all(t in self.abiertas[-1] for t in trozos):
                return self.abiertas
            await asyncio.sleep(.05)
        raise Fallo(f'no ha abierto {trozos}; lo abierto: {self.abiertas}')

    async def no_ve(self, texto, sel='body'):
        l = self.pg.locator(sel).get_by_text(texto)
        for i in range(await l.count()):
            if await l.nth(i).is_visible():
                raise Fallo(f'no debería ver {texto!r}')

    async def texto(self, sel='body'):
        return re.sub(r'\s+', ' ', await self.pg.locator(sel).first.inner_text())

    async def ruta(self):
        return await self.pg.evaluate("(history.state || {}).ruta || ''")

    async def esta_en(self, ruta, ms=4000):
        for _ in range(ms // 50):
            if await self.ruta() == ruta:
                return
            await asyncio.sleep(.05)
        raise Fallo(f'esperaba estar en «{ruta}» y estoy en «{await self.ruta()}»')

    async def en_hoja(self, prueba, que, ms=8000):
        """Espera a que lo de la hoja cumpla la condición. Devuelve lo que devuelva `prueba`."""
        m = None
        for _ in range(ms // 100):
            m = await self.mira()
            v = prueba(m)
            if v:
                return v
            await asyncio.sleep(.1)
        raise Fallo(f'a la hoja no ha llegado: {que} · hay {sorted(m["docs"])[:12]}')

    async def visible(self, si):
        """Lo que pasa al cambiar de app y al volver."""
        await self.pg.evaluate("""(si) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (si ? 'visible' : 'hidden') }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => !si }); document.dispatchEvent(new Event('visibilitychange')); }""", si)
        await self.pg.wait_for_timeout(150)

    async def pasa(self, segundos):
        """Adelanta el reloj (hace falta abrir con reloj=…)."""
        await self.ctx.clock.fast_forward(int(segundos * 1000))
        await self.pg.wait_for_timeout(200)

    async def desliza(self, sel, dx, dy=0):
        """Pasa el dedo por encima, con sus pasos intermedios."""
        c = await self.pg.locator(sel).first.bounding_box()
        x, y = c['x'] + c['width'] / 2 - dx / 2, c['y'] + c['height'] / 2 - dy / 2
        s = await self.ctx.new_cdp_session(self.pg)
        await s.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
        for i in range(1, 9):
            await s.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x + dx * i / 8, 'y': y + dy * i / 8}]})
        await self.pg.wait_for_timeout(120)  # se levanta con el dedo quieto: si no, el impulso se come el toque siguiente
        await s.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x + dx, 'y': y + dy + 1}]})
        await s.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        await self.pg.wait_for_timeout(350)

    async def mantiene(self, sel, ms):
        c = await self.pg.locator(sel).first.bounding_box()
        x, y = c['x'] + c['width'] / 2, c['y'] + c['height'] / 2
        s = await self.ctx.new_cdp_session(self.pg)
        await s.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
        await self.pg.wait_for_timeout(ms)
        await s.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        await self.pg.wait_for_timeout(300)

    async def cerrar(self):
        if self.ctx:
            await self.ctx.close()


@asynccontextmanager
async def movil(navegador, puerto, nombre):
    m = Movil(navegador, puerto, nombre)
    try:
        yield m
        if m.errores:
            raise Fallo('errores en la consola: ' + ' | '.join(dict.fromkeys(m.errores))[:900])
    finally:
        await m.cerrar()
