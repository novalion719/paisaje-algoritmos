/* RESERVA (no se carga en el juego): raíces verdes y flores que curaban el cráter.
   Se descartaron por ahora; se guardan por si se necesitan más adelante. Depende de las variables de torre.js (crater, cartel, H, fx, pct, Sonidos). */
  /* ---------- cráter que sana ---------- */
  var FLORES = ['🌸', '🌼', '🌷', '🌿', '🌻', '🍀', '🌺', '🌱', '🌼', '🌿', '🌸', '🍀', '🌷', '🌺', '🌻', '🌱'];
  function crearCrater(x, y) {
    if (crater) crater.remove();
    crater = document.createElement('div'); crater.className = 'crater'; crater.style.left = pct(x, AN); crater.style.top = pct(y, AL);
    var raices = '', flores = '';
    for (var i = 0; i < 9; i++) {
      var a = i / 9 * 6.283 + 0.3, x1 = 50 + Math.cos(a) * 46, y1 = 50 + Math.sin(a) * 40, x2 = 50 + Math.cos(a + 0.5) * 12, y2 = 50 + Math.sin(a + 0.5) * 9;
      raices += '<path d="M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' Q' + (50 + Math.cos(a + 0.9) * 30).toFixed(1) + ' ' + (50 + Math.sin(a + 0.9) * 26).toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '" pathLength="100" class="raiz"/>';
    }
    for (var j = 0; j < FLORES.length; j++) { var b = j / FLORES.length * 6.283 * 2.3, rr = 0.15 + (j % 6) / 6 * 0.8; flores += '<span class="flor" style="left:' + (50 + Math.cos(b) * 46 * rr).toFixed(1) + '%;top:' + (50 + Math.sin(b) * 38 * rr).toFixed(1) + '%">' + FLORES[j] + '</span>'; }
    crater.innerHTML = '<div class="hoyo"></div><svg viewBox="0 0 100 100" preserveAspectRatio="none" class="raices">' + raices + '</svg><div class="flores">' + flores + '</div>';
    ciudad.appendChild(crater);
    cartel = null; actualizarCrater();
  }
  function actualizarCrater() {
    var h = H(); if (!crater) return;
    var p = h.curacion;
    crater.style.setProperty('--p', p.toFixed(3));
    var raices = crater.querySelectorAll('.raiz'), flores = crater.querySelectorAll('.flor');
    raices.forEach(function (r, i) { var v = Math.max(0, Math.min(1, (p - i * 0.02) * 2.4)); r.style.strokeDashoffset = (100 - 100 * v).toFixed(1); });
    flores.forEach(function (f, i) { f.classList.toggle('on', p > 0.3 + i / flores.length * 0.65); });
    if (p >= 0.5 && !cartel) {
      var pad = { x: parseFloat(crater.style.left) / 100 * AN, y: parseFloat(crater.style.top) / 100 * AL };
      cartel = document.createElement('div'); cartel.className = 'cartel-paz nace'; cartel.style.left = pct(pad.x + 112, AN); cartel.style.top = pct(pad.y + 36, AL);
      cartel.innerHTML = '<svg viewBox="0 0 70 86"><rect x="32" y="40" width="6" height="46" fill="#7a4a1c"/><rect x="2" y="2" width="66" height="44" rx="7" fill="#f1d9a0" stroke="#7a4a1c" stroke-width="3"/></svg><span class="sim">☮️❤️</span><span class="txt">Nunca más</span>';
      ciudad.appendChild(cartel); Sonidos.efecto('planta', cfg()); fx.melo('Apareció un cartel de paz y amor: así se cuida la tierra.');
    }
    if (window.Meteoros) Meteoros.progreso(p);
    if (p >= 1) crater.classList.add('sanado');
  }

