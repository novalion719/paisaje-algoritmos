/* Motor del robot, compartido por "Robot cosechador" (3) y "Los 3 robots" (5):
   tablero, simulador de programas, generador de mapas con solución garantizada,
   solucionador óptimo (BFS) y constructor de órdenes con bloques. */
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
     programa: [{t:'mov',d} | {t:'rep',n,d} | {t:'hasta',d}] */
  C.simular = function (mapa, programa) {
    var rocas = {}; mapa.rocas.forEach(function (p) { rocas[p[0] + ',' + p[1]] = 1; });
    var frutas = {}; mapa.frutas.forEach(function (p) { frutas[p[0] + ',' + p[1]] = 1; });
    var total = mapa.frutas.length; var rec = 0;
    var r = mapa.inicio[0]; var c = mapa.inicio[1];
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
      else { var D = DIR[bl.d]; while (!entregado && libre(r + D.dr, c + D.dc)) paso(bl.d, i); }
    }
    var ok = casa ? entregado : (rec === total && !choque);
    return { pasos: pasos, recogidas: rec, total: total, choque: choque, entregado: entregado, ok: ok };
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

  /* ---------- Generador de mapas con solución conocida (juego 3) ----------
     nivel 1: solo moverse; 2: incluye "repetir"; 3: incluye "hasta la roca". */
  C.generarMapa = function (nivel, n) {
    function dentro(r, c) { return r >= 0 && c >= 0 && r < n && c < n; }
    for (var intento = 0; intento < 2000; intento++) {
      var inicio = [C.azar(n), C.azar(n)];
      var nb = nivel === 1 ? C.entre(4, 6) : C.entre(3, 4);
      var prog = []; var r = inicio[0]; var c = inicio[1];
      var visitadas = {}; visitadas[r + ',' + c] = 1;
      var rocasForzadas = []; var finales = []; var camino = []; var ultima = null; var valido = true;
      var tieneRep = false; var tieneHasta = false;
      for (var i = 0; i < nb && valido; i++) {
        var ds = ORDEN_DIR.filter(function (d) {
          if (!ultima) return true;
          if (d === DIR[ultima].op) return false;
          return nivel === 1 ? true : d !== ultima;
        });
        var d = C.elegir(ds); var D = DIR[d];
        var room = 0;
        while (dentro(r + D.dr * (room + 1), c + D.dc * (room + 1))) room++;
        var tipo = 'mov';
        if (nivel >= 2) {
          if (nivel === 3 && !tieneHasta && (i === nb - 1 || Math.random() < 0.5)) tipo = 'hasta';
          else if (!tieneRep && (i === nb - 1 || Math.random() < 0.6)) tipo = 'rep';
          else tipo = Math.random() < 0.35 ? 'rep' : 'mov';
        }
        var k;
        if (tipo === 'hasta') {
          if (room < 2) { valido = false; break; }
          k = C.entre(2, room);
          if (k < room) rocasForzadas.push([r + D.dr * (k + 1), c + D.dc * (k + 1)]);
          prog.push({ t: 'hasta', d: d }); tieneHasta = true;
        } else if (tipo === 'rep') {
          if (room < 2) { valido = false; break; }
          k = C.entre(2, Math.min(5, room));
          prog.push({ t: 'rep', n: k, d: d }); tieneRep = true;
        } else {
          if (room < 1) { valido = false; break; }
          k = 1; prog.push({ t: 'mov', d: d });
        }
        for (var s = 1; s <= k; s++) { r += D.dr; c += D.dc; visitadas[r + ',' + c] = 1; camino.push([r, c]); }
        finales.push([r, c]);
        ultima = d;
      }
      if (!valido) continue;
      if (nivel >= 2 && !tieneRep && !tieneHasta) continue;
      if (nivel === 2 && !tieneRep) continue;
      if (nivel === 3 && !tieneHasta) continue;
      if (rocasForzadas.some(function (p) { return visitadas[p[0] + ',' + p[1]]; })) continue;
      var final = finales[finales.length - 1];
      if (final[0] === inicio[0] && final[1] === inicio[1]) continue;
      // Las frutas van en casillas del recorrido (mejor donde termina un bloque), no en la casita
      var usadas = {}; usadas[inicio[0] + ',' + inicio[1]] = 1; usadas[final[0] + ',' + final[1]] = 1;
      var frutas = [];
      function poner(p) { var kk = p[0] + ',' + p[1]; if (frutas.length < 2 && !usadas[kk]) { usadas[kk] = 1; frutas.push(p); } }
      C.barajar(finales.slice(0, -1)).forEach(poner);
      C.barajar(camino).forEach(poner);
      if (frutas.length < (camino.length > 3 ? 2 : 1)) continue;
      var rocas = rocasForzadas.slice();
      var ocupadas = {}; ocupadas[inicio[0] + ',' + inicio[1]] = 1;
      ocupadas[final[0] + ',' + final[1]] = 1;
      frutas.forEach(function (p) { ocupadas[p[0] + ',' + p[1]] = 1; });
      rocas.forEach(function (p) { ocupadas[p[0] + ',' + p[1]] = 1; });
      var extra = C.entre(2, Math.max(3, Math.floor(n * 0.9)));
      for (var t = 0; t < 80 && extra > 0; t++) {
        var rr = C.azar(n), cc = C.azar(n); var key = rr + ',' + cc;
        if (visitadas[key] || ocupadas[key]) continue;
        ocupadas[key] = 1; rocas.push([rr, cc]); extra--;
      }
      var mapa = {
        n: n, inicio: inicio, casa: final, frutas: frutas, rocas: rocas, fruta: C.elegir(FRUTAS),
        solucion: prog, maxBloques: prog.length + (nivel === 1 ? 3 : 1), nivel: nivel
      };
      if (C.simular(mapa, prog).ok) return mapa;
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
      class: 'tablero', style: 'grid-template-columns:repeat(' + mapa.n + ',1fr)', role: 'img',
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
    return {
      el: el,
      mover: function (r, c) { pos = [r, c]; choque = false; pintar(); },
      quitarFruta: function (r, c) { quitadas[r + ',' + c] = 1; },
      chocar: function (r, c) { pos = [r, c]; choque = true; pintar(); },
      entregar: function () { entregado = true; pintar(); },
      reiniciar: function () { pos = [mapa.inicio[0], mapa.inicio[1]]; quitadas = {}; choque = false; entregado = false; pintar(); }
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
      if (p.choque) tab.chocar(p.r, p.c);
      else { if (p.fruta) tab.quitarFruta(p.r, p.c); tab.mover(p.r, p.c); if (p.entrega) tab.entregar(); }
      tm = setTimeout(sig, C.t(o.intervalo || 500));
    }
    tm = setTimeout(sig, C.t(300));
    return { cancelar: function () { cancelado = true; clearTimeout(tm); }, res: res };
  };

  /* ---------- Constructor de órdenes ----------
     o: {paleta:{rep:bool, hasta:bool}, maxBloques, intervalo, alMensaje(texto, tipo),
         alTerminar(res, programa, corridas)}
     Las flechas se ordenan como en el teclado. El botón ×1 aparece solo cuando se puede
     repetir (o avanzar hasta la roca): se elige cuántas veces y luego se toca la flecha. */
  C.constructorRobot = function (ctx, mapa, o) {
    o = o || {};
    var paleta = o.paleta || {};
    var prog = []; var corridas = 0; var ocupado = false; var corrida = null; var veces = 1;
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

    var opciones = [1].concat(paleta.rep ? [2, 3, 4, 5, 6] : []).concat(paleta.hasta ? ['hasta'] : []);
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
          on: { click: function () { ponerVeces(v); cerrarMenu(); } }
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
      cerrarMenu();
      if (o.maxBloques && prog.length >= o.maxBloques) { decir('Ya usaste todos los bloques. Quita alguno.', 'info'); return; }
      prog.push(veces === 'hasta' ? { t: 'hasta', d: d } : (veces > 1 ? { t: 'rep', n: veces, d: d } : { t: 'mov', d: d }));
      ponerVeces(1); dibujar();
    }
    function dibujar() {
      C.limpiar(lista);
      prog.forEach(function (b, i) {
        lista.appendChild(C.el('button', {
          type: 'button', class: 'chip', 'data-i': i, role: 'listitem',
          'aria-label': 'Bloque ' + (i + 1) + ': ' + C.describirBloque(b) + '. Toca para quitarlo',
          text: C.nombreBloque(b),
          on: { click: function () { if (!ocupado) { prog.splice(i, 1); dibujar(); } } }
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

    btnQuitar.addEventListener('click', function () { if (!ocupado) { prog.pop(); dibujar(); } });
    btnBorrar.addEventListener('click', function () { if (!ocupado) { prog = []; dibujar(); } });
    btnIni.addEventListener('click', function () {
      if (ocupado || !prog.length) return;
      cerrarMenu();
      ocupado = true; corridas++; decir('🤖 ¡Ahí va el robot!', 'info'); dibujar();
      var copia = prog.slice();
      corrida = C.correr(tab, mapa, copia, {
        intervalo: o.intervalo || 520, alBloque: resaltar,
        alFin: function (res) {
          ocupado = false; resaltar(-1);
          if (res.ok) {
            decir(mapa.casa ? '🎉 ¡Llevaste todas las frutas a la casita!' : '🎉 ¡Recogió todas las frutas con ' + copia.length + ' bloques!', 'ok');
            C.sonidoOk(ctx.config);
          } else {
            var falta = res.choque ? '💥 ¡Chocó! Revisa tus órdenes.'
              : (res.recogidas < res.total ? '🍎 Le faltaron frutas. Revisa tus órdenes.' : '🏠 Ahora llévalas a la casita.');
            decir(falta, 'error');
            C.sonidoError(ctx.config);
            setTimeout(function () { if (!ocupado) tab.reiniciar(); }, C.t(1100));
          }
          dibujar();
          if (o.alTerminar) o.alTerminar(res, copia, corridas);
        }
      });
    });

    var cont = C.el('div', { class: 'constructor compacto' }, [
      C.el('div', { class: 'zona-tab' }, [tab.el]),
      C.el('div', { class: 'col-programa' }, [teclado, lista, contador]),
      C.el('div', { class: 'pj-ctrl' }, [btnIni, btnQuitar, btnBorrar])
    ]);
    dibujar();
    return {
      el: cont, tablero: tab, programa: function () { return prog.slice(); }, corridas: function () { return corridas; },
      destruir: function () { if (corrida) corrida.cancelar(); }
    };
  };
})();
