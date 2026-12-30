/* Actividad 6: Lluvia de palabras (Crear × Lingüística, voluntaria).
   1) Las palabras caen: cada letra tecleada lanza un rayo. En los niveles 1 a 6 esperan sin quemarse; después, la que toca el suelo vuelve quemada (le faltan letras).
   2) Junto al fuego se compone una página: se eligen escenas y su orden. Al contarla se ejecuta paso a paso, como un programa.
      Hay muchas historias válidas; la superstición (pedir, esperar, repetir, cavar) nunca es un paso.
   3) Se firma con título y mensaje propios, se guarda en el libro y se cuenta de principio a fin.
   Quién vive las historias, sus escenas y las páginas: js/juegos/historias.js. Aquí no se supone cuántas hay ni cuántas escenas necesita cada una. */
(function () {
'use strict';
const Z = window.Piezas, { $, $$, el, bar, espe, simp, esca, son, piedra, cristal, mal, nodo, destellos, di, vent, fin, mem, cine } = Z;
const { HEROE, ESCN, PAGS, MENS } = window.Historias, ID = 'libro';

/* Niveles: escenas libres · trampas · escenas a las que les falta su palabra · segundos en caer · segundos entre una y otra · palabras a la vez · segundos del fuego (0 = sin límite).
   Las escenas necesarias dependen de la página: los niveles bajos toman las más cortas y los altos las más largas. */
const LLV = [0, [0, 0, 0, 26, 5, 1, 0], [1, 0, 0, 24, 4.6, 1, 0], [0, 1, 0, 22, 4.4, 2, 0], [1, 1, 2, 22, 4.2, 2, 0], [0, 1, 3, 20, 4, 2, 0], [1, 1, 3, 20, 4, 3, 0], [0, 2, 3, 25, 4.2, 2, 0], [1, 1, 4, 24, 4, 3, 0],
  [0, 2, 4, 23, 3.8, 3, 0], [1, 2, 4, 22, 3.6, 3, 0], [0, 2, 4, 21, 3.4, 3, 210], [1, 2, 5, 20, 3.2, 4, 210], [0, 2, 5, 19, 3.1, 4, 200], [1, 2, 5, 18, 3, 4, 200], [1, 2, 6, 17, 2.8, 5, 190]];
const ESPERAN = 6;

/* ---------- elegir la página ---------- */
// lo que tiene que pasar para llegar a k, sin contar lo que ya había pasado
const pasos4 = (meta, da) => { const L = [], f = k => { if (da.includes(k) || L.includes(k)) return; Object.keys(ESCN[k][2]).forEach(f); L.push(k); }; f(meta); return L; };
const TODAS = PAGS.map((p, i) => { const da = p[2].split(' ').filter(Boolean); return { t: p[0], ini: p[1], da, meta: p[3], fin: p[4], im: p[5], i, ne: pasos4(p[3], da).length }; });
const LARGOS = TODAS.map(p => p.ne).sort((a, b) => a - b), largo = n => LARGOS[Math.round((n - 1) / 14 * (LARGOS.length - 1))];
let ult = null;
// una página que todavía no esté en el libro (mientras queden), del largo que pide el nivel y distinta de la anterior
function elige(n, escritas) {
  const nue = TODAS.filter(p => !escritas.has(p.i)), base = nue.length ? nue : TODAS, otras = base.filter(p => p !== ult), L = otras.length ? otras : base, q = largo(n);
  const peso = p => Math.abs(p.ne - q) + (ult && p.ini === ult.ini ? 1.5 : 0) + (ult && p.meta === ult.meta ? .8 : 0) + Math.random() * .6;
  return L.map(p => [peso(p), p]).sort((a, b) => a[0] - b[0])[0][1];
}
// las escenas que se ofrecen: las necesarias, algunas libres (siempre tienen sentido) y algunas trampas
function reparte(H0, LI, TR) {
  const NEC = pasos4(H0.meta, H0.da), ya = new Set([...NEC, ...H0.da]), pal = new Set(NEC.map(k => ESCN[k][1]));
  const extra = t => Object.keys(ESCN).filter(k => ESCN[k][4] === t && !ya.has(k) && !pal.has(ESCN[k][1]) && Object.keys(ESCN[k][2]).every(p => ya.has(p)) && !(k === 'farol' && NEC.includes('fuego')));
  return { NEC, ESC: [...NEC, ...bar(extra(1)).slice(0, LI), ...bar(extra(2)).slice(0, TR)].map(k => { const e = ESCN[k]; return { id: k, f: e[0], w: e[1], pre: e[2], cas: e[3].split(' '), ti: e[4], no: e[5] }; }) };
}

const IMG = k => Z.ESC + k + '.webp', mini = k => '<img class="mini9" alt="" draggable="false" src="' + IMG(k) + '">', baja = t => t[0].toLowerCase() + t.slice(1);
// {p} es el protagonista: con mayúscula si empieza la frase
const quien = (t, h) => t.replace(/(^|[.!?…]\s+)?\{p\}/g, (_, a) => a === undefined ? baja(HEROE[h][0]) : a + HEROE[h][0]);

/* ---------- el libro: páginas guardadas {r: página, p: protagonista, e: escenas, t: título, m: mensaje}. La página trae su reflexión en [6] y su lugar en el tiempo en [7] ---------- */
const LIB = () => mem().libro.filter(q => PAGS[q.r] && HEROE[q.p] && q.e.every(k => ESCN[k]));
const tomas = q => [{ img: PAGS[q.r][5], tit: q.t, txt: HEROE[q.p][0] }, { img: PAGS[q.r][5], txt: quien(PAGS[q.r][1], q.p) }, ...q.e.map(k => ({ img: k, txt: ESCN[k][6] })), ...(PAGS[q.r][6] ? [{ img: PAGS[q.r][3], tit: PAGS[q.r][6] }] : []), { img: 'fuego', tit: '«' + q.m + '»', txt: 'Así quedó escrito en el libro de los fundadores.' }];
// el libro se lee en el orden en que ocurrieron los hechos
const orden = r => PAGS[r][7] === undefined ? r : PAGS[r][7];
const leerLibro = fin2 => { const L = LIB().slice().sort((a, b) => orden(a.r) - orden(b.r)); cine([{ img: 'historia', tit: 'El libro de los fundadores', txt: L.length === 1 ? 'Una página escrita.' : L.length + ' páginas, en el orden en que ocurrieron.' }, ...L.flatMap(tomas), { img: 'muro', tit: L.length < PAGS.length ? 'Continuará' : 'Fin', txt: L.length < PAGS.length ? 'Quedan páginas en blanco.' : 'El libro está completo.' }], fin2); };

/* La página queda escrita al firmarla. Si alguien sale mientras se la cuentan, el nivel igual se cuenta. */
let pend = 0;
const cobra = () => { const n = pend; pend = 0; if (n && Almacen.niveles(ID) < Almacen.NIVELES && Almacen.siguiente(ID) === n) { const E = window.Energia; if (!E || !E.pide || !E.pide(ID, n) || E.gastar(ID)) Almacen.superar(ID, n); } };
const asegura = () => { const M = Z.M; if (M.__lluvia) return; M.__lluvia = 1; const d = M.destruir; M.destruir = () => { cobra(); d(); }; };

// ñ y n valen lo mismo: no todos los teclados tienen ñ
const igual = (l, k) => l === k || (l === 'Ñ' && k === 'N'), primera = k => k[0] === 'Ñ' ? 'N' : k[0];
// la letra de una tecla, también si el teclado está componiendo una tilde
const letra = e => { const k = simp(e.key || ''); if (k.length === 1) return /[A-ZÑ]/.test(k) ? k : ''; if (e.isComposing || /^(Process|Unidentified)$/.test(e.key)) { const c = /^Key([A-Z])$/.exec(e.code || ''); return c ? c[1] : ''; } return ''; };

/* ================= 1. LA LLUVIA ================= */
function lluvia(n, j) {
  cobra(); asegura();
  const [LI, TR, COM, cae0, cada0, mxs, SEG] = LLV[n], yo = Z.vida, H0 = elige(n, new Set(LIB().map(q => q.r))), { NEC, ESC } = reparte(H0, LI, TR), NE = NEC.length, queman = n > ESPERAN; ult = H0;
  const cola = bar(ESC.map(e => e.w)), TOT = cola.length, salv = [], per = [];
  const caeB = cae0 * (Z.ctx.config.fuenteLegible ? 1.6 : 1);
  let cae = caeB, cada = cada0, mx = mxs, P = [], ob = null, comb = 0, ya = false, sig = .3, len = 1, lenT = 0, W = 0, H = 0, suelo = 0;
  j.innerHTML = `<div class="mesa cielo2" id="ce"><svg id="ra" class="capa"></svg><img id="lib" src="assets/ciudad/libro.webp" alt="" draggable="false"></div><div class="lado"><h3>Palabras salvadas</h3><div class="num"><span id="he">0</span> de ${TOT}</div><div class="comb" id="cb">&nbsp;</div><div class="salv chi2" id="sv"></div><p class="ama">${queman ? 'Con ellas escribirás una página del libro. La que toque el suelo volverá <b>quemada</b>: le faltarán letras.' : 'Con ellas escribirás una página del libro. No hay prisa: te esperan.'}</p></div>`;
  const ce = $('#ce'), ra = $('#ra');
  const mide = () => { if (!ce.isConnected) return; W = ce.clientWidth; H = ce.clientHeight; const t = $('.tecl2', ce); suelo = Math.max(60, H - (t ? t.offsetHeight + 62 : 158)); ra.setAttribute('viewBox', `0 0 ${W} ${H}`); };
  mide(); new ResizeObserver(mide).observe(ce);
  const carriles = () => Math.max(1, Math.min(mx, Math.floor(W / 190)));
  const hud = () => { $('#he').textContent = salv.length + per.length; $('#cb').innerHTML = comb > 2 ? '¡' + comb + ' seguidas!' : '&nbsp;'; $('#sv').innerHTML = salv.map(w => `<span>${w}</span>`).join('') + per.map(w => `<span class="quem">${w}</span>`).join(''); };
  const pinta = p => { p.e.innerHTML = (p.oro ? '<s>⏳</s> ' : '') + [...p.w].map((l, i) => `<i class="${i < p.i ? 'ok' : i === p.i && p === ob ? 'va' : ''}">${l}</i>`).join(''); p.e.classList.toggle('ob', p === ob); p.an = p.e.offsetWidth; };
  const nueva = () => {
    const usa = new Set(P.map(p => primera(p.k))), C = carriles(), libres = Array.from({ length: C }, (_, i) => i).filter(i => !P.some(p => p.c % C === i)), q = cola.findIndex(w => !usa.has(primera(simp(w))));
    if (q < 0 || !libres.length) return; const w = cola.splice(q, 1)[0], e = document.createElement('div'), p = { w, k: simp(w), oro: queman && Math.random() < .16, c: el(libres), r: Math.random(), y: 4, i: 0, e };
    e.className = 'cae' + (p.oro ? ' oro2' : ''); ce.append(e); P.push(p); pinta(p);
  };
  const rayo = p => { const a = [W / 2, H - 104], b = [p.x + p.an / 2, p.y + p.e.offsetHeight], m = [(a[0] + b[0]) / 2 + (Math.random() - .5) * 50, (a[1] + b[1]) / 2], l = nodo('path', { d: `M${a}L${m}L${b}`, fill: 'none', stroke: '#bff0ff', 'stroke-width': 5, 'stroke-linecap': 'round' }, ra); l.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 190, fill: 'both' }).onfinish = () => l.remove(); destellos(ra, b[0], b[1], 3, ['#fff', '#7fe0ff'], { chispa: 1, d: 34, t: 260, s: .6 }); };
  const mira = () => { if (ya || cola.length || P.length) return; ya = true; const va = () => { if (yo !== Z.vida) return; if (Z.quieto()) setTimeout(va, 300); else puente(); }; setTimeout(va, 700); };
  // si una se quema, las que faltan caen más despacio y de a menos: quien escribe despacio también llega
  const quema = p => { p.e.remove(); P = P.filter(q => q !== p); if (ob === p) ob = null; comb = 0; per.push(p.w); cae = Math.min(cae * 1.2, caeB * 2); cada = Math.min(cada * 1.2, cada0 * 2); mx = Math.max(1, mx - 1); destellos(ra, p.x + 50, suelo + 50, 18, ['#ff7a2c', '#ffd86a'], { d: 110, t: 700 }); son(120, .3, 'sawtooth', .08); hud(); di('«' + p.w + '» se quemó al caer. Volverá, pero le faltarán letras.', 'no'); mira(); };
  const salva = p => {
    comb++; const X = p.x + p.an / 2; destellos(ra, X, p.y + 20, 16, ['#ffcf8a', '#fff'], { d: 110, t: 700 }); [0, 1, 2].forEach(i => setTimeout(() => cristal(500 + i * 110 + comb * 14), i * 60));
    p.e.animate([{}, { left: W / 2 - 20 + 'px', top: H - 80 + 'px', transform: 'scale(.2)', opacity: 0 }], { duration: Z.ctx.config.animaciones ? 420 : 1, easing: 'ease-in', fill: 'both' }).onfinish = () => p.e.remove();
    P = P.filter(z => z !== p); ob = null; if (p.oro) { len = .3; lenT = 6; ce.classList.add('lento'); di('⏳ La lluvia se detiene un momento.', 'si'); } salv.push(p.w); hud(); mira();
  };
  const deja = () => { if (!ob) return; const o = ob; o.i = 0; ob = null; pinta(o); };
  const falla1 = o => { mal(); comb = 0; hud(); if (o) { o.e.classList.add('tiembla'); setTimeout(() => o.e.classList.remove('tiembla'), 260); } };
  const tecla = k => {
    if (ya || Z.quieto()) return; const otra = () => P.filter(p => p !== ob && igual(p.k[0], k)).sort((a, b) => b.y - a.y)[0];
    if (!ob) { ob = otra() || null; if (!ob) { falla1(); return; } }
    if (!igual(ob.k[ob.i], k)) { const o = ob.i <= 1 && otra(); if (!o) { falla1(ob); return; } deja(); ob = o; }
    ob.i++; rayo(ob); son(440 + ob.i * 45, .07); if (ob.i === ob.k.length) salva(ob); else pinta(ob);
  };
  const oy = e => {
    if (yo !== Z.vida || !j.isConnected) { removeEventListener('keydown', oy); return; }
    if (ya || e.repeat || ((e.ctrlKey || e.altKey) && !(e.getModifierState && e.getModifierState('AltGraph'))) || e.metaKey || Z.quieto()) return;
    if (e.key === 'Backspace' || e.key === 'Escape') { if (ob) { deja(); e.preventDefault(); } return; }
    const k = letra(e); if (k) { e.preventDefault(); tecla(k); }
  };
  addEventListener('keydown', oy);
  // teclado en pantalla: en tabletas y teléfonos, o apenas alguien toca con el dedo
  const teclado = () => { if ($('.tecl2', ce)) return; ce.insertAdjacentHTML('beforeend', '<div class="tecl2 tres9">' + [...'QWERTYUIOPASDFGHJKLÑZXCVBNM'].map(c => `<button type="button" tabindex="-1" data-t="${c}">${c}</button>`).join('') + '</div>'); $('#lib').hidden = true; mide(); };
  if (matchMedia('(pointer:coarse)').matches) teclado();
  ce.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-t]'); if (b) { e.preventDefault(); tecla(b.dataset.t); return; } if (e.pointerType === 'touch') teclado();
    const w = e.target.closest('.cae'), p = w && P.find(q => q.e === w); if (p && p !== ob && !ya) { deja(); ob = p; pinta(p); son(440, .07); }
  });
  let u = performance.now();
  (function f(t) {
    if (yo !== Z.vida || !ce.isConnected) return; const dt = Math.max(0, Math.min(.1, (t - u) / 1000)); u = t;
    if (!ya && !Z.quieto()) {
      if (lenT > 0 && (lenT -= dt) <= 0) { len = 1; ce.classList.remove('lento'); }
      sig -= dt * len; if (cola.length && (sig <= 0 || !P.length) && P.length < mx) { sig = cada; nueva(); }
      const C = carriles(), an = (W - 20) / C;
      P.slice().forEach(p => {
        p.y += dt * len * suelo / (cae * (1 + Math.max(0, p.k.length - 5) * .08)) * (p === ob && p.i ? .5 : 1); if (!queman) p.y = Math.min(p.y, suelo);
        p.x = Math.max(4, Math.min(W - p.an - 4, 10 + (p.c % C) * an + p.r * Math.max(0, an - p.an - 8))); p.e.style.left = p.x + 'px'; p.e.style.top = p.y + 'px'; p.e.classList.toggle('pel', queman && p.y > suelo * .7); if (queman && p.y >= suelo && !ya) quema(p);
      });
    }
    requestAnimationFrame(f);
  })(u);
  hud(); di(n === 1 ? 'Escribe con el teclado la palabra que cae. No importan mayúsculas ni tildes.' : n === 3 ? 'Ahora caen dos a la vez. Empieza por la que quieras.' : n === ESPERAN + 1 ? 'Desde aquí, las palabras que toquen el suelo se queman. Las de ⏳ detienen la lluvia un momento.' : '');
  window.__llu = () => { const o = ob || P.slice().sort((a, b) => b.y - a.y)[0]; return ya || !o ? '' : o.k.slice(o.i); };

  /* ---------- entre las dos partes ---------- */
  const puente = () => {
    const w = vent('<h2>Una página sin escribir</h2><p>' + quienSea(H0.ini) + '</p><div class="pasos"><div>' + mini('paginas') + '<span>' + (COM ? 'Pon cada palabra en su escena.' : 'Mira cada escena.') + '</span></div><div>' + mini('historia') + '<span>Elige las que sirven y ponlas en orden: nada ocurre antes que su causa.</span></div><div>' + mini(H0.meta) + '<span>Tu historia debe terminar así: <b>' + H0.fin + '</b></span></div></div><button class="oro" id="fue1">Ir junto al fuego</button>');
    $('#fue1').onclick = () => { w.remove(); piedra(); fogata(); }; $('#fue1').focus();
  };
  const quienSea = t => t.replace(/(^|[.!?…]\s+)?\{p\}/g, (_, a) => a === undefined ? 'alguien' : a + 'Alguien');

  /* ================= 2. JUNTO AL FUEGO: componer, contar y firmar la página ================= */
  const fogata = () => {
    const NS2 = NE + ESC.filter(e => e.ti === 1).length, minimo = Math.min(2, NE), HE = bar(HEROE.map((_, i) => i)).slice(0, 3);
    let he = null, sel = null, selE = null, lla = 4, int = 0, oc = false, que = SEG, firma = false, quedan = n === 1 ? Infinity : 0, listo = false;
    // a cuáles les falta la palabra: primero a las que se quemaron
    const faltan = new Set(bar(ESC.map((e, k) => k)).sort((a, b) => per.includes(ESC[b].w) - per.includes(ESC[a].w)).slice(0, COM)), mazo = bar(ESC.map((e, k) => ({ ...e, k, ok: !faltan.has(k), err: 0 }))), fila = Array(NS2).fill(null), deK = k => mazo.find(q => q.k === k);
    const FI = bar(mazo.filter(e => !e.ok).map(e => ({ w: e.w, q: per.includes(e.w) }))), ver = f => f.q ? [...f.w].map((l, i) => i % 2 ? '·' : l).join('') : f.w;
    j.innerHTML = '<div class="mesa col fog"><div class="lienzo" id="es"><div class="im fijo"></div><div class="im" id="im"></div><svg class="capa" id="chi"></svg><p class="sub" id="sub"></p></div><div class="filaE" id="fi"></div><div class="mazo ' + (mazo.length > 8 ? 'dos' : '') + '" id="ma"></div><div class="palq" id="pa"></div></div><div class="lado"><h3>El fuego</h3><div class="num llamas" id="ll"></div>' + (SEG ? '<div class="fid"><i id="tie" style="width:100%"></i></div>' : '') + '<h3>Debe terminar así</h3>' + mini(H0.meta) + '<p class="ama metaF">' + H0.fin + '</p><p class="ama" id="ayu"></p><button id="con" class="oro" disabled>Contar la historia</button><button id="pi">💡 Pista</button></div>';
    Z.M.pintaPistas();
    const chispas = (a, b, m, col) => { const c = $('#chi'), w = c.clientWidth || 600, h = c.clientHeight || 200; c.setAttribute('viewBox', '0 0 ' + w + ' ' + h); destellos(c, w * a, h * b, m, col, { d: w * .3, t: 1200 }); };
    const muestra = (k, cl = '') => { const v = $('#im'); v.className = 'im on ' + cl; v.style.backgroundImage = 'url(' + IMG(k) + ')'; v.style.animation = 'none'; void v.offsetWidth; v.style.animation = ''; };
    const inicio2 = () => quien(H0.ini, he), frase = e => e.f.replace('*', e.ok ? '<b>' + e.w + '</b>' : '<u>____</u>'), llena = () => fila.filter(q => q !== null);
    const llamas = () => { $('#ll').innerHTML = Array.from({ length: 4 }, (_, i) => '<i class="' + (i < lla ? 'viva' : '') + '"></i>').join(''); $('#ll').setAttribute('aria-label', lla + ' de 4 llamas'); $('#es').style.filter = 'brightness(' + (.62 + lla * .1) + ')'; };
    const quita2 = () => $$('.guia', j).forEach(z => z.classList.remove('guia'));
    const v2 = () => {
      // al redibujar se conserva el foco: con el teclado no hay que volver a empezar desde arriba
      const ac = document.activeElement, dentro = ac && j.contains(ac) && ac.closest('.filaE,.mazo,.palq'), gr = dentro && dentro.id, cual = dentro && [...dentro.children].indexOf(ac.closest('button'));
      llamas(); $('#fi').innerHTML = fila.map((k, i) => { const e = k === null ? null : deK(k); return '<button type="button" class="hue4 ' + (e ? 'lle' : '') + '" data-h="' + i + '" aria-label="Lugar ' + (i + 1) + (e ? ': ' + esca(e.f.replace('*', e.w)) + ' Tócalo para quitarla' : ', vacío') + '"' + (e ? ' style="background-image:linear-gradient(#0b0d14b0,#0b0d14e0),url(' + IMG(e.id) + ')"' : '') + '><small>' + (i + 1) + '</small>' + (e ? '<span>' + frase(e) + '</span>' : '') + '</button>'; }).join('');
      $('#ma').innerHTML = mazo.filter(e => !fila.includes(e.k)).map(e => '<button type="button" class="esce ' + (e.ok ? '' : 'falta') + (sel !== null && !e.ok ? ' pide' : '') + (selE === e.k ? ' elegida' : '') + '" data-e="' + e.k + '">' + mini(e.id) + '<span>' + frase(e) + '</span></button>').join('');
      $('#pa').innerHTML = FI.map((f, i) => f.u ? '' : '<button type="button" class="ficha3 ' + (sel === i ? 'on ' : '') + (f.q ? 'quem' : '') + '" data-f="' + i + '">' + ver(f) + '</button>').join('');
      const pu = llena().length, sin = mazo.some(e => !e.ok); $('#con').disabled = pu < minimo || oc;
      $('#ayu').innerHTML = sin ? 'Lleva cada <b>palabra</b> a la <b>escena</b> donde encaja.' : pu < minimo ? 'Pon las escenas en <b>orden</b>. Elige solo las que sirven.' : '¿Llega a su final? <b>Cuéntala</b> y lo sabrás.';
      if (gr) { const L = $$('#' + gr + '>button', j), b = L[Math.min(cual, L.length - 1)] || $$('.mazo>button,.palq>button,#con:not(:disabled)', j)[0]; if (b) b.focus({ preventScroll: true }); }
    };
    const falla = t => {
      mal(); lla--; if (Z.ctx.config.animaciones) $('.mesa', j).animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(0)' }], { duration: 170, iterations: 2 });
      if (lla <= 0) { lla = 2; que = Math.max(que, SEG * .5); fila.fill(null); di('El fuego se apagó. Lo reavivaste, pero la página se borró. ' + t, 'no'); son(60, .9, 'sawtooth', .12); } else di(t, 'no'); v2();
    };

    /* ----- contar = ejecutar: cada escena necesita que ya haya pasado su causa ----- */
    const cuenta = async () => {
      const N = llena().length; if (oc || firma || N < minimo) return; oc = true; int++; sel = selE = null; quita2(); v2(); di('Silencio. El fuego escucha…'); $('#sub').textContent = inicio2(); muestra(H0.im); await espe(1700); if (yo !== Z.vida) return;
      const pas = new Set(H0.da);
      for (let i = 0; i < N; i++) {
        const e = deK(fila[i]), B = $('.hue4[data-h="' + i + '"]', j); $$('.hue4', j).forEach(q => q.classList.remove('lee')); B.classList.add('lee'); $('#sub').innerHTML = frase(e);
        const fa = Object.keys(e.pre).find(q => !pas.has(q)), t = e.ti === 2 ? e.no : fa ? e.pre[fa] : ''; muestra(e.id); son(110 + i * 12, .9, 'sine', .07); await espe(1500); if (yo !== Z.vida) return;
        if (t) { B.classList.add('rota'); muestra(e.id, 'rota3'); await espe(900); if (yo !== Z.vida) return; for (let z = i; z < NS2; z++) fila[z] = null; oc = false; falla(t); $('#sub').textContent = 'El relato se detuvo aquí. Corrige y cuéntalo otra vez.'; if (n === 1) pista(); return; }
        pas.add(e.id); B.classList.add('bien');
      }
      if (!pas.has(H0.meta)) { oc = false; falla('Todo tiene sentido, pero la historia todavía no llega a su final: «' + H0.fin + '».'); $('#sub').textContent = 'Le falta algo. ¿Qué tiene que pasar todavía?'; if (n === 1) pista(); return; }
      firma = true; oc = false; firmar();
    };

    /* ----- el título y el mensaje son de quien juega ----- */
    const firmar = () => {
      di('La historia tiene sentido. Ahora es tuya: fírmala.', 'si'); chispas(.5, .6, 40, ['#ffd98a', '#ff8a2c']); cristal(330); $('#sub').textContent = 'Quedará en el libro de los fundadores.'; muestra('historia'); $('#pa').innerHTML = ''; $('#con').hidden = true; $('#pi').hidden = true; $('#ayu').textContent = 'Usa una idea o escribe la tuya. Aquí no hay respuesta mala.';
      const TI = [H0.t, ('La página de ' + baja(HEROE[he][0])).replace('de el ', 'del '), 'Paso a paso'], uM = (LIB().slice(-1)[0] || {}).m, ME2 = bar(MENS.filter(t => t !== uM)).slice(0, 3), chi2 = (L, a) => L.map((t, i) => '<button type="button" class="idea" data-' + a + '="' + i + '">' + esca(t) + '</button>').join('');
      $('#fi').innerHTML = ''; $('#ma').className = 'mazo'; $('#ma').innerHTML = '<div class="firma"><label>Título de tu página<input id="tit" maxlength="44" placeholder="' + esca(TI[0]) + '" autocomplete="off"></label><div>' + chi2(TI, 'ti') + '</div><label>Tu mensaje para quienes vengan después<input id="men" maxlength="80" placeholder="' + esca(ME2[0]) + '" autocomplete="off"></label><div>' + chi2(ME2, 'me') + '</div><button type="button" id="gra" class="oro">Guardar y escuchar la historia</button></div>'; firmar.TI = TI; firmar.ME = ME2;
      if (!matchMedia('(pointer:coarse)').matches) $('#tit').focus();
    };
    const cierra = () => {
      if (listo) return; listo = true; const ti = $('#tit').value.trim() || firmar.TI[0], me = $('#men').value.trim() || firmar.ME[0], L = llena().map(deK), li = L.filter(e => e.ti === 1).length, pag = { r: H0.i, p: he, e: L.map(e => e.id), t: ti, m: me }, M2 = mem();
      M2.libro = [...M2.libro.filter(q => q.r !== pag.r), pag].slice(-PAGS.length); pend = n; Almacen.guardar(); $('#ma').innerHTML = ''; di('');
      cine(tomas(pag), () => { pend = 0; fin(3, PAGS[H0.i][6] || '«' + esca(me) + '»', '<div class="pagi9">' + [mini(H0.im), ...L.map(e => mini(e.id))].join('') + '</div><p><b>' + esca(ti) + '</b> ya está en el libro (' + LIB().length + ' de ' + PAGS.length + ' páginas).' + (PAGS[H0.i][6] ? ' Firmaste: «' + esca(me) + '»' : '') + '</p><p>' + (int === 1 ? 'Tuvo sentido a la primera.' : 'La corregiste hasta que tuvo sentido: ' + int + ' intentos.') + (li ? ' Le agregaste ' + li + (li === 1 ? ' escena tuya.' : ' escenas tuyas.') : '') + '</p>'); });
    };

    /* ----- pistas: cada una acompaña tres acciones ----- */
    const pista = () => {
      quita2(); if (he === null) { const b = $('[data-p2]', j); if (b) b.classList.add('guia'); return; }
      const g = e => e && e.classList.add('guia'), en = (a, v) => $('[data-' + a + '="' + v + '"]', j), fe = mazo.find(e => !e.ok);
      if (fe) { if (sel !== null) { const s1 = mazo.find(e => !e.ok && e.w === FI[sel].w); if (s1) { g(en('e', s1.k)); return; } } const q = selE !== null && !deK(selE).ok ? deK(selE) : fe; g(en('f', FI.findIndex(f => !f.u && f.w === q.w))); return; }
      const pas = new Set(H0.da), bien = e => Object.keys(e.pre).every(p => pas.has(p));
      for (let i = 0; i < NS2; i++) { if (fila[i] === null) { if (pas.has(H0.meta)) break; const e = mazo.find(q => q.ti === 0 && !fila.includes(q.k) && bien(q)); g(e && en('e', e.k)); return; } const e = deK(fila[i]); if (e.ti === 2 || !bien(e)) { g(en('h', i)); return; } pas.add(e.id); }
      if (pas.has(H0.meta)) g($('#con')); else g(en('h', fila.findIndex(k => deK(k).ti === 1)));
    };
    // tras cada acción: sigue guiando si la pista todavía alcanza
    const tras = (hecho, ten) => { if (n > 1) quedan = ten ? quedan - (hecho ? 1 : 0) : 0; if (quedan > 0) pista(); };

    /* ----- acciones: sirven igual para el toque, el arrastre y el teclado ----- */
    const encaja = (i, k) => {
      const f = FI[i], q = deK(k); sel = selE = null;
      if (f.w === q.w) { q.ok = true; f.u = 1; cristal(392); di('Encaja.', 'si'); muestra(q.id); $('#sub').innerHTML = frase(q); v2(); return true; }
      muestra(q.id);
      // la primera duda en una escena no cuesta nada; insistir sin mirar, sí
      if (q.cas.includes(f.w) || !q.err++) { son(240, .12); di('«' + f.w + '» no va ahí. Mira otra vez la imagen de esa escena.'); v2(); } else falla('«' + q.f.replace('*', f.w) + '» no tiene sentido.');
      return false;
    };
    const coloca = (k, en) => {
      const q = deK(k); if (!q.ok) { di('A esa escena todavía le falta su palabra.'); return false; }
      const L = llena(); if (L.length >= NS2) { di('Ya no hay espacio. Quita una escena tocándola.'); return false; }
      L.splice(en === undefined ? L.length : Math.min(en, L.length), 0, k); fila.fill(null); L.forEach((x, z) => fila[z] = x); selE = null; piedra(); di(''); muestra(q.id); $('#sub').innerHTML = frase(q); v2(); return true;
    };
    const quita = i => { if (fila[i] === null) return; const L = llena(); L.splice(i, 1); fila.fill(null); L.forEach((q, z) => fila[z] = q); son(300, .08); v2(); };
    const mueve = (i, a) => { const L = llena(), [x] = L.splice(i, 1); L.splice(Math.min(a, L.length), 0, x); fila.fill(null); L.forEach((q, z) => fila[z] = q); piedra(); v2(); };

    let sinClic = false, arr = null;
    j.addEventListener('click', e => {
      if (sinClic) { sinClic = false; return; } const b = e.target.closest('button'); if (!b || oc) return; const ten = !!$('.guia', j), d = b.dataset;
      if (d.p2 !== undefined) { if (he !== null) return; he = +d.p2; piedra(); $('#sub').textContent = inicio2(); muestra(H0.im); v2(); const b1 = $('.palq>button,.mazo>button', j); if (b1 && !e.detail) b1.focus(); di(n === 1 ? '¿Qué tuvo que pasar primero?' : n === 2 ? 'Una de las escenas es libre: ponla donde quieras o déjala fuera.' : n === 3 ? 'Cuidado: no todas las escenas son un paso de verdad.' : COM && n === 4 ? 'Algunas escenas perdieron su palabra. Devuélvesela.' : ''); if (n === 1) pista(); return; }
      if (he === null) { if (b.id === 'pi') di('Primero elige quién vivió esta historia.'); return; }
      if (firma) { if (d.ti) $('#tit').value = firmar.TI[+d.ti]; else if (d.me) $('#men').value = firmar.ME[+d.me]; else if (b.id === 'gra') cierra(); return; }
      if (b.id === 'pi') { if (!ten) { if (!Z.pista()) return; if (n > 1) quedan = 3; } pista(); return; }
      if (b.id === 'con') { cuenta(); return; }
      quita2();
      if (d.f !== undefined) { const i = +d.f; if (selE !== null) { tras(encaja(i, selE), ten); return; } sel = sel === i ? null : i; son(560, .06); v2(); tras(false, ten); }
      else if (d.e !== undefined) {
        const k = +d.e, q = deK(k); if (q.ok) { tras(coloca(k), ten); return; } if (sel !== null) { tras(encaja(sel, k), ten); return; }
        selE = selE === k ? null : k; muestra(q.id); $('#sub').innerHTML = frase(q); if (selE !== null) di('Ahora toca la palabra que le falta.'); v2(); tras(false, ten);
      } else if (d.h !== undefined) { quita(+d.h); tras(true, ten); }
    });
    // arrastrar: una palabra a su escena, una escena a la fila, o cambiarla de lugar
    const sueltaA = () => { if (!arr) return; if (arr.som) arr.som.remove(); if (arr.b) arr.b.classList.remove('vuela'); arr = null; };
    j.addEventListener('dragstart', e => e.preventDefault());
    j.addEventListener('pointerdown', e => { sinClic = false; const b = e.target.closest('[data-f],[data-e],.hue4.lle'); if (!b || e.button || !e.isPrimary || oc || firma || he === null) return; arr = { b, x: e.clientX, y: e.clientY, som: null }; });
    const alMover = e => {
      if (yo !== Z.vida || !j.isConnected) { removeEventListener('pointermove', alMover); removeEventListener('pointerup', alSoltar); removeEventListener('pointercancel', sueltaA); sueltaA(); return; }
      if (!arr || !e.isPrimary) return; if (!e.buttons) { sueltaA(); return; } if (!arr.som) { if (Math.hypot(e.clientX - arr.x, e.clientY - arr.y) < 12) return; if (!arr.b.isConnected) { arr = null; return; } const r = arr.b.getBoundingClientRect(), s = arr.som = arr.b.cloneNode(true); s.classList.add('sombra9'); s.classList.remove('guia'); s.style.width = r.width + 'px'; s.style.height = r.height + 'px'; $('.fog', j).append(s); arr.b.classList.add('vuela'); arr.w = r.width; arr.h = r.height; }
      arr.som.style.left = e.clientX - arr.w / 2 + 'px'; arr.som.style.top = e.clientY - arr.h / 2 + 'px';
    };
    const alSoltar = e => {
      if (!arr || !e.isPrimary) return; const A = arr, d = A.b.dataset; if (!A.som) { arr = null; return; } sueltaA(); sinClic = true; setTimeout(() => { sinClic = false; }, 60);
      if (oc || firma || Z.quieto() || !A.b.isConnected) return; const z = document.elementFromPoint(e.clientX, e.clientY); if (!z || !j.contains(z)) return; const E = z.closest('[data-e]'), hu = z.closest('[data-h]'), F = z.closest('.filaE'), ten = !!$('.guia', j); quita2();
      if (d.f !== undefined) { if (E && !deK(+E.dataset.e).ok) tras(encaja(+d.f, +E.dataset.e), ten); else { if (E || hu) di('Esa escena ya tiene su palabra.'); tras(false, ten); } }
      else if (d.e !== undefined) { if (F || hu) tras(coloca(+d.e, hu ? +hu.dataset.h : undefined), ten); else tras(false, ten); }
      else if (hu) { if (hu !== A.b) mueve(+d.h, +hu.dataset.h); tras(false, ten); } else if (!F) { quita(+d.h); tras(true, ten); }
    };
    addEventListener('pointermove', alMover); addEventListener('pointerup', alSoltar); addEventListener('pointercancel', sueltaA);
    j.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing || !firma) return; if (e.target.id === 'tit') { e.preventDefault(); $('#men').focus(); } else if (e.target.id === 'men') { e.preventDefault(); cierra(); } });

    llamas(); $('#sub').textContent = '¿Quién vivió esta historia?'; $('#ma').innerHTML = HE.map(h => '<button type="button" class="esce prot" data-p2="' + h + '">' + mini(HEROE[h][2]) + '<span><b>' + HEROE[h][0] + '</b><br>' + HEROE[h][1] + '</span></button>').join(''); $('#ayu').textContent = 'Elige a tu protagonista.'; di(''); $('[data-p2]', j).focus({ preventScroll: true });
    let u2 = performance.now();
    if (SEG) (function f(t) { if (yo !== Z.vida || !$('#tie')) return; const dt = Math.max(0, Math.min(.1, (t - u2) / 1000)); u2 = t; if (he !== null && !oc && !firma && !Z.quieto()) { que -= dt; const e = $('#tie'); e.style.width = Math.max(0, que / SEG * 100) + '%'; e.style.background = que < SEG * .25 ? '#ff4a3c' : '#ff9a3c'; if (que <= 0) { que = SEG; falla('El fuego se consumió mientras pensabas.'); } } requestAnimationFrame(f); })(u2);
  };
}

