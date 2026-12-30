/* El gran cristal de la torre.
   - Azul (el del comienzo): une la ciudad con el Cielo (ganas más puntos), pero las plantas crecen más lento.
   - Transparente (el último): cada ayudante lleva más comida, pero la Tierra y el Cielo suben más despacio.
   - Sin cristal todo queda estable. Hubo un tercero, el verde de los fundadores: solo existe en la historia.
   SECRETO del azul: cada cierto tiempo (al azar) toma una luz tenue: ya tiene una estrellita. Al tocarlo la suelta para el edificio que menos
   tiene y se agrieta un poco. Se carga más rápido con superstición (Éter alto) y poco estudio. Tres veces aguanta; la cuarta lo corrompe.
   Corrupto se puede calmar siguiendo su latido, tocando las alertas o estudiando.
   SECRETO del transparente: se carga igual, pero no da estrellas: ilumina la ciudad de arcoíris y todo va 3 veces más rápido, cada vez por más
   tiempo. La cuarta termina desestabilizándolo: estalla en colores y cae escarcha, sin hacer daño. Un gran fragmento queda en el prado de arriba.
   El transparente está en la mina cuando el azul se rompe, o si una bomba estalla cerca de ella (lo desentierra).
   h.cristal = 'azul' | 'blanco' | null · h.grietas = 0-3 · h.blanco = null | 'mina' | 'carro' | 'torre' | 'gastado' */
