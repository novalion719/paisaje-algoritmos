/* El comienzo, sin tener que leer: tres cristales de la mina a la torre.
   Una mano señala qué tocar, la calle se ilumina desde la vagoneta hasta la torre y tres huecos muestran cuántos cristales van.
   Cada cristal hace aparecer 2 edificios. Si pasa un rato sin que nadie haga nada, Melo se ofrece a llevarla: nadie se queda atascado. */
(function () {
  'use strict';
  var AN = 1344, AL = 756, NS = 'http://www.w3.org/2000/svg', svg = null, via = null, mano = null, huecos = null, pasos = null, ayuda = null, cam = [], ultClave = '', quieto = 0, ultPos = '', t = 0, largo = 0, L = [];
  function $(s) { return document.querySelector(s); }
  function pct(v, k) { return (v / k * 100) + '%'; }
  function crear() {
    if (svg) return; var cap = $('#retosCapa');
    svg = document.createElementNS(NS, 'svg'); svg.setAttribute('id', 'tutVia'); svg.setAttribute('viewBox', '0 0 1344 756'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true'); svg.innerHTML = '<path class="luz"/><path class="mov"/>'; cap.appendChild(svg); via = svg.querySelectorAll('path');
    mano = document.createElement('div'); mano.id = 'tutMano'; mano.setAttribute('aria-hidden', 'true'); mano.innerHTML = '<svg viewBox="0 0 48 60"><path d="M17 4c4 0 6 3 6 7v14l3-1c2-1 4 0 5 2 2-2 5-1 6 2 3-1 5 1 5 4v12c0 8-5 13-12 13h-5c-5 0-8-2-11-6L4 38c-2-3 1-7 5-5l3 3V11c0-4 2-7 5-7z" fill="#fff" stroke="#14204c" stroke-width="3" stroke-linejoin="round"/></svg>'; $('#torreCapa').appendChild(mano);
    huecos = document.createElement('div'); huecos.id = 'tutHuecos'; huecos.style.left = pct(672, AN); huecos.style.top = pct(196, AL); $('#torreCapa').appendChild(huecos);
    pasos = document.createElement('ol'); pasos.id = 'tutPasos'; pasos.innerHTML = '<li>Saca 3 cristales</li><li>Llévalos a la torre</li><li>Mira qué pasa</li>'; document.querySelector('.panel-progreso').appendChild(pasos);
    ayuda = document.createElement('button'); ayuda.type = 'button'; ayuda.id = 'tutAyuda'; ayuda.hidden = true; ayuda.textContent = '🐤 Que Melo lo haga'; ayuda.addEventListener('click', function () { quieto = 0; ayuda.hidden = true; if (Mina.carga() + Mina.M().torre >= 3) Carros.enviar('principal'); else if (Mina.carroAqui()) auto(); else Carros.enviar('principal'); }); document.body.appendChild(ayuda);
  }
  function auto() { var n = 0, iv = setInterval(function () { if (Mina.carga() + Mina.M().torre >= 3 || ++n > 20) { clearInterval(iv); Carros.enviar('principal'); return; } Mina.extraer(); }, 700); }
  function ruta(x, y) { var c = Carros.posCar(); if (!c) return; cam = [[c.x, c.y]].concat(Carros.camino(c.x, c.y, x, y)); L = [0]; largo = 0; for (var i = 1; i < cam.length; i++) { largo += Math.hypot(cam[i][0] - cam[i - 1][0], cam[i][1] - cam[i - 1][1]); L.push(largo); } var d = 'M' + cam.map(function (p) { return p[0].toFixed(0) + ' ' + p[1].toFixed(0); }).join('L'); via[0].setAttribute('d', d); via[1].setAttribute('d', d); }
  function punto(f) { var s = f * largo, i = 1; while (i < L.length - 1 && L[i] < s) i++; var a = cam[i - 1], b = cam[i], k = (s - L[i - 1]) / Math.max(1, L[i] - L[i - 1]); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
  function quitar() { if (!svg) return; [svg, mano, huecos, ayuda, pasos].forEach(function (e) { e.remove(); }); svg = null; ultClave = ''; }
  function paso(dt) {
    var pa = $('#pantalla-algoritmos'); if (!pa || pa.hidden || (window.Editor && Editor.estaAbierto())) { if (svg) { mano.hidden = true; ayuda.hidden = true; } return; }
    if (!window.Mina || !Mina.enInicio()) { quitar(); return; }
    crear(); t += dt; var m = Mina.M(), tiene = m.carga + m.torre >= 3, car = Carros.posCar(), lleva = Carros.arrastrando(), tapa = !!$('.bomba-ov, .ret-aviso'); if (!car) return;
    var clave = tiene ? 'torre' : (Mina.carroAqui() ? 'mina' : 'volver'), pos = clave + Math.round(car.x / 12) + ',' + Math.round(car.y / 12) + m.carga;
    if (pos !== ultPos) { ultPos = pos; quieto = 0; } else if (!lleva && !tapa) quieto += dt;
    var h = ''; for (var i = 0; i < 3; i++) h += '<i class="' + (i < m.torre ? 'puesto' : (i < m.torre + m.carga ? 'viene' : '')) + '"></i>'; if (huecos.dataset.h !== h) { huecos.dataset.h = h; huecos.innerHTML = h; }
    if (clave !== 'mina' && (ultClave !== clave || !lleva && Math.hypot(cam[0][0] - car.x, cam[0][1] - car.y) > 8)) { if (clave === 'torre') ruta(672, 466); else { var b = Carros.bahiaMina(); ruta(b.x, b.y); } }
    var pa2 = m.torre >= 3 ? 2 : (tiene ? 1 : 0); if (pasos.dataset.p !== String(pa2)) { pasos.dataset.p = pa2; Array.prototype.forEach.call(pasos.children, function (li, i) { li.className = i < pa2 ? 'ya' : (i === pa2 ? 'va' : ''); }); }
    ultClave = clave; svg.style.display = clave === 'mina' ? 'none' : ''; mano.hidden = tapa || lleva;
    if (clave === 'mina') { var z = Zonas.get('minaBoton'), o = Math.abs(Math.sin(t * 4)); mano.style.left = pct(z.x + 20, AN); mano.style.top = pct(z.y + 26 + o * 10, AL); }
    else { var f = Math.min(1, (t * 0.32) % 1.25), q = punto(f); mano.style.left = pct(q[0] + 6, AN); mano.style.top = pct(q[1] + 8, AL); mano.style.opacity = f > 0.94 ? 0 : 1; }
    if (clave === 'mina') mano.style.opacity = 1; mano.classList.toggle('grande', quieto > 10); ayuda.hidden = !(quieto > 22) || tapa;
  }
  window.Tutorial = { iniciar: function () { var u = performance.now(); setInterval(function () { var n = performance.now(); paso(Math.min(0.2, (n - u) / 1000)); u = n; }, 50); }, activo: function () { return !!svg; }, quieto: function (v) { if (v !== undefined) quieto = v; return quieto; }, auto: auto };
})();
