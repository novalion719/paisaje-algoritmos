/* Las luces de la ciudad: el marcador de cada zona y lo que se ilumina.
   Una sola cuenta para todo: cada estrella, cada misión, cada reto y cada secreto es una luz.
   Un edificio guarda 8 (5 estrellas + misión + reto + secreto); la Mina, la Torre y el Cielo guardan 4 (lo principal + misión + reto + secreto). Son 60.
   El letrero de cada zona lo dice: «5/8». Con todas, el letrero es dorado y dice «Completa».
   Con la misión y el secreto de una zona se recibe su don.

   La falsa luz: mientras el cristal está en la torre, su brillo azul cubre toda la ciudad y parece que todo está iluminado.
   Cuando se rompe, ese brillo se va y solo queda encendido lo que encendió quien juega. (Idea de la persona usuaria, 29-dic)

   h.luces = { m: {misión: 1}, s: {secreto: 1}, r: {reto ya celebrado: 1}, notas, faroles, aves } · h.sellada = la mina está cerrada por decisión propia */
(function () {
  'use strict';
  var AN = 1344, AL = 756, fx = null, capa = null, falsa = null, btn = null, botones = {}, sitios = {}, nueva = null, antes = '', tPista = 0;
  /* zona: nombre, dónde ilumina (x, y, ancho, alto), dónde está su misión, misión y secreto */
  var ZONAS = {
    piano:  { n: 'Artes', luz: [270, 250, 280, 165], b: [408, 300], m: 'reloj', s: 'notas' },
    receta: { n: 'Cultura', luz: [525, 655, 200, 125], b: [414, 622], m: 'puentes', s: 'faroles' },
    robot:  { n: 'Ingeniería', luz: [1090, 270, 290, 165], m: 'siembra', s: 'zanahoria' },
    arbol:  { n: 'Biología', luz: [817, 655, 200, 125], b: [915, 640], m: 'agua', s: 'aves' },
    robots: { n: 'Ética', luz: [1090, 560, 280, 170], m: 'carros', s: 'baile' },
    libro:  { n: 'Lenguaje', luz: [260, 545, 280, 170], b: [404, 512], m: 'runas', s: 'hojas' },
    mina:   { n: 'Mina', luz: [880, 160, 170, 95], b: [972, 206], m: 'sello', s: 'ojos', c: [876, 226] },
    torre:  { n: 'Torre', luz: [672, 395, 230, 150], b: [786, 452], m: 'anillos', s: 'estrellita', c: [672, 478] },
    cielo:  { n: 'Cielo', luz: [500, 150, 300, 110], b: [508, 190], m: 'cielo', s: 'ovni', c: [508, 232] }
  };
  /* las misiones que son un juego (las otras dos, siembra y carros, se hacen en el mapa) */
  var MIS = {
    reloj:   { t: 'El reloj de los fundadores', img: 'muro', que: 'Recompón un recuerdo', efecto: 'Hay más tiempo: las cuentas atrás (cristal, bomba y planta) duran un 30 % más.' },
    puentes: { t: 'Los puentes de palabras', img: 'puente', que: 'Une dos barrios', efecto: 'Los barrios vuelven a visitarse: los carros llevan el doble de comida.' },
    agua:    { t: 'El agua bajo la ciudad', img: 'agua', que: 'Lleva el agua al campo', efecto: 'El campo ya no se seca: nacen más semillas y las plantas duran más.' },
    runas:   { t: 'La piedra de las runas', img: 'historia', que: 'Traduce la piedra', efecto: 'Ahora sabes leer sus señales: las hojas perdidas brillan en el mapa.' },
    sello:   { t: 'El sello de la mina', img: 'simbolo', que: 'Deja de cavar', efecto: 'La mina queda cerrada y la tierra descansa: +10 de Tierra mientras no la abras.' },
    anillos: { t: 'Los anillos de la plaza', img: 'ini_cielo', que: 'Une los edificios con la torre', efecto: 'Los edificios se ayudan: lo que no cabe en una despensa pasa al que más lo necesita.' },
    cielo:   { t: 'El cielo de los fundadores', img: 'estrellas', que: 'Aprende a leer el cielo', efecto: 'Ves venir los meteoros: caen más despacio y desviarlos sube más el Cielo.' }
  };
  var EFECTO = { siembra: 'El campo está vivo: da comida a los edificios y sube la Tierra.', carros: 'Los carros llevan comida del granero al edificio que más la necesita.' };
  /* las dos misiones que se hacen en el mapa: nombre, imagen y qué piden */
  var MAPA = { siembra: { t: 'La siembra', img: 'assets/historia/brote.webp', que: 'Lleva la caja de semillas al campo' }, carros: { t: 'Los carros grises', img: 'assets/historia/ini_taller.webp', que: 'Repara los cinco carros averiados' } };
  /* el reto de cada zona: uno en cada una, donde tiene sentido */
  var RETO = {
    piano:  { t: 'El latido del cristal', ef: 'Si el cristal se corrompe, cada latido que sigas vale doble.', hay: function (h) { return !!(h.retos2 && h.retos2.latido); } },
    receta: { t: 'La abundancia', ef: '12 cajas de fruta en la torre: cada nivel que superas regala además 1 🍎 a otro edificio.', hay: function (h) { return !!h.abundancia; } },
    robot:  { t: 'El carro de los fundadores', ef: 'Es el que más comida lleva: hasta 3 🍎 por edificio, varios en cada viaje.', hay: function (h) { return !!(h.retos2 && h.retos2.dorado); } },
    arbol:  { t: 'La semilla ancestral', ef: 'Sana un cráter, o crece como un árbol majestuoso que sube la Tierra y da fruta dorada.', hay: function (h) { return !!(h.ancestral && (h.ancestral.nivel || (h.ancestral.arboles || []).length)); } },
    robots: { t: 'El robot de Ética', ef: 'Desarma bombas y ayuda a reparar la ciudad.', hay: function (h) { return h.etica === 'listo'; } },
    libro:  { t: 'El mapa de los fundadores', ef: 'Abre el camino al Observatorio.', hay: function (h) { return !!h.pagina; } },
    mina:   { t: 'Lo que guarda el fondo', ef: 'Encontraste el gran cristal transparente.', hay: function (h) { return !!(h.blanco || h.patrimonio || h.cristal === 'blanco' || (h.retos2 && h.retos2.excavado)) && !(h.blanco === 'mina'); } },
    torre:  { t: 'La noche sin cristal', ef: 'Viste que la ciudad sigue encendida. El Cielo subió.', hay: function (h) { return !!(h.retos2 && h.retos2.noche) || !!Almacen.estado.secreto; } },
    cielo:  { t: 'La constelación', ef: 'El telescopio cuida la ciudad y sube el Cielo.', hay: function (h) { return !!(h.retos2 && h.retos2.cons); } }
  };
  /* el don de una zona (su misión y su secreto): una ayuda que se queda */
  var DON = { mina: 'La Tierra sube 5 puntos.', torre: 'Cada estrella que ganes regala además 1 🍎 al edificio que más la necesita.', cielo: 'Cada estrella que ganes te da un escudo contra un meteoro.' };
  function don(z) { return mision(z) && secreto(z); }
  function textoDon(z) { return DON[z] || 'En su juego tienes dos pistas por nivel, no una.'; }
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
  // la cuenta de una zona: { n: luces encendidas, de: 8 o 4, completa }
  function avance(z) { var e = A(z) ? A(z).estrellas : (aprende(z) ? 1 : 0), n = e + (mision(z) ? 1 : 0) + (reto(z) ? 1 : 0) + (secreto(z) ? 1 : 0), de = A(z) ? 8 : 4; return { n: n, de: de, completa: n >= de }; }
  var TOTAL = 60;
  function total() { return Object.keys(ZONAS).reduce(function (a, z) { return a + avance(z).n; }, 0); }
  // la zona que menos avanza: primero las obligatorias sin empezar. Solo cuando no hay nada urgente
  function atencion() {
    if (!Ciudad.creada() || !calma() || H().finales.bueno || H().observatorio >= 4 || (window.Problemas && Problemas.urgente())) return null; var L = Object.keys(ZONAS).filter(function (z) { return A(z) && (H().destruidos || []).indexOf(z) < 0 && !avance(z).completa; }), ob = L.filter(function (z) { return Almacen.IDS_OBLIGATORIAS.indexOf(z) >= 0 && !A(z).hecha; });
    return (ob.length ? ob : L).sort(function (a, b) { return Almacen.niveles(a) - Almacen.niveles(b) || avance(a).n - avance(b).n; })[0] || null;
  }
  // la misión de una zona se asoma cuando ya se conoce el lugar: nada se bloquea, solo llega a su tiempo
  function abierta(z) { if (!Ciudad.creada() || !MIS[ZONAS[z].m]) return false; if (A(z)) return A(z).estrellas >= 1 && (H().destruidos || []).indexOf(z) < 0; return Almacen.obligatoriasHechas() >= 3 || !!L().m[ZONAS[z].m]; }
  function calma() { var h = H(); return !(h.apoc && h.apoc.fase) && !(window.Mundo && Mundo.muerto()) && h.bomba !== 'descontrolada'; }

  /* ---------- la luz sobre el mapa ---------- */
  function mancha(z, a, k) { return 'radial-gradient(ellipse ' + (z[2] * k / AN * 100) + '% ' + (z[3] * k / AL * 100) + '% at ' + (z[0] / AN * 100) + '% ' + (z[1] / AL * 100) + '%, rgba(0,0,0,' + a + ') 42%, transparent 100%)'; }
  // máscara de la luz verdadera: crece con cada luz encendida (la usa ciudad.js)
  function mascara() {
    return Object.keys(ZONAS).filter(function (z) { return !desf || desf.ya[z]; }).map(function (z) { var a = avance(z), k = a.n / a.de; if (!a.n) return null; return mancha(ZONAS[z].luz, 0.4 + 0.6 * Math.sqrt(k), 0.82 + 0.46 * k); }).filter(Boolean);
  }
  // la falsa luz existe solo si se ve un cristal en la torre (y aguanta hasta que termina de caer)
  function conCristal() { var h = H(), hay = $('#ciudad').classList.contains('torre-lista') || h.corrupcion || (window.Torre && Torre.cayendo()); return Ciudad.creada() && !!hay && (!h.torreRota || Torre.cayendo()) && !h.finales.bueno && !(h.observatorio >= 4) && !(window.Mundo && Mundo.muerto()); }
  function pintar() {
    var c = $('#ciudad'); if (!c || !capa) return; var si = conCristal(); c.classList.toggle('falsa-luz', si); c.classList.toggle('luz-propia', Ciudad.creada() && !si);
    var at = atencion(), clave = Object.keys(ZONAS).map(function (z) { return avance(z).n; }).join() + abiertas() + calma() + Ciudad.creada() + at; if (clave === antes && btn && document.querySelectorAll('#escena .cartel .zona-av').length === document.querySelectorAll('#escena .ficha .cartel').length) return; antes = clave;
    Object.keys(ZONAS).forEach(function (z) {
      var a = avance(z), h = a.completa ? 'Completa' : '<b>' + a.n + '</b>/' + a.de, f = document.querySelector('#escena .ficha[data-id="' + z + '"] .cartel');
      if (f) { var q = f.querySelector('.zona-av'); if (!q) { q = crear('span', 'zona-av'); q.setAttribute('aria-hidden', 'true'); f.appendChild(q); } if (q.innerHTML !== h) q.innerHTML = h; f.classList.toggle('completa', a.completa); f.classList.toggle('atencion', z === at); }
      else if (ZONAS[z].c) { var s = sitios[z]; if (!s) { s = sitios[z] = en(crear('div', 'zl-cartel'), ZONAS[z].c[0], ZONAS[z].c[1]); s.dataset.z = z; capa.appendChild(s); } s.hidden = !Ciudad.creada(); s.innerHTML = '<b>' + ZONAS[z].n + '</b><span class="zona-av">' + h + '</span>'; s.classList.toggle('completa', a.completa); }
      var m = MIS[ZONAS[z].m], b = botones[z]; if (!m) return;
      if (!b) { b = botones[z] = en(crear('button', 'mision-boton', '<img alt="" src="assets/historia/' + m.img + '.webp"><span>' + m.que + '</span>'), ZONAS[z].b[0], ZONAS[z].b[1]); b.type = 'button'; b.dataset.z = z; b.addEventListener('click', function (e) { e.stopPropagation(); Sonidos.efecto('carga', cfg()); app.abrir(ZONAS[z].m); }); capa.appendChild(b); }
      b.hidden = !(abierta(z) && calma()); b.classList.toggle('hecha', mision(z)); b.setAttribute('aria-label', 'Misión de ' + ZONAS[z].n + ': ' + m.t + (mision(z) ? ' (cumplida)' : ''));
    });
    contador();
  }
  function abiertas() { return Object.keys(ZONAS).map(function (z) { return abierta(z) ? 1 : 0; }).join(''); }
  function contador() {
    if (!btn) { var ref = $('#saludBarra'); if (!ref) return; btn = crear('button', 'progreso-texto secretos finales-btn'); btn.id = 'textoLuces'; btn.type = 'button'; btn.addEventListener('click', libro); ref.parentNode.insertBefore(btn, ref); }
    btn.hidden = !Ciudad.creada(); var opc = total() - (window.Salud ? Salud.estrellas() : 0); btn.textContent = '✦ ' + opc + '/' + (TOTAL - 30); btn.title = 'Opcional: misiones, retos y secretos'; btn.setAttribute('aria-label', 'Opcional: ' + opc + ' de ' + (TOTAL - 30) + ' misiones, retos y secretos');
  }
  // el registro de luces es la primera pestaña del cuaderno (js/cuaderno.js)
  function libro() { if (window.Cuaderno) Cuaderno.abrir('zonas'); }

  /* ---------- encender una luz ---------- */
  function centro(z) { var l = ZONAS[z].luz; return [l[0], l[1]]; }
  function celebra(z, texto) {
    var p = centro(z), T = window.Torre && Torre.puntos(); Sonidos.efecto('final', cfg()); fx.onda(p[0], p[1], ZONAS[z].luz[2], 1.5, '#ffd98a', 5); fx.estallido(p[0], p[1], '#ffe3a0', 60); if (window.Ciudad) Ciudad.actualizar();
    if (don(z) && T) setTimeout(function () { fx.rayoGrueso(p[0], p[1], T.cx, T.cy + 150, '#ffd98a'); fx.onda(T.cx, T.cy + 150, 200, 1.4, '#ffd98a', 4); }, 900);
    var l = L(), nd = don(z) && !!l.r && !l.r['d_' + z]; if (nd) { l.r['d_' + z] = 1; Almacen.guardar(); } fx.melo(texto + (nd ? ' ' + ZONAS[z].n + ' te da su don. ' + textoDon(z) : (avance(z).completa ? ' ' + ZONAS[z].n + ' está completa.' : '')));
  }
  function marcar(s) { var l = L(); if (l.s[s]) return; l.s[s] = 1; Almacen.guardar(); var z = Object.keys(ZONAS).filter(function (k) { return ZONAS[k].s === s; })[0]; if (z) celebra(z, 'Encontraste un secreto de ' + ZONAS[z].n + '.'); }
  // lo llama la misión al terminar: el efecto se ve al volver al mapa
  function cumplir(id) { var l = L(), ya = !!l.m[id]; l.m[id] = 1; if (id === 'sello') H().sellada = true; Almacen.guardar(); if (window.Mina) Mina.pintar(); if (!ya) nueva = id; return MIS[id]; }
  function hay(id) { return !!L().m[id]; }

  /* ---------- la caída del cristal: qué estaba encendido de verdad ---------- */
  // primero se ve la ciudad a oscuras y qué sigue encendido; después (despues) llega el mensaje
  function revelar(despues) {
    var c = $('#ciudad'), Z = Object.keys(ZONAS).filter(function (z) { return avance(z).n > 0; }); antes = ''; pintar(); if (window.Ciudad) Ciudad.actualizar();
    if (!c || cfg().animaciones === false || window.__rapido) { if (despues) despues(); return; } c.classList.add('se-apaga'); if (despues) setTimeout(despues, Math.max(5400, 4200 + Z.length * 420)); setTimeout(function () { c.classList.remove('se-apaga'); }, 5200);
    Z.forEach(function (z, i) { setTimeout(function () { var p = centro(z); fx.onda(p[0], p[1], ZONAS[z].luz[2] * 0.8, 1.6, '#ffd98a', 4); Sonidos.efecto('moneda', cfg()); }, 3400 + i * 420); });
  }
  function textoCaida() { var n = total(); return n ? 'Le pidieron hasta romperlo. Parecía que lo iluminaba todo, pero ' + (n === 1 ? 'queda una luz encendida: la que encendiste tú.' : 'quedan ' + n + ' luces encendidas: las que encendiste tú.') : 'Le pidieron hasta romperlo, y no quedó ninguna luz: todas eran prestadas. Entra a un edificio y enciende la primera.'; }

  /* ---------- el final del equilibrio: la ciudad muestra lo que encendiste, zona por zona ----------
     El cristal ya se rompió: todo queda oscuro un momento y cada zona se enciende sola, con lo que hiciste allí. Después amanece. */
  var desf = null;
  function obras(z) { var t = tres(z), a = [], e = A(z) ? A(z).estrellas : 0; if (t[0] || e) a.push(e ? 'aprendiste (' + e + ' ★)' : 'aprendiste'); if (t[1]) a.push(MIS[ZONAS[z].m] ? MIS[ZONAS[z].m].t.toLowerCase() : (z === 'robot' ? 'sembraste' : 'reparaste los carros')); if (t[2]) a.push('un secreto'); if (reto(z)) a.push(RETO[z].t.toLowerCase()); return a.length ? a.join(' · ') : 'todavía guarda sus luces'; }
  function preparar() { if (!desf && cfg().animaciones !== false && !window.__rapido) desf = { ya: {} }; antes = ''; }
  function desfile(alFin) {
    if (!desf) { alFin(); return; } var Z = Object.keys(ZONAS), i = 0, T = window.Torre && Torre.puntos(), c = crear('div', 'desfile', '<b></b><span></span><small></small><button type="button">Saltar</button>'), tm = null; document.body.appendChild(c); $('#ciudad').classList.add('en-desfile'); Ciudad.actualizar();
    function acaba() { clearTimeout(tm); if (!desf) return; desf = null; antes = ''; c.remove(); $('#ciudad').classList.remove('en-desfile'); document.querySelectorAll('#escena .ficha.paso').forEach(function (e) { e.classList.remove('paso'); }); Ciudad.actualizar(); pintar(); fx.onda(672, 430, 1100, 2.4, '#fff6c0', 7); fx.lluvia(20); if (window.Aves) { Aves.bandada(); setTimeout(Aves.bandada, 2200); } Sonidos.efecto('melodia', cfg()); setTimeout(alFin, 4200); }
    function paso() {
      if (!desf) return; if (i >= Z.length) { var n = total(); c.className = 'desfile fin'; c.querySelector('b').textContent = n + (n >= TOTAL ? ' de ' + TOTAL + ' luces: la ciudad entera' : ' luces encendidas'); c.querySelector('span').innerHTML = ''; c.querySelector('small').textContent = 'Ninguna venía del cristal.'; Sonidos.efecto('final', cfg()); tm = setTimeout(acaba, 3400); return; }
      var z = Z[i++], p = centro(z), av = avance(z), n2 = av.n ? Math.max(1, Math.round(av.n / av.de * 3)) : 0; desf.ya[z] = 1; Ciudad.actualizar(); var fi = $('#escena .ficha[data-id="' + z + '"]'); if (fi) fi.classList.add('paso'); c.classList.remove('v'); void c.offsetWidth; c.classList.add('v'); c.querySelector('b').textContent = ZONAS[z].n; c.querySelector('span').className = 'zona-av' + (av.completa ? ' llena' : ''); c.querySelector('span').textContent = av.completa ? 'Completa' : av.n + '/' + av.de; c.querySelector('small').textContent = obras(z);
      if (n2) { fx.onda(p[0], p[1], ZONAS[z].luz[2], 1.6, '#ffd98a', 5); fx.estallido(p[0], p[1], '#ffe3a0', 16 + 16 * n2); if (T) fx.rayoGrueso(p[0], p[1], T.cx, T.cy + 150, '#ffd98a'); if (Sonidos.nota) Sonidos.nota([262, 294, 330, 349, 392, 440, 494, 524, 588][i - 1]); }
      tm = setTimeout(paso, 1700);
    }
    c.querySelector('button').addEventListener('click', acaba); paso();
  }

  /* ---------- secretos de Artes y Cultura: tocar lo que flota ---------- */
  var ESC = [262, 294, 330, 392, 440, 524];
  // cinco notas forman un acorde y las plantas crecen de golpe. El primer acorde es el secreto de Artes
  function nota(x, y) {
    var l = L(); l.notas = (l.notas || 0) + 1; Almacen.guardar(); var k = (l.notas - 1) % 5 + 1; Sonidos.nota ? Sonidos.nota(ESC[k]) : Sonidos.efecto('moneda', cfg()); fx.estallido(x, y, '#7ff5ff', 14); if (k < 5) return;
    if (window.Cosecha) Cosecha.acelerar(40); if (l.s.notas) { fx.melo('Cinco notas, un acorde: las plantas crecieron de golpe.'); return; } var c = $('#ciudad'); c.classList.add('luces-bailan'); setTimeout(function () { c.classList.remove('luces-bailan'); }, 7000); Sonidos.efecto('melodia', cfg()); marcar('notas');
  }
  // un farol alumbra lo que está escondido cerca: una hoja, algo bajo una lona, una semilla…
  var OCULTO = '.hoja-perdida, .carro-tapado, .cons-boton, .sem-dorada, .latido-boton, .mision-boton:not(.hecha):not([hidden])';
  function farol(x, y) {
    var l = L(); l.faroles = (l.faroles || 0) + 1; Almacen.guardar(); Sonidos.efecto('chispa', cfg()); fx.estallido(x, y, '#ffb45e', 22); fx.onda(x, y, 90, 1, '#ffb45e', 3);
    var cr = $('#ciudad').getBoundingClientRect(), m = null, md = 1e9; document.querySelectorAll(OCULTO).forEach(function (e) { var r = e.getBoundingClientRect(); if (!r.width) return; var px = (r.left + r.width / 2 - cr.left) / cr.width * AN, py = (r.top + r.height / 2 - cr.top) / cr.height * AL, d = Math.hypot(px - x, py - y) + (e.classList.contains('mision-boton') ? 500 : 0); if (d < md) { md = d; m = [px, py]; } });
    if (m) { fx.rayo(x, y, m[0], m[1], '#ffb45e'); senalar(m[0], m[1], 74, 6); } if (l.faroles >= 3 && !l.s.faroles) marcar('faroles'); else fx.melo(m ? 'La luz del farol cae sobre algo escondido.' : 'El farol no encuentra nada escondido por ahora.');
  }
  // un aro de luz sobre un lugar del mapa (el botón «Ir» del cuaderno, los faroles, los avisos)
  var aros = null;
  function senalar(x, y, w, seg, texto) {
    if (aros) aros.remove(); var a = aros = en(crear('div', 'aro-aqui', '<i></i><i></i>' + (texto ? '<span></span>' : '')), x, y); if (texto) a.lastChild.textContent = texto; a.setAttribute('aria-hidden', 'true'); a.style.width = pct(w || 90, AN); capa.appendChild(a);
    var s = $('#ciudadScroll'); if (s && s.scrollWidth > s.clientWidth + 4) s.scrollTo({ left: x / AN * s.scrollWidth - s.clientWidth / 2, behavior: 'smooth' }); setTimeout(function () { a.remove(); if (aros === a) aros = null; }, (seg || 5) * 1000);
  }

  function ave(x, y) { var l = L(); l.aves = (l.aves || 0) + 1; Almacen.guardar(); Sonidos.efecto('semilla', cfg()); fx.estallido(x, y, '#9dff8a', 18); if (window.Cosecha) Cosecha.acelerar(6); if (l.aves >= 3 && !l.s.aves) marcar('aves'); else fx.melo('El ave dejó caer semillas: las plantas crecen un poco.'); }

  var app = null;
  window.Luces = {
    ZONAS: ZONAS, MIS: MIS, MAPA: MAPA, EFECTO: EFECTO, RETO: RETO, TOTAL: TOTAL, avance: avance, atencion: atencion, senalar: senalar, mision: mision, secreto: secreto, textoDon: textoDon, mascara: mascara, tres: tres, cuantas: cuantas, total: total, abierta: abierta, cumplir: cumplir, hay: hay, revelar: revelar, textoCaida: textoCaida, nota: nota, farol: farol, ave: ave, reto: reto, don: don, preparar: preparar, desfile: desfile, desfilando: function () { return !!desf; },
    // con el don de un edificio (su misión y su secreto), en su juego hay dos pistas por nivel: lo usa marco.js
    perdona: function (id) { return !!(A(id) && don(id)); }, secretos: function () { var o = {}; Object.keys(ZONAS).forEach(function (z) { if (secreto(z)) o[ZONAS[z].s] = 1; }); return o; }, marcar: marcar, libro: libro, jugar: function (id) { app.abrir(id); }, conCristal: conCristal,
    info: function (id) { return MIS[id] ? { id: id, titulo: MIS[id].t, icono: '🧭', tipo: 'voluntaria', campo: '', bloom: '', inteligencia: 'Misión' } : null; },
    // la primera misión pendiente que ya se asomó (la guía la sugiere). Sellar la mina es una decisión: no se sugiere
    pendiente: function () { var z = Object.keys(ZONAS).filter(function (k) { return k !== 'mina' && abierta(k) && !mision(k); })[0]; return z ? { zona: ZONAS[z].n, t: MIS[ZONAS[z].m].t, que: MIS[ZONAS[z].m].que } : null; },
    paso: function () {
      var pa = $('#pantalla-algoritmos'); if (!pa || pa.hidden) return; pintar(); if (!Ciudad.creada()) return;
      var l = L(); if (!l.r) { l.r = {}; Object.keys(ZONAS).forEach(function (k) { if (reto(k)) l.r[k] = 1; if (don(k)) l.r['d_' + k] = 1; }); }
      if (!desf && !$('.bomba-ov, .ret-aviso')) { var nr = Object.keys(ZONAS).filter(function (k) { return reto(k) && !l.r[k]; })[0]; if (nr) { l.r[nr] = 1; Almacen.guardar(); celebra(nr, 'Reto de ' + ZONAS[nr].n + ' cumplido. ' + RETO[nr].ef); return; } }
      if (nueva && !$('.bomba-ov, .ret-aviso')) { var id = nueva, z = Object.keys(ZONAS).filter(function (k) { return ZONAS[k].m === id; })[0]; nueva = null; setTimeout(function () { celebra(z, 'Se encendió una luz. ' + MIS[id].efecto); }, 500); }
    },
    iniciar: function (a) {
      app = a; fx = Retos.fx; var c = $('#ciudad'); capa = crear('div'); capa.id = 'lucesCapa'; c.insertBefore(capa, $('#nodo'));
      falsa = crear('div'); falsa.id = 'ciuFalsa'; falsa.setAttribute('aria-hidden', 'true'); var luz = $('#ciuLuz'); luz.parentNode.insertBefore(falsa, luz);
      setInterval(this.paso, 700); pintar();
      // los dones de Torre y Cielo llegan al ganar una estrella
      var rg = Almacen.registrar; Almacen.registrar = function (id, r) { var res = rg.apply(this, arguments); if (r && r.aprobado && r.gano && A(id) && Ciudad.creada()) { if (don('cielo')) { H().escudo = Math.min(3, (H().escudo || 0) + 1); Almacen.guardar(); } if (don('torre') && window.Energia) { var d = Energia.falta(id); if (d) Energia.dar(d, 1, '🗼'); } } return res; };
    }
  };
})();
