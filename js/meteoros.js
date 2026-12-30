/* El paisaje corrupto: cielo que se llena de objetos, meteoros que caen y dejan agujeros, y el campo que se seca.
   Lo gobierna la torre (js/torre.js) con: objetos(n), lanzar(), arido(v), sanar(ms) y restaurar().
   Medidas en píxeles de la imagen de fondo (1344 x 756). */
(function () {
  'use strict';
  var AN = 1344, AL = 756;
  var ciudad = null, capa = null, cv = null, cx = null, fx = null, escala = 1, activo = false, ultimo = 0, sprites = {};
  var avisos = [], meteoros = [], escombros = [], chispas = [], humos = [], extras = [], agujeros = [];
  var EDIF = [[270, 283, 105], [1065, 300, 110], [270, 532, 110], [1075, 528, 115], [525, 654, 85], [817, 654, 85]];

  function $(s) { return document.querySelector(s); }
  function cfg() { return Almacen.estado.config; }
  function H() { return Almacen.estado.historia; }
  function pct(v, t) { return (v / t * 100) + '%'; }
  function sprite(hex) {
    if (sprites[hex]) return sprites[hex];
    var c = document.createElement('canvas'); c.width = c.height = 48; var x = c.getContext('2d'), n = parseInt(hex.slice(1), 16), col = ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
    var g = x.createRadialGradient(24, 24, 0, 24, 24, 24); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,1)'); g.addColorStop(0.42, 'rgba(' + col + ',.95)'); g.addColorStop(0.7, 'rgba(' + col + ',.3)'); g.addColorStop(1, 'rgba(' + col + ',0)');
    x.fillStyle = g; x.fillRect(0, 0, 48, 48); return (sprites[hex] = c);
  }
  function spriteHumo(gris) {
    var k = 'humo' + gris; if (sprites[k]) return sprites[k];
    var c = document.createElement('canvas'); c.width = c.height = 48; var x = c.getContext('2d'), g = x.createRadialGradient(24, 24, 0, 24, 24, 24);
    g.addColorStop(0, 'rgba(' + gris + ',' + gris + ',' + gris + ',.9)'); g.addColorStop(0.55, 'rgba(' + gris + ',' + gris + ',' + gris + ',.45)'); g.addColorStop(1, 'rgba(' + gris + ',' + gris + ',' + gris + ',0)');
    x.fillStyle = g; x.fillRect(0, 0, 48, 48); return (sprites[k] = c);
  }
  function medir() {
    if (!cv) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round((cv.clientWidth || 1) * dpr); cv.height = Math.round((cv.clientHeight || 1) * dpr); escala = (cv.clientWidth || 1) / AN * dpr;
  }

  /* ---------- objetos que reaparecen en el cielo ---------- */
  var TIPOS = ['ovni', 'globo', 'fugaz'];
  function crearExtra() {
    var tipo = TIPOS[Math.floor(Math.random() * TIPOS.length)], el;
    if (tipo === 'fugaz') { el = document.createElement('div'); el.className = 'cielo-extra fugaz'; el.innerHTML = '<i></i><b></b>'; }
    else { el = document.createElement('img'); el.src = 'assets/ciudad/' + tipo + '.webp'; el.alt = ''; el.className = 'cielo-extra ' + tipo; }
    var w = tipo === 'ovni' ? 54 : (tipo === 'globo' ? 28 : 120), dir = Math.random() < 0.5 ? 1 : -1;
    el.style.width = pct(w, AN); if (tipo === 'fugaz') el.style.setProperty('--dir', dir);
    capa.appendChild(el);
    var e = { el: el, tipo: tipo, dir: dir, x: dir > 0 ? -40 : AN + 40, y: 40 + Math.random() * 95, v: (tipo === 'fugaz' ? 95 : 26) + Math.random() * 40, fase: Math.random() * 6, entra: 0 };
    if (extras.length) e.x = Math.random() * AN;
    extras.push(e); despertar();
  }
  function objetos(n) {
    n = Math.max(0, Math.min(12, n | 0));
    while (extras.length < n) crearExtra();
    while (extras.length > n) { var e = extras.pop(); e.el.classList.add('se-va'); (function (el) { setTimeout(function () { el.remove(); }, 900); })(e.el); }
  }

  /* ---------- meteoros ---------- */
  function elegirBlanco() {
    // si nadie cuida el Cielo (o el cristal está corrupto), algunos vienen hacia un edificio
    var C0 = window.Salud ? Salud.cielo() : 50, E0 = window.Carros ? Carros.EDIF() : null; if (E0 && Math.random() < (lluviaOn ? 0.35 : (C0 < 40 ? 0.45 : 0.15))) { var ids = (window.Salud ? Salud.estrellas() : 9) < 6 ? [] : Object.keys(E0).filter(function (id) { return Almacen.niveles(id) > 3 && (H().destruidos || []).indexOf(id) < 0; }); if (ids.length) { var e0 = E0[ids[Math.floor(Math.random() * ids.length)]]; return [e0.cx + (Math.random() - 0.5) * 30, e0.cy + e0.w * 0.1]; } }
    // de vez en cuando, uno va hacia la torre
    if (window.Salud && Salud.estrellas() >= 6 && Math.random() < 0.12) return [672 + (Math.random() - 0.5) * 60, 400];
    for (var i = 0; i < 60; i++) {
      var x = 70 + Math.random() * 1200, y = 230 + Math.random() * 470;
      if (x < 310 && y > 630) continue; if (x > 1190 && y > 600) continue;                                           // botones y Melo
      if (EDIF.some(function (e) { return Math.hypot(x - e[0], (y - e[1]) * 1.2) < e[2]; })) continue;
      if (Math.pow((x - 672) / 200, 2) + Math.pow((y - 400) / 100, 2) < 1) continue;                                  // la torre
      if (agujeros.some(function (a) { return Math.hypot(x - a.x, y - a.y) < 90; })) continue;
      return [x, y];
    }
    return [100 + Math.random() * 1100, 650];
  }
  var lluviaOn = false, tLl = 4;
  /* Un meteoro avisa primero con una marca en el suelo (AVISO s). Un clic sobre la marca lo desvía (+10 Cielo);
     si nadie lo desvía cae y deja un agujero (−15 Cielo). Con el Observatorio terminado se desvían solos. */
  /* Un meteoro baja despacio desde el cielo, bien visible. Se puede desviar con un clic sobre el propio meteoro (+10 Cielo) y se deshace
     en un fuego artificial suave. Los drones de Ingeniería desvían algunos solos. Con el Observatorio terminado, su láser los destruye.
     Si nadie lo detiene cae y deja un agujero (−15 Cielo). No hay marca en el suelo. */
  function caidaSeg() { return window.__avisoSeg !== undefined ? window.__avisoSeg : (3.7 + Math.random() * 0.8) * (window.Luces && Luces.hay('cielo') ? 1.5 : 1) * (window.Defensa && Defensa.sabe(2) ? 1.25 : 1); }
  function lanzar(forzado) {
    if (window.Mundo && Mundo.muerto()) return false;
    if (agujeros.length + meteoros.length >= 11) return false;
    var b = elegirBlanco(); var vel = forzado !== undefined && typeof forzado === 'boolean' ? forzado : H().observatorio < 4 && window.Salud && Salud.estrellas() >= 10 && Math.random() < 0.3; soltar({ tx: b[0], ty: b[1] }, H().observatorio >= 4 ? 'laser' : 'clic', vel); despertar(); return true;
  }
  /* Los veloces caen en 2,6 s y no se pueden tocar: solo los alcanzan el Cañón sonoro y los cohetes. Un aro marca dónde caerán. */
  function soltar(a, modo, veloz) {
    var T = modo === 'laser' ? 2.5 + Math.random() * 0.5 : (veloz ? 2.6 : caidaSeg()), lado = a.tx < 440 ? 1 : -1, x0 = a.tx + lado * (210 + Math.random() * 150), y0 = -50;   // siempre entra por dentro de la pantalla
    var nd = window.Seres ? Seres.nivel('robot') : 0, m = { x: x0, y: y0, tx: a.tx, ty: a.ty, vx: (a.tx - x0) / T, vy: (a.ty - y0) / T, t: 0, T: T, modoLaser: modo === 'laser', veloz: !!veloz, dron: modo === 'clic' && !veloz && Math.random() < (nd === 2 ? 0.6 : (nd === 1 ? 0.3 : 0)) };
    if (veloz) { m.aro = document.createElement('i'); m.aro.className = 'met-aro'; m.aro.style.left = pct(a.tx, AN); m.aro.style.top = pct(a.ty, AL); capa.appendChild(m.aro); if (!Almacen.estado.vistas.veloz) { Almacen.estado.vistas.veloz = true; Almacen.guardar(); fx.melo('¡Ese cae demasiado rápido para tocarlo! Solo una máquina podría alcanzarlo.'); } }
    if (modo === 'clic' && !veloz) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'met-hit'; b.setAttribute('aria-label', 'Un meteoro cae: haz clic para desviarlo'); capa.appendChild(b); m.hit = b;
      ['pointerdown', 'click'].forEach(function (tipo) { b.addEventListener(tipo, function (e) { e.stopPropagation(); desviar(m, true); }); });   // basta con tocarlo: como se mueve, un clic completo podía fallar
    }
    var haciaEd = window.Carros && Object.keys(Carros.EDIF()).filter(function (k) { var e = Carros.EDIF()[k]; return Math.hypot(e.cx - a.tx, (e.cy + e.w * 0.1 - a.ty) * 1.2) < e.w * 0.5; })[0]; if (haciaEd && window.Defensa && modo !== 'laser') Defensa.avista(haciaEd);
    meteoros.push(m); Sonidos.efecto('pulso', cfg());
  }
  function desviar(m, jugador) {
    if (m.muerto) return; m.muerto = true; if (m.aro) { m.aro.remove(); m.aro = null; } if (m.hit) { m.hit.remove(); m.hit = null; }
    fuegoArtificial(m.x, m.y); if (window.Defensa && Math.random() < (jugador ? 0.5 : 0.25)) Defensa.soltar(m.tx + (Math.random() - 0.5) * 60, m.ty + 20);
    var f = document.createElement('span'); f.className = 'mas-uno'; f.textContent = m.escudo ? '🛡️' : (jugador ? (window.Luces && Luces.hay('cielo') ? '+6 🌌' : '+4 🌌') : '+2 🌌'); f.style.left = pct(m.x, AN); f.style.top = pct(m.y - 18, AL); capa.appendChild(f); setTimeout(function () { f.remove(); }, 1300);
    if (window.Salud) Salud.subeCielo(jugador ? (window.Luces && Luces.hay('cielo') ? 6 : 4) : 2);
  }
  // punta del telescopio del Observatorio (de donde sale el láser)
  function origenLaser() { var z = window.Observatorio ? Observatorio.sitio() : { x: 672, y: 232, w: 210 }; return [z.x + 0.18 * z.w, z.y - 0.67 * z.w]; }
  // el meteoro se deshace en un fuego artificial suave: chispas de colores que se abren, se frenan y caen despacio
  function fuegoArtificial(x, y) {
    var K = window.Rend ? Rend.k : 1, n = Math.max(18, Math.round(54 * K)), pal = ['#ffd27a', '#ffffff', '#7ff5ff', '#ff9ad5', '#b6ff9a'];
    chispas.push({ x: x, y: y, vx: 0, vy: 0, vida: 0.8, edad: 0, r: 34, c: '#fff6d8' });
    for (var i = 0; i < n; i++) { var a = (i / n) * 6.2832 + Math.random() * 0.2, v = 50 + Math.random() * 75, c = pal[i % pal.length]; chispas.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1.9 + Math.random() * 1.1, edad: 0, r: 2.8 + Math.random() * 2.6, c: c, drag: 1.5, g: 24 }); }
    setTimeout(function () { var q = Math.max(10, Math.round(22 * K)); for (var j = 0; j < q; j++) { var a2 = Math.random() * 6.2832, v2 = 20 + Math.random() * 40; chispas.push({ x: x + Math.cos(a2) * 20, y: y + Math.sin(a2) * 20, vx: Math.cos(a2) * v2, vy: Math.sin(a2) * v2, vida: 1.2 + Math.random() * 0.8, edad: 0, r: 1.2 + Math.random() * 1.6, c: '#ffffff', drag: 1.2, g: 14 }); } despertar(); }, 320);
    fx.onda(x, y, 150, 1.6, '#ffe9b0', 2); Sonidos.efecto('chispa', cfg()); despertar();
  }
  function impacto(x, y) {
    if (window.Defensa && Defensa.protege(x, y)) { Defensa.chocaEscudo(x, y); return; }   // el escudo de los visitantes lo detiene
    if (window.Salud) Salud.subeCielo(lluviaOn ? -10 : -6);   // uno suelto, fuera de la corrupción, castiga menos
    fx.bola(x, y - 6, 80, 0.9, '#ffb347'); fx.onda(x, y, 170, 0.8, '#ffd27a', 4); fx.destello('#ffd9a0', 260); fx.temblor(450);
    fx.estallido(x, y - 6, '#ffcf70', 40); Sonidos.efecto('explosion', cfg());
    for (var i = 0; i < 16; i++) escombros.push({ x: x, y: y, z: 4, vx: (Math.random() - 0.5) * 300, vy: (Math.random() - 0.5) * 130, vz: 160 + Math.random() * 280, r: 1.6 + Math.random() * 2.6, edad: 0, rebotes: 0 });
    golpe(x, y);
  }
  // donde cae hace daño: un nivel del edificio, los carros y las plantas de alrededor. En un edificio no queda agujero
  var avisoGolpe = false;
  function golpe(x, y) {
    var E = window.Carros ? Carros.EDIF() : {}, id = Object.keys(E).filter(function (k) { return Math.hypot(E[k].cx - x, (E[k].cy + E[k].w * 0.1 - y) * 1.2) < E[k].w * 0.5; })[0];
    if (window.Carros) Carros.golpear(x, y, 46, 70); if (window.Cosecha && Cosecha.dañarEn) Cosecha.dañarEn(x, y, 34); if (window.Obreros && Obreros.golpear) Obreros.golpear(x, y, 40);
    if (window.Defensa) Defensa.soltar(x + 40 * (Math.random() < 0.5 ? -1 : 1), y + 26);
    if (Math.pow((x - 672) / 130, 2) + Math.pow((y - 400) / 70, 2) < 1) { Esperanza.baja(8); return; }
    if (!id) { crearAgujero(x, y, true); return; }
    if (window.Defensa && Defensa.refugio(id)) return;   // la campana de Artes avisó a tiempo
    if (window.Energia && Energia.perder(id, 1, '☄️') && !avisoGolpe) { avisoGolpe = true; fx.melo('Un meteoro golpeó ' + Energia.CAMPOS[id] + ' y le quitó un nivel. Con el Cielo bien cuidado caen menos.'); }
  }
  function crearAgujero(x, y, nuevo) {
    var el = document.createElement('div'); el.className = 'agujero' + (nuevo ? ' nace' : ''); el.style.left = pct(x, AN); el.style.top = pct(y, AL);
    el.innerHTML = '<span class="hoyo"></span>'; ciudad.appendChild(el);
    var a = { x: x, y: y, el: el, fuego: nuevo ? 16 : 0 }; agujeros.push(a);
    if (nuevo) { var h = H(); h.agujeros = h.agujeros || []; h.agujeros.push([Math.round(x), Math.round(y)]); Almacen.guardar(); }
    despertar();
  }

  /* ---------- sanar los agujeros ---------- */
  var sana = null;
  function limpiarAvisos() { meteoros.forEach(function (m) { if (m.hit) { m.hit.remove(); m.hit = null; } if (m.aro) { m.aro.remove(); m.aro = null; } m.muerto = true; }); }
  function sanar(ms) { limpiarAvisos(); if (!agujeros.length) return; sana = { t: 0, dur: (ms || 20000) / 1000, desde: agujeros.map(function (a) { return a.el.style.opacity === '' ? 1 : parseFloat(a.el.style.opacity); }) }; despertar(); }
  function progreso(p) { agujeros.forEach(function (a) { a.el.style.opacity = Math.max(0, 1 - p).toFixed(3); a.fuego = 0; }); if (p >= 1) vaciar(); }
  function vaciar() { limpiarAvisos(); agujeros.forEach(function (a) { a.el.remove(); }); agujeros = []; var h = H(); h.agujeros = []; Almacen.guardar(); }

  /* ---------- campo árido ---------- */
  var aridoAct = -1;
  function arido(v) {
    v = Math.max(0, Math.min(1, v));
    if (Math.abs(v - aridoAct) < 0.004) return; aridoAct = v;
    ciudad.style.setProperty('--arido', v.toFixed(3));
    var ps = document.querySelectorAll('.ret-parcela, .planta'); for (var i = 0; i < ps.length; i++) ps[i].classList.toggle('marchita', v > 0.35);
    var bs = document.querySelectorAll('.ret-brote'); for (var j = 0; j < bs.length; j++) bs[j].classList.toggle('marchita', v > 0.35);
  }

  /* ---------- bucle ---------- */
  function bucle(t) {
    if (!activo) return;
    var pant = $('#pantalla-algoritmos');
    if (!pant || pant.hidden || (window.Mundo && Mundo.muerto())) { activo = false; return; }
    var dt = Math.min(0.05, Math.max(0.001, (t - ultimo) / 1000)); ultimo = t;
    var anim = cfg().animaciones;
    // lluvia de meteoros: uno cada 8-15 s mientras haya corrupción; cada agujero se va desvaneciendo con el tiempo (máx. 11 a la vez)
    if (lluviaOn && anim !== false) { tLl -= dt; if (tLl <= 0) { lanzar(); tLl = 8 + Math.random() * 7; } }
    for (var ai = agujeros.length - 1; ai >= 0; ai--) {
      var ag = agujeros[ai]; ag.edad = (ag.edad === undefined ? 0 : ag.edad) + dt; ag.tD = (ag.tD || 0) - dt; if (ag.tD <= 0) { ag.tD = 0.5; if (window.Carros) Carros.golpear(ag.x, ag.y, 30, 9); }
      if (!sana && ag.edad > 75) { var op = 1 - (ag.edad - 75) / 28; if (op <= 0) { ag.el.remove(); agujeros.splice(ai, 1); var hh = H(); hh.agujeros = agujeros.map(function (q) { return [Math.round(q.x), Math.round(q.y)]; }); Almacen.guardar(); } else ag.el.style.opacity = op.toFixed(3); }
    }
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
    // objetos del cielo
    extras.forEach(function (e) {
      e.x += e.dir * e.v * dt; e.fase += dt; e.entra = Math.min(1, e.entra + dt * 0.6);
      if (e.dir > 0 && e.x > AN + 50) e.x = -50; if (e.dir < 0 && e.x < -50) e.x = AN + 50;
      var y = e.y + Math.sin(e.fase * 1.3) * 7;
      e.el.style.left = pct(e.x, AN); e.el.style.top = pct(y, AL); e.el.style.opacity = (0.88 * e.entra).toFixed(2);
      if (e.tipo === 'fugaz') e.el.style.rotate = (e.dir * 7) + 'deg';
      if (e.tipo === 'ovni') e.el.style.rotate = (Math.sin(e.fase * 1.1) * 5) + 'deg';
    });
    // meteoros: bola de fuego con estela
    cx.globalCompositeOperation = 'lighter';
    var mv = [];
    meteoros.forEach(function (m) {
      if (m.muerto) return;
      m.t += dt; m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.t >= m.T) { if (m.aro) { m.aro.remove(); m.aro = null; } if (m.hit) { m.hit.remove(); m.hit = null; } impacto(m.tx, m.ty); return; }
      if (m.hit) { m.hit.style.left = pct(m.x, AN); m.hit.style.top = pct(m.y, AL); }
      if (!m.dron && H().escudo > 0 && m.modoLaser === false && m.t / m.T > 0.86) { H().escudo--; Almacen.guardar(); m.escudo = true; fx.onda(m.x, m.y, 220, 1, '#9fe8ff', 5); desviar(m, false); return; }   // escudo del juego secreto
      if (m.dron && m.t / m.T > 0.55) { desviar(m, false); return; }
      var f = m.t / m.T, r = 9 + 16 * f;
      if (m.modoLaser && !m.laser && f >= 0.5) { m.laser = { t: 0, dur: 0.34 }; Sonidos.efecto('pulso', cfg()); }
      if (m.laser) {
        m.laser.t += dt; var o = origenLaser(), lf = Math.min(1, m.laser.t / m.laser.dur), fl = 0.75 + 0.25 * Math.random(), ox = o[0] * escala, oy = o[1] * escala, mx = m.x * escala, my = m.y * escala;
        [[10, 0.18, '#7ff5ff'], [5, 0.5, '#bff8ff'], [2, 1, '#ffffff']].forEach(function (c) { cx.globalAlpha = c[1] * fl; cx.strokeStyle = c[2]; cx.lineWidth = c[0] * escala * (1 - 0.3 * lf); cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(ox, oy); cx.lineTo(mx, my); cx.stroke(); });
        var dd = 44 * escala; cx.globalAlpha = fl; cx.drawImage(sprite('#bff8ff'), ox - dd / 2, oy - dd / 2, dd, dd); cx.drawImage(sprite('#ffffff'), mx - dd / 2, my - dd / 2, dd, dd);
        if (m.laser.t >= m.laser.dur) { fuegoArtificial(m.x, m.y); return; }
      }
      if (anim) for (var k = 0; k < 4; k++) chispas.push({ x: m.x - m.vx * 0.012 * k, y: m.y - m.vy * 0.012 * k, vx: (Math.random() - 0.5) * 50, vy: (Math.random() - 0.5) * 50, vida: 0.5 + Math.random() * 0.5, edad: 0, r: 1.5 + Math.random() * 3.5 * f + 1, c: m.veloz ? (k % 2 ? '#4fb8ff' : '#e8f8ff') : (k % 2 ? '#ff6a2a' : '#ffd070') });
      if (anim && Math.random() < 0.6) humos.push({ x: m.x, y: m.y, vx: (Math.random() - 0.5) * 20, vy: -6, r: 10 + 10 * f, vida: 1.6, edad: 0, g: 70 });
      var d = r * 2.6 * escala; cx.globalAlpha = 1; cx.drawImage(sprite(m.veloz ? '#4fb8ff' : '#ff7a2a'), m.x * escala - d / 2, m.y * escala - d / 2, d, d);
      d = r * 1.2 * escala; cx.drawImage(sprite('#fff0c0'), m.x * escala - d / 2, m.y * escala - d / 2, d, d);
      mv.push(m);
    });
    meteoros = mv; document.body.classList.toggle('hay-meteoro', mv.some(function (m) { return !!m.hit; }));   // el panel de arriba deja pasar el clic
    // fuego en los agujeros
    agujeros.forEach(function (a) {
      if (a.fuego > 0 && anim) {
        a.fuego -= dt; var f = Math.min(1, a.fuego / 4);
        if (Math.random() < dt * 40 * f) chispas.push({ x: a.x + (Math.random() - 0.5) * 30, y: a.y + (Math.random() - 0.5) * 10, vx: (Math.random() - 0.5) * 18, vy: -30 - Math.random() * 55, vida: 0.5 + Math.random() * 0.7, edad: 0, r: 2 + Math.random() * 4, c: Math.random() < 0.5 ? '#ff7a2a' : '#ffcf70' });
        if (Math.random() < dt * 11) humos.push({ x: a.x + (Math.random() - 0.5) * 24, y: a.y - 4, vx: (Math.random() - 0.5) * 14, vy: -22 - Math.random() * 16, r: 12 + Math.random() * 12, vida: 2.6, edad: 0, g: 40 });
      }
    });
    var cv2 = [];
    chispas.forEach(function (p) { p.edad += dt; if (p.edad >= p.vida) return; if (p.drag) { var kd = Math.max(0, 1 - p.drag * dt); p.vx *= kd; p.vy *= kd; } if (p.g) p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; var f = p.edad / p.vida, d = p.r * 3.4 * (1 - 0.5 * f) * escala; cx.globalAlpha = Math.pow(1 - f, 1.2); cx.drawImage(sprite(p.c), p.x * escala - d / 2, p.y * escala - d / 2, d, d); cv2.push(p); });
    chispas = cv2;
    // humo y escombros (sin brillo aditivo)
    cx.globalCompositeOperation = 'source-over';
    var hv = [];
    humos.forEach(function (m) { m.edad += dt; if (m.edad >= m.vida) return; m.x += m.vx * dt; m.y += m.vy * dt; var f = m.edad / m.vida, d = m.r * (1 + 1.4 * f) * 2 * escala; cx.globalAlpha = Math.sin(Math.PI * Math.min(1, f * 1.15)) * 0.42; cx.drawImage(spriteHumo(m.g), m.x * escala - d / 2, m.y * escala - d / 2, d, d); hv.push(m); });
    humos = hv;
    var ev = [];
    escombros.forEach(function (e) {
      e.edad += dt; if (e.edad > 3.2) return;
      e.vz -= 760 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt;
      if (e.z <= 0) { e.z = 0; if (e.vz < -40 && e.rebotes < 3) { e.vz = -e.vz * 0.38; e.vx *= 0.6; e.vy *= 0.6; e.rebotes++; } else { e.vz = 0; e.vx *= 0.85; e.vy *= 0.85; } }
      cx.globalAlpha = Math.min(1, (3.2 - e.edad) / 0.7); cx.fillStyle = '#3b2a1c'; cx.beginPath(); cx.arc(e.x * escala, (e.y - e.z) * escala, e.r * escala, 0, 6.2832); cx.fill(); ev.push(e);
    });
    escombros = ev;
    cx.globalAlpha = 1;
    // curación de los agujeros
    if (sana) { sana.t += dt; var p = Math.min(1, sana.t / sana.dur); agujeros.forEach(function (a, i) { a.el.style.opacity = Math.max(0, (sana.desde[i] === undefined ? 1 : sana.desde[i]) * (1 - p)).toFixed(3); a.fuego = 0; }); if (p >= 1) { sana = null; vaciar(); } }
    if (extras.length || meteoros.length || chispas.length || humos.length || escombros.length || sana || agujeros.some(function (a) { return a.fuego > 0; })) requestAnimationFrame(bucle);
    else activo = false;
  }
  function despertar() { if (activo || !cv) return; activo = true; ultimo = performance.now(); requestAnimationFrame(bucle); }

  window.Meteoros = {
    iniciar: function () {
      ciudad = $('#ciudad'); capa = $('#retosCapa'); fx = Retos.fx;
      cv = document.createElement('canvas'); cv.id = 'meteorosCanvas'; cv.setAttribute('aria-hidden', 'true'); ciudad.insertBefore(cv, $('#retosCapa')); cx = cv.getContext('2d'); medir();
      if (window.ResizeObserver) new ResizeObserver(medir).observe(cv); else window.addEventListener('resize', medir);
      // de vez en cuando cae un meteoro suelto aunque no haya corrupción: así el Cielo se puede cuidar siempre
      var tSuelto = 50; setInterval(function () {
        var pa = $('#pantalla-algoritmos'), h = H(); if (!pa || pa.hidden || !window.Mina || !Mina.encendida() || Almacen.hechas() < 2 || h.observatorio >= 4 || h.corrupcion || (h.apoc && h.apoc.fase) || cfg().animaciones === false || document.querySelector('.ret-aviso, .bomba-ov')) return;
        if (--tSuelto <= 0) { tSuelto = (55 + Math.random() * 50) * (window.Salud && Salud.cielo() < 40 ? 0.65 : 1); lanzar(); }
      }, 1000);
      var tAmb = 25; setInterval(function () { var pa = $('#pantalla-algoritmos'); if (!pa || pa.hidden || !H() || H().observatorio < 4 || cfg().animaciones === false) return; if (--tAmb <= 0) { tAmb = 45 + Math.random() * 45; lanzar(); } }, 1000);
      window.__meteoros = { agujeros: function () { return agujeros; }, extras: function () { return extras; }, meteoros: function () { return meteoros; }, avisos: function () { return []; } };
    },
    // vuelve a dibujar los agujeros guardados
    restaurar: function () {
      if (!ciudad) return;
      var h = H(), lista = h.agujeros || [];
      if (agujeros.length !== lista.length) { agujeros.forEach(function (a) { a.el.remove(); }); agujeros = []; lista.forEach(function (p) { crearAgujero(p[0], p[1], false); }); }
      despertar();
    },
    lluvia: function (on) { if (on && !lluviaOn) { tLl = 3; despertar(); } lluviaOn = !!on; }, objetos: objetos, lanzar: lanzar, desviar: desviar, arido: arido, sanar: sanar, progreso: progreso, vaciar: vaciar,
    // el agujero más cercano (para el carro que los tapa) y taparlo
    cercano: function (x, y) { return agujeros.slice().sort(function (a, b) { return Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y); })[0]; },
    tapar: function (g) { var i = agujeros.indexOf(g); if (i < 0) return; agujeros.splice(i, 1); g.el.classList.add('tapado'); setTimeout(function () { g.el.remove(); }, 900); H().agujeros = agujeros.map(function (q) { return [Math.round(q.x), Math.round(q.y)]; }); Almacen.guardar(); },
    cuantos: function () { return agujeros.length + avisos.length; }, cayendo: function () { return meteoros.some(function (m) { return !!m.hit && !m.muerto; }); }
  };
})();
