/* Las hojas perdidas de los fundadores: 5 hojas escondidas en lugares al azar del mapa (cambian en cada partida). Se encuentran con un clic.
   Cada una cuenta un pedazo de la historia. Con las 5 se arma un rompecabezas: la imagen muestra la ciudad encendida SIN cristal.
   Con 5★ en Artes y Lenguaje las hojas brillan y se ven más fácil. h.hojas = { s: [lugares], t: [encontradas] } · h.pagina = armada */
(function () {
  'use strict';
  var AN = 1344, AL = 756, N = 5;
  // hablan los fundadores, en primera persona (textos en Planeacion/textos-v51.md)
  var TEXTOS = [
    'Levantamos una ciudad inmensa. La torre era tan alta que desde arriba ya no se veía a la gente.',
    'En el corazón de la tierra había tres cristales. Sacamos uno, el verde. Nadie preguntó cuánto era suficiente.',
    'Todo crecía solo. Dejamos de sembrar, de guardar semillas y de mirar el cielo.',
    'Queríamos un poco más. Siete bajaron a la mina y volvieron seis. Después, el cristal se rompió y todo fue ceniza.',
    'Regamos el primer brote sin ningún cristal. Tardó mucho. Fue lo primero que hicimos de verdad nosotros.'
  ];
  var els = [], btn = null;
  function $(s) { return document.querySelector(s); }
  function pct(v, k) { return (v / k * 100) + '%'; }
  function H() { return Almacen.estado.historia; }
  function cfg() { return Almacen.estado.config; }
  function crear(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.innerHTML = x; return e; }
  // lugares que siempre quedan debajo de los botones de abajo o de Melo: allí la hoja no se podría tocar nunca
  function tapado(p) { if (p[1] > 680 && (p[0] > 1180 || p[0] < 420) || p[0] < 110 && p[1] < 380) return true; var E = window.Carros ? Carros.EDIF() : {}; return Object.keys(E).some(function (k) { return Math.abs(p[0] - E[k].cx) < E[k].w * 0.46 && Math.abs(p[1] - E[k].cy) < E[k].w * 0.5; }); }
  function datos() {
    var h = H(), L = Zonas.get('hojas'), libres = L.map(function (_, i) { return i; }).filter(function (i) { return !tapado(L[i]); });
    if (h.hojas && h.hojas.s && h.hojas.s.length === N) { h.hojas.s.forEach(function (k, i) { if (h.hojas.t.indexOf(i) >= 0 || (L[k] && !tapado(L[k]))) return; h.hojas.s[i] = libres.filter(function (q) { return h.hojas.s.indexOf(q) < 0; })[0]; Almacen.guardar(); }); return h.hojas; }
    var idx = libres.slice(), s = []; while (s.length < N && idx.length) { var k = idx.splice(Math.floor(Math.random() * idx.length), 1)[0]; if (idx.length + s.length >= N - 1 && s.some(function (q) { return Math.hypot(L[q][0] - L[k][0], L[q][1] - L[k][1]) < 110; }) && idx.length > N) continue; s.push(k); }
    h.hojas = { s: s, t: [] }; Almacen.guardar(); return h.hojas;
  }
  function cuantas() { var h = H(); return h.hojas ? h.hojas.t.length : 0; }
  // las hojas se asoman tras las tres primeras actividades: antes hay demasiado por mirar
  function aTiempo() { return Almacen.hechas() >= 3 && (!window.Salud || Salud.estrellas() >= 8) || cuantas() > 0 || !!window.__sinMina; }
  function dibujar() {
    els.forEach(function (e) { e.remove(); }); els = []; if (!Ciudad.creada() || H().pagina || !aTiempo()) { pintar(); return; } var d = datos(), L = Zonas.get('hojas'), cap = $('#torreCapa');
    d.s.forEach(function (k, i) { if (d.t.indexOf(i) >= 0 || !L[k]) return; var b = crear('button', 'hoja-perdida', '<svg viewBox="0 0 40 46" aria-hidden="true"><path d="M19 20h3v25h-3z" fill="#6b4a26"/><path d="M4 3l31-1 2 24-32 3z" fill="#8a6234"/><path d="M8 6l23-1 1 17-6 3-17 1z" fill="#f7e8bd"/><path d="M12 11l15-1M12 15l14-1M12 19l9-1" stroke="#a5813f" stroke-width="1.6"/></svg>'); b.type = 'button'; b.setAttribute('aria-label', 'Una hoja vieja clavada en un cartel'); b.style.left = pct(L[k][0], AN); b.style.top = pct(L[k][1], AL); b.addEventListener('click', function (e) { e.stopPropagation(); hallar(i, b); }); cap.appendChild(b); els.push(b); });
    pintar();
  }
  function hallar(i, b) {
    var d = datos(); if (d.t.indexOf(i) >= 0) return; d.t.push(i); Almacen.guardar(); var r = b.getBoundingClientRect(); b.remove(); Sonidos.efecto('estrella', cfg()); pintar();
    var e = crear('div', 'pag-vuela', '📜'), q = btn.getBoundingClientRect(); document.body.appendChild(e); if (e.animate) e.animate([{ transform: 'translate(' + r.left + 'px,' + r.top + 'px) scale(1.6)' }, { transform: 'translate(' + q.left + 'px,' + q.top + 'px) scale(.6) rotate(-220deg)' }], { duration: 1000, easing: 'ease-in-out' }).onfinish = function () { e.remove(); }; else e.remove();
    var n = d.t.length; fx().aviso({ icono: '📜', titulo: 'Hoja perdida ' + n + ' de ' + N, texto: TEXTOS[n - 1] + (n === N ? ' ¡Ya las tienes todas! Arma el rompecabezas: el botón está en el panel de arriba.' : (n === 1 ? ' Al reverso hay un trozo de dibujo. Con las ' + N + ' se podrá armar.' : '')) });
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
  /* ---------- el rompecabezas: cada hoja se rompió en 2; se arrastran a su lugar y se giran con un clic ----------
     Lo armado se conserva si se cierra y se vuelve a abrir en la misma visita (RP). */
  var ANR = 900, ALR = 506, ALM = 706, RP = null;
  function cortar() {
    // 2 filas × 5 columnas con cortes irregulares, como papel rasgado
    var X = [0, 1, 2, 3, 4, 5].map(function (k) { return k * ANR / 5; }), Q = [], hor = [], ver = [], f, k, L = []; for (f = 0; f <= 2; f++) { Q.push(X.map(function (x, k) { return [k === 0 || k === 5 ? x : x + (Math.random() - 0.5) * 70, f === 0 ? 0 : (f === 2 ? ALR : ALR / 2 + (Math.random() - 0.5) * 90)]; })); }
    function borde(a, b) { var n = 7, P = []; for (var i = 1; i < n; i++) { var k = i / n, fijo = (a[0] === b[0] && (a[0] === 0 || a[0] === ANR)) || (a[1] === b[1] && (a[1] === 0 || a[1] === ALR)); P.push([a[0] + (b[0] - a[0]) * k + (fijo ? 0 : (Math.random() - 0.5) * 12), a[1] + (b[1] - a[1]) * k + (fijo ? 0 : (Math.random() - 0.5) * 12)]); } return P; }
    for (f = 0; f <= 2; f++) { hor.push([]); for (k = 0; k < 5; k++) hor[f].push(borde(Q[f][k], Q[f][k + 1])); } for (f = 0; f < 2; f++) { ver.push([]); for (k = 0; k <= 5; k++) ver[f].push(borde(Q[f][k], Q[f + 1][k])); }
    // empiezan repartidos por toda la mesa: ninguno queda escondido debajo de otro ni fuera
    var sitio = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].sort(function () { return Math.random() - 0.5; });
    for (f = 0; f < 2; f++) for (k = 0; k < 5; k++) {
      var P = [Q[f][k]].concat(hor[f][k], [Q[f][k + 1]], ver[f][k + 1], [Q[f + 1][k + 1]], hor[f + 1][k].slice().reverse(), [Q[f + 1][k]], ver[f][k].slice().reverse()), xs = P.map(function (p) { return p[0]; }), ys = P.map(function (p) { return p[1]; }), x0 = Math.min.apply(null, xs) - 3, y0 = Math.min.apply(null, ys) - 3, w = Math.max.apply(null, xs) - x0 + 3, h = Math.max.apply(null, ys) - y0 + 3, z = sitio[L.length];
      var o = { P: P, x0: x0, y0: y0, w: w, h: h, x: x0 + w / 2, y: y0 + h / 2, px: 90 + (z % 5) * 180 + (Math.random() - 0.5) * 30, py: (z < 5 ? 150 : 540) + (Math.random() - 0.5) * 40, r: [0, 90, 180, 270][Math.floor(Math.random() * 4)], ok: false }; if (Math.hypot(o.px - o.x, o.py - o.y) < 60 && o.r === 0) o.r = 180; dentro(o); L.push(o);
    }
    return L;
  }
  // el pedazo entero queda siempre dentro de la mesa
  function dentro(o) { var g = o.r % 180 !== 0, a = Math.min(ANR, g ? o.h : o.w) / 2, b = Math.min(ALM, g ? o.w : o.h) / 2; o.px = Math.max(a, Math.min(ANR - a, o.px)); o.py = Math.max(b, Math.min(ALM - b, o.py)); }
  function rompecabezas() {
    var ov = crear('div', 'bomba-ov'), c = crear('div', 'bomba-caja pagina rompe'); ov.appendChild(c); document.body.appendChild(ov);
    c.innerHTML = '<h2>🧩 Une los pedazos</h2><p class="rompe-dice" role="status"></p><div class="rompe-mesa"><div class="rompe-marco"><img class="rompe-fondo" alt="" src="assets/ciudad/lore-final.webp"></div></div><div class="bomba-pie"><button type="button" class="bomba-sec">Después</button></div>'; c.querySelector('.bomba-sec').addEventListener('click', function () { ov.remove(); });
    addEventListener('keydown', function esc(e) { if (!ov.isConnected) removeEventListener('keydown', esc); else if (e.key === 'Escape') ov.remove(); });
    var mesa = c.querySelector('.rompe-mesa'), dice = c.querySelector('.rompe-dice'), hechas = 0, im = new Image(); im.onload = armar; im.src = 'assets/ciudad/lore-final.webp';
    function di(t) { dice.textContent = t || (hechas ? 'Van ' + hechas + ' de 10 pedazos. ' : '') + 'Arrastra cada pedazo a su lugar sobre el dibujo borroso. Un clic lo gira.'; } di();
    function armar() {
      var piezas = RP = RP || cortar(); hechas = 0;
      piezas.forEach(function (o) {
        var e = o.cv = crear('div', 'rompe-pieza'), cv = crear('canvas'); cv.width = o.w; cv.height = o.h; var g = cv.getContext('2d'); g.beginPath(); o.P.forEach(function (p, i) { if (i) g.lineTo(p[0] - o.x0, p[1] - o.y0); else g.moveTo(p[0] - o.x0, p[1] - o.y0); }); g.closePath(); g.save(); g.clip(); g.drawImage(im, -o.x0, -o.y0, ANR, ALR); g.restore(); g.strokeStyle = 'rgba(255,244,214,.95)'; g.lineWidth = 5; g.stroke();
        // el clic solo cuenta sobre el papel, no en las esquinas vacías
        cv.style.clipPath = 'polygon(' + o.P.map(function (p) { return ((p[0] - o.x0) / o.w * 100).toFixed(2) + '% ' + ((p[1] - o.y0) / o.h * 100).toFixed(2) + '%'; }).join(',') + ')';
        e.appendChild(cv); e.style.width = (o.w / ANR * 100) + '%'; e.tabIndex = 0; e.setAttribute('role', 'button'); mesa.appendChild(e); poner(o); if (o.ok) { hechas++; fija(o); } else mover(o);
      }); di();
      if (window.__piezas !== undefined) window.__piezas = piezas;
      function fija(o) { o.cv.classList.add('ok'); o.cv.removeAttribute('tabindex'); mesa.insertBefore(o.cv, mesa.firstChild.nextSibling); }
      function poner(o) { o.cv.style.left = (o.px / ANR * 100) + '%'; o.cv.style.top = (o.py / ALM * 100) + '%'; o.cv.style.rotate = o.r + 'deg'; o.cv.setAttribute('aria-label', 'Pedazo del dibujo, girado ' + (o.r % 360) + ' grados. Flechas: mover. Enter: girar'); }
      function soltar(o, callado) {
        if (o.ok) return; var cerca = Math.hypot(o.px - o.x, o.py - o.y) < 46;
        if (!cerca || o.r % 360) { if (!callado) di(cerca ? 'Ese es su lugar, pero está girado: haz clic sobre él.' : ''); return; }
        o.ok = true; o.px = o.x; o.py = o.y; poner(o); fija(o); Sonidos.efecto('moneda', cfg()); hechas++; di(); if (hechas === piezas.length) setTimeout(function () { if (ov.isConnected) listo(); }, 700);
      }
      function gira(o) { o.r += 90; dentro(o); poner(o); Sonidos.efecto('chispa', cfg()); soltar(o); }
      function mover(o) {
        var ini = null, e = o.cv; e.addEventListener('pointerdown', function (v) { if (o.ok || ini) return; v.preventDefault(); e.focus({ preventScroll: true }); var r = mesa.getBoundingClientRect(); ini = { id: v.pointerId, x: v.clientX, y: v.clientY, px: o.px, py: o.py, k: ANR / r.width, m: false }; if (mesa.lastChild !== e) { mesa.appendChild(e); e.focus({ preventScroll: true }); } try { e.setPointerCapture(v.pointerId); } catch (z) { /* prueba */ } });
        e.addEventListener('pointermove', function (v) { if (!ini || v.pointerId !== ini.id) return; var dx = v.clientX - ini.x, dy = v.clientY - ini.y; if (Math.hypot(dx, dy) > 6) ini.m = true; if (ini.m) { o.px = ini.px + dx * ini.k; o.py = ini.py + dy * ini.k; dentro(o); poner(o); } });
        e.addEventListener('pointerup', function () { if (!ini) return; var m = ini.m; ini = null; if (m) soltar(o); else gira(o); });
        e.addEventListener('pointercancel', function () { ini = null; });
        e.addEventListener('keydown', function (v) { var D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[v.key], p = v.shiftKey ? 60 : 20; if (o.ok) return; if (D) { v.preventDefault(); o.px += D[0] * p; o.py += D[1] * p; dentro(o); poner(o); soltar(o, true); } else if (v.key === 'Enter' || v.key === ' ') { v.preventDefault(); if (!v.repeat) gira(o); } });
      }
      ov.__soltar = function () { piezas.forEach(function (o) { o.r = 0; o.px = o.x; o.py = o.y; soltar(o); }); };
    }
    function listo() {
      RP = null; var h = H(); h.pagina = true; h.observatorio = Math.max(1, h.observatorio || 0); Almacen.guardar(); Sonidos.efecto('final', cfg()); dibujar();
      c.innerHTML = '<h2>La última hoja</h2><img class="lore-img grande" alt="La ciudad encendida, sin ningún cristal en la torre" src="assets/ciudad/lore-final.webp"><p>Mira bien la torre: <b>no hay ningún cristal</b>, y la ciudad entera está encendida.</p><div class="bomba-pie"><button type="button" class="bomba-prim">Entonces… ¿no hacía falta?</button></div>';
      c.querySelector('button').addEventListener('click', function () { ov.remove(); if (window.Observatorio) { Observatorio.actualizar(); var s = Observatorio.sitio(); fx().onda(s.x, s.y, 260, 1.4, '#ffe680', 5); fx().estallido(s.x, s.y - 20, '#ffe680', 60); } fx().melo('En el prado aparecieron unos cimientos muy antiguos…'); });
    }
    return ov;
  }
  window.Hojas = { __nuevo: function () { RP = null; }, cuantas: cuantas, dibujar: dibujar, pintar: pintar, abrir: abrir, rompecabezas: rompecabezas, brillar: function () { pintar(); }, TEXTOS: TEXTOS, datos: datos,
    paso: function () { if (Ciudad.creada() && aTiempo() && !H().pagina && els.filter(function (e) { return e.isConnected; }).length !== N - cuantas()) dibujar(); },
    cierre: function () { return H().pagina || cuantas() >= N ? 'Los fundadores lo dejaron escrito, y encontraste cada hoja.' : 'Los fundadores lo dejaron escrito en unas hojas (encontraste ' + cuantas() + ' de ' + N + ').'; },
    iniciar: function () { pintar(); } };
})();
