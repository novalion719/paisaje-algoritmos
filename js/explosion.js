/* La gran explosión (final malo):
   - hongo: bola de fuego, columna de humo, sombrero que se expande, anillo de polvo y onda de choque;
   - vidrio roto: la pantalla se agrieta de golpe, saltan trocitos de vidrio y el efecto se va disolviendo muy despacio
     con una máscara de ruido (orgánica), hasta desaparecer.
   Medidas del hongo en píxeles de la imagen de fondo (1344 x 756). */
(function () {
  'use strict';
  var AN = 1344, AL = 756;
  var ciudad = null, cv = null, cx = null, escala = 1, parts = [], bolas = [], activo = false, ultimo = 0, t0 = 0, org = null, sprites = {};
  function $(s) { return document.querySelector(s); }
  function cfg() { return Almacen.estado.config; }
  function sp(k, stops) {
    if (sprites[k]) return sprites[k];
    var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (sprites[k] = c);
  }
  function humoSp(v) { return sp('h' + v, [[0, 'rgba(' + v + ',' + v + ',' + v + ',.95)'], [0.5, 'rgba(' + v + ',' + v + ',' + v + ',.55)'], [1, 'rgba(' + v + ',' + v + ',' + v + ',0)']]); }
  function fuegoSp() { return sp('f', [[0, 'rgba(255,250,210,1)'], [0.25, 'rgba(255,200,90,.95)'], [0.6, 'rgba(255,110,30,.5)'], [1, 'rgba(200,40,0,0)']]); }
  function medir() {
    if (!cv) return; var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round((cv.clientWidth || 1) * dpr); cv.height = Math.round((cv.clientHeight || 1) * dpr); escala = (cv.clientWidth || 1) / AN * dpr;
  }
  function suave(u) { u = u < 0 ? 0 : (u > 1 ? 1 : u); return u * u * (3 - 2 * u); }

  /* ---------- hongo ---------- */
  function lanzarHongo(x, y) {
    org = { x: x, y: y }; t0 = performance.now(); parts = []; bolas = [{ x: x, y: y - 24, r: 110, dur: 1.5 }, { x: x, y: y - 6, r: 150, dur: 0.6 }];
    var i;
    for (i = 0; i < 170; i++) parts.push({ k: 'c', ph: Math.random() * 6.2832, th: Math.random() * 6.2832, s: 15 + Math.random() * 14, w: Math.random() * 6.2832 });
    for (i = 0; i < 80; i++) parts.push({ k: 't', u: Math.random(), ph: Math.random() * 6.2832, s: 11 + Math.random() * 8, w: Math.random() * 6.2832 });
    for (i = 0; i < 46; i++) parts.push({ k: 'd', ph: i / 46 * 6.2832 + Math.random() * 0.3, s: 16 + Math.random() * 14, w: 0.7 + Math.random() * 0.6 });
    activo = true; ultimo = performance.now(); requestAnimationFrame(bucle);
  }
  function bucle(now) {
    if (!activo) return;
    ultimo = now;
    var T = (now - t0) / 1000, x = org.x, y = org.y;
    var u = Math.min(1, T / 3.6), g = 1 - (1 - u) * (1 - u);
    var hc = 34 + 92 * g, R = 12 + 70 * g, rm = 9 + 24 * g, enfria = Math.min(1, T / 4.2), fuego = 1 - enfria;
    var fade = Math.min(1, T / 0.25) * (T > 7 ? Math.max(0, 1 - (T - 7) / 4) : 1);
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
    // destello y bola de fuego (brillo aditivo)
    cx.globalCompositeOperation = 'lighter';
    bolas = bolas.filter(function (b) { b.edad = (b.edad || 0) + 0.016; if (b.edad >= b.dur) return false; var f = b.edad / b.dur, d = b.r * 2 * (0.3 + 0.9 * Math.sqrt(f)) * escala; cx.globalAlpha = Math.max(0, 1 - f * f); cx.drawImage(fuegoSp(), b.x * escala - d / 2, b.y * escala - d / 2, d, d); return true; });
    cx.globalCompositeOperation = 'source-over';
    var rod = T * 1.5, cola = [];
    function puff(px, py, r, v, a) { var d = r * 2 * escala; cx.globalAlpha = Math.max(0, Math.min(0.85, a)) * fade; cx.drawImage(humoSp(v), px * escala - d / 2, py * escala - d / 2, d, d); }
    function llama(px, py, r, a) { if (a <= 0.02) return; var d = r * 2 * escala; cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = Math.min(1, a) * fade; cx.drawImage(fuegoSp(), px * escala - d / 2, py * escala - d / 2, d, d); cx.globalCompositeOperation = 'source-over'; }
    var fr = [];
    // 1) polvo que se abre por el suelo
    parts.forEach(function (p) { if (p.k !== 'd') return; var dist = 16 + 120 * (1 - Math.exp(-T * p.w)); var a = Math.max(0, 1 - T / 6.5) * 0.55 * Math.min(1, T / 0.2); puff(x + Math.cos(p.ph) * dist, y + 6 + Math.sin(p.ph) * dist * 0.27, p.s * (1 + T * 0.18), 128, a); });
    // 2) parte trasera del sombrero
    var cap = [];
    parts.forEach(function (p) {
      if (p.k !== 'c') return;
      var th = p.th + rod, ring = R + rm * Math.cos(th), px = x + Math.cos(p.ph) * ring + Math.sin(T * 1.1 + p.w) * 2.5, py = y - hc + Math.sin(p.ph) * ring * 0.3 - rm * Math.sin(th) * 1.05;
      cap.push({ px: px, py: py, r: p.s * (0.8 + 0.6 * g), th: th, z: Math.sin(p.ph), arriba: Math.sin(th) });
    });
    cap.forEach(function (q) { if (q.z < 0) { var v = q.arriba > 0.2 ? 112 : (q.arriba > -0.4 ? 74 : 46); puff(q.px, q.py, q.r, v, 0.7); if (q.arriba < 0.1) llama(q.px, q.py, q.r * 1.0, fuego * 0.4); } });
    // 3) tallo (columna que sube y se ensancha)
    parts.forEach(function (p) {
      if (p.k !== 't') return; var h = p.u * (hc - rm * 0.2), rad = (5 + 8 * p.u + 5 * g) * 1.0, px = x + Math.cos(p.ph) * rad * 0.7 + Math.sin(T * 1.3 + p.w + p.u * 6) * 3.5 * p.u, py = y - h;
      puff(px, py, p.s * (0.9 + 0.7 * g) * (0.9 + 0.5 * p.u), 66, 0.7 * Math.min(1, T / 0.4)); llama(px, py, p.s * 1.1, fuego * (1 - p.u) * 0.55);
    });
    // 4) parte delantera del sombrero y brasa interior
    cap.forEach(function (q) { if (q.z >= 0) { var v = q.arriba > 0.2 ? 122 : (q.arriba > -0.4 ? 80 : 50); puff(q.px, q.py, q.r, v, 0.75); if (q.arriba < 0.1) llama(q.px, q.py, q.r * 1.05, fuego * 0.55); } });
    cx.globalAlpha = 1;
    if (T > 11) { activo = false; cx.clearRect(0, 0, cv.width, cv.height); parts = []; return; }
    requestAnimationFrame(bucle);
  }

  /* ---------- vidrio roto con disolución por ruido ---------- */
  var vidF = null, vfx = null, vid = null, vctx = null, vbase = null, vnoise = null, vW = 0, vH = 0, vT0 = 0, vDur = 55000, fragm = [], vact = false, vult = 0, vproc = 0;
  function fbm(w, h) {
    function hash(i, j) { var n = (i * 374761393 + j * 668265263) | 0; n = (n ^ (n >> 13)) * 1274126177 | 0; return ((n ^ (n >> 16)) >>> 0) / 4294967295; }
    function vn(x, y) { var i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; }
    var r = new Float32Array(w * h), mn = 9, mx = -9;
    for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) { var v = vn(i * 0.018, j * 0.018) * 0.55 + vn(i * 0.05, j * 0.05) * 0.3 + vn(i * 0.13, j * 0.13) * 0.15; r[j * w + i] = v; if (v < mn) mn = v; if (v > mx) mx = v; }
    for (var k = 0; k < r.length; k++) r[k] = (r[k] - mn) / (mx - mn);
    return r;
  }
  function grieta(c, x, y, ang, len, prof, ancho) {
    var pasos = Math.max(3, Math.round(len / 14)), px = x, py = y, a = ang;
    c.beginPath(); c.moveTo(px, py);
    for (var i = 0; i < pasos; i++) {
      a += (Math.random() - 0.5) * 0.5; var l = len / pasos * (0.7 + Math.random() * 0.6); px += Math.cos(a) * l; py += Math.sin(a) * l; c.lineTo(px, py);
      if (prof > 0 && Math.random() < 0.1) { c.stroke(); grieta(c, px, py, a + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.7), len * (0.25 + Math.random() * 0.3), prof - 1, ancho * 0.7); c.beginPath(); c.moveTo(px, py); }
    }
    c.stroke();
  }
  function lanzarVidrio() {
    if (vid) vid.remove();
    vW = 960; vH = Math.round(960 * window.innerHeight / window.innerWidth);
    if (vidF) vidF.remove();
    vid = document.createElement('canvas'); vid.id = 'vidrioRoto'; vid.width = vW; vid.height = vH; vid.setAttribute('aria-hidden', 'true'); document.body.appendChild(vid); vctx = vid.getContext('2d', { willReadFrequently: true });
    vidF = document.createElement('canvas'); vidF.id = 'vidrioFrag'; vidF.width = vW; vidF.height = vH; vidF.setAttribute('aria-hidden', 'true'); document.body.appendChild(vidF); vfx = vidF.getContext('2d');
    var b = document.createElement('canvas'); b.width = vW; b.height = vH; var c = b.getContext('2d');
    var golpes = [[0.5, 0.52], [0.24, 0.72], [0.8, 0.3]];
    golpes.forEach(function (g, gi) {
      var gx = g[0] * vW, gy = g[1] * vH, n = gi === 0 ? 9 : 5, lenBase = vW * (gi === 0 ? 0.42 : 0.24);
      for (var i = 0; i < n; i++) {
        var ang = i / n * 6.2832 + Math.random() * 0.3, len = lenBase * (0.45 + Math.random() * 0.6);
        c.lineCap = 'round'; c.lineJoin = 'round';
        // sombra y luz de cada grieta (mismo trazo)
        c.save(); c.translate(1.3, 1.6); c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 1.7; grietaSemilla(c, gx, gy, ang, len, 2, i + gi * 31); c.restore();
        c.strokeStyle = 'rgba(232,244,255,.72)'; c.lineWidth = 0.8; grietaSemilla(c, gx, gy, ang, len, 2, i + gi * 31);
      }
      // anillos de grietas concéntricas
      for (var k = 1; k <= 2; k++) {
        var rr = (gi === 0 ? 42 : 30) * k + Math.random() * 12;
        c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 1.4; anillo(c, gx + 1, gy + 1.2, rr, k); c.strokeStyle = 'rgba(230,242,255,.5)'; c.lineWidth = 0.7; anillo(c, gx, gy, rr, k);
      }
      var gr = c.createRadialGradient(gx, gy, 0, gx, gy, 30); gr.addColorStop(0, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(gx - 30, gy - 30, 60, 60);
    });
    vbase = c.getImageData(0, 0, vW, vH); vnoise = fbm(vW, vH);
    vctx.putImageData(vbase, 0, 0);
    // trocitos de vidrio que se desprenden
    fragm = [];
    for (var f = 0; f < 26; f++) { var g2 = golpes[Math.floor(Math.random() * 3)]; fragm.push({ x: g2[0] * vW + (Math.random() - 0.5) * 300, y: g2[1] * vH + (Math.random() - 0.5) * 200, vx: (Math.random() - 0.5) * 60, vy: -20 + Math.random() * 40, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 8, s: 3 + Math.random() * 6, edad: 0, ret: Math.random() * 0.5 }); }
    vT0 = performance.now(); vact = true; vult = vT0; vproc = 0; requestAnimationFrame(bucleVidrio);
  }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var rngBackup = Math.random;
  function grietaSemilla(c, x, y, ang, len, prof, semilla) { var r = mulberry(semilla * 977 + Math.floor(ang * 1000)); var o = Math.random; Math.random = r; try { grieta(c, x, y, ang, len, prof, 1); } finally { Math.random = o; } }
  function anillo(c, x, y, rr, k) { c.beginPath(); var n = 18, a0 = k * 2.1, n2 = Math.round(n * (0.45 + 0.1 * k)); for (var i = 0; i <= n2; i++) { var a = a0 + i / n * 6.2832, kk = rr * (0.92 + 0.16 * ((i * 7919) % 13) / 13); var px = x + Math.cos(a) * kk, py = y + Math.sin(a) * kk * 0.8; if (i) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke(); }
  function bucleVidrio(now) {
    if (!vact) return;
    var dt = Math.min(0.05, (now - vult) / 1000); vult = now;
    var p = (now - vT0) / vDur;
    if (p >= 1) { vact = false; vid.remove(); vid = null; if (vidF) { vidF.remove(); vidF = null; } return; }
    // la máscara de ruido borra el vidrio poco a poco (se recalcula unas 6 veces por segundo)
    if (now - vproc > 160) {
      vproc = now; var d = vctx.createImageData(vW, vH), o = d.data, b = vbase.data, t = p * 1.3 - 0.15;
      for (var i = 0, k = 0; i < vnoise.length; i++, k += 4) { var a = b[k + 3]; if (!a) continue; var u = (vnoise[i] - t) / 0.18; u = u < 0 ? 0 : (u > 1 ? 1 : u); o[k] = b[k]; o[k + 1] = b[k + 1]; o[k + 2] = b[k + 2]; o[k + 3] = a * u * u * (3 - 2 * u); }
      vctx.putImageData(d, 0, 0);
    }
    // los trocitos de vidrio caen (capa propia que se borra en cada cuadro)
    var T = (now - vT0) / 1000;
    vfx.clearRect(0, 0, vW, vH);
    if (T < 4.5) fragm.forEach(function (f) {
      if (T < f.ret) return; f.edad += dt; f.vy += 520 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
      var al = Math.max(0, 1 - f.edad / 2.6); if (al <= 0) return;
      vfx.save(); vfx.translate(f.x, f.y); vfx.rotate(f.rot); vfx.globalAlpha = al; vfx.fillStyle = 'rgba(225,240,255,.4)'; vfx.strokeStyle = 'rgba(255,255,255,.9)'; vfx.lineWidth = 1;
      vfx.beginPath(); vfx.moveTo(-f.s, f.s * 0.6); vfx.lineTo(f.s * 0.2, -f.s); vfx.lineTo(f.s, f.s * 0.5); vfx.closePath(); vfx.fill(); vfx.stroke(); vfx.restore();
    });
    requestAnimationFrame(bucleVidrio);
  }

  window.Explosion = {
    iniciar: function () {
      ciudad = $('#ciudad'); cv = document.createElement('canvas'); cv.id = 'hongoCanvas'; cv.setAttribute('aria-hidden', 'true'); ciudad.appendChild(cv); cx = cv.getContext('2d'); medir();
      if (window.ResizeObserver) new ResizeObserver(medir).observe(cv); else window.addEventListener('resize', medir);
    },
    hongo: function (x, y) { if (!cv) return; if (cfg().animaciones === false) return; lanzarHongo(x, y); },
    vidrio: function () { if (cfg().animaciones === false) return; lanzarVidrio(); },
    activo: function () { return { hongo: activo, vidrio: vact, particulas: parts.length }; }
  };
})();
