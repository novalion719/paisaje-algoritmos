/* Salud de la ciudad: cuatro medidores siempre visibles y un "¿qué hago ahora?" con un solo objetivo.
   🌱 Tierra  = plantas vivas del campo / capacidad.
   🌌 Cielo   = vigilancia del cielo (+ al desviar meteoros o recoger estrellas fugaces, − si cae un meteoro).
   📖 Estudio = estrellas de Biología, Ingeniería, Ética y Lenguaje.
   🔮 Fe ciega = tradición (Artes y Cultura) sin estudio, más fallos recientes: es lo que carga la torre. */
(function () {
  'use strict';
  var NOMBRES = { tierra: ['🌱', 'Tierra', 'Plantas vivas del campo. De aquí sale la comida que necesitan los edificios.'], cielo: ['🌌', 'Cielo', 'El clima. Baja solo si nadie mira hacia arriba. Sube al unir constelaciones y al detener meteoros.'], estudio: ['📖', 'Estudio', 'Lo aprendido y lo que se sigue pensando: cada edificio con comida produce conocimiento.'], torre: ['🏛️', 'Torre', 'La esperanza de todo el pueblo. Dañada, todo se gasta más rápido.'], fe: ['🔮', 'Éter', 'La energía inmaterial de la torre. Sube cuando se repite la tradición (Artes y Cultura) sin estudiar, con los fallos y si se descuidan la Tierra y el Cielo. Cuidarlos lo baja.'] };
  var ESTUDIO = ['arbol', 'robot', 'robots', 'libro'], TRADICION = ['piano', 'receta'];
  var tDes = 0, tOlv = 0, tSuelo = 0, capaClima = null;
  var barra = null, guia = null, t = 0, ultFallo = 0, dañoT = 0, haloEl = null;
  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  function est(id) { return Almacen.estado.actividades[id].estrellas; }
  function prom(ids) { var s = 0; ids.forEach(function (i) { s += est(i); }); return s / ids.length; }
  function acota(v) { return Math.max(0, Math.min(100, Math.round(v))); }

  function ponHalo(x, y, w) {
    var cap = $('#retosCapa'); if (!cap) return;
    if (!haloEl) { haloEl = document.createElement('div'); haloEl.className = 'halo-destino'; haloEl.setAttribute('aria-hidden', 'true'); cap.appendChild(haloEl); }
    haloEl.hidden = false; haloEl.style.left = (x / 1344 * 100) + '%'; haloEl.style.top = (y / 756 * 100) + '%'; haloEl.style.width = (w / 1344 * 100) + '%';
  }
  var S = window.Salud = {
    // un aro en el lugar al que hay que llevar lo que se acaba de tocar
    senala: function (x, y, w) { if (window.Luces && Luces.senalar) Luces.senalar(x, y, w || 110, 5); },
    tierra: function () { return window.Cosecha ? acota(Cosecha.vivas() / Cosecha.capacidad * 50 + (H().suelo || 0) + Math.min(15, 3 * (H().premios || 0)) + (window.Ancestral ? Ancestral.bono() : 0) + (H().sellada ? 10 : 0) + (window.Luces && Luces.don('mina') ? 5 : 0)) : 0; },
    cielo: function () { var h = H(); return acota(h.observatorio >= 4 ? 100 : (h.cieloVal === undefined ? 50 : h.cieloVal)); },
    estudio: function () { var pr = window.Energia ? Energia.producen() : 0; return acota(prom(ESTUDIO) * 12 + pr * 6.7 + Math.min(10, (H().mejoras || 0) * 0.2)); },   // + lo que arreglan los robots del taller
    tradicion: function () { return acota(prom(TRADICION) * 20); },
    fallos: function () { return H().fallos || 0; },
    // fe ciega: 20 + 15 × (estrellas de tradición − las dos mejores de estudio) + 4 × fallos recientes
    // (dos mejores y no el promedio de las cuatro: empezar por las tres obligatorias no es abandonar el estudio)
    mejorEstudio: function () { var v = ESTUDIO.map(est).sort(function (a, b) { return b - a; }); return (v[0] + v[1]) / 2; },
    // + el descuido de la Tierra y el Cielo (−15 a +15), que cambia despacio: ver cuidado()
    // las tres primeras estrellas de Artes y Cultura son el comienzo, no un abandono: solas no pasan de 50. Seguir subiéndolas sin estudiar, sí
    fe: function () { var t = prom(TRADICION), b = 20 + 15 * (t - S.mejorEstudio()); return acota((t <= 3 ? Math.min(50, b) : b) + 4 * S.fallos() + Math.round(H().descuido || 0)); },
    /* Qué hace cada medidor en la ciudad:
       Tierra → cuánta comida puede dar el campo · Cielo → el clima (llueve, nubes o ceniza) · Estudio → qué tan hábiles son los ayudantes
       Éter → la gente espera milagros en vez de trabajar: los ayudantes van más lento y el cristal se vuelve inestable. */
    clima: function () { var c = S.cielo(); return c >= 70 ? 'lluvia' : (c < 40 ? 'ceniza' : 'nubes'); },
    destreza: function () { return Math.round((0.7 + S.estudio() / 100 * 0.8) * (window.Defensa && Defensa.sabe(3) ? 1.15 : 1) * (S.fe() >= 60 ? 0.5 : (S.fe() >= 45 ? 0.75 : 1)) * 100) / 100; },
    // el Cielo se olvida solo: 1 cada 20 s (cada 12 s si pasa de 70). Resolver una constelación lo detiene 90 s; el Observatorio, para siempre
    // cosechar a tiempo abona el suelo (hasta 50); si nadie trabaja el campo, se va gastando
    abona: function () { var h = H(); h.suelo = Math.min(50, (h.suelo || 0) + 8); }, gasta: function () { var h = H(); if ((h.suelo || 0) > 0 && (tSuelo += Esperanza.gasto()) >= 10) { tSuelo = 0; h.suelo--; } },
    olvido: function (dt) { var h = H(), c = h.cieloVal === undefined ? 50 : h.cieloVal; if (h.observatorio >= 4 || h.finales.bueno || Almacen.hechas() < 2 || c <= 15) return; if (h.cons && h.cons.calma > 0) { h.cons.calma -= dt; return; } tOlv += dt * Esperanza.gasto(); if (tOlv >= (c > 70 ? 12 : 20)) { tOlv = 0; h.cieloVal = c - 1; } },
    pintarClima: function () { var c = document.querySelector('#ciudad'); if (!c) return; var k = window.Ciudad && Ciudad.creada() ? S.clima() : ''; ['lluvia', 'nubes', 'ceniza'].forEach(function (q) { c.classList.toggle('clima-' + q, q === k); }); c.classList.toggle('eter-alto', !!k && S.fe() >= 45 && !(H().observatorio >= 4 || H().finales.bueno)); if (!capaClima) { capaClima = document.createElement('div'); capaClima.id = 'climaCampo'; capaClima.setAttribute('aria-hidden', 'true'); capaClima.innerHTML = '<i></i><i></i>'; var ref = document.querySelector('#seresCapa') || document.querySelector('#carrosCapa'); if (ref) ref.parentNode.insertBefore(capaClima, ref); } },
    // cada segundo: olvidar el Cielo pesa un poco más que olvidar la Tierra (así perdieron su ciudad los fundadores). Empieza tras 3 actividades
    cuidado: function (dt) { var h = H(); if (Almacen.hechas() < 3) return; var T = S.tierra(), C = S.cielo(), d = (T < 25 ? 0.04 : (T >= 50 ? -0.06 : 0)) + (C < 40 ? 0.07 : (C >= 60 ? -0.06 : 0)); h.descuido = Math.max(-15, Math.min(25, (h.descuido || 0) + d * dt)); },
    masFallos: function (n) { var h = H(); h.fallos = Math.min(10, (h.fallos || 0) + n); Almacen.guardar(); S.actualizar(); },
    // robot de Ética: despierta con 5 estrellas en Ética y desactiva las bombas atómicas de los robots corruptos (y la de la mina si se descontrola)
    desactivadorListo: function () { return est('robots') >= 5 || H().etica === 'listo'; },
    probDesactivar: function () { return Math.min(95, Math.round(40 + S.estrellas() / 30 * 30 + S.tierra() * 0.15 + S.cielo() * 0.15)); },
    // combinaciones de edificios a 5 estrellas: cada una se descubre una sola vez
    combos: function () {
      var h = H(); h.combos = h.combos || {};
      if (document.querySelector('.ret-aviso, .bomba-ov, .apoc-fin') || !window.Retos) return;
      var fx = Retos.fx;
      if (S.desactivadorListo() && !h.combos.desact) { h.combos.desact = true; Almacen.guardar(); fx.aviso({ icono: '<img class="foto-etica" alt="" src="assets/ciudad/robot-etica-accion.webp">', titulo: 'Despertó el robot de Ética', texto: 'Sabe desarmar bombas. Mientras más cuides la ciudad, mejor le irá.' }); return; }
      if (est('arbol') >= 5 && est('receta') >= 5 && !h.combos.festival) {
        h.combos.festival = true; Almacen.guardar();
        fx.aviso({ icono: '🎉', titulo: 'Festival de la cosecha', texto: 'Biología y Cultura hicieron una fiesta. Desde hoy las plantas crecen el doble de rápido.' });
        var n = 0, iv = setInterval(function () { if (window.Carros && Carros.cosechaFiesta) Carros.cosechaFiesta(); if (++n > 24) clearInterval(iv); }, 320); return;
      }
      if (est('piano') >= 5 && est('libro') >= 5 && !h.combos.pagina) {
        h.combos.pagina = true; Almacen.guardar();
        if (window.Hojas) Hojas.brillar(); fx.aviso({ icono: '📜', titulo: '¡Las hojas perdidas brillan!', texto: 'Artes y Lenguaje te ayudan: ahora las hojas escondidas se ven más fácil.' });
      }
    },
    // introducción de 3 viñetas, solo la primera vez que se entra a la ciudad
    intro: function () {
      var v = Almacen.estado.vistas; if (v.intro || window.__sinIntro || document.querySelector('.bomba-ov')) return;
      v.intro = true; Almacen.guardar();
      var P = [
        ['🌑 Seis plazas vacías', 'Aquí hubo una ciudad inmensa. Una noche se apagó. Quedan seis plazas vacías, una torre a oscuras y una mina.'],
        ['🔮 Lo que todos repiten', '«Sin cristal no hay ciudad», dice todo el mundo. Nadie recuerda quién lo dijo primero, ni si es verdad.'],
        ['⛏️ Tu primera tarea', '1. Saca 3 cristales de la mina. 2. Llévalos a la torre. 3. Mira qué pasa, y pregúntate por qué.']
      ], i = 0, ov = document.createElement('div'), c = document.createElement('div');
      ov.className = 'bomba-ov intro-ov'; c.className = 'bomba-caja'; ov.appendChild(c); document.body.appendChild(ov);
      ov.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      function pinta() {
        c.innerHTML = '<h2>' + P[i][0] + '</h2><p>' + P[i][1] + '</p><p class="intro-pasos">' + P.map(function (_, k) { return k === i ? '●' : '○'; }).join(' ') + '</p><div class="bomba-pie"><button type="button" class="bomba-sec" data-x="saltar">Saltar</button><button type="button" class="bomba-prim" data-x="sig">' + (i < P.length - 1 ? 'Siguiente' : '¡Empezar!') + '</button></div>';
        c.querySelector('[data-x=saltar]').addEventListener('click', function () { ov.remove(); });
        c.querySelector('[data-x=sig]').addEventListener('click', function () { if (i < P.length - 1) { i++; pinta(); } else ov.remove(); });
      }
      pinta();
    },
    // halo: marca el siguiente edificio al que llevar el cristal (solo mientras se aprende: hasta 2 edificios energizados)
    halo: function () {
      if (window.Mundo && Mundo.muerto()) { if (haloEl) haloEl.hidden = true; return; }
      if (H().patrimonio === 'carro' && window.Carros) { var pd = Carros.pad(); ponHalo(pd.x, pd.y, 110); return; }
      if (window.Mina && Mina.enInicio()) { var sm = Mina.sitio(); if (Mina.carga() >= 1) ponHalo(672, 432, 300); else if (!Mina.carroAqui()) ponHalo(sm.x + 40, sm.y - 14, 110); else ponHalo(sm.x, sm.y - 22, sm.w * 1.1); return; }
      var h = H(), ok = h.objetos === false || (((h.taller || {}).hechas || []).length >= 5);
      var sig = ok && h.bomba === 'no' && h.energizados.length < 2 && !h.finales.bueno && window.Carros ? ['piano', 'receta', 'robot', 'arbol', 'robots', 'libro'].filter(function (i) { return h.energizados.indexOf(i) < 0; })[0] : null;
      if (!sig) { if (haloEl) haloEl.hidden = true; return; }
      var e = Carros.EDIF()[sig]; if (e) ponHalo(e.cx, e.cy + e.w * 0.12, e.w * 0.95);
    },
    // con tres edificios o más sin comida, el pueblo se desanima: la torre pierde 1 cada minuto
    desanimo: function () { if (window.Energia && Almacen.IDS_TODAS.filter(function (i) { return Energia.hambre(i); }).length >= 3) { if (++tDes >= 60) { tDes = 0; Esperanza.baja(1, true); } } else tDes = 0; },
    subeCielo: function (d) { var h = H(); h.cieloVal = acota((h.cieloVal === undefined ? 50 : h.cieloVal) + (d > 0 && window.Cristal ? d * Cristal.factor('cielo') : d)); Almacen.guardar(); S.actualizar(); },
    equilibrio: function () { return !(H().apoc && H().apoc.fase) && ESTUDIO.concat(TRADICION).every(function (i) { return est(i) >= 5; }) && S.tierra() >= 70 && S.cielo() >= 80 && !!H().pagina; },
    estrellas: function () { return ESTUDIO.concat(TRADICION).reduce(function (a, i) { return a + est(i); }, 0); },
    // un solo objetivo claro, por prioridad
    objetivo: function () {
      var h = H(), e = Almacen.estado, viva = h.finales.bueno || h.observatorio >= 4, tl = h.taller || { rep: [] };
      if (window.Mundo && Mundo.muerto()) return '💀 La ciudad quedó en ruinas: reconstruye regando la plantita.';
      if (h.apoc && h.apoc.fase === 'construye') return '⚠️ Los robots cumplen una orden sin preguntar para qué. Cada cosa buena que hagas por la ciudad los hace dudar: aprender, sembrar, compartir.';
      if (h.apoc && h.apoc.fase === 'robots') return window.Apoc && Apoc.robots().some(function (r) { return r.est === 'falla'; }) ? '🤖 Un robot perdió el control: juega, siembra o reparte frutas para recuperarlo. Si fallan todos, se vuelven malos.' : '🔧 Los robots están reparando la ciudad. Cuando terminen volverán a dormir.';
      if (h.apoc && h.apoc.fase === 'bombas') return S.desactivadorListo() ? '✂️ ¡El robot de Ética va por las bombas!' : '💣 ¡Los robots soltaron las bombas! Con 5★ en Ética un robot habría salido a desactivarlas.';
      if (h.apoc && h.apoc.fase === 'fin') return '💀 La ciudad quedó en ruinas: reconstruye regando la plantita.';
      if (h.bomba === 'descontrolada') return '💣 ¡La vagoneta corre sin control! Mientras más lejos de los edificios esté, menos se perderá. Arriba hay un prado vacío.';
      if (h.patrimonio === 'carro') return '🏛️ Lleva el gran cristal al centro de investigación, en el prado de arriba.';
      if (h.blanco === 'carro') return '💎 La vagoneta lleva el gran cristal transparente. Llévalo a la torre, o déjalo en el prado de arriba para estudiarlo.';
      if (h.corrupcion === 'critica') return h.corrVeces >= 3 ? '🔮 El cristal va a caer. Ya no depende de ti.' : '🔮 ¡El cristal va a caer! Sigue su latido.';
      if (h.corrupcion === 'curso') return h.corrVeces >= 3 ? '🔮 Ya no hay forma de calmarlo: aléjate de lo que pide milagros y cuida lo que aprendiste.' : '🔮 El cristal se corrompe: tócalo cuando el aro lo abrace.';
      if (window.Mina && Mina.enInicio()) return Mina.carga() + Mina.M().torre >= 3 ? '🔷 Arrastra la vagoneta por el camino de luz hasta la torre.' : (Mina.carroAqui() ? (3 - Mina.carga() - Mina.M().torre === 1 ? '⛏️ Haz clic en la mina: falta 1 cristal.' : '⛏️ Haz clic en la mina: faltan ' + (3 - Mina.carga() - Mina.M().torre) + ' cristales.') : '⛏️ Lleva la vagoneta a la mina.');
      if (window.Meteoros && Meteoros.cayendo() && !viva) return '☄️ ¡Cae un meteoro! Tócalo antes de que llegue al suelo.';
      if (S.estrellas() < 1 && h.bomba === 'no') return '🏙️ Entra al edificio que quieras, juega y gana tu primera estrella.';
      if (h.bomba === 'cargada') return est('robots') < 3 ? '💣 Hacen falta avances que la ciudad no tiene. Aprende donde se estudia para qué se usan las máquinas (' + est('robots') + ' de 3 ★). Hoy allí no se gasta comida.' : (S.desactivadorListo() ? '💣 Hay alguien que entiende lo que hace y no teme acercarse a la bomba. Está esperando que lo llames.' : '💣 Ya hay máquinas que aprendieron a pensar antes de obedecer. Quizá con ellas, y con paciencia, se pueda desarmar.');
      var NOM = { piano: 'Artes', receta: 'Cultura', robot: 'Ingeniería', arbol: 'Biología', robots: 'Ética', libro: 'Lenguaje' };
      // 1. lo necesario  2. lo que está en riesgo  3. cuidar la ciudad  4. misiones y luces  5. el camino al equilibrio
      var falta = Almacen.IDS_OBLIGATORIAS.filter(function (i) { return !e.actividades[i].hecha; });
      if (falta.length && !viva) return '📗 Juega en los edificios de letrero verde. ' + (falta.length === 1 ? 'Solo falta ' : 'Faltan ') + falta.map(function (i) { return NOM[i]; }).join(' y ').replace(/^(.*) y (.*) y /, '$1, $2 y ').replace(' y I', ' e I') + '.';
      if (S.fe() >= 45 && !viva) return '📖 El Éter sube: juega Biología, Ingeniería, Ética o Lenguaje' + (S.cielo() < 40 ? ', y cuida el Cielo.' : (S.tierra() < 25 ? ', y cuida la Tierra.' : '.'));
      // la cadena: un edificio que ya pide comida y no tiene
      var hambre = window.Energia ? Object.keys(NOM).filter(function (i) { return Energia.hambre(i); }) : [], prox = hambre.length ? Energia.falta() : null; hambre = hambre.indexOf(prox) >= 0 ? prox : hambre[0];
      if (hambre && !viva) { if (window.Cosecha && Cosecha.maduras()) return '🍎 ' + NOM[hambre] + ' necesita comida. Hay plantas maduras en el campo: tócalas para cosechar.'; if (Energia.granero()) return '🍎 ' + NOM[hambre] + ' necesita comida y en el granero hay. Toca el granero para mandarla.'; if (window.Cosecha && Cosecha.vivas() >= 3) return '🌿 ' + NOM[hambre] + ' necesita comida. Las plantas ya crecen: mientras tanto, juega en otro edificio.'; return '🌱 ' + NOM[hambre] + ' necesita comida para seguir. Lleva la caja de semillas al campo del invernadero y sacúdela.'; }
      var gol = Almacen.golpeados()[0]; if (gol) return '🔨 ' + NOM[gol] + ' perdió niveles. Vuelve a jugar allí para recuperarlos.';
      if (h.torreRota && window.Torre && !Torre.hayCristal() && !viva && S.estrellas() < 30) return '🕯️ La torre no tiene cristal. Lo que sigue encendido lo encendiste tú: enciende más zonas.';
      if (h.semilla) return '🌱 La semilla espera un campo cuidado: sube la Tierra a 50 (llevas ' + S.tierra() + ').';
      if (h.nunca && window.Ancestral) return Ancestral.objetivo();
      if (est('robots') > 0 && window.__carros && Object.keys(__carros.vehiculos()).some(function (k) { var v = __carros.vehiculos()[k]; return !v.reparado && !v.dentro && !v.roto && (tl.hechas || []).indexOf(k) >= 0; })) return '⚙️ Una máquina se averió. Llévala al Taller de Ética.';
      if (S.tierra() < 25 && !viva) return '🌱 Siembra: lleva la caja de semillas al campo del invernadero y sacúdela.';
      var mi = window.Luces && !viva && S.estrellas() < 30 ? Luces.pendiente() : null; if (mi) return '🧭 Misión en ' + mi.zona + ': ' + mi.que.toLowerCase() + '. Toca la imagen redonda que brilla en el mapa.';
      if (S.cielo() < 40 && !viva) return '🌌 Cae ceniza y el campo crece despacio. Une las estrellas que brillan arriba y detén los meteoros.';
      if (h.objetos !== false && (tl.hechas || []).length < 5 && est('robots') > 0 && !viva && S.estrellas() < 30) return '⚙️ Lleva una pieza mecánica al Taller de Ética: los robots construirán una máquina (' + (tl.hechas || []).length + ' de 5).';
      if (S.estrellas() < 30) return '⭐ Sube de nivel en los edificios: cada 3 niveles son una estrella (llevas ' + S.estrellas() + ' de 30).';
      if (!h.pagina && window.Hojas) return Hojas.cuantas() < 5 ? '📜 Busca las hojas perdidas de los fundadores (llevas ' + Hojas.cuantas() + ' de 5).' : '🧩 ¡Tienes las 5 hojas! Arma el rompecabezas.';
      if (h.observatorio < 4 && !S.equilibrio()) return '🔭 Para el Observatorio falta' + (S.tierra() < 70 ? ' Tierra (' + S.tierra() + ' de 70: siembra más)' : '') + (S.tierra() < 70 && S.cielo() < 80 ? ' y' : '') + (S.cielo() < 80 ? ' Cielo (' + S.cielo() + ' de 80: une constelaciones)' : '') + '.';
      if (h.observatorio < 4 && S.equilibrio()) return '🔭 ¡Equilibrio! El Observatorio se está construyendo.';
      if (viva && !h.patrimonio && !h.fragmento && !(h.retos2 || {}).excavado) return '🔎 Algo brilla en el fondo de la mina. Lleva la vagoneta y explora.';
      if (h.observatorio >= 4) return '✨ La ciudad está en equilibrio. Juega con los eventos o descubre los demás finales.';
      return '🌿 Mantén el equilibrio: siembra, cuida el cielo y sigue aprendiendo.';
    },
    actualizar: function () {
      if (!barra) return; barra.hidden = Almacen.hechas() < 2 && !H().finales.bueno;
      var v = { tierra: S.tierra(), cielo: S.cielo(), estudio: S.estudio(), torre: Esperanza.valor(), fe: S.fe() };
      var viva = H().observatorio >= 4 || !!H().finales.bueno; if (viva) v.fe = 100;
      var le = barra.querySelector('[data-k=fe] small'); if (le) le.textContent = viva ? 'Luz' : 'Éter';
      barra.querySelector('[data-k=fe]').classList.toggle('esperanza', viva);
      Object.keys(v).forEach(function (k) { var el = barra.querySelector('[data-k=' + k + ']'); if (!el) return; el.querySelector('i').style.width = v[k] + '%'; el.querySelector('b').textContent = v[k]; el.classList.toggle('alerta', k === 'fe' ? (!viva && v[k] >= 60) : v[k] <= 20); });
      var ob = S.objetivo(), ur = window.Problemas && Problemas.urgente && Problemas.urgente(); if (guia) { guia.classList.toggle('urge', !!ur); guia.querySelector('.pista').hidden = !ur; } if (guia) guia.querySelector('span').textContent = ob; document.body.classList.toggle('pide-granero', /Toca el granero/.test(ob)); document.body.classList.toggle('pide-caja', /caja de semillas/.test(ob));
      S.halo();
    },
    iniciar: function () {
      var ref = $('#textoFinales') || $('#textoSecretos'); if (!ref) return;
      barra = document.createElement('div'); barra.id = 'saludBarra'; barra.setAttribute('aria-label', 'Salud de la ciudad');
      barra.innerHTML = Object.keys(NOMBRES).map(function (k) { var n = NOMBRES[k]; return '<span class="medidor ' + k + '" data-k="' + k + '" title="' + n[1] + ': ' + n[2] + '"><em>' + n[0] + '</em><small>' + n[1] + '</small><u><i></i></u><b>0</b></span>'; }).join('');
      ref.parentNode.insertBefore(barra, ref.nextSibling);
      guia = document.createElement('div'); guia.id = 'guiaAhora'; guia.hidden = true; guia.innerHTML = '<strong>¿Qué hago ahora?</strong><span></span><button type="button" class="pista" hidden>Pista</button>'; guia.querySelector('.pista').addEventListener('click', function () { if (window.Problemas) Problemas.pista(); }); guia.title = '¿Qué hago ahora?'; document.body.appendChild(guia);
      // los fallos recientes se olvidan con el tiempo; cada actividad no aprobada suma uno
      var o = Almacen.registrar; Almacen.registrar = function (id, r) { var res = o.apply(this, arguments); if (!(r && r.aprobado)) { var h = H(); h.fallos = Math.min(10, (h.fallos || 0) + 1); Almacen.guardar(); } S.actualizar(); return res; };
      setInterval(function () {
        var pa = $('#pantalla-algoritmos'); if (!pa || pa.hidden) { if (guia) guia.hidden = true; return; } if (guia) guia.hidden = false;
        if (window.Constelaciones) Constelaciones.paso(1);
        if (window.Mundo && Mundo.muerto()) { if (haloEl) haloEl.hidden = true; S.actualizar(); return; }   // en el desierto no corre nada de la ciudad
        t++; if (t % 45 === 0 && (H().fallos || 0) > 0) { H().fallos--; Almacen.guardar(); }
        if (window.Observatorio) Observatorio.actualizar();
        if (window.Energia) Energia.tick(1);
        S.cuidado(1); S.olvido(1); S.gasta(); S.desanimo(); S.pintarClima(); S.combos(); if (window.Hojas) Hojas.paso(); if (window.Ancestral) Ancestral.paso(1); if (window.Retos2) Retos2.paso(1);
        var hh = H(); if (hh.corrupcion === 'curso' || hh.corrupcion === 'critica') { dañoT++; if (dañoT % 25 === 0 && window.Cosecha) Cosecha.dañar(1); }   // la corrupción daña las plantas
        S.actualizar();
      }, 1000);
      // descubrir un secreto del cielo también lo cuida
      var oh = Almacen.hallazgo; if (oh) Almacen.hallazgo = function (g) { var ok = oh.apply(this, arguments); if (ok && g === 'cielo') S.subeCielo(10); return ok; };
      window.__salud = S; S.actualizar();
    }
  };
})();
