/* La semilla ancestral: viene del primer árbol, el que alguien regó entre la ceniza, y puede sanar la tierra.
   Cuando la Tierra está bien cuidada (50 o más) despierta una semilla dorada junto al árbol de Biología, y el mensaje dice por qué. Para despertarla hay que llevarle agua: un juego de
   girar canales (3 niveles, uno por semilla). Con ella se puede: sanar el cráter de una bomba, o sembrar 3 árboles majestuosos.
   «Nunca más»: árbol en el cráter + que cada edificio golpeado vuelva a tener una estrella.
   Cada árbol majestuoso da una fruta dorada: 3 de comida para el edificio que menos tiene.
   h.ancestral = { semillas, nivel: 0-3, arboles: [tipos], fr: [árboles con fruta] } · h.nunca = { x, y, dan: [ids], arbol } */
(function () {
  'use strict';
  var AN = 1344, AL = 756, CORTO = { piano: 'Artes', receta: 'Cultura', robot: 'Ingeniería', arbol: 'Biología', robots: 'Ética', libro: 'Lenguaje' };
  var TIPOS = [{ n: 'la ceiba de los fundadores' }, { n: 'el guayacán dorado' }, { n: 'el ocobo rosado' }];
  var seed = null, espera = 3, els = [], crater = null, ult = '', fx = null;
  function $(s) { return document.querySelector(s); }
  function pct(v, k) { return (v / k * 100) + '%'; }
  function H() { return Almacen.estado.historia; }
  function cfg() { return Almacen.estado.config; }
  function A() { var h = H(); return (h.ancestral = h.ancestral || { semillas: 0, nivel: 0, arboles: [] }); }
  function crear(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.innerHTML = x; return e; }
  function arbolIMG(k) { return '<img alt="" src="assets/ciudad/majestuoso-' + (k % 3 + 1) + '.webp">'; }

  /* ---------- la semilla dorada en el campo ---------- */
  function aparecer() {
    var z = Zonas.get('semillaAncestral'), x = z.x, y = z.y, otra = A().nivel > 0;   // junto al árbol de Biología, donde se guardan las semillas
    seed = crear('button', 'sem-dorada', '<i></i>🌰'); seed.type = 'button'; seed.setAttribute('aria-label', 'Una semilla dorada muy antigua'); seed.style.left = pct(x, AN); seed.style.top = pct(y, AL);
    seed.addEventListener('click', function (e) { e.stopPropagation(); if (document.querySelector('.bomba-ov')) return; if (window.Luces && Luces.hay('agua')) { fx.melo('El agua que trajiste de la montaña ya llega hasta aquí: la semilla despertó sola.'); ganar(); } else canales(A().nivel, ganar); });
    $('#torreCapa').appendChild(seed); fx.estallido(x, y, '#ffe680', 40); fx.onda(x, y, 150, 1.4, '#ffe680', 4); Sonidos.efecto('estrella', cfg());
    fx.melo(otra ? 'La tierra sigue sana: junto al árbol de Biología despertó otra semilla antigua.' : 'La tierra está sana. Algo antiguo despertó junto al árbol de Biología.');
  }
  function ganar() {
    var a = A(), h = H(), cr = h.nunca && !h.nunca.arbol; a.semillas++; a.nivel++; espera = 120; Almacen.guardar(); if (seed) { seed.remove(); seed = null; }
    fx.aviso({ icono: '🌰', titulo: '¡Una semilla ancestral!', texto: 'Viene del primer árbol, el que alguien regó entre la ceniza. ' + (cr ? 'Siémbrala en el cráter.' : 'Siémbrala donde veas un círculo de luz.') }); pintar(true); senala(3);
  }
  // al cerrar el aviso, los lugares donde se puede sembrar se señalan con ondas de luz
  function senala(veces) {
    if (!A().semillas) return; if (document.querySelector('.ret-aviso, .bomba-ov')) { setTimeout(function () { senala(veces); }, 500); return; }
    lugares().forEach(function (p) { fx.onda(p[0], p[1], 170, 1.5, '#ffe680', 5); }); if (veces > 1) setTimeout(function () { senala(veces - 1); }, 1500);
  }
  function lugares() { var h = H(), a = A(); return h.nunca && !h.nunca.arbol ? [[h.nunca.x, h.nunca.y]] : Zonas.get('majestuosos').filter(function (p, i) { return a.arboles.indexOf(i) < 0; }); }

  /* ---------- el juego de los canales ---------- */
  var LADOS = [[0, -1], [1, 0], [0, 1], [-1, 0]];   // arriba, derecha, abajo, izquierda
  function canales(nivel, alGanar) {
    var C = [4, 5, 6][nivel] || 6, F = [3, 4, 4][nivel] || 4, ov = crear('div', 'bomba-ov'), c = crear('div', 'bomba-caja canales'), S = 70, listo = false; ov.appendChild(c); document.body.appendChild(ov);
    // camino al azar desde la izquierda hasta la semilla, a la derecha
    var y = Math.floor(Math.random() * F), x = 0, cam = [[0, y]], visto = {}; visto['0,' + y] = 1;
    while (x < C - 1) { var op = [[1, 0], [0, 1], [0, -1]].filter(function (d) { var nx = x + d[0], ny = y + d[1]; return nx < C && ny >= 0 && ny < F && !visto[nx + ',' + ny]; }), d = op[Math.floor(Math.random() * op.length)]; x += d[0]; y += d[1]; visto[x + ',' + y] = 1; cam.push([x, y]); }
    var G = [], ini = cam[0][1], fin = cam[cam.length - 1][1]; for (var j = 0; j < F; j++) { G.push([]); for (var i = 0; i < C; i++) G[j].push({ t: Math.random() < 0.5 ? 'r' : 'c', g: 0 }); }
    cam.forEach(function (p, k) { var L = bocas(k); G[p[1]][p[0]].t = Math.abs(L[0] - L[1]) === 2 ? 'r' : 'c'; });
    function bocas(k) { var p = cam[k], a = k ? cam[k - 1] : [-1, p[1]], b = k < cam.length - 1 ? cam[k + 1] : [C, p[1]]; return [a, b].map(function (q) { return LADOS.findIndex(function (l) { return l[0] === q[0] - p[0] && l[1] === q[1] - p[1]; }); }); }
    function abre(z) { return (z.t === 'r' ? [0, 2] : [0, 1]).map(function (l) { return (l + z.g) % 4; }); }
    function agua() { var M = {}, px = 0, py = ini, ent = 3, ok = false, n = 0; while (n++ < 99) { if (px < 0 || px >= C || py < 0 || py >= F) { ok = px === C && py === fin; break; } var z = G[py][px], ab = abre(z); if (ab.indexOf(ent) < 0 || M[px + ',' + py]) break; M[px + ',' + py] = 1; var s = ab[0] === ent ? ab[1] : ab[0]; px += LADOS[s][0]; py += LADOS[s][1]; ent = (s + 2) % 4; } return { m: M, ok: ok }; }
    // nunca empieza resuelto
    do { G.forEach(function (f) { f.forEach(function (z) { z.g = Math.floor(Math.random() * 4); }); }); } while (agua().ok);
    c.innerHTML = '<h2>🌰 La semilla ancestral</h2><p>Viene del primer árbol. Puede sanar un cráter o crecer como árbol majestuoso, que da comida.<br><b>Lleva el agua 💧 hasta la semilla 🌰: toca una pieza para girarla.</b></p><div class="can-mesa"></div><p class="can-dice" role="status"></p><div class="bomba-pie"><button type="button" class="bomba-sec">Después</button></div>';
    var h = '<svg viewBox="-70 0 ' + (C * S + 140) + ' ' + F * S + '" role="group" aria-label="Canales de agua"><text x="-38" y="' + (ini * S + 46) + '" font-size="38" text-anchor="middle">💧</text><path d="M-16 ' + (ini * S + 35) + 'H-3" stroke="#4fc3ff" stroke-width="12"/><text class="sem" x="' + (C * S + 36) + '" y="' + (fin * S + 48) + '" font-size="34" text-anchor="middle">🌰</text>';
    for (j = 0; j < F; j++) for (i = 0; i < C; i++) { var tr = G[j][i].t === 'r' ? 'M0 -34V34' : 'M0 -34Q0 0 34 0'; h += '<g data-i="' + i + '" data-j="' + j + '" transform="translate(' + (i * S + 35) + ' ' + (j * S + 35) + ')" class="cel" role="button" tabindex="0" aria-label="Canal ' + (G[j][i].t === 'r' ? 'recto' : 'curvo') + ', fila ' + (j + 1) + ', columna ' + (i + 1) + '"><rect x="-33" y="-33" width="66" height="66" rx="9" fill="#8a5f35"/><g class="gi"><path d="' + tr + '" fill="none" stroke="#5c3d20" stroke-width="26"/><path class="ag" d="' + tr + '" fill="none" stroke="#c9a273" stroke-width="17"/></g></g>'; }
    var mesa = c.querySelector('.can-mesa'), dice = c.querySelector('.can-dice'); mesa.innerHTML = h + '</svg>';
    function pinta() {
      var w = agua(), n = Object.keys(w.m).length; mesa.querySelectorAll('.cel').forEach(function (e) { var z = G[+e.dataset.j][+e.dataset.i]; e.querySelector('.gi').style.transform = 'rotate(' + z.g * 90 + 'deg)'; e.querySelector('.ag').setAttribute('stroke', w.m[e.dataset.i + ',' + e.dataset.j] ? '#4fc3ff' : '#c9a273'); });
      var t = mesa.querySelector('.sem'); t.textContent = w.ok ? '🌱' : '🌰'; t.setAttribute('font-size', w.ok ? 48 : 34); dice.textContent = w.ok ? '¡El agua llegó! La semilla despierta.' : (n ? 'El agua ya pasa por ' + n + (n === 1 ? ' pieza.' : ' piezas.') : 'El agua entra por la gota: gira la pieza que tiene al lado.'); return w.ok;
    }
    function gira(g) { if (!g || listo) return; G[+g.dataset.j][+g.dataset.i].g++; Sonidos.efecto('chispa', cfg()); if (pinta()) { listo = true; Sonidos.efecto('final', cfg()); setTimeout(function () { if (!ov.isConnected) return; ov.remove(); alGanar(); }, 1300); } }
    mesa.addEventListener('click', function (e) { gira(e.target.closest('.cel')); }); mesa.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); gira(e.target.closest('.cel')); } });
    c.querySelector('.bomba-sec').addEventListener('click', function () { if (!listo) ov.remove(); }); addEventListener('keydown', function esc(e) { if (!ov.isConnected) removeEventListener('keydown', esc); else if (e.key === 'Escape' && !listo) ov.remove(); }); pinta();
    ov.__resolver = function () { cam.forEach(function (p, k) { var ds = bocas(k).sort().join(), z = G[p[1]][p[0]]; for (var g = 0; g < 4; g++) { z.g = g; if (abre(z).sort().join() === ds) break; } }); return pinta(); }; return ov;
  }

  /* ---------- la fruta dorada: cada árbol da una cada 60 a 90 s (máximo una por árbol) ----------
     Tocarla lleva 3 de comida al edificio que menos tiene; si a ninguno le falta, va al granero. a.fr = árboles con fruta lista */
  var FRUTO = 3, tFr = {}, colgadas = {};
  function plazo() { return 60 + Math.random() * 30; }
  function frutos() { var a = A(); a.fr = (a.fr || []).filter(function (i) { return a.arboles.indexOf(i) >= 0; }); return a.fr; }
  function calma() { var h = H(); return Ciudad.creada() && !(h.apoc && h.apoc.fase) && !(window.Mundo && Mundo.muerto()); }
  function madurar(dt) { var a = A(), L = frutos(); a.arboles.forEach(function (i) { if (L.indexOf(i) >= 0) return; if (tFr[i] === undefined) tFr[i] = plazo(); tFr[i] -= dt; if (tFr[i] <= 0) { delete tFr[i]; L.push(i); Almacen.guardar(); var p = Zonas.get('majestuosos')[i]; fx.estallido(p[0], p[1] - 78, '#ffd23c', 14); if (!a.vioFruta) { a.vioFruta = 1; Almacen.guardar(); fx.melo('Un árbol majestuoso dio una fruta dorada. Tócala.'); } } }); }
  function colgar() {
    var L = calma() ? frutos() : [], cap = $('#torreCapa'); Object.keys(colgadas).forEach(function (i) { if (L.indexOf(+i) < 0 || !colgadas[i].isConnected) { colgadas[i].remove(); delete colgadas[i]; } });
    L.forEach(function (i) { if (colgadas[i]) return; var p = Zonas.get('majestuosos')[i], b = colgadas[i] = crear('button', 'fruta-oro', '<i></i><span>🍐</span>'); b.type = 'button'; b.setAttribute('aria-label', 'Una fruta dorada lista para recoger'); b.style.left = pct(p[0], AN); b.style.top = pct(p[1] - 78, AL); b.addEventListener('click', function (e) { e.stopPropagation(); recoger(i); }); cap.appendChild(b); });
  }
  function recoger(i) {
    var a = A(), L = frutos(), k = L.indexOf(i); if (k < 0) return; L.splice(k, 1); tFr[i] = plazo(); Almacen.guardar(); colgar();
    var p = Zonas.get('majestuosos')[i], id = Energia.falta(), T = Torre.puntos(), q = id && T ? T.top[id] : null, g = Zonas.get('campos'), m = q ? [q[0], q[1] + 40] : (g && g[0] ? [prom(g[0], 0), prom(g[0], 1)] : [T.cx, T.cy]), hecho = false; Sonidos.efecto('moneda', cfg()); fx.estallido(p[0], p[1] - 78, '#ffd23c', 20);
    function llega() { if (hecho) return; hecho = true; if (id) Energia.dar(id, FRUTO, '🍐'); else if (Energia.guardar) Energia.guardar(FRUTO); fx.estallido(m[0], m[1], '#ffd23c', 18); if (!a.dijoFruta) { a.dijoFruta = 1; Almacen.guardar(); fx.melo('La fruta dorada vale ' + FRUTO + ' 🍎. ' + (id ? 'Fue a ' + CORTO[id] + ', el edificio que menos comida tenía.' : 'Todos tenían comida: quedó en el granero.')); } }
    if (cfg().animaciones === false) { llega(); return; }
    var v = crear('div', 'fruta-vuela', '🍐'); v.style.left = pct(p[0], AN); v.style.top = pct(p[1] - 78, AL); $('#torreCapa').appendChild(v);
    if (v.animate) v.animate([{ left: pct(p[0], AN), top: pct(p[1] - 78, AL), scale: 1 }, { left: pct((p[0] + m[0]) / 2, AN), top: pct(Math.min(p[1], m[1]) - 110, AL), scale: 1.5 }, { left: pct(m[0], AN), top: pct(m[1], AL), scale: 0.8 }], { duration: 1300, easing: 'ease-in-out', fill: 'forwards' });
    setTimeout(function () { v.remove(); llega(); }, 1320);
  }
  function prom(L, k) { return L.reduce(function (s, p) { return s + p[k]; }, 0) / L.length; }

  /* ---------- sembrarla: en el cráter o en los tres lugares de luz ---------- */
  function sembrar(x, y, k) { var a = A(); if (a.semillas < 1) return false; a.semillas--; fx.onda(x, y, 220, 1.4, '#ffe680', 5); fx.estallido(x, y - 20, '#9dff8a', 80); fx.temblor(300); Sonidos.efecto('final', cfg()); return true; }
  function pintar(forzar) {
    var h = H(), a = A(), n = h.nunca, L = Zonas.get('majestuosos'), k = [a.semillas > 0, a.arboles.join(), n ? n.x + ',' + n.y + ',' + n.arbol + faltan().edif.join() : '', !!(h.apoc && h.apoc.fase), Ciudad.creada()].join('|'); if (k === ult && !forzar) return; ult = k; els.forEach(function (e) { e.remove(); }); els = []; if (!Ciudad.creada()) return; var cap = $('#torreCapa');
    function pon(cls, html, x, y, f, lab) { var e = crear(f ? 'button' : 'div', cls, html); if (f) { e.type = 'button'; e.setAttribute('aria-label', lab); e.addEventListener('click', function (ev) { ev.stopPropagation(); f(); }); } e.style.left = pct(x, AN); e.style.top = pct(y, AL); (cls.indexOf('majestuoso') >= 0 || cls === 'an-crater' ? $('#carrosAtras').parentNode.insertBefore(e, $('#carrosAtras')) : cap.appendChild(e)); els.push(e); return e; }
    L.forEach(function (p, i) { if (a.arboles.indexOf(i) >= 0) pon('majestuoso', arbolIMG(i), p[0], p[1]); else if (a.semillas > 0 && !(n && !n.arbol)) pon('an-lugar', '<span>🌰 Sembrar</span>', p[0], p[1], function () { if (!sembrar(p[0], p[1])) return; a.arboles.push(i); Almacen.guardar(); fx.melo('Creció ' + TIPOS[i].n + '. Sube la Tierra y, cada cierto tiempo, dará una fruta dorada: tócala.'); pintar(true); if (window.Salud) Salud.actualizar(); }, 'Sembrar aquí un árbol majestuoso'); });
    if (n && !(h.apoc && h.apoc.fase)) { pon('an-crater' + (n.arbol ? ' sana' : ''), '<img alt="" src="assets/ciudad/crater.webp">', n.x, n.y); if (n.arbol) pon('majestuoso', arbolIMG(1), n.x, n.y); var f = faltan(); if (f.arbol || f.edif.length) pon('nm-boton', f.arbol ? (a.semillas > 0 ? '🌰 Sanar el cráter' : '🕳️ ¿Cómo se sana esto?') : '⭐ Falta ' + CORTO[f.edif[0]], n.x, n.y + 34, clicCrater, 'El cráter de la bomba'); }
  }
  function faltan() { var n = H().nunca, a = Almacen.estado.actividades; return n ? { arbol: !n.arbol, edif: n.dan.filter(function (id) { return a[id].estrellas < 1; }) } : { arbol: false, edif: [] }; }
  function clicCrater() {
    var n = H().nunca, f = faltan(); if (!n) return; if (f.arbol) { if (!sembrar(n.x, n.y)) { fx.melo('Dicen que el primer árbol dejó una semilla capaz de sanar la tierra. Despierta cuando la Tierra llega a 50.'); return; } n.arbol = true; Almacen.guardar(); fx.melo('Donde hubo un cráter crece un árbol dorado.'); pintar(true); revisar(); return; }
    fx.melo(CORTO[f.edif[0]] + ' se quedó sin estrellas por la bomba. Juega allí y gánale una.');
  }
  function revisar() { var n = H().nunca, f = faltan(); if (!n || f.arbol || f.edif.length || (H().apoc && H().apoc.fase)) return; var x = n.x, y = n.y; A().curados = (A().curados || []).concat([[x, y]]); H().nunca = null; Almacen.guardar(); Apoc.cartel(x, y); ult = ''; pintar(true); }
  window.Ancestral = {
    crater: function (x, y, dan) { H().nunca = { x: Math.max(80, Math.min(1264, Math.round(x))), y: Math.max(180, Math.min(690, Math.round(y))), dan: dan.slice(), arbol: false }; Almacen.guardar(); },
    objetivo: function () { var f = faltan(); return f.arbol ? (A().semillas > 0 ? '🌰 Siembra la semilla ancestral en el cráter.' : '🕳️ El cráter se puede sanar: cuida la Tierra (50) y busca la semilla ancestral.') : '🕊️ Para el cartel «Nunca más», gana una estrella en ' + (f.edif[0] ? CORTO[f.edif[0]] : 'los edificios golpeados') + '.'; },
    faltan: faltan, pintar: pintar, canales: canales, bono: function () { return A().arboles.length * 5; }, semilla: function () { return seed; }, frutos: function () { return frutos().slice(); }, madura: function () { A().arboles.forEach(function (i) { tFr[i] = 0; }); }, espera: function (v) { espera = v; },
    paso: function (dt) { if (!Ciudad.creada()) return; var h = H(), a = A(); if (!seed && a.nivel < 3 && !a.semillas && !h.corrupcion && !(h.apoc && h.apoc.fase) && Salud.tierra() >= 50) { espera -= dt; if (espera <= 0) aparecer(); } if (calma()) madurar(dt); colgar(); pintar(); revisar(); },
    iniciar: function () { fx = Retos.fx; }
  };
})();
