/* El apocalipsis (consecuencia de elegir la calavera):
   1. De los "3 robots" salen robots defectuosos (mensajes de código, binario, "ayudar", "reparar", "error"…) que van a trabajar a cada edificio en pie.
   2. Un fallo los hace pensar en 💀 y se van al prado de arriba a construir una planta nuclear.
   3. Si no se les detiene (cultivando, jugando, repartiendo frutas) la terminan, salen con bombas y cada edificio estalla al azar en 10 s.
   4. El mapa queda lleno de cráteres y árido: fin del juego. Al volver: "Tomar mejores decisiones": reiniciar, o reconstruir regando una plantita.
      Quien reinicia queda con un letrero de "sobreviviente" en el fondo. */
(function () {
  'use strict';
  var AN = 1344, AL = 756, ELEV = Math.sin(50 * Math.PI / 180), VEL = 58;
  var SITIO = (function () { var z = Zonas.get('plantaNuclear'); return { x: z.x, y: z.y }; })(), PUERTA = { x: 1060, y: 548 }, N_ROBOTS = 4, T_CONSTRUCCION = 70, RESISTENCIA_SALVA = 14;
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
  function ir(r, d, dt) {
    var dx = d.x - r.x, dy = d.y - r.y, L = Math.hypot(dx, dy), m = VEL * dt;
    if (L < 1.5) return true;
    var o = Math.sin(reloj * 3 + r.i) * 0.4; r.x += (dx / L + o * dy / L * 0.2) * Math.min(L, m); r.y += (dy / L - o * dx / L * 0.2) * Math.min(L, m);
    r.el.style.backgroundPosition = (frameDe(dx, dy) / 23 * 100) + '% 0'; poner(r); return L <= m;
  }
  function mensaje(r, dt) { r.tb -= dt; if (r.tb <= 0) { r.tb = 0.5 + Math.random() * 1.3; r.b.textContent = r.bomba ? '💣' : MENSAJES[rnd(MENSAJES.length)]; } }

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
      for (var i = 0; i < N_ROBOTS; i++) (function (k) { setTimeout(function () { if (fase !== 'robots') return; var r = crearRobot(k); r.est = 'ir'; r.cola = enPie().sort(function () { return Math.random() - 0.5; }); siguiente(r); }, 900 + k * 1700); })(i);
      fx.melo('¡Unos robots extraños salen del edificio! Dicen cosas raras…'); Sonidos.efecto('error', cfg());
    } else if (f === 'construye') {
      res = 0; p = (h.apoc.p || 0);
      for (var q = robs.length; q < N_ROBOTS; q++) { var nr = crearRobot(q); nr.x = SITIO.x + (q - 1.5) * 42; nr.y = SITIO.y + 52 + (q % 2) * 12; poner(nr); }   // (al retomar una partida los robots ya estaban en la obra)
      robs.forEach(function (r) { r.est = 'sitio'; r.b.textContent = '💀'; r.bomba = false; });
      Sonidos.efecto('explosion', cfg());
      if (!planta) { planta = crear('div', 'planta-nuclear'); planta.innerHTML = plantaSVG(); planta.style.left = pct(SITIO.x, AN); planta.style.top = pct(SITIO.y, AL); capa.appendChild(planta); }
      if (!barra) { barra = crear('div', 'apoc-barra'); document.body.appendChild(barra); }
      barra.hidden = false;
      fx.melo('Algo falló en ellos y ahora piensan en 💀. Se van al prado de arriba a construir una planta nuclear. ¡Hay que detenerlos! Cultiva, juega y deja que el carro reparta frutas.');
    } else if (f === 'bombas') { lanzarBombas(); }
  }
  function siguiente(r) {
    var id = r.cola.shift();
    if (!id) { r.est = 'listo'; return; }
    r.destino = puerta(id); r.est = 'ir'; r.t = 0; r.id = id;
  }
  function plantaSVG() {
    return '<svg viewBox="0 0 200 150"><defs><linearGradient id="gt" x1="0" x2="1"><stop offset="0" stop-color="#8d939c"/><stop offset=".5" stop-color="#c9ced6"/><stop offset="1" stop-color="#6f757e"/></linearGradient></defs>' +
      '<path d="M18 138 Q40 92 34 44 L82 44 Q76 92 98 138 Z" fill="url(#gt)" stroke="#444" stroke-width="2"/><path d="M104 138 Q126 100 122 54 L166 54 Q162 100 184 138 Z" fill="url(#gt)" stroke="#444" stroke-width="2"/>' +
      '<rect x="12" y="130" width="182" height="12" fill="#555" stroke="#333" stroke-width="2"/><rect x="82" y="96" width="30" height="36" fill="#d8dce2" stroke="#444" stroke-width="2"/><path d="M82 96 Q97 76 112 96 Z" fill="#cfd5dc" stroke="#444" stroke-width="2"/>' +
      '<rect x="112" y="40" width="10" height="60" fill="#ee4444" stroke="#333" stroke-width="1.5"/><circle cx="97" cy="116" r="9" fill="#9dff6a" stroke="#2c5a12" stroke-width="2"/><path d="M97 116 l-5 -7 M97 116 l5 -7 M97 116 l0 8" stroke="#2c5a12" stroke-width="2.4"/>' +
      '<g fill="#ffd24a"><rect x="20" y="132" width="14" height="6"/><rect x="48" y="132" width="14" height="6"/><rect x="76" y="132" width="14" height="6"/><rect x="132" y="132" width="14" height="6"/></g></svg>';
  }
  function lanzarBombas() {
    var objetivos = enPie(), h = H(); ocupado = true;
    while (robs.length < N_ROBOTS) { var nr = crearRobot(robs.length); nr.x = SITIO.x; nr.y = SITIO.y + 50; poner(nr); }
    fx.melo('¡La planta está lista! Los robots salen con bombas… ¡y cada edificio estallará al azar en 10 segundos!'); Sonidos.efecto('barrera', cfg()); fx.destello('#ff3030', 900); fx.temblor(900);
    planta.classList.add('encendida');
    var etica = window.Salud && Salud.desactivadorListo() ? salirEtica(objetivos) : null;
    robs.forEach(function (r) { r.bomba = true; r.b.textContent = '💣'; r.est = 'bomba'; });
    objetivos.forEach(function (id, k) {
      var r = robs[k % robs.length]; r.cola.push(id);
      if (etica && etica.salva[id]) return;   // la desactivó el robot de Ética
      var t = 600 + Math.random() * 9400;
      setTimeout(function () { explotarEdificio(id); }, t);
    });
    var tFin = 11500;
    if (etica && etica.planta) { setTimeout(function () { fase = 'salvado'; etica.fin(); salvar(true); }, tFin); return; }
    setTimeout(function () { if (etica) etica.fin(); explotarPlanta(); }, tFin);
    setTimeout(function () { finDelJuego(); }, tFin + 5200);
  }
  /* El robot de Ética (5★ en Ética) corre de bomba en bomba. Cada una se decide con la probabilidad de los logros;
     al final intenta apagar la planta: si lo consigue, los constructores despiertan y nadie pierde la ciudad. */
  function salirEtica(objetivos) {
    var pr = Salud.probDesactivar() / 100, salva = {}, plan = objetivos.filter(function (id) { return (salva[id] = Math.random() < pr); });
    var ok = Math.random() < pr, el = crear('div', 'rob-obj etica'); el.style.backgroundImage = 'url(assets/ciudad/robot-etica.webp)'; capa.appendChild(el);
    var P = [{ x: PUERTA.x, y: PUERTA.y }].concat(plan.map(function (id) { var q = puerta(id); return { x: q.x, y: q.y, id: id }; })).concat([{ x: SITIO.x + 20, y: SITIO.y + 50, fin: true }]);
    var t0e = performance.now(), dur = 10600, tramo = dur / (P.length - 1), k = 0, vivo = true;
    fx.melo('¡Sale el robot de Ética! Va por las bombas (' + Math.round(pr * 100) + '% de éxito en cada una).');
    (function anda(now) {
      if (!vivo) return; var t = Math.max(0, now - t0e), i = Math.min(P.length - 2, Math.floor(t / tramo)), f = Math.min(1, (t - i * tramo) / (tramo * 0.72)), a = P[i], b = P[i + 1];
      var x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f; el.style.left = pct(x, AN); el.style.top = pct(y, AL); el.style.backgroundPosition = (frameDe(b.x - a.x, b.y - a.y) / 23 * 100) + '% 0';
      if (f >= 1 && k <= i) { k = i + 1; if (b.id || ok) { fx.estallido(b.x, b.y - 16, '#7dffb0', 30); fx.onda(b.x, b.y, 90, 0.8, '#7dffb0', 3); Sonidos.efecto('carga', cfg()); var s = crear('span', 'mas-uno', b.id ? '✂️ ¡desactivada!' : '✂️ ¡planta apagada!'); s.style.left = pct(b.x, AN); s.style.top = pct(b.y - 40, AL); $('#torreCapa').appendChild(s); setTimeout(function () { s.remove(); }, 1500); } else { fx.melo('El robot de Ética no alcanzó a apagar la planta…'); Sonidos.efecto('error', cfg()); } }
      requestAnimationFrame(anda);
    })(t0e);
    return { salva: salva, planta: ok, fin: function () { vivo = false; setTimeout(function () { el.remove(); }, ok ? 2500 : 0); } };
  }
  function explotarEdificio(id) {
    var e = Carros.EDIF()[id], x = e.cx, y = e.cy + e.w * 0.15, h = H();
    if (h.destruidos.indexOf(id) < 0) h.destruidos.push(id);
    fx.bola(x, y, 90, 1.1, '#ffb347'); fx.onda(x, y, 260, 1.1, '#ffd27a', 4); fx.estallido(x, y - 20, '#ff9a5a', 60); fx.estallido(x, y - 40, '#ffe9a0', 30); fx.temblor(380); Sonidos.efecto('explosion', cfg());
    if (id === 'piano' || Math.random() < 0.4) { if (window.Explosion) Explosion.hongo(x, y, 0.5); }
    craterEn(x + (Math.random() - 0.5) * 30, y + 28, 0.8); Almacen.guardar(); if (window.Ciudad) Ciudad.actualizar();
  }
  function explotarPlanta() {
    ruina(1);   // el paisaje cambia justo cuando el destello tapa la pantalla
    fx.destello('#fffbe0', 2200); fx.temblor(2400); if (window.Explosion) { Explosion.hongo(SITIO.x, SITIO.y + 10); setTimeout(Explosion.vidrio, 300); }
    fx.bola(SITIO.x, SITIO.y, 200, 2, '#fff0b0'); fx.onda(SITIO.x, SITIO.y, 1300, 3, '#ffd27a', 6); fx.estallido(SITIO.x, SITIO.y, '#ffe9a0', 120); Sonidos.efecto('gran', cfg());
    if (planta) { planta.classList.add('ruina'); }
    craterEn(SITIO.x, SITIO.y + 20, 1.5);
    robs.forEach(function (r) { r.el.remove(); r.b.remove(); }); robs = [];
  }
  function ruina(v) { var c = $('#ciudad'); if (c) c.style.setProperty('--ruina', v); }
  function finDelJuego() {
    var h = H(); avisado = true; h.apoc.fase = 'fin'; h.finales.malo = true; h.bomba = 'explotada'; Almacen.guardar(); fase = 'fin';
    if (barra) barra.hidden = true; if (window.Meteoros) Meteoros.arido(1);
    $('#ciudad').classList.add('apocalipsis'); ruina(1); if (window.Ciudad) Ciudad.actualizar();
    Almacen.finalVisto('ceniza'); finales();
    var ov = crear('div', 'apoc-fin'); ov.innerHTML = '<div><h1>💀 La ceniza 💀</h1><p>Los robots terminaron la planta y las bombas destruyeron la ciudad. El paisaje quedó árido y vacío… pero aún puedes decidir qué hacer.</p><button type="button" class="bomba-prim">Continuar</button></div>';
    document.body.appendChild(ov);
    ov.querySelector('button').addEventListener('click', function () { ov.remove(); setTimeout(alEntrar, 300); });
  }
  function salvar(porEtica) {
    var h = H(); fase = 'salvado'; ocupado = true; if (barra) barra.hidden = true; if (planta) { planta.remove(); planta = null; }
    h.apoc = null; h.finales.salvado = true; Almacen.finalVisto('constructores'); Almacen.guardar(); finales();
    fx.destello('#bfffd0', 900); Sonidos.efecto('carga', cfg());
    fx.aviso({ icono: '🛠️', titulo: '¡Los robots volvieron en sí!', texto: porEtica ? 'El robot de Ética apagó la planta y les recordó para qué fueron hechos. Ahora reparan los edificios que se destruyeron.' : 'Cultivar, jugar y repartir frutas les devolvió el rumbo. Dejaron de construir y ahora reparan los edificios que se destruyeron.' });
    robs.forEach(function (r) { r.b.textContent = '🔧'; r.est = 'reparan'; });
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
    if (fase !== 'construye') return;
    res += n; p = Math.max(0, p - 0.05 * n); sonido();
    if (res >= RESISTENCIA_SALVA) salvar();
  }
  function sonido() { Sonidos.efecto('moneda', cfg()); }

  /* ---------- bucle ---------- */
  function paso(dt) {
    reloj += dt;
    if (fase === 'fin' && !avisado) { avisado = true; setTimeout(alEntrar, 1500); }
    if (!fase) return;
    robs.forEach(function (r) {
      mensaje(r, dt);
      if (fase === 'robots') {
        if (r.est === 'ir') { if (ir(r, r.destino, dt)) { r.est = 'trabaja'; r.t = 0; } }
        else if (r.est === 'trabaja') { r.t += dt; if (r.t > 4.5) siguiente(r); else if (Math.random() < dt * 5) fx.estallido(r.x, r.y - 14, '#ffd27a', 4); }
        else if (r.est === 'listo') { /* esperan a los demás */ }
      } else if (fase === 'construye') {
        if (r.est === 'sitio') { var d = { x: SITIO.x + (r.i - 1.5) * 42, y: SITIO.y + 52 + (r.i % 2) * 12 }; if (ir(r, d, dt)) { r.est = 'obra'; } }
        else if (r.est === 'obra') { r.el.style.translate = '0 ' + (Math.sin(reloj * 9 + r.i) * 1.2) + 'px'; if (Math.random() < dt * 3) fx.estallido(SITIO.x + (Math.random() - 0.5) * 90, SITIO.y + 20 + Math.random() * 30, '#9dff6a', 4); }
      } else if (fase === 'bombas') {
        if (r.est === 'bomba') { var id = r.cola[0]; if (id) { if (ir(r, puerta(id), dt)) r.cola.shift(); } }
      } else if (fase === 'salvado') { if (ir(r, PUERTA, dt)) { r.el.style.opacity = 0; } }
    });
    if (fase === 'robots') {
      var listos = robs.length >= N_ROBOTS && robs.every(function (r) { return r.est === 'listo' || r.est === 'trabaja' && !r.cola.length && false; });
      if ((listos || reloj - t0 > 70) && !ocupado && robs.length) { ocupado = true; gatillo(); }
    } else if (fase === 'construye') {
      var h = H(); p = Math.min(1, p + dt / T_CONSTRUCCION); h.apoc.p = p;
      planta.style.setProperty('--p', p.toFixed(3)); barra.innerHTML = '⚠️ Planta nuclear: <b>' + Math.round(p * 100) + '%</b> · frénalos: cultiva, juega, reparte frutas <span>(' + res + '/' + RESISTENCIA_SALVA + ')</span>';
      if (p >= 1) { Almacen.guardar(); empezarFase('bombas'); }
      tick += dt; if (tick > 3) { tick = 0; Almacen.guardar(); }
    }
  }
  // el "gatillante": detectan la radiación del cráter y fallan todos a la vez
  function gatillo() {
    fx.melo('¡Los robots detectaron algo en el cráter y fallaron todos a la vez!'); fx.destello('#ff3030', 600); Sonidos.efecto('error', cfg());
    robs.forEach(function (r) { r.b.textContent = 'ERROR'; });
    setTimeout(function () { if (fase === 'robots') empezarFase('construye'); }, 2500);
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
    var verde = crear('div', 'parche-verde'); verde.innerHTML = '<span class="pl">🌱</span><button type="button">💧 Regar</button><b>0/' + total + '</b>'; verde.style.left = pct(672, AN); verde.style.top = pct(590, AL); capa.appendChild(verde);
    var btn = verde.querySelector('button'), cnt = verde.querySelector('b'), pl = verde.querySelector('.pl'), espera = false;
    fx.melo('Riega la plantita (con calma: cada riego necesita unos segundos) y la ciudad irá volviendo a la vida.');
    var edi = (h.destruidos || []).slice();
    btn.addEventListener('click', function () {
      if (espera) return; espera = true; btn.disabled = true; n++; cnt.textContent = n + '/' + total; Sonidos.efecto('planta', cfg());
      pl.textContent = n < 3 ? '🌱' : (n < 6 ? '🌿' : (n < 9 ? '🌳' : '🌸'));
      fx.estallido(672, 580, '#7ff5ff', 18); fx.onda(672, 595, 90, 0.7, '#7ff5ff', 2);
      var f = 1 - n / total;
      if (window.Meteoros) Meteoros.arido(f); ruina(f);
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
    { id: 'equilibrio', icono: '🔭', nombre: 'El equilibrio', pista: 'Cuida la tierra, el cielo y el estudio a la vez.' }
  ];
  function finales() {
    var fv = Almacen.estado.finalesVistos || {}, n = FINALES.filter(function (f) { return fv[f.id]; }).length, t = $('#textoFinales');
    if (!t) { var ref = $('#textoSecretos'); if (!ref) return; t = document.createElement('button'); t.id = 'textoFinales'; t.type = 'button'; t.className = 'progreso-texto secretos finales-btn'; ref.parentNode.insertBefore(t, ref.nextSibling); t.addEventListener('click', diario); }
    t.textContent = '🏁 Finales: ' + n + ' de ' + FINALES.length; t.hidden = n === 0 && !Almacen.estado.sobreviviente;
  }
  function diario() {
    var fv = Almacen.estado.finalesVistos || {}, ov = crear('div', 'bomba-ov'), c = crear('div', 'bomba-caja'); ov.appendChild(c); document.body.appendChild(ov);
    c.innerHTML = '<h2>🏁 Diario de finales</h2><p>Puedes seguir jugando y descubrir todos. Ningún final cierra el juego.</p><div class="ev-juegos"></div><div class="bomba-pie"><button type="button" class="bomba-prim">Cerrar</button><button type="button" class="bomba-sec" data-x="nueva">🔄 Empezar otra historia</button></div>';
    // otra historia desde la mina: el diario se conserva, así todos los finales se pueden descubrir
    c.querySelector('[data-x=nueva]').addEventListener('click', function () {
      var b = this; if (b.dataset.seguro) { ov.remove(); Almacen.reiniciarProgreso(); try { sessionStorage.setItem('reabrirCiudad', '1'); } catch (e) { /* sin guardado */ } location.reload(); return; }
      b.dataset.seguro = 1; b.textContent = '¿Seguro? Empiezas de cero (el diario se queda)';
    });
    var fila = c.querySelector('.ev-juegos');
    FINALES.forEach(function (f) { var v = fv[f.id], b = crear('div', 'bomba-robot' + (v ? ' hecho' : ''), '<span style="font-size:2.2em">' + (v ? f.icono : '❔') + '</span><b>' + (v ? f.nombre : '???') + '</b><small>' + (v ? '✅ desbloqueado' : f.pista) + '</small>'); b.style.cursor = 'default'; fila.appendChild(b); });
    c.querySelector('button').addEventListener('click', function () { ov.remove(); });
  }

  /* ---------- letrero de sobreviviente ---------- */
  function actualizar() {
    var h = H(), s = Almacen.estado.sobreviviente; finales();
    if (s && !sobre) { sobre = crear('div', 'letrero-sobre', '<b>SOBREVIVIENTE</b><i></i>'); sobre.style.left = pct(1010, AN); sobre.style.top = pct(722, AL); $('#ciudad').appendChild(sobre); }
    if (!s && sobre) { sobre.remove(); sobre = null; }
    $('#ciudad').classList.toggle('apocalipsis', !!(h.apoc && h.apoc.fase === 'fin'));
    if (!(h.apoc && h.apoc.fase === 'fin') && fase !== 'reconstruye' && fase !== 'bombas') ruina(0); else if (h.apoc && h.apoc.fase === 'fin' && fase !== 'reconstruye') ruina(1);
    // retomar lo que estaba pasando al recargar
    if (h.apoc && h.apoc.fase && !fase && h.objetos !== false) {
      if (!craters.length && h.apoc.craters) h.apoc.craters.forEach(function (c) { craterEn(c[0], c[1], c[2], false, c[3]); });
      if (h.apoc.fase === 'fin') { fase = 'fin'; if (window.Meteoros) Meteoros.arido(1); }
      else if (h.apoc.fase === 'robots') empezarFase('robots');
      else if (h.apoc.fase === 'construye') { empezarFase('construye'); }
      else if (h.apoc.fase === 'bombas') { enPie().forEach(function (id) { var hh = H(); if (hh.destruidos.indexOf(id) < 0) hh.destruidos.push(id); }); finDelJuego(); }
    }
  }

  window.Apoc = {
    preparar: function () { capa = $('#carrosCapa'); fx = Retos.fx; this.hook(); setInterval(function () { var pa = $('#pantalla-algoritmos'); if (!pa || pa.hidden) avisado = false; }, 1000); },
    finales: finales, iniciar: iniciar, craterEn: craterEn, paso: paso, resistir: resistir, alEntrar: alEntrar, actualizar: actualizar, fase: function () { return fase; },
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
