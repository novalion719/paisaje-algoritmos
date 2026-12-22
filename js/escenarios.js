/* Panel de escenarios (modo de pruebas / evaluador).
   Se abre con el botón 🎬 y queda en un costado, con el mapa a la vista, para ver los cambios en tiempo real. */
(function () {
  'use strict';
  var panel = null;
  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  function refrescar() { if (window.Refrescar) Refrescar(); }
  function limpiarHistoria() { Almacen.demo('ninguno'); Almacen.estado.vistas = {}; Almacen.guardar(); if (window.Meteoros) Meteoros.vaciar(); }
  var GRUPOS = [
    ['Progreso', [
      ['Sin progreso', function () { limpiarHistoria(); }],
      ['3 obligatorias', function () { Almacen.demo('obligatorias'); }],
      ['4 actividades', function () { Almacen.demo('azul'); }],
      ['6 con 5 estrellas', function () { Almacen.demo('oro'); }]]],
    ['Retos del paisaje', [
      ['Cielo hecho', function () { Almacen.estado.hallazgos.cielo = ['estrella', 'ovni', 'globo']; Almacen.marcarReto('cielo'); }],
      ['Siembra hecha', function () { Almacen.marcarReto('siembra'); }],
      ['Los 3 retos (amanecer)', function () { Almacen.demo('retos'); }],
      ['Quitar los retos', function () { Object.keys(Almacen.estado.retos).forEach(function (k) { Almacen.estado.retos[k] = false; }); Almacen.estado.hallazgos.cielo = []; Almacen.guardar(); }]]],
    ['Carros y torre', [
      ['Carros al inicio', function () { Carros.preparar('inicio'); }],
      ['6 energizados (torre lista)', function () { Almacen.demo('seis'); }],
      ['Bomba armada + cadena', function () { Carros.preparar('cadena'); }]]],
    ['Corrupción y finales', [
      ['Empezar corrupción', function () { Torre.demo('corrupcion'); }],
      ['Corrupción crítica', function () { Torre.demo('critica'); }],
      ['Lanzar un meteoro', function () { Meteoros.lanzar(); }],
      ['Detener corrupción', function () { Torre.demo('detener'); }],
      ['Caer el cristal (final malo)', function () { Torre.demo('caer'); }],
      ['Final bueno', function () { Torre.demo('bueno'); }]]],
    ['Efectos', [
      ['Hongo de la explosión', function () { var p = Carros.pad(); Explosion.hongo(p.x, p.y); }],
      ['Vidrio roto en la pantalla', function () { Explosion.vidrio(); }],
      ['Bandada de aves', function () { Aves.bandada(); }]]]
  ];
  function crear() {
    panel = document.createElement('aside'); panel.id = 'panelEsc'; panel.hidden = true; panel.setAttribute('aria-label', 'Escenarios de prueba');
    var html = '<div class="pe-cab"><b>🎬 Escenarios</b><button type="button" class="pe-x" aria-label="Cerrar">✕</button></div>';
    GRUPOS.forEach(function (g, gi) {
      html += '<div class="pe-grupo"><span class="pe-tit">' + g[0] + '</span>';
      g[1].forEach(function (b, bi) { html += '<button type="button" data-g="' + gi + '" data-b="' + bi + '">' + b[0] + '</button>'; });
      html += '</div>';
    });
    html += '<div class="pe-grupo"><span class="pe-tit">Cráter que sana: <output id="peCur">0</output>%</span><input type="range" id="peCurac" min="0" max="100" value="0"></div>';
    html += '<div class="pe-grupo"><span class="pe-tit">Campo seco: <output id="peAr">0</output>%</span><input type="range" id="peArido" min="0" max="100" value="0"></div>';
    panel.innerHTML = html; document.body.appendChild(panel);
    panel.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-g]');
      if (b) { GRUPOS[b.dataset.g][1][b.dataset.b][1](); refrescar(); return; }
      if (e.target.closest('.pe-x')) alternar(false);
    });
    $('#peCurac').addEventListener('input', function (e) {
      var v = +e.target.value; $('#peCur').textContent = v; var h = H();
      if (!h.finales.malo) { h.finales.malo = true; h.torreRota = true; refrescar(); }
      h.curacion = v / 100; Almacen.guardar();
    });
    $('#peArido').addEventListener('input', function (e) { var v = +e.target.value; $('#peAr').textContent = v; if (window.Meteoros) Meteoros.arido(v / 100); });
  }
  function alternar(v) {
    if (!panel) crear();
    panel.hidden = v === undefined ? !panel.hidden : !v;
    document.body.classList.toggle('con-panel-esc', !panel.hidden);
  }
  window.Escenarios = {
    iniciar: function () {
      var cont = $('.algo-botones'); if (!cont) return;
      var b = document.createElement('button'); b.type = 'button'; b.id = 'algoEsc'; b.className = 'redondo-esc'; b.title = 'Escenarios de prueba'; b.setAttribute('aria-label', 'Abrir el panel de escenarios'); b.textContent = '🎬';
      b.addEventListener('click', function () { alternar(); }); cont.appendChild(b);
    },
    cerrar: function () { if (panel) { panel.hidden = true; document.body.classList.remove('con-panel-esc'); } }
  };
})();
