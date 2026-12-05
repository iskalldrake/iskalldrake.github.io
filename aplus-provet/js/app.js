/*
  app.js: hela programmet för A+-provet.

  Översikt (läs uppifrån och ner):
    1. Fakta om provets delar (namn, vikt, kapitel i boken)
    2. Sparande i webbläsaren (localStorage) och statistik per fråga
    3. Repetition av fel svar (lådor, som i danska-appen)
    4. Välja frågor till ett prov
    5. Rätta ett svar
    6. Rita frågan och svarsalternativen
    7. Rita feedbacken (varför varje alternativ är rätt eller fel)
    8. Gången i ett prov: svara, nästa, lämna in, klocka
    9. Resultatsidan: poäng, svaga områden, genomgång
   10. Statistiksidan: beredskap, historik, spara till fil
   11. Startsidan och kortkommandon

  Frågorna ligger i window.FRAGOR (från js/fragor.js). Varje fråga ser ut ungefär så här:
    { id: "C1.2-05", core: 1, doman: 2, typ: "valj2", fraga: "...",
      alternativ: {A: "...", B: "..."}, ratt: "AC", forklaringar: {A: "Rätt! ..."},
      poster: [], forklaring: "...", minnesregel: "..." }
  typ är "flerval", "valj2" (välj två), "para" (para ihop) eller "ordning".
*/

"use strict";

// =====================================================================
// 1. Fakta om provets delar
// =====================================================================

// Nyckeln "1.2" betyder Core 1, del 2. vikt = ungefär hur många procent av provet.
const DELAR = {
  "1.1": { namn: "Mobila enheter", eng: "Mobile Devices", vikt: 13 },
  "1.2": { namn: "Nätverk", eng: "Networking", vikt: 23 },
  "1.3": { namn: "Hårdvara", eng: "Hardware", vikt: 25 },
  "1.4": { namn: "Virtualisering och moln", eng: "Virtualization and Cloud", vikt: 11 },
  "1.5": { namn: "Felsökning av hårdvara och nätverk", eng: "Hardware and Network Troubleshooting", vikt: 28 },
  "2.1": { namn: "Operativsystem", eng: "Operating Systems", vikt: 28 },
  "2.2": { namn: "Säkerhet", eng: "Security", vikt: 28 },
  "2.3": { namn: "Mjukvarufelsökning", eng: "Software Troubleshooting", vikt: 23 },
  "2.4": { namn: "Arbetsrutiner", eng: "Operational Procedures", vikt: 21 },
};

// Godkäntgräns på skalan 100 till 900
const GODKANT = { 1: 675, 2: 700 };

// Hur frågetyperna heter på skärmen, och en liten hjälptext
const TYPNAMN = {
  flerval: ["Flerval", "Välj ett svar."],
  valj2: ["Välj två", "Välj TVÅ svar."],
  para: ["Para ihop (PBQ)", "Välj rätt svar för varje rad. Ett alternativ kan bli över."],
  ordning: ["Ordning (PBQ)", "Klicka på stegen i den ordning de ska komma. Klicka på ✕ för att ta bort ett."],
};

const BOKSTAVER = "ABCDEFGHIJ";
const FRAGOR = Array.isArray(window.FRAGOR) ? window.FRAGOR : [];
const FRAGA_MED_ID = {};          // snabbt uppslag: FRAGA_MED_ID["C1.2-05"]
FRAGOR.forEach((f) => { FRAGA_MED_ID[f.id] = f; });

function delNyckel(f) { return f.core + "." + f.doman; }

// =====================================================================
// 2. Sparande i webbläsaren
// =====================================================================

const LAGRINGSNYCKEL = "aplus-provet-v1";
let kanSpara = true;   // blir false om webbläsaren inte låter oss spara

// Allt som sparas. fragor = statistik per fråga, rundor = gjorda prov,
// pagaende = ett prov som inte är klart (så du kan fortsätta efter omladdning).
let data = { version: 1, fragor: {}, rundor: [], pagaende: null };

function laddaData() {
  try {
    const text = localStorage.getItem(LAGRINGSNYCKEL);
    if (text) {
      const sparat = JSON.parse(text);
      data.fragor = sparat.fragor || {};
      data.rundor = sparat.rundor || [];
      data.pagaende = sparat.pagaende || null;
    }
  } catch (fel) {
    kanSpara = false;
  }
}

function spara() {
  if (!kanSpara) return;
  try {
    localStorage.setItem(LAGRINGSNYCKEL, JSON.stringify(data));
  } catch (fel) {
    kanSpara = false;
    visaLagringsvarning();
  }
}

function visaLagringsvarning() {
  if (!kanSpara) document.getElementById("lagring-varning").hidden = false;
}

// Datum som text "2026-11-14" (lokal tid). plusDagar flyttar framåt.
function datumText(plusDagar = 0) {
  const d = new Date();
  d.setDate(d.getDate() + plusDagar);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dag = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + m + "-" + dag;
}

// Hämta statistiken för en fråga (skapa en tom om den inte finns)
function stat(id) {
  if (!data.fragor[id]) {
    data.fragor[id] = { sett: 0, ratt: 0, fel: 0, gissat: 0, lada: null, nasta: null, repetera: false, senast: null, tid: 0 };
  }
  return data.fragor[id];
}

// =====================================================================
// 3. Repetition av fel svar
// =====================================================================
// Varje fråga du har svarat fel på (eller gissat på) hamnar i "repetitionskön".
// Den ligger i en låda 0, 1 eller 2. Ju högre låda, desto längre tills den kommer igen.
//   Fel eller gissat -> låda 0, tillbaka i morgon
//   Rätt i låda 0    -> låda 1, tillbaka om 1 dag
//   Rätt i låda 1    -> låda 2, tillbaka om 3 dagar
//   Rätt i låda 2    -> klar! Ur kön (tre rätt i rad)
// Frågor du kan direkt (rätt första gången) hamnar aldrig i kön.

const DAGAR_TILL_NASTA = [1, 1, 3, 7];

