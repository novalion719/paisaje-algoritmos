/* La comida 🍎: lo que mueve la ciudad.
   sembrar → cosechar → llevar comida → jugar → ganar estrellas → conseguir ayudantes que siembran, cosechan y llevan mejor.
   Cada edificio tiene una despensa (de 3 a 8, según las estrellas de Cultura). Los niveles 1 a 3 no gastan: los sostiene el cristal del comienzo. Del 4 al 15, superar un nivel
   nuevo gasta 1. Fallar, practicar o recuperar un nivel perdido no gasta. Lo que cosechan los robots va al granero y de ahí lo llevan los ayudantes.
   h.comida = { id: 0-8 } · h.granero = 0-24. Los edificios no tienen vida ni energía que baje. */
(function () {
  'use strict';
  var IDS = ['piano', 'receta', 'robot', 'arbol', 'robots', 'libro'], TOPE_GRANERO = 24, LIBRES = 3, TOPE_CORRUPCION = 6;
  var gT = {}, vacioDesde = {}, tPudre = 40;
  var CAMPOS = { piano: 'Artes', receta: 'Cultura', robot: 'Ingeniería', arbol: 'Biología', robots: 'Ética', libro: 'Lenguaje' };
  var corrT = 7, gastosCorr = 0, fx = null;
  function H() { return Almacen.estado.historia; }
  function cfg() { return Almacen.estado.config; }
  // Cultura enseña a guardar y compartir: cada estrella suya agranda la despensa de todos (de 3 a 8)
  function max() { return 3 + Almacen.estado.actividades.receta.estrellas; }
  function P() { var h = H(); return (h.comida = h.comida || {}); }
  function vivo(id) { return (H().destruidos || []).indexOf(id) < 0; }
  function est(id) { return Almacen.estado.actividades[id].estrellas; }
  function quieta() { var h = H(); return h.finales.bueno || h.observatorio >= 4 || !Ciudad.creada() || (h.apoc && h.apoc.fase) || h.bomba === 'descontrolada' || !!(window.Mundo && Mundo.muerto()); }
  // segundos que dura 1 🍎 en un edificio: con más estrellas piensa más y come más; con la torre dañada rinde menos
  function dura(id) { return (160 - 14 * est(id)) / Esperanza.gasto(); }
  // un edificio con comida produce conocimiento; sin ella, al minuto descansa y su ayuda al mapa se detiene
  function trabaja(id) { if (!vivo(id)) return false; return est(id) < 1 || quieta() || (P()[id] | 0) > 0 || (vacioDesde[id] || 0) < 60; }
  function activo(id) { return window.Ciudad && Ciudad.creada() && vivo(id); }
  function puntos() { return window.Torre && Torre.puntos ? Torre.puntos() : null; }
  function flota(x, y, txt) { var cap = document.querySelector('#torreCapa'); if (!cap) return; var s = document.createElement('span'); s.className = 'fruta-sube'; s.textContent = txt; s.style.left = (x / 1344 * 100) + '%'; s.style.top = (y / 756 * 100) + '%'; cap.appendChild(s); setTimeout(function () { s.remove(); }, 1900); }
  function brillo(id) { var f = document.querySelector('#escena .ficha[data-id="' + id + '"]'); if (!f || cfg().animaciones === false) return; f.classList.remove('recibe'); void f.offsetWidth; f.classList.add('recibe'); clearTimeout(f.__rec); f.__rec = setTimeout(function () { f.classList.remove('recibe'); }, 1300); }
  // ante un peligro grande todos comparten: mientras dure, aprender en Ética no gasta comida
  function emergencia() { var h = H(); return h.bomba === 'cargada' || h.bomba === 'descontrolada' || !!(h.apoc && (h.apoc.fase === 'construye' || h.apoc.fase === 'bombas')); }
  // ¿el nivel n de este edificio pide comida?
  function pide(id, n) { var a = Almacen.estado.actividades[id]; if (id === 'robots' && emergencia()) return false; return !!a && n > LIBRES && n > (a.max | 0); }

  function pintar() {
    IDS.forEach(function (id) {
      var f = document.querySelector('#escena .ficha[data-id="' + id + '"]'), c = f && f.querySelector('.cartel'); if (!c) return; var a = Almacen.estado.actividades[id], ne = a.estrellas, av = ne >= 5 ? 0 : (a.avance | 0), se = c.querySelector('.estrellas'), clave = ne + '.' + av;
      if (se && se.dataset.n !== clave) { var antes = parseFloat(se.dataset.n); se.dataset.n = clave; se.innerHTML = [0, 1, 2, 3, 4].map(function (k) { return k < ne ? '<i class="llena">★</i>' : (k === ne && av ? '<i class="parte p' + av + '">☆</i>' : '<i>☆</i>'); }).join(''); if (!isNaN(antes) && parseFloat(clave) < antes) { se.classList.remove('pierde'); void se.offsetWidth; se.classList.add('pierde'); } }
      var b = f.querySelector('.comida-ed'), n = P()[id] | 0, ver = vivo(id) && (n > 0 || Almacen.niveles(id) >= LIBRES && !(id === 'robots' && emergencia())), k = ver ? n + '/' + max() + (est(id) >= 1 && !n ? '!' : '') : ''; if (!b) { b = document.createElement('span'); b.className = 'comida-ed'; b.setAttribute('aria-hidden', 'true'); f.appendChild(b); }
      if (b.dataset.n !== k) { b.dataset.n = k; b.hidden = !ver; b.textContent = '🍎 ' + n; b.classList.toggle('vacia', !n && est(id) >= 1); b.classList.toggle('bien', n > 1); }
      f.classList.toggle('propia', ne >= 5); f.classList.toggle('descansa', !trabaja(id)); f.classList.remove('apagado', 'baja');
    });
    if (window.Obreros && Obreros.pintar) Obreros.pintar();
  }
  function granero() { return H().granero | 0; }
  function guardar(n) { var h = H(), a = granero(); h.granero = Math.min(TOPE_GRANERO, a + n); Almacen.guardar(); if (window.Obreros && Obreros.pintar) Obreros.pintar(); return h.granero - a; }
  function lluevePlato(id, n, quien, extra) { brillo(id); var T = puntos(), t = T && T.top[id]; if (!t || cfg().animaciones === false) return; fx = fx || (window.Retos && Retos.fx); if (fx) fx.estallido(t[0], t[1] + 60, '#ffcf70', window.Rend ? Rend.n(12) : 12); flota(t[0], t[1] + 30, (quien ? quien + ' ' : '') + (extra || '+' + n + ' 🍎')); }
  // a quién le hace falta: primero los que ya la necesitan para seguir; entre ellos, el que menos tiene
  function falta(menos) {
    var L = IDS.filter(function (id) { return activo(id) && (P()[id] | 0) < max() && id !== menos; }), ya = L.filter(function (id) { return est(id) >= 1; });
    return (ya.length ? ya : L).sort(function (a, b) { return (P()[a] | 0) - (P()[b] | 0) || Almacen.niveles(a) - Almacen.niveles(b); })[0];
  }
  // comida nueva para un edificio. Lo que no cabe pasa a otro si los anillos están unidos; si no, al granero
  function dar(id, n, quien) {
    if (!activo(id)) return 0; var p = P(), antes = p[id] | 0, g = Math.max(0, Math.min(max() - antes, n)), sobra = n - g; p[id] = antes + g; Almacen.guardar(); if (g) lluevePlato(id, g, quien); pintar();
    if (sobra > 0) { var otro = window.Luces && Luces.hay('anillos') ? falta(id) : null; if (otro) { var T = puntos(); fx = fx || (window.Retos && Retos.fx); if (T && fx && cfg().animaciones !== false) { var u = T.top[id], w = T.top[otro]; fx.rayo(u[0], u[1] + 60, T.cx, T.cy + 150, '#ffd98a'); setTimeout(function () { fx.rayo(T.cx, T.cy + 150, w[0], w[1] + 60, '#ffd98a'); }, 260); } var q = Math.min(max() - (P()[otro] | 0), sobra); P()[otro] = (P()[otro] | 0) + q; sobra -= q; lluevePlato(otro, q, '🤝'); } if (sobra > 0) guardar(sobra); pintar(); }
    return g;
  }
  // un ayudante saca comida del granero y la deja en el edificio. Con el cristal transparente lleva una más, sin gastar
  function llevar(id, n, quien) {
    if (!activo(id)) return 0; var h = H(), k = Math.min(n, granero(), max() - (P()[id] | 0)); if (k <= 0) return 0; h.granero = granero() - k; dar(id, k + (h.cristal === 'blanco' && !h.corrupcion ? 1 : 0), quien); if (window.Obreros && Obreros.pintar) Obreros.pintar(); return k;
  }
  function perder(id, k, quien) {
    if (!vivo(id)) return 0; var n = Almacen.perder(id, k); if (!n) return 0; var hc = H(); hc.causa = hc.causa || {}; hc.causa[id] = quien || '💥'; pintar(); if (window.Ciudad) Ciudad.actualizar(); if (window.Salud) Salud.actualizar(); var T = puntos(), t = T && T.top[id]; if (t) flota(t[0], t[1] + 10, (quien ? quien + ' ' : '') + '−' + n + (n === 1 ? ' nivel' : ' niveles')); return n;
  }

  var E = window.Energia = {
    get MAX() { return max(); }, TOPE_GRANERO: TOPE_GRANERO, CAMPOS: CAMPOS, pintar: pintar, brillo: brillo, pide: pide, falta: falta, dar: dar, llevar: llevar, guardar: guardar, granero: granero, perder: perder, emergencia: emergencia,
    comida: function (id) { return P()[id] | 0; },
    gastar: function (id) { var p = P(); if (!(p[id] | 0)) return false; p[id]--; Almacen.guardar(); pintar(); return true; },
    // el cristal se rompió: nadie se apaga; cuántos siguen encendidos por lo que se jugó en ellos
    sinTorre: function () { return IDS.filter(function (id) { return vivo(id) && Almacen.niveles(id) > 0; }).length; },
    trabaja: trabaja, dura: dura, hambre: function (id) { return vivo(id) && est(id) >= 1 && !(P()[id] | 0) && !quieta(); }, conCarro: function () { return est('robots') >= 2; },
    // cuántos edificios están produciendo conocimiento ahora (0 a 6)
    producen: function () { return IDS.filter(function (id) { return vivo(id) && est(id) >= 1 && ((P()[id] | 0) > 0 || quieta()); }).length; },
    // cada segundo, también mientras se juega (más despacio): cada edificio gasta su comida; la del granero se daña si nadie la reparte
    consume: function (dt) {
      if (quieta() || emergencia()) return; var p = P(), h = H(), algo = false;
      IDS.forEach(function (id) { if (!vivo(id) || est(id) < 1) return; if (!(p[id] | 0)) { vacioDesde[id] = (vacioDesde[id] || 0) + dt; return; } vacioDesde[id] = 0; if (gT[id] === undefined) gT[id] = dura(id) * (0.6 + Math.random() * 0.4); gT[id] -= dt; if (gT[id] <= 0) { gT[id] = dura(id); p[id]--; algo = true; var T = puntos(), t = T && T.top[id]; if (t) flota(t[0], t[1] + 40, '📖'); } });
      if (granero() > 2) { tPudre -= dt * Esperanza.gasto(); if (tPudre <= 0) { tPudre = E.conCarro() ? 80 : 40; h.granero--; algo = true; var z = Zonas.get('obrerosCaja'); flota(z.x, z.y - 26, '🍂 −1'); if (!E.conCarro() && !Almacen.estado.vistas.sePudre) { Almacen.estado.vistas.sePudre = true; if (window.Retos) Retos.fx.melo('La comida guardada se daña. Tócala para repartirla, o despierta en Ética a quien construya un carro de reparto.'); } } }
      if (algo) { Almacen.guardar(); pintar(); }
    },
    // cada segundo: solo el cristal corrupto hace daño
    tick: function (dt) {
      var h = H(); if (h.finales.bueno || h.observatorio >= 4 || (h.apoc && h.apoc.fase)) { pintar(); return; }
      if (h.corrupcion && !h.torreRota) {
        corrT -= dt; if (corrT <= 0 && gastosCorr < TOPE_CORRUPCION) {
          corrT = 9 + Math.random() * 4; var con = IDS.filter(function (id) { return vivo(id) && Almacen.niveles(id) > 0; }); if (con.length) { gastosCorr++; var id = con[Math.floor(Math.random() * con.length)], T = puntos(), t = T && T.top[id]; fx = fx || (window.Retos && Retos.fx); if (T && fx && cfg().animaciones !== false) fx.rayo(t[0], t[1] + 40, T.cx, T.cy + 20, '#ff3a3a'); perder(id, h.corrupcion === 'critica' ? 2 : 1, '🔮'); Sonidos.efecto('error', cfg()); }
          if (window.Cosecha && Math.random() < 0.3) Cosecha.dañar(1);
        }
      } else if (!h.corrupcion) { gastosCorr = 0; corrT = 7; }
      pintar();
    },
    iniciar: function () {
      // abundancia: mientras haya 12 cajas en la torre, cada nivel superado regala comida a otro edificio
      Almacen.alSuperar(function (id, n, cuenta) { if (cuenta && n === 3 && !(P()[id] | 0)) { P()[id] = 2; Almacen.guardar(); } if (cuenta && n % 3 === 0) Esperanza.sube(3); if (cuenta && (H().cajasTorre || 0) >= 12) { var q = falta(id); if (q) setTimeout(function () { dar(q, 1, '🧺'); }, 1500); } pintar(); });
      setInterval(function () { var pa = document.querySelector('#pantalla-algoritmos'), ju = document.querySelector('#pantalla-juego'); if (pa && !pa.hidden) E.consume(1); else if (ju && !ju.hidden) E.consume(0.5); }, 1000);
      window.__energia = { tick: E.tick, dar: dar, llevar: llevar, falta: falta }; pintar();
    }
  };
})();
