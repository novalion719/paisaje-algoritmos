/* «Nunca más»: después de cualquier bomba queda un cráter. La ciudad se compromete a no repetirlo cuando:
   se planta un árbol en el cráter, se juegan 2 actividades y cada edificio golpeado vuelve a tener una estrella.
   No bloquea nada: se puede hacer cuando se quiera. h.nunca = { x, y, dan: [ids], juegos, arbol } */
(function () {
  'use strict';
  var CORTO = { piano: 'Artes', receta: 'Cultura', robot: 'Ingeniería', arbol: 'Biología', robots: 'Ética', libro: 'Lenguaje' }, el = null, img = null, ult = '';
  function H() { return Almacen.estado.historia; }
  function faltan() { var n = H().nunca, a = Almacen.estado.actividades; if (!n) return null; return { arbol: !n.arbol, juegos: Math.max(0, 2 - n.juegos), edif: n.dan.filter(function (id) { return a[id].estrellas < 1; }) }; }
  function texto(f) { return f.arbol ? '🌱 Plantar un árbol' : (f.edif.length ? '⭐ Falta ' + CORTO[f.edif[0]] : (f.juegos ? '🎮 Faltan ' + f.juegos : '')); }
  function clic() {
    var n = H().nunca, f = faltan(), fx = Retos.fx; if (!n) return;
    if (f.arbol) { n.arbol = true; H().premios = (H().premios || 0) + 1; Almacen.guardar(); fx.estallido(n.x, n.y, '#9dff8a', 50); Sonidos.efecto('planta', Almacen.estado.config); fx.melo('Donde hubo un cráter, ahora crece un árbol. Falta que la ciudad vuelva a brillar: juega 2 actividades.'); pintar(); return; }
    fx.melo(f.edif.length ? CORTO[f.edif[0]] + ' se quedó sin estrellas por la bomba. Juega allí y gánale una.' : 'Juega ' + f.juegos + (f.juegos === 1 ? ' actividad más.' : ' actividades más.'));
  }
  function pintar() {
    var n = H().nunca, ciudad = document.querySelector('#ciudad'), ap = H().apoc && H().apoc.fase; if (!n || ap) { if (el) { el.remove(); el = null; } if (img) { img.remove(); img = null; } ult = ''; return; }
    if (!el) { img = document.createElement('div'); img.className = 'nm-crater'; img.style.left = (n.x / 1344 * 100) + '%'; img.style.top = (n.y / 756 * 100) + '%'; img.innerHTML = '<img alt="" src="assets/ciudad/crater.webp"><span></span>'; document.querySelector('#carrosAtras').parentNode.insertBefore(img, document.querySelector('#carrosAtras')); el = document.createElement('button'); el.type = 'button'; el.className = 'nm-boton'; el.style.left = img.style.left; el.style.top = ((n.y + 34) / 756 * 100) + '%'; el.addEventListener('click', clic); document.querySelector('#torreCapa').appendChild(el); }
    var f = faltan(), t = texto(f); if (t !== ult) { ult = t; el.textContent = t; img.querySelector('span').textContent = n.arbol ? '🌳' : ''; img.classList.toggle('sana', !!n.arbol); }
    if (!f.arbol && !f.juegos && !f.edif.length) { var x = n.x, y = n.y; H().nunca = null; Almacen.guardar(); pintar(); Apoc.cartel(x, y); }
  }
  window.Nunca = {
    empezar: function (x, y, dan) { H().nunca = { x: Math.max(80, Math.min(1264, Math.round(x))), y: Math.max(180, Math.min(690, Math.round(y))), dan: dan.slice(), juegos: 0, arbol: false }; Almacen.guardar(); },
    faltan: faltan, pintar: pintar, olvidar: function () { H().nunca = null; pintar(); },
    iniciar: function () { var o = Almacen.registrar; Almacen.registrar = function () { var r = o.apply(this, arguments), n = H().nunca; if (n) { n.juegos++; Almacen.guardar(); } return r; }; setInterval(function () { var pa = document.querySelector('#pantalla-algoritmos'); if (pa && !pa.hidden) pintar(); }, 600); }
  };
})();
