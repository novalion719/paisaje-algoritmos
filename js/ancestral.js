/* La semilla ancestral: los fundadores guardaron semillas que pueden sanar cualquier daño.
   Cuando la Tierra está bien cuidada (50 o más) aparece una semilla dorada en el campo. Para despertarla hay que llevarle agua: un juego de
   girar canales (3 niveles, uno por semilla). Con ella se puede: sanar el cráter de una bomba, o sembrar 3 árboles majestuosos.
   «Nunca más»: árbol en el cráter + que cada edificio golpeado vuelva a tener una estrella.
   h.ancestral = { semillas, nivel: 0-3, arboles: [tipos], t } · h.nunca = { x, y, dan: [ids], arbol } */
(function () {
  'use strict';
  var AN = 1344, AL = 756, CORTO = { piano: 'Artes', receta: 'Cultura', robot: 'Ingeniería', arbol: 'Biología', robots: 'Ética', libro: 'Lenguaje' };
  var TIPOS = [{ n: 'la ceiba de los fundadores' }, { n: 'el guayacán dorado' }, { n: 'el ocobo rosado' }];
  var seed = null, espera = 15, els = [], crater = null, ult = '', fx = null;
  function $(s) { return document.querySelector(s); }
  function pct(v, k) { return (v / k * 100) + '%'; }
  function H() { return Almacen.estado.historia; }
  function cfg() { return Almacen.estado.config; }
  function A() { var h = H(); return (h.ancestral = h.ancestral || { semillas: 0, nivel: 0, arboles: [] }); }
  function crear(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.innerHTML = x; return e; }
  function arbolIMG(k) { return '<img alt="" src="assets/ciudad/majestuoso-' + (k % 3 + 1) + '.webp">'; }

  /* ---------- la semilla dorada en el campo ---------- */
  function aparecer() {
    var z = Zonas.get('semillaAncestral'), x = z.x, y = z.y;   // junto al árbol de Biología, donde se guardan las semillas
    seed = crear('button', 'sem-dorada', '<i></i>🌰'); seed.type = 'button'; seed.setAttribute('aria-label', 'Una semilla dorada muy antigua'); seed.style.left = pct(x, AN); seed.style.top = pct(y, AL); seed.addEventListener('click', function (e) { e.stopPropagation(); if (window.Luces && Luces.hay('agua')) { fx.melo('El agua que trajiste de la montaña ya llega hasta aquí.'); ganar(); } else canales(A().nivel, ganar); }); $('#torreCapa').appendChild(seed); fx.estallido(x, y, '#ffe680', 40); Sonidos.efecto('estrella', cfg()); fx.melo('Algo dorado brilla junto al árbol de Biología…');
  }
  function ganar() {
    var a = A(); a.semillas++; a.nivel++; espera = 120; Almacen.guardar(); if (seed) { seed.remove(); seed = null; }
    fx.aviso({ icono: '🌰', titulo: '¡Una semilla ancestral!', texto: H().nunca && !H().nunca.arbol ? 'Los fundadores la guardaban para sanar la tierra. Siémbrala en el cráter.' : 'Los fundadores la guardaban para sanar la tierra. Siémbrala donde veas un círculo de luz.' }); pintar(true);
  }

  /* ---------- el juego de los canales ---------- */
  var LADOS = [[0, -1], [1, 0], [0, 1], [-1, 0]];   // arriba, derecha, abajo, izquierda
  function canales(nivel, alGanar) {
    var C = [4, 5, 6][nivel] || 6, F = [3, 4, 4][nivel] || 4, ov = crear('div', 'bomba-ov'), c = crear('div', 'bomba-caja canales'); ov.appendChild(c); document.body.appendChild(ov);
    // camino al azar desde la izquierda hasta la semilla, a la derecha
    var y = Math.floor(Math.random() * F), x = 0, cam = [[0, y]], visto = {}; visto['0,' + y] = 1; var guardia = 0;
    while (x < C - 1 && guardia++ < 400) { var op = [[1, 0], [0, 1], [0, -1]].filter(function (d) { var nx = x + d[0], ny = y + d[1]; return nx < C && ny >= 0 && ny < F && !visto[nx + ',' + ny]; }); if (!op.length) { x++; } else { var d = op[Math.floor(Math.random() * op.length)]; x += d[0]; y += d[1]; } if (!visto[x + ',' + y]) { visto[x + ',' + y] = 1; cam.push([x, y]); } }
    var G = []; for (var j = 0; j < F; j++) { G.push([]); for (var i = 0; i < C; i++) G[j].push({ t: Math.random() < 0.5 ? 'r' : 'c', g: Math.floor(Math.random() * 4) }); }
    cam.forEach(function (p, k) { var a = k ? cam[k - 1] : [-1, p[1]], b = k < cam.length - 1 ? cam[k + 1] : [C, p[1]], ds = [a, b].map(function (q) { return LADOS.findIndex(function (l) { return l[0] === q[0] - p[0] && l[1] === q[1] - p[1]; }); }), z = G[p[1]][p[0]]; z.t = Math.abs(ds[0] - ds[1]) === 2 ? 'r' : 'c'; z.g = Math.floor(Math.random() * 4); });
    var ini = cam[0][1], fin = cam[cam.length - 1][1];
    function abre(z) { return (z.t === 'r' ? [0, 2] : [0, 1]).map(function (l) { return (l + z.g) % 4; }); }
    function agua() { var M = {}, px = 0, py = ini, ent = 3, ok = false, n = 0; while (n++ < 99) { if (px < 0 || px >= C || py < 0 || py >= F) { ok = px === C && py === fin; break; } var z = G[py][px], ab = abre(z); if (ab.indexOf(ent) < 0 || M[px + ',' + py]) break; M[px + ',' + py] = 1; var s = ab[0] === ent ? ab[1] : ab[0]; px += LADOS[s][0]; py += LADOS[s][1]; ent = (s + 2) % 4; } return { m: M, ok: ok }; }
    function pinta() {
      var w = agua(), S = 70, s = '<svg viewBox="-70 0 ' + (C * S + 140) + ' ' + F * S + '" role="group" aria-label="Canales de agua">'; s += '<text x="-38" y="' + (ini * S + 46) + '" font-size="38" text-anchor="middle">💧</text><text x="' + (C * S + 36) + '" y="' + (fin * S + 48) + '" font-size="' + (w.ok ? 48 : 34) + '" text-anchor="middle">' + (w.ok ? '🌱' : '🌰') + '</text>';
      for (var j = 0; j < F; j++) for (var i = 0; i < C; i++) { var z = G[j][i], on = w.m[i + ',' + j]; s += '<g data-i="' + i + '" data-j="' + j + '" transform="translate(' + (i * S + 35) + ' ' + (j * S + 35) + ')" class="cel"><rect x="-33" y="-33" width="66" height="66" rx="9" fill="#8a5f35"/><g style="transform:rotate(' + z.g * 90 + 'deg)"><path d="' + (z.t === 'r' ? 'M0 -34V34' : 'M0 -34Q0 0 34 0') + '" fill="none" stroke="#5c3d20" stroke-width="26"/><path d="' + (z.t === 'r' ? 'M0 -34V34' : 'M0 -34Q0 0 34 0') + '" fill="none" stroke="' + (on ? '#4fc3ff' : '#c9a273') + '" stroke-width="17"/></g></g>'; }
      c.querySelector('.can-mesa').innerHTML = s + '</svg>'; return w.ok;
    }
    c.innerHTML = '<h2>🌰 La semilla ancestral</h2><p>Gira los canales para que el agua llegue a la semilla.</p><div class="can-mesa"></div><div class="bomba-pie"><button type="button" class="bomba-sec">Después</button></div>'; c.querySelector('.bomba-sec').addEventListener('click', function () { ov.remove(); }); var listo = false; if (pinta()) { G[cam[0][1]][0].g++; pinta(); }
    c.querySelector('.can-mesa').addEventListener('click', function (e) { var g = e.target.closest('.cel'); if (!g || listo) return; G[+g.dataset.j][+g.dataset.i].g++; Sonidos.efecto('chispa', cfg()); if (pinta()) { listo = true; Sonidos.efecto('final', cfg()); setTimeout(function () { ov.remove(); alGanar(); }, 1300); } });
    ov.__resolver = function () { cam.forEach(function (p, k) { var a = k ? cam[k - 1] : [-1, p[1]], b = k < cam.length - 1 ? cam[k + 1] : [C, p[1]], ds = [a, b].map(function (q) { return LADOS.findIndex(function (l) { return l[0] === q[0] - p[0] && l[1] === q[1] - p[1]; }); }).sort().join(), z = G[p[1]][p[0]]; for (var g = 0; g < 4; g++) { z.g = g; if (abre(z).sort().join() === ds) break; } }); return pinta(); }; return ov;
  }

  /* ---------- sembrarla: en el cráter o en los tres lugares de luz ---------- */
  function sembrar(x, y, k) { var a = A(); if (a.semillas < 1) return false; a.semillas--; fx.onda(x, y, 220, 1.4, '#ffe680', 5); fx.estallido(x, y - 20, '#9dff8a', 80); fx.temblor(300); Sonidos.efecto('final', cfg()); return true; }
  function pintar(forzar) {
    var h = H(), a = A(), n = h.nunca, L = Zonas.get('majestuosos'), k = [a.semillas > 0, a.arboles.join(), n ? n.x + ',' + n.y + ',' + n.arbol + faltan().edif.join() : '', !!(h.apoc && h.apoc.fase), Ciudad.creada()].join('|'); if (k === ult && !forzar) return; ult = k; els.forEach(function (e) { e.remove(); }); els = []; if (!Ciudad.creada()) return; var cap = $('#torreCapa');
    function pon(cls, html, x, y, f, lab) { var e = crear(f ? 'button' : 'div', cls, html); if (f) { e.type = 'button'; e.setAttribute('aria-label', lab); e.addEventListener('click', function (ev) { ev.stopPropagation(); f(); }); } e.style.left = pct(x, AN); e.style.top = pct(y, AL); (cls.indexOf('majestuoso') >= 0 || cls === 'an-crater' ? $('#carrosAtras').parentNode.insertBefore(e, $('#carrosAtras')) : cap.appendChild(e)); els.push(e); return e; }
    L.forEach(function (p, i) { if (a.arboles.indexOf(i) >= 0) pon('majestuoso', arbolIMG(i), p[0], p[1]); else if (a.semillas > 0 && !(n && !n.arbol)) pon('an-lugar', '<span>🌰 Sembrar</span>', p[0], p[1], function () { if (!sembrar(p[0], p[1])) return; a.arboles.push(i); Almacen.guardar(); fx.melo('Creció ' + TIPOS[i].n + '. La Tierra es más fuerte.'); pintar(true); if (window.Salud) Salud.actualizar(); }, 'Sembrar aquí un árbol majestuoso'); });
    if (n && !(h.apoc && h.apoc.fase)) { pon('an-crater' + (n.arbol ? ' sana' : ''), '<img alt="" src="assets/ciudad/crater.webp">', n.x, n.y); if (n.arbol) pon('majestuoso', arbolIMG(1), n.x, n.y); var f = faltan(); if (f.arbol || f.edif.length) pon('nm-boton', f.arbol ? (a.semillas > 0 ? '🌰 Sanar el cráter' : '🕳️ ¿Cómo se sana esto?') : '⭐ Falta ' + CORTO[f.edif[0]], n.x, n.y + 34, clicCrater, 'El cráter de la bomba'); }
  }
  function faltan() { var n = H().nunca, a = Almacen.estado.actividades; return n ? { arbol: !n.arbol, edif: n.dan.filter(function (id) { return a[id].estrellas < 1; }) } : { arbol: false, edif: [] }; }
  function clicCrater() {
    var n = H().nunca, f = faltan(); if (!n) return; if (f.arbol) { if (!sembrar(n.x, n.y)) { fx.melo('Dicen que los fundadores tenían una semilla capaz de sanar cualquier cosa. Aparece cuando la tierra está bien cuidada: sube la Tierra a 50.'); return; } n.arbol = true; Almacen.guardar(); fx.melo('Donde hubo un cráter crece un árbol dorado.'); pintar(true); revisar(); return; }
    fx.melo(CORTO[f.edif[0]] + ' se quedó sin estrellas por la bomba. Juega allí y gánale una.');
  }
  function revisar() { var n = H().nunca, f = faltan(); if (!n || f.arbol || f.edif.length || (H().apoc && H().apoc.fase)) return; var x = n.x, y = n.y; A().curados = (A().curados || []).concat([[x, y]]); H().nunca = null; Almacen.guardar(); Apoc.cartel(x, y); ult = ''; pintar(true); }
  window.Ancestral = {
    crater: function (x, y, dan) { H().nunca = { x: Math.max(80, Math.min(1264, Math.round(x))), y: Math.max(180, Math.min(690, Math.round(y))), dan: dan.slice(), arbol: false }; Almacen.guardar(); },
    objetivo: function () { var f = faltan(); return f.arbol ? (A().semillas > 0 ? '🌰 Siembra la semilla ancestral en el cráter.' : '🕳️ El cráter se puede sanar: cuida la Tierra (50) y busca la semilla ancestral.') : '🕊️ Para el cartel «Nunca más», gana una estrella en ' + (f.edif[0] ? CORTO[f.edif[0]] : 'los edificios golpeados') + '.'; },
    faltan: faltan, pintar: pintar, canales: canales, bono: function () { return A().arboles.length * 5; }, semilla: function () { return seed; }, espera: function (v) { espera = v; },
    paso: function (dt) { if (!Ciudad.creada()) return; var h = H(), a = A(); if (!seed && a.nivel < 3 && !a.semillas && !h.corrupcion && !(h.apoc && h.apoc.fase) && Salud.tierra() >= 50) { espera -= dt; if (espera <= 0) aparecer(); } pintar(); revisar(); },
    iniciar: function () { fx = Retos.fx; }
  };
})();
