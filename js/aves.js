/* Aves del amanecer: bandadas que cruzan el cielo con vuelo natural.
   Aletean por tramos y planean entre aleteos (cada ave a su ritmo), suben y bajan suavemente, se ladean en las curvas
   y van en formación irregular. Se dibujan con 12 cuadros de aleteo (assets/ciudad/ave.webp). Medidas de la imagen de fondo. */
(function () {
  'use strict';
  var AN = 1344, FR = 12, PLANEO = 6;
  var ciudad = null, capa = null, activo = false, ultimo = 0, bandadas = [], proxima = 3;
  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  // las aves las crea el Instituto de Biología (3★: de vez en cuando; 5★: seguido); tras el final bueno siempre hay
  function dia() { return !!(ciudad && (H().finales.bueno || H().observatorio >= 4 || (window.Seres && Seres.nivel('arbol') >= 1))); }
  function ritmo() { var n = window.Seres ? Seres.nivel('arbol') : 0; return (H().finales.bueno || H().observatorio >= 4 || n >= 2) ? [12, 22, 2] : [28, 45, 1]; }
  function nueva() {
    var n = 3 + Math.floor(Math.random() * 5), dir = Math.random() < 0.5 ? 1 : -1, esc = 0.75 + Math.random() * 0.5;
    var b = { dir: dir, t: 0, v: 55 + Math.random() * 45, y0: 46 + Math.random() * 72, ph: Math.random() * 6, aves: [], esc: esc };
    for (var i = 0; i < n; i++) {
      var el = document.createElement('div'); el.className = 'ave-vuelo'; el.style.width = (46 * esc * (0.88 + Math.random() * 0.24) / AN * 100) + '%';
      if (dir < 0) el.style.setProperty('--sx', '-1');
      capa.appendChild(el); el.addEventListener('pointerdown', tocar);
      var lado = i % 2 ? 1 : -1, fila = Math.ceil(i / 2);
      b.aves.push({ el: el, dx: -dir * fila * (30 + Math.random() * 14) * esc, dy: lado * fila * (9 + Math.random() * 7) * esc, fase: Math.random(), modo: i === 0 || Math.random() < 0.6 ? 'aletea' : 'planea',
        tModo: Math.random() * 1.5, fps: 8.5 + Math.random() * 3.5, ph: Math.random() * 6, rot: 0, yAnt: null });
    }
    b.x0 = dir > 0 ? -90 : AN + 90; bandadas.push(b);
  }
  // tocar un ave: deja caer semillas y las plantas crecen
  function tocar(e) { var el = e.currentTarget; if (el.__ya || !window.Luces) return; el.__ya = 1; e.stopPropagation(); var r = el.getBoundingClientRect(), c = ciudad.getBoundingClientRect(); Luces.ave((r.left + r.width / 2 - c.left) / c.width * AN, (r.top + r.height / 2 - c.top) / c.height * 756); }
  function paso(t) {
    if (!activo) return;
    var pant = $('#pantalla-algoritmos');
    if (!pant || pant.hidden) { activo = false; return; }
    var dt = Math.min(0.05, Math.max(0.001, (t - ultimo) / 1000)); ultimo = t;
    if (dia() && Almacen.estado.config.animaciones) { proxima -= dt; var rt = ritmo(); if (proxima <= 0 && bandadas.length < rt[2]) { nueva(); proxima = rt[0] + Math.random() * (rt[1] - rt[0]); } }
    bandadas = bandadas.filter(function (b) {
      b.t += dt;
      var lx = b.x0 + b.dir * b.v * b.t, ly = b.y0 + 12 * Math.sin(b.t * 0.45 + b.ph) + 5 * Math.sin(b.t * 1.2 + b.ph * 2), vivas = 0;
      b.aves.forEach(function (a) {
        a.tModo -= dt;
        if (a.tModo <= 0) { if (a.modo === 'aletea') { a.modo = 'planea'; a.tModo = 0.8 + Math.random() * 1.8; } else { a.modo = 'aletea'; a.tModo = 1.2 + Math.random() * 1.8; a.fps = 8.5 + Math.random() * 3.5; } }
        var x = lx + a.dx + 6 * Math.sin(b.t * 0.9 + a.ph), y = ly + a.dy + 4 * Math.sin(b.t * 1.7 + a.ph) + (a.modo === 'planea' ? 3 * Math.sin(b.t * 2.4 + a.ph) : 0);
        if (a.modo === 'aletea') { a.fase = (a.fase + dt * a.fps / FR) % 1; var f = Math.floor(a.fase * FR); a.frame = f; a.el.style.backgroundPosition = (f / (FR - 1) * 100) + '% 0'; y -= 2.2 * Math.sin(a.fase * 6.2832); }
        else { a.frame = PLANEO; a.el.style.backgroundPosition = (PLANEO / (FR - 1) * 100) + '% 0'; }
        var vy = a.yAnt === null ? 0 : (y - a.yAnt) / dt; a.yAnt = y; a.rot += (Math.max(-14, Math.min(14, vy * 0.5)) - a.rot) * Math.min(1, dt * 3);
        a.el.style.left = (x / AN * 100) + '%'; a.el.style.top = (y / 756 * 100) + '%'; a.el.style.rotate = (a.rot * b.dir).toFixed(1) + 'deg';
        if (x > -120 && x < AN + 120) vivas++;
      });
      if (!vivas && b.t > 4) { b.aves.forEach(function (a) { a.el.remove(); }); return false; }
      return true;
    });
    if (bandadas.length || dia()) requestAnimationFrame(paso); else activo = false;
  }
  function despertar() { if (activo || !ciudad) return; activo = true; ultimo = performance.now(); requestAnimationFrame(paso); }
  window.Aves = {
    iniciar: function () { ciudad = $('#ciudad'); capa = $('#retosCapa'); },
    actualizar: function () { if (dia()) despertar(); },
    bandada: function () { if (!ciudad || (window.Mundo && Mundo.muerto())) return; nueva(); despertar(); },
    cuantas: function () { return bandadas.reduce(function (n, b) { return n + b.aves.length; }, 0); }
  };
})();
