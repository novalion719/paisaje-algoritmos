/* La cadena del cielo: lo que la ciudad hace ante los meteoros. Cada edificio pone una parte:
     Artes (2★)       la campana avisa: si suena a tiempo todos se refugian y el edificio golpeado no pierde nada
     Ingeniería (4★)  el lanzador dispara un cohete que destruye el meteoro en el aire
     Cultura (2★)     la brigada de vecinos sale a tapar los agujeros y a limpiar el campo (4★: dos vecinos)
     Biología (2★)    el laboratorio estudia los fragmentos: cada 3 son un descubrimiento permanente
     Lenguaje (3★)    la radio habla con los visitantes: a cambio de un cristal o de comida dan escudo, semillas o cielo limpio
     Ética            sus robots y carros (js/carros.js)
   h.defensa = { frag: fragmentos estudiados, suelo: [[x, y]], escudo: { id, t }, semillas: n } */
(function () {
  'use strict';
  var AN = 1344, AL = 756, fx = null, capa = null, tCamp = 0, tCohete = 20, tRadio = 0, campEl = null, labEl = null, radioEl = null, lanzEl = null, domo = null, frags = [], vecinos = [], avisos = {};
  var CORTO = { piano: 'Artes', receta: 'Cultura', robot: 'Ingeniería', arbol: 'Biología', robots: 'Ética', libro: 'Lenguaje', campo: 'el campo' };
  var DESC = [['Suelo fértil', 'El polvo de los meteoros alimenta la tierra: cada planta da 1 🍎 más.'], ['Aviso temprano', 'Ahora sabemos de dónde vienen: los meteoros caen más despacio.'], ['Metal del cielo', 'Con ese metal los ayudantes son más fuertes: todos trabajan un 15 % mejor.'], ['Escudo aprendido', 'Entendimos cómo se protegen los visitantes: su escudo dura el doble y la campana descansa la mitad.']];
  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  function D() { var h = H(), d = (h.defensa = h.defensa || {}); d.frag = d.frag | 0; d.suelo = d.suelo || []; d.semillas = d.semillas | 0; return d; }
  function cfg() { return Almacen.estado.config; }
  function est(id) { return (H().destruidos || []).indexOf(id) >= 0 || (window.Energia && !Energia.trabaja(id)) ? 0 : Almacen.estado.actividades[id].estrellas; }
  function pct(v, k) { return (v / k * 100) + '%'; }
  function crear(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.innerHTML = x; return e; }
  function en(e, x, y) { e.style.left = pct(x, AN); e.style.top = pct(y, AL); return e; }
  function edif(id) { return window.Carros && Carros.EDIF()[id]; }
  function centro(id) { if (id === 'campo') return { x: 1200, y: 285, r: 150 }; var e = edif(id); return e ? { x: e.cx, y: e.cy, r: e.w * 0.72 } : null; }
  function sabe(n) { return Math.floor(D().frag / 3) >= n; }
  function calma() { var h = H(); return Ciudad.creada() && !(h.apoc && h.apoc.fase) && !(window.Mundo && Mundo.muerto()); }
  function una(k, t) { var v = Almacen.estado.vistas; if (v['def_' + k]) return false; v['def_' + k] = true; Almacen.guardar(); fx.melo(t); return true; }

  /* ---------- Artes: la campana ---------- */
  function campanaLista() { return est('piano') >= 2 && tCamp <= 0; }
  // se llama cuando un meteoro nace apuntando a un edificio
  function avista(id) { if (!campanaLista()) return; Sonidos.efecto('campana', cfg()); if (campEl) { campEl.classList.remove('suena'); void campEl.offsetWidth; campEl.classList.add('suena'); } una('camp', 'Sonó la campana de Artes: un meteoro va hacia ' + CORTO[id] + '. Todos se refugian.'); }
  // el golpe llega: ¿la campana protegió a la gente?
  function refugio(id) { if (!campanaLista()) return false; tCamp = sabe(4) ? 45 : 90; var e = edif(id); if (e) { fx.onda(e.cx, e.cy, e.w * 0.8, 1, '#ffe08a', 4); flota(e.cx, e.cy - e.w * 0.3, '🔔 a salvo'); } return true; }
  function flota(x, y, t) { var f = crear('span', 'mas-uno', t); en(f, x, y); capa.appendChild(f); setTimeout(function () { f.remove(); }, 1800); }

  /* ---------- escudo de los visitantes ---------- */
  function escudo() { var e = D().escudo; return e && e.t > 0 ? e : null; }
  function protege(x, y) { var e = escudo(), c = e && centro(e.id); return !!(c && Math.hypot(x - c.x, (y - c.y) * 1.3) < c.r); }
  function protegido(id) { var e = escudo(); return !!(e && e.id === id); }
  function chocaEscudo(x, y) { fx.onda(x, y, 170, 1, '#9fe8ff', 5); fx.estallido(x, y, '#bff3ff', 40); Sonidos.efecto('pulso', cfg()); if (window.Salud) Salud.subeCielo(3); }

  /* ---------- Ingeniería: el lanzador ---------- */
  function cohete() {
    if (est('robot') < 4) return; tCohete -= window.Salud ? Salud.destreza() : 1; if (tCohete > 0 || !window.__meteoros) return;
    var m = __meteoros.meteoros().filter(function (q) { return (q.hit || q.veloz) && !q.muerto && !q.cohete && q.t / q.T > 0.2 && q.t / q.T < 0.6; })[0]; if (!m) return; m.cohete = true; tCohete = est('robot') >= 5 ? 28 : 50;
    var e = edif('robot'), x0 = e.cx + e.w * 0.3, y0 = e.cy - e.w * 0.34, el = en(crear('i', 'cohete'), x0, y0), a = performance.now(), D2 = 900; capa.appendChild(el); Sonidos.efecto('pulso', cfg()); fx.estallido(x0, y0, '#ffd27a', 16); una('cohete', 'Ingeniería lanzó un cohete para destruir el meteoro antes de que caiga.');
    (function q(n) { var k = Math.min(1, (n - a) / D2), tx = m.x, ty = m.y, x = x0 + (tx - x0) * k * k, y = y0 + (ty - y0) * k; en(el, x, y); el.style.rotate = (Math.atan2(ty - y0, tx - x0) * 180 / Math.PI + 90) + 'deg'; if (cfg().animaciones !== false) fx.particula(x, y, (Math.random() - 0.5) * 20, 30, '#ffb35a', 0.6, 2); if (k < 1 && !m.muerto) requestAnimationFrame(q); else { el.remove(); if (!m.muerto) Meteoros.desviar(m, false); } })(a);
  }

  /* ---------- Biología: fragmentos y laboratorio ---------- */
  function soltar(x, y) { if (est('arbol') < 2 || frags.length >= 5) return; var d = D(); x = Math.max(60, Math.min(1290, x)); y = Math.max(190, Math.min(690, y)); y = Math.min(715, Ciudad.bajoLetrero(x, y, 22) || y); d.suelo.push([Math.round(x), Math.round(y)]); Almacen.guardar(); pinta1(x, y, true); una('frag', 'Quedó un pedazo del meteoro. En Biología sabrían qué hacer con él: recógelo.'); }
  function pinta1(x, y, nace) {
    var b = crear('button', 'fragmento' + (nace ? ' nace' : ''), '<img alt="" src="assets/ciudad/fragmento.webp">'); b.type = 'button'; b.setAttribute('aria-label', 'Fragmento de meteoro: recógelo para estudiarlo'); en(b, x, y); capa.appendChild(b); var f = { x: x, y: y, el: b }; frags.push(f);
    b.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); recoger(f); });
  }
  function recoger(f) {
    var i = frags.indexOf(f); if (i < 0) return; frags.splice(i, 1); var d = D(); d.suelo = frags.map(function (q) { return [Math.round(q.x), Math.round(q.y)]; }); Almacen.guardar(); Sonidos.efecto('moneda', cfg()); f.el.classList.add('va'); var z = Zonas.get('laboratorio'); en(f.el, z.x, z.y);
    setTimeout(function () { f.el.remove(); estudia(); }, 1200);
  }
  function estudia() {
    var d = D(); if (d.frag >= DESC.length * 3) { if (window.Energia) Energia.guardar(2); return; } d.frag++; Almacen.guardar(); pintar(); if (d.frag % 3) { fx.melo('El laboratorio de Biología estudia el fragmento (' + (d.frag % 3) + ' de 3).'); return; }
    var q = DESC[d.frag / 3 - 1]; Sonidos.efecto('final', cfg()); fx.aviso({ icono: '🔬', titulo: 'Descubrimiento: ' + q[0], texto: q[1] });
  }

  /* ---------- Lenguaje: hablar con los visitantes ---------- */
  function puedePagar() { return { cristal: window.Mina && !Mina.libre() && Mina.M().carga > 0, comida: window.Energia && Energia.granero() >= 4 }; }
  function radio() {
    if ($('.bomba-ov')) return; var p = puedePagar(), ov = crear('div', 'bomba-ov'), pago = p.cristal ? 'cristal' : (p.comida ? 'comida' : null); document.body.appendChild(ov);
    ov.innerHTML = '<div class="bomba-caja pagina radio-caja"><h2>📡 Los visitantes</h2><p>En Lenguaje aprendieron a entenderlos. No regalan nada, pero cumplen lo que prometen.</p><p class="radio-pago">Piden <b>un cristal</b> de la vagoneta' + (p.cristal ? ' ✓' : '') + ' o <b>4 🍎</b> del granero' + (p.comida ? ' ✓' : '') + '.</p>' +
      '<div class="dos-caminos">' + [['escudo', '🛡️', 'Un escudo', 'Protege una zona de los meteoros y de media explosión.'], ['semillas', '🌾', 'Semillas de su mundo', 'Las próximas 8 plantas dan 2 🍎 más.'], ['cielo', '🌌', 'Cielo limpio', 'El Cielo sube 25 y se va la ceniza.']].map(function (q) { return '<button type="button" class="bomba-robot" data-q="' + q[0] + '"' + (pago ? '' : ' disabled') + '>' + q[1] + '<b>' + q[2] + '</b><small>' + q[3] + '</small></button>'; }).join('') + '</div>' + (pago ? '' : '<p class="radio-no">Ahora no hay con qué pagar.</p>') + '<div class="bomba-pie"><button type="button" class="bomba-sec" data-x="no">Cortar la señal</button></div></div>';
    ov.tabIndex = -1; ov.addEventListener('keydown', function (e) { if (e.key === 'Escape') ov.remove(); }); ov.querySelector('[data-x=no]').addEventListener('click', function () { ov.remove(); }); ov.querySelector('[data-x=no]').focus(); ov.addEventListener('click', function (e) { var b = e.target.closest('[data-q],[data-z]'); if (!b || b.disabled) return; if (b.dataset.z) { ov.remove(); trato('escudo', pago, b.dataset.z); return; } if (b.dataset.q === 'escudo') { elegirZona(ov); return; } ov.remove(); trato(b.dataset.q, pago); });
  }
  function elegirZona(ov) { ov.querySelector('.dos-caminos').innerHTML = ['campo', 'piano', 'receta', 'robot', 'arbol', 'robots', 'libro'].map(function (id) { return '<button type="button" class="bomba-robot chico" data-z="' + id + '"><b>' + (id === 'campo' ? 'El campo' : CORTO[id]) + '</b></button>'; }).join(''); ov.querySelector('.radio-pago').textContent = '¿Qué zona quieres proteger?'; }
  function trato(que, pago, zona) {
    var h = H(), d = D(); if (pago === 'cristal') { if (Mina.M().carga <= 0) return; Mina.M().carga--; h.descuido = Math.min(15, (h.descuido || 0) + 3); if (window.Carros) Carros.actualizar(); Mina.pintar(); } else { if (Energia.granero() < 4) return; h.granero -= 4; if (window.Obreros) Obreros.pintar(); } tRadio = 150;
    if (que === 'escudo') d.escudo = { id: zona, t: sabe(4) ? 180 : 90 }; if (que === 'semillas') d.semillas = 8; Almacen.guardar(); pintar();
    var c = que === 'escudo' ? centro(zona) : (que === 'semillas' ? centro('campo') : { x: 672, y: 200 }), o = en(crear('img', 'ovni-trato'), -60, 60); o.alt = ''; o.src = 'assets/ciudad/ovni.webp'; capa.appendChild(o); Sonidos.efecto('ovni', cfg()); requestAnimationFrame(function () { requestAnimationFrame(function () { en(o, c.x, c.y - 150); }); });
    setTimeout(function () { fx.rayoGrueso(c.x, c.y - 140, c.x, c.y, '#9fffe0'); fx.onda(c.x, c.y, 200, 1.4, '#9fffe0', 5); if (que === 'cielo' && window.Salud) Salud.subeCielo(25); fx.melo(que === 'escudo' ? 'Los visitantes protegen ' + (zona === 'campo' ? 'el campo' : CORTO[zona]) + '.' : (que === 'semillas' ? 'Dejaron semillas de su mundo: las próximas 8 plantas darán más comida.' : 'Barrieron la ceniza: el cielo está limpio.')); en(o, AN + 80, 40); setTimeout(function () { o.remove(); }, 2600); }, 2700);
  }

  /* ---------- Cultura: la brigada de vecinos ---------- */
  function frameDe(dx, dy) { var a = Math.atan2(-dy / 0.766, dx) * 180 / Math.PI; return Math.round(((a % 360) + 360) % 360 / 15) % 24; }
  function casa(i) { var e = edif('receta'); return { x: e.cx + (i ? 46 : -40), y: e.cy + e.w * 0.36 }; }
  function brigada(dt) {
    var n = est('receta') >= 4 ? 2 : (est('receta') >= 2 ? 1 : 0); if (!calma()) n = 0; while (vecinos.length > n) vecinos.pop().el.remove();
    while (vecinos.length < n) { var c = casa(vecinos.length), el = crear('div', 'rob-obj vecino'); el.setAttribute('aria-hidden', 'true'); $('#carrosCapa').appendChild(el); vecinos.push({ i: vecinos.length, el: el, x: c.x, y: c.y, est: 'casa', t: 3, cam: [] }); }
    var v0 = 44 * (window.Salud ? Salud.destreza() : 1);
    vecinos.forEach(function (w) {
      if (w.est === 'casa' || w.est === 'pasea') { w.t -= dt; if (w.t <= 0) { w.t = 2; var g = window.__meteoros && __meteoros.agujeros().filter(function (a) { return !a.vecino && !a.tomado; }).sort(function (a, b) { return Math.hypot(a.x - w.x, a.y - w.y) - Math.hypot(b.x - w.x, b.y - w.y); })[0]; if (g) { g.vecino = true; w.obj = g; w.cam = Carros.camino(w.x, w.y, g.x + 18, g.y + 6); w.est = 'va'; una('brigada', 'La brigada de Cultura salió a tapar el agujero que dejó el meteoro.'); } else { var p = window.Cosecha && Cosecha.podrida && Cosecha.podrida(); if (p) { w.pod = p; w.cam = Carros.camino(w.x, w.y, p.x, p.y); w.est = 'va'; } else if (w.est === 'casa' && Math.random() < 0.3) { var q = Carros.puntoAlAzar(); w.cam = Carros.camino(w.x, w.y, q[0] + 16, q[1] + 10); w.est = 'barre'; } } } }
      if (w.cam.length) { var d = w.cam[0], dx = d[0] - w.x, dy = d[1] - w.y, L = Math.hypot(dx, dy), m = v0 * dt; if (L <= m) { w.x = d[0]; w.y = d[1]; w.cam.shift(); } else { w.x += dx / L * m; w.y += dy / L * m; } if (L > 0.5) { var f = frameDe(dx, dy); if (f !== w.f) { w.f = f; w.el.style.backgroundPosition = (f / 23 * 100) + '% 0'; } } en(w.el, w.x, w.y); w.el.style.translate = '-50% calc(-70% + ' + (Math.sin(performance.now() / 110 + w.i) * 1.2).toFixed(1) + 'px)'; if (!w.cam.length) { w.t = w.est === 'va' ? 5 : 3; w.est = w.est === 'va' ? 'trabaja' : (w.est === 'barre' ? 'barriendo' : 'casa'); w.el.classList.toggle('trabaja', w.est !== 'casa'); } return; }
      if (w.est === 'trabaja' || w.est === 'barriendo') { w.t -= dt; if (Math.random() < dt * 5) fx.particula(w.x + 8, w.y, (Math.random() - 0.5) * 30, -20, '#cbb79a', 0.7, 2); if (w.t <= 0) { w.el.classList.remove('trabaja'); if (w.obj) { Meteoros.tapar(w.obj); flota(w.x, w.y - 20, '🧹 calle reparada'); w.obj = null; } if (w.pod) { if (Cosecha.cosechar) Cosecha.cosechar(w.pod); w.pod = null; } var c2 = casa(w.i); w.cam = Carros.camino(w.x, w.y, c2.x, c2.y); w.est = 'vuelve'; } }
    });
  }

  /* ---------- lo que se ve ---------- */
  function puesto(el, clase, html, zona, lab, f) { if (el) return el; var z = Zonas.get(zona), b = crear(f ? 'button' : 'div', 'puesto ' + clase, html); if (f) { b.type = 'button'; b.addEventListener('click', function (e) { e.stopPropagation(); f(); }); } b.setAttribute('aria-label', lab); en(b, z.x, z.y); $('#torreCapa').appendChild(b); return b; }
  function pintar() {
    if (!capa) return; var ok = calma(), d = D();
    if (ok && est('piano') >= 2) { campEl = puesto(campEl, 'campana', '<i>🔔</i>', 'campana', 'La campana de Artes', function () { Sonidos.efecto('campana', cfg()); campEl.classList.remove('suena'); void campEl.offsetWidth; campEl.classList.add('suena'); fx.melo(tCamp > 0 ? 'La campana descansa. Vuelve a estar lista en ' + tCamp + ' segundos.' : 'La campana está lista: si un meteoro va hacia un edificio, todos se refugiarán.'); }); campEl.classList.toggle('descansa', tCamp > 0); } else if (campEl) { campEl.remove(); campEl = null; }
    if (ok && est('arbol') >= 2) { labEl = puesto(labEl, 'laboratorio', '', 'laboratorio', 'Laboratorio de Biología', function () { fx.melo(D().frag >= 12 ? 'El laboratorio ya hizo sus 4 descubrimientos.' : 'Trae fragmentos de meteoro: cada 3 son un descubrimiento.'); }); var t = d.frag >= 12 ? '🔬 ✓' : '🔬 ' + (d.frag % 3) + '/3'; if (labEl.textContent !== t) labEl.textContent = t; } else if (labEl) { labEl.remove(); labEl = null; }
    if (ok && est('robot') >= 4) lanzEl = puesto(lanzEl, 'lanzador', '🚀', 'lanzador', 'Lanzador de cohetes', function () { fx.melo(tCohete > 0 ? 'Está preparando otro cohete.' : 'El cohete está listo: derribará el próximo meteoro.'); }); else if (lanzEl) { lanzEl.remove(); lanzEl = null; } if (lanzEl) lanzEl.classList.toggle('descansa', tCohete > 0);
    if (ok && est('libro') >= 3) { radioEl = puesto(radioEl, 'radio', '📡<span>Hablar con los visitantes</span>', 'radio', 'Radio: hablar con los visitantes', radio); radioEl.classList.toggle('descansa', tRadio > 0); radioEl.disabled = tRadio > 0; } else if (radioEl) { radioEl.remove(); radioEl = null; }
    var e = escudo(); if (e && !domo) { domo = crear('div', 'domo'); capa.appendChild(domo); } if (domo) { if (!e) { domo.remove(); domo = null; } else { var c = centro(e.id); en(domo, c.x, c.y - c.r * 0.15); domo.style.width = pct(c.r * 2.1, AN); domo.classList.toggle('acaba', e.t < 12); } }
  }
  window.Defensa = {
    DESC: DESC, sabe: sabe, avista: avista, refugio: refugio, protege: protege, protegido: protegido, chocaEscudo: chocaEscudo, soltar: soltar, escudo: escudo, radio: radio, trato: trato, pintar: pintar, estudia: estudia, listaCampana: campanaLista,
    fragmentos: function () { return frags; }, estudiados: function () { return D().frag; }, vecinos: function () { return vecinos; },
    // para el carro rojo: el fragmento más cercano y recogerlo
    cercano: function (x, y) { return frags.slice().sort(function (a, b) { return Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y); })[0]; }, recoger: recoger,
    // semillas de los visitantes: devuelve true si esta planta es de las suyas
    semilla: function () { var d = D(); if (d.semillas <= 0) return false; d.semillas--; Almacen.guardar(); return true; },
    iniciar: function () {
      fx = Retos.fx; capa = $('#torreCapa'); D().suelo.forEach(function (p) { pinta1(p[0], p[1], false); }); var u = performance.now();
      setInterval(function () { var pa = $('#pantalla-algoritmos'); if (!pa || pa.hidden || !Ciudad.creada()) return; if (tCamp > 0) tCamp--; if (tRadio > 0) tRadio--; var e = escudo(); if (e) { e.t--; if (e.t % 10 === 0) Almacen.guardar(); } if (calma() && cfg().animaciones !== false) cohete(); pintar(); }, 1000);
      (function q(n) { requestAnimationFrame(q); var dt = Math.min(0.1, (n - u) / 1000 || 0); u = n; var pa = $('#pantalla-algoritmos'); if (!pa || pa.hidden || !Ciudad.creada() || !window.Carros || !Carros.EDIF()) return; brigada(dt); })(u);
    }
  };
})();
