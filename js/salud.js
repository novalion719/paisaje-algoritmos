/* Salud de la ciudad: cuatro medidores siempre visibles y un "¿qué hago ahora?" con un solo objetivo.
   🌱 Tierra  = plantas vivas del campo / capacidad.
   🌌 Cielo   = vigilancia del cielo (+ al desviar meteoros o recoger estrellas fugaces, − si cae un meteoro).
   📖 Estudio = estrellas de Biología, Ingeniería, Ética y Lenguaje.
   🔮 Fe ciega = tradición (Artes y Cultura) sin estudio, más fallos recientes: es lo que carga la torre. */
(function () {
  'use strict';
  var NOMBRES = { tierra: ['🌱', 'Tierra', 'Plantas vivas del campo. Siembra de vez en cuando y deja que los robots cosechen.'], cielo: ['🌌', 'Cielo', 'Vigilancia del cielo. Desvía los meteoros con un clic y recoge las estrellas fugaces.'], estudio: ['📖', 'Estudio', 'Estrellas de Biología, Ingeniería, Ética y Lenguaje.'], fe: ['🔮', 'Éter', 'La energía inmaterial de la torre. Sube cuando se repite la tradición sin estudiar (o se juega sin pensar) y la carga de más. ¡Mantenla baja!'] };
  var ESTUDIO = ['arbol', 'robot', 'robots', 'libro'], TRADICION = ['piano', 'receta'];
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
    tierra: function () { return window.Cosecha ? acota(Cosecha.vivas() / Cosecha.capacidad * 100) : 0; },
    cielo: function () { var h = H(); return acota(h.observatorio >= 4 ? 100 : (h.cieloVal === undefined ? 50 : h.cieloVal)); },
    estudio: function () { return acota(prom(ESTUDIO) * 20 + Math.min(15, (H().mejoras || 0) * 0.25)); },   // + lo que arreglan los robots del taller
    tradicion: function () { return acota(prom(TRADICION) * 20); },
    fallos: function () { return H().fallos || 0; },
    // fe ciega: 20 + 15 × (estrellas de tradición − estrellas de estudio) + 4 × fallos recientes
    fe: function () { return acota(20 + 15 * (prom(TRADICION) - prom(ESTUDIO)) + 4 * S.fallos()); },
    masFallos: function (n) { var h = H(); h.fallos = Math.min(10, (h.fallos || 0) + n); Almacen.guardar(); S.actualizar(); },
    // robot de Ética: despierta con 5 estrellas en Ética y desactiva las bombas atómicas de los robots corruptos (y la de la mina si se descontrola)
    desactivadorListo: function () { return est('robots') >= 5; },
    probDesactivar: function () { return Math.min(95, Math.round(40 + S.estrellas() / 30 * 30 + S.tierra() * 0.15 + S.cielo() * 0.15)); },
    // combinaciones de edificios a 5 estrellas: cada una se descubre una sola vez
    combos: function () {
      var h = H(); h.combos = h.combos || {};
      if (document.querySelector('.ret-aviso, .bomba-ov, .apoc-fin') || !window.Retos) return;
      var fx = Retos.fx;
      if (S.desactivadorListo() && !h.combos.desact) { h.combos.desact = true; Almacen.guardar(); fx.aviso({ icono: '<img class="foto-etica" alt="" src="assets/ciudad/robot-etica-accion.webp">', titulo: 'Despertó el robot de Ética', texto: 'Con 5 estrellas en Ética llegó quien sabe desarmar bombas. Si los robots se corrompen y sueltan bombas atómicas, saldrá a desactivarlas. Su éxito depende de tus estrellas, de la Tierra y del Cielo.' }); return; }
      if (est('arbol') >= 5 && est('receta') >= 5 && !h.combos.festival) {
        h.combos.festival = true; Almacen.guardar();
        fx.aviso({ icono: '🎉', titulo: 'Festival de la cosecha', texto: 'Biología y Cultura se juntaron: los saberes de la tierra y las costumbres hicieron una fiesta. ¡Mira cómo llueven las frutas!' });
        var n = 0, iv = setInterval(function () { if (window.Carros && Carros.cosechaFiesta) Carros.cosechaFiesta(); if (++n > 24) clearInterval(iv); }, 320); return;
      }
      if (est('piano') >= 5 && est('libro') >= 5 && !h.combos.pagina) {
        h.combos.pagina = true; Almacen.guardar();
        fx.aviso({ icono: '📜', titulo: 'Una página oculta del libro', texto: 'Artes y Lenguaje abrieron una página secreta: «La torre no necesita un cristal para brillar. Brilla cuando quien la cuida aprende, cuida la tierra y mira el cielo.» Pista: tal vez en el prado de arriba pueda levantarse algo importante.' });
      }
    },
    // introducción de 3 viñetas, solo la primera vez que se entra a la ciudad
    intro: function () {
      var v = Almacen.estado.vistas; if (v.intro || window.__sinIntro || document.querySelector('.bomba-ov')) return;
      v.intro = true; Almacen.guardar();
      var P = [
        ['🌫️ Seis plazas vacías', 'Aquí hubo una ciudad famosa: sus fundadores resolvían todo paso a paso. Hoy solo quedan seis plazas vacías, una torre apagada y una mina.'],
        ['🔮 Lo que todos repiten', '«Sin cristal no hay ciudad», dice la gente. Cuentan que un solo cristal de la Mina del Éter, puesto en la torre, la hace aparecer entera. Nadie sabe explicar por qué. Solo lo repiten.'],
        ['⛏️ Tu primera tarea', 'Saca un cristal, llévalo a la torre y mira qué pasa. Después fíjate bien en qué mantiene encendida la ciudad: vas a encontrar pistas.']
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
      if (window.Mina && Mina.enInicio()) { var sm = Mina.sitio(); if (Mina.carga() >= 1) ponHalo(672, 432, 300); else if (!Mina.carroAqui()) ponHalo(sm.x + 40, sm.y - 14, 110); else ponHalo(sm.x, sm.y - 22, sm.w * 1.1); return; }
      var h = H(), ok = h.objetos === false || ((h.taller || { rep: [] }).rep.length >= 5);
      var sig = ok && h.bomba === 'no' && h.energizados.length < 2 && !h.finales.bueno && window.Carros ? ['piano', 'receta', 'robot', 'arbol', 'robots', 'libro'].filter(function (i) { return h.energizados.indexOf(i) < 0; })[0] : null;
      if (!sig) { if (haloEl) haloEl.hidden = true; return; }
      var e = Carros.EDIF()[sig]; if (e) ponHalo(e.cx, e.cy + e.w * 0.12, e.w * 0.95);
    },
    subeCielo: function (d) { var h = H(); h.cieloVal = acota((h.cieloVal === undefined ? 50 : h.cieloVal) + d); Almacen.guardar(); S.actualizar(); },
    equilibrio: function () { return !(H().apoc && H().apoc.fase) && ESTUDIO.concat(TRADICION).every(function (i) { return est(i) >= 5; }) && S.tierra() >= 70 && S.cielo() >= 80; },
    estrellas: function () { return ESTUDIO.concat(TRADICION).reduce(function (a, i) { return a + est(i); }, 0); },
    // un solo objetivo claro, por prioridad
    objetivo: function () {
      var h = H(), e = Almacen.estado, viva = h.finales.bueno || h.observatorio >= 4, tl = h.taller || { rep: [] };
      if (h.apoc && h.apoc.fase === 'construye') return '⚠️ Los robots construyen una planta nuclear: juega, siembra y reparte frutas para frenarlos' + (S.desactivadorListo() ? '. El robot de Ética está listo.' : ' (con 5★ en Ética un robot puede desactivar sus bombas).');
      if (h.apoc && h.apoc.fase === 'robots') return window.Apoc && Apoc.robots().some(function (r) { return r.est === 'falla'; }) ? '🤖 Un robot perdió el control: juega, siembra o reparte frutas para recuperarlo. Si fallan todos, se vuelven malos.' : '🔧 Los robots están reparando la ciudad. Cuando terminen volverán a dormir.';
      if (h.apoc && h.apoc.fase === 'bombas') return S.desactivadorListo() ? '✂️ ¡El robot de Ética va por las bombas!' : '💣 ¡Los robots soltaron las bombas! Con 5★ en Ética un robot habría salido a desactivarlas.';
      if (h.apoc && h.apoc.fase === 'fin') return '💀 La ciudad quedó en ruinas: reconstruye regando la plantita.';
      if (h.bomba === 'descontrolada') return '💣 La bomba se descontrola: haz clic en su carro y llévalo despacio al prado de arriba, lejos de los edificios (irradia: no la muevas más de lo necesario)' + (S.desactivadorListo() ? ' (o llama al robot de Ética).' : '.');
      if (h.corrupcion === 'critica') return '🔮 ¡El cristal está a punto de caer! Recoge las alertas o gana estrellas estudiando para calmarlo.';
      if (h.corrupcion === 'curso') return '🔮 El éter carga la torre: juega las actividades de estudio y recoge las alertas.';
      if (window.Mina && Mina.enInicio()) return Mina.carga() >= 1 ? '🔷 Primera tarea: arrastra la vagoneta con el cristal hasta la torre del centro.' : (Mina.carroAqui() ? '⛏️ Primera tarea: haz clic en la mina para sacar un cristal.' : '⛏️ Primera tarea: lleva la vagoneta a la mina y saca un cristal.');
      if (S.estrellas() < 1 && h.bomba === 'no') return '🏙️ Entra al edificio que quieras, juega y gana tu primera estrella.';
      if (h.bomba === 'cargada') return est('robots') >= 3 ? '💣 Lleva la bomba al Taller de Ética para desarmarla (9 pruebas, máximo 3 errores), o déjala en el prado de arriba. Cuidado: irradia mientras la mueves.' + (S.desactivadorListo() ? ' O llama al robot de Ética.' : '') : '💣 Deja la bomba en el prado de arriba. Con 3★ en Ética los robots podrán desarmarla (llevas ' + est('robots') + ').';
      if (window.Energia) { var bajo = ['piano', 'receta', 'robot', 'arbol', 'robots', 'libro'].filter(function (i) { var v = Energia.valor(i); return v !== undefined && v < 30; })[0]; if (bajo) return '⚡ ' + ({ piano: 'Artes', receta: 'Cultura', robot: 'Ingeniería', arbol: 'Biología', robots: 'Ética', libro: 'Lenguaje' })[bajo] + ' se está quedando sin energía: juega su actividad para recargarlo.'; }
      if (window.__carros && Object.keys(__carros.vehiculos()).some(function (k) { var v = __carros.vehiculos()[k]; return v.varOff && !v.reparado; })) return '🚗 Un carro se averió y está parado en la calle: arrástralo hasta el Taller de Ética.';
      if (h.objetos !== false && tl.rep.length < 5 && est('robots') < 3) return '🤖 Los robots del Taller de Ética son chatarra: gana estrellas en «Los 3 robots» para encenderlos (' + est('robots') + ' de 3).';
      if (h.objetos !== false && tl.rep.length < 5) return '🚗 Lleva los carros grises al Taller de Ética para que los reparen (' + tl.rep.length + ' de 5).';
      if (h.torreRota && window.Torre && !Torre.hayCristal() && !viva && S.estrellas() < 30) return '🕯️ La torre no tiene cristal. Juega en los edificios apagados y mira qué pasa…';
      if (h.energizados.length < 6 && h.bomba === 'no' && !viva) return S.estrellas() < 6 ? '⭐ Entra a un edificio y gana estrellas: son las que sostienen la ciudad. (Llevarles cristales es opcional.)' : (window.Mina && Mina.M().agotada ? '📖 La mina quedó vacía: sostén los edificios jugando sus actividades.' : '💎 Opcional: saca cristales de la mina y llévalos a los edificios (faltan ' + (6 - h.energizados.length) + ').');
      if (S.tierra() < 25) return '🌱 Siembra: lleva la caja de semillas al campo del invernadero.';
      if (S.fe() >= 45) return '📖 El éter sube: juega Biología, Ingeniería, Ética o Lenguaje y consigue estrellas.';
      if (S.cielo() < 40) return '🌌 Mira el cielo: desvía los meteoros y recoge estrellas fugaces.';
      if (S.estrellas() < 30) return '⭐ Consigue 5 estrellas en cada edificio (llevas ' + S.estrellas() + ' de 30).';
      if (h.observatorio < 4 && !S.equilibrio()) return '🔭 ¡30 estrellas! Para el equilibrio falta' + (S.tierra() < 70 ? ' Tierra (' + S.tierra() + ' de 70: siembra más)' : '') + (S.tierra() < 70 && S.cielo() < 80 ? ' y' : '') + (S.cielo() < 80 ? ' Cielo (' + S.cielo() + ' de 80: haz clic en los meteoros)' : '') + '.';
      if (h.observatorio < 4 && S.equilibrio()) return '🔭 ¡Equilibrio! El Observatorio se está construyendo.';
      if (h.observatorio >= 4) return '✨ La ciudad está en equilibrio. Juega con los eventos o descubre los demás finales.';
      return '🌿 Mantén el equilibrio: siembra, cuida el cielo y sigue aprendiendo.';
    },
    actualizar: function () {
      if (!barra) return;
      var v = { tierra: S.tierra(), cielo: S.cielo(), estudio: S.estudio(), fe: S.fe() };
      var viva = H().observatorio >= 4 || !!H().finales.bueno; if (viva) v.fe = 100;
      var le = barra.querySelector('[data-k=fe] small'); if (le) le.textContent = viva ? 'Esperanza' : 'Éter';
      barra.querySelector('[data-k=fe]').classList.toggle('esperanza', viva);
      Object.keys(v).forEach(function (k) { var el = barra.querySelector('[data-k=' + k + ']'); if (!el) return; el.querySelector('i').style.width = v[k] + '%'; el.querySelector('b').textContent = v[k]; el.classList.toggle('alerta', k === 'fe' ? (!viva && v[k] >= 60) : v[k] <= 20); });
      if (guia) guia.querySelector('span').textContent = S.objetivo();
      S.halo();
    },
    iniciar: function () {
      var ref = $('#textoFinales') || $('#textoSecretos'); if (!ref) return;
      barra = document.createElement('div'); barra.id = 'saludBarra'; barra.setAttribute('aria-label', 'Salud de la ciudad');
      barra.innerHTML = Object.keys(NOMBRES).map(function (k) { var n = NOMBRES[k]; return '<span class="medidor ' + k + '" data-k="' + k + '" title="' + n[1] + ': ' + n[2] + '"><em>' + n[0] + '</em><small>' + n[1] + '</small><u><i></i></u><b>0</b></span>'; }).join('');
      ref.parentNode.insertBefore(barra, ref.nextSibling);
      guia = document.createElement('div'); guia.id = 'guiaAhora'; guia.hidden = true; guia.innerHTML = '<strong>¿Qué hago ahora?</strong><span></span>'; document.body.appendChild(guia);
      // los fallos recientes se olvidan con el tiempo; cada actividad no aprobada suma uno
      var o = Almacen.registrar; Almacen.registrar = function (id, r) { var res = o.apply(this, arguments); if (!(r && r.aprobado)) { var h = H(); h.fallos = Math.min(10, (h.fallos || 0) + 1); Almacen.guardar(); } S.actualizar(); return res; };
      setInterval(function () {
        var pa = $('#pantalla-algoritmos'); if (!pa || pa.hidden) { if (guia) guia.hidden = true; return; } if (guia) guia.hidden = false;
        t++; if (t % 45 === 0 && (H().fallos || 0) > 0) { H().fallos--; Almacen.guardar(); }
        if (window.Observatorio) Observatorio.actualizar();
        if (window.Energia) Energia.tick(1);
        S.combos(); if (window.Pistas) Pistas.paso();
        var hh = H(); if (hh.corrupcion === 'curso' || hh.corrupcion === 'critica') { dañoT++; if (dañoT % 25 === 0 && window.Cosecha) Cosecha.dañar(1); }   // la corrupción daña las plantas
        S.actualizar();
      }, 1000);
      // descubrir un secreto del cielo también lo cuida
      var oh = Almacen.hallazgo; if (oh) Almacen.hallazgo = function (g) { var ok = oh.apply(this, arguments); if (ok && g === 'cielo') S.subeCielo(10); return ok; };
      window.__salud = S; S.actualizar();
    }
  };
})();
