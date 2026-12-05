/* terminal.js – den stora terminalen överst på sidan.
   Den styr en låtsasdator (js/terminal-dator.js) med riktiga kommandon,
   både i PowerShell och i bash (skriv bash för att byta, pwsh för att byta tillbaka).

   Innehåll:
     1. Utskrift (skriv, fel, tabeller)
     2. Sökvägar och filer (cd, ls, cat ...)
     3. Tolken: delar upp raden i ord, pipes (|), && och > fil
     4. Alla kommandon, i grupper
     5. Ärendena (ticket)
     6. Tangentbord, Tab, historik, fullskärm
     7. Hälsningen som skrivs av sig själv

   Nytt kommando? Lägg till det i objektet K under rätt grupp.
   Ett kommando får (arg, inn) där arg är orden efter kommandot och inn är det
   som kom genom en pipe. Det lämnar tillbaka:
     { text: ["rad", "rad"] }                    vanlig text
     { rader: [{...}], kol: ["Name", "Id"] }      "objekt" som PowerShell visar som tabell
     null                                         det skrev ut själv */

(function () {
  "use strict";

  var P = window.PORTFOLJ || {};
  var TD = window.TERMDATOR;
  var terminal = document.getElementById("terminal");
  var ut = document.getElementById("terminal-ut");
  var kropp = document.getElementById("terminal-kropp");
  var form = document.getElementById("terminal-form");
  var falt = document.getElementById("terminal-in");
  var promptEl = form && form.querySelector(".prompt");
  var titelEl = terminal && terminal.querySelector(".terminal-topp b");
  if (!ut || !form || !TD) return;

  var D = TD.nyDator();               // låtsasdatorn
  var skal = "ps";                    // "ps" = PowerShell, "bash" = bash
  var cwd = ["Users", "gast"];        // var vi står, som en lista med mappnamn från roten
  var historik = [], histPos = 0;
  var upptagen = null;                // ett kommando som håller på (ping, htop ...). Har .stopp()

  /* ============================================================
     1. UTSKRIFT
     ============================================================ */
  function tvatta(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function skriv(text, html) {
    var rad = document.createElement("div");
    if (html) rad.innerHTML = text; else rad.textContent = text;
    ut.appendChild(rad);
    // Gamla rader tas bort så att sidan inte blir tung
    while (ut.childNodes.length > 600) ut.removeChild(ut.firstChild);
    kropp.scrollTop = kropp.scrollHeight;
    return rad;
  }
  function fel(text) { skriv('<span class="fel">' + tvatta(text) + "</span>", true); }
  function farg(klass, text) { return '<span class="' + klass + '">' + tvatta(text) + "</span>"; }
  function Fel(text) { this.text = text; }           // kastas av kommandon: throw new Fel("...")

  // Gör om "objekt" till en tabell, som PowerShell gör
  function tabell(rader, kol) {
    if (!rader.length) return [];
    kol = kol || Object.keys(rader[0]);
    var bredd = kol.map(function (k) {
      return Math.min(42, Math.max(k.length, Math.max.apply(null, rader.map(function (r) { return String(r[k] == null ? "" : r[k]).length; }))));
    });
    function cell(v, i) { v = String(v == null ? "" : v); if (v.length > bredd[i]) v = v.slice(0, bredd[i] - 1) + "…"; return typeof v === "number" ? v : v + " ".repeat(bredd[i] - v.length); }
    var ut = [kol.map(cell).join("  ").trimEnd(), bredd.map(function (b) { return "-".repeat(b); }).join("  ")];
    rader.forEach(function (r) { ut.push(kol.map(function (k, i) { return cell(r[k], i); }).join("  ").trimEnd()); });
    return ut;
  }
  function lista(rader, kol) {                       // Format-List
    var ut = [];
    rader.forEach(function (r) {
      var k = kol || Object.keys(r), b = Math.max.apply(null, k.map(function (x) { return x.length; }));
      k.forEach(function (x) { ut.push(x + " ".repeat(b - x.length) + " : " + (r[x] == null ? "" : r[x])); });
      ut.push("");
    });
    return ut;
  }
  function somText(res) {
    if (!res) return [];
    if (res.text) return res.text;
    if (res.rader) return res.lista ? lista(res.rader, res.kol) : tabell(res.rader, res.kol);
    return [];
  }
  function visa(res) {
    if (!res) return;
    if (res.html) { res.html.forEach(function (h) { skriv(h, true); }); return; }
    var rader = somText(res);
    if (res.rader && rader.length) rader = [""].concat(rader, [""]);
    if (rader.length) skriv(rader.join("\n"));
  }
  function text(arr) { return { text: Array.isArray(arr) ? arr : String(arr).split("\n") }; }

  /* ============================================================
     2. SÖKVÄGAR OCH FILER
     Samma filträd syns som C:\Users\gast (PowerShell) och /home/gast (bash).
     ============================================================ */
  function hemVag() { return skal === "ps" ? ["Users", "gast"] : ["home", "gast"]; }
  function nod(vag) {
    var n = D.rot;
    for (var i = 0; i < vag.length; i++) { if (!n || n.typ !== "mapp") return null; n = n.barn[vag[i]]; }
    return n || null;
  }
  // Hitta rätt namn oavsett stora/små bokstäver
  function barnNamn(m, namn) {
    if (m.barn[namn]) return namn;
    var l = namn.toLowerCase();
    return Object.keys(m.barn).filter(function (k) { return k.toLowerCase() === l; })[0] || null;
  }
  function delaVag(s) {
    s = String(s || "").replace(/^["']|["']$/g, "");
    var start;
    s = s.replace(/^\$(env:)?(HOME|USERPROFILE)/i, "~");
    s = s.replace(/^\$env:(TEMP|TMP)/i, "~/AppData/Local/Temp").replace(/^\$TMPDIR/i, "/tmp");   // tempmappen
    if (/^~/.test(s)) { start = hemVag(); s = s.slice(1); }
    else if (/^[a-z]:/i.test(s)) { start = []; s = s.slice(2); }
    else if (/^[\\\/]/.test(s)) start = [];
    else start = cwd.slice();
    var delar = s.split(/[\\\/]+/).filter(Boolean);
    return { start: start, delar: delar };
  }
  // Gör om en text-sökväg till en lista med mappnamn. Returnerar null om den inte finns.
  function losVag(s, maFinnas) {
    var d = delaVag(s), vag = d.start;
    for (var i = 0; i < d.delar.length; i++) {
      var del = d.delar[i];
      if (del === ".") continue;
      if (del === "..") { vag.pop(); continue; }
      var m = nod(vag);
      if (!m || m.typ !== "mapp") return null;
      var namn = barnNamn(m, del);
      if (!namn) { if (!maFinnas && i === d.delar.length - 1) { vag.push(del); return vag; } return null; }
      vag.push(namn);
    }
    return vag;
  }
  // Stöd för * och ? i sista delen: "Temp\*.tmp"
  function matchaVag(s) {
    var d = String(s).replace(/^["']|["']$/g, "");
    var i = Math.max(d.lastIndexOf("\\"), d.lastIndexOf("/"));
    var sista = d.slice(i + 1);
    if (!/[*?]/.test(sista)) { var v = losVag(d, true); return v ? [v] : []; }
    var mappVag = i >= 0 ? losVag(d.slice(0, i + 1) || "/", true) : cwd.slice();
    var m = mappVag && nod(mappVag);
    if (!m || m.typ !== "mapp") return [];
    var re = new RegExp("^" + sista.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", "i");
    return Object.keys(m.barn).filter(function (n) { return re.test(n); }).map(function (n) { return mappVag.concat(n); });
  }
  function visaVag(vag) {
    if (skal === "ps") return "C:\\" + vag.join("\\");
    var hem = hemVag();
    if (vag.length >= 2 && vag[0] === hem[0] && vag[1] === hem[1]) return "~" + (vag.length > 2 ? "/" + vag.slice(2).join("/") : "");
    return "/" + vag.join("/");
  }
  function fullVag(vag) { return skal === "ps" ? "C:\\" + vag.join("\\") : "/" + vag.join("/"); }
  function storlekText(b) {
    if (b >= TD.GB) return (b / TD.GB).toFixed(1) + "G";
    if (b >= TD.MB) return (b / TD.MB).toFixed(1) + "M";
    if (b >= 1000) return (b / 1000).toFixed(1) + "K";
    return b + "";
  }
  function uppdateraPrompt() {
    var p = skal === "ps" ? "PS " + visaVag(cwd) + ">" : "gast@iskalldrake:" + visaVag(cwd) + "$";
    if (promptEl) promptEl.textContent = p;
    if (titelEl) titelEl.textContent = (skal === "ps" ? "PowerShell" : "bash") + " · gast@iskalldrake";
    return p;
  }

  /* ============================================================
     3. TOLKEN
     ============================================================ */
  // Dela upp en rad i ord. Citattecken och {...} hålls ihop.
  function ord(rad) {
    var ut = [], nu = "", citat = null, klammer = 0, harOrd = false;
    for (var i = 0; i < rad.length; i++) {
      var c = rad[i];
      if (citat) { if (c === citat) citat = null; else nu += c; continue; }
      if (klammer) { nu += c; if (c === "{") klammer++; if (c === "}") klammer--; continue; }
      if (c === '"' || c === "'") { citat = c; harOrd = true; continue; }
      if (c === "{") { klammer = 1; nu += c; harOrd = true; continue; }
      if (c === "|" || c === ";" || c === ">" || c === "&") {
        if (harOrd) { ut.push(nu); nu = ""; harOrd = false; }
        if (c === "&" && rad[i + 1] === "&") { ut.push({ op: "&&" }); i++; continue; }
        if (c === ">" && rad[i + 1] === ">") { ut.push({ op: ">>" }); i++; continue; }
        if (c === "&") { nu += c; harOrd = true; continue; }
        ut.push({ op: c }); continue;
      }
      if (/\s/.test(c)) { if (harOrd) { ut.push(nu); nu = ""; harOrd = false; } continue; }
      nu += c; harOrd = true;
    }
    if (harOrd) ut.push(nu);
    return ut;
  }

  // Plocka ut en parameter: param(arg, ["-name", "-n"], true) -> värdet, och tar bort det ur arg
  function param(arg, namn, medVarde) {
    for (var i = 0; i < arg.length; i++) {
      var a = String(arg[i]).toLowerCase();
      if (namn.indexOf(a) >= 0) {
        if (!medVarde) { arg.splice(i, 1); return true; }
        var v = arg[i + 1]; arg.splice(i, 2); return v === undefined ? "" : v;
      }
    }
    return medVarde ? null : false;
  }

  // Kör en hel rad: "a | b && c ; d > fil"
  function korRad(rad) {
    var o = ord(rad);
    var kedja = [[]];                               // kommandon som körs efter varandra
    var ops = [];
    o.forEach(function (t) {
      if (t.op === "&&" || t.op === ";") { ops.push(t.op); kedja.push([]); }
      else kedja[kedja.length - 1].push(t);
    });
    var okForra = true;
    for (var i = 0; i < kedja.length; i++) {
      if (i > 0 && ops[i - 1] === "&&" && !okForra) break;
      if (!kedja[i].length) continue;
      okForra = korPipe(kedja[i]);
      if (upptagen) break;                         // något långsamt körs, resten får vänta
    }
  }

  function korPipe(tokens) {
    // Omdirigering: kommando > fil
    var tillFil = null, lagg = false;
    for (var i = 0; i < tokens.length; i++) {
      if (tokens[i].op === ">" || tokens[i].op === ">>") { lagg = tokens[i].op === ">>"; tillFil = tokens[i + 1]; tokens = tokens.slice(0, i); break; }
    }
    var delar = [[]];
    tokens.forEach(function (t) { if (t.op === "|") delar.push([]); else delar[delar.length - 1].push(t); });
    var res = null;
    try {
      for (var j = 0; j < delar.length; j++) {
        var arg = delar[j].slice();
        if (!arg.length) throw new Fel("Det saknas ett kommando efter |");
        var namn = String(arg.shift()).toLowerCase();
        var f = hitta(namn);
        if (!f) throw new Fel(okant(namn));
        res = f(arg, res, { iPipe: delar.length > 1, sist: j === delar.length - 1 });
      }
    } catch (e) {
      if (e instanceof Fel) { fel(e.text); return false; }
      fel("Något gick fel: " + e.message); if (window.console) console.error(e); return false;
    }
    if (tillFil) {
      if (typeof tillFil !== "string") { fel("Skriv ett filnamn efter >"); return false; }
      var vag = losVag(tillFil, false);
      var m = vag && nod(vag.slice(0, -1));
      if (!m || m.typ !== "mapp") { fel("Mappen finns inte: " + tillFil); return false; }
      var gammal = m.barn[vag[vag.length - 1]];
      var nyText = somText(res).join("\n") + "\n";
      m.barn[vag[vag.length - 1]] = TD.fil((lagg && gammal && gammal.typ === "fil" ? gammal.text : "") + nyText);
      return true;
    }
    visa(res);
    return !(res && res.misslyckat);
  }

  /* ============================================================
     4. KOMMANDON
     ============================================================ */
  var K = {};          // namn -> funktion
  var HJALP = {};      // namn -> kort förklaring (för man / Get-Help)
  function def(namn, hjalp, f) {
    namn.split(" ").forEach(function (n) { K[n.toLowerCase()] = f; });
    HJALP[namn.split(" ")[0].toLowerCase()] = { alla: namn.split(" "), text: hjalp };
  }
  function hitta(namn) { return K[namn.replace(/\.exe$/, "")] || null; }

  /* Stavfel? Hitta det kommando som ligger närmast (Levenshtein-avstånd). */
  function avstand(a, b) {
    var rad = [];
    for (var j = 0; j <= b.length; j++) rad[j] = j;
    for (var i = 1; i <= a.length; i++) {
      var forra = rad[0]; rad[0] = i;
      for (j = 1; j <= b.length; j++) { var tmp = rad[j]; rad[j] = Math.min(rad[j] + 1, rad[j - 1] + 1, forra + (a[i - 1] === b[j - 1] ? 0 : 1)); forra = tmp; }
    }
    return rad[b.length];
  }
  function okant(namn) {
    var bast = null, b = 3;
    Object.keys(K).forEach(function (k) { var d = avstand(namn, k); if (d < b) { bast = k; b = d; } });
    var start = skal === "ps" ? namn + ": termen känns inte igen som ett kommando." : namn + ": command not found";
    return start + (bast ? " Menade du " + bast + "?" : " Skriv help.");
  }

  /* ---------- 4a. Portföljen ---------- */
  var sektioner = { start: "start", kompetens: "natet", kan: "natet", natet: "natet", spelhallen: "spelhallen", projekt: "projekt", aplus: "aplus", logg: "logg", kontakt: "kontakt", ai: "tidslinjen" };
  function hoppa(mal) {
    var el = document.getElementById(mal);
    if (el) el.scrollIntoView({ behavior: P.lugn ? "auto" : "smooth" });
    if (terminal.classList.contains("max")) fullskarm(false);
  }
  var statusText = function () {
    return text(["A+ ............. studerar", "Windows 11 ..... varje dag", "Ubuntu ......... varje dag",
      "Projekt ........ " + document.querySelectorAll(".kort-rutnat .kort").length + " byggda",
      "Spelbara ....... " + TD.spel.length + " st, skriv spela", "Ärenden ........ " + losta().length + " av " + TD.arenden.length + " lösta, skriv ticket"]);
  };
  def("get-status status", "Vad Hannes håller på med just nu.", function () { return statusText(); });
  def("goto visa", "Hoppa till en del av sidan: goto spelhallen", function (arg) {
    var mal = sektioner[(arg[0] || "").toLowerCase()];
    if (!mal) throw new Fel("Vilken del? " + Object.keys(sektioner).join(", "));
    hoppa(mal); return text("Hoppar till " + mal + " …");
  });
  def("spela", "Starta ett av spelen: spela helpdesk", function (arg) {
    var s = TD.spel.filter(function (x) { return x[0] === (arg[0] || "").toLowerCase(); })[0];
    if (!s) return text("Vilket spel? Välj ett av: " + TD.spel.map(function (x) { return x[0]; }).join(", "));
    skriv("Startar " + farg("cyan", s[1]) + " …", true);
    setTimeout(function () { location.href = s[2]; }, 600);
    return null;
  });
  def("start start-process invoke-item ii xdg-open open", "Öppna en fil eller genväg: start helpdesk.lnk", function (arg) {
    var v = arg[0] && losVag(arg[0], true), n = v && nod(v);
    if (!n) throw new Fel("Hittar inte: " + (arg[0] || "(inget)"));
    if (n.lank) { skriv("Öppnar " + farg("cyan", v[v.length - 1]) + " …", true); setTimeout(function () { location.href = n.lank; }, 600); return null; }
    if (n.typ === "fil") return text(n.text.split("\n"));
    return K.ls([arg[0]]);
  });
  def("projekt", "Lista Hannes projekt (samma som ls ~/Projekt).", function () {
    var rader = [];
    document.querySelectorAll(".kort-rutnat .kort").forEach(function (k) {
      rader.push({ Nr: k.querySelector(".nummer").textContent, Projekt: k.querySelector("h3").textContent, Spelbar: k.querySelector(".spela-lank") ? "▶ ja" : "", Status: (k.querySelector(".status") || {}).textContent || "" });
    });
    return { rader: rader, kol: ["Nr", "Projekt", "Spelbar", "Status"] };
  });
  def("kontakt", "Hur du når Hannes.", function () {
    return { html: ['GitHub: <a href="https://github.com/iskalldrake">github.com/iskalldrake</a>', "Eller skriv: goto kontakt"] };
  });

  /* ---------- 4a2. Mer på sidan: filter, dagens A+-fråga, tidslinjen ---------- */
  def("filter", "Filtrerar Alla projekt: filter it (alla, spela, it, python, webb, data, spel, klar, pagar)", function (arg) {
    // Serverhallens filter om den finns (data-f), annars de vanliga korten (data-filter)
    var knappar = document.querySelectorAll(".hall-filter button[data-f]");
    if (!knappar.length) knappar = document.querySelectorAll(".filter button[data-filter]");
    var id = function (b) { return b.dataset.f || b.dataset.filter; };
    var namn = Array.prototype.map.call(knappar, id);
    var vill = (arg[0] || "").toLowerCase().replace("pågår", "pagar").replace(/^klara$/, "klar");
    var b = Array.prototype.filter.call(knappar, function (x) { return id(x) === vill; })[0];
    if (!b) throw new Fel("Vilket filter? " + namn.join(", "));
    b.click();                                       // samma som att klicka på knappen
    hoppa("projekt");
    return text("Visar: " + b.textContent);
  });
  // Dagens A+-fråga: läser frågan och svaren direkt från rutan på sidan
  def("fraga fråga quiz", "Dagens A+-fråga i terminalen. fraga nasta = ny fråga, svara B = svara", function (arg) {
    var f = document.getElementById("df-fraga"), alt = document.querySelectorAll("#df-alt button");
    if (!f) throw new Fel("Hittar ingen fråga på sidan.");
    if (/^(nasta|nästa|ny|next)$/i.test(arg[0] || "")) document.getElementById("df-nasta").click();
    alt = document.querySelectorAll("#df-alt button");
    return { html: [farg("gul", "A+-fråga: ") + tvatta(f.textContent)].concat(Array.prototype.map.call(alt, function (b) { return "  " + tvatta(b.textContent); }), [farg("dov", "Svara med: svara A, svara B …")]) };
  });
  def("svara svar", "Svarar på A+-frågan: svara B", function (arg) {
    var i = "abcd".indexOf((arg[0] || "").toLowerCase().charAt(0));
    var alt = document.querySelectorAll("#df-alt button");
    if (i < 0 || !alt[i]) throw new Fel("Svara med en bokstav: svara A, B, C eller D. Skriv fraga för att se frågan.");
    if (alt[i].disabled) return text("Du har redan svarat. Skriv fraga nasta för en ny.");
    alt[i].click();
    var svar = document.getElementById("df-svar").textContent;
    return { html: [(/^Rätt/.test(svar) ? farg("p", "✔ ") : farg("fel", "✘ ")) + tvatta(svar)] };
  });
  def("git", "Sidans tidslinje som git: git log, git status", function (arg) {
    var vad = (arg[0] || "").toLowerCase();
    if (vad === "log") {
      var rader = [];
      document.querySelectorAll(".gitlogg li").forEach(function (li) {
        var t = li.querySelector("time"), hash = li.dataset.hash || (li.querySelector(".hash") || {}).textContent || "";
        var txt = li.textContent.replace(t ? t.textContent : "", "").replace(hash, "").trim();
        rader.push(farg("gul", "* " + (hash || "•").trim()) + " " + farg("cyan", t ? t.textContent : "") + "  " + tvatta(txt));
      });
      return { html: rader.concat([farg("dov", "Hela tidslinjen: goto logg")]) };
    }
    if (vad === "status") return text(["On branch main", "Your branch is up to date with 'origin/main'.", "", "nothing to commit, working tree clean (Hannes pushade nyss)"]);
    throw new Fel("Prova: git log  eller  git status");
  });

  /* ---------- 4b. Hjälp: visar ALLT man kan göra ---------- */
  // Varje grupp: [rubrik, [ [kommando, förklaring], ... ] ]. Kommandon som inte står här hamnar under "Övrigt".
  var GRUPPER = [
    ["PÅ SIDAN", [
      ["goto <del>", "hoppa dit: " + Object.keys(sektioner).filter(function (k) { return k !== "natet" && k !== "kan"; }).join(", ")],
      ["spela <spel>", "öppna ett spel: " + TD.spel.map(function (x) { return x[0]; }).join(", ")],
      ["projekt", "lista alla projekt"],
      ["filter <typ>", "filtrera projekten: alla, spela, it, python, webb, data, spel, klar, pagar"],
      ["fraga · svara A", "dagens A+-fråga · fraga nasta ger en ny"],
      ["git log", "sidans tidslinje"],
      ["Get-Status", "vad Hannes gör just nu"],
      ["kontakt", "hur du når Hannes"],
      ["fullscreen", "stor terminal (eller gula pricken). Esc går tillbaka"],
      ["matrix", "Matrix-regn över sidan (eller ↑ ↑ ↓ ↓ ← → ← → B A)"]
    ]],
    ["SUPPORTÄRENDEN", [
      ["ticket", "nytt ärende · ticket list · ticket 3 · ticket hint · ticket avbryt · ticket reset"]
    ]],
    ["FILER", [["", "pwd · ls · cd · cat · tree · mkdir · touch · rm · cp · mv · echo · find · start"]]],
    ["TEXT OCH PIPES", [["", "grep · Select-String · head · tail · wc · sort · uniq · Where-Object · Select-Object · Sort-Object · Measure-Object · Format-List · Format-Table · Out-String"]]],
    ["SYSTEM", [["", "whoami · hostname · uname · systeminfo · uptime · date · Get-Process · ps · top · htop · Stop-Process · kill · Get-PSDrive · df · du · free · Get-EventLog · journalctl"]]],
    ["TJÄNSTER", [["", "Get-Service · Start-Service · Stop-Service · Restart-Service · net · systemctl · service"]]],
    ["NÄTVERK", [["", "ipconfig · ip · dhclient · nmcli · ping · tracert · nslookup · dig · resolvectl · Test-NetConnection · nc · netstat · ss · arp · curl · Get-NetIPConfiguration"]]],
    ["BRANDVÄGG", [["", "Get-NetFirewallRule · Enable-NetFirewallRule · Disable-NetFirewallRule · ufw"]]],
    ["KONTON", [["", "Get-ADUser · Search-ADAccount · Unlock-ADAccount · Enable-ADAccount · Get-LocalUser · net user"]]],
    ["SKRIVARE", [["", "Get-Printer · Get-PrintJob · Remove-PrintJob · lpstat"]]],
    ["ADMIN OCH SKAL", [["", "sudo · runas · apt · winget · bash · pwsh · exit · clear · history"]]],
    ["HJÄLP", [["", "help · help <kommando> · man <kommando> · Get-Command"]]],
    ["KUL", [["", "neofetch · htop · sl · cowsay <text> · fortune · hack · kaffe · hej · shutdown"]]]
  ];
  def("help get-help hjalp hjälp ?", "Visar allt du kan göra. help <kommando> förklarar ett.", function (arg) {
    if (arg[0]) return K.man(arg);
    var html = [farg("cyan", "HJÄLP · allt du kan göra på sidan med kommandon"),
      farg("dov", "Du kör " + (skal === "ps" ? "PowerShell. Skriv bash för att byta." : "bash. Skriv exit för PowerShell.") + " help <kommando> förklarar ett kommando. Allt i låtsasdatorn försvinner när du laddar om."), ""];
    var namnda = {};
    GRUPPER.forEach(function (g) {
      html.push(farg("gul", g[0]));
      g[1].forEach(function (r) {
        (r[0] + " " + r[1]).replace(/<[^>]*>/g, "").split(/[\s·]+/).forEach(function (w) { if (K[w.toLowerCase()]) namnda[HJALP[w.toLowerCase()] ? w.toLowerCase() : w.toLowerCase()] = 1; });
        html.push(r[0] ? "  " + farg("p", (r[0] + "                  ").slice(0, 18)) + tvatta(r[1]) : "  " + tvatta(r[1]));
      });
    });
    // Kommandon som inte står i någon grupp visas här, så att listan alltid är komplett
    var ovrigt = Object.keys(HJALP).filter(function (k) { return !HJALP[k].alla.some(function (a) { return namnda[a.toLowerCase()]; }); });
    if (ovrigt.length) html.push(farg("gul", "ÖVRIGT"), "  " + tvatta(ovrigt.map(psNamn).join(" · ")));
    html.push("", farg("dov", "Tab fyller i · ↑ ↓ historik · Ctrl+C avbryter · Ctrl+L rensar · Esc lämnar fullskärm"));
    return { html: html };
  });
  def("man", "Förklarar ett kommando: man ping", function (arg) {
    var n = (arg[0] || "").toLowerCase();
    if (!n) throw new Fel("Vilket kommando? Till exempel: man ls");
    var post = HJALP[n] || Object.keys(HJALP).map(function (k) { return HJALP[k]; }).filter(function (h) { return h.alla.map(function (x) { return x.toLowerCase(); }).indexOf(n) >= 0; })[0];
    if (!post) throw new Fel("Ingen hjälp för " + n + ". Skriv help för att se alla kommandon.");
    return text([post.alla[0].toUpperCase(), "  " + post.text, post.alla.length > 1 ? "  Andra namn: " + post.alla.slice(1).join(", ") : ""]);
  });
  def("get-command gcm which where.exe command", "Visar om ett kommando finns.", function (arg) {
    if (!arg[0]) return { rader: Object.keys(HJALP).sort().map(function (k) { return { CommandType: "Cmdlet", Name: HJALP[k].alla[0] }; }), kol: ["CommandType", "Name"] };
    var f = hitta(String(arg[0]).toLowerCase());
    if (!f) throw new Fel((skal === "ps" ? "Get-Command: " : "which: ") + arg[0] + " hittades inte");
    return text(skal === "ps" ? "Cmdlet  " + arg[0] : "/usr/bin/" + arg[0]);
  });

  /* ---------- 4c. Filer ---------- */
  def("pwd get-location gl", "Visar vilken mapp du står i.", function () {
    return skal === "ps" ? { rader: [{ Path: fullVag(cwd) }] } : text(fullVag(cwd));
  });
  def("cd set-location sl chdir", "Byter mapp: cd Projekt, cd .., cd ~", function (arg) {
    var mal = arg[0];
    if (!mal || mal === "~") { cwd = hemVag(); return null; }
    if (mal === "-") return null;
    var v = losVag(mal, true);
    if (!v) {
      var s = sektioner[mal.replace(/[\/.]/g, "").toLowerCase()];   // gammalt: cd spelhallen hoppar på sidan
      if (s) { hoppa(s); return text("(Det finns ingen mapp " + mal + ", så jag hoppar till " + s + " på sidan.)"); }
      throw new Fel(skal === "ps" ? "Set-Location: Hittar inte sökvägen '" + mal + "' eftersom den inte finns." : "bash: cd: " + mal + ": No such file or directory");
    }
    if (nod(v).typ !== "mapp") throw new Fel(mal + " är en fil, inte en mapp. Läs den med cat " + mal);
    cwd = v; return null;
  });
  def("ls dir gci get-childitem ll", "Listar filer: ls, ls -la, Get-ChildItem -Force, ls -R", function (arg) {
    var alla = param(arg, ["-force", "-a", "-la", "-al", "-hidden"], false) || false;
    if (arg.indexOf("-la") >= 0 || arg.indexOf("-al") >= 0) alla = true;
    var lang = param(arg, ["-l", "-la", "-al", "-lh"], false);
    var rek = param(arg, ["-recurse", "-r", "/s"], false);
    arg = arg.filter(function (a) { return !/^-/.test(a); });
    var vag = arg[0] ? losVag(arg[0], true) : cwd.slice();
    var m = vag && nod(vag);
    if (!m) throw new Fel((skal === "ps" ? "Get-ChildItem: Hittar inte sökvägen '" : "ls: cannot access '") + arg[0] + "'");
    if (m.typ === "fil") return text(vag[vag.length - 1]);
    var poster = [];
    (function samla(mm, v, prefix) {
      Object.keys(mm.barn).sort(function (a, b) { var x = mm.barn[a].typ, y = mm.barn[b].typ; return x === y ? a.localeCompare(b) : (x === "mapp" ? -1 : 1); }).forEach(function (n) {
        var b = mm.barn[n];
        if (b.dold && !alla) return;
        poster.push({ namn: prefix + n, nod: b });
        if (rek && b.typ === "mapp") samla(b, v.concat(n), prefix + n + (skal === "ps" ? "\\" : "/"));
      });
    })(m, vag, "");
    if (skal === "ps") {
      var rader = poster.map(function (p) {
        return { Mode: (p.nod.typ === "mapp" ? "d" : "-") + "-" + (p.nod.dold ? "h" : "-") + "--", LastWriteTime: "2026-12-04 08:00", Length: p.nod.typ === "fil" ? p.nod.storlek : "", Name: p.namn };
      });
      return { rader: rader, kol: ["Mode", "LastWriteTime", "Length", "Name"], kortaNamn: poster.map(function (p) { return p.namn; }) };
    }
    if (lang) return text(["total " + poster.length].concat(poster.map(function (p) {
      var s = p.nod.typ === "fil" ? storlekText(p.nod.storlek) : "4.0K";
      return (p.nod.typ === "mapp" ? "drwxr-xr-x" : "-rw-r--r--") + " 1 gast gast " + ("      " + s).slice(-6) + " dec  4 08:00 " + p.namn + (p.nod.typ === "mapp" ? "/" : "");
    })));
    return { html: [poster.map(function (p) { return p.nod.typ === "mapp" ? farg("cyan", p.namn + "/") : (p.nod.lank ? farg("p", p.namn) : tvatta(p.namn)); }).join("   ") || ""], text: poster.map(function (p) { return p.namn; }) };
  });
  def("cat type gc get-content more less", "Visar vad som står i en fil: cat readme.txt", function (arg, inn) {
    var antal = param(arg, ["-totalcount", "-head", "-first"], true);
    var svans = param(arg, ["-tail", "-last"], true);
    if (!arg[0] && inn) return { text: somText(inn) };
    if (!arg[0]) throw new Fel("Vilken fil? Till exempel: cat readme.txt");
    var ut = [];
    arg.forEach(function (a) {
      var v = losVag(a, true), n = v && nod(v);
      if (!n) throw new Fel(skal === "ps" ? "Get-Content: Hittar inte sökvägen '" + a + "' eftersom den inte finns." : "cat: " + a + ": No such file or directory");
      if (n.typ === "mapp") throw new Fel((skal === "ps" ? "Get-Content: " : "cat: ") + a + ": är en mapp. Prova ls " + a);
      ut = ut.concat(n.text.replace(/\n$/, "").split("\n"));
    });
    if (antal) ut = ut.slice(0, +antal);
    if (svans) ut = ut.slice(-svans);
    return { text: ut };
  });
  def("tree", "Ritar mappträdet.", function (arg) {
    var vag = arg[0] ? losVag(arg[0], true) : cwd.slice(), m = vag && nod(vag);
    if (!m || m.typ !== "mapp") throw new Fel("Ingen mapp: " + (arg[0] || ""));
    var ut = [fullVag(vag)];
    (function rita(mm, indrag) {
      var namn = Object.keys(mm.barn).filter(function (n) { return !mm.barn[n].dold; });
      namn.forEach(function (n, i) {
        var sista = i === namn.length - 1, b = mm.barn[n];
        ut.push(indrag + (sista ? "└── " : "├── ") + n);
        if (b.typ === "mapp" && indrag.length < 8) rita(b, indrag + (sista ? "    " : "│   "));
      });
    })(m, "");
    return text(ut);
  });
  def("mkdir md new-item ni touch", "Skapar en mapp (mkdir x) eller fil (touch x, New-Item x).", function (arg) {
    var typ = param(arg, ["-itemtype", "-type"], true);
    param(arg, ["-p", "-force"], false);
    var namn = arg.filter(function (a) { return !/^-/.test(a); })[0];
    if (!namn) throw new Fel("Vad ska den heta?");
    var arMapp = this === "mapp" || (typ && /dir/i.test(typ));
    var v = losVag(namn, false), m = v && nod(v.slice(0, -1));
    if (!m || m.typ !== "mapp") throw new Fel("Mappen finns inte: " + namn);
    var n = v[v.length - 1];
    if (m.barn[n]) return null;
    m.barn[n] = arMapp ? TD.mapp({}) : TD.fil("");
    return null;
  });
  // mkdir/md ska skapa mappar
  K.mkdir = K.md = function (arg) { return K["new-item"].call("mapp", arg); };
  def("rm del erase remove-item ri rmdir rd", "Tar bort filer: rm fil.txt, Remove-Item Temp\\*.tmp, rm -r mapp", function (arg) {
    var rek = param(arg, ["-r", "-rf", "-fr", "-recurse", "/s"], false);
    param(arg, ["-force", "-f", "/q"], false);
    if (arg.join(" ").replace(/\s/g, "") === "/" || /^(c:)?[\\\/]\*?$/i.test(arg[0] || "")) return paniken();
    if (!arg.length) throw new Fel("Vad ska tas bort?");
    var borta = 0;
    arg.forEach(function (a) {
      var traffar = matchaVag(a);
      if (!traffar.length) throw new Fel((skal === "ps" ? "Remove-Item: Hittar inte sökvägen '" : "rm: cannot remove '") + a + "'");
      traffar.forEach(function (v) {
        if (v.length <= 2) throw new Fel("Den mappen är skyddad, prova något mindre viktigt 🙂");
        var n = nod(v);
        if (n.typ === "mapp" && Object.keys(n.barn).length && !rek) throw new Fel(skal === "ps" ? "Mappen är inte tom. Lägg till -Recurse." : "rm: " + a + ": Is a directory (använd rm -r)");
        delete nod(v.slice(0, -1)).barn[v[v.length - 1]];
        borta++;
      });
    });
    return skal === "bash" ? null : text(borta + " objekt borttagna.");
  });
  def("cp copy copy-item mv move move-item ren rename-item", "Kopierar (cp a b) eller flyttar (mv a b).", function (arg, inn, info) {
    param(arg, ["-r", "-recurse", "-force"], false);
    var namn = this && this.namn;
    if (arg.length < 2) throw new Fel("Skriv både vad och vart: cp a.txt b.txt");
    var fran = losVag(arg[0], true), n = fran && nod(fran);
    if (!n) throw new Fel("Hittar inte " + arg[0]);
    var till = losVag(arg[1], false), m = till && nod(till);
    if (m && m.typ === "mapp") till = till.concat(fran[fran.length - 1]);
    var foralder = till && nod(till.slice(0, -1));
    if (!foralder || foralder.typ !== "mapp") throw new Fel("Mappen finns inte: " + arg[1]);
    foralder.barn[till[till.length - 1]] = n.typ === "fil" ? TD.fil(n.text, n.storlek) : JSON.parse(JSON.stringify(n));
    if (info && info.flytta) delete nod(fran.slice(0, -1)).barn[fran[fran.length - 1]];
    return null;
  });
  ["mv", "move", "move-item", "ren", "rename-item"].forEach(function (k) { var f = K.cp; K[k] = function (a, i) { return f(a, i, { flytta: true }); }; });
  def("echo write-output write-host print", "Skriver ut text: echo hej > fil.txt", function (arg) {
    var t = arg.join(" ").replace(/\$env:(\w+)|\$(\w+)/gi, function (m, a, b) {
      var v = (a || b).toUpperCase();
      return { USERNAME: "gast", USER: "gast", COMPUTERNAME: D.namn, HOME: fullVag(hemVag()), USERPROFILE: fullVag(hemVag()), SHELL: "/bin/bash", PWD: fullVag(cwd), PSVERSIONTABLE: "7.4.6", TEMP: fullVag(hemVag().concat(skal === "ps" ? ["AppData", "Local", "Temp"] : [".cache", "tmp"])), OS: skal === "ps" ? "Windows_NT" : "Linux" }[v] || "";
    });
    return text(t);
  });
  def("find", "Letar filer: find . -name \"*.txt\"", function (arg) {
    var monster = param(arg, ["-name", "-iname"], true) || "*";
    var vag = arg[0] ? losVag(arg[0], true) : cwd.slice(), m = vag && nod(vag);
    if (!m) throw new Fel("find: '" + arg[0] + "': No such file or directory");
    var re = new RegExp("^" + monster.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", "i"), ut = [];
    (function leta(mm, s) { Object.keys(mm.barn).forEach(function (n) { var b = mm.barn[n]; if (re.test(n)) ut.push(s + "/" + n); if (b.typ === "mapp") leta(b, s + "/" + n); }); })(m, arg[0] || ".");
    return text(ut);
  });

  /* Textverktyg: tar emot text (eller tabeller) från en pipe */
  function innText(inn, arg) {
    if (inn) return somText(inn).filter(function (r, i) { return !(inn.rader && i < 1 && false); });
    if (arg && arg.length) { var r = K.cat(arg.slice()); return r.text; }
    throw new Fel("Ge mig en fil eller skicka in text med |, till exempel: ls | grep txt");
  }
  def("grep select-string sls findstr", "Söker efter ord: cat fil | grep ord, Get-Service | Select-String Spooler", function (arg, inn) {
    var i = param(arg, ["-i"], false), v = param(arg, ["-v"], false);
    param(arg, ["-simplematch"], false);
    var pat = param(arg, ["-pattern"], true);
    if (pat === null) pat = arg.shift();
    if (pat == null) throw new Fel("Vad ska jag söka efter?");
    var rader = innText(inn, arg);
    var re; try { re = new RegExp(pat, (i || skal === "ps") ? "i" : ""); } catch (e) { re = new RegExp(pat.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"); }
    var traff = rader.filter(function (r) { return re.test(r) !== !!v; });
    if (!traff.length) return { text: [], misslyckat: true };
    return { html: traff.map(function (r) { return v ? tvatta(r) : tvatta(r).replace(new RegExp(pat.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), function (m) { return '<span class="gul">' + m + "</span>"; }); }), text: traff };
  });
  // Antal rader: -n 5 eller den korta formen -5
  function antalRader(arg) {
    var n = param(arg, ["-n"], true);
    if (n == null) for (var i = 0; i < arg.length; i++) if (/^-\d+$/.test(arg[i])) { n = arg[i].slice(1); arg.splice(i, 1); break; }
    return +(n || 10);
  }
  def("head", "Första raderna: head -n 5 (eller head -5)", function (arg, inn) { var n = antalRader(arg); return text(innText(inn, arg).slice(0, n)); });
  def("tail", "Sista raderna: tail -n 5 (eller tail -5)", function (arg, inn) { var n = antalRader(arg); return text(innText(inn, arg).slice(-n)); });
  def("wc", "Räknar rader: ls | wc -l", function (arg, inn) {
    param(arg, ["-l"], false); var r = innText(inn, arg);
    return text(String(r.filter(function (x) { return x !== ""; }).length));
  });
  def("sort", "Sorterar rader (bash). I PowerShell: Sort-Object", function (arg, inn) {
    var rev = param(arg, ["-r"], false); var r = innText(inn, arg).slice().sort(); if (rev) r.reverse(); return text(r);
  });
  def("uniq", "Tar bort dubbletter som står efter varandra.", function (arg, inn) { return text(innText(inn, arg).filter(function (x, i, a) { return x !== a[i - 1]; })); });
  def("clear cls clear-host", "Rensar skärmen.", function () { ut.innerHTML = ""; return null; });
  def("history h get-history", "Visar dina tidigare kommandon.", function () { return text(historik.map(function (h, i) { return ("   " + (i + 1)).slice(-4) + "  " + h; })); });

  /* ---------- 4d. PowerShell-pipes ---------- */
  function vardet(r, prop) {
    if (prop == null) return r;
    var k = Object.keys(r).filter(function (x) { return x.toLowerCase() === String(prop).toLowerCase(); })[0];
    return k ? r[k] : undefined;
  }
  function jamfor(a, op, b) {
    var na = parseFloat(a), nb = parseFloat(b), num = !isNaN(na) && !isNaN(nb) && /^-?[\d.]+$/.test(String(b));
    a = String(a == null ? "" : a);
    switch (op) {
      case "eq": return num ? na === nb : a.toLowerCase() === String(b).toLowerCase();
      case "ne": return num ? na !== nb : a.toLowerCase() !== String(b).toLowerCase();
      case "gt": return num ? na > nb : a > b;
      case "lt": return num ? na < nb : a < b;
      case "ge": return num ? na >= nb : a >= b;
      case "le": return num ? na <= nb : a <= b;
      case "like": return new RegExp("^" + String(b).replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", "i").test(a);
      case "notlike": return !jamfor(a, "like", b);
      case "match": return new RegExp(b, "i").test(a);
    }
    throw new Fel("Okänd jämförelse -" + op + ". Använd -eq, -ne, -gt, -lt, -like eller -match");
  }
  function kravRader(inn, namn) {
    if (!inn || !inn.rader) throw new Fel(namn + " behöver objekt från ett PowerShell-kommando, till exempel: Get-Service | " + namn + " ...");
    return inn.rader;
  }
  def("where-object where ?", "Filtrerar: Get-Service | Where-Object Status -eq Stopped", function (arg, inn) {
    var rader = kravRader(inn, "Where-Object");
    var s = arg.join(" ").replace(/^\{|\}$/g, "").trim();
    var m = s.match(/^\$?_?\.?\$?([\w]+)\s+-(\w+)\s+["']?(.*?)["']?$/i) || s.match(/^-?property\s+(\w+)\s+-(\w+)\s+["']?(.*?)["']?$/i);
    if (!m) throw new Fel("Skriv till exempel: Where-Object Status -eq Running   eller   Where-Object { $_.CPU -gt 100 }");
    var prop = m[1].replace(/^_\./, ""), op = m[2].toLowerCase().replace(/^c/, ""), v = m[3];
    return { rader: rader.filter(function (r) { return jamfor(vardet(r, prop), op, v); }), kol: inn.kol, lista: inn.lista };
  });
  def("select-object select", "Väljer kolumner eller antal: Select-Object Name,CPU -First 3", function (arg, inn) {
    var rader = kravRader(inn, "Select-Object");
    var forsta = param(arg, ["-first"], true), sista = param(arg, ["-last"], true);
    var exp = param(arg, ["-expandproperty", "-expand"], true);
    var prop = param(arg, ["-property"], true) || arg.join(" ");
    var kol = prop ? prop.split(/\s*,\s*|\s+/).filter(Boolean).map(function (p) { return Object.keys(rader[0] || {}).filter(function (k) { return k.toLowerCase() === p.toLowerCase(); })[0] || p; }) : inn.kol;
    if (kol && kol.length === 1 && kol[0] === "*") kol = Object.keys(rader[0] || {});
    var r = rader.slice();
    if (forsta) r = r.slice(0, +forsta);
    if (sista) r = r.slice(-sista);
    if (exp) return text(r.map(function (x) { return String(vardet(x, exp)); }));
    return { rader: r, kol: kol, lista: inn.lista };
  });
  def("sort-object", "Sorterar: Get-Process | Sort-Object CPU -Descending", function (arg, inn) {
    var rader = kravRader(inn, "Sort-Object").slice();
    var ned = param(arg, ["-descending", "-desc"], false);
    var prop = param(arg, ["-property"], true) || arg[0];
    rader.sort(function (a, b) {
      var x = vardet(a, prop), y = vardet(b, prop);
      var r = (typeof x === "number" && typeof y === "number") ? x - y : String(x).localeCompare(String(y));
      return ned ? -r : r;
    });
    return { rader: rader, kol: inn.kol, lista: inn.lista };
  });
  K.sort = (function (bashSort) { return function (arg, inn, info) { return inn && inn.rader ? K["sort-object"](arg, inn, info) : bashSort(arg, inn, info); }; })(K.sort);
  def("measure-object measure", "Räknar: Get-Process | Measure-Object, eller -Property CPU -Sum", function (arg, inn) {
    var rader = inn && inn.rader ? inn.rader : somText(inn).map(function (r) { return { Rad: r }; });
    var prop = param(arg, ["-property"], true), sum = param(arg, ["-sum"], false), medel = param(arg, ["-average"], false), max = param(arg, ["-maximum"], false);
    var res = { Count: rader.length };
    if (prop) {
      var v = rader.map(function (r) { return parseFloat(vardet(r, prop)) || 0; });
      if (sum) res.Sum = +v.reduce(function (a, b) { return a + b; }, 0).toFixed(2);
      if (medel) res.Average = +(v.reduce(function (a, b) { return a + b; }, 0) / (v.length || 1)).toFixed(2);
      if (max) res.Maximum = Math.max.apply(null, v);
      res.Property = prop;
    }
    return { rader: [res], lista: true };
  });
  def("format-list fl", "Visar varje objekt som en lista.", function (arg, inn) {
    var rader = kravRader(inn, "Format-List"); var kol = arg.length ? arg.join(" ").split(/\s*,\s*|\s+/) : null;
    if (kol && kol[0] === "*") kol = null;
    return { rader: rader, kol: kol || (inn.alla ? null : inn.kol && inn.kol.length > 4 ? inn.kol : null), lista: true };
  });
  def("format-table ft", "Visar objekten som tabell.", function (arg, inn) { var rader = kravRader(inn, "Format-Table"); return { rader: rader, kol: arg.length ? arg.join(" ").split(/\s*,\s*|\s+/) : inn.kol }; });
  def("out-string out-host", "Gör om till text.", function (arg, inn) { return { text: somText(inn) }; });

  /* ---------- 4e. System ---------- */
  def("whoami", "Vem är inloggad? whoami /groups visar grupperna.", function (arg) {
    if (/groups|all/i.test(arg[0] || "")) return { rader: [{ Grupp: "iskalldrake\\Gäster", Typ: "Lokal grupp" }, { Grupp: "BUILTIN\\Users", Typ: "Inbyggd" }, { Grupp: "Helpdesk-elever", Typ: "Låtsas" }] };
    return { html: [tvatta(skal === "ps" ? "iskalldrake\\gast" : "gast"), farg("dov", "Du är gäst på Hannes dator. Hannes själv: blivande IT-supporttekniker, studerar till CompTIA A+.")] };
  });
  def("hostname", "Datorns namn.", function () { return text(skal === "ps" ? D.namn : "iskalldrake"); });
  def("uname", "Info om Linux-kärnan: uname -a", function (arg) { return text(/a/.test(arg[0] || "") ? "Linux iskalldrake 6.8.0-49-generic #49-Ubuntu SMP x86_64 GNU/Linux" : "Linux"); });
  def("systeminfo get-computerinfo", "Information om datorn.", function () {
    return { rader: [{ "Värdnamn": D.namn, "OS": "Windows 11 Pro 24H2 + Ubuntu 24.04 (WSL)", "Processor": "Nyfiken Core i9 (låtsas)", "Minne": "16 384 MB", "Domän": "oresund.local", "Upptid": upptid(), "Ägare": "Hannes" }], lista: true };
  });
  function upptid() { var s = Math.floor((Date.now() - D.startad) / 1000); return Math.floor(s / 60) + " min " + (s % 60) + " s"; }   // sedan sidan laddades
  def("uptime", "Hur länge datorn (och Hannes sajt) varit igång.", function () { return text("up " + upptid() + " (sajten: " + (P.uptimeText ? P.uptimeText() : "?") + " sedan första commit)"); });
  def("date get-date", "Dagens datum och tid.", function () { return text(new Date().toLocaleString("sv-SE")); });
  def("neofetch fastfetch", "Systeminfo med logga.", function () {
    var c = function (t) { return farg("cyan", t); };
    return { html: [
      c("   _   _ ") + "  " + farg("p", "gast") + "@" + farg("p", "iskalldrake"),
      c("  | | | |") + "  ----------------------",
      c("  | |_| |") + "  OS: Windows 11 + Ubuntu 24.04",
      c("  |  _  |") + "  Skal: " + (skal === "ps" ? "PowerShell 7.4" : "bash 5.2"),
      c("  |_| |_|") + "  Ägare: Hannes · mål IT-support",
      "            Studerar: CompTIA A+",
      "            Projekt: " + document.querySelectorAll(".kort-rutnat .kort").length + " · Ärenden lösta: " + losta().length + "/" + TD.arenden.length,
      "            Uptime: " + tvatta(P.uptimeText ? P.uptimeText() : "?")
    ] };
  });
  function processRader() { return D.processer.map(function (p) { return { Name: p.Name, Id: p.Id, CPU: +p.CPU.toFixed(1), "WS(MB)": p.MB }; }); }
  def("get-process gps tasklist", "Visar processer: Get-Process | Sort-Object CPU -Descending", function (arg) {
    var namn = param(arg, ["-name"], true) || arg[0];
    var r = processRader();
    if (namn) { r = r.filter(function (p) { return jamfor(p.Name, "like", namn); }); if (!r.length) throw new Fel("Get-Process: Hittar ingen process med namnet '" + namn + "'."); }
    return { rader: r, kol: ["Name", "Id", "CPU", "WS(MB)"] };
  });
  def("ps", "Processer i bash: ps aux. I PowerShell är ps samma som Get-Process.", function (arg, inn, info) {
    if (skal === "ps") return K["get-process"](arg, inn, info);
    var tot = D.processer.reduce(function (s, p) { return s + p.CPU; }, 0);
    return text(["USER    PID %CPU  %MEM COMMAND"].concat(D.processer.map(function (p) {
      return ((/^(System|svchost)$/.test(p.Name) ? "root" : "gast") + "          ").slice(0, 6) + ("     " + p.Id).slice(-5) + " " + ("    " + (p.CPU / tot * 100).toFixed(1)).slice(-4) + " " + ("     " + (p.MB / 163.84).toFixed(1)).slice(-5) + " " + p.Name.toLowerCase();
    })));
  });
  function stoppa(pred, beskr) {
    var fore = D.processer.length;
    var traff = D.processer.filter(pred);
    if (!traff.length) throw new Fel("Hittar ingen process " + beskr);
    if (traff.some(function (p) { return p.Name === "System"; })) throw new Fel("Åtkomst nekad. System-processen går inte att stoppa (som tur är).");
    D.processer = D.processer.filter(function (p) { return !pred(p); });
    if (traff.some(function (p) { return p.Name === "explorer"; })) {
      setTimeout(function () { D.processer.push({ Name: "explorer", Id: 4121, CPU: 0.4, MB: 120 }); skriv(farg("dov", "(Aktivitetsfältet blinkade till och explorer startade om av sig själv.)"), true); }, 1200);
    }
    return fore - D.processer.length;
  }
  def("stop-process spps kill taskkill pkill killall", "Stoppar en process: Stop-Process -Name x, kill PID, taskkill /IM x.exe /F", function (arg) {
    var id = param(arg, ["-id", "/pid"], true), namn = param(arg, ["-name", "/im"], true);
    param(arg, ["-force", "/f", "-9", "-f"], false);
    var rest = arg.filter(function (a) { return !/^[-\/]/.test(a); })[0];
    if (!id && !namn && rest) { if (/^\d+$/.test(rest)) id = rest; else namn = rest; }
    if (!id && !namn) throw new Fel("Vilken process? Skriv -Name eller -Id (bash: kill PID)");
    var n = id ? stoppa(function (p) { return String(p.Id) === String(id); }, "med Id " + id) : stoppa(function (p) { return p.Name.toLowerCase() === String(namn).toLowerCase().replace(/\.exe$/, ""); }, "som heter " + namn);
    return skal === "ps" ? text("Stoppade " + n + " process" + (n > 1 ? "er" : "") + ".") : null;
  });
  def("get-service gsv", "Visar tjänster: Get-Service, Get-Service Spooler", function (arg) {
    var namn = param(arg, ["-name"], true) || arg[0];
    var r = D.tjanster.map(function (t) { return { Status: t.Status, Name: t.Name, DisplayName: t.DisplayName, StartType: t.StartType }; });
    if (namn) { r = r.filter(function (t) { return jamfor(t.Name, "like", namn) || jamfor(t.DisplayName, "like", namn); }); if (!r.length) throw new Fel("Get-Service: Hittar ingen tjänst med namnet '" + namn + "'."); }
    return { rader: r, kol: ["Status", "Name", "DisplayName"] };
  });
  function tjanstAndra(namn, nytt, omstart) {
    var t = TD.tjanst(D, namn);
    if (!t) throw new Fel((skal === "ps" ? "Hittar ingen tjänst med namnet '" : "Failed: Unit ") + namn + (skal === "ps" ? "'." : ".service not found."));
    t.Status = nytt;
    return t;
  }
  def("start-service sasv", "Startar en tjänst: Start-Service Spooler", function (arg) { tjanstAndra(param(arg, ["-name"], true) || arg[0], "Running"); return null; });
  def("stop-service spsv", "Stoppar en tjänst: Stop-Service Spooler", function (arg) { tjanstAndra(param(arg, ["-name"], true) || arg[0], "Stopped"); return null; });
  def("restart-service", "Startar om en tjänst: Restart-Service Spooler", function (arg) {
    var t = tjanstAndra(param(arg, ["-name"], true) || arg[0], "Running");
    return { html: [farg("gul", "VARNING: Väntar på att tjänsten '" + t.DisplayName.replace(/ \(.*\)$/, "") + " (" + t.Name + ")' ska starta...")] };
  });
  def("net", "Gamla Windows-kommandon: net start spooler, net stop spooler, net user", function (arg) {
    var vad = (arg[0] || "").toLowerCase();
    if (vad === "start" || vad === "stop") {
      if (!arg[1]) return text(["Följande tjänster körs:"].concat(D.tjanster.filter(function (t) { return t.Status === "Running"; }).map(function (t) { return "   " + t.DisplayName; })));
      var t = tjanstAndra(arg[1], vad === "start" ? "Running" : "Stopped");
      return text(t.DisplayName + (vad === "start" ? " har startats." : " har stoppats."));
    }
    if (vad === "user") {
      if (arg[1]) { var u = D.ad.filter(function (x) { return x.SamAccountName.toLowerCase() === arg[1].toLowerCase() || arg[1].toLowerCase() === "gast"; })[0]; if (!u) throw new Fel("Användarnamnet hittades inte."); return text(["Användarnamn           " + u.SamAccountName, "Fullständigt namn     " + u.Name, "Kontot är aktivt       " + (u.Enabled === "True" ? "Ja" : "Nej"), "Utelåst               " + (u.LockedOut === "True" ? "Ja" : "Nej")]); }
      return text(["Användarkonton för \\\\" + D.namn, "-------------------------------------------", D.ad.map(function (u) { return u.SamAccountName; }).join("   "), "Kommandot har slutförts."]);
    }
    throw new Fel("Prova: net start, net stop spooler, net user");
  });
  def("systemctl service", "Tjänster i Linux: systemctl status nginx, sudo systemctl restart cups", function (arg) {
    var vad = (arg[0] || "").toLowerCase(), namn = arg[1];
    if (this && this.service) { namn = arg[0]; vad = arg[1] || "status"; }   // service nginx status (omvänd ordning)
    if (vad === "list-units" || !vad) return text(D.tjanster.map(function (t) { return (t.Linux + ".service                    ").slice(0, 30) + (t.Status === "Running" ? "loaded active running " : "loaded inactive dead  ") + t.DisplayName; }));
    if (!namn) throw new Fel("Vilken tjänst? systemctl status nginx");
    var t = TD.tjanst(D, namn);
    if (!t) throw new Fel("Unit " + namn + ".service could not be found.");
    if (vad === "status") {
      var kor = t.Status === "Running";
      return { html: [(kor ? farg("p", "●") : farg("fel", "×")) + " " + tvatta(t.Linux + ".service - " + t.DisplayName),
        "     Loaded: loaded (/lib/systemd/system/" + tvatta(t.Linux) + ".service; enabled)",
        "     Active: " + (kor ? farg("p", "active (running)") + " since " + new Date(D.startad).toLocaleTimeString("sv-SE") : farg("fel", "failed") + " (Result: signal)")] };
    }
    if (/^(start|restart|reload)$/.test(vad)) { if (!this || this.sudo !== true) throw new Fel("Failed to " + vad + " " + namn + ".service: Interactive authentication required. (Prova med sudo framför)"); t.Status = "Running"; return null; }
    if (vad === "stop") { if (!this || this.sudo !== true) throw new Fel("Failed to stop: Access denied. (Prova med sudo framför)"); t.Status = "Stopped"; return null; }
    throw new Fel("Okänt: systemctl " + vad + ". Prova status, start, stop eller restart.");
  });
  K.service = function (a, i, f) { return HJALP_SERVICE.call({ service: true, sudo: !!(this && this.sudo === true) }, a, i, f); };   // behåller sudo
  var HJALP_SERVICE = K.systemctl;
  def("journalctl", "Loggar i Linux: journalctl -u nginx", function (arg) {
    var u = param(arg, ["-u"], true);
    if (u && /nginx/.test(u)) { var l = nod(["var", "log", "nginx", "error.log"]); return text(l.text ? l.text.trim().split("\n") : ["-- No entries --"]); }
    return text(nod(["var", "log", "syslog"]).text.trim().split("\n"));
  });
  def("get-eventlog get-winevent", "Händelseloggen i Windows: Get-EventLog -LogName System -Newest 5", function (arg) {
    var r = [
      { Index: 4021, Time: "dec 04 08:00", EntryType: "Information", Source: "Service Control Manager", Message: "Tjänsten Windows Update startades." },
      { Index: 4022, Time: "dec 04 08:00", EntryType: "Information", Source: "Dhcp-Client", Message: "Adressen " + D.natet.ip + " tilldelades." }
    ];
    if (D.natet.ip.indexOf("169.254") === 0) r.push({ Index: 4023, Time: "dec 04 12:31", EntryType: "Warning", Source: "Dhcp-Client", Message: "Fick inget svar från DHCP-servern. Använder APIPA." });
    if (TD.tjanst(D, "Spooler").Status === "Stopped") r.push({ Index: 4024, Time: "dec 04 13:02", EntryType: "Error", Source: "Service Control Manager", Message: "Tjänsten Print Spooler avslutades oväntat." });
    if (D.ad[0].LockedOut === "True") r.push({ Index: 4740, Time: "dec 04 13:15", EntryType: "Warning", Source: "Security", Message: "Ett användarkonto låstes: anna.berg" });
    var n = param(arg, ["-newest", "-maxevents"], true);
    r.reverse(); if (n) r = r.slice(0, +n);
    return { rader: r, kol: ["Index", "Time", "EntryType", "Source", "Message"] };
  });
  function diskRad() {
    var anv = TD.diskAnvandGB(D), tot = D.disk.storlekGB;
    return { anv: anv, tot: tot, ledig: tot - anv, proc: Math.round(anv / tot * 100) };
  }
  def("get-psdrive get-volume", "Diskar: Get-PSDrive C", function () {
    var d = diskRad();
    return { rader: [{ Name: "C", "Used (GB)": d.anv.toFixed(1), "Free (GB)": d.ledig.toFixed(1), Provider: "FileSystem", Root: "C:\\" }], kol: ["Name", "Used (GB)", "Free (GB)", "Provider", "Root"] };
  });
  def("df", "Diskar i bash: df -h", function () {
    var d = diskRad();
    return { html: ["Filesystem      Size  Used Avail Use% Mounted on", "/dev/nvme0n1p2  " + d.tot + "G  " + Math.round(d.anv) + "G  " + Math.round(d.ledig) + "G  " + (d.proc > 90 ? farg("fel", d.proc + "%") : d.proc + "%") + " /"] };
  });
  def("du", "Hur mycket en mapp tar: du -sh ~/.cache/tmp", function (arg) {
    param(arg, ["-sh", "-s", "-h"], false);
    var v = arg[0] ? losVag(arg[0], true) : cwd.slice(), n = v && nod(v);
    if (!n) throw new Fel("du: cannot access '" + arg[0] + "'");
    return text(storlekText(n.typ === "fil" ? n.storlek : TD.mappStorlek(n)) + "\t" + (arg[0] || "."));
  });
  def("free", "Minne i bash: free -h", function () { return text(["               total        used        free", "Mem:            16Gi        " + (D.processer.some(function (p) { return p.Name === "kryptograv"; }) ? "15Gi        0.4Gi" : "6.1Gi        9.1Gi"), "Swap:          2.0Gi        0.0Gi       2.0Gi"]); });

  /* ---------- 4f. Nätverk ---------- */
  function apipa() { return D.natet.ip.indexOf("169.254") === 0; }
  def("ipconfig", "Nätverksinställningar: ipconfig, ipconfig /all, /renew, /release, /flushdns, /displaydns", function (arg) {
    var v = (arg[0] || "").toLowerCase();
    if (v === "/flushdns") { D.dnsCache = {}; return text(["Windows IP-konfiguration", "", "DNS-matchningscachen har tömts."]); }
    if (v === "/displaydns") {
      var k = Object.keys(D.dnsCache);
      return text(["Windows IP-konfiguration", ""].concat(k.length ? k.map(function (n) { return "    " + n + "\n    ----------------------------------------\n    Post . . . . . . . . : " + D.dnsCache[n] + "\n"; }) : ["    (cachen är tom)"]));
    }
    if (v === "/release") { D.natet.ip = "0.0.0.0"; D.natet.gw = ""; D.natet.dns = ""; return text(["Windows IP-konfiguration", "", "Ethernet-kort Ethernet:", "   IPv4-adress . . . . . . . . . : 0.0.0.0 (släppt)"]); }
    if (v === "/renew") {
      skriv("Windows IP-konfiguration");
      return vanta(900, function () {
        D.natet.ip = "10.0.0.42"; D.natet.mask = "255.255.255.0"; D.natet.gw = "10.0.0.1"; D.natet.dns = "10.0.0.1";
        visa(K.ipconfig([]));
      }, "Ber DHCP-servern om en ny adress …");
    }
    var rader = ["", "Windows IP-konfiguration", ""];
    if (v === "/all") rader.push("   Värdnamn  . . . . . . . . . . : " + D.namn, "   Primärt DNS-suffix  . . . . . : oresund.local", "");
    rader.push("Ethernet-kort Ethernet:", "");
    if (v === "/all") rader.push("   Beskrivning . . . . . . . . . : Intel(R) Ethernet Connection", "   Fysisk adress . . . . . . . . : " + D.natet.mac, "   DHCP aktiverat. . . . . . . . : Ja");
    rader.push("   IPv4-adress . . . . . . . . . : " + D.natet.ip + (apipa() ? "  (Autokonfiguration)" : ""));
    rader.push("   Nätmask . . . . . . . . . . . : " + D.natet.mask);
    rader.push("   Standard-gateway. . . . . . . : " + D.natet.gw);
    if (v === "/all") rader.push("   DHCP-server . . . . . . . . . : " + (apipa() ? "" : D.natet.dhcp), "   DNS-servrar . . . . . . . . . : " + D.natet.dns);
    return text(rader);
  });
  def("ip ifconfig", "Nätverk i Linux: ip a, ip route", function (arg) {
    var v = (arg[0] || "a").toLowerCase();
    var bits = D.natet.mask === "255.255.255.0" ? 24 : 16;
    if (/^r/.test(v)) return text(D.natet.gw ? ["default via " + D.natet.gw + " dev eth0 proto dhcp", "10.0.0.0/24 dev eth0 proto kernel scope link src " + D.natet.ip] : ["169.254.0.0/16 dev eth0 scope link"]);
    return { html: ["1: lo: &lt;LOOPBACK,UP&gt; mtu 65536", "    inet 127.0.0.1/8 scope host lo",
      "2: eth0: &lt;BROADCAST,MULTICAST,UP&gt; mtu 1500", "    link/ether " + D.natet.mac.replace(/-/g, ":").toLowerCase(),
      "    inet " + (apipa() ? farg("fel", D.natet.ip + "/" + bits) : farg("cyan", D.natet.ip + "/" + bits)) + " brd " + (apipa() ? "169.254.255.255" : "10.0.0.255") + " scope global eth0"] };
  });
  def("dhclient", "Ber DHCP om ny adress i Linux (kräver sudo).", function () {
    if (!this || this.sudo !== true) throw new Fel("dhclient: Permission denied. (Prova: sudo dhclient)");
    return vanta(900, function () { D.natet.ip = "10.0.0.42"; D.natet.mask = "255.255.255.0"; D.natet.gw = "10.0.0.1"; D.natet.dns = "10.0.0.1"; skriv("DHCPACK of 10.0.0.42 from 10.0.0.1"); }, "DHCPDISCOVER on eth0 to 255.255.255.255 port 67");
  });
  def("nmcli", "NetworkManager: nmcli device status, sudo nmcli networking off/on", function (arg) {
    if (/connection|con|networking/.test(arg[0] || "") && /up|on/.test(arg.join(" "))) { if (!this || this.sudo !== true) throw new Fel("Error: Not authorized. (Prova med sudo)"); D.natet.ip = "10.0.0.42"; D.natet.mask = "255.255.255.0"; D.natet.gw = "10.0.0.1"; D.natet.dns = "10.0.0.1"; return text("Connection successfully activated"); }
    return text(["DEVICE  TYPE      STATE      CONNECTION", "eth0    ethernet  " + (apipa() ? "connecting " : "connected  ") + "Kabel 1", "lo      loopback  connected  lo"]);
  });
  function slaUpp(namn) {
    namn = String(namn || "").toLowerCase();
    if (/^\d+\.\d+\.\d+\.\d+$/.test(namn)) return namn;
    if (namn === "localhost") return "127.0.0.1";
    var h = D.hosts.text.split("\n").filter(function (r) { return r && r[0] !== "#"; }).map(function (r) { return r.trim().split(/\s+/); }).filter(function (r) { return r.slice(1).indexOf(namn) >= 0; })[0];
    if (h) return h[0];
    if (D.dnsCache[namn] || D.dnsCache[namn + ".oresund.local"]) return D.dnsCache[namn] || D.dnsCache[namn + ".oresund.local"];
    if (!D.natet.dns) return null;
    var ip = D.dnsServer[namn] || D.dnsServer[namn + ".oresund.local"];
    if (ip) D.dnsCache[D.dnsServer[namn] ? namn : namn + ".oresund.local"] = ip;   // datorn kommer ihåg svaret
    return ip || null;
  }
  function nar(ip) {
    if (ip === "127.0.0.1") return true;
    if (apipa() || !D.natet.gw) return false;
    if (ip === "10.0.0.99") return false;                            // gamla intranätsservern finns inte längre
    return true;
  }
  def("ping test-connection", "Testar om en dator svarar: ping 10.0.0.1, ping google.com", function (arg, inn, info) {
    var n = +(param(arg, ["-n", "-c", "-count"], true) || 4);
    if (param(arg, ["-t"], false)) n = 10;           // -t = "för alltid" i Windows. Här max 10, Ctrl+C stoppar
    var mal = arg.join(" ") || "10.0.0.1";
    if (/arbetsgivare|chef|rekryt/i.test(mal)) {
      return vantaRader(["Pinging " + mal + " with 32 bytes of data:", "Reply from " + mal + ": bytes=32 time=12ms TTL=64", "Reply from " + mal + ": bytes=32 time=9ms TTL=64", "", '<span class="p">Anslutningen fungerar. Hör av dig, så svarar jag snabbare än 12 ms.</span>'], 380, info, true);
    }
    var ip = slaUpp(mal);
    if (!ip) return { html: [farg("fel", "Ping-begäran kunde inte hitta värden " + mal + ". Kontrollera namnet och försök igen.")], misslyckat: true };
    var rader = [(skal === "ps" ? "Pinging " : "PING ") + mal + (ip !== mal ? " [" + ip + "]" : "") + " with 32 bytes of data:"];
    var ok = 0;
    for (var i = 0; i < Math.min(n, 10); i++) {
      if (nar(ip)) { ok++; rader.push("Reply from " + ip + ": bytes=32 time=" + (ip === "127.0.0.1" ? "<1" : 2 + Math.floor(Math.random() * (ip.indexOf("10.") === 0 ? 4 : 24))) + "ms TTL=" + (ip.indexOf("10.") === 0 ? 128 : 57)); }
      else rader.push(apipa() ? "PING: transmit failed. General failure." : "Request timed out.");
    }
    rader.push("", "Ping statistics for " + ip + ":", "    Packets: Sent = " + Math.min(n, 10) + ", Received = " + ok + ", Lost = " + (Math.min(n, 10) - ok) + " (" + Math.round((1 - ok / Math.min(n, 10)) * 100) + "% loss)");
    return vantaRader(rader.map(tvatta), 400, info, true);
  });
  def("tracert traceroute tracepath", "Följer vägen till en dator: tracert google.com", function (arg, inn, info) {
    var mal = arg[0] || "hannes";
    if (/^hannes$/i.test(mal)) {
      var hopp = ["10.0.0.1  routern hemma", "nyfikenhet.local", "felsokning.sixsteps.net", "kaffe.bryggare.se", "comptia-aplus.studier", "hannes  [mål]"];
      return vantaRader(["Tracing route to hannes over a maximum of 30 hops:", ""].concat(hopp.map(function (h, i) { return "  " + (i + 1) + "    " + (3 + i * 4) + " ms    " + h; }), ["", "Trace complete."]).map(tvatta), 300, info, true);
    }
    var ip = slaUpp(mal);
    if (!ip) throw new Fel("Kunde inte hitta målsystemets namn " + mal + ".");
    var r = ["Tracing route to " + mal + " [" + ip + "] over a maximum of 30 hops:", ""];
    if (!nar(ip)) r.push("  1     *        *        *     Request timed out.", "  2     *        *        *     Request timed out.");
    else if (ip.indexOf("10.0.0.") === 0) r.push("  1    <1 ms    <1 ms    <1 ms  " + ip);
    else r.push("  1    <1 ms    <1 ms    <1 ms  10.0.0.1", "  2     4 ms     3 ms     4 ms  isp-gw.example.net", "  3     9 ms     8 ms     9 ms  stockholm-ix.example.net", "  4    11 ms    12 ms    11 ms  " + ip);
    r.push("", "Trace complete.");
    return vantaRader(r.map(tvatta), 320, info, true);
  });
  def("nslookup resolve-dnsname dig host", "Frågar DNS-servern: nslookup intranat.oresund.local", function (arg) {
    param(arg, ["+short", "-type"], false);
    var namn = String(arg[0] || "").toLowerCase();
    if (!namn) throw new Fel("Vilket namn? nslookup github.com");
    if (!D.natet.dns) return { html: [farg("fel", "DNS request timed out. Ingen DNS-server är inställd.")], misslyckat: true };
    var full = D.dnsServer[namn] ? namn : namn + ".oresund.local";
    var ip = D.dnsServer[full];
    var server = ["Server:  dc01.oresund.local", "Address:  " + D.natet.dns, ""];
    if (!ip) return text(server.concat(["*** dc01.oresund.local hittar inte " + namn + ": Non-existent domain"]));
    if (this && this.namn === "resolve") return { rader: [{ Name: full, Type: "A", TTL: 3600, IPAddress: ip }] };
    return text(server.concat(["Namn:    " + full, "Address:  " + ip]));
  });
  K["resolve-dnsname"] = function (a, i) { return HJALP_NS.call({ namn: "resolve" }, a, i); };
  var HJALP_NS = K.nslookup;
  def("resolvectl systemd-resolve", "DNS i Linux: resolvectl flush-caches", function (arg) {
    if (/flush/.test(arg[0] || "")) { D.dnsCache = {}; return null; }
    return text(["Global", "  Current DNS Server: " + (D.natet.dns || "(ingen)"), "  DNS Domain: oresund.local"]);
  });
  function portOppen(mal, port) {
    var ip = slaUpp(mal);
    if (!ip || !nar(ip)) return { ip: ip, ok: false };
    port = +port;
    if (ip === "127.0.0.1" || ip === D.natet.ip) {
      var regel = D.brandvagg.filter(function (r) { return r.Port === port; })[0];
      if (port === 445) return { ip: ip, ok: regel.Enabled === "True" && TD.tjanst(D, "LanmanServer").Status === "Running" };
      if (port === 80) return { ip: ip, ok: TD.tjanst(D, "nginx").Status === "Running" };
      if (port === 3389) return { ip: ip, ok: regel.Enabled === "True" };
      return { ip: ip, ok: false };
    }
    return { ip: ip, ok: [80, 443, 445, 53, 389, 22].indexOf(port) >= 0 };
  }
  def("test-netconnection tnc", "Testar en port: Test-NetConnection fil01 -Port 445", function (arg) {
    var port = param(arg, ["-port"], true);
    var mal = param(arg, ["-computername"], true) || arg[0] || "internetbeacon.msedge.net";
    if (!port) return K.ping([mal, "-n", "4"], null, { iPipe: true });
    var r = portOppen(mal, port);
    return { rader: [{ ComputerName: mal, RemoteAddress: r.ip || "", RemotePort: +port, TcpTestSucceeded: r.ok ? "True" : "False" }], lista: true };
  });
  def("nc netcat telnet", "Testar en port i bash: nc -zv localhost 445", function (arg) {
    param(arg, ["-zv", "-z", "-v", "-vz"], false);
    var r = portOppen(arg[0], arg[1]);
    if (!r.ip) throw new Fel("nc: getaddrinfo for host \"" + arg[0] + "\": Name or service not known");
    return r.ok ? { html: [farg("p", "Connection to " + arg[0] + " " + arg[1] + " port [tcp] succeeded!")] } : { html: [farg("fel", "nc: connect to " + arg[0] + " port " + arg[1] + " (tcp) failed: Connection refused")], misslyckat: true };
  });
  def("netstat ss get-nettcpconnection", "Öppna portar och anslutningar: netstat -an, ss -tuln", function () {
    var r = [{ Proto: "TCP", Local: "0.0.0.0:135", Remote: "0.0.0.0:0", State: "LISTENING" }];
    if (D.brandvagg[0].Enabled === "True" && TD.tjanst(D, "LanmanServer").Status === "Running") r.push({ Proto: "TCP", Local: "0.0.0.0:445", Remote: "0.0.0.0:0", State: "LISTENING" });
    if (TD.tjanst(D, "nginx").Status === "Running") r.push({ Proto: "TCP", Local: "0.0.0.0:80", Remote: "0.0.0.0:0", State: "LISTENING" });
    if (!apipa()) r.push({ Proto: "TCP", Local: D.natet.ip + ":52144", Remote: "185.199.108.153:443", State: "ESTABLISHED" }, { Proto: "TCP", Local: D.natet.ip + ":52160", Remote: "140.82.121.4:443", State: "ESTABLISHED" });
    if (D.processer.some(function (p) { return p.Name === "kryptograv"; })) r.push({ Proto: "TCP", Local: D.natet.ip + ":53999", Remote: "203.0.113.66:3333", State: "ESTABLISHED" });
    return { rader: r, kol: ["Proto", "Local", "Remote", "State"] };
  });
  def("arp", "ARP-tabellen: arp -a", function () {
    if (apipa()) return text("Inga ARP-poster hittades.");
    return text(["Gränssnitt: " + D.natet.ip + " --- 0x7", "  Internetadress        Fysisk adress         Typ", "  10.0.0.1              f0-9f-c2-11-22-33     dynamisk", "  10.0.0.10             00-15-5d-0a-00-10     dynamisk", "  10.0.0.20             00-15-5d-0a-00-20     dynamisk"]);
  });
  def("curl wget invoke-webrequest iwr", "Hämtar en webbsida (på låtsas): curl localhost", function (arg) {
    var mal = String(arg.filter(function (a) { return !/^-/.test(a); })[0] || "").replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    if (!mal) throw new Fel("Vilken adress? curl localhost");
    if (/^(localhost|127\.0\.0\.1)$/.test(mal)) {
      if (TD.tjanst(D, "nginx").Status !== "Running") return { html: [farg("fel", "curl: (7) Failed to connect to localhost port 80: Connection refused")], misslyckat: true };
      return text(["<!DOCTYPE html>", "<title>Öresundskontorets intranät</title>", "<h1>Välkommen! Webbservern lever.</h1>"]);
    }
    var ip = slaUpp(mal);
    if (!ip) return { html: [farg("fel", "curl: (6) Could not resolve host: " + mal)], misslyckat: true };
    if (!nar(ip)) return { html: [farg("fel", "curl: (28) Connection timed out after 10001 ms")], misslyckat: true };
    if (/iskalldrake/.test(mal)) return text(["<!DOCTYPE html>", "<title>Hannes – Driftcentralen</title>", "… (du är redan här 🙂)"]);
    return text(["HTTP/1.1 200 OK", "(I låtsasdatorn hämtas inga riktiga sidor. Men namnet " + mal + " gick att slå upp till " + ip + ".)"]);
  });
  def("get-netipconfiguration gip get-netadapter", "Nätverkskortet i PowerShell.", function () {
    return { rader: [{ InterfaceAlias: "Ethernet", Status: apipa() ? "Up (ingen DHCP)" : "Up", IPv4Address: D.natet.ip, IPv4DefaultGateway: D.natet.gw, DNSServer: D.natet.dns, MacAddress: D.natet.mac, LinkSpeed: "1 Gbps" }], lista: true };
  });
  def("get-netfirewallrule", "Brandväggens regler: Get-NetFirewallRule | Where-Object Enabled -eq False", function (arg) {
    var namn = param(arg, ["-name", "-displayname"], true);
    var r = D.brandvagg.map(function (x) { return { Name: x.Name, DisplayName: x.DisplayName, Enabled: x.Enabled, Direction: "Inbound", Action: "Allow" }; });
    if (namn) r = r.filter(function (x) { return jamfor(x.Name, "like", namn) || jamfor(x.DisplayName, "like", namn); });
    return { rader: r, kol: ["Name", "DisplayName", "Enabled", "Direction"] };
  });
  function brandvaggRegel(arg, pa) {
    var namn = param(arg, ["-name", "-displayname"], true) || arg.join(" ");
    var r = D.brandvagg.filter(function (x) { return jamfor(x.Name, "like", namn) || jamfor(x.DisplayName, "like", namn); });
    if (!r.length) throw new Fel("Hittar ingen brandväggsregel som heter '" + namn + "'. Lista dem med Get-NetFirewallRule");
    r.forEach(function (x) { x.Enabled = pa ? "True" : "False"; });
    return null;
  }
  def("enable-netfirewallrule", "Slår på en brandväggsregel: Enable-NetFirewallRule -Name SMB-In", function (arg) { return brandvaggRegel(arg, true); });
  def("disable-netfirewallrule", "Stänger av en brandväggsregel.", function (arg) { return brandvaggRegel(arg, false); });
  def("ufw", "Brandväggen i Ubuntu: sudo ufw status, sudo ufw allow 445", function (arg) {
    if (!this || this.sudo !== true) throw new Fel("ERROR: You need to be root to run this script (prova: sudo ufw status)");
    var vad = (arg[0] || "").toLowerCase();
    if (vad === "status") return text(["Status: active", "", "To                         Action      From", "--                         ------      ----"].concat(D.brandvagg.filter(function (r) { return r.Port; }).map(function (r) { return (r.Port + "/tcp                     ").slice(0, 27) + (r.Enabled === "True" ? "ALLOW" : "DENY ") + "       Anywhere   # " + r.DisplayName; })));
    if (vad === "allow" || vad === "deny") {
      var port = /samba|smb/i.test(arg[1]) ? 445 : parseInt(arg[1], 10);
      var r = D.brandvagg.filter(function (x) { return x.Port === port; })[0];
      if (!r) return text("Rule added (låtsas: ingen tjänst lyssnar på den porten)");
      r.Enabled = vad === "allow" ? "True" : "False"; return text("Rule updated");
    }
    throw new Fel("Prova: sudo ufw status, sudo ufw allow 445");
  });

  /* ---------- 4g. Konton och skrivare ---------- */
  function adKonto(id) {
    id = String(id || "").toLowerCase().replace(/^.*\\/, "");
    return D.ad.filter(function (u) { return u.SamAccountName === id || u.Name.toLowerCase() === id; })[0];
  }
  def("get-aduser", "Visar AD-konton: Get-ADUser anna.berg -Properties LockedOut, Get-ADUser -Filter *", function (arg) {
    var props = param(arg, ["-properties"], true);
    var filter = param(arg, ["-filter"], true);
    var id = param(arg, ["-identity"], true) || arg[0];
    var kol = ["SamAccountName", "Name", "Enabled"].concat(props ? (props === "*" ? ["Department", "LockedOut"] : props.split(/\s*,\s*/).map(function (p) { return p === "lockedout" ? "LockedOut" : p; })) : []);
    if (filter || !id) return { rader: D.ad.slice(), kol: kol };
    var u = adKonto(id);
    if (!u) throw new Fel("Get-ADUser: Hittar inget objekt med identiteten '" + id + "'.");
    return { rader: [u], kol: kol, lista: true };
  });
  def("search-adaccount", "Letar konton: Search-ADAccount -LockedOut", function (arg) {
    if (param(arg, ["-lockedout"], false)) return { rader: D.ad.filter(function (u) { return u.LockedOut === "True"; }), kol: ["SamAccountName", "Name", "LockedOut"] };
    if (param(arg, ["-accountdisabled"], false)) return { rader: D.ad.filter(function (u) { return u.Enabled === "False"; }), kol: ["SamAccountName", "Name", "Enabled"] };
    throw new Fel("Prova: Search-ADAccount -LockedOut  eller  -AccountDisabled");
  });
  def("unlock-adaccount", "Låser upp ett konto: Unlock-ADAccount -Identity anna.berg", function (arg) {
    var id = param(arg, ["-identity"], true) || arg[0];
    var u = adKonto(id);
    if (!u) throw new Fel("Unlock-ADAccount: Hittar inget objekt med identiteten '" + id + "'.");
    u.LockedOut = "False"; return null;
  });
  def("enable-adaccount", "Aktiverar ett avstängt konto.", function (arg) { var u = adKonto(param(arg, ["-identity"], true) || arg[0]); if (!u) throw new Fel("Hittar inget sådant konto."); u.Enabled = "True"; return null; });
  def("get-localuser", "Lokala konton.", function () { return { rader: [{ Name: "Administratör", Enabled: "False" }, { Name: "gast", Enabled: "True" }, { Name: "hannes", Enabled: "True" }] }; });
  def("get-printer", "Skrivare: Get-Printer", function () {
    var sp = TD.tjanst(D, "Spooler").Status === "Running";
    return { rader: [{ Name: "Lager-HP-M404", PrinterStatus: sp ? "Normal" : "Offline", Type: "Local", PortName: "10.0.0.50" }, { Name: "Microsoft Print to PDF", PrinterStatus: sp ? "Normal" : "Offline", Type: "Local", PortName: "PORTPROMPT:" }] };
  });
  def("get-printjob", "Utskriftskön: Get-PrintJob -PrinterName Lager-HP-M404", function () {
    if (TD.tjanst(D, "Spooler").Status !== "Running") throw new Fel("Get-PrintJob: Utskriftshanteraren körs inte. (Tjänsten heter Spooler.)");
    return D.utskrifter.length ? { rader: D.utskrifter.slice() } : text("(kön är tom)");
  });
  def("remove-printjob", "Tar bort en utskrift ur kön.", function (arg) { var id = param(arg, ["-id"], true) || arg[0]; D.utskrifter = D.utskrifter.filter(function (j) { return String(j.Id) !== String(id); }); return null; });
  def("lpstat", "Utskriftskön i Linux.", function () { return text(TD.tjanst(D, "cups").Status === "Running" ? (D.utskrifter.length ? D.utskrifter.map(function (j) { return "Lager-HP-" + j.Id + "  gast  " + j.Document; }) : ["(kön är tom)"]) : ["lpstat: Scheduler is not running."]); });

  /* ---------- 4h. sudo, paket och skal ---------- */
  def("sudo", "Kör som administratör (i bash).", function (arg, inn, info) {
    if (!arg.length) throw new Fel("usage: sudo kommando");
    if (/^-?(rm)$/.test(arg[0]) && /-r?f/.test(arg[1] || "") && /^\/\*?$/.test(arg[2] || "")) return paniken();
    if (/^(su|-i|-s|bash)$/.test(arg[0])) throw new Fel("Snyggt försök 😄 Gästkontot får bara köra enstaka kommandon med sudo.");
    var namn = String(arg.shift()).toLowerCase(), f = hitta(namn);
    if (!f) throw new Fel("sudo: " + namn + ": command not found");
    skriv(farg("dov", "[sudo] lösenord för gast: ******** (på låtsas)"), true);
    return f.call({ sudo: true, namn: namn }, arg, inn, info);
  });
  def("runas start-process-admin", "Kör som administratör (Windows).", function () { return text("Öppna PowerShell som administratör … (i låtsasdatorn är du redan admin i PowerShell)"); });
  def("apt apt-get", "Paket i Ubuntu: sudo apt update, sudo apt install htop", function (arg, inn, info) {
    if (!this || this.sudo !== true) throw new Fel("E: Could not open lock file - are you root? (prova: sudo apt " + arg.join(" ") + ")");
    var vad = arg[0] || "";
    if (vad === "update") return vantaRader(["Hit:1 http://se.archive.ubuntu.com/ubuntu noble InRelease", "Get:2 http://security.ubuntu.com/ubuntu noble-security InRelease [126 kB]", "Reading package lists... Done", "All packages are up to date."], 350, info);
    if (vad === "install") return forlopp("Installerar " + (arg[1] || "paket"), info, "Klart! " + (arg[1] || "Paketet") + " är installerat (på låtsas).");
    throw new Fel("Prova: sudo apt update  eller  sudo apt install htop");
  });
  def("winget choco", "Paket i Windows: winget install Firefox", function (arg, inn, info) {
    if (!arg[0]) throw new Fel("Prova: winget install VLC");
    if (/search|list/.test(arg[0])) return { rader: [{ Name: "Mozilla Firefox", Id: "Mozilla.Firefox", Version: "133.0" }, { Name: "VLC media player", Id: "VideoLAN.VLC", Version: "3.0.21" }, { Name: "PowerShell", Id: "Microsoft.PowerShell", Version: "7.4.6" }] };
    return forlopp("Laddar ned " + (arg[1] || arg[0]), info, "Installationen lyckades (på låtsas).");
  });
  def("bash wsl sh zsh", "Byter till bash (Linux).", function () {
    if (skal === "bash") return text("Du kör redan bash.");
    skal = "bash";
    if (cwd[0] === "Users" && cwd[1] === "gast") cwd = ["home"].concat(cwd.slice(1)); else cwd = ["home", "gast"];
    return { html: [farg("dov", "Bytte till bash. Kommandona är Linux-varianterna nu (ls -la, grep, sudo, systemctl …). Skriv exit för att gå tillbaka till PowerShell.")] };
  });
  def("pwsh powershell cmd", "Byter till PowerShell.", function () {
    if (skal === "ps") return text("Du kör redan PowerShell.");
    skal = "ps";
    if (cwd[0] === "home" && cwd[1] === "gast") cwd = ["Users"].concat(cwd.slice(1)); else cwd = ["Users", "gast"];
    return { html: [farg("dov", "PowerShell 7.4.6 · Tillbaka i Windows-läge.")] };
  });
  def("exit logout quit", "I bash: tillbaka till PowerShell. I PowerShell: ett skämt.", function () {
    if (terminal.classList.contains("max")) { fullskarm(false); return null; }
    if (skal === "bash") return K.pwsh([]);
    return text("Det finns ingen väg ut. Bara fler projekt. Prova: ticket");
  });

  /* ---------- 4i. Godis ---------- */
  def("matrix cmatrix", "Matrix-regn över hela sidan (klicka för att stoppa).", function () {
    if (P.lugn) return text("(Regnet står still för att du valt mindre rörelse.)");
    if (P.matrix) P.matrix();
    return text("Vakna, Neo … (klicka för att stoppa)");
  });
  def("cowsay", "En ko säger något: cowsay Hej", function (arg) {
    var t = arg.join(" ") || "Har du provat att starta om?";
    return text([" " + "_".repeat(t.length + 2), "< " + t + " >", " " + "-".repeat(t.length + 2), "        \\   ^__^", "         \\  (oo)\\_______", "            (__)\\       )\\/\\", "                ||----w |", "                ||     ||"]);
  });
  var CITAT = [
    "Har du provat att starta om den? – Varje servicedesk, alltid",
    "Det är alltid DNS. – Gammalt IT-ordspråk",
    "Fungerar på min dator. – Alla utvecklare, någon gång",
    "Dokumentera, annars hände det inte. – Felsökningssteg 6",
    "Problemet sitter mellan stolen och tangentbordet (PEBCAK). Var snäll ändå.",
    "Det finns 10 sorters människor: de som förstår binärt och de som inte gör det.",
    "En backup du aldrig testat är bara en förhoppning.",
    "Lugn. Läs felmeddelandet en gång till, långsamt."
  ];
  def("fortune", "Ett IT-citat.", function () { return text(CITAT[Math.floor(Math.random() * CITAT.length)]); });
  def("kaffe coffee brew", "Kokar kaffe.", function (arg, inn, info) { return forlopp("Brygger kaffe", info, "☕ Klart. Felsökning går 37 % bättre nu (källa: jag)."); });
  def("sl", "Du skrev fel på ls. Här kommer ett tåg. (I PowerShell med en mapp: sl Dokument = cd)", function (arg) {
    if (arg && arg.length) return K.cd(arg);          // sl Dokument = Set-Location i PowerShell
    if (P.lugn) return text("🚂 (tåget står still för att du valt mindre rörelse)");
    var tag = ["      ====        ________                ___________", "  _D _|  |_______/        \\__I_I_____===__|_________|", "   |(_)---  |   H\\________/ |   |        =|___ ___|", "   /     |  |   H  |  |     |   |         ||_| |_||", "  |      |  |   H  |__--------------------| [___] |", "  | ________|___H__/__|_____/[][]~\\_______|       |", "  |/ |   |-----------I_____I [][] []  D   |=======|_", "__/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ ____Y___________|__", " |/-=|___|=    ||    ||    ||    |_____/~\\___/", "  \\_/      \\O=====O=====O=====O_/      \\_/"];
    var el = skriv(""), pre = document.createElement("pre");
    pre.className = "tag"; pre.textContent = tag.join("\n"); el.appendChild(pre);
    var a = pre.animate([{ transform: "translateX(" + kropp.clientWidth + "px)" }, { transform: "translateX(-110%)" }], { duration: 3200, easing: "linear" });
    a.onfinish = function () { el.remove(); };
    return null;
  });
  def("hack hollywood", "Ser ut som i en film.", function (arg, inn, info) {
    var r = ["Ansluter till mainframe …", "Kringgår brandväggen ████████████ 100%", "Laddar ned internet … 2/2 delar", "Dekrypterar lösenordet: ********", "ÅTKOMST BEVILJAD", "", '<span class="gul">Skojar bara. Riktig IT-support handlar om att hjälpa folk, inte hacka dem. Prova: ticket</span>'];
    return vantaRader(r.map(function (x, i) { return i < 5 ? '<span class="p">' + x + "</span>" : x; }), 380, info, true);
  });
  def("fullscreen max fullskarm", "Gör terminalen stor. Esc går tillbaka.", function () { fullskarm(!terminal.classList.contains("max")); return null; });
  def("hello hej hallå", "Säger hej.", function () { return text("Hej själv! Skriv help, eller ticket om du vill lösa ett riktigt problem."); });
  def("shutdown restart-computer reboot stop-computer", "Stänger av (inte).", function () { return text("Snällt försök. Driftcentralen har 99,999 % upptid och tänker inte sabba den för din skull 😄"); });
  function paniken() {
    return { html: ['<span class="fel">rm: tar bort / …</span>', '<span class="fel">rm: tar bort /etc … /home … /Windows …</span>', '<span class="gul">…nej. Det här är precis det kommandot man ALDRIG kör. Inget togs bort.</span>'] };
  }

  /* ---------- 4j. top / htop: en levande tabell ---------- */
  def("top htop btop", "Levande lista över processer. Tryck q eller Ctrl+C för att avsluta.", function () {
    var el = skriv("");
    el.className = "htop";
    el.setAttribute("aria-live", "off");               // ritas om var 0,9 s: skärmläsaren ska inte läsa upp varje gång
    function rita() {
      D.processer.forEach(function (p) { if (p.Name !== "kryptograv") p.CPU += Math.random() * 0.6; else p.CPU += 9; });
      var tot = D.processer.reduce(function (s, p) { return s + (p.Name === "kryptograv" ? 400 : 4 + Math.random() * 6); }, 0);
      var sorterade = D.processer.slice().sort(function (a, b) { return b.CPU - a.CPU; });
      var cpu = Math.min(99, Math.round(tot / 4.4));
      var stapel = function (v) { var n = Math.round(v / 5); return "[" + "|".repeat(n) + " ".repeat(20 - n) + "] " + ("  " + v).slice(-3) + "%"; };
      var html = [
        "  CPU " + (cpu > 80 ? farg("fel", stapel(cpu)) : farg("p", stapel(cpu))) + "   Uptime: " + (P.uptimeText ? P.uptimeText() : upptid()),
        "  Mem " + farg("cyan", stapel(D.processer.some(function (p) { return p.Name === "kryptograv"; }) ? 94 : 38)) + "   Tasks: " + D.processer.length,
        "", '<span class="htop-rubrik">    PID  CPU%   MEM  COMMAND                           </span>'
      ];
      sorterade.forEach(function (p) {
        var c = p.Name === "kryptograv" ? (96 + Math.random() * 3).toFixed(1) : (Math.random() * 6).toFixed(1);
        html.push(tvatta(("       " + p.Id).slice(-7) + ("      " + c).slice(-6) + ("      " + p.MB + "M").slice(-6) + "  " + p.Name));
      });
      html.push("", farg("dov", "  q = avsluta · k PID i vanliga terminalen dödar en process"));
      el.innerHTML = html.join("\n");
      kropp.scrollTop = kropp.scrollHeight;
    }
    rita();
    var t = setInterval(rita, 900);
    upptagen = { stopp: function () { clearInterval(t); }, q: true };
    return null;
  });

  /* Hjälp för långsamma kommandon: skriv raderna en i taget */
  function vantaRader(rader, ms, info, html) {
    if (info && info.iPipe) return { text: rader.map(function (r) { return r.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"); }) };
    var i = 0, t;
    function nasta() {
      if (i >= rader.length) { klar(); return; }
      skriv(rader[i++], html !== false);
      t = setTimeout(nasta, ms);
    }
    upptagen = { stopp: function () { clearTimeout(t); skriv("^C"); } };
    nasta();
    return null;
  }
  function vanta(ms, sedan, forstText) {
    if (forstText) skriv(forstText);
    var t = setTimeout(function () { sedan(); klar(); }, ms);
    upptagen = { stopp: function () { clearTimeout(t); skriv("^C"); } };
    return null;
  }
  function forlopp(rubrik, info, slut) {
    var el = skriv(""), p = 0, t;
    el.setAttribute("aria-live", "off");               // stapeln uppdateras ofta: bara slutmeddelandet ska läsas upp
    function steg() {
      p = Math.min(100, p + 7 + Math.random() * 18);
      var n = Math.round(p / 5);
      el.textContent = rubrik + "  [" + "#".repeat(n) + ".".repeat(20 - n) + "] " + Math.round(p) + "%";
      if (p >= 100) { skriv(slut); klar(); return; }
      t = setTimeout(steg, 160);
    }
    upptagen = { stopp: function () { clearTimeout(t); skriv("^C"); } };
    steg();
    return null;
  }

  /* ============================================================
     5. ÄRENDENA
     ============================================================ */
  var aktivt = null, tipsAnvanda = 0;
  var NYCKEL = "portfolj-terminal-arenden";
  function losta() { try { return JSON.parse(localStorage.getItem(NYCKEL) || "{}").losta || []; } catch (e) { return []; } }
  function poang() { try { return JSON.parse(localStorage.getItem(NYCKEL) || "{}").poang || 0; } catch (e) { return 0; } }
  function spara(id, p) {
    try {
      var d = JSON.parse(localStorage.getItem(NYCKEL) || "{}");
      d.losta = d.losta || []; if (d.losta.indexOf(id) < 0) { d.losta.push(id); d.poang = (d.poang || 0) + p; }
      localStorage.setItem(NYCKEL, JSON.stringify(d));
    } catch (e) { /* inget minne, gör inget */ }
  }
  function visaArende(a) {
    return { html: [
      farg("gul", "╭─ ÄRENDE #" + (1040 + a.id) + " · " + a.titel),
      farg("gul", "│ ") + farg("dov", "Från: " + a.kund),
      farg("gul", "│ ") + tvatta(a.text),
      farg("gul", "╰─ ") + farg("dov", "Lös det med kommandon. ticket hint = ledtråd (−25 p), ticket list = alla ärenden, ticket avbryt = ge upp.")
    ] };
  }
  def("ticket arende ärende tickets new-ticket get-ticket", "Supportärenden att lösa: ticket, ticket list, ticket 3, ticket hint, ticket avbryt", function (arg) {
    var vad = (arg[0] || "").toLowerCase();
    var l = losta();
    if (vad === "list" || vad === "lista" || vad === "ls") {
      return { html: [farg("cyan", "Ärenden · " + l.length + " av " + TD.arenden.length + " lösta · " + poang() + " poäng")].concat(TD.arenden.map(function (a) {
        return (l.indexOf(a.id) >= 0 ? farg("p", "  ✔ ") : (aktivt && aktivt.id === a.id ? farg("gul", "  ▶ ") : "    ")) + tvatta(a.id + ". " + a.titel + "  (" + a.kund + ")");
      }), [farg("dov", "Starta ett: ticket " + ((TD.arenden.filter(function (x) { return l.indexOf(x.id) < 0; })[0] || TD.arenden[0]).id))]) };
    }
    if (vad === "hint" || vad === "tips" || vad === "ledtråd") {
      if (!aktivt) throw new Fel("Inget ärende pågår. Skriv ticket för att få ett.");
      if (tipsAnvanda >= aktivt.tips.length) return text("Inga fler ledtrådar. Den sista sa nästan exakt vad du ska skriva 😉");
      return { html: [farg("gul", "Ledtråd " + (tipsAnvanda + 1) + "/" + aktivt.tips.length + ": ") + tvatta(aktivt.tips[tipsAnvanda++])] };
    }
    if (vad === "avbryt" || vad === "stop" || vad === "cancel") {
      if (!aktivt) return text("Inget ärende pågår.");
      aktivt = null; D = TD.nyDator(); cwd = hemVag();
      return text("Ärendet avbröts. Datorn är återställd.");
    }
    if (vad === "nollstall" || vad === "reset") { try { localStorage.removeItem(NYCKEL); } catch (e) { } return text("Alla ärenden är olösta igen."); }
    if (aktivt && !vad) return visaArende(aktivt);
    var a;
    if (/^\d+$/.test(vad)) { a = TD.arenden.filter(function (x) { return x.id === +vad; })[0]; if (!a) throw new Fel("Det finns ärenden 1–" + TD.arenden.length + "."); }
    else a = TD.arenden.filter(function (x) { return l.indexOf(x.id) < 0; })[0] || TD.arenden[Math.floor(Math.random() * TD.arenden.length)];
    D = TD.nyDator(); cwd = hemVag();               // en frisk dator för varje ärende
    a.satt(D);
    aktivt = a; tipsAnvanda = 0;
    var res = visaArende(a);
    if (l.length === TD.arenden.length) res.html.unshift(farg("p", "Du har redan löst alla! Här kommer ett igen för träningens skull."));
    return res;
  });
  function kollaArende() {
    if (!aktivt || !aktivt.klar(D)) return;
    var a = aktivt, p = Math.max(25, 100 - tipsAnvanda * 25);
    var forut = losta().indexOf(a.id) >= 0;
    spara(a.id, p);
    aktivt = null;
    skriv([
      farg("p", "╭──────────────────────────────────────────╮"),
      farg("p", "│  ✔ ÄRENDE LÖST: ") + tvatta(a.titel),
      farg("p", "│  ") + (forut ? "Redan löst förut, men snyggt igen!" : "+" + p + " poäng" + (tipsAnvanda ? " (" + tipsAnvanda + " ledtråd" + (tipsAnvanda > 1 ? "ar" : "") + ")" : " utan ledtrådar!")),
      farg("p", "│  ") + farg("dov", "Steg 6, dokumentera: ") + tvatta(a.dokumentera),
      farg("p", "╰──────────────────────────────────────────╯"),
      farg("dov", losta().length + " av " + TD.arenden.length + " lösta. Skriv ticket för nästa.")
    ].join("\n"), true);
    if (!P.lugn) terminal.animate([{ boxShadow: "0 0 0 2px #4dffa6, 0 0 60px rgba(77,255,166,.6)" }, { boxShadow: "0 0 0 0 transparent" }], { duration: 1200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
  }

  /* ============================================================
     6. TANGENTBORD, TAB, HISTORIK, FULLSKÄRM
     ============================================================ */
  function kor(rad) {
    rad = rad.trim();
    skriv('<span class="p">' + tvatta(uppdateraPrompt()) + "</span> " + tvatta(rad), true);
    if (!rad) return;
    historik.push(rad);
    if (historik.length > 100) historik.shift();
    histPos = historik.length;
    try { sessionStorage.setItem("portfolj-terminal-historik", JSON.stringify(historik)); } catch (e) { }
    korRad(rad);
    if (!upptagen) klar(); else falt.readOnly = !upptagen.q;   // readOnly (inte disabled): fältet behåller fokus
  }
  function klar() {
    upptagen = null;
    falt.readOnly = false;
    uppdateraPrompt();
    kollaArende();
    kropp.scrollTop = kropp.scrollHeight;
    if (document.activeElement !== falt && terminalAktiv) falt.focus({ preventScroll: true });
  }
  var terminalAktiv = false;
  try { historik = JSON.parse(sessionStorage.getItem("portfolj-terminal-historik") || "[]"); histPos = historik.length; } catch (e) { }

  form.addEventListener("submit", function (e) {
    e.preventDefault();                                // ladda inte om sidan
    if (upptagen) return;
    var v = falt.value; falt.value = "";
    uppdateraMarkor();
    kor(v);
  });

  /* Blinkande block-markören. Själva fältet har en osynlig markör, och "spegeln" ritar blocket.
     Spegeln innehåller osynlig text = det du skrivit före markören, så blocket hamnar precis efter den.
     Vi räknar om den när du skriver, flyttar markören med piltangenterna eller musen, eller fältet scrollar i sidled. */
  var spegelText = form.querySelector(".spegel-text");
  // Blinkningen sköts bara av CSS (samma som markören i sidhuvudet), så de två är alltid i takt.
  function uppdateraMarkor() {
    if (!spegelText) return;
    spegelText.textContent = falt.value.slice(0, falt.selectionEnd);
    spegelText.style.marginLeft = (-falt.scrollLeft) + "px";     // lång rad: fältet scrollar, blocket följer med
  }
  ["input", "keyup", "mouseup", "click", "focus", "blur", "select", "scroll"].forEach(function (t) { falt.addEventListener(t, uppdateraMarkor); });
  // Pilar, Tab och historik (↑ ↓) ändrar texten i själva tangenttrycket, så vi väntar tills det är gjort
  falt.addEventListener("keydown", function () { requestAnimationFrame(uppdateraMarkor); });
  uppdateraMarkor();

  // get-process -> Get-Process (PowerShell skriver kommandon med stora bokstäver)
  var STORA = { netfirewallrule: "NetFirewallRule", psdrive: "PSDrive", aduser: "ADUser", adaccount: "ADAccount", printjob: "PrintJob",
    eventlog: "EventLog", childitem: "ChildItem", netipconfiguration: "NetIPConfiguration", netconnection: "NetConnection",
    dnsname: "DnsName", localuser: "LocalUser", webrequest: "WebRequest", computerinfo: "ComputerInfo" };
  function psNamn(k) {
    if (skal !== "ps" || k.indexOf("-") < 0) return k;
    return k.split("-").map(function (d) { return STORA[d] || d.charAt(0).toUpperCase() + d.slice(1); }).join("-");
  }
  function tabKomplettera() {
    var v = falt.value, delar = v.split(/\s+/), sista = delar[delar.length - 1];
    var kandidater;
    if (delar.length === 1) kandidater = Object.keys(K).filter(function (k) { return k.indexOf(sista.toLowerCase()) === 0; }).map(psNamn);
    else {
      var i = Math.max(sista.lastIndexOf("/"), sista.lastIndexOf("\\"));
      var mappDel = i >= 0 ? sista.slice(0, i + 1) : "", start = sista.slice(i + 1);
      var mv = mappDel ? losVag(mappDel, true) : cwd.slice(), m = mv && nod(mv);
      if (!m || m.typ !== "mapp") return;
      kandidater = Object.keys(m.barn).filter(function (n) { return n.toLowerCase().indexOf(start.toLowerCase()) === 0 && (start[0] === "." || !m.barn[n].dold || start.length); })
        .map(function (n) { return mappDel + n + (m.barn[n].typ === "mapp" ? (skal === "ps" ? "\\" : "/") : ""); });
    }
    if (!kandidater.length) return;
    if (kandidater.length === 1) { delar[delar.length - 1] = kandidater[0] + (/[\\\/]$/.test(kandidater[0]) ? "" : " "); falt.value = delar.join(" "); return; }
    // Flera träffar: fyll i det gemensamma och visa alternativen
    var gem = kandidater.reduce(function (a, b) { var j = 0; while (j < a.length && a[j].toLowerCase() === b[j].toLowerCase()) j++; return a.slice(0, j); });
    if (gem.length > sista.length) { delar[delar.length - 1] = gem; falt.value = delar.join(" "); }
    else skriv(farg("dov", kandidater.slice(0, 40).join("   ")), true);
  }

  falt.addEventListener("keydown", function (e) {
    e.stopPropagation();                               // tangenterna ska inte trigga Konami-koden
    if (upptagen) {                                    // htop m.fl. körs: bara q, Ctrl+C och Esc gör något
      if ((e.key === "q" && upptagen.q) || (e.ctrlKey && (e.key === "c" || e.key === "C"))) { e.preventDefault(); upptagen.stopp(); klar(); }
      else if (e.key === "Escape" && terminal.classList.contains("max")) fullskarm(false);
      else e.preventDefault();
      return;
    }
    if (e.key === "ArrowUp" && historik.length) { e.preventDefault(); histPos = Math.max(0, histPos - 1); falt.value = historik[histPos]; }
    else if (e.key === "ArrowDown" && historik.length) { e.preventDefault(); histPos = Math.min(historik.length, histPos + 1); falt.value = historik[histPos] || ""; }
    else if (e.key === "Tab" && falt.value) { e.preventDefault(); tabKomplettera(); }
    else if ((e.key === "l" || e.key === "L") && e.ctrlKey) { e.preventDefault(); ut.innerHTML = ""; }
    else if ((e.key === "c" || e.key === "C") && e.ctrlKey && falt.selectionStart === falt.selectionEnd) {
      if (window.getSelection && String(window.getSelection())) return;   // låt Ctrl+C kopiera markerad text
      e.preventDefault();
      if (upptagen) { upptagen.stopp(); klar(); } else { skriv('<span class="p">' + tvatta(uppdateraPrompt()) + "</span> " + tvatta(falt.value) + "^C", true); falt.value = ""; }
    }
    else if (e.key === "Escape" && terminal.classList.contains("max")) fullskarm(false);
  });
  // q och Ctrl+C stoppar htop och andra långsamma kommandon (fältet är låst under tiden)
  document.addEventListener("keydown", function (e) {
    if (!upptagen) return;
    if ((e.key === "q" && upptagen.q) || (e.ctrlKey && (e.key === "c" || e.key === "C"))) { e.preventDefault(); upptagen.stopp(); klar(); }
  });

  // Klick var som helst i terminalen sätter markören i fältet
  kropp.addEventListener("click", function (e) {
    if (e.target.closest("a")) return;
    if (String(window.getSelection && window.getSelection())) return;   // man markerar text
    terminalAktiv = true;
    if (upptagen && upptagen.q) { upptagen.stopp(); klar(); }
    falt.focus({ preventScroll: true });
  });
  falt.addEventListener("focus", function () { terminalAktiv = true; });

  /* Fullskärm: gula pricken uppe till vänster eller kommandot fullscreen */
  var gron = terminal.querySelector(".t-fullskarm");   // den gula pricken (en riktig knapp)
  var zoom = null;                                   // animationen som pågår, om någon
  // Mörk bakgrundsruta bakom fullskärmen. Den tonas med opacity (billigt)
  // i stället för en jättestor skugga som måste målas om varje bildruta.
  var fond = document.createElement("div");
  fond.className = "terminal-fond";
  document.body.appendChild(fond);
  function fullskarm(pa) {
    var forut = terminal.classList.contains("max");
    var fore = terminal.getBoundingClientRect();     // var rutan syns NU (läs först, så att en pågående animation inte hoppar till slutläget)
    if (zoom) zoom.cancel();
    terminal.classList.remove("krymper");
    terminal.classList.toggle("max", pa);
    document.documentElement.classList.toggle("terminal-max", pa);
    if (gron) gron.setAttribute("aria-pressed", String(pa));
    // Fullskärm = en dialog ovanpå sidan. Skärmläsaren ska veta det, och Tab ska stanna kvar (se fokusfällan nedan).
    if (pa) { terminal.setAttribute("role", "dialog"); terminal.setAttribute("aria-modal", "true"); terminal.setAttribute("aria-label", "Terminal i fullskärm"); }
    else { terminal.removeAttribute("role"); terminal.removeAttribute("aria-modal"); terminal.removeAttribute("aria-label"); }
    kropp.scrollTop = kropp.scrollHeight;
    falt.focus({ preventScroll: true });
    if (P.lugn || forut === pa) return;              // ingen rörelse, eller inget byte

    // FLIP: rutan står redan på sin nya plats. Vi flyttar den visuellt tillbaka
    // till den gamla platsen och låter den glida till den nya.
    var efter = terminal.getBoundingClientRect();
    if (!efter.width || !efter.height) return;
    var dx = fore.left - efter.left, dy = fore.top - efter.top;
    var sx = fore.width / efter.width, sy = fore.height / efter.height;
    var fran = { transformOrigin: "0 0", transform: "translate(" + dx + "px," + dy + "px) scale(" + sx + "," + sy + ")" };
    var till = { transformOrigin: "0 0", transform: "none" };
    if (!pa) terminal.classList.add("krymper");
    var tid = pa ? 300 : 220, kurva = "cubic-bezier(0.23, 1, 0.32, 1)";
    var a = terminal.animate([fran, till], { duration: tid, easing: kurva });
    // Texten trycks ihop när rutans bredd och höjd skalas olika mycket.
    // Vi tonar därför in innehållet först när rutan nästan har rätt form.
    var tona = kropp.animate([{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1 }], { duration: tid, easing: "linear" });
    zoom = a;
    a.onfinish = a.oncancel = function () {
      tona.cancel();
      if (zoom !== a) return;                        // en nyare animation har tagit över
      zoom = null;
      terminal.classList.remove("krymper");
    };
  }
  if (gron) {
    gron.title = "Fullskärm (Esc för att gå tillbaka)";
    gron.addEventListener("click", function () { fullskarm(!terminal.classList.contains("max")); });   // Enter och mellanslag fungerar av sig själva på en knapp
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && terminal.classList.contains("max")) fullskarm(false); });

  // Fokusfälla: i fullskärm går Tab runt bland terminalens egna knappar och fält, aldrig ut till sidan bakom.
  // "true" i slutet = vi lyssnar i förväg (capture), eftersom skrivfältet stoppar tangenterna längre ner.
  terminal.addEventListener("keydown", function (e) {
    if (e.key !== "Tab" || !terminal.classList.contains("max")) return;
    if (e.target === falt && falt.value && !e.shiftKey) return;   // Tab fyller i kommandot, som vanligt
    var lista = Array.prototype.filter.call(terminal.querySelectorAll('[tabindex="0"], input, button, a[href]'), function (x) { return !x.disabled; });
    if (!lista.length) return;
    var forsta = lista[0], sista = lista[lista.length - 1];
    if (e.shiftKey && document.activeElement === forsta) { e.preventDefault(); sista.focus(); }
    else if (!e.shiftKey && document.activeElement === sista) { e.preventDefault(); forsta.focus(); }
    else if (!terminal.contains(document.activeElement)) { e.preventDefault(); forsta.focus(); }
  }, true);

  // Gör kommandona tillgängliga för andra filer (om man vill bygga vidare)
  P.terminal = { kor: function (r) { kor(r); }, kommandon: K, dator: function () { return D; } };

  /* ============================================================
     7. HÄLSNINGEN SOM SKRIVS AV SIG SJÄLV
     ============================================================ */
  uppdateraPrompt();
  // Skärmläsaren ska läsa upp svar på kommandon, men inte hälsningen som skrivs bokstav för bokstav
  if (P.lugn) { ut.setAttribute("aria-live", "polite"); return; }   // utan animation står texten från HTML kvar
  ut.innerHTML = "";
  // Börjar man skriva själv avbryts hälsningen: resten visas direkt, så att den inte blandas med dina kommandon
  var snabb = false, halsTimer = 0, fortsatt = null, startTimer = 0;
  function skrivKommando(t, sedan) {
    var rad = document.createElement("div");
    rad.innerHTML = '<span class="p">' + tvatta(uppdateraPrompt()) + "</span> ";
    ut.appendChild(rad);
    if (snabb) { rad.appendChild(document.createTextNode(t)); sedan(); return; }
    var i = 0;
    function klart() { fortsatt = null; sedan(); }
    fortsatt = function () { clearTimeout(halsTimer); rad.appendChild(document.createTextNode(t.slice(i))); i = t.length; klart(); };
    (function bokstav() {
      if (i < t.length) { rad.appendChild(document.createTextNode(t[i++])); halsTimer = setTimeout(bokstav, 45 + Math.random() * 50); }
      else halsTimer = setTimeout(klart, 260);
    })();
  }
  function halsning() {
    startTimer = 0;
    skrivKommando("whoami", function () {
      visa(K.whoami([]));
      skrivKommando("Get-Status", function () {
        visa(statusText());
        skriv('Skriv <span class="cyan">help</span> för alla kommandon, eller <span class="cyan">ticket</span> för att lösa ett riktigt supportärende.', true);
        ut.setAttribute("aria-live", "polite");        // hälsningen är klar, nu läses svaren upp
      });
    });
  }
  startTimer = setTimeout(halsning, document.getElementById("uppstart") && !document.getElementById("uppstart").hidden ? 1100 : 500);
  falt.addEventListener("keydown", function () {
    if (snabb) return;
    snabb = true;
    if (startTimer) { clearTimeout(startTimer); halsning(); }
    else if (fortsatt) fortsatt();
  }, true);
})();
