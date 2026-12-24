/* La bomba: se lleva a los 3 robots, que la desactivan con 3 pruebas cronometradas (una por robot reparador),
   y entonces hay que elegir: 🌱 convertirla en una semilla (final bueno épico) o 💀 dejarla explotar (la bomba se descontrola
   por las calles, se detiene al azar, y si se hace clic en el carro se puede dirigir; al estallar destruye lo que tenga cerca).
   Las pruebas enseñan a propósito las ideas del nivel: secuencia, repetición (bucle) y condición (si… entonces). */
(function () {
  'use strict';
  var AN = 1344, AL = 756, TIEMPO_BOMBA = 100, RADIO = 190;
  var btnD = null, halo = null, ov = null, caja = null, cuenta = null, activo = false, reloj = 0, pitido = 0, fx = null, aviso1 = false, aviso2 = false, muerta = false;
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
    var hechas = ['rojo', 'azul', 'amarillo'].filter(function (k) { return h.pruebas[k] >= 3; }).length, er = h.errores || 0;
    c.innerHTML = '<h2>💣 Desactivar la bomba</h2><p>Los tres robots reparadores la examinan. Cada uno tiene <b>3 pruebas</b>, cada vez más difíciles: son 9 en total. En todas juntas solo puedes equivocarte <b>3 veces</b>.</p><p class="bomba-errores" aria-label="Errores: ' + er + ' de 3">Errores: ' + '❌'.repeat(Math.min(3, er)) + '⚪'.repeat(Math.max(0, 3 - er)) + '</p><div class="bomba-robots"></div>' +
      '<div class="bomba-pie"><button type="button" class="bomba-sec" data-x="cerrar">Volver al mapa</button></div>';
    var fila = c.querySelector('.bomba-robots');
    ['rojo', 'azul', 'amarillo'].forEach(function (k) {
      var r = ROBOT[k], n = h.pruebas[k], ok = n >= 3, b = crear('button', 'bomba-robot' + (ok ? ' hecho' : ''), '<span class="rb" style="background-image:url(assets/ciudad/robot-' + k + '.webp)"></span><b>' + r.nombre + '</b><small>' + r.idea + '</small><em>' + '●'.repeat(n) + '○'.repeat(3 - n) + (ok ? ' ✅' : ' ▶ prueba ' + (n + 1)) + '</em>');
      b.type = 'button'; b.style.borderColor = r.color; b.disabled = !!ok; b.addEventListener('click', function () { prueba(k); }); fila.appendChild(b);
    });
    c.querySelector('[data-x=cerrar]').addEventListener('click', cerrar);
    if (hechas === 3) setTimeout(eleccion, 400);
  }

  /* ---------- las pruebas ---------- */
  function prueba(k) {
    var nv = Math.min(2, H().pruebas[k]), c = abrir(); c.innerHTML = '<h2>' + ROBOT[k].nombre + ': ' + ROBOT[k].idea + ' (' + (nv + 1) + ' de 3)</h2><div class="bomba-juego"></div>';
    var j = c.querySelector('.bomba-juego'), cierre = null, vivo = true, temporizadores = [];
    function t(fn, ms) { var id = setTimeout(function () { if (vivo) fn(); }, ms); temporizadores.push(id); return id; }
    function fin(ok, porque) {
      if (!vivo) return; vivo = false; temporizadores.forEach(clearTimeout);
      if (ok) {
        var h = H(); h.pruebas[k] = nv + 1; Almacen.guardar(); Sonidos.efecto('carga', cfg());
        j.innerHTML = '<p class="bomba-gran">✅ ¡Prueba superada!</p>'; setTimeout(function () { if (h.pruebas[k] < 3) prueba(k); else panel(); }, 1100);
      } else {
        var he = H(); if (porque === 'tiempo') { Sonidos.efecto('error', cfg()); j.innerHTML = '<p class="bomba-gran">⏱️ Se acabó el tiempo</p><p>No cuenta como error. Respira y vuelve a intentarlo.</p><button type="button" class="bomba-prim">Otra vez</button>'; j.querySelector('button').addEventListener('click', function () { prueba(k); }); return; }
        he.errores = (he.errores || 0) + 1; Almacen.guardar(); Sonidos.efecto('error', cfg()); fx.temblor(260);
        if (he.errores > 3) { j.innerHTML = '<p class="bomba-gran">💥 ¡Demasiados errores! La bomba se activó…</p>'; setTimeout(activadaPorError, 1600); return; }
        var q = 3 - he.errores; j.innerHTML = '<p class="bomba-gran">❌ Casi</p><p>' + (porque || '') + '</p><p>' + (q ? 'Te queda' + (q > 1 ? 'n ' + q + ' errores' : ' 1 error') + ' más.' : 'Un error más y la bomba se activa.') + '</p><button type="button" class="bomba-prim">Intentar otra vez</button>';
        j.querySelector('button').addEventListener('click', function () { prueba(k); });
      }
    }
    if (k === 'rojo') pRojo(j, t, fin, nv); else if (k === 'azul') pAzul(j, t, fin, nv); else pAmarillo(j, t, fin, nv);
  }
  // se pasó de errores: a veces explota allí mismo; a veces da un rato corto para alejarla
  function activadaPorError() {
    cerrar(); if (H().bomba !== 'cargada') return; var aqui = window.__errorAqui === undefined ? Math.random() < 0.35 : window.__errorAqui;
    if (aqui) { fx.melo('¡La bomba no dio tiempo!'); muerta = false; setTimeout(explotar, 900); return; }
    elegirCalavera(0.55);
  }
  function calma() { return { facil: 2, media: 1.4, dificil: 1 }[cfg().dificultad] || 1.4; }
  // Rojo: SECUENCIA. Mira el orden de las flechas y repítelo.
  function pRojo(j, t, fin, nv) {
    var F = ['⬆️', '⬇️', '⬅️', '➡️'], sec = [], i, paso = 0, L = 3 + nv, seg = Math.round((6 + nv * 2) * calma()), ver = 900 - nv * 130;
    for (i = 0; i < L; i++) sec.push(rnd(4));
    j.innerHTML = '<p>Mira bien el orden de las flechas…</p><div class="bomba-seq"></div><div class="bomba-botones"></div><div class="bomba-nota"></div>';
    var s = j.querySelector('.bomba-seq'), bt = j.querySelector('.bomba-botones'), nota = j.querySelector('.bomba-nota');
    F.forEach(function (f, n) { var b = crear('button', 'bomba-tecla', f); b.type = 'button'; b.disabled = true; b.addEventListener('click', function () { tocar(n); }); bt.appendChild(b); });
    sec.forEach(function (n, k) { t(function () { s.textContent = F[n]; Sonidos.efecto('moneda', cfg()); }, 500 + k * ver); t(function () { s.textContent = ''; }, 500 + k * ver + ver * 0.68); });
    t(function () { s.textContent = '❓'; nota.innerHTML = 'Ahora tú, en el mismo orden (' + seg + ' s)' + barra(seg); bt.querySelectorAll('button').forEach(function (b) { b.disabled = false; }); t(function () { fin(false, 'tiempo'); }, seg * 1000); }, 500 + L * ver);
    function tocar(n) { if (n !== sec[paso]) return fin(false, 'En el paso ' + (paso + 1) + ' seguía ' + F[sec[paso]] + '.'); paso++; s.textContent = F.slice(0, 0).join('') + sec.slice(0, paso).map(function (x) { return F[x]; }).join(' '); Sonidos.efecto('moneda', cfg()); if (paso >= L) fin(true); }
  }
  // Azul: REPETIR. «repetir 3 veces: 🔴 y luego 🔵»
  function pAzul(j, t, fin, nv) {
    var D = ['🔴', '🔵'], pat = [[0, 1], [0, 1, 1], [0, 0, 1]][nv], rep = [2, 3, 4][nv], seg = Math.round([8, 11, 13][nv] * calma()), paso = 0, total = pat.length * rep;
    j.innerHTML = '<p class="bomba-codigo">repetir <b>' + rep + '</b> veces:' + pat.map(function (x) { return '<br>&nbsp;&nbsp;pulsa ' + D[x]; }).join('') + '</p><div class="bomba-botones"></div><div class="bomba-nota">Vuelta <span>1</span> de ' + rep + ' · ' + seg + ' s' + barra(seg) + '</div>';
    var bt = j.querySelector('.bomba-botones'), v = j.querySelector('.bomba-nota span');
    D.forEach(function (f, n) { var b = crear('button', 'bomba-tecla gran', f); b.type = 'button'; b.addEventListener('click', function () { tocar(n); }); bt.appendChild(b); });
    t(function () { fin(false, 'tiempo'); }, seg * 1000);
    function tocar(n) { if (n !== pat[paso % pat.length]) return fin(false, 'Ibas en la vuelta ' + (1 + Math.floor(paso / pat.length)) + ': seguía ' + D[pat[paso % pat.length]] + '.'); paso++; v.textContent = Math.min(rep, 1 + Math.floor(paso / pat.length)); Sonidos.efecto('moneda', cfg()); if (paso >= total) fin(true); }
  }
  // Amarillo: CONDICIÓN. Si la luz es verde → izquierda; si es roja → derecha.
  function pAmarillo(j, t, fin, nv) {
    var tres = nv === 2, total = 3 + nv, espera = [2500, 2100, 1900][nv] * calma(), LUZ = ['🟢', '🔴', '🟡'], ronda = 0, bien = 0, vivo = true, actual = 0, esperando = false;
    j.innerHTML = '<p class="bomba-codigo">si la luz es 🟢 → pulsa ⬅️<br>' + (tres ? 'si no, si es 🔴 → pulsa ➡️<br>si no (es 🟡) → pulsa ⬆️' : 'si no (es 🔴) → pulsa ➡️') + '</p><div class="bomba-seq luz">⚪</div><div class="bomba-botones"></div><div class="bomba-nota">Ronda <span>1</span> de ' + total + ' · acierta ' + (nv ? total - 1 : total) + ' · <b class="ac">0</b> aciertos</div>';
    var l = j.querySelector('.luz'), bt = j.querySelector('.bomba-botones'), nr = j.querySelector('.bomba-nota span'), ac = j.querySelector('.ac');
    (tres ? ['⬅️', '➡️', '⬆️'] : ['⬅️', '➡️']).forEach(function (f, n) { var b = crear('button', 'bomba-tecla gran', f); b.type = 'button'; b.addEventListener('click', function () { responder(n); }); bt.appendChild(b); });
    var tr = null;
    function nueva() {
      if (ronda >= total) return fin(bien >= (nv ? total - 1 : total), 'Acertaste ' + bien + ' de ' + total + '. Lee otra vez: SI la luz es 🟢, ENTONCES ⬅️.');
      actual = rnd(tres ? 3 : 2); l.textContent = LUZ[actual]; l.dataset.a = actual; esperando = true; nr.textContent = ronda + 1;
      tr = t(function () { if (esperando) { esperando = false; ronda++; l.textContent = '⚪'; t(nueva, 450); } }, espera);
    }
    function responder(n) {
      if (!esperando) return; esperando = false; clearTimeout(tr); ronda++;
      var ok = n === actual; if (ok) { bien++; Sonidos.efecto('moneda', cfg()); } else Sonidos.efecto('error', cfg());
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
    var h = H(); if (h.bomba !== 'cargada' || sujeta) return;   // otra cosa ya resolvió la bomba
    h.eleccion = 'planta'; h.bomba = 'descartada'; Almacen.guardar(); if (window.Carros) Carros.actualizar();
    if (window.Salud && Salud.tierra() < 50) { h.semilla = true; Almacen.guardar(); fx.aviso({ icono: '🌱', titulo: 'La semilla está dormida', texto: 'Necesita un campo cuidado. Cuando la Tierra llegue a 50, despertará.' }); return; }
    finalEpico();
  }
  function elegirCalavera(corta) {
    var h = H(); if (h.bomba !== 'cargada' || sujeta) return; h.eleccion = 'calavera'; h.bomba = 'descontrolada'; Almacen.guardar();
    fx.melo('¡La bomba empezó a parpadear y el carro se escapó! Haz clic en él y llévalo al prado de arriba, lejos de los edificios: explotará en cualquier momento.');
    if (window.Carros) { Carros.actualizar(); Carros.descontrol(true); }
    iniciarCuenta(TIEMPO_BOMBA * (corta > 0 ? corta : 1));
  }

  /* ---------- la cuenta atrás de la bomba descontrolada ---------- */
  // la mecha es AL AZAR: más larga si la ciudad está bien cuidada (promedio de estrellas); no se muestra el número, solo el peligro
  function fusible() { var prom = window.Salud ? Salud.estrellas() / 6 : 2.5; return (0.5 + Math.random()) * (0.7 + 0.12 * prom); }
  function haloPrado(on) {
    var cap = $('#retosCapa'); if (!cap) return;
    if (on && !halo) { halo = crear('div', 'halo-prado', '<svg viewBox="0 0 1344 756" preserveAspectRatio="none">' + Zonas.get('pradoSeguro').map(function (P) { return '<polygon points="' + P.map(function (q) { return q.join(','); }).join(' ') + '"/>'; }).join('') + '</svg>'); halo.setAttribute('aria-hidden', 'true'); cap.appendChild(halo); }
    if (halo) halo.hidden = !on;
  }
  function iniciarCuenta(seg) {
    seg = seg * fusible(); haloPrado(true); sujeta = false;
    muerta = false; aviso1 = aviso2 = false;
    if (!cuenta) { cuenta = crear('div', 'bomba-cuenta'); $('#carrosCapa').appendChild(cuenta); }
    botonDesactivador(true); cuenta.hidden = false; reloj = seg; activo = true; pitido = 0; requestAnimationFrame(bucle); var u = performance.now(); bucle.ult = u;
  }
  function bucle(now) {
    if (!activo) return;
    var dt = Math.min(0.1, Math.max(0.001, (now - (bucle.ult || now)) / 1000)); bucle.ult = now;
    var pant = $('#pantalla-algoritmos');
    if (pant && !pant.hidden && !document.querySelector('.ret-aviso, .bomba-ov')) reloj -= dt;                 // solo cuenta cuando se está mirando la ciudad
    var p = window.Carros && Carros.posCar();
    if (p && cuenta) { cuenta.style.left = pct(p.x, AN); cuenta.style.top = pct(p.y - 44, AL); cuenta.textContent = reloj < 20 ? '💣 ‼️' : '💣 ⚠️'; cuenta.classList.toggle('urge', reloj < 20); }
    pitido -= dt; if (pitido <= 0 && pant && !pant.hidden) { pitido = periodo(); Sonidos.efecto('moneda', cfg()); }
    if (reloj < TIEMPO_BOMBA - 22 && !aviso1) { aviso1 = true; fx.melo('Haz clic en el carro de la bomba y llévalo por la calle hasta el prado de arriba, lejos de los edificios. Déjalo ahí: explotará cuando menos lo esperes.'); }
    if (reloj < 25 && !aviso2) { aviso2 = true; fx.melo('¡Está a punto de estallar!'); }
    if (reloj <= 0) { activo = false; explotar(); return; }
    requestAnimationFrame(bucle);
  }
  // cada cuánto parpadea y pita: cuanto menos tiempo queda, más rápido (sin mostrar el número)
  function periodo() { return activo ? Math.max(0.16, Math.min(1.5, 0.12 + reloj / 48)) : Math.max(0.7, 1.7 - espera / 100); }
  /* La vagoneta late según el tiempo que le queda. Tocarla irradia: mientras se arrastra, la ciudad pierde energía y estrellas, y la mecha corre más. */
  var sujeta = false, faseL = 0, tRad = 0, tEst = 3, aviso3 = false;
  function latido() {
    var b = H().bomba, con = b === 'cargada' || b === 'descontrolada', pa = $('#pantalla-algoritmos'), ver = pa && !pa.hidden, toca = con && ver && !sujeta && window.Carros && Carros.arrastraBomba();
    if (con && ver) { faseL = (faseL + 0.05 / (sujeta ? 1.8 : periodo())) % 1; Carros.brillo(Math.pow(0.5 + 0.5 * Math.cos(faseL * 6.2832), 3)); } else if (faseL) { faseL = 0; if (window.Carros) Carros.brillo(0); }
    document.body.classList.toggle('radiacion', !!toca); if (con && ver && !sujeta && !activo) botonDesactivador(true); else if (!con && btnD && !btnD.hidden) btnD.hidden = true;
    if (!toca) { tEst = Math.max(tEst, 1.5); return; } radiar(0.05);
  }
  function radiar(dt) {
    var ids = Object.keys(Carros.EDIF()), p = Carros.posCar(), a = Almacen.estado.actividades; if (!p) return;
    if (!aviso3) { aviso3 = true; fx.melo('☢️ ¡La bomba irradia! Mientras la muevas pesa mucho, la ciudad pierde energía y estrellas, y la mecha corre más rápido.'); }
    if (activo) reloj -= dt * 1.4; else espera += dt * 3;
    tRad -= dt; if (tRad <= 0) { tRad = 0.8; var id = ids[rnd(ids.length)]; if (window.Energia) Energia.dano(id, 4); fx.onda(p.x, p.y, 70, 0.8, '#9dff6a', 2); }
    tEst -= dt; if (tEst <= 0) { tEst = 4.5; var con = ids.filter(function (i) { return a[i].estrellas > (i === 'robots' ? 3 : 0) || (window.Cristal && Cristal.prestada(i)); });   // nunca le quita a Ética las 3★ que hacen falta para desarmarla
      if (con.length) { var q = con[rnd(con.length)], e = Carros.EDIF()[q]; if (!(window.Cristal && Cristal.quitar(q))) a[q].estrellas--; Almacen.guardar(); flota('☢️ −1 ⭐', e.cx, e.cy - e.w * 0.3); Sonidos.efecto('error', cfg()); if (window.Ciudad) Ciudad.actualizar(); if (window.Salud) Salud.actualizar(); } }
  }
  function flota(t, x, y) { var f = crear('span', 'mas-uno', t); f.style.left = pct(x, AN); f.style.top = pct(y, AL); $('#torreCapa').appendChild(f); setTimeout(function () { f.remove(); }, 1500); }

  /* ---------- daño según la distancia ----------
     Pegado a la explosión: destruido, sin estrellas y sin cristal. Cerca: pierde 3, 2 o 1 estrella según el radio; si queda en 0 también pierde
     el cristal y hay que volver a energizarlo. Lejos: nada. */
  var RADIOS = [50, 100, 150, 200];
  function danoRadial(x, y, k) {
    var E = Carros.EDIF(), h = H(), a = Almacen.estado.actividades, r = { destruidos: [], tocados: [] }; k = k || 1;
    Object.keys(E).forEach(function (id) {
      var e = E[id]; if (h.destruidos.indexOf(id) >= 0) return; var d = Math.max(0, Math.hypot(e.cx - x, (e.cy + e.w * 0.15 - y) * 1.3) - e.w * 0.35) / k;
      if (d > RADIOS[3]) return; var n = d <= RADIOS[0] ? 5 : (d <= RADIOS[1] ? 3 : (d <= RADIOS[2] ? 2 : 1)), antes = a[id].estrellas;
      a[id].estrellas = Math.max(0, antes - n); if (n === 5) { h.destruidos.push(id); r.destruidos.push(id); } else r.tocados.push(id);
      var cr = a[id].estrellas === 0 && Carros.quitarCristal(id);
      setTimeout(function () { flota(n === 5 ? '💥' : (antes ? '−' + Math.min(n, antes) + ' ⭐' : '') + (cr ? ' 💎✖' : ''), e.cx, e.cy - e.w * 0.35); }, 700);
    });
    if (Math.hypot(672 - x, (430 - y) * 1.3) < 190 * k && window.Energia) Object.keys(E).forEach(function (id) { Energia.dano(id, 40); });   // le pegó a la torre: toda la ciudad pierde energía
    Almacen.guardar(); if (window.Ciudad) Ciudad.actualizar(); if (window.Salud) Salud.actualizar(); return r;
  }
  /* ---------- robot de Ética (se desbloquea con 5★ en Ética) ---------- */
  
  function botonDesactivador(on) {
    if (on && window.Salud && Salud.desactivadorListo() && !(window.Etica && Etica.activo()) && !document.querySelector('.bomba-ov')) {
      if (!btnD) { btnD = crear('button', 'bomba-desact', ''); btnD.type = 'button'; btnD.addEventListener('click', ofrecerDesactivador); document.body.appendChild(btnD); }
      btnD.textContent = '🤖 Llamar al robot desactivador (' + Salud.probDesactivar() + '% de éxito)'; btnD.hidden = false;
    } else if (btnD) btnD.hidden = true;
  }
  function ofrecerDesactivador() {
    var c = abrir(), p = Salud.probDesactivar();
    c.innerHTML = '<img class="foto-etica" alt="" src="assets/ciudad/robot-etica-accion.webp"><h2>Robot de Ética</h2><p>' + (H().etica === 'listo' ? 'Está dormido en el taller, listo para salir.' : 'Los otros robots lo construyen: tarda un rato.') + ' Después busca la vagoneta, la lleva a la parte de arriba del mapa y trata de desarmarla. Su éxito depende de tus estrellas, de la Tierra y del Cielo: <b>' + p + '%</b>. Si falla, la bomba explota y lo destruye.</p><div class="bomba-pie"><button type="button" class="bomba-prim" data-x="si">Enviar al robot</button><button type="button" class="bomba-sec" data-x="no">Lo haré yo</button></div>';
    c.querySelector('[data-x=no]').addEventListener('click', cerrar);
    c.querySelector('[data-x=si]').addEventListener('click', function () {
      cerrar(); Etica.llamar(); if (btnD) btnD.hidden = true;
    });
  }
  // el robot de Ética la tiene: la mecha se detiene mientras la lleva
  function sujetarBomba() { cerrar(); sujeta = true; activo = false; espera = 0; if (cuenta) cuenta.hidden = true; if (btnD) btnD.hidden = true; haloPrado(false); }
  // la desarmó: no explota y lo que aprendió mejora la ciudad
  function desactivadoPorRobot() {
    if (muerta) return; sujetarBomba(); sujeta = false; var h = H(); h.bomba = 'descartada'; h.mejoras = Math.min(60, (h.mejoras || 0) + 12);
    if (window.Carros) { Carros.calmar(); Carros.actualizar(); } Object.keys(Carros.EDIF()).forEach(function (id) { if (window.Energia) Energia.recargar(id, 40); }); if (window.Salud) Salud.subeCielo(8); Almacen.guardar();
    var p = Carros.posCar() || Carros.pad(); fx.onda(p.x, p.y, 260, 1.4, '#7dffb0', 5); fx.estallido(p.x, p.y - 14, '#7dffb0', 60); fx.destello('#bfffd0', 700); Sonidos.efecto('final', cfg()); if (window.Ciudad) Ciudad.actualizar();
    setTimeout(function () { fx.aviso({ icono: '<img class="foto-etica" alt="" src="assets/ciudad/robot-etica-accion.webp">', titulo: '¡Bomba desarmada!', texto: 'Lo logró gracias a lo que estudiaste. Toda la ciudad ganó energía.' }); }, 900);
  }
  function explotar() {
    if (muerta || (H().bomba !== 'cargada' && H().bomba !== 'descontrolada')) return; muerta = true; sujeta = false; activo = false; if (cuenta) cuenta.hidden = true; if (btnD) btnD.hidden = true; haloPrado(false);
    var h = H();
    Carros.estallarBomba(function (x, y) {
      h.bomba = 'explotada'; h.finales.malo = true; h.objetos = true;
      var tb = window.Mina && Mina.tipo(), dx0 = x, dy0 = y, dano = danoRadial(x, y, tb ? Mina.TIPOS[tb].radio / RADIO : 1), tocados = dano.destruidos, cerca = dano.tocados; h.errores = 0; if (window.Nunca) Nunca.empezar(x, y, tocados.concat(cerca));
      if (tb === 'antimateria' && window.Energia) Object.keys(Carros.EDIF()).forEach(function (id) { Energia.dano(id, 35); });
      if (tb === 'gravitatoria') Carros.golpear(x, y, 520, 9999);
      if (tb === 'mutagena' && window.Cosecha) Cosecha.dañar(99);
      if (tb) { h.mapaBomba = { t: tb, v: 1 }; ponerMapa(); }
      Almacen.guardar();
      if (window.Ciudad) Ciudad.actualizar();
      setTimeout(function () {
        fx.aviso({ icono: '💥', titulo: tocados.length ? 'La explosión destruyó ' + tocados.length + (tocados.length === 1 ? ' edificio' : ' edificios') : (cerca.length ? 'La onda golpeó ' + cerca.length + (cerca.length === 1 ? ' edificio' : ' edificios') : 'Explotó lejos de todo'), texto: (tocados.length || cerca.length ? 'Se apagaron estrellas del mapa, pero lo que aprendiste no se pierde. ' : 'Ningún edificio perdió nada. ') + 'Salen robots a reparar. Ayúdalos: juega, siembra o reparte fruta.' });
        if (window.Apoc) Apoc.iniciar();
      }, 6500);   // antes deja ver cómo quedó el paisaje
    });
  }

  /* ---------- el paisaje que deja cada bomba: se cura con el tiempo y, sobre todo, estudiando ---------- */
  var mapaEl = null;
  function ponerMapa() {
    var m = H().mapaBomba; if (!mapaEl) { var ref = $('.ciu-destruido'); if (!ref) return; mapaEl = crear('div', 'ciu-bomba'); mapaEl.setAttribute('aria-hidden', 'true'); ref.parentNode.insertBefore(mapaEl, ref); }
    if (!m || m.v <= 0) { mapaEl.style.opacity = 0; return; }
    if (mapaEl.dataset.t !== m.t) { mapaEl.dataset.t = m.t; mapaEl.style.backgroundImage = 'url(assets/ciudad/mapa-' + m.t + '.webp)'; }
    mapaEl.style.opacity = Math.min(1, m.v * 1.15).toFixed(3);
  }
  function curarMapa(d) { var h = H(); if (!h.mapaBomba) return; h.mapaBomba.v = Math.max(0, h.mapaBomba.v - d); if (h.mapaBomba.v <= 0) h.mapaBomba = null; ponerMapa(); }
  /* ---------- la bomba de la mina no espera para siempre ----------
     Tras 90 s de calma, cada minuto puede despertar: 25 % menos 4 % por cada estrella de promedio (mínimo 3 %).
     Si la dejaron en el prado de arriba estalla allí, lejos de todo; si no, la vagoneta se descontrola. */
  var espera = 0, tMapa = 0;
  function cadaSegundo() {
    var pa = $('#pantalla-algoritmos'); if (!pa || pa.hidden) return; var h = H();
    if (h.semilla && !document.querySelector('.ret-aviso, .bomba-ov') && !(h.apoc && h.apoc.fase) && !h.corrupcion && window.Salud && Salud.tierra() >= 50) { h.semilla = false; finalEpico(); return; }
    if (h.mapaBomba && !(h.apoc && h.apoc.fase)) { curarMapa(1 / 480); if (++tMapa % 10 === 0) Almacen.guardar(); }
    if (h.bomba !== 'cargada' || !(window.Mina && Mina.tipo())) { espera = 0; return; }
    if (document.querySelector('.bomba-ov, .ret-aviso') || (h.corrupcion)) return;
    if (sujeta) return; if (++espera < 90) return;
    if (Math.random() < riesgo() / 60 || espera > 240) despertarBomba();
  }
  function riesgo() { var prom = window.Salud ? Salud.estrellas() / 6 : 0; return Math.max(0.03, 0.25 - 0.04 * prom); }
  function enPrado() { var p = Carros.posCar(); return !!p && Zonas.enAlguna(Zonas.get('pradoSeguro'), p.x, p.y); }
  function despertarBomba() {
    espera = 0; var h = H();
    if (enPrado()) { fx.melo('La bomba despertó en el prado… ¡menos mal que la dejaste lejos de todo!'); h.bomba = 'descontrolada'; Almacen.guardar(); muerta = false; setTimeout(explotar, 1600); }
    else elegirCalavera();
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
    dec('La bomba se abrió… y era una semilla', 300); dec('Los cristales se rompen, uno por uno…', 3600); dec('…y ninguna luz se apaga', 7200); dec('¡La ciudad brilla por sí misma!', 10500);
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
      c.innerHTML = '<h1>🌟 ¡Final bueno! 🌟</h1><p>Convertiste la bomba en semilla. Los cristales se rompieron y la ciudad siguió encendida: nunca los necesitó. Muchos lo creían de buena fe. Tú preguntaste, observaste y comprobaste.</p><p>' + (window.Pistas ? Pistas.cierre() : '') + '</p><div class="bomba-pie"><button type="button" class="bomba-prim" data-x="seguir">Seguir explorando</button><button type="button" class="bomba-sec" data-x="menu">Volver al menú</button></div>';
      c.querySelector('[data-x=seguir]').addEventListener('click', cerrar);
      c.querySelector('[data-x=menu]').addEventListener('click', function () { cerrar(); var b = $('#algoCasa') || $('.algo-botones button'); if (b) b.click(); });
    }, 13200);
  }

  window.Bomba = {
    iniciar: function () {
      fx = Retos.fx;
      setInterval(cadaSegundo, 1000); setInterval(latido, 50); ponerMapa();
      var rg = Almacen.registrar; Almacen.registrar = function (id, r) { var res = rg.apply(this, arguments); if (r && r.aprobado) curarMapa(0.15); return res; };
      window.__bomba = { riesgo: riesgo, enPrado: enPrado, despertarBomba: despertarBomba, segundo: cadaSegundo, espera: function (v) { if (v !== undefined) espera = v; return espera; }, desactivador: ofrecerDesactivador, robotOk: desactivadoPorRobot, danoRadial: danoRadial, periodo: periodo, activadaPorError: activadaPorError, RADIOS: RADIOS, panel: panel, prueba: prueba, eleccion: eleccion, finalEpico: finalEpico, explotar: explotar, reloj: function () { return reloj; }, fijarReloj: function (s) { reloj = s; }, cerrar: cerrar, activo: function () { return activo; } };
      if (H().bomba === 'descontrolada') setTimeout(function () { Carros.descontrol(true); iniciarCuenta(Math.max(25, TIEMPO_BOMBA / 2)); }, 600);
    },
    // el carro con la bomba llegó al Taller de Ética
    llegada: function () {
      if (H().bomba !== 'cargada') return; var er = Almacen.estado.actividades.robots.estrellas;
      if (er < 3) { fx.melo('Los tres robots del taller tienen que estar encendidos para desarmar la bomba: gana 3 estrellas en «Los 3 robots» (llevas ' + er + '). Mientras tanto, déjala en el prado de arriba.'); return; }
      fx.melo('¡Llegaste con la bomba! Los robots reparadores la revisan: te darán 3 pruebas.'); setTimeout(panel, 1200);
    },
    mapa: ponerMapa, sujetar: sujetarBomba, desarmada: desactivadoPorRobot, danoRadial: danoRadial,
    explotar: function () { muerta = false; explotar(); },
    // un final bueno apaga cualquier bomba que siga en la ciudad
    apagar: function () { var h = H(); if (h.bomba !== 'cargada' && h.bomba !== 'descontrolada') return; sujetarBomba(); sujeta = false; h.bomba = 'descartada'; Almacen.guardar(); if (window.Carros) { Carros.calmar(); Carros.actualizar(); } },
    panel: panel, cerrar: cerrar, calavera: function () { elegirCalavera(); }
  };
})();
