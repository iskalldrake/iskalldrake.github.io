// =============================================================
// app.js – Tidslinjen (Flodresan)
// -------------------------------------------------------------
// Så funkar det:
//   - Sidan scrollar inte. Hjulet, pilarna och svep bestämmer ett
//     MÅL för kameran (en händelse i taget). Kameran glider mjukt
//     mot målet, och det enda som flyttas varje bildruta är hela
//     "världen" (ett element) med transform. Därför flyter det.
//   - Två floder: 🌊 Huvudfloden (de stora händelserna) och
//     ⚡ Forsen (kort och intensiv: alla händelser från ett visst
//     datum, även de små).
//   - Ett hack på mushjulet, en piltangent, en pilknapp eller ett
//     svep = en händelse framåt eller bakåt.
//   - window.TIDSLINJE_PUBLIK = true (sätts i den publika index.html)
//     gömmer inkorgen och Min resa.
//
// Innehåll:
//   1. Hjälpfunktioner och läge
//   2. Vilka händelser ska visas?
//   3. Bygga världen (görs en gång per ämne/flod)
//   4. Kameran och scrollen
//   5. Fokusbubblan och klockan
//   6. Laddningsskärm och byten
//   7. Detaljruta, quiz, inkorg, notis
//   8. Start
// =============================================================


// ---------- 1. Hjälpfunktioner och läge ----------
const $ = valjare => document.querySelector(valjare);
const varldEl = $("#varld"), himmelEl = $("#himmel");   // hämtas en gång, används varje bildruta

const AVSTAND = 460;       // pixlar mellan två händelser på floden
const PUBLIK = !!window.TIDSLINJE_PUBLIK;    // true på den publika hemsidan
// Inbäddad = sidan visas i en ruta (iframe) inne på portföljen.
// Då tar hjulet bara över när man klickat i rutan, annars scrollar portföljen som vanligt.
const PEKSKARM = window.matchMedia?.("(pointer: coarse)").matches;   // mobil/surfplatta
const LUGN = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;   // har valt mindre rörelse
const INBADDAD = window.self !== window.top || new URLSearchParams(location.search).has("inbaddad");

// Ordningen på ämnesknapparna. AI först (standard).
const ORDNING = ["ai", "it", "lol", "bok", "resa"];
const finns = nyckel => !!AMNEN[nyckel];
const amnesLista = () => ORDNING.filter(finns).concat(Object.keys(AMNEN).filter(k => !ORDNING.includes(k)));

let amne = "ai";           // valt ämne
let lage = "huvud";        // "huvud" eller "fors"
let lista = [];            // händelserna som visas just nu
let aktiv = -1;            // index för händelsen kameran står vid
let geometri = null;       // mått som räknas ut i bygg()

const MANADER = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];

