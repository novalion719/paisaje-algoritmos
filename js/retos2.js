/* Desafíos y secretos de cada rama (ninguno bloquea nada):
   Cielo   – la constelación (unir las estrellas como en la losa de los fundadores) · saludar 5 veces al ovni deja un regalo
   Taller  – el carro de los fundadores (poner los engranajes que encajan) · tocar los robots rojo → azul → amarillo los hace bailar
   Torre   – la noche sin cristal (traer otro, o esperar y mirar) · (la estrellita secreta está en cristal.js)
   Mina    – los dibujos de la piedra (historia de los fundadores) · tres golpes seguidos: alguien contesta
   Tierra  – la zanahoria gigante que cargan los robots · (la semilla ancestral está en ancestral.js)
   Tras un final bueno – explorar el fondo de la mina, sacar el gran cristal y llevarlo al centro de investigación: queda como patrimonio.
   h.retos2 = { cons, dorado, noche, excavado, zanahoria, ovni, baile, ojos } · h.patrimonio = null | 'carro' | { x, y, tipo, casa } · h.fragmento = { x, y } */
(function () {
  'use strict';
  var AN = 1344, AL = 756, NS = 'http://www.w3.org/2000/svg', CORTO = { piano: 'Artes', receta: 'Cultura', robot: 'Ingeniería', arbol: 'Biología', robots: 'Ética', libro: 'Lenguaje' };
  var fx = null, els = {}, tZana = 200, tOvni = 60, saludos = 0;
  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  function R() { var h = H(); return (h.retos2 = h.retos2 || {}); }
  function cfg() { return Almacen.estado.config; }
  function pct(v, k) { return (v / k * 100) + '%'; }
  function crear(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.innerHTML = x; return e; }
  function en(e, x, y) { e.style.left = pct(x, AN); e.style.top = pct(y, AL); return e; }
  function boton(c, html, lab, f) { var b = crear('button', c, html); b.type = 'button'; b.setAttribute('aria-label', lab); b.addEventListener('click', function (e) { e.stopPropagation(); f(e); }); return b; }
  function caja(cls, html) { var ov = crear('div', 'bomba-ov'), c = crear('div', 'bomba-caja ' + cls, html); ov.appendChild(c); document.body.appendChild(ov); ov.c = c; ov.q = function (s) { return c.querySelector(s); }; var z = c.querySelector('[data-x=no]'), quita = ov.remove.bind(ov); if (z) z.addEventListener('click', function () { ov.remove(); });
    // Escape también cierra; ov.alCerrar se cumple una sola vez
    ov.remove = function () { if (!ov.isConnected) return; quita(); removeEventListener('keydown', esc); var f = ov.alCerrar; ov.alCerrar = null; if (f) f(); }; function esc(e) { if (e.key === 'Escape') ov.remove(); } addEventListener('keydown', esc); return ov; }
  function listo(k) { R()[k] = true; Almacen.guardar(); }
  function calma() { var h = H(); return Ciudad.creada() && !(h.apoc && h.apoc.fase) && !h.corrupcion && h.bomba !== 'descontrolada'; }

  /* ================= MINA: los dibujos de la piedra ================= */
  var DIBUJOS = ['Hay un dibujo tallado en la piedra: una ciudad inmensa alrededor de una torre. Arriba brilla un cristal verde, y todas las calles llevan a él.',
    'Más abajo hay otro dibujo: el cristal verde estalla en pedazos. Quien lo talló golpeó tan fuerte que partió la roca.',
    'El último dibujo: ya no hay torre, solo arena y un brote. Al lado, alguien talló una mano abierta.'];
  function piedra(n, a) { var h = H(); h.lore = Math.max(h.lore || 0, n); Almacen.guardar(); fx.aviso({ icono: '<img class="lore-img" alt="Dibujo en la piedra" src="assets/ciudad/lore-' + n + '.webp">', titulo: a[0] + ' ' + a[1], texto: '<i>' + DIBUJOS[n - 1] + '</i><br>' + a[2] }); }
  // tres golpes seguidos en la mina: alguien contesta desde lo oscuro
  var golpes = [];
  function golpe() {
    var n = performance.now(); golpes = golpes.filter(function (t) { return n - t < 2200; }); golpes.push(n); if (golpes.length < 3 || !Ciudad.creada() || els.ojos) return; golpes = [];
    var b = Zonas.get('minaBoca'), e = en(crear('div', 'ojos-mina', '<i></i><i></i>'), b.x, b.y); $('#torreCapa').appendChild(e); els.ojos = e; Sonidos.efecto('barrera', cfg()); fx.melo(R().ojos ? 'Los ojos te saludan otra vez.' : 'Toc, toc, toc… ¡Alguien contestó desde lo oscuro!'); listo('ojos'); setTimeout(function () { e.remove(); els.ojos = null; }, 5200);
  }

  /* ================= MINA: explorar el fondo (solo tras un final bueno) =================
     Un robotito cava con una lámpara. El detector dice frío, tibio o caliente. Hay rocas duras y pilas. */
  var COL = 9, FIL = 6;
  function excavar() {
    var ov = caja('excava', '<h2>🔎 El fondo de la mina</h2><p>Un gran cristal está enterrado aquí. Toca un bloque de borde amarillo (o usa las flechas) para cavar. SI el detector dice <b>caliente</b>, ENTONCES está cerca.</p><div class="ex-info"><span class="ex-det"></span><span class="ex-luz"></span></div><div class="ex-mesa"></div><p class="ex-dice" role="status">Cada paso gasta lámpara 🔦. Las pilas 🔋 la recargan.</p><div class="bomba-pie"><button type="button" class="bomba-sec" data-x="no">Salir</button></div>'), M, r, luz, meta, fin = false;
    function dice(t) { ov.q('.ex-dice').textContent = t; }
    function dist(x, y) { return Math.abs(x - meta[0]) + Math.abs(y - meta[1]); }
    function nuevo() {
      var ok, n = 0; do { M = []; for (var j = 0; j < FIL; j++) { M.push([]); for (var i = 0; i < COL; i++) M[j].push(Math.random() < 0.2 ? 'dura' : 'tierra'); } r = [4, 0]; M[0][4] = 'aire'; meta = [Math.floor(Math.random() * COL), 3 + Math.floor(Math.random() * 3)]; M[meta[1]][meta[0]] = 'tierra'; ok = pasos(); } while ((ok < 4 || ok > 14) && ++n < 300);
      for (var k = 0; k < 3; k++) { var x = Math.floor(Math.random() * COL), y = 1 + Math.floor(Math.random() * (FIL - 1)); if (M[y][x] === 'tierra' && (x !== meta[0] || y !== meta[1])) M[y][x] = 'pila'; } luz = 22; pinta();
    }
    function pasos() { var D = {}, Q = [r]; D[r] = 0; while (Q.length) { var p = Q.shift(); if (p[0] === meta[0] && p[1] === meta[1]) return D[p]; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var x = p[0] + d[0], y = p[1] + d[1]; if (x < 0 || y < 0 || x >= COL || y >= FIL || M[y][x] === 'dura' || D[[x, y]] !== undefined) return; D[[x, y]] = D[p] + 1; Q.push([x, y]); }); } return 99; }
    function pinta() {
      var d = dist(r[0], r[1]), h = ''; for (var j = 0; j < FIL; j++) for (var i = 0; i < COL; i++) { var cerca = Math.abs(i - r[0]) + Math.abs(j - r[1]), aqui = i === r[0] && j === r[1]; h += '<button type="button" class="ex-b ' + (M[j][i] === 'pila' ? 'tierra pila' : M[j][i]) + (cerca === 1 ? ' junto' : '') + (cerca <= 2 || M[j][i] === 'aire' ? ' ve' : '') + '" data-p="' + i + ',' + j + '" aria-label="' + (aqui ? 'El robot' : M[j][i]) + '">' + (aqui ? '<span class="ex-rob"></span>' : '') + (fin && i === meta[0] && j === meta[1] ? '<img alt="" src="assets/ciudad/cristal-grande-blanco.webp">' : '') + '</button>'; }
      ov.q('.ex-mesa').innerHTML = h; ov.q('.ex-det').innerHTML = d <= 2 ? '🔥 ¡Caliente!' : (d <= 4 ? '🌤️ Tibio' : '❄️ Frío'); ov.q('.ex-det').dataset.t = d <= 2 ? 2 : (d <= 4 ? 1 : 0); ov.q('.ex-luz').innerHTML = '🔦 <u><i style="width:' + Math.min(100, luz / 22 * 100) + '%"></i></u>';
    }
    function ir(x, y) {
      if (fin || x < 0 || y < 0 || x >= COL || y >= FIL) return; var l = Math.abs(x - r[0]) + Math.abs(y - r[1]), antes = dist(r[0], r[1]); if (!l) return; if (l > 1) { dice('Solo puedes cavar en los bloques que tocan al robot.'); return; } if (M[y][x] === 'dura') { Sonidos.efecto('error', cfg()); dice('Esa roca gris es muy dura. Rodéala.'); return; }
      var pila = M[y][x] === 'pila'; if (pila) { luz += 7; Sonidos.efecto('carga', cfg()); } else Sonidos.efecto(M[y][x] === 'aire' ? 'chispa' : 'barrera', cfg()); M[y][x] = 'aire'; r = [x, y]; luz--; if (dist(x, y) === 0) { fin = true; pinta(); hallado(); return; } pinta(); dice((pila ? 'Una pila: la lámpara dura más. ' : '') + (dist(x, y) < antes ? 'Te acercas.' : 'Te alejas.')); if (luz <= 0) { r = [4, 0]; luz = 22; pinta(); Sonidos.efecto('error', cfg()); dice('Se apagó la lámpara: el robot subió a recargarla. Tus túneles siguen abiertos y el cristal no se ha movido.'); }
    }
    function hallado() { Sonidos.efecto('final', cfg()); ov.alCerrar = premio; setTimeout(function () { ov.remove(); }, 1500); }
    function premio() { var h = H(), b = Zonas.get('minaBoca'); listo('excavado'); h.patrimonio = 'carro'; Almacen.guardar(); fx.temblor(600); fx.estallido(b.x, b.y, '#ffffff', 60); Carros.actualizar(); Mina.pintar(); fx.aviso({ icono: '<img class="mina-bomba" alt="" src="assets/ciudad/cristal-grande-blanco.webp">', titulo: '¡Encontraste el gran cristal!', texto: 'La torre ya no lo necesita. Llévalo al centro de investigación, en el prado de arriba: allí lo cuidarán para estudiarlo.' }); }
    ov.q('.ex-mesa').addEventListener('click', function (e) { var b = e.target.closest('.ex-b'); if (b) { var p = b.dataset.p.split(','); ir(+p[0], +p[1]); } }); nuevo();
    addEventListener('keydown', function te(e) { if (!ov.isConnected) { removeEventListener('keydown', te); return; } var D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (D) { e.preventDefault(); ir(r[0] + D[0], r[1] + D[1]); } });
    ov.__resolver = function () { r = [meta[0], meta[1] - 1]; ir(meta[0], meta[1]); }; ov.__estado = function () { return { r: r, meta: meta, luz: luz, M: M, min: pasos() }; }; return ov;
  }
  // el pequeño edificio que guarda el cristal
  var CASA_SVG = '<svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="mu1" x1="0" x2="1"><stop offset="0" stop-color="#cfc6b4"/><stop offset="1" stop-color="#8f8778"/></linearGradient><radialGradient id="mu2" cx=".35" cy=".3"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".5" stop-color="#9fd8ff" stop-opacity=".25"/><stop offset="1" stop-color="#5aa0d8" stop-opacity=".5"/></radialGradient></defs><ellipse cx="60" cy="110" rx="56" ry="9" fill="rgba(0,0,0,.38)"/><path d="M8 104h104v7H8zM14 97h92v7H14z" fill="#a69d8a"/><path d="M8 104h104v2H8zM14 97h92v2H14z" fill="#e2dac8"/><rect x="20" y="68" width="80" height="29" fill="#5c5547"/><rect x="50" y="74" width="20" height="23" fill="#ffd98a"/><g fill="url(#mu1)"><rect x="22" y="66" width="8" height="31"/><rect x="38" y="66" width="8" height="31"/><rect x="74" y="66" width="8" height="31"/><rect x="90" y="66" width="8" height="31"/></g><path d="M15 57h90v10H15z" fill="#b8ae9b"/><path d="M15 57h90v3H15z" fill="#efe8d8"/><path d="M28 57a32 34 0 0 1 64 0z" fill="url(#mu2)" stroke="#e8f4ff" stroke-width="2"/><path d="M60 23v34M41 30q-6 12-6 27M79 30q6 12 6 27" stroke="#dff0ff" stroke-width="1.4" fill="none" opacity=".7"/></svg><img alt="" src="assets/ciudad/cristal-grande-blanco.webp">';
  // el gran fragmento del cristal (cuando se desestabilizó) y la base de piedra donde flota el cristal entero
  var FRAGMENTO = '<svg viewBox="0 0 60 84" aria-hidden="true"><defs><linearGradient id="fr1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd9e6"/><stop offset=".3" stop-color="#fff6c8"/><stop offset=".55" stop-color="#c8ffe4"/><stop offset=".8" stop-color="#c4e2ff"/><stop offset="1" stop-color="#e6ccff"/></linearGradient></defs><path d="M27 2L46 24L52 60L36 82L18 78L8 46L14 18z" fill="url(#fr1)" stroke="#fff" stroke-width="2"/><path d="M27 2L30 40L18 78M30 40L52 60M30 40L8 46M30 40L46 24" stroke="#fff" stroke-width="1.6" fill="none" opacity=".85"/><path d="M27 2L30 40L14 18z" fill="#fff" opacity=".45"/></svg>';
  var PIEDRA = '<svg viewBox="0 0 120 40" aria-hidden="true"><ellipse cx="60" cy="31" rx="46" ry="8" fill="rgba(0,0,0,.35)"/><path d="M24 14q36 12 72 0v10q-36 15-72 0z" fill="#8f8778"/><ellipse cx="60" cy="14" rx="36" ry="8" fill="#cfc6b4"/></svg>';
  /* El lugar de memoria, en el prado de arriba. h.patrimonio = { x, y, tipo: 'entero' | 'fragmento', casa }
     entero    = se sacó de la mina (o lo descubrió una bomba) y se llevó allí: flota completo
     fragmento = se desestabilizó en la torre y un gran pedazo cayó justo allí
     El pequeño edificio se construye cuando la historia llega a un final bueno. */
  function finBueno() { return !!(window.Torre && Torre.esperanzada && Torre.esperanzada()); }
  function museo(callado) {
    var h = H(), z = Zonas.get('patrimonio'), llega = h.patrimonio === 'carro' || h.blanco === 'carro';
    if (llega) { if (h.blanco === 'carro') h.blanco = 'patrimonio'; h.patrimonio = { x: z.x, y: z.y, tipo: 'entero', casa: finBueno() }; Almacen.guardar(); Carros.actualizar(); if (window.Mina) Mina.pintar(); callado = false; }
    var q = h.patrimonio || (h.fragmento ? { tipo: 'fragmento', casa: false } : null); if (!q || (window.Cristal && Cristal.volando())) return; var tipo = q.tipo || 'entero', casa = q.casa !== false, k = tipo + casa; if (els.museo && els.museo.dataset.k === k) return; if (els.museo) { els.museo.remove(); els.museo = null; }
    var cr = tipo === 'fragmento' ? FRAGMENTO.replace('<svg ', '<svg class="fr" ').replace(/fr1/g, 'fr2') : '<img alt="" src="assets/ciudad/cristal-grande-blanco.webp">';
    var b = els.museo = en(boton('museo ' + tipo + (casa ? ' con-casa' : ' solo') + (callado ? '' : ' nace'), (casa ? CASA_SVG.replace(/<img.*$/, '') : (tipo === 'entero' ? PIEDRA : '')) + cr, casa ? 'El cristal, patrimonio de la humanidad' : 'El gran cristal, en el prado', verMuseo), z.x, z.y); b.dataset.k = k; b.style.width = pct(z.w || 96, AN); $('#carrosAtras').parentNode.insertBefore(b, $('#escena')); if (callado) return;
    Sonidos.efecto('final', cfg()); fx.onda(z.x, z.y, 220, 1.4, '#ffffff', 5); fx.estallido(z.x, z.y - 40, '#fff6c0', 70);
    if (casa) setTimeout(verMuseo, 2400); else fx.aviso({ icono: '<img class="mina-bomba" alt="" src="assets/ciudad/cristal-grande-blanco.webp">', titulo: 'El cristal descansa en el prado', texto: 'Aquí no mueve nada: flota tranquilo para que cualquiera lo mire y lo estudie.' });
  }
  // con un final bueno, el cristal o su fragmento reciben su pequeño edificio
  function memoria(dt) {
    var h = H(); if (!finBueno()) return; if (h.blanco === 'carro') { h.blanco = 'patrimonio'; h.patrimonio = 'carro'; Almacen.guardar(); Carros.actualizar(); return; }
    if (h.blanco === 'torre') { h.blanco = 'gastado'; Almacen.guardar(); var P = Torre.puntos(); setTimeout(function () { Cristal.fragmento(P.cx, P.cy + 24); }, $('#ciudad').classList.contains('luz-viva') ? 300 : 3600); return; }   // se rompe en el final: su fragmento cae en el prado
    if (!$('#ciudad').classList.contains('luz-viva') || $('.ret-aviso, .bomba-ov') || Cristal.volando()) return; if (!(h.patrimonio ? h.patrimonio.casa === false : h.fragmento)) return;
    tCasa += dt; if (tCasa < 3) return; tCasa = 0; if (!h.patrimonio) h.patrimonio = { x: h.fragmento.x, y: h.fragmento.y, tipo: 'fragmento' }; h.patrimonio.casa = true; Almacen.guardar(); museo();
  }
  var tCasa = 0;
  function verMuseo() {
    var h = H(), q = h.patrimonio || {}, frag = q.tipo === 'fragmento' || !h.patrimonio; if (!q.casa && q.casa !== undefined || !h.patrimonio) { fx.melo(frag ? 'Un pedazo del gran cristal. Brilla con todos los colores.' : 'El gran cristal flota tranquilo. Aquí se puede mirar sin que nadie dependa de él.'); return; }
    var foto = frag ? '<div class="frag-foto">' + FRAGMENTO.replace(/fr1/g, 'fr3') + '</div>' : '<img class="mina-bomba" alt="El gran cristal transparente" src="assets/ciudad/cristal-grande-blanco.webp">';
    caja('pagina memoria', '<h2>🏛️ Patrimonio de la humanidad</h2>' + foto + '<p>' + (frag ? 'Este pedazo es lo que quedó del último gran cristal.' : 'El último gran cristal flota aquí, completo.') + ' Ya no mueve la ciudad: ahora la gente lo estudia y recuerda su historia.</p><div class="tres-dibujos">' + ['Los fundadores y su cristal verde', 'La noche en que se rompió', 'La primera planta después del desierto'].map(function (x, i) { return '<figure><img alt="" src="assets/ciudad/lore-' + (i + 1) + '.webp"><figcaption>' + x + '</figcaption></figure>'; }).join('') + '</div><ul class="tres-cristales"><li><b style="color:#5fe08a">Verde.</b> El de los fundadores. La tierra crecía rápido, pero olvidaron el cielo.</li><li><b style="color:#6fc4ff">Azul.</b> El tuyo, al comenzar. Unía la ciudad con el cielo.</li><li><b style="color:#fff">Transparente.</b> Llenaba todo de colores… por un rato.</li></ul><div class="bomba-pie"><button type="button" class="bomba-prim" data-x="no">Volver al mapa</button></div>');
  }

  /* ================= TORRE: la noche sin cristal ================= */
  function encendidos() { return Object.keys(CORTO).filter(function (id) { return (H().destruidos || []).indexOf(id) < 0 && Almacen.estado.actividades[id].estrellas > 0; }); }
  function sinCristal(ultimo) {
    if (R().noche || (H().observatorio || 0) >= 4 || H().finales.bueno) return;
    (function espera() { if (document.querySelector('.ret-aviso, .bomba-ov, .apoc-fin')) { setTimeout(espera, 500); return; } if (!H().torreRota || !calma()) return;
      var ov = caja('pagina', '<h2>🌙 La torre quedó sin cristal</h2><p>¿Qué hacemos?</p><div class="dos-caminos">' + (ultimo ? '' : '<button type="button" class="bomba-robot" data-x="mina">⛏️<b>Traer otro cristal</b><small>Dicen que en la mina queda uno.</small></button>') + '<button type="button" class="bomba-robot" data-x="mirar">🌙<b>Esperar y mirar</b><small>Pasar una noche sin cristal, a ver qué pasa.</small></button></div><div class="bomba-pie"><button type="button" class="bomba-sec" data-x="no">Seguir jugando</button></div>');
      var m = ov.q('[data-x=mina]'); if (m) m.addEventListener('click', function () { ov.remove(); fx.melo('Lleva la vagoneta a la mina. En el fondo brilla algo grande.'); }); ov.q('[data-x=mirar]').addEventListener('click', function () { ov.remove(); noche(); }); })();
  }
  function noche() {
    var L = encendidos(), P = window.Torre.puntos().top, c = $('#ciudad'), i = 0, seg = window.__nocheSeg || 3.2; c.classList.add('noche-larga'); fx.melo('Cae la noche. Mira los edificios…');
    var rel = en(crear('div', 'noche-luna', '🌙'), 60, 60); $('#torreCapa').appendChild(rel); if (rel.animate) rel.animate([{ left: '4%', top: '14%' }, { left: '50%', top: '4%' }, { left: '95%', top: '14%' }], { duration: (L.length + 2) * seg * 1000, fill: 'forwards' });
    setTimeout(function sig() {
      if (i < L.length) { var id = L[i++], p = P[id]; fx.onda(p[0], p[1] + 50, 130, 1.3, '#ffe680', 4); fx.estallido(p[0], p[1] + 30, '#ffe680', 26); Sonidos.efecto('moneda', cfg()); var f = en(crear('span', 'mas-uno', '💡 ' + CORTO[id]), p[0], p[1]); $('#torreCapa').appendChild(f); setTimeout(function () { f.remove(); }, 2600); setTimeout(sig, seg * 1000); return; }
      setTimeout(function () { rel.remove(); c.classList.remove('noche-larga'); if (!L.length) { fx.aviso({ icono: '🌙', titulo: 'Una noche muy oscura', texto: 'No quedó ningún edificio encendido. Juega en uno y mira qué pasa.' }); return; }
        listo('noche'); Salud.subeCielo(10); Esperanza.sube(15); fx.aviso({ icono: '💡', titulo: L.length === 1 ? '1 edificio pasó la noche encendido' : L.length + ' edificios pasaron la noche encendidos', texto: 'No había cristal en la torre. Los que siguieron con luz son los que tienen estrellas. El Cielo subió 10 puntos.' }); }, seg * 500);
    }, seg * 1000);
  }

  /* ================= CIELO: la constelación =================
     Una losa de los fundadores muestra un dibujo. En el cielo están las mismas estrellas (y cuatro que no son del dibujo): hay que unirlas igual. */
  // un telescopio: pata, centro, ocular (2), lente (2), otra pata
  var TEL = [[34, 92], [54, 56], [20, 74], [13, 60], [76, 18], [88, 36], [76, 92]], UNE = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 1], [1, 6]], OTRAS = [[30, 22], [52, 78], [93, 66], [50, 10]];
  function constelacion() {
    var ov = caja('cielo-caja', '<h2>✨ La losa de los fundadores</h2><p class="cons-dice" role="status">Une las estrellas del cielo hasta formar el dibujo de la losa. Toca una estrella y luego la siguiente.</p><div class="cons-dos"><figure><svg class="losa-svg" viewBox="0 0 104 104" role="img" aria-label="El dibujo de la losa: siete puntos unidos por siete líneas"><path d="M6 4L40 1L97 5L103 38L100 99L58 103L5 100L1 52Z" fill="#8b8271" stroke="#4d463a" stroke-width="2"/><g class="mod"></g></svg><figcaption>La losa</figcaption></figure><figure><svg class="cons" viewBox="0 0 104 104" role="group" aria-label="El cielo"><g class="lin"></g><g class="est"></g></svg><figcaption>El cielo</figcaption></figure></div><div class="bomba-pie"><button type="button" class="bomba-sec" data-x="no">Después</button></div>'), hechas = {}, sel = null, fallos = 0, fin = false;
    var ge = ov.q('.est'), gl = ov.q('.lin'), pol = '', todas = TEL.concat(OTRAS), dice = ov.q('.cons-dice'), clave = function (a, b) { return Math.min(a, b) + '-' + Math.max(a, b); }, V = {}; UNE.forEach(function (u) { V[clave(u[0], u[1])] = u; });
    for (var i = 0; i < 46; i++) pol += '<circle cx="' + (Math.random() * 104).toFixed(1) + '" cy="' + (Math.random() * 104).toFixed(1) + '" r=".35" fill="#8fb4ff"/>';
    function linea(u, c) { var a = todas[u[0]], b = todas[u[1]]; return '<line class="' + c + '" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>'; }
    function pinta() {
      gl.innerHTML = pol + Object.keys(hechas).map(function (k) { return linea(V[k], 'une'); }).join('');
      // tras dos errores, la losa señala un trazo que falta
      var falta = UNE.filter(function (u) { return !hechas[clave(u[0], u[1])]; }), ay = fallos >= 2 ? (falta.filter(function (u) { return u.indexOf(sel) >= 0; })[0] || falta[0]) : null;
      ov.q('.mod').innerHTML = UNE.map(function (u) { return linea(u, (hechas[clave(u[0], u[1])] ? 'ya' : '') + (u === ay ? ' ayuda' : '')); }).join('') + TEL.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.4"/>'; }).join('');
      Array.prototype.forEach.call(ge.children, function (e, i) { e.classList.toggle('va', i === sel); e.classList.toggle('si', UNE.some(function (u) { return u.indexOf(i) >= 0 && hechas[clave(u[0], u[1])]; })); });
    }
    todas.forEach(function (p, i) { var g = document.createElementNS(NS, 'g'), r = i < 7 ? 2.7 : 2.1; g.setAttribute('class', 'es'); g.setAttribute('data-i', i); g.setAttribute('role', 'button'); g.setAttribute('tabindex', '0'); g.setAttribute('aria-label', 'Estrella ' + (i + 1)); g.innerHTML = '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="8" fill="transparent"/><circle class="hal" cx="' + p[0] + '" cy="' + p[1] + '" r="' + r * 1.7 + '"/><circle class="nuc" cx="' + p[0] + '" cy="' + p[1] + '" r="' + r + '"/>'; ge.appendChild(g); });
    function cual(e) { var g = e && e.closest && e.closest('.es'); return g && ge.contains(g) ? +g.getAttribute('data-i') : -1; }
    // también se puede arrastrar de una estrella a otra
    ge.addEventListener('pointerdown', function (e) { var a = cual(e.target); if (a < 0) return; e.preventDefault(); if (e.target.releasePointerCapture) try { e.target.releasePointerCapture(e.pointerId); } catch (z) { /* prueba */ } tocar(a); });
    ov.addEventListener('pointerup', function (e) { var b = cual(document.elementFromPoint(e.clientX, e.clientY)); if (b >= 0 && sel !== null && b !== sel) tocar(b); });
    ge.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); var a = cual(e.target); if (a >= 0) tocar(a); } });
    function tocar(i) {
      if (fin) return; if (i >= 7) { fallos++; Sonidos.efecto('error', cfg()); dice.textContent = 'Esa estrella no está en la losa. Compara los dos dibujos.'; pinta(); return; }
      if (sel === null) { sel = i; Sonidos.efecto('chispa', cfg()); dice.textContent = 'Ahora toca la estrella con la que se une en la losa.'; pinta(); return; }
      if (sel === i) return;
      var k = clave(sel, i); if (!V[k]) { fallos++; sel = i; Sonidos.efecto('chispa', cfg()); dice.textContent = 'En la losa esas dos no están unidas. Sigues desde la última que tocaste.'; pinta(); return; }
      sel = i; if (hechas[k]) { pinta(); return; } hechas[k] = 1; fallos = 0; var n = Object.keys(hechas).length; Sonidos.efecto('estrella', cfg()); dice.textContent = 'Bien: ' + n + ' de 7 líneas.'; pinta(); if (n === 7) gana();
    }
    function gana() { fin = true; sel = null; pinta(); ov.q('h2').textContent = '🔭 ¡Es un telescopio!'; dice.textContent = 'Los fundadores miraban el cielo con uno igual… antes de olvidarlo.'; ov.q('.bomba-pie').innerHTML = '<button type="button" class="bomba-prim">Volver al mapa</button>'; Sonidos.efecto('final', cfg()); listo('cons'); var b = ov.q('.bomba-pie button'); b.addEventListener('click', function () { ov.remove(); }); b.focus(); }
    // el premio llega al cerrar, sea con el botón o con Escape
    ov.alCerrar = function () { if (!fin) return; Salud.subeCielo(15); fx.melo('La constelación del telescopio cuida la ciudad: sube el Cielo.'); pintar(); };
    ov.__resolver = function () { UNE.forEach(function (u) { sel = null; tocar(u[0]); tocar(u[1]); }); }; ov.__tocar = tocar; pinta(); return ov;
  }

  /* ================= CIELO: el ovni amigo ================= */
  function ovni() {
    var b = els.ovni = boton('ovni-amigo', '<img alt="" src="assets/ciudad/ovni.webp">', 'Un ovni: salúdalo', function () {
      saludos++; Sonidos.efecto('ovni', cfg()); var r = b.getBoundingClientRect(), c = $('#ciudad').getBoundingClientRect(), x = (r.left + r.width / 2 - c.left) / c.width * AN, y = (r.top + r.height / 2 - c.top) / c.height * AL; fx.estallido(x, y, ['#9fffe0', '#ffd23c', '#ff9ccc', '#7fc8ff', '#ffffff'][saludos % 5], 14); if (b.firstChild.animate) b.firstChild.animate([{ rotate: '0deg' }, { rotate: '-16deg' }, { rotate: '16deg' }, { rotate: '0deg' }], { duration: 500 });
      if (saludos === 1) fx.melo('¡Te saludó con las luces!'); if (saludos < 5) return; saludos = 0; b.style.pointerEvents = 'none'; var h = H(); h.premios = (h.premios || 0) + 1; listo('ovni'); if (window.Torre && Torre.plantar) Torre.plantar(); Salud.actualizar(); fx.aviso({ icono: '🛸', titulo: '¡El ovni es amigo!', texto: 'Le caíste muy bien. Te dejó un regalo: un árbol nuevo en la ciudad.' });
    }); en(b, AN + 60, 70); $('#retosCapa').appendChild(b); saludos = 0;
    var ini = performance.now(), dur = 30000; (function p(n) { var k = (n - ini) / dur; if (k >= 1 || !b.isConnected) { b.remove(); els.ovni = null; tOvni = 170 + Math.random() * 120; return; } en(b, AN + 50 - Math.sin(k * Math.PI) * 720, 78 + Math.sin(k * 22) * 14); requestAnimationFrame(p); })(ini);
  }

  /* ================= TALLER: el carro de los fundadores ================= */
  // cinco ejes en zigzag; el primero y el último ya tienen su engranaje. Cada uno del medio debe tocar a sus dos vecinos.
  function engranaje(r, d) { var n = Math.max(8, Math.round(r / 2.6)), P = []; for (var i = 0; i < n * 4; i++) { var a = i / (n * 4) * Math.PI * 2 - Math.PI / (n * 4), q = i % 4 < 2 ? r + 3 : r - 3; P.push((Math.cos(a) * q).toFixed(1) + ',' + (Math.sin(a) * q).toFixed(1)); } return '<polygon points="' + P.join(' ') + '" fill="' + (d || '#c9ccd6') + '" stroke="#3a3f52" stroke-width="2"/><circle r="' + r * 0.55 + '" fill="none" stroke="#3a3f52" stroke-opacity=".4" stroke-width="3"/><circle r="6" fill="#3a3f52"/>'; }
  var CARRETA = '<path d="M-34 -8H34L28 10H-28Z" fill="#7a5230" stroke="#2a1a0c" stroke-width="2.5" stroke-linejoin="round"/><path d="M-34 -8H34M-20 -7L-17 9M0 -7V9M20 -7L17 9" stroke="#c39a52" stroke-width="2.5"/><path d="M34 0L50 6" stroke="#5a3a1e" stroke-width="5" stroke-linecap="round"/>' + [-17, 17].map(function (x) { return '<g transform="translate(' + x + ' 16)"><circle r="12" fill="#3b2614" stroke="#c39a52" stroke-width="3"/><path d="M-11 0H11M0 -11V11" stroke="#c39a52" stroke-width="2.5"/><circle r="3" fill="#ffd98a"/></g>'; }).join('');
  function engranajes() {
    // radios que sí encajan (los tres del medio distintos entre sí) + dos que sobran
    var T = [24, 32, 40, 48, 56].sort(function () { return Math.random() - 0.5; }), rs = [36].concat(T.slice(0, 3), [36]), X = [70], Y = [150], i; for (i = 1; i < 5; i++) { var d = rs[i - 1] + rs[i], a = [-0.62, 0.6, -0.55, 0.6][i - 1]; X.push(X[i - 1] + Math.cos(a) * d); Y.push(Y[i - 1] + Math.sin(a) * d); }
    // el conjunto queda centrado en su tablero, sea cual sea el tamaño de los engranajes
    var arr = Math.min.apply(null, Y.map(function (y, k) { return y - rs[k]; })), aba = Math.max.apply(null, Y.map(function (y, k) { return y + rs[k]; })), dy = 118 - (arr + aba) / 2; Y = Y.map(function (y) { return y + dy; });
    var ov = caja('taller-caja', '<h2>⚙️ El carro de los fundadores</h2><p class="en-meta">Pon un engranaje en cada eje amarillo para que el giro llegue hasta el carro. Cada uno debe tocar a sus dos vecinos sin chocar.</p><svg class="engra" viewBox="0 0 560 330" role="group" aria-label="Los ejes y los engranajes"></svg><p class="en-dice" role="status">Arrastra un engranaje a un eje, o tócalo para que salte al siguiente eje.</p><div class="bomba-pie"><button type="button" class="bomba-sec" data-x="no">Después</button></div>'), sv = ov.q('svg'), dice = ov.q('.en-dice'), puesto = {}, fin = false;
    var base = '<rect width="560" height="235" rx="14" fill="#22304a"/><rect y="241" width="560" height="89" rx="14" fill="#33261a"/>'; for (i = 1; i < 4; i++) base += '<circle cx="' + X[i] + '" cy="' + Y[i] + '" r="13" fill="none" stroke="#ffd966" stroke-width="3" stroke-dasharray="5 4"/><circle cx="' + X[i] + '" cy="' + Y[i] + '" r="4" fill="#ffd966"/>'; sv.innerHTML = base + '<path d="M' + (X[4] + 36) + ' ' + Y[4] + 'H' + (X[4] + 62) + '" stroke="#c39a52" stroke-width="6"/><g class="carreta" transform="translate(' + (X[4] + 92) + ' ' + (Y[4] - 6) + ')">' + CARRETA + '</g>';
    var fijos = [0, 4].map(function (k) { return pieza(rs[k], X[k], Y[k], '#8fb4ff'); }), bx = [48, 138, 242, 360, 486], G = T.slice().sort(function (p, q) { return p - q; }).map(function (r, k) { var o = { r: r, hx: bx[k], hy: 286, x: bx[k], y: 286, eje: 0 }; o.e = pieza(r, o.x, o.y, '#e0b45a', 0.68); o.e.setAttribute('class', 'gr'); o.e.setAttribute('tabindex', '0'); o.e.setAttribute('role', 'button'); o.e.setAttribute('aria-label', 'Engranaje ' + (k + 1) + ' de 5, de menor a mayor'); mover(o); return o; });
    function pieza(r, x, y, c, k) { var e = document.createElementNS(NS, 'g'); e.innerHTML = '<g class="giro">' + engranaje(r, c) + '</g>'; sv.appendChild(e); pon(e, x, y, k); return e; }
    function pon(e, x, y, k) { e.setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + (k || 1) + ')'); }
    function pt(e) { var p = new DOMPoint(e.clientX, e.clientY).matrixTransform(sv.getScreenCTM().inverse()); return { x: Math.max(0, Math.min(560, p.x)), y: Math.max(0, Math.min(330, p.y)) }; }
    function suelta(o) { if (o.eje) { delete puesto[o.eje]; o.eje = 0; } o.e.classList.remove('mal'); }
    function aCasa(o) { suelta(o); o.x = o.hx; o.y = o.hy; pon(o.e, o.x, o.y, 0.68); }
    // un toque (o Enter) lo lleva al siguiente eje libre; tras el último, vuelve a la bandeja
    function salta(o) { var k = [1, 2, 3].filter(function (q) { return q > o.eje && !puesto[q]; })[0]; if (!k) { aCasa(o); return; } suelta(o); encaja(o, k); }
    function mover(o) {
      var a = null, m = false; o.e.addEventListener('pointerdown', function (e) { if (fin || a) return; e.preventDefault(); a = pt(e); m = false; if (sv.lastChild !== o.e) sv.appendChild(o.e); try { o.e.setPointerCapture(e.pointerId); } catch (z) { /* prueba */ } });
      o.e.addEventListener('pointermove', function (e) { if (!a) return; var p = pt(e); if (!m && Math.hypot(p.x - a.x, p.y - a.y) < 5) return; if (!m) { m = true; o.de = o.eje; suelta(o); } o.x = p.x; o.y = p.y; pon(o.e, o.x, o.y, 1); });
      o.e.addEventListener('pointerup', function () { if (!a) return; a = null; if (m) soltar(o); else salta(o); }); o.e.addEventListener('pointercancel', function () { if (a) { a = null; if (m) aCasa(o); } });
      o.e.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && !fin) { e.preventDefault(); if (!e.repeat) salta(o); } });
    }
    // soltar sobre un eje ocupado cambia el que estaba: ese vuelve a la bandeja
    function soltar(o) { var k = [1, 2, 3].filter(function (q) { return Math.hypot(X[q] - o.x, Y[q] - o.y) < 36; }).sort(function (p, q) { return Math.hypot(X[p] - o.x, Y[p] - o.y) - Math.hypot(X[q] - o.x, Y[q] - o.y); })[0]; if (!k) { aCasa(o); return; } if (puesto[k] && puesto[k] !== o) aCasa(puesto[k]); encaja(o, k); }
    function encaja(o, k) {
      o.eje = k; puesto[k] = o; o.x = X[k]; o.y = Y[k]; pon(o.e, o.x, o.y, 1); var bien = o.r === rs[k], n = [1, 2, 3].filter(function (q) { return puesto[q] && puesto[q].r === rs[q]; }).length; o.e.classList.toggle('mal', !bien); Sonidos.efecto(bien ? 'moneda' : 'error', cfg()); dice.textContent = bien ? 'Ese encaja: ' + n + ' de 3.' : (o.r > rs[k] ? 'Es muy grande para ese eje: choca con los vecinos.' : 'Es muy pequeño para ese eje: no alcanza a tocar a los vecinos.');
      if (n === 3) gana();
    }
    function gana() { fin = true; [fijos[0], puesto[1].e, puesto[2].e, puesto[3].e, fijos[1]].forEach(function (e, k) { var q = e.querySelector('.giro'); if (q.animate && cfg().animaciones !== false) q.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(' + (k % 2 ? -360 : 360) + 'deg)' }], { duration: rs[k] * 60, iterations: 9 }); }); dice.textContent = '¡Gira! El carro de los fundadores despertó.'; Sonidos.efecto('final', cfg()); setTimeout(function () { ov.alCerrar = null; ov.remove(); premio(); }, 2300); ov.alCerrar = premio; }
    function premio() { if (R().dorado) return; listo('dorado'); var z = Zonas.get('carroFundadores'); if (els.tapado) { els.tapado.remove(); els.tapado = null; } fx.estallido(z.x, z.y, '#ffd23c', 60); fx.onda(z.x, z.y, 140, 1.2, '#ffd23c', 4); Carros.dorado(); fx.aviso({ icono: '<div class="foto-dorado"></div>', titulo: '¡El carro de los fundadores!', texto: 'Llevaba siglos bajo una lona. Es el que más comida lleva: reparte a varios edificios en cada viaje.' }); }
    ov.__resolver = function () { [1, 2, 3].forEach(function (k) { var o = G.filter(function (q) { return q.r === rs[k]; })[0]; suelta(o); o.x = X[k]; o.y = Y[k]; soltar(o); }); }; ov.__probar = function (r, k) { var o = G.filter(function (q) { return q.r === r; })[0]; suelta(o); o.x = X[k]; o.y = Y[k]; soltar(o); }; ov.__rs = rs; return ov;
  }

  /* ================= TALLER: los robots que bailan ================= */
  var pasosBaile = [], tBaile = 0;
  // cada cierto tiempo los tres tararean en su orden: quien mira, lo descubre
  var tTarareo = 25;
  function tararea(dt) { if (R().baile || pasosBaile.length) return; tTarareo -= dt; if (tTarareo > 0 || !window.__carros) return; tTarareo = 28; ['rojo', 'azul', 'amarillo'].forEach(function (id, k) { var r = __carros.robots().filter(function (q) { return q.id === id; })[0]; if (!r || !r.toca || r.toca.hidden) return; setTimeout(function () { r.toca.classList.remove('sigue'); void r.toca.offsetWidth; r.toca.classList.add('sigue'); }, k * 900); }); }
  function tocarRobot(id) {
    var n = performance.now(), O = ['rojo', 'azul', 'amarillo'], L = window.__carros ? __carros.robots() : []; if (n - tBaile > 8000) pasosBaile = []; tBaile = n; if (O[pasosBaile.length] !== id) pasosBaile = O[0] === id ? ['rojo'] : []; else pasosBaile.push(id);
    var r = L.filter(function (q) { return q.id === id; })[0]; if (r) { fx.estallido(r.x, r.y - 18, { rojo: '#ff8a5a', azul: '#7fc8ff', amarillo: '#ffe45a' }[id], 10); Sonidos.efecto('chispa', cfg()); } if (pasosBaile.length < 3) return; pasosBaile = [];
    L.forEach(function (q, i) { q.el.classList.add('baila'); q.el.style.animationDelay = i * 0.12 + 's'; q.desc = 0; q.cap = undefined; setTimeout(function () { q.el.classList.remove('baila'); q.el.style.animationDelay = ''; }, 6000); fx.estallido(q.x, q.y - 20, '#ffd23c', 20); }); Sonidos.efecto('melodia', cfg()); fx.melo(R().baile ? '¡Otro baile! Quedaron con la carga llena.' : '¡Bailan! Los tres robots quedaron con la carga llena.'); listo('baile');
  }

  /* ================= TIERRA: la zanahoria gigante ================= */
  function zanahoria() {
    var C = Zonas.get('campos')[0], x0 = Math.max.apply(null, C.map(function (p) { return p[0]; })) + 30, x1 = Math.min.apply(null, C.map(function (p) { return p[0]; })) + 60, y = Math.max.apply(null, C.map(function (p) { return p[1]; })) - 4;
    var b = els.zana = boton('zana-gigante', '<i></i><img alt="" src="assets/ciudad/fruta-zanahoria.webp"><i></i>', 'Una zanahoria gigante', function () { b.style.pointerEvents = 'none'; fx.estallido(x, y - 20, '#ff9a3a', 50); Sonidos.efecto('final', cfg()); Cosecha.acelerar(40); fx.melo(R().zanahoria ? '¡Otra zanahoria gigante! Las plantas crecieron de golpe.' : '¡La zanahoria más grande del mundo! Con sus semillas, las plantas crecieron de golpe.'); listo('zanahoria'); if (window.Salud) Salud.actualizar(); b.classList.add('sale'); setTimeout(fuera, 900); });
    var x = x0, ini = performance.now(), dur = 24000; function fuera() { b.remove(); if (els.zana === b) { els.zana = null; tZana = 260 + Math.random() * 160; } } en(b, x, y); $('#torreCapa').appendChild(b); (function p(n) { var k = (n - ini) / dur; if (!b.isConnected) return; if (k >= 1) { fuera(); return; } x = x0 + (x1 - x0) * k; en(b, x, y); requestAnimationFrame(p); })(ini);
  }

  /* ================= lo que se dibuja en el mapa ================= */
  function quitar(k) { if (els[k]) { els[k].remove(); els[k] = null; } }
  function pintar() {
    if (!Ciudad.creada()) { ['consB', 'cons', 'tapado', 'museo'].forEach(quitar); return; } var r = R(), h = H(), q = calma(), t = h.taller || {};
    if (!r.cons && q && Almacen.estado.hallazgos.cielo.length >= 3) { if (!els.consB) { els.consB = en(boton('cons-boton', '✨', 'Unas estrellas que parecen un dibujo', constelacion), 1015, 52); $('#torreCapa').appendChild(els.consB); } } else quitar('consB');
    if (r.cons && !els.cons) { els.cons = en(crear('div', 'cons-cielo', '<svg viewBox="0 0 104 104" aria-hidden="true">' + UNE.map(function (u) { var a = TEL[u[0]], b = TEL[u[1]]; return '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>'; }).join('') + TEL.map(function (p, i) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (2 + i % 3) + '"/>'; }).join('') + '</svg>'), 1015, 52); $('#torreCapa').appendChild(els.cons); }
    if (!r.dorado && q && Almacen.estado.actividades.robot.estrellas >= 3 && (h.destruidos || []).indexOf('robot') < 0) { if (!els.tapado) { var z = Zonas.get('carroFundadores'); els.tapado = en(boton('carro-tapado', '<svg viewBox="0 0 90 60" aria-hidden="true"><ellipse cx="45" cy="53" rx="40" ry="6" fill="rgba(0,0,0,.4)"/><path d="M6 50Q8 34 20 32Q28 14 44 14Q62 14 68 30Q82 32 84 50Q76 46 70 51Q60 46 52 51Q42 46 34 51Q24 46 16 51Q10 47 6 50z" fill="#a58d6a"/><path d="M20 32Q30 34 34 51M44 14Q46 32 52 51M68 30Q62 38 70 51" stroke="#7d6849" stroke-width="2.4" fill="none"/><path d="M26 25Q34 18 44 18" stroke="#cbb58f" stroke-width="3" fill="none"/></svg><b>?</b>', 'Algo tapado con una lona', engranajes), z.x, z.y); $('#torreCapa').appendChild(els.tapado); } } else quitar('tapado');
    if ((h.patrimonio && h.patrimonio !== 'carro') || (h.fragmento && !h.patrimonio)) museo(true); else if (!h.patrimonio) quitar('museo');
  }
  function robotsTocables() { if (!window.__carros) return; var V = __carros.vehiculos(), bomba = ['cargada', 'descontrolada'].indexOf(H().bomba) >= 0; function carroCerca(r) { return Object.keys(V).some(function (k) { var v = V[k]; return !v.auto && !v.dentro && Math.hypot(v.x - r.x, v.y - r.y) < 44; }); }   // nunca tapan un carro que se puede arrastrar
    __carros.robots().forEach(function (r) { if (!r.toca) { r.toca = boton('toca-robot', '', 'Robot ' + r.id, function () { tocarRobot(r.id); }); $('#torreCapa').appendChild(r.toca); } r.toca.hidden = !!r.chatarra || bomba || carroCerca(r) || !r.el.isConnected || $('#ciudad').classList.contains('plazas'); en(r.toca, r.x, r.y - 14); }); document.querySelectorAll('.toca-robot').forEach(function (b) { if (!__carros.robots().some(function (r) { return r.toca === b; })) b.remove(); }); }

  window.Retos2 = {
    piedra: piedra, sinCristal: sinCristal, noche: noche, excavar: excavar, museo: museo, constelacion: constelacion, engranajes: engranajes, ovni: ovni, zanahoria: zanahoria, tocarRobot: tocarRobot, golpe: golpe, pintar: pintar, el: function (k) { return els[k]; },
    DIBUJOS: DIBUJOS, FRAGMENTO: FRAGMENTO,
    paso: function (dt) {
      pintar(); robotsTocables(); tararea(dt); memoria(dt); if (!calma() || cfg().animaciones === false || $('.bomba-ov, .ret-aviso')) return;
      if (!els.ovni && Almacen.estado.retos.cielo && !window.__sinSorpresas) { tOvni -= dt; if (tOvni <= 0) ovni(); }
      if (!els.zana && window.__obreros && __obreros.lista().length >= 2 && !window.__sinSorpresas) { tZana -= dt; if (tZana <= 0) zanahoria(); }
    },
    iniciar: function () { fx = Retos.fx; $('#mina').addEventListener('click', golpe); for (var i = 1; i < 4; i++) new Image().src = 'assets/ciudad/lore-' + i + '.webp'; }
  };
})();
