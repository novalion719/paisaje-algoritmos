/* La siembra con física real.
   Una caja 3D con alimentos (tomates, zanahorias o mazorcas) se arrastra con clic sostenido.
   - Los alimentos son objetos con peso: se mueven dentro de la caja, chocan con las paredes y entre sí.
   - Si el movimiento es brusco, salen despedidos, caen al suelo, ruedan y se pierden.
   - Solo si caen sobre el suelo de cultivo (marcado con carteles) se siembran. Para soltarlos hay que sacudir la caja allí.
   - Cada caja que se siembra (o se pierde) se reemplaza por otra, hasta sembrar las 3 (tomate, zanahoria, maíz).
   Medidas en píxeles de la imagen de fondo (1344 x 756); la altura (z) va hacia arriba en pantalla. */
(function () {
  'use strict';
  var AN = 1344, AL = 756;
  var HOME = { x: 520, y: 716 }, ZONA = { x: 1240, y: 300, r: 125 };
  var PARCELAS = [[1232, 236], [1276, 312], [1214, 374]], LETREROS = [[1190, 392], [1314, 352], [1300, 214]];
  var CULT = ['tomate', 'zanahoria', 'maiz'], N_FRUTAS = [6, 6, 5], NOMBRE = { tomate: 'tomates', zanahoria: 'zanahorias', maiz: 'mazorcas' };
  var HW = 29, HD = 16.5, WH = 18, R = 6.2, G = 900, ESC = 0.618, FE = 0.243, HOP = 235, ARRASTRE = { tomate: 3.2, zanahoria: 6.5, maiz: 6.5 };
  var ciudad = null, capa = null, cv = null, cx = null, fx = null, escala = 1, activo = false, ultimo = 0, imgs = {};
  var s = { x: HOME.x, y: HOME.y, tx: HOME.x, ty: HOME.y, vx: 0, vy: 0, arr: null, frutas: [], caja: null, hechas: 0, brotes: [], parcelas: [], letreros: [], el: null, derrames: 0, tZona: 0, avisoSacudir: false, terminada: false };

  function $(s_) { return document.querySelector(s_); }
  function cfg() { return Almacen.estado.config; }
  function pct(v, t) { return (v / t * 100) + '%'; }
  function aBase(e) { var r = ciudad.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * AN, y: (e.clientY - r.top) / r.height * AL }; }
  function enZona(x, y) { return Math.hypot(x - ZONA.x, y - ZONA.y) < ZONA.r; }
  function hecho() { return Almacen.estado.retos.siembra; }

  /* ---------- cajas ---------- */
  function nuevaCaja() {
    if (s.hechas >= 3 || hecho()) return;
    var c = CULT[s.hechas], n = N_FRUTAS[s.hechas];
    s.x = s.tx = HOME.x; s.y = s.ty = HOME.y; s.vx = s.vy = 0; s.arr = null; s.tZona = 0; s.avisoSacudir = false;
    s.caja = { cultivo: c, plantadas: 0, perdidas: 0, vacia: false, tVacia: 0, alpha: 0, nace: 0 };
    s.frutas = [];
    for (var i = 0; i < n; i++) s.frutas.push({ tipo: c, x: s.x + (Math.random() - 0.5) * HW * 1.1, y: s.y + (Math.random() - 0.5) * HD * 0.9, z: 26 + i * 15, vx: 0, vy: 0, vz: 0, en: true, rot: Math.random() * 6.28, estado: 'v', t: 0, aterrizo: false });
    s.el.style.display = ''; posEl(); despertar();
  }
  function posEl() { s.el.style.left = pct(s.x, AN); s.el.style.top = pct(s.y - 8, AL); }

  /* ---------- arrastrar ---------- */
  function empezar(e) {
    if (hecho() || !s.caja || s.caja.vacia || s.arr || s.caja.alpha < 0.5) return;
    e.preventDefault();
    var p = aBase(e);
    s.arr = { dx: s.x - p.x, dy: s.y - p.y }; s.tx = p.x + s.arr.dx; s.ty = p.y + s.arr.dy;
    s.el.classList.add('lleva'); try { s.el.setPointerCapture(e.pointerId); } catch (er) {}
  }
  function mueve(e) { if (!s.arr) return; var p = aBase(e); s.tx = Math.max(20, Math.min(AN - 20, p.x + s.arr.dx)); s.ty = Math.max(30, Math.min(AL - 20, p.y + s.arr.dy)); }
  function suelta() { if (!s.arr) return; s.arr = null; s.el.classList.remove('lleva'); s.letreros.forEach(function (l) { l.classList.remove('cerca'); }); }

  /* ---------- física ---------- */
  function aterrizar(f) {
    if (f.aterrizo) return; f.aterrizo = true;
    if (enZona(f.x, f.y)) { f.estado = 'planta'; f.t = 0; Sonidos.efecto('semilla', cfg()); }
    else { f.estado = 'perdida'; f.t = 0; }
  }
  // un golpe fuerte contra la pared lo hace saltar por encima del borde (con alcance limitado)
  function saltar(f, v, ex, ey) {
    f.vz = Math.max(f.vz, Math.min(250, v * 0.5)); f.vx += ex * Math.min(150, v * 0.2); f.vy += ey * Math.min(130, v * 0.18);
    f.vx = Math.max(-270, Math.min(270, f.vx)); f.vy = Math.max(-230, Math.min(230, f.vy));
  }
  function pasoFruta(f, h, B) {
    f.vz -= G * h; f.x += f.vx * h; f.y += f.vy * h; f.z += f.vz * h;
    var dx = f.x - B.x, dy = f.y - B.y, v;
    if (f.en) {
      if (f.z < WH + R * 0.5) {
        var lx = HW - R, ly = HD - R * 0.8;
        if (dx > lx) { f.x = B.x + lx; v = f.vx - B.vx; if (v > 0) { f.vx = B.vx - v * 0.3; if (v > HOP) saltar(f, v, 1, 0); } }
        else if (dx < -lx) { f.x = B.x - lx; v = f.vx - B.vx; if (v < 0) { f.vx = B.vx - v * 0.3; if (-v > HOP) saltar(f, -v, -1, 0); } }
        if (dy > ly) { f.y = B.y + ly; v = f.vy - B.vy; if (v > 0) { f.vy = B.vy - v * 0.3; if (v > HOP) saltar(f, v, 0, 1); } }
        else if (dy < -ly) { f.y = B.y - ly; v = f.vy - B.vy; if (v < 0) { f.vy = B.vy - v * 0.3; if (-v > HOP) saltar(f, -v, 0, -1); } }
      } else if (Math.abs(dx) > HW + R * 0.2 || Math.abs(dy) > HD + R * 0.2) { f.en = false; f.libre = 0.7; }
      if (f.z < 3 && f.vz <= 0) { f.z = 3; f.vz = f.vz < -70 ? -f.vz * 0.38 : 0; var k = Math.min(1, 5 * h); f.vx += (B.vx - f.vx) * k; f.vy += (B.vy - f.vy) * k; }
    } else {
      if (f.z > 0.5) { var aire = Math.exp(-2.6 * h); f.vx *= aire; f.vy *= aire; }   // el aire frena el vuelo
      if (f.libre > 0) f.libre -= h;
      if (f.z < WH && !(f.libre > 0) && Math.hypot(B.vx, B.vy) < 160 && Math.abs(dx) < HW + R && Math.abs(dy) < HD + R * 0.8) {      // choca con la caja desde fuera (si está quieta)
        var px = HW + R - Math.abs(dx), py = HD + R * 0.8 - Math.abs(dy);
        if (px < py) { f.x = B.x + Math.sign(dx || 1) * (HW + R); f.vx = -f.vx * 0.35; } else { f.y = B.y + Math.sign(dy || 1) * (HD + R * 0.8); f.vy = -f.vy * 0.35; }
      }
      if (f.z <= 0 && f.vz <= 0) {
        f.z = 0;
        if (f.vz < -80) { f.vz = -f.vz * 0.42; aterrizar(f); } else { f.vz = 0; aterrizar(f); }
        var c = Math.exp(-(ARRASTRE[f.tipo] || 3) * h); f.vx *= c; f.vy *= c;
      }
      if (f.z >= WH * 0.8 && Math.abs(dx) < HW - R && Math.abs(dy) < HD - R * 0.8) f.en = true;   // cae de nuevo dentro de la caja
    }
    if (!f.en) { f.vx = Math.max(-300, Math.min(300, f.vx)); f.vy = Math.max(-260, Math.min(260, f.vy)); }
    if (f.tipo === 'tomate') f.rot += f.vx * h / R; else if (Math.hypot(f.vx, f.vy) > 25) f.rot = Math.atan2(f.vy * 0.8, f.vx);
  }
  function choques(h) {
    var fr = s.frutas;
    for (var i = 0; i < fr.length; i++) for (var j = i + 1; j < fr.length; j++) {
      var a = fr[i], b = fr[j], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), m = 2 * R * 0.92;
      if (d < 0.001) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; dz = 0.3; d = Math.sqrt(dx * dx + dy * dy + dz * dz); }
      if (d < m && d > 0.001) {
        var nx = dx / d, ny = dy / d, nz = dz / d, so = (m - d) / 2;
        a.x -= nx * so; a.y -= ny * so; a.z -= nz * so; b.x += nx * so; b.y += ny * so; b.z += nz * so;
        var rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz;
        if (rv < 0) { var im = Math.min(140, -(1.35) * rv / 2); a.vx -= im * nx; a.vy -= im * ny; a.vz -= im * nz; b.vx += im * nx; b.vy += im * ny; b.vz += im * nz; }
      }
    }
  }
  function simular(dt) {
    var B = { x: s.x, y: s.y, vx: 0, vy: 0 };
    if (s.arr && s.caja && !s.caja.vacia) {
      var ox = s.x, oy = s.y, k = Math.min(1, 14 * dt);
      s.x += (s.tx - s.x) * k; s.y += (s.ty - s.y) * k;
      s.vx = (s.x - ox) / dt; s.vy = (s.y - oy) / dt; posEl();
    } else { s.vx *= 0.5; s.vy *= 0.5; }
    B.x = s.x; B.y = s.y; B.vx = s.vx; B.vy = s.vy;
    var pasos = Math.max(1, Math.ceil(dt / 0.007)), h = dt / pasos;
    for (var p = 0; p < pasos; p++) { s.frutas.forEach(function (f) { if (f.estado === 'v' || f.estado === 'planta') pasoFruta(f, h, B); }); choques(h); }
    // resolver los alimentos que ya cayeron
    var restantes = [];
    s.frutas.forEach(function (f) {
      if (f.estado === 'planta') { f.t += dt; if (f.t > 0.9 && Math.hypot(f.vx, f.vy) < 40) { brotar(f); return; } }
      else if (f.estado === 'perdida') { f.t += dt; if (f.t > 1.6) { if (s.caja) s.caja.perdidas++; return; } }
      restantes.push(f);
    });
    s.frutas = restantes;
    var c = s.caja;
    if (!c) return;
    c.nace = Math.min(1, c.nace + dt * 3); c.alpha = c.vacia ? Math.max(0, c.alpha - dt * 2.2) : Math.min(1, c.alpha + dt * 3);
    if (!c.vacia && !s.frutas.length) { c.tVacia += dt; if (c.tVacia > 0.5) vaciaCaja(); }
    // ayuda: demasiado tiempo en el campo sin soltar nada
    if (s.arr && enZona(s.x, s.y) && !c.vacia) { s.tZona += dt; if (s.tZona > 5 && !s.avisoSacudir) { s.avisoSacudir = true; fx.melo('Sacude el cajón con fuerza para soltar las semillas sobre el campo.'); } }
    var dentro = !!s.arr && enZona(s.x, s.y); s.letreros.forEach(function (l) { l.classList.toggle('cerca', dentro); });
    if (c.vacia && c.alpha <= 0) { s.caja = null; s.el.style.display = 'none'; }
  }
  function brotar(f) {
    var b = document.createElement('span'); b.className = 'ret-brote'; b.textContent = '🌱'; b.style.left = pct(f.x, AN); b.style.top = pct(f.y, AL);
    capa.appendChild(b); s.brotes.push(b);
    var emoji = { tomate: '🍅', zanahoria: '🥕', maiz: '🌽' }[f.tipo]; setTimeout(function () { b.textContent = emoji; b.classList.add('crece'); }, 1800);
    fx.estallido(f.x, f.y, '#9dff8a', 8); Sonidos.efecto('planta', cfg());
    if (s.caja) s.caja.plantadas++;
  }
  function vaciaCaja() {
    var c = s.caja; c.vacia = true; suelta();
    if (c.plantadas >= 3) {
      s.hechas++; fx.melo(s.hechas >= 3 ? '¡Sembraste los tres cultivos!' : '¡Bien sembrado! Ahora llega otra caja con ' + NOMBRE[CULT[s.hechas]] + '.');
      if (s.hechas >= 3) setTimeout(terminar, 2600); else setTimeout(nuevaCaja, 1300);
    } else {
      s.derrames++;
      if (s.derrames === 1 || s.derrames % 3 === 0) fx.melo(c.plantadas ? 'Cayeron pocas en el campo. Llega otra caja: sacúdela sobre el suelo de cultivo.' : '¡Se cayó todo fuera del campo! Llega otra caja: llévala despacio.');
      Sonidos.efecto('error', cfg()); setTimeout(nuevaCaja, 1300);
    }
  }
  function terminar() {
    if (s.terminada) return; s.terminada = true;
    s.brotes.forEach(function (b) { b.remove(); }); s.brotes = [];
    fx.completar('siembra', '¡Sembraste todo el campo! Los cultivos florecieron y salieron luciérnagas.');
  }

  /* ---------- dibujo ---------- */
  function dibujar() {
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
    var c = s.caja; if (!c || !imgs.fondo || !imgs.fondo.complete) return;
    var e = escala, sc = ESC * (0.4 + 0.6 * c.nace);
    cx.globalAlpha = Math.max(0, c.alpha);
    cx.fillStyle = 'rgba(0,0,0,.30)'; cx.beginPath(); cx.ellipse(s.x * e, (s.y + 3) * e, (HW + 7) * e * sc / ESC, (HD + 6) * e * sc / ESC, 0, 0, 6.2832); cx.fill();
    function capaCaja(img) { cx.drawImage(img, (s.x - 110 * sc) * e, (s.y - 100 * sc) * e, 220 * sc * e, 200 * sc * e); }
    function fruta(f) {
      var im = imgs[f.tipo]; if (!im || !im.complete) return;
      var w = im.naturalWidth * FE * e, hh = im.naturalHeight * FE * e;
      cx.fillStyle = 'rgba(0,0,0,' + (0.28 * Math.max(0, 1 - f.z / 70)) + ')'; cx.beginPath(); cx.ellipse(f.x * e, (f.en ? s.y + 2 : f.y + 2) * e, R * e * 0.95, R * e * 0.5, 0, 0, 6.2832); cx.fill();
      var al = f.estado === 'perdida' ? Math.max(0, 1 - (f.t - 0.9) / 0.7) : 1;
      cx.globalAlpha = Math.max(0, c.alpha) * al;
      cx.save(); cx.translate(f.x * e, (f.y - f.z - R * 0.3) * e); cx.rotate(f.tipo === 'tomate' ? f.rot * 0.35 : f.rot); cx.drawImage(im, -w / 2, -hh / 2, w, hh); cx.restore();
      cx.globalAlpha = Math.max(0, c.alpha);
    }
    capaCaja(imgs.fondo);
    s.frutas.filter(function (f) { return f.en; }).sort(function (a, b) { return a.y - b.y; }).forEach(fruta);
    capaCaja(imgs.frente);
    s.frutas.filter(function (f) { return !f.en; }).sort(function (a, b) { return a.y - b.y; }).forEach(fruta);
    cx.globalAlpha = 1;
  }

  /* ---------- bucle ---------- */
  function medir() {
    if (!cv) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round((cv.clientWidth || 1) * dpr); cv.height = Math.round((cv.clientHeight || 1) * dpr);
    escala = (cv.clientWidth || 1) / AN * dpr;
  }
  function bucle(t) {
    if (!activo) return;
    var pant = $('#pantalla-algoritmos');
    if (!pant || pant.hidden) { activo = false; return; }
    var dt = Math.min(0.04, Math.max(0.001, (t - ultimo) / 1000)); ultimo = t;
    if (s.caja) { simular(dt); dibujar(); requestAnimationFrame(bucle); }
    else { dibujar(); activo = false; }
  }
  function despertar() { if (activo || !cv) return; activo = true; ultimo = performance.now(); requestAnimationFrame(bucle); }

  function crear() {
    ['fondo', 'frente'].forEach(function (n) { var i = new Image(); i.src = 'assets/ciudad/caja-' + n + '.webp'; imgs[n] = i; });
    CULT.forEach(function (n) { var i = new Image(); i.src = 'assets/ciudad/fruta-' + n + '.webp'; imgs[n] = i; });
    LETREROS.forEach(function (p) {
      var l = document.createElement('div'); l.className = 'ret-letrero'; l.style.left = pct(p[0], AN); l.style.top = pct(p[1], AL);
      l.innerHTML = '<svg viewBox="0 0 40 52"><rect x="18" y="22" width="4" height="30" fill="#7a4a1c"/><rect x="3" y="5" width="34" height="22" rx="3" fill="#c8964f" stroke="#ffe3b0" stroke-width="2"/><path d="M13 22 q7 -3 14 0 M20 22 v-8 M20 17 q-5 -5 -9 -2 q4 5 9 2 M20 17 q5 -5 9 -2 q-4 5 -9 2" fill="none" stroke="#2f8a3a" stroke-width="2.2" stroke-linecap="round"/></svg>';
      capa.appendChild(l); s.letreros.push(l);
    });
    PARCELAS.forEach(function (p) {
      var e = document.createElement('div'); e.className = 'ret-parcela'; e.style.left = pct(p[0], AN); e.style.top = pct(p[1], AL);
      e.innerHTML = '<span class="aro"></span><span class="sim">🌱</span>'; capa.appendChild(e); s.parcelas.push(e);
    });
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ret-caja'; b.setAttribute('aria-label', 'Caja de alimentos: arrástrala despacio y sacúdela sobre el campo');
    b.style.display = 'none'; b.addEventListener('pointerdown', empezar); capa.appendChild(b); s.el = b;
  }

  window.Cosecha = {
    iniciar: function () {
      ciudad = $('#ciudad'); capa = $('#retosCapa'); fx = Retos.fx;
      cv = document.createElement('canvas'); cv.id = 'cosechaCanvas'; cv.setAttribute('aria-hidden', 'true'); ciudad.insertBefore(cv, $('#retosCapa'));
      cx = cv.getContext('2d'); crear(); medir();
      if (window.ResizeObserver) new ResizeObserver(medir).observe(cv); else window.addEventListener('resize', medir);
      document.addEventListener('pointermove', mueve); document.addEventListener('pointerup', suelta); document.addEventListener('pointercancel', suelta);
      window.__cosecha = { s: s, ZONA: ZONA, HOME: HOME, HW: HW, HD: HD, enZona: enZona };
    },
    // refleja el estado guardado
    estado: function () {
      if (!ciudad) return;
      var h = hecho();
      s.letreros.forEach(function (l) { l.style.display = h ? 'none' : ''; });
      if (h) {
        s.terminada = true; s.caja = null; s.el.style.display = 'none'; s.frutas = [];
        s.brotes.forEach(function (b) { b.remove(); }); s.brotes = [];
        s.parcelas.forEach(function (e, i) { e.classList.add('plantada', 'florecida'); e.querySelector('.sim').textContent = ['🍅', '🥕', '🌽'][i]; });
      } else if (!s.caja && !s.terminada) { nuevaCaja(); }
      else despertar();
    }
  };
})();
