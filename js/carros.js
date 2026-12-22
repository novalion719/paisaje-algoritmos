/* El puzle de los carros: energizar los 6 edificios.
   - El carro con cristal sale de la calle del Libro y se lleva (clic sostenido) por las vías hasta cada edificio.
   - Los demás carros (mismo modelo, otros colores) y los obstáculos (cajas, bloques, vallas) tapan las vías:
     se arrastran con clic sostenido para despejar el camino. Siempre quedan por encima de los edificios.
   - Cada edificio alcanzado recibe un cristal flotante que gira. Con los 6, el cristal del carro se cambia por una bomba.
   - La bomba se puede quitar (camino tranquilo) o llevar a la carretera de arriba, donde el carro se voltea y la bomba parpadea;
     entonces hay que unir todos los carros en cadena con el de la bomba al final.
   Medidas en píxeles de la imagen de fondo (1344 x 756). */
(function () {
  'use strict';
  var AN = 1344, AL = 756, ELEV = Math.sin(50 * Math.PI / 180);
  var ciudad = null, capa = null, lineas = null, fx = null, activo = false, ultimo = 0, sinConsejo = true;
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
    { id: 'sur', ang: 90, pts: [[672, 520], [672, 600], [672, 650]] },
    { id: 'receta', desde: 'sur', en: [672, 640], pts: [[640, 650], [612, 660]] },
    { id: 'arbol', desde: 'sur', en: [672, 640], pts: [[704, 650], [740, 660]] },
    { id: 'cima', ang: 240, pts: [[552, 312], [524, 268], [530, 224], [562, 186], [612, 160], [672, 150]] }
  ];
  // Carros y obstáculos que tapan las vías al empezar
  var INICIO = [
    { id: 'rojo', tipo: 'coche', x: 522, y: 400 }, { id: 'azul', tipo: 'coche', x: 672, y: 466 }, { id: 'morado', tipo: 'coche', x: 672, y: 334 },
    { id: 'verde', tipo: 'coche', x: 722, y: 655 }, { id: 'naranja', tipo: 'coche', x: 940, y: 322 },
    { id: 'caja1', tipo: 'caja', x: 410, y: 320 }, { id: 'bloque1', tipo: 'bloque', x: 945, y: 472 }, { id: 'valla1', tipo: 'valla', x: 672, y: 575 },
    { id: 'caja2', tipo: 'caja', x: 524, y: 268 }, { id: 'bloque2', tipo: 'bloque', x: 870, y: 332 }
  ];
  var TIPO = { coche: { r: 26, ancho: 62 }, caja: { r: 22, ancho: 46, img: 'obs-caja' }, bloque: { r: 22, ancho: 40, img: 'obs-bloque' }, valla: { r: 28, ancho: 60, img: 'obs-valla' } };

  var red = { n: [], ady: [], ramas: {}, fin: {}, inicio: 0, pad: 0, anillo: [] };
  var objs = {}, car = null, arrastre = null, clasesCad = null;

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

  /* ---------- objetos (carros y obstáculos) ---------- */
  function frameDe(dx, dy) { var ang = Math.atan2(-dy / ELEV, dx) * 180 / Math.PI; return Math.round(((ang % 360) + 360) % 360 / 15) % 24; }
  function ponerFrame(el, f) { el.style.backgroundPosition = (f / 23 * 100) + '% 0'; el._f = f; }
  function posicionar(o) { o.el.style.left = pct(o.x, AN); o.el.style.top = pct(o.y, AL); }
  function rumboLocal(x, y) {
    var i = nodoCerca(x, y), v = red.ady[i];
    if (v.length < 2) return 0;
    var a = red.n[v[0]], b = red.n[v[1]]; return frameDe(b.x - a.x, b.y - a.y);
  }
  function crearObjeto(d) {
    var t = TIPO[d.tipo], el = document.createElement('div');
    el.className = 'car-obj ' + d.tipo; el.setAttribute('data-id', d.id); el.style.width = pct(t.ancho, AN);
    if (d.tipo === 'coche') { el.style.backgroundImage = 'url(assets/ciudad/coche-' + d.id + '.webp)'; }
    else { el.innerHTML = '<img alt="" src="assets/ciudad/' + t.img + '.webp">'; }
    el.setAttribute('aria-label', d.tipo === 'coche' ? 'Carro ' + d.id + ': arrástralo' : 'Obstáculo: arrástralo');
    var p = H().pos && H().pos[d.id];
    var o = { id: d.id, tipo: d.tipo, x: p ? p[0] : d.x, y: p ? p[1] : d.y, r: t.r, el: el, inicio: [d.x, d.y], roto: false };
    if (d.tipo === 'coche') ponerFrame(el, p && p[2] !== undefined ? p[2] : rumboLocal(d.x, d.y));
    posicionar(o); capa.appendChild(el); objs[d.id] = o;
    el.addEventListener('pointerdown', function (e) { empezar(e, o); });
    return o;
  }
  function crearCarroPrincipal() {
    var el = document.createElement('div');
    el.className = 'car-obj coche principal'; el.style.width = pct(62, AN); el.setAttribute('data-id', 'principal');
    el.setAttribute('aria-label', 'Carro con cristal: arrástralo por las vías hasta cada edificio');
    capa.appendChild(el);
    var p = H().pos && H().pos.principal, n = p ? nodoCerca(p[0], p[1]) : red.inicio;
    car = { n: n, sig: null, rec: 0, dist: 0, x: red.n[n].x, y: red.n[n].y, ang: null, el: el, ctl: false, puntero: null, camino: [], fijo: false, frame: -1, tipo: '' };
    el.addEventListener('pointerdown', function (e) { if (car.fijo) return; e.preventDefault(); car.ctl = true; car.puntero = aBase(e); planear(); el.classList.add('lleva'); try { el.setPointerCapture(e.pointerId); } catch (er) {} });
    refrescarSprite(); posCar(0);
  }
  function refrescarSprite() {
    var b = H().bomba, spr = (b === 'cargada' || b === 'armada') ? 'coche-bomba' : 'carrito';
    if (car.tipo !== spr) { car.tipo = spr; car.el.style.backgroundImage = 'url(assets/ciudad/' + spr + '.webp)'; car.frame = -1; }
  }
  function aBase(e) { var r = ciudad.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * AN, y: (e.clientY - r.top) / r.height * AL }; }

  /* ---------- arrastrar carros y obstáculos ---------- */
  function permitido(x, y) {
    if (x < 14 || x > AN - 14 || y < 24 || y > AL - 14) return false;
    if (Math.pow((x - 672) / 118, 2) + Math.pow((y - 410) / 50, 2) < 1) return false;         // la plaza de la torre
    return !Object.keys(EDIF).some(function (id) { var e = EDIF[id]; return Math.hypot(x - e.cx, (y - (e.cy + 8)) * 1.25) < e.w * 0.46; });
  }
  function empezar(e, o) {
    if (arrastre || o.roto) return;
    e.preventDefault();
    var p = aBase(e);
    arrastre = { o: o, dx: o.x - p.x, dy: o.y - p.y, ox: o.x, oy: o.y };
    o.el.classList.add('lleva'); try { o.el.setPointerCapture(e.pointerId); } catch (er) {}
    Sonidos.efecto('semilla', cfg());
  }
  function mover(e) {
    if (car && car.ctl) { car.puntero = aBase(e); planear(); }
    if (!arrastre) return;
    var p = aBase(e), o = arrastre.o;
    o.x = Math.max(8, Math.min(AN - 8, p.x + arrastre.dx)); o.y = Math.max(8, Math.min(AL - 8, p.y + arrastre.dy)); posicionar(o);
  }
  function soltar() {
    if (car && car.ctl) { car.ctl = false; car.puntero = null; car.camino = []; car.el.classList.remove('lleva'); }
    if (!arrastre) return;
    var a = arrastre, o = a.o; arrastre = null; o.el.classList.remove('lleva');
    if (!permitido(o.x, o.y)) { o.x = a.ox; o.y = a.oy; posicionar(o); }
    guardarPos(o);
  }
  function guardarPos(o) {
    var h = H(); h.pos = h.pos || {};
    h.pos[o.id] = o.tipo === 'coche' ? [Math.round(o.x), Math.round(o.y), o.el._f] : [Math.round(o.x), Math.round(o.y)];
    Almacen.guardar();
  }

  /* ---------- carro con cristal: se mueve por las vías ---------- */
  function bloqueados() {
    var bl = new Uint8Array(red.n.length), lista = Object.keys(objs).map(function (k) { return objs[k]; }).filter(function (o) { return !o.roto && !o.suelto; });
    for (var i = 0; i < red.n.length; i++) {
      var p = red.n[i];
      for (var k = 0; k < lista.length; k++) { if (Math.hypot(p.x - lista[k].x, p.y - lista[k].y) < lista[k].r) { bl[i] = 1; break; } }
    }
    return bl;
  }
  function planear() {
    car.camino = [];
    if (!car.ctl || !car.puntero) return;
    var bl = bloqueados(), prev = {}, cola = [car.n], mejor = null, md = 1e9, p = car.puntero;
    prev[car.n] = -1;
    while (cola.length) {
      var u = cola.shift(), d = Math.pow(red.n[u].x - p.x, 2) + Math.pow(red.n[u].y - p.y, 2);
      if (d < md) { md = d; mejor = u; }
      for (var i = 0; i < red.ady[u].length; i++) { var v = red.ady[u][i]; if (prev[v] === undefined && !bl[v]) { prev[v] = u; cola.push(v); } }
    }
    if (mejor === null || md > 75 * 75) return;
    var c = [], k = mejor;
    while (k !== car.n) { c.unshift(k); k = prev[k]; }
    car.camino = c;
  }
  function posCar(dt) {
    var a = red.n[car.n], x = a.x, y = a.y, obj = null;
    if (car.sig !== null) {
      var b = red.n[car.sig], k = car.dist ? car.rec / car.dist : 0; x = a.x + (b.x - a.x) * k; y = a.y + (b.y - a.y) * k;
      obj = Math.atan2(-(b.y - a.y) / ELEV, b.x - a.x) * 180 / Math.PI;
    }
    if (obj !== null) { if (car.ang === null || !dt) car.ang = obj; else { var d = ((obj - car.ang + 540) % 360) - 180; car.ang += d * Math.min(1, dt * 9); } }
    var f = Math.round((((car.ang || 0) % 360) + 360) % 360 / 15) % 24;
    if (f !== car.frame) { car.frame = f; ponerFrame(car.el, f); }
    car.x = x; car.y = y; car.el.style.left = pct(x, AN); car.el.style.top = pct(y, AL);
  }
  function moverCar(dt) {
    if (car.fijo) return;
    var v = 330 * dt, guardia = 40;
    while (v > 0 && guardia-- > 0) {
      if (car.sig === null) {
        if (!car.camino.length) break;
        var s = car.camino.shift(), bl = bloqueados();
        if (bl[s]) { car.camino = []; break; }
        car.sig = s; car.dist = dist(car.n, s); car.rec = 0;
      }
      var falta = car.dist - car.rec;
      if (v >= falta) { v -= falta; car.n = car.sig; car.sig = null; llegar(car.n); if (car.fijo) break; }
      else { car.rec += v; v = 0; }
    }
    posCar(dt);
  }
  function llegar(n) {
    var ed = red.fin[n], h = H();
    if (ed && h.energizados.indexOf(ed) < 0 && h.bomba !== 'armada') energizar(ed);
    if (n === red.pad && h.bomba === 'cargada') armar();
    h.pos = h.pos || {}; h.pos.principal = [Math.round(red.n[n].x), Math.round(red.n[n].y)];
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
    var h = H(); h.bomba = 'armada'; car.fijo = true; car.ctl = false; car.camino = []; Almacen.guardar();
    car.n = red.pad; car.sig = null; posCar(0); ponerFrame(car.el, 6); car.frame = 6;
    car.el.classList.remove('lleva');
    function caer() {
      var b = document.createElement('div'); b.className = 'bomba-suelta' + (inmediato ? ' quieta' : ''); b.style.left = pct(car.x + 6, AN); b.style.top = pct(car.y + 10, AL); b.style.width = pct(34, AN);
      b.innerHTML = '<img alt="" src="assets/ciudad/bomba.webp"><i class="piloto"></i>'; capa.appendChild(b); car.bomba = b;
      if (!inmediato) { Sonidos.efecto('barrera', cfg()); fx.estallido(car.x + 6, car.y + 14, '#ffd27a', 18); }
    }
    car.el.classList.add('volcado');
    if (inmediato) { caer(); } else { setTimeout(caer, 700); fx.melo('¡La bomba quedó lista! Ahora une todos los carros en cadena, pegados al de la bomba.'); }
    botonBomba(); if (window.Torre) Torre.actualizar();
  }
  // ¿están todos los carros unidos en cadena con el de la bomba?
  function cadena() {
    var h = H(); if (h.bomba !== 'armada') return { lista: false, enlaces: [] };
    var coches = Object.keys(objs).map(function (k) { return objs[k]; }).filter(function (o) { return o.tipo === 'coche' && !o.roto; });
    var nodos = [{ x: car.x, y: car.y, raiz: true }].concat(coches), vistos = [true], cola = [0], enlaces = [];
    for (var i = 1; i < nodos.length; i++) vistos.push(false);
    while (cola.length) {
      var u = cola.shift();
      for (var j = 0; j < nodos.length; j++) {
        if (!vistos[j] && Math.hypot(nodos[u].x - nodos[j].x, nodos[u].y - nodos[j].y) < 62) { vistos[j] = true; cola.push(j); enlaces.push([nodos[u], nodos[j]]); }
      }
    }
    return { lista: vistos.every(function (v) { return v; }), enlaces: enlaces };
  }
  function acoplar(o) {
    // al soltar un carro cerca de la cadena, se pega a ella
    if (H().bomba !== 'armada' || o.tipo !== 'coche') return;
    var otros = [{ x: car.x, y: car.y }].concat(Object.keys(objs).map(function (k) { return objs[k]; }).filter(function (q) { return q !== o && q.tipo === 'coche' && !q.roto; })), mejor = null, md = 1e9;
    otros.forEach(function (q) { var d = Math.hypot(o.x - q.x, o.y - q.y); if (d < md) { md = d; mejor = q; } });
    if (mejor && md < 120 && md > 0.5) {
      var dx = (o.x - mejor.x) / md, dy = (o.y - mejor.y) / md;
      o.x = mejor.x + dx * 44; o.y = mejor.y + dy * 44; posicionar(o);
      ponerFrame(o.el, frameDe(dx, dy)); guardarPos(o);
    }
  }

  /* ---------- explosión en cadena (la dispara la torre) ---------- */
  function detonar(alTerminar) {
    var lista = Object.keys(objs).map(function (k) { return objs[k]; }).filter(function (o) { return !o.roto; });
    var coches = lista.filter(function (o) { return o.tipo === 'coche'; }).sort(function (a, b) { return Math.hypot(a.x - 672, a.y - 430) - Math.hypot(b.x - 672, b.y - 430); });
    var obst = lista.filter(function (o) { return o.tipo !== 'coche'; });
    function romper(o, grande) {
      o.roto = true; o.el.classList.add('rompe');
      fx.bola(o.x, o.y - 8, grande ? 52 : 34, 0.8, '#ffb347'); fx.onda(o.x, o.y, grande ? 120 : 70, 0.7, '#ffd27a', 3);
      fx.estallido(o.x, o.y - 6, grande ? '#ffdf9a' : (o.tipo === 'coche' ? '#ff9a5a' : '#b08a5a'), grande ? 36 : 22);
      Sonidos.efecto('explosion', cfg());
      setTimeout(function () { o.el.remove(); }, 500);
    }
    var t = 0;
    coches.forEach(function (o, i) {
      t = 450 * (i + 1);
      setTimeout(function () {
        romper(o);
        obst.forEach(function (q) { if (!q.roto && Math.hypot(q.x - o.x, q.y - o.y) < 130) setTimeout(function () { romper(q); }, 120); });
      }, t);
    });
    setTimeout(function () { obst.forEach(function (q, i) { if (!q.roto) setTimeout(function () { romper(q); }, 90 * i); }); }, t + 250);
    // el último en explotar es el carro de la bomba: la explosión más grande
    setTimeout(function () {
      var x = car.x, y = car.y;
      if (car.bomba) car.bomba.remove(); car.el.style.display = 'none';
      fx.destello('#fffbe0', 1800); fx.temblor(1900);
      fx.bola(x, y, 190, 1.8, '#fff0b0'); fx.bola(x, y, 120, 1.4, '#ffb347');
      fx.onda(x, y, 620, 1.7, '#fffbe0', 8); fx.onda(x, y, 900, 2.3, '#ffd27a', 5); fx.onda(x, y, 1250, 3, '#ff9a5a', 3);
      fx.estallido(x, y, '#ffe9a0', 120); fx.estallido(x, y, '#ff9a5a', 80);
      Sonidos.efecto('gran', cfg());
      setTimeout(function () { alTerminar && alTerminar(x, y); }, 1700);
    }, t + 900 + obst.length * 90);
    var h = H(); h.objetos = false; h.pos = {}; Almacen.guardar();
  }

  /* ---------- bucle ---------- */
  function bucle(t) {
    if (!activo) return;
    var pant = $('#pantalla-algoritmos');
    if (!pant || pant.hidden) { activo = false; return; }
    var dt = Math.min(0.05, Math.max(0.001, (t - ultimo) / 1000)); ultimo = t;
    if (car) { moverCar(dt); if (botonQuitar) { botonQuitar.style.left = pct(car.x, AN); botonQuitar.style.top = pct(car.y - 38, AL); } }
    var f = Math.floor(t / 110) % 24;
    Object.keys(cristales).forEach(function (k) { cristales[k].style.backgroundPosition = (f / 23 * 100) + '% 0'; });
    // cadena
    var c = cadena(), h = H();
    var s = '';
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

  /* ---------- API ---------- */
  function limpiarObjetos() {
    Object.keys(objs).forEach(function (k) { objs[k].el.remove(); }); objs = {};
    Object.keys(cristales).forEach(function (k) { cristales[k].remove(); }); cristales = {};
    if (car && car.bomba) car.bomba.remove(); if (car) car.el.remove(); car = null;
    if (botonQuitar) { botonQuitar.remove(); botonQuitar = null; }
  }
  function montar() {
    var h = H();
    limpiarObjetos();
    if (h.objetos !== false) INICIO.forEach(crearObjeto);
    crearCarroPrincipal();
    if (h.objetos === false) { car.el.style.display = 'none'; car.fijo = true; }
    h.energizados.forEach(function (id) { mostrarCristal(id, false); });
    if (h.bomba === 'armada' && h.objetos !== false) armar(true);
    botonBomba();
  }
  window.Carros = {
    iniciar: function (a) {
      ciudad = $('#ciudad'); capa = $('#carrosCapa'); lineas = $('#carrosLineas'); fx = Retos.fx;
      construirRed(); montar();
      document.addEventListener('pointermove', mover);
      document.addEventListener('pointerup', function () { var o = arrastre && arrastre.o; soltar(); if (o) { acoplar(o); } });
      document.addEventListener('pointercancel', soltar);
      window.__carros = { red: red, objs: function () { return objs; }, car: function () { return car; }, EDIF: EDIF, nodoCerca: nodoCerca, cadena: cadena, pad: function () { return red.pad; } };
    },
    actualizar: function () {
      if (!ciudad) return;
      if (!car || (H().objetos === false) !== (car.el.style.display === 'none') || Object.keys(cristales).length !== H().energizados.length || (H().bomba === 'armada') !== !!(car && car.bomba) || (H().bomba === 'no' && car.tipo !== 'carrito')) montar();
      else { refrescarSprite(); botonBomba(); }
      if (sinConsejo && H().energizados.length === 0 && H().objetos !== false) { sinConsejo = false; setTimeout(function () { fx.melo('Lleva el carro con cristal a cada edificio. Arrastra los otros carros y obstáculos para despejar las vías.'); }, 1200); }
      despertar();
    },
    detonar: detonar,
    ocultarTodo: function () { limpiarObjetos(); },
    pad: function () { return { x: red.n[red.pad].x, y: red.n[red.pad].y }; }
  };
})();
