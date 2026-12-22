/* La torre: carga con el ratón, corrupción, alertas (monedas) y finales.
   - Con los 6 edificios energizados la torre queda "lista". Se carga manteniendo el ratón encima 7 segundos:
     si se quita antes, o se pasa del momento justo (1,4 s), la torre se reinicia.
   - Si se cuidó el cielo y la siembra, la energía es pura y se llega al FINAL BUENO.
   - Si no, la energía se CORROMPE: el cristal se pone rojo y hay que detenerla recogiendo alertas a tiempo
     (mensaje "Cuida la tierra"). Pasado el punto crítico aparece el aviso de peligro: al pulsarlo cae el cristal,
     la torre lanza el pulso de energía y, si hay bomba y carros en cadena, ocurre el FINAL MALO (cráter que sana).
   Medidas en píxeles de la imagen de fondo (1344 x 756). */
(function () {
  'use strict';
  var AN = 1344, AL = 756;
  var T_OK = 7.0, T_FIN = 8.4, T_CRITICO = 75, MONEDAS_PARA_DETENER = 5;
  var ciudad = null, capa = null, nuc = null, fx = null, activo = false, ultimo = 0;
  var hud = null, cristal = null, peligro = null, banner = null, crater = null, cartel = null, humoT = 0, rayoT = 0, monedaT = 0, guardaT = 0;
  var hold = { activo: false, t: 0, fase: 'carga', aviso: false };
  var metTotal = 0, metT = 3, metIniciado = false, objPrev = 0, aridoAct = 0, hudT = null, cristalCaido = false, marchito = 0, enFinal = false, tCorr = 0, cogidas = 0, monedas = [], cuidadoPrevio = null;
  var CRISTAL_X = 672, CRISTAL_Y = 130;
  var EDIF_TOP = { piano: [270, 120], receta: [525, 520], robot: [1065, 112], arbol: [817, 520], robots: [1075, 335], libro: [270, 375] };
  var SITIOS_CIELO = [[420, 70], [900, 62], [1180, 96], [660, 40]], SITIOS_CAMPO = [[1232, 236], [1276, 312], [1214, 374]];
  var ARBOLES = [[440, 205], [505, 150], [855, 200], [790, 150], [120, 470], [92, 565], [150, 690], [905, 705], [1250, 650], [1290, 470]];
  var ADORNOS = ['🌳', '🌷', '🌲', '🌼', '🌳', '🌸', '🌳', '🌻', '🌲', '🌷'];
  var CIELO_PREMIO_PROB = 0;

  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  function cfg() { return Almacen.estado.config; }
  function pct(v, t) { return (v / t * 100) + '%'; }
  function cuidado() { return !!(Almacen.estado.retos.cielo && Almacen.estado.retos.siembra); }
  function lista() { var h = H(); return h.energizados.length >= 6 && !enFinal && h.corrupcion !== 'critica' && h.corrupcion !== 'curso'; }

  /* ---------- carga de la torre con el ratón ---------- */
  function empezar() {
    if (!lista() || hold.activo) return;
    hold.activo = true; hold.t = 0; hold.fase = 'carga'; hold.aviso = false; hold.monedas = 0;
    clearTimeout(hudT); hud.classList.add('visible'); hud.classList.remove('ahora', 'mal');
    Sonidos.efecto('carga', cfg());
  }
  function terminar() {
    if (!hold.activo) return;
    var t = hold.t; hold.activo = false;
    if (t < 0.6) { hud.classList.remove('visible'); hold.t = 0; return; }   // un roce al pasar el ratón no cuenta
    if (t >= T_OK && t <= T_FIN) exito();
    else fallo(t < T_OK ? 'pronto' : 'tarde');
  }
  function fallo(tipo) {
    hud.classList.remove('ahora'); hud.classList.add('mal');
    clearTimeout(hudT); hudT = setTimeout(function () { hud.classList.remove('visible', 'mal'); }, 900);
    marchito = Math.min(1, marchito + 0.07);
    Sonidos.efecto(tipo === 'tarde' ? 'explosion' : 'error', cfg());
    if (tipo === 'tarde') { fx.destello('#ff5a5a', 500); fx.temblor(500); fx.melo('¡Te pasaste! La torre perdió su energía y se reinició.'); }
    else if (Math.random() < 0.5) fx.melo('Muy pronto. La torre se apagó. Hay que esperar el momento justo.');
    hold.t = 0;
  }
  function exito() {
    hud.classList.remove('visible', 'ahora');
    hold.activo = false;
    if (cuidado()) finalBueno(); else corromper();
  }

  /* ---------- corrupción ---------- */
  function corromper() {
    var h = H(); h.corrupcion = 'curso'; Almacen.guardar(); tCorr = 0; cogidas = 0; iniciarMeteoros();
    fx.destello('#ff2a3a', 700); fx.temblor(900); Sonidos.efecto('explosion', cfg());
    for (var i = 0; i < 6; i++) setTimeout(function () { fx.rayo(CRISTAL_X, CRISTAL_Y, CRISTAL_X + (Math.random() - 0.5) * 360, CRISTAL_Y + 40 + Math.random() * 260, '#ff4a4a'); }, i * 90);
    estado();
    setTimeout(function () { fx.melo('¡La energía se corrompió! Cuida la tierra: recoge las alertas antes de que sea tarde.'); }, 900);
  }
  function iniciarMeteoros() { metTotal = Math.max(0, Math.min(7 + Math.floor(Math.random() * 5), 11 - (window.Meteoros ? Meteoros.cuantos() : 0))); metT = 3; metIniciado = true; }
  function detener() {
    var h = H(); h.corrupcion = null; if (window.Meteoros) Meteoros.sanar(20000); h.premios += 2; Almacen.guardar();
    cogidas = 0; tCorr = 0; monedas.forEach(function (m) { m.el.remove(); }); monedas = [];
    fx.destello('#bfffd0', 900); Sonidos.efecto('carga', cfg());
    fx.estallido(CRISTAL_X, CRISTAL_Y, '#7ff5ff', 60);
    fx.aviso({ icono: '🌱', titulo: '¡Detuviste la corrupción!', texto: 'Cuidar la tierra funcionó: el cristal volvió a ser azul y la torre se calmó. Si descuidas la tierra y el cielo, volverá a pasar.' });
    marchito = 0.3; estado(); plantarPremios();
  }
  function critica() {
    var h = H(); h.corrupcion = 'critica'; Almacen.guardar();
    monedas.forEach(function (m) { m.el.remove(); }); monedas = [];
    Sonidos.efecto('explosion', cfg()); fx.temblor(700);
    fx.melo('¡Ya no hay vuelta atrás! Aparece el aviso de peligro en el cristal.');
    estado();
  }

  /* ---------- la caída del cristal: el pulso de energía ---------- */
  function caer() {
    var h = H(); if (h.corrupcion !== 'critica' || enFinal) return;
    enFinal = true; peligro.hidden = true;
    cristal.classList.add('cae'); Sonidos.efecto('barrera', cfg()); if (window.Meteoros) Meteoros.objetos(0);
    setTimeout(function () {
      cristal.style.display = 'none'; cristalCaido = true;
      fx.estallido(CRISTAL_X, 420, '#ff6a6a', 90); fx.destello('#ffffff', 1100); fx.temblor(1200);
      fx.onda(CRISTAL_X, 440, 1100, 1.8, '#ff9a9a', 7); fx.onda(CRISTAL_X, 440, 700, 1.3, '#ffffff', 5);
      Sonidos.efecto('pulso', cfg());
      var hh = H(); hh.corrupcion = null; Almacen.guardar();
      setTimeout(function () {
        if (hh.bomba === 'armada' && hh.objetos !== false && window.Carros) {
          Carros.detonar(function (x, y) { finalMalo(x, y); });
        } else sinBomba();
      }, 700);
    }, 900);
  }
  function sinBomba() {
    var h = H(); h.torreRota = true; h.energizados = []; h.bomba = 'perdida'; h.pos = {}; h.cadenaLista = false; h.corrupcion = null; Almacen.guardar();
    enFinal = false; marchito = 0.6; if (window.Meteoros) Meteoros.sanar(45000);
    fx.aviso({ icono: '💔', titulo: 'La torre perdió su energía', texto: 'Sin una bomba lista, el pulso solo dañó la torre y los edificios se apagaron. Cuida la tierra y el cielo, y vuelve a energizarlos para lograr un final tranquilo.' });
    if (window.Ciudad) Ciudad.actualizar(); if (window.Carros) Carros.actualizar(); estado();
  }
  function finalMalo(x, y) {
    var h = H(); h.finales.malo = true; h.bomba = 'perdida'; h.torreRota = true; h.curacion = 0; h.cadenaLista = false; Almacen.guardar();
    enFinal = false; marchito = 0.8;
    if (window.Ciudad) Ciudad.actualizar(); if (window.Carros) Carros.actualizar();
    crearCrater(x, y); estado();
    setTimeout(function () { fx.aviso({ icono: '🕳️', titulo: 'Quedó un cráter…', texto: 'La explosión destruyó los carros y sacudió la torre. Pero mira: la naturaleza empieza a sanar el lugar poco a poco.' }); }, 1400);
  }

  /* ---------- final bueno (versión base: "la torre canta") ---------- */
  function finalBueno() {
    var h = H(); enFinal = true;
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
    if (h.corrupcion === 'curso') {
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
    if (h.corrupcion === 'curso') { cogidas++; fx.melo(cogidas >= MONEDAS_PARA_DETENER ? '' : 'Bien. Faltan ' + (MONEDAS_PARA_DETENER - cogidas) + ' alertas.'); if (cogidas >= MONEDAS_PARA_DETENER) detener(); }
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

  /* ---------- cráter que sana ---------- */
  var FLORES = ['🌸', '🌼', '🌷', '🌿', '🌻', '🍀', '🌺', '🌱', '🌼', '🌿', '🌸', '🍀', '🌷', '🌺', '🌻', '🌱'];
  function crearCrater(x, y) {
    if (crater) crater.remove();
    crater = document.createElement('div'); crater.className = 'crater'; crater.style.left = pct(x, AN); crater.style.top = pct(y, AL);
    var raices = '', flores = '';
    for (var i = 0; i < 9; i++) {
      var a = i / 9 * 6.283 + 0.3, x1 = 50 + Math.cos(a) * 46, y1 = 50 + Math.sin(a) * 40, x2 = 50 + Math.cos(a + 0.5) * 12, y2 = 50 + Math.sin(a + 0.5) * 9;
      raices += '<path d="M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' Q' + (50 + Math.cos(a + 0.9) * 30).toFixed(1) + ' ' + (50 + Math.sin(a + 0.9) * 26).toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '" pathLength="100" class="raiz"/>';
    }
    for (var j = 0; j < FLORES.length; j++) { var b = j / FLORES.length * 6.283 * 2.3, rr = 0.15 + (j % 6) / 6 * 0.8; flores += '<span class="flor" style="left:' + (50 + Math.cos(b) * 46 * rr).toFixed(1) + '%;top:' + (50 + Math.sin(b) * 38 * rr).toFixed(1) + '%">' + FLORES[j] + '</span>'; }
    crater.innerHTML = '<div class="hoyo"></div><svg viewBox="0 0 100 100" preserveAspectRatio="none" class="raices">' + raices + '</svg><div class="flores">' + flores + '</div>';
    ciudad.appendChild(crater);
    cartel = null; actualizarCrater();
  }
  function actualizarCrater() {
    var h = H(); if (!crater) return;
    var p = h.curacion;
    crater.style.setProperty('--p', p.toFixed(3));
    var raices = crater.querySelectorAll('.raiz'), flores = crater.querySelectorAll('.flor');
    raices.forEach(function (r, i) { var v = Math.max(0, Math.min(1, (p - i * 0.02) * 2.4)); r.style.strokeDashoffset = (100 - 100 * v).toFixed(1); });
    flores.forEach(function (f, i) { f.classList.toggle('on', p > 0.3 + i / flores.length * 0.65); });
    if (p >= 0.5 && !cartel) {
      var pad = { x: parseFloat(crater.style.left) / 100 * AN, y: parseFloat(crater.style.top) / 100 * AL };
      cartel = document.createElement('div'); cartel.className = 'cartel-paz nace'; cartel.style.left = pct(pad.x + 112, AN); cartel.style.top = pct(pad.y + 36, AL);
      cartel.innerHTML = '<svg viewBox="0 0 70 86"><rect x="32" y="40" width="6" height="46" fill="#7a4a1c"/><rect x="2" y="2" width="66" height="44" rx="7" fill="#f1d9a0" stroke="#7a4a1c" stroke-width="3"/></svg><span class="sim">☮️❤️</span><span class="txt">Nunca más</span>';
      ciudad.appendChild(cartel); Sonidos.efecto('planta', cfg()); fx.melo('Apareció un cartel de paz y amor: así se cuida la tierra.');
    }
    if (window.Meteoros) Meteoros.progreso(p);
    if (p >= 1) crater.classList.add('sanado');
  }

  /* ---------- estado visual ---------- */
  function estado() {
    var h = H(), listaT = h.energizados.length >= 6 || h.finales.bueno;
    var visible = (listaT && !h.torreRota) || h.corrupcion || enFinal;
    if (!enFinal && !h.corrupcion) cristalCaido = false;
    cristal.style.display = !cristalCaido && ((visible && !cristal.classList.contains('cae')) || enFinal) ? '' : 'none';
    if (!enFinal) cristal.classList.remove('cae');
    cristal.classList.toggle('roja', !!h.corrupcion);
    cristal.classList.toggle('lista', !!(listaT && !h.corrupcion));
    nuc.classList.toggle('tc', cristal.style.display !== 'none');
    peligro.hidden = h.corrupcion !== 'critica' || enFinal;
    banner.hidden = h.corrupcion !== 'curso';
    ciudad.classList.toggle('corrupta', !!h.corrupcion);
    ciudad.classList.toggle('torre-lista', !!(listaT && !h.torreRota && !h.corrupcion));
    ciudad.classList.toggle('con-corona', !!h.finales.bueno);
    plantarPremios(false);
    if (window.Meteoros) Meteoros.restaurar();
    if (h.corrupcion && !metIniciado) iniciarMeteoros();
    if (h.finales.malo && !crater) { var p = window.Carros ? Carros.pad() : { x: 672, y: 150 }; crearCrater(p.x, p.y); }
    if (crater) actualizarCrater();
  }

  /* ---------- bucle ---------- */
  function bucle(t) {
    if (!activo) return;
    var pant = $('#pantalla-algoritmos');
    if (!pant || pant.hidden) { activo = false; return; }
    var dt = Math.min(0.05, Math.max(0.001, (t - ultimo) / 1000)); ultimo = t;
    var h = H(), anim = cfg().animaciones;
    // carga
    if (hold.activo) {
      hold.t += dt;
      var neg = !cuidado(), f = Math.min(1, hold.t / T_OK);
      hud.style.setProperty('--prog', (f * 100).toFixed(1));
      hud.classList.toggle('neg', neg);
      ciudad.style.setProperty('--carga', f.toFixed(3));
      if (anim) {
        if (neg) { for (var k = 0; k < 2; k++) fx.humo(CRISTAL_X + (Math.random() - 0.5) * 70, CRISTAL_Y + 30 + Math.random() * 50, (Math.random() - 0.5) * 20, -22 - Math.random() * 20, 10 + f * 14, 1.6); fx.particula(CRISTAL_X + (Math.random() - 0.5) * 60, CRISTAL_Y + 40, (Math.random() - 0.5) * 24, -40 - Math.random() * 40, '#ff3340', 0.9, 1 + Math.random() * 1.4); }
        else fx.particula(CRISTAL_X + (Math.random() - 0.5) * 60, CRISTAL_Y + 50, (Math.random() - 0.5) * 20, -50 - Math.random() * 60 * (0.4 + f), Math.random() < 0.5 ? '#7ff5ff' : '#fff6a0', 1, 1 + Math.random() * 1.6);
      }
      marchito = Math.min(1, marchito + dt * 0.035);
      // alertas tentadoras mientras se carga
      if (hold.t > 1.8 && h.corrupcion == null) { monedaT -= dt; if (monedaT <= 0) { monedaT = 2.6; soltarMoneda(4); } }
      if (hold.t >= T_OK && !hold.aviso) {
        hold.aviso = true; hud.classList.add('ahora'); Sonidos.efecto('campana', cfg()); fx.destello(neg ? '#ff5a5a' : '#fff6a0', 450);
        if (neg) for (var q = 0; q < 5; q++) setTimeout(function () { fx.rayo(CRISTAL_X, CRISTAL_Y, CRISTAL_X + (Math.random() - 0.5) * 300, CRISTAL_Y + 30 + Math.random() * 240, '#ff4a4a'); }, q * 110);
        else fx.onda(CRISTAL_X, CRISTAL_Y + 40, 220, 0.9, '#ffe680', 5);
      }
      if (hold.t >= T_OK && anim && Math.random() < dt * 14) fx.particula(CRISTAL_X + (Math.random() - 0.5) * 50, CRISTAL_Y + 20, (Math.random() - 0.5) * 80, -80 - Math.random() * 60, neg ? '#ff5a5a' : '#ffe680', 0.8, 1.6);
      if (hold.t > T_FIN) { hold.activo = false; fallo('tarde'); }
    } else {
      marchito = Math.max(h.corrupcion ? 1 : 0, marchito - dt * 0.03);
      ciudad.style.setProperty('--carga', '0');
    }
    if (h.corrupcion) marchito = Math.max(marchito, h.corrupcion === 'critica' ? 1 : 0.85);
    ciudad.style.setProperty('--marchito', marchito.toFixed(3));
    // corrupción en curso / crítica: humo, rayos, partículas orbitales
    if (h.corrupcion && anim && !enFinal) {
      humoT -= dt; if (humoT <= 0) { humoT = 0.09; fx.humo(CRISTAL_X + (Math.random() - 0.5) * 80, CRISTAL_Y + 20 + Math.random() * 60, (Math.random() - 0.5) * 26, -18 - Math.random() * 20, 14 + Math.random() * 14, 2.2); }
      rayoT -= dt; if (rayoT <= 0) { rayoT = h.corrupcion === 'critica' ? 0.35 : 0.9; fx.rayo(CRISTAL_X, CRISTAL_Y + 10, CRISTAL_X + (Math.random() - 0.5) * 380, CRISTAL_Y + 50 + Math.random() * 300, '#ff3a3a'); }
      if (h.corrupcion === 'critica') for (var o = 0; o < 6; o++) { var ang = t / (180 + o * 40) * (o % 2 ? 1 : -1) + o * 1.05 + Math.sin(t / 130 + o) * 1.3, rad = 70 + 26 * Math.sin(t / 90 + o * 2); fx.particula(CRISTAL_X + Math.cos(ang) * rad, CRISTAL_Y + 50 + Math.sin(ang) * rad * 0.55, 0, 0, '#ff3a52', 0.13, 2.2); }
    }
    // cielo y campo corruptos: reaparecen los objetos, el campo se seca y, con el cielo lleno, caen meteoros
    var aridoObj = 0;
    if ((h.corrupcion === 'curso' || h.corrupcion === 'critica') && !enFinal) {
      aridoObj = h.corrupcion === 'critica' ? 1 : Math.min(1, tCorr / 24);
      var nObj = h.corrupcion === 'critica' ? 10 : Math.min(10, Math.floor(tCorr / 3.2));
      if (window.Meteoros) {
        if (nObj !== objPrev) { Meteoros.objetos(nObj); objPrev = nObj; }
        if (nObj >= 8 && metTotal > 0) { metT -= dt; if (metT <= 0) { if (Meteoros.lanzar()) metTotal--; else metTotal = 0; metT = 3.4 + Math.random() * 2.6; } }
      }
    } else if (objPrev !== 0 && window.Meteoros) { Meteoros.objetos(0); objPrev = 0; }
    aridoAct += (aridoObj - aridoAct) * Math.min(1, dt * 0.5); if (window.Meteoros) Meteoros.arido(aridoAct);
    // curso: avanza el tiempo hacia el punto crítico y aparecen alertas
    if (h.corrupcion === 'curso' && !enFinal) {
      tCorr += dt; hud.style.setProperty('--crit', Math.min(1, tCorr / T_CRITICO));
      monedaT -= dt; if (monedaT <= 0) { monedaT = 3.2; soltarMoneda(5.5); }
      if (tCorr >= T_CRITICO) critica();
    }
    // alertas ambientales cuando la torre está lista
    if (!hold.activo && !h.corrupcion && h.energizados.length >= 6 && !enFinal && !h.torreRota) { monedaT -= dt; if (monedaT <= 0) { monedaT = 28 + Math.random() * 10; soltarMoneda(6); } }
    for (var i = monedas.length - 1; i >= 0; i--) { monedas[i].resta -= dt; if (monedas[i].resta <= 0) { monedas[i].el.remove(); monedas.splice(i, 1); } }
    // cráter que sana (avanza mientras se ve la ciudad)
    if (h.finales.malo && h.curacion < 1) { h.curacion = Math.min(1, h.curacion + dt / 90); actualizarCrater(); guardaT -= dt; if (guardaT <= 0 || h.curacion >= 1) { guardaT = 5; Almacen.guardar(); } }
    else if (h.finales.malo && crater && !crater.classList.contains('sanado')) actualizarCrater();
    requestAnimationFrame(bucle);
  }
  function despertar() { if (activo) return; activo = true; ultimo = performance.now(); requestAnimationFrame(bucle); }

  window.Torre = {
    iniciar: function () {
      ciudad = $('#ciudad'); capa = $('#torreCapa'); nuc = $('#nucleo'); fx = Retos.fx;
      hud = document.createElement('div'); hud.className = 'torre-hud';
      hud.innerHTML = '<svg viewBox="-60 -60 120 120" aria-hidden="true"><circle class="base" r="46"/><circle class="prog" r="46" pathLength="100" transform="rotate(-90)"/></svg><span class="txt">¡Ahora!</span>';
      hud.style.left = pct(CRISTAL_X, AN); hud.style.top = pct(CRISTAL_Y + 22, AL); capa.appendChild(hud);
      cristal = document.createElement('img'); cristal.className = 'tcristal'; cristal.alt = ''; cristal.src = 'assets/ciudad/nucleo-cristal.webp'; nuc.appendChild(cristal);
      peligro = document.createElement('button'); peligro.type = 'button'; peligro.className = 'torre-peligro'; peligro.hidden = true; peligro.innerHTML = '⚠️'; peligro.setAttribute('aria-label', 'Peligro: tocar el cristal');
      peligro.style.left = pct(CRISTAL_X, AN); peligro.style.top = pct(CRISTAL_Y + 20, AL); peligro.addEventListener('click', caer); capa.appendChild(peligro);
      banner = document.createElement('div'); banner.className = 'hist-banner'; banner.hidden = true; banner.textContent = '¡Cuida la tierra!'; document.body.appendChild(banner);
      nuc.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') empezar(); });
      nuc.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') terminar(); });
      nuc.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') empezar(); });
      nuc.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') terminar(); });
      nuc.addEventListener('pointercancel', terminar);
      window.__torre = { hold: hold, marchito: function () { return marchito; }, monedas: function () { return monedas; }, T_OK: T_OK, T_FIN: T_FIN, soltarMoneda: soltarMoneda, caer: caer, critica: critica, corromper: corromper, finalBueno: finalBueno,
        irA: function (seg) { hold.t = seg; }, metTotal: function () { return metTotal; }, arido: function () { return aridoAct; }, cogidas: function () { return cogidas; }, tCorr: function () { return tCorr; }, fijarTCorr: function (v) { tCorr = v; } };
    },
    actualizar: function () { if (!ciudad) return; estado(); banner.hidden = H().corrupcion !== 'curso'; despertar(); },
    manejaClic: function () {
      var h = H(); if (h.energizados.length < 6 || h.torreRota) return false;
      if (!lista()) return true;
      fx.melo('Mantén el ratón sobre la torre hasta el momento justo, y quítalo cuando brille.'); return true;
    },
    lista: lista,
    // atajos para el panel de escenarios
    demo: function (n) {
      var h = H();
      if (n === 'corrupcion') { if (h.energizados.length < 6) { Almacen.demo('seis'); } enFinal = false; corromper(); }
      else if (n === 'critica') { if (h.energizados.length < 6) { Almacen.demo('seis'); } h.corrupcion = 'critica'; Almacen.guardar(); tCorr = T_CRITICO; if (!metIniciado) iniciarMeteoros(); estado(); }
      else if (n === 'caer') { if (h.corrupcion !== 'critica') { h.corrupcion = 'critica'; Almacen.guardar(); } enFinal = false; peligro.hidden = false; caer(); }
      else if (n === 'bueno') { if (h.energizados.length < 6) Almacen.demo('seis'); Almacen.estado.retos.cielo = true; Almacen.estado.retos.siembra = true; Almacen.guardar(); finalBueno(); }
      else if (n === 'detener') { if (h.corrupcion) detener(); }
      else if (n === 'curacion') { return; }
      estado();
    }
  };
})();
