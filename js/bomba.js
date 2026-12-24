/* La bomba: se lleva a los 3 robots, que la desactivan con 3 pruebas cronometradas (una por robot reparador),
   y entonces hay que elegir: 🌱 convertirla en una semilla (final bueno épico) o 💀 dejarla explotar (la bomba se descontrola
   por las calles, se detiene al azar, y si se hace clic en el carro se puede dirigir; al estallar destruye lo que tenga cerca).
   Las pruebas enseñan a propósito las ideas del nivel: secuencia, repetición (bucle) y condición (si… entonces). */
(function () {
  'use strict';
  var AN = 1344, AL = 756, TIEMPO_BOMBA = 100, RADIO = 190;
  var ov = null, caja = null, cuenta = null, activo = false, reloj = 0, pitido = 0, fx = null, aviso1 = false, aviso2 = false, muerta = false;
  var ROBOT = { rojo: { nombre: 'Robot rojo', idea: 'La secuencia', color: '#ff6a6a' }, azul: { nombre: 'Robot azul', idea: 'Repetir (bucle)', color: '#6aa8ff' }, amarillo: { nombre: 'Robot amarillo', idea: 'Si… entonces', color: '#ffd24a' } };
  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  function cfg() { return Almacen.estado.config; }
  function pct(v, t) { return (v / t * 100) + '%'; }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function crear(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }

  /* ---------- ventana ---------- */
  function abrir() {
    cerrar(); ov = crear('div', 'bomba-ov'); caja = crear('div', 'bomba-caja'); ov.appendChild(caja); document.body.appendChild(ov);
    ov.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    return caja;
  }
  function cerrar() { if (ov) { ov.remove(); ov = null; caja = null; } }
  function barra(seg) { return '<div class="bomba-barra"><i style="animation-duration:' + seg + 's"></i></div>'; }

  /* ---------- menú de las 3 pruebas ---------- */
  function panel() {
    var h = H(), c = abrir();
    var hechas = ['rojo', 'azul', 'amarillo'].filter(function (k) { return h.pruebas[k]; }).length;
    c.innerHTML = '<h2>💣 Desactivar la bomba</h2><p>Los tres robots reparadores la examinan. Cada uno te pone una prueba con tiempo. Supera las 3.</p><div class="bomba-robots"></div>' +
      '<div class="bomba-pie"><button type="button" class="bomba-sec" data-x="cerrar">Volver al mapa</button></div>';
    var fila = c.querySelector('.bomba-robots');
    ['rojo', 'azul', 'amarillo'].forEach(function (k) {
      var r = ROBOT[k], ok = h.pruebas[k], b = crear('button', 'bomba-robot' + (ok ? ' hecho' : ''), '<span class="rb" style="background-image:url(assets/ciudad/robot-' + k + '.webp)"></span><b>' + r.nombre + '</b><small>' + r.idea + '</small><em>' + (ok ? '✅ superada' : '▶ probar') + '</em>');
      b.type = 'button'; b.style.borderColor = r.color; b.disabled = !!ok; b.addEventListener('click', function () { prueba(k); }); fila.appendChild(b);
    });
    c.querySelector('[data-x=cerrar]').addEventListener('click', cerrar);
    if (hechas === 3) setTimeout(eleccion, 400);
  }

  /* ---------- las pruebas ---------- */
  function prueba(k) {
    var c = abrir(); c.innerHTML = '<h2>' + ROBOT[k].nombre + ': ' + ROBOT[k].idea + '</h2><div class="bomba-juego"></div>';
    var j = c.querySelector('.bomba-juego'), cierre = null, vivo = true, temporizadores = [];
    function t(fn, ms) { var id = setTimeout(function () { if (vivo) fn(); }, ms); temporizadores.push(id); return id; }
    function fin(ok) {
      if (!vivo) return; vivo = false; temporizadores.forEach(clearTimeout);
      if (ok) {
        var h = H(); h.pruebas[k] = true; Almacen.guardar(); Sonidos.efecto('carga', cfg());
        j.innerHTML = '<p class="bomba-gran">✅ ¡Prueba superada!</p>'; setTimeout(panel, 1100);
      } else {
        Sonidos.efecto('error', cfg()); j.innerHTML = '<p class="bomba-gran">⏱️ ¡Se acabó el tiempo o te equivocaste!</p><button type="button" class="bomba-prim">Intentar otra vez</button>';
        j.querySelector('button').addEventListener('click', function () { prueba(k); });
      }
    }
    if (k === 'rojo') pRojo(j, t, fin); else if (k === 'azul') pAzul(j, t, fin); else pAmarillo(j, t, fin);
  }
  // Rojo: SECUENCIA. Mira el orden de las flechas y repítelo.
  function pRojo(j, t, fin) {
    var F = ['⬆️', '⬇️', '⬅️', '➡️'], sec = [], i, paso = 0;
    for (i = 0; i < 4; i++) sec.push(rnd(4));
    j.innerHTML = '<p>Mira bien el orden de las flechas…</p><div class="bomba-seq"></div><div class="bomba-botones"></div><div class="bomba-nota"></div>';
    var s = j.querySelector('.bomba-seq'), bt = j.querySelector('.bomba-botones'), nota = j.querySelector('.bomba-nota');
    F.forEach(function (f, n) { var b = crear('button', 'bomba-tecla', f); b.type = 'button'; b.disabled = true; b.addEventListener('click', function () { tocar(n); }); bt.appendChild(b); });
    sec.forEach(function (n, k) { t(function () { s.textContent = F[n]; Sonidos.efecto('moneda', cfg()); }, 500 + k * 900); t(function () { s.textContent = ''; }, 500 + k * 900 + 600); });
    t(function () { s.textContent = '❓'; nota.innerHTML = 'Ahora tú, en el mismo orden (' + 8 + ' s)' + barra(8); bt.querySelectorAll('button').forEach(function (b) { b.disabled = false; }); t(function () { fin(false); }, 8000); }, 500 + 4 * 900);
    function tocar(n) { if (n !== sec[paso]) return fin(false); paso++; s.textContent = F.slice(0, 0).join('') + sec.slice(0, paso).map(function (x) { return F[x]; }).join(' '); Sonidos.efecto('moneda', cfg()); if (paso >= 4) fin(true); }
  }
  // Azul: REPETIR. «repetir 3 veces: 🔴 y luego 🔵»
  function pAzul(j, t, fin) {
    var paso = 0, total = 6;
    j.innerHTML = '<p class="bomba-codigo">repetir <b>3</b> veces:<br>&nbsp;&nbsp;pulsa 🔴<br>&nbsp;&nbsp;pulsa 🔵</p><div class="bomba-botones"></div><div class="bomba-nota">Vuelta <span>1</span> de 3 · 10 s' + barra(10) + '</div>';
    var bt = j.querySelector('.bomba-botones'), v = j.querySelector('.bomba-nota span');
    ['🔴', '🔵'].forEach(function (f, n) { var b = crear('button', 'bomba-tecla gran', f); b.type = 'button'; b.addEventListener('click', function () { tocar(n); }); bt.appendChild(b); });
    t(function () { fin(false); }, 10000);
    function tocar(n) { if (n !== paso % 2) return fin(false); paso++; v.textContent = Math.min(3, 1 + Math.floor(paso / 2)); Sonidos.efecto('moneda', cfg()); if (paso >= total) fin(true); }
  }
  // Amarillo: CONDICIÓN. Si la luz es verde → izquierda; si es roja → derecha.
  function pAmarillo(j, t, fin) {
    var ronda = 0, bien = 0, vivo = true, actual = 0, esperando = false;
    j.innerHTML = '<p class="bomba-codigo">si la luz es 🟢 → pulsa ⬅️<br>si no (es 🔴) → pulsa ➡️</p><div class="bomba-seq luz">⚪</div><div class="bomba-botones"></div><div class="bomba-nota">Ronda <span>1</span> de 5 · acierta 4 · <b class="ac">0</b> aciertos</div>';
    var l = j.querySelector('.luz'), bt = j.querySelector('.bomba-botones'), nr = j.querySelector('.bomba-nota span'), ac = j.querySelector('.ac');
    ['⬅️', '➡️'].forEach(function (f, n) { var b = crear('button', 'bomba-tecla gran', f); b.type = 'button'; b.addEventListener('click', function () { responder(n); }); bt.appendChild(b); });
    var tr = null;
    function nueva() {
      if (ronda >= 5) return fin(bien >= 4);
      actual = rnd(2); l.textContent = actual ? '🔴' : '🟢'; esperando = true; nr.textContent = ronda + 1;
      tr = t(function () { if (esperando) { esperando = false; ronda++; l.textContent = '⚪'; t(nueva, 450); } }, 2300);
    }
    function responder(n) {
      if (!esperando) return; esperando = false; clearTimeout(tr); ronda++;
      var ok = (n === 0 && actual === 0) || (n === 1 && actual === 1); if (ok) { bien++; Sonidos.efecto('moneda', cfg()); } else Sonidos.efecto('error', cfg());
      ac.textContent = bien; l.textContent = ok ? '✅' : '❌'; t(nueva, 520);
    }
    t(nueva, 900);
  }

  /* ---------- la elección ---------- */
  function eleccion() {
    var c = abrir(); c.classList.add('eleccion');
    c.innerHTML = '<h2>La bomba quedó desarmada…</h2><p>Los robots te miran. ¿Qué haces con ella?</p><div class="bomba-opciones">' +
      '<button type="button" class="op-planta"><span>🌱</span><b>Una semilla</b><small>Convertir su energía en vida</small></button>' +
      '<button type="button" class="op-calavera"><span>💀</span><b>Una calavera</b><small>Dejarla como estaba</small></button></div>';
    c.querySelector('.op-planta').addEventListener('click', function () { cerrar(); elegirPlanta(); });
    c.querySelector('.op-calavera').addEventListener('click', function () { cerrar(); elegirCalavera(); });
  }
  function elegirPlanta() {
    var h = H(); h.eleccion = 'planta'; h.bomba = 'descartada'; Almacen.guardar(); if (window.Carros) Carros.actualizar();
    finalEpico();
  }
  function elegirCalavera() {
    var h = H(); h.eleccion = 'calavera'; h.bomba = 'descontrolada'; Almacen.guardar();
    fx.melo('¡La bomba empezó a parpadear y el carro se escapó! Haz clic en él y llévalo al prado de arriba, lejos de los edificios: explotará en cualquier momento.');
    if (window.Carros) { Carros.actualizar(); Carros.descontrol(true); }
    iniciarCuenta(TIEMPO_BOMBA);
  }

  /* ---------- la cuenta atrás de la bomba descontrolada ---------- */
  // la mecha es AL AZAR: más larga si la ciudad está bien cuidada (promedio de estrellas); no se muestra el número, solo el peligro
  function fusible() { var prom = window.Salud ? Salud.estrellas() / 6 : 2.5; return (0.5 + Math.random()) * (0.7 + 0.12 * prom); }
  function haloPrado(on) {
    var cap = $('#retosCapa'); if (!cap) return;
    if (on && !halo) { halo = crear('div', 'halo-destino prado'); halo.setAttribute('aria-hidden', 'true'); var zp = Zonas.get('prado'); halo.style.left = pct(zp.x, AN); halo.style.top = pct(zp.y, AL); halo.style.width = pct((zp.r || 180) * 2, AN); cap.appendChild(halo); }
    if (halo) halo.hidden = !on;
  }
  function iniciarCuenta(seg) {
    seg = seg * fusible(); haloPrado(true);
    muerta = false; aviso1 = aviso2 = false;
    if (!cuenta) { cuenta = crear('div', 'bomba-cuenta'); $('#carrosCapa').appendChild(cuenta); }
    botonDesactivador(true); cuenta.hidden = false; reloj = seg; activo = true; pitido = 0; requestAnimationFrame(bucle); var u = performance.now(); bucle.ult = u;
  }
  function bucle(now) {
    if (!activo) return;
    var dt = Math.min(0.1, Math.max(0.001, (now - (bucle.ult || now)) / 1000)); bucle.ult = now;
    var pant = $('#pantalla-algoritmos');
    if (pant && !pant.hidden) reloj -= dt;                 // solo cuenta cuando se está mirando la ciudad
    var p = window.Carros && Carros.posCar();
    if (p && cuenta) { cuenta.style.left = pct(p.x, AN); cuenta.style.top = pct(p.y - 44, AL); cuenta.textContent = reloj < 20 ? '💣 ‼️' : '💣 ⚠️'; cuenta.classList.toggle('urge', reloj < 20); }
    pitido -= dt; if (pitido <= 0 && pant && !pant.hidden) { pitido = reloj < 20 ? 0.45 : (reloj < 50 ? 0.8 : 1.3); Sonidos.efecto('moneda', cfg()); }
    if (reloj < TIEMPO_BOMBA - 22 && !aviso1) { aviso1 = true; fx.melo('Haz clic en el carro de la bomba y llévalo por la calle hasta el prado de arriba, lejos de los edificios. Déjalo ahí: explotará cuando menos lo esperes.'); }
    if (reloj < 25 && !aviso2) { aviso2 = true; fx.melo('¡Está a punto de estallar!'); }
    if (reloj <= 0) { activo = false; explotar(); return; }
    requestAnimationFrame(bucle);
  }
  /* ---------- robot desactivador (se desbloquea con 5★ en Ingeniería, Biología y Lenguaje) ---------- */
  var btnD = null, halo = null;
  function botonDesactivador(on) {
    if (on && window.Salud && Salud.desactivadorListo()) {
      if (!btnD) { btnD = crear('button', 'bomba-desact', ''); btnD.type = 'button'; btnD.addEventListener('click', ofrecerDesactivador); document.body.appendChild(btnD); }
      btnD.textContent = '🤖 Llamar al robot desactivador (' + Salud.probDesactivar() + '% de éxito)'; btnD.hidden = false;
    } else if (btnD) btnD.hidden = true;
  }
  function ofrecerDesactivador() {
    var c = abrir(), p = Salud.probDesactivar();
    c.innerHTML = '<h2>🤖 Robot desactivador</h2><p>Va por la bomba y trata de desarmarla. Su éxito depende de tus estrellas, de la Tierra y del Cielo: <b>' + p + '%</b>. Si falla, la bomba explota.</p><div class="bomba-pie"><button type="button" class="bomba-prim" data-x="si">Enviar al robot</button><button type="button" class="bomba-sec" data-x="no">Lo haré yo</button></div>';
    c.querySelector('[data-x=no]').addEventListener('click', cerrar);
    c.querySelector('[data-x=si]').addEventListener('click', function () {
      c.innerHTML = '<h2>🤖 Trabajando…</h2><p class="bomba-gran">🤖 ➜ 💣</p>' + barra(2.4); Sonidos.efecto('carga', cfg());
      setTimeout(function () { var ok = Math.random() * 100 < p; cerrar(); if (ok) desactivadoPorRobot(); else { fx.melo('El robot no lo logró…'); activo = false; explotar(); } }, 2500);
    });
  }
  function desactivadoPorRobot() {
    if (muerta) return; activo = false; if (cuenta) cuenta.hidden = true; if (btnD) btnD.hidden = true; haloPrado(false);
    if (window.Carros) Carros.calmar();
    elegirPlanta();
  }
  function explotar() {
    if (muerta) return; muerta = true; if (cuenta) cuenta.hidden = true; if (btnD) btnD.hidden = true; haloPrado(false);
    var h = H();
    Carros.estallarBomba(function (x, y) {
      h.bomba = 'explotada'; h.finales.malo = true; h.objetos = true;
      var tocados = Carros.edificiosCerca(x, y, RADIO);
      tocados.forEach(function (id) { if (h.destruidos.indexOf(id) < 0) h.destruidos.push(id); });
      Almacen.guardar();
      if (window.Ciudad) Ciudad.actualizar();
      setTimeout(function () {
        fx.aviso({ icono: '💥', titulo: tocados.length ? 'La explosión destruyó ' + tocados.length + (tocados.length === 1 ? ' edificio' : ' edificios') : 'Explotó en un lugar vacío', texto: tocados.length ? 'Los edificios destruidos conservan sus estrellas, pero ya no se puede entrar. Algo se mueve en el edificio de los robots…' : 'Dejó un cráter, pero no destruyó nada. Aun así, de los 3 robots salen unos robots extraños…' });
        if (window.Apoc) Apoc.iniciar();
      }, 2600);
    });
  }

  /* ---------- final bueno épico ---------- */
  function finalEpico() {
    if (window.Torre) Torre.esperanza();
    var h = H(); h.finales.bueno = true; h.torreRota = false; h.corrupcion = null; Almacen.finalVisto('semilla'); Almacen.guardar(); if (window.Apoc) Apoc.finales();
    var ciudad = $('#ciudad'); ciudad.classList.add('fiesta');
    if (window.Ciudad) Ciudad.actualizar(); if (window.Torre) Torre.actualizar();
    fx.destello('#fff6c0', 1600); Sonidos.efecto('melodia', cfg()); fx.temblor(500);
    var p = Carros.posCar() || { x: 672, y: 500 };
    // la bomba se abre y brota una planta
    var planta = crear('div', 'brota-planta', '🌱'); planta.style.left = pct(p.x, AN); planta.style.top = pct(p.y - 10, AL); $('#carrosCapa').appendChild(planta);
    setTimeout(function () { planta.textContent = '🌳'; planta.classList.add('gran'); }, 1500);
    var titulo = crear('div', 'epico-titulo'); document.body.appendChild(titulo);
    function dec(txt, ms) { setTimeout(function () { titulo.textContent = txt; titulo.classList.remove('v'); void titulo.offsetWidth; titulo.classList.add('v'); }, ms); }
    dec('La bomba se abrió… y era una semilla', 300); dec('Los edificios se encienden', 3600); dec('Los robots, los carros y los cultivos celebran', 7000); dec('¡La ciudad entera florece!', 10500);
    // fuegos artificiales, estrellas fugaces, aves y cosecha por todas partes
    var colores = ['#ffe680', '#7ff5ff', '#ff9ad0', '#9dff8a', '#ffffff', '#ffb347'], k = 0;
    var fuegos = setInterval(function () { fx.estallido(120 + Math.random() * 1100, 60 + Math.random() * 230, colores[k++ % colores.length], 34); Sonidos.efecto('chispa', cfg()); if (k > 34) clearInterval(fuegos); }, 420);
    setTimeout(function () { fx.lluvia(24); if (window.Aves) { Aves.bandada(); setTimeout(Aves.bandada, 2500); setTimeout(Aves.bandada, 5000); } }, 3600);
    var cosecha = setInterval(function () { if (window.Carros) Carros.cosechaFiesta(); k++; if (k > 70) clearInterval(cosecha); }, 230);
    var rayos = setInterval(function () { Object.keys(Carros.EDIF()).forEach(function (id) { var e = Carros.EDIF()[id]; fx.rayo(e.cx, e.cy - e.w * 0.6, 672 + (Math.random() - 0.5) * 30, 140, Math.random() < 0.5 ? '#7ff5ff' : '#fff6a0'); }); k++; if (k > 96) clearInterval(rayos); }, 700);
    setTimeout(function () { fx.onda(672, 430, 1100, 2.2, '#fff6c0', 7); fx.estallido(672, 130, '#ffe680', 130); fx.temblor(700); Sonidos.efecto('pulso', cfg()); }, 10500);
    setTimeout(function () {
      titulo.remove();
      var c = abrir(); c.classList.add('fin-bueno');
      c.innerHTML = '<h1>🌟 ¡Final bueno! 🌟</h1><p>Elegiste dar vida a la bomba. La energía se volvió semilla, los robots cuidaron las cosechas y la ciudad quedó llena de comida y de luz. Entendiste que una secuencia, una repetición y una condición bien pensadas pueden resolver hasta los problemas más peligrosos.</p><div class="bomba-pie"><button type="button" class="bomba-prim" data-x="seguir">Seguir explorando</button><button type="button" class="bomba-sec" data-x="menu">Volver al menú</button></div>';
      c.querySelector('[data-x=seguir]').addEventListener('click', cerrar);
      c.querySelector('[data-x=menu]').addEventListener('click', function () { cerrar(); var b = $('#algoCasa') || $('.algo-botones button'); if (b) b.click(); });
    }, 13200);
  }

  window.Bomba = {
    iniciar: function () {
      fx = Retos.fx;
      window.__bomba = { desactivador: ofrecerDesactivador, robotOk: desactivadoPorRobot, panel: panel, prueba: prueba, eleccion: eleccion, finalEpico: finalEpico, explotar: explotar, reloj: function () { return reloj; }, fijarReloj: function (s) { reloj = s; }, cerrar: cerrar, activo: function () { return activo; } };
      if (H().bomba === 'descontrolada') setTimeout(function () { Carros.descontrol(true); iniciarCuenta(Math.max(25, TIEMPO_BOMBA / 2)); }, 600);
    },
    // el carro con la bomba llegó al Taller de Ética
    llegada: function () { if (H().bomba !== 'cargada') return; fx.melo('¡Llegaste con la bomba! Los robots reparadores la revisan: te darán 3 pruebas.'); setTimeout(panel, 1200); },
    panel: panel, cerrar: cerrar, calavera: elegirCalavera
  };
})();
