/* El paisaje herido por una bomba vuelve al verde de a poco: la cicatriz se deshace en manchas muy finas, desde los bordes hacia el cráter.
   Se usa un ruido de seis escalas (de manchas grandes a granos de 2 px). Paisaje.pintar(tipo, v): v = 1 recién herido, 0 sano. */
(function () {
  'use strict';
  var W = 672, HH = 378, cv = null, cx = null, mk = null, mx = null, ruido = null, orden = null, ordenC = '', imgs = {}, ult = '', cen = [672, 400];
  function hash(i, j) { var n = (i * 374761393 + j * 668265263) | 0; n = (n ^ (n >> 13)) * 1274126177 | 0; return ((n ^ (n >> 16)) >>> 0) / 4294967295; }
  function vn(x, y) { var i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; }
  function preparar() {
    if (cv) return true; var ref = document.querySelector('.ciu-destruido'); if (!ref) return false;
    cv = document.createElement('canvas'); cv.width = W; cv.height = HH; cv.className = 'ciu-bomba'; cv.setAttribute('aria-hidden', 'true'); ref.parentNode.insertBefore(cv, ref); cx = cv.getContext('2d'); mk = document.createElement('canvas'); mk.width = W; mk.height = HH; mx = mk.getContext('2d');
    ruido = new Float32Array(W * HH); var mn = 9, xx = -9, F = [[0.006, 0.34], [0.016, 0.24], [0.04, 0.17], [0.1, 0.12], [0.24, 0.08], [0.55, 0.05]];
    for (var j = 0; j < HH; j++) for (var i = 0; i < W; i++) { var v = 0; for (var k = 0; k < 6; k++) v += vn(i * F[k][0] + k * 71, j * F[k][0] * 1.25 + k * 37) * F[k][1]; ruido[j * W + i] = v; if (v < mn) mn = v; if (v > xx) xx = v; }
    for (var q = 0; q < ruido.length; q++) ruido[q] = (ruido[q] - mn) / (xx - mn); return true;
  }
  // cada píxel recibe su turno (0 a 1): primero los bordes, al final el cráter, siempre en manchas
  function turnos(c) {
    var k = c.join(); if (orden && ordenC === k) return orden; ordenC = k; var n = W * HH, f = new Float32Array(n), H2 = new Uint32Array(1024), i, j, p = 0; orden = new Float32Array(n);
    for (j = 0; j < HH; j++) for (i = 0; i < W; i++, p++) { var dx = (i - c[0]) / 420, dy = (j - c[1]) / 260; f[p] = ruido[p] * 0.72 + Math.min(1, Math.sqrt(dx * dx + dy * dy)) * 0.28; H2[Math.min(1023, f[p] * 1023 | 0)]++; }
    var A = new Float32Array(1024), s = 0; for (i = 0; i < 1024; i++) { s += H2[i]; A[i] = s / n; } for (p = 0; p < n; p++) orden[p] = A[Math.min(1023, f[p] * 1023 | 0)]; return orden;
  }
  function pintar(tipo, v) {
    if (!tipo || v <= 0) { if (cv) { cv.hidden = true; ult = ''; } return; } if (!preparar()) return; cv.hidden = false;
    var im = imgs[tipo]; if (!im) { im = imgs[tipo] = new Image(); im.src = 'assets/ciudad/mapa-' + tipo + '.webp'; im.addEventListener('load', function () { ult = ''; pintar(tipo, v); }); } if (!im.complete || !im.naturalWidth) return;
    var nu = Almacen.estado.historia.nunca, c = nu && typeof nu.x === 'number' ? [Math.round(nu.x / 2), Math.round(nu.y / 2)] : [cen[0] / 2, cen[1] / 2], cl = tipo + v.toFixed(4); if (cl === ult) return; ult = cl;
    var d = mx.createImageData(W, HH), o = d.data, t = v * 1.07 - 0.035, T = turnos(c), n = W * HH, q = 3, p = 0;
    for (; p < n; p++, q += 4) { var u = (t - T[p]) / 0.07 + 0.5; o[q] = u <= 0 ? 0 : (u >= 1 ? 255 : 255 * u * u * (3 - 2 * u)); }
    mx.putImageData(d, 0, 0); cx.globalCompositeOperation = 'source-over'; cx.clearRect(0, 0, W, HH); cx.drawImage(im, 0, 0, W, HH); cx.globalCompositeOperation = 'destination-in'; cx.drawImage(mk, 0, 0);
  }
  window.Paisaje = { pintar: pintar };
})();
