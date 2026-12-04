/* ============================================================
   beloning.js  –  känslan när du löser något: rörelse, inget ljud
   ============================================================
   Den här filen ändrar ALDRIG nätet, uppdragen eller det som sparas.
   Den lyssnar bara på meddelanden från app.js:

     "nl:vy"     sidan bytte vy (start, uppdrag, bygg, portar, raknare)
     "nl:guide"  rundturens steg ritades om (ett steg kan ha blivit klart)
     "nl:klar"   ett uppdrag blev löst (detail.antal, detail.alla)

   Och gör då små animationer:
     • ett steg i rundturen som just blev klart "poppar" till
     • när ett uppdrag är löst lyser hela nätet upp en gång: alla
       lampor blinkar grönt och kablarna glöder
     • rutan "Uppdraget är löst!" landar med en stämpel och lite konfetti

   Den som bett datorn om mindre rörelse (prefers-reduced-motion)
   slipper animationerna.
   ============================================================ */
(function () {
  'use strict';

  var lugnt = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var klaraSteg = null; // vilka steg i rundturen som var klara förra gången

  // Startar om en CSS-animation även om klassen redan fanns, och tar
  // bort klassen efteråt så att den inte spelas igen av misstag.
  function blixt(el, klass, ms) {
    if (!el || lugnt) return;
    el.classList.remove(klass);
    void el.offsetWidth; // tvingar webbläsaren att rita om mellan stegen
    el.classList.add(klass);
    setTimeout(function () { el.classList.remove(klass); }, ms || 1000);
  }

  // Konfetti: små bitar som skjuts ut från mitten av en ruta.
  // Riktningen ligger i CSS-variablerna --x och --y.
  function konfetti(ruta) {
    if (!ruta || lugnt) return;
    var lager = document.createElement('div');
    lager.className = 'konfetti';
    lager.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 20; i++) {
      var bit = document.createElement('i');
      var vinkel = (i / 20) * Math.PI * 2 + Math.random() * 0.3;
      var langd = 70 + Math.random() * 80;
      bit.style.setProperty('--x', Math.round(Math.cos(vinkel) * langd) + 'px');
      bit.style.setProperty('--y', Math.round(Math.sin(vinkel) * langd - 30) + 'px');
      bit.style.setProperty('--v', Math.round(Math.random() * 540 - 270) + 'deg');
      bit.style.animationDelay = Math.round(Math.random() * 120) + 'ms';
      lager.appendChild(bit);
    }
    ruta.appendChild(lager);
    setTimeout(function () { lager.remove(); }, 1600);
  }

  document.addEventListener('nl:vy', function (e) {
    document.body.dataset.vy = e.detail.namn;
    klaraSteg = null;
  });

  document.addEventListener('nl:guide', function () {
    var steg = document.querySelectorAll('.regel.guide li');
    var nu = [];
    steg.forEach(function (s, i) { if (s.classList.contains('bockad')) nu.push(i); });
    if (klaraSteg) {
      nu.forEach(function (i) { if (klaraSteg.indexOf(i) === -1) blixt(steg[i], 'nyklar', 1000); });
    }
    klaraSteg = nu;
  });

  document.addEventListener('nl:klar', function (e) {
    // Hela kartan lyser upp en gång
    blixt(document.querySelector('.kartruta'), 'firar', 1800);
    // Rutan med förklaringen får en stämpel och konfetti
    var losta = document.querySelector('.losta');
    if (losta) {
      var stampel = document.createElement('div');
      stampel.className = 'losta-stampel';
      stampel.setAttribute('aria-hidden', 'true');
      stampel.textContent = e.detail.antal + ' / ' + e.detail.alla;
      losta.appendChild(stampel);
      blixt(losta, 'landar', 1200);
      setTimeout(function () { konfetti(losta); }, 250);
    }
  });
})();
