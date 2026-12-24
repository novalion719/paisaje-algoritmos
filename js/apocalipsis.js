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
  var SITIO = (function () { var z = Zonas.get('plantaNuclear'); return { x: z.x, y: z.y }; })(), PUERTA = (function () { var c = Zonas.get('tallerCasas')[0]; return { x: c[0] + 26, y: c[1] + 3 }; })(), N_ROBOTS = 4, T_CONSTRUCCION = 70, RESISTENCIA_SALVA = 14;
  var MENSAJES = ['01001000', 'ayudar', 'reparar', 'ERROR', '¿¿??', '▓▒░', '1011 0110', 'reparar…', 'fallo', '#@!%', 'ayu… dar', '0000 1111'];
  var avisado = false, capa = null, fx = null, robs = [], fase = null, reloj = 0, t0 = 0, planta = null, barra = null, p = 0, res = 0, tick = 0, ocupado = false, craters = [], sobre = null;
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
    var el = crear('div', 'rob-obj defectuoso'); el.style.backgroundImage = 'url(assets/ciudad/robot-blanco.webp)'; el.style.backgroundPosition = '78% 0'; el.setAttribute('aria-hidden', 'true');
    var b = crear('div', 'glitch-burbuja', MENSAJES[rnd(MENSAJES.length)]); capa.appendChild(el); capa.appendChild(b);
    var r = { i: i, el: el, b: b, x: PUERTA.x, y: PUERTA.y, destino: null, est: 'espera', t: 0, cola: [], bomba: false, tb: Math.random() * 2 };
    robs.push(r); poner(r); return r;
  }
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
  function mensaje(r, dt) { r.tb -= dt; if (r.tb <= 0) { r.tb = 0.5 + Math.random() * 1.3; r.b.textContent = r.malo ? '💀' : (r.est === 'falla' ? MENSAJES[rnd(MENSAJES.length)] : (r.est === 'duerme' ? '💤' : (r.est === 'trabaja' ? '🔧' : '🔧 ' + Math.max(0, r.cuota)))); } }

  /* ---------- fases ---------- */
  function iniciar() {
    var h = H(); if (h.apoc && h.apoc.fase) return;
    h.apoc = { fase: 'robots', craters: (h.apoc && h.apoc.craters) || [] }; Almacen.guardar(); empezarFase('robots');
  }
  function empezarFase(f) {
    fase = f; t0 = reloj; var h = H(); h.apoc = h.apoc || {}; h.apoc.fase = f; Almacen.guardar();
    ocupado = false;
    if (f === 'robots') {
      robs.forEach(function (r) { r.el.remove(); r.b.remove(); }); robs = [];
      for (var i = 0; i < N_ROBOTS; i++) (function (k) { luego(0.9 + k * 1.7, function () { if (fase !== 'robots') return; var r = crearRobot(k); r.cuota = 2 + rnd(2); buscarTrabajo(r); }); })(i);
      fx.melo('Del taller salen robots a reparar la ciudad. Cuando terminen volverán a dormir… si nada los descontrola.'); Sonidos.efecto('carga', cfg());
    } else if (f === 'construye') {
      res = 0; p = (h.apoc.p || 0);
      for (var q = robs.length; q < N_ROBOTS; q++) { var nr = crearRobot(q); nr.x = SITIO.x + (q - 1.5) * 42; nr.y = SITIO.y + 52 + (q % 2) * 12; poner(nr); }   // (al retomar una partida los robots ya estaban en la obra)
      robs.forEach(function (r) { r.est = 'sitio'; r.malo = true; r.cam = null; r.el.classList.remove('dormido'); r.el.classList.add('falla'); r.b.textContent = '💀'; r.bomba = false; });
      if (window.Salud && Salud.desactivadorListo() && H().etica !== 'listo' && window.Etica && !Etica.activo()) Etica.construir(function () { Etica.volver(); fx.melo('El robot de Ética quedó construido: si los robots sueltan bombas, saldrá a desarmarlas.'); });
      Sonidos.efecto('explosion', cfg());
      if (!planta) { planta = crear('div', 'planta-nuclear'); planta.innerHTML = plantaSVG(); planta.style.left = pct(SITIO.x, AN); planta.style.top = pct(SITIO.y, AL); capa.appendChild(planta); }
      if (!barra) { barra = crear('div', 'apoc-barra'); document.body.appendChild(barra); }
      barra.hidden = false;
      fx.melo('Algo falló en ellos y ahora piensan en 💀. Se van al prado de arriba a construir una planta nuclear. ¡Hay que detenerlos! Cultiva, juega y deja que el carro reparta frutas.');
    } else if (f === 'bombas') { lanzarBombas(); }
  }
  /* ---------- reparar ---------- */
  function buscarTrabajo(r) {
    var h = H(), rotos = (h.destruidos || []).filter(function (id) { return !robs.some(function (o) { return o !== r && o.id === id && (o.est === 'ir' || o.est === 'trabaja'); }); });
    if (r.cuota <= 0 && !rotos.length) { r.est = 'vuelve'; r.id = null; return; }
    var op = rotos.length ? rotos : ids().filter(function (id) { return id !== r.id; }); r.id = op[rnd(op.length)]; var d = puerta(r.id); r.destino = { x: d.x + (r.i - 1.5) * 13, y: d.y + (r.i % 2) * 8 }; r.est = 'ir'; r.t = 0; r.T = rotos.length ? 11 : 6;
  }
  // qué tan fácil es que un robot pierda el control en cada reparación: fallos, corrupción, Éter alto y pocas estrellas
  function riesgoFalla() { var h = H(), S = window.Salud; if (window.__riesgoFalla !== undefined) return window.__riesgoFalla; return Math.max(0.03, Math.min(0.6, 0.08 + 0.03 * (h.fallos || 0) + (h.corrupcion ? 0.25 : 0) + (S ? S.fe() / 100 * 0.3 - S.estrellas() / 30 * 0.2 : 0))); }
  function reparado(r) {
    var h = H(), id = r.id, e = Carros.EDIF()[id], i = h.destruidos.indexOf(id); r.cuota--;
    if (i >= 0) { h.destruidos.splice(i, 1); Almacen.guardar(); fx.estallido(e.cx, e.cy - 20, '#9dff8a', 40); Sonidos.efecto('planta', cfg()); if (window.Ciudad) Ciudad.actualizar(); fx.melo('¡Un robot levantó un edificio! Le faltan sus estrellas: vuelve a jugar su actividad.'); }
    else if (window.Energia) Energia.recargar(id, 12);
    if (Math.random() < riesgoFalla()) { r.est = 'falla'; r.el.classList.add('falla'); r.vaga = 0; Sonidos.efecto('error', cfg()); if (!r.av) { r.av = true; fx.melo('¡Un robot perdió el control! Juega, siembra o reparte frutas para que recuerde para qué sirve.'); } return; }
    buscarTrabajo(r);
  }
  function recuperar(r) { r.est = 'x'; r.el.classList.remove('falla'); r.cam = null; fx.estallido(r.x, r.y - 14, '#7ff5ff', 20); buscarTrabajo(r); }
  function todosDuermen() {
    var n = robs.filter(function (r) { return r.est === 'falla'; }); if (n.length) return; fase = 'x';
    fx.melo('Los robots terminaron de reparar y volvieron a dormir al taller. ¡La ciudad sigue!');
    luego(2.5, function () { robs.forEach(function (r) { r.el.remove(); r.b.remove(); }); robs = []; seguir(); });
  }
  // la historia sigue: vuelven la vagoneta y los carros, y el paisaje empieza a curarse
  function seguir() {
    fase = null; var h = H(), at = h.bomba === 'explotada' && (!window.Mina || !Mina.tipo() || Mina.tipo() === 'atomica'), c = (h.apoc && h.apoc.craters) || []; h.apoc = null; if (h.bomba === 'explotada') h.bomba = 'descartada'; if (h.mapaBomba) h.mapaBomba.v = Math.min(h.mapaBomba.v, 0.5); Almacen.guardar();
    craters.forEach(function (q) { q.style.transition = 'opacity 6s'; q.style.opacity = 0; }); setTimeout(borrarCrateres, 6500);
    if (at && c.length) ponerCartel(c[0][0], c[0][1]);   // donde estalló una bomba atómica queda el cartel
    if (window.Bomba) Bomba.mapa(); if (window.Carros) Carros.recuperar(); if (window.Ciudad) Ciudad.actualizar();
  }
  /* ---------- cartel «Nunca más»: no repetir los errores del pasado ---------- */
  var cartelEl = null;
  function ponerCartel(x, y) { var h = H(); h.cartel = [Math.round(x), Math.round(y)]; Almacen.finalVisto('nunca'); Almacen.guardar(); pintarCartel(true); finales(); Sonidos.efecto('planta', cfg()); fx.melo('Apareció un cartel: «Nunca más». La ciudad promete no repetir los errores del pasado.'); }
  function pintarCartel(nace) {
    var c = H().cartel; if (!c) { if (cartelEl) { cartelEl.remove(); cartelEl = null; } return; } if (cartelEl && !nace) return; if (cartelEl) cartelEl.remove();
    cartelEl = crear('img', 'cartel-paz' + (nace ? ' nace' : '')); cartelEl.alt = 'Cartel: Nunca más'; cartelEl.src = 'assets/ciudad/cartel-paz.webp'; cartelEl.style.left = pct(Math.max(60, Math.min(AN - 60, c[0] + 60)), AN); cartelEl.style.top = pct(Math.max(170, Math.min(AL - 30, c[1] + 40)), AL); $('#ciudad').appendChild(cartelEl);
  }
  function plantaSVG() {
    return '<svg viewBox="0 0 200 150"><defs><linearGradient id="gt" x1="0" x2="1"><stop offset="0" stop-color="#8d939c"/><stop offset=".5" stop-color="#c9ced6"/><stop offset="1" stop-color="#6f757e"/></linearGradient></defs>' +
      '<path d="M18 138 Q40 92 34 44 L82 44 Q76 92 98 138 Z" fill="url(#gt)" stroke="#444" stroke-width="2"/><path d="M104 138 Q126 100 122 54 L166 54 Q162 100 184 138 Z" fill="url(#gt)" stroke="#444" stroke-width="2"/>' +
      '<rect x="12" y="130" width="182" height="12" fill="#555" stroke="#333" stroke-width="2"/><rect x="82" y="96" width="30" height="36" fill="#d8dce2" stroke="#444" stroke-width="2"/><path d="M82 96 Q97 76 112 96 Z" fill="#cfd5dc" stroke="#444" stroke-width="2"/>' +
      '<rect x="112" y="40" width="10" height="60" fill="#ee4444" stroke="#333" stroke-width="1.5"/><circle cx="97" cy="116" r="9" fill="#9dff6a" stroke="#2c5a12" stroke-width="2"/><path d="M97 116 l-5 -7 M97 116 l5 -7 M97 116 l0 8" stroke="#2c5a12" stroke-width="2.4"/>' +
      '<g fill="#ffd24a"><rect x="20" y="132" width="14" height="6"/><rect x="48" y="132" width="14" height="6"/><rect x="76" y="132" width="14" height="6"/><rect x="132" y="132" width="14" height="6"/></g></svg>';
  }
  /* ---------- las bombas de los robots malos ---------- */
  var bombas = [], porPoner = 0, plantaFin = false;
  function lanzarBombas() {
    var obj = enPie().sort(function () { return Math.random() - 0.5; }); ocupado = true; plantaFin = false; bombas.forEach(function (b) { if (b.el) b.el.remove(); }); bombas = [];
    while (robs.length < N_ROBOTS) { var nr = crearRobot(robs.length); nr.x = SITIO.x; nr.y = SITIO.y + 50; poner(nr); }
    fx.melo('¡La planta está lista! 💀 Los robots malos llevan una bomba a cada edificio. Cada una tiene su propia cuenta atrás.'); Sonidos.efecto('barrera', cfg()); fx.destello('#ff3030', 900); fx.temblor(900);
    planta.classList.add('encendida'); porPoner = obj.length;
    robs.forEach(function (r) { r.malo = true; r.bomba = true; r.cola = []; r.rapido = 1.7; r.est = 'bomba'; r.cam = null; r.el.classList.add('falla'); });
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
    var h = H(); avisado = true; h.apoc.fase = 'fin'; h.finales.malo = true; h.bomba = 'explotada'; Almacen.guardar(); fase = 'fin';
    if (barra) barra.hidden = true; if (window.Meteoros) Meteoros.arido(1);
    $('#ciudad').classList.add('apocalipsis'); ruina(1); if (window.Ciudad) Ciudad.actualizar();
    Almacen.finalVisto('ceniza'); finales();
    // el mundo se va apagando paisaje por paisaje; el final se cuenta cuando ya solo queda desierto
    if (window.Mundo && Mundo.nivel() < 7) Mundo.destruir(ceniza); else ceniza();
  }
  function ceniza() {
    if (document.querySelector('.apoc-fin')) return; var ov = crear('div', 'apoc-fin'); ov.innerHTML = '<div><h1>💀 La ceniza 💀</h1><p>Los robots terminaron la planta y las bombas destruyeron el mundo. Primero fueron ruinas y, con los años, solo quedó desierto… pero aún puedes devolverle la vida.</p><button type="button" class="bomba-prim">Continuar</button></div>';
    document.body.appendChild(ov);
    ov.querySelector('button').addEventListener('click', function () { ov.remove(); setTimeout(alEntrar, 300); });
  }
  function salvar(porEtica) {
    var h = H(); fase = 'salvado'; ocupado = true; if (barra) barra.hidden = true; if (planta) { var pl0 = planta; planta = null; pl0.classList.remove('encendida'); pl0.classList.add('se-va'); setTimeout(function () { pl0.remove(); }, 7200); }
    if (porEtica) luego(3, function () { ponerCartel(SITIO.x - 20, SITIO.y + 20); });
    h.apoc = null; h.finales.salvado = true; Almacen.finalVisto('constructores'); Almacen.guardar(); finales();
    fx.destello('#bfffd0', 900); Sonidos.efecto('carga', cfg());
    fx.aviso({ icono: '🛠️', titulo: '¡Los robots volvieron en sí!', texto: porEtica ? 'El robot de Ética apagó la planta, que ahora desaparece poco a poco, y les recordó para qué fueron hechos. La ciudad promete no repetir los errores del pasado.' : 'Cultivar, jugar y repartir frutas les devolvió el rumbo. Dejaron de construir y ahora reparan los edificios que se destruyeron.' });
    robs.forEach(function (r) { r.malo = false; r.cuota = 0; r.cam = null; r.el.classList.remove('falla'); r.b.textContent = '🔧'; r.est = 'reparan'; }); bombas.forEach(function (b) { if (b.est === 'activa') lograda(b); });
    var d = (h.destruidos || []).slice();
    d.forEach(function (id, k) {
      setTimeout(function () { var hh = H(); hh.destruidos = hh.destruidos.filter(function (x) { return x !== id; }); Almacen.guardar(); var pt = puerta(id); fx.estallido(pt.x, pt.y - 30, '#9dff8a', 40); Sonidos.efecto('planta', cfg()); if (window.Ciudad) Ciudad.actualizar(); }, 1500 + k * 2200);
    });
    setTimeout(function () { craters.forEach(function (c) { c.style.transition = 'opacity 6s'; c.style.opacity = 0; }); setTimeout(borrarCrateres, 6500); }, 1500);
    setTimeout(function () { robs.forEach(function (r) { r.el.remove(); r.b.remove(); }); robs = []; fase = null;
      // la historia sigue: vuelven la vagoneta y los carros, y el paisaje empieza a curarse
      var hf = H(); if (hf.bomba === 'explotada') hf.bomba = 'descartada'; if (hf.mapaBomba) hf.mapaBomba.v = Math.min(hf.mapaBomba.v, 0.5); Almacen.guardar(); if (window.Bomba) Bomba.mapa(); if (window.Carros) Carros.recuperar(); }, 3000 + d.length * 2200);
  }
  // resistencia: cada cosa buena frena la construcción
  function resistir(n) {
    if (fase === 'robots') { var rf = robs.filter(function (r) { return r.est === 'falla'; }); for (var i = 0; i < Math.max(1, Math.floor(n / 3)) && rf[i]; i++) recuperar(rf[i]); return; }
    if (fase !== 'construye') return;
    res += n; p = Math.max(0, p - 0.05 * n); sonido();
    if (res >= RESISTENCIA_SALVA) salvar();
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
        if (mal === robs.length) { ocupado = true; gatillo(); } else if (due === robs.length) { ocupado = true; todosDuermen(); }
        else if (mal && mal + due === robs.length) { tick += dt; if (tick > 14) { tick = 0; var cu = robs.filter(function (r) { return r.est === 'falla'; })[0]; recuperar(cu); } }   // si el resto ya terminó, los demás lo ayudan a volver en sí
      }
    } else if (fase === 'construye') {
      var h = H(); p = Math.min(1, p + dt / T_CONSTRUCCION); h.apoc.p = p;
      planta.style.setProperty('--p', p.toFixed(3)); barra.innerHTML = '⚠️ Planta nuclear: <b>' + Math.round(p * 100) + '%</b> · frénalos: cultiva, juega, reparte frutas <span>(' + res + '/' + RESISTENCIA_SALVA + ')</span>';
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
    var h = H(); if (!h.apoc || h.apoc.fase !== 'fin' || document.querySelector('.apoc-decide') || fase === 'reconstruye') return;
    var ov = crear('div', 'bomba-ov apoc-decide'), c = crear('div', 'bomba-caja'); ov.appendChild(c); document.body.appendChild(ov);
    c.innerHTML = '<h2>Tomar mejores decisiones</h2><p>La ciudad quedó destruida. Puedes <b>reconstruirla poco a poco</b> regando una plantita, o <b>reiniciar</b> ahora mismo y empezar de nuevo.</p><div class="bomba-pie"><button type="button" class="bomba-prim" data-x="rec">🌱 Reconstruir</button><button type="button" class="bomba-sec" data-x="ini">Reiniciar (omitir)</button></div>';
    c.querySelector('[data-x=ini]').addEventListener('click', function () { ov.remove(); reiniciar(); });
    c.querySelector('[data-x=rec]').addEventListener('click', function () { ov.remove(); reconstruir(); });
  }
  function reiniciar() { Almacen.reiniciarSobreviviente(); try { sessionStorage.setItem('reabrirCiudad', '1'); } catch (e) { /* sin guardado */ } location.reload(); }
  // reconstrucción: una plantita verde en el prado, se riega con tiempos; el mapa vuelve a su estado inicial
  function reconstruir() {
    fase = 'reconstruye'; var n = 0, h = H(), nivel = 0; var total = 10;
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
      fx.aviso({ icono: '🌟', titulo: 'La ciudad volvió a nacer', texto: 'Los robots, los carros y las semillas salen otra vez de la torre. En el fondo queda un letrero: eres un sobreviviente. El juego empieza de nuevo.' });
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
    var np = window.Pistas ? Pistas.cuantas() : 0; t.textContent = '🏁 Finales: ' + n + ' de ' + FINALES.length + (np ? ' · 🔎 Pistas: ' + np : ''); t.hidden = n === 0 && !np && !Almacen.estado.sobreviviente;
  }
  function diario() {
    var fv = Almacen.estado.finalesVistos || {}, ov = crear('div', 'bomba-ov'), c = crear('div', 'bomba-caja diario'); ov.appendChild(c); document.body.appendChild(ov);
    c.innerHTML = '<h2>🏁 Diario de finales</h2><p>Puedes seguir jugando y descubrir todos. Ningún final cierra el juego.</p><div class="ev-juegos"></div><div class="bomba-pie"><button type="button" class="bomba-prim">Cerrar</button><button type="button" class="bomba-sec" data-x="nueva">🔄 Empezar otra historia</button></div>';
    // otra historia desde la mina: el diario se conserva, así todos los finales se pueden descubrir
    c.querySelector('[data-x=nueva]').addEventListener('click', function () {
      var b = this; if (b.dataset.seguro) { ov.remove(); Almacen.reiniciarProgreso(); try { sessionStorage.setItem('reabrirCiudad', '1'); } catch (e) { /* sin guardado */ } location.reload(); return; }
      b.dataset.seguro = 1; b.textContent = '¿Seguro? Empiezas de cero (el diario se queda)';
    });
    if (window.Pistas) { var bp = crear('div', 'diario-pistas', '<h3>🔎 Pistas sobre el cristal: ' + Pistas.cuantas() + ' de ' + Pistas.LISTA.length + '</h3>' + Pistas.LISTA.map(function (q) { var t = Pistas.tiene(q.id); return '<p' + (t ? ' class="v"' : '') + '><b>' + (t ? q.icono + ' ' + q.nombre : '❔ ' + q.como) + '</b>' + (t ? ' ' + q.texto : '') + '</p>'; }).join('')); c.insertBefore(bp, c.querySelector('.bomba-pie')); }
    var fila = c.querySelector('.ev-juegos');
    FINALES.forEach(function (f) { var v = fv[f.id], b = crear('div', 'bomba-robot' + (v ? ' hecho' : ''), '<span style="font-size:2.2em">' + (v ? f.icono : '❔') + '</span><b>' + (v ? f.nombre : '???') + '</b><small>' + (v ? '✅ desbloqueado' : f.pista) + '</small>'); b.style.cursor = 'default'; fila.appendChild(b); });
    c.querySelector('button').addEventListener('click', function () { ov.remove(); });
  }

  /* ---------- letrero de sobreviviente ---------- */
  function actualizar() {
    var h = H(), s = Almacen.estado.sobreviviente; finales();
    if (s && !sobre) { sobre = crear('div', 'letrero-sobre', '<b>SOBREVIVIENTE</b><i></i>'); sobre.style.left = pct(1010, AN); sobre.style.top = pct(722, AL); $('#ciudad').appendChild(sobre); }
    if (!s && sobre) { sobre.remove(); sobre = null; }
    pintarCartel(); $('#ciudad').classList.toggle('apocalipsis', !!(h.apoc && h.apoc.fase === 'fin'));
    if (!(h.apoc && h.apoc.fase === 'fin') && fase !== 'reconstruye' && fase !== 'bombas') ruina(0); else if (h.apoc && h.apoc.fase === 'fin' && fase !== 'reconstruye') ruina(1);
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
    finales: finales, iniciar: iniciar, bombas: function () { return bombas; }, robots: function () { return robs; }, riesgoFalla: riesgoFalla, cartel: ponerCartel, craterEn: craterEn, paso: paso, resistir: resistir, alEntrar: alEntrar, actualizar: actualizar, fase: function () { return fase; },
    hook: function () {
      // cada resultado de una actividad y cada entrega de frutas resiste a los robots
      var o = Almacen.registrar; Almacen.registrar = function () { var r = o.apply(this, arguments); resistir(3); return r; };
    },
    estado: function () { return { fase: fase, p: p, res: res, robots: robs.length }; },
    forzar: function (f) {
      if (f === 'fin') { var h = H(); h.apoc = h.apoc || { craters: [] }; ids().forEach(function (id) { if (h.destruidos.indexOf(id) < 0) h.destruidos.push(id); craterEn(Carros.EDIF()[id].cx, Carros.EDIF()[id].cy + 40, 0.8); }); craterEn(SITIO.x, SITIO.y + 20, 1.5); finDelJuego(); return; }
      empezarFase(f);
    }
  };
})();
