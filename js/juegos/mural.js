/* Actividad 2: El mural de los fundadores (Comprender × Visual-espacial, obligatoria).
   1) Se arma el mural empujando losas (rompecabezas deslizante). 2) Se lee: responder qué cuenta.
   15 niveles = tres lecturas de la misma historia: 1 a 5, qué pasó · 6 a 10, por qué · 11 a 15, qué enseña.
   Los momentos leídos quedan en un libro de piedra. El sexto solo se cuenta después de un final bueno.
   Siempre se puede resolver: el desorden se hace con jugadas válidas, y «Como al inicio» devuelve al punto de partida. */
(function () {
'use strict';
const Z = window.Piezas, { $, $$, az, el, bar, mal, cristal, piedra, son, di, fin, mem } = Z;

/* ================= TEXTOS (el agente de historia puede cambiarlos sin tocar la mecánica) =================
   Cada momento: img, nombre, lema [lectura 1, 2, 3] y sus preguntas.
   Cada pregunta: ok (la respuesta), mal (tres que NO pueden ser ciertas; salen dos al azar) y pista (se lee al equivocarse).
   que y luego: lectura 1 · porque y entonces: lectura 2 · si y ensena: lectura 3. El sexto usa que, porque y ensena. */
const TEXTOS = {
  lecturas: ['Primera lectura: qué pasó', 'Segunda lectura: por qué pasó', 'Tercera lectura: qué nos enseña'],
  preguntas: {
    que: ['¿Qué cuenta este mural?', 'OCURRIÓ'], luego: ['¿Y qué pasó después?', 'DESPUÉS'],
    porque: ['¿Por qué ocurrió?', 'PORQUE'], entonces: ['¿Qué consecuencia tuvo?', 'ENTONCES'],
    si: ['¿Qué habría cambiado esta historia?', 'PIENSA'], ensena: ['¿Qué nos enseña?', 'APRENDEMOS']
  },
  inicio: {
    1: 'Toca la losa que brilla: se desliza hacia el hueco.',
    2: 'Las losas de la misma fila o columna del hueco se pueden empujar.',
    3: 'Si tocas una losa lejana de la fila, empuja también a las que están en medio.',
    6: 'Vuelve la misma historia. Ahora busca por qué ocurrió.',
    7: 'Este mural ya no tiene números: guíate por el dibujo.',
    11: 'Última lectura: descubre qué quisieron enseñarnos.'
  },
  avisos: {
    fuera: 'Esa losa no está en la fila ni en la columna del hueco.',
    armado: 'El mural vuelve a contar su historia.',
    leer: 'Ya se ve completo. Ahora cuenta qué dice.',
    oscuras: 'Quedó a oscuras y unas losas se movieron. Acomódalas y vuelve a leer.',
    unica: 'Ya solo queda una respuesta posible.',
    guia: 'Sigue las losas que brillan.',
    inicio: 'Las losas vuelven a como estaban al comenzar.'
  },
  luces: 'Cada error apaga una luz. A oscuras, las losas se mueven.',
  falta: 'El último momento todavía no ha ocurrido.',
  momentos: [
    { img: 'lore-1', nombre: 'La gran ciudad antigua',
      lema: ['Los fundadores levantaron una ciudad inmensa alrededor de un cristal verde.', 'Todo crecía tan rápido que nadie preguntó hasta cuándo.', 'Miraron tanto el brillo de la torre que olvidaron el cielo.'],
      que: { ok: 'Los fundadores alzaron su ciudad alrededor de un cristal verde.', mal: ['Un cometa verde cayó y apagó los campos.', 'La gente dejó la ciudad para vivir en la montaña.', 'El mar cubrió las calles y las plazas.'], pista: 'Mira el centro: ¿qué brilla en lo alto de la torre?' },
      luego: { ok: 'Todo creció muy rápido, y nadie volvió a mirar el cielo.', mal: ['Enterraron el cristal y siguieron sin él.', 'Cada familia apagó su luz y se marchó.', 'La torre se quedó sin terminar.'], pista: 'Si un cristal hacía crecer todo, ¿qué dejó de importarles?' },
      porque: { ok: 'encontraron en la tierra un cristal que hacía crecer todo', mal: ['el mar se retiró y les dejó su lugar', 'los robots les pidieron una torre más alta', 'una lluvia de flores cubrió el valle'], pista: 'La ciudad rodea la torre, y la torre sostiene algo.' },
      entonces: { ok: 'confiaron en el cristal y dejaron de estudiar el cielo', mal: ['apagaron el cristal y aprendieron a sembrar sin él', 'regalaron el cristal a otros pueblos', 'construyeron barcos para marcharse'], pista: 'Cuando algo lo resuelve todo, es fácil dejar de preguntar.' },
      si: { ok: 'Si hubieran seguido estudiando el cielo, habrían visto venir el peligro.', mal: ['Si la torre hubiera sido más alta, nadie habría sufrido.', 'Si el cristal hubiera sido más grande, nada malo habría pasado.', 'Si le hubieran rogado más al cristal, él los habría cuidado.'], pista: 'El problema no fue lo que tenían, sino lo que dejaron de hacer.' },
      ensena: { ok: 'Lo que crece muy rápido también necesita cuidado y estudio.', mal: ['Quien tiene un cristal ya no necesita aprender.', 'Las ciudades grandes nunca caen.', 'Es mejor no construir nada.'], pista: 'Recuerda qué dejaron de mirar.' } },
    { img: 'lore-2', nombre: 'La noche de la ruptura',
      lema: ['Le pidieron más y más. Una noche, el cristal se rompió.', 'La piedra crujió muchas veces antes. Nadie quiso oírla.', 'No los venció la oscuridad, sino no saber decir «ya es suficiente».'],
      que: { ok: 'Una noche, el cristal verde se rompió sobre la torre.', mal: ['La ciudad celebró una fiesta en la torre.', 'Los fundadores pusieron un cristal nuevo.', 'Una lluvia de flores cubrió las plazas.'], pista: 'Fíjate en los trozos verdes y en el color del cielo.' },
      luego: { ok: 'La ciudad quedó a oscuras y la tierra empezó a secarse.', mal: ['El cristal se unió solo al amanecer.', 'La ciudad creció hasta llegar al mar.', 'Las plazas brillaron más que antes.'], pista: 'Si toda la luz venía del cristal, ¿qué quedó sin él?' },
      porque: { ok: 'le pidieron al cristal más y más, sin escuchar los avisos', mal: ['alguien lo guardó bajo tierra para cuidarlo', 'decidieron vivir sin él y lo desarmaron', 'lo dejaron descansar demasiado tiempo'], pista: 'Piensa en cuánto le pedían cada día.' },
      entonces: { ok: 'nadie supo qué hacer, y la ciudad antigua se apagó', mal: ['cada plaza siguió brillando como antes', 'la torre se hizo más fuerte', 'todos tuvieron más luz que nunca'], pista: 'Habían dejado de estudiar. ¿Quién podía arreglarlo?' },
      si: { ok: 'Si se hubieran detenido al primer aviso, el cristal no se habría roto.', mal: ['Si le hubieran pedido con más fuerza, habría resistido.', 'Si hubieran escondido las grietas, nada habría pasado.', 'Si hubieran cavado más hondo, estarían a salvo.'], pista: 'La piedra avisó antes de romperse. ¿Quién la escuchó?' },
      ensena: { ok: 'Quien siempre quiere más no ve la grieta hasta que todo se rompe.', mal: ['Si algo se rompe, basta con traer otro igual.', 'Pedir más siempre trae más.', 'Los avisos solo sirven para asustar.'], pista: 'Recuerda qué le hicieron al cristal cada día.' } },
    { img: 'lore-3', nombre: 'El desierto',
      lema: ['Solo quedó desierto… y alguien que regó una planta.', 'No tenía cristal ni torre. Tenía agua, paciencia y una razón.', 'El mundo volvió a empezar en el hueco de dos manos.'],
      que: { ok: 'Quedó un desierto, y en medio alguien cuidó una planta.', mal: ['El mar cubrió las ruinas.', 'Un cristal nuevo nació en la torre.', 'La ciudad se llenó de fiestas y de gente.'], pista: 'En medio de la tierra seca hay algo verde. ¿Qué es?' },
      luego: { ok: 'La vida regresó despacio, raíz por raíz.', mal: ['La planta se convirtió en cristal.', 'El desierto desapareció en una sola noche.', 'La arena cubrió la planta para siempre.'], pista: 'Una planta no crece en un día, pero crece.' },
      porque: { ok: 'toda la vida dependía de un cristal que ya no estaba', mal: ['sembraron demasiados árboles', 'llovió durante cien años', 'cuidaron la tierra más que la torre'], pista: 'Recuerda qué ocurrió la noche anterior a este mural.' },
      entonces: { ok: 'con agua y paciencia, el verde volvió a la tierra', mal: ['la torre se reparó sola', 'cayeron cristales del cielo', 'nada volvió a crecer nunca más'], pista: 'Regar es un paso pequeño. Repetido con cuidado, cambia el suelo.' },
      si: { ok: 'Si nadie hubiera regado la planta, el desierto seguiría allí.', mal: ['Si hubieran esperado un milagro, todo habría vuelto solo.', 'Si hubieran buscado otro cristal, la tierra habría sanado.', 'Si hubieran arrancado la planta, habría crecido un bosque.'], pista: 'Alguien hizo algo pequeño. ¿Y si no lo hubiera hecho?' },
      ensena: { ok: 'Lo grande vuelve a empezar con un cuidado pequeño.', mal: ['Cuando todo se pierde, ya no se puede hacer nada.', 'Solo los poderosos pueden reparar el mundo.', 'Las plantas crecen mejor si nadie las cuida.'], pista: 'Mira el tamaño de la planta y el tamaño del desierto.' } },
    { img: 'fondo-ciudad', nombre: 'La ciudad renace',
      lema: ['Con los años nacieron seis plazas nuevas.', 'Una planta llamó a una familia, y una familia llamó a un pueblo.', 'Seis plazas, seis maneras de aprender. Ninguna alcanza sola.'],
      que: { ok: 'Con los años nacieron seis plazas nuevas.', mal: ['Todo quedó vacío bajo la arena.', 'Una sola torre ocupó todas las plazas.', 'El mar rodeó la ciudad.'], pista: 'Cuenta los círculos alrededor del centro.' },
      luego: { ok: 'Cada plaza esperó a quien quisiera aprender.', mal: ['Las plazas se cerraron para siempre.', 'Las plazas se hundieron en el río.', 'Rompieron los caminos para que nadie llegara.'], pista: 'Las plazas están vacías. ¿A quién esperan?' },
      porque: { ok: 'alguien cuidó la primera planta y otros siguieron su ejemplo', mal: ['la arena se convirtió en calles ella sola', 'un cristal construyó todo mientras dormían', 'nadie quiso volver a trabajar la tierra'], pista: 'Recuerda el mural del desierto: ¿qué había en medio?' },
      entonces: { ok: 'hubo de nuevo un lugar donde aprender juntos', mal: ['ya nadie tuvo que pensar', 'la tierra volvió a quedarse sola', 'las plantas dejaron de hacer falta'], pista: 'Seis plazas para seis saberes.' },
      si: { ok: 'Si cada uno se hubiera guardado lo que sabía, la ciudad no habría renacido.', mal: ['Si nadie hubiera estudiado, la ciudad sería más fuerte.', 'Si hubieran copiado la ciudad antigua, no habría ningún peligro.', 'Si una sola plaza mandara, las demás sobrarían.'], pista: 'Los caminos unen las plazas. ¿Para qué?' },
      ensena: { ok: 'Una ciudad se sostiene con lo que cada persona aprende y comparte.', mal: ['Basta con que una sola persona sepa.', 'Las calles nuevas borran los errores viejos.', 'Reconstruir es hacer lo mismo que antes.'], pista: 'Hay seis plazas, no una.' } },
    { img: 'mundo-1', nombre: 'El error se repite',
      lema: ['Si la ciudad olvida lo aprendido, todo puede volver a caer.', 'Nadie decidió destruirla. Bastó con dejar de recordar.', 'Este mural es una pregunta: ¿lo dejarás ocurrir?'],
      que: { ok: 'Un aviso: la ciudad rota y seca, como la antigua.', mal: ['Un día de fiesta en la plaza mayor.', 'El nacimiento de las seis plazas.', 'La cosecha más grande de los fundadores.'], pista: 'Mira el humo, los agujeros y el río enfermo.' },
      luego: { ok: 'Quien lo talló quiso que nadie lo olvidara.', mal: ['La ciudad se arregló sola al día siguiente.', 'El río enfermo curó los campos.', 'Las ruinas se volvieron de cristal.'], pista: '¿Para qué tallaría alguien una imagen tan triste?' },
      porque: { ok: 'olvidaron lo que la primera caída les había enseñado', mal: ['estudiaron demasiado', 'escucharon todos los avisos', 'cuidaron la tierra y el cielo a la vez'], pista: 'Esta imagen se parece a otra que ya leíste.' },
      entonces: { ok: 'la tierra se secó otra vez y el río enfermó', mal: ['la ciudad se hizo más fuerte', 'las plazas se llenaron de árboles', 'el cielo quedó limpio y en calma'], pista: 'Mira el color del río y de los campos.' },
      si: { ok: 'Si la ciudad recuerda y sigue aprendiendo, esto no tiene que ocurrir.', mal: ['Si nadie habla de la caída, la caída no volverá.', 'Si todos repiten sin preguntar, no habrá errores.', 'Si se guarda un cristal de repuesto, no hace falta aprender.'], pista: 'La ciudad antigua no tuvo quien le contara su historia. Tú sí.' },
      ensena: { ok: 'Quien olvida su historia puede volver a vivirla.', mal: ['Lo que pasó una vez nunca se repite.', 'Es mejor no contar las cosas tristes.', 'El destino manda y nadie puede cambiarlo.'], pista: 'Compara este mural con la noche de la ruptura.' } },
    { img: 'lore-final', nombre: 'La luz sin cristal',
      lema: ['La ciudad brilla de nuevo. Mira bien: ¿dónde está el cristal?', 'La luz nunca estuvo en la piedra.', 'La luz nunca estuvo en la piedra. Estaba en quienes aprendían a cuidarla.'],
      que: { ok: 'La ciudad brilla, y en la torre ya no hay cristal.', mal: ['Un cristal más grande ilumina la torre.', 'La ciudad quedó a oscuras otra vez.', 'La arena cubrió las seis plazas.'], pista: 'Busca el cristal en la torre. ¿Lo encuentras?' },
      porque: { ok: 'estudiaron, y cuidaron juntos la tierra y el cielo', mal: ['encontraron un cristal que nunca se rompe', 'le rogaron a la torre durante mil noches', 'esperaron sin hacer nada'], pista: 'No hay cristal. Entonces, ¿de dónde sale la luz?' },
      ensena: { ok: 'La luz que nace de aprender y cuidar no se rompe.', mal: ['Hay que volver a cavar para tener más luz.', 'Sin cristal no hay ciudad.', 'La suerte decide quién vive en la luz.'], pista: 'Recuerda lo que todos repetían al principio.' } }
  ]
};

/* ================= NIVELES ================= */
// [columnas, filas, empujones con que se desordena]. Resolverlo nunca pide más empujones que esos
const TAM = [0, [2, 2, 1], [2, 2, 3], [3, 2, 3], [3, 2, 5], [3, 3, 4], [3, 3, 5], [3, 3, 6], [4, 3, 5], [4, 3, 7], [4, 3, 8], [4, 4, 6], [4, 4, 8], [4, 4, 9], [5, 4, 8], [5, 4, 10]];
const CON_NUMEROS = 6;
const MOM = TEXTOS.momentos;
const bueno = () => { const f = Almacen.estado.finalesVistos || {}; return !!(Almacen.estado.historia.finales.bueno || f.equilibrio || f.semilla || f.nunca); };
const leidos = () => new Set(mem().murales), anota = i => { const m = mem().murales; if (!m.includes(i)) m.push(i); Almacen.guardar(); };
// cinco momentos por lectura, en orden. El último nivel cuenta el sexto si ya hubo un final bueno
const lectura = n => Math.floor((n - 1) / 5);
const momento = n => n === 15 && bueno() ? 5 : (n - 1) % 5;
const tipos = (n, cu) => cu === 5 ? ['que', 'porque', 'ensena'] : [n === 1 ? ['que'] : ['que', 'luego'], ['porque', 'entonces'], ['si', 'ensena']][lectura(n)];

/* ================= EL TABLERO (sin pantalla: se puede probar solo) ================= */
function tablero(N, F) {
  const T = N * F, U = T - 1, t = { N, F, U, B: Array.from({ length: T }, (_, i) => i), h: U, cam: [] };
  const uno = o => { if (t.cam[t.cam.length - 1] === o) t.cam.pop(); else t.cam.push(t.h); t.B[t.h] = t.B[o]; t.B[o] = U; t.h = o; };
  // posiciones entre el hueco y la losa a, en orden desde el hueco; vacío si no están en línea
  t.entre = a => { const x = t.h % N, y = t.h / N | 0, X = a % N, Y = a / N | 0; if (a === t.h || (x !== X && y !== Y)) return []; const d = x === X ? (Y > y ? N : -N) : (X > x ? 1 : -1), L = []; for (let p = t.h + d; ; p += d) { L.push(p); if (p === a) return L; } };
  t.empuja = a => { const L = t.entre(a); L.forEach(uno); return L.length; };
  t.listo = () => t.B.every((b, i) => b === i);
  t.eje = az(2);
  t.revuelve = k => { do { for (let i = 0; i < k; i++) { const x = t.h % N, y = t.h / N | 0, L = []; if (t.eje) { for (let c = 0; c < N; c++) if (c !== x) L.push(y * N + c); } else for (let f = 0; f < F; f++) if (f !== y) L.push(f * N + x); t.empuja(el(L)); t.eje = 1 - t.eje; } } while (t.listo()); };
  // junta los pasos sueltos en empujones: [posición que se toca, …]
  const junta = P => { const R = []; let h = t.h, d0 = 0; for (const p of P) { const d = p - h; if (d === d0) R[R.length - 1] = p; else R.push(p); d0 = d; h = p; } return R; };
  // camino guardado, sin las vueltas que no llevaron a nada
  const recuerdo = () => { const B = [...t.B], P = [], vis = new Map([[B.join(), 0]]); let h = t.h; for (let i = t.cam.length - 1; i >= 0; i--) { const p = t.cam[i]; B[h] = B[p]; B[p] = U; h = p; P.push(p); const s = B.join(); if (vis.has(s)) { const q = vis.get(s); P.splice(q).length; for (const [c, v] of vis) if (v > q) vis.delete(c); } else vis.set(s, P.length); } return P; };
  // camino buscado desde donde está ahora (A* con prisa); null si tarda demasiado
  const busca = () => {
    const dis = (b, i) => Math.abs(b % N - i % N) + Math.abs((b / N | 0) - (i / N | 0)), cola = [], vis = new Set();
    const mete = o => { const f = o.g + 3 * o.m; (cola[f] = cola[f] || []).push(o); if (f < pri) pri = f; }; let pri = 1e9, vueltas = 0;
    mete({ B: t.B.slice(), h: t.h, g: 0, m: t.B.reduce((s, b, i) => s + (b === U ? 0 : dis(b, i)), 0), a: null });
    while (vueltas++ < 25000) {
      while (pri < cola.length && !(cola[pri] && cola[pri].length)) pri++;
      if (pri >= cola.length) return null;
      const o = cola[pri].pop(), s = String.fromCharCode(...o.B); if (vis.has(s)) continue; vis.add(s);
      if (!o.m) { const P = []; for (let q = o; q.a; q = q.a) P.push(q.h); return P.reverse(); }
      const x = o.h % N, y = o.h / N | 0;
      for (const [ok, d] of [[x > 0, -1], [x < N - 1, 1], [y > 0, -N], [y < F - 1, N]]) { if (!ok) continue; const p = o.h + d, b = o.B[p], B = o.B.slice(); B[o.h] = b; B[p] = U; mete({ B, h: p, g: o.g + 1, m: o.m - dis(b, p) + dis(b, o.h), a: o }); }
    }
    return null;
  };
  t.plan = () => { if (t.listo()) return []; const a = junta(recuerdo()), P = a.length > 4 ? busca() : null, b = P && junta(P); return b && b.length < a.length ? b : a; };
  return t;
}

/* ================= EL JUEGO ================= */
function mural(n, j) {
  const [N, F, mez] = TAM[n], cu = momento(n), M = MOM[cu], url = `assets/ciudad/${M.img}.webp`, siempre = n <= CON_NUMEROS, yo = Z.vida;
  const vivo = () => yo === Z.vida && j.isConnected;
  const t = tablero(N, F); t.revuelve(mez);
  let B0, h0, cam0; const recuerda = () => { B0 = t.B.slice(); h0 = t.h; cam0 = t.cam.slice(); }; recuerda();
  let luz = 3, ver = siempre, ya = false, mov = 0, guia = n === 1 ? Infinity : 0, plan = null, arr = null, ignora = false, tmVer = 0;
  // preguntas de este nivel, con sus respuestas ya barajadas
  const PR = tipos(n, cu).map(k => ({ k, q: M[k], ops: bar([M[k].ok, ...bar(M[k].mal).slice(0, n === 1 ? 1 : 2)]), fuera: new Set(), hecha: false }));

  j.innerHTML = `<div class="mesa"><div class="marco"><div class="tab" id="tb" role="group" aria-label="Losas del mural"></div></div></div><div class="lado"></div>`;
  const mesa = $('.mesa', j), tb = $('#tb', j), lado = $('.lado', j);
  Object.assign(tb.style, { display: 'block', position: 'relative', overflow: 'hidden', touchAction: 'none' });
  const mide = () => { if (!vivo()) return; const r = $('#rel', j), w = Math.min(mesa.clientWidth - 50, (mesa.clientHeight - (r ? r.offsetHeight + 26 : 0) - 44) * 16 / 9); tb.style.width = Math.max(190, w) + 'px'; };

  /* ----- losas ----- */
  const losas = t.B.map((_, b) => { const e = document.createElement('button'); e.type = 'button'; e.dataset.b = b; Object.assign(e.style, { position: 'absolute', backgroundImage: `url(${url})`, backgroundSize: `${N * 100}% ${F * 100}%`, backgroundPosition: `${(b % N) / (N - 1) * 100}% ${(b / N | 0) / (F - 1) * 100}%`, touchAction: 'none' }); e.innerHTML = `<em>${b + 1}</em>`; return e; });
  tb.append(...losas);
  const v = () => {
    losas.forEach((e, b) => { const i = t.B.indexOf(b), x = i % N, y = i / N | 0; e.dataset.i = i; e.style.left = x * 100 / N + '%'; e.style.top = y * 100 / F + '%'; e.style.transform = ''; e.style.width = `calc(${100 / N}% ${ya ? '+ .6px' : '- 2px'})`; e.style.height = `calc(${100 / F}% ${ya ? '+ .6px' : '- 2px'})`; e.hidden = b === t.U && !ya; e.disabled = ya; e.className = !ya && (x === t.h % N || y === (t.h / N | 0)) ? 'fila' : ''; e.firstChild.hidden = !ver || ya; e.setAttribute('aria-label', `Losa ${b + 1}, fila ${y + 1}, columna ${x + 1}`); });
    tb.classList.toggle('fin', ya); const m = $('#mv', j); if (m) m.textContent = mov;
  };
  // la pista enseña los empujones siguientes, uno por uno
  const señala = () => { losas.forEach(e => e.classList.remove('guia')); if (ya || guia <= 0) return; if (!plan || !plan.length) plan = t.plan(); if (plan.length) losas[t.B[plan[0]]].classList.add('guia'); };
  const mueve = i => {
    if (ya || !vivo()) return false; if (!t.entre(i).length) { mal(); di(TEXTOS.avisos.fuera, 'no'); return false; }
    if (plan && plan[0] === i) plan.shift(); else plan = null;
    t.empuja(i); mov++; if (guia) guia--; piedra(); di('');
    if (t.listo()) { ya = true; guia = 0; clearTimeout(tmVer); v(); di(TEXTOS.avisos.armado, 'si'); setTimeout(() => { if (vivo()) leer(); }, 1300); return true; }
    v(); señala(); return true;
  };
  // ratón y dedo: tocar o arrastrar hacia el hueco
  tb.addEventListener('pointerdown', e => { const b = e.target.closest('button'); ignora = false; if (!b || ya || e.button) return; const i = +b.dataset.i, L = t.entre(i); arr = { i, id: e.pointerId, x: e.clientX, y: e.clientY, L: L.map(p => losas[t.B[p]]), d: L.length ? t.h - L[0] : 0, k: 0 }; try { b.setPointerCapture(e.pointerId); } catch (x) { /* sin captura */ } });
  tb.addEventListener('pointermove', e => { if (!arr || e.pointerId !== arr.id || !arr.L.length) return; const hz = Math.abs(arr.d) === 1, tam = hz ? tb.clientWidth / N : tb.clientHeight / F, m = (hz ? e.clientX - arr.x : e.clientY - arr.y) * Math.sign(arr.d); arr.k = Math.max(0, Math.min(1, m / tam)); arr.L.forEach(q => { q.classList.add('lleva'); q.style.transform = arr.k * tam > 5 ? `translate${hz ? 'X' : 'Y'}(${arr.k * tam * Math.sign(arr.d)}px)` : ''; }); });
  const suelta = e => { if (!arr || e.pointerId !== arr.id) return; const a = arr; arr = null; a.L.forEach(q => { q.classList.remove('lleva'); q.style.transform = ''; }); if (e.type === 'pointerup' && a.k > .22) { ignora = true; mueve(a.i); } };
  tb.addEventListener('pointerup', suelta); tb.addEventListener('pointercancel', suelta);
  tb.addEventListener('click', e => { const b = e.target.closest('button'); if (ignora) { ignora = false; return; } if (b && !b.disabled) mueve(+b.dataset.i); });
  // teclado: las flechas empujan la losa vecina hacia el hueco
  Z.M.alTecla(e => {
    if (ya || !vivo() || $('.vent')) return; const x = t.h % N, y = t.h / N | 0, q = { ArrowLeft: [x < N - 1, 1], ArrowRight: [x > 0, -1], ArrowUp: [y < F - 1, N], ArrowDown: [y > 0, -N] }[e.key]; if (!q) return; e.preventDefault(); if (q[0]) mueve(t.h + q[1]); else mal();
  });

  /* ----- lado: armar ----- */
  const armar = () => { Z.M.consigna('Desliza las losas hasta armar el dibujo');
    lado.innerHTML = `<h3>Así era</h3><img alt="El mural completo" src="${url}"><p class="ama lectu">${TEXTOS.lecturas[lectura(n)]}</p><p class="ama">Movimientos: <b id="mv">${mov}</b></p>${siempre ? '' : '<button id="nu">👁 Ver números</button>'}<button id="pi">💡 Pista</button><button id="ini">↺ Como al inicio</button>`;
    $('#pi', j).onclick = () => { if (ya || guia > 0) return; if (!Z.pista()) return; guia = 4; plan = null; señala(); di(TEXTOS.avisos.guia); };
    $('#ini', j).onclick = () => { if (ya) return; mov = 0; t.B = B0.slice(); t.h = h0; t.cam = cam0.slice(); plan = null; piedra(); di(TEXTOS.avisos.inicio); v(); señala(); };
    const nu = $('#nu', j); if (nu) { nu.disabled = ver; nu.onclick = () => { if (ya || ver) return; ver = true; v(); señala(); nu.disabled = true; tmVer = setTimeout(() => { if (!vivo() || ya) return; ver = false; v(); señala(); nu.disabled = false; }, 5000); }; }
    Z.M.pintaPistas();
  };

  /* ----- comprender: el mural ya está armado; ahora se lee ----- */
  const leer = () => {
    lado.innerHTML = `<h3>Lee el mural</h3><div class="num" id="an3"></div><p class="ama">${TEXTOS.luces}</p><button id="pi">💡 Pista</button>`; Z.M.pintaPistas();
    $('#pi', j).onclick = () => { const p = PR.find(q => !q.hecha); if (!p) return; const L = p.ops.filter(o => o !== p.q.ok && !p.fuera.has(o)); if (!L.length) { di(TEXTOS.avisos.unica); return; } if (!Z.pista()) return; p.fuera.add(el(L)); relata(); di(p.q.pista); };
    mesa.classList.add('leer'); if (!$('#rel', j)) mesa.insertAdjacentHTML('beforeend', '<div class="rel" id="rel"></div>'); di(TEXTOS.avisos.leer); relata(); const b = $('.ops button:not(:disabled)', j); if (b) b.focus({ preventScroll: true });
  };
  const relata = () => { Z.M.consigna('Lee el mural: ¿qué cuenta?');
    const act = PR.find(q => !q.hecha); $('#an3', j).textContent = '🔥'.repeat(luz) + '·'.repeat(3 - luz); $('#an3', j).setAttribute('aria-label', luz + ' de 3 luces'); tb.style.filter = `brightness(${[.25, .5, .75, 1][luz]})`;
    const ficha = p => `<span class="${p.hecha ? 'ok' : p === act ? 'pide' : ''}"><b>${TEXTOS.preguntas[p.k][1]}</b> ${p.hecha ? p.q.ok : '…'}</span>`, es = `<span class="ok"><b>${M.nombre}</b></span>`;
    const L = []; const antes = p => p.k === 'porque' && cu !== 5; PR.forEach(p => { if (antes(p)) L.push(ficha(p)); }); L.push(es); PR.forEach(p => { if (!antes(p)) L.push(ficha(p)); });
    $('#rel', j).innerHTML = `<div class="cad">${L.join('<i>➜</i>')}</div>` + (act ? `<h3 class="preg">${TEXTOS.preguntas[act.k][0]}</h3><div class="ops">${act.ops.map((o, i) => `<button data-r="${i}" ${act.fuera.has(o) ? 'disabled' : ''}>${o}</button>`).join('')}</div>` : ''); mide();
  };
  mesa.addEventListener('click', e => {
    const b = e.target.closest('[data-r]'), p = PR.find(q => !q.hecha); if (!b || b.disabled || !ya || !p) return; const o = p.ops[+b.dataset.r];
    if (o !== p.q.ok) {
      luz--; p.fuera.add(o); mal(); if (Z.ctx.config.animaciones) mesa.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(0)' }], { duration: 170, iterations: 2 });
      if (luz > 0) { relata(); di('No es eso. ' + p.q.pista, 'no'); return; }
      // a oscuras: unas losas se mueven y hay que acomodarlas; lo ya respondido se conserva
      luz = 2; ya = false; plan = null; ver = true; t.cam = []; t.revuelve(Math.min(3, 1 + lectura(n))); recuerda(); $('#rel', j).remove(); mesa.classList.remove('leer'); tb.style.filter = ''; armar(); v(); mide(); son(55, .9, 'sawtooth', .14); di(TEXTOS.avisos.oscuras, 'no'); return;
    }
    p.hecha = true; cristal(560); di(''); relata(); if (PR.some(q => !q.hecha)) { const s = $('.ops button:not(:disabled)', j); if (s && document.activeElement === document.body) s.focus({ preventScroll: true }); return; }
    anota(cu); const L = leidos(), c = PR.map(q => `<b>${TEXTOS.preguntas[q.k][1]}</b> ${q.q.ok}`).join('<br>'); $('#pi', j).disabled = true;
    const lem = M.lema[cu === 5 ? 2 : lectura(n)]; fin(3, c.includes(lem.replace(/\.$/, '')) ? '' : lem, `<p>${c}</p><div class="tira">${MOM.map((q, i) => L.has(i) ? `<span><img alt="${q.nombre}" src="assets/ciudad/${q.img}.webp"></span>` : '<span class="vacio">?</span>').join('')}</div><p>El libro de piedra: ${L.size} de 6 momentos.${L.size === 5 && !L.has(5) && !bueno() ? ' ' + TEXTOS.falta : ''}</p>`);
  });

  armar(); v(); mide(); new ResizeObserver(mide).observe(mesa); señala(); if (TEXTOS.inicio[n]) di(TEXTOS.inicio[n]);
  // para las pruebas: qué toca ahora
  window.__mural = () => ya ? (PR.find(q => !q.hecha) ? `[data-r="${PR.find(q => !q.hecha).ops.indexOf(PR.find(q => !q.hecha).q.ok)}"]` : null) : `#tb [data-i="${t.plan()[0]}"]`;
}

window.JUEGOS.receta = { pantallaCompleta: true, tablero, niveles: TAM, textos: TEXTOS, iniciar: (cont, ctx) => Z.montar(cont, ctx, { id: 'mural', clase: 'z-mural', titulo: 'El mural de los fundadores', corta: 'Desliza las losas hasta armar el dibujo', meta: 'Arma la imagen y descubre qué cuenta.', consejo: 'Las losas de la misma fila o columna del hueco se pueden empujar. Si te pierdes, vuelve a como estaba al inicio.', logro: 'Ahora sabes qué pasó, y por qué.', jugar: mural,
  historia: [['muro', 'Los fundadores no escribían para presumir. Tallaban lo que les había pasado.'], ['ini_ceniza', 'Después vino la caída. El viento y los años desordenaron las piedras.'], ['historia', 'Quien arma el mural puede leerlo. Quien lo lee, entiende por qué ocurrió.']],
  ayuda: [['assets/ciudad/lore-1', 'Así debe quedar el dibujo.'], ['assets/ciudad/fondo-ciudad', 'Toca una losa: se desliza hacia el hueco.'], ['assets/ciudad/lore-2', 'Cuando esté completo, léelo.']] }) };
})();
