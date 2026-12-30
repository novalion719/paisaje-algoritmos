/* Actividad 3: Robot cosechador (Aplicar x Lógico-matemática, obligatoria).
   Marco de pantalla completa con 15 niveles; cada 3 dan una estrella. Un nivel = un mapa.
   Se arma una lista de órdenes y DESPUÉS se pulsa ▶: el robot las ejecuta todas en orden.
   Se puede reintentar sin límite: ejecutar mal no es fallar. Los mapas los crea y resuelve tablero.js. */
(function () {
  'use strict';
  var C = window.Comun;

  /* n: lado del tablero · rocas, pasos y bloques: [mínimo, máximo] · rep: veces que se pueden elegir · hasta: «hasta la roca»
     necesita: la orden sin la cual no alcanzan los bloques · holgura: bloques de más que se permiten (sin holgura no hay límite) */
  var NIVELES = [null,
    { n: 4, frutas: 1, rocas: [0, 0], pasos: [2, 3], bloques: [2, 3], ms: 620 },
    { n: 4, frutas: 1, rocas: [1, 2], pasos: [4, 4], bloques: [4, 4], ms: 600 },
    { n: 5, frutas: 2, rocas: [2, 3], pasos: [5, 6], bloques: [5, 6], ms: 580 },
    { n: 5, frutas: 2, rocas: [5, 6], pasos: [7, 8], bloques: [7, 8], ms: 540 },
    { n: 5, frutas: 1, rocas: [1, 2], pasos: [5, 7], bloques: [2, 2], rep: [2, 3, 4], necesita: 'rep', holgura: 2, ms: 540 },
    { n: 5, frutas: 2, rocas: [3, 4], pasos: [6, 9], bloques: [3, 3], rep: [2, 3, 4], necesita: 'rep', holgura: 2, ms: 520 },
    { n: 6, frutas: 2, rocas: [4, 6], pasos: [8, 12], bloques: [4, 4], rep: [2, 3, 4, 5], necesita: 'rep', holgura: 1, ms: 480 },
    { n: 6, frutas: 1, rocas: [3, 5], pasos: [5, 9], bloques: [2, 2], hasta: true, necesita: 'hasta', holgura: 2, ms: 480 },
    { n: 6, frutas: 2, rocas: [4, 6], pasos: [8, 12], bloques: [3, 3], rep: [2, 3], hasta: true, necesita: 'hasta', holgura: 1, ms: 460 },
    { n: 6, frutas: 2, rocas: [5, 7], pasos: [9, 14], bloques: [4, 4], rep: [2, 3], hasta: true, necesita: 'hasta', holgura: 1, ms: 440 },
    { n: 6, frutas: 3, rocas: [5, 7], pasos: [9, 15], bloques: [4, 5], rep: [2, 3], hasta: true, necesita: 'hasta', holgura: 1, ms: 430 },
    { n: 7, frutas: 3, rocas: [7, 9], pasos: [12, 18], bloques: [5, 5], rep: [2, 3], hasta: true, necesita: 'hasta', holgura: 1, ms: 400 },
    { n: 7, frutas: 3, rocas: [8, 10], pasos: [12, 19], bloques: [5, 6], rep: [2, 3], hasta: true, necesita: 'hasta', holgura: 1, ms: 390 },
    { n: 7, frutas: 4, rocas: [8, 10], pasos: [14, 22], bloques: [6, 6], rep: [2, 3], hasta: true, necesita: 'hasta', holgura: 1, ms: 380 },
    { n: 7, frutas: 4, rocas: [9, 11], pasos: [15, 24], bloques: [6, 7], rep: [2, 3], hasta: true, necesita: 'hasta', holgura: 0, ms: 370 }
  ];
  var META = '🍎 Lleva las frutas a casa 🏠';
  // lo que se dice al empezar: la idea nueva se presenta en un nivel fácil (5 y 8)
  var AVISO = {
    1: 'Toca las flechas para armar el camino y pulsa ▶.',
    2: 'Hay rocas: rodéalas.',
    3: 'Recoge todas las frutas antes de ir a la casita.',
    5: '¡Nuevo! Los bloques son pocos. Toca ×1 para que una flecha se repita.',
    8: '¡Nuevo! Toca ×1 y elige «hasta la roca»: el robot avanza hasta que una roca o el borde lo detiene.',
    9: 'Ahora puedes combinar ×2, ×3 y «hasta la roca».',
    15: 'El último mapa: los bloques son justos.'
  };
  var CONSIGNA = { 5: '✖ Repite una flecha con ×1 ▾', 8: '⏭ Avanza hasta la roca con ×1 ▾' };
  function avisoDe(n) { return AVISO[n] || (n < 5 ? 'Piensa el camino completo antes de pulsar ▶.' : 'Mira los bloques que tienes y busca los tramos largos.'); }

  // preguntas guardadas para otros desafíos (hoy no se usan)
  var BANCO = [
    { q: 'El robot sigue tus órdenes en orden. ¿Qué pasa si cambias el orden?', o: ['El robot puede llegar a otro lugar o chocar', 'Siempre llega al mismo lugar', 'El robot se apaga'], e: 'En un algoritmo el orden cambia el resultado.' },
    { q: '¿Para qué sirve repetir una flecha (×3)?', o: ['Para hacer lo mismo varias veces con menos bloques', 'Para borrar el programa', 'Para que el robot duerma'], e: 'Repetir ahorra pasos escritos.' },
    { q: 'Un programa es...', o: ['Una lista de órdenes que el robot sigue en orden', 'Un robot muy grande', 'Una fruta'], e: 'Un programa es un algoritmo que entiende el robot.' },
    { q: 'Si el robot choca con una roca, ¿qué conviene hacer?', o: ['Revisar mis órdenes y arreglarlas', 'No volver a jugar', 'Esperar a que la roca se mueva'], e: 'Revisar y corregir se llama depurar.' },
    { q: 'Buscar y arreglar los errores de un algoritmo se llama...', o: ['Depurar', 'Dormir', 'Dibujar'], e: 'Depurar es corregir los errores paso a paso.' },
    { q: '¿Qué hace el robot cuando pulsas ▶?', o: ['Ejecuta todas tus órdenes, una tras otra', 'Solo hace la primera orden', 'Hace las órdenes al azar'], e: 'Primero escribes el algoritmo y luego el robot lo ejecuta.' }
  ];

  var ayudaMostrada = false; // la ayuda se abre sola solo la primera vez, en los niveles fáciles

  window.JUEGOS.robot = {
    pantallaCompleta: true,
    iniciar: function (cont, ctx) {
      var nivel, p, mapa, M, ctor = null, gen = 0, llevadas = 0;
      var btnPista = C.el('button', { type: 'button', id: 'pi', class: 'btn-pista', title: 'Dibuja el camino en el tablero', text: '💡 Pista', on: { click: pista } });

      M = Marco.crear(cont, ctx, {
        quince: true, iconosFx: ['⭐', '✨', '🍎', '🌟'],
        alCambiarNivel: function () { empezar(); },
        ayuda: { lineas: ['⬆️ Arma el camino con las flechas.', '▶ Pulsa ▶ y el robot hace tus órdenes.', '🍎 Recoge todas las frutas sin chocar.', '🏠 Y llévalas a la casita.', '↩ Toca una orden de la lista para quitarla.', '💡 La pista dibuja el camino.'] },
        textoAyuda: function () { return 'El robot debe recoger todas las frutas y terminar en la casita. ' + avisoDe(nivel) + ' Puedes probar las veces que quieras.'; }
      });

      /* ----- Al salir se detiene el robot ----- */
      var destruirMarco = M.destruir;
      M.destruir = function () {
        gen++; if (ctor) ctor.destruir();
        destruirMarco();
      };

      function contar(n) { llevadas = n; M.cuenta(mapa.fruta + ' ' + n + '/' + mapa.frutas.length); }

      function empezar() {
        gen++; var miGen = gen; if (ctor) ctor.destruir();
        nivel = M.nivel(); p = NIVELES[nivel];
        M.cerrarCapa(); M.preguntaActiva = false; M.vidas(0, 0);
        mapa = C.generarMapa(p);
        var max = p.holgura === undefined ? null : mapa.maxBloques;
        C.limpiar(M.centro);
        M.consigna(CONSIGNA[nivel] || META); M.mascota('normal', avisoDe(nivel), 6500); contar(0);
        ctor = C.constructorRobot(ctx, mapa, {
          paleta: { rep: p.rep || null, hasta: !!p.hasta }, maxBloques: max, intervalo: p.ms, extra: btnPista,
          alMensaje: function (t, k) { M.mascota(k === 'ok' ? 'feliz' : (k === 'error' ? 'triste' : 'normal'), t, 3200); },
          alEmpezar: function () { contar(0); btnPista.disabled = true; },
          alPaso: function (x) { if (x.fruta) contar(llevadas + 1); },
          alVolver: function () { contar(0); },
          alTerminar: function (res) {
            btnPista.disabled = res.ok;
            if (!res.ok || miGen !== gen) return;
            M.estrellitas(ctor.el); M.consigna('✅ ¡Muy bien!');
            // el nivel se guarda en el acto; la ventana sale tras ver al robot en casa
            M.resuelto({ mensaje: 'Escribiste las órdenes y el robot las siguió: eso es aplicar un algoritmo.', espera: C.t(1600) });
            // hasta entonces no se cambia de nivel: se perdería la ventana (el marco los vuelve a encender)
            M.raiz.querySelectorAll('.pj-nivel button').forEach(function (b) { b.disabled = true; });
          }
        });
        btnPista.disabled = false;
        M.centro.appendChild(ctor.el); M.pintaPistas();
        if (nivel === 5 || nivel === 8) { var bv = ctor.el.querySelector('.btn-veces'); bv.classList.add('llama'); bv.addEventListener('click', function () { bv.classList.remove('llama'); }); }
        window.__test = { robot: { mapa: mapa, ctor: ctor, nivel: nivel, mapaN: function () { return gen; }, total: ctor.corridas } };
        window.__textoJuego = 'Robot cosechador, nivel ' + nivel + '. ' + avisoDe(nivel);
        ctx.hablar('Nivel ' + nivel + '. ' + avisoDe(nivel));
        if (!ayudaMostrada && nivel <= 3) M.ayuda();
        ayudaMostrada = true;
      }

      function pista() {
        if (!ctor || ctor.ocupado() || ctor.tablero.conRuta()) return;
        var x = C.pistaRobot(mapa, { rep: p.rep || null, hasta: !!p.hasta }, ctor.programa(), p.holgura === undefined ? null : mapa.maxBloques);
        if (!x) return;
        if (x.listo) { M.mascota('feliz', 'Tus órdenes ya llegan a casa. ¡Pulsa ▶!', 4000); return; }
        if (!M.pedirPista()) return;
        ctor.pista(x);
        M.mascota('normal', x.sirven < ctor.programa().length ? 'Quita las órdenes en rojo y sigue los números.' : 'Sigue los números: ese es el camino que falta.', 6000);
      }

      M.alTecla(function (e) { if (ctor) ctor.tecla(e); });
      empezar();
    }
  };
})();
