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
      ['Los 6 edificios con cristal propio', function () { Almacen.demo('seis'); }],
      ['La torre pierde su cristal', function () { H().mina.torre = 1; Almacen.guardar(); Torre.demo('caer'); }],
      ['Traer el cristal transparente a la torre', function () { Cristal.romper(); H().blanco = 'carro'; Cristal.poner(); }]]],
    ['Desafíos y secretos', [
      ['Tener las 5 hojas (rompecabezas)', function () { Hojas.datos().t = [0, 1, 2, 3, 4]; Almacen.guardar(); Hojas.dibujar(); Hojas.abrir(); }],
      ['Juego de la semilla ancestral', function () { Ancestral.canales(1, function () { H().ancestral.semillas++; Almacen.guardar(); Ancestral.pintar(true); }); }],
      ['La constelación', function () { Retos2.constelacion(); }],
      ['El carro de los fundadores', function () { Retos2.engranajes(); }],
      ['La noche sin cristal', function () { Retos2.noche(); }],
      ['Explorar el fondo de la mina', function () { Retos2.excavar(); }],
      ['Cargar el cristal (lista para tocar)', function () { Cristal.espera(0); }],
      ['Transparente: último arcoíris (se desestabiliza)', function () { if (Cristal.tipo() !== 'blanco') { H().blanco = 'carro'; Cristal.poner(); } H().grietas = 3; Cristal.espera(0); setTimeout(function () { Cristal.clic(); Cristal.iris(16); }, 300); }],
      ['Dejar el cristal entero en el prado', function () { H().blanco = 'carro'; Retos2.museo(); }],
      ['Zanahoria gigante', function () { Retos2.zanahoria(); }],
      ['Ovni amigo', function () { Retos2.ovni(); }]]],
    ['Ciudad viva (robots y frutas)', [
      ['Carros averiados al inicio', function () { Carros.preparar('inicio'); }],
      ['Reparar todos los carros', function () { __carros.repararTodo(); }],
      ['Llamar al carro de frutas', function () { Carros.llamarReparto(); }]]],
    ['Eventos aleatorios', [
      ['Que caiga una estrella fugaz', function () { Eventos.lanzar(); }]]],
    ['Bomba y apocalipsis', [
      ['Bomba lista: 3 pruebas', function () { Almacen.demo('seis'); var h = H(); h.bomba = 'cargada'; h.pruebas = { rojo: 0, azul: 0, amarillo: 0 }; h.errores = 0; Almacen.guardar(); Carros.actualizar(); Bomba.panel(); }],
      ['Elegir: 🌱 o 💀', function () { __bomba.eleccion(); }],
      ['Final bueno épico', function () { __bomba.finalEpico(); }],
      ['Bomba descontrolada', function () { Almacen.demo('seis'); var h = H(); h.bomba = 'cargada'; Almacen.guardar(); Carros.actualizar(); Bomba.calavera(); }],
      ['Robots reparadores (salen a arreglar)', function () { H().bomba = 'explotada'; H().apoc = null; if (!H().destruidos.length) H().destruidos = ['libro']; Ciudad.actualizar(); Apoc.iniciar(); }],
      ['Llamar al robot de Ética por la bomba', function () { Almacen.demo('oro'); H().bomba = 'cargada'; H().mina.tipo = 'atomica'; H().mina.agotada = true; Almacen.guardar(); Carros.actualizar(); Etica.llamar(); }],
      ['Destrucción del mundo (7 paisajes)', function () { if (Mundo.nivel() > 0) Mundo.ir(0, 1.5); else Mundo.destruir(); }],
      ['Robots que fallan todos', function () { H().bomba = 'explotada'; H().apoc = null; window.__riesgoFalla = 1; Apoc.iniciar(); }],
      ['Apocalipsis: construyen la planta', function () { H().bomba = 'explotada'; H().apoc = { fase: 'construye', p: 0.2, craters: [] }; Apoc.forzar('construye'); }],
      ['Apocalipsis: salen las bombas', function () { H().bomba = 'explotada'; H().apoc = { fase: 'construye', p: 0.99, craters: [] }; Apoc.forzar('construye'); setTimeout(function () { Apoc.forzar('bombas'); }, 300); }],
      ['Fin del juego + reconstrucción', function () { Apoc.forzar('fin'); }],
      ['Reiniciar todo (sobreviviente)', function () { Almacen.reiniciarSobreviviente(); location.reload(); }]]],
    ['Corrupción y finales', [
      ['Empezar corrupción', function () { Torre.demo('corrupcion'); }],
      ['Corrupción crítica', function () { Torre.demo('critica'); }],
      ['Lanzar un meteoro', function () { Meteoros.lanzar(); }],
      ['Detener corrupción', function () { Torre.demo('detener'); }],
      ['Caer el cristal (final malo)', function () { Torre.demo('caer'); }]]],
    ['Equilibrio (medidores y observatorio)', [
      ['6 edificios a 5★ + Tierra y Cielo altos', function () { Almacen.demo('oro'); H().cieloVal = 90; Almacen.guardar(); if (window.Salud) { Salud.tierra = function () { return 80; }; Salud.actualizar(); } }],
      ['Observatorio: siguiente etapa', function () { Observatorio.demo('siguiente'); }],
      ['Observatorio terminado (final 5)', function () { Observatorio.demo('listo'); }],
      ['Quitar el observatorio', function () { Observatorio.demo('quitar'); }],
      ['Subir la Fe ciega (fallos)', function () { Salud.masFallos(5); }],
      ['Bomba descontrolada + robot desactivador', function () { Almacen.demo('oro'); var h = H(); h.energizados = Object.keys(Carros.EDIF()).slice(0, 6); h.bomba = 'cargada'; Almacen.guardar(); Carros.actualizar(); Bomba.calavera(); }]]],
    ['Mina', [
      ['Empezar en la mina (partida nueva)', function () { limpiarHistoria(); Carros.recuperar(); Mina.pintar(); }],
      ['Primer cristal en la torre (aparece la ciudad)', function () { H().mina.torre = 1; H().torreRota = false; Almacen.guardar(); Torre.actualizar(); Ciudad.crear(); Mina.pintar(); }],
      ['Sale la bomba atómica', function () { Mina.despertar('atomica'); }], ['Sale la de antimateria', function () { Mina.despertar('antimateria'); }],
      ['Sale el colapso gravitatorio', function () { Mina.despertar('gravitatoria'); }], ['Sale la biomutágena', function () { Mina.despertar('mutagena'); }],
      ['¡Que explote la bomba!', function () { if (H().bomba !== 'cargada') Mina.despertar(); __bomba.explotar(); }]]],
    ['Editor', [
      ['✏️ Editor de zonas (plantas, calles, robots…)', function () { if (panel) panel.hidden = true; Editor.abrir(); }]]],
    ['Efectos', [
      ['Hongo de la explosión', function () { var p = Carros.pad(); Explosion.hongo(p.x, p.y); }],
      ['Vidrio roto en la pantalla', function () { Explosion.vidrio(); }],
      ['Bandada de aves', function () { Aves.bandada(); }]]]
  ];
  function crear() {
    panel = document.createElement('aside'); panel.id = 'panelEsc'; panel.hidden = true; panel.setAttribute('aria-label', 'Escenarios de prueba');
    var html = '<div class="pe-cab"><b>🎬 Escenarios</b><button type="button" class="pe-x" aria-label="Cerrar">✕</button></div><button type="button" class="pe-flujo">🗺️ Ver la historia como diagrama</button>';
    GRUPOS.forEach(function (g, gi) {
      html += '<div class="pe-grupo"><span class="pe-tit">' + g[0] + '</span>';
      g[1].forEach(function (b, bi) { html += '<button type="button" data-g="' + gi + '" data-b="' + bi + '">' + b[0] + '</button>'; });
      html += '</div>';
    });
    html += '<div class="pe-grupo"><span class="pe-tit">Campo seco: <output id="peAr">0</output>%</span><input type="range" id="peArido" min="0" max="100" value="0"></div>';
    panel.innerHTML = html; document.body.appendChild(panel);
    panel.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-g]');
      if (b) { GRUPOS[b.dataset.g][1][b.dataset.b][1](); refrescar(); return; }
      if (e.target.closest('.pe-flujo')) { alternar(false); Flujo.abrir(); return; }
      if (e.target.closest('.pe-x')) alternar(false);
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
