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

  /* ================= 1. EL CIELO ================= */
  var CIELO = {
    estrella: { icono: '⭐', nombre: 'la estrella', color: '#ffe680', ancho: 78, dur: 6.5, per: 13, dir: 1, y0: 30, amp: 0, caida: 70, off: 1 },
    ovni:     { icono: '🛸', nombre: 'el ovni', color: '#7dffb0', ancho: 96, dur: 15, per: 21, dir: -1, y0: 78, amp: 12, caida: 0, off: 5 },
    globo:    { icono: '🎈', nombre: 'el globo', color: '#ff9a70', ancho: 70, dur: 26, per: 31, dir: 1, y0: 122, amp: 8, caida: 0, off: 12 }
  };
  var cielo = { orden: [], paso: 0, objs: {}, guia: null, errores: 0, test: null };
  var SPR = {
    estrella: '<svg viewBox="0 0 120 60"><defs><linearGradient id="gEst" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff6c0"/></linearGradient></defs><path d="M2 37 L86 28 L86 38 Z" fill="url(#gEst)"/><polygon points="98,6 103,21 119,21 106,31 111,47 98,38 85,47 90,31 77,21 93,21" fill="#ffe680" stroke="#fff" stroke-width="2"/></svg>',
    ovni: '<svg viewBox="0 0 120 80"><ellipse cx="60" cy="34" rx="23" ry="21" fill="#9ff3ff" fill-opacity=".85" stroke="#e9ffff" stroke-width="2"/><circle cx="60" cy="38" r="10" fill="#7dff9a"/><circle cx="56" cy="36" r="2.4" fill="#12301c"/><circle cx="64" cy="36" r="2.4" fill="#12301c"/><ellipse cx="60" cy="52" rx="54" ry="16" fill="#8b7fd6" stroke="#d6cfff" stroke-width="3"/><ellipse cx="60" cy="47" rx="50" ry="8" fill="#b9b0f4" opacity=".6"/><circle cx="22" cy="54" r="4.5" fill="#ffd54a"/><circle cx="44" cy="61" r="4.5" fill="#7dffb0"/><circle cx="76" cy="61" r="4.5" fill="#ff8fb0"/><circle cx="98" cy="54" r="4.5" fill="#ffd54a"/></svg>',
    globo: '<svg viewBox="0 0 90 120"><path d="M45 4C10 4 0 42 22 70L68 70C90 42 80 4 45 4Z" fill="#ff7a59"/><path d="M45 4C28 12 26 50 34 70L56 70C64 50 62 12 45 4Z" fill="#ffd23f"/><path d="M45 4C40 20 40 50 42 70L48 70C50 50 50 20 45 4Z" fill="#7ee0ff"/><path d="M22 70L36 96M68 70L54 96M45 70L45 96" stroke="#7a4a1c" stroke-width="2"/><rect x="34" y="96" width="22" height="16" rx="3" fill="#a8672a" stroke="#ffe0b0" stroke-width="2"/></svg>'
  };
  function crearCielo() {
    cielo.orden = Object.keys(CIELO).sort(function () { return Math.random() - 0.5; });
    cielo.paso = 0;
    Object.keys(CIELO).forEach(function (id) {
      var o = CIELO[id], b = document.createElement('button');
      b.type = 'button'; b.className = 'ret-cielo ret-' + id; b.setAttribute('aria-label', 'Objeto del cielo: ' + o.nombre);
      b.style.width = (o.ancho / AN * 100) + '%'; b.style.display = 'none';
      b.innerHTML = SPR[id];
      b.addEventListener('click', function () { tocarCielo(id); });
      capa.appendChild(b);
      cielo.objs[id] = { el: b, quitado: false, x: 0, y: 0, fijo: null };
    });
    var g = document.createElement('div');
    g.className = 'ret-guia'; g.hidden = true;
    g.innerHTML = '<span class="t">Secuencia del cielo</span>' + cielo.orden.map(function (id) { return '<span class="slot" data-id="' + id + '">' + CIELO[id].icono + '</span>'; }).join('<span class="fl">➜</span>');
    capa.appendChild(g); cielo.guia = g;
  }
  function moverCielo(t) {
    Object.keys(cielo.objs).forEach(function (id) {
      var ob = cielo.objs[id], o = CIELO[id];
      if (ob.quitado) return;
      var x, y;
      if (ob.fijo) { x = ob.fijo[0]; y = ob.fijo[1]; }
      else {
        var u = (((t / 1000) + o.off) % o.per) / o.dur;
        if (u > 1) { ob.el.style.display = 'none'; return; }
        x = o.dir > 0 ? -o.ancho + u * (AN + 2 * o.ancho) : AN + o.ancho - u * (AN + 2 * o.ancho);
        y = o.y0 + o.caida * u + o.amp * Math.sin(u * 14);
        if (id === 'ovni') x += Math.sin(u * 40) * 6;
      }
      ob.x = x; ob.y = y;
      ob.el.style.display = '';
      ob.el.style.left = (x / AN * 100) + '%'; ob.el.style.top = (y / AL * 100) + '%';
    });
  }
  function tocarCielo(id) {
    if (hecho('cielo')) return;
    var ob = cielo.objs[id], o = CIELO[id];
    cielo.guia.hidden = false;
    if (cielo.orden[cielo.paso] === id) {
      // acierto: destello y chispas que se apagan en unos 3 segundos
      ob.quitado = true; ob.el.style.display = 'none';
      var cxp = ob.x, cyp = ob.y + 20;
      estallido(cxp, cyp, o.color, 46);
      var f = document.createElement('div'); f.className = 'ret-destello'; f.style.cssText = pct(cxp, cyp) + '--c:' + o.color; capa.appendChild(f);
      setTimeout(function () { f.remove(); }, 900);
      Sonidos.efecto(id, cfg());
      var slot = cielo.guia.querySelector('[data-id="' + id + '"]'); slot.classList.add('ok');
      cielo.paso++;
      if (cielo.paso >= cielo.orden.length) {
        setTimeout(function () { cielo.guia.hidden = true; }, 1600);
        completar('cielo', '¡Lo lograste! Ahora caen estrellas fugaces en el cielo.');
      } else melo('¡Muy bien! Ahora toca ' + CIELO[cielo.orden[cielo.paso]].nombre + '.');
    } else {
      // otro orden: no cuenta
      cielo.errores++;
      ob.el.classList.remove('mal'); void ob.el.offsetWidth; ob.el.classList.add('mal');
      var sl = cielo.guia.querySelector('[data-id="' + cielo.orden[cielo.paso] + '"]'); sl.classList.remove('pide'); void sl.offsetWidth; sl.classList.add('pide');
      Sonidos.efecto('error', cfg());
      if (cielo.errores % 2 === 1) melo('Ese todavía no. Mira la secuencia de arriba: ahora toca ' + CIELO[cielo.orden[cielo.paso]].nombre + '.');
    }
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

  /* ================= 3. LA SIEMBRA: arrastrar semillas ================= */
  var SEMILLAS = [
    { id: 'tomate', icono: '🍅', adulto: '🍅', bolsa: [455, 712], parcela: [1232, 236] },
    { id: 'zanahoria', icono: '🥕', adulto: '🥕', bolsa: [528, 716], parcela: [1276, 312] },
    { id: 'maiz', icono: '🌽', adulto: '🌽', bolsa: [600, 712], parcela: [1214, 374] }
  ];
  var siembra = { puestas: 0, arrastre: null };
  function crearSiembra() {
    SEMILLAS.forEach(function (s) {
      var p = document.createElement('div');
      p.className = 'ret-parcela'; p.setAttribute('data-id', s.id); p.style.cssText = pct(s.parcela[0], s.parcela[1]);
      p.innerHTML = '<span class="aro"></span><span class="sim">' + s.icono + '</span>';
      capa.appendChild(p); s.elParcela = p;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'ret-bolsa'; b.setAttribute('data-id', s.id); b.setAttribute('aria-label', 'Bolsa de semillas de ' + s.id);
      b.style.cssText = pct(s.bolsa[0], s.bolsa[1]);
      b.innerHTML = '<svg viewBox="0 0 50 60"><path d="M8 14 L42 14 L46 56 L4 56 Z" fill="#c8964f" stroke="#ffe3b0" stroke-width="2"/><path d="M8 14 L14 4 L36 4 L42 14 Z" fill="#a8742f" stroke="#ffe3b0" stroke-width="2"/><circle cx="25" cy="36" r="13" fill="#fff6e0"/></svg><span class="sim">' + s.icono + '</span>';
      b.addEventListener('pointerdown', function (e) { empezarArrastre(e, s, b); });
      capa.appendChild(b); s.elBolsa = b;
    });
  }
  function empezarArrastre(e, s, b) {
    if (hecho('siembra') || s.puesta) return;
    e.preventDefault();
    var p = aBase(e);
    siembra.arrastre = { s: s, b: b, dx: s.bolsa[0] - p.x, dy: s.bolsa[1] - p.y };
    b.classList.add('lleva'); b.setPointerCapture && b.setPointerCapture(e.pointerId);
    Sonidos.efecto('semilla', cfg());
  }
  function mueveArrastre(e) {
    var a = siembra.arrastre; if (!a) return;
    var p = aBase(e); a.b.style.left = ((p.x + a.dx) / AN * 100) + '%'; a.b.style.top = ((p.y + a.dy) / AL * 100) + '%';
    a.x = p.x + a.dx; a.y = p.y + a.dy;
    SEMILLAS.forEach(function (s) { var c = Math.hypot((a.x) - s.parcela[0], (a.y) - s.parcela[1]) < 46; s.elParcela.classList.toggle('cerca', c && !s.puesta); });
  }
  function sueltaArrastre() {
    var a = siembra.arrastre; if (!a) return;
    siembra.arrastre = null;
    a.b.classList.remove('lleva');
    SEMILLAS.forEach(function (s) { s.elParcela.classList.remove('cerca'); });
    var sobre = SEMILLAS.filter(function (s) { return !s.puesta && Math.hypot(a.x - s.parcela[0], a.y - s.parcela[1]) < 50; })[0];
    if (sobre && sobre === a.s) {
      a.s.puesta = true; a.b.style.display = 'none';
      a.s.elParcela.classList.add('plantada');
      a.s.elParcela.querySelector('.sim').textContent = '🌱';
      estallido(a.s.parcela[0], a.s.parcela[1], '#9dff8a', 16);
      Sonidos.efecto('planta', cfg());
      siembra.puestas++;
      if (siembra.puestas >= SEMILLAS.length) completar('siembra', '¡Los cultivos florecieron y salieron luciérnagas!');
      else melo('¡Bien sembrado! Faltan ' + (SEMILLAS.length - siembra.puestas) + '.');
    } else {
      // parcela equivocada o suelta en cualquier parte: la bolsa vuelve y no pasa nada
      if (sobre) { sobre.elParcela.classList.remove('mal'); void sobre.elParcela.offsetWidth; sobre.elParcela.classList.add('mal'); melo('Esa parcela es de otra semilla. Mira el dibujo.'); }
      Sonidos.efecto('error', cfg());
      a.b.style.left = (a.s.bolsa[0] / AN * 100) + '%'; a.b.style.top = (a.s.bolsa[1] / AL * 100) + '%';
      a.b.classList.add('vuelve'); setTimeout(function () { a.b.classList.remove('vuelve'); }, 400);
    }
  }
  function estadoSiembra() {
    var h = hecho('siembra');
    ciudad.classList.toggle('ret-siembra', h);
    if (h) SEMILLAS.forEach(function (s) {
      s.puesta = true; s.elBolsa.style.display = 'none';
      s.elParcela.classList.add('plantada', 'florecida'); s.elParcela.querySelector('.sim').textContent = s.adulto;
    });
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
  function completar(id, mensaje) {
    if (!Almacen.marcarReto(id)) return;
    if (id === 'cielo') ciudad.classList.add('ret-cielo-hecho');
    if (id === 'siembra') estadoSiembra();
    melo(mensaje);
    resultado();
  }

  /* ================= Bucle ================= */
  function paso(t) {
    if (!activo) return;
    var pant = $('#pantalla-algoritmos');
    if (!pant || pant.hidden) { activo = false; return; }
    var dt = Math.min(0.05, Math.max(0.001, (t - ultimo) / 1000)); ultimo = t;
    if (!hecho('cielo')) moverCielo(t);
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
    cx.globalAlpha = 1;
    requestAnimationFrame(paso);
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
        cielo: cielo, carro: carro, red: red, siembra: siembra, SEMILLAS: SEMILLAS, CIELO: CIELO,
        fijar: function (id, x, y) { cielo.objs[id].fijo = [x, y]; },
        nodoCerca: function (x, y) { var m = 0, md = 1e9; red.n.forEach(function (p, i) { var d = Math.hypot(p.x - x, p.y - y); if (d < md) { md = d; m = i; } }); return m; }
      };
    },
    actualizar: function () {
      if (!ciudad) return;
      estadoEnergia(false); estadoSiembra();
      if (hecho('cielo')) { ciudad.classList.add('ret-cielo-hecho'); Object.keys(cielo.objs).forEach(function (k) { cielo.objs[k].quitado = true; cielo.objs[k].el.style.display = 'none'; }); }
      var n = Almacen.retosHechos(), t = $('#textoSecretos');
      if (t) { t.hidden = n === 0; t.textContent = '✨ Secretos del paisaje: ' + n + ' de 3'; }
      ciudad.classList.toggle('amanecer', n >= 3);
      medir(); despertar();
    }
  };
})();
