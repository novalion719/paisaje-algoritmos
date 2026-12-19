/* Actividad 3: Robot cosechador (Aplicar x Lógico-matemática, obligatoria).
   Marco de pantalla completa. El niño arma una lista de órdenes y DESPUÉS pulsa ▶:
   el robot las ejecuta todas en orden. 3 mapas con dificultad creciente
   (secuencia, repetir, hasta la roca). Niveles: tablero 5x5, 6x6 o 7x7.
   Umbral: completar los 3 mapas y acertar al menos 1 de las 2 preguntas finales.
   Estrellas según el total de ejecuciones: <= 4 tres, <= 7 dos, más una. */
(function () {
  'use strict';
  var C = window.Comun;

  var NIVELES = {
    1: { n: 5, tipos: [1, 1, 2], ms: 620 },
    2: { n: 6, tipos: [1, 2, 3], ms: 520 },
    3: { n: 7, tipos: [2, 3, 3], ms: 440 }
  };
  var AVISO_TIPO = {
    1: '🧩 Usa las flechas para llevar al robot hasta las frutas.',
    2: '🔁 ¡Nuevo! Puedes repetir una orden. Tienes pocos bloques.',
    3: '⏭ ¡Nuevo! «Hasta la roca» avanza solo hasta que algo lo detiene.'
  };
  var BANCO = [
    { q: 'El robot sigue tus órdenes en orden. ¿Qué pasa si cambias el orden?', o: ['El robot puede llegar a otro lugar o chocar', 'Siempre llega al mismo lugar', 'El robot se apaga'], e: 'En un algoritmo el orden cambia el resultado.' },
    { q: '¿Para qué sirve el bloque «Repetir»?', o: ['Para hacer lo mismo varias veces con menos bloques', 'Para borrar el programa', 'Para que el robot duerma'], e: 'Repetir ahorra pasos escritos.' },
    { q: 'Un programa es...', o: ['Una lista de órdenes que el robot sigue en orden', 'Un robot muy grande', 'Una fruta'], e: 'Un programa es un algoritmo que entiende el robot.' },
    { q: 'Si el robot choca con una roca, ¿qué conviene hacer?', o: ['Revisar mis órdenes y arreglarlas', 'No volver a jugar', 'Esperar a que la roca se mueva'], e: 'Revisar y corregir se llama depurar.' },
    { q: 'Buscar y arreglar los errores de un algoritmo se llama...', o: ['Depurar', 'Dormir', 'Dibujar'], e: 'Depurar es corregir los errores paso a paso.' },
    { q: '¿Qué hace el robot cuando pulsas ▶?', o: ['Ejecuta todas tus órdenes, una tras otra', 'Solo hace la primera orden', 'Hace las órdenes al azar'], e: 'Primero escribes el algoritmo y luego el robot lo ejecuta.' }
  ];

  window.JUEGOS.robot = {
    pantallaCompleta: true,
    iniciar: function (cont, ctx) {
      var nivel = Marco.NIVEL_DE[ctx.config.dificultad] || 2;
      var p = NIVELES[nivel];
      var total, mapaN, actual, M, gen = 0;

      M = Marco.crear(cont, ctx, {
        nivel: nivel, iconosFx: ['⭐', '✨', '🍎', '🌟'],
        alCambiarNivel: function (n) { nivel = n; empezar(); },
        ayuda: { lineas: ['🧩 Elige las órdenes para el robot.', '▶ Pulsa ▶ y mira qué hace.', '🍎 Recoge todas las frutas sin chocar.', '🧠 Un programa es un algoritmo para el robot.'] },
        textoAyuda: function () { return 'Toca las flechas para armar las órdenes. Después pulsa ▶ y el robot las hace todas. Si falla, arregla tus órdenes.'; }
      });

      function empezar() {
        if (actual) actual.destruir();
        gen++; total = 0; mapaN = 0; M.cerrarCapa(); M.preguntaActiva = false;
        window.__test = { robot: { mapa: null, total: function () { return total; }, mapaN: function () { return mapaN; } } };
        mostrarMapa();
      }

      function mostrarMapa() {
        p = NIVELES[nivel];
        var tipo = p.tipos[mapaN];
        var mapa = C.generarMapa(tipo, p.n);
        var miGen = gen; var corridasAntes = 0;
        C.limpiar(M.centro);
        M.cuenta((mapaN + 1) + '/3'); M.vidas(0, 0);
        M.consigna('🧩 Arma las órdenes y pulsa ▶');
        M.mascota('normal', AVISO_TIPO[tipo], 5200);
        var ctor = C.constructorRobot(ctx, mapa, {
          compacto: true, paleta: { rep: tipo >= 2, hasta: tipo >= 3 },
          maxBloques: tipo === 1 ? null : mapa.maxBloques, intervalo: p.ms,
          alMensaje: function (t, k) { M.mascota(k === 'ok' ? 'feliz' : (k === 'error' ? 'triste' : 'normal'), t, 3200); },
          alTerminar: function (res, prog, corridas) {
            total += (corridas - corridasAntes); corridasAntes = corridas;
            if (res.ok) {
              M.estrellitas(ctor.el); M.consigna('✅ ¡Muy bien!');
              setTimeout(function () {
                if (!M.vivo() || miGen !== gen) return;
                ctor.destruir(); mapaN++;
                if (mapaN < 3) mostrarMapa(); else terminar();
              }, C.t(2000));
            }
          }
        });
        actual = ctor;
        M.centro.appendChild(ctor.el);
        window.__test.robot.mapa = mapa; window.__test.robot.ctor = ctor;
        ctx.hablar('Mapa ' + (mapaN + 1) + ' de 3. ' + AVISO_TIPO[tipo].replace(/^[^\wÁÉÍÓÚáéíóúñ¡]+/, ''));
      }

      function terminar() {
        var estrellas = total <= 4 ? 3 : (total <= 7 ? 2 : 1);
        C.limpiar(M.centro);
        M.consigna('❓ Dos preguntas'); M.mascota('normal', '¡Completaste los 3 mapas! Ahora dos preguntas.', 2500);
        M.preguntas(BANCO, 2, function (aciertos) {
          var aprobado = aciertos >= 1;
          M.resultado({
            aprobado: aprobado, estrellas: aprobado ? estrellas : 1, onOtraVez: empezar,
            mensaje: aprobado ? '¡Escribiste órdenes en orden y el robot las siguió: eso es aplicar un algoritmo!' : 'Repasa cómo funciona un programa e inténtalo otra vez.'
          });
          window.__test.robot.resultado = { aprobado: aprobado, estrellas: aprobado ? estrellas : 1, total: total };
        });
      }

      empezar();
    }
  };
})();
