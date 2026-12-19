/* Actividad 4: Del árbol a la bandeja (Analizar x Naturalista, optativa).
   Marco de pantalla completa. Fase 1: cosechar solo la fruta madura (SI madura ENTONCES cosecho).
   Fase 2: tres ayudantes secan la fruta con su algoritmo; el niño ve el resultado de cada uno,
   compara y señala qué falló. Niveles: 1 = 4 frutas, 2 = 6, 3 = 8 en el árbol (y más errores posibles).
   Umbral: acertar al menos 2 de las 3 preguntas de análisis. Estrellas = aciertos del análisis. */
(function () {
  'use strict';
  var C = window.Comun;

  var FRUTAS = [
    { n: 'fresa',   art: 'la fresa',   e: '🍓', color: '#e53935', pista: 'La fresa está lista cuando está roja y grande.' },
    { n: 'banano',  art: 'el banano',  e: '🍌', color: '#e0b800', pista: 'El banano está listo cuando está amarillo y grande.' },
    { n: 'naranja', art: 'la naranja', e: '🍊', color: '#fb8c00', pista: 'La naranja está lista cuando está naranja y grande.' },
    { n: 'manzana', art: 'la manzana', e: '🍎', color: '#e53935', pista: 'La manzana está lista cuando está roja y grande.' }
  ];
  var NOMBRES = ['Luna', 'Teo', 'Sami', 'Nina', 'Beto', 'Kira'];
  var CAUSAS = {
    orden:    'Los pasos están en mal orden: apagó antes de que se secara',
    falta:    'Le falta un paso: cortar la fruta en rodajas',
    tiempo:   'Esperó un tiempo fijo y no revisó si ya estaba seca',
    infinito: 'Repite sin parar: no decide cuándo apagar'
  };
  var RESULTADO = { correcto: 'seca', orden: 'humeda', falta: 'humeda', tiempo: 'humeda', infinito: 'quemada' };
  var TEXTO_RES = { seca: '😋 Quedó seca y rica.', humeda: '💧 Quedó húmeda por dentro.', quemada: '🔥 Se quemó.' };
  var FRUTAS_ARBOL = { 1: 4, 2: 6, 3: 8 };

  function algoritmo(tipo, f) {
    var cortar = 'Lavar y cortar ' + f.art + ' en rodajas';
    var poner = 'Poner las rodajas en la bandeja';
    var encender = 'Encender el deshidratador a 60 °C';
    switch (tipo) {
      case 'correcto': return [cortar, poner, encender, 'Repetir: esperar 1 hora MIENTRAS esté húmeda', 'Cuando esté seca, apagar'];
      case 'orden':    return [cortar, encender, 'Apagar el deshidratador', poner, 'Esperar 1 hora'];
      case 'falta':    return ['Poner ' + f.art + ' entera en la bandeja', encender, 'Repetir: esperar 1 hora MIENTRAS esté húmeda', 'Cuando esté seca, apagar'];
      case 'tiempo':   return [cortar, poner, encender, 'Esperar 1 hora', 'Apagar el deshidratador'];
      default:         return [cortar, poner, encender, 'Repetir siempre: esperar 1 hora'];
    }
  }

  window.JUEGOS.arbol = {
    pantallaCompleta: true,
    iniciar: function (cont, ctx) {
      var nivel = Marco.NIVEL_DE[ctx.config.dificultad] || 2;
      var fruta, ayudantes, vistos, erroresCosecha, fase = 1, gen = 0, M;

      M = Marco.crear(cont, ctx, {
        nivel: nivel, iconosFx: ['⭐', '✨', '🍓', '🌟'],
        alCambiarNivel: function (n) { nivel = n; empezar(); },
        ayuda: { lineas: ['🌳 Cosecha solo la fruta madura.', '🤖 Mira cómo seca la fruta cada ayudante.', '🔎 Compara: ¿quién lo hizo bien?', '🧠 Busca el error en el algoritmo.'] },
        textoAyuda: function () {
          return fase === 1 ? 'Si la fruta está madura, la cosechas. Si está verde, la dejas en el árbol. Luego pulsa el botón verde.'
            : 'Pulsa ▶ en cada ayudante y mira cómo le quedó la fruta. Cuando los veas a todos, pulsa el botón verde.';
        }
      });

      function empezar() {
        gen++; M.cerrarCapa(); M.preguntaActiva = false; M.vidas(0, 0);
        fruta = C.elegir(FRUTAS); vistos = {}; erroresCosecha = 0; fase = 1;
        var fallos = C.barajar(['orden', 'falta', 'tiempo', 'infinito']).slice(0, 2);
        var tipos = C.barajar(['correcto'].concat(fallos));
        var nombres = C.barajar(NOMBRES).slice(0, 3);
        ayudantes = tipos.map(function (t, i) { return { nombre: nombres[i], tipo: t, pasos: algoritmo(t, fruta) }; });
        cosecha();
      }

      /* ---------- Fase 1: cosecha ---------- */
      function cosecha() {
        var total = FRUTAS_ARBOL[nivel];
        var nMaduras = Math.max(2, Math.min(total - 2, C.entre(Math.ceil(total / 3), Math.ceil(total * 2 / 3))));
        var estados = C.barajar(Array.apply(null, Array(total)).map(function (v, i) { return i < nMaduras ? 1 : 0; }));
        var elegidas = {}; var hecho = false;
        C.limpiar(M.centro); M.cuenta('1/2'); M.consigna('🌳 Cosecha las maduras');
        M.mascota('normal', fruta.pista, 5000);
        var regla = C.el('div', { class: 'ar-regla' }, [C.el('span', { text: '✅ madura → la cosecho' }), C.el('span', { text: '🌿 verde → la dejo' })]);
        var arbol = C.el('div', { class: 'arbol', role: 'group', 'aria-label': 'Árbol de ' + fruta.n });
        estados.forEach(function (m, i) {
          var b = C.el('button', {
            type: 'button', class: 'fruta-arbol ' + (m ? 'madura' : 'verde'), 'data-i': i, 'data-m': m ? '1' : '0',
            style: '--fruta-color:' + fruta.color, 'aria-pressed': 'false',
            'aria-label': (m ? 'Fruta madura' : 'Fruta verde') + ' número ' + (i + 1), text: m ? fruta.e : '🌿'
          });
          b.addEventListener('click', function () {
            if (hecho) return;
            elegidas[i] = !elegidas[i]; b.classList.toggle('elegida', !!elegidas[i]); b.setAttribute('aria-pressed', String(!!elegidas[i]));
          });
          arbol.appendChild(b);
        });
        var btnCosechar = C.el('button', { type: 'button', class: 'redondo verde', id: 'btnCosechar', title: 'Cosechar lo elegido', 'aria-label': 'Cosechar las frutas elegidas', text: '🧺' });
        btnCosechar.addEventListener('click', function () {
          if (hecho) return;
          var malas = 0, faltan = 0;
          estados.forEach(function (m, i) { if (elegidas[i] && !m) malas++; if (!elegidas[i] && m) faltan++; });
          if (!malas && !faltan) {
            hecho = true; C.sonidoOk(ctx.config); M.estrellitas(arbol);
            M.mascota('feliz', '¡Muy bien! Dejaste la verde para que crezca.', 0); M.consigna('✅ ¡Muy bien!');
            var miGen = gen;
            setTimeout(function () { if (M.vivo() && miGen === gen) ayudantesFase(); }, C.t(2000));
          } else {
            erroresCosecha++; C.sonidoError(ctx.config);
            M.mascota('triste', malas ? 'Esa fruta verde todavía no está lista.' : 'Te faltó una fruta madura.', 3500);
          }
        });
        M.centro.appendChild(C.el('div', { class: 'con-ctrl' }, [
          C.el('div', { class: 'crece' }, [C.el('div', { class: 'zona' }, [regla, arbol])]),
          C.el('div', { class: 'pj-ctrl' }, [btnCosechar])
        ]));
        window.__test = { arbol: { estados: estados, ayudantes: ayudantes, errores: function () { return erroresCosecha; } } };
        ctx.hablar('Cosecha las frutas maduras. ' + fruta.pista);
      }

      /* ---------- Fase 2: ayudantes ---------- */
      function ayudantesFase() {
        fase = 2; C.limpiar(M.centro); M.cuenta('2/2'); M.consigna('🤖 ¿Quién lo hizo bien?');
        M.mascota('normal', 'Mira cómo le quedó a cada ayudante.', 3500);
        var btnResp = C.el('button', { type: 'button', class: 'redondo verde', id: 'btnResponder', title: 'Responder las preguntas', 'aria-label': 'Responder las preguntas', text: '➜', disabled: 'disabled', on: { click: preguntas } });
        var cards = C.el('div', { class: 'ayudantes' });
        ayudantes.forEach(function (a, k) {
          var estado = C.el('p', { class: 'msg-juego', role: 'status' });
          var bar = C.el('div', { class: 'barra-humedad', 'aria-hidden': 'true' }, [C.el('div')]);
          var rodajas = [];
          var horno = C.el('div', { class: 'deshidratador', 'aria-hidden': 'true' });
          for (var i = 0; i < 6; i++) { var r = C.el('span', { class: 'rodaja', text: fruta.e }); rodajas.push(r); horno.appendChild(r); }
          var btnVer = C.el('button', { type: 'button', class: 'btn btn-ver', 'data-k': k, text: '▶ Ver resultado' });
          btnVer.addEventListener('click', function () {
            btnVer.disabled = true; estado.textContent = '⏳ Secando…';
            rodajas.forEach(function (r) { r.className = 'rodaja'; });
            var fin = RESULTADO[a.tipo];
            var meta = fin === 'seca' ? 10 : (fin === 'humeda' ? 65 : 0);
            bar.firstChild.style.width = '100%';
            setTimeout(function () { bar.firstChild.style.width = meta + '%'; }, 30);
            setTimeout(function () {
              if (!M.vivo() || !cont.contains(horno)) return;
              rodajas.forEach(function (r) { r.className = 'rodaja ' + fin; });
              estado.textContent = TEXTO_RES[fin];
              vistos[k] = true; btnVer.disabled = false; btnVer.textContent = '▶ Otra vez';
              var faltan = ayudantes.length - Object.keys(vistos).length;
              if (!faltan) { btnResp.disabled = false; btnResp.classList.add('destacado'); M.mascota('normal', '¡Ya los viste! Pulsa el botón verde.', 3000); }
            }, C.t(2400));
          });
          cards.appendChild(C.el('div', { class: 'ayudante', 'data-k': k }, [
            C.el('h3', { text: '🤖 ' + a.nombre }),
            C.el('ol', {}, a.pasos.map(function (t) { return C.el('li', { text: t }); })),
            horno, bar, estado, btnVer
          ]));
        });
        M.centro.appendChild(C.el('div', { class: 'con-ctrl' }, [C.el('div', { class: 'crece' }, [cards]), C.el('div', { class: 'pj-ctrl' }, [btnResp])]));
        ctx.hablar('Mira cómo le quedó la fruta a cada ayudante y compara.');
      }

      function preguntas() {
        var bueno = ayudantes.filter(function (a) { return a.tipo === 'correcto'; })[0];
        var malos = ayudantes.filter(function (a) { return a.tipo !== 'correcto'; });
        var banco = [{
          q: '¿Cuál ayudante logró fruta seca y rica?',
          o: [bueno.nombre].concat(malos.map(function (m) { return m.nombre; })),
          e: 'Tenía los pasos en orden y una condición para saber cuándo apagar.'
        }];
        malos.forEach(function (m) {
          var otras = C.barajar(Object.keys(CAUSAS).filter(function (k) { return k !== m.tipo; })).slice(0, 2);
          banco.push({ q: '¿Qué falló en el algoritmo de ' + m.nombre + '?', o: [CAUSAS[m.tipo]].concat(otras.map(function (k) { return CAUSAS[k]; })), e: CAUSAS[m.tipo] + '.' });
        });
        C.limpiar(M.centro); M.consigna('❓ Tres preguntas');
        M.preguntas(banco, 3, function (aciertos, total) {
          var aprobado = aciertos >= 2;
          M.resultado({
            aprobado: aprobado, estrellas: aciertos, onOtraVez: empezar,
            mensaje: aprobado ? '¡Observaste, comparaste y encontraste el error: así se depura un algoritmo!' : 'Mira otra vez cómo le quedó la fruta a cada ayudante y busca la diferencia.'
          });
          window.__test.arbol.resultado = { aprobado: aprobado, estrellas: aciertos };
        });
      }

      empezar();
    }
  };
})();
