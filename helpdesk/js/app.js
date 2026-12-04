// ============================================================
//  app.js  –  det som syns och det som händer när man klickar
// ============================================================
//  Den här filen knyter ihop allt:
//
//    visaStart()      – startsidan med ärendekön
//    visaArende(id)   – arbetsplatsen där man löser ett ärende
//    visaGenomgang()  – poängen och förklaringen efteråt
//    visaSkiftRapport() – sammanfattningen efter ett jourpass
//
//  Version 2 lade till: lägen (Lärläge/Normal/Provläge), SLA-
//  klocka, kundsamtal med personligheter, fliken Admin, XP,
//  märken, statistik per steg och jourpass. Reglerna för det
//  finns i kund.js och karriar.js, här ritas det bara upp.
//
//  Sidan har EN klick-lyssnare längst ner. Den tittar på vilket
//  data-attribut det klickade elementet har och gör rätt sak.
//  (Det kallas "event delegation" och gör att vi slipper koppla
//  en lyssnare till varje knapp.)
// ============================================================

(function (SIM) {
  'use strict';

  var esc = SIM.esc;
  var rot = document.getElementById('app');

  // localStorage kan vara avstängt (t.ex. i privat läge). Då spelar vi utan att spara.
  var lagring = null;
  try { lagring = window.localStorage; lagring.getItem('test'); } catch (e) { lagring = null; }
  var framsteg = new SIM.Framsteg(lagring);

  var spel = null; // ärendet som pågår just nu
  var ui = null; // allt som bara gäller visningen av det ärendet
  var skift = null; // pågående jourpass eller servicedesk-dag: { typ, lista, index, resultat, lage, minuter }
  var klocka = null; // setInterval för SLA-klockan

  var OMRADESFARG = { 'Nätverk': 'bla', 'Skrivare': 'lila', 'Hårdvara': 'orange', 'Windows': 'turkos', 'Säkerhet': 'rod', 'Moln och e-post': 'gron', 'Fri övning': 'bla', 'Active Directory': 'indigo' };

  function lage() { return SIM.LAGEN[framsteg.data.lage] || SIM.LAGEN.normal; }

  // Stoppa SLA-klockan (när man lämnar ett ärende).
  function stoppaKlocka() {
    if (klocka) { clearInterval(klocka); klocka = null; }
  }

  // Samma "slumpade" ordning varje gång för samma text, så att det
  // bästa svaret inte alltid står först.
  function hash(t) { var s = 0; for (var i = 0; i < t.length; i++) s = (s * 31 + t.charCodeAt(i)) % 9973; return s; }

  // Skickar ett meddelande till beloning.js ("hd:vy", "hd:kund" ...).
  // app.js bryr sig inte om vem som lyssnar. Belöningen och animationerna
  // ligger i en egen fil, så att reglerna och poängen här aldrig ändras av dem.
  function meddela(namn, detalj) {
    document.dispatchEvent(new CustomEvent(namn, { detail: detalj || {} }));
  }

  function stjarnor(n) {
    var s = '';
    for (var i = 1; i <= 3; i++) s += '<span class="' + (i <= n ? 'stjarna tand' : 'stjarna') + '">★</span>';
    return s;
  }

  // ============================================================
  //  STARTSIDAN
  // ============================================================
  function visaStart() {
    stoppaKlocka();
    spel = null; ui = null; skift = null;
    var niva = framsteg.niva();
    var losta = framsteg.antalLosta();
    var nasta = SIM.NIVAER.filter(function (n) { return n.nr === niva.nr + 1; })[0];
    var h = '<div class="start">';
    h += '<header class="hero"><div><p class="overrad">Öresundskontoret AB · IT-support</p><h1>Helpdesk-simulatorn</h1>' +
      '<p class="ingress">Lös supportärenden på ett låtsaskontor. Fråga användaren, undersök med riktiga Windows-kommandon och laga felet. Du får poäng för hur väl du följer felsökningsmetoden i CompTIA A+.</p></div>' +
      '<div class="rangkort"><span class="svag">Din nivå</span><b>' + niva.nr + ' · ' + esc(niva.namn) + '</b>' +
      '<div class="stapel"><div class="fyllt" style="width:' + Math.round(losta / SIM.ARENDEN.length * 100) + '%"></div></div>' +
      '<span>' + losta + ' av ' + SIM.ARENDEN.length + ' ärenden lösta · ' + framsteg.poangTotalt() + ' poäng</span>' +
      (nasta ? '<span class="svag">Nästa nivå vid ' + nasta.kravLosta + ' lösta ärenden</span>' : '<span class="svag">Högsta nivån nådd</span>') + '</div></header>';

    // Profilraden: XP, läge och jourpass.
    var rang = framsteg.xpRang();
    var xpProc = rang.till ? Math.round((rang.xp - rang.fran) / (rang.till - rang.fran) * 100) : 100;
    var antalMarken = Object.keys(framsteg.data.marken).length;
    h += '<section class="profil"><div class="xpkort"><span class="svag">Erfarenhet</span><b>' + rang.xp + ' XP · ' + esc(rang.namn) + '</b>' +
      '<div class="stapel"><div class="fyllt xp" style="width:' + xpProc + '%"></div></div>' +
      '<span class="svag liten">' + (rang.till ? (rang.till - rang.xp) + ' XP kvar till ' + esc(rang.nastaNamn) : 'Högsta rangen!') + '</span></div>' +
      '<div class="lagesval" role="radiogroup" aria-label="Läge"><span class="svag">Läge</span><div class="lageknappar">';
    SIM.LAGESORDNING.forEach(function (id) {
      var l = SIM.LAGEN[id];
      h += '<button type="button" class="lageknapp' + (lage().id === id ? ' vald' : '') + '" role="radio" aria-checked="' + (lage().id === id) + '" data-lage="' + id + '">' + l.ikon + ' ' + esc(l.namn) + '</button>';
    });
    h += '</div><p class="svag liten">' + esc(lage().kort) + '</p></div>' +
      '<div class="skiftkort"><button type="button" class="knapp primar" data-atg="skift">🌙 Starta ett jourpass</button>' +
      '<span class="svag liten">Fem ärenden i rad, olösta först. Löser du alla får du 50 XP extra.</span>' +
      '<button type="button" class="knapp primar dagknapp" data-atg="dag">☀️ Servicedesk-dag</button>' +
      '<span class="svag liten">En hel arbetsdag 08–17: alla ' + SIM.ARENDEN.filter(function (a) { return a.ad; }).length + ' AD-ärenden (löses i DC01, AD-labbet) blandat med vanliga ärenden.</span>' +
      '<button type="button" class="knapp" data-atg="statistik">📊 Statistik och märken (' + antalMarken + '/' + SIM.MARKEN.length + ')</button></div></section>';

    h += '<nav class="startmeny">' +
      '<button type="button" class="knapp" data-arende="fri">🧪 Övningsrummet</button>' +
      '<button type="button" class="knapp" data-atg="kunskap">📚 Kunskapsbanken</button>' +
      '<button type="button" class="knapp" data-atg="hjalp">❓ Så fungerar det</button>' +
      '<button type="button" class="knapp" data-atg="installningar">⚙️ Inställningar</button></nav>';

    SIM.NIVAER.forEach(function (n) {
      var lista = SIM.ARENDEN.filter(function (a) { return a.niva === n.nr && !a.fri; });
      var last = !framsteg.data.lasUppAllt && n.nr > niva.nr;
      h += '<section class="niva' + (last ? ' last' : '') + '"><h2>Nivå ' + n.nr + ' · ' + esc(n.namn) +
        (last ? ' <span class="etikett">🔒 Lös ' + (n.kravLosta - losta) + ' ärenden till</span>' : '') + '</h2><div class="kortgaller">';
      lista.forEach(function (a) {
        var f = framsteg.data.arenden[a.id];
        var person = SIM.personForArende(a);
        h += '<button type="button" class="arendekort ' + OMRADESFARG[a.omrade] + '"' + (last ? ' disabled' : ' data-arende="' + a.id + '"') + '>' +
          '<span class="kortrad"><span class="nr">#' + a.nr + '</span><span class="chip">' + esc(a.omrade) + '</span></span>' +
          '<span class="titel">' + esc(a.titel) + '</span>' +
          '<span class="svag">' + esc(person.namn) + ' · ' + esc(person.roll) + '</span>' +
          '<span class="kortrad fot">' + (f && f.lost ? stjarnor(f.stjarnor) + '<span>' + f.basta + ' p' + (f.bastaNojdhet !== undefined ? ' · ' + SIM.nojdIkon(f.bastaNojdhet) : '') + '</span>' : f ? '<span class="svag">Försökt ' + f.forsok + ' gång(er)</span>' : '<span class="ny">Nytt</span>') + '</span></button>';
      });
      h += '</div></section>';
    });
    h += '<footer class="sidfot">Allt körs i din webbläsare, inget skickas någonstans.</footer></div>';
    rot.innerHTML = h;
    window.scrollTo(0, 0);
    meddela('hd:vy', { namn: 'start' });
  }

  // ============================================================
  //  ARBETSPLATSEN (ett öppet ärende)
  // ============================================================
  function visaArende(id) {
    var a = SIM.hittaArende(id);
    if (!a) return;
    stoppaKlocka();
    spel = new SIM.Spel(a, skift ? skift.lage : lage().id);
    ui = {
      flik: 'terminal', verktyg: null, verktygUi: {}, verktygMedd: null,
      webbUrl: '', webbSvar: null, fysiskLogg: [], chatt: [], anteckning: '',
      historik: [], hPlats: 0, skriver: null,
      adminDel: null, adminMedd: null, visadReplik: {}
    };
    ui.chatt.push({ fran: 'anv', text: a.meddelande, sv: a.oversattning });
    var person = SIM.personForArende(a);
    var L = SIM.LAGEN[spel.lage];
    // AD-ärenden har ingen dator att felsöka. Då visas bara fliken DC01
    // (AD-labbet i en ruta, se ad-koppling.js). De andra ytorna finns
    // kvar i sidan men syns inte, så att resten av koden fungerar som vanligt.
    var flikar = a.ad ? '<button type="button" class="flik" data-flik="dc">🗄 DC01 · Active Directory</button>' :
      '<button type="button" class="flik" data-flik="terminal">⌨ Terminal</button>' +
      '<button type="button" class="flik" data-flik="verktyg">🧰 Verktyg</button>' +
      '<button type="button" class="flik" data-flik="webb">🌍 Webbläsare</button>' +
      '<button type="button" class="flik" data-flik="fysisk">🔌 Fysisk kontroll</button>' +
      '<button type="button" class="flik" data-flik="admin">🖥 Admin</button>';
    var skiftChip = !skift ? '' : skift.typ === 'dag'
      ? '<span class="chip">☀️ Dag ' + (skift.index + 1) + '/' + skift.lista.length + ' · kl ' + SIM.dagKlocka(skift.minuter) + '</span>'
      : '<span class="chip">🌙 Jourpass ' + (skift.index + 1) + '/' + skift.lista.length + '</span>';

    var h = '<div class="arbetsplats' + (a.fri ? ' fri' : '') + (a.ad ? ' adlage' : '') + '">' +
      '<header class="toppen"><button type="button" class="knapp" data-atg="lamna">← Ärendekön</button>' +
      '<div class="topptitel"><b>' + (a.fri ? '' : '#' + a.nr + ' · ') + esc(a.titel) + '</b><span class="svag">' +
      (a.fri ? 'Frisk dator: ' + esc(a.pc) : esc(person.namn) + ' · ' + esc(person.roll) + ' · ' + esc(a.ad ? person.dator : a.pc) + ' · ' + esc(a.kanal)) + '</span></div>' +
      '<div class="toppinfo">' + skiftChip +
      (a.fri ? '' : '<span class="chip">' + L.ikon + ' ' + esc(L.namn) + '</span><span class="klocka" id="klocka" title="SLA: så lång tid ärendet får ta">⏱ 0:00 / ' + SIM.tidText(SIM.slaFor(a)) + '</span>') +
      '<span class="chip ' + OMRADESFARG[a.omrade] + '">' + esc(a.omrade) + '</span></div></header>' +
      '<div class="kolumner">' +
      '<aside class="vanster"><h3>' + (a.fri ? 'Om övningsrummet' : 'Ärendet') + '</h3>' + (a.fri ? '' : '<div id="kundhuvud" class="kundhuvud"></div>') +
      '<div id="chatt" class="chatt"></div><div id="kunddialog" class="kunddialog"></div><div id="fragor" class="fragor"></div></aside>' +
      '<main class="mitten"><div class="flikar">' + flikar + '</div>' +
      '<div class="ytor">' +
      '<div class="yta" id="yta-terminal"><div class="terminal" id="term"><div id="term-ut"></div>' +
      '<div class="termrad"><span id="term-prompt"></span><input id="term-in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Skriv ett kommando"></div></div></div>' +
      '<div class="yta" id="yta-verktyg"></div>' +
      '<div class="yta" id="yta-webb"></div>' +
      '<div class="yta" id="yta-fysisk"></div>' +
      '<div class="yta" id="yta-admin"></div>' +
      (a.ad ? ritaDcYta(a) : '') +
      '<div class="sparr" id="sparr" hidden></div></div></main>' +
      '<aside class="hoger" id="metod"></aside></div></div>';
    rot.innerHTML = h;
    window.scrollTo(0, 0);

    skrivTerm(['Microsoft Windows [Version 10.0.' + spel.pc.os.bygge + ']', '(c) Microsoft Corporation. All rights reserved.', '',
      'Du sitter vid ' + spel.pc.namn + ' med administratörsrätt. Skriv  help  för att se alla kommandon.', '']);
    document.getElementById('term-in').addEventListener('keydown', termTangent);
    document.getElementById('term').addEventListener('click', function () {
      if (!window.getSelection || !String(window.getSelection())) document.getElementById('term-in').focus();
    });
    ritaChatt(); ritaMetod(); bytFlik(a.ad ? 'dc' : 'terminal');
    if (a.ad) startaDc();
    if (!a.fri) { uppdateraKlocka(); klocka = setInterval(uppdateraKlocka, 1000); }
    meddela('hd:vy', { namn: 'arende', ad: !!a.ad, fri: !!a.fri });
  }

  // ============================================================
  //  FLIKEN DC01 (AD-ärenden, se ad-koppling.js)
  // ============================================================
  //  Rutan (iframe) visar AD-labbet. Den skapas en gång per ärende
  //  och byts aldrig ut medan du jobbar, annars försvinner det du
  //  har gjort i AD.
  function ritaDcYta(a) {
    return '<div class="yta dcyta" id="yta-dc"><div class="dcrad"><span>🗄 <b>DC01.oresund.local</b> <span class="svag liten">· AD-labbet</span></span>' +
      '<span id="dc-status" class="svag liten" role="status">Ansluter till DC01 ...</span>' +
      '<button type="button" class="knapp liten" data-atg="dcstor" id="dc-storknapp" title="Visa DC01 över hela fönstret (Esc går tillbaka)">⛶ Större</button></div>' +
      '<p class="besked fel" id="dc-saknas" hidden>DC01 svarar inte. AD-labbet ska ligga bredvid den här mappen: <code>../ad-labbet/</code>. ' +
      'Har du packat upp båda projekten? Ärendet går inte att lösa utan det.</p>' +
      '<iframe id="dc" class="dcram" title="DC01: Active Directory (AD-labbet)" src="' + esc(SIM.adAdress(a)) + '"></iframe></div>';
  }

  function startaDc() {
    ui.adRedo = false; ui.adAndringar = 0;
    var arende = spel.arende;
    // Svarar inte AD-labbet inom 6 sekunder visas en förklaring.
    setTimeout(function () {
      if (!spel || spel.arende !== arende || ui.adRedo) return;
      var s = document.getElementById('dc-saknas');
      if (s) s.hidden = false;
      var st = document.getElementById('dc-status');
      if (st) st.textContent = 'Ingen kontakt';
    }, 6000);
  }

  function dcStatus() {
    var st = document.getElementById('dc-status');
    if (st) st.textContent = '● Ansluten · ' + ui.adAndringar + (ui.adAndringar === 1 ? ' ändring' : ' ändringar') + ' i AD';
  }

  function vaxlaDcStor(stor) {
    var plats = document.querySelector('.arbetsplats');
    if (!plats) return;
    var nu = stor === undefined ? !plats.classList.contains('dcstor') : stor;
    plats.classList.toggle('dcstor', nu);
    var k = document.getElementById('dc-storknapp');
    if (k) k.textContent = nu ? '✕ Mindre' : '⛶ Större';
  }

  // Meddelanden från AD-labbet i rutan. Vi tar bara emot från VÅR ruta
  // (e.source) och bara meddelanden som är märkta kalla: 'ad-labbet'.
  window.addEventListener('message', function (e) {
    var d = e.data;
    if (!spel || !ui || !spel.arende.ad || spel.stangd || !d || d.kalla !== 'ad-labbet') return;
    var ram = document.getElementById('dc');
    if (!ram || e.source !== ram.contentWindow || d.id !== spel.arende.ad) return;
    if (d.typ === 'redo') {
      ui.adRedo = true;
      var s = document.getElementById('dc-saknas');
      if (s) s.hidden = true;
    }
    ui.adAndringar += (d.rader || []).filter(function (r) { return r.andrar; }).length;
    spel.taEmotAd(d);
    dcStatus();
    ritaMetod();
  });

  // SLA-klockan: grön, gul när 80 % av tiden gått, röd när tiden är slut.
  function uppdateraKlocka() {
    var el = document.getElementById('klocka');
    if (!el || !spel || spel.stangd) { stoppaKlocka(); return; }
    var sek = spel.sekunder();
    var sla = SIM.slaFor(spel.arende);
    el.textContent = '⏱ ' + SIM.tidText(sek) + ' / ' + SIM.tidText(sla);
    el.className = 'klocka' + (sek > sla ? ' slut' : sek > sla * 0.8 ? ' snart' : '');
  }

  // ---------- Kundens huvud: vem det är och hur nöjd hen är ----------
  function ritaKund() {
    var ruta = document.getElementById('kundhuvud');
    if (!ruta || !spel.kund) return;
    var k = spel.kund; var person = SIM.personForArende(spel.arende);
    ruta.innerHTML = '<div class="kundrad"><span class="kundikon" aria-hidden="true">' + k.pers.ikon + '</span><div><b>' + esc(person.namn.split(' ')[0]) +
      '</b> <span class="chip liten">' + esc(k.pers.namn) + '</span><br><span class="svag liten">' + esc(k.pers.kort) + '</span></div></div>' +
      '<div class="nojdhet" title="Kundnöjdhet"><span>' + SIM.nojdIkon(k.nojdhet) + '</span><div class="stapel"><div class="fyllt ' +
      (k.nojdhet >= 65 ? 'bra' : k.nojdhet >= 40 ? 'mellan' : 'dalig') + '" style="width:' + k.nojdhet + '%"></div></div><b>' + k.nojdhet + ' %</b></div>';
    meddela('hd:kund', { nojdhet: k.nojdhet });
  }

  // ---------- Kunddialogen: välj hur du svarar ----------
  function ritaKundDialog() {
    var ruta = document.getElementById('kunddialog');
    if (!ruta) return;
    var steg = spel.kundDialogNu();
    if (!steg) { ruta.innerHTML = ''; return; }
    var d = spel.kund.pers[steg];
    // Mitt i och i slutet säger användaren något först.
    if (d.replik && !ui.visadReplik[steg]) {
      ui.visadReplik[steg] = true;
      ui.chatt.push({ fran: 'anv', text: SIM.fyllKundtext(d.replik, spel), sv: d.sv ? SIM.fyllKundtext(d.sv, spel) : '' });
      ritaChatt();
      return;
    }
    var ordning = d.val.map(function (v, i) { return i; }).sort(function (x, y) { return hash(spel.arende.id + steg + x) - hash(spel.arende.id + steg + y); });
    var h = '<p class="svag liten">💬 Hur svarar du ' + esc(SIM.personForArende(spel.arende).namn.split(' ')[0]) + '?</p>';
    ordning.forEach(function (i) {
      h += '<button type="button" class="kundsvar" data-kund="' + steg + ':' + i + '">' + esc(SIM.fyllKundtext(d.val[i].text, spel)) + '</button>';
    });
    ruta.innerHTML = h;
  }

  function svaraKund(steg, i) {
    var r = spel.svaraKund(steg, i);
    if (!r) return;
    var val = spel.kund.pers[steg].val[i];
    ui.chatt.push({ fran: 'jag', text: r.text });
    if (r.reaktion) ui.chatt.push({ fran: 'anv', text: r.reaktion, sv: r.sv });
    // I Lärläge får du veta direkt om svaret var bra.
    if (SIM.LAGEN[spel.lage].coach) ui.chatt.push({ fran: 'system', text: (r.basta ? '✓ Bra svar. ' : '✗ ') + val.kommentar });
    ritaChatt(); ritaMetod();
  }

  // ---------- Vänster: chatten och frågorna ----------
  function ritaChatt() {
    var a = spel.arende;
    var h = '';
    ui.chatt.forEach(function (m, i) {
      h += '<div class="bubbla ' + m.fran + '">' + esc(m.text) +
        (m.sv ? '<button type="button" class="oversatt" data-sv="' + i + '">' + (m.visaSv ? esc(m.sv) : 'Visa på svenska') + '</button>' : '') + '</div>';
    });
    var ruta = document.getElementById('chatt');
    ruta.innerHTML = h;
    ruta.scrollTop = ruta.scrollHeight;

    var f = '';
    var stjarna = SIM.LAGEN[spel.lage].markeraViktiga;
    if (!a.fri) {
      f = '<p class="svag liten">Fråga användaren:' + (stjarna ? ' <span class="viktigtecken">★</span> = viktig fråga' : '') + '</p>';
      a.fragor.forEach(function (q) {
        f += '<button type="button" class="fraga' + (spel.stallda[q.id] ? ' stalld' : '') + (q.typ === 'atgard' ? ' atgard' : '') + '" data-fraga="' + q.id + '">' +
          (stjarna && q.viktig ? '<span class="viktigtecken" aria-label="viktig">★</span> ' : '') + esc(q.fraga) + '</button>';
      });
    }
    document.getElementById('fragor').innerHTML = f;
    ritaKund(); ritaKundDialog();
  }

  // ---------- Höger: de sex stegen ----------
  // Blandar teorierna i en ordning som är samma varje gång för ett ärende,
  // så att den rätta inte alltid står först.
  function blandade(a) {
    function hash(t) { var s = 0; for (var i = 0; i < t.length; i++) s = (s * 31 + t.charCodeAt(i)) % 9973; return s; }
    return a.teorier.slice().sort(function (x, y) { return hash(a.id + x.id) - hash(a.id + y.id); });
  }

  function ritaMetod() {
    var a = spel.arende;
    var ruta = document.getElementById('metod');
    if (a.fri) { ruta.innerHTML = ritaFusklapp(); return; }
    var L = SIM.LAGEN[spel.lage];
    var h = '<h3>Metoden <span class="svag liten">I Enjoy Tacos Every Visit Downtown</span></h3>';
    if (L.coach) h += '<p class="coach" role="status">🎓 ' + esc(SIM.coachText(spel)) + '</p>';
    function steg(nr, klar, innehall) {
      var s = SIM.STEG[nr - 1];
      return '<section class="steg' + (klar ? ' klar' : '') + '"><h4><span class="stegnr">' + nr + '</span>' + esc(s.sv) + '</h4><p class="en">' + esc(s.en) + '</p>' + innehall + '</section>';
    }
    // Steg 1
    var stallda = a.fragor.filter(function (q) { return spel.stallda[q.id] && q.typ !== 'atgard'; }).length;
    var antalFragor = a.fragor.filter(function (q) { return q.typ !== 'atgard'; }).length;
    h += steg(1, stallda > 0, '<p>Frågor ställda: <b>' + stallda + ' av ' + antalFragor + '</b></p>');
    // Steg 2
    var t = '';
    blandade(a).forEach(function (x) {
      t += '<label class="val"><input type="radio" name="teori" data-teori="' + x.id + '"' + (spel.teori === x.id ? ' checked' : '') + '> ' + esc(x.text) + '</label>';
    });
    h += steg(2, !!spel.teori, t);
    // Steg 3
    var undersokningar = spel.logg.filter(function (r) { return !r.andrar && /^(kommando|titta|verktyg|surf)$/.test(r.typ); }).length;
    h += steg(3, undersokningar > 0, '<p>Undersök innan du ändrar något. Undersökningar hittills: <b>' + undersokningar + '</b></p>');
    // Steg 4
    var andringar = spel.logg.filter(function (r) { return r.andrar; });
    var senaste = andringar.slice(-3).map(function (r) { return '<li>' + esc(r.text) + '</li>'; }).join('');
    h += steg(4, andringar.length > 0, '<p>Ändringar du gjort: <b>' + andringar.length + '</b></p>' + (senaste ? '<ul class="punktlista liten">' + senaste + '</ul>' : ''));
    // Steg 5
    var klar5 = spel.verifierad || (a.eskaleraRatt && spel.eskalerad);
    var s5 = '<button type="button" class="knapp primar bred" data-atg="testa">Be användaren testa</button>';
    if (klar5) {
      s5 = '<p class="bra">✓ ' + (spel.eskalerad ? 'Ärendet är eskalerat och användaren informerad.' : 'Användaren bekräftar att det fungerar.') + '</p><p><b>' + esc(a.forebygg.fraga) + '</b></p>';
      a.forebygg.val.forEach(function (x, i) {
        s5 += '<label class="val"><input type="radio" name="forebygg" data-forebygg="' + i + '"' + (spel.forebygg === i ? ' checked' : '') + '> ' + esc(x.text) + '</label>';
      });
    }
    h += steg(5, klar5, s5);
    // Steg 6
    h += steg(6, ui.anteckning.trim().length >= 30,
      '<textarea id="anteckning" rows="4" placeholder="Skriv kort: Vad var orsaken? Vad gjorde du? Hur gick det?">' + esc(ui.anteckning) + '</textarea>' +
      '<button type="button" class="knapp primar bred" data-atg="stang"' + (klar5 ? '' : ' disabled') + '>Stäng ärendet</button>' +
      (klar5 ? '' : '<p class="svag liten">Går att stänga när användaren bekräftat att det fungerar.</p>'));

    var kvar = a.ledtradar.length - spel.ledtradar;
    h += '<div class="knapprad nedre">' +
      (L.ledtradar ? '<button type="button" class="knapp" data-atg="ledtrad"' + (kvar ? '' : ' disabled') + '>💡 Ledtråd (' + kvar + ' kvar, −' + L.ledtradKostnad + ' p)</button>'
        : '<button type="button" class="knapp" disabled title="Provläge">💡 Inga ledtrådar i Provläge</button>') +
      '<button type="button" class="knapp" data-atg="logg">📋 Visa logg</button>' +
      '<button type="button" class="knapp" data-atg="eskalera">📤 Eskalera</button>' +
      '<button type="button" class="knapp" data-atg="geupp">🏳 Ge upp</button></div>';
    ruta.innerHTML = h;
    meddela('hd:metod', {});
    // Har det blivit dags för användaren att säga något? (efter några undersökningar)
    if (spel.kundDialogNu() && document.getElementById('kunddialog') && !document.querySelector('#kunddialog [data-kund]')) ritaKundDialog();
    else ritaKund();
  }

  // Övningsrummets högerspalt: en fusklapp med alla kommandon.
  function ritaFusklapp() {
    var h = '<h3>Kommandon</h3><p class="svag liten">Klicka på ett kommando för att se exempel i terminalen.</p>';
    SIM.KOMMANDOGRUPPER.forEach(function (g) {
      h += '<section class="steg"><h4>' + esc(g.rubrik) + '</h4>';
      g.namn.forEach(function (n) {
        h += '<button type="button" class="fuskrad" data-kmd="' + esc(n) + ' /?"><code>' + esc(n) + '</code><span>' + esc(SIM.kommandon[n].kort) + '</span></button>';
      });
      h += '</section>';
    });
    return h;
  }

  // ---------- Mitten: flikarna ----------
  function bytFlik(namn) {
    ui.flik = namn;
    Array.prototype.forEach.call(document.querySelectorAll('.yta'), function (y) {
      y.hidden = y.id !== 'yta-' + namn;
    });
    Array.prototype.forEach.call(document.querySelectorAll('.flik'), function (b) {
      b.classList.toggle('vald', b.getAttribute('data-flik') === namn);
    });
    if (namn === 'verktyg') ritaVerktyg();
    if (namn === 'webb') ritaWebb();
    if (namn === 'fysisk') ritaFysisk();
    if (namn === 'admin') ritaAdminYta();
    uppdateraSparr();
    if (namn === 'terminal') { uppdateraPrompt(); document.getElementById('term-in').focus(); }
  }

  // Är datorn av eller skärmen svart går det inte att använda den.
  function uppdateraSparr() {
    var s = document.getElementById('sparr');
    var kan = SIM.kanAnvandas(spel.pc);
    // Fysisk kontroll och Admin (din egen dator) går alltid att använda.
    var visa = !kan.ok && ui.flik !== 'fysisk' && ui.flik !== 'admin' && ui.flik !== 'dc';
    s.hidden = !visa;
    if (visa) s.innerHTML = '<div><div class="sparrikon">' + (spel.pc.pa ? '🖵' : '⏻') + '</div><p>' + esc(kan.orsak) + '</p>' +
      '<button type="button" class="knapp primar" data-flik="fysisk">Gå till Fysisk kontroll</button></div>';
  }

  function ritaVerktyg() {
    var yta = document.getElementById('yta-verktyg');
    var h = '<div class="verktygslada"><div class="verktygsmeny">';
    SIM.VERKTYG.forEach(function (v) {
      h += '<button type="button" class="verktygsknapp' + (ui.verktyg === v.id ? ' vald' : '') + '" data-verktyg="' + v.id + '" title="' + esc(v.hjalp) + '">' +
        '<span class="ikon">' + v.ikon + '</span>' + esc(v.namn) + '</button>';
    });
    h += '</div><div class="verktygsfonster">';
    var v = SIM.VERKTYG.filter(function (x) { return x.id === ui.verktyg; })[0];
    if (!v) h += '<p class="svag tomt">Välj ett verktyg här ovanför. Det är samma verktyg som finns i riktiga Windows, fast förenklade.</p>';
    else {
      h += '<h3>' + v.ikon + ' ' + esc(v.namn) + ' <span class="svag liten">' + esc(v.hjalp) + '</span></h3>';
      if (ui.verktygMedd) h += '<p class="besked ' + (ui.verktygMedd.ok ? 'ok' : 'fel') + '" role="status">' + esc(ui.verktygMedd.medd) + '</p>';
      h += v.rita(spel, ui.verktygUi);
    }
    yta.innerHTML = h + '</div></div>';
  }

  function oppnaVerktyg(id, arg) {
    ui.verktyg = id; ui.verktygMedd = null;
    ui.verktygUi = {};
    if (id === 'anteckningar') ui.verktygUi.fil = arg || SIM.HOSTS_SOKVAG;
    spel.oppna(id, SIM.VERKTYG_NAMN[id]);
    bytFlik('verktyg');
    ritaMetod();
  }

  // ---------- Fliken Admin (adminportalen, se admin.js) ----------
  function ritaAdminYta() {
    document.getElementById('yta-admin').innerHTML = SIM.ritaAdmin(spel, ui);
  }

  function oppnaAdmin(id) {
    ui.adminDel = id; ui.adminMedd = null;
    spel.oppna('admin-' + id, SIM.VERKTYG_NAMN['admin-' + id]);
    ritaAdminYta(); ritaMetod();
  }

  function ritaWebb() {
    var h = '<div class="webblasare"><form class="adressrad" data-webbform="1"><span class="las">' + (ui.webbSvar && ui.webbSvar.ok && ui.webbSvar.https ? '🔒' : '🌐') + '</span>' +
      '<input type="text" id="webb-url" value="' + esc(ui.webbUrl) + '" placeholder="Skriv en adress, t.ex. www.google.com" autocomplete="off" spellcheck="false">' +
      '<button type="submit" class="knapp primar">Gå</button></form><div class="bokmarken">';
    SIM.BOKMARKEN.forEach(function (b) { h += '<button type="button" class="bokmarke" data-url="' + esc(b.url) + '">' + esc(b.namn) + '</button>'; });
    h += '</div><div class="webbsida">' + SIM.ritaSida(ui.webbSvar, spel) + '</div></div>';
    document.getElementById('yta-webb').innerHTML = h;
  }

  function surfa(url) {
    url = String(url).trim();
    if (!url) return;
    ui.webbUrl = url;
    ui.webbSvar = spel.surfa(url);
    ritaWebb(); ritaMetod();
  }

  function ritaFysisk() {
    var h = '<div class="fysiskyta"><div class="iakttagelser" role="log"><h4>Det du ser och hör</h4>';
    if (!ui.fysiskLogg.length) h += '<p class="svag">Här hamnar det du upptäcker. Knappar med ett öga tittar bara. De andra knapparna ändrar något.</p>';
    ui.fysiskLogg.slice(0, 6).forEach(function (r, i) { h += '<p class="' + (i === 0 ? 'ny ' : '') + r.typ + '">' + esc(r.text) + '</p>'; });
    h += '</div>' + SIM.ritaFysisk(spel) + '</div>';
    document.getElementById('yta-fysisk').innerHTML = h;
  }

  // ---------- Terminalen ----------
  function uppdateraPrompt() {
    document.getElementById('term-prompt').textContent = SIM.prompt(spel.session);
  }

  function skrivTerm(rader, klass) {
    var ut = document.getElementById('term-ut');
    rader.forEach(function (r) {
      var d = document.createElement('div');
      d.className = 'rad' + (klass ? ' ' + klass : '');
      d.textContent = r === '' ? ' ' : r;
      ut.appendChild(d);
    });
    var t = document.getElementById('term');
    t.scrollTop = t.scrollHeight;
  }

  // Skriver ut raderna en i taget, som när ping väntar på svar.
  function skrivLangsamt(rader, klart) {
    var inmat = document.getElementById('term-in');
    inmat.disabled = true;
    var i = 0;
    ui.skriver = {
      timer: setInterval(function () {
        if (i < rader.length) skrivTerm([rader[i++]]);
        if (i >= rader.length) avsluta();
      }, 130),
      hoppa: function () { skrivTerm(rader.slice(i)); i = rader.length; avsluta(); }
    };
    function avsluta() {
      if (!ui || !ui.skriver) return;
      clearInterval(ui.skriver.timer);
      ui.skriver = null;
      inmat.disabled = false;
      klart();
    }
  }

  function korITerminalen(rad) {
    skrivTerm([SIM.prompt(spel.session) + rad], 'inmatning');
    if (rad.trim()) { ui.historik.push(rad); ui.hPlats = ui.historik.length; }
    var svar = spel.kommando(rad);
    function efter() {
      if (svar.rensa) document.getElementById('term-ut').innerHTML = '';
      if (svar.omstart) skrivTerm(['Datorn startar om ...', '', 'Microsoft Windows [Version 10.0.' + spel.pc.os.bygge + ']', '']);
      skrivTerm(['']);
      uppdateraPrompt(); ritaMetod(); uppdateraSparr();
      if (svar.oppna) oppnaVerktyg(svar.oppna, svar.oppnaArg);
      else if (ui.flik === 'terminal' && !document.getElementById('term-in').disabled) document.getElementById('term-in').focus();
    }
    if (svar.langsam && svar.ut.length) skrivLangsamt(svar.ut, efter);
    else { skrivTerm(svar.ut); efter(); }
  }

  function termTangent(e) {
    var inmat = e.target;
    if (e.key === 'Enter') {
      e.stopPropagation(); // annars tror sidan att vi vill hoppa över utskriften
      var rad = inmat.value;
      inmat.value = '';
      korITerminalen(rad);
    } else if (e.key === 'ArrowUp') {
      if (ui.hPlats > 0) { ui.hPlats--; inmat.value = ui.historik[ui.hPlats]; }
      e.preventDefault();
    } else if (e.key === 'ArrowDown') {
      if (ui.hPlats < ui.historik.length) ui.hPlats++;
      inmat.value = ui.historik[ui.hPlats] || '';
      e.preventDefault();
    } else if (e.key === 'Tab') {
      // Tab fyller i kommandots namn om det bara finns ett som passar.
      var bit = inmat.value.toLowerCase();
      if (bit && bit.indexOf(' ') === -1) {
        var traffar = Object.keys(SIM.kommandon).filter(function (n) { return n.indexOf(bit) === 0; });
        if (traffar.length === 1) inmat.value = traffar[0] + ' ';
      }
      e.preventDefault();
    }
  }

  // ---------- Knappar i verktyg och fysisk kontroll ----------

  // Läs av alla fält i ett formulär: [data-form="namn"] med [data-falt] inuti.
  function lasFormular(namn) {
    var form = rot.querySelector('[data-form="' + namn + '"]');
    var v = {};
    Array.prototype.forEach.call(form.querySelectorAll('[data-falt]'), function (el) {
      var falt = el.getAttribute('data-falt');
      if (el.type === 'radio') { if (el.checked) v[falt] = el.value === '1'; }
      else if (el.type === 'checkbox') v[falt] = el.checked;
      else v[falt] = el.value;
    });
    return v;
  }

  function gorAtgard(namn, arg) {
    var svar = spel.gor(namn, arg);
    if (ui.flik === 'fysisk') {
      ui.fysiskLogg.unshift({ typ: svar.ok ? 'gjort' : 'stopp', text: svar.medd });
      ritaFysisk();
    } else if (ui.flik === 'admin') {
      ui.adminMedd = svar;
      ritaAdminYta();
    } else {
      ui.verktygMedd = svar;
      ritaVerktyg();
    }
    ritaMetod(); uppdateraSparr(); uppdateraPrompt();
  }

  // ---------- Modalruta (en ruta ovanpå sidan) ----------
  function visaModal(html, bred) {
    stangModal();
    var m = document.createElement('div');
    m.className = 'modal';
    m.id = 'modal';
    m.innerHTML = '<div class="modalruta' + (bred ? ' bred' : '') + '" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(m);
    var forsta = m.querySelector('button, input, textarea');
    if (forsta) forsta.focus();
  }
  function stangModal() {
    var m = document.getElementById('modal');
    if (m) m.parentNode.removeChild(m);
  }

  // ---------- Åtgärder i högerspalten ----------
  function testa() {
    var r = spel.testa();
    ui.chatt.push({ fran: 'jag', text: 'Kan du prova nu och se om det fungerar?' });
    ui.chatt.push({ fran: 'anv', text: r.svar });
    ritaChatt(); ritaMetod(); uppdateraSparr();
    if (ui.flik === 'verktyg') ritaVerktyg();
  }

  function taLedtrad() {
    var l = spel.taLedtrad();
    if (!l) return;
    ui.chatt.push({ fran: 'system', text: '💡 Ledtråd ' + spel.ledtradar + ': ' + l });
    ritaChatt(); ritaMetod();
  }

  function visaLogg() {
    var h = '<h3>Logg för ärendet</h3><p class="svag">Allt du gjort, i ordning. Bra att ha när du skriver dokumentationen.</p><ol class="logglista">';
    spel.logg.forEach(function (r) { h += '<li class="' + (r.andrar ? 'andring' : '') + '">' + esc(r.text) + '</li>'; });
    if (!spel.logg.length) h += '<li class="svag">Inget än.</li>';
    visaModal(h + '</ol><div class="knapprad"><button type="button" class="knapp primar" data-atg="stangmodal">Stäng</button></div>', true);
  }

  function fragaEskalera() {
    visaModal('<h3>Eskalera ärendet?</h3><p>Att eskalera betyder att lämna över till någon annan, till exempel en leverantör eller en tekniker med mer behörighet.</p>' +
      '<p>Det är rätt när felet ligger utanför det du kan påverka. Det är fel när du hade kunnat lösa det själv.</p>' +
      '<div class="knapprad"><button type="button" class="knapp primar" data-atg="eskaleraja">Ja, eskalera</button><button type="button" class="knapp" data-atg="stangmodal">Avbryt</button></div>');
  }

  function eskalera() {
    stangModal();
    spel.eskalera();
    if (spel.arende.eskaleraRatt) {
      ui.chatt.push({ fran: 'jag', text: 'Felet ligger utanför kontoret. Jag felanmäler till internetleverantören nu, med testresultaten, och mejlar alla så fort jag vet mer.' });
      ui.chatt.push({ fran: 'anv', text: 'Bra. Då vet jag att det inte är hos oss. Håll mig uppdaterad.' });
      ritaChatt(); ritaMetod();
    } else stangArende();
  }

  function stangArende() {
    stangModal();
    var falt = document.getElementById('anteckning');
    if (falt) ui.anteckning = falt.value;
    stoppaKlocka();
    var resultat = spel.raknaPoang(ui.anteckning);
    spel.stangd = true;
    framsteg.registrera(spel.arende, resultat, ui.anteckning);
    if (skift) {
      skift.resultat.push({ id: spel.arende.id, titel: spel.arende.titel, total: resultat.total, lost: resultat.lost, ad: !!spel.arende.ad,
        stjarnor: resultat.stjarnor, nojdhet: resultat.kund ? resultat.kund.nojdhet : null, tid: resultat.tidSek, sla: resultat.sla, xp: resultat.fickXp,
        kl: skift.typ === 'dag' ? SIM.dagKlocka(skift.minuter) : '' });
      if (skift.typ === 'dag') flyttaKlockan(resultat.tidSek);
    }
    visaGenomgang(resultat, resultat.nyNiva);
  }

  // ============================================================
  //  GENOMGÅNGEN (efter ett stängt ärende)
  // ============================================================
  function visaGenomgang(r, nyNiva) {
    var a = spel.arende; var g = a.genomgang;
    var rubrik = !r.lost ? 'Ärendet blev inte löst' : r.stjarnor === 3 ? 'Snyggt jobbat!' : r.stjarnor === 2 ? 'Löst!' : 'Löst, men metoden haltade';
    var h = '<div class="genomgang"><header class="resultat"><div><p class="overrad">#' + a.nr + ' · ' + esc(a.titel) + '</p><h1>' + rubrik + '</h1>' +
      '<div class="storstjarnor">' + stjarnor(r.stjarnor) + '</div></div><div class="poangring"><b>' + r.total + '</b><span>av 100</span></div></header>';
    if (nyNiva) h += '<p class="nyniva">🎉 Ny nivå: ' + esc(framsteg.niva().namn) + '! Fler ärenden är upplåsta.</p>';
    (r.nyaMarken || []).forEach(function (m) { h += '<p class="nyniva nyttmarke">' + m.ikon + ' Nytt märke: <b>' + esc(m.namn) + '</b> · ' + esc(m.text) + '</p>'; });

    // Rad med XP, tid och läge.
    var L = SIM.LAGEN[r.lage] || SIM.LAGEN.normal;
    h += '<div class="nyckeltal"><div><span class="svag">XP</span><b>+' + (r.fickXp || 0) + '</b></div>' +
      '<div><span class="svag">Tid / SLA</span><b class="' + (r.overSla ? 'varning' : 'bra') + '">' + SIM.tidText(r.tidSek) + ' / ' + SIM.tidText(r.sla) + '</b></div>' +
      '<div><span class="svag">Läge</span><b>' + L.ikon + ' ' + esc(L.namn) + '</b></div>' +
      (r.kund ? '<div><span class="svag">Kundnöjdhet</span><b>' + SIM.nojdIkon(r.kund.nojdhet) + ' ' + r.kund.nojdhet + ' %</b></div>' : '') + '</div>';

    h += '<div class="tvaspalt"><section class="kort"><h3>Poäng per steg</h3><table class="tabell poang"><tbody>';
    r.delar.forEach(function (d) {
      h += '<tr><td><span class="stegnr">' + d.nr + '</span></td><td><b>' + esc(d.sv) + '</b><br><span class="svag">' + esc(d.kommentar) + '</span></td><td class="hoger ' +
        (d.poang === d.max ? 'bra' : d.poang === 0 ? 'varning' : '') + '">' + d.poang + '/' + d.max + '</td></tr>';
    });
    r.avdrag.forEach(function (x) { h += '<tr class="avdrag"><td>−</td><td>' + esc(x.text) + '</td><td class="hoger varning">−' + x.poang + '</td></tr>'; });
    h += '</tbody></table></section>';

    h += '<section class="kort"><h3>Vad var felet?</h3><p>' + esc(g.orsak) + '</p><h3>Det här ska du ta med dig</h3><p>' + esc(g.lardom) + '</p>' +
      '<p class="minnesregel">🧠 ' + esc(g.minnesregel) + '</p><p class="svag liten">' + esc(a.aplus) + '</p></section></div>';

    // Kundsamtalet: vad som påverkade nöjdheten.
    if (r.kund) {
      h += '<section class="kort"><h3>' + r.kund.ikon + ' Kundsamtalet <span class="svag liten">' + esc(r.kund.namn) + ' användare · ' + r.kund.nojdhet + ' % nöjd</span></h3>' +
        '<p class="svag liten">Kundnöjdheten räknas bredvid metodpoängen. A+ (Core 2) frågar om professionellt bemötande: lyssna, sätt förväntningar, undvik jargong och skyll aldrig på användaren.</p><ul class="kundlista">';
      if (!r.kund.handelser.length) h += '<li class="svag">Inget särskilt hände i samtalet.</li>';
      r.kund.handelser.forEach(function (x) {
        h += '<li class="' + (x.poang > 0 ? 'bra' : 'varning') + '"><span>' + esc(x.text) + '</span><b>' + (x.poang > 0 ? '+' : '−') + Math.abs(x.poang) + '</b></li>';
      });
      h += '</ul></section>';
    }

    h += '<div class="tvaspalt"><section class="kort"><h3>Teorierna</h3><ul class="teorilista">';
    a.teorier.forEach(function (t) {
      h += '<li class="' + (t.ratt ? 'ratt' : '') + (spel.teori === t.id ? ' vald' : '') + '"><b>' + (t.ratt ? '✓ ' : '✗ ') + esc(t.text) + '</b>' +
        (spel.teori === t.id ? ' <span class="etikett">din teori</span>' : '') + (t.varfor ? '<br><span class="svag">' + esc(t.varfor) + '</span>' : '') + '</li>';
    });
    h += '</ul></section><section class="kort"><h3>Ett sätt att lösa det</h3><ol class="facit">';
    a.losning.forEach(function (st) { h += '<li>' + esc(SIM.stegText(st)) + '</li>'; });
    h += '</ol><p class="svag liten">Det finns ofta flera vägar. Det viktiga är ordningen: fråga, tänk, undersök, åtgärda, kontrollera, dokumentera.</p></section></div>';

    if (skift) {
      var fler = skift.index + 1 < skift.lista.length;
      var pass = skift.typ === 'dag' ? 'dagen' : 'jourpasset';
      h += '<div class="knapprad mitt"><button type="button" class="knapp primar" data-atg="' + (fler ? 'skiftnasta">Nästa ärende' + (skift.typ === 'dag' ? ' (kl ' + SIM.dagKlocka(skift.minuter) + ')' : ' i jourpasset') + ' (' + (skift.index + 2) + '/' + skift.lista.length + ')' : 'skiftklar">Avsluta ' + pass + ' och se rapporten') + '</button>' +
        '<button type="button" class="knapp" data-atg="tillstart">Avbryt ' + pass + '</button></div></div>';
    } else {
      h += '<div class="knapprad mitt"><button type="button" class="knapp primar" data-atg="tillstart">Till ärendekön</button>' +
        '<button type="button" class="knapp" data-arende="' + a.id + '">Gör om ärendet</button></div></div>';
    }
    rot.innerHTML = h;
    window.scrollTo(0, 0);
    meddela('hd:vy', { namn: 'genomgang' });
    meddela('hd:resultat', { total: r.total, stjarnor: r.stjarnor, lost: r.lost, xp: r.fickXp || 0, nyNiva: !!nyNiva });
  }

  // ============================================================
  //  JOURPASSET (fem ärenden i rad)
  // ============================================================
  function startaSkift() {
    var lista = SIM.valjSkift(framsteg, 5);
    if (!lista.length) return;
    var l = lage().id;
    visaStart(); // nollställer allt gammalt
    skift = { lista: lista, index: 0, resultat: [], lage: l };
    visaArende(lista[0]);
  }

  // ---------- Servicedesk-dagen (se SIM.valjDag i ad-koppling.js) ----------
  function startaDag() {
    var lista = SIM.valjDag(framsteg);
    if (!lista.length) return;
    var l = lage().id;
    visaStart();
    skift = { typ: 'dag', lista: lista, index: 0, resultat: [], lage: l, minuter: 0, lunch: false };
    visaArende(lista[0]);
  }

  // Varje ärende flyttar fram klockan på dagen. Ett ärende tar minst
  // 20 minuter (samtal, dokumentation), och lunch är kl 12.
  function flyttaKlockan(tidSek) {
    var fore = skift.minuter;
    skift.minuter += Math.max(20, Math.min(70, Math.round(tidSek / 60 * 4)));
    if (!skift.lunch && fore < 240 && skift.minuter >= 240) { skift.minuter += 45; skift.lunch = true; }
  }

  function nastaISkift() {
    skift.index++;
    visaArende(skift.lista[skift.index]);
  }

  function visaSkiftRapport() {
    stoppaKlocka();
    var sk = skift;
    var r = framsteg.registreraSkift(sk);
    var L = SIM.LAGEN[sk.lage];
    var dag = sk.typ === 'dag';
    var adLosta = sk.resultat.filter(function (x) { return x.ad && x.lost; }).length;
    var adAlla = sk.resultat.filter(function (x) { return x.ad; }).length;
    var h = '<div class="genomgang"><header class="resultat"><div><p class="overrad">' + (dag ? '☀️ Servicedesk-dag' : '🌙 Jourpass') + ' · ' + L.ikon + ' ' + esc(L.namn) + '</p>' +
      '<h1>' + (dag ? 'Arbetsdagen är slut, kl ' + SIM.dagKlocka(sk.minuter) + '!' : 'Passet är slut!') + '</h1>' +
      (dag ? '<p>AD-ärenden: ' + adLosta + ' av ' + adAlla + ' lösta i DC01.</p>' : '') +
      '<p>Du löste ' + r.losta + ' av ' + sk.resultat.length + ' ärenden.' + (r.bonus ? ' Alla lösta: +' + r.bonus + ' XP i bonus!' : '') + '</p></div>' +
      '<div class="poangring"><b>' + r.snitt + '</b><span>snitt</span></div></header>';
    r.nyaMarken.forEach(function (m) { h += '<p class="nyniva nyttmarke">' + m.ikon + ' Nytt märke: <b>' + esc(m.namn) + '</b> · ' + esc(m.text) + '</p>'; });
    h += '<section class="kort"><h3>Rapport till chefen</h3><table class="tabell"><thead><tr>' + (dag ? '<th>Kl</th>' : '') + '<th>Ärende</th><th class="hoger">Poäng</th><th class="hoger">Kund</th><th class="hoger">Tid</th><th class="hoger">XP</th></tr></thead><tbody>';
    sk.resultat.forEach(function (x) {
      h += '<tr>' + (dag ? '<td class="svag">' + esc(x.kl) + '</td>' : '') + '<td>' + (x.lost ? stjarnor(x.stjarnor) : '✗') + ' ' + esc(x.titel) + (x.ad ? ' <span class="chip indigo liten">AD</span>' : '') + '</td><td class="hoger">' + x.total + '</td><td class="hoger">' +
        (x.nojdhet !== null ? SIM.nojdIkon(x.nojdhet) + ' ' + x.nojdhet + ' %' : '–') + '</td><td class="hoger ' + (x.tid > x.sla ? 'varning' : '') + '">' + SIM.tidText(x.tid) + '</td><td class="hoger">+' + (x.xp || 0) + '</td></tr>';
    });
    h += '</tbody></table></section><div class="knapprad mitt"><button type="button" class="knapp primar" data-atg="tillstart">Till ärendekön</button>' +
      '<button type="button" class="knapp" data-atg="' + (dag ? 'dag">En dag till' : 'skift">Ett pass till') + '</button></div></div>';
    skift = null;
    rot.innerHTML = h;
    window.scrollTo(0, 0);
    meddela('hd:vy', { namn: 'rapport' });
    meddela('hd:resultat', { total: r.snitt, stjarnor: 0, lost: r.losta > 0, xp: 0, rapport: true });
  }

  // ============================================================
  //  STATISTIK OCH MÄRKEN (ruta från startsidan)
  // ============================================================
  function visaStatistik() {
    var d = framsteg.data;
    var p = framsteg.stegProcent();
    var svag = framsteg.svagasteSteg();
    var h = '<h3>📊 Statistik och märken</h3>';
    if (!d.statistik.antal) h += '<p class="svag">Stäng ditt första ärende, så syns hur bra du är på varje steg.</p>';
    else {
      h += '<p class="svag">Hur stor del av poängen du får på varje steg, räknat på ' + d.statistik.antal + ' stängda ärenden.</p><div class="stegstat">';
      SIM.STEG.forEach(function (st) {
        var v = p[st.nr];
        h += '<div class="stegrad"><span class="stegnr">' + st.nr + '</span><span class="stegnamn">' + esc(st.sv) + '<br><span class="svag liten">' + esc(st.en) + '</span></span>' +
          '<div class="stapel"><div class="fyllt' + (v >= 80 ? ' bra' : v >= 50 ? ' mellan' : ' dalig') + '" style="width:' + (v || 0) + '%"></div></div><b>' + (v === null ? '–' : v + ' %') + '</b></div>';
      });
      h += '</div>';
      if (svag) h += '<p class="minnesregel">💡 Ditt svagaste steg är <b>' + svag + ' · ' + esc(SIM.STEG[svag - 1].sv) + '</b>. ' + esc(SIM.STEGTIPS[svag]) + '</p>';
    }
    if (d.skiften.length) h += '<p class="svag">Jourpass: ' + d.skiften.length + ' st, bästa snitt ' + Math.max.apply(null, d.skiften.map(function (x) { return x.snitt; })) + ' p.</p>';
    h += '<h4>Märken (' + Object.keys(d.marken).length + ' av ' + SIM.MARKEN.length + ')</h4><div class="markgaller">';
    SIM.MARKEN.forEach(function (m) {
      var tog = d.marken[m.id];
      h += '<div class="marke' + (tog ? ' tagen' : '') + '"><span class="markikon">' + (tog ? m.ikon : '🔒') + '</span><b>' + esc(m.namn) + '</b><span class="svag liten">' + esc(m.text) + (tog ? ' · ' + esc(tog) : '') + '</span></div>';
    });
    h += '</div>';
    if (d.historik.length) {
      h += '<h4>Senaste ärendena</h4><table class="tabell"><tbody>';
      d.historik.slice(0, 8).forEach(function (x) {
        var a = SIM.hittaArende(x.id); var l = SIM.LAGEN[x.lage] || SIM.LAGEN.normal;
        h += '<tr><td class="svag">' + esc(x.datum) + '</td><td>' + (x.lost ? '✓ ' : '✗ ') + esc(a ? a.titel : x.id) + '</td><td>' + l.ikon + '</td><td class="hoger">' + x.total + ' p</td></tr>';
      });
      h += '</tbody></table>';
    }
    visaModal(h + '<div class="knapprad"><button type="button" class="knapp primar" data-atg="stangmodal">Stäng</button></div>', true);
  }

  // ============================================================
  //  Rutor från startsidan: hjälp, kunskapsbank, inställningar
  // ============================================================
  function visaHjalp() {
    var h = '<h3>Så fungerar det</h3>' +
      '<p>Du är IT-support på ett litet kontor. Välj ett ärende i kön. Arbetsplatsen har tre delar:</p>' +
      '<ul class="punktlista"><li><b>Till vänster:</b> ärendet och användaren. Ställ frågor med knapparna.</li>' +
      '<li><b>I mitten:</b> terminalen, verktygen, webbläsaren och den fysiska kontrollen. Det är användarens dator du sitter vid.</li>' +
      '<li><b>Till höger:</b> metodens sex steg. Här väljer du teori, ber användaren testa och dokumenterar.</li></ul>' +
      '<h4>Poängen (100 per ärende)</h4><table class="tabell"><tbody>';
    SIM.STEG.forEach(function (s) { h += '<tr><td><span class="stegnr">' + s.nr + '</span></td><td><b>' + esc(s.sv) + '</b><br><span class="svag">' + esc(s.en) + '</span></td><td class="hoger">' + s.max + ' p</td></tr>'; });
    h += '</tbody></table><p>Du tappar poäng om du ändrar saker innan du har en teori, ber användaren testa fast felet är kvar, eller tar ledtrådar. Minnesregeln för stegen är <b>I Enjoy Tacos Every Visit Downtown</b>.</p>' +
      '<h4>Nytt i version 2</h4><ul class="punktlista">' +
      '<li><b>Lägen:</b> 🎓 Lärläge (★ på viktiga frågor, coach, billiga ledtrådar), 🛠 Normal och 📝 Provläge (inga ledtrådar, SLA-avdrag, mer XP).</li>' +
      '<li><b>SLA-klockan</b> visar hur länge ärendet pågått och hur lång tid det får ta. Över tiden blir kunden missnöjd.</li>' +
      '<li><b>Kundsamtalet:</b> varje användare har en personlighet. Välj hur du svarar. Kundnöjdheten räknas bredvid de 100 metodpoängen.</li>' +
      '<li><b>🖥 Admin:</b> din egen dator med Active Directory, BitLocker-nycklar, Microsoft 365, routern och servern.</li>' +
      '<li><b>🌙 Jourpass:</b> fem ärenden i rad med en rapport på slutet. <b>XP och märken</b> samlas på startsidan.</li></ul>' +
      '<p class="svag">Tips: i terminalen visar <code>help</code> alla kommandon och <code>ping /?</code> ger exempel. Pil upp hämtar förra kommandot.</p>' +
      '<div class="knapprad"><button type="button" class="knapp primar" data-atg="stangmodal">Okej</button></div>';
    visaModal(h, true);
  }

  function visaKunskap() {
    var h = '<h3>Kunskapsbanken</h3>';
    var losta = SIM.ARENDEN.filter(function (a) { return framsteg.data.arenden[a.id] && framsteg.data.arenden[a.id].lost; });
    if (!losta.length) h += '<p class="svag">Här samlas minnesreglerna och dina egna anteckningar från ärenden du löst. Lös ditt första ärende så dyker det upp något.</p>';
    else {
      h += '<h4>Minnesregler du har samlat</h4><ul class="punktlista">';
      losta.forEach(function (a) { h += '<li><b>' + esc(a.titel) + ':</b> ' + esc(a.genomgang.minnesregel) + '</li>'; });
      h += '</ul><h4>Dina anteckningar</h4>';
      if (!framsteg.data.kunskapsbas.length) h += '<p class="svag">Inga anteckningar än. Det du skriver i steg 6 sparas här.</p>';
      framsteg.data.kunskapsbas.forEach(function (k) {
        h += '<div class="anteckning"><b>' + esc(k.titel) + '</b> <span class="svag">' + esc(k.datum) + ' · ' + k.poang + ' p</span><p>' + esc(k.anteckning) + '</p></div>';
      });
    }
    visaModal(h + '<div class="knapprad"><button type="button" class="knapp primar" data-atg="stangmodal">Stäng</button></div>', true);
  }

  function visaInstallningar(besked) {
    var h = '<h3>Inställningar</h3>' + (besked ? '<p class="besked ok">' + esc(besked) + '</p>' : '') +
      '<label class="val"><input type="checkbox" id="lasupp"' + (framsteg.data.lasUppAllt ? ' checked' : '') + '> Lås upp alla nivåer direkt</label>' +
      '<h4>Flytta framstegen mellan datorer</h4><p class="svag">Framstegen sparas i webbläsaren på den här datorn. Exportera till en fil och importera den på den andra datorn.</p>' +
      '<div class="knapprad"><button type="button" class="knapp" data-atg="exportera">⬇ Exportera till fil</button>' +
      '<label class="knapp">⬆ Importera från fil<input type="file" id="importfil" accept=".json,application/json" hidden></label></div>' +
      '<h4>Börja om</h4><div class="knapprad"><button type="button" class="knapp fara" data-atg="nollstall">Radera alla framsteg</button></div>' +
      '<div class="knapprad"><button type="button" class="knapp primar" data-atg="stangmodal">Klar</button></div>';
    visaModal(h);
  }

  function exportera() {
    var text = JSON.stringify(framsteg.data, null, 2);
    var lank = document.createElement('a');
    lank.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    lank.download = 'helpdesk-framsteg.json';
    document.body.appendChild(lank);
    lank.click();
    document.body.removeChild(lank);
  }

  function importera(fil) {
    var lasare = new FileReader();
    lasare.onload = function () {
      try {
        var d = JSON.parse(lasare.result);
        if (!d || typeof d.arenden !== 'object') throw new Error('fel format');
        // Ta med allt (även XP, märken och statistik) och fyll på det som saknas.
        d.kunskapsbas = Array.isArray(d.kunskapsbas) ? d.kunskapsbas : [];
        d.lasUppAllt = !!d.lasUppAllt;
        framsteg.data = SIM.fyllPaFramsteg(d);
        framsteg.spara();
        visaStart();
        visaInstallningar('Framstegen är importerade.');
      } catch (e) {
        visaInstallningar('Filen gick inte att läsa. Är det rätt fil (helpdesk-framsteg.json)?');
      }
    };
    lasare.readAsText(fil);
  }

  // ============================================================
  //  Lyssnare: här fångas alla klick och tangenttryck.
  // ============================================================
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-arende],[data-atg],[data-flik],[data-verktyg],[data-gor],[data-titta],[data-ui],[data-fraga],[data-url],[data-sv],[data-kmd],[data-admin],[data-ui-admin],[data-kund],[data-lage]') : null;
    if (!el || el.disabled) return;
    var d = function (n) { return el.getAttribute('data-' + n); };

    if (d('arende')) { stangModal(); skift = null; visaArende(d('arende')); return; }
    if (d('lage')) { framsteg.data.lage = d('lage'); framsteg.spara(); visaStart(); return; }
    if (d('admin')) { oppnaAdmin(d('admin')); return; }
    if (d('ui-admin')) { var pa = d('ui-admin').split('='); ui[pa[0]] = pa[1]; ui.adminMedd = null; ritaAdminYta(); return; }
    if (d('kund')) { var kv = d('kund').split(':'); svaraKund(kv[0], Number(kv[1])); return; }
    if (d('flik')) { bytFlik(d('flik')); return; }
    if (d('verktyg')) { oppnaVerktyg(d('verktyg')); return; }
    if (d('url')) { surfa(d('url')); return; }
    if (d('kmd')) { bytFlik('terminal'); korITerminalen(d('kmd')); return; }
    if (d('sv') !== null) { var m = ui.chatt[Number(d('sv'))]; m.visaSv = !m.visaSv; ritaChatt(); return; }
    if (d('ui')) { var par = d('ui').split('='); ui.verktygUi[par[0]] = par[1]; ui.verktygMedd = null; ritaVerktyg(); return; }
    if (d('titta')) {
      var text = spel.titta(d('titta'));
      ui.fysiskLogg.unshift({ typ: 'sett', text: text });
      ritaFysisk(); ritaMetod();
      return;
    }
    if (d('gor')) {
      var arg = d('arg') !== null ? JSON.parse(d('arg')) : undefined;
      if (d('formular')) arg = lasFormular(d('formular'));
      // data-falt-arg: skicka bara ETT fält ur formuläret, inte hela.
      if (d('formular') && d('falt-arg')) arg = arg[d('falt-arg')];
      gorAtgard(d('gor'), arg);
      return;
    }
    if (d('fraga')) {
      var f = spel.fraga(d('fraga'));
      ui.chatt.push({ fran: 'jag', text: f.fraga });
      ui.chatt.push({ fran: 'anv', text: f.svar, sv: f.sv });
      ritaChatt(); ritaMetod();
      return;
    }
    switch (d('atg')) {
      case 'testa': testa(); break;
      case 'ledtrad': taLedtrad(); break;
      case 'logg': visaLogg(); break;
      case 'eskalera': fragaEskalera(); break;
      case 'eskaleraja': eskalera(); break;
      case 'stang': stangArende(); break;
      case 'geupp':
        visaModal('<h3>Ge upp?</h3><p>Du får se förklaringen och ett sätt att lösa ärendet. Det räknas inte som löst, men du kan göra om det direkt.</p>' +
          '<div class="knapprad"><button type="button" class="knapp primar" data-atg="geuppja">Visa lösningen</button><button type="button" class="knapp" data-atg="stangmodal">Fortsätt försöka</button></div>');
        break;
      case 'geuppja': stangArende(); break;
      case 'lamna':
        if (spel.arende.fri || !spel.logg.length) visaStart();
        else visaModal('<h3>Lämna ärendet?</h3><p>Det du gjort i ärendet sparas inte. Du kan börja om det när du vill.' + (skift ? (skift.typ === 'dag' ? ' Servicedesk-dagen avbryts också.' : ' Jourpasset avbryts också.') : '') + '</p>' +
          '<div class="knapprad"><button type="button" class="knapp primar" data-atg="tillstart">Lämna</button><button type="button" class="knapp" data-atg="stangmodal">Stanna kvar</button></div>');
        break;
      case 'tillstart': stangModal(); visaStart(); break;
      case 'skift': stangModal(); startaSkift(); break;
      case 'dag': stangModal(); startaDag(); break;
      case 'dcstor': vaxlaDcStor(); break;
      case 'skiftnasta': nastaISkift(); break;
      case 'skiftklar': visaSkiftRapport(); break;
      case 'statistik': visaStatistik(); break;
      case 'stangmodal': stangModal(); break;
      case 'hjalp': visaHjalp(); break;
      case 'kunskap': visaKunskap(); break;
      case 'installningar': visaInstallningar(); break;
      case 'exportera': exportera(); break;
      case 'nollstall':
        if (el.getAttribute('data-saker') === '1') {
          framsteg.data = SIM.fyllPaFramsteg({ arenden: {}, kunskapsbas: [], lasUppAllt: false });
          framsteg.spara(); visaStart(); visaInstallningar('Alla framsteg är raderade.');
        } else { el.setAttribute('data-saker', '1'); el.textContent = 'Klicka en gång till för att radera allt'; }
        break;
    }
  });

  // Ändringar i väljare, kryssrutor och textfält.
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.getAttribute('data-teori')) { spel.sattTeori(el.getAttribute('data-teori')); ritaMetod(); }
    else if (el.getAttribute('data-forebygg') !== null) { spel.valjForebygg(Number(el.getAttribute('data-forebygg'))); ritaMetod(); }
    else if (el.getAttribute('data-andra') === 'tjanst.starttyp') gorAtgard('tjanst.starttyp', { id: el.getAttribute('data-id'), typ: el.value });
    else if (el.id === 'lasupp') { framsteg.data.lasUppAllt = el.checked; framsteg.spara(); visaStart(); visaInstallningar(); }
    else if (el.id === 'importfil' && el.files && el.files[0]) importera(el.files[0]);
  });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'anteckning' && ui) ui.anteckning = e.target.value;
  });
  document.addEventListener('submit', function (e) {
    if (e.target.getAttribute('data-webbform')) {
      e.preventDefault();
      surfa(document.getElementById('webb-url').value);
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (document.getElementById('modal')) stangModal();
      else if (document.querySelector('.arbetsplats.dcstor')) vaxlaDcStor(false);
      else if (ui && ui.skriver) ui.skriver.hoppa();
    }
    // Ctrl+C eller Enter medan ping skriver: hoppa fram till slutet.
    if (ui && ui.skriver && (e.key === 'Enter' || (e.ctrlKey && e.key === 'c'))) ui.skriver.hoppa();
  });

  visaStart();
})(window.SIM);
