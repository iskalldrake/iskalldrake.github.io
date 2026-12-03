// ============================================================
//  ad-koppling.js  –  kopplingen till AD-labbet (projekt 31)
// ============================================================
//  En del ärenden på en servicedesk löses inte på användarens
//  dator utan i Active Directory: låsta konton, lösenord, grupper,
//  nya anställda. Sådana ärenden har en egen flik, "🗄 DC01",
//  som visar AD-labbet i en ruta (en iframe).
//
//  Så hänger det ihop:
//
//    Helpdesken (den här sidan)          AD-labbet (i rutan)
//    ----------------------------        ----------------------------
//    samtalet, frågorna, teorin,         ADUC, filservern, GPO,
//    de sex stegen och poängen           PowerShell
//                    <---- postMessage ----
//                    "Låste upp Fatima Ali", klart: true
//
//  AD-labbet skickar ett meddelande varje gång du ändrar något
//  eller öppnar en dialogruta. Helpdesken skriver in det i
//  ärendets logg (spel.logg), precis som ett kommando i
//  terminalen. Ärendet är löst när AD-labbet säger klart: true.
//
//  AD-labbet ska ligga bredvid den här mappen:
//      claude-ovningar/projekt/21-helpdesk-simulator/
//      claude-ovningar/projekt/31-ad-labbet/
// ============================================================

(function (SIM) {
  'use strict';

  // Var AD-labbet ligger, räknat från index.html. ".." betyder "mappen ovanför".
  SIM.AD_SOKVAG = '../ad-labbet/index.html';

  // Adressen till rutan för ett ärende, t.ex. ../ad-labbet/index.html#/servicedesk/sd-last
  SIM.adAdress = function (arende) { return SIM.AD_SOKVAG + '#/servicedesk/' + arende.ad; };

  var P = SIM.Spel.prototype;

  // ----------------------------------------------------------
  //  Ta emot ett meddelande från AD-labbet.
  // ----------------------------------------------------------
  //  medd = { id, rader: [{ andrar, text }], status: { klart, krav, misstag } }
  //  Status sparas FÖRST, så att kollaLost() (som körs när vi loggar)
  //  ser att felet är borta i rätt ögonblick.
  P.taEmotAd = function (medd) {
    if (!medd || !this.arende.ad || medd.id !== this.arende.ad) return;
    this.varld.ad = medd.status || { klart: false, krav: [], misstag: [] };
    var self = this;
    (medd.rader || []).forEach(function (r) {
      if (r.andrar) self.logga('ad', 'DC01: ' + r.text, { andrar: true, tagg: 'ad:andring' });
      else self.logga('titta', 'DC01: ' + r.text, { tagg: 'ad:titta' });
    });
    this.kollaLost();
  };

  // ----------------------------------------------------------
  //  Facit i självtestet: kör AD-labbets motor här i stället
  //  för i rutan. Då testas samma kod som rutan använder.
  //  Kräver att test.html laddar AD-labbets filer (det gör den).
  // ----------------------------------------------------------
  P.adLokal = function () {
    var AD = window.AD;
    if (!AD || !AD.hittaServicedesk) throw new Error('AD-labbet hittades inte. Det ska ligga i ../ad-labbet/');
    if (!this.adVarld) {
      var scen = AD.hittaServicedesk(this.arende.ad);
      if (!scen) throw new Error('AD-labbet saknar ärendet ' + this.arende.ad);
      this.adVarld = { k: AD.startaUppdrag(scen), scen: scen, skickat: 0 };
    }
    return this.adVarld;
  };
  P.adSteg = function (steg) {
    var L = this.adLokal();
    if (steg.adGor) steg.adGor(L.k, window.AD);
    var medd = window.AD.servicedeskMeddelande(L.scen, L.k, L.skickat, steg.adTitta ? [steg.adTitta] : []);
    L.skickat = L.k.logg.length;
    this.taEmotAd(medd);
    return medd;
  };
  // Facit-steg som rör AD: { adTitta: 'text' } eller { adGor: function (k, AD) {...} }
  var vanligtSteg = P.korSteg;
  P.korSteg = function (steg) {
    if (steg.adTitta || steg.adGor) return this.adSteg(steg);
    return vanligtSteg.call(this, steg);
  };

  // ----------------------------------------------------------
  //  Gör ett AD-ärende komplett: fyller i det som är lika för alla.
  // ----------------------------------------------------------
  //  Ett AD-ärende har ingen dator att felsöka. Därför:
  //    person  vem som hör av sig (personen finns i AD, inte bland datorerna)
  //    pc      en dator som bara behövs för att motorn ska fungera
  //    forbered  gör inget på datorn, felet ligger i AD
  //    arLost  löst när AD-labbet säger klart
  //    bevis   att titta i AD (Properties, Get-ADUser ...) räknas som steg 3
  //    bedom   misstag i AD (t.ex. göra någon till admin) ger avdrag
  SIM.adArende = function (a) {
    a.omrade = a.omrade || 'Active Directory';
    a.pc = a.pc || 'PC-ANNA';
    a.bevis = a.bevis || ['ad:titta'];
    // Inget är trasigt på kontorets datorer. Felet finns i AD (servicedesk.js).
    // varld.ad fylls i av meddelandena från AD-labbet.
    a.forbered = a.forbered || function (v) { v.ad = { klart: false, krav: [], misstag: [] }; };
    a.arLost = a.arLost || function (v) { return !!(v.ad && v.ad.klart); };
    a.bedom = function (spel) {
      var m = (spel.varld.ad && spel.varld.ad.misstag) || [];
      return m.map(function (x) { return { text: 'I AD: ' + x.text, poang: Math.min(25, x.avdrag) }; });
    };
    return a;
  };

  // ----------------------------------------------------------
  //  Servicedesk-dagen: en arbetsdag 08:00–17:00
  // ----------------------------------------------------------
  //  Alla AD-ärenden (i slumpad ordning) blandas med några vanliga
  //  ärenden. Det är så en riktig dag ser ut: mycket konton och
  //  behörigheter, och däremellan skrivare och nätverk.
  //  AD-ärendena kräver inga upplåsta nivåer i det här läget.
  SIM.DAG_VANLIGA = 3;
  SIM.valjDag = function (framsteg, slump) {
    slump = slump || Math.random;
    function blanda(lista) {
      lista = lista.slice();
      for (var i = lista.length - 1; i > 0; i--) { var j = Math.floor(slump() * (i + 1)); var t = lista[i]; lista[i] = lista[j]; lista[j] = t; }
      return lista;
    }
    var ad = blanda(SIM.ARENDEN.filter(function (a) { return a.ad; }));
    var vanliga = blanda(SIM.ARENDEN.filter(function (a) { return !a.ad && !a.fri && framsteg.arUpplast(a); })).slice(0, SIM.DAG_VANLIGA);
    // Lägg in ett vanligt ärende efter ungefär vartannat AD-ärende.
    var lista = [];
    ad.forEach(function (a, i) {
      lista.push(a.id);
      if (i % 2 === 1 && vanliga.length) lista.push(vanliga.shift().id);
    });
    vanliga.forEach(function (a) { lista.push(a.id); });
    return lista;
  };

  // Klockan på dagen: varje ärende "tar" så lång tid som SLA:n säger,
  // fast minst 20 minuter (samtal, dokumentation, kaffe).
  SIM.dagKlocka = function (minuter) {
    var t = 8 * 60 + Math.round(minuter);
    var h = Math.floor(t / 60), m = t % 60;
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  };
})(window.SIM);
