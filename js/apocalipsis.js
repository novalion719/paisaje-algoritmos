/* Los robots reparadores y el apocalipsis:
   1. Tras una explosión salen robots blancos a reparar los edificios. Cada uno hace unas cuantas reparaciones y vuelve al taller a dormir.
      Con muchos fallos, corrupción o Éter alto alguno puede perder el control (parpadea). Las cosas buenas (jugar, sembrar, repartir) lo recuperan.
   2. Solo si TODOS quedan así se vuelven malos (💀) y van al prado de arriba a construir una planta nuclear.
   3. Si la terminan, se acercan a los edificios y dejan una bomba en cada uno, con su propia cuenta atrás.
      El robot de Ética (si existe) corre a desarmarlas; si queda en pie, puede ir a apagar la planta: el mundo se salva y queda el cartel «Nunca más».
   4. Si no, la planta estalla: el mundo se destruye poco a poco (js/mundo.js) hasta quedar en desierto. Se le devuelve la vida regando una plantita. */
(function () {
  'use strict';
  var AN = 1344, AL = 756, ELEV = Math.sin(50 * Math.PI / 180), VEL = 58;
  var SITIO = (function () { var z = Zonas.get('plantaNuclear'); return { x: z.x, y: z.y }; })(), PUERTA = (function () { var c = Zonas.get('tallerCasas')[0]; return { x: c[0] + 26, y: c[1] + 3 }; })(), N_ROBOTS = 4, T_CONSTRUCCION = 90;
  var MENSAJES = ['01001000', 'ayudar', 'reparar', 'ERROR', '¿¿??', '▓▒░', '1011 0110', 'reparar…', 'fallo', '#@!%', 'ayu… dar', '0000 1111'];
  var avisado = false, capa = null, fx = null, robs = [], fase = null, reloj = 0, t0 = 0, planta = null, barra = null, p = 0, hechas = { juego: 0, otra: 0 }, tick = 0, ocupado = false, craters = [], sobre = null;
  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  function cfg() { return Almacen.estado.config; }
  function pct(v, t) { return (v / t * 100) + '%'; }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function crear(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  function frameDe(dx, dy) { var ang = Math.atan2(-dy / ELEV, dx) * 180 / Math.PI; return Math.round(((ang % 360) + 360) % 360 / 15) % 24; }
  function ids() { return window.Carros ? Object.keys(Carros.EDIF()) : []; }
  function enPie() { var d = H().destruidos || []; return ids().filter(function (id) { return d.indexOf(id) < 0; }); }
  function puerta(id) { var e = Carros.EDIF()[id]; return { x: e.cx + 6, y: e.cy + e.w * 0.2 + 12 }; }

  /* ---------- cráteres ---------- */
  function craterEn(x, y, k, fijar, tipo) {
    var img = crear('img', 'crater-fijo' + (tipo ? ' destrozo' : '')); img.alt = ''; img.src = 'assets/ciudad/' + (tipo ? 'destrozo-' + tipo : 'crater') + '.webp'; img.style.left = pct(x, AN); img.style.top = pct(y + 8, AL); img.style.width = pct((tipo ? 300 : 250) * (k || 1), AN);
    img.style.transform = 'translate(-50%, -50%)' + (tipo ? '' : ' rotate(' + ((x * 7) % 9 - 4) + 'deg)'); $('#carrosAtras').parentNode.insertBefore(img, $('#carrosAtras')); craters.push(img);   // debajo de los edificios y de sus carteles
    if (fijar !== false) { var h = H(); h.apoc = h.apoc || {}; h.apoc.craters = (h.apoc.craters || []).concat([[Math.round(x), Math.round(y), k || 1, tipo || null]]); Almacen.guardar(); }
    return img;
  }
  function borrarCrateres() { craters.forEach(function (c) { c.remove(); }); craters = []; }

  /* ---------- robots defectuosos ---------- */
  function crearRobot(i) {
    var el = crear('div', 'rob-obj defectuoso'); el.style.backgroundImage = 'url(assets/ciudad/robot-naranja.webp)'; el.style.backgroundPosition = '78% 0'; el.setAttribute('aria-hidden', 'true');
    var b = crear('div', 'glitch-burbuja', MENSAJES[rnd(MENSAJES.length)]); capa.appendChild(el); capa.appendChild(b);
    var r = { i: i, el: el, b: b, x: PUERTA.x, y: PUERTA.y, destino: null, est: 'espera', t: 0, cola: [], bomba: false, tb: Math.random() * 2 };
    robs.push(r); poner(r); return r;
  }
  // un robot de emergencia dañado se pone negro y parpadea en rojo, como una bomba
  function volverMalo(r) { r.malo = true; r.el.classList.add('malo'); r.el.style.backgroundImage = 'url(assets/ciudad/robot-malo.webp)'; }
  function poner(r) { r.el.style.left = pct(r.x, AN); r.el.style.top = pct(r.y, AL); r.b.style.left = pct(r.x, AN); r.b.style.top = pct(r.y - 34, AL); }
  // caminan por las calles y senderos (los mismos del editor)
  function ir(r, d, dt) {
    if (!r.cam || r.dx !== d.x || r.dy !== d.y) { r.cam = window.Carros && Carros.camino ? Carros.camino(r.x, r.y, d.x, d.y) : [[d.x, d.y]]; r.dx = d.x; r.dy = d.y; }
    var m = VEL * (r.rapido || 1) * dt, q, dx, dy, L;
    while (m > 0 && r.cam.length) { q = r.cam[0]; dx = q[0] - r.x; dy = q[1] - r.y; L = Math.hypot(dx, dy); if (L > 0.5) r.el.style.backgroundPosition = (frameDe(dx, dy) / 23 * 100) + '% 0'; if (L <= m) { r.x = q[0]; r.y = q[1]; r.cam.shift(); m -= L; } else { r.x += dx / L * m; r.y += dy / L * m; m = 0; } }
    poner(r); if (r.cam.length) return false; r.cam = null; return true;
  }
  // cosas que pasan dentro de un rato (cuentan solo mientras se mira la ciudad)
  var agenda = [];
  function luego(seg, f) { agenda.push({ t: seg, f: f }); }
  function mensaje(r, dt) { r.tb -= dt; if (r.tb <= 0) { r.tb = 0.5 + Math.random() * 1.3; r.b.textContent = r.malo ? '💀' : (r.est === 'falla' ? MENSAJES[rnd(MENSAJES.length)] : (r.est === 'duerme' ? '💤' : '🔧' + '▮'.repeat(Math.max(0, r.cuota)) + '▯'.repeat(Math.max(0, (r.max || 0) - Math.max(0, r.cuota))))); } }

  /* ---------- fases ---------- */
  function iniciar() {
    if (window.Mundo && Mundo.muerto()) return;
    var h = H(); if (h.apoc && h.apoc.fase) return;
    h.apoc = { fase: 'robots', craters: (h.apoc && h.apoc.craters) || [] }; Almacen.guardar(); empezarFase('robots');
  }
  function empezarFase(f) {
    fase = f; t0 = reloj; var h = H(); h.apoc = h.apoc || {}; h.apoc.fase = f; Almacen.guardar();
    ocupado = false;
    if (f === 'robots') {
      robs.forEach(function (r) { r.el.remove(); r.b.remove(); }); robs = [];
      for (var i = 0; i < N_ROBOTS; i++) (function (k) { luego(0.9 + k * 1.7, function () { if (fase !== 'robots') return; var r = crearRobot(k); r.max = [3, 3, 4, 4][k] + Math.min(3, Math.floor((window.Salud ? Salud.estrellas() : 0) / 6)); r.cuota = r.max; buscarTrabajo(r); }); })(i);
      fx.melo('¡Alerta! Salen los robots naranjas a reparar la ciudad. Si hay muchos fallos pueden perder el control…'); Sonidos.efecto('carga', cfg());
    } else if (f === 'construye') {
      hechas = h.apoc.hechas = h.apoc.hechas || { juego: 0, otra: 0 }; p = (h.apoc.p || 0);
      for (var q = robs.length; q < N_ROBOTS; q++) { var nr = crearRobot(q); nr.x = SITIO.x + (q - 1.5) * 42; nr.y = SITIO.y + 52 + (q % 2) * 12; poner(nr); }   // (al retomar una partida los robots ya estaban en la obra)
      robs.forEach(function (r) { r.est = 'sitio'; volverMalo(r); r.cam = null; r.el.classList.remove('dormido'); r.el.classList.add('falla'); r.b.textContent = '💀'; r.bomba = false; });
      if (window.Salud && Salud.desactivadorListo() && H().etica !== 'listo' && window.Etica && !Etica.activo()) Etica.construir(function () { Etica.volver(); fx.melo('El robot de Ética quedó construido: si los robots sueltan bombas, saldrá a desarmarlas.'); });
      Sonidos.efecto('explosion', cfg());
      if (!planta) crearPlanta(); etapaPlanta(p);
      if (!barra) { barra = crear('div', 'apoc-barra'); document.body.appendChild(barra); }
      barra.hidden = false;
      fx.melo('Los robots naranjas se dañaron: ahora son negros y piensan en 💀. Construyen una planta nuclear. ¡Frénalos: 3 juegos y 1 siembra o 1 reparto!');
    } else if (f === 'bombas') { lanzarBombas(); }
  }
  /* ---------- reparar ---------- */
  function buscarTrabajo(r) {
    var h = H(), rotos = (h.destruidos || []).filter(function (id) { return !robs.some(function (o) { return o !== r && o.id === id && (o.est === 'ir' || o.est === 'trabaja'); }); });
    // sin capacidad (levantar un edificio gasta 2; un arreglo, 1) vuelve al taller a recargarse. Primero se levantan los obligatorios
    if (r.cuota <= 0 || (rotos.length && r.cuota < 2)) { agotado(r); return; }
    var obl = rotos.filter(function (id) { return Almacen.IDS_OBLIGATORIAS.indexOf(id) >= 0; }); if (obl.length) rotos = obl;
    var op = rotos.length ? rotos : ids().filter(function (id) { return id !== r.id; }); r.id = op[rnd(op.length)]; var d = puerta(r.id); r.destino = { x: d.x + (r.i - 1.5) * 13, y: d.y + (r.i % 2) * 8 }; r.est = 'ir'; r.t = 0; r.T = rotos.length ? 11 : 6;
  }
  // se vació su capacidad: puede perder el control (se tira una vez por salida); si no, vuelve al taller, duerme y se recarga
  function agotado(r) {
    r.id = null; if (!r.tirado) { r.tirado = true; if (Math.random() < riesgoFalla()) { r.est = 'falla'; r.el.classList.add('falla'); r.vaga = 0; Sonidos.efecto('error', cfg()); fx.melo('¡Un robot perdió el control! Juega, siembra o reparte frutas para que recuerde para qué sirve.'); return; } }
    r.est = 'vuelve';
  }
  // qué tan fácil es que un robot de emergencia pierda el control cuando se queda sin carga: muchos fallos, corrupción, Éter alto y edificios
  // destruidos lo empujan; las estrellas lo protegen. El cartel «Nunca más» lo baja a la mitad
  function riesgoFalla() { var h = H(), S = window.Salud; if (window.__riesgoFalla !== undefined) return window.__riesgoFalla; return Math.max(0.03, Math.min(0.92, 0.12 + 0.09 * (h.fallos || 0) + (h.corrupcion ? 0.35 : 0) + (S ? S.fe() / 100 * 0.35 - S.estrellas() / 30 * 0.3 : 0) + 0.06 * (h.destruidos || []).length)) * (h.cartel ? 0.5 : 1); }
  function reparado(r) {
    var h = H(), id = r.id, e = Carros.EDIF()[id], i = h.destruidos.indexOf(id); r.cuota -= i >= 0 ? 2 : 1;
    if (i >= 0) { h.destruidos.splice(i, 1); Almacen.guardar(); fx.estallido(e.cx, e.cy - 20, '#9dff8a', 40); Sonidos.efecto('planta', cfg()); if (window.Ciudad) Ciudad.actualizar(); fx.melo('¡Un robot levantó un edificio! Le faltan sus estrellas: vuelve a jugar su actividad.'); }
    else if (Almacen.recuperar(id, 1) && window.Energia) { Energia.pintar(); Energia.brillo(id); }
    buscarTrabajo(r);
  }
  function recuperar(r) { r.est = 'x'; r.el.classList.remove('falla'); r.cam = null; fx.estallido(r.x, r.y - 14, '#7ff5ff', 20); r.cuota = Math.max(r.cuota, 2); buscarTrabajo(r); }
  function todosDuermen() {
    var n = robs.filter(function (r) { return r.est === 'falla'; }); if (n.length) return; fase = 'x';
    fx.melo('Los robots terminaron de reparar y volvieron a dormir al taller. ¡La ciudad sigue!');
    luego(2.5, function () { robs.forEach(function (r) { r.el.remove(); r.b.remove(); }); robs = []; seguir(); });
  }
  // la historia sigue: vuelven la vagoneta y los carros, y el paisaje empieza a curarse
  function seguir() {
    fase = null; var h = H(); h.apoc = null; if (h.bomba === 'explotada') h.bomba = 'descartada'; if (h.mapaBomba) h.mapaBomba.v = Math.min(h.mapaBomba.v, 0.95); Almacen.guardar();
    craters.forEach(function (q) { q.style.transition = 'opacity 6s'; q.style.opacity = 0; }); setTimeout(borrarCrateres, 6500);
    if (window.Ancestral) Ancestral.pintar(true);   // el cartel «Nunca más» se gana sanando el cráter (js/ancestral.js)
    if (window.Bomba) Bomba.mapa(); if (window.Carros) Carros.recuperar(); if (window.Ciudad) Ciudad.actualizar();
  }
  /* ---------- cartel «Nunca más»: no repetir los errores del pasado ---------- */
  var cartelEl = null;
  function ponerCartel(x, y) { var h = H(); h.cartel = [Math.round(x), Math.round(y)]; h.nunca = null; Almacen.finalVisto('nunca'); Almacen.guardar(); pintarCartel(true); finales(); Sonidos.efecto('planta', cfg()); setTimeout(function () { fx.aviso({ icono: '🕊️', titulo: 'Nunca más', texto: 'Donde hubo miedo, alguien clavó un cartel: «Nunca más». No dice quién tuvo la culpa. Pide que nadie lo olvide.' }); }, 900); }
  function pintarCartel(nace) {
    var c = H().cartel; if (!c) { if (cartelEl) { cartelEl.remove(); cartelEl = null; } return; } if (cartelEl && !nace) return; if (cartelEl) cartelEl.remove();
    cartelEl = crear('img', 'cartel-paz' + (nace ? ' nace' : '')); cartelEl.alt = 'Cartel: Nunca más'; cartelEl.src = 'assets/ciudad/cartel-paz.webp'; cartelEl.style.left = pct(Math.max(60, Math.min(AN - 60, c[0] + 60)), AN); cartelEl.style.top = pct(Math.max(170, Math.min(AL - 30, c[1] + 40)), AL); $('#ciudad').appendChild(cartelEl);
  }
  // la planta crece en 5 etapas (cimientos, muros, estructura, terminada, encendida); cada una aparece de abajo hacia arriba sobre la anterior
  var ETAPAS = [0, 0.25, 0.5, 0.78, 1];
  function crearPlanta() {
    planta = crear('div', 'planta-nuclear', '<img class="pn-a" alt=""><img class="pn-b" alt="">'); planta.dataset.e = 0; planta.style.left = pct(SITIO.x, AN); planta.style.top = pct(SITIO.y, AL); capa.appendChild(planta);
    for (var k = 1; k <= 5; k++) { var im = new Image(); im.src = 'assets/ciudad/planta-' + k + '.webp'; }
  }
  function etapaPlanta(v) {
    if (!planta) return; var e = 0; ETAPAS.forEach(function (u, k) { if (v >= u) e = k + 1; }); if (String(e) === planta.dataset.e) return;
    var a = planta.querySelector('.pn-a'), b = planta.querySelector('.pn-b'), antes = +planta.dataset.e; planta.dataset.e = e;
    if (antes) { a.src = b.src; a.style.visibility = ''; } else a.style.visibility = 'hidden'; b.src = 'assets/ciudad/planta-' + e + '.webp';
    b.classList.remove('sube'); void b.offsetWidth; b.classList.add('sube'); if (antes) { Sonidos.efecto('barrera', cfg()); fx.temblor(260); }
    setTimeout(function () { if (planta && +planta.dataset.e === e) a.style.visibility = 'hidden'; }, 2700);   // cuando ya se ve la nueva, la anterior se quita
  }
  /* ---------- las bombas de los robots malos ---------- */
  var bombas = [], porPoner = 0, plantaFin = false;
  function lanzarBombas() {
    var obj = enPie().sort(function () { return Math.random() - 0.5; }); ocupado = true; plantaFin = false; bombas.forEach(function (b) { if (b.el) b.el.remove(); }); bombas = [];
    while (robs.length < N_ROBOTS) { var nr = crearRobot(robs.length); nr.x = SITIO.x; nr.y = SITIO.y + 50; poner(nr); }
    fx.melo('¡La planta está lista! 💀 Los robots malos llevan una bomba a cada edificio. Cada una tiene su propia cuenta atrás.'); Sonidos.efecto('barrera', cfg()); fx.destello('#ff3030', 900); fx.temblor(900);
    etapaPlanta(1); planta.classList.add('encendida'); porPoner = obj.length;
    robs.forEach(function (r) { volverMalo(r); r.bomba = true; r.cola = []; r.rapido = 1.7; r.est = 'bomba'; r.cam = null; r.el.classList.add('falla'); });
    obj.forEach(function (id, k) { robs[k % robs.length].cola.push(id); });
    if (window.Etica && window.Salud && Salud.desactivadorListo()) Etica.patrullar({ activas: function () { return bombas.filter(function (b) { return b.est === 'activa'; }); }, faltan: function () { return porPoner > 0; }, lograda: lograda, fallida: estalla });
  }
  function dejarBomba(r) {
    var id = r.cola.shift(), q = puerta(id), b = { id: id, x: q.x + 10, y: q.y - 4, t: window.__bombaSeg || 26 + Math.random() * 34, est: 'activa', el: crear('div', 'bomba-suelta-robot', '<img alt="" src="assets/ciudad/bomba-atomica.webp"><b></b>') };
    b.el.style.left = pct(b.x, AN); b.el.style.top = pct(b.y, AL); capa.appendChild(b.el); bombas.push(b); porPoner--; Sonidos.efecto('barrera', cfg());
  }
  function lograda(b) { b.est = 'lista'; b.el.classList.add('lista'); b.el.querySelector('b').textContent = '✂️ ¡desarmada!'; fx.estallido(b.x, b.y - 14, '#7dffb0', 30); fx.onda(b.x, b.y, 90, 0.8, '#7dffb0', 3); Sonidos.efecto('carga', cfg()); luego(4.5, function () { b.el.remove(); }); }
  function estalla(b) {
    if (b.est !== 'activa') return; b.est = 'explotada'; b.el.remove(); var x = b.x, y = b.y; Bomba.danoRadial(x, y, 0.9);
    fx.bola(x, y, 90, 1.1, '#ffb347'); fx.onda(x, y, 260, 1.1, '#ffd27a', 4); fx.estallido(x, y - 20, '#ff9a5a', 60); fx.estallido(x, y - 40, '#ffe9a0', 30); fx.temblor(380); Sonidos.efecto('explosion', cfg());
    if (Math.random() < 0.5 && window.Explosion) Explosion.hongo(x, y, 0.5); craterEn(x, y, 0.8);
  }
  function pasoBombas(dt) {
    bombas.forEach(function (b) { if (b.est !== 'activa') return; b.t -= dt; b.el.querySelector('b').textContent = '💣 ' + Math.max(0, Math.ceil(b.t)); b.el.style.scale = b.t < 8 ? 1 + 0.12 * Math.abs(Math.sin(b.t * 6)) : 1; if (b.t <= 0) estalla(b); });
    if (barra) { var ac = bombas.filter(function (b) { return b.est === 'activa'; }).length, li = bombas.filter(function (b) { return b.est === 'lista'; }).length; barra.innerHTML = '💣 Bombas activas: <b>' + ac + '</b> · desarmadas: ' + li + (porPoner ? ' · faltan por poner: ' + porPoner : ''); }
    if (porPoner > 0 || plantaFin || bombas.some(function (b) { return b.est === 'activa'; })) return;
    plantaFin = true; var ok = bombas.filter(function (b) { return b.est === 'lista'; }).length, tot = Math.max(1, bombas.length);
    if (window.Etica && Etica.activo() && ok > 0) {
      fx.melo('El robot de Ética desarmó ' + ok + ' de ' + tot + ' bombas. ¡Ahora va por la planta!');
      Etica.apagarPlanta(SITIO.x + 22, SITIO.y + 48, 0.05 + 0.2 * ok / tot, function (bien) { if (bien) { fx.estallido(SITIO.x, SITIO.y, '#7dffb0', 60); fx.onda(SITIO.x, SITIO.y, 300, 1.6, '#7dffb0', 5); Etica.volver(); salvar(true); } else { fx.melo('El robot de Ética no alcanzó a apagar la planta…'); luego(1.2, estallaPlanta); } });
    } else { fx.melo('Nadie pudo apagar la planta nuclear…'); luego(3, estallaPlanta); }
  }
  function estallaPlanta() { if (window.Etica) Etica.destruir(); explotarPlanta(); luego(window.__mundoSeg ? 1 : 5.2, finDelJuego); }
  function explotarPlanta() {
    ruina(1);   // el paisaje cambia justo cuando el destello tapa la pantalla
    fx.destello('#fffbe0', 2200); fx.temblor(2400); if (window.Explosion) { Explosion.hongo(SITIO.x, SITIO.y + 10); setTimeout(Explosion.vidrio, 300); }
    fx.bola(SITIO.x, SITIO.y, 200, 2, '#fff0b0'); fx.onda(SITIO.x, SITIO.y, 1300, 3, '#ffd27a', 6); fx.estallido(SITIO.x, SITIO.y, '#ffe9a0', 120); Sonidos.efecto('gran', cfg());
    if (planta) { planta.classList.add('ruina'); }
    craterEn(SITIO.x, SITIO.y + 20, 1.5);
    robs.forEach(function (r) { r.el.remove(); r.b.remove(); }); robs = []; bombas.forEach(function (b) { b.el.remove(); }); bombas = [];
    setTimeout(function () { if (window.Mundo) Mundo.destruir(); }, 1200);
  }
  function ruina(v) { var c = $('#ciudad'); if (c) c.style.setProperty('--ruina', v); }
  function finDelJuego() {
    var h = H(); avisado = true; h.apoc.fase = 'fin'; h.corrupcion = null; h.finales.malo = true; h.bomba = 'explotada'; Almacen.guardar(); fase = 'fin';
    if (barra) barra.hidden = true; if (window.Meteoros) Meteoros.arido(1); robs.forEach(function (r) { r.el.remove(); r.b.remove(); }); robs = []; bombas.forEach(function (b) { if (b.el) b.el.remove(); }); bombas = []; agenda = []; if (planta) { var pf = planta; planta = null; setTimeout(function () { pf.remove(); }, 7000); }
    $('#ciudad').classList.add('apocalipsis'); ruina(1); if (window.Ciudad) Ciudad.actualizar();
    Almacen.finalVisto('ceniza'); finales();
    // el mundo se va apagando paisaje por paisaje; el final se cuenta cuando ya solo queda desierto
    if (window.Mundo && Mundo.nivel() < 7) Mundo.destruir(ceniza); else ceniza();
  }
  function ceniza() {
    if (document.querySelector('.apoc-fin')) return; var ov = crear('div', 'apoc-fin'); ov.innerHTML = '<div><h1>💀 La ceniza 💀</h1><p>Los robots terminaron una orden que nadie detuvo. Primero hubo ruinas. Con los años, solo arena. Así acabó también la ciudad de los fundadores. Y así volvió a empezar: alguien regó un brote.</p><button type="button" class="bomba-prim">Continuar</button></div>';
    document.body.appendChild(ov);
    ov.querySelector('button').addEventListener('click', function () { ov.remove(); setTimeout(alEntrar, 300); });
  }
  function salvar(porEtica) {
    var h = H(); fase = 'salvado'; ocupado = true; if (barra) barra.hidden = true; if (planta) { var pl0 = planta; planta = null; pl0.classList.remove('encendida'); pl0.classList.add('se-va'); setTimeout(function () { pl0.remove(); }, 7200); }
    if (porEtica) luego(3, function () { ponerCartel(SITIO.x - 20, SITIO.y + 20); });
    h.apoc = null; h.finales.salvado = true; Almacen.finalVisto('constructores'); Almacen.guardar(); finales();
    fx.destello('#bfffd0', 900); Sonidos.efecto('carga', cfg());
    fx.aviso({ icono: '🛠️', titulo: 'Los constructores despiertan', texto: porEtica ? 'El robot de Ética no les dio otra orden. Les hizo una pregunta: «¿Para qué?». La planta se apagó, y empezaron a reparar.' : 'Se detuvieron a mitad de la orden. Uno miró la planta, miró la ciudad y preguntó: «¿Para qué?». Ahora reparan lo que se rompió.' });
    robs.forEach(function (r) { r.malo = false; r.el.classList.remove('malo'); r.el.style.backgroundImage = 'url(assets/ciudad/robot-naranja.webp)'; r.cuota = 0; r.cam = null; r.el.classList.remove('falla'); r.b.textContent = '🔧'; r.est = 'reparan'; }); bombas.forEach(function (b) { if (b.est === 'activa') lograda(b); });
    var d = (h.destruidos || []).slice();
    d.forEach(function (id, k) {
      setTimeout(function () { var hh = H(); hh.destruidos = hh.destruidos.filter(function (x) { return x !== id; }); Almacen.guardar(); var pt = puerta(id); fx.estallido(pt.x, pt.y - 30, '#9dff8a', 40); Sonidos.efecto('planta', cfg()); if (window.Ciudad) Ciudad.actualizar(); }, 1500 + k * 2200);
    });
    setTimeout(function () { craters.forEach(function (c) { c.style.transition = 'opacity 6s'; c.style.opacity = 0; }); setTimeout(borrarCrateres, 6500); }, 1500);
    setTimeout(function () { robs.forEach(function (r) { r.el.remove(); r.b.remove(); }); robs = []; fase = null;
      // la historia sigue: vuelven la vagoneta y los carros, y el paisaje empieza a curarse
      var hf = H(); if (hf.bomba === 'explotada') hf.bomba = 'descartada'; if (hf.mapaBomba) hf.mapaBomba.v = Math.min(hf.mapaBomba.v, 0.95); Almacen.guardar(); if (window.Bomba) Bomba.mapa(); if (window.Carros) Carros.recuperar(); }, 3000 + d.length * 2200);
  }
  // cada cosa buena ayuda: recupera a un robot perdido o frena la planta (3 juegos y 1 siembra o 1 reparto)
  function ayudar(tipo) {
    var h = H(); if (fase === 'robots') { robs.filter(function (r) { return r.est === 'falla'; }).forEach(recuperar); return; }
    if (fase !== 'construye') return; if (tipo === 'juego') hechas.juego++; else hechas.otra++; p = Math.max(0, p - 0.15); Almacen.guardar(); sonido(); if (hechas.juego >= 3 && hechas.otra >= 1) salvar();
  }
  function sonido() { Sonidos.efecto('moneda', cfg()); }

  /* ---------- bucle ---------- */
  function paso(dt) {
    reloj += dt;
    if (fase === 'fin' && !avisado) { avisado = true; setTimeout(alEntrar, 1500); }
    if (agenda.length) { var ya = []; agenda = agenda.filter(function (a) { a.t -= dt; if (a.t <= 0) { ya.push(a.f); return false; } return true; }); ya.forEach(function (f) { f(); }); }
    if (!fase) return;
    robs.forEach(function (r) {
      mensaje(r, dt);
      if (fase === 'robots') {
        if (r.est === 'ir') { if (ir(r, r.destino, dt)) { r.est = 'trabaja'; r.t = 0; } }
        else if (r.est === 'trabaja') { r.t += dt; if (Math.random() < dt * 7) fx.particula(r.x + 6, r.y - 12, (Math.random() - 0.5) * 40, -10 - Math.random() * 25, '#c8f0ff', 0.4, 0.4 + Math.random() * 0.8); if (r.t > r.T) reparado(r); }
        else if (r.est === 'vuelve') { if (ir(r, { x: PUERTA.x + (r.i - 1.5) * 22, y: PUERTA.y + 22 }, dt)) { r.est = 'duerme'; r.el.classList.add('dormido'); } }
        else if (r.est === 'duerme') { r.t = (r.t || 0) + dt; if (r.t > 8) { r.t = 0; r.cuota = Math.min(r.max, r.cuota + 1); } if (r.cuota >= 2 && (H().destruidos || []).length && !ocupado) { r.el.classList.remove('dormido'); buscarTrabajo(r); } }
        else if (r.est === 'falla') { r.vaga -= dt; if (r.vaga <= 0) { r.vaga = 1.5 + Math.random() * 2.5; r.dv = { x: Math.max(60, Math.min(1280, r.x + (Math.random() - 0.5) * 90)), y: Math.max(200, Math.min(700, r.y + (Math.random() - 0.5) * 60)) }; r.cam = [[r.dv.x, r.dv.y]]; r.dx = r.dv.x; r.dy = r.dv.y; } if (r.cam) ir(r, r.dv, dt * 0.6); }
      } else if (fase === 'construye') {
        if (r.est === 'sitio') { var d = { x: SITIO.x + (r.i - 1.5) * 42, y: SITIO.y + 52 + (r.i % 2) * 12 }; if (ir(r, d, dt)) { r.est = 'obra'; } }
        else if (r.est === 'obra') { r.el.style.translate = '0 ' + (Math.sin(reloj * 9 + r.i) * 1.2) + 'px'; if (Math.random() < dt * 6) { var ox = SITIO.x + (r.i - 1.5) * 26, oy = SITIO.y + 26; fx.particula(ox, oy, (Math.random() - 0.5) * 46, -12 - Math.random() * 30, '#9dff6a', 0.45, 0.4 + Math.random() * 0.9); } }
      } else if (fase === 'bombas') {
        r.el.style.translate = ''; if (r.est === 'bomba') { var id = r.cola[0]; if (id) { if (ir(r, puerta(id), dt)) dejarBomba(r); } else if (r.x !== undefined) ir(r, { x: SITIO.x + (r.i - 1.5) * 42, y: SITIO.y + 52 + (r.i % 2) * 12 }, dt); }
      } else if (fase === 'salvado') { if (ir(r, PUERTA, dt)) { r.el.style.opacity = 0; } }
    });
    if (fase === 'bombas') { pasoBombas(dt); return; }
    if (fase === 'robots') {
      if (robs.length >= N_ROBOTS && !ocupado) {
        var mal = robs.filter(function (r) { return r.est === 'falla'; }).length, due = robs.filter(function (r) { return r.est === 'duerme'; }).length;
        if (mal === robs.length) { ocupado = true; gatillo(); } else if (due === robs.length && !(H().destruidos || []).length) { ocupado = true; todosDuermen(); }
        else if (mal && mal + due === robs.length) { tick += dt; if (tick > 14) { tick = 0; var cu = robs.filter(function (r) { return r.est === 'falla'; })[0]; recuperar(cu); } }   // si el resto ya terminó, los demás lo ayudan a volver en sí
      }
    } else if (fase === 'construye') {
      var h = H(); p = Math.min(1, p + dt / (T_CONSTRUCCION * (window.Luces && Luces.hay('reloj') ? 1.3 : 1))); h.apoc.p = p;
      etapaPlanta(p); barra.innerHTML = '⚠️ Planta nuclear: <b>' + Math.round(p * 100) + '%</b> · Frénala: ' + '🎮'.repeat(Math.min(3, hechas.juego)) + '<s>' + '🎮'.repeat(Math.max(0, 3 - hechas.juego)) + '</s> + ' + (hechas.otra ? '🌱' : '<s>🌱</s> o <s>🍎</s>');
      if (p >= 1) { Almacen.guardar(); empezarFase('bombas'); }
      tick += dt; if (tick > 3) { tick = 0; Almacen.guardar(); }
    }
  }
  // el "gatillante": detectan la radiación del cráter y fallan todos a la vez
  function gatillo() {
    fx.melo('¡Todos los robots perdieron el control a la vez! 💀'); fx.destello('#ff3030', 600); Sonidos.efecto('error', cfg());
    robs.forEach(function (r) { r.b.textContent = 'ERROR'; });
    luego(2.5, function () { if (fase === 'robots') empezarFase('construye'); });
  }

  /* ---------- al volver después del fin: tomar mejores decisiones ---------- */
  function alEntrar() {
    var h = H(); if (!h.apoc || h.apoc.fase !== 'fin' || (window.Mundo && Mundo.enCurso()) || document.querySelector('.apoc-decide, .apoc-fin') || fase === 'reconstruye') return;
    var ov = crear('div', 'bomba-ov apoc-decide'), c = crear('div', 'bomba-caja'); ov.appendChild(c); document.body.appendChild(ov);
    c.innerHTML = '<h2>Queda un brote</h2><p>De la ciudad solo queda arena, y un brote que resiste. Puedes regarlo con paciencia o empezar de nuevo ahora mismo.</p><div class="bomba-pie"><button type="button" class="bomba-prim" data-x="rec">🌱 Regar el brote</button><button type="button" class="bomba-sec" data-x="ini">Empezar de nuevo</button></div>';
    c.querySelector('[data-x=ini]').addEventListener('click', function () { ov.remove(); reiniciar(); });
    c.querySelector('[data-x=rec]').addEventListener('click', function () { ov.remove(); reconstruir(); });
  }
  function reiniciar() { if (window.Flujo && Flujo.escena()) { location.href = location.pathname + '?escena=inicio'; return; } Almacen.reiniciarSobreviviente(); try { sessionStorage.setItem('reabrirCiudad', '1'); } catch (e) { /* sin guardado */ } location.reload(); }
  // reconstrucción: una plantita verde en el prado, se riega con tiempos; el mapa vuelve a su estado inicial
  function reconstruir() {
    if (window.Mundo) Mundo.olvidar(); fase = 'reconstruye'; var n = 0, h = H(), nivel = 0; var total = 10;
    var verde = crear('div', 'parche-verde'); verde.innerHTML = '<span class="pl">🌱</span><button type="button">💧 Regar</button><b>0/' + total + '</b>'; verde.style.left = pct(672, AN); verde.style.top = pct(590, AL); $('#ciudad').appendChild(verde);
    var btn = verde.querySelector('button'), cnt = verde.querySelector('b'), pl = verde.querySelector('.pl'), espera = false;
    fx.melo('Riega la plantita (con calma: cada riego necesita unos segundos) y la ciudad irá volviendo a la vida.');
    var edi = (h.destruidos || []).slice();
    btn.addEventListener('click', function () {
      if (espera) return; espera = true; btn.disabled = true; n++; cnt.textContent = n + '/' + total; Sonidos.efecto('planta', cfg());
      pl.textContent = n < 3 ? '🌱' : (n < 6 ? '🌿' : (n < 9 ? '🌳' : '🌸'));
      fx.estallido(672, 580, '#7ff5ff', 18); fx.onda(672, 595, 90, 0.7, '#7ff5ff', 2);
      var f = 1 - n / total;
      if (window.Meteoros) Meteoros.arido(f); ruina(f); if (window.Mundo) Mundo.ir(7 * f, 2.4);
      craters.forEach(function (c) { c.style.transition = 'opacity 3s'; c.style.opacity = f; });
      var per = Math.ceil(edi.length * n / total), quitar = edi.slice(0, per);
      h.destruidos = h.destruidos.filter(function (x) { return quitar.indexOf(x) < 0; }); Almacen.guardar(); if (window.Ciudad) Ciudad.actualizar();
      if (n >= total) { setTimeout(terminarReconstruccion, 1400); return; }
      setTimeout(function () { espera = false; btn.disabled = false; }, 2600);
    });
    function terminarReconstruccion() {
      fx.destello('#fff6c0', 1000); Sonidos.efecto('melodia', cfg());
      for (var i = 0; i < 14; i++) setTimeout(function () { var ang = Math.random() * 6.2832; fx.estallido(672 + Math.cos(ang) * 40, 400 - Math.random() * 60, '#ffe680', 16); }, i * 180);
      fx.aviso({ icono: '🌟', titulo: 'La ciudad volvió a nacer', texto: 'La regaste sin cristal y sin prisa, como quienes vinieron antes. En el fondo queda un letrero: SOBREVIVIENTE. El juego empieza de nuevo. Esta vez ya sabes cómo cayó.' });
      setTimeout(reiniciar, 4200);
    }
  }

  /* ---------- diario de finales ---------- */
  var FINALES = [
    { id: 'semilla', icono: '🌱', nombre: 'La semilla', pista: 'Convierte la energía peligrosa en vida.' },
    { id: 'constructores', icono: '🤖', nombre: 'Los constructores despiertan', pista: 'Detén a los robots antes de que terminen la planta.' },
    { id: 'fe', icono: '🔮', nombre: 'La fe ciega', pista: 'Mira qué pasa cuando el cristal se carga de más.' },
    { id: 'ceniza', icono: '💀', nombre: 'La ceniza', pista: 'Mira qué pasa con la energía que nadie cuida.' },
    { id: 'nunca', icono: '🕊️', nombre: 'Nunca más', pista: 'Que la ciudad recuerde una bomba atómica y no repita los errores del pasado.' },
    { id: 'equilibrio', icono: '🔭', nombre: 'El equilibrio', pista: 'Cuida la tierra, el cielo y el estudio a la vez, y mira qué pasa con los cristales.' }
  ];
  function finales() {
    var fv = Almacen.estado.finalesVistos || {}, n = FINALES.filter(function (f) { return fv[f.id]; }).length, t = $('#textoFinales');
    if (!t) { var ref = $('#textoSecretos'); if (!ref) return; t = document.createElement('button'); t.id = 'textoFinales'; t.type = 'button'; t.className = 'progreso-texto secretos finales-btn'; ref.parentNode.insertBefore(t, ref.nextSibling); t.addEventListener('click', diario); }
    t.textContent = '🏁 Finales: ' + n + ' de ' + FINALES.length; t.hidden = n === 0 && !Almacen.estado.sobreviviente;
  }
  function diario() {
    var fv = Almacen.estado.finalesVistos || {}, ov = crear('div', 'bomba-ov'), c = crear('div', 'bomba-caja diario'); ov.appendChild(c); document.body.appendChild(ov);
    c.innerHTML = '<h2>🏁 Diario de finales</h2><p>Puedes seguir jugando y descubrir todos. Ningún final cierra el juego.</p><div class="ev-juegos"></div><div class="bomba-pie"><button type="button" class="bomba-prim">Cerrar</button><button type="button" class="bomba-sec" data-x="nueva">🔄 Empezar otra historia</button></div>';
    // otra historia desde la mina: el diario se conserva, así todos los finales se pueden descubrir
    c.querySelector('[data-x=nueva]').addEventListener('click', function () {
      var b = this; if (b.dataset.seguro) { ov.remove(); Almacen.otraHistoria(); try { sessionStorage.setItem('reabrirCiudad', '1'); } catch (e) { /* sin guardado */ } location.reload(); return; }
      b.dataset.seguro = 1; b.textContent = '¿Seguro? Quedan 2 ★ por edificio, tus secretos y tu libro. Las misiones se hacen de nuevo';
    });
    var fila = c.querySelector('.ev-juegos');
    FINALES.forEach(function (f) { var v = fv[f.id], b = crear('div', 'bomba-robot' + (v ? ' hecho' : ''), '<span style="font-size:2.2em">' + (v ? f.icono : '❔') + '</span><b>' + (v ? f.nombre : '???') + '</b><small>' + (v ? '✅ desbloqueado' : f.pista) + '</small>'); b.style.cursor = 'default'; fila.appendChild(b); });
    c.querySelector('button').addEventListener('click', function () { ov.remove(); });
  }

  /* ---------- letrero de sobreviviente ---------- */
  var primera = true;
  function actualizar() {
    var h = H(), s = Almacen.estado.sobreviviente; finales();
    if (s && !sobre) { sobre = crear('div', 'letrero-sobre', '<b>SOBREVIVIENTE</b><i></i>'); sobre.style.left = pct(1010, AN); sobre.style.top = pct(722, AL); $('#ciudad').appendChild(sobre); }
    if (!s && sobre) { sobre.remove(); sobre = null; }
    pintarCartel(); $('#ciudad').classList.toggle('apocalipsis', !!(h.apoc && h.apoc.fase === 'fin'));
    if (!(h.apoc && h.apoc.fase === 'fin') && fase !== 'reconstruye' && fase !== 'bombas') ruina(0); else if (h.apoc && h.apoc.fase === 'fin' && fase !== 'reconstruye') ruina(1);
    // si se recargó justo después de una explosión, los robots salen igual a reparar
    if (primera && h.bomba === 'explotada' && !(h.apoc && h.apoc.fase)) { primera = false; h.bomba = 'explotada'; setTimeout(iniciar, 1500); } primera = false;
    // retomar lo que estaba pasando al recargar
    if (h.apoc && h.apoc.fase && !fase && h.objetos !== false) {
      if (!craters.length && h.apoc.craters) h.apoc.craters.forEach(function (c) { craterEn(c[0], c[1], c[2], false, c[3]); });
      if (h.apoc.fase === 'fin') { fase = 'fin'; if (window.Meteoros) Meteoros.arido(1); if (window.Mundo) Mundo.fijar(7); }
      else if (h.apoc.fase === 'robots') empezarFase('robots');
      else if (h.apoc.fase === 'construye') { empezarFase('construye'); }
      else if (h.apoc.fase === 'bombas') { h.apoc.p = 0.9; empezarFase('construye'); }
    }
  }

  window.Apoc = {
    preparar: function () { capa = $('#carrosCapa'); fx = Retos.fx; this.hook(); setInterval(function () { var pa = $('#pantalla-algoritmos'); if (!pa || pa.hidden) avisado = false; }, 1000); },
    finales: finales, iniciar: iniciar, bombas: function () { return bombas; }, robots: function () { return robs; }, riesgoFalla: riesgoFalla, cartel: ponerCartel, craterEn: craterEn, paso: paso, ayudar: ayudar, alEntrar: alEntrar, actualizar: actualizar, fase: function () { return fase; },
    hook: function () {
      // cada resultado de una actividad y cada entrega de frutas resiste a los robots
      var o = Almacen.registrar; Almacen.registrar = function () { var r = o.apply(this, arguments); ayudar('juego'); return r; };
    },
    estado: function () { return { fase: fase, p: p, hechas: hechas, robots: robs.length }; },
    forzar: function (f) {
      if (window.Mundo && Mundo.muerto()) return;   // el mundo ya terminó: solo queda regar la plantita
      if (f === 'fin') { var h = H(); h.apoc = h.apoc || { craters: [] }; ids().forEach(function (id) { if (h.destruidos.indexOf(id) < 0) h.destruidos.push(id); craterEn(Carros.EDIF()[id].cx, Carros.EDIF()[id].cy + 40, 0.8); }); craterEn(SITIO.x, SITIO.y + 20, 1.5); finDelJuego(); return; }
      empezarFase(f);
    }
  };
})();
