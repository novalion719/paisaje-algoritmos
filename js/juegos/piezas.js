/* Piezas comunes de los juegos de piedra: El mural (Cultura), El cristal del altar (Ética),
   Luz para el huerto (Biología) y Lluvia de palabras (Lenguaje).
   Cada partida tiene varias rondas; la dificultad crece dentro del nivel. Las estrellas salen de todas las rondas:
     nota = estrellas ganadas / estrellas posibles (3 por ronda) → 1: 5★ · 0,8: 4★ · 0,6: 3★ · 0,4: 2★ · menos: 1★
   El tope de cada nivel (3, 4 y 5★) lo pone marco.js. Se aprueba con 2★ o más.
   Al aprobar el nivel 3 sube la maestría y las rondas siguientes son más difíciles. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg', RUTA = 'assets/ciudad/', ESC = 'assets/historia/';
  let raiz = null, ac = null, ctx = null, M = null;
  const Z = window.Piezas = { vida: 0, RUTA, ESC, NS };

  /* ---------- ayudas ---------- */
  const $ = (q, r) => (r || raiz || document).querySelector(q), $$ = (q, r) => [...(r || raiz || document).querySelectorAll(q)];
  const az = n => Math.floor(Math.random() * n), el = a => a[az(a.length)], bar = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = az(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const espe = ms => new Promise(r => setTimeout(r, ms)), simp = t => t.toUpperCase().normalize('NFD').replace(/N\u0303/g, 'Ñ').replace(/[\u0300-\u036f]/g, '');
  const esca = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const son = (f, d = .15, t = 'sine', v = .12) => {
    if (ctx && !ctx.config.sonido) return;
    try { ac = ac || new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(); o.type = t; o.frequency.value = f; g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + d); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d); } catch (e) { /* sin audio */ }
  };
  const piedra = () => { son(95, .18, 'triangle', .2); son(190, .08, 'square', .03); }, cristal = f => { son(f, .5); son(f * 2.01, .35, 'sine', .04); }, mal = () => son(110, .25, 'sawtooth', .09), fiesta = () => [392, 494, 587, 784, 988].forEach((f, i) => setTimeout(() => cristal(f), i * 130));
  const nodo = (t, a = {}, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.append(e); return e; };
  const aSvg = (sv, x, y) => new DOMPoint(x, y).matrixTransform(sv.getScreenCTM().inverse());
  const narrar = t => { if (ctx && ctx.config.sonido && window.Hablar) window.Hablar(t, true); }, callar = () => { try { speechSynthesis.cancel(); } catch (e) { /* sin voz */ } };
  // destellos: chispas (salen disparadas) o escarcha (cae despacio)
  const destellos = (sv, x, y, n, col, o = {}) => {
    if (ctx && !ctx.config.animaciones) return;
    for (let i = 0; i < n; i++) {
      const s = (o.s || 1) * (.5 + Math.random()), e = nodo('path', { d: o.chispa ? 'M-7 0L7 0' : 'M0-8L2-2 8 0 2 2 0 8-2 2-8 0-2-2Z', fill: o.chispa ? 'none' : el(col), stroke: o.chispa ? el(col) : 'none', 'stroke-width': 3, 'stroke-linecap': 'round', 'pointer-events': 'none' }, sv), a = Math.random() * 6.283, d = (o.d || 120) * (.3 + Math.random()), dx = o.cae ? (Math.random() - .5) * (o.an || 400) : Math.cos(a) * d, dy = o.cae ? o.cae * (.6 + Math.random() * .6) : Math.sin(a) * d + (o.chispa ? 40 : 0), x0 = x + (o.cae ? (Math.random() - .5) * (o.an || 400) : 0), g = o.chispa ? a * 57.3 : Math.random() * 360;
      e.animate([{ transform: `translate(${x0}px,${y}px) rotate(${g}deg) scale(${s})`, opacity: 0 }, { opacity: 1, offset: .15 }, { transform: `translate(${x0 + dx}px,${y + dy}px) rotate(${g + (o.chispa ? 0 : 180)}deg) scale(${s * (o.cae ? .8 : .1)})`, opacity: 0 }], { duration: (o.t || 900) * (.6 + Math.random() * .8), delay: (o.r || 0) * Math.random(), easing: o.cae ? 'linear' : 'cubic-bezier(.1,.7,.4,1)', fill: 'both' }).onfinish = () => e.remove();
    }
  };
  const estr = (pis, mov, op) => pis === 0 && mov <= op * 1.25 + 1 ? 3 : pis <= 3 && mov <= op * 2 + 3 ? 2 : 1, amar = op => `<p class="ama">El robot amarillo: <b>${op}</b></p>`;
  const compara = (yo, R) => { const m = Math.max(yo, ...R.map(r => r[1])); return '<div class="comp">' + [['Tú', yo, 1], ...R].map((r, i) => `<div class="${i ? '' : 'yo'}"><span>${r[0]}</span><u style="width:${r[1] / m * 100}%"></u><b>${r[1]}</b></div>`).join('') + '</div>'; };

  /* ---------- ventanas y avisos ---------- */
  const di = (t, c = '') => { const a = $('.av'); if (a) { a.className = 'av ' + c; a.textContent = t; } };
  // sobre = true: se abre encima sin cerrar lo que había (la ayuda no debe tragarse una ventana que espera respuesta)
  const vent = (h, sobre) => { if (!sobre) $$('.vent').forEach(x => x.remove()); const v = document.createElement('div'); v.className = 'vent'; v.innerHTML = '<div>' + h + '</div>'; raiz.append(v); return v; };
  // ¿hay algo abierto encima? los juegos con tiempo se detienen
  Z.quieto = () => !!$('.vent') || !!$('.cineP') || (M && M.capaAbierta()) || !!document.querySelector('dialog[open]');
  const estrellas = e => `<div class="est" aria-label="${e} de 3">${[1, 2, 3].map(i => `<i class="${i <= e ? 's' : ''}">★</i>`).join('')}</div>`;

  /* ---------- guardado propio de estos juegos ---------- */
  const mem = () => { const e = Almacen.estado; e.piedra = e.piedra || {}; const p = e.piedra; p.vistos = p.vistos || {}; p.maestria = p.maestria || {}; p.murales = p.murales || []; p.libro = p.libro || []; return p; };

  /* ---------- una partida ---------- */
  Z.montar = function (cont, contexto, op) {
    ctx = contexto; Z.ctx = ctx;
    // la primera vez se empieza siempre por lo más fácil
    if (!mem().vistos[op.id]) ctx.config.dificultad = 'facil';
    let nivel = Marco.NIVEL_DE[ctx.config.dificultad] || 2, R = [], i = 0, notas = [], j = null;
    M = Marco.crear(cont, ctx, { nivel, iconosFx: ['✦', '✧', '⟡'], alCambiarNivel: n => { nivel = n; empezar(); }, ayuda: { lineas: op.ayuda.map(a => a[1]) }, textoAyuda: () => op.consejo });
    Z.M = M; M.raiz.classList.add('pj-roca'); M.vidas(0, 0);
    raiz = document.createElement('div'); raiz.className = 'pzr ' + op.clase; raiz.innerHTML = '<div class="juego-z"></div><div class="av" role="status" aria-live="polite"></div>'; M.centro.append(raiz);
    const des = M.destruir; M.destruir = () => { Z.vida++; callar(); des(); };
    M.ayuda = () => ayuda();
    const pasos = L => `<div class="pasos">${L.map(p => `<div><img src="${/\//.test(p[0]) ? p[0] : ESC + p[0]}.webp" alt=""><span>${p[1]}</span></div>`).join('')}</div>`;
    const ayuda = alFin => { if ($('.cineP') || $('.ayu')) return; const v = vent(`<h2>${op.titulo}</h2><p>${op.meta}</p>${pasos(op.ayuda)}<button class="oro" id="ju">${alFin ? 'Comenzar' : 'Seguir jugando'}</button>`, !alFin); v.classList.add('ayu'); ctx.hablar(op.meta + ' ' + op.ayuda.map(a => a[1]).join('. ')); $('#ju', v).onclick = () => { cristal(520); v.remove(); if (alFin) alFin(); }; $('#ju', v).focus(); };
    const historia = alFin => { const v = vent(`<h2>${op.titulo}</h2>${pasos(op.historia)}<button class="oro" id="ju">Continuar</button>`); ctx.hablar(op.historia.map(a => a[1]).join(' ')); $('#ju', v).onclick = () => { son(300, .2); v.remove(); alFin(); }; $('#ju', v).focus(); };
    const ronda = ini => { Z.vida++; $$('.vent,.cinePP').forEach(x => x.remove()); const v = $('.juego-z'), q = v.cloneNode(false); v.replaceWith(q); j = q; di(''); M.cuenta((i + 1) + ' / ' + R.length); M.consigna(op.titulo); window.__textoJuego = op.titulo + '. ' + op.meta; op.jugar(R[i], j, ini); };
    // siguiente ronda o cierre de la partida
    Z.sigue = e => { notas.push(e); i++; if (i < R.length) ronda(); else cerrar(); };
    Z.repite = ini => ronda(ini);
    Z.estado = () => ({ id: op.id, ronda: i, rondas: R.slice(), notas: notas.slice(), nivel });
    const cerrar = () => { Z.vida++; const f = notas.reduce((a, b) => a + b, 0) / (3 * R.length), e = f > .99 ? 5 : f > .79 ? 4 : f > .59 ? 3 : f > .39 ? 2 : 1, ok = e > 1; if (ok && nivel === 3) { const m = mem(); m.maestria[op.id] = Math.min(2, (m.maestria[op.id] || 0) + 1); } $$('.vent').forEach(x => x.remove()); M.resultado({ aprobado: ok, estrellas: e, mensaje: ok ? op.logro : 'Vuelve a intentarlo sin tantas pistas: puedes hacerlo.', onOtraVez: () => { M.cerrarCapa(); empezar(); } }); };
    const empezar = () => { const T = op.rondas[nivel], m = mem(); R = nivel === 3 ? T[Math.min(T.length - 1, m.maestria[op.id] || 0)] : T; i = 0; notas = []; M.cerrarCapa(); const va = () => { if (op.portada) { Z.vida++; M.consigna(op.titulo); M.cuenta('1 / ' + R.length); $$('.vent,.cinePP').forEach(x => x.remove()); op.portada(() => ronda()); } else ronda(); }; if (!m.vistos[op.id]) { m.vistos[op.id] = 1; Almacen.guardar(); ronda(); historia(() => ayuda(() => { if (op.portada) va(); })); } else va(); };
    empezar(); return M;
  };
  // fin de ronda
  const fin = (est, lema, extra = '') => { fiesta(); di('', 'si'); const yo = Z.vida; setTimeout(() => { if (yo !== Z.vida) return; const s = Z.estado(), u = s.ronda + 1 >= s.rondas.length; vent(`<h2>Lo lograste</h2>${estrellas(est)}<p class="lema">${lema}</p>${extra}<button class="oro" id="sig">${u ? 'Ver resultado' : 'Siguiente ronda ➜'}</button>`); $('#sig').onclick = () => Z.sigue(est); $('#sig').focus(); }, 2000); };

  /* ---------- cine: la historia contada de principio a fin ----------
     toma = {img, txt, tit}: una imagen con su texto y su voz. Avanza sola, con un toque o con las teclas. */
  const cine = (tomas, alFin) => {
    const yo = Z.vida; let k = -1, tm = null, vivo = true; $$('.cineP').forEach(x => x.remove()); const c = document.createElement('div'); c.className = 'cineP'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', 'La historia'); c.innerHTML = '<div class="toma"></div><div class="velo"></div><p class="txt" aria-live="polite"></p><div class="barraP"><i></i></div><div class="mandos"><button data-c="-1" aria-label="Anterior">‹</button><button data-c="1" class="oro">Seguir ›</button><button data-c="0">Terminar</button></div>'; raiz.append(c);
    const cierra = () => { if (!vivo) return; vivo = false; clearTimeout(tm); callar(); removeEventListener('keydown', tec, true); c.remove(); if (yo === Z.vida) alFin(); };
    const ver = n => { if (!vivo) return; if (yo !== Z.vida || !c.isConnected) { vivo = false; clearTimeout(tm); removeEventListener('keydown', tec, true); return; } if (n >= tomas.length) { cierra(); return; } k = Math.max(0, n); const t = tomas[k], T = $('.toma', c), im = document.createElement('div'); im.className = 'im k' + (k % 3); im.style.backgroundImage = `url(${ESC}${t.img}.webp)`; T.append(im); [...T.children].slice(0, -2).forEach(x => x.remove()); const p = $('.txt', c); p.className = 'txt' + (t.tit ? ' tit' : ''); p.innerHTML = t.tit ? `<b>${esca(t.tit)}</b><span>${esca(t.txt || '')}</span>` : esca(t.txt); p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; $('.barraP i', c).style.width = (k + 1) / tomas.length * 100 + '%'; $('[data-c="-1"]', c).disabled = !k; const d = ((t.tit || '') + '. ' + (t.txt || '')).replace(/^\. /, ''); narrar(d); son(k % 2 ? 98 : 131, 2.4, 'sine', .05); clearTimeout(tm); tm = setTimeout(() => ver(k + 1), Math.max(4200, 1800 + d.length * 72)); };
    const tec = e => { if (document.querySelector('dialog[open]')) return; if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); ver(k + 1); } else if (e.key === 'ArrowLeft') { e.stopPropagation(); ver(k - 1); } else if (e.key === 'Escape') { e.stopPropagation(); cierra(); } };
    addEventListener('keydown', tec, true); c.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) { ver(k + 1); return; } const q = +b.dataset.c; if (q) ver(k + q); else cierra(); }); ver(0);
  };
  Object.assign(Z, { $, $$, az, el, bar, espe, simp, esca, son, piedra, cristal, mal, fiesta, nodo, aSvg, destellos, estr, amar, compara, di, vent, fin, estrellas, mem, cine, narrar, callar });
})();