function registreraSvar(id, varRatt, gissade) {
  const s = stat(id);
  s.sett++;
  s.tid = Date.now();
  if (varRatt) s.ratt++; else s.fel++;
  if (gissade) s.gissat++;
  // Gissat rätt räknas som "kan inte än", men det är inte lika illa som fel
  s.senast = varRatt && !gissade ? "ratt" : "fel";

  if (!varRatt || gissade) {
    s.repetera = true;
    s.lada = 0;
    s.nasta = datumText(1);
  } else if (s.repetera) {
    s.lada = (s.lada || 0) + 1;
    if (s.lada >= 3) {
      s.repetera = false;          // tre rätt i rad: klar
    }
    s.nasta = datumText(DAGAR_TILL_NASTA[s.lada] || 7);
  } else {
    s.lada = 3;                    // rätt direkt: inget att repetera
    s.nasta = datumText(7);
  }
}

// Frågor som ska repeteras idag (eller som det redan är dags för)
function fragorAttRepetera() {
  const idag = datumText(0);
  return FRAGOR.filter((f) => {
    const s = data.fragor[f.id];
    return s && s.repetera && s.nasta && s.nasta <= idag;
  });
}

function antalIRepetitionskon() {
  return FRAGOR.filter((f) => data.fragor[f.id] && data.fragor[f.id].repetera).length;
}

// =====================================================================
// 4. Välja frågor till ett prov
// =====================================================================

function blanda(lista) {
  // Fisher-Yates: byter plats på slumpade par, ger en jämn blandning
  const kopia = lista.slice();
  for (let i = kopia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kopia[i], kopia[j]] = [kopia[j], kopia[i]];
  }
  return kopia;
}

// Lägre tal = viktigare att ta med.
// Först frågor som ska repeteras, sedan sådana du aldrig sett, sist de du kan.
function prioritet(f) {
  const s = data.fragor[f.id];
  const idag = datumText(0);
  if (!s || s.sett === 0) return 1 + Math.random();
  if (s.repetera && s.nasta <= idag) return 0 + Math.random();
  if (s.repetera) return 2 + Math.random();
  return 3 + (s.lada || 0) + Math.random();
}

// Välj "antal" frågor bland valda delar, fördelade efter hur stor del av provet
// varje del är (precis som det riktiga provet).
function valjFragor(delnycklar, antal) {
  const perDel = {};
  delnycklar.forEach((d) => {
    perDel[d] = FRAGOR.filter((f) => delNyckel(f) === d).sort((a, b) => prioritet(a) - prioritet(b));
  });
  const totalVikt = delnycklar.reduce((summa, d) => summa + DELAR[d].vikt, 0);
  const valda = [];
  const tagna = {};
  delnycklar.forEach((d) => { tagna[d] = 0; });

  while (valda.length < antal) {
    // Ta från den del som ligger mest efter sin andel
    let basta = null;
    let mestEfter = -Infinity;
    delnycklar.forEach((d) => {
      if (tagna[d] >= perDel[d].length) return;
      const borHa = (DELAR[d].vikt / totalVikt) * (valda.length + 1);
      const efter = borHa - tagna[d];
      if (efter > mestEfter) { mestEfter = efter; basta = d; }
    });
    if (basta === null) break;   // slut på frågor
    valda.push(perDel[basta][tagna[basta]]);
    tagna[basta]++;
  }
  return blanda(valda).map((f) => f.id);
}

// =====================================================================
// 5. Rätta ett svar
// =====================================================================
// Svaren sparas med frågans egna bokstäver (från frågebanken), inte de
// bokstäver som visas på skärmen, eftersom alternativen blandas.
//   flerval: "B"     valj2: ["A", "C"]     para och ordning: ["E", "A", "D", ...]

function arKomplett(f, svar) {
  if (svar === undefined || svar === null) return false;
  if (f.typ === "flerval") return typeof svar === "string" && svar !== "";
  if (f.typ === "valj2") return svar.length === 2;
  if (f.typ === "para") return svar.length === f.poster.length && svar.every((b) => b);
  if (f.typ === "ordning") return svar.length === f.ratt.length;
  return false;
}

// Returnerar { ratt: true/false, delar: antal rätta rader, av: antal rader }
function ratta(f, svar) {
  if (!arKomplett(f, svar)) return { ratt: false, delar: 0, av: 1, obesvarad: true };
  if (f.typ === "flerval") {
    return { ratt: svar === f.ratt, delar: svar === f.ratt ? 1 : 0, av: 1 };
  }
  if (f.typ === "valj2") {
    const rattaValda = svar.filter((b) => f.ratt.includes(b)).length;
    return { ratt: rattaValda === 2, delar: rattaValda, av: 2 };
  }
  // para och ordning: jämför rad för rad
  let rattaRader = 0;
  for (let i = 0; i < f.ratt.length; i++) {
    if (svar[i] === f.ratt[i]) rattaRader++;
  }
  return { ratt: rattaRader === f.ratt.length, delar: rattaRader, av: f.ratt.length };
}

// =====================================================================
// 6. Rita frågan
// =====================================================================

