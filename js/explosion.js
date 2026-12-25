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
  function pct(v, t) { return (v / (t || AN) * 100) + '%'; }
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
  var hongoSrc = null;
  function hongoImg(x, y, k) {
    var Hb = Math.max(170, Math.min(440, y + 100)) * (k || 1), Wb = Hb * 0.75;
    var cont = document.createElement('div'); cont.className = 'hongo-img'; cont.style.left = pct(x); cont.style.top = pct(y + 18, AL); cont.style.width = (Wb / AN * 100) + '%'; cont.style.aspectRatio = '3 / 4';
    var capas = [
      { m: 'linear-gradient(to bottom, transparent 60%, #000 70%)', o: '50% 100%', d: 1300, r: 0, de: [{ transform: 'scale(.15,.04)', opacity: 0 }, { transform: 'scale(1,1)', opacity: 1 }] },
      { m: 'linear-gradient(to bottom, transparent 36%, #000 46%, #000 64%, transparent 74%)', o: '50% 70%', d: 1900, r: 250, de: [{ transform: 'scale(.35,.02)', opacity: 0 }, { transform: 'scale(1,1)', opacity: 1 }] },
      { m: 'linear-gradient(to bottom, #000 0, #000 42%, transparent 52%)', o: '50% 46%', d: 2700, r: 450, de: [{ transform: 'translateY(36%) scale(.2)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1 }] }
    ];
    capas.forEach(function (c) {
      var im = document.createElement('img'); im.alt = ''; im.src = 'assets/ciudad/hongo-ref.webp'; im.style.webkitMaskImage = im.style.maskImage = c.m; im.style.transformOrigin = c.o; cont.appendChild(im);
      if (im.animate) im.animate(c.de, { duration: c.d, delay: c.r, easing: 'cubic-bezier(.12,.75,.3,1)', fill: 'both' });
    });
    ciudad.appendChild(cont);
    if (cont.children[2] && cont.children[2].animate && (!window.Rend || Rend.nivel < 2)) setTimeout(function () { var c = cont.children[2]; c.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.025,.985) rotate(.4deg)' }, { transform: 'scale(.985,1.02) rotate(-.4deg)' }, { transform: 'scale(1,1)' }], { duration: 3600, iterations: Infinity, easing: 'ease-in-out' }); }, 3000);   // el sombrero hierve
    if (cont.animate) { var f = cont.animate([{ opacity: 1, transform: 'translateY(0)' }, { opacity: 1, transform: 'translateY(-1%)', offset: 0.55 }, { opacity: 0, transform: 'translateY(-5%)' }], { duration: 14000, easing: 'linear', fill: 'forwards' }); f.onfinish = function () { cont.remove(); }; } else setTimeout(function () { cont.remove(); }, 14000);
  }
  function lanzarHongo(x, y, k) {
    org = { x: x, y: y }; t0 = performance.now(); parts = []; bolas = [{ x: x, y: y - 24, r: 110 * (k || 1), dur: 1.5 }, { x: x, y: y - 6, r: 150 * (k || 1), dur: 0.6 }];
    for (var i = 0; i < 46; i++) parts.push({ k: 'd', ph: i / 46 * 6.2832 + Math.random() * 0.3, s: (16 + Math.random() * 14) * (k || 1), w: 0.7 + Math.random() * 0.6 });
    hongoImg(x, y, k);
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
    parts.forEach(function (p) { if (p.k !== 'd') return; var dist = 16 + 120 * (1 - Math.exp(-T * p.w)); var a = Math.max(0, 1 - T / 6.5) * 0.28 * Math.min(1, T / 0.2); puff(x + Math.cos(p.ph) * dist, y + 6 + Math.sin(p.ph) * dist * 0.27, p.s * (1 + T * 0.18), 84, a); });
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
  var vidImgs = {}, vmask = null, vmx = null;
  function cargaVidrio(n) { if (!vidImgs[n]) { var i = new Image(); i.src = 'assets/ciudad/vidrio-' + n + '.webp'; vidImgs[n] = i; } return vidImgs[n]; }
  function lanzarVidrio(cx0, cy0) {
    if (vid) vid.remove();
    vW = 960; vH = Math.round(960 * window.innerHeight / window.innerWidth);
    if (vidF) vidF.remove();
    vid = document.createElement('canvas'); vid.id = 'vidrioRoto'; vid.width = vW; vid.height = vH; vid.setAttribute('aria-hidden', 'true'); document.body.appendChild(vid); vctx = vid.getContext('2d');
    vidF = document.createElement('canvas'); vidF.id = 'vidrioFrag'; vidF.width = vW; vidF.height = vH; vidF.setAttribute('aria-hidden', 'true'); document.body.appendChild(vidF); vfx = vidF.getContext('2d');
    vmask = document.createElement('canvas'); vmask.width = vW; vmask.height = vH; vmx = vmask.getContext('2d');
    vimg = cargaVidrio(1 + Math.floor(Math.random() * 3)); vnW = 240; vnH = Math.max(60, Math.round(240 * vH / vW)); vnoise = fbm(vnW, vnH);
    // trocitos de vidrio que se desprenden alrededor del impacto
    var ix = (cx0 === undefined ? 0.5 : cx0) * vW, iy = (cy0 === undefined ? 0.5 : cy0) * vH;
    fragm = [];
    for (var f = 0, nf = window.Rend ? Rend.n(170) : 170; f < nf; f++) { var ang = Math.random() * 6.2832, lejos = Math.random(), r = lejos * vW * 0.55, fz = 260 + Math.random() * 760, s0 = 3 + Math.pow(Math.random(), 2) * 22, pz = []; for (var q = 0, nq = 3 + Math.floor(Math.random() * 3); q < nq; q++) { var aq = (q + Math.random() * 0.7) / nq * 6.2832, rq = 0.5 + Math.random() * 0.6; pz.push([Math.cos(aq) * rq, Math.sin(aq) * rq]); }
      // cada trozo es una placa 3D: posición y velocidad en profundidad (z) y giro en los tres ejes
      fragm.push({ x: ix + Math.cos(ang) * r, y: iy + Math.sin(ang) * r * 0.62, z: 0, vx: Math.cos(ang) * fz, vy: Math.sin(ang) * fz * 0.7 - 160 - Math.random() * 260, vz: -140 + Math.random() * 620, rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6, wx: (Math.random() - 0.5) * 22, wy: (Math.random() - 0.5) * 22, wz: (Math.random() - 0.5) * 14, s: s0, P: pz, edad: 0, ret: lejos * 0.28 }); }
    vT0 = performance.now(); vact = true; vult = vT0; vproc = 0; requestAnimationFrame(bucleVidrio);
  }
  var vimg = null, vnW = 240, vnH = 135, vmask2 = null;
  function pintaVidrio(p) {
    if (!vimg || !vimg.complete || !vimg.naturalWidth) return;
    vctx.setTransform(1, 0, 0, 1, 0, 0); vctx.globalCompositeOperation = 'source-over'; vctx.clearRect(0, 0, vW, vH);
    var k = Math.max(vW / vimg.naturalWidth, vH / vimg.naturalHeight), w = vimg.naturalWidth * k, h = vimg.naturalHeight * k;
    vctx.drawImage(vimg, (vW - w) / 2, (vH - h) / 2, w, h);
    // la máscara de ruido borra el vidrio poco a poco (sin leer píxeles de la imagen)
    if (!vmask2) { vmask2 = document.createElement('canvas'); }
    if (vmask2.width !== vnW) { vmask2.width = vnW; vmask2.height = vnH; }
    var m2 = vmask2.getContext('2d'), d = m2.createImageData(vnW, vnH), o = d.data, t = p * 1.3 - 0.15;
    for (var i = 0, q = 3; i < vnoise.length; i++, q += 4) { var u = (vnoise[i] - t) / 0.18; u = u < 0 ? 0 : (u > 1 ? 1 : u); o[q] = 255 * u * u * (3 - 2 * u); }
    m2.putImageData(d, 0, 0); vctx.globalCompositeOperation = 'destination-in'; vctx.imageSmoothingEnabled = true; vctx.drawImage(vmask2, 0, 0, vW, vH); vctx.globalCompositeOperation = 'source-over';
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
    if (now - vproc > (window.Rend ? [160, 300, 600][Rend.nivel] : 160)) { vproc = now; pintaVidrio(p); }
    // los trocitos de vidrio caen (capa propia que se borra en cada cuadro)
    var T = (now - vT0) / 1000;
    vfx.clearRect(0, 0, vW, vH);
    if (T < 5) fragm.forEach(function (f) {
      if (T < f.ret) return; f.edad += dt; var roce = 1 - 0.7 * dt; f.vx *= roce; f.vy = f.vy * roce + 900 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.rx += f.wx * dt; f.ry += f.wy * dt; f.rz += f.wz * dt;
      var al = Math.min(1, (3.6 - f.edad) / 1.2); if (al <= 0 || f.y > vH + 60 || f.x < -60 || f.x > vW + 60) return;
      // perspectiva: los trozos que vienen hacia la cámara crecen; las caras brillan según hacia dónde miran
      var e = 700 / Math.max(180, 700 - f.z), cxr = Math.cos(f.rx), sxr = Math.sin(f.rx), cyr = Math.cos(f.ry), syr = Math.sin(f.ry), cz = Math.cos(f.rz), sz = Math.sin(f.rz), luz = Math.pow(Math.abs(cxr * cyr * 0.7 + sxr * 0.5 - syr * 0.3), 6), S = f.s * e;
      function pto(q, g) { var x = q[0] * cz - q[1] * sz, y = q[0] * sz + q[1] * cz, y2 = y * cxr - g * sxr, z2 = y * sxr + g * cxr, x2 = x * cyr + z2 * syr; return [f.x + x2 * S, f.y + y2 * S]; }
      function cara(g) { vfx.beginPath(); f.P.forEach(function (q, i) { var o = pto(q, g); if (i) vfx.lineTo(o[0], o[1]); else vfx.moveTo(o[0], o[1]); }); vfx.closePath(); }
      vfx.globalAlpha = al; vfx.lineWidth = 0.9; cara(0.16); vfx.fillStyle = 'rgba(120,190,215,.35)'; vfx.fill(); vfx.strokeStyle = 'rgba(190,230,245,.6)'; vfx.stroke();   // canto (grosor)
      cara(-0.16); vfx.fillStyle = 'rgba(' + Math.round(150 + 105 * luz) + ',' + Math.round(205 + 50 * luz) + ',255,' + (0.18 + 0.75 * luz).toFixed(2) + ')'; vfx.fill(); vfx.strokeStyle = 'rgba(255,255,255,.95)'; vfx.stroke();
      vfx.globalAlpha = 1;
    });
    requestAnimationFrame(bucleVidrio);
  }

  window.Explosion = {
    iniciar: function () {
      setTimeout(function () { cargaVidrio(1); cargaVidrio(2); cargaVidrio(3); var i = new Image(); i.src = 'assets/ciudad/hongo-ref.webp'; hongoSrc = i; }, 6000);
      ciudad = $('#ciudad'); cv = document.createElement('canvas'); cv.id = 'hongoCanvas'; cv.setAttribute('aria-hidden', 'true'); ciudad.appendChild(cv); cx = cv.getContext('2d'); medir();
      if (window.ResizeObserver) new ResizeObserver(medir).observe(cv); else window.addEventListener('resize', medir);
    },
    hongo: function (x, y, k) { if (!cv || (window.Mundo && Mundo.mudo())) return; if (cfg().animaciones === false) return; lanzarHongo(x, y, k); },
    vidrio: function (px, py) { if (window.Mundo && Mundo.mudo()) return; if (cfg().animaciones === false) return; lanzarVidrio(px, py); },
    activo: function () { return { hongo: activo, vidrio: vact, particulas: parts.length }; }
  };
})();
