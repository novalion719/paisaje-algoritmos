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
  var HOME = { x: 616, y: 604 };   // a la vista: la barra de la guía no la tapa
  // El campo de siembra es todo el apartado de cultivos del invernadero (polígono sobre la imagen), sin el edificio
  var CAMPOS = Zonas.get('campos'), EXCLUIR = Zonas.get('sinPlantas'), CAMPO = CAMPOS[0] || [];   // editables con el editor de zonas ✏️
  var CAP = 12, T_BROTE = 45, T_MADURA = 150, T_PODRIDA = 390, T_QUITA = 570, DIST_PLANTAS = 18;   // segundos de juego
  var plantas = [], esperaCaja = null;
  var CULT = ['tomate', 'zanahoria', 'maiz'], N_FRUTAS = { tomate: 6, zanahoria: 6, maiz: 5 };
  var NOMBRE = { tomate: 'tomates', zanahoria: 'zanahorias', maiz: 'mazorcas' }, EMOJI = { tomate: '🍅', zanahoria: '🥕', maiz: '🌽' };
  var ZONA = { x: 1130, y: 285, r: 230, rx: 230, ry: 110 };   // centro del campo (para las pruebas y las ayudas)
  var HWg = 29, HDg = 16.5 / Q, WH = 18, R = 6.2, G = 900, ESC = 0.618, FE = 0.243, HOP = 235, ARRASTRE = { tomate: 3.2, zanahoria: 6.5, maiz: 6.5 };
  var KV = 14, CV = 45, INERCIA = 3000, ZM = 6, NF = 18;       // resorte de la mano, inercia al girar, zona central sin giro, ángulos dibujados
  var ciudad = null, capa = null, cv = null, cx = null, fx = null, escala = 1, activo = false, ultimo = 0, imgs = {};
  var s = { x: HOME.x, y: HOME.y, tx: HOME.x, ty: HOME.y, vx: 0, vy: 0, vgx: 0, vgy: 0, ang: 0, w: 0, arr: null, frutas: [], caja: null, hechas: 0, listos: {}, ultimoTipo: null, brotes: [], parcelas: {}, letreros: {}, el: null, derrames: 0, tZona: 0, avisoSacudir: false, avisoGiro: false, avisoCampo: false, terminada: false };

  function $(s_) { return document.querySelector(s_); }
  function cfg() { return Almacen.estado.config; }
  function pct(v, t) { return (v / t * 100) + '%'; }
  function aBase(e) { var r = ciudad.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * AN, y: (e.clientY - r.top) / r.height * AL }; }
  function puntero(e) { var p = aBase(e); p.y += 8; return p; }   // el centro visual de la caja queda 8 px sobre el suelo
  function enPoligono(x, y, P) { P = P || CAMPO; var d = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++) { var a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; }
  function enCampo(x, y) { return Zonas.enAlguna(CAMPOS, x, y) && !Zonas.enAlguna(EXCLUIR, x, y); }
  function enZona(x, y) { return enCampo(x, y); }
  function hecho() { return Almacen.estado.retos.siembra; }
  function H() { return Almacen.estado.historia; }
  function marcarLetreros() { /* (ya no hay carteles por fruta: el campo es uno solo) */ }
  function vivas() { return plantas.filter(function (p) { return etapa(p) !== 'podrida'; }).length; }

  /* ---------- cajas ---------- */
  function elegirTipo(tras) {
    var pend = CULT.slice();
    if (s.ultimoTipo) pend = pend.filter(function (t) { return t !== s.ultimoTipo; });   // la fruta cambia al azar en cada caja
    return pend[Math.floor(Math.random() * pend.length)];
  }
  function nuevaCaja(tras) {
    if (vivas() >= CAP) return;
    var c = elegirTipo(tras), n = N_FRUTAS[c]; s.ultimoTipo = c;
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
    if (!s.caja || s.caja.vacia || s.arr || s.caja.alpha < 0.5) return;
    e.preventDefault();
    var p = puntero(e), rx = p.x - s.x, ry = (p.y - s.y) / Q, ca = Math.cos(s.ang), sa = Math.sin(s.ang);
    var lx = ca * rx + sa * ry, ly = -sa * rx + ca * ry;           // punto de agarre en el sistema de la caja
    s.toque = [e.clientX, e.clientY]; s.arr = { lx: Math.max(-HWg * 1.15, Math.min(HWg * 1.15, lx)), ly: Math.max(-HDg * 1.15, Math.min(HDg * 1.15, ly)) };
    var q = limitar(p); s.tx = q.x; s.ty = q.y;
    s.el.classList.add('lleva'); try { s.el.setPointerCapture(e.pointerId); } catch (er) {}
  }
  function mueve(e) { if (!s.arr) return; var q = limitar(puntero(e)); s.tx = q.x; s.ty = q.y; }
  function suelta(e) { if (!s.arr) return; s.arr = null; s.el.classList.remove('lleva'); if (e && e.type === 'pointerup' && s.toque && Math.hypot(e.clientX - s.toque[0], e.clientY - s.toque[1]) < 6) { s.el.classList.remove('sacude'); void s.el.offsetWidth; s.el.classList.add('sacude'); if (window.Saber) Saber.quitar(); fx.melo('Arrástrala hasta el campo del invernadero y sacúdela.'); if (window.Salud) Salud.senala(1190, 300, 220); } }
  function agarre() {                                              // posición del punto de agarre en el suelo y su palanca
    if (!s.arr) return null;
    var ca = Math.cos(s.ang), sa = Math.sin(s.ang), rx = ca * s.arr.lx - sa * s.arr.ly, ry = sa * s.arr.lx + ca * s.arr.ly;
    return { rx: rx, ry: ry, x: s.x + rx, y: s.y / Q + ry, d: Math.hypot(s.arr.lx, s.arr.ly) };
  }

  /* ---------- física ---------- */
  function lugarLibre(x, y) { return x < 1262 && !(window.Ciudad && Ciudad.bajoLetrero(x, y, 26)) && vivas() < CAP && !plantas.some(function (p) { return etapa(p) !== 'podrida' && Math.hypot(p.x - x, (p.y - y) / 0.8) < DIST_PLANTAS; }); }
  function lugarCercano(x, y) {
    for (var r = 0; r <= 110; r += 11) for (var k = 0; k < (r ? 10 : 1); k++) { var a = k * 0.628 + r, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.8; if (enCampo(px, py) && lugarLibre(px, py)) return [px, py]; }
    return null;
  }
  function aterrizar(f) {
    if (f.aterrizo) return; f.aterrizo = true;
    var lp = (enPoligono(f.x, f.y) || enCampo(f.x, f.y)) ? lugarCercano(f.x, f.y) : null;   // si cae muy pegada a otra planta, se corre un poco
    if (lp) { f.x = lp[0]; f.y = lp[1]; f.estado = 'planta'; f.t = 0; if (s.caja) s.caja.cayeron = (s.caja.cayeron || 0) + 1; Sonidos.efecto('semilla', cfg()); }
    else {
      f.estado = 'perdida'; f.t = 0;
      if (!s.avisoCampo && !enCampo(f.x, f.y) && f.y > 150 && f.x > 850) { s.avisoCampo = true; fx.melo('Las semillas solo crecen en el campo de cultivo del invernadero.'); }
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
    if (vr > 0) { vfx -= 1.3 * vr * nx; vfy -= 1.3 * vr * ny; f.vx = vfx; f.vy = vfy * Q; if (vr > HOP * (hecho() ? 0.8 : 1)) saltar(f, vr, nx, ny * Q); }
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
    if (c.vacia && c.alpha <= 0) { s.caja = null; s.el.style.display = 'none'; }
  }
  function etapa(p) { return p.t < T_BROTE ? 'brote' : (p.t < T_MADURA ? 'crece' : (p.t < T_PODRIDA ? 'madura' : 'podrida')); }
  function pintaPlanta(p) {
    var e = etapa(p); if (!p.el) { p.el = document.createElement('span'); p.el.className = 'planta' + (p.oro ? ' de-visitantes' : ''); p.el.style.left = pct(p.x, AN); p.el.style.top = pct(p.y, AL); capa.appendChild(p.el); p.el.addEventListener('pointerdown', function (ev) { var q = etapa(p); if (q === 'podrida' && !p.tomada) { ev.stopPropagation(); ev.preventDefault(); p.tomada = true; limpiar(p); return; } if (q !== 'madura' || p.tomada) return; ev.stopPropagation(); ev.preventDefault(); recoger(p); }); }
    if (p.e !== e) { p.e = e; p.el.dataset.etapa = e; p.el.textContent = e === 'brote' ? '🌱' : (e === 'crece' ? '🌿' : (e === 'madura' ? EMOJI[p.tipo] : '🥀')); }
  }
  function guardarPlantas() { H().plantas = plantas.map(function (p) { return { x: Math.round(p.x), y: Math.round(p.y), tipo: p.tipo, t: Math.round(p.t), oro: p.oro ? 1 : 0 }; }); Almacen.guardar(); }
  /* Sembrar a mano: nace más o menos la mitad (algo más con la Tierra cuidada y con el agua). La Sembradora no pierde ninguna. */
  function pNacer() { var t = window.Salud ? Salud.tierra() : 50; return window.__pNacer !== undefined ? window.__pNacer : Math.min(0.97, (!hecho() ? 0.85 : (t >= 50 ? 0.6 : (t >= 25 ? 0.5 : 0.4))) + (window.Luces && Luces.hay('agua') ? 0.15 : 0)); }
  function brotar(f) {
    if (!f.maquina && Math.random() > pNacer()) { fx.humo(f.x, f.y, 0, -8, 6, 1); fx.particula(f.x, f.y, 0, -14, '#b08a5a', 0.8, 2); return; }   // no nació: la tierra está cansada
    var p = { x: Math.max(16, Math.min(1326, f.x)), y: f.y, tipo: f.tipo, t: 0, e: '' }; if (window.Defensa && Defensa.semilla()) p.oro = 1; plantas.push(p); pintaPlanta(p); p.el.classList.add('nace');
    fx.estallido(f.x, f.y, '#9dff8a', 8); Sonidos.efecto('planta', cfg()); guardarPlantas();
    if (s.caja) s.caja.plantadas++;
    if (!hecho() && vivas() >= 6) fx.completar('siembra', '¡El campo ya tiene muchas plantas! Cuando maduren, tócalas para cosechar comida. Siembra de vez en cuando para mantener la tierra viva.');
    if (window.Salud) Salud.actualizar();
  }
  // las plantas crecen con el tiempo de juego (solo cuando se ve la ciudad)
  /* Lo que hace crecer el campo: Biología (cada estrella, +10 %) y el Cielo (limpio llueve bien; descuidado, la ceniza tapa la luz). */
  function E(id) { return Almacen.estado.actividades[id].estrellas; }
  function ritmo() { var c = window.Salud ? Salud.clima() : 'nubes'; return (1 + 0.1 * E('arbol')) * (c === 'ceniza' ? 0.6 : (c === 'lluvia' ? 1.4 : 1)); }
  // con 4 estrellas de Biología cada planta da más
  function fruta() { return (E('arbol') >= 4 ? 3 : 2) + (window.Defensa && Defensa.sabe(1) ? 1 : 0); }
  /* La Sembradora (js/carros.js): se lleva la caja y siembra sin perder ninguna semilla. A mano se pierden más: por eso conviene construirla. */
  function cajaLista() { return !!s.caja && !s.caja.vacia && !s.arr && s.caja.alpha > 0.5; }
  function tomarCaja() { if (!cajaLista()) return null; var t = { tipo: s.caja.cultivo, n: s.frutas.filter(function (f) { return f.en; }).length }; s.frutas = []; s.caja = null; s.el.style.display = 'none'; return t.n ? t : null; }
  function sembrarMaquina(t, x, y) {
    var C = CAMPOS[0], xs = C.map(function (p) { return p[0]; }), ys = C.map(function (p) { return p[1]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    for (var i = 0; i < t.n; i++) setTimeout(function () { var a, b, k = 0; do { a = x0 + Math.random() * (x1 - x0); b = y0 + Math.random() * (y1 - y0); } while (!(enCampo(a, b) && lugarLibre(a, b)) && ++k < 120); if (k < 120) volarFruta('🌱', x, y - 20, a, b, function () { if (lugarLibre(a, b)) brotar({ x: a, y: b, tipo: t.tipo, maquina: true }); }); }, i * 380);
    if (window.Apoc) setTimeout(function () { Apoc.ayudar('siembra'); }, 2500); programarCaja(30000);
  }
  function crecer(dt) {
    var cambio = false; dt *= ritmo(); if (!H().primera) dt *= 3;   // la primera cosecha llega pronto, para aprender la cadena
    plantas = plantas.filter(function (p) {
      p.t += dt * (p.t < T_MADURA ? (H().combos && H().combos.festival ? 2 : 1) * (window.Cristal ? Cristal.factor('planta') * Cristal.impulso() : 1) : (window.Luces && Luces.hay('agua') ? 0.55 : 1)); if (p.t > T_QUITA) { if (p.el) p.el.remove(); cambio = true; return false; }
      var antes = p.e; pintaPlanta(p); if (antes !== p.e) cambio = true; return true;
    });
    s.tGuarda = (s.tGuarda || 0) + dt; if (cambio || s.tGuarda > 8) { s.tGuarda = 0; guardarPlantas(); if (window.Salud) Salud.actualizar(); }
    if (!s.caja && !esperaCaja && vivas() < CAP - 3) programarCaja(2500);
  }
  // mientras se juega una actividad el campo sigue creciendo, pero nada se pudre
  function mientrasJuega(dt) { plantas.forEach(function (p) { if (p.t < T_MADURA + 5) { p.t += dt * ritmo() * (H().primera ? 1 : 3) * (H().combos && H().combos.festival ? 2 : 1); pintaPlanta(p); } }); }
  // la primera caja llega cuando un edificio gana su primera estrella: ahí hace falta la comida
  function aTiempo() { var h = H(); return Almacen.hechas() >= 1 || (h.apoc && h.apoc.fase) || Almacen.estado.retos.siembra || window.__sinMina; }
  function programarCaja(ms) { if (E('robot') >= 3) ms *= 0.5;   // con 3★ de Ingeniería la caja llega el doble de rápido
    if (s.caja || esperaCaja || !aTiempo()) return; esperaCaja = setTimeout(function () { esperaCaja = null; if (!s.caja && vivas() < CAP - 2) nuevaCaja(false); }, ms); }
  function vaciaCaja() {
    var c = s.caja; c.vacia = true; suelta();
    if (c.plantadas >= 3 && window.Apoc) Apoc.ayudar('siembra');
    if (c.plantadas >= 3) fx.melo('¡Sembrado! Cuando las plantas den fruto, tócalas: la comida irá al granero.');
    else if ((c.cayeron || 0) >= 3) { if (!Almacen.estado.vistas.pocas || Math.random() < 0.25) { Almacen.estado.vistas.pocas = true; fx.melo('De ' + c.cayeron + ' semillas nacieron ' + c.plantadas + '. A mano se pierden muchas: una máquina lo haría mejor.'); } }
    else {
      s.derrames++;
      if (s.derrames === 1 || s.derrames % 3 === 0) fx.melo(c.plantadas ? 'Cayeron pocas semillas en el campo. Más tarde llega otra caja: sacúdela sobre el cultivo.' : '¡Las semillas cayeron fuera del campo! Llegará otra caja: llévala despacio hasta el cultivo del invernadero.');
      Sonidos.efecto('error', cfg());
    }
    programarCaja(c.plantadas >= 3 ? 30000 : 12000);
  }
  function maduraCerca(x, y, incluirPodridas) {
    var mejor = null, md = 1e9;
    plantas.forEach(function (p) { var e = etapa(p); if (p.reservada || !(e === 'madura' || (incluirPodridas && e === 'podrida'))) return; var d = Math.hypot(p.x - x, p.y - y) - (e === 'madura' ? 400 : 0); if (d < md) { md = d; mejor = p; } });
    if (mejor) mejor.reservada = true; return mejor;
  }
  // cosechar a mano: la fruta vuela al granero; de ahí hay que repartirla
  function recoger(p) {
    p.tomada = true; var tipo = p.tipo, x = p.x, y = p.y, da = fruta() + (p.oro ? 2 : 0); if (!cosechar(p)) return; H().primera = true; Sonidos.efecto('planta', cfg()); fx.estallido(x, y, '#9dff8a', 12); var z = Zonas.get('obrerosCaja'), X = z.x, Y = z.y;
    volarFruta(EMOJI[tipo], x, y, X, Y, function () { if (window.Energia) Energia.guardar(da); });
  }
  // una planta podrida se quita con un toque y vuelve a la tierra como abono
  function limpiar(p) { var x = p.x, y = p.y; cosechar(p); H().suelo = Math.min(50, (H().suelo || 0) + 2); fx.humo(x, y, 0, -10, 8, 1); Sonidos.efecto('semilla', cfg()); if (window.Salud) Salud.actualizar(); }
  function volarFruta(em, x0, y0, x1, y1, f) { if (cfg().animaciones === false) { f(); return; } var e = document.createElement('span'); e.className = 'fruta-vuela'; e.textContent = em; document.querySelector('#torreCapa').appendChild(e); var a = performance.now(), my = Math.min(y0, y1) - 110; (function q(n) { var k = Math.min(1, (n - a) / 1100), u = 1 - k; e.style.left = pct(u * u * x0 + 2 * u * k * (x0 + x1) / 2 + k * k * x1, AN); e.style.top = pct(u * u * y0 + 2 * u * k * my + k * k * y1, AL); if (k < 1) requestAnimationFrame(q); else { e.remove(); f(); } })(a); }
  function cosechar(p) {
    var i = plantas.indexOf(p); if (i < 0) return null; var e = etapa(p);
    plantas.splice(i, 1); if (p.el) { p.el.classList.add('cosechada'); var el = p.el; setTimeout(function () { el.remove(); }, 500); }
    if (e === 'madura' && window.Salud) Salud.abona(); guardarPlantas(); if (window.Salud) Salud.actualizar(); return e === 'madura' ? p.tipo : null;
  }

  /* ---------- dibujo ---------- */
  function dibujar() {
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
    var c = s.caja; if (!c || !imgs.fondo || !imgs.fondo.complete || !imgs.frente || !imgs.frente.complete) return;
    var e = escala, sc = ESC * (0.4 + 0.6 * c.nace), t = performance.now() / 1000;
    cx.globalAlpha = Math.max(0, c.alpha);
    // contorno suave del campo donde va la fruta de esta caja
    if (!c.vacia) {
      cx.save(); cx.globalAlpha = Math.max(0, c.alpha) * (0.4 + 0.2 * Math.sin(t * 3)); cx.strokeStyle = '#b6ff9a'; cx.lineWidth = 2 * e; cx.setLineDash([7 * e, 6 * e]); cx.lineDashOffset = -t * 14 * e;
      CAMPOS.concat(EXCLUIR).forEach(function (P) { cx.beginPath(); P.forEach(function (p, i) { if (i) cx.lineTo(p[0] * e, p[1] * e); else cx.moveTo(p[0] * e, p[1] * e); }); cx.closePath(); cx.stroke(); }); cx.restore();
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
    if (!pant || pant.hidden || (window.Mundo && Mundo.muerto())) { activo = false; return; }
    var dt = Math.min(0.04, Math.max(0.001, (t - ultimo) / 1000)); ultimo = t;
    if (s.caja) { simular(dt); dibujar(); requestAnimationFrame(bucle); }
    else { dibujar(); activo = false; }
  }
  function despertar() { if (activo || !cv) return; activo = true; ultimo = performance.now(); requestAnimationFrame(bucle); }

  function crear() {
    imgs.fondo = new Image(); imgs.fondo.src = 'assets/ciudad/caja-fondo-giro.webp'; imgs.frente = new Image(); imgs.frente.src = 'assets/ciudad/caja-frente-giro.webp';
    CULT.forEach(function (n) { var i = new Image(); i.src = 'assets/ciudad/fruta-' + n + '.webp'; imgs[n] = i; });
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
      setInterval(function () { var pa = $('#pantalla-algoritmos'); if (pa && !pa.hidden && !(window.Mundo && Mundo.muerto())) crecer(1); else if (pa && pa.hidden && Ciudad.creada() && !(window.Mundo && Mundo.muerto())) mientrasJuega(1); }, 1000);
      window.__cosecha = { plantar: function (x, y, t, tipo) { var p = { x: x, y: y, tipo: tipo || 'tomate', t: t || 0, e: '' }; plantas.push(p); pintaPlanta(p); return p; }, s: s, ZONA: ZONA, CAMPO: CAMPO, HOME: HOME, HW: HWg, HD: HDg * Q, enZona: enZona, enCampo: enCampo, Q: Q, plantas: function () { return plantas; }, crecer: crecer, etapa: etapa, CAP: CAP, T: { brote: T_BROTE, madura: T_MADURA, podrida: T_PODRIDA } };
    },
    dañarEn: function (x, y, r) { var hubo = false; plantas.forEach(function (p) { if (Math.hypot(p.x - x, (p.y - y) * 1.3) < r && p.t < T_PODRIDA) { p.t = T_PODRIDA; hubo = true; pintaPlanta(p); } }); if (hubo) guardarPlantas(); },
    cajaLista: cajaLista, tomarCaja: tomarCaja, nuevaCaja: nuevaCaja, sembrarMaquina: sembrarMaquina,
    regar: function () { crecer(25); plantas.forEach(function (p) { if (etapa(p) !== 'podrida') fx.particula(p.x, p.y - 20, 0, 30, '#8fd8ff', 0.8, 2); });  Sonidos.efecto('semilla', cfg()); },
    acelerar: function (dt) { crecer(dt); },   // las aves polinizan: las plantas crecen un poco más rápido
    dañar: function (n) { var v = plantas.filter(function (p) { return etapa(p) !== 'podrida'; }); for (var i = 0; i < n && v.length; i++) { var p = v.splice(Math.floor(Math.random() * v.length), 1)[0]; p.t = T_PODRIDA + 1; pintaPlanta(p); } guardarPlantas(); if (window.Salud) Salud.actualizar(); },
    plantas: function () { return plantas; }, vivas: vivas, capacidad: CAP, maduraCerca: maduraCerca, cosechar: cosechar, get FRUTA() { return fruta(); }, ritmo: ritmo, podrida: function () { return plantas.filter(function (p) { return etapa(p) === 'podrida' && !p.reservada; })[0]; }, maduras: function () { return plantas.filter(function (p) { return etapa(p) === 'madura'; }).length; }, enCampo: enCampo, CAMPO: CAMPO,
    // refleja el estado guardado
    estado: function () {
      if (!ciudad) return;
      if (!s.cargado) { s.cargado = true; (H().plantas || []).forEach(function (q) { var p = { x: q.x, y: q.y, tipo: q.tipo, t: q.t, e: '', oro: q.oro ? 1 : 0 }; plantas.push(p); pintaPlanta(p); }); if (window.Salud) Salud.actualizar(); }
      if (!s.caja) programarCaja(1200); else despertar();
    }
  };
})();
