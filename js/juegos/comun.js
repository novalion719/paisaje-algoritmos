/* Utilidades compartidas por los 6 juegos:
   ayudas de DOM, azar, sonido, pantalla de explicación, preguntas de verificación
   y pantalla de resultado. */
(function () {
  'use strict';
  window.JUEGOS = window.JUEGOS || {};
  var C = window.Comun = {};

  /* Tiempo: en las pruebas automáticas se acelera con window.__rapido */
  C.t = function (ms) { return window.__rapido ? Math.max(1, Math.round(ms * 0.02)) : ms; };

  /* Azar */
  C.azar = function (n) { return Math.floor(Math.random() * n); };
  C.entre = function (a, b) { return a + C.azar(b - a + 1); };
  C.elegir = function (arr) { return arr[C.azar(arr.length)]; };
  C.barajar = function (arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = C.azar(i + 1); var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };

  /* DOM */
  C.el = function (tag, attrs, hijos) {
    var e = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (k === 'class') e.className = v;
        else if (k === 'text') e.textContent = v;
        else if (k === 'html') e.innerHTML = v;
        else if (k === 'style') e.style.cssText = v;
        else if (k === 'on') Object.keys(v).forEach(function (ev) { e.addEventListener(ev, v[ev]); });
        else e.setAttribute(k, v);
      });
    }
    (hijos || []).forEach(function (h) {
      if (h === null || h === undefined) return;
      e.appendChild(typeof h === 'string' ? document.createTextNode(h) : h);
    });
    return e;
  };
  C.limpiar = function (cont) { cont.innerHTML = ''; };
  C.estrellas = function (n) { var s = ''; for (var i = 0; i < 3; i++) s += (i < n ? '★' : '☆'); return s; };
  C.sinAcentos = function (t) {
    return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  };

  /* Sonido (Web Audio). No hace nada si el estudiante lo desactivó. */
  var audio = null;
  C.tono = function (cfg, freq, dur, tipo, vol) {
    if (!cfg.sonido) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audio = audio || new AC();
      if (audio.state === 'suspended') audio.resume();
      var o = audio.createOscillator(); var g = audio.createGain();
      o.type = tipo || 'sine'; o.frequency.value = freq;
      var ahora = audio.currentTime;
      g.gain.setValueAtTime(0.0001, ahora);
      g.gain.exponentialRampToValueAtTime(vol || 0.3, ahora + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ahora + dur);
      o.connect(g); g.connect(audio.destination);
      o.start(); o.stop(ahora + dur + 0.05);
    } catch (e) { /* sin audio: el juego sigue con apoyo visual */ }
  };
  /* ---------- Instrumentos con sonido más realista ----------
     piano: suma de armónicos casi exactos (con una mínima inarmonía), los agudos se
            apagan antes y dos cuerdas casi iguales; más el golpe breve del martillo.
     xilo:  barra de madera: la 1.ª sobretonalidad está afinada al 3.er armónico
            (como en el xilófono real); sonido corto y seco con un clic de golpe.
     lira:  cuerda pulsada con el algoritmo Karplus-Strong (bucle con retardo y filtro).
     sintetizar() funciona con cualquier AudioContext, también con OfflineAudioContext
     (así se puede medir en pruebas). */
  var cacheCuerda = {};
  var SUAVE = 0.3; // peso del promedio en la cuerda: menor = más brillante
  function ruidoCorto(ac, dest, t0, dur, freq, q, vol) {
    var len = Math.max(1, Math.floor(ac.sampleRate * dur));
    var buf = ac.createBuffer(1, len, ac.sampleRate); var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var s = ac.createBufferSource(); s.buffer = buf;
    var bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q;
    var g = ac.createGain(); g.gain.value = vol;
    s.connect(bp); bp.connect(g); g.connect(dest); s.start(t0);
  }
  function parcial(ac, dest, freq, amp, dur, t0, ataque) {
    var o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = freq;
    var g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + (ataque || 0.004));
    g.gain.exponentialRampToValueAtTime(Math.max(0.00001, amp * 0.001), t0 + dur); // -60 dB al cumplirse dur
    o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function sonidoPiano(ac, dest, f, t0) {
    var maestro = ac.createGain(); maestro.gain.value = 0.2; maestro.connect(dest);
    var B = 0.0004; // inarmonía suave de las cuerdas reales
    var base = 4.2 / (1 + f / 1200); // las notas agudas se apagan antes
    for (var k = 1; k <= 8; k++) {
      var fk = f * k * Math.sqrt(1 + B * k * k);
      if (fk > 9000) break;
      var amp = 1 / Math.pow(k, 0.95);
      var dur = Math.max(0.12, base / (1 + 0.3 * (k - 1))); // armónicos altos duran menos
      parcial(ac, maestro, fk, amp, dur, t0, 0.004);
      if (k <= 3) parcial(ac, maestro, fk * 1.0012, amp * 0.5, dur, t0, 0.004); // segunda cuerda, +2 cents
    }
    ruidoCorto(ac, maestro, t0, 0.02, 1800, 0.8, 0.35); // golpe del martillo
    return base;
  }
  function sonidoXilofono(ac, dest, f, t0) {
    var maestro = ac.createGain(); maestro.gain.value = 0.3; maestro.connect(dest);
    [[1, 1.0, 0.7], [3, 0.5, 0.35], [5.9, 0.16, 0.12]].forEach(function (p) {
      if (f * p[0] < 12000) parcial(ac, maestro, f * p[0], p[1], p[2], t0, 0.0015);
    });
    ruidoCorto(ac, maestro, t0, 0.012, 4000, 1, 0.3); // clic del mazo
    return 0.6;
  }
  function sonidoLira(ac, dest, f, t0) {
    var sr = ac.sampleRate; var clave = sr + '_' + f.toFixed(2);
    var N = Math.max(2, Math.round(sr / f));
    var datos = cacheCuerda[clave];
    if (!datos) {
      var T60 = 3.6; // segundos hasta apagarse (-60 dB)
      var g = Math.exp(Math.log(0.001) / (f * T60));
      var anillo = new Float32Array(N);
      // El dedo tira de la cuerda a 1/5 de su largo (forma de triángulo) + un poco de ruido fijo
      var punto = Math.max(1, Math.round(N * 0.2)); var semilla = Math.round(f * 100) % 2147483647 || 1; var media = 0;
      for (var i = 0; i < N; i++) {
        semilla = (semilla * 48271) % 2147483647;
        var ruido = (semilla / 2147483647) * 2 - 1;
        anillo[i] = (i < punto ? i / punto : (N - i) / (N - punto)) + 0.05 * ruido; media += anillo[i];
      }
      media /= N; for (var j = 0; j < N; j++) anillo[j] -= media;
      var len = Math.floor(sr * 3.0); datos = new Float32Array(len); var idx = 0; var pico = 0;
      for (var n = 0; n < len; n++) {
        var a = anillo[idx]; var b = anillo[(idx + 1) % N];
        datos[n] = a; if (Math.abs(a) > pico) pico = Math.abs(a);
        anillo[idx] = ((1 - SUAVE) * a + SUAVE * b) * g; idx = (idx + 1) % N;
      }
      var esc = pico > 0 ? 0.55 / pico : 1;
      for (var m = 0; m < len; m++) { var fade = m > len - sr * 0.05 ? (len - m) / (sr * 0.05) : 1; datos[m] *= esc * fade; }
      cacheCuerda[clave] = datos;
    }
    var buf = ac.createBuffer(1, datos.length, sr); buf.getChannelData(0).set(datos);
    var s = ac.createBufferSource(); s.buffer = buf;
    s.playbackRate.value = f * (N + SUAVE) / sr; // afina con exactitud (el bucle dura N + SUAVE muestras)
    var gg = ac.createGain(); gg.gain.value = 0.8;
    s.connect(gg); gg.connect(dest); s.start(t0);
    return 3.0;
  }
  C.sintetizar = function (ac, dest, tipo, f, t0) {
    if (tipo === 'xilo') return sonidoXilofono(ac, dest, f, t0);
    if (tipo === 'lira') return sonidoLira(ac, dest, f, t0);
    return sonidoPiano(ac, dest, f, t0);
  };
  var maestroCtx = null;
  C.nota = function (cfg, tipo, f) {
    if (!cfg.sonido) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audio = audio || new AC();
      if (audio.state === 'suspended') audio.resume();
      if (!maestroCtx || maestroCtx.ctx !== audio) {
        var m = audio.createGain(); m.gain.value = 0.9;
        var comp = audio.createDynamicsCompressor();
        m.connect(comp); comp.connect(audio.destination);
        maestroCtx = { ctx: audio, nodo: m };
      }
      C.sintetizar(audio, maestroCtx.nodo, tipo, f, audio.currentTime);
    } catch (e) { /* sin audio: el juego sigue con apoyo visual */ }
  };

  C.sonidoOk = function (cfg) { C.tono(cfg, 523, 0.15, 'triangle'); setTimeout(function () { C.tono(cfg, 784, 0.25, 'triangle'); }, 140); };
  C.sonidoError = function (cfg) { C.tono(cfg, 180, 0.3, 'sawtooth', 0.2); };

  /* Cabecera común: título, tipo y botón de volver */
  C.cabecera = function (ctx) {
    var i = ctx.info;
    return C.el('div', { class: 'juego-cabecera' }, [
      C.el('h2', { text: i.icono + ' ' + i.titulo }),
      C.el('span', { class: 'etiqueta-bloom', text: i.bloom + ' × ' + i.inteligencia + ' · ' + ({ obligatoria: 'Obligatoria', optativa: 'Optativa', voluntaria: 'Voluntaria' })[i.tipo] }),
      C.el('button', { type: 'button', class: 'btn', text: '← Volver al menú', on: { click: function () { ctx.salir(); } } })
    ]);
  };

  /* Pantalla de explicación (20 segundos) antes de cada juego.
     o: {objetivo, comoSeJuega, umbral, extra (nodo opcional), onJugar} */
  C.intro = function (cont, ctx, o) {
    C.limpiar(cont);
    cont.appendChild(C.cabecera(ctx));
    var cuerpo = C.el('div', { class: 'juego-cuerpo intro' }, [
      C.el('p', { class: 'explica', html: '🧠 <b>¿Qué es un algoritmo?</b> Es una lista de pasos, en orden, para lograr algo.' }),
      C.el('p', { html: '<b>🎯 Objetivo:</b> ' + o.objetivo }),
      C.el('p', { html: '<b>🎮 Cómo se juega:</b> ' + o.comoSeJuega }),
      o.extra || null,
      C.el('p', { class: 'umbral', html: '✅ <b>Para completarla:</b> ' + o.umbral }),
      C.el('button', { type: 'button', class: 'btn principal', id: 'btnJugar', text: '¡Jugar!', on: { click: o.onJugar } })
    ]);
    cont.appendChild(cuerpo);
    ctx.hablar(ctx.info.titulo + '. Un algoritmo es una lista de pasos, en orden, para lograr algo. Objetivo: ' +
      o.objetivo.replace(/<[^>]+>/g, '') + '. ' + o.comoSeJuega.replace(/<[^>]+>/g, ''));
  };

  /* Preguntas de verificación del objetivo.
     banco: [{q, o:[correcta, mala1, mala2...], e: explicación}]  (la primera opción es la correcta)
     n: cuántas preguntas se hacen. onFin(aciertos, total) */
  C.quiz = function (cont, ctx, banco, n, onFin) {
    var preguntas = C.barajar(banco).slice(0, n);
    var i = 0; var aciertos = 0;
    function mostrar() {
      C.limpiar(cont);
      cont.appendChild(C.cabecera(ctx));
      var p = preguntas[i];
      var ops = C.barajar(p.o.map(function (t, idx) { return { t: t, ok: idx === 0 }; }));
      var caja = C.el('div', { class: 'juego-cuerpo quiz' });
      caja.appendChild(C.el('p', { class: 'quiz-paso', text: 'Pregunta ' + (i + 1) + ' de ' + preguntas.length }));
      caja.appendChild(C.el('h3', { text: p.q }));
      var retro = C.el('p', { class: 'retro', role: 'status' });
      var siguiente = C.el('button', { type: 'button', class: 'btn principal', hidden: 'hidden', text: (i + 1 < preguntas.length) ? 'Siguiente' : 'Ver mi resultado' });
      var botones = [];
      ops.forEach(function (op) {
        var b = C.el('button', { type: 'button', class: 'opcion', 'data-ok': op.ok ? '1' : '0', text: op.t });
        b.addEventListener('click', function () {
          botones.forEach(function (x) {
            x.disabled = true;
            if (x.getAttribute('data-ok') === '1') { x.classList.add('ok'); x.textContent += ' ✓'; }
          });
          if (op.ok) { aciertos++; C.sonidoOk(ctx.config); retro.textContent = '¡Muy bien! ' + (p.e || ''); }
          else { b.classList.add('mal'); b.textContent += ' ✗'; C.sonidoError(ctx.config); retro.textContent = 'Casi. ' + (p.e || ''); }
          siguiente.hidden = false; siguiente.focus();
        });
        botones.push(b); caja.appendChild(b);
      });
      siguiente.addEventListener('click', function () {
        i++;
        if (i < preguntas.length) mostrar(); else onFin(aciertos, preguntas.length);
      });
      caja.appendChild(retro); caja.appendChild(siguiente);
      cont.appendChild(caja);
      ctx.hablar(p.q + '. Opciones: ' + ops.map(function (o) { return o.t; }).join('. '));
    }
    mostrar();
  };

  /* Pantalla de resultado. Guarda el resultado al mostrarse.
     o: {aprobado, estrellas, mensaje, detalle:[texto], umbral, onReintentar} */
  C.resultado = function (cont, ctx, o) {
    ctx.registrar({ aprobado: o.aprobado, estrellas: o.estrellas });
    C.limpiar(cont);
    cont.appendChild(C.cabecera(ctx));
    var cuerpo = C.el('div', { class: 'juego-cuerpo resultado' }, [
      C.el('h3', { text: o.aprobado ? '🎉 ¡Actividad completada!' : '💪 ¡Casi lo logras!' }),
      C.el('p', { class: 'estrellas-grandes', 'aria-label': o.estrellas + ' de 3 estrellas', text: C.estrellas(o.estrellas) }),
      C.el('p', { text: o.mensaje || '' })
    ]);
    if (o.detalle && o.detalle.length) {
      cuerpo.appendChild(C.el('ul', { class: 'detalle' }, o.detalle.map(function (d) { return C.el('li', { text: d }); })));
    }
    if (o.umbral) cuerpo.appendChild(C.el('p', { class: 'umbral', html: '✅ <b>Para completarla:</b> ' + o.umbral }));
    cuerpo.appendChild(C.el('div', { class: 'acciones' }, [
      C.el('button', { type: 'button', class: 'btn principal', id: 'btnOtraVez', text: '🔁 Jugar otra vez', on: { click: o.onReintentar } }),
      C.el('button', { type: 'button', class: 'btn', id: 'btnVolver', text: 'Volver al menú', on: { click: function () { ctx.salir(); } } })
    ]));
    cont.appendChild(cuerpo);
    if (o.aprobado) C.sonidoOk(ctx.config); else C.sonidoError(ctx.config);
    ctx.hablar(o.aprobado ? 'Actividad completada. ' + (o.mensaje || '') : 'Casi lo logras. ' + (o.mensaje || ''));
  };
})();
