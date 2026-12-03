/* terminal.js – terminalen överst på sidan.
   Först skriver den en hälsning själv. Sedan kan besökaren skriva egna kommandon.
   Nytt kommando? Lägg till en rad i objektet "kommandon" längre ner.
   Varje kommando är en funktion som får argumenten (orden efter kommandot)
   och skriver ut text med skriv(...). */

(function () {
  "use strict";

  var P = window.PORTFOLJ || {};
  var ut = document.getElementById("terminal-ut");
  var kropp = document.getElementById("terminal-kropp");
  var form = document.getElementById("terminal-form");
  var falt = document.getElementById("terminal-in");
  if (!ut || !form) return;

  var historik = [];        // tidigare kommandon (pil upp/ner)
  var histPos = 0;

  /* Skriver en rad. html = true betyder att texten får innehålla taggar (färger, länkar). */
  function skriv(text, html) {
    var rad = document.createElement("div");
    if (html) rad.innerHTML = text; else rad.textContent = text;
    ut.appendChild(rad);
    kropp.scrollTop = kropp.scrollHeight;            // rulla ner till sista raden
  }
  // Gör om < > & till ofarlig text, så att ingen kan skriva in egen HTML
  function tvatta(t) { return t.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // Apparna som går att starta med "spela"
  var appar = {
    helpdesk: { namn: "Helpdesk-simulatorn", lank: "helpdesk/index.html" },
    ad: { namn: "AD-labbet", lank: "ad-labbet/index.html" },
    natverk: { namn: "Nätverkslabbet", lank: "natverkslabbet/index.html" },
    dojo: { namn: "Terminal-dojon", lank: "terminal-dojon/index.html" },
    aplus: { namn: "A+-provet", lank: "aplus-provet/index.html" },
    karta: { namn: "Världskartan", lank: "varldskarta/index.html" },
    danska: { namn: "Danska ord", lank: "danska/index.html" }
  };
  // Sektionerna man kan hoppa till med "cd"
  var sektioner = { start: "start", kan: "natet", natet: "natet", spelhallen: "spelhallen", projekt: "projekt", aplus: "aplus", logg: "logg", kontakt: "kontakt" };

  var kommandon = {
    help: function () {
      skriv('<span class="cyan">Kommandon du kan prova:</span>\n' +
        '  whoami          vem är jag?\n' +
        '  ls              visa sidans delar\n' +
        '  cd &lt;del&gt;        hoppa dit, t.ex. cd spelhallen\n' +
        '  spela &lt;app&gt;     starta en app: ' + Object.keys(appar).join(", ") + '\n' +
        '  projekt         lista mina projekt\n' +
        '  ipconfig        min låtsas-IP\n' +
        '  ping &lt;namn&gt;     skicka ett ping\n' +
        '  tracert hannes  följ vägen till mig\n' +
        '  neofetch        systeminfo\n' +
        '  kontakt         hur du når mig\n' +
        '  date · uptime · history · clear · matrix', true);
    },
    whoami: function () { skriv("hannes · blivande it-supporttekniker · studerar till CompTIA A+"); },
    ls: function () { skriv("start/  natet/  spelhallen/  projekt/  aplus/  logg/  kontakt/"); },
    dir: function () { kommandon.ls(); },
    cd: function (arg) {
      var mal = sektioner[(arg[0] || "").replace(/[\/.]/g, "").toLowerCase()];
      if (!arg[0] || arg[0] === "~") { mal = "start"; }
      if (!mal) { skriv("cd: " + arg[0] + ": finns inte. Skriv ls.", false); return; }
      skriv("Hoppar till " + mal + "/ …");
      document.getElementById(mal).scrollIntoView({ behavior: P.lugn ? "auto" : "smooth" });
    },
    spela: function (arg) {
      var app = appar[(arg[0] || "").toLowerCase()];
      if (!app) { skriv("Vilken app? Välj en av: " + Object.keys(appar).join(", ")); return; }
      skriv('Startar <span class="cyan">' + app.namn + '</span> …', true);
      setTimeout(function () { location.href = app.lank; }, 600);
    },
    projekt: function () {
      var rader = [];
      document.querySelectorAll(".kort-rutnat .kort").forEach(function (k) {
        var spelbar = k.querySelector(".spela-lank") ? ' <span class="p">▶</span>' : "";
        rader.push('<span class="gul">' + k.querySelector(".nummer").textContent + "</span>  " + tvatta(k.querySelector("h3").textContent) + spelbar);
      });
      skriv(rader.join("\n") + '\n<span class="p">▶</span> = går att spela. Skriv spela &lt;app&gt;.', true);
    },
    ipconfig: function () {
      skriv("Windows IP Configuration\n\nEthernet adapter Driftcentralen:\n" +
        "   IPv4 Address. . . . . . . : 10.0.0.42\n" +
        "   Subnet Mask . . . . . . . : 255.255.255.0\n" +
        "   Default Gateway . . . . . : 10.0.0.1\n" +
        "   DNS Servers . . . . . . . : 10.0.0.1");
    },
    ping: function (arg) {
      var mal = arg.join(" ") || "10.0.0.1";
      skriv("Pinging " + mal + " with 32 bytes of data:");
      var n = 0;
      var t = setInterval(function () {
        var ms = 8 + Math.floor(Math.random() * 20);
        skriv("Reply from " + mal + ": bytes=32 time=" + ms + "ms TTL=64");
        if (++n === 4) {
          clearInterval(t);
          skriv("\nPackets: Sent = 4, Received = 4, Lost = 0 (0% loss)");
          if (/arbetsgivare|chef|rekryt/i.test(mal)) skriv('<span class="p">Anslutningen fungerar. Hör av dig, så svarar jag snabbare än 28 ms.</span>', true);
        }
      }, 400);
    },
    tracert: function (arg) {
      var hopp = ["10.0.0.1  routern hemma", "nyfikenhet.local", "felsokning.sixsteps.net", "kaffe.bryggare.se", "comptia-aplus.studier", "hannes  [mål]"];
      skriv("Tracing route to " + (arg[0] || "hannes") + " over a maximum of 30 hops:\n");
      hopp.forEach(function (h, i) {
        setTimeout(function () {
          skriv("  " + (i + 1) + "    " + (3 + i * 4) + " ms    " + h);
          if (i === hopp.length - 1) skriv("\nTrace complete.");
        }, 300 * (i + 1));
      });
    },
    traceroute: function (arg) { kommandon.tracert(arg); },
    neofetch: function () {
      skriv('<span class="cyan">   _   _ </span>  <span class="p">hannes</span>@<span class="p">driftcentralen</span>\n' +
        '<span class="cyan">  | | | |</span>  ----------------------\n' +
        '<span class="cyan">  | |_| |</span>  OS: Windows 11 + Ubuntu\n' +
        '<span class="cyan">  |  _  |</span>  Skal: PowerShell, bash\n' +
        '<span class="cyan">  |_| |_|</span>  Mål: IT-support / servicedesk\n' +
        '            Studerar: CompTIA A+\n' +
        '            Projekt: ' + document.querySelectorAll(".kort-rutnat .kort").length + '\n' +
        '            Uptime: ' + (P.uptimeText ? P.uptimeText() : "?"), true);
    },
    kontakt: function () { skriv('GitHub: <a href="https://github.com/iskalldrake">github.com/iskalldrake</a>\nEller skriv: cd kontakt', true); },
    date: function () { skriv(new Date().toLocaleString("sv-SE")); },
    uptime: function () { skriv("up " + (P.uptimeText ? P.uptimeText() : "?") + " sedan första commit"); },
    history: function () { skriv(historik.map(function (h, i) { return "  " + (i + 1) + "  " + h; }).join("\n") || "(tom)"); },
    clear: function () { ut.innerHTML = ""; },
    cls: function () { kommandon.clear(); },
    matrix: function () { skriv("Vakna, Neo … (klicka för att stoppa)"); if (P.matrix) P.matrix(); },
    sudo: function () { skriv('<span class="fel">hannes is not in the sudoers file. This incident will be reported.</span>', true); },
    exit: function () { skriv("Det finns ingen väg ut. Bara fler projekt. Prova: spela helpdesk"); },
    hello: function () { skriv("Hej själv! Skriv help."); },
    hej: function () { kommandon.hello(); }
  };
  // PowerShell-namn som också fungerar
  kommandon["get-help"] = kommandon.help;
  kommandon["clear-host"] = kommandon.clear;
  kommandon["test-connection"] = kommandon.ping;

  function kor(rad) {
    rad = rad.trim();
    skriv('<span class="p">PS&gt;</span> ' + tvatta(rad), true);
    if (!rad) return;
    historik.push(rad);
    histPos = historik.length;
    var ord = rad.split(/\s+/);
    var namn = ord[0].toLowerCase();
    if (kommandon[namn]) kommandon[namn](ord.slice(1));
    else skriv('<span class="fel">' + tvatta(ord[0]) + ': termen känns inte igen som ett kommando.</span> Skriv help.', true);
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();                               // ladda inte om sidan
    kor(falt.value);
    falt.value = "";
  });

  // Pil upp/ner = historik. Tab = fyll i kommandot.
  falt.addEventListener("keydown", function (e) {
    if (e.key === "ArrowUp" && historik.length) {
      e.preventDefault(); e.stopPropagation();
      histPos = Math.max(0, histPos - 1); falt.value = historik[histPos];
    } else if (e.key === "ArrowDown" && historik.length) {
      e.preventDefault(); e.stopPropagation();
      histPos = Math.min(historik.length, histPos + 1); falt.value = historik[histPos] || "";
    } else if (e.key === "Tab" && falt.value) {
      var traff = Object.keys(kommandon).filter(function (k) { return k.indexOf(falt.value.toLowerCase()) === 0; });
      if (traff.length === 1) { e.preventDefault(); falt.value = traff[0] + " "; }
    }
  });
  // Tangenterna i fältet ska inte trigga Konami-koden eller annat på sidan
  falt.addEventListener("keydown", function (e) { e.stopPropagation(); });

  // Klick var som helst i terminalen sätter markören i fältet
  kropp.addEventListener("click", function (e) { if (!e.target.closest("a")) falt.focus({ preventScroll: true }); });

  /* Hälsningen som skrivs av sig själv när sidan laddas */
  var auto = ["whoami", "Get-Status"];
  var status = function () {
    skriv("A+ ............. studerar\nWindows 11 ..... varje dag\nUbuntu ......... varje dag\nProjekt ........ " +
      document.querySelectorAll(".kort-rutnat .kort").length + " byggda\nSpelbara ....... 7 st, skriv spela\n");
    skriv('Skriv <span class="cyan">help</span> för att se alla kommandon.', true);
  };
  if (P.lugn) return;                                // utan animation står texten från HTML kvar
  ut.innerHTML = "";
  function skrivKommando(text, klar) {
    var rad = document.createElement("div");
    rad.innerHTML = '<span class="p">PS&gt;</span> ';
    ut.appendChild(rad);
    var t = 0;
    (function bokstav() {
      if (t < text.length) { rad.appendChild(document.createTextNode(text[t++])); setTimeout(bokstav, 55 + Math.random() * 60); }
      else setTimeout(klar, 300);
    })();
  }
  // Vänta lite så att uppstarten (om den visas) hinner bli klar
  setTimeout(function () {
    skrivKommando(auto[0], function () {
      kommandon.whoami();
      skrivKommando(auto[1], status);
    });
  }, document.getElementById("uppstart") && !document.getElementById("uppstart").hidden ? 2600 : 500);
})();
