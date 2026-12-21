/* Actividad 1: El piano memoria (Recordar x Musical, obligatoria).
   Usa el marco común de pantalla completa (marco.js).
   Niveles: 1 = 4 notas, 2 = 6 notas, 3 = 8 notas (también cambian con la dificultad de Ajustes).
   Umbral: llegar a la meta de notas y acertar al menos 1 de las 2 preguntas finales.
   Estrellas: 3 sin errores, 2 con un error, 1 con dos. */
(function () {
  'use strict';
  var C = window.Comun;

  // Do-Re-Mi... con color y símbolo (el símbolo ayuda a quien no distingue colores)
  var NOTAS = [
    { n: 'Do',  f: 261.63, c: '#ff3b30', s: '●' }, { n: 'Re', f: 293.66, c: '#ff9500', s: '▲' },
    { n: 'Mi',  f: 329.63, c: '#ffe600', s: '■' }, { n: 'Fa', f: 349.23, c: '#34c759', s: '★' },
    { n: 'Sol', f: 392.00, c: '#5e8bf0', s: '◆' }, { n: 'La', f: 440.00, c: '#d1389a', s: '♥' },
    { n: 'Si',  f: 493.88, c: '#ff5fa8', s: '✚' }, { n: 'Do',  f: 523.25, c: '#ff3b30', s: '⬟' }
  ];
  var INSTRUMENTOS = {
    piano: { ico: '🎹', nombre: 'Piano' },
    lira:  { ico: '🪕', nombre: 'Lira' },
    xilo:  { ico: '🌈', nombre: 'Xilófono' }
  };
  var NIVELES = {
    1: { teclas: 4, meta: 4, vidas: 3, pausa: 800 },
    2: { teclas: 6, meta: 6, vidas: 3, pausa: 620 },
    3: { teclas: 8, meta: 8, vidas: 3, pausa: 480 }
  };
  var NEGRAS_DESPUES_DE = { 0: 1, 1: 1, 3: 1, 4: 1, 5: 1 }; // entre Do-Re, Re-Mi, Fa-Sol, Sol-La, La-Si

  var BANCO = [
    { q: '¿Qué es un algoritmo?', o: ['Una lista de pasos en orden para lograr algo', 'Un instrumento que suena', 'Un color del arcoíris'], e: 'Un algoritmo son pasos en orden.' },
    { q: 'Repetiste las notas en el mismo orden. ¿Por qué importa el orden?', o: ['Si cambias el orden, la melodía cambia', 'No importa el orden', 'Solo importa la primera nota'], e: 'En un algoritmo el orden de los pasos importa.' },
    { q: '¿Cuál de estas cosas sigue pasos en orden, como un algoritmo?', o: ['Una receta de cocina', 'Una nube en el cielo', 'Un dibujo ya terminado'], e: 'La receta dice qué hacer primero, después y al final.' },
    { q: 'Para lavarte las manos, ¿qué va primero?', o: ['Ponerte jabón', 'Secarte las manos', 'Guardar el jabón'], e: 'Primero jabón, luego enjuagar y al final secar.' },
    { q: '¿Qué pasa si te saltas un paso de un algoritmo?', o: ['Puede que no logres el resultado', 'Siempre sale mejor', 'No pasa nada'], e: 'Cada paso cuenta para llegar a la meta.' },
    { q: 'Los pasos de un algoritmo deben ser...', o: ['Claros y estar en orden', 'Mezclados al azar', 'Lo más difíciles posible'], e: 'Claros y ordenados para que cualquiera los siga.' },
    { q: 'La melodía que repetiste era como...', o: ['Una lista de pasos en orden', 'Un animal muy rápido', 'Un lugar muy lejano'], e: 'Cada nota fue un paso de la lista.' },
    { q: '¿Para qué sirve un algoritmo?', o: ['Para lograr una meta paso a paso', 'Para hacer ruido', 'Para borrar recuerdos'], e: 'Nos guía paso a paso hasta lo que queremos lograr.' }
  ];

  var ayudaMostrada = false; // la ayuda se abre sola solo la primera vez

  /* ---------- Instrumentos que se parecen al instrumento real ---------- */
  function construirInstrumento(tipo, teclas, tocar) {
    var cont = C.el('div', { class: 'inst inst-' + tipo, role: 'group', 'aria-label': 'Instrumento: ' + INSTRUMENTOS[tipo].nombre });
    if (tipo === 'lira') {
      var deco = document.createElement('div'); deco.className = 'deco-lira'; deco.setAttribute('aria-hidden', 'true');
      deco.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><rect x="0" y="79" width="100" height="21" rx="3" fill="#a8641a"/><rect x="0" y="79" width="100" height="3" fill="#d79a45"/>' +
        '<path d="M3 9 L3 81" stroke="#8b4a14" stroke-width="9" vector-effect="non-scaling-stroke" stroke-linecap="round"/>' +
        '<path d="M3 9 L99 52" stroke="#8b4a14" stroke-width="8" vector-effect="non-scaling-stroke" stroke-linecap="round"/>' +
        '<path d="M3 9 L99 52" stroke="#c98a3a" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linecap="round" transform="translate(0 -0.6)"/></svg>';
      cont.appendChild(deco);
    }
    var btns = teclas.map(function (t, i) {
      var b = C.el('button', {
        type: 'button', class: 'tecla', 'data-i': i, 'aria-label': 'Nota ' + t.n + ', tecla ' + (i + 1),
        style: '--c:' + t.c + ';--i:' + i + ';--n:' + teclas.length
      }, [C.el('span', { class: 'etq' }, [C.el('span', { class: 'sim', 'aria-hidden': 'true', text: t.s }), C.el('span', { text: t.n })])]);
      b.addEventListener('click', function () { tocar(i); });
      cont.appendChild(b);
      return b;
    });
    if (tipo === 'xilo') {
      cont.appendChild(C.el('span', { class: 'riel', 'aria-hidden': 'true', style: 'bottom:24%' }));
      cont.appendChild(C.el('span', { class: 'riel', 'aria-hidden': 'true', style: 'bottom:50%' }));
    }
    if (tipo === 'piano') {
      for (var i = 0; i < teclas.length - 1; i++) {
        if (NEGRAS_DESPUES_DE[i % 7]) {
          cont.appendChild(C.el('span', { class: 'negra', 'aria-hidden': 'true', style: '--n:' + teclas.length + ';left:' + ((i + 1) / teclas.length * 100) + '%' }));
        }
      }
    }
    return { el: cont, btns: btns };
  }

  window.JUEGOS.piano = {
    pantallaCompleta: true,
    iniciar: function (cont, ctx) {
      var cfg = ctx.config;
      var instrumento = 'piano';
      var nivel = Marco.NIVEL_DE[cfg.dificultad] || 2;
      var p = NIVELES[nivel];
      var estado = null;
      var teclas = [], inst = null;
      var M;

      /* ----- Piezas propias de este juego ----- */
      var instrBtns = {};
      var selector = C.el('div', { class: 'pj-instrs', role: 'group', 'aria-label': 'Elegir instrumento' },
        Object.keys(INSTRUMENTOS).map(function (k) {
          var b = C.el('button', { type: 'button', 'data-instr': k, title: INSTRUMENTOS[k].nombre, 'aria-label': INSTRUMENTOS[k].nombre, text: INSTRUMENTOS[k].ico,
            on: { click: function () { instrumento = k; reiniciar(); } } });
          instrBtns[k] = b; return b;
        }));
      var ranurasEl = C.el('div', { class: 'pj-ranuras', 'aria-hidden': 'true' });
      var instHost = C.el('div', { class: 'pj-inst' });
      var btnEscuchar = C.el('button', { type: 'button', id: 'btnEscuchar', class: 'redondo azul', title: 'Escuchar otra vez', 'aria-label': 'Escuchar la melodía otra vez', text: '▶' });
      var btnBorrar = C.el('button', { type: 'button', id: 'btnBorrarNotas', class: 'redondo rojo', title: 'Empezar de nuevo mis notas', 'aria-label': 'Borrar mis notas y volver a empezar', text: '↺' });

      M = Marco.crear(cont, ctx, {
        nivel: nivel, izquierda: selector, iconosFx: ['⭐', '✨', '🎵', '🌟'],
        alCambiarNivel: function (n) { nivel = n; reiniciar(); },
        ayuda: { lineas: ['👂 Escucha las notas.', '🎹 Toca las mismas notas, en el mismo orden.', '➕ Cada vez suena una nota más.', '🧠 Seguir pasos en orden es un algoritmo.'] },
        textoAyuda: function () {
          if (!estado) return 'Pulsa ? para ver cómo se juega.';
          if (estado.fin) return '¡Pulsa la casa para volver o la flecha para jugar otra vez!';
          if (estado.entrada) return 'Toca las teclas en el mismo orden en que sonaron. Si te pierdes, pulsa ▶ para escuchar otra vez.';
          return 'Escucha con atención las notas. ¡Después te toca a ti!';
        }
      });
      M.centro.appendChild(ranurasEl);
      M.centro.appendChild(C.el('div', { class: 'pj-escenario' }, [instHost, C.el('div', { class: 'pj-ctrl' }, [btnEscuchar, btnBorrar])]));

      /* ----- Pintado ----- */
      function pintarEstado() {
        M.cuenta(estado.sec.length + '/' + p.meta);
        M.vidas(estado.vidas, p.vidas);
        Object.keys(instrBtns).forEach(function (k) { instrBtns[k].classList.toggle('elegido', k === instrumento); });
      }
      function pintarRanuras(llenas, sonando) {
        C.limpiar(ranurasEl);
        for (var i = 0; i < estado.sec.length; i++) {
          var n = C.el('span', { class: 'ranura-nota', text: String(i + 1) });
          if (i < llenas) { n.classList.add('llena'); n.style.setProperty('--c', teclas[estado.entradaUsuario[i]].c); n.textContent = teclas[estado.entradaUsuario[i]].s; }
          if (sonando === i) { var nota = teclas[estado.sec[i]]; n.classList.add('sonando'); n.style.setProperty('--c', nota.c); n.textContent = nota.s; }
          ranurasEl.appendChild(n);
        }
      }
      function habilitar(si) {
        inst.btns.forEach(function (b) { b.disabled = !si; });
        btnEscuchar.disabled = !si; btnBorrar.disabled = !si;
        estado.entrada = si;
      }
      function despues(ms, fn) {
        var g = estado.gen;
        setTimeout(function () { if (M.vivo() && estado && g === estado.gen) fn(); }, C.t(ms));
      }

      /* ----- Sonido y destello ----- */
      var apagado = null;
      function apagarTeclas() {
        inst.btns.forEach(function (b) { b.classList.remove('activa'); });
        inst.el.classList.remove('hay-activa');
      }
      function sonar(i, forzarDestello) {
        var t = teclas[i];
        C.nota(cfg, instrumento, t.f);
        if (forzarDestello || cfg.apoyoVisual || !cfg.sonido) {
          // La nota que suena se pinta entera y las demás se apagan, para que se vea sin dudas
          clearTimeout(apagado); apagarTeclas();
          inst.btns[i].classList.add('activa'); inst.el.classList.add('hay-activa');
          apagado = setTimeout(apagarTeclas, C.t(Math.min(520, p.pausa - 90)));
        }
      }

      /* ----- Partida ----- */
      function montarInstrumento() {
        teclas = NOTAS.slice(0, p.teclas);
        C.limpiar(instHost);
        inst = construirInstrumento(instrumento, teclas, tocar);
        instHost.appendChild(inst.el);
      }
      function reiniciar() {
        p = NIVELES[nivel];
        var gen = estado ? estado.gen + 1 : 1;
        estado = { sec: [], pos: 0, vidas: p.vidas, errores: 0, entrada: false, fin: false, gen: gen, entradaUsuario: [] };
        M.preguntaActiva = false; M.cerrarCapa();
        montarInstrumento();
        estado.sec.push(C.azar(teclas.length)); estado.sec.push(C.azar(teclas.length));
        pintarEstado(); pintarRanuras(0, -1); habilitar(false);
        window.__test = { piano: { sec: function () { return estado.sec.slice(); }, estado: estado, meta: p.meta, nivel: nivel, instrumento: instrumento } };
        if (!ayudaMostrada) {
          ayudaMostrada = true;
          M.consigna('❓ ¿Cómo se juega?');
          M.mascota('normal', '¡Hola! Soy Melo. Tócame si necesitas ayuda.', 4000);
          M.ayuda(function () { if (M.vivo() && estado.gen === gen) reproducir(); });
        } else {
          reproducir();
        }
      }
      function reproducir() {
        habilitar(false); estado.pos = 0; estado.entradaUsuario = [];
        M.consigna('👂 Escucha'); M.mascota('escucha');
        pintarRanuras(0, -1);
        ctx.hablar('Escucha');
        var k = 0;
        function sig() {
          if (k >= estado.sec.length) {
            pintarRanuras(0, -1); habilitar(true);
            M.consigna('🎹 ¡Tu turno!'); M.mascota('normal');
            ctx.hablar('Tu turno');
            return;
          }
          if (cfg.apoyoVisual || !cfg.sonido) pintarRanuras(0, k);
          sonar(estado.sec[k], false); k++;
          despues(p.pausa, sig);
        }
        despues(700, sig);
      }
      function tocar(i) {
        if (!estado || !estado.entrada) return;
        sonar(i, true);
        if (i === estado.sec[estado.pos]) {
          estado.entradaUsuario.push(i); estado.pos++;
          pintarRanuras(estado.pos, -1);
          if (estado.pos === estado.sec.length) {
            habilitar(false);
            Array.prototype.forEach.call(ranurasEl.children, function (n) { n.classList.add('bien'); });
            C.sonidoOk(cfg); M.estrellitas(instHost);
            M.mascota('feliz', '¡Muy bien!', 1800);
            M.consigna('✅ ¡Muy bien!');
            if (estado.sec.length >= p.meta) { despues(1100, function () { fin(true); }); return; }
            estado.sec.push(C.azar(teclas.length));
            despues(1500, function () { pintarEstado(); reproducir(); });
          }
        } else {
          habilitar(false);
          estado.vidas--; estado.errores++; pintarEstado();
          C.sonidoError(cfg);
          instHost.classList.remove('sacudir'); void instHost.offsetWidth; instHost.classList.add('sacudir');
          if (estado.vidas <= 0) {
            M.mascota('triste', '¡Uy! Se acabaron las oportunidades.', 2500);
            M.consigna('😅 ¡Casi!');
            despues(1500, function () { fin(false); });
            return;
          }
          M.mascota('triste', 'Esa no era. ¡Escucha otra vez!', 2200);
          M.consigna('❌ Escucha otra vez');
          despues(1600, reproducir);
        }
      }

      /* ----- Final: preguntas y resultado ----- */
      function fin(llego) {
        estado.fin = true; habilitar(false);
        if (!llego) { resultado(false, 0, 0); return; }
        M.mascota('normal', '¡Lo lograste! Ahora dos preguntas.', 2500);
        M.preguntas(BANCO, 2, function (aciertos) { resultado(true, aciertos, estado.errores); });
      }
      function resultado(llego, aciertos, errores) {
        var aprobado = llego && aciertos >= 1;
        // 5 sin errores ni fallos en las preguntas; cada error de nota o pregunta fallada resta una
        var estrellas = !llego ? 0 : (aprobado ? Math.max(1, 5 - errores - (2 - aciertos)) : 1);
        M.resultado({
          aprobado: aprobado, estrellas: estrellas, onOtraVez: reiniciar,
          mensaje: aprobado ? '¡Seguiste pasos en orden: eso es un algoritmo!'
            : (llego ? 'Repasa qué es un algoritmo e inténtalo otra vez.' : 'No pasa nada. ¡Inténtalo otra vez!')
        });
        window.__test.piano.resultado = { aprobado: aprobado, estrellas: estrellas, aciertos: aciertos, errores: errores };
      }

      /* ----- Controles propios ----- */
      btnEscuchar.addEventListener('click', function () { if (estado && !estado.fin) reproducir(); });
      btnBorrar.addEventListener('click', function () {
        if (estado && estado.entrada) { estado.pos = 0; estado.entradaUsuario = []; pintarRanuras(0, -1); M.mascota('normal', 'Empieza otra vez desde la primera nota.', 2200); }
      });
      M.alTecla(function (e) {
        var n = parseInt(e.key, 10);
        if (n >= 1 && n <= teclas.length) tocar(n - 1);
      });

      reiniciar();
    }
  };
})();