// al entrar al edificio: escribir una página o leer el libro completo. Entre un nivel y otro no se vuelve a preguntar
const portada = sigue => {
  cobra(); asegura(); const L = LIB(), M = Z.M; if (!L.length || M.__portada) { M.__portada = 1; sigue(); return; }
  const q = PAGS.length - L.length, v = vent('<h2>El libro de los fundadores</h2><p>' + (L.length === 1 ? 'Ya escribiste una página.' : 'Ya escribiste ' + L.length + ' páginas.') + (q ? ' Quedan ' + q + ' en blanco.' : ' El libro está completo.') + '</p><div class="pagi">' + L.slice(-8).map(g => mini(g.e[g.e.length - 1])).join('') + '</div><button class="oro" id="esc1">Escribir una página</button> <button class="sec" id="lee1">Leer el libro de principio a fin</button>');
  $('#esc1').onclick = () => { v.remove(); M.__portada = 1; sigue(); }; $('#lee1').onclick = () => { v.remove(); leerLibro(() => portada(sigue)); }; $('#esc1').focus();
};
window.__lluvia = { LLV, TODAS, elige, reparte, largo, pon: p => { ult = p; } };

window.JUEGOS.libro = { pantallaCompleta: true, iniciar: (cont, ctx) => Z.montar(cont, ctx, { id: 'lluvia', clase: 'z-lluvia', titulo: 'Lluvia de palabras', meta: 'Salva las palabras que caen y escribe con ellas una página del libro de los fundadores.', consejo: 'Escribe la palabra que está más cerca del suelo. Después, piensa qué tuvo que pasar primero.', logro: 'Escribiste una página del libro de los fundadores.', jugar: lluvia, portada,
  historia: [['fuego', 'Junto al fuego, los fundadores contaban lo que habían vivido.'], ['ini_libro', 'Una tormenta deshizo su libro. Sus palabras siguen cayendo del cielo.'], ['historia', 'Sálvalas y vuelve a escribirlo, página por página.']],
  ayuda: [['ini_libro', 'Escribe con el teclado la palabra que cae. Con la tecla de borrar cambias de palabra. Desde el nivel 7, si toca el suelo se quema.'], ['paginas', 'Junto al fuego, toca o arrastra las escenas y ponlas en orden. Si algo no tiene sentido, el fuego se debilita.'], ['muro', 'Firma tu página y escúchala de principio a fin. Quedará en el libro.']] }) };
})();
