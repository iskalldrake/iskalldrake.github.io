/* ============================================================
   nod.js  –  allt som har en IP-adress: datorer, servrar, routrar
   ============================================================
   En "Nod" är en enhet som pratar IP. Samma kod används för en
   dator, en server, en skrivare och en router. Skillnaden är bara:

     dator    ett nätverkskort, skickar aldrig vidare andras paket
     router   flera nätverkskort, skickar vidare paket mellan dem
              (vidare = true), och kan ha NAT, DHCP-server, DNS

   Läsordning om du vill förstå hur ett paket tar sig fram:
     1. ipUt       "jag vill skicka ett IP-paket": samma nät eller via gateway?
     2. viaArp     "vilken MAC-adress har nästa hopp?" (ARP)
     3. ramIn      en ram kommer in från kabeln
     4. ipIn       är paketet till mig, eller ska det vidare?
     5. lokalt     paketet är till mig: ping, DHCP, DNS eller TCP
     6. vidarebefordra   routerns jobb: TTL, rutt, NAT
   ============================================================ */
(function (rot) {
  'use strict';
  var LABB = rot.LABB = rot.LABB || {};
  var ip = LABB.ip, TID = LABB.TID, MAC_ALLA = LABB.MAC_ALLA, kopia = LABB.kopia;

  function Nod(namn, typ, kortnamn) {
    var self = this;
    this.namn = namn;
    this.typ = typ || 'dator';                 // 'dator', 'server', 'skrivare' eller 'router'
    this.pa = true;
    this.portar = [];
    this.granssnitt = [];                      // nätverkskorten. På svenska "gränssnitt", på engelska "interface".
    (kortnamn || ['Ethernet']).forEach(function (kort, nr) {
      var port = { nr: nr, namn: kort, kabel: null };
      self.portar.push(port);
      self.granssnitt.push({ nr: nr, namn: kort, port: port, mac: '', ip: '', mask: '', arp: {}, vantar: {} });
    });
    this.vidare = this.typ === 'router';       // skickar vidare andras paket?
    this.gateway = '';                         // default gateway: dit skickas allt som inte är i mitt eget nät
    this.dns = [];                             // DNS-servrar att fråga
    this.rutter = [];                          // egna rutter: [{nat, mask, via}]
    this.dnsCache = {};
    this.dhcpKlient = false;                   // true = be om adress automatiskt
    this.dhcp = { lage: 'av' };
    this.svararPaPing = true;                  // false = datorns brandvägg svarar inte på ping
    this.ttlStart = this.typ === 'dator' ? 128 : 64;   // Windows börjar på 128, det mesta annat på 64

    // Tjänster (det som gör en nod till en server)
    this.dhcpServer = null;                    // {gr, pa, start, slut, mask, gateway, dns, lan, erbjudna}
    this.dnsServer = null;                     // {poster: {namn: ip}, vidare: 'ip till nästa DNS-server'}
    this.webb = null;                          // {sajter: {'www.exempel.se': {titel, text}}, portar: [80, 443]}
    this.tcp = {};                             // övriga TCP-portar som är öppna: {9100: 'Utskrift'}

    // Routerns extra
    this.natUt = null;                         // numret på kortet mot internet. null = ingen NAT
    this.natTabell = { ut: {}, inn: {} };
    this.nastaNatPort = 20000;
    this.blockera = [];                        // brandväggsregler: [{proto: 'TCP', port: 443}]
                                               // På en dator eller server är det Windows-brandväggen:
                                               // den stoppar bara NYA anslutningar in (TCP SYN) och ping.
    this.portVidare = [];                      // port forwarding (v2): [{proto: 'TCP', port: 25565, till: '192.168.1.120', tillPort: 25565}]
                                               // "Det som kommer in utifrån på den här porten skickas till den här datorn."
    this.hosts = {};                           // hosts-filen (v2): {namn: ip}. Läses FÖRE DNS, men nslookup bryr sig inte om den.

    // Sådant som väntar på svar
    this.vantarPing = {};
    this.vantarDns = {};
    this.dnsVidare = {};
    this.anslutningar = {};
    this.nastaPort = 49152;
    this.nastaSeq = 1;
    this.konflikt = false;                     // true = någon annan använder min IP-adress
  }

  Nod.prototype.kopplad = function () {
    var nat = this.nat;
    this.granssnitt.forEach(function (gr) { if (!gr.mac) { gr.mac = nat.nyMac(); } });
    this.pingId = nat.id();
  };

  /* Sätter i ett nytt nätverkskort (v2). Används av "Bygg eget" och när ett uppdrag
     behöver en extra port, till exempel ISP:n som får en kompis ute på internet. Ger kortets nummer. */
  Nod.prototype.laggTillKort = function (namn) {
    var nr = this.portar.length;
    var port = { nr: nr, namn: namn || ('LAN' + (nr + 1)), kabel: null };
    this.portar.push(port);
    this.granssnitt.push({ nr: nr, namn: port.namn, port: port, mac: this.nat ? this.nat.nyMac() : '', ip: '', mask: '', arp: {}, vantar: {} });
    return nr;
  };

  Nod.prototype.skriv = function (text, ram, sort) { this.nat.skriv(this, text, ram, sort); };

  Nod.prototype.arMin = function (adress) {
    return this.granssnitt.some(function (gr) { return gr.ip && gr.ip === adress; });
  };

  Nod.prototype.lank = function (gr) { return this.pa && this.nat.lank(gr.port); };

  /* ---------------- Inställningar ---------------- */

  /* Fast (statisk) adress på första nätverkskortet. */
  Nod.prototype.sattStatisk = function (adress, mask, gateway, dns) {
    var gr = this.granssnitt[0];
    this.dhcpStoppa();
    this.dhcpKlient = false;
    this.dhcp = { lage: 'av' };
    gr.ip = adress || '';
    gr.mask = mask || '';
    gr.arp = {};
    this.gateway = gateway || '';
    this.dns = (dns || []).slice();
    this.konflikt = false;
    this.arpAnmal(gr);                         // kolla att ingen annan redan har adressen
  };

  /* Slå på eller av "hämta adress automatiskt". */
  Nod.prototype.sattDhcp = function (pa, klar) {
    if (!pa) { this.sattStatisk(this.granssnitt[0].ip, this.granssnitt[0].mask, this.gateway, this.dns); return; }
    this.dhcpKlient = true;
    this.dhcpStart(klar);
  };

  /* Adress på ett av routerns kort. */
  Nod.prototype.sattKort = function (nr, adress, mask) {
    var gr = this.granssnitt[nr];
    gr.ip = adress || '';
    gr.mask = mask || '';
    gr.arp = {};
  };

  /* Kabeln sattes i eller drogs ur. */
  Nod.prototype.lankAndrad = function (port) {
    var gr = this.granssnitt[port.nr];
    gr.arp = {};
    if (!this.dhcpKlient || port.nr !== 0) { return; }
    if (this.lank(gr)) {
      if (this.nat.igang) { this.dhcpStart(); }
    } else {
      this.dhcpStoppa();
      gr.ip = ''; gr.mask = ''; this.gateway = ''; this.dns = [];
      this.dhcp = { lage: 'ingen-lank' };
    }
  };

  /* ---------------- 1. Skicka ett IP-paket ---------------- */

  /* Vilket kort ligger adressen på (samma nät som kortet, och kortet har länk)? */
  Nod.prototype.kortFor = function (adress) {
    for (var i = 0; i < this.granssnitt.length; i++) {
      var gr = this.granssnitt[i];
      if (gr.ip && gr.mask && this.lank(gr) && ip.sammaNat(gr.ip, adress, gr.mask)) { return gr; }
    }
    return null;
  };

  /* Routingtabellen: alla vägar noden känner till. Den mest exakta (längst prefix) vinner. */
  Nod.prototype.routingtabell = function () {
    var self = this, rader = [];
    this.granssnitt.forEach(function (gr) {
      if (gr.ip && ip.giltigMask(gr.mask) && self.lank(gr)) {
        rader.push({ nat: ip.nat(gr.ip, gr.mask), mask: gr.mask, via: '', gr: gr, sort: 'direkt' });
      }
    });
    this.rutter.forEach(function (r) {
      var gr = self.kortFor(r.via);
      if (gr && ip.giltigMask(r.mask)) { rader.push({ nat: r.nat, mask: r.mask, via: r.via, gr: gr, sort: 'statisk' }); }
    });
    if (ip.giltig(this.gateway)) {
      var gr = this.kortFor(this.gateway);
      if (gr) { rader.push({ nat: '0.0.0.0', mask: '0.0.0.0', via: this.gateway, gr: gr, sort: 'default' }); }
    }
    return rader;
  };

  /* Hittar vägen till en adress. Ger {gr, nasta} eller null. nasta = nästa hopp (den som ska få ramen). */
  Nod.prototype.rutt = function (mal) {
    var basta = null;
    this.routingtabell().forEach(function (rad) {
      if (!ip.iNat(mal, rad.nat, rad.mask)) { return; }
      var prefix = ip.prefixFranMask(rad.mask);
      if (!basta || prefix > basta.prefix) { basta = { prefix: prefix, gr: rad.gr, nasta: rad.via || mal, sort: rad.sort }; }
    });
    return basta;
  };

  /* Skickar ett IP-paket. Ger {ok: true} eller {fel: 'ingen-lank' / 'ingen-rutt'}.
     val.vidFel(kod) anropas senare om ingen svarar på ARP. val.gr tvingar ett visst kort (för broadcast). */
  Nod.prototype.ipUt = function (paket, val) {
    val = val || {};
    var self = this, gr;
    if (paket.ms === undefined) { paket.ms = 0; }

    // Till mig själv (127.0.0.1 eller min egen adress): paketet lämnar aldrig datorn.
    if (ip.sort(paket.till) === 'loopback' || this.arMin(paket.till)) {
      if (!paket.fran) { paket.fran = paket.till; }
      this.nat.timer(1, function () { self.lokalt(null, kopia(paket)); });
      return { ok: true };
    }

    // Till alla (broadcast): ingen ARP behövs, ramen får MAC-adressen FF:FF:FF:FF:FF:FF.
    if (paket.till === ip.BROADCAST) {
      gr = val.gr || this.granssnitt.filter(function (g) { return self.lank(g); })[0];
      if (!gr || !this.lank(gr)) { return { fel: 'ingen-lank' }; }
      if (!paket.fran) { paket.fran = gr.ip || '0.0.0.0'; }
      this.ramUt(gr, MAC_ALLA, paket);
      return { ok: true };
    }

    var rutt = this.rutt(paket.till);
    if (!rutt) {
      var harLank = this.granssnitt.some(function (g) { return self.lank(g) && g.ip; });
      return { fel: harLank ? 'ingen-rutt' : 'ingen-lank' };
    }
    gr = rutt.gr;
    if (!paket.fran) { paket.fran = gr.ip; }
    if (paket.till === ip.broadcast(gr.ip, gr.mask)) {
      this.ramUt(gr, MAC_ALLA, paket);
      return { ok: true };
    }
    if (!this.vidare && !val.tyst) {
      if (rutt.nasta === paket.till) {
        this.skriv(paket.till + ' ligger i mitt eget nät (' + ip.nat(gr.ip, gr.mask) + '/' + ip.prefixFranMask(gr.mask) + '). Skickar direkt dit.', null, 'info');
      } else {
        this.skriv(paket.till + ' ligger INTE i mitt nät (' + ip.nat(gr.ip, gr.mask) + '/' + ip.prefixFranMask(gr.mask) + '). Skickar till min gateway ' + rutt.nasta + '.', null, 'info');
      }
    }
    this.viaArp(gr, rutt.nasta, paket, val.vidFel);
    return { ok: true };
  };

  /* ---------------- 2. ARP: från IP-adress till MAC-adress ---------------- */

  /* Skickar paketet till nästa hopp. Vet vi inte dess MAC-adress frågar vi först (ARP) och
     lägger paketet i kö tills svaret kommer. */
  Nod.prototype.viaArp = function (gr, nasta, paket, vidFel) {
    var post = this.arpTabell(gr)[nasta];
    if (post) { this.ramUt(gr, post.mac, paket); return; }
    var vantar = gr.vantar[nasta];
    if (!vantar) {
      vantar = gr.vantar[nasta] = { paket: [], forsok: 0, timer: null };
      this.arpFraga(gr, nasta);
    }
    vantar.paket.push({ paket: paket, vidFel: vidFel });
  };

  /* ARP-tabellen för ett kort: {ip: {mac, tid}}. Det som är för gammalt glöms bort först,
     precis som i en riktig dator. Då får datorn fråga igen nästa gång. */
  Nod.prototype.arpTabell = function (gr) {
    var nu = this.nat.tid;
    for (var adress in gr.arp) {
      if (nu - gr.arp[adress].tid > TID.arpLiv) { delete gr.arp[adress]; }
    }
    return gr.arp;
  };

  Nod.prototype.arpFraga = function (gr, malIp) {
    var self = this, vantar = gr.vantar[malIp];
    vantar.forsok++;
    var ram = LABB.nyRam(this.nat, gr.mac, MAC_ALLA, 'ARP',
                         { op: 'request', sandareMac: gr.mac, sandareIp: gr.ip, malMac: '00:00:00:00:00:00', malIp: malIp });
    this.skriv('Vet inte vilken MAC-adress ' + malIp + ' har. Frågar alla på kabeln: ARP request'
               + (vantar.forsok > 1 ? ' (försök ' + vantar.forsok + ')' : '') + '.', ram, 'skicka');
    this.nat.skicka(this, gr.port, ram);
    vantar.timer = this.nat.timer(TID.arp, function () {
      if (gr.vantar[malIp] !== vantar) { return; }
      if (vantar.forsok < TID.arpForsok) { self.arpFraga(gr, malIp); return; }
      delete gr.vantar[malIp];
      self.skriv('Ingen svarade på ARP-frågan om ' + malIp + '. Paketet kan inte skickas.', null, 'fel');
      vantar.paket.forEach(function (p) { if (p.vidFel) { p.vidFel('arp'); } });
    });
  };

  Nod.prototype.arpIn = function (gr, ram) {
    var d = ram.data, self = this;
    if (gr.ip && d.sandareIp === gr.ip && d.sandareMac !== gr.mac) {
      // Någon annan använder MIN adress. Två enheter med samma IP ger konstiga fel som kommer och går.
      this.konflikt = true;
      this.skriv('IP-KONFLIKT: ' + d.sandareMac + ' säger sig också ha adressen ' + gr.ip + '.', ram, 'fel');
      if (d.op === 'request') {                      // säg ifrån, så att den andra också märker det
        var protest = LABB.nyRam(this.nat, gr.mac, d.sandareMac, 'ARP',
                                 { op: 'reply', sandareMac: gr.mac, sandareIp: gr.ip, malMac: d.sandareMac, malIp: d.sandareIp }, ram.ms);
        this.nat.skicka(this, gr.port, protest);
      }
      return;
    }
    if (!gr.ip || d.malIp !== gr.ip) {
      if (d.op === 'request' && d.malIp !== d.sandareIp) { this.skriv('ARP-frågan gäller ' + d.malIp + ', inte mig. Struntar i den.', ram, 'slang'); }
      return;
    }
    gr.arp[d.sandareIp] = { mac: d.sandareMac, tid: this.nat.tid };
    if (d.op === 'request') {
      var svar = LABB.nyRam(this.nat, gr.mac, d.sandareMac, 'ARP',
                            { op: 'reply', sandareMac: gr.mac, sandareIp: gr.ip, malMac: d.sandareMac, malIp: d.sandareIp }, ram.ms);
      this.skriv('Det är jag som har ' + gr.ip + '. Svarar med min MAC-adress: ARP reply.', svar, 'skicka');
      this.nat.skicka(this, gr.port, svar);
    } else {
      this.skriv('Fick svar: ' + d.sandareIp + ' har MAC ' + d.sandareMac + '. Sparar det i ARP-tabellen.', ram, 'ta-emot');
    }
    // Skicka det som låg och väntade på den här adressen.
    var vantar = gr.vantar[d.sandareIp];
    if (vantar) {
      vantar.timer.avbryt();
      delete gr.vantar[d.sandareIp];
      vantar.paket.forEach(function (p) { self.ramUt(gr, d.sandareMac, p.paket); });
    }
  };

  /* "Gratuitous ARP": när en dator får en ny adress frågar den efter sin EGEN adress.
     Ingen ska svara. Svarar någon ändå finns det en IP-konflikt. Windows gör så här. */
  Nod.prototype.arpAnmal = function (gr) {
    gr = gr || this.granssnitt[0];
    if (!gr.ip || !this.lank(gr) || !this.nat.igang) { return; }
    var ram = LABB.nyRam(this.nat, gr.mac, MAC_ALLA, 'ARP',
                         { op: 'request', sandareMac: gr.mac, sandareIp: gr.ip, malMac: '00:00:00:00:00:00', malIp: gr.ip });
    this.skriv('Ny adress. Kollar att ingen annan redan använder ' + gr.ip + ' (ARP-fråga efter min egen adress).', ram, 'skicka');
    this.nat.skicka(this, gr.port, ram);
  };

  /* Lägger IP-paketet i en Ethernet-ram och skickar ut den på kabeln. */
  Nod.prototype.ramUt = function (gr, mac, paket) {
    var ram = LABB.nyRam(this.nat, gr.mac, mac, 'IPv4', paket, paket.ms || 0);
    this.skriv('Skickar ' + LABB.beskriv(ram) + '.', ram, 'skicka');
    return this.nat.skicka(this, gr.port, ram);
  };

  /* ---------------- 3 och 4. Ta emot ---------------- */

  Nod.prototype.ramIn = function (port, ram) {
    var gr = this.granssnitt[port.nr];
    if (ram.till !== gr.mac && ram.till !== MAC_ALLA) {
      this.skriv('Ramen är till en annan MAC-adress (' + ram.till + '). Slänger den.', ram, 'slang');
      return;
    }
    if (ram.typ === 'ARP') { this.arpIn(gr, ram); return; }
    var paket = kopia(ram.data);
    paket.ms = ram.ms;
    this.ipIn(gr, paket, ram);
  };

  Nod.prototype.ipIn = function (gr, paket, ram) {
    var tillMig = this.arMin(paket.till) || paket.till === ip.BROADCAST ||
                  (gr.ip && ip.giltigMask(gr.mask) && paket.till === ip.broadcast(gr.ip, gr.mask));
    // Ett DHCP-svar kommer till en adress vi inte har fått än. Det måste vi ändå ta emot.
    var dhcpSvar = paket.proto === 'UDP' && paket.data.tillPort === 68 && (this.dhcp.lage === 'soker' || this.dhcp.lage === 'begar');

    // NAT: ett svar utifrån till routerns egen adress kan egentligen vara till en dator på insidan.
    if (this.natUt !== null && gr.nr === this.natUt && paket.till === gr.ip) {
      var oversatt = this.natIn(paket);
      if (oversatt) {
        this.skriv('NAT: svaret hör till ' + oversatt.till + ' på insidan. Byter mottagare ' + paket.till + ' → ' + oversatt.till + '.', ram, 'info');
        this.vidarebefordra(gr, oversatt, ram);
        return;
      }
      // Port forwarding (v2): en NY anslutning utifrån, till en port som vi har lovat att skicka vidare.
      var regel = this.portVidareRegel(paket);
      if (regel) {
        var inat = kopia(paket);
        inat.till = regel.till;
        inat.data = kopia(paket.data);
        inat.data.tillPort = regel.tillPort;
        this.skriv('Port forwarding: ' + paket.proto + ' port ' + regel.port + ' utifrån ska till ' + regel.till + ':' + regel.tillPort
                   + ' på insidan. Byter mottagare ' + paket.till + ' → ' + regel.till + '.', ram, 'info');
        this.vidarebefordra(gr, inat, ram);
        return;
      }
    }
    // Windows-brandväggen (v2) på en dator eller server: stoppar nya anslutningar in, men aldrig svar på det vi själva har frågat.
    if (tillMig && !this.vidare && this.inkommandeBlockerad(paket)) {
      this.skriv('Brandväggen på ' + this.namn + ' stoppar ' + paket.proto + (paket.data.tillPort ? ' port ' + paket.data.tillPort : ' (ping)')
                 + ' in. Slänger paketet utan att svara.', ram, 'slang');
      return;
    }
    if (tillMig || dhcpSvar) { this.lokalt(gr, paket, ram); return; }
    if (this.vidare) { this.vidarebefordra(gr, paket, ram); return; }
    this.skriv('IP-paketet är till ' + paket.till + ', inte till mig. Slänger det.', ram, 'slang');
  };

  /* ---------------- 5. Paketet är till mig ---------------- */

  Nod.prototype.lokalt = function (gr, paket, ram) {
    var d = paket.data;
    if (paket.proto === 'ICMP') { this.icmpIn(gr, paket, ram); return; }
    if (paket.proto === 'TCP') { this.tcpIn(gr, paket, ram); return; }
    if (paket.proto !== 'UDP') { return; }
    if (d.app === 'DHCP') {
      if (d.tillPort === 68 && this.dhcp.xid !== undefined) { this.dhcpIn(d.data, ram); return; }
      if (d.tillPort === 67 && this.dhcpServer && this.dhcpServer.pa && gr) { this.dhcpServerIn(gr, d.data, ram); return; }
      return;                                            // en vanlig dator bryr sig inte om andras DHCP-rop
    }
    if (d.app === 'DNS') {
      if (d.data.svar !== undefined) {
        if (this.vantarDns[d.data.id]) { this.vantarDns[d.data.id](d.data, paket.fran); return; }
        if (this.dnsVidare[d.data.id]) { this.dnsSvarVidare(d.data, ram); return; }
        return;
      }
      if (d.tillPort === 53 && this.dnsServer) { this.dnsServerIn(paket, d, ram); return; }
      this.skriv('Fick en DNS-fråga, men jag är ingen DNS-server. Svarar inte.', ram, 'slang');
      return;
    }
    this.skriv('Inget program lyssnar på UDP-port ' + d.tillPort + '.', ram, 'slang');
  };

  /* ---------------- ICMP: ping och felmeddelanden ---------------- */

  Nod.prototype.icmpIn = function (gr, paket, ram) {
    var d = paket.data, nyckel, vantar;
    if (d.typ === 'echo-request') {
      if (!this.svararPaPing) {
        this.skriv('Fick en ping, men brandväggen här svarar inte på ping.', ram, 'slang');
        return;
      }
      var fran = this.arMin(paket.till) || ip.sort(paket.till) === 'loopback' ? paket.till : (gr ? gr.ip : '');
      this.skriv('Fick en ping från ' + paket.fran + '. Svarar.', ram, 'ta-emot');
      this.ipUt({ fran: fran, till: paket.fran, ttl: this.ttlStart, proto: 'ICMP', ms: paket.ms,
                  data: { typ: 'echo-reply', id: d.id, seq: d.seq } }, { tyst: true });
      return;
    }
    if (d.typ === 'echo-reply') {
      nyckel = d.id + ':' + d.seq;
      vantar = this.vantarPing[nyckel];
      if (vantar) { vantar({ svar: 'reply', fran: paket.fran, ms: paket.ms, ttl: paket.ttl }); }
      return;
    }
    if (d.original && d.original.proto === 'ICMP') {      // felmeddelande om en ping vi skickade
      nyckel = d.original.id + ':' + d.original.seq;
      vantar = this.vantarPing[nyckel];
      if (vantar) { vantar({ svar: d.typ === 'time-exceeded' ? 'ttl' : 'unreachable', fran: paket.fran, kod: d.kod, ms: paket.ms }); }
    }
  };

  /* Skickar en ping (ICMP echo request) och anropar klar(resultat) EN gång:
       {svar: 'reply', fran, ms, ttl}      svar kom
       {svar: 'timeout'}                   inget svar
       {svar: 'ttl', fran, ms}             en router slängde paketet för att TTL tog slut (används av tracert)
       {svar: 'unreachable', fran, kod}    en router säger att det inte går att nå
       {svar: 'fel', kod}                  'ingen-lank', 'ingen-rutt' eller 'arp' (ingen svarade på ARP) */
  Nod.prototype.ping = function (mal, val, klar) {
    val = val || {};
    var self = this, seq = this.nastaSeq++, nyckel = this.pingId + ':' + seq, fardig = false, timer;
    var paket = { fran: '', till: mal, ttl: val.ttl || this.ttlStart, proto: 'ICMP', ms: 0,
                  data: { typ: 'echo-request', id: this.pingId, seq: seq } };
    function svara(resultat) {
      if (fardig) { return; }
      fardig = true;
      timer.avbryt();
      delete self.vantarPing[nyckel];
      klar(resultat);
    }
    timer = this.nat.timer(TID.ping, function () { svara({ svar: 'timeout' }); });
    this.vantarPing[nyckel] = svara;
    var resultat = this.ipUt(paket, { vidFel: function () { svara({ svar: 'fel', kod: 'arp', fran: paket.fran }); } });
    if (resultat.fel) { this.nat.timer(1, function () { svara({ svar: 'fel', kod: resultat.fel }); }); }
  };

  /* En router (eller dator) berättar för avsändaren att paketet inte kom fram. */
  Nod.prototype.icmpFel = function (typ, kod, original, grIn) {
    var d = original.data || {};
    if (original.proto === 'ICMP' && d.typ !== 'echo-request') { return; }      // aldrig felmeddelanden om felmeddelanden
    this.ipUt({
      fran: grIn ? grIn.ip : '', till: original.fran, ttl: this.ttlStart, proto: 'ICMP', ms: original.ms,
      data: { typ: typ, kod: kod, original: { fran: original.fran, till: original.till, proto: original.proto,
                                              id: d.id, seq: d.seq, franPort: d.franPort, tillPort: d.tillPort } }
    }, { tyst: true });
  };

  /* ---------------- 6. Routern skickar vidare ---------------- */

  Nod.prototype.blockerad = function (paket) {
    var d = paket.data || {};
    return this.blockera.some(function (regel) {
      if (regel.proto !== paket.proto) { return false; }
      if (paket.proto === 'ICMP') { return d.typ === 'echo-request'; }
      return regel.port === undefined || regel.port === null || regel.port === d.tillPort;
    });
  };

  /* Är det här paketet början på något nytt som ska stoppas av datorns egen brandvägg?
     Bara TCP SYN ("jag vill ansluta") och ping räknas. Svar på våra egna frågor släpps alltid in. */
  Nod.prototype.inkommandeBlockerad = function (paket) {
    var d = paket.data || {};
    if (!this.blockera.length) { return false; }
    if (paket.proto === 'TCP' && d.flaggor !== 'SYN') { return false; }
    if (paket.proto === 'ICMP' && d.typ !== 'echo-request') { return false; }
    if (paket.proto === 'UDP') { return false; }
    return this.blockerad(paket);
  };

  Nod.prototype.vidarebefordra = function (grIn, paket, ram) {
    var self = this;
    if (this.blockerad(paket)) {
      this.skriv('Brandväggen stoppar ' + paket.proto + (paket.data.tillPort ? ' port ' + paket.data.tillPort : '') + '. Slänger paketet utan att säga något.', ram, 'slang');
      return;
    }
    var rutt = this.rutt(paket.till);
    if (!rutt) {
      this.skriv('Har ingen rutt till ' + paket.till + '. Slänger paketet och meddelar avsändaren (ICMP destination unreachable).', ram, 'slang');
      this.icmpFel('unreachable', 'net', paket, grIn);
      return;
    }
    if (paket.ttl <= 1) {
      this.skriv('TTL har räknats ner till 0. Slänger paketet och meddelar avsändaren ' + paket.fran + ' (ICMP time exceeded).', ram, 'slang');
      this.icmpFel('time-exceeded', 0, paket, grIn);
      return;
    }
    var ut = kopia(paket);
    ut.ttl = paket.ttl - 1;
    var text = 'Paketet ska till ' + paket.till + '. Skickar vidare ut på ' + rutt.gr.namn
             + (rutt.nasta !== paket.till ? ' mot nästa router ' + rutt.nasta : ' (mottagaren finns i det nätet)')
             + '. TTL ' + paket.ttl + ' → ' + ut.ttl + '.';
    if (this.natUt === rutt.gr.nr && grIn.nr !== this.natUt) {
      var fore = ut.fran;
      ut = this.natUtgaende(ut, rutt.gr);
      if (ut.fran !== fore) { text += ' NAT: byter avsändare ' + fore + ' → ' + ut.fran + ', så att svaret hittar tillbaka.'; }
    }
    this.skriv(text, ram, 'info');
    this.viaArp(rutt.gr, rutt.nasta, ut, function () { self.icmpFel('unreachable', 'host', paket, grIn); });
  };

  /* ---------------- NAT ---------------- */

  /* På väg ut mot internet: byt den privata avsändaradressen mot routerns publika,
     och kom ihåg bytet så att svaret kan skickas rätt. */
  Nod.prototype.natUtgaende = function (paket, grUt) {
    var d = kopia(paket.data), innePort;
    // Svar från en server som nås med port forwarding: ska se ut att komma från routerns port, inte en slumpad.
    var regel = this.portVidare.filter(function (r) {
      return r.proto === paket.proto && r.till === paket.fran && r.tillPort === d.franPort;
    })[0];
    if (regel) {
      d.franPort = regel.port;
      var svar = kopia(paket);
      svar.fran = grUt.ip;
      svar.data = d;
      return svar;
    }
    if (paket.proto === 'ICMP') {
      if (d.typ !== 'echo-request') { return paket; }
      innePort = d.id;
    } else {
      innePort = d.franPort;
    }
    var nyckel = paket.proto + '|' + paket.fran + '|' + innePort;
    var utPort = this.natTabell.ut[nyckel];
    if (!utPort) {
      utPort = this.nastaNatPort++;
      this.natTabell.ut[nyckel] = utPort;
      this.natTabell.inn[paket.proto + '|' + utPort] = { ip: paket.fran, port: innePort, proto: paket.proto, utPort: utPort };
    }
    if (paket.proto === 'ICMP') { d.id = utPort; } else { d.franPort = utPort; }
    var ny = kopia(paket);
    ny.fran = grUt.ip;
    ny.data = d;
    return ny;
  };

  /* Port forwarding: finns det en regel för det här paketet som kommer in utifrån? Annars null. */
  Nod.prototype.portVidareRegel = function (paket) {
    var d = paket.data || {};
    if (paket.proto !== 'TCP' && paket.proto !== 'UDP') { return null; }
    return this.portVidare.filter(function (r) { return r.proto === paket.proto && r.port === d.tillPort && ip.giltig(r.till); })[0] || null;
  };

  /* På väg in: hör paketet till något vi har skickat ut? Då byter vi tillbaka. Annars null. */
  Nod.prototype.natIn = function (paket) {
    var d = kopia(paket.data), post, ny = kopia(paket);
    if (paket.proto === 'ICMP' && d.original) {              // felmeddelande om ett paket vi har översatt
      var o = kopia(d.original);
      post = this.natTabell.inn[o.proto + '|' + (o.proto === 'ICMP' ? o.id : o.franPort)];
      if (!post) { return null; }
      o.fran = post.ip;
      if (o.proto === 'ICMP') { o.id = post.port; } else { o.franPort = post.port; }
      d.original = o;
    } else if (paket.proto === 'ICMP') {
      if (d.typ !== 'echo-reply') { return null; }
      post = this.natTabell.inn['ICMP|' + d.id];
      if (!post) { return null; }
      d.id = post.port;
    } else {
      post = this.natTabell.inn[paket.proto + '|' + d.tillPort];
      if (!post) { return null; }
      d.tillPort = post.port;
    }
    ny.till = post.ip;
    ny.data = d;
    return ny;
  };

  /* ---------------- UDP ---------------- */

  Nod.prototype.udpUt = function (till, franPort, tillPort, app, data, val) {
    val = val || {};
    return this.ipUt({ fran: val.fran || '', till: till, ttl: this.ttlStart, proto: 'UDP', ms: val.ms || 0,
                       data: { franPort: franPort, tillPort: tillPort, app: app, data: data } }, val);
  };

  /* ---------------- DHCP: få en adress automatiskt ---------------- */

  Nod.prototype.dhcpStoppa = function () {
    if (this.dhcp && this.dhcp.timer) { this.dhcp.timer.avbryt(); }
  };

  /* Klienten. De fyra stegen kallas DORA: Discover, Offer, Request, Ack. */
  Nod.prototype.dhcpStart = function (klar) {
    var gr = this.granssnitt[0];
    this.dhcpStoppa();
    gr.ip = ''; gr.mask = ''; gr.arp = {};
    this.gateway = ''; this.dns = [];
    this.konflikt = false;
    this.dhcp = { lage: 'soker', xid: this.nat.id(), forsok: 0, klar: klar || null, server: '', timer: null };
    if (!this.lank(gr)) {
      this.dhcp.lage = 'ingen-lank';
      if (klar) { klar({ fel: 'ingen-lank' }); }
      return;
    }
    this.dhcpDiscover();
  };

  Nod.prototype.dhcpSand = function (data) {
    return this.ipUt({ fran: '0.0.0.0', till: ip.BROADCAST, ttl: this.ttlStart, proto: 'UDP', ms: 0,
                       data: { franPort: 68, tillPort: 67, app: 'DHCP', data: data } }, { gr: this.granssnitt[0] });
  };

  Nod.prototype.dhcpDiscover = function () {
    var self = this, lage = this.dhcp;
    lage.forsok++;
    this.skriv('Har ingen IP-adress. Ropar till alla efter en DHCP-server: DHCP Discover'
               + (lage.forsok > 1 ? ' (försök ' + lage.forsok + ')' : '') + '.', null, 'info');
    this.dhcpSand({ typ: 'Discover', xid: lage.xid, mac: this.granssnitt[0].mac });
    lage.timer = this.nat.timer(TID.dhcp, function () {
      if (self.dhcp !== lage) { return; }
      if (lage.forsok < TID.dhcpForsok) { self.dhcpDiscover(); } else { self.dhcpApipa(); }
    });
  };

  Nod.prototype.dhcpIn = function (d, ram) {
    var self = this, lage = this.dhcp, gr = this.granssnitt[0];
    if (d.xid !== lage.xid) { return; }
    if (d.typ === 'Offer' && lage.lage === 'soker') {
      lage.timer.avbryt();
      lage.lage = 'begar';
      this.skriv('Servern ' + d.server + ' erbjuder adressen ' + d.ip + '. Tackar ja: DHCP Request.', ram, 'ta-emot');
      this.dhcpSand({ typ: 'Request', xid: lage.xid, mac: gr.mac, ip: d.ip, server: d.server });
      lage.timer = this.nat.timer(TID.dhcp, function () { if (self.dhcp === lage) { self.dhcpApipa(); } });
    } else if (d.typ === 'Ack' && lage.lage === 'begar') {
      lage.timer.avbryt();
      gr.ip = d.ip; gr.mask = d.mask;
      this.gateway = d.gateway || '';
      this.dns = (d.dns || []).slice();
      lage.lage = 'bunden';
      lage.server = d.server;
      this.skriv('Servern bekräftar (DHCP Ack). Jag har nu ' + d.ip + ' / ' + d.mask + ', gateway ' + (d.gateway || 'saknas')
                 + ', DNS ' + ((d.dns || []).join(', ') || 'saknas') + '.', ram, 'ta-emot');
      this.arpAnmal(gr);
      if (lage.klar) { lage.klar({ ok: true, ip: d.ip }); lage.klar = null; }
    } else if (d.typ === 'Nak') {
      lage.timer.avbryt();
      lage.lage = 'soker';
      this.dhcpDiscover();
    }
  };

  /* Ingen DHCP-server svarade. Windows hittar då på en adress som börjar på 169.254 (APIPA).
     Med den går det bara att prata med andra i samma läge, aldrig med internet. */
  Nod.prototype.dhcpApipa = function () {
    var gr = this.granssnitt[0], lage = this.dhcp;
    var delar = gr.mac.split(':');
    gr.ip = '169.254.' + (parseInt(delar[4], 16) % 254 + 1) + '.' + (parseInt(delar[5], 16) % 254 + 1);
    gr.mask = '255.255.0.0';
    this.gateway = ''; this.dns = [];
    lage.lage = 'apipa';
    this.skriv('Ingen DHCP-server svarade. Hittar på en egen adress (APIPA): ' + gr.ip + '. Den fungerar bara inom det egna nätet.', null, 'fel');
    if (lage.klar) { lage.klar({ fel: 'apipa', ip: gr.ip }); lage.klar = null; }
  };

  /* ipconfig /release: lämna tillbaka adressen. */
  Nod.prototype.dhcpSlapp = function () {
    var gr = this.granssnitt[0];
    if (this.dhcp.lage === 'bunden' && this.dhcp.server) {
      this.udpUt(this.dhcp.server, 68, 67, 'DHCP', { typ: 'Release', xid: this.dhcp.xid, mac: gr.mac, ip: gr.ip }, { tyst: true });
    }
    this.dhcpStoppa();
    var self = this;
    this.nat.timer(6, function () {              // vänta lite, så att Release-paketet hinner iväg först
      if (self.dhcp.lage !== 'slappt') { return; }
      gr.ip = ''; gr.mask = ''; gr.arp = {};
    });
    this.gateway = ''; this.dns = [];
    this.dhcp = { lage: 'slappt' };
  };

  /* Servern. Delar ut adresser ur en pool (start till slut) och minns vem som har vilken. */
  Nod.prototype.dhcpLedig = function (mac) {
    var s = this.dhcpServer, upptagna = {}, m;
    var forsta = ip.tillTal(s.start), sista = ip.tillTal(s.slut);
    var res = s.reservationer || {};
    // Reservation (v2): den här MAC-adressen ska ALLTID få samma adress. Då behövs ingen fast adress i själva enheten.
    if (res[mac]) { return res[mac]; }
    for (m in res) { upptagna[res[m]] = true; }        // reserverade adresser lånas aldrig ut till någon annan
    if (forsta === null || sista === null) { return null; }
    // Har datorn redan ett lån får den samma adress igen, om adressen fortfarande ligger i poolen.
    if (s.lan[mac]) {
      var gammal = ip.tillTal(s.lan[mac]);
      if (gammal >= forsta && gammal <= sista && !upptagna[s.lan[mac]]) { return s.lan[mac]; }
      delete s.lan[mac];
    }
    for (m in s.lan) { upptagna[s.lan[m]] = true; }
    for (m in s.erbjudna) { if (m !== mac) { upptagna[s.erbjudna[m]] = true; } }
    for (var tal = forsta; tal <= sista; tal++) {
      if (!upptagna[ip.tillText(tal)]) { return ip.tillText(tal); }
    }
    return null;
  };

  Nod.prototype.dhcpServerIn = function (gr, d, ram) {
    var s = this.dhcpServer, self = this;
    if (gr.nr !== s.gr || !gr.ip) { return; }
    s.lan = s.lan || {};
    s.erbjudna = s.erbjudna || {};
    function svara(data, adress) {
      self.ramUt(gr, d.mac, { fran: gr.ip, till: adress, ttl: self.ttlStart, proto: 'UDP', ms: ram ? ram.ms : 0,
                              data: { franPort: 67, tillPort: 68, app: 'DHCP', data: data } });
    }
    if (d.typ === 'Discover') {
      var adress = this.dhcpLedig(d.mac);
      if (!adress) {
        this.skriv('DHCP: alla adresser i poolen (' + s.start + ' till ' + s.slut + ') är utlånade. Kan inte erbjuda någon.', ram, 'fel');
        return;
      }
      s.erbjudna[d.mac] = adress;
      this.skriv('DHCP: ' + d.mac + ' vill ha en adress. Erbjuder ' + adress + ((s.reservationer || {})[d.mac] ? ' (reserverad för just den här MAC-adressen)' : '') + ' (DHCP Offer).', ram, 'ta-emot');
      svara({ typ: 'Offer', xid: d.xid, ip: adress, mask: s.mask, server: gr.ip }, adress);
    } else if (d.typ === 'Request') {
      if (d.server !== gr.ip) { delete s.erbjudna[d.mac]; return; }             // klienten valde en annan server
      if (s.erbjudna[d.mac] !== d.ip && s.lan[d.mac] !== d.ip) {      // datorn ber om något vi inte har erbjudit
        svara({ typ: 'Nak', xid: d.xid, server: gr.ip }, ip.BROADCAST);
        return;
      }
      delete s.erbjudna[d.mac];
      s.lan[d.mac] = d.ip;
      this.skriv('DHCP: lånar ut ' + d.ip + ' till ' + d.mac + ' (DHCP Ack).', ram, 'ta-emot');
      svara({ typ: 'Ack', xid: d.xid, ip: d.ip, mask: s.mask, gateway: s.gateway, dns: (s.dns || []).slice(), server: gr.ip }, d.ip);
    } else if (d.typ === 'Release') {
      delete s.lan[d.mac];
      this.skriv('DHCP: ' + d.mac + ' lämnar tillbaka ' + d.ip + '.', ram, 'ta-emot');
    }
  };

  /* ---------------- DNS: från namn till IP-adress ---------------- */

  /* Slår upp ett namn. klar(resultat) anropas en gång:
       {ip, server, cache}                       namnet finns
       {fel: 'nxdomain', server}                 servern svarade att namnet inte finns
       {fel: 'timeout', server}                  ingen DNS-server svarade
       {fel: 'ingen-dns'}                        ingen DNS-server är inställd
     val.server = fråga just den servern (som nslookup namn server). val.utanCache = fråga även om svaret finns sparat. */
  Nod.prototype.slaUpp = function (namn, val, klar) {
    val = val || {};
    var self = this, nat = this.nat;
    namn = String(namn).toLowerCase().replace(/\.$/, '');
    function senare(resultat) { nat.timer(1, function () { klar(resultat); }); }
    if (ip.giltig(namn)) { senare({ ip: namn }); return; }
    if (namn === 'localhost') { senare({ ip: '127.0.0.1' }); return; }
    // hosts-filen (v2) läses först av allt. nslookup frågar alltid DNS-servern direkt och hoppar över den.
    if (!val.server && !val.utanHosts && Object.prototype.hasOwnProperty.call(this.hosts || {}, namn)) {
      this.skriv(namn + ' står i hosts-filen: ' + this.hosts[namn] + '. Frågar ingen DNS-server.', null, 'info');
      senare({ ip: this.hosts[namn], hosts: true });
      return;
    }
    if (this.dnsCache[namn] && !val.utanCache) { senare({ ip: this.dnsCache[namn], cache: true }); return; }
    var servrar = val.server ? [val.server] : this.dns.filter(ip.giltig);
    if (!servrar.length) { senare({ fel: 'ingen-dns' }); return; }

    function forsok(nr) {
      if (nr >= servrar.length) { klar({ fel: 'timeout', server: servrar[0] }); return; }
      var server = servrar[nr], id = nat.id(), port = self.nastaPort++;
      var timer = nat.timer(TID.dns, function () {
        delete self.vantarDns[id];
        self.skriv('Inget svar från DNS-servern ' + server + '.', null, 'fel');
        forsok(nr + 1);
      });
      self.vantarDns[id] = function (svar) {
        timer.avbryt();
        delete self.vantarDns[id];
        if (svar.svar) {
          if (!val.utanCache) { self.dnsCache[namn] = svar.svar; }
          klar({ ip: svar.svar, server: server, kanon: svar.kanon || null });
        } else {
          klar({ fel: 'nxdomain', server: server });
        }
      };
      self.skriv('Vilken IP-adress har ' + namn + '? Frågar DNS-servern ' + server + '.', null, 'info');
      var resultat = self.udpUt(server, port, 53, 'DNS', { id: id, namn: namn }, { tyst: true });
      if (resultat.fel) {
        timer.avbryt();
        delete self.vantarDns[id];
        nat.timer(1, function () { forsok(nr + 1); });
      }
    }
    forsok(0);
  };

  /* Letar i serverns egna poster. En post är antingen en IP-adress (A-post) eller ett annat
     namn (CNAME, ett alias: "wiki.lan är samma sak som server.lan"). Ger
       {ip, kanon}     hittade adressen. kanon = det riktiga namnet om vi gick via ett alias
       {alias}         aliaset pekar på ett namn som vi inte har själva
       null            namnet finns inte här alls */
  Nod.prototype.dnsSok = function (namn) {
    var poster = this.dnsServer.poster || {}, nu = namn;
    function har(n) { return Object.prototype.hasOwnProperty.call(poster, n); }
    if (!har(namn)) { return null; }
    for (var varv = 0; varv < 8 && har(nu); varv++) {        // högst 8 alias i rad, så att en loop inte hänger labbet
      var varde = String(poster[nu]).toLowerCase();
      if (ip.giltig(varde)) { return { ip: varde, kanon: nu !== namn ? nu : null }; }
      nu = varde;
    }
    return { alias: nu };
  };

  Nod.prototype.dnsServerIn = function (paket, udp, ram) {
    var s = this.dnsServer, d = udp.data, namn = d.namn;
    var svarIp = paket.till === ip.BROADCAST ? '' : paket.till;
    var hittat = this.dnsSok(namn), fraga = namn;
    if (hittat && hittat.ip) {
      this.skriv('DNS: ' + namn + (hittat.kanon ? ' är ett alias (CNAME) för ' + hittat.kanon + ', som' : '') + ' har adressen ' + hittat.ip + '. Svarar.', ram, 'ta-emot');
      this.udpUt(paket.fran, 53, udp.franPort, 'DNS', { id: d.id, namn: namn, svar: hittat.ip, kanon: hittat.kanon }, { fran: svarIp, ms: paket.ms, tyst: true });
      return;
    }
    if (hittat && hittat.alias) { fraga = hittat.alias; }
    if (ip.giltig(s.vidare)) {
      var nyttId = this.nat.id();
      this.dnsVidare[nyttId] = { id: d.id, till: paket.fran, port: udp.franPort, fran: svarIp, namn: namn, kanon: fraga !== namn ? fraga : null };
      this.skriv('DNS: ' + (fraga !== namn ? namn + ' är ett alias för ' + fraga + ', som jag inte känner till' : 'känner inte till ' + namn + ' själv')
                 + '. Frågar vidare hos ' + s.vidare + '.', ram, 'info');
      this.udpUt(s.vidare, this.nastaPort++, 53, 'DNS', { id: nyttId, namn: fraga }, { ms: paket.ms, tyst: true });
      return;
    }
    this.skriv('DNS: namnet ' + namn + ' finns inte. Svarar det.', ram, 'ta-emot');
    this.udpUt(paket.fran, 53, udp.franPort, 'DNS', { id: d.id, namn: namn, svar: null }, { fran: svarIp, ms: paket.ms, tyst: true });
  };

  /* Svaret på en fråga vi skickade vidare kom tillbaka. Ge det till den som frågade från början. */
  Nod.prototype.dnsSvarVidare = function (d, ram) {
    var post = this.dnsVidare[d.id];
    delete this.dnsVidare[d.id];
    this.skriv('DNS: fick svaret (' + d.namn + ' = ' + (d.svar || 'finns inte') + '). Skickar det till ' + post.till + '.', ram, 'info');
    this.udpUt(post.till, 53, post.port, 'DNS', { id: post.id, namn: post.namn || d.namn, svar: d.svar, kanon: post.kanon || d.kanon || null },
               { fran: post.fran, ms: ram ? ram.ms : 0, tyst: true });
  };

  /* ---------------- TCP: en förenklad anslutning ---------------- */

  Nod.prototype.tcpUt = function (till, franPort, tillPort, flaggor, data, val) {
    val = val || {};
    return this.ipUt({ fran: val.fran || '', till: till, ttl: this.ttlStart, proto: 'TCP', ms: val.ms || 0,
                       data: { franPort: franPort, tillPort: tillPort, flaggor: flaggor, data: data || null } },
                     { vidFel: val.vidFel, tyst: true });
  };

  /* Vilken funktion svarar på den här porten? null om porten är stängd. */
  Nod.prototype.tjanst = function (port) {
    var self = this;
    if (this.tcp[port]) {
      var sak = this.tcp[port];
      if (typeof sak === 'function') { return sak; }
      return function () { return { status: 200, titel: String(sak), text: 'OK' }; };    // t.ex. skrivarens port 9100
    }
    if (this.webb && (this.webb.portar || [80, 443]).indexOf(port) !== -1) {
      return function (fraga) {
        var sajter = self.webb.sajter || {};
        var sajt = sajter[(fraga && fraga.host) || ''] || sajter['*'];
        return sajt ? { status: 200, titel: sajt.titel, text: sajt.text } : { status: 404, titel: 'Not Found', text: 'Sidan finns inte på den här servern.' };
      };
    }
    return null;
  };

  /* Ansluter, skickar en fråga och väntar på svaret. klar(resultat) anropas en gång:
       {svar, ms}          det gick
       {fel: 'refused'}    porten är stängd (servern svarade RST)
       {fel: 'timeout'}    inget svar alls (t.ex. en brandvägg som slänger paketen)
       {fel: 'arp' / 'ingen-rutt' / 'ingen-lank'} */
  Nod.prototype.tcpFraga = function (malIp, port, data, klar) {
    var self = this, lokal = this.nastaPort++;
    var a = { ip: malIp, port: port, data: data, fardig: false, timer: null };
    function avsluta(resultat) {
      if (a.fardig) { return; }
      a.fardig = true;
      a.timer.avbryt();
      delete self.anslutningar[lokal];
      klar(resultat);
    }
    a.avsluta = avsluta;
    a.timer = this.nat.timer(TID.tcp, function () { avsluta({ fel: 'timeout' }); });
    this.anslutningar[lokal] = a;
    this.skriv('Öppnar en TCP-anslutning till ' + malIp + ' port ' + port + '. Först handskakningen: SYN.', null, 'info');
    var resultat = this.tcpUt(malIp, lokal, port, 'SYN', null, { vidFel: function () { avsluta({ fel: 'arp' }); } });
    if (resultat.fel) { this.nat.timer(1, function () { avsluta({ fel: resultat.fel }); }); }
  };

  Nod.prototype.tcpIn = function (gr, paket, ram) {
    var s = paket.data, a = this.anslutningar[s.tillPort];
    var svarVal = { fran: paket.till, ms: paket.ms };
    // Klientsidan: svar på en anslutning som vi själva öppnade
    if (a && a.ip === paket.fran && a.port === s.franPort) {
      if (s.flaggor === 'SYN-ACK') {
        this.skriv('Servern svarade SYN-ACK: porten är öppen. Bekräftar (ACK) och skickar frågan.', ram, 'ta-emot');
        this.tcpUt(paket.fran, s.tillPort, s.franPort, 'ACK', null, svarVal);
        this.tcpUt(paket.fran, s.tillPort, s.franPort, 'PSH', a.data, svarVal);
      } else if (s.flaggor === 'RST') {
        this.skriv('Servern svarade RST: ingen tjänst lyssnar på port ' + a.port + '.', ram, 'fel');
        a.avsluta({ fel: 'refused' });
      } else if (s.flaggor === 'PSH') {
        this.skriv('Fick svaret från servern.', ram, 'ta-emot');
        this.tcpUt(paket.fran, s.tillPort, s.franPort, 'ACK', null, svarVal);
        a.avsluta({ svar: s.data, ms: paket.ms });
      }
      return;
    }
    // Serversidan
    var tjanst = this.tjanst(s.tillPort);
    if (s.flaggor === 'SYN') {
      if (tjanst) {
        this.skriv('Någon vill ansluta till port ' + s.tillPort + '. Den är öppen: svarar SYN-ACK.', ram, 'ta-emot');
        this.tcpUt(paket.fran, s.tillPort, s.franPort, 'SYN-ACK', null, svarVal);
      } else {
        this.skriv('Någon vill ansluta till port ' + s.tillPort + ', men ingen tjänst lyssnar där. Svarar RST.', ram, 'ta-emot');
        this.tcpUt(paket.fran, s.tillPort, s.franPort, 'RST', null, svarVal);
      }
    } else if (s.flaggor === 'PSH' && tjanst) {
      this.skriv('Fick en fråga på port ' + s.tillPort + '. Skickar svaret.', ram, 'ta-emot');
      this.tcpUt(paket.fran, s.tillPort, s.franPort, 'PSH', tjanst(s.data, paket.fran), svarVal);
    }
  };

  /* ---------------- Vilka portar lyssnar? (v2) ---------------- */

  /* Alla tjänster som väntar på att någon ska ansluta. Används av netstat -an och fliken Tabeller.
     Ger [{proto: 'TCP', port: 443, namn: 'Webbserver'}], sorterad efter port. */
  LABB.lyssnar = function (e) {
    var ut = [];
    Object.keys(e.tcp || {}).forEach(function (p) {
      ut.push({ proto: 'TCP', port: parseInt(p, 10), namn: typeof e.tcp[p] === 'function' ? 'Tjänst' : String(e.tcp[p]) });
    });
    if (e.webb) { (e.webb.portar || [80, 443]).forEach(function (p) { ut.push({ proto: 'TCP', port: p, namn: 'Webbserver' }); }); }
    if (e.dnsServer) { ut.push({ proto: 'UDP', port: 53, namn: 'DNS-server' }); }
    if (e.dhcpServer && e.dhcpServer.pa) { ut.push({ proto: 'UDP', port: 67, namn: 'DHCP-server' }); }
    return ut.sort(function (a, b) { return a.port - b.port || (a.proto < b.proto ? -1 : 1); });
  };

  /* ---------------- Skapa enheter ---------------- */

  LABB.Nod = Nod;
  LABB.dator = function (namn) { return new Nod(namn, 'dator'); };
  LABB.server = function (namn) { return new Nod(namn, 'server'); };
  LABB.skrivare = function (namn) {
    var s = new Nod(namn, 'skrivare');
    s.tcp[9100] = 'Utskrift';                  // port 9100 är den vanliga porten för nätverksskrivare
    return s;
  };
  LABB.router = function (namn, kort) { return new Nod(namn, 'router', kort || ['LAN', 'WAN']); };
  LABB.switch = function (namn, portar) { return new LABB.Switch(namn, portar); };

  /* Slår på eller av en enhet (strömknappen). Allt den hade i minnet försvinner. */
  LABB.Nat.prototype.strom = function (enhet, pa) {
    var nat = this;
    enhet.pa = pa;
    if (enhet.macTabell) { enhet.macTabell = {}; }
    if (enhet.granssnitt) {
      enhet.granssnitt.forEach(function (gr) { gr.arp = {}; gr.vantar = {}; });
      enhet.dnsCache = {};
      enhet.natTabell = { ut: {}, inn: {} };
    }
    enhet.portar.forEach(function (port) {
      var andra = nat.motpart(port);
      if (andra && andra.enhet.lankAndrad) { andra.enhet.lankAndrad(andra.port); }
      if (enhet.lankAndrad) { enhet.lankAndrad(port); }
    });
  };

  /* Körs när nätet är färdigbyggt: alla datorer med DHCP ber om en adress.
     tyst = true kör klart direkt utan att något hamnar i loggen (nätet "har varit igång ett tag"). */
  LABB.Nat.prototype.starta = function (tyst) {
    this.igang = true;
    this.enheter.forEach(function (enhet) {
      if (enhet.dhcpKlient && enhet.pa) { enhet.dhcpStart(); }
    });
    if (tyst) {
      this.tyst = true;
      this.korKlart();
      this.tyst = false;
      this.logg = [];
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
