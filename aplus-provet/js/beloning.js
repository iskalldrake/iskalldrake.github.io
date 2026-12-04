/*
  beloning.js: känslan när du spelar. Combo, XP, spåret med prickar,
  stämpeln när du svarat och betyget på resultatsidan.

  Den här filen ändrar ALDRIG frågorna, poängen eller det som sparas om proven.
  Den lyssnar bara på meddelanden från app.js:
    "aplus:fraga"    en fråga har ritats
    "aplus:svar"     du har svarat i övningsläget (detail.ratt = true/false)
    "aplus:vy"       sidan bytte vy (start, fraga, resultat, statistik)
    "aplus:resultat" ett prov är klart (detail.procent)

  app.js har variablerna runda, data, FRAGA_MED_ID och funktionen ratta på toppnivå.
  Sådana variabler delas mellan vanliga <script>-filer, så vi kan läsa dem här.

  Inget ljud, bara rörelse.
*/
(function () {
  "use strict";

  // Orden på lysdiod-etiketten efter varje svar (kretskortets språk)
  const TEXTER = { ratt: "PASS", fel: "FAIL", halv: "DELVIS" };

  // Vårt eget lilla minne, skilt från provets sparfil (aplus-provet-v1 rörs inte)
  const NYCKEL = "aplus-provet-beloning";
  let minne = { bastaCombo: 0 };
  try { minne = Object.assign(minne, JSON.parse(localStorage.getItem(NYCKEL) || "{}")); } catch (e) { /* privat läge: strunta i det */ }
  function sparaMinne() {
    try { localStorage.setItem(NYCKEL, JSON.stringify(minne)); } catch (e) { /* går inte att spara, inget farligt */ }
  }

  // Combo och XP gäller bara den runda som pågår
  let combo = 0;
  let xp = 0;

  const $ = (id) => document.getElementById(id);

  // ---------- Bygg de extra delarna en gång ----------
  // HUD = "head-up display", raden med combo och XP ovanför frågan
  const hud = document.createElement("div");
  hud.className = "hud";
  hud.innerHTML =
    '<span class="hud-combo"><span class="hud-etikett">Combo</span> <b id="hud-combo">0</b></span>' +
    '<span class="hud-xp"><span class="hud-etikett">XP</span> <b id="hud-xp">0</b></span>' +
    '<span class="hud-basta"><span class="hud-etikett">Bästa</span> <b id="hud-basta">0</b></span>';

  // Spåret: en prick per fråga. Grön = rätt, röd = fel, den som pulserar = där du är nu.
  const spar = document.createElement("div");
  spar.className = "spar";
  spar.setAttribute("aria-hidden", "true");

  const fragaTopp = document.querySelector(".fraga-topp");
  fragaTopp.appendChild(spar);
  fragaTopp.appendChild(hud);

  // Raden på startsidan: hur mycket du har övat totalt
  const karriar = document.createElement("div");
  karriar.className = "karriar";
  document.querySelector(".valkommen").appendChild(karriar);

  // ---------- Hjälpfunktioner ----------

  // Startar om en CSS-animation även om klassen redan fanns (offsetWidth tvingar fram en omritning)
  // Klassen tas bort efter en sekund. Annars spelas animationen upp igen
  // nästa gång vyn visas (display: none -> block startar om CSS-animationer).
  function blixt(el, klass) {
    el.classList.remove(klass);
    void el.offsetWidth;
    el.classList.add(klass);
    clearTimeout(el["_" + klass]);
    el["_" + klass] = setTimeout(() => el.classList.remove(klass), 1000);
  }

  function ritaHud() {
    $("hud-combo").textContent = combo;
    $("hud-xp").textContent = xp;
    $("hud-basta").textContent = minne.bastaCombo;
    hud.classList.toggle("het", combo >= 3);   // "het" = combon brinner
    hud.dataset.combo = combo;
  }

  function ritaSpar() {
    if (!runda) return;
    const prov = runda.lage === "prov";
    spar.innerHTML = "";
    runda.ids.forEach((id, i) => {
      const p = document.createElement("span");
      p.className = "spar-punkt";
      if (i === runda.index) p.classList.add("nu");
      const svar = runda.svar[id];
      if (prov) {
        // Provläget visar inte rätt eller fel förrän på slutet, bara att du svarat
        if (svar !== undefined) p.classList.add("besvarad");
      } else if (runda.lasta[id]) {
        p.classList.add(ratta(FRAGA_MED_ID[id], svar).ratt ? "ratt" : "fel");
      }
      spar.appendChild(p);
    });
    // Många frågor (45 eller 90)? Då blir prickarna mindre
    spar.dataset.manga = runda.ids.length > 30 ? "ja" : "nej";
    // I provläget finns redan rutorna med frågenummer, så då göms lysdioderna och HUD:en
    spar.hidden = prov;
    hud.hidden = prov;
  }

  function ritaKarriar() {
    let rattTotalt = 0, settTotalt = 0;
    Object.values(data.fragor || {}).forEach((s) => { rattTotalt += s.ratt || 0; settTotalt += s.sett || 0; });
    const andel = settTotalt ? Math.round(100 * rattTotalt / settTotalt) : 0;
    karriar.innerHTML =
      '<span><b>' + rattTotalt + '</b> rätta svar</span>' +
      '<span><b>' + andel + ' %</b> träffsäkerhet</span>' +
      '<span><b>' + minne.bastaCombo + '</b> bästa combo</span>';
  }

  // Stämpeln/etiketten som hamnar överst i feedbacken
  function stampla(typ, text) {
    const fb = $("feedback");
    const s = document.createElement("div");
    s.className = "stampel " + typ;
    s.textContent = text;
    fb.insertBefore(s, fb.firstChild);
  }

  // ---------- Lyssna på app.js ----------

  document.addEventListener("aplus:vy", (e) => {
    if (e.detail.namn === "start") ritaKarriar();
  });

  // Ny runda: combo och XP börjar om när fråga 1 visas och inget är besvarat än
  document.addEventListener("aplus:fraga", (e) => {
    if (e.detail.index === 0 && runda && !Object.keys(runda.lasta).length) { combo = 0; xp = 0; }
    ritaSpar();
    ritaHud();
  });

  document.addEventListener("aplus:svar", (e) => {
    const d = e.detail;
    const kort = document.querySelector(".fraga-kort");
    if (d.ratt && !d.gissade) {
      combo++;
      // 10 XP per rätt, och 2 extra för varje steg i combon (max 20 extra)
      const vinst = 10 + Math.min(20, Math.max(0, combo - 1) * 2);
      xp += vinst;
      if (combo > minne.bastaCombo) { minne.bastaCombo = combo; sparaMinne(); }
      blixt(kort, "blixt-ratt");
      stampla("ratt", TEXTER.ratt + " +" + vinst + " XP");
      // Vid 3, 5, 10, 20 ... rätt i rad flimrar displayen till
      if (combo === 3 || combo === 5 || combo % 10 === 0) blixt(hud, "milstolpe");
    } else {
        combo = 0;
      if (d.ratt && d.gissade) {
        // Rätt men gissat: lite XP, men combon nollas eftersom du inte var säker
        xp += 5;
        stampla("halv", TEXTER.halv + " +5 XP (gissat)");
      } else if (d.delar > 0) {
        stampla("halv", TEXTER.halv);
      } else {
        stampla("fel", TEXTER.fel);
      }
      blixt(kort, "blixt-fel");
    }
    ritaSpar();
    ritaHud();
  });

  document.addEventListener("aplus:resultat", (e) => {
    const p = e.detail.procent;
    // Betyg som i ett spel: S är bäst
    const betyg = p >= 90 ? "S" : p >= 80 ? "A" : p >= 70 ? "B" : p >= 60 ? "C" : "D";
    let r = document.querySelector(".rang");
    if (!r) {
      r = document.createElement("div");
      r.className = "rang";
      document.querySelector(".resultat-topp").appendChild(r);
    }
    r.dataset.betyg = betyg;
    r.innerHTML = '<span class="rang-etikett">Betyg</span><span class="rang-bokstav">' + betyg + "</span>";
    r.classList.add("in");
    combo = 0;
  });

  // Första gången sidan visas
  ritaKarriar();
})();
