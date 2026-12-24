/* La torre: carga con el ratón, corrupción, alertas (monedas) y finales.
   - Con los 6 edificios energizados la torre queda "lista". Se carga manteniendo el ratón encima unos 7 segundos:
     la energía sube desde la BASE (partículas) hasta la altura del cristal. Cuando salen los primeros rayitos de estática
     es el momento justo (1,4 s) para quitar el ratón; antes o después, la torre se reinicia.
   - Si se cuidó el cielo y la siembra, la energía es pura y se llega al FINAL BUENO.
   - Si no, la energía se CORROMPE: la torre se pone rojiza, la corrupción sube desde la base, giran partículas como un torbellino
     y caen rayos. Recogiendo alertas a tiempo se detiene; pasado el punto crítico aparece el aviso de peligro: al pulsarlo cae el cristal,
     la torre lanza el pulso y, si hay bomba y carros en cadena, ocurre el FINAL MALO (explosión en hongo, cráter que sana y cartel).
   Medidas en píxeles de la imagen de fondo (1344 x 756). */
(function () {
  'use strict';
  var AN = 1344, AL = 756;
  var T_OK = 7.0, T_FIN = 8.4, T_CRITICO = 75, MONEDAS_PARA_DETENER = 5;
  var ciudad = null, capa = null, nuc = null, fx = null, activo = false, ultimo = 0;
  var cristT = 0, cristal = null, peligro = null, banner = null, crater = null, cartel = null, humoT = 0, rayoT = 0, monedaT = 0, guardaT = 0, chispaT = 0, craterT = 0;
  var hold = { activo: false, t: 0, aviso: false };
  var metTotal = 0, metT = 3, metIniciado = false, objPrev = 0, aridoAct = 0, cristalCaido = false, marchito = 0, enFinal = false, tCorr = 0, cogidas = 0, monedas = [];
  var CRISTAL_X = 672, CRISTAL_Y = 128;
  var BASE = { x: 672, y: 436, rx: 112, ry: 40 }, ALTO = 300;       // base de la torre y altura hasta el cristal
  var EDIF_TOP = { piano: [270, 120], receta: [525, 520], robot: [1065, 112], arbol: [817, 520], robots: [1075, 335], libro: [270, 375] };
  var SITIOS_CIELO = [[420, 70], [900, 62], [1180, 96], [660, 40]], SITIOS_CAMPO = [[1232, 236], [1276, 312], [1214, 374]];
  var ARBOLES = [[440, 205], [505, 150], [855, 200], [790, 150], [120, 470], [92, 565], [150, 690], [905, 705], [1250, 650], [1290, 470]];
  var ADORNOS = ['🌳', '🌷', '🌲', '🌼', '🌳', '🌸', '🌳', '🌻', '🌲', '🌷'];
  var vort = [], porFeCorr = false, feAltaT = 0, vivaT = 0, esperanzaOn = false, calma = false, frenesi = 0, bannerS = -1, vuelos = [], clav = [], clavT = 0, frenT = 0, tregua = 0;
  // tiempo máximo (s) para reparar la corrupción antes de que el cristal caiga solo: más largo si la ciudad está bien cuidada
  function total() { return 90 + (window.Salud ? Salud.estrellas() : 0); }
  function viva() { var h = H(); return h.observatorio >= 4 || !!h.finales.bueno; }   // torre de la Esperanza: sin cristal (ni azul ni corrupto)

  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  function cfg() { return Almacen.estado.config; }
  function pct(v, t) { return (v / t * 100) + '%'; }
  function cuidado() { return !!(Almacen.estado.retos.cielo && Almacen.estado.retos.siembra); }
  function lista() { var h = H(); return (h.energizados.length >= 6 || Almacen.hechas() >= 3) && !viva() && !enFinal && h.corrupcion !== 'critica' && h.corrupcion !== 'curso'; }
  function enBase() { var a = Math.random() * 6.2832; return [BASE.x + BASE.rx * Math.cos(a), BASE.y + BASE.ry * Math.sin(a)]; }

  /* ---------- carga de la torre con el ratón ---------- */
  function empezar() {
    if (!lista() || hold.activo) return;
    hold.activo = true; hold.t = 0; hold.aviso = false;
    Sonidos.efecto('carga', cfg());
  }
  function terminar() {
    if (!hold.activo) return;
    var t = hold.t; hold.activo = false;
    if (t < 0.6) { hold.t = 0; ciudad.style.setProperty('--carga', '0'); return; }   // un roce al pasar el ratón no cuenta
    if (t >= T_OK && t <= T_FIN) exito();
    else fallo(t < T_OK ? 'pronto' : 'tarde');
  }
  function fallo(tipo) {
    marchito = Math.min(1, marchito + 0.07); hold.t = 0; ciudad.style.setProperty('--carga', '0');
    Sonidos.efecto(tipo === 'tarde' ? 'explosion' : 'error', cfg());
    if (tipo === 'tarde') { fx.destello('#ff5a5a', 500); fx.temblor(500); fx.melo('¡Te pasaste! La torre perdió su energía y se reinició.'); }
    else { for (var i = 0; i < 12; i++) { var p = enBase(); fx.particula(p[0], p[1], (Math.random() - 0.5) * 40, -20, '#9ac8ff', 0.6, 1.6); } if (Math.random() < 0.5) fx.melo('Muy pronto. La torre se apagó. Hay que esperar a que salgan los primeros rayitos.'); }
  }
  function exito() {
    hold.activo = false; ciudad.style.setProperty('--carga', '0');
    // un rayo fuerte cae sobre el cristal y baja hasta la torre
    var neg = !cuidado(), c = neg ? '#ff3a3a' : '#9fe8ff';
    fx.rayoGrueso(CRISTAL_X + (Math.random() - 0.5) * 120, -30, CRISTAL_X, CRISTAL_Y + 10, c);
    setTimeout(function () { fx.rayoGrueso(CRISTAL_X, CRISTAL_Y + 10, BASE.x + (Math.random() - 0.5) * 120, BASE.y, c); }, 90);
    fx.destello(neg ? '#ff7a7a' : '#ffffff', 420); fx.temblor(450); Sonidos.efecto('pulso', cfg());
    setTimeout(tomarEstrellas, 350);
  }

  /* ---------- estrellas de la torre ----------
     Con 3 niveles terminados la torre regala estrellas a los niveles que faltan (+1 a cada uno por toma). Cada toma cuesta un objetivo del cielo y
     la tierra. Con ambos logros se pueden tomar 3 veces (la 4.ª corrompe); sin ellos, 2 veces (la 3.ª corrompe). */
  function tomarEstrellas() {
    var h = H(), est = Almacen.estado;
    if (!h.tomas) h.capacidad = (est.retos.cielo && est.retos.siembra) ? 3 : 2;
    var cap = h.capacidad || 2;
    if (window.Salud) Salud.masFallos(1);   // tomar estrellas gratis de la torre es fe ciega
    if (h.tomas >= cap) { corromper(); return; }          // abusar de la torre la corrompe
    h.tomas++;
    var ids = Almacen.IDS_TODAS.slice().sort(function (a, b) { var A = est.actividades[a], B = est.actividades[b]; return (A.hecha ? 1 : 0) - (B.hecha ? 1 : 0) || A.estrellas - B.estrellas; }).slice(0, 3);
    ids.forEach(function (id, k) {
      var a = est.actividades[id]; a.estrellas = Math.min(Almacen.MAX_ESTRELLAS, a.estrellas + 1);
      var p = EDIF_TOP[id]; setTimeout(function () { fx.rayo(CRISTAL_X, CRISTAL_Y + 20, p[0], p[1] + 40, '#ffe680'); fx.estallido(p[0], p[1] + 30, '#ffe680', 26); estrellaFlota(p[0], p[1] + 20); }, 250 + k * 260);
    });
    // cada estrella cuesta un objetivo del cielo y de la tierra
    var perdidoCielo = est.hallazgos.cielo.length ? est.hallazgos.cielo.shift() : null;
    if (perdidoCielo && window.Retos && Retos.recuperarCielo) Retos.recuperarCielo(perdidoCielo);
    if (est.retos.cielo && est.hallazgos.cielo.length < 3) est.retos.cielo = false;
    if (est.retos.siembra) { est.retos.siembra = false; if (window.Cosecha && Cosecha.reabrir) Cosecha.reabrir(); }
    est.retos.energia = est.retos.energia;
    Almacen.guardar(); Sonidos.efecto('carga', cfg()); fx.destello('#fff6c0', 600);
    if (window.Retos) Retos.actualizar(); if (window.Ciudad) Ciudad.actualizar();
    var quedan = cap - h.tomas;
    fx.aviso({ icono: '⭐', titulo: 'La torre te regala estrellas', texto: 'Cada nivel que faltaba ganó 1 estrella. Pero cada estrella cuesta un logro del cielo y de la tierra' + (quedan > 0 ? '. Puedes tomar estrellas ' + quedan + (quedan === 1 ? ' vez más' : ' veces más') + '; después la torre se corromperá.' : '. ¡Cuidado! Si vuelves a tomar, la torre se corromperá.') });
    estado();
  }
  function estrellaFlota(x, y) {
    var s = document.createElement('span'); s.className = 'fruta-sube'; s.textContent = '⭐+1'; s.style.left = pct(x, AN); s.style.top = pct(y, AL); ($('#carrosCapa') || capa).appendChild(s); setTimeout(function () { s.remove(); }, 1500);
  }

  /* ---------- corrupción ---------- */
  function iniciarVortice() {
    vort = [];
    for (var i = 0; i < 70; i++) vort.push({ th: Math.random() * 6.28, z: Math.random(), w: (0.8 + Math.random() * 2.2) * (Math.random() < 0.5 ? 1 : -1), r: 1.12 + Math.random() * 0.7, vz: 0.12 + Math.random() * 0.22, ph: Math.random() * 6, c: Math.random() < 0.7 ? '#ff2a3a' : '#ff9a4a' });
  }
  function corromper(porFe) {
    var h = H(); porFeCorr = !!porFe; feAltaT = 0; h.corrupcion = 'curso'; Almacen.guardar(); tCorr = 0; cogidas = 0; iniciarMeteoros(); iniciarVortice();
    fx.destello('#ff2a3a', 700); fx.temblor(900); Sonidos.efecto('explosion', cfg());
    for (var i = 0; i < 7; i++) setTimeout(function () { fx.rayo(CRISTAL_X, CRISTAL_Y, CRISTAL_X + (Math.random() - 0.5) * 460, CRISTAL_Y + 60 + Math.random() * 300, '#ff3a3a'); }, i * 110);
    estado();
    setTimeout(function () { fx.melo(porFeCorr ? '¡El éter se cargó de más! Estudia (Biología, Ingeniería, Ética, Lenguaje) y recoge las alertas.' : '¡La energía se corrompió! Cuida la tierra: recoge las alertas antes de que sea tarde.'); }, 900);
  }
  function iniciarMeteoros() { metTotal = Math.max(0, Math.min(7 + Math.floor(Math.random() * 5), 11 - (window.Meteoros ? Meteoros.cuantos() : 0))); metT = 3; metIniciado = true; }
  function detener() {
    var h = H(); h.corrupcion = null; if (window.Meteoros) Meteoros.sanar(20000);
    h.premios += 2; Almacen.guardar();
    cogidas = 0; tCorr = 0; monedas.forEach(function (m) { m.el.remove(); }); monedas = [];
    fx.destello('#bfffd0', 900); Sonidos.efecto('carga', cfg()); fx.estallido(CRISTAL_X, CRISTAL_Y, '#7ff5ff', 60);
    fx.aviso({ icono: '🌱', titulo: '¡Detuviste la corrupción!', texto: 'Cuidar la tierra funcionó: el cristal volvió a ser azul y la torre se calmó. Si descuidas la tierra y el cielo, volverá a pasar.' });
    tregua = 240;   // respiro: aunque el éter siga alto, la torre no se vuelve a cargar enseguida
    marchito = 0.3; estado(); plantarPremios();
  }
  function critica() {
    var h = H(); h.corrupcion = 'critica'; Almacen.guardar();
    monedas.forEach(function (m) { m.el.remove(); }); monedas = [];
    Sonidos.efecto('explosion', cfg()); fx.temblor(700);
    fx.melo('¡El cristal está a punto de romperse! Todavía puedes calmarlo: recoge las alertas o gana estrellas estudiando.');
    estado();
  }

  /* ---------- la caída del cristal: el pulso de energía ---------- */
  function caer() {
    var h = H(); if (h.corrupcion !== 'critica' || enFinal) return;
    enFinal = true; peligro.hidden = true; banner.hidden = true;
    cristal.classList.add('cae'); Sonidos.efecto('barrera', cfg()); if (window.Meteoros) Meteoros.objetos(0);
    setTimeout(function () {
      cristal.style.display = 'none'; cristalCaido = true;
      fx.estallido(CRISTAL_X, 420, '#ff6a6a', 90); fx.destello('#ffffff', 1100); fx.temblor(1400); esquirlas(); frenesi = 1; estallaCorrupto(); if (window.Explosion) setTimeout(Explosion.vidrio, 250);
      fx.onda(CRISTAL_X, 440, 1100, 1.8, '#ff9a9a', 7); fx.onda(CRISTAL_X, 440, 700, 1.3, '#ffffff', 5);
      for (var i = 0; i < 6; i++) setTimeout(function () { fx.rayoGrueso(CRISTAL_X, 420, 120 + Math.random() * 1100, 380 + Math.random() * 320, '#ff5050'); }, i * 120);
      Sonidos.efecto('pulso', cfg());
      var hh = H(); hh.corrupcion = null; Almacen.guardar();
      setTimeout(function () {
        if (hh.bomba === 'armada' && hh.objetos !== false && window.Carros) Carros.detonar(function (x, y) { finalMalo(x, y); });
        else sinBomba();
      }, 700 + 5600);   // primero se ve volar y clavarse las esquirlas; después sigue la historia
    }, 900);
  }
  /* ESQUIRLAS: al romperse, el cristal lanza esquirlas por el aire (con un rastro de humo negro y rojo). Caen del cielo en la calle y
     en el terreno y se QUEDAN CLAVADAS un rato: lo que las toca pierde vida (los carros considerablemente), las plantas se pudren y los
     edificios cercanos pierden energía. Con el tiempo se apagan y su daño se va con ellas. */
  function esquirlas() {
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
      if (window.Carros && window.Energia) { var E = Carros.EDIF(); Object.keys(E).forEach(function (id) { if (Math.hypot(E[id].cx - x, (E[id].cy - y) * 1.3) < E[id].w * 0.55) Energia.dano(id, 22); }); }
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
      fx.onda(CRISTAL_X, CRISTAL_Y + 20, 520, 1.4, '#e8f4ff', 2);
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
  function sinBomba() {
    var h = H(); Almacen.finalVisto('fe'); if (window.Apoc) Apoc.finales(); h.torreRota = true; h.energizados = []; h.cadenaLista = false; h.corrupcion = null; Almacen.guardar();
    var hayMas = window.Mina && !Mina.libre() && Mina.apagarTorre(); enFinal = false; marchito = 0.6; if (window.Meteoros) Meteoros.sanar(45000);
    fx.aviso({ icono: '💔', titulo: 'La torre perdió su energía', texto: hayMas ? 'El cristal se rompió y la torre quedó vacía. En la mina todavía hay cristal para volver a encenderla… o puedes aprender a vivir sin él: si cuidas la tierra, el cielo y el estudio, la ciudad encontrará su equilibrio.' : 'El cristal se rompió y la torre quedó vacía. Ya no hay ídolo que sostenga la ciudad: ahora depende de lo que aprendas y de cómo cuides la tierra y el cielo.' });
    if (window.Ciudad) Ciudad.actualizar(); if (window.Carros) Carros.actualizar(); estado();
  }
  function finalMalo(x, y) {
    var h = H(); h.finales.malo = true; h.bomba = 'perdida'; h.torreRota = true; h.curacion = 0; h.cadenaLista = false; h.craterXY = [Math.round(x), Math.round(y)]; Almacen.guardar();
    enFinal = false; marchito = 0.8;
    if (window.Ciudad) Ciudad.actualizar(); if (window.Carros) Carros.actualizar();
    if (!crater) crearCrater(x, y); estado();
    setTimeout(function () { fx.aviso({ icono: '🕳️', titulo: 'Quedó un cráter…', texto: 'La explosión destruyó los carros y sacudió la torre. Pero mira: la tierra empieza a sanar el lugar poco a poco.' }); }, 2600);
  }

  /* ---------- final bueno (versión base: "la torre canta") ---------- */
  function finalBueno() {
    var h = H(); enFinal = true; esperanza();
    h.finales.bueno = true; h.torreRota = false; h.corrupcion = null; if (h.bomba === 'cargada' || h.bomba === 'armada') h.bomba = 'descartada'; Almacen.guardar();
    fx.destello('#fff6c0', 1400); Sonidos.efecto('melodia', cfg()); if (window.Meteoros) Meteoros.sanar(4000);
    var ids = Object.keys(EDIF_TOP), n = 0;
    var ritmo = setInterval(function () {
      ids.forEach(function (id) { var p = EDIF_TOP[id]; fx.rayo(p[0], p[1], CRISTAL_X + (Math.random() - 0.5) * 30, CRISTAL_Y + 30, Math.random() < 0.5 ? '#7ff5ff' : '#fff6a0'); });
      if (++n > 14) clearInterval(ritmo);
    }, 220);
    setTimeout(function () {
      if (window.Ciudad) Ciudad.actualizar();
      fx.onda(CRISTAL_X, 430, 1000, 2, '#fff6c0', 7); fx.onda(CRISTAL_X, 430, 700, 1.5, '#7ff5ff', 5); fx.estallido(CRISTAL_X, CRISTAL_Y, '#ffe680', 110); fx.lluvia(12); fx.temblor(600);
    }, 2200);
    setTimeout(function () {
      fx.aviso({ icono: '👑', titulo: '¡Final bueno!', texto: 'Cuidaste la tierra y el cielo, energizaste los 6 edificios y la torre cantó con todas sus notas. La ciudad entera brilla gracias a ti.' });
      enFinal = false; estado();
    }, 4200);
    if (window.Carros) Carros.actualizar();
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
    if (h.corrupcion && !calma && !enFinal) { cogidas++; fx.melo(cogidas >= MONEDAS_PARA_DETENER ? '' : 'Bien. Faltan ' + (MONEDAS_PARA_DETENER - cogidas) + ' alertas.'); if (cogidas >= MONEDAS_PARA_DETENER) detener(); }
  }
  // premios: cada 3 alertas crece una planta o árbol en el mapa
  var plantados = [];
  function plantarPremios(animado) {
    var n = Math.min(ARBOLES.length, H().premios);
    for (var i = plantados.length; i < n; i++) {
      var e = document.createElement('div'); e.className = 'premio-planta' + (animado && i === n - 1 ? ' nace' : ''); e.textContent = ADORNOS[i]; e.style.left = pct(ARBOLES[i][0], AN); e.style.top = pct(ARBOLES[i][1], AL);
      capa.appendChild(e); plantados.push(e);
      if (animado && i === n - 1) { fx.estallido(ARBOLES[i][0], ARBOLES[i][1], '#9dff8a', 26); Sonidos.efecto('planta', cfg()); fx.melo('¡Premio! Creció una planta nueva en el mapa.'); }
    }
  }

  /* ---------- cráter realista que sana desapareciendo con un ruido orgánico ---------- */
  var CW = 472, CH = 235, craterImg = null, craterRuido = null, craterCtx = null, craterP = -1, maskCv = null, maskCtx = null, craterListo = false, craterFrac = 1;
  function ruidoFbm(w, h) {
    function hash(i, j) { var n = (i * 374761393 + j * 668265263) | 0; n = (n ^ (n >> 13)) * 1274126177 | 0; return ((n ^ (n >> 16)) >>> 0) / 4294967295; }
    function vn(x, y) { var i = Math.floor(x), j = Math.floor(y), fx_ = x - i, fy = y - j, sx = fx_ * fx_ * (3 - 2 * fx_), sy = fy * fy * (3 - 2 * fy), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; }
    var r = new Float32Array(w * h), mn = 9, mx = -9;
    for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) { var v = vn(i * 0.035, j * 0.035) * 0.5 + vn(i * 0.09, j * 0.09) * 0.3 + vn(i * 0.22, j * 0.22) * 0.2; r[j * w + i] = v; if (v < mn) mn = v; if (v > mx) mx = v; }
    for (var k = 0; k < r.length; k++) r[k] = (r[k] - mn) / (mx - mn);
    return r;
  }
  // La imagen del cráter solo se DIBUJA (nunca se lee: así funciona también al abrir el juego desde un archivo local).
  // La máscara de ruido se dibuja aparte y se aplica con 'destination-in'; la lava se enfría con un filtro.
  function crearCrater(x, y) {
    if (crater) crater.remove();
    crater = document.createElement('canvas'); crater.className = 'crater-cv'; crater.width = CW; crater.height = CH; crater.setAttribute('aria-hidden', 'true');
    crater.style.left = pct(x, AN); crater.style.top = pct(y + 8, AL); ciudad.appendChild(crater);
    craterCtx = crater.getContext('2d'); craterListo = false; craterP = -1; cartel = null;
    craterImg = new Image(); craterImg.onload = function () {
      craterRuido = craterRuido || ruidoFbm(CW, CH);
      maskCv = document.createElement('canvas'); maskCv.width = CW; maskCv.height = CH; maskCtx = maskCv.getContext('2d');
      crater.classList.add('nace'); craterListo = true; actualizarCrater(true);
    };
    craterImg.src = 'assets/ciudad/crater.webp';
  }
  function actualizarCrater(forzar) {
    var h = H(); if (!crater || !craterListo) return;
    var p = h.curacion;
    if (!forzar && Math.abs(p - craterP) < 0.006) return;
    craterP = p;
    var d = maskCtx.createImageData(CW, CH), o = d.data, n = craterRuido, t = p * 1.3 - 0.15, vis = 0;
    for (var i = 0, k = 0; i < n.length; i++, k += 4) { var u = (n[i] - t) / 0.16; u = u < 0 ? 0 : (u > 1 ? 1 : u); var m = u * u * (3 - 2 * u); o[k] = o[k + 1] = o[k + 2] = 255; o[k + 3] = Math.round(255 * m); vis += m; }
    maskCtx.putImageData(d, 0, 0); craterFrac = vis / n.length;
    craterCtx.globalCompositeOperation = 'source-over'; craterCtx.clearRect(0, 0, CW, CH);
    craterCtx.filter = 'saturate(' + (1 - 0.55 * p).toFixed(2) + ') brightness(' + (1 - 0.22 * p).toFixed(2) + ')';
    craterCtx.drawImage(craterImg, 0, 0, CW, CH); craterCtx.filter = 'none';
    craterCtx.globalCompositeOperation = 'destination-in';
    var rg = craterCtx.createRadialGradient(CW / 2, CH / 2, 0, CW / 2, CH / 2, CW / 2); rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(0.5, 'rgba(0,0,0,.92)'); rg.addColorStop(0.78, 'rgba(0,0,0,.35)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    craterCtx.save(); craterCtx.translate(0, CH / 2); craterCtx.scale(1, CH / CW); craterCtx.translate(0, -CW / 2 + 0); craterCtx.fillStyle = rg; craterCtx.fillRect(0, 0, CW, CW); craterCtx.restore();   // óvalo que funde los bordes con el terreno
    craterCtx.drawImage(maskCv, 0, 0); craterCtx.globalCompositeOperation = 'source-over';
    if (p >= 0.5 && !cartel) {
      var c = h.craterXY || [543, 192];
      cartel = document.createElement('img'); cartel.className = 'cartel-paz nace'; cartel.alt = 'Cartel: Nunca más'; cartel.src = 'assets/ciudad/cartel-paz.webp';
      cartel.style.left = pct(c[0] + 128, AN); cartel.style.top = pct(c[1] + 62, AL); ciudad.appendChild(cartel);
      Sonidos.efecto('planta', cfg()); fx.melo('Apareció un cartel: "Nunca más". Así se cuida la tierra.');
    }
    if (p >= 1) { crater.style.opacity = '0'; }
  }

  /* ---------- estado visual ---------- */
  function estado() {
    var h = H(), listaT = (window.Mina && Mina.encendida()) || h.energizados.length >= 6 || Almacen.hechas() >= 3 || h.finales.bueno || Almacen.estado.secreto;
    var esp = viva(), visible = (((listaT && !h.torreRota) || h.corrupcion || enFinal) && !esp) || esperanzaOn;
    if (!enFinal && !h.corrupcion) cristalCaido = false;
    cristal.style.display = !cristalCaido && ((visible && !cristal.classList.contains('cae')) || enFinal) ? '' : 'none';
    if (!enFinal) cristal.classList.remove('cae');
    cristal.classList.toggle('roja', !!h.corrupcion);
    nuc.classList.toggle('tc', cristal.style.display !== 'none');
    peligro.hidden = true;   // el cristal ya no se pulsa: cae solo cuando se acaba el tiempo
    banner.hidden = !h.corrupcion || enFinal;
    ciudad.classList.toggle('corrupta', !!h.corrupcion);
    ciudad.classList.toggle('torre-lista', !!((h.energizados.length >= 6 || Almacen.hechas() >= 3) && !h.torreRota && !h.corrupcion));
    ciudad.classList.toggle('con-corona', !!h.finales.bueno);
    ciudad.classList.toggle('luz-viva', esp && !esperanzaOn);
    plantarPremios(false);
    if (window.Meteoros) Meteoros.restaurar();
    if (h.corrupcion && !metIniciado) iniciarMeteoros();
    if (h.corrupcion && !vort.length) iniciarVortice();
    if (h.finales.malo && !crater) { var c = h.craterXY || (window.Carros ? [Carros.pad().x, Carros.pad().y] : [543, 192]); crearCrater(c[0], c[1]); }
    if (crater) actualizarCrater(true);
  }

  /* ---------- bucle ---------- */
  function bucle(t) {
    if (!activo) return;
    var pant = $('#pantalla-algoritmos');
    if (!pant || pant.hidden) { activo = false; return; }
    var dt = Math.min(0.05, Math.max(0.001, (t - ultimo) / 1000)); ultimo = t;
    var h = H(), anim = cfg().animaciones, neg = !cuidado();
    if (hold.activo) {
      hold.t += dt;
      var f = Math.min(1, hold.t / T_OK);
      ciudad.style.setProperty('--carga', f.toFixed(3));
      if (anim) {
        // la carga (o la corrupción) sube desde la base de la torre hasta la altura del cristal
        var n = (30 + 150 * f) * dt, alto = 50 + f * (ALTO - 40);
        for (n; n > 0; n -= 1) if (n >= 1 || Math.random() < n) {
          var pb = enBase(), vy = 45 + Math.random() * 70, vida = Math.max(0.3, alto / vy * (0.6 + Math.random() * 0.4));
          if (neg) { fx.particula(pb[0], pb[1], (Math.random() - 0.5) * 18, -vy, Math.random() < 0.8 ? '#ff2a3a' : '#ff8a3a', vida, 1 + Math.random() * 2.2); if (Math.random() < 0.35) fx.humo(pb[0], pb[1], (Math.random() - 0.5) * 14, -vy * 0.55, 9 + f * 12, vida * 0.9); }
          else fx.particula(pb[0], pb[1], (Math.random() - 0.5) * 16, -vy, Math.random() < 0.6 ? '#7ff5ff' : '#e8f8ff', vida, 1 + Math.random() * 2.2);
        }
      }
      marchito = Math.min(1, marchito + dt * 0.035);
      if (hold.t > 1.8 && h.corrupcion == null) { monedaT -= dt; if (monedaT <= 0) { monedaT = 2.6; soltarMoneda(4); } }
      if (hold.t >= T_OK && !hold.aviso) { hold.aviso = true; Sonidos.efecto('chispa', cfg()); }
      if (hold.t >= T_OK && anim) {
        // el momento justo: primeros rayitos de estática alrededor del cristal y de la torre
        chispaT -= dt; if (chispaT <= 0) {
          chispaT = 0.05 + Math.random() * 0.1;
          var ox = CRISTAL_X + (Math.random() - 0.5) * 90, oy = CRISTAL_Y + 20 + Math.random() * 220, c = neg ? '#ff5a5a' : '#bfefff';
          fx.rayoPeq(ox, oy, ox + (Math.random() - 0.5) * 80, oy + (Math.random() - 0.5) * 70, c);
        }
      }
      if (hold.t > T_FIN) { hold.activo = false; fallo('tarde'); }
    } else {
      marchito = Math.max(h.corrupcion ? 1 : 0, marchito - dt * 0.03);
      ciudad.style.setProperty('--carga', '0');
    }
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
    if (h.corrupcion && !enFinal) {
      tCorr += dt; var tot = total(), resto = Math.max(0, Math.ceil(tot - tCorr));
      if (resto !== bannerS) { bannerS = resto; banner.textContent = h.corrupcion === 'critica' ? '⚠️ ¡El cristal caerá en ' + resto + ' s!' : '¡Cuida la tierra! Recoge las alertas · el cristal caerá en ' + resto + ' s'; }
      calma = tCorr >= tot - 4;   // justo antes de caer todo se calma de golpe
      if (tCorr >= tot) { if (h.corrupcion === 'curso') critica(); calma = false; caer(); }
    } else calma = false;
    if (h.corrupcion && !enFinal && !calma) { monedaT -= dt; if (monedaT <= 0) { monedaT = h.corrupcion === 'critica' ? 2.6 : 3.2; soltarMoneda(5.5); } }
    if (h.corrupcion && !enFinal && cogidas >= MONEDAS_PARA_DETENER) detener();
    if (h.corrupcion === 'curso' && !enFinal) {
      if (tCorr >= T_CRITICO) critica();
      // la fe ciega manda: si baja del 40 (más estudio) la torre se calma; si se dispara a 85 el cristal queda al borde de caer
      if (window.Salud && porFeCorr && H().corrupcion) { var fe = Salud.fe(); if (fe < 40) { detener(); } else if (fe >= 85) { feAltaT += dt; if (feAltaT > 6) critica(); } else feAltaT = 0; }
    }
    // fe ciega alta y sostenida carga la torre solita (con aviso: el medidor parpadea desde 60)
    if (window.Salud && !h.corrupcion && !enFinal && !h.torreRota && lista()) {
      if (tregua > 0) tregua -= dt; else if (Salud.fe() >= 60) { feAltaT += dt; if (feAltaT >= 8) { feAltaT = 0; corromper(true); } } else feAltaT = Math.max(0, feAltaT - dt);
    }
    if (!hold.activo && !h.corrupcion && h.energizados.length >= 6 && !enFinal && !h.torreRota) { monedaT -= dt; if (monedaT <= 0) { monedaT = 28 + Math.random() * 10; soltarMoneda(6); } }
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
        vivaT = 1.1 / (window.Rend ? Rend.k : 1) + Math.random() * 0.9; var ids3 = Object.keys(EDIF_TOP), pv = EDIF_TOP[ids3[Math.floor(Math.random() * ids3.length)]];
        fx.rayo(pv[0], pv[1] + 20, CRISTAL_X + (Math.random() - 0.5) * 18, CRISTAL_Y + 80, Math.random() < 0.5 ? '#fff2a0' : '#9fe8ff');
        var pb3 = enBase(); fx.particula(pb3[0], pb3[1], (Math.random() - 0.5) * 12, -60 - Math.random() * 60, '#fff6c0', 2.4, 1.2 + Math.random() * 1.6);
      }
    }
    // cráter que sana (avanza mientras se ve la ciudad) con brasas y humo mientras está caliente
    if (h.finales.malo && h.curacion < 1) {
      h.curacion = Math.min(1, h.curacion + dt / 120); craterT -= dt; if (craterT <= 0) { craterT = 0.25; actualizarCrater(false); }
      guardaT -= dt; if (guardaT <= 0 || h.curacion >= 1) { guardaT = 5; Almacen.guardar(); }
      if (anim && crater && window.Meteoros && h.curacion < 0.9) { var cc = h.craterXY || [543, 192]; Meteoros.fuegoCrater(cc[0], cc[1] + 8, 98, 48, 1 - h.curacion, dt); }
    } else if (h.finales.malo && crater && craterP < 1) { actualizarCrater(true); }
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
      peligro = document.createElement('button'); peligro.type = 'button'; peligro.className = 'torre-peligro'; peligro.hidden = true; peligro.innerHTML = '⚠️'; peligro.setAttribute('aria-label', 'Peligro: tocar el cristal');
      peligro.style.left = pct(CRISTAL_X, AN); peligro.style.top = pct(CRISTAL_Y + 20, AL); peligro.addEventListener('click', caer); capa.appendChild(peligro);
      banner = document.createElement('div'); banner.className = 'hist-banner'; banner.hidden = true; banner.textContent = '¡Cuida la tierra!'; document.body.appendChild(banner);
      // con ratón: se carga mientras el puntero esté sobre el cuerpo de la torre, aunque haya carros pasando por detrás
      document.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = nuc.getBoundingClientRect(), dx = r.width * 0.08, dentro = e.clientX > r.left + dx && e.clientX < r.right - dx && e.clientY > r.top + r.height * 0.06 && e.clientY < r.bottom - r.height * 0.02;
        if (dentro && (document.querySelector('.ret-aviso') || (window.Carros && Carros.arrastrando()) || ciudad.closest('[hidden]'))) dentro = false;
        if (dentro && !hold.activo) empezar(); else if (!dentro && hold.activo) terminar();
      });
      document.addEventListener('pointerleave', function () { terminar(); });
      nuc.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') empezar(); });
      nuc.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') terminar(); });
      nuc.addEventListener('pointercancel', terminar);
      window.__torre = { urg: function () { return H().corrupcion ? Math.min(1, tCorr / total()) : 0; }, calma: function () { return calma; }, tregua: function (v) { if (v !== undefined) tregua = v; return tregua; }, hold: hold, marchito: function () { return marchito; }, monedas: function () { return monedas; }, T_OK: T_OK, T_FIN: T_FIN, soltarMoneda: soltarMoneda, caer: caer, critica: critica, corromper: corromper, finalBueno: finalBueno,
        irA: function (seg) { hold.t = seg; }, metTotal: function () { return metTotal; }, arido: function () { return aridoAct; }, cogidas: function () { return cogidas; }, tCorr: function () { return tCorr; }, fijarTCorr: function (v) { tCorr = v; },
        crater: function () { return crater; }, craterFrac: function () { return craterFrac; }, vortice: function () { return vort.length; } };
    },
    puntos: function () { return { top: EDIF_TOP, cx: CRISTAL_X, cy: CRISTAL_Y }; },
    plantar: function () { plantarPremios(true); },
    esperanza: esperanza, esperanzada: viva,
    crater: function (x, y) { var h = H(); h.craterXY = [Math.round(x), Math.round(y)]; h.curacion = 0; Almacen.guardar(); crearCrater(x, y); },
    actualizar: function () { if (!ciudad) return; estado(); banner.hidden = !H().corrupcion || enFinal; despertar(); },
    manejaClic: function () {
      var h = H(); if (h.energizados.length < 6 || h.torreRota) return false;
      if (!lista()) return true;
      fx.melo('Mantén el ratón sobre la torre y quítalo cuando salgan los primeros rayitos.'); return true;
    },
    lista: lista,
    // aprobar una actividad durante la corrupción vale por 2 alertas (4 si gana una estrella)
    estudiar: function (n) { if (H().corrupcion && !enFinal) cogidas += n; },
    // atajos para el panel de escenarios
    demo: function (n) {
      var h = H();
      var sinB = h.bomba === 'no' && window.Mina && !Mina.libre();
      if (n === 'corrupcion') { if (h.energizados.length < 6) { Almacen.demo('seis'); if (sinB) h.bomba = 'no'; } enFinal = false; corromper(); }
      else if (n === 'critica') { if (h.energizados.length < 6) { Almacen.demo('seis'); if (sinB) h.bomba = 'no'; } h.corrupcion = 'critica'; Almacen.guardar(); tCorr = T_CRITICO; if (!metIniciado) iniciarMeteoros(); if (!vort.length) iniciarVortice(); estado(); }
      else if (n === 'caer') { if (h.corrupcion !== 'critica') { h.corrupcion = 'critica'; Almacen.guardar(); } enFinal = false; peligro.hidden = false; caer(); }
      else if (n === 'bueno') { if (h.energizados.length < 6) Almacen.demo('seis'); Almacen.estado.retos.cielo = true; Almacen.estado.retos.siembra = true; Almacen.guardar(); finalBueno(); }
      else if (n === 'detener') { if (h.corrupcion) detener(); }
      estado();
    }
  };
})();
