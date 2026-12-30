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

  /* op: {nivel, alCambiarNivel(n), ayuda:{lineas:[...]}, izquierda:nodo, textoAyuda:fn, iconosFx:[...], quince:bool (los 6 edificios: 15 niveles, 3 por estrella)} */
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
    /* Los 6 edificios (op.quince) tienen 15 niveles: cada 3 superados dan una estrella. El juego solo dice M.resuelto() o M.fallado().
       Se puede volver a un nivel ya superado para practicar; no se puede adelantar el siguiente. */
    var id = ctx.info && ctx.info.id, quince = !!op.quince, FIN = quince ? Almacen.NIVELES : 3;
    function tope() { return quince ? Almacen.siguiente(id) : 3; }
    M.nivel = function () { return nivel; };
    M.ponerNivel = function (n) {
      nivel = Math.max(1, Math.min(tope(), n));
      nivelNum.textContent = quince ? 'Nivel ' + nivel : nivel; nivelNum.setAttribute('aria-label', 'Nivel ' + nivel + ' de ' + FIN);
      btnMenos.disabled = nivel <= 1; btnMas.disabled = nivel >= tope(); if (quince) { pintaAvance(); pintaDespensa(); }
    };
    var avanceEl = quince ? C.el('div', { class: 'pj-avance', role: 'img' }) : null; if (avanceEl) raiz.querySelector('.pj-nivel').insertAdjacentElement('afterend', avanceEl);
    // despensa: comida que le queda al edificio
    var avisoPr = false, despensaEl = quince ? C.el('div', { class: 'pj-despensa', role: 'img' }) : null; if (despensaEl) avanceEl.insertAdjacentElement('afterend', despensaEl);
    function pintaDespensa() { if (!despensaEl || !window.Energia) return; var n = Energia.comida(id), ver = Almacen.niveles(id) >= 3 && Almacen.niveles(id) < FIN && (n > 0 || !(id === 'robots' && Energia.emergencia())); despensaEl.hidden = !ver; var pr = !n && nivel === Almacen.siguiente(id) && Energia.pide(id, nivel); despensaEl.textContent = '🍎 ' + n; if (pr && !avisoPr) { avisoPr = true; setTimeout(function () { if (M.vivo() && burbuja.hidden) M.mascota('normal', 'Sin comida 🍎 el nivel no cuenta. Siembra y cosecha en el campo, o practica un rato.', 9000); }, 1200); } despensaEl.classList.toggle('vacia', !n); despensaEl.setAttribute('aria-label', 'Comida en la despensa: ' + n); }
    // tres marcas: cuánto falta para la próxima estrella
    function marcas(a) { var h = ''; for (var k = 0; k < 3; k++) h += '<i class="' + (k < a ? 'si' : '') + '"></i>'; return h; }
    function pintaAvance() { var a = Almacen.estado.actividades[id], lleno = a.estrellas >= 5; avanceEl.innerHTML = lleno ? '<b>★ 5</b>' : '<b>★ ' + a.estrellas + '</b>' + marcas(a.avance | 0) + '<b class="prox">★ ' + (a.estrellas + 1) + '</b>'; avanceEl.setAttribute('aria-label', lleno ? 'Este edificio ya tiene sus 5 estrellas' : 'Tienes ' + a.estrellas + ' estrellas. Llevas ' + (a.avance | 0) + ' de 3 niveles para la siguiente'); }
    M.ponerNivel(quince ? tope() : nivel);
    function cambiarNivel(n) {
      M.ponerNivel(n); if (!quince) { cfg.dificultad = DIF_DE[nivel]; Almacen.guardar(); } pistasUsadas = 0; M.pintaPistas();
      if (op.alCambiarNivel) op.alCambiarNivel(nivel);
    }
    btnMenos.addEventListener('click', function () { if (nivel > 1) cambiarNivel(nivel - 1); });
    btnMas.addEventListener('click', function () { if (nivel < tope()) cambiarNivel(nivel + 1); });

    /* ----- Pistas -----
       En los niveles 1 a 3 son libres (se está aprendiendo). Después hay 1 por nivel; una más si Lenguaje tiene 2★ (lo escrito ayuda a todos) y otra con el don de la zona. */
    var pistasUsadas = 0;
    function libres() { return 1 + (Almacen.estado.actividades.libro.estrellas >= 2 ? 1 : 0) + (window.Luces && Luces.perdona && Luces.perdona(id) ? 1 : 0); }
    M.pistas = function () { if (!quince || nivel <= 3) return Infinity; return Math.max(0, libres() - pistasUsadas); };
    // gasta una pista; false si no quedan
    M.pedirPista = function () {
      if (M.pistas() <= 0) { C.sonidoError(cfg); M.mascota('normal', 'Ya usaste la pista de este nivel. Mira con calma: puedes hacerlo.', 5200); return false; }
      if (quince && nivel > 3) pistasUsadas++; M.pintaPistas(); return true;
    };
    M.pintaPistas = function () { var n = M.pistas(), b = raiz.querySelector('#pi'); if (b) { b.textContent = '💡 Pista' + (n === Infinity ? '' : ' (' + n + ')'); b.classList.toggle('sin-pistas', n <= 0); } return n; };

    /* ----- Nivel superado / no superado -----
       o = { mensaje, extra (HTML opcional que se muestra debajo), espera (ms antes de abrir la ventana; el nivel se guarda en el acto) } */
    M.resuelto = function (o) {
      o = o || {}; var E = window.Energia, sigue = nivel === Almacen.siguiente(id) && Almacen.niveles(id) < FIN, pago = !sigue || !E || !E.pide(id, nivel) || E.gastar(id);
      var r = pago ? Almacen.superar(id, nivel) : { cuenta: false, estrella: false }, a = Almacen.estado.actividades[id], n = nivel, ultimo = n >= FIN; C.sonidoOk(cfg); pintaAvance();
      var cuerpo = C.el('div', { class: 'resultado' + (r.estrella ? ' gana-estrella' : '') }), t = r.estrella ? '¡Ganaste una estrella!' : 'Nivel ' + n + (r.cuenta ? ' superado' : ' practicado');
      cuerpo.innerHTML = '<h2>' + t + '</h2>' + (r.estrella ? '<p class="estrellas-grandes" aria-label="' + a.estrellas + ' de 5 estrellas">' + C.estrellas(a.estrellas) + '</p>' : '<p class="marcas" aria-hidden="true">' + (r.cuenta ? marcas(a.avance | 0) : '') + '</p>') + (o.mensaje ? '<p class="lema">' + o.mensaje + '</p>' : '') + (o.extra || '') +
        '<p class="falta">' + (r.estrella ? (a.estrellas >= 5 ? 'Completaste los 15 niveles de este edificio.' : 'Los niveles ' + (a.estrellas * 3 + 1) + ' a ' + (a.estrellas * 3 + 3) + ' te esperan para la siguiente.') : (!pago ? 'Lo lograste, pero la despensa está vacía: sin comida 🍎 el nivel no cuenta. Siembra, cosecha y vuelve.' : r.cuenta ? 'Te ' + (3 - a.avance === 1 ? 'falta 1 nivel' : 'faltan ' + (3 - a.avance) + ' niveles') + ' para tu próxima estrella.' : 'Este nivel ya lo tenías: fue práctica.')) + '</p>';
      var pie = C.el('div', { class: 'acciones' }); cuerpo.appendChild(pie);
      if (r.estrella) { pie.appendChild(C.el('button', { type: 'button', id: 'btnVolver', class: 'btn-grande', text: 'Volver a la ciudad', on: { click: function () { M.salir(); } } })); M.mascota('feliz', a.estrellas >= 5 ? '¡Lo lograste todo aquí!' : '¡Una estrella más para la ciudad!', 0); }
      else { pie.appendChild(C.el('button', { type: 'button', id: 'btnSiguiente', class: 'btn-grande', text: ultimo && !r.cuenta ? 'Jugar otra vez' : 'Siguiente nivel ➜', on: { click: function () { M.cerrarCapa(); M.ocultarBurbuja(); cambiarNivel(r.cuenta || nivel < tope() ? nivel + 1 : nivel); } } })); pie.appendChild(C.el('button', { type: 'button', id: 'btnVolver', class: 'btn-claro', text: 'Volver a la ciudad', on: { click: function () { M.salir(); } } })); }
      pintaDespensa(); var hambre = !r.estrella && E && Almacen.niveles(id) < FIN && E.pide(id, Almacen.siguiente(id)) && !E.comida(id);
      if (hambre) { cuerpo.querySelector('.falta').insertAdjacentHTML('beforeend', pago ? '<br>La despensa quedó vacía: el siguiente nivel necesita comida 🍎.' : ''); var bs = cuerpo.querySelector('#btnSiguiente'), bv = cuerpo.querySelector('#btnVolver'); if (bs && bv) { bs.textContent = 'Practicar'; bs.className = 'btn-claro'; bv.className = 'btn-grande'; pie.insertBefore(bv, bs); } }
      var abre = function () { if (!M.vivo() || nivel !== n) return; if (o.alAbrir) o.alAbrir(); M.estrellitas(); M.abrirCapa(cuerpo); var f = cuerpo.querySelector('button'); if (f) f.focus(); ctx.hablar(t + '. ' + String(o.mensaje || '').replace(/<[^>]+>/g, '')); };
      if (o.espera) setTimeout(abre, o.espera); else abre(); return r;
    };
    M.fallado = function (o) {
      o = o || {}; C.sonidoError(cfg); Almacen.registrar(id, { aprobado: false, estrellas: 0 }); M.mascota('triste', '', 0);
      var cuerpo = C.el('div', { class: 'resultado' }); cuerpo.innerHTML = '<h2>Casi</h2>' + (o.mensaje ? '<p class="lema">' + o.mensaje + '</p>' : '') + (o.extra || '') + '<p class="falta">No pierdes nada de lo que ya tenías.</p>'; var pie = C.el('div', { class: 'acciones' }); cuerpo.appendChild(pie);
      pie.appendChild(C.el('button', { type: 'button', id: 'btnOtraVez', class: 'btn-grande', text: 'Intentar otra vez', on: { click: function () { M.cerrarCapa(); M.ocultarBurbuja(); cambiarNivel(nivel); } } })); pie.appendChild(C.el('button', { type: 'button', id: 'btnVolver', class: 'btn-claro', text: 'Volver a la ciudad', on: { click: function () { M.salir(); } } }));
      M.abrirCapa(cuerpo); cuerpo.querySelector('button').focus(); ctx.hablar('Casi. ' + String(o.mensaje || '').replace(/<[^>]+>/g, ''));
    };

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
      if (quince) return;   // el nivel (1 a 15) no depende de la dificultad de los ajustes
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
