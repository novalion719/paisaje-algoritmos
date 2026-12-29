/* Seres y detalles que crea cada edificio cuando se cuida (estrellas) y tiene energía.
   3★: aparecen los primeros; 5★: más y más seguidos. Un edificio apagado (energía 0) o destruido no crea nada.
   Biología → aves (js/aves.js) · Artes → notas · Cultura → farolillos · Ingeniería → drones · Lenguaje → cartas y aviones de papel · Ética → robots despiertos (taller). */
(function () {
  'use strict';
  var AN = 1344, AL = 756;
  var DEF = {
    piano:  { emo: ['♪', '♫', '♬'], color: '#7ff5ff', sube: 70, vida: 3200 },
    receta: { farol: true }
  };
  var capa = null, ciudad = null, vivos = {}, drones = {}, t = 0;
  function H() { return Almacen.estado.historia; }
  function est(id) { return Almacen.estado.actividades[id].estrellas; }
  function sitio(id) { return window.Carros && Carros.EDIF()[id]; }
  function puede(id) {
    var h = H(); if ((h.destruidos || []).indexOf(id) >= 0 || (h.apoc && h.apoc.fase)) return false;
    var e = window.Energia ? Energia.valor(id) : undefined; return e === undefined ? true : e > 0;   // un edificio apagado (energía 0) no crea nada
  }
  function nivel(id) { var s = est(id); return puede(id) ? (s >= 5 ? 2 : (s >= 3 ? 1 : 0)) : 0; }
  /* Faroles de papel: suben desde Cultura, se los lleva el viento por toda la ciudad y alumbran la noche por donde pasan. */
  var faroles = [], viento = 1;
  function soltarFarol(p) {
    var col = ['rojo', 'ambar', 'ambar', 'rosa'][Math.floor(Math.random() * 4)], el = document.createElement('span'); el.className = 'ser-farol ' + col; el.innerHTML = '<i></i><img alt="" src="assets/ciudad/farol-' + col + '.webp">'; capa.appendChild(el);
    tocable(el.lastChild, function (p) { if (window.Luces) Luces.farol(p[0], p[1]); el.classList.add('avivado'); });
    vivos.receta = (vivos.receta || 0) + 1; if (Math.random() < 0.4) viento = -viento;
    faroles.push({ el: el, x: p.cx + (Math.random() - 0.5) * p.w * 0.5, y: p.cy - p.w * 0.35, alto: 130 + Math.random() * 330, vx: viento * (7 + Math.random() * 13), f: Math.random() * 6.28, t: 0, vida: 34 + Math.random() * 22, tam: 0.75 + Math.random() * 0.45 });
  }
  function moverFaroles(dt) {
    faroles = faroles.filter(function (q) {
      q.t += dt; q.y += (q.alto - q.y) * dt * 0.07 + Math.sin(q.t * 0.7 + q.f) * 2.2 * dt; q.x += (q.vx * Math.min(1, q.t / 7) + Math.sin(q.t * 0.45 + q.f) * 9) * dt;
      var o = Math.min(1, q.t / 2.5, (q.vida - q.t) / 5); if (o <= 0 || q.x < -40 || q.x > AN + 40) { q.el.remove(); vivos.receta = Math.max(0, (vivos.receta || 1) - 1); return false; }
      q.el.style.left = (q.x / AN * 100) + '%'; q.el.style.top = (q.y / AL * 100) + '%'; q.el.style.opacity = o.toFixed(2); q.el.style.transform = 'scale(' + q.tam + ') rotate(' + (Math.sin(q.t * 1.1 + q.f) * 7).toFixed(1) + 'deg)'; q.el.firstChild.style.opacity = (0.82 + 0.18 * Math.sin(q.t * 6 + q.f) * Math.sin(q.t * 2.3)).toFixed(2); return true;
    });
  }
  // tocar un ser: dónde está dentro del mapa
  function lugar(el) { var r = el.getBoundingClientRect(), c = ciudad.getBoundingClientRect(); return [(r.left + r.width / 2 - c.left) / c.width * AN, (r.top + r.height / 2 - c.top) / c.height * AL]; }
  function tocable(el, f) { el.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); if (el.__tocado) return; el.__tocado = true; f(lugar(e.currentTarget)); }); }
  function masDebil(menos) { return Object.keys(CORTO).filter(function (i) { return !puesto(i) && Energia.valor(i) !== undefined && (H().destruidos || []).indexOf(i) < 0 && menos !== i; }).sort(function (a, b) { return Energia.valor(a) - Energia.valor(b); })[0]; }
  function puesto(id) { return (drones.lista || []).some(function (e) { return e.__dron.va === id; }); }
  var CORTO = { piano: 'Artes', receta: 'Cultura', robot: 'Ingeniería', arbol: 'Biología', robots: 'Ética', libro: 'Lenguaje' };
  function flota(id) {
    var d = DEF[id], p = sitio(id); if (!p) return; if (d.farol) { soltarFarol(p); return; }
    var el = document.createElement('span'); el.className = 'ser-flota'; el.textContent = d.emo[Math.floor(Math.random() * d.emo.length)]; el.style.color = d.color;
    el.style.left = ((p.cx + (Math.random() - 0.5) * p.w * 0.7) / AN * 100) + '%'; el.style.top = ((p.cy - p.w * (0.2 + Math.random() * 0.25)) / AL * 100) + '%';
    capa.appendChild(el); vivos[id] = (vivos[id] || 0) + 1; tocable(el, function (p) { if (window.Luces) Luces.nota(p[0], p[1]); el.style.visibility = 'hidden'; });
    var dx = (Math.random() - 0.5) * 40, fin = function () { el.remove(); vivos[id] = Math.max(0, (vivos[id] || 1) - 1); };
    if (el.animate) { var a = el.animate([{ transform: 'translate(0,0) scale(.6)', opacity: 0 }, { transform: 'translate(' + dx * 0.4 + 'px,' + (-d.sube * 0.3) + 'px) scale(1)', opacity: 1, offset: 0.25 }, { transform: 'translate(' + dx + 'px,' + (-d.sube) + 'px) scale(.9)', opacity: 0 }], { duration: d.vida, easing: 'ease-out' }); a.onfinish = fin; } else setTimeout(fin, d.vida);
  }
  /* Drones luminosos: recorren la ciudad por la ronda marcada en el editor ('drones'). Su luz acelera a los que trabajan debajo
     (carros, robots obreros, robots reparadores) y recarga poco a poco los edificios que iluminan. Solo ayudan: nada malo se acelera. */
  var ronda = null, rondaLen = 0, RADIO_X = 100, RADIO_Y = 62, VEL_DRON = 52;
  function construirRonda() {
    var P = Zonas.get('drones'); for (var k = 0; k < 3; k++) { var N = []; for (var i = 0; i < P.length; i++) { var a = P[i], b = P[(i + 1) % P.length]; N.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } P = N; }
    ronda = []; rondaLen = 0; for (var j = 0; j < P.length; j++) { var q = P[j], r = P[(j + 1) % P.length], d = Math.hypot(r[0] - q[0], r[1] - q[1]); ronda.push({ x: q[0], y: q[1], d: d, s: rondaLen }); rondaLen += d; }
  }
  function puntoRonda(s) {
    s = ((s % rondaLen) + rondaLen) % rondaLen; var lo = 0, hi = ronda.length - 1;
    while (lo < hi) { var m = (lo + hi + 1) >> 1; if (ronda[m].s <= s) lo = m; else hi = m - 1; }
    var a = ronda[lo], b = ronda[(lo + 1) % ronda.length], f = a.d ? (s - a.s) / a.d : 0; return [a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f];
  }
  function ajustarDrones() {
    var nv = nivel('robot'), n = nv === 0 ? 0 : (nv === 2 ? 2 : 1); if (!ronda) construirRonda();
    while ((drones.n || 0) < n) {
      var el = document.createElement('span'); el.className = 'ser-dron'; el.innerHTML = '<i class="dron-luz"></i><b></b>'; capa.appendChild(el);
      var k = drones.n || 0; el.__dron = { s0: k * rondaLen / 2 + Math.random() * 100, t0: performance.now(), gx: 0, gy: 0, x: null, y: 0, va: null, hasta: 0 }; el.lastChild.addEventListener('pointerdown', enviar.bind(null, el));
      (drones.lista = drones.lista || []).push(el); drones.n = (drones.n || 0) + 1;
    }
    while ((drones.n || 0) > n) { var e2 = drones.lista.pop(); e2.remove(); drones.n--; }
  }
  // tocar un dron lo manda a cuidar el edificio con menos energía; después vuelve solo a su ronda
  var CUIDA = 25000;
  function enviar(el, e) {
    e.stopPropagation(); e.preventDefault(); var d = el.__dron, id = window.Energia && masDebil(d.va); if (!id) return; Sonidos.efecto('ovni', Almacen.estado.config); d.va = id; d.hasta = 0; el.classList.add('enviado');
    Retos.fx.melo('El dron va a ' + CORTO[id] + ', que es quien menos energía tiene. Se quedará un rato con su luz.');
  }
  var ultF = 0;
  function frameDrones(now) {
    requestAnimationFrame(frameDrones); var dt = Math.min(0.1, (now - ultF) / 1000 || 0); ultF = now; if (faroles.length) { var pf = document.querySelector('#pantalla-algoritmos'); if (pf && !pf.hidden) moverFaroles(dt); }
    if (!drones.lista || !drones.lista.length || !ronda) return;
    var pa = document.querySelector('#pantalla-algoritmos'); if (!pa || pa.hidden || (window.Mundo && Mundo.muerto())) return;
    drones.lista.forEach(function (el) {
      var d = el.__dron, s = d.s0 + (now - d.t0) / 1000 * VEL_DRON, p = puntoRonda(s), q = puntoRonda(s + 16);
      if (d.va) { var ed = sitio(d.va); if (!ed || (d.hasta && now > d.hasta)) { d.va = null; d.vuelve = true; el.classList.remove('enviado'); } else p = [ed.cx + Math.cos(now / 1900) * 26, ed.cy - ed.w * 0.12 + Math.sin(now / 1900) * 12]; }
      if (d.va || d.vuelve) {   // vuela hasta su meta con suavidad, sin saltos
        var ox = p[0] - d.x, oy = p[1] - d.y, di = Math.hypot(ox, oy), pasoD = Math.min(di, Math.min(150, 40 + di * 1.4) * dt); if (d.va && !d.hasta && di < 34) d.hasta = now + CUIDA; if (d.vuelve && di < 3) d.vuelve = false;
        if (di > 0.01) { p = [d.x + ox / di * pasoD, d.y + oy / di * pasoD]; q = di > 6 ? [p[0] + ox, p[1] + oy] : [p[0] + 1, p[1] + 0.2]; }
      }
      d.x = p[0]; d.y = p[1]; d.gx = p[0]; d.gy = p[1];
      var an = ((Math.atan2(-(q[1] - p[1]) / 0.766, q[0] - p[0]) * 180 / Math.PI) + 360) % 360, fr = Math.round(an / 7.5) % 48; if (d.fr !== fr) { d.fr = fr; el.lastChild.style.backgroundPosition = (fr / 47 * 100) + '% 0'; }
      el.style.left = (p[0] / AN * 100) + '%'; el.style.top = ((p[1] - 36 + Math.sin(now / 420 + d.s0) * 3) / AL * 100) + '%';
    });
  }
  // ¿cuánto se acelera lo que está en (x, y)? (1 = nada; bajo la luz de un dron 1,3)
  function impulso(x, y) {
    var base = window.Cristal ? Cristal.impulso() : 1; if (!drones.lista || !drones.lista.length) return base; var m = 1;
    for (var i = 0; i < drones.lista.length; i++) { var d = drones.lista[i].__dron, dx = (x - d.gx) / RADIO_X, dy = (y - d.gy) / RADIO_Y; if (dx * dx + dy * dy < 1) m = 1.3; }
    return m * base;
  }
  // los edificios iluminados se recargan poco a poco
  function iluminar() {
    if (!drones.lista || !window.Energia || !window.Carros) return; var E = Carros.EDIF();
    drones.lista.forEach(function (el) { var d = el.__dron; Object.keys(E).forEach(function (id) { var e = E[id], v = Energia.valor(id); if (v !== undefined && v < 100 && Math.hypot(e.cx - d.gx, (e.cy - d.gy) * 1.4) < 110) { Energia.recargar(id, d.va === id ? 2.4 : 0.8); if (t % 3 === 0) Energia.brillo(id); } }); });
  }
  // avión de papel: sale de Lenguaje y vuela al edificio más débil; al llegar le lleva energía
  function avion(destino, cant) {
    var o = sitio('libro'), d = sitio(destino); if (!o || !d || !capa) return;
    var x0 = o.cx + o.w * 0.1, y0 = o.cy - o.w * 0.45, x1 = d.cx, y1 = d.cy - d.w * 0.4, qx = (x0 + x1) / 2, qy = Math.min(y0, y1) - 120, dur = 4200 + Math.hypot(x1 - x0, y1 - y0) * 3;
    var el = document.createElement('i'); el.className = 'ser-avion'; el.innerHTML = '<svg viewBox="0 0 44 26" aria-hidden="true"><path d="M2 13 L42 2 L28 24 L21 15 Z" fill="#fff6dc" stroke="#d9b36a" stroke-width="1.4" stroke-linejoin="round"/><path d="M21 15 L42 2 M21 15 L24 22" stroke="#d9b36a" stroke-width="1.2" fill="none"/></svg>'; capa.appendChild(el);
    // atraparlo: trae una frase escrita por quien juega y llega con el doble de energía
    tocable(el, function (p) { cant *= 2; Retos.fx.estallido(p[0], p[1], '#fff2c0', 16); Sonidos.efecto('melodia', Almacen.estado.config); Retos.fx.melo(mensaje()); });
    var t0 = performance.now(), ult = 0;
    (function paso(now) {
      var f = Math.min(1, (now - t0) / dur), u = 1 - f, x = u * u * x0 + 2 * u * f * qx + f * f * x1, y = u * u * y0 + 2 * u * f * qy + f * f * y1, tx = 2 * u * (qx - x0) + 2 * f * (x1 - qx), ty = 2 * u * (qy - y0) + 2 * f * (y1 - qy);
      el.style.left = (x / AN * 100) + '%'; el.style.top = (y / AL * 100) + '%'; el.style.rotate = (Math.atan2(ty, tx) * 180 / Math.PI) + 'deg'; el.style.scale = 0.7 + 0.5 * Math.sin(Math.PI * f);
      if (window.Retos && now - ult > 90 && Almacen.estado.config.animaciones !== false) { ult = now; Retos.fx.particula(x, y, (Math.random() - 0.5) * 14, 8 + Math.random() * 10, '#fff2c0', 0.8, 1.2 + Math.random()); }
      if (f < 1) requestAnimationFrame(paso); else { el.remove(); if (window.Energia) Energia.visita(destino, cant, '✈️'); }
    })(t0);
  }
  var FRASES = ['Escribimos lo aprendido para no tener que perderlo otra vez.', 'Paso a paso: así se hizo la ciudad.', 'Quien lee esto ya sabe más que nosotros.'];
  function mensaje() { var L = ((Almacen.estado.piedra || {}).libro || []).filter(function (p) { return p && p.m; }), p = L[Math.floor(Math.random() * L.length)], n = function (s) { return String(s).replace(/[<>&]/g, ''); }; return p ? 'El avión lleva una página tuya, «' + n(p.t) + '»: ' + n(p.m) : 'El avión lleva una frase de los fundadores: «' + FRASES[Math.floor(Math.random() * FRASES.length)] + '»'; }
  function tick() {
    var pa = document.querySelector('#pantalla-algoritmos'); if (!pa || pa.hidden || !capa || (window.Mundo && Mundo.muerto())) return;
    var anim = Almacen.estado.config.animaciones !== false; if (!anim) { capa.hidden = true; return; } capa.hidden = false; capa.style.setProperty('--mw', capa.clientWidth + 'px');
    var k = window.Rend ? Rend.k : 1;
    Object.keys(DEF).forEach(function (id) {
      var n = nivel(id); if (!n) return;
      var fa = DEF[id].farol, tope = fa ? (n === 2 ? 8 : 4) : (n === 2 ? 4 : 2), prob = (fa ? (n === 2 ? 0.3 : 0.14) : (n === 2 ? 0.55 : 0.25)) * k;
      if ((vivos[id] || 0) < tope && Math.random() < prob) flota(id);
    });
    ajustarDrones();
    // funciones de los seres
    t++;
    var nb = nivel('arbol'); if (nb && window.Cosecha) Cosecha.acelerar(nb === 2 ? 0.5 : 0.25);
    var nl = nivel('libro'); if (nl && window.Energia && t % (nl === 2 ? 15 : 30) === 0) {
      var ids = ['piano', 'receta', 'robot', 'arbol', 'robots'].filter(function (i) { return Energia.valor(i) !== undefined && Energia.valor(i) < 90; }).sort(function (a, b) { return Energia.valor(a) - Energia.valor(b); });
      if (ids.length) avion(ids[0], nl === 2 ? 10 : 6);
    }
    iluminar();
  }
  var FUN = {
    piano: 'Notas: la armonía hace que la energía de todos los edificios baje más lento.',
    receta: 'Farolillos: la fiesta alarga la vida de la fruta repartida.',
    robot: 'Drones: su luz recarga los edificios y desvían meteoros. Toca uno: irá al que menos energía tiene.',
    arbol: 'Aves: polinizan y las plantas crecen más rápido. Toca una: dejará caer semillas.',
    robots: 'Robots despiertos: reparan los carros averiados.',
    libro: 'Aviones de papel: llevan noticias y recargan al edificio más débil. Atrapa uno: lleva un mensaje y el doble de energía.'
  };
  window.Seres = {
    funcion: function (id) { var n = nivel(id); return n ? FUN[id] : 'Con 3★ y energía crea seres que ayudan. ' + FUN[id].replace(/^[^:]+: /, 'Ayudarán: '); },
    iniciar: function () {
      ciudad = document.querySelector('#ciudad'); if (!ciudad) return;
      capa = document.createElement('div'); capa.id = 'seresCapa'; capa.setAttribute('aria-hidden', 'true'); ciudad.insertBefore(capa, document.querySelector('#carrosCapa'));
      setInterval(tick, 1000); requestAnimationFrame(frameDrones);
      window.__seres = { avion: avion, flota: flota, enviar: enviar, lista: function () { return drones.lista || []; }, nivel: nivel, tick: tick, vivos: function () { return vivos; }, drones: function () { return drones.n || 0; } };
    },
    nivel: nivel, impulso: impulso
  };
})();
