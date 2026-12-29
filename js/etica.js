/* El robot de Ética (5★ en Ética): lo construyen los tres robots del taller en la zona de construcción, tarda un rato.
   A) Llamado por la bomba de la vagoneta: sale del taller, va por las calles hasta el carro, lo remolca al prado de arriba y la desarma allí.
      Si lo logra, sus conocimientos mejoran la ciudad; si falla, la bomba lo destruye a él y a lo que tenga cerca.
   B) Cuando los robots corruptos sueltan bombas: va de una en una, en orden al azar. Cada desarme gasta su capacidad, que se recarga despacio.
   C) Mientras no hay bombas ayuda en la ciudad: 1.º levanta edificios destruidos, 2.º arregla carros parados y 3.º recupera niveles perdidos.
   Todo gasta su energía (0-100). En el taller la recupera poco a poco: rápido si las estadísticas de la ciudad son altas, lento si son bajas.
   h.etica: null = no existe · 'listo' = construido. */
(function () {
  'use strict';
  var AN = 1344, AL = 756, ELEV = Math.sin(50 * Math.PI / 180), VEL = 105, T_OBRA = 22, COSTO = 30;
  var capa = null, fx = null, R = null, obra = null, cap = 100, tBase = 0, tRayo = 0, tRehacer = 0, barra = null, bar2 = null;
  function H() { return Almacen.estado.historia; }
  function cfg() { return Almacen.estado.config; }
  function pct(v, t) { return (v / t * 100) + '%'; }
  function crear(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; }
  // energía por segundo: 1,5 con la ciudad descuidada, hasta 7 con Tierra, Cielo y Estudio al máximo
  function recarga() { var S = window.Salud; return 1.5 + 5.5 * (S ? (S.tierra() + S.cielo() + S.estudio()) / 300 : 0.5); }
  function cargar(dt) { if (cap >= 100) return; cap = Math.min(100, cap + recarga() * dt); tRayo -= dt; if (tRayo <= 0 && R) { tRayo = 1.6; var f = crear('span', 'mas-uno rayito', '⚡+' + Math.max(1, Math.round(recarga() * 1.6))); f.style.left = pct(R.x + 10, AN); f.style.top = pct(R.y - 34, AL); document.querySelector('#torreCapa').appendChild(f); setTimeout(function () { f.remove(); }, 1300); } }
  function sitio() { return Zonas.get('tallerObra'); }
  function prob() { return Salud.probDesactivar() / 100; }
  function frame(dx, dy) { var a = Math.atan2(-dy / ELEV, dx) * 180 / Math.PI; R.el.style.backgroundPosition = ((Math.round(((a % 360) + 360) % 360 / 15) % 24) / 23 * 100) + '% 0'; }
  function poner() { R.el.style.left = pct(R.x, AN); R.el.style.top = pct(R.y, AL); if (R.b) { R.b.style.left = pct(R.x, AN); R.b.style.top = pct(R.y - 48, AL); } }
  function aparecer(x, y) { quitar(); R = { x: x, y: y, el: crear('div', 'rob-obj etica'), b: crear('div', 'etica-barra', '<i></i>'), ruta: [], est: 'quieto', t: 0 }; R.el.style.backgroundImage = 'url(assets/ciudad/robot-etica.webp)'; capa.appendChild(R.el); capa.appendChild(R.b); R.b.hidden = true; frame(0.3, 1); poner(); }
  function quitar() { if (R) { R.el.remove(); R.b.remove(); R = null; } }
  function progreso(v, cls) { if (!R) return; R.b.hidden = v === null; if (v !== null) { R.b.className = 'etica-barra ' + (cls || ''); R.b.firstChild.style.width = Math.round(v * 100) + '%'; } }

  /* ---------- construcción ---------- */
  function construir(alTerminar) {
    if (H().etica === 'listo') { if (!R) { var s0 = sitio(); aparecer(s0.x, s0.y); } R.ruta = []; R.llega = R.fin = null; R.est = 'quieto'; progreso(null); alTerminar(); return; }
    if (obra) { obra.f = alTerminar; return; }
    var s = sitio(); aparecer(s.x, s.y); R.est = 'obra'; obra = { t: 0, T: window.__obraSeg || T_OBRA, f: alTerminar }; R.el.style.clipPath = 'inset(100% 0 0 0)';
    fx.melo('Los tres robots del taller empiezan a construir al robot de Ética. Dales unos segundos…');
  }
  function pasoObra(dt) {
    obra.t += dt; var p = Math.min(1, obra.t / obra.T); R.el.style.clipPath = p >= 1 ? '' : 'inset(' + Math.round((1 - p) * 100) + '% 0 0 0)'; progreso(p, 'obra');
    if (p >= 1) { var f = obra.f; obra = null; H().etica = 'listo'; Almacen.guardar(); progreso(null); fx.onda(R.x, R.y, 80, 0.9, '#7ff5ff', 3); fx.estallido(R.x, R.y - 16, '#7ff5ff', 26); Sonidos.efecto('final', cfg()); R.est = 'quieto'; if (f) f(); }
  }

  /* ---------- moverse por las calles ---------- */
  function andar(x, y, f) { R.ruta = Carros.camino(R.x, R.y, x, y); R.llega = f; R.est = 'anda'; }
  function pasoAnda(dt) {
    var m = VEL * dt; while (m > 0 && R.ruta.length) { var q = R.ruta[0], dx = q[0] - R.x, dy = q[1] - R.y, d = Math.hypot(dx, dy); if (d > 0.5) frame(dx, dy); if (d <= m) { R.x = q[0]; R.y = q[1]; R.ruta.shift(); m -= d; } else { R.x += dx / d * m; R.y += dy / d * m; m = 0; } }
    poner(); if (!R.ruta.length) { R.est = 'quieto'; var f = R.llega; R.llega = null; if (f) f(); }
  }
  function trabajar(seg, x, y, f) { R.est = 'trabaja'; R.t = 0; R.T = seg; R.px = x; R.py = y; R.fin = f; frame(x - R.x, y - R.y); }
  function pasoTrabaja(dt) {
    R.t += dt; R.ch = (R.ch || 0) - dt; progreso(Math.min(1, R.t / R.T), 'corta'); if (R.ch <= 0) { R.ch = 0.12; fx.particula(R.px, R.py - 8, (Math.random() - 0.5) * 40, -12 - Math.random() * 34, '#7dffb0', 0.5, 0.5 + Math.random() * 0.8); fx.particula(R.px, R.py - 8, 0, 0, '#ffffff', 0.15, 1.6); }
    if (R.t >= R.T) { progreso(null); R.est = 'quieto'; var f = R.fin; R.fin = null; f(); }
  }
  function casa() { var s = sitio(); return { x: s.x + 34, y: s.y + 20 }; }
  function volver() { if (!R) return; R.mision = false; var s = casa(); andar(s.x, s.y, function () { R.est = 'base'; tBase = 0; frame(0.3, 1); }); }
  function hayBomba() { var b = H().bomba; return b === 'cargada' || b === 'descontrolada'; }
  // en el taller: se recarga y, si no hay bombas, busca en qué ayudar
  function pasoBase(dt) {
    cargar(dt); progreso(cap < 100 ? cap / 100 : null, 'carga'); tBase += dt; if (tBase < 5 || hayBomba() || (H().apoc && H().apoc.fase && H().apoc.fase !== 'robots')) return; tBase = 0;
    var E = Carros.EDIF(), h = H(), roto = (h.destruidos || [])[0], carro = Carros.varado();
    if (roto && cap >= 40) { var q = E[roto]; tarea(q.cx + 14, q.cy + q.w * 0.2 + 14, 9, 40, function () { var k = h.destruidos.indexOf(roto); if (k >= 0) { h.destruidos.splice(k, 1); Almacen.guardar(); fx.estallido(q.cx, q.cy - 20, '#9dff8a', 40); Sonidos.efecto('planta', cfg()); if (window.Ciudad) Ciudad.actualizar(); fx.melo('El robot de Ética levantó un edificio.'); } }); return; }
    if (carro && cap >= 25) { tarea(carro.x + 16, carro.y + 12, 5, 25, function () { Carros.repararAqui(carro.id); }); return; }
    if (cap >= 60 && Almacen.golpeados().length) { var bajo = Almacen.golpeados()[0], z = E[bajo]; tarea(z.cx + 14, z.cy + z.w * 0.2 + 14, 4, 20, function () { if (Almacen.recuperar(bajo, 1)) { if (window.Energia) { Energia.pintar(); Energia.brillo(bajo); } if (window.Ciudad) Ciudad.actualizar(); fx.onda(z.cx, z.cy, 90, 0.8, '#7dffb0', 3); fx.melo('El robot de Ética recuperó un nivel de ' + (window.Energia ? Energia.CAMPOS[bajo] : 'un edificio') + '.'); } }); }
  }
  function tarea(x, y, seg, gasto, f) { andar(x, y, function () { if (hayBomba()) { volver(); return; } trabajar(window.__obraSeg ? 1 : seg, x - 14, y - 12, function () { cap = Math.max(0, cap - gasto); f(); volver(); }); }); }
  function destruir() { if (!R) return; fx.bola(R.x, R.y - 10, 40, 0.9, '#ffb347'); fx.estallido(R.x, R.y - 12, '#9fe8ff', 40); H().etica = null; Almacen.guardar(); quitar(); obra = null; }

  /* ---------- A) la bomba de la vagoneta ---------- */
  function llamar() {
    if (ocupado()) { fx.melo('El robot de Ética ya está en camino.'); return false; }
    construir(function () { fx.melo('¡El robot de Ética está listo! Sale a buscar la vagoneta.'); R.mision = true; perseguir(); }); return true;
  }
  // ocupado con una bomba (o en construcción)
  function ocupado() { return !!R && (!!obra || R.mision); }
  function perseguir() {
    var p = Carros.posCar(), b = H().bomba; if (!R) return; if (!p || (b !== 'cargada' && b !== 'descontrolada')) { R.mision = false; volver(); return; }
    if (Math.hypot(p.x - R.x, p.y - R.y) < 40) { atrapar(); return; }
    var c = Carros.camino(R.x, R.y, p.x, p.y), L = 0, k = 0; while (k < c.length - 1 && L < 90) { L += Math.hypot(c[k + 1][0] - c[k][0], c[k + 1][1] - c[k][1]); k++; }   // la vagoneta se mueve: se vuelve a mirar cada pocos pasos
    R.ruta = c.slice(0, k + 1); R.llega = perseguir; R.est = 'anda';
  }
  function atrapar() {
    Bomba.sujetar(); fx.onda(R.x, R.y, 60, 0.6, '#7dffb0', 3); Sonidos.efecto('carga', cfg()); fx.melo('¡La tiene! Se la lleva a la parte de arriba del mapa, lejos de todos.');
    R.est = 'remolca'; Carros.remolcar(92, function () { R.est = 'quieto'; var c = Carros.posCar(); if (!c) { R.mision = false; volver(); return; } fx.melo('Empieza a desarmarla… Todo lo que estudiaste está en juego (' + Math.round(prob() * 100) + ' %).'); trabajar(window.__obraSeg ? 1 : 8, c.x, c.y, resultado); });
  }
  function resultado() { var bb = H().bomba; if (R) R.mision = false; cap = Math.max(0, cap - COSTO); if (bb !== 'cargada' && bb !== 'descontrolada') { volver(); return; } if (Math.random() < (window.__eticaProb === undefined ? prob() : window.__eticaProb)) { Bomba.desarmada(); setTimeout(volver, 900); } else { var x = R; fx.melo('No lo logró…'); Bomba.explotar(); if (x) destruir(); } }

  /* ---------- B) las bombas de los robots corruptos ---------- */
  function patrullar(M) { construir(function () { fx.melo('¡Sale el robot de Ética! Va por las bombas, una por una.'); R.mision = true; R.M = M; R.est = 'elige'; }); }
  function pasoElige(dt) {
    var M = R.M, L = M.activas(); cargar(dt);
    if (!L.length) { if (M.faltan()) { progreso(cap / 100); return; } progreso(null); R.M = null; if (M.fin) { R.x0 = 0; M.fin(); } return; }
    if (cap < COSTO) { progreso(cap / 100, 'baja'); if (!R.avisoCap) { R.avisoCap = true; fx.melo('El robot de Ética se quedó sin energía. Se recarga más rápido si la ciudad está bien cuidada.'); } return; }
    progreso(null); var b = L[Math.floor(Math.random() * L.length)];
    andar(b.x + 16, b.y + 8, function () {
      if (b.est !== 'activa') { R.est = 'elige'; return; }
      trabajar(3.2, b.x, b.y, function () { if (b.est === 'activa') { var p = (window.__eticaProb === undefined ? prob() + (Math.random() - 0.5) * 0.2 : window.__eticaProb); if (Math.random() < p) { cap -= COSTO; M.lograda(b); } else { cap = 0; M.fallida(b); } } if (R) R.est = 'elige'; });
    });
  }
  function apagarPlanta(x, y, extra, f) { if (!R) { f(false); return; } andar(x, y, function () { trabajar(window.__obraSeg ? 1 : 7, x - 14, y - 26, function () { f(Math.random() < (window.__eticaProb === undefined ? prob() + extra : window.__eticaProb)); }); }); }

  function paso(dt) {
    // con 5★ en Ética los tres robots del taller lo construyen (y lo rehacen si una bomba lo destruyó)
    if (!R && H().etica === 'listo') { var s1 = casa(); aparecer(s1.x, s1.y); R.est = 'base'; }
    else if (!R && window.Salud && Salud.desactivadorListo() && !(H().apoc && H().apoc.fase) && H().combos && H().combos.desact) { tRehacer += dt; if (tRehacer > 12) { tRehacer = 0; construir(function () { fx.melo('¡El robot de Ética está listo! Desarma bombas y ayuda a reparar la ciudad.'); volver(); }); } }
    if (R) { if (obra) pasoObra(dt); else if (R.est === 'base') pasoBase(dt); else if (R.est === 'anda') pasoAnda(dt); else if (R.est === 'trabaja') pasoTrabaja(dt); else if (R.est === 'elige') pasoElige(dt); else if (R.est === 'remolca') { var p = Carros.frenteCar(); if (p) { frame(p.x - R.x, p.y - R.y); R.x += (p.x - R.x) * Math.min(1, dt * 7); R.y += (p.y - R.y) * Math.min(1, dt * 7); poner(); } } }
  }
  window.Etica = {
    iniciar: function () { capa = document.querySelector('#carrosCapa'); fx = Retos.fx; window.__etica = { R: function () { return R; }, cap: function (v) { if (v !== undefined) cap = v; return cap; }, obra: function () { return obra; } }; },
    paso: paso, enObra: function () { return !!obra; }, activo: ocupado, recarga: recarga, llamar: llamar, construir: construir, patrullar: patrullar, apagarPlanta: apagarPlanta, volver: volver, destruir: destruir, quitar: quitar
  };
})();
