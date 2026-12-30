/* Actividad 1: El piano memoria (Recordar x Musical, obligatoria).
   Usa el marco común de pantalla completa (marco.js): 15 niveles, cada 3 dan una estrella.
   Un nivel = una melodía que se escucha y se repite, con 3 oportunidades.
   La memoria se exige de cuatro maneras: la melodía crece nota a nota, crece de dos en dos,
   es nueva en cada ronda (suena entera una vez) o se toca al revés. */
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
  /* teclas: cuántas hay · rondas: notas de cada ronda · pausa: tiempo entre notas (menos = más rápido)
     modo: crece (la misma melodía se alarga) · nueva (otra melodía en cada ronda) · reves (crece y se toca de la última a la primera) */
  var VIDAS = 3;
  var NIVELES = [null,
    { teclas: 4, modo: 'crece', rondas: [1, 2, 3], pausa: 850 },
    { teclas: 4, modo: 'crece', rondas: [2, 3, 4], pausa: 800 },
    { teclas: 5, modo: 'crece', rondas: [2, 3, 4], pausa: 760 },
    { teclas: 5, modo: 'crece', rondas: [2, 3, 4, 5], pausa: 740 },
    { teclas: 5, modo: 'nueva', rondas: [3, 3, 4], pausa: 740 },
    { teclas: 6, modo: 'crece', rondas: [2, 3, 4, 5, 6], pausa: 680 },
    { teclas: 6, modo: 'reves', rondas: [2, 3, 4], pausa: 720 },
    { teclas: 6, modo: 'crece', rondas: [2, 4, 6], pausa: 660 },
    { teclas: 7, modo: 'nueva', rondas: [4, 4, 5], pausa: 640 },
    { teclas: 7, modo: 'crece', rondas: [3, 4, 5, 6, 7], pausa: 600 },
    { teclas: 7, modo: 'reves', rondas: [2, 3, 4, 5], pausa: 640 },
    { teclas: 8, modo: 'crece', rondas: [3, 5, 7], pausa: 580 },
    { teclas: 8, modo: 'nueva', rondas: [4, 5, 6], pausa: 560 },
    { teclas: 8, modo: 'reves', rondas: [3, 4, 5, 6], pausa: 580 },
    { teclas: 8, modo: 'crece', rondas: [3, 4, 5, 6, 7, 8], pausa: 500 }
  ];
  // de dos en dos: la melodía crece a saltos
  function aSaltos(p) { return p.modo === 'crece' && p.rondas[1] - p.rondas[0] > 1; }
  function avisoDe(p) {
    if (p.modo === 'nueva') return { corto: '🎲 Cada melodía es nueva', largo: 'Cada melodía es nueva. Escúchala entera antes de tocar.' };
    if (p.modo === 'reves') return { corto: '⏪ Se toca al revés', largo: 'Toca la melodía al revés: de la última nota a la primera.' };
    if (aSaltos(p)) return { corto: '➕ Dos notas más cada vez', largo: 'Ahora se suman dos notas cada vez.' };
    return { corto: '➕ Una nota más cada vez', largo: 'Escucha y repite. Cada vez suena una nota más.' };
  }
  var LEMAS = {
    crece: 'Seguiste los pasos en orden: eso es un algoritmo.',
    nueva: 'Una melodía nueva, los mismos pasos: escuchar, recordar y repetir.',
    reves: 'Recorriste los pasos al revés sin perder ninguno.'
  };
  var NEGRAS_DESPUES_DE = { 0: 1, 1: 1, 3: 1, 4: 1, 5: 1 }; // entre Do-Re, Re-Mi, Fa-Sol, Sol-La, La-Si

  // preguntas guardadas para otros desafíos (hoy no se usan)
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

  var ayudaMostrada = false; // la ayuda se abre sola solo la primera vez, en los niveles fáciles
  var instrumento = 'piano'; // el instrumento elegido se recuerda al volver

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
      // suena al apoyar el dedo (dos dedos rápidos no pierden notas); el clic queda para teclado y lectores de pantalla
      b.addEventListener('pointerdown', function (e) { if (e.button === 0) { b.__puntero = true; tocar(i); } });
      b.addEventListener('click', function (e) { var yaSono = b.__puntero && e.detail !== 0; b.__puntero = false; if (!yaSono) tocar(i); });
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

  /* ---------- Melodía ---------- */
  function capicua(l) { for (var i = 0; i < l.length / 2; i++) if (l[i] !== l[l.length - 1 - i]) return false; return true; }
  // agrega notas hasta llegar a n. Al principio no se repite la misma nota seguida; después, como mucho dos.
  function alargar(sec, n, teclas, sinRepetir, reves) {
    var s = sec.slice();
    while (s.length < n) {
      var u = s.length, k = 0, nota;
      do {
        nota = C.azar(teclas); k++;
      } while (k < 60 && ((u && nota === s[u - 1] && (sinRepetir || (u > 1 && nota === s[u - 2]))) || (reves && u + 1 === n && capicua(s.concat(nota)))));
      s.push(nota);
    }
    return s;
  }

  window.JUEGOS.piano = {
    pantallaCompleta: true,
    iniciar: function (cont, ctx) {
      var cfg = ctx.config;
      var nivel, p, estado = null, teclas = [], inst = null, M;

      /* ----- Piezas propias de este juego ----- */
      var instrBtns = {};
      var selector = C.el('div', { class: 'pj-instrs', role: 'group', 'aria-label': 'Elegir instrumento' },
        Object.keys(INSTRUMENTOS).map(function (k) {
          var b = C.el('button', { type: 'button', 'data-instr': k, title: INSTRUMENTOS[k].nombre, 'aria-label': INSTRUMENTOS[k].nombre, text: INSTRUMENTOS[k].ico,
            on: { click: function () { cambiarInstrumento(k); } } });
          instrBtns[k] = b; return b;
        }));
      var ranurasEl = C.el('div', { class: 'pj-ranuras', 'aria-hidden': 'true' });
      var instHost = C.el('div', { class: 'pj-inst' });
      var btnEscuchar = C.el('button', { type: 'button', id: 'btnEscuchar', class: 'redondo azul', title: 'Escuchar otra vez', 'aria-label': 'Escuchar la melodía otra vez', text: '▶' });
      var btnBorrar = C.el('button', { type: 'button', id: 'btnBorrarNotas', class: 'redondo rojo', title: 'Empezar de nuevo mis notas', 'aria-label': 'Borrar mis notas y volver a empezar', text: '↺' });
      var btnPista = C.el('button', { type: 'button', id: 'pi', class: 'btn-pista', title: 'Enciende las próximas 3 notas', text: '💡 Pista' });

      M = Marco.crear(cont, ctx, {
        quince: true, izquierda: selector, iconosFx: ['⭐', '✨', '🎵', '🌟'],
        alCambiarNivel: function () { reiniciar(); },
        ayuda: { lineas: ['👂 Escucha las notas.', '🎹 Toca las mismas notas, en el mismo orden.', '⏪ En algunos niveles se tocan al revés.', '▶ Puedes escuchar otra vez cuando quieras.', '💡 La pista enciende las próximas 3 notas.'] },
        textoAyuda: function () {
          if (!estado || estado.fin) return 'Pulsa ? para ver cómo se juega.';
          if (estado.entrada) return (p.modo === 'reves' ? 'Empieza por la última nota y termina en la primera.' : 'Toca las teclas en el mismo orden en que sonaron.') + ' Si te pierdes, pulsa ▶ para escuchar otra vez.';
          return 'Escucha con atención las notas. ¡Después te toca a ti!';
        }
      });
      M.centro.appendChild(ranurasEl);
      M.centro.appendChild(C.el('div', { class: 'pj-escenario' }, [instHost, C.el('div', { class: 'pj-ctrl' }, [btnEscuchar, btnBorrar, btnPista])]));

      /* ----- Al salir se detiene todo: nada sigue sonando en la ciudad ----- */
      var destruirMarco = M.destruir;
      M.destruir = function () {
        if (estado) { estado.gen++; estado.entrada = false; }
        destruirMarco();
      };
      function enPantalla() { return M.vivo() && M.raiz.getClientRects().length > 0; }
      // una ventana encima (ayuda, ajustes) u otra pestaña: la melodía espera
      function tapado() { return M.capaAbierta() || document.hidden || !!document.querySelector('dialog[open]'); }

      /* ----- Pintado ----- */
      // la k-ésima nota que hay que tocar
      function lugar(k) { return p.modo === 'reves' ? estado.sec.length - 1 - k : k; }
      function objetivo(k) { return estado.sec[lugar(k)]; }
      function pintarEstado() {
        M.cuenta('🎵 ' + (estado.ronda + 1) + '/' + p.rondas.length);
        M.vidas(estado.vidas, VIDAS);
        Object.keys(instrBtns).forEach(function (k) { instrBtns[k].classList.toggle('elegido', k === instrumento); instrBtns[k].setAttribute('aria-pressed', String(k === instrumento)); });
      }
      function pintarRanuras(llenas, sonando) {
        C.limpiar(ranurasEl);
        ranurasEl.classList.toggle('muchas', estado.sec.length > 6);
        for (var i = 0; i < estado.sec.length; i++) ranurasEl.appendChild(C.el('span', { class: 'ranura-nota', text: String(i + 1) }));
        var hijos = ranurasEl.children;
        for (var k = 0; k < llenas; k++) { var h = hijos[lugar(k)], t = teclas[estado.entradaUsuario[k]]; h.classList.add('llena'); h.style.setProperty('--c', t.c); h.textContent = t.s; }
        if (sonando >= 0) { var n = hijos[sonando], nota = teclas[estado.sec[sonando]]; n.classList.add('sonando'); n.style.setProperty('--c', nota.c); n.textContent = nota.s; }
        if (estado.entrada && llenas < estado.sec.length) hijos[lugar(llenas)].classList.add('sigue');
      }
      function habilitar(si) {
        estado.entrada = si;
        inst.btns.forEach(function (b) { b.setAttribute('aria-disabled', String(!si)); });
        btnEscuchar.disabled = !si; btnBorrar.disabled = !si; btnPista.disabled = !si;
        marcarGuia();
      }
      function marcarGuia() {
        inst.btns.forEach(function (b) { b.classList.remove('guia'); });
        if (estado.entrada && estado.guia > 0 && estado.pos < estado.sec.length) inst.btns[objetivo(estado.pos)].classList.add('guia');
      }
      function despues(ms, fn) {
        var g = estado.gen;
        setTimeout(function () { if (estado && g === estado.gen && enPantalla()) fn(); }, C.t(ms));
      }

      /* ----- Sonido y destello ----- */
      var apagado = null;
      function apagarTeclas() {
        inst.btns.forEach(function (b) { b.classList.remove('activa'); });
        inst.el.classList.remove('hay-activa');
      }
      function sonar(i, forzarDestello) {
        C.nota(cfg, instrumento, teclas[i].f);
        clearTimeout(apagado); apagarTeclas();
        if (forzarDestello || cfg.apoyoVisual || !cfg.sonido) {
          // La nota que suena se pinta entera y las demás se apagan, para que se vea sin dudas
          inst.btns[i].classList.add('activa'); inst.el.classList.add('hay-activa');
          // siempre queda un hueco a oscuras: así se nota cuando la misma nota suena dos veces
          apagado = setTimeout(apagarTeclas, C.t(Math.min(520, p.pausa - 130)));
        }
      }

      /* ----- Partida ----- */
      function montarInstrumento() {
        teclas = NOTAS.slice(0, p.teclas);
        clearTimeout(apagado); C.limpiar(instHost);
        inst = construirInstrumento(instrumento, teclas, tocar);
        instHost.appendChild(inst.el);
      }
      // cambiar de instrumento no borra lo avanzado
      function cambiarInstrumento(k) {
        if (k === instrumento) return;
        instrumento = k; montarInstrumento(); pintarEstado();
        if (estado.fase === 'escucha') { estado.gen++; reproducir(); } else habilitar(estado.entrada);
      }
      function nuevaRonda() {
        var n = p.rondas[estado.ronda], r = p.modo === 'reves';
        estado.sec = alargar(p.modo === 'nueva' ? [] : estado.sec, n, teclas.length, r || nivel <= 4, r);
      }
      function reiniciar() {
        nivel = M.nivel(); p = NIVELES[nivel];
        estado = { ronda: 0, sec: [], pos: 0, vidas: VIDAS, entrada: false, fase: 'pausa', guia: 0, ganado: false, fin: false, gen: estado ? estado.gen + 1 : 1, entradaUsuario: [] };
        M.preguntaActiva = false; M.cerrarCapa(); M.pintaPistas();
        montarInstrumento(); nuevaRonda();
        pintarEstado(); habilitar(false); pintarRanuras(0, -1);
        // sec(): las notas en el orden en que hay que tocarlas (para las pruebas)
        window.__test = { piano: { sec: function () { return estado.sec.map(function (x, i) { return objetivo(i); }); }, estado: estado, nivel: nivel, modo: p.modo } };
        var a = avisoDe(p);
        window.__textoJuego = 'El piano memoria, nivel ' + nivel + '. ' + a.largo;
        M.consigna(a.corto); M.mascota('normal', a.largo, 4200); ctx.hablar(a.largo);
        if (!ayudaMostrada && nivel <= 3) M.ayuda();
        ayudaMostrada = true;
        despues(1900, reproducir);
      }
      function reproducir() {
        estado.fase = 'escucha'; estado.pos = 0; estado.entradaUsuario = []; habilitar(false);
        pintarRanuras(0, -1);
        var k = -1;
        function sig() {
          if (tapado()) { k = -1; apagarTeclas(); pintarRanuras(0, -1); despues(300, sig); return; }
          if (k < 0) { k = 0; M.consigna('👂 Escucha'); M.mascota('escucha'); despues(700, sig); return; }
          if (k >= estado.sec.length) { turno(); return; }
          if (cfg.apoyoVisual || !cfg.sonido) pintarRanuras(0, k);
          sonar(estado.sec[k], false); k++;
          despues(p.pausa, sig);
        }
        sig();
      }
      function turno() {
        estado.fase = 'turno'; habilitar(true); pintarRanuras(0, -1);
        M.consigna(p.modo === 'reves' ? '⏪ Al revés: empieza por la última' : '🎹 ¡Tu turno!'); M.mascota('normal');
        ctx.hablar(p.modo === 'reves' ? 'Tu turno, al revés' : 'Tu turno');
      }
      var ultima = -1, tUltima = 0;
      function tocar(i) {
        if (!estado || !estado.entrada || tapado()) return;
        // doble clic sin querer: el segundo toque de la misma tecla no castiga
        var t = Date.now(), repetida = i === ultima && t - tUltima < 260; ultima = i; tUltima = t;
        if (repetida && i !== objetivo(estado.pos)) return;
        sonar(i, true);
        if (i !== objetivo(estado.pos)) { equivocada(); return; }
        estado.entradaUsuario.push(i); estado.pos++; if (estado.guia > 0) estado.guia--;
        if (estado.pos < estado.sec.length) { pintarRanuras(estado.pos, -1); marcarGuia(); return; }
        // ronda completa
        estado.fase = 'pausa'; estado.guia = 0; habilitar(false); pintarRanuras(estado.pos, -1);
        Array.prototype.forEach.call(ranurasEl.children, function (n) { n.classList.add('bien'); });
        M.mascota('feliz', '¡Muy bien!', 1500); M.consigna('✅ ¡Muy bien!'); M.estrellitas(instHost);
        if (estado.ronda + 1 >= p.rondas.length) {
          // el nivel se guarda en el acto; la ventana sale tras la celebración
          estado.ganado = estado.fin = true; M.resuelto({ mensaje: LEMAS[p.modo], espera: C.t(1100) }); cerrarNiveles();
          return;
        }
        C.sonidoOk(cfg);
        despues(1400, function () { estado.ronda++; nuevaRonda(); pintarEstado(); reproducir(); });
      }
      // mientras dura la celebración no se cambia de nivel: se perdería la ventana (el marco los vuelve a encender)
      function cerrarNiveles() { M.raiz.querySelectorAll('.pj-nivel button').forEach(function (b) { b.disabled = true; }); }
      function equivocada() {
        estado.fase = 'pausa'; habilitar(false); estado.vidas--; pintarEstado();
        C.sonidoError(cfg);
        instHost.classList.remove('sacudir'); void instHost.offsetWidth; instHost.classList.add('sacudir');
        if (estado.vidas <= 0) {
          M.mascota('triste', 'Se acabaron las oportunidades.', 2500); M.consigna('😅 ¡Casi!');
          despues(1500, function () { estado.fin = true; M.fallado({ mensaje: 'La melodía se perdió esta vez. Escucha con calma: puedes repetirla con ▶ antes de tocar.' }); });
          return;
        }
        M.mascota('triste', 'Esa no era. ¡Escucha otra vez!', 2200); M.consigna('❌ Escucha otra vez');
        despues(1600, reproducir);
      }

      /* ----- Controles propios ----- */
      btnEscuchar.addEventListener('click', function () { if (estado && estado.entrada) reproducir(); });
      btnBorrar.addEventListener('click', function () {
        if (estado && estado.entrada) { estado.pos = 0; estado.entradaUsuario = []; pintarRanuras(0, -1); marcarGuia(); M.mascota('normal', p.modo === 'reves' ? 'Empieza otra vez desde la última nota.' : 'Empieza otra vez desde la primera nota.', 2200); }
      });
      btnPista.addEventListener('click', function () {
        if (!estado || !estado.entrada || estado.guia > 0 || !M.pedirPista()) return;
        estado.guia = 3; marcarGuia(); M.mascota('normal', 'Sigue las teclas que brillan.', 2600);
      });
      M.alTecla(function (e) {
        if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
        var n = parseInt(e.key, 10);
        if (n >= 1 && n <= teclas.length) tocar(n - 1);
      });

      reiniciar();
    }
  };
})();
