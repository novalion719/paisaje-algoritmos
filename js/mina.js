/* La Mina del Éter: aquí empieza el juego.
   1. Se pica la mina (clic) y salen los 3 cristales del comienzo.
   2. En la torre, cada cristal hace aparecer 2 edificios en sus plazas vacías. Con los 3, la torre se enciende.
   3. Después salen como máximo 6 cristales más: uno por edificio (si una explosión le quita el cristal a un edificio, puede salir otro).
   4. Cuando ya no falta ninguno, cavar NO da cristal: da un aviso de que no hay nada más. Tras 3 avisos, quien insiste despierta lo que dormía en el fondo:
      una de cuatro bombas al azar. La mina queda vacía. (La codicia, como los enanos que cavaron demasiado hondo.)
   h.mina = { torre: 0-3, carga: 0-3, sacados, avisos: 0-3, agotada, tipo } */
(function () {
  'use strict';
  var AN = 1344, AL = 756, MAX = 3, SEG = 1.9, IDS = ['piano', 'receta', 'robot', 'arbol', 'robots', 'libro'];
  var TIPOS = {
    atomica: { nombre: 'Bomba atómica', color: '#9dff6a', radio: 190, efecto: 'Arrasa todo lo que tenga cerca.' },
    antimateria: { nombre: 'Bomba de antimateria', color: '#d07aff', radio: 140, efecto: 'Le quita dos niveles a cada edificio de la ciudad.' },
    gravitatoria: { nombre: 'Colapso gravitatorio', color: '#7a8cff', radio: 160, efecto: 'Atrapa y avería los carros de media ciudad.' },
    mutagena: { nombre: 'Bomba biomutágena', color: '#5affc0', radio: 130, efecto: 'Pudre todas las plantas del campo.' }
  };
  var AVISOS = [
    ['⛏️', 'Aquí ya no hay más cristal', 'Sacaste todo lo que la ciudad necesita: uno para cada edificio. La veta se acabó. (Aviso 1 de 3)'],
    ['⚠️', 'De verdad, no queda nada', 'Solo sale piedra. Lo que falta en la ciudad ya no es cristal. ¿Seguro que quieres seguir cavando? (Aviso 2 de 3)'],
    ['🕳️', 'Algo respira en el fondo', 'La roca está caliente. Alguien ya cavó hasta aquí, y no todos volvieron. Es el último aviso: lo que salga la próxima vez no será cristal. (Aviso 3 de 3)']
  ];
  var el = null, barra = null, badge = null, ocupada = 0, fx = null, ultMelo = 0;
  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  // la primera vez la torre pide 3 cristales (cada uno hace aparecer 2 edificios); si después pierde el suyo, basta con 1
  function nec() { return H().creados ? 1 : 3; }
  function cfg() { return Almacen.estado.config; }
  function pct(v, t) { return (v / t * 100) + '%'; }
  function M() { var h = H(); return (h.mina = h.mina || { torre: 0, carga: 0, sacados: 0, avisos: 0, agotada: false, tipo: null }); }
  function libre() { return !!window.__sinMina; }   // (solo en pruebas: carro siempre cargado, sin pasar por la mina)
  function luz() { return window.Torre && Torre.esperanzada && Torre.esperanzada(); }
  function sitio() { var z = Zonas.get('mina'); return { x: z.x, y: z.y, w: z.w || 150 }; }
  function dice(t) { var n = Date.now(); if (n - ultMelo < 1500) return; ultMelo = n; fx.melo(t); }
  // cuántos cristales faltan de verdad: 1 para la torre y uno por cada edificio sin cristal (descontando los que ya van en la vagoneta)
  // (el gran cristal transparente de la torre va aparte: js/cristal.js)
  function faltan() { var m = M(), h = H(); return (h.creados ? 0 : Math.max(0, 3 - m.torre)) + IDS.filter(function (i) { return h.energizados.indexOf(i) < 0; }).length - m.carga; }
  function constante() { return H().creados && faltan() <= 0; }
  // el transparente espera en el fondo, o hay que descubrir el cristal con el juego de la mina (tras un final bueno)
  function grande() { var h = H(); return h.creados && h.blanco === 'mina' && !luz(); }
  function explorar() { return luz() && !H().patrimonio && !H().fragmento && H().blanco !== 'torre' && !(H().retos2 || {}).excavado; }
  function boca() { return Zonas.get('minaBoca'); }
  function carroAqui() { var p = window.Carros && Carros.posCar(), b = window.Carros && Carros.bahiaMina(); return !!(p && b && Math.hypot(p.x - b.x, p.y - b.y) < (Zonas.get('minaCarga').r || 34)); }

  /* ---------- sacar cristal ---------- */
  // la mina sellada se puede volver a abrir: es una decisión, no un candado
  function romperSello() {
    if (document.querySelector('.bomba-ov')) return; var ov = document.createElement('div'); ov.className = 'bomba-ov'; ov.innerHTML = '<div class="bomba-caja pagina"><h2>La mina está sellada</h2><img class="lore-img" alt="Una mano abierta tallada en la roca" src="assets/historia/simbolo.webp"><p>Cerrarla fue decisión tuya. Mientras siga así, nada despertará ahí abajo.</p><div class="bomba-pie"><button type="button" class="bomba-sec" data-x="abrir">Romper el sello</button><button type="button" class="bomba-prim" data-x="no">Dejarla cerrada</button></div></div>'; document.body.appendChild(ov);
    ov.querySelector('[data-x=no]').addEventListener('click', function () { ov.remove(); }); ov.querySelector('[data-x=abrir]').addEventListener('click', function () { ov.remove(); H().sellada = false; Almacen.guardar(); fx.temblor(700); Sonidos.efecto('barrera', cfg()); pintar(); fx.melo('Rompiste el sello. La mina quedó abierta.'); }); ov.querySelector('[data-x=no]').focus();
  }
  function extraer() {
    var m = M(), h = H(); if (ocupada) return false;
    if (h.sellada && !luz()) { romperSello(); return false; }   // tras un final bueno ya no hay nada que temer abajo
    if (explorar()) { if (!carroAqui()) { dice('Trae la vagoneta: algo brilla en el fondo de la mina.'); return false; } Retos2.excavar(); return false; }
    if (luz()) { dice('La ciudad ya no necesita cristal: ahora la mueve lo que aprendiste.'); return false; }
    if (m.agotada && !grande() && faltan() <= 0) { dice('La mina quedó vacía por ahora.'); return false; }
    if (h.bomba === 'cargada' || h.bomba === 'descontrolada') { dice('¡La vagoneta lleva una bomba! Primero hay que resolver eso.'); return false; }
    if (!H().creados && m.carga + m.torre >= nec()) { dice('¡Ya están los 3! Sigue el camino de luz hasta la torre.'); return false; }
    if (!carroAqui()) { dice('Trae la vagoneta hasta la boca de la mina para poder cargarla.'); return false; }
    if (h.blanco === 'carro') { dice('La vagoneta lleva el gran cristal. Llévalo hasta la torre.'); return false; }
    if (grande() && m.carga > 0) { dice('Entrega primero los cristales pequeños: el grande ocupa toda la vagoneta.'); return false; }
    if (m.carga >= MAX && !constante()) { dice(m.torre < nec() ? 'La vagoneta está llena. Llévala hasta la torre del centro.' : 'La vagoneta está llena. Lleva los cristales a los edificios que más lo necesiten.'); return false; }
    ocupada = SEG; el.classList.add('picando'); Sonidos.efecto('barrera', cfg()); return true;
  }
  function sacado() {
    var m = M(), s = boca(); el.classList.remove('picando');
    if (grande()) { H().blanco = 'carro'; Almacen.guardar(); fx.temblor(700); fx.destello('#ffffff', 500); fx.estallido(s.x, s.y, '#ffffff', 60); Sonidos.efecto('final', cfg()); Carros.actualizar(); pintar(); fx.melo('¡El gran cristal transparente! Es el último. Llévalo a la torre… si crees que hace falta.'); return; }
    if (constante()) {
      if (m.avisos >= AVISOS.length) { despertar(); return; }
      var a = AVISOS[m.avisos++]; fx.temblor(200 + m.avisos * 260);
      Almacen.guardar(); setTimeout(function () { if (window.Retos2) Retos2.piedra(m.avisos, a); else fx.aviso({ icono: a[0], titulo: a[1], texto: a[2] }); }, 500); pintar(); return;   // no sale cristal
    }
    m.carga++; m.sacados++; Almacen.guardar(); Sonidos.efecto('moneda', cfg());
    fx.estallido(s.x, s.y, '#7ff5ff', 26); flota('+1 💎', s.x + 22, s.y - 22);
    Carros.actualizar(); pintar();
    if (m.torre < nec() && m.carga >= Math.min(MAX, nec() - m.torre)) fx.melo(Ciudad.creada() ? 'Arrastra la vagoneta hasta la torre del centro.' : '¡Tres cristales! Sigue el camino de luz hasta la torre.');
  }
  function flota(t, x, y) { var f = document.createElement('span'); f.className = 'mas-uno'; f.textContent = t; f.style.left = pct(x, AN); f.style.top = pct(y, AL); $('#torreCapa').appendChild(f); setTimeout(function () { f.remove(); }, 1300); }

  /* ---------- lo que dormía en el fondo ---------- */
  function despertar(tipo) {
    var m = M(), h = H(), s = boca(), ids = Object.keys(TIPOS); m.tipo = TIPOS[tipo] ? tipo : ids[Math.floor(Math.random() * ids.length)];
    m.agotada = true; m.carga = 0; h.bomba = 'cargada'; h.pruebas = { rojo: 0, azul: 0, amarillo: 0 }; h.errores = 0; Almacen.guardar();
    var t = TIPOS[m.tipo]; fx.temblor(1600); fx.destello(t.color, 900); fx.onda(s.x, s.y, 420, 1.6, t.color, 5); fx.estallido(s.x, s.y, t.color, 70); Sonidos.efecto('explosion', cfg());
    Carros.actualizar(); pintar();
    setTimeout(function () {
      fx.aviso({ icono: '<img class="mina-bomba" alt="" src="assets/ciudad/bomba-' + m.tipo + '.webp">', titulo: 'Cavaste demasiado hondo', texto: 'Dormía desde antes de la ciudad, y lo despertaste. ' + t.nombre + '. ' + t.efecto + ' No esperará para siempre.' });
    }, 1500);
  }

  /* ---------- entregas (las avisa el carro al pasar por cada punto de la calle) ---------- */
  function enAnillo() {
    var m = M(), h = H(); if (h.blanco === 'carro' && Carros.apuntaTorre() && !luz()) { Cristal.poner(); return; }
    if (libre() || h.creados || m.torre >= nec() || m.carga <= 0 || luz()) return;
    var n = Math.min(m.carga, nec() - m.torre); m.carga -= n; m.torre += n; Almacen.guardar();
    var p = Torre.puntos(); for (var i = 0; i < n; i++) setTimeout(function () { var c = Carros.posCar() || { x: 672, y: 460 }; fx.rayo(c.x, c.y - 14, p.cx, p.cy + 60, '#9fe8ff'); fx.estallido(p.cx, p.cy + 60, '#7ff5ff', 24); Sonidos.efecto('carga', cfg()); }, i * 340);
    Carros.actualizar(); pintar();
    var nueva = !Ciudad.creada(), antesT = m.torre - n;
    if (m.torre < nec()) { for (var q = antesT; q < m.torre; q++) Ciudad.crearPar(q, (q - antesT) * 900 + 500); fx.melo('¡Funciona! Trae ' + (nec() - m.torre) + (nec() - m.torre === 1 ? ' cristal más.' : ' cristales más.')); return; }
    h.torreRota = false; Almacen.guardar();
    setTimeout(function () {
      fx.destello('#bfe8ff', 900); fx.temblor(500); fx.onda(p.cx, 430, 700, 1.8, '#9fe8ff', 5); Sonidos.efecto('pulso', cfg()); Torre.actualizar(); if (window.Ciudad) Ciudad.actualizar();
      setTimeout(function () {
        if (nueva) { Ciudad.crear(antesT, function () { fx.aviso({ icono: '🏙️', titulo: '¡Apareció la ciudad!', texto: 'La torre se encendió y las plazas se llenaron. Todos dicen que fue el cristal. Entra a un edificio y averigua de dónde viene la luz.' }); if (window.Salud) Salud.actualizar(); }); return; }
      }, 1300);
    }, n * 340 + 200);
  }
  // devuelve true si el edificio aceptó el cristal
  function enEdificio(id) {
    if (!Ciudad.creada() || luz()) return false;
    var m = M(), h = H(); if (h.bomba === 'cargada' || h.bomba === 'descontrolada') return false;
    var nuevo = h.energizados.indexOf(id) < 0;
    if (libre()) { if (nuevo) Carros.energizar(id); return nuevo; }
    if (m.carga <= 0) { if (nuevo && !m.agotada && !luz()) dice('La vagoneta está vacía. Saca más cristal en la mina.'); return false; }
    if (nuevo) { m.carga--; var roto = h.destruidos.indexOf(id); if (roto >= 0) { h.destruidos.splice(roto, 1); if (window.Ciudad) Ciudad.actualizar(); fx.melo('El cristal nuevo levantó el edificio otra vez. Ahora vuelve a ganar sus estrellas.'); } Almacen.guardar(); Carros.energizar(id); if (window.Energia) Energia.dar(id, 6, '💎'); }
    else return false;
    Carros.actualizar(); pintar(); return true;
  }

  function pintar() {
    if (!el) return; var m = M(), h = H(), hay = explorar() || (!m.agotada || grande() || faltan() > 0) && !luz() && !libre() && h.blanco !== 'carro' && h.bomba !== 'cargada' && h.bomba !== 'descontrolada';
    el.classList.toggle('sellada', !!h.sellada);
    el.classList.toggle('agotada', !!m.agotada && !grande() && faltan() <= 0 && !explorar()); el.classList.toggle('activa', hay && carroAqui() && (m.carga < MAX || constante()));
    badge.hidden = !(hay && carroAqui() && (m.carga < MAX || constante() || explorar()) && !(!Ciudad.creada() && m.carga + m.torre >= nec())); badge.textContent = explorar() ? '🔎 Explorar el fondo' : grande() ? '⛏️ Sacar el gran cristal' : m.torre < nec() && !Ciudad.creada() ? '⛏️ Sacar cristal ' + (m.carga + m.torre) + '/3' : (constante() ? '⛏️ Seguir cavando' : '⛏️ Sacar cristal (quedan ' + faltan() + ')');
    if (h.sellada && !luz()) { badge.hidden = false; badge.textContent = '✋ Mina sellada'; }
    el.setAttribute('aria-label', h.sellada ? 'Mina sellada' : m.agotada ? 'Mina del Éter, vacía' : 'Mina del Éter: haz clic para sacar cristal');
  }
  window.Mina = {
    TIPOS: TIPOS, extraer: extraer, despertar: despertar, enAnillo: enAnillo, enEdificio: enEdificio, pintar: pintar,
    encendida: function () { return !libre() && M().torre >= nec(); },
    enInicio: function () { return !libre() && !Ciudad.creada(); },
    carga: function () { return libre() ? MAX : M().carga; }, constante: constante, faltan: faltan, faltaTorre: function () { return H().blanco === 'carro'; }, grande: grande, M: M, carroAqui: carroAqui, sitio: sitio, libre: libre,
    tipo: function () { return M().tipo; },
    // al caer el cristal la torre se vacía: si la mina todavía tiene cristal se puede volver a encender
    apagarTorre: function () { var m = M(); m.torre = 0; Almacen.guardar(); pintar(); return !m.agotada; },
    iniciar: function () {
      fx = Retos.fx; var s = sitio(), ciudad = $('#ciudad');
      el = document.createElement('button'); el.type = 'button'; el.id = 'mina'; el.innerHTML = '<img src="assets/ciudad/mina.webp" alt="" draggable="false"><i class="mina-prog"></i>';
      el.style.left = pct(s.x, AN); el.style.top = pct(s.y, AL); el.style.width = pct(s.w, AN); ciudad.insertBefore(el, $('#escena')); el.addEventListener('click', extraer);
      badge = document.createElement('button'); badge.type = 'button'; badge.className = 'mina-boton'; var bz = Zonas.get('minaBoton'), bo = boca(); badge.style.left = pct(bz.x, AN); badge.style.top = pct(bz.y, AL); badge.addEventListener('click', extraer); $('#retosCapa').appendChild(badge);
      var ult = performance.now(), chispa = 0;
      setInterval(function () {
        var n = performance.now(), dt = Math.min(0.5, (n - ult) / 1000); ult = n; var pa = $('#pantalla-algoritmos'); if (!pa || pa.hidden || (window.Mundo && Mundo.muerto())) return;
        if (ocupada > 0) {
          ocupada -= dt; el.style.setProperty('--p', Math.min(1, 1 - ocupada / SEG).toFixed(2)); chispa -= dt;
          if (chispa <= 0) { chispa = 0.28; fx.estallido(bo.x + (Math.random() - 0.5) * 40, bo.y + (Math.random() - 0.5) * 26, Math.random() < 0.5 ? '#7ff5ff' : '#ffd27a', 7); Sonidos.efecto('chispa', cfg()); }
          if (ocupada <= 0) { ocupada = 0; el.style.setProperty('--p', 0); sacado(); }
        }
        pintar();
      }, 100);
      window.__mina = { M: M, extraer: extraer, despertar: despertar, ocupada: function () { return ocupada; } }; pintar();
    }
  };
})();
