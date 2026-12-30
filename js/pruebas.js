/* Panel de pruebas: mueve cualquier número de la ciudad y mira qué pasa, sin tener que jugar todo.
   Se abre desde Ajustes → Modo evaluador, con ?pruebas en la dirección, o con Pruebas.abrir(). La partida real se guarda aparte al abrirlo
   y se puede recuperar con «Volver a mi partida». Queda a la derecha para ver el mapa mientras se cambia. */
(function () {
  'use strict';
  var CLAVE = 'algoritmos_progreso_v1', RESP = 'algoritmos_respaldo', p = null, IDS = ['piano', 'receta', 'robot', 'arbol', 'robots', 'libro'], NOM = { piano: 'Artes', receta: 'Cultura', robot: 'Ingeniería', arbol: 'Biología', robots: 'Ética', libro: 'Lenguaje' };
  var MAQ = { naranja: 'Sembradora', azul: 'Cañón sonoro', morado: 'Reparadora', verde: 'Cisterna', rojo: 'Exploradora' };
  function $(s, r) { return (r || document).querySelector(s); }
  function E() { return Almacen.estado; } function H() { return E().historia; }
  function crear(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; }
  function nace() { var h = H(); if (!h.creados) { h.creados = true; h.mina.torre = 3; E().vistas.intro = true; E().avisoMostrado = true; IDS.forEach(function (i) { E().vistas[i] = true; }); } }
  function tras() { Almacen.guardar(); if (window.Refrescar) Refrescar(); if (window.Energia) Energia.pintar(); if (window.Salud) Salud.actualizar(); if (window.Luces) Luces.pintar && Luces.pintar(); if (window.Bomba) Bomba.mapa(); if (window.Interfaz) Interfaz.pintar(); if (window.Retos2 && Retos2.pintar) Retos2.pintar(); pinta(); }
  // sube o baja de a un nivel como si se jugara: así salen los mismos avisos y premios
  function nivel(id, n) { nace(); var a = Almacen.niveles(id); if (n === a + 1) Almacen.superar(id, n); else { var q = E().actividades[id]; q.estrellas = Math.floor(n / 3); q.avance = n % 3; q.max = Math.max(n, n < a ? q.max | 0 : 0); q.hecha = q.hecha || n >= 3; } tras(); }
  function fila(t, v, min, max, f) { return '<label class="pr-f"><span>' + t + '</span><input type="range" min="' + min + '" max="' + max + '" value="' + v + '" data-f="' + f + '"><b>' + v + '</b></label>'; }
  function pinta() {
    if (!p) return; var h = H(), foco = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.f : null, y = $('.pr-c', p).scrollTop, tl = h.taller || { rep: [] };
    var x = '<h3>Edificios <small>nivel (0-15) · comida</small></h3>' + IDS.map(function (id) { var n = Almacen.niveles(id), rot = (h.destruidos || []).indexOf(id) >= 0; return '<div class="pr-e"><b>' + NOM[id] + '</b><span class="pr-es">' + '★★★★★'.slice(0, E().actividades[id].estrellas) + '</span><button data-n="' + id + ',-1">−</button><i>' + n + '</i><button data-n="' + id + ',1">+</button><button data-n="' + id + ',3">+★</button><span>🍎</span><button data-c="' + id + ',-1">−</button><i>' + Energia.comida(id) + '</i><button data-c="' + id + ',1">+</button><button data-d="' + id + '" title="Destruir o levantar">' + (rot ? '🏗️' : '💥') + '</button></div>'; }).join('') +
      '<div class="pr-b"><button data-a="todo0">Todo en 0</button><button data-a="todo1">Todo en 1★</button><button data-a="todo3">3★</button><button data-a="todo5">5★</button><button data-a="comida">Llenar comida</button><button data-a="hambre">Vaciar comida</button></div>' +
      '<h3>Indicadores</h3>' + fila('Cielo', Salud.cielo(), 0, 100, 'cielo') + fila('Suelo', Math.round(h.suelo || 0), 0, 28, 'suelo') + fila('Torre', Esperanza.valor(), 0, 100, 'torre') + fila('Fallos', h.fallos || 0, 0, 10, 'fallos') + fila('Granero', Energia.granero(), 0, 24, 'granero') +
      '<p class="pr-l">Tierra ' + Salud.tierra() + ' · Estudio ' + Salud.estudio() + ' · Éter ' + Salud.fe() + ' · ayudantes al ' + Math.round(Salud.destreza() * 100) + ' %</p>' +
      '<div class="pr-b"><button data-a="plantas">Campo maduro</button><button data-a="podrir">Pudrir plantas</button><button data-a="caja">Caja de semillas</button></div>' +
      '<h3>Máquinas del Taller</h3><div class="pr-b">' + Object.keys(MAQ).map(function (k) { return '<button data-m="' + k + '" class="' + (tl.rep.indexOf(k) >= 0 ? 'si' : '') + '">' + MAQ[k] + '</button>'; }).join('') + '<button data-a="averia">Averiar una</button><button data-a="fundadores">Carro de los fundadores</button></div>' +
      '<h3>Misiones, retos y secretos</h3><div class="pr-b">' + Object.keys(Luces.MIS).map(function (m) { return '<button data-mi="' + m + '" class="' + ((h.luces && h.luces.m && h.luces.m[m]) ? 'si' : '') + '">' + Luces.MIS[m].t.replace(/^(El|La|Los) /, '') + '</button>'; }).join('') + '<button data-a="secretos">Todos los secretos</button><button data-a="hojas">Las 5 hojas</button><button data-a="semilla">Semilla ancestral</button><button data-a="arboles">3 árboles majestuosos</button><button data-a="fruta">Fruta dorada</button></div>' +
      '<h3>Que pase algo</h3><div class="pr-b"><button data-a="meteoro">Meteoro</button><button data-a="veloz">Meteoro veloz</button><button data-a="cielon">Constelación</button><button data-a="corr">Corromper cristal (' + (h.corrVeces | 0) + ' de 3)</button><button data-a="corr0">Olvidar corrupciones</button><button data-a="caer">Romper cristal</button><button data-a="cristal">Poner cristal</button><button data-a="bomba">Bomba en la vagoneta</button><button data-a="explota">Paisaje quemado</button><button data-a="sana">Sanar 25 %</button><button data-a="ocaso">Observatorio listo</button><button data-a="reparto">Carro de reparto</button></div>';
    $('.pr-c', p).innerHTML = x; $('.pr-c', p).scrollTop = y; if (foco) { var q = $('[data-f="' + foco + '"]', p); if (q) q.focus(); }
  }
  var A = {
    todo0: function () { todos(0); }, todo1: function () { todos(3); }, todo3: function () { todos(9); }, todo5: function () { todos(15); },
    comida: function () { var c = H().comida = H().comida || {}; IDS.forEach(function (i) { c[i] = Energia.MAX; }); }, hambre: function () { H().comida = {}; },
    plantas: function () { for (var i = 0; i < 10; i++) __cosecha.plantar(1140 + (i % 5) * 34, 262 + Math.floor(i / 5) * 40, 170, 'tomate'); }, podrir: function () { Cosecha.dañar(99); }, caja: function () { Almacen.marcarReto('siembra'); __cosecha.s.caja = null; Cosecha.nuevaCaja(); },
    averia: function () { var V = __carros.vehiculos(), k = Object.keys(MAQ).filter(function (i) { return V[i] && V[i].auto; })[0]; if (k) __carros.vencer(k); }, fundadores: function () { H().retos2 = H().retos2 || {}; H().retos2.dorado = true; Carros.dorado(); },
    secretos: function () { Object.keys(Luces.ZONAS).forEach(function (z) { var s = Luces.ZONAS[z].s; Luces.marcar(s); }); }, hojas: function () { Hojas.datos().t = [0, 1, 2, 3, 4]; Hojas.dibujar(); }, semilla: function () { var h = H(); h.ancestral = h.ancestral || { semillas: 0, nivel: 0, arboles: [] }; h.ancestral.semillas++; h.ancestral.nivel = Math.max(1, h.ancestral.nivel); Ancestral.pintar(true); },
    arboles: function () { H().ancestral = { semillas: 0, nivel: 3, arboles: [0, 1, 2], fr: [0] }; Ancestral.pintar(true); }, fruta: function () { var a = H().ancestral = H().ancestral || { semillas: 0, nivel: 3, arboles: [0] }; if (!a.arboles.length) a.arboles = [0]; a.fr = [a.arboles[0]]; Ancestral.pintar(true); },
    meteoro: function () { Meteoros.lanzar(false); }, veloz: function () { Meteoros.lanzar(true); }, cielon: function () { if (window.Constelaciones) Constelaciones.forzar(); },
    corr: function () { var h = H(); h.torreRota = false; if (h.cristal !== 'azul') h.cristal = 'azul'; if (Salud.estrellas() < 1) todos(3); if (!h.corrupcion) Torre.corromper(false); }, corr0: function () { H().corrVeces = 0; if (H().corrupcion) Torre.demo('detener'); }, caer: function () { Torre.demo('caer'); },
    cristal: function () { var h = H(); h.torreRota = false; h.corrupcion = null; h.cristal = 'azul'; h.grietas = 0; h.mina.torre = 3; h.corrVeces = 0; Torre.actualizar(); }, bomba: function () { var h = H(); h.bomba = 'cargada'; h.mina.tipo = 'atomica'; h.mina.agotada = true; Carros.actualizar(); },
    explota: function () { H().mapaBomba = { t: ['atomica', 'antimateria', 'gravitatoria', 'mutagena'][Math.floor(Math.random() * 4)], v: 1 }; }, sana: function () { Bomba.curar(0.25); }, ocaso: function () { todos(15); H().pagina = true; H().cieloVal = 95; H().torre = 100; Observatorio.demo('listo'); }, reparto: function () { H().granero = 20; Carros.llamarReparto(); }
  };
  function todos(n) { nace(); IDS.forEach(function (id) { var q = E().actividades[id]; q.estrellas = Math.floor(n / 3); q.avance = n % 3; q.max = n; q.hecha = n >= 3; }); H().destruidos = []; if (n >= 3) { var c = H().comida = H().comida || {}; IDS.forEach(function (i) { c[i] = Math.max(c[i] | 0, 2); }); } }
  function clic(e) {
    var b = e.target.closest('button'); if (!b) return; var h = H(), d = b.dataset, v;
    if (d.x === 'cerrar') { cerrar(); return; } if (d.x === 'volver') { var r = localStorage.getItem(RESP); if (r) { localStorage.setItem(CLAVE, r); localStorage.removeItem(RESP); sessionStorage.setItem('reabrirCiudad', '1'); } Almacen.guardar = function () {}; location.reload(); return; }
    if (d.n) { v = d.n.split(','); nivel(v[0], Math.max(0, Math.min(15, Almacen.niveles(v[0]) + +v[1]))); return; }
    if (d.c) { v = d.c.split(','); h.comida = h.comida || {}; h.comida[v[0]] = Math.max(0, Math.min(Energia.MAX, (h.comida[v[0]] | 0) + +v[1])); }
    if (d.d) { nace(); var i = h.destruidos.indexOf(d.d); if (i >= 0) h.destruidos.splice(i, 1); else h.destruidos.push(d.d); }
    if (d.m) { nace(); var tl = h.taller = h.taller || { dentro: [], rep: [] }; tl.hechas = tl.hechas || []; if (tl.rep.indexOf(d.m) >= 0) { ['rep', 'dentro', 'hechas'].forEach(function (k) { tl[k] = tl[k].filter(function (q) { return q !== d.m; }); }); } else { ['rep', 'dentro', 'hechas'].forEach(function (k) { if (tl[k].indexOf(d.m) < 0) tl[k].push(d.m); }); } Almacen.guardar(); Carros.recuperar(); }
    if (d.mi) { nace(); Luces.cumplir(d.mi); } if (d.a && A[d.a]) { nace(); try { A[d.a](); } catch (er) { console.error(er); } } tras();
  }
  function cambia(e) { var d = e.target.dataset.f, v = +e.target.value, h = H(); if (!d) return; nace(); if (d === 'cielo') h.cieloVal = v; if (d === 'suelo') h.suelo = v; if (d === 'torre') h.torre = v; if (d === 'fallos') h.fallos = v; if (d === 'granero') h.granero = v; e.target.parentNode.querySelector('b').textContent = v; if (e.type === 'change') tras(); else { Salud.actualizar(); if (window.Ciudad) Ciudad.actualizar(); Energia.pintar(); } }
  function cerrar() { if (p) { p.remove(); p = null; } }
  function abrir() {
    if (p) { cerrar(); return; } try { if (!localStorage.getItem(RESP)) localStorage.setItem(RESP, localStorage.getItem(CLAVE) || ''); } catch (e) { /* sin guardado */ }
    if (!document.body.classList.contains('modo-algo')) { var b = $('#est-1'); if (b) b.click(); }
    p = crear('aside', 'panel-pruebas', '<header><b>🧪 Panel de pruebas</b><button data-x="volver" title="Descarta los cambios">Volver a mi partida</button><button data-x="cerrar" aria-label="Cerrar">✕</button></header><div class="pr-c"></div>'); p.setAttribute('aria-label', 'Panel de pruebas'); document.body.appendChild(p);
    p.addEventListener('click', clic); p.addEventListener('input', cambia); p.addEventListener('change', cambia); ['pointerdown', 'keydown'].forEach(function (k) { p.addEventListener(k, function (e) { e.stopPropagation(); }); }); pinta();
  }
  setInterval(function () { if (p && !p.matches(':hover')) pinta(); }, 3000);
  window.Pruebas = { abrir: abrir, cerrar: cerrar, iniciar: function () {
    var d = $('.evaluador-botones'); if (d) { var b = crear('button', '', '🧪 Abrir el panel de pruebas'); b.type = 'button'; b.addEventListener('click', function () { $('#dlgAjustes').close(); abrir(); }); d.insertBefore(b, d.firstChild); }
    if (/[?&]pruebas/.test(location.search)) setTimeout(abrir, 900);
  } };
})();
