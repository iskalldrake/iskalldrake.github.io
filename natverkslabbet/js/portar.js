/* ============================================================
   portar.js  –  A+-portarna: tabell och övning (nytt i v2)
   ============================================================
   CompTIA A+ Core 1 vill att du kan de vanliga portarna utantill.
   Här finns:

     LABB.PORTLISTA          alla portar som provet frågar om
     LABB.portNamn(443)      kort namn på en port, t.ex. 'HTTPS'
     LABB.portsida(element)  sidan #/portar: tabellen och övningen

   Övningen minns vilka frågor du har svarat fel på (i webbläsarens
   minne) och tar fram dem oftare. Så övar du mest på det du är
   sämst på.
   ============================================================ */
(function (rot) {
  'use strict';
  var LABB = rot.LABB = rot.LABB || {};

  /* En rad per tjänst.
       portar    portnumren (den första är den viktigaste)
       proto     'TCP', 'UDP' eller 'TCP/UDP'
       sakert    true = krypterat, false = skickar i klartext, null = spelar ingen roll här
       ersatt    den säkra ersättaren, om det finns en
       knep      ett minnesknep på engelska (provet är på engelska) */
  var PORTLISTA = [
    { id: 'ftp', namn: 'FTP', lang: 'File Transfer Protocol', portar: [20, 21], proto: 'TCP', sakert: false,
      vad: 'Flytta filer till och från en server. 21 = kommandon, 20 = själva filerna.', ersatt: 'SFTP (port 22) eller FTPS',
      knep: 'FTP needs TWO ports: 20 for data, 21 for control.' },
    { id: 'ssh', namn: 'SSH', lang: 'Secure Shell', portar: [22], proto: 'TCP', sakert: true,
      vad: 'Krypterad terminal till en annan dator. SFTP och SCP (säker filöverföring) går också på 22.', ersatt: '',
      knep: 'SSH has two S, port 2-2.' },
    { id: 'telnet', namn: 'Telnet', lang: 'Telnet', portar: [23], proto: 'TCP', sakert: false,
      vad: 'Gammal terminal till en annan dator. Allt skickas i klartext, även lösenord.', ersatt: 'SSH (port 22)',
      knep: 'Telnet is one more than SSH (23), and much less secure.' },
    { id: 'smtp', namn: 'SMTP', lang: 'Simple Mail Transfer Protocol', portar: [25], proto: 'TCP', sakert: false,
      vad: 'Skicka mejl, från ditt mejlprogram till servern och mellan mejlservrar.', ersatt: 'SMTP med TLS (port 587)',
      knep: 'SMTP = Send Mail To People. 25 is the price of a stamp.' },
    { id: 'dns', namn: 'DNS', lang: 'Domain Name System', portar: [53], proto: 'TCP/UDP', sakert: null,
      vad: 'Från namn till IP-adress. Vanliga frågor går med UDP, stora svar med TCP.', ersatt: '',
      knep: 'DNS: 5 letters in "names" plus 3 letters in "DNS" = 53.' },
    { id: 'dhcp', namn: 'DHCP', lang: 'Dynamic Host Configuration Protocol', portar: [67, 68], proto: 'UDP', sakert: null,
      vad: 'Delar ut IP-adress, mask, gateway och DNS. 67 = servern, 68 = klienten.', ersatt: '',
      knep: 'The server (67) is one lower than the client (68).' },
    { id: 'http', namn: 'HTTP', lang: 'Hypertext Transfer Protocol', portar: [80], proto: 'TCP', sakert: false,
      vad: 'Webbsidor utan kryptering.', ersatt: 'HTTPS (port 443)',
      knep: 'HTTP 80: the web without the S, like the 80s.' },
    { id: 'pop3', namn: 'POP3', lang: 'Post Office Protocol 3', portar: [110], proto: 'TCP', sakert: false,
      vad: 'Hämta mejl. Mejlen laddas ner till datorn och tas oftast bort från servern.', ersatt: 'POP3S (port 995)',
      knep: 'POP3 110 and IMAP 143 both start with 1. POP is the lower, simpler one.' },
    { id: 'netbios', namn: 'NetBIOS', lang: 'NetBIOS over TCP/IP', portar: [137, 138, 139], proto: 'TCP/UDP', sakert: false,
      vad: 'Gamla Windows-nät: datornamn och fildelning innan SMB fick en egen port.', ersatt: 'SMB direkt på 445 och DNS',
      knep: 'NetBIOS is a range: 137, 138, 139.' },
    { id: 'imap', namn: 'IMAP', lang: 'Internet Message Access Protocol', portar: [143], proto: 'TCP', sakert: false,
      vad: 'Läsa mejl som ligger kvar på servern, så att det syns likadant i mobilen och datorn.', ersatt: 'IMAPS (port 993)',
      knep: 'IMAP 143 is higher than POP 110, and keeps more (mail stays on the server).' },
    { id: 'snmp', namn: 'SNMP', lang: 'Simple Network Management Protocol', portar: [161, 162], proto: 'UDP', sakert: null,
      vad: 'Övervaka routrar, switchar och skrivare. 162 = "traps", larm som utrustningen skickar själv.', ersatt: 'SNMPv3 (krypterat)',
      knep: 'SNMP 161: monitor. 162: the device shouts back (trap).' },
    { id: 'ldap', namn: 'LDAP', lang: 'Lightweight Directory Access Protocol', portar: [389], proto: 'TCP/UDP', sakert: false,
      vad: 'Fråga en katalogtjänst om användare och grupper, till exempel Active Directory.', ersatt: 'LDAPS (port 636)',
      knep: 'LDAP 389: the Directory lives at 389.' },
    { id: 'https', namn: 'HTTPS', lang: 'HTTP Secure', portar: [443], proto: 'TCP', sakert: true,
      vad: 'Krypterade webbsidor (TLS). Nästan all webb i dag.', ersatt: '',
      knep: 'HTTPS 443: the S makes it bigger than 80.' },
    { id: 'smb', namn: 'SMB/CIFS', lang: 'Server Message Block', portar: [445], proto: 'TCP', sakert: null,
      vad: 'Windows fildelning och delade skrivare (\\\\server\\mapp).', ersatt: '',
      knep: 'SMB 445: Share My Box, four-four-five.' },
    { id: 'rdp', namn: 'RDP', lang: 'Remote Desktop Protocol', portar: [3389], proto: 'TCP', sakert: true,
      vad: 'Fjärrskrivbord: se och styra en annan Windows-dators skrivbord. Ska inte öppnas mot internet.', ersatt: '',
      knep: 'RDP 3389: the only big number on the list.' }
  ];

  /* Portar som finns i labbet men inte är med på provet. */
  var EXTRA = { 587: 'SMTP med TLS', 993: 'IMAPS', 995: 'POP3S', 636: 'LDAPS', 8080: 'HTTP (alternativ port)', 9100: 'Utskrift (nätverksskrivare)', 25565: 'Minecraft' };

  LABB.PORTLISTA = PORTLISTA;

  /* Kort namn på en port: 443 -> 'HTTPS'. '' om vi inte känner till den. */
  LABB.portNamn = function (port) {
    port = parseInt(port, 10);
    if (EXTRA[port]) { return EXTRA[port]; }
    for (var i = 0; i < PORTLISTA.length; i++) {
      if (PORTLISTA[i].portar.indexOf(port) !== -1) { return PORTLISTA[i].namn; }
    }
    return '';
  };

  function portText(rad) {
    return rad.id === 'netbios' ? '137-139' : rad.portar.join('/');
  }

  /* ---------------- Övningens frågor ---------------- */

  function slump(lista) { return lista[Math.floor(Math.random() * lista.length)]; }
  function blanda(lista) {
    var a = lista.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* Fyra svarsalternativ: det rätta och tre andra, i slumpad ordning. */
  function alternativ(ratt, alla) {
    var andra = blanda(alla.filter(function (x) { return x !== ratt; })).slice(0, 3);
    return blanda([ratt].concat(andra));
  }

  /* Frågesorterna. Varje fråga har en nyckel, så att övningen kan minnas vilka du har svarat fel på. */
  var SORTER = {
    // "Vilken tjänst använder port 22?"  (välj bland fyra)
    tjanst: function (rad) {
      var port = slump(rad.portar);
      return { nyckel: 'tjanst-' + rad.id, typ: 'val', text: 'Vilken tjänst använder port ' + port + '?',
               alternativ: alternativ(rad.namn, PORTLISTA.map(function (r) { return r.namn; })), ratt: rad.namn,
               forklaring: rad.namn + ' (' + rad.lang + ') = ' + portText(rad) + ' ' + rad.proto + '. ' + rad.vad };
    },
    // "Vilken port använder RDP?"  (skriv själv: det är så du måste kunna det på provet)
    port: function (rad) {
      return { nyckel: 'port-' + rad.id, typ: 'skriv', text: 'Vilken port använder ' + rad.namn + ' (' + rad.lang + ')?', ratt: portText(rad),
               godta: rad.portar.map(String).concat([portText(rad), rad.portar.join(', '), rad.portar.join(' och ')]),
               forklaring: rad.knep };
    },
    // "Är DHCP TCP eller UDP?"
    proto: function (rad) {
      return { nyckel: 'proto-' + rad.id, typ: 'val', text: 'Går ' + rad.namn + ' (port ' + portText(rad) + ') över TCP, UDP eller båda?',
               alternativ: ['TCP', 'UDP', 'TCP/UDP'], ratt: rad.proto,
               forklaring: rad.proto === 'UDP' ? 'UDP: snabbt, inga kvitton. Bra för korta frågor och svar.' : rad.proto === 'TCP' ? 'TCP: ansluter först (SYN, SYN-ACK, ACK) och kvitterar allt.' : 'Båda. ' + rad.vad }
    },
    // "Vad ska du använda i stället för Telnet?"
    ersatt: function (rad) {
      var sakra = PORTLISTA.filter(function (r) { return r.ersatt; }).map(function (r) { return r.ersatt; });
      return { nyckel: 'ersatt-' + rad.id, typ: 'val', text: rad.namn + ' skickar allt okrypterat. Vad är den säkra ersättaren?',
               alternativ: alternativ(rad.ersatt, sakra.concat(['SSH (port 22)', 'HTTPS (port 443)'])
                 .filter(function (x, i, a) { return a.indexOf(x) === i; })), ratt: rad.ersatt,
               forklaring: rad.namn + ' → ' + rad.ersatt + '.' };
    }
  };

  /* Väljer nästa fråga. Frågor du har svarat fel på har större chans att komma (vikt 1 + 3 per fel). */
  function nyFraga(fel, forra) {
    var kandidater = [];
    PORTLISTA.forEach(function (rad) {
      ['tjanst', 'port', 'proto'].concat(rad.sakert === false && rad.ersatt ? ['ersatt'] : []).forEach(function (sort) {
        var nyckel = sort + '-' + rad.id;
        if (nyckel === forra) { return; }                 // aldrig samma fråga två gånger i rad
        kandidater.push({ rad: rad, sort: sort, vikt: 1 + 3 * (fel[nyckel] || 0) });
      });
    });
    var summa = kandidater.reduce(function (s, k) { return s + k.vikt; }, 0), tal = Math.random() * summa;
    for (var i = 0; i < kandidater.length; i++) {
      tal -= kandidater[i].vikt;
      if (tal <= 0) { return SORTER[kandidater[i].sort](kandidater[i].rad); }
    }
    var sista = kandidater[kandidater.length - 1];
    return SORTER[sista.sort](sista.rad);
  }

  /* ---------------- Sidan ---------------- */

  LABB.portsida = function (rotElement) {
    var el = LABB.el;
    var gomda = false;

    // Tabellen. Med "Göm portnumren" kan du förhöra dig själv: klicka på en ruta för att se svaret.
    var kropp = el('tbody');
    function ritaTabell() {
      LABB.tom(kropp);
      PORTLISTA.forEach(function (rad) {
        var portCell = el('td', { class: 'mono portnr' + (gomda ? ' gomd' : ''), text: portText(rad), tabindex: gomda ? 0 : null,
                                  title: gomda ? 'Klicka för att visa' : null });
        if (gomda) {
          var visa = function () { portCell.classList.remove('gomd'); };
          portCell.addEventListener('click', visa);
          portCell.addEventListener('keydown', function (h) { if (h.key === 'Enter' || h.key === ' ') { h.preventDefault(); visa(); } });
        }
        kropp.appendChild(el('tr', [
          portCell,
          el('td', { class: 'mono', text: rad.proto }),
          el('td', [el('b', { text: rad.namn }), el('div', { class: 'svag liten', text: rad.lang })]),
          el('td', { class: 'liten', text: rad.vad }),
          el('td', { class: 'liten ' + (rad.sakert === true ? 'bra' : rad.sakert === false ? 'varning' : 'svag'),
                     text: rad.sakert === true ? 'Krypterat' : rad.sakert === false ? 'Klartext' + (rad.ersatt ? '. Använd ' + rad.ersatt : '') : '–' }),
          el('td', { class: 'liten svag', lang: 'en', text: rad.knep })
        ]));
      });
    }
    var gomKnapp = el('button', { type: 'button', class: 'knapp liten', text: 'Göm portnumren', onclick: function () {
      gomda = !gomda;
      gomKnapp.textContent = gomda ? 'Visa alla portnummer' : 'Göm portnumren';
      gomKnapp.classList.toggle('vald', gomda);
      ritaTabell();
    } });
    ritaTabell();

    rotElement.appendChild(el('p', [el('a', { class: 'knapp', href: '#/', text: '← Till startsidan' })]));
    rotElement.appendChild(el('div', { class: 'overrad', text: 'Nätverkslabbet · CompTIA A+ Core 1' }));
    rotElement.appendChild(el('h1', { text: 'Portarna' }));
    rotElement.appendChild(el('p', { class: 'ingress', text: 'IP-adressen säger vilken dator. Porten säger vilket program på datorn. De här ' + PORTLISTA.length + ' raderna kommer på provet, och de är värda att kunna utantill. I labbet testar du en port med tnc server.lan -port 22, och ser vilka som lyssnar med netstat -an.' }));
    rotElement.appendChild(el('div', { class: 'knapprad' }, [gomKnapp, el('span', { class: 'svag liten', text: 'Gömmer du numren kan du förhöra dig själv: klicka på en ruta för att se svaret.' })]));
    rotElement.appendChild(el('div', { class: 'tabellruta' }, [el('table', { class: 'tabell porttabell' }, [
      el('thead', [el('tr', ['Port', 'TCP/UDP', 'Tjänst', 'Vad den gör', 'Säkert?', 'Minnesknep'].map(function (r) { return el('th', { text: r }); }))]),
      kropp
    ])]));
    rotElement.appendChild(el('p', { class: 'svag liten', text: 'Bra att veta också: de krypterade mejlportarna 587 (SMTP med TLS), 993 (IMAPS) och 995 (POP3S), samt 636 (LDAPS). I labbet finns dessutom 9100 (nätverksskrivare) och 25565 (Minecraft).' }));
    rotElement.appendChild(ovning());
  };

  /* ---------------- Övningen ---------------- */

  function ovning() {
    var el = LABB.el;
    var fel = LABB.minne.las('portfel', {});           // {nyckel: antal fel}. Minskar när du svarar rätt.
    var poang = { ratt: 0, alla: 0, svit: 0, basta: LABB.minne.las('portsvit', 0) };
    var ruta = el('div', { class: 'ovning kort' });
    var poangText = el('span', { class: 'chip' }), svitText = el('span', { class: 'chip accent' });
    var svagText = el('p', { class: 'svag liten' });
    var fragaRuta = el('div');
    var forra = '';

    function visaPoang() {
      poangText.textContent = poang.ratt + ' av ' + poang.alla + ' rätt';
      svitText.textContent = 'Svit ' + poang.svit + (poang.basta ? ' · bästa ' + poang.basta : '');
      var svaga = Object.keys(fel).filter(function (k) { return fel[k] > 0; }).length;
      svagText.textContent = svaga ? svaga + ' frågor du har svarat fel på kommer oftare tills du kan dem.' : 'Frågor du svarar fel på kommer oftare, tills du kan dem.';
    }

    function visaFraga(flytta) {
      var f = nyFraga(fel, forra), besvarad = false;
      forra = f.nyckel;
      LABB.tom(fragaRuta);
      var resultat = el('div', { class: 'meddelande' });
      function svara(svar, knapp) {
        if (besvarad) { return; }
        var text = String(svar).trim().toLowerCase().replace(/\s+/g, ' ');
        if (f.typ === 'skriv' && !text) { return; }
        besvarad = true;
        var ratt = f.typ === 'skriv'
          ? f.godta.some(function (g) { return g.toLowerCase() === text; })
          : text === f.ratt.toLowerCase();
        poang.alla++;
        if (ratt) {
          poang.ratt++; poang.svit++;
          if (fel[f.nyckel]) { fel[f.nyckel]--; }
          if (poang.svit > poang.basta) { poang.basta = poang.svit; LABB.minne.spara('portsvit', poang.basta); }
        } else {
          poang.svit = 0;
          fel[f.nyckel] = Math.min(5, (fel[f.nyckel] || 0) + 1);
        }
        LABB.minne.spara('portfel', fel);
        if (knapp) { knapp.classList.add(ratt ? 'ratt' : 'fel'); }
        visaPoang();
        resultat.className = 'meddelande ' + (ratt ? 'bra' : 'varning');
        resultat.textContent = (ratt ? 'Rätt! ' : 'Inte riktigt. Rätt svar: ' + f.ratt + '. ') + f.forklaring;
        nasta.hidden = false;
        nasta.focus({ preventScroll: true });
      }
      var nasta = el('button', { type: 'button', class: 'knapp primar', text: 'Nästa fråga →', hidden: true, onclick: function () { visaFraga(true); } });
      fragaRuta.appendChild(el('p', { class: 'fragetext', text: f.text }));
      if (f.typ === 'val') {
        fragaRuta.appendChild(el('div', { class: 'svarsval fragaval' }, f.alternativ.map(function (a) {
          var b = el('button', { type: 'button', class: 'knapp', text: a, onclick: function () { svara(a, b); } });
          return b;
        })));
      } else {
        var falt = el('input', { type: 'text', inputmode: 'numeric', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Portnummer', placeholder: 'portnummer' });
        // preventDefault: annars "klickar" samma Enter-tryck på Nästa-knappen, som just fick fokus
        falt.addEventListener('keydown', function (h) { if (h.key === 'Enter') { h.preventDefault(); svara(falt.value); } });
        fragaRuta.appendChild(el('div', { class: 'svarsval' }, [falt, el('button', { type: 'button', class: 'knapp', text: 'Svara', onclick: function () { svara(falt.value); } })]));
        if (flytta === true) { setTimeout(function () { falt.focus({ preventScroll: true }); }, 0); }
      }
      fragaRuta.appendChild(resultat);
      fragaRuta.appendChild(el('div', { class: 'knapprad' }, [nasta]));
    }

    ruta.appendChild(el('h3', [el('span', { text: 'Öva på portarna  ' }), poangText, ' ', svitText]));
    ruta.appendChild(svagText);
    ruta.appendChild(fragaRuta);
    ruta.appendChild(el('div', { class: 'knapprad' }, [el('button', { type: 'button', class: 'knapp liten', text: 'Glöm mina fel', onclick: function () {
      fel = {}; LABB.minne.spara('portfel', fel); visaPoang();
    } })]));
    visaPoang();
    visaFraga(false);
    return ruta;
  }

  /* Används av självtestet: ger en fråga av varje sort, utan att röra sidan. */
  LABB.portFragor = function () {
    return PORTLISTA.map(function (rad) { return [SORTER.tjanst(rad), SORTER.port(rad), SORTER.proto(rad)].concat(rad.ersatt && rad.sakert === false ? [SORTER.ersatt(rad)] : []); })
      .reduce(function (a, b) { return a.concat(b); }, []);
  };
})(typeof window !== 'undefined' ? window : globalThis);
