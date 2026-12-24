/* Partículas luminosas (neón) sobre cada edificio de la ciudad.
   - Al pasar el ratón: salen partículas del color del edificio, suben con movimiento suave y
     aumentan durante 5 segundos hasta el máximo; después se mantienen igual.
   - Al quitar el ratón: se van apagando poco a poco.
   - Los edificios completados mantienen por defecto una intensidad según sus estrellas
     (con las 5 estrellas, el máximo de partículas y de luz).
   Las coordenadas son las de la imagen de fondo (1344 x 756). */
(function () {
  'use strict';
  var ANCHO = 1344;
  var SUBIDA = 5;      // segundos para llegar al máximo con el ratón encima
  var BAJADA = 4;      // segundos para apagarse al quitar el ratón
  var TASA_MAX = 34;   // partículas por segundo por edificio a intensidad máxima
  var LIMITE = 1100;

  var cv = null, cx = null, sitios = {}, em = {}, parts = [], activo = false, ultimo = 0;
  var dpr = 1, escala = 1, animar = true, sprites = {};

  function mezcla(hex, blanco) {
    var n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    r = Math.round(r + (255 - r) * blanco); g = Math.round(g + (255 - g) * blanco); b = Math.round(b + (255 - b) * blanco);
    return [r, g, b];
  }
  // Mancha de luz con núcleo blanco y halo de color (se dibuja con mezcla aditiva = neón)
  function sprite(hex, blanco) {
    var k = hex + blanco;
    if (sprites[k]) return sprites[k];
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var x = c.getContext('2d'), rgb = mezcla(hex, blanco), col = rgb.join(',');
    var g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.26, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(' + col + ',.95)');
    g.addColorStop(0.55, 'rgba(' + col + ',.4)');
    g.addColorStop(0.75, 'rgba(' + col + ',.1)');
    g.addColorStop(1, 'rgba(' + col + ',0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    sprites[k] = c;
    return c;
  }

  function medir() {
    if (!cv) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = cv.clientWidth || 1, h = cv.clientHeight || 1;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    escala = (w / ANCHO) * dpr;
  }

  function aparecer(id, e, rafaga) {
    var s = sitios[id]; if (!s || parts.length >= LIMITE) return;
    var abajo = s.cy + 0.23 * s.w, alto = s.w * 0.95;
    var p = {
      color: e.color, v: Math.random() < 0.5 ? 0.6 : 0.25,
      x0: s.cx + (Math.random() - 0.5) * s.w * 0.8,
      y: abajo - Math.random() * alto * 0.55,
      vy: -(14 + Math.random() * 32), vx: 0,
      amp: 4 + Math.random() * 12, fr: 0.7 + Math.random() * 1.6, fase: Math.random() * 6.28,
      vida: 2.4 + Math.random() * 2, edad: 0, r: 0.45 + Math.pow(Math.random(), 2.2) * 1.6
    };
    p.x = p.x0;
    if (rafaga) {
      var a = Math.random() * 6.28, rap = 50 + Math.random() * 130;
      p.x0 = s.cx + (Math.random() - 0.5) * s.w * 0.4; p.x = p.x0; p.y = abajo - alto * (0.2 + Math.random() * 0.4);
      p.vx = Math.cos(a) * rap; p.vy = Math.sin(a) * rap - 40; p.amp = 0; p.vida = 1.1 + Math.random() * 1.3; p.r += 0.25;
    }
    parts.push(p);
  }

  function paso(t) {
    if (!activo) return;
    var pant = document.getElementById('pantalla-algoritmos');
    if (!pant || pant.hidden || !cv) { activo = false; return; }
    var dt = Math.min(0.05, Math.max(0.001, (t - ultimo) / 1000)); ultimo = t;
    var algo = parts.length > 0;
    Object.keys(em).forEach(function (id) {
      var e = em[id];
      if (animar && e.sobre) e.nivel = Math.min(1, e.nivel + dt / SUBIDA);
      else e.nivel = Math.max(0, e.nivel - dt / BAJADA);
      var eff = animar ? Math.max(e.base, e.nivel) : e.base;
      // resplandor: sube en medio segundo al pasar el ratón y baja despacio al quitarlo; sin estrellas empiezan apagados
      e.glowH = Math.max(0, Math.min(1, (e.glowH || 0) + (e.sobre ? dt / 0.5 : -dt / 1.4)));
      var luz = Math.max(e.base, e.glowH); if (luz < 0.003) luz = 0;
      if (Math.abs(luz - e.eff) > 0.004) { e.eff = luz; if (e.el) e.el.style.setProperty('--i', luz.toFixed(3)); }
      if (animar && eff > 0.001) {
        e.acum += TASA_MAX * eff * dt;
        while (e.acum >= 1) { e.acum -= 1; aparecer(id, e, false); }
        algo = true;
      }
      if (e.nivel > 0 || e.sobre || e.glowH > 0) algo = true;
    });
    // Física suave: sube con ligera aceleración, ondula de lado a lado y se apaga
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.clearRect(0, 0, cv.width, cv.height);
    cx.globalCompositeOperation = 'lighter';
    var vivas = [];
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      p.edad += dt;
      if (p.edad >= p.vida) continue;
      p.vy -= 3 * dt;                     // flotan un poco más rápido a medida que suben
      p.vx *= 1 - 1.6 * dt;               // la ráfaga inicial se frena
      p.x0 += p.vx * dt; p.y += p.vy * dt;
      var x = p.x0 + Math.sin(p.edad * p.fr + p.fase) * p.amp;
      var f = p.edad / p.vida;
      var a = Math.min(1, p.edad / 0.35) * Math.pow(1 - f, 1.3) * (0.78 + 0.22 * Math.sin(p.edad * 9 + p.fase));
      var d = p.r * 4.6 * (1 - 0.3 * f) * escala;
      cx.globalAlpha = Math.min(1, a * 1.5);   // pequeñas pero más luminosas
      cx.drawImage(sprite(p.color, p.v), x * escala - d / 2, p.y * escala - d / 2, d, d);
      vivas.push(p);
    }
    parts = vivas;
    cx.globalAlpha = 1;
    if (algo || parts.length) requestAnimationFrame(paso);
    else { activo = false; cx.clearRect(0, 0, cv.width, cv.height); }
  }

  function despertar() {
    if (activo || !cv) return;
    activo = true; ultimo = performance.now();
    requestAnimationFrame(paso);
  }

  window.Particulas = {
    iniciar: function (canvas, lugares) {
      cv = canvas; cx = cv.getContext('2d'); sitios = lugares; medir();
      if (window.ResizeObserver) new ResizeObserver(medir).observe(cv);
      else window.addEventListener('resize', medir);
    },
    // lista: [{id, el, base (0 a 1), color}]; se llama cada vez que cambia el progreso
    configurar: function (lista, animaciones) {
      animar = !!animaciones;
      lista.forEach(function (o) {
        var e = em[o.id] || (em[o.id] = { sobre: false, nivel: 0, acum: 0, eff: -1 });
        e.el = o.el; e.base = o.base; e.color = o.color;
        var eff = Math.max(e.base, e.glowH || 0);
        e.eff = eff; if (e.el) e.el.style.setProperty('--i', eff.toFixed(3));
      });
      medir(); despertar();
    },
    sobre: function (id, si) { if (em[id]) { em[id].sobre = si; if (si) despertar(); } },
    rafaga: function (id, n) { var e = em[id]; if (!e || !animar) return; for (var i = 0; i < n; i++) aparecer(id, e, true); despertar(); },
    nivel: function (id) { return em[id] ? em[id].eff : 0; },
    cuantas: function () { return parts.length; },
    despertar: despertar
  };
})();
