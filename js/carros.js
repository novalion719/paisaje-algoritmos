/* El puzle de los carros: energizar los 6 edificios.
   - Todos los carros circulan SOLO por las calles: se arrastran con clic sostenido y siguen la vía hacia el puntero.
   - Un carro no puede atravesar a otro ni a los obstáculos (cajas, bloques y vallas), que están fijos sobre las vías.
   - Hay bahías de estacionamiento (calles sin salida) donde guardar los carros que estorban; son pocas y hay que ordenarlos.
   - El carro de mina con cristal sale de la calle del Libro: al llegar a un edificio, le deja un cristal flotante que gira.
   - Con los 6, el cristal se cambia por una bomba: se puede quitar, o llevar a la carretera de arriba, donde el carro se voltea
     y la bomba parpadea; entonces hay que dejar todos los carros pegados en cadena detrás del de la bomba.
   Medidas en píxeles de la imagen de fondo (1344 x 756). */
(function () {
  'use strict';
  var AN = 1344, AL = 756, ELEV = Math.sin(50 * Math.PI / 180);
  var capaAtras = null, cvSil = null, cxSil = null, escSil = 1, fondoSil = null, tiras = {}, ciudad = null, capa = null, lineas = null, fx = null, activo = false, ultimo = 0, sinConsejo = true;
  var DIST_VEH = 40, R_OBST = 24, VEL = 320;
  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  function cfg() { return Almacen.estado.config; }
  function pct(v, t) { return (v / t * 100) + '%'; }

  var EDIF = {
    piano: { cx: 270, cy: 275, w: 185, nombre: 'el Piano' }, receta: { cx: 525, cy: 646, w: 150, nombre: 'la Receta' },
    robot: { cx: 1065, cy: 292, w: 190, nombre: 'el Robot' }, arbol: { cx: 817, cy: 646, w: 150, nombre: 'el Huerto' },
    robots: { cx: 1075, cy: 520, w: 200, nombre: 'los 3 robots' }, libro: { cx: 270, cy: 524, w: 195, nombre: 'el Libro' }
  };
  var CENTRO = { x: 672, y: 400 }, RX = 150, RY = 66;
  var RAMAS = [
    { id: 'libro', ang: 135, pts: [[480, 462], [410, 474], [360, 492], [338, 506]] },
    { id: 'piano', ang: 225, pts: [[480, 330], [410, 320], [366, 312], [344, 306]] },
    { id: 'robot', ang: 315, pts: [[870, 332], [940, 322], [985, 318], [1010, 318]] },
    { id: 'robots', ang: 45, pts: [[870, 460], [945, 472], [990, 488], [1014, 500]] },
    { id: 'sur', ang: 90, pts: [[672, 520], [672, 600], [672, 650], [672, 700], [672, 752]] },    // el final es una bahía
    { id: 'receta', desde: 'sur', en: [672, 640], pts: [[640, 650], [612, 660]] },
    { id: 'arbol', desde: 'sur', en: [672, 640], pts: [[704, 650], [740, 660]] },
    { id: 'cima', ang: 270, pts: [[672, 300], [664, 280], [632, 262], [580, 238], [546, 210], [543, 192]] },
    { id: 'bahiaO', ang: 180, pts: [[480, 402], [440, 404], [412, 404]] },                         // bahías de estacionamiento
    { id: 'bahiaE', ang: 0, pts: [[864, 402], [904, 404], [932, 404]] }
  ];
  // Obstáculos FIJOS sobre las vías (una valla corta la rotonda por la izquierda; los otros reducen las bahías)
  var OBSTACULOS = [
    { id: 'valla1', tipo: 'valla', ang: 205 }, { id: 'caja1', tipo: 'caja', x: 412, y: 404 },
    { id: 'bloque1', tipo: 'bloque', x: 932, y: 404 }, { id: 'caja2', tipo: 'caja', x: 672, y: 752 }
  ];
  var TIPO_OBST = { caja: { ancho: 46, img: 'obs-caja' }, bloque: { ancho: 40, img: 'obs-bloque' }, valla: { ancho: 60, img: 'obs-valla' } };
  // Carros que tapan las vías al empezar (en el ángulo de la rotonda o en un punto de una calle)
  var INICIO = [
    { id: 'rojo', ang: 110 }, { id: 'azul', ang: 20 }, { id: 'morado', ang: 290 },
    { id: 'verde', x: 722, y: 655 }, { id: 'naranja', x: 945, y: 472 }
  ];

  var red = { n: [], ady: [], ramas: {}, fin: {}, inicio: 0, pad: 0, anillo: [] };
  var veh = {}, obst = {}, car = null, ctl = null, clasesCad = null;

  /* ---------- red de vías ---------- */
  function nodo(x, y) { red.n.push({ x: x, y: y }); red.ady.push([]); return red.n.length - 1; }
  function enlazar(a, b) { red.ady[a].push(b); red.ady[b].push(a); }
  function dist(a, b) { return Math.hypot(red.n[a].x - red.n[b].x, red.n[a].y - red.n[b].y); }
  function trazar(desde, pts) {
    var ant = desde, lista = [desde];
    pts.forEach(function (p) {
      var a = red.n[ant], d = Math.hypot(p[0] - a.x, p[1] - a.y), k = Math.max(1, Math.round(d / 6));
      for (var i = 1; i <= k; i++) { var n = nodo(a.x + (p[0] - a.x) * i / k, a.y + (p[1] - a.y) * i / k); enlazar(ant, n); ant = n; lista.push(n); }
    });
    return lista;
  }
  function construirRed() {
    for (var g = 0; g < 360; g++) {
      var r = g * Math.PI / 180;
      red.anillo.push(nodo(CENTRO.x + RX * Math.cos(r), CENTRO.y + RY * Math.sin(r)));
      if (g) enlazar(red.anillo[g - 1], red.anillo[g]);
    }
    enlazar(red.anillo[359], red.anillo[0]);
    RAMAS.forEach(function (rm) {
      var ini;
      if (rm.ang !== undefined) ini = red.anillo[rm.ang];
      else {
        var padre = red.ramas[rm.desde].nodos, mejor = padre[0], md = 1e9;
        padre.forEach(function (i) { var d = Math.hypot(red.n[i].x - rm.en[0], red.n[i].y - rm.en[1]); if (d < md) { md = d; mejor = i; } });
        ini = mejor;
      }
      var nodos = trazar(ini, rm.pts);
      red.ramas[rm.id] = { nodos: nodos, fin: nodos[nodos.length - 1] };
      if (EDIF[rm.id]) red.fin[nodos[nodos.length - 1]] = rm.id;
    });
    red.pad = red.ramas.cima.fin;
    red.inicio = nodoCerca(410, 474);
  }
  function nodoCerca(x, y) { var m = 0, md = 1e9; red.n.forEach(function (p, i) { var d = Math.hypot(p.x - x, p.y - y); if (d < md) { md = d; m = i; } }); return m; }
  function frameDe(dx, dy) { var ang = Math.atan2(-dy / ELEV, dx) * 180 / Math.PI; return Math.round(((ang % 360) + 360) % 360 / 15) % 24; }
  // rumbo de la calle en un nodo: el par de vecinos más opuestos
  function rumboNodo(n) {
    var v = red.ady[n], p = red.n[n], mejor = null, md = 9;
    if (v.length < 2) return 0;
    for (var i = 0; i < v.length; i++) for (var j = i + 1; j < v.length; j++) {
      var a = red.n[v[i]], b = red.n[v[j]], c = ((a.x - p.x) * (b.x - p.x) + (a.y - p.y) * (b.y - p.y)) / (Math.hypot(a.x - p.x, a.y - p.y) * Math.hypot(b.x - p.x, b.y - p.y) || 1);
      if (c < md) { md = c; mejor = [a, b]; }
    }
    return frameDe(mejor[1].x - mejor[0].x, mejor[1].y - mejor[0].y);
  }
  function aBase(e) { var r = ciudad.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * AN, y: (e.clientY - r.top) / r.height * AL }; }
  function ponerFrame(v, f) { v.frame = f; v.el.style.backgroundPosition = (f / 23 * 100) + '% 0'; }

  /* ---------- vehículos (todos circulan por las vías) ---------- */
  function crearVehiculo(id, tipo, n) {
    var el = document.createElement('div');
    el.className = 'car-obj coche' + (tipo === 'principal' ? ' principal' : ''); el.setAttribute('data-id', id); el.style.width = pct(62, AN);
    el.setAttribute('aria-label', tipo === 'principal' ? 'Carro de mina con cristal: arrástralo por las vías hasta cada edificio' : 'Carro ' + id + ': arrástralo por la calle');
    capa.appendChild(el);
    var hit = document.createElement('div'); hit.className = 'car-hit'; hit.setAttribute('data-id', id); capa.appendChild(hit);
    var v = { hit: hit, id: id, tipo: tipo, n: n, sig: null, rec: 0, dist: 0, x: red.n[n].x, y: red.n[n].y, ang: null, el: el, puntero: null, camino: [], fijo: false, roto: false, frame: -1, spr: '' };
    veh[id] = v;
    if (tipo !== 'principal') { el.style.backgroundImage = 'url(assets/ciudad/coche-' + id + '.webp)'; v.spr = 'coche-' + id; }
    ponerFrame(v, rumboNodo(n)); v.ang = v.frame * 15; posV(v, 0);
    hit.addEventListener('pointerdown', function (e) { empezar(e, v); });
    return v;
  }
  function refrescarSprite() {
    var b = H().bomba, spr = (b === 'cargada' || b === 'armada') ? 'coche-bomba' : 'carrito';
    if (car.spr !== spr) { car.spr = spr; car.el.style.backgroundImage = 'url(assets/ciudad/' + spr + '.webp)'; ponerFrame(car, Math.round(((car.ang || 0) % 360 + 360) % 360 / 15) % 24); }
  }
  function posV(v, dt) {
    var a = red.n[v.n], x = a.x, y = a.y, obj = null;
    if (v.sig !== null) {
      var b = red.n[v.sig], k = v.dist ? v.rec / v.dist : 0; x = a.x + (b.x - a.x) * k; y = a.y + (b.y - a.y) * k;
      obj = Math.atan2(-(b.y - a.y) / ELEV, b.x - a.x) * 180 / Math.PI;
    }
    if (obj !== null) { if (v.ang === null || !dt) v.ang = obj; else { var d = ((obj - v.ang + 540) % 360) - 180; v.ang += d * Math.min(1, dt * 9); } }
    var f = Math.round((((v.ang || 0) % 360) + 360) % 360 / 15) % 24;
    if (f !== v.frame) ponerFrame(v, f);
    v.x = x; v.y = y; v.el.style.left = pct(x, AN); v.el.style.top = pct(y, AL); v.hit.style.left = pct(x, AN); v.hit.style.top = pct(y, AL);
  }
  // nodos que este vehículo no puede pisar: junto a obstáculos fijos o a otros carros
  function bloqueadosPara(v) {
    var bl = new Uint8Array(red.n.length), fijos = Object.keys(obst).map(function (k) { return obst[k]; }).filter(function (o) { return !o.roto; });
    var otros = Object.keys(veh).map(function (k) { return veh[k]; }).filter(function (o) { return o !== v && !o.roto; });
    for (var i = 0; i < red.n.length; i++) {
      var p = red.n[i], b = false, k;
      for (k = 0; k < fijos.length && !b; k++) if (Math.hypot(p.x - fijos[k].x, p.y - fijos[k].y) < R_OBST) b = true;
      for (k = 0; k < otros.length && !b; k++) if (Math.hypot(p.x - otros[k].x, p.y - otros[k].y) < DIST_VEH) b = true;
      bl[i] = b ? 1 : 0;
    }
    return bl;
  }
  // El puntero tira del FRENTE del carro: el carro avanza hasta que su frente llega al puntero (no su centro),
  // así no vibra al estar el puntero sobre él. Se planea desde el tramo en el que ya va, y puede dar marcha atrás.
  var FRENTE = 21;
  function bfs(origen, bl) {
    var prev = {}, cola = [origen]; prev[origen] = -1;
    while (cola.length) { var u = cola.shift(); for (var i = 0; i < red.ady[u].length; i++) { var w = red.ady[u][i]; if (prev[w] === undefined && !bl[w]) { prev[w] = u; cola.push(w); } } }
    return prev;
  }
  function trazarCamino(prev, origen, destino) { var c = [], k = destino; while (k !== origen) { c.unshift(k); k = prev[k]; } return c; }
  function largoCamino(c, desde) { var d = 0, p = desde; c.forEach(function (n) { d += dist(p, n); p = n; }); return d; }
  var extremos = null;
  function esExtremo(n) {
    if (!extremos) { extremos = {}; Object.keys(red.ramas).forEach(function (k) { extremos[red.ramas[k].fin] = 1; }); }
    return !!extremos[n];
  }
  function planear(v, destino, radio, sinFrente) {
    v.camino = [];
    var p = destino || v.puntero; if (!p) return;
    var bl = bloqueadosPara(v), a = v.n, b = v.sig, medio = b !== null;
    var pa = bfs(a, bl), pb = medio ? bfs(b, bl) : null, mejor = null, md = 1e9;
    function evalua(prev) { for (var k in prev) { var i = +k, d = Math.pow(red.n[i].x - p.x, 2) + Math.pow(red.n[i].y - p.y, 2); if (d < md) { md = d; mejor = i; } } }
    evalua(pa); if (medio) evalua(pb);
    var lim = radio || 75; if (mejor === null || md > lim * lim) return;
    var cam;
    if (!medio) cam = trazarCamino(pa, a, mejor);
    else {
      var enB = pb[mejor] !== undefined ? trazarCamino(pb, b, mejor) : null, enA = pa[mejor] !== undefined ? trazarCamino(pa, a, mejor) : null;
      var lenB = enB ? (v.dist - v.rec) + largoCamino(enB, b) : 1e9, lenA = enA ? v.rec + largoCamino(enA, a) : 1e9;
      if (enA && enA[0] !== b && lenA + 10 < lenB) { v.n = b; v.sig = a; v.rec = v.dist - v.rec; cam = enA; }     // marcha atrás
      else cam = enB || [];
    }
    // el frente llega al puntero: se recorta la última parte, salvo en los extremos de las calles (edificios, bahías, carretera de arriba)
    if (!sinFrente && cam.length && !esExtremo(mejor)) {
      var rec = 0, i = cam.length - 1;
      while (i > 0 && rec < FRENTE) { rec += dist(cam[i], cam[i - 1]); i--; }
      cam = rec >= FRENTE ? cam.slice(0, i + 1) : [];
    }
    v.camino = cam;
  }
  function moverV(v, dt) {
    if (v.fijo || v.roto) return;
    var m = VEL * dt, guardia = 40;
    while (m > 0 && guardia-- > 0) {
      if (v.sig === null) {
        if (!v.camino.length) break;
        var s = v.camino.shift(), bl = bloqueadosPara(v);
        if (bl[s]) { v.camino = []; break; }
        v.sig = s; v.dist = dist(v.n, s); v.rec = 0;
      }
      var falta = v.dist - v.rec;
      if (m >= falta) { m -= falta; v.n = v.sig; v.sig = null; llegar(v); if (v.fijo) break; }
      else { v.rec += m; m = 0; }
    }
    posV(v, dt);
  }
  function guardarPos(v) { var h = H(); h.pos = h.pos || {}; h.pos[v.id] = [Math.round(red.n[v.n].x), Math.round(red.n[v.n].y)]; Almacen.guardar(); }
  function llegar(v) {
    if (!v.camino.length) guardarPos(v);
    if (v !== car) return;
    var h = H(), ed = red.fin[v.n];
    if (ed && h.energizados.indexOf(ed) < 0 && h.bomba !== 'armada') energizar(ed);
    if (v.n === red.pad && h.bomba === 'cargada') armar();
  }

  /* ---------- arrastrar: el carro sigue la calle hacia el puntero ---------- */
  function empezar(e, v) {
    if (ctl || v.fijo || v.roto) return;
    e.preventDefault(); ctl = v; v.puntero = aBase(e); planear(v); v.el.classList.add('lleva'); v.hit.classList.add('lleva');
    try { v.hit.setPointerCapture(e.pointerId); } catch (er) {}
  }
  function mueve(e) { if (!ctl) return; ctl.puntero = aBase(e); planear(ctl); }
  function suelta() { if (!ctl) return; ctl.el.classList.remove('lleva'); ctl.hit.classList.remove('lleva'); ctl.puntero = null; ctl.camino = []; ctl = null; }

  /* ---------- obstáculos fijos ---------- */
  function crearObstaculo(d) {
    var t = TIPO_OBST[d.tipo], p = d.ang !== undefined ? red.n[red.anillo[d.ang]] : { x: d.x, y: d.y };
    var el = document.createElement('div'); el.className = 'car-obj fijo ' + d.tipo; el.setAttribute('data-id', d.id); el.style.width = pct(t.ancho, AN);
    el.innerHTML = '<img alt="" src="assets/ciudad/' + t.img + '.webp">'; el.setAttribute('aria-label', 'Obstáculo fijo sobre la vía'); el.style.left = pct(p.x, AN); el.style.top = pct(p.y, AL);
    capa.appendChild(el); obst[d.id] = { id: d.id, tipo: d.tipo, x: p.x, y: p.y, el: el, roto: false };
  }

  /* ---------- cristales sobre los edificios ---------- */
  var cristales = {};
  function mostrarCristal(id, animado) {
    if (cristales[id]) return;
    var e = EDIF[id], el = document.createElement('div');
    el.className = 'cristal-edif' + (animado ? ' nace' : ''); el.setAttribute('data-id', id); el.setAttribute('aria-label', 'Cristal de energía sobre ' + e.nombre);
    el.style.left = pct(e.cx, AN); el.style.top = pct(e.cy + 0.23 * e.w - e.w * 0.98, AL); el.style.width = pct(46, AN);
    capa.appendChild(el); cristales[id] = el;
  }
  function energizar(id) {
    var h = H(); if (h.energizados.indexOf(id) >= 0) return;
    h.energizados.push(id); Almacen.guardar();
    mostrarCristal(id, true);
    var e = EDIF[id], yTop = e.cy + 0.23 * e.w - e.w * 0.98;
    fx.estallido(e.cx, yTop, '#7ff5ff', 34); fx.onda(e.cx, e.cy + 0.23 * e.w, 90, 0.9, '#7ff5ff', 3);
    Sonidos.efecto('carga', cfg());
    if (h.energizados.length >= 6) setTimeout(seisListos, 1100);
    else fx.melo('¡Energizaste ' + e.nombre + '! Faltan ' + (6 - h.energizados.length) + '.');
  }
  function seisListos() {
    var h = H(); if (h.bomba !== 'no') return;
    h.bomba = 'cargada'; Almacen.guardar(); refrescarSprite(); botonBomba();
    fx.completar('energia', null, { icono: '⚡', titulo: '¡Los 6 edificios tienen energía!', texto: 'La torre central ya está lista. Pero algo cambió: el cristal de tu carro se convirtió en una bomba. ¿Qué harás con ella?' });
    if (window.Torre) Torre.actualizar();
  }

  /* ---------- la bomba ---------- */
  var botonQuitar = null;
  function botonBomba() {
    var h = H();
    if (h.bomba !== 'cargada') { if (botonQuitar) { botonQuitar.remove(); botonQuitar = null; } return; }
    if (botonQuitar) return;
    botonQuitar = document.createElement('button'); botonQuitar.type = 'button'; botonQuitar.className = 'car-boton';
    botonQuitar.innerHTML = '✖ Quitar bomba'; botonQuitar.setAttribute('aria-label', 'Quitar la bomba del carro');
    botonQuitar.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    botonQuitar.addEventListener('click', function () {
      fx.confirmar({ icono: '💣', titulo: '¿Quitar la bomba?', texto: 'Si la quitas, el cristal vuelve a tu carro y la torre se podrá encender de forma tranquila.', si: 'Quitarla', no: 'Dejarla' }, function () {
        var hh = H(); hh.bomba = 'descartada'; Almacen.guardar(); refrescarSprite(); botonBomba();
        fx.melo('Quitaste la bomba. El cristal volvió al carro.'); Sonidos.efecto('carga', cfg()); if (window.Torre) Torre.actualizar();
      });
    });
    capa.appendChild(botonQuitar);
  }
  function armar(inmediato) {
    var h = H(); h.bomba = 'armada'; car.fijo = true; car.camino = []; Almacen.guardar();
    car.n = red.pad; car.sig = null; posV(car, 0); car.el.classList.remove('lleva');
    function caer() {
      var b = document.createElement('div'); b.className = 'bomba-suelta' + (inmediato ? ' quieta' : ''); b.style.left = pct(car.x + 6, AN); b.style.top = pct(car.y + 10, AL); b.style.width = pct(34, AN);
      b.innerHTML = '<img alt="" src="assets/ciudad/bomba.webp"><i class="piloto"></i>'; capa.appendChild(b); car.bomba = b;
      if (!inmediato) { Sonidos.efecto('barrera', cfg()); fx.estallido(car.x + 6, car.y + 14, '#ffd27a', 18); }
    }
    car.el.classList.add('volcado');
    if (inmediato) caer(); else { setTimeout(caer, 700); fx.melo('¡La bomba quedó lista! Ahora deja todos los carros pegados en fila detrás de ella.'); }
    botonBomba(); if (window.Torre) Torre.actualizar();
  }
  // ¿están todos los carros unidos en cadena con el de la bomba?
  function cadena() {
    var h = H(); if (h.bomba !== 'armada' || !car) return { lista: false, enlaces: [] };
    var coches = Object.keys(veh).map(function (k) { return veh[k]; }).filter(function (o) { return o !== car && !o.roto; });
    var nodos = [car].concat(coches), vistos = [true], cola = [0], enlaces = [];
    for (var i = 1; i < nodos.length; i++) vistos.push(false);
    while (cola.length) {
      var u = cola.shift();
      for (var j = 0; j < nodos.length; j++) if (!vistos[j] && Math.hypot(nodos[u].x - nodos[j].x, nodos[u].y - nodos[j].y) < DIST_VEH + 24) { vistos[j] = true; cola.push(j); enlaces.push([nodos[u], nodos[j]]); }
    }
    return { lista: vistos.every(function (v) { return v; }), enlaces: enlaces };
  }

  /* ---------- explosión en cadena (la dispara la torre) ---------- */
  function detonar(alTerminar) {
    var coches = Object.keys(veh).map(function (k) { return veh[k]; }).filter(function (o) { return o !== car && !o.roto; }).sort(function (a, b) { return Math.hypot(a.x - 672, a.y - 430) - Math.hypot(b.x - 672, b.y - 430); });
    var fijos = Object.keys(obst).map(function (k) { return obst[k]; }).filter(function (o) { return !o.roto; });
    function romper(o, grande) {
      o.roto = true; o.el.classList.add('rompe');
      fx.bola(o.x, o.y - 8, grande ? 52 : 34, 0.8, '#ffb347'); fx.onda(o.x, o.y, grande ? 120 : 70, 0.7, '#ffd27a', 3);
      fx.estallido(o.x, o.y - 6, grande ? '#ffdf9a' : (o.tipo === 'coche' || o.tipo === 'principal' ? '#ff9a5a' : '#b08a5a'), grande ? 36 : 22);
      Sonidos.efecto('explosion', cfg()); if (o.hit) o.hit.style.display = 'none'; setTimeout(function () { o.el.remove(); if (o.hit) o.hit.remove(); }, 500);
    }
    var t = 0;
    coches.forEach(function (o, i) {
      t = 450 * (i + 1);
      setTimeout(function () { romper(o); fijos.forEach(function (q) { if (!q.roto && Math.hypot(q.x - o.x, q.y - o.y) < 130) setTimeout(function () { romper(q); }, 120); }); }, t);
    });
    setTimeout(function () { fijos.forEach(function (q, i) { if (!q.roto) setTimeout(function () { romper(q); }, 90 * i); }); }, t + 250);
    setTimeout(function () {
      var x = car.x, y = car.y;
      if (car.bomba) car.bomba.remove(); car.el.style.display = 'none'; car.hit.style.display = 'none';
      fx.destello('#fffbe0', 1800); fx.temblor(1900); if (window.Explosion) { Explosion.hongo(x, y); setTimeout(Explosion.vidrio, 350); }
      fx.bola(x, y, 190, 1.8, '#fff0b0'); fx.bola(x, y, 120, 1.4, '#ffb347');
      fx.onda(x, y, 620, 1.7, '#fffbe0', 8); fx.onda(x, y, 900, 2.3, '#ffd27a', 5); fx.onda(x, y, 1250, 3, '#ff9a5a', 3);
      fx.estallido(x, y, '#ffe9a0', 120); fx.estallido(x, y, '#ff9a5a', 80);
      Sonidos.efecto('gran', cfg());
      setTimeout(function () { alTerminar && alTerminar(x, y); }, 1700);
    }, t + 900 + fijos.length * 90);
    var h = H(); h.objetos = false; h.pos = {}; Almacen.guardar();
  }

  /* ---------- detrás de los edificios: se ve solo la silueta resaltada; al seleccionarlo pasa al frente ---------- */
  function rectasEdificios() {
    var cr = ciudad.getBoundingClientRect(), out = [];
    var imgs = document.querySelectorAll('#escena .ficha img, #nucleo img.torre, #nucleo img.cuerpo');
    for (var i = 0; i < imgs.length; i++) {
      var im = imgs[i];
      if (im.closest('#nucleo') && parseFloat(getComputedStyle(im).opacity) < 0.5) continue;
      var r = im.getBoundingClientRect(); if (!r.width) continue;
      out.push({ img: im, x0: (r.left - cr.left) / cr.width * AN, x1: (r.right - cr.left) / cr.width * AN, y0: (r.top - cr.top) / cr.height * AL, y1: (r.bottom - cr.top) / cr.height * AL });
    }
    return out;
  }
  function estaDetras(o, rs) {
    for (var i = 0; i < rs.length; i++) {
      var b = rs[i], h = b.y1 - b.y0, w = b.x1 - b.x0;
      if (o.x > b.x0 + w * 0.04 && o.x < b.x1 - w * 0.04 && o.y > b.y0 + h * 0.12 && o.y < b.y1 - h * 0.15) return true;
    }
    return false;
  }
  function tira(spr) { if (!tiras[spr]) { var i = new Image(); i.src = 'assets/ciudad/' + spr + '.webp'; tiras[spr] = i; } return tiras[spr]; }
  function medirSil() {
    if (!cvSil) return; var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cvSil.width = Math.round((cvSil.clientWidth || 1) * dpr); cvSil.height = Math.round((cvSil.clientHeight || 1) * dpr); escSil = (cvSil.clientWidth || 1) / AN * dpr;
    fondoSil = document.createElement('canvas'); fondoSil.width = cvSil.width; fondoSil.height = cvSil.height;
  }
  function actualizarCapas() {
    if (!cvSil) return;
    var rs = rectasEdificios(), detras = [], todos = Object.keys(veh).map(function (k) { return veh[k]; }).concat(Object.keys(obst).map(function (k) { return obst[k]; }));
    todos.forEach(function (o) {
      if (o.roto) return;
      var atras = o !== ctl && estaDetras(o, rs), destino = atras ? capaAtras : capa;
      if (o.el.parentNode !== destino) destino.appendChild(o.el);
      o.atras = atras; if (atras) detras.push(o);
    });
    cxSil.setTransform(1, 0, 0, 1, 0, 0); cxSil.clearRect(0, 0, cvSil.width, cvSil.height);
    if (!detras.length) return;
    var f = fondoSil.getContext('2d'); f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, fondoSil.width, fondoSil.height);
    detras.forEach(function (o) {
      var tmp = document.createElement('canvas'), tw = Math.max(2, Math.round(62 * escSil)), tx = tmp.getContext('2d');
      if (o.tipo === 'coche' || o.tipo === 'principal') {
        var im = tira(o.spr); if (!im.complete || !im.naturalWidth) return;
        tmp.width = tmp.height = tw; tx.drawImage(im, (o.frame || 0) * 128, 0, 128, 128, 0, 0, tw, tw);
        f.globalAlpha = 1; var dx = (o.x - 31) * escSil, dy = (o.y - 31 - 6.8) * escSil;
        tx.globalCompositeOperation = 'source-in'; tx.fillStyle = '#7ff5ff'; tx.fillRect(0, 0, tw, tw); f.drawImage(tmp, dx, dy);
      } else {
        var ie = o.el.querySelector('img'); if (!ie || !ie.complete) return;
        var r = o.el.getBoundingClientRect(), cr = ciudad.getBoundingClientRect(), k = escSil / (cr.width / AN);
        tmp.width = Math.max(2, Math.round(r.width * k)); tmp.height = Math.max(2, Math.round(r.height * k)); tx.drawImage(ie, 0, 0, tmp.width, tmp.height);
        tx.globalCompositeOperation = 'source-in'; tx.fillStyle = '#ffd27a'; tx.fillRect(0, 0, tmp.width, tmp.height);
        f.drawImage(tmp, (r.left - cr.left) * k, (r.top - cr.top) * k);
      }
    });
    // solo se ve donde el edificio los tapa
    f.globalCompositeOperation = 'destination-in';
    var cr2 = ciudad.getBoundingClientRect(), kk = escSil / (cr2.width / AN);
    var mask = document.createElement('canvas'); mask.width = fondoSil.width; mask.height = fondoSil.height; var mx = mask.getContext('2d');
    rs.forEach(function (b) { mx.drawImage(b.img, b.x0 * escSil, b.y0 * escSil, (b.x1 - b.x0) * escSil, (b.y1 - b.y0) * escSil); });
    f.drawImage(mask, 0, 0); f.globalCompositeOperation = 'source-over';
    // contorno luminoso (la silueta engrosada menos la silueta) con un relleno muy tenue
    var ar = document.createElement('canvas'); ar.width = fondoSil.width; ar.height = fondoSil.height; var ax = ar.getContext('2d'), g = Math.max(1.4, 1.8 * escSil);
    [[g, 0], [-g, 0], [0, g], [0, -g], [g, g], [-g, -g], [g, -g], [-g, g]].forEach(function (d) { ax.drawImage(fondoSil, d[0], d[1]); });
    ax.globalCompositeOperation = 'destination-out'; ax.drawImage(fondoSil, 0, 0);
    cxSil.globalAlpha = 0.2; cxSil.drawImage(fondoSil, 0, 0);
    cxSil.shadowColor = '#7ff5ff'; cxSil.shadowBlur = 8 * escSil; cxSil.globalAlpha = 1; cxSil.drawImage(ar, 0, 0); cxSil.shadowBlur = 0; cxSil.globalAlpha = 1;
  }

  /* ---------- bucle ---------- */
  function bucle(t) {
    if (!activo) return;
    var pant = $('#pantalla-algoritmos');
    if (!pant || pant.hidden) { activo = false; return; }
    var dt = Math.min(0.05, Math.max(0.001, (t - ultimo) / 1000)); ultimo = t;
    Object.keys(veh).forEach(function (k) { moverV(veh[k], dt); });
    actualizarCapas();
    if (car && botonQuitar) { botonQuitar.style.left = pct(car.x, AN); botonQuitar.style.top = pct(car.y - 40, AL); }
    var c = cadena(), h = H(), s = '';
    c.enlaces.forEach(function (e) { s += '<line x1="' + e[0].x.toFixed(0) + '" y1="' + e[0].y.toFixed(0) + '" x2="' + e[1].x.toFixed(0) + '" y2="' + e[1].y.toFixed(0) + '"/>'; });
    if (s !== clasesCad) { lineas.innerHTML = s; clasesCad = s; }
    if (c.lista !== h.cadenaLista && h.bomba === 'armada') {
      h.cadenaLista = c.lista; Almacen.guardar();
      if (c.lista) { fx.melo('¡Cadena lista! Todos los carros están unidos. La torre puede disparar.'); Sonidos.efecto('carga', cfg()); }
      if (window.Torre) Torre.actualizar();
    }
    requestAnimationFrame(bucle);
  }
  function despertar() { if (activo) return; activo = true; ultimo = performance.now(); requestAnimationFrame(bucle); }

  /* ---------- montaje ---------- */
  function limpiar() {
    Object.keys(veh).forEach(function (k) { veh[k].el.remove(); veh[k].hit.remove(); if (veh[k].bomba) veh[k].bomba.remove(); }); veh = {}; car = null; ctl = null;
    Object.keys(obst).forEach(function (k) { obst[k].el.remove(); }); obst = {};
    Object.keys(cristales).forEach(function (k) { cristales[k].remove(); }); cristales = {};
    if (botonQuitar) { botonQuitar.remove(); botonQuitar = null; }
  }
  function nodoInicial(d) { return d.ang !== undefined ? red.anillo[d.ang] : nodoCerca(d.x, d.y); }
  function montar() {
    var h = H(); limpiar();
    var pos = h.pos || {};
    if (h.objetos !== false) {
      OBSTACULOS.forEach(crearObstaculo);
      INICIO.forEach(function (d) { var p = pos[d.id]; crearVehiculo(d.id, 'coche', p ? nodoCerca(p[0], p[1]) : nodoInicial(d)); });
    }
    var pp = pos.principal; car = crearVehiculo('principal', 'principal', pp ? nodoCerca(pp[0], pp[1]) : red.inicio);
    refrescarSprite();
    if (h.objetos === false) { car.el.style.display = 'none'; car.hit.style.display = 'none'; car.fijo = true; }
    h.energizados.forEach(function (id) { mostrarCristal(id, false); });
    if (h.bomba === 'armada' && h.objetos !== false) armar(true);
    botonBomba();
  }
  window.Carros = {
    iniciar: function () {
      ciudad = $('#ciudad'); capa = $('#carrosCapa'); capaAtras = $('#carrosAtras'); lineas = $('#carrosLineas'); fx = Retos.fx;
      cvSil = document.createElement('canvas'); cvSil.id = 'siluetasCanvas'; cvSil.setAttribute('aria-hidden', 'true'); capa.insertBefore(cvSil, capa.firstChild); cxSil = cvSil.getContext('2d'); medirSil();
      if (window.ResizeObserver) new ResizeObserver(medirSil).observe(cvSil); else window.addEventListener('resize', medirSil);
      construirRed(); montar();
      document.addEventListener('pointermove', mueve); document.addEventListener('pointerup', suelta); document.addEventListener('pointercancel', suelta);
      window.__carros = { red: red, vehiculos: function () { return veh; }, obstaculos: function () { return obst; }, car: function () { return car; }, EDIF: EDIF, nodoCerca: nodoCerca, cadena: cadena, pad: function () { return red.pad; },
        bloqueadosPara: bloqueadosPara, ramas: red.ramas, frameDe: frameDe,
        // para pruebas: lleva un vehículo hacia un punto de la imagen como si se arrastrara hasta allí
        ir: function (id, x, y, radio) { var v = veh[id]; planear(v, { x: x, y: y }, radio, true); }, rumbo: rumboNodo };
    },
    actualizar: function () {
      if (!ciudad) return;
      var h = H();
      if (!car || (h.objetos === false) !== (car.el.style.display === 'none') || Object.keys(cristales).length !== h.energizados.length || (h.bomba === 'armada') !== !!(car && car.bomba) || (h.bomba === 'no' && car.spr !== 'carrito')) montar();
      else { refrescarSprite(); botonBomba(); }
      if (sinConsejo && h.energizados.length === 0 && h.objetos !== false) { sinConsejo = false; setTimeout(function () { fx.melo('Lleva el carro de mina con cristal a cada edificio por las calles. Mueve los otros carros a las bahías sin salida para dejarle paso.'); }, 1200); }
      despertar();
    },
    // deja listo un escenario para el panel de pruebas
    preparar: function (n) {
      var h = H();
      if (n === 'cadena') {
        var nodos = red.ramas.cima.nodos, pos = {}, ids = ['rojo', 'azul', 'morado', 'verde', 'naranja'];
        for (var i = 0, k = nodos.length - 1 - 7; i < ids.length; i++, k -= 7) pos[ids[i]] = [Math.round(red.n[nodos[k]].x), Math.round(red.n[nodos[k]].y)];
        h.energizados = Object.keys(EDIF); h.bomba = 'armada'; h.objetos = true; h.pos = pos; h.cadenaLista = false; Almacen.estado.retos.energia = true;
      } else if (n === 'inicio') { h.energizados = []; h.bomba = 'no'; h.objetos = true; h.pos = {}; h.cadenaLista = false; }
      Almacen.guardar();
    },
    arrastrando: function () { return !!ctl; },
    detonar: detonar,
    pad: function () { return { x: red.n[red.pad].x, y: red.n[red.pad].y }; }
  };
})();
