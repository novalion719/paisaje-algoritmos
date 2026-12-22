/* Retos del paisaje: tres secretos opcionales dentro de la ciudad (no puntúan).
   Cada uno sigue una regla, así que si te equivocas no pasa nada:
     1. El cielo   – tocar estrella, ovni y globo EN EL ORDEN de la secuencia  -> lluvia de estrellas fugaces
     2. La energía – llevar el carrito por las vías hasta la estación (hay caminos sin salida) -> farolas y vías encendidas
     3. La siembra – arrastrar cada bolsa de semillas a la parcela con su mismo dibujo -> los cultivos florecen
   Con los tres, amanece. Medidas en píxeles de la imagen de fondo (1344 x 756). */
(function () {
  'use strict';
  var AN = 1344, AL = 756;
  var app = null, ciudad = null, capa = null, cv = null, cx = null, rieles = null;
  var dpr = 1, escala = 1, activo = false, ultimo = 0, sprites = {};

  function $(s) { return document.querySelector(s); }
  function cfg() { return Almacen.estado.config; }
  function hecho(id) { return Almacen.estado.retos[id]; }
  function pct(x, y) { return 'left:' + (x / AN * 100) + '%;top:' + (y / AL * 100) + '%;'; }
  function svg(tag, attrs, hijos) {
    var e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    (hijos || []).forEach(function (h) { e.appendChild(h); });
    return e;
  }
  function aBase(ev) {
    var r = ciudad.getBoundingClientRect();
    return { x: (ev.clientX - r.left) / r.width * AN, y: (ev.clientY - r.top) / r.height * AL };
  }
  function melo(t) { if (app && app.melo) app.melo(t); }

  /* ================= Partículas del paisaje (destellos, luciérnagas) ================= */
  var parts = [], lluvia = [], luciernagas = [];
  function sprite(hex) {
    if (sprites[hex]) return sprites[hex];
    var c = document.createElement('canvas'); c.width = c.height = 48;
    var x = c.getContext('2d'), n = parseInt(hex.slice(1), 16), col = ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
    var g = x.createRadialGradient(24, 24, 0, 24, 24, 24);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(' + col + ',.95)'); g.addColorStop(0.6, 'rgba(' + col + ',.35)'); g.addColorStop(1, 'rgba(' + col + ',0)');
    x.fillStyle = g; x.fillRect(0, 0, 48, 48);
    return (sprites[hex] = c);
  }
  // Estallido de chispas que se apagan en unos 3 segundos
  function estallido(x, y, color, n) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.283, v = 20 + Math.random() * 110;
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25, vida: 1.6 + Math.random() * 1.5, edad: 0, r: 0.9 + Math.pow(Math.random(), 2) * 3, c: color, g: 22 });
    }
    despertar();
  }
  function medir() {
    if (!cv) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round((cv.clientWidth || 1) * dpr); cv.height = Math.round((cv.clientHeight || 1) * dpr);
    escala = (cv.clientWidth || 1) / AN * dpr;
  }

  /* ================= 1. EL CIELO =================
     Tres objetos lejanos cruzan el cielo de vez en cuando (estrella fugaz, ovni, globo). No parecen objetivos:
     al tocar cada uno destella y se apaga dejando chispas; con los tres sale una ventana de descubrimiento. */
  var CIELO = {
    estrella: { color: '#fff3c4', nombre: 'una estrella fugaz', dur: 3.4, per: 17, off: 5 },
    ovni:     { color: '#9fffe0', nombre: 'un ovni', ancho: 58, dur: 26, per: 34, off: 9, dir: -1, y0: 64 },
    globo:    { color: '#ffb08a', nombre: 'un globo', ancho: 30, dur: 46, per: 56, off: 16, dir: 1, y0: 114 }
  };
  var cielo = { objs: {} };
  function azar(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function crearCielo() {
    Object.keys(CIELO).forEach(function (id) {
      var o = CIELO[id], b = document.createElement('button');
      b.type = 'button'; b.className = 'ret-cielo ret-' + id; b.setAttribute('aria-label', 'Algo en el cielo: ' + o.nombre);
      b.style.display = 'none';
      if (id === 'estrella') b.style.width = (78 / AN * 100) + '%';
      else {
        b.style.width = ((o.ancho + 34) / AN * 100) + '%';
        b.innerHTML = '<img alt="" src="assets/ciudad/' + id + '.webp" style="width:' + (o.ancho / (o.ancho + 34) * 100) + '%">';
      }
      b.addEventListener('click', function () { tocarCielo(id); });
      capa.appendChild(b);
      cielo.objs[id] = { el: b, quitado: false, x: 0, y: 0, vx: 0, fijo: null, apagando: 0 };
    });
  }
  function moverCielo(t, dt) {
    Object.keys(cielo.objs).forEach(function (id) {
      var ob = cielo.objs[id], o = CIELO[id], x, y, u, ciclo;
      if (ob.quitado) return;
      var seg = (t / 1000) + o.off;
      ciclo = Math.floor(seg / o.per); u = (seg - ciclo * o.per) / o.dur;
      if (ob.fijo) { x = ob.fijo[0]; y = ob.fijo[1]; u = 0.5; }
      else if (u < 0 || u > 1) { if (!ob.apagando) ob.el.style.display = 'none'; return; }
      else if (id === 'estrella') {
        // trayectoria diagonal distinta en cada pasada
        var sentido = azar(ciclo) < 0.5 ? 1 : -1, x0 = sentido > 0 ? 80 + azar(ciclo + 1) * 500 : 1260 - azar(ciclo + 1) * 500, y0 = 6 + azar(ciclo + 2) * 30;
        x = x0 + sentido * u * 520; y = y0 + u * (60 + azar(ciclo + 3) * 40);
      } else if (id === 'ovni') {
        // flota, se desvía y se detiene un momento, como algo que vigila
        var avance = u < 0.42 ? u * 0.9 : (u < 0.55 ? 0.378 + (u - 0.42) * 0.12 : 0.394 + (u - 0.55) * 1.35);
        x = AN + 40 - Math.min(1, avance) * (AN + 80) + 38 * Math.sin(u * 6.5); y = o.y0 + 15 * Math.sin(u * 10) + 8 * Math.sin(u * 23);
      } else {
        x = -20 + u * (AN + 40); y = o.y0 + 6 * Math.sin(u * 22) - 10 * Math.sin(u * 3.1);
      }
      ob.vx = dt ? (x - ob.x) / dt : 0; ob.x = x; ob.y = y;
      ob.el.style.display = '';
      ob.el.style.left = (x / AN * 100) + '%'; ob.el.style.top = (y / AL * 100) + '%';
      if (id === 'ovni') ob.el.style.rotate = Math.max(-9, Math.min(9, ob.vx * 0.05)) + 'deg';
      if (id === 'estrella' && cfg().animaciones) {
        // cabeza brillante y cola de chispas
        parts.push({ x: x, y: y, vx: 0, vy: 0, vida: 0.06, edad: 0, r: 3.6, c: '#ffffff', g: 0 });
        for (var k = 0; k < 3; k++) parts.push({ x: x - (Math.random() - 0.5) * 3, y: y + (Math.random() - 0.5) * 3, vx: (Math.random() - 0.5) * 14, vy: 6 + Math.random() * 12, vida: 0.7 + Math.random() * 0.6, edad: 0, r: 0.8 + Math.random() * 1.9, c: Math.random() < 0.5 ? '#fff3c4' : '#a8d4ff', g: 0 });
      }
    });
    // el objeto tocado se apaga durante unos 3 segundos soltando chispas
    Object.keys(cielo.objs).forEach(function (id) {
      var ob = cielo.objs[id];
      if (!ob.apagando) return;
      var ms = t - ob.apagando;
      if (ms < 3000) {
        ob.x += ob.vx * dt * 0.3;
        for (var k = 0; k < 2; k++) parts.push({ x: ob.x + (Math.random() - 0.5) * 26, y: ob.y + (Math.random() - 0.5) * 16, vx: (Math.random() - 0.5) * 30, vy: -4 - Math.random() * 20, vida: 0.9 + Math.random() * 1.3, edad: 0, r: 0.8 + Math.random() * 2.2, c: CIELO[id].color, g: 8 });
        ob.el.style.left = (ob.x / AN * 100) + '%';
      } else { ob.el.style.display = 'none'; ob.apagando = 0; ob.quitado = true; }
    });
  }
  function tocarCielo(id) {
    if (hecho('cielo')) return;
    var ob = cielo.objs[id], o = CIELO[id];
    if (ob.apagando || ob.quitado) return;
    ob.apagando = performance.now();
    ob.el.style.pointerEvents = 'none'; ob.el.style.transition = 'opacity 3s linear'; ob.el.style.opacity = '0';
    estallido(ob.x, ob.y, o.color, 40);
    var f = document.createElement('div'); f.className = 'ret-destello'; f.style.cssText = pct(ob.x, ob.y) + '--c:' + o.color; capa.appendChild(f);
    setTimeout(function () { f.remove(); }, 900);
    Sonidos.efecto(id, cfg());
    Almacen.hallazgo('cielo', id);
    if (Almacen.estado.hallazgos.cielo.length >= Object.keys(CIELO).length) {
      setTimeout(function () { completar('cielo', null, { icono: '🌠', titulo: '¡Descubriste algo!', texto: 'Encontraste los 3 objetos del cielo: una estrella fugaz, un ovni y un globo. Ahora la noche está llena de estrellas fugaces.' }); }, 1300);
    }
  }
  // Ventana de notificación de un descubrimiento
  function aviso(v) {
    var d = document.createElement('div');
    d.className = 'ret-aviso'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-label', v.titulo);
    d.innerHTML = '<div class="caja"><div class="ico">' + v.icono + '</div><h3>' + v.titulo + '</h3><p>' + v.texto + '</p><button type="button" class="btn principal">Continuar</button></div>';
    document.body.appendChild(d);
    var b = d.querySelector('button');
    function cerrar() { d.classList.add('sale'); setTimeout(function () { d.remove(); }, 350); document.removeEventListener('keydown', tecla); }
    function tecla(e) { if (e.key === 'Escape' || e.key === 'Enter') cerrar(); }
    b.addEventListener('click', cerrar); document.addEventListener('keydown', tecla); b.focus();
    Sonidos.efecto('carga', cfg());
  }
  function nuevaLluvia() {
    lluvia.push({ x: 150 + Math.random() * (AN + 100), y: -10, v: 300 + Math.random() * 260, l: 90 + Math.random() * 120, a: 0.8 + Math.random() * 0.2, r: 1.1 + Math.random() * 1.6 });
  }

  /* ================= 2. LA ENERGÍA: carrito por las vías ================= */
  var CENTRO = { x: 672, y: 400 }, RX = 150, RY = 66;
  // Cada rama sale de la rotonda en un ángulo y sigue una calle; la que tiene meta:true llega a la estación
  var RAMAS = [
    { id: 'sur',  ang: 90,  pts: [[672, 520], [672, 570], [672, 744]] },
    { id: 'este-sur', ang: 45, meta: true, pts: [[850, 510], [910, 565], [970, 620], [1030, 675], [1088, 733]] },
    { id: 'oeste-sur', ang: 135, pts: [[495, 510], [435, 565], [375, 620], [315, 675], [255, 735]] },
    { id: 'oeste', ang: 180, pts: [[470, 404], [300, 404], [150, 404], [60, 404]] },
    { id: 'este', ang: 0,   pts: [[880, 404], [1050, 404], [1200, 404], [1290, 404]] },
    { id: 'noroeste', ang: 225, pts: [[545, 300], [493, 260], [441, 220], [389, 180], [360, 158]] },
    { id: 'noreste', ang: 315, pts: [[806, 290], [858, 250], [911, 210], [963, 170], [983, 155]] },
    { id: 'pista', desde: 'este-sur', en: [970, 620], pts: [[1020, 603], [1070, 586], [1118, 588]] },
    { id: 'colina', desde: 'noroeste', en: [493, 260], pts: [[540, 240], [580, 216], [612, 190]] }
  ];
  var red = { n: [], ady: [], ramas: {}, inicio: 0, meta: 0, ruta: [], listo: false };
  var carro = { n: 0, sig: null, rec: 0, dist: 0, x: 0, y: 0, dir: 1, objetivo: null, choques: 0, ultimoChoque: -1, auto: false, pausa: 0, el: null, ang: null, frame: -1, vista: null };
  var GAMA = { luz: '#7ff5ff', apagado: 'rgba(127,245,255,.28)' };

  function nodo(x, y) { red.n.push({ x: x, y: y }); red.ady.push([]); return red.n.length - 1; }
  function enlazar(a, b) { red.ady[a].push(b); red.ady[b].push(a); }
  function dist(a, b) { return Math.hypot(red.n[a].x - red.n[b].x, red.n[a].y - red.n[b].y); }
  function trazar(desdeNodo, puntos) {
    var ant = desdeNodo, lista = [desdeNodo];
    puntos.forEach(function (p) {
      var a = red.n[ant], d = Math.hypot(p[0] - a.x, p[1] - a.y), k = Math.max(1, Math.round(d / 6));
      for (var i = 1; i <= k; i++) { var n = nodo(a.x + (p[0] - a.x) * i / k, a.y + (p[1] - a.y) * i / k); enlazar(ant, n); ant = n; lista.push(n); }
    });
    return lista;
  }
  function construirRed() {
    // rotonda (un nodo por grado)
    var anillo = [];
    for (var g = 0; g < 360; g += 1) {
      var r = g * Math.PI / 180;
      anillo.push(nodo(CENTRO.x + RX * Math.cos(r), CENTRO.y + RY * Math.sin(r)));
      if (g) enlazar(anillo[anillo.length - 2], anillo[anillo.length - 1]);
    }
    enlazar(anillo[anillo.length - 1], anillo[0]);
    RAMAS.forEach(function (rm) {
      var ini;
      if (rm.ang !== undefined) ini = anillo[rm.ang];
      else {
        var padre = red.ramas[rm.desde].nodos, mejor = padre[0], md = 1e9;
        padre.forEach(function (i) { var d = Math.hypot(red.n[i].x - rm.en[0], red.n[i].y - rm.en[1]); if (d < md) { md = d; mejor = i; } });
        ini = mejor;
      }
      var nodos = trazar(ini, rm.pts);
      red.ramas[rm.id] = { nodos: nodos, meta: !!rm.meta, fin: nodos[nodos.length - 1], hasta: 0, def: rm };
      if (rm.meta) red.meta = nodos[nodos.length - 1];
    });
    red.inicio = anillo[90];
    red.finales = {}; Object.keys(red.ramas).forEach(function (k) { red.finales[red.ramas[k].fin] = k; });
    // ruta correcta: del inicio a la estación
    red.ruta = camino(red.inicio, red.meta);
    red.listo = true;
  }
  function camino(a, b) {
    if (a === b) return [];
    var prev = {}, cola = [a]; prev[a] = -1;
    while (cola.length) {
      var u = cola.shift();
      if (u === b) break;
      for (var i = 0; i < red.ady[u].length; i++) { var v = red.ady[u][i]; if (prev[v] === undefined) { prev[v] = u; cola.push(v); } }
    }
    if (prev[b] === undefined) return [];
    var res = [], c = b;
    while (c !== a) { res.unshift(c); c = prev[c]; }
    return res;
  }
  function trazoD(nodos, hasta) {
    var d = '';
    for (var i = 0; i < nodos.length && i <= hasta; i++) d += (i ? 'L' : 'M') + red.n[nodos[i]].x.toFixed(1) + ' ' + red.n[nodos[i]].y.toFixed(1);
    return d;
  }
  function dibujarRieles() {
    rieles.innerHTML = '';
    var defs = svg('defs', {}, [
      svg('linearGradient', { id: 'gHaz', x1: 0, y1: 1, x2: 0, y2: 0 }, [svg('stop', { offset: 0, 'stop-color': '#fff6a0', 'stop-opacity': .95 }), svg('stop', { offset: 1, 'stop-color': '#7ff5ff', 'stop-opacity': 0 })])
    ]);
    rieles.appendChild(defs);
    Object.keys(red.ramas).forEach(function (k) {
      var rm = red.ramas[k], d = trazoD(rm.nodos, 1e9);
      rieles.appendChild(svg('path', { d: d, class: 'ret-via-base' }));
      rieles.appendChild(svg('path', { d: d, class: 'ret-via-neon', 'data-r': k }));
      rm.lit = svg('path', { d: '', class: 'ret-via-lit', 'data-r': k }); rieles.appendChild(rm.lit);
      var rotulo = rm.nodos.length > 3 && !rm.meta;
      if (rotulo) {   // barrera al final de las vías sin salida
        var f = red.n[rm.fin], a = red.n[rm.nodos[rm.nodos.length - 4]], ang = Math.atan2(f.y - a.y, f.x - a.x) * 180 / Math.PI;
        var g = svg('g', { class: 'ret-barrera', transform: 'translate(' + f.x.toFixed(1) + ' ' + f.y.toFixed(1) + ') rotate(' + (ang + 90).toFixed(0) + ')' });
        g.innerHTML = '<rect x="-15" y="-3" width="30" height="7" rx="2" fill="#fff" stroke="#c0392b" stroke-width="1.4"/><path d="M-12 -3 l6 7 M-3 -3 l6 7 M6 -3 l6 7" stroke="#e5483a" stroke-width="3"/><rect x="-14" y="2" width="3" height="11" fill="#9aa"/><rect x="11" y="2" width="3" height="11" fill="#9aa"/><circle class="luz" cx="0" cy="-8" r="3.2" fill="#ff5a4a"/>';
        rieles.appendChild(g); rm.barrera = g;
      }
    });
    // farolas a lo largo de la ruta correcta (se encienden al llegar a la estación)
    red.farolas = [];
    for (var i = 12; i < red.ruta.length; i += 14) {
      var p = red.n[red.ruta[i]], c = svg('circle', { cx: p.x.toFixed(1), cy: (p.y - 6).toFixed(1), r: 3, class: 'ret-farola' });
      rieles.appendChild(c); red.farolas.push(c);
    }
    // estación con baliza
    var m = red.n[red.meta];
    var est = svg('g', { class: 'ret-estacion', transform: 'translate(' + m.x.toFixed(0) + ' ' + m.y.toFixed(0) + ')' });
    est.innerHTML = '<polygon class="haz" points="-9,-14 9,-14 46,-210 -46,-210" fill="url(#gHaz)"/><ellipse cx="0" cy="8" rx="30" ry="11" fill="#1c2a55" stroke="#7ff5ff" stroke-width="2"/><rect x="-20" y="-12" width="40" height="20" rx="3" fill="#33477f" stroke="#cfe6ff" stroke-width="1.6"/><polygon points="-24,-12 0,-30 24,-12" fill="#e5483a" stroke="#ffd0c8" stroke-width="1.6"/><rect x="-5" y="-4" width="10" height="12" rx="2" fill="#ffe66b"/><rect x="-2" y="-46" width="4" height="18" fill="#cfe6ff"/><circle class="orbe" cx="0" cy="-50" r="6" fill="#fff6a0"/>';
    rieles.appendChild(est); red.estacion = est;
    // carrito 3D low poly: 24 vistas (cada 15°) en una tira; se elige la que mira hacia donde avanza
    var c = svg('g', { class: 'ret-carro' });
    c.innerHTML = '<ellipse cx="0" cy="7" rx="19" ry="6" fill="rgba(0,0,0,.28)"/><svg class="vista" x="-30" y="-34" width="60" height="60" viewBox="0 0 128 128" overflow="hidden"><image href="assets/ciudad/carrito.webp?v=6" width="3072" height="128"/></svg>';
    carro.vista = c.querySelector('.vista');
    rieles.appendChild(c); carro.el = c;
  }
  var ELEV = Math.sin(50 * Math.PI / 180);  // la ciudad se ve desde unos 50° de altura
  function posCarro(dt) {
    var a = red.n[carro.n], x = a.x, y = a.y, objetivo = null;
    if (carro.sig !== null) {
      var b = red.n[carro.sig], k = carro.dist ? carro.rec / carro.dist : 0; x = a.x + (b.x - a.x) * k; y = a.y + (b.y - a.y) * k;
      objetivo = Math.atan2(-(b.y - a.y) / ELEV, b.x - a.x) * 180 / Math.PI;   // rumbo sobre el suelo
    }
    if (objetivo !== null) {
      if (carro.ang === null || !dt) carro.ang = objetivo;
      else { var d = ((objetivo - carro.ang + 540) % 360) - 180; carro.ang += d * Math.min(1, dt * 9); }
    }
    var ang = carro.ang === null ? 0 : ((carro.ang % 360) + 360) % 360, f = Math.round(ang / 15) % 24;
    if (f !== carro.frame) { carro.frame = f; carro.vista.setAttribute('viewBox', (f * 128) + ' 0 128 128'); }
    carro.x = x; carro.y = y;
    carro.el.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
  }
  function iluminar(n) {
    Object.keys(red.ramas).forEach(function (k) {
      var rm = red.ramas[k], i = rm.nodos.indexOf(n);
      if (i > rm.hasta) { rm.hasta = i; rm.lit.setAttribute('d', trazoD(rm.nodos, i)); }
    });
  }
  function moverCarro(dt) {
    if (!red.listo) return;
    var v = (carro.auto ? 230 : 330) * dt;
    if (carro.pausa > 0) { carro.pausa -= dt; return; }
    var guardia = 40;
    while (v > 0 && guardia-- > 0) {
      if (carro.sig === null) {
        if (carro.objetivo === null || carro.objetivo === carro.n) { llegada(); break; }
        var cam = camino(carro.n, carro.objetivo);
        if (!cam.length) break;
        carro.sig = cam[0]; carro.dist = dist(carro.n, carro.sig); carro.rec = 0;
      }
      var falta = carro.dist - carro.rec;
      if (v >= falta) { v -= falta; carro.n = carro.sig; carro.sig = null; if (!carro.auto) iluminar(carro.n); }
      else { carro.rec += v; v = 0; }
    }
    posCarro(dt);
  }
  function llegada() {
    var n = carro.n;
    if (carro.auto) {
      carro.pausa = 1.4; carro.objetivo = (n === red.meta) ? red.inicio : red.meta; return;
    }
    if (n === red.meta && !hecho('energia')) {
      carro.objetivo = null; encenderEnergia(); return;
    }
    if (red.finales[n] && !(red.ramas[red.finales[n]].meta) && carro.ultimoChoque !== n) {
      carro.ultimoChoque = n; carro.choques++;
      var rm = red.ramas[red.finales[n]];
      Sonidos.efecto('barrera', cfg());
      rm.barrera.classList.remove('choque'); void rm.barrera.getBoundingClientRect(); rm.barrera.classList.add('choque');
      estallido(red.n[n].x, red.n[n].y - 6, '#ff7a59', 14);
      if (carro.choques === 1) melo('¡Camino cerrado! Prueba otra calle. Mira la luz que brilla a lo lejos.');
      else if (carro.choques === 4) melo('Sigue la luz que sale de la estación: llega por una sola calle.');
    }
    carro.objetivo = null;
  }
  function apuntar(ev) {
    if (!red.listo || hecho('energia') || carro.auto) return;
    var p = aBase(ev), mejor = null, md = 46 * 46;
    for (var i = 0; i < red.n.length; i++) { var dx = red.n[i].x - p.x, dy = red.n[i].y - p.y, d = dx * dx + dy * dy; if (d < md) { md = d; mejor = i; } }
    carro.objetivo = mejor;
  }
  function encenderEnergia() {
    Almacen.marcarReto('energia');
    Sonidos.efecto('carga', cfg());
    estallido(red.n[red.meta].x, red.n[red.meta].y - 40, '#fff6a0', 60);
    estadoEnergia(true);
    melo('¡Llegó la energía! Las farolas y las vías se encendieron.');
    resultado();
  }
  function estadoEnergia(animado) {
    var hechoE = hecho('energia');
    ciudad.classList.toggle('ret-energia', hechoE);
    if (hechoE) {
      // quedan encendidas las vías de la ruta y las farolas; el carrito sigue yendo y viniendo
      var ruta = red.ruta;
      Object.keys(red.ramas).forEach(function (k) { var rm = red.ramas[k]; if (rm.meta) { rm.hasta = rm.nodos.length; rm.lit.setAttribute('d', trazoD(rm.nodos, 1e9)); } else { rm.hasta = 0; rm.lit.setAttribute('d', ''); } });
      red.farolas.forEach(function (c, i) { c.style.transitionDelay = animado ? (i * 0.12) + 's' : '0s'; c.classList.add('on'); });
      carro.auto = true; carro.pausa = animado ? 1.5 : 0;
      if (animado) carro.objetivo = red.inicio; else { carro.n = red.inicio; carro.sig = null; carro.objetivo = red.meta; }
    }
  }

  /* ================= 3. LA SIEMBRA: llevar el cajón con cuidado =================
     El cajón con frutas se arrastra despacio. Si lo mueves bruscamente fuera del campo, se cae todo y se pierde.
     Solo en el campo (marcado con carteles) hay que sacudirlo con fuerza para sembrar. */
  var HOME = { x: 520, y: 716 };
  var ZONA = { x: 1240, y: 300, r: 108 };
  var V_DERRAME = 700, V_SACUDIR = 650;   // velocidad del puntero en px de la imagen por segundo
  var PARCELAS = [[1232, 236], [1276, 312], [1214, 374]];
  var LETREROS = [[1190, 392], [1314, 352], [1300, 214]];
  var FRUTAS = ['🍅', '🥕', '🌽', '🍅', '🌽'];
  var siembra = { x: HOME.x, y: HOME.y, tx: HOME.x, ty: HOME.y, v: 0, arr: null, sac: 0, ultimo: null, hecha: false, derrames: 0, el: null, parcelas: [], letreros: [] };
  var frutas = [];
  function crearSiembra() {
    LETREROS.forEach(function (p) {
      var l = document.createElement('div'); l.className = 'ret-letrero'; l.style.cssText = pct(p[0], p[1]);
      l.innerHTML = '<svg viewBox="0 0 40 52"><rect x="18" y="22" width="4" height="30" fill="#7a4a1c"/><rect x="3" y="5" width="34" height="22" rx="3" fill="#c8964f" stroke="#ffe3b0" stroke-width="2"/><path d="M13 22 q7 -3 14 0 M20 22 v-8 M20 17 q-5 -5 -9 -2 q4 5 9 2 M20 17 q5 -5 9 -2 q-4 5 -9 2" fill="none" stroke="#2f8a3a" stroke-width="2.2" stroke-linecap="round"/></svg>';
      capa.appendChild(l); siembra.letreros.push(l);
    });
    PARCELAS.forEach(function (p, i) {
      var e = document.createElement('div'); e.className = 'ret-parcela'; e.style.cssText = pct(p[0], p[1]);
      e.innerHTML = '<span class="aro"></span><span class="sim">🌱</span>'; capa.appendChild(e); siembra.parcelas.push(e);
    });
    var c = document.createElement('button'); c.type = 'button'; c.className = 'ret-caja'; c.setAttribute('aria-label', 'Cajón con frutas y semillas: arrástralo despacio');
    c.innerHTML = '<img alt="" src="assets/ciudad/caja.webp">';
    c.style.left = (HOME.x / AN * 100) + '%'; c.style.top = (HOME.y / AL * 100) + '%';
    c.addEventListener('pointerdown', empezarArrastre);
    capa.appendChild(c); siembra.el = c;
  }
  function empezarArrastre(e) {
    if (hecho('siembra') || siembra.hecha || siembra.arr) return;
    e.preventDefault();
    var p = aBase(e);
    siembra.arr = { dx: siembra.x - p.x, dy: siembra.y - p.y };
    siembra.ultimo = { x: p.x, y: p.y, t: performance.now() }; siembra.v = 0; siembra.sac = 0;
    siembra.el.classList.add('lleva'); try { siembra.el.setPointerCapture(e.pointerId); } catch (er) {}
  }
  function enZona(x, y) { return Math.hypot(x - ZONA.x, y - ZONA.y) < ZONA.r; }
  function mueveArrastre(e) {
    var a = siembra.arr; if (!a) return;
    var p = aBase(e), ahora = performance.now(), u = siembra.ultimo;
    var dt = Math.max(0.006, Math.min(0.1, (ahora - u.t) / 1000)), inst = Math.hypot(p.x - u.x, p.y - u.y) / dt;
    siembra.ultimo = { x: p.x, y: p.y, t: ahora };
    siembra.v = 0.45 * siembra.v + 0.55 * inst;
    siembra.tx = p.x + a.dx; siembra.ty = p.y + a.dy;
    var dentro = enZona(siembra.tx, siembra.ty);
    siembra.letreros.forEach(function (l) { l.classList.toggle('cerca', dentro); });
    if (!dentro && siembra.v > V_DERRAME) { derramar(); return; }
    if (dentro && siembra.v > V_SACUDIR) { siembra.sac += dt; if (siembra.sac > 0.4) sembrar(); }
  }
  function sueltaArrastre() {
    if (!siembra.arr) return;
    siembra.arr = null; siembra.v = 0; siembra.el.classList.remove('lleva');
    siembra.letreros.forEach(function (l) { l.classList.remove('cerca'); });
  }
  function lanzarFrutas(x, y, n, opciones) {
    for (var i = 0; i < n; i++) frutas.push({ ch: FRUTAS[i % FRUTAS.length], x: x + (Math.random() - 0.5) * 20, y: y - 10 - Math.random() * 14,
      vx: (Math.random() - 0.5) * (opciones.dispersion || 360), vy: -(opciones.salto || 160) - Math.random() * 220, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10,
      suelo: (opciones.suelo || y + 36) + (Math.random() - 0.5) * 14, edad: 0, vida: opciones.vida || 2.2, rebotes: 0 });
    despertar();
  }
  function derramar() {
    siembra.derrames++;
    lanzarFrutas(siembra.x, siembra.y, 14, { dispersion: 380 });
    siembra.arr = null; siembra.v = 0; siembra.el.classList.remove('lleva'); siembra.el.style.display = 'none';
    siembra.letreros.forEach(function (l) { l.classList.remove('cerca'); });
    Sonidos.efecto('error', cfg());
    if (siembra.derrames === 1 || siembra.derrames % 3 === 0) melo('¡Se cayó todo! Lleva el cajón despacito.');
    setTimeout(function () {
      siembra.x = siembra.tx = HOME.x; siembra.y = siembra.ty = HOME.y;
      siembra.el.style.left = (HOME.x / AN * 100) + '%'; siembra.el.style.top = (HOME.y / AL * 100) + '%'; siembra.el.style.rotate = '0deg';
      siembra.el.style.display = ''; siembra.el.classList.remove('reaparece'); void siembra.el.offsetWidth; siembra.el.classList.add('reaparece');
    }, 1500);
  }
  function sembrar() {
    siembra.hecha = true; siembra.arr = null; siembra.el.classList.remove('lleva'); siembra.el.style.display = 'none';
    siembra.letreros.forEach(function (l) { l.classList.remove('cerca'); });
    PARCELAS.forEach(function (p) { lanzarFrutas(p[0] + (Math.random() - 0.5) * 20, p[1] - 90, 5, { dispersion: 60, salto: 0, suelo: p[1] + 8, vida: 1.5 }); });
    Sonidos.efecto('semilla', cfg());
    setTimeout(function () {
      siembra.parcelas.forEach(function (e, i) { setTimeout(function () { e.classList.add('plantada'); estallido(PARCELAS[i][0], PARCELAS[i][1], '#9dff8a', 14); }, i * 220); });
      Sonidos.efecto('planta', cfg());
    }, 1300);
    setTimeout(function () { completar('siembra', '¡Sembraste el campo! Los cultivos florecieron y salieron luciérnagas.'); }, 2700);
  }
  function estadoSiembra() {
    var h = hecho('siembra');
    ciudad.classList.toggle('ret-siembra', h);
    if (h) {
      siembra.hecha = true; siembra.el.style.display = 'none';
      siembra.letreros.forEach(function (l) { l.style.display = 'none'; });
      siembra.parcelas.forEach(function (e, i) { e.classList.add('plantada', 'florecida'); e.querySelector('.sim').textContent = ['🍅', '🥕', '🌽'][i]; });
    }
    if (h && !luciernagas.length) for (var i = 0; i < 26; i++) luciernagas.push({ x: 1120 + Math.random() * 210, y: 180 + Math.random() * 230, fase: Math.random() * 6.28, v: 6 + Math.random() * 12, ang: Math.random() * 6.28, r: 1 + Math.random() * 1.6 });
  }

  /* ================= Resultado común ================= */
  function resultado() {
    var n = Almacen.retosHechos(), t = $('#textoSecretos');
    if (t) { t.hidden = n === 0; t.textContent = '✨ Secretos del paisaje: ' + n + ' de 3'; }
    var amanece = n >= 3, ya = ciudad.classList.contains('amanecer');
    ciudad.classList.toggle('amanecer', amanece);
    if (amanece && !ya) {
      Sonidos.efecto('final', cfg());
      setTimeout(function () { melo('¡Amaneció! Descubriste todos los secretos del paisaje.'); }, 1500);
    }
    if (window.Ciudad) Ciudad.actualizar();
  }
  function completar(id, mensaje, ventana) {
    if (!Almacen.marcarReto(id)) return;
    if (id === 'cielo') ciudad.classList.add('ret-cielo-hecho');
    if (id === 'siembra') estadoSiembra();
    if (ventana) aviso(ventana); else if (mensaje) melo(mensaje);
    resultado();
  }

  /* ================= Bucle ================= */
  function paso(t) {
    if (!activo) return;
    var pant = $('#pantalla-algoritmos');
    if (!pant || pant.hidden) { activo = false; return; }
    var dt = Math.min(0.05, Math.max(0.001, (t - ultimo) / 1000)); ultimo = t;
    if (!hecho('cielo')) moverCielo(t, dt);
    moverCajon(dt);
    moverCarro(dt);
    // dibujo
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
    cx.globalCompositeOperation = 'lighter';
    var vivas = [];
    parts.forEach(function (p) {
      p.edad += dt; if (p.edad >= p.vida) return;
      p.vy += p.g * dt; p.vx *= 1 - 1.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      var f = p.edad / p.vida, a = Math.pow(1 - f, 1.4) * (0.75 + 0.25 * Math.sin(p.edad * 14 + p.x)), d = p.r * 4.6 * escala;
      cx.globalAlpha = a; cx.drawImage(sprite(p.c), p.x * escala - d / 2, p.y * escala - d / 2, d, d); vivas.push(p);
    });
    parts = vivas;
    if (hecho('cielo') && cfg().animaciones) {
      if (Math.random() < dt * 2.4) nuevaLluvia();
      var vl = [];
      lluvia.forEach(function (s) {
        s.x -= s.v * 0.55 * dt; s.y += s.v * 0.5 * dt;
        if (s.y > 170 || s.x < -150) return;
        var fa = s.y < 12 ? s.y / 12 : (s.y > 120 ? Math.max(0, (170 - s.y) / 50) : 1);
        var x1 = s.x * escala, y1 = s.y * escala, x2 = (s.x + s.l * 0.74) * escala, y2 = (s.y - s.l * 0.67) * escala;
        var g = cx.createLinearGradient(x1, y1, x2, y2);
        g.addColorStop(0, 'rgba(255,255,255,' + (s.a * fa) + ')'); g.addColorStop(1, 'rgba(160,210,255,0)');
        cx.globalAlpha = 1; cx.strokeStyle = g; cx.lineWidth = s.r * escala * 1.4; cx.lineCap = 'round';
        cx.beginPath(); cx.moveTo(x1, y1); cx.lineTo(x2, y2); cx.stroke();
        cx.globalAlpha = fa; var d = 7 * escala; cx.drawImage(sprite('#cfe8ff'), x1 - d / 2, y1 - d / 2, d, d);
        vl.push(s);
      });
      lluvia = vl;
    }
    if (hecho('siembra') && cfg().animaciones) {
      luciernagas.forEach(function (l) {
        l.ang += (Math.random() - 0.5) * 2.4 * dt * 3; l.x += Math.cos(l.ang) * l.v * dt; l.y += Math.sin(l.ang) * l.v * dt * 0.7;
        if (l.x < 1100) l.ang = 0; if (l.x > 1330) l.ang = Math.PI; if (l.y < 170) l.ang = 1.57; if (l.y > 430) l.ang = -1.57;
        var b = 0.35 + 0.65 * Math.max(0, Math.sin(t / 700 + l.fase)), d = (3 + l.r * 4.5) * escala;
        cx.globalAlpha = b; cx.drawImage(sprite('#d6ff6b'), l.x * escala - d / 2, l.y * escala - d / 2, d, d);
      });
    }
    // frutas que caen del cajón (con rebote y desvanecimiento)
    cx.globalCompositeOperation = 'source-over';
    var fv = [];
    frutas.forEach(function (f) {
      f.edad += dt; if (f.edad >= f.vida) return;
      f.vy += 900 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
      if (f.y > f.suelo) { f.y = f.suelo; if (f.rebotes < 2) { f.vy = -f.vy * 0.38; f.vx *= 0.6; f.rebotes++; } else { f.vy = 0; f.vx *= 0.8; f.vr *= 0.8; } }
      cx.globalAlpha = Math.min(1, (f.vida - f.edad) / 0.5);
      cx.save(); cx.translate(f.x * escala, f.y * escala); cx.rotate(f.rot); cx.font = Math.round(22 * escala) + 'px serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(f.ch, 0, 0); cx.restore();
      fv.push(f);
    });
    frutas = fv;
    cx.globalAlpha = 1;
    requestAnimationFrame(paso);
  }
  // el cajón sigue al puntero con un poco de inercia y se balancea; la velocidad se va apagando si el puntero se detiene
  function moverCajon(dt) {
    if (!siembra.arr) return;
    siembra.v *= Math.pow(0.04, dt);
    siembra.sac = Math.max(0, siembra.sac - dt * 0.6);
    var k = Math.min(1, 15 * dt), dx = siembra.tx - siembra.x;
    siembra.x += dx * k; siembra.y += (siembra.ty - siembra.y) * k;
    var tembl = Math.min(1.3, siembra.v / V_DERRAME) * 5 * Math.sin(performance.now() / 55);
    siembra.el.style.left = (siembra.x / AN * 100) + '%'; siembra.el.style.top = (siembra.y / AL * 100) + '%';
    siembra.el.style.rotate = (Math.max(-20, Math.min(20, dx * 0.6)) + tembl).toFixed(1) + 'deg';
  }
  function despertar() { if (activo || !cv) return; activo = true; ultimo = performance.now(); requestAnimationFrame(paso); }

  /* ================= API ================= */
  window.Retos = {
    iniciar: function (a) {
      app = a; ciudad = $('#ciudad'); capa = $('#retosCapa'); cv = $('#retosCanvas'); cx = cv.getContext('2d'); rieles = $('#retosRieles');
      construirRed(); carro.n = red.inicio; dibujarRieles(); posCarro(0);
      crearCielo(); crearSiembra();
      medir(); if (window.ResizeObserver) new ResizeObserver(medir).observe(cv); else window.addEventListener('resize', medir);
      ciudad.addEventListener('pointermove', apuntar);
      ciudad.addEventListener('pointerdown', apuntar);
      document.addEventListener('pointermove', mueveArrastre);
      document.addEventListener('pointerup', sueltaArrastre);
      document.addEventListener('pointercancel', sueltaArrastre);
      window.__retos = {
        cielo: cielo, carro: carro, red: red, siembra: siembra, CIELO: CIELO, ZONA: ZONA, HOME: HOME, frutas: function () { return frutas; },
        fijar: function (id, x, y) { cielo.objs[id].fijo = [x, y]; },
        nodoCerca: function (x, y) { var m = 0, md = 1e9; red.n.forEach(function (p, i) { var d = Math.hypot(p.x - x, p.y - y); if (d < md) { md = d; m = i; } }); return m; }
      };
    },
    actualizar: function () {
      if (!ciudad) return;
      estadoEnergia(false); estadoSiembra();
      var vistos = Almacen.estado.hallazgos.cielo;
      Object.keys(cielo.objs).forEach(function (k) { if (hecho('cielo') || vistos.indexOf(k) >= 0) { cielo.objs[k].quitado = true; cielo.objs[k].el.style.display = 'none'; } });
      if (hecho('cielo')) ciudad.classList.add('ret-cielo-hecho');
      var n = Almacen.retosHechos(), t = $('#textoSecretos');
      if (t) { t.hidden = n === 0; t.textContent = '✨ Secretos del paisaje: ' + n + ' de 3'; }
      ciudad.classList.toggle('amanecer', n >= 3);
      medir(); despertar();
    }
  };
})();
