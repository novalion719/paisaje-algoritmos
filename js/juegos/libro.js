/* Actividad 6: Mi libro de pasos (Crear x Lingüística, voluntaria).
   Sin teclear: en cada página el niño toca una ACCIÓN y una COSA y se forma la frase
   («Primero: echar tierra»). Él decide qué pasos pone y en qué orden. Al revisar, cada página
   debe tener sentido, no repetirse y estar en un orden posible. Al final el libro se lee.
   Niveles: 3, 4 o 5 páginas. Umbral: todas las páginas correctas.
   Estrellas: 3 al primer intento, 2 al segundo, 1 después. */
(function () {
  'use strict';
  var C = window.Comun;

  // pasos en un orden válido: [acción, dibujo, cosa, dibujo]
  var TEMAS = [
    { id: 'planta', titulo: 'Sembrar una planta', e: '🌱', pasos: [
      ['Echar', '🫳', 'tierra', '🟫'], ['Poner', '👌', 'la semilla', '🌰'], ['Echar', '🫳', 'agua', '💧'], ['Buscar', '🔎', 'el sol', '☀️'], ['Mirar', '👀', 'la planta', '🌱']],
      extraA: [['Comer', '😋']], extraO: [['los zapatos', '👟']] },
    { id: 'jugo', titulo: 'Hacer un jugo', e: '🍊', pasos: [
      ['Lavar', '🚿', 'las naranjas', '🍊'], ['Partir', '🔪', 'las naranjas', '🍊'], ['Exprimir', '✊', 'las naranjas', '🍊'], ['Servir', '🫗', 'el jugo', '🧃'], ['Tomar', '🥤', 'el jugo', '🧃']],
      extraA: [['Peinar', '💇']], extraO: [['la almohada', '🛏️']] },
    { id: 'dientes', titulo: 'Lavarme los dientes', e: '🪥', pasos: [
      ['Tomar', '✋', 'el cepillo', '🪥'], ['Poner', '👌', 'la crema', '🧴'], ['Cepillar', '🪥', 'los dientes', '🦷'], ['Enjuagar', '💦', 'la boca', '👄'], ['Guardar', '📦', 'el cepillo', '🪥']],
      extraA: [['Patear', '🦵']], extraO: [['la pelota', '⚽']] },
    { id: 'sandwich', titulo: 'Hacer un sándwich', e: '🥪', pasos: [
      ['Poner', '👌', 'el pan', '🍞'], ['Poner', '👌', 'el queso', '🧀'], ['Poner', '👌', 'la lechuga', '🥬'], ['Tapar', '🫓', 'el sándwich', '🥪'], ['Comer', '😋', 'el sándwich', '🥪']],
      extraA: [['Regar', '🚿']], extraO: [['las medias', '🧦']] },
    { id: 'perro', titulo: 'Bañar a un perro', e: '🐶', pasos: [
      ['Mojar', '🚿', 'el perro', '🐶'], ['Poner', '👌', 'el jabón', '🧼'], ['Frotar', '🫧', 'el perro', '🐶'], ['Enjuagar', '💦', 'el perro', '🐶'], ['Secar', '🧺', 'el perro', '🐶']],
      extraA: [['Cocinar', '🍳']], extraO: [['el libro', '📘']] }
  ];
  var NIVELES = { 1: 3, 2: 4, 3: 5 };

  function unicos(lista) { var v = {}; return lista.filter(function (x) { if (v[x[0]]) return false; v[x[0]] = 1; return true; }); }
  function conector(i, n) { return i === 0 ? 'Primero' : (i === n - 1 ? 'Finalmente' : (i % 2 ? 'Luego' : 'Después')); }

  // Devuelve, por página, si es correcta: existe el paso, no se repite y va después del anterior.
  function revisar(tema, paginas) {
    var ultimo = -1; var usados = {};
    return paginas.map(function (p) {
      if (!p.a || !p.o) return false;
      var idx = -1;
      tema.pasos.forEach(function (x, i) { if (x[0] === p.a[0] && x[2] === p.o[0] && idx === -1) idx = i; });
      if (idx === -1 || usados[idx]) return false;
      usados[idx] = 1;
      if (idx < ultimo) return false;
      ultimo = idx; return true;
    });
  }

  window.JUEGOS.libro = {
    pantallaCompleta: true,
    revisar: revisar, TEMAS: TEMAS, // usados por las pruebas
    iniciar: function (cont, ctx) {
      var nivel = Marco.NIVEL_DE[ctx.config.dificultad] || 2;
      var tema = null, paginas = [], actual = 0, intentos = 0, marcas = null, gen = 0, M;

      M = Marco.crear(cont, ctx, {
        nivel: nivel, iconosFx: ['⭐', '✨', '📖', '🌟'],
        alCambiarNivel: function (n) { nivel = n; if (tema) comenzar(tema); },
        ayuda: { lineas: ['🎯 Elige de qué será tu libro.', '👆 En cada hoja toca una acción y una cosa.', '➜ Pasa a la hoja siguiente.', '✔ Revisa y lee tu libro.'] },
        textoAyuda: function () { return tema ? 'Toca un dibujo de arriba y uno de abajo para formar el paso. Piensa qué va primero.' : 'Toca el dibujo del libro que quieres hacer.'; }
      });

      function elegirTema() {
        gen++; tema = null; M.cerrarCapa(); M.vidas(0, 0);
        C.limpiar(M.centro); M.cuenta('📖'); M.consigna('📖 ¿De qué será tu libro?'); M.mascota('normal', 'Toca un dibujo.', 3000);
        M.centro.appendChild(C.el('div', { class: 'lb-metas' }, TEMAS.map(function (t) {
          return C.el('button', { type: 'button', class: 'lb-meta', 'data-meta': t.id, on: { click: function () { comenzar(t); } } },
            [C.el('span', { class: 'e', 'aria-hidden': 'true', text: t.e }), C.el('span', { text: t.titulo })]);
        })));
        window.__test = { libro: { tema: null, paginas: null } };
      }

      function comenzar(t) {
        gen++; tema = t; actual = 0; intentos = 0; marcas = null; M.cerrarCapa();
        paginas = []; for (var i = 0; i < NIVELES[nivel]; i++) paginas.push({ a: null, o: null });
        var acciones = C.barajar(unicos(tema.pasos.map(function (x) { return [x[0], x[1]]; }).concat(tema.extraA)));
        var cosas = C.barajar(unicos(tema.pasos.map(function (x) { return [x[2], x[3]]; }).concat(tema.extraO)));
        C.limpiar(M.centro); M.consigna('📖 ' + tema.titulo);
        M.mascota('normal', 'Toca una acción y luego una cosa.', 3500);
        var tira = C.el('div', { class: 'lb-tira' }); var hoja = C.el('div', { class: 'lb-hoja' });
        function cartas(lista, clave) {
          return C.el('div', { class: 'fila-c lb-' + clave }, lista.map(function (x) {
            return C.el('button', { type: 'button', class: 'lb-carta', 'data-v': x[0], on: { click: function () { poner(clave, x); } } },
              [C.el('span', { class: 'e', 'aria-hidden': 'true', text: x[1] }), C.el('span', { text: x[0] })]);
          }));
        }
        function redondo(id, clase, icono, titulo, fn) { return C.el('button', { type: 'button', id: id, class: 'redondo ' + clase, title: titulo, 'aria-label': titulo, text: icono, on: { click: fn } }); }
        var btnAnt = redondo('btnAnterior', 'naranja', '‹', 'Hoja anterior', function () { if (actual > 0) { actual--; pintar(); } });
        var btnSig = redondo('btnSiguiente', 'turquesa', '➜', 'Hoja siguiente', function () { if (actual < paginas.length - 1) { actual++; pintar(); } });
        var btnRev = redondo('btnRevisar', 'verde', '✔', 'Revisar mi libro', revisarAhora);
        var btnOtro = redondo('btnOtraMeta', 'gris', '📚', 'Elegir otro libro', elegirTema);

        function pintar() {
          var p = paginas[actual];
          M.cuenta((actual + 1) + '/' + paginas.length);
          C.limpiar(hoja);
          hoja.appendChild(C.el('b', { class: 'con', text: conector(actual, paginas.length) }));
          hoja.appendChild(C.el('span', { class: 'dib', text: (p.a ? p.a[1] : '❔') + ' ' + (p.o ? p.o[1] : '❔') }));
          hoja.appendChild(C.el('span', { class: 'frase', text: (p.a ? p.a[0] : '…') + ' ' + (p.o ? p.o[0] : '…') }));
          C.limpiar(tira);
          paginas.forEach(function (q, i) {
            tira.appendChild(C.el('button', {
              type: 'button', class: 'lb-mini' + (i === actual ? ' actual' : '') + (marcas ? (marcas[i] ? ' bien' : ' mal') : ''), 'data-i': i, 'aria-label': 'Hoja ' + (i + 1),
              text: q.a && q.o ? q.a[1] + q.o[1] : String(i + 1), on: { click: function () { actual = i; pintar(); } }
            }));
          });
          btnAnt.disabled = actual === 0; btnSig.disabled = actual === paginas.length - 1;
          btnRev.disabled = paginas.some(function (q) { return !q.a || !q.o; });
          btnRev.classList.toggle('destacado', !btnRev.disabled);
        }
        function poner(clave, x) {
          var miGen = gen; var p = paginas[actual];
          p[clave === 'acciones' ? 'a' : 'o'] = x; marcas = null; pintar();
          ctx.hablar(x[0]);
          if (p.a && p.o) {
            var de = actual;
            setTimeout(function () {
              if (!M.vivo() || miGen !== gen || actual !== de) return;
              var libre = paginas.findIndex(function (q) { return !q.a || !q.o; });
              if (libre !== -1) { actual = libre; pintar(); }
            }, C.t(900));
          }
        }
        function revisarAhora() {
          intentos++; marcas = revisar(tema, paginas);
          if (marcas.every(Boolean)) { pintar(); leer(); return; }
          actual = marcas.indexOf(false); pintar(); C.sonidoError(ctx.config);
          M.mascota('triste', 'Mira la hoja roja: ¿tiene sentido y va en su momento?', 4500);
        }
        M.centro.appendChild(C.el('div', { class: 'con-ctrl' }, [
          C.el('div', { class: 'crece' }, [C.el('div', { class: 'zona' }, [tira, cartas(acciones, 'acciones'), hoja, cartas(cosas, 'cosas')])]),
          C.el('div', { class: 'pj-ctrl lb-ctrl' }, [btnAnt, btnSig, btnOtro, btnRev])
        ]));
        pintar();
        window.__test = { libro: { tema: tema, paginas: function () { return paginas; }, intentos: function () { return intentos; } } };
      }

      /* ----- Leer el libro, hoja por hoja ----- */
      function leer() {
        var i = 0; var n = paginas.length; C.sonidoOk(ctx.config); M.mascota('feliz', '¡Tu libro tiene sentido! Vamos a leerlo.', 3000);
        function pagina() {
          var p = paginas[i]; var frase = conector(i, n) + ': ' + p.a[0].toLowerCase() + ' ' + p.o[0] + '.';
          M.abrirCapa(C.el('div', { class: 'lb-leer' }, [
            C.el('h2', { text: tema.e + ' ' + tema.titulo }),
            C.el('p', { class: 'dib', text: p.a[1] + ' ' + p.o[1] }),
            C.el('p', { class: 'frase', text: frase }),
            C.el('button', { type: 'button', class: 'btn-grande', id: 'btnPasar', text: i < n - 1 ? 'Pasar hoja ➜' : 'Fin ✔', on: { click: function () { if (++i < n) pagina(); else fin(); } } })
          ]));
          ctx.hablar(frase, true);
        }
        pagina();
      }
      function fin() {
        var estrellas = Math.max(1, 6 - intentos); // 5 a la primera; cada intento de más resta una
        M.resultado({ aprobado: true, estrellas: estrellas, onOtraVez: elegirTema, mensaje: '¡Creaste tu propio libro de pasos!' });
        window.__test.libro.resultado = { aprobado: true, estrellas: estrellas, intentos: intentos };
      }

      elegirTema();
    }
  };
})();
