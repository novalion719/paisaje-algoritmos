/* ¿Qué es esto? Tres ayudas para entender el mapa sin leer un manual:
   1. La etiqueta: al pasar el ratón (o mantener pulsado) sobre cualquier cosa del mapa dice qué es, para qué sirve y qué se puede hacer.
   2. El brillo: lo que responde a un clic se aclara al acercarse y muestra la mano.
   3. La tarjeta: presenta cada cosa importante la primera vez que aparece. Es una sola para todos (también la usa js/problemas.js):
      de una en una, en orden, nunca sobre un juego ni sobre otra ventana. Lo ya presentado queda en Almacen.estado.vistas ('n_…').
   Para explicar algo nuevo basta con añadir una línea en COSAS. */
(function () {
  'use strict';
  var AN = 1344, AL = 756, TACTIL_MS = 480, ESPERA = 260, CALMA = 22;
  var NOM = { piano: 'Artes', receta: 'Cultura', robot: 'Ingeniería', arbol: 'Biología', robots: 'Ética', libro: 'Lenguaje' };
  var eti = null, tar = null, cola = [], actual = null, libreDesde = 0, tNov = 6, px = 0, py = 0, hayRaton = false, sobre = null, tSobre = 0, tocando = null, cercas = [];
  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  function est(id) { return Almacen.estado.actividades[id].estrellas; }
  function crear(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.innerHTML = x; return e; }
  function val(f, e) { return typeof f === 'function' ? f(e) : f; }
  function enMapa() { var p = $('#pantalla-algoritmos'); return !!p && !p.hidden && !(window.Mundo && Mundo.muerto()); }
  // hay una ventana, un juego o una escena delante: nada de esto se muestra
  function tapado() { return !!document.querySelector('.bomba-ov, .ret-aviso, .apoc-fin, .desfile, .cine, dialog[open], .epico-titulo') || document.body.classList.contains('con-editor') || !!(window.Editor && Editor.estaAbierto && Editor.estaAbierto()); }
  function auto(id) { return window.__carros && __carros.vehiculos()[id]; }

  /* ---------- qué es cada cosa ----------
     sel = selector · t = nombre · d = para qué sirve · q = qué se puede hacer · clic = responde a un clic. t, d y q pueden ser funciones. El primero que coincide gana. */
  var COSAS = [
    { sel: '.senal', clic: 1, t: function (e) { return window.Problemas ? Problemas.texto(e.dataset.p).t : ''; }, d: function (e) { return window.Problemas ? Problemas.texto(e.dataset.p).d : ''; }, q: 'Tócala para pensarlo mejor.' },
    { sel: '.met-hit', clic: 1, t: 'Un meteoro', d: 'Si cae en un edificio le quita un nivel. En el suelo deja un agujero que daña las máquinas.', q: 'Tócalo antes de que llegue: sube el Cielo.' },
    { sel: '.fragmento', clic: 1, t: 'Un fragmento de meteoro', d: function () { var n = window.Defensa ? Defensa.estudiados() : 12; return n >= 12 ? 'El laboratorio ya aprendió de él todo lo que podía. Todavía sirve para abonar.' : 'En el laboratorio de Biología, cada tres fragmentos son un descubrimiento. Llevas ' + n % 3 + ' de 3.'; }, q: 'Tócalo para enviarlo.' },
    { sel: '.puesto.radio', clic: 1, t: 'La radio de Lenguaje', d: 'Habla con los visitantes. A cambio de un cristal o de 4 🍎 dan un escudo, semillas o cielo limpio.', q: function (e) { return e.classList.contains('descansa') ? 'Todavía no hay señal.' : 'Tócala para llamarlos.'; } },
    { sel: '.puesto.campana', t: 'La campana de Artes', d: 'Suena cuando un meteoro va hacia un edificio: todos se refugian y no se pierde nada.', q: function (e) { return e.classList.contains('descansa') ? 'Descansa un momento antes de volver a avisar.' : 'Está lista.'; } },
    { sel: '.puesto.laboratorio', t: 'El laboratorio de Biología', d: function () { return 'Estudia fragmentos de meteoro. Descubrimientos: ' + Math.floor(Defensa.estudiados() / 3) + ' de ' + Defensa.DESC.length + '.'; }, q: 'El cuaderno dice qué se ha aprendido.' },
    { sel: '.puesto.lanzador', t: 'El lanzador de Ingeniería', d: 'Destruye meteoros en el aire con sus cohetes.', q: function (e) { return e.classList.contains('descansa') ? 'Está preparando otro cohete.' : 'Está listo.'; } },
    { sel: '.moneda', clic: 1, t: 'Una alerta', d: 'Cada tres que atiendes, crece una planta. Calman el cristal, si todavía hay remedio.', q: 'Tócala antes de que se apague.' },
    { sel: '.estrella-caida', clic: 1, t: 'Una estrella fugaz', d: 'Trae un árbol nuevo o 10 puntos de Cielo.', q: 'Recógela pronto: se apaga.' },
    { sel: '.fruta-oro', clic: 1, t: 'Fruta dorada', d: 'Se comparte: da 1 🍎 a los seis edificios a la vez y fortalece la torre.', q: 'Tócala para recogerla.' },
    { sel: '.ovni-amigo', clic: 1, t: 'Un visitante', d: 'No hace daño. Solo mira.', q: 'Salúdalo más de una vez.' },
    { sel: '.ret-cielo', clic: 1, t: function (e) { return e.classList.contains('ret-ovni') ? 'Un ovni' : (e.classList.contains('ret-globo') ? 'Un globo' : 'Una estrella fugaz'); }, d: 'Uno de los tres viajeros del cielo. Encontrarlos sube el Cielo.', q: 'Tócalo cuando pase.' },
    { sel: '.sem-dorada', clic: 1, t: 'La semilla ancestral', d: 'Viene del primer árbol y despertó porque la Tierra está cuidada. Sana un cráter o crece como árbol majestuoso.', q: 'Llévale agua: tócala.' },
    { sel: '.hoja-perdida', clic: 1, t: 'Una hoja perdida', d: 'Una de las cinco páginas que dejaron los fundadores. Juntas forman una imagen.', q: 'Tócala para leerla.' },
    { sel: '.zana-gigante', clic: 1, t: 'Una zanahoria enorme', d: 'Los robots la cargan entre todos. Sus semillas harían crecer el campo.', q: 'Tócala.' },
    { sel: '.carro-tapado', clic: 1, t: 'Algo bajo una lona', d: 'Lleva siglos quieto. Alguien lo guardó con cuidado.', q: 'Mira debajo.' },
    { sel: '.cons-boton', clic: 1, t: 'Estrellas nuevas', d: 'Unidas por tamaño forman un dibujo. Suben el Cielo.', q: 'Tócalas para unirlas.' },
    { sel: '.latido-boton', clic: 1, t: 'El latido del cristal', d: 'Reto de Artes. Quien aprende su ritmo sabe calmarlo.', q: 'Tócalo y escucha.' },
    { sel: '.mision-boton', clic: 1, t: function (e) { var z = e.dataset.z; return 'Misión de ' + Luces.ZONAS[z].n + ': ' + Luces.MIS[Luces.ZONAS[z].m].t; }, d: function (e) { var m = Luces.MIS[Luces.ZONAS[e.dataset.z].m]; return Luces.mision(e.dataset.z) ? 'Cumplida. ' + m.efecto : m.que + '. Cambia algo en la ciudad para siempre.'; }, q: function (e) { return Luces.mision(e.dataset.z) ? 'Puedes repetirla.' : 'Tócala para jugarla.'; } },
    { sel: '.an-lugar', clic: 1, t: 'Tierra lista', d: 'Aquí puede crecer un árbol majestuoso: sube la Tierra y da fruta dorada.', q: 'Siembra la semilla ancestral.' },
    { sel: '.nm-boton, .an-crater', clic: 1, t: 'El cráter', d: 'La herida que dejó una bomba. La tierra puede sanarla, con ayuda.', q: function () { return (H().ancestral || {}).semillas > 0 ? 'Llevas la semilla que lo cura.' : 'Falta algo que viene del primer árbol.'; } },
    { sel: '.ser-avion', clic: 1, t: 'Avión de papel', d: 'Sale de Lenguaje y lleva 1 🍎 del granero al edificio que más la necesita.', q: 'Atrápalo: llevará dos y trae un mensaje.' },
    { sel: '.ser-flota', clic: 1, t: 'Una nota de Artes', d: 'Cinco notas forman un acorde: las plantas crecen de golpe.', q: function () { var n = ((H().luces || {}).notas || 0) % 5; return 'Tócala' + (n ? ': llevas ' + n + ' de 5.' : '.'); } },
    { sel: '.ser-farol img', clic: 1, t: 'Un farol de Cultura', d: 'Alumbra la noche y descubre lo escondido.', q: 'Tócalo: su luz señalará algo cerca.' },
    { sel: '.ser-dron:not(.dron-sembrador) b', clic: 1, t: 'Un dron', d: 'Vigila desde el aire: desvía meteoros.', q: 'Tócalo: llevará 2 🍎 del granero a donde más falta.' },
    { sel: '.ave-vuelo', clic: 1, t: 'Aves de Biología', d: 'Llevan semillas: las plantas crecen más rápido.', q: 'Toca una y dejará caer algunas.' },
    { sel: '.bomba-suelta-robot', t: 'Una bomba', d: 'Cuando su cuenta llegue a cero, golpeará el edificio.', q: 'Solo una máquina que entienda lo que hace puede acercarse.' },
    { sel: '.planta-nuclear', t: 'La planta nuclear', d: 'La construyen robots que cumplen una orden sin preguntar para qué.', q: 'Aprende, siembra y comparte: eso los hace dudar.' },
    { sel: '.ret-caja', clic: 1, t: 'La caja de semillas', d: 'Aquí empieza todo: cada semilla que cae en el campo puede dar comida 🍎 y sube la Tierra.', q: 'Arrástrala por el centro hasta el campo del invernadero y sacúdela.' },
    { sel: '.comida-ed', t: function (e) { var id = e.closest('.ficha').dataset.id; return 'Despensa de ' + NOM[id] + ' · ' + comida(id) + ' de ' + tope(); }, d: function (e) { var id = e.closest('.ficha').dataset.id; return 'Pensar da hambre: gasta 1 🍎 cada ' + Math.round(Energia.dura(id) / 30) / 2 + ' min, y otra por cada nivel nuevo.'; }, q: 'Se llena desde el granero. Sin comida, el edificio descansa.' },
    { sel: '.car-hit, .car-obj.coche', clic: function (e) { var v = auto(e.dataset.id); return !!v && (v.id !== 'frutas') && !v.dentro; }, brilla: function (e) { var v = auto(e.dataset.id); return v && v.el; }, t: function (e) { return carro(e.dataset.id)[0]; }, d: function (e) { return carro(e.dataset.id)[1]; }, q: function (e) { return carro(e.dataset.id)[2]; } },
    { sel: '.vecino', t: 'Un vecino de la brigada', d: 'Cultura los reúne: tapan los agujeros de las calles y limpian el campo.', q: 'Salen solos. Con más estrellas en Cultura, son dos.' },
    { sel: '.rob-obj.etica', t: 'El robot de Ética', d: 'Desarma bombas, levanta edificios y arregla máquinas. Trabaja mejor si la ciudad está cuidada.', q: 'Sale solo cuando hace falta.' },
    { sel: '.rob-obj.defectuoso', t: function (e) { return e.classList.contains('malo') ? 'Un robot perdido' : 'Un robot reparador'; }, d: function (e) { return e.classList.contains('malo') || e.classList.contains('falla') ? 'Cumple órdenes que ya nadie da.' : 'Levanta lo que la explosión tumbó.'; }, q: 'Lo bueno que haces en la ciudad lo ayuda a no confundirse.' },
    { sel: '.rob-obj.obrero', t: 'Un robot de cosecha', d: 'Recoge solo lo que madura y lo guarda en el granero.', q: 'Trabaja solo si hay algo sembrado.' },
    { sel: '.toca-robot, .rob-obj', clic: function (e) { return e.classList.contains('toca-robot'); }, brilla: function (e) { var r = window.__carros && __carros.robots().filter(function (q) { return q.toca === e; })[0]; return r && r.el; }, t: function (e) { return e.classList.contains('chatarra') ? 'Un robot apagado' : 'Un robot del Taller'; }, d: function (e) { return e.classList.contains('chatarra') ? 'Se enciende con las estrellas de Ética: una por robot.' : 'Construye máquinas con las piezas que llegan al patio.'; }, q: function (e) { return e.classList.contains('chatarra') ? '' : 'Responde si lo tocas. El orden importa.'; } },
    { sel: '.caja-reparto', t: function () { return 'El granero' + (window.Energia && Energia.granero ? ' · ' + Energia.granero() + ' 🍎' : ''); }, d: 'Aquí llega toda la cosecha. De aquí sacan los ayudantes la comida que llevan.', q: 'Tócalo: sale el carro de reparto. Sin él, la comida se daña.' },
    { sel: '.caja-entrega', t: 'Fruta repartida', d: 'Con 12 cajas en la torre hay abundancia: cada nivel que superas regala 1 🍎 a otro edificio.', q: 'La fruta dura un rato: hay que seguir sembrando.' },
    { sel: '.planta', clic: function (e) { return e.dataset.etapa === 'madura'; }, t: function (e) { return { brote: 'Un brote', crece: 'Una planta que crece', madura: 'Fruta madura', podrida: 'Una planta podrida' }[e.dataset.etapa] || 'Una planta'; }, d: function (e) { return e.dataset.etapa === 'podrida' ? 'Nadie la recogió a tiempo. Ya no da comida ni suma Tierra.' : (e.dataset.etapa === 'madura' ? 'Es comida para un edificio.' : 'Al madurar será comida. Viva, sube la Tierra.'); }, q: function (e) { return e.dataset.etapa === 'madura' ? 'Tócala: la fruta irá al granero.' : (e.dataset.etapa === 'podrida' ? 'Los robots limpian el campo. Siembra otra vez.' : 'Las aves la ayudan a crecer.'); } },
    { sel: '.majestuoso', t: 'Un árbol majestuoso', d: 'Sube la Tierra y, cada cierto tiempo, da una fruta dorada: comida para los seis edificios.', q: 'Vuelve a mirarlo de vez en cuando.' },
    { sel: '#mina, .mina-boton', clic: 1, brilla: function () { return $('#mina'); }, t: 'La Mina del Éter', d: function () { return H().sellada ? 'La cerraste. La tierra descansa: +10 de Tierra.' : (window.Mina && H().creados && Mina.constante() ? 'La ciudad ya tiene lo que necesita. Más abajo nadie sabe qué hay.' : 'De aquí sale el cristal que lleva la vagoneta.'); }, q: function () { return H().sellada ? 'Se puede volver a abrir. Es tu decisión.' : 'Tócala con la vagoneta al lado para cavar.'; } },
    { sel: '#toqueCristal', clic: 1, brilla: function () { return $('.tcristal'); }, t: function () { return H().corrupcion ? 'El cristal corrupto' : (H().cristal === 'blanco' ? 'El cristal transparente' : 'El cristal azul'); }, d: function () { return H().corrupcion ? (H().corrVeces >= 3 ? 'Ya no hay forma de calmarlo.' : 'Quita niveles a los edificios hasta que alguien lo calme.') : ($('#ciudad').classList.contains('cristal-listo') ? (H().cristal === 'blanco' ? 'Está cargado de luz.' : 'Está cargado: guarda una estrella prestada. Tomarla lo agrieta.') : 'Todos dicen que sostiene la ciudad. Se carga despacio.'); }, q: function () { return H().corrupcion ? (H().corrVeces >= 3 ? '' : 'Tócalo justo cuando el aro lo abrace.') : ($('#ciudad').classList.contains('cristal-listo') ? 'Puedes tocarlo… o dejarlo en paz.' : 'Cuando esté cargado, brillará y latirá.'); } },
    { sel: '.domo', t: 'El escudo de los visitantes', d: 'Mientras dure, ningún meteoro toca esta zona, y una explosión le hace la mitad de daño.', q: 'Se apaga con el tiempo.' },
    { sel: '#observatorio', t: 'El Observatorio', d: 'Se levanta cuando la Tierra, el Cielo y el estudio están cuidados a la vez.', q: 'El cuaderno dice qué falta.' },
    { sel: '.museo', clic: 1, t: 'El gran cristal', d: 'Aquí no mueve nada: se mira y se estudia.', q: 'Tócalo para recordar.' },
    { sel: '.cons-cielo', t: 'La constelación', d: function (e) { return 'Dibuja ' + (e.dataset.n || 'un telescopio') + '. Pronto habrá otra.'; } },
    { sel: '.agujero', t: 'Agujero de un meteorito', d: 'Daña a las máquinas que pasan por encima. Se cierra con el tiempo.', q: function () { return est('receta') >= 2 || rep('rojo') ? 'Ya hay quien lo repare.' : 'En la ciudad nadie sabe repararlo todavía.'; } },
    { sel: '.crater-fijo', t: 'El rastro de la explosión', d: 'El paisaje sana despacio, y más rápido cuando aprendes.' },
    { sel: '.cristal-edif', t: 'Un cristal en el tejado', d: 'Si la torre pierde el suyo, este edificio conserva el propio.' },
    { sel: '.cartel-paz', t: '«Nunca más»', d: 'La promesa de no repetir lo que pasó aquí.' },
    { sel: '.taller-cont', t: 'Las máquinas del Taller', d: 'Cuántas de las cinco máquinas ya están construidas.' },
    { sel: '#escena .ficha', clic: 1, propio: 1, t: function (e) { var id = e.dataset.id, n = Almacen.niveles(id); return NOM[id] + ' · ' + (n >= 15 ? 'meta cumplida' : 'nivel ' + n + ' de 15'); }, d: function (e) { return edificio(e.dataset.id)[0]; }, q: function (e) { return edificio(e.dataset.id)[1]; } },
    { sel: '.zl-cartel', t: function (e) { var z = e.dataset.z, a = Luces.avance(z); return Luces.ZONAS[z].n + ' · ' + (a.completa ? 'Completa' : a.n + ' de 4'); }, d: 'Lo principal, una misión, un reto y un secreto.', q: 'El cuaderno 📖 dice qué falta.' },
    { sel: '#nucleo', clic: 1, propio: 1, t: 'La torre', d: function () { return H().torreRota ? 'Perdió su cristal. Mira cuántas luces siguen encendidas.' : 'Sostiene el gran cristal. Se repara a medida que la ciudad aprende.'; }, q: 'Los cristales llegan aquí en la vagoneta.' },
    { sel: '#saludBarra .medidor', t: function (e) { var m = medidor(e.dataset.k); return m.n + ' · ' + m.v; }, d: function (e) { return 'Hoy ' + medidor(e.dataset.k).ef + '.'; }, q: function (e) { return { tierra: 'Sube al sembrar y con los árboles.', cielo: 'Sube al unir constelaciones y al detener meteoros.', estudio: 'Sube con lo aprendido y con edificios que tienen comida.', torre: 'La levantan las estrellas y lo que se comparte.', fe: 'Baja al estudiar y al cuidar la Tierra y el Cielo.' }[e.dataset.k]; } },
    { sel: '#textoLuces', clic: 1, t: 'Lo opcional', d: 'Misiones, retos y secretos. No son necesarios, pero ayudan y cambian la ciudad.', q: 'Tócalo para ver qué falta en cada zona.' }
  ];
  var TODOS = COSAS.map(function (c) { return c.sel; }).join(', ');
  function carro(id) {
    var v = auto(id) || {}, h = H(), b = h.bomba === 'cargada' || h.bomba === 'descontrolada';
    if (id === 'principal') return b ? ['La vagoneta con la bomba', 'Irradia mientras se mueve: la ciudad pierde niveles.', 'Muévela poco, y solo si sabes adónde.'] : ['La vagoneta', 'Lleva los cristales de la mina. En un edificio, un cristal llena su despensa una vez.', 'Arrástrala por la calle.'];
    var of = oficio(id);
    if (id === 'dorado') return ['El carro de los fundadores', 'El que más comida lleva: hasta 3 🍎 por edificio, y visita varios en cada viaje.', 'Tócalo para que salga ya.'];
    if (id === 'frutas') return ['El carro de reparto', 'Lleva la comida del granero a los seis edificios y a la torre.', 'Para llamarlo, toca el granero.'];
    if (!v.reparado) { var hc = ((h.taller || {}).hechas || []).indexOf(id) >= 0, nm = Carros.nombre(id); return v.dentro ? ['Una pieza en el patio', 'Los robots construirán con ella: ' + nm + '.', est('robots') < 1 ? 'Los robots siguen apagados.' : ''] : hc ? [nm + ' se averió', 'Sin ella nadie sabe ' + of + '.', 'Arrástrala hasta el Taller de Ética.'] : ['Una pieza de ' + NOM[Carros.ORIGEN[id]], 'Con ella se construye una máquina que sabe ' + of + '.', 'Arrástrala hasta el Taller de Ética.']; }
    return [Carros.nombre(id), 'Sabe ' + of + '.', id === 'azul' ? 'Tócala cuando un meteoro pase cerca.' : 'Trabaja sola. Si la tocas, va enseguida.'];
  }
  /* qué hace cada edificio por los demás: [qué, estrellas que pide]. Lo primero mueve la comida; lo segundo, el cielo */
  var APORTES = {
    piano: [['las notas hacen crecer el campo', 2], ['la campana avisa de los meteoros', 2]], receta: [['agranda todas las despensas', 1], ['los vecinos reparan las calles', 2]], robot: [['la caja de semillas llega el doble de rápido', 3], ['sus cohetes destruyen meteoros', 4]],
    arbol: [['las plantas crecen más rápido', 1], ['el laboratorio estudia lo que cae del cielo', 2]], robots: [['los robots construyen máquinas', 1], ['un carro reparte la comida', 2]], libro: [['una pista más en todos los juegos', 2], ['la radio pide ayuda a los visitantes', 3]]
  };
  function rep(id) { var v = auto(id); return !!(v && v.reparado); }
  // { t, ya, pide }: ya = hoy funciona
  function aportes(id) { var vivo = (H().destruidos || []).indexOf(id) < 0; return APORTES[id].map(function (a) { return { t: a[0], ya: vivo && (a[1] ? est(id) >= a[1] : rep('rojo')), pide: a[1] }; }); }
  function tope() { return window.Energia && Energia.MAX || 6; }
  function oficio(id) { return window.Carros && Carros.OFICIO ? Carros.NOMOF[Carros.OFICIO[id]] : 'llevar comida'; }
  // ¿ya hay un carro reparado con ese oficio?
  function hayOficio(id) { var V = window.__carros ? __carros.vehiculos() : {}; return Object.keys(V).some(function (k) { return k !== id && V[k].tipo === 'coche' && V[k].reparado && k !== 'frutas' && oficio(k) === oficio(id); }); }
  /* Los cuatro medidores mueven la cadena: valor de hoy y qué está causando. frena = hoy hace más lento al resto */
  function medidor(k) {
    if (k === 'torre') { var tv = Esperanza.valor(); return { n: 'Torre', v: tv, frena: tv < 50, ef: tv < 50 ? 'está dañada y todo se gasta más rápido' : (tv >= 75 ? 'está entera y todo rinde más' : 'resiste; cada estrella la levanta un poco') }; }
    var S = window.Salud, viva = H().observatorio >= 4 || H().finales.bueno; if (k === 'tierra') { var t = S.tierra(); return { n: 'Tierra', v: t, frena: t < 25, ef: t < 25 ? 'el campo da poca comida y muchas semillas no nacen' : (t < 50 ? 'nacen casi todas las semillas; en 50 despierta algo antiguo' : 'nacen casi todas las semillas y el campo alimenta bien') }; }
    if (k === 'cielo') { var c = S.cielo(), q = S.clima ? S.clima() : 'nubes'; return { n: 'Cielo', v: c, frena: q === 'ceniza', ef: q === 'ceniza' ? 'cae ceniza, el campo crece despacio y caen más meteoros' : (q === 'lluvia' ? 'llueve y el campo crece más rápido' : 'hay nubes; con 70 lloverá') + '. Baja solo: las constelaciones lo suben' }; }
    if (k === 'estudio') { var e = S.estudio(), d = Math.round((0.7 + e / 100 * 0.8) * (window.Defensa && Defensa.sabe(3) ? 1.15 : 1) * 100); return { n: 'Estudio', v: e, frena: e < 25, ef: 'robots, drones y máquinas trabajan al ' + d + ' %' + (e < 25 ? ': todavía son torpes' : '') }; }
    if (viva) return { n: 'Esperanza', v: 100, frena: false, ef: 'la ciudad se sostiene sola' }; var f = S.fe(); return { n: 'Éter', v: f, frena: f >= 45, ef: f >= 60 ? 'los ayudantes van a la mitad y el cristal se corrompe' : (f >= 45 ? 'se esperan milagros: los ayudantes van más lento' : 'está bajo y no frena a nadie') };
  }
  function comida(id) { return window.Energia && Energia.comida ? Energia.comida(id) : 0; }
  function edificio(id) {
    if ((H().destruidos || []).indexOf(id) >= 0) return ['Quedó en ruinas. Los robots reparadores lo levantarán.', '']; var n = Almacen.niveles(id), c = comida(id), sin = !!(window.Energia && Energia.pide) && n < Almacen.NIVELES && Energia.pide(id, Almacen.siguiente(id));
    return [n >= Almacen.NIVELES ? 'Superaste sus 15 niveles.' : 'Cada 3 niveles, una estrella. Despensa: 🍎 ' + c + ' de ' + tope() + '.', n >= Almacen.NIVELES ? 'Puedes volver a practicar.' : (sin && !c ? 'Sin comida solo se puede practicar.' : 'Entra a jugar.')];
  }

  /* ---------- la etiqueta y el brillo ---------- */
  function visible(e) { if (e.disabled && e.classList.contains('ficha') || !e.getClientRects().length) return false; return e.checkVisibility ? e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) : true; }
  function mirar(x, y) {
    var h = document.elementFromPoint(x, y); if (!h || !(h.closest('#ciudad') || h.closest('.panel-progreso'))) return { c: null, cerca: [] };
    var panel = !!h.closest('.panel-progreso'), L = panel ? document.querySelectorAll('#saludBarra .medidor, #textoLuces') : $('#ciudad').querySelectorAll(TODOS), mejor = null, k0 = 1e9, cerca = [];
    for (var i = 0; i < L.length; i++) {
      var r = L[i].getBoundingClientRect(), m = 14; if (x < r.left - m || x > r.right + m || y < r.top - m || y > r.bottom + m || !visible(L[i])) continue; var k = COSAS.findIndex(function (c) { return L[i].matches(c.sel); }), c = COSAS[k]; if (!c) continue;
      if (val(c.clic, L[i]) && !c.propio) { var b = c.brilla ? c.brilla(L[i]) : L[i]; if (b) cerca.push(b); }
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom && k < k0) { k0 = k; mejor = L[i]; }
    }
    if (!mejor && !panel && window.Cosecha) { var p = Retos.fx.aBase({ clientX: x, clientY: y }); if (Ciudad.creada() && Cosecha.enCampo(p.x, p.y)) return { c: CAMPO, e: $('#ciudad'), cerca: cerca }; }
    return { c: mejor ? COSAS[k0] : null, e: mejor, cerca: cerca };
  }
  var CAMPO = { t: 'El campo', d: function () { return 'Lo que cae aquí crece. ' + (window.Cosecha ? 'Hay ' + Cosecha.vivas() + ' de ' + Cosecha.capacidad + ' plantas vivas. Hoy ' + medidor('cielo').ef + '.' : ''); }, q: 'Trae la caja de semillas y sacúdela encima.' };
  function apagarBrillo() { cercas.forEach(function (e) { e.classList.remove('saber-cerca'); }); cercas = []; }
  function esconder() { sobre = null; if (eti) eti.hidden = true; }
  function pintarEtiqueta(m, x, y) {
    var t = val(m.c.t, m.e), d = val(m.c.d, m.e), q = val(m.c.q, m.e) || ''; if (!t) { esconder(); return; } var k = t + d + q; if (eti.dataset.k !== k) { eti.dataset.k = k; eti.innerHTML = '<b></b><span></span><em></em>'; eti.children[0].textContent = t; eti.children[1].textContent = d || ''; eti.children[2].textContent = q; eti.children[2].hidden = !q; }
    eti.hidden = false; var w = eti.offsetWidth, h = eti.offsetHeight, X = x + 18, Y = y + 20; if (X + w > innerWidth - 8) X = x - w - 14; if (Y + h > innerHeight - 8) Y = y - h - 16; eti.style.left = Math.max(8, X) + 'px'; eti.style.top = Math.max(8, Y) + 'px';
  }
  function actualiza(tactil) {
    if (!enMapa() || tapado() || !Ciudad.creada() && $('#tutPasos') && !tactil || (window.Carros && Carros.arrastrando()) || (tocando && !tocando.larga)) { esconder(); apagarBrillo(); return; }
    var m = mirar(px, py); apagarBrillo(); m.cerca.forEach(function (e) { e.classList.add('saber-cerca'); }); cercas = m.cerca; if (!m.c) { esconder(); return; }
    var n = performance.now(); if (sobre !== m.e) { sobre = m.e; tSobre = n; if (!tactil) { eti.hidden = true; setTimeout(function () { if (sobre === m.e) actualiza(); }, ESPERA + 20); return; } } if (!tactil && n - tSobre < ESPERA) return; pintarEtiqueta(m, px, py);
  }
  var pend = false; function pronto() { if (pend) return; pend = true; setTimeout(function () { pend = false; if (hayRaton) actualiza(); }, 90); }

  /* ---------- la tarjeta: una a la vez ---------- */
  // v = { icono, titulo, texto, clase: 'nueva' | 'problema' | 'logro', mira: elemento o función, botones: [[texto, función]], fija, alVer }
  function avisar(v, primero) { if (v.pedida && actual && actual.id === v.id) quitar(); if (v.id && (cola.some(function (q) { return q.id === v.id; }) || actual && actual.id === v.id)) return false; if (primero) { quitar(); cola.unshift(v); } else if (v.clase === 'logro') cola.unshift(v); else cola.push(v); turno(); return true; }
  function puede() { return enMapa() && !tapado() && !(window.Carros && Carros.arrastrando()); }
  function turno() { if (actual || !cola.length || !puede()) return; mostrar(cola.shift()); }
  // al cerrarse deja por un momento su hueco protegido: un clic que iba a la tarjeta no cae en el mapa
  function quitar() { if (!actual) return; var d = tar; actual = null; tar = null; libreDesde = performance.now(); if (d) { d.classList.add('sale'); setTimeout(function () { d.remove(); }, 700); } }
  function colocar() { /* la tarjeta es la voz de Melo: su lugar está en css/cuaderno.css, junto a él */ }
  function mostrar(v) {
    actual = v; v.t0 = performance.now(); v.dura = Math.max(6500, (v.titulo + ' ' + v.texto).split(' ').length * 400); v.visto = 0; if (v.alVer) v.alVer();
    tar = crear('div', 'saber-tar ' + (v.clase || 'nueva'), '<span class="ic"></span><div><b></b><p></p><div class="pie"></div></div><button type="button" class="x" aria-label="Cerrar">✕</button>'); tar.setAttribute('role', 'status');
    var ic = tar.querySelector('.ic'); if (/\.webp$/.test(v.icono)) { var im = new Image(); im.alt = ''; im.src = v.icono; ic.appendChild(im); } else ic.textContent = v.icono || '•'; tar.querySelector('b').textContent = v.titulo; tar.querySelector('p').textContent = v.texto;
    (v.botones || []).forEach(function (q) { var b = crear('button', ''); b.type = 'button'; b.textContent = q[0]; b.addEventListener('click', function (e) { e.stopPropagation(); quitar(); q[1](); }); tar.querySelector('.pie').appendChild(b); }); tar.querySelector('.x').addEventListener('click', quitar); tar.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    document.body.appendChild(tar); colocar(); Sonidos.efecto(v.clase === 'logro' ? 'carga' : 'chispa', Almacen.estado.config); if (Almacen.estado.config.leer && window.Hablar) Hablar(v.titulo + '. ' + v.texto, false); senala(v);
  }
  // muestra dónde está: un aro en el mapa, o un brillo si es algo de la pantalla
  function senala(v) { var e = val(v.mira); if (!e) return; if (Array.isArray(e)) { Luces.senalar(e[0], e[1], e[2] || 90, 6); return; } var r = e.getBoundingClientRect(); if (!r.width) return; if (!e.closest('#ciudad')) { e.classList.add('saber-mira'); setTimeout(function () { e.classList.remove('saber-mira'); }, 7000); return; } var p = Retos.fx.aBase({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }), c = $('#ciudad').getBoundingClientRect(); Luces.senalar(p.x, p.y, Math.max(60, Math.min(230, Math.max(r.width, r.height) / c.width * AN * 1.25)), 6); }

  /* ---------- la primera vez que aparece cada cosa ---------- */
  function primero(s) { var L = document.querySelectorAll('#ciudad ' + s); for (var i = 0; i < L.length; i++) { var r = L[i].getBoundingClientRect(); if (r.width && r.left > 0 && r.right < innerWidth + 40 && r.top > 0 && visible(L[i])) return L[i]; } return null; }
  function autoEn(f) { if (!window.__carros) return null; var V = __carros.vehiculos(), k = Object.keys(V).filter(function (i) { return f(V[i]) && !V[i].roto; })[0]; return k ? V[k].hit : null; }
  function centroCampo() { return [1180, 290, 210]; }
  function haySi(s) { return function () { return primero(s); }; }
  var NUEVAS = [
    { id: 'edificios', cuando: function () { return Salud.estrellas() < 1 ? document.querySelector('#escena .ficha[data-id="' + (Luces.atencion() || 'piano') + '"]') : null; }, icono: '🏛️', t: 'Seis edificios, quince niveles', d: 'Cada 3 niveles superados son una estrella. La meta es llevarlos todos a 5 estrellas. Lo demás es opcional, pero ayuda.' },
    { id: 'comida', cuando: function () { var q = Almacen.IDS_TODAS.filter(function (id) { return Almacen.niveles(id) < Almacen.NIVELES && Energia.pide(id, Almacen.siguiente(id)); })[0]; return q ? document.querySelector('#escena .ficha[data-id="' + q + '"]') : null; }, icono: '🍎', t: function (e) { return 'Para seguir, ' + NOM[e.dataset.id] + ' necesita comida'; }, d: 'Pensar da hambre: cada edificio gasta comida con el tiempo y al superar niveles. Sale del campo: se siembra, se cosecha y se reparte.' },
    { id: 'mision', cuando: haySi('.mision-boton:not(.hecha)'), icono: '🧭', t: 'Apareció una misión', d: 'La imagen redonda es la misión de esa zona. Se cumple una vez y cambia algo en la ciudad para siempre.' },
    { id: 'cuaderno', cuando: function () { return Salud.estrellas() >= 1 ? $('#algoLibro') : null; }, icono: '📖', t: 'El cuaderno de la ciudad', d: 'Aquí está qué conviene hacer ahora, qué falta en cada zona, para qué sirve cada ayudante y los problemas abiertos.' },
    { id: 'caja', cuando: function () { return Almacen.estado.retos.siembra || Cosecha.vivas() ? null : primero('.ret-caja'); }, icono: 'assets/historia/brote.webp', t: 'Llegó la caja de semillas', d: 'Llévala al campo del invernadero y sacúdela. Donde caiga una semilla crecerá una planta: así sube la Tierra.' },
    { id: 'medidores', cuando: function () { return Almacen.hechas() >= 2 ? $('#saludBarra') : null; }, icono: '🌱', t: 'Cómo está la ciudad', d: 'Tierra da la comida. Cielo trae lluvia o ceniza. Estudio vuelve hábiles a los ayudantes. Éter los frena: conviene que esté bajo.' },
    { id: 'madura', cuando: function () { return primero('.planta[data-etapa="madura"]'); }, icono: '🍎', t: 'Una planta maduró', d: 'Tócala: su fruta va al granero. Lo que nadie recoge, se pudre.' },
    { id: 'averiados', cuando: function () { return Salud.estrellas() >= 1 ? autoEn(function (v) { return v.tipo === 'coche' && !v.reparado && !v.dentro && v.id !== 'frutas' && v.id !== 'dorado'; }) : null; }, icono: '🔧', t: 'Piezas mecánicas en las calles', d: 'Junto a cada edificio hay una. En el Taller de Ética, los robots construyen con ella una máquina. Arrástralas hasta allí.' },
    { id: 'dron', cuando: haySi('.ser-dron:not(.dron-sembrador) b'), icono: '🛸', t: 'Ingeniería soltó un dron', d: 'Desvía meteoros. Tócalo y llevará 2 🍎 del granero a donde más falta.' },
    { id: 'nota', cuando: haySi('.ser-flota'), icono: '🎵', t: 'Artes deja escapar notas', d: 'Toca cinco y formarán un acorde: las plantas crecerán de golpe.' },
    { id: 'farol', cuando: haySi('.ser-farol img'), icono: 'assets/ciudad/farol-ambar.webp', t: 'Cultura suelta faroles', d: 'Toca uno: su luz señala por unos segundos algo escondido cerca.' },
    { id: 'avion', cuando: haySi('.ser-avion'), icono: '✈️', t: 'Un avión de papel', d: 'Lenguaje envía 1 🍎 a quien más la necesita. Si lo atrapas llevará dos, y trae un mensaje.' },
    { id: 'ave', cuando: haySi('.ave-vuelo'), icono: '🕊️', t: 'Volvieron las aves', d: 'Biología las trajo. Toca una y dejará caer semillas: las plantas crecen.' },
    { id: 'cargado', cuando: function () { return $('#ciudad').classList.contains('cristal-listo') && H().cristal !== 'blanco' ? $('#toqueCristal') : null; }, icono: '🔷', t: 'El cristal está cargado', d: 'Guarda una estrella prestada. Si lo tocas, la suelta… y se agrieta. Las que ganas jugando no rompen nada.' },
    { id: 'reparado', cuando: function () { return autoEn(function (v) { return v.auto && v.reparado && v.id !== 'frutas' && v.id !== 'dorado'; }); }, icono: '🚗', t: 'Una máquina en la calle', d: 'Cada una hace un trabajo distinto. Tócala para que vaya enseguida.' },
    { id: 'cosecha', cuando: haySi('.rob-obj.obrero'), icono: '🤖', t: 'Salieron los robots de cosecha', d: 'Recogen lo maduro y llenan el granero. De ahí hay que repartirla.' },
    { id: 'lluvia', cuando: function () { return Salud.clima && Salud.clima() === 'lluvia' && Almacen.hechas() >= 2 ? $('#ciudad .ret-caja') && centroCampo() : null; }, icono: '🌧️', t: 'Llueve sobre el campo', d: 'El Cielo está cuidado. Mientras llueva, todo crece más rápido.' },
    { id: 'laboratorio', cuando: haySi('.puesto.laboratorio'), icono: '🔬', t: 'Biología abrió un laboratorio', d: 'Estudia los fragmentos que dejan los meteoros. Cada tres son un descubrimiento que se queda para siempre.' },
    { id: 'radio', cuando: haySi('.puesto.radio:not(.descansa)'), icono: '📡', t: 'Lenguaje aprendió a escuchar', d: 'Con esta radio se puede hablar con los visitantes. No regalan nada, pero cumplen lo que prometen.' },
    { id: 'lona', cuando: haySi('.carro-tapado'), icono: '❔', t: 'Algo bajo una lona', d: 'Está cerca de los cultivos desde antes de la ciudad. Ingeniería ya sabe lo suficiente para entenderlo.' },
    { id: 'dorado', cuando: function () { return autoEn(function (v) { return v.id === 'dorado'; }); }, icono: '🏛️', t: 'El carro de los fundadores', d: 'Es el que más comida lleva: hasta 3 🍎 por edificio, y visita varios en cada viaje.' },
    { id: 'semdorada', cuando: haySi('.sem-dorada'), icono: '🌰', t: 'Despertó una semilla ancestral', d: 'La Tierra está cuidada y ella lo sabe. Sana un cráter o crece como árbol majestuoso.' },
    { id: 'majestuoso', cuando: haySi('.majestuoso'), icono: '🌳', t: 'Un árbol majestuoso', d: 'Sube la Tierra y da frutas doradas: cada una alimenta a los seis edificios a la vez y fortalece la torre.' },
    { id: 'agujero', cuando: haySi('.agujero'), icono: '☄️', t: 'Cayó un meteorito', d: 'Su agujero daña a las máquinas que pasan por encima. En un edificio, quita un nivel.' },
    { id: 'observatorio', cuando: function () { return H().observatorio >= 1 ? $('#observatorio') : null; }, icono: '🔭', t: 'Unos cimientos en el prado', d: 'El Observatorio se levanta cuando lo que crece, lo que cae y lo que se aprende están cuidados a la vez.' }
  ];
  function presentar() {
    if (window.__sinPistas || actual || cola.length || !puede() || !Ciudad.creada() || $('#ciudad').classList.contains('plazas') || (window.Problemas && Problemas.urgente())) return; var b = $('#burbujaAlgo'); if (b && !b.hidden) return;
    if (tNov > 0) { tNov--; return; } var v = Almacen.estado.vistas, L = NUEVAS.filter(function (n) { return !v['n_' + n.id]; });
    for (var i = 0; i < L.length; i++) { var n = L[i], e = n.cuando(); if (!e) continue; tNov = CALMA; avisar({ id: 'n_' + n.id, icono: n.icono, titulo: val(n.t, e), texto: val(n.d, e), clase: 'nueva', mira: e, alVer: (function (k) { return function () { Almacen.estado.vistas[k] = true; Almacen.guardar(); }; })('n_' + n.id) }); return; }
  }
  function latido() {
    if (actual) { if (!puede()) { var v = actual, corto = v.visto < 3; quitar(); if (corto && !v.pedida) cola.unshift(v); return; } if (tar && !tar.matches(':hover') && !tar.contains(document.activeElement)) actual.visto += 0.5; if (actual.visto * 1000 > actual.dura * (actual.pedida ? 2 : 1)) quitar(); colocar(); return; }
    if (performance.now() - libreDesde > 900) turno();
  }

  window.Saber = {
    avisar: avisar, olvidar: function (id) { for (var i = cola.length - 1; i >= 0; i--) if (cola[i].id === id) cola.splice(i, 1); }, puede: puede, tapado: tapado, enMapa: enMapa, quitar: quitar, actual: function () { return actual; }, cola: function () { return cola; }, COSAS: COSAS, medidor: medidor, oficio: oficio, hayOficio: hayOficio, aportes: aportes, rep: rep, val: val, NUEVAS: NUEVAS, mirar: mirar, calma: function (v) { if (v !== undefined) tNov = v; return tNov; },
    iniciar: function () {
      eti = crear('div', 'saber-eti'); eti.hidden = true; eti.setAttribute('role', 'tooltip'); document.body.appendChild(eti);
      document.addEventListener('pointermove', function (e) { px = e.clientX; py = e.clientY; hayRaton = e.pointerType !== 'touch'; if (tocando && Math.hypot(px - tocando.x, py - tocando.y) > 12) { clearTimeout(tocando.t); if (e.pointerType === 'touch') tocando = null; } if (hayRaton) { if (eti && !eti.hidden && sobre) { var r = sobre.getBoundingClientRect(); if (px < r.left - 4 || px > r.right + 4 || py < r.top - 4 || py > r.bottom + 4) esconder(); } pronto(); } }, true);
      document.addEventListener('pointerdown', function (e) { px = e.clientX; py = e.clientY; esconder(); if (tocando) clearTimeout(tocando.t); tocando = { x: px, y: py, larga: false }; if (e.pointerType === 'touch' && e.target.closest && e.target.closest('#ciudad, .panel-progreso')) tocando.t = setTimeout(function () { if (tocando) { tocando.larga = true; actualiza(true); } }, TACTIL_MS); }, true);
      ['pointerup', 'pointercancel'].forEach(function (k) { document.addEventListener(k, function (e) { if (tocando) clearTimeout(tocando.t); var larga = tocando && tocando.larga; tocando = null; if (e.pointerType === 'touch') { apagarBrillo(); if (larga) setTimeout(esconder, 2600); } }, true); });
      document.addEventListener('pointerleave', function () { esconder(); apagarBrillo(); }); addEventListener('blur', function () { esconder(); apagarBrillo(); }); addEventListener('resize', colocar); document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; esconder(); if (actual && !tapado()) quitar(); });
      setInterval(function () { if (hayRaton && !(eti.hidden && !cercas.length)) actualiza(); }, 500); setInterval(latido, 500); setInterval(presentar, 1000);
      // el título del navegador repetiría la etiqueta
      setTimeout(function () { document.querySelectorAll('#saludBarra .medidor[title]').forEach(function (e) { e.setAttribute('aria-label', e.title); e.removeAttribute('title'); }); }, 0);
    }
  };
})();
