/* Las historias que se escriben en Lluvia de palabras (Lenguaje): quién las vive, las escenas y las páginas del libro.
   Solo texto y orden de causas: la mecánica está en lluvia.js.
   Todas las páginas cuentan una sola historia, en este orden:
   1) La mina: cavan por codicia, algo despierta, el farolero no vuelve y sellan la entrada renunciando al cristal que quedaba.
   2) El cielo: todos miran el cristal verde; una persona ve venir el cometa. El cristal, agrietado de tanto pedirle, se rompe.
   3) La semilla: en la ceniza, alguien siembra lo último que queda y trae agua del lago olvidado.
   4) El robot: seguía obedeciendo la orden de cavar y derrumbó el puente. Aprende a preguntar «¿para qué?» y ayuda a levantarlo.
   5) El libro: una tormenta lo deshace; la nieta del farolero lo graba en el muro. */
(function () {
'use strict';
// quién vive la historia: [nombre, quién es, imagen]
const HEROE=[['La fundadora','Puso la primera piedra.','cavar'],['El aprendiz','Todavía pregunta por qué.','estrellas'],['La guardiana','Vela mientras otros duermen.','campana'],['El anciano','Recuerda lo que otros quieren olvidar.','farol']];
/* Escenas. La clave es también el nombre de su imagen (assets/historia/) y queda en las partidas guardadas: no cambiarla.
   [frase para jugar (* es la palabra), palabra, {lo que debe pasar antes: qué responde el fuego si falta},
    palabras parecidas (no cuentan como error), tipo (0 necesaria, 1 libre, 2 trampa), por qué la trampa no es un paso, cómo se narra al final] */
const ESCN={
// 1) la mina
mina:['Bajó a la * con una lámpara.','mina',{},'cueva plaza montaña',0,'','Bajó a la mina. Con cada escalón, la lámpara alumbraba un poco menos y el aire pesaba un poco más.'],
ruido:['Oyó un * en lo profundo.','ruido',{mina:'¿En lo profundo de qué? Todavía no había bajado a la mina.'},'robot pájaro canal',0,'','La piedra respiraba. Dos ojos se abrieron en la oscuridad, sin prisa, como quien lleva siglos esperando que lo llamen.'],
cueva_fondo:['Bajaron siete. Del * volvieron seis.','fondo',{ruido:'¿Qué pasó allá abajo? Todavía nadie había oído lo que dormía en lo profundo.'},'canal puente fuego muro',0,'','El techo cedió. El farolero sostuvo la viga hasta que salieron los demás. Bajaron siete lámparas. Volvieron seis.'],
cavar:['Pidió a todos dejar de *.','cavar',{cueva_fondo:'¿Por qué iban a parar? Todavía no sabían cuánto costaba.'},'pensar dormir',0,'','Pidió que dejaran de cavar. «¡Abajo hay cristal para cien años!», gritó alguien. Nadie respondió. Faltaba una lámpara. Uno a uno soltaron los picos.'],
roca:['Cerraron la entrada con una *.','roca',{cavar:'Todavía estaban cavando adentro. Primero había que parar.'},'campana',0,'','Empujaron hasta no sentir los brazos. Detrás de la roca quedaron el cristal, el oro y la lámpara del farolero.'],
simbolo:['Talló en la roca un * de aviso.','símbolo',{roca:'¿En qué roca? La entrada seguía abierta.'},'muro mapa',0,'','En la roca talló una mano abierta. Quien la mire de lejos leerá «alto». Quien la mire de cerca leerá «suelta».'],
dormir:['La ciudad volvió a *.','dormir',{simbolo:'Nadie dormía tranquilo: faltaba avisar a los que vinieran después.'},'pensar cavar',0,'','Esa noche el suelo no tembló. Las ventanas se apagaron una por una, y la ciudad volvió a dormir.'],
// 2) el cielo
estrellas:['Cada noche contó las *.','estrellas',{},'páginas ruinas',0,'','Noche tras noche contó las estrellas. «¿Para qué?», le decían. «El cristal alumbra más».'],
mapa:['Grabó en una losa el * del cielo.','mapa',{estrellas:'¿Qué iba a grabar? Todavía no había mirado el cielo.'},'muro símbolo cometa pájaro',0,'','Grabó el cielo en una losa, punto por punto, para que la memoria no pudiera engañar a nadie.'],
cometa:['En el mapa descubrió que venía un *.','cometa',{mapa:'¿En qué mapa? Todavía no lo había hecho.'},'robot pájaro',0,'','Una noche apareció un punto que no estaba en la losa. A la noche siguiente era más grande. Venía un cometa.'],
campana:['Tocó la gran * para avisar.','campana',{cometa:'¿De qué iba a avisar? Todavía no sabía lo que venía.'},'roca tierra',0,'','Tocó la gran campana hasta quedarse sin fuerza. Algunos salieron a burlarse. Después miraron hacia arriba, y callaron.'],
cueva:['La ciudad se refugió en la *.','cueva',{campana:'Nadie se refugió: todavía no los habían avisado.'},'plaza montaña mina',0,'','Todos entraron en la cueva: quien había avisado y quienes se habían burlado. Nadie preguntó quién era quién.'],
ini_ceniza:['El cometa dejó la ciudad en *.','ruinas',{cueva:'¡Espera! La gente seguía en la calle: primero había que ponerla a salvo.'},'calma',0,'','El cristal estaba agrietado de tanto pedirle. Cuando pasó el cometa, se rompió. Sobre las ruinas empezó a caer la ceniza.'],
calma:['El peligro pasó y volvió la *.','calma',{ini_ceniza:'Todavía no había pasado lo peor: el cometa seguía sobre la ciudad.'},'luna',0,'','Volvió la calma. A lo lejos brillaban unas pocas ventanas. Habían perdido casi todo. No habían perdido a nadie.'],
// 3) la semilla
semilla:['Encontró una * entre la ceniza.','semilla',{},'flor fruta pila campana roca',0,'','Cuando todo crecía solo, nadie guardó semillas. Buscó tres días entre la ceniza. Bajo una piedra quedaba una.'],
tierra:['Enterró la semilla en la *.','tierra',{semilla:'¿Qué enterró? Todavía no había encontrado la semilla.'},'plaza cueva montaña mina',0,'','Tenía hambre. Aun así, dejó la semilla en la tierra y la cubrió despacio.'],
montana:['Subió a la * y vio un lago.','montaña',{},'cueva plaza mina',0,'','Subió a la montaña que todos evitaban. Al otro lado había un lago. Siempre había estado ahí; con el cristal, nadie lo necesitó.'],
canal:['Talló un * desde el lago.','canal',{montana:'¿Desde qué lago? Nadie había subido a la montaña.'},'puente símbolo muro mapa',0,'','Talló un canal en la piedra, semana tras semana. «¿Y si buscamos otro cristal?», le decían. Siguió tallando.'],
agua:['Llevó el * del canal hasta la semilla.','agua',{tierra:'No había nada sembrado que regar.',canal:'El canal todavía no existía: no había con qué regar.'},'',0,'','El agua llegó despacio. Oscureció la tierra seca hasta tocar la semilla, como quien cumple una promesa.'],
brote:['De la semilla nació un *.','brote',{agua:'Sin agua, ninguna semilla despierta.'},'árbol',0,'','Una noche, la tierra se abrió. Eran dos hojas, nada más. Nadie se atrevió a hablar.'],
arbol:['El brote creció hasta volverse *.','árbol',{brote:'¿Qué iba a crecer? El brote todavía no había nacido.'},'',0,'','Pasaron los años. El brote se volvió árbol, y bajo sus ramas volvió a reunirse la gente.'],
fruta:['El árbol dio su primera *.','fruta',{arbol:'Todavía no había árbol que diera fruta.'},'flor semilla',0,'','Cuando ya nadie lo esperaba, una rama se inclinó con la primera fruta. Después vinieron otras.'],
plaza:['Repartió la fruta en la *.','plaza',{fruta:'¿Qué iba a repartir? El árbol todavía no daba fruta.'},'cueva montaña mina',0,'','Podía guardarla. En cambio, puso una mesa en la plaza. A cada quien le tocó lo mismo, y sobró para quien llegó tarde.'],
espejo:['Pulió un * de cristal.','espejo',{},'farol',0,'','Entre las ruinas quedaba un pedazo del cristal caído. Ya nadie le pedía nada. Lo pulió, noche tras noche, hasta volverlo espejo.'],
luna:['Con el espejo guio la luz de la *.','luna',{espejo:'¿Con qué espejo? Todavía no lo había pulido.'},'campana',0,'','Levantó el espejo, buscó el ángulo y llevó la luz de la luna, paso a paso, hasta el huerto.'],
flor:['Con agua y luz se abrió una *.','flor',{brote:'¿De dónde salió la flor? El brote todavía no había nacido.',luna:'El huerto seguía a oscuras: faltaba llevarle luz.'},'fruta semilla',0,'','Entre el agua y la luz se abrió una flor blanca. Vinieron a verla desde las últimas casas.'],
// 4) el robot y el puente
robot:['Halló un * enterrado en la arena.','robot',{},'mapa muro espejo farol',0,'','Donde antes hubo un puente, una mano de metal salía de la arena. El robot había cavado hasta enterrarse.'],
pila:['Reemplazó la * gastada del robot.','pila',{robot:'¿De qué robot? Todavía no lo había encontrado.'},'',0,'','Le cambió la pila gastada. Dudó antes de hacerlo: nadie sabía qué iba a despertar.'],
ojos:['El robot abrió los *.','ojos',{pila:'Sin una pila nueva, el robot seguía apagado.'},'',0,'','El robot abrió los ojos y repitió lo único que sabía: «Cavar. Cavar. Cavar». Ya no quedaba nadie que diera esa orden.'],
pensar:['Le enseñó al robot a * antes de obedecer.','pensar',{ojos:'El robot seguía apagado: todavía no podía aprender.'},'',0,'','Junto al fuego, noche tras noche, le enseñó a pensar. Hasta que el robot, en vez de obedecer, preguntó: «¿Para qué?».'],
puente:['Entre los dos levantaron el *.','puente',{pensar:'El robot todavía repetía sin entender. Primero debía aprender a pensar.'},'muro canal',0,'','Entonces el robot entendió lo que había hecho. Con las mismas manos, piedra sobre piedra, ayudó a levantar el puente.'],
abrazo:['Los dos barrios se dieron un *.','abrazo',{puente:'¿Por dónde iban a cruzar? El puente seguía roto.'},'pan',0,'','Los dos barrios cruzaron a la vez, sin saber qué decir. Al encontrarse, nadie recordó de quién era la culpa.'],
// 5) el libro
ini_libro:['Una * deshizo el libro.','tormenta',{},'niña página',0,'','La tormenta llegó de noche. Arrancó las páginas una por una, como si alguien tuviera prisa por olvidar.'],
paginas:['Reunió las * perdidas.','páginas',{ini_libro:'¿Cuáles páginas? El libro todavía estaba entero.'},'estrellas ruinas',0,'','Siguió al viento entre las piedras y reunió las páginas. En la más vieja había una mano abierta.'],
historia:['Ordenó las páginas y entendió la *.','historia',{paginas:'¿Qué iba a ordenar? Las páginas seguían perdidas.'},'canción tormenta frase',0,'','Las puso en orden: el cristal, la mina, el cometa, la ceniza, la semilla. Y entendió que la historia no hablaba solo del pasado.'],
fuego:['Leyó la historia en voz alta junto al *.','fuego',{historia:'¿Cuál historia? Todavía no la entendía.'},'árbol muro robot',0,'','La leyó en voz alta, junto al fuego. Cuando llegó a la séptima lámpara, alguien se cubrió la cara.'],
muro:['Una niña grabó esa historia en el *.','muro',{fuego:'La niña todavía no había escuchado la historia.'},'árbol cristal',0,'','Cuando todos se fueron, una niña la grabó en el muro: una espiral, una montaña, un brote y un sol.'],
// libres: caben en cualquier página
ave:['Siguió con la mirada a un *.','pájaro',{},'cometa robot',1,'','Un pájaro cruzó delante de la luna. Lo siguió con la mirada hasta que el camino pesó menos.'],
pan:['Compartió su último *.','pan',{},'agua fruta farol',1,'','Compartió su último pan con alguien a quien no conocía. Esa noche, los dos tuvieron menos hambre y menos frío.'],
cancion:['Cantó una vieja *.','canción',{},'historia frase página',1,'','Para no rendirse, cantó una canción muy antigua. Nadie sabía quién la había inventado. Por eso era de todos.'],
farol:['Dejó un * encendido en el camino.','farol',{},'fuego robot espejo cristal',1,'','Dejó un farol encendido en el camino, por quien todavía no había vuelto.'],
// trampas: la superstición y la codicia nunca son un paso
cristal:['Se arrodilló ante el * y esperó su ayuda.','cristal',{},'robot árbol fuego cometa muro símbolo puente canal',2,'La luz tembló un instante, y nada cambió. Pedir no es un paso.',''],
milagro:['Se sentó a esperar un *.','milagro',{},'cometa pájaro abrazo ruido brote robot',2,'Pasó la noche, y todo siguió igual. Esperar no es un paso.',''],
frase:['Repitió la misma * sin entenderla.','frase',{},'canción historia',2,'La repitió mil veces. Repetir sin entender no cambió nada.',''],
oro:['Siguió cavando en busca de *.','oro',{},'agua cristal páginas ruinas calma',2,'Abajo, algo abrió los ojos. Siempre falta «un poco más»: cavar por oro no es un paso.','']};
/* Páginas por escribir: [título, comienzo ({p} es el protagonista), lo que ya había pasado, escena final, cómo debe terminar,
   imagen del comienzo, reflexión (se narra después de la última escena y antes de la firma), lugar en el orden de los hechos].
   Las partidas guardan el número de página: las nuevas se agregan al final y el último campo dice dónde van en el libro. */
const B0='semilla tierra montana canal agua brote';
const PAGS=[
['Lo que duerme abajo','Siete lámparas bajaron a buscar más cristal. Detrás de ellas bajó {p}, y algo respiró en la oscuridad.','mina ruido','roca','…y la mina quedó cerrada','ini_mina','Detrás de la roca quedó toda su riqueza. De este lado quedaron ellos.',4],
['El aviso','El cristal que buscaban ya era suyo, y querían un poco más. En lo hondo, {p} oyó respirar la piedra.','mina ruido','simbolo','…y quedó un aviso en la piedra','ini_mina','Una mano abierta no puede agarrar nada. Quizá por eso la eligieron.',5],
['El sueño de la ciudad','Hacía meses que el suelo temblaba de noche. En la mina, {p} acababa de descubrir por qué.','mina ruido','dormir','…y la ciudad volvió a dormir','ini_mina','Fueron más pobres que el día anterior. Durmieron como no dormían desde niños.',7],
['No más hondo','El cristal verde les daba todo, y querían más. Una noche, {p} preguntó hasta dónde pensaban cavar.','','dormir','…y la ciudad volvió a dormir','ini_mina','Buscaban el fondo de la mina. Encontraron el de su propia hambre.',8],
['El cielo olvidado','Todos miraban el cristal. Solo {p} contaba las estrellas, y quiso saber si alguna se movía.','estrellas','campana','…y la ciudad recibió el aviso','ini_cielo','La campana llevaba años en la plaza. Faltaba alguien que supiera cuándo tocarla.',10],
['El refugio','La luz del cristal no dejaba ver la noche. Aun así, {p} había contado cada estrella.','estrellas','cueva','…y todos llegaron al refugio','ini_cielo','Junto al fuego guardaron un lugar también para quien no había creído.',11],
['La noche del cometa','La torre brillaba tanto que el cielo parecía vacío. Solo {p} seguía contando estrellas.','estrellas','calma','…y volvió la calma','ini_cielo','El cielo no los castigó. Solo pasó, y los encontró mirando a otra parte.',15],
['Mirar hacia arriba','Todo crecía solo, y nadie miraba más arriba de la torre. Una noche, {p} levantó la cabeza.','','calma','…y volvió la calma','ini_cielo','Los salvó alguien que hacía cada noche algo que nadie le había pedido.',16],
['La última semilla','Antes todo crecía solo, y nadie guardó semillas. Junto a un canal recién tallado, {p} tenía la última.','semilla montana canal','brote','…y nació un brote','ini_ceniza','Cabía en una mano cerrada. Solo sirvió cuando la mano se abrió.',17],
['La sed','El río se había secado. La semilla ya estaba en la tierra, y cada noche {p} volvía a mirar un surco vacío.','semilla tierra','brote','…y nació un brote','ini_ceniza','Durante mucho tiempo, cuidar fue no ver nada y volver al otro día.',18],
['El valle gris','Desde la montaña, {p} vio un lago. Del otro lado, hasta donde alcanzaba la vista, todo era ceniza.','montana','brote','…y nació un brote','ini_ceniza','Dos hojas verdes. Desde esa noche, nadie volvió a llamarlo el valle gris.',19],
['Empezar de nuevo','Habían perdido la ciudad, el cristal y hasta los nombres de las plantas. Una noche, {p} salió a buscar.','','brote','…y nació un brote','ini_ceniza','Lo grande cayó en una noche. Lo pequeño tardó meses, y siguió en pie.',20],
['La flor de la noche','La semilla dormía en la tierra, sin agua y sin luz. Solo {p} volvía cada noche.','semilla tierra','flor','…y se abrió una flor blanca','ini_ceniza','No alimentaba a nadie. Aun así, nadie quiso irse.',22],
['El primer árbol','Los niños preguntaban qué era un árbol, y nadie sabía explicarlo. Una noche, {p} salió a buscar.','','arbol','…y creció un gran árbol','ini_ceniza','Quien lo sembró sabía que la sombra sería para otros.',24],
['La fruta de todos','La semilla dormía en la tierra seca. Desde la montaña, {p} había visto un lago que todos olvidaron.','semilla tierra montana','plaza','…y hubo fruta para todos','ini_ceniza','En la ciudad antigua sobraba de todo, menos lugar en la mesa.',26],
['El reparto','Había hambre, y la única semilla ya estaba en la tierra. Le pidieron desenterrarla; {p} dijo que no.','semilla tierra','plaza','…y hubo fruta para todos','ini_ceniza','De la fruta sacaron seis semillas. Nadie habló de guardarlas bajo llave.',27],
['El que solo obedecía','Una orden hizo cavar a un robot durante años, hasta derrumbar un puente. Bajo la arena, {p} lo encontró apagado.','robot','pensar','…y el robot aprendió a pensar','ini_taller','«¿Para qué?» son dos palabras. En la ciudad antigua nadie se las había enseñado.',29],
['El puente caído','Al puente no lo tumbó el río: lo tumbó una orden que nadie detuvo. Entre las piedras, {p} halló un robot.','robot','puente','…y el puente volvió a levantarse','ini_taller','Las manos eran las mismas. La pregunta era nueva.',30],
['Dos orillas','El agua volvió al río, pero el puente ya no estaba, y cada barrio culpó al otro. Bajo la arena, {p} halló un robot.','robot','abrazo','…y los barrios se reencontraron','ini_taller','Pasaron años buscando quién tuvo la culpa. Cruzar les tomó un minuto.',31],
['El robot y el puente','Dos barrios se miraban de orilla a orilla, sin hablarse. Una noche, {p} bajó a buscar entre las piedras.','','abrazo','…y los barrios se reencontraron','ini_taller','Un puente no dice quién tenía razón. Solo deja pasar.',32],
['El libro roto','Una tormenta deshizo el libro de los fundadores. Muchos cerraron la ventana; {p} salió a la lluvia.','ini_libro','fuego','…y todos escucharon la historia','ini_libro','Era la caída de otra ciudad. Al terminar, todos miraron hacia la torre.',34],
['La niña del muro','El viento se llevaba las páginas, y con ellas lo que tanto costó aprender. Solo {p} corrió detrás.','ini_libro','muro','…y la historia quedó en el muro','ini_libro','Era la nieta del farolero. Nunca le habían dicho por qué dejaban una luz en la ventana.',35],
// páginas de la v51
['La séptima lámpara','El farolero conocía cada luz de la ciudad. Esa noche bajó con los que cavaban, y {p} fue detrás.','','cueva_fondo','…y del fondo volvieron seis','ini_mina','Arriba, alguien dejó una luz en la ventana. Esa noche, y todas las que siguieron.',1],
['Un poco más','«Un poco más», decían cada noche, y cada noche la mina era más honda. Al final, {p} quiso verla.','','cavar','…y todos soltaron los picos','ini_mina','«Un poco más» nunca dice cuánto.',2],
['Lo que costó la roca','El cristal de la torre ya no les bastaba: decían que abajo había dos más. Con una lámpara, {p} fue a mirar.','','roca','…y la mina quedó cerrada','ini_mina','Cristal para cien años. Lo dejaron ahí, y se llevaron a su gente.',3],
['La mano abierta','Nadie sabía qué tan honda era la mina, porque nadie quería preguntarlo. Una noche, {p} lo preguntó.','','simbolo','…y quedó un aviso en la piedra','ini_mina','Quienes vinieron después encontraron la mano, y ya no recordaban qué quería decir.',6],
['Lo que traía el cielo','El cristal daba tanta luz que borraba la noche. Lejos de la torre, {p} encontró un lugar oscuro.','','campana','…y la ciudad recibió el aviso','ini_cielo','Para ver lejos, primero tuvo que alejarse de la luz.',9],
['Cuando se apagó la torre','Pedían lluvia, fruta y oro, y el cristal se iba agrietando. Mientras tanto, {p} contaba las estrellas.','estrellas','ini_ceniza','…y la ciudad quedó en ruinas','ini_cielo','Esa noche, por primera vez en muchos años, se vieron todas las estrellas.',12],
['El camino a la cueva','La campana todavía sonaba y el cielo se había puesto rojo. Al frente de la fila iba {p}, con una luz.','estrellas mapa cometa campana','calma','…y volvió la calma','ini_cielo','Todo lo demás se podía volver a construir.',14],
['Las grietas','Cuanto más daba el cristal, más le pedían, y nadie quiso ver las grietas. Una noche, {p} miró más arriba.','','ini_ceniza','…y la ciudad quedó en ruinas','ini_cielo','De todo lo que habían levantado, solo seguía en pie la campana.',13],
['Luz prestada','El brote crecía torcido, buscando una luz que ya no estaba. Entre los restos de la torre buscaba también {p}.',B0,'flor','…y se abrió una flor blanca','ini_ceniza','Al cristal entero le habían pedido milagros. Al pedazo roto le bastó con reflejar la luna.',21],
['Una mesa larga','El brote había sobrevivido. Algunos querían encerrarlo tras un muro; {p} solo pidió tiempo.',B0,'plaza','…y hubo fruta para todos','ini_ceniza','Cada cual volvió a casa con una semilla en el bolsillo, pensando dónde sembrarla.',25],
['Una sola pregunta','Junto al río, {p} tenía un robot que solo sabía decir «cavar» y un puente que nadie quería mirar.','robot pila ojos','abrazo','…y los barrios se reencontraron','ini_taller','El robot se quedó en el puente. Ya no esperaba órdenes: saludaba a quien pasaba.',33],
['La tormenta','La ciudad tenía un libro que contaba su propia caída. Casi nadie lo abría. Solo {p} sabía dónde estaba.','','muro','…y la historia quedó en el muro','dormir','El papel duró hasta la primera tormenta. La piedra todavía se puede leer.',36],
['El huerto a oscuras','El canal traía agua, pero no había nada que regar ni luz para verlo crecer. Con las manos vacías, {p} volvió al valle.','montana canal','flor','…y se abrió una flor blanca','ini_ceniza','Primero la vieron los niños. Después, quienes ya no esperaban ver nada.',23],
['Quien sembró para otros','Había una semilla, y un lago tras la montaña. En silencio, {p} hizo cuentas: la fruta tardaría años.','semilla montana','plaza','…y hubo fruta para todos','ini_ceniza','La mesa era redonda de tanta gente. Nadie supo cuál era la cabecera.',28]];
// mensajes de ejemplo para firmar (quien juega puede escribir el suyo)
const MENS=['Cuiden la tierra, y también el cielo.','Pregunten «¿para qué?» antes de obedecer.','Nadie reconstruye solo.','Lo que se entiende no se pierde.','Si alguien dice «un poco más», pregunten cuánto.','Levanten la cabeza de vez en cuando.','Guarden siempre una semilla.','Dejen una luz para quien viene detrás.'];
window.Historias = { HEROE, ESCN, PAGS, MENS };
})();
