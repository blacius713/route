// Si la app no llega a arrancar (una actualización a medias, por ejemplo), aquí hay una salida.
// Va aparte y sin módulos para que funcione aunque falle todo lo demás. No toca los datos.
(function () {
  try { var e = (localStorage.getItem('route.estilo') || '').split('#'); if (e[1]) { document.documentElement.setAttribute('data-estilo', e[0]); document.querySelector('meta[name=theme-color]').content = '#' + e[1]; } } catch (x) {} // el estilo elegido, antes de pintar nada
  var letra = document.getElementById('letra'); if (letra) { letra.onload = function () { letra.media = 'all'; }; if (letra.sheet) letra.media = 'all'; } // la letra no frena el arranque
  function rescate(motivo) {
    if (window.routeListo) return;
    var app = document.getElementById('app'); if (!app) return;
    app.innerHTML = '<div class="arrancando"><img src="icon-192.png" width="88" height="88" alt=""><b>Route no ha podido abrirse</b><span>Tus datos están a salvo. Suele arreglarse volviendo a descargar la app.</span><button class="btn btn-acc" id="reparar" style="width:100%;max-width:300px">Volver a descargarla</button><small id="motivo"></small></div>';
    document.getElementById('motivo').textContent = motivo || '';
    document.getElementById('reparar').onclick = function () {
      var trabajos = [];
      if ('serviceWorker' in navigator) trabajos.push(navigator.serviceWorker.getRegistrations().then(function (l) { return Promise.all(l.map(function (r) { return r.unregister(); })); }));
      if ('caches' in window) trabajos.push(caches.keys().then(function (l) { return Promise.all(l.map(function (k) { return caches.delete(k); })); }));
      Promise.all(trabajos).catch(function () {}).then(function () { location.reload(); });
    };
  }
  window.addEventListener('error', function (e) { if (!window.routeListo) setTimeout(function () { rescate(e.message || (e.target && (e.target.src || e.target.href)) || ''); }, 1500); }, true);
  window.addEventListener('unhandledrejection', function (e) { if (!window.routeListo) setTimeout(function () { rescate(String((e.reason && e.reason.message) || e.reason || '')); }, 1500); });
  setTimeout(function () { rescate('Está tardando demasiado.'); }, 15000);
})();
