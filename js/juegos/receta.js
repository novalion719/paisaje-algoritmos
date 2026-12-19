/* Actividad 2: La receta mágica (Comprender x Visual-espacial, obligatoria).
   Marco de pantalla completa. 1) Animación del proceso paso a paso. 2) El niño ordena las
   tarjetas; si se equivoca ve la consecuencia. Niveles: 4, 5 o 6 pasos por receta.
   Umbral: ordenar las 3 recetas y acertar al menos 1 de las 2 preguntas finales.
   Estrellas: 3 sin errores, 2 con 1 o 2, 1 con más. */
(function () {
  'use strict';
  var C = window.Comun;

  var RECETAS = [
    { nombre: 'Chips de manzana', emoji: '🍎', fallo: { e: '🔥', t: '¡Las rodajas quedaron crudas o quemadas!' }, pasos: [
      { e: '🧼', t: 'Lavar la manzana' }, { e: '🔪', t: 'Cortarla en rodajas' }, { e: '🍽️', t: 'Ponerla en la bandeja' },
      { e: '🔌', t: 'Encender el deshidratador' }, { e: '⏳', t: 'Esperar a que se seque' }, { e: '😋', t: 'Sacarla y probarla' }] },
    { nombre: 'Jugo de naranja', emoji: '🍊', fallo: { e: '💦', t: '¡El jugo quedó con cáscaras y semillas!' }, pasos: [
      { e: '🧼', t: 'Lavar las naranjas' }, { e: '🔪', t: 'Cortarlas por la mitad' }, { e: '🍊', t: 'Exprimirlas' },
      { e: '🥣', t: 'Colar el jugo' }, { e: '🥛', t: 'Servirlo en un vaso' }, { e: '😋', t: 'Tomarlo' }] },
    { nombre: 'Sembrar una semilla', emoji: '🌱', fallo: { e: '🥀', t: '¡La semilla no pudo crecer!' }, pasos: [
      { e: '🪴', t: 'Llenar la maceta con tierra' }, { e: '🕳️', t: 'Hacer un huequito' }, { e: '🌰', t: 'Poner la semilla' },
      { e: '🟤', t: 'Taparla con tierra' }, { e: '🚿', t: 'Regarla un poco' }, { e: '☀️', t: 'Ponerla al sol' }] },
    { nombre: 'Lavarse las manos', emoji: '🧼', fallo: { e: '🦠', t: '¡Las manos siguen sucias!' }, pasos: [
      { e: '🚰', t: 'Mojarse las manos' }, { e: '🧴', t: 'Ponerse jabón' }, { e: '👏', t: 'Frotar bien' },
      { e: '💧', t: 'Enjuagarse' }, { e: '🧻', t: 'Secarse con la toalla' }, { e: '✅', t: 'Manos limpias' }] },
    { nombre: 'Un sándwich', emoji: '🥪', fallo: { e: '🫠', t: '¡El sándwich se desarmó!' }, pasos: [
      { e: '🧼', t: 'Lavarse las manos' }, { e: '🍞', t: 'Poner un pan en el plato' }, { e: '🧀', t: 'Poner el queso' },
      { e: '🥬', t: 'Añadir la lechuga' }, { e: '🍞', t: 'Tapar con otro pan' }, { e: '😋', t: 'Comerlo' }] },
    { nombre: 'Cepillarse los dientes', emoji: '🪥', fallo: { e: '🦷', t: '¡Los dientes quedaron sucios!' }, pasos: [
      { e: '🪥', t: 'Tomar el cepillo' }, { e: '🧴', t: 'Poner un poco de pasta' }, { e: '😁', t: 'Cepillar los dientes' },
      { e: '💧', t: 'Enjuagarse la boca' }, { e: '🚰', t: 'Lavar el cepillo' }, { e: '📦', t: 'Guardarlo' }] },
    { nombre: 'Cereal con leche', emoji: '🥣', fallo: { e: '🌊', t: '¡La leche se regó por la mesa!' }, pasos: [
      { e: '🥣', t: 'Sacar un plato hondo' }, { e: '🌾', t: 'Echar el cereal' }, { e: '🥛', t: 'Añadir la leche' },
      { e: '🥄', t: 'Tomar una cuchara' }, { e: '😋', t: 'Comer' }, { e: '🧽', t: 'Lavar el plato' }] },
    { nombre: 'Castillo de arena', emoji: '🏰', fallo: { e: '🌊', t: '¡El castillo se deshizo!' }, pasos: [
      { e: '🪣', t: 'Llenar el balde de arena' }, { e: '💧', t: 'Echarle un poco de agua' }, { e: '🔄', t: 'Voltear el balde' },
      { e: '🥄', t: 'Hacer las ventanas' }, { e: '🚩', t: 'Poner una banderita' }, { e: '📸', t: 'Tomar una foto' }] }
  ];

  var NIVELES = { 1: { pasos: 4, ms: 2300 }, 2: { pasos: 5, ms: 1900 }, 3: { pasos: 6, ms: 1600 } };
  var RONDAS = 3;

  var BANCO = [
    { q: '¿Por qué es importante el orden de los pasos en una receta?', o: ['Si cambias el orden, el resultado puede salir mal', 'Así se ve más bonito', 'No es importante'], e: 'En un algoritmo cada paso va en su lugar.' },
    { q: 'En una receta de fruta, ¿qué va primero?', o: ['Lavar la fruta', 'Comerla', 'Guardarla'], e: 'Primero se prepara y al final se disfruta.' },
    { q: 'Una receta con pasos claros y en orden es un...', o: ['Algoritmo', 'Dibujo', 'Instrumento'], e: 'Un algoritmo es una lista de pasos en orden.' },
    { q: '¿Qué pasa si enciendes el deshidratador antes de poner la fruta?', o: ['La fruta no se seca porque no estaba adentro', 'La fruta se seca más rápido', 'No pasa nada'], e: 'Cada paso necesita al anterior.' },
    { q: 'Cambiaste el orden de dos pasos y todo salió mal. ¿Qué aprendiste?', o: ['Que el orden de los pasos importa', 'Que las recetas no sirven', 'Que hay que saltarse pasos'], e: 'El orden es parte del algoritmo.' },
    { q: 'Para explicarle a alguien cómo hacer algo, ¿qué conviene?', o: ['Darle los pasos claros y en orden', 'Decirle que lo intente al azar', 'Darle solo el último paso'], e: 'Pasos claros y ordenados ayudan a todos.' }
  ];

  window.JUEGOS.receta = {
    pantallaCompleta: true,
    iniciar: function (cont, ctx) {
      var nivel = Marco.NIVEL_DE[ctx.config.dificultad] || 2;
      var p = NIVELES[nivel];
      var recetas, ronda, errores, fase = 'ver';
      var M;

      M = Marco.crear(cont, ctx, {
        nivel: nivel, iconosFx: ['⭐', '✨', '🍎', '🌟'],
        alCambiarNivel: function (n) { nivel = n; empezar(); },
        ayuda: { lineas: ['👀 Mira cómo se hace.', '🔢 Pon las tarjetas en el mismo orden.', '✔ Pulsa el botón verde para comprobar.', '🧠 El orden de los pasos importa: es un algoritmo.'] },
        textoAyuda: function () {
          return fase === 'ver' ? 'Mira con atención cada paso. Cuando termines, pulsa el botón verde.'
            : 'Toca las tarjetas en el orden en que las viste. Si te pierdes, pulsa ▶ para ver otra vez.';
        }
      });

      function empezar() {
        p = NIVELES[nivel];
        recetas = C.barajar(RECETAS).slice(0, RONDAS); ronda = 0; errores = 0;
        M.cerrarCapa(); M.preguntaActiva = false;
        window.__test = { receta: { N: p.pasos, errores: function () { return errores; }, ronda: function () { return ronda; } } };
        mostrarRonda();
      }

      function mostrarRonda() {
        var receta = recetas[ronda];
        var pasos = receta.pasos.slice(0, p.pasos).map(function (x, i) { return { id: i, e: x.e, t: x.t }; });
        var N = pasos.length;
        var slots = []; for (var s = 0; s < N; s++) slots.push(null);
        var bloqueado = false; var token = 0; var marcas = null;
        var orden;
        do { orden = C.barajar(pasos.map(function (x) { return x.id; })); }
        while (orden.every(function (v, i) { return v === i; }));

        C.limpiar(M.centro);
        M.cuenta((ronda + 1) + '/' + RONDAS); M.vidas(0, 0);
        window.__test.receta.ronda = function () { return ronda; };

        /* --- Zona 1: animación --- */
        var gran = C.el('div', { class: 'gran', 'aria-hidden': 'true', text: receta.emoji });
        var textoPaso = C.el('div', { class: 'texto-paso', 'aria-live': 'polite', text: receta.nombre });
        var puntos = C.el('div', { class: 'rc-puntos' }, pasos.map(function () { return C.el('span'); }));
        var escena = C.el('div', { class: 'rc-escena' }, [gran, textoPaso, puntos]);
        var btnVer = C.el('button', { type: 'button', id: 'btnVer', class: 'redondo azul', title: 'Ver otra vez', 'aria-label': 'Ver la animación otra vez', text: '▶' });
        var btnOrdenar = C.el('button', { type: 'button', id: 'btnOrdenar', class: 'redondo verde', title: 'Ya la vi, quiero ordenar', 'aria-label': 'Ya la vi: quiero ordenar los pasos', text: '✔', disabled: 'disabled' });
        var zonaAnim = C.el('div', { class: 'con-ctrl' }, [C.el('div', { class: 'crece', style: 'display:flex;justify-content:center' }, [escena]), C.el('div', { class: 'pj-ctrl' }, [btnVer, btnOrdenar])]);

        /* --- Zona 2: ordenar --- */
        var ranurasEl = C.el('div', { class: 'fila-c ranuras-c', role: 'list' });
        var poolEl = C.el('div', { class: 'fila-c pool' });
        var btnVer2 = C.el('button', { type: 'button', id: 'btnRever', class: 'redondo azul', title: 'Ver la animación otra vez', 'aria-label': 'Ver la animación otra vez', text: '▶' });
        var btnLimpiar = C.el('button', { type: 'button', id: 'btnLimpiar', class: 'redondo naranja', title: 'Empezar de nuevo', 'aria-label': 'Quitar todas las tarjetas', text: '↺' });
        var btnComprobar = C.el('button', { type: 'button', id: 'btnComprobar', class: 'redondo verde', title: 'Comprobar', 'aria-label': 'Comprobar el orden', text: '✔', disabled: 'disabled' });
        var zonaOrden = C.el('div', { class: 'con-ctrl', hidden: 'hidden' }, [
          C.el('div', { class: 'crece' }, [C.el('div', { class: 'zona' }, [ranurasEl, poolEl])]),
          C.el('div', { class: 'pj-ctrl' }, [btnVer2, btnLimpiar, btnComprobar])
        ]);
        M.centro.appendChild(zonaAnim); M.centro.appendChild(zonaOrden);

        function animar() {
          var mio = ++token;
          btnVer.disabled = true; btnOrdenar.disabled = true;
          Array.prototype.forEach.call(puntos.children, function (d) { d.className = ''; });
          M.consigna('👀 Mira'); M.mascota('escucha');
          var k = 0;
          function sig() {
            if (mio !== token || !M.vivo()) return;
            if (k >= N) {
              gran.textContent = '✨'; textoPaso.textContent = '¡Ahora te toca a ti!';
              btnOrdenar.disabled = false; btnVer.disabled = false; M.mascota('normal');
              return;
            }
            var st = pasos[k];
            var nuevo = gran.cloneNode(false); nuevo.textContent = st.e; gran.parentNode.replaceChild(nuevo, gran); gran = nuevo;
            textoPaso.textContent = (k + 1) + '. ' + st.t;
            puntos.children[k].className = 'hecho';
            ctx.hablar('Paso ' + (k + 1) + '. ' + st.t);
            k++;
            setTimeout(sig, C.t(p.ms));
          }
          sig();
        }
        function irAOrdenar() {
          token++; fase = 'ordenar';
          zonaAnim.hidden = true; zonaOrden.hidden = false;
          M.consigna('🔢 Ordena los pasos'); M.mascota('normal');
          dibujar();
        }
        function irAVer() { fase = 'ver'; zonaOrden.hidden = true; zonaAnim.hidden = false; animar(); }
        btnVer.addEventListener('click', animar);
        btnVer2.addEventListener('click', irAVer);
        btnOrdenar.addEventListener('click', irAOrdenar);

        function cartaEl(x, alClic) {
          var b = C.el('button', { type: 'button', class: 'rc-carta', 'data-id': x.id, 'aria-label': x.t }, [
            C.el('span', { class: 'e', 'aria-hidden': 'true', text: x.e }), C.el('span', { text: x.t })
          ]);
          if (alClic) b.addEventListener('click', alClic); else b.disabled = true;
          return b;
        }
        function dibujar() {
          C.limpiar(ranurasEl); C.limpiar(poolEl);
          for (var k = 0; k < N; k++) {
            (function (k) {
              var r = C.el('div', { class: 'rc-ranura' + (marcas ? (marcas[k] ? ' bien' : ' mal') : ''), role: 'listitem' }, [
                C.el('span', { class: 'num', text: (marcas ? (marcas[k] ? '✓ ' : '✗ ') : '') + (k + 1) })
              ]);
              if (slots[k] !== null) r.appendChild(cartaEl(pasos[slots[k]], bloqueado ? null : function () { slots[k] = null; marcas = null; dibujar(); }));
              ranurasEl.appendChild(r);
            })(k);
          }
          orden.forEach(function (id) {
            if (slots.indexOf(id) === -1) {
              poolEl.appendChild(cartaEl(pasos[id], bloqueado ? null : function () {
                var libre = slots.indexOf(null);
                if (libre === -1) return;
                slots[libre] = id; marcas = null; dibujar();
              }));
            }
          });
          btnComprobar.disabled = bloqueado || slots.indexOf(null) !== -1;
          btnLimpiar.disabled = bloqueado || slots.every(function (x) { return x === null; });
        }
        btnLimpiar.addEventListener('click', function () { slots = slots.map(function () { return null; }); marcas = null; dibujar(); });

        btnComprobar.addEventListener('click', function () {
          var m = slots.map(function (id, k) { return id === k; });
          if (m.every(Boolean)) {
            bloqueado = true; marcas = m; dibujar();
            C.sonidoOk(ctx.config); M.estrellitas(ranurasEl);
            M.mascota('feliz', '¡Perfecto!', 1500); M.consigna('✅ ¡Perfecto!');
            setTimeout(function () {
              if (!M.vivo()) return;
              ronda++;
              if (ronda < RONDAS) { mostrarRonda(); } else { terminar(); }
            }, C.t(1700));
          } else {
            errores++; marcas = m; dibujar(); C.sonidoError(ctx.config);
            var primero = m.indexOf(false);
            M.mascota('triste', 'El paso «' + pasos[slots[primero]].t + '» no iba en el lugar ' + (primero + 1) + '.', 4500);
            var cuerpo = C.el('div', { class: 'consecuencia-c' }, [
              C.el('span', { class: 'gran', 'aria-hidden': 'true', text: receta.fallo.e }),
              C.el('p', { text: receta.fallo.t }),
              C.el('p', { text: 'Por eso el orden importa.' }),
              C.el('button', { type: 'button', id: 'btnReintentar', class: 'btn-grande', text: 'Intentar de nuevo', on: { click: function () { M.cerrarCapa(); } } })
            ]);
            M.abrirCapa(cuerpo);
            ctx.hablar(receta.fallo.t + ' Por eso el orden importa.');
          }
        });

        window.__test.receta.N = N;
        fase = 'ver';
        animar();
      }

      function terminar() {
        var estrellas = errores === 0 ? 3 : (errores <= 2 ? 2 : 1);
        M.consigna('❓ Dos preguntas'); M.mascota('normal', '¡Ordenaste las 3 recetas! Ahora dos preguntas.', 2500);
        M.preguntas(BANCO, 2, function (aciertos) {
          var aprobado = aciertos >= 1;
          M.resultado({
            aprobado: aprobado, estrellas: aprobado ? estrellas : 1, onOtraVez: empezar,
            mensaje: aprobado ? '¡Ordenaste las recetas paso a paso: así funciona un algoritmo!' : 'Repasa por qué importa el orden e inténtalo otra vez.'
          });
          window.__test.receta.resultado = { aprobado: aprobado, estrellas: aprobado ? estrellas : 1 };
        });
      }

      M.mascota('normal', '¡Hola! Soy Melo. Mira bien cada paso.', 3500);
      empezar();
    }
  };
})();
