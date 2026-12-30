/* Panel de escenarios (modo de pruebas / evaluador).
   Se abre con el botón 🎬 y queda en un costado, con el mapa a la vista, para ver los cambios en tiempo real. */
(function () {
  'use strict';
  var panel = null;
  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  function refrescar() { if (window.Refrescar) Refrescar(); }
  var GRUPOS = [
    ['Progreso', [
      ['Sin progreso (partida nueva)', 'siempre', function () { Coherencia.nueva(); }],
      ['3 obligatorias', 'ciudad', function () { Almacen.demo('obligatorias'); }],
      ['4 actividades', 'ciudad', function () { Almacen.demo('azul'); }],
      ['6 con 5 estrellas', 'ciudad', function () { Almacen.demo('oro'); }]]],
    ['Retos del paisaje', [
      ['Cielo hecho', 'tranquila', function () { Almacen.estado.hallazgos.cielo = ['estrella', 'ovni', 'globo']; Almacen.marcarReto('cielo'); }],
      ['Siembra hecha', 'tranquila', function () { Almacen.marcarReto('siembra'); }],
      ['Los 3 retos (amanecer)', 'tranquila', function () { Almacen.demo('retos'); }],
      ['Quitar los retos', 'tranquila', function () { Object.keys(Almacen.estado.retos).forEach(function (k) { Almacen.estado.retos[k] = false; }); Almacen.estado.hallazgos.cielo = []; Almacen.guardar(); }]]],
    ['Carros y torre', [
      ['Carros al inicio', 'ciudad', function () { Carros.preparar('inicio'); }],
      ['Los 6 edificios con cristal propio', 'ciudad', function () { Almacen.demo('seis'); }],
      ['La torre pierde su cristal', 'caer', function () { H().mina.torre = 1; Almacen.guardar(); Torre.demo('caer'); }],
      ['Traer el cristal transparente a la torre', 'sinBlanco', function () { Cristal.romper(); H().blanco = 'carro'; Cristal.poner(); }]]],
    ['Desafíos y secretos', [
      ['Tener las 5 hojas (rompecabezas)', 'hojas', function () { Hojas.datos().t = [0, 1, 2, 3, 4]; Almacen.guardar(); Hojas.dibujar(); Hojas.abrir(); }],
      ['Juego de la semilla ancestral', 'tranquila', function () { Ancestral.canales(1, function () { H().ancestral.semillas++; Almacen.guardar(); Ancestral.pintar(true); }); }],
      ['La constelación', 'tranquila', function () { Retos2.constelacion(); }],
      ['El carro de los fundadores', 'engranajes', function () { Retos2.engranajes(); }],
      ['La noche sin cristal', 'sinCristal', function () { Retos2.noche(); }],
      ['Explorar el fondo de la mina', 'explorar', function () { Retos2.excavar(); }],
      ['Cargar el cristal (lista para tocar)', 'conCristal', function () { Cristal.espera(0); }],
      ['Transparente: último arcoíris (se desestabiliza)', 'ciudad', function () { if (Cristal.tipo() !== 'blanco') { H().blanco = 'carro'; Cristal.poner(); } H().grietas = 3; Cristal.espera(0); setTimeout(function () { Cristal.clic(); Cristal.iris(16); }, 300); }],
      ['Dejar el cristal entero en el prado', 'sinBlanco', function () { H().blanco = 'carro'; Retos2.museo(); }],
      ['Zanahoria gigante', 'tranquila', function () { Retos2.zanahoria(); }],
      ['Ovni amigo', 'tranquila', function () { Retos2.ovni(); }]]],
    ['Ciudad viva (robots y frutas)', [
      ['Carros averiados al inicio', 'ciudad', function () { Carros.preparar('inicio'); }],
      ['Reparar todos los carros', 'tranquila', function () { __carros.repararTodo(); }],
      ['Llamar al carro de frutas', 'tranquila', function () { Carros.llamarReparto(); }]]],
    ['Eventos aleatorios', [
      ['Que caiga una estrella fugaz', 'tranquila', function () { Eventos.lanzar(); }]]],
    ['Bomba y apocalipsis', [
      ['Bomba lista: 9 pruebas', 'elegir', function () { Almacen.demo('seis'); var h = H(); h.bomba = 'cargada'; h.pruebas = { rojo: 0, azul: 0, amarillo: 0 }; h.errores = 0; Almacen.guardar(); Carros.actualizar(); Bomba.panel(); }],
      ['Elegir: 🌱 o 💀', 'elegir', function () { __bomba.eleccion(); }],
      ['Final bueno épico', 'elegir', function () { __bomba.finalEpico(); }],
      ['Bomba descontrolada', 'elegir', function () { Almacen.demo('seis'); var h = H(); h.bomba = 'cargada'; Almacen.guardar(); Carros.actualizar(); Bomba.calavera(); }],
      ['Robots reparadores (salen a arreglar)', 'tranquila', function () { H().bomba = 'explotada'; H().apoc = null; if (!H().destruidos.length) H().destruidos = ['libro']; Ciudad.actualizar(); Apoc.iniciar(); }],
      ['Llamar al robot de Ética por la bomba', 'etica', function () { Almacen.demo('oro'); H().bomba = 'cargada'; H().mina.tipo = 'atomica'; H().mina.agotada = true; Almacen.guardar(); Carros.actualizar(); Etica.llamar(); }],
      ['Destruir el mundo (7 paisajes, 45 s)', 'destruir', function () { Apoc.forzar('fin'); }],
      ['Robots que fallan todos', 'tranquila', function () { H().bomba = 'explotada'; H().apoc = null; window.__riesgoFalla = 1; Apoc.iniciar(); }],
      ['Apocalipsis: construyen la planta', 'planta', function () { H().bomba = 'explotada'; H().apoc = { fase: 'construye', p: 0.2, craters: [] }; Apoc.forzar('construye'); }],
      ['Apocalipsis: salen las bombas', 'planta', function () { H().bomba = 'explotada'; H().apoc = { fase: 'construye', p: 0.99, craters: [] }; Apoc.forzar('construye'); setTimeout(function () { Apoc.forzar('bombas'); }, 300); }],
      ['Saltar al desierto y reconstruir', 'destruir', function () { window.__mundoSeg = 0.5; Apoc.forzar('fin'); setTimeout(function () { delete window.__mundoSeg; }, 500); }],
      ['Reiniciar todo (sobreviviente)', 'siempre', function () { Almacen.reiniciarSobreviviente(); location.reload(); }]]],
    ['Corrupción y finales', [
      ['Empezar corrupción', 'conAzul', function () { Torre.demo('corrupcion'); }],
      ['Corrupción crítica', 'caer', function () { Torre.demo('critica'); }],
      ['Lanzar un meteoro', 'tranquila', function () { Meteoros.lanzar(); }],
      ['Detener corrupción', 'corrupcion', function () { Torre.demo('detener'); }],
      ['Caer el cristal (final malo)', 'caer', function () { Torre.demo('caer'); }]]],
    ['Equilibrio (medidores y observatorio)', [
      ['6 edificios a 5★ + Tierra y Cielo altos', 'ciudad', function () { Almacen.demo('oro'); H().cieloVal = 90; Almacen.guardar(); if (window.Salud) { Salud.tierra = function () { return 80; }; Salud.actualizar(); } }],
      ['Observatorio: siguiente etapa', 'observatorio', function () { Observatorio.demo('siguiente'); }],
      ['Observatorio terminado (final 5)', 'observatorio', function () { Observatorio.demo('listo'); }],
      ['Quitar el observatorio', 'quitarObs', function () { Observatorio.demo('quitar'); }],
      ['Subir la Fe ciega (fallos)', 'ciudad', function () { Salud.masFallos(5); }],
      ['Bomba descontrolada + robot desactivador', 'elegir', function () { Almacen.demo('oro'); var h = H(); h.energizados = Object.keys(Carros.EDIF()).slice(0, 6); h.bomba = 'cargada'; Almacen.guardar(); Carros.actualizar(); Bomba.calavera(); }]]],
    ['Mina', [
      ['Empezar en la mina (partida nueva)', 'siempre', function () { Coherencia.nueva(); }],
      ['Primer cristal en la torre (aparece la ciudad)', 'plazas', function () { H().mina.torre = 1; H().torreRota = false; Almacen.guardar(); Torre.actualizar(); Ciudad.crear(); Mina.pintar(); }],
      ['Sale la bomba atómica', 'ciudad', function () { Mina.despertar('atomica'); }], ['Sale la de antimateria', 'ciudad', function () { Mina.despertar('antimateria'); }],
      ['Sale el colapso gravitatorio', 'ciudad', function () { Mina.despertar('gravitatoria'); }], ['Sale la biomutágena', 'ciudad', function () { Mina.despertar('mutagena'); }],
      ['¡Que explote la bomba!', 'elegir', function () { if (H().bomba !== 'cargada') Mina.despertar(); __bomba.explotar(); }]]],
    ['Editor', [
      ['✏️ Editor de zonas (plantas, calles, robots…)', 'vivo', function () { if (panel) panel.hidden = true; Editor.abrir(); }]]],
    ['Efectos', [
      ['Hongo de la explosión', 'tranquila', function () { var p = Carros.pad(); Explosion.hongo(p.x, p.y); }],
      ['Vidrio roto en la pantalla', 'tranquila', function () { Explosion.vidrio(); }],
      ['Bandada de aves', 'tranquila', function () { Aves.bandada(); }]]]
  ];
  function crear() {
    panel = document.createElement('aside'); panel.id = 'panelEsc'; panel.hidden = true; panel.setAttribute('aria-label', 'Escenarios de prueba');
    var html = '<div class="pe-cab"><b>🎬 Escenarios</b><button type="button" class="pe-x" aria-label="Cerrar">✕</button></div><button type="button" class="pe-flujo">🗺️ Ver la historia como diagrama</button><div class="pe-estado" role="status"></div><button type="button" class="pe-calma">↩️ Volver a una ciudad tranquila</button>';
    GRUPOS.forEach(function (g, gi) {
      html += '<div class="pe-grupo"><span class="pe-tit">' + g[0] + '</span>';
      g[1].forEach(function (b, bi) { html += '<button type="button" data-g="' + gi + '" data-b="' + bi + '">' + b[0] + '</button>'; });
      html += '</div>';
    });
    html += '<div class="pe-grupo"><span class="pe-tit">Campo seco: <output id="peAr">0</output>%</span><input type="range" id="peArido" min="0" max="100" value="0"></div>';
    panel.innerHTML = html; document.body.appendChild(panel);
    panel.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-g]');
      if (b) { var g = GRUPOS[b.dataset.g][1][b.dataset.b]; if (!Coherencia.puede(g[1])) return; g[2](); refrescar(); alDia(); return; }
      if (e.target.closest('.pe-calma')) { Coherencia.calma(); return; }
      if (e.target.closest('.pe-flujo')) { alternar(false); Flujo.abrir(); return; }
      if (e.target.closest('.pe-x')) alternar(false);
    });
    setInterval(alDia, 400);
    $('#peArido').addEventListener('input', function (e) { var v = +e.target.value; $('#peAr').textContent = v; if (window.Meteoros) Meteoros.arido(v / 100); });
  }
  // cada botón se apaga si no tiene sentido en este momento de la historia, y dice por qué
  var visto = '';
  function alDia() {
    if (!panel || panel.hidden) return; var n = Coherencia.nombre(), k = [];
    panel.querySelectorAll('button[data-g]').forEach(function (b) { var m = Coherencia.motivo(GRUPOS[b.dataset.g][1][b.dataset.b][1]); k.push(m ? 0 : 1); if (b.disabled !== !!m) b.disabled = !!m; if (b.title !== m) b.title = m; });
    k = n[0] + k.join(''); if (k === visto) return; visto = k; var e = panel.querySelector('.pe-estado'); e.innerHTML = '<b>' + n[0] + '</b>' + (n[1] ? '<span>' + n[1] + '</span>' : ''); panel.querySelector('.pe-calma').hidden = Coherencia.estado() === 'ciudad';
  }
  function alternar(v) {
    if (!panel) crear();
    panel.hidden = v === undefined ? !panel.hidden : !v;
    document.body.classList.toggle('con-panel-esc', !panel.hidden); visto = ''; alDia();
  }
  window.Escenarios = {
    iniciar: function () {
      var cont = $('.algo-botones'); if (!cont) return;
      var b = document.createElement('button'); b.type = 'button'; b.id = 'algoEsc'; b.className = 'redondo-esc'; b.title = 'Escenarios de prueba'; b.setAttribute('aria-label', 'Abrir el panel de escenarios'); b.textContent = '🎬';
      b.addEventListener('click', function () { alternar(); }); cont.appendChild(b);
      // es para revisar escenas: aparece al descubrir el primer final, o con ?pruebas en la dirección
      var ver = function () { var f = Almacen.estado.finalesVistos || {}; b.classList.toggle('oculto', !(/[?&](pruebas|escena)/.test(location.search) || Object.keys(f).some(function (k) { return f[k]; }))); }; ver(); setInterval(ver, 3000);
    },
    cerrar: function () { if (panel) { panel.hidden = true; document.body.classList.remove('con-panel-esc'); } }
  };
})();
