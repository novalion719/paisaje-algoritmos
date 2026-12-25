/* Coherencia del mundo: qué puede pasar según el momento de la historia.
   Hay un solo estado a la vez. Cuando el mundo se destruye TODO lo demás se detiene (carros, robots, meteoros, cristal, bombas, seres, sonidos
   y efectos): solo queda regar la plantita. Los botones de prueba 🎬 se apagan si no tienen sentido en ese momento, y dicen por qué. */
(function () {
  'use strict';
  function H() { return Almacen.estado.historia; }
  function fase() { return window.Apoc && Apoc.fase ? Apoc.fase() : null; }
  var NOMBRE = {
    desierto: ['🏜️ El mundo está destruido', 'Aquí no hay ciudad: solo se puede regar la plantita o volver a empezar.'],
    robots: ['🔧 Los robots reparan la ciudad', 'Espera a que terminen o haz que fallen.'], construye: ['☢️ Construyen la planta nuclear', 'Hay que frenarla antes de otra cosa.'], bombas: ['💣 Hay bombas en los edificios', 'Primero hay que resolver las bombas.'],
    estalla: ['💥 Acaba de explotar una bomba', 'Espera un momento.'], bomba: ['💣 La vagoneta lleva una bomba', 'Primero hay que resolver la bomba.'], corrupcion: ['🔮 El cristal está corrupto', 'Primero hay que calmarlo o dejar que se rompa.'], cae: ['💔 El cristal se está rompiendo', 'Espera un momento.'],
    plazas: ['⬜ Todavía no hay ciudad', 'Primero lleva 3 pedazos de cristal a la torre.'], final: ['🌅 La historia llegó a un final bueno', 'Los cristales ya se rompieron: la torre no puede volver a corromperse.'], ciudad: ['🏙️ La ciudad está tranquila', '']
  };
  function estado() {
    var h = H(), f = fase(); if (window.Mundo && Mundo.muerto()) return 'desierto'; if (f === 'construye' || f === 'bombas' || f === 'robots') return f; if (f === 'salvado') return 'robots';
    if (h.bomba === 'explotada') return 'estalla'; if (h.bomba === 'cargada' || h.bomba === 'descontrolada') return 'bomba'; if (window.Torre && Torre.cayendo && Torre.cayendo()) return 'cae'; if (h.corrupcion) return 'corrupcion'; if (!h.creados) return 'plazas'; if (window.Torre && Torre.esperanzada()) return 'final'; return 'ciudad';
  }
  /* Lo que pide cada cosa. Una lista de estados en los que se permite, o una función que devuelve el motivo por el que NO se puede ('' = sí). */
  function en() { var L = [].slice.call(arguments); return function (e) { return L.indexOf(e) >= 0 ? '' : NOMBRE[e][1] || 'Ahora no tiene sentido.'; }; }
  var TRANQUILA = en('ciudad', 'final'), PIDE = {
    siempre: function () { return ''; }, vivo: function (e) { return e === 'desierto' ? NOMBRE.desierto[1] : ''; }, tranquila: TRANQUILA, ciudad: en('ciudad'), corrupcion: en('corrupcion'), bomba: en('bomba'), plazas: en('plazas'),
    conCristal: function (e) { return e !== 'ciudad' ? en('ciudad')(e) : (Cristal.tipo() ? '' : 'La torre no tiene cristal.'); }, conAzul: function (e) { return e !== 'ciudad' ? en('ciudad')(e) : (Cristal.tipo() === 'azul' ? '' : 'Solo el cristal azul se corrompe.'); }, caer: function (e) { return e === 'corrupcion' ? '' : PIDE.conAzul(e); },
    sinBlanco: function (e) { return e !== 'ciudad' ? en('ciudad')(e) : (H().cristal === 'blanco' || H().fragmento || H().patrimonio ? 'El cristal transparente ya apareció en esta partida.' : ''); }, sinCristal: function (e) { return e !== 'ciudad' ? en('ciudad')(e) : (Cristal.tipo() ? 'La torre todavía tiene su cristal.' : ''); },
    explorar: function (e) { return e !== 'final' ? 'Solo después de un final bueno.' : (H().patrimonio || H().fragmento ? 'El cristal ya está en el prado.' : ''); }, hojas: function (e) { return TRANQUILA(e) || (H().pagina ? 'El rompecabezas ya está armado.' : ''); }, engranajes: function (e) { return TRANQUILA(e) || ((H().retos2 || {}).dorado ? 'El carro ya está en las calles.' : ''); },
    elegir: en('ciudad', 'bomba'), etica: en('ciudad', 'bomba'), sinApoc: function (e) { return ['ciudad', 'final', 'robots'].indexOf(e) >= 0 ? '' : NOMBRE[e][1]; }, planta: function (e) { return ['ciudad', 'robots', 'construye'].indexOf(e) >= 0 ? '' : NOMBRE[e][1]; }, destruir: function (e) { return ['desierto', 'plazas', 'cae'].indexOf(e) >= 0 ? NOMBRE[e][1] : ''; },
    observatorio: function (e) { return e !== 'ciudad' ? en('ciudad')(e) : ''; }, quitarObs: function (e) { return e === 'desierto' ? NOMBRE.desierto[1] : (H().observatorio > 0 ? '' : 'Todavía no hay Observatorio.'); }
  };
  function motivo(que) { var f = PIDE[que] || PIDE.tranquila; return f(estado()); }
  // el mundo se acaba: se apaga todo lo que estaba en marcha para que nada siga pasando debajo del desierto
  function alMorir() {
    var h = H(); h.corrupcion = null; h.semilla = false; if (window.Cristal) Cristal.iris(0); if (window.Bomba) Bomba.apagar(); if (window.Etica) Etica.quitar(); if (window.Torre) Torre.actualizar(); if (window.Meteoros) Meteoros.vaciar();
    document.querySelectorAll('.estrella-caida, .estrella-fugaz-ev, .zana-gigante, .ovni-amigo, .moneda, .bomba-cuenta, .bomba-ov:not(.apoc-decide)').forEach(function (e) { if (e.classList.contains('bomba-cuenta')) e.hidden = true; else e.remove(); }); Almacen.guardar();
  }
  // una partida de prueba tranquila, desde cero y sin restos de lo que estaba pasando
  function calma() { Almacen.reiniciarProgreso(); var e = Almacen.estado, h = e.historia; e.vistas.intro = true; e.avisoMostrado = true; h.creados = true; h.mina.torre = 3; Almacen.IDS_TODAS.forEach(function (id) { e.actividades[id].estrellas = 3; e.actividades[id].hecha = true; e.vistas[id] = true; }); h.combos = { desact: true, festival: true, pagina: true }; Almacen.guardar(); recargar(); }
  function nueva() { Almacen.reiniciarProgreso(); recargar(); }
  function recargar() {
    if (window.Flujo && Flujo.escena()) { location.href = location.pathname + '?escena=' + (H().creados ? 'circulan' : 'inicio'); return; }   // en una partida de muestra no se toca la real
    try { sessionStorage.setItem('reabrirCiudad', '1'); } catch (e) { /* sin guardado */ } location.reload(); }
  // con el mundo destruido ninguna acción de la ciudad responde, venga de donde venga (botón, clic, temporizador)
  function blindar() {
    var L = { Torre: ['demo', 'corromper', 'plantar', 'esperanza'], Carros: ['llamarReparto', 'energizar', 'enviar', 'descontrol', 'cosechaFiesta'], Mina: ['extraer', 'despertar'], Cristal: ['clic', 'poner', 'fragmento'], Etica: ['llamar', 'construir'], Bomba: ['explotar', 'calavera', 'panel'], __bomba: ['explotar', 'finalEpico', 'eleccion', 'panel'], Observatorio: ['demo'], Eventos: ['lanzar'], Meteoros: ['lanzar'],
      Retos2: ['ovni', 'zanahoria', 'noche', 'excavar', 'museo', 'constelacion', 'engranajes', 'golpe', 'tocarRobot', 'sinCristal', 'piedra'], Hojas: ['rompecabezas'], Ancestral: ['canales'], Ciudad: ['entrar', 'crear'] };
    Object.keys(L).forEach(function (m) { var o = window[m]; if (!o) return; L[m].forEach(function (k) { var f = o[k]; if (typeof f !== 'function') return; o[k] = function () { if (window.Mundo && Mundo.muerto()) return false; return f.apply(this, arguments); }; }); });
  }
  window.Coherencia = {
    blindar: blindar, estado: estado, nombre: function () { return NOMBRE[estado()]; }, motivo: motivo, puede: function (q) { return !motivo(q); }, alMorir: alMorir, calma: calma, nueva: nueva };
})();
