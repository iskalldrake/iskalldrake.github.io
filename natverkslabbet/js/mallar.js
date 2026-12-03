/* ============================================================
   mallar.js  –  färdiga nätverk, och spara/ladda
   ============================================================
   Här byggs de nätverk som uppdragen använder:

     LABB.mallar.hem()      ett hemnätverk: två datorer, switch, router
     LABB.mallar.kontor()   ett litet kontor med eget servernät
     LABB.mallar.tomt()     bara internet, resten bygger du själv

   Varje mall ger tillbaka ett objekt "v" (som i "värld") med
   nätet och alla enheter:  v.n, v.pc1, v.router ...

   x och y är var enheten ritas på kartan (0-1000, 0-560).
   "last" betyder att enheten tillhör internetleverantören:
   den går att titta på men inte att ändra i uppdragen.

   Längst ner finns tillData och franData. De gör om ett helt
   nät till vanlig text (JSON) och tillbaka. Så sparas det du
   bygger i "Bygg eget".
   ============================================================ */
(function (rot) {
  'use strict';
  var LABB = rot.LABB = rot.LABB || {};

  function plats(enhet, x, y) { enhet.x = x; enhet.y = y; return enhet; }

  /* Internet: leverantörens router (ISP), en DNS-server och en webbserver.
     Alla mallar har samma internet, så adresserna är lätta att lära sig:
       8.8.8.8          DNS-servern
       93.184.216.34    webbservern (www.exempel.se och www.kattbilder.se) */
  function internet(n, v) {
    v.isp = plats(n.lagg(LABB.router('ISP', ['Kund', 'DNS-nät', 'Webb-nät'])), 700, 250);
    v.dns = plats(n.lagg(LABB.server('DNS-server')), 890, 120);
    v.webb = plats(n.lagg(LABB.server('Webbserver')), 890, 390);
    v.isp.last = v.dns.last = v.webb.last = true;
    n.koppla([v.isp, 1], v.dns, { ms: 3 });
    n.koppla([v.isp, 2], v.webb, { ms: 9 });
    v.isp.sattKort(0, '85.24.10.1', '255.255.255.252');
    v.isp.sattKort(1, '8.8.8.1', '255.255.255.0');
    v.isp.sattKort(2, '93.184.216.1', '255.255.255.0');
    v.dns.sattStatisk('8.8.8.8', '255.255.255.0', '8.8.8.1', []);
    v.dns.dnsServer = { poster: { 'www.exempel.se': '93.184.216.34', 'exempel.se': '93.184.216.34', 'www.kattbilder.se': '93.184.216.34' }, vidare: '' };
    v.webb.sattStatisk('93.184.216.34', '255.255.255.0', '93.184.216.1', ['8.8.8.8']);
    v.webb.webb = {
      portar: [80, 443],
      sajter: {
        'www.exempel.se': { titel: 'Exempel AB', text: 'Välkommen till Exempel AB. Om du kan läsa det här fungerar nätverket hela vägen: kabel, adress, gateway, internet och DNS.' },
        'exempel.se': { titel: 'Exempel AB', text: 'Välkommen till Exempel AB.' },
        'www.kattbilder.se': { titel: 'Kattbilder', text: 'Dagens katt sover i en kartong som är alldeles för liten.' }
      }
    };
  }

  /* Routerns egen inställningssida. Den svarar på alla namn och på routerns IP-adress ('*'). */
  function routersida(router) {
    router.webb = { portar: [80, 443], sajter: { '*': { titel: 'Router', text: 'Det här är routerns inställningssida. I labbet ändrar du routern under fliken Inställningar när du har klickat på den på kartan.' } } };
  }

  /* Hemnätet. Routern gör allt på en gång, precis som hemma:
     den är gateway, DHCP-server, DNS (skickar frågorna vidare till 8.8.8.8) och NAT. */
  function hem() {
    var n = new LABB.Nat(), v = { n: n, mall: 'hem' };
    v.pc1 = plats(n.lagg(LABB.dator('PC1')), 110, 130);
    v.pc2 = plats(n.lagg(LABB.dator('PC2')), 110, 370);
    v.sw = plats(n.lagg(LABB.switch('Switch', 5)), 310, 250);
    v.router = plats(n.lagg(LABB.router('Router', ['LAN', 'WAN'])), 500, 250);
    internet(n, v);
    n.koppla(v.pc1, v.sw);
    n.koppla(v.pc2, v.sw);
    n.koppla([v.sw, 4], [v.router, 0]);
    n.koppla([v.router, 1], [v.isp, 0], { ms: 6 });
    v.router.sattKort(0, '192.168.1.1', '255.255.255.0');
    v.router.sattKort(1, '85.24.10.2', '255.255.255.252');
    v.router.gateway = '85.24.10.1';
    v.router.natUt = 1;
    v.router.dhcpServer = { gr: 0, pa: true, start: '192.168.1.100', slut: '192.168.1.150', mask: '255.255.255.0',
                            gateway: '192.168.1.1', dns: ['192.168.1.1'] };
    v.router.dnsServer = { poster: { 'router.lan': '192.168.1.1' }, vidare: '8.8.8.8' };
    routersida(v.router);
    v.pc1.dhcpKlient = true;
    v.pc2.dhcpKlient = true;
    v.datorer = [v.pc1, v.pc2];
    return v;
  }

  /* Kontoret. Två nät på insidan:
       192.168.1.0/24   kontoret: tre datorer och en skrivare
       192.168.2.0/24   servernätet: en server med intranätet och kontorets egen DNS
     Routern har tre nätverkskort och skickar trafiken mellan näten. */
  function kontor() {
    var n = new LABB.Nat(), v = { n: n, mall: 'kontor' };
    v.pc1 = plats(n.lagg(LABB.dator('PC1')), 90, 90);
    v.pc2 = plats(n.lagg(LABB.dator('PC2')), 90, 250);
    v.pc3 = plats(n.lagg(LABB.dator('PC3')), 90, 410);
    v.skrivare = plats(n.lagg(LABB.skrivare('Skrivare')), 300, 450);
    v.sw = plats(n.lagg(LABB.switch('Switch', 8)), 300, 250);
    v.router = plats(n.lagg(LABB.router('Router', ['Kontor', 'Server', 'WAN'])), 500, 250);
    v.server = plats(n.lagg(LABB.server('Server')), 500, 460);
    internet(n, v);
    n.koppla(v.pc1, v.sw);
    n.koppla(v.pc2, v.sw);
    n.koppla(v.pc3, v.sw);
    n.koppla(v.skrivare, v.sw);
    n.koppla([v.sw, 7], [v.router, 0]);              // routern sitter i switchens sista port ("upplänken")
    n.koppla([v.router, 1], v.server);
    n.koppla([v.router, 2], [v.isp, 0], { ms: 6 });
    v.router.sattKort(0, '192.168.1.1', '255.255.255.0');
    v.router.sattKort(1, '192.168.2.1', '255.255.255.0');
    v.router.sattKort(2, '85.24.10.2', '255.255.255.252');
    v.router.gateway = '85.24.10.1';
    v.router.natUt = 2;
    v.router.dhcpServer = { gr: 0, pa: true, start: '192.168.1.100', slut: '192.168.1.150', mask: '255.255.255.0',
                            gateway: '192.168.1.1', dns: ['192.168.2.10'] };
    routersida(v.router);
    v.server.sattStatisk('192.168.2.10', '255.255.255.0', '192.168.2.1', ['192.168.2.10']);
    v.server.dnsServer = { poster: { 'intranet.lan': '192.168.2.10', 'server.lan': '192.168.2.10', 'skrivare.lan': '192.168.1.20', 'router.lan': '192.168.1.1' }, vidare: '8.8.8.8' };
    v.server.webb = { portar: [80, 443], sajter: { 'intranet.lan': { titel: 'Intranätet', text: 'Lunchmenyn, semesterlistan och telefonnummer. Bara för oss på kontoret.' } } };
    v.skrivare.sattStatisk('192.168.1.20', '255.255.255.0', '192.168.1.1', ['192.168.2.10']);
    v.pc1.dhcpKlient = v.pc2.dhcpKlient = v.pc3.dhcpKlient = true;
    v.datorer = [v.pc1, v.pc2, v.pc3];
    return v;
  }

  /* En kompis ute på internet (v2), för uppdragen om port forwarding.
     ISP:n får ett fjärde nätverkskort med ett eget litet nät: 77.53.0.0/24.
     Kompisen har en publik adress och kommer bara åt hemnätet via routerns publika adress 85.24.10.2. */
  function kompis(v) {
    var nr = v.isp.laggTillKort('Kompis-nät');
    v.isp.sattKort(nr, '77.53.0.1', '255.255.255.0');
    v.kompis = plats(v.n.lagg(LABB.dator('Kompis')), 585, 470);       // utanför leverantörens ruta: kompisen är en vanlig kund
    v.n.koppla([v.isp, nr], v.kompis, { ms: 12 });
    v.kompis.sattStatisk('77.53.0.10', '255.255.255.0', '77.53.0.1', ['8.8.8.8']);
    return v.kompis;
  }

  /* Bara internet. Används av "Bygg eget" när man vill börja från noll. */
  function tomt() {
    var n = new LABB.Nat(), v = { n: n, mall: 'tomt' };
    internet(n, v);
    v.datorer = [];
    return v;
  }

  /* ---------------- Spara och ladda ---------------- */

  function ren(sak) { return sak === undefined ? null : JSON.parse(JSON.stringify(sak)); }

  /* Hela nätet som ett enkelt objekt som går att göra om till JSON-text. */
  function tillData(nat) {
    var nummer = {};
    nat.enheter.forEach(function (e, i) { nummer[e.id] = i; });
    return {
      version: 1,
      enheter: nat.enheter.map(function (e) {
        var d = { sort: e.typ, namn: e.namn, x: e.x || 0, y: e.y || 0, pa: e.pa, last: !!e.last };
        if (e.typ === 'switch') { d.portar = e.portar.length; return d; }
        d.kort = e.granssnitt.map(function (g) {
          var statisk = !(e.dhcpKlient && g.nr === 0);          // en adress från DHCP sparas inte, den hämtas igen
          return { namn: g.namn, ip: statisk ? g.ip : '', mask: statisk ? g.mask : '' };
        });
        d.gateway = e.dhcpKlient ? '' : e.gateway;
        d.dns = e.dhcpKlient ? [] : e.dns.slice();
        d.dhcpKlient = e.dhcpKlient;
        d.svararPaPing = e.svararPaPing;
        d.natUt = e.natUt;
        d.blockera = ren(e.blockera);
        d.rutter = ren(e.rutter);
        d.tcp = ren(e.tcp);
        d.webb = ren(e.webb);
        d.dnsServer = ren(e.dnsServer);
        d.hosts = ren(e.hosts);                                   // v2
        d.portVidare = ren(e.portVidare);                         // v2
        if (e.dhcpServer) {
          var s = e.dhcpServer;
          d.dhcpServer = { gr: s.gr, pa: s.pa, start: s.start, slut: s.slut, mask: s.mask, gateway: s.gateway, dns: (s.dns || []).slice(),
                           reservationer: ren(s.reservationer || {}) };   // v2
        }
        return d;
      }),
      kablar: nat.kablar.map(function (k) {
        return { a: [nummer[k.a.enhet.id], k.a.port.nr], b: [nummer[k.b.enhet.id], k.b.port.nr], ms: k.ms, tappaVar: k.tappaVar, hel: k.hel };
      })
    };
  }

  /* Bygger ett nät från det som tillData gav. Ger null om datan inte går att förstå. */
  function franData(data) {
    if (!data || !Array.isArray(data.enheter)) { return null; }
    var n = new LABB.Nat(), v = { n: n, mall: 'eget', datorer: [] };
    try {
      data.enheter.forEach(function (d) {
        var e;
        if (d.sort === 'switch') {
          e = LABB.switch(d.namn, d.portar || 8);
        } else {
          e = new LABB.Nod(d.namn, d.sort, (d.kort || [{ namn: 'Ethernet' }]).map(function (k) { return k.namn; }));
          (d.kort || []).forEach(function (k, nr) { e.granssnitt[nr].ip = k.ip || ''; e.granssnitt[nr].mask = k.mask || ''; });
          e.gateway = d.gateway || '';
          e.dns = (d.dns || []).slice();
          e.dhcpKlient = !!d.dhcpKlient;
          e.svararPaPing = d.svararPaPing !== false;
          e.natUt = (d.natUt === undefined ? null : d.natUt);
          e.blockera = d.blockera || [];
          e.rutter = d.rutter || [];
          e.tcp = d.tcp || {};
          e.webb = d.webb || null;
          e.dnsServer = d.dnsServer || null;
          e.hosts = d.hosts || {};
          e.portVidare = d.portVidare || [];
          e.dhcpServer = d.dhcpServer || null;
        }
        e.x = d.x; e.y = d.y; e.pa = d.pa !== false; e.last = !!d.last;
        n.lagg(e);
        if (e.typ === 'dator') { v.datorer.push(e); }
      });
      (data.kablar || []).forEach(function (k) {
        var kabel = n.koppla([n.enheter[k.a[0]], k.a[1]], [n.enheter[k.b[0]], k.b[1]], { ms: k.ms, tappaVar: k.tappaVar });
        if (kabel && k.hel === false) { kabel.hel = false; }
      });
    } catch (fel) {
      return null;
    }
    return v;
  }

  LABB.mallar = { hem: hem, kontor: kontor, tomt: tomt };
  LABB.laggTillKompis = kompis;
  LABB.tillData = tillData;
  LABB.franData = franData;
})(typeof window !== 'undefined' ? window : globalThis);
