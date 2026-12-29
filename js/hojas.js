/* Las hojas perdidas de los fundadores: 5 hojas escondidas en lugares al azar del mapa (cambian en cada partida). Se encuentran con un clic.
   Cada una cuenta un pedazo de la historia. Con las 5 se arma un rompecabezas: la imagen muestra la ciudad encendida SIN cristal.
   Con 5★ en Artes y Lenguaje las hojas brillan y se ven más fácil. h.hojas = { s: [lugares], t: [encontradas] } · h.pagina = armada */
(function () {
  'use strict';
  var AN = 1344, AL = 756, N = 5;
  var TEXTOS = [
    'Hace muchísimo tiempo, los fundadores levantaron una ciudad tan avanzada como la tuya.',
    'En el corazón de la tierra encontraron tres cristales enormes. Sacaron el primero: era verde.',
    'Con el cristal verde todo crecía muy rápido. Tan rápido, que nadie volvió a mirar el cielo.',
    'Le pidieron más y más. Una noche el cristal se rompió, y con los años solo quedó desierto.',
    'Un grupo pequeño regó la primera planta. No usaron ningún cristal. Así volvió a empezar todo.'
  ];
  var els = [], btn = null;
  function $(s) { return document.querySelector(s); }
  function pct(v, k) { return (v / k * 100) + '%'; }
  function H() { return Almacen.estado.historia; }
  function cfg() { return Almacen.estado.config; }
  function crear(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.innerHTML = x; return e; }
  function datos() {
    var h = H(); if (h.hojas && h.hojas.s && h.hojas.s.length === N) return h.hojas;
    var L = Zonas.get('hojas'), idx = L.map(function (_, i) { return i; }), s = []; while (s.length < N && idx.length) { var k = idx.splice(Math.floor(Math.random() * idx.length), 1)[0]; if (idx.length + s.length >= N - 1 && s.some(function (q) { return Math.hypot(L[q][0] - L[k][0], L[q][1] - L[k][1]) < 110; }) && idx.length > N) continue; s.push(k); }
    h.hojas = { s: s, t: [] }; Almacen.guardar(); return h.hojas;
  }
  function cuantas() { var h = H(); return h.hojas ? h.hojas.t.length : 0; }
  // las hojas se asoman tras las tres primeras actividades: antes hay demasiado por mirar
  function aTiempo() { return Almacen.hechas() >= 3 || cuantas() > 0 || !!window.__sinMina; }
  function dibujar() {
    els.forEach(function (e) { e.remove(); }); els = []; if (!Ciudad.creada() || H().pagina || !aTiempo()) { pintar(); return; } var d = datos(), L = Zonas.get('hojas'), cap = $('#torreCapa');
    d.s.forEach(function (k, i) { if (d.t.indexOf(i) >= 0 || !L[k]) return; var b = crear('button', 'hoja-perdida', '<svg viewBox="0 0 40 46" aria-hidden="true"><path d="M19 20h3v25h-3z" fill="#6b4a26"/><path d="M4 3l31-1 2 24-32 3z" fill="#8a6234"/><path d="M8 6l23-1 1 17-6 3-17 1z" fill="#f7e8bd"/><path d="M12 11l15-1M12 15l14-1M12 19l9-1" stroke="#a5813f" stroke-width="1.6"/></svg>'); b.type = 'button'; b.setAttribute('aria-label', 'Una hoja vieja clavada en un cartel'); b.style.left = pct(L[k][0], AN); b.style.top = pct(L[k][1], AL); b.addEventListener('click', function (e) { e.stopPropagation(); hallar(i, b); }); cap.appendChild(b); els.push(b); });
    pintar();
  }
  function hallar(i, b) {
    var d = datos(); if (d.t.indexOf(i) >= 0) return; d.t.push(i); Almacen.guardar(); var r = b.getBoundingClientRect(); b.remove(); Sonidos.efecto('estrella', cfg()); pintar();
    var e = crear('div', 'pag-vuela', '📜'), q = btn.getBoundingClientRect(); document.body.appendChild(e); if (e.animate) e.animate([{ transform: 'translate(' + r.left + 'px,' + r.top + 'px) scale(1.6)' }, { transform: 'translate(' + q.left + 'px,' + q.top + 'px) scale(.6) rotate(-220deg)' }], { duration: 1000, easing: 'ease-in-out' }).onfinish = function () { e.remove(); }; else e.remove();
    var n = d.t.length; fx().aviso({ icono: '📜', titulo: 'Hoja perdida ' + n + ' de ' + N, texto: TEXTOS[n - 1] + (n === N ? ' ¡Ya tienes todas! Arma el rompecabezas.' : '') });
  }
  function fx() { return Retos.fx; }
  function pintar() {
    if (!btn) { var ref = $('#saludBarra'); if (!ref) return; btn = crear('button', 'progreso-texto secretos finales-btn'); btn.id = 'textoHojas'; btn.type = 'button'; btn.addEventListener('click', abrir); ref.parentNode.insertBefore(btn, ref); }
    var n = cuantas(); btn.hidden = !n && !H().pagina; btn.textContent = H().pagina ? '📜 Las hojas de los fundadores' : (n === N ? '🧩 ¡Arma el rompecabezas!' : '📜 Hojas perdidas: ' + n + ' de ' + N); btn.classList.toggle('lista', n === N && !H().pagina);
    var c = $('#ciudad'); if (c) c.classList.toggle('hojas-brillan', !!(H().combos && H().combos.pagina) || !!(window.Luces && Luces.hay('runas')));
  }
  function abrir() {
    var n = cuantas(), ov = crear('div', 'bomba-ov'), c = crear('div', 'bomba-caja pagina'); ov.appendChild(c); document.body.appendChild(ov);
    c.innerHTML = '<h2>📜 Las hojas de los fundadores</h2>' + (H().pagina ? '<img class="lore-img" alt="La ciudad encendida, sin ningún cristal en la torre" src="assets/ciudad/lore-final.webp">' : '') + '<ol class="hojas-lista">' + TEXTOS.map(function (t, i) { return '<li' + (i < n ? ' class="v"' : '') + '>' + (i < n ? t : 'Falta encontrar esta hoja. Está escondida en algún lugar del mapa.') + '</li>'; }).join('') + '</ol><div class="bomba-pie">' + (n === N && !H().pagina ? '<button type="button" class="bomba-prim" data-x="armar">🧩 Armar</button>' : '') + '<button type="button" class="bomba-sec" data-x="cerrar">Volver al mapa</button></div>';
    c.querySelector('[data-x=cerrar]').addEventListener('click', function () { ov.remove(); }); var a = c.querySelector('[data-x=armar]'); if (a) a.addEventListener('click', function () { ov.remove(); rompecabezas(); });
  }
  /* ---------- el rompecabezas: cada hoja se rompió en 2; se arrastran a su lugar y se giran con un clic ---------- */
  var ANR = 900, ALR = 506;
  function rompecabezas() {
    var ov = crear('div', 'bomba-ov'), c = crear('div', 'bomba-caja pagina rompe'); ov.appendChild(c); document.body.appendChild(ov);
    c.innerHTML = '<h2>🧩 Une los pedazos</h2><p>Arrastra cada pedazo a su lugar. Un clic lo gira.</p><div class="rompe-mesa"><div class="rompe-marco"></div></div><div class="bomba-pie"><button type="button" class="bomba-sec">Después</button></div>'; c.querySelector('.bomba-sec').addEventListener('click', function () { ov.remove(); });
    var mesa = c.querySelector('.rompe-mesa'), marco = c.querySelector('.rompe-marco'), im = new Image(); im.onload = armar; im.src = 'assets/ciudad/lore-final.webp';
    // 2 filas × 5 columnas con cortes irregulares, como papel rasgado
    var X = [0, 1, 2, 3, 4, 5].map(function (k) { return k * ANR / 5; }), Q = []; for (var f = 0; f <= 2; f++) { Q.push(X.map(function (x, k) { return [k === 0 || k === 5 ? x : x + (Math.random() - 0.5) * 70, f === 0 ? 0 : (f === 2 ? ALR : ALR / 2 + (Math.random() - 0.5) * 90)]; })); }
    function borde(a, b) { var n = 7, P = []; for (var i = 1; i < n; i++) { var k = i / n, fijo = (a[0] === b[0] && (a[0] === 0 || a[0] === ANR)) || (a[1] === b[1] && (a[1] === 0 || a[1] === ALR)); P.push([a[0] + (b[0] - a[0]) * k + (fijo ? 0 : (Math.random() - 0.5) * 12), a[1] + (b[1] - a[1]) * k + (fijo ? 0 : (Math.random() - 0.5) * 12)]); } return P; }
    function armar() {
      var hor = [], ver = [], piezas = [], hechas = 0; for (var f = 0; f <= 2; f++) { hor.push([]); for (var k = 0; k < 5; k++) hor[f].push(borde(Q[f][k], Q[f][k + 1])); } for (f = 0; f < 2; f++) { ver.push([]); for (k = 0; k <= 5; k++) ver[f].push(borde(Q[f][k], Q[f + 1][k])); }
      for (f = 0; f < 2; f++) for (k = 0; k < 5; k++) {
        var P = [Q[f][k]].concat(hor[f][k], [Q[f][k + 1]], ver[f][k + 1], [Q[f + 1][k + 1]], hor[f + 1][k].slice().reverse(), [Q[f + 1][k]], ver[f][k].slice().reverse()), xs = P.map(function (p) { return p[0]; }), ys = P.map(function (p) { return p[1]; }), x0 = Math.min.apply(null, xs) - 3, y0 = Math.min.apply(null, ys) - 3, w = Math.max.apply(null, xs) - x0 + 3, h = Math.max.apply(null, ys) - y0 + 3;
        var cv = crear('canvas', 'rompe-pieza'); cv.width = w; cv.height = h; var g = cv.getContext('2d'); g.beginPath(); P.forEach(function (p, i) { if (i) g.lineTo(p[0] - x0, p[1] - y0); else g.moveTo(p[0] - x0, p[1] - y0); }); g.closePath(); g.save(); g.clip(); g.drawImage(im, -x0, -y0, ANR, ALR); g.restore(); g.strokeStyle = 'rgba(255,244,214,.95)'; g.lineWidth = 3; g.stroke();
        cv.style.width = (w / ANR * 100) + '%'; mesa.appendChild(cv); var o = { cv: cv, x: x0 + w / 2, y: y0 + h / 2, px: 100 + Math.random() * (ANR - 200), py: 130 + Math.random() * (ALR - 60), r: [0, 90, 180, 270][Math.floor(Math.random() * 4)], ok: false }; piezas.push(o); poner(o); mover(o);
      }
      if (window.__piezas !== undefined) window.__piezas = piezas;
      function poner(o) { o.cv.style.left = (o.px / ANR * 100) + '%'; o.cv.style.top = (o.py / (ALR + 200) * 100) + '%'; o.cv.style.rotate = o.r + 'deg'; }
      function soltar(o) { if (o.ok) return; if (o.r % 360 === 0 && Math.hypot(o.px - o.x, o.py - o.y) < 34) { o.ok = true; o.px = o.x; o.py = o.y; poner(o); o.cv.classList.add('ok'); mesa.insertBefore(o.cv, mesa.firstChild.nextSibling); Sonidos.efecto('moneda', cfg()); if (++hechas === piezas.length) setTimeout(listo, 700); } }
      function mover(o) {
        var ini = null; o.cv.addEventListener('pointerdown', function (e) { if (o.ok) return; e.preventDefault(); var r = mesa.getBoundingClientRect(); ini = { x: e.clientX, y: e.clientY, px: o.px, py: o.py, k: ANR / r.width, m: false }; mesa.appendChild(o.cv); try { o.cv.setPointerCapture(e.pointerId); } catch (z) { /* prueba */ } });
        o.cv.addEventListener('pointermove', function (e) { if (!ini) return; var dx = (e.clientX - ini.x) * ini.k, dy = (e.clientY - ini.y) * ini.k; if (Math.hypot(dx, dy) > 6) ini.m = true; if (ini.m) { o.px = Math.max(0, Math.min(ANR, ini.px + dx)); o.py = Math.max(0, Math.min(ALR + 190, ini.py + dy)); poner(o); } });
        o.cv.addEventListener('pointerup', function () { if (!ini) return; if (!ini.m) { o.r += 90; poner(o); Sonidos.efecto('chispa', cfg()); } ini = null; soltar(o); });
      }
      ov.__soltar = function () { piezas.forEach(function (o) { o.r = 0; o.px = o.x; o.py = o.y; soltar(o); }); };
    }
    function listo() {
      var h = H(); h.pagina = true; h.observatorio = Math.max(1, h.observatorio || 0); Almacen.guardar(); Sonidos.efecto('final', cfg()); dibujar();
      c.innerHTML = '<h2>La última hoja</h2><img class="lore-img grande" alt="La ciudad encendida, sin ningún cristal en la torre" src="assets/ciudad/lore-final.webp"><p>Mira bien la torre: <b>no hay ningún cristal</b>, y la ciudad entera está encendida.</p><div class="bomba-pie"><button type="button" class="bomba-prim">Entonces… ¿no hacía falta?</button></div>';
      c.querySelector('button').addEventListener('click', function () { ov.remove(); if (window.Observatorio) { Observatorio.actualizar(); var s = Observatorio.sitio(); fx().onda(s.x, s.y, 260, 1.4, '#ffe680', 5); fx().estallido(s.x, s.y - 20, '#ffe680', 60); } fx().melo('En el prado aparecieron unos cimientos muy antiguos…'); });
    }
    return ov;
  }
  window.Hojas = { cuantas: cuantas, dibujar: dibujar, pintar: pintar, abrir: abrir, rompecabezas: rompecabezas, brillar: function () { pintar(); }, TEXTOS: TEXTOS, datos: datos,
    paso: function () { if (Ciudad.creada() && aTiempo() && !H().pagina && els.filter(function (e) { return e.isConnected; }).length !== N - cuantas()) dibujar(); },
    cierre: function () { return H().pagina ? 'Las hojas de los fundadores tenían razón.' : 'Los fundadores dejaron hojas escondidas que ya lo contaban (encontraste ' + cuantas() + ' de ' + N + ').'; },
    iniciar: function () { pintar(); } };
})();
