/* portfolj.js – effekterna på portföljen "Driftcentralen".
   Varje del är en egen liten funktion, så det är lätt att ta bort en del.

    1. Uppstarten (låtsas-BIOS, en gång per flik)
    2. Glöden som följer musen
    3. Klockan, dagar och uptime
    4. Siffror som räknas upp
    5. 3D-lutning på skärmarna i Spelhallen
    6. Filtret för alla projekt
    7. Git-loggen får commit-hashar
    8. Dagens A+-fråga
    9. Matrix-regnet (påskägg) + Konami-koden
   10. Mjuk intoning och aktiv meny

   Terminalen ligger i terminal.js och nätverkskartan i natverkskarta.js.
   Allt som de andra filerna behöver lägger vi i window.PORTFOLJ. */

(function () {
  "use strict";   // strikt läge: JavaScript säger till om vissa slarvfel

  // Har användaren bett datorn om mindre rörelse? Då hoppar vi över animationer.
  // ...eller tryckt på "Pausa animationer" i foten (klassen "pausad" läggs på <html> i index.html)
  var lugn = (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) || document.documentElement.classList.contains("pausad");
  var P = window.PORTFOLJ = { lugn: lugn };
  // Ändrar man "minska rörelse" i datorn medan sidan är öppen laddas den om, så att allt startar i rätt läge
  if (window.matchMedia) {
    var rorelseVal = window.matchMedia("(prefers-reduced-motion: reduce)");
    var vid = function () { if (rorelseVal.matches !== lugn && !document.documentElement.classList.contains("pausad")) location.reload(); };
    if (rorelseVal.addEventListener) rorelseVal.addEventListener("change", vid);
  }

  // Pausknappen i foten: sparar valet och laddar om sidan, så att alla animationer startar om i rätt läge
  (function pausaKnapp() {
    var knapp = document.getElementById("pausa-knapp");
    if (!knapp) return;
    var pausad = document.documentElement.classList.contains("pausad");
    // Texten är alltid "Pausa animationer". Om knappen är intryckt (aria-pressed) är animationerna pausade.
    knapp.setAttribute("aria-pressed", String(pausad));
    knapp.addEventListener("click", function () {
      try { localStorage.setItem("portfolj-pausa", pausad ? "nej" : "ja"); } catch (e) { }
      location.reload();
    });
  })();

  /* ---------- 0b. Markören vilar (som i Kitty) ----------
     Efter 15 sekunder utan tangenttryck slutar de gröna blocken blinka och lyser fast.
     Trycker man en tangent börjar de blinka igen, båda samtidigt (så de är fortfarande i takt).
     CSS-klassen "markor-vilar" på <html> stänger av blinkningen. */
  (function markorVila() {
    var rot = document.documentElement, timer = 0, skrivTimer = 0;
    function vila() { rot.classList.add("markor-vilar"); }
    function vaka() {
      // Medan man skriver lyser blocket fast (som i Kitty). Blinkningen startar om 0,5 s efter sista tangenten.
      rot.classList.add("skriver");
      clearTimeout(skrivTimer);
      skrivTimer = setTimeout(function () { rot.classList.remove("skriver"); }, 500);
      rot.classList.remove("markor-vilar");
      clearTimeout(timer);
      timer = setTimeout(vila, 15000);
    }
    // "true" = vi lyssnar först av alla (capture), eftersom terminalfältet stoppar tangenterna längre ner
    document.addEventListener("keydown", vaka, true);
    timer = setTimeout(vila, 15000);
  })();

  /* ---------- 1. Uppstarten ----------
     Kort låtsas-BIOS (ca 1 sekund). Visas bara första gången i den här webbläsaren,
     och aldrig om man kommer tillbaka från ett spel (då finns ett #-ankare i adressen).
     Klick, tryck, scroll eller valfri tangent hoppar över direkt. */
  (function uppstart() {
    var ruta = document.getElementById("uppstart");
    var text = document.getElementById("uppstart-text");
    if (!ruta || !text) return;
    var settFörut = false;
    try { settFörut = localStorage.getItem("portfolj-uppstart") === "ja" || sessionStorage.getItem("portfolj-uppstart") === "ja"; } catch (e) { /* inget minne, visa ändå */ }
    if (lugn || settFörut || location.hash) return;
    try { localStorage.setItem("portfolj-uppstart", "ja"); } catch (e) { }

    var rader = [
      '<span class="rubrik-bios">IskallBIOS v2.7 · Driftcentralen</span>',
      "CPU: Nyfiken Core i9 .............. <span class=\"ok\">OK</span>",
      "Hittar enheter: Windows 11, Ubuntu  <span class=\"ok\">OK</span>",
      "Nätverk: DHCP ger 10.0.0.42 ....... <span class=\"ok\">OK</span>",
      "Startar hannes.os …"
    ];
    ruta.hidden = false;
    document.body.style.overflow = "hidden";       // ingen scroll under uppstarten
    var i = 0, klar = false;

    function nasta() {
      if (klar) return;
      if (i < rader.length) {
        text.innerHTML += rader[i] + "\n";
        i++;
        setTimeout(nasta, 110);
      } else {
        setTimeout(stang, 220);
      }
    }
    function stang() {
      if (klar) return;
      klar = true;
      document.body.style.overflow = "";
      ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (t) { window.removeEventListener(t, stang); });
      // Texten göms direkt, så att den inte syns ovanpå rubriken medan den svarta rutan tonar bort
      ruta.querySelectorAll("pre, p").forEach(function (t) { t.style.visibility = "hidden"; });
      // element.animate + display none efteråt: ingen blinkning i Firefox
      var anim = ruta.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" });
      anim.onfinish = function () { ruta.hidden = true; ruta.remove(); };
    }
    ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (t) { window.addEventListener(t, stang, { passive: true }); });
    nasta();
  })();

  /* ---------- 1b. Menyknappen (mobil och surfplatta) ----------
     Knappen syns bara under 980 px (CSS). Den fäller ut menyn.
     Menyn stängs när man väljer en länk, trycker Esc eller trycker utanför. */
  (function menyKnapp() {
    var knapp = document.getElementById("meny-knapp");
    var meny = document.getElementById("meny");
    if (!knapp || !meny) return;
    function satt(oppen) {
      meny.classList.toggle("oppen", oppen);
      knapp.setAttribute("aria-expanded", String(oppen));
    }
    knapp.addEventListener("click", function () { satt(!meny.classList.contains("oppen")); });
    meny.addEventListener("click", function (e) { if (e.target.closest("a")) satt(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && meny.classList.contains("oppen")) { satt(false); knapp.focus(); }
    });
    document.addEventListener("click", function (e) {
      if (meny.classList.contains("oppen") && !meny.contains(e.target) && !knapp.contains(e.target)) satt(false);
    });
  })();

  /* ---------- 2. Glöden som följer musen ----------
     Rutan är 520 px, så mitten hamnar under musen om vi drar av 260 px.
     Vi flyttar den högst en gång per bildruta. */
  var glod = document.getElementById("glod");
  if (!lugn && glod) {
    // Glöden glider mjukt mot musen (lite eftersläpning), oberoende av skärmens bildhastighet
    var glodX = 0, glodY = 0, nuX = 0, nuY = 0, glodKor = false, glodSenast = 0;
    function glodRam(nu) {
      var dt = Math.min(64, nu - (glodSenast || nu)); glodSenast = nu;
      var k = 1 - Math.pow(0.82, dt / 16.7);
      nuX += (glodX - nuX) * k; nuY += (glodY - nuY) * k;
      glod.style.transform = "translate3d(" + (nuX - 260) + "px," + (nuY - 260) + "px,0)";
      if (Math.abs(glodX - nuX) + Math.abs(glodY - nuY) > 0.5) requestAnimationFrame(glodRam);
      else { glodKor = false; glodSenast = 0; }
    }
    window.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      if (!glodKor && !glodX && !glodY) { nuX = e.clientX; nuY = e.clientY; }   // första gången: hoppa dit direkt
      glodX = e.clientX; glodY = e.clientY;
      if (glodKor) return;
      glodKor = true;
      requestAnimationFrame(glodRam);
    }, { passive: true });
  }

  /* ---------- 3. Klockan, dagar och uptime ---------- */
  var forsta = new Date(2026, 9, 12, 12, 0, 0);    // första commit, 12 oktober 2026 (månad 9 = oktober)
  P.dagar = Math.max(0, Math.floor((Date.now() - forsta) / 86400000));
  var dagarEl = document.getElementById("dagar");
  if (dagarEl) dagarEl.textContent = P.dagar;

  var klocka = document.getElementById("klocka");
  var uptime = document.getElementById("uptime");
  function tva(n) { return (n < 10 ? "0" : "") + n; }
  P.uptimeText = function () {
    var s = Math.floor((Date.now() - forsta) / 1000);
    var d = Math.floor(s / 86400); s -= d * 86400;
    var h = Math.floor(s / 3600); s -= h * 3600;
    var m = Math.floor(s / 60); s -= m * 60;
    return d + " d " + tva(h) + ":" + tva(m) + ":" + tva(s);
  };
  function tick() {
    var nu = new Date();
    if (klocka) klocka.textContent = tva(nu.getHours()) + ":" + tva(nu.getMinutes()) + ":" + tva(nu.getSeconds());
    if (uptime) uptime.textContent = P.uptimeText();
  }
  tick();
  setInterval(tick, 1000);

  /* ---------- 4. Siffror som räknas upp när de syns ---------- */
  function raknaUpp(el) {
    var mal = parseInt(el.textContent, 10);
    if (isNaN(mal)) return;
    function fmt(n) { return n.toLocaleString("sv-SE"); }     // 12500 -> "12 500"
    if (lugn) { el.textContent = fmt(mal); return; }
    var start = performance.now(), tid = 1200;
    (function steg(nu) {
      var t = Math.min(1, (nu - start) / tid);
      var mjuk = 1 - Math.pow(1 - t, 3);              // börjar snabbt, slutar mjukt
      el.textContent = fmt(Math.round(mal * mjuk));
      if (t < 1) requestAnimationFrame(steg);
    })(start);
  }

  /* ---------- 5. 3D-lutning på skärmarna ---------- */
  if (!lugn && window.matchMedia("(hover: hover)").matches) {
    document.querySelectorAll(".skarm-kort").forEach(function (kort) {
      var lutX = 0, lutY = 0, lutVantar = false, lutId = 0;
      kort.addEventListener("pointermove", function (e) {
        lutX = e.clientX; lutY = e.clientY;
        if (lutVantar) return;                        // max en uppdatering per bildruta
        lutVantar = true;
        lutId = requestAnimationFrame(function () {
          lutVantar = false;
          var r = kort.getBoundingClientRect();
          var x = (lutX - r.left) / r.width;          // 0 till 1
          var y = (lutY - r.top) / r.height;
          kort.style.transform = "rotateX(" + ((0.5 - y) * 8).toFixed(2) + "deg) rotateY(" + ((x - 0.5) * 10).toFixed(2) + "deg)";
          kort.style.setProperty("--gx", (x * 100).toFixed(0) + "%");
          kort.style.setProperty("--gy", (y * 100).toFixed(0) + "%");
        });
      });
      kort.addEventListener("pointerleave", function () { cancelAnimationFrame(lutId); lutVantar = false; kort.style.transform = ""; });
    });
  }

  /* ---------- 6. Filtret ---------- */
  var filter = document.querySelector(".filter");
  if (filter) filter.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    filter.querySelectorAll("button").forEach(function (x) { x.classList.toggle("vald", x === b); });
    var vald = b.dataset.filter;
    document.querySelectorAll(".kort-rutnat .kort").forEach(function (kort) {
      var typer = (kort.dataset.typ || "").split(" ");
      kort.classList.toggle("dold", vald !== "alla" && typer.indexOf(vald) === -1);
    });
  });

  /* ---------- 7. Git-loggen: räkna ut en "hash" av texten ----------
     Riktiga git-hashar är SHA-1. Här gör vi en enkel egen, bara för utseendet. */
  function hash(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ("0000000" + (h >>> 0).toString(16)).slice(-7);
  }
  document.querySelectorAll(".gitlogg li").forEach(function (li, nr) {
    // Lägg texten efter datumet i en egen span, så att den hamnar i rätt kolumn
    var medd = document.createElement("span");
    medd.className = "medd";
    var tid = li.querySelector("time");
    // Saknas <time> på en rad tas hela raden som text (annars kraschar allt som kommer efter)
    while (tid ? tid.nextSibling : li.firstChild) medd.appendChild(tid ? tid.nextSibling : li.firstChild);
    li.appendChild(medd);
    var h = document.createElement("span");
    h.className = "hash";
    h.textContent = hash(li.textContent);
    li.insertBefore(h, li.firstChild);
    if (li.classList.contains("gren")) {
      var linje = document.createElement("span");
      linje.className = "gren-linje";
      li.appendChild(linje);
    }
    if (nr === 0) {                                   // översta = HEAD
      var huvud = document.createElement("span");
      huvud.className = "huvud";
      huvud.textContent = "(HEAD -> main) ";
      medd.insertBefore(huvud, medd.firstChild);
    }
  });

  /* ---------- 8. Dagens A+-fråga ----------
     r = index för rätt svar (0 = första). Lägg gärna till fler! */
  var fragor = [
    { f: "Vilken port använder RDP (fjärrskrivbord)?", a: ["22", "443", "3389", "25"], r: 2, m: "RDP = 3389. SSH = 22, HTTPS = 443, SMTP = 25." },
    { f: "En dator har adressen 169.254.12.7. Vad betyder det?", a: ["Den har fått adress från routern", "Den fick inget svar från DHCP-servern (APIPA)", "Den är ansluten till VPN", "Den har en statisk adress"], r: 1, m: "169.254.x.x = APIPA. Kolla kabeln och DHCP-servern." },
    { f: "Vad är steg 1 i CompTIA:s felsökningsmetod?", a: ["Testa teorin", "Identifiera problemet", "Dokumentera", "Starta om datorn"], r: 1, m: "I Enjoy Tacos Every Visit Downtown: Identify, Establish theory, Test, Establish plan, Verify, Document." },
    { f: "Vilken av dessa är en ägandefaktor (något du HAR) i MFA?", a: ["Lösenord", "Fingeravtryck", "Mobil med autentiseringsapp", "PIN-kod"], r: 2, m: "Know, Have, Are: lösenord = vet, mobil = har, fingeravtryck = är." },
    { f: "Vilket kommando visar vägen ett paket tar till en server i Windows?", a: ["ipconfig", "tracert", "nslookup", "netstat"], r: 1, m: "tracert i Windows, traceroute i Linux." },
    { f: "Vad gör DNS?", a: ["Delar ut IP-adresser", "Översätter namn till IP-adresser", "Krypterar trafiken", "Blockerar portar"], r: 1, m: "DNS = telefonkatalogen. DHCP = den som delar ut adresser." },
    { f: "Vilken RAID-nivå klarar att EN disk går sönder och använder minst tre diskar med paritet?", a: ["RAID 0", "RAID 1", "RAID 5", "RAID 10"], r: 2, m: "RAID 5 = minst 3 diskar, paritet sprids ut. RAID 0 har inget skydd alls." },
    { f: "En användare har delningsbehörighet Read och NTFS Full Control. Vad får hen göra över nätverket?", a: ["Full Control", "Bara läsa", "Ingenting", "Ändra men inte radera"], r: 1, m: "Över nätverket gäller den STRÄNGASTE av delning och NTFS." },
    { f: "Vilket verktyg i Windows använder du för att se och starta om tjänster, t.ex. Print Spooler?", a: ["services.msc", "diskmgmt.msc", "regedit", "msconfig"], r: 0, m: "services.msc. Skrivarkön fastnar? Starta om Print Spooler." },
    { f: "Vad är första steget när du hittar skadlig kod enligt CompTIA?", a: ["Ta bort den direkt", "Identifiera och undersök symptomen", "Installera om Windows", "Stäng av brandväggen"], r: 1, m: "Sju steg: identifiera, karantän, stäng av Systemåterställning, åtgärda, schemalägg skanningar, slå på Systemåterställning, utbilda användaren." }
  ];
  var dfFraga = document.getElementById("df-fraga");
  var dfAlt = document.getElementById("df-alt");
  var dfSvar = document.getElementById("df-svar");
  // Börja på "dagens" fråga: samma fråga hela dagen, nästa fråga i morgon
  var dfNr = Math.floor(Date.now() / 86400000) % fragor.length;

  // Liten hjälpare: tona in ett element underifrån (inget om man valt mindre rörelse)
  var dfKurva = "cubic-bezier(0.23, 1, 0.32, 1)";
  function tonaIn(el, ms, fordrojning, avstand) {
    if (lugn) return;
    el.animate(
      [{ opacity: 0, transform: "translateY(" + avstand + "px)" }, { opacity: 1, transform: "none" }],
      { duration: ms, delay: fordrojning, easing: dfKurva, fill: "backwards" }
    );
  }

  function visaFraga(medRorelse) {
    var q = fragor[dfNr];
    dfFraga.textContent = q.f;
    dfSvar.textContent = "";
    dfAlt.innerHTML = "";
    q.a.forEach(function (alt, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = String.fromCharCode(65 + i) + " · " + alt;   // 65 = "A"
      b.addEventListener("click", function () {
        var hadeFokus = document.activeElement === b;    // riktigt klick eller Enter, inte t.ex. "svara B" i terminalen
        dfAlt.querySelectorAll("button").forEach(function (x, j) {
          x.disabled = true;
          if (j === q.r) x.classList.add("ratt");
        });
        if (i !== q.r) b.classList.add("fel");
        dfSvar.innerHTML = (i === q.r ? "<b>Rätt!</b> " : "Inte riktigt. ") + q.m;
        tonaIn(dfSvar, 200, 0, 4);
        // Knappen blev låst och tappar fokus. Flytta fokus till "Ny fråga", så tangentbordsanvändaren inte hamnar överst på sidan.
        if (hadeFokus) document.getElementById("df-nasta").focus();
        if (i === q.r && !lugn) {
          b.animate([{ transform: "scale(1)" }, { transform: "scale(1.03)", offset: 0.4 }, { transform: "scale(1)" }],
                    { duration: 160, easing: dfKurva });   // rätt svar: en liten pop
        }
      });
      dfAlt.appendChild(b);
    });
    if (medRorelse) {
      tonaIn(dfFraga, 200, 0, 6);
      dfAlt.querySelectorAll("button").forEach(function (x, j) { tonaIn(x, 200, 40 * (j + 1), 6); });
    }
  }
  if (dfFraga) {
    visaFraga();
    document.getElementById("df-nasta").addEventListener("click", function () {
      dfNr = (dfNr + 1) % fragor.length;
      visaFraga(true);
    });
  }

  /* ---------- 9. Matrix-regnet ---------- */
  var duk = document.getElementById("matrix");
  var matrixPa = false;
  P.matrix = function () {
    if (matrixPa || !duk || lugn) return;            // inget regn för den som valt mindre rörelse
    matrixPa = true;
    duk.hidden = false;
    var ctx = duk.getContext("2d");
    var b = duk.width = window.innerWidth, h = duk.height = window.innerHeight;
    var storlek = 16, kolumner = Math.ceil(b / storlek);
    var y = [];
    for (var i = 0; i < kolumner; i++) y.push(Math.random() * -h / storlek);
    var tecken = "アイウエオカキクケコサシスセソ0123456789HANNES$#{}<>/".split("");
    var slut = performance.now() + 7000;

    function ram(nu) {
      ctx.fillStyle = "rgba(0, 8, 4, .12)";             // genomskinligt svart = svansar
      ctx.fillRect(0, 0, b, h);
      ctx.font = storlek + "px monospace";
      for (var k = 0; k < kolumner; k++) {
        ctx.fillStyle = Math.random() > .975 ? "#e6fff2" : "#4dffa6";
        ctx.fillText(tecken[(Math.random() * tecken.length) | 0], k * storlek, y[k] * storlek);
        if (y[k] * storlek > h && Math.random() > .97) y[k] = 0;
        y[k]++;
      }
      if (nu < slut && matrixPa) requestAnimationFrame(ram);
      else stopp();
    }
    function esc(e) { if (e.key === "Escape") stopp(); }   // Esc stänger regnet, som klick
    // "true" = vi lyssnar först av alla (capture). Terminalfältet stoppar nämligen tangenterna med stopPropagation,
    // och Esc skulle annars aldrig nå hit när man skrev matrix i terminalen.
    document.addEventListener("keydown", esc, true);
    function stopp() {
      if (!matrixPa) return;
      matrixPa = false;
      document.removeEventListener("keydown", esc, true);
      var a = duk.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "forwards" });
      a.onfinish = function () { duk.hidden = true; a.cancel(); ctx.clearRect(0, 0, b, h); };
    }
    duk.onclick = stopp;
    requestAnimationFrame(ram);
  };
  // Konami-koden: upp upp ner ner vänster höger vänster höger B A
  var konami = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  var kPos = 0;
  document.addEventListener("keydown", function (e) {
    var tangent = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kPos = tangent === konami[kPos] ? kPos + 1 : (tangent === konami[0] ? 1 : 0);
    if (kPos === konami.length) { kPos = 0; P.matrix(); }
  });

  /* ---------- 10. Mjuk intoning och aktiv meny ---------- */
  if ("IntersectionObserver" in window) {
    var vakt = new IntersectionObserver(function (poster) {
      var gitNr = 0;                                   // git-loggens rader i det här anropet
      poster.forEach(function (p) {
        if (!p.isIntersecting) return;
        // Git-loggen, korten, skärmarna och sifferrutorna: de kommer in en i taget, 40 ms isär (högst 320 ms)
        if (p.target.matches(".gitlogg li, .kort, .skarm-kort, .siffror, .verktyg") && !lugn) {
          var li = p.target;
          li.style.transitionDelay = (Math.min(gitNr, 8) * 40) + "ms";
          gitNr++;
          li.addEventListener("transitionend", function () { li.style.transitionDelay = ""; }, { once: true });
        }
        p.target.classList.add("synlig");
        p.target.querySelectorAll("[data-raknaupp]").forEach(raknaUpp);
        if (p.target.hasAttribute("data-raknaupp")) raknaUpp(p.target);
        vakt.unobserve(p.target);
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    var saker = document.querySelectorAll(".sektion-huvud, .skarm-kort, .kort, .verktyg, .siffror, .dagens-fraga, .gitlogg li, .arende, .nod-info, .krets");
    saker.forEach(function (el) {
      if (!lugn) el.classList.add("tona");
      vakt.observe(el);
    });

    // Sektioner utanför skärmen pausar sina oändliga CSS-loopar (sparar ström). CSS-regeln heter .utanfor.
    var loopVakt = new IntersectionObserver(function (poster) {
      poster.forEach(function (p) { p.target.classList.toggle("utanfor", !p.isIntersecting); });
    }, { rootMargin: "120px 0px" });
    document.querySelectorAll("main section, .hero, footer").forEach(function (s) { loopVakt.observe(s); });

    // Menyn lyser på den sektion man är i
    var menyLankar = document.querySelectorAll(".meny a");
    var sektionVakt = new IntersectionObserver(function (poster) {
      poster.forEach(function (p) {
        if (!p.isIntersecting) return;
        menyLankar.forEach(function (a) { a.classList.toggle("aktiv", a.getAttribute("href") === "#" + p.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("main section[id]").forEach(function (s) { sektionVakt.observe(s); });
  }
})();
