/* La destrucción del mundo: 7 paisajes (de la ciudad en ruinas al desierto) que se van tragando el mapa muy despacio.
   Cada uno entra con una máscara de ruido: avanza por manchas, como la arena o el fuego, no de golpe.
   nivel 0 = la ciudad de siempre; 7 = desierto. Al devolver la vida, el camino se recorre al revés. */
(function () {
  'use strict';
  var AN = 1344, AL = 756, N = 7, MW = 336, MH = 189, SEG = 6.5;
  var cv = null, cx = null, mk = null, mx = null, tmp = null, tx = null, ruido = null, imgs = [], nivel = 0, meta = 0, vel = 0, ult = 0, pinta = 0, fin = null, vivo = false;
  function hash(i, j) { var n = (i * 374761393 + j * 668265263) | 0; n = (n ^ (n >> 13)) * 1274126177 | 0; return ((n ^ (n >> 16)) >>> 0) / 4294967295; }
  function vn(x, y) { var i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; }
  function preparar() {
    if (cv) return;
    cv = document.createElement('canvas'); cv.id = 'mundoCapa'; cv.width = AN; cv.height = AL; cv.setAttribute('aria-hidden', 'true'); document.querySelector('#ciudad').appendChild(cv); cx = cv.getContext('2d');
    mk = document.createElement('canvas'); mk.width = MW; mk.height = MH; mx = mk.getContext('2d'); tmp = document.createElement('canvas'); tmp.width = AN; tmp.height = AL; tx = tmp.getContext('2d');
    ruido = []; for (var k = 0; k < 3; k++) { var r = new Float32Array(MW * MH), mn = 9, xx = -9; for (var j = 0; j < MH; j++) for (var i = 0; i < MW; i++) { var x = i + k * 911, v = vn(x * 0.017, j * 0.021) * 0.56 + vn(x * 0.052, j * 0.06) * 0.28 + vn(x * 0.16, j * 0.18) * 0.16; r[j * MW + i] = v; if (v < mn) mn = v; if (v > xx) xx = v; } for (var q = 0; q < r.length; q++) r[q] = (r[q] - mn) / (xx - mn); ruido.push(r); }
    for (var m = 1; m <= N; m++) { var im = new Image(); im.src = 'assets/ciudad/mundo-' + m + '.webp'; imgs[m] = im; }
  }
  function dibujar() {
    var i = Math.min(N, Math.floor(nivel)), f = nivel - i, a = imgs[i], b = imgs[i + 1];
    cx.globalCompositeOperation = 'source-over'; cx.clearRect(0, 0, AN, AL);
    if (i >= 1 && a && a.complete && a.naturalWidth) cx.drawImage(a, 0, 0, AN, AL);
    if (f > 0.001 && b && b.complete && b.naturalWidth) {
      var r = ruido[i % 3], d = mx.createImageData(MW, MH), o = d.data, t = f * 1.24 - 0.12; for (var k = 0, q = 3; k < r.length; k++, q += 4) { var u = (t - r[k]) / 0.12 + 0.5; u = u < 0 ? 0 : (u > 1 ? 1 : u); o[q] = 255 * u * u * (3 - 2 * u); } mx.putImageData(d, 0, 0);
      tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, AN, AL); tx.drawImage(b, 0, 0, AN, AL); tx.globalCompositeOperation = 'destination-in'; tx.drawImage(mk, 0, 0, AN, AL); cx.drawImage(tmp, 0, 0);
    }
    var c = document.querySelector('#ciudad'); c.classList.toggle('mundo-lleno', nivel >= 1); if (nivel >= 1) c.classList.remove('tiembla'); cv.hidden = nivel <= 0;
  }
  function bucle(now) {
    if (!vivo) return; var dt = Math.min(0.1, (now - ult) / 1000); ult = now;
    var pa = document.querySelector('#pantalla-algoritmos'); if (pa && !pa.hidden) { nivel += (meta > nivel ? 1 : -1) * Math.min(Math.abs(meta - nivel), dt * vel); pinta -= dt; if (pinta <= 0 || nivel === meta) { pinta = 0.07; dibujar(); } }
    if (nivel === meta) { vivo = false; var g = fin; fin = null; if (g) g(); return; }
    requestAnimationFrame(bucle);
  }
  // lleva el paisaje hasta el nivel n en «seg» segundos por paisaje
  function ir(n, seg, alTerminar) { if (n > nivel && !muerto() && window.Coherencia) Coherencia.alMorir(); preparar(); meta = Math.max(0, Math.min(N, n)); vel = 1 / (window.__mundoSeg || seg || SEG); fin = alTerminar || fin; if (!vivo) { vivo = true; ult = performance.now(); requestAnimationFrame(bucle); } }
  // el mundo está destruido (o destruyéndose): nada más debe seguir pasando
  function muerto() { var a = Almacen.estado.historia.apoc; return meta > 0 || nivel > 0 || !!(a && a.fase === 'fin'); }
  window.Mundo = {
    muerto: muerto,
    // ya no se ve la ciudad: los efectos sueltos no se dibujan (menos los del riego que devuelve la vida)
    mudo: function () { return muerto() && (nivel >= 1 || !vivo) && !(window.Apoc && Apoc.fase() === 'reconstruye'); },
    ir: ir, destruir: function (f) { ir(N, SEG, f); }, nivel: function () { return nivel; }, enCurso: function () { return vivo; },
    olvidar: function () { fin = null; },
    fijar: function (n) { if (!cv && n <= 0) return; preparar(); vivo = false; nivel = meta = n; dibujar(); imgs.forEach(function (im) { if (!im.complete) im.addEventListener('load', dibujar); }); }
  };
})();
