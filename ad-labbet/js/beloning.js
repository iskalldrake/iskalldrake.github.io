/* ============================================================
   beloning.js  –  känslan när du löser ett ärende: rörelse, inget ljud
   ============================================================
   Den här filen ändrar ALDRIG domänen, ärendena eller poängen.
   Den lyssnar bara på meddelanden från app.js:

     "ad:vy"    sidan bytte vy (start, uppdrag, servicedesk, fri, lathund)
     "ad:krav"  listan "Det här ska stämma" ritades om
     "ad:klar"  ett ärende är löst (detail.poang, detail.full, antal, alla)

   Och gör då små animationer:
     • en rad i "Det här ska stämma" som just blev uppfylld poppar till
     • i rutan "Ärendet är löst!" räknas poängen upp, och vid full pott
       kommer en stämpel och lite konfetti
     • poängen uppe i hörnet blinkar till

   Den som bett datorn om mindre rörelse (prefers-reduced-motion)
   slipper animationerna.
   ============================================================ */
(function () {
  'use strict';

  var lugnt = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var klaraKrav = null; // texterna på de krav som var uppfyllda förra gången

  // Startar om en CSS-animation och tar bort klassen efteråt,
  // så att den inte spelas igen av misstag.
  function blixt(el, klass, ms) {
    if (!el || lugnt) return;
    el.classList.remove(klass);
    void el.offsetWidth; // tvingar webbläsaren att rita om mellan stegen
    el.classList.add(klass);
    setTimeout(function () { el.classList.remove(klass); }, ms || 1000);
  }

  // Räknar upp en siffra från 0 till slutvärdet ("85 p").
  function raknaUpp(el, slut, ms, efter) {
    if (!el) return;
    if (lugnt || slut <= 0) { el.textContent = slut + efter; return; }
    var start = performance.now();
    function ruta(nu) {
      var andel = Math.min(1, (nu - start) / ms);
      var mjuk = 1 - Math.pow(1 - andel, 3); // bromsar in mot slutet
      el.textContent = Math.round(slut * mjuk) + efter;
      if (andel < 1) requestAnimationFrame(ruta);
    }
    el.textContent = '0' + efter;
    requestAnimationFrame(ruta);
  }

  // Konfetti: små bitar som skjuts ut från en punkt.
  // Riktningen ligger i CSS-variablerna --x och --y.
  function konfetti(ruta) {
    if (!ruta || lugnt) return;
    var lager = document.createElement('div');
    lager.className = 'konfetti';
    lager.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 22; i++) {
      var bit = document.createElement('i');
      var vinkel = (i / 22) * Math.PI * 2 + Math.random() * 0.3;
      var langd = 80 + Math.random() * 90;
      bit.style.setProperty('--x', Math.round(Math.cos(vinkel) * langd) + 'px');
      bit.style.setProperty('--y', Math.round(Math.sin(vinkel) * langd - 30) + 'px');
      bit.style.setProperty('--v', Math.round(Math.random() * 540 - 270) + 'deg');
      bit.style.animationDelay = Math.round(Math.random() * 120) + 'ms';
      lager.appendChild(bit);
    }
    ruta.appendChild(lager);
    setTimeout(function () { lager.remove(); }, 1600);
  }

  document.addEventListener('ad:vy', function (e) {
    document.body.dataset.vy = e.detail.namn;
    klaraKrav = null;
  });

  document.addEventListener('ad:krav', function () {
    var rader = document.querySelectorAll('#kravlista li');
    var nu = [];
    rader.forEach(function (li) {
      if (!li.classList.contains('ok')) return;
      var text = li.textContent;
      nu.push(text);
      if (klaraKrav && klaraKrav.indexOf(text) === -1) blixt(li, 'nyok', 900);
    });
    klaraKrav = nu;
  });

  document.addEventListener('ad:klar', function (e) {
    var d = e.detail;
    var ruta = document.querySelector('.resultat');
    if (!ruta) return;
    raknaUpp(ruta.querySelector('.stor-poang'), d.poang, 1000, ' p');
    if (d.full) {
      var s = document.createElement('div');
      s.className = 'full-stampel';
      s.setAttribute('aria-hidden', 'true');
      s.textContent = 'Full pott';
      ruta.querySelector('.resultat-topp').appendChild(s);
      setTimeout(function () { konfetti(ruta.querySelector('.resultat-topp')); }, 700);
    }
    blixt(document.querySelector('.topp .poang'), 'nypoang', 1200);
  });
})();
