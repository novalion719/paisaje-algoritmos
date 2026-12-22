/* Retos del paisaje: tres secretos opcionales dentro de la ciudad (no puntúan).
   Cada uno sigue una regla, así que si te equivocas no pasa nada:
     1. El cielo   – tocar estrella, ovni y globo EN EL ORDEN de la secuencia  -> lluvia de estrellas fugaces
     2. La energía – llevar el carrito por las vías hasta la estación (hay caminos sin salida) -> farolas y vías encendidas
     3. La siembra – arrastrar cada bolsa de semillas a la parcela con su mismo dibujo -> los cultivos florecen
   Con los tres, amanece. Medidas en píxeles de la imagen de fondo (1344 x 756). */
(function () {
  'use strict';
  var AN = 1344, AL = 756;
  var app = null, ciudad = null, capa = null, cv = null, cx = null;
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
  var parts = [], lluvia = [], luciernagas = [], bolas = [], ondas = [], rayos = [], humos = [];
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
  function spriteHumo() {
    if (sprites.humo) return sprites.humo;
    var c = document.createElement('canvas'); c.width = c.height = 48; var x = c.getContext('2d');
    var g = x.createRadialGradient(24, 24, 0, 24, 24, 24); g.addColorStop(0, 'rgba(30,0,12,.95)'); g.addColorStop(0.5, 'rgba(25,0,10,.55)'); g.addColorStop(1, 'rgba(20,0,8,0)');
    x.fillStyle = g; x.fillRect(0, 0, 48, 48); return (sprites.humo = c);
  }
  // Estallido de chispas que se apagan en unos 3 segundos
  function estallido(x, y, color, n) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.283, v = 20 + Math.random() * 110;
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25, vida: 1.6 + Math.random() * 1.5, edad: 0, r: 0.9 + Math.pow(Math.random(), 2) * 3, c: color, g: 22 });
    }
    despertar();
  }
  function particula(x, y, vx, vy, color, vida, r) { parts.push({ x: x, y: y, vx: vx, vy: vy, vida: vida || 1, edad: 0, r: r || 1.6, c: color || '#fff', g: 0 }); }
  function humo(x, y, vx, vy, r, vida) { humos.push({ x: x, y: y, vx: vx, vy: vy, r: r || 14, vida: vida || 2, edad: 0 }); despertar(); }
  function lluviaIntensa(n) { for (var i = 0; i < n; i++) setTimeout(nuevaLluvia, i * 120); }
  function bola(x, y, rad, dur, color) { bolas.push({ x: x, y: y, r: rad, dur: dur, edad: 0, c: color || '#ffb347' }); despertar(); }
  function onda(x, y, rmax, dur, color, ancho) { ondas.push({ x: x, y: y, rmax: rmax, dur: dur, edad: 0, c: color || '#fff6c0', w: ancho || 4 }); despertar(); }
  function rayo(x1, y1, x2, y2, color) {
    var pts = [[x1, y1]], n = 7;
    for (var i = 1; i < n; i++) { var k = i / n; pts.push([x1 + (x2 - x1) * k + (Math.random() - 0.5) * 34, y1 + (y2 - y1) * k + (Math.random() - 0.5) * 34]); }
    pts.push([x2, y2]); rayos.push({ pts: pts, edad: 0, vida: 0.16, c: color || '#ff5a5a' }); despertar();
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
  function confirmar(v, siFn, noFn) {
    var d = document.createElement('div');
    d.className = 'ret-aviso'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-label', v.titulo);
    d.innerHTML = '<div class="caja"><div class="ico">' + v.icono + '</div><h3>' + v.titulo + '</h3><p>' + v.texto + '</p><div class="dos"><button type="button" class="btn principal si">' + (v.si || 'Sí') + '</button> <button type="button" class="btn no">' + (v.no || 'No') + '</button></div></div>';
    document.body.appendChild(d);
    function cerrar(fn) { d.classList.add('sale'); setTimeout(function () { d.remove(); }, 350); if (fn) fn(); }
    d.querySelector('.si').addEventListener('click', function () { cerrar(siFn); });
    d.querySelector('.no').addEventListener('click', function () { cerrar(noFn); });
    d.querySelector('.no').focus();
  }
  function destelloPantalla(color, ms) {
    var f = document.createElement('div'); f.className = 'hist-flash'; f.style.background = color || '#fff'; f.style.animationDuration = (ms || 900) + 'ms';
    document.body.appendChild(f); setTimeout(function () { f.remove(); }, (ms || 900) + 50);
  }
  function temblor(ms) { ciudad.classList.add('tiembla'); setTimeout(function () { ciudad.classList.remove('tiembla'); }, ms || 800); }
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

  /* (La energía ahora es el puzle de carros: js/carros.js) */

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
    // bolas de fuego, ondas de choque y rayos
    var bv = [];
    bolas.forEach(function (b) { b.edad += dt; if (b.edad >= b.dur) return; var f = b.edad / b.dur, d = b.r * 2 * (0.25 + 0.75 * Math.sqrt(f)) * escala; cx.globalAlpha = Math.max(0, 1 - f * f); cx.drawImage(sprite(b.c), b.x * escala - d / 2, b.y * escala - d / 2, d, d); bv.push(b); });
    bolas = bv;
    var ov = [];
    ondas.forEach(function (o) { o.edad += dt; if (o.edad >= o.dur) return; var f = o.edad / o.dur, e = 1 - Math.pow(1 - f, 2.2); cx.globalAlpha = 1 - f; cx.strokeStyle = o.c; cx.lineWidth = Math.max(1, o.w * (1 - f) * escala); cx.beginPath(); cx.ellipse(o.x * escala, o.y * escala, o.rmax * e * escala, o.rmax * e * 0.55 * escala, 0, 0, 6.2832); cx.stroke(); ov.push(o); });
    ondas = ov;
    var rv = [];
    rayos.forEach(function (q) { q.edad += dt; if (q.edad >= q.vida) return; cx.globalAlpha = 1 - q.edad / q.vida; cx.strokeStyle = q.c; cx.lineWidth = 2.6 * escala; cx.lineJoin = 'round'; cx.beginPath(); q.pts.forEach(function (p, i) { if (i) cx.lineTo(p[0] * escala, p[1] * escala); else cx.moveTo(p[0] * escala, p[1] * escala); }); cx.stroke(); cx.lineWidth = 6 * escala; cx.globalAlpha *= 0.25; cx.stroke(); rv.push(q); });
    rayos = rv;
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
    // humo oscuro (se dibuja sin brillo aditivo)
    cx.globalCompositeOperation = 'source-over';
    var hv = [];
    humos.forEach(function (m) { m.edad += dt; if (m.edad >= m.vida) return; m.x += m.vx * dt; m.y += m.vy * dt; var f = m.edad / m.vida, d = m.r * (1 + f) * 2 * escala; cx.globalAlpha = Math.sin(Math.PI * Math.min(1, f * 1.2)) * 0.5; cx.drawImage(spriteHumo(), m.x * escala - d / 2, m.y * escala - d / 2, d, d); hv.push(m); });
    humos = hv;
    // frutas que caen del cajón (con rebote y desvanecimiento)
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
      app = a; ciudad = $('#ciudad'); capa = $('#retosCapa'); cv = $('#retosCanvas'); cx = cv.getContext('2d');
      crearCielo(); crearSiembra();
      medir(); if (window.ResizeObserver) new ResizeObserver(medir).observe(cv); else window.addEventListener('resize', medir);
      document.addEventListener('pointermove', mueveArrastre);
      document.addEventListener('pointerup', sueltaArrastre);
      document.addEventListener('pointercancel', sueltaArrastre);
      window.__retos = {
        cielo: cielo, siembra: siembra, CIELO: CIELO, ZONA: ZONA, HOME: HOME, frutas: function () { return frutas; },
        fijar: function (id, x, y) { cielo.objs[id].fijo = [x, y]; }
      };
    },
    fx: { particula: particula, humo: humo, lluvia: lluviaIntensa, estallido: estallido, bola: bola, onda: onda, rayo: rayo, melo: melo, aviso: aviso, confirmar: confirmar, destello: destelloPantalla, temblor: temblor, completar: function () { return completar.apply(null, arguments); }, aBase: aBase, resultado: function () { return resultado(); }, hecho: hecho },
    actualizar: function () {
      if (!ciudad) return;
      estadoSiembra();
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
