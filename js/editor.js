/* Editor de zonas ✏️: permite marcar con el ratón dónde crecen las plantas, por dónde van las calles y los robots, dónde va el observatorio, etc.
   Se abre desde el panel 🎬 → «Editor de zonas». Lo que se guarda queda en este navegador y se aplica al instante (recarga el juego);
   «Descargar zonas.json» genera el archivo para dejar esas posiciones fijas en el juego para todos. */
(function () {
  'use strict';
  var AN = 1344, AL = 756, NS = 'http://www.w3.org/2000/svg';
  var panel = null, svg = null, actual = null, val = null, sucio = false, arr = null, verTodas = true, rejilla = false, sel = null;
  function $(s) { return document.querySelector(s); }
  function el(tag, attrs, padre) { var e = document.createElementNS(NS, tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (padre) padre.appendChild(e); return e; }
  function copia(v) { return JSON.parse(JSON.stringify(v)); }
  function aBase(ev) { var p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; var q = p.matrixTransform(svg.getScreenCTM().inverse()); return [Math.round(Math.max(-60, Math.min(AN + 60, q.x))), Math.round(Math.max(-60, Math.min(AL + 60, q.y)))]; }
  function minimo(c) { return c.tipo === 'poligono' ? 3 : 2; }

  function dibujar() {
    if (!svg) return; while (svg.firstChild) svg.removeChild(svg.firstChild);
    if (rejilla) for (var g = 0; g <= AN; g += 50) { el('line', { x1: g, y1: 0, x2: g, y2: AL, stroke: g % 100 ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.28)', 'stroke-width': 1 }, svg); if (g % 100 === 0) { var t = el('text', { x: g + 2, y: 11, fill: '#fff', 'font-size': 10 }, svg); t.textContent = g; } }
    if (rejilla) for (var h = 0; h <= AL; h += 50) { el('line', { x1: 0, y1: h, x2: AN, y2: h, stroke: h % 100 ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.28)', 'stroke-width': 1 }, svg); if (h % 100 === 0) { var t2 = el('text', { x: 2, y: h - 2, fill: '#fff', 'font-size': 10 }, svg); t2.textContent = h; } }
    if (verTodas) Zonas.capas.forEach(function (c) { if (c.id !== actual.id) forma(c, Zonas.get(c.id), false); });
    forma(actual, val, true);
  }
  function forma(c, v, activa) {
    var op = activa ? 1 : 0.38, w = activa ? 3 : 1.6, col = c.color, g = el('g', { opacity: op }, svg);
    if (c.tipo === 'poligono' || c.tipo === 'linea') {
      var d = v.map(function (p, i) { return (i ? 'L' : 'M') + p[0] + ' ' + p[1]; }).join(' ') + (c.cerrado ? ' Z' : '');
      el('path', { d: d, fill: c.cerrado && activa ? col : 'none', 'fill-opacity': .14, stroke: col, 'stroke-width': w, 'stroke-dasharray': activa ? '' : '6 4', 'stroke-linejoin': 'round', 'pointer-events': 'none' }, g);
      if (activa) v.forEach(function (p, i) {
        var h = el('circle', { cx: p[0], cy: p[1], r: 7, fill: i === sel ? '#fff' : col, stroke: '#000', 'stroke-width': 1.5, 'data-i': i, style: 'cursor:grab' }, g);
        var tx = el('text', { x: p[0] + 9, y: p[1] - 8, fill: '#fff', 'font-size': 11, 'pointer-events': 'none', style: 'paint-order:stroke;stroke:#000;stroke-width:3px' }, g); tx.textContent = i + 1;
      });
      else { var tt = el('text', { x: v[0][0] + 6, y: v[0][1] - 6, fill: col, 'font-size': 11, 'pointer-events': 'none', style: 'paint-order:stroke;stroke:#000;stroke-width:3px' }, g); tt.textContent = c.nombre; }
    } else if (c.tipo === 'punto') {
      if (v.r) el('circle', { cx: v.x, cy: v.y, r: v.r, fill: col, 'fill-opacity': .1, stroke: col, 'stroke-width': 2, 'stroke-dasharray': '7 5', 'pointer-events': 'none' }, g);
      if (v.w) el('rect', { x: v.x - v.w / 2, y: v.y - v.w * 0.8, width: v.w, height: v.w * 0.8, fill: col, 'fill-opacity': .1, stroke: col, 'stroke-width': 2, 'stroke-dasharray': '7 5', 'pointer-events': 'none' }, g);
      el('line', { x1: v.x - 12, y1: v.y, x2: v.x + 12, y2: v.y, stroke: col, 'stroke-width': 2, 'pointer-events': 'none' }, g); el('line', { x1: v.x, y1: v.y - 12, x2: v.x, y2: v.y + 12, stroke: col, 'stroke-width': 2, 'pointer-events': 'none' }, g);
      if (activa) el('circle', { cx: v.x, cy: v.y, r: 8, fill: col, stroke: '#000', 'stroke-width': 1.5, 'data-i': 0, style: 'cursor:grab' }, g);
      else { var t3 = el('text', { x: v.x + 10, y: v.y - 8, fill: col, 'font-size': 11, 'pointer-events': 'none', style: 'paint-order:stroke;stroke:#000;stroke-width:3px' }, g); t3.textContent = c.nombre; }
    } else if (c.tipo === 'elipse') {
      el('ellipse', { cx: v.x, cy: v.y, rx: v.rx, ry: v.ry, fill: col, 'fill-opacity': .08, stroke: col, 'stroke-width': w, 'stroke-dasharray': activa ? '' : '6 4', 'pointer-events': 'none' }, g);
      if (activa) { el('circle', { cx: v.x, cy: v.y, r: 8, fill: col, stroke: '#000', 'stroke-width': 1.5, 'data-i': 0, style: 'cursor:grab' }, g); [[v.x + v.rx, v.y, 1], [v.x, v.y + v.ry, 2]].forEach(function (p) { el('rect', { x: p[0] - 7, y: p[1] - 7, width: 14, height: 14, transform: 'rotate(45 ' + p[0] + ' ' + p[1] + ')', fill: '#fff', stroke: '#000', 'stroke-width': 1.5, 'data-i': p[2], style: 'cursor:grab' }, g); }); }
    }
  }
  function distSeg(p, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)); return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy)); }
  function marcar() { sucio = true; if (panel) { panel.querySelector('[data-x=estado]').textContent = '● sin guardar'; } }
  function mover(ev) {
    var p = aBase(ev), lab = panel && panel.querySelector('[data-x=xy]'); if (lab) lab.textContent = 'x ' + p[0] + ' · y ' + p[1];
    if (!arr) return;
    var c = actual;
    if (c.tipo === 'poligono' || c.tipo === 'linea') val[arr.i] = p;
    else if (c.tipo === 'punto') { val.x = p[0]; val.y = p[1]; }
    else if (c.tipo === 'elipse') { if (arr.i === 0) { val.x = p[0]; val.y = p[1]; } else if (arr.i === 1) val.rx = Math.max(25, Math.abs(p[0] - val.x)); else val.ry = Math.max(12, Math.abs(p[1] - val.y)); }
    marcar(); dibujar();
  }
  function bajar(ev) {
    var h = ev.target.getAttribute && ev.target.getAttribute('data-i');
    if (ev.button === 2) return;
    if (h !== null && h !== undefined) { arr = { i: +h }; sel = +h; ev.preventDefault(); try { svg.setPointerCapture(ev.pointerId); } catch (e) {} dibujar(); return; }
    var p = aBase(ev), c = actual;
    if (c.tipo === 'punto') { val.x = p[0]; val.y = p[1]; marcar(); dibujar(); return; }
    if (c.tipo === 'poligono' || c.tipo === 'linea') {
      var mejor = -1, md = 14, n = val.length, lim = c.cerrado ? n : n - 1;
      for (var i = 0; i < lim; i++) { var d = distSeg(p, val[i], val[(i + 1) % n]); if (d < md) { md = d; mejor = i; } }
      if (mejor >= 0) { val.splice(mejor + 1, 0, p); sel = mejor + 1; } else { val.push(p); sel = val.length - 1; }
      marcar(); dibujar();
    }
  }
  function borrarPunto(ev) {
    ev.preventDefault(); var h = ev.target.getAttribute && ev.target.getAttribute('data-i'); if (h === null || h === undefined) return;
    if ((actual.tipo === 'poligono' || actual.tipo === 'linea') && val.length > minimo(actual)) { val.splice(+h, 1); sel = null; marcar(); dibujar(); }
  }
  function elegir(id) {
    if (sucio && !confirm('Hay cambios sin guardar en esta capa. ¿Descartarlos?')) { panel.querySelector('select').value = actual.id; return; }
    actual = Zonas.capa(id); val = Zonas.get(id); sucio = false; sel = null; arr = null;
    panel.querySelector('[data-x=ayuda]').textContent = actual.ayuda; panel.querySelector('[data-x=estado]').textContent = Zonas.editada(id) ? '✔ editada (guardada en este navegador)' : 'valores originales';
    var ex = panel.querySelector('[data-x=extra]'); ex.innerHTML = '';
    if (actual.tipo === 'punto') ['w', 'r'].forEach(function (k) { if (val[k] !== undefined) { var lb = document.createElement('label'); lb.textContent = (k === 'w' ? 'Ancho (px): ' : 'Radio (px): '); var inp = document.createElement('input'); inp.type = 'number'; inp.min = 20; inp.max = 700; inp.value = val[k]; inp.addEventListener('input', function () { val[k] = Math.max(20, +inp.value || 20); marcar(); dibujar(); }); lb.appendChild(inp); ex.appendChild(lb); } });
    // el panel se pone del lado contrario a la capa para no taparla
    var cx = actual.tipo === 'punto' || actual.tipo === 'elipse' ? val.x : val.reduce(function (s, p) { return s + p[0]; }, 0) / val.length;
    panel.classList.toggle('izq', cx > AN / 2);
    dibujar();
  }
  function guardar(recargar) {
    if (!Zonas.set(actual.id, val)) { alert('Esa capa no es válida (revisa que tenga los puntos mínimos).'); return; }
    sucio = false; panel.querySelector('[data-x=estado]').textContent = '✔ guardada en este navegador'; contar();
    if (recargar) { sessionStorage.setItem('reabrirCiudad', '1'); sessionStorage.setItem('reabrirEditor', actual.id); location.reload(); }
  }
  function contar() { panel.querySelector('[data-x=cuenta]').textContent = Zonas.cambios() ? Zonas.cambios() + ' capa(s) editada(s)' : 'sin cambios guardados'; }
  function descargar() {
    var b = new Blob([JSON.stringify(Zonas.exportar(), null, 1)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'zonas.json'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function copiar() {
    var t = JSON.stringify(Zonas.exportar()); var fin = function () { panel.querySelector('[data-x=estado]').textContent = '📋 copiado'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(fin, function () { prompt('Copia este texto:', t); }); else prompt('Copia este texto:', t);
  }
  function abrir(id) {
    if (panel) return; var ciudad = $('#ciudad'); if (!ciudad) return;
    svg = document.createElementNS(NS, 'svg'); svg.setAttribute('id', 'editorSvg'); svg.setAttribute('viewBox', '0 0 ' + AN + ' ' + AL); svg.setAttribute('preserveAspectRatio', 'none'); ciudad.appendChild(svg);
    svg.addEventListener('pointerdown', bajar); svg.addEventListener('pointermove', mover); svg.addEventListener('pointerup', function () { arr = null; }); svg.addEventListener('contextmenu', borrarPunto);
    panel = document.createElement('aside'); panel.id = 'panelEditor'; panel.setAttribute('aria-label', 'Editor de zonas');
    var grupos = {}; Zonas.capas.forEach(function (c) { (grupos[c.grupo] = grupos[c.grupo] || []).push(c); });
    var opts = Object.keys(grupos).map(function (g) { return '<optgroup label="' + g + '">' + grupos[g].map(function (c) { return '<option value="' + c.id + '">' + c.nombre + '</option>'; }).join('') + '</optgroup>'; }).join('');
    panel.innerHTML = '<div class="pe-cab"><b>✏️ Editor de zonas</b><span><button type="button" class="pe-x" data-x="lado" title="Mover el panel al otro lado">⇄</button><button type="button" class="pe-x" data-x="cerrar" aria-label="Cerrar">✕</button></span></div>' +
      '<select aria-label="Capa a editar">' + opts + '</select><p class="ed-ayuda" data-x="ayuda"></p><div data-x="extra"></div>' +
      '<p class="ed-ayuda">Clic en el mapa: agrega un punto (o lo coloca si es un solo punto). Arrastra un punto para moverlo. Clic derecho sobre un punto: lo borra. Un clic cerca de una línea inserta el punto en medio.</p>' +
      '<p class="ed-xy" data-x="xy">x – · y –</p><p class="ed-estado" data-x="estado"></p>' +
      '<label><input type="checkbox" data-x="todas" checked> ver las demás capas</label><label><input type="checkbox" data-x="rej"> cuadrícula cada 50 px</label>' +
      '<div class="ed-bot"><button type="button" data-x="g">💾 Guardar capa</button><button type="button" data-x="gr">💾 Guardar y recargar el juego</button><button type="button" data-x="d">↩ Descartar cambios</button><button type="button" data-x="o">🧹 Volver al original</button></div>' +
      '<div class="ed-bot"><button type="button" data-x="dl">⬇ Descargar zonas.json</button><button type="button" data-x="cp">📋 Copiar todo (JSON)</button><button type="button" data-x="ot">🗑 Borrar TODAS mis ediciones</button></div><p class="ed-ayuda" data-x="cuenta"></p>';
    document.body.appendChild(panel);
    var sl = panel.querySelector('select'); sl.addEventListener('change', function () { elegir(sl.value); });
    panel.querySelector('[data-x=cerrar]').addEventListener('click', cerrar);
    panel.querySelector('[data-x=lado]').addEventListener('click', function () { panel.classList.toggle('izq'); });
    panel.querySelector('[data-x=todas]').addEventListener('change', function (e) { verTodas = e.target.checked; dibujar(); });
    panel.querySelector('[data-x=rej]').addEventListener('change', function (e) { rejilla = e.target.checked; dibujar(); });
    panel.querySelector('[data-x=g]').addEventListener('click', function () { guardar(false); });
    panel.querySelector('[data-x=gr]').addEventListener('click', function () { guardar(true); });
    panel.querySelector('[data-x=d]').addEventListener('click', function () { sucio = false; elegir(actual.id); });
    panel.querySelector('[data-x=o]').addEventListener('click', function () { if (confirm('¿Volver esta capa a su valor original?')) { Zonas.reset(actual.id); sucio = false; elegir(actual.id); contar(); } });
    panel.querySelector('[data-x=ot]').addEventListener('click', function () { if (confirm('¿Borrar TODAS las zonas que editaste en este navegador?')) { Zonas.resetTodo(); sucio = false; elegir(actual.id); contar(); } });
    panel.querySelector('[data-x=dl]').addEventListener('click', descargar); panel.querySelector('[data-x=cp]').addEventListener('click', copiar);
    var inicio = id || 'campo'; sl.value = inicio; actual = Zonas.capa(inicio); elegir(inicio); contar();
  }
  function cerrar() { if (sucio && !confirm('Hay cambios sin guardar. ¿Cerrar de todos modos?')) return; if (svg) svg.remove(); if (panel) panel.remove(); svg = panel = actual = val = null; sucio = false; }
  window.Editor = {
    abrir: abrir, cerrar: cerrar,
    iniciar: function () { var id = sessionStorage.getItem('reabrirEditor'); if (id) { sessionStorage.removeItem('reabrirEditor'); setTimeout(function () { abrir(id); }, 800); } },
    estaAbierto: function () { return !!panel; }
  };
  window.__editor = { val: function () { return val; }, actual: function () { return actual && actual.id; }, elegir: elegir, guardar: guardar };
})();
