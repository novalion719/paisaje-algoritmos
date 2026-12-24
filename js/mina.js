/* La Mina del Éter: aquí empieza el juego.
   1. Se pica la mina (clic) y la vagoneta se llena de cristal (hasta 3).
   2. Con 3 cristales se enciende la torre central: aparece el cristal azul y la ciudad despierta.
   3. Después, llevar cristales a los edificios es OPCIONAL: el primero los energiza; los siguientes les recargan la energía.
   4. Cuando la producción ya es constante (6 edificios energizados, o 12 cristales sacados) cada extracción da un aviso:
      hay cristal para muchos años, no hace falta cavar más. Tras 3 avisos, quien insiste despierta lo que dormía en el fondo:
      una de cuatro bombas al azar. La mina queda vacía. (La codicia, como los enanos que cavaron demasiado hondo.)
   h.mina = { torre: 0-3, carga: 0-3, sacados, avisos: 0-3, agotada, tipo } */
(function () {
  'use strict';
  var AN = 1344, AL = 756, NEC = 3, MAX = 3, CONSTANTE = 12, SEG = 1.9;
  var TIPOS = {
    atomica: { nombre: 'Bomba atómica', color: '#9dff6a', radio: 190, efecto: 'Arrasa todo lo que tenga cerca.' },
    antimateria: { nombre: 'Bomba de antimateria', color: '#d07aff', radio: 140, efecto: 'Le roba energía a todos los edificios de la ciudad.' },
    gravitatoria: { nombre: 'Colapso gravitatorio', color: '#7a8cff', radio: 160, efecto: 'Atrapa y avería los carros de media ciudad.' },
    mutagena: { nombre: 'Bomba biomutágena', color: '#5affc0', radio: 130, efecto: 'Pudre todas las plantas del campo.' }
  };
  var AVISOS = [
    ['💎', '¡Encontraste un yacimiento!', 'La veta es enorme: con lo que ya sacaste la ciudad tiene energía para muchos años. (Aviso 1 de 3)'],
    ['⚠️', 'Ya hay más que suficiente', 'Este cristal alcanza para los nietos de tus nietos. Lo que falta en la ciudad ya no es cristal. ¿Seguro que quieres cavar más? (Aviso 2 de 3)'],
    ['🕳️', 'Algo se mueve en el fondo', 'La roca está caliente y suena hueca. Nadie había cavado tan hondo. Es el último aviso: la próxima vez, lo que salga no será cristal. (Aviso 3 de 3)']
  ];
  var el = null, barra = null, badge = null, ocupada = 0, fx = null, ultMelo = 0;
  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  function cfg() { return Almacen.estado.config; }
  function pct(v, t) { return (v / t * 100) + '%'; }
  function M() { var h = H(); return (h.mina = h.mina || { torre: 0, carga: 0, sacados: 0, avisos: 0, agotada: false, tipo: null }); }
  function libre() { return !!window.__sinMina; }   // (solo en pruebas: carro siempre cargado, sin pasar por la mina)
  function luz() { return window.Torre && Torre.esperanzada && Torre.esperanzada(); }
  function sitio() { var z = Zonas.get('mina'); return { x: z.x, y: z.y, w: z.w || 150 }; }
  function dice(t) { var n = Date.now(); if (n - ultMelo < 1500) return; ultMelo = n; fx.melo(t); }
  function constante() { return H().energizados.length >= 6 || M().sacados >= CONSTANTE; }
  function carroAqui() { var p = window.Carros && Carros.posCar(), b = window.Carros && Carros.bahiaMina(); return !!(p && b && Math.hypot(p.x - b.x, p.y - b.y) < 34); }

  /* ---------- sacar cristal ---------- */
  function extraer() {
    var m = M(), h = H(); if (ocupada) return false;
    if (luz()) { dice('La ciudad ya no necesita cristal: ahora la mueve lo que aprendiste.'); return false; }
    if (m.agotada) { dice('La mina quedó vacía. Lo último que había en el fondo ya salió.'); return false; }
    if (h.bomba === 'cargada' || h.bomba === 'descontrolada') { dice('¡La vagoneta lleva una bomba! Primero hay que resolver eso.'); return false; }
    if (!carroAqui()) { dice('Trae la vagoneta hasta la boca de la mina para poder cargarla.'); return false; }
    if (m.carga >= MAX) { dice(m.torre < NEC ? 'La vagoneta está llena. Llévala hasta la torre del centro.' : 'La vagoneta está llena. Lleva los cristales a los edificios que más lo necesiten.'); return false; }
    ocupada = SEG; el.classList.add('picando'); Sonidos.efecto('barrera', cfg()); return true;
  }
  function sacado() {
    var m = M(), s = sitio(); el.classList.remove('picando');
    if (constante()) {
      if (m.avisos >= AVISOS.length) { despertar(); return; }
      var a = AVISOS[m.avisos++]; fx.temblor(200 + m.avisos * 260);
      setTimeout(function () { fx.aviso({ icono: a[0], titulo: a[1], texto: a[2] }); }, 500);
    }
    m.carga++; m.sacados++; Almacen.guardar(); Sonidos.efecto('moneda', cfg());
    fx.estallido(s.x + s.w * 0.1, s.y - s.w * 0.3, '#7ff5ff', 26); flota('+1 💎', s.x + s.w * 0.25, s.y - s.w * 0.45);
    Carros.actualizar(); pintar();
    if (m.torre < NEC && m.carga >= Math.min(MAX, NEC - m.torre)) fx.melo('¡Vagoneta llena! Arrástrala por la avenida hasta la torre del centro para encenderla.');
  }
  function flota(t, x, y) { var f = document.createElement('span'); f.className = 'mas-uno'; f.textContent = t; f.style.left = pct(x, AN); f.style.top = pct(y, AL); $('#torreCapa').appendChild(f); setTimeout(function () { f.remove(); }, 1300); }

  /* ---------- lo que dormía en el fondo ---------- */
  function despertar(tipo) {
    var m = M(), h = H(), s = sitio(), ids = Object.keys(TIPOS); m.tipo = TIPOS[tipo] ? tipo : ids[Math.floor(Math.random() * ids.length)];
    m.agotada = true; m.carga = 0; h.bomba = 'cargada'; h.pruebas = { rojo: false, azul: false, amarillo: false }; Almacen.guardar();
    var t = TIPOS[m.tipo]; fx.temblor(1600); fx.destello(t.color, 900); fx.onda(s.x, s.y - s.w * 0.3, 420, 1.6, t.color, 5); fx.estallido(s.x, s.y - s.w * 0.3, t.color, 70); Sonidos.efecto('explosion', cfg());
    Carros.actualizar(); pintar();
    setTimeout(function () {
      fx.aviso({ icono: '<img class="mina-bomba" alt="" src="assets/ciudad/bomba-' + m.tipo + '.webp">', titulo: 'Cavaste demasiado hondo', texto: 'En el fondo de la mina no quedaba cristal: dormía esto. ' + t.nombre + '. ' + t.efecto + ' Llévala al Taller de Ética para desarmarla o déjala en el prado de arriba, lejos de todo. No esperará para siempre.' });
    }, 1500);
  }

  /* ---------- entregas (las avisa el carro al pasar por cada punto de la calle) ---------- */
  function enAnillo() {
    var m = M(), h = H(); if (libre() || m.torre >= NEC || m.carga <= 0 || luz()) return;
    var n = Math.min(m.carga, NEC - m.torre); m.carga -= n; m.torre += n; Almacen.guardar();
    var p = Torre.puntos(); for (var i = 0; i < n; i++) setTimeout(function () { var c = Carros.posCar() || { x: 672, y: 460 }; fx.rayo(c.x, c.y - 14, p.cx, p.cy + 60, '#9fe8ff'); fx.estallido(p.cx, p.cy + 60, '#7ff5ff', 24); Sonidos.efecto('carga', cfg()); }, i * 340);
    Carros.actualizar(); pintar();
    if (m.torre < NEC) { fx.melo('La torre recibió ' + m.torre + ' de ' + NEC + ' cristales. Faltan ' + (NEC - m.torre) + '.'); return; }
    var otra = h.torreRota; h.torreRota = false; Almacen.guardar();
    setTimeout(function () {
      fx.destello('#bfe8ff', 900); fx.temblor(500); fx.onda(p.cx, 430, 700, 1.8, '#9fe8ff', 5); Sonidos.efecto('pulso', cfg()); Torre.actualizar(); if (window.Ciudad) Ciudad.actualizar();
      setTimeout(function () {
        fx.aviso(otra ? { icono: '🔷', titulo: 'La torre volvió a encenderse', texto: 'Hay un cristal nuevo en lo alto. Ya sabes lo que pasa cuando se repite sin estudiar: esta vez cuida el Éter.' }
          : { icono: '🔷', titulo: '¡La torre despertó!', texto: 'El cristal azul sostiene la ciudad, pero no es gratis: cuando un edificio se queda sin energía, el cristal gasta una de sus estrellas. Gana estrellas en las actividades. Llevar más cristales a los edificios ahora es opcional.' });
      }, 1300);
    }, n * 340 + 200);
  }
  // devuelve true si el edificio aceptó el cristal
  function enEdificio(id) {
    var m = M(), h = H(); if (h.bomba === 'cargada' || h.bomba === 'descontrolada' || h.bomba === 'armada') return false;
    var nuevo = h.energizados.indexOf(id) < 0;
    if (libre()) { if (nuevo) Carros.energizar(id); return nuevo; }
    if (m.carga <= 0) { if (nuevo && !m.agotada && !luz()) dice('La vagoneta está vacía. Saca más cristal en la mina.'); return false; }
    if (nuevo) { m.carga--; Almacen.guardar(); Carros.energizar(id); if (window.Energia) Energia.llenar(id); }
    else if (window.Energia && Energia.valor(id) < 80) { m.carga--; Almacen.guardar(); Energia.visita(id, 40); Sonidos.efecto('carga', cfg()); }
    else return false;
    Carros.actualizar(); pintar(); return true;
  }

  function pintar() {
    if (!el) return; var m = M(), h = H(), hay = !m.agotada && !luz() && !libre() && h.bomba !== 'cargada' && h.bomba !== 'descontrolada';
    el.classList.toggle('agotada', !!m.agotada); el.classList.toggle('activa', hay && carroAqui() && m.carga < MAX);
    badge.hidden = !(hay && carroAqui() && m.carga < MAX); badge.textContent = m.torre < NEC ? '⛏️ Sacar cristal (' + m.carga + '/' + MAX + ')' : '⛏️ Sacar más (' + m.carga + '/' + MAX + ')';
    el.setAttribute('aria-label', m.agotada ? 'Mina del Éter, vacía' : 'Mina del Éter: haz clic para sacar cristal');
  }
  window.Mina = {
    TIPOS: TIPOS, extraer: extraer, despertar: despertar, enAnillo: enAnillo, enEdificio: enEdificio, pintar: pintar,
    encendida: function () { return !libre() && M().torre >= NEC; },
    enInicio: function () { return !libre() && M().torre < NEC && !M().agotada && !luz(); },
    carga: function () { return libre() ? MAX : M().carga; }, constante: constante, carroAqui: carroAqui, sitio: sitio, libre: libre,
    tipo: function () { return M().tipo; },
    // al caer el cristal la torre se vacía: si la mina todavía tiene cristal se puede volver a encender
    apagarTorre: function () { var m = M(); m.torre = 0; Almacen.guardar(); pintar(); return !m.agotada; },
    iniciar: function () {
      fx = Retos.fx; var s = sitio(), ciudad = $('#ciudad');
      el = document.createElement('button'); el.type = 'button'; el.id = 'mina'; el.innerHTML = '<img src="assets/ciudad/mina.webp" alt="" draggable="false"><i class="mina-prog"></i>';
      el.style.left = pct(s.x, AN); el.style.top = pct(s.y, AL); el.style.width = pct(s.w, AN); ciudad.insertBefore(el, $('#escena')); el.addEventListener('click', extraer);
      badge = document.createElement('button'); badge.type = 'button'; badge.className = 'mina-boton'; badge.style.left = pct(s.x, AN); badge.style.top = pct(s.y - s.w * 0.86, AL); badge.addEventListener('click', extraer); $('#retosCapa').appendChild(badge);
      var ult = performance.now(), chispa = 0;
      setInterval(function () {
        var n = performance.now(), dt = Math.min(0.5, (n - ult) / 1000); ult = n; var pa = $('#pantalla-algoritmos'); if (!pa || pa.hidden) return;
        if (ocupada > 0) {
          ocupada -= dt; el.style.setProperty('--p', Math.min(1, 1 - ocupada / SEG).toFixed(2)); chispa -= dt;
          if (chispa <= 0) { chispa = 0.28; fx.estallido(s.x + (Math.random() - 0.3) * s.w * 0.3, s.y - s.w * (0.25 + Math.random() * 0.2), Math.random() < 0.5 ? '#7ff5ff' : '#ffd27a', 7); Sonidos.efecto('chispa', cfg()); }
          if (ocupada <= 0) { ocupada = 0; el.style.setProperty('--p', 0); sacado(); }
        }
        pintar();
      }, 100);
      window.__mina = { M: M, extraer: extraer, despertar: despertar, ocupada: function () { return ocupada; } }; pintar();
    }
  };
})();
