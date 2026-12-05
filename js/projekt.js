/* projekt.js – "Alla projekt" (modul 03) som en serverhall i 3D.
   Läser korten i .kort-rutnat i index.html (de är "databasen") och ritar
   ett serverskåp per projekt. Utan JavaScript syns de vanliga korten, så inget försvinner.

   - de sex korten med data-utvald="1".."6" står i främre raden
   - resten "reser sig ur golvet" när man trycker på knappen
   - filtret fungerar som förut (Spelbara, IT-support, Python ...)

   Nytt projekt? Lägg till ett <article class="kort"> i index.html, så får det ett skåp automatiskt. */

(function () {
  "use strict";

  var P = window.PORTFOLJ || {};
  var lugn = !!P.lugn;
  var sektion = document.getElementById("projekt");
  var vy = document.getElementById("projekt-vy");
  if (!sektion || !vy) return;

  /* ---------- 1. Läs projekten från korten ---------- */
  var kort = Array.prototype.slice.call(sektion.querySelectorAll(".kort-rutnat .kort"));
  if (!kort.length) {                                 // inga projekt: göm filterknapparna också
    var tomtFilter = sektion.querySelector(".filter");
    if (tomtFilter) tomtFilter.style.display = "none";
    return;
  }

  // Färg och namn för varje område. Grönt och gult används INTE här: de betyder klar/pågår (lampan på taket)
  var OMRADEN = {
    it: { namn: "IT-support", farg: "#3fe6ff" },
    python: { namn: "Python", farg: "#a98bff" },
    webb: { namn: "Webb", farg: "#ff6ad5" },
    data: { namn: "Kartor och data", farg: "#4d8dff" },
    spel: { namn: "Spel och LoL", farg: "#ff7a59" }
  };
  var ORDNING = ["it", "python", "webb", "data", "spel"];   // vilket område som "vinner" om ett projekt har flera
  var FILTER = [
    { id: "alla", namn: "Alla" }, { id: "spela", namn: "Spelbara" }, { id: "it", namn: "IT-support" },
    { id: "python", namn: "Python" }, { id: "webb", namn: "Webb" }, { id: "data", namn: "Kartor och data" },
    { id: "spel", namn: "Spel och LoL" },
    // Status: klara eller inte. Har egen färg (grön/gul) som lampan på taket
    { id: "klar", namn: "Klara", farg: "#4dffa6", status: true }, { id: "pagar", namn: "Pågår", farg: "#ffc85a", status: true }
  ];

  function text(el, sel) { var e = el.querySelector(sel); return e ? e.textContent.trim() : ""; }

  var projekt = kort.map(function (k) {
    var typer = (k.dataset.typ || "").split(" ").filter(Boolean);
    var omrade = ORDNING.filter(function (o) { return typer.indexOf(o) >= 0; })[0] || "webb";
    var status = k.querySelector(".status");
    var lank = k.querySelector(".spela-lank");
    var nr = text(k, ".nummer");
    return {
      nr: nr,
      titel: text(k, "h3"),
      besk: text(k, ".besk"),
      lart: text(k, ".rontgen").replace(/^Lärde mig:\s*/, ""),
      taggar: text(k, ".taggar"),
      status: status ? status.textContent.trim() : "",
      klar: !!(status && status.classList.contains("klar")),
      lank: lank ? lank.getAttribute("href") : null,
      typer: typer,
      omrade: omrade,
      farg: OMRADEN[omrade].farg,
      utvald: parseInt(k.dataset.utvald, 10) || 0
    };
  });
  var utvalda = projekt.filter(function (p) { return p.utvald; }).sort(function (a, b) { return a.utvald - b.utvald; });
  var resten = projekt.filter(function (p) { return !p.utvald; });

  function matchar(p, f) {
    if (f === "klar") return p.klar;                       // bara klara projekt
    if (f === "pagar") return !p.klar;                     // bara de som pågår / testas
    return f === "alla" || p.typer.indexOf(f) >= 0;
  }

  /* Små hjälpfunktioner för att skapa element */
  function skapa(tagg, klass, innehall) {
    var e = document.createElement(tagg);
    if (klass) e.className = klass;
    if (innehall != null) e.textContent = innehall;
    return e;
  }
  var NS = "http://www.w3.org/2000/svg";
  function svgEl(typ, eg, foralder) {
    var e = document.createElementNS(NS, typ);
    for (var k in eg) e.setAttribute(k, eg[k]);
    if (foralder) foralder.appendChild(e);
    return e;
  }

  // Knappen som visar resten. Skickar tillbaka en funktion som öppnar.
  function merKnapp(stangdText, oppenText, nar) {
    var b = skapa("button", "knapp pv-mer", stangdText);
    b.type = "button";
    b.setAttribute("aria-expanded", "false");
    var oppen = false;
    function satt(v) {
      oppen = v;
      b.textContent = v ? oppenText : stangdText;
      b.setAttribute("aria-expanded", String(v));
      nar(v);
    }
    b.addEventListener("click", function () { satt(!oppen); });
    return { el: b, oppna: function () { if (!oppen) satt(true); } };
  }

  // Filterknappar. stil = extra klass, varje knapp får en färg i --f.
  function filterRad(klass, nar) {
    var rad = skapa("div", "pv-filter " + klass);
    rad.setAttribute("role", "group");
    rad.setAttribute("aria-label", "Filtrera projekt");
    FILTER.forEach(function (f, i) {
      var b = skapa("button", (i === 0 ? "vald" : "") + (f.status ? " pv-status" : ""));
      b.type = "button";
      b.dataset.f = f.id;
      b.setAttribute("aria-pressed", String(i === 0));
      b.style.setProperty("--f", f.farg || (OMRADEN[f.id] ? OMRADEN[f.id].farg : (f.id === "spela" ? "#ffffff" : "#8fb3bd")));
      b.appendChild(skapa("span", "pv-uttag"));
      b.appendChild(skapa("span", "pv-fnamn", f.namn));
      b.addEventListener("click", function () {
        rad.querySelectorAll("button").forEach(function (x) { x.classList.toggle("vald", x === b); x.setAttribute("aria-pressed", String(x === b)); });
        nar(f.id);
      });
      rad.appendChild(b);
    });
    return rad;
  }

  // Rutan bredvid hallen som visar det valda projektet
  function fyllDetaljer(ruta, p) {
    ruta.querySelector(".pd-nr").textContent = p.nr + " · " + OMRADEN[p.omrade].namn.toUpperCase();
    ruta.querySelector(".pd-titel").textContent = p.titel;
    ruta.querySelector(".pd-besk").textContent = p.besk;
    ruta.querySelector(".pd-lart").textContent = p.lart;
    ruta.querySelector(".pd-taggar").textContent = p.taggar;
    var st = ruta.querySelector(".pd-status");
    st.textContent = p.status;
    st.className = "pd-status status " + (p.klar ? "klar" : "pagar");
    var a = ruta.querySelector(".pd-spela");
    a.hidden = !p.lank;
    if (p.lank) a.href = p.lank;
  }
  function detaljRuta(klass) {
    var r = skapa("div", "pd " + klass);
    r.innerHTML =
      '<p class="pd-prompt" aria-hidden="true"></p>' +
      '<p class="pd-nr"></p><h3 class="pd-titel"></h3><p class="pd-besk" id="pd-besk"></p>' +
      '<p class="pd-lart-rad"><b>Lärde mig:</b> <span class="pd-lart"></span></p>' +
      '<p class="pd-taggar"></p>' +
      '<div class="pd-fot"><p class="pd-status status"></p><a class="knapp knapp-fylld knapp-liten pd-spela" href="#">Spela →</a></div>' +
      // Förra/Nästa syns bara på mobil och surfplatta (CSS), där skåpen är små att trycka på
      '<div class="pd-bladdra"><button type="button" data-steg="-1">← Förra</button><button type="button" data-steg="1">Nästa →</button></div>';
    return r;
  }

  /* ============================================================
     SERVERHALLEN I 3D (isometrisk ritning)
     Isometrisk = inga flyktpunkter alls: alla linjer åt samma håll är parallella,
     och de går i 30 grader. Varje projekt är ett serverskåp på golvet.
     De utvalda står i främre raden. Resten reser sig ur golvet när du tänder hallen.
     ============================================================ */
  function byggHall() {
    var T = 40;                                            // en golvruta = 40 enheter
    var COS = 0.866, SIN = 0.5;                           // cos 30° och sin 30°
    function iso(x, y, z) { return [(x - y) * COS * T, (x + y) * SIN * T - z * T]; }
    function pkt(lista) { return lista.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" "); }

    var KOL = 7, AVST = 1.3, RADAVST = 2.3;               // skåp per rad, avstånd mellan skåp och mellan rader
    var raderBak = Math.ceil(resten.length / KOL);
    var platser = [];                                      // { p, x, y, h, utvald }
    resten.forEach(function (p, i) {
      platser.push({ p: p, x: (i % KOL) * AVST, y: Math.floor(i / KOL) * RADAVST, h: 1.9, utvald: false });
    });
    var framY = raderBak * RADAVST + 0.6;                  // främre raden, lite extra gång framför
    var forskj = (KOL - utvalda.length) * AVST / 2;
    utvalda.forEach(function (p, i) {
      platser.push({ p: p, x: forskj + i * AVST, y: framY, h: 2.5, utvald: true });
    });
    var B = (KOL - 1) * AVST + 1, D = framY + 1;          // golvets storlek

    var omslag = skapa("div", "hall-omslag");
    var rull = skapa("div", "hall-rull");                  // på mobilen kan man dra hallen i sidled
    var scenEl = skapa("div", "hall-scen");
    var svg = svgEl("svg", { "class": "hall-svg", role: "group", "aria-label": "Serverhallen: ett skåp per projekt" });
    scenEl.appendChild(svg);
    var tips = skapa("div", "hall-tips");
    tips.hidden = true;
    scenEl.appendChild(tips);
    rull.appendChild(scenEl);
    omslag.appendChild(rull);
    var konsol = detaljRuta("hall-konsol");
    omslag.appendChild(konsol);

    // Golvet: rutnät + en lysande list framför varje rad
    var golv = svgEl("g", { "class": "golv", "aria-hidden": "true" }, svg);
    svgEl("polygon", { points: pkt([iso(-0.6, -0.6, 0), iso(B + 0.6, -0.6, 0), iso(B + 0.6, D + 0.8, 0), iso(-0.6, D + 0.8, 0)]), "class": "golv-yta" }, golv);
    for (var gx = 0; gx <= Math.ceil(B); gx++) { var a1 = iso(gx, -0.6, 0), a2 = iso(gx, D + 0.8, 0); svgEl("line", { x1: a1[0], y1: a1[1], x2: a2[0], y2: a2[1], "class": "golv-linje" }, golv); }
    for (var gy = 0; gy <= Math.ceil(D); gy++) { var b1 = iso(-0.6, gy, 0), b2 = iso(B + 0.6, gy, 0); svgEl("line", { x1: b1[0], y1: b1[1], x2: b2[0], y2: b2[1], "class": "golv-linje" }, golv); }
    for (var r = 0; r <= raderBak; r++) {
      var ly = r < raderBak ? r * RADAVST + 1.35 : framY + 1.35;
      var l1 = iso(-0.3, ly, 0), l2 = iso(B + 0.3, ly, 0);
      svgEl("line", { x1: l1[0], y1: l1[1], x2: l2[0], y2: l2[1], "class": "golv-list" + (r === raderBak ? " fram" : "") }, golv);
    }
    // Skylt på golvet framför de utvalda (texten ligger platt på golvet)
    var skyltP = iso(forskj - 0.1, framY + 1.75, 0);
    var skylt = svgEl("text", { "class": "golv-text", transform: "matrix(" + COS + "," + SIN + ",-" + COS + "," + SIN + "," + skyltP[0] + "," + skyltP[1] + ")" }, golv);
    skylt.textContent = "RAD 1 · UTVALDA";
    var spokText = iso(0, -0.2, 0);
    var spok = svgEl("text", { "class": "golv-text spok-text", transform: "matrix(" + COS + "," + SIN + ",-" + COS + "," + SIN + "," + spokText[0] + "," + spokText[1] + ")" }, golv);
    spok.textContent = resten.length + " SERVRAR TILL · SLÄCKTA";

    // Rita skåpen bakifrån och framåt, så att de främre hamnar överst (målarens metod)
    platser.sort(function (a, b) { return (a.x + a.y) - (b.x + b.y); });
    var skap = platser.map(function (s, i) {
      var x0 = s.x, y0 = s.y, h = s.h;
      var yttre = svgEl("g", { "class": "skap-plats" + (s.utvald ? " utvald" : " bak") }, svg);
      // Fotavtrycket syns även när skåpet är släckt
      svgEl("polygon", { points: pkt([iso(x0, y0, 0), iso(x0 + 1, y0, 0), iso(x0 + 1, y0 + 1, 0), iso(x0, y0 + 1, 0)]), "class": "fotavtryck" }, yttre);
      // Har projektet en spelbar sida är skåpet en riktig länk (Ctrl+klick och Enter fungerar). Annars en vald-bar grupp.
      var g = s.p.lank
        ? svgEl("a", { "class": "skap", href: s.p.lank, "aria-label": s.p.nr + " " + s.p.titel + " (öppnar spelet)", "aria-describedby": "pd-besk" }, yttre)
        // Utan länk är skåpet en av/på-knapp: Enter eller mellanslag fäster det (aria-pressed = fäst)
        : svgEl("g", { "class": "skap", tabindex: "0", role: "button", "aria-pressed": "false", "aria-label": s.p.nr + " " + s.p.titel, "aria-describedby": "pd-besk" }, yttre);
      g.style.setProperty("--f", s.p.farg);
      // Tre synliga sidor: toppen, framsidan (mot dig, vänster) och kortsidan (höger)
      svgEl("polygon", { points: pkt([iso(x0, y0, h), iso(x0 + 1, y0, h), iso(x0 + 1, y0 + 1, h), iso(x0, y0 + 1, h)]), "class": "topp" }, g);
      svgEl("polygon", { points: pkt([iso(x0, y0 + 1, 0), iso(x0 + 1, y0 + 1, 0), iso(x0 + 1, y0 + 1, h), iso(x0, y0 + 1, h)]), "class": "front" }, g);
      svgEl("polygon", { points: pkt([iso(x0 + 1, y0, 0), iso(x0 + 1, y0 + 1, 0), iso(x0 + 1, y0 + 1, h), iso(x0 + 1, y0, h)]), "class": "sidan" }, g);
      // Färgad list i toppen = projektets område
      svgEl("polygon", { points: pkt([iso(x0, y0 + 1, h), iso(x0 + 1, y0 + 1, h), iso(x0 + 1, y0 + 1, h - 0.12), iso(x0, y0 + 1, h - 0.12)]), "class": "list" }, g);
      // Statuslampan på taket: grön = klar, gul som blinkar = pågår/testas.
      // En cirkel på ett isometriskt golv blir en ellips (bredare än hög).
      var mitt = iso(x0 + 0.5, y0 + 0.5, h);
      var lampa = svgEl("g", { "class": "fyr " + (s.p.klar ? "klar" : "pagar") }, g);
      svgEl("ellipse", { cx: mitt[0].toFixed(1), cy: mitt[1].toFixed(1), rx: 9, ry: 5.2, "class": "fyr-fot" }, lampa);
      svgEl("ellipse", { cx: mitt[0].toFixed(1), cy: (mitt[1] - 1).toFixed(1), rx: 13, ry: 7.5, "class": "fyr-sken" }, lampa);
      svgEl("path", { d: "M" + (mitt[0] - 6).toFixed(1) + "," + mitt[1].toFixed(1) + " a6,6 0 0 1 12,0 z", "class": "fyr-kupa" }, lampa);
      // Servrar i skåpet: streck över framsidan, och lampor
      var antal = s.utvald ? 6 : 4;
      for (var n = 0; n < antal; n++) {
        var v = h - 0.45 - n * ((h - 0.7) / antal);
        var p1 = iso(x0 + 0.1, y0 + 1, v), p2 = iso(x0 + 0.9, y0 + 1, v);
        svgEl("line", { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], "class": "fack" }, g);
        var led = svgEl("polygon", { points: pkt([iso(x0 + 0.72, y0 + 1, v + 0.09), iso(x0 + 0.8, y0 + 1, v + 0.09), iso(x0 + 0.8, y0 + 1, v + 0.15), iso(x0 + 0.72, y0 + 1, v + 0.15)]), "class": "led " + (n === 0 ? (s.p.klar ? "klar" : "pagar") : "aktiv") }, g);
        if (n > 0) { led.style.animationDuration = (0.5 + Math.random() * 1.6).toFixed(2) + "s"; led.style.animationDelay = (-Math.random() * 2).toFixed(2) + "s"; }
      }
      // Projektets nummer, skrivet på framsidan (snett, som om det satt på plåten)
      var np = iso(x0 + 0.12, y0 + 1, h - 0.22);
      var nr = svgEl("text", { "class": "skap-nr", transform: "matrix(" + COS + "," + SIN + ",0,1," + np[0].toFixed(1) + "," + np[1].toFixed(1) + ")" }, g);
      nr.textContent = s.p.nr;
      s.g = g; s.yttre = yttre;
      s.topp = iso(x0 + 0.5, y0 + 0.5, h);
      if (!s.utvald) yttre.style.setProperty("--d", (0.03 * (i % 12)).toFixed(2) + "s");
      // Hovring väljer skåpet direkt, men bara om inget skåp är fäst (se "fast" nedan)
      g.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse" && !fast) valj(s); });
      // Tangentbordsfokus släpper det fästa skåpet och följer med. Fokus från ett musklick gör det inte
      // (annars skulle ett klick på det fästa skåpet först släppa och sedan fästa det igen).
      g.addEventListener("focus", function () { if (g.matches(":focus-visible")) fast = null; valj(s); });
      g.addEventListener("keydown", function (e) {
        if (s.p.lank || (e.key !== "Enter" && e.key !== " ")) return;   // skåp med länk sköter Enter själva
        e.preventDefault();
        fast = fast === s ? null : s;
        valj(s);
      });
      g.addEventListener("click", function (e) {
        fast = fast === s ? null : s;                      // klick = fäst. Klick igen på samma skåp = släpp. Annars tills man klickar på ett annat eller scrollar bort
        valj(s);
        // Ett vanligt musklick/tryck markerar bara skåpet (spelknappen i rutan öppnar spelet, så som förut).
        // Enter (e.detail === 0) och Ctrl/Cmd/Shift-klick får följa länken.
        if (s.p.lank && e.detail !== 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) e.preventDefault();
      });
      return s;
    });

    // viewBox som rymmer allt (räknas ut från hörnen)
    var hornen = [iso(-0.6, -0.6, 0), iso(B + 0.6, -0.6, 3), iso(B + 0.6, D + 0.8, 0), iso(-0.6, D + 0.8, 0), iso(-0.6, -0.6, 3)];
    var minX = Math.min.apply(null, hornen.map(function (q) { return q[0]; })) - 10;
    var maxX = Math.max.apply(null, hornen.map(function (q) { return q[0]; })) + 10;
    var minY = Math.min.apply(null, hornen.map(function (q) { return q[1]; })) - 10;
    var maxY = Math.max.apply(null, hornen.map(function (q) { return q[1]; })) + 10;
    svg.setAttribute("viewBox", minX.toFixed(0) + " " + minY.toFixed(0) + " " + (maxX - minX).toFixed(0) + " " + (maxY - minY).toFixed(0));
    scenEl.style.aspectRatio = (maxX - minX).toFixed(0) + " / " + (maxY - minY).toFixed(0);

    var vald = null;
    var fast = null;                                       // det skåp man klickat på (fäst): hovring byter inte bort det
    // Skåp utan länk visar för skärmläsare om de är fästa (aria-pressed)
    function markeraFast() {
      skap.forEach(function (x) { if (!x.p.lank) x.g.setAttribute("aria-pressed", String(x === fast)); });
    }
    function valj(s) {
      vald = s;
      markeraFast();
      skap.forEach(function (x) { x.g.classList.toggle("vald", x === s); });
      fyllDetaljer(konsol, s.p);
      konsol.querySelector(".pd-prompt").textContent = "rad " + (s.utvald ? "1" : "2") + " · srv-" + s.p.nr;
      // Lappen med namnet hamnar ovanför skåpet
      tips.textContent = s.p.titel + (s.p.klar ? "  ● klar" : "  ● " + (s.p.status || "pågår").toLowerCase());
      tips.classList.toggle("pagar", !s.p.klar);
      tips.style.top = ((s.topp[1] - minY) / (maxY - minY) * 100) + "%";
      tips.hidden = false;
      // Lappen får aldrig hamna utanför hallen: håll den inom kanterna och låt pilen peka på skåpet
      var bredd = tips.offsetParent ? tips.offsetParent.clientWidth : 0;
      var x = (s.topp[0] - minX) / (maxX - minX) * bredd;
      var halv = tips.offsetWidth / 2;
      var nx = bredd > 0 ? Math.max(halv, Math.min(bredd - halv, x)) : x;
      tips.style.left = nx + "px";
      tips.style.setProperty("--pil", (x - nx) + "px");
    }
    scenEl.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") tips.hidden = true; });

    // Förra/Nästa: bläddrar bland de skåp som är tända, i samma ordning som de står i listan.
    // Först de sex utvalda (1-6), sedan resten i nummerordning om hallen är tänd.
    function bladderLista() {
      var lista = skap.filter(function (x) { return x.utvald; }).sort(function (a, b) { return a.p.utvald - b.p.utvald; });
      if (omslag.classList.contains("allt-tant")) {
        lista = lista.concat(skap.filter(function (x) { return !x.utvald; }).sort(function (a, b) { return parseInt(a.p.nr, 10) - parseInt(b.p.nr, 10); }));
      }
      var tanda = lista.filter(function (x) { return !x.g.classList.contains("slackt"); });
      return tanda.length ? tanda : lista;
    }
    konsol.querySelector(".pd-bladdra").addEventListener("click", function (e) {
      var knapp = e.target.closest("button");
      if (!knapp) return;
      var lista = bladderLista();
      var nu = lista.indexOf(vald);
      var nasta = (nu + parseInt(knapp.dataset.steg, 10) + lista.length) % lista.length;   // runt, som en karusell
      fast = lista[nasta];                                 // Förra/Nästa fäster också, så hovring inte rubbar valet
      valj(lista[nasta]);
    });

    // Scrollar man bort från hallen släpps det fästa skåpet, så hovring fungerar som vanligt när man kommer tillbaka
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (poster) { if (!poster[0].isIntersecting) { fast = null; markeraFast(); } }).observe(omslag);
    }

    // Valt filter hamnar i adressen (?filter=it), så att man kan dela eller ladda om med samma filter
    function urlFilter(f) {
      try {
        var u = new URL(location.href);
        if (f === "alla") u.searchParams.delete("filter"); else u.searchParams.set("filter", f);
        history.replaceState(null, "", u);
      } catch (e) { /* t.ex. när sidan öppnas som fil: hoppa över */ }
    }
    var filterEl = filterRad("hall-filter", function (f) {
      urlFilter(f);
      if (f !== "alla") mer.oppna();
      skap.forEach(function (s) { s.g.classList.toggle("slackt", !matchar(s.p, f)); });
    });
    var mer = merKnapp("💡 Tänd resten av hallen · " + resten.length + " servrar till", "Släck resten av hallen", function (oppen) {
      omslag.classList.toggle("allt-tant", oppen);
    });

    // Förklaring: vad färgerna betyder (svar på "finns det någon logik?")
    var antalKlara = projekt.filter(function (p) { return p.klar; }).length;
    var forkl = skapa("p", "hall-forklaring");
    forkl.innerHTML = '<span><i class="fk-remsa"></i>Färgremsan = typ av projekt, samma färg som i filtret</span>' +
      '<span><i class="fk-lampa klar"></i>Grön lampa på taket = klart (' + antalKlara + ')</span>' +
      '<span><i class="fk-lampa pagar"></i>Gul blinkande = pågår eller testas (' + (projekt.length - antalKlara) + ')</span>';
    vy.appendChild(filterEl);
    vy.appendChild(forkl);
    vy.appendChild(omslag);
    vy.appendChild(mer.el);
    valj(skap.filter(function (s) { return s.utvald && s.p.utvald === 1; })[0]);
    tips.hidden = true;
    // Kom man hit med ?filter=it i adressen? Välj då det filtret direkt.
    var onskat = (new URLSearchParams(location.search).get("filter") || "").replace(/[^a-z]/g, "");
    var onskadKnapp = onskat && onskat !== "alla" && filterEl.querySelector('button[data-f="' + onskat + '"]');
    if (onskadKnapp) onskadKnapp.click();
  }

  /* ---------- Starta ---------- */
  sektion.classList.add("projekt-pa");                    // döljer de vanliga korten och filtret
  vy.hidden = false;
  vy.className = "projekt-vy pv-hall";
  byggHall();
})();
