/* Motor del "Robot cosechador": simulador de programas, solucionador (menos bloques posibles),
   generador de mapas con solución comprobada, tablero y constructor de órdenes con bloques.
   optimo, expandido, desoptimizar y generarDuelo solo los usa js/reserva/robots.js («Los 3 robots», retirado). */
(function () {
  'use strict';
  var C = window.Comun;

  var DIR = {
    N: { dr: -1, dc: 0, i: '⬆️', nombre: 'arriba', op: 'S' },
    S: { dr: 1,  dc: 0, i: '⬇️', nombre: 'abajo', op: 'N' },
    O: { dr: 0,  dc: -1, i: '⬅️', nombre: 'izquierda', op: 'E' },
    E: { dr: 0,  dc: 1, i: '➡️', nombre: 'derecha', op: 'O' }
  };
  var ORDEN_DIR = ['N', 'S', 'O', 'E'];
  var FRUTAS = ['🍎', '🍌', '🍓', '🍊', '🍇', '🥭'];
  C.DIR = DIR;

  C.nombreBloque = function (b) {
    if (b.t === 'mov') return DIR[b.d].i;
    if (b.t === 'rep') return DIR[b.d].i + '×' + b.n;
    return DIR[b.d].i + '⏭🪨';
  };
  C.describirBloque = function (b) {
    if (b.t === 'mov') return 'moverse ' + DIR[b.d].nombre;
    if (b.t === 'rep') return 'repetir ' + b.n + ' veces moverse ' + DIR[b.d].nombre;
    return 'avanzar hacia ' + DIR[b.d].nombre + ' hasta la roca';
  };

  /* ---------- Simulador ----------
     mapa: {n, inicio:[r,c], frutas:[[r,c]..], rocas:[[r,c]..]}
     programa: [{t:'mov',d} | {t:'rep',n,d} | {t:'hasta',d}]
     desde (opcional): {r, c, frutas} para seguir a mitad del camino. Devuelve también dónde quedó (fin). */
  C.simular = function (mapa, programa, desde) {
    var rocas = {}; mapa.rocas.forEach(function (p) { rocas[p[0] + ',' + p[1]] = 1; });
    var quedan = desde ? desde.frutas : mapa.frutas;
    var frutas = {}; quedan.forEach(function (p) { frutas[p[0] + ',' + p[1]] = 1; });
    var total = mapa.frutas.length; var rec = total - quedan.length;
    var r = desde ? desde.r : mapa.inicio[0]; var c = desde ? desde.c : mapa.inicio[1];
    var pasos = []; var choque = false; var entregado = false;
    var casa = mapa.casa ? mapa.casa[0] + ',' + mapa.casa[1] : null;
    function libre(rr, cc) { return rr >= 0 && cc >= 0 && rr < mapa.n && cc < mapa.n && !rocas[rr + ',' + cc]; }
    function paso(d, b) {
      var D = DIR[d]; var nr = r + D.dr; var nc = c + D.dc;
      if (!libre(nr, nc)) { pasos.push({ r: r, c: c, b: b, choque: true }); choque = true; return false; }
      r = nr; c = nc;
      var k = r + ',' + c; var f = false;
      if (frutas[k]) { delete frutas[k]; rec++; f = true; }
      var entrega = !!casa && k === casa && rec === total;
      if (entrega) entregado = true;
      pasos.push({ r: r, c: c, b: b, fruta: f, entrega: entrega });
      return !entrega;
    }
    for (var i = 0; i < programa.length && !choque && !entregado; i++) {
      var bl = programa[i];
      if (bl.t === 'mov') paso(bl.d, i);
      else if (bl.t === 'rep') { for (var k = 0; k < bl.n && !choque && !entregado; k++) paso(bl.d, i); }
      else { var D = DIR[bl.d]; var antes = pasos.length; while (!entregado && libre(r + D.dr, c + D.dc)) paso(bl.d, i);
        if (pasos.length === antes) pasos.push({ r: r, c: c, b: i }); }   // ya estaba junto a la roca: se queda, pero la orden se ve
    }
    var ok = casa ? entregado : (rec === total && !choque);
    return { pasos: pasos, recogidas: rec, total: total, choque: choque, entregado: entregado, ok: ok,
      fin: { r: r, c: c, frutas: quedan.filter(function (p) { return frutas[p[0] + ',' + p[1]]; }) } };
  };

  /* ---------- Solucionador: menor número de bloques (mov o repetir hasta 6) ---------- */
  C.optimo = function (mapa, maxK) {
    maxK = maxK || 6;
    var n = mapa.n;
    var rocas = {}; mapa.rocas.forEach(function (p) { rocas[p[0] + ',' + p[1]] = 1; });
    var bit = {}; mapa.frutas.forEach(function (p, i) { bit[p[0] + ',' + p[1]] = 1 << i; });
    var full = (1 << mapa.frutas.length) - 1;
    function libre(r, c) { return r >= 0 && c >= 0 && r < n && c < n && !rocas[r + ',' + c]; }
    var ini = mapa.inicio[0] + ',' + mapa.inicio[1] + ',0';
    var visto = {}; visto[ini] = null;
    var cola = [{ r: mapa.inicio[0], c: mapa.inicio[1], m: 0, k: ini }];
    for (var h = 0; h < cola.length; h++) {
      var s = cola[h];
      if (s.m === full) {
        var prog = []; var k = s.k;
        while (visto[k]) { prog.unshift(visto[k].b); k = visto[k].prev; }
        return prog;
      }
      ORDEN_DIR.forEach(function (d) {
        var D = DIR[d]; var rr = s.r; var cc = s.c; var m = s.m;
        for (var paso = 1; paso <= maxK; paso++) {
          rr += D.dr; cc += D.dc;
          if (!libre(rr, cc)) break;
          m |= (bit[rr + ',' + cc] || 0);
          var clave = rr + ',' + cc + ',' + m;
          if (!(clave in visto)) {
            visto[clave] = { prev: s.k, b: paso === 1 ? { t: 'mov', d: d } : { t: 'rep', n: paso, d: d } };
            cola.push({ r: rr, c: cc, m: m, k: clave });
          }
        }
      });
    }
    return null;
  };

  C.expandido = function (prog) {
    var out = [];
    prog.forEach(function (b) { for (var i = 0; i < (b.t === 'rep' ? b.n : 1); i++) out.push({ t: 'mov', d: b.d }); });
    return out;
  };
  // Parte bloques "repetir" para que el programa use más bloques de lo necesario.
  C.desoptimizar = function (prog, extra) {
    var p = prog.map(function (b) { return { t: b.t, n: b.n, d: b.d }; });
    var agregados = 0;
    while (agregados < extra) {
      var idx = -1; var mejor = 1;
      p.forEach(function (b, i) { if (b.t === 'rep' && b.n > mejor) { mejor = b.n; idx = i; } });
      if (idx === -1) break;
      var b = p[idx];
      var resto = b.n - 1;
      var primero = resto === 1 ? { t: 'mov', d: b.d } : { t: 'rep', n: resto, d: b.d };
      p.splice(idx, 1, primero, { t: 'mov', d: b.d });
      agregados++;
    }
    return { prog: p, agregados: agregados };
  };

  /* ---------- Solucionador con las órdenes permitidas ----------
     orden: {rep: [2, 3…] o null, hasta: bool}. Devuelve el programa con menos bloques (a igualdad, menos pasos)
     que recoge todas las frutas y termina en la casita, o null si el mapa no se puede resolver. */
  C.resolver = function (mapa, orden, desde, tope) {
    var n = mapa.n, casillas = n * n, roca = {}, bit = {}, bloques = [], k;
    mapa.rocas.forEach(function (p) { roca[p[0] * n + p[1]] = 1; });
    mapa.frutas.forEach(function (p, i) { bit[p[0] * n + p[1]] = 1 << i; });
    var casa = mapa.casa[0] * n + mapa.casa[1], todas = (1 << mapa.frutas.length) - 1;
    ORDEN_DIR.forEach(function (d) {
      bloques.push({ t: 'mov', d: d, k: 1 });
      (orden.rep || []).forEach(function (v) { bloques.push({ t: 'rep', n: v, d: d, k: v }); });
      if (orden.hasta) bloques.push({ t: 'hasta', d: d, k: Infinity });
    });
    // estado = casilla + casillas × frutas ya recogidas (en bits)
    var r = desde ? desde.r : mapa.inicio[0], c = desde ? desde.c : mapa.inicio[1], m = todas;
    (desde ? desde.frutas : mapa.frutas).forEach(function (p) { m &= ~bit[p[0] * n + p[1]]; });
    var visto = {}, capa = [{ e: r * n + c + casillas * m, pasos: 0, de: null, b: null }]; visto[capa[0].e] = 1;
    function programa(s) { var l = []; for (; s.de; s = s.de) l.unshift(s.b.t === 'rep' ? { t: 'rep', n: s.b.n, d: s.b.d } : { t: s.b.t, d: s.b.d }); return l; }
    for (var nivel = 0; nivel < (tope || 14) && capa.length; nivel++) {
      var nueva = {}, orden2 = [], mejor = null;
      for (var i = 0; i < capa.length; i++) for (var j = 0; j < bloques.length; j++) {
        var s = capa[i], b = bloques[j], D = DIR[b.d], lugar = s.e % casillas, f = Math.floor(lugar / n), co = lugar % n, mm = Math.floor(s.e / casillas), llego = false;
        for (k = 0; k < b.k; k++) {
          var nf = f + D.dr, nc = co + D.dc;
          if (nf < 0 || nc < 0 || nf >= n || nc >= n || roca[nf * n + nc]) break;
          f = nf; co = nc; mm |= bit[f * n + co] || 0;
          if (f * n + co === casa && mm === todas) { llego = true; k++; break; }
        }
        if (!k || (!llego && b.t !== 'hasta' && k < b.k)) continue;   // no se mueve o choca
        var pasos = s.pasos + k;
        if (llego) { if (!mejor || pasos < mejor.pasos) mejor = { pasos: pasos, de: s, b: b }; continue; }
        var e = f * n + co + casillas * mm;
        if (visto[e]) continue;
        if (!nueva[e]) orden2.push(e); else if (nueva[e].pasos <= pasos) continue;
        nueva[e] = { e: e, pasos: pasos, de: s, b: b };
      }
      if (mejor) return programa(mejor);
      capa = orden2.map(function (x) { visto[x] = 1; return nueva[x]; });
    }
    return null;
  };

  /* ---------- Generador de mapas del cosechador ----------
     q: {n, frutas, rocas:[min,max], pasos:[min,max], bloques:[min,max], rep, hasta, necesita:'rep'|'hasta', holgura}
     Coloca todo al azar y lo resuelve: solo sirve un mapa con solución comprobada, y con los bloques justos + holgura.
     «necesita»: sin esa orden harían falta más bloques, así la idea nueva sirve de verdad. */
  function sinOrden(q) { return { rep: q.necesita === 'rep' ? null : q.rep, hasta: q.necesita === 'hasta' ? false : q.hasta }; }
  C.generarMapa = function (q) {
    var reserva = null;
    function casilla(usadas) { var p, k; do { p = [C.azar(q.n), C.azar(q.n)]; k = p.join(','); } while (usadas[k]); usadas[k] = 1; return p; }
    for (var intento = 0; intento < 1500; intento++) {
      var u = {}, mapa = { n: q.n, inicio: casilla(u), casa: casilla(u), frutas: [], rocas: [], fruta: C.elegir(FRUTAS) }, i;
      for (i = 0; i < q.frutas; i++) mapa.frutas.push(casilla(u));
      var cuantas = C.entre(q.rocas[0], q.rocas[1]);
      for (i = 0; i < cuantas; i++) mapa.rocas.push(casilla(u));
      var sol = C.resolver(mapa, q, null, q.bloques[1]);
      if (!sol) continue;
      var sim = C.simular(mapa, sol);
      if (!sim.ok) continue;
      mapa.solucion = sol; mapa.maxBloques = sol.length + (q.holgura || 0);
      if (sol.length < q.bloques[0]) continue;
      reserva = reserva || mapa;
      if (sim.pasos.length < q.pasos[0] || sim.pasos.length > q.pasos[1]) continue;
      if (q.necesita) {
        if (!sol.some(function (b) { return b.t === q.necesita; })) continue;
        if (C.resolver(mapa, sinOrden(q), null, mapa.maxBloques)) continue;
      }
      return mapa;
    }
    return reserva || mapaFijo(q);
  };
  // último recurso (no debería hacer falta): camino recto por la fila de abajo, sin rocas
  function mapaFijo(q) {
    var f = q.n - 1, mapa = { n: q.n, inicio: [f, 0], casa: [f, q.n - 1], frutas: [], rocas: [], fruta: C.elegir(FRUTAS) };
    for (var i = 1; i < q.n - 1 && i <= q.frutas; i++) mapa.frutas.push([f, i]);
    mapa.solucion = C.resolver(mapa, q); mapa.maxBloques = mapa.solucion.length + (q.holgura || 0) + 2;
    return mapa;
  }

  /* ---------- Pista ----------
     Mira lo que ya está escrito: cuántos bloques sirven y qué camino falta desde ahí. */
  C.pistaRobot = function (mapa, orden, prog, max) {
    if (C.simular(mapa, prog).ok) return { listo: true };
    for (var k = prog.length; k >= 0; k--) {
      var x = C.simular(mapa, prog.slice(0, k));
      if (x.choque || x.entregado) continue;
      var sol = C.resolver(mapa, orden, x.fin);
      if (sol && (!max || k + sol.length <= max)) return { sirven: k, falta: sol, pasos: C.simular(mapa, sol, x.fin).pasos };
    }
    return null;
  };

  /* ---------- Generador para "Los 3 robots" (juego 5) ---------- */
  C.generarDuelo = function (n) {
    for (var intento = 0; intento < 4000; intento++) {
      var ocupadas = {}; var inicio = [C.azar(n), C.azar(n)];
      ocupadas[inicio[0] + ',' + inicio[1]] = 1;
      var frutas = [];
      while (frutas.length < 2) {
        var p = [C.azar(n), C.azar(n)];
        if (!ocupadas[p[0] + ',' + p[1]]) { ocupadas[p[0] + ',' + p[1]] = 1; frutas.push(p); }
      }
      var rocas = []; var cuantas = Math.floor(n * n * 0.14);
      for (var t = 0; t < 200 && rocas.length < cuantas; t++) {
        var q = [C.azar(n), C.azar(n)];
        if (!ocupadas[q[0] + ',' + q[1]]) { ocupadas[q[0] + ',' + q[1]] = 1; rocas.push(q); }
      }
      var mapa = { n: n, inicio: inicio, frutas: frutas, rocas: rocas, fruta: C.elegir(FRUTAS) };
      var opt = C.optimo(mapa, 6);
      if (!opt) continue;
      var exp = C.expandido(opt);
      if (exp.length < opt.length + 4) continue;
      var mejor = C.desoptimizar(opt, 2);
      if (mejor.agregados !== 2) continue;
      var medio = C.desoptimizar(opt, 1);
      if (medio.agregados !== 1) continue;
      // rodeo inútil al inicio: ir a un lado y volver
      var par = null;
      ORDEN_DIR.some(function (d) {
        var rr = inicio[0] + DIR[d].dr; var cc = inicio[1] + DIR[d].dc;
        var libre = rr >= 0 && cc >= 0 && rr < n && cc < n && !rocas.some(function (x) { return x[0] === rr && x[1] === cc; });
        if (libre) { par = [{ t: 'mov', d: d }, { t: 'mov', d: DIR[d].op }]; return true; }
        return false;
      });
      if (!par) continue;
      var rodeo = par.concat(medio.prog);
      var suelto = exp;
      var robots = [
        { prog: mejor.prog, tipo: 'mejor' },
        { prog: rodeo, tipo: 'rodeo' },
        { prog: suelto, tipo: 'suelto' }
      ];
      if (!robots.every(function (r) { return C.simular(mapa, r.prog).ok; })) continue;
      if (!(robots[0].prog.length < robots[1].prog.length && robots[1].prog.length < robots[2].prog.length)) continue;
      mapa.optimo = opt;
      return { mapa: mapa, robots: robots, minimo: opt.length };
    }
    return null;
  };

  /* ---------- Tablero visual ---------- */
  C.tablero = function (mapa) {
    var el = C.el('div', {
      class: 'tablero', style: '--n:' + mapa.n + ';grid-template-columns:repeat(' + mapa.n + ',minmax(0,1fr))', role: 'img',
      'aria-label': 'Tablero de ' + mapa.n + ' por ' + mapa.n + ' casillas con un robot, frutas y rocas'
    });
    var rocas = {}; mapa.rocas.forEach(function (p) { rocas[p[0] + ',' + p[1]] = 1; });
    var frutas = {}; mapa.frutas.forEach(function (p) { frutas[p[0] + ',' + p[1]] = 1; });
    var quitadas = {}; var pos = [mapa.inicio[0], mapa.inicio[1]]; var choque = false; var entregado = false;
    var casa = mapa.casa ? mapa.casa[0] + ',' + mapa.casa[1] : null;
    var celdas = {};
    for (var r = 0; r < mapa.n; r++) for (var c = 0; c < mapa.n; c++) {
      var d = C.el('div', { class: 'celda' }); celdas[r + ',' + c] = d; el.appendChild(d);
    }
    function pintar() {
      Object.keys(celdas).forEach(function (k) {
        var d = celdas[k]; d.className = 'celda'; d.textContent = '';
        if (k === casa && entregado) { d.className = 'celda entregado'; d.textContent = '🏡'; }
        else if (pos[0] + ',' + pos[1] === k) { d.className = 'celda robot' + (choque ? ' choque' : ''); d.textContent = choque ? '💥' : '🤖'; }
        else if (k === casa) { d.className = 'celda casa'; d.textContent = '🏠'; }
        else if (rocas[k]) d.textContent = '🪨';
        else if (frutas[k] && !quitadas[k]) d.textContent = mapa.fruta || '🍎';
      });
    }
    pintar();
    var ruta = null;
    // la pista dibuja el camino: el número dice en qué paso se pisa cada casilla
    function ponerRuta(pasos) {
      Object.keys(celdas).forEach(function (k) { celdas[k].classList.remove('ruta'); celdas[k].removeAttribute('data-paso'); });
      ruta = pasos; if (!pasos) return;
      pasos.forEach(function (p, i) { var d = celdas[p.r + ',' + p.c], v = d.getAttribute('data-paso'); d.classList.add('ruta'); d.setAttribute('data-paso', v ? v + '·' + (i + 1) : String(i + 1)); });
    }
    return {
      el: el, ruta: ponerRuta, conRuta: function () { return !!ruta; },
      mover: function (r, c) { pos = [r, c]; choque = false; pintar(); },
      quitarFruta: function (r, c) { quitadas[r + ',' + c] = 1; },
      chocar: function (r, c) { pos = [r, c]; choque = true; pintar(); },
      entregar: function () { entregado = true; pintar(); },
      reiniciar: function () { pos = [mapa.inicio[0], mapa.inicio[1]]; quitadas = {}; choque = false; entregado = false; pintar(); if (ruta) ponerRuta(ruta); }
    };
  };

  /* ---------- Animación de un programa sobre el tablero ---------- */
  C.correr = function (tab, mapa, programa, o) {
    var res = C.simular(mapa, programa);
    var i = 0; var cancelado = false; var tm;
    tab.reiniciar();
    function sig() {
      if (cancelado) return;
      if (i >= res.pasos.length) { if (o.alFin) o.alFin(res); return; }
      var p = res.pasos[i++];
      if (o.alBloque) o.alBloque(p.b);
      if (o.alPaso) o.alPaso(p);
      if (p.choque) tab.chocar(p.r, p.c);
      else { if (p.fruta) tab.quitarFruta(p.r, p.c); tab.mover(p.r, p.c); if (p.entrega) tab.entregar(); }
      tm = setTimeout(sig, C.t(o.intervalo || 500));
    }
    tm = setTimeout(sig, C.t(300));
    return { cancelar: function () { cancelado = true; clearTimeout(tm); }, res: res };
  };

  /* ---------- Constructor de órdenes ----------
     o: {paleta:{rep:bool o [2, 3…], hasta:bool}, maxBloques, intervalo, extra (nodo bajo los botones),
         alMensaje(texto, tipo), alPaso(paso), alEmpezar(), alTerminar(res, programa, corridas)}
     Las flechas se ordenan como en el teclado. El botón ×1 aparece solo cuando se puede
     repetir (o avanzar hasta la roca): se elige cuántas veces y luego se toca la flecha. */
  C.constructorRobot = function (ctx, mapa, o) {
    o = o || {};
    var paleta = o.paleta || {};
    var prog = []; var corridas = 0; var ocupado = false; var corrida = null; var veces = 1; var ganado = false; var tmVuelta = null;
    var tab = C.tablero(mapa);
    var lista = C.el('div', { class: 'programa', 'aria-label': 'Tu programa', role: 'list' });
    var contador = C.el('p', { class: 'contador-bloques' });
    function decir(texto, tipo) { if (o.alMensaje) o.alMensaje(texto, tipo); }
    function redondo(id, clase, icono, titulo) {
      return C.el('button', { type: 'button', id: id, class: 'redondo ' + clase, title: titulo, 'aria-label': titulo, text: icono });
    }
    var btnIni = redondo('btnIniciar', 'verde', '▶', 'Iniciar: el robot hace tus órdenes');
    var btnQuitar = redondo('btnQuitar', 'naranja', '↩', 'Quitar la última orden');
    var btnBorrar = redondo('btnBorrar', 'rojo', '🗑', 'Borrar todas las órdenes');

    var opciones = [1].concat(paleta.rep ? (Array.isArray(paleta.rep) ? paleta.rep : [2, 3, 4, 5, 6]) : []).concat(paleta.hasta ? ['hasta'] : []);
    var teclado = C.el('div', { class: 'teclado-flechas', role: 'group', 'aria-label': 'Flechas' });
    var btnVeces = null, menu = null;
    function rotulo(v) { return v === 'hasta' ? '⏭🪨' : '×' + v; }
    function ponerVeces(v) {
      veces = v;
      if (btnVeces) { btnVeces.textContent = rotulo(v) + ' ▾'; btnVeces.setAttribute('aria-label', 'Cuántas veces: ' + (v === 'hasta' ? 'hasta la roca' : v) + '. Toca para cambiar'); }
    }
    function cerrarMenu() { if (menu) { menu.hidden = true; btnVeces.setAttribute('aria-expanded', 'false'); } }
    if (opciones.length > 1) {
      btnVeces = C.el('button', { type: 'button', id: 'btnVeces', class: 'btn-veces', 'aria-haspopup': 'true', 'aria-expanded': 'false' });
      menu = C.el('div', { class: 'menu-veces', hidden: 'hidden' }, opciones.map(function (v) {
        return C.el('button', {
          type: 'button', 'data-veces': v, class: v === 'hasta' ? 'hasta' : '',
          text: v === 'hasta' ? '⏭🪨 hasta la roca' : '×' + v,
          on: { click: function () { ponerVeces(v); btnVeces.focus(); cerrarMenu(); } }
        });
      }));
      btnVeces.addEventListener('click', function () { menu.hidden = !menu.hidden; btnVeces.setAttribute('aria-expanded', String(!menu.hidden)); });
      teclado.appendChild(C.el('div', { class: 'caja-veces' }, [btnVeces, menu]));
      ponerVeces(1);
    }
    ['N', 'O', 'S', 'E'].forEach(function (d) {
      teclado.appendChild(C.el('button', {
        type: 'button', class: 'bloque-btn', 'data-d': d, 'aria-label': 'Flecha ' + DIR[d].nombre, text: DIR[d].i,
        on: { click: function () { agregar(d); } }
      }));
    });

    function agregar(d) {
      if (ocupado) return;
      cerrarMenu(); volver();
      if (o.maxBloques && prog.length >= o.maxBloques) { decir('Ya usaste todos los bloques. Quita alguno.', 'info'); return; }
      prog.push(veces === 'hasta' ? { t: 'hasta', d: d } : (veces > 1 ? { t: 'rep', n: veces, d: d } : { t: 'mov', d: d }));
      ponerVeces(1); dibujar();
    }
    // tras un error el robot vuelve a su sitio solo, o en cuanto se toca algo
    function volver() { if (tmVuelta) { clearTimeout(tmVuelta); tmVuelta = null; tab.reiniciar(); if (o.alVolver) o.alVolver(); } }
    function quitar(i) { if (ocupado || !prog.length) return; cerrarMenu(); volver(); prog.splice(i, 1); dibujar(); }
    function dibujar() {
      C.limpiar(lista);
      prog.forEach(function (b, i) {
        lista.appendChild(C.el('button', {
          type: 'button', class: 'chip', 'data-i': i, role: 'listitem',
          'aria-label': 'Bloque ' + (i + 1) + ': ' + C.describirBloque(b) + '. Toca para quitarlo',
          text: C.nombreBloque(b),
          on: { click: function () { quitar(i); } }
        }));
      });
      if (!prog.length) lista.appendChild(C.el('span', { class: 'vacio', text: '🧩' }));
      contador.textContent = prog.length + (o.maxBloques ? '/' + o.maxBloques : '');
      btnIni.disabled = ocupado || !prog.length;
      btnQuitar.disabled = ocupado || !prog.length;
      btnBorrar.disabled = ocupado || !prog.length;
      Array.prototype.forEach.call(teclado.querySelectorAll('button'), function (b) { b.disabled = ocupado; });
    }
    function resaltar(i) {
      Array.prototype.forEach.call(lista.querySelectorAll('.chip'), function (ch) {
        ch.classList.toggle('activo', Number(ch.getAttribute('data-i')) === i);
      });
    }

    function ejecutar() {
      if (ocupado || !prog.length) return;
      cerrarMenu(); volver(); tab.ruta(null);
      ocupado = true; corridas++; decir('🤖 ¡Ahí va el robot!', 'info'); dibujar();
      if (o.alEmpezar) o.alEmpezar();
      var copia = prog.slice();
      corrida = C.correr(tab, mapa, copia, {
        intervalo: o.intervalo || 520, alBloque: resaltar, alPaso: o.alPaso,
        alFin: function (res) {
          resaltar(-1);
          // al ganar no se puede volver a ejecutar ni editar: el mapa ya terminó
          if (res.ok) {
            ganado = true;
            decir('🎉 ¡Llevaste todas las frutas a la casita!', 'ok');   // el sonido lo pone el marco
          } else {
            ocupado = false;
            var falta = res.choque ? '💥 ¡Chocó! Revisa tus órdenes.'
              : (res.recogidas < res.total ? '🍎 Le faltaron frutas. Revisa tus órdenes.' : '🏠 Ahora llévalas a la casita.');
            decir(falta, 'error');
            C.sonidoError(ctx.config);
            tmVuelta = setTimeout(volver, C.t(1500));
          }
          dibujar();
          if (res.choque && res.pasos.length) { var mala = lista.querySelector('.chip[data-i="' + res.pasos[res.pasos.length - 1].b + '"]'); if (mala) mala.classList.add('fallo'); }   // la orden que hizo chocar queda marcada
          if (o.alTerminar) o.alTerminar(res, copia, corridas);
        }
      });
    }
    btnQuitar.addEventListener('click', function () { quitar(prog.length - 1); });
    btnBorrar.addEventListener('click', function () { if (!ocupado) { cerrarMenu(); volver(); prog = []; dibujar(); } });
    btnIni.addEventListener('click', ejecutar);

    // teclado: flechas, números (veces), Retroceso (quitar) e Intro (iniciar)
    var FLECHA = { ArrowUp: 'N', ArrowDown: 'S', ArrowLeft: 'O', ArrowRight: 'E' };
    var porTab = false;
    function tecla(e) {
      if (e.key === 'Tab') { porTab = true; return; }
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (FLECHA[e.key]) { e.preventDefault(); if (!e.repeat) agregar(FLECHA[e.key]); return; }
      if (e.repeat || ocupado) return;
      if (e.key === 'Backspace') { e.preventDefault(); quitar(prog.length - 1); return; }
      if (e.key === 'Escape') { cerrarMenu(); return; }
      if (opciones.indexOf(parseInt(e.key, 10)) >= 0) { ponerVeces(parseInt(e.key, 10)); cerrarMenu(); return; }
      // Intro ejecuta, salvo si se llegó a un botón visible con el tabulador (entonces pulsa ese botón)
      var a = document.activeElement;
      if (e.key === 'Enter' && prog.length && (!a || a === document.body || !a.getClientRects().length || (cont.contains(a) && !porTab))) { e.preventDefault(); ejecutar(); }
    }

    var cont = C.el('div', { class: 'constructor compacto' }, [
      C.el('div', { class: 'zona-tab' }, [tab.el]),
      C.el('div', { class: 'col-programa' }, [teclado, lista, contador]),
      C.el('div', { class: 'pj-ctrl' }, [btnIni, btnQuitar, btnBorrar, o.extra || null])
    ]);
    // tocar fuera del menú de veces lo cierra
    cont.addEventListener('pointerdown', function (e) { porTab = false; if (menu && !menu.hidden && !e.target.closest('.caja-veces')) cerrarMenu(); });
    dibujar();
    return {
      el: cont, tablero: tab, programa: function () { return prog.slice(); }, corridas: function () { return corridas; },
      ocupado: function () { return ocupado; }, ganado: function () { return ganado; }, tecla: tecla,
      // pista: vuelve al inicio, dibuja el camino que falta y marca en rojo los bloques que sobran
      pista: function (x) { volver(); tab.ruta(x.pasos); Array.prototype.forEach.call(lista.querySelectorAll('.chip'), function (ch, i) { ch.classList.toggle('sobra', i >= x.sirven); }); },
      destruir: function () { ocupado = true; clearTimeout(tmVuelta); if (corrida) corrida.cancelar(); }
    };
  };
})();
