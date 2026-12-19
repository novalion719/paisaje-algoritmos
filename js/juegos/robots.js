/* Actividad 5: Los 3 robots (Evaluar x Intrapersonal, optativa).
   Marco de pantalla completa. El niño elige una meta personal, ve a 3 robots resolver el
   mismo mapa (uno por uno), elige cuál lo hizo mejor (menos bloques) y justifica. Luego puede
   intentar superarlos y termina reflexionando sobre su meta. Niveles: tablero 6x6, 7x7 u 8x8.
   Umbral: elegir al mejor robot Y justificar bien el criterio (2 de 2).
   Estrellas: 2 si aprueba, 3 si además supera al mejor robot; 1 si acierta solo una parte. */
(function () {
  'use strict';
  var C = window.Comun;

  var NIVELES = { 1: { n: 6, ms: 420 }, 2: { n: 7, ms: 360 }, 3: { n: 8, ms: 320 } };
  var NOMBRES = ['Chispa', 'Tuerca', 'Turbo', 'Bolita', 'Lucero', 'Pixel'];
  var COLORES = ['#ef5350', '#42a5f5', '#d9a800'];
  var METAS = ['🔎 Encontrar al mejor robot', '🏆 Superar a los robots', '🧠 Usar menos bloques'];

  window.JUEGOS.robots = {
    pantallaCompleta: true,
    iniciar: function (cont, ctx) {
      var nivel = Marco.NIVEL_DE[ctx.config.dificultad] || 2;
      var p = NIVELES[nivel];
      var meta = 0, duelo, vista, elegido, criterioOk, supero, intentoReto, gen = 0, ctorReto = null, M;

      M = Marco.crear(cont, ctx, {
        nivel: nivel, iconosFx: ['⭐', '✨', '🤖', '🌟'],
        alCambiarNivel: function (n) { nivel = n; empezar(); },
        ayuda: { lineas: ['🌟 Elige tu meta.', '👀 Mira a los 3 robots, uno por uno.', '🏆 Elige al que usó menos bloques.', '💪 Intenta hacerlo mejor que ellos.'] },
        textoAyuda: function () { return 'Un algoritmo es mejor si logra lo mismo con menos bloques. Mira a cada robot y cuenta sus bloques.'; }
      });

      function empezar() {
        gen++; if (ctorReto) { ctorReto.destruir(); ctorReto = null; }
        M.cerrarCapa(); M.preguntaActiva = false; M.vidas(0, 0);
        pantallaMeta();
      }

      function chips(prog) {
        return C.el('div', { class: 'programa', role: 'list', 'aria-label': 'Algoritmo del robot' },
          prog.map(function (b, i) { return C.el('span', { class: 'chip', role: 'listitem', text: C.nombreBloque(b) }); }));
      }

      /* ----- 1. Meta personal ----- */
      function pantallaMeta() {
        C.limpiar(M.centro); M.cuenta('🤖'); M.consigna('🌟 Elige tu meta');
        M.mascota('normal', '¿Qué quieres lograr hoy?', 3500);
        var ops = METAS.map(function (t, i) {
          return C.el('button', { type: 'button', 'data-meta': i, text: t, on: { click: function () { meta = i; comenzar(); } } });
        });
        M.centro.appendChild(C.el('div', { class: 'rb-opciones' }, ops));
        window.__test = { robots: { duelo: null, vista: null, mejor: -1, supero: false } };
      }

      /* ----- 2. Ver a los robots ----- */
      function comenzar() {
        p = NIVELES[nivel];
        duelo = C.generarDuelo(p.n);
        var orden = C.barajar([0, 1, 2]); var nombres = C.barajar(NOMBRES).slice(0, 3);
        vista = orden.map(function (idx, k) {
          return { nombre: nombres[k], color: COLORES[k], prog: duelo.robots[idx].prog, tipo: duelo.robots[idx].tipo, bloques: duelo.robots[idx].prog.length };
        });
        elegido = null; criterioOk = false; supero = false; intentoReto = false;
        window.__test.robots = { duelo: duelo, vista: vista, mejor: vista.map(function (v) { return v.tipo; }).indexOf('mejor'), supero: false };
        verRobot(0);
      }

      function verRobot(k) {
        var r = vista[k]; var miGen = gen;
        C.limpiar(M.centro); M.cuenta((k + 1) + '/3'); M.consigna('👀 ' + r.nombre);
        var tab = C.tablero(duelo.mapa);
        var estado = C.el('p', { class: 'rotulo', role: 'status', text: '⏳' });
        var sig = C.el('button', { type: 'button', class: 'redondo verde', id: 'btnSigRobot', title: k < 2 ? 'Siguiente robot' : 'Elegir al mejor', 'aria-label': k < 2 ? 'Siguiente robot' : 'Elegir al mejor', text: '➜', disabled: 'disabled' });
        var otra = C.el('button', { type: 'button', class: 'redondo azul', id: 'btnOtraVezRobot', title: 'Ver otra vez', 'aria-label': 'Ver otra vez', text: '▶', disabled: 'disabled' });
        var corrida = null;
        function correr() {
          sig.disabled = true; otra.disabled = true; estado.textContent = '⏳ ' + r.nombre + ' trabaja…';
          M.mascota('escucha');
          if (corrida) corrida.cancelar();
          corrida = C.correr(tab, duelo.mapa, r.prog, {
            intervalo: p.ms,
            alFin: function () { if (!M.vivo() || miGen !== gen) return; estado.textContent = '✅ ¡Listo! Mira su algoritmo.'; sig.disabled = false; otra.disabled = false; M.mascota('normal'); }
          });
        }
        otra.addEventListener('click', correr);
        sig.addEventListener('click', function () { if (corrida) corrida.cancelar(); if (k < 2) verRobot(k + 1); else elegirMejor(); });
        var info = C.el('div', { class: 'col-programa' }, [
          C.el('div', { class: 'rb-carta', style: 'border-color:' + r.color + ';cursor:default' }, [
            C.el('span', { class: 'rb-emoji', 'aria-hidden': 'true', text: '🤖' }), C.el('span', { class: 'rb-nombre', text: r.nombre }), chips(r.prog)
          ]), estado
        ]);
        M.centro.appendChild(C.el('div', { class: 'constructor compacto' }, [C.el('div', { class: 'zona-tab' }, [tab.el]), info, C.el('div', { class: 'pj-ctrl' }, [otra, sig])]));
        ctx.hablar('Robot ' + (k + 1) + ' de 3: ' + r.nombre);
        correr();
      }

      /* ----- 3. Elegir al mejor y justificar ----- */
      function elegirMejor() {
        C.limpiar(M.centro); M.cuenta('🏆'); M.consigna('🏆 ¿Quién lo hizo mejor?');
        M.mascota('normal', 'Mira sus bloques. ¿Quién usó menos?', 4000);
        var cartas = vista.map(function (r, k) {
          var b = C.el('button', { type: 'button', class: 'rb-carta', 'data-k': k, 'data-ok': r.tipo === 'mejor' ? '1' : '0', style: 'border-color:' + r.color }, [
            C.el('span', { class: 'rb-emoji', 'aria-hidden': 'true', text: '🤖' }), C.el('span', { class: 'rb-nombre', text: r.nombre }), chips(r.prog)
          ]);
          b.addEventListener('click', function () { elegido = k; pedirCriterio(); });
          return b;
        });
        M.centro.appendChild(C.el('div', { class: 'rb-fila' }, cartas));
        ctx.hablar('¿Quién lo hizo mejor?');
      }
      function pedirCriterio() {
        var r = vista[elegido];
        M.preguntas([{
          q: '¿Por qué elegiste a ' + r.nombre + '?',
          o: ['Porque usó menos bloques para recoger todas las frutas', 'Porque caminó más rápido', 'Porque tiene el nombre más bonito'],
          e: 'Comparamos algoritmos por cuántos bloques necesitan para lograr lo mismo.'
        }], 1, function (aciertos) { criterioOk = aciertos === 1; revelar(); });
      }

      /* ----- 4. Revelar y reto ----- */
      function revelar() {
        var acierta = vista[elegido].tipo === 'mejor';
        var mejor = vista.filter(function (v) { return v.tipo === 'mejor'; })[0];
        C.limpiar(M.centro); M.cuenta('🔎'); M.consigna(acierta ? '✅ ¡Elegiste al mejor!' : '🔎 Mira los bloques');
        if (acierta) M.mascota('feliz', '¡Muy bien!', 2000); else M.mascota('normal', 'El mejor fue otro. ¡Mira cuántos bloques usó cada uno!', 4000);
        var lista = C.el('ul', { class: 'rb-resumen' }, vista.map(function (r) {
          return C.el('li', { text: '🤖 ' + r.nombre + ': ' + r.bloques + ' bloques' + (r.tipo === 'mejor' ? ' ⭐' : '') });
        }));
        var ops = C.el('div', { class: 'rb-opciones' }, [
          C.el('button', { type: 'button', id: 'btnIntentar', text: '💪 ¡Lo intento con menos de ' + mejor.bloques + '!', on: { click: reto } }),
          C.el('button', { type: 'button', id: 'btnNoIntentar', text: '👍 Creo que ya es el mejor', on: { click: reflexion } })
        ]);
        M.centro.appendChild(C.el('div', { class: 'zona' }, [C.el('div', { class: 'tarjeta-c' }, [lista]), ops]));
      }

      function reto() {
        intentoReto = true;
        var mejor = vista.filter(function (v) { return v.tipo === 'mejor'; })[0];
        C.limpiar(M.centro); M.cuenta('0'); M.consigna('💪 Menos de ' + mejor.bloques + ' bloques');
        M.mascota('normal', 'Pista: el bloque 🔁 ahorra bloques.', 4500);
        ctorReto = C.constructorRobot(ctx, duelo.mapa, {
          compacto: true, paleta: { rep: true }, intervalo: p.ms,
          alMensaje: function (t, k) { M.mascota(k === 'ok' ? 'feliz' : (k === 'error' ? 'triste' : 'normal'), t, 3000); },
          alTerminar: function (res, prog) {
            M.cuenta(String(prog.length));
            if (res.ok && prog.length < mejor.bloques) {
              supero = true; window.__test.robots.supero = true;
              M.estrellitas(ctorReto.el); M.mascota('feliz', '🏆 ¡Superaste a los robots con ' + prog.length + ' bloques!', 0);
              M.consigna('🏆 ¡Superaste a los robots!');
              btnFin.classList.add('destacado');
            } else if (res.ok) {
              M.mascota('normal', 'Lo lograste con ' + prog.length + ' bloques. El mejor usó ' + mejor.bloques + '. ¿Puedes con menos?', 4500);
            }
          }
        });
        var btnFin = C.el('button', { type: 'button', class: 'redondo verde', id: 'btnTerminarReto', title: 'Terminar el reto', 'aria-label': 'Terminar el reto', text: '✔', on: { click: reflexion } });
        ctorReto.el.querySelector('.pj-ctrl').appendChild(btnFin);
        M.centro.appendChild(ctorReto.el);
      }

      /* ----- 5. Reflexión (intrapersonal) ----- */
      function reflexion() {
        if (ctorReto) { ctorReto.destruir(); ctorReto = null; }
        C.limpiar(M.centro); M.cuenta('💭'); M.consigna('💭 ¿Lograste tu meta?');
        M.mascota('normal', 'Tu meta era: ' + METAS[meta].replace(/^\S+\s/, ''), 4500);
        var animos = [['😞', 'Aún no'], ['😐', 'Casi'], ['😊', '¡Sí!']].map(function (a, i) {
          var b = C.el('button', { type: 'button', 'data-animo': i, 'aria-label': a[1] }, [document.createTextNode(a[0]), C.el('span', { text: a[1] })]);
          b.addEventListener('click', function () { b.classList.add('ok'); setTimeout(cambio, C.t(250)); });
          return b;
        });
        M.centro.appendChild(C.el('div', { class: 'zona' }, [C.el('p', { class: 'rotulo', text: METAS[meta] }), C.el('div', { class: 'rb-animos' }, animos)]));
      }
      function cambio() {
        if (!M.vivo()) return;
        C.limpiar(M.centro); M.consigna('🔁 La próxima vez…'); M.mascota('normal', '¿Qué harías diferente?', 3500);
        var ops = ['🔍 Revisaría qué bloques se repiten', '🔢 Contaría los bloques antes de elegir', '🛤️ Probaría otro camino'].map(function (t, i) {
          return C.el('button', { type: 'button', 'data-cambio': i, text: t, on: { click: function () { this.classList.add('ok'); setTimeout(terminar, C.t(250)); } } });
        });
        M.centro.appendChild(C.el('div', { class: 'rb-opciones' }, ops));
      }

      /* ----- 6. Resultado ----- */
      function terminar() {
        if (!M.vivo()) return;
        var eligioMejor = vista[elegido].tipo === 'mejor';
        var aprobado = eligioMejor && criterioOk;
        var estrellas = aprobado ? (supero ? 3 : 2) : ((eligioMejor || criterioOk) ? 1 : 0);
        C.limpiar(M.centro); M.consigna('🎉 ¡Terminaste!'); M.cuenta('⭐');
        M.resultado({
          aprobado: aprobado, estrellas: estrellas, onOtraVez: empezar,
          mensaje: aprobado ? (supero ? '¡Evaluaste bien y superaste a los robots!' : '¡Evaluaste bien! Para la 3.ª estrella, supera al mejor robot.')
            : 'Compara con calma cuántos bloques usa cada algoritmo. ¡Inténtalo otra vez!'
        });
        window.__test.robots.resultado = { aprobado: aprobado, estrellas: estrellas, eligioMejor: eligioMejor, criterioOk: criterioOk, supero: supero, intentoReto: intentoReto };
      }

      empezar();
    }
  };
})();
