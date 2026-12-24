/* Editor del mapa ✏️: se marca con el ratón por dónde van las calles, los robots, la siembra, la mina, las cajas, los límites…
   Está dividido en MAPAS por tema. En cada mapa se ve y se edita todo junto (no hay que ir calle por calle).
   Se abre con ?editor en la dirección o desde el panel 🎬. Cada cambio se guarda solo en este navegador;
   «Descargar zonas.json» genera el archivo para dejar esas posiciones fijas en el juego para todos. */
(function () {
  'use strict';
  var AN = 1344, AL = 756, NS = 'http://www.w3.org/2000/svg';
  var IDS = ['libro', 'piano', 'robot', 'robots', 'receta', 'arbol'];
  function pre(p) { return IDS.map(function (i) { return p + i; }); }
  var MAPAS = [
    { id: 'calles', ico: '🚗', nombre: 'Calles', capas: ['redCarros', 'anillo'], fondo: pre('parada_').concat(['minaCarga']), txt: 'Todas las calles forman una sola red. Con ✏️ haz clic punto por punto por el centro de la vía; si haces clic sobre otra calle, otro punto o la rotonda, quedan conectadas.' },
    { id: 'robots', ico: '🤖', nombre: 'Robots', capas: ['redRobots', 'tallerObra', 'tallerBanco', 'tallerCasas', 'tallerCarros', 'obrerosCaja'], fondo: ['redCarros'], txt: 'Caminos de los robots que salen del Taller (azul), el lugar donde construyen, el puesto de cada robot y el patio de los carros averiados.' },
    { id: 'siembra', ico: '🌱', nombre: 'Siembra', capas: ['campos', 'sinPlantas'], txt: 'Dibuja figuras libres con todos los puntos que quieras. Verde = aquí crecen plantas. Rojo = aquí nunca.' },
    { id: 'mina', ico: '⛏️', nombre: 'Mina', capas: ['mina', 'minaCarga', 'minaBoca', 'minaBoton'], fondo: ['redCarros'], txt: 'Cada cosa se mueve por separado: el dibujo de la mina, el punto hasta donde debe llegar el carro, la boca de donde sale el cristal y el botón.' },
    { id: 'cajas', ico: '📦', nombre: 'Cajas y paradas', capas: pre('cajas_').concat(['cajas_torre'], pre('parada_')), fondo: ['redCarros'], txt: 'Dónde quedan las cajas de alimentos de cada edificio y hasta dónde llega el carro para entregar (parada).' },
    { id: 'arboles', ico: '🌳', nombre: 'Árboles', capas: ['arboles'], fondo: ['redCarros', 'campos'], txt: 'Lugares donde pueden crecer los árboles, en orden.' },
    { id: 'limites', ico: '⛔', nombre: 'Límites y sitios', capas: ['limites', 'pradoSeguro', 'sitioDesarme', 'plantaNuclear', 'observatorio'], fondo: ['redCarros'], txt: 'Hasta dónde puede llevar los carros quien juega, el prado seguro para la bomba y los sitios especiales.' },
    { id: 'secretos', ico: '📜', nombre: 'Secretos', capas: ['hojas', 'majestuosos', 'patrimonio', 'carroFundadores'], fondo: ['redCarros'], txt: 'Dónde se pueden esconder las hojas perdidas, dónde crecen los árboles majestuosos, el edificio del cristal y el carro de los fundadores.' },
    { id: 'drones', ico: '🛸', nombre: 'Drones', capas: ['drones'], txt: 'Vuelta que dan los drones.' }
  ];
  var HERR = [['mover', '✋', 'Mover', 'Arrastra un punto. Si lo sueltas sobre otro punto, una calle o la rotonda, se conectan.'], ['dibujar', '✏️', 'Dibujar', 'Clic = poner un punto. Clic sobre una línea = punto intermedio. Esc o doble clic = terminar.'], ['quitar', '✂️', 'Quitar', 'Clic en un punto para borrarlo, o en una línea para cortar ese tramo.'], ['salida', '🚪', 'Salida', 'Clic en un punto: los carros salen de la ciudad por ahí y se desvanecen. Otro clic lo quita.']];
  var panel = null, svg = null, mapa = MAPAS[0], W = {}, activa = 'redCarros', herr = 'mover', sel = null, arr = null, trazo = -1, borr = null, pila = [], rejilla = false, otras = false, z = 1, tx = 0, ty = 0, prueba = null;
  function $(s) { return document.querySelector(s); }
  function el(tag, attrs, padre, txt) { var e = document.createElementNS(NS, tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (txt !== undefined) e.textContent = txt; if (padre) padre.appendChild(e); return e; }
  function copia(v) { return JSON.parse(JSON.stringify(v)); }
  function C(id) { return Zonas.capa(id); }
  function T(id) { return C(id).tipo; }
  function aBase(ev) { var p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; var q = p.matrixTransform(svg.getScreenCTM().inverse()); return [Math.round(Math.max(-60, Math.min(AN + 60, q.x))), Math.round(Math.max(-60, Math.min(AL + 60, q.y)))]; }
  function d2(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function proy(p, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)), q = [Math.round(a[0] + t * dx), Math.round(a[1] + t * dy)]; return { q: q, d: d2(p, q) }; }

  /* ---------- guardar solo y deshacer ---------- */
  function recuerda() { pila.push({ m: mapa.id, w: copia(W) }); if (pila.length > 80) pila.shift(); }
  function guarda() { mapa.capas.forEach(function (id) { var v = JSON.stringify(W[id]); if (v !== JSON.stringify(Zonas.get(id))) Zonas.set(id, W[id]); }); pintarPanel(); }
  function deshacer() { var u = pila.pop(); if (!u) { aviso('No hay nada más que deshacer.'); return; } if (u.m !== mapa.id) elegirMapa(u.m); W = u.w; sel = null; trazo = -1; borr = null; guarda(); dibujar(); }
  function aviso(t) { var e = panel && panel.querySelector('[data-x=estado]'); if (e) e.textContent = t; }

  /* ---------- puntos de cada capa: lista de { p, k } ---------- */
  function puntosDe(id) {
    var v = W[id], t = T(id), o = [];
    if (t === 'red') v.n.forEach(function (q, i) { o.push({ p: q, k: [i] }); });
    else if (t === 'poligonos') v.forEach(function (P, j) { P.forEach(function (q, i) { o.push({ p: q, k: [j, i] }); }); });
    else if (t === 'punto') { o.push({ p: [v.x, v.y], k: ['c'] }); if (v.r) o.push({ p: [v.x + v.r, v.y], k: ['r'] }); if (v.w) o.push({ p: [v.x + v.w / 2, v.y], k: ['w'] }); }
    else if (t === 'elipse') { o.push({ p: [v.x, v.y], k: ['c'] }, { p: [v.x + v.rx, v.y], k: ['rx'] }, { p: [v.x, v.y + v.ry], k: ['ry'] }); }
    else v.forEach(function (q, i) { o.push({ p: q, k: [i] }); });
    return o;
  }
  function segmentosDe(id) {
    var v = W[id], t = T(id), o = [];
    if (t === 'red') v.e.forEach(function (e, i) { o.push({ a: v.n[e[0]], b: v.n[e[1]], k: [i] }); });
    else if (t === 'poligonos') v.forEach(function (P, j) { P.forEach(function (q, i) { o.push({ a: q, b: P[(i + 1) % P.length], k: [j, i] }); }); });
    else if (t === 'linea') v.forEach(function (q, i) { if (i < v.length - 1 || C(id).cerrado) o.push({ a: q, b: v[(i + 1) % v.length], k: [i] }); });
    return o;
  }
  function orden() { return [activa].concat(mapa.capas.filter(function (c) { return c !== activa; })); }
  function hallaPunto(p, solo, menos) {
    var lim = 11 / Math.sqrt(z), m = null; (solo ? [solo] : orden()).forEach(function (id) { puntosDe(id).forEach(function (q) { if (menos !== undefined && q.k[0] === menos) return; var d = d2(p, q.p) + (id === activa ? 0 : 1.5); if (d < lim && (!m || d < m.d)) m = { c: id, k: q.k, d: d, p: q.p }; }); }); return m;
  }
  function hallaTramo(p, solo, menos) {
    var lim = 9 / Math.sqrt(z), m = null; (solo ? [solo] : orden()).forEach(function (id) { segmentosDe(id).forEach(function (s) { if (menos !== undefined && (W[id].e[s.k[0]][0] === menos || W[id].e[s.k[0]][1] === menos)) return; var r = proy(p, s.a, s.b); if (r.d < lim && (!m || r.d < m.d)) m = { c: id, k: s.k, d: r.d, q: r.q }; }); }); return m;
  }
  // punto de la rotonda más cercano
  function rotonda(p) { var a = W.anillo; if (!a) return null; var m = null; for (var g = 0; g < 360; g += 1) { var r = g * Math.PI / 180, q = [a.x + a.rx * Math.cos(r), a.y + a.ry * Math.sin(r)], d = d2(p, q); if (!m || d < m.d) m = { d: d, q: [Math.round(q[0]), Math.round(q[1])] }; } return m.d < 11 ? m.q : null; }

  /* ---------- operaciones de la red ---------- */
  function une(R, a, b) { if (a === b || a < 0 || b < 0) return; if (!R.e.some(function (e) { return e[0] === a && e[1] === b || e[0] === b && e[1] === a; })) R.e.push([a, b]); }
  function quitaNodos(R, malos) { var nu = {}, k = 0; R.n = R.n.filter(function (q, i) { if (malos[i]) return false; nu[i] = k++; return true; }); R.e = R.e.filter(function (e) { return nu[e[0]] !== undefined && nu[e[1]] !== undefined; }).map(function (e) { return [nu[e[0]], nu[e[1]]]; }); return nu; }
  function borraNodo(R, i) { var v = []; R.e.forEach(function (e) { if (e[0] === i) v.push(e[1]); else if (e[1] === i) v.push(e[0]); }); if (v.length === 2) une(R, v[0], v[1]); var m = {}; m[i] = 1; quitaNodos(R, m); sueltos(R); }
  function sueltos(R) { var g = {}; R.e.forEach(function (e) { g[e[0]] = g[e[1]] = 1; }); var m = {}; R.n.forEach(function (q, i) { if (!g[i]) m[i] = 1; }); quitaNodos(R, m); }
  function parteTramo(R, i, q) { var e = R.e[i], k = R.n.push([q[0], q[1]]) - 1; R.e.splice(i, 1); une(R, e[0], k); une(R, k, e[1]); return k; }
  function tipoPor(p) { return activa === 'redCarros' && (p[0] < 5 || p[0] > AN - 5 || p[1] > AL - 5 || p[1] < 5) ? 's' : null; }
  // al soltar un punto de la red: se pega a otro punto, a otra calle, a la rotonda o al borde del mapa
  function encajar(id, i) {
    var R = W[id], q = R.n[i], o = hallaPunto(q, id, i), t, r;
    if (o) { var j = o.k[0]; R.e.forEach(function (e) { if (e[0] === i) e[0] = j; if (e[1] === i) e[1] = j; }); if (q[2] && !R.n[j][2]) R.n[j][2] = q[2]; var vistos = {}; R.e = R.e.filter(function (e) { var k = Math.min(e[0], e[1]) + '-' + Math.max(e[0], e[1]); if (e[0] === e[1] || vistos[k]) return false; vistos[k] = 1; return true; }); var m = {}; m[i] = 1; quitaNodos(R, m); aviso('🔗 Conectado con el otro punto.'); return; }
    if (id === 'redCarros' && (r = rotonda(q))) { R.n[i] = [r[0], r[1], 'r']; aviso('🔗 Conectado a la rotonda.'); return; }
    if (q[2] === 'r') q.length = 2;
    if ((t = hallaTramo(q, id, i))) { var e = R.e[t.k[0]]; R.e.splice(t.k[0], 1); une(R, e[0], i); une(R, i, e[1]); q[0] = t.q[0]; q[1] = t.q[1]; aviso('🔗 Conectado a esa calle.'); return; }
    if (id === 'redCarros' && tipoPor(q)) { q[2] = 's'; aviso('🚪 Llega al borde: es una salida de la ciudad.'); }
  }
  // ¿qué quedó suelto? (sin camino hasta la rotonda, o hasta la puerta del Taller en el mapa de robots)
  function revisar(id) {
    var R = W[id] || Zonas.get(id), g = R.n.map(function (q, i) { return i; }), raiz = -1; function f(i) { while (g[i] !== i) i = g[i]; return i; }
    R.e.forEach(function (e) { g[f(e[0])] = f(e[1]); });
    R.n.forEach(function (q, i) { if (q[2] === (id === 'redCarros' ? 'r' : 'p')) { if (raiz < 0) raiz = i; else g[f(i)] = f(raiz); } });
    var malos = {}, sal = 0; R.n.forEach(function (q, i) { if (raiz < 0 || f(i) !== f(raiz)) malos[i] = 1; if (q[2] === 's') sal++; }); return { malos: malos, n: Object.keys(malos).length, salidas: sal, raiz: raiz };
  }

  /* ---------- dibujo ---------- */
  function rot(g, x, y, txt, col, tam) { el('text', { x: x, y: y, fill: col || '#fff', 'font-size': (tam || 11) / Math.sqrt(z), 'pointer-events': 'none', style: 'paint-order:stroke;stroke:#000;stroke-width:' + 3 / Math.sqrt(z) + 'px' }, g, txt); }
  function dibujar() {
    if (!svg) return; while (svg.firstChild) svg.removeChild(svg.firstChild);
    if (rejilla) { var g = el('g', { stroke: '#fff' }, svg); for (var x = 0; x <= AN; x += 50) { el('line', { x1: x, y1: 0, x2: x, y2: AL, opacity: x % 100 ? .12 : .28 }, g); } for (var y = 0; y <= AL; y += 50) el('line', { x1: 0, y1: y, x2: AN, y2: y, opacity: y % 100 ? .12 : .28 }, g); for (x = 100; x <= AN; x += 100) rot(svg, x + 2, 11, x); for (y = 100; y <= AL; y += 100) rot(svg, 2, y - 2, y); }
    (otras ? Zonas.capas.filter(function (c) { return !c.vieja && mapa.capas.indexOf(c.id) < 0; }).map(function (c) { return c.id; }) : (mapa.fondo || [])).forEach(function (id) { var v = Zonas.get(id); if (v) forma(id, v, false); });
    orden().slice().reverse().forEach(function (id) { forma(id, W[id], true); });
    if (borr) { var gb = el('g', {}, svg); el('path', { d: borr.map(function (p, i) { return (i ? 'L' : 'M') + p[0] + ' ' + p[1]; }).join(' '), fill: 'none', stroke: '#fff', 'stroke-width': 2.5 / Math.sqrt(z), 'stroke-dasharray': '6 4' }, gb); borr.forEach(function (p, i) { el('circle', { cx: p[0], cy: p[1], r: (i ? 5 : 8) / Math.sqrt(z), fill: i ? '#fff' : '#7dff8a', stroke: '#000' }, gb); }); }
    if (prueba) prueba.g = el('g', { 'pointer-events': 'none' }, svg);
  }
  function forma(id, v, viva) {
    var c = C(id), t = c.tipo, col = c.color, fuerte = viva && id === activa, k = 1 / Math.sqrt(z), g = el('g', { opacity: viva ? (fuerte ? 1 : .75) : .4, 'pointer-events': 'none', 'data-capa': id }, svg);
    function bola(p, i, lleno) { var s = viva && sel && sel.c === id && JSON.stringify(sel.k) === JSON.stringify(i); el('circle', { cx: p[0], cy: p[1], r: (s ? 8 : 5.5) * k, fill: s ? '#fff' : (lleno || col), stroke: '#000', 'stroke-width': 1.4 * k }, g); }
    if (t === 'red') {
      var mal = viva ? revisar(id).malos : {};
      v.e.forEach(function (e) { var a = v.n[e[0]], b = v.n[e[1]], m = mal[e[0]]; el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: m ? '#ff4040' : col, 'stroke-width': (viva ? 4 : 2) * k, 'stroke-linecap': 'round', 'stroke-dasharray': m ? '7 6' : '' }, g); });
      v.n.forEach(function (q, i) {
        if (viva) bola(q, [i], mal[i] ? '#ff4040' : (q[2] === 'r' ? '#7ff5ff' : (i === trazo && fuerte ? '#ffffff' : '')));
        var et = { s: '🚪', p: '🏠', c: '🌾' }[q[2]]; if (et) rot(g, Math.max(2, Math.min(AN - 24, q[0] - 8)), Math.max(16, Math.min(AL - 6, q[1] - 8)), et, '#fff', viva ? 17 : 12);
      });
    } else if (t === 'poligonos') {
      v.forEach(function (P, j) { el('path', { d: P.map(function (q, i) { return (i ? 'L' : 'M') + q[0] + ' ' + q[1]; }).join(' ') + ' Z', fill: col, 'fill-opacity': viva ? .16 : .06, stroke: col, 'stroke-width': (viva ? 3 : 1.6) * k, 'stroke-linejoin': 'round' }, g); if (viva) P.forEach(function (q, i) { bola(q, [j, i]); }); });
    } else if (t === 'linea') {
      el('path', { d: v.map(function (q, i) { return (i ? 'L' : 'M') + q[0] + ' ' + q[1]; }).join(' ') + (c.cerrado ? ' Z' : ''), fill: 'none', stroke: col, 'stroke-width': (viva ? 3 : 1.6) * k }, g); if (viva) v.forEach(function (q, i) { bola(q, [i]); });
    } else if (t === 'puntos') { v.forEach(function (q, i) { if (viva) { bola(q, [i]); rot(g, q[0] + 7 * k, q[1] - 6 * k, i + 1); } else el('circle', { cx: q[0], cy: q[1], r: 4, fill: col }, g); }); if (viva && v[0]) rot(g, v[0][0] - 10, v[0][1] - 18 * k, c.nombre, col); } else if (t === 'elipse') {
      el('ellipse', { cx: v.x, cy: v.y, rx: v.rx, ry: v.ry, fill: 'none', stroke: '#7ff5ff', 'stroke-width': (viva ? 4 : 2) * k }, g); if (viva) puntosDe(id).forEach(function (q) { bola(q.p, q.k, q.k[0] === 'c' ? '#7ff5ff' : '#fff'); });
    } else {
      if (v.r) el('circle', { cx: v.x, cy: v.y, r: v.r, fill: col, 'fill-opacity': .12, stroke: col, 'stroke-width': 2 * k, 'stroke-dasharray': '7 5' }, g);
      if (v.w) el('rect', { x: v.x - v.w / 2, y: v.y - v.w * .8, width: v.w, height: v.w * .8, fill: col, 'fill-opacity': .1, stroke: col, 'stroke-width': 2 * k, 'stroke-dasharray': '7 5' }, g);
      if (id.indexOf('parada_') === 0 || id === 'minaCarga' || id === 'sitioDesarme') { var q0 = Zonas.tramoCerca(W.redCarros || Zonas.get('redCarros'), v.x, v.y); if (q0 && viva) el('line', { x1: v.x, y1: v.y, x2: q0.x, y2: q0.y, stroke: q0.d > 40 ? '#ff4040' : '#7dff8a', 'stroke-width': 3 * k }, g); }
      if (viva) puntosDe(id).forEach(function (q) { bola(q.p, q.k, q.k[0] === 'c' ? '' : '#fff'); }); else el('circle', { cx: v.x, cy: v.y, r: 5, fill: col, stroke: '#000' }, g);
      rot(g, v.x + 9 * k, v.y - 8 * k, c.nombre, col, viva ? 11 : 10);
    }
  }

  /* ---------- ratón ---------- */
  function elegirCapa(id) { if (activa !== id) { activa = id; trazo = -1; borr = null; } }
  function marcaR() { var a = W.anillo; return (W.redCarros ? W.redCarros.n : []).map(function (q) { return q[2] === 'r' ? Math.atan2((q[1] - a.y) / a.ry, (q[0] - a.x) / a.rx) : null; }); }
  function bajar(ev) {
    if (ev.button === 1 || ev.button === 2) { arr = { pan: [ev.clientX, ev.clientY, tx, ty] }; ev.preventDefault(); cap(ev); return; }
    var p = aBase(ev), h;
    if (herr === 'mover') {
      if ((h = hallaPunto(p))) { elegirCapa(h.c); sel = { c: h.c, k: h.k }; recuerda(); arr = { h: h, ini: p, ang: h.c === 'anillo' ? marcaR() : null }; cap(ev); dibujar(); pintarPanel(); return; }
      var f = null; orden().forEach(function (id) { if (!f && T(id) === 'poligonos' && id !== 'limites') W[id].forEach(function (P, j) { if (!f && Zonas.dentro(P, p[0], p[1])) f = { c: id, j: j }; }); });
      if (f) { elegirCapa(f.c); recuerda(); arr = { fig: f, ini: p, P: copia(W[f.c][f.j]) }; cap(ev); dibujar(); return; }
      h = hallaTramo(p); if (h) elegirCapa(h.c); sel = null; arr = { pan: [ev.clientX, ev.clientY, tx, ty] }; cap(ev); dibujar(); pintarPanel(); return;
    }
    if (herr === 'dibujar') { pincel(p); return; }
    if (herr === 'quitar') { quitar(hallaPunto(p), p); return; }
    if (herr === 'salida') { h = hallaPunto(p, mapa.id === 'robots' ? 'redRobots' : 'redCarros'); if (!h) { aviso('Haz clic sobre un punto de la calle.'); return; } recuerda(); var q = W[h.c].n[h.k[0]], t = mapa.id === 'robots' ? 'c' : 's'; if (q[2] === 'p') { aviso('Esta es la puerta del Taller: no se puede cambiar.'); return; } if (q[2] === t) q.length = 2; else q[2] = t; guarda(); dibujar(); aviso(q[2] ? (t === 's' ? '🚪 Ahora es una salida.' : '🌾 Ahora es una entrada al campo.') : 'Volvió a ser un punto normal.'); }
  }
  function cap(ev) { try { svg.setPointerCapture(ev.pointerId); } catch (e) { /* prueba */ } }
  function pincel(p) {
    var t = T(activa), v = W[activa], h;
    if (t === 'red') {
      recuerda(); var k, r; h = hallaPunto(p, activa); var s = h ? null : hallaTramo(p, activa);
      if (h) k = h.k[0]; else if (s) k = parteTramo(v, s.k[0], s.q); else { r = activa === 'redCarros' && rotonda(p); k = v.n.push(r ? [r[0], r[1], 'r'] : (tipoPor(p) ? [p[0], p[1], 's'] : p)) - 1; }
      var conecta = trazo >= 0 && trazo !== k; if (conecta) une(v, trazo, k); trazo = (h && conecta && h.p[2] !== undefined) || v.n[k][2] === 's' || (conecta && (h || s || r)) ? -1 : k;
      sel = { c: activa, k: [k] }; if (conecta) guarda(); dibujar(); aviso(trazo < 0 ? '✔ Calle conectada. Haz clic para empezar otra.' : 'Sigue haciendo clic. Esc o doble clic para terminar.'); return;
    }
    if (t === 'poligonos') {
      if (!borr) { h = hallaTramo(p, activa); if (h) { recuerda(); v[h.k[0]].splice(h.k[1] + 1, 0, p); sel = { c: activa, k: [h.k[0], h.k[1] + 1] }; guarda(); dibujar(); return; } borr = [p]; dibujar(); aviso('Figura nueva: sigue poniendo puntos y cierra con un clic en el primero (verde) o con doble clic.'); return; }
      if (borr.length >= 3 && d2(p, borr[0]) < 11) { cerrarFigura(); return; } if (d2(p, borr[borr.length - 1]) > 2) borr.push(p); dibujar(); return;
    }
    if (t === 'puntos') { recuerda(); v.push(p); sel = { c: activa, k: [v.length - 1] }; guarda(); dibujar(); return; }
    if (t === 'linea') { recuerda(); var m = null; segmentosDe(activa).forEach(function (q) { var d = proy(p, q.a, q.b).d; if (!m || d < m.d) m = { d: d, i: q.k[0] }; }); v.splice(m.i + 1, 0, p); sel = { c: activa, k: [m.i + 1] }; guarda(); dibujar(); return; }
    recuerda(); v.x = p[0]; v.y = p[1]; guarda(); dibujar();
  }
  function cerrarFigura() { if (borr && borr.length >= 3) { recuerda(); W[activa].push(borr); borr = null; guarda(); aviso('✔ Figura lista.'); } else borr = null; dibujar(); }
  function terminar() { if (borr) cerrarFigura(); if (trazo >= 0) { trazo = -1; if (W[activa].n) { sueltos(W[activa]); guarda(); } aviso('✔ Listo. Haz clic para empezar otra.'); } dibujar(); }
  function quitar(h, p) {
    var s = h ? null : hallaTramo(p); if (!h && !s) return; recuerda(); var id = (h || s).c, v = W[id], t = T(id); elegirCapa(id); sel = null;
    if (t === 'red') { if (h) { if (v.n[h.k[0]][2] === 'p') { aviso('La puerta del Taller no se puede borrar: muévela.'); return; } if (v.n.length > 3) borraNodo(v, h.k[0]); } else if (v.e.length > 2) { v.e.splice(s.k[0], 1); sueltos(v); } }
    else if (t === 'poligonos') { if (h) { v[h.k[0]].splice(h.k[1], 1); if (v[h.k[0]].length < 3) v.splice(h.k[0], 1); } }
    else if (h && (t === 'puntos' || t === 'linea') && v.length > (t === 'puntos' ? 1 : 3)) v.splice(h.k[0], 1);
    else { aviso('Esto no se puede borrar, solo mover.'); return; }
    guarda(); dibujar();
  }
  function mover(ev) {
    var p = aBase(ev), lab = panel && panel.querySelector('[data-x=xy]'); if (lab) lab.textContent = 'x ' + p[0] + ' · y ' + p[1] + ' · zoom ' + Math.round(z * 100) + ' %';
    if (!arr) return;
    if (arr.pan) { tx = arr.pan[2] + ev.clientX - arr.pan[0]; ty = arr.pan[3] + ev.clientY - arr.pan[1]; ponerZoom(); return; }
    if (arr.fig) { W[arr.fig.c][arr.fig.j] = arr.P.map(function (q) { return [q[0] + p[0] - arr.ini[0], q[1] + p[1] - arr.ini[1]]; }); arr.ya = true; dibujar(); return; }
    if (!arr.ya && d2(p, arr.ini) < 2) return; arr.ya = true; situar(arr.h.c, arr.h.k, p, arr.ang); dibujar();
  }
  function situar(id, k, p, ang) {
    var v = W[id], t = T(id);
    if (t === 'red') { v.n[k[0]][0] = p[0]; v.n[k[0]][1] = p[1]; } else if (t === 'poligonos') v[k[0]][k[1]] = p; else if (t === 'puntos' || t === 'linea') v[k[0]] = p;
    else if (k[0] === 'c') { v.x = p[0]; v.y = p[1]; } else if (k[0] === 'r') v.r = Math.max(10, Math.round(Math.abs(p[0] - v.x))); else if (k[0] === 'w') v.w = Math.max(30, Math.round(Math.abs(p[0] - v.x) * 2));
    else if (k[0] === 'rx') v.rx = Math.max(40, Math.abs(p[0] - v.x)); else if (k[0] === 'ry') v.ry = Math.max(20, Math.abs(p[1] - v.y));
    if (ang) ang.forEach(function (a, i) { if (a !== null) { W.redCarros.n[i][0] = Math.round(v.x + v.rx * Math.cos(a)); W.redCarros.n[i][1] = Math.round(v.y + v.ry * Math.sin(a)); } });   // las calles siguen a la rotonda
  }
  function subir() { if (!arr) return; var a = arr; arr = null; if (a.pan) return; if (!a.ya) { pila.pop(); return; } if (a.h && T(a.h.c) === 'red') { encajar(a.h.c, a.h.k[0]); sel = null; } guarda(); dibujar(); }
  function rueda(ev) { ev.preventDefault(); var r = $('#ciudad').getBoundingClientRect(), z2 = Math.max(1, Math.min(6, z * (ev.deltaY < 0 ? 1.2 : 1 / 1.2))), f = z2 / z, ox = ev.clientX - r.left, oy = ev.clientY - r.top; tx -= ox * (f - 1); ty -= oy * (f - 1); z = z2; if (z === 1) tx = ty = 0; ponerZoom(); dibujar(); }
  function ponerZoom() { var c = $('#ciudad'); if (z === 1) { tx = ty = 0; } c.style.transformOrigin = '0 0'; c.style.transform = z === 1 ? '' : 'translate(' + tx + 'px,' + ty + 'px) scale(' + z + ')'; }
  function teclas(e) {
    if (!panel || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); deshacer(); return; }
    if (e.key === 'Escape' || e.key === 'Enter') { terminar(); return; }
    var n = { '1': 'mover', '2': 'dibujar', '3': 'quitar', '4': 'salida' }[e.key]; if (n) { ponerHerr(n); return; }
    if (e.key === 'Delete' && sel) { quitar({ c: sel.c, k: sel.k }); return; }
    var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || !sel) return; e.preventDefault(); var k = e.shiftKey ? 10 : 1, q = puntosDe(sel.c).filter(function (o) { return JSON.stringify(o.k) === JSON.stringify(sel.k); })[0]; if (!q) return;
    recuerda(); situar(sel.c, sel.k, [q.p[0] + d[0] * k, q.p[1] + d[1] * k], sel.c === 'anillo' ? marcaR() : null); guarda(); dibujar();
  }

  /* ---------- probar: carritos de mentira que recorren la red ---------- */
  function probar() {
    if (prueba) { prueba = null; dibujar(); pintarPanel(); return; }
    var id = mapa.id === 'robots' ? 'redRobots' : 'redCarros'; prueba = { id: id, v: [] }; dibujar(); pintarPanel(); var ult = performance.now(), yo = prueba;
    (function anda(t) {
      if (prueba !== yo || !svg) return; var dt = Math.min(.05, (t - ult) / 1000); ult = t; var R = red2(id); if (yo.v.length < 14 && R.n.length) nace(yo, R);
      while (yo.g && yo.g.firstChild) yo.g.removeChild(yo.g.firstChild);
      yo.v = yo.v.filter(function (c) {
        var a = R.n[c.a], b = R.n[c.b]; if (!a || !b) return false; var L = d2(a, b) || 1; c.f += 95 * dt / L; if (c.f >= 1) { var ant = c.a, s = R.ady[c.b].filter(function (w) { return w !== ant; }); if (!s.length) { if (b[2] === 's') return false; s = [ant]; } c.a = c.b; c.b = s[Math.floor(Math.random() * s.length)]; c.f = 0; a = R.n[c.a]; b = R.n[c.b]; }
        if (yo.g) el('circle', { cx: a[0] + (b[0] - a[0]) * c.f, cy: a[1] + (b[1] - a[1]) * c.f, r: 6 / Math.sqrt(z), fill: c.col, stroke: '#fff', 'stroke-width': 1.5 }, yo.g); return true;
      });
      requestAnimationFrame(anda);
    })(ult);
  }
  // red de prueba: la dibujada más la rotonda
  function red2(id) {
    var R = copia(W[id] || Zonas.get(id)), ady; if (id === 'redCarros') { var a = W.anillo || Zonas.get('anillo'), rs = []; R.n.forEach(function (q, i) { if (q[2] === 'r') rs.push([Math.atan2((q[1] - a.y) / a.ry, (q[0] - a.x) / a.rx), i]); }); for (var g = 0; g < 24; g++) { var r = -Math.PI + g * Math.PI / 12; rs.push([r, R.n.push([a.x + a.rx * Math.cos(r), a.y + a.ry * Math.sin(r)]) - 1]); } rs.sort(function (x, y) { return x[0] - y[0]; }); rs.forEach(function (q, i) { R.e.push([q[1], rs[(i + 1) % rs.length][1]]); }); }
    ady = R.n.map(function () { return []; }); R.e.forEach(function (e) { ady[e[0]].push(e[1]); ady[e[1]].push(e[0]); }); R.ady = ady; return R;
  }
  function nace(P, R) { if (Math.random() > .08) return; var o = []; R.n.forEach(function (q, i) { if ((q[2] === 's' || q[2] === 'p' || q[2] === 'c') && R.ady[i].length) o.push(i); }); if (!o.length) o = [0]; var a = o[Math.floor(Math.random() * o.length)]; if (R.ady[a].length) P.v.push({ a: a, b: R.ady[a][0], f: 0, col: ['#ff5a5a', '#4aa0ff', '#52d273', '#b071ff', '#ffa53a'][Math.floor(Math.random() * 5)] }); }

  /* ---------- panel ---------- */
  function elegirMapa(id) { mapa = MAPAS.filter(function (m) { return m.id === id; })[0] || MAPAS[0]; W = {}; mapa.capas.forEach(function (c) { W[c] = Zonas.get(c); }); activa = mapa.capas[0]; sel = null; arr = null; trazo = -1; borr = null; prueba = null; herr = 'mover'; if (svg) svg.style.cursor = 'grab'; dibujar(); pintarPanel(); }
  function ponerHerr(h) { if (h === 'salida' && ['calles', 'robots'].indexOf(mapa.id) < 0) return; terminar(); herr = h; if (svg) svg.style.cursor = h === 'mover' ? 'grab' : 'crosshair'; dibujar(); pintarPanel(); }
  function pintarPanel() {
    if (!panel) return; var q = function (s) { return panel.querySelector(s); };
    q('[data-x=mapas]').innerHTML = MAPAS.map(function (m) { return '<button type="button" data-m="' + m.id + '"' + (m === mapa ? ' class="on"' : '') + '>' + m.ico + ' ' + m.nombre + '</button>'; }).join('');
    q('[data-x=ayuda]').textContent = mapa.txt;
    q('[data-x=herr]').innerHTML = HERR.filter(function (h) { return h[0] !== 'salida' || mapa.id === 'calles' || mapa.id === 'robots'; }).map(function (h) { return '<button type="button" data-h="' + h[0] + '" title="' + h[3] + '"' + (h[0] === herr ? ' class="on"' : '') + '>' + (h[0] === 'salida' && mapa.id === 'robots' ? '🌾<small>Entrada al campo</small>' : h[1] + '<small>' + h[2] + '</small>') + '</button>'; }).join('');
    var hh = HERR.filter(function (h) { return h[0] === herr; })[0]; q('[data-x=hayuda]').textContent = herr === 'salida' && mapa.id === 'robots' ? 'Clic en un punto: por ahí entran los robots al campo a cosechar. Otro clic lo quita.' : hh[3];
    q('[data-x=capas]').innerHTML = mapa.capas.map(function (id) { var c = C(id); return '<button type="button" data-c="' + id + '"' + (id === activa ? ' class="on"' : '') + '><i style="background:' + (c.tipo === 'elipse' ? '#7ff5ff' : c.color) + '"></i>' + c.nombre + (Zonas.editada(id) ? ' ✔' : '') + '</button>'; }).join('');
    var r = '', id = mapa.id === 'robots' ? 'redRobots' : (mapa.id === 'calles' ? 'redCarros' : null);
    if (id) { var v = revisar(id); r = v.raiz < 0 ? '⚠️ Ninguna calle toca la rotonda.' : (v.n ? '⚠️ Lo que está en rojo no está conectado: une esas líneas.' : '✅ Todo está conectado.'); if (id === 'redCarros') r += ' Salidas de la ciudad: ' + v.salidas + '.'; }
    q('[data-x=rev]').textContent = r; q('[data-x=pr]').hidden = !id; q('[data-x=pr]').textContent = prueba ? '⏹ Detener la prueba' : '🚦 Probar el recorrido aquí mismo';
    q('[data-x=cuenta]').textContent = Zonas.cambios() ? '💾 Todo se guarda solo. Llevas ' + Zonas.cambios() + ' cosa(s) cambiada(s).' : 'Todavía no has cambiado nada.';
  }
  function verJuego() { terminar(); sessionStorage.setItem('reabrirCiudad', '1'); location.href = location.pathname; }
  function descargar() { terminar(); var b = new Blob([JSON.stringify(Zonas.exportar(), null, 1)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'zonas.json'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function importar(ev) { var f = ev.target.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { try { var n = Zonas.importar(JSON.parse(r.result)); elegirMapa(mapa.id); aviso('📂 Se cargaron ' + n + ' cosas.'); } catch (e) { aviso('⚠️ Ese archivo no se pudo leer.'); } }; r.readAsText(f); }
  function seguro(b, txt, fn) { if (b.dataset.si) { delete b.dataset.si; b.textContent = b.dataset.t; fn(); return; } b.dataset.t = b.textContent; b.dataset.si = 1; b.textContent = txt; setTimeout(function () { if (b.dataset.si) { delete b.dataset.si; b.textContent = b.dataset.t; } }, 3500); }
  function abrir(id) {
    if (panel) return; var ciudad = $('#ciudad'); if (!ciudad) return;
    svg = document.createElementNS(NS, 'svg'); svg.setAttribute('id', 'editorSvg'); svg.setAttribute('viewBox', '0 0 ' + AN + ' ' + AL); svg.setAttribute('preserveAspectRatio', 'none'); ciudad.appendChild(svg);
    svg.addEventListener('pointerdown', bajar); svg.addEventListener('pointermove', mover); svg.addEventListener('pointerup', subir); svg.addEventListener('pointercancel', subir); svg.addEventListener('contextmenu', function (e) { e.preventDefault(); }); svg.addEventListener('dblclick', terminar); svg.addEventListener('wheel', rueda, { passive: false });
    ciudad.classList.add('editando'); document.body.classList.add('con-editor'); document.addEventListener('keydown', teclas);
    panel = document.createElement('aside'); panel.id = 'panelEditor'; panel.setAttribute('aria-label', 'Editor del mapa');
    panel.innerHTML = '<div class="pe-cab"><b>✏️ Editor del mapa</b><span><button type="button" class="pe-x" data-x="cerrar" aria-label="Cerrar">✕</button></span></div>' +
      '<b class="ed-t">1. Elige el mapa</b><div class="ed-mapas" data-x="mapas"></div><p class="ed-ayuda" data-x="ayuda"></p>' +
      '<b class="ed-t">2. Herramienta</b><div class="ed-herr" data-x="herr"></div><p class="ed-ayuda" data-x="hayuda"></p>' +
      '<b class="ed-t">Qué estás editando</b><div class="ed-capas" data-x="capas"></div><p class="ed-estado" data-x="estado"></p><p class="ed-rev" data-x="rev"></p>' +
      '<div class="ed-bot"><button type="button" data-x="pr"></button><button type="button" data-x="un">↩ Deshacer (Ctrl+Z)</button><button type="button" data-x="o">🧹 Volver este mapa al original</button></div>' +
      '<p class="ed-xy" data-x="xy">x – · y –</p><label><input type="checkbox" data-x="otras"> ver todo lo demás</label><label><input type="checkbox" data-x="rej"> cuadrícula</label><label><input type="checkbox" data-x="dia" checked> ver el mapa claro</label>' +
      '<p class="ed-ayuda">Rueda del ratón = acercar. Arrastrar el fondo = mover la vista. Flechas = mover 1 px el punto elegido (Mayús = 10).</p>' +
      '<b class="ed-t">3. Al terminar</b><p class="ed-ayuda" data-x="cuenta"></p><div class="ed-bot"><button type="button" class="ed-nueva" data-x="gr">▶️ Verlo en el juego</button><button type="button" class="ed-nueva" data-x="dl">⬇ Descargar zonas.json</button><label class="ed-imp">📂 Cargar un zonas.json<input type="file" accept=".json,application/json" data-x="im"></label></div>';
    document.body.appendChild(panel);
    var on = function (x, e, f) { panel.querySelector('[data-x=' + x + ']').addEventListener(e, f); };
    panel.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.m) { terminar(); elegirMapa(b.dataset.m); aviso(''); } else if (b.dataset.h) { aviso(''); ponerHerr(b.dataset.h); } else if (b.dataset.c) { terminar(); elegirCapa(b.dataset.c); sel = null; dibujar(); pintarPanel(); } });
    on('cerrar', 'click', cerrar); on('pr', 'click', probar); on('un', 'click', deshacer); on('gr', 'click', verJuego); on('dl', 'click', descargar); on('im', 'change', importar);
    on('o', 'click', function () { seguro(this, '¿Seguro? Clic otra vez', function () { mapa.capas.forEach(function (c) { Zonas.reset(c); }); pila = []; elegirMapa(mapa.id); aviso('Este mapa volvió al original.'); }); });
    on('otras', 'change', function (e) { otras = e.target.checked; dibujar(); }); on('rej', 'change', function (e) { rejilla = e.target.checked; dibujar(); }); on('dia', 'change', function (e) { ciudad.classList.toggle('editando', e.target.checked); });
    z = 1; tx = ty = 0; elegirMapa(id && MAPAS.some(function (m) { return m.id === id; }) ? id : 'calles'); ponerHerr('mover');
  }
  function cerrar() { if (!panel) return; terminar(); prueba = null; z = 1; ponerZoom(); svg.remove(); panel.remove(); document.removeEventListener('keydown', teclas); $('#ciudad').classList.remove('editando'); document.body.classList.remove('con-editor'); svg = panel = null; }
  window.Editor = {
    abrir: abrir, cerrar: cerrar,
    iniciar: function () {
      // el botón ✏️ se ve si se entra con ?editor (y queda recordado en este navegador)
      var q = /[?&]editor\b/.test(location.search), ver = q; try { if (q) localStorage.setItem('algoritmos_editor', '1'); ver = ver || localStorage.getItem('algoritmos_editor') === '1'; } catch (e) { /* sin guardado */ }
      if (ver) { var bt = document.createElement('button'); bt.type = 'button'; bt.id = 'btnEditor'; bt.textContent = '✏️ Editor'; bt.setAttribute('aria-label', 'Abrir el editor del mapa'); bt.addEventListener('click', function () { if (panel) cerrar(); else abrir(mapa.id); }); document.body.appendChild(bt); }
      if (q) setTimeout(function () { var e1 = $('#est-1'), pa = $('#pantalla-algoritmos'); if (pa && pa.hidden && e1) e1.click(); Almacen.estado.vistas.intro = true; setTimeout(function () { var ov = $('.intro-ov'); if (ov) ov.remove(); abrir('calles'); }, 900); }, 400);
    },
    estaAbierto: function () { return !!panel; }
  };
  window.__editor = { W: function () { return W; }, mapa: elegirMapa, herr: ponerHerr, capa: function (id) { elegirCapa(id); dibujar(); }, deshacer: deshacer, terminar: terminar, revisar: revisar, zoom: function () { return z; }, probar: probar, prueba: function () { return prueba; }, trazo: function () { return trazo; } };
})();
