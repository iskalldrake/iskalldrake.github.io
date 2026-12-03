/* portfolj.js – det lilla som behöver JavaScript på portföljen.
   1. Designväljaren (✦): A Driftcentralen eller B Museet
   2. Dagar sedan första commit     3. Terminalen som skriver själv (A)
   4. Ficklampan i Museet (B)       5. A+-mätarnas text
   6. Filtret för projekten         7. Mjuk intoning när man scrollar
   Sidan fungerar även utan JavaScript, då syns bara allt direkt. */

(function () {
  "use strict";   // strikt läge: JavaScript säger till om vissa slarvfel

  var html = document.documentElement;
  // Användaren har bett datorn om mindre rörelse? Då hoppar vi över animationer.
  var lugn = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 1. Designväljaren ---------- */
  var knapp = document.querySelector(".design-knapp");
  var ruta = document.getElementById("designval");

  function visaValdDesign() {
    var nu = html.getAttribute("data-design");
    ruta.querySelectorAll("button").forEach(function (b) {
      b.setAttribute("aria-current", b.dataset.val === nu ? "true" : "false");
    });
  }

  function oppna(ja) {
    ruta.hidden = !ja;
    knapp.setAttribute("aria-expanded", ja ? "true" : "false");
    if (ja) visaValdDesign();
  }

  knapp.addEventListener("click", function (e) {
    e.stopPropagation();          // så att klicket inte stänger rutan direkt igen
    oppna(ruta.hidden);
  });

  ruta.addEventListener("click", function (e) {
    var val = e.target.closest("button");
    if (!val) return;
    html.setAttribute("data-design", val.dataset.val);
    try { localStorage.setItem("portfolj-design", val.dataset.val); } catch (fel) { /* inget sparande, gör inget */ }
    oppna(false);
    startaDesign();               // starta det som just den designen behöver
  });

  // Klick utanför rutan eller Esc stänger den
  document.addEventListener("click", function (e) { if (!ruta.hidden && !ruta.contains(e.target)) oppna(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") oppna(false); });

  /* ---------- 2. Dagar sedan första commit (12 oktober 2026) ---------- */
  var forsta = new Date(2026, 9, 12);          // månader räknas från 0, så 9 = oktober
  var dagar = Math.max(0, Math.floor((Date.now() - forsta.getTime()) / 86400000));
  document.querySelectorAll("#dagar, .dagar-kopia").forEach(function (el) { el.textContent = dagar; });

  /* ---------- 3. Terminalen som skriver själv (Driftcentralen) ---------- */
  var terminal = document.getElementById("terminal-text");
  var terminalStartad = false;
  var rader = [
    { prompt: "PS> ", text: "whoami" },
    { svar: "hannes · blivande it-supporttekniker" },
    { svar: "" },
    { prompt: "PS> ", text: "Get-Status" },
    { svar: "A+ Core 1 ....... pluggar" },
    { svar: "Windows 11 ...... varje dag" },
    { svar: "Ubuntu .......... varje dag" },
    { svar: "Projekt ......... 25+ byggda" },
    { svar: "Dagar i drift ... " + dagar },
    { svar: "" },
    { prompt: "PS> ", text: "Test-Connection arbetsgivare" },
    { svar: "Svar från dig: hör av dig, jag är redo." }
  ];

  function skrivTerminal() {
    if (terminalStartad || !terminal) return;
    terminalStartad = true;
    if (lugn) return;              // ingen animation: texten i HTML får stå kvar

    terminal.textContent = "";
    var rad = 0, tecken = 0;

    function nasta() {
      if (rad >= rader.length) {   // klart: lägg till en blinkande markör
        terminal.insertAdjacentHTML("beforeend", '<span class="prompt">PS&gt; </span><span class="markor"></span>');
        return;
      }
      var r = rader[rad];
      if (r.svar !== undefined) {              // svar visas direkt, en rad i taget
        terminal.appendChild(document.createTextNode(r.svar + "\n"));
        rad++; setTimeout(nasta, 90);
        return;
      }
      if (tecken === 0) {                      // ny kommandorad: skriv prompten först
        var p = document.createElement("span");
        p.className = "prompt"; p.textContent = r.prompt;
        terminal.appendChild(p);
      }
      if (tecken < r.text.length) {            // skriv kommandot en bokstav i taget
        terminal.appendChild(document.createTextNode(r.text[tecken]));
        tecken++; setTimeout(nasta, 45 + Math.random() * 60);
      } else {
        terminal.appendChild(document.createTextNode("\n"));
        rad++; tecken = 0; setTimeout(nasta, 380);
      }
    }
    setTimeout(nasta, 500);
  }

  /* ---------- 4. Ficklampan (Museet) ---------- */
  var hero = document.querySelector(".hero");
  hero.addEventListener("pointermove", function (e) {
    if (html.getAttribute("data-design") !== "museet") return;
    var r = hero.getBoundingClientRect();
    // Spara musens plats i procent som CSS-variabler, CSS ritar ljuset där
    hero.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
    hero.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
  });

  /* Startar det som den valda designen behöver */
  function startaDesign() {
    var d = html.getAttribute("data-design");
    if (d === "drift") skrivTerminal();
  }
  startaDesign();

  /* ---------- 5. A+-mätarnas text ----------
     Läser value i <progress> och skriver "2 av 5" bredvid,
     så att du bara behöver ändra på ett ställe i index.html. */
  ["core1", "core2"].forEach(function (id) {
    var matare = document.getElementById(id);
    var text = document.getElementById(id + "-text");
    if (matare && text) text.textContent = matare.value + " av " + matare.max;
  });

  /* ---------- 6. Filter för alla projekt ---------- */
  var filter = document.querySelector(".filter");
  filter.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    filter.querySelectorAll("button").forEach(function (x) { x.classList.toggle("vald", x === b); });
    var vald = b.dataset.filter;
    document.querySelectorAll(".kort-rutnat .kort").forEach(function (kort) {
      var typer = (kort.dataset.typ || "").split(" ");
      kort.classList.toggle("dold", vald !== "alla" && typer.indexOf(vald) === -1);
    });
  });

  /* ---------- 7. Mjuk intoning ---------- */
  if (!lugn && "IntersectionObserver" in window) {
    var saker = document.querySelectorAll(".sektion-huvud, .kan-kort, .prova-kort, .utvald, .kort, .aplus-kort, .tidslinje li, .om");
    var vakt = new IntersectionObserver(function (poster) {
      poster.forEach(function (p) {
        if (p.isIntersecting) { p.target.classList.add("synlig"); vakt.unobserve(p.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    saker.forEach(function (el) { el.classList.add("tona"); vakt.observe(el); });
  }
})();
