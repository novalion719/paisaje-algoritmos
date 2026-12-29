/* Actividad 5: Los 3 robots (Evaluar x Intrapersonal, optativa).
   Los 3 robots salen a la vez del mismo punto, recogen la fruta y van a la casita, dejando
   un rastro de color. El niño toca al que hizo el camino más corto (3 mapas). Al final puede
   dibujar un camino aún mejor y dice cómo le fue.
   Umbral: elegir bien en al menos 2 de los 3 mapas. Estrellas = aciertos (+1 si supera al mejor, máx. 3). */
(function () {
  'use strict';
  var C = window.Comun;

  var NIVELES = { 1: { n: 5, rocas: 3, ms: 430 }, 2: { n: 6, rocas: 5, ms: 370 }, 3: { n: 7, rocas: 7, ms: 310 } };
  var ROBOTS = [{ n: 'Rojo', c: '#e53935' }, { n: 'Azul', c: '#1e6fe0' }, { n: 'Amarillo', c: '#e8a200' }];
  var RONDAS = 3;

  function k(p) { return p[0] + ',' + p[1]; }
  function igual(a, b) { return a[0] === b[0] && a[1] === b[1]; }
  // Camino más corto entre dos casillas (lista de casillas, incluidas la primera y la última)
  function camino(n, rocas, a, b) {
    var previo = {}; previo[k(a)] = null; var cola = [a];
    for (var h = 0; h < cola.length; h++) {
      var p = cola[h];
      if (igual(p, b)) { var out = []; while (p) { out.unshift(p); p = previo[k(p)]; } return out; }
      C.barajar([[-1, 0], [1, 0], [0, -1], [0, 1]]).forEach(function (d) {
        var q = [p[0] + d[0], p[1] + d[1]];
        if (q[0] < 0 || q[1] < 0 || q[0] >= n || q[1] >= n || rocas[k(q)] || (k(q) in previo)) return;
        previo[k(q)] = p; cola.push(q);
      });
    }
    return null;
  }
  function unir() { var t = []; for (var i = 0; i < arguments.length; i++) { if (!arguments[i]) return null; t = t.concat(i ? arguments[i].slice(1) : arguments[i]); } return t; }

  function sinRepetir(ruta) { var v = {}; return ruta.every(function (p) { if (v[k(p)]) return false; v[k(p)] = 1; return true; }); }

  // Tres rutas de longitudes distintas. La mejor NO es la óptima: siempre se puede mejorar (+2 pasos).
  function generar(n, nRocas) {
    for (var intento = 0; intento < 1500; intento++) {
      var celdas = [];
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) celdas.push([r, c]);
      celdas = C.barajar(celdas);
      var inicio = celdas[0], fruta = celdas[1], casa = celdas[2];
      var rocas = {}; celdas.slice(3, 3 + nRocas).forEach(function (p) { rocas[k(p)] = 1; });
      var optima = unir(camino(n, rocas, inicio, fruta), camino(n, rocas, fruta, casa));
      if (!optima || optima.length < 5 || !sinRepetir(optima)) continue;
      var min = optima.length - 1;
      var porLargo = {};
      celdas.slice(3 + nRocas).forEach(function (w) {
        [unir(camino(n, rocas, inicio, w), camino(n, rocas, w, fruta), camino(n, rocas, fruta, casa)),
         unir(camino(n, rocas, inicio, fruta), camino(n, rocas, fruta, w), camino(n, rocas, w, casa))].forEach(function (ruta) {
          if (ruta && sinRepetir(ruta)) { var l = ruta.length - 1; (porLargo[l] = porLargo[l] || []).push(ruta); }
        });
      });
      var largos = Object.keys(porLargo).map(Number).sort(function (a, b) { return a - b; });
      var l1 = largos.filter(function (l) { return l >= min + 2; })[0];
      var l2 = largos.filter(function (l) { return l >= l1 + 2; })[0];
      var l3 = largos.filter(function (l) { return l >= l2 + 2; })[0];
      if (l3 === undefined) continue;
      return { n: n, rocas: rocas, inicio: inicio, fruta: fruta, casa: casa, optimo: min, optima: optima,
        rutas: [C.elegir(porLargo[l1]), C.elegir(porLargo[l2]), C.elegir(porLargo[l3])] };
    }
    return null;
  }

  // Tablero con una capa dibujable por encima para los rastros
  function tablero(d, alTocar) {
    var NS = 'http://www.w3.org/2000/svg';
    var cont = C.el('div', { class: 'rt', style: 'grid-template-columns:repeat(' + d.n + ',1fr)' });
    var celdas = {};
    for (var r = 0; r < d.n; r++) for (var c = 0; c < d.n; c++) {
      (function (p) {
        var kk = k(p);
        var el = C.el(alTocar ? 'button' : 'div', { class: 'rt-celda', 'data-k': kk });
        if (d.rocas[kk]) el.textContent = '🪨';
        if (alTocar) { el.type = 'button'; el.setAttribute('aria-label', 'Casilla fila ' + (p[0] + 1) + ', columna ' + (p[1] + 1)); el.addEventListener('click', function () { alTocar(p); }); }
        celdas[kk] = el; cont.appendChild(el);
      })([r, c]);
    }
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + d.n + ' ' + d.n); svg.setAttribute('class', 'rt-rastros'); svg.setAttribute('aria-hidden', 'true');
    cont.appendChild(svg);
    // La casita va en la esquina de su casilla, por encima de los robots, para que no la tapen al llegar.
    celdas[k(d.casa)].classList.add('es-casa');
    function marca(p, dibujo, clase, dx, dy) {
      cont.appendChild(C.el('span', { class: 'rt-marca ' + clase, 'aria-hidden': 'true', text: dibujo, style: 'left:' + ((p[1] + dx) / d.n * 100) + '%;top:' + ((p[0] + dy) / d.n * 100) + '%' }));
    }
    marca(d.casa, '🏠', 'casa', 0.72, 0.28); marca(d.fruta, '🍎', 'fruta', 0.5, 0.5);
    return {
      el: cont, celdas: celdas,
      linea: function (color, ancho) {
        var l = document.createElementNS(NS, 'polyline');
        l.setAttribute('fill', 'none'); l.setAttribute('stroke', color); l.setAttribute('stroke-width', ancho);
        l.setAttribute('stroke-linecap', 'round'); l.setAttribute('stroke-linejoin', 'round');
        svg.appendChild(l); return l;
      },
      puntos: function (linea, ruta, desvio) { linea.setAttribute('points', ruta.map(function (p) { return (p[1] + 0.5 + desvio) + ',' + (p[0] + 0.5 + desvio); }).join(' ')); },
      ficha: function (color) { var f = C.el('span', { class: 'rt-robot', style: 'border-color:' + color + ';width:' + (66 / d.n) + '%;height:' + (66 / d.n) + '%', text: '🤖' }); cont.appendChild(f); return f; },
      mover: function (f, p, desvio) { f.style.left = ((p[1] + 0.5 + desvio) / d.n * 100) + '%'; f.style.top = ((p[0] + 0.5 + desvio) / d.n * 100) + '%'; }
    };
  }

  window.JUEGOS.robots = {
    pantallaCompleta: true,
    iniciar: function (cont, ctx) {
      var nivel = Marco.NIVEL_DE[ctx.config.dificultad] || 2;
      var gen = 0, ronda, aciertos, supero, mapa, vista, M, reloj;

      M = Marco.crear(cont, ctx, {
        nivel: nivel, iconosFx: ['⭐', '✨', '🤖', '🌟'],
        alCambiarNivel: function (n) { nivel = n; empezar(); },
        ayuda: { lineas: ['🤖 Mira a los 3 robots.', '👣 Cada uno deja su camino de color.', '🏆 Toca al del camino más corto.', '✏️ Al final, dibuja uno mejor.'] },
        textoAyuda: function () { return 'El mejor robot es el que da menos pasos para llevar la fruta a la casita. Tócalo.'; }
      });

      function empezar() {
        gen++; clearTimeout(reloj); ronda = 0; aciertos = 0; supero = false; M.cerrarCapa(); M.vidas(0, 0);
        verRonda();
      }

      function verRonda() {
        var p = NIVELES[nivel]; var miGen = ++gen; clearTimeout(reloj);
        mapa = generar(p.n, p.rocas);
        var orden = C.barajar([0, 1, 2]);
        vista = ROBOTS.map(function (r, i) { return { n: r.n, c: r.c, ruta: mapa.rutas[orden[i]], pasos: mapa.rutas[orden[i]].length - 1, mejor: orden[i] === 0 }; });
        C.limpiar(M.centro); M.cuenta((ronda + 1) + '/' + RONDAS); M.consigna('👀 ¿Quién va por el camino más corto?'); M.mascota('escucha');
        var T = tablero(mapa);
        var desvios = [-0.17, 0, 0.17];
        var lineas = vista.map(function (v, i) { return T.linea(v.c, 0.13); });
        var fichas = vista.map(function (v) { return T.ficha(v.c); });
        var botones = vista.map(function (v, i) {
          var b = C.el('button', { type: 'button', class: 'rt-elegir', 'data-robot': i, 'data-ok': v.mejor ? '1' : '0', style: '--c:' + v.c, disabled: 'disabled', 'aria-label': 'Robot ' + v.n }, [
            C.el('span', { class: 'e', text: '🤖' }), C.el('span', { class: 'n', text: v.n }), C.el('span', { class: 'pasos' })
          ]);
          b.addEventListener('click', function () { elegir(i); });
          return b;
        });
        var btnVer = C.el('button', { type: 'button', class: 'redondo azul', id: 'btnOtraVezRobot', title: 'Ver otra vez', 'aria-label': 'Ver otra vez', text: '▶', disabled: 'disabled', on: { click: function () { correr(); } } });
        var btnSig = C.el('button', { type: 'button', class: 'redondo verde', id: 'btnSigRobot', title: 'Seguir', 'aria-label': 'Seguir', text: '➜', hidden: 'hidden' });
        var elegido = false;
        M.centro.appendChild(C.el('div', { class: 'con-ctrl rt-zona' }, [
          T.el, C.el('div', { class: 'rt-lista' }, botones), C.el('div', { class: 'pj-ctrl' }, [btnVer, btnSig])
        ]));

        function pintar(t) {
          vista.forEach(function (v, i) {
            var hasta = Math.min(t, v.ruta.length - 1);
            T.puntos(lineas[i], v.ruta.slice(0, hasta + 1), desvios[i]); T.mover(fichas[i], v.ruta[hasta], desvios[i]);
          });
        }
        function correr() {
          clearTimeout(reloj); btnVer.disabled = true;
          if (!elegido) botones.forEach(function (b) { b.disabled = true; });
          var t = 0; var max = Math.max.apply(null, vista.map(function (v) { return v.pasos; }));
          function paso() {
            if (miGen !== gen || !M.vivo()) return;
            pintar(t);
            if (t++ < max) { reloj = setTimeout(paso, C.t(p.ms)); return; }
            btnVer.disabled = false;
            if (!elegido) { botones.forEach(function (b) { b.disabled = false; }); M.mascota('normal', 'Toca al robot que dio menos pasos.', 3500); }
          }
          paso();
        }
        function elegir(i) {
          if (elegido) return;
          elegido = true;
          var bien = vista[i].mejor;
          if (bien) aciertos++;
          botones.forEach(function (b, j) {
            b.disabled = true; b.classList.add(vista[j].mejor ? 'ok' : 'no');
            b.querySelector('.pasos').textContent = '👣 ' + vista[j].pasos + (vista[j].mejor ? ' ⭐' : '');
            lineas[j].setAttribute('opacity', vista[j].mejor ? '1' : '0.28'); lineas[j].setAttribute('stroke-width', vista[j].mejor ? '0.24' : '0.1');
          });
          if (bien) { C.sonidoOk(ctx.config); M.estrellitas(botones[i]); M.mascota('feliz', '¡Sí! Dio menos pasos.', 2500); }
          else { C.sonidoError(ctx.config); M.mascota('triste', 'El más corto era el ' + vista.filter(function (v) { return v.mejor; })[0].n + '.', 3500); }
          btnSig.hidden = false; btnSig.focus();
        }
        btnSig.addEventListener('click', function () { clearTimeout(reloj); ronda++; if (ronda < RONDAS) verRonda(); else reto(); });
        window.__test = { robots: { mapa: mapa, vista: vista, ronda: ronda, aciertos: function () { return aciertos; } } };
        ctx.hablar('¿Quién va por el camino más corto?');
        correr();
      }

      /* ----- Reto: dibujar un camino mejor tocando casillas ----- */
      function reto() {
        gen++; var mejor = vista.filter(function (v) { return v.mejor; })[0];
        var ruta = [mapa.inicio]; var conFruta = false;
        C.limpiar(M.centro); M.cuenta('✏️'); M.consigna('✏️ Menos de ' + mejor.pasos + ' pasos');
        M.mascota('normal', 'Toca casillas vecinas: recoge la fruta y llega a la casita.', 6000);
        var T = tablero(mapa, tocar);
        var linea = T.linea('#ffffff', 0.22); var ficha = T.ficha('#ffffff');
        var cuenta = C.el('p', { class: 'rt-pasos', role: 'status' });
        function boton(id, clase, icono, titulo, fn) { return C.el('button', { type: 'button', id: id, class: 'redondo ' + clase, title: titulo, 'aria-label': titulo, text: icono, on: { click: fn } }); }
        var btnFin = boton('btnTerminarReto', 'verde', '✔', 'Terminar', carita);
        function pintar() {
          T.puntos(linea, ruta, 0); T.mover(ficha, ruta[ruta.length - 1], 0);
          conFruta = ruta.some(function (p) { return igual(p, mapa.fruta); });
          cuenta.textContent = '👣 ' + (ruta.length - 1) + (conFruta ? '  🍎' : '');
        }
        function tocar(p) {
          var u = ruta[ruta.length - 1];
          if (mapa.rocas[k(p)] || Math.abs(p[0] - u[0]) + Math.abs(p[1] - u[1]) !== 1) return;
          if (igual(u, mapa.casa) && conFruta) return; // ya llegó
          ruta.push(p); pintar();
          if (igual(p, mapa.casa) && conFruta) {
            if (ruta.length - 1 < mejor.pasos) { supero = true; C.sonidoOk(ctx.config); M.estrellitas(T.el); M.mascota('feliz', '¡Tu camino es mejor que el de los robots!', 0); btnFin.classList.add('destacado'); }
            else { C.sonidoError(ctx.config); M.mascota('triste', 'Llegaste, pero con ' + (ruta.length - 1) + ' pasos. Borra e intenta otro.', 4500); }
          }
        }
        M.centro.appendChild(C.el('div', { class: 'con-ctrl rt-zona' }, [
          T.el, cuenta,
          C.el('div', { class: 'pj-ctrl' }, [
            boton('btnQuitar', 'naranja', '↩', 'Quitar el último paso', function () { if (ruta.length > 1) { ruta.pop(); pintar(); } }),
            boton('btnBorrar', 'rojo', '🗑', 'Borrar el camino', function () { ruta = [mapa.inicio]; pintar(); }),
            btnFin
          ])
        ]));
        pintar();
        window.__test.robots.reto = { ruta: function () { return ruta.slice(); }, optima: mapa.optima, mejor: mejor.pasos, supero: function () { return supero; } };
        ctx.hablar('Ahora tú. Dibuja un camino mejor que el de los robots.');
      }

      /* ----- Cómo me fue (intrapersonal) ----- */
      function carita() {
        C.limpiar(M.centro); M.cuenta('💭'); M.consigna('💭 ¿Cómo te fue?'); M.mascota('normal', 'Toca la carita que muestra cómo te sentiste.', 4000);
        var caras = [['😊', 'Fácil'], ['😐', 'Más o menos'], ['😞', 'Difícil']].map(function (a, i) {
          return C.el('button', { type: 'button', 'data-animo': i, 'aria-label': a[1], on: { click: fin } }, [document.createTextNode(a[0]), C.el('span', { text: a[1] })]);
        });
        M.centro.appendChild(C.el('div', { class: 'rb-animos' }, caras));
      }
      function fin() {
        var aprobado = aciertos >= 2;
        // 1 por aprobar + 1 por cada camino bien elegido (hasta 3) + 1 por superar a los robots
        var estrellas = Math.min(5, (aprobado ? 1 : 0) + aciertos + (supero ? 1 : 0));
        C.limpiar(M.centro); M.consigna('🎉 ¡Terminaste!'); M.cuenta('⭐');
        M.resultado({ aprobado: aprobado, estrellas: estrellas, onOtraVez: empezar,
          mensaje: aprobado ? '¡Elegiste bien los caminos más cortos!' : 'Cuenta los pasos de cada color e inténtalo otra vez.' });
        window.__test.robots.resultado = { aprobado: aprobado, estrellas: estrellas, aciertos: aciertos, supero: supero };
      }

      empezar();
    }
  };
  window.JUEGOS.robots.generar = generar; // usado por las pruebas
})();
