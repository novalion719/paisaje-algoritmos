/* Actividad 5: El cristal del altar (Evaluar × Intrapersonal, optativa).
   Torre de Hanói con la meta en el centro. Se arma como cada quien considere: completarlo siempre supera el nivel.
   Al final se compara el camino propio con el más corto posible (calculado con una búsqueda) y se ganan de 1 a 3 cristales.
   El mejor resultado de cada nivel queda en Almacen.estado.piedra.cristal = { nivel: 1 a 3 }. */
(function () {
'use strict';
const Z = window.Piezas, { $, $$, el, espe, son, piedra, cristal, mal, fiesta, nodo, aSvg, destellos, di, mem } = Z;
const ID = 'robots';

/* ================= NIVELES =================
   [fragmentos, movimientos del camino más corto, cómo empieza]
   lados: repartidos a izquierda y derecha · torre: todos juntos a un lado · altar: hay fragmentos estorbando en el altar */
const NIV = [0, [2, 2, 'lados'], [2, 3, 'altar'], [3, 5, 'lados'], [3, 7, 'torre'], [4, 8, 'lados'], [4, 10, 'altar'], [4, 13, 'altar'], [4, 15, 'torre'],
  [5, 19, 'lados'], [5, 23, 'altar'], [5, 27, 'altar'], [5, 31, 'torre'], [6, 35, 'lados'], [6, 41, 'altar'], [6, 47, 'altar']];

// reglas y distancias: s = posición de todos los fragmentos en base 3 (0 izquierda, 1 altar, 2 derecha); el fragmento 0 es el más angosto
const REG = {};
function reglas(K) {
  if (REG[K]) return REG[K];
  const T = 3 ** K, D = new Int16Array(T).fill(-1), P = Array.from({ length: K }, (_, i) => 3 ** i), META = P.reduce((a, b) => a + b, 0);
  const en = (s, k) => (s / P[k] | 0) % 3, cima = (s, a) => { for (let k = 0; k < K; k++) if (en(s, k) === a) return k; return 99; };
  const veci = s => { const c = [0, 1, 2].map(a => cima(s, a)), L = []; for (let a = 0; a < 3; a++) if (c[a] < 99) for (let b = 0; b < 3; b++) if (c[a] < c[b]) L.push([s + (b - a) * P[c[a]], a, b]); return L; };
  const Q = [META]; D[META] = 0;
  for (let i = 0; i < Q.length; i++) for (const v of veci(Q[i])) if (D[v[0]] < 0) { D[v[0]] = D[Q[i]] + 1; Q.push(v[0]); }
  return (REG[K] = { K, P, D, META, en, cima, veci });
}
// todos los comienzos que cumplen lo que pide el nivel: el camino más corto mide exactamente lo indicado
function comienzos(n) {
  const [K, op, modo] = NIV[n], R = reglas(K), L = [];
  for (let s = 0; s < R.D.length; s++) {
    if (R.D[s] !== op || R.en(s, K - 1) === 1) continue;
    const u = Array.from({ length: K }, (_, k) => R.en(s, k)), hayAltar = u.includes(1), dos = new Set(u).size > 1;
    if (modo === 'torre' ? !dos : modo === 'lados' ? !hayAltar && dos : hayAltar) L.push(s);
  }
  return L;
}
const cerca = op => op + Math.max(2, Math.ceil(op * .25)), nota = (N, op) => N <= op ? 3 : N <= cerca(op) ? 2 : 1;
const ultimo = {};
const mejores = () => { const p = mem(); return (p.cristal = p.cristal || {}); };
const ganados = () => Object.values(mejores()).reduce((a, b) => a + (b | 0), 0);
const gemas = (e, cl = '') => '<div class="gemas ' + cl + '" role="img" aria-label="' + e + ' de 3 cristales">' + [1, 2, 3].map(i => '<i class="' + (i <= e ? 's' : '') + '">🔷</i>').join('') + '</div>';

/* El nivel se gana al colocar el último fragmento. Si alguien sale antes de ver la ventana, igual se cuenta. */
let pend = null;
const premia = () => window.Energia ? Energia.dar(ID, 1, '🔷') : 0;
// con la despensa vacía el premio llega primero y paga este nivel; si hay comida llega después, para que no se pierda por falta de espacio
const vacia = () => !!window.Energia && !!Energia.comida && !Energia.comida(ID);
const cobra = () => { const p = pend; pend = null; if (!p) return; if (p.premio && vacia()) { premia(); p.premio = false; } if (Almacen.niveles(ID) < Almacen.NIVELES && Almacen.siguiente(ID) === p.n) { const E = window.Energia; if (!E || !E.pide || !E.pide(ID, p.n) || E.gastar(ID)) Almacen.superar(ID, p.n); } if (p.premio) premia(); };
const asegura = () => { const M = Z.M; if (M.__cristal) return; M.__cristal = 1; const d = M.destruir; M.destruir = () => { cobra(); d(); }; };

function torre(n, j, ini) {
  cobra(); asegura();
  const [K] = NIV[n], { P, D, META, en, cima, veci } = reglas(K), yo = Z.vida, anima = () => Z.ctx.config.animaciones !== false;
  let s = ini;
  if (s === undefined) { const L = comienzos(n), M = L.filter(q => q !== ultimo[n]); s = el(M.length ? M : L); }
  ultimo[n] = s;
  const s0 = s, op = D[s], hist = [];
  let sel = null, ya = false, gri = [], quedan = n === 1 ? Infinity : 0, agarre = null, pusoA = -1, pusoT = 0;

  /* ---------- dibujo ---------- */
  const X = [205, 600, 995], Y = 452, H = Math.min(100, 336 / K), fo = n < 4 ? 0 : [1, 2, 3, 0][(n - 4) % 4];
  // las formas cambian, pero entre un fragmento y el siguiente siempre hay una diferencia de ancho que se nota
  const PE = [t => t, t => .55 * t + .45 * Math.sin(t * Math.PI / 2), t => t, t => .3 * t + .7 * Math.pow(t, 1.6)][fo], HU = [[204, 20], [158, 22], [226, 24], [34, -12]][fo];
  const an = k => 64 + PE((k + 1) / K) * 216, ar = k => k ? an(k - 1) * (fo === 2 ? .66 : 1) : 0, nu = n < 7;
  const pieza = k => {
    const a = an(k) / 2, b = ar(k) / 2, h = HU[0] + k * (HU[1] / K), F = [[-1, -.45, 80], [-.45, .2, 92], [.2, .68, 60], [.68, 1, 42]];
    return F.map(f => `<path d="M${f[0] * a} 0L${f[1] * a} 0L${f[1] * b} ${-H}L${f[0] * b} ${-H}Z" fill="hsl(${h} ${fo === 3 ? 62 : 50}% ${f[2] * .86}%)"/>`).join('') +
      `<path class="bor" d="M${-a} 0L${a} 0L${b} ${-H}L${-b} ${-H}Z" fill="none" stroke="#fffc" stroke-width="2" stroke-linejoin="round"/><path d="M${-.3 * a} -7L${-.3 * b} ${-H + 7}" stroke="#fff" stroke-width="4" opacity=".6" stroke-linecap="round"/>` +
      (nu ? `<text class="nup" y="${-H * .32}" text-anchor="middle" font-size="${Math.min(34, H * .5)}" font-weight="700" fill="#0b2a4a" stroke="#fff" stroke-width="5" paint-order="stroke">${K - k}</text>` : '');
  };
  const alt = K * H, PO = Array.from({ length: K }, (_, i) => K - 1 - i).flatMap((k, i) => [[an(k) / 2 + 12, Y - i * H], [ar(k) / 2 + (k ? 12 : 1), Y - (i + 1) * H - (k ? 0 : 20)]]);
  const hue = 'M' + [...PO.map(p => [600 - p[0], p[1]]), ...PO.slice().reverse().map(p => [600 + p[0], p[1]])].map(p => p.join(' ')).join('L') + 'Z', mejor = mejores()[n] | 0;
  j.innerHTML = `<div class="mesa sala9"><svg viewBox="0 0 1200 620" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="ha"><stop stop-color="#8fdcff" stop-opacity=".55"/><stop offset="1" stop-color="#8fdcff" stop-opacity="0"/></radialGradient></defs>
 <image href="assets/puzles/sala.webp" width="1200" height="620" preserveAspectRatio="none"/>
 <ellipse id="hal" cx="600" cy="${Y - alt / 2}" rx="215" ry="250" fill="url(#ha)" opacity=".45"/><path d="${hue}" fill="#05070dcc" stroke="#8a7a5a" stroke-width="4" stroke-linejoin="round"/>
 <g>${Array.from({ length: K }, (_, k) => { const a = an(k) / 2, b = ar(k) / 2; return `<path id="s${k}" transform="translate(600 ${Y - (K - 1 - k) * H})" d="M${-a} 0L${a} 0L${b} ${-H}L${-b} ${-H}Z" fill="#8fdcff10" stroke="#8fdcff" stroke-opacity=".5" stroke-width="2" stroke-dasharray="8 7"/>` + (nu ? `<text id="sn${k}" x="600" y="${Y - (K - 1 - k) * H - H * .32}" text-anchor="middle" font-size="${Math.min(30, H * .45)}" font-weight="700" fill="#8fdcff" opacity=".7">${K - k}</text>` : ''); }).join('')}</g>
 <g id="pzs">${Array.from({ length: K }, (_, k) => `<g class="pz" id="p${k}">${pieza(k)}</g>`).join('')}</g><g id="chi"></g>
 ${X.map((x, i) => `<g class="sen" id="se${i}" transform="translate(${x} 66)" opacity="0"><circle r="25" fill="#0b1022" stroke-width="5"/><path fill="none" stroke-width="7" stroke-linecap="round"/></g>`).join('')}
 ${X.map((x, i) => `<rect class="zonaC" data-a="${i}" x="${x - (i === 1 ? 205 : 185)}" y="24" width="${i === 1 ? 410 : 370}" height="590" rx="18" role="button" tabindex="0" aria-label="${['Lado izquierdo', 'Altar', 'Lado derecho'][i]}"/>`).join('')}</svg></div>
 <div class="lado cris9"><h3>Tus movimientos</h3><div class="num" id="ps">0</div><h3>Mínimo posible</h3><div class="num min9" id="mi">${op}</div>
 <h3>${mejor ? 'Tu mejor resultado' : 'Por ganar aquí'}</h3>${gemas(mejor)}<p class="ama">Ármalo a tu manera. Con el mínimo ganas 3 cristales.</p><p class="ama tot9">En total: <b>${ganados()}</b> de ${Almacen.NIVELES * 3} 🔷</p>
 <button id="pi">💡 Pista</button><button id="de">↶ Deshacer</button></div>`;
  const sv = $('.mesa>svg', j), chi = $('#chi'), mesa = $('.mesa', j);
  // en ventanas angostas o muy anchas se ve la sala entera, para no cortar los lados
  const encaja = () => { if (!mesa.isConnected || !mesa.clientHeight) return; const r = mesa.clientWidth / mesa.clientHeight; sv.setAttribute('preserveAspectRatio', 'xMidYMid ' + (r > 1.86 && r < 2.25 ? 'slice' : 'meet')); };
  encaja(); new ResizeObserver(encaja).observe(mesa);

  const sit = k => { const a = en(s, k); let i = 0; for (let q = k + 1; q < K; q++) if (en(s, q) === a) i++; return [X[a], Y - i * H]; };
  const v = () => {
    for (let k = 0; k < K; k++) { const [x, y] = sit(k), a = sel !== null && cima(s, sel) === k, g = $('#p' + k); g.classList.toggle('sel', a); g.style.transform = `translate(${x}px,${y - (a ? 32 : 0)}px)`; }
    let q = K - 1; while (q >= 0 && en(s, q) === 1) q--;
    for (let k = 0; k < K; k++) { const e = $('#s' + k); e.style.opacity = k > q || ya ? 0 : 1; e.style.animation = k === q ? 'pz-pul 1.2s infinite' : ''; e.setAttribute('stroke', k === q ? '#ffd23c' : '#8fdcff'); if (nu) $('#sn' + k).style.opacity = k > q || ya ? 0 : .75; }
    $('#hal').setAttribute('opacity', .3 + .6 * (K - 1 - q) / K); $('#ps').textContent = hist.length; $('#ps').classList.toggle('pasado', hist.length > op); $('#de').disabled = ya || !hist.length;
    $$('.zonaC', j).forEach((z, i) => {
      const ok = sel !== null && i !== sel && cima(s, sel) < cima(s, i), no = sel !== null && i !== sel && !ok, e = $('#se' + i);
      z.classList.toggle('puede', ok); z.classList.toggle('nocabe', no); e.setAttribute('opacity', ok || no ? 1 : 0); e.setAttribute('stroke', ok ? '#8dffb4' : '#ff7a5f'); $('path', e).setAttribute('d', ok ? 'M-10 1L-3 9L11-8' : 'M-9-9L9 9M9-9L-9 9');
    });
  };

  /* ---------- pistas: cada una acompaña tres movimientos ---------- */
  const guia = a => { $$('.guia', j).forEach(z => z.classList.remove('guia')); if (a !== undefined) $$('.zonaC', j)[a].classList.add('guia'); };
  const mejorPaso = () => veci(s).sort((a, b) => D[a[0]] - D[b[0]])[0];
  const pista = () => { const m = mejorPaso(); if (sel !== null && sel !== m[1]) { sel = null; v(); } guia(sel === null ? m[1] : m[2]); };
  const pidePista = () => { if (ya) return; if (!$('.guia', j)) { if (!Z.pista()) return; quedan = 3; } pista(); };

  /* ---------- jugar ---------- */
  const suelta = () => { sel = null; di(''); v(); if (quedan > 0) pista(); };
  const toma = a => {
    if (cima(s, a) === 99) { di('Ahí no hay fragmentos.', 'no'); return false; }
    sel = a; cristal(520); di('Ahora elige dónde ponerlo.'); guia(); v(); if (quedan > 0) pista(); return true;
  };
  const resbala = (c, a) => {
    const g = $('#p' + c), q = cima(s, a), [gx, gy] = sit(q), [x0, y0] = sit(c);
    if (anima()) g.animate([{ transform: g.style.transform }, { transform: `translate(${gx}px,${gy - H}px)`, offset: .4 }, { transform: `translate(${gx + 22}px,${gy - H + 6}px) rotate(13deg)`, offset: .6 }, { transform: `translate(${gx - 16}px,${gy - H}px) rotate(-8deg)`, offset: .75 }, { transform: `translate(${x0}px,${y0}px)` }], { duration: 850, easing: 'ease-in-out' });
    mal(); gri.push(c); nodo('path', { class: 'grie', d: `M${an(c) * (-.18 + Math.random() * .3)} ${-H + 3}l${an(c) * .07} ${H * .32}l${-an(c) * .11} ${H * .2}l${an(c) * .08} ${H * .3}`, fill: 'none', stroke: '#0b1c33', 'stroke-width': 3.5, 'stroke-linejoin': 'round' }, g);
    if (gri.length < 3) { di('Se resbala y se agrieta (' + gri.length + ' de 3): el fragmento ancho siempre va debajo del angosto.', 'no'); return; }
    gri = []; $$('.grie', j).forEach(z => z.remove()); const w = Math.min(3, hist.length);
    for (let z = 0; z < w; z++) deshaz();
    destellos(chi, 600, Y - alt / 2, 26, ['#8fdcff', '#fff'], { chispa: 1, d: 200, t: 600 }); son(70, .6, 'sawtooth', .12);
    di(w ? 'Tres grietas: ' + (w > 1 ? 'se soltaron tus últimos ' + w + ' movimientos.' : 'se soltó tu último movimiento.') : 'Tres grietas. Mira bien el ancho de cada fragmento.', 'no');
  };
  const deshaz = () => { const [a, b] = hist.pop(); s += (a - b) * P[cima(s, b)]; };
  const pon = a => {
    const c = cima(s, sel), m = mejorPaso(), sigue = m[1] === sel && m[2] === a; guia(); pusoA = -1;
    if (c > cima(s, a)) { sel = null; resbala(c, a); v(); if (quedan > 0) pista(); return; }
    s += (a - sel) * P[c]; hist.push([sel, a]); sel = null; piedra(); setTimeout(() => cristal(420 + c * 50), 140); di(''); v();
    if (a === 1) { let q = K - 1; while (q >= 0 && en(s, q) === 1) q--; if (c > q) destellos(chi, 600, Y - (K - 1 - c) * H, 14, ['#fff', '#8fdcff'], { d: 130, t: 700 }); }
    if (s === META) { final(); return; }
    if (n > 1) quedan = sigue ? Math.max(0, quedan - 1) : 0;
    if (quedan > 0) pista();
  };
  const toca = a => { if (ya) return; if (sel === null) toma(a); else if (sel === a) suelta(); else pon(a); };
  const atras = () => { if (ya || !hist.length) return; sel = null; guia(); deshaz(); piedra(); di(''); if (n > 1) quedan = 0; v(); if (quedan > 0) pista(); };

  /* ---------- final: el camino propio frente al más corto ---------- */
  const final = async () => {
    ya = true; v(); $('#pi').disabled = true; sv.classList.add('listo'); $$('.bor', j).forEach(e => e.style.opacity = 0);
    const co = ['#fff', '#bfeaff', '#8fdcff', '#c9b8ff'], N = hist.length, e = nota(N, op), T = mejores(), antes = T[n] | 0;
    if (anima()) { const fl = nodo('ellipse', { cx: 600, cy: Y - alt / 2, rx: 60, ry: 80, fill: '#fff' }, chi); fl.style.transformOrigin = `600px ${Y - alt / 2}px`; fl.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: .95, offset: .2 }, { opacity: 0, transform: 'scale(7)' }], { duration: 1100, fill: 'both' }).onfinish = () => fl.remove(); }
    destellos(chi, 600, Y - alt / 2, 60, co, { d: 420, t: 1500, s: 1.3 }); destellos(chi, 600, 20, 70, co, { cae: 560, an: 900, t: 2600, r: 1000, s: .7 }); fiesta(); di('El cristal descansa en el altar.', 'si');
    if (e > antes) T[n] = e;
    const premio = e === 3 && antes < 3; pend = { n, premio }; Almacen.guardar();
    await espe(1900); if (yo !== Z.vida) return;
    pend = null; let dio = 0; const antes9 = premio && vacia(); if (antes9) dio = premia();
    Z.resuelto(N <= op ? 'Lo armaste en ' + N + '. No existe un camino más corto.' : 'Lo armaste en ' + N + '. Se puede en ' + op + '.',
      '<div class="fin9">' + gemas(e, 'gran') + (premio ? '<p id="pre9"></p>' : '') + (e < 3 ? (antes > e ? '<p>Tu mejor resultado aquí sigue siendo de ' + antes + ' 🔷.</p>' : '') + '<button type="button" id="otra9" class="btn-claro">↻ Intentarlo otra vez</button>' : '') + '</div>');
    if (premio) { const q = Z.M.capa.querySelector('#pre9'); if (!antes9) dio = premia(); if (q) q.innerHTML = dio ? 'Camino perfecto: <b>+1 🍎 para Ética</b>' : 'Camino perfecto. La despensa de Ética ya está llena.'; }
    const M = Z.M, o = M.capa.querySelector('#otra9'), pri = M.capa.querySelector('.acciones button'); if (pri) pri.focus();
    if (o) o.onclick = () => { M.cerrarCapa(); M.ocultarBurbuja(); Z.repite(s0); };
  };

  /* ---------- ratón, dedo y teclado ---------- */
  const zona = (x, y) => { const z = document.elementFromPoint(x, y), w = z && z.closest && z.closest('.zonaC'); return w && j.contains(w) ? +w.dataset.a : -1; };
  const finAgarre = () => { agarre = null; $$('.pz', j).forEach(g => g.style.transition = ''); };
  j.addEventListener('pointerdown', e => {
    const z = e.target.closest('.zonaC'); if (!z || ya || e.button || !e.isPrimary) return;
    const a = +z.dataset.a, t = e.timeStamp; if (sel === null && a === pusoA && t - pusoT < 320) return;
    const nueva = sel === null; if (nueva && !toma(a)) return;
    agarre = { a, x: e.clientX, y: e.clientY, nueva, t, mov: false };
  });
  const alMover = e => {
    if (yo !== Z.vida || !j.isConnected) { quitaEscucha(); return; }
    if (!agarre || !e.isPrimary) return; if (!e.buttons) { finAgarre(); v(); return; }
    if (!agarre.mov && Math.hypot(e.clientX - agarre.x, e.clientY - agarre.y) < 12) return;
    if (!agarre.mov) { agarre.mov = true; if (sel !== agarre.a) { if (cima(s, agarre.a) === 99) { finAgarre(); return; } sel = agarre.a; guia(); v(); } }
    const q = aSvg(sv, e.clientX, e.clientY), g = $('#p' + cima(s, sel)); g.style.transition = 'none'; g.style.transform = `translate(${q.x}px,${q.y + H / 2}px)`;
  };
  const alSoltar = e => {
    if (!agarre || !e.isPrimary) return; const A = agarre, w = zona(e.clientX, e.clientY), llega = a => { pon(a); pusoA = a; pusoT = e.timeStamp; }; finAgarre(); if (ya) return;
    if (A.mov) { if (w >= 0 && w !== A.a) llega(w); else if (w === A.a && A.nueva) v(); else suelta(); return; }
    if (sel === null) return; if (sel !== A.a) { llega(A.a); return; }
    if (!A.nueva && A.t - (toma.t || 0) > 320) suelta();
    if (A.nueva) toma.t = A.t;
  };
  const alCancelar = () => { if (agarre) { finAgarre(); if (!ya) v(); } };
  // en la ventana y no en el tablero: así también se nota cuando se suelta afuera
  const EV = [['pointermove', alMover], ['pointerup', alSoltar], ['pointercancel', alCancelar]], quitaEscucha = () => EV.forEach(q => removeEventListener(q[0], q[1]));
  EV.forEach(q => addEventListener(q[0], q[1]));
  j.addEventListener('click', e => { if (e.target.closest('#pi')) pidePista(); else if (e.target.closest('#de')) atras(); else if (!e.detail && e.target.closest('.zonaC')) toca(+e.target.closest('.zonaC').dataset.a); });
  const tec = e => {
    if (yo !== Z.vida || !j.isConnected) { removeEventListener('keydown', tec); return; }
    if (ya || e.repeat || e.ctrlKey || e.metaKey || e.altKey || Z.quieto()) return;
    const z = e.target.closest && e.target.closest('.zonaC'), a = { ArrowLeft: 0, ArrowUp: 1, ArrowDown: 1, ArrowRight: 2 }[e.key];
    if (a !== undefined) { e.preventDefault(); toca(a); } else if (z && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toca(+z.dataset.a); }
    else if (e.key === 'Backspace') { e.preventDefault(); atras(); } else if (e.key === 'Escape' && sel !== null) suelta();
  };
  addEventListener('keydown', tec);
  v(); if (n === 1) pista();
  di(n === 1 ? 'Toca el lado que brilla y luego el altar.' : NIV[n][2] === 'altar' ? 'Hay fragmentos estorbando en el altar. El más ancho va abajo.' : n < 4 ? 'El más ancho va abajo: primero el 1, luego el 2…' : fo ? 'Este cristal tiene otra forma, pero la regla es la misma: el más ancho, abajo.' : 'La silueta amarilla del altar muestra el fragmento que sigue.');
}
window.__cristal = { NIV, reglas, comienzos, nota };

window.JUEGOS.robots = { pantallaCompleta: true, iniciar: (cont, ctx) => Z.montar(cont, ctx, { id: 'cristal', clase: 'z-cristal', titulo: 'El cristal del altar', meta: 'Reconstruye el cristal en el altar, a tu manera. Después compara tu camino con el más corto.', consejo: 'El fragmento más ancho va abajo. Mueve primero los que le estorban.', logro: 'Reconstruiste el cristal y supiste mirar tu propio camino.', jugar: torre,
  historia: [['cristal', 'Durante siglos, este cristal descansó en su altar. Muchos venían a pedirle.'], ['ini_cielo', 'Una noche se partió. Nadie supo volver a armarlo.'], ['historia', 'Rehazlo para estudiarlo, no para pedirle milagros.']],
  ayuda: [['assets/puzles/sala', 'Toca un lado y luego otro, o arrastra: se mueve el fragmento de arriba. El más ancho siempre va debajo. También sirven las flechas ← ↓ →.'], ['mapa', 'Si completas el cristal, superas el nivel. Con el mínimo de movimientos ganas 3 cristales.'], ['espejo', 'A las tres grietas se sueltan tus últimos movimientos. Puedes repetir un nivel para mejorarlo.']] }) };
})();
