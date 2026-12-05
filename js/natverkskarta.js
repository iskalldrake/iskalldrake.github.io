/* natverkskarta.js – "Vad jag kan" ritat som ett nätverk.
   Internet -> router -> switch -> sex datorer. Varje dator är en färdighet.
   Små paket (prickar) åker hela tiden i kablarna. Klicka på en dator
   så visas färdigheten i rutan bredvid.
   Allt ritas som SVG, så det blir skarpt i alla storlekar. */

(function () {
  "use strict";

  var P = window.PORTFOLJ || {};
  var svg = document.getElementById("karta");
  if (!svg) return;
  var NS = "http://www.w3.org/2000/svg";              // SVG-element måste skapas med det här "namnrummet"

  // Färdigheterna. Ändra texterna här.
  var noder = [
    { namn: "Felsökning", ikon: "🔧", ip: "10.0.0.11", text: "CompTIA:s sex steg: identifiera, teori, testa, plan, verifiera, dokumentera. Jag börjar alltid med att fråga vad som har ändrats.", bevis: "Helpdesk-simulatorn, Felsökningsäventyret", lank: "helpdesk/index.html" },
    { namn: "Nätverk", ikon: "🌐", ip: "10.0.0.12", text: "IP-adresser, subnät, DHCP, DNS, NAT, portar och brandvägg. ipconfig, ping, tracert och nslookup.", bevis: "Nätverkslabbet", lank: "natverkslabbet/index.html" },
    { namn: "Windows", ikon: "🪟", ip: "10.0.0.13", text: "PowerShell, tjänster, skrivarkö, Windows Update och Schemaläggaren. Skript som samlar systeminfo åt supporten.", bevis: "IT-verktygslådan, Terminal-dojon", lank: "terminal-dojon/index.html" },
    { namn: "Linux", ikon: "🐧", ip: "10.0.0.14", text: "Ubuntu är min vardagsdator. Terminal, apt, cron, rättigheter och NetworkManager.", bevis: "Terminal-dojon, Daglig sammanfattning", lank: "terminal-dojon/index.html" },
    { namn: "Active Directory", ikon: "🗂", ip: "10.0.0.15", text: "Användare, grupper, låsta konton, lösenordsbyten, GPO och NTFS- och delningsbehörigheter.", bevis: "AD-labbet", lank: "ad-labbet/index.html" },
    { namn: "Skript och AI", ikon: "⚙", ip: "10.0.0.16", text: "Python, JSON, CSV och API:er. Git varje dag mellan två datorer, och AI som arbetskamrat.", bevis: "Filsorteraren, LoL Replay, Promptmagikern", lank: "#projekt" }
  ];

  var Y_NOD = 385, X0 = 95, STEG = 162;              // var datorerna står
  function nodX(i) { return X0 + i * STEG; }

  // Hjälpfunktion: skapa ett SVG-element med egenskaper
  function el(typ, egenskaper, foralder) {
    var e = document.createElementNS(NS, typ);
    for (var k in egenskaper) e.setAttribute(k, egenskaper[k]);
    if (foralder) foralder.appendChild(e);
    return e;
  }

  // Vägen från internet ner till dator nummer i (raka vinklar, som riktiga kablar)
  function vag(i) { return "M500 62 V245 V300 H" + nodX(i) + " V350"; }

  /* --- Rita kablarna --- */
  var kablar = [];
  el("path", { d: "M500 62 V245", "class": "kabel" }, svg);
  noder.forEach(function (n, i) {
    kablar.push(el("path", { d: "M500 270 V300 H" + nodX(i) + " V350", "class": "kabel" }, svg));
  });

  /* --- Paketen ritas i ett eget lager, under lådorna --- */
  var paketLager = el("g", {}, svg);
  // Osynliga vägar som paketen följer, en per dator (de måste ligga i sidan för att kunna mätas)
  var vagar = noder.map(function (n, i) { return el("path", { d: vag(i), fill: "none", stroke: "none" }, svg); });

  /* --- Rita infrastrukturen: internet, router, switch --- */
  function infra(x, y, b, text, rund) {
    var g = el("g", { "class": "infra" }, svg);
    el("rect", { x: x - b / 2, y: y - 18, width: b, height: 36, rx: rund ? 18 : 6 }, g);
    var t = el("text", { x: x, y: y + 4 }, g);
    t.textContent = text;
  }
  infra(500, 44, 150, "☁ internet", true);
  infra(500, 150, 160, "router 10.0.0.1", false);
  infra(500, 255, 150, "switch", false);

  /* --- Rita datorerna (färdigheterna) --- */
  var nodEl = [];
  var namnEl = [];
  noder.forEach(function (n, i) {
    var x = nodX(i);
    var g = el("g", { "class": "nod", tabindex: "0", role: "button", "aria-label": n.namn }, svg);
    el("rect", { x: x - 72, y: Y_NOD - 35, width: 144, height: 78, rx: 8 }, g);
    el("circle", { cx: x + 60, cy: Y_NOD - 23, r: 3.5, "class": "led" }, g);
    var ikon = el("text", { x: x, y: Y_NOD - 6, "class": "ikon" }, g); ikon.textContent = n.ikon;
    var namn = el("text", { x: x, y: Y_NOD + 18 }, g); namn.textContent = n.namn; namnEl.push(namn);
    var ip = el("text", { x: x, y: Y_NOD + 34, "class": "ip" }, g); ip.textContent = n.ip;
    g.addEventListener("click", function () { valj(i, true); });
    g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); valj(i, true); } });
    nodEl.push(g);
  });

  /* Långa namn krymps så att de ryms i rutan (128 av 144 px). Mäts med ett osynligt canvas, så det funkar även när kartan är dold. */
  function passaNamn() {
    var c = document.createElement("canvas").getContext("2d");
    namnEl.forEach(function (t) {
      t.style.fontSize = "";
      var cs = getComputedStyle(t);
      c.font = cs.font;
      var b = c.measureText(t.textContent).width;
      if (b > 128) t.style.fontSize = Math.max(10, parseFloat(cs.fontSize) * 128 / b) + "px";
    });
  }
  passaNamn();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(passaNamn);   // igen när typsnittet är inladdat

  /* --- Knapparna för mobil ---
     Under 700 px döljs kartan (CSS) och de här sex knapparna visas i stället.
     De gör samma sak som datorerna i kartan: valj(i). */
  var knappRuta = document.getElementById("nod-knappar");
  var knappar = [];
  if (knappRuta) {
    noder.forEach(function (n, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.innerHTML = '<span class="ikon" aria-hidden="true">' + n.ikon + "</span><span>" + n.namn + "</span><small>" + n.ip + "</small>";
      b.addEventListener("click", function () { valj(i, true); });
      knappRuta.appendChild(b);
      knappar.push(b);
    });
  }

  /* --- Rutan bredvid --- */
  var info = document.getElementById("nod-info");
  var falt = {
    ip: document.getElementById("nod-ip"), namn: document.getElementById("nod-namn"),
    text: document.getElementById("nod-text"), bevis: document.getElementById("nod-bevis"), lank: document.getElementById("nod-lank")
  };
  var valdNr = -1, anvandarenHarKlickat = false;

  function valj(i, avAnvandaren) {
    if (avAnvandaren) {
      anvandarenHarKlickat = true;                    // då slutar den automatiska rundturen
      info.setAttribute("aria-live", "polite");       // skärmläsaren läser upp först när besökaren själv klickat
    }
    valdNr = i;
    var n = noder[i];
    nodEl.forEach(function (g, j) { g.classList.toggle("vald", j === i); g.setAttribute("aria-pressed", String(j === i)); });
    knappar.forEach(function (b, j) { b.classList.toggle("vald", j === i); b.setAttribute("aria-pressed", String(j === i)); });
    kablar.forEach(function (k, j) { k.classList.toggle("aktiv", j === i); });
    falt.ip.textContent = n.ip + " · ansluten";
    falt.namn.textContent = n.namn;
    falt.text.textContent = n.text;
    falt.bevis.textContent = "Visas i: " + n.bevis;
    falt.lank.href = n.lank;
    falt.lank.textContent = n.lank.charAt(0) === "#" ? "Se projekten →" : "Spela →";
    info.classList.remove("blink"); void info.offsetWidth; info.classList.add("blink");   // starta om blink-animationen
    for (var k = 0; k < 3; k++) setTimeout(function () { skickaPaket(i, false); }, k * 180);
  }

  /* --- Paketen --- */
  var aktiva = [];                                   // paket som åker just nu
  function skickaPaket(i, svar) {
    var bana = vagar[i];                             // den osynliga vägen till dator i
    var langd = bana.getTotalLength();
    var prick = el("circle", { r: 4.5, "class": "paket" + (svar ? " svar" : "") }, paketLager);
    aktiva.push({ bana: bana, langd: langd, prick: prick, start: performance.now(), tid: 1500 + Math.random() * 500, svar: svar });
  }

  var syns = false, senast = 0, rundtur = 0, pausad = false;
  function ram(nu) {
    if (!syns) return;                              // sparar ström när kartan inte syns
    // Ett nytt paket ungefär var 400:e millisekund
    if (nu - senast > 400) {
      senast = nu;
      skickaPaket(Math.floor(Math.random() * noder.length), Math.random() < .45);
    }
    // Rundtur: byt vald dator var 4,5 sekund tills någon klickar själv.
    // Står musen på kartan, eller är fokus där, väntar vi: man ska få läsa i lugn och ro.
    if (!anvandarenHarKlickat && !pausad && nu - rundtur > 4500) {
      rundtur = nu;
      valj((valdNr + 1) % noder.length, false);
    }
    aktiva = aktiva.filter(function (p) {
      var t = (nu - p.start) / p.tid;
      if (t >= 1) { p.prick.remove(); return false; }
      var avst = (p.svar ? 1 - t : t) * p.langd;    // svar åker uppåt
      var punkt = p.bana.getPointAtLength(avst);
      p.prick.setAttribute("cx", punkt.x);
      p.prick.setAttribute("cy", punkt.y);
      return true;
    });
    requestAnimationFrame(ram);
  }

  valj(0, false);

  // Pausa rundturen när användaren är vid kartan
  var natet = svg.closest(".natet");
  function pausa(pa) {
    if (pausad === pa) return;
    pausad = pa;
    if (!pa) rundtur = performance.now();          // börja om väntan, byt inte direkt
  }
  if (natet) {
    natet.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") pausa(true); });
    natet.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") pausa(natet.contains(document.activeElement)); });
    natet.addEventListener("focusin", function () { pausa(true); });
    natet.addEventListener("focusout", function (e) { if (!natet.contains(e.relatedTarget)) pausa(natet.matches(":hover")); });
  }

  if (P.lugn) return;                              // inga rörliga paket för den som valt mindre rörelse
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (poster) {
      var forut = syns;
      syns = poster[0].isIntersecting;
      if (syns && !forut) { rundtur = performance.now(); requestAnimationFrame(ram); }
    }).observe(svg);
  } else { syns = true; requestAnimationFrame(ram); }
})();
