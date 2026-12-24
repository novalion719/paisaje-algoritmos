/* La página rota: cada pista sobre el cristal entrega un pedazo de la página de los fundadores.
   Con 3 pedazos se puede armar: hay que ordenar 4 pasos (es un algoritmo con secuencia, condición y repetición) para saber si el cristal da la luz.
   Premio: aparecen los cimientos del Observatorio en el prado. Con 5★ en Artes y en Lenguaje la página dice dónde buscar los pedazos que faltan. */
(function () {
  'use strict';
  var PASOS = [
    ['❓', 'Haz la pregunta: ¿la luz viene del cristal?'],
    ['🔎', 'Busca un edificio que no tenga cristal.'],
    ['🎮', 'Juega en ese edificio y mira su luz.'],
    ['🔁', 'SI la luz sube, ENTONCES no venía del cristal. SI NO, vuelve al paso 2.']
  ], AYUDA = ['Antes de buscar, hay que saber qué quieres averiguar.', 'Todavía no elegiste dónde mirar.', 'Falta hacer la prueba antes de decidir.'];
  var NEC = 3, btn = null, orden = null;
  function H() { return Almacen.estado.historia; }
  function est(id) { return Almacen.estado.actividades[id].estrellas; }
  function brilla() { return est('piano') >= 5 && est('libro') >= 5; }
  function crear(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.innerHTML = x; return e; }
  function abrir() {
    var ov = crear('div', 'bomba-ov pag-ov'), c = crear('div', 'bomba-caja pagina'); ov.appendChild(c); document.body.appendChild(ov); ver(c, ov);
  }
  function ver(c, ov) {
    var n = Pistas.cuantas(), b = brilla();
    c.innerHTML = '<h2>📜 La página de los fundadores</h2><p>' + (H().pagina ? 'La página está completa. ¡Ya sabes cómo comprobarlo!' : (n >= NEC ? '¡Ya tienes suficientes pedazos para armarla!' : 'Está rota. Encontraste ' + n + ' de los ' + NEC + ' pedazos que hacen falta.')) + '</p><div class="pag-pedazos">' +
      Pistas.LISTA.map(function (q) { var t = Pistas.tiene(q.id); return '<div class="' + (t ? 'v' : '') + (b && !t ? ' brilla' : '') + '"><span>' + (t ? q.icono : '?') + '</span><b>' + (t ? q.nombre : (b ? 'Busca aquí' : 'Falta')) + '</b><small>' + (t ? q.texto : (b ? q.como : '')) + '</small></div>'; }).join('') + '</div>' + (b ? '' : '<p class="pag-nota">Consigue 5★ en Artes y en Lenguaje para que la página muestre dónde están los pedazos que faltan.</p>') +
      '<div class="bomba-pie">' + (n >= NEC && !H().pagina ? '<button type="button" class="bomba-prim" data-x="armar">🧩 Armar la página</button>' : '') + '<button type="button" class="bomba-sec" data-x="cerrar">Volver al mapa</button></div>';
    c.querySelector('[data-x=cerrar]').addEventListener('click', function () { ov.remove(); }); var a = c.querySelector('[data-x=armar]'); if (a) a.addEventListener('click', function () { orden = [2, 0, 3, 1]; armar(c, ov, ''); });
  }
  function armar(c, ov, msj) {
    c.innerHTML = '<h2>🧩 ¿Cómo saber si el cristal da la luz?</h2><p>Ordena los 4 pasos. Muévelos con las flechas.</p><ol class="pag-pasos">' + orden.map(function (k, i) { return '<li><span>' + PASOS[k][0] + '</span><b>' + PASOS[k][1] + '</b><button type="button" data-i="' + i + '" data-d="-1" aria-label="Subir"' + (i ? '' : ' disabled') + '>▲</button><button type="button" data-i="' + i + '" data-d="1" aria-label="Bajar"' + (i < 3 ? '' : ' disabled') + '>▼</button></li>'; }).join('') + '</ol><p class="pag-msj" role="status">' + msj + '</p><div class="bomba-pie"><button type="button" class="bomba-prim" data-x="ok">Comprobar</button><button type="button" class="bomba-sec" data-x="leer">🔊 Leer</button><button type="button" class="bomba-sec" data-x="cerrar">Después</button></div>';
    c.querySelectorAll('.pag-pasos button').forEach(function (b) { b.addEventListener('click', function () { var i = +b.dataset.i, j = i + +b.dataset.d, t = orden[i]; orden[i] = orden[j]; orden[j] = t; Sonidos.efecto('moneda', Almacen.estado.config); armar(c, ov, ''); var f = c.querySelector('button[data-i="' + j + '"][data-d="' + b.dataset.d + '"]'); if (f && !f.disabled) f.focus(); }); });
    c.querySelector('[data-x=cerrar]').addEventListener('click', function () { ov.remove(); }); c.querySelector('[data-x=leer]').addEventListener('click', function () { if (window.Hablar) Hablar(orden.map(function (k, i) { return 'Paso ' + (i + 1) + '. ' + PASOS[k][1]; }).join(' '), true); });
    c.querySelector('[data-x=ok]').addEventListener('click', function () { var m = -1; orden.some(function (k, i) { if (k !== i) { m = i; return true; } return false; }); if (m >= 0) { Sonidos.efecto('error', Almacen.estado.config); armar(c, ov, 'Mira el paso ' + (m + 1) + '. ' + AYUDA[Math.min(m, 2)]); return; } ov.remove(); lista(); });
  }
  function lista() {
    var h = H(), fx = Retos.fx; h.pagina = true; h.observatorio = Math.max(1, h.observatorio || 0); Almacen.guardar(); Sonidos.efecto('final', Almacen.estado.config); if (window.Observatorio) Observatorio.actualizar();
    var s = Observatorio.sitio(); fx.onda(s.x, s.y, 260, 1.4, '#ffe680', 5); fx.estallido(s.x, s.y - 20, '#ffe680', 60); pintar();
    fx.aviso({ icono: '📜', titulo: '¡La página está completa!', texto: 'Los fundadores no pedían que les creyeran: pedían que lo probaras. Aparecieron los cimientos del Observatorio.' });
  }
  function pintar() {
    var n = Pistas.cuantas(); if (!btn) { var ref = document.querySelector('#saludBarra'); if (!ref) return; btn = crear('button', 'progreso-texto secretos finales-btn'); btn.id = 'textoPagina'; btn.type = 'button'; btn.addEventListener('click', abrir); ref.parentNode.insertBefore(btn, ref); }
    btn.hidden = n === 0; btn.textContent = H().pagina ? '📜 Página completa' : '📜 Página rota: ' + Math.min(n, NEC) + ' de ' + NEC + (n >= NEC ? ' · ¡ármala!' : ''); btn.classList.toggle('lista', n >= NEC && !H().pagina);
  }
  window.Pagina = { abrir: abrir, pintar: pintar, PASOS: PASOS, NEC: NEC,
    // un pedazo vuela hasta el botón de la página
    vuela: function () { pintar(); if (!btn || !btn.animate) return; var r = btn.getBoundingClientRect(), e = crear('div', 'pag-vuela', '📜'); document.body.appendChild(e); e.animate([{ transform: 'translate(' + innerWidth / 2 + 'px,' + innerHeight / 2 + 'px) scale(2.6)', opacity: 1 }, { transform: 'translate(' + (r.left + 10) + 'px,' + r.top + 'px) scale(.6) rotate(-200deg)', opacity: .9 }], { duration: 1100, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = function () { e.remove(); btn.classList.add('late'); setTimeout(function () { btn.classList.remove('late'); }, 1200); }; } };
})();
