/* La torre: el cristal, la corrupción, las alertas (monedas) y la caída.
   - El primer cristal de la mina la enciende (js/mina.js) y hace aparecer los edificios. Puede perderlo y volver a tenerlo.
   - Si el Éter (fe ciega: mucha tradición y poco estudio) queda alto, el cristal se CORROMPE: rojo, torbellino, rayos y meteoros.
     Se detiene recogiendo alertas o estudiando; si se acaba el tiempo, el cristal cae y se rompe.
   - Al caer, los edificios con cristal propio o con estrellas siguen encendidos: la torre no era la que los sostenía.
   - En los finales buenos se rompe el de la torre y no se apaga ninguna luz (torre de la Esperanza). Los de los edificios quedan de recuerdo.
   Medidas en píxeles de la imagen de fondo (1344 x 756). */
(function () {
  'use strict';
  var AN = 1344, AL = 756;
  /* Cuántas veces puede salvarse el mismo cristal: la 1.ª se calma con atención, la 2.ª es muy difícil y la 3.ª ya no tiene remedio.
     s = segundos hasta caer · meta = aciertos que lo calman · ciclo = segundos de cada latido · ajuste = cuánto se perdona · resta = fallar quita un acierto */
  var VEZ = [null, { s: 45, meta: 5, ciclo: 1.8, ajuste: [0.9, 1.32] }, { s: 32, meta: 11, ciclo: 1.15, ajuste: [0.93, 1.19], resta: true }, { s: 20, meta: 999, ciclo: 0.7, ajuste: [0, 0], perdido: true }];
  function vez() { return VEZ[Math.max(1, Math.min(3, H().corrVeces | 0))]; }
  var ciudad = null, capa = null, nuc = null, fx = null, activo = false, ultimo = 0;
  var cristT = 0, cristal = null, banner = null, humoT = 0, rayoT = 0, monedaT = 0, guardaT = 0;
  var metTotal = 0, metT = 3, metIniciado = false, objPrev = 0, aridoAct = 0, cristalCaido = false, marchito = 0, enFinal = false, tCorr = 0, cogidas = 0, monedas = [];
  var CRISTAL_X = 672, CRISTAL_Y = 128;
  var BASE = { x: 672, y: 436, rx: 112, ry: 40 }, ALTO = 300;       // base de la torre y altura hasta el cristal
  var EDIF_TOP = { piano: [270, 120], receta: [525, 520], robot: [1065, 112], arbol: [817, 520], robots: [1075, 335], libro: [270, 375] };
  var SITIOS_CIELO = [[420, 70], [900, 62], [1180, 96], [660, 40]], SITIOS_CAMPO = [[1232, 236], [1276, 312], [1214, 374]];
  var ARBOLES = Zonas.get('arboles');   // lugares marcados en el editor
  var ADORNOS = ['🌳', '🌷', '🌲', '🌼', '🌳', '🌸', '🌳', '🌻', '🌲', '🌷'];
  var vort = [], porFeCorr = false, feAltaT = 0, vivaT = 0, esperanzaOn = false, calma = false, frenesi = 0, bannerS = -1, vuelos = [], clav = [], clavT = 0, frenT = 0, tregua = 0;
  // segundos antes de que el cristal caiga (el Reloj de los fundadores da un 30 % más, si todavía hay remedio)
  function total() { return Math.round(vez().s * (window.Luces && Luces.hay('reloj') && !vez().perdido ? 1.3 : 1)); }
  function viva() { var h = H(); return h.observatorio >= 4 || !!h.finales.bueno; }   // torre de la Esperanza: sin cristal (ni azul ni corrupto)

  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  function cfg() { return Almacen.estado.config; }
  function pct(v, t) { return (v / t * 100) + '%'; }
  // ¿hay cristal en lo alto?
  function hayCristal() { return !window.Mina || Mina.libre() || Mina.encendida(); }
  function lista() { var h = H(); return hayCristal() && (h.energizados.length >= 6 || Almacen.hechas() >= 3) && !viva() && !enFinal && h.corrupcion !== 'critica' && h.corrupcion !== 'curso'; }
  function enBase() { var a = Math.random() * 6.2832; return [BASE.x + BASE.rx * Math.cos(a), BASE.y + BASE.ry * Math.sin(a)]; }

  /* ---------- corrupción ---------- */
  function iniciarVortice() {
    vort = [];
    for (var i = 0; i < 70; i++) vort.push({ th: Math.random() * 6.28, z: Math.random(), w: (0.8 + Math.random() * 2.2) * (Math.random() < 0.5 ? 1 : -1), r: 1.12 + Math.random() * 0.7, vz: 0.12 + Math.random() * 0.22, ph: Math.random() * 6, c: Math.random() < 0.7 ? '#ff2a3a' : '#ff9a4a' });
  }
  function corromper(porFe) {
    var h = H(); if (viva() || h.torreRota || h.corrupcion || (window.Mundo && Mundo.muerto())) return; if (h.cristal === 'blanco') return;   // el transparente no se corrompe: se desestabiliza (js/cristal.js)
    porFeCorr = !!porFe; feAltaT = 0; h.tCorr = 0; h.corrupcion = 'curso'; h.corrVeces = Math.min(3, (h.corrVeces | 0) + 1); Almacen.guardar(); tCorr = 0; cogidas = 0; iniciarMeteoros(); iniciarVortice();
    fx.destello('#ff2a3a', 700); fx.temblor(900); Sonidos.efecto('explosion', cfg());
    for (var i = 0; i < 7; i++) setTimeout(function () { fx.rayo(CRISTAL_X, CRISTAL_Y, CRISTAL_X + (Math.random() - 0.5) * 460, CRISTAL_Y + 60 + Math.random() * 300, '#ff3a3a'); }, i * 110);
    estado();
    setTimeout(function () { fx.melo(['', 'El cristal se corrompió. Toca su latido cuando el aro lo abrace.', 'Otra vez. Ahora late más rápido y cada error resta.', 'Ya no hay forma de calmarlo. Prepárate: va a caer.'][h.corrVeces]); }, 900);
  }
  function iniciarMeteoros() { metTotal = Math.max(0, Math.min(7 + Math.floor(Math.random() * 5), 11 - (window.Meteoros ? Meteoros.cuantos() : 0))); metT = 3; metIniciado = true; }
  function detener() {
    var h = H(); h.corrupcion = null; h.tCorr = 0; if (window.Meteoros) Meteoros.sanar(20000);
    h.premios += 2; Almacen.guardar();
    cogidas = 0; tCorr = 0; monedas.forEach(function (m) { m.el.remove(); }); monedas = [];
    fx.destello('#bfffd0', 900); Sonidos.efecto('carga', cfg()); fx.estallido(CRISTAL_X, CRISTAL_Y, '#7ff5ff', 60);
    fx.aviso({ icono: '🌱', titulo: '¡Calmaste el cristal!', texto: H().corrVeces >= 2 ? 'Fue la última vez que se pudo. Si vuelve a corromperse, caerá.' : 'Volvió a su color, pero quedó herido. La próxima vez será mucho más difícil.' });
    tregua = 150;   // respiro: aunque el éter siga alto, la torre no se vuelve a cargar enseguida
    marchito = 0.3; estado(); plantarPremios();
  }
  function critica() {
    var h = H(); h.corrupcion = 'critica'; Almacen.guardar();
    monedas.forEach(function (m) { m.el.remove(); }); monedas = [];
    Sonidos.efecto('explosion', cfg()); fx.temblor(700);
    if (!vez().perdido) fx.melo('¡El cristal está a punto de romperse!');
    estado();
  }

  /* ---------- la caída del cristal ---------- */
  function caer() {
    var h = H(); if (h.corrupcion !== 'critica' || enFinal || viva() || (window.Mundo && Mundo.muerto())) return;
    h.torreRota = true; h.corrVeces = 0; h.tCorr = 0; if (window.Mina && !Mina.libre()) Mina.apagarTorre(); Almacen.guardar(); enFinal = true; setTimeout(function () { Esperanza.baja(45); }, 1200);   // queda guardado desde ya: recargar no devuelve el cristal
    banner.hidden = true;
    cristal.classList.add('cae'); Sonidos.efecto('barrera', cfg()); if (window.Meteoros) Meteoros.objetos(0);
    setTimeout(function () {
      cristal.style.display = 'none'; cristalCaido = true;
      fx.estallido(CRISTAL_X, 420, '#ff6a6a', 90); fx.destello('#ffffff', 1100); fx.temblor(1400); esquirlas(); frenesi = 1; estallaCorrupto(); if (window.Explosion) setTimeout(Explosion.vidrio, 250);
      fx.onda(CRISTAL_X, 440, 1100, 1.8, '#ff9a9a', 7); fx.onda(CRISTAL_X, 440, 700, 1.3, '#ffffff', 5);
      for (var i = 0; i < 6; i++) setTimeout(function () { fx.rayoGrueso(CRISTAL_X, 420, 120 + Math.random() * 1100, 380 + Math.random() * 320, '#ff5050'); }, i * 120);
      Sonidos.efecto('pulso', cfg());
      var hh = H(); hh.corrupcion = null; Almacen.guardar();
      setTimeout(function () {
        seQuedoSinCristal();
      }, 700 + 5600);   // primero se ve volar y clavarse las esquirlas; después sigue la historia
    }, 900);
  }
  /* ESQUIRLAS: al romperse, el cristal lanza esquirlas por el aire (con un rastro de humo negro y rojo). Caen del cielo en la calle y
     en el terreno y se QUEDAN CLAVADAS un rato: lo que las toca pierde vida (los carros considerablemente), las plantas se pudren y los
     edificios cercanos pueden perder un nivel. Con el tiempo se apagan y su daño se va con ellas. */
  var estPerd = 0;
  function esquirlas() {
    estPerd = 0;
    var K = window.Rend ? Rend.k : 1, n = Math.max(9, Math.round((14 + (window.Salud ? Salud.fe() : 50) / 12) * K)), cap = $('#torreCapa'); if (!cap) return;
    for (var i = 0; i < n; i++) {
      var p = (i % 5 < 3 && window.Carros && Carros.puntoAlAzar) ? Carros.puntoAlAzar() : [90 + Math.random() * 1160, 270 + Math.random() * 420];
      var e = document.createElement('i'); e.className = 'esq-vuelo'; cap.appendChild(e);
      vuelos.push({ el: e, x0: BASE.x + (Math.random() - 0.5) * 30, y0: BASE.y - 40, x1: p[0] + (Math.random() - 0.5) * 8, y1: p[1], t: -Math.random() * 0.5, T: 1.2 + Math.random() * 1.0, alto: 130 + Math.random() * 150, tr: 0, giro: (Math.random() - 0.5) * 900 });
    }
  }
  function aterriza(v) {
    v.el.remove();
    var cap = $('#torreCapa'), e = document.createElement('i'); e.className = 'esq-clav'; e.style.backgroundImage = 'url(assets/ciudad/esquirla-' + (1 + Math.floor(Math.random() * 3)) + '.webp)'; e.style.left = pct(v.x1, AN); e.style.top = pct(v.y1, AL); e.style.setProperty('--g', ((Math.random() - 0.5) * 36).toFixed(0) + 'deg'); cap.appendChild(e);
    clav.push({ el: e, x: v.x1, y: v.y1, t: 0, vida: 42 + Math.random() * 26 });
    fx.estallido(v.x1, v.y1, '#ff5a4a', window.Rend ? Rend.n(12) : 12); fx.humo(v.x1, v.y1 - 4, 0, -12, 10, 1.8); Sonidos.efecto('chispa', cfg());
    danar(v.x1, v.y1, 36, 90, true);
  }
  // daño en un punto: carros (vida), plantas, robots obreros y edificios cercanos
  function danar(x, y, r, cant, impacto) {
    if (window.Carros && Carros.golpear) Carros.golpear(x, y, r, cant);
    if (window.Obreros && Obreros.golpear) Obreros.golpear(x, y, r);
    if (impacto) {
      if (window.Cosecha && Cosecha.dañarEn) Cosecha.dañarEn(x, y, r + 10);
      if (window.Carros && estPerd < 3) { var E2 = Carros.EDIF(), A2 = Almacen.estado.actividades; Object.keys(E2).forEach(function (id) { if (estPerd < 3 && A2[id].estrellas > 0 && Math.hypot(E2[id].cx - x, (E2[id].cy - y) * 1.3) < E2[id].w * 0.6 && Math.random() < 0.6) { estPerd++; Energia.perder(id, 1); var fl = document.createElement('span'); fl.className = 'mas-uno'; fl.textContent = '−1 nivel'; fl.style.left = pct(E2[id].cx, AN); fl.style.top = pct(E2[id].cy - E2[id].w * 0.35, AL); capa.appendChild(fl); setTimeout(function () { fl.remove(); }, 1500); if (window.Ciudad) Ciudad.actualizar(); } }); }   // una esquirla sobre un edificio puede costarle un nivel (3 como mucho)
    }
  }
  function actualizaEsquirlas(dt) {
    for (var i = vuelos.length - 1; i >= 0; i--) {
      var v = vuelos[i]; v.t += dt; if (v.t < 0) { v.el.style.opacity = 0; continue; }
      var f = Math.min(1, v.t / v.T), x = v.x0 + (v.x1 - v.x0) * f, y = v.y0 + (v.y1 - v.y0) * f - 4 * v.alto * f * (1 - f);
      v.el.style.opacity = 1; v.el.style.left = pct(x, AN); v.el.style.top = pct(y, AL); v.el.style.rotate = (v.giro * f) + 'deg';
      v.tr -= dt; if (v.tr <= 0 && Almacen.estado.config.animaciones !== false) { v.tr = 0.05; fx.particula(x, y, (Math.random() - 0.5) * 16, -8 - Math.random() * 14, Math.random() < 0.6 ? '#ff2a2a' : '#ff8a3a', 0.55, 1.6); if (Math.random() < 0.6) fx.humo(x, y, (Math.random() - 0.5) * 10, -6, 7 + Math.random() * 6, 1.7); }
      if (f >= 1) { vuelos.splice(i, 1); aterriza(v); }
    }
    clavT -= dt;
    for (var j = clav.length - 1; j >= 0; j--) {
      var c = clav[j]; c.t += dt; var resta = c.vida - c.t;
      if (resta <= 0) { c.el.remove(); clav.splice(j, 1); continue; }
      var frac = Math.min(1, resta / 14); c.el.style.opacity = frac.toFixed(2);
      if (clavT <= 0) danar(c.x, c.y, 32, 7 * frac, false);   // mientras algo pase por encima, pierde vida (cada vez menos)
    }
    if (clavT <= 0) clavT = 0.5;
  }
  /* El cristal corrupto cae a la base de la torre y estalla: núcleo que revienta, anillos de roca rotos y lluvia de esquirlas rojas. */
  function efectoImg(src, x, y, ancho, dur, mezcla, escala0, escala1) {
    var cap = $('#torreCapa'); if (!cap) return null;
    var e = document.createElement('img'); e.className = 'fx-cr' + (mezcla ? ' screen' : ''); e.alt = ''; e.src = 'assets/ciudad/' + src; e.style.left = pct(x, AN); e.style.top = pct(y, AL); e.style.width = pct(ancho, AN); cap.appendChild(e);
    if (e.animate) { var a = e.animate([{ transform: 'scale(' + escala0 + ')', opacity: 0 }, { transform: 'scale(' + (escala0 + (escala1 - escala0) * 0.3) + ')', opacity: 1, offset: 0.2 }, { transform: 'scale(' + escala1 + ')', opacity: 0 }], { duration: dur, easing: 'ease-out', fill: 'forwards' }); a.onfinish = function () { e.remove(); }; } else setTimeout(function () { e.remove(); }, dur);
    return e;
  }
  function estallaCorrupto() {
    var y = BASE.y - 10;
    efectoImg('cristal-corrupto-estalla.webp', CRISTAL_X, y - 30, 360, 2200, false, 0.5, 1.25);
    efectoImg('cristal-corrupto-anillos.webp', CRISTAL_X, y - 20, 620, 2600, true, 0.4, 1.35);
    setTimeout(function () { efectoImg('cristal-corrupto-esquirlas.webp', CRISTAL_X, y - 20, 900, 2800, true, 0.3, 1.5); }, 180);
  }
  /* FINAL BUENO: el cristal azul se agrieta en lo alto de la torre y se rompe; diminutos fragmentos se esparcen por todo el cielo
     como una lluvia de plata con destellos cósmicos, y queda la torre de la Esperanza (sin cristal). */
  function esperanza(alFin) {
    if (esperanzaOn) return; esperanzaOn = true;
    var cap = $('#torreCapa'); cristal.style.display = ''; cristal.style.opacity = '';
    cristal.classList.add('agrieta1'); Sonidos.efecto('chispa', cfg()); fx.temblor(500);
    setTimeout(function () { cristal.classList.add('agrieta2'); Sonidos.efecto('barrera', cfg()); fx.temblor(900); fx.destello('#bfe8ff', 500); }, 1700);
    setTimeout(function () {
      cristal.style.opacity = '0';
      fx.destello('#ffffff', 1100); fx.temblor(1400); Sonidos.efecto('pulso', cfg()); Sonidos.efecto('melodia', cfg());
      fx.onda(CRISTAL_X, CRISTAL_Y + 20, 520, 1.4, '#e8f4ff', 2); if (window.Carros) Carros.aquietarCristales();   // solo se rompe el de la torre: los de los edificios quedan de recuerdo
      efectoImg('cristal-azul-rompe.webp', CRISTAL_X, CRISTAL_Y + 30, 600, 3600, true, 0.5, 1.25);
      // fragmentos diminutos que se esparcen por todo el cielo y titilan como estrellas
      var n = window.Rend ? Rend.n(46) : 46, W = cap.clientWidth || AN, Hh = cap.clientHeight || AL;
      for (var i = 0; i < n; i++) (function (i) {
        var x = 30 + Math.random() * (AN - 60), y = 20 + Math.random() * 300, f = document.createElement('i'); f.className = 'plata-frag';
        f.style.left = pct(x, AN); f.style.top = pct(y, AL); f.style.setProperty('--s', (0.6 + Math.random() * 0.9).toFixed(2)); cap.appendChild(f);
        if (!f.animate) { setTimeout(function () { f.remove(); }, 9000); return; }
        var sx = (CRISTAL_X - x) / AN * W, sy = (CRISTAL_Y - y) / AL * Hh;
        f.animate([{ transform: 'translate(' + sx + 'px,' + sy + 'px) scale(.3)', opacity: 1 }, { transform: 'translate(0,0) scale(1)', opacity: 1 }], { duration: 1300 + Math.random() * 1500, delay: Math.random() * 300, easing: 'cubic-bezier(.1,.75,.2,1)', fill: 'both' }).onfinish = function () {
          f.animate([{ opacity: 1, transform: 'translate(0,0) scale(1)' }, { opacity: 0.25, offset: 0.25 }, { opacity: 1, offset: 0.45 }, { opacity: 0.3, offset: 0.65 }, { opacity: 0.9, offset: 0.8 }, { opacity: 0, transform: 'translate(' + ((Math.random() - 0.5) * 20) + 'px,' + (40 + Math.random() * 90) + 'px) scale(.7)' }], { duration: 4200 + Math.random() * 3500, easing: 'ease-in-out', fill: 'forwards' }).onfinish = function () { f.remove(); };
        };
      })(i);
      if (ciudad) { var ll = document.createElement('div'); ll.className = 'lluvia-plata'; ciudad.appendChild(ll); setTimeout(function () { ll.remove(); }, 13500); }
    }, 3300);
    setTimeout(function () {
      cristal.classList.remove('agrieta1', 'agrieta2'); cristal.style.opacity = ''; esperanzaOn = false; estado();
      ciudad.classList.add('luz-viva'); fx.estallido(BASE.x, BASE.y - 140, '#fff6c0', window.Rend ? Rend.n(70) : 70);
      if (alFin) alFin();
    }, 12000);
  }
  // la torre pierde el cristal: los edificios con cristal propio o con estrellas siguen encendidos; los demás se apagan hasta que se juegue en ellos
  function seQuedoSinCristal() {
    var h = H(); if (viva()) { h.torreRota = false; h.corrupcion = null; Almacen.guardar(); enFinal = false; estado(); return; } Almacen.finalVisto('fe'); if (window.Apoc) Apoc.finales(); h.torreRota = true; h.corrupcion = null; Almacen.guardar(); var enc = window.Energia ? Energia.sinTorre() : 0;
    var ultimo = H().cristal === 'blanco'; if (window.Mina && !Mina.libre()) Mina.apagarTorre(); if (window.Cristal) Cristal.romper(); enFinal = false; marchito = 0.6; if (window.Meteoros) Meteoros.sanar(45000);
    function sigue() { fx.aviso({ icono: '💔', titulo: 'Se apagó la luz del cristal', texto: window.Luces ? Luces.textoCaida() : 'El cristal se rompió y sus esquirlas dañaron la ciudad.' }); if (window.Retos2) Retos2.sinCristal(ultimo); }
    if (window.Ciudad) Ciudad.actualizar(); if (window.Carros) Carros.actualizar(); estado();
    if (window.Luces) Luces.revelar(sigue); else sigue();
  }
  /* ---------- alertas (monedas) ---------- */
  function puntoMoneda() {
    var h = H(), r = Math.random();
    if (h.corrupcion) {
      var g = Math.floor(Math.random() * 3);
      return g === 0 ? SITIOS_CIELO[Math.floor(Math.random() * SITIOS_CIELO.length)] : (g === 1 ? SITIOS_CAMPO[Math.floor(Math.random() * 3)] : EDIF_TOP[Object.keys(EDIF_TOP)[Math.floor(Math.random() * 6)]]);
    }
    var ids = Object.keys(EDIF_TOP);
    return r < 0.12 ? [CRISTAL_X, CRISTAL_Y - 20] : EDIF_TOP[ids[Math.floor(Math.random() * ids.length)]];
  }
  function soltarMoneda(vida) {
    if (monedas.length >= 3) return;
    var p = puntoMoneda(), b = document.createElement('button');
    b.type = 'button'; b.className = 'moneda'; b.setAttribute('aria-label', 'Alerta: recógela antes de que desaparezca');
    b.style.left = pct(p[0] + (Math.random() - 0.5) * 24, AN); b.style.top = pct(p[1] - 6, AL); b.style.setProperty('--vida', vida + 's');
    b.innerHTML = '<span class="mo">!</span><i class="cuenta"></i>';
    var m = { el: b, resta: vida };
    b.addEventListener('click', function (e) { e.stopPropagation(); recoger(m, p); });
    capa.appendChild(b); monedas.push(m); Sonidos.efecto('moneda', cfg());
  }
  function recoger(m, p) {
    var i = monedas.indexOf(m); if (i < 0) return; monedas.splice(i, 1); m.el.remove();
    var h = H(); h.monedas++; fx.estallido(p[0], p[1], '#ffd23f', 22); Sonidos.efecto('moneda', cfg());
    var f = document.createElement('span'); f.className = 'mas-uno'; f.textContent = '+1'; f.style.left = pct(p[0], AN); f.style.top = pct(p[1] - 10, AL); capa.appendChild(f); setTimeout(function () { f.remove(); }, 1200);
    if (h.monedas % 3 === 0) { h.premios++; plantarPremios(true); }
    Almacen.guardar();
    if (h.corrupcion && !calma && !enFinal) { cogidas += h.corrVeces >= 2 ? 0.5 : 1; if (cogidas >= vez().meta) detener(); }
  }
  // premios: cada 3 alertas crece una planta o árbol en el mapa
  var plantados = [];
  function plantarPremios(animado) {
    var n = Math.min(ARBOLES.length, H().premios);
    for (var i = plantados.length; i < n; i++) {
      var e = document.createElement('div'); e.className = 'premio-planta' + (animado && i === n - 1 ? ' nace' : ''); e.textContent = ADORNOS[i % ADORNOS.length]; e.style.left = pct(ARBOLES[i][0], AN); e.style.top = pct(ARBOLES[i][1], AL);
      capa.appendChild(e); plantados.push(e);
      if (animado && i === n - 1) { fx.estallido(ARBOLES[i][0], ARBOLES[i][1], '#9dff8a', 26); Sonidos.efecto('planta', cfg()); fx.melo('¡Premio! Creció una planta nueva en el mapa.'); }
    }
  }

  /* ---------- estado visual ---------- */
  function estado() {
    var h = H(), listaT = window.Mina && !Mina.libre() ? Mina.encendida() : (h.energizados.length >= 6 || Almacen.hechas() >= 3 || Almacen.estado.secreto);
    var esp = viva(), visible = (((listaT && !h.torreRota) || h.corrupcion || enFinal) && !esp) || esperanzaOn;
    if (!enFinal && !h.corrupcion) cristalCaido = false;
    cristal.style.display = !cristalCaido && ((visible && !cristal.classList.contains('cae')) || enFinal) ? '' : 'none';
    if (!enFinal) cristal.classList.remove('cae');
    cristal.classList.toggle('roja', !!h.corrupcion);
    nuc.classList.toggle('tc', cristal.style.display !== 'none');
    banner.hidden = !h.corrupcion || enFinal;
    ciudad.classList.toggle('corrupta', !!h.corrupcion);
    ciudad.classList.toggle('torre-lista', !!(visible && !h.corrupcion));
    ciudad.classList.toggle('luz-viva', esp && !esperanzaOn);
    plantarPremios(false);
    if (window.Meteoros) Meteoros.restaurar();
    if (h.corrupcion && !metIniciado) iniciarMeteoros();
    if (h.corrupcion && !vort.length) iniciarVortice();
  }

  /* ---------- bucle ---------- */
  function bucle(t) {
    if (!activo) return;
    var pant = $('#pantalla-algoritmos');
    if (!pant || pant.hidden || (window.Mundo && Mundo.muerto())) { activo = false; return; }
    var dt = Math.min(0.05, Math.max(0.001, (t - ultimo) / 1000)); ultimo = t;
    var h = H(), anim = cfg().animaciones;
    marchito = Math.max(h.corrupcion ? 1 : 0, marchito - dt * 0.03);
    if (h.corrupcion) marchito = Math.max(marchito, h.corrupcion === 'critica' ? 1 : 0.85);
    ciudad.style.setProperty('--marchito', marchito.toFixed(3));
    // corrupción: sube desde la base, giran partículas en torbellino y caen rayos
    var urg = h.corrupcion ? Math.min(1, tCorr / total()) : 0;
    if (h.corrupcion && anim && !enFinal && !calma) {
      humoT -= dt; if (humoT <= 0) { humoT = 0.09 - 0.065 * urg; var pb2 = enBase(); fx.humo(pb2[0], pb2[1], (Math.random() - 0.5) * 20, -26 - Math.random() * 26, 14 + Math.random() * 16, 2.6); fx.particula(pb2[0], pb2[1], (Math.random() - 0.5) * 16, -70 - Math.random() * 90, '#ff2a3a', 2.2 + Math.random(), 1 + Math.random() * 2.4); }
      var nv = Math.max(8, Math.round(vort.length * (0.25 + 0.75 * urg)));
      vort.forEach(function (v, vi) {
        if (vi >= nv) return;
        var turb = 1 + 0.9 * Math.sin(t / 260 + v.ph) + 0.5 * Math.sin(t / 97 + v.ph * 2);
        v.th += v.w * turb * dt; v.z += v.vz * dt * (h.corrupcion === 'critica' ? 1.5 : 1); if (v.z > 1) { v.z = 0; v.r = 1.12 + Math.random() * 0.7; }
        var rad = v.r * (1 + 0.18 * Math.sin(t / 180 + v.ph)), x = BASE.x + BASE.rx * rad * Math.cos(v.th), y = BASE.y + BASE.ry * rad * Math.sin(v.th) - v.z * ALTO;
        fx.particula(x, y, 0, 0, v.c, 0.11, 1.6 + 1.6 * (1 - v.z));
      });
      rayoT -= dt; if (rayoT <= 0) { rayoT = (0.95 - 0.7 * urg) + Math.random() * (0.9 - 0.6 * urg); var p3 = Math.random() < 0.5; if (p3) fx.rayo(CRISTAL_X + (Math.random() - 0.5) * 30, CRISTAL_Y + 10, CRISTAL_X + (Math.random() - 0.5) * 520, CRISTAL_Y + 80 + Math.random() * 320, '#ff3a3a'); else { var o = enBase(); fx.rayo(o[0], o[1] - 20 - Math.random() * 120, o[0] + (Math.random() - 0.5) * 160, o[1] + 10 + Math.random() * 40, '#ff4a2a'); } }
    }
    // cada cristal de energía lanza un rayo hacia la torre central mientras dura la corrupción
    if ((h.corrupcion === 'curso' || h.corrupcion === 'critica') && !enFinal && anim && !calma) {
      cristT -= dt;
      if (cristT <= 0) {
        cristT = (1.0 - 0.75 * urg) + Math.random() * (0.9 - 0.5 * urg);
        var ids2 = h.energizados.length ? h.energizados : Object.keys(EDIF_TOP), n2 = 1 + Math.floor(Math.random() * 3);
        for (var q = 0; q < n2; q++) { var id2 = ids2[Math.floor(Math.random() * ids2.length)], pe = EDIF_TOP[id2]; if (pe) setTimeout((function (pp) { return function () { fx.rayo(pp[0], pp[1], CRISTAL_X + (Math.random() - 0.5) * 24, CRISTAL_Y + 70, Math.random() < 0.7 ? '#ff3a3a' : '#ff9a5a'); }; })(pe), q * 110); }
      }
    }
    // cielo y campo corruptos: reaparecen los objetos, el campo se seca y, con el cielo lleno, caen meteoros
    var aridoObj = 0;
    if ((h.corrupcion === 'curso' || h.corrupcion === 'critica') && !enFinal) {
      aridoObj = h.corrupcion === 'critica' ? 1 : Math.min(1, tCorr / 24);
      var nObj = h.corrupcion === 'critica' ? 3 : Math.min(3, Math.floor(tCorr / 6));
      if (window.Meteoros) {
        if (nObj !== objPrev) { Meteoros.objetos(nObj); objPrev = nObj; }
        Meteoros.lluvia(true);   // los meteoros siguen cayendo cada cierto tiempo mientras dure la corrupción (no frenan lo demás)
      }
    } else { if (window.Meteoros) Meteoros.lluvia(false); if (objPrev !== 0 && window.Meteoros) { Meteoros.objetos(0); objPrev = 0; } }
    aridoAct += (aridoObj - aridoAct) * Math.min(1, dt * 0.5); if (window.Meteoros) Meteoros.arido(aridoAct);
    if (h.corrupcion && (viva() || (h.apoc && h.apoc.fase === 'fin'))) { h.corrupcion = null; Almacen.guardar(); estado(); }
    if (h.corrupcion && !enFinal) {
      if (tCorr === 0 && h.tCorr > 0) tCorr = h.tCorr; if (!document.querySelector('.ret-aviso')) tCorr += dt; if (Math.abs(tCorr - (h.tCorr || 0)) > 2) { h.tCorr = tCorr; Almacen.guardar(); } var tot = total(), resto = Math.max(0, Math.ceil(tot - tCorr));
      if (resto * 10 + cogidas !== bannerS) { bannerS = resto * 10 + cogidas; banner.textContent = h.corrupcion === 'critica' ? '⚠️ ¡El cristal cae en ' + resto + ' s!' : vez().perdido ? 'Ya no se puede calmar · cae en ' + resto + ' s' : 'Sigue el latido del cristal: ' + Math.max(0, Math.min(vez().meta, Math.floor(cogidas))) + '/' + vez().meta + ' · cae en ' + resto + ' s'; }
      calma = tCorr >= tot - 4;   // justo antes de caer todo se calma de golpe
      if (tCorr >= tot) { if (h.corrupcion === 'curso') critica(); calma = false; caer(); }
    } else calma = false;
    if (h.corrupcion && !enFinal && !calma) { monedaT -= dt; if (monedaT <= 0) { monedaT = h.corrupcion === 'critica' ? 2.6 : 3.2; soltarMoneda(5.5); } }
    if (h.corrupcion && !enFinal && cogidas >= vez().meta) detener();
    if (h.corrupcion === 'curso' && !enFinal) {
      if (tCorr >= total() * 0.65) critica();
      // la fe ciega manda: si baja del 40 (más estudio) la torre se calma; si se dispara a 85 el cristal queda al borde de caer
      if (window.Salud && porFeCorr && H().corrupcion) { var fe = Salud.fe(); if (fe < 40 && H().corrVeces < 2) { detener(); } else if (fe >= 85) { feAltaT += dt; if (feAltaT > 6) critica(); } else feAltaT = 0; }
    }
    // fe ciega alta y sostenida carga la torre solita (con aviso: el medidor parpadea desde 60)
    if (window.Salud && !h.corrupcion && !enFinal && !h.torreRota && h.cristal !== 'blanco' && lista()) {
      if (tregua > 0) tregua -= dt; else if (Salud.fe() >= 60) { feAltaT += dt; if (feAltaT >= 8) { feAltaT = 0; corromper(true); } } else feAltaT = Math.max(0, feAltaT - dt);
    }
    if (!h.corrupcion && h.energizados.length >= 6 && !enFinal && !h.torreRota) { monedaT -= dt; if (monedaT <= 0) { monedaT = 28 + Math.random() * 10; soltarMoneda(6); } }
    for (var i = monedas.length - 1; i >= 0; i--) { monedas[i].resta -= dt; if (monedas[i].resta <= 0) { monedas[i].el.remove(); monedas.splice(i, 1); } }
    // tras romperse el cristal: rayos y partículas descontrolados que se van apagando
    if (frenesi > 0 && anim) {
      frenesi = Math.max(0, frenesi - dt / 6); frenT -= dt;
      if (frenT <= 0) { frenT = 0.06 + (1 - frenesi) * 0.4; var o2 = enBase(); fx.rayo(o2[0], o2[1] - 10, o2[0] + (Math.random() - 0.5) * 520, o2[1] - 40 + (Math.random() - 0.5) * 300, Math.random() < 0.6 ? '#ff3a3a' : '#ff9a5a'); }
      humoT -= dt; if (humoT <= 0) { humoT = 0.025 + (1 - frenesi) * 0.1; var o3 = enBase(); fx.particula(o3[0], o3[1], (Math.random() - 0.5) * 90, -60 - Math.random() * 120, Math.random() < 0.7 ? '#ff2a3a' : '#ffb070', 1.2 + Math.random(), 1.4 + Math.random() * 2); fx.humo(o3[0], o3[1], (Math.random() - 0.5) * 30, -30, 10 + Math.random() * 12, 2); }
    }
    actualizaEsquirlas(dt);
    // torre en luz viva: sin cristal, la luz sube desde cada edificio hasta lo alto de la torre
    if (viva() && !esperanzaOn && anim && !enFinal) {
      vivaT -= dt; if (vivaT <= 0) {
        vivaT = 6 + Math.random() * 13; var ids3 = Object.keys(EDIF_TOP), pv = EDIF_TOP[ids3[Math.floor(Math.random() * ids3.length)]];
        fx.rayo(pv[0], pv[1] + 20, CRISTAL_X + (Math.random() - 0.5) * 18, CRISTAL_Y + 80, Math.random() < 0.5 ? '#fff2a0' : '#9fe8ff');
        var pb3 = enBase(); fx.particula(pb3[0], pb3[1], (Math.random() - 0.5) * 12, -60 - Math.random() * 60, '#fff6c0', 2.4, 1.2 + Math.random() * 1.6);
      }
    }
    requestAnimationFrame(bucle);
  }
  /* ---------- cristal 3D: gira despacio si está sano y de forma errática si está corrupto ---------- */
  var giro = { fase: 0, v: 0.9, vObj: 0.9, tCambio: 0, tx: 0, ty: 0, rot: 0, sano: null, corr: null, ult: 0, listo: false };
  function iniciarGiro() {
    giro.at = {}; giro.halo = {};
    ['bueno', 'corrupto'].forEach(function (k) { giro.at[k] = new Image(); giro.at[k].src = 'assets/ciudad/cristal-' + k + '-piezas.webp'; giro.halo[k] = new Image(); giro.halo[k].src = 'assets/ciudad/cristal-' + k + '-halo.webp'; });
    requestAnimationFrame(bucleGiro);
  }
  // El cristal se dibuja con las piezas de la imagen de referencia: luz de fondo que late, anillo que oscila,
  // fragmentos que orbitan y núcleo que gira (sano: suave; corrupto: errático y tembloroso).
  function destello4(c, x, y, r, a) { c.save(); c.globalAlpha = Math.max(0, a); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * 0.16, y - r * 0.16); c.lineTo(x + r, y); c.lineTo(x + r * 0.16, y + r * 0.16); c.lineTo(x, y + r); c.lineTo(x - r * 0.16, y + r * 0.16); c.lineTo(x - r, y); c.lineTo(x - r * 0.16, y - r * 0.16); c.closePath(); c.fill(); c.restore(); }
  // grietas blancas que crecen sobre el núcleo del cristal (la forma se calcula una sola vez)
  var grietasForma = null;
  function dibujaGrietas(c, nuc, bob, nivel, t) {
    if (!grietasForma) { grietasForma = []; for (var i = 0; i < 12; i++) { var a = (i / 12) * 6.2832 + (Math.random() - 0.5) * 0.4, pts = [], r = 0, x = 0, y = 0; for (var k = 0; k < 5; k++) { r += 0.16 + Math.random() * 0.12; a += (Math.random() - 0.5) * 0.7; pts.push([Math.cos(a) * r, Math.sin(a) * r * 1.35]); } grietasForma.push(pts); } }
    var cx = nuc.x, cy = nuc.y + bob, R = Math.max(nuc.w, nuc.h) * 0.62, n = nivel === 2 ? 12 : 6;
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#ffffff'; c.shadowColor = '#9fe8ff'; c.shadowBlur = nivel === 2 ? 10 : 5; c.lineWidth = nivel === 2 ? 3 : 2;
    for (var g = 0; g < n; g++) { var P = grietasForma[g]; c.beginPath(); c.moveTo(cx, cy); var largo = nivel === 2 ? P.length : 3; for (var q = 0; q < largo; q++) c.lineTo(cx + P[q][0] * R, cy + P[q][1] * R); c.stroke(); }
    if (nivel === 2) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.12 + 0.12 * Math.sin(t * 40); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(cx, cy, R * 0.28, 0, 6.2832); c.fill(); }
    c.restore();
  }
  function pintaPiezas(cv, k, fase, t, roja) {
    var P = window.CRISTAL_PIEZAS && CRISTAL_PIEZAS[k], at = giro.at && giro.at[k], ha = giro.halo && giro.halo[k];
    if (!P || !at || !at.complete || !at.naturalWidth) return;
    var S = P.tam, c = cv.getContext('2d'); if (cv.width !== S) { cv.width = S; cv.height = S; }
    c.clearRect(0, 0, S, S);
    var ang = fase / 24 * 6.2832, tr = roja, jx = tr ? (Math.random() - 0.5) * 3 : 0, jy = tr ? (Math.random() - 0.5) * 3 : 0;
    var nuc = P.meta[0], ani = P.meta[1], fr = P.meta.slice(2);
    function pieza(m, dx, dy, rot, sx, sy) { c.save(); c.translate(m.x + dx, m.y + dy); if (rot) c.rotate(rot); c.scale(sx || 1, sy || 1); c.drawImage(at, m.sx, m.sy, m.w, m.h, -m.w / 2, -m.h / 2, m.w, m.h); c.restore(); }
    var pul = tr ? 0.55 + 0.45 * Math.random() * Math.abs(Math.sin(t * 7)) : 0.72 + 0.28 * Math.sin(t * 2.2);
    if (ha && ha.complete) { c.save(); c.globalAlpha = Math.min(1, pul); c.translate(S / 2, S / 2); c.scale(1 + 0.03 * pul, 1 + 0.03 * pul); c.drawImage(ha, -S / 2, -S / 2, S, S); c.restore(); }
    pieza(ani, Math.sin(t * 0.9) * 3 + jx, Math.sin(t * 1.3) * 2 + jy, Math.sin(t * 0.7) * 0.018 + (tr ? (Math.random() - 0.5) * 0.03 : 0), 1, 1 + 0.025 * Math.sin(t * 1.6));
    var delante = [];
    fr.forEach(function (m, i) {
      var rx = m.x - nuc.x, ry = (m.y - nuc.y) / 0.55, r0 = Math.hypot(rx, ry), a0 = Math.atan2(ry, rx), a = a0 + ang * (i % 2 ? 0.45 : -0.35) + Math.sin(t * 0.8 + i) * 0.05;
      var px = nuc.x + Math.cos(a) * r0 - m.x + jx, py = nuc.y + Math.sin(a) * r0 * 0.55 - m.y + Math.sin(t * 1.7 + i * 2) * 3 + jy;
      var o = { m: m, dx: px, dy: py, rot: Math.sin(t * 1.4 + i) * 0.18 }; if (Math.sin(a) > 0) delante.push(o); else pieza(m, px, py, o.rot, 1, 1);
    });
    var sxg = 0.9 + 0.1 * Math.abs(Math.cos(ang * 0.5)), bob = Math.sin(t * 1.5) * 4 + jy;
    pieza(nuc, jx, bob, tr ? (Math.random() - 0.5) * 0.02 : 0, sxg, 1);
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (tr ? 0.1 + 0.25 * Math.random() : 0.1 + 0.1 * Math.sin(t * 2.2)); pieza(nuc, jx, bob, 0, sxg, 1); c.restore();
    delante.forEach(function (o) { pieza(o.m, o.dx, o.dy, o.rot, 1, 1); });
    var gr = cristal.classList.contains('agrieta2') ? 2 : (cristal.classList.contains('agrieta1') ? 1 : 0);
    if (gr) dibujaGrietas(c, nuc, bob, gr, t);
    if (!tr) { destello4(c, nuc.x - 22, nuc.y - 38 + bob, 9 + 4 * Math.sin(t * 3), 0.5 + 0.5 * Math.sin(t * 3)); destello4(c, nuc.x + 34, nuc.y + 6 + bob, 8 + 3 * Math.sin(t * 2.4 + 1), 0.5 + 0.5 * Math.sin(t * 2.4 + 1)); destello4(c, nuc.x - 2, nuc.y + 62 + bob, 7 + 3 * Math.sin(t * 3.4 + 2), 0.5 + 0.5 * Math.sin(t * 3.4 + 2)); }
  }
  function bucleGiro(now) {
    requestAnimationFrame(bucleGiro);
    var dt = Math.min(0.05, Math.max(0.001, (now - (giro.ult || now)) / 1000)); giro.ult = now;
    if (!cristal || cristal.style.display === 'none') return;
    if (window.Rend && Rend.nivel > 0) { giro.salta = !giro.salta; if (giro.salta) { giro.fase += giro.v * dt; return; } }
    var roja = cristal.classList.contains('roja');
    if (!roja) {
      // sano: una vuelta cada ~16 s, siempre en el mismo sentido y con un suave vaivén
      giro.vObj = 1.5; giro.v += (giro.vObj - giro.v) * Math.min(1, 2 * dt); giro.tx *= 0.9; giro.ty = Math.sin(now / 1900) * 0; giro.rot *= 0.9;
    } else {
      // corrupto: arranques bruscos, paradas, cambios de sentido y temblores
      giro.tCambio -= dt;
      if (giro.tCambio <= 0) {
        var r = Math.random();
        giro.tCambio = 0.15 + Math.random() * 0.9;
        giro.vObj = r < 0.2 ? 0 : (r < 0.45 ? -(3 + Math.random() * 9) : (r < 0.85 ? 4 + Math.random() * 14 : 0.4));
        if (r > 0.9) giro.fase += (Math.random() - 0.5) * 8;   // salto repentino
      }
      giro.v += (giro.vObj - giro.v) * Math.min(1, 7 * dt);
      giro.tx = (Math.random() - 0.5) * 3.2 * (Math.abs(giro.v) > 6 ? 1.6 : 0.6); giro.ty = (Math.random() - 0.5) * 2.4; giro.rot = (Math.random() - 0.5) * 2.4;
    }
    giro.fase += giro.v * dt;
    if (giro.roja0 !== roja) { giro.roja0 = roja; giro.trans = 1.4; } if (giro.trans > 0) giro.trans -= dt;
    var tt = now / 1000; if (!roja || giro.trans > 0) pintaPiezas(cristal.querySelector('.cb'), 'bueno', giro.fase, tt, false); if (roja || giro.trans > 0) pintaPiezas(cristal.querySelector('.cc'), 'corrupto', giro.fase, tt, true);
    giro.sp = (giro.sp || 0) - dt;
    if (giro.sp <= 0 && cfg().animaciones !== false) {   // chispas que orbitan el cristal (rojas y rápidas si está corrupto)
      giro.sp = (roja ? 0.035 : 0.075) / (window.Rend ? Rend.k : 1); var an = Math.random() * 6.2832, rr = 46 + Math.random() * 46, px = CRISTAL_X + Math.cos(an) * rr, py = CRISTAL_Y + 24 + Math.sin(an) * rr * 0.42, sg = roja ? -1 : 1;
      fx.particula(px, py, -Math.sin(an) * 46 * sg, Math.cos(an) * 16 - 12 - (roja ? 34 : 0), roja ? (Math.random() < 0.5 ? '#ff4a3a' : '#ffb070') : (Math.random() < 0.5 ? '#bfe9ff' : '#ffffff'), 0.8 + Math.random() * 0.7, 1.2 + Math.random() * 1.8);
    }
    cristal.style.transform = roja ? 'translate(' + giro.tx.toFixed(2) + 'px,' + giro.ty.toFixed(2) + 'px) rotate(' + giro.rot.toFixed(2) + 'deg)' : '';
  }
  function despertar() { if (activo) return; activo = true; ultimo = performance.now(); requestAnimationFrame(bucle); }

  window.Torre = {
    iniciar: function () {
      ciudad = $('#ciudad'); capa = $('#torreCapa'); nuc = $('#nucleo'); fx = Retos.fx;
      cristal = document.createElement('div'); cristal.className = 'tcristal'; cristal.setAttribute('aria-hidden', 'true'); cristal.innerHTML = '<canvas class="cb" width="512" height="512"></canvas><canvas class="cc" width="512" height="512"></canvas>'; nuc.appendChild(cristal); iniciarGiro();
      banner = document.createElement('div'); banner.className = 'hist-banner'; banner.hidden = true; banner.textContent = '¡Cuida la tierra!'; document.body.appendChild(banner);
      setInterval(function () { var j = $('#pantalla-juego'); if (j && !j.hidden) Torre.correFuera(); }, 1000);
      window.__torre = { urg: function () { return H().corrupcion ? Math.min(1, tCorr / total()) : 0; }, calma: function () { return calma; }, tregua: function (v) { if (v !== undefined) tregua = v; return tregua; }, marchito: function () { return marchito; }, monedas: function () { return monedas; }, soltarMoneda: soltarMoneda, caer: caer, critica: critica, corromper: corromper,
        metTotal: function () { return metTotal; }, arido: function () { return aridoAct; }, cogidas: function () { return cogidas; }, tCorr: function () { return tCorr; }, fijarTCorr: function (v) { tCorr = v; }, vortice: function () { return vort.length; } };
    },
    puntos: function () { return { top: EDIF_TOP, cx: CRISTAL_X, cy: CRISTAL_Y }; },
    plantar: function () { plantarPremios(true); },
    corromper: corromper, esperanza: esperanza, calmarUno: function () { if (H().corrupcion && !enFinal) cogidas += window.Latido && Latido.hecho() && H().corrVeces < 2 ? 2 : 1; }, latido: function () { return vez(); }, falloLatido: function () { if (vez().resta) cogidas = Math.max(0, cogidas - 1); }, esperanzada: viva, hayCristal: hayCristal, cayendo: function () { return enFinal; },
    actualizar: function () { if (!ciudad) return; estado(); banner.hidden = !H().corrupcion || enFinal; despertar(); },
    manejaClic: function () {
      var h = H(); if (window.Mina && Mina.enInicio()) { fx.melo('La torre está apagada. Dicen que con un cristal de la mina despierta.'); return true; }
      if (viva()) { if (window.Luces) Luces.marcar('estrellita'); fx.melo('La torre no tiene cristal y nunca brilló tanto: la encienden ustedes.'); return true; }
      if (h.corrupcion) { fx.melo(h.corrVeces >= 3 ? 'Ya no hay forma de calmarlo.' : 'El cristal está cargado de Éter. Tócalo cuando el aro lo abrace.'); return true; }
      if (!hayCristal()) { if (window.Luces) Luces.marcar('estrellita'); fx.melo('La torre no tiene cristal. Mira la ciudad: ¿se apagó todo de verdad?'); return true; }
      return false;
    },
    lista: lista,
    // aprobar una actividad durante la corrupción vale por 2 alertas (4 si gana una estrella)
    estudiar: function (n) { if (H().corrupcion && !enFinal) cogidas += H().corrVeces >= 2 ? n / 2 : n; },
    // entrar a un edificio no detiene la cuenta: corre a media velocidad, y el cristal espera a que se esté mirando para caer
    correFuera: function () { if (H().corrupcion && !enFinal) tCorr = Math.max(tCorr, Math.min(total() - 6, tCorr + 0.5)); },
    // atajos para el panel de escenarios
    demo: function (n) {
      var h = H();
      var sinB = h.bomba === 'no' && window.Mina && !Mina.libre();
      if (n === 'corrupcion') { if (h.energizados.length < 6) { Almacen.demo('seis'); if (sinB) h.bomba = 'no'; } enFinal = false; corromper(); }
      else if (n === 'critica') { if (h.energizados.length < 6) { Almacen.demo('seis'); if (sinB) h.bomba = 'no'; } h.corrVeces = Math.max(1, h.corrVeces | 0); h.corrupcion = 'critica'; Almacen.guardar(); tCorr = total() * 0.66; if (!metIniciado) iniciarMeteoros(); if (!vort.length) iniciarVortice(); estado(); }
      else if (n === 'caer') { if (h.corrupcion !== 'critica') { h.corrupcion = 'critica'; Almacen.guardar(); } enFinal = false; caer(); }
      else if (n === 'detener') { if (h.corrupcion) detener(); }
      estado();
    }
  };
})();
