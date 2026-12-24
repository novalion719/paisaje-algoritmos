/* Seres y detalles que crea cada edificio cuando se cuida (estrellas) y tiene energía.
   3★: aparecen los primeros; 5★: más y más seguidos. Un edificio apagado (energía 0) o destruido no crea nada.
   Biología → aves (js/aves.js) · Artes → notas · Cultura → farolillos · Ingeniería → drones · Lenguaje → cartas y aviones de papel · Ética → robots despiertos (taller). */
(function () {
  'use strict';
  var AN = 1344, AL = 756;
  var DEF = {
    piano:  { emo: ['♪', '♫', '♬'], color: '#7ff5ff', sube: 70, vida: 3200 },
    receta: { emo: ['🏮'], color: '#ffb347', sube: 90, vida: 5200 },
    libro:  { emo: ['✉️', '📜', '🛩️'], color: '#ffe680', sube: 60, vida: 3800 }
  };
  var capa = null, ciudad = null, vivos = {}, drones = {}, t = 0;
  function H() { return Almacen.estado.historia; }
  function est(id) { return Almacen.estado.actividades[id].estrellas; }
  function sitio(id) { return window.Carros && Carros.EDIF()[id]; }
  function puede(id) {
    var h = H(); if ((h.destruidos || []).indexOf(id) >= 0 || (h.apoc && h.apoc.fase)) return false;
    var e = window.Energia ? Energia.valor(id) : undefined; return e === undefined ? true : e > 0;   // un edificio apagado (energía 0) no crea nada
  }
  function nivel(id) { var s = est(id); return puede(id) ? (s >= 5 ? 2 : (s >= 3 ? 1 : 0)) : 0; }
  function flota(id) {
    var d = DEF[id], p = sitio(id); if (!p) return;
    var el = document.createElement('span'); el.className = 'ser-flota'; el.textContent = d.emo[Math.floor(Math.random() * d.emo.length)]; el.style.color = d.color;
    el.style.left = ((p.cx + (Math.random() - 0.5) * p.w * 0.7) / AN * 100) + '%'; el.style.top = ((p.cy - p.w * (0.2 + Math.random() * 0.25)) / AL * 100) + '%';
    capa.appendChild(el); vivos[id] = (vivos[id] || 0) + 1;
    var dx = (Math.random() - 0.5) * 40, fin = function () { el.remove(); vivos[id] = Math.max(0, (vivos[id] || 1) - 1); };
    if (el.animate) { var a = el.animate([{ transform: 'translate(0,0) scale(.6)', opacity: 0 }, { transform: 'translate(' + dx * 0.4 + 'px,' + (-d.sube * 0.3) + 'px) scale(1)', opacity: 1, offset: 0.25 }, { transform: 'translate(' + dx + 'px,' + (-d.sube) + 'px) scale(.9)', opacity: 0 }], { duration: d.vida, easing: 'ease-out' }); a.onfinish = fin; } else setTimeout(fin, d.vida);
  }
  // dron: orbita sobre el invernadero de Ingeniería
  function ajustarDrones() {
    var n = nivel('robot') === 0 ? 0 : (nivel('robot') === 2 ? 2 : 1), p = sitio('robot'); if (!p) return;
    while ((drones.n || 0) < n) {
      var el = document.createElement('span'); el.className = 'ser-dron'; el.textContent = '🚁'; capa.appendChild(el);
      var k = drones.n || 0, rx = p.w * (0.42 + k * 0.12), ry = p.w * 0.16, c0 = Math.random() * 6.28, t0 = performance.now();
      el.__dron = { p: p, rx: rx, ry: ry, c0: c0, t0: t0, v: 0.6 + k * 0.25 };
      (drones.lista = drones.lista || []).push(el); drones.n = (drones.n || 0) + 1;
    }
    while ((drones.n || 0) > n) { var e2 = drones.lista.pop(); e2.remove(); drones.n--; }
  }
  function frameDrones(now) {
    requestAnimationFrame(frameDrones);
    if (!drones.lista || !drones.lista.length) return;
    var pa = document.querySelector('#pantalla-algoritmos'); if (!pa || pa.hidden) return;
    drones.lista.forEach(function (el) { var d = el.__dron, a = d.c0 + (now - d.t0) / 1000 * d.v; el.style.left = ((d.p.cx + Math.cos(a) * d.rx) / AN * 100) + '%'; el.style.top = ((d.p.cy - d.p.w * 0.55 + Math.sin(a) * d.ry) / AL * 100) + '%'; el.style.scale = (0.85 + 0.15 * Math.sin(a)); });
  }
  function tick() {
    var pa = document.querySelector('#pantalla-algoritmos'); if (!pa || pa.hidden || !capa) return;
    var anim = Almacen.estado.config.animaciones !== false; if (!anim) { capa.hidden = true; return; } capa.hidden = false;
    var k = window.Rend ? Rend.k : 1;
    Object.keys(DEF).forEach(function (id) {
      var n = nivel(id); if (!n) return;
      var tope = n === 2 ? 4 : 2, prob = (n === 2 ? 0.55 : 0.25) * k;
      if ((vivos[id] || 0) < tope && Math.random() < prob) flota(id);
    });
    ajustarDrones();
    // funciones de los seres
    t++;
    var nb = nivel('arbol'); if (nb && window.Cosecha) Cosecha.acelerar(nb === 2 ? 0.5 : 0.25);
    var nl = nivel('libro'); if (nl && t % 40 === 0 && window.Energia) { var ids = Object.keys(DEF).concat(['robot', 'arbol', 'robots']).filter(function (i) { return Energia.valor(i) !== undefined; }).sort(function (a, b) { return Energia.valor(a) - Energia.valor(b); }); if (ids.length && Energia.valor(ids[0]) < 90) Energia.visita(ids[0], nl === 2 ? 10 : 6); }
  }
  var FUN = {
    piano: 'Notas: la armonía hace que la energía de todos los edificios baje más lento.',
    receta: 'Farolillos: la fiesta alarga la vida de la fruta repartida.',
    robot: 'Drones: vigilan el cielo y desvían meteoros solos.',
    arbol: 'Aves: polinizan y las plantas crecen más rápido.',
    robots: 'Robots despiertos: reparan los carros averiados.',
    libro: 'Cartas: llevan noticias y recargan al edificio más débil.'
  };
  window.Seres = {
    funcion: function (id) { var n = nivel(id); return n ? FUN[id] : 'Con 3★ y energía crea seres que ayudan. ' + FUN[id].replace(/^[^:]+: /, 'Ayudarán: '); },
    iniciar: function () {
      ciudad = document.querySelector('#ciudad'); if (!ciudad) return;
      capa = document.createElement('div'); capa.id = 'seresCapa'; capa.setAttribute('aria-hidden', 'true'); ciudad.insertBefore(capa, document.querySelector('#carrosCapa'));
      setInterval(tick, 1000); requestAnimationFrame(frameDrones);
      window.__seres = { nivel: nivel, tick: tick, vivos: function () { return vivos; }, drones: function () { return drones.n || 0; } };
    },
    nivel: nivel
  };
})();
