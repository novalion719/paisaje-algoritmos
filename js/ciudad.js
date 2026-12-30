/* La Ciudad de los Algoritmos: el paisaje de aprendizaje.
   Cada actividad es un edificio; la ciudad se enciende a medida que se avanza.
   Con las 6 en cinco estrellas (el máximo) aparece Nodo; al tocarlo despierta el núcleo (juego secreto).
   Todas las medidas están en píxeles de la imagen de fondo (1344 x 756). */
(function () {
  'use strict';
  var ANCHO = 1344, ALTO = 756;
  // edificio: centro de su plataforma (cx, cy), ancho (w) y zona que se enciende (luz: x, y, rx, ry)
  var SITIOS = {
    piano:  { cx: 270,  cy: 275, w: 185, luz: [270, 250, 280, 165] },
    arbol:  { cx: 817,  cy: 646, w: 150, luz: [817, 655, 190, 120] },
    robot:  { cx: 1065, cy: 292, w: 190, luz: [1090, 270, 290, 165] },
    robots: { cx: 1075, cy: 520, w: 200, luz: [1090, 560, 280, 170] },
    receta: { cx: 525,  cy: 646, w: 150, luz: [525, 655, 190, 120] },
    libro:  { cx: 270,  cy: 524, w: 195, luz: [260, 545, 280, 170] }
  };
  // Dónde se asoma Nodo
  var ESCONDITES = [[400, 300], [470, 120], [930, 210], [1000, 640], [350, 700], [150, 400], [1230, 390], [800, 470]];

  // Color neón de cada tipo de actividad (los mismos de la leyenda)
  var NEON = { obligatoria: '#3dff9e', optativa: '#52b2ff', voluntaria: '#ffd23f' };
  var app = null, cineActiva = false, ultimoSonido = {};

  function $(s) { return document.querySelector(s); }
  function tipoDe(el) { return el.classList.contains('obligatoria') ? 'obligatoria' : (el.classList.contains('optativa') ? 'optativa' : 'voluntaria'); }
  function animar() { return Almacen.estado.config.animaciones && !window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function mancha(z) {
    return 'radial-gradient(ellipse ' + (z[2] / ANCHO * 100) + '% ' + (z[3] / ALTO * 100) + '% at ' +
      (z[0] / ANCHO * 100) + '% ' + (z[1] / ALTO * 100) + '%, #000 45%, transparent 100%)';
  }
  function nodoSVG() {
    return '<svg viewBox="0 0 100 100" aria-hidden="true">' +
      '<path d="M76 70 q22 0 16 -24 q-3 -10 6 -14" stroke="#1e6fe0" stroke-width="6" fill="none" stroke-linecap="round"/>' +
      '<circle cx="98" cy="31" r="5" fill="#7ff5ff"/>' +
      '<path d="M18 40 L20 8 L42 26 Z M82 40 L80 8 L58 26 Z" fill="#2f86f0"/><path d="M23 32 L24 17 L35 27 Z M77 32 L76 17 L65 27 Z" fill="#7ff5ff"/>' +
      '<rect x="14" y="22" width="72" height="62" rx="30" fill="#3b95ff" stroke="#1e6fe0" stroke-width="3"/>' +
      '<rect x="23" y="38" width="54" height="30" rx="15" fill="#0b1b45"/>' +
      '<circle cx="39" cy="52" r="8" fill="#7ff5ff"/><circle cx="61" cy="52" r="8" fill="#7ff5ff"/><circle cx="42" cy="49" r="2.6" fill="#fff"/><circle cx="64" cy="49" r="2.6" fill="#fff"/>' +
      '<path d="M45 74 q5 5 10 0" stroke="#0b1b45" stroke-width="3" fill="none" stroke-linecap="round"/></svg>';
  }

  function colocar(el, cx, cy, w) {
    el.style.width = (w / ANCHO * 100) + '%';
    el.style.left = ((cx - w / 2) / ANCHO * 100) + '%';
    el.style.bottom = ((ALTO - (cy + 0.23 * w)) / ALTO * 100) + '%';
  }

  function condicionSecreto() {
    return Almacen.IDS_TODAS.every(function (id) { var a = Almacen.estado.actividades[id]; return a.hecha && a.estrellas >= Almacen.MAX_ESTRELLAS; });
  }

  var proxima = 0, esconder = null;
  function asomar() {
    var nodo = $('#nodo');
    if (!nodo || Almacen.estado.secreto || !condicionSecreto()) return;
    var s = ESCONDITES[Math.floor(Math.random() * ESCONDITES.length)];
    nodo.style.left = (s[0] / ANCHO * 100) + '%'; nodo.style.top = (s[1] / ALTO * 100) + '%';
    nodo.hidden = false;
    clearTimeout(esconder);
    esconder = setTimeout(function () { nodo.hidden = true; }, 2600);
  }

  /* ---------- las plazas empiezan vacías ----------
     Cada uno de los 3 cristales del comienzo hace aparecer 2 edificios (h.creados = están los seis). */
  var naciendo = {}, ORDEN = ['piano', 'robot', 'receta', 'libro', 'robots', 'arbol'];
  // sin id: ¿están todos?; con id: ¿ya apareció ese edificio? (cada cristal del comienzo trae 2)
  function creada(id) { var h = Almacen.estado.historia; if (h.creados || window.__sinMina) return id ? !naciendo[id] : true; return id ? !naciendo[id] && ORDEN.indexOf(id) < ((h.mina || {}).torre || 0) * 2 : false; }
  function nacer(id) {
    var s = SITIOS[id], y = s.cy + 0.15 * s.w, P = Torre.puntos(), fx = Retos.fx; fx.rayoGrueso(P.cx, P.cy + 20, s.cx, y, '#9fe8ff'); fx.onda(s.cx, y, s.w * 0.9, 1.1, '#7ff5ff', 4); fx.estallido(s.cx, y - 20, '#bfe9ff', 46); Sonidos.edificio(id, false, Almacen.estado.config);
    delete naciendo[id]; var el = document.querySelector('#escena [data-id="' + id + '"]'); if (el) { el.disabled = false; el.classList.remove('por-nacer'); el.classList.add('nace'); setTimeout(function () { el.classList.remove('nace'); }, 1700); }
  }
  function crearPar(k, ms) { [0, 1].forEach(function (q) { var id = ORDEN[k * 2 + q]; if (!id) return; naciendo[id] = 1; setTimeout(function () { nacer(id); }, ms + q * 650); }); actualizar(); }
  function crear(desde, alTerminar) {
    var h = Almacen.estado.historia; if (typeof desde === 'function') { alTerminar = desde; desde = 0; } desde = desde || 0; if (h.creados) { if (alTerminar) alTerminar(); return; }
    h.creados = true; Almacen.guardar(); for (var k = desde; k < 3; k++) crearPar(k, 400 + (k - desde) * 1500); if (window.Carros) Carros.actualizar();
    setTimeout(function () { actualizar(); if (window.Carros) Carros.actualizar(); if (alTerminar) setTimeout(alTerminar, 1300); }, 400 + (3 - desde) * 1500);
  }

  /* Cómo se ve cada edificio: 1 en ruinas (destruido), 2 muy dañado (le faltan 6 niveles o más de los que tuvo), 3 casi reparado (le faltan de 3 a 5), 4 entero.
     Así la reparación se ve por etapas, a medida que se vuelve a aprender. Imágenes: assets/ciudad/<id>-1.webp a -3.webp. */
  function etapaDe(id) { var h = Almacen.estado.historia; if ((h.destruidos || []).indexOf(id) >= 0) return 1; var f = (Almacen.estado.actividades[id].max | 0) - Almacen.niveles(id); return f >= 6 ? 2 : (f >= 3 ? 3 : 4); }
  function vista(el, id) {
    var im = el.querySelector('img'), e = etapaDe(id), antes = +el.dataset.vista || 0; if (!im || antes === e) return; el.dataset.vista = e; var src = 'assets/ciudad/' + id + (e < 4 ? '-' + e : '') + '.webp';
    if (antes && animar() && !document.querySelector('#pantalla-algoritmos').hidden) { var v = im.cloneNode(); v.className = 'vista-vieja'; v.alt = ''; el.insertBefore(v, im.nextSibling); setTimeout(function () { v.remove(); }, 1700); if (window.Retos && window.Carros && Retos.fx) { var c = Carros.EDIF()[id]; for (var i = 0; i < 12; i++) Retos.fx.humo(c.cx + (Math.random() - 0.5) * c.w * 0.7, c.cy + (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 20, -14, 14 + Math.random() * 12, 2); if (e > antes) { Retos.fx.estallido(c.cx, c.cy - 20, '#ffe680', 30); Sonidos.efecto('carga', Almacen.estado.config); } } }
    im.src = src;
  }

  // Ajusta luces, edificios, núcleo y sorpresas al progreso actual
  function actualizar() {
    var est = Almacen.estado;
    var hechas = Almacen.IDS_TODAS.filter(function (id) { return est.actividades[id].hecha; });
    var minimo = Almacen.obligatoriasHechas() >= Almacen.IDS_OBLIGATORIAS.length;
    var ciudad = $('#ciudad');
    Object.keys(SITIOS).forEach(function (id) {
      var el = document.querySelector('#escena [data-id="' + id + '"]');
      if (el) colocar(el, SITIOS[id].cx, SITIOS[id].cy, SITIOS[id].w);
    });
    var clases = { minimo: minimo, aurora: hechas.length >= 4, completa: hechas.length >= 6, amanecer: !!(est.historia.finales.bueno || est.historia.observatorio >= 4) && !(window.Luces && Luces.desfilando()),
      'ret-siembra': est.retos.siembra, 'ret-cielo-hecho': est.retos.cielo };
    Object.keys(clases).forEach(function (k) { ciudad.classList.toggle(k, !!clases[k]); });
    var conLuz = Almacen.IDS_TODAS.filter(function (id) { return est.actividades[id].estrellas > 0; }), viva = clases.amanecer;
    var zonas = [[672, 395, conLuz.length >= 3 ? 230 : 175, conLuz.length >= 3 ? 150 : 110]].map(mancha).concat(window.Luces ? Luces.mascara() : conLuz.map(function (id) { return mancha(SITIOS[id].luz); }));   // cada zona alumbra según sus luces (js/luces.js)
    var luz = $('#ciuLuz');
    var mascara = viva ? 'none' : zonas.join(',');
    luz.style.maskImage = mascara; luz.style.webkitMaskImage = mascara;
    // de 0 a 30 estrellas la noche se va aclarando, pero nunca amanece sola
    var suma = Almacen.IDS_TODAS.reduce(function (s, id) { return s + est.actividades[id].estrellas; }, 0); ciudad.style.setProperty('--noche', (0.56 - 0.24 * suma / 30).toFixed(3));
    var nucleo = $('#nucleo');
    colocar(nucleo, 672, 398, 232);
    // la torre se ve como está la esperanza del pueblo (js/esperanza.js): 1 ruinas, 2 muy dañada, 3 casi reparada, 4 esplendorosa
    var hi = est.historia, etapa = Esperanza.etapa();
    var antes = parseInt(nucleo.dataset.etapa, 10) || 0;
    nucleo.dataset.etapa = etapa;
    if (antes && etapa > antes && est.config.animaciones) { nucleo.classList.add('repara'); chispas(6); setTimeout(function () { nucleo.classList.remove('repara'); }, 1900); }
    nucleo.classList.toggle('despierto', !!est.secreto);
    ciudad.classList.toggle('fiesta', !!hi.finales.bueno);
    ciudad.classList.toggle('plazas', !creada() || Object.keys(naciendo).length > 0);
    Array.prototype.forEach.call(document.querySelectorAll('#escena .ficha'), function (el) { var nid = el.getAttribute('data-id'), oculto = !creada(nid); el.classList.toggle('por-nacer', oculto); el.disabled = oculto; el.classList.toggle('destruido', (hi.destruidos || []).indexOf(nid) >= 0); vista(el, nid); });
    nucleo.setAttribute('aria-label', est.secreto ? 'El núcleo está despierto: entra al juego secreto' : 'Una torre dañada que se va reparando');
    if (est.secreto || !condicionSecreto()) $('#nodo').hidden = true;
    // Intensidad por defecto de cada edificio según sus estrellas (5 estrellas = máximo)
    Particulas.configurar(Array.prototype.map.call(document.querySelectorAll('#escena .ficha'), function (el) {
      var d = est.actividades[el.getAttribute('data-id')];
      return { id: el.getAttribute('data-id'), el: el, base: d.hecha ? Math.min(1, d.estrellas / 3) : 0, color: NEON[tipoDe(el)] };
    }), animar());
  }

  /* ---------- Pasar el ratón: sonido característico y partículas ---------- */
  function sobre(id, si) {
    Particulas.sobre(id, si);
    if (si) {
      var ahora = Date.now();
      if (!ultimoSonido[id] || ahora - ultimoSonido[id] > 1500) { ultimoSonido[id] = ahora; Sonidos.edificio(id, false, Almacen.estado.config); }
    }
  }
  function conectarEdificios() {
    var esc = $('#escena');
    function id(e) { var f = e.target.closest && e.target.closest('.ficha'); return f && !f.contains(e.relatedTarget) ? f.getAttribute('data-id') : null; }
    esc.addEventListener('pointerover', function (e) { var d = id(e); if (d) sobre(d, true); });
    esc.addEventListener('pointerout', function (e) { var d = id(e); if (d) sobre(d, false); });
    esc.addEventListener('focusin', function (e) { var d = id(e); if (d) sobre(d, true); });
    esc.addEventListener('focusout', function (e) { var d = id(e); if (d) sobre(d, false); });
  }

  /* ---------- Entrar a una actividad ----------
     La primera vez: destello, el edificio se acerca mientras el fondo se desenfoca y
     una transición de ensueño abre el juego. Las demás veces entra directo. */
  function marcar(id) { var v = Almacen.estado.vistas; if (!v[id]) { v[id] = true; Almacen.guardar(); } }
  function entrar(id) {
    if (cineActiva || !creada(id)) return;
    if ((Almacen.estado.historia.destruidos || []).indexOf(id) >= 0) { app.melo('Este edificio quedó destruido: los robots reparadores lo van a levantar' + '.'); Sonidos.efecto('error', Almacen.estado.config); return; }
    if (Almacen.estado.vistas[id] || !animar() || window.__rapido) {
      marcar(id); Sonidos.edificio(id, false, Almacen.estado.config); app.abrir(id); return;
    }
    cinematica(id);
  }
  function cinematica(id) {
    var ficha = document.querySelector('#escena [data-id="' + id + '"]'), img = ficha.querySelector('img');
    var r = img.getBoundingClientRect(), color = NEON[tipoDe(ficha)];
    var vw = window.innerWidth, vh = window.innerHeight;
    var dx = vw / 2 - (r.left + r.width / 2), dy = vh * 0.5 - (r.top + r.height / 2);
    var esc = Math.min(vh * 0.7 / r.height, vw * 0.55 / r.width);
    var cont = document.createElement('div');
    cont.className = 'cine'; cont.style.setProperty('--c', color);
    cont.innerHTML = '<div class="cine-velo"></div><div class="cine-sueno"></div><div class="cine-destello"></div><img class="cine-edificio" alt="" src="' + img.src + '">';
    var ed = cont.querySelector('.cine-edificio'), velo = cont.querySelector('.cine-velo'), sue = cont.querySelector('.cine-sueno'), des = cont.querySelector('.cine-destello');
    ed.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;';
    des.style.left = (r.left + r.width / 2) + 'px'; des.style.top = (r.top + r.height * 0.55) + 'px';
    cineActiva = true; document.body.appendChild(cont);
    ficha.style.visibility = 'hidden';
    var cerrado = false, plazos = [];
    function listo() {
      if (cerrado) return; cerrado = true; plazos.forEach(clearTimeout);
      marcar(id); ficha.style.visibility = ''; app.abrir(id);
      var f = cont.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: 'ease-out', fill: 'forwards' });
      f.onfinish = function () { cont.remove(); cineActiva = false; };
    }
    // 1) destello + sonido largo + el fondo se desenfoca + el edificio se acerca
    Sonidos.edificio(id, true, Almacen.estado.config); Particulas.rafaga(id, 70);
    velo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, fill: 'forwards' });
    des.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(6)', opacity: 0 }], { duration: 1000, easing: 'ease-out', fill: 'forwards' });
    ed.animate([{ transform: 'none' }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + esc + ')' }], { duration: 1600, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' });
    // 2) transición de ensueño: todo se vuelve luz y se disuelve
    plazos.push(setTimeout(function () {
      sue.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'ease-in', fill: 'forwards' });
      ed.animate([
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + esc + ')', opacity: 1, filter: 'blur(0px) brightness(1)' },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + (esc * 1.25) + ') rotate(4deg)', opacity: 0, filter: 'blur(18px) brightness(2.4)' }
      ], { duration: 900, easing: 'ease-in', fill: 'forwards' });
    }, 1450));
    // 3) se abre el juego y la luz se va apagando
    plazos.push(setTimeout(listo, 2400));
    cont.addEventListener('pointerdown', listo); // tocar la pantalla salta la animación
  }

  function centrar() {
    var s = $('#ciudadScroll');
    s.scrollLeft = (s.scrollWidth - s.clientWidth) / 2;
  }

  function iniciar(a) {
    app = a;
    Particulas.iniciar($('#ciuParticulas'), SITIOS);
    conectarEdificios();
    var nodo = $('#nodo'); nodo.innerHTML = nodoSVG();
    nodo.addEventListener('click', function () {
      nodo.hidden = true;
      Almacen.estado.secreto = true; Almacen.guardar();
      actualizar();
      app.melo('¡Encontraste a Nodo! El núcleo ha despertado. Tócalo para jugar.');
      chispas(14);
    });
    $('#nucleo').addEventListener('click', function () {
      if (window.Torre && !Almacen.estado.secreto && Torre.manejaClic()) return;
      if (Almacen.estado.secreto) app.abrir('invasores');
      else app.melo(condicionSecreto() ? 'Algo se mueve entre los edificios. ¡Atrápalo!' : 'Está dormido… le falta algo.');
    });
    setInterval(function () {
      if ($('#pantalla-algoritmos').hidden) return;
      var ahora = Date.now();
      if (ahora >= proxima) { proxima = ahora + 4800; asomar(); }
      if ($('#ciudad').classList.contains('completa') && Math.random() < 0.3) chispas(1);
    }, 700);
  }

  // Fuegos artificiales en el cielo
  function chispas(n) {
    if (!Almacen.estado.config.animaciones) return;
    var cont = $('#fuegos');
    for (var i = 0; i < n; i++) {
      var f = document.createElement('span');
      f.className = 'fuego';
      f.style.left = (8 + Math.random() * 84) + '%'; f.style.top = (2 + Math.random() * 22) + '%';
      f.style.setProperty('--c', ['#ffd54a', '#7ff5ff', '#ff7d5c', '#9dff8a'][Math.floor(Math.random() * 4)]);
      cont.appendChild(f);
      (function (el) { setTimeout(function () { el.remove(); }, 1500); })(f);
    }
  }

  var letr = [], tLetr = 0;
  // --u: cuánto mide en pantalla una unidad del mapa. Los letreros crecen y encogen con él, así no se montan
  (function () { var c = document.querySelector('#ciudad'); if (!c || !window.ResizeObserver) return; new ResizeObserver(function () { if (c.clientWidth) { c.style.setProperty('--u', (c.clientWidth / 1344).toFixed(3)); tLetr = 0; } }).observe(c); })();
  window.Ciudad = {
    etapaDe: etapaDe,
    // ¿ese punto del mapa queda tapado por un letrero? Devuelve el borde de abajo (y) o 0. Nada que se toque debe nacer ahí
    bajoLetrero: function (x, y, m) { var c = document.querySelector('#ciudad'); if (!c) return 0; m = m === undefined ? 18 : m; if (performance.now() - tLetr > 4000) { tLetr = performance.now(); var r = c.getBoundingClientRect(); letr = r.width ? Array.prototype.map.call(document.querySelectorAll('#escena .cartel, .zl-cartel'), function (e) { var q = e.getBoundingClientRect(); return [(q.left - r.left) / r.width * 1344, (q.top - r.top) / r.height * 756, (q.right - r.left) / r.width * 1344, (q.bottom - r.top) / r.height * 756]; }).filter(function (q) { return q[2] > q[0]; }) : []; } var h = letr.filter(function (q) { return x > q[0] - m && x < q[2] + m && y > q[1] - m && y < q[3] + m; })[0]; return h ? h[3] + m : 0; }, iniciar: iniciar, actualizar: actualizar, centrar: centrar, creada: creada, crear: crear, crearPar: crearPar, asomar: asomar, entrar: entrar };
})();
