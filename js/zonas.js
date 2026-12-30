/* Zonas del mapa: todo lo que tiene una posición editable (dónde crecen las plantas, calles, rutas de robots, observatorio…).
   Valores por defecto aquí; encima se aplica `ZONAS_BASE` (js/zonas-config.js, lo que se exporta del editor y se deja fijo en el juego)
   y, por último, lo que la persona guardó en su navegador con el editor ✏️ (localStorage). Medidas en píxeles del fondo (1344 × 756). */
(function () {
  'use strict';
  var CLAVE = 'algoritmos_zonas_v1';
  var C = [];
  // tipo 'puntos': lugares sueltos (cajas, árboles, puestos). 'extra_N': calles nuevas que dibuja la persona (vacías al empezar)
  function capa(id, grupo, nombre, tipo, valor, ayuda, color, cerrado) { C.push({ id: id, grupo: grupo, nombre: nombre, tipo: tipo, def: valor, ayuda: ayuda || '', color: color || '#ffe680', cerrado: !!cerrado }); }

  // ---- siembra
  capa('campo', 'Siembra', 'Campo donde crecen las plantas', 'poligono', [[900, 215], [960, 160], [1100, 150], [1290, 150], [1344, 200], [1344, 390], [1180, 392], [1000, 392], [940, 372], [900, 340]], 'Polígono: solo aquí pueden brotar plantas y caer las semillas.', '#7dff8a', true);
  capa('campoExcluir', 'Siembra', 'Zona del campo SIN plantas (el edificio)', 'poligono', [[960, 180], [1180, 180], [1180, 336], [960, 336]], 'Polígono dentro del campo donde NO se siembra (edificio de Ingeniería).', '#ff8a8a', true);
  // ---- edificios especiales y sitios
  capa('observatorio', 'Sitios', 'Observatorio (final del equilibrio)', 'punto', { x: 672, y: 232, w: 210 }, 'Punto = centro de la base. «w» = ancho en píxeles.', '#ffd966');
  capa('plantaNuclear', 'Sitios', 'Prado de la planta nuclear (robots corruptos)', 'punto', { x: 470, y: 196 }, 'Dónde construyen la planta y queda el cráter final.', '#ff9a5a');
  capa('prado', 'Sitios', 'Prado donde se deja la bomba', 'punto', { x: 470, y: 225, r: 180 }, 'Punto central y radio «r» del halo de la bomba.', '#ff6a6a');
  capa('mina', 'Mina', 'Dibujo de la mina (posición y ancho)', 'punto', { x: 876, y: 196, w: 150 }, 'Punto = centro de la base. «w» = ancho. Es solo el dibujo: el punto de carga y la boca se mueven aparte.', '#7ff5ff');
  // ---- calles
  capa('anillo', 'Calles', 'Rotonda central (elipse)', 'elipse', { x: 672, y: 400, rx: 150, ry: 66 }, 'Arrastra el centro (●) y los dos asas (◆) del ancho y el alto.', '#ffee00');
  var CALLES = [
    ['avNO', 'Avenida noroeste (sale por la colina)', [[545, 300], [453, 225], [362, 150], [350, 138]]],
    ['avNE', 'Avenida noreste (sale por la colina)', [[799, 300], [891, 226], [982, 152], [994, 138]]],
    ['avSO', 'Avenida suroeste (sale por abajo)', [[557, 499], [417, 622], [328, 700], [264, 756], [250, 796]]],
    ['avSE', 'Avenida sureste (sale por abajo)', [[788, 499], [927, 622], [1015, 700], [1077, 756], [1092, 796]]],
    ['mina', 'Vía de la mina (sale de la avenida noreste)', [[940, 176], [922, 178]]],
    ['libro', 'Calle de Lenguaje', [[480, 462], [410, 474], [360, 492], [338, 506]]],
    ['piano', 'Calle de Artes', [[480, 330], [410, 320], [366, 312], [344, 306]]],
    ['robot', 'Calle de Ingeniería', [[870, 332], [940, 322], [985, 318], [1010, 318]]],
    ['robots', 'Calle de Ética', [[870, 460], [945, 472], [990, 488], [1014, 500]]],
    ['sur', 'Calle sur (centro)', [[672, 520], [672, 600], [672, 650], [672, 700], [672, 752]]],
    ['receta', 'Calle de Cultura', [[640, 650], [612, 660]]],
    ['arbol', 'Calle de Biología', [[704, 650], [740, 660]]],
    ['cima', 'Camino al prado de arriba', [[672, 300], [664, 280], [632, 262], [580, 238], [546, 210], [543, 192]]],
    ['bahiaO', 'Calle este-oeste (lado oeste)', [[480, 402], [440, 404], [412, 404]]],
    ['bahiaE', 'Calle este-oeste (lado este)', [[864, 402], [904, 404], [932, 404]]]
  ];
  CALLES.forEach(function (c) { capa('calle_' + c[0], 'Calles', c[1], 'linea', c[2], 'Polilínea: el carro recorre estos puntos de la rotonda hacia afuera.', '#ffee00'); });
  // ---- rutinas de los robots y drones
  capa('obrerosPista', 'Taller y robots', 'Pista de rutinas de los robots obreros', 'linea', [[1035, 556], [1022, 578], [1019, 599], [1054, 616], [1076, 633], [1081, 659], [1105, 680], [1140, 688], [1181, 689], [1237, 680], [1271, 669], [1297, 657], [1312, 640], [1316, 621], [1314, 602], [1299, 590]], 'Vuelta que dan los robots blancos al salir del Taller (el último punto conecta con el atajo).', '#c8f0ff');
  capa('obrerosAtajo', 'Taller y robots', 'Atajo de los robots entre el campo y el Taller', 'linea', [[1161, 378], [1155, 398], [1100, 406], [1010, 410], [988, 450], [976, 500], [990, 540], [1035, 556]], 'El primer punto es donde cosechan; el último, la puerta del Taller.', '#c8f0ff');
  capa('obrerosCaja', 'Taller y robots', 'Caja de reparto de frutas', 'punto', { x: 1150, y: 556 }, 'Donde dejan la fruta los robots.', '#c8f0ff');
  capa('tallerCarros', 'Taller y robots', 'Patio: lugares de los 5 carros averiados', 'puntos', [[990, 548], [952, 554], [914, 548], [956, 522], [918, 516]], 'Cada punto es un lugar donde espera un carro averiado (hasta 5, en el mismo sitio).', '#ffb0b0');
  capa('tallerObra', 'Taller y robots', 'ZONA DE CONSTRUCCIÓN: lo que sueldan los robots', 'punto', { x: 1168, y: 522, r: 26 }, 'Punto donde está lo que construyen (aparatos y el robot de Ética). Las chispas de soldadura salen de aquí. «r» = tamaño.', '#ffd24a');
  capa('tallerBanco', 'Taller y robots', 'ZONA DE CONSTRUCCIÓN: puesto de cada robot (3)', 'puntos', [[1138, 512], [1198, 514], [1168, 548]], 'Dónde se para cada robot para trabajar: 1 = rojo, 2 = azul, 3 = amarillo. Ponlos alrededor del punto de construcción.', '#b0ffb0');
  // ---- cajas de fruta junto a cada edificio
  var PUERTA = { piano: [344, 306], receta: [612, 660], robot: [1010, 318], arbol: [740, 660], robots: [1014, 500], libro: [338, 506] }, LADO = { libro: [12, 14], piano: [22, -14], robot: [-112, -4], robots: [-112, 22], receta: [26, 4], arbol: [14, 18] }, CAMPO_DE = { piano: 'Artes', receta: 'Cultura', robot: 'Ingeniería', arbol: 'Biología', robots: 'Ética', libro: 'Lenguaje' };
  Object.keys(PUERTA).forEach(function (id) { var v = []; for (var n = 0; n < 6; n++) v.push([PUERTA[id][0] + LADO[id][0] + (n % 3) * 24, PUERTA[id][1] + LADO[id][1] + Math.floor(n / 3) * 20]); capa('cajas_' + id, 'Cajas de fruta', 'Cajas de ' + CAMPO_DE[id], 'puntos', v, 'Cada punto es el lugar de una caja, en orden (1.ª, 2.ª…). Puedes agregar o quitar.', '#ffb347'); });
  (function () { var v = []; for (var k = 0; k < 12; k++) { var th = (15 + k * 150 / 11) * Math.PI / 180; v.push([Math.round(672 + 108 * Math.cos(th)), Math.round(405 + 38 * Math.sin(th))]); } capa('cajas_torre', 'Cajas de fruta', 'Cajas alrededor de la torre', 'puntos', v, 'Hasta 12 cajas.', '#ffb347'); })();
  // ---- naturaleza
  capa('arboles', 'Naturaleza', 'Árboles y flores que crecen como premio', 'puntos', [[440, 205], [505, 150], [855, 200], [790, 150], [120, 470], [92, 565], [150, 690], [905, 705], [1250, 650], [1290, 470]], 'Cada punto es un lugar donde puede crecer uno, en ese orden. Agrega, mueve o quita.', '#8aff9a');
  // ---- calles nuevas (se crean con el botón «➕ Nueva calle»)
  for (var ex = 1; ex <= 24; ex++) capa('extra_' + ex, 'Calles nuevas', 'Calle nueva ' + ex, 'linea', null, 'Dibuja la calle punto por punto. Si empieza, termina o cruza cerca de otra calle, se conectan solas. Si llega al borde del mapa, los carros entran y salen por ahí.', '#ff9a3a');
  // ---- historia de los fundadores y desafíos
  capa('hojas', 'Secretos', 'Hojas perdidas: lugares posibles', 'puntos', [[60, 182], [285, 140], [420, 160], [772, 262], [1030, 152], [1216, 148], [1310, 356], [36, 440], [112, 470], [150, 540], [130, 640], [414, 590], [556, 532], [748, 556], [842, 618], [1002, 706], [1262, 520], [1300, 742], [1080, 444], [870, 735]], 'Cada partida esconde las 5 hojas en 5 de estos lugares, al azar.', '#ffe9b0');
  capa('majestuosos', 'Secretos', 'Árboles majestuosos (3)', 'puntos', [[742, 188], [74, 612], [1296, 470]], 'Dónde crecen los tres árboles de la semilla ancestral. El punto es la base del tronco.', '#ffd23c');
  capa('patrimonio', 'Secretos', 'Edificio que guarda el gran cristal', 'punto', { x: 516, y: 172, w: 92 }, 'Punto = centro de la base. «w» = ancho.', '#ffffff');
  capa('carroFundadores', 'Secretos', 'Carro de los fundadores (tapado con una lona)', 'punto', { x: 1150, y: 134 }, 'Dónde espera el carro antiguo, detrás de Ingeniería (fuera del campo, para no estorbar la siembra).', '#ffb347');
  capa('semillaAncestral', 'Secretos', 'Semilla ancestral', 'punto', { x: 724, y: 604 }, 'Dónde aparece la semilla dorada, junto a Biología.', '#ffd23c');
  capa('campana', 'Ayudas', 'Campana de Artes', 'punto', { x: 196, y: 168 }, 'Avisa de los meteoros.', '#ffe08a');
  capa('laboratorio', 'Ayudas', 'Laboratorio de Biología', 'punto', { x: 712, y: 650 }, 'Donde se estudian los fragmentos.', '#9dff8a');
  capa('lanzador', 'Ayudas', 'Lanzador de Ingeniería', 'punto', { x: 1150, y: 214 }, 'De donde salen los cohetes.', '#ffb35a');
  capa('radio', 'Ayudas', 'Radio de Lenguaje', 'punto', { x: 140, y: 470 }, 'Para hablar con los visitantes.', '#9fffe0');
  capa('latido', 'Secretos', 'El latido del cristal', 'punto', { x: 150, y: 330 }, 'Dónde se oye el latido, junto a Artes.', '#7ff5ff');
  capa('drones', 'Taller y robots', 'Ronda de los drones (circuito cerrado)', 'linea', [[672, 120], [800, 150], [930, 215], [1000, 330], [940, 480], [820, 570], [672, 600], [524, 570], [404, 480], [344, 330], [414, 215], [544, 150]], 'Circuito por el que vuelan los drones luminosos.', '#9fe8ff', true);

  /* ---------- mapas completos del editor ----------
     tipo 'red':       { n: [[x, y, tipo]], e: [[a, b]] }  puntos y tramos conectados. tipo: 'r' = pegado a la rotonda, 's' = salida de la ciudad,
                       'p' = puerta del Taller (robots), 'c' = entrada al campo (robots)
     tipo 'poligonos': [[[x, y]…], …]  varias figuras libres */
  capa('redCarros', 'Calles', 'Red de calles (todo conectado)', 'red', null, 'Todas las calles de los carros en una sola red.', '#ffe21f');
  capa('redRobots', 'Robots', 'Red de caminos de los robots', 'red', null, 'Caminos por donde andan los robots que salen del Taller.', '#8fe8ff');
  capa('campos', 'Siembra', 'Campos donde crecen las plantas', 'poligonos', null, 'Figuras libres: solo aquí brotan plantas.', '#7dff8a');
  capa('sinPlantas', 'Siembra', 'Zonas SIN plantas', 'poligonos', null, 'Figuras libres donde nunca se siembra.', '#ff8a8a');
  capa('limites', 'Límites', 'Hasta dónde se pueden llevar los carros', 'poligonos', [[[14, 100], [1330, 100], [1330, 742], [14, 742]]], 'Fuera de esta figura solo circulan los carros automáticos.', '#ff9a5a');
  capa('pradoSeguro', 'Límites', 'Prado seguro para la bomba', 'poligonos', null, 'Dentro de esta figura la bomba queda lejos de todo.', '#ff6a6a');
  capa('sitioDesarme', 'Límites', 'Lugar donde se desarma la bomba', 'punto', { x: 543, y: 192 }, 'El robot de Ética lleva aquí la bomba. Se une a la calle más cercana.', '#ffd24a');
  capa('minaCarga', 'Mina', 'Punto de carga: hasta aquí llega el carro', 'punto', { x: 922, y: 178, r: 34 }, 'El carro se une a la calle más cercana a este punto. «r» = qué tan cerca debe estar para cargar.', '#ffffff');
  capa('minaBoca', 'Mina', 'Boca: de donde sale el cristal', 'punto', { x: 891, y: 151 }, 'De aquí saltan las chispas y los cristales.', '#ff9ad0');
  capa('minaBoton', 'Mina', 'Botón «Sacar cristal»', 'punto', { x: 876, y: 67 }, 'Dónde aparece el botón.', '#ffd966');
  capa('tallerCasas', 'Robots', 'Lugar donde duermen los 3 robots', 'puntos', [[1034, 545], [1078, 548], [1122, 545]], '1 = rojo, 2 = azul, 3 = amarillo.', '#d0b0ff');
  var NOM = { piano: 'Escuela de Artes', receta: 'Casa de las Culturas', robot: 'Invernadero (Ingeniería)', arbol: 'Instituto de Biología', robots: 'Taller de Ética', libro: 'Facultad de Lenguaje' };
  Object.keys(PUERTA).forEach(function (id) { capa('parada_' + id, 'Paradas', 'Parada: ' + NOM[id], 'punto', { x: PUERTA[id][0], y: PUERTA[id][1] }, 'Hasta aquí llega el carro para entregar. Se une a la calle más cercana.', '#ffffff'); });

  var por = {}; C.forEach(function (c) { por[c.id] = c; });
  // las capas de versiones anteriores siguen sirviendo como punto de partida, pero ya no se editan sueltas
  C.forEach(function (c) { if (/^(calle_|extra_)/.test(c.id) || ['campo', 'campoExcluir', 'prado', 'obrerosPista', 'obrerosAtajo'].indexOf(c.id) >= 0) c.vieja = true; });
  // red de calles inicial: se arma con las calles de siempre
  function redInicial() {
    var A = get('anillo'), R = { n: [], e: [] }, fin = {}, ini = {};
    function n(x, y, t) { for (var i = 0; i < R.n.length; i++) if (Math.hypot(R.n[i][0] - x, R.n[i][1] - y) < 1.5) { if (t) R.n[i][2] = t; return i; } R.n.push(t ? [x, y, t] : [x, y]); return R.n.length - 1; }
    function une(a, b) { if (a !== b && !R.e.some(function (e) { return e[0] === a && e[1] === b || e[0] === b && e[1] === a; })) R.e.push([a, b]); }
    function cadena(id, desde, pts, salida) { var u = desde; pts.forEach(function (p, i) { var k = n(p[0], p[1], salida && i === pts.length - 1 ? 's' : ''); une(u, k); u = k; }); fin[id] = u; return u; }
    function rot(g) { var r = g * Math.PI / 180; return n(Math.round(A.x + A.rx * Math.cos(r)), Math.round(A.y + A.ry * Math.sin(r)), 'r'); }
    // punto intermedio sobre un tramo ya dibujado (para que salga otra calle de ahí)
    function sobre(x, y) { var q = tramoCerca(R, x, y); if (!q) return n(x, y); var k = n(Math.round(q.x), Math.round(q.y)), e = R.e[q.i]; if (e[0] === k || e[1] === k) return k; R.e.splice(q.i, 1); une(e[0], k); une(k, e[1]); return k; }
    [['libro', 135], ['piano', 225], ['robot', 315], ['robots', 45], ['cima', 270], ['avNO', 225, 1], ['avNE', 315, 1], ['avSO', 135, 1], ['avSE', 45, 1]].forEach(function (c) { cadena(c[0], rot(c[1]), get('calle_' + c[0]), c[2]); });
    cadena('sur', rot(90), get('calle_sur').concat([[672, 830]]), 1);
    cadena('bahiaO', rot(180), get('calle_bahiaO').concat([[200, 404], [-50, 404]]), 1); cadena('bahiaE', rot(0), get('calle_bahiaE').concat([[1160, 404], [1394, 404]]), 1);
    var s = sobre(672, 640); cadena('receta', s, get('calle_receta')); cadena('arbol', s, get('calle_arbol')); cadena('mina', sobre(957, 172), get('calle_mina'));
    for (var k = 1; k <= 24; k++) { var P = get('extra_' + k); if (!P) continue; var a = sobreO(P[0]), b = sobreO(P[P.length - 1]); var u = a; for (var i = 1; i < P.length - 1; i++) { var m = n(P[i][0], P[i][1]); une(u, m); u = m; } une(u, b); }
    function sobreO(q) { var c = tramoCerca(R, q[0], q[1]); return c && c.d < 30 ? sobre(q[0], q[1]) : n(q[0], q[1], q[0] < 8 || q[0] > 1336 || q[1] > 748 ? 's' : ''); }
    return R;
  }
  function robotsInicial() {
    var P = get('obrerosPista'), T = get('obrerosAtajo'), R = { n: [], e: [] }, u = -1;
    T.slice().reverse().forEach(function (q, i) { R.n.push(i === 0 ? [q[0], q[1], 'p'] : (i === T.length - 1 ? [q[0], q[1], 'c'] : [q[0], q[1]])); if (u >= 0) R.e.push([u, R.n.length - 1]); u = R.n.length - 1; }); u = 0;
    P.forEach(function (q, i) { if (Math.hypot(q[0] - R.n[0][0], q[1] - R.n[0][1]) < 6) return; R.n.push(i === P.length - 1 ? [q[0], q[1], 'c'] : [q[0], q[1]]); R.e.push([u, R.n.length - 1]); u = R.n.length - 1; });
    return R;
  }
  function circulo(z) { var v = []; for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6; v.push([Math.round(z.x + z.r * Math.cos(a)), Math.round(z.y + z.r / 1.6 * Math.sin(a))]); } return v; }
  var INICIAL = { redCarros: redInicial, redRobots: robotsInicial, campos: function () { return [get('campo')]; }, sinPlantas: function () { return [get('campoExcluir')]; }, pradoSeguro: function () { var z = get('prado'); return [circulo({ x: z.x, y: z.y, r: z.r || 180 })]; } };
  // tramo de una red más cercano a un punto
  function tramoCerca(R, x, y) {
    var m = null; R.e.forEach(function (e, i) { var a = R.n[e[0]], b = R.n[e[1]], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)), px = a[0] + t * dx, py = a[1] + t * dy, d = Math.hypot(x - px, y - py); if (!m || d < m.d) m = { i: i, x: px, y: py, d: d }; }); return m;
  }
  // camino más corto entre dos puntos de una red (índices); devuelve la lista de índices o null
  function caminoRed(R, a, b) {
    var D = {}, prev = {}, Q = [a], ady = R.n.map(function () { return []; }); D[a] = 0; R.e.forEach(function (e) { ady[e[0]].push(e[1]); ady[e[1]].push(e[0]); });
    while (Q.length) { Q.sort(function (p, q) { return D[p] - D[q]; }); var u = Q.shift(); if (u === b) break; ady[u].forEach(function (w) { var d = D[u] + Math.hypot(R.n[w][0] - R.n[u][0], R.n[w][1] - R.n[u][1]); if (D[w] === undefined || d < D[w]) { D[w] = d; prev[w] = u; if (Q.indexOf(w) < 0) Q.push(w); } }); }
    if (D[b] === undefined) return null; var c = [b]; while (c[0] !== a) c.unshift(prev[c[0]]); return c;
  }
  function dentro(P, x, y) { var d = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++) { var a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; }
  var base = (window.ZONAS_BASE && typeof window.ZONAS_BASE === 'object') ? window.ZONAS_BASE : {};
  var usuario = {}; try { usuario = JSON.parse(localStorage.getItem(CLAVE) || '{}') || {}; } catch (e) { usuario = {}; }
  function copia(v) { return JSON.parse(JSON.stringify(v)); }
  function par(p) { return Array.isArray(p) && isFinite(p[0]) && isFinite(p[1]); }
  function valido(c, v) {
    if (v === undefined || v === null) return false;
    if (c.tipo === 'poligono') return Array.isArray(v) && v.length >= 3 && v.every(function (p) { return Array.isArray(p) && p.length === 2 && isFinite(p[0]) && isFinite(p[1]); });
    if (c.tipo === 'linea' || c.tipo === 'puntos') return Array.isArray(v) && v.length >= (c.tipo === 'puntos' ? 1 : 2) && v.every(function (p) { return Array.isArray(p) && p.length === 2 && isFinite(p[0]) && isFinite(p[1]); });
    if (c.tipo === 'red') return v && Array.isArray(v.n) && Array.isArray(v.e) && v.n.length >= 2 && v.e.length >= 1 && v.n.every(par) && v.e.every(function (e) { return v.n[e[0]] && v.n[e[1]]; });
    if (c.tipo === 'poligonos') return Array.isArray(v) && v.every(function (P) { return Array.isArray(P) && P.length >= 3 && P.every(par); });
    if (c.tipo === 'punto') return typeof v === 'object' && isFinite(v.x) && isFinite(v.y);
    if (c.tipo === 'elipse') return typeof v === 'object' && isFinite(v.x) && isFinite(v.y) && v.rx > 20 && v.ry > 10;
    return false;
  }
  function get(id) { var c = por[id]; if (!c) return undefined; if (valido(c, usuario[id])) return copia(usuario[id]); if (valido(c, base[id])) return copia(base[id]); return original(id); }
  function original(id) { return INICIAL[id] ? INICIAL[id]() : copia(por[id].def); }
  window.Zonas = {
    tramoCerca: tramoCerca, camino: caminoRed, dentro: dentro,
    enAlguna: function (L, x, y) { return L.some(function (P) { return dentro(P, x, y); }); },
    capas: C, capa: function (id) { return por[id]; },
    get: get,
    // guardar lo editado (solo en este navegador)
    set: function (id, v) { if (!por[id] || !valido(por[id], v)) return false; usuario[id] = copia(v); try { localStorage.setItem(CLAVE, JSON.stringify(usuario)); } catch (e) {} return true; },
    reset: function (id) { delete usuario[id]; try { localStorage.setItem(CLAVE, JSON.stringify(usuario)); } catch (e) {} },
    resetTodo: function () { usuario = {}; try { localStorage.removeItem(CLAVE); } catch (e) {} },
    editada: function (id) { return !!usuario[id]; },
    cambios: function () { return Object.keys(usuario).length; },
    // todo el mapa actual (por defecto + base + lo editado), listo para guardarlo como zonas.json
    exportar: function () { var o = {}; C.forEach(function (c) { if (c.vieja) return; var v = get(c.id); if (v) o[c.id] = v; }); return o; },
    extras: function () { return C.filter(function (c) { return c.id.indexOf('extra_') === 0 && get(c.id); }).map(function (c) { return c.id; }); },
    extraLibre: function () { var c = C.filter(function (q) { return q.id.indexOf('extra_') === 0 && !get(q.id); })[0]; return c && c.id; },
    importar: function (o) { var n = 0; Object.keys(o || {}).forEach(function (id) { if (window.Zonas.set(id, o[id])) n++; }); return n; },
    // solo lo que se editó (más pequeño)
    exportarCambios: function () { return copia(usuario); }
  };
})();
