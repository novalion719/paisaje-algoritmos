/* Las luces de la ciudad.
   La ciudad tiene 9 zonas y cada una guarda 3 luces: 📖 aprender, 🧭 misión y ✨ secreto. Se ve que falta algo, no qué es.
   Cada luz encendida ilumina de verdad su zona y tiene un efecto en el mapa.

   La falsa luz: mientras el cristal está en la torre, su brillo azul cubre toda la ciudad y parece que todo está iluminado.
   Cuando se rompe, ese brillo se va y solo queda encendido lo que encendió quien juega. (Idea de la persona usuaria, 29-dic)

   h.luces = { m: {misión: 1}, s: {secreto: 1}, notas, faroles } · h.sellada = la mina está cerrada por decisión propia */
(function () {
  'use strict';
  var AN = 1344, AL = 756, fx = null, capa = null, falsa = null, btn = null, botones = {}, sitios = {}, nueva = null, antes = '', tPista = 0;
  /* zona: nombre, dónde ilumina (x, y, ancho, alto), dónde está su misión, misión y secreto */
  var ZONAS = {
    piano:  { n: 'Artes', luz: [270, 250, 280, 165], b: [392, 300], m: 'reloj', s: 'notas' },
    receta: { n: 'Cultura', luz: [525, 655, 200, 125], b: [428, 636], m: 'puentes', s: 'faroles' },
    robot:  { n: 'Ingeniería', luz: [1090, 270, 290, 165], m: 'siembra', s: 'zanahoria' },
    arbol:  { n: 'Biología', luz: [817, 655, 200, 125], b: [915, 640], m: 'agua', s: 'aves' },
    robots: { n: 'Ética', luz: [1090, 560, 280, 170], m: 'carros', s: 'baile' },
    libro:  { n: 'Lenguaje', luz: [260, 545, 280, 170], b: [386, 548], m: 'runas', s: 'hojas' },
    mina:   { n: 'Mina', luz: [880, 160, 170, 95], b: [972, 206], m: 'sello', s: 'ojos', c: [876, 226] },
    torre:  { n: 'Torre', luz: [672, 395, 230, 150], b: [786, 452], m: 'anillos', s: 'estrellita', c: [672, 478] },
    cielo:  { n: 'Cielo', luz: [500, 150, 300, 110], b: [508, 190], m: 'cielo', s: 'ovni', c: [508, 232] }
  };
  /* las misiones que son un juego (las otras dos, siembra y carros, se hacen en el mapa) */
  var MIS = {
    reloj:   { t: 'El reloj de los fundadores', img: 'muro', que: 'Recompón un recuerdo', efecto: 'El reloj marca el ritmo: la energía de todos los edificios baja más despacio.' },
    puentes: { t: 'Los puentes de palabras', img: 'puente', que: 'Une dos pueblos', efecto: 'Los barrios vuelven a visitarse: cada carro lleva el doble de energía.' },
    agua:    { t: 'El agua bajo la ciudad', img: 'agua', que: 'Lleva el agua al campo', efecto: 'El campo ya no se seca: nacen más semillas y las plantas duran más.' },
    runas:   { t: 'La piedra de las runas', img: 'historia', que: 'Traduce la piedra', efecto: 'Ahora sabes leer sus señales: las hojas perdidas brillan en el mapa.' },
    sello:   { t: 'El sello de la mina', img: 'simbolo', que: 'Deja de cavar', efecto: 'La mina queda cerrada y la tierra descansa: +10 de Tierra mientras no la abras.' },
    anillos: { t: 'Los anillos de la plaza', img: 'ini_cielo', que: 'Une los edificios con la torre', efecto: 'Los edificios se ayudan: el que más energía tiene le pasa al que menos. Si el cristal cae, ninguno se apaga.' },
    cielo:   { t: 'El cielo de los fundadores', img: 'estrellas', que: 'Aprende a leer el cielo', efecto: 'Ves venir los meteoros: caen más despacio y desviarlos cuida más el Cielo.' }
  };
  var EFECTO = { siembra: 'La Tierra está viva: hay fruta para repartir.', carros: 'Los carros visitan los edificios y les llevan energía.' };
  /* el reto de cada zona: uno en cada una, donde tiene sentido */
  var RETO = {
    piano:  { t: 'El latido del cristal', ef: 'Si el cristal se corrompe, cada latido que sigas vale doble.', hay: function (h) { return !!(h.retos2 && h.retos2.latido); } },
    receta: { t: 'La abundancia', ef: '12 cajas de fruta compartidas: todos gastan menos energía.', hay: function (h) { return !!h.abundancia; } },
    robot:  { t: 'El carro de los fundadores', ef: 'Recarga mucho los edificios que visita.', hay: function (h) { return !!(h.retos2 && h.retos2.dorado); } },
    arbol:  { t: 'La semilla ancestral', ef: 'Sana un cráter o hace crecer un árbol que sube la Tierra.', hay: function (h) { return !!(h.ancestral && (h.ancestral.nivel || (h.ancestral.arboles || []).length)); } },
    robots: { t: 'El robot de Ética', ef: 'Desarma bombas y ayuda a reparar la ciudad.', hay: function (h) { return h.etica === 'listo'; } },
    libro:  { t: 'El mapa de los fundadores', ef: 'Abre el camino al Observatorio.', hay: function (h) { return !!h.pagina; } },
    mina:   { t: 'Lo que guarda el fondo', ef: 'Encontraste el gran cristal transparente.', hay: function (h) { return !!(h.blanco || h.patrimonio || h.cristal === 'blanco' || (h.retos2 && h.retos2.excavado)) && !(h.blanco === 'mina'); } },
    torre:  { t: 'La noche sin cristal', ef: 'Viste que la ciudad sigue encendida. El Cielo subió.', hay: function (h) { return !!(h.retos2 && h.retos2.noche) || !!Almacen.estado.secreto; } },
    cielo:  { t: 'La constelación', ef: 'El telescopio cuida la ciudad y sube el Cielo.', hay: function (h) { return !!(h.retos2 && h.retos2.cons); } }
  };
  /* el don de una zona con sus tres luces: ayuda a jugar */
  var DON = { mina: 'La Tierra sube 5 puntos.', torre: 'Cada actividad que apruebes recarga también al edificio más débil.', cielo: 'Cada actividad que apruebes te da un escudo contra un meteoro.' };
  function don(z) { return cuantas(z) === 3; }
  function textoDon(z) { return DON[z] || 'En su juego se te perdona un tropiezo: +1 ★.'; }
  function reto(z) { return RETO[z].hay(H()); }
  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  function A(id) { return Almacen.estado.actividades[id]; }
  function L() { var h = H(); h.luces = h.luces || {}; h.luces.m = h.luces.m || {}; h.luces.s = h.luces.s || {}; return h.luces; }
  function cfg() { return Almacen.estado.config; }
  function pct(v, k) { return (v / k * 100) + '%'; }
  function crear(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.innerHTML = x; return e; }
  function en(e, x, y) { e.style.left = pct(x, AN); e.style.top = pct(y, AL); return e; }
  function hechas() { return Almacen.hechas(); }

  /* ---------- ¿qué está encendido? ---------- */
  function aprende(z) { if (A(z)) return A(z).estrellas >= 3; if (z === 'mina') return !!H().creados; if (z === 'torre') return Almacen.obligatoriasHechas() >= 3; return !!Almacen.estado.retos.cielo; }
  function mision(z) { var m = ZONAS[z].m, h = H(); if (m === 'siembra') return !!Almacen.estado.retos.siembra; if (m === 'carros') return !!(h.taller && (h.taller.abierto || (h.taller.rep || []).length >= 5)); return !!L().m[m]; }
  function secreto(z) {
    var s = ZONAS[z].s, h = H(), r = h.retos2 || {};
    if (L().s[s]) return true; if (s === 'hojas') return !!h.pagina || (window.Hojas && Hojas.cuantas() >= 5);
    if (s === 'estrellita') return (h.grietas || 0) > 0;
    if (s === 'notas' || s === 'faroles' || s === 'aves') return false;
    return !!r[s];
  }
  function tres(z) { return [aprende(z), mision(z), secreto(z)]; }
  function cuantas(z) { return tres(z).filter(Boolean).length; }
  function total() { return Object.keys(ZONAS).reduce(function (a, z) { return a + cuantas(z); }, 0); }
  // la misión de una zona se asoma cuando ya se conoce el lugar: nada se bloquea, solo llega a su tiempo
  function abierta(z) { if (!Ciudad.creada() || !MIS[ZONAS[z].m]) return false; if (A(z)) return A(z).estrellas >= 1 && (H().destruidos || []).indexOf(z) < 0; return Almacen.obligatoriasHechas() >= 3 || !!L().m[ZONAS[z].m]; }
  function calma() { var h = H(); return !(h.apoc && h.apoc.fase) && !(window.Mundo && Mundo.muerto()) && h.bomba !== 'descontrolada'; }

  /* ---------- la luz sobre el mapa ---------- */
  function mancha(z, a, k) { return 'radial-gradient(ellipse ' + (z[2] * k / AN * 100) + '% ' + (z[3] * k / AL * 100) + '% at ' + (z[0] / AN * 100) + '% ' + (z[1] / AL * 100) + '%, rgba(0,0,0,' + a + ') 42%, transparent 100%)'; }
  // máscara de la luz verdadera: crece con cada luz encendida (la usa ciudad.js)
  function mascara() {
    return Object.keys(ZONAS).filter(function (z) { return !desf || desf.ya[z]; }).map(function (z) { var n = cuantas(z), e = A(z) ? A(z).estrellas : 0; if (!n && !e) return null; return mancha(ZONAS[z].luz, [0.4, 0.78, 0.9, 1][n], [0.85, 1, 1.12, 1.28][n]); }).filter(Boolean);
  }
  // la falsa luz existe solo si se ve un cristal en la torre (y aguanta hasta que termina de caer)
  function conCristal() { var h = H(), hay = $('#ciudad').classList.contains('torre-lista') || h.corrupcion || (window.Torre && Torre.cayendo()); return Ciudad.creada() && !!hay && (!h.torreRota || Torre.cayendo()) && !h.finales.bueno && !(h.observatorio >= 4) && !(window.Mundo && Mundo.muerto()); }
  function pintar() {
    var c = $('#ciudad'); if (!c || !capa) return; var si = conCristal(); c.classList.toggle('falsa-luz', si); c.classList.toggle('luz-propia', Ciudad.creada() && !si);
    var clave = Object.keys(ZONAS).map(function (z) { return tres(z).map(Number).join('') + (reto(z) ? 'r' : ''); }).join() + abiertas() + calma() + Ciudad.creada(); if (clave === antes && btn && document.querySelectorAll('#escena .cartel .zl').length === document.querySelectorAll('#escena .ficha .cartel').length) return; antes = clave;
    Object.keys(ZONAS).forEach(function (z) {
      var t = tres(z), h = t.map(function (v, i) { return '<i class="' + ['ap', 'mi', 'se'][i] + (v ? ' si' : '') + '"></i>'; }).join(''), f = document.querySelector('#escena .ficha[data-id="' + z + '"] .cartel');
      if (f) { var q = f.querySelector('.zl'); if (!q) { q = crear('span', 'zl'); q.setAttribute('aria-hidden', 'true'); f.appendChild(q); } q.innerHTML = h; q.classList.toggle('llena', don(z)); q.classList.toggle('con-reto', reto(z)); }
      else if (ZONAS[z].c) { var s = sitios[z]; if (!s) { s = sitios[z] = en(crear('div', 'zl-cartel'), ZONAS[z].c[0], ZONAS[z].c[1]); capa.appendChild(s); } s.hidden = !Ciudad.creada(); s.innerHTML = '<b>' + ZONAS[z].n + '</b><span class="zl' + (don(z) ? ' llena' : '') + (reto(z) ? ' con-reto' : '') + '">' + h + '</span>'; }
      var m = MIS[ZONAS[z].m], b = botones[z]; if (!m) return;
      if (!b) { b = botones[z] = en(crear('button', 'mision-boton', '<img alt="" src="assets/historia/' + m.img + '.webp"><span>' + m.que + '</span>'), ZONAS[z].b[0], ZONAS[z].b[1]); b.type = 'button'; b.addEventListener('click', function (e) { e.stopPropagation(); Sonidos.efecto('carga', cfg()); app.abrir(ZONAS[z].m); }); capa.appendChild(b); }
      b.hidden = !(abierta(z) && calma()); b.classList.toggle('hecha', mision(z)); b.setAttribute('aria-label', 'Misión de ' + ZONAS[z].n + ': ' + m.t + (mision(z) ? ' (cumplida)' : ''));
    });
    contador();
  }
  function abiertas() { return Object.keys(ZONAS).map(function (z) { return abierta(z) ? 1 : 0; }).join(''); }
  function contador() {
    if (!btn) { var ref = $('#saludBarra'); if (!ref) return; btn = crear('button', 'progreso-texto secretos finales-btn'); btn.id = 'textoLuces'; btn.type = 'button'; btn.addEventListener('click', libro); ref.parentNode.insertBefore(btn, ref); }
    btn.hidden = !Ciudad.creada(); btn.textContent = '🏮 Luces de la ciudad: ' + total() + ' de 27';
  }
  // el registro de luces: dice cuánto falta en cada zona, sin decir qué es
  function libro() {
    var ov = crear('div', 'bomba-ov'), c = crear('div', 'bomba-caja pagina luces-caja'); ov.appendChild(c); document.body.appendChild(ov);
    c.innerHTML = '<h2>🏮 Luces de la ciudad: ' + total() + ' de 27</h2><p>Cada zona guarda tres: aprender, una misión y un secreto. Con las tres recibes su don.</p><ul class="luces-lista">' + Object.keys(ZONAS).map(function (z) {
      var t = tres(z), m = ZONAS[z].m, ef = t[1] ? (MIS[m] ? MIS[m].efecto : EFECTO[m]) : (MIS[m] && abierta(z) ? 'Hay una misión junto a este lugar.' : 'Algo espera aquí.');
      return '<li class="' + (cuantas(z) === 3 ? 'llena' : '') + '"><b>' + ZONAS[z].n + '</b><span class="zl">' + t.map(function (v, i) { return '<i class="' + ['ap', 'mi', 'se'][i] + (v ? ' si' : '') + '" title="' + ['Aprender', 'Misión', 'Secreto'][i] + (v ? ': encendida' : ': apagada') + '"></i>'; }).join('') + '</span><small>' + ef + '</small><small class="reto' + (reto(z) ? ' si' : '') + '">' + (reto(z) ? '★ ' + RETO[z].t + ': ' + RETO[z].ef : '☆ Reto por descubrir') + '</small>' + (don(z) ? '<small class="don">Don: ' + textoDon(z) + '</small>' : '') + '</li>';
    }).join('') + '</ul><div class="bomba-pie"><button type="button" class="bomba-prim" data-x="cerrar">Volver al mapa</button></div>';
    c.querySelector('[data-x=cerrar]').addEventListener('click', function () { ov.remove(); }); c.querySelector('[data-x=cerrar]').focus();
  }

  /* ---------- encender una luz ---------- */
  function centro(z) { var l = ZONAS[z].luz; return [l[0], l[1]]; }
  function celebra(z, texto) {
    var p = centro(z), T = window.Torre && Torre.puntos(); Sonidos.efecto('final', cfg()); fx.onda(p[0], p[1], ZONAS[z].luz[2], 1.5, '#ffd98a', 5); fx.estallido(p[0], p[1], '#ffe3a0', 60); if (window.Ciudad) Ciudad.actualizar();
    if (cuantas(z) === 3 && T) setTimeout(function () { fx.rayoGrueso(p[0], p[1], T.cx, T.cy + 150, '#ffd98a'); fx.onda(T.cx, T.cy + 150, 200, 1.4, '#ffd98a', 4); }, 900);
    fx.melo(texto + (don(z) ? ' ' + ZONAS[z].n + ' te da su don. ' + textoDon(z) : ''));
  }
  function marcar(s) { var l = L(); if (l.s[s]) return; l.s[s] = 1; Almacen.guardar(); var z = Object.keys(ZONAS).filter(function (k) { return ZONAS[k].s === s; })[0]; if (z) celebra(z, 'Encontraste un secreto de ' + ZONAS[z].n + '.'); }
  // lo llama la misión al terminar: el efecto se ve al volver al mapa
  function cumplir(id) { var l = L(), ya = !!l.m[id]; l.m[id] = 1; if (id === 'sello') H().sellada = true; Almacen.guardar(); if (window.Mina) Mina.pintar(); if (!ya) nueva = id; return MIS[id]; }
  function hay(id) { return !!L().m[id]; }

  /* ---------- la caída del cristal: qué estaba encendido de verdad ---------- */
  // primero se ve la ciudad a oscuras y qué sigue encendido; después (despues) llega el mensaje
  function revelar(despues) {
    var c = $('#ciudad'), Z = Object.keys(ZONAS).filter(function (z) { return cuantas(z) > 0; }); antes = ''; pintar(); if (window.Ciudad) Ciudad.actualizar();
    if (!c || cfg().animaciones === false || window.__rapido) { if (despues) despues(); return; } c.classList.add('se-apaga'); if (despues) setTimeout(despues, Math.max(5400, 4200 + Z.length * 420)); setTimeout(function () { c.classList.remove('se-apaga'); }, 5200);
    Z.forEach(function (z, i) { setTimeout(function () { var p = centro(z); fx.onda(p[0], p[1], ZONAS[z].luz[2] * 0.8, 1.6, '#ffd98a', 4); Sonidos.efecto('moneda', cfg()); }, 3400 + i * 420); });
  }
  function textoCaida() { var n = total(); return 'Parecía que el cristal lo iluminaba todo. ' + (n ? 'Se rompió, y ' + (n === 1 ? 'queda una luz encendida: la que encendiste' : 'quedan ' + n + ' luces encendidas: las que encendiste') + ' tú.' : 'Se rompió, y no quedó ninguna luz. Juega y enciende la primera.'); }

  /* ---------- el final del equilibrio: la ciudad muestra lo que encendiste, zona por zona ----------
     El cristal ya se rompió: todo queda oscuro un momento y cada zona se enciende sola, con lo que hiciste allí. Después amanece. */
  var desf = null;
  function obras(z) { var t = tres(z), a = [], e = A(z) ? A(z).estrellas : 0; if (t[0]) a.push(e ? 'aprendiste (' + e + ' ★)' : 'aprendiste'); if (t[1]) a.push(MIS[ZONAS[z].m] ? MIS[ZONAS[z].m].t.toLowerCase() : (z === 'robot' ? 'sembraste' : 'reparaste los carros')); if (t[2]) a.push('un secreto'); if (reto(z)) a.push(RETO[z].t.toLowerCase()); return a.length ? a.join(' · ') : 'todavía guarda sus luces'; }
  function preparar() { if (!desf && cfg().animaciones !== false && !window.__rapido) desf = { ya: {} }; antes = ''; }
  function desfile(alFin) {
    if (!desf) { alFin(); return; } var Z = Object.keys(ZONAS), i = 0, T = window.Torre && Torre.puntos(), c = crear('div', 'desfile', '<b></b><span></span><small></small><button type="button">Saltar</button>'), tm = null; document.body.appendChild(c); $('#ciudad').classList.add('en-desfile'); Ciudad.actualizar();
    function acaba() { clearTimeout(tm); if (!desf) return; desf = null; antes = ''; c.remove(); $('#ciudad').classList.remove('en-desfile'); document.querySelectorAll('#escena .ficha.paso').forEach(function (e) { e.classList.remove('paso'); }); Ciudad.actualizar(); pintar(); fx.onda(672, 430, 1100, 2.4, '#fff6c0', 7); fx.lluvia(20); if (window.Aves) { Aves.bandada(); setTimeout(Aves.bandada, 2200); } Sonidos.efecto('melodia', cfg()); setTimeout(alFin, 4200); }
    function paso() {
      if (!desf) return; if (i >= Z.length) { var n = total(); c.className = 'desfile fin'; c.querySelector('b').textContent = n + (n === 27 ? ' de 27 luces: la ciudad entera' : ' luces encendidas'); c.querySelector('span').innerHTML = ''; c.querySelector('small').textContent = 'Ninguna venía del cristal.'; Sonidos.efecto('final', cfg()); tm = setTimeout(acaba, 3400); return; }
      var z = Z[i++], p = centro(z), n2 = cuantas(z); desf.ya[z] = 1; Ciudad.actualizar(); var fi = $('#escena .ficha[data-id="' + z + '"]'); if (fi) fi.classList.add('paso'); c.classList.remove('v'); void c.offsetWidth; c.classList.add('v'); c.querySelector('b').textContent = ZONAS[z].n; c.querySelector('span').className = 'zl' + (n2 === 3 ? ' llena' : ''); c.querySelector('span').innerHTML = tres(z).map(function (v, k) { return '<i class="' + ['ap', 'mi', 'se'][k] + (v ? ' si' : '') + '"></i>'; }).join(''); c.querySelector('small').textContent = obras(z);
      if (n2) { fx.onda(p[0], p[1], ZONAS[z].luz[2], 1.6, '#ffd98a', 5); fx.estallido(p[0], p[1], '#ffe3a0', 16 + 16 * n2); if (T) fx.rayoGrueso(p[0], p[1], T.cx, T.cy + 150, '#ffd98a'); if (Sonidos.nota) Sonidos.nota([262, 294, 330, 349, 392, 440, 494, 524, 588][i - 1]); }
      tm = setTimeout(paso, 1700);
    }
    c.querySelector('button').addEventListener('click', acaba); paso();
  }

  /* ---------- secretos de Artes y Cultura: tocar lo que flota ---------- */
  var ESC = [262, 294, 330, 392, 440, 524];
  function nota(x, y) { var l = L(); l.notas = Math.min(5, (l.notas || 0) + 1); Almacen.guardar(); Sonidos.nota ? Sonidos.nota(ESC[l.notas]) : Sonidos.efecto('moneda', cfg()); fx.estallido(x, y, '#7ff5ff', 14); if (l.notas >= 5 && !l.s.notas) { var c = $('#ciudad'); c.classList.add('luces-bailan'); setTimeout(function () { c.classList.remove('luces-bailan'); }, 7000); Sonidos.efecto('melodia', cfg()); marcar('notas'); } }
  function farol(x, y) { var l = L(); l.faroles = Math.min(3, (l.faroles || 0) + 1); Almacen.guardar(); Sonidos.efecto('chispa', cfg()); fx.estallido(x, y, '#ffb45e', 22); fx.onda(x, y, 90, 1, '#ffb45e', 3); if (l.faroles >= 3 && !l.s.faroles) marcar('faroles'); }

  function ave(x, y) { var l = L(); l.aves = Math.min(3, (l.aves || 0) + 1); Almacen.guardar(); Sonidos.efecto('semilla', cfg()); fx.estallido(x, y, '#9dff8a', 18); if (window.Cosecha) Cosecha.acelerar(6); if (l.aves >= 3 && !l.s.aves) marcar('aves'); else fx.melo('El ave dejó caer semillas: las plantas crecen un poco.'); }

  var app = null;
  window.Luces = {
    ZONAS: ZONAS, MIS: MIS, mascara: mascara, tres: tres, cuantas: cuantas, total: total, abierta: abierta, cumplir: cumplir, hay: hay, revelar: revelar, textoCaida: textoCaida, nota: nota, farol: farol, ave: ave, reto: reto, don: don, preparar: preparar, desfile: desfile, desfilando: function () { return !!desf; },
    // con las tres luces de un edificio, en su juego se perdona un tropiezo
    perdona: function (id) { return !!(A(id) && don(id)); }, secretos: function () { var o = {}; Object.keys(ZONAS).forEach(function (z) { if (secreto(z)) o[ZONAS[z].s] = 1; }); return o; }, marcar: marcar, libro: libro, jugar: function (id) { app.abrir(id); }, conCristal: conCristal,
    info: function (id) { return MIS[id] ? { id: id, titulo: MIS[id].t, icono: '🧭', tipo: 'voluntaria', campo: '', bloom: '', inteligencia: 'Misión' } : null; },
    // la primera misión pendiente que ya se asomó (la guía la sugiere)
    pendiente: function () { var z = Object.keys(ZONAS).filter(function (k) { return abierta(k) && !mision(k); })[0]; return z ? { zona: ZONAS[z].n, t: MIS[ZONAS[z].m].t, que: MIS[ZONAS[z].m].que } : null; },
    paso: function () {
      var pa = $('#pantalla-algoritmos'); if (!pa || pa.hidden) return; pintar(); if (!Ciudad.creada()) return;
      var l = L(); if (!l.r) { l.r = {}; Object.keys(ZONAS).forEach(function (k) { if (reto(k)) l.r[k] = 1; }); }
      if (!desf && !$('.bomba-ov, .ret-aviso')) { var nr = Object.keys(ZONAS).filter(function (k) { return reto(k) && !l.r[k]; })[0]; if (nr) { l.r[nr] = 1; Almacen.guardar(); celebra(nr, 'Reto de ' + ZONAS[nr].n + ' cumplido. ' + RETO[nr].ef); return; } }
      if (nueva && !$('.bomba-ov, .ret-aviso')) { var id = nueva, z = Object.keys(ZONAS).filter(function (k) { return ZONAS[k].m === id; })[0]; nueva = null; setTimeout(function () { celebra(z, 'Se encendió una luz. ' + MIS[id].efecto); }, 500); }
    },
    iniciar: function (a) {
      app = a; fx = Retos.fx; var c = $('#ciudad'); capa = crear('div'); capa.id = 'lucesCapa'; c.insertBefore(capa, $('#nodo'));
      falsa = crear('div'); falsa.id = 'ciuFalsa'; falsa.setAttribute('aria-hidden', 'true'); var luz = $('#ciuLuz'); luz.parentNode.insertBefore(falsa, luz);
      setInterval(this.paso, 700); pintar();
      // los dones de Torre y Cielo llegan al aprobar una actividad
      var rg = Almacen.registrar; Almacen.registrar = function (id, r) { var res = rg.apply(this, arguments); if (r && r.aprobado && A(id) && Ciudad.creada()) { if (don('cielo')) { H().escudo = Math.min(3, (H().escudo || 0) + 1); Almacen.guardar(); } if (don('torre') && window.Energia) { var d = Object.keys(ZONAS).filter(function (k) { return A(k) && k !== id && Energia.valor(k) !== undefined; }).sort(function (a, b) { return Energia.valor(a) - Energia.valor(b); })[0]; if (d) Energia.recargar(d, 15); } } return res; };
    }
  };
})();
