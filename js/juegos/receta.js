/* Actividad 2: La receta mágica (Comprender x Visual-espacial, obligatoria).
   «¿Qué sigue?»: se ve cómo están las cosas y el niño toca, entre tres dibujos, la acción que
   sigue; la escena cambia. Al final ordena las fotos de lo que hizo.
   Niveles: 4, 5 o 6 pasos (2 recetas).
   Umbral: terminar las recetas y ordenar bien las fotos en 2 intentos como máximo.
   Estrellas: 5 sin errores; cada error resta una (mínimo 1). */
(function () {
  'use strict';
  var C = window.Comun;

  // paso = [dibujo de la acción, texto corto, lugar de la escena, dibujos de la escena]
  var RECETAS = [
    { nombre: 'Chips de manzana', inicio: ['mesa', '🍎'], pasos: [
      ['🚿', 'Lavar', 'mesa', '🍎✨'], ['🔪', 'Cortar', 'mesa', '🟡🟡🟡'], ['🍽️', 'Poner en bandeja', 'bandeja', '🟡🟡🟡'],
      ['🔌', 'Encender', 'horno', '🟡🟡🟡'], ['⏳', 'Esperar', 'horno', '🟠🟠🟠'], ['😋', 'Probar', 'plato', '🟠🟠🟠😋']] },
    { nombre: 'Jugo de naranja', inicio: ['mesa', '🍊🍊'], pasos: [
      ['🚿', 'Lavar', 'mesa', '🍊✨🍊'], ['🔪', 'Partir', 'mesa', '🍊🔪🍊'], ['✊', 'Exprimir', 'jarra', '🟧💧'],
      ['🥛', 'Servir', 'mesa', '🧃'], ['🥤', 'Poner pitillo', 'mesa', '🥤'], ['😋', 'Tomar', 'mesa', '😋🥤']] },
    { nombre: 'Sembrar una semilla', inicio: ['mesa', '🌰🪴'], pasos: [
      ['🟤', 'Echar tierra', 'maceta', '🟫🟫'], ['🕳️', 'Hacer huequito', 'maceta', '🟫🕳️🟫'], ['🌰', 'Poner semilla', 'maceta', '🟫🌰🟫'],
      ['🚿', 'Regar', 'maceta', '🟫💧🟫'], ['☀️', 'Dar sol', 'maceta', '☀️🌱'], ['🌸', 'Ver crecer', 'maceta', '☀️🌷']] },
    { nombre: 'Lavarse las manos', inicio: ['mesa', '🤲🦠'], pasos: [
      ['🚰', 'Mojar', 'lavabo', '🤲💧'], ['🧴', 'Jabón', 'lavabo', '🤲🧴'], ['🫧', 'Frotar', 'lavabo', '🤲🫧🫧'],
      ['💦', 'Enjuagar', 'lavabo', '🤲💦'], ['🧻', 'Secar', 'mesa', '🤲🧻'], ['🙌', 'Listo', 'mesa', '🙌✨']] },
    { nombre: 'Un sándwich', inicio: ['mesa', '🍞🧀🥬'], pasos: [
      ['🍞', 'Poner pan', 'plato', '🍞'], ['🧀', 'Poner queso', 'plato', '🍞🧀'], ['🥬', 'Poner lechuga', 'plato', '🍞🧀🥬'],
      ['🥪', 'Tapar', 'plato', '🥪'], ['🔪', 'Partir', 'plato', '🥪🥪'], ['😋', 'Comer', 'plato', '😋🥪']] }
  ];
  var NIVELES = { 1: 4, 2: 5, 3: 6 };
  var RONDAS = 2;

  function escena(lugar, dibujos) {
    return C.el('div', { class: 'qs-lugar ' + lugar }, [C.el('span', { class: 'cosas', text: dibujos })]);
  }

  window.JUEGOS.receta = {
    pantallaCompleta: true,
    iniciar: function (cont, ctx) {
      var nivel = Marco.NIVEL_DE[ctx.config.dificultad] || 2;
      var recetas, ronda, paso, errores, intentosFotos, gen = 0, M;

      M = Marco.crear(cont, ctx, {
        nivel: nivel, iconosFx: ['⭐', '✨', '🍎', '🌟'],
        alCambiarNivel: function (n) { nivel = n; empezar(); },
        ayuda: { lineas: ['👀 Mira cómo están las cosas.', '👆 Toca la acción que sigue.', '✨ Mira cómo cambia.', '📸 Al final, ordena las fotos.'] },
        textoAyuda: function () { return 'Piensa qué se hace ahora y toca ese dibujo. Si no es, prueba otro.'; }
      });

      function empezar() {
        gen++; M.cerrarCapa(); M.vidas(0, 0);
        recetas = C.barajar(RECETAS).slice(0, RONDAS); ronda = 0; paso = 0; errores = 0; intentosFotos = 0;
        mostrar();
      }

      function mostrar() {
        var r = recetas[ronda]; var N = NIVELES[nivel]; var pasos = r.pasos.slice(0, N); var miGen = gen;
        C.limpiar(M.centro); M.cuenta((ronda + 1) + '/' + RONDAS); M.consigna('🤔 ¿Qué sigue?');
        var ahora = paso === 0 ? r.inicio : [pasos[paso - 1][2], pasos[paso - 1][3]];
        var cuadro = escena(ahora[0], ahora[1]);
        var puntos = C.el('div', { class: 'rc-puntos' }, pasos.map(function (x, i) { return C.el('span', { class: i < paso ? 'hecho' : '' }); }));
        // la correcta y dos que todavía no tocan (pasos posteriores o de otra receta)
        var otras = C.barajar(pasos.slice(paso + 1));
        var ajenas = C.barajar(RECETAS.filter(function (x) { return x !== r; })[C.azar(RECETAS.length - 1)].pasos)
          .filter(function (x) { return !pasos.some(function (y) { return y[1] === x[1]; }); });
        var ops = C.barajar([pasos[paso]].concat(otras.concat(ajenas).slice(0, 2)));
        var fila = C.el('div', { class: 'fila-c' }, ops.map(function (x) {
          var ok = x === pasos[paso];
          var b = C.el('button', { type: 'button', class: 'rc-carta', 'data-ok': ok ? '1' : '0', 'aria-label': x[1] }, [
            C.el('span', { class: 'e', 'aria-hidden': 'true', text: x[0] }), C.el('span', { text: x[1] })]);
          b.addEventListener('click', function () {
            if (!ok) {
              errores++; b.disabled = true; b.classList.add('mal'); C.sonidoError(ctx.config);
              M.mascota('triste', '«' + x[1] + '» todavía no. ¡Mira otra vez!', 2600);
              return;
            }
            Array.prototype.forEach.call(fila.children, function (y) { y.disabled = true; });
            b.classList.add('bien'); C.sonidoOk(ctx.config);
            cuadro.replaceWith(escena(x[2], x[3])); puntos.children[paso].className = 'hecho';
            ctx.hablar(x[1]); M.mascota('feliz', '¡' + x[1] + '!', 1100);
            paso++;
            setTimeout(function () {
              if (!M.vivo() || miGen !== gen) return;
              if (paso < N) { mostrar(); return; }
              M.estrellitas(); ronda++; paso = 0;
              if (ronda < RONDAS) mostrar(); else fotos();
            }, C.t(paso >= N ? 1800 : 1100));
          });
          return b;
        }));
        M.centro.appendChild(C.el('div', { class: 'zona' }, [C.el('p', { class: 'rotulo', text: r.nombre }), cuadro, puntos, fila]));
        window.__test = { receta: { N: N, paso: paso, ronda: ronda, errores: function () { return errores; } } };
      }

      /* ----- Ordenar las fotos de la última receta ----- */
      function fotos() {
        var r = recetas[RONDAS - 1]; var N = NIVELES[nivel]; var pasos = r.pasos.slice(0, N);
        var elegidos = [0, Math.floor((N - 1) / 2), N - 1]; // principio, medio y final
        var orden; do { orden = C.barajar([0, 1, 2]); } while (orden.join() === '0,1,2');
        var puestas = [];
        C.limpiar(M.centro); M.cuenta('📸'); M.consigna('📸 Toca las fotos en orden');
        M.mascota('normal', 'Primero la del principio, después la del medio y al final la última.', 5000);
        var fila = C.el('div', { class: 'fila-c' }, orden.map(function (i) {
          var x = pasos[elegidos[i]];
          var b = C.el('button', { type: 'button', class: 'qs-foto', 'data-id': i, 'aria-label': 'Foto: ' + x[1] }, [C.el('span', { class: 'num' }), escena(x[2], x[3])]);
          b.addEventListener('click', function () {
            if (puestas.indexOf(i) !== -1) return;
            puestas.push(i); b.querySelector('.num').textContent = puestas.length; b.classList.add('puesta');
            if (puestas.length < 3) return;
            intentosFotos++;
            if (puestas.join() === '0,1,2') { fin(true); return; }
            errores++; C.sonidoError(ctx.config);
            if (intentosFotos >= 2) { fin(false); return; }
            M.mascota('triste', 'Así no pasó. ¡Prueba otra vez!', 2600);
            puestas = [];
            Array.prototype.forEach.call(fila.children, function (y) { y.classList.remove('puesta'); y.querySelector('.num').textContent = ''; });
          });
          return b;
        }));
        M.centro.appendChild(C.el('div', { class: 'zona' }, [C.el('p', { class: 'rotulo', text: r.nombre }), fila]));
      }
      function fin(bien) {
        var estrellas = !bien ? 0 : Math.max(1, 5 - errores); // 5 sin errores; cada error resta una
        M.resultado({ aprobado: bien, estrellas: estrellas, onOtraVez: empezar,
          mensaje: bien ? '¡Pasos en orden: así funciona un algoritmo!' : 'Repasemos el orden. ¡Inténtalo otra vez!' });
        window.__test.receta.resultado = { aprobado: bien, estrellas: estrellas, errores: errores };
      }

      empezar();
    }
  };
})();
