/* ============================================================
   motor.js  –  själva nätverket: klocka, kablar och switchar
   ============================================================
   Här finns "världen" som allt annat lever i:

     Nat      nätverket: alla enheter och kablar, och en klocka
     Switch   kopplar ihop datorer och lär sig var de sitter

   Datorer och routrar (allt som har en IP-adress) finns i nod.js.

   SÅ HÄR GÅR TIDEN
   Klockan går i "steg". På ett steg hinner en ram (ett paket på
   kabeln) åka genom EN kabel. Varje gång nat.tick() körs kommer
   alla ramar som är på väg fram, och enheterna som tar emot dem
   får svara. Svaren läggs "i luften" och kommer fram på nästa steg.
   Därför går det att visa paketen ett steg i taget på kartan.

   Motorn vet ingenting om webbsidan. Den går att köra i Node,
   och det är så testerna (sjalvtest.js) fungerar.
   ============================================================ */
(function (rot) {
  'use strict';
  var LABB = rot.LABB = rot.LABB || {};

  var MAC_ALLA = 'FF:FF:FF:FF:FF:FF';     // broadcast: ramen är till alla på kabeln

  /* Hur länge saker väntar, räknat i steg. */
  var TID = {
    arp: 10,          // väntan på ARP-svar, per försök
    arpForsok: 2,
    arpLiv: 240,      // så länge minns en dator en MAC-adress den har lärt sig (ARP-tabellen)
    ping: 60,         // sedan "Request timed out."
    dhcp: 14,         // väntan på svar från DHCP-servern, per försök
    dhcpForsok: 2,
    dns: 40,
    tcp: 50
  };

  /* ---------------- Nätverket ---------------- */

  function Nat() {
    this.tid = 0;            // klockan, i steg
    this.enheter = [];
    this.kablar = [];
    this.iLuften = [];       // ramar som är på väg genom en kabel just nu
    this.timers = [];
    this.logg = [];          // allt som händer, med förklaring (visas i händelselistan)
    this.nastaId = 1;
    this.nastaMac = 1;
    this.tyst = false;       // true = skriv inget i loggen (används när uppdragen kontrolleras)
  }

  Nat.prototype.id = function () { return this.nastaId++; };

  /* Hittar på en MAC-adress. Riktiga nätverkskort får sin från fabriken. */
  Nat.prototype.nyMac = function () {
    var hex = (this.nastaMac++).toString(16).toUpperCase();
    hex = '0000'.slice(hex.length) + hex;
    return '02:AB:00:00:' + hex.slice(0, 2) + ':' + hex.slice(2);
  };

  Nat.prototype.lagg = function (enhet) {
    enhet.nat = this;
    enhet.id = enhet.id || ('e' + this.id());
    this.enheter.push(enhet);
    if (enhet.kopplad) { enhet.kopplad(); }       // låt enheten skapa sina MAC-adresser
    return enhet;
  };

  Nat.prototype.enhet = function (namn) {
    for (var i = 0; i < this.enheter.length; i++) {
      if (this.enheter[i].namn === namn || this.enheter[i].id === namn) { return this.enheter[i]; }
    }
    return null;
  };

  Nat.prototype.taBort = function (enhet) {
    var self = this;
    enhet.portar.forEach(function (port) { if (port.kabel) { self.kopplaUr(port.kabel); } });
    this.enheter = this.enheter.filter(function (e) { return e !== enhet; });
  };

  /* Första lediga porten på en enhet, eller null om alla är upptagna. */
  function ledigPort(enhet) {
    for (var i = 0; i < enhet.portar.length; i++) {
      if (!enhet.portar[i].kabel) { return enhet.portar[i]; }
    }
    return null;
  }

  /* Drar en kabel mellan två enheter. a och b är en enhet (då tas första lediga porten)
     eller en lista [enhet, portnummer]. Ger kabeln, eller null om det inte finns någon ledig port. */
  Nat.prototype.koppla = function (a, b, val) {
    function hitta(x) {
      if (Array.isArray(x)) { return { enhet: x[0], port: x[0].portar[x[1]] }; }
      return { enhet: x, port: ledigPort(x) };
    }
    var sidaA = hitta(a), sidaB = hitta(b);
    if (!sidaA.port || !sidaB.port || sidaA.port.kabel || sidaB.port.kabel || sidaA.enhet === sidaB.enhet) { return null; }
    var kabel = {
      id: 'k' + this.id(), a: sidaA, b: sidaB,
      hel: true,                               // false = kabeln är trasig, ingen länk
      ms: (val && val.ms) || 0.2,              // hur många millisekunder kabeln lägger till (för ping-tiderna)
      tappaVar: (val && val.tappaVar) || 0,    // 3 = var tredje ram försvinner (glappkontakt)
      raknare: 0
    };
    sidaA.port.kabel = kabel;
    sidaB.port.kabel = kabel;
    this.kablar.push(kabel);
    this.lankAndrad(kabel);
    return kabel;
  };

  Nat.prototype.kopplaUr = function (kabel) {
    kabel.a.port.kabel = null;
    kabel.b.port.kabel = null;
    this.kablar = this.kablar.filter(function (k) { return k !== kabel; });
    this.lankAndrad(kabel);
  };

  /* Säger till båda ändarna att länken kom eller försvann (en dator med DHCP ber då om en ny adress). */
  Nat.prototype.lankAndrad = function (kabel) {
    [kabel.a, kabel.b].forEach(function (sida) {
      if (sida.enhet.lankAndrad) { sida.enhet.lankAndrad(sida.port); }
    });
  };

  /* Vem sitter i andra änden av kabeln i den här porten? */
  Nat.prototype.motpart = function (port) {
    if (!port.kabel) { return null; }
    return port.kabel.a.port === port ? port.kabel.b : port.kabel.a;
  };

  /* Lyser länklampan? Det kräver en hel kabel och att enheten i andra änden är på. */
  Nat.prototype.lank = function (port) {
    var andra = this.motpart(port);
    return !!(andra && port.kabel.hel && andra.enhet.pa && port.pa !== false && andra.port.pa !== false);
  };

  /* Skickar en ram ut genom en port. Ger false om det inte finns någon länk. */
  Nat.prototype.skicka = function (enhet, port, ram) {
    if (!enhet.pa || !this.lank(port)) { return false; }
    var kabel = port.kabel;
    var resa = { ram: ram, kabel: kabel, fran: { enhet: enhet, port: port }, till: this.motpart(port), tappad: false };
    if (kabel.tappaVar) {
      kabel.raknare++;
      if (kabel.raknare % kabel.tappaVar === 0) {
        resa.tappad = true;
        this.skriv(enhet, 'Ramen försvann på vägen genom kabeln (dålig kabel eller kontakt).', ram, 'slang');
      }
    }
    this.iLuften.push(resa);
    return true;
  };

  /* Kör "funktion" om ett visst antal steg. Ger ett handtag: handtag.avbryt() stoppar den. */
  Nat.prototype.timer = function (steg, funktion) {
    var t = { vid: this.tid + Math.max(1, steg), funktion: funktion, avbruten: false, nr: this.id() };
    t.avbryt = function () { t.avbruten = true; };
    this.timers.push(t);
    return t;
  };

  /* Ett steg framåt: allt som var i luften kommer fram, sedan körs timers som har gått ut. */
  Nat.prototype.tick = function () {
    this.tid++;
    var framme = this.iLuften;
    this.iLuften = [];
    var i;
    for (i = 0; i < framme.length; i++) {
      var resa = framme[i];
      if (resa.tappad) { continue; }
      resa.ram.ms += resa.kabel.ms;
      if (resa.till.enhet.pa) { resa.till.enhet.ramIn(resa.till.port, resa.ram); }
    }
    var nu = this.tid;
    var klara = this.timers.filter(function (t) { return !t.avbruten && t.vid <= nu; });
    this.timers = this.timers.filter(function (t) { return !t.avbruten && t.vid > nu; });
    klara.sort(function (a, b) { return a.vid - b.vid || a.nr - b.nr; });
    for (i = 0; i < klara.length; i++) {
      if (!klara[i].avbruten) { klara[i].funktion(); }
    }
  };

  /* Händer det något just nu, eller väntar något på att hända? */
  Nat.prototype.upptaget = function () {
    return this.iLuften.length > 0 || this.timers.some(function (t) { return !t.avbruten; });
  };

  /* Ett steg framåt för kartan. Om ingen ram är på väg hoppar vi direkt fram till nästa timer,
     så att man slipper titta på en tom karta medan en dator väntar på svar som aldrig kommer.
     Ger false när det inte finns något mer att göra. */
  Nat.prototype.steg = function () {
    if (!this.upptaget()) { return false; }
    if (this.iLuften.length === 0) {
      var nasta = Infinity;
      this.timers.forEach(function (t) { if (!t.avbruten && t.vid < nasta) { nasta = t.vid; } });
      if (nasta - 1 > this.tid) { this.tid = nasta - 1; }
    }
    this.tick();
    return true;
  };

  /* Kör tills allt har lugnat sig (eller tills villkoret blir sant). Ger antalet steg som kördes. */
  Nat.prototype.korKlart = function (villkor, maxSteg) {
    var antal = 0;
    maxSteg = maxSteg || 5000;
    while (antal < maxSteg && !(villkor && villkor()) && this.steg()) { antal++; }
    return antal;
  };

  /* Skriver en rad i händelseloggen.
     sort: 'skicka', 'ta-emot', 'slang' (ramen slängs), 'info' eller 'fel' */
  Nat.prototype.skriv = function (enhet, text, ram, sort) {
    if (this.tyst) { return; }
    this.logg.push({ nr: this.logg.length + 1, tid: this.tid, enhet: enhet ? enhet.namn : '', text: text, ram: ram || null, sort: sort || 'info' });
    if (this.logg.length > 4000) { this.logg.splice(0, 1000); }
  };

  /* ---------------- Ramar ---------------- */

  /* En Ethernet-ram: kuvertet som åker på kabeln. Inuti ligger ARP eller ett IP-paket. */
  function nyRam(nat, fran, till, typ, data, ms) {
    return { id: nat.id(), fran: fran, till: till, typ: typ, data: data, ms: ms || 0 };
  }

  function kopia(sak) {
    var ny = {};
    for (var nyckel in sak) { if (Object.prototype.hasOwnProperty.call(sak, nyckel)) { ny[nyckel] = sak[nyckel]; } }
    return ny;
  }

  /* Kort text om vad en ram innehåller. Visas i händelselistan och på kartan. */
  function beskriv(ram) {
    var d = ram.data;
    if (ram.typ === 'ARP') {
      return d.op === 'request' ? 'ARP request: vem har ' + d.malIp + '?' : 'ARP reply: ' + d.sandareIp + ' har MAC ' + d.sandareMac;
    }
    var inne = d.data || {};
    var vag = d.fran + ' → ' + d.till;
    if (d.proto === 'ICMP') {
      var namn = { 'echo-request': 'ping (echo request)', 'echo-reply': 'ping-svar (echo reply)', 'time-exceeded': 'TTL tog slut (time exceeded)',
                   'unreachable': 'går inte att nå (destination unreachable)' }[inne.typ] || inne.typ;
      return 'ICMP ' + namn + ', ' + vag + (inne.typ === 'echo-request' ? ', TTL ' + d.ttl : '');
    }
    if (d.proto === 'UDP') {
      if (inne.app === 'DHCP') { return 'DHCP ' + inne.data.typ + ', ' + vag; }
      if (inne.app === 'DNS') {
        return inne.data.svar === undefined ? 'DNS-fråga: ' + inne.data.namn + '?, ' + vag
          : 'DNS-svar: ' + inne.data.namn + ' = ' + (inne.data.svar || 'finns inte') + ', ' + vag;
      }
      return 'UDP port ' + inne.tillPort + ', ' + vag;
    }
    if (d.proto === 'TCP') {
      return 'TCP ' + inne.flaggor + ' port ' + inne.franPort + ' → ' + inne.tillPort + ', ' + vag;
    }
    return ram.typ;
  }

  /* Vilket protokoll ramen bär. Bestämmer färgen på kartan. */
  function protokoll(ram) {
    if (ram.typ === 'ARP') { return 'ARP'; }
    var d = ram.data;
    if (d.proto === 'UDP') { return (d.data && d.data.app) || 'UDP'; }
    return d.proto;
  }

  /* ---------------- Switch ---------------- */

  /* En switch kopplar ihop datorer i samma nät. Den tittar bara på MAC-adresser
     och bryr sig inte om IP. Den lär sig själv vem som sitter var. */
  function Switch(namn, antalPortar) {
    this.namn = namn;
    this.typ = 'switch';
    this.pa = true;
    this.portar = [];
    for (var i = 0; i < (antalPortar || 8); i++) { this.portar.push({ nr: i, namn: 'Port ' + (i + 1), kabel: null }); }
    this.macTabell = {};         // MAC-adress -> portnummer
  }

  Switch.prototype.ramIn = function (port, ram) {
    var nat = this.nat, self = this;
    // 1. Lär: avsändaren finns uppenbarligen på den här porten.
    if (this.macTabell[ram.fran] !== port.nr) {
      this.macTabell[ram.fran] = port.nr;
      nat.skriv(this, 'Lär sig: ' + ram.fran + ' sitter på ' + port.namn + '.', ram, 'info');
    }
    // 2. Skicka vidare.
    var malPort = this.macTabell[ram.till];
    if (ram.till !== MAC_ALLA && malPort !== undefined) {
      if (malPort === port.nr) {
        nat.skriv(this, 'Mottagaren sitter på samma port som ramen kom in på. Slänger ramen.', ram, 'slang');
        return;
      }
      nat.skriv(this, 'Vet att ' + ram.till + ' sitter på ' + this.portar[malPort].namn + '. Skickar bara dit.', ram, 'skicka');
      nat.skicka(this, this.portar[malPort], kopia(ram));
      return;
    }
    nat.skriv(this, (ram.till === MAC_ALLA ? 'Broadcast: ramen är till alla.' : 'Vet inte var ' + ram.till + ' sitter.')
              + ' Skickar ut på alla andra portar.', ram, 'skicka');
    this.portar.forEach(function (ut) {
      if (ut !== port) { nat.skicka(self, ut, kopia(ram)); }
    });
  };

  /* Dras en kabel ur glömmer switchen vem som satt där. */
  Switch.prototype.lankAndrad = function (port) {
    for (var mac in this.macTabell) {
      if (this.macTabell[mac] === port.nr) { delete this.macTabell[mac]; }
    }
  };

  LABB.Nat = Nat;
  LABB.Switch = Switch;
  LABB.TID = TID;
  LABB.MAC_ALLA = MAC_ALLA;
  LABB.nyRam = nyRam;
  LABB.kopia = kopia;
  LABB.beskriv = beskriv;
  LABB.protokoll = protokoll;
})(typeof window !== 'undefined' ? window : globalThis);
