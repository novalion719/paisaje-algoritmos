/* El cuaderno de la ciudad (📖): qué hacer, para qué, cuánto falta y cómo se enlaza todo.
   Arriba, siempre: cómo vas y la cadena (sembrar → cosechar → llevar → jugar → estrellas → ayudantes) con el eslabón de ahora y lo que la frena.
   Debajo, cuatro pestañas: Zonas, Ayudantes, Problemas e Historia. Solo lee el estado del juego: no cambia nada.
   «Ir» cierra y señala el lugar en el mapa; no abre ningún juego. */
(function () {
  'use strict';
  var IDS = ['piano', 'receta', 'robot', 'arbol', 'robots', 'libro'], ov = null, caja = null, pest = 'hoy', antes = null;
  var PEST = [['hoy', 'Hoy'], ['zonas', 'Zonas'], ['ayudantes', 'Ayudantes'], ['problemas', 'Problemas'], ['historia', 'Historia']];
  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  function est(id) { return Almacen.estado.actividades[id].estrellas; }
  function crear(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.innerHTML = x; return e; }
  function N(z) { return Luces.ZONAS[z].n; }
  function comida(id) { return window.Energia && Energia.comida ? Energia.comida(id) : 0; }
  function granero() { return window.Energia && Energia.granero ? Energia.granero() : 0; }
  function maduras() { return window.Cosecha && Cosecha.maduras ? Cosecha.maduras() : 0; }
  function pide(i) { return Almacen.niveles(i) < Almacen.NIVELES && !!(window.Energia && Energia.pide && Energia.pide(i, Almacen.siguiente(i))); }
  function enPie(id) { return (H().destruidos || []).indexOf(id) < 0; }
  function yLista(L) { return L.join(', ').replace(/, ([^,]*)$/, function (_, z) { return (/^(I|Hi)/.test(z) ? ' e ' : ' y ') + z; }); }

  /* ---------- la cadena: en qué eslabón estás ---------- */
  var CADENA = [['sembrar', '🌱', 'Sembrar'], ['cosechar', '🌽', 'Cosechar'], ['llevar', '🍎', 'Llevar comida'], ['jugar', '🧩', 'Jugar'], ['estrellas', '★', 'Ganar estrellas'], ['ayudantes', '🤖', 'Tener ayudantes']];
  function varios(L) { return L.length > 3 ? L.length + ' edificios' : yLista(L.map(N)); }
  function eslabon() {
    if (!Ciudad.creada()) return ['', 'Primero, la ciudad: tres cristales de la mina a la torre.']; var L = IDS.filter(function (i) { return enPie(i) && Almacen.niveles(i) < Almacen.NIVELES; }); var hb = IDS.filter(function (i) { return Energia.hambre(i); }); if (!L.length && !hb.length) return ['ayudantes', 'Los edificios están completos. Quedan misiones, retos y secretos.'];
    var libres = L.filter(function (i) { return !pide(i); }), hambre = hb, listos = L.filter(function (i) { return pide(i) && comida(i); });
    if (Salud.estrellas() < 1) return ['jugar', 'Entra a un edificio. Los tres primeros niveles de cada uno no gastan comida.']; if (listos.length) return ['jugar', varios(listos) + (listos.length > 1 ? ' tienen' : ' tiene') + ' comida para seguir.'];
    var ex = libres.length ? ' Mientras tanto, ' + N(libres[0]) + ' se puede jugar sin comida.' : ''; if (maduras()) return ['cosechar', 'Hay ' + maduras() + (maduras() > 1 ? ' plantas maduras' : ' planta madura') + ' en el campo.' + ex]; if (granero()) return ['llevar', 'Hay ' + granero() + ' 🍎 en el granero y ' + varios(hambre) + (hambre.length > 1 ? ' las esperan.' : ' las espera.') + ex];
    if (hambre.length && Cosecha.vivas()) return ['cosechar', 'Lo sembrado está creciendo.' + ex]; if (hambre.length) return ['sembrar', 'El campo está vacío y ' + varios(hambre) + (hambre.length > 1 ? ' necesitan' : ' necesita') + ' comida.' + ex]; return ['jugar', N(libres[0]) + ' se puede jugar sin comida: sigue por ahí.'];
  }
  /* la segunda cadena: qué hace la ciudad ante lo que cae. [icono, verbo, quién, funciona] */
  function cielo() {
    var D = window.Defensa, a = Saber.aportes, dr = window.Seres && Seres.nivel('robot') > 0, co = a('robot')[1].ya, ve = a('receta')[1].ya, ro = Saber.rep('morado'), n = D ? Math.floor(D.estudiados() / 3) : 0;
    return [['🔔', 'Avisar', a('piano')[1].ya ? 'la campana de Artes' : 'nadie todavía', a('piano')[1].ya], ['🚀', 'Detener', 'tú' + (dr && co ? ', los drones y los cohetes' : dr ? ' y los drones' : ''), true], ['🧱', 'Reparar', ve && ro ? 'los vecinos y la Reparadora' : ve ? 'los vecinos de Cultura' : ro ? 'la Reparadora' : 'nadie todavía', ve || ro], ['🔬', 'Estudiar', a('arbol')[1].ya ? 'Biología: ' + n + ' de 4' : 'nadie todavía', a('arbol')[1].ya], ['📡', 'Pedir ayuda', a('libro')[1].ya ? 'la radio de Lenguaje' : 'nadie todavía', a('libro')[1].ya]];
  }
  // lo que hoy hace más lenta la cadena
  function freno() { var L = ['cielo', 'fe', 'tierra', 'estudio'].map(function (k) { var m = Saber.medidor(k); m.k = k; return m; }).filter(function (m) { return m.frena; }); return L[0] || null; }

  /* ---------- cómo vas: palabras, no solo números ---------- */
  function palabra(k, L) { var i = 0; while (i < L.length - 1 && k >= L[i][0]) i++; return L[i][1]; }
  function lectura() {
    var Z = Object.keys(Luces.ZONAS), s = Z.filter(Luces.secreto).length, e = Salud.estrellas(), T = Salud.tierra(), C = Salud.cielo(), r = Problemas.resueltos().reduce(function (a, q) { return a + q.n; }, 0), ab = Problemas.activos().filter(function (q) { return q.u >= 1; }).length;
    return [
      ['Edificios', e >= 30 ? 'completos' : palabra(e, [[1, 'por empezar'], [7, 'primeros pasos'], [16, 'buen ritmo'], [30, 'muy avanzados'], [99, 'completos']]), e / 30, e + ' de 30 ★'],
      ['Secretos', palabra(s, [[1, 'ninguno todavía'], [4, 'buena vista'], [7, 'nada se te escapa'], [9, 'casi todos'], [99, 'todos hallados']]), s / 9, s + ' de 9'],
      ['Cuidado', palabra(Math.min(T, C), [[25, 'la ciudad te necesita'], [45, 'a medias'], [70, 'en buenas manos'], [101, 'ejemplar']]), Math.min(T, C) / 100, 'Tierra ' + T + ' · Cielo ' + C],
      ['Problemas', ab ? (r > ab ? 'los vas resolviendo' : (ab === 1 ? 'uno te espera' : ab + ' te esperan')) : (r ? 'todos resueltos' : 'ninguno'), ab ? r / (r + ab) : 1, r + ' resueltos']
    ];
  }

  /* ---------- Zonas ---------- */
  // qué da la próxima estrella
  var PROX = {
    piano: ['aparece su misión', 'salen las notas y una campana que avisa', 'se oye el latido, su reto', 'más notas', 'edificio completo'], receta: ['aparece su misión', 'salen los faroles y la brigada de vecinos', 'despensas más grandes', 'otro vecino en la brigada', 'edificio completo'],
    robot: ['más fuerza para la torre', 'sale un dron', 'las semillas llegan antes, y su reto', 'un lanzador de cohetes', 'edificio completo'], arbol: ['aparece su misión', 'vuelven las aves y abre el laboratorio', 'plantas más rápidas', 'cada planta da más comida', 'edificio completo'],
    robots: ['despierta el primer robot del Taller', 'el segundo robot, que construye el carro de reparto', 'despierta el tercero', 'los robots trabajan mejor', 'se construye el robot de Ética'], libro: ['aparece su misión', 'aviones, y otra pista en todos los juegos', 'una radio para hablar con los visitantes', 'más aviones', 'edificio completo']
  };
  var SEC = { notas: 'El acorde de las notas', faroles: 'La luz de los faroles', zanahoria: 'La cosecha gigante', aves: 'Las semillas de las aves', baile: 'El baile de los robots', hojas: 'Las cinco hojas', ojos: 'Alguien contestó en la mina', estrellita: 'La luz que el cristal guardaba', ovni: 'El visitante' };
  var PRIN = { mina: ['Los tres primeros cristales', 'Con ellos apareció la ciudad'], torre: ['Una estrella en Artes, Cultura e Ingeniería', 'La torre se repara'], cielo: ['Los tres viajeros del cielo', 'Una estrella fugaz, un ovni y un globo'] };
  function principal(z) {
    if (PRIN[z]) { var ya = Luces.tres(z)[0]; return '<b>' + (ya ? '✓ ' : '') + PRIN[z][0] + '</b><small>' + PRIN[z][1] + (ya ? '.' : z === 'cielo' ? ': cruzan de vez en cuando.' : '.') + '</small>'; }
    var a = Almacen.estado.actividades[z], n = Almacen.niveles(z), fin = n >= Almacen.NIVELES, pd = pide(z), c = comida(z), s = ''; for (var i = 0; i < 5; i++) s += i < a.estrellas ? '★' : '☆';
    return '<b><span class="cu-est">' + s + '</span> Nivel ' + n + ' de 15' + (pd ? ' · 🍎 ' + c + ' de ' + Energia.MAX : '') + '</b><small>' + (!enPie(z) ? 'En ruinas: los robots reparadores lo levantarán.' : fin ? 'Superaste todos sus niveles.' : (pd && !c ? '<em>Le falta comida: por ahora solo se practica.</em> ' : '') + 'Próxima estrella: ' + PROX[z][a.estrellas] + '.') + '</small><small class="cu-ap">Aporta: ' + Saber.aportes(z).map(function (q) { return '<span class="' + (q.ya ? 'si' : '') + '">' + (q.ya ? '✓ ' : '') + q.t + (q.ya ? '' : q.pide ? ' (' + q.pide + ' ★)' : ' (averiado)') + '</span>'; }).join(' · ') + '</small>';
  }
  function mision(z) {
    var m = Luces.ZONAS[z].m, d = Luces.MIS[m], q = Luces.MAPA[m], ya = Luces.mision(z), ver = ya || Luces.abierta(z) || (q && est(z) >= 1), img = d ? 'assets/historia/' + d.img + '.webp' : q.img;
    return '<img alt="" class="' + (ver ? '' : 'velada') + '" src="' + img + '"><div><b>' + (ya ? '✓ ' : '') + (d || q).t + '</b><small>' + (ya ? (d ? d.efecto : Luces.EFECTO[m]) : ver ? (d || q).que + '. ' + (d ? d.efecto : Luces.EFECTO[m]) : (Luces.ZONAS[z].c ? 'Aparece con una estrella en Artes, Cultura e Ingeniería.' : 'Aparece con la primera estrella.')) + '</small></div>';
  }
  function faltan(z) { var f = []; if (Luces.ZONAS[z].c) { if (!Luces.tres(z)[0]) f.push('lo principal'); } else if (est(z) < 5) f.push((5 - est(z)) + ' ★'); if (!Luces.mision(z)) f.push('misión'); if (!Luces.reto(z)) f.push('reto'); if (!Luces.secreto(z)) f.push('secreto'); return f; }
  function zonas() {
    return '<p class="cu-nota">Cada estrella, misión, reto y secreto enciende una luz. Llevas <b>' + Luces.total() + ' de ' + Luces.TOTAL + '</b>. Con la misión y el secreto de una zona recibes su don.</p><div class="cu-zonas"><div class="cu-cab" aria-hidden="true"><span>Zona</span><span>Principal</span><span>Misión</span><span>Reto y secreto</span><span></span></div>' + Object.keys(Luces.ZONAS).map(function (z) {
      var a = Luces.avance(z), r = Luces.reto(z), s = Luces.secreto(z), f = faltan(z);
      return '<div class="cu-z' + (a.completa ? ' completa' : '') + (z === Luces.atencion() ? ' aqui' : '') + '"><div class="cu-n"><b>' + N(z) + '</b><span class="zona-av">' + (a.completa ? 'Completa' : '<b>' + a.n + '</b>/' + a.de) + '</span><small>' + (f.length ? 'Falta: ' + yLista(f) + '.' : 'No falta nada.') + '</small></div><div class="cu-p">' + principal(z) + '</div><div class="cu-m">' + mision(z) + '</div><div class="cu-r"><span class="' + (r ? 'si' : '') + '" title="' + (r ? Luces.RETO[z].ef : '') + '"><i>Reto</i>' + (r ? '✓ ' + Luces.RETO[z].t : 'por descubrir') + '</span><span class="' + (s ? 'si' : '') + '"><i>Secreto</i>' + (s ? '✓ ' + SEC[Luces.ZONAS[z].s] : 'por descubrir') + '</span>' + (Luces.don(z) ? '<span class="don"><i>Don</i>' + Luces.textoDon(z) + '</span>' : '') + '</div><button type="button" class="cu-ir" data-ir="' + z + '" aria-label="Ver ' + N(z) + ' en el mapa">Ir</button></div>';
    }).join('') + '</div>';
  }

  /* ---------- Ayudantes, por eslabón ---------- */
  function nivel(id) { return window.Seres ? Seres.nivel(id) : 0; }
  function rep(id) { return ((H().taller || {}).rep || []).indexOf(id) >= 0; }
  function A(ic, n, que, ya, como) { return { ic: ic, n: n, que: que, ya: ya, como: como }; }
  function img(p) { return '<img alt="" src="assets/ciudad/' + p + '.webp">'; }
  function coche(p) { return '<span class="cu-coche" style="background-image:url(assets/ciudad/' + p + '.webp)"></span>'; }
  function grupos() {
    var h = H(), an = h.ancestral || {}, ab = !!(h.taller && h.taller.abierto); return [
      ['Siembran y hacen crecer', [
        A(img('caja'), 'Caja de semillas', 'Se lleva al campo y se sacude. Cada semilla puede ser comida, y sube la Tierra.', est('robot') > 0 || Almacen.hechas() >= 2 || Almacen.estado.retos.siembra, 'Llega cuando la ciudad empieza a aprender.'),
        A('<img alt="" src="assets/ciudad/maquina-naranja-foto.webp">', 'Sembradora', 'Lleva la caja al campo y siembra sin perder ninguna semilla.', rep('naranja'), 'Se construye en el Taller con una pieza de Ingeniería.'),
        A('🕊️', 'Aves', 'Dejan caer semillas: las plantas crecen.', nivel('arbol') > 0, 'Vuelven cuando Biología tiene luz suficiente.'),
        A('🎵', 'Notas', 'Cinco tocadas forman un acorde y el campo crece de golpe.', nivel('piano') > 0, 'Se escapan de Artes cuando alguien practica.'),
        A('<img alt="" src="assets/ciudad/maquina-verde-foto.webp">', 'Cisterna', 'Riega el campo y devuelve el verde a la tierra quemada.', rep('verde'), 'Se construye en el Taller con una pieza de Biología.'),
        A(img('majestuoso-1'), 'Árboles majestuosos', 'Dan fruta dorada, que se comparte: 1 🍎 para cada edificio y fuerza para la torre.', (an.arboles || []).length > 0, 'Nacen de una semilla que solo despierta en tierra cuidada.')]],
      ['Cosechan', [
        A('✋', 'Tus manos', 'Toca una planta madura: su fruta va al granero.', true, ''),
        A('<span class="cu-coche cu-rob" style="background-image:url(assets/ciudad/robot-blanco.webp)"></span>', 'Robots de cosecha', 'Recogen lo maduro y llenan el granero.', ((h.taller || {}).hechas || []).length >= 2, 'Salen cuando hay dos máquinas construidas.')]],
      ['Llevan', [
        A(coche('carro-frutas'), 'Carro de reparto', 'Lleva la comida del granero a los seis edificios y a la torre. Toca el granero para llamarlo.', est('robots') >= 2, 'Lo construye el segundo robot del Taller.'),
        A(coche('coche-dorado'), 'Carro de los fundadores', 'El que más lleva: hasta 3 🍎 por edificio, varios por viaje.', !!(h.retos2 || {}).dorado, 'Duerme bajo una lona, cerca de los cultivos.'),
        A('🛸', 'Drones', 'Tócalos: llevan 2 🍎 del granero. También desvían meteoros.', nivel('robot') > 0, 'Ingeniería los suelta cuando gana altura.'),
        A('✈️', 'Aviones de papel', 'Llevan 1 🍎; si los atrapas, 2, y un mensaje.', nivel('libro') > 0, 'Lenguaje los dobla cuando tiene algo que contar.')]],
      ['Cuidan', [
        A('🔔', 'Campana de Artes', 'Avisa: si suena a tiempo, el edificio golpeado no pierde nada.', Saber.aportes('piano')[1].ya, 'Alguien tiene que aprender a escuchar primero.'),
        A('🚀', 'Lanzador de Ingeniería', 'Destruye meteoros en el aire.', Saber.aportes('robot')[1].ya, 'Ingeniería lo levanta cuando domina casi todo su oficio.'),
        A('<span class="cu-coche cu-rob" style="background-image:url(assets/ciudad/vecino.webp)"></span>', 'Brigada de vecinos', 'Tapa los agujeros y limpia el campo.', Saber.aportes('receta')[1].ya, 'Salen a la calle cuando Cultura los reúne.'),
        A('🔬', 'Laboratorio de Biología', 'Cada tres fragmentos de meteoro, un descubrimiento.', Saber.aportes('arbol')[1].ya, 'Abre cuando Biología aprende a mirar de cerca.'),
        A('📡', 'Radio de Lenguaje', 'Los visitantes ayudan a cambio de un cristal o de comida.', Saber.aportes('libro')[1].ya, 'Hace falta entender otro idioma.'),
        A('<img alt="" src="assets/ciudad/maquina-azul-foto.webp">', 'Cañón sonoro', 'Tócalo cuando un meteoro pase cerca: lo destruye, aunque sea veloz.', rep('azul'), 'Se construye en el Taller con una pieza de Artes.'),
        A('<img alt="" src="assets/ciudad/maquina-rojo-foto.webp">', 'Exploradora', 'Lleva fragmentos de meteoro al laboratorio y toma notas.', rep('rojo'), 'Se construye en el Taller con una pieza de Lenguaje.'),
        A('<img alt="" src="assets/ciudad/maquina-morado-foto.webp">', 'Reparadora', 'Devuelve niveles perdidos, tapa agujeros y levanta la torre.', rep('morado'), 'Se construye en el Taller con una pieza de Cultura.'),
        A('<span class="cu-coche cu-rob" style="background-image:url(assets/ciudad/robot-azul.webp)"></span>', 'Robots del Taller', 'Construyen máquinas con las piezas. Encendidos: ' + Math.min(3, est('robots')) + ' de 3.', est('robots') > 0, 'Uno despierta con cada estrella de Ética.'),
        A(img('farol-ambar'), 'Faroles', 'Tocar uno señala algo escondido.', nivel('receta') > 0, 'Suben desde Cultura cuando hay qué celebrar.'),
        A('<span class="cu-coche cu-rob" style="background-image:url(assets/ciudad/robot-etica.webp)"></span>', 'Robot de Ética', 'Desarma bombas, levanta edificios y arregla máquinas.', h.etica === 'listo', 'Lo construyen quienes terminan de aprender para qué se usan las máquinas.'),
        A(img('observatorio'), 'Observatorio', 'Vigila el cielo y desvía todos los meteoros.', h.observatorio >= 4, 'Se levanta cuando toda la ciudad está cuidada a la vez.')]]
    ];
  }
  function descubrimientos() {
    var D = window.Defensa; if (!D) return ''; var n = D.estudiados(), k = Math.floor(n / 3); return '<h3>Descubrimientos del laboratorio <small>' + k + ' de ' + D.DESC.length + '</small></h3><div class="cu-ays">' + D.DESC.map(function (q, i) { var v = i < k; return '<div class="cu-ay' + (v ? ' ya' : '') + '"><i>🔬</i><div><b>' + (v ? q[0] : 'Por descubrir') + '</b><span>' + (v ? q[1] : (i === k ? 'Fragmentos estudiados: ' + n % 3 + ' de 3.' : '')) + '</span></div></div>'; }).join('') + '</div>';
  }
  function ayudantes() {
    var L = Ciudad.creada() ? grupos() : []; if (!L.length) return '<p class="cu-nota">Todavía no hay ayudantes: primero tiene que aparecer la ciudad.</p>';
    var t = 0, y = 0; L.forEach(function (g) { g[1].forEach(function (a) { t++; if (a.ya) y++; }); });
    return '<p class="cu-nota">Al comienzo todo se hace a mano. Con cada ayudante, la ciudad trabaja más sola. Tienes <b>' + y + ' de ' + t + '</b>.</p>' + L.map(function (g) { return '<h3>' + g[0] + ' <small>' + g[1].filter(function (a) { return a.ya; }).length + ' de ' + g[1].length + '</small></h3><div class="cu-ays">' + g[1].map(function (a) { return '<div class="cu-ay' + (a.ya ? ' ya' : '') + '"><i>' + a.ic + '</i><div><b>' + a.n + '</b><span>' + a.que + '</span>' + (a.ya ? '' : '<em>' + a.como + '</em>') + '</div></div>'; }).join('') + '</div>'; }).join('') + descubrimientos();
  }

  /* ---------- Problemas ---------- */
  function problemas() {
    var L = Problemas.activos(), R = Problemas.resueltos();
    return '<p class="cu-nota">La señal <i class="rombo"><b>!</b></i> en el mapa significa siempre lo mismo: aquí pasa algo que puedes resolver.</p>' + (L.length ? L.map(function (q) { return '<div class="cu-pr u' + q.u + '"><i>' + q.ic + '</i><div><b>' + q.t + '</b><span>' + q.por + '</span><ol>' + q.pistas.map(function (p) { return '<li>' + p + '</li>'; }).join('') + '</ol></div><div class="cu-bot">' + (q.queda ? '<button type="button" data-otra="' + q.id + '">Otra pista</button>' : '') + (q.donde ? '<button type="button" data-lugar="' + Math.round(q.donde.x) + ',' + Math.round(q.donde.y) + '">Ir</button>' : '') + '</div></div>'; }).join('') : '<p class="cu-vacio">Nada necesita atención ahora mismo.</p>') +
      (R.length ? '<h3>Ya resueltos</h3><ul class="cu-res">' + R.map(function (q) { return '<li>✓ ' + q.t + (q.n > 1 ? ' <small>(' + q.n + ' veces)</small>' : '') + '</li>'; }).join('') + '</ul>' : '');
  }

  /* ---------- Historia ---------- */
  var FIN = [['equilibrio', 'El equilibrio', 'luna', 'Hay una ciudad que no dependió de nada.'], ['semilla', 'La semilla', 'brote', 'Lo más peligroso también guardaba vida.'], ['constructores', 'Los constructores despiertan', 'robot', 'Alguien se detuvo a preguntar para qué.'], ['nunca', 'Nunca más', 'simbolo', 'Una herida se convirtió en promesa.'], ['fe', 'La fe ciega', 'cristal', 'Todos miraban la misma luz.'], ['ceniza', 'La ceniza', 'ini_ceniza', 'Nadie preguntó a tiempo.']];
  function camino() {
    var h = H(), T = Salud.tierra(), C = Salud.cielo(), m = h.mina || {}; if (h.observatorio >= 4 || h.finales.bueno) return ['La ciudad se sostiene sola.', 'La luz no venía del cristal: venía de lo que aprendiste y cuidaste.']; if (!Ciudad.creada()) return ['La historia empieza en una plaza vacía.', 'Dicen que sin cristal no hay ciudad. Nadie lo ha comprobado.'];
    if (h.bomba === 'cargada' || h.bomba === 'descontrolada' || (m.avisos || 0) >= 2 && !h.sellada && !m.agotada) return ['Vas por el camino de quien cava sin preguntar para qué.', 'Los fundadores también creyeron que siempre habría un poco más.']; if (h.corrupcion || (h.grietas || 0) >= 2 || Salud.fe() >= 45) return ['Vas por el camino de quien espera un milagro.', 'El cristal da rápido y cobra despacio.'];
    if (h.nunca) return ['Vas por el camino de quien repara.', 'Lo que se rompió no se olvida: se cuida distinto.']; if (Salud.estrellas() >= 8 && T >= 40 && C >= 40) return ['Vas por el camino de quien cuida.', 'La tierra, el cielo y lo aprendido crecen a la vez.']; if (Salud.estrellas() >= 6) return ['Vas por el camino de quien aprende.', T < 40 ? 'La tierra también pide manos.' : 'El cielo también pide ojos.']; return ['El camino todavía no está decidido.', 'Lo que hagas más veces será el camino.'];
  }
  function historia() {
    var f = Almacen.estado.finalesVistos || {}, c = camino(), n = FIN.filter(function (q) { return f[q[0]]; }).length;
    return '<div class="cu-camino"><b>' + c[0] + '</b><span>' + c[1] + '</span></div><h3>Finales <small>' + n + ' de 6</small></h3><div class="cu-fin">' + FIN.map(function (q) { var v = f[q[0]]; return '<figure class="' + (v ? 'v' : '') + '"><img alt="" src="assets/historia/' + q[2] + '.webp"><figcaption><b>' + (v ? q[1] : 'Sin descubrir') + '</b><span>' + (v ? q[3] : '') + '</span></figcaption></figure>'; }).join('') + '</div><p class="cu-nota">Ningún final cierra el juego. Cada camino lleva a uno distinto.</p><div class="cu-bot centro"><button type="button" data-diario="1">Diario de finales</button></div>';
  }

  /* ---------- la ventana ---------- */
  var HACE = { hoy: hoy, zonas: zonas, ayudantes: ayudantes, problemas: problemas, historia: historia };
  function cabecera() {
    var e = eslabon(), f = Ciudad.creada() ? freno() : null, k = CADENA.map(function (c) { return c[0]; }).indexOf(e[0]);
    return '<div class="cu-cadena">' + CADENA.map(function (c, i) { return (i ? '<u aria-hidden="true"></u>' : '') + '<span class="' + (i === k ? 'va' : '') + '"' + (i === k ? ' aria-current="step"' : '') + '><i>' + c[1] + '</i>' + c[2] + '</span>'; }).join('') + '</div><p class="cu-ahora"><b>Ahora:</b> ' + e[1] + (f ? ' <span class="freno">Hoy le falta: ' + { cielo: 'el Cielo', fe: 'el Éter', tierra: 'la Tierra', estudio: 'el Estudio' }[f.k] + '.</span>' : '') + '</p>';
  }
  // hoy: la cadena del cielo, cómo vas y qué está haciendo cada medidor
  // cómo se juega, en cinco líneas: es también lo que abre el botón «?» del mapa
  var COMO = [['🏛️', 'Entra a un edificio y juega: <b>3 niveles son 1 estrella</b>.'], ['🍎', 'Desde el nivel 4 hace falta comida: <b>siembra, cosecha y llévala</b>.'], ['🧭', 'Las <b>imágenes redondas</b> son misiones. Cada una cambia algo para siempre.'], ['👆', 'Lo que <b>brilla o se mueve</b> responde si lo tocas.'], ['<span class="senal-m"><i class="rombo"><b>!</b></i></span>', 'Un <b>rombo</b> avisa de un problema. Tócalo y tendrás una pista.']];
  function hoy() {
    return '<h3>Cómo se juega</h3><div class="cu-como">' + COMO.map(function (c) { return '<p><i>' + c[0] + '</i><span>' + c[1] + '</span></p>'; }).join('') + '</div>' + (Ciudad.creada() ? '<h3>Cómo está la ciudad</h3><div class="cu-cielo"><b>Ante lo que cae:</b>' + cielo().map(function (c) { return '<span class="' + (c[3] ? 'si' : '') + '"><i>' + c[0] + '</i><b>' + c[1] + '</b><small>' + c[2] + '</small></span>'; }).join('<u aria-hidden="true"></u>') + '</div><div class="cu-vas">' + lectura().map(function (q) { return '<span title="' + q[3] + '"><small>' + q[0] + '</small><b>' + q[1] + '</b><u><i style="width:' + Math.round(Math.max(0.04, Math.min(1, q[2])) * 100) + '%"></i></u></span>'; }).join('') + '</div><div class="cu-med">' + ['tierra', 'cielo', 'estudio', 'fe'].map(function (m) { var d = Saber.medidor(m); return '<span class="' + (d.frena ? 'mal' : '') + '"><b>' + d.n + ' ' + d.v + ':</b> ' + d.ef + '.</span>'; }).join('') + '</div>' : '<p class="cu-nota">Primero tiene que aparecer la ciudad.</p>');
  }
  function pintar() {
    if (!caja) return; caja.querySelector('.cu-top').innerHTML = cabecera(); caja.querySelectorAll('[role=tab]').forEach(function (b) { var si = b.dataset.t === pest; b.setAttribute('aria-selected', String(si)); b.tabIndex = si ? 0 : -1; if (b.dataset.t === 'problemas') { var n = Problemas.activos().length; b.textContent = 'Problemas' + (n ? ' (' + n + ')' : ''); } }); var c = caja.querySelector('.cu-cuerpo'); c.innerHTML = HACE[pest](); c.setAttribute('aria-label', pest);
  }
  function abrir(p) {
    if (ov) { if (p) pest = p; pintar(); return; } if (window.Saber && Saber.tapado() || !Saber.enMapa()) return; if (p) pest = p; antes = document.activeElement; Saber.quitar();
    ov = crear('div', 'bomba-ov cuaderno'); caja = crear('div', 'cu-caja', '<div class="cu-tit"><h2>El cuaderno de la ciudad</h2><button type="button" class="cu-x">Volver al mapa ✕</button></div><div class="cu-rollo"><div class="cu-top"></div><div class="cu-tabs" role="tablist">' + PEST.map(function (t) { return '<button type="button" role="tab" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div><div class="cu-cuerpo" role="tabpanel"></div></div>');
    caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true'); caja.setAttribute('aria-label', 'El cuaderno de la ciudad'); ov.appendChild(caja); document.body.appendChild(ov); pintar(); caja.querySelector('.cu-x').focus(); Sonidos.efecto('chispa', Almacen.estado.config);
    ov.addEventListener('click', clic); document.addEventListener('keydown', tecla, true);
  }
  function cerrar() { if (!ov) return; ov.remove(); ov = caja = null; document.removeEventListener('keydown', tecla, true); if (antes && antes.isConnected) antes.focus({ preventScroll: true }); }
  function clic(e) {
    if (e.target === ov) { cerrar(); return; } var b = e.target.closest('button'); if (!b) return; if (b.classList.contains('cu-x')) cerrar(); else if (b.dataset.t) { pest = b.dataset.t; pintar(); caja.querySelector('[data-t="' + pest + '"]').focus({ preventScroll: true }); } else if (b.dataset.ir) ir(b.dataset.ir); else if (b.dataset.lugar) { var p = b.dataset.lugar.split(','); cerrar(); Luces.senalar(+p[0], +p[1], 90, 6, 'Aquí'); } else if (b.dataset.otra) { Problemas.otra(b.dataset.otra); pintar(); } else if (b.dataset.diario) { cerrar(); var d = $('#textoFinales'); if (d) d.click(); }
  }
  function tecla(e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrar(); return; } var t = document.activeElement; if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && t && t.dataset && t.dataset.t) { var i = PEST.map(function (q) { return q[0]; }).indexOf(pest); pest = PEST[(i + (e.key === 'ArrowRight' ? 1 : PEST.length - 1)) % PEST.length][0]; pintar(); caja.querySelector('[data-t="' + pest + '"]').focus(); return; }
    if (e.key !== 'Tab') return; var L = Array.prototype.filter.call(caja.querySelectorAll('button'), function (b) { return b.tabIndex >= 0; }), u = L[L.length - 1]; if (e.shiftKey && t === L[0]) { e.preventDefault(); u.focus(); } else if (!e.shiftKey && t === u) { e.preventDefault(); L[0].focus(); }
  }
  // señala en el mapa lo que falta en esa zona: el edificio, o su misión si ya tiene las 5 estrellas
  function ir(z) {
    cerrar(); var Z = Luces.ZONAS[z], b = Z.b && document.querySelector('#lucesCapa .mision-boton[data-z="' + z + '"]'), e = Carros.EDIF()[z]; if (b && !b.hidden && !Luces.mision(z) && (!e || est(z) >= 5)) { Luces.senalar(Z.b[0], Z.b[1], 100, 6, N(z) + ': su misión'); return; }
    if (e) Luces.senalar(e.cx, e.cy - e.w * 0.12, e.w * 1.1, 6, N(z)); else if (z === 'mina') Luces.senalar(890, 150, 170, 6, N(z)); else if (z === 'torre') Luces.senalar(672, 380, 240, 6, N(z)); else Luces.senalar(620, 96, 190, 6, 'Mira hacia arriba');
  }
  window.Cuaderno = {
    abrir: abrir, cerrar: cerrar, abierto: function () { return !!ov; }, ir: ir, eslabon: eslabon, lectura: lectura, camino: camino,
    iniciar: function () { var c = $('.algo-botones'); if (!c || $('#algoLibro')) return; var b = crear('button', 'redondo naranja', '📖'); b.type = 'button'; b.id = 'algoLibro'; b.title = 'El cuaderno de la ciudad'; b.setAttribute('aria-label', 'Abrir el cuaderno de la ciudad'); b.addEventListener('click', function () { abrir(); }); c.appendChild(b); }
  };
})();
