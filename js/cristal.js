/* El gran cristal de la torre.
   - Azul (el del comienzo): une la ciudad con el Cielo (ganas más puntos), pero las plantas crecen más lento.
   - Transparente (el último): los edificios casi no gastan energía, pero la Tierra y el Cielo suben más despacio.
   - Sin cristal todo queda estable. Hubo un tercero, el verde de los fundadores: solo existe en la historia.
   SECRETO: al tocarlo suelta una estrellita para el edificio que menos tiene, una cada minuto, y se agrieta un poco. Tres veces aguanta;
   si se insiste una cuarta, se corrompe. Corrupto se puede calmar siguiendo su latido, tocando las alertas o estudiando.
   El transparente está en la mina cuando el azul se rompe, o si una bomba estalla cerca de ella (lo desentierra).
   h.cristal = 'azul' | 'blanco' | null · h.grietas = 0-3 · h.blanco = null | 'mina' | 'carro' | 'torre' | 'gastado' */
(function () {
  'use strict';
  var IDS = ['piano', 'receta', 'robot', 'arbol', 'robots', 'libro'], MAX = 3, ESPERA = 60, CICLO = 1.8;
  var F = { azul: { cielo: 1.5, planta: 0.75, energia: 1 }, blanco: { cielo: 0.7, planta: 0.75, energia: 0.3 } };
  var zona = null, svg = null, aro = null, espera = 0, t = 0, fx = null, usado = false, insiste = 0;
  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  function cfg() { return Almacen.estado.config; }
  function est(id) { return Almacen.estado.actividades[id].estrellas; }
  function hay() { var h = H(); return Ciudad.creada() && Torre.hayCristal() && !Torre.esperanzada() && !h.torreRota; }
  function tipo() { return hay() ? (H().cristal || 'azul') : null; }
  function clic(ev) {
    if (ev) ev.stopPropagation(); var h = H(); if (!hay()) { Torre.manejaClic(); return; } if (h.corrupcion) { latido(); return; } if (h.apoc && h.apoc.fase) return;
    h.grietas = h.grietas || 0; var P = Torre.puntos(), c = IDS.filter(function (id) { return est(id) < 5 && (h.destruidos || []).indexOf(id) < 0; }).sort(function (a, b) { return est(a) - est(b); });
    if (espera > 0) { tiembla(); insiste++; fx.particula(P.cx + (Math.random() - 0.5) * 50, P.cy + 20, 0, -20, '#bfe9ff', 0.7, 1.6); if (insiste === 3) fx.melo(h.grietas >= 2 ? 'El cristal tiembla… Parece cansado.' : 'El cristal brilla despacio. Quizá más tarde…'); return; }
    if (h.grietas >= MAX) { insiste = 0; fx.temblor(900); fx.melo('Insististe demasiado… ¡El cristal no aguantó!'); Torre.corromper(false); pintar(); return; }
    if (!c.length) { tiembla(); fx.melo('El cristal no tiene nada que darte: ya lo lograste todo.'); return; }
    insiste = 0; espera = ESPERA; h.grietas++; var id = c[0], e = Torre.puntos().top[id]; volar(P.cx, P.cy + 20, e[0], e[1] + 40, function () { Almacen.estado.actividades[id].estrellas = Math.min(5, est(id) + 1); Almacen.guardar(); fx.estallido(e[0], e[1] + 40, '#ffe680', 30); Sonidos.efecto('estrella', cfg()); if (window.Ciudad) Ciudad.actualizar(); if (window.Energia) Energia.pintar(); if (window.Salud) Salud.actualizar(); });
    Almacen.guardar(); Sonidos.efecto('moneda', cfg()); setTimeout(function () { Sonidos.efecto('barrera', cfg()); tiembla(); fx.temblor(150 + h.grietas * 150); fx.estallido(P.cx, P.cy + 20, '#ffffff', 14); pintar(); }, 700);
    setTimeout(function () { fx.melo(h.grietas === 1 ? '¡Un secreto! El cristal soltó una estrellita… ¡crac! ¿Oíste eso?' : (h.grietas === 2 ? 'Otra estrellita… y otra grieta. El cristal se está poniendo rojo.' : 'La tercera estrellita. El cristal casi no aguanta: si insistes, se romperá.')); }, 1100);
  }
  function volar(x0, y0, x1, y1, f) { var e = document.createElement('span'); e.className = 'estrella-vuela'; e.textContent = '⭐'; $('#torreCapa').appendChild(e); var a = performance.now(); (function p(n) { var k = Math.min(1, (n - a) / 1300), u = 1 - k, cx = (x0 + x1) / 2, cy = Math.min(y0, y1) - 90; e.style.left = ((u * u * x0 + 2 * u * k * cx + k * k * x1) / 1344 * 100) + '%'; e.style.top = ((u * u * y0 + 2 * u * k * cy + k * k * y1) / 756 * 100) + '%'; if (k < 1) requestAnimationFrame(p); else { e.remove(); f(); } })(a); }
  function tiembla() { var c = $('.tcristal'); if (!c || !c.animate) return; c.animate([{ rotate: '0deg' }, { rotate: '-3deg' }, { rotate: '3deg' }, { rotate: '-2deg' }, { rotate: '0deg' }], { duration: 320 }); }
  /* Calmar el latido: un aro se cierra sobre el cristal; hay que tocarlo justo cuando lo abraza. Cinco aciertos lo calman. */
  function escala() { return 2.7 - 2 * ((t % CICLO) / CICLO); }
  function latido() { var s = escala(), P = Torre.puntos(); if (usado) return; if (s > 0.82 && s < 1.4) { usado = true; Torre.calmarUno(); fx.onda(P.cx, P.cy + 24, 120, 0.8, '#7ff5ff', 4); Sonidos.efecto('carga', cfg()); aro.classList.add('bien'); setTimeout(function () { aro.classList.remove('bien'); }, 350); } else { Sonidos.efecto('error', cfg()); fx.melo('Espera a que el aro abrace el cristal, y tócalo en ese momento.'); } }
  function paso(dt) {
    var h = H(), v = hay(), cor = v && !!h.corrupcion; if (espera > 0) espera -= dt; t += dt; if (t % CICLO < dt) usado = false;
    aro.hidden = !cor || !!$('.ret-aviso, .bomba-ov'); if (!aro.hidden) { var s = escala(); aro.style.scale = s.toFixed(3); aro.classList.toggle('justo', s > 0.82 && s < 1.4); }
    var g = v ? (cor ? 3 : Math.min(MAX, h.grietas || 0)) : 0; if (svg.dataset.g !== String(g)) svg.dataset.g = g; zona.hidden = !v; var c = $('.tcristal'); if (c) { c.dataset.g = cor ? 0 : g; c.classList.toggle('blanco', tipo() === 'blanco'); } svg.classList.toggle('blanco', tipo() === 'blanco');
  }
  function pintar() { paso(0); }
  window.Cristal = {
    tipo: tipo, clic: clic, pintar: pintar, espera: function (v) { if (v !== undefined) espera = v; return espera; }, escala: escala,
    // cuánto cambia algo por el cristal que hay ahora: 'cielo' (puntos), 'planta' (crecimiento), 'energia' (gasto)
    factor: function (que) { var k = tipo(); return k && !H().corrupcion ? F[k][que] : 1; },
    romper: function () { var h = H(); if (h.cristal === 'blanco') h.blanco = 'gastado'; else if (!h.blanco) h.blanco = 'mina'; h.cristal = null; h.grietas = 0; Almacen.guardar(); pintar(); if (window.Mina) Mina.pintar(); },
    // una bomba cerca de la mina desentierra el cristal transparente
    explosionCerca: function (x, y) { var h = H(), z = Zonas.get('mina'); if (h.blanco || Math.hypot(z.x - x, (z.y - y) * 1.3) > 210) return false; h.blanco = 'mina'; Almacen.guardar(); setTimeout(function () { fx.aviso({ icono: '<img class="mina-bomba" alt="" src="assets/ciudad/cristal-grande-blanco.webp">', titulo: 'La explosión abrió la mina', texto: 'En el fondo apareció un cristal enorme y transparente. Lleva la vagoneta si quieres sacarlo.' }); Mina.pintar(); }, 7600); return true; },
    // el transparente llega a la torre
    poner: function () { var h = H(), P = Torre.puntos(); h.blanco = 'torre'; h.cristal = 'blanco'; h.grietas = 0; h.torreRota = false; h.corrupcion = null; Mina.M().torre = 3; espera = ESPERA; Almacen.guardar(); fx.destello('#ffffff', 1000); fx.temblor(600); fx.onda(P.cx, 430, 700, 1.8, '#ffffff', 5); Sonidos.efecto('pulso', cfg()); Torre.actualizar(); if (window.Ciudad) Ciudad.actualizar(); Carros.actualizar(); pintar();
      setTimeout(function () { fx.aviso({ icono: '<img class="mina-bomba" alt="" src="assets/ciudad/cristal-grande-blanco.webp">', titulo: 'El cristal transparente', texto: 'Este sí parece el bueno: los edificios casi no gastan energía. Aunque las plantas y el cielo van más despacio… Es el último que queda.' }); }, 1300); },
    iniciar: function () {
      fx = Retos.fx; var c = $('#torreCapa'), P = Torre.puntos(), l = (P.cx / 1344 * 100) + '%', y = ((P.cy + 24) / 756 * 100) + '%'; [1, 2].forEach(function () { var i = new Image(); i.src = 'assets/ciudad/cristal-grande-blanco.webp'; });
      svg = document.createElement('div'); svg.id = 'grietas'; svg.setAttribute('aria-hidden', 'true'); svg.style.left = l; svg.style.top = y; svg.innerHTML = '<svg viewBox="0 0 60 100"><path class="g1" d="M30 8 L24 26 L35 38 L22 54"/><path class="g2" d="M44 34 L33 46 L42 60 L30 78"/><path class="g3" d="M14 40 L26 50 L16 64 L28 72 L22 92"/></svg>'; c.appendChild(svg);
      aro = document.createElement('div'); aro.id = 'latido'; aro.hidden = true; aro.setAttribute('aria-hidden', 'true'); aro.style.left = l; aro.style.top = y; c.appendChild(aro);
      zona = document.createElement('button'); zona.type = 'button'; zona.id = 'toqueCristal'; zona.setAttribute('aria-label', 'El cristal de la torre'); zona.style.left = l; zona.style.top = y; zona.addEventListener('click', clic); c.appendChild(zona);
      var u = performance.now(); setInterval(function () { var n = performance.now(), dt = Math.min(0.2, (n - u) / 1000); u = n; var pa = $('#pantalla-algoritmos'); if (pa && !pa.hidden) paso(dt); }, 40);
    }
  };
})();
