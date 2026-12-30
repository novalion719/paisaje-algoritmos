/* Aplicación principal: pantallas, progreso, ajustes y carga de juegos.

   CONTRATO PARA CADA JUEGO (js/juegos/<id>.js):
     window.JUEGOS.<id> = {
       iniciar: function (contenedor, ctx) { ... }
     };
   donde ctx = {
     info:        datos de la actividad (titulo, bloom, inteligencia, tipo...),
     config:      ajustes actuales (dificultad, apoyoVisual, sonido, ...),
     hablar(txt): lee un texto en voz alta si el estudiante lo activó,
     finalizar({aprobado, estrellas}): guarda el resultado y vuelve al menú,
     salir():     vuelve al menú sin guardar nada
   }
*/
(function () {
  'use strict';

  window.JUEGOS = window.JUEGOS || {};

  var ACTIVIDADES = [
    { id: 'piano',  n: 1, titulo: 'El piano memoria',          icono: '🎹', tipo: 'obligatoria', campo: 'Artes', lugar: 'Escuela de Artes', bloom: 'Recordar',   inteligencia: 'Musical',          x: 6,  y: 10 },
    { id: 'receta', n: 2, titulo: 'El mural de los fundadores', icono: '🧩', tipo: 'obligatoria', campo: 'Cultura', lugar: 'Casa de las Culturas', bloom: 'Comprender', inteligencia: 'Visual-espacial',  x: 60, y: 6 },
    { id: 'robot',  n: 3, titulo: 'Robot cosechador',          icono: '🤖', tipo: 'obligatoria', campo: 'Ingeniería', lugar: 'Invernadero de Ingeniería', bloom: 'Aplicar',    inteligencia: 'Lógico-matemática', x: 33, y: 38 },
    { id: 'arbol',  n: 4, titulo: 'Luz para el huerto',         icono: '🌱', tipo: 'optativa',    campo: 'Biología', lugar: 'Instituto de Biología', bloom: 'Analizar',   inteligencia: 'Naturalista',      x: 72, y: 46 },
    { id: 'robots', n: 5, titulo: 'El cristal del altar',       icono: '🔷', tipo: 'optativa',    campo: 'Filosofía y ética', lugar: 'Taller de Ética de las Máquinas', bloom: 'Evaluar',    inteligencia: 'Intrapersonal',    x: 8,  y: 58 },
    { id: 'libro',  n: 6, titulo: 'Lluvia de palabras',         icono: '📖', tipo: 'voluntaria',  campo: 'Lenguaje', lugar: 'Facultad de Lenguaje', bloom: 'Crear',      inteligencia: 'Lingüística',      x: 46, y: 70 }
  ];
  var NOMBRE_TIPO = { obligatoria: 'Obligatoria', optativa: 'Optativa', voluntaria: 'Voluntaria' };

  function $(sel) { return document.querySelector(sel); }
  // El juego secreto se abre desde el núcleo; no es una actividad ni puntúa
  var SECRETO = { id: 'invasores', titulo: 'Invasores de cristal', icono: '👾', tipo: 'voluntaria', bloom: '', inteligencia: 'Juego secreto' };
  var CORTOS = { piano: 'Artes', receta: 'Cultura', robot: 'Ingeniería', arbol: 'Biología', robots: 'Ética', libro: 'Lenguaje' };
  function porId(id) { return id === SECRETO.id ? SECRETO : (window.Luces && Luces.info(id)) || ACTIVIDADES.filter(function (a) { return a.id === id; })[0]; }
  function cfg() { return Almacen.estado.config; }

  var pantallaActual = 'inicio';
  var pantallaCompletaActual = false; // el juego abierto ocupa toda la ventana

  /* ---------- Voz ---------- */
  // Elige la mejor voz en español: primero las LOCALES (no dependen de internet y
  // respetan el tono), prefiriendo una voz femenina; las "online" solo si no hay otra.
  function elegirVoz() {
    var todas = window.speechSynthesis.getVoices();
    var es = [];
    for (var i = 0; i < todas.length; i++) {
      if (((todas[i].lang || '').toLowerCase()).indexOf('es') === 0) es.push(todas[i]);
    }
    if (!es.length) return null;
    var locales = es.filter(function (v) { return v.localService; });
    var grupo = locales.length ? locales : es;
    var preferidas = /sabina|helena|paulina|laura|monica|m[oó]nica|female|mujer/i;
    for (var j = 0; j < grupo.length; j++) { if (preferidas.test(grupo[j].name)) return grupo[j]; }
    var orden = ['es-co', 'es-mx', 'es-us', 'es-419', 'es-ar', 'es-cl', 'es-pe', 'es-ve'];
    var mejor = grupo[0]; var puntos = 99;
    for (var k = 0; k < grupo.length; k++) {
      var l = (grupo[k].lang || '').toLowerCase().replace('_', '-');
      var p = orden.indexOf(l); if (p === -1) p = 50;
      if (p < puntos) { puntos = p; mejor = grupo[k]; }
    }
    return mejor;
  }
  // estilo 'melo' = voz de caricatura del pollito (más aguda y un poco más rápida).
  // Si hay audios grabados de Melo (window.VOCES_MELO), se usan primero.
  // Si la voz elegida no arranca (por ejemplo una voz online sin internet), reintenta
  // con la voz por defecto del navegador para que Melo nunca se quede mudo.
  var hablaId = 0;
  window.Hablar = function (t, f) { hablar(t, f); };
  function hablar(texto, forzar, estilo) {
    if (!forzar && !cfg().leer) return;
    if (estilo === 'melo' && window.VOCES_MELO && window.VOCES_MELO[texto]) {
      try {
        if (window.__audioMelo) window.__audioMelo.pause();
        window.__audioMelo = new Audio(window.VOCES_MELO[texto]);
        window.__audioMelo.play().catch(function () {});
        return;
      } catch (e) { /* si falla el audio grabado, se usa la voz del navegador */ }
    }
    if (!('speechSynthesis' in window)) return;
    var id = ++hablaId;
    function decir(simple) {
      var u = new SpeechSynthesisUtterance(texto);
      u.lang = 'es-CO';
      if (!simple) {
        var v = elegirVoz(); if (v) { u.voice = v; u.lang = v.lang; }
        if (estilo === 'melo') { u.pitch = 1.7; u.rate = 1.1; }
      }
      var arranco = false;
      u.onstart = function () { arranco = true; };
      u.onerror = function () { if (!arranco && !simple && id === hablaId) { window.speechSynthesis.cancel(); decir(true); } };
      window.speechSynthesis.speak(u);
      if (!simple) {
        setTimeout(function () {
          if (!arranco && id === hablaId) { try { window.speechSynthesis.cancel(); } catch (e) {} decir(true); }
        }, 2500);
      }
    }
    try {
      window.speechSynthesis.cancel();
      // Chrome/Edge a veces ignoran un speak() inmediato después de cancel(): se espera un instante
      setTimeout(function () { if (id === hablaId) { try { decir(false); } catch (e) { /* sin voz */ } } }, 40);
    } catch (e) { /* sin voz disponible: no pasa nada */ }
  }
  /* ---------- Avisos ---------- */
  var temporizadorAviso = null;
  function aviso(texto) {
    var el = $('#aviso');
    el.textContent = texto;
    el.hidden = false;
    clearTimeout(temporizadorAviso);
    temporizadorAviso = setTimeout(function () { el.hidden = true; }, 3500);
  }

  /* ---------- Ajustes ---------- */
  function aplicarConfig() {
    var c = cfg();
    document.body.classList.toggle('fuente-legible', !!c.fuenteLegible);
    document.body.classList.toggle('contraste', !!c.contraste);
    document.body.classList.toggle('daltonismo', !!c.daltonismo);
    document.body.classList.toggle('sin-animaciones', !c.animaciones);
    document.documentElement.style.fontSize = (16 * c.tamano / 100) + 'px';
  }

  function cargarAjustesEnFormulario() {
    var c = cfg();
    var radios = document.querySelectorAll('input[name="dificultad"]');
    for (var i = 0; i < radios.length; i++) radios[i].checked = (radios[i].value === c.dificultad);
    $('#cfgLeer').checked = c.leer;
    $('#cfgApoyoVisual').checked = c.apoyoVisual;
    $('#cfgFuente').checked = c.fuenteLegible;
    $('#cfgContraste').checked = c.contraste;
    $('#cfgDaltonismo').checked = c.daltonismo;
    $('#cfgSonido').checked = c.sonido;
    $('#cfgAnimaciones').checked = c.animaciones;
    $('#cfgTamano').value = c.tamano;
  }

  function conectarAjustes() {
    var c = cfg();
    function enlazar(idCheck, clave) {
      $(idCheck).addEventListener('change', function (e) { c[clave] = e.target.checked; Almacen.guardar(); aplicarConfig(); });
    }
    enlazar('#cfgLeer', 'leer');
    enlazar('#cfgApoyoVisual', 'apoyoVisual');
    enlazar('#cfgFuente', 'fuenteLegible');
    enlazar('#cfgContraste', 'contraste');
    enlazar('#cfgDaltonismo', 'daltonismo');
    enlazar('#cfgSonido', 'sonido');
    enlazar('#cfgAnimaciones', 'animaciones');
    $('#cfgTamano').addEventListener('input', function (e) { c.tamano = parseInt(e.target.value, 10); Almacen.guardar(); aplicarConfig(); });
    var radios = document.querySelectorAll('input[name="dificultad"]');
    for (var i = 0; i < radios.length; i++) {
      radios[i].addEventListener('change', function (e) { c.dificultad = e.target.value; Almacen.guardar(); });
    }

    // Modo evaluador
    var demos = document.querySelectorAll('[data-demo]');
    for (var j = 0; j < demos.length; j++) {
      demos[j].addEventListener('click', function (e) {
        var dm = e.target.getAttribute('data-demo'); Almacen.demo(dm); if (dm === 'ninguno') { location.reload(); return; }
        refrescar();
        aviso('Estado de demostración aplicado.');
      });
    }
    $('#btnReiniciar').addEventListener('click', function () {
      Almacen.reiniciarProgreso(); location.reload();   // se recarga para que nada de lo que estaba en marcha siga en la partida nueva
    });

    $('#btnAjustes').addEventListener('click', function () { cargarAjustesEnFormulario(); $('#dlgAjustes').showModal(); });
    $('#btnCerrarAjustes').addEventListener('click', function () { $('#dlgAjustes').close(); });
  }

  /* ---------- Navegación ---------- */
  function mostrar(nombre) {
    pantallaActual = nombre;
    ['inicio', 'algoritmos', 'juego'].forEach(function (n) {
      $('#pantalla-' + n).hidden = (n !== nombre);
    });
    $('#btnInicio').hidden = (nombre === 'inicio');
    document.body.classList.toggle('modo-juego', nombre === 'juego' && pantallaCompletaActual);
    document.body.classList.toggle('modo-menu', nombre === 'inicio');
    document.body.classList.toggle('modo-algo', nombre === 'algoritmos'); var gu = $('#guiaAhora'); if (gu && nombre !== 'algoritmos') gu.hidden = true;
    window.scrollTo(0, 0);
    refrescar();
    if (nombre === 'inicio') hablar('Menú inicial. Elige la unidad uno: Algoritmos.');
    if (nombre === 'algoritmos') { Ciudad.centrar(); hablar('Ciudad de los algoritmos. Entra al edificio que quieras.'); if (window.Salud) setTimeout(Salud.intro, 700); }
  }

  function textoDePantalla() {
    if (pantallaActual === 'inicio') return 'Menú inicial. Elige la unidad uno: Algoritmos.';
    if (pantallaActual === 'algoritmos') return $('#textoProgreso').textContent + ' Elige la actividad que quieras. Las verdes son obligatorias.';
    return (window.__textoJuego || 'Actividad en curso.');
  }

  /* ---------- Menú inicial ---------- */
  function renderInicio() {
    var estado = Almacen.estadoPieza();
    $('#pieza').className = 'pieza ' + estado;
    var nombres = {
      pendiente: 'Unidad 1: Algoritmos. Aún falta completar las actividades obligatorias.',
      azul: 'Unidad 1: Algoritmos, etapa terminada.',
      oro: 'Unidad 1: Algoritmos, etapa terminada y un final descubierto.'
    };
    $('#est-1').setAttribute('aria-label', nombres[estado]);
    $('#llamada').hidden = estado !== 'pendiente';
    $('#meloMenu').innerHTML = Marco.mascotaSVG(estado === 'pendiente' ? 'normal' : 'feliz');
  }

  /* ---------- Melo en el menú inicial ---------- */
  var temporizadorMelo = null;
  function meloDice(texto, leerSiempre) {
    var b = $('#burbujaMenu');
    b.textContent = texto; b.hidden = false;
    clearTimeout(temporizadorMelo);
    temporizadorMelo = setTimeout(function () { b.hidden = true; }, 5000);
    hablar(texto, leerSiempre, 'melo');
  }
  function consejoMenu() {
    return {
      pendiente: 'Toca la tarjeta azul, Algoritmos, para empezar.',
      azul: '¡Terminaste la etapa de Algoritmos! Descubre un final de la ciudad y brillará en dorado.',
      oro: '¡Dorado! Terminaste la etapa y descubriste un final de la ciudad.'
    }[Almacen.estadoPieza()];
  }

  /* ---------- Melo en el menú de Algoritmos ---------- */
  var temporizadorAlgo = null;
  function meloAlgo(texto) {
    var b = $('#burbujaAlgo'); if ($('.saber-tar')) return;   // una voz a la vez: si hay una tarjeta abierta, Melo espera
    b.textContent = texto; b.hidden = false;
    clearTimeout(temporizadorAlgo);
    temporizadorAlgo = setTimeout(function () { b.hidden = true; }, Math.max(4500, texto.split(' ').length * 420));   // tiempo según lo largo del texto
    hablar(texto, true, 'melo');
  }
  function consejoAlgo() {
    if (!Ciudad.creada()) return Salud.objetivo().replace(/^[^ ]+ /, '');
    var faltan = Almacen.IDS_OBLIGATORIAS.length - Almacen.obligatoriasHechas();
    return faltan > 0 ? 'Entra al edificio que quieras. Te faltan ' + faltan + ' de cartel verde.' : '¡Muy bien! La plaza se iluminó. Sigue explorando.';
  }

  /* ---------- Menú de algoritmos ---------- */
  function estrellasTexto(n) {
    var s = '';
    for (var i = 0; i < Almacen.MAX_ESTRELLAS; i++) s += (i < n) ? '★' : '☆';
    return s;
  }

  function renderAlgoritmos() {
    var est = Almacen.estado;
    var escena = $('#escena');
    escena.innerHTML = '';
    ACTIVIDADES.forEach(function (a) {
      var datos = est.actividades[a.id];
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ficha ' + a.tipo + (datos.hecha ? ' hecha' : '');
      b.setAttribute('data-id', a.id);
      b.setAttribute('aria-label', a.lugar + ' (' + a.campo + '). Actividad ' + a.n + ': ' + a.titulo + ', ' + NOMBRE_TIPO[a.tipo] +
        (datos.hecha ? ', completada, ' + datos.estrellas + ' de ' + Almacen.MAX_ESTRELLAS + ' estrellas' : ', sin completar'));
      b.innerHTML = '<img src="assets/ciudad/' + a.id + '.webp" alt="">' +
        '<span class="cartel"><b>' + CORTOS[a.id] + '</b><span class="estrellas" aria-hidden="true">' + estrellasTexto(datos.estrellas) + '</span></span>';
      b.addEventListener('click', function () { Ciudad.entrar(a.id); });
      escena.appendChild(b);
    });
    Ciudad.actualizar();
    if (window.Retos) Retos.actualizar();
    if (window.Carros) Carros.actualizar(); if (window.Apoc) Apoc.actualizar();
    if (window.Torre) Torre.actualizar();
    if (window.Aves) Aves.actualizar();
    $('#meloAlgo').innerHTML = Marco.mascotaSVG(Almacen.obligatoriasHechas() >= Almacen.IDS_OBLIGATORIAS.length ? 'feliz' : 'normal');
    var fal = Almacen.IDS_OBLIGATORIAS.length - Almacen.obligatoriasHechas(), tp = $('#textoProgreso'); tp.textContent = fal > 0 ? 'Verdes: ' + Almacen.obligatoriasHechas() + ' de ' + Almacen.IDS_OBLIGATORIAS.length : ''; tp.hidden = !fal; document.body.classList.toggle('ya-obligatorias', !fal);
  }

  /* ---------- Actividades ---------- */
  function juegoProvisional(info) {
    return {
      iniciar: function (cont, ctx) {
        window.__textoJuego = info.titulo + '. Esta actividad está en construcción.';
        cont.innerHTML =
          '<div class="juego-cabecera"><h2>' + info.icono + ' ' + info.titulo + '</h2>' +
          '<span class="etiqueta-bloom">' + (info.campo ? info.campo + ' · ' : '') + info.bloom + ' × ' + info.inteligencia + ' · ' + NOMBRE_TIPO[info.tipo] + '</span></div>' +
          '<div class="juego-cuerpo"><p>🚧 Esta actividad todavía está en construcción.</p>' +
          '<p>Por ahora puedes probar cómo funciona el menú:</p>' +
          '<button type="button" class="btn principal" id="provAprobar">Simular: aprobada con 5 estrellas</button> ' +
          '<button type="button" class="btn" id="provFallar">Simular: sin aprobar</button> ' +
          '<button type="button" class="btn" id="provSalir">Volver al menú</button></div>';
        $('#provAprobar').addEventListener('click', function () { ctx.finalizar({ aprobado: true, estrellas: 5 }); });
        $('#provFallar').addEventListener('click', function () { ctx.finalizar({ aprobado: false, estrellas: 1 }); });
        $('#provSalir').addEventListener('click', function () { ctx.salir(); });
      }
    };
  }

  function abrirActividad(id) {
    var info = porId(id);
    var juego = window.JUEGOS[id] || juegoProvisional(info);
    var cont = $('#contenedorJuego');
    cont.innerHTML = '';
    window.__textoJuego = info.titulo;
    pantallaCompletaActual = !!juego.pantallaCompleta;
    mostrar('juego');
    var teniaMinimo = Almacen.obligatoriasHechas() >= Almacen.IDS_OBLIGATORIAS.length;
    var ctx = {
      info: info,
      config: cfg(),
      // forzar = true: lee aunque la voz automática esté apagada (p. ej. al tocar la mascota)
      hablar: function (t, forzar) { hablar(t, forzar, 'melo'); },
      // Abre los ajustes sin salir del juego (útil en pantalla completa)
      ajustes: function () { cargarAjustesEnFormulario(); $('#dlgAjustes').showModal(); },
      // Guarda el resultado sin salir (el juego puede seguir mostrando su pantalla).
      registrar: function (res) { Almacen.registrar(id, res); },
      // Guarda y vuelve al menú (lo usan los juegos provisionales).
      finalizar: function (res) {
        Almacen.registrar(id, res);
        mostrar('algoritmos');
        if (res && res.aprobado) {
          aviso('¡Actividad completada! ' + estrellasTexto(res.estrellas | 0));
        } else {
          aviso('Casi lo logras. Puedes volver a intentarlo cuando quieras.');
        }
        verificarMinimo(teniaMinimo);
      },
      // Vuelve al menú; si con lo ya guardado se completó el mínimo, avisa.
      salir: function () {
        mostrar('algoritmos');
        verificarMinimo(teniaMinimo);
      }
    };
    juego.iniciar(cont, ctx);
  }

  // Si acaba de completar las 3 obligatorias, ofrece volver al menú inicial.
  function verificarMinimo(yaLoTenia) {
    var est = Almacen.estado;
    if (!yaLoTenia && Almacen.obligatoriasHechas() >= Almacen.IDS_OBLIGATORIAS.length && !est.avisoMostrado) {
      est.avisoMostrado = true;
      Almacen.guardar();
      $('#dlgListo').showModal();
    }
  }

  /* ---------- Refrescar todo ---------- */
  window.Refrescar = function () { refrescar(); };
  function refrescar() {
    renderInicio();
    renderAlgoritmos();
  }

  /* ---------- Arranque ---------- */
  function iniciar() {
    aplicarConfig();
    conectarAjustes();

    $('#est-1').addEventListener('click', function () { mostrar('algoritmos'); });
    for (var n = 2; n <= 6; n++) {
      $('#est-' + n).addEventListener('click', function () {
        meloDice('Ese nivel todavía está bloqueado. Empieza por Algoritmos.', true);
      });
    }
    $('#meloMenu').addEventListener('click', function () { meloDice(consejoMenu(), true); });
    $('#menuAyuda').addEventListener('click', function () { meloDice('Cada tarjeta es un nivel. Las grises están bloqueadas. ' + consejoMenu(), true); });
    $('#menuAjustes').addEventListener('click', function () { $('#btnAjustes').click(); });
    if (!document.documentElement.requestFullscreen) $('#menuPantalla').hidden = true;
    $('#menuPantalla').addEventListener('click', function () {
      if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(function () {});
    });
    $('#meloAlgo').addEventListener('click', function () { meloAlgo(consejoAlgo()); });
    $('#algoAyuda').addEventListener('click', function () { if (window.Saber) Saber.quitar(); if (Ciudad.creada() && window.Cuaderno) { Cuaderno.abrir('hoy'); return; } meloAlgo(consejoAlgo()); });
    $('#algoCasa').addEventListener('click', function () { mostrar('inicio'); });
    $('#algoAjustes').addEventListener('click', function () { $('#btnAjustes').click(); });
    Flujo.preparar();
    Ciudad.iniciar({ abrir: abrirActividad, melo: meloAlgo });
    Retos.iniciar({ melo: meloAlgo });
    Luces.iniciar({ abrir: abrirActividad }); Latido.iniciar(); if (window.Defensa) setTimeout(Defensa.iniciar, 0); ['Cuaderno', 'Saber', 'Problemas'].forEach(function (k) { if (window[k] && window[k].iniciar) window[k].iniciar(); });
    Cosecha.iniciar();
    Meteoros.iniciar();
    Obreros.iniciar(); Carros.iniciar({ melo: meloAlgo }); Etica.iniciar(); Bomba.iniciar(); Apoc.preparar(); Mina.iniciar(); Observatorio.iniciar(); Salud.iniciar(); Energia.iniciar(); Seres.iniciar(); Editor.iniciar(); Eventos.iniciar();
    try { if (sessionStorage.getItem('reabrirCiudad')) { sessionStorage.removeItem('reabrirCiudad'); setTimeout(function () { var b = document.querySelector('#est-1'); if (b) b.click(); }, 500); } } catch (e) { /* sin guardado */ }
    Torre.iniciar({ melo: meloAlgo });
    Explosion.iniciar(); Cristal.iniciar(); Hojas.iniciar(); Ancestral.iniciar(); Retos2.iniciar(); Tutorial.iniciar();
    Aves.iniciar();
    Escenarios.iniciar(); Interfaz.iniciar(); Pruebas.iniciar();
    document.body.classList.add('modo-menu');
    $('#btnInicio').addEventListener('click', function () { mostrar('inicio'); });
    $('#btnLeer').addEventListener('click', function () { hablar(textoDePantalla(), true); });
    $('#btnIrInicio').addEventListener('click', function () { $('#dlgListo').close(); mostrar('inicio'); });
    $('#btnSeguir').addEventListener('click', function () { $('#dlgListo').close(); });

    refrescar();
    Coherencia.blindar(); Flujo.iniciar();
  }

  iniciar();
})();