(function () {
  'use strict';
  var IDS = ['piano', 'receta', 'robot', 'arbol', 'robots', 'libro'], MAX = 3, DURA = [20, 30, 40, 50], VECES = 3, COLORES = ['#ff5a5a', '#ff9a3a', '#ffe14a', '#5fe07a', '#4fc8ff', '#6a7bff', '#c77bff'];
  var iris = 0, irisFin = false, irisS = 0, irisP = 0, capaIris = null, aviso = null, brillo = null;
  var F = { azul: { cielo: 1.15, planta: 0.75, energia: 1 }, blanco: { cielo: 0.8, planta: 0.75, energia: 0.3 } };
  var zona = null, svg = null, aro = null, espera = 0, t = 0, fx = null, usado = false, insiste = 0;
  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  function cfg() { return Almacen.estado.config; }
  function est(id) { return Almacen.estado.actividades[id].estrellas; }
  function hay() { var h = H(); return Ciudad.creada() && Torre.hayCristal() && !Torre.esperanzada() && !h.torreRota; }
  function tipo() { return hay() ? (H().cristal || 'azul') : null; }
  // qué tanto manda la superstición (0 a 1): Éter alto y poco estudio
  function supersticion() { var S = window.Salud; return S ? Math.max(0, Math.min(1, 0.6 * S.fe() / 100 + 0.4 * (1 - S.estudio() / 100))) : 0.5; }
  // tiempo de carga al azar; corre entre 0,8 y 2,4 veces más rápido según la superstición (de 1 a 4 minutos, más o menos)
  function carga() { return 110 + Math.random() * 110; }
  function ritmo() { return 0.55 + 1.9 * supersticion(); }
  function clic(ev) {
    if (ev) ev.stopPropagation(); var h = H(); if (!hay()) { Torre.manejaClic(); return; } if (h.corrupcion) { latido(); return; } if (h.apoc && h.apoc.fase) return;
    if (tipo() === 'blanco') { clicBlanco(); return; }
    h.grietas = h.grietas || 0; var P = Torre.puntos(), c = IDS.filter(function (id) { return est(id) < 5 && (h.destruidos || []).indexOf(id) < 0; }).sort(function (a, b) { return est(a) - est(b); });
    if (espera > 0) { tiembla(); insiste++; fx.particula(P.cx + (Math.random() - 0.5) * 50, P.cy + 20, 0, -20, '#bfe9ff', 0.7, 1.6); if (insiste === 3) fx.melo(h.grietas >= 2 ? 'El cristal tiembla… Parece cansado.' : 'El cristal brilla despacio. Quizá más tarde…'); return; }
    if (h.grietas >= MAX) { insiste = 0; fx.temblor(900); fx.melo('Insististe demasiado… ¡El cristal no aguantó!'); Torre.corromper(false); pintar(); return; }
    if (!c.length) { if (window.Luces) Luces.marcar('estrellita'); tiembla(); fx.melo('El cristal no tiene nada que darte: ya lo lograste todo.'); return; }
    insiste = 0; espera = carga(); h.grietas++; Esperanza.baja(4); h.descuido = Math.min(25, (h.descuido || 0) + 8); if (window.Luces) Luces.marcar('estrellita'); var id = c[0], e = Torre.puntos().top[id]; volar(P.cx, P.cy + 20, e[0], e[1] + 40, function () { Almacen.regalar(id, 3); fx.estallido(e[0], e[1] + 40, '#ffe680', 30); Sonidos.efecto('estrella', cfg()); if (window.Ciudad) Ciudad.actualizar(); if (window.Energia) Energia.pintar(); if (window.Salud) Salud.actualizar(); });
    Almacen.guardar(); Sonidos.efecto('moneda', cfg()); setTimeout(function () { Sonidos.efecto('barrera', cfg()); tiembla(); fx.temblor(150 + h.grietas * 150); fx.estallido(P.cx, P.cy + 20, '#ffffff', 14); pintar(); }, 700);
    setTimeout(function () { fx.melo(h.grietas === 1 ? 'El cristal regaló una estrella a ' + ({ piano: 'Artes', receta: 'Cultura', robot: 'Ingeniería', arbol: 'Biología', robots: 'Ética', libro: 'Lenguaje' })[id] + '. Pero algo crujió: se agrietó.' : (h.grietas === 2 ? 'Otra estrellita… y otra grieta. El cristal se está poniendo rojo.' : 'La tercera estrellita. El cristal casi no aguanta: si insistes, se romperá.')); }, 1100);
  }
  /* ---------- el poder del transparente: luz de arcoíris ---------- */
  function clicBlanco() {
    var h = H(), P = Torre.puntos(), n = h.grietas = h.grietas || 0; if (iris > 0) { tiembla(); return; }
    if (espera > 0) { tiembla(); fx.particula(P.cx + (Math.random() - 0.5) * 50, P.cy + 20, 0, -20, COLORES[Math.floor(Math.random() * 7)], 0.8, 1.8); if (++insiste === 3) fx.melo('El cristal está juntando luz. Cuando brille despacio, tócalo.'); return; }
    insiste = 0; irisFin = n >= MAX; iris = irisS = DURA[Math.min(n, 3)]; if (window.Luces) Luces.marcar('estrellita'); if (!irisFin) h.grietas++; Almacen.guardar(); Sonidos.efecto('melodia', cfg()); COLORES.forEach(function (c, i) { setTimeout(function () { fx.onda(P.cx, P.cy + 40, 260 + i * 110, 1.8, c, 4); }, i * 130); });
    fx.melo(irisFin ? '¡Otra vez! Pero el cristal tiembla mucho…' : (n === 0 ? '¡La ciudad se llenó de colores! Todo va 3 veces más rápido.' : '¡Más colores! Esta vez dura ' + irisS + ' segundos.')); pintar();
  }
  function pasoIris(dt) {
    var P = Torre.puntos(), anim = cfg().animaciones !== false, antes = Math.ceil(iris); iris = Math.max(0, iris - dt); var loco = irisFin && iris < 9, s = Math.ceil(iris);
    if (s !== antes) { if (s % 4 === 0 && window.Energia) { var qf = Energia.falta(); if (qf) Energia.dar(qf, 1, '🌈'); } aviso.textContent = loco ? '🌈 ¡El cristal se desestabiliza!' : '🌈 Todo va ' + VECES + ' veces más rápido · ' + s + ' s'; }
    irisP -= dt; if (irisP <= 0 && anim) {
      irisP = loco ? 0.45 : 0.6; var c = COLORES[Math.floor(Math.random() * 7)], t = P.top[IDS[Math.floor(Math.random() * 6)]]; fx.estallido(t[0], t[1] + 30, c, 6); fx.particula(P.cx, P.cy + 20, (t[0] - P.cx) / 1.6, (t[1] - P.cy) / 1.6, c, 1.6, 3);
      if (loco) { var a = Math.random() * 6.283, x = P.cx + Math.cos(a) * 60, y = P.cy + 24 + Math.sin(a) * 46; fx.bola(x, y, 26 + (9 - iris) * 5, 0.7, c); fx.estallido(x, y, c, 12); fx.onda(P.cx, P.cy + 24, 90 + (9 - iris) * 26, 0.9, c, 3); tiembla(); if (s % 3 === 0) Sonidos.efecto('chispa', cfg()); }
    }
    if (iris <= 0) { espera = carga(); if (irisFin) estallaIris(); irisFin = false; pintar(); }
  }
  // no estalla con violencia: colores, escarcha que no hace daño, y un gran fragmento que cae en el prado de arriba
  function estallaIris() {
    var h = H(), P = Torre.puntos(), cap = $('#torreCapa'); h.torreRota = true; h.corrupcion = null; if (window.Mina && !Mina.libre()) Mina.apagarTorre(); window.Cristal.romper(); if (window.Energia) Energia.sinTorre(); Torre.actualizar(); if (window.Ciudad) Ciudad.actualizar(); if (window.Carros) Carros.actualizar();
    Sonidos.efecto('final', cfg()); fx.temblor(700); fx.destello('#fff6ff', 900); COLORES.forEach(function (c, i) { setTimeout(function () { fx.onda(P.cx, P.cy + 40, 420 + i * 90, 2, c, 6); fx.bola(P.cx + (i - 3) * 22, P.cy + 20 + (i % 2) * 24, 70, 1.1, c); fx.estallido(P.cx, P.cy + 24, c, 34); }, i * 150); });
    escarcha(cap); fragmento(P.cx, P.cy + 24);
    setTimeout(function () { fx.aviso({ icono: '🌈', titulo: 'El cristal se deshizo en colores', texto: 'Cayó como escarcha y no lastimó a nadie. Era el último. Un pedazo grande quedó en el prado de arriba.' }); if (window.Retos2) Retos2.sinCristal(true); }, 5200);
  }
  function escarcha(cap) { if (cfg().animaciones === false) return; var n = window.Rend ? Rend.n(70) : 70; for (var i = 0; i < n; i++) { var e = document.createElement('i'); e.className = 'escarcha'; e.style.left = (Math.random() * 100) + '%'; e.style.setProperty('--c', COLORES[i % 7]); e.style.setProperty('--s', (0.5 + Math.random()).toFixed(2)); e.style.setProperty('--x', ((Math.random() - 0.5) * 90).toFixed(0) + 'px'); e.style.animationDuration = (5 + Math.random() * 5).toFixed(1) + 's'; e.style.animationDelay = (Math.random() * 3).toFixed(1) + 's'; cap.appendChild(e); (function (q) { setTimeout(function () { q.remove(); }, 13500); })(e); } }
  // el gran fragmento vuela hasta el prado (queda guardado desde ya)
  function fragmento(x0, y0) {
    var h = H(), z = Zonas.get('patrimonio'); if (h.fragmento || h.patrimonio) return; h.fragmento = { x: z.x, y: z.y }; volando = true; Almacen.guardar(); var e = document.createElement('div'); e.className = 'fragmento-vuela'; e.innerHTML = Retos2.FRAGMENTO; $('#torreCapa').appendChild(e); var a = performance.now();
    (function p(n) { var k = Math.min(1, (n - a) / 2600), x = x0 + (z.x - x0) * k, y = y0 + (z.y - 20 - y0) * k - Math.sin(k * Math.PI) * 60; e.style.left = (x / 1344 * 100) + '%'; e.style.top = (y / 756 * 100) + '%'; e.style.rotate = (k * 400) + 'deg'; if (Math.random() < 0.5) fx.particula(x, y, 0, 10, COLORES[Math.floor(Math.random() * 7)], 0.9, 2); if (k < 1) requestAnimationFrame(p); else { e.remove(); volando = false; fx.onda(z.x, z.y, 150, 1, '#ffffff', 4); fx.estallido(z.x, z.y - 12, '#c77bff', 26); fx.temblor(250); if (window.Retos2) Retos2.pintar(); } })(a);
  }
  var volando = false;
  function volar(x0, y0, x1, y1, f) { var e = document.createElement('span'); e.className = 'estrella-vuela'; e.textContent = '⭐'; $('#torreCapa').appendChild(e); var a = performance.now(); (function p(n) { var k = Math.min(1, (n - a) / 1300), u = 1 - k, cx = (x0 + x1) / 2, cy = Math.min(y0, y1) - 90; e.style.left = ((u * u * x0 + 2 * u * k * cx + k * k * x1) / 1344 * 100) + '%'; e.style.top = ((u * u * y0 + 2 * u * k * cy + k * k * y1) / 756 * 100) + '%'; if (k < 1) requestAnimationFrame(p); else { e.remove(); f(); } })(a); }
  function tiembla() { var c = $('.tcristal'); if (!c || !c.animate) return; c.animate([{ rotate: '0deg' }, { rotate: '-3deg' }, { rotate: '3deg' }, { rotate: '-2deg' }, { rotate: '0deg' }], { duration: 320 }); }
  /* Calmar el latido: un aro se cierra sobre el cristal; hay que tocarlo justo cuando lo abraza. Cinco aciertos lo calman. */
  var golpes = 0; function ciclo() { return Torre.latido().ciclo; } function justo(s) { var a = Torre.latido().ajuste; return s > a[0] && s < a[1]; }
  function escala() { return 2.7 - 2 * ((t % ciclo()) / ciclo()); }
  function latido() { var s = escala(), P = Torre.puntos(); if (usado) return; if (Torre.latido().perdido) { tiembla(); Sonidos.efecto('error', cfg()); return; } if (justo(s)) { usado = true; Torre.calmarUno(); fx.onda(P.cx, P.cy + 24, 120, 0.8, '#7ff5ff', 4); Sonidos.efecto('carga', cfg()); aro.classList.add('bien'); setTimeout(function () { aro.classList.remove('bien'); }, 350); } else { usado = true; Sonidos.efecto('error', cfg()); Torre.falloLatido(); aro.classList.add('mal'); setTimeout(function () { aro.classList.remove('mal'); }, 300); if (++golpes % 4 === 1) fx.melo('Tócalo justo cuando el aro lo abrace.'); } }
  function paso(dt) {
    var h = H(), v = hay(), cor = v && !!h.corrupcion; if (espera > 0 && !cor && iris <= 0) espera -= dt * ritmo(); if (iris > 0) { if (v && tipo() === 'blanco') pasoIris(dt); else { iris = 0; irisFin = false; } } var irisOn = iris > 0; capaIris.hidden = !irisOn; aviso.hidden = !irisOn; t += dt; if (t % ciclo() < dt) usado = false;
    aro.hidden = !cor || !!$('.ret-aviso, .bomba-ov'); if (!aro.hidden) { var s = escala(); aro.style.scale = s.toFixed(3); aro.classList.toggle('justo', justo(s)); aro.classList.toggle('perdido', !!Torre.latido().perdido); }
    var listo = v && !cor && !irisOn && espera <= 0 && !(h.apoc && h.apoc.fase) && (tipo() === 'blanco' || IDS.some(function (id) { return est(id) < 5; })); brillo.classList.toggle('on', !!listo); if (!!listo !== cargado) { cargado = !!listo; var cc = $('#ciudad'); if (cc) cc.classList.toggle('cristal-listo', cargado); if (cargado) avisaCarga(); } brillo.classList.toggle('iris', tipo() === 'blanco');
    var g = v ? (cor ? 3 : Math.min(MAX, h.grietas || 0)) : 0; if (svg.dataset.g !== String(g)) svg.dataset.g = g; zona.hidden = !v; var c = $('.tcristal'); if (c) { c.dataset.g = cor || tipo() === 'blanco' ? 0 : g; c.classList.toggle('iris', irisOn); c.classList.toggle('blanco', tipo() === 'blanco'); } svg.classList.toggle('blanco', tipo() === 'blanco');
  }
  // cuando se carga se nota: late, suena y una estrella asoma sobre él
  var cargado = false;
  function avisaCarga() { var P = Torre.puntos(), v = Almacen.estado.vistas; if (cfg().animaciones !== false) { fx.onda(P.cx, P.cy + 24, 150, 1.4, '#ffe680', 4); fx.estallido(P.cx, P.cy + 10, '#fff2b0', 26); } Sonidos.efecto('campana', cfg()); if (!v.cristalCargado && tipo() === 'azul') { v.cristalCargado = true; Almacen.guardar(); fx.melo('El cristal late más fuerte. Algo quiere salir de él.'); } }
  function pintar() { paso(0); }
  window.Cristal = {
    tipo: tipo, clic: clic, pintar: pintar, espera: function (v) { if (v !== undefined) espera = v; return espera; }, escala: escala,
    // cuánto cambia algo por el cristal que hay ahora: 'cielo' (puntos), 'planta' (crecimiento), 'energia' (gasto)
    factor: function (que) { var k = tipo(); if (iris > 0 && que === 'energia') return 0; return k && !H().corrupcion ? F[k][que] : 1; },
    // cuántas veces más rápido va todo mientras dura el arcoíris
    impulso: function () { return iris > 0 ? VECES : 1; }, iris: function (v) { if (v !== undefined) iris = v; return iris; }, ritmo: ritmo, volando: function () { return volando; }, fragmento: fragmento,
    romper: function () { var h = H(); if (h.cristal === 'blanco') h.blanco = 'gastado'; else if (!h.blanco) h.blanco = 'mina'; h.cristal = null; h.grietas = 0; Almacen.guardar(); pintar(); if (window.Mina) Mina.pintar(); },
    // una bomba cerca de la mina desentierra el cristal transparente
    explosionCerca: function (x, y) { var h = H(), z = Zonas.get('mina'); if (h.blanco || Math.hypot(z.x - x, (z.y - y) * 1.3) > 210) return false; h.blanco = 'mina'; Almacen.guardar(); setTimeout(function () { fx.aviso({ icono: '<img class="mina-bomba" alt="" src="assets/ciudad/cristal-grande-blanco.webp">', titulo: 'La explosión abrió la mina', texto: 'En el fondo apareció un cristal enorme y transparente. Lleva la vagoneta si quieres sacarlo.' }); Mina.pintar(); }, 7600); return true; },
    // el transparente llega a la torre
    poner: function () { var h = H(), P = Torre.puntos(); h.blanco = 'torre'; h.cristal = 'blanco'; h.grietas = 0; h.torreRota = false; h.corrupcion = null; Mina.M().torre = 3; espera = carga() * 0.6; Almacen.guardar(); fx.destello('#ffffff', 1000); fx.temblor(600); fx.onda(P.cx, 430, 700, 1.8, '#ffffff', 5); Sonidos.efecto('pulso', cfg()); Torre.actualizar(); if (window.Ciudad) Ciudad.actualizar(); Carros.actualizar(); pintar();
      setTimeout(function () { fx.aviso({ icono: '<img class="mina-bomba" alt="" src="assets/ciudad/cristal-grande-blanco.webp">', titulo: 'El cristal transparente', texto: 'Ahora cada ayudante lleva más comida, pero el cielo se recupera más despacio. Es el último que queda… y parece guardar un secreto.' }); }, 1300); },
    iniciar: function () {
      fx = Retos.fx; var c = $('#torreCapa'), P = Torre.puntos(), l = (P.cx / 1344 * 100) + '%', y = ((P.cy + 24) / 756 * 100) + '%'; [1, 2].forEach(function () { var i = new Image(); i.src = 'assets/ciudad/cristal-grande-blanco.webp'; });
      svg = document.createElement('div'); svg.id = 'grietas'; svg.setAttribute('aria-hidden', 'true'); svg.style.left = l; svg.style.top = y; svg.innerHTML = '<svg viewBox="0 0 60 100"><path class="g1" d="M30 8 L24 26 L35 38 L22 54"/><path class="g2" d="M44 34 L33 46 L42 60 L30 78"/><path class="g3" d="M14 40 L26 50 L16 64 L28 72 L22 92"/></svg>'; c.appendChild(svg);
      brillo = document.createElement('div'); brillo.id = 'brilloCristal'; brillo.setAttribute('aria-hidden', 'true'); brillo.innerHTML = '<i></i><i></i><b>★</b>'; brillo.style.left = l; brillo.style.top = y; c.appendChild(brillo); espera = carga() * 0.7;
      capaIris = document.createElement('div'); capaIris.id = 'irisCapa'; capaIris.hidden = true; capaIris.setAttribute('aria-hidden', 'true'); $('#ciudad').appendChild(capaIris); aviso = document.createElement('div'); aviso.id = 'irisAviso'; aviso.hidden = true; aviso.setAttribute('role', 'status'); document.body.appendChild(aviso);
      aro = document.createElement('div'); aro.id = 'latido'; aro.hidden = true; aro.setAttribute('aria-hidden', 'true'); aro.style.left = l; aro.style.top = y; c.appendChild(aro);
      zona = document.createElement('button'); zona.type = 'button'; zona.id = 'toqueCristal'; zona.setAttribute('aria-label', 'El cristal de la torre'); zona.style.left = l; zona.style.top = y; zona.addEventListener('click', function (e) { if (H().corrupcion && e.detail) return; clic(e); }); zona.addEventListener('pointerdown', function (e) { if (H().corrupcion) { e.preventDefault(); clic(e); } }); c.appendChild(zona);
      var u = performance.now(); setInterval(function () { var n = performance.now(), dt = Math.min(0.2, (n - u) / 1000); u = n; var pa = $('#pantalla-algoritmos'); if (pa && !pa.hidden && !(window.Mundo && Mundo.muerto())) paso(dt); else if (window.Mundo && Mundo.muerto()) aro.hidden = capaIris.hidden = aviso.hidden = true; }, 40);
    }
  };
})();
