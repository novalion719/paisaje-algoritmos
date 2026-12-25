/* Retos del paisaje: tres secretos opcionales dentro de la ciudad (no puntúan).
   Cada uno sigue una regla, así que si te equivocas no pasa nada:
     1. El cielo   – encontrar tres objetos lejanos (estrella fugaz, ovni, globo) -> estrellas fugaces suaves al fondo
     2. La energía – llevar el carrito por las vías hasta la estación (hay caminos sin salida) -> farolas y vías encendidas
     3. La siembra – llevar la caja de alimentos con cuidado y sacudirla sobre el campo (física real, js/cosecha.js) -> los cultivos florecen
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
    if (window.Rend) n = Rend.n(n); if (parts.length > 900 * (window.Rend ? Rend.k : 1)) return;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.283, v = 20 + Math.random() * 110;
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25, vida: 1.6 + Math.random() * 1.5, edad: 0, r: 0.9 + Math.pow(Math.random(), 2) * 3, c: color, g: 22 });
    }
    despertar();
  }
  function particula(x, y, vx, vy, color, vida, r) { if (parts.length > 900 * (window.Rend ? Rend.k : 1)) return; parts.push({ x: x, y: y, vx: vx, vy: vy, vida: vida || 1, edad: 0, r: r || 1.6, c: color || '#fff', g: 0 }); }
  function humo(x, y, vx, vy, r, vida) { humos.push({ x: x, y: y, vx: vx, vy: vy, r: r || 14, vida: vida || 2, edad: 0 }); despertar(); }
  function lluviaIntensa(n) { for (var i = 0; i < n; i++) setTimeout(nuevaLluvia, i * 120); }
  function bola(x, y, rad, dur, color) { bolas.push({ x: x, y: y, r: rad, dur: dur, edad: 0, c: color || '#ffb347' }); despertar(); }
  function onda(x, y, rmax, dur, color, ancho) { ondas.push({ x: x, y: y, rmax: rmax, dur: dur, edad: 0, c: color || '#fff6c0', w: ancho || 4 }); despertar(); }
  // Rayo: camino irregular (desplazamiento del punto medio), ramas al azar y brillo (bloom)
  function zig(x1, y1, x2, y2, amp) {
    var pts = [[x1, y1], [x2, y2]], desp = Math.hypot(x2 - x1, y2 - y1) * 0.2 * amp;
    for (var it = 0; it < 5; it++) {
      var np = [pts[0]];
      for (var i = 0; i < pts.length - 1; i++) {
        var p = pts[i], q = pts[i + 1], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, off = (Math.random() - 0.5) * desp;
        np.push([(p[0] + q[0]) / 2 - dy / l * off, (p[1] + q[1]) / 2 + dx / l * off], q);
      }
      pts = np; desp *= 0.52;
    }
    return pts;
  }
  function rayo(x1, y1, x2, y2, color, op) {
    op = op || {}; var amp = op.peq ? 0.9 : 1, lineas = [{ pts: zig(x1, y1, x2, y2, amp), g: 1 }], n = op.peq ? 1 : Math.max(1, Math.round((3 + Math.floor(Math.random() * 5)) * (window.Rend ? Rend.k : 1)));
    var pr = lineas[0].pts;
    for (var k = 0; k < n; k++) {
      var i = 3 + Math.floor(Math.random() * (pr.length - 8)), o = pr[i], ang = Math.atan2(y2 - y1, x2 - x1) + (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.8), len = Math.hypot(x2 - x1, y2 - y1) * (0.12 + Math.random() * 0.26);
      var rb = zig(o[0], o[1], o[0] + Math.cos(ang) * len, o[1] + Math.sin(ang) * len, 0.8); lineas.push({ pts: rb, g: 0.55 });
      if (Math.random() < 0.4 && rb.length > 10) { var j = 4 + Math.floor(Math.random() * (rb.length - 8)), o2 = rb[j], a2 = ang + (Math.random() - 0.5) * 1.4, l2 = len * 0.45; lineas.push({ pts: zig(o2[0], o2[1], o2[0] + Math.cos(a2) * l2, o2[1] + Math.sin(a2) * l2, 0.7), g: 0.32 }); }
    }
    rayos.push({ lineas: lineas, edad: 0, vida: op.vida || (op.peq ? 0.12 : 0.34) + Math.random() * 0.14, c: color || '#ff5a5a', k: op.peq ? 0.5 : (op.grueso ? 2.5 : 1.45), fin: [x2, y2], pulso: Math.random() * 6 });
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
  // un aviso a la vez: los demás esperan su turno (y a que se cierren los paneles)
  var enCola = [], reloj = null;
  function aviso(v) { enCola.push(v); turno(); }
  function turno() {
    if (!enCola.length) return; if (document.querySelector('.ret-aviso, .bomba-ov, .apoc-fin')) { if (!reloj) reloj = setTimeout(function () { reloj = null; turno(); }, 350); return; }
    mostrarAviso(enCola.shift()); if (enCola.length) turno();
  }
  function mostrarAviso(v) {
    var d = document.createElement('div');
    d.className = 'ret-aviso'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-label', v.titulo);
    d.innerHTML = '<div class="caja"><div class="ico">' + v.icono + '</div><h3>' + v.titulo + '</h3><p>' + v.texto + '</p><button type="button" class="btn principal">Continuar</button></div>';
    document.body.appendChild(d); if (window.Hablar) Hablar(v.titulo + '. ' + v.texto, false);
    var b = d.querySelector('button');
    function cerrar() { d.classList.add('sale'); setTimeout(function () { d.remove(); }, 350); document.removeEventListener('keydown', tecla); }
    function tecla(e) { if (e.key === 'Escape' || e.key === 'Enter') cerrar(); }
    b.addEventListener('click', cerrar); document.addEventListener('keydown', tecla); b.focus();
    Sonidos.efecto('carga', cfg());
  }
  function nuevaLluvia() {
    lluvia.push({ x: 120 + Math.random() * (AN - 40), y: 22 + Math.random() * 64, v: 95 + Math.random() * 70, l: 34 + Math.random() * 40, a: 0.7 + Math.random() * 0.3, r: 0.9 + Math.random() * 0.9 });
  }

  /* (La energía ahora es el puzle de carros: js/carros.js) */

  /* ================= 3. LA SIEMBRA (ahora con física real: js/cosecha.js) ================= */
  function estadoSiembra() {
    var h = hecho('siembra');
    ciudad.classList.toggle('ret-siembra', h);
    if (window.Cosecha) Cosecha.estado();
    if (h && !luciernagas.length) for (var i = 0; i < 26; i++) luciernagas.push({ x: 1120 + Math.random() * 210, y: 180 + Math.random() * 230, fase: Math.random() * 6.28, v: 6 + Math.random() * 12, ang: Math.random() * 6.28, r: 1 + Math.random() * 1.6 });
  }

  /* ================= Resultado común ================= */
  function resultado() {
    var n = Almacen.retosHechos(), t = $('#textoSecretos');
    if (t) { t.hidden = n === 0; t.textContent = '✨ Secretos del paisaje: ' + n + ' de 3'; }
    // la ciudad sigue de noche (el amanecer solo llega con el final bueno): al completar los 3 secretos solo brilla un poco más
    var completo = n >= 3, ya = ciudad.classList.contains('ret-secretos-completos');
    ciudad.classList.toggle('ret-secretos-completos', completo);
    if (completo && !ya) {
      Sonidos.efecto('final', cfg());
      setTimeout(function () { melo('¡Descubriste los tres secretos del paisaje! La ciudad brilla más.'); }, 1500);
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
    if (window.Mundo && Mundo.mudo()) { parts = []; lluvia = []; bolas = []; ondas = []; rayos = []; humos = []; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); requestAnimationFrame(paso); return; }   // desierto: ni chispas ni estrellas de la ciudad
    if (!hecho('cielo') && !(window.Mundo && Mundo.muerto())) moverCielo(t, dt);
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
    ondas.forEach(function (o) {
      o.edad += dt; if (o.edad >= o.dur) return;
      var f = o.edad / o.dur, e = 1 - Math.pow(1 - f, 2.2), r = o.rmax * e * escala, ry = r * 0.55, ox = o.x * escala, oy = o.y * escala, fa = 1 - f;
      cx.save(); cx.globalCompositeOperation = 'lighter';
      // banda de aire comprimido (relleno suave en el borde) y dos aros
      if (!window.Rend || Rend.nivel === 0) { var bw = Math.max(6, o.w * 7 * (1 - f * 0.6)) * escala, g = cx.createRadialGradient(ox, oy, Math.max(0, r - bw), ox, oy, r + bw * 0.4);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.75, 'rgba(255,240,200,' + (0.2 * fa) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
        cx.save(); cx.translate(0, oy * (1 - 1 / 0.55)); cx.scale(1, 0.55); cx.fillStyle = g; cx.beginPath(); cx.arc(ox, oy / 0.55, r + bw * 0.4, 0, 6.2832); cx.fill(); cx.restore(); }
      cx.strokeStyle = o.c; cx.globalAlpha = 0.25 * fa; cx.lineWidth = Math.max(3, o.w * 6 * fa * escala); cx.beginPath(); cx.ellipse(ox, oy, r, ry, 0, 0, 6.2832); cx.stroke();
      cx.globalAlpha = fa; cx.lineWidth = Math.max(1.5, o.w * 2.4 * fa * escala);
      cx.beginPath(); cx.ellipse(ox, oy, r, ry, 0, 0, 6.2832); cx.stroke();
      cx.strokeStyle = '#ffffff'; cx.globalAlpha = 0.75 * fa; cx.lineWidth = Math.max(1, o.w * 0.9 * fa * escala);
      cx.beginPath(); cx.ellipse(ox, oy, r * 0.97, ry * 0.97, 0, 0, 6.2832); cx.stroke();
      cx.restore(); ov.push(o);
    });
    ondas = ov;
    var rv = [];
    rayos.forEach(function (q) {
      q.edad += dt; if (q.edad >= q.vida) return;
      var fa = (1 - q.edad / q.vida) * (0.5 + 0.5 * Math.abs(Math.sin(q.edad * 38 + q.pulso)));   // parpadea como un rayo de verdad
      fa = Math.min(1, fa * 1.25);
      cx.lineJoin = 'round'; cx.lineCap = 'round'; cx.globalCompositeOperation = 'lighter';
      q.lineas.forEach(function (l) {
        function trazo() { cx.beginPath(); l.pts.forEach(function (p, i) { if (i) cx.lineTo(p[0] * escala, p[1] * escala); else cx.moveTo(p[0] * escala, p[1] * escala); }); cx.stroke(); }
        cx.strokeStyle = q.c;
        if (!window.Rend || Rend.nivel < 2) { cx.globalAlpha = 0.1 * fa; cx.lineWidth = 46 * l.g * q.k * escala; trazo(); }
        cx.globalAlpha = 0.22 * fa; cx.lineWidth = 24 * l.g * q.k * escala; trazo();
        cx.globalAlpha = 0.6 * fa; cx.lineWidth = 9 * l.g * q.k * escala; trazo();
        cx.strokeStyle = '#ffffff'; cx.globalAlpha = Math.min(1, 1.4 * fa); cx.lineWidth = 3.2 * l.g * q.k * escala; trazo();
      });
      cx.shadowBlur = 0; cx.globalCompositeOperation = 'source-over';
      if (q.k >= 1.4) { var gr2 = cx.createRadialGradient(q.fin[0] * escala, q.fin[1] * escala, 0, q.fin[0] * escala, q.fin[1] * escala, 70 * q.k * escala); gr2.addColorStop(0, 'rgba(255,255,255,' + (0.55 * fa) + ')'); gr2.addColorStop(0.35, q.c.length === 7 ? q.c + '55' : 'rgba(255,200,120,.3)'); gr2.addColorStop(1, 'rgba(255,255,255,0)'); cx.globalAlpha = 1; cx.fillStyle = gr2; cx.fillRect(q.fin[0] * escala - 90 * q.k * escala, q.fin[1] * escala - 90 * q.k * escala, 180 * q.k * escala, 180 * q.k * escala); }
      rv.push(q);
    });
    rayos = rv;
    if (hecho('cielo') && cfg().animaciones && !(window.Mundo && Mundo.muerto())) {
      if (Math.random() < dt * 1.3) nuevaLluvia();
      var vl = [];
      lluvia.forEach(function (s) {
        s.x -= s.v * 0.74 * dt; s.y += s.v * 0.67 * dt;
        if (s.y > 130 || s.x < -60) return;
        var fa = Math.min(1, (s.y - 16) / 14, Math.max(0, (130 - s.y) / 30));
        var x1 = s.x * escala, y1 = s.y * escala, x2 = (s.x + s.l * 0.74) * escala, y2 = (s.y - s.l * 0.67) * escala;
        var g = cx.createLinearGradient(x1, y1, x2, y2);
        g.addColorStop(0, 'rgba(255,255,255,' + (s.a * fa) + ')'); g.addColorStop(1, 'rgba(160,210,255,0)');
        cx.globalAlpha = 1; cx.strokeStyle = g; cx.lineWidth = s.r * escala; cx.lineCap = 'round';
        cx.beginPath(); cx.moveTo(x1, y1); cx.lineTo(x2, y2); cx.stroke();
        cx.globalAlpha = fa; var d = 6.4 * escala; cx.drawImage(sprite('#cfe8ff'), x1 - d / 2, y1 - d / 2, d, d);
        // cola de chispas que se van apagando (como la estrella fugaz del cielo)
        if (fa > 0.2) for (var kk = 0; kk < 2; kk++) parts.push({ x: s.x - (Math.random() - 0.5) * 3, y: s.y + (Math.random() - 0.5) * 3, vx: (Math.random() - 0.5) * 12, vy: 5 + Math.random() * 10, vida: 0.6 + Math.random() * 0.7, edad: 0, r: 0.7 + Math.random() * 1.5, c: Math.random() < 0.5 ? '#fff3c4' : '#a8d4ff', g: 0 });
        vl.push(s);
      });
      lluvia = vl;
    }
    if (hecho('siembra') && cfg().animaciones && !(window.Mundo && Mundo.muerto())) {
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
    cx.globalAlpha = 1;
    requestAnimationFrame(paso);
  }
  function despertar() { if (activo || !cv) return; activo = true; ultimo = performance.now(); requestAnimationFrame(paso); }

  /* ================= API ================= */
  // sobre el desierto no se dibujan efectos de una ciudad que ya no existe
  function vivo(f) { return function () { if (window.Mundo && Mundo.mudo()) return; return f.apply(null, arguments); }; }
  window.Retos = {
    iniciar: function (a) {
      app = a; ciudad = $('#ciudad'); capa = $('#retosCapa'); cv = $('#retosCanvas'); cx = cv.getContext('2d');
      crearCielo();
      medir(); if (window.ResizeObserver) new ResizeObserver(medir).observe(cv); else window.addEventListener('resize', medir);
      window.__retos = {
        cielo: cielo, CIELO: CIELO,
        fijar: function (id, x, y) { cielo.objs[id].fijo = [x, y]; }
      };
    },
    fx: { rayoPeq: vivo(function (x1, y1, x2, y2, c) { rayo(x1, y1, x2, y2, c, { peq: true }); }), rayoGrueso: vivo(function (x1, y1, x2, y2, c) { rayo(x1, y1, x2, y2, c, { grueso: true, vida: 0.6 }); }), particula: vivo(particula), humo: vivo(humo), lluvia: vivo(lluviaIntensa), estallido: vivo(estallido), bola: vivo(bola), onda: vivo(onda), rayo: vivo(rayo), melo: melo, aviso: aviso, confirmar: confirmar, destello: vivo(destelloPantalla), temblor: vivo(temblor), completar: function () { return completar.apply(null, arguments); }, aBase: aBase, resultado: function () { return resultado(); }, hecho: hecho },
    descubrir: function (id) { var ob = cielo.objs[id]; if (ob) { if (!ob.x) { ob.x = 600; ob.y = 80; } tocarCielo(id); } },
    actualizar: function () {
      if (!ciudad) return;
      estadoSiembra();
      var vistos = Almacen.estado.hallazgos.cielo;
      Object.keys(cielo.objs).forEach(function (k) { if (hecho('cielo') || vistos.indexOf(k) >= 0) { cielo.objs[k].quitado = true; cielo.objs[k].el.style.display = 'none'; } });
      if (hecho('cielo')) ciudad.classList.add('ret-cielo-hecho');
      var n = Almacen.retosHechos(), t = $('#textoSecretos');
      if (t) { t.hidden = n === 0; t.textContent = '✨ Secretos del paisaje: ' + n + ' de 3'; }
      ciudad.classList.toggle('ret-secretos-completos', n >= 3);
      medir(); despertar();
    }
  };
})();
