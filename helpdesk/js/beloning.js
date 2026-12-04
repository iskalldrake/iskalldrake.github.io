// ============================================================
//  beloning.js  –  känslan när du jobbar: rörelse, inget ljud
// ============================================================
//  Den här filen ändrar ALDRIG ärendena, poängen eller det som
//  sparas. Den lyssnar bara på meddelanden från app.js:
//
//    "hd:vy"       sidan bytte vy (start, arende, genomgang, rapport)
//    "hd:kund"     kundens ruta ritades om (detail.nojdhet)
//    "hd:metod"    högerspalten med de sex stegen ritades om
//    "hd:resultat" ett ärende eller pass är klart (total, stjarnor, xp)
//
//  Och gör då små animationer:
//    • "+4" eller "−6" flyger upp från kunden när nöjdheten ändras
//    • ett steg i metoden som just blev klart "poppar" till
//    • i genomgången räknas poängen upp, ringen fylls och stjärnorna
//      landar en i taget. Tre stjärnor ger en liten konfettiskur.
//
//  Den som bett datorn om mindre rörelse (prefers-reduced-motion)
//  får se slutläget direkt, utan animation.
// ============================================================

(function () {
  'use strict';

  var lugnt = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Det vi minns om ärendet som pågår (nollas när ett nytt öppnas)
  var forraNojdhet = null;
  var klaraSteg = null;

  // Startar om en CSS-animation även om klassen redan fanns.
  // (offsetWidth tvingar webbläsaren att rita om mellan stegen.)
  // Klassen tas bort efter en stund, så att animationen inte spelas
  // igen när rutan döljs och visas.
  function blixt(el, klass, ms) {
    if (!el || lugnt) return;
    el.classList.remove(klass);
    void el.offsetWidth;
    el.classList.add(klass);
    setTimeout(function () { el.classList.remove(klass); }, ms || 1000);
  }

  // En liten text som flyger upp från ett element ("+4").
  // Den läggs i <body> med position: fixed, så den hamnar rätt
  // även om spalten är scrollad.
  function flygText(fran, text, typ) {
    if (!fran || lugnt) return;
    var r = fran.getBoundingClientRect();
    var t = document.createElement('div');
    t.className = 'flygtext ' + typ;
    t.setAttribute('aria-hidden', 'true');
    t.textContent = text;
    t.style.left = Math.round(r.left + r.width / 2) + 'px';
    t.style.top = Math.round(r.top + 6) + 'px';
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 1300);
  }

  // Räknar upp en siffra från 0 till slutvärdet.
  function raknaUpp(el, slut, ms, prefix) {
    if (!el) return;
    prefix = prefix || '';
    if (lugnt || slut <= 0) { el.textContent = prefix + slut; return; }
    var start = performance.now();
    function ruta(nu) {
      var andel = Math.min(1, (nu - start) / ms);
      var mjuk = 1 - Math.pow(1 - andel, 3); // bromsar in mot slutet
      el.textContent = prefix + Math.round(slut * mjuk);
      if (andel < 1) requestAnimationFrame(ruta);
    }
    el.textContent = prefix + '0';
    requestAnimationFrame(ruta);
  }

  // Konfetti: några små former som skjuts ut från en punkt.
  // Varje bit får en slumpad riktning via CSS-variablerna --x och --y.
  function konfetti(ruta) {
    if (!ruta || lugnt) return;
    var lager = document.createElement('div');
    lager.className = 'konfetti';
    lager.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 22; i++) {
      var bit = document.createElement('i');
      var vinkel = (i / 22) * Math.PI * 2 + Math.random() * 0.3;
      var langd = 90 + Math.random() * 90;
      bit.style.setProperty('--x', Math.round(Math.cos(vinkel) * langd) + 'px');
      bit.style.setProperty('--y', Math.round(Math.sin(vinkel) * langd - 40) + 'px');
      bit.style.setProperty('--v', Math.round(Math.random() * 540 - 270) + 'deg');
      bit.style.animationDelay = Math.round(Math.random() * 120) + 'ms';
      lager.appendChild(bit);
    }
    ruta.appendChild(lager);
    setTimeout(function () { lager.remove(); }, 1600);
  }

  // ---------- Lyssna på app.js ----------

  document.addEventListener('hd:vy', function (e) {
    document.body.dataset.vy = e.detail.namn;
    if (e.detail.namn === 'arende') { forraNojdhet = null; klaraSteg = null; }
  });

  document.addEventListener('hd:kund', function (e) {
    var n = e.detail.nojdhet;
    var ruta = document.getElementById('kundhuvud');
    if (forraNojdhet !== null && n !== forraNojdhet && ruta) {
      var skillnad = n - forraNojdhet;
      var ikon = ruta.querySelector('.kundikon');
      flygText(ikon || ruta, (skillnad > 0 ? '+' : '−') + Math.abs(skillnad), skillnad > 0 ? 'plus' : 'minus');
      blixt(ikon, skillnad > 0 ? 'gladare' : 'surare', 900);
    }
    forraNojdhet = n;
  });

  document.addEventListener('hd:metod', function () {
    var steg = document.querySelectorAll('#metod .steg');
    var nu = [];
    steg.forEach(function (s, i) { if (s.classList.contains('klar')) nu.push(i); });
    if (klaraSteg) {
      nu.forEach(function (i) {
        if (klaraSteg.indexOf(i) === -1) {
          blixt(steg[i], 'nyklar', 1100);
          flygText(steg[i].querySelector('.stegnr'), '✓', 'steg');
        }
      });
    }
    klaraSteg = nu;
  });

  document.addEventListener('hd:resultat', function (e) {
    var d = e.detail;
    var ring = document.querySelector('.poangring');
    if (ring) {
      // --p styr hur mycket av ringen som är fylld (se designens CSS)
      ring.style.setProperty('--p', lugnt ? d.total : 0);
      if (!lugnt) requestAnimationFrame(function () {
        requestAnimationFrame(function () { ring.style.setProperty('--p', d.total); });
      });
      raknaUpp(ring.querySelector('b'), d.total, 1100);
    }
    // XP-rutan i nyckeltalen räknas också upp
    var xp = document.querySelector('.nyckeltal > div:first-child b');
    if (xp && d.xp) raknaUpp(xp, d.xp, 1100, '+');
    // Stjärnorna landar en i taget (fördröjningen sätts i CSS med --i)
    document.querySelectorAll('.storstjarnor .stjarna').forEach(function (s, i) { s.style.setProperty('--i', i); });
    document.body.classList.toggle('lost', !!d.lost);
    if (d.stjarnor === 3) setTimeout(function () { konfetti(document.querySelector('.resultat')); }, 900);
  });
})();
