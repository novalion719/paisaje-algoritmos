/* Pedirle al cristal: el camino rápido de la torre.
   Un clic en el cristal da una estrella PRESTADA a los 2 edificios que menos tienen. Cada petición le abre una grieta y sube el Éter.
   Tres peticiones se aguantan; la cuarta lo corrompe. Una grieta sana al jugar una actividad o tras 4 minutos de mapa.
   Las prestadas se ven moradas con borde punteado. Solo dan brillo y frenan el gasto de energía: no cuentan para robots ni finales.
   Si el cristal se rompe desaparecen; las ganadas se quedan. Ganar una estrella de verdad en ese edificio reemplaza a la prestada.
   h.prestadas = { id: true } · h.grietas = 0-3 */
(function () {
  'use strict';
  var IDS = ['piano', 'receta', 'robot', 'arbol', 'robots', 'libro'], MAX = 3, ESPERA = 45, SANA = 240;
  var btn = null, svg = null, espera = 0, cura = 0, fx = null, ult = '';
  function H() { return Almacen.estado.historia; }
  function P() { var h = H(); return (h.prestadas = h.prestadas || {}); }
  function est(id) { return Almacen.estado.actividades[id].estrellas; }
  function hay() { var h = H(); return Ciudad.creada() && Torre.hayCristal() && !Torre.esperanzada() && !h.corrupcion && !h.torreRota && !(h.apoc && h.apoc.fase) && ((h.grietas || 0) > 0 || Object.keys(P()).length > 0 || IDS.some(function (id) { return est(id) > 0; })); }   // aparece después de ganar la primera estrella
  function candidatos() { return IDS.filter(function (id) { return !P()[id] && est(id) < 5 && (H().destruidos || []).indexOf(id) < 0; }).sort(function (a, b) { return est(a) - est(b); }); }
  function pedir() {
    var h = H(); if (!hay()) return; h.grietas = h.grietas || 0;
    if (!h.pidio) { fx.confirmar({ icono: '🔷', titulo: '¿Pedirle estrellas al cristal?', texto: 'Te presta 2 estrellas ahora mismo, sin jugar. Pero cada vez que le pides, se agrieta.', si: 'Pedir', no: 'Mejor las gano' }, function () { h.pidio = true; dar(); }); return; }
    dar();
  }
  function dar() {
    var h = H(), c = candidatos().slice(0, 2);
    if (h.grietas >= MAX) { fx.temblor(700); fx.melo('¡Le pediste demasiado al cristal!'); espera = ESPERA; Torre.corromper(true); pintar(); return; }
    if (espera > 0) { fx.melo('El cristal está cansado. Espera un momento… o gana estrellas jugando.'); return; }
    if (!c.length) { fx.melo('El cristal ya no tiene más estrellas para prestar.'); return; }
    h.grietas++; cura = 0; espera = ESPERA; var p = Torre.puntos();
    c.forEach(function (id, k) { P()[id] = true; if (window.Energia && Energia.valor(id) !== undefined && Energia.valor(id) < 60) Energia.recargar(id, 60 - Energia.valor(id)); setTimeout(function () { var t = p.top[id]; fx.rayo(p.cx, p.cy + 20, t[0], t[1] + 40, '#c79bff'); fx.estallido(t[0], t[1] + 30, '#c79bff', 26); if (window.Ciudad) Ciudad.actualizar(); if (window.Energia) Energia.pintar(); }, 200 + k * 300); });
    Almacen.guardar(); Sonidos.efecto('carga', Almacen.estado.config); setTimeout(function () { Sonidos.efecto('barrera', Almacen.estado.config); fx.temblor(200 + h.grietas * 150); fx.estallido(p.cx, p.cy + 20, '#ff6a6a', 16); }, 900);
    fx.melo(h.grietas === 1 ? 'El cristal te prestó 2 estrellas moradas. ¡Crac! Le salió una grieta.' : (h.grietas === 2 ? 'Otra grieta. Las estrellas moradas son prestadas: las que ganas jugando son tuyas.' : 'Tres grietas. Si le pides otra vez, el cristal no aguanta.')); if (window.Salud) Salud.actualizar(); pintar();
  }
  function sanar() { var h = H(); if (!h.grietas || h.corrupcion) return; h.grietas--; cura = 0; Almacen.guardar(); var p = Torre.puntos(); fx.estallido(p.cx, p.cy + 20, '#7ff5ff', 20); pintar(); }
  function pintar() {
    if (!btn) return; var h = H(), g = Math.min(MAX, h.grietas || 0), v = hay(); btn.hidden = !v; svg.dataset.g = v || h.corrupcion ? (h.corrupcion ? 3 : g) : 0;
    var k = v + '/' + g + '/' + (espera > 0); if (k === ult) return; ult = k; btn.classList.toggle('cansado', espera > 0); btn.classList.toggle('limite', g >= MAX);
    btn.innerHTML = '<b>' + (g >= MAX ? '⚠️ No aguanta más' : (espera > 0 ? 'Descansando…' : 'Pedir ☆☆')) + '</b><span>' + [0, 1, 2].map(function (i) { return '<i' + (i < g ? ' class="r"' : '') + '></i>'; }).join('') + '</span>';
    btn.setAttribute('aria-label', 'Pedirle 2 estrellas prestadas al cristal. Grietas: ' + g + ' de 3');
  }
  window.Cristal = {
    prestada: function (id) { return !!P()[id]; }, cuantas: function () { return Object.keys(P()).length; }, grietas: function () { return Math.min(MAX, H().grietas || 0); },
    pedir: pedir, pintar: pintar,
    quitar: function (id) { if (!P()[id]) return false; delete P()[id]; Almacen.guardar(); return true; },
    // el cristal se rompió: lo prestado se va
    romper: function () { var h = H(), n = Object.keys(P()).length; h.prestadas = {}; h.grietas = 0; Almacen.guardar(); pintar(); return n; },
    calmar: function () { H().grietas = 0; Almacen.guardar(); pintar(); },
    paso: function (dt) { if (espera > 0) espera -= dt; var h = H(); if (h.grietas > 0 && hay()) { cura += dt; if (cura >= SANA) sanar(); } pintar(); },
    iniciar: function () {
      fx = Retos.fx; var c = document.querySelector('#torreCapa'), p = Torre.puntos();
      svg = document.createElement('div'); svg.id = 'grietas'; svg.setAttribute('aria-hidden', 'true'); svg.style.left = (p.cx / 1344 * 100) + '%'; svg.style.top = ((p.cy + 24) / 756 * 100) + '%';
      svg.innerHTML = '<svg viewBox="0 0 60 100"><path class="g1" d="M30 8 L24 26 L35 38 L22 54"/><path class="g2" d="M44 34 L33 46 L42 60 L30 78"/><path class="g3" d="M14 40 L26 50 L16 64 L28 72 L22 92"/></svg>'; c.appendChild(svg);
      btn = document.createElement('button'); btn.type = 'button'; btn.id = 'pedirCristal'; btn.style.left = (p.cx / 1344 * 100) + '%'; btn.style.top = ((p.cy - 62) / 756 * 100) + '%'; btn.addEventListener('click', function (e) { e.stopPropagation(); pedir(); }); c.appendChild(btn);
      // el propio cristal también se puede tocar
      var z = document.createElement('button'); z.type = 'button'; z.id = 'toqueCristal'; z.tabIndex = -1; z.setAttribute('aria-hidden', 'true'); z.style.left = svg.style.left; z.style.top = svg.style.top; z.addEventListener('click', function (e) { e.stopPropagation(); if (hay()) pedir(); }); c.appendChild(z);
      var o = Almacen.registrar; Almacen.registrar = function (id, r) { var a = Almacen.estado.actividades[id], antes = a ? a.estrellas : 0, res = o.apply(this, arguments); if (a && a.estrellas > antes) window.Cristal.quitar(id); if (a && r && r.aprobado) sanar(); return res; };
      setInterval(function () { var pa = document.querySelector('#pantalla-algoritmos'); if (pa && !pa.hidden) window.Cristal.paso(0.5); }, 500); pintar();
    }
  };
})();
