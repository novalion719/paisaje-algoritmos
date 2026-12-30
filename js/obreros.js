/* Robots obreros: nacen en el edificio de los "3 robots", dan una vuelta por la pista de rutinas, van a los cultivos del edificio "Robot",
   recogen la fruta y la llevan al granero. Cuando hay suficiente sale el carro de frutas (lo maneja carros.js) y reparte a los
   6 edificios y a la torre. Los robots blancos son máximo 3. Comienzan cuando los carros ya están reparados.
   Medidas en píxeles de la imagen de fondo (1344 x 756). */
(function () {
  'use strict';
  var AN = 1344, AL = 756, ELEV = Math.sin(50 * Math.PI / 180), VEL = 52, N_OBREROS = 3, PARA_SALIR = 10, CAJAS_TORRE = 12;
  // puerta del edificio -> pista de rutinas (asfalto sinuoso) -> calle de los cultivos -> campo
  // red de caminos del editor: 'p' = puerta del Taller, 'c' = entradas al campo. Los robots pueden usar cualquier camino dibujado.
  var RED = Zonas.get('redRobots');
  function tipo(t) { var v = []; RED.n.forEach(function (q, i) { if (q[2] === t) v.push(i); }); return v; }
  var PTA = tipo('p')[0] || 0, CAMPOS_R = tipo('c'); if (!CAMPOS_R.length) CAMPOS_R = [RED.n.length - 1];
  function pts(c) { return (c || []).map(function (i) { return [RED.n[i][0], RED.n[i][1]]; }); }
  function largo(P) { var d = 0; for (var i = 1; i < P.length; i++) d += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return P.length ? d : 1e9; }
  // caminos de la puerta a cada entrada del campo, del más corto al más largo
  var CAMINOS = CAMPOS_R.map(function (i) { return pts(Zonas.camino(RED, PTA, i)); }).filter(function (P) { return P.length > 1; }).sort(function (a, b) { return largo(a) - largo(b); });
  if (!CAMINOS.length) CAMINOS = [pts([PTA]).concat(pts([CAMPOS_R[0]]))];
  var PISTA = CAMINOS[CAMINOS.length - 1];
  // paseo: de la puerta a un punto cualquiera de la red y de ahí al campo
  function paseo() { var m = Math.floor(Math.random() * RED.n.length), f = CAMPOS_R[Math.floor(Math.random() * CAMPOS_R.length)], a = Zonas.camino(RED, PTA, m), b = Zonas.camino(RED, m, f); return a && b ? pts(a.concat(b.slice(1))) : PISTA; }
  function vuelta(w) { var m = null, md = 1e9; CAMINOS.forEach(function (P) { var f = P[P.length - 1], d = Math.hypot(f[0] - w.x, f[1] - w.y); if (d < md) { md = d; m = P; } }); return inv(m); }
  var CAJA = Zonas.get('obrerosCaja');
  var FRUTAS = ['🍅', '🥕', '🌽', '🍎'];
  var capa = null, fx = null, ciudad = null, caja = null, obreros = [], activo = false, reloj = 0, repartoEnCurso = false, spawnT = 0, creados = 0;
  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  function cfg() { return Almacen.estado.config; }
  function pct(v, t) { return (v / t * 100) + '%'; }
  function frameDe(dx, dy) { var ang = Math.atan2(-dy / ELEV, dx) * 180 / Math.PI; return Math.round(((ang % 360) + 360) % 360 / 15) % 24; }
  function inv(r) { return r.slice().reverse(); }

  function crearCaja() {
    caja = document.createElement('div'); caja.className = 'caja-reparto'; caja.style.left = pct(CAJA.x, AN); caja.style.top = pct(CAJA.y, AL);
    caja.innerHTML = '<img alt="" src="assets/ciudad/obs-caja.webp"><span class="pila"></span><b></b>'; caja.id = 'granero'; caja.setAttribute('aria-label', 'Granero: comida lista para repartir'); capa.appendChild(caja);
    caja.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); aMano(); }); pintarCaja();
  }
  // tocar el granero: se manda comida a donde más falta
  function aMano() { if (window.Energia && Energia.conCarro() && !repartoEnCurso && G() >= 2 && Energia.falta()) { Sonidos.efecto('semilla', cfg()); llamarReparto(); return; } if (repartoEnCurso) { fx.melo('El carro ya está repartiendo.'); return; } var n = G(), id = window.Energia && Energia.falta(); if (!n) { fx.melo('El granero está vacío.'); return; } if (!id) { fx.melo('Ningún edificio necesita comida ahora.'); return; } Sonidos.efecto('semilla', cfg()); Energia.llevar(id, 2, '🧺'); }
  // el granero: lo que hay para repartir (js/energia.js)
  function G() { return window.Energia ? Energia.granero() : 0; }
  function pintarCaja() { if (!caja) return; var n = G(); caja.querySelector('b').textContent = '🍎 ' + n; caja.querySelector('.pila').textContent = n ? FRUTAS.slice(0, Math.min(4, 1 + Math.floor(n / 6))).join('') : ''; caja.hidden = !activo && !n; }

  function crearObrero(i) {
    var el = document.createElement('div'); el.className = 'rob-obj obrero'; el.style.backgroundImage = 'url(assets/ciudad/robot-blanco.webp)'; el.setAttribute('aria-hidden', 'true'); el.style.opacity = 0;
    capa.appendChild(el);
    var w = { i: i, el: el, x: PISTA[0][0], y: PISTA[0][1], hd: { x: 0, y: 1 }, lx: 0, ly: 0, frame: -1, est: 'sale', ruta: PISTA.slice(1), r: 0, t: 0, carga: false, primera: true, spr: 'blanco' };
    ponerFrame(w, frameDe(0, 1)); pos(w, 0); obreros.push(w); creados++;
    setTimeout(function () { el.style.transition = 'opacity .8s'; el.style.opacity = 1; }, 30);
    return w;
  }
  function ponerFrame(w, f) { if (w.frame !== f) { w.frame = f; w.el.style.backgroundPosition = (f / 23 * 100) + '% 0'; } }
  function sprite(w, carga) { var s = carga ? 'blanco-fruta' : 'blanco'; if (w.spr !== s) { w.spr = s; w.el.style.backgroundImage = 'url(assets/ciudad/robot-' + s + '.webp)'; } }
  function pos(w, dt) {
    var tx = -w.hd.y * 6, ty = w.hd.x * 5;
    if (!dt) { w.lx = tx; w.ly = ty; } else { w.lx += (tx - w.lx) * Math.min(1, dt * 5); w.ly += (ty - w.ly) * Math.min(1, dt * 5); }
    w.px = w.x + w.lx; w.py = w.y + w.ly; w.el.style.left = pct(w.px, AN); w.el.style.top = pct(w.py, AL);
  }
  function avanza(w, dt) {
    if (w.stun > 0) { w.stun -= dt; return false; }
    var m = VEL * dt * (window.Salud ? Salud.destreza() : 1) * (window.Seres ? Seres.impulso(w.x, w.y) : 1);   // el Estudio los hace más hábiles y el Éter los frena; la luz de los drones también los acelera
    while (m > 0 && w.r < w.ruta.length) {
      var p = w.ruta[w.r], dx = p[0] - w.x, dy = p[1] - w.y, d = Math.hypot(dx, dy);
      if (d <= m) { w.x = p[0]; w.y = p[1]; w.r++; m -= d; if (d > 0.01) { w.hd = { x: dx / d, y: dy / d }; } }
      else { w.x += dx / d * m; w.y += dy / d * m; w.hd = { x: dx / d, y: dy / d }; m = 0; }
    }
    ponerFrame(w, frameDe(w.hd.x, w.hd.y)); pos(w, dt);
    return w.r >= w.ruta.length;
  }
  function fruta(x, y, em) {
    var s = document.createElement('span'); s.className = 'fruta-sube'; s.textContent = em; s.style.left = pct(x, AN); s.style.top = pct(y, AL); capa.appendChild(s); setTimeout(function () { s.remove(); }, 1500);
  }
  function paso(dt) {
    if (!activo || H().objetos === false) return;
    reloj += dt;
    if (obreros.length < N_OBREROS) { spawnT -= dt; if (spawnT <= 0) { crearObrero(obreros.length); spawnT = 7; } }
    obreros.forEach(function (w) {
      if (w.est === 'sale' || w.est === 'ida' || w.est === 'vuelta') {
        if (avanza(w, dt)) {
          if (w.est === 'vuelta') { w.est = 'deja'; w.t = 0; } else { w.est = 'busca'; w.t = 0; }
        }
      } else if (w.est === 'busca') {
        // en el cultivo: va por la planta madura más cercana (o limpia una podrida); si no hay, espera
        w.t -= dt; w.el.style.translate = '0 ' + (Math.sin(reloj * 3 + w.i) * 0.8) + 'px';
        if (w.t <= 0) {
          w.t = 0.7; var pl = window.Cosecha && Cosecha.maduraCerca(w.x, w.y, true);
          if (pl) { w.obj = pl; w.ruta = [[pl.x, pl.y + 10]]; w.r = 0; w.est = 'alcampo'; w.el.style.translate = ''; }
        }
      } else if (w.est === 'alcampo') {
        if (avanza(w, dt)) { w.est = 'cosecha'; w.t = 0; }
      } else if (w.est === 'cosecha') {
        w.t += dt; w.el.style.translate = '0 ' + (Math.sin(w.t * 9) * 1.2) + 'px';
        if (w.t > 2.4) {
          w.el.style.translate = ''; var tipo = window.Cosecha && Cosecha.cosechar(w.obj); w.obj = null;
          if (tipo) { w.carga = true; sprite(w, true); fruta(w.px, w.py - 22, { tomate: '🍅', zanahoria: '🥕', maiz: '🌽' }[tipo] || '🍎'); Sonidos.efecto('planta', cfg()); w.ruta = vuelta(w); w.r = 0; w.est = 'vuelta'; }
          else { w.est = 'busca'; w.t = 0; }   // era una planta podrida: la limpió y sigue buscando
        }
      } else if (w.est === 'deja') {
        w.t += dt;
        if (w.t > 0.5 && w.carga && G() < Energia.TOPE_GRANERO) {
          w.carga = false; sprite(w, false); Energia.guardar(Cosecha.FRUTA); pintarCaja(); fruta(CAJA.x, CAJA.y - 16, '+' + Cosecha.FRUTA + ' 🍎'); Sonidos.efecto('semilla', cfg());
        }
        if (w.t > 1 && !w.carga) { w.ruta = (Math.random() < 0.25 ? paseo() : CAMINOS[0]).slice(1); w.r = 0; w.est = 'ida'; }
      }
    });
  }
  function llamarReparto() {
    if (!window.Carros || !Carros.llamarReparto) return;
    if (!window.Energia || !Energia.falta()) return; repartoEnCurso = true; pintarCaja();
    Carros.llamarReparto();
  }

  // el carro de reparto lo construye el segundo robot del Taller (2★ en Ética): sale solo cuando hay comida y alguien la necesita
  var tRep = 0; setInterval(function () { var pa = $('#pantalla-algoritmos'), h = H(); if (!capa || !pa || pa.hidden || !window.Energia || !Energia.conCarro() || (window.Mundo && Mundo.muerto()) || (h.apoc && h.apoc.fase) || h.bomba === 'descontrolada') return; if (!Almacen.estado.vistas.reparto && window.Saber) { Almacen.estado.vistas.reparto = true; Almacen.guardar(); Saber.avisar({ id: 'n_reparto', icono: '🧺', titulo: 'El carro de reparto', texto: 'El segundo robot lo construyó. Lleva la comida del granero a los seis edificios y a la torre. Toca el granero para llamarlo.', clase: 'logro' }); } if (repartoEnCurso) return; if (++tRep >= 20 && G() >= 6 && Energia.falta()) { tRep = 0; llamarReparto(); } }, 1000);
  window.Obreros = {
    iniciar: function () { ciudad = $('#ciudad'); capa = $('#carrosCapa'); fx = Retos.fx; crearCaja(); window.__obreros = { lista: function () { return obreros; }, caja: G, paso: paso, activo: function () { return activo; } }; },
    // los carros están reparados: comienza la ciudad viva
    activar: function () { if (activo) return; activo = true; spawnT = 2; var h = H(); h.cajasTorre = h.cajasTorre || 0; pintarCaja(); },
    paso: paso,
    repartoTerminado: function () { repartoEnCurso = false; tRep = 0; var h = H(); if ((h.cajasTorre || 0) >= CAJAS_TORRE && !h.abundancia) { h.abundancia = true; Almacen.guardar(); fx.aviso({ icono: '🧺', titulo: '¡Abundancia!', texto: 'Hay 12 cajas en la torre y Cultura llamó a compartirlas. Mientras estén ahí, cada nivel que superes regala comida a otro edificio.' }); if (window.Ciudad) Ciudad.actualizar(); } },
    golpear: function (x, y, r) { obreros.forEach(function (w) { if (Math.hypot(w.x - x, (w.y - y) * 1.3) < r) w.stun = 2.5; }); },
    limpiar: function () { obreros.forEach(function (w) { w.el.remove(); }); obreros = []; creados = 0; activo = false; repartoEnCurso = false; pintarCaja(); },
    cajas: G, pintar: pintarCaja
  };
})();
