/* Juego secreto de la torre: INVASORES DE CRISTAL (estilo Space Invaders).
   1) Desafío de algoritmo: programa el cañón con bloques (mover, disparar, REPETIR, SI… ENTONCES) para romper la primera ola con pocos bloques.
      Son dos retos: uno con repetición y otro con condición. Al superarlos se desbloquea el juego completo (queda guardado).
   2) Juego libre: los invasores marchan de lado a lado y bajan; se rompen como cristales (sin sangre, solo trocitos brillantes).
   Solo por diversión: no puntúa ni cuenta como actividad. */
(function () {
  'use strict';
  var C = window.Comun;
  var CLAVE_OK = 'algoritmos_invasores_desbloqueado', CLAVE_REC = 'algoritmos_invasores_record';
  var RETOS = [
    { id: 'repetir', titulo: 'Programa la nave: repetir', texto: 'Rompe los 5 invasores con un programa: la nave dispara hacia arriba y avanza un lugar cada vez. Repetir ahorra muchos bloques.', cols: 5, aliens: [1, 1, 1, 1, 1], inicio: 0, max: 8, bueno: 4, regular: 6, pista: 'Prueba: 🔁 repetir 5 veces → 🔫 disparar y ➡️ mover.' },
    { id: 'si', titulo: 'Programa la nave: si… entonces', texto: 'Ahora hay huecos. Haz que la nave recorra toda la fila y dispare solo cuando haya un invasor arriba.', cols: 7, aliens: [1, 1, 0, 1, 0, 1, 1], inicio: 0, max: 8, bueno: 4, regular: 6, pista: 'Prueba: 🔁 repetir 7 veces → ❓ si hay invasor → 🔫 disparar; ↩ salir del bloque y ➡️ mover.' }
  ];
  var COL = ['#7ff5ff', '#ff9ad0', '#ffe680', '#9dff8a'];

  window.JUEGOS.invasores = {
    pantallaCompleta: true,
    iniciar: function (cont, ctx) {
      var M = Marco.crear(cont, ctx, {
        nivel: 2, iconosFx: ['💎', '⭐', '✨'], alCambiarNivel: function () {},
        ayuda: { lineas: ['🔧 Primero programa el cañón con bloques: toca uno para agregarlo y pulsa ▶ Ejecutar.', '🔁 Repetir hace varias veces lo que tiene dentro. ❓ Si… solo lo hace cuando hay un invasor arriba.', '↩ Salir del bloque: lo siguiente que agregues va afuera.', '🔫 Después, ¡a defender la ciudad!', '⬅️ ➡️ mueven y la barra espaciadora dispara.'] },
        textoAyuda: function () { return 'Pasa los dos retos de bloques para desbloquear el juego completo.'; }
      });
      // aquí no hay niveles que elegir
      var nv = M.raiz.querySelector('.pj-nivel'); if (nv) nv.hidden = true, nv.style.display = 'none';
      var desbloqueado = false; try { desbloqueado = localStorage.getItem(CLAVE_OK) === '1'; } catch (e) { /* sin guardado */ }
      var parar = function () {};
      function limpiarCentro() { parar(); C.limpiar(M.centro); M.cerrarCapa(); }

      /* ================= 1) DESAFÍO DE BLOQUES ================= */
      function desafio(n) {
        limpiarCentro(); M.vidas(0, 0);
        var reto = RETOS[n], prog = [], destino = prog, corriendo = false;
        M.consigna('🔧 ' + reto.titulo); M.cuenta((n + 1) + ' de ' + RETOS.length); M.mascota('feliz'); ctx.hablar(reto.texto);
        var zona = C.el('div', { class: 'iv-reto' });
        var escena = C.el('div', { class: 'iv-escena', role: 'img', 'aria-label': 'Fila de invasores y el cañón' });
        var cols = []; for (var i = 0; i < reto.cols; i++) { var c = C.el('div', { class: 'iv-col' }, [C.el('div', { class: 'iv-alien', text: reto.aliens[i] ? '👾' : '' })]); cols.push(c); escena.appendChild(c); }
        var canon = C.el('div', { class: 'iv-canon', text: '🚀' }); escena.appendChild(canon);
        escena.style.setProperty('--n', reto.cols);
        var lista = C.el('div', { class: 'iv-prog', 'aria-label': 'Tu programa' });
        var info = C.el('div', { class: 'iv-info' });
        var salirB = C.el('button', { type: 'button', class: 'iv-pal sale', id: 'ivSale', on: { click: function () { if (corriendo) return; destino = padre(prog, destino) || prog; pintaProg(); } } });
        lista.addEventListener('click', function (e) { if (e.target === lista && !corriendo) { destino = prog; pintaProg(); } });
        function bloques() { var t = 0; (function c(l) { l.forEach(function (b) { t++; if (b.hijos) c(b.hijos); }); })(prog); return t; }
        function pintaProg() {
          C.limpiar(lista);
          (function dibuja(l, cont, nivel) {
            l.forEach(function (b, k) {
              var el = C.el('div', { class: 'iv-bloque ' + b.tipo + (b.hijos && b.hijos === destino ? ' activo' : '') });
              if (b.tipo === 'repetir') {
                var sel = C.el('select', { 'aria-label': 'Cuántas veces repetir' }); for (var v = 2; v <= 8; v++) { var o = C.el('option', { value: v, text: v + ' veces' }); if (v === b.n) o.selected = true; sel.appendChild(o); }
                sel.addEventListener('change', function () { b.n = +sel.value; });
                el.appendChild(C.el('span', { class: 'iv-ti', text: '🔁 repetir ' })); el.appendChild(sel);
                var inner = C.el('div', { class: 'iv-inner' }); el.appendChild(inner); dibuja(b.hijos, inner, nivel + 1);
                el.addEventListener('click', function (e) { if (e.target === el || e.target.classList.contains('iv-ti') || e.target === inner) { destino = b.hijos; pintaProg(); } });
              } else if (b.tipo === 'si') {
                el.appendChild(C.el('span', { class: 'iv-ti', text: '❓ si hay invasor arriba' })); var inner2 = C.el('div', { class: 'iv-inner' }); el.appendChild(inner2); dibuja(b.hijos, inner2, nivel + 1);
                el.addEventListener('click', function (e) { if (e.target === el || e.target.classList.contains('iv-ti') || e.target === inner2) { destino = b.hijos; pintaProg(); } });
              } else el.appendChild(C.el('span', { text: b.tipo === 'der' ? '➡️ mover' : (b.tipo === 'izq' ? '⬅️ mover' : '🔫 disparar') }));
              var x = C.el('button', { type: 'button', class: 'iv-x', 'aria-label': 'Quitar bloque', text: '✕' }); x.addEventListener('click', function (e) { e.stopPropagation(); if (corriendo) return; l.splice(k, 1); if (destino !== prog && !padre(prog, destino)) destino = prog; pintaProg(); }); el.appendChild(x);
              cont.appendChild(el);
            });
          })(prog, lista, 0);
          if (!prog.length) lista.appendChild(C.el('p', { class: 'iv-vacio', text: 'Toca los bloques de abajo para armar tu programa.' }));
          var t = bloques(); salirB.hidden = destino === prog; salirB.textContent = '↩ salir del bloque'; info.textContent = 'Bloques: ' + t + ' de ' + reto.max + (t <= reto.bueno ? ' · ¡excelente!' : '');
        }
        function agregar(tipo) {
          if (corriendo) return; if (bloques() >= reto.max) { C.sonidoError(ctx.config); M.mascota('normal', 'Ya usaste los ' + reto.max + ' bloques. Quita uno con ✕ o usa 🔁 repetir.', 3500); return; }
          var b = { tipo: tipo }; if (tipo === 'repetir') { b.n = reto.cols; b.hijos = []; } if (tipo === 'si') b.hijos = [];
          destino.push(b); if (b.hijos) destino = b.hijos;
          C.sonidoOk(ctx.config); pintaProg();
        }
        var paleta = C.el('div', { class: 'iv-paleta' });
        [['izq', '⬅️ mover'], ['der', '➡️ mover'], ['disp', '🔫 disparar'], ['repetir', '🔁 repetir'], ['si', '❓ si hay invasor']].forEach(function (t) {
          if (t[0] === 'si' && n === 0) return;
          paleta.appendChild(C.el('button', { type: 'button', class: 'iv-pal ' + t[0], 'data-b': t[0], text: t[1], on: { click: function () { agregar(t[0]); } } }));
        });
        // vuelve al bloque de afuera: sin esto, lo que se agrega queda siempre dentro del último bloque
        function padre(l, h) { for (var k = 0; k < l.length; k++) { if (!l[k].hijos) continue; if (l[k].hijos === h) return l; var r = padre(l[k].hijos, h); if (r) return r; } return null; }
        paleta.appendChild(salirB);
        var ejecutar = C.el('button', { type: 'button', class: 'iv-ejec', id: 'ivEjecutar', text: '▶ Ejecutar', on: { click: correr } });
        var borrar = C.el('button', { type: 'button', class: 'iv-borrar', text: '🗑 Borrar', on: { click: function () { if (corriendo) return; prog.length = 0; destino = prog; pintaProg(); reiniciaEscena(); } } });
        var salir = C.el('button', { type: 'button', class: 'iv-saltar', id: 'ivSaltar', text: 'Ir directo al juego', on: { click: function () { if (desbloqueado) libre(); else M.mascota('normal', 'Primero pasa los dos retos de bloques 🙂', 3000); } } });
        zona.appendChild(escena); zona.appendChild(C.el('p', { class: 'iv-texto', text: reto.texto })); zona.appendChild(lista); zona.appendChild(info);
        zona.appendChild(paleta); zona.appendChild(C.el('div', { class: 'iv-acc' }, [ejecutar, borrar, salir])); var pis = C.el('p', { class: 'iv-pista' }, [C.el('button', { type: 'button', class: 'iv-borrar', id: 'ivPista', text: '💡 Pista', on: { click: function () { pis.textContent = '💡 ' + reto.pista; } } })]); zona.appendChild(pis);
        M.centro.appendChild(zona); pintaProg();

        var pos = reto.inicio, vivos;
        function reiniciaEscena() { pos = reto.inicio; vivos = reto.aliens.slice(); cols.forEach(function (c, i) { c.firstChild.textContent = vivos[i] ? '👾' : ''; c.firstChild.className = 'iv-alien'; }); ponCanon(); }
        function ponCanon() { canon.style.left = ((pos + 0.5) / reto.cols * 100) + '%'; }
        function esperar(ms) { return new Promise(function (r) { setTimeout(r, C.t(ms)); }); }
        function romper(i) { var a = cols[i].firstChild; a.classList.add('rompe'); C.sonidoOk(ctx.config); vivos[i] = 0; setTimeout(function () { a.textContent = ''; a.className = 'iv-alien'; }, C.t(420)); }
        async function ejecutaLista(l) {
          for (var k = 0; k < l.length; k++) {
            if (!M.vivo()) return false; var b = l[k];
            if (b.tipo === 'der') { pos = Math.min(reto.cols - 1, pos + 1); ponCanon(); await esperar(300); }
            else if (b.tipo === 'izq') { pos = Math.max(0, pos - 1); ponCanon(); await esperar(300); }
            else if (b.tipo === 'disp') { canon.classList.add('dispara'); await esperar(180); canon.classList.remove('dispara'); if (vivos[pos]) romper(pos); await esperar(260); }
            else if (b.tipo === 'repetir') { for (var r = 0; r < b.n; r++) { if (await ejecutaLista(b.hijos) === false) return false; } }
            else if (b.tipo === 'si') { if (vivos[pos]) { if (await ejecutaLista(b.hijos) === false) return false; } else await esperar(150); }
          }
          return true;
        }
        async function correr() {
          if (corriendo || !prog.length) return; corriendo = true; ejecutar.disabled = true; reiniciaEscena(); M.ocultarBurbuja();
          await esperar(300); await ejecutaLista(prog); await esperar(500);
          corriendo = false; ejecutar.disabled = false; if (!M.vivo()) return;
          if (vivos.some(function (v) { return v; })) { M.mascota('normal', vivos.filter(function (v) { return v; }).length + ' de ' + reto.aliens.filter(Boolean).length + ' siguen ahí. Mira hasta dónde llegó la nave, cambia tu programa y prueba otra vez.', 5000); return; }
          var t = bloques(), est = t <= reto.bueno ? 3 : (t <= reto.regular ? 2 : 1);
          C.sonidoOk(ctx.config);
          M.abrirCapa(C.el('div', { class: 'resultado' }, [
            C.el('h2', { text: '🎉 ¡Reto superado!' }), C.el('p', { class: 'estrellas-grandes', text: '⭐'.repeat(est) + '☆'.repeat(3 - est) }),
            C.el('p', { class: 'rotulo', text: 'Lo lograste con ' + t + ' bloques' + (est < 3 ? '. ¿Puedes con menos? Usa 🔁 repetir.' : '. ¡Programa muy corto!') }),
            C.el('div', { class: 'acciones' }, [
              C.el('button', { type: 'button', id: 'btnOtraVez', class: 'accion-icono', on: { click: function () { M.cerrarCapa(); reiniciaEscena(); } } }, [C.el('span', { class: 'redondo azul', text: '↺' }), C.el('span', { text: 'Mejorar' })]),
              C.el('button', { type: 'button', id: 'btnSiguiente', class: 'accion-icono', on: { click: function () { if (n + 1 < RETOS.length) desafio(n + 1); else { try { localStorage.setItem(CLAVE_OK, '1'); } catch (e) { /* sin guardado */ } desbloqueado = true; libre(true); } } } }, [C.el('span', { class: 'redondo verde', text: n + 1 < RETOS.length ? '➡' : '🚀' }), C.el('span', { text: n + 1 < RETOS.length ? 'Siguiente reto' : '¡Al juego!' })])
            ])
          ]));
        }
        reiniciaEscena(); window.__test = { invasores: { fase: 'reto', n: n, agregar: agregar, correr: correr, prog: function () { return prog; }, bloques: bloques } };
      }

      /* ================= 2) JUEGO LIBRE ================= */
      function libre(recienDesbloqueado) {
        limpiarCentro();
        var W = 640, Hh = 420, vidas = 3, puntos = 0, nivel = 1, fin = false, record = 0; try { record = parseInt(localStorage.getItem(CLAVE_REC), 10) || 0; } catch (e) { /* sin guardado */ }
        var cv = C.el('canvas', { class: 'iv-canvas', width: W, height: Hh, role: 'img', 'aria-label': 'Juego de los invasores de cristal' }), g = cv.getContext('2d');
        var teclas = { izq: false, der: false, disp: false };
        var botones = C.el('div', { class: 'iv-mandos' }, [['izq', '⬅️'], ['disp', '🔫'], ['der', '➡️']].map(function (b) {
          var e = C.el('button', { type: 'button', 'data-k': b[0], 'aria-label': b[0], text: b[1] });
          ['pointerdown'].forEach(function (ev) { e.addEventListener(ev, function (x) { x.preventDefault(); teclas[b[0]] = true; }); });
          ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { e.addEventListener(ev, function () { teclas[b[0]] = false; }); }); return e;
        }));
        M.centro.appendChild(C.el('div', { class: 'iv-zona' }, [cv, botones]));
        var cañon, balas, enemigas, aliens, dir, parts, tDisp, tEnem, ult, raf, invulnerable;
        function nuevaOla() {
          aliens = []; for (var f = 0; f < 4; f++) for (var c = 0; c < 8; c++) aliens.push({ x: 70 + c * 58, y: 54 + f * 42, f: f, vivo: true });
          dir = 1; balas = []; enemigas = []; tEnem = 1.2;
        }
        function empezar() {
          vidas = 3; puntos = 0; nivel = 1; fin = false; cañon = { x: W / 2 }; parts = []; tDisp = 0; invulnerable = 0; nuevaOla();
          M.consigna('🚀 Defiende la ciudad'); M.vidas(vidas, 3); M.cuenta('💎 0'); M.mascota('feliz', recienDesbloqueado ? '¡Desbloqueaste el juego completo!' : '¡Cuidado con los invasores de cristal!', 3200);
          ult = performance.now(); parar(); loop.activo = true; raf = requestAnimationFrame(loop);
        }
        parar = function () { loop.activo = false; if (raf) cancelAnimationFrame(raf); };
        function trocitos(x, y, color) { for (var i = 0; i < 10; i++) { var a = Math.random() * 6.28, v = 40 + Math.random() * 120; parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, r: 2 + Math.random() * 4, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12, vida: 0.8 + Math.random() * 0.6, c: color }); } }
        function dibujaAlien(a, t) {
          var cx = a.x, cy = a.y + Math.sin(t * 3 + a.x) * 2, col = COL[a.f % 4], k = 16;
          g.save(); g.translate(cx, cy); g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.globalAlpha = .95;
          g.beginPath(); g.moveTo(0, -k); g.lineTo(k * 0.8, -k * 0.1); g.lineTo(k * 0.55, k * 0.8); g.lineTo(-k * 0.55, k * 0.8); g.lineTo(-k * 0.8, -k * 0.1); g.closePath(); g.fill(); g.stroke();
          g.strokeStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(0, -k); g.lineTo(0, k * 0.8); g.moveTo(-k * 0.8, -k * 0.1); g.lineTo(k * 0.8, -k * 0.1); g.stroke();
          g.fillStyle = '#10204a'; g.beginPath(); g.arc(-5, 0, 2.6, 0, 7); g.arc(5, 0, 2.6, 0, 7); g.fill(); g.restore();
        }
        function loop(now) {
          if (!loop.activo) return;
          var dt = Math.min(0.05, (now - ult) / 1000); ult = now; var t = now / 1000;
          var pausa = M.capaAbierta() || !M.vivo(); var dlg = document.getElementById('dlgAjustes'); if (dlg && dlg.open) pausa = true;
          if (!M.vivo()) { parar(); return; }
          if (!pausa && !fin) paso(dt);
          g.clearRect(0, 0, W, Hh);
          var fondo = g.createLinearGradient(0, 0, 0, Hh); fondo.addColorStop(0, '#0a1237'); fondo.addColorStop(1, '#1b2c68'); g.fillStyle = fondo; g.fillRect(0, 0, W, Hh);
          g.fillStyle = 'rgba(255,255,255,.6)'; for (var s = 0; s < 40; s++) g.fillRect((s * 97) % W, (s * 53 + t * 8) % Hh, 1.5, 1.5);
          aliens.forEach(function (a) { if (a.vivo) dibujaAlien(a, t); });
          g.fillStyle = '#ffd24a'; balas.forEach(function (b) { g.fillRect(b.x - 2, b.y - 9, 4, 12); });
          g.fillStyle = '#ff6a8a'; enemigas.forEach(function (b) { g.beginPath(); g.arc(b.x, b.y, 4, 0, 7); g.fill(); });
          if (!invulnerable || Math.floor(t * 12) % 2) { g.font = '34px serif'; g.textAlign = 'center'; g.fillText('🚀', cañon.x, Hh - 22); }
          parts.forEach(function (p) { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.globalAlpha = Math.max(0, p.vida); g.fillStyle = p.c; g.beginPath(); g.moveTo(0, -p.r); g.lineTo(p.r, p.r); g.lineTo(-p.r, p.r); g.closePath(); g.fill(); g.restore(); });
          raf = requestAnimationFrame(loop);
        }
        function paso(dt) {
          cañon.x = Math.max(24, Math.min(W - 24, cañon.x + ((teclas.der ? 1 : 0) - (teclas.izq ? 1 : 0)) * 270 * dt));
          tDisp -= dt; if (teclas.disp && tDisp <= 0) { balas.push({ x: cañon.x, y: Hh - 50 }); tDisp = 0.42; C.sonidoOk(ctx.config); }
          if (invulnerable > 0) invulnerable -= dt;
          var vivos = aliens.filter(function (a) { return a.vivo; });
          if (!vivos.length) { nivel++; Almacen.estado.historia.escudo = 3; Almacen.guardar();   // premio: un escudo contra 3 meteoros en la ciudad
            puntos += 50; M.cuenta('💎 ' + puntos); M.mascota('feliz', '¡Ola superada! Nivel ' + nivel, 2000); nuevaOla(); return; }
          var vel = (26 + nivel * 9 + (32 - vivos.length) * 2.4) * dir, borde = false;
          vivos.forEach(function (a) { a.x += vel * dt; if (a.x > W - 26 || a.x < 26) borde = true; });
          if (borde) { dir = -dir; vivos.forEach(function (a) { a.y += 16; a.x += dir * 3; }); }
          if (vivos.some(function (a) { return a.y > Hh - 76; })) { perder(); aliens.forEach(function (a) { a.y -= 90; }); }
          balas.forEach(function (b) { b.y -= 380 * dt; });
          balas = balas.filter(function (b) {
            if (b.y < -10) return false;
            for (var i = 0; i < vivos.length; i++) { var a = vivos[i]; if (a.vivo && Math.abs(a.x - b.x) < 18 && Math.abs(a.y - b.y) < 18) { a.vivo = false; trocitos(a.x, a.y, COL[a.f % 4]); puntos += 5 * (4 - a.f); M.cuenta('💎 ' + puntos); C.sonidoOk(ctx.config); return false; } }
            return true;
          });
          tEnem -= dt; if (tEnem <= 0 && vivos.length) { var q = vivos[Math.floor(Math.random() * vivos.length)]; enemigas.push({ x: q.x, y: q.y + 14 }); tEnem = Math.max(0.55, 1.9 - nivel * 0.14) * (0.6 + Math.random() * 0.8); }
          enemigas.forEach(function (b) { b.y += (150 + nivel * 12) * dt; });
          enemigas = enemigas.filter(function (b) { if (b.y > Hh + 6) return false; if (!invulnerable && b.y > Hh - 48 && Math.abs(b.x - cañon.x) < 20) { perder(); return false; } return true; });
          parts.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.rot += p.vr * dt; p.vida -= dt * 1.2; }); parts = parts.filter(function (p) { return p.vida > 0; });
        }
        function perder() {
          if (invulnerable > 0 || fin) return; vidas--; M.vidas(vidas, 3); invulnerable = 1.6; trocitos(cañon.x, Hh - 30, '#7ff5ff'); C.sonidoError(ctx.config);
          if (vidas <= 0) terminar();
        }
        function terminar() {
          fin = true; if (puntos > record) { record = puntos; try { localStorage.setItem(CLAVE_REC, String(record)); } catch (e) { /* sin guardado */ } }
          M.mascota('normal', '¡Buen intento!', 0);
          M.abrirCapa(C.el('div', { class: 'resultado' }, [
            C.el('h2', { text: '🚀 ¡Buena defensa!' }), C.el('p', { class: 'estrellas-grandes', text: '💎 ' + puntos }), C.el('p', { class: 'rotulo', text: 'Tu récord: ' + record + ' · Nivel ' + nivel }),
            C.el('div', { class: 'acciones' }, [
              C.el('button', { type: 'button', id: 'btnOtraVez', class: 'accion-icono', on: { click: function () { M.ocultarBurbuja(); M.cerrarCapa(); empezar(); } } }, [C.el('span', { class: 'redondo azul', text: '↺' }), C.el('span', { text: 'Otra vez' })]),
              C.el('button', { type: 'button', id: 'btnVolver', class: 'accion-icono', on: { click: function () { parar(); M.salir(); } } }, [C.el('span', { class: 'redondo turquesa', text: '🏠' }), C.el('span', { text: 'Ciudad' })])
            ])
          ]));
        }
        M.alTecla(function (e) {
          var k = { ArrowLeft: 'izq', ArrowRight: 'der', ' ': 'disp' }[e.key]; if (k) { e.preventDefault(); teclas[k] = e.type !== 'keyup'; }
        });
        window.addEventListener('blur', function s() { if (!M.vivo()) { window.removeEventListener('blur', s); return; } teclas.izq = teclas.der = teclas.disp = false; });
        document.addEventListener('keyup', function s(e) { if (!M.vivo()) { document.removeEventListener('keyup', s); return; } var k = { ArrowLeft: 'izq', ArrowRight: 'der', ' ': 'disp' }[e.key]; if (k) teclas[k] = false; });
        window.__test = { invasores: { fase: 'libre', estado: function () { return { vidas: vidas, puntos: puntos, nivel: nivel, vivos: aliens.filter(function (a) { return a.vivo; }).length, balas: balas.length }; }, teclas: teclas, destruirTodos: function () { aliens.forEach(function (a) { a.vivo = false; }); }, cañon: function () { return cañon.x; } } };
        empezar();
      }

      if (desbloqueado) libre(); else desafio(0);
    }
  };
})();
