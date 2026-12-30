/* La torre es la esperanza de todo el pueblo: la levantan quienes viven aquí. h.torre = 0 a 100.
   Sube con cada estrella que se aprende (+3), con la comida que se comparte en ella (+5), con la Reparadora (+6) y con la fruta dorada (+8).
   Baja si cae el cristal (−45), si estalla una bomba (hasta −35), si le cae un meteoro (−8) y con cada estrella pedida al cristal (−4).
   Mientras esté dañada (menos de 50) todo se gasta más rápido en la ciudad; entera (75 o más), más despacio. Se ve en cuatro estados. */
(function () {
  'use strict';
  function H() { return Almacen.estado.historia; }
  function estrellas() { return Almacen.IDS_TODAS.reduce(function (a, i) { return a + Almacen.estado.actividades[i].estrellas; }, 0); }
  function valor() { var h = H(); if (h.finales.bueno || h.observatorio >= 4) return 100; if (typeof h.torre !== 'number') h.torre = h.torreRota ? 25 : Math.min(100, 45 + 3 * estrellas()); return h.torre; }
  function flota(t, mal) { var c = document.querySelector('#torreCapa'); if (!c) return; var s = document.createElement('span'); s.className = 'mas-uno' + (mal ? ' mal' : ''); s.textContent = t; s.style.left = '50%'; s.style.top = '46%'; c.appendChild(s); setTimeout(function () { s.remove(); }, 1500); }
  function cambia(d, callado) {
    var a = valor(), n = Math.max(0, Math.min(100, a + d)), e = etapa(); if (n === a) return 0; H().torre = Math.round(n * 10) / 10; Almacen.guardar(); if (!callado && Math.abs(d) >= 1) flota('🏛️ ' + (d > 0 ? '+' : '−') + Math.abs(Math.round(n - a)), d < 0);
    if (etapa() !== e && window.Ciudad) Ciudad.actualizar(); if (window.Salud) Salud.actualizar(); return n - a;
  }
  function etapa() { var v = valor(); return v >= 80 ? 4 : (v >= 55 ? 3 : (v >= 30 ? 2 : 1)); }
  window.Esperanza = {
    valor: function () { return Math.round(valor()); }, etapa: etapa, sube: function (n, callado) { return cambia(n, callado); }, baja: function (n, callado) { return cambia(-n, callado); },
    // cuánto más rápido (o más lento) se gasta todo según cómo está la torre
    gasto: function () { var v = valor(); return v < 50 ? 1.5 : (v >= 75 ? 0.8 : 1); },
    texto: function () { var v = valor(); return v < 50 ? 'Está dañada: todo se gasta más rápido en la ciudad.' : (v >= 75 ? 'Está entera: todo rinde más.' : 'Resiste. Con cada estrella se levanta un poco más.'); }
  };
})();
