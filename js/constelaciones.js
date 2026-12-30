/* Constelaciones: cada cierto tiempo aparece en el cielo un puñado de estrellas nuevas.
   Regla única: unirlas por tamaño (de la más pequeña a la más grande, o al revés si ese cielo lo anuncia). Bien unidas, dibujan una figura.
   Un fallo rompe la última línea; al tercero el cielo gira y se empieza de nuevo. Se puede salir y volver sin perder nada.
   h.cons = { n: cielos resueltos, t: segundos para el próximo, fig: última figura, tinte: color del cielo, calma: segundos sin que baje el Cielo } */
(function () {
  'use strict';
  var AN = 1344, AL = 756, NS = 'http://www.w3.org/2000/svg', ANCHO = 120, ALTO = 100, RMAX = 4.7, TOQUE = 8.5;
  // huecos libres del cielo (en puntos del mapa); se turnan
  var LUGARES = [[1015, 60], [430, 110], [1190, 82], [1105, 88]];
  // siempre de noche: solo cambia el matiz de arriba
  var TINTES = ['violeta', 'aurora', 'hondo', 'cobre', 'turquesa'];

  /* Cada figura se dibuja con trazos; las estrellas son las puntas. c = trazo cerrado · r = relleno de luz · d = detalles que aparecen al final */
  var FIGURAS = {
    telescopio: { n: 'un telescopio', f: 'Mirábamos lejos para cuidar mejor lo que estaba cerca.', t: [{ p: [[14, 58], [84, 10], [98, 32], [60, 56], [60, 92]] }], r: 'M14 58L84 10L98 32L60 56L25 74Z', d: 'M14 58L25 74L60 56M60 56L36 90M60 56L84 90M70 20L84 41' },
    gota: { n: 'una gota', f: 'Antes de la lluvia, el cielo siempre avisa.', t: [{ c: 1, p: [[60, 8], [84, 44], [82, 74], [60, 91], [38, 74], [36, 44]] }], r: 'M60 8Q78 34 84 44Q96 72 82 80Q72 91 60 91Q48 91 38 80Q24 72 36 44Q42 34 60 8Z', d: 'M48 54Q42 70 54 80' },
    barco: { n: 'un barco', f: 'De noche, las estrellas nos decían por dónde volver.', t: [{ c: 1, p: [[56, 8], [90, 50], [56, 50]] }, { c: 1, p: [[12, 64], [108, 64], [88, 88], [32, 88]] }], r: 'M56 8L90 50H56ZM12 64H108L88 88H32Z', d: 'M56 50V64M48 20L24 50H48ZM8 96Q18 90 28 96T48 96T68 96T88 96T108 96' },
    libro: { n: 'un libro abierto', f: 'Cada noche anotábamos el cielo; así aprendimos a leerlo.', t: [{ c: 1, p: [[60, 28], [85, 16], [110, 26], [110, 74], [60, 86], [10, 74], [10, 26], [35, 16]] }], r: 'M60 28Q72 14 110 26V74Q76 66 60 86Q44 66 10 74V26Q48 14 60 28Z', d: 'M60 28V86M72 38L98 36M72 50L98 48M72 62L98 60M22 36L48 38M22 48L48 50M22 60L48 62' },
    puente: { n: 'un puente', f: 'Dos orillas miran el mismo cielo.', t: [{ p: [[8, 52], [34, 14], [60, 44], [86, 14], [112, 52]] }, { p: [[12, 72], [44, 72], [76, 72], [108, 72]] }], r: 'M8 72H112V78H8Z', d: 'M34 14V92M86 14V92M22 32V72M46 30V72M60 44V72M74 30V72M98 32V72M2 72H118' },
    campana: { n: 'una campana', f: 'Quien veía caer una piedra, tocaba la campana para todos.', t: [{ c: 1, p: [[60, 12], [82, 26], [87, 52], [106, 76], [60, 86], [14, 76], [33, 52], [38, 26]] }], r: 'M60 12Q80 12 83 34Q85 60 106 76Q60 92 14 76Q35 60 37 34Q40 12 60 12Z', d: 'M54 12Q54 4 60 4Q66 4 66 12M54 86Q54 96 60 96Q66 96 66 86M28 66Q60 74 92 66' },
    brote: { n: 'un brote', f: 'También los brotes buscan la luz de arriba.', t: [{ c: 1, p: [[50, 56], [22, 56], [8, 32], [38, 34]] }, { c: 1, p: [[68, 42], [78, 16], [110, 10], [96, 38]] }, { p: [[60, 92], [60, 68]] }], r: 'M50 56Q22 66 8 32Q42 24 50 56ZM68 42Q70 10 110 10Q106 46 68 42Z', d: 'M60 68Q58 58 50 56L28 44M60 68Q60 50 68 42L94 22M30 94Q60 86 90 94' },
    arado: { n: 'un arado', f: 'El cielo nos decía cuándo sembrar. Dejamos de preguntarle.', t: [{ p: [[112, 46], [84, 34], [54, 48], [30, 36], [9, 14]] }, { c: 1, p: [[50, 66], [76, 86], [32, 86]] }], r: 'M50 66L76 86H32Z', d: 'M54 48L50 66M30 36L50 66M9 14L4 22M112 46L117 40M4 94H116M84 34L102 82M92 82A10 10 0 1 0 112 82A10 10 0 1 0 92 82' },
    faro: { n: 'un faro', f: 'Una luz sirve si alguien más la puede ver.', t: [{ c: 1, p: [[46, 42], [70, 42], [78, 90], [38, 90]] }, { c: 1, p: [[58, 6], [74, 24], [42, 24]] }, { p: [[108, 14], [108, 48]] }], r: 'M46 42H70L78 90H38ZM58 6L74 24H42ZM72 32L108 14V48Z', d: 'M46 24V42M70 24V42M58 24V42M72 32L108 14M72 32L108 48M43 58H73M41 74H76M44 32L10 20M44 34L10 44' },
    robot: { n: 'un robot', f: 'Una máquina mide el cielo; asombrarse nos toca a nosotros.', t: [{ c: 1, p: [[40, 14], [80, 14], [80, 40], [40, 40]] }, { c: 1, p: [[30, 54], [90, 54], [84, 80], [60, 92], [36, 80]] }], r: 'M40 14H80V40H40ZM30 54H90L84 80L60 92L36 80Z', d: 'M60 14V5M57 4H63M52 24V29M68 24V29M52 34H68M54 40V54M66 40V54M30 54L14 66V80M90 54L106 66V80M50 66H70M54 74H66' },
    engrane: { n: 'una rueda dentada', f: 'Las estrellas giran despacio, y nunca llegan tarde.', t: [{ c: 1, p: [[60, 10], [95, 30], [95, 70], [60, 90], [25, 70], [25, 30]] }, { c: 1, p: [[60, 34], [74, 58], [46, 58]] }], r: 'M60 10L95 30V70L60 90L25 70V30ZM60 34L46 58H74Z', d: 'M54 13V4H66V13M92 28L100 23L106 34L98 39M98 61L106 66L100 77L92 72M66 87V96H54V87M28 72L20 77L14 66L22 61M22 39L14 34L20 23L28 28' },
    ave: { n: 'un ave', f: 'Las aves conocen el cielo porque lo miran cada día.', t: [{ c: 1, p: [[112, 40], [90, 28], [66, 36], [36, 8], [40, 44], [8, 54], [26, 72], [70, 70]] }], r: 'M112 40L98 36Q92 26 82 30L66 36Q50 14 36 8Q30 30 40 44L8 54L26 72Q50 78 70 70Q92 60 96 44Z', d: 'M91 35V37M66 36Q58 50 40 44M44 22L56 38M20 60L36 58' },
    cometa: { n: 'una cometa', f: 'Al volarla aprendimos hacia dónde soplaba el viento.', t: [{ c: 1, p: [[80, 6], [104, 34], [68, 62], [50, 24]] }, { p: [[56, 76], [38, 66], [26, 84], [9, 72]] }], r: 'M80 6L104 34L68 62L50 24Z', d: 'M80 6L68 62M50 24L104 34M68 62Q68 72 56 76M9 72Q2 70 4 82M44 64L38 66L36 74M32 88L26 84L20 88' },
    arbol: { n: 'un árbol', f: 'A su sombra descansamos; entre sus ramas contamos estrellas.', t: [{ c: 1, p: [[60, 8], [88, 20], [100, 44], [78, 62], [42, 62], [20, 44], [32, 20]] }, { p: [[50, 90], [70, 90]] }], r: 'M60 8Q82 4 88 20Q108 26 100 44Q98 62 78 62H42Q22 62 20 44Q12 26 32 20Q38 4 60 8ZM54 62L50 90H70L66 62Z', d: 'M54 62L50 90M66 62L70 90M60 62V38M60 52L72 40M60 46L48 34M30 94H90' },
    semilla: { n: 'una semilla', f: 'Una estrella parece pequeña. Una semilla también.', t: [{ c: 1, p: [[80, 10], [102, 32], [92, 60], [60, 72], [34, 56], [46, 24]] }, { p: [[46, 84], [24, 80]] }], r: 'M80 10Q102 14 102 32Q104 54 92 60Q78 74 60 72Q38 72 34 56Q32 34 46 24Q60 8 80 10Z', d: 'M82 26Q56 32 52 54M60 72Q56 84 46 84Q34 86 24 80Q14 78 10 88M44 84Q40 92 32 94' }
  };
  var ORDEN = ['telescopio', 'gota', 'barco', 'libro', 'puente', 'campana', 'brote', 'arado', 'faro', 'robot', 'engrane', 'ave', 'cometa', 'arbol', 'semilla'];
  /* Dificultad por número de cielo: q = cuántas veces crece cada estrella respecto a la anterior (nunca menos de 1,16: por debajo ya no se distingue a simple vista)
     x = huecas que no cuentan · inv = de grande a pequeña · tit = cuántas titilan · col = doradas y azules por turnos */
  var NIVEL = [{ q: 1.45 }, { q: 1.38 }, { q: 1.32 }, { q: 1.26 }, { q: 1.22 }, { q: 1.22, x: 3 }, { q: 1.2, inv: 1 }, { q: 1.2, tit: 4 }, { q: 1.26, col: 1 }, { q: 1.18, inv: 1, x: 3 }, { q: 1.18, tit: 4, x: 3 }, { q: 1.22, col: 1, inv: 1 }, { q: 1.17, inv: 1, tit: 4, x: 3 }, { q: 1.2, col: 1, x: 4 }, { q: 1.16, tit: 5, x: 4 }];

  var els = {}, abierta = null, partida = null, tGuarda = 0;
  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  function cfg() { return Almacen.estado.config; }
  function fx() { return window.Retos && Retos.fx; }
  function az(a, b) { return a + Math.random() * (b - a); }
  function crear(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.innerHTML = x; return e; }
  function num(v, a, b) { v = +v; return v >= a ? Math.min(b, v) : a; }
  function es(id) { return typeof id === 'string' && Object.prototype.hasOwnProperty.call(FIGURAS, id); }

  /* ---------- estado guardado: siempre sale limpio, venga como venga ---------- */
  function limpiar(c, tel) {
    if (!c || typeof c !== 'object') return { n: tel ? 1 : 0, t: tel ? 120 : 0, fig: tel ? 'telescopio' : null, tinte: null, calma: 0 };
    return { n: Math.floor(num(c.n, 0, 999)), t: num(c.t, 0, 330), fig: es(c.fig) ? c.fig : null, tinte: TINTES.indexOf(c.tinte) >= 0 ? c.tinte : null, calma: num(c.calma, 0, 90) };
  }
  function E() { var h = H(), c = h.cons; if (!c || c !== E.visto) { h.cons = E.visto = limpiar(c, !!(h.retos2 && h.retos2.cons)); } return h.cons; }
  function figura(k) { if (k > ORDEN.length) { var L = ORDEN.slice(2); return L[((k - ORDEN.length - 1) * 5 + 3) % L.length]; } return ORDEN[k - 1]; }
  function nivel(k) { return NIVEL[k <= NIVEL.length ? k - 1 : 9 + (k - 10) % 6]; }
  function calma() { var h = H(), m = window.Mundo && Mundo.muerto(); return window.Ciudad && Ciudad.creada() && !m && !(h.apoc && h.apoc.fase) && !h.corrupcion && h.bomba !== 'descontrolada'; }
  // con el amanecer del final bueno ya no hay estrellas
  function noche() { var c = $('#ciudad'); return !!c && !c.classList.contains('amanecer'); }

  /* ---------- armar un cielo ---------- */
  // recorre los trazos en un orden y sentido al azar: así el mismo dibujo nunca se resuelve igual.
  // max = estrellas seguidas del mismo trazo: al partirlo, seguir a la vecina deja de servir y hay que mirar el tamaño
  function mezcla(L) { for (var i = L.length - 1; i > 0; i--) { var j = Math.floor(az(0, i + 1)), x = L[i]; L[i] = L[j]; L[j] = x; } return L; }
  function recorrido(F, max) {
    var T = [], s = 0, sal = [];
    F.t.forEach(function (t) {
      var L = t.p.map(function (p, i) { return s + i; }), k = Math.floor(az(0, L.length)); s += L.length; if (t.c) L = L.slice(k).concat(L.slice(0, k));
      while (L.length) { var c = L.length <= max ? L.length : Math.min(L.length - 1, max - Math.floor(az(0, 2))); T.push(L.splice(0, Math.max(1, c))); }
    });
    mezcla(T).forEach(function (L) { if (Math.random() < 0.5) L.reverse(); L.forEach(function (q, j) { sal.push({ i: q, salto: j === 0 }); }); });
    return sal;
  }
  function tallas(P) {
    var N = P.orden.length, q = P.niv.q, paso = P.niv.col ? 2 : 1, M = Math.ceil(N / paso);
    P.orden.forEach(function (o, k) { var e = P.est[o.i], g = Math.floor(k / paso), j = P.niv.inv ? g : M - 1 - g; e.r = RMAX / Math.pow(q, j) * (P.niv.col && k % 2 ? 0.97 : 1); e.k = k; e.tipo = P.niv.col ? (k % 2 ? 'azul' : 'oro') : ''; });
  }
  function armar(k, id) {
    var F = FIGURAS[id], P = { k: k, id: id, niv: nivel(k), est: [], n: 0, marcas: 0, total: 0, racha: 0, dicho: '' };
    F.t.forEach(function (t) { t.p.forEach(function (p) { P.est.push({ x: p[0], y: p[1] }); }); });
    P.max = k < 2 ? 99 : 3; P.orden = recorrido(F, P.max); tallas(P);
    for (var i = 0, sep = 13.5; i < 900 && P.est.length < P.orden.length + (P.niv.x || 0); i++) {
      var x = az(8, ANCHO - 8), y = az(8, ALTO - 8); if (i % 300 === 299) sep -= 1;
      if (P.est.every(function (e) { return Math.hypot(e.x - x, e.y - y) >= sep; })) P.est.push({ x: x, y: y, r: az(1.6, 4.2), hueca: 1, k: -1, tipo: '' });
    }
    var T = mezcla(P.est.filter(function (e) { return !e.hueca; })); for (i = 0; i < (P.niv.tit || 0); i++) if (T[i]) { T[i].tit = 1; T[i].ret = -az(0, 3.6); }
    P.polvo = ''; for (i = 0; i < 70; i++) P.polvo += '<circle cx="' + az(0, ANCHO).toFixed(1) + '" cy="' + az(0, ALTO).toFixed(1) + '" r="' + az(0.14, 0.34).toFixed(2) + '"/>';
    return P;
  }
  // el tercer fallo da la vuelta al cielo: todo cambia de lado y las tallas se reparten de nuevo
  function girar(P) { P.espejo = !P.espejo; P.est.forEach(function (e) { e.x = ANCHO - e.x; }); P.orden = recorrido(FIGURAS[P.id], P.max); tallas(P); P.n = 0; P.marcas = 0; P.racha = 0; }

  /* ---------- dibujo ---------- */
  function lineas(id) { return FIGURAS[id].t.map(function (t) { return 'M' + t.p.map(function (p) { return p.join(' '); }).join('L') + (t.c ? 'Z' : ''); }).join(''); }
  // la punta y el halo crecen igual que el centro: nada engaña al ojo
  function estrella(e) {
    if (e.hueca) return '<circle class="hueco" r="' + e.r.toFixed(2) + '"/>';
    var r = e.r, a = (r * 2.1).toFixed(2), b = (r * 0.42).toFixed(2), pun = '<path class="pun" d="M0-' + a + 'L' + b + '-' + b + 'L' + a + ' 0L' + b + ' ' + b + 'L0 ' + a + 'L-' + b + ' ' + b + 'L-' + a + ' 0L-' + b + '-' + b + 'Z"/>';
    return '<g class="lat"' + (e.tit ? ' style="animation-delay:' + e.ret.toFixed(2) + 's"' : '') + '><circle class="halo" r="' + (r * 2.4).toFixed(2) + '"/>' + (e.tipo === 'azul' ? '' : pun) + '<circle class="nuc" r="' + r.toFixed(2) + '"/></g>';
  }
  function donde(e) { return (e.y < 36 ? 'arriba' : (e.y > 64 ? 'abajo' : 'al centro')) + (e.x < 42 ? ' a la izquierda' : (e.x > 78 ? ' a la derecha' : '')); }
  function etiqueta(e) { return (e.hueca ? 'Estrella hueca' : 'Estrella' + (e.tipo === 'oro' ? ' dorada con puntas' : (e.tipo === 'azul' ? ' azul redonda' : ''))) + ', tamaño ' + Math.round(e.r * 10) + ', ' + donde(e); }
  function regla(N) {
    var R = N.inv ? [7, 4.6, 2.6] : [2.6, 4.6, 7], x = [9, 27, 48], I = '<svg class="cst-ico" viewBox="0 0 58 18" aria-hidden="true"><path d="M9 9H48"/>' + R.map(function (r, i) { return '<circle class="' + (N.col ? (i % 2 ? 'azul' : 'oro') : '') + '" cx="' + x[i] + '" cy="9" r="' + r + '"/>'; }).join('') + '</svg>';
    return I + '<b>' + (N.inv ? 'De la más grande a la más pequeña' : 'De la más pequeña a la más grande') + '</b>';
  }
  function nota(N) { return [N.col ? 'Por turnos: una dorada con puntas, una azul redonda.' : '', N.x ? 'Las huecas no cuentan.' : '', N.tit ? 'Las que titilan se encogen un instante: cuenta su tamaño normal.' : ''].filter(Boolean).join(' '); }

  /* ---------- la ventana ---------- */
  function abrir(k) {
    if (abierta) return abierta; var e = E(), propio = k > 0; k = propio ? Math.floor(k) : e.n + 1;
    var id = !propio && !(H().retos2 && H().retos2.cons) ? 'telescopio' : figura(k); if (!partida || partida.k !== k || partida.id !== id) partida = armar(k, id);
    var P = partida, N = P.niv, tinte = TINTES[(k - 1) % TINTES.length], antes = document.activeElement, fin = false, quieto = 0, sup = null, abajo = -1, tira = false, reloj = 0, pide = null, fuera = false;
    var ov = crear('div', 'bomba-ov cst-ov'), c = crear('div', 'bomba-caja cst-caja cielo-' + tinte, '<h2 id="cstTit">✨ Un cielo nuevo</h2><p class="cst-regla">' + regla(N) + '</p><p class="cst-dice" role="status"></p><div class="cst-marco"><svg class="cst-cielo" viewBox="-3 -3 ' + (ANCHO + 6) + ' ' + (ALTO + 6) + '" role="group" aria-label="El cielo: ' + P.est.length + ' estrellas"><defs><radialGradient id="cstHa"><stop offset=".3" stop-color="#9db9ff" stop-opacity=".6"/><stop offset="1" stop-color="#9db9ff" stop-opacity="0"/></radialGradient><radialGradient id="cstHo"><stop offset=".3" stop-color="#ffc861" stop-opacity=".75"/><stop offset="1" stop-color="#ffc861" stop-opacity="0"/></radialGradient></defs><g class="polvo">' + P.polvo + '</g><g class="fig"></g><g class="lin"></g><line class="goma"/><g class="est"></g></svg><span class="cst-marcas" aria-hidden="true"><i></i><i></i><i></i></span></div><div class="bomba-pie"><button type="button" class="bomba-sec">Después</button></div>');
    c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true'); c.setAttribute('aria-labelledby', 'cstTit'); ov.appendChild(c); document.body.appendChild(ov);
    function q(s) { return c.querySelector(s); }
    var sv = q('.cst-cielo'), gl = q('.lin'), ge = q('.est'), goma = q('.goma'), dice = q('.cst-dice'), G = [];
    // se recorren con Tab de izquierda a derecha: el orden del teclado no delata el del tamaño
    function poner() {
      ge.innerHTML = ''; G = []; P.est.map(function (_, i) { return i; }).sort(function (a, b) { return P.est[a].x - P.est[b].x; }).forEach(function (i) { var g = document.createElementNS(NS, 'g'); g.setAttribute('role', 'button'); g.setAttribute('tabindex', '0'); g.setAttribute('data-i', i); ge.appendChild(g); G[i] = g; });
      vestir();
    }
    function vestir() { P.est.forEach(function (e, i) { G[i].innerHTML = '<circle class="toca" r="' + TOQUE + '"/>' + estrella(e) + '<circle class="foco" r="' + (e.r * 1.5 + 2.4).toFixed(1) + '"/>'; G[i].style.transform = 'translate(' + e.x + 'px,' + e.y + 'px)'; }); pinta(); }
    function d(a, b) { return 'M' + a.x + ' ' + a.y + 'L' + b.x + ' ' + b.y; }
    function ult() { return P.n ? P.est[P.orden[P.n - 1].i] : null; }
    function pinta(nueva) {
      var h = '', i, a, b, sal; for (i = 1; i < P.n; i++) { a = P.est[P.orden[i - 1].i]; b = P.est[P.orden[i].i]; sal = P.orden[i].salto; h += '<path pathLength="1" class="' + (sal ? 'salto' : 'une') + (nueva && i === P.n - 1 ? ' nueva' : '') + '" d="' + d(a, b) + '"/>'; } gl.innerHTML = h;
      P.est.forEach(function (e, j) { var ya = !e.hueca && e.k < P.n; G[j].setAttribute('class', 'es' + (e.tipo ? ' ' + e.tipo : '') + (e.hueca ? ' es-hueca' : '') + (e.tit ? ' tit' : '') + (ya ? ' ya' : '') + (ya && e.k === P.n - 1 ? ' va' : '')); G[j].setAttribute('aria-label', etiqueta(e) + (ya ? ', ya unida' : '')); });
      Array.prototype.forEach.call(c.querySelectorAll('.cst-marcas i'), function (m, j) { m.className = j < P.marcas ? 'x' : ''; }); pista(); estira();
    }
    /* Pistas, sin dar la respuesta: tras tres fallos, un aro con el tamaño de la última unida para comparar;
       y si además se queda un rato mirando sin tocar, se marcan dos: una de ellas es la que sigue. */
    function pista() {
      c.querySelectorAll('.aro').forEach(function (z) { z.remove(); }); if (fin || P.total < 3 || P.n >= P.orden.length) return;
      var sig = P.est[P.orden[P.n].i], ref = null; for (var i = P.n - 1; i >= 0 && !ref; i--) if (P.est[P.orden[i].i].tipo === sig.tipo) ref = P.est[P.orden[i].i];
      if (ref) P.est.forEach(function (e, j) { if (!e.hueca && e.k >= P.n && e.tipo === sig.tipo) aro(j, ref.r, ''); });
      if (quieto >= 7) P.est.forEach(function (e, j) { if (e === sig || e.k === P.n + (N.col ? 2 : 1)) aro(j, e.r * 1.35 + 2, ' dos'); });
    }
    function aro(j, r, cl) { var a = document.createElementNS(NS, 'circle'); a.setAttribute('class', 'aro' + cl); a.setAttribute('r', r.toFixed(2)); G[j].appendChild(a); if (cl) G[j].setAttribute('aria-label', etiqueta(P.est[j]) + ', marcada: puede ser la que sigue'); }
    function di(t) { P.dicho = t; dice.textContent = t; }
    function falla(i, t) {
      P.total++; P.marcas++; P.racha = 0; Sonidos.efecto('error', cfg()); var g = G[i]; g.classList.remove('mal'); void g.getBoundingClientRect(); var u = ult();
      if (P.marcas >= 3) {
        girar(P); di('Tres fallos: el cielo giró. Empieza otra vez.' + (P.total < 4 ? ' Ahora un aro te ayuda a comparar.' : '')); pide = null; fuera = true; sv.classList.add('gira');
        P.est.forEach(function (e, j) { G[j].style.transform = 'translate(' + e.x + 'px,' + e.y + 'px)'; }); gl.innerHTML = ''; goma.setAttribute('class', 'goma'); setTimeout(function () { fuera = false; sv.classList.remove('gira'); if (ov.isConnected && !fin) { poner(); if (sup !== null) { G[sup].focus(); } } }, 850); return;
      }
      if (u) { P.n--; var v = ult(); if (v && !P.orden[P.n].salto) { var z = document.createElementNS(NS, 'path'); z.setAttribute('class', 'rota'); z.setAttribute('d', d(v, u)); sv.insertBefore(z, goma); setTimeout(function () { z.remove(); }, 600); } }
      di(t + (u ? ' Se rompió la última línea.' : '')); pinta(); g.classList.add('mal');
    }
    function tocar(i) {
      var e = P.est[i]; if (fin || fuera || !e) return; quieto = 0; if (!e.hueca && e.k < P.n) return;
      if (e.hueca) { falla(i, 'Esa está hueca: no cuenta.'); return; } var sig = P.est[P.orden[P.n].i];
      if (e.tipo !== sig.tipo) { falla(i, sig.tipo === 'azul' ? 'Ahora toca una azul redonda.' : 'Ahora toca una dorada con puntas.'); return; }
      if (e !== sig) { falla(i, N.inv ? 'Queda una más grande que esa.' : 'Queda una más pequeña que esa.'); return; }
      P.n++; P.racha++; if (P.racha >= 3 && P.marcas) { P.marcas--; P.racha = 0; } if (Sonidos.nota) Sonidos.nota([523, 587, 659, 784, 880, 1047, 1175, 1319, 1568][P.n - 1] || 1568);
      if (P.n === P.orden.length) { gana(); return; } di('Bien: ' + P.n + ' de ' + P.orden.length + '.' + (P.total >= 3 && P.n > (N.col ? 1 : 0) ? ' El aro muestra el tamaño de la anterior.' : '')); pinta(true);
    }
    function gana() {
      fin = true; clearInterval(reloj); var F = FIGURAS[P.id], n0 = Salud.cielo(), tel = P.id === 'telescopio'; pinta(true); partida = null; sv.classList.add('fin'); goma.setAttribute('class', 'goma');
      q('.fig').innerHTML = '<g' + (P.espejo ? ' transform="translate(' + ANCHO + ' 0) scale(-1 1)"' : '') + '><path class="luz" d="' + F.r + '"/><path class="tra" pathLength="1" d="' + lineas(P.id) + '"/><path class="det" pathLength="1" d="' + F.d + '"/></g>';
      var h = H(); e.n++; e.fig = P.id; e.tinte = tinte; e.t = Math.round(az(240, 330)); if (tel) { h.retos2 = h.retos2 || {}; h.retos2.cons = true; }
      try { API.alResolver(P.id, e.n); } finally { Almacen.guardar(); } var sube = Salud.cielo() - n0; pintar();
      q('h2').textContent = '¡Es ' + F.n + '!'; q('.cst-regla').innerHTML = '<span class="cst-frase">«' + F.f + '»</span>'; dice.textContent = sube > 0 ? '🌌 El Cielo subió ' + sube + '.' : '🌌 El Cielo está cuidado.';
      q('.cst-marcas').remove(); q('.bomba-pie').innerHTML = '<button type="button" class="bomba-prim">Volver al mapa</button>'; G.forEach(function (g) { g.removeAttribute('tabindex'); g.setAttribute('aria-hidden', 'true'); }); sv.setAttribute('role', 'img'); sv.setAttribute('aria-label', 'La figura: ' + F.n);
      var b = q('.bomba-pie button'); b.addEventListener('click', cerrar); b.focus(); Sonidos.efecto('final', cfg());
      ov.alCerrar = function () { var f = fx(); if (f) f.melo(tel ? 'La constelación del telescopio cuida la ciudad: sube el Cielo.' : 'Sobre la ciudad brilla ' + F.n + '. Por un rato, el Cielo no baja.'); };
    }

    /* ratón, dedo y arrastre: cuenta la estrella más cercana al toque */
    function pto(ev) { var m = sv.getScreenCTM(); return m ? new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse()) : { x: -99, y: -99 }; }
    function cerca(p) { var m = -1, dm = TOQUE; P.est.forEach(function (s, i) { var z = Math.hypot(s.x - p.x, s.y - p.y); if (z < dm) { dm = z; m = i; } }); return m; }
    function estira() { var u = ult(); if (!u || !pide || fin || fuera) { goma.setAttribute('class', 'goma'); return; } goma.setAttribute('x1', u.x); goma.setAttribute('y1', u.y); goma.setAttribute('x2', pide.x); goma.setAttribute('y2', pide.y); goma.setAttribute('class', 'goma ve' + (tira ? ' tira' : '')); }
    sv.addEventListener('pointerdown', function (ev) { if (ev.button) return; ev.preventDefault(); var i = cerca(pto(ev)); abajo = i; if (i < 0 || fin) return; tira = true; sup = null; try { sv.setPointerCapture(ev.pointerId); } catch (z) { /* prueba */ } tocar(i); pide = pto(ev); estira(); });
    sv.addEventListener('pointermove', function (ev) { if (fin || (ev.pointerType !== 'mouse' && !tira)) return; pide = pto(ev); estira(); });
    sv.addEventListener('pointerup', function (ev) { if (!tira) return; tira = false; var i = cerca(pto(ev)); if (i >= 0 && i !== abajo) tocar(i); if (ev.pointerType !== 'mouse') pide = null; estira(); });
    ['pointercancel', 'pointerleave'].forEach(function (t) { sv.addEventListener(t, function () { if (t === 'pointercancel') tira = false; if (!tira) { pide = null; estira(); } }); });
    /* teclado: Tab o flechas para moverse, Enter o espacio para unir */
    ge.addEventListener('keydown', function (ev) {
      var i = +(ev.target.getAttribute('data-i') || -1), D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key]; if (i < 0 || !P.est[i]) return;
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); if (!ev.repeat) { sup = i; tocar(i); } return; } if (!D) return; ev.preventDefault();
      var a = P.est[i], m = -1, dm = 1e9; P.est.forEach(function (b, j) { var x = b.x - a.x, y = b.y - a.y, av = x * D[0] + y * D[1], la = Math.abs(x * D[1]) + Math.abs(y * D[0]); if (j !== i && av > 1 && la <= av * 1.6 && av + la * 1.5 < dm) { dm = av + la * 1.5; m = j; } }); if (m >= 0) G[m].focus();
    });
    function tecla(ev) {
      if (ev.key === 'Escape') { cerrar(); return; } if (ev.key !== 'Tab') return;
      var L = c.querySelectorAll('[tabindex="0"], button'), a = L[0], z = L[L.length - 1], f = document.activeElement; if (!c.contains(f)) { ev.preventDefault(); a.focus(); } else if (ev.shiftKey && f === a) { ev.preventDefault(); z.focus(); } else if (!ev.shiftKey && f === z) { ev.preventDefault(); a.focus(); }
    }
    function cerrar() { if (!ov.isConnected) return; quitarOv(); clearInterval(reloj); removeEventListener('keydown', tecla); abierta = null; var f = ov.alCerrar; ov.alCerrar = null; if (f) f(); if (els.boton && els.boton.isConnected) els.boton.focus({ preventScroll: true }); else if (antes && antes.isConnected && antes.focus) antes.focus({ preventScroll: true }); }
    var quitarOv = ov.remove.bind(ov); ov.remove = cerrar; ov.fin = function () { return fin; }; ov.__tocar = tocar; ov.__P = P; addEventListener('keydown', tecla); q('.bomba-pie button').addEventListener('click', cerrar);
    reloj = setInterval(function () { if (!document.hidden && ++quieto === 7 && P.total >= 3 && !fin && !fuera) { pista(); if (c.querySelector('.aro.dos')) di('Es una de las dos marcadas. Compáralas.'); } }, 1000);
    poner(); dice.textContent = P.n ? 'Sigue donde quedaste: ' + P.n + ' de ' + P.orden.length + '.' : (nota(N) || 'Toca las estrellas en ese orden. Unidas forman un dibujo.');
    c.setAttribute('tabindex', '-1'); c.focus({ preventScroll: true }); abierta = ov; return ov;
  }

  /* ---------- en el mapa ---------- */
  function quitar(k) { if (els[k]) { els[k].remove(); els[k] = null; } }
  function en(e, l) { e.style.left = l[0] / AN * 100 + '%'; e.style.top = l[1] / AL * 100 + '%'; return e; }
  // si un letrero de la pantalla tapa el hueco que toca, se usa el siguiente
  function lugar(n) {
    var c = $('#ciudad'), r = c.getBoundingClientRect(), i, l; for (i = 0; i < LUGARES.length; i++) { l = LUGARES[(n + i) % LUGARES.length]; var e = document.elementFromPoint(r.left + l[0] / AN * r.width, r.top + l[1] / AL * r.height); if (!e || e.closest('#ciudad, .bomba-ov')) return l; } return LUGARES[n % LUGARES.length];
  }
  function pintar() {
    var c = $('#ciudad'), cap = $('#torreCapa'); if (!c || !cap || !window.Ciudad) return; var e = E(), bien = calma() && noche(), nuevo = bien && e.t <= 0 && (Almacen.hechas() >= 2 || els.fuerza), fig = bien && e.fig && !nuevo ? e.fig : null;
    if (!els.tinte || !els.tinte.isConnected) { els.tinte = crear('div', 'cst-tinte'); els.tinte.setAttribute('aria-hidden', 'true'); var v = c.querySelectorAll('.ciu-velo'); v = v[v.length - 1]; if (v) v.parentNode.insertBefore(els.tinte, v.nextSibling); else c.insertBefore(els.tinte, c.firstChild); }
    TINTES.forEach(function (t) { c.classList.toggle('cielo-' + t, e.tinte === t); });
    if (els.boton && +els.boton.dataset.n !== e.n) quitar('boton');
    if (nuevo && !els.boton) {
      var id = H().retos2 && H().retos2.cons ? figura(e.n + 1) : 'telescopio', b = crear('button', 'cons-boton cst-boton', '<svg viewBox="0 0 ' + ANCHO + ' ' + ALTO + '" aria-hidden="true">' + FIGURAS[id].t.map(function (t) { return t.p.map(function (p, i) { return '<circle style="animation-delay:-' + (i * 0.7 % 3).toFixed(1) + 's" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (4.6 + i * 2 % 3) + '"/>'; }).join(''); }).join('') + '</svg>');
      b.type = 'button'; b.dataset.n = e.n; b.setAttribute('aria-label', 'Estrellas nuevas en el cielo: únelas'); b.addEventListener('click', function (ev) { ev.stopPropagation(); abrir(); }); els.boton = en(b, lugar(e.n)); cap.appendChild(b);
      if (e.n < 2 && !abierta && fx() && !$('.bomba-ov, .ret-aviso')) fx().melo('Arriba brillan estrellas nuevas. Tócalas.');
    } else if (!nuevo) quitar('boton');
    if (els.fig && els.fig.dataset.f !== fig + '|' + e.n) quitar('fig');
    if (fig && !els.fig) { els.fig = en(crear('div', 'cons-cielo cst-fig', '<svg viewBox="-4 -4 128 108" aria-hidden="true"><path class="luz" d="' + FIGURAS[fig].r + '"/><path class="tra" d="' + lineas(fig) + '"/><path class="det" d="' + FIGURAS[fig].d + '"/>' + FIGURAS[fig].t.map(function (t) { return t.p.map(function (p, i) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (2.6 + i % 3) + '"/>'; }).join(''); }).join('') + '</svg>'), lugar(e.n + 3)); els.fig.dataset.f = fig + '|' + e.n; els.fig.dataset.n = FIGURAS[fig].n; cap.appendChild(els.fig); }
  }

  var API = window.Constelaciones = {
    FIGURAS: FIGURAS, ORDEN: ORDEN, TINTES: TINTES, limpiar: limpiar, abrir: abrir, pintar: pintar,
    // cada segundo de mapa
    paso: function (dt) {
      if (!window.Ciudad || !Ciudad.creada()) { quitar('boton'); quitar('fig'); return; } var e = E(), bien = calma();
      if (bien) { if (e.t > 0 && noche()) e.t = Math.max(0, e.t - dt); } else if (abierta && !abierta.fin()) abierta.remove();
      tGuarda += dt; if (tGuarda >= 15) { tGuarda = 0; Almacen.guardar(); } pintar();
    },
    // qué gana la ciudad al resolver un cielo; se puede reemplazar desde fuera
    alResolver: function () { Salud.subeCielo(12); E().calma = 90; },
    forzar: function () { E().t = 0; els.fuerza = 1; pintar(); els.fuerza = 0; return els.boton || null; },
    __resolver: function () { var ov = abierta || abrir(), P = ov.__P, i = 0; while (!ov.fin() && i++ < 40) ov.__tocar(P.orden[P.n].i); return ov.fin(); },
    __estado: function () { return { abierta: !!abierta, partida: partida, boton: els.boton, fig: els.fig }; }
  };
})();
