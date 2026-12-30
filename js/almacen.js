/* Almacén: progreso del estudiante y configuración.
   Guarda en localStorage; si el navegador lo bloquea (por ejemplo dentro de un
   iframe), funciona igual en memoria durante la sesión. */
(function () {
  'use strict';

  var CLAVE = 'algoritmos_progreso_v1';
  var IDS_OBLIGATORIAS = ['piano', 'receta', 'robot'];
  var IDS_TODAS = ['piano', 'receta', 'robot', 'arbol', 'robots', 'libro'];
  var MAX_ESTRELLAS = 5;

  // Reglas del resplandor de la pieza "Algoritmos" en el menú inicial.

  // Estado de la historia de la ciudad (carros, bomba, torre, finales y premios)
  function nuevaHistoria() {
    return {
      energizados: [],            // edificios ya energizados por el carro con cristal
      bomba: 'no',                // no | cargada | descontrolada | explotada | descartada
      creados: false,             // los edificios aparecen al poner el primer cristal en la torre
      corrupcion: null,           // null | curso | critica
      finales: { malo: false, bueno: false },
      torreRota: false,           // la torre perdió su progreso (solo se ve)
      objetos: true,
      agujeros: [],               // meteoros que cayeron durante la corrupción ([x, y])
      pos: {},                    // posición de carros y obstáculos entre visitas
      monedas: 0, premios: 0,     // alertas recogidas y plantas ganadas
      taller: { dentro: [], rep: [] },   // carros averiados dentro del taller / ya reparados
      entregas: {}, cajasTorre: 0, abundancia: false,   // cajas de fruta repartidas por el carro de frutas
      pruebas: { rojo: 0, azul: 0, amarillo: 0 }, errores: 0, etica: null, cartel: null, eleccion: null,   // desactivar la bomba y qué se eligió
      destruidos: [], apoc: null, estrellasCaidas: 0, plantas: [], entregasT: {}, torreT: [], cieloVal: 50, observatorio: 0, fallos: 0, combos: {}, energia: {}, cristal: 'azul', blanco: null, grietas: 0, ancestral: null, hojas: null, lore: 0, retos2: {}, patrimonio: null, fragmento: null, pagina: false, escudo: 0, nunca: null, semilla: false, tMapa: 0, mina: { torre: 0, carga: 0, sacados: 0, avisos: 0, agotada: false, tipo: null }, mapaBomba: null                // edificios destruidos, fase del apocalipsis…
    };
  }

  function porDefecto() {
    var acts = {};
    IDS_TODAS.forEach(function (id) {
      acts[id] = { hecha: false, estrellas: 0, avance: 0, max: 0, intentos: 0 };   // avance: niveles ya superados de la próxima estrella (0-2) · max: lo más alto que llegó (en niveles)
    });
    return {
      actividades: acts,
      avisoMostrado: false,
      retos: { cielo: false, energia: false, siembra: false }, // secretos del paisaje (no puntúan)
      historia: nuevaHistoria(),
      hallazgos: { cielo: [] },  // objetos del cielo ya tocados
      vistas: {},      // actividades cuya entrada animada ya se vio (solo ocurre la primera vez)
      secreto: false, // ya encontró a Nodo
      config: {
        dificultad: 'media',   // facil | media | dificil
        leer: false,           // lectura en voz alta automática
        apoyoVisual: true,     // color y destello además del sonido
        fuenteLegible: false,
        tamano: 100,           // porcentaje del texto
        contraste: false,
        daltonismo: false,     // íconos ✓ / ✗ además del color
        sonido: true,
        animaciones: true
      }
    };
  }

  // Juegos de piedra (piezas.js): ayudas ya vistas, maestría, murales leídos y páginas del libro
  function limpiarPiedra(q) {
    var cr = {}; if (q.cristal && typeof q.cristal === 'object') Object.keys(q.cristal).forEach(function (k) { if (+k >= 1 && +k <= 15) cr[+k] = Math.max(1, Math.min(3, q.cristal[k] | 0)); });
    var o = { vistos: {}, maestria: {}, murales: [], libro: [], cristal: cr };
    if (q.vistos && typeof q.vistos === 'object') Object.keys(q.vistos).forEach(function (k) { if (q.vistos[k]) o.vistos[k] = 1; });
    if (q.maestria && typeof q.maestria === 'object') Object.keys(q.maestria).forEach(function (k) { o.maestria[k] = Math.max(0, Math.min(2, q.maestria[k] | 0)); });
    if (Array.isArray(q.murales)) o.murales = q.murales.filter(function (n, i, l) { return typeof n === 'number' && n >= 0 && n < 6 && l.indexOf(n) === i; });
    if (Array.isArray(q.libro)) o.libro = q.libro.filter(function (g) { return g && typeof g.r === 'number' && typeof g.p === 'number' && Array.isArray(g.e) && g.e.length; }).slice(-60).map(function (g) { return { r: g.r, p: g.p, e: g.e.slice(0, 12).map(String), t: String(g.t || '').slice(0, 44), m: String(g.m || '').slice(0, 80) }; });
    return o;
  }

  function leerCrudo() {
    try { return window.localStorage.getItem(CLAVE); } catch (e) { return null; }
  }
  function escribirCrudo(texto) {
    try { window.localStorage.setItem(CLAVE, texto); return true; } catch (e) { return false; }
  }

  // ?escena=…  partida de muestra del diagrama de la historia: no lee ni guarda nada (la partida real no cambia)
  var MUESTRA = /[?&]escena=/.test(location.search);
  function cargar() {
    var base = porDefecto(); if (MUESTRA) return base;
    var crudo = leerCrudo();
    if (!crudo) return base;
    try {
      var p = JSON.parse(crudo);
      if (p && p.config) { Object.assign(base.config, p.config); }
      if (p && p.actividades) {
        IDS_TODAS.forEach(function (id) {
          if (p.actividades[id]) { Object.assign(base.actividades[id], p.actividades[id]); var q = base.actividades[id]; q.avance = q.estrellas >= MAX_ESTRELLAS ? 0 : Math.max(0, Math.min(2, q.avance | 0)); q.max = Math.max(q.max | 0, q.estrellas * 3 + q.avance); }
        });
      }
      base.avisoMostrado = !!(p && p.avisoMostrado);
      base.secreto = !!(p && p.secreto);
      base.sobreviviente = !!(p && p.sobreviviente);
      if (p && p.piedra && typeof p.piedra === 'object') base.piedra = limpiarPiedra(p.piedra);
      if (p && p.finalesVistos && typeof p.finalesVistos === 'object') base.finalesVistos = p.finalesVistos;
      if (p && p.vistas && typeof p.vistas === 'object') base.vistas = p.vistas;
      if (p && p.historia && typeof p.historia === 'object') {
        var h = p.historia, hb = base.historia;
        if (Array.isArray(h.energizados)) hb.energizados = h.energizados.filter(function (id) { return IDS_TODAS.indexOf(id) >= 0; });
        ['bomba', 'corrupcion'].forEach(function (k) { if (typeof h[k] === 'string') hb[k] = h[k]; });
        hb.torreRota = !!h.torreRota; if (hb.bomba === 'armada') hb.bomba = 'cargada'; if (hb.bomba === 'perdida') hb.bomba = 'descartada';   // (partidas de versiones anteriores)
        
        if (Array.isArray(h.agujeros)) hb.agujeros = h.agujeros.slice(0, 11);
        if (h.pos && typeof h.pos === 'object') hb.pos = h.pos;
        ['monedas', 'premios'].forEach(function (k) { if (typeof h[k] === 'number') hb[k] = h[k]; });
        if (h.finales) { hb.finales.malo = !!h.finales.malo; hb.finales.bueno = !!h.finales.bueno; hb.finales.salvado = !!h.finales.salvado; }
        if (h.taller && Array.isArray(h.taller.dentro) && Array.isArray(h.taller.rep)) hb.taller = { dentro: h.taller.dentro.slice(0, 8), rep: h.taller.rep.slice(0, 8), abierto: !!h.taller.abierto, hechas: Array.isArray(h.taller.hechas) ? h.taller.hechas.slice(0, 5) : h.taller.rep.slice(0, 5) };
        if (h.entregas && typeof h.entregas === 'object') hb.entregas = h.entregas;
        ['cajasTorre', 'estrellasCaidas'].forEach(function (k) { if (typeof h[k] === 'number') hb[k] = h[k]; });
        hb.abundancia = !!h.abundancia;
        if (Array.isArray(h.plantas)) hb.plantas = h.plantas.filter(function (p) { return p && typeof p.x === 'number'; }).slice(0, 20);
        if (h.entregasT && typeof h.entregasT === 'object') hb.entregasT = h.entregasT;
        if (Array.isArray(h.torreT)) hb.torreT = h.torreT.slice(0, 30);
        if (h.combos && typeof h.combos === 'object') hb.combos = { desact: !!h.combos.desact, festival: !!h.combos.festival, pagina: !!h.combos.pagina };
        if (h.mina && typeof h.mina === 'object') { ['torre', 'carga', 'sacados', 'avisos'].forEach(function (k) { hb.mina[k] = Math.max(0, Math.min(k === 'sacados' ? 999 : 3, h.mina[k] | 0)); }); hb.mina.agotada = !!h.mina.agotada; hb.mina.tipo = ['atomica', 'antimateria', 'gravitatoria', 'mutagena'].indexOf(h.mina.tipo) >= 0 ? h.mina.tipo : null; }
        else if (hb.energizados.length || hb.bomba !== 'no' || IDS_TODAS.some(function (id) { return base.actividades[id].estrellas > 0; })) hb.mina.torre = 1;   // partidas guardadas antes de que existiera la mina: la torre ya estaba encendida
        hb.otra = !!h.otra; hb.creados = !!h.creados || hb.mina.torre > 2 || !hb.otra && ( hb.torreRota || hb.energizados.length > 0 || hb.bomba !== 'no' || IDS_TODAS.some(function (id) { return base.actividades[id].intentos > 0 || base.actividades[id].hecha; }));
        ['azul', 'blanco'].forEach(function (k) { if (h.cristal === k) hb.cristal = k; }); if (h.cristal === null) hb.cristal = null;
        ['blanco', 'ancestral', 'hojas', 'patrimonio', 'fragmento'].forEach(function (k) { if (h[k] && typeof h[k] === 'object' || typeof h[k] === 'string') hb[k] = h[k]; }); if (h.retos2 && typeof h.retos2 === 'object') hb.retos2 = h.retos2; hb.lore = h.lore | 0;
        ['grietas', 'escudo', 'tMapa', 'descuido'].forEach(function (k) { if (typeof h[k] === 'number') hb[k] = h[k]; }); hb.pagina = !!h.pagina; hb.semilla = !!h.semilla;
        if (h.nunca && Array.isArray(h.nunca.dan)) hb.nunca = h.nunca;
        hb.sellada = !!h.sellada; if (h.luces && typeof h.luces === 'object') hb.luces = { m: Object.assign({}, h.luces.m), s: Object.assign({}, h.luces.s), notas: h.luces.notas | 0, faroles: h.luces.faroles | 0, aves: h.luces.aves | 0 }; if (h.luces && h.luces.r) hb.luces.r = Object.assign({}, h.luces.r);
        if (h.mapaBomba && typeof h.mapaBomba.v === 'number' && typeof h.mapaBomba.t === 'string') hb.mapaBomba = { t: h.mapaBomba.t, v: Math.max(0, Math.min(1, h.mapaBomba.v)) };
        if (h.energia && typeof h.energia === 'object') { hb.energia = {}; Object.keys(h.energia).forEach(function (k) { if (IDS_TODAS.indexOf(k) >= 0 && typeof h.energia[k] === 'number') hb.energia[k] = Math.max(0, Math.min(100, h.energia[k])); }); }
        if (h.comida && typeof h.comida === 'object') { hb.comida = {}; Object.keys(h.comida).forEach(function (k) { if (IDS_TODAS.indexOf(k) >= 0) hb.comida[k] = Math.max(0, Math.min(8, h.comida[k] | 0)); }); } hb.granero = Math.max(0, Math.min(24, h.granero | 0)); hb.primera = !!h.primera; hb.suelo = Math.max(0, Math.min(50, +h.suelo || 0)); if (h.causa && typeof h.causa === 'object') hb.causa = h.causa; if (h.defensa && typeof h.defensa === 'object') hb.defensa = { frag: Math.max(0, Math.min(12, h.defensa.frag | 0)), suelo: Array.isArray(h.defensa.suelo) ? h.defensa.suelo.slice(0, 5) : [], semillas: h.defensa.semillas | 0, escudo: h.defensa.escudo && typeof h.defensa.escudo.id === 'string' ? { id: h.defensa.escudo.id, t: h.defensa.escudo.t | 0 } : null };
        if (typeof h.torre === 'number') hb.torre = Math.max(0, Math.min(100, h.torre)); hb.corrVeces = Math.max(0, Math.min(3, h.corrVeces | 0)); hb.tCorr = Math.max(0, +h.tCorr || 0);
        ['cieloVal', 'observatorio', 'fallos', 'mejoras'].forEach(function (k) { if (typeof h[k] === 'number') hb[k] = h[k]; });
        if (h.cons && typeof h.cons === 'object') hb.cons = { n: Math.max(0, Math.min(999, h.cons.n | 0)), t: Math.max(0, Math.min(330, +h.cons.t || 0)), fig: typeof h.cons.fig === 'string' ? h.cons.fig : null, tinte: typeof h.cons.tinte === 'string' ? h.cons.tinte : null, calma: Math.max(0, Math.min(90, +h.cons.calma || 0)) };
        if (h.pruebas && typeof h.pruebas === 'object') ['rojo', 'azul', 'amarillo'].forEach(function (k) { var v = h.pruebas[k]; hb.pruebas[k] = v === true ? 3 : Math.max(0, Math.min(3, v | 0)); });
        hb.errores = Math.max(0, h.errores | 0); if (h.etica === 'listo') hb.etica = 'listo'; if (Array.isArray(h.cartel) && h.cartel.length === 2) hb.cartel = h.cartel.slice();
        if (typeof h.eleccion === 'string') hb.eleccion = h.eleccion;
        if (Array.isArray(h.destruidos)) hb.destruidos = h.destruidos.filter(function (id) { return IDS_TODAS.indexOf(id) >= 0; });
        if (h.apoc && typeof h.apoc === 'object') hb.apoc = h.apoc;
      }
      if (p && p.hallazgos && Array.isArray(p.hallazgos.cielo)) base.hallazgos.cielo = p.hallazgos.cielo.slice();
      if (p && p.retos && typeof p.retos === 'object') Object.keys(base.retos).forEach(function (k) { base.retos[k] = !!p.retos[k]; });
    } catch (e) { /* datos dañados: se parte de cero */ }
    return base;
  }

  var estado = cargar();

  function guardar() { if (!MUESTRA) escribirCrudo(JSON.stringify(estado)); }

  function hechas() {
    return IDS_TODAS.filter(function (id) { return estado.actividades[id].hecha; }).length;
  }
  function obligatoriasHechas() {
    return IDS_OBLIGATORIAS.filter(function (id) { return estado.actividades[id].hecha; }).length;
  }

  // pendiente -> azul (3 obligatorias) -> oro (algún final)
  function estadoPieza() {
    if (obligatoriasHechas() < IDS_OBLIGATORIAS.length) return 'pendiente';
    // azul = etapa de Algoritmos terminada (las 3 obligatorias) · oro = además ya se descubrió algún final de la ciudad
    return Object.keys(estado.finalesVistos || {}).some(function (k) { return estado.finalesVistos[k]; }) ? 'oro' : 'azul';
  }

  function registrar(id, resultado) {
    var a = estado.actividades[id];
    if (!a) return;
    a.intentos += 1;
    if (resultado && resultado.aprobado) a.hecha = true;
    var est = Math.max(0, Math.min(MAX_ESTRELLAS, (resultado && resultado.estrellas) | 0));
    a.estrellas = Math.max(a.estrellas, est);   // solo cuenta si supera lo que el edificio tiene ahora
    guardar();
  }

  /* 15 niveles por edificio: cada 3 dan una estrella. Lo que tiene un edificio, en niveles = 3 × estrellas + avance. */
  var NIVELES = 15;
  function niveles(id) { var a = estado.actividades[id]; return a.estrellas >= MAX_ESTRELLAS ? NIVELES : a.estrellas * 3 + (a.avance | 0); }
  function siguiente(id) { return Math.min(NIVELES, niveles(id) + 1); }
  function poner(id, n) { var a = estado.actividades[id]; n = Math.max(0, Math.min(NIVELES, n)); a.estrellas = Math.floor(n / 3); a.avance = n % 3; a.max = Math.max(a.max | 0, n); a.hecha = a.hecha || a.estrellas > 0; guardar(); return n; }
  // se superó un nivel. Solo cuenta si era el siguiente; volver a uno anterior es practicar. Devuelve {cuenta, estrella, estrellas, avance}
  function superar(id, n) {
    var a = estado.actividades[id]; if (!a) return { cuenta: false, estrella: false, estrellas: 0, avance: 0 }; var antes = a.estrellas, cuenta = n === siguiente(id) && niveles(id) < NIVELES;
    if (cuenta) { poner(id, n); if (a.estrellas > antes) window.Almacen.registrar(id, { aprobado: true, estrellas: a.estrellas, gano: true }); }
    alSuperar.forEach(function (f) { try { f(id, n, cuenta); } catch (e) { console.error(e); } }); return { cuenta: cuenta, estrella: a.estrellas > antes, estrellas: a.estrellas, avance: a.avance | 0 };
  }
  var alSuperar = [];
  // un golpe (meteoro, esquirla, cristal corrupto…) quita niveles; se recuperan jugando o con ayuda. Devuelve cuántos quitó
  function perder(id, k) { var n = niveles(id); return n - poner(id, n - k); }
  function regalar(id, k) { return poner(id, niveles(id) + k); }
  // edificios que tienen menos de lo que llegaron a tener, el más golpeado primero
  function golpeados() { return IDS_TODAS.filter(function (id) { return (estado.actividades[id].max | 0) > niveles(id) && (estado.historia.destruidos || []).indexOf(id) < 0; }).sort(function (a, b) { return (estado.actividades[b].max - niveles(b)) - (estado.actividades[a].max - niveles(a)); }); }
  function recuperar(id, k) { var a = estado.actividades[id], n = niveles(id); return poner(id, Math.min(Math.max(a.max | 0, n), n + k)) - n; }

  // Solo para el modo evaluador: fija un estado de progreso de demostración.
  function retosHechos() {
    return Object.keys(estado.retos).filter(function (k) { return estado.retos[k]; }).length;
  }
  function hallazgo(grupo, id) {
    var l = estado.hallazgos[grupo];
    if (!l || l.indexOf(id) >= 0) return false;
    l.push(id); guardar(); return true;
  }
  function marcarReto(id) {
    if (!(id in estado.retos) || estado.retos[id]) return false;
    estado.retos[id] = true; guardar(); return true;
  }

  function demo(modo) {
    if (modo === 'ninguno') { estado.historia = nuevaHistoria(); } else { estado.historia.creados = true; estado.historia.mina.torre = 1; }
    if (modo === 'seis') { IDS_TODAS.forEach(function (id) { if (estado.historia.energizados.indexOf(id) < 0) estado.historia.energizados.push(id); }); estado.retos.energia = true; guardar(); return; }
    if (modo === 'ninguno') { Object.keys(estado.retos).forEach(function (k) { estado.retos[k] = false; }); estado.hallazgos.cielo = []; }
    if (modo === 'retos') { Object.keys(estado.retos).forEach(function (k) { estado.retos[k] = true; }); guardar(); return; }
    IDS_TODAS.forEach(function (id) {
      var a = estado.actividades[id];
      a.hecha = false; a.estrellas = 0;
    });
    var hacer = [];
    if (modo === 'obligatorias') hacer = IDS_OBLIGATORIAS.slice();
    if (modo === 'azul') hacer = IDS_OBLIGATORIAS.concat(['arbol']);
    if (modo === 'oro') hacer = IDS_TODAS.slice();
    hacer.forEach(function (id) {
      estado.actividades[id].hecha = true;
      estado.actividades[id].estrellas = modo === 'oro' ? MAX_ESTRELLAS : 4;
    });
    estado.avisoMostrado = hacer.length >= IDS_OBLIGATORIAS.length;
    estado.secreto = false;
    guardar();
  }

  function reiniciarProgreso() {
    var cfg = estado.config, sob = estado.sobreviviente, fv = estado.finalesVistos || {};
    estado = porDefecto();
    estado.config = cfg; estado.sobreviviente = !!sob; estado.finalesVistos = fv; // se conserva la configuración, la marca de sobreviviente y los finales ya vistos
    guardar();
  }
  // otra historia: se empieza de nuevo, pero no del todo. Quedan hasta 2 estrellas por edificio, los secretos, el libro y el diario.
  // Las misiones, los retos y el resto de estrellas se ganan otra vez: cada final pide su propio camino.
  function otraHistoria() {
    var est = {}, s = window.Luces ? Luces.secretos() : {}, pi = estado.piedra, vi = estado.vistas; IDS_TODAS.forEach(function (id) { est[id] = Math.min(2, estado.actividades[id].estrellas); }); reiniciarProgreso();
    IDS_TODAS.forEach(function (id) { estado.actividades[id].estrellas = est[id]; estado.actividades[id].max = est[id] * 3; estado.actividades[id].hecha = est[id] > 0; }); if (pi) estado.piedra = pi; estado.vistas = vi || {}; estado.avisoMostrado = true; estado.historia.otra = true; estado.historia.torre = 40; estado.historia.luces = { m: {}, s: s, r: {} }; guardar();
  }
  // tras el apocalipsis: todo vuelve a empezar, pero queda el letrero de "sobreviviente"
  function reiniciarSobreviviente() { var cfg = estado.config, fv = estado.finalesVistos || {}, pi = estado.piedra; estado = porDefecto(); estado.config = cfg; if (pi) estado.piedra = pi; estado.sobreviviente = true; estado.finalesVistos = fv; guardar(); }
  // diario de finales: cada final visto queda guardado aunque se reinicie la ciudad
  function finalVisto(id) { estado.finalesVistos = estado.finalesVistos || {}; if (!estado.finalesVistos[id]) { estado.finalesVistos[id] = true; guardar(); return true; } return false; }

  window.Almacen = {
    otraHistoria: otraHistoria, NIVELES: NIVELES, niveles: niveles, siguiente: siguiente, superar: superar, perder: perder, recuperar: recuperar, regalar: regalar, golpeados: golpeados, alSuperar: function (f) { alSuperar.push(f); },
    get estado() { return estado; },
    IDS_OBLIGATORIAS: IDS_OBLIGATORIAS,
    IDS_TODAS: IDS_TODAS,
    retosHechos: retosHechos,
    marcarReto: marcarReto,
    hallazgo: hallazgo,
    MAX_ESTRELLAS: MAX_ESTRELLAS,
    guardar: guardar,
    hechas: hechas,
    obligatoriasHechas: obligatoriasHechas,
    estadoPieza: estadoPieza,
    registrar: registrar,
    demo: demo,
    reiniciarProgreso: reiniciarProgreso,
    reiniciarSobreviviente: reiniciarSobreviviente,
    finalVisto: finalVisto
  };
})();
