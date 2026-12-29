/* Energía de cada edificio: la razón para jugar las actividades.
   - Cada edificio tiene una Energía (0-100 %) que baja sola. Cada estrella la frena un 15 %.
   - Jugar su actividad la recarga (+15 % por intento aprobado, 100 % si gana una estrella).
   - Mientras el cristal está sano y la energía baja de 15 %, el cristal GASTA 1 estrella del edificio para sostenerlo
     (un rayo sale del edificio al cristal y el cristal le devuelve la energía). Sin estrellas, el edificio se apaga.
   - El cristal corrupto lo hace rápido y sin control: gasta más estrellas, mejora y daña a la vez.
   - Un edificio con SU cristal nunca baja de 35 %: sigue funcionando aunque la torre pierda el suyo.
   - Un edificio con 5 estrellas tiene LUZ PROPIA: ya no pierde energía, con cristal o sin él.
   - Con el final bueno (la semilla o el equilibrio) el cristal desaparece y deja de gastar estrellas: la energía queda al 100 %. */
(function () {
  'use strict';
  var IDS = ['piano', 'receta', 'robot', 'arbol', 'robots', 'libro'];
  var CAMPOS = { piano: 'Artes', receta: 'Cultura', robot: 'Ingeniería', arbol: 'Biología', robots: 'Ética', libro: 'Lenguaje' };
  var PISO = 35, BAJA = 0.12, UMBRAL = 15, TRAS_GASTO = 60, FRENO = 0.15, ESPERA_GASTO = 5, TOPE_CORRUPCION = 8;
  // con los anillos unidos, cada 12 s el edificio con más energía le pasa un poco al que menos tiene
  var tAnillo = 0;
  function compartir(dt) {
    if (!(window.Luces && Luces.hay('anillos'))) return; tAnillo += dt; if (tAnillo < 12) return; var m = mapa(), L = IDS.filter(function (id) { return m[id] !== undefined && vivo(id); }).sort(function (a, b) { return m[b] - m[a]; }), a = L[0], b = L[L.length - 1]; if (L.length < 2 || m[a] < 50 || m[a] - m[b] < 20) return; tAnillo = 0;
    if (!propia(a)) m[a] = acota(m[a] - 5); var p = puntos(); fx = fx || (window.Retos && Retos.fx); if (p && fx && cfg().animaciones !== false) { var u = p.top[a], w = p.top[b]; fx.rayo(u[0], u[1] + 60, p.cx, p.cy + 150, '#ffd98a'); setTimeout(function () { fx.rayo(p.cx, p.cy + 150, w[0], w[1] + 60, '#ffd98a'); }, 260); } E.visita(b, 10, '🤝');
  }
  var esperaT = 0, corrT = 0, gastosCorr = 0, fx = null;
  function H() { return Almacen.estado.historia; }
  function cfg() { return Almacen.estado.config; }
  function est(id) { return Almacen.estado.actividades[id].estrellas; }
  function mapa() { H().energia = H().energia || {}; return H().energia; }
  function acota(v) { return Math.max(0, Math.min(100, v)); }
  function final() { var h = H(); return !!(h.finales.bueno || h.observatorio >= 4); }
  function cristalActivo() { var h = H(); return (window.Mina && !Mina.libre() ? Mina.encendida() : (h.energizados.length >= 6 || Almacen.hechas() >= 3)) && !h.torreRota && !final(); }
  function propia(id) { return est(id) >= Almacen.MAX_ESTRELLAS; }
  function conCristal(id) { return H().energizados.indexOf(id) >= 0; }
  function vivo(id) { var h = H(); return (h.destruidos || []).indexOf(id) < 0; }

  function pintar() {
    var m = mapa();
    IDS.forEach(function (id) {
      var f = document.querySelector('#escena .ficha[data-id="' + id + '"]'); if (!f) return;
      var v = m[id], c = f.querySelector('.cartel');
      // las estrellas del letrero siempre al día (el cristal puede gastar alguna)
      var se = c && c.querySelector('.estrellas'), ne = est(id); if (se && se.dataset.n !== String(ne)) { var antes = se.dataset.n; se.dataset.n = ne; se.textContent = '★'.repeat(ne) + '☆'.repeat(Almacen.MAX_ESTRELLAS - ne); if (antes !== undefined && ne < +antes) { se.classList.remove('pierde'); void se.offsetWidth; se.classList.add('pierde'); } }
      var b = f.querySelector('.en-barra');
      if (v === undefined || !c) { if (b) b.hidden = true; f.classList.remove('apagado', 'baja'); return; }
      if (!b) { b = document.createElement('u'); b.className = 'en-barra'; b.setAttribute('aria-hidden', 'true'); b.innerHTML = '<i></i>'; c.appendChild(b); }
      b.hidden = false; b.querySelector('i').style.width = Math.round(v) + '%';
      b.className = 'en-barra ' + (v > 50 ? 'ok' : (v > 20 ? 'med' : 'bajo'));
      f.classList.toggle('apagado', v <= 0); f.classList.toggle('propia', propia(id)); f.classList.toggle('baja', v > 0 && v < 30);
      f.title = CAMPOS[id] + ': energía ' + Math.round(v) + ' %. ' + (window.Seres ? Seres.funcion(id) : '');
    });
  }
  function puntos() { return window.Torre && Torre.puntos ? Torre.puntos() : null; }
  function flota(x, y, txt) {
    var cap = document.querySelector('#torreCapa'); if (!cap) return;
    var s = document.createElement('span'); s.className = 'fruta-sube'; s.textContent = txt; s.style.left = (x / 1344 * 100) + '%'; s.style.top = (y / 756 * 100) + '%'; cap.appendChild(s); setTimeout(function () { s.remove(); }, 1600);
  }
  // el cristal gasta estrellas del edificio: sale electricidad del edificio y el cristal devuelve la mejora
  function gastar(id, n, corrupto) {
    var a = Almacen.estado.actividades[id]; if (!a || a.estrellas <= 0) return false;
    n = Math.min(n, a.estrellas); a.estrellas -= n; var m = mapa(); m[id] = corrupto ? acota((m[id] || 0) + 30) : TRAS_GASTO;
    Almacen.guardar();
    var p = puntos(); fx = fx || (window.Retos && Retos.fx);
    if (p && fx && cfg().animaciones !== false) {
      var t = p.top[id], col = corrupto ? '#ff3a3a' : '#9fe8ff', col2 = corrupto ? '#ff9a5a' : '#ffe680';
      fx.rayo(t[0], t[1] + 40, p.cx, p.cy + 20, col);
      setTimeout(function () { fx.rayo(p.cx, p.cy + 20, t[0], t[1] + 40, col2); fx.estallido(t[0], t[1] + 40, col2, window.Rend ? Rend.n(24) : 24); flota(t[0], t[1] + 10, '⭐−' + n); }, 380);
      Sonidos.efecto(corrupto ? 'error' : 'pulso', cfg());
    }
    if (window.Ciudad) Ciudad.actualizar(); if (window.Salud) Salud.actualizar(); pintar();
    return true;
  }
  // se ve quién recibe energía: el edificio brilla un momento y su barra late
  function brillo(id) { var f = document.querySelector('#escena .ficha[data-id="' + id + '"]'); if (!f || cfg().animaciones === false) return; f.classList.remove('recibe'); void f.offsetWidth; f.classList.add('recibe'); clearTimeout(f.__rec); f.__rec = setTimeout(function () { f.classList.remove('recibe'); }, 1300); }
  function recargar(id, v) { var m = mapa(); if (m[id] === undefined) return; m[id] = acota(m[id] + v); Almacen.guardar(); pintar(); }

  var E = window.Energia = {
    valor: function (id) { return mapa()[id]; },
    gastar: gastar, recargar: recargar, pintar: pintar, brillo: brillo,
    // la torre perdió su cristal: se apagan los que no tienen cristal propio ni estrellas. Devuelve cuántos siguen encendidos
    sinTorre: function () { var m = mapa(), n = 0; if (window.Luces && Luces.hay('anillos')) return IDS.filter(function (id) { return vivo(id) && est(id) > 0; }).length;   // con los anillos unidos, los edificios no dependían del cristal
      IDS.forEach(function (id) { if (m[id] === undefined || !vivo(id)) return; if (propia(id)) m[id] = 100; else if (!conCristal(id)) m[id] = Math.min(m[id], est(id) * 12); if (m[id] > 0) n++; }); Almacen.guardar(); pintar(); return n; },
    propia: propia,
    llenar: function (id) { mapa()[id] = 100; Almacen.guardar(); pintar(); },
    // un carro sano visitó el edificio: lo recarga un poco
    visita: function (id, cant, quien) { brillo(id); var m = mapa(); if (m[id] === undefined) return; window.__nVisitas = (window.__nVisitas || 0) + 1; cant = cant || 8; m[id] = acota(m[id] + cant); Almacen.guardar(); pintar(); var p = puntos(); if (p && cfg().animaciones !== false) { fx = fx || (window.Retos && Retos.fx); var t = p.top[id]; if (fx && t) { fx.estallido(t[0], t[1] + 60, '#7ff5ff', window.Rend ? Rend.n(12) : 12); flota(t[0], t[1] + 30, (quien ? quien + ' ' : '') + '+' + cant + ' ⚡'); } } },
    dano: function (id, n) { var m = mapa(), v = m[id]; if (v === undefined) return; m[id] = acota(v - (v > 70 ? n * 0.4 : n)); Almacen.guardar(); pintar(); },
    // un segundo de juego con la ciudad a la vista
    tick: function (dt) {
      var h = H(), m = mapa(), act = cristalActivo();
      if (final()) { IDS.forEach(function (id) { if (m[id] !== undefined && m[id] < 100) m[id] = 100; }); pintar(); return; }
      if (h.apoc && h.apoc.fase) return;
      // la energía existe para un edificio cuando está energizado o el cristal ya sostiene la ciudad
      IDS.forEach(function (id) { if (m[id] === undefined && (act || h.energizados.indexOf(id) >= 0)) m[id] = h.energizados.indexOf(id) >= 0 || h.energizados.length >= 6 || !(window.Mina && Mina.encendida()) ? 100 : 65; });   // la torre reparte 65 %; con su propio cristal un edificio llega a 100
      var na = window.Seres ? Seres.nivel('piano') : 0, armonia = (1 - (na === 2 ? 0.35 : (na === 1 ? 0.2 : 0))) * ((h.cajasTorre || 0) >= 12 ? 0.7 : 1) * (window.Luces && Luces.hay('reloj') ? 0.8 : 1) * (window.Cristal ? Cristal.factor('energia') : 1);   // notas de Artes: la energía baja más lento
      IDS.forEach(function (id) { if (m[id] === undefined || !vivo(id)) return; 
        if (propia(id)) { m[id] = Math.min(100, m[id] + 0.6 * dt); return; }
        var v = Math.max(0, m[id] - BAJA * dt * (1 - FRENO * est(id)) * armonia); if (conCristal(id) && v < PISO) v = Math.min(PISO, m[id] + 0.5 * dt); m[id] = v; });
      compartir(dt); esperaT -= dt;
      if (act && !h.corrupcion && esperaT <= 0) {
        var bajos = IDS.filter(function (id) { return m[id] !== undefined && vivo(id) && m[id] <= UMBRAL && est(id) > 0; });
        if (bajos.length) { esperaT = ESPERA_GASTO; gastar(bajos[Math.floor(Math.random() * bajos.length)], 1, false); }
      }
      // cristal corrupto: gasta estrellas a lo loco, mejora y daña a la vez
      if (act && h.corrupcion) {
        corrT -= dt;
        if (corrT <= 0 && gastosCorr < TOPE_CORRUPCION) {
          corrT = 7 + Math.random() * 3;
          var con = IDS.filter(function (id) { return vivo(id) && est(id) > 0; });
          if (con.length) { gastosCorr++; gastar(con[Math.floor(Math.random() * con.length)], h.corrupcion === 'critica' ? 2 : 1, true); }
          if (Math.random() < 0.4) {   // daño extra: otro edificio pierde energía o se pudre una planta
            var otro = IDS[Math.floor(Math.random() * IDS.length)]; if (m[otro] !== undefined) m[otro] = Math.max(0, m[otro] - 25);
            if (window.Cosecha && Math.random() < 0.6) Cosecha.dañar(1);
          }
        }
      } else if (!h.corrupcion) { gastosCorr = 0; corrT = 6; }
      Almacen.guardar(); pintar();
    },
    iniciar: function () {
      var o = Almacen.registrar;
      Almacen.registrar = function (id, r) {
        var antes = Almacen.estado.actividades[id] ? Almacen.estado.actividades[id].estrellas : 0, res = o.apply(this, arguments);
        var a = Almacen.estado.actividades[id], m = mapa();
        if (a && r && r.aprobado && window.Torre && Torre.estudiar) Torre.estudiar(a.estrellas > antes ? 4 : 2);
        if (a && m[id] !== undefined && r && r.aprobado) { m[id] = a.estrellas > antes ? 100 : acota(m[id] + 15); if (a.estrellas <= antes) H().mejoras = Math.min(60, (H().mejoras || 0) + 1); Almacen.guardar(); pintar(); }   // si no superó su marca, el edificio no gana estrellas, pero el esfuerzo ayuda a la ciudad
        return res;
      };
      window.__energia = { tick: E.tick, valor: E.valor, gastar: gastar, mapa: mapa, UMBRAL: UMBRAL };
      pintar();
    }
  };
})();
