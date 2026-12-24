/* Eventos aleatorios del mapa: de vez en cuando cae una estrella fugaz y deja una estrella en el suelo.
   Al recogerla (clic) da un premio al azar: subir una estrella a un juego, sembrar una planta o descubrir un objetivo secundario del cielo.
   Máximo 5 estrellas recogidas en toda la partida. No salen durante la corrupción ni en el apocalipsis. */
(function () {
  'use strict';
  var AN = 1344, AL = 756, MAXIMO = 3;   // eventos RAROS: como mucho 3 por partida
  var SITIOS = [[470, 200], [905, 205], [105, 345], [95, 470], [150, 650], [330, 700], [1250, 450], [1230, 705], [880, 560], [600, 120], [1180, 150]];
  var NOMBRE = { piano: '🎹 Artes · El piano memoria', receta: '🍎 Cultura · La receta mágica', robot: '🤖 Ingeniería · Robot cosechador', arbol: '🌳 Biología · Del árbol a la bandeja', robots: '🏆 Ética · Los 3 robots', libro: '📖 Lenguaje · Mi libro de pasos' };
  var capa = null, fx = null, activa = null, hueco = 0, suerte = 0, cuentaVista = 0;   // 'suerte': sube con lo que haces en el mapa y se va gastando con el tiempo
  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  function cfg() { return Almacen.estado.config; }
  function pct(v, tt) { return (v / tt * 100) + '%'; }
  function crear(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }

  function puedeCaer() {
    var h = H(); return (h.estrellasCaidas || 0) < MAXIMO && !activa && !h.corrupcion && !(h.apoc && h.apoc.fase) && h.bomba !== 'descontrolada' && !document.querySelector('.bomba-ov, .ret-aviso, .apoc-fin');
  }
  function lanzar() {
    if (!puedeCaer()) return false;
    var s = SITIOS[Math.floor(Math.random() * SITIOS.length)], x0 = s[0] + 420 + Math.random() * 120, y0 = -40;
    var el = crear('div', 'estrella-fugaz-ev'); el.style.left = pct(x0, AN); el.style.top = pct(y0, AL); capa.appendChild(el);
    Sonidos.efecto('estrella', cfg());
    var dur = 1300, ini = performance.now();
    (function mover(now) {
      var f = Math.min(1, (now - ini) / dur), e = f * f;
      var x = x0 + (s[0] - x0) * e, y = y0 + (s[1] - y0) * e; el.style.left = pct(x, AN); el.style.top = pct(y, AL);
      if (cfg().animaciones !== false) fx.particula(x, y, (Math.random() - 0.5) * 20, -10 - Math.random() * 20, Math.random() < 0.5 ? '#fff3c4' : '#a8d4ff', 0.7, 1.6 + Math.random() * 1.8);
      if (f < 1) requestAnimationFrame(mover); else { el.remove(); aterriza(s); }
    })(ini);
    activa = { s: s };
    return true;
  }
  function aterriza(s) {
    fx.estallido(s[0], s[1], '#ffe680', 40); fx.onda(s[0], s[1], 120, 0.9, '#ffe680', 3); fx.temblor(250); Sonidos.efecto('carga', cfg());
    var b = crear('button', 'estrella-caida', '<span>⭐</span>'); b.type = 'button'; b.setAttribute('aria-label', 'Una estrella cayó del cielo: recógela');
    b.style.left = pct(s[0], AN); b.style.top = pct(s[1], AL); capa.appendChild(b);
    fx.melo('¡Cayó una estrella fugaz! Recógela antes de que se apague.');
    var vida = setTimeout(function () { if (activa) { b.classList.add('apaga'); setTimeout(function () { b.remove(); }, 1500); activa = null; hueco = 0; } }, 45000);
    b.addEventListener('click', function () { clearTimeout(vida); b.remove(); recoger(s); });
    activa.el = b;
  }
  function recoger(s) {
    var h = H(), est = Almacen.estado; fx.estallido(s[0], s[1], '#ffe680', 50); Sonidos.efecto('moneda', cfg());
    h.estrellasCaidas = (h.estrellasCaidas || 0) + 1; Almacen.guardar();
    var opciones = [];
    // premios que NO hacen el trabajo por ti: un árbol de adorno o un respiro para el cielo
    opciones.push('planta', 'respiro');
    var premio = opciones[Math.floor(Math.random() * opciones.length)];
    if (window.__forzarPremio) premio = window.__forzarPremio;
    activa = null; hueco = 0;
    if (premio === 'estrella') elegirJuego();
    else if (premio === 'respiro') { if (window.Salud) Salud.subeCielo(10); fx.aviso({ icono: '🌌', titulo: 'La estrella calmó el cielo', texto: 'Su luz alejó un poco los meteoros: el Cielo subió 10 puntos.' + queda() }); }
    else if (premio === 'planta') {
      h.premios = (h.premios || 0) + 1; Almacen.guardar(); if (window.Torre && Torre.plantar) Torre.plantar();
      fx.aviso({ icono: '🌱', titulo: 'La estrella sembró una planta', texto: 'Donde cayó, la estrella dejó una semilla y creció una planta nueva en el mapa.' + queda() });
    } else {
      var libres = ['estrella', 'ovni', 'globo'].filter(function (id) { return est.hallazgos.cielo.indexOf(id) < 0; });
      if (libres.length && window.Retos && Retos.descubrir) { Retos.descubrir(libres[0]); fx.aviso({ icono: '🔍', titulo: 'La estrella te enseñó un secreto', texto: 'Te mostró un objeto escondido del cielo: ya cuenta como descubierto.' + queda() }); }
      else elegirJuego();
    }
  }
  function queda() { var n = MAXIMO - (H().estrellasCaidas || 0); return n > 0 ? ' Quedan ' + n + ' estrellas por encontrar.' : ' Era la última estrella fugaz.'; }
  function elegirJuego() {
    var est = Almacen.estado, ov = crear('div', 'bomba-ov'), c = crear('div', 'bomba-caja'); ov.appendChild(c); document.body.appendChild(ov);
    c.innerHTML = '<h2>⭐ ¡Una estrella para ti!</h2><p>Elige a qué juego le sumas 1 estrella (máximo 5).</p><div class="ev-juegos"></div>';
    var fila = c.querySelector('.ev-juegos');
    Almacen.IDS_TODAS.forEach(function (id) {
      var a = est.actividades[id], b = crear('button', 'bomba-robot', '<b>' + NOMBRE[id] + '</b><em>' + '★'.repeat(a.estrellas) + '☆'.repeat(Almacen.MAX_ESTRELLAS - a.estrellas) + '</em>'); b.type = 'button'; b.dataset.id = id; b.disabled = a.estrellas >= Almacen.MAX_ESTRELLAS;
      b.addEventListener('click', function () { a.estrellas = Math.min(Almacen.MAX_ESTRELLAS, a.estrellas + 1); Almacen.guardar(); ov.remove(); Sonidos.efecto('carga', cfg()); if (window.Ciudad) Ciudad.actualizar(); fx.aviso({ icono: '⭐', titulo: '+1 estrella', texto: NOMBRE[id] + ' ahora tiene ' + a.estrellas + ' estrellas.' + queda() }); });
      fila.appendChild(b);
    });
  }
  function bucle() {
    var pa = $('#pantalla-algoritmos'); if (!pa || pa.hidden) return;
    // al azar, y siempre poco común: ~1 cada 30 min en reposo; lo que haces en el mapa sube la 'suerte' (hasta ×6) y la acorta, pero nunca antes de 4 min desde la última
    suerte *= 0.9988; hueco++;
    if (hueco > 240 && puedeCaer() && Math.random() < (1 / 1800) * (1 + suerte)) lanzar();
  }
  window.Eventos = {
    // cosas que aumentan la probabilidad de que caiga una estrella fugaz
    suerte: function (n) { suerte = Math.min(5, suerte + n); },
    iniciar: function () {
      capa = $('#retosCapa'); fx = Retos.fx; setInterval(bucle, 1000);
      var reg = Almacen.registrar; Almacen.registrar = function (id, r) { var a = Almacen.estado.actividades[id], antes = a ? a.estrellas : 0, res = reg.apply(this, arguments); if (a && r && r.aprobado) suerte = Math.min(5, suerte + (a.estrellas > antes ? 1 : 0.35)); return res; };
      var mr = Almacen.marcarReto; if (mr) Almacen.marcarReto = function () { var r = mr.apply(this, arguments); if (r) suerte = Math.min(5, suerte + 1); return r; };
      if (window.Salud) { var sc = Salud.subeCielo; Salud.subeCielo = function (d) { if (d > 0) suerte = Math.min(5, suerte + 0.4); return sc.apply(this, arguments); }; }
      window.__eventos = { lanzar: lanzar, activa: function () { return activa; }, recoger: recoger, suerte: function () { return suerte; }, hueco: function (v) { if (v !== undefined) hueco = v; return hueco; } };
    },
    lanzar: lanzar
  };
})();
