/* Las calles de la ciudad y todo lo que rueda por ellas.
   - La vagoneta de la mina lleva los cristales (a la torre y a los edificios) o la bomba. Se arrastra con clic sostenido y sigue la calle.
   - Los carros averiados se llevan a mano al Taller de Ética; los robots los reparan y salen a circular solos: visitan edificios y los recargan.
   - El carro de frutas reparte la cosecha a los edificios y a la torre.
   Medidas en píxeles de la imagen de fondo (1344 x 756). */
(function () {
  'use strict';
  var AN = 1344, AL = 756, ELEV = Math.sin(50 * Math.PI / 180);
  var capaAtras = null, cvSil = null, cxSil = null, escSil = 1, fondoSil = null, tiras = {}, ciudad = null, capa = null, fx = null, activo = false, ultimo = 0, sinConsejo = true;
  var DIST_VEH = 40, R_OBST = 24, VEL = 320;
  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  function cfg() { return Almacen.estado.config; }
  function pct(v, t) { return (v / t * 100) + '%'; }

  var EDIF = {
    piano: { cx: 270, cy: 275, w: 185, nombre: 'la Escuela de Artes' }, receta: { cx: 525, cy: 646, w: 150, nombre: 'la Casa de las Culturas' },
    robot: { cx: 1065, cy: 292, w: 190, nombre: 'el Invernadero de Ingeniería' }, arbol: { cx: 817, cy: 646, w: 150, nombre: 'el Instituto de Biología' },
    robots: { cx: 1075, cy: 520, w: 200, nombre: 'el Taller de Ética' }, libro: { cx: 270, cy: 524, w: 195, nombre: 'la Facultad de Lenguaje' }
  };
  var CENTRO = { x: 672, y: 400 }, RX = 150, RY = 66;
  // Ya no hay obstáculos fijos: los carros averiados bastan para tapar las vías
  var OBSTACULOS = [];
  var TIPO_OBST = { caja: { ancho: 46, img: 'obs-caja' }, bloque: { ancho: 40, img: 'obs-bloque' }, valla: { ancho: 60, img: 'obs-valla' } };
  // Piezas mecánicas de cada edificio: esperan junto a él hasta que alguien las lleve al Taller
  var INICIO = [{ id: 'naranja', rama: 'robot' }, { id: 'azul', rama: 'piano' }, { id: 'morado', rama: 'receta', f: 0.6 }, { id: 'verde', rama: 'arbol', f: 0.05 }, { id: 'rojo', rama: 'libro' }];


  var red = { n: [], ady: [], ramas: {}, fin: {}, inicio: 0, pad: 0, anillo: [] }, SALIDAS = [];
  var veh = {}, obst = {}, car = null, ctl = null;

  /* ---------- red de vías ---------- */
  function nodo(x, y) { red.n.push({ x: x, y: y }); red.ady.push([]); return red.n.length - 1; }
  function enlazar(a, b) { red.ady[a].push(b); red.ady[b].push(a); }
  function dist(a, b) { return Math.hypot(red.n[a].x - red.n[b].x, red.n[a].y - red.n[b].y); }
  // redondea las esquinas de una calle (corte de esquinas de Chaikin) conservando los extremos
  function suavizar(pts, pasadas) {
    for (var k = 0; k < pasadas; k++) {
      var n = [pts[0]];
      for (var i = 0; i < pts.length - 1; i++) { var a = pts[i], b = pts[i + 1]; n.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]); n.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); }
      n.push(pts[pts.length - 1]); pts = n;
    }
    return pts;
  }
  // une dos nodos de la red con puntos cada 6 px, pasando por `pts`
  function tender(a, b, pts) {
    var ult = a, S = pts, i, j, lista = [a];
    for (i = 1; i < S.length; i++) {
      var p = S[i - 1], q = S[i], d = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.max(1, Math.round(d / 6)), final = i === S.length - 1;
      for (j = 1; j <= k; j++) { var n = final && j === k ? b : nodo(p[0] + (q[0] - p[0]) * j / k, p[1] + (q[1] - p[1]) * j / k); if (n !== ult && red.ady[ult].indexOf(n) < 0) enlazar(ult, n); ult = n; lista.push(n); }
    }
    return lista;
  }
  /* La red sale del mapa de calles del editor (Zonas 'redCarros'): puntos y tramos. Los puntos 'r' se pegan a la rotonda y los 's' son salidas,
     por donde los carros se van (se desvanecen) y vuelven a entrar. Las paradas de los edificios y de la mina se unen al nodo más cercano. */
  function construirRed() {
    var an = Zonas.get('anillo'); CENTRO = { x: an.x, y: an.y }; RX = an.rx; RY = an.ry;
    for (var g = 0; g < 360; g++) {
      var r = g * Math.PI / 180;
      red.anillo.push(nodo(CENTRO.x + RX * Math.cos(r), CENTRO.y + RY * Math.sin(r)));
      if (g) enlazar(red.anillo[g - 1], red.anillo[g]);
    }
    enlazar(red.anillo[359], red.anillo[0]);
    var R = Zonas.get('redCarros'), ady = R.n.map(function () { return []; }), de = {}, usado = {};
    R.e.forEach(function (e, i) { if (e[0] === e[1]) return; ady[e[0]].push([e[1], i]); ady[e[1]].push([e[0], i]); });
    function clave(i) { return ady[i].length !== 2 || !!R.n[i][2]; }
    function nod(i) {
      if (de[i] !== undefined) return de[i]; var q = R.n[i];
      if (q[2] === 'r') { var m = 0, md = 1e9; for (var k = 0; k < 360; k++) { var d = Math.hypot(red.n[k].x - q[0], red.n[k].y - q[1]); if (d < md) { md = d; m = k; } } return (de[i] = m); }
      de[i] = nodo(q[0], q[1]); if (q[2] === 's') SALIDAS.push(de[i]); return de[i];
    }
    function tramo(i, v) {   // recorre la calle desde un cruce hasta el siguiente
      if (usado[v[1]]) return; usado[v[1]] = 1; var ini = nod(i), pts = [[red.n[ini].x, red.n[ini].y]], ant = v[1], u = v[0];
      while (!clave(u) && u !== i) { pts.push([R.n[u][0], R.n[u][1]]); var s = ady[u][0][1] === ant ? ady[u][1] : ady[u][0]; if (usado[s[1]]) break; usado[s[1]] = 1; ant = s[1]; u = s[0]; }
      var fin = nod(u); pts.push([red.n[fin].x, red.n[fin].y]); tender(ini, fin, suavizar(pts, 2));
    }
    R.n.forEach(function (q, i) { if (clave(i)) ady[i].forEach(function (v) { tramo(i, v); }); });
    R.n.forEach(function (q, i) { ady[i].forEach(function (v) { if (!usado[v[1]]) tramo(i, v); }); });   // calles en círculo, sin cruces
    // paradas
    function parada(id, z) { var n = nodoCerca(z.x, z.y); red.ramas[id] = { nodos: [n], fin: n }; return n; }
    Object.keys(EDIF).forEach(function (id) { red.fin[parada(id, Zonas.get('parada_' + id))] = id; });
    red.pad = parada('cima', Zonas.get('sitioDesarme')); parada('mina', Zonas.get('minaCarga'));
    var pr = bfs(red.anillo[270], new Uint8Array(red.n.length)); if (pr[red.pad] !== undefined) red.ramas.cima.nodos = trazarCamino(pr, red.anillo[270], red.pad);
    red.inicio = window.__sinMina ? nodoCerca(410, 474) : red.ramas.mina.fin;   // el juego empieza en la mina
    // salida más cercana al Taller (por ahí se va el carro de frutas)
    var pt = bfsDir(red.ramas.robots.fin), ml = 1e9; SAL_E = null;
    SALIDAS.forEach(function (s) { if (pt[s] === undefined) return; var l = largoCamino(trazarCamino(pt, red.ramas.robots.fin, s), red.ramas.robots.fin); if (l < ml) { ml = l; SAL_E = s; } });
    // calles de paso: las que no son callejones sin salida (los carros las recorren al azar)
    var gr = red.ady.map(function (a) { return a.length; }), cola = []; gr.forEach(function (n, i) { if (n === 1 && SALIDAS.indexOf(i) < 0) cola.push(i); });
    while (cola.length) { var x = cola.pop(); gr[x] = 0; red.ady[x].forEach(function (w) { if (gr[w] > 0 && --gr[w] === 1 && SALIDAS.indexOf(w) < 0) cola.push(w); }); }
    red.paseo = []; gr.forEach(function (n, i) { if (n >= 2 && i >= 360) red.paseo.push(i); });
    // el jugador puede usar todas las calles que estén dentro de los límites
    var L = Zonas.get('limites'); red.soloAuto = {}; red.n.forEach(function (q, i) { if (!Zonas.enAlguna(L, q.x, q.y)) red.soloAuto[i] = 1; });
    red.esSalida = {}; SALIDAS.forEach(function (s) { red.esSalida[s] = 1; });
  }
  function nodoCerca(x, y) { var m = 0, md = 1e9; red.n.forEach(function (p, i) { var d = Math.hypot(p.x - x, p.y - y); if (d < md) { md = d; m = i; } }); return m; }
  function frameDe(dx, dy) { var ang = Math.atan2(-dy / ELEV, dx) * 180 / Math.PI; return Math.round(((ang % 360) + 360) % 360 / 15) % 24; }
  // rumbo de la calle en un nodo: el par de vecinos más opuestos
  function rumboNodo(n) {
    var v = red.ady[n], p = red.n[n], mejor = null, md = 9;
    if (v.length < 2) return 0;
    for (var i = 0; i < v.length; i++) for (var j = i + 1; j < v.length; j++) {
      var a = red.n[v[i]], b = red.n[v[j]], c = ((a.x - p.x) * (b.x - p.x) + (a.y - p.y) * (b.y - p.y)) / (Math.hypot(a.x - p.x, a.y - p.y) * Math.hypot(b.x - p.x, b.y - p.y) || 1);
      if (c < md) { md = c; mejor = [a, b]; }
    }
    return frameCar(mejor[1].x - mejor[0].x, mejor[1].y - mejor[0].y);
  }
  function aBase(e) { var r = ciudad.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * AN, y: (e.clientY - r.top) / r.height * AL }; }
  // los carros tienen 48 vistas (una cada 7,5°); lo que falta entre vista y vista se completa girando el dibujo unos pocos grados: sin saltos ni desvanecidos
  var NF = 48, GF = 360 / NF;
  function frameCar(dx, dy) { var ang = Math.atan2(-dy / ELEV, dx) * 180 / Math.PI; return Math.round(((ang % 360) + 360) % 360 / GF) % NF; }
  function ponerFrame(v, f) { v.frame = f; v.el.style.backgroundPosition = (f / (NF - 1) * 100) + '% 0'; v.el.style.rotate = ''; }

  /* ---------- vehículos (todos circulan por las vías) ---------- */
  function crearVehiculo(id, tipo, n, danado) {
    var el = document.createElement('div');
    el.className = 'car-obj coche' + (tipo === 'principal' ? ' principal' : ''); el.setAttribute('data-id', id); var an = tipo === 'principal' ? 62 : 74; el.style.width = pct(an, AN);
    el.setAttribute('aria-label', tipo === 'principal' ? 'Carro de mina con cristal: arrástralo por las vías hasta cada edificio' : 'Pieza mecánica: arrástrala por la calle hasta el Taller de Ética de las Máquinas');
    capa.appendChild(el);
    var hit = document.createElement('div'); hit.className = 'car-hit'; hit.setAttribute('data-id', id); capa.appendChild(hit);
    var v = { hit: hit, id: id, tipo: tipo, n: n, sig: null, rec: 0, dist: 0, x: red.n[n].x, y: red.n[n].y, ang: null, el: el, puntero: null, camino: [], fijo: false, roto: false, frame: -1, spr: '', ancho: an };
    veh[id] = v;
    v.reparado = !danado; if (danado && tipo !== 'principal') { el.classList.add('averiado'); el.classList.toggle('gastada', (taller().hechas || []).indexOf(id) >= 0); }
    if (tipo !== 'principal') { v.spr = danado ? ((taller().hechas || []).indexOf(id) >= 0 ? 'maquina-' + id : 'pieza-' + id) : (id === 'dorado' ? 'coche-dorado' : 'maquina-' + id); el.style.backgroundImage = 'url(assets/ciudad/' + v.spr + '.webp)'; }
    ponerFrame(v, rumboNodo(n)); v.ang = v.frame * GF; posV(v, 0);
    hit.addEventListener('pointerdown', function (e) { empezar(e, v); });
    return v;
  }
  function refrescarSprite() {
    var b = H().bomba, con = b === 'cargada' || b === 'descontrolada', tipo = window.Mina && Mina.tipo(), carga = window.Mina ? Mina.carga() : 3;
    var spr = con ? (tipo ? 'carrito-vacio' : 'coche-bomba') : (carga > 0 ? 'carrito' : 'carrito-vacio');
    if (!car.bt) { car.bt = document.createElement('img'); car.bt.className = 'bt'; car.bt.alt = ''; car.bt.hidden = true; car.el.appendChild(car.bt); car.cg = document.createElement('b'); car.cg.className = 'carga'; car.el.appendChild(car.cg); }
    // el gran cristal de la torre viaja encima de la vagoneta: al comienzo se va armando con los 3 pedazos
    var gr = H().blanco === 'carro' || H().patrimonio === 'carro' ? 'blanco' : (!H().creados && carga > 0 && window.Mina && !Mina.libre() ? 'azul' : null); car.bt.hidden = !(con && tipo) && !gr; car.bt.classList.toggle('grande', !!gr && !con); car.bt.style.setProperty('--k', gr === 'azul' ? (0.45 + 0.183 * carga).toFixed(2) : 1); if (con && tipo) car.bt.src = 'assets/ciudad/bomba-' + tipo + '.webp'; else if (gr) { car.bt.src = 'assets/ciudad/cristal-grande-' + gr + '.webp'; spr = 'carrito-vacio'; }   // la bomba que salió de la mina viaja sobre la vagoneta
    car.cg.hidden = con || !!gr || !window.Mina || Mina.libre() || carga <= 0; car.cg.textContent = '💎' + carga;
    if (car.spr !== spr) { car.spr = spr; car.el.style.backgroundImage = 'url(assets/ciudad/' + spr + '.webp)'; ponerFrame(car, Math.round(((car.ang || 0) % 360 + 360) % 360 / GF) % NF); }
  }
  function posV(v, dt) {
    if (v.dentro && v.slot !== null && v.slot !== undefined) return;   // en el patio del taller cada carro se queda en su lugar
    var a = red.n[v.n], x = a.x, y = a.y, obj = null;
    if (v.sig !== null) {
      var b = red.n[v.sig], k = v.dist ? v.rec / v.dist : 0; x = a.x + (b.x - a.x) * k; y = a.y + (b.y - a.y) * k;
      obj = Math.atan2(-(b.y - a.y) / ELEV, b.x - a.x) * 180 / Math.PI;
    }
    if (obj !== null) { if (v.ang === null || !dt) v.ang = obj; else { var d = ((obj - v.ang + 540) % 360) - 180; v.ang += d * Math.min(1, dt * 9); } }
    var fr = (((v.ang || 0) % 360) + 360) % 360 / GF, f = Math.round(fr) % NF, resto = (fr - Math.round(fr)) * GF;
    if (f !== v.frame) ponerFrame(v, f);
    var gr = Math.round(-resto * 0.75 * 4) / 4; if (v.gr !== gr) { v.gr = gr; v.el.style.rotate = gr ? gr + 'deg' : ''; }
    if (v.auto) { var hd = dirV(v), tx = -hd.y * LANE, ty = hd.x * LANE * 0.8; if (v.lx === undefined || !dt) { v.lx = tx; v.ly = ty; } else { v.lx += (tx - v.lx) * Math.min(1, dt * 6); v.ly += (ty - v.ly) * Math.min(1, dt * 6); } x += v.lx; y += v.ly; }
    if (!v.auto && !v.varOff && v.tipo === 'coche' && !v.reparado && !v.dentro && v !== ctl) { var hv = dirV(v); v.varOff = { x: -hv.y * 30, y: hv.x * 24 }; }   // un averiado siempre queda en la orilla
    var ox = !v.auto && v.varOff ? v.varOff.x : 0, oy = !v.auto && v.varOff ? v.varOff.y : 0;
    if (v.ox === undefined || !dt) { v.ox = ox; v.oy = oy; } else { v.ox += (ox - v.ox) * Math.min(1, dt * 5); v.oy += (oy - v.oy) * Math.min(1, dt * 5); }
    x += v.ox; y += v.oy;
    v.x = x; v.y = y; v.el.style.left = pct(x, AN); v.el.style.top = pct(y, AL); v.hit.style.left = pct(x, AN); v.hit.style.top = pct(y, AL);
  }
  // nodos que este vehículo no puede pisar: junto a obstáculos fijos o a otros carros
  function bloqueadosPara(v) {
    var bl = new Uint8Array(red.n.length), fijos = Object.keys(obst).map(function (k) { return obst[k]; }).filter(function (o) { return !o.roto; });
    var otros = Object.keys(veh).map(function (k) { return veh[k]; }).filter(function (o) { return false; });   // ningún carro cierra una vía: los que circulan ceden el paso y los averiados esperan en la orilla
    for (var i = 0; i < red.n.length; i++) {
      var p = red.n[i], b = !!(red.soloAuto && red.soloAuto[i]), k;
      for (k = 0; k < fijos.length && !b; k++) if (Math.hypot(p.x - fijos[k].x, p.y - fijos[k].y) < R_OBST) b = true;
      for (k = 0; k < otros.length && !b; k++) { if (Math.hypot(p.x - otros[k].x, p.y - otros[k].y) < (otros[k].varOff ? 20 : DIST_VEH)) b = true; }   // un carro averiado en el arcén no cierra la vía: se puede pasar a su lado
      bl[i] = b ? 1 : 0;
    }
    return bl;
  }
  // El puntero tira del FRENTE del carro: el carro avanza hasta que su frente llega al puntero (no su centro),
  // así no vibra al estar el puntero sobre él. Se planea desde el tramo en el que ya va, y puede dar marcha atrás.
  var FRENTE = 21;
  function bfs(origen, bl) {
    var prev = {}, cola = [origen]; prev[origen] = -1;
    while (cola.length) { var u = cola.shift(); for (var i = 0; i < red.ady[u].length; i++) { var w = red.ady[u][i]; if (prev[w] === undefined && !bl[w]) { prev[w] = u; cola.push(w); } } }
    return prev;
  }
  function trazarCamino(prev, origen, destino) { var c = [], k = destino; while (k !== origen) { c.unshift(k); k = prev[k]; } return c; }
  function largoCamino(c, desde) { var d = 0, p = desde; c.forEach(function (n) { d += dist(p, n); p = n; }); return d; }
  var extremos = null;
  function esExtremo(n) {
    if (!extremos) { extremos = {}; Object.keys(red.ramas).forEach(function (k) { extremos[red.ramas[k].fin] = 1; }); red.ady.forEach(function (a, i) { if (a.length === 1) extremos[i] = 1; }); }
    return !!extremos[n];
  }
  function planear(v, destino, radio, sinFrente) {
    v.camino = [];
    var p = destino || v.puntero; if (!p) return;
    // apuntar a la plaza o a la torre también vale: el carro va al punto de la rotonda más cercano
    var plaza = !destino && Math.hypot((p.x - CENTRO.x) / RX, (p.y - CENTRO.y) / RY) < 1; if (!destino && !plaza && Math.abs(p.x - CENTRO.x) < 70 && p.y > 150 && p.y < CENTRO.y) plaza = true;
    var bl = bloqueadosPara(v), a = v.n, b = v.sig, medio = b !== null;
    var pa = bfs(a, bl), pb = medio ? bfs(b, bl) : null, mejor = null, md = 1e9;
    function evalua(prev) { for (var k in prev) { var i = +k, d = Math.pow(red.n[i].x - p.x, 2) + Math.pow(red.n[i].y - p.y, 2); if (d < md) { md = d; mejor = i; } } }
    evalua(pa); if (medio) evalua(pb);
    var lim = radio || (plaza ? 260 : 75); if (mejor === null || md > lim * lim) return;
    var cam;
    if (!medio) cam = trazarCamino(pa, a, mejor);
    else {
      var enB = pb[mejor] !== undefined ? trazarCamino(pb, b, mejor) : null, enA = pa[mejor] !== undefined ? trazarCamino(pa, a, mejor) : null;
      var lenB = enB ? (v.dist - v.rec) + largoCamino(enB, b) : 1e9, lenA = enA ? v.rec + largoCamino(enA, a) : 1e9;
      if (enA && enA[0] !== b && lenA + 10 < lenB) { v.n = b; v.sig = a; v.rec = v.dist - v.rec; cam = enA; }     // marcha atrás
      else cam = enB || [];
    }
    // el frente llega al puntero: se recorta la última parte, salvo en los extremos de las calles (edificios, bahías, carretera de arriba)
    if (!sinFrente && cam.length && !esExtremo(mejor)) {
      var rec = 0, i = cam.length - 1;
      while (i > 0 && rec < FRENTE) { rec += dist(cam[i], cam[i - 1]); i--; }
      cam = rec >= FRENTE ? cam.slice(0, i + 1) : [];
    }
    v.camino = cam;
  }
  function conBomba() { var b = H().bomba; return b === 'cargada' || b === 'descontrolada'; }
  function moverV(v, dt) {
    if ((v.fijo && !v.remolque) || v.roto) return;
    // la vagoneta con una bomba pesa muchísimo: arrastrarla es lento
    // al llevarlo a mano arranca suave
    if (v === ctl) v.ritmo = v.camino.length || v.sig !== null ? Math.min(1, (v.ritmo || 0) + dt * 3.5) : 0;
    var m = (v.remolque || (v === car && conBomba() ? 74 : VEL)) * dt * (v === ctl ? 0.25 + 0.75 * v.ritmo : 1), guardia = 40;
    while (m > 0 && guardia-- > 0) {
      if (v.sig === null) {
        if (!v.camino.length) break;
        var s = v.camino.shift(), bl = v.remolque ? [] : bloqueadosPara(v);
        if (bl[s]) { v.camino = []; break; }
        v.sig = s; v.dist = dist(v.n, s); v.rec = 0;
      }
      var falta = v.dist - v.rec;
      if (m >= falta) { m -= falta; v.n = v.sig; v.sig = null; llegar(v); if (v.fijo) break; }
      else { v.rec += m; m = 0; }
    }
    posV(v, dt);
  }
  function guardarPos(v) { var h = H(); h.pos = h.pos || {}; h.pos[v.id] = [Math.round(red.n[v.n].x), Math.round(red.n[v.n].y)]; Almacen.guardar(); }
  function llegar(v) {
    if (v.remolque) { if (!v.camino.length) { v.remolque = 0; guardarPos(v); var fr = v.alRemolcar; v.alRemolcar = null; if (fr) fr(); } return; }
    if (v !== car && !v.reparado && !v.auto && v.n === red.ramas.robots.fin) { if (window.Ciudad && !Ciudad.creada('robots')) { fx.melo('Aquí todavía no hay ningún taller: solo una plaza vacía.'); guardarPos(v); return; } entrarTaller(v); return; }
    if (!v.camino.length) guardarPos(v);
    if (v !== car) return;
    if (v.n === red.ramas.mina.fin && window.Mina) Mina.pintar();
    if ((H().patrimonio === 'carro' || H().blanco === 'carro') && Math.hypot(red.n[v.n].x - red.n[red.pad].x, red.n[v.n].y - red.n[red.pad].y) < 26 && window.Retos2) Retos2.museo();
    var h = H(), ed = red.fin[v.n];
    if (window.Mina && Math.hypot((red.n[v.n].x - CENTRO.x) / RX, (red.n[v.n].y - CENTRO.y) / RY) < 1.32) Mina.enAnillo();   // basta con acercarse a la plaza de la torre
    if (ed && window.Mina) Mina.enEdificio(ed);
    if (h.bomba === 'cargada' && v.n === red.ramas.robots.fin && window.Bomba) Bomba.llegada();
  }

  /* ---------- arrastrar: el carro sigue la calle hacia el puntero ---------- */
  function empezar(e, v) {
    if (ctl || v.fijo || v.roto) return;
    if (v.auto && !v.loco) { e.preventDefault(); llamar(v); return; }
    if (v.loco) { v.loco = false; v.auto = null; v.camino = []; v.sig = v.sig; v.hit.style.pointerEvents = ''; fx.melo('¡Tienes el control! Llévalo por la calle a un lugar vacío, lejos de los edificios.'); }
    e.preventDefault(); ctl = v; ctl.toque = [e.clientX, e.clientY]; v.haciaTorre = false; v.camino = []; v.puntero = null; ctl.movido = false; v.ritmo = 0; v.el.classList.add('lleva'); v.hit.classList.add('lleva');
    try { v.hit.setPointerCapture(e.pointerId); } catch (er) {}
  }
  /* Lleva un vehículo a donde le toca ahora, sin arrastrar: la vagoneta vacía va a la mina; con cristal, a la torre o al edificio que lo necesita;
     con bomba, al taller; un carro averiado, al taller. */
  function enviar(id) {
    var v = veh[id]; if (!v || v.roto || v.fijo || v.auto && !v.loco) return false; if (v.loco) { v.loco = false; v.auto = null; } var h = H(), d = null; v.haciaTorre = false;
    if (v !== car) d = red.n[red.ramas.robots.fin];
    else if (conBomba()) d = Almacen.estado.actividades.robots.estrellas >= 3 ? red.n[red.ramas.robots.fin] : red.n[red.pad];
    else if (h.patrimonio === 'carro') d = red.n[red.pad];
    else if (window.Mina && (Mina.carga() > 0 || h.blanco === 'carro')) { var m = Mina.M(); if (!Ciudad.creada() || h.blanco === 'carro') { d = { x: CENTRO.x, y: CENTRO.y + RY }; v.haciaTorre = true; } else { var f = Object.keys(EDIF).filter(function (i) { return h.energizados.indexOf(i) < 0; }).sort(function (a, b) { return Math.hypot(EDIF[a].cx - v.x, EDIF[a].cy - v.y) - Math.hypot(EDIF[b].cx - v.x, EDIF[b].cy - v.y); })[0]; if (f) d = red.n[red.ramas[f].fin]; } }
    else d = red.n[red.ramas.mina.fin];
    if (!d) return false; if (Math.hypot(v.x - d.x, v.y - d.y) < 30) return true; v.varOff = null; planear(v, { x: d.x, y: d.y }, 400, true); if (!v.camino.length) { fx.melo('Hay un carro en medio. Muévelo primero.'); return false; } return true;
  }
  function mueve(e) {
    if (!ctl) return;
    if (!ctl.movido) { if (Math.hypot(e.clientX - ctl.toque[0], e.clientY - ctl.toque[1]) < 5) return; ctl.movido = true; ctl.varOff = null; }
    ctl.puntero = aBase(e); planear(ctl);
  }
  // tocar sin mover un carro averiado (o la vagoneta) dice qué hacer y señala adónde
  function explica(v) { if (window.Saber) Saber.quitar(); v.el.classList.remove('sacude'); void v.el.offsetWidth; v.el.classList.add('sacude'); var E1 = EDIF.robots; if (v !== car && !v.reparado) { if (Ciudad.creada('robots')) { fx.melo((taller().hechas || []).indexOf(v.id) >= 0 ? Nom(v.id) + ' se averió. Arrástrala hasta el Taller de Ética.' : 'Una pieza mecánica de ' + CORTO[ORIGEN[v.id]] + '. Arrástrala por la calle hasta el Taller de Ética.'); Salud.senala(E1.cx, E1.cy, 190); } else fx.melo('Una pieza mecánica. Todavía no hay taller donde llevarla.'); } else if (v === car && !conBomba() && !(window.Mina && Mina.enInicio())) { if (window.Mina && Mina.carga() > 0) fx.melo('Lleva cristal. Arrástrala por la calle hasta la torre o un edificio.'); else { fx.melo('La vagoneta trae cristal. Arrástrala hasta la mina.'); var z = Zonas.get('minaBoton'); Salud.senala(z.x, z.y + 40, 170); } } }
  function suelta(e) { if (!ctl) return; if (e && e.type === 'pointerup' && !ctl.movido && ctl.toque && !(window.Mina && Mina.enInicio())) explica(ctl); if (e && e.type === 'pointerup' && ctl === car && window.Mina && Mina.enInicio() && ctl.toque && Math.hypot(e.clientX - ctl.toque[0], e.clientY - ctl.toque[1]) < 6) { var q0 = ctl.id; ctl.el.classList.remove('lleva'); ctl.hit.classList.remove('lleva'); ctl.puntero = null; ctl = null; enviar(q0); return; }   // en el comienzo, tocar la vagoneta también la hace avanzar
    if (ctl.movido && ctl.tipo === 'coche' && ctl !== car && !ctl.reparado && !ctl.dentro) { var hd0 = dirV(ctl); ctl.varOff = { x: -hd0.y * 30, y: hd0.x * 24 }; } ctl.el.classList.remove('lleva'); ctl.hit.classList.remove('lleva'); ctl.puntero = null; ctl.camino = []; ctl = null; }

  /* ---------- obstáculos fijos ---------- */
  function crearObstaculo(d) {
    var t = TIPO_OBST[d.tipo], p = d.ang !== undefined ? red.n[red.anillo[d.ang]] : { x: d.x, y: d.y };
    var el = document.createElement('div'); el.className = 'car-obj fijo ' + d.tipo; el.setAttribute('data-id', d.id); el.style.width = pct(t.ancho, AN);
    el.innerHTML = '<img alt="" src="assets/ciudad/' + t.img + '.webp">'; el.setAttribute('aria-label', 'Obstáculo fijo sobre la vía'); el.style.left = pct(p.x, AN); el.style.top = pct(p.y, AL);
    capa.appendChild(el); obst[d.id] = { id: d.id, tipo: d.tipo, x: p.x, y: p.y, el: el, roto: false };
  }

  /* ---------- cristales sobre los edificios ---------- */
  var cristales = {};
  // tras un final bueno los edificios conservan su cristal como recuerdo, pero ya no hace nada: brilla menos
  function sinCristales() { return false; }
  function aquietarCristales() { ciudad.classList.add('cristales-quietos'); if (car) refrescarSprite(); Object.keys(cristales).forEach(function (id) { var e = EDIF[id]; fx.onda(e.cx, e.cy - e.w * 0.75, 90, 1.2, '#e8f4ff', 2); }); }
  function mostrarCristal(id, animado) {
    if (cristales[id]) return;
    var e = EDIF[id], el = document.createElement('div');
    el.className = 'cristal-edif' + (animado ? ' nace' : ''); el.setAttribute('data-id', id); el.setAttribute('aria-label', 'Cristal de energía sobre ' + e.nombre);
    el.style.left = pct(e.cx, AN); el.style.top = pct(e.cy + 0.23 * e.w - e.w * 0.98, AL); el.style.width = pct(46, AN);
    capa.appendChild(el); cristales[id] = el;
  }
  function energizar(id) {
    var h = H(); if (h.energizados.indexOf(id) >= 0) return;
    h.energizados.push(id); Almacen.guardar();
    mostrarCristal(id, true);
    var e = EDIF[id], yTop = e.cy + 0.23 * e.w - e.w * 0.98;
    fx.estallido(e.cx, yTop, '#7ff5ff', 34); fx.onda(e.cx, e.cy + 0.23 * e.w, 90, 0.9, '#7ff5ff', 3);
    Sonidos.efecto('carga', cfg());
    if (h.energizados.length >= 6) setTimeout(seisListos, 1100);
    else fx.melo('Un cristal en ' + e.nombre + '. Faltan ' + (6 - h.energizados.length) + '.');
  }
  function seisListos() {
    fx.completar('energia', null, { icono: '💎', titulo: '¡Los 6 edificios tienen cristal!', texto: 'Cada edificio tiene su propio cristal: si la torre pierde el suyo, seguirán encendidos. En la mina ya no hace falta nada más. Seguir cavando es decisión tuya…' });
    if (window.Torre) Torre.actualizar();
  }

  /* ---------- detrás de los edificios: se ve solo la silueta resaltada; al seleccionarlo pasa al frente ---------- */
  function rectasEdificios() {
    var cr = ciudad.getBoundingClientRect(), out = [];
    var imgs = document.querySelectorAll('#escena .ficha img, #nucleo img.torre, #nucleo img.cuerpo');
    for (var i = 0; i < imgs.length; i++) {
      var im = imgs[i];
      if (im.closest('#nucleo') && parseFloat(getComputedStyle(im).opacity) < 0.5) continue; if (im.closest('.por-nacer')) continue;
      var r = im.getBoundingClientRect(); if (!r.width) continue;
      out.push({ img: im, x0: (r.left - cr.left) / cr.width * AN, x1: (r.right - cr.left) / cr.width * AN, y0: (r.top - cr.top) / cr.height * AL, y1: (r.bottom - cr.top) / cr.height * AL });
    }
    return out;
  }
  function estaDetras(o, rs) {
    for (var i = 0; i < rs.length; i++) {
      var b = rs[i], h = b.y1 - b.y0, w = b.x1 - b.x0;
      if (o.x > b.x0 + w * 0.04 && o.x < b.x1 - w * 0.04 && o.y > b.y0 + h * 0.12 && o.y < b.y1 - h * 0.15) return true;
    }
    return false;
  }
  function tira(spr) { if (!tiras[spr]) { var i = new Image(); i.src = 'assets/ciudad/' + spr + '.webp'; tiras[spr] = i; } return tiras[spr]; }
  function medirSil() {
    if (!cvSil) return; var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cvSil.width = Math.round((cvSil.clientWidth || 1) * dpr); cvSil.height = Math.round((cvSil.clientHeight || 1) * dpr); escSil = (cvSil.clientWidth || 1) / AN * dpr;
    fondoSil = document.createElement('canvas'); fondoSil.width = cvSil.width; fondoSil.height = cvSil.height;
  }
  function actualizarCapas() {
    if (!cvSil) return;
    var rs = rectasEdificios(), detras = [], todos = Object.keys(veh).map(function (k) { return veh[k]; }).concat(Object.keys(obst).map(function (k) { return obst[k]; }));
    todos.forEach(function (o) {
      if (o.roto) return;
      var atras = o !== ctl && estaDetras(o, rs), destino = atras ? capaAtras : capa;
      if (o.el.parentNode !== destino) destino.appendChild(o.el);
      o.atras = atras; if (atras) detras.push(o);
    });
    cxSil.setTransform(1, 0, 0, 1, 0, 0); cxSil.clearRect(0, 0, cvSil.width, cvSil.height);
    if (!detras.length) return;
    var f = fondoSil.getContext('2d'); f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, fondoSil.width, fondoSil.height);
    detras.forEach(function (o) {
      var tmp = document.createElement('canvas'), A = o.ancho || 62, tw = Math.max(2, Math.round(A * escSil)), tx = tmp.getContext('2d');
      if (o.tipo === 'coche' || o.tipo === 'principal') {
        var im = tira(o.spr); if (!im.complete || !im.naturalWidth) return;
        tmp.width = tmp.height = tw; var fw = im.naturalWidth / NF; tx.drawImage(im, (o.frame || 0) * fw, 0, fw, im.naturalHeight, 0, 0, tw, tw);
        f.globalAlpha = 1; var dx = (o.x - A / 2) * escSil, dy = (o.y - A / 2 - A * 0.11) * escSil;
        tx.globalCompositeOperation = 'source-in'; tx.fillStyle = '#7ff5ff'; tx.fillRect(0, 0, tw, tw); f.drawImage(tmp, dx, dy);
      } else {
        var ie = o.el.querySelector('img'); if (!ie || !ie.complete) return;
        var r = o.el.getBoundingClientRect(), cr = ciudad.getBoundingClientRect(), k = escSil / (cr.width / AN);
        tmp.width = Math.max(2, Math.round(r.width * k)); tmp.height = Math.max(2, Math.round(r.height * k)); tx.drawImage(ie, 0, 0, tmp.width, tmp.height);
        tx.globalCompositeOperation = 'source-in'; tx.fillStyle = '#ffd27a'; tx.fillRect(0, 0, tmp.width, tmp.height);
        f.drawImage(tmp, (r.left - cr.left) * k, (r.top - cr.top) * k);
      }
    });
    // solo se ve donde el edificio los tapa
    f.globalCompositeOperation = 'destination-in';
    var cr2 = ciudad.getBoundingClientRect(), kk = escSil / (cr2.width / AN);
    var mask = document.createElement('canvas'); mask.width = fondoSil.width; mask.height = fondoSil.height; var mx = mask.getContext('2d');
    rs.forEach(function (b) { mx.drawImage(b.img, b.x0 * escSil, b.y0 * escSil, (b.x1 - b.x0) * escSil, (b.y1 - b.y0) * escSil); });
    f.drawImage(mask, 0, 0); f.globalCompositeOperation = 'source-over';
    // contorno luminoso (la silueta engrosada menos la silueta) con un relleno muy tenue
    var ar = document.createElement('canvas'); ar.width = fondoSil.width; ar.height = fondoSil.height; var ax = ar.getContext('2d'), g = Math.max(1.4, 1.8 * escSil);
    [[g, 0], [-g, 0], [0, g], [0, -g], [g, g], [-g, -g], [g, -g], [-g, g]].forEach(function (d) { ax.drawImage(fondoSil, d[0], d[1]); });
    ax.globalCompositeOperation = 'destination-out'; ax.drawImage(fondoSil, 0, 0);
    cxSil.globalAlpha = 0.2; cxSil.drawImage(fondoSil, 0, 0);
    cxSil.shadowColor = '#7ff5ff'; cxSil.shadowBlur = 8 * escSil; cxSil.globalAlpha = 1; cxSil.drawImage(ar, 0, 0); cxSil.shadowBlur = 0; cxSil.globalAlpha = 1;
  }

  /* ---------- tránsito: los carros reparados circulan solos y nunca se tocan ----------
     - Cada uno frena según el hueco que tiene delante (distancia de seguimiento) y acelera con suavidad.
     - La rotonda va en un solo sentido (contra las manecillas) y cada calle tiene un carril por sentido.
     - Los cruces se reservan por turno: entra uno a la vez, y siempre se cede el paso a lo que arrastra la jugadora.
     - Si un carro lleva más de 9 s bloqueado, sale del mapa y vuelve a entrar más tarde por otra vía. */
  var tExp = 0, contRetiros = 0, VA = 64, GAP_A = 40, LANE = 10, reloj = 0, juncs = null, reserva = {}, SAL_E = null;
  // ¿hay algún cruce a menos de r px? (un carro averiado nunca se detiene ahí)
  function cercaDeCruce(v, r) { esUnion(0); for (var k in juncs) if (Math.hypot(red.n[k].x - v.x, red.n[k].y - v.y) < r) return true; return false; }
  function esUnion(n) { if (!juncs) { juncs = {}; for (var i = 0; i < red.n.length; i++) if (red.ady[i].length >= 3) juncs[i] = 1; } return !!juncs[n]; }
  function permitido(u, w) { if (u < 360 && w < 360) return w === (u + 359) % 360; return true; }
  function bfsDir(origen, veto) {
    var prev = {}, cola = [origen]; prev[origen] = -1;
    while (cola.length) { var u = cola.shift(); for (var i = 0; i < red.ady[u].length; i++) { var w = red.ady[u][i]; if (prev[w] === undefined && permitido(u, w) && !(w === veto && u === origen)) { prev[w] = u; cola.push(w); } } }
    return prev;
  }
  function dirV(v) {
    var a = red.n[v.n], b = v.sig !== null ? red.n[v.sig] : (v.auto && v.auto.i < v.auto.ruta.length ? red.n[v.auto.ruta[v.auto.i]] : null);
    if (!b) return v.hd || { x: 1, y: 0 };
    var d = Math.hypot(b.x - a.x, b.y - a.y) || 1; return (v.hd = { x: (b.x - a.x) / d, y: (b.y - a.y) / d });
  }
  function hayAlguien(x, y, r, excepto) {
    return Object.keys(veh).some(function (k) { var o = veh[k]; return o !== excepto && !o.roto && Math.hypot(o.x - x, o.y - y) < r; });
  }
  function rutaHacia(v, destino, desde, veto) { var o = desde === undefined ? v.n : desde, pr = bfsDir(o, veto); if (pr[destino] === undefined) return null; return trazarCamino(pr, o, destino); }
  function nuevaRuta(v, desde, anexar) {
    var a = v.auto, ruta = null, intentos = 0, veto;
    a.salir = false;
    // no se da la vuelta en mitad de la calle: el nuevo camino no puede empezar por donde venía
    if (anexar) { var R0 = a.ruta, u = R0.length; veto = u > 1 ? R0[u - 2] : (v.sig !== null && R0.length ? v.sig : v.n); if (veto === desde) veto = v.n; } else if (desde === undefined && v.sig !== null) { desde = v.sig; veto = v.n; } else veto = v.ante;
    while (!ruta && intentos++ < 10) {
      var r = Math.random(), dest;
      a.salir = false;
      if (a.programa && a.programa.length) { dest = a.programa[0].n; a.salir = false; }
      else if (((r < 0.3 && reloj > a.noSalir) || (intentos > 6 && a.noSalir < 1e8)) && SALIDAS.length) {
        // solo salidas a las que se llega sin darse la vuelta
        var or = desde === undefined ? v.n : desde, al = bfsDir(or, veto), buenas = SALIDAS.filter(function (s) { return al[s] !== undefined && s !== or; }); if (!buenas.length) buenas = SALIDAS;
        dest = buenas[Math.floor(Math.random() * buenas.length)]; a.salir = true;
      }   // sin giros en U: solo rotonda y salidas
      else if (red.paseo.length && r < 0.55) dest = red.paseo[Math.floor(Math.random() * red.paseo.length)];   // pasean por cualquier calle de paso, también las nuevas
      else dest = red.anillo[Math.floor(Math.random() * 360)];
      if (dest === (desde === undefined ? v.n : desde)) { if (a.programa && a.programa.length) { ruta = []; break; } continue; }
      ruta = rutaHacia(v, dest, desde, (a.programa ? intentos < 2 : intentos < 9) ? veto : undefined);
    }
    if (anexar) a.ruta = a.ruta.concat(ruta || []); else { a.ruta = ruta || []; a.i = 0; }
  }
  // velocidad que permite lo que hay delante
  function frenar(v) {
    var vm = (v.auto && v.auto.vmax) || VA, h = dirV(v), vo = vm, k, o;
    for (k in veh) {
      o = veh[k]; if (o === v || o.roto || !o.auto || o === car) continue;   // solo se cede el paso a otro carro que circula: ni la vagoneta ni los averiados frenan el tránsito
      var dx = o.x - v.x, dy = o.y - v.y, d = Math.hypot(dx, dy); if (d > 80 || d < 0.1) continue;
      var delante = dx * h.x + dy * h.y, lat = Math.abs(-dx * h.y + dy * h.x);
      if (delante <= 0 || lat > (o.varOff ? 13 : 20)) continue;
      if (o.auto) { var ho = dirV(o); if (ho.x * h.x + ho.y * h.y < -0.2 && lat > 12) continue; }     // viene de frente por el otro carril (si está en mi carril, hay que frenar)
      vo = Math.min(vo, vm * Math.max(0, Math.min(1, (delante - GAP_A) / 38)));
    }
    return vo;
  }
  function soltarReservas(v, salvo) { for (var k in reserva) if (reserva[k].id === v.id && +k !== salvo && (salvo === -2 || Math.hypot(red.n[k].x - v.x, red.n[k].y - v.y) > 46)) delete reserva[k]; }
  function retirar(v, salida) {
    var a = v.auto; if (v.id === 'frutas') { v.roto = true; v.el.style.display = 'none'; v.hit.style.display = 'none'; soltarReservas(v, -2); a.reaparece = 0; carroF = null; veh.frutas && delete veh.frutas; v.el.remove(); v.hit.remove(); if (window.Obreros) Obreros.repartoTerminado(); return; }
    if (!salida) contRetiros++; v.roto = true; v.el.style.display = 'none'; v.hit.style.display = 'none'; soltarReservas(v, -2);
    if (!salida) fx.humo(v.x, v.y - 8, 0, -10, 10, 1.2);
    a.reaparece = reloj + (salida ? 6 : 3) + Math.random() * 6; a.noSalir = OFICIO[v.id] ? 1e7 : reloj + 25; v.sig = null; a.vel = 0; a.atasco = 0; a.desde = null;
  }
  // en las salidas de la ciudad el carro se aleja y se desvanece (y al entrar aparece poco a poco)
  function desvanecer(v) {
    var o = 1; for (var i = 0; i < SALIDAS.length; i++) { var s = red.n[SALIDAS[i]], d = Math.hypot(v.x - s.x, v.y - s.y); if (d < 46) o = Math.min(o, Math.max(0, (d - 6) / 40)); }
    o = Math.round(o * 20) / 20; if (v.op !== o) { v.op = o; v.el.style.opacity = o === 1 ? '' : o; }
  }
  function aparecer(v) {
    var a = v.auto, nodo = a.desde !== null && a.desde !== undefined ? a.desde : (SALIDAS.length ? SALIDAS[Math.floor(Math.random() * SALIDAS.length)] : red.ramas.robots.fin);
    if (hayAlguien(red.n[nodo].x, red.n[nodo].y, 70, v)) { a.reaparece = reloj + 1; return; }
    v.n = nodo; v.sig = null; v.rec = 0; v.roto = false; v.taller = false; a.vel = VA * 0.6; a.atasco = 0; a.reaparece = 0; a.desde = null;
    emblema(v); v.el.style.display = ''; v.el.classList.remove('entra', 'tfade'); v.hit.style.display = ''; v.hit.style.pointerEvents = (v.reparado || v.id === 'dorado') && v.id !== 'frutas' ? 'auto' : 'none'; v.hit.classList.toggle('llamable', v.hit.style.pointerEvents === 'auto');
    capa.appendChild(v.el); nuevaRuta(v);
    if (a.ruta.length) { var p = red.n[v.n], b = red.n[a.ruta[0]]; v.ang = Math.atan2(-(b.y - p.y) / ELEV, b.x - p.x) * 180 / Math.PI; v.lx = v.ly = 0; }
    v.ante = undefined; v.x = red.n[nodo].x; v.y = red.n[nodo].y; posV(v, 0); desvanecer(v);
  }
  // primer cruce que hay por delante en la ruta (a menos de 80 px) y la distancia hasta él
  function proximoCruce(v) {
    var a = v.auto, d = 0, p = v.n, k = a.i;
    if (v.sig !== null) { d = v.dist - v.rec; p = v.sig; if (esUnion(p)) return { nodo: p, d: d }; }
    for (; k < a.ruta.length && d < 80; k++) { var w = a.ruta[k]; d += dist(p, w); p = w; if (esUnion(w)) return { nodo: w, d: d }; }
    return null;
  }
  // el carro de frutas llegó a un destino de su programa: hace su acción, espera un momento y sigue
  function llegoPrograma(v) {
    var a = v.auto, t = a.programa[0];
    if (t && v.n === t.n) {
      a.programa.shift(); if (t.accion) t.accion(v); a.pausa = 1.6;
      if (!a.programa.length && OFICIO[v.id]) { a.programa = null; nuevaRuta(v); return; }   // las máquinas se quedan en la ciudad
      if (!a.programa.length) { a.programa = null; a.salir = true; a.ruta = (SAL_E !== null && rutaHacia(v, SAL_E)) || []; a.i = 0; return; }
    }
    nuevaRuta(v);
  }
  function moverAuto(v, dt) {
    var a = v.auto; if (!a) return;
    if (window.Seres && !a.loco) dt *= Math.min(1.6, Seres.impulso(v.x, v.y));   // la luz de los drones acelera a los carros sanos
    if (v.roto) { if (a.reaparece && reloj >= a.reaparece) aparecer(v); return; }
    if (v.tipo === 'coche' && v.id !== 'frutas' && !a.loco && !a.programa) {
      if (v.vidaFin && !window.__sinVida && reloj > v.vidaFin && !esUnion(v.n) && !proximoCruce(v) && !cercaDeCruce(v, 70) && !red.soloAuto[v.n] && (v.op === undefined || v.op === 1)) { varar(v); return; }   // nunca fuera del alcance de quien juega
      if (v.vidaFin && H().corrupcion) v.vidaFin -= dt;   // con el cristal corrupto los carros se desgastan el doble de rápido
      if (v.proxVisita === undefined) v.proxVisita = reloj + 5 + Math.random() * 12;
      if (reloj > v.proxVisita && !a.salir) visitar(v);
    }
    if (a.pausa > 0) { a.pausa -= dt; a.vel = 0; posV(v, dt); return; }
    if (a.loco) { a.tStop = (a.tStop === undefined ? 3 : a.tStop) - dt; if (a.tStop <= 0) { a.tStop = 3 + Math.random() * 4; a.pausa = 1.2 + Math.random() * 1.8; } }
    // la ruta se prolonga por adelantado para ver siempre los cruces próximos
    if (!a.salir && !a.programa) {
      var resto = v.sig !== null ? v.dist - v.rec : 0, pp = v.sig !== null ? v.sig : v.n;
      for (var q = a.i; q < a.ruta.length && resto < 140; q++) { resto += dist(pp, a.ruta[q]); pp = a.ruta[q]; }
      if (resto < 140) nuevaRuta(v, pp, true);
    }
    var vo = frenar(v), cr = proximoCruce(v), nx = cr ? cr.nodo : null;
    if (cr) {
      var dn = cr.d;
      if (dn < 74) {
        var r = reserva[nx], dueno = r && veh[r.id], libre = !r || r.id === v.id || reloj - r.t > 10 || !dueno || dueno.roto || Math.hypot(dueno.x - red.n[nx].x, dueno.y - red.n[nx].y) > 90;
        var ocupado = false;   // un carro parado nunca cierra un cruce
        if (libre && !ocupado) reserva[nx] = { id: v.id, t: reloj };
        else vo = Math.min(vo, ((a.vmax) || VA) * Math.max(0, Math.min(1, (dn - 38) / 32)));
      }
    }
    a.vo = vo; a.nx = nx; soltarReservas(v, nx === null ? -1 : nx);
    a.vel += Math.max(-170 * dt, Math.min((a.vmax ? 140 : 90) * dt, vo - a.vel));
    if (a.vel < 3) a.atasco += dt; else a.atasco = 0;
    if (a.programa && a.programa.length && a.atasco < 25) {   // si hay un carro manual cerca de la parada, no se acerca (no estorba al carro del cristal)
    }
    if (a.atasco > 9 && !a.programa || (a.programa && a.atasco > 25)) {
      if (a.programa) {   // el carro de frutas no espera para siempre: si alguien tapa el camino, salta esa parada
        a.atasco = 0; a.programa.shift();
        if (v.sig !== null) { var tn = v.n; v.n = v.sig; v.sig = tn; v.rec = v.dist - v.rec; }   // da marcha atrás en el tramo
        if (!a.programa.length) { a.programa = null; a.salir = true; a.ruta = (SAL_E !== null && rutaHacia(v, SAL_E)) || []; a.i = 0; } else nuevaRuta(v);
        if (v.sig !== null && a.ruta[0] === v.sig) a.i = 1;
      } else { retirar(v, false); return; }
    }
    var m = a.vel * dt, guardia = 20;
    while (m > 0 && guardia-- > 0) {
      if (v.sig === null) {
        if (a.i >= a.ruta.length) { if (a.programa) { llegoPrograma(v); return; } if (a.salir) { retirar(v, true); return; } nuevaRuta(v); if (!a.ruta.length) break; }
        v.sig = a.ruta[a.i++]; v.dist = dist(v.n, v.sig); v.rec = 0;
      }
      var falta = v.dist - v.rec;
      if (m >= falta) { m -= falta; v.ante = v.n; v.n = v.sig; v.sig = null; } else { v.rec += m; m = 0; }
    }
    posV(v, dt); desvanecer(v);
  }
  /* Vida de los carros: cada uno dura un tiempo AL AZAR (más si hay estrellas en Ingeniería). Al acabarse va solo al taller;
     si los robots están encendidos (estrellas en Ética) lo reparan y vuelve a circular; si son chatarra se queda dentro y hay menos tráfico. */
  function vidaCarro() { return (420 + Math.random() * 360) * (1 + 0.2 * Almacen.estado.actividades.robot.estrellas); }
  // al acabarse su vida el carro se AVERÍA y se queda parado en la calle (en el arcén, sin tapar el tráfico): hay que llevarlo al taller a mano
  function varar(v) {
    var t = taller(), hd = dirV(v);
    v.vidaFin = 0; v.auto = null; v.fijo = false; v.dentro = false; v.roto = false; v.reparado = false; v.camino = [];
    v.varOff = { x: -hd.y * 30, y: hd.x * 24 };
    v.el.classList.add('averiado', 'gastada'); 
    v.hit.style.display = ''; v.hit.style.pointerEvents = ''; soltarReservas(v, -2);
    t.rep = t.rep.filter(function (id) { return id !== v.id; }); t.dentro = t.dentro.filter(function (id) { return id !== v.id; }); guardarPos(v);
    fx.humo(v.x, v.y - 8, 0, -10, 10, 1.4); Sonidos.efecto('error', cfg()); Almacen.guardar(); actualizarContador();
    if (!avisoVejez) { avisoVejez = true; fx.melo(Nom(v.id) + ' se averió. Llévala al Taller para que vuelva a trabajar.'); }
  }
  /* Los robots convierten cada pieza en una máquina especializada (idea de la persona usuaria, 30-dic):
       naranja · Ingeniería → Sembradora: lleva la caja de semillas al campo y siembra sin perder ninguna
       azul · Artes → Cañón sonoro: al tocarlo destruye un meteoro cercano, también los veloces
       morado · Cultura → Reparadora: devuelve niveles perdidos, tapa agujeros y levanta la torre
       verde · Biología → Cisterna: riega el campo y devuelve el verde a la tierra quemada
       rojo · Lenguaje → Exploradora: recoge fragmentos de meteoro, y si no hay, observa y toma notas (Estudio)
     El carro de los fundadores es el gran repartidor de comida. */
  var OFICIO = { naranja: 'siembra', azul: 'canon', verde: 'riego', rojo: 'explora', morado: 'reparar', dorado: 'comida' }, EMB = { comida: '🍎', riego: '💧', explora: '🔎', reparar: '🔨', siembra: '🌱', canon: '🎺' };
  var NOMOF = { comida: 'repartir comida', riego: 'regar el campo y devolver el verde', explora: 'recoger y estudiar meteoros', reparar: 'reparar la ciudad', siembra: 'sembrar el campo', canon: 'destruir meteoros con su sonido' };
  var NOMBRE = { naranja: 'la Sembradora', azul: 'el Cañón sonoro', verde: 'la Cisterna', rojo: 'la Exploradora', morado: 'la Reparadora', dorado: 'el carro de los fundadores', frutas: 'el carro de reparto' };
  function Nom(id) { var n = NOMBRE[id] || 'la máquina'; return n.charAt(0).toUpperCase() + n.slice(1); }
  var visitaHasta = {}, POR_VIAJE = 4;
  function destreza() { return window.Salud && Salud.destreza ? Salud.destreza() : 1; }
  function destinos() { return Object.keys(EDIF).filter(function (id) { return window.Energia && Energia.comida(id) < Energia.MAX && (H().destruidos || []).indexOf(id) < 0 && (visitaHasta[id] || 0) < reloj; }).sort(function (p, q) { var a = Almacen.niveles(p) >= 3 ? 0 : 1, b = Almacen.niveles(q) >= 3 ? 0 : 1; return a - b || Energia.comida(p) - Energia.comida(q) || Almacen.niveles(p) - Almacen.niveles(q); }); }
  function paradaComida(q, oro) { return { n: red.ramas[q].fin, accion: function () { visitaHasta[q] = reloj + 6; var k = Energia.llevar(q, (oro ? 3 : 1) * (window.Luces && Luces.hay('puentes') ? 2 : 1), oro ? '🏛️' : '🚗'); if (k && oro) { var e = EDIF[q]; fx.estallido(e.cx, e.cy - 10, '#ffd98a', 26); Sonidos.efecto('carga', cfg()); } } }; }
  // el trabajo que le toca a este carro ahora: [{n, accion}] y a dónde va; null si no hay nada que hacer
  function tarea(v) {
    var of = OFICIO[v.id] || 'comida', oro = v.id === 'dorado', g;
    if (of === 'explora') {
      if (window.Defensa && (g = Defensa.cercano(v.x, v.y))) return { que: 'va por un fragmento de meteoro', L: [{ n: nodoCerca(g.x, g.y), accion: function () { Defensa.recoger(g); } }] };
      var ids = Object.keys(EDIF), e = ids[Math.floor(Math.random() * ids.length)]; return { que: 'sale a observar y tomar notas', poco: true, L: [{ n: red.ramas[e].fin, accion: function (w) { var h = H(); h.mejoras = Math.min(60, (h.mejoras || 0) + 2); Almacen.guardar(); sube(w.x, w.y - 30, '📖'); } }] };
    }
    if (of === 'reparar') {
      if ((g = Almacen.golpeados()[0]) && red.ramas[g]) return { que: 'va a reparar ' + CORTO[g], L: [{ n: red.ramas[g].fin, accion: function () { if (!Almacen.recuperar(g, 1)) return; Energia.pintar(); Energia.brillo(g); if (window.Ciudad) Ciudad.actualizar(); if (window.Salud) Salud.actualizar(); var e = EDIF[g]; fx.estallido(e.cx, e.cy - 20, '#e0b0ff', 34); Sonidos.efecto('carga', cfg()); sube(e.cx, e.cy - 30, '🔨 +1 nivel'); } }] };
      if (window.Meteoros && (g = Meteoros.cercano(v.x, v.y))) return { que: 'va a tapar un agujero', L: [{ n: nodoCerca(g.x, g.y), accion: function () { Meteoros.tapar(g); fx.estallido(g.x, g.y, '#d8c9a8', 22); } }] };
      if (Esperanza.valor() < 100) return { que: 'va a reparar la torre', L: [{ n: red.anillo[90], accion: function () { Esperanza.sube(6); fx.estallido(672, 420, '#e0b0ff', 26); Sonidos.efecto('carga', cfg()); } }] };
    }
    if (of === 'riego') {
      var m = H().mapaBomba, seco = window.Cosecha && Cosecha.vivas() > Cosecha.maduras(); if (m && (!seco || Math.random() < 0.5)) { var p = puntoAlAzar(); return { que: 'va a regar la tierra quemada', L: [{ n: nodoCerca(p[0], p[1]), accion: function (w) { for (var i = 0; i < 14; i++) fx.particula(w.x + (Math.random() - 0.5) * 120, w.y + (Math.random() - 0.5) * 70, 0, 26, '#8fe8ff', 1, 2.2); Bomba.curar(0.05); sube(w.x, w.y - 30, '🌿'); } }] }; }
      if (window.Cosecha && red.ramas.robot && (seco || (H().suelo || 0) < 20)) return { que: 'va a regar el campo', L: [{ n: red.ramas.robot.fin, accion: function () { Cosecha.regar(); Salud.abona(); } }] };
    }
    if (of === 'siembra' && window.Cosecha && Cosecha.cajaLista()) return { que: 'va por la caja de semillas', L: [{ n: nodoCerca(616, 604), accion: function (w) { w.semillas = Cosecha.tomarCaja(); if (w.semillas) sube(w.x, w.y - 30, '🌱'); } }, { n: red.ramas.robot.fin, accion: function (w) { if (w.semillas) { Cosecha.sembrarMaquina(w.semillas, w.x, w.y); w.semillas = null; } } }] };
    if (of !== 'comida' || !window.Energia || !Energia.granero()) return null; var ids2 = destinos().filter(function (id) { return red.ramas[id]; }); if (!ids2.length) return null; ids2 = oro ? ids2.slice(0, POR_VIAJE) : [ids2[0]]; ids2.forEach(function (q, k) { visitaHasta[q] = reloj + 60 + k * 25; });
    return { que: 'sale a repartir: ' + ids2.map(function (q) { return CORTO[q]; }).join(', '), L: ids2.map(function (q) { return paradaComida(q, oro); }) };
  }
  function sube(x, y, t) { var s = document.createElement('span'); s.className = 'fruta-sube'; s.textContent = t; s.style.left = pct(x, AN); s.style.top = pct(y, AL); capa.appendChild(s); setTimeout(function () { s.remove(); }, 1500); }
  /* El Cañón sonoro: alcanza a los meteoros que pasan o van a caer cerca. Tras disparar descansa unos segundos. */
  var ALCANCE = 450, tCanon = 0;
  function blanco(v) { if (!window.__meteoros || v.roto) return null; return __meteoros.meteoros().filter(function (m) { return !m.muerto && !m.modoLaser && Math.min(Math.hypot(m.x - v.x, m.y - v.y), Math.hypot(m.tx - v.x, m.ty - v.y)) < ALCANCE; }).sort(function (a, b) { return a.T - a.t - (b.T - b.t); })[0]; }
  function canon(v) {
    if (tCanon > reloj) { fx.melo('El cañón se está recargando.'); return; } var m = blanco(v); if (!m) { fx.onda(v.x, v.y - 10, ALCANCE, 1.1, '#8fd0ff', 2); fx.melo('Destruye los meteoros que caen dentro de este círculo. Tócalo cuando uno se acerque.'); return; }
    tCanon = reloj + 9 / destreza(); Sonidos.efecto('pulso', cfg()); for (var i = 0; i < 3; i++) setTimeout(function () { fx.onda(v.x, v.y - 14, 130, 0.5, '#8fd0ff', 4); }, i * 90); fx.rayoGrueso(v.x, v.y - 14, m.x, m.y, '#8fd0ff'); setTimeout(function () { Meteoros.desviar(m, false); }, 90);
  }
  // ¿el carro de reparto está entrando o va a entrar ahora a la misma calle sin salida?
  function estorba(w) { if (!carroF || !carroF.auto || carroF.roto && !carroF.auto.reaparece) return false; var t = carroF.auto.programa && carroF.auto.programa[0], p = t ? red.n[t.n] : null; return w.L.slice(0, 1).some(function (q) { var d = red.n[q.n]; return p && Math.hypot(d.x - p.x, d.y - p.y) < 90 || Math.hypot(d.x - carroF.x, d.y - carroF.y) < 90 && !carroF.roto; }); }
  function visitar(v) {
    var a = v.auto, llamado = !!v.llamado; v.proxVisita = reloj + (OFICIO[v.id] === 'siembra' ? 16 : (v.id === 'dorado' ? 40 : 32) + Math.random() * 28) / destreza(); if (OFICIO[v.id] === 'canon') return;    // más abajo: solo espera si va a la misma calle que el carro de reparto
    var w = tarea(v); if (!w) { v.llamado = false; return; }
    if (estorba(w)) { v.proxVisita = reloj + 4; if (llamado && !v.aviso) { v.aviso = true; fx.melo(Nom(v.id) + ' espera a que pase el carro de reparto.'); } return; } v.aviso = false;
    var dn = v.sig !== null ? v.sig : v.n; if (!rutaHacia(v, w.L[0].n, dn, v.sig !== null ? v.n : v.ante)) { v.proxVisita = reloj + (llamado ? 1 : 5); return; }   // tendría que darse la vuelta en plena calle: espera
    v.llamado = false; if (llamado) fx.melo(Nom(v.id) + ' ' + w.que + '.'); a.programa = w.L; a.salir = false; nuevaRuta(v);
  }
  var ORIGEN = { naranja: 'robot', azul: 'piano', morado: 'receta', verde: 'arbol', rojo: 'libro' };
  var CORTO = { piano: 'Artes', receta: 'Cultura', robot: 'Ingeniería', arbol: 'Biología', robots: 'Ética', libro: 'Lenguaje' };
  // tocar un carro que circula lo pone a trabajar enseguida en su oficio
  function llamar(v) {
    if (!v.reparado && v.id !== 'dorado') return; if (OFICIO[v.id] === 'canon') { canon(v); return; } fx.estallido(v.x, v.y - 10, '#ffe680', 10); Sonidos.efecto('chispa', cfg()); if (v.llamado) return; var hay = v.auto && v.auto.programa ? null : tarea(v);
    if (!hay) { fx.melo(Nom(v.id) + (v.auto && v.auto.programa ? ' ya está trabajando.' : ' sabe ' + NOMOF[OFICIO[v.id] || 'comida'] + '. Ahora no hace falta.')); return; } visitaHasta = {}; v.llamado = true; v.proxVisita = 0;
  }
  // el oficio se ve sobre el carro cuando ya está reparado
  function emblema(v) { var o = (v.reparado || v.id === 'dorado') && v.tipo === 'coche' && v.id !== 'frutas' ? EMB[OFICIO[v.id]] : null; if (!o) { if (v.emb) { v.emb.remove(); v.emb = null; } return; } if (!v.emb) { v.emb = document.createElement('u'); v.emb.className = 'oficio'; v.emb.textContent = o; v.el.appendChild(v.emb); } }
  function liberar(v) {   // reparado en un ciclo posterior: vuelve a circular
    if (window.Eventos) Eventos.suerte(0.4);
    v.reparado = true; v.fijo = false; v.dentro = false; v.roto = true; if (v.hit) v.hit.style.display = 'none';
    hacerAuto(v); v.auto.reaparece = reloj + 0.5 + Math.random() * 4; v.auto.desde = red.ramas.robots.fin; v.el.style.display = 'none';
  }
  var avisoVejez = false;
  // el carro de los fundadores: no se avería y es el que más comida lleva (se despierta en js/retos2.js)
  function dorado(ya) { if (veh.dorado || !red) return; var v = crearVehiculo('dorado', 'coche', red.ramas.robots.fin, false); v.ancho = 78; v.el.style.width = pct(78, AN); hacerAuto(v); v.roto = true; v.auto.reaparece = reloj + (ya ? 1 : 4); v.auto.desde = red.ramas.robots.fin; v.el.style.display = 'none'; }
  function hacerAuto(v) {
    if (!v.vidaFin && v.id !== 'dorado' && v.id !== 'frutas' && v.id !== 'principal' && v.tipo === 'coche') v.vidaFin = reloj + vidaCarro();
    v.auto = { ruta: [], i: 0, vel: 0, atasco: 0, salir: false, noSalir: OFICIO[v.id] ? 1e7 : 0, reaparece: 0, desde: null }; v.hit.style.pointerEvents = 'none'; v.hit.style.display = 'none';
  }

  /* ---------- el taller de los 3 robots: aquí se reparan los carros averiados ---------- */
  var CASAS = Zonas.get('tallerCasas'), CASA = ['rojo', 'azul', 'amarillo'].map(function (id, i) { var q = CASAS[i % CASAS.length]; return { id: id, x: q[0], y: q[1] }; });
  var SPOT = [{ x: 996, y: 522 }, { x: 1002, y: 546 }, { x: 1028, y: 560 }];
  // chispas de soldadura: pequeñas y concentradas en un punto; cada robot suelda con su color
  var SOLDA = { rojo: '#ff8a5a', azul: '#7fc8ff', amarillo: '#ffe45a' }, OBRA = Zonas.get('tallerObra');
  function soldar(x, y, color) {
    fx.particula(x, y, 0, 0, '#ffffff', 0.16, 1.5); fx.particula(x, y, 0, 0, color, 0.26, 2.4);
    for (var i = 0; i < 4; i++) { var a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 14 + Math.random() * 34; fx.particula(x, y, Math.cos(a) * v, Math.sin(a) * v + 10, color, 0.25 + Math.random() * 0.35, 0.3 + Math.random() * 0.8); }
  }
  var robs = [], contador = null, avisoDespertar = false;
  /* Cada robot del taller tiene su propia capacidad (rojo 4, azul 3, amarillo 5; +1 por cada 6 estrellas del mapa, hasta +3).
     Reparar un carro o un aparato gasta 1. Al vaciarse descansa 45 s y vuelve lleno. Guarda la última carga para los carros. */
  var CAPAC = [4, 3, 5], DESCANSO = 45;
  function capMax(r) { return CAPAC[r.i] + Math.min(3, Math.floor((window.Salud ? Salud.estrellas() : 0) / 6)); }
  function gasta(r) { r.cap = Math.max(0, (r.cap === undefined ? capMax(r) : r.cap) - 1); if (r.cap === 0) r.desc = DESCANSO; pintaCap(r); }
  function pintaCap(r) { if (!r.bat) { r.bat = document.createElement('div'); r.bat.className = 'rob-cap'; r.bat.setAttribute('aria-hidden', 'true'); capa.appendChild(r.bat); } var mx = capMax(r), c = r.cap === undefined ? mx : Math.min(mx, r.cap), k = (r.desc > 0 ? 'z' : '') + c + '/' + mx; r.bat.hidden = !!r.chatarra; if (r.bat.dataset.k !== k) { r.bat.dataset.k = k; r.bat.innerHTML = r.desc > 0 ? '💤' : Array(mx + 1).join('x').split('').map(function (_, i) { return '<i' + (i < c ? ' class="on"' : '') + '></i>'; }).join(''); } r.bat.style.left = r.el.style.left; r.bat.style.top = pct(r.y - 34, AL); }
  function taller() { var h = H(); h.taller = h.taller || { dentro: [], rep: [] }; return h.taller; }
  function frameRobot(r, f) { if (r.frame !== f) { r.frame = f; r.el.style.backgroundPosition = (f / 23 * 100) + '% 0'; } }
  function crearRobot(c, i) {
    var el = document.createElement('div'); el.className = 'rob-obj'; el.style.backgroundImage = 'url(assets/ciudad/robot-' + c.id + '.webp)'; el.setAttribute('aria-hidden', 'true');
    capa.appendChild(el);
    var r = { id: c.id, i: i, el: el, x: c.x, y: c.y, casa: { x: c.x, y: c.y }, est: 'casa', t: 0, v: null, frame: -1, ts: 0 };
    frameRobot(r, frameDe(0.2, 1)); poner(r); robs.push(r); return r;
  }
  function poner(r) { r.el.style.left = pct(r.x, AN); r.el.style.top = pct(r.y, AL); }
  function trabajo(r) { return { x: SPOT[r.i].x + 30, y: SPOT[r.i].y + 8 }; }
  function irA(r, p, dt, vel) {
    var dx = p.x - r.x, dy = p.y - r.y, d = Math.hypot(dx, dy);
    if (d < 1.5) return true;
    var m = Math.min(d, vel * dt); r.x += dx / d * m; r.y += dy / d * m; frameRobot(r, frameDe(dx, dy)); poner(r); return m >= d;
  }
  function actualizarContador() {
    if (!contador) return; var t = taller(), n = INICIO.length;
    contador.hidden = !(window.Ciudad && Ciudad.creada('robots')) || !t.dentro.length || (t.hechas || t.rep).length >= n;
    contador.textContent = '⚙️ ' + (t.hechas || t.rep).length + '/' + n;
  }
  /* El taller: los carros averiados esperan VISIBLES en el patio (hasta 5 en el mismo lugar, en fila) y los robots van a ellos.
     Si hay robots libres ayudan al que ya está trabajando (más rápido). Los robots que no tienen carros se reúnen en el banco de trabajo
     a reparar aparatos: cada arreglo sube poco a poco las estadísticas (Energía de Ética y Estudio). */
  var PATIO = Zonas.get('tallerCarros').map(function (p) { return { x: p[0], y: p[1] }; }), BANCO = Zonas.get('tallerBanco').map(function (p) { return { x: p[0], y: p[1] }; });
  var K_AYUDA = [1, 0.6, 0.5];   // un robot repara a ritmo 1; el 2.º aporta 0,6 y el 3.º 0,5
  function slotLibre() { for (var i = 0; i < PATIO.length; i++) { if (!Object.keys(veh).some(function (k) { return veh[k].slot === i && veh[k].dentro; })) return i; } return 0; }
  function alPatio(v) {
    v.varOff = null; v.slot = slotLibre(); v.fijo = true; v.dentro = true; v.roto = true; v.hit.style.display = 'none'; v.prog = 0; v.tr = 0; var p = PATIO[v.slot] || PATIO[0];
    v.x = p.x; v.y = p.y; v.n = red.ramas.robots.fin; v.sig = null; v.el.style.display = ''; v.el.classList.remove('entra'); v.el.classList.add('tfade');
    v.el.style.left = pct(p.x, AN); v.el.style.top = pct(p.y, AL); capa.appendChild(v.el); ponerFrame(v, frameCar(1, 0.5)); v.ang = v.frame * GF;
  }
  function entrarTaller(v) {
    var t = taller(); if (v.reparado || t.dentro.indexOf(v.id) >= 0) return;
    v.camino = []; if (ctl === v) suelta();
    t.dentro.push(v.id); var h = H(); if (h.pos) delete h.pos[v.id]; Almacen.guardar();
    alPatio(v);
    Sonidos.efecto('barrera', cfg()); actualizarContador();
    if (Almacen.estado.actividades.robots.estrellas < 1) fx.melo('Los robots del Taller duermen. Gana una estrella en Ética y construirán algo con esta pieza.');
    else if (t.dentro.length === 1) fx.melo('Los robots ya saben qué construir con esta pieza.');
  }
  function enCurso(id) { return robs.some(function (r) { return r.v && r.v.id === id; }); }
  function puestoCarro(v, k) { return { x: v.x + (k - 1) * 17, y: v.y + 20 }; }
  function terminarReparacion(v) {
    var t = taller(), sp = { x: v.x, y: v.y };
    v.reparado = true; v.el.classList.remove('averiado', 'gastada'); v.spr = 'maquina-' + v.id; v.el.style.backgroundImage = 'url(assets/ciudad/maquina-' + v.id + '.webp)'; t.rep.push(v.id); t.hechas = t.hechas || []; var nueva = t.hechas.indexOf(v.id) < 0; if (nueva) t.hechas.push(v.id); if (t.hechas.length >= INICIO.length) t.abierto = true; Almacen.guardar();
    if (nueva && window.Saber) Saber.avisar({ id: 'maq_' + v.id, icono: 'assets/ciudad/maquina-' + v.id + '-foto.webp', titulo: Nom(v.id), texto: 'Los robots la construyeron. Sabe ' + NOMOF[OFICIO[v.id]] + '. ' + (v.id === 'azul' ? 'Tócala cuando un meteoro pase cerca.' : 'Trabaja sola; si la tocas, va enseguida.'), clase: 'logro' }, true);
    fx.estallido(sp.x, sp.y - 8, '#7ff5ff', 22); fx.onda(sp.x, sp.y, 40, 0.6, '#7ff5ff', 2); Sonidos.efecto('carga', cfg());
    robs.forEach(function (r) { if (r.v === v) { if (!r.k) gasta(r); r.el.style.translate = ''; r.est = 'volver'; r.v = null; } });
    v.tr = 0; v.slot = null;
    setTimeout(function () { v.el.classList.add('entra'); }, 700); setTimeout(function () { if (v.dentro) { v.el.style.display = 'none'; } }, 1400);
    actualizarContador();
    setTimeout(function () { liberar(v); }, 1500); if (t.hechas.length >= 2 && window.Obreros) Obreros.activar();   // cada máquina sale a trabajar en cuanto está lista
  }
  function tallerPaso(dt) {
    if (H().objetos === false) return;
    var t = taller(), dentro = t.dentro.map(function (id) { return veh[id]; }).filter(function (v) { return v && t.rep.indexOf(v.id) < 0; });
    // los robots del taller son CHATARRA hasta que se gana estrellas en Ética: 1★ enciende uno, 2★ dos y 3★ los tres
    var despiertos = Math.min(3, Almacen.estado.actividades.robots.estrellas);
    robs.forEach(function (r) {
      if (r.cap === undefined) r.cap = capMax(r); if (r.desc > 0) { r.desc -= dt * (window.Cristal ? Cristal.impulso() : 1); if (r.desc <= 0) { r.desc = 0; r.cap = capMax(r); fx.estallido(r.x, r.y - 14, '#7ff5ff', 14); } } pintaCap(r); r.el.classList.toggle('dormido', r.desc > 0 && r.est === 'casa');
      if (r.est === 'casa') {
        var dormido = r.i >= despiertos;
        if (dormido !== !!r.chatarra) {
          r.chatarra = dormido; r.el.classList.toggle('chatarra', dormido);
          if (!dormido) { fx.estallido(r.x, r.y - 14, '#7ff5ff', 22); fx.onda(r.x, r.y, 46, 0.7, '#7ff5ff', 2); Sonidos.efecto('carga', cfg()); if (!avisoDespertar) { avisoDespertar = true; fx.melo('¡Un robot del taller se encendió! Cuantas más estrellas tengas en Ética, más robots reparan.'); } }
        }
        if (dormido) { r.chisp = (r.chisp || 0) - dt; if (r.chisp <= 0) { r.chisp = 3 + Math.random() * 4; fx.estallido(r.x + (Math.random() - 0.5) * 14, r.y - 18, '#ffd27a', 4); } return; }
        if (r.desc > 0) { r.el.style.translate = ''; if (Math.hypot(r.casa.x - r.x, r.casa.y - r.y) > 2) irA(r, r.casa, dt, 40); return; }   // descansa para recargarse
        // ¿hay un carro que atender? primero uno sin robot; si todos tienen, ayuda al que va más atrasado (máx. 3 robots por carro)
        var libre = dentro.filter(function (v) { return !v.tr; })[0] || dentro.filter(function (v) { return v.tr < 3; }).sort(function (a, b) { return a.prog - b.prog; })[0];
        if (libre && !(window.Etica && Etica.enObra())) { r.v = libre; r.k = libre.tr; libre.tr++; r.est = 'ir'; r.sobre = false; return; }
        // sin carros: a reparar aparatos en el banco de trabajo
        var b = BANCO[r.i] || BANCO[0], d = Math.hypot(b.x - r.x, b.y - r.y);
        if (d > 2) { irA(r, b, dt, 50); r.tb = 0; r.ts = 0; }
        else {
          r.tb = (r.tb || 0) + dt * (window.Seres ? Seres.impulso(r.x, r.y) : 1); r.ts = (r.ts || 0) - dt; r.el.style.translate = (Math.sin(r.tb * 12) * 0.7) + 'px 0'; frameRobot(r, frameDe(OBRA.x - r.x, OBRA.y - r.y));
          if (r.ts <= 0) { r.on = r.on > 0 ? r.on - 1 : 9 + Math.floor(Math.random() * 14); r.ts = r.on ? 0.09 : 0.7 + Math.random() * 1.2; soldar(OBRA.x + (r.i - 1) * 7, OBRA.y - 6 + r.i % 2 * 4, SOLDA[r.id]); }
          if (r.tb > 14 && !(window.Etica && Etica.enObra())) { r.tb = 0; if (r.cap > 1) { mejoraTaller(r, b); gasta(r); } }
        }
      } else if (r.est === 'ir') {
        var v0 = r.v; if (!v0 || t.rep.indexOf(v0.id) >= 0) { r.est = 'volver'; r.v = null; return; }
        r.el.style.translate = '';
        if (irA(r, puestoCarro(v0, r.k || 0), dt, 58)) { r.est = 'trabajo'; r.t = 0; r.ts = 0; frameRobot(r, frameDe(0, -1)); }
      } else if (r.est === 'trabajo') {
        var v = r.v; if (!v || v.reparado) { r.est = 'volver'; r.v = null; r.el.style.translate = ''; return; }
        var imp = window.Seres ? Seres.impulso(r.x, r.y) : 1;
        v.prog = (v.prog || 0) + dt * (K_AYUDA[r.k || 0] || 0.5) * imp / 3.4; r.ts -= dt;
        r.el.style.translate = (Math.sin(performance.now() / 70) * 0.8) + 'px 0';
        if (r.ts <= 0) { r.ts = 0.11; soldar(v.x + ((r.k || 0) - 1) * 12, v.y - 4, SOLDA[r.id]); if (Math.random() < 0.15) Sonidos.efecto('chispa', cfg()); }
        if (v.prog >= 1) terminarReparacion(v);
      } else if (r.est === 'volver') {
        r.el.style.translate = '';
        if (irA(r, r.casa, dt, 58)) { r.est = 'casa'; r.v = null; frameRobot(r, frameDe(0.2, 1)); }
      }
    });
  }
  // un robot libre arregla un aparato del taller: sube poco a poco el Estudio
  function mejoraTaller(r, b) {
    var h = H(); h.mejoras = Math.min(60, (h.mejoras || 0) + 1);
    var s2 = document.createElement('span'); s2.className = 'fruta-sube'; s2.textContent = '🔧+1'; s2.style.left = pct(b.x, AN); s2.style.top = pct(b.y - 24, AL); capa.appendChild(s2); setTimeout(function () { s2.remove(); }, 1500);
    fx.estallido(b.x, b.y - 12, '#7ff5ff', 10); if (window.Salud) Salud.actualizar(); Almacen.guardar();
  }
  function programarSalida() {
    var t = taller(); if (programado) return; programado = true; t.hechas = t.hechas || t.rep.slice(); t.rep.forEach(function (i) { if (t.hechas.indexOf(i) < 0) t.hechas.push(i); }); if (t.hechas.length >= INICIO.length) t.abierto = true; Almacen.guardar();
    INICIO.forEach(function (d) {
      var v = veh[d.id]; if (!v || t.rep.indexOf(d.id) < 0) return;
      v.reparado = true; v.fijo = false; v.dentro = false; v.roto = true; if (v.hit) v.hit.style.display = 'none';
      hacerAuto(v); v.auto.reaparece = reloj + 0.5 + Math.random() * 10; v.auto.desde = red.ramas.robots.fin; v.el.style.display = 'none';
    });
    if (window.Obreros && t.hechas.length >= 2) Obreros.activar();
  }
  var programado = false;


  /* ---------- reparto de frutas: el carro visita los 6 edificios y la torre ---------- */
  var carroF = null, entregasEl = [], ENTREGAS = ['robots', 'arbol', 'receta', 'libro', 'piano', 'robot'], EMOJIS = ['🍎', '🍅', '🥕', '🌽', '🍐', '🍊'];
  function cajaEn(x, y, em) {
    var el = document.createElement('div'); el.className = 'caja-entrega'; el.style.left = pct(x, AN); el.style.top = pct(y, AL);
    el.innerHTML = '<img class="cj" alt="" src="assets/ciudad/obs-caja.webp"><span class="pila">' + pila(em) + '</span>'; capa.appendChild(el); entregasEl.push(el); return el;
  }
  // la caja se ve LLENA: un montón de frutas encima (del tipo de la entrega)
  var PILA = [[2, 8], [34, 12], [66, 8], [18, -10], [50, -8], [34, -28], [64, -24]];
  function pila(em) {
    var tipo = { '🥕': 'zanahoria', '🌽': 'maiz' }[em] || 'tomate';
    return PILA.map(function (p, i) { return '<img class="fr" alt="" src="assets/ciudad/fruta-' + tipo + '.webp" style="left:' + p[0] + '%;top:' + p[1] + '%;rotate:' + (((i * 53) % 40) - 20) + 'deg">'; }).join('');
  }
  // las cajas se acomodan en una cuadrícula ordenada (3 por fila) al lado de la puerta de cada edificio
  // (los lugares se marcan en el editor; si hay más cajas que lugares se apilan encima)
  var LUGARES = {};
  function lugarCaja(id, n) { var L = LUGARES[id] || (LUGARES[id] = Zonas.get('cajas_' + id)), p = L[n % L.length]; return [p[0], p[1] - Math.floor(n / L.length) * 11]; }
  function posEntrega(id, n) { return lugarCaja(id, n); }
  function posTorre(k) { return lugarCaja('torre', k); }
  // la fruta repartida caduca: a los 6 minutos las cajas desaparecen (por eso hay que seguir sembrando y cosechando)
  var CADUCA_MS = 360000;   // la fiesta de Cultura (farolillos) alarga la vida de la fruta repartida
  function caduca() { return CADUCA_MS * (1 + 0.5 * (window.Seres ? Seres.nivel('receta') : 0)); }
  // la fruta solo envejece mientras se mira la ciudad (no mientras se juega una actividad)
  function ahora() { return (H().tMapa || 0) * 1000 + (window.__avanzaMs || 0); }
  function expirar() {
    var h = H(), cambio = false, hoy = ahora(); [].concat.apply([h.torreT || []], Object.keys(h.entregasT || {}).map(function (k) { return [h.entregasT[k]]; })).forEach(function (a) { for (var i = 0; i < a.length; i++) if (a[i] > hoy) a[i] = hoy; });   // (horas de partidas anteriores)
    h.entregasT = h.entregasT || {}; h.torreT = h.torreT || [];
    Object.keys(h.entregas || {}).forEach(function (id) { var a = h.entregasT[id] = h.entregasT[id] || []; while (a.length < h.entregas[id]) a.push(ahora()); });   // partidas antiguas sin hora
    while (h.torreT.length < (h.cajasTorre || 0)) h.torreT.push(ahora());
    Object.keys(h.entregasT).forEach(function (id) { var a = h.entregasT[id], n = a.length; h.entregasT[id] = a.filter(function (t) { return ahora() - t < caduca(); }); if (h.entregasT[id].length !== n) { cambio = true; } h.entregas = h.entregas || {}; h.entregas[id] = h.entregasT[id].length; });
    var nt = h.torreT.length; h.torreT = h.torreT.filter(function (t) { return ahora() - t < caduca(); }); if (h.torreT.length !== nt) { cambio = true; h.cajasTorre = h.torreT.length; }
    if (cambio) { Almacen.guardar(); dibujarEntregas(); }
  }
  function entregar(id) {
    var h = H(); h.entregas = h.entregas || {}; h.entregasT = h.entregasT || {}; var n = h.entregas[id] || 0; h.entregas[id] = n + 1; (h.entregasT[id] = h.entregasT[id] || []).push(ahora()); Almacen.guardar();
    var p = posEntrega(id, n), e = cajaEn(p[0], p[1], EMOJIS[n % EMOJIS.length]); e.classList.add('cae');
    fx.estallido(p[0], p[1] - 6, '#ffe9a0', 10); Sonidos.efecto('semilla', cfg()); if (window.Energia) Energia.llevar(id, 2, '🧺');
  }
  function descargarTorre() {
    var h = H(); h.cajasTorre = h.cajasTorre || 0;
    h.torreT = h.torreT || [];
    var pon = Math.min(4, 12 - h.cajasTorre, Energia.granero()); if (pon <= 0) return; h.granero -= pon;   // solo deja lo que de verdad lleva
    for (var i = 0; i < pon; i++) { var p = posTorre(h.cajasTorre), e = cajaEn(p[0], p[1], EMOJIS[h.cajasTorre % EMOJIS.length]); e.classList.add('cae'); h.cajasTorre++; h.torreT.push(ahora()); fx.estallido(p[0], p[1] - 6, '#ffe9a0', 12); }
    if (window.Apoc) Apoc.ayudar('fruta'); Almacen.guardar(); Sonidos.efecto('carga', cfg()); Esperanza.sube(pon + 1);
  }
  function dibujarEntregas() {
    entregasEl.forEach(function (e) { e.remove(); }); entregasEl = [];
    var h = H(); Object.keys(h.entregas || {}).forEach(function (id) { for (var n = 0; n < h.entregas[id]; n++) { var p = posEntrega(id, n); cajaEn(p[0], p[1], EMOJIS[n % EMOJIS.length]); } });
    for (var k = 0; k < (h.cajasTorre || 0); k++) { var q = posTorre(k); cajaEn(q[0], q[1], EMOJIS[k % EMOJIS.length]); }
  }
  function llamarReparto() {
    if (H().objetos === false) return;
    var v = carroF;
    if (!v) {
      v = crearVehiculo('frutas', 'coche', red.ramas.robots.fin, false); carroF = v;
      v.el.style.backgroundImage = 'url(assets/ciudad/carro-frutas.webp)'; v.spr = 'carro-frutas'; v.ancho = 100; v.el.style.width = pct(100, AN); v.reparado = true; v.el.classList.remove('averiado', 'gastada');
      v.el.setAttribute('aria-label', 'Carro de reparto: lleva comida a los edificios'); hacerAuto(v);
    }
    var a = v.auto; v.roto = true; v.el.style.display = 'none';
    a.programa = ENTREGAS.map(function (id) { return { n: red.ramas[id].fin, accion: function () { entregar(id); } }; }).concat([{ n: red.anillo[90], accion: descargarTorre }]);
    a.reaparece = reloj + 0.3; a.desde = red.ramas.robots.fin; a.atasco = 0; a.vel = 0; a.pausa = 0; a.noSalir = 1e9;
  }

  /* ---------- la bomba descontrolada ---------- */
  // el robot de Ética se lleva la vagoneta por las calles hasta el lugar de desarme
  function remolcar(vel, f) {
    if (!car) return; if (ctl === car) suelta(); car.auto = null; car.loco = false; car.fijo = true; car.hit.style.display = 'none'; car.varOff = null; if (car.sig !== null) { car.n = car.sig; car.sig = null; }
    var pr = bfs(car.n, []), c = pr[red.pad] !== undefined ? trazarCamino(pr, car.n, red.pad) : []; car.camino = c; if (!c.length) { f(); return; } car.remolque = vel; car.alRemolcar = f;
  }
  function frenteCar() { if (!car) return null; var h = dirV(car), k = car.camino.length ? red.n[car.camino[Math.min(3, car.camino.length - 1)]] : null; if (k) { var d = Math.hypot(k.x - car.x, k.y - car.y) || 1; h = { x: (k.x - car.x) / d, y: (k.y - car.y) / d }; } return { x: car.x + h.x * 34, y: car.y + h.y * 26 + 4 }; }
  /* Caminos para los robots: usan las calles y los senderos dibujados en el editor. Devuelve los puntos entre dos lugares cualesquiera. */
  var gR = null;
  function grafoRobots() {
    if (gR) return gR; var n = red.n.map(function (q) { return [q.x, q.y]; }), ady = red.ady.map(function (a) { return a.slice(); }), R = Zonas.get('redRobots'), base = n.length, mapa = {};
    function lig(a, b) { if (a !== b && ady[a].indexOf(b) < 0) { ady[a].push(b); ady[b].push(a); } }
    function nu(x, y) { n.push([x, y]); ady.push([]); return n.length - 1; }
    R.n.forEach(function (q, i) { mapa[i] = nu(q[0], q[1]); });
    R.e.forEach(function (e) { var a = R.n[e[0]], b = R.n[e[1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(d / 6)), u = mapa[e[0]]; for (var i = 1; i < k; i++) { var m = nu(a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k); lig(u, m); u = m; } lig(u, mapa[e[1]]); });
    for (var i = base; i < n.length; i++) { var mj = -1, md = 26; for (var j = 0; j < base; j++) { var d = Math.hypot(n[j][0] - n[i][0], n[j][1] - n[i][1]); if (d < md) { md = d; mj = j; } } if (mj >= 0) lig(i, mj); }
    return (gR = { n: n, ady: ady });
  }
  function camino(x0, y0, x1, y1) {
    var g = grafoRobots(); function cerca(x, y) { var m = 0, md = 1e9; g.n.forEach(function (q, i) { var d = Math.hypot(q[0] - x, q[1] - y); if (d < md) { md = d; m = i; } }); return m; }
    if (Math.hypot(x1 - x0, y1 - y0) < 60) return [[x1, y1]]; var a = cerca(x0, y0), b = cerca(x1, y1), prev = {}, cola = [a], i = 0; prev[a] = -1;
    while (i < cola.length && prev[b] === undefined) { var u = cola[i++]; g.ady[u].forEach(function (w) { if (prev[w] === undefined) { prev[w] = u; cola.push(w); } }); }
    if (prev[b] === undefined) return [[x1, y1]]; var c = [[x1, y1]], k = b, s = 0; while (k !== -1) { if (s++ % 3 === 0) c.unshift(g.n[k]); k = prev[k]; } return c;
  }
  // el edificio pierde su cristal (por una explosión): hay que volver a energizarlo
  function quitarCristal(id) {
    var h = H(), i = h.energizados.indexOf(id); if (i < 0) return false; h.energizados.splice(i, 1); Almacen.guardar();
    var el = cristales[id]; if (el) { delete cristales[id]; el.classList.add('se-rompe'); var e = EDIF[id]; fx.estallido(e.cx, e.cy - e.w * 0.7, '#7ff5ff', 24); setTimeout(function () { el.remove(); }, 900); } return true;
  }
  function descontrol(on) {
    if (!car || car.roto || car.auto) return;
    car.fijo = false; car.sig = car.sig; hacerAuto(car);
    var a = car.auto; a.loco = true; a.vmax = 152; a.noSalir = 1e9; a.tStop = 2; car.loco = true;
    car.hit.style.display = ''; car.hit.style.pointerEvents = '';
  }
  // calma el carro descontrolado (lo desactivó el robot): vuelve a ser un carro normal
  function calmar() { if (!car || car.roto) return; car.auto = null; car.loco = false; car.fijo = false; car.remolque = 0; car.camino = []; car.hit.style.display = ''; car.hit.style.pointerEvents = ''; }
  // daño de una esquirla: reduce la vida de los carros que circulan (si se les acaba, se averían)
  function golpear(x, y, r, cant) {
    Object.keys(veh).forEach(function (k) {
      var v = veh[k]; if (!v || v.roto || v === car || !v.vidaFin || Math.hypot(v.x - x, (v.y - y) * 1.3) > r) return;
      v.vidaFin -= cant; if (cant >= 20) { fx.estallido(v.x, v.y - 8, '#ff6a4a', 8); fx.humo(v.x, v.y - 8, 0, -10, 8, 1.2); }
    });
  }
  function puntoAlAzar() { var i = Math.floor(Math.random() * red.n.length), p = red.n[i]; return [p.x, p.y]; }
  function estallarBomba(alTerminar) {
    var x = car.x, y = car.y;
    Object.keys(veh).forEach(function (k) {
      var o = veh[k]; if (o === car || o.roto || Math.hypot(o.x - x, o.y - y) > 150) return;
      o.roto = true; o.el.classList.add('rompe'); fx.bola(o.x, o.y - 8, 34, 0.8, '#ffb347'); fx.estallido(o.x, o.y - 6, '#ff9a5a', 18); if (o.hit) o.hit.style.display = 'none';
      setTimeout(function () { o.el.style.display = 'none'; }, 500);
    });
    car.roto = true; car.auto = null; car.loco = false; car.el.style.display = 'none'; car.hit.style.display = 'none';
    var tb = window.Mina && Mina.tipo(), ct = tb ? Mina.TIPOS[tb].color : '#ff9a5a';
    fx.destello(tb && tb !== 'atomica' ? ct : '#fffbe0', 1600); fx.temblor(1700); if (window.Explosion) { if (!tb || tb === 'atomica') Explosion.hongo(x, y); setTimeout(Explosion.vidrio, 350); }
    if (tb && tb !== 'atomica') for (var ir = 0; ir < 9; ir++) setTimeout(function () { var a = Math.random() * 6.2832; fx.rayoGrueso(x, y, x + Math.cos(a) * (160 + Math.random() * 260), y + Math.sin(a) * (90 + Math.random() * 150), ct); }, ir * 130);
    setTimeout(function () { if (window.Apoc) Apoc.craterEn(x, y, 1, true, tb); }, 450);   // el cráter aparece cuando el destello tapa la pantalla
    fx.bola(x, y, 190, 1.8, '#fff0b0'); fx.bola(x, y, 120, 1.4, '#ffb347');
    fx.onda(x, y, 620, 1.7, '#fffbe0', 8); fx.onda(x, y, 900, 2.3, '#ffd27a', 5); fx.onda(x, y, 1250, 3, ct, 3);
    fx.estallido(x, y, '#ffe9a0', 120); fx.estallido(x, y, ct, 80); Sonidos.efecto('gran', cfg());
    setTimeout(function () { alTerminar && alTerminar(x, y); }, 1700);
  }
  var cosechaN = 0;
  function cosechaFiesta() {
    if (cosechaN > 70) return; cosechaN++;
    var ids = Object.keys(EDIF), e = EDIF[ids[Math.floor(Math.random() * ids.length)]], a = Math.random() * 6.2832, d = 70 + Math.random() * 70;
    var el = cajaEn(e.cx + Math.cos(a) * d, e.cy + 50 + Math.sin(a) * d * 0.45, EMOJIS[Math.floor(Math.random() * EMOJIS.length)]); el.classList.add('cae');
  }
  function paso(dt) {
    reloj += dt; H().tMapa = (H().tMapa || 0) + dt; if (window.Obreros) Obreros.paso(dt); var im = window.Cristal ? Cristal.impulso() : 1; if (window.Apoc) Apoc.paso(Apoc.fase && Apoc.fase() === 'robots' ? dt * im : dt); if (window.Etica) Etica.paso(dt * im);
    tExp += dt; if (tExp > 5) { tExp = 0; expirar(); }
    Object.keys(veh).forEach(function (k) { var v = veh[k]; if (v.auto) moverAuto(v, dt); else moverV(v, dt); });
    tallerPaso(dt);
    if (veh.azul && veh.azul.emb) veh.azul.emb.classList.toggle('apunta', tCanon <= reloj && !!blanco(veh.azul));
    Object.keys(veh).forEach(function (k) {   // humo de los carros averiados que siguen en la calle
      var v = veh[k]; if (v.tipo === 'coche' && !v.reparado && !v.roto && v.el.classList.contains('gastada')) { v.tH = (v.tH === undefined ? Math.random() : v.tH) - dt; if (v.tH <= 0) { v.tH = 1.1 + Math.random() * 0.8; fx.humo(v.x + 2, v.y - 14, (Math.random() - 0.5) * 4, -10, 6 + Math.random() * 3, 1.8); } }
    });
  }

  /* ---------- bucle ---------- */
  function bucle(t) {
    if (!activo) return;
    var pant = $('#pantalla-algoritmos');
    if (!pant || pant.hidden) { activo = false; return; }
    var dt = Math.min(0.05, Math.max(0.001, (t - ultimo) / 1000)); ultimo = t;
    if (window.Mundo && Mundo.muerto()) { if (window.Apoc) Apoc.paso(dt); requestAnimationFrame(bucle); return; }   // en el desierto no hay tráfico: solo sigue la historia
    paso(dt);
    actualizarCapas();
    requestAnimationFrame(bucle);
  }
  function despertar() { if (activo) return; activo = true; ultimo = performance.now(); requestAnimationFrame(bucle); }

  /* ---------- montaje ---------- */
  function limpiar() {
    Object.keys(veh).forEach(function (k) { veh[k].el.remove(); veh[k].hit.remove(); }); veh = {}; car = null; ctl = null;
    Object.keys(obst).forEach(function (k) { obst[k].el.remove(); }); obst = {};
    robs.forEach(function (r) { r.el.remove(); if (r.bat) r.bat.remove(); }); robs = []; reserva = {}; programado = false; carroF = null; if (window.Obreros) Obreros.limpiar(); entregasEl.forEach(function (e) { e.remove(); }); entregasEl = [];
    Object.keys(cristales).forEach(function (k) { cristales[k].remove(); }); cristales = {};
  }
  // un tramo de la calle propia de su edificio, a medio camino de la rotonda
  function nodoInicial(d) {
    var fin = red.ramas[d.rama].fin, E = EDIF[d.rama], g = 0, md = 1e9; for (var k = 0; k < 360; k += 3) { var q = red.n[red.anillo[k]], m = Math.hypot(q.x - E.cx, q.y - E.cy); if (m < md) { md = m; g = k; } }
    var pr = bfs(fin, []), cam = pr[red.anillo[g]] !== undefined ? trazarCamino(pr, fin, red.anillo[g]).filter(function (n) { return n >= 360; }) : []; return cam.length ? cam[Math.floor(cam.length * (d.f || 0.45))] : fin;
  }
  function montar() {
    var h = H(), esp = !!(window.Torre && Torre.esperanzada && Torre.esperanzada()); limpiar(); ciudad.classList.toggle('cristales-quietos', esp);
    var pos = h.pos || {};
    if (h.objetos !== false) {
      OBSTACULOS.forEach(crearObstaculo);
      var tl = taller();
      INICIO.forEach(function (d) {
        var p = pos[d.id], rep = tl.rep.indexOf(d.id) >= 0, dentro = tl.dentro.indexOf(d.id) >= 0;
        var v = crearVehiculo(d.id, 'coche', p ? nodoCerca(p[0], p[1]) : nodoInicial(d), !rep);
        if (dentro && !rep) alPatio(v);
        else if (dentro) { v.fijo = true; v.dentro = true; v.roto = true; v.el.style.display = 'none'; v.hit.style.display = 'none'; }
      });
      CASA.forEach(crearRobot);
    }
    var pp = pos.principal; car = crearVehiculo('principal', 'principal', pp ? nodoCerca(pp[0], pp[1]) : red.inicio);
    refrescarSprite();
    if (h.objetos === false) { car.el.style.display = 'none'; car.hit.style.display = 'none'; car.fijo = true; }
    if (!sinCristales()) h.energizados.forEach(function (id) { mostrarCristal(id, false); });
    if (h.bomba === 'explotada' && car) { car.roto = true; car.el.style.display = 'none'; car.hit.style.display = 'none'; }
    if (h.bomba === 'descontrolada' && h.objetos !== false) descontrol(true);
    if (h.objetos !== false && taller().rep.length) programarSalida();
    if (h.objetos !== false && h.retos2 && h.retos2.dorado) dorado();
    if (h.objetos !== false) dibujarEntregas();
    actualizarContador();
  }
  window.Carros = {
    iniciar: function () {
      ciudad = $('#ciudad'); capa = $('#carrosCapa'); capaAtras = $('#carrosAtras'); fx = Retos.fx;
      cvSil = document.createElement('canvas'); cvSil.id = 'siluetasCanvas'; cvSil.setAttribute('aria-hidden', 'true'); capa.insertBefore(cvSil, capa.firstChild); cxSil = cvSil.getContext('2d'); medirSil();
      if (window.ResizeObserver) new ResizeObserver(medirSil).observe(cvSil); else window.addEventListener('resize', medirSil);
      contador = document.createElement('div'); contador.className = 'taller-cont'; contador.hidden = true; contador.style.left = pct(1010, AN); contador.style.top = pct(472, AL); capa.appendChild(contador);
      construirRed(); montar();
      document.addEventListener('pointermove', mueve); document.addEventListener('pointerup', suelta); document.addEventListener('pointercancel', suelta);
      window.__carros = { red: red, vehiculos: function () { return veh; }, obstaculos: function () { return obst; }, car: function () { return car; }, EDIF: EDIF, nodoCerca: nodoCerca, pad: function () { return red.pad; },
        bloqueadosPara: bloqueadosPara, ramas: red.ramas, frameDe: frameDe,
        // para pruebas: lleva un vehículo hacia un punto de la imagen como si se arrastrara hasta allí
        ir: function (id, x, y, radio) { var v = veh[id]; planear(v, { x: x, y: y }, radio, true); }, rumbo: rumboNodo,
        colocar: function (id, x, y) { var v = veh[id]; v.n = nodoCerca(x, y); v.sig = null; v.rec = 0; v.camino = []; posV(v, 0); }, taller: taller, robots: function () { return robs; }, autos: function () { return Object.keys(veh).map(function (k) { return veh[k]; }).filter(function (o) { return o.auto; }); }, reloj: function () { return reloj; },
        repararTodo: function () { var t = taller(); INICIO.forEach(function (d) { var v = veh[d.id]; if (!v) return; v.reparado = true; v.el.classList.remove('averiado', 'gastada'); v.spr = 'maquina-' + d.id; v.el.style.backgroundImage = 'url(assets/ciudad/maquina-' + d.id + '.webp)'; if (t.rep.indexOf(d.id) < 0) t.rep.push(d.id); if (t.dentro.indexOf(d.id) < 0) t.dentro.push(d.id); }); programado = false; programarSalida(); },
        dibujarEntregas: function () { dibujarEntregas(); }, vencer: function (id) { var v = veh[id]; if (v) v.vidaFin = reloj - 1; }, vidaDe: function (id) { var v = veh[id]; return v ? v.vidaFin - reloj : null; },
        patio: function () { return PATIO; }, banco: function () { return BANCO; },
        simular: function (seg, dt) {
          var buf = [], st = { min: 1e9, minMismo: 1e9, retiros: contRetiros, maxVisibles: 0, pasos: 0 }, n = Math.round(seg / dt), vs;
          for (var i = 0; i < n; i++) {
            paso(dt); st.pasos++; if (window.__traza) { buf.push(Object.keys(veh).map(function (k) { var o = veh[k]; return o.auto && !o.roto ? [o.id, o.x | 0, o.y | 0, o.n, o.sig, +o.auto.vel.toFixed(1), +(o.auto.vo || 0).toFixed(1), o.auto.nx] : null; }).filter(Boolean)); if (buf.length > 40) buf.shift(); }
            vs = Object.keys(veh).map(function (k) { return veh[k]; }).filter(function (o) { return o.auto && !o.roto; }); st.maxVisibles = Math.max(st.maxVisibles, vs.length);
            for (var a = 0; a < vs.length; a++) for (var b = a + 1; b < vs.length; b++) {
              var d = Math.hypot(vs[a].x - vs[b].x, vs[a].y - vs[b].y); if (d < 15 && window.__traza && !st.traza) { st.traza = buf.slice(-30).filter(function (x, ix) { return ix % 3 === 0; }); st.reservas = JSON.stringify(reserva); } if (d < st.min) { st.min = d; st.peor = { xa: vs[a].x|0, ya: vs[a].y|0, xb: vs[b].x|0, yb: vs[b].y|0, nxa: red.n[vs[a].n].x|0, nya: red.n[vs[a].n].y|0, nxb: red.n[vs[b].n].x|0, nyb: red.n[vs[b].n].y|0, a: vs[a].id, b: vs[b].id, na: vs[a].n, nb: vs[b].n, sa: vs[a].sig, sb: vs[b].sig, va: vs[a].auto.vel, vb: vs[b].auto.vel, ha: vs[a].hd, hb: vs[b].hd, t: reloj }; }
              var ha = vs[a].hd || { x: 1, y: 0 }, hb = vs[b].hd || { x: 1, y: 0 }; if (ha.x * hb.x + ha.y * hb.y > 0 && d < st.minMismo) st.minMismo = d;
            }
          }
          st.retiros = contRetiros - st.retiros; return st;
        } };
    },
    actualizar: function () {
      if (!ciudad) return;
      var h = H();
      if (!car || (!car.roto && (h.objetos === false) !== (car.el.style.display === 'none') || (Object.keys(cristales).length !== (sinCristales() ? 0 : h.energizados.length)) || (h.bomba === 'no' && car.spr.indexOf('carrito') !== 0))) montar();
      else refrescarSprite();
      despertar();
    },
    // deja listo un escenario para el panel de pruebas
    preparar: function () { var h = H(); h.energizados = []; h.bomba = 'no'; h.pos = {}; Almacen.guardar(); },
    arrastrando: function () { return !!ctl; },
    // primer carro averiado parado en la calle, y arreglarlo allí mismo (lo hace el robot de Ética)
    varado: function () { var k = Object.keys(veh).filter(function (i) { var v = veh[i]; return v.tipo === 'coche' && i !== 'frutas' && !v.reparado && !v.dentro && !v.roto && v !== ctl && taller().abierto; })[0]; return k ? { id: k, x: veh[k].x, y: veh[k].y } : null; },
    repararAqui: function (id) { var v = veh[id], t = taller(); if (!v || v.reparado || v === ctl) return; v.el.classList.remove('averiado', 'gastada'); v.spr = 'maquina-' + id; v.el.style.backgroundImage = 'url(assets/ciudad/maquina-' + id + '.webp)'; v.varOff = null; v.reparado = true; if (t.rep.indexOf(id) < 0) t.rep.push(id); if (t.dentro.indexOf(id) < 0) t.dentro.push(id); if (H().pos) delete H().pos[id]; hacerAuto(v); nuevaRuta(v); fx.estallido(v.x, v.y - 8, '#7dffb0', 22); Sonidos.efecto('carga', cfg()); Almacen.guardar(); },
    // ¿quien juega está llevando la vagoneta justo a la torre?
    enviar: enviar,
    apuntaTorre: function () { if (car && car.haciaTorre) return true; var q = ctl === car && car && car.puntero; return !!q && (Math.hypot((q.x - CENTRO.x) / RX, (q.y - CENTRO.y) / RY) < 1 || (Math.abs(q.x - CENTRO.x) < 70 && q.y > 100 && q.y < CENTRO.y)); }, arrastraBomba: function () { return !!car && ctl === car && conBomba(); },
    remolcar: remolcar, frenteCar: frenteCar, camino: camino, quitarCristal: quitarCristal, aquietarCristales: aquietarCristales,
    brillo: function (f) { if (car && !car.roto) { var s = f > 0.02 ? 'brightness(' + (1 + f * 1.1).toFixed(2) + ') drop-shadow(0 0 ' + (f * 9).toFixed(1) + 'px #ff3b2a)' : ''; if (car.flt !== s) { car.flt = s; car.el.style.filter = s; } } },
    llamarReparto: llamarReparto, expirarEntregas: expirar, descontrol: descontrol, calmar: calmar, golpear: golpear, OFICIO: OFICIO, NOMOF: NOMOF, nombre: Nom, ORIGEN: ORIGEN, tarea: tarea, blanco: function () { var v = veh.azul; return v && v.reparado && !v.roto && tCanon <= reloj ? blanco(v) : null; }, repartiendo: function () { return !!carroF; }, puntoAlAzar: puntoAlAzar, estallarBomba: estallarBomba, cosechaFiesta: cosechaFiesta,
    posCar: function () { return car && !car.roto && car.el.style.display !== 'none' ? { x: car.x, y: car.y } : null; }, EDIF: function () { return EDIF; },
    energizar: energizar,
    dorado: function () { dorado(true); },
    bahiaMina: function () { var n = red.ramas.mina && red.n[red.ramas.mina.fin]; return n ? { x: n.x, y: n.y } : null; },
    recuperar: function () { montar(); despertar(); },   // tras una explosión que se superó vuelven la vagoneta y los carros
    pad: function () { return { x: red.n[red.pad].x, y: red.n[red.pad].y }; }
  };
})();
