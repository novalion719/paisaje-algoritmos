/* Pistas sobre el cristal: la gente repite que sin cristal no hay ciudad. Jugando se descubre, poco a poco, que era una superstición:
   lo que de verdad enciende los edificios es lo que se aprende y se cuida. Se guardan en Almacen.estado.pistas y se ven en el diario (🏁). */
(function () {
  'use strict';
  var L = [
    { id: 'juego', icono: '🎮', nombre: 'Se encendió jugando', texto: 'Este edificio no tiene cristal propio y aun así se recargó cuando jugaste. ¿De dónde salió esa luz?', como: 'Juega la actividad de un edificio sin cristal.' },
    { id: 'tierra', icono: '🌽', nombre: 'Creció sin cristal', texto: 'Sembraste, cuidaste y nació comida. Ningún cristal tocó esa tierra.', como: 'Llena de plantas la mitad del campo.' },
    { id: 'propia', icono: '💡', nombre: 'Luz propia', texto: 'Con 5 estrellas, este edificio ya no pierde energía: brilla solo, tenga cristal o no.', como: 'Consigue 5 estrellas en un edificio.' },
    { id: 'mina', icono: '🪨', nombre: 'La piedra tallada', texto: 'En el fondo de la mina hay una frase de los fundadores: «La piedra no da luz. Devuelve la de quien la mira.»', como: 'Mira qué hay cuando la mina ya no da cristal.' },
    { id: 'caida', icono: '🕯️', nombre: 'La torre se apagó, la ciudad no', texto: 'La torre perdió su cristal y todavía hay edificios encendidos. Todos decían que eso era imposible.', como: 'Observa la ciudad cuando la torre pierde su cristal.' }
  ];
  var cola = [];
  function V() { var e = Almacen.estado; return (e.pistas = e.pistas || {}); }
  function ocupado() { return !!document.querySelector('.ret-aviso, .bomba-ov, .apoc-fin, .cine, dialog[open], .epico-titulo, .lluvia-plata, .ciudad.plazas'); }
  window.Pistas = {
    LISTA: L,
    tiene: function (id) { return !!V()[id]; },
    cuantas: function () { return L.filter(function (p) { return V()[p.id]; }).length; },
    // cada pista se descubre una sola vez; espera su turno para no tapar otro aviso
    dar: function (id) { if (V()[id] || cola.indexOf(id) >= 0) return false; cola.push(id); return true; },
    paso: function () {
      if (window.__sinPistas) return;   // (solo en pruebas)
      if (window.Salud && Salud.tierra() >= 50) this.dar('tierra');
      if (!cola.length || ocupado()) return; var id = cola.shift(), p = L.filter(function (q) { return q.id === id; })[0]; V()[id] = true; Almacen.guardar();
      var n = this.cuantas(); Retos.fx.aviso({ icono: p.icono, titulo: 'Pista ' + n + ' de ' + L.length + ': ' + p.nombre, texto: p.texto + (n === 3 ? ' Ya son tres cosas raras… ¿y si el cristal no hace lo que dicen?' : (n === L.length ? ' Ya no queda duda: el cristal era una costumbre, no la fuente.' : '')) });
      if (window.Apoc) Apoc.finales();
    },
    // frase para los finales buenos
    cierre: function () { var n = this.cuantas(); return n >= 3 ? 'Ya lo sospechabas: habías encontrado ' + n + ' de las ' + L.length + ' pistas.' : 'Las pistas estaban por todo el mapa (encontraste ' + n + ' de ' + L.length + '; míralas en el diario).'; }
  };
})();
