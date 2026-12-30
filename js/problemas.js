/* Lo que necesita atención en la ciudad. Una sola tabla: cómo se detecta cada problema, por qué importa, dónde está y tres pistas,
   de lo vago a lo claro. Nunca dicen el botón exacto: ayudan a pensar.
   - En el mapa: la señal (un rombo ámbar con «!», rojo si es urgente) significa siempre lo mismo: «aquí pasa algo que puedes resolver».
     Máximo 5 a la vez, por urgencia. No se usa para misiones, secretos ni oportunidades.
   - En el panel: una franja con el problema más urgente y el botón «Pista».
   - En el cuaderno: todos los abiertos y los ya resueltos.
   La primera pista aparece sola; las otras, al pedirlas o si pasa el tiempo sin avanzar.
   u = urgencia: 3 ya mismo, 2 pronto, 1 conviene, 0 curiosidad. Se guarda en vistas.prob = { id: { p: pistas vistas, r: veces resuelto } }. */
(function () {
  'use strict';
  var IDS = ['piano', 'receta', 'robot', 'arbol', 'robots', 'libro'], NOM = { piano: 'Artes', receta: 'Cultura', robot: 'Ingeniería', arbol: 'Biología', robots: 'Ética', libro: 'Lenguaje' };
  var MAXS = 5, abiertos = {}, capa = null, franja = null, senales = [], tAviso = {}, ultima = 0, vivo = false;
  function $(s) { return document.querySelector(s); }
  function H() { return Almacen.estado.historia; }
  function est(id) { return Almacen.estado.actividades[id].estrellas; }
  function G() { var v = Almacen.estado.vistas; if (!v.prob || typeof v.prob !== 'object') v.prob = {}; return v.prob; }
  function val(f, x) { return typeof f === 'function' ? f(x) : f; }
  function fase() { return window.Apoc && Apoc.fase ? Apoc.fase() : null; }
  function viva() { var h = H(); return !!h.finales.bueno || h.observatorio >= 4; }
  function lista(ids) { if (ids.length > 3) return ids.length + ' edificios'; return ids.map(function (i) { return NOM[i]; }).join(', ').replace(/, ([^,]*)$/, function (_, z) { return (/^I/.test(z) ? ' e ' : ' y ') + z; }); }
  function edif(id) { var e = Carros.EDIF()[id]; return { x: e.cx - e.w * 0.36, y: e.cy - e.w * (id === 'arbol' ? 0.36 : 0.46) }; }
  function carros() { var V = window.__carros ? __carros.vehiculos() : {}; return Object.keys(V).map(function (k) { return V[k]; }).filter(function (v) { return v.tipo === 'coche' && v.id !== 'frutas' && v.id !== 'dorado' && !v.reparado && !v.roto && !v.dentro; }); }
  function esperan() { var t = H().taller || { dentro: [], rep: [] }; return t.dentro.filter(function (i) { return t.rep.indexOf(i) < 0; }).length; }
  function comida(id) { return window.Energia && Energia.comida ? Energia.comida(id) : 1; }
  function granero() { return window.Energia && Energia.granero ? Energia.granero() : 0; }
  function sinComida() { return IDS.filter(function (i) { var n = Almacen.niveles(i); return n >= 3 && n < Almacen.NIVELES && !comida(i) && (H().destruidos || []).indexOf(i) < 0; }); }
  function maduras() { return document.querySelectorAll('#ciudad .planta[data-etapa="madura"]').length; }
  function podridas() { return document.querySelectorAll('#ciudad .planta[data-etapa="podrida"]').length; }
  function hayCaja() { var c = $('.ret-caja'); return !!c && c.style.display !== 'none'; }
  function centro() { return { x: 1244, y: 330 }; }   // un claro del campo, lejos del invernadero
  function vagoneta() { var p = Carros.posCar(); return p ? { x: p.x, y: p.y - 46 } : null; }
  function cristal() { var P = Torre.puntos(); return { x: P.cx + 74, y: P.cy - 34 }; }

  /* si(ya) = ¿está pasando? (ya = si ya estaba abierto: así no parpadea en el límite) · tras() = qué se logró y por qué funcionó, o '' si solo terminó */
  var P = [
    { id: 'descontrolada', u: 3, ic: '💣', si: function () { return H().bomba === 'descontrolada'; }, t: 'La bomba perdió el control', por: 'Cuanto más cerca de un edificio estalle, más niveles le quitará.',
      p: ['Un vehículo sin rumbo necesita que alguien tome el mando.', 'La distancia también salva. Busca dónde no vive nadie.', 'En lo alto del mapa hay un prado vacío. Muévela solo lo necesario: irradia.'], donde: function () { var v = vagoneta(); return v ? [{ x: v.x, y: v.y - 26 }] : []; }, tras: desarmada },
    { id: 'bombas', u: 3, ic: '💣', si: function () { return fase() === 'bombas'; }, t: 'Hay bombas junto a los edificios', por: 'Cada una estalla por su cuenta y golpea lo que tiene cerca.',
      p: function () { return H().etica === 'listo' ? ['Alguien que entiende lo que hace ya va en camino.', 'Su fuerza depende de cómo cuidaste la ciudad: Tierra, Cielo y Estudio.', 'Mientras él trabaja, cada bomba que no estalla es un edificio en pie.'] : ['Nadie en la ciudad sabe acercarse a eso todavía.', 'Una máquina que entienda para qué sirve podría hacerlo sin miedo.', 'Quien completa el estudio de las máquinas tiene a quién enviar.']; }, donde: function () { return Apoc.bombas().filter(function (b) { return b.est === 'activa'; }).map(function (b) { return { x: b.x, y: b.y - 54 }; }); }, tras: function () { return H().finales.salvado && !fase() || fase() === 'salvado' ? 'Las bombas quedaron en silencio. Lo que estudiaste sobre las máquinas supo qué hacer.' : ''; } },
    { id: 'planta', u: 3, ic: '☢️', si: function () { return fase() === 'construye'; }, t: 'Construyen una planta nuclear', por: 'Si la terminan, dejarán una bomba en cada edificio.',
      p: ['Quien olvida para qué construye, construye cualquier cosa.', 'No se detienen a la fuerza. Hay que recordarles para qué nacieron, y más de una vez.', 'Aprende tres veces, y haz algo por la tierra o por la mesa de todos.'], donde: function () { var z = Zonas.get('plantaNuclear'); return [{ x: z.x + 70, y: z.y - 66 }]; }, tras: function () { return H().finales.salvado && fase() !== 'bombas' ? 'Dejaron la obra. Te vieron aprender y cuidar, y eso pudo más que la orden.' : ''; } },
    { id: 'corrupto', u: 3, ic: '🔮', si: function () { return !!H().corrupcion && !(window.Torre && Torre.cayendo()); }, t: 'El cristal se corrompió', por: 'Quita niveles a los edificios. Si nadie lo calma, caerá.',
      p: ['Algo en él late fuera de ritmo.', 'No se calma con más fuerza, sino con atención: escucha cuándo respira.', 'Hay un instante en que el aro lo abraza. También lo calman las alertas atendidas y lo que aprendes.'], donde: function () { return [cristal()]; }, tras: function () { return H().torreRota ? '' : 'El cristal volvió a su ritmo. Lo calmó tu atención, no la fuerza.'; } },
    { id: 'falla', u: 2, ic: '🤖', si: function () { return fase() === 'robots' && Apoc.robots().some(function (r) { return r.est === 'falla'; }); }, t: 'Un robot reparador perdió el control', por: 'Si todos se confunden, dejarán de reparar y harán lo contrario.',
      p: ['No es maldad: olvidó para qué lo hicieron.', 'Los robots recuerdan cuando ven a alguien hacer algo bueno por la ciudad.', 'Aprender, sembrar o compartir la cosecha: cualquiera de las tres cosas los despierta.'], donde: function () { return Apoc.robots().filter(function (r) { return r.est === 'falla'; }).map(function (r) { return { x: r.x, y: r.y - 62, c: 1 }; }); }, tras: function () { return fase() === 'construye' ? '' : 'El robot recordó para qué fue hecho. Tu ejemplo le bastó.'; } },
    { id: 'bomba', u: 2, ic: '💣', si: function () { return H().bomba === 'cargada'; }, t: 'Hay una bomba en la vagoneta', por: 'No esperará para siempre. Cuando estalle, quitará niveles a lo que tenga cerca.',
      p: function () { return est('robots') >= 3 ? ['Hacen falta manos que entiendan lo que hacen. Algunas ya despertaron en la ciudad.', 'Quien repara máquinas también puede desarmarlas. Cada metro que la muevas, irradia.', 'Donde se estudia para qué se usan las máquinas hay tres que sabrían examinarla.'] : ['Hacen falta avances que esta ciudad todavía no tiene para detener algo así.', 'Una máquina que entienda lo que hace podría acercarse sin miedo.', 'Quien estudia para qué se usan las máquinas sabrá construirla. Mientras tanto, la distancia protege.']; }, donde: function () { var v = vagoneta(); return v ? [v] : []; }, tras: desarmada },
    { id: 'ruinas', u: 2, ic: '🏚️', si: function () { return (H().destruidos || []).length > 0 && ['construye', 'bombas', 'fin', 'reconstruye'].indexOf(fase()) < 0; }, t: function () { return 'En ruinas: ' + lista(H().destruidos || []); }, por: 'Un edificio caído no enseña nada ni enciende su zona.',
      p: ['Hay quien repara la ciudad, si conserva la calma.', 'Los que reparan se confunden cuando todo falla. Lo bueno que haces los sostiene.', 'Ellos levantan las paredes. La luz de adentro vuelve cuando alguien aprende allí.'], donde: function () { return (H().destruidos || []).map(edif); }, tras: function () { return 'El edificio está en pie. Las paredes se levantan; lo aprendido se vuelve a encender jugando.'; } },
    { id: 'sincristal', u: 1, ic: '🕯️', si: function () { var h = H(); return Ciudad.creada() && h.torreRota && !Torre.hayCristal() && !viva() && !(h.retos2 || {}).noche && !Torre.cayendo(); }, t: 'La torre no tiene cristal', por: 'Todos dicen que sin él la ciudad se apaga. Mírala bien.',
      p: ['No todo lo que falta hace falta.', 'Mira qué edificios siguen encendidos y pregúntate quién los encendió.', 'Deja pasar una noche así. Dicen que en la mina queda otro: traerlo es una decisión, no una necesidad.'], donde: function () { return []; }, tras: function () { return (H().retos2 || {}).noche ? 'La ciudad pasó la noche encendida sin cristal. La luz venía de lo que aprendiste.' : ''; } },
    { id: 'golpeado', u: 1, ic: '🔨', si: function () { return Almacen.golpeados().length > 0; }, t: function () { return 'Perdió niveles: ' + lista(Almacen.golpeados()); }, por: 'Algo lo golpeó. Lo aprendido no se borra: hay que volver a encenderlo.',
      p: ['Lo que se aprendió una vez vuelve más rápido la segunda.', 'Para recordar lo que ya sabías no hace falta comida. Y uno de los carros conoce ese oficio.', 'Vuelve a entrar en el edificio que lo perdió. Y mira qué lo golpeó, para que no se repita.'], donde: function () { return Almacen.golpeados().map(edif); }, tras: function () { return 'El edificio recuperó lo que había perdido. Quien ya aprendió algo sabe volver.'; } },
    { id: 'hambre', u: 1, ic: '🍎', si: function () { return sinComida().length > 0; }, t: function () { return 'Sin comida: ' + lista(sinComida()); }, por: 'Con la despensa vacía se puede practicar, pero los niveles nuevos no cuentan.',
      p: function () { return ['Lo que se come en la ciudad crece en la ciudad.', maduras() ? 'En el campo ya hay algo maduro. No irá solo.' : (granero() ? 'Hay comida guardada. Falta quien la lleve.' : 'Antes de cosechar hay que esperar, y antes de esperar, sembrar.'), granero() ? 'Los ayudantes que circulan responden cuando los llamas.' : 'Todo empieza con una caja, un campo y una buena sacudida. Después, recoge lo que madure.']; }, donde: function () { return sinComida().map(edif); }, tras: function () { return 'Llegó comida a todas las despensas que estaban vacías. Lo sembrado alimenta lo que se aprende.'; } },
    { id: 'graneroLleno', u: 1, ic: '🧺', si: function (ya) { return granero() >= (ya ? 3 : 8) && !!(window.Energia && Energia.falta && Energia.falta()) && !$('.car-obj[data-id="frutas"]'); }, t: 'El granero está lleno', por: 'La comida guardada no alimenta a nadie.',
      p: ['Guardar no es lo mismo que cuidar.', 'Hay que tener quien la lleve. ¿Qué se mueve por la ciudad, por las calles o por el aire?', 'Los carros llevan comida si están reparados. Los drones y los aviones también responden cuando los tocas.'], donde: function () { return elemento('.caja-reparto', -40); }, tras: function () { return 'La comida salió del granero. Compartida, sirve.'; } },
    { id: 'graneroVacio', u: 0, ic: '🧺', si: function () { return !!$('.rob-obj.obrero') && !granero() && !maduras() && sinComida().length > 0 && Salud.tierra() >= 25; }, t: 'El granero está vacío', por: 'Los ayudantes quieren llevar comida y no hay qué llevar.',
      p: ['Nadie reparte lo que no se sembró.', 'Los robots cosechan lo que encuentran. ¿Qué encuentran hoy?', 'Mira el campo: si está vacío, falta alguien con semillas; si está verde, falta tiempo.'], donde: function () { return elemento('.caja-reparto', -40); }, tras: function () { return 'Volvió a entrar comida al granero. Sembrar a tiempo es la mitad del reparto.'; } },
    { id: 'taller', u: 1, ic: '🤖', si: function () { return esperan() > 0 && est('robots') < 1; }, t: 'Los robots del Taller están apagados', por: 'Hay carros esperando en el patio y nadie que los repare.',
      p: ['Una máquina sin propósito es chatarra.', 'Despiertan con cada cosa que se aprende en su propio edificio.', 'Uno por estrella: Ética decide cuántos trabajan.'], donde: function () { return [edif('robots')]; }, tras: function () { return 'Un robot despertó: gana sentido quien aprende para qué sirve.'; } },
    { id: 'carros', u: 1, ic: '🔧', si: function () { return carros().length > 0 && Salud.estrellas() >= 1; }, t: function () { var n = carros().length; return n === 1 ? 'Un carro averiado' : n + ' carros averiados'; }, por: function () { var o = []; carros().forEach(function (v) { var k = Saber.oficio(v.id); if (!Saber.hayOficio(v.id) && o.indexOf(k) < 0) o.push(k); }); return o.length ? 'Hoy nadie sabe ' + o.join(', ').replace(/, ([^,]*)$/, ' ni $1') + '.' : 'Reparado, volvería a su oficio.'; },
      p: function () { return est('robots') < 1 ? ['Quienes podrían repararlos siguen apagados.', 'El Taller despierta con lo que se aprende en él.', 'Gana una estrella donde se estudia para qué se usan las máquinas. Después, lleva allí lo que esté roto.'] : ['Un carro roto no se arregla solo, ni la calle lo hará.', 'En la ciudad ya hay manos mecánicas despiertas. No saldrán a buscarlo.', 'Llévalo despacio por la calle hasta el edificio de los tres robots.']; }, donde: function () { return carros().map(function (v) { return { x: v.x, y: v.y - 40, c: 1 }; }); }, tras: function () { return esperan() ? 'Los carros ya están en el patio. Los robots harán el resto.' : 'Los carros circulan otra vez, cada uno en su oficio.'; } },
    { id: 'tierra', u: 1, ic: '🌱', si: function (ya) { return !viva() && Salud.tierra() < (ya ? 40 : 25) && (Almacen.hechas() >= 2 || Almacen.estado.retos.siembra); }, t: 'El campo está casi vacío', por: 'Sin plantas no hay comida, y el Éter sube.',
      p: function () { return [podridas() >= 3 ? 'Lo que nadie recogió a tiempo se pudrió.' : 'Un campo vacío no espera: se endurece.', hayCaja() ? 'En la plaza hay una caja que nadie ha llevado a su sitio.' : 'Las semillas llegan de a poco. Cuando aparezca la próxima caja, no la dejes esperando.', 'Lo que hay dentro quiere caer sobre tierra de cultivo, junto al invernadero. Agítala sin miedo.']; }, donde: function () { var c = centro(); return [{ x: c.x, y: c.y - 70 }]; }, tras: function () { return 'El campo volvió a la vida. Sembraste, y volviste a mirar: eso es cuidar.'; } },
    { id: 'cielo', u: 1, ic: '🌌', si: function (ya) { return !viva() && Salud.estrellas() >= 1 && Salud.cielo() < (ya ? 46 : 40); }, t: 'Cae ceniza sobre el campo', por: 'Todo crece despacio y los meteoros buscan los edificios.',
      p: ['Hace mucho que nadie mira hacia arriba. Así empezó el desierto de los fundadores.', 'Lo que cae avisa antes de caer. Alguien tiene que salirle al paso.', 'Toca lo que baja ardiendo y lo que cruza brillando. La zona del Cielo también guarda quien enseñe a leerlo.'], donde: function () { var c = centro(); return [{ x: c.x, y: c.y - 70 }]; }, tras: function () { return 'La ceniza cesó. El campo volvió a crecer porque alguien miró hacia arriba.'; } },
    { id: 'eter', u: 1, ic: '🔮', si: function (ya) { return !viva() && !H().corrupcion && Salud.estrellas() >= 1 && Salud.fe() >= (ya ? 41 : 45); }, t: 'Los ayudantes trabajan despacio', por: 'El Éter está alto: se esperan milagros. Si llega a 60, el cristal se corrompe.',
      p: ['Quien espera un milagro deja de mover las manos.', 'Artes y Cultura son una parte de la ciudad. La otra lleva tiempo esperando. Y pedirle estrellas al cristal también cuenta.', 'Estudia donde se investiga: Biología, Ingeniería, Ética o Lenguaje. Y no olvides la Tierra ni el Cielo.'], tras: function () { return 'El Éter bajó y los ayudantes recuperaron el paso. Preguntar pesa más que repetir.'; } },
    { id: 'crater', u: 1, ic: '🕳️', si: function () { return !!H().nunca && !fase() && ['cargada', 'descontrolada', 'explotada'].indexOf(H().bomba) < 0; }, t: 'El cráter sigue abierto', por: 'Mientras no sane, la ciudad no cierra esa noche.',
      p: function () { return H().nunca && H().nunca.arbol ? ['El árbol ya creció. Falta que vuelva la luz a quienes la perdieron.', 'Un edificio golpeado que se quedó sin estrellas todavía está de luto.', 'El cuaderno dice cuáles no tienen ninguna. Una basta en cada uno.'] : ['La tierra guarda memoria, también de cómo sanar.', 'Los fundadores escondieron algo capaz de curar cualquier suelo. Solo despierta en una tierra cuidada.', 'Cuando la Tierra pase de 50, mira cerca del árbol de Biología. Lo que encuentres, llévalo a la herida.']; }, donde: function () { var n = H().nunca; return n ? [{ x: n.x, y: n.y - 58 }] : []; }, tras: function () { return H().cartel ? 'Donde hubo un cráter hay un árbol, y la ciudad prometió recordarlo.' : ''; } },
    { id: 'grietas', u: 1, ic: '🔷', si: function () { return !H().corrupcion && !H().torreRota && H().cristal === 'azul' && (H().grietas || 0) >= 2; }, t: 'El cristal está muy agrietado', por: 'Cada estrella prestada lo rompe un poco más. No aguantará muchas.',
      p: ['Todo lo que se presta, se cobra.', 'Las estrellas que ganas jugando no rompen nada.', 'Lo mejor que puedes hacer por él es no necesitarlo.'], donde: function () { return [cristal()]; }, tras: function () { return ''; } },
    { id: 'mina', u: 0, ic: '⛏️', si: function () { var m = H().mina || {}; return !H().sellada && !m.agotada && (m.avisos || 0) > 0 && H().bomba === 'no' && !viva(); }, t: 'La mina ya no da cristal', por: 'La ciudad tiene lo que necesita. Más abajo hay otra cosa.',
      p: ['Los fundadores tampoco supieron parar.', 'Hay puertas que se cierran desde afuera, y hay quien sabe cómo.', 'Junto a la mina, una mano tallada en la roca espera a que alguien la entienda.'], tras: function () { return H().sellada ? 'Cerraste la mina. Detenerse a tiempo también es cuidar.' : ''; } },
    { id: 'sellada', u: 0, ic: '✋', si: function () { return !!H().sellada && !!H().torreRota && !viva() && !(H().retos2 || {}).noche; }, t: 'La mina está sellada', por: 'Mientras siga así no sale cristal. A cambio, la tierra descansa.',
      p: ['No es un error: es una promesa tuya.', 'Pregúntate si lo que falta está de verdad bajo tierra.', 'El sello se puede romper. Casi nunca hace falta.'], tras: function () { return ''; } },
    { id: 'hojas', u: 0, ic: '📜', si: function () { return !H().pagina && !viva() && Salud.estrellas() >= 10 && !!$('.hoja-perdida'); }, t: function () { return 'Faltan hojas de los fundadores: ' + Hojas.cuantas() + ' de 5'; }, por: 'Sin ellas, la historia de la ciudad queda a medias, y el Observatorio también.',
      p: ['Escribieron antes de irse. El viento hizo el resto.', 'Están clavadas donde casi nadie mira. Un farol ayuda a ver lo escondido.', 'En Lenguaje hay una piedra que enseña a leer sus señales. Después, las hojas brillan.'], tras: function () { return H().pagina ? 'Las cinco hojas están unidas. Ahora sabes lo que ellos aprendieron tarde.' : 'Ya tienes todas las hojas. Falta unirlas.'; } },
    { id: 'observatorio', u: 0, ic: '🔭', si: function () { return !viva() && (H().observatorio >= 1 || Salud.estrellas() >= 24) && !Salud.equilibrio(); }, t: 'El Observatorio no avanza', por: 'Solo se levanta cuando toda la ciudad está cuidada a la vez.',
      p: function () { var f = []; if (Salud.estrellas() < 30) f.push('estrellas (' + Salud.estrellas() + ' de 30)'); if (Salud.tierra() < 70) f.push('Tierra (' + Salud.tierra() + ' de 70)'); if (Salud.cielo() < 80) f.push('Cielo (' + Salud.cielo() + ' de 80)'); if (!H().pagina) f.push('las hojas de los fundadores'); return ['Una ciudad no se sostiene con una sola cosa.', 'Mira lo que crece, lo que cae y lo que se aprende. Todo al mismo tiempo.', 'Hoy falta: ' + (f.join(', ') || 'un poco de tiempo') + '.']; }, tras: function () { return 'Todo está cuidado a la vez. El Observatorio empezó a levantarse.'; } }
  ];
  var RES = { descontrolada: 'La bomba sin control', bombas: 'Las bombas junto a los edificios', planta: 'La planta nuclear', corrupto: 'El cristal corrupto', falla: 'Los robots confundidos', bomba: 'La bomba de la mina', ruinas: 'Edificios en ruinas', sincristal: 'La torre sin cristal', golpeado: 'Niveles perdidos', hambre: 'Despensas vacías', graneroLleno: 'Comida sin repartir', graneroVacio: 'El granero vacío', taller: 'Los robots apagados', carros: 'Los carros averiados', tierra: 'El campo vacío', cielo: 'La ceniza', eter: 'El Éter alto', crater: 'El cráter', mina: 'La mina sin cristal', hojas: 'Las hojas perdidas', observatorio: 'El Observatorio detenido' };
  function desarmada() { return H().bomba === 'descartada' ? (H().semilla || H().finales.bueno ? 'La bomba no llegó a ser bomba. Entenderla fue más fuerte que temerle.' : 'La bomba quedó desarmada. Lo logró lo que esta ciudad aprendió sobre sus máquinas.') : ''; }
  function elemento(s, dy) { var e = $('#ciudad ' + s); if (!e || e.hidden || !e.getClientRects().length) return []; var r = e.getBoundingClientRect(), p = Retos.fx.aBase({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }); return [{ x: p.x, y: p.y + dy }]; }
  function de(id) { return P.filter(function (q) { return q.id === id; })[0]; }
  function seguro(f, x, si_no) { try { return val(f, x); } catch (e) { return si_no; } }

  /* ---------- abrir, avanzar y resolver ---------- */
  function orden() { return P.filter(function (q) { return abiertos[q.id] && abiertos[q.id].on; }).sort(function (a, b) { return b.u - a.u; }); }
  function pistas(q) { var L = seguro(q.p, null, []) || []; return L.slice(0, Math.max(1, (G()[q.id] || {}).p || 1)); }
  function abrir(q) {
    var g = G()[q.id] = G()[q.id] || { p: 0, r: 0 }, a = abiertos[q.id]; a.on = true; a.t = 0; g.p = 1; Almacen.guardar();
    if (!g.v && (q.id === 'hambre' || q.id === 'carros') && !window.__sinPistas) { g.v = 1; return; }   // la primera vez lo presenta saber.js: no se dice dos veces
     var n = Date.now(), rep = tAviso[q.id] && n - tAviso[q.id] < 300000; if (rep || (q.u === 0 && g.v)) return; if (q.u < 2 && n - ultima < 30000) { a.pend = true; return; } tAviso[q.id] = ultima = n; a.pend = false; g.v = 1; tarjeta(q);
  }
  function cerrar(q) {
    var a = abiertos[q.id], g = G()[q.id]; delete abiertos[q.id]; if (!a || !a.on) return; var m = seguro(q.tras, null, ''); Saber.olvidar('p_' + q.id); if (Saber.actual() && Saber.actual().prob === q.id) Saber.quitar();
    if (!m || (window.Mundo && Mundo.muerto())) { Almacen.guardar(); return; } g.r = (g.r || 0) + 1; Almacen.guardar(); if (a.dur > 4) Saber.avisar({ id: 'ok_' + q.id, icono: '✓', titulo: 'Resuelto', texto: m, clase: 'logro' });
  }
  function otra(id) { var q = de(id), g = G()[id]; if (!q || !g) return; g.p = Math.min(3, (g.p || 1) + 1); if (abiertos[id]) abiertos[id].t = 0; Almacen.guardar(); }
  // la tarjeta del problema: qué pasa, por qué importa y la pista de ahora
  function tarjeta(q, pedida) {
    var L = pistas(q), D = (seguro(q.donde, null, []) || [])[0], b = []; if (L.length < 3) b.push(['Otra pista', function () { otra(q.id); tarjeta(q, true); }]);
    Saber.avisar({ id: 'p_' + q.id, prob: q.id, icono: q.ic, titulo: seguro(q.t, null, ''), texto: (L.length === 1 ? seguro(q.por, null, '') + ' ' : '') + L[L.length - 1], clase: 'problema' + (q.u >= 3 ? ' urge' : ''), mira: D ? [D.x, D.y, 70] : null, botones: b, pedida: pedida }, pedida || q.u >= 3);
  }
  function revisar() {
    if (!Saber.enMapa() || !window.Salud || !Ciudad.creada() || $('#ciudad').classList.contains('plazas')) { if (franja) franja.hidden = true; vivo = false; dibujar([]); return; } vivo = true; if (document.querySelector('.bomba-ov, .ret-aviso, .apoc-fin, .desfile')) return;
    P.forEach(function (q) {
      var a = abiertos[q.id], si = !!seguro(q.si, !!(a && a.on), false);
      if (si) { if (!a) a = abiertos[q.id] = { on: false, n: 0, f: 0, t: 0, dur: 0 }; a.f = 0; a.dur++; if (!a.on) { if (++a.n >= (q.u >= 2 ? 1 : 3)) abrir(q); } else { a.t++; if (a.pend && Date.now() - ultima >= 30000) { a.pend = false; tAviso[q.id] = ultima = Date.now(); G()[q.id].v = 1; tarjeta(q); } var g = G()[q.id]; if (g.p < 3 && a.t > (q.u >= 2 ? 60 : 170) * g.p) { otra(q.id); if (q.u >= 2) tarjeta(q); } } }
      else if (a) { if (!a.on) delete abiertos[q.id]; else if (++a.f >= 2) cerrar(q); }
    });
    pintar();
  }

  /* ---------- la franja del panel ---------- */
  function pintar() {
    if (!franja) { var pa = $('.panel-progreso'); if (!pa) return; franja = document.createElement('div'); franja.id = 'probFranja'; franja.innerHTML = '<i class="rombo"><b>!</b></i><span></span><button type="button" class="mas"></button><button type="button" class="pi">Pista</button>'; pa.appendChild(franja); franja.querySelector('.pi').addEventListener('click', function () { var q = orden()[0]; if (q) tarjeta(q, true); }); franja.querySelector('.mas').addEventListener('click', function () { if (window.Cuaderno) Cuaderno.abrir('problemas'); }); }
    var L = orden(), q = L[0]; franja.hidden = !q; if (q) { var t = seguro(q.t, null, ''), s = franja.querySelector('span'), m = franja.querySelector('.mas'); if (s.textContent !== t) { s.textContent = t; s.title = t; } franja.classList.toggle('urge', q.u >= 3); m.hidden = L.length < 2; m.textContent = '+' + (L.length - 1); m.setAttribute('aria-label', 'Ver los otros problemas: ' + (L.length - 1)); }
    // por urgencia y por turnos: primero una señal de cada problema, luego las demás. Así ninguno esconde a otro. En una emergencia, lo demás espera
    var S = [], alarma = L.some(function (o) { return o.u >= 3; }), D = L.map(function (o) { return o.donde && !(alarma && o.u < 2) ? seguro(o.donde, null, []) || [] : []; }); function pon(o, i) { S.push({ q: o, i: i, k: o.id + i }); } for (var i = 0, n = 0; i < MAXS; i++) L.forEach(function (o, k) { if (n >= MAXS || !D[k][i] || (o.id === 'hambre' && i > 1)) return; if (o.id === 'carros') { if (!i) { n++; D[k].forEach(function (_, j) { pon(o, j); }); } return; } n++; pon(o, i); }); dibujar(S);
  }

  /* ---------- las señales del mapa ---------- */
  function dibujar(S) {
    if (!capa) { var c = $('#ciudad'); if (!c) return; capa = document.createElement('div'); capa.id = 'senalesCapa'; c.appendChild(capa); }
    var K = S.map(function (s) { return s.k; }); senales = senales.filter(function (s) { if (K.indexOf(s.k) >= 0) return true; s.el.remove(); return false; });
    S.forEach(function (s) { if (senales.some(function (z) { return z.k === s.k; })) return; var b = s.el = document.createElement('button'); b.type = 'button'; b.className = 'senal' + (s.q.u >= 3 ? ' urge' : ''); b.dataset.p = s.q.id; b.innerHTML = '<i class="rombo"><b>!</b></i>'; b.addEventListener('click', function (e) { e.stopPropagation(); tarjeta(s.q, true); }); capa.appendChild(b); senales.push(s); });
    senales.forEach(function (s) { s.el.setAttribute('aria-label', 'Necesita atención: ' + seguro(s.q.t, null, '')); }); mover();
  }
  // siguen a lo que se mueve (un carro que se arrastra, la vagoneta, un robot)
  function mover() {
    var D = {}, puestos = []; senales.forEach(function (s) { var L = D[s.q.id] = D[s.q.id] || seguro(s.q.donde, null, []) || [], d = L[s.i]; if (!d) { s.el.hidden = true; return; } s.el.hidden = false; var x = d.x, y = d.y; if (puestos.some(function (o) { return Math.hypot(o[0] - x, o[1] - y) < 26; })) x += 32; puestos.push([x, y]); if (s.x === x && s.y === y) return; s.x = x; s.y = y; s.el.classList.toggle('chica', !!d.c); s.el.style.left = (x / 1344 * 100) + '%'; s.el.style.top = (Math.max(16, y) / 756 * 100) + '%'; });
  }
  function cuadro() { if (vivo && senales.length) mover(); requestAnimationFrame(cuadro); }

  window.Problemas = {
    P: P, revisar: revisar, activos: function () { return orden().map(function (q) { var L = pistas(q); return { id: q.id, ic: q.ic, u: q.u, t: seguro(q.t, null, ''), por: seguro(q.por, null, ''), pistas: L, queda: 3 - L.length, donde: (seguro(q.donde, null, []) || [])[0] || null }; }); },
    resueltos: function () { var g = G(); return P.filter(function (q) { return g[q.id] && g[q.id].r > 0; }).map(function (q) { return { id: q.id, ic: q.ic, n: g[q.id].r, t: RES[q.id] || q.id }; }); }, otra: otra,
    urgente: function () { return orden().some(function (q) { return q.u >= 2; }); },
    texto: function (id) { var q = de(id); if (!q) return { t: '', d: '' }; var L = pistas(q); return { t: seguro(q.t, null, ''), d: L[L.length - 1] || '' }; },
    iniciar: function () { setInterval(revisar, 1000); requestAnimationFrame(cuadro); }
  };
})();
