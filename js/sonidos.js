/* Sonido característico de cada edificio de la ciudad (sintetizado con Web Audio, sin archivos).
   Sonidos.edificio(id, largo, cfg): "corto" al pasar el ratón; "largo" en la entrada animada.
     piano  -> notas de piano       receta -> campanita, picar y chisporroteo
     robot  -> pitidos de robot     arbol  -> pájaros y hojas
     robots -> semáforo y motor     libro  -> pasar páginas y arpa            */
(function () {
  'use strict';
  var ac = null, maestro = null, actual = null, ruidoBuf = null;

  function contexto() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ac) {
      ac = new AC();
      maestro = ac.createGain(); maestro.gain.value = 0.55;
      var comp = ac.createDynamicsCompressor();
      maestro.connect(comp); comp.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function ruido() {
    if (!ruidoBuf) {
      ruidoBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      var d = ruidoBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return ruidoBuf;
  }
  // Tono con envolvente; si f2 existe, la frecuencia se desliza de f a f2
  function tono(dest, t, f, dur, tipo, vol, f2) {
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = tipo || 'sine';
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + dur + 0.05);
  }
  // Ruido filtrado (chisporroteo, páginas, viento, motor...)
  function soplo(dest, t, dur, f1, f2, q, vol, tipo) {
    var s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = ruido(); s.loop = true;
    fl.type = tipo || 'bandpass'; fl.Q.value = q;
    fl.frequency.setValueAtTime(f1, t); fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(dest);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }

  var PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5];

  var SON = {
    piano: function (d, t, largo) {
      var notas = largo ? [0, 2, 4, 5, 7, 5, 4, 2, 4, 7] : [[0, 2, 4, 7], [1, 3, 5, 7], [0, 4, 5, 7]][Math.floor(Math.random() * 3)];
      var paso = largo ? 0.22 : 0.09;
      notas.forEach(function (n, i) { window.Comun.sintetizar(ac, d, 'piano', PENTA[n], t + i * paso); });
      return notas.length * paso + 0.8;
    },
    receta: function (d, t, largo) {
      var dur = largo ? 2.4 : 0.9;
      if (largo) for (var i = 0; i < 5; i++) { soplo(d, t + 0.05 + i * 0.2, 0.07, 1000, 450, 3, 0.5, 'bandpass'); tono(d, t + 0.05 + i * 0.2, 170, 0.07, 'triangle', 0.25, 90); }
      var ini = largo ? 1.2 : 0;
      soplo(d, t + ini, largo ? 1.1 : 0.7, 7500, 4500, 0.7, 0.16, 'bandpass');
      tono(d, t + ini + 0.05, 1568, 0.9, 'sine', 0.22); tono(d, t + ini + 0.05, 3136, 0.5, 'sine', 0.06);
      tono(d, t + ini + 0.25, 2093, 1.0, 'sine', 0.2); tono(d, t + ini + 0.25, 4186, 0.5, 'sine', 0.05);
      return dur + 0.6;
    },
    robot: function (d, t, largo) {
      var sec = [660, 880, 740, 990, 1320, 880];
      var vueltas = largo ? 3 : 1;
      for (var v = 0; v < vueltas; v++) sec.forEach(function (f, i) { tono(d, t + v * 0.62 + i * 0.075, f * (1 + v * 0.12), 0.07, 'square', 0.08); });
      tono(d, t + vueltas * 0.62 - 0.1, 200, 0.35, 'sawtooth', 0.07, 520);
      if (largo) tono(d, t + 1.95, 600, 0.3, 'square', 0.08, 1900);
      return (largo ? 2.4 : 0.9);
    },
    arbol: function (d, t, largo) {
      function pio(x, f) { tono(d, x, f, 0.09, 'sine', 0.13, f * 1.5); tono(d, x + 0.11, f * 1.4, 0.08, 'sine', 0.11, f * 0.95); }
      var frases = largo ? 4 : 2;
      for (var k = 0; k < frases; k++) {
        var x = t + k * (largo ? 0.6 : 0.4);
        pio(x, 2400 + Math.random() * 500); pio(x + 0.24, 2900 + Math.random() * 500);
        if (largo) tono(d, x + 0.45, 3100, 0.07, 'sine', 0.08, 3800);
      }
      soplo(d, t, largo ? 2.4 : 0.9, 600, 350, 0.5, 0.05, 'lowpass');
      tono(d, t + 0.05, 1175, 0.8, 'triangle', 0.05);
      return (largo ? 2.6 : 0.9);
    },
    robots: function (d, t, largo) {
      var ini = largo ? 0.95 : 0;
      if (largo) { for (var i = 0; i < 3; i++) tono(d, t + i * 0.3, 440, 0.18, 'square', 0.07); tono(d, t + 0.9, 880, 0.45, 'square', 0.08); }
      var o = ac.createOscillator(), fl = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'sawtooth'; fl.type = 'lowpass'; fl.frequency.value = 500;
      var dur = largo ? 1.5 : 0.9;
      o.frequency.setValueAtTime(60, t + ini); o.frequency.exponentialRampToValueAtTime(240, t + ini + dur * 0.6); o.frequency.exponentialRampToValueAtTime(150, t + ini + dur);
      g.gain.setValueAtTime(0.0001, t + ini); g.gain.exponentialRampToValueAtTime(0.14, t + ini + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + ini + dur);
      o.connect(fl); fl.connect(g); g.connect(d); o.start(t + ini); o.stop(t + ini + dur + 0.05);
      soplo(d, t + ini, dur, 2500, 900, 0.6, 0.05, 'bandpass');
      if (!largo) tono(d, t + 0.05, 880, 0.15, 'square', 0.06);
      return ini + dur + 0.2;
    },
    libro: function (d, t, largo) {
      var pasadas = largo ? [0, 0.5, 1.0] : [0];
      pasadas.forEach(function (x) { soplo(d, t + x, 0.24, 1200, 5000, 1.1, 0.28, 'bandpass'); soplo(d, t + x + 0.12, 0.16, 3000, 800, 1.5, 0.12, 'bandpass'); });
      var arpa = largo ? [0, 2, 3, 5, 7, 5, 3, 2, 0] : [0, 3, 5, 7];
      var ini = largo ? 0.45 : 0.14;
      arpa.forEach(function (n, i) { var f = PENTA[n] * 0.5 * 2; tono(d, t + ini + i * 0.085, f, 0.9, 'triangle', 0.1); tono(d, t + ini + i * 0.085, f * 2, 0.5, 'sine', 0.03); });
      return (largo ? 2.4 : 1.1);
    }
  };

  /* Efectos de los retos del paisaje */
  var EFECTOS = {
    estrella: function (d, t) { [1568, 2093, 2637, 3136].forEach(function (f, i) { tono(d, t + i * 0.07, f, 0.7, 'sine', 0.12); }); soplo(d, t, 0.5, 6000, 2000, 1, 0.06, 'bandpass'); },
    ovni: function (d, t) { for (var i = 0; i < 5; i++) tono(d, t + i * 0.09, 500 + (i % 2) * 260, 0.12, 'sine', 0.1, 700 + (i % 2) * 300); tono(d, t + 0.45, 900, 0.5, 'triangle', 0.08, 300); },
    globo: function (d, t) { soplo(d, t, 0.6, 400, 1600, 0.8, 0.12, 'bandpass'); tono(d, t + 0.1, 659, 0.7, 'triangle', 0.1); tono(d, t + 0.25, 988, 0.7, 'triangle', 0.09); },
    error: function (d, t) { tono(d, t, 220, 0.18, 'triangle', 0.1, 150); },
    barrera: function (d, t) { tono(d, t, 150, 0.16, 'square', 0.1, 70); soplo(d, t, 0.12, 900, 300, 2, 0.2, 'bandpass'); },
    semilla: function (d, t) { tono(d, t, 300, 0.12, 'sine', 0.14, 700); },
    planta: function (d, t) { soplo(d, t, 0.25, 800, 3000, 1, 0.1, 'bandpass'); [523, 659, 784].forEach(function (f, i) { tono(d, t + 0.1 + i * 0.1, f, 0.6, 'triangle', 0.12); }); },
    carga: function (d, t) { for (var i = 0; i < 6; i++) tono(d, t + i * 0.12, 440 * Math.pow(1.122, i * 2), 0.5, 'triangle', 0.1); },
    chispa: function (d, t) { for (var i = 0; i < 7; i++) soplo(d, t + i * 0.035 + Math.random() * 0.02, 0.05, 3000 + Math.random() * 3000, 800, 3, 0.18, 'bandpass'); },
    explosion: function (d, t) { soplo(d, t, 0.7, 1800, 120, 0.5, 0.5, 'lowpass'); tono(d, t, 150, 0.45, 'sine', 0.5, 40); tono(d, t, 90, 0.3, 'sawtooth', 0.12, 40); },
    gran: function (d, t) { soplo(d, t, 2.6, 2600, 60, 0.4, 0.7, 'lowpass'); tono(d, t, 110, 1.6, 'sine', 0.65, 28); tono(d, t + 0.1, 70, 1.2, 'sawtooth', 0.14, 25); soplo(d, t + 0.4, 2.0, 900, 80, 0.5, 0.25, 'lowpass'); },
    pulso: function (d, t) { tono(d, t, 60, 1.6, 'sine', 0.5, 220); tono(d, t + 0.05, 120, 1.4, 'triangle', 0.2, 500); soplo(d, t, 1.4, 300, 4000, 0.7, 0.18, 'bandpass'); },
    campana: function (d, t) { [880, 1320, 1760, 2640].forEach(function (f, i) { tono(d, t, f, 1.6 - i * 0.2, 'sine', 0.2 / (i + 1)); }); },
    moneda: function (d, t) { tono(d, t, 988, 0.12, 'square', 0.06); tono(d, t + 0.09, 1319, 0.4, 'square', 0.06); },
    melodia: function (d, t) { [523, 587, 659, 784, 880, 1047, 1319].forEach(function (f, i) { tono(d, t + i * 0.3, f, 1.4, 'triangle', 0.13); tono(d, t + i * 0.3, f * 2, 0.8, 'sine', 0.04); }); [262, 330, 392, 523].forEach(function (f, i) { tono(d, t + 0.1 + i * 0.5, f, 2.2, 'sine', 0.1); }); },
    final: function (d, t) { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tono(d, t + i * 0.16, f, 1.6, 'triangle', 0.11); tono(d, t + i * 0.16, f * 2, 1.0, 'sine', 0.04); }); soplo(d, t, 1.8, 400, 2400, 0.6, 0.06, 'bandpass'); }
  };

  window.Sonidos = {
    efecto: function (nombre, cfg) {
      if (!cfg || !cfg.sonido || !EFECTOS[nombre] || !contexto()) return;
      try {
        var s = ac.createGain(); s.gain.value = 1; s.connect(maestro);
        EFECTOS[nombre](s, ac.currentTime + 0.01);
      } catch (e) { /* sin audio */ }
    },
    edificio: function (id, largo, cfg) {
      if (!cfg || !cfg.sonido || !SON[id] || !contexto()) return;
      try {
        var ahora = ac.currentTime;
        if (actual) { actual.gain.cancelScheduledValues(ahora); actual.gain.setTargetAtTime(0, ahora, 0.04); }
        var salida = ac.createGain(); salida.gain.value = 1; salida.connect(maestro);
        actual = salida;
        SON[id](salida, ahora + 0.02, !!largo);
      } catch (e) { /* sin audio: la ciudad sigue funcionando */ }
    },
    nota: function (f) { var c = window.Almacen && Almacen.estado.config; if (!c || !c.sonido || !contexto()) return; try { tono(maestro, ac.currentTime + 0.01, f * 2, 1.1, 'triangle', 0.22); tono(maestro, ac.currentTime + 0.01, f * 4, 0.6, 'sine', 0.06); } catch (e) { /* sin audio */ } },
    parar: function () { if (ac && actual) actual.gain.setTargetAtTime(0, ac.currentTime, 0.05); }
  };
})();
