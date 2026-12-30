/* La interfaz del mapa (v52): nada debe tapar la ciudad.
   - Columna izquierda, translúcida: la meta principal (★ de 30), lo opcional (✦ de 30) y los cinco indicadores, con una flecha si suben o bajan.
   - Arriba: «¿Qué hago ahora?» o una tarjeta corta, nunca las dos. - Cada parte se pliega con su botón; con 👁 (o la tecla L) se ocultan los letreros.
   Lo que se pliega queda guardado en config.plegado. */
(function () {
  'use strict';
  var prin = null, hist = {}, t = 0;
  function $(s) { return document.querySelector(s); }
  function P() { var c = Almacen.estado.config; if (!c.plegado || typeof c.plegado !== 'object') c.plegado = {}; return c.plegado; }
  function aplica() { var p = P(), b = document.body; b.classList.toggle('sin-panel', !!p.panel); b.classList.toggle('sin-guia', !!p.guia); b.classList.toggle('sin-letreros', !!p.letreros); }
  function boton(id, txt, titulo, k) { var b = document.createElement('button'); b.type = 'button'; b.id = id; b.className = 'plega'; b.textContent = txt; b.title = titulo; b.setAttribute('aria-label', titulo); b.addEventListener('click', function (e) { e.stopPropagation(); alterna(k); }); return b; }
  function alterna(k) { var p = P(); p[k] = !p[k]; Almacen.guardar(); aplica(); pinta(); }
  function pinta() {
    var n = Salud.estrellas(); if (prin) prin.innerHTML = '<b>★ ' + n + '</b><small>/30</small>'; var p = P(); ['panel', 'guia', 'letreros'].forEach(function (k) { var b = $('#plega_' + k); if (b) b.setAttribute('aria-expanded', String(!p[k])); }); var g = $('#plega_guia'); if (g) g.textContent = p.guia ? '?' : '–'; var q = $('#plega_panel'); if (q) q.textContent = p.panel ? '›' : '‹';
    // ¿sube o baja? se compara con lo de hace unos 12 segundos
    if (++t % 4 === 0) document.querySelectorAll('#saludBarra .medidor').forEach(function (m) { var k = m.dataset.k, v = +m.querySelector('b').textContent, L = hist[k] = hist[k] || []; L.push(v); if (L.length > 4) L.shift(); var d = v - L[0]; m.dataset.va = d > 1 ? 'sube' : (d < 0 ? 'baja' : ''); });
  }
  window.Interfaz = {
    alterna: alterna, pintar: pinta,
    iniciar: function () {
      var pa = $('.panel-progreso'); if (!pa) return; prin = document.createElement('button'); prin.type = 'button'; prin.id = 'metaPrincipal'; prin.title = 'La meta: 5 estrellas en los seis edificios'; prin.addEventListener('click', function () { if (window.Cuaderno) Cuaderno.abrir('zonas'); }); pa.insertBefore(prin, pa.children[1] || null);
      pa.appendChild(boton('plega_panel', '‹', 'Mostrar u ocultar los indicadores', 'panel'));
      var g = $('#guiaAhora'); if (g) g.appendChild(boton('plega_guia', '–', 'Mostrar u ocultar la guía', 'guia'));
      var ojo = boton('plega_letreros', '👁', 'Mostrar u ocultar los letreros (tecla L)', 'letreros'); ojo.className = 'redondo gris ojo'; var bs = $('.algo-botones'); if (bs) bs.appendChild(ojo);
      document.addEventListener('keydown', function (e) { if ((e.key === 'l' || e.key === 'L') && !e.ctrlKey && !e.metaKey && document.body.classList.contains('modo-algo') && !document.querySelector('.bomba-ov, dialog[open]') && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) alterna('letreros'); });
      aplica(); pinta(); setInterval(function () { var m = $('#pantalla-algoritmos'); if (m && !m.hidden) pinta(); }, 1000);
    }
  };
})();
