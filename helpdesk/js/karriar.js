// ============================================================
//  karriar.js  –  lägen, SLA-klocka, XP, märken och jourpass
// ============================================================
//  Den här filen lägger till "spelet runt spelet":
//
//    Lägen      – Lärläge (mycket hjälp), Normal, Provläge (ingen hjälp)
//    SLA        – hur lång tid ett ärende FÅR ta (Service Level
//                 Agreement). Klockan syns uppe till höger.
//    XP         – erfarenhetspoäng som växer för varje ärende
//    Märken     – små utmärkelser (badges) för olika bedrifter
//    Statistik  – hur bra du är på vart och ett av de sex stegen
//    Jourpass   – fem ärenden i rad, som en riktig arbetsdag
//
//  Metodpoängen (max 100) räknas fortfarande i spel.js. Här
//  läggs bara lägets regler och SLA:n på efteråt.
// ============================================================

(function (SIM) {
  'use strict';

  // ----------------------------------------------------------
  //  Lägen
  // ----------------------------------------------------------
  SIM.LAGEN = {
    lar: {
      id: 'lar', namn: 'Lärläge', ikon: '🎓',
      kort: 'För att lära dig. Viktiga frågor är märkta med ★, en coach tipsar om nästa steg och ledtrådar kostar bara 2 p. SLA-klockan räknas inte.',
      ledtradKostnad: 2, felTestKostnad: 3, ledtradar: true, markeraViktiga: true, coach: true, slaRaknas: false, xp: 0.75
    },
    normal: {
      id: 'normal', namn: 'Normal', ikon: '🛠',
      kort: 'Som en vanlig arbetsdag. Ledtrådar kostar 4 p. Drar du över SLA-tiden blir kunden mindre nöjd.',
      ledtradKostnad: 4, felTestKostnad: 3, ledtradar: true, markeraViktiga: false, coach: false, slaRaknas: true, xp: 1
    },
    prov: {
      id: 'prov', namn: 'Provläge', ikon: '📝',
      kort: 'Som på provet. Inga ledtrådar, ett misslyckat test kostar 6 p och över SLA-tiden tappar du 1 p per 20 sekunder (högst 15 p). Ger 50 % mer XP.',
      ledtradKostnad: 4, felTestKostnad: 6, ledtradar: false, markeraViktiga: false, coach: false, slaRaknas: true, slaAvdrag: true, xp: 1.5
    }
  };
  SIM.LAGESORDNING = ['lar', 'normal', 'prov'];

  // SLA-tid i sekunder per nivå. Svårare ärenden får ta längre tid.
  SIM.SLA = { 1: 300, 2: 420, 3: 540, 4: 660, 5: 780 };
  SIM.slaFor = function (arende) { return SIM.SLA[arende.niva] || 600; };

  // Gör om sekunder till "4:05".
  SIM.tidText = function (sek) {
    sek = Math.max(0, Math.round(sek));
    var m = Math.floor(sek / 60); var s = sek % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  };

  var P = SIM.Spel.prototype;

  // Hur många sekunder har ärendet pågått? (Självtestet kan sätta
  // spel.tidSek själv, så att testerna inte beror på klockan.)
  P.sekunder = function () {
    if (typeof this.tidSek === 'number') return this.tidSek;
    return (Date.now() - this.startTid) / 1000;
  };

  // ----------------------------------------------------------
  //  raknaPoang: lägg på SLA, kundnöjdhet och XP på resultatet.
  // ----------------------------------------------------------
  var gammalRakna = P.raknaPoang;
  P.raknaPoang = function (anteckning) {
    var r = gammalRakna.call(this, anteckning);
    var lage = SIM.LAGEN[this.lage] || SIM.LAGEN.normal;
    var a = this.arende;
    r.lage = lage.id;
    r.tidSek = Math.round(this.sekunder());
    r.sla = SIM.slaFor(a);
    r.overSla = !a.fri && lage.slaRaknas && r.tidSek > r.sla;

    // Provläge: avdrag när man drar över tiden.
    if (r.overSla && lage.slaAvdrag) {
      var avdrag = Math.min(15, Math.ceil((r.tidSek - r.sla) / 20));
      r.avdrag.push({ text: 'Över SLA-tiden med ' + SIM.tidText(r.tidSek - r.sla), poang: avdrag });
      r.total = Math.max(0, r.total - avdrag);
      r.stjarnor = !r.lost ? 0 : r.total >= 90 ? 3 : r.total >= 70 ? 2 : 1;
    }
    // Kunden märker när det drar ut på tiden (bara en gång).
    if (r.overSla && this.kund && !this.kund.slaNoterad) {
      this.kund.slaNoterad = true;
      SIM.andraNojdhet(this, -15, '✗ Ärendet tog längre tid än SLA:n (' + SIM.tidText(r.sla) + ').');
    }
    r.kund = this.kundResultat ? this.kundResultat() : null;

    // XP: metodpoäng + en bonus för nöjd kund, gånger nivå och läge.
    var bas = r.lost ? r.total + Math.round((r.kund ? r.kund.nojdhet : 50) / 4) : 5;
    var nivaFaktor = 1 + 0.25 * ((a.niva || 1) - 1);
    r.xp = Math.round(bas * nivaFaktor * lage.xp);
    return r;
  };

  // ----------------------------------------------------------
  //  Coachen i Lärläge: ett tips om vad som är nästa steg.
  // ----------------------------------------------------------
  SIM.coachText = function (spel) {
    var a = spel.arende;
    if (a.fri) return '';
    var viktiga = a.fragor.filter(function (f) { return f.viktig; });
    var kvar = viktiga.filter(function (f) { return !spel.stallda[f.id]; });
    var forsta = spel.forstaAndring();
    var teoriFore = spel.logg.some(function (r) { return r.typ === 'teori' && (forsta < 0 || r.nr < forsta); });
    var lost = a.arLost(spel.varld, spel.pc);
    if (forsta >= 0 && !teoriFore) return 'Du har redan ändrat något utan att välja teori. Nästa gång: välj teori (steg 2) innan du skruvar.';
    if (kvar.length && forsta < 0) return 'Steg 1, Identify the problem: fråga användaren. ' + (kvar.length === 1 ? 'En ★-fråga är kvar.' : kvar.length + ' ★-frågor är kvar.');
    if (!spel.teori) return 'Steg 2, Establish a theory: välj den orsak du tror mest på. Det är okej att byta senare.';
    if (!spel.harBevis(-1)) return 'Steg 3, Test the theory: undersök med terminalen, ett verktyg eller fysisk kontroll innan du ändrar något.';
    if (!lost && !(a.eskaleraRatt && spel.eskalerad)) return a.eskaleraRatt
      ? 'Steg 4: ligger felet utanför kontoret? Då är planen att eskalera.'
      : 'Steg 4, Establish a plan and implement: gör ändringen som borde laga felet. Stämde inte teorin? Byt teori och undersök igen.';
    if (!spel.verifierad && !(a.eskaleraRatt && spel.eskalerad)) return 'Steg 5, Verify: be användaren testa, så att ni vet att det fungerar.';
    if (spel.forebygg === null) return 'Steg 5 forts.: välj en förebyggande åtgärd, så att felet inte kommer tillbaka.';
    return 'Steg 6, Document: skriv orsak, åtgärd och resultat (minst 30 tecken) och stäng ärendet.';
  };

  // Tips för det steg man är svagast på (visas på startsidan).
  SIM.STEGTIPS = {
    1: 'Ställ frågorna INNAN du ändrar något. Fråga vad som har ändrats och om fler har samma problem.',
    2: 'Välj teori innan du åtgärdar. Byter du teori när bevisen säger emot får du fortfarande bra poäng.',
    3: 'Undersök först: ipconfig, ping, ett verktyg eller fysisk kontroll. Titta först, skruva sen.',
    4: 'Laga grundorsaken, inte bara symptomet. Fråga dig: kommer felet tillbaka i morgon?',
    5: 'Glöm inte att be användaren testa, och välj en förebyggande åtgärd.',
    6: 'Skriv minst en mening om orsak, åtgärd och resultat. Nästa tekniker tackar dig.'
  };

  // ----------------------------------------------------------
  //  Framsteg: fler saker sparas i version 2.
  // ----------------------------------------------------------
  // Fyll på nya fält i gamla sparfiler (anropas från spel.js).
  SIM.fyllPaFramsteg = function (d) {
    if (typeof d.xp !== 'number') d.xp = 0;
    if (!d.marken || typeof d.marken !== 'object') d.marken = {};
    if (!SIM.LAGEN[d.lage]) d.lage = 'normal';
    if (!Array.isArray(d.historik)) d.historik = [];
    if (!Array.isArray(d.skiften)) d.skiften = [];
    if (!d.statistik || !d.statistik.steg) {
      d.statistik = { antal: 0, steg: {} };
      for (var i = 1; i <= 6; i++) d.statistik.steg[i] = { poang: 0, max: 0 };
    }
    return d;
  };

  var F = SIM.Framsteg.prototype;
  var gammalRegistrera = F.registrera;
  F.registrera = function (arende, resultat, anteckning) {
    var d = SIM.fyllPaFramsteg(this.data);
    var tidigareLost = !!(d.arenden[arende.id] && d.arenden[arende.id].lost);
    var nivaFore = this.niva().nr;
    gammalRegistrera.call(this, arende, resultat, anteckning); // sparar bästa poäng och stjärnor
    var a = d.arenden[arende.id];

    // XP: ett ärende man redan löst ger halva XP:n (så att nya ärenden lönar sig mer).
    var xp = resultat.xp || 0;
    if (tidigareLost) xp = Math.round(xp / 2);
    resultat.fickXp = xp;
    d.xp += xp;

    if (resultat.lost) {
      if (resultat.kund && (a.bastaNojdhet === undefined || resultat.kund.nojdhet > a.bastaNojdhet)) a.bastaNojdhet = resultat.kund.nojdhet;
      if (resultat.lage === 'prov' && (a.provBasta === undefined || resultat.total > a.provBasta)) a.provBasta = resultat.total;
      if (typeof resultat.tidSek === 'number' && (a.snabbast === undefined || resultat.tidSek < a.snabbast)) a.snabbast = resultat.tidSek;
    }
    // Statistik per steg (bara riktiga ärenden).
    if (!arende.fri && resultat.delar) {
      d.statistik.antal++;
      resultat.delar.forEach(function (del) {
        var s = d.statistik.steg[del.nr];
        s.poang += del.poang; s.max += del.max;
      });
    }
    d.historik.unshift({ id: arende.id, datum: new Date().toISOString().slice(0, 10), total: resultat.total, lost: !!resultat.lost,
      lage: resultat.lage || 'normal', tid: resultat.tidSek || 0, nojdhet: resultat.kund ? resultat.kund.nojdhet : null });
    d.historik = d.historik.slice(0, 60);

    resultat.nyNiva = this.niva().nr > nivaFore;
    resultat.nyaMarken = this.kollaMarken(resultat);
    this.spara();
  };

  // Spara ett avslutat jourpass.
  F.registreraSkift = function (skift) {
    var d = SIM.fyllPaFramsteg(this.data);
    var losta = skift.resultat.filter(function (r) { return r.lost; });
    var snitt = skift.resultat.length ? Math.round(skift.resultat.reduce(function (s, r) { return s + r.total; }, 0) / skift.resultat.length) : 0;
    var bonus = losta.length === skift.resultat.length && skift.resultat.length ? 50 : 0;
    d.xp += bonus;
    d.skiften.unshift({ datum: new Date().toISOString().slice(0, 10), antal: skift.resultat.length, losta: losta.length, snitt: snitt, lage: skift.lage, typ: skift.typ || 'jour' });
    d.skiften = d.skiften.slice(0, 30);
    var nya = this.kollaMarken({ skift: true });
    this.spara();
    return { snitt: snitt, losta: losta.length, bonus: bonus, nyaMarken: nya };
  };

  // XP-nivåer ("rang") – rent för skojs skull, låser inget.
  SIM.XPRANG = [
    { xp: 0, namn: 'Nyanställd' }, { xp: 500, namn: 'Kaffekokare' }, { xp: 1500, namn: 'Nätverksnisse' },
    { xp: 3000, namn: 'Felsökare' }, { xp: 5000, namn: 'Supporthjälte' }, { xp: 8000, namn: 'Serverviskare' },
    { xp: 12000, namn: 'Helpdesk-legend' }
  ];
  F.xpRang = function () {
    var xp = SIM.fyllPaFramsteg(this.data).xp;
    var nu = SIM.XPRANG[0]; var nasta = null;
    SIM.XPRANG.forEach(function (r, i) { if (xp >= r.xp) { nu = r; nasta = SIM.XPRANG[i + 1] || null; } });
    return { xp: xp, namn: nu.namn, fran: nu.xp, till: nasta ? nasta.xp : null, nastaNamn: nasta ? nasta.namn : null };
  };

  // Medel per steg i procent. Ger null för steg utan data.
  F.stegProcent = function () {
    var s = SIM.fyllPaFramsteg(this.data).statistik.steg;
    var ut = {};
    for (var i = 1; i <= 6; i++) ut[i] = s[i].max ? Math.round(s[i].poang / s[i].max * 100) : null;
    return ut;
  };
  F.svagasteSteg = function () {
    var p = this.stegProcent(); var min = null;
    for (var i = 1; i <= 6; i++) if (p[i] !== null && (min === null || p[i] < p[min])) min = i;
    return min;
  };

  // ----------------------------------------------------------
  //  Märken (badges)
  // ----------------------------------------------------------
  function riktiga() { return SIM.ARENDEN.filter(function (a) { return !a.fri; }); }
  function lost(d, a) { return d.arenden[a.id] && d.arenden[a.id].lost; }

  SIM.MARKEN = [
    { id: 'forsta', ikon: '🎫', namn: 'Första ärendet', text: 'Lös ett ärende.',
      klar: function (d) { return riktiga().some(function (a) { return lost(d, a); }); } },
    { id: 'tio', ikon: '🔟', namn: 'Tio i kön', text: 'Lös tio olika ärenden.',
      klar: function (d) { return riktiga().filter(function (a) { return lost(d, a); }).length >= 10; } },
    { id: 'perfekt', ikon: '💯', namn: 'Perfekt metod', text: 'Få 100 poäng på ett ärende.',
      klar: function (d) { return riktiga().some(function (a) { return d.arenden[a.id] && d.arenden[a.id].basta >= 100; }); } },
    { id: 'stjarnor', ikon: '⭐', namn: 'Stjärnregn', text: 'Få tre stjärnor på tio ärenden.',
      klar: function (d) { return riktiga().filter(function (a) { return d.arenden[a.id] && d.arenden[a.id].stjarnor >= 3; }).length >= 10; } },
    { id: 'prov', ikon: '📝', namn: 'Provklar', text: 'Få minst 90 poäng i Provläge.',
      klar: function (d) { return riktiga().some(function (a) { return d.arenden[a.id] && d.arenden[a.id].provBasta >= 90; }); } },
    { id: 'kund', ikon: '😄', namn: 'Kundens favorit', text: 'Få minst 95 % kundnöjdhet.',
      klar: function (d) { return riktiga().some(function (a) { return d.arenden[a.id] && d.arenden[a.id].bastaNojdhet >= 95; }); } },
    { id: 'snabb', ikon: '⚡', namn: 'Snabb hand', text: 'Lös ett ärende på halva SLA-tiden.',
      klar: function (d) { return riktiga().some(function (a) { var x = d.arenden[a.id]; return x && x.lost && x.snabbast !== undefined && x.snabbast <= SIM.slaFor(a) / 2; }); } },
    { id: 'skift', ikon: '🌙', namn: 'Första jourpasset', text: 'Gör klart ett jourpass.',
      klar: function (d) { return d.skiften.length > 0; } },
    { id: 'skift90', ikon: '🏆', namn: 'Toppenpass', text: 'Snitt på minst 90 p på ett helt jourpass.',
      klar: function (d) { return d.skiften.some(function (s) { return s.antal >= 5 && s.snitt >= 90; }); } },
    { id: 'dag', ikon: '☀️', namn: 'Hel arbetsdag', text: 'Gör klart en hel servicedesk-dag.',
      klar: function (d) { return d.skiften.some(function (s) { return s.typ === 'dag'; }); } },
    { id: 'domanvakt', ikon: '🗄', namn: 'Domänvakt', text: 'Lös alla ärenden som görs i Active Directory (DC01).',
      klar: function (d) { var ad = riktiga().filter(function (a) { return a.ad; }); return ad.length > 0 && ad.every(function (a) { return lost(d, a); }); } },
    { id: 'dansk', ikon: '🇩🇰', namn: 'Hej, Danmark', text: 'Lös alla ärenden som kommer på danska.',
      klar: function (d) { var dk = riktiga().filter(function (a) { return a.oversattning; }); return dk.length > 0 && dk.every(function (a) { return lost(d, a); }); } },
    { id: 'allround', ikon: '🧭', namn: 'Allround', text: 'Lös minst ett ärende i varje område.',
      klar: function (d) {
        var omr = {}; riktiga().forEach(function (a) { omr[a.omrade] = omr[a.omrade] || lost(d, a); });
        return Object.keys(omr).every(function (k) { return omr[k]; });
      } },
    { id: 'sakerhet', ikon: '🛡', namn: 'Säkerhetsvakt', text: 'Lös alla säkerhetsärenden.',
      klar: function (d) { return riktiga().filter(function (a) { return a.omrade === 'Säkerhet'; }).every(function (a) { return lost(d, a); }); } },
    { id: 'alla', ikon: '🏢', namn: 'Hela kontoret', text: 'Lös alla ärenden.',
      klar: function (d) { return riktiga().every(function (a) { return lost(d, a); }); } }
  ];

  // Ger de märken som blev klara just nu.
  F.kollaMarken = function () {
    var d = SIM.fyllPaFramsteg(this.data);
    var nya = [];
    SIM.MARKEN.forEach(function (m) {
      if (!d.marken[m.id] && m.klar(d)) { d.marken[m.id] = new Date().toISOString().slice(0, 10); nya.push(m); }
    });
    return nya;
  };

  // ----------------------------------------------------------
  //  Jourpass: fem ärenden i rad bland de upplåsta.
  //  Olösta ärenden kommer först, resten slumpas.
  // ----------------------------------------------------------
  SIM.valjSkift = function (framsteg, antal, slump) {
    slump = slump || Math.random;
    var upplasta = riktiga().filter(function (a) { return framsteg.arUpplast(a); });
    function blanda(lista) {
      lista = lista.slice();
      for (var i = lista.length - 1; i > 0; i--) { var j = Math.floor(slump() * (i + 1)); var t = lista[i]; lista[i] = lista[j]; lista[j] = t; }
      return lista;
    }
    var olosta = blanda(upplasta.filter(function (a) { return !lost(framsteg.data, a); }));
    var losta = blanda(upplasta.filter(function (a) { return lost(framsteg.data, a); }));
    return olosta.concat(losta).slice(0, antal || 5).map(function (a) { return a.id; });
  };
})(window.SIM);
