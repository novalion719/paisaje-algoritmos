/* Zonas del mapa: todo lo que tiene una posición editable (dónde crecen las plantas, calles, rutas de robots, observatorio…).
   Valores por defecto aquí; encima se aplica `ZONAS_BASE` (js/zonas-config.js, lo que se exporta del editor y se deja fijo en el juego)
   y, por último, lo que la persona guardó en su navegador con el editor ✏️ (localStorage). Medidas en píxeles del fondo (1344 × 756). */
(function () {
  'use strict';
  var CLAVE = 'algoritmos_zonas_v1';
  var C = [];
  function capa(id, grupo, nombre, tipo, valor, ayuda, color, cerrado) { C.push({ id: id, grupo: grupo, nombre: nombre, tipo: tipo, def: valor, ayuda: ayuda || '', color: color || '#ffe680', cerrado: !!cerrado }); }

  // ---- siembra
  capa('campo', 'Siembra', 'Campo donde crecen las plantas', 'poligono', [[900, 215], [960, 160], [1100, 150], [1290, 150], [1344, 200], [1344, 390], [1180, 392], [1000, 392], [940, 372], [900, 340]], 'Polígono: solo aquí pueden brotar plantas y caer las semillas.', '#7dff8a', true);
  capa('campoExcluir', 'Siembra', 'Zona del campo SIN plantas (el edificio)', 'poligono', [[960, 180], [1180, 180], [1180, 336], [960, 336]], 'Polígono dentro del campo donde NO se siembra (edificio de Ingeniería).', '#ff8a8a', true);
  // ---- edificios especiales y sitios
  capa('observatorio', 'Sitios', 'Observatorio (final del equilibrio)', 'punto', { x: 672, y: 232, w: 210 }, 'Punto = centro de la base. «w» = ancho en píxeles.', '#ffd966');
  capa('plantaNuclear', 'Sitios', 'Prado de la planta nuclear (robots corruptos)', 'punto', { x: 470, y: 196 }, 'Dónde construyen la planta y queda el cráter final.', '#ff9a5a');
  capa('prado', 'Sitios', 'Prado donde se deja la bomba', 'punto', { x: 470, y: 225, r: 180 }, 'Punto central y radio «r» del halo de la bomba.', '#ff6a6a');
  capa('mina', 'Sitios', 'Mina del Éter', 'punto', { x: 876, y: 196, w: 150 }, 'Punto = centro de la base. «w» = ancho. Si la mueves, mueve también la «Vía de la mina».', '#7ff5ff');
  // ---- calles
  capa('anillo', 'Calles', 'Rotonda central (elipse)', 'elipse', { x: 672, y: 400, rx: 150, ry: 66 }, 'Arrastra el centro (●) y los dos asas (◆) del ancho y el alto.', '#ffee00');
  var CALLES = [
    ['avNO', 'Avenida noroeste (sale por la colina)', [[545, 300], [453, 225], [362, 150], [350, 138]]],
    ['avNE', 'Avenida noreste (sale por la colina)', [[799, 300], [891, 226], [982, 152], [994, 138]]],
    ['avSO', 'Avenida suroeste (sale por abajo)', [[557, 499], [417, 622], [328, 700], [264, 756], [250, 796]]],
    ['avSE', 'Avenida sureste (sale por abajo)', [[788, 499], [927, 622], [1015, 700], [1077, 756], [1092, 796]]],
    ['mina', 'Vía de la mina (sale de la avenida noreste)', [[940, 176], [922, 178]]],
    ['libro', 'Calle de Lenguaje', [[480, 462], [410, 474], [360, 492], [338, 506]]],
    ['piano', 'Calle de Artes', [[480, 330], [410, 320], [366, 312], [344, 306]]],
    ['robot', 'Calle de Ingeniería', [[870, 332], [940, 322], [985, 318], [1010, 318]]],
    ['robots', 'Calle de Ética', [[870, 460], [945, 472], [990, 488], [1014, 500]]],
    ['sur', 'Calle sur (centro)', [[672, 520], [672, 600], [672, 650], [672, 700], [672, 752]]],
    ['receta', 'Calle de Cultura', [[640, 650], [612, 660]]],
    ['arbol', 'Calle de Biología', [[704, 650], [740, 660]]],
    ['cima', 'Camino al prado de arriba', [[672, 300], [664, 280], [632, 262], [580, 238], [546, 210], [543, 192]]],
    ['bahiaO', 'Calle este-oeste (lado oeste)', [[480, 402], [440, 404], [412, 404]]],
    ['bahiaE', 'Calle este-oeste (lado este)', [[864, 402], [904, 404], [932, 404]]]
  ];
  CALLES.forEach(function (c) { capa('calle_' + c[0], 'Calles', c[1], 'linea', c[2], 'Polilínea: el carro recorre estos puntos de la rotonda hacia afuera.', '#ffee00'); });
  // ---- rutinas de los robots y drones
  capa('obrerosPista', 'Robots y drones', 'Pista de rutinas de los robots obreros', 'linea', [[1035, 556], [1022, 578], [1019, 599], [1054, 616], [1076, 633], [1081, 659], [1105, 680], [1140, 688], [1181, 689], [1237, 680], [1271, 669], [1297, 657], [1312, 640], [1316, 621], [1314, 602], [1299, 590]], 'Vuelta que dan los robots blancos al salir del Taller (el último punto conecta con el atajo).', '#c8f0ff');
  capa('obrerosAtajo', 'Robots y drones', 'Atajo de los robots entre el campo y el Taller', 'linea', [[1161, 378], [1155, 398], [1100, 406], [1010, 410], [988, 450], [976, 500], [990, 540], [1035, 556]], 'El primer punto es donde cosechan; el último, la puerta del Taller.', '#c8f0ff');
  capa('obrerosCaja', 'Robots y drones', 'Caja de reparto de frutas', 'punto', { x: 1150, y: 556 }, 'Donde dejan la fruta los robots.', '#c8f0ff');
  capa('tallerCarros', 'Robots y drones', 'Patio del taller: lugares de los 5 carros', 'linea', [[990, 548], [952, 554], [914, 548], [956, 522], [918, 516]], 'Cada punto es un lugar donde espera un carro averiado (hasta 5, en el mismo sitio).', '#ffb0b0');
  capa('tallerBanco', 'Robots y drones', 'Banco de trabajo de los robots reparadores', 'linea', [[1146, 508], [1170, 522], [1146, 536]], 'Tres lugares donde los robots arreglan aparatos cuando no hay carros.', '#b0ffb0');
  capa('drones', 'Robots y drones', 'Ronda de los drones (circuito cerrado)', 'linea', [[672, 120], [800, 150], [930, 215], [1000, 330], [940, 480], [820, 570], [672, 600], [524, 570], [404, 480], [344, 330], [414, 215], [544, 150]], 'Circuito por el que vuelan los drones luminosos.', '#9fe8ff', true);

  var por = {}; C.forEach(function (c) { por[c.id] = c; });
  var base = (window.ZONAS_BASE && typeof window.ZONAS_BASE === 'object') ? window.ZONAS_BASE : {};
  var usuario = {}; try { usuario = JSON.parse(localStorage.getItem(CLAVE) || '{}') || {}; } catch (e) { usuario = {}; }
  function copia(v) { return JSON.parse(JSON.stringify(v)); }
  function valido(c, v) {
    if (v === undefined || v === null) return false;
    if (c.tipo === 'poligono') return Array.isArray(v) && v.length >= 3 && v.every(function (p) { return Array.isArray(p) && p.length === 2 && isFinite(p[0]) && isFinite(p[1]); });
    if (c.tipo === 'linea') return Array.isArray(v) && v.length >= 2 && v.every(function (p) { return Array.isArray(p) && p.length === 2 && isFinite(p[0]) && isFinite(p[1]); });
    if (c.tipo === 'punto') return typeof v === 'object' && isFinite(v.x) && isFinite(v.y);
    if (c.tipo === 'elipse') return typeof v === 'object' && isFinite(v.x) && isFinite(v.y) && v.rx > 20 && v.ry > 10;
    return false;
  }
  function get(id) { var c = por[id]; if (!c) return undefined; if (valido(c, usuario[id])) return copia(usuario[id]); if (valido(c, base[id])) return copia(base[id]); return copia(c.def); }
  window.Zonas = {
    capas: C, capa: function (id) { return por[id]; },
    get: get,
    // guardar lo editado (solo en este navegador)
    set: function (id, v) { if (!por[id] || !valido(por[id], v)) return false; usuario[id] = copia(v); try { localStorage.setItem(CLAVE, JSON.stringify(usuario)); } catch (e) {} return true; },
    reset: function (id) { delete usuario[id]; try { localStorage.setItem(CLAVE, JSON.stringify(usuario)); } catch (e) {} },
    resetTodo: function () { usuario = {}; try { localStorage.removeItem(CLAVE); } catch (e) {} },
    editada: function (id) { return !!usuario[id]; },
    cambios: function () { return Object.keys(usuario).length; },
    // todo el mapa actual (por defecto + base + lo editado), listo para guardarlo como zonas.json
    exportar: function () { var o = {}; C.forEach(function (c) { o[c.id] = get(c.id); }); return o; },
    // solo lo que se editó (más pequeño)
    exportarCambios: function () { return copia(usuario); }
  };
})();