// Gör om text till säker HTML. ** blir fetstil och ` blir kod.
function html(text) {
  return String(text || "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`(.+?)`/g, "<code>$1</code>");
}

function stycken(text) {
  return String(text || "").split("\n").filter(Boolean).map((r) => "<p>" + html(r) + "</p>").join("");
}

const $ = (id) => document.getElementById(id);

// Berättar för resten av sidan att något hänt (t.ex. "aplus:svar" när du svarat).
// js/beloning.js lyssnar på de här meddelandena och visar animationer och combo.
// Så slipper app.js veta något om utseendet.
function meddela(namn, detalj) {
  document.dispatchEvent(new CustomEvent(namn, { detail: detalj || {} }));
}

// Den runda (det prov) som pågår just nu
let runda = null;

function aktuellFraga() { return FRAGA_MED_ID[runda.ids[runda.index]]; }
function aktuelltSvar() { return runda.svar[runda.ids[runda.index]]; }
function arBesvarad(id) { return runda.lasta[id] === true; }   // övning: svaret är inskickat

function ritaFraga() {
  const f = aktuellFraga();
  const id = f.id;
  const ovning = runda.lage !== "prov";
  const last = ovning && arBesvarad(id);   // går inte att ändra längre

  $("fraga-nummer").textContent = "Fråga " + (runda.index + 1) + " av " + runda.ids.length;
  $("framsteg-stapel").style.transform = "scaleX(" + (runda.index / runda.ids.length) + ")";
  $("fraga-id").textContent = f.id;
  $("fraga-typ").textContent = TYPNAMN[f.typ][0];
  // I provläget visas inte området, precis som på riktiga provet
  $("fraga-doman").textContent = ovning ? "Core " + f.core + " · " + DELAR[delNyckel(f)].namn : "";
  $("fraga-text").innerHTML = stycken(f.fraga);
  $("fraga-hjalp").textContent = TYPNAMN[f.typ][1];
  $("gissade").checked = !!runda.gissade[id];
  $("gissade").disabled = last;

  const yta = $("svar-yta");
  yta.innerHTML = "";
  if (f.typ === "flerval" || f.typ === "valj2") ritaAlternativ(f, yta, last);
  else if (f.typ === "para") ritaPara(f, yta, last);
  else ritaOrdning(f, yta, last);

  // Feedback (bara i övningsläget, när frågan är besvarad)
  const fb = $("feedback");
  if (last) {
    fb.innerHTML = feedbackHtml(f, runda.svar[id], runda.gissade[id]);
    fb.hidden = false;
  } else {
    fb.hidden = true;
    fb.innerHTML = "";
  }
  uppdateraKnappar();
  if (runda.lage === "prov") ritaProvkarta();
  meddela("aplus:fraga", { index: runda.index, antal: runda.ids.length, lage: runda.lage });
}

// Flerval och välj två: en knapp per alternativ, i blandad ordning
function ritaAlternativ(f, yta, last) {
  const ordning = runda.blandat[f.id];
  const svar = aktuelltSvar();
  const lista = document.createElement("div");
  lista.className = "alternativ";
  ordning.forEach((orig, plats) => {
    const knapp = document.createElement("button");
    knapp.className = "alt";
    knapp.disabled = last;
    const vald = f.typ === "flerval" ? svar === orig : (svar || []).includes(orig);
    if (vald) knapp.classList.add("vald");
    knapp.innerHTML = '<span class="bokstav">' + BOKSTAVER[plats] + "</span><span>" + html(f.alternativ[orig]) + "</span>";
    knapp.addEventListener("click", () => valjAlternativ(orig));
    lista.appendChild(knapp);
  });
  yta.appendChild(lista);
}

function valjAlternativ(orig) {
  const f = aktuellFraga();
  if (runda.lage !== "prov" && arBesvarad(f.id)) return;
  if (f.typ === "flerval") {
    runda.svar[f.id] = orig;
  } else {
    let valda = (runda.svar[f.id] || []).slice();
    if (valda.includes(orig)) valda = valda.filter((b) => b !== orig);
    else {
      valda.push(orig);
      if (valda.length > 2) valda.shift();   // max två: släpp det äldsta valet
    }
    runda.svar[f.id] = valda;
  }
  sparaRunda();
  ritaFraga();
}

// Para ihop: en rullista per rad
function ritaPara(f, yta, last) {
  const svar = runda.svar[f.id] || new Array(f.poster.length).fill("");
  const alternativOrdning = runda.blandat[f.id];
  f.poster.forEach((post, i) => {
    const rad = document.createElement("div");
    rad.className = "para-rad";
    const etikett = document.createElement("div");
    etikett.innerHTML = "<strong>" + (i + 1) + ".</strong> " + html(post);
    const lista = document.createElement("select");
    lista.disabled = last;
    lista.innerHTML = '<option value="">Välj...</option>' +
      alternativOrdning.map((b) => '<option value="' + b + '">' + html(f.alternativ[b]) + "</option>").join("");
    lista.value = svar[i] || "";
    if (svar[i]) lista.classList.add("ifylld");
    lista.addEventListener("change", () => {
      const nytt = (runda.svar[f.id] || new Array(f.poster.length).fill("")).slice();
      nytt[i] = lista.value;
      runda.svar[f.id] = nytt;
      lista.classList.toggle("ifylld", !!lista.value);
      sparaRunda();
      uppdateraKnappar();
      if (runda.lage === "prov") ritaProvkarta();
    });
    rad.appendChild(etikett);
    rad.appendChild(lista);
    yta.appendChild(rad);
  });
}

// Ordning: klicka på stegen i tur och ordning
function ritaOrdning(f, yta, last) {
  const svar = runda.svar[f.id] || [];
  const kvar = runda.blandat[f.id].filter((b) => !svar.includes(b));

  const rubrik1 = document.createElement("div");
  rubrik1.className = "ordning-rubrik";
  rubrik1.textContent = "Din ordning";
  yta.appendChild(rubrik1);

  const placerade = document.createElement("div");
  placerade.className = "ordning-lista" + (svar.length ? "" : " tom");
  if (!svar.length) placerade.textContent = "Klicka på ett steg nedanför för att lägga det först.";
  svar.forEach((b, i) => {
    const post = document.createElement("div");
    post.className = "ord-post placerad";
    post.innerHTML = '<span class="nr">' + (i + 1) + '</span><span class="text">' + html(f.alternativ[b]) + "</span>";
    if (!last) {
      // Små knappar: flytta upp, flytta ner, ta bort
      [["↑", -1, "Flytta upp"], ["↓", 1, "Flytta ner"], ["✕", 0, "Ta bort"]].forEach(([tecken, steg, titel]) => {
        const k = document.createElement("button");
        k.textContent = tecken;
        k.title = titel;
        k.addEventListener("click", () => andraOrdning(b, steg));
        post.appendChild(k);
      });
    }
    placerade.appendChild(post);
  });
  yta.appendChild(placerade);

  if (kvar.length) {
    const rubrik2 = document.createElement("div");
    rubrik2.className = "ordning-rubrik";
    rubrik2.textContent = "Kvar att placera";
    yta.appendChild(rubrik2);
    const kvarLista = document.createElement("div");
    kvarLista.className = "ordning-lista";
    kvar.forEach((b, i) => {
      const post = document.createElement("div");
      post.className = "ord-post kvar";
      post.tabIndex = 0;
      post.innerHTML = '<span class="bokstav">' + BOKSTAVER[i] + '</span><span class="text">' + html(f.alternativ[b]) + "</span>";
      post.addEventListener("click", () => andraOrdning(b, "lagg"));
      kvarLista.appendChild(post);
    });
    yta.appendChild(kvarLista);
  }
}

function andraOrdning(b, steg) {
  const f = aktuellFraga();
  if (runda.lage !== "prov" && arBesvarad(f.id)) return;
  const svar = (runda.svar[f.id] || []).slice();
  const plats = svar.indexOf(b);
  if (steg === "lagg") svar.push(b);
  else if (steg === 0) svar.splice(plats, 1);
  else {
    const ny = plats + steg;
    if (ny < 0 || ny >= svar.length) return;
    [svar[plats], svar[ny]] = [svar[ny], svar[plats]];
  }
  runda.svar[f.id] = svar;
  sparaRunda();
  ritaFraga();
}

// =====================================================================
// 7. Feedback: varför varje alternativ är rätt eller fel
// =====================================================================

// Ta bort "Rätt!" och "Fel." i början, eftersom vi visar det själva med färg
function rensaForklaring(text) {
  return String(text || "").replace(/^(Rätt!|Fel\.|Fel!)\s*/, "");
}

function feedbackHtml(f, svar, gissade) {
  const resultat = ratta(f, svar);
  let ut = "";

  // Domen högst upp
  if (resultat.obesvarad) {
    ut += '<div class="dom fel">Inte besvarad</div>';
  } else if (resultat.ratt && gissade) {
    ut += '<div class="dom halv">✓ Rätt, men du gissade. Frågan kommer tillbaka i morgon.</div>';
  } else if (resultat.ratt) {
    ut += '<div class="dom ratt">✓ Rätt!</div>';
  } else if (resultat.delar > 0) {
    ut += '<div class="dom halv">Nästan: ' + resultat.delar + " av " + resultat.av + " rätt. Det krävs alla för poäng.</div>";
  } else {
    ut += '<div class="dom fel">✗ Inte rätt</div>';
  }

  if (f.typ === "flerval" || f.typ === "valj2") {
    // Visa alternativen i samma ordning som på skärmen
    const ordning = (runda && runda.blandat[f.id]) || Object.keys(f.alternativ);
    const valda = f.typ === "flerval" ? [svar] : (svar || []);
    ordning.forEach((orig, plats) => {
      const arRatt = f.ratt.includes(orig);
      const ditt = valda.includes(orig);
      const klass = "fb-alt " + (arRatt ? "ratt" : "fel") + (ditt ? " ditt" : "");
      const markor = arRatt ? "✓ Rätt svar" : (ditt ? "✗ Fel" : "Fel");
      ut += '<div class="' + klass + '"><div class="fb-huvud"><span>' + BOKSTAVER[plats] + ". " + html(f.alternativ[orig]) + "</span>" +
        (ditt ? '<span class="ditt-val">DITT VAL</span>' : "") + "</div>" +
        '<div class="fb-forklaring"><strong>' + markor + ".</strong> " + html(rensaForklaring(f.forklaringar[orig])) + "</div></div>";
    });
  } else if (f.typ === "para") {
    ut += '<table class="fb-tabell"><tr><th>Rad</th><th>Ditt svar</th><th>Rätt svar</th><th></th></tr>';
    f.poster.forEach((post, i) => {
      const ditt = (svar || [])[i];
      const ok = ditt === f.ratt[i];
      ut += '<tr class="' + (ok ? "ratt" : "fel") + '"><td>' + html(post) + "</td><td>" +
        (ditt ? html(f.alternativ[ditt]) : "<em>tomt</em>") + "</td><td>" + html(f.alternativ[f.ratt[i]]) +
        '</td><td class="bock">' + (ok ? "✓" : "✗") + "</td></tr>";
    });
    ut += "</table>";
    const over = Object.keys(f.alternativ).filter((b) => !f.ratt.includes(b));
    if (over.length) {
      ut += '<p class="overblivet">Blev över (hör inte till någon rad): ' + over.map((b) => html(f.alternativ[b])).join(", ") + "</p>";
    }
  } else {
    ut += '<table class="fb-tabell"><tr><th>Plats</th><th>Din ordning</th><th>Rätt ordning</th><th></th></tr>';
    f.ratt.split("").forEach((b, i) => {
      const ditt = (svar || [])[i];
      const ok = ditt === b;
      ut += '<tr class="' + (ok ? "ratt" : "fel") + '"><td>' + (i + 1) + "</td><td>" +
        (ditt ? html(f.alternativ[ditt]) : "<em>tomt</em>") + "</td><td>" + html(f.alternativ[b]) +
        '</td><td class="bock">' + (ok ? "✓" : "✗") + "</td></tr>";
    });
    ut += "</table>";
  }

  if (f.forklaring) ut += '<p class="fb-text"><strong>Förklaring:</strong> ' + html(f.forklaring) + "</p>";
  if (f.minnesregel) ut += '<div class="minnesregel"><strong>Att komma ihåg:</strong> ' + html(f.minnesregel) + "</div>";
  return ut;
}

// =====================================================================
// 8. Gången i ett prov
// =====================================================================

// Skapa en ny runda. lage = "ovning", "prov" eller "repetera".
function startaRunda(ids, lage, core) {
  if (!ids.length) return;
  const blandat = {};
  ids.forEach((id) => {
    const f = FRAGA_MED_ID[id];
    // Alternativen blandas så att du inte lär dig "svaret är alltid D"
    blandat[id] = blanda(Object.keys(f.alternativ));
  });
  runda = {
    lage, core, ids, index: 0, blandat,
    svar: {}, gissade: {}, lasta: {}, flaggor: {},
    // Provläget: en minut per fråga, som riktiga provet (90 frågor på 90 minuter)
    sekunderKvar: lage === "prov" ? ids.length * 60 : null,
    start: Date.now(),
  };
  sparaRunda();
  visaVy("fraga");
  ritaFraga();
  startaKlocka();
}

function sparaRunda() {
  data.pagaende = runda;
  spara();
}

function uppdateraKnappar() {
  const f = aktuellFraga();
  const ovning = runda.lage !== "prov";
  const komplett = arKomplett(f, aktuelltSvar());
  const sista = runda.index === runda.ids.length - 1;

  $("flagga-knapp").hidden = ovning;
  $("bakat-knapp").hidden = ovning;
  $("bakat-knapp").disabled = runda.index === 0;
  $("flagga-knapp").textContent = runda.flaggor[f.id] ? "⚑ Avmarkera" : "⚑ Markera";

  if (ovning) {
    const besvarad = arBesvarad(f.id);
    $("svara-knapp").hidden = besvarad;
    $("svara-knapp").disabled = !komplett;
    $("nasta-knapp").hidden = !besvarad;
    $("nasta-knapp").textContent = sista ? "Se resultatet →" : "Nästa →";
  } else {
    $("svara-knapp").hidden = true;
    $("nasta-knapp").hidden = false;
    $("nasta-knapp").textContent = sista ? "Lämna in provet" : "Nästa →";
  }
}

// Övningsläget: skicka in svaret och visa feedback direkt
function svara() {
  const f = aktuellFraga();
  if (runda.lage === "prov" || arBesvarad(f.id) || !arKomplett(f, aktuelltSvar())) return;
  runda.gissade[f.id] = $("gissade").checked;
  runda.lasta[f.id] = true;
  const resultat = ratta(f, aktuelltSvar());
  registreraSvar(f.id, resultat.ratt, runda.gissade[f.id]);
  sparaRunda();
  ritaFraga();
  meddela("aplus:svar", { ratt: resultat.ratt, gissade: runda.gissade[f.id], delar: resultat.delar, av: resultat.av });
  $("feedback").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

let inlamningBekraftad = false;

function nasta() {
  const sista = runda.index === runda.ids.length - 1;
  if (runda.lage === "prov") {
    runda.gissade[aktuellFraga().id] = $("gissade").checked;
    if (sista) {
      // Fråga en gång om det finns obesvarade frågor
      const obesvarade = runda.ids.filter((id) => !arKomplett(FRAGA_MED_ID[id], runda.svar[id])).length;
      if (obesvarade && !inlamningBekraftad) {
        inlamningBekraftad = true;
        $("nasta-knapp").textContent = obesvarade + " obesvarade. Klicka igen för att lämna in";
        return;
      }
      avslutaRunda(true);
      return;
    }
  } else if (sista) {
    avslutaRunda(true);
    return;
  }
  gaTill(runda.index + 1);
}

function gaTill(index) {
  if (runda.lage === "prov") runda.gissade[aktuellFraga().id] = $("gissade").checked;
  inlamningBekraftad = false;
  runda.index = index;
  sparaRunda();
  ritaFraga();
  window.scrollTo({ top: 0 });
}

function ritaProvkarta() {
  const karta = $("provkarta");
  karta.hidden = false;
  karta.innerHTML = "";
  runda.ids.forEach((id, i) => {
    const k = document.createElement("button");
    k.textContent = i + 1;
    if (arKomplett(FRAGA_MED_ID[id], runda.svar[id])) k.classList.add("besvarad");
    if (runda.flaggor[id]) k.classList.add("flaggad");
    if (i === runda.index) k.classList.add("aktiv");
    k.title = runda.flaggor[id] ? "Markerad" : "";
    k.addEventListener("click", () => gaTill(i));
    karta.appendChild(k);
  });
}

// --- Klockan i provläget ---
let klockId = null;

function startaKlocka() {
  clearInterval(klockId);
  const klocka = $("klocka");
  if (runda.lage !== "prov") { klocka.hidden = true; $("provkarta").hidden = true; return; }
  klocka.hidden = false;
  const visa = () => {
    const min = Math.floor(runda.sekunderKvar / 60);
    const sek = runda.sekunderKvar % 60;
    klocka.textContent = "⏱ " + min + ":" + String(sek).padStart(2, "0");
    klocka.classList.toggle("bradskande", runda.sekunderKvar < 120);
  };
  visa();
  klockId = setInterval(() => {
    runda.sekunderKvar--;
    visa();
    if (runda.sekunderKvar % 10 === 0) sparaRunda();
    if (runda.sekunderKvar <= 0) {
      clearInterval(klockId);
      avslutaRunda(true);   // tiden är slut: lämna in automatiskt
    }
  }, 1000);
}

// helt = true: alla frågor räknas (obesvarade blir fel, som på provet).
// helt = false: bara de du hunnit svara på räknas (när du avbryter).
function avslutaRunda(helt) {
  clearInterval(klockId);
  if (runda.lage === "prov") runda.gissade[aktuellFraga().id] = $("gissade").checked;

  let ids = runda.ids;
  if (!helt) {
    ids = ids.filter((id) => runda.lage === "prov" ? arKomplett(FRAGA_MED_ID[id], runda.svar[id]) : arBesvarad(id));
  }

  // I provläget sparas statistiken först nu (i övningen sparades den vid varje svar)
  if (runda.lage === "prov") {
    ids.forEach((id) => {
      const f = FRAGA_MED_ID[id];
      registreraSvar(id, ratta(f, runda.svar[id]).ratt, runda.gissade[id]);
    });
  }

  // Räkna ihop per del
  const perDel = {};
  let antalRatt = 0;
  ids.forEach((id) => {
    const f = FRAGA_MED_ID[id];
    const d = delNyckel(f);
    if (!perDel[d]) perDel[d] = [0, 0];
    perDel[d][1]++;
    if (ratta(f, runda.svar[id]).ratt) { perDel[d][0]++; antalRatt++; }
  });

  const klarRunda = runda;
  klarRunda.raknade = ids;
  if (ids.length) {
    data.rundor.push({
      datum: new Date().toISOString(), lage: runda.lage, core: runda.core,
      antal: ids.length, ratt: antalRatt, perDel,
      minuter: Math.round((Date.now() - runda.start) / 60000),
    });
    if (data.rundor.length > 200) data.rundor = data.rundor.slice(-200);
  }
  data.pagaende = null;
  spara();
  runda = null;

  if (!ids.length) { visaStart(); return; }
  visaResultat(klarRunda, perDel, antalRatt, ids.length);
}

// =====================================================================
// 9. Resultatsidan
// =====================================================================

let senasteFelIds = [];

function stapelKlass(procent) {
  if (procent >= 80) return "bra";
  if (procent >= 60) return "mellan";
  return "svag";
}

function omradeHtml(nyckel, ratt, totalt, extra) {
  const procent = totalt ? Math.round((100 * ratt) / totalt) : 0;
  const del = DELAR[nyckel];
  return '<div class="omrade"><div class="omrade-huvud"><span>Core ' + nyckel[0] + " · " + del.namn +
    ' <span class="dampad liten">(' + del.eng + ")</span></span>" +
    '<span class="tal">' + (extra || ratt + " av " + totalt) + " · " + procent + "%</span></div>" +
    '<div class="stapel"><div class="stapel-fyllning ' + stapelKlass(procent) + '" style="width:' + procent + '%"></div></div></div>';
}

function visaResultat(r, perDel, antalRatt, antal) {
  const procent = Math.round((100 * antalRatt) / antal);

  // Ringen och rubriken
  const ring = $("resultat-ring");
  ring.style.setProperty("--procent", procent);
  ring.style.setProperty("--farg", procent >= 75 ? "var(--ratt)" : procent >= 60 ? "var(--gul)" : "var(--fel)");
  $("resultat-procent").textContent = procent + "%";
  const lagetNamn = { ovning: "Övning", prov: "Provläge", repetera: "Repetition" }[r.lage];
  $("resultat-rubrik").textContent = procent >= 85 ? "Riktigt bra!" : procent >= 70 ? "Bra jobbat!" : procent >= 50 ? "På god väg" : "Bra att du övar";
  $("resultat-text").textContent = lagetNamn + ": " + antalRatt + " av " + antal + " rätt.";

  // Grov uppskattning på provets skala (100 till 900)
  const grans = r.core === 1 ? GODKANT[1] : GODKANT[2];
  const skala = Math.round(100 + 8 * procent);
  $("resultat-skala").innerHTML = "Ungefär <strong>" + skala + " av 900</strong> på provets skala. Godkänt är " + grans +
    (r.core === 0 ? " för Core 2 (675 för Core 1)" : "") + ": " +
    (skala >= grans ? '<span class="godkand">över gränsen</span>' : '<span class="underkand">under gränsen</span>') +
    '. <span class="dampad">CompTIA räknar inte exakt så här, så se det som en fingervisning.</span>';

  // Per område
  const nycklar = Object.keys(perDel).sort();
  $("per-omrade").innerHTML = nycklar.map((d) => omradeHtml(d, perDel[d][0], perDel[d][1])).join("");

  // Svaga områden: under 75 % rätt, sämst först, högst tre
  const felIds = r.raknade.filter((id) => !ratta(FRAGA_MED_ID[id], r.svar[id]).ratt);
  senasteFelIds = r.raknade.filter((id) => felIds.includes(id) || r.gissade[id]);
  const svaga = nycklar
    .map((d) => ({ d, andel: perDel[d][0] / perDel[d][1] }))
    .filter((x) => x.andel < 0.75)
    .sort((a, b) => a.andel - b.andel || DELAR[b.d].vikt - DELAR[a.d].vikt)
    .slice(0, 3);

  if (!svaga.length) {
    $("svaga-omraden").innerHTML = '<p>Inga svaga områden i det här provet, alla låg på 75 % eller mer. Snyggt! ' +
      (felIds.length ? "Kolla ändå genomgången av de " + felIds.length + " du missade." : "") + "</p>";
  } else {
    $("svaga-omraden").innerHTML = svaga.map(({ d, andel }) => {
      const del = DELAR[d];
      const missade = felIds.filter((id) => delNyckel(FRAGA_MED_ID[id]) === d).map((id) => FRAGA_MED_ID[id]);
      const punkter = missade.map((f) => {
        const kort = f.fraga.split("\n")[0];
        const text = kort.length > 110 ? kort.slice(0, 107) + "..." : kort;
        return "<li>" + html(text) + (f.minnesregel ? '<br><span class="minne">' + html(f.minnesregel) + "</span>" : "") + "</li>";
      }).join("");
      return '<div class="svag-post"><h3>' + del.namn + " (" + del.eng + "): " + Math.round(andel * 100) + "% rätt</h3>" +
        '<div class="dampad liten">Ungefär ' + del.vikt + " % av provet.</div>" +
        // Knappen startar en övning med bara det här området (kopplas i init, längre ner)
        '<button class="knapp ova-omrade" data-del="' + d + '">Öva på ' + html(del.namn.toLowerCase()) + " (10 frågor)</button>" +
        (punkter ? "<ul>" + punkter + "</ul>" : "") + "</div>";
    }).join("");
  }

  // Genomgång av alla frågor: fel först
  const sorterade = r.raknade.slice().sort((a, b) => {
    const ra = ratta(FRAGA_MED_ID[a], r.svar[a]).ratt ? 1 : 0;
    const rb = ratta(FRAGA_MED_ID[b], r.svar[b]).ratt ? 1 : 0;
    return ra - rb;
  });
  $("genomgang").innerHTML = sorterade.map((id) => {
    const f = FRAGA_MED_ID[id];
    const res = ratta(f, r.svar[id]);
    const klass = res.obesvarad ? "obesvarad" : res.ratt ? "ratt" : "fel";
    const tecken = res.obesvarad ? "–" : res.ratt ? "✓" : "✗";
    return '<details class="genomgang-post ' + klass + '"><summary><span class="tecken">' + tecken + "</span>" +
      '<span class="kort-text">' + html(f.fraga.split("\n")[0]) + '</span><span class="bricka">' + f.id + "</span></summary>" +
      '<div class="innehall"><div class="fraga-text">' + stycken(f.fraga) + "</div>" + feedbackMedRunda(f, r) + "</div></details>";
  }).join("");

  $("ova-fel-knapp").hidden = senasteFelIds.length === 0;
  $("ova-fel-knapp").textContent = "Öva på felen nu (" + senasteFelIds.length + ")";
  visaVy("resultat");
  window.scrollTo({ top: 0 });
  meddela("aplus:resultat", { procent, antalRatt, antal, lage: r.lage });
}

// feedbackHtml läser blandningen från den globala "runda". Efter ett prov är den
// borttagen, så vi lånar in den avslutade rundan en kort stund.
function feedbackMedRunda(f, r) {
  const sparad = runda;
  runda = r;
  const ut = feedbackHtml(f, r.svar[f.id], r.gissade[f.id]);
  runda = sparad;
  return ut;
}

// =====================================================================
// 10. Statistiksidan
// =====================================================================

// Hur många frågor i en del du "kan" (senaste svaret rätt och inte gissat)
function kanIDel(d) {
  const fragor = FRAGOR.filter((f) => delNyckel(f) === d);
  const kan = fragor.filter((f) => data.fragor[f.id] && data.fragor[f.id].senast === "ratt").length;
  const sedda = fragor.filter((f) => data.fragor[f.id] && data.fragor[f.id].sett > 0).length;
  return { kan, sedda, totalt: fragor.length };
}

function visaStatistik() {
  // Beredskap per core: viktat medel av andel "kan" per del
  $("beredskap").innerHTML = [1, 2].map((core) => {
    const nycklar = Object.keys(DELAR).filter((d) => d[0] === String(core));
    let summa = 0, vikter = 0;
    nycklar.forEach((d) => {
      const k = kanIDel(d);
      summa += DELAR[d].vikt * (k.totalt ? k.kan / k.totalt : 0);
      vikter += DELAR[d].vikt;
    });
    const procent = Math.round((100 * summa) / vikter);
    return '<div class="beredskap-rad"><strong>Core ' + core + '</strong><div class="stapel"><div class="stapel-fyllning ' +
      stapelKlass(procent) + '" style="width:' + procent + '%"></div></div><span>' + procent + "%</span></div>";
  }).join("");

  $("stat-omraden").innerHTML = Object.keys(DELAR).map((d) => {
    const k = kanIDel(d);
    return omradeHtml(d, k.kan, k.totalt, k.kan + " av " + k.totalt + " kan (" + k.sedda + " sedda)");
  }).join("");

  const senaste = data.rundor.slice(-12).reverse();
  if (!senaste.length) {
    $("historik").innerHTML = '<p class="dampad">Inga prov gjorda än.</p>';
  } else {
    const lagen = { ovning: "Övning", prov: "Provläge", repetera: "Repetition" };
    $("historik").innerHTML = '<table class="historik-tabell"><tr><th>Datum</th><th>Läge</th><th>Prov</th><th>Rätt</th></tr>' +
      senaste.map((r) => {
        const d = new Date(r.datum);
        const datum = d.toLocaleDateString("sv-SE") + " " + d.toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" });
        return "<tr><td>" + datum + "</td><td>" + lagen[r.lage] + "</td><td>" + (r.core ? "Core " + r.core : "Båda") +
          "</td><td>" + r.ratt + " / " + r.antal + " (" + Math.round((100 * r.ratt) / r.antal) + "%)</td></tr>";
      }).join("") + "</table>";
  }
  visaVy("statistik");
}

// --- Spara till fil och läsa in fil (för att flytta mellan datorerna) ---
function exportera() {
  const innehall = JSON.stringify({ version: 1, fragor: data.fragor, rundor: data.rundor }, null, 1);
  const blob = new Blob([innehall], { type: "application/json" });
  const lank = document.createElement("a");
  lank.href = URL.createObjectURL(blob);
  lank.download = "aplus-provet-framsteg.json";
  document.body.appendChild(lank);
  lank.click();
  lank.remove();
  $("fil-meddelande").textContent = "Sparad som aplus-provet-framsteg.json i Hämtade filer (Downloads).";
}

// Slå ihop en inläst fil med det som redan finns. För varje fråga vinner den
// version som besvarades senast, så inget försvinner om du övat på båda datorerna.
function importera(fil) {
  const lasare = new FileReader();
  lasare.onload = () => {
    try {
      const inlast = JSON.parse(lasare.result);
      if (!inlast || typeof inlast.fragor !== "object") throw new Error("fel format");
      let antal = 0;
      Object.entries(inlast.fragor).forEach(([id, s]) => {
        const nu = data.fragor[id];
        if (!nu || (s.tid || 0) > (nu.tid || 0)) { data.fragor[id] = s; antal++; }
      });
      const kanda = new Set(data.rundor.map((r) => r.datum));
      (inlast.rundor || []).forEach((r) => { if (!kanda.has(r.datum)) data.rundor.push(r); });
      data.rundor.sort((a, b) => (a.datum < b.datum ? -1 : 1));
      spara();
      $("fil-meddelande").textContent = "Inläst! " + antal + " frågor uppdaterades.";
      visaStatistik();
    } catch (fel) {
      $("fil-meddelande").textContent = "Kunde inte läsa filen. Är det rätt fil (aplus-provet-framsteg.json)?";
    }
  };
  lasare.readAsText(fil);
}

let nollstallBekraftad = false;
function nollstall() {
  if (!nollstallBekraftad) {
    nollstallBekraftad = true;
    $("nollstall-knapp").textContent = "Säker? Klicka igen för att radera allt";
    return;
  }
  data = { version: 1, fragor: {}, rundor: [], pagaende: null };
  spara();
  nollstallBekraftad = false;
  $("nollstall-knapp").textContent = "Nollställ allt";
  $("fil-meddelande").textContent = "Allt är nollställt.";
  visaStatistik();
}

// =====================================================================
// 11. Startsidan, vyer och kortkommandon
// =====================================================================

const val = { core: "1", lage: "ovning", antal: 20, delar: new Set(Object.keys(DELAR)) };

function visaVy(namn) {
  document.querySelectorAll(".vy").forEach((v) => { v.hidden = v.id !== "vy-" + namn; });
  meddela("aplus:vy", { namn });
}

function visaStart() {
  if (runda) { clearInterval(klockId); runda = null; }
  // Repetitionsrutan
  const idag = fragorAttRepetera().length;
  const ko = antalIRepetitionskon();
  $("repetera-tal").textContent = idag;
  $("repetera-knapp").disabled = idag === 0;
  $("repetera-beskrivning").textContent = idag
    ? "Frågor du har svarat fel på eller gissat på. Svara rätt tre gånger (med några dagars mellanrum) så är de klara."
    : ko
      ? ko + " frågor ligger i kön men ingen är dags idag. Kom tillbaka i morgon."
      : "Svarar du fel (eller gissar) kommer frågan tillbaka i morgon, sedan om 1 och 3 dagar tills du kan den.";

  // Påbörjat prov?
  const p = data.pagaende;
  const giltig = p && Array.isArray(p.ids) && p.ids.every((id) => FRAGA_MED_ID[id]);
  $("fortsatt-ruta").hidden = !giltig;
  if (giltig) {
    const besvarade = p.ids.filter((id) => arKomplett(FRAGA_MED_ID[id], p.svar[id])).length;
    $("fortsatt-text").textContent = { ovning: "Övning", prov: "Provläge", repetera: "Repetition" }[p.lage] +
      ", " + besvarade + " av " + p.ids.length + " besvarade.";
  }
  ritaDelar();
  visaVy("start");
}

function ritaDelar() {
  const yta = $("val-delar");
  yta.innerHTML = "";
  Object.keys(DELAR).forEach((d) => {
    if (val.core !== "0" && d[0] !== val.core) return;
    const k = kanIDel(d);
    const etikett = document.createElement("label");
    etikett.className = "del";
    etikett.innerHTML = '<input type="checkbox"' + (val.delar.has(d) ? " checked" : "") + "><span>" +
      (val.core === "0" ? "C" + d[0] + " " : "") + DELAR[d].namn + '</span><span class="del-procent">' +
      (k.sedda ? Math.round((100 * k.kan) / k.totalt) + "% kan" : k.totalt + " frågor") + "</span>";
    etikett.querySelector("input").addEventListener("change", (e) => {
      if (e.target.checked) val.delar.add(d); else val.delar.delete(d);
      uppdateraStartInfo();
    });
    yta.appendChild(etikett);
  });
  uppdateraStartInfo();
}

function valdaDelar() {
  return Object.keys(DELAR).filter((d) => val.delar.has(d) && (val.core === "0" || d[0] === val.core));
}

function uppdateraStartInfo() {
  const delar = valdaDelar();
  const finns = FRAGOR.filter((f) => delar.includes(delNyckel(f))).length;
  const antal = Math.min(val.antal, finns);
  $("starta-knapp").disabled = antal === 0;
  $("start-info").textContent = !delar.length
    ? "Välj minst ett område."
    : antal + " frågor av " + finns + " möjliga" + (val.lage === "prov" ? ", " + antal + " minuter." : ".") +
      (val.antal > finns ? " (Det finns inte fler frågor i de valda områdena.)" : "");
}

// Knappgrupper på startsidan (bara en vald i taget)
function kopplaValgrupp(gruppId, nyckel, omvandla) {
  $(gruppId).querySelectorAll(".val").forEach((knapp) => {
    knapp.addEventListener("click", () => {
      $(gruppId).querySelectorAll(".val").forEach((k) => k.classList.remove("vald"));
      knapp.classList.add("vald");
      val[nyckel] = omvandla ? omvandla(knapp.dataset.varde) : knapp.dataset.varde;
      if (nyckel === "core") ritaDelar(); else uppdateraStartInfo();
    });
  });
}

function startaNytt() {
  const ids = valjFragor(valdaDelar(), val.antal);
  startaRunda(ids, val.lage, Number(val.core));
}

function fortsatt() {
  runda = data.pagaende;
  // Gamla sparade rundor kan sakna fält; fyll i så att inget går sönder
  runda.lasta = runda.lasta || {};
  runda.flaggor = runda.flaggor || {};
  runda.gissade = runda.gissade || {};
  visaVy("fraga");
  ritaFraga();
  startaKlocka();
}

function tangent(e) {
  if ($("vy-fraga").hidden || !runda) return;
  if (e.target.tagName === "SELECT" || e.target.tagName === "INPUT" || e.ctrlKey || e.metaKey || e.altKey) return;
  const f = aktuellFraga();
  if (e.key === "Enter") {
    e.preventDefault();
    if (runda.lage !== "prov" && !arBesvarad(f.id)) svara();
    else nasta();
    return;
  }
  // 1-8 eller A-H väljer alternativ nummer så och så på skärmen
  let plats = -1;
  if (/^[1-8]$/.test(e.key)) plats = Number(e.key) - 1;
  else if (/^[a-hA-H]$/.test(e.key)) plats = BOKSTAVER.indexOf(e.key.toUpperCase());
  if (plats < 0) return;
  if (f.typ === "flerval" || f.typ === "valj2") {
    const orig = runda.blandat[f.id][plats];
    if (orig) valjAlternativ(orig);
  } else if (f.typ === "ordning") {
    const svar = runda.svar[f.id] || [];
    const kvar = runda.blandat[f.id].filter((b) => !svar.includes(b));
    if (kvar[plats]) andraOrdning(kvar[plats], "lagg");
  }
}

function init() {
  laddaData();
  visaLagringsvarning();

  if (!FRAGOR.length) {
    document.querySelector("main").innerHTML = '<div class="kort"><h2>Hittar inga frågor</h2><p>Filen js/fragor.js saknas eller är tom.</p></div>';
    return;
  }

  document.querySelectorAll("[data-vy]").forEach((k) => {
    k.addEventListener("click", () => {
      if (runda && k.dataset.vy !== "fraga") { clearInterval(klockId); sparaRunda(); runda = null; }
      if (k.dataset.vy === "statistik") visaStatistik(); else visaStart();
    });
  });

  kopplaValgrupp("val-core", "core");
  kopplaValgrupp("val-lage", "lage");
  kopplaValgrupp("val-antal", "antal", Number);
  $("alla-delar").addEventListener("click", () => { Object.keys(DELAR).forEach((d) => val.delar.add(d)); ritaDelar(); });
  $("starta-knapp").addEventListener("click", startaNytt);
  $("repetera-knapp").addEventListener("click", () => {
    const ids = blanda(fragorAttRepetera()).map((f) => f.id);
    startaRunda(ids, "repetera", 0);
  });
  $("fortsatt-knapp").addEventListener("click", fortsatt);
  $("slang-knapp").addEventListener("click", () => { data.pagaende = null; spara(); visaStart(); });

  $("svara-knapp").addEventListener("click", svara);
  $("nasta-knapp").addEventListener("click", nasta);
  $("bakat-knapp").addEventListener("click", () => { if (runda.index > 0) gaTill(runda.index - 1); });
  $("flagga-knapp").addEventListener("click", () => {
    const id = aktuellFraga().id;
    runda.flaggor[id] = !runda.flaggor[id];
    sparaRunda();
    uppdateraKnappar();
    ritaProvkarta();
  });
  $("avbryt-knapp").addEventListener("click", () => avslutaRunda(false));
  $("gissade").addEventListener("change", () => {
    if (runda) { runda.gissade[aktuellFraga().id] = $("gissade").checked; sparaRunda(); }
  });

  $("ova-fel-knapp").addEventListener("click", () => startaRunda(blanda(senasteFelIds), "repetera", 0));
  // "Öva på området" under Svaga områden: 10 övningsfrågor från just det området.
  // Knapparna ritas om efter varje prov, så vi lyssnar på rutan runt dem i stället (event delegation).
  $("svaga-omraden").addEventListener("click", (e) => {
    const knapp = e.target.closest(".ova-omrade");
    if (!knapp) return;
    const d = knapp.dataset.del;
    startaRunda(valjFragor([d], 10), "ovning", Number(d[0]));
  });
  $("exportera-knapp").addEventListener("click", exportera);
  $("importera-fil").addEventListener("change", (e) => { if (e.target.files[0]) importera(e.target.files[0]); e.target.value = ""; });
  $("nollstall-knapp").addEventListener("click", nollstall);
  document.addEventListener("keydown", tangent);

  visaStart();
}

init();
