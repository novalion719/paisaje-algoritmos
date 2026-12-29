/* Actividad 4: Del árbol a la canasta (Analizar x Naturalista, optativa).
   La fruta madura ante los ojos: flor → verde → casi → lista → pasada. El niño la compara con
   la foto de la fruta lista y la toca en su punto para que caiga en la canasta. Al final, dos
   preguntas con dibujos (analizar). En fácil la fruta lista espera mucho y tiene un aro.
   Umbral: llenar la canasta y acertar al menos 1 de las 2 preguntas.
   Estrellas: 3 con 0-1 toques a destiempo, 2 con 2-3, 1 con más. */
(function () {
  'use strict';
  var C = window.Comun;

  var FRUTAS = [
    { n: 'fresa', e: '🍓', c: '#e53935' }, { n: 'banano', e: '🍌', c: '#ffd600' },
    { n: 'naranja', e: '🍊', c: '#ff8f00' }, { n: 'uva', e: '🍇', c: '#8e24aa' }
  ];
  var NIVELES = {
    1: { flor: 900, verde: 3000, casi: 2500, lista: 8000, pasada: 2500, meta: 5, aro: true },
    2: { flor: 900, verde: 2600, casi: 2200, lista: 3800, pasada: 2200, meta: 6 },
    3: { flor: 700, verde: 2000, casi: 1600, lista: 2400, pasada: 1600, meta: 8 }
  };
  var ORDEN = ['flor', 'verde', 'casi', 'lista', 'pasada'];
  var TEXTO = { flor: 'flor', verde: 'verde', casi: 'casi lista', lista: 'lista', pasada: 'pasada' };
  var AVISO = { flor: 'Todavía es una flor.', verde: 'Todavía está verde. ¡Espera!', casi: 'Casi… espera un poquito más.', pasada: '¡Uy! Ya se pasó.' };

  function dibujo(f, etapa) {
    var interior = etapa === 'flor' ? '🌸' : (etapa === 'verde' ? '' : f.e);
    return C.el('span', { class: 'hu-fruta ' + etapa, style: '--c:' + f.c, 'aria-hidden': 'true', text: interior });
  }

  window.JUEGOS.arbol = {
    pantallaCompleta: true,
    iniciar: function (cont, ctx) {
      var nivel = Marco.NIVEL_DE[ctx.config.dificultad] || 2;
      var tipos, ramas, cogidas, errores, intervalo = null, activo = false, M;

      M = Marco.crear(cont, ctx, {
        nivel: nivel, iconosFx: ['⭐', '✨', '🍓', '🌟'],
        alCambiarNivel: function (n) { nivel = n; empezar(); },
        ayuda: { lineas: ['👀 Mira la foto de la fruta lista.', '🌳 Espera a que la fruta madure.', '👆 Tócala cuando esté igual a la foto.', '🧺 Llena la canasta.'] },
        textoAyuda: function () { return 'Toca la fruta cuando se vea grande y con su color, igual que en la foto. Ni verde ni pasada.'; }
      });

      function parar() { if (intervalo) { clearInterval(intervalo); intervalo = null; } activo = false; }

      function empezar() {
        parar(); M.cerrarCapa(); M.preguntaActiva = false; M.vidas(0, 0);
        var p = NIVELES[nivel];
        tipos = C.barajar(FRUTAS).slice(0, 2); cogidas = 0; errores = 0;
        C.limpiar(M.centro); M.consigna('👆 Tócala cuando esté lista'); M.cuenta('0/' + p.meta);
        M.mascota('normal', 'Compara con la foto. ¡Espera el momento justo!', 4500);
        var canasta = C.el('div', { class: 'hu-canasta', 'aria-label': 'Canasta' }, [C.el('span', { class: 'cesta', text: '🧺' }), C.el('span', { class: 'dentro' })]);
        var foto = C.el('div', { class: 'hu-foto' }, [C.el('b', { text: '✅ Lista' })].concat(tipos.map(function (f) { return dibujo(f, 'lista'); })));
        ramas = [];
        var arboles = tipos.map(function (f) {
          var copa = C.el('div', { class: 'hu-copa' });
          for (var i = 0; i < 3; i++) {
            var rama = { f: f, etapa: 'flor', t: C.azar(2600), btn: C.el('button', { type: 'button', class: 'hu-rama', 'data-i': ramas.length }) };
            (function (rama) { rama.btn.addEventListener('click', function () { tocar(rama); }); })(rama);
            ramas.push(rama); copa.appendChild(rama.btn); pintar(rama);
          }
          return C.el('div', { class: 'hu-arbol' }, [copa, C.el('div', { class: 'hu-tronco' })]);
        });
        M.centro.appendChild(C.el('div', { class: 'con-ctrl hu-zona' }, [foto, C.el('div', { class: 'hu-huerto' }, arboles), canasta]));
        function avanzar(ms) {
          var q = NIVELES[nivel];
          ramas.forEach(function (r) {
            r.t += ms;
            if (r.t >= q[r.etapa]) { r.t = 0; r.etapa = ORDEN[(ORDEN.indexOf(r.etapa) + 1) % ORDEN.length]; pintar(r); }
          });
        }
        var prueba = { ramas: ramas, pausa: false, avanzar: avanzar, cogidas: function () { return cogidas; }, errores: function () { return errores; }, meta: p.meta, fin: false };
        window.__test = { arbol: prueba };
        activo = true;
        intervalo = setInterval(function () {
          if (!M.vivo()) { parar(); return; }
          var dlg = document.getElementById('dlgAjustes');
          if (!activo || prueba.pausa || M.capaAbierta() || (dlg && dlg.open)) return; // la ayuda detiene el tiempo
          avanzar(100);
        }, 100);

        function tocar(r) {
          if (!activo) return;
          if (r.etapa !== 'lista') {
            if (r.etapa !== 'flor') errores++;
            C.sonidoError(ctx.config); M.mascota('triste', AVISO[r.etapa], 2200);
            r.btn.classList.remove('sacudir'); void r.btn.offsetWidth; r.btn.classList.add('sacudir');
            return;
          }
          cogidas++; C.sonidoOk(ctx.config); M.mascota('feliz', '¡En su punto!', 1400);
          canasta.querySelector('.dentro').textContent += r.f.e;
          M.cuenta(cogidas + '/' + p.meta); M.estrellitas(canasta);
          r.etapa = 'flor'; r.t = 0; pintar(r);
          if (cogidas >= p.meta) { parar(); prueba.fin = true; detective(); }
        }
      }

      function pintar(r) {
        r.btn.className = 'hu-rama ' + r.etapa + (r.etapa === 'lista' && NIVELES[nivel].aro ? ' aro' : '');
        r.btn.setAttribute('aria-label', r.f.n + ' ' + TEXTO[r.etapa]);
        C.limpiar(r.btn); r.btn.appendChild(dibujo(r.f, r.etapa));
      }

      /* ----- Dos preguntas con dibujos ----- */
      function detective() {
        var f = C.elegir(tipos);
        var preguntas = C.barajar([
          { q: '¿Cuál está lista para cosechar?', ok: 'lista' },
          { q: '¿Cuál se cosechó muy pronto?', ok: 'verde' },
          { q: '¿Cuál se cosechó muy tarde?', ok: 'pasada' }
        ]).slice(0, 2);
        var i = 0, aciertos = 0;
        M.preguntaActiva = true; M.consigna('🔎 Detective de la fruta');
        function mostrar() {
          var q = preguntas[i]; var contestada = false;
          var sig = C.el('button', { type: 'button', class: 'btn-grande', id: 'btnSigPregunta', hidden: 'hidden', text: '➜' });
          var ops = C.barajar(['verde', 'lista', 'pasada']).map(function (etapa) {
            var b = C.el('button', { type: 'button', class: 'hu-opcion', 'data-ok': etapa === q.ok ? '1' : '0', 'aria-label': f.n + ' ' + TEXTO[etapa] }, [dibujo(f, etapa)]);
            b.addEventListener('click', function () {
              if (contestada) return;
              contestada = true;
              Array.prototype.forEach.call(b.parentNode.children, function (x) { if (x.getAttribute('data-ok') === '1') x.classList.add('ok'); });
              if (etapa === q.ok) { aciertos++; C.sonidoOk(ctx.config); M.mascota('feliz', '¡Muy bien!', 1500); }
              else { b.classList.add('mal'); C.sonidoError(ctx.config); M.mascota('triste', 'Esa estaba ' + TEXTO[etapa] + '.', 2200); }
              sig.hidden = false; sig.focus();
            });
            return b;
          });
          sig.addEventListener('click', function () {
            if (++i < preguntas.length) mostrar(); else { M.preguntaActiva = false; M.cerrarCapa(); terminar(aciertos); }
          });
          M.abrirCapa(C.el('div', {}, [C.el('h2', { text: q.q }), C.el('div', { class: 'fila-c' }, ops), sig]));
          ctx.hablar(q.q);
        }
        mostrar();
      }
      function terminar(aciertos) {
        var aprobado = aciertos >= 1;
        var estrellas = aprobado ? Math.max(1, 5 - errores) : 1; // 5 sin errores; cada error resta una
        M.resultado({ aprobado: aprobado, estrellas: estrellas, onOtraVez: empezar,
          mensaje: aprobado ? '¡Observaste bien y cosechaste en el momento justo!' : 'Mira de nuevo cómo cambia la fruta e inténtalo otra vez.' });
        window.__test.arbol.resultado = { aprobado: aprobado, estrellas: estrellas, aciertos: aciertos };
      }

      empezar();
    }
  };
})();
