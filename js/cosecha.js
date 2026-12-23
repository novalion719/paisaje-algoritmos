/* La siembra con física real.
   Una caja 3D con alimentos (tomates, zanahorias o mazorcas) se arrastra con clic sostenido.
   - Los alimentos son objetos con peso: se mueven dentro de la caja, chocan con las paredes y entre sí.
   - La caja es un cuerpo rígido que gira: si se agarra lejos del centro, el jalón la hace girar y las frutas se agitan.
     Lo más seguro es agarrarla por el centro.
   - Si el movimiento es brusco, los alimentos salen despedidos, caen al suelo, ruedan y se pierden.
   - Cada fruta se siembra solo en SU campo (marcado por un cartel con su dibujo). Para soltarlas hay que sacudir la caja allí.
   - Cada caja que se siembra (o se pierde) se reemplaza por otra con una fruta al azar de las que faltan, hasta sembrar las 3.
   Medidas en píxeles de la imagen de fondo (1344 x 756); la altura (z) va hacia arriba en pantalla.
   Las posiciones se guardan en pantalla (x, y); la física de la caja se calcula sobre el suelo (y / Q, con Q = sin 50°). */
(function () {
  'use strict';
  var AN = 1344, AL = 756, Q = 0.766;
  var HOME = { x: 520, y: 716 };
  // Cada fruta tiene su campo (elipse sobre la imagen) y su cartel
  var ZONAS = { tomate: { x: 1215, y: 328, rx: 118, ry: 54 }, zanahoria: { x: 1255, y: 240, rx: 118, ry: 52 }, maiz: { x: 1190, y: 262, rx: 118, ry: 52 } };
  var LETREROS = { tomate: [1170, 322], zanahoria: [1208, 236], maiz: [1150, 284] };
  var CULT = ['tomate', 'zanahoria', 'maiz'], N_FRUTAS = { tomate: 6, zanahoria: 6, maiz: 5 };
  var NOMBRE = { tomate: 'tomates', zanahoria: 'zanahorias', maiz: 'mazorcas' }, EMOJI = { tomate: '🍅', zanahoria: '🥕', maiz: '🌽' };
  var ZONA = { x: 0, y: 0, r: 0, rx: 0, ry: 0 };   // campo de la fruta que trae la caja actual
  var HWg = 29, HDg = 16.5 / Q, WH = 18, R = 6.2, G = 900, ESC = 0.618, FE = 0.243, HOP = 235, ARRASTRE = { tomate: 3.2, zanahoria: 6.5, maiz: 6.5 };
  var KV = 14, CV = 45, INERCIA = 3000, ZM = 6, NF = 18;       // resorte de la mano, inercia al girar, zona central sin giro, ángulos dibujados
  var ciudad = null, capa = null, cv = null, cx = null, fx = null, escala = 1, activo = false, ultimo = 0, imgs = {};
  var s = { x: HOME.x, y: HOME.y, tx: HOME.x, ty: HOME.y, vx: 0, vy: 0, vgx: 0, vgy: 0, ang: 0, w: 0, arr: null, frutas: [], caja: null, hechas: 0, listos: {}, ultimoTipo: null, brotes: [], parcelas: {}, letreros: {}, el: null, derrames: 0, tZona: 0, avisoSacudir: false, avisoGiro: false, avisoCampo: false, terminada: false };

  function $(s_) { return document.querySelector(s_); }
  function cfg() { return Almacen.estado.config; }
  function pct(v, t) { return (v / t * 100) + '%'; }
  function aBase(e) { var r = ciudad.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * AN, y: (e.clientY - r.top) / r.height * AL }; }
  function puntero(e) { var p = aBase(e); p.y += 8; return p; }   // el centro visual de la caja queda 8 px sobre el suelo
  function enElipse(x, y, z) { var a = (x - z.x) / z.rx, b = (y - z.y) / z.ry; return a * a + b * b < 1; }
  function enZona(x, y) { return enElipse(x, y, ZONA); }
  function hecho() { return Almacen.estado.retos.siembra; }
  function ponerZona(t) { var z = ZONAS[t]; ZONA.x = z.x; ZONA.y = z.y; ZONA.rx = z.rx; ZONA.ry = z.ry; ZONA.r = z.rx; }
  function marcarLetreros() {
    var cur = s.caja && !s.caja.vacia ? s.caja.cultivo : null;
    CULT.forEach(function (t) { var l = s.letreros[t]; if (!l) return; l.classList.toggle('activo', t === cur); l.classList.toggle('apagado', t !== cur); l.classList.toggle('hecho', !!s.listos[t]); });
  }

  /* ---------- cajas ---------- */
  function elegirTipo(tras) {
    var pend = CULT.filter(function (t) { return !s.listos[t]; });
    if (tras && s.ultimoTipo && pend.length > 1) pend = pend.filter(function (t) { return t !== s.ultimoTipo; });   // si se derramó, cambia la fruta
    return pend[Math.floor(Math.random() * pend.length)];
  }
  function nuevaCaja(tras) {
    if (s.hechas >= 3 || hecho()) return;
    var c = elegirTipo(tras), n = N_FRUTAS[c]; s.ultimoTipo = c; ponerZona(c);
    s.x = s.tx = HOME.x; s.y = s.ty = HOME.y; s.vx = s.vy = s.vgx = s.vgy = 0; s.ang = 0; s.w = 0; s.arr = null; s.tZona = 0; s.avisoSacudir = false; s.avisoGiro = false; s.avisoCampo = false;
    s.caja = { cultivo: c, plantadas: 0, perdidas: 0, vacia: false, tVacia: 0, alpha: 0, nace: 0 };
    s.frutas = [];
    for (var i = 0; i < n; i++) s.frutas.push({ tipo: c, x: s.x + (Math.random() - 0.5) * HWg * 1.1, y: s.y + (Math.random() - 0.5) * HDg * Q * 0.9, z: 26 + i * 15, vx: 0, vy: 0, vz: 0, en: true, rot: Math.random() * 6.28, estado: 'v', t: 0, aterrizo: false });
    s.el.style.display = ''; posEl(); marcarLetreros(); despertar();
  }
  function posEl() { s.el.style.left = pct(s.x, AN); s.el.style.top = pct(s.y - 8, AL); }

  /* ---------- arrastrar ---------- */
  function limitar(p) { return { x: Math.max(20, Math.min(AN - 20, p.x)), y: Math.max(30, Math.min(AL - 20, p.y)) }; }
  function empezar(e) {
    if (hecho() || !s.caja || s.caja.vacia || s.arr || s.caja.alpha < 0.5) return;
    e.preventDefault();
    var p = puntero(e), rx = p.x - s.x, ry = (p.y - s.y) / Q, ca = Math.cos(s.ang), sa = Math.sin(s.ang);
    var lx = ca * rx + sa * ry, ly = -sa * rx + ca * ry;           // punto de agarre en el sistema de la caja
    s.arr = { lx: Math.max(-HWg * 1.15, Math.min(HWg * 1.15, lx)), ly: Math.max(-HDg * 1.15, Math.min(HDg * 1.15, ly)) };
    var q = limitar(p); s.tx = q.x; s.ty = q.y;
    s.el.classList.add('lleva'); try { s.el.setPointerCapture(e.pointerId); } catch (er) {}
  }
  function mueve(e) { if (!s.arr) return; var q = limitar(puntero(e)); s.tx = q.x; s.ty = q.y; }
  function suelta() { if (!s.arr) return; s.arr = null; s.el.classList.remove('lleva'); CULT.forEach(function (t) { if (s.letreros[t]) s.letreros[t].classList.remove('cerca'); }); }
  function agarre() {                                              // posición del punto de agarre en el suelo y su palanca
    if (!s.arr) return null;
    var ca = Math.cos(s.ang), sa = Math.sin(s.ang), rx = ca * s.arr.lx - sa * s.arr.ly, ry = sa * s.arr.lx + ca * s.arr.ly;
    return { rx: rx, ry: ry, x: s.x + rx, y: s.y / Q + ry, d: Math.hypot(s.arr.lx, s.arr.ly) };
  }

  /* ---------- física ---------- */
  function aterrizar(f) {
    if (f.aterrizo) return; f.aterrizo = true;
    if (enElipse(f.x, f.y, ZONAS[f.tipo])) { f.estado = 'planta'; f.t = 0; Sonidos.efecto('semilla', cfg()); }
    else {
      f.estado = 'perdida'; f.t = 0;
      var otro = CULT.some(function (t) { return t !== f.tipo && enElipse(f.x, f.y, ZONAS[t]); });
      if (otro && !s.avisoCampo) { s.avisoCampo = true; fx.melo('Cada fruta crece en su propio campo: busca el cartel con su dibujo.'); }
    }
  }
  // un golpe fuerte contra la pared lo hace saltar por encima del borde (con alcance limitado)
  function saltar(f, v, ex, ey) {
    f.vz = Math.max(f.vz, Math.min(250, v * 0.5)); f.vx += ex * Math.min(150, v * 0.2); f.vy += ey * Math.min(130, v * 0.18);
    f.vx = Math.max(-270, Math.min(270, f.vx)); f.vy = Math.max(-230, Math.min(230, f.vy));
  }
  // choque contra una pared de la caja (normal n en el suelo, hacia fuera); devuelve el golpe relativo
  function pared(f, nx, ny, wvx, wvy) {
    var vfx = f.vx, vfy = f.vy / Q, vr = (vfx - wvx) * nx + (vfy - wvy) * ny;
    if (vr > 0) { vfx -= 1.3 * vr * nx; vfy -= 1.3 * vr * ny; f.vx = vfx; f.vy = vfy * Q; if (vr > HOP) saltar(f, vr, nx, ny * Q); }
  }
  function pasoFruta(f, h, B) {
    f.vz -= G * h; f.x += f.vx * h; f.y += f.vy * h; f.z += f.vz * h;
    var rgx = f.x - B.x, rgy = (f.y - B.y) / Q;
    var u = B.ca * rgx + B.sa * rgy, v = -B.sa * rgx + B.ca * rgy;        // posición de la fruta en el sistema de la caja
    var wvx = B.gvx - B.w * rgy, wvy = B.gvy + B.w * rgx;                 // velocidad de la pared junto a la fruta (suelo)
    var wsx = wvx, wsy = wvy * Q;
    function aMundo() { f.x = B.x + B.ca * u - B.sa * v; f.y = B.y + (B.sa * u + B.ca * v) * Q; }
    if (f.en) {
      if (f.z < WH + R * 0.5) {
        var lx = HWg - R, ly = HDg - R * 0.8, cam = false;
        if (u > lx) { u = lx; cam = true; pared(f, B.ca, B.sa, wvx, wvy); } else if (u < -lx) { u = -lx; cam = true; pared(f, -B.ca, -B.sa, wvx, wvy); }
        if (v > ly) { v = ly; cam = true; pared(f, -B.sa, B.ca, wvx, wvy); } else if (v < -ly) { v = -ly; cam = true; pared(f, B.sa, -B.ca, wvx, wvy); }
        if (cam) aMundo();
      } else if (Math.abs(u) > HWg + R * 0.2 || Math.abs(v) > HDg + R * 0.2) { f.en = false; f.libre = 0.7; }
      if (f.z < 3 && f.vz <= 0) { f.z = 3; f.vz = f.vz < -70 ? -f.vz * 0.38 : 0; var k = Math.min(1, 5 * h); f.vx += (wsx - f.vx) * k; f.vy += (wsy - f.vy) * k; }
    } else {
      if (f.z > 0.5) { var aire = Math.exp(-2.6 * h); f.vx *= aire; f.vy *= aire; }   // el aire frena el vuelo
      if (f.libre > 0) f.libre -= h;
      if (f.z < WH && !(f.libre > 0) && B.lenta && Math.abs(u) < HWg + R && Math.abs(v) < HDg + R * 0.8) {      // choca con la caja desde fuera (si está casi quieta)
        var pu = HWg + R - Math.abs(u), pv = HDg + R * 0.8 - Math.abs(v), nl;
        if (pu < pv) { u = Math.sign(u || 1) * (HWg + R); nl = [Math.sign(u), 0]; } else { v = Math.sign(v || 1) * (HDg + R * 0.8); nl = [0, Math.sign(v)]; }
        aMundo();
        var nx = B.ca * nl[0] - B.sa * nl[1], ny = B.sa * nl[0] + B.ca * nl[1], vr = (f.vx - wvx) * nx + (f.vy / Q - wvy) * ny;
        if (vr < 0) { f.vx = (f.vx - 1.35 * vr * nx); f.vy = (f.vy / Q - 1.35 * vr * ny) * Q; }
      }
      if (f.z <= 0 && f.vz <= 0) {
        f.z = 0;
        if (f.vz < -80) { f.vz = -f.vz * 0.42; aterrizar(f); } else { f.vz = 0; aterrizar(f); }
        var c = Math.exp(-(ARRASTRE[f.tipo] || 3) * h); f.vx *= c; f.vy *= c;
      }
      if (f.z >= WH * 0.8 && Math.abs(u) < HWg - R && Math.abs(v) < HDg - R * 0.8) f.en = true;   // cae de nuevo dentro de la caja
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
  // la caja es un cuerpo rígido en el suelo: la mano tira de un punto, y lejos del centro eso la hace girar
  function moverCaja(dt) {
    var ag = agarre();
    if (ag && s.caja && !s.caja.vacia) {
      var gvx = s.vgx - s.w * ag.ry, gvy = s.vgy + s.w * ag.rx;
      var a = 1 - Math.exp(-CV * dt), dvx = (KV * (s.tx - ag.x) - gvx) * a, dvy = (KV * (s.ty / Q - ag.y) - gvy) * a;   // la mano arrastra el punto agarrado
      s.vgx += dvx; s.vgy += dvy; var Fx = dvx / dt, Fy = dvy / dt;
      var F = Math.hypot(Fx, Fy), tau = ag.rx * Fy - ag.ry * Fx, brazo = F > 1e-3 ? tau / F : 0;   // brazo de palanca con signo
      var ef = Math.max(0, Math.abs(brazo) - ZM) * (brazo < 0 ? -1 : 1);                         // cerca del centro no gira
      s.w += (ef * F / INERCIA) * dt;
      s.w *= Math.exp(-6 * dt); s.vgx *= Math.exp(-1.5 * dt); s.vgy *= Math.exp(-1.5 * dt);
    } else { s.w *= Math.exp(-14 * dt); s.vgx *= Math.exp(-32 * dt); s.vgy *= Math.exp(-32 * dt); }
    var ox = s.x, oy = s.y;
    s.x += s.vgx * dt; s.y = (s.y / Q + s.vgy * dt) * Q; s.ang += s.w * dt;
    if (s.x < 20) { s.x = 20; s.vgx = Math.max(0, s.vgx); } else if (s.x > AN - 20) { s.x = AN - 20; s.vgx = Math.min(0, s.vgx); }
    if (s.y < 30) { s.y = 30; s.vgy = Math.max(0, s.vgy); } else if (s.y > AL - 20) { s.y = AL - 20; s.vgy = Math.min(0, s.vgy); }
    s.vx = (s.x - ox) / dt; s.vy = (s.y - oy) / dt; posEl();
  }
  function simular(dt) {
    if (s.caja && !s.caja.vacia) moverCaja(dt); else { s.vx *= 0.5; s.vy *= 0.5; }
    var ca = Math.cos(s.ang), sa = Math.sin(s.ang);
    var B = { x: s.x, y: s.y, gvx: s.vgx, gvy: s.vgy, w: s.w, ca: ca, sa: sa, lenta: Math.hypot(s.vgx, s.vgy) + Math.abs(s.w) * 25 < 160 };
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
    // ayuda: si sigue en el campo y queda alguna fruta pegada, la caja da saltitos suaves hasta soltarla
    if (s.arr && enZona(s.x, s.y) && !c.vacia && s.tZona > 7) {
      c.ayuda = (c.ayuda || 0) + dt;
      if (c.ayuda > 0.8) { c.ayuda = 0; s.frutas.forEach(function (f) { if (f.en && f.estado === 'v') { var a = Math.random() * 6.2832; f.vz = 240; f.vx += Math.cos(a) * 120; f.vy += Math.sin(a) * 90; } }); }
    }
    if (s.arr && !s.avisoGiro && Math.abs(s.ang) > 0.6 && !c.vacia) { s.avisoGiro = true; fx.melo('¡Se giró! Agárrala por el centro para llevarla derecha y que no se caigan las frutas.'); }
    var dentro = !!s.arr && enZona(s.x, s.y), l = s.letreros[c.cultivo]; if (l) l.classList.toggle('cerca', dentro);
    if (c.vacia && c.alpha <= 0) { s.caja = null; s.el.style.display = 'none'; marcarLetreros(); }
  }
  function brotar(f) {
    var b = document.createElement('span'); b.className = 'ret-brote'; b.textContent = '🌱'; b.style.left = pct(f.x, AN); b.style.top = pct(f.y, AL);
    capa.appendChild(b); s.brotes.push(b);
    setTimeout(function () { b.textContent = EMOJI[f.tipo]; b.classList.add('crece'); }, 1800);
    fx.estallido(f.x, f.y, '#9dff8a', 8); Sonidos.efecto('planta', cfg());
    if (s.caja) s.caja.plantadas++;
  }
  function vaciaCaja() {
    var c = s.caja; c.vacia = true; suelta();
    if (c.plantadas >= 3) {
      s.listos[c.cultivo] = true; s.hechas++;
      var pe = s.parcelas[c.cultivo]; if (pe) { pe.classList.add('plantada'); pe.querySelector('.sim').textContent = EMOJI[c.cultivo]; }
      fx.melo(s.hechas >= 3 ? '¡Sembraste los tres cultivos!' : '¡Bien sembrado! Ahora llega otra caja con una fruta que falta.');
      if (s.hechas >= 3) setTimeout(terminar, 2600); else setTimeout(function () { nuevaCaja(false); }, 1300);
    } else {
      s.derrames++;
      if (s.derrames === 1 || s.derrames % 3 === 0) fx.melo(c.plantadas ? 'Cayeron pocas en su campo. Llega otra caja, con otra fruta: sacúdela sobre el campo del cartel.' : '¡Se cayó todo fuera del campo! Llega otra caja, quizá con otra fruta: llévala despacio.');
      Sonidos.efecto('error', cfg()); setTimeout(function () { nuevaCaja(true); }, 1300);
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
    var c = s.caja; if (!c || !imgs.fondo || !imgs.fondo.complete || !imgs.frente || !imgs.frente.complete) return;
    var e = escala, sc = ESC * (0.4 + 0.6 * c.nace), t = performance.now() / 1000;
    cx.globalAlpha = Math.max(0, c.alpha);
    // contorno suave del campo donde va la fruta de esta caja
    if (!c.vacia) {
      var z = ZONAS[c.cultivo]; cx.save(); cx.globalAlpha = Math.max(0, c.alpha) * (0.42 + 0.2 * Math.sin(t * 3)); cx.strokeStyle = '#b6ff9a'; cx.lineWidth = 2 * e; cx.setLineDash([7 * e, 6 * e]); cx.lineDashOffset = -t * 14 * e;
      cx.beginPath(); cx.ellipse(z.x * e, z.y * e, z.rx * e, z.ry * e, 0, 0, 6.2832); cx.stroke(); cx.restore();
    }
    // sombra: el rectángulo de la caja girado sobre el suelo
    var ca = Math.cos(s.ang), sa = Math.sin(s.ang), ex = (HWg + 6) * sc / ESC, ey = (HDg + 5) * sc / ESC;
    cx.fillStyle = 'rgba(0,0,0,.28)'; cx.strokeStyle = 'rgba(0,0,0,.28)'; cx.lineWidth = 6 * e; cx.lineJoin = 'round'; cx.beginPath();
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (k, i) { var u = k[0] * ex, v = k[1] * ey, px = s.x + ca * u - sa * v, py = s.y + 3 + (sa * u + ca * v) * Q; if (i) cx.lineTo(px * e, py * e); else cx.moveTo(px * e, py * e); });
    cx.closePath(); cx.fill(); cx.stroke();
    // cuadro de la caja según el ángulo (la caja es simétrica a 180°; en Blender el giro es el contrario al de la pantalla)
    var fr = Math.round((((-s.ang) % Math.PI) + Math.PI) % Math.PI / (Math.PI / NF)) % NF;
    function capaCaja(img) { cx.drawImage(img, fr * 220, 0, 220, 200, (s.x - 110 * sc) * e, (s.y - 100 * sc) * e, 220 * sc * e, 200 * sc * e); }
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
    // punto de agarre: verde junto al centro, ámbar y rojo cuanto más lejos
    var ag = agarre();
    if (ag && !c.vacia) {
      var col = ag.d < ZM + 2 ? '#7dff8a' : (ag.d < 17 ? '#ffd24a' : '#ff6a5a');
      cx.globalAlpha = 0.95; cx.fillStyle = col; cx.strokeStyle = '#fff'; cx.lineWidth = 1.6 * e; cx.beginPath(); cx.arc(ag.x * e, (ag.y * Q - 8) * e, 4.2 * e, 0, 6.2832); cx.fill(); cx.stroke();
    }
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
    imgs.fondo = new Image(); imgs.fondo.src = 'assets/ciudad/caja-fondo-giro.webp'; imgs.frente = new Image(); imgs.frente.src = 'assets/ciudad/caja-frente-giro.webp';
    CULT.forEach(function (n) { var i = new Image(); i.src = 'assets/ciudad/fruta-' + n + '.webp'; imgs[n] = i; });
    CULT.forEach(function (t) {
      var p = LETREROS[t], l = document.createElement('div'); l.className = 'ret-letrero'; l.style.left = pct(p[0], AN); l.style.top = pct(p[1], AL); l.dataset.fruta = t;
      l.innerHTML = '<svg viewBox="0 0 40 52"><rect x="18" y="26" width="4" height="26" fill="#7a4a1c"/><rect x="2" y="2" width="36" height="28" rx="4" fill="#c8964f" stroke="#ffe3b0" stroke-width="2"/><text x="20" y="23" font-size="19" text-anchor="middle">' + EMOJI[t] + '</text></svg>';
      l.setAttribute('title', 'Campo de ' + NOMBRE[t]);
      capa.appendChild(l); s.letreros[t] = l;
      var z = ZONAS[t], e2 = document.createElement('div'); e2.className = 'ret-parcela'; e2.style.left = pct(z.x, AN); e2.style.top = pct(z.y, AL);
      e2.innerHTML = '<span class="aro"></span><span class="sim">🌱</span>'; capa.appendChild(e2); s.parcelas[t] = e2;
    });
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ret-caja'; b.setAttribute('aria-label', 'Caja de alimentos: arrástrala despacio, mejor por el centro, y sacúdela sobre el campo');
    b.style.display = 'none'; b.addEventListener('pointerdown', empezar); capa.appendChild(b); s.el = b;
  }

  window.Cosecha = {
    iniciar: function () {
      ciudad = $('#ciudad'); capa = $('#retosCapa'); fx = Retos.fx;
      cv = document.createElement('canvas'); cv.id = 'cosechaCanvas'; cv.setAttribute('aria-hidden', 'true'); ciudad.insertBefore(cv, $('#retosCapa'));
      cx = cv.getContext('2d'); crear(); medir();
      if (window.ResizeObserver) new ResizeObserver(medir).observe(cv); else window.addEventListener('resize', medir);
      document.addEventListener('pointermove', mueve); document.addEventListener('pointerup', suelta); document.addEventListener('pointercancel', suelta);
      window.__cosecha = { s: s, ZONA: ZONA, ZONAS: ZONAS, HOME: HOME, HW: HWg, HD: HDg * Q, enZona: enZona, Q: Q };
    },
    // la torre cobró el logro de la tierra: hay que volver a sembrar
    reabrir: function () {
      s.terminada = false; s.hechas = 0; s.listos = {}; s.caja = null; s.frutas = [];
      CULT.forEach(function (t) { var e = s.parcelas[t]; if (e) { e.classList.remove('plantada', 'florecida'); e.querySelector('.sim').textContent = '🌱'; } if (s.letreros[t]) s.letreros[t].style.display = ''; });
      ciudad.classList.remove('ret-siembra'); nuevaCaja(false);
    },
    // refleja el estado guardado
    estado: function () {
      if (!ciudad) return;
      var h = hecho();
      CULT.forEach(function (t) { s.letreros[t].style.display = h ? 'none' : ''; });
      if (h) {
        s.terminada = true; s.caja = null; s.el.style.display = 'none'; s.frutas = [];
        s.brotes.forEach(function (b) { b.remove(); }); s.brotes = [];
        CULT.forEach(function (t) { var e = s.parcelas[t]; e.classList.add('plantada', 'florecida'); e.querySelector('.sim').textContent = EMOJI[t]; });
      } else if (!s.caja && !s.terminada) { nuevaCaja(false); }
      else despertar();
    }
  };
})();
