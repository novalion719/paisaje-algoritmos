/* Artes · El latido del cristal: escuchar un ritmo y seguirlo.
   Es el mismo aro que late cuando el cristal se corrompe, sin peligro y empezando despacio: quien lo aprende aquí lo calma mejor allá
   (cada acierto vale doble). Tres ritmos; fallar repite el ritmo desde el comienzo. h.retos2.latido */
(function () {
  'use strict';
  var fx = null, bot = null, RITMOS = [[2.8, 3, 'Despacio'], [2.2, 4, 'Más vivo'], [1.8, 5, 'Como late de verdad']], NOTAS = [262, 330, 392, 440, 524];
  function H() { return Almacen.estado.historia; }
  function cfg() { return Almacen.estado.config; }
  function hecho() { return !!(H().retos2 && H().retos2.latido); }
  function abrir() {
    if (document.querySelector('.bomba-ov')) return; var ov = document.createElement('div'); ov.className = 'bomba-ov';
    ov.innerHTML = '<div class="bomba-caja lat-caja"><h2>El latido del cristal</h2><p class="lat-que">Toca el cristal (o la barra espaciadora) cuando el aro lo abrace y se ponga azul. Son 3 ritmos: cada vez más vivos.</p><button type="button" class="lat-mesa" aria-label="El cristal: toca aquí o pulsa espacio"><i class="lat-aro"></i><img alt="" src="assets/ciudad/cristal-grande-azul.webp"></button><div class="lat-puntos"></div><div class="bomba-pie"><button type="button" class="bomba-sec" data-x="no">Después</button></div></div>'; document.body.appendChild(ov);
    var aro = ov.querySelector('.lat-aro'), mesa = ov.querySelector('.lat-mesa'), que = ov.querySelector('.lat-que'), r = 0, n = 0, t0 = performance.now(), vuelta = 0, usada = -1, fin = false;
    function escala(t) { var c = RITMOS[r][0] * 1000; vuelta = Math.floor((t - t0) / c); return 2.7 - 2 * (((t - t0) % c) / c); }
    function puntos() { ov.querySelector('.lat-puntos').innerHTML = RITMOS.map(function (q, i) { var s = ''; for (var k = 0; k < q[1]; k++) s += '<i class="' + (i < r || (i === r && k < n) ? 'si' : '') + '"></i>'; return '<span class="' + (i === r ? 'va' : '') + '">' + s + '</span>'; }).join(''); }
    function salir() { fin = true; removeEventListener('keydown', tecla, true); ov.remove(); }
    function tecla(e) { if (e.key === ' ' || e.key === 'Enter') { if (e.target && e.target.dataset && e.target.dataset.x) return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) toca(); } else if (e.key === 'Escape') { e.stopPropagation(); salir(); } }
    function toca() {
      if (fin) return; var s = escala(performance.now()); if (usada === vuelta) return;
      if (s > 0.8 && s < 1.42) {
        usada = vuelta; Sonidos.nota(NOTAS[n % NOTAS.length]); mesa.classList.remove('bien'); void mesa.offsetWidth; mesa.classList.add('bien'); n++;
        if (n >= RITMOS[r][1]) { r++; n = 0; if (r >= RITMOS.length) { gana(); return; } t0 = performance.now() + 500; usada = -1; que.textContent = '¡Bien! Ritmo ' + (r + 1) + ' de 3: ' + RITMOS[r][2].toLowerCase() + '. Sigue el aro.'; } else que.textContent = 'Bien: ' + n + ' de ' + RITMOS[r][1] + '. Espera la próxima vuelta del aro.';
      } else { usada = vuelta; n = 0; Sonidos.efecto('error', cfg()); que.textContent = s >= 1.42 ? 'Muy pronto. Espera a que el aro llegue. Este ritmo empieza otra vez.' : 'Muy tarde. Este ritmo empieza otra vez.'; }
      puntos();
    }
    function gana() { r = RITMOS.length; puntos(); fin = true; que.textContent = 'Ya conoces su latido. Si algún día el cristal se corrompe, sabrás calmarlo.'; Sonidos.efecto('melodia', cfg()); setTimeout(function () { salir(); var h = H(); h.retos2 = h.retos2 || {}; h.retos2.latido = true; Almacen.guardar(); pintar(); }, 2600); }
    (function cuadro(t) { if (!ov.isConnected) return; if (!fin) { var s = escala(Math.max(t, t0)); aro.style.scale = s.toFixed(3); aro.classList.toggle('justo', s > 0.8 && s < 1.42); } requestAnimationFrame(cuadro); })(performance.now());
    mesa.addEventListener('pointerdown', function (e) { e.preventDefault(); toca(); }); ov.querySelector('[data-x=no]').addEventListener('click', salir); addEventListener('keydown', tecla, true); puntos();
    ov.__escala = function () { return usada === vuelta ? 9 : escala(performance.now()); };
  }
  function pintar() {
    var h = H(), si = Ciudad.creada() && !hecho() && Almacen.estado.actividades.piano.estrellas >= 3 && !h.corrupcion && !(h.apoc && h.apoc.fase) && h.bomba !== 'descontrolada' && (h.destruidos || []).indexOf('piano') < 0;
    if (!si) { if (bot) { bot.remove(); bot = null; } return; } if (bot) return;
    var z = Zonas.get('latido'); bot = document.createElement('button'); bot.type = 'button'; bot.className = 'latido-boton'; bot.setAttribute('aria-label', 'Algo late cerca de Artes'); bot.innerHTML = '<i></i><i></i><img alt="" src="assets/ciudad/cristal-edif.webp"><span>Escucha el latido</span>'; bot.style.left = z.x / 1344 * 100 + '%'; bot.style.top = z.y / 756 * 100 + '%';
    bot.addEventListener('click', function (e) { e.stopPropagation(); abrir(); }); document.querySelector('#torreCapa').appendChild(bot);
  }
  window.Latido = { iniciar: function () { fx = Retos.fx; setInterval(pintar, 1000); }, abrir: abrir, hecho: hecho };
})();
