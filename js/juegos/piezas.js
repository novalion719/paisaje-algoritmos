/* Piezas comunes de los juegos de piedra: El mural (Cultura), El cristal del altar (Ética),
   Luz para el huerto (Biología) y Lluvia de palabras (Lenguaje).
   En los 6 edificios hay 15 niveles y op.jugar(n, j, ini) recibe el nivel (1 a 15): superar 3 da una estrella (marco.js lo cuenta).
   Las misiones (op.mision) no dan estrellas: tienen 2 o 3 rondas, op.rondas[dificultad] = [números de nivel]. */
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
  /* ---------- piedra, fuego y engranajes para los fondos ---------- */
  const petro=(t,x,y,s,c='#e8c98a',o=.8)=>`<path transform="translate(${x} ${y}) scale(${s})" d="${['M0 0'+Array.from({length:34},(_,i)=>{const a=i*.52,R=1+i*.62;return 'L'+(R*Math.cos(a)).toFixed(1)+' '+(R*Math.sin(a)).toFixed(1)}).join(''),'M0-20L13 0L0 20L-13 0ZM0-10L6 0L0 10L-6 0Z','M-20 0a20 20 0 1 0 40 0a20 20 0 1 0-40 0M-12 0a12 12 0 1 0 24 0a12 12 0 1 0-24 0M-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0','M-20-8L0-20L20-8M-20 4L0-8L20 4M-20 16L0 4L20 16','M-22-8q11-10 22 0t22 0M-22 4q11-10 22 0t22 0M-22 16q11-10 22 0t22 0'][t%5]}" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
  const megalito=(x,b,w,h,t,c='#6d675e')=>`<g><path d="M${x-w*.5} ${b}L${x-w*.44} ${b-h*.55}L${x-w*.3} ${b-h*.93}L${x-w*.02} ${b-h}L${x+w*.31} ${b-h*.9}L${x+w*.47} ${b-h*.4}L${x+w*.5} ${b}Z" fill="${c}" stroke="#1a1713" stroke-width="3" stroke-linejoin="round"/><path d="M${x+w*.06} ${b-h*.98}L${x+w*.31} ${b-h*.9}L${x+w*.47} ${b-h*.4}L${x+w*.5} ${b}H${x+w*.2}Z" fill="#0003"/>${petro(t,x-w*.05,b-h*.68,w/70)}${petro(t+2,x-w*.03,b-h*.32,w/82)}</g>`;
  const antorcha=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><circle cy="-34" r="60" fill="#ff9a3c" opacity=".13"/><path d="M-5 0L-8-26H8L5 0Z" fill="#5a4028" stroke="#1a1206" stroke-width="2"/><g class="llama"><path d="M0-66Q18-46 12-30Q8-22 0-22Q-8-22-12-30Q-16-44-4-52Q-4-60 0-66Z" fill="#ff8a2c"/><path d="M0-50Q9-40 6-30Q3-25 0-25Q-5-25-6-31Q-7-40 0-50Z" fill="#ffe07a"/></g></g>`;
  const engra=(x,y,R,q,c,d)=>{let p='';for(let i=0;i<q*4;i++){const t=(i+.5)/(q*4)*Math.PI*2,k=i%4<2?R:R*.84;p+=(i?'L':'M')+(k*Math.cos(t)).toFixed(1)+' '+(k*Math.sin(t)).toFixed(1)}return `<g transform="translate(${x} ${y})"><g class="eng" data-v="${d}"><path d="${p}Z" fill="${c}" stroke="#0f0c09" stroke-width="2.5"/><circle r="${R*.58}" fill="#1a1510" stroke="#0f0c09" stroke-width="2"/>${[0,60,120].map(g=>`<rect x="${-R*.66}" y="${-R*.07}" width="${R*1.32}" height="${R*.14}" fill="${c}" transform="rotate(${g})"/>`).join('')}<circle r="${R*.2}" fill="#8a6a34"/></g></g>`};
  const flechon=(x,y,R,w,d,col,lar=150)=>{const p=t=>[x+R*Math.cos(t*Math.PI/180),y+R*Math.sin(t*Math.PI/180)],f=-90,i=f-d*lar,n=Math.ceil(lar/80),q=Array.from({length:n+1},(_,k)=>p(i+(f-i)*k/n)),c='M'+q.map((z,k)=>(k?`A${R} ${R} 0 0 ${d>0?1:0} `:'')+z.map(v=>v.toFixed(1)).join(' ')).join(''),h=p(f),g=f+d*90,t=Math.max(13,w*1.9);return `<g opacity=".9"><path d="${c}" fill="none" stroke="#0b1022" stroke-width="${w+5}" stroke-linecap="round"/><path d="M${-t*.35} ${-t}L${t*1.05} 0L${-t*.35} ${t}Z" transform="translate(${h[0].toFixed(1)} ${h[1].toFixed(1)}) rotate(${g})" fill="${col}" stroke="#0b1022" stroke-width="4" stroke-linejoin="round" paint-order="stroke"/><path d="${c}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/><path class="corre" d="${c}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="${w*.28}"/></g>`};
  const aPan = (sv, x, y) => new DOMPoint(x, y).matrixTransform(sv.getScreenCTM());
  const TIL=Object.fromEntries('adiós andén águila árbol atún avión azúcar balón botón cajón canción cartón corazón cría cúpula delfín día dragón energía éxito frío fútbol imán jabón jardín lámpara lápiz león limón maíz melón música número océano oír órdenes raíz ratón reír rincón río ríos rocío sandía tía tío trío túnel unión útil volcán bebé café línea mamá papá'.split(' ').map(w=>[w.normalize('NFD').replace(/[\u0300\u0301]/g,'').toUpperCase(),w])),bonita=w=>TIL[w]||w.toLowerCase();
  // recuerdos que se pueden ver antes de un final bueno
  const IMAS = [['lore-1', 'Todo crecía solo. Nadie preguntó qué pasaría el día que dejara de crecer.'], ['lore-2', 'El cristal llevaba años agrietado. Nadie quiso mirar.'], ['lore-3', 'Solo quedaba arena, y alguien que no dejó de regar.'], ['fondo-ciudad', 'De la primera fruta salieron seis semillas. De seis semillas, seis plazas.'], ['mundo-1', 'Nadie decidió repetir la caída. Solo dejaron de recordarla.']];
  const estr = (pis, mov, op) => pis === 0 && mov <= op * 1.25 + 1 ? 3 : pis <= 3 && mov <= op * 2 + 3 ? 2 : 1, amar = op => `<p class="ama">Se puede en <b>${op}</b></p>`;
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
    const mis = !!op.mision; if (mis && !mem().vistos[op.id]) ctx.config.dificultad = 'facil';
    let nivel = Marco.NIVEL_DE[ctx.config.dificultad] || 2, R = [], i = 0, notas = [], j = null;
    M = Marco.crear(cont, ctx, { nivel, quince: !mis, iconosFx: ['✦', '✧', '⟡'], alCambiarNivel: n => { nivel = n; empezar(); }, ayuda: { lineas: op.ayuda.map(a => a[1]) }, textoAyuda: () => op.consejo });
    Z.M = M; M.raiz.classList.add('pj-roca'); if (op.mision) M.raiz.classList.add('pj-mision'); M.vidas(0, 0);
    raiz = document.createElement('div'); raiz.className = 'pzr ' + op.clase; raiz.innerHTML = '<div class="juego-z"></div><div class="av" role="status" aria-live="polite"></div>'; M.centro.append(raiz);
    const des = M.destruir; M.destruir = () => { Z.vida++; callar(); des(); };
    M.ayuda = () => ayuda();
    const pasos = L => `<div class="pasos">${L.map(p => `<div><img src="${/\//.test(p[0]) ? p[0] : ESC + p[0]}.webp" alt=""><span>${p[1]}</span></div>`).join('')}</div>`;
    const portadilla = alFin => { const v = vent(`<h2>${op.titulo}</h2><p class="lema">${op.historia[op.frase === undefined ? 1 : op.frase][1]}</p>${pasos(op.ayuda)}<button class="oro" id="ju">Comenzar</button>`); v.classList.add('ayu'); ctx.hablar(op.ayuda.map(a => a[1]).join('. ')); $('#ju', v).onclick = () => { cristal(520); v.remove(); alFin(); }; $('#ju', v).focus(); };
    const ayuda = alFin => { if ($('.cineP') || $('.ayu')) return; const v = vent(`<h2>${op.titulo}</h2>${pasos(op.ayuda)}<p class="lema">${op.historia.map(a => a[1]).join(' ')}</p><button class="oro" id="ju">${alFin ? 'Comenzar' : 'Seguir jugando'}</button>`, !alFin); v.classList.add('ayu'); ctx.hablar(op.meta + ' ' + op.ayuda.map(a => a[1]).join('. ')); $('#ju', v).onclick = () => { cristal(520); v.remove(); if (alFin) alFin(); }; $('#ju', v).focus(); };
    const ronda = ini => { Z.vida++; $$('.vent,.cinePP').forEach(x => x.remove()); const v = $('.juego-z'), q = v.cloneNode(false); v.replaceWith(q); j = q; di(''); M.cuenta(mis ? (i + 1) + ' / ' + R.length : 'Nivel ' + R[0] + ' de 15'); M.consigna(op.corta || op.titulo); window.__textoJuego = op.titulo + '. ' + op.meta; op.jugar(R[i], j, ini); if (!mis) M.pintaPistas(); };
    // siguiente ronda o cierre de la partida
    Z.sigue = e => { notas.push(e); i++; if (i < R.length) ronda(); else cerrar(); };
    Z.pista = () => mis || M.pedirPista();   // se llama antes de mostrar una pista; false si ya no quedan
    Z.esMision = () => mis; Z.resuelto = (mensaje, extra) => { $$('.vent').forEach(x => x.remove()); Z.vida++; M.resuelto({ mensaje, extra }); };
    Z.fallado = mensaje => { $$('.vent').forEach(x => x.remove()); Z.vida++; M.fallado({ mensaje }); };
    Z.repite = ini => ronda(ini);
    Z.estado = () => ({ id: op.id, ronda: i, rondas: R.slice(), notas: notas.slice(), nivel, mision: !!op.mision });
    const cumplida = () => { Z.vida++; const q = window.Luces ? Luces.cumplir(op.id) : { efecto: '' }; const v = vent(`<h2>Misión cumplida</h2><img class="foto9" alt="" src="${ESC + op.historia[2][0]}.webp"><p class="lema">${op.logro}</p><p><b>Qué cambia en la ciudad:</b> ${q.efecto}</p><button class="oro" id="ver">Ver la ciudad</button> <button class="sec" id="otra">Jugar otra vez</button>`); fiesta(); $('#ver', v).onclick = () => M.salir(); $('#otra', v).onclick = () => empezar(); $('#ver', v).focus(); };
    const cerrar = () => cumplida();   // solo las misiones cierran por rondas
    const empezar = () => { const m = mem(); if (mis) { const T = op.rondas[nivel]; R = nivel === 3 ? T[Math.min(T.length - 1, m.maestria[op.id] || 0)] : T; } else { nivel = M.nivel(); R = [nivel]; } i = 0; notas = []; M.cerrarCapa(); const va = () => { if (op.portada) { Z.vida++; M.consigna(op.corta || op.titulo); M.cuenta(mis ? '1 / ' + R.length : 'Nivel ' + R[0] + ' de 15'); $$('.vent,.cinePP').forEach(x => x.remove()); op.portada(() => ronda()); } else ronda(); }; if (!m.vistos[op.id]) { m.vistos[op.id] = 1; Almacen.guardar(); ronda(); portadilla(() => { if (op.portada) va(); }); } else va(); };
    empezar(); return M;
  };
  // fin de ronda
  const fin = (est, lema, extra = '') => { fiesta(); di('', 'si'); const yo = Z.vida; if (!Z.esMision()) { M.resuelto({ mensaje: lema, extra: extra && '<div class="pzr pzr-extra">' + extra + '</div>', espera: 1900, alAbrir: () => { $$('.vent').forEach(x => x.remove()); Z.vida++; } }); return; } setTimeout(() => { if (yo !== Z.vida) return; const s = Z.estado(), u = s.ronda + 1 >= s.rondas.length; vent(`<h2>Lo lograste</h2><p class="lema">${lema}</p>${extra}<button class="oro" id="sig">${u ? (Z.estado().mision ? 'Terminar' : 'Ver resultado') : 'Siguiente ronda ➜'}</button>`); $('#sig').onclick = () => Z.sigue(est); $('#sig').focus(); }, 2000); };

  /* ---------- cine: la historia contada de principio a fin ----------
     toma = {img, txt, tit}: una imagen con su texto y su voz. Avanza sola, con un toque o con las teclas. */
  const cine = (tomas, alFin) => {
    const yo = Z.vida; let k = -1, tm = null, vivo = true; $$('.cineP').forEach(x => x.remove()); const c = document.createElement('div'); c.className = 'cineP'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', 'La historia'); c.innerHTML = '<div class="toma"></div><div class="velo"></div><p class="txt" aria-live="polite"></p><div class="barraP"><i></i></div><div class="mandos"><button data-c="-1" aria-label="Anterior">‹</button><button data-c="1" class="oro">Seguir ›</button><button data-c="0">Terminar</button></div>'; raiz.append(c);
    const cierra = () => { if (!vivo) return; vivo = false; clearTimeout(tm); callar(); removeEventListener('keydown', tec, true); c.remove(); if (yo === Z.vida) alFin(); };
    const ver = n => { if (!vivo) return; if (yo !== Z.vida || !c.isConnected) { vivo = false; clearTimeout(tm); removeEventListener('keydown', tec, true); return; } if (n >= tomas.length) { cierra(); return; } k = Math.max(0, n); const t = tomas[k], T = $('.toma', c), im = document.createElement('div'); im.className = 'im k' + (k % 3); im.style.backgroundImage = `url(${ESC}${t.img}.webp)`; T.append(im); [...T.children].slice(0, -2).forEach(x => x.remove()); const p = $('.txt', c); p.className = 'txt' + (t.tit ? ' tit' : ''); p.innerHTML = t.tit ? `<b>${esca(t.tit)}</b><span>${esca(t.txt || '')}</span>` : esca(t.txt); p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; $('.barraP i', c).style.width = (k + 1) / tomas.length * 100 + '%'; $('[data-c="-1"]', c).disabled = !k; const d = ((t.tit || '') + '. ' + (t.txt || '')).replace(/^\. /, ''); narrar(d); son(k % 2 ? 98 : 131, 2.4, 'sine', .05); clearTimeout(tm); tm = setTimeout(() => ver(k + 1), Math.max(4200, 1800 + d.length * 72)); };
    const tec = e => { if (document.querySelector('dialog[open]')) return; if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); ver(k + 1); } else if (e.key === 'ArrowLeft') { e.stopPropagation(); ver(k - 1); } else if (e.key === 'Escape') { e.stopPropagation(); cierra(); } };
    addEventListener('keydown', tec, true); c.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) { ver(k + 1); return; } const q = +b.dataset.c; if (q) ver(k + q); else cierra(); }); ver(0);
  };
  Object.assign(Z, { petro, megalito, antorcha, engra, flechon, aPan, bonita, IMAS, $, $$, az, el, bar, espe, simp, esca, son, piedra, cristal, mal, fiesta, nodo, aSvg, destellos, estr, amar, compara, di, vent, fin, estrellas, mem, cine, narrar, callar });
})();
