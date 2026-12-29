/* Marco común de los juegos a pantalla completa (estilo GCompris):
   consigna corta arriba, contador y oportunidades, botones redondos abajo
   (ayuda ?, casa, niveles, ajustes, pantalla completa), mascota «Melo»,
   ventana de ayuda, preguntas finales y pantalla de resultado.
   Cada juego pone su contenido dentro de M.centro. */
(function () {
  'use strict';
  var C = window.Comun;

  var NIVEL_DE = { facil: 1, media: 2, dificil: 3 };
  var DIF_DE = ['', 'facil', 'media', 'dificil'];
  // las 5 estrellas cuestan: cada nivel tiene su tope (con 3 ya funciona todo en la ciudad)
  var TOPE = [0, 3, 4, 5];

  /* ---------- Mascota: «Melo», un pajarito ---------- */
  function mascotaSVG(est) {
    var pupilaY = est === 'triste' ? 64 : 61;
    var ojos = '<circle cx="46" cy="60" r="10" fill="#fff"/><circle cx="74" cy="60" r="10" fill="#fff"/>' +
      '<circle cx="48" cy="' + pupilaY + '" r="5" fill="#222"/><circle cx="76" cy="' + pupilaY + '" r="5" fill="#222"/>' +
      '<circle cx="50" cy="' + (pupilaY - 2) + '" r="1.8" fill="#fff"/><circle cx="78" cy="' + (pupilaY - 2) + '" r="1.8" fill="#fff"/>';
    var pico = '<path d="M52 68 L68 68 L60 79 Z" fill="#ff6b35"/>';
    var extra = ''; var alaI = 18, alaD = -18;
    if (est === 'feliz') {
      ojos = '<path d="M36 62 Q46 48 56 62" stroke="#222" stroke-width="5" fill="none" stroke-linecap="round"/>' +
             '<path d="M64 62 Q74 48 84 62" stroke="#222" stroke-width="5" fill="none" stroke-linecap="round"/>';
      pico = '<path d="M52 67 L68 67 L60 76 Z" fill="#ff6b35"/><path d="M54 74 Q60 88 66 74 Z" fill="#c1121f"/>';
      extra = '<circle cx="36" cy="72" r="5" fill="#ff9aa2" opacity=".7"/><circle cx="84" cy="72" r="5" fill="#ff9aa2" opacity=".7"/>';
      alaI = 55; alaD = -55;
    } else if (est === 'triste') {
      // Triste, no enojado: cejas preocupadas (el extremo interno sube), lágrima y alas caídas.
      // Sin dibujar boca: el pico queda cerrado, igual que en reposo.
      extra = '<path d="M35 53 L54 45" stroke="#7a4a00" stroke-width="4" stroke-linecap="round"/><path d="M85 53 L66 45" stroke="#7a4a00" stroke-width="4" stroke-linecap="round"/>' +
              '<path d="M44 72 Q39 83 46 86 Q53 83 48 72 Z" fill="#4cc9f0"/>';
      alaI = 4; alaD = -4;
    } else if (est === 'escucha') {
      extra = '<path d="M22 62 Q60 2 98 62" stroke="#3a86ff" stroke-width="7" fill="none"/>' +
              '<rect x="13" y="54" width="15" height="28" rx="7" fill="#3a86ff"/><rect x="92" y="54" width="15" height="28" rx="7" fill="#3a86ff"/>';
    }
    return '<svg viewBox="0 0 120 120" role="img" aria-label="Melo, tu amigo pajarito">' +
      '<ellipse cx="38" cy="112" rx="10" ry="4" fill="#f59e0b"/><ellipse cx="82" cy="112" rx="10" ry="4" fill="#f59e0b"/>' +
      '<ellipse cx="20" cy="84" rx="9" ry="18" fill="#f9a41b" transform="rotate(' + alaI + ' 20 84)"/>' +
      '<ellipse cx="100" cy="84" rx="9" ry="18" fill="#f9a41b" transform="rotate(' + alaD + ' 100 84)"/>' +
      '<circle cx="60" cy="70" r="40" fill="#ffc933" stroke="#f59e0b" stroke-width="3"/>' +
      '<ellipse cx="60" cy="82" rx="23" ry="20" fill="#fff0b3"/>' +
      '<ellipse cx="52" cy="28" rx="4" ry="9" fill="#f59e0b" transform="rotate(-20 52 28)"/><ellipse cx="60" cy="25" rx="4" ry="10" fill="#f59e0b"/><ellipse cx="68" cy="28" rx="4" ry="9" fill="#f59e0b" transform="rotate(20 68 28)"/>' +
      ojos + pico + extra + '</svg>';
  }

  /* op: {nivel, alCambiarNivel(n), ayuda:{lineas:[...]}, izquierda:nodo, textoAyuda:fn, iconosFx:[...], sinNiveles:bool} */
  function crear(cont, ctx, op) {
    op = op || {};
    var cfg = ctx.config;
    var M = {};
    var nivel = op.nivel || 2;
    M.preguntaActiva = false;

    var consignaEl = C.el('div', { class: 'pj-consigna', 'aria-live': 'polite' });
    var cuentaEl = C.el('div', { class: 'pj-cuenta' });
    var vidasEl = C.el('div', { class: 'pj-vidas' });
    var contador = C.el('div', { class: 'pj-contador' }, [cuentaEl, vidasEl]);
    var top = C.el('div', { class: 'pj-top' }, [op.izquierda || null, consignaEl, contador]);
    var centro = C.el('div', { class: 'pj-centro' });

    var btnAyuda = C.el('button', { type: 'button', id: 'btnAyuda', class: 'redondo verde', title: 'Ayuda', 'aria-label': 'Ayuda: cómo se juega', text: '?' });
    var btnCasa = C.el('button', { type: 'button', id: 'btnCasa', class: 'redondo turquesa', title: 'Volver al menú', 'aria-label': 'Volver al menú de actividades', text: '🏠' });
    var btnMenos = C.el('button', { type: 'button', id: 'btnNivelMenos', 'aria-label': 'Nivel anterior', text: '‹' });
    var btnMas = C.el('button', { type: 'button', id: 'btnNivelMas', 'aria-label': 'Nivel siguiente', text: '›' });
    var nivelNum = C.el('span', { id: 'nivelNum', 'aria-live': 'polite' });
    var btnAjustes = C.el('button', { type: 'button', id: 'btnAjustesJuego', class: 'redondo morado', title: 'Ajustes', 'aria-label': 'Ajustes', text: '⚙' });
    var btnPantalla = C.el('button', { type: 'button', id: 'btnPantalla', class: 'redondo gris', title: 'Pantalla completa del navegador', 'aria-label': 'Pantalla completa', text: '⛶' });
    var bajo = C.el('div', { class: 'pj-bajo' }, [btnAyuda, btnCasa,
      C.el('div', { class: 'pj-nivel', role: 'group', 'aria-label': 'Nivel' }, [btnMenos, nivelNum, btnMas]), btnAjustes, btnPantalla]);

    var mascotaBtn = C.el('button', { type: 'button', id: 'mascota', class: 'mascota-boton respira', 'aria-label': 'Melo, tu amigo. Tócalo si necesitas ayuda' });
    var burbuja = C.el('div', { class: 'burbuja', id: 'burbuja', role: 'status', hidden: 'hidden' });
    var mascotaEl = C.el('div', { class: 'pj-mascota' }, [burbuja, mascotaBtn]);
    var capa = C.el('div', { class: 'pj-capa', hidden: 'hidden' });
    var fx = C.el('div', { class: 'pj-fx', 'aria-hidden': 'true' });
    var raiz = C.el('div', { class: 'pj' }, [top, centro, bajo, mascotaEl, capa, fx]);
    C.limpiar(cont); cont.appendChild(raiz);

    M.raiz = raiz; M.centro = centro; M.bajo = bajo; M.capa = capa;
    M.vivo = function () { return cont.contains(raiz); };

    /* ----- Textos de la barra superior ----- */
    M.consigna = function (t) { consignaEl.textContent = t; };
    M.cuenta = function (t) { cuentaEl.textContent = t; };
    M.vidas = function (actual, max) {
      if (!max) { vidasEl.hidden = true; return; }
      vidasEl.hidden = false;
      var h = ''; for (var i = 0; i < max; i++) h += (i < actual ? '❤️' : '🖤');
      vidasEl.textContent = h; vidasEl.setAttribute('aria-label', 'Oportunidades: ' + actual);
    };

    /* ----- Mascota ----- */
    var tmBurbuja = null;
    M.mascota = function (est, texto, ms) {
      mascotaBtn.innerHTML = mascotaSVG(est);
      mascotaBtn.className = 'mascota-boton ' + (est === 'feliz' ? 'feliz' : (est === 'triste' ? 'triste' : 'respira'));
      if (texto) {
        burbuja.textContent = texto; burbuja.hidden = false;
        clearTimeout(tmBurbuja);
        if (ms !== 0) tmBurbuja = setTimeout(function () { burbuja.hidden = true; }, C.t(ms || 3200));
      }
    };
    M.ocultarBurbuja = function () { clearTimeout(tmBurbuja); burbuja.hidden = true; };
    mascotaBtn.addEventListener('click', function () {
      var t = M.preguntaActiva ? 'Elige la respuesta que te parezca mejor.'
        : (op.textoAyuda ? op.textoAyuda() : 'Pulsa el ? para ver cómo se juega.');
      M.mascota('normal', t, 6000);
      ctx.hablar(t, true);
    });

    /* ----- Estrellitas de celebración ----- */
    M.estrellitas = function (origen) {
      var base = raiz.getBoundingClientRect();
      var r = (origen || centro).getBoundingClientRect();
      var iconos = op.iconosFx || ['⭐', '✨', '🌟'];
      for (var i = 0; i < 12; i++) {
        var s = C.el('span', { class: 'estrellita', text: C.elegir(iconos) });
        s.style.left = (r.left - base.left + r.width / 2) + 'px'; s.style.top = (r.top - base.top + r.height / 2) + 'px';
        s.style.setProperty('--dx', C.entre(-300, 300) + 'px'); s.style.setProperty('--dy', C.entre(-240, 60) + 'px');
        fx.appendChild(s);
        (function (el) { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1300); })(s);
      }
    };

    /* ----- Ventanas ----- */
    M.abrirCapa = function (nodo) { C.limpiar(capa); capa.appendChild(C.el('div', { class: 'pj-tarjeta' }, [nodo])); capa.hidden = false; };
    M.cerrarCapa = function () { capa.hidden = true; C.limpiar(capa); };
    M.capaAbierta = function () { return !capa.hidden; };

    M.ayuda = function (alCerrar) {
      var lineas = (op.ayuda && op.ayuda.lineas) || [];
      var cuerpo = C.el('div', {}, [
        C.el('h2', { text: '¿Cómo se juega?' }),
        C.el('ul', { class: 'ayuda-lista' }, lineas.map(function (l) { return C.el('li', { text: l }); })),
        C.el('button', { type: 'button', id: 'btnEntendido', class: 'btn-grande', text: '¡Entendido!', on: { click: function () { M.cerrarCapa(); if (alCerrar) alCerrar(); } } })
      ]);
      M.abrirCapa(cuerpo);
      ctx.hablar('Cómo se juega. ' + lineas.join('. '));
      var b = cuerpo.querySelector('#btnEntendido'); if (b) b.focus();
    };

    /* Preguntas finales (banco: [{q, o:[correcta, ...], e}]). onFin(aciertos, total) */
    M.preguntas = function (banco, n, onFin) {
      var preguntas = C.barajar(banco).slice(0, n); var i = 0; var aciertos = 0;
      M.preguntaActiva = true;
      function mostrar() {
        var q = preguntas[i];
        var ops = C.barajar(q.o.map(function (t, idx) { return { t: t, ok: idx === 0 }; }));
        var retro = C.el('p', { class: 'retro', role: 'status' });
        var sig = C.el('button', { type: 'button', class: 'btn principal', hidden: 'hidden', text: i + 1 < preguntas.length ? 'Siguiente ›' : 'Listo ›' });
        var botones = ops.map(function (op2) {
          var b = C.el('button', { type: 'button', class: 'opcion', 'data-ok': op2.ok ? '1' : '0', text: op2.t });
          b.addEventListener('click', function () {
            botones.forEach(function (x) { x.disabled = true; if (x.getAttribute('data-ok') === '1') { x.classList.add('ok'); x.textContent += ' ✓'; } });
            if (op2.ok) { aciertos++; C.sonidoOk(cfg); retro.textContent = '¡Muy bien! ' + (q.e || ''); M.mascota('feliz', '¡Correcto!', 1500); }
            else { b.classList.add('mal'); b.textContent += ' ✗'; C.sonidoError(cfg); retro.textContent = q.e || ''; M.mascota('triste', '¡Casi!', 1500); }
            sig.hidden = false; sig.focus();
          });
          return b;
        });
        sig.addEventListener('click', function () {
          i++;
          if (i < preguntas.length) mostrar(); else { M.preguntaActiva = false; M.cerrarCapa(); onFin(aciertos, preguntas.length); }
        });
        var cuerpo = C.el('div', { class: 'quiz' }, [
          C.el('p', { class: 'quiz-paso', text: '❓ ' + (i + 1) + ' / ' + preguntas.length }),
          C.el('h3', { text: q.q })
        ].concat(botones, [retro, sig]));
        M.abrirCapa(cuerpo);
        ctx.hablar(q.q + '. Opciones: ' + ops.map(function (o) { return o.t; }).join('. '));
      }
      mostrar();
    };

    /* Resultado: o = {aprobado, estrellas, mensaje, onOtraVez} (guarda el resultado) */
    M.resultado = function (o) {
      var tope = TOPE[nivel] || 5, perdon = o.aprobado && o.estrellas < tope && window.Luces && ctx.info && Luces.perdona(ctx.info.id); if (perdon) o.estrellas++; var topado = o.aprobado && o.estrellas >= tope && tope < 5; o.estrellas = Math.min(o.estrellas, tope);
      ctx.registrar({ aprobado: o.aprobado, estrellas: o.estrellas });
      if (o.aprobado) { C.sonidoOk(cfg); M.mascota('feliz', o.mensaje || '¡Muy bien!', 0); M.estrellitas(); }
      else { C.sonidoError(cfg); M.mascota('triste', o.mensaje || '¡Inténtalo otra vez!', 0); }
      var cuerpo = C.el('div', { class: 'resultado' }, [
        C.el('h2', { text: o.aprobado ? '🎉 ¡Muy bien!' : '💪 ¡Casi!' }),
        C.el('p', { class: 'estrellas-grandes', 'aria-label': o.estrellas + ' de 5 estrellas', text: C.estrellas(o.estrellas) }),
        perdon ? C.el('p', { class: 'tope-nivel', text: 'El don de esta zona perdonó un tropiezo: +1 ★' }) : null,
        topado ? C.el('p', { class: 'tope-nivel', text: 'Ganaste todo lo de este nivel. Sube al nivel ' + (nivel + 1) + ' para llegar a ' + TOPE[nivel + 1] + ' ★' }) : null,
        C.el('div', { class: 'acciones' }, [
          C.el('button', { type: 'button', id: 'btnOtraVez', class: 'accion-icono', 'aria-label': 'Jugar otra vez', on: { click: function () { M.ocultarBurbuja(); o.onOtraVez(); } } },
            [C.el('span', { class: 'redondo azul', text: '↺' }), C.el('span', { text: 'Otra vez' })]),
          C.el('button', { type: 'button', id: 'btnVolver', class: 'accion-icono', 'aria-label': 'Volver al menú', on: { click: function () { M.salir(); } } },
            [C.el('span', { class: 'redondo turquesa', text: '🏠' }), C.el('span', { text: 'Menú' })])
        ])
      ]);
      M.abrirCapa(cuerpo);
      ctx.hablar(o.aprobado ? (o.mensaje || 'Muy bien.') : (o.mensaje || 'Casi. Inténtalo otra vez.'));
    };

    /* ----- Niveles ----- */
    M.nivel = function () { return nivel; };
    M.ponerNivel = function (n) {
      nivel = Math.max(1, Math.min(3, n));
      nivelNum.textContent = nivel;
      btnMenos.disabled = nivel <= 1; btnMas.disabled = nivel >= 3;
    };
    M.ponerNivel(nivel);
    function cambiarNivel(n) {
      M.ponerNivel(n); cfg.dificultad = DIF_DE[nivel]; Almacen.guardar();
      if (op.alCambiarNivel) op.alCambiarNivel(nivel);
    }
    btnMenos.addEventListener('click', function () { if (nivel > 1) cambiarNivel(nivel - 1); });
    btnMas.addEventListener('click', function () { if (nivel < 3) cambiarNivel(nivel + 1); });

    /* ----- Botones fijos ----- */
    M.salir = function () { M.destruir(); ctx.salir(); };
    btnCasa.addEventListener('click', function () { M.salir(); });
    btnAyuda.addEventListener('click', function () { M.ayuda(null); });
    btnAjustes.addEventListener('click', function () { ctx.ajustes(); });
    if (!document.documentElement.requestFullscreen) btnPantalla.hidden = true;
    btnPantalla.addEventListener('click', function () {
      if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(function () {});
    });

    /* ----- Ajustes y teclado ----- */
    var dlg = document.getElementById('dlgAjustes');
    function alCerrarAjustes() {
      if (!M.vivo()) { M.destruir(); return; }
      var n = NIVEL_DE[cfg.dificultad] || 2;
      if (n !== nivel) { M.ponerNivel(n); if (op.alCambiarNivel) op.alCambiarNivel(n); }
    }
    dlg.addEventListener('close', alCerrarAjustes);
    var teclasFn = null;
    function alTeclado(e) {
      if (!M.vivo()) { M.destruir(); return; }
      if (!capa.hidden || dlg.open) return;
      if (teclasFn) teclasFn(e);
    }
    document.addEventListener('keydown', alTeclado);
    M.alTecla = function (fn) { teclasFn = fn; };
    M.destruir = function () {
      document.removeEventListener('keydown', alTeclado);
      dlg.removeEventListener('close', alCerrarAjustes);
      if (document.fullscreenElement && document.exitFullscreen) { try { document.exitFullscreen(); } catch (e) { /* nada */ } }
    };

    M.mascota('normal');
    return M;
  }

  window.Marco = { crear: crear, mascotaSVG: mascotaSVG, NIVEL_DE: NIVEL_DE, DIF_DE: DIF_DE };
})();