function skydda(text) {
  return String(text ?? "").replace(/[&<>"]/g, t => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[t]));
}
function lasMinne(nyckel, standard) {
  try { return JSON.parse(localStorage.getItem(nyckel)) ?? standard; } catch { return standard; }
}
function sparaMinne(nyckel, varde) {
  try { localStorage.setItem(nyckel, JSON.stringify(varde)); } catch { /* privat fönster e.d. */ }
}
const vanta = ms => new Promise(r => setTimeout(r, ms));
const nastaBild = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

// Antal dagar mellan två ISO-datum ("2024-07-19")
function dagarMellan(a, b) {
  return Math.round((new Date(b) - new Date(a)) / 86400000);
}
// Gör om ett avstånd i tid till text, t.ex. "3 månader senare"
function tidSenare(dagar) {
  if (dagar === 0) return "Samma dag!";
  if (dagar < 45) return `${dagar} ${dagar === 1 ? "dag" : "dagar"} senare`;
  const manader = Math.round(dagar / 30.4);
  if (manader < 24) return `${manader} månader senare`;
  return `${Math.round(dagar / 365.25)} år senare`;
}


// ---------- 2. Vilka händelser ska visas? ----------
function allaHandelser(nyckel) {
  return AMNEN[nyckel].handelser
    .map(h => ({ ...h, amne: nyckel }))
    .sort((a, b) => (a.iso || String(a.ar)).localeCompare(b.iso || String(b.ar)));
}
// Huvudfloden: alla som INTE är små. Forsen: allt från forsens startdatum.
function valjLista(nyckel, vilken) {
  const a = AMNEN[nyckel], alla = allaHandelser(nyckel);
  if (vilken === "fors" && a.forsen) return alla.filter(h => (h.iso || "") >= a.forsen.fran);
  if (nyckel === "resa") return alla;          // Min resa: alla steg i samma flod
  return alla.filter(h => !h.liten);
}
const harFors = nyckel => !!AMNEN[nyckel].forsen && valjLista(nyckel, "fors").length >= 2;


// ---------- 3. Bygga världen ----------
// Allt ritas EN gång här, på sina fasta platser. Sedan flyttas bara
// hela världen. Körs när man byter ämne, flod eller storlek på fönstret.
function bygg() {
  const a = AMNEN[amne];
  lista = valjLista(amne, lage);
  const scen = $("#scen"), varld = $("#varld");
  const W = scen.clientWidth, H = scen.clientHeight;
  const mobil = W < 700;
  const mittX = W * (mobil ? 0.5 : 0.62);     // här på skärmen står den aktiva händelsen
  const flodY = H * (mobil ? 0.84 : 0.74);
  const bredd = mittX + (lista.length - 1) * AVSTAND + W + 400;

  // Huvudfloden svänger lugnt. Forsen är tätare och mer orolig.
  const vag = lage === "fors"
    ? x => Math.sin(x / 70) * 10 + Math.sin(x / 23) * 4
    : x => Math.sin(x / 170) * 18;
  const yPa = x => flodY + vag(x);
  const xFor = i => mittX + i * AVSTAND;
  geometri = { W, H, mittX, flodY, bredd };

  // --- Floden som SVG ---
  let d = "";
  for (let x = -60; x <= bredd; x += 16) d += `${x === -60 ? "M" : "L"}${x},${yPa(x).toFixed(1)} `;
  const tjock = lage === "fors" ? [30, 6] : [44, 10];
  let svg = `<svg width="${bredd}" height="${H}">
    <path class="vatten" d="${d}" stroke="var(--flod)" stroke-width="${tjock[0]}" opacity="0.13"/>
    <path class="vatten" d="${d}" stroke="var(--flod)" stroke-width="${tjock[1]}" opacity="0.6"/>
    <path class="skum" d="${d}" stroke="var(--text)" stroke-width="3" opacity="0.55"/>`;

  // --- Grenen till forsen (bara i huvudfloden) ---
  let html = "";
  if (lage === "huvud" && harFors(amne)) {
    const fors = valjLista(amne, "fors");
    let b = lista.findIndex(h => (h.iso || "") >= a.forsen.fran);
    if (b === -1) b = lista.length;                       // forsen börjar efter sista stora händelsen
    const gx = xFor(b - 0.5), gy = yPa(gx);
    // En mindre flod som svänger upp och åt höger
    let g = `M${gx},${gy} C${gx + 120},${gy - 20} ${gx + 160},${gy - 150} ${gx + 300},${gy - 170}`;
    for (let x = gx + 300; x <= bredd; x += 16) g += ` L${x},${(gy - 170 + Math.sin((x - gx - 300) / 50) * 6).toFixed(1)}`;   // börjar på 0 = ingen knyck
    svg += `<path class="vatten" d="${g}" stroke="var(--accent2)" stroke-width="16" opacity="0.15"/>
            <path class="vatten" d="${g}" stroke="var(--accent2)" stroke-width="4" opacity="0.7"/>`;
    html += `<button class="gren-skylt" data-till="fors" style="left:${gx + 440}px;top:${gy - 120}px">
      <b>⚡ Forsen: ${skydda(a.forsen.namn)}</b>${fors.length} händelser sedan ${a.forsen.fran.slice(0, 4)}, även de små →</button>`;
  }
  if (lage === "fors") {
    html += `<button class="gren-skylt" data-till="huvud" style="left:${xFor(0) - AVSTAND * 0.55}px;top:${flodY - 150}px">
      <b>← 🌊 Huvudfloden</b>Tillbaka till de stora händelserna</button>`;
  }
  svg += "</svg>";

  // --- Stjärnor och "så lång tid senare"-skyltar ---
  lista.forEach((h, i) => {
    const x = xFor(i);
    const etikett = lage === "fors" && h.iso ? `${MANADER[+h.iso.slice(5, 7) - 1].slice(0, 3)} ${h.ar}` : h.ar;
    html += `<button class="stjarna${h.liten ? " liten" : ""}" data-i="${i}" style="left:${x}px;top:${yPa(x).toFixed(1)}px"
      title="${skydda(h.titel)}"><span class="ar-etikett">${etikett}</span></button>`;
    if (i > 0) {
      const dagar = h.iso && lista[i - 1].iso ? dagarMellan(lista[i - 1].iso, h.iso) : (h.ar - lista[i - 1].ar) * 365;
      // I huvudfloden visas bara stora hopp (10 år eller mer), i forsen alla
      if (lage === "fors" || dagar >= 3650) {
        const mx = xFor(i - 0.5);
        html += `<div class="hopp" style="left:${mx}px;top:${(yPa(mx) + 44).toFixed(1)}px">⏩ ${tidSenare(dagar)}</div>`;
      }
    }
  });

  varld.style.width = bredd + "px";
  varld.innerHTML = svg + html;

  epokNu = -1;   // bakgrunden sätts om i visaAktiv

  // --- Prickarna under årtalet (klicka för att hoppa) ---
  $("#spar").innerHTML = lista.map((h, i) =>
    `<button data-i="${i}" class="${h.liten ? "liten-prick" : ""}" title="${h.ar}: ${skydda(h.titel)}"></button>`).join("");

  // --- Knappar i listen ---
  document.querySelectorAll("#amnen button").forEach(k => k.classList.toggle("vald", k.dataset.amne === amne));
  document.querySelectorAll("#lagen button").forEach(k => {
    k.classList.toggle("vald", k.dataset.lage === lage);
    if (k.dataset.lage === "fors") k.disabled = !harFors(amne);
  });

  // Sidans höjd: en skärmhöjd plus en bit per händelse
  ritaHimmel();

  aktiv = -1;
  kamera = mal = 0;
  flyttaKamera();
  visaAktiv(0, true);
}

// Stjärnhimlen ritas EN gång som en liten bild (260 x 220 px) som upprepas.
// En färdig bild är mycket billigare att flytta än fyra CSS-gradienter
// (det var det som kostade mest när floden rörde sig).
function ritaHimmel() {
  const stil = getComputedStyle(document.body);
  const farg = namn => stil.getPropertyValue(namn).trim() || "#fff";
  const skala = Math.min(2, window.devicePixelRatio || 1);
  const c = document.createElement("canvas");
  c.width = 260 * skala; c.height = 220 * skala;
  const g = c.getContext("2d");
  g.scale(skala, skala);
  // Genomskinligheten ritas in i bilden direkt (billigare än CSS-opacity på ett stort lager)
  g.globalAlpha = document.body.dataset.amne === "bok" ? 0.15 : 0.4;
  // [x, y, radie, färg] – samma fyra stjärnor som förut
  [[20, 30, 1.5, "--text"], [90, 120, 1, "--dim"], [160, 60, 1.5, "--accent"], [230, 170, 1, "--text"]].forEach(([x, y, r, f]) => {
    g.fillStyle = farg(f);
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  });
  $("#himmel").style.backgroundImage = `url(${c.toDataURL()})`;
}


// ---------- 4. Kameran ----------
let kamera = 0;     // var kameran står (i "händelser", med decimaler)
let mal = 0;        // vart kameran ska (hel händelse)
let loopar = false, senasteTid = 0;

// Flytta världen och himlen. Det här är det ENDA som görs varje bildruta.
function flyttaKamera() {
  const px = kamera * AVSTAND;
  // Hela pixlar: då behöver webbläsaren aldrig rita om kanterna "mellan" två pixlar
  varldEl.style.transform = `translate3d(${-Math.round(px)}px, 0, 0)`;
  // Himlen rör sig långsammare (parallax). % 260 = mönstret upprepar sig var 260:e pixel.
  himmelEl.style.transform = `translate3d(${-Math.round((px * 0.15) % 260)}px, 0, 0)`;
}

// Kameran glider mot målet. Lite av avståndet varje bildruta = mjuk inbromsning.
function loop(tid) {
  const dt = Math.min(64, tid - (senasteTid || tid));
  senasteTid = tid;
  const andel = 1 - Math.pow(0.86, dt / 16.7);     // samma fart oavsett skärmens Hz
  kamera += (mal - kamera) * andel;
  if (Math.abs(mal - kamera) < 0.0008) kamera = mal;
  flyttaKamera();
  const ny = Math.round(kamera);
  if (ny !== aktiv) visaAktiv(ny);
  if (kamera !== mal) requestAnimationFrame(loop);
  else { loopar = false; senasteTid = 0; }
}
function startaLoop() {
  if (!loopar) { loopar = true; requestAnimationFrame(loop); }
}

// Åk till händelse i. mjukt = false hoppar direkt (t.ex. efter storleksbyte).
function hoppaTill(i, mjukt = true) {
  i = Math.max(0, Math.min(lista.length - 1, i));
  mal = i;
  if (mjukt && !LUGN) return startaLoop();
  kamera = i;
  flyttaKamera();
  visaAktiv(i, true);
}
// Ett steg framåt (1) eller bakåt (-1). mal är alltid en hel händelse,
// så snabba tryck i rad räknas från förra målet.
function stega(riktning) {
  hoppaTill(mal + riktning);
}


// ---------- 5. Fokusbubblan och klockan ----------
let arVisat = 0, arAnimation;
function raknaAr(malAr) {
  cancelAnimationFrame(arAnimation);
  if (LUGN) { arVisat = malAr; $("#k-ar").textContent = malAr; return; }
  const start = arVisat, borjan = performance.now(), el = $("#k-ar");
  const tick = nu => {
    const t = Math.min(1, (nu - borjan) / 650);
    arVisat = Math.round(start + (malAr - start) * (1 - Math.pow(1 - t, 3)));   // ease-out
    el.textContent = arVisat;
    if (t < 1) arAnimation = requestAnimationFrame(tick);
  };
  arAnimation = requestAnimationFrame(tick);
}

// Byt bakgrundens skimmer: ett tillfälligt lager tonas in, sedan blir
// det scenens vanliga bakgrund och lagret tas bort.
let epokNu = -1;
function bytBakgrund(e, direkt) {
  if (e === epokNu) return;
  epokNu = e;
  const scen = $("#bakgrund"), klass = "e" + (e % 4);   // eget lager bakom allt
  scen.querySelector(".epok-ny")?.remove();
  if (direkt) { scen.classList.remove("e0", "e1", "e2", "e3"); scen.classList.add(klass); return; }
  const ny = document.createElement("div");
  ny.className = "epok-ny " + klass;
  scen.append(ny);                                 // tonas in ovanpå den gamla bakgrunden
  ny.addEventListener("animationend", () => {
    scen.classList.remove("e0", "e1", "e2", "e3");
    scen.classList.add(klass);
    ny.remove();
  });
}

let bubbelTimer;
function visaAktiv(i, direkt = false) {
  if (!lista[i]) return;
  const forra = aktiv;
  aktiv = i;
  const h = lista[i], a = AMNEN[amne];

  // Bara två stjärnor ändras: den förra och den nya
  $(`.stjarna[data-i="${forra}"]`)?.classList.remove("aktiv");
  $(`.stjarna[data-i="${i}"]`)?.classList.add("aktiv");

  if (direkt) { arVisat = h.ar; $("#k-ar").textContent = h.ar; } else raknaAr(h.ar);
  $("#k-datum").textContent = h.datum || "";
  $("#k-epok").innerHTML = `${lage === "fors" ? "⚡ " + skydda(a.forsen.namn) : "Kapitel " + (h.epok + 1)}: <b>${skydda(a.epoker[h.epok])}</b>`;
  bytBakgrund(h.epok, direkt);
  document.querySelectorAll("#spar button").forEach((p, j) => { p.classList.toggle("forbi", j <= i); p.classList.toggle("har", j === i); });
  $("#tips").textContent = i === lista.length - 1
    ? (lage === "huvud" && harFors(amne) ? "Slut på huvudfloden. Prova ⚡ Forsen!" : "Slut på resan. Tryck 🎯 för quiz")
    : PEKSKARM ? "Svep åt sidan eller tryck på pilarna"
    : INBADDAD && !styr ? "Klicka här, sedan hjul eller ← →" : "Hjulet, ← → eller pilknapparna";
  $("#pil-bak").disabled = i === 0;
  $("#pil-fram").disabled = i === lista.length - 1;

  // Bubblan tonar ut, byter innehåll och tonar in igen
  const bubbla = $("#bubbla");
  bubbla.classList.remove("syns");
  clearTimeout(bubbelTimer);
  bubbelTimer = setTimeout(() => {
    bubbla.innerHTML = `<div class="bubbla-datum">${skydda(h.datum || h.ar)}${h.liten ? '<span class="liten-bricka">⚡ mindre</span>' : ""}${h.nyhet ? '<span class="nyhet-bricka">NYHET</span>' : ""}${h.testa ? '<span class="testa-bricka">💡 Testa själv</span>' : ""}</div>
      <h3>${h.ikon} ${skydda(h.titel)}</h3>
      <p>${skydda(h.text)}</p>
      <div class="bubbla-fot"><span>${i + 1} / ${lista.length}</span><button class="knapp" data-las="${i}">Varför spelar det roll? →</button></div>`;
    // Tråden från bubblan ska räcka ner till stjärnan
    const trad = geometri.flodY - (bubbla.offsetTop + bubbla.offsetHeight) - 22;
    bubbla.style.setProperty("--trad", Math.max(0, trad) + "px");
    bubbla.classList.add("syns");
  }, direkt ? 0 : 150);
}


// ---------- 6. Laddningsskärm och byten ----------
const LADDTEXTER = ["Fyller floden …", "Tänder stjärnorna …", "Räknar årtal …", "Packar ryggsäcken …"];
let laddTextTimer;
function visaLaddning(ikon, titel, text) {
  $("#l-ikon").textContent = ikon;
  $("#l-titel").textContent = titel;
  $("#l-text").textContent = text;
  $("#laddning").classList.remove("borta");
  let n = 0;
  clearInterval(laddTextTimer);
  if (!text) laddTextTimer = setInterval(() => { $("#l-text").textContent = LADDTEXTER[n++ % LADDTEXTER.length]; }, 420);
}
function gomLaddning() {
  clearInterval(laddTextTimer);
  $("#laddning").classList.add("borta");
}

// Byt ämne och/eller flod bakom en kort "ridå", så att man aldrig ser när sidan byggs om
let byter = false;
async function byt(nyttAmne, nyttLage) {
  if (byter || (nyttAmne === amne && nyttLage === lage)) return;
  byter = true;
  const a = AMNEN[nyttAmne];
  visaLaddning(nyttLage === "fors" ? "⚡" : a.ikon,
    nyttLage === "fors" ? a.forsen.namn : a.namn,
    nyttLage === "fors" ? "Svänger in i forsen …" : nyttAmne === amne ? "Tillbaka till huvudfloden …" : `Reser till ${a.namn} …`);
  await vanta(450);                              // vänta tills ridån täcker allt
  amne = nyttAmne; lage = nyttLage;
  document.body.dataset.amne = amne;             // nu byts färgerna, bakom ridån
  document.body.dataset.lage = lage;
  bygg();
  sparaVal();
  await nastaBild();
  await vanta(200);
  gomLaddning();
  byter = false;
}
function sparaVal() {
  try { history.replaceState(null, "", `#${amne}/${lage}`); } catch { /* file:// kan neka */ }
  sparaMinne("tidslinje-val", { amne, lage });
  if (INBADDAD && $(".logga")?.tagName === "A") $(".logga").href = `index.html#${amne}/${lage}`;
}


// ---------- 7. Detaljruta, quiz, inkorg, notis ----------
let detaljIndex = 0;
function oppnaDetalj(i) {
  detaljIndex = i;
  const h = lista[i];
  $("#d-ikon").textContent = h.ikon;
  $("#d-datum").textContent = h.datum || h.ar;
  $("#d-titel").textContent = h.titel;
  $("#d-text").textContent = h.text;
  $("#d-varfor").textContent = h.varfor;
  $("#d-aplus-ruta").hidden = !h.aplus;
  $("#d-aplus").textContent = h.aplus || "";
  $("#d-testa-ruta").hidden = !h.testa;
  $("#d-testa").textContent = h.testa || "";
  $("#d-varfor-rubrik").textContent = amne === "resa" ? "Vad jag lärde mig" : "Varför spelar det roll?";
  const lank = sakerLank(h.lank);
  $("#d-lank").hidden = !lank;
  if (lank) $("#d-lank").href = lank;
  const tabort = $("#d-tabort");
  if (tabort) tabort.hidden = PUBLIK || !(h.nyhetId || h.resaId);
  $("#d-nummer").textContent = `${i + 1} / ${lista.length}`;
  $("#d-forra").disabled = i === 0;
  $("#d-nasta").disabled = i === lista.length - 1;
  $("#detalj").hidden = false;
}
// När man bläddrar i detaljrutan följer floden med i bakgrunden
function stegaDetalj(s) {
  const ny = detaljIndex + s;
  if (ny < 0 || ny >= lista.length) return;
  oppnaDetalj(ny);
  hoppaTill(ny);
}

const quiz = { lista: [], fraga: 0, poang: 0, antal: 5, par: null };
function oppnaQuiz() {
  const kalla = allaHandelser(amne);            // quizet blandar stora och små händelser
  if (new Set(kalla.map(h => h.iso)).size < 2) return visaNotis("För få händelser för ett quiz");
  Object.assign(quiz, { lista: kalla, fraga: 0, poang: 0 });
  $("#quiz").hidden = false;
  nastaFraga();
}
function nastaFraga() {
  if (quiz.fraga >= quiz.antal) {
    $("#q-status").textContent = "";
    $("#q-val").innerHTML = `<p style="grid-column:1/-1;font-size:1.3rem;text-align:center">Du fick <b>${quiz.poang} av ${quiz.antal}</b> rätt! ${quiz.poang >= 4 ? "🏆" : quiz.poang >= 3 ? "👍" : "📚"}</p>`;
    $("#q-svar").textContent = "";
    $("#q-nasta").hidden = true;
    return;
  }
  let a, b;
  do {
    a = quiz.lista[Math.floor(Math.random() * quiz.lista.length)];
    b = quiz.lista[Math.floor(Math.random() * quiz.lista.length)];
  } while (a.iso === b.iso);
  quiz.par = [a, b];
  quiz.fraga++;
  $("#q-status").textContent = `Fråga ${quiz.fraga} av ${quiz.antal} · ${quiz.poang} rätt hittills`;
  $("#q-svar").textContent = "";
  $("#q-nasta").hidden = true;
  $("#q-val").innerHTML = quiz.par.map((h, i) =>
    `<button data-i="${i}"><span>${h.ikon}</span><b>${skydda(h.titel)}</b><small>${h.liten ? "⚡ mindre händelse" : "🌊 stor händelse"}</small></button>`).join("");
}
function svaraQuiz(i) {
  const [a, b] = quiz.par;
  const forst = a.iso < b.iso ? 0 : 1;
  const knappar = document.querySelectorAll("#q-val button");
  knappar.forEach(k => k.disabled = true);
  knappar[forst].classList.add("ratt");
  if (i === forst) { quiz.poang++; $("#q-svar").textContent = `Rätt! ${a.titel} (${a.datum || a.ar}) och ${b.titel} (${b.datum || b.ar}).`; }
  else { knappar[i].classList.add("fel"); $("#q-svar").textContent = `Nej, ${quiz.par[forst].titel} kom först (${quiz.par[forst].datum || quiz.par[forst].ar}).`; }
  $("#q-nasta").hidden = false;
  $("#q-nasta").textContent = quiz.fraga >= quiz.antal ? "Se resultatet →" : "Nästa fråga →";
}

let notisTimer;
function visaNotis(text) {
  const t = $("#toast");
  t.textContent = text;
  t.classList.add("syns");
  clearTimeout(notisTimer);
  notisTimer = setTimeout(() => t.classList.remove("syns"), 2400);
}

// ---- Nyhetsinkorgen (fylls av Python-skriptet hamta_nyheter.py) ----
// hamta_nyheter.py skriver filen nyheter.js med window.NYHETER = [...].
// Dina val (stor, liten eller släng) sparas i webbläsarens minne under
// nyckeln "tidslinje-nyheter", så de finns kvar nästa gång.
const NYHETER = Array.isArray(window.NYHETER) ? window.NYHETER : [];
let beslut = lasMinne("tidslinje-nyheter", {});     // { nyhetsId: "huvud" | "fors" | "nej" }
// Godkända nyheter sparas hela, så att de finns kvar när de försvunnit ur nyheter.js (efter 60 dagar)
let sparade = lasMinne("tidslinje-nyheter-sparade", {});

// ---- Publicerade nyheter (den publika floden) ----
// nyheter-publika.js ligger i iskalldrake.github.io/tidslinje/ och skapas med
// knappen "⬆ Publicera" i inkorgen. Den innehåller BARA rubrik, datum, källa
// och länk för nyheter du godkänt. Den privata sidan läser också filen, så att
// båda datorerna ser samma publicerade nyheter.
const PUBLICERADE = Array.isArray(window.NYHETER_PUBLIKA) ? window.NYHETER_PUBLIKA : [];
const publiceradeId = new Set(PUBLICERADE.map(n => n.id));

// Alla godkända nyheter, var och en med dit = "huvud" eller "fors"
function godkandaNyheter() {
  if (PUBLIK) return PUBLICERADE;
  const perId = new Map();
  // 1. Redan publicerade (om du inte slängt dem här)
  for (const n of PUBLICERADE) {
    if (beslut[n.id] === "nej") continue;
    perId.set(n.id, { ...n, dit: beslut[n.id] || n.dit });
  }
  // 2. Det du godkänt i den här webbläsaren
  for (const n of [...Object.values(sparade), ...NYHETER]) {
    if (beslut[n.id] === "huvud" || beslut[n.id] === "fors") perId.set(n.id, { ...perId.get(n.id), ...n, dit: beslut[n.id] });
  }
  return [...perId.values()];
}

// Kom ihåg ämnenas egna händelser, så att nyheterna kan läggas till på nytt utan dubbletter
function basHandelser(nyckel) {
  const a = AMNEN[nyckel];
  if (!a.bas) a.bas = a.handelser.slice();
  return a.bas;
}

// Lägg de godkända nyheterna i rätt ämne och flod
function laggTillNyheter() {
  for (const nyckel of Object.keys(AMNEN)) {
    if (nyckel === "resa") continue;
    const a = AMNEN[nyckel];
    const godkanda = godkandaNyheter()
      .filter(n => n.amne === nyckel)
      .map(n => ({
        ar: +String(n.iso).slice(0, 4), iso: n.iso, datum: n.datum || n.iso,
        epok: a.epoker.length - 1, ikon: "📰", titel: n.titel,
        text: n.sammanfattning || `Nyhet från ${n.kalla || "nyhetsflödet"}. Klicka på "Varför spelar det roll?" för länken.`,
        varfor: `Från nyhetsflödet (${n.kalla || "okänd källa"}). Läs hela nyheten via länken.`,
        lank: n.lank, nyhet: true, liten: n.dit === "fors", nyhetId: n.id
      }));
    a.handelser = basHandelser(nyckel).concat(godkanda);
  }
}

// Bara riktiga webbadresser får bli länkar
const sakerLank = url => /^https?:\/\//i.test(String(url || "")) ? url : "";

function ritaInkorg() {
  const ny = NYHETER
    .filter(n => !beslut[n.id] && !publiceradeId.has(n.id) && AMNEN[n.amne])
    .sort((a, b) => String(b.iso).localeCompare(String(a.iso)))
    .slice(0, 40);
  $("#inkorg-antal").textContent = ny.length;
  $("#publicera-antal").textContent = godkandaNyheter().length;
  if (!NYHETER.length) {
    $("#inkorg-lista").innerHTML = `<li>Inga nyheter hämtade än.<small>Kör <b>python hamta_nyheter.py</b> i projektmappen och ladda om sidan.</small></li>`;
    return;
  }
  $("#inkorg-lista").innerHTML = ny.length
    ? ny.map(n => `<li>${AMNEN[n.amne].ikon} ${skydda(n.titel)}<small>${skydda(n.datum || n.iso)} · ${skydda(n.kalla || "")}${sakerLank(n.lank) ? ` · <a href="${skydda(n.lank)}" target="_blank" rel="noopener">läs</a>` : ""}</small>
        <div class="val"><button data-ok="${skydda(n.id)}" data-dit="huvud">🌊 Stor</button><button data-ok="${skydda(n.id)}" data-dit="fors">⚡ Liten</button><button data-nej="${skydda(n.id)}">✕ Släng</button></div></li>`).join("")
    : "<li>Inget nytt just nu 🎉</li>";
}

// Ladda ner nyheter-publika.js: BARA rubrik, datum, källa och länk
// (inga texter från nyhetssajterna, och inget privat).
function publiceraNyheter() {
  const publika = godkandaNyheter()
    .filter(n => AMNEN[n.amne] && n.amne !== "resa")
    .map(n => ({ id: n.id, amne: n.amne, iso: n.iso, datum: n.datum, titel: n.titel, kalla: n.kalla || "", lank: sakerLank(n.lank), dit: n.dit }))
    .sort((a, b) => a.iso.localeCompare(b.iso));
  const text = "// nyheter-publika.js – nyheterna som syns i den publika Tidslinjen.\n" +
    "// Skapad med knappen \"⬆ Publicera\" i inkorgen. Lägg filen i iskalldrake.github.io/tidslinje/ och pusha.\n" +
    "window.NYHETER_PUBLIKA = " + JSON.stringify(publika, null, 1) + ";\n";
  const url = URL.createObjectURL(new Blob([text], { type: "text/javascript" }));
  const a = document.createElement("a");
  a.href = url; a.download = "nyheter-publika.js";
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  visaNotis(`⬆ nyheter-publika.js med ${publika.length} nyheter laddas ner`);
}

// Bygg om floden men stanna på samma händelse
function byggOmHar() {
  const titel = lista[aktiv]?.titel;
  bygg();
  const i = Math.max(0, lista.findIndex(h => h.titel === titel));
  hoppaTill(i, false);
}


// ---- Min resa: ditt eget ämne ----
// Händelserna kommer från två ställen:
//   1. filen min-resa.js (window.MIN_RESA), som du kan redigera och spara i git
//   2. de du lägger till med "➕ Ny händelse", sparade i webbläsarens minne
// Knappen "⬇ Spara som fil" laddar ner en ny min-resa.js med allt.
let egnaResor = lasMinne("tidslinje-min-resa", []);
let doldaResor = lasMinne("tidslinje-min-resa-dolda", []);

function resaListan() {
  const fran = Array.isArray(window.MIN_RESA) ? window.MIN_RESA : [];
  const perId = new Map();
  for (const h of [...fran, ...egnaResor]) if (h && h.id && h.iso) perId.set(h.id, h);   // egna vinner vid samma id
  return [...perId.values()].filter(h => !doldaResor.includes(h.id));
}
function snyggtDatum(iso) {
  const [ar, man, dag] = iso.split("-").map(Number);
  return `${dag} ${MANADER[man - 1]} ${ar}`;
}

function byggMinResa() {
  if (PUBLIK) return;
  const resor = resaListan().sort((a, b) => a.iso.localeCompare(b.iso));
  // Ett kapitel per månad, t.ex. "oktober 2026"
  const kapitel = [...new Set(resor.map(h => h.iso.slice(0, 7)))];
  AMNEN.resa = {
    namn: "Min resa", ikon: "🧭",
    epoker: kapitel.length ? kapitel.map(k => `${MANADER[+k.slice(5, 7) - 1]} ${k.slice(0, 4)}`) : ["Början"],
    // Min resa har ingen fors: små steg syns som små stjärnor direkt i floden
    forsen: null,
    handelser: resor.map(h => ({
      ar: +h.iso.slice(0, 4), iso: h.iso, datum: snyggtDatum(h.iso),
      epok: Math.max(0, kapitel.indexOf(h.iso.slice(0, 7))),
      ikon: h.ikon || "⭐", titel: h.titel, text: h.text || "",
      varfor: h.varfor || "Ett steg på min resa.", liten: !!h.liten, egen: true, resaId: h.id
    }))
  };
}

function oppnaResaForm() {
  $("#r-datum").value = new Date().toISOString().slice(0, 10);
  $("#r-titel").value = ""; $("#r-text").value = ""; $("#r-varfor").value = ""; $("#r-ikon").value = "⭐";
  $("#r-storlek").value = "stor";
  $("#resa-form").hidden = false;
  $("#r-titel").focus();
}
function sparaResa(ev) {
  ev.preventDefault();
  const titel = $("#r-titel").value.trim(), iso = $("#r-datum").value;
  if (!titel || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return visaNotis("Skriv en titel och välj ett datum");
  egnaResor.push({
    id: "egen-" + Date.now(), iso, titel,
    ikon: $("#r-ikon").value.trim() || "⭐",
    text: $("#r-text").value.trim(), varfor: $("#r-varfor").value.trim(),
    liten: $("#r-storlek").value === "liten"
  });
  sparaMinne("tidslinje-min-resa", egnaResor);
  $("#resa-form").hidden = true;
  byggMinResa();
  ritaAmnen();
  visaNotis("✓ Sparad i Min resa");
  if (amne === "resa") byggOmHar(); else byt("resa", "huvud");
}
// Ladda ner allt som en ny min-resa.js (ersätt den gamla filen i projektmappen)
function exporteraResa() {
  const resor = resaListan().sort((a, b) => a.iso.localeCompare(b.iso));
  const text = "// min-resa.js – mina egna milstolpar i Tidslinjen.\n" +
    "// Skapad med knappen \"Spara som fil\". Ersätt den gamla filen med den här.\n" +
    "window.MIN_RESA = " + JSON.stringify(resor, null, 2) + ";\n";
  const url = URL.createObjectURL(new Blob([text], { type: "text/javascript" }));
  const a = document.createElement("a");
  a.href = url; a.download = "min-resa.js";
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  visaNotis("⬇ min-resa.js laddas ner");
}

// Ta bort en nyhet eller ett eget steg (från detaljrutan)
function taBort(h) {
  if (h.nyhetId) {
    beslut[h.nyhetId] = "nej";
    sparaMinne("tidslinje-nyheter", beslut);
    laggTillNyheter();
  } else if (h.resaId) {
    const fore = egnaResor.length;
    egnaResor = egnaResor.filter(r => r.id !== h.resaId);
    if (egnaResor.length === fore) doldaResor.push(h.resaId);   // fanns i filen: göm den i stället
    sparaMinne("tidslinje-min-resa", egnaResor);
    sparaMinne("tidslinje-min-resa-dolda", doldaResor);
    byggMinResa();
  } else return;
  $("#detalj").hidden = true;
  visaNotis("Borttagen");
  byggOmHar();
}

function kopplaInkorgOchResa() {
  if (PUBLIK) {
    // Den publika versionen har ingen inkorg och ingen Min resa
    $("#inkorg-knapp")?.remove();
    $("#inkorg")?.remove();
    $("#resa-knapp")?.remove();
    return;
  }
  $("#inkorg-knapp").addEventListener("click", ev => { ev.stopPropagation(); $("#inkorg").hidden = !$("#inkorg").hidden; });
  $("#inkorg").addEventListener("click", ev => {
    ev.stopPropagation();
    if (ev.target.closest("#publicera-knapp")) return publiceraNyheter();
    const ok = ev.target.dataset.ok, nej = ev.target.dataset.nej;
    if (ok === undefined && nej === undefined) return;
    const id = ok ?? nej;
    const n = NYHETER.find(x => x.id === id);
    beslut[id] = ok !== undefined ? ev.target.dataset.dit : "nej";
    sparaMinne("tidslinje-nyheter", beslut);
    if (ok !== undefined && n) { sparade[id] = n; sparaMinne("tidslinje-nyheter-sparade", sparade); }
    if (ok !== undefined) {
      laggTillNyheter();
      visaNotis(`✓ Lagd i ${beslut[id] === "fors" ? "⚡ Forsen" : "🌊 Huvudfloden"} för ${AMNEN[n.amne].namn}`);
      if (n.amne === amne) byggOmHar();
    } else visaNotis("Slängd");
    ritaInkorg();
  });
  document.addEventListener("click", () => { $("#inkorg").hidden = true; });
  $("#resa-knapp").addEventListener("click", oppnaResaForm);
  $("#resa-form form").addEventListener("submit", sparaResa);
  $("#r-export").addEventListener("click", exporteraResa);
  ritaInkorg();
}


// ---------- 8. Start ----------
// Listens höjd kan ändras (mobil = flera rader). Den mäts och sparas i --topp-h.
const topp = $(".topp");
new ResizeObserver(() => document.documentElement.style.setProperty("--topp-h", topp.offsetHeight + "px")).observe(topp);

// Ämnesknapparna ritas av en funktion, eftersom Min resa kan dyka upp senare
function ritaAmnen() {
  $("#amnen").innerHTML = amnesLista()
    .map(nyckel => `<button data-amne="${nyckel}" class="${nyckel === amne ? "vald" : ""}">${AMNEN[nyckel].ikon} ${skydda(AMNEN[nyckel].namn)}</button>`).join("");
}

// Klick i listen
$("#amnen").addEventListener("click", ev => {
  const k = ev.target.closest("button");
  if (k) byt(k.dataset.amne, "huvud");
});
$("#lagen").addEventListener("click", ev => {
  const k = ev.target.closest("button");
  if (k && !k.disabled) byt(amne, k.dataset.lage);
});
$("#quiz-knapp").addEventListener("click", oppnaQuiz);

// Klick på scenen: stjärnor, grenskyltar, bubblan, prickar
$("#scen").addEventListener("click", ev => {
  const stjarna = ev.target.closest(".stjarna");
  if (stjarna) {
    const i = +stjarna.dataset.i;
    return i === aktiv ? oppnaDetalj(i) : hoppaTill(i);   // första klicket åker dit, andra öppnar
  }
  const gren = ev.target.closest(".gren-skylt");
  if (gren) return byt(amne, gren.dataset.till);
  const las = ev.target.closest("[data-las]");
  if (las) return oppnaDetalj(+las.dataset.las);
  const pil = ev.target.closest(".pil");
  if (pil) return stega(pil.id === "pil-fram" ? 1 : -1);
  const prick = ev.target.closest("#spar button");
  if (prick) return hoppaTill(+prick.dataset.i);
  if (ev.target.id === "tips" && aktiv === lista.length - 1) {
    if (lage === "huvud" && harFors(amne)) byt(amne, "fors"); else oppnaQuiz();
  }
});

// Säkerhetsnät: scenen får aldrig scrollas i sidled (t.ex. när en knapp får fokus)
$("#scen").addEventListener("scroll", () => { $("#scen").scrollLeft = 0; $("#scen").scrollTop = 0; });

// Fönstret ändrar storlek: bygg om, men stanna på samma händelse
let storlekTimer;
window.addEventListener("resize", () => {
  clearTimeout(storlekTimer);
  storlekTimer = setTimeout(() => { const var_ = aktiv; bygg(); hoppaTill(var_, false); }, 200);
});

// Tangenter: pilar och Page Up/Down hoppar en händelse, Esc stänger rutor
document.addEventListener("keydown", ev => {
  if (ev.key === "Escape") {
    document.querySelectorAll(".morker, .inkorg").forEach(r => r.hidden = true);
    return;
  }
  // Skriver man i formuläret ska pilarna flytta markören, inte floden
  if (ev.target.closest("input, textarea, select")) return;
  if (!$("#detalj").hidden) {
    if (ev.key === "ArrowRight") stegaDetalj(1);
    if (ev.key === "ArrowLeft") stegaDetalj(-1);
    return;
  }
  if (!$("#quiz").hidden || ($("#resa-form") && !$("#resa-form").hidden)) return;
  const fram = ["ArrowDown", "ArrowRight", "PageDown", " "].includes(ev.key);
  const bak = ["ArrowUp", "ArrowLeft", "PageUp"].includes(ev.key);
  if (fram || bak) { ev.preventDefault(); stega(fram ? 1 : -1); }
  if (ev.key === "Home") { ev.preventDefault(); hoppaTill(0); }
  if (ev.key === "End") { ev.preventDefault(); hoppaTill(lista.length - 1); }
});

// Mushjulet: ett hack = en händelse. Hjulet räknas ihop en kort stund
// och sedan låses det lite, så att ett snabbt snurr inte flyger iväg.
let hjulSumma = 0, hjulLas = 0, hjulNoll;
window.addEventListener("wheel", ev => {
  if (ev.ctrlKey || ev.target.closest(".inkorg, .morker")) return;   // Ctrl+hjul = zoom, rutor scrollar själva
  if (INBADDAD && !styr) return;                                      // låt portföljen scrolla
  ev.preventDefault();
  const nu = performance.now();
  clearTimeout(hjulNoll);
  hjulNoll = setTimeout(() => { hjulSumma = 0; }, 250);
  if (nu < hjulLas) return;
  // Firefox räknar ibland i rader (deltaMode 1) i stället för pixlar
  const skala = ev.deltaMode === 1 ? 16 : ev.deltaMode === 2 ? window.innerHeight : 1;
  const d = Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY;
  hjulSumma += d * skala;
  if (Math.abs(hjulSumma) >= 30) {
    stega(Math.sign(hjulSumma));
    hjulSumma = 0;
    hjulLas = nu + 420;
  }
}, { passive: false });

// Svep åt sidan på mobilen = en händelse
let svepX = null, svepY = 0;
$("#scen").addEventListener("touchstart", ev => { svepX = ev.touches[0].clientX; svepY = ev.touches[0].clientY; }, { passive: true });
$("#scen").addEventListener("touchend", ev => {
  if (svepX === null) return;
  const dx = ev.changedTouches[0].clientX - svepX, dy = ev.changedTouches[0].clientY - svepY;
  svepX = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) stega(dx < 0 ? 1 : -1);
  // Uppåt/nedåt-svep bara på den egna sidan (inbäddad ska portföljen kunna scrollas)
  else if (!INBADDAD && Math.abs(dy) > 50) stega(dy < 0 ? 1 : -1);
}, { passive: true });

// Inbäddad: klicka i rutan för att styra med hjulet, musen ut = släpp
let styr = false;
function sattStyr(pa) {
  if (!INBADDAD || styr === pa) return;
  styr = pa;
  document.body.classList.toggle("styr", pa);
  if (lista[aktiv]) visaAktiv(aktiv, true);       // uppdatera tipsraden
}
if (INBADDAD) {
  document.body.dataset.inbaddad = "ja";
  document.addEventListener("pointerdown", () => sattStyr(true));
  document.documentElement.addEventListener("mouseleave", () => sattStyr(false));
  window.addEventListener("blur", () => sattStyr(false));
  // Loggan blir en länk till helskärm (öppnas i hela fönstret, inte i rutan)
  const logga = $(".logga");
  if (logga && logga.tagName === "A") {
    logga.target = "_top";
    logga.innerHTML = "⤢ <span>Helskärm</span>";
    logga.title = "Öppna Tidslinjen i hela fönstret";
  }
}

// Detaljruta och quiz
$("#d-forra").addEventListener("click", () => stegaDetalj(-1));
$("#d-nasta").addEventListener("click", () => stegaDetalj(1));
$("#d-tabort")?.addEventListener("click", () => taBort(lista[detaljIndex]));
$("#q-val").addEventListener("click", ev => { const k = ev.target.closest("button[data-i]"); if (k && !k.disabled) svaraQuiz(+k.dataset.i); });
$("#q-nasta").addEventListener("click", nastaFraga);
document.querySelectorAll(".morker").forEach(m => m.addEventListener("click", ev => {
  if (ev.target === m || ev.target.hasAttribute("data-stang")) m.hidden = true;
}));

// Inkorgen och Min resa
kopplaInkorgOchResa();

// Webbläsaren ska inte själv försöka återställa scrollen vid omladdning
if ("scrollRestoration" in history) history.scrollRestoration = "manual";

// Läs val från adressen (#ai/fors) eller från förra besöket, och starta
(async function starta() {
  const [hAmne, hLage] = location.hash.slice(1).split("/");
  const sparat = lasMinne("tidslinje-val", {});
  laggTillNyheter();     // godkända nyheter in i floderna
  byggMinResa();         // ditt eget ämne (inte på den publika sidan)
  amne = finns(hAmne) ? hAmne : finns(sparat.amne) ? sparat.amne : "ai";
  ritaAmnen();
  lage = (hLage || sparat.lage) === "fors" && harFors(amne) ? "fors" : "huvud";
  document.body.dataset.amne = amne;
  document.body.dataset.lage = lage;
  visaLaddning("⏳", "Tidslinjen", "");
  const borjan = performance.now();
  // Vänta in typsnitten (max 2,5 s) så att inget hoppar när de laddats
  await Promise.race([document.fonts?.ready ?? Promise.resolve(), vanta(2500)]);
  bygg();
  sparaVal();
  await nastaBild();
  await vanta(Math.max(0, 900 - (performance.now() - borjan)));   // visa laddningen minst 0,9 s
  gomLaddning();
})();
