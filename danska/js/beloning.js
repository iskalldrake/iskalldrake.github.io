/* ============================================================
   beloning.js – belöningen i Danska ord: RÖRELSE, inget ljud.

   index.html skickar händelser med meddela(...):
     da:svar  = du svarade (detail: ratt, lage, serie, slut, kort)
     da:niva  = du klarade en nivå (detail: niva)
   Den här filen lyssnar och ritar animationer. Den ändrar ALDRIG
   poäng, lådor eller sparad data. Den LÄSER bara hur många rätt du
   haft i dag, så att scenen ser likadan ut när du laddar om sidan.

   Scenen är NYHAVN: färgglada hus vid kanalen längst ner på sidan.
   Varje rätt svar tänder ett fönster, och en båt seglar förbi
   vid milstolpar (var 5:e rätt i rad) och när du klarar en nivå.
   ============================================================ */
(function () {
  // Vill datorn ha mindre rörelse? Då tänds saker direkt, utan att flyga runt.
  var lugn = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Hur många rätt har du haft i dag? Läses från appens dagbok (bara läsning).
  function rattIdag() {
    try {
      var f = JSON.parse(localStorage.getItem("danska-framsteg") || "{}");
      var d = new Date();
      var idag = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" +
                 String(d.getDate()).padStart(2, "0");
      return (f.historik && f.historik[idag] && f.historik[idag].ratt) || 0;
    } catch (e) { return 0; }
  }

  // Liten hjälpare: spela en animation om rörelse är tillåten
  function rora(el, bilder, inst) {
    if (lugn || !el.animate) return null;
    return el.animate(bilder, inst);
  }

  // Ett "milstolpe"-svar: var 5:e rätt i rad i Survivor eller Tidspress
  function milstolpe(d) { return d.ratt && d.serie > 0 && d.serie % 5 === 0; }

  // ==========================================================
  // NYHAVN: färgglada hus vid kanalen. Varje rätt svar tänder
  //    ett fönster. En båt glider förbi vid milstolpar och nivåer.
  // ==========================================================
  function nyhavn() {
    // Husen: färg och bredd. Gavlarna (taken) varierar för att det ska se levande ut.
    var HUSFARGER = [
      ["#d9893b", 92], ["#b8433a", 74], ["#2f5f8a", 88], ["#e8b941", 70], ["#4b8a7d", 96],
      ["#c96d5e", 78], ["#e2a23f", 86], ["#365e7e", 72], ["#b9473f", 90], ["#e9c25a", 76],
      ["#5b8d6f", 84], ["#d17a43", 80], ["#2f5f8a", 92], ["#c0504a", 74]
    ];
    // Två varv av husen, så att raden räcker även på breda skärmar
    var HUS = HUSFARGER.concat(HUSFARGER.slice(3), HUSFARGER.slice(0, 3));
    var NS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 -6 2320 176");
    // slice = fyll bredden, klipp hellre bort lite i kanterna på smala skärmar
    svg.setAttribute("preserveAspectRatio", "xMidYMax slice");   // fyll höjden, klipp bort husen i kanterna
    svg.setAttribute("aria-hidden", "true");

    function el(namn, attr) {
      var e = document.createElementNS(NS, namn);
      for (var k in attr) e.setAttribute(k, attr[k]);
      return e;
    }

    var x = 0, fonster = [];
    HUS.forEach(function (h, i) {
      var b = h[1], hojd = 78 + (i * 37) % 26, topp = 130 - hojd;
      var g = el("g", {});
      // Fasaden
      g.appendChild(el("rect", { x: x, y: topp, width: b, height: hojd, fill: h[0] }));
      // Gaveln: trappgavel (varannan) eller spetsig
      var mitt = x + b / 2;
      if (i % 2 === 0) {
        g.appendChild(el("path", { fill: h[0], d:
          "M" + (x + 8) + " " + topp + " v-10 h12 v-10 h12 v-10 h" + (b - 64) + " v10 h12 v10 h12 v10 z" }));
      } else {
        g.appendChild(el("path", { fill: "#3b2f2b", d:
          "M" + (x - 2) + " " + topp + " L" + mitt + " " + (topp - 26) + " L" + (x + b + 2) + " " + topp + " z" }));
      }
      // Fönstren: tre kolumner, tre våningar
      for (var rad = 0; rad < 3; rad++) {
        for (var kol = 0; kol < 3; kol++) {
          var fx = x + 12 + kol * ((b - 24 - 12) / 2), fy = topp + 12 + rad * 26;
          if (fy + 16 > 124) continue;
          var f = el("rect", { x: fx, y: fy, width: 12, height: 16, rx: 1.5, "class": "vindu" });
          g.appendChild(f);
          fonster.push(f);
        }
      }
      svg.appendChild(g);
      x += b;
    });
    // Kajen och vattnet
    svg.appendChild(el("rect", { x: 0, y: 128, width: 2320, height: 6, fill: "#5a5049" }));
    svg.appendChild(el("rect", { x: 0, y: 134, width: 2320, height: 36, "class": "vatten" }));
    var vag = "M0 146 q20 -5 40 0";
    for (var v = 0; v < 60; v++) vag += " t40 0";   // en vågig linje över hela bredden
    svg.appendChild(el("path", { "class": "vag", d: vag }));

    // Båten (en liten segelbåt med dansk vimpel)
    var bat = el("g", { "class": "bat" });
    bat.appendChild(el("path", { d: "M0 0 h56 l-8 12 h-40 z", fill: "#f4efe6", stroke: "#1f2a36", "stroke-width": "1.5" }));
    bat.appendChild(el("rect", { x: 26, y: -38, width: 2, height: 38, fill: "#1f2a36" }));
    bat.appendChild(el("path", { d: "M28 -36 L48 -6 H28 z", fill: "#f4efe6", stroke: "#1f2a36", "stroke-width": "1" }));
    bat.appendChild(el("path", { d: "M28 -38 l14 3 l-14 3 z", fill: "#c8102e" }));
    bat.setAttribute("transform", "translate(-80 132)");
    svg.appendChild(bat);

    var scen = document.createElement("div");
    scen.className = "nyhavn-scen";
    scen.appendChild(svg);
    document.body.appendChild(scen);

    // Blanda fönstren så att de tänds i en "slumpad" men fast ordning
    fonster.sort(function (a, b) {
      return (Number(a.getAttribute("x")) * 7 + Number(a.getAttribute("y")) * 13) % 31 -
             (Number(b.getAttribute("x")) * 7 + Number(b.getAttribute("y")) * 13) % 31;
    });
    var tanda = 0;
    function tandEtt(medRorelse) {
      // Alla fönster tända? Då börjar vi om, som en ny kväll.
      if (tanda >= fonster.length) { fonster.forEach(function (f) { f.classList.remove("tand"); }); tanda = 0; }
      var f = fonster[tanda++];
      f.classList.add("tand");
      if (medRorelse) rora(f, [{ opacity: .2 }, { opacity: 1 }], { duration: 500, easing: "ease-out" });
    }
    var start = rattIdag() % fonster.length;
    for (var i = 0; i < start; i++) tandEtt(false);

    var seglar = false;
    function segla() {
      if (seglar || lugn || !bat.animate) return;
      seglar = true;
      var a = bat.animate([
        { transform: "translate(500px, 132px) rotate(0deg)" },
        { transform: "translate(900px, 133px) rotate(-2deg)", offset: .3 },
        { transform: "translate(1400px, 131px) rotate(2deg)", offset: .65 },
        { transform: "translate(1850px, 132px) rotate(0deg)" }
      ], { duration: 7000, easing: "linear" });
      a.onfinish = function () { seglar = false; };
    }

    document.addEventListener("da:svar", function (e) {
      var d = e.detail;
      if (d.ratt) tandEtt(true);
      if (milstolpe(d)) segla();
      // Vimpel på kortet: en liten röd flagga som hoppar upp vid rätt svar
      if (d.ratt && d.kort) vimpel(d.kort);
    });
    document.addEventListener("da:niva", function () {
      fonster.forEach(function (f) { f.classList.add("tand"); });
      tanda = fonster.length;
      segla();
    });
  }

  function vimpel(kort) {
    var v = document.createElement("span");
    v.className = "vimpel";
    v.setAttribute("aria-hidden", "true");
    kort.appendChild(v);
    var a = rora(v, [
      { transform: "translateY(10px) scale(.6)", opacity: 0 },
      { transform: "translateY(-4px) scale(1)", opacity: 1, offset: .35 },
      { transform: "translateY(-4px) scale(1)", opacity: 1, offset: .75 },
      { transform: "translateY(-14px) scale(1)", opacity: 0 }
    ], { duration: 1100, easing: "ease-out", fill: "forwards" });
    if (a) a.onfinish = function () { v.remove(); }; else setTimeout(function () { v.remove(); }, 900);
  }

  function start() { nyhavn(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
