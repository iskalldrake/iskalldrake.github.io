/* ============================================================
   lager.js  –  vad ett paket innehåller, lager för lager
   ============================================================
   Ett paket på kabeln är som en rysk docka. Ytterst en
   Ethernet-ram, i den ett IP-paket, i det UDP eller TCP, och
   innerst själva meddelandet (till exempel en DNS-fråga).
   Det kallas inkapsling ("encapsulation").

   LABB.lager(ram) gör om en ram till en lista med lager som
   paketinspektören visar. Varje fält har en kort förklaring.
   Här finns också färg och kortnamn för varje protokoll.
   ============================================================ */
(function (rot) {
  'use strict';
  var LABB = rot.LABB = rot.LABB || {};

  /* Färgen på kartan och i listan. Samma namn finns som CSS-klasser (p-ARP, p-ICMP ...). */
  LABB.PROTOKOLL = {
    ARP: 'Vem har den här IP-adressen? (från IP till MAC)',
    ICMP: 'Ping och felmeddelanden',
    DHCP: 'Dela ut adresser automatiskt',
    DNS: 'Från namn till IP-adress',
    TCP: 'Pålitlig anslutning, t.ex. webbsidor',
    UDP: 'Enkel sändning utan anslutning'
  };

  var PORTAR = { 53: 'DNS', 67: 'DHCP-server', 68: 'DHCP-klient', 80: 'HTTP (webb)', 443: 'HTTPS (säker webb)', 9100: 'utskrift', 25: 'SMTP (mejl)', 3389: 'RDP (fjärrskrivbord)' };

  function portText(nr) {
    if (PORTAR[nr]) { return nr + '  (' + PORTAR[nr] + ')'; }
    return nr + (nr >= 20000 && nr < 49152 ? '  (port som NAT har valt)' : nr >= 49152 ? '  (tillfällig port som datorn har valt)' : '');
  }

  function lager(ram) {
    var lista = [], d = ram.data || {};

    lista.push({
      namn: 'Ethernet-ram', niva: 'Lager 2, Data Link. Gäller bara på den här kabeln.',
      falt: [
        ['Från MAC', ram.fran, 'Nätverkskortet som skickade ramen.'],
        ['Till MAC', ram.till, ram.till === LABB.MAC_ALLA ? 'Broadcast: FF:FF:FF:FF:FF:FF betyder "till alla på kabeln".' : 'Nästa hopp. Byts ut av varje router på vägen.'],
        ['Innehåll', ram.typ, ram.typ === 'ARP' ? 'En ARP-fråga eller ett ARP-svar.' : 'Ett IP-paket.']
      ]
    });

    if (ram.typ === 'ARP') {
      lista.push({
        namn: 'ARP ' + (d.op === 'request' ? 'request (fråga)' : 'reply (svar)'), niva: 'Mellan lager 2 och 3: kopplar ihop IP-adress och MAC-adress.',
        falt: [
          ['Avsändarens MAC', d.sandareMac, ''],
          ['Avsändarens IP', d.sandareIp, ''],
          ['Sökt IP', d.malIp, d.op === 'request' ? (d.malIp === d.sandareIp ? 'Samma som avsändarens: datorn kollar att ingen annan har dess adress.' : '"Vem har den här adressen? Svara med din MAC-adress."') : ''],
          ['Sökt MAC', d.malMac, d.op === 'request' ? 'Okänd, det är den vi frågar efter.' : '']
        ]
      });
      return lista;
    }

    lista.push({
      namn: 'IP-paket (IPv4)', niva: 'Lager 3, Network. Gäller hela vägen från avsändare till mottagare.',
      falt: [
        ['Från IP', d.fran, LABB.ip.sort(d.fran) === 'privat' ? 'En privat adress. Den byts av NAT innan paketet går ut på internet.' : d.fran === '0.0.0.0' ? 'Datorn har ingen adress än.' : ''],
        ['Till IP', d.till, d.till === LABB.ip.BROADCAST ? 'Broadcast: till alla i det egna nätet.' : 'Slutmålet. Ändras inte på vägen (utom av NAT).'],
        ['TTL', d.ttl, 'Time To Live. Varje router räknar ner med 1. Vid 0 slängs paketet. tracert använder det.'],
        ['Protokoll', d.proto, 'Vad som ligger inuti.']
      ]
    });

    var inne = d.data || {};
    if (d.proto === 'ICMP') {
      var typer = { 'echo-request': 'Echo request: "hör du mig?" (ping)', 'echo-reply': 'Echo reply: "ja, jag hör dig"',
                    'time-exceeded': 'Time exceeded: TTL tog slut hos en router', 'unreachable': 'Destination unreachable: det går inte att komma fram' };
      var falt = [['Typ', typer[inne.typ] || inne.typ, '']];
      if (inne.seq !== undefined) { falt.push(['Nummer', inne.seq, 'Så att svaret kan paras ihop med rätt fråga.']); }
      if (inne.kod) { falt.push(['Kod', inne.kod === 'net' ? 'net unreachable: routern har ingen väg dit' : 'host unreachable: mottagaren svarar inte på ARP', '']); }
      if (inne.original) { falt.push(['Gäller paketet', inne.original.fran + ' → ' + inne.original.till, 'Felmeddelandet berättar vilket paket som inte kom fram.']); }
      lista.push({ namn: 'ICMP', niva: 'Hör till lager 3. Nätverkets egna meddelanden: ping och fel.', falt: falt });
      return lista;
    }

    if (d.proto === 'UDP') {
      lista.push({
        namn: 'UDP', niva: 'Lager 4, Transport. Skickar utan att först ansluta. Snabbt men utan kvitto.',
        falt: [['Från port', portText(inne.franPort), ''], ['Till port', portText(inne.tillPort), 'Porten avgör vilket program som ska ha meddelandet.']]
      });
      var app = inne.data || {};
      if (inne.app === 'DHCP') {
        var steg = { Discover: 'Discover: "finns det någon DHCP-server?"', Offer: 'Offer: "du kan få den här adressen"',
                     Request: 'Request: "ja tack, den vill jag ha"', Ack: 'Ack: "den är din"', Nak: 'Nak: "nej, det går inte"', Release: 'Release: "jag lämnar tillbaka adressen"' };
        var f = [['Meddelande', steg[app.typ] || app.typ, 'De fyra stegen kallas DORA: Discover, Offer, Request, Ack.']];
        if (app.mac) { f.push(['Klientens MAC', app.mac, 'Så vet servern vem som frågar. Datorn har ju ingen IP-adress än.']); }
        if (app.ip) { f.push(['Adress', app.ip, '']); }
        if (app.mask) { f.push(['Subnätmask', app.mask, '']); }
        if (app.gateway) { f.push(['Default gateway', app.gateway, '']); }
        if (app.dns && app.dns.length) { f.push(['DNS-server', app.dns.join(', '), '']); }
        if (app.server) { f.push(['DHCP-server', app.server, '']); }
        lista.push({ namn: 'DHCP', niva: 'Lager 7, Application.', falt: f });
      } else if (inne.app === 'DNS') {
        lista.push({
          namn: 'DNS', niva: 'Lager 7, Application.',
          falt: app.svar === undefined
            ? [['Fråga', app.namn, 'Vilken IP-adress har det här namnet? (en A-post)']]
            : [['Fråga', app.namn, ''], ['Svar', app.svar || 'namnet finns inte (NXDOMAIN)', '']]
        });
      }
      return lista;
    }

    if (d.proto === 'TCP') {
      var flaggor = { 'SYN': 'SYN: "jag vill ansluta" (steg 1 av handskakningen)', 'SYN-ACK': 'SYN-ACK: "okej, porten är öppen" (steg 2)',
                      'ACK': 'ACK: "uppfattat" (steg 3, eller kvitto på data)', 'PSH': 'PSH: här kommer data', 'RST': 'RST: "nej, här lyssnar ingen" (porten är stängd)' };
      lista.push({
        namn: 'TCP', niva: 'Lager 4, Transport. Ansluter först (three-way handshake) och kvitterar allt.',
        falt: [['Från port', portText(inne.franPort), ''], ['Till port', portText(inne.tillPort), ''], ['Flagga', flaggor[inne.flaggor] || inne.flaggor, '']]
      });
      if (inne.flaggor === 'PSH' && inne.data) {
        var http = inne.data;
        lista.push({
          namn: inne.tillPort === 443 || inne.franPort === 443 ? 'HTTPS' : inne.tillPort === 80 || inne.franPort === 80 ? 'HTTP' : 'Data', niva: 'Lager 7, Application.',
          falt: http.status ? [['Svar', http.status + (http.status === 200 ? ' OK' : ''), ''], ['Sida', http.titel || '', '']]
                            : [['Fråga', 'GET ' + (http.sokvag || '/'), 'Hämta sidan.'], ['Host', http.host || '', 'Vilken sajt på servern som menas.']]
        });
      }
    }
    return lista;
  }

  LABB.lager = lager;
})(typeof window !== 'undefined' ? window : globalThis);
