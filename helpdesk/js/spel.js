// ============================================================
//  spel.js  –  ett pågående ärende och poängräkningen
// ============================================================
//  SIM.Spel håller reda på allt som händer medan du jobbar med
//  ett ärende: vilka frågor du ställt, vilken teori du valt,
//  vad du undersökt och vad du ändrat. Allt skrivs i en logg.
//
//  När ärendet stängs går raknaPoang() igenom loggen och ger
//  poäng för de sex stegen i CompTIA:s felsökningsmetod:
//
//    1. Identify the problem              (15 p)
//    2. Establish a theory                (20 p)
//    3. Test the theory                   (15 p)
//    4. Establish a plan and implement    (25 p)
//    5. Verify and prevent                (15 p)
//    6. Document                          (10 p)
//
//  Minnesregel: "I Enjoy Tacos Every Visit Downtown".
// ============================================================

(function (SIM) {
  'use strict';

  SIM.STEG = [
    { nr: 1, en: 'Identify the problem', sv: 'Ta reda på vad problemet är', max: 15 },
    { nr: 2, en: 'Establish a theory of probable cause', sv: 'Bestäm en trolig orsak', max: 20 },
    { nr: 3, en: 'Test the theory to determine the cause', sv: 'Testa om teorin stämmer', max: 15 },
    { nr: 4, en: 'Establish a plan of action and implement the solution', sv: 'Gör en plan och åtgärda', max: 25 },
    { nr: 5, en: 'Verify full system functionality and implement preventive measures', sv: 'Kontrollera att allt fungerar och förebygg', max: 15 },
    { nr: 6, en: 'Document findings, actions, and outcomes', sv: 'Dokumentera', max: 10 }
  ];

  // ----------------------------------------------------------
  //  Spel: skapas när man öppnar ett ärende.
  // ----------------------------------------------------------
  //  lage = 'lar', 'normal' eller 'prov' (se karriar.js).
  SIM.Spel = function (arende, lage) {
    this.arende = arende;
    this.lage = lage || 'normal';
    this.varld = SIM.skapaVarld(); // ett nytt friskt kontor ...
    this.pc = this.varld.pcs[arende.pc];
    arende.forbered(this.varld, this.pc); // ... som ärendet sedan "förstör"
    SIM.tick(this.varld);
    this.session = { varld: this.varld, pc: this.pc, cwd: 'C:\\Users\\' + this.pc.anvandare };

    this.logg = []; // allt som hänt, i ordning
    this.stallda = {}; // vilka frågor som är ställda
    this.teori = null; // vald teori just nu
    this.felTeorier = []; // teorier man valt och sedan bytt bort
    this.teoriVidLosning = null; // vilken teori som gällde när felet försvann
    this.lostVid = -1; // plats i loggen där felet försvann
    this.ledtradar = 0;
    this.felTest = 0; // gånger man bett användaren testa fast felet var kvar
    this.verifierad = false;
    this.forebygg = null; // valt svar på frågan om förebyggande åtgärd
    this.eskalerad = false;
    this.stangd = false;
    this.startTid = Date.now();
    // Kundsamtalet (kund.js) och lägena (karriar.js) hakar på här.
    if (SIM.initKund) SIM.initKund(this);
  };

  var P = SIM.Spel.prototype;

  // Inställningarna för läget man spelar i. Finns inte karriar.js
  // med används vanliga värden.
  function lageFor(spel) {
    return (SIM.LAGEN && SIM.LAGEN[spel.lage]) || { ledtradKostnad: 4, felTestKostnad: 3 };
  }

  // Skriv en rad i loggen.
  P.logga = function (typ, text, extra) {
    var rad = { typ: typ, text: text, andrar: false, tagg: '', nr: this.logg.length };
    for (var n in (extra || {})) rad[n] = extra[n];
    this.logg.push(rad);
    this.kollaLost();
    return rad;
  };

  // Har felet försvunnit? Kom i så fall ihåg när, och vilken teori som gällde då.
  P.kollaLost = function () {
    if (this.lostVid >= 0 || this.arende.fri) return;
    if (this.arende.arLost(this.varld, this.pc)) {
      this.lostVid = this.logg.length - 1;
      this.teoriVidLosning = this.teori;
    }
  };

  // ---- Steg 1: fråga användaren ----
  P.fraga = function (id) {
    var f = this.arende.fragor.filter(function (x) { return x.id === id; })[0];
    if (!f) return null;
    var forsta = !this.stallda[id];
    this.stallda[id] = true;
    if (forsta) this.logga('fraga', 'Frågade användaren: "' + f.fraga + '"', { id: id });
    return f;
  };

  // ---- Steg 2: välj teori ----
  P.sattTeori = function (id) {
    if (this.teori === id) return;
    var t = this.arende.teorier.filter(function (x) { return x.id === id; })[0];
    if (!t) return;
    if (this.teori) {
      var gammal = this.teori;
      var g = this.arende.teorier.filter(function (x) { return x.id === gammal; })[0];
      if (g && !g.ratt && this.felTeorier.indexOf(gammal) === -1) this.felTeorier.push(gammal);
    }
    this.teori = id;
    this.logga('teori', 'Teori: ' + t.text, { id: id });
  };

  // ---- Terminalen ----
  P.kommando = function (rad) {
    var svar = SIM.korKommando(this.session, rad);
    if (svar.blockerad || svar.okant || svar.hjalp || !svar.namn) return svar;
    this.logga('kommando', svar.andrar ? svar.loggtext : 'Körde: ' + rad,
      { andrar: !!svar.andrar, tagg: svar.tagg, rad: rad });
    return svar;
  };

  // ---- Knappar i verktyg och fysisk kontroll ----
  P.gor = function (namn, arg) {
    if (typeof arg === 'function') arg = arg(this.varld, this.pc);
    var svar = SIM.gor(this.varld, this.pc, namn, arg);
    // En åtgärd som misslyckades har inte ändrat något.
    this.logga('atgard', svar.loggtext + (svar.ok ? '' : ' (gick inte)'),
      { andrar: !!svar.ok && !svar.lasbar, tagg: 'gor:' + namn, namn: namn, svar: svar });
    return svar;
  };

  P.titta = function (sak) {
    var f = SIM.titta[sak];
    if (!f) return '';
    var text = f(this.varld, this.pc);
    this.logga('titta', 'Tittade: ' + text, { tagg: 'titta:' + sak });
    return text;
  };

  P.oppna = function (verktyg, namn) {
    this.logga('verktyg', 'Öppnade verktyget ' + (namn || verktyg), { tagg: 'verktyg:' + verktyg });
  };

  P.surfa = function (url) {
    var svar = SIM.surfa(this.varld, this.pc, url);
    this.logga('surf', 'Webbläsaren: ' + url + ' gav ' + (svar.ok ? 'en sida' : svar.kod),
      { tagg: 'surf' + (svar.sida ? ':' + svar.sida : '') });
    return svar;
  };

  // ---- Ledtrådar ----
  P.taLedtrad = function () {
    var l = this.arende.ledtradar;
    if (this.ledtradar >= l.length) return null;
    this.ledtradar++;
    this.logga('ledtrad', 'Tog ledtråd ' + this.ledtradar);
    return l[this.ledtradar - 1];
  };

  // ---- Steg 5: be användaren testa ----
  P.testa = function () {
    if (this.arende.vidTest) this.arende.vidTest(this);
    var lost = this.arende.arLost(this.varld, this.pc);
    var svar;
    if (lost) {
      this.verifierad = true;
      svar = (this.arende.testSvarJa && this.arende.testSvarJa(this)) || this.arende.testSvar.ja;
    } else {
      this.felTest++;
      svar = (this.arende.testSvarExtra && this.arende.testSvarExtra(this)) || this.arende.testSvar.nej;
    }
    this.logga('test', 'Bad användaren testa: ' + (lost ? 'det fungerar' : 'felet är kvar'), { lost: lost });
    return { lost: lost, svar: svar };
  };

  P.valjForebygg = function (i) {
    this.forebygg = i;
    this.logga('forebygg', 'Förebyggande åtgärd: ' + this.arende.forebygg.val[i].text);
  };

  // ---- Lämna över ärendet till någon annan ----
  P.eskalera = function () {
    this.eskalerad = true;
    this.logga('eskalera', 'Eskalerade ärendet');
  };

  // Hjälpare: finns det någon loggrad (före en viss plats) som räknas som bevis?
  P.harBevis = function (fore) {
    var bevis = this.arende.bevis;
    return this.logg.some(function (r) {
      if (fore >= 0 && r.nr >= fore) return false;
      return r.tagg && !r.andrar && bevis.some(function (b) { return r.tagg.indexOf(b) === 0; });
    });
  };

  // Platsen i loggen för den första riktiga ändringen (-1 om ingen).
  P.forstaAndring = function () {
    for (var i = 0; i < this.logg.length; i++) if (this.logg[i].andrar) return i;
    return -1;
  };

  // ----------------------------------------------------------
  //  raknaPoang: gå igenom loggen och sätt poäng på varje steg.
  // ----------------------------------------------------------
  P.raknaPoang = function (anteckning) {
    var a = this.arende;
    var self = this;
    var delar = [];
    var avdrag = [];
    var forsta = this.forstaAndring();
    var ratt = a.teorier.filter(function (t) { return t.ratt; })[0];
    var lost = a.eskaleraRatt ? this.eskalerad : a.arLost(this.varld, this.pc);
    function del(nr, poang, kommentar) {
      var s = SIM.STEG[nr - 1];
      delar.push({ nr: nr, en: s.en, sv: s.sv, max: s.max, poang: Math.max(0, Math.round(poang)), kommentar: kommentar });
    }

    // Steg 1: ställde du de viktiga frågorna innan du började ändra?
    var viktiga = a.fragor.filter(function (f) { return f.viktig; });
    var stalldaITid = viktiga.filter(function (f) {
      var rad = self.logg.filter(function (r) { return r.typ === 'fraga' && r.id === f.id; })[0];
      return rad && (forsta < 0 || rad.nr < forsta);
    }).length;
    if (!viktiga.length) del(1, 15, 'Inga särskilda frågor behövdes här.');
    else if (stalldaITid === viktiga.length) del(1, 15, 'Du ställde alla viktiga frågor innan du började ändra något.');
    else del(1, 15 * stalldaITid / viktiga.length, 'Du ställde ' + stalldaITid + ' av ' + viktiga.length + ' viktiga frågor innan du började ändra. De viktiga var: ' +
      viktiga.map(function (f) { return '"' + f.fraga + '"'; }).join(' '));

    // Steg 2: hade du rätt teori när felet försvann?
    var gallande = this.lostVid >= 0 ? this.teoriVidLosning : this.teori;
    if (a.eskaleraRatt) gallande = this.teori;
    if (gallande === ratt.id) {
      var p2 = Math.max(8, 20 - 4 * this.felTeorier.length);
      del(2, p2, this.felTeorier.length ? 'Rätt teori till slut, efter ' + this.felTeorier.length + ' som inte höll. Att byta teori när bevisen säger emot är helt enligt metoden.' : 'Rätt teori direkt.');
    } else if (this.teori === ratt.id) {
      del(2, 6, 'Du valde rätt teori först efter att felet redan var borta. Teorin ska komma före åtgärden.');
    } else if (!this.teori) {
      del(2, 0, 'Du valde aldrig någon teori. Rätt var: ' + ratt.text);
    } else {
      del(2, 0, 'Din teori stämde inte. Rätt var: ' + ratt.text);
    }

    // Steg 3: undersökte du innan du ändrade?
    if (this.harBevis(forsta)) del(3, 15, 'Du undersökte och samlade bevis innan du ändrade något.');
    else if (this.harBevis(-1)) del(3, 7, 'Du undersökte, men först efter att du börjat ändra saker. Titta först, skruva sen.');
    else del(3, 0, 'Du gjorde ingen undersökning som kunde bekräfta teorin.');

    // Steg 4: blev felet löst?
    if (!lost) del(4, 0, a.eskaleraRatt ? 'Det här felet låg utanför kontoret och skulle ha eskalerats.' : 'Felet är inte löst.');
    else if (a.eskaleraRatt) del(4, 25, 'Rätt beslut: felet ligger hos någon annan, så ärendet ska eskaleras dit.');
    else if (a.grundorsak && !a.grundorsak(this.varld, this.pc)) del(4, 17, 'Symptomet är borta, men grundorsaken är kvar: ' + a.grundorsakText);
    else del(4, 25, 'Felet är löst.');

    // Steg 5: verifiering + förebyggande åtgärd
    var p5 = 0; var k5 = [];
    if (this.verifierad || (a.eskaleraRatt && this.eskalerad)) { p5 += 10; k5.push(a.eskaleraRatt ? 'Du informerade användaren.' : 'Du lät användaren bekräfta att det fungerar.'); }
    else k5.push('Du lät aldrig användaren bekräfta att det fungerar.');
    if (this.forebygg !== null && a.forebygg.val[this.forebygg].ratt) { p5 += 5; k5.push('Bra förebyggande åtgärd.'); }
    else if (this.forebygg !== null) k5.push('Den förebyggande åtgärden var inte den bästa: ' + a.forebygg.val[this.forebygg].varfor);
    else k5.push('Du valde ingen förebyggande åtgärd.');
    del(5, p5, k5.join(' '));

    // Steg 6: dokumentation
    var langd = (anteckning || '').trim().length;
    if (langd >= 30) del(6, 10, 'Ärendet är dokumenterat.');
    else if (langd >= 10) del(6, 5, 'Dokumentationen är väldigt kort. Skriv orsak, åtgärd och resultat, så har nästa tekniker nytta av den.');
    else del(6, 0, 'Du skrev ingen dokumentation.');

    // Avdrag
    var lage = lageFor(this);
    if (this.ledtradar) avdrag.push({ text: this.ledtradar + ' ledtråd(ar)', poang: lage.ledtradKostnad * this.ledtradar });
    if (this.felTest) avdrag.push({ text: 'Bad användaren testa ' + this.felTest + ' gång(er) fast felet var kvar', poang: lage.felTestKostnad * this.felTest });
    if (forsta >= 0) {
      var teoriFore = this.logg.some(function (r) { return r.typ === 'teori' && r.nr < forsta; });
      if (!teoriFore) avdrag.push({ text: 'Du började ändra saker innan du hade valt en teori', poang: 5 });
    }
    if (this.logg.some(function (r) { return r.svar && r.svar.utanEsd; })) {
      avdrag.push({ text: 'Du rörde komponenter inuti datorn utan ESD-armband (statisk elektricitet kan förstöra dem)', poang: 5 });
    }
    if (this.eskalerad && !a.eskaleraRatt) avdrag.push({ text: 'Du eskalerade ett ärende som gick att lösa själv', poang: 10 });
    if (a.bedom) (a.bedom(this) || []).forEach(function (x) { avdrag.push(x); });

    var total = 0;
    delar.forEach(function (d) { total += d.poang; });
    avdrag.forEach(function (x) { total -= x.poang; });
    total = Math.max(0, Math.min(100, total));
    var stjarnor = !lost ? 0 : total >= 90 ? 3 : total >= 70 ? 2 : 1;
    return { delar: delar, avdrag: avdrag, total: total, stjarnor: stjarnor, lost: lost };
  };

  // ----------------------------------------------------------
  //  korSteg: kör ETT steg ur ärendets facit ("losning").
  //  Används av självtestet (test.html) för att kontrollera att
  //  varje ärende verkligen går att lösa.
  // ----------------------------------------------------------
  P.korSteg = function (steg) {
    if (steg.k) return this.kommando(steg.k);
    if (steg.gor) return this.gor(steg.gor, steg.arg);
    if (steg.titta) return this.titta(steg.titta);
    if (steg.oppna) return this.oppna(steg.oppna);
    if (steg.surfa) return this.surfa(steg.surfa);
    if (steg.fraga) return this.fraga(steg.fraga);
    if (steg.eskalera) return this.eskalera();
    return null;
  };

  // Gör om ett steg ur facit till en läsbar text.
  SIM.stegText = function (steg) {
    if (steg.visa) return steg.visa;
    if (steg.k) return 'Terminalen: ' + steg.k;
    if (steg.gor) {
      var a = SIM.atgarder[steg.gor];
      return typeof a.text === 'function' ? a.text(typeof steg.arg === 'function' ? '' : steg.arg, {}) : a.text;
    }
    if (steg.titta) return 'Fysisk kontroll: titta på ' + (SIM.TITTA_NAMN[steg.titta] || steg.titta);
    if (steg.oppna) return 'Öppna verktyget ' + (SIM.VERKTYG_NAMN[steg.oppna] || steg.oppna);
    if (steg.surfa) return 'Webbläsaren: gå till ' + steg.surfa;
    if (steg.fraga) return 'Prata med användaren';
    if (steg.eskalera) return 'Eskalera ärendet';
    return '';
  };

  SIM.VERKTYG_NAMN = {
    aktivitet: 'Aktivitetshanteraren', tjanster: 'Tjänster', enheter: 'Enhetshanteraren', natverk: 'Nätverk',
    lagring: 'Lagring', skrivare: 'Skrivare', tid: 'Datum och tid', sakerhet: 'Windows-säkerhet',
    anvandare: 'Lokala användare', logg: 'Loggboken', anteckningar: 'Anteckningar', webb: 'Webbläsaren',
    bildskarm: 'Bildskärm', sprak: 'Språk och tangentbord', sekretess: 'Sekretess',
    'admin-ad': 'Adminportalen: Active Directory', 'admin-bitlocker': 'Adminportalen: BitLocker-nycklar',
    'admin-m365': 'Adminportalen: Microsoft 365', 'admin-router': 'Adminportalen: routern', 'admin-server': 'Adminportalen: servern FIL01'
  };
  SIM.TITTA_NAMN = {
    'pc.lampor': 'datorns lampor och ljud', 'pc.stromkabel': 'strömkabeln', 'pc.natdel': 'nätdelens brytare',
    'pc.grenuttag': 'grenuttaget', 'pc.natkabel': 'nätverkskabeln', 'pc.skarm': 'skärmen', 'pc.inuti': 'insidan av datorn',
    'skrivare.display': 'skrivarens display', 'skrivare.fack': 'pappersfacket', 'skrivare.kabel': 'skrivarens nätverkskabel',
    'router.lampor': 'routerns lampor',
    'pc.wifi': 'Wi-Fi-ikonen', 'pc.usb': 'USB-portarna', 'pc.projektor': 'projektorn', 'pc.sprakfalt': 'språkfältet vid klockan',
    'pc.headset': 'headsetet', 'pc.boot': 'vad datorn visar när den startar', 'skrivare.utkorg': 'skrivarens utkorg',
    'mobil': 'användarens mobil', 'pc.skrivbord': 'skrivbordet'
  };

  // ============================================================
  //  Framsteg: det som sparas mellan gångerna (i webbläsarens
  //  localStorage). "lagring" skickas in utifrån så att samma kod
  //  går att testa utan webbläsare.
  // ============================================================
  SIM.NIVAER = [
    { nr: 1, namn: 'Praktikant', kravLosta: 0 },
    { nr: 2, namn: 'Supporttekniker', kravLosta: 3 },
    { nr: 3, namn: 'Senior tekniker', kravLosta: 9 },
    { nr: 4, namn: 'Systemtekniker', kravLosta: 17 },
    { nr: 5, namn: 'IT-ansvarig', kravLosta: 26 }
  ];
  var NYCKEL = 'helpdesk-simulator-framsteg-v1';

  SIM.Framsteg = function (lagring) {
    this.lagring = lagring;
    this.data = { arenden: {}, kunskapsbas: [], lasUppAllt: false };
    try {
      var sparat = lagring && lagring.getItem(NYCKEL);
      if (sparat) {
        var d = JSON.parse(sparat);
        if (d && d.arenden) this.data = d;
      }
    } catch (e) { /* trasig eller blockerad lagring: börja om från början */ }
    if (!this.data.kunskapsbas) this.data.kunskapsbas = [];
    // Version 2 sparar mer (XP, märken, statistik). Gamla sparfiler
    // fylls på med de nya fälten, så inget du gjort försvinner.
    if (SIM.fyllPaFramsteg) SIM.fyllPaFramsteg(this.data);
  };
  var F = SIM.Framsteg.prototype;

  F.spara = function () {
    try { if (this.lagring) this.lagring.setItem(NYCKEL, JSON.stringify(this.data)); } catch (e) { /* gick inte att spara */ }
  };

  // Spara resultatet av ett stängt ärende. Bästa poängen behålls.
  F.registrera = function (arende, resultat, anteckning) {
    var a = this.data.arenden[arende.id] || { basta: 0, stjarnor: 0, forsok: 0, lost: false };
    a.forsok++;
    if (resultat.lost) {
      a.lost = true;
      if (resultat.total > a.basta) a.basta = resultat.total;
      if (resultat.stjarnor > a.stjarnor) a.stjarnor = resultat.stjarnor;
    }
    this.data.arenden[arende.id] = a;
    if (resultat.lost && anteckning && anteckning.trim()) {
      this.data.kunskapsbas = this.data.kunskapsbas.filter(function (k) { return k.id !== arende.id; });
      this.data.kunskapsbas.unshift({ id: arende.id, titel: arende.titel, omrade: arende.omrade,
        datum: new Date().toISOString().slice(0, 10), anteckning: anteckning.trim(), poang: resultat.total });
    }
    this.spara();
  };

  F.antalLosta = function () {
    var d = this.data.arenden;
    return Object.keys(d).filter(function (id) { return d[id].lost; }).length;
  };
  F.poangTotalt = function () {
    var d = this.data.arenden; var s = 0;
    Object.keys(d).forEach(function (id) { s += d[id].basta; });
    return s;
  };
  // Vilken nivå har man nått? (den högsta vars krav är uppfyllt)
  F.niva = function () {
    var losta = this.antalLosta();
    var n = SIM.NIVAER[0];
    SIM.NIVAER.forEach(function (x) { if (losta >= x.kravLosta) n = x; });
    return n;
  };
  F.arUpplast = function (arende) {
    return this.data.lasUppAllt || arende.niva <= this.niva().nr;
  };
})(window.SIM);
