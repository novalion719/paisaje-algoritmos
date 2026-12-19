/* Actividad 6: Mi libro de pasos (Crear x Lingüística, voluntaria).
   Marco de pantalla completa. El niño elige una meta, escribe su propio algoritmo (pasos con conectores y dibujo)
   y el juego lo revisa con 7 reglas automáticas. Puede mejorar y revisar las veces que quiera.
   Umbral: cumplir al menos 5 de las 7 reglas, incluidas las dos de coherencia
   (hablar de lo importante de la meta y ordenar bien los pasos).
   Estrellas: aprobado con 6-7 reglas = 3, con 5 = 2; sin aprobar: 1 si cumple 4 o más. */
(function () {
  'use strict';
  var C = window.Comun;

  var CONECTORES = ['Primero', 'Luego', 'Después', 'Entonces', 'Finalmente'];
  var DIFICULTAD = {
    facil:   { pasos: 3, palabras: 2 },
    media:   { pasos: 4, palabras: 3 },
    dificil: { pasos: 5, palabras: 3 }
  };
  var MAX_PASOS = 6;
  var REGLAS_PARA_APROBAR = 5;

  /* Las "claves" van en orden lógico; "orden" son pares [antes, después]. */
  var METAS = [
    { id: 'planta', titulo: 'Cuidar una planta', emoji: '🌱', emojis: ['🪴', '💧', '☀️', '🌱', '👀', '🌿'],
      palabras: ['tierra', 'maceta', 'agua', 'regar', 'sol', 'luz', 'observar', 'crecer'],
      claves: [{ n: 'tierra', re: /tierra|maceta|sustrato/, ej: 'tierra' }, { n: 'agua', re: /agua|rieg|regar|mojar/, ej: 'agua' },
               { n: 'sol', re: /\bsol\b|luz/, ej: 'sol' }, { n: 'observar', re: /observ|mira|revis|crec/, ej: 'observar' }],
      orden: [['tierra', 'agua'], ['agua', 'sol']] },
    { id: 'jugo', titulo: 'Hacer un jugo', emoji: '🍊', emojis: ['🍊', '🧼', '🔪', '🥛', '🧃', '😋'],
      palabras: ['fruta', 'lavar', 'exprimir', 'licuar', 'vaso', 'servir', 'tomar'],
      claves: [{ n: 'fruta', re: /fruta|naranja|mango|fresa|limon|banano|mora/, ej: 'fruta' }, { n: 'lavar', re: /lav/, ej: 'lavar' },
               { n: 'exprimir', re: /exprim|licu|bati|mezcl|machac/, ej: 'exprimir' }, { n: 'vaso', re: /vaso|sirv|jarra|\btom|beb/, ej: 'vaso' }],
      orden: [['lavar', 'exprimir'], ['exprimir', 'vaso']] },
    { id: 'dientes', titulo: 'Lavarme los dientes', emoji: '🪥', emojis: ['🪥', '🧴', '😁', '💧', '🚰', '✨'],
      palabras: ['cepillo', 'pasta', 'dientes', 'cepillar', 'enjuagar', 'agua'],
      claves: [{ n: 'cepillo', re: /cepill/, ej: 'cepillo' }, { n: 'pasta', re: /pasta|crema/, ej: 'pasta' },
               { n: 'dientes', re: /dient|muel/, ej: 'dientes' }, { n: 'enjuagar', re: /enjuag|agua/, ej: 'enjuagar' }],
      orden: [['cepillo', 'pasta'], ['pasta', 'enjuagar']] },
    { id: 'sandwich', titulo: 'Preparar un sándwich', emoji: '🥪', emojis: ['🍞', '🧀', '🥬', '🥪', '🍅', '😋'],
      palabras: ['pan', 'queso', 'jamón', 'lechuga', 'tapar', 'comer'],
      claves: [{ n: 'pan', re: /\bpan(es)?\b/, ej: 'pan' }, { n: 'relleno', re: /queso|jamon|lechuga|tomate|mantequilla|huevo|relleno/, ej: 'queso' },
               { n: 'tapar', re: /tap|cierr|junt/, ej: 'tapar' }, { n: 'comer', re: /com[aeio]|disfrut|mord/, ej: 'comer' }],
      orden: [['pan', 'relleno'], ['relleno', 'tapar'], ['tapar', 'comer']] },
    { id: 'castillo', titulo: 'Hacer un castillo de arena', emoji: '🏰', emojis: ['🪣', '🏖️', '💧', '🏰', '🚩', '📸'],
      palabras: ['arena', 'agua', 'balde', 'pala', 'torre', 'bandera'],
      claves: [{ n: 'arena', re: /arena/, ej: 'arena' }, { n: 'agua', re: /agua|moj|humed/, ej: 'agua' },
               { n: 'molde', re: /balde|cubo|molde|pala/, ej: 'balde' }, { n: 'decorar', re: /decor|bander|torre|ventan|puente/, ej: 'decorar' }],
      orden: [['agua', 'decorar'], ['molde', 'decorar']] },
    { id: 'perro', titulo: 'Bañar a un perro', emoji: '🐶', emojis: ['🐶', '🚿', '🧴', '💧', '🧺', '✨'],
      palabras: ['agua', 'jabón', 'champú', 'enjuagar', 'secar', 'toalla'],
      claves: [{ n: 'agua', re: /agua|moj/, ej: 'agua' }, { n: 'champu', re: /champu|jabon|shampoo/, ej: 'jabón' },
               { n: 'enjuagar', re: /enjuag/, ej: 'enjuagar' }, { n: 'secar', re: /\bsec|toalla/, ej: 'secar' }],
      orden: [['agua', 'champu'], ['champu', 'enjuagar'], ['enjuagar', 'secar']] },
    { id: 'mochila', titulo: 'Alistar mi mochila', emoji: '🎒', emojis: ['🎒', '📚', '✏️', '🍎', '🧃', '✅'],
      palabras: ['cuadernos', 'libros', 'lápiz', 'estuche', 'almuerzo', 'cerrar'],
      claves: [{ n: 'cuadernos', re: /cuaderno|libro|tarea|horario/, ej: 'cuadernos' }, { n: 'lapiz', re: /lapiz|esfero|color|estuche|regla/, ej: 'lápiz' },
               { n: 'almuerzo', re: /almuerzo|lonchera|merienda|botella|agua/, ej: 'almuerzo' }, { n: 'cerrar', re: /cierr|cerr|cremall|cargar|ponerme/, ej: 'cerrar' }],
      orden: [['cuadernos', 'cerrar'], ['lapiz', 'cerrar'], ['almuerzo', 'cerrar']] },
    { id: 'dibujo', titulo: 'Hacer un dibujo', emoji: '🎨', emojis: ['📄', '🖍️', '🎨', '✏️', '🖼️', '😊'],
      palabras: ['hoja', 'lápiz', 'colores', 'dibujar', 'pintar', 'firmar'],
      claves: [{ n: 'hoja', re: /hoja|papel|cuaderno/, ej: 'hoja' }, { n: 'lapices', re: /lapiz|color|crayon|marcador|pintur/, ej: 'colores' },
               { n: 'dibujar', re: /dibuj|traz|pint/, ej: 'dibujar' }, { n: 'mostrar', re: /firm|nombre|muestr|termin|cuelg|regal/, ej: 'firmar' }],
      orden: [['hoja', 'dibujar'], ['lapices', 'dibujar'], ['dibujar', 'mostrar']] }
  ];

  var FINAL_RE = /revis|compru|\bmir|prob|listo|termin|disfrut|observ|ya esta|guard|colg|muestr|\bcom[aeio]|\btom|beb/;

  /* ---------- Revisión automática ---------- */
  function palabras(t) { return C.sinAcentos(t).replace(/[^a-zñ0-9\s]/g, ' ').split(/\s+/).filter(Boolean); }

  function revisar(pasos, meta, dif) {
    var llenos = pasos.filter(function (p) { return palabras(p.t).length > 0; });
    var textos = llenos.map(function (p) { return C.sinAcentos(p.t); });
    var todo = textos.join(' | ');
    var r = [];
    r.push({ ok: llenos.length >= dif.pasos, texto: 'Tu libro tiene al menos ' + dif.pasos + ' pasos escritos.', pista: 'Escribe más pasos. Te faltan ' + Math.max(0, dif.pasos - llenos.length) + '.' });
    r.push({ ok: llenos.length > 0 && llenos.every(function (p) { return palabras(p.t).length >= dif.palabras; }), texto: 'Cada paso tiene al menos ' + dif.palabras + ' palabras.', pista: 'Escribe frases un poco más largas para que se entienda qué hacer.' });
    var duplicado = false;
    for (var i = 0; i < textos.length && !duplicado; i++) for (var j = i + 1; j < textos.length && !duplicado; j++) {
      var a = palabras(textos[i]), b = palabras(textos[j]);
      var comunes = a.filter(function (w) { return b.indexOf(w) !== -1; }).length;
      var union = a.length + b.length - comunes;
      if (union > 0 && comunes / union >= 0.8) duplicado = true;
    }
    r.push({ ok: llenos.length > 0 && !duplicado, texto: 'No repites pasos.', pista: 'Hay dos pasos casi iguales. Cambia uno para que diga algo nuevo.' });
    var cs = llenos.map(function (p) { return p.c; });
    var conectoresOk = cs.length > 0 && cs[0] === 'Primero' && cs[cs.length - 1] === 'Finalmente' &&
      cs.slice(1, -1).every(function (c) { return c !== 'Primero' && c !== 'Finalmente'; });
    r.push({ ok: conectoresOk, texto: 'Usas los conectores en orden: «Primero» al inicio y «Finalmente» al final.', pista: 'El primer paso empieza con «Primero» y el último con «Finalmente». En medio usa «Luego» o «Después».' });
    var presentes = meta.claves.filter(function (k) { return k.re.test(todo); });
    var necesarias = Math.min(3, meta.claves.length);
    var faltan = meta.claves.filter(function (k) { return presentes.indexOf(k) === -1; }).map(function (k) { return k.ej; });
    r.push({ ok: presentes.length >= necesarias, texto: 'Hablas de lo importante de «' + meta.titulo + '».', pista: 'Menciona al menos ' + necesarias + ' cosas importantes. Por ejemplo: ' + faltan.slice(0, 3).join(', ') + '.' });
    function primerPaso(nombre) {
      var k = meta.claves.filter(function (x) { return x.n === nombre; })[0];
      for (var s = 0; s < textos.length; s++) if (k && k.re.test(textos[s])) return s;
      return -1;
    }
    var hayPar = false, ordenOk = true;
    meta.orden.forEach(function (par) {
      var x = primerPaso(par[0]), y = primerPaso(par[1]);
      if (x !== -1 && y !== -1) { hayPar = true; if (x > y) ordenOk = false; }
    });
    r.push({ ok: hayPar && ordenOk, texto: 'Tus pasos van en un orden lógico.', pista: hayPar ? 'Algún paso está antes de lo que necesita. Piensa qué se hace primero.' : 'Escribe pasos que se puedan ordenar (por ejemplo, uno que prepare y otro que termine).' });
    var ultimo = textos.length ? textos[textos.length - 1] : '';
    r.push({ ok: FINAL_RE.test(ultimo), texto: 'Tu último paso comprueba o cierra lo que hiciste.', pista: 'Termina revisando o disfrutando el resultado, por ejemplo: «Mirar si quedó bien».' });
    var puntos = r.filter(function (x) { return x.ok; }).length;
    // Para aprobar no basta la forma: el texto debe ser coherente con la meta
    // (menciona lo importante y los pasos van en orden lógico).
    var coherente = r[4].ok && r[5].ok;
    var aprobado = puntos >= REGLAS_PARA_APROBAR && coherente;
    var estrellas = aprobado ? (puntos >= 6 ? 3 : 2) : (puntos >= 4 ? 1 : 0);
    return { reglas: r, puntos: puntos, aprobado: aprobado, coherente: coherente, estrellas: estrellas };
  }

  window.JUEGOS.libro = {
    pantallaCompleta: true,
    iniciar: function (cont, ctx) {
      var nivel = Marco.NIVEL_DE[ctx.config.dificultad] || 2;
      var DIF_DE_NIVEL = { 1: DIFICULTAD.facil, 2: DIFICULTAD.media, 3: DIFICULTAD.dificil };
      var meta = null, pasos = [], escribiendo = false, M;

      M = Marco.crear(cont, ctx, {
        nivel: nivel, iconosFx: ['⭐', '✨', '📖', '🌟'],
        alCambiarNivel: function (n) { nivel = n; if (escribiendo) escribir(true); },
        ayuda: { lineas: ['🎯 Elige qué quieres explicar.', '✍️ Escribe los pasos en orden.', '✔ Pulsa el botón verde para revisar.', '🧠 Tu libro de pasos es un algoritmo.'] },
        textoAyuda: function () {
          return escribiendo ? 'Escribe cada paso. Empieza con Primero y termina con Finalmente. Toca las palabras para escribirlas. Luego pulsa el botón verde.'
            : 'Toca el dibujo de lo que quieres explicar.';
        }
      });

      /* ----- Pantalla 1: elegir la meta ----- */
      function elegirMeta() {
        escribiendo = false; meta = null; M.cerrarCapa(); M.preguntaActiva = false; M.vidas(0, 0);
        C.limpiar(M.centro); M.cuenta('📖'); M.consigna('✍️ ¿Qué algoritmo escribirás?');
        M.mascota('normal', 'Toca un dibujo para empezar tu libro.', 3500);
        function empezarCon(m) { meta = m; pasos = []; escribir(false); }
        var botones = METAS.map(function (m) {
          return C.el('button', { type: 'button', class: 'lb-meta', 'data-meta': m.id, on: { click: function () { empezarCon(m); } } },
            [C.el('span', { class: 'e', 'aria-hidden': 'true', text: m.emoji }), C.el('span', { text: m.titulo })]);
        });
        botones.push(C.el('button', { type: 'button', class: 'lb-meta', id: 'btnSorpresa', on: { click: function () { empezarCon(C.elegir(METAS)); } } },
          [C.el('span', { class: 'e', 'aria-hidden': 'true', text: '🎲' }), C.el('span', { text: '¡Sorpréndeme!' })]));
        M.centro.appendChild(C.el('div', { class: 'lb-metas' }, botones));
        window.__test = { libro: { meta: null, dif: null, ultimo: null, pasos: function () { return pasos; } } };
        ctx.hablar('Qué algoritmo escribirás. Toca un dibujo.');
      }

      /* ----- Pantalla 2: escribir ----- */
      function escribir(conservar) {
        var dif = DIF_DE_NIVEL[nivel];
        escribiendo = true; M.cerrarCapa();
        if (!conservar) pasos = [];
        while (pasos.length < dif.pasos) pasos.push({ c: 'Luego', t: '', e: meta.emojis[pasos.length % meta.emojis.length] });
        function conectoresPorDefecto() {
          pasos.forEach(function (p, i) { p.c = i === 0 ? 'Primero' : (i === pasos.length - 1 ? 'Finalmente' : (i % 2 ? 'Luego' : 'Después')); });
        }
        conectoresPorDefecto();
        var ultimoInput = null;

        C.limpiar(M.centro); M.consigna('✍️ ' + meta.titulo);
        M.mascota('normal', 'Escribe tus pasos en orden.', 3500);
        var lineasEl = C.el('div', { id: 'lineas' });
        var banco = C.el('div', { class: 'banco-palabras', 'aria-label': 'Banco de palabras' }, meta.palabras.map(function (w) {
          return C.el('button', { type: 'button', text: w, on: { click: function () { insertar(w); } } });
        }));
        function boton(id, clase, icono, titulo, alClic) {
          return C.el('button', { type: 'button', id: id, class: 'redondo ' + clase, title: titulo, 'aria-label': titulo, text: icono, on: { click: alClic } });
        }
        var btnMas = boton('btnMas', 'turquesa', '➕', 'Añadir un paso', function () {
          if (pasos.length < MAX_PASOS) { pasos.push({ c: 'Luego', t: '', e: meta.emojis[pasos.length % meta.emojis.length] }); conectoresPorDefecto(); dibujarLineas(); }
        });
        var btnMenos = boton('btnMenos', 'naranja', '➖', 'Quitar el último paso', function () {
          if (pasos.length > dif.pasos) { pasos.pop(); conectoresPorDefecto(); dibujarLineas(); }
        });
        var btnRev = boton('btnRevisar', 'verde', '✔', 'Revisar mi libro', revisarAhora);
        var btnLib = boton('btnLibro', 'azul', '📖', 'Ver mi libro', verLibro);
        var btnEj = boton('btnEjemplo', 'morado', '💡', 'Ver un ejemplo', verEjemplo);
        var btnMetas = boton('btnOtraMeta', 'gris', '📚', 'Elegir otra meta', elegirMeta);

        function contar() {
          var n = pasos.filter(function (p) { return p.t.trim(); }).length;
          M.cuenta(n + '/' + dif.pasos);
        }
        function insertar(w) {
          var inp = ultimoInput || lineasEl.querySelector('input[type=text]');
          if (!inp) return;
          inp.value = (inp.value ? inp.value.replace(/\s+$/, '') + ' ' : '') + w + ' ';
          inp.dispatchEvent(new Event('input')); inp.focus();
        }
        function dibujarLineas() {
          C.limpiar(lineasEl);
          pasos.forEach(function (p, i) {
            var selC = C.el('select', { 'aria-label': 'Conector del paso ' + (i + 1) }, CONECTORES.map(function (c) { return C.el('option', { value: c, text: c }); }));
            selC.value = p.c; selC.addEventListener('change', function () { p.c = selC.value; });
            var inp = C.el('input', { type: 'text', maxlength: '90', placeholder: 'Paso ' + (i + 1), 'aria-label': 'Paso ' + (i + 1), 'data-i': i });
            inp.value = p.t;
            inp.addEventListener('input', function () { p.t = inp.value; contar(); });
            inp.addEventListener('focus', function () { ultimoInput = inp; M.ocultarBurbuja(); });
            var selE = C.el('select', { 'aria-label': 'Dibujo del paso ' + (i + 1) }, meta.emojis.map(function (e) { return C.el('option', { value: e, text: e }); }));
            selE.value = p.e; selE.addEventListener('change', function () { p.e = selE.value; });
            lineasEl.appendChild(C.el('div', { class: 'linea-paso' }, [selC, inp, selE]));
          });
          btnMas.disabled = pasos.length >= MAX_PASOS;
          btnMenos.disabled = pasos.length <= dif.pasos;
          contar();
        }

        function revisarAhora() {
          var res = revisar(pasos, meta, dif);
          ctx.registrar({ aprobado: res.aprobado, estrellas: res.estrellas });
          window.__test.libro.ultimo = res;
          var veredicto = res.aprobado ? '¡Tu libro está muy bien!'
            : (res.puntos >= REGLAS_PARA_APROBAR && !res.coherente
              ? 'Tiene buena forma, pero falta hablar de lo importante y ordenar bien los pasos.'
              : 'Casi. Mejora lo que tiene ❌ y revisa otra vez.');
          var botones = [C.el('button', { type: 'button', id: 'btnMejorar', class: 'btn-grande', text: '✏️ Seguir mejorando', on: { click: function () { M.cerrarCapa(); } } })];
          if (res.aprobado) botones.push(C.el('button', { type: 'button', id: 'btnVolver', class: 'btn-grande', text: '🏠 Menú', on: { click: function () { M.salir(); } } }));
          M.abrirCapa(C.el('div', {}, [
            C.el('h2', { text: res.puntos + ' de ' + res.reglas.length + ' ' + C.estrellas(res.estrellas) }),
            C.el('ul', { class: 'reglas' }, res.reglas.map(function (g) {
              return C.el('li', { class: g.ok ? 'cumple' : 'falta' }, [C.el('span', { text: g.texto }), g.ok ? null : C.el('div', { class: 'pista', text: '💡 ' + g.pista })]);
            })),
            C.el('p', { class: 'rotulo', id: 'veredicto', text: veredicto }),
            C.el('div', { class: 'fila-c' }, botones)
          ]));
          if (res.aprobado) { C.sonidoOk(ctx.config); M.mascota('feliz', veredicto, 0); M.estrellitas(); }
          else { C.sonidoError(ctx.config); M.mascota('triste', 'Casi. ¡Tú puedes mejorarlo!', 3500); }
          ctx.hablar(veredicto);
        }

        function verLibro() {
          var vista = C.el('div', { class: 'libro-vista' }, [C.el('h3', { text: meta.emoji + ' Mi libro: ' + meta.titulo })]);
          pasos.filter(function (p) { return p.t.trim(); }).forEach(function (p) {
            vista.appendChild(C.el('div', { class: 'pagina-paso' }, [C.el('span', { class: 'e', text: p.e }), C.el('span', {}, [C.el('b', { text: p.c + ': ' }), p.t.trim()])]));
          });
          M.abrirCapa(C.el('div', {}, [vista, C.el('div', { class: 'fila-c' }, [
            C.el('button', { type: 'button', id: 'btnImprimir', class: 'btn-grande', text: '🖨 Imprimir', on: { click: function () { window.print(); } } }),
            C.el('button', { type: 'button', id: 'btnCerrarLibro', class: 'btn-grande', text: '✔ Listo', on: { click: function () { M.cerrarCapa(); } } })
          ])]));
        }
        function verEjemplo() {
          M.abrirCapa(C.el('div', {}, [
            C.el('h2', { text: '🧼 Cómo lavarse las manos' }),
            C.el('ol', { class: 'ejemplo-lista' }, ['Primero: mojar las manos con agua.', 'Luego: ponerse jabón y frotar.', 'Después: enjuagarse bien.', 'Finalmente: secarse y mirar que estén limpias.'].map(function (t) { return C.el('li', { text: t }); })),
            C.el('button', { type: 'button', id: 'btnCerrarEjemplo', class: 'btn-grande', text: '¡Entendido!', on: { click: function () { M.cerrarCapa(); } } })
          ]));
        }

        M.centro.appendChild(C.el('div', { class: 'con-ctrl' }, [
          C.el('div', { class: 'crece' }, [C.el('div', { class: 'zona' }, [banco, lineasEl])]),
          C.el('div', { class: 'pj-ctrl lb-ctrl' }, [btnMas, btnMenos, btnEj, btnLib, btnMetas, btnRev])
        ]));
        dibujarLineas();
        window.__test.libro.meta = meta; window.__test.libro.dif = dif;
        ctx.hablar('Escribe tu propio algoritmo: ' + meta.titulo + '.');
      }

      elegirMeta();
    }
  };
})();
