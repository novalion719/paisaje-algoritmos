/* Control de rendimiento: mide los cuadros por segundo y baja la calidad de los efectos pesados si el equipo no puede con ellos.
   Rend.nivel: 0 = alta, 1 = media, 2 = baja. Rend.k es un factor (1, 0.6, 0.35) que usan los efectos para reducir partículas y capas.
   Si el equipo vuelve a ir sobrado, sube la calidad poco a poco. No toca la configuración de la persona (animaciones sí/no). */
(function () {
  'use strict';
  var R = window.Rend = { nivel: 0, k: 1, fps: 60, auto: true };
  var KS = [1, 0.6, 0.35], ult = 0, ema = 60, lento = 0, rapido = 0, t1 = 0, enfria = 0;
  function bucle(t) {
    requestAnimationFrame(bucle);
    if (!ult) { ult = t; t1 = t; return; }
    var dt = t - ult; ult = t;
    if (dt > 1000) return;                          // pestaña oculta o pausa larga: no cuenta
    ema += (1000 / Math.max(8, dt) - ema) * 0.08; R.fps = ema;
    if (t - t1 < 1000) return; t1 = t; enfria -= 1;
    if (!R.auto) return;
    if (ema < 38) { lento++; rapido = 0; } else if (ema > 55) { rapido++; lento = Math.max(0, lento - 1); } else { lento = Math.max(0, lento - 1); }
    if (lento >= 3 && enfria <= 0 && R.nivel < 2) { R.nivel++; R.k = KS[R.nivel]; lento = 0; enfria = 5; document.documentElement.setAttribute('data-calidad', R.nivel); }
    else if (rapido >= 14 && enfria <= 0 && R.nivel > 0) { R.nivel--; R.k = KS[R.nivel]; rapido = 0; enfria = 8; document.documentElement.setAttribute('data-calidad', R.nivel); }
  }
  R.poner = function (n) { R.nivel = Math.max(0, Math.min(2, n)); R.k = KS[R.nivel]; R.auto = false; document.documentElement.setAttribute('data-calidad', R.nivel); };
  R.n = function (cantidad) { return Math.max(1, Math.round(cantidad * R.k)); };   // reduce un número de partículas
  document.documentElement.setAttribute('data-calidad', 0);
  requestAnimationFrame(bucle);
})();
