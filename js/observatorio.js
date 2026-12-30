/* Observatorio: el edificio final ("El equilibrio").
   Se construye en 4 etapas (el edificio va apareciendo desde los cimientos) cuando hay equilibrio:
   los 6 edificios con 5 estrellas, Tierra ≥ 70, Cielo ≥ 80 y el rompecabezas de las hojas perdidas (ver Salud.equilibrio).
   Al terminar: la torre queda en "luz viva", el observatorio desvía los meteoros solo y se desbloquea el final 5. */
(function () {
  'use strict';
  var AN = 1344, AL = 756, SITIO = { x: 672, y: 232 }, ANCHO = 210, SEG_ETAPA = 9;
  var el = null, ciudad = null, prog = 0, pintada = -1;
  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  function cfg() { return Almacen.estado.config; }
  function pct(v, t) { return (v / t * 100) + '%'; }
  function etapa() { return H().observatorio || 0; }

  function crear() {
    if (el) return;
    ciudad = $('#ciudad'); if (!ciudad) return;
    var zo = Zonas.get('observatorio'); SITIO = { x: zo.x, y: zo.y }; ANCHO = zo.w || 210;   // editable con el editor de zonas ✏️
    el = document.createElement('div'); el.id = 'observatorio'; el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Observatorio de la ciudad');
    el.innerHTML = '<img src="assets/ciudad/observatorio.webp" alt="" draggable="false"><span class="obs-polvo"></span>';
    el.style.left = pct(SITIO.x, AN); el.style.top = pct(SITIO.y, AL); el.style.width = pct(ANCHO, AN);
    ciudad.insertBefore(el, $('#escena'));
  }
  function pintar(animado) {
    crear(); if (!el) return;
    var e = etapa(); if (e === pintada) return;
    var avanza = pintada >= 0 && e > pintada; pintada = e;
    el.classList.toggle('sin-anim', !animado);
    el.hidden = e <= 0;
    el.style.setProperty('--obs', e); el.dataset.etapa = e;
    el.classList.toggle('listo', e >= 4);
    if (avanza && window.Retos && cfg().animaciones !== false) {
      var fx = Retos.fx, k = Math.max(1, Math.round((window.Rend ? Rend.n(26) : 26)));
      for (var i = 0; i < 3; i++) setTimeout(function () { fx.estallido(SITIO.x + (Math.random() - 0.5) * ANCHO * 0.6, SITIO.y - 20 - Math.random() * 30, '#d8c9a8', k); }, i * 300);
      Sonidos.efecto('carga', cfg());
    }
  }
  function avanzar() {
    var h = H(); if (h.observatorio >= 4) return;
    h.observatorio = (h.observatorio || 0) + 1; Almacen.guardar(); pintar(true);
    if (window.Salud) Salud.actualizar();
    if (h.observatorio >= 4) { if (window.Luces) Luces.preparar(); Almacen.finalVisto('equilibrio'); setTimeout(terminar, 2800); }
    else if (window.Retos) Retos.fx.melo(h.observatorio === 1 ? 'Empezó a levantarse algo en el prado de arriba…' : (h.observatorio === 2 ? 'Ya se ven los muros del Observatorio.' : 'Falta poco: están poniendo la cúpula.'));
  }
  function terminar() {
    var h = H(), fx = Retos.fx;
    if (h.corrupcion) { h.corrupcion = null; }
    if (window.Bomba) Bomba.apagar();
    Almacen.guardar();
    Almacen.finalVisto('equilibrio'); if (window.Apoc) Apoc.finales();
    if (window.Meteoros) Meteoros.sanar(15000);
    fx.onda(SITIO.x, SITIO.y, 900, 2, '#fff6c0', 6); fx.estallido(SITIO.x, SITIO.y - 80, '#ffe680', Rend.n(90));
    if (window.Torre) { Torre.esperanza(); Torre.actualizar(); }   // el cristal azul se rompe y llueve plata sobre el cielo
    function cierre() {
      if (window.Ciudad) Ciudad.actualizar();
      fx.aviso({ icono: '🔭', titulo: 'El equilibrio', texto: 'El gran cristal se rompió y no se apagó ni una luz. Nunca fueron suyas: las encendiste tú, al aprender y al cuidar. A los fundadores les costó una ciudad entenderlo. ' + (window.Luces ? 'Encendiste ' + Luces.total() + ' de ' + Luces.TOTAL + ' luces. ' : '') + (window.Hojas ? Hojas.cierre() : '') });
    }
    // cuando el cristal se rompe, la ciudad muestra una por una las luces que encendió quien juega; después amanece
    if (window.Luces && Luces.desfilando()) setTimeout(function () { Luces.desfile(cierre); }, 6800); else setTimeout(cierre, 13500);
  }
  window.Observatorio = {
    iniciar: function () { var zo = Zonas.get('observatorio'); SITIO = { x: zo.x, y: zo.y }; ANCHO = zo.w || 210; pintar(false); window.__obs = { etapa: etapa, avanzar: avanzar, terminar: terminar, prog: function () { return prog; } }; },
    // se llama cada segundo desde Salud mientras se ve la ciudad
    actualizar: function () {
      var h = H(); pintar(true);
      if (h.observatorio >= 4 || !window.Salud) { prog = 0; return; }
      if (Salud.equilibrio()) { prog += window.Cristal ? Cristal.impulso() : 1; if (prog >= SEG_ETAPA) { prog = 0; avanzar(); } } else prog = Math.max(0, prog - 1);
    },
    demo: function (n) { var h = H(); if (n === 'siguiente') avanzar(); else if (n === 'listo') { h.observatorio = 3; pintar(false); avanzar(); } else if (n === 'quitar') { h.observatorio = 0; Almacen.guardar(); pintar(false); if (window.Torre) Torre.actualizar(); } },
    etapa: etapa, sitio: function () { return { x: SITIO.x, y: SITIO.y, w: ANCHO }; }
  };
})();
