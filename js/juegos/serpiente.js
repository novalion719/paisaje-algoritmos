/* Juego secreto del nivel Algoritmos: la serpiente que recoge fruta. Solo por diversión:
   no puntúa ni cuenta como actividad. Flechas, teclado o deslizando el dedo. */
(function () {
  'use strict';
  var C = window.Comun;
  var W = 13, H = 9;
  var VEL = { 1: 300, 2: 220, 3: 160 };
  var DIR = { arriba: [0, -1], abajo: [0, 1], izquierda: [-1, 0], derecha: [1, 0] };
  var CLAVE = 'algoritmos_serpiente_record';

  window.JUEGOS.serpiente = {
    pantallaCompleta: true,
    iniciar: function (cont, ctx) {
      var nivel = Marco.NIVEL_DE[ctx.config.dificultad] || 2;
      var s, dir, sig, fruta, puntos, reloj = null, fin, celdas = [], M;
      var record = 0; try { record = parseInt(localStorage.getItem(CLAVE), 10) || 0; } catch (e) { /* sin guardado */ }

      M = Marco.crear(cont, ctx, {
        nivel: nivel, iconosFx: ['🍎', '🍓', '⭐'],
        alCambiarNivel: function (n) { nivel = n; empezar(); },
        ayuda: { lineas: ['🐍 Mueve la serpiente con las flechas.', '🍓 Come toda la fruta que puedas.', '🧱 No choques con las paredes.', '➰ Ni con tu propia cola.'] },
        textoAyuda: function () { return 'Usa las flechas o desliza el dedo. ¡Es solo para divertirte!'; }
      });

      function parar() { if (reloj) { clearInterval(reloj); reloj = null; } }
      function pintar() {
        celdas.forEach(function (c, i) { c.className = 'sn-celda' + (i % 2 ? ' par' : ''); c.textContent = ''; });
        s.forEach(function (p, i) { celdas[p[1] * W + p[0]].className = 'sn-celda ' + (i ? 'cuerpo' : 'cabeza'); });
        celdas[fruta[1] * W + fruta[0]].textContent = fruta[2];
      }
      function ponerFruta() {
        var libres = [];
        for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) if (!s.some(function (p) { return p[0] === x && p[1] === y; })) libres.push([x, y]);
        var p = C.elegir(libres); fruta = [p[0], p[1], C.elegir(['🍓', '🍎', '🍊', '🍌', '🍇'])];
      }
      function paso() {
        if (fin) return;
        dir = sig;
        var cab = [s[0][0] + DIR[dir][0], s[0][1] + DIR[dir][1]];
        var come = cab[0] === fruta[0] && cab[1] === fruta[1];
        var choca = cab[0] < 0 || cab[1] < 0 || cab[0] >= W || cab[1] >= H ||
          s.slice(0, come ? s.length : s.length - 1).some(function (p) { return p[0] === cab[0] && p[1] === cab[1]; });
        if (choca) return terminar();
        s.unshift(cab);
        if (come) { puntos++; M.cuenta('🍓 ' + puntos); C.sonidoOk(ctx.config); ponerFruta(); } else s.pop();
        pintar();
      }
      function girar(d) {
        if (fin || !DIR[d]) return;
        if (DIR[d][0] === -DIR[dir][0] && DIR[d][1] === -DIR[dir][1]) return; // no puede volverse sobre sí misma
        sig = d;
        if (!reloj) { // empieza con la primera flecha
          reloj = setInterval(function () {
            if (!M.vivo()) { parar(); return; }
            var dlg = document.getElementById('dlgAjustes');
            if (window.__test && window.__test.serpiente && window.__test.serpiente.manual) return;
            if (!M.capaAbierta() && !(dlg && dlg.open)) paso();
          }, VEL[nivel]);
        }
      }
      function terminar() {
        fin = true; parar(); C.sonidoError(ctx.config);
        if (puntos > record) { record = puntos; try { localStorage.setItem(CLAVE, String(record)); } catch (e) { /* sin guardado */ } }
        M.mascota('normal', '¡Buen intento!', 0);
        M.abrirCapa(C.el('div', { class: 'resultado' }, [
          C.el('h2', { text: '🐍 ¡Buen intento!' }),
          C.el('p', { class: 'estrellas-grandes', text: '🍓 ' + puntos }),
          C.el('p', { class: 'rotulo', text: 'Tu récord: ' + record }),
          C.el('div', { class: 'acciones' }, [
            C.el('button', { type: 'button', id: 'btnOtraVez', class: 'accion-icono', on: { click: function () { M.ocultarBurbuja(); empezar(); } } }, [C.el('span', { class: 'redondo azul', text: '↺' }), C.el('span', { text: 'Otra vez' })]),
            C.el('button', { type: 'button', id: 'btnVolver', class: 'accion-icono', on: { click: function () { parar(); M.salir(); } } }, [C.el('span', { class: 'redondo turquesa', text: '🏠' }), C.el('span', { text: 'Ciudad' })])
          ])
        ]));
      }
      function empezar() {
        parar(); M.cerrarCapa(); M.vidas(0, 0);
        s = [[4, 4], [3, 4], [2, 4]]; dir = sig = 'derecha'; puntos = 0; fin = false; ponerFruta();
        M.consigna('🐍 Juego secreto: toca una flecha'); M.cuenta('🍓 0'); M.mascota('feliz', '¡Lo descubriste! A divertirse.', 3000);
        pintar();
        window.__test = { serpiente: { manual: false, paso: paso, girar: girar, puntos: function () { return puntos; }, cuerpo: function () { return s; }, fruta: function () { return fruta; }, ponFruta: function (x, y) { fruta = [x, y, '🍓']; pintar(); } } };
      }

      var tablero = C.el('div', { class: 'sn-tablero', role: 'img', 'aria-label': 'Tablero del juego de la serpiente' });
      for (var i = 0; i < W * H; i++) { var c = C.el('div', { class: 'sn-celda' }); celdas.push(c); tablero.appendChild(c); }
      var toque = null;
      tablero.addEventListener('pointerdown', function (e) { toque = [e.clientX, e.clientY]; });
      tablero.addEventListener('pointerup', function (e) {
        if (!toque) return;
        var dx = e.clientX - toque[0], dy = e.clientY - toque[1]; toque = null;
        if (Math.abs(dx) + Math.abs(dy) < 20) return;
        girar(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'derecha' : 'izquierda') : (dy > 0 ? 'abajo' : 'arriba'));
      });
      var flechas = C.el('div', { class: 'sn-flechas' }, [['arriba', '⬆️', 'a'], ['izquierda', '⬅️', 'i'], ['abajo', '⬇️', 'b'], ['derecha', '➡️', 'd']].map(function (f) {
        return C.el('button', { type: 'button', 'data-dir': f[0], 'aria-label': f[0], style: 'grid-area:' + f[2], text: f[1], on: { click: function () { girar(f[0]); } } });
      }));
      M.centro.appendChild(C.el('div', { class: 'sn-zona' }, [tablero, flechas]));
      M.alTecla(function (e) {
        var d = { ArrowUp: 'arriba', ArrowDown: 'abajo', ArrowLeft: 'izquierda', ArrowRight: 'derecha' }[e.key];
        if (d) { e.preventDefault(); girar(d); }
      });
      empezar();
    }
  };
})();
