/* perspektiv.js – Spelhallen ritad i 1-punktsperspektiv.
   Varje spel är en låda som hänger i luften. Alla lådors djuplinjer
   går mot EN punkt: flyktpunkten (FP) på horisonten. Precis som i en ritövning.

   Hur det räknas ut:
   - Framsidan av en låda är alltid en rak rektangel (det är regeln i 1-punktsperspektiv).
   - Baksidans hörn ligger en bit på linjen från framsidans hörn mot FP.
     bakhörn = framhörn + (FP - framhörn) * DJUP     (DJUP = hur långt in lådan går, 0 till 1)
   - Sidorna man ser beror på var FP ligger: ligger FP till höger om lådan
     syns högersidan, ligger FP under lådan syns undersidan, och så vidare.

   Spelen läses från korten i .hall i index.html, så texterna finns bara på ett ställe.
   Utan JavaScript syns korten som vanligt. */

(function () {
  "use strict";

  var P = window.PORTFOLJ || {};
  var sektion = document.getElementById("spelhallen");
  var scen = document.getElementById("scen");
  var svg = document.getElementById("scen-svg");
  var ytorLager = document.getElementById("scen-ytor");
  var info = document.getElementById("scen-info");
  if (!sektion || !scen || !svg || !ytorLager) return;

  var NS = "http://www.w3.org/2000/svg";
  var lugn = !!P.lugn;                                   // mindre rörelse valt i datorn
  var DJUP = 0.36;                                       // hur djupa lådorna är (mobilen får grundare lådor, se placera)

  /* --- Två uppställningar: bred (dator) och hög (mobil).
     Siffrorna är [vänster, topp, höger, botten] i scenens koordinater.
     Ordningen är samma som korten i .hall: Helpdesk, AD, Nätverk, Dojo, A+, Världskarta, Danska. --- */
  var UPPSTALLNING = {
    bred: {
      B: 1000, H: 640, fp: { x: 500, y: 300 },
      ordning: [0, 5, 1, 2, 3, 4, 6],   // Tab-ordning = läsordning uppifrån och ned, vänster till höger
      lador: [
        [60, 40, 300, 190],     // Helpdesk-simulatorn
        [700, 40, 940, 190],    // AD-labbet
        [40, 250, 230, 370],    // Nätverkslabbet (står på horisonten)
        [770, 250, 960, 370],   // Terminal-dojon
        [110, 450, 340, 595],   // A+-provet
        [400, 28, 600, 132],    // Världskartan (rakt ovanför FP)
        [660, 450, 890, 595]    // Danska ord
      ]
    },
    hog: {
      B: 600, H: 980, fp: { x: 300, y: 490 },
      ordning: [0, 1, 5, 2, 3, 6, 4],
      lador: [
        [24, 40, 276, 200],
        [324, 40, 576, 200],
        [16, 430, 216, 555],
        [384, 430, 584, 555],
        [324, 800, 576, 950],
        [195, 250, 405, 360],
        [24, 670, 264, 800]
      ]
    }
  };

  /* --- 1. Läs spelen från korten --- */
  var kort = Array.prototype.slice.call(sektion.querySelectorAll(".hall .skarm-kort"));
  if (kort.length < 7) return;
  var spel = kort.slice(0, 7).map(function (k) {
    var text = k.querySelector(".skarm-text");
    var stycken = text.querySelectorAll("p:not(.nummer):not(.visar)");
    return {
      lank: k.getAttribute("href"),
      nummer: (text.querySelector(".nummer") || {}).textContent || "",
      titel: text.querySelector("h3").textContent,
      text: stycken.length ? stycken[0].textContent : "",
      visar: (text.querySelector(".visar") || {}).textContent || "",
      knapp: (text.querySelector(".spela") || {}).textContent || "Spela →",
      skarm: k.querySelector(".skarm")
    };
  });

  // Nu vet vi att allt finns: visa scenen och göm korten
  sektion.classList.add("perspektiv-pa");
  scen.hidden = false;
  if (info) info.hidden = false;

  /* Hjälpfunktion: skapa ett SVG-element */
  function el(typ, egenskaper, foralder) {
    var e = document.createElementNS(NS, typ);
    for (var k in egenskaper) e.setAttribute(k, egenskaper[k]);
    if (foralder) foralder.appendChild(e);
    return e;
  }

  /* --- 2. Bygg SVG-lagren (det som ritas först hamnar längst bak) --- */
  var lagerHjalp = el("g", {}, svg);                      // röda hjälplinjer
  var horisont = el("line", { "class": "horisont" }, svg);
  var horisontText = el("text", { "class": "horisont-text" }, svg);
  horisontText.textContent = "horisont";
  var lagerLador = el("g", {}, svg);                      // lådornas sidor
  var fpPrick = el("circle", { r: 5, "class": "fp-prick" }, svg);
  var fpText = el("text", { "class": "fp-text" }, svg);
  fpText.textContent = "FP";

  /* --- 3. Bygg varje låda: SVG-delar + en HTML-framsida --- */
  var lador = spel.map(function (s, i) {
    var lada = { nr: i, spel: s, fas: i * 1.7, linjer: [] };

    for (var h = 0; h < 4; h++) lada.linjer.push(el("line", { "class": "hjalp" }, lagerHjalp));

    lada.g = el("g", { "class": "lada" }, lagerLador);
    lada.bakkant = el("polygon", { "class": "bakkant" }, lada.g);
    // Fyra möjliga sidor. Bara de som syns får punkter, de andra töms.
    lada.sidor = {
      topp: el("polygon", { "class": "sida ljus" }, lada.g),
      botten: el("polygon", { "class": "sida mork" }, lada.g),
      vanster: el("polygon", { "class": "sida mork" }, lada.g),
      hoger: el("polygon", { "class": "sida mork" }, lada.g)
    };

    // Framsidan är en vanlig länk, så den går att tabba till och öppna med Enter
    var a = document.createElement("a");
    a.className = "yta";
    a.href = s.lank;
    a.setAttribute("aria-label", s.titel + ": " + s.knapp.replace("→", "").trim());
    var skarmRuta = document.createElement("div");
    skarmRuta.className = "yta-skarm";
    var kopia = s.skarm.cloneNode(true);                  // samma lilla animation som på kortet
    skarmRuta.appendChild(kopia);
    var titel = document.createElement("div");
    titel.className = "yta-titel";
    titel.title = s.titel;                                // hela titeln syns vid hovring även om den kapas
    var nr = document.createElement("i");
    nr.textContent = s.nummer.split("·")[0].trim();
    titel.appendChild(nr);
    titel.appendChild(document.createTextNode(s.titel));
    a.appendChild(skarmRuta);
    a.appendChild(titel);
    ytorLager.appendChild(a);
    lada.yta = a;
    lada.skarmRuta = skarmRuta;
    lada.kopia = kopia;
    return lada;
  });

  /* --- 4. Uppställningen: placera framsidorna efter skärmbredden --- */
  var mobil = window.matchMedia("(max-width: 700px)");
  var U, skala = 1;                                       // U = aktuell uppställning
  var fp = { x: 0, y: 0 }, fpMal = { x: 0, y: 0 };        // var FP är nu, och vart den är på väg

  function placera() {
    var nyU = mobil.matches ? UPPSTALLNING.hog : UPPSTALLNING.bred;
    if (nyU !== U) {
      U = nyU;
      DJUP = mobil.matches ? 0.28 : 0.36;                   // på smal skärm står lådorna tätare, då blir de grundare
      svg.setAttribute("viewBox", "0 0 " + U.B + " " + U.H);
      fp.x = fpMal.x = U.fp.x; fp.y = fpMal.y = U.fp.y;
      // Lägg lådornas länkar i läsordning i sidan, så att Tab går uppifrån och ned i stället för i hoppande ordning
      U.ordning.forEach(function (n) { ytorLager.appendChild(lador[n].yta); });
      lador.forEach(function (l, i) {
        var r = U.lador[i];
        l.r = r;
        // Framsidan placeras i procent, så den följer med när scenen ändrar storlek
        l.yta.style.left = (r[0] / U.B * 100) + "%";
        l.yta.style.top = (r[1] / U.H * 100) + "%";
        l.yta.style.width = ((r[2] - r[0]) / U.B * 100) + "%";
        l.yta.style.height = ((r[3] - r[1]) / U.H * 100) + "%";
      });
    }
    skala = scen.clientWidth / U.B;                        // pixlar per scen-enhet
    // Krymp minisärmen så att den fyller rutan (den är ritad i 300 x 190)
    // Först läser vi alla mått, sedan skriver vi alla ändringar. Blandas de räknar webbläsaren om sidan för varje låda.
    var skalor = lador.map(function (l) {
      return Math.max(l.skarmRuta.clientWidth / 300, l.skarmRuta.clientHeight / 190);
    });
    lador.forEach(function (l, i) { l.kopia.style.transform = "scale(" + skalor[i].toFixed(3) + ")"; });
    rita(performance.now());
  }

  /* --- 5. Rita en bild: räkna ut sidor och linjer mot FP --- */
  var startTid = null;                                    // när lådorna började "växa ut"
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mjuk(t) { t = Math.max(0, Math.min(1, t)); return 1 - Math.pow(1 - t, 3); }
  function punkter(lista) { return lista.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "); }

  function rita(nu) {
    var t = nu / 1000;
    // Horisont och FP
    horisont.setAttribute("x1", 0); horisont.setAttribute("x2", U.B);
    horisont.setAttribute("y1", fp.y); horisont.setAttribute("y2", fp.y);
    horisontText.setAttribute("x", fp.x + 22); horisontText.setAttribute("y", fp.y + 16);
    fpPrick.setAttribute("cx", fp.x); fpPrick.setAttribute("cy", fp.y);
    fpText.setAttribute("x", fp.x + 9); fpText.setAttribute("y", fp.y - 9);

    lador.forEach(function (l, i) {
      // Lådorna gungar lite upp och ner och glider lite åt motsatt håll mot FP (parallax)
      var dy = lugn ? 0 : Math.sin(t * 0.9 + l.fas) * 5;
      var dx = -(fp.x - U.fp.x) * 0.05;
      dy += -(fp.y - U.fp.y) * 0.05;
      var x0 = l.r[0] + dx, y0 = l.r[1] + dy, x1 = l.r[2] + dx, y1 = l.r[3] + dy;

      // Djupet växer fram första gången scenen syns
      var k = (lugn || startTid === null) ? DJUP : DJUP * mjuk((nu - startTid) / 1100 - i * 0.09);
      if (startTid === null && !lugn) k = 0;

      var fram = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];      // uppe-vänster, uppe-höger, nere-höger, nere-vänster
      var bak = fram.map(function (p) { return [lerp(p[0], fp.x, k), lerp(p[1], fp.y, k)]; });

      // Röda hjälplinjer från varje hörn ända in till FP
      fram.forEach(function (p, h) {
        var L = l.linjer[h];
        L.setAttribute("x1", p[0].toFixed(1)); L.setAttribute("y1", p[1].toFixed(1));
        L.setAttribute("x2", fp.x.toFixed(1)); L.setAttribute("y2", fp.y.toFixed(1));
      });

      // Vilka sidor syns? Det beror på var FP ligger jämfört med framsidan.
      var S = l.sidor;
      S.topp.setAttribute("points", fp.y < y0 ? punkter([fram[0], fram[1], bak[1], bak[0]]) : "");
      S.botten.setAttribute("points", fp.y > y1 ? punkter([fram[3], fram[2], bak[2], bak[3]]) : "");
      S.vanster.setAttribute("points", fp.x < x0 ? punkter([fram[0], fram[3], bak[3], bak[0]]) : "");
      S.hoger.setAttribute("points", fp.x > x1 ? punkter([fram[1], fram[2], bak[2], bak[1]]) : "");
      l.bakkant.setAttribute("points", punkter(bak));

      // Flytta HTML-framsidan lika mycket (omräknat till pixlar)
      l.yta.style.transform = "translate(" + (dx * skala).toFixed(2) + "px," + (dy * skala).toFixed(2) + "px)";
    });
  }

  /* --- 6. Markera och öppna --- */
  var siNummer = document.getElementById("si-nummer");
  var siTitel = document.getElementById("si-titel");
  var siText = document.getElementById("si-text");
  var siLank = document.getElementById("si-lank");
  var vald = -1;

  function valj(i) {
    vald = i;
    lador.forEach(function (l, j) {
      var arVald = j === i;
      l.g.classList.toggle("vald", arVald);
      l.g.classList.toggle("dampad", i >= 0 && !arVald);
      l.yta.classList.toggle("vald", arVald);
      l.yta.classList.toggle("dampad", i >= 0 && !arVald);
      l.linjer.forEach(function (L) { L.classList.toggle("tand", arVald); });   // den valda lådans linjer blir heldragna
    });
    if (i < 0 || !siTitel) return;
    var s = spel[i];
    siNummer.textContent = s.nummer;
    siTitel.textContent = s.titel;
    siText.textContent = s.text + (s.visar ? " " + s.visar : "");
    siLank.href = s.lank;
    siLank.textContent = s.knapp;
    siLank.hidden = false;
  }

  var senastPekare = "mouse";                             // "mouse", "touch" eller "pen"
  var valdVidTryck = -1;                                  // vilken låda som var vald när fingret tryckte
  lador.forEach(function (l, i) {
    // pointerdown kommer före focus, så här ser vi om lådan var vald redan innan trycket
    l.yta.addEventListener("pointerdown", function (e) { senastPekare = e.pointerType || "mouse"; valdVidTryck = vald; });
    l.yta.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") valj(i); });
    l.yta.addEventListener("focus", function () { valj(i); });
    // På mobilen finns ingen "håll över". Första trycket markerar, andra öppnar.
    l.yta.addEventListener("click", function (e) {
      if (senastPekare !== "mouse" && valdVidTryck !== i) { e.preventDefault(); valj(i); }
      senastPekare = "mouse";
    });
  });
  // Musen lämnar scenen: släck markeringen (rutan under behåller texten)
  scen.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") valj(-1); });

  /* --- 7. Musen flyttar FP lite, som om du flyttar huvudet --- */
  var musInne = false;
  scen.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    var r = scen.getBoundingClientRect();
    var mx = (e.clientX - r.left) / r.width - 0.5;         // -0,5 till 0,5
    var my = (e.clientY - r.top) / r.height - 0.5;
    fpMal.x = U.fp.x + mx * U.B * 0.14;
    fpMal.y = U.fp.y + my * U.H * 0.12;
    musInne = true;
  });
  scen.addEventListener("pointerleave", function () { musInne = false; });

  /* --- 8. Animationen: körs bara när scenen syns --- */
  var syns = false, senastRam = 0;
  function ram(nu) {
    if (!syns) return;
    if (startTid === null) startTid = nu;
    if (!musInne) {
      // Ingen mus: FP vandrar sakta i en liten cirkel, så att sidorna lever
      fpMal.x = U.fp.x + Math.sin(nu / 2600) * U.B * 0.035;
      fpMal.y = U.fp.y + Math.cos(nu / 3400) * U.H * 0.02;
    }
    // Glid mjukt mot målet. Beror på tiden, inte på antalet bildrutor, så det känns likadant på 60 och 120 Hz.
    var dt = Math.min(64, nu - (senastRam || nu)); senastRam = nu;
    var k = 1 - Math.pow(0.92, dt / 16.7);
    fp.x += (fpMal.x - fp.x) * k;
    fp.y += (fpMal.y - fp.y) * k;
    rita(nu);
    requestAnimationFrame(ram);
  }

  placera();
  if ("ResizeObserver" in window) new ResizeObserver(placera).observe(scen);
  else window.addEventListener("resize", placera);

  if (lugn) return;                                        // stilla bild för den som valt mindre rörelse
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (poster) {
      var forut = syns;
      syns = poster[0].isIntersecting;
      if (syns && !forut) { senastRam = 0; requestAnimationFrame(ram); }
    }).observe(scen);
  } else { syns = true; requestAnimationFrame(ram); }
})();
