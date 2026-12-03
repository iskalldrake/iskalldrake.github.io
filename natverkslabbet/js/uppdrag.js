/* ============================================================
   uppdrag.js  –  felsökningsuppdragen
   ============================================================
   Varje uppdrag är ett nätverk där något är fel. Du ska hitta
   felet med terminalen och laga det.

   Ett uppdrag är ett objekt i listan LABB.uppdrag:

     id, titel, niva      nivå 1 till 3
     mall                 vilket nät: 'hem' eller 'kontor' (se mallar.js)
     bokstav              var i minnesregeln felet ligger (visas först när du är klar)
     fran, arende         vem som hör av sig, och vad de säger
     mal                  vad som ska fungera när du är klar
     start                vilken enhet som är vald från början
     fore(v)              gör sönder nätet INNAN det startas
     efter(v)             gör sönder nätet EFTER att det har startat (t.ex. dra ur en kabel)
     krav                 det som kontrolleras: [{text, test(v, T)}]
     ledtradar            tre ledtrådar, från liten knuff till nästan hela svaret
     forklaring           vad som var fel och varför det märktes som det gjorde
     snabbast             kommandona som hittar felet fortast
     aplus                koppling till A+-provet
     tema                 (v2) 'dhcp', 'dns' eller 'portar'. Visas i en egen ruta på startsidan.
     guide                (rundturer) steg som bockas av av sig själva: [{text, klar(historik)}]
     losning(v, K)        lagar felet. Används bara av självtestet, som bevis för
                          att uppdraget går att lösa. K(dator, 'kommando') kör ett kommando.

   Minnesregeln för felsökning, inifrån och ut:
     Cats Always Love Getting Into Nests
     Cable, Address, Loopback, Gateway, Internet, Name (DNS)
   ============================================================ */
(function (rot) {
  'use strict';
  var LABB = rot.LABB = rot.LABB || {};

  /* ---------------- Tester som kraven använder ---------------- */

  var T = {
    /* Kan datorn öppna sidan? (https om inget annat står) */
    surfa: function (dator, adress) {
      var svar = null;
      LABB.surfa(dator, adress, function (r) { svar = r; });
      dator.nat.korKlart(function () { return svar; });
      return !!(svar && svar.ok);
    },
    /* Svarar målet på ping? */
    ping: function (dator, mal) { return T.pingar(dator, mal, 1) === 1; },
    /* Skickar flera pingar och räknar svaren. */
    pingar: function (dator, mal, antal) {
      var svar = 0;
      for (var i = 0; i < antal; i++) {
        var r = null;
        dator.ping(mal, {}, function (x) { r = x; });
        dator.nat.korKlart(function () { return r; });
        if (r && r.svar === 'reply') { svar++; }
      }
      return svar;
    },
    /* Vilken adress får datorn när den slår upp namnet? null om det inte går. */
    namn: function (dator, namn) {
      var svar = null;
      dator.slaUpp(namn, {}, function (r) { svar = r; });
      dator.nat.korKlart(function () { return svar; });
      return (svar && svar.ip) || null;
    },
    /* Är TCP-porten öppen, sett från datorn? */
    port: function (dator, mal, port) {
      var adress = T.namn(dator, mal), svar = null;
      if (!adress) { return false; }
      dator.tcpFraga(adress, port, null, function (r) { svar = r; });
      dator.nat.korKlart(function () { return svar; });
      return !!(svar && !svar.fel);
    }
  };

  /* Har användaren kört ett kommando som matchar mönstret? h är listan över allt som har körts. */
  function korde(h, enhet, monster) {
    return h.some(function (x) { return x.rad && (!enhet || x.enhet === enhet) && monster.test(x.rad.trim()); });
  }

  function allaSurfar(adresser) {
    return function (v) {
      return v.datorer.every(function (d) { return adresser.every(function (a) { return T.surfa(d, a); }); });
    };
  }

  var MASK = '255.255.255.0';

  /* Ett steg i Portjakten (v2): "knacka på port X". Godtar både tnc och Test-NetConnection. */
  function portSteg(port, text) {
    var monster = new RegExp('^(tnc|test-netconnection)\\b.*-port\\s+' + port + '$', 'i');
    return { text: 'tnc server.lan -port ' + port + '  ·  ' + text, klar: function (h) { return korde(h, 'PC1', monster); } };
  }

  /* Har datorn en adress som inte byts (v2)? Antingen en DHCP-reservation för dess MAC-adress,
     eller en fast adress som ligger utanför routerns DHCP-pool (så att den aldrig krockar). */
  function stabilAdress(v, dator) {
    var gr = dator.granssnitt[0], s = v.router.dhcpServer;
    if (!gr.ip) { return false; }
    if (dator.dhcpKlient) {
      return dator.dhcp.lage === 'bunden' && !!s && (s.reservationer || {})[gr.mac] === gr.ip;
    }
    if (!s) { return true; }
    var tal = LABB.ip.tillTal(gr.ip);
    return tal < LABB.ip.tillTal(s.start) || tal > LABB.ip.tillTal(s.slut);
  }

  /* ---------------- Uppdragen ---------------- */

  var UPPDRAG = [

    /* ===== Nivå 1 ===== */
    {
      id: 'rundtur', niva: 1, mall: 'hem', bokstav: '', start: 'pc1',
      titel: 'Rundtur: när allt fungerar',
      fran: 'Labbet',
      arende: 'Här är inget trasigt. Du får lära känna labbet och minnesregeln för felsökning: Cats Always Love Getting Into Nests. Den går inifrån och ut, från din egen kabel till namnen på internet. Gör stegen i tur och ordning och titta på kartan medan paketen åker.',
      mal: 'Gör alla stegen i listan.',
      guide: [
        { text: 'Klicka på PC1 på kartan. Skriv ipconfig i terminalen. (C och A: har datorn länk och en adress?)',
          klar: function (h) { return korde(h, 'PC1', /^ipconfig(\s|$)/i); } },
        { text: 'Skriv ping 127.0.0.1 (L: datorn pratar med sig själv. Inget paket lämnar datorn.)',
          klar: function (h) { return korde(h, 'PC1', /^ping\s+(-n\s+\d+\s+)?(127\.|localhost)/i); } },
        { text: 'Skriv ping 192.168.1.1 (G: svarar routern? Titta på kartan: först en gul ARP-fråga, sedan gröna pingar.)',
          klar: function (h) { return korde(h, 'PC1', /^ping\s+(-n\s+\d+\s+)?192\.168\.1\.1$/i); } },
        { text: 'Skriv ping 8.8.8.8 (I: når vi internet? Paketet går genom routern och ISP:n.)',
          klar: function (h) { return korde(h, 'PC1', /^ping\s+(-n\s+\d+\s+)?8\.8\.8\.8$/i); } },
        { text: 'Skriv nslookup www.exempel.se (N: går namn att slå upp? Blå paket är DNS.)',
          klar: function (h) { return korde(h, 'PC1', /^nslookup\s+\S+/i); } },
        { text: 'Klicka på en rad i händelselistan (eller på ett paket på kartan) och se vad paketet innehåller, lager för lager.',
          klar: function (h) { return h.some(function (x) { return x.paket; }); } },
        { text: 'Öppna fliken Webbläsare och gå till www.exempel.se. Det är det användaren egentligen vill kunna göra.',
          klar: function (h) { return h.some(function (x) { return x.surfa && x.ok; }); } },
        { text: 'Skriv tracert www.exempel.se och se vilka routrar vägen går genom.',
          klar: function (h) { return korde(h, 'PC1', /^(tracert|traceroute)\s+\S+/i); } }
      ],
      krav: [],
      ledtradar: [
        'Terminalen finns under kartan när du har klickat på en dator. Skriv kommandot och tryck Enter.',
        'Går paketen för långsamt? Byt hastighet ovanför kartan. Du kan också pausa och trycka Steg för att se ett hopp i taget.',
        'Skriv help i terminalen för att se alla kommandon.'
      ],
      forklaring: [
        'Du har nu gått hela vägen inifrån och ut: Cable, Address, Loopback, Gateway, Internet, Name.',
        'Poängen med ordningen är att varje steg bygger på det förra. Svarar gatewayn men inte 8.8.8.8 ligger felet bortom ditt eget nät. Svarar 8.8.8.8 men inga namn fungerar är det DNS. Då behöver du aldrig gissa.',
        'Lade du märke till ARP? Innan datorn kan skicka något till en adress i sitt eget nät måste den veta mottagarens MAC-adress. Den frågar alla (broadcast), och bara den som har adressen svarar.'
      ],
      snabbast: ['ipconfig', 'ping 127.0.0.1', 'ping 192.168.1.1', 'ping 8.8.8.8', 'nslookup www.exempel.se'],
      aplus: 'Core 1 (nätverk) och Core 2 (kommandon): ipconfig, ping, tracert och nslookup ska du kunna utan att tänka. Felsökning uppifrån eller nerifrån i lagren är samma idé som här.',
      losning: function () {}
    },

    {
      id: 'kabel-ur', niva: 1, mall: 'hem', bokstav: 'C', start: 'pc1',
      titel: 'Datorn utan nät',
      fran: 'Maria, hemma',
      arende: 'Min dator (PC1) säger att det inte finns något internet. Det fungerade i går kväll och jag har inte ändrat något. Det enda jag har gjort i dag är att dammsuga under skrivbordet.',
      mal: 'PC1 ska kunna öppna www.exempel.se.',
      efter: function (v) { v.n.kopplaUr(v.pc1.portar[0].kabel); },
      krav: [{ text: 'PC1 kan öppna www.exempel.se', test: function (v) { return T.surfa(v.pc1, 'www.exempel.se'); } }],
      ledtradar: [
        'Börja längst in: C som i Cable. Vad säger ipconfig på PC1?',
        '"Media disconnected" betyder att nätverkskortet inte känner någon kabel alls. Titta på kartan: går det en kabel från PC1?',
        'Klicka på PC1, öppna Inställningar och koppla en kabel från PC1 till switchen.'
      ],
      forklaring: [
        'Kabeln till PC1 hade åkt ur. Dammsugaren är en klassiker.',
        'ipconfig visade "Media disconnected". Det är Windows sätt att säga att nätverkskortet inte har någon länk: ingen kabel, trasig kabel eller avstängd utrustning i andra änden.',
        'När kabeln sattes i bad datorn direkt om en adress med DHCP. Titta gärna i händelselistan efter Discover, Offer, Request och Ack.'
      ],
      snabbast: ['ipconfig  →  Media disconnected', 'titta på kabeln och länklampan'],
      aplus: 'Core 1: börja alltid med det fysiska. "Check the obvious first": kabel, länklampa, ström. Ingen länklampa betyder problem i lager 1.',
      losning: function (v) { v.n.koppla(v.pc1, v.sw); }
    },

    {
      id: 'fel-gateway', niva: 1, mall: 'hem', bokstav: 'G', start: 'pc1',
      titel: 'Bara hemma fungerar',
      fran: 'Jonas, hemma',
      arende: 'Min kusin "trimmade" nätverket på PC1 i helgen så att det skulle gå fortare. Nu kommer jag inte ut på internet alls från den. Jag kommer åt routerns sida, och PC2 fungerar som vanligt.',
      mal: 'PC1 ska kunna öppna www.exempel.se.',
      fore: function (v) { v.pc1.dhcpKlient = false; v.pc1.sattStatisk('192.168.1.50', MASK, '192.168.1.254', ['192.168.1.1']); },
      krav: [{ text: 'PC1 kan öppna www.exempel.se', test: function (v) { return T.surfa(v.pc1, 'www.exempel.se'); } }],
      ledtradar: [
        'Kabel och adress ser bra ut. Gå vidare i minnesregeln: pinga gatewayn som ipconfig visar.',
        'Gatewayn enligt PC1 svarar inte ("Destination host unreachable"). Jämför med ipconfig på PC2. Vilken gateway har den?',
        'Routern har adressen 192.168.1.1. Ändra Default gateway på PC1 till det, eller slå på "Obtain an IP address automatically".'
      ],
      forklaring: [
        'PC1 hade en fast adress med fel default gateway: 192.168.1.254 i stället för 192.168.1.1.',
        'Allt i det egna nätet fungerade, eftersom datorn skickar sådant direkt till mottagaren. Men allt utanför nätet skickas till gatewayn, och på 192.168.1.254 finns ingen. Därför "Destination host unreachable" från datorns EGEN adress: det är datorn själv som säger att ARP-frågan aldrig fick svar.',
        'Lägg märke till att nslookup fungerade. DNS-servern (routern) ligger i samma nät, så den frågan behövde aldrig gå via gatewayn.'
      ],
      snabbast: ['ipconfig  →  gateway 192.168.1.254', 'ping 192.168.1.254  →  Destination host unreachable', 'jämför med PC2'],
      aplus: 'Core 1: default gateway är routerns adress i DITT nät. Symptomet "når lokala resurser men inte internet" pekar på gateway (eller routern). Jämför alltid med en dator som fungerar.',
      losning: function (v) { v.pc1.sattStatisk('192.168.1.50', MASK, '192.168.1.1', ['192.168.1.1']); }
    },

    {
      id: 'fel-dns', niva: 1, mall: 'hem', bokstav: 'N', start: 'pc1',
      titel: 'Inga hemsidor, men spelet fungerar',
      fran: 'Elsa, hemma',
      arende: 'Ingen hemsida går att öppna på PC1. Det konstiga är att mitt spel fungerar, och det är ju online. Jag skrev in en "snabbare DNS" som jag hittade i en video.',
      mal: 'PC1 ska kunna öppna www.exempel.se.',
      fore: function (v) { v.pc1.dhcpKlient = false; v.pc1.sattStatisk('192.168.1.50', MASK, '192.168.1.1', ['8.8.8.9']); },
      krav: [{ text: 'PC1 kan öppna www.exempel.se', test: function (v) { return T.surfa(v.pc1, 'www.exempel.se'); } }],
      ledtradar: [
        'Gå igenom hela minnesregeln. Hur långt kommer du innan något inte svarar?',
        'ping 8.8.8.8 fungerar, så internet finns. Men ping www.exempel.se hittar inte ens namnet. Det är N: Name. Vilken DNS-server visar ipconfig /all?',
        'DNS-servern på PC1 är 8.8.8.9, och där finns ingen. Byt till 8.8.8.8 eller 192.168.1.1, eller slå på DHCP.'
      ],
      forklaring: [
        'PC1 hade fel DNS-server: 8.8.8.9, en felskrivning av 8.8.8.8.',
        'Internet fungerade hela tiden. Det var bara översättningen från namn till adress som saknades. Spelet ansluter direkt till en IP-adress och märkte ingenting.',
        'Det här är det vanligaste "internet är nere"-felet som inte är det. Testa alltid en IP-adress (ping 8.8.8.8) innan du säger att internet är borta.'
      ],
      snabbast: ['ping 8.8.8.8  →  svar', 'nslookup www.exempel.se  →  DNS request timed out', 'ipconfig /all  →  DNS Servers 8.8.8.9'],
      aplus: 'Core 1 och 2: "kan pinga IP men inte namn" är alltid DNS. Verktyget är nslookup, och inställningen syns med ipconfig /all.',
      losning: function (v) { v.pc1.sattStatisk('192.168.1.50', MASK, '192.168.1.1', ['8.8.8.8']); }
    },

    {
      id: 'dhcp-av', niva: 1, mall: 'hem', bokstav: 'A', start: 'pc1',
      titel: 'Efter uppdateringen',
      fran: 'Karim, hemma',
      arende: 'Routern uppdaterade sig själv i natt. Nu har ingen av datorerna internet. Lamporna på routern lyser som vanligt.',
      mal: 'Både PC1 och PC2 ska kunna öppna www.exempel.se, och hämta sina adresser automatiskt.',
      fore: function (v) { v.router.dhcpServer.pa = false; },
      krav: [
        { text: 'PC1 och PC2 kan öppna www.exempel.se', test: allaSurfar(['www.exempel.se']) },
        { text: 'Datorerna får sina adresser från DHCP', test: function (v) { return v.datorer.every(function (d) { return d.dhcpKlient && d.dhcp.lage === 'bunden'; }); } }
      ],
      ledtradar: [
        'Kör ipconfig. Titta noga på adressen. Vad börjar den på?',
        'En adress som börjar på 169.254 är APIPA. Datorn hittade på den själv för att ingen DHCP-server svarade. Vem är DHCP-server i ett hemnät?',
        'Klicka på routern och slå på DHCP-servern under Inställningar. Kör sedan ipconfig /renew på båda datorerna.'
      ],
      forklaring: [
        'DHCP-servern i routern var avstängd. Utan den får datorerna ingen adress, ingen gateway och ingen DNS.',
        'Windows ger då sig själv en adress som börjar på 169.254 (APIPA, Automatic Private IP Addressing). Med den går det bara att prata med andra datorer i samma läge, aldrig med routern eller internet.',
        'När servern är igång igen måste datorerna be om en adress på nytt: ipconfig /renew. Annars väntar Windows flera minuter innan den försöker igen.'
      ],
      snabbast: ['ipconfig  →  Autoconfiguration IPv4 Address 169.254.x.x', 'kolla DHCP-servern (routern)', 'ipconfig /renew'],
      aplus: 'Core 1: 169.254.0.0/16 = APIPA = "ingen DHCP-server svarade". En av de vanligaste provfrågorna. Kommandona är ipconfig /release och /renew.',
      losning: function (v, K) { v.router.dhcpServer.pa = true; K(v.pc1, 'ipconfig /renew'); K(v.pc2, 'ipconfig /renew'); }
    },

    {
      id: 'wan-kabel', niva: 1, mall: 'hem', bokstav: 'I', start: 'pc1',
      titel: 'Hela huset utan internet',
      fran: 'Familjen Lind',
      arende: 'Internet är nere i hela huset sedan i morse. Datorerna ser varandra och routerns sida går att öppna. Vi möblerade om i hallen i går, där routern står.',
      mal: 'PC1 och PC2 ska kunna öppna www.exempel.se.',
      efter: function (v) { v.n.kopplaUr(v.router.portar[1].kabel); },
      krav: [{ text: 'PC1 och PC2 kan öppna www.exempel.se', test: allaSurfar(['www.exempel.se']) }],
      ledtradar: [
        'Allt på insidan fungerar: kabel, adress, gateway. Felet ligger alltså vid I, Internet. tracert 8.8.8.8 visar var det tar stopp.',
        'Routern svarar själv "Destination net unreachable". Den har ingen väg vidare. Titta på routerns WAN-port på kartan.',
        'Klicka på routern, öppna Inställningar och koppla WAN-porten till ISP.'
      ],
      forklaring: [
        'Kabeln mellan routerns WAN-port och internetleverantören (ISP) hade åkt ur.',
        'Datorerna märkte inget lokalt: de fick adresser, kunde pinga routern och varandra. Men routern hade ingen länk utåt och därför ingen väg till något utanför huset. Den svarade "Destination net unreachable".',
        'tracert är verktyget här. Det visar hur långt paketen kommer. Tar det stopp direkt efter din egen router ligger felet mellan routern och leverantören.'
      ],
      snabbast: ['ping 192.168.1.1  →  svar', 'ping 8.8.8.8  →  Destination net unreachable', 'tracert 8.8.8.8  →  stannar vid routern'],
      aplus: 'Core 1: skilj på LAN och WAN. Fungerar LAN men inte WAN: kolla routerns WAN-länk, modemet eller fiberdosan, och ring sedan leverantören.',
      losning: function (v) { v.n.koppla([v.router, 1], [v.isp, 0], { ms: 6 }); }
    },

    /* ===== Nivå 2 ===== */
    {
      id: 'fel-nat', niva: 2, mall: 'hem', bokstav: 'A', start: 'pc2',
      titel: 'Guiden på nätet',
      fran: 'Theo, 14 år',
      arende: 'Jag följde en guide för att öppna portar till min spelserver och skrev in en fast IP-adress på PC2. Nu funkar ingenting på den. Adressen ser väl rätt ut? Den börjar på 192.168 som alla andra.',
      mal: 'PC2 ska kunna öppna www.exempel.se.',
      fore: function (v) { v.pc2.dhcpKlient = false; v.pc2.sattStatisk('192.168.2.50', MASK, '192.168.2.1', ['8.8.8.8']); },
      krav: [{ text: 'PC2 kan öppna www.exempel.se', test: function (v) { return T.surfa(v.pc2, 'www.exempel.se'); } }],
      ledtradar: [
        'Adressen ÄR en privat adress, men ligger den i samma nät som routern? Jämför ipconfig på PC2 med PC1.',
        'PC1 har 192.168.1.x och PC2 har 192.168.2.x. Med masken 255.255.255.0 är det två olika nät. Subnät-räknaren visar det.',
        'Sätt PC2 till "Obtain an IP address automatically", eller ge den en adress i 192.168.1.x med gateway 192.168.1.1.'
      ],
      forklaring: [
        'PC2 hade en fast adress i fel nät: 192.168.2.50 med gateway 192.168.2.1. Routern finns på 192.168.1.1.',
        'Masken 255.255.255.0 säger att de tre första talen är nätet. 192.168.1 och 192.168.2 är alltså olika nät, fast adresserna ser lika ut. PC2 frågade med ARP efter 192.168.2.1 och ingen svarade.',
        'Guiden var skriven för någon annans router. Fasta adresser måste alltid passa nätet man faktiskt sitter i.'
      ],
      snabbast: ['ipconfig  →  192.168.2.50', 'ping 192.168.2.1  →  Destination host unreachable', 'jämför med PC1: 192.168.1.x'],
      aplus: 'Core 1: nätdel och värddel. Två enheter måste ha samma nätdel (enligt masken) för att nå varandra utan router. Öva i subnät-räknaren.',
      losning: function (v) { v.pc2.sattDhcp(true); }
    },

    {
      id: 'glapp', niva: 2, mall: 'hem', bokstav: 'C', start: 'pc2',
      titel: 'Det hackar',
      fran: 'Sara, jobbar hemifrån',
      arende: 'Videomötena hackar och sidor laddar bara ibland på PC2. PC1 bredvid fungerar perfekt hela tiden. Kabeln till PC2 går under kontorsstolen, om det spelar någon roll.',
      mal: 'PC2 ska nå routern utan att tappa paket.',
      efter: function (v) { v.pc2.portar[0].kabel.tappaVar = 5; },
      krav: [
        { text: 'Tio pingar från PC2 till routern får tio svar', test: function (v) { return T.pingar(v.pc2, '192.168.1.1', 10) === 10; } },
        { text: 'PC2 kan öppna www.exempel.se', test: function (v) { return T.surfa(v.pc2, 'www.exempel.se'); } }
      ],
      ledtradar: [
        'Ett fel som kommer och går syns inte på en enda ping. Skicka många: ping -n 10 192.168.1.1',
        'PC2 tappar paket redan till routern, alltså i sitt eget nät. PC1 gör det inte. Vad har PC2 som PC1 inte delar?',
        'Kabeln mellan PC2 och switchen är skadad. Klicka på PC2, öppna Inställningar och byt kabeln mot en ny.'
      ],
      forklaring: [
        'Kabeln till PC2 var skadad (stolen har rullat över den) och tappade var femte ram.',
        'Länken var uppe och ipconfig såg helt normalt ut. Felet syntes bara som "Request timed out" då och då. Sådana fel hittar man genom att skicka många pingar och titta på procenten i "Lost".',
        'Att felet fanns redan mellan PC2 och routern, och att PC1 var felfri, pekade ut det enda som var unikt för PC2: kabeln och porten.'
      ],
      snabbast: ['ping -n 10 192.168.1.1  →  Lost > 0%', 'samma test från PC1  →  0% loss', 'byt kabel'],
      aplus: 'Core 1: "intermittent connectivity" och paketförlust beror ofta på kabel, kontakt eller störningar. Verktyg i verkligheten: kabeltestare. Byt mot en kabel du vet fungerar.',
      losning: function (v) { v.n.kopplaUr(v.pc2.portar[0].kabel); v.n.koppla(v.pc2, v.sw); }
    },

    {
      id: 'switch-strom', niva: 2, mall: 'kontor', bokstav: 'C', start: 'pc1',
      titel: 'Hela kontoret är nere',
      fran: 'Chefen',
      arende: 'INGEN kommer åt NÅGOT. Inte internet, inte intranätet, inte skrivaren. Det var så här när vi kom i morse. Städfirman var här i natt.',
      mal: 'Alla tre datorerna ska kunna öppna www.exempel.se och intranet.lan.',
      efter: function (v) { v.n.strom(v.sw, false); },
      krav: [{ text: 'PC1, PC2 och PC3 kan öppna www.exempel.se och intranet.lan', test: allaSurfar(['www.exempel.se', 'intranet.lan']) }],
      ledtradar: [
        'När ALLA har samma fel samtidigt ligger felet i något de delar. Vad säger ipconfig på en av datorerna?',
        '"Media disconnected" på alla datorer, fast kablarna sitter i. Vad sitter i andra änden av allas kablar?',
        'Switchen är avstängd (någon har dragit ur strömmen). Klicka på switchen och slå på den.'
      ],
      forklaring: [
        'Switchen hade ingen ström. Städaren behövde eluttaget till dammsugaren.',
        'Alla datorer visade "Media disconnected", trots att kablarna satt i. En länk kräver att utrustningen i BÅDA ändar är igång.',
        'Tumregel: en användare med problem, börja hos användaren. Alla med samma problem, börja med det gemensamma: switch, router, server, internet.'
      ],
      snabbast: ['ipconfig på två datorer  →  Media disconnected på båda', 'följ kablarna till switchen', 'kolla ström och lampor'],
      aplus: 'Felsökningssteg 1 (Identify the problem): fråga hur många som drabbas. Omfattningen avgör var du börjar leta.',
      losning: function (v) { v.n.strom(v.sw, true); }
    },

    {
      id: 'dns-cache', niva: 2, mall: 'hem', bokstav: 'N', start: 'pc1',
      titel: 'Fungerar på den andra datorn',
      fran: 'Olle, hemma',
      arende: 'www.exempel.se går inte att öppna på PC1. På PC2 fungerar den fint, och allt annat fungerar på PC1. Jag läste att Exempel AB bytte webbhotell i går.',
      mal: 'PC1 ska kunna öppna www.exempel.se.',
      efter: function (v) { v.pc1.dnsCache['www.exempel.se'] = '93.184.216.99'; },
      krav: [{ text: 'PC1 kan öppna www.exempel.se', test: function (v) { return T.surfa(v.pc1, 'www.exempel.se'); } }],
      ledtradar: [
        'Jämför: kör ping www.exempel.se på både PC1 och PC2. Titta på adressen inom hakparenteserna.',
        'PC1 pingar en annan adress än PC2. Kör nslookup www.exempel.se på PC1. nslookup frågar alltid servern på nytt. Var kommer då den andra adressen ifrån?',
        'PC1 minns den gamla adressen i sin DNS-cache. Se den med ipconfig /displaydns och töm den med ipconfig /flushdns.'
      ],
      forklaring: [
        'PC1 hade den gamla adressen till www.exempel.se sparad i sin DNS-cache. Sajten hade flyttat till en ny adress.',
        'Windows sparar svar från DNS en stund för att slippa fråga varje gång. När en sajt flyttar kan en dator som nyligen besökt den fortsätta gå till den gamla adressen.',
        'Ledtråden var att ping och nslookup visade OLIKA adresser. ping använder cachen, nslookup frågar DNS-servern direkt.'
      ],
      snabbast: ['ping www.exempel.se  →  [93.184.216.99]', 'nslookup www.exempel.se  →  93.184.216.34', 'ipconfig /flushdns'],
      aplus: 'Core 2: ipconfig /flushdns tömmer DNS-cachen, /displaydns visar den. Klassisk åtgärd när "sidan fungerar för alla andra".',
      losning: function (v, K) { K(v.pc1, 'ipconfig /flushdns'); }
    },

    {
      id: 'brandvagg', niva: 2, mall: 'hem', bokstav: '+', start: 'pc1',
      titel: 'Vissa sidor fungerar',
      fran: 'Anna, förälder',
      arende: 'Sedan jag slog på "föräldrakontroll" i routern fungerar bara vissa sidor. http://www.exempel.se går bra, men https://www.exempel.se laddar i evighet. Banken och skolplattformen fungerar inte alls.',
      mal: 'PC1 ska kunna öppna https://www.exempel.se.',
      fore: function (v) { v.router.blockera.push({ proto: 'TCP', port: 443 }); },
      krav: [{ text: 'PC1 kan öppna https://www.exempel.se', test: function (v) { return T.surfa(v.pc1, 'https://www.exempel.se'); } }],
      ledtradar: [
        'Hela minnesregeln går igenom: ping och DNS fungerar. Då är det dags för nästa fråga: vilken PORT är det som inte fungerar?',
        'http använder TCP-port 80 och https port 443. Testa båda: tnc www.exempel.se -port 80 och tnc www.exempel.se -port 443',
        'Port 443 får aldrig något svar. Något på vägen slänger paketen. Titta på brandväggsreglerna i routern och ta bort regeln för TCP 443.'
      ],
      forklaring: [
        'Routerns brandvägg blockerade TCP-port 443, alltså all https-trafik.',
        'Ping (ICMP), DNS (UDP 53) och http (TCP 80) gick igenom, så nätverket såg friskt ut. Men nästan alla sidor använder https i dag.',
        'Skillnaden mellan "timed out" och "refused" är viktig: en stängd port svarar direkt med RST (refused). En brandvägg som slänger paketen ger ingenting alls (timeout).'
      ],
      snabbast: ['ping www.exempel.se  →  svar', 'tnc www.exempel.se -port 80  →  True', 'tnc www.exempel.se -port 443  →  False'],
      aplus: 'Core 1: portnummer du ska kunna utantill, bland annat 80 (HTTP), 443 (HTTPS), 53 (DNS), 67/68 (DHCP), 25 (SMTP), 3389 (RDP). Core 2: brandväggsregler.',
      losning: function (v) { v.router.blockera = []; }
    },

    {
      id: 'ping-blockad', niva: 2, mall: 'hem', bokstav: '+', start: 'pc1',
      titel: 'Hemsidan är nere! Eller?',
      fran: 'Kunden Exempel AB',
      arende: 'Vår hemsida www.exempel.se är NERE! Jag pingade den själv och får bara "Request timed out". Ring webbhotellet nu!',
      mal: 'Ta reda på hur det egentligen står till, och välj vad du svarar kunden.',
      fore: function (v) { v.webb.svararPaPing = false; },
      krav: [],
      fraga: {
        text: 'Vad svarar du kunden?',
        val: [
          { text: 'Servern är nere. Den svarar inte på ping, så jag ringer webbhotellet.',
            svar: 'Inte riktigt. Att ping inte svarar bevisar inte att servern är nere. Testa det kunden egentligen bryr sig om: går sidan att öppna?' },
          { text: 'Hemsidan fungerar. Servern svarar på port 443, men den är inställd på att inte svara på ping.', ratt: true,
            svar: 'Rätt. Sidan går att öppna, och tnc mot port 443 lyckas. Många servrar och brandväggar slänger ping med flit.' },
          { text: 'Det är fel på DNS. Namnet www.exempel.se går inte att slå upp.',
            svar: 'Nej. ping skrev ut adressen inom hakparenteser, så namnet gick att slå upp. nslookup visar samma sak.' },
          { text: 'Vår egen router blockerar trafiken till servern.',
            svar: 'Nej. tracert visar att paketen kommer förbi routern och ända fram till leverantören. Och sidan går att öppna.' }
        ]
      },
      ledtradar: [
        'Kunden har rätt i att ping inte svarar. Men vad är det kunden egentligen vill ska fungera?',
        'Öppna sidan i Webbläsaren, eller testa porten: tnc www.exempel.se -port 443',
        'Sidan går att öppna. Servern svarar alltså, bara inte på ping.'
      ],
      forklaring: [
        'Webbservern fungerade hela tiden. Den var bara inställd på att inte svara på ping (ICMP echo).',
        'Ping är ett bra första test, men det testar bara ping. Ett uteblivet svar kan betyda att servern är nere, att en brandvägg slänger ICMP, eller att vägen dit är bruten. Du måste testa själva tjänsten för att veta.',
        'Windows egen brandvägg gör samma sak: en nyinstallerad Windows-dator svarar ofta inte på ping från andra nät.'
      ],
      snabbast: ['ping www.exempel.se  →  Request timed out', 'tnc www.exempel.se -port 443  →  TcpTestSucceeded : True', 'öppna sidan i webbläsaren'],
      aplus: 'Felsökningssteg 3 (Test the theory): bekräfta teorin innan du agerar. "Ping svarar inte" är ett symptom, inte en diagnos.',
      losning: function () { return 1; }
    },

    {
      id: 'pool-slut', niva: 2, mall: 'kontor', bokstav: 'A', start: 'pc3',
      titel: 'Den nya kollegan',
      fran: 'Lena, kontorschef',
      arende: 'Vi har anställt en ny kollega. Hennes dator (PC3) kommer inte ut på nätet, varken internet eller intranätet. De två andra datorerna fungerar som vanligt. Konsulten som satte upp nätet sa att det var "lagom stort för oss två".',
      mal: 'Alla tre datorerna ska kunna öppna www.exempel.se och intranet.lan.',
      fore: function (v) { v.router.dhcpServer.slut = '192.168.1.101'; },
      krav: [{ text: 'PC1, PC2 och PC3 kan öppna www.exempel.se och intranet.lan', test: allaSurfar(['www.exempel.se', 'intranet.lan']) }],
      ledtradar: [
        'Kör ipconfig på PC3 och jämför med PC1. Vad är det för adress PC3 har?',
        'PC3 har en APIPA-adress (169.254). DHCP-servern finns och fungerar för de andra. Kör ipconfig /renew på PC3 och läs vad routern säger i händelselistan.',
        'Poolen i routern räcker bara till två adresser (192.168.1.100 till 101). Gör den större, till exempel till 192.168.1.150, och kör ipconfig /renew på PC3.'
      ],
      forklaring: [
        'DHCP-poolen var för liten: bara två adresser, och båda var utlånade. Den tredje datorn fick ingen.',
        'PC3 gjorde då som Windows alltid gör utan DHCP-svar: hittade på en APIPA-adress (169.254.x.x). Symptomet är detsamma som när DHCP-servern är helt nere, men här fungerade de andra datorerna.',
        'Det här kallas "DHCP scope exhaustion". Det händer i verkligheten när det kommer många gäster med mobiler, eller när lånetiden är för lång.'
      ],
      snabbast: ['ipconfig på PC3  →  169.254.x.x', 'ipconfig /renew  →  unable to contact your DHCP server', 'kolla poolen i routern'],
      aplus: 'Core 1: DHCP scope, lease och reservation. APIPA på EN dator när andra fungerar: tänk på slut i poolen, eller kabel/port för just den datorn.',
      losning: function (v, K) { v.router.dhcpServer.slut = '192.168.1.150'; K(v.pc3, 'ipconfig /renew'); }
    },

    /* ===== Nivå 3 ===== */
    {
      id: 'fel-mask', niva: 3, mall: 'kontor', bokstav: 'A', start: 'pc2',
      titel: 'Mötet fungerar, inget annat',
      fran: 'Petra, ekonomi',
      arende: 'PC2 kan inte öppna intranätet och inga hemsidor. Men videomötet jag sitter i just nu fungerar?! PC1 och PC3 har inga problem. IT-killen som slutade satte en fast adress på min dator för bokföringsprogrammets skull.',
      mal: 'PC2 ska kunna öppna www.exempel.se och intranet.lan.',
      fore: function (v) { v.pc2.dhcpKlient = false; v.pc2.sattStatisk('192.168.1.50', '255.255.0.0', '192.168.1.1', ['192.168.2.10']); },
      krav: [{ text: 'PC2 kan öppna www.exempel.se och intranet.lan', test: function (v) { return T.surfa(v.pc2, 'www.exempel.se') && T.surfa(v.pc2, 'intranet.lan'); } }],
      ledtradar: [
        'Gå igenom minnesregeln på PC2. Gateway och internet svarar (ping 8.8.8.8), men namn går inte att slå upp. Pinga DNS-servern som ipconfig /all visar.',
        'DNS-servern 192.168.2.10 ger "Destination host unreachable" från PC2:s egen adress. PC2 försöker alltså nå servern DIREKT, utan att gå via routern. Varför tror PC2 att servern ligger i samma nät? Jämför ipconfig med PC1, rad för rad.',
        'Masken på PC2 är 255.255.0.0. Då räknas hela 192.168.x.x som "mitt nät". Ändra masken till 255.255.255.0.'
      ],
      forklaring: [
        'PC2 hade fel subnätmask: 255.255.0.0 i stället för 255.255.255.0.',
        'Med den masken trodde PC2 att servernätet 192.168.2.x låg i samma nät som den själv. Den försökte därför nå DNS-servern direkt med ARP i stället för att skicka paketen till routern. Ingen svarade, för servern sitter på andra sidan routern.',
        'Internet fungerade, eftersom adresser som 8.8.8.8 ligger utanför även den för stora masken och gick via gatewayn som de skulle. Videomötet höll redan på och behövde inga nya namnuppslag. Det är därför fel mask är lurigt: bara VISSA adresser drabbas.'
      ],
      snabbast: ['ping 8.8.8.8  →  svar', 'ping 192.168.2.10  →  Destination host unreachable (från egen adress)', 'ipconfig  →  Subnet Mask 255.255.0.0'],
      aplus: 'Core 1: masken avgör vad datorn tror är "lokalt". Fel mask ger fel som bara gäller vissa adresser. Räkna på det i subnät-räknaren: 192.168.1.50/16 mot 192.168.2.10.',
      losning: function (v) { v.pc2.sattStatisk('192.168.1.50', MASK, '192.168.1.1', ['192.168.2.10']); }
    },

    {
      id: 'dhcp-dns', niva: 3, mall: 'kontor', bokstav: 'N', start: 'pc1',
      titel: 'Efter konsultens besök',
      fran: 'Lena, kontorschef',
      arende: 'En konsult "städade i routern" i fredags. I dag kan ingen surfa och intranätet går inte att öppna. Skrivaren fungerar om man skriver in dess adress.',
      mal: 'Alla tre datorerna ska kunna öppna www.exempel.se och intranet.lan, och fortfarande få sina inställningar av DHCP.',
      fore: function (v) { v.router.dhcpServer.dns = ['192.168.2.11']; },
      krav: [
        { text: 'PC1, PC2 och PC3 kan öppna www.exempel.se och intranet.lan', test: allaSurfar(['www.exempel.se', 'intranet.lan']) },
        { text: 'Datorerna får sina inställningar från DHCP', test: function (v) { return v.datorer.every(function (d) { return d.dhcpKlient && d.dhcp.lage === 'bunden'; }); } }
      ],
      ledtradar: [
        'Alla har samma fel, så det är något gemensamt. Hur långt kommer du i minnesregeln från PC1?',
        'ping 8.8.8.8 svarar men inga namn fungerar: DNS. ipconfig /all visar vilken DNS-server datorn använder, och vem som gav den inställningen. Finns den servern? Pinga den.',
        'DHCP-servern (routern) delar ut DNS-servern 192.168.2.11. Kontorets DNS finns på 192.168.2.10. Rätta det i routerns DHCP-inställningar och kör ipconfig /renew på alla tre datorerna.'
      ],
      forklaring: [
        'Routerns DHCP-server delade ut fel DNS-server till alla datorer: 192.168.2.11 i stället för 192.168.2.10.',
        'Varje dator som fick sin adress av DHCP fick också felet. Därför drabbades alla på en gång, fast ingen hade rört datorerna.',
        'Felet lagas på ETT ställe, i DHCP-servern. Att skriva in rätt DNS för hand på varje dator hade fungerat för stunden, men nästa dator som ansluts får samma fel igen. Efter rättningen behövs ipconfig /renew för att datorerna ska hämta de nya inställningarna.'
      ],
      snabbast: ['ping 8.8.8.8  →  svar', 'ipconfig /all  →  DNS Servers 192.168.2.11, DHCP Server 192.168.1.1', 'ping 192.168.2.11  →  inget svar'],
      aplus: 'Core 1: DHCP delar ut mer än adressen: mask, gateway och DNS ("scope options"). Fel där sprids till alla klienter. Laga grundorsaken, inte symptomet på varje dator.',
      losning: function (v, K) { v.router.dhcpServer.dns = ['192.168.2.10']; v.datorer.forEach(function (d) { K(d, 'ipconfig /renew'); }); }
    },

    {
      id: 'nat-av', niva: 3, mall: 'hem', bokstav: 'I', start: 'pc1',
      titel: 'Bättre ping i spel',
      fran: 'Theo, 14 år',
      arende: 'Jag ändrade några saker i routern för att få bättre ping i spel. Nu funkar inget internet på någon dator. Jag lovar att jag bara klickade ur EN ruta.',
      mal: 'PC1 och PC2 ska kunna öppna www.exempel.se.',
      fore: function (v) { v.router.natUt = null; },
      krav: [{ text: 'PC1 och PC2 kan öppna www.exempel.se', test: allaSurfar(['www.exempel.se']) }],
      ledtradar: [
        'Gå igenom minnesregeln. Routern svarar, men ping 8.8.8.8 ger "Request timed out". Kör tracert 8.8.8.8 och se hur långt det går.',
        'Routern svarar på hopp 1, sedan blir det tyst. Pausa, skicka en enda ping (ping -n 1 8.8.8.8) och följ paketet steg för steg. Kommer det fram? Vad händer med svaret? Läs vad ISP skriver i händelselistan.',
        'ISP:n har ingen väg tillbaka till 192.168.1.x, för det är en privat adress. Routern ska byta ut den mot sin egen publika adress. Det heter NAT, och den rutan är urklickad. Slå på NAT i routern.'
      ],
      forklaring: [
        'NAT var avstängt i routern.',
        'Adresser som börjar på 192.168 är privata och får inte finnas på internet. Routern ska därför byta avsändaradressen till sin egen publika adress på vägen ut, och byta tillbaka på vägen in. Utan NAT kom paketen FRAM till 8.8.8.8, men svaret skulle till 192.168.1.100 och dit har internet ingen väg.',
        'Lägg märke till att nslookup fungerade hela tiden. DNS-frågorna skickas vidare av routern själv, från routerns egen publika adress. Fel av det här slaget, där paketen kommer fram men svaren försvinner, hittar man bara genom att följa paketet hela vägen.'
      ],
      snabbast: ['ping 192.168.1.1  →  svar', 'tracert 8.8.8.8  →  hopp 1 svarar, sedan * * *', 'följ en ping i händelselistan: "ISP: Har ingen rutt till 192.168.1.100"'],
      aplus: 'Core 1: privata adresser (10.x, 172.16-31.x, 192.168.x) och varför NAT/PAT behövs. Routern har en publik adress på WAN-sidan som alla på insidan delar.',
      losning: function (v) { v.router.natUt = 1; }
    },

    {
      id: 'ip-konflikt', niva: 3, mall: 'kontor', bokstav: 'A', start: 'pc2',
      titel: 'Skrivaren som fungerar ibland',
      fran: 'Petra, ekonomi',
      arende: 'Utskrifterna försvinner. Ibland kommer de, ibland inte. Skrivaren byttes ut i förra veckan, och han som installerade den sa att han gav den en "lätt adress att komma ihåg".',
      mal: 'Skrivaren ska ha en egen adress som ingen annan kan få, och PC2 ska nå skrivare.lan på port 9100.',
      fore: function (v) {
        v.skrivare.sattStatisk('192.168.1.100', MASK, '192.168.1.1', ['192.168.2.10']);
        v.server.dnsServer.poster['skrivare.lan'] = '192.168.1.100';
      },
      krav: [
        { text: 'Skrivaren och datorerna har olika adresser', test: function (v) {
          var s = v.skrivare.granssnitt[0].ip;
          return !!s && v.datorer.every(function (d) { return d.granssnitt[0].ip !== s; });
        } },
        { text: 'Skrivarens adress ligger utanför DHCP-poolen', test: function (v) {
          var s = LABB.ip.tillTal(v.skrivare.granssnitt[0].ip), d = v.router.dhcpServer;
          return s !== null && (s < LABB.ip.tillTal(d.start) || s > LABB.ip.tillTal(d.slut));
        } },
        { text: 'PC2 når skrivare.lan på port 9100 (och namnet pekar på skrivaren)', test: function (v) {
          return T.namn(v.pc2, 'skrivare.lan') === v.skrivare.granssnitt[0].ip && T.port(v.pc2, 'skrivare.lan', 9100);
        } },
        { text: 'PC1 kan fortfarande öppna www.exempel.se', test: function (v) { return T.surfa(v.pc1, 'www.exempel.se'); } }
      ],
      ledtradar: [
        'Testa skrivarens port flera gånger från PC2: tnc skrivare.lan -port 9100. Titta sedan på arp -a. Kör också ipconfig på de andra datorerna och läs raden med adressen noga.',
        'PC1 visar "(Duplicate)" efter sin adress. Två enheter har samma IP-adress: skrivaren har en FAST adress som ligger mitt i DHCP-poolen, och routern har lånat ut samma adress till PC1.',
        'Ge skrivaren en fast adress utanför poolen (poolen är 192.168.1.100 till 150, så till exempel 192.168.1.20). Rätta sedan DNS-posten skrivare.lan på servern, och kör ipconfig /flushdns på PC2 och ipconfig /renew på PC1.'
      ],
      forklaring: [
        'Skrivaren hade den fasta adressen 192.168.1.100, som ligger i DHCP-poolen. Routern visste inte om det och lånade ut samma adress till PC1. Det är en IP-konflikt.',
        'När PC2 frågade "vem har 192.168.1.100?" svarade både skrivaren och PC1. Vilken som vann varierade, så utskrifterna hamnade ibland hos PC1 (som svarade "ingen lyssnar på port 9100") och ibland hos skrivaren. Därav "ibland fungerar det".',
        'Regeln: fasta adresser ska ligga UTANFÖR DHCP-poolen, eller så gör man en reservation i DHCP-servern. Och när en adress ändras måste DNS-posten följa med, och gamla svar tömmas ur cachen.'
      ],
      snabbast: ['ipconfig på PC1  →  (Duplicate)', 'arp -a på PC2 efter två försök  →  MAC-adressen för .100 ändras', 'jämför skrivarens adress med DHCP-poolen'],
      aplus: 'Core 1: "IP address conflict" och "duplicate IP". Lösningen är statiska adresser utanför scopet eller DHCP-reservationer. Skrivare och servrar ska alltid ha fasta eller reserverade adresser.',
      losning: function (v, K) {
        v.skrivare.sattStatisk('192.168.1.20', MASK, '192.168.1.1', ['192.168.2.10']);
        v.server.dnsServer.poster['skrivare.lan'] = '192.168.1.20';
        K(v.pc2, 'ipconfig /flushdns');
        K(v.pc1, 'ipconfig /renew');
      }
    },

    {
      id: 'falsk-dhcp', niva: 3, mall: 'kontor', bokstav: '+', start: 'pc1',
      titel: 'Efter lunch',
      fran: 'Chefen',
      arende: 'Efter lunch tappade alla internet och intranätet. Före lunch fungerade allt. Det enda nya jag vet om är att praktikanten ville ha bättre wifi till sin mobil.',
      mal: 'Alla tre datorerna ska kunna öppna www.exempel.se och intranet.lan, med adresser från kontorets riktiga DHCP-server.',
      fore: function (v) {
        var r = v.n.lagg(LABB.router('Wifi-router', ['LAN', 'WAN']));
        r.x = 300; r.y = 70;
        r.sattKort(0, '10.0.0.1', MASK);
        r.dhcpServer = { gr: 0, pa: true, start: '10.0.0.50', slut: '10.0.0.99', mask: MASK, gateway: '10.0.0.1', dns: ['10.0.0.1'] };
        v.n.koppla([r, 0], [v.sw, 5]);
        v.wifi = r;
      },
      krav: [
        { text: 'PC1, PC2 och PC3 kan öppna www.exempel.se och intranet.lan', test: allaSurfar(['www.exempel.se', 'intranet.lan']) },
        { text: 'Datorerna har fått sina adresser av kontorets DHCP-server (192.168.1.1)', test: function (v) {
          return v.datorer.every(function (d) { return d.dhcpKlient && d.dhcp.lage === 'bunden' && d.dhcp.server === '192.168.1.1'; });
        } }
      ],
      ledtradar: [
        'Kör ipconfig /all på en dator. Stämmer adressen, gatewayn och DHCP-servern med hur kontoret ska se ut (192.168.1.x)?',
        'Datorerna har adresser i 10.0.0.x, och "DHCP Server" är 10.0.0.1. Det finns alltså EN TILL DHCP-server i nätet, och den svarar snabbast. Vilken enhet är det? arp -a ger dess MAC-adress, och switchens tabell visar vilken port den sitter i.',
        'Praktikantens wifi-router sitter i switchen med sin LAN-port och delar ut egna adresser. Dra ur dess kabel (eller stäng av dess DHCP-server) och kör ipconfig /renew på alla tre datorerna.'
      ],
      forklaring: [
        'En privat wifi-router var inkopplad i kontorets switch med sin LAN-port. Dess DHCP-server svarade på datorernas frågor före kontorets egen, och delade ut adresser i fel nät med sig själv som gateway.',
        'Det kallas en "rogue DHCP server". Datorn tar det första erbjudande den får och kan inte veta vilken server som är den riktiga. Wifi-routern hade ingen internetkabel, så all trafik gick in i en återvändsgränd.',
        'Spårningen är värd att kunna: ipconfig /all visar DHCP-serverns IP, arp -a ger dess MAC-adress, och switchens MAC-tabell visar vilken port den adressen sitter i. Sedan följer man kabeln.'
      ],
      snabbast: ['ipconfig /all  →  10.0.0.x och DHCP Server 10.0.0.1', 'arp -a  →  MAC-adressen för 10.0.0.1', 'switchens tabell  →  vilken port'],
      aplus: 'Core 2 (säkerhet): obehörig utrustning i nätet. Skydd i verkligheten: DHCP snooping och portsäkerhet i switchen, och en policy för egen utrustning. Core 1: DHCP-processen DORA.',
      losning: function (v, K) { v.n.kopplaUr(v.wifi.portar[0].kabel); v.datorer.forEach(function (d) { K(d, 'ipconfig /renew'); }); }
    },

    {
      id: 'fel-post', niva: 3, mall: 'kontor', bokstav: 'N', start: 'pc1',
      titel: 'Intranätet är borta',
      fran: 'Lena, kontorschef',
      arende: 'Ingen kan öppna intranätet (intranet.lan) sedan konsulten "gick igenom DNS-servern". Internet fungerar bra för alla.',
      mal: 'Alla tre datorerna ska kunna öppna intranet.lan.',
      fore: function (v) { v.server.dnsServer.poster['intranet.lan'] = '192.168.2.100'; },
      krav: [{ text: 'PC1, PC2 och PC3 kan öppna intranet.lan', test: allaSurfar(['intranet.lan']) }],
      ledtradar: [
        'Internet fungerar, så kabel, adress, gateway och DNS-servern är i ordning. Felet gäller ett enda namn. Vad svarar nslookup intranet.lan?',
        'DNS svarar 192.168.2.100. Svarar den adressen på ping? Vilken adress har servern där intranätet faktiskt ligger? Klicka på servern och titta.',
        'DNS-posten intranet.lan pekar på 192.168.2.100, men servern har 192.168.2.10. Rätta posten i serverns DNS-inställningar. Datorer som redan har slagit upp namnet behöver ipconfig /flushdns.'
      ],
      forklaring: [
        'DNS-posten för intranet.lan pekade på fel adress: 192.168.2.100 i stället för 192.168.2.10.',
        'DNS-servern fungerade och svarade snabbt och säkert, bara med fel svar. Därför såg nslookup ut att lyckas. Man måste jämföra svaret med var tjänsten faktiskt finns.',
        'Efter rättningen kan datorer som nyss frågade ha det gamla svaret kvar i sin cache. ipconfig /flushdns tömmer den.'
      ],
      snabbast: ['nslookup intranet.lan  →  192.168.2.100', 'ping 192.168.2.100  →  inget svar', 'ping 192.168.2.10  →  svar (där är servern)'],
      aplus: 'Core 1: DNS-poster. En A-post kopplar ett namn till en IPv4-adress. Andra du ska känna igen: AAAA (IPv6), CNAME (alias), MX (mejl), TXT.',
      losning: function (v, K) {
        v.server.dnsServer.poster['intranet.lan'] = '192.168.2.10';
        v.datorer.forEach(function (d) { K(d, 'ipconfig /flushdns'); });
      }
    },

    {
      id: 'mandag', niva: 3, mall: 'kontor', bokstav: '+', start: 'pc1',
      titel: 'Måndag morgon',
      fran: 'Fyra lappar på din skärm',
      arende: 'Lapp 1: "PC1 har inget nät alls." Lapp 2: "Ingen kommer åt banken eller intranätet. Vanliga gamla http-sidor går." Lapp 3: "Skrivaren svarar inte." Lapp 4: "PC2 är extra trasig, den kommer inte ut alls. /Petra". Det finns fyra olika fel. Ta dem ett i taget.',
      mal: 'Alla tre datorerna ska kunna öppna https://www.exempel.se och intranet.lan, och nå skrivare.lan på port 9100.',
      fore: function (v) {
        v.pc2.dhcpKlient = false;
        v.pc2.sattStatisk('192.168.1.60', MASK, '192.168.1.254', ['192.168.2.10']);
        v.router.blockera.push({ proto: 'TCP', port: 443 });
      },
      efter: function (v) {
        v.n.kopplaUr(v.pc1.portar[0].kabel);
        v.n.strom(v.skrivare, false);
      },
      krav: [
        { text: 'PC1, PC2 och PC3 kan öppna https://www.exempel.se', test: allaSurfar(['https://www.exempel.se']) },
        { text: 'PC1, PC2 och PC3 kan öppna intranet.lan', test: allaSurfar(['intranet.lan']) },
        { text: 'Alla tre når skrivare.lan på port 9100', test: function (v) { return v.datorer.every(function (d) { return T.port(d, 'skrivare.lan', 9100); }); } }
      ],
      ledtradar: [
        'Börja med det som drabbar flest (lapp 2), det brukar vara ett enda gemensamt fel. Ta sedan en dator i taget med minnesregeln från början.',
        'Lapp 2 handlar om en port: https är TCP 443. Lapp 1 och lapp 3 är båda C-fel (kabel och ström). Lapp 4: jämför ipconfig på PC2 med PC3.',
        'De fyra felen: PC1:s kabel är ur. Routern blockerar TCP 443. Skrivaren är avstängd. PC2 har fel default gateway (ska vara 192.168.1.1).'
      ],
      forklaring: [
        'Fyra fel på en gång: en urdragen kabel (PC1), en brandväggsregel som stoppade TCP 443 (routern), en avstängd skrivare och en fel default gateway (PC2).',
        'Flera fel samtidigt löser man genom att hålla isär dem. Fråga för varje symptom: gäller det en, eller alla? Det som gäller alla har en gemensam orsak. Det som gäller en dator hittar du med minnesregeln på just den datorn.',
        'Ändra en sak i taget och testa efter varje ändring. Annars vet du inte vad som lagade vad, och du kan inte skriva en vettig anteckning efteråt.'
      ],
      snabbast: ['lapp 2: tnc www.exempel.se -port 443 från PC3  →  False', 'lapp 1: ipconfig  →  Media disconnected', 'lapp 3: ping skrivare.lan, titta på skrivaren', 'lapp 4: ipconfig  →  gateway .254'],
      aplus: 'Hela metoden: I Enjoy Tacos Every Visit Downtown (Identify, Establish theory, Test, Establish plan, Verify, Document). "Verify full system functionality" betyder att testa ALLT igen när du är klar, inte bara det sista du lagade.',
      losning: function (v) {
        v.n.koppla(v.pc1, v.sw);
        v.router.blockera = [];
        v.n.strom(v.skrivare, true);
        v.pc2.sattStatisk('192.168.1.60', MASK, '192.168.1.1', ['192.168.2.10']);
      }
    },

    /* ================================================================
       VERSION 2: tre teman med A+ Core 1-frågor. DHCP, DNS och portar.
       Uppdragen har "tema", och visas i egna rutor på startsidan.
       ================================================================ */

    /* ===== Tema DHCP ===== */
    {
      id: 'dora', niva: 1, tema: 'dhcp', mall: 'hem', bokstav: '', start: 'pc1',
      titel: 'DORA: så får datorn sin adress',
      fran: 'Labbet',
      arende: 'Inget är trasigt. Du ska se med egna ögon hur en dator får sin IP-adress av DHCP. Det sker i fyra steg som kallas DORA: Discover, Offer, Request, Ack. Sätt gärna hastigheten på Långsam, så hinner du se de lila paketen.',
      mal: 'Gör alla stegen i listan.',
      guide: [
        { text: 'Skriv ipconfig /all på PC1. Leta upp raderna DHCP Enabled och DHCP Server. Vem gav PC1 sin adress?',
          klar: function (h) { return korde(h, 'PC1', /^ipconfig\s*\/all$/i); } },
        { text: 'Skriv ipconfig /release. PC1 lämnar tillbaka adressen (ett DHCP Release-paket). Titta: nu har datorn ingen IPv4-adress alls.',
          klar: function (h) { return korde(h, 'PC1', /^ipconfig\s*\/release$/i); } },
        { text: 'Skriv ping 8.8.8.8. Utan adress kommer datorn ingenstans ("transmit failed").',
          klar: function (h) { return korde(h, 'PC1', /^ping\s+(-n\s+\d+\s+)?8\.8\.8\.8$/i); } },
        { text: 'Skriv ipconfig /renew och följ de fyra lila paketen: Discover (till alla), Offer, Request och Ack.',
          klar: function (h) { return korde(h, 'PC1', /^ipconfig\s*\/renew$/i); } },
        { text: 'Klicka på ett lila DHCP-paket i händelselistan. I paketinspektören ser du att Discover skickas från 0.0.0.0 till 255.255.255.255. Datorn har ju ingen adress än, så den ropar till alla.',
          klar: function (h) { return h.some(function (x) { return x.paket; }); } },
        { text: 'Skriv getmac på PC1. Klicka sedan på Router, fliken Tabeller, och leta upp PC1:s MAC-adress under DHCP-lån. Så vet servern vem som har vilken adress.',
          klar: function (h) { return korde(h, 'PC1', /^getmac$/i); } }
      ],
      krav: [],
      ledtradar: [
        'Terminalen finns under kartan när du har klickat på PC1.',
        'Hinner du inte se paketen? Pausa, och tryck Steg för att gå ett hopp i taget.',
        'Discover och Request skickas till alla (broadcast), eftersom datorn inte har någon adress än. Offer och Ack kommer från servern.'
      ],
      forklaring: [
        'DORA: Discover ("finns det någon DHCP-server här?"), Offer ("du kan få 192.168.1.100"), Request ("ja tack, jag tar den") och Ack ("den är din").',
        'Discover och Request går till broadcast-adressen 255.255.255.255 från 0.0.0.0. Därför fungerar DHCP bara inom samma nät, om inte routern har en DHCP relay (IP helper) som skickar vidare ropen.',
        'Servern skickar mer än adressen: mask, default gateway och DNS-servrar. Allt det heter "scope options". Ett fel där drabbar alla som frågar.'
      ],
      snabbast: ['ipconfig /all', 'ipconfig /release', 'ipconfig /renew'],
      aplus: 'Core 1: DHCP använder UDP port 67 (servern) och 68 (klienten). Kunna DORA, lease (lånet tar slut och förnyas), scope, exclusions och reservations. Får datorn 169.254.x.x (APIPA) svarade ingen DHCP-server.',
      losning: function () {}
    },

    {
      id: 'dhcp-gateway', niva: 2, tema: 'dhcp', mall: 'kontor', bokstav: 'G', start: 'pc1',
      titel: 'Den nya routern',
      fran: 'Lena, kontorschef',
      arende: 'Vi fick en ny router i går. Leverantören kopierade inställningarna från den gamla. I dag kommer ingen av oss ut på internet, och intranätet är också borta. Det enda som fungerar är skrivaren.',
      mal: 'Alla tre datorerna ska kunna öppna www.exempel.se och intranet.lan, och fortfarande få sina inställningar av DHCP.',
      fore: function (v) { v.router.dhcpServer.gateway = '192.168.1.254'; },
      krav: [
        { text: 'PC1, PC2 och PC3 kan öppna www.exempel.se och intranet.lan', test: allaSurfar(['www.exempel.se', 'intranet.lan']) },
        { text: 'Datorerna får sina inställningar från DHCP', test: function (v) { return v.datorer.every(function (d) { return d.dhcpKlient && d.dhcp.lage === 'bunden'; }); } }
      ],
      ledtradar: [
        'Alla datorer har samma fel, så leta efter något de delar. Gå igenom minnesregeln på PC1. Vilken bokstav är den första som inte fungerar?',
        'Adressen ser rätt ut, men vilken Default Gateway visar ipconfig? Finns det någon på den adressen (ping)? Jämför med routerns adress på kortet Kontor.',
        'DHCP-servern i routern delar ut gatewayn 192.168.1.254, men routern har 192.168.1.1. Rätta "Gateway att dela ut" i routerns DHCP-server och kör ipconfig /renew på alla tre.'
      ],
      forklaring: [
        'Routerns DHCP-server delade ut fel default gateway: 192.168.1.254 i stället för 192.168.1.1. Den gamla routern hade säkert .254.',
        'Allt som ligger utanför det egna nätet skickas till gatewayn. Det gäller både internet OCH servernätet 192.168.2.x, där intranätet och kontorets DNS finns. Därför slutade allt fungera, utom skrivaren, som ligger i samma nät som datorerna.',
        'Felet sitter på ett ställe (DHCP-servern) men syns på alla klienter. Laga det i servern och låt klienterna hämta nya inställningar med ipconfig /renew.'
      ],
      snabbast: ['ipconfig  →  Default Gateway 192.168.1.254', 'ping 192.168.1.254  →  Destination host unreachable', 'routerns DHCP-server: Gateway att dela ut'],
      aplus: 'Core 1: DHCP scope options. Option 3 = router (default gateway), option 6 = DNS-servrar. "Alla klienter får samma fel" pekar på DHCP-servern.',
      losning: function (v, K) { v.router.dhcpServer.gateway = '192.168.1.1'; v.datorer.forEach(function (d) { K(d, 'ipconfig /renew'); }); }
    },

    {
      id: 'dhcp-fel-nat', niva: 2, tema: 'dhcp', mall: 'hem', bokstav: 'A', start: 'pc2',
      titel: 'Efter återställningen',
      fran: 'Ali, hemma',
      arende: 'Jag tryckte på reset-knappen på routern för att den var seg, och sedan skrev jag in inställningarna igen efter en lapp. Nu har båda datorerna konstiga adresser och inget fungerar. Routerns sida (192.168.1.1) går inte heller att öppna.',
      mal: 'PC1 och PC2 ska kunna öppna www.exempel.se och få sina adresser av DHCP.',
      fore: function (v) {
        var s = v.router.dhcpServer;
        s.start = '192.168.0.100'; s.slut = '192.168.0.150'; s.gateway = '192.168.0.1';
      },
      krav: [
        { text: 'PC1 och PC2 kan öppna www.exempel.se', test: allaSurfar(['www.exempel.se']) },
        { text: 'Datorerna får sina adresser från DHCP', test: function (v) { return v.datorer.every(function (d) { return d.dhcpKlient && d.dhcp.lage === 'bunden'; }); } }
      ],
      ledtradar: [
        'Kör ipconfig på PC2. Adressen börjar inte på 169.254, så någon DHCP-server har svarat. Men i vilket nät ligger adressen?',
        'Datorerna har 192.168.0.x, men routern sitter i 192.168.1.0/24. Räkna gärna i subnät-räknaren: är 192.168.0.100/24 och 192.168.1.1 i samma nät?',
        'Poolen och gatewayn i routerns DHCP-server pekar på fel nät. Ändra till 192.168.1.100 - 192.168.1.150 och gateway 192.168.1.1, och kör ipconfig /renew på båda datorerna.'
      ],
      forklaring: [
        'Lappen var fel: DHCP-poolen var 192.168.0.100 till 150 och gatewayn 192.168.0.1, men routerns eget kort har 192.168.1.1.',
        'DHCP-servern svarade och delade glatt ut adresser, så det såg ut som att allt fungerade. Men en adress i 192.168.0.x kan inte prata direkt med 192.168.1.1, och gatewayn 192.168.0.1 finns inte. Datorerna blev isolerade.',
        'Poolen måste ligga i samma nät som routerns LAN-kort. Det är ett av de första ställena att titta på efter en fabriksåterställning, för 192.168.0.1 och 192.168.1.1 är de två vanligaste standardadresserna.'
      ],
      snabbast: ['ipconfig  →  192.168.0.100, gateway 192.168.0.1', 'ping 192.168.0.1  →  Destination host unreachable', 'jämför med routerns kort: 192.168.1.1'],
      aplus: 'Core 1: scope (pool) och subnät. Får datorn en adress men kan inte nå gatewayn ska du kontrollera att adress, mask och gateway hör till samma nät.',
      losning: function (v, K) {
        var s = v.router.dhcpServer;
        s.start = '192.168.1.100'; s.slut = '192.168.1.150'; s.gateway = '192.168.1.1';
        v.datorer.forEach(function (d) { K(d, 'ipconfig /renew'); });
      }
    },

    {
      id: 'reservation', niva: 3, tema: 'dhcp', mall: 'kontor', bokstav: 'A', start: 'pc1',
      titel: 'Skrivaren som flyttar',
      fran: 'Petra, ekonomi',
      arende: 'Vi har en ny skrivare. IT-firman sa att den "sköter sig själv med DHCP", och i fredags skrev de in dess adress i DNS. Efter strömavbrottet i helgen hittar ingen av oss skrivaren. Den är på och lampan lyser.',
      mal: 'Skrivaren ska få SAMMA adress varje gång, utan att någon skriver in en fast adress i skrivaren. Alla tre datorerna ska nå skrivare.lan på port 9100.',
      fore: function (v) {
        v.skrivare.dhcpKlient = true;                                        // skrivaren frågar DHCP
        v.server.dnsServer.poster['skrivare.lan'] = '192.168.1.120';         // adressen den hade i fredags
      },
      krav: [
        { text: 'Skrivaren får sin adress från DHCP (ingen fast adress i skrivaren)', test: function (v) { return v.skrivare.dhcpKlient && v.skrivare.dhcp.lage === 'bunden'; } },
        { text: 'DHCP-servern har en reservation för skrivarens MAC-adress, och skrivaren har fått just den adressen', test: function (v) {
          var res = (v.router.dhcpServer.reservationer || {})[v.skrivare.granssnitt[0].mac];
          return !!res && res === v.skrivare.granssnitt[0].ip;
        } },
        { text: 'PC1, PC2 och PC3 når skrivare.lan på port 9100', test: function (v) {
          return T.namn(v.pc1, 'skrivare.lan') === v.skrivare.granssnitt[0].ip && v.datorer.every(function (d) { return T.port(d, 'skrivare.lan', 9100); });
        } }
      ],
      ledtradar: [
        'Vad svarar nslookup skrivare.lan? Klicka sedan på skrivaren på kartan och titta under Tabeller. Vilken adress har den egentligen?',
        'DNS säger 192.168.1.120, men skrivaren har fått en annan adress efter omstarten. Med vanlig DHCP kan adressen byta varje gång. Lösningen heter reservation: "den här MAC-adressen ska alltid få den här adressen". Skrivarens MAC står i Tabeller.',
        'Klicka på Router, Inställningar, DHCP-server. Lägg till en reservation med skrivarens MAC och adressen 192.168.1.120. Starta sedan om skrivaren (Stäng av, Slå på) så att den frågar DHCP igen. Har någon dator redan slagit upp namnet: ipconfig /flushdns.'
      ],
      forklaring: [
        'Skrivaren fick sin adress med vanlig DHCP. Efter strömavbrottet fick den en annan adress än i fredags, men DNS-posten pekade kvar på den gamla.',
        'En DHCP-reservation kopplar en MAC-adress till en bestämd IP-adress. Skrivaren frågar fortfarande DHCP, men får alltid samma svar. Fördelen jämfört med en fast adress i själva skrivaren: allt sköts på ett ställe, och adressen kan aldrig krocka med poolen.',
        'Skrivare, servrar och annat som andra ska hitta behöver en adress som inte byts: antingen en reservation, eller en fast adress utanför poolen.'
      ],
      snabbast: ['nslookup skrivare.lan  →  192.168.1.120', 'skrivaren, Tabeller  →  annan adress och dess MAC', 'routerns DHCP-server: reservation för MAC'],
      aplus: 'Core 1: DHCP reservation (även kallat static DHCP) mot static IP. Reservationen görs i servern med klientens MAC-adress. Exclusions är adresser i scopet som servern aldrig lånar ut.',
      losning: function (v, K) {
        var s = v.router.dhcpServer;
        s.reservationer = s.reservationer || {};
        s.reservationer[v.skrivare.granssnitt[0].mac] = '192.168.1.120';
        v.n.strom(v.skrivare, false);
        v.n.strom(v.skrivare, true);
        v.n.korKlart();
      }
    },

    /* ===== Tema DNS ===== */
    {
      id: 'dns-tur', niva: 1, tema: 'dns', mall: 'kontor', bokstav: '', start: 'pc1',
      titel: 'DNS-turen',
      fran: 'Labbet',
      arende: 'Inget är trasigt. Kontoret har en egen DNS-server (Server, 192.168.2.10). Den kan kontorets egna namn, som intranet.lan, och frågar vidare hos 8.8.8.8 om allt annat. Följ de blå paketen.',
      mal: 'Gör alla stegen i listan.',
      guide: [
        { text: 'Skriv nslookup intranet.lan på PC1. Kontorets DNS-server kan namnet själv och svarar direkt.',
          klar: function (h) { return korde(h, 'PC1', /^nslookup\s+intranet\.lan$/i); } },
        { text: 'Skriv nslookup www.exempel.se. Servern kan inte namnet, så den frågar vidare hos 8.8.8.8 (en "forwarder"). Titta i händelselistan.',
          klar: function (h) { return korde(h, 'PC1', /^nslookup\s+www\.exempel\.se$/i); } },
        { text: 'Skriv nslookup www.exempel.se 8.8.8.8. Nu frågar du en bestämd DNS-server direkt. Bra när du vill veta om felet ligger i din egen DNS.',
          klar: function (h) { return korde(h, 'PC1', /^nslookup\s+\S+\s+8\.8\.8\.8$/i); } },
        { text: 'Skriv ping intranet.lan och sedan ipconfig /displaydns. Svaret har sparats i datorns DNS-cache.',
          klar: function (h) { return korde(h, 'PC1', /^ipconfig\s*\/displaydns$/i); } },
        { text: 'Skriv ipconfig /flushdns för att tömma cachen. Det gör man när ett namn har bytt adress.',
          klar: function (h) { return korde(h, 'PC1', /^ipconfig\s*\/flushdns$/i); } },
        { text: 'Skriv type hosts. Hosts-filen läses FÖRE DNS. Står ett namn där frågar Windows ingen DNS-server alls.',
          klar: function (h) { return korde(h, 'PC1', /^(type|cat|more|notepad)\s+\S*hosts"?$/i); } }
      ],
      krav: [],
      ledtradar: [
        'Klicka på PC1 och skriv i terminalen.',
        'Klicka på Server och öppna Inställningar för att se kontorets DNS-poster och "Fråga vidare till".',
        'nslookup använder aldrig cachen eller hosts-filen. ping och webbläsaren gör det.'
      ],
      forklaring: [
        'Ordningen när Windows slår upp ett namn: först hosts-filen, sedan DNS-cachen, och sist DNS-servern. Servern frågar i sin tur vidare om den inte kan namnet själv.',
        'nslookup frågar alltid DNS-servern direkt. Därför kan nslookup ge rätt svar medan webbläsaren hamnar fel, om felet sitter i cachen eller i hosts-filen.',
        'DNS använder UDP port 53 för vanliga frågor (och TCP 53 för stora svar och zonöverföringar).'
      ],
      snabbast: ['nslookup <namn>', 'nslookup <namn> 8.8.8.8', 'ipconfig /displaydns', 'ipconfig /flushdns'],
      aplus: 'Core 1: DNS-posttyper. A = namn till IPv4, AAAA = namn till IPv6, CNAME = alias, MX = mejlserver, TXT = text (SPF, DKIM och DMARC mot falska mejl), PTR = baklänges, från IP till namn.',
      losning: function () {}
    },

    {
      id: 'hosts-fil', niva: 2, tema: 'dns', mall: 'hem', bokstav: 'N', start: 'pc1',
      titel: 'Bara PC1 hamnar fel',
      fran: 'Sara, hemma',
      arende: 'www.exempel.se går inte att öppna på PC1, men på PC2 fungerar den. Jag har tömt DNS-cachen med ipconfig /flushdns och startat om, men det hjälper inte. Det konstiga är att nslookup ger rätt adress. Min bror testade en ny version av sin hemsida på den här datorn förra året.',
      mal: 'PC1 ska kunna öppna www.exempel.se, och slå upp namnet med DNS som vanligt.',
      fore: function (v) { v.pc1.hosts = { 'www.exempel.se': '93.184.216.43' }; },
      krav: [
        { text: 'PC1 kan öppna www.exempel.se', test: function (v) { return T.surfa(v.pc1, 'www.exempel.se'); } },
        { text: 'hosts-filen på PC1 har ingen rad för www.exempel.se längre', test: function (v) { return !Object.prototype.hasOwnProperty.call(v.pc1.hosts || {}, 'www.exempel.se'); } }
      ],
      ledtradar: [
        'Jämför nslookup www.exempel.se med ping www.exempel.se på PC1. Vilken adress står inom hakparenteser efter ping?',
        'nslookup säger 93.184.216.34, men ping använder 93.184.216.43. nslookup frågar alltid DNS-servern. ping och webbläsaren tittar först på något annat. Vad finns som läses före DNS och inte töms av /flushdns?',
        'Skriv type hosts. Där står www.exempel.se med en gammal testadress. Ta bort raden under PC1, Inställningar, hosts-filen.'
      ],
      forklaring: [
        'hosts-filen på PC1 hade en gammal rad: 93.184.216.43 www.exempel.se. Brodern hade pekat om namnet till sin testserver och glömt att ta bort det.',
        'Windows läser hosts-filen före DNS. Står namnet där frågar datorn ingen DNS-server alls. ipconfig /flushdns hjälper inte, för raderna läses in från filen igen direkt.',
        'nslookup är speciell: den frågar DNS-servern direkt och struntar i både cachen och hosts-filen. "nslookup ger rätt svar men webbläsaren hamnar fel" är därför en klassisk ledtråd till hosts-filen. Skadeprogram ändrar ibland filen för att skicka dig till falska bank-sidor.'
      ],
      snabbast: ['nslookup www.exempel.se  →  .34 (rätt)', 'ping www.exempel.se  →  [93.184.216.43]', 'type hosts'],
      aplus: 'Core 2 (felsökning och säkerhet): hosts-filen ligger i C:\\Windows\\System32\\drivers\\etc\\hosts. Omdirigerade webbsidor är ett vanligt tecken på skadeprogram ("browser redirection").',
      losning: function (v) { delete v.pc1.hosts['www.exempel.se']; }
    },

    {
      id: 'dns-vidare', niva: 2, tema: 'dns', mall: 'kontor', bokstav: 'N', start: 'pc1',
      titel: 'Intranätet går, men inte internet',
      fran: 'Lena, kontorschef',
      arende: 'Sedan konsulten "säkrade DNS-servern" i går kan vi inte öppna en enda sida på internet. Intranätet fungerar perfekt, och videomöten med en IP-adress går också.',
      mal: 'Alla tre datorerna ska kunna öppna www.exempel.se och intranet.lan.',
      fore: function (v) { v.server.dnsServer.vidare = ''; },
      krav: [{ text: 'PC1, PC2 och PC3 kan öppna www.exempel.se och intranet.lan', test: allaSurfar(['www.exempel.se', 'intranet.lan']) }],
      ledtradar: [
        'ping 8.8.8.8 fungerar, så internet finns. Vad svarar nslookup www.exempel.se? Står det "timed out" eller "Non-existent domain"?',
        'Kontorets DNS-server svarar att namnet inte finns. Fråga en annan server: nslookup www.exempel.se 8.8.8.8. Den vet. Kontorets server kan bara sina egna namn. Vad gör den med namn den inte kan?',
        'Klicka på Server, Inställningar, DNS-server. "Fråga vidare till" är tom. Skriv 8.8.8.8 där och spara. Datorerna kan behöva ipconfig /flushdns.'
      ],
      forklaring: [
        'Kontorets DNS-server hade ingen forwarder ("Fråga vidare till" var tom). Den kunde sina egna namn som intranet.lan, men svarade "finns inte" på allt annat.',
        'Här var svaret NXDOMAIN (Non-existent domain), inte timeout. Det är en viktig skillnad: timeout betyder att ingen DNS-server svarar alls, NXDOMAIN betyder att servern svarar men inte känner till namnet.',
        'nslookup med en annan server (nslookup namn 8.8.8.8) är det snabbaste sättet att se om felet ligger hos din egen DNS-server eller hos namnet.'
      ],
      snabbast: ['nslookup www.exempel.se  →  Non-existent domain', 'nslookup www.exempel.se 8.8.8.8  →  svar', 'serverns DNS: Fråga vidare till (tom)'],
      aplus: 'Core 1: intern DNS-server med forwarders. I en Windows-domän pekar klienterna på domänens DNS (för interna namn), som skickar vidare resten ut på internet.',
      losning: function (v, K) { v.server.dnsServer.vidare = '8.8.8.8'; v.datorer.forEach(function (d) { K(d, 'ipconfig /flushdns'); }); }
    },

    {
      id: 'cname', niva: 3, tema: 'dns', mall: 'kontor', bokstav: 'N', start: 'pc1',
      titel: 'Den nya wikin',
      fran: 'Johan, IT-ansvarig',
      arende: 'Jag har lagt upp en wiki på Server. Den ska heta wiki.lan. Jag skrev in en post i DNS, men det fungerar inte. Gör gärna rätt från början: om servern får en ny adress vill jag bara behöva ändra på ETT ställe i DNS.',
      mal: 'Alla tre datorerna ska kunna öppna wiki.lan. wiki.lan ska vara ett alias (CNAME) som pekar på server.lan, inte en egen IP-adress.',
      fore: function (v) {
        v.server.webb.sajter['wiki.lan'] = { titel: 'Kontorets wiki', text: 'Så gör du: lägga till skrivaren, boka konferensrummet, återställa lösenord. Skriv gärna själv!' };
        v.server.dnsServer.poster['wiki.lan'] = '192.168.2.11';             // fel adress, och dessutom en A-post
      },
      krav: [
        { text: 'PC1, PC2 och PC3 kan öppna wiki.lan', test: allaSurfar(['wiki.lan']) },
        { text: 'wiki.lan är ett alias (CNAME) för server.lan', test: function (v) { return String((v.server.dnsServer.poster || {})['wiki.lan'] || '').toLowerCase() === 'server.lan'; } },
        { text: 'intranet.lan fungerar fortfarande', test: function (v) { return T.surfa(v.pc1, 'intranet.lan'); } }
      ],
      ledtradar: [
        'Vad svarar nslookup wiki.lan? Och vilken adress har Server egentligen (nslookup server.lan)?',
        'Posten wiki.lan pekar på 192.168.2.11, där det inte finns någon. Det går att rätta adressen, men då måste den ändras på två ställen om servern flyttar. En CNAME-post pekar i stället på ett annat NAMN.',
        'Klicka på Server, Inställningar, DNS-server. Ändra värdet för wiki.lan från 192.168.2.11 till server.lan och spara. Kör sedan nslookup wiki.lan och titta på raden Aliases.'
      ],
      forklaring: [
        'wiki.lan var en A-post med fel adress (192.168.2.11). Nu är den ett alias, en CNAME-post: "wiki.lan är samma sak som server.lan".',
        'När någon frågar efter wiki.lan letar DNS-servern först upp aliaset, och sedan A-posten för server.lan. nslookup visar det riktiga namnet under Name och aliaset under Aliases.',
        'Webbservern ser fortfarande att du frågade efter wiki.lan (i HTTP-frågan står namnet, "Host"). Därför kan en server ha många sajter på samma IP-adress.'
      ],
      snabbast: ['nslookup wiki.lan  →  192.168.2.11', 'nslookup server.lan  →  192.168.2.10', 'serverns DNS: wiki.lan → server.lan'],
      aplus: 'Core 1: CNAME (canonical name) är ett alias för ett annat namn. A pekar på en IPv4-adress, AAAA på IPv6, MX säger vilken server som tar emot mejl för domänen.',
      losning: function (v) { v.server.dnsServer.poster['wiki.lan'] = 'server.lan'; }
    },

    /* ===== Tema portar ===== */
    {
      id: 'portjakt', niva: 1, tema: 'portar', mall: 'kontor', bokstav: '', start: 'pc1',
      titel: 'Portjakten',
      fran: 'Labbet',
      arende: 'Inget är trasigt. Servern kör många tjänster, och varje tjänst lyssnar på sin egen port, som lägenheter i samma hus. Med tnc (Test-NetConnection) knackar du på en dörr i taget. Titta på de orange TCP-paketen: SYN, SYN-ACK betyder öppen, RST betyder stängd.',
      mal: 'Knacka på alla portarna i listan.',
      fore: function (v) {
        var t = v.server.tcp;
        t[21] = 'FTP (filöverföring)'; t[22] = 'SSH (säker terminal)'; t[25] = 'SMTP (skicka mejl)';
        t[110] = 'POP3 (hämta mejl)'; t[143] = 'IMAP (läsa mejl)'; t[445] = 'SMB (fildelning)'; t[3389] = 'RDP (fjärrskrivbord)';
      },
      guide: [
        portSteg(443, 'HTTPS, säker webb. Det är den du använder hela dagen.'),
        portSteg(22, 'SSH, en krypterad terminal till servern.'),
        portSteg(3389, 'RDP, fjärrskrivbord. Du ser serverns skrivbord på din skärm.'),
        portSteg(445, 'SMB, fildelning. Det är så delade mappar (\\\\server\\delat) fungerar.'),
        portSteg(25, 'SMTP, att skicka mejl mellan servrar.'),
        portSteg(143, 'IMAP, att läsa mejl som ligger kvar på servern.'),
        portSteg(23, 'Telnet. Den här är STÄNGD: servern svarar RST. Bra, för Telnet skickar allt okrypterat, även lösenord.')
      ],
      krav: [],
      ledtradar: [
        'Klicka på PC1. Skriv till exempel tnc server.lan -port 22 och tryck Enter.',
        'TcpTestSucceeded : True betyder att porten är öppen. False betyder stängd, eller att något stoppar trafiken.',
        'Tabellen med alla A+-portar finns på startsidan under 🔌 Portarna. Där finns också en övning.'
      ],
      forklaring: [
        'En IP-adress säger vilken dator. Porten säger vilket program på datorn. Webbservern, SSH och fjärrskrivbordet kan alla bo på samma server, så länge de har olika portar.',
        'TCP börjar med en handskakning: SYN ("får jag komma in?"), SYN-ACK ("ja"), ACK ("tack"). Lyssnar ingen på porten svarar servern RST ("här bor ingen").',
        'Osäkra protokoll har ofta en säker ersättare: Telnet 23 → SSH 22, HTTP 80 → HTTPS 443, FTP 21 → SFTP (över SSH, 22).'
      ],
      snabbast: ['tnc server.lan -port 22', 'tnc server.lan -port 3389', 'tnc server.lan -port 23  →  False'],
      aplus: 'Core 1: portarna måste du kunna utantill. 20/21 FTP, 22 SSH, 23 Telnet, 25 SMTP, 53 DNS, 67/68 DHCP, 80 HTTP, 110 POP3, 137-139 NetBIOS, 143 IMAP, 161/162 SNMP, 389 LDAP, 443 HTTPS, 445 SMB, 3389 RDP.',
      losning: function () {}
    },

    {
      id: 'fel-port', niva: 2, tema: 'portar', mall: 'kontor', bokstav: '+', start: 'pc1',
      titel: 'Webbservern som flyttade',
      fran: 'Lena, kontorschef',
      arende: 'Konsulten installerade om intranätet på Server i går och sa att han "följde guiden". Nu står det ERR_CONNECTION_REFUSED på alla datorer när vi öppnar intranet.lan. Ping till servern fungerar fint.',
      mal: 'Alla tre datorerna ska kunna öppna intranet.lan, både med https:// och http://, utan att skriva något portnummer.',
      fore: function (v) { v.server.webb.portar = [8080]; },
      krav: [
        { text: 'PC1, PC2 och PC3 kan öppna https://intranet.lan', test: allaSurfar(['https://intranet.lan']) },
        { text: 'PC1 kan öppna http://intranet.lan', test: function (v) { return T.surfa(v.pc1, 'http://intranet.lan'); } }
      ],
      ledtradar: [
        'Namnet fungerar (nslookup) och servern svarar på ping. Felet sitter alltså högre upp. Testa porten: tnc intranet.lan -port 443.',
        'REFUSED betyder att servern svarade direkt, men med RST: "här lyssnar ingen". En brandvägg hade i stället inte svarat alls (timeout). Vilka portar lyssnar webbservern på? Klicka på Server, Inställningar, Webbserver.',
        'Webbservern lyssnar bara på 8080. Testa gärna http://intranet.lan:8080 i webbläsaren. Ändra portarna till 80 och 443 och spara.'
      ],
      forklaring: [
        'Webbservern lyssnade på port 8080 i stället för 80 och 443. Webbläsaren använder 443 för https:// och 80 för http:// om man inte skriver något annat.',
        'ERR_CONNECTION_REFUSED betyder att datorn kom fram, men att ingen tjänst lyssnade på porten. Servern svarade med RST. ERR_CONNECTION_TIMED_OUT betyder att inget svar kom alls, vilket ofta är en brandvägg.',
        'Det går att surfa till en annan port genom att skriva den efter ett kolon: http://intranet.lan:8080. Det är vanligt för testservrar och administrationssidor.'
      ],
      snabbast: ['tnc intranet.lan -port 443  →  False (snabbt)', 'curl http://intranet.lan  →  Connection refused', 'curl http://intranet.lan:8080  →  sidan'],
      aplus: 'Core 1: 80 HTTP, 443 HTTPS, och att portar kan ändras. Felsökning: "connection refused" (inget lyssnar) mot "timed out" (blockerat eller nere).',
      losning: function (v) { v.server.webb.portar = [80, 443]; }
    },

    {
      id: 'rdp-brandvagg', niva: 2, tema: 'portar', mall: 'kontor', bokstav: '+', start: 'pc1',
      titel: 'Fjärrskrivbordet svarar inte',
      fran: 'Johan, IT-ansvarig',
      arende: 'Jag brukar ta fjärrskrivbord (RDP) till Server från PC1. Efter nattens uppdatering går det inte längre: anslutningen står och tuggar tills den ger upp. Ping till servern fungerar. Och Telnet ska fortfarande vara avstängt, det är ett krav från vår säkerhetsrevision!',
      mal: 'PC1 och PC2 ska nå server.lan på port 3389 (RDP). Telnet (port 23) ska fortfarande vara blockerad.',
      fore: function (v) {
        v.server.tcp[3389] = 'RDP (fjärrskrivbord)';
        v.server.tcp[23] = 'Telnet (gammalt)';
        v.server.blockera = [{ proto: 'TCP', port: 23 }, { proto: 'TCP', port: 3389 }];
      },
      krav: [
        { text: 'PC1 och PC2 når server.lan på port 3389', test: function (v) { return T.port(v.pc1, 'server.lan', 3389) && T.port(v.pc2, 'server.lan', 3389); } },
        { text: 'Port 23 (Telnet) går INTE att nå på servern', test: function (v) { return !T.port(v.pc1, 'server.lan', 23); } },
        { text: 'Alla kan fortfarande öppna intranet.lan', test: allaSurfar(['intranet.lan']) }
      ],
      ledtradar: [
        'Testa porten: tnc server.lan -port 3389. Hur lång tid tar det innan svaret kommer? Jämför med en port där inget lyssnar, till exempel tnc server.lan -port 3390.',
        '3390 svarar direkt med RST (refused). 3389 svarar inte alls (timeout). Något slänger paketen utan att säga något. Det är så en brandvägg gör. Följ SYN-paketet i händelselistan: hur långt kommer det?',
        'Paketet kommer ända fram till servern, men serverns egen brandvägg slänger det. Klicka på Server, Inställningar, Brandväggen. Ta bort regeln för port 3389 men behåll den för 23.'
      ],
      forklaring: [
        'Uppdateringen hade lagt till en regel i serverns egen brandvägg (Windows Defender-brandväggen) som stoppade TCP 3389.',
        'Timeout i stället för refused är brandväggens fingeravtryck. Ett stängt program svarar RST direkt. En brandvägg svarar ingenting, så klienten väntar tills den ger upp.',
        'Öppna bara det som behövs. Regeln för Telnet skulle vara kvar, och RDP ska helst bara gå att nå från det egna nätet, aldrig direkt från internet.'
      ],
      snabbast: ['tnc server.lan -port 3389  →  False efter lång väntan', 'tnc server.lan -port 3390  →  False direkt', 'händelselistan: "Brandväggen på Server stoppar TCP port 3389"'],
      aplus: 'Core 1: 3389 RDP, 23 Telnet. Core 2: Windows Defender Firewall, inbound rules och att RDP kräver att brandväggen släpper igenom porten (Remote Desktop måste också vara påslaget i systemet).',
      losning: function (v) { v.server.blockera = [{ proto: 'TCP', port: 23 }]; }
    },

    {
      id: 'port-forward', niva: 3, tema: 'portar', mall: 'hem', bokstav: '+', start: 'kompis',
      titel: 'Minecraft-servern',
      fran: 'Theo, 14 år',
      arende: 'Jag har startat en Minecraft-server på PC2 och kan spela på den hemifrån. Men min kompis kommer inte in! Han ansluter till vår publika adress 85.24.10.2, port 25565, men det tar bara stopp. Kompisens dator (Kompis) finns längst ner på kartan, ute på internet.',
      mal: 'Kompisen ska nå 85.24.10.2 på port 25565. PC2 ska ha en adress som inte byts (annars slutar det fungera nästa gång den startar om), och PC1 ska fortfarande kunna surfa.',
      fore: function (v) {
        LABB.laggTillKompis(v);
        v.pc2.tcp[25565] = 'Minecraft-server';
      },
      krav: [
        { text: 'Kompisen når 85.24.10.2 på port 25565', test: function (v) { return T.port(v.kompis, '85.24.10.2', 25565); } },
        { text: 'PC2 har en adress som inte byts: en DHCP-reservation, eller en fast adress utanför poolen', test: function (v) { return stabilAdress(v, v.pc2); } },
        { text: 'PC1 kan fortfarande öppna www.exempel.se', test: function (v) { return T.surfa(v.pc1, 'www.exempel.se'); } }
      ],
      ledtradar: [
        'Prova själv från Kompis: tnc 85.24.10.2 -port 25565. Prova sedan från PC1 mot PC2:s egen adress. Fungerar servern inne i hemnätet?',
        'Kompisen kommer bara fram till routern. Routern har ingen aning om att port 25565 ska till PC2, för NAT släpper bara in svar på sådant som någon på insidan har bett om. Det som behövs heter port forwarding. Men vart ska den peka? PC2:s adress kommer från DHCP och kan bytas.',
        'Ge först PC2 en adress som står still: en reservation i routerns DHCP-server för PC2:s MAC (till exempel samma adress som den har nu). Lägg sedan till en port forwarding i routern: TCP 25565 till PC2:s adress, port 25565.'
      ],
      forklaring: [
        'Routern hade ingen regel för port 25565. NAT låter alla på insidan dela en publik adress, men det betyder också att routern inte vet vem på insidan som ska få en ny anslutning utifrån. Därför slängs den.',
        'Port forwarding är en regel: "allt som kommer in på TCP 25565 skickas till 192.168.1.x port 25565". På vägen ut byter routern tillbaka avsändaren, så att kompisen tror att han pratar med 85.24.10.2.',
        'Regeln pekar på en IP-adress. Byter PC2 adress slutar regeln fungera. Därför hör port forwarding och DHCP-reservation (eller fast adress) ihop.'
      ],
      snabbast: ['Kompis: tnc 85.24.10.2 -port 25565  →  False', 'PC1: tnc <PC2:s adress> -port 25565  →  True', 'routern: reservation + port forwarding'],
      aplus: 'Core 1: port forwarding (och port triggering), NAT och varför tjänster bakom en router inte syns utifrån. Kombineras med DHCP reservation eller statisk adress.',
      losning: function (v) {
        var s = v.router.dhcpServer, adress = v.pc2.granssnitt[0].ip;
        s.reservationer = s.reservationer || {};
        s.reservationer[v.pc2.granssnitt[0].mac] = adress;
        v.router.portVidare.push({ proto: 'TCP', port: 25565, till: adress, tillPort: 25565 });
      }
    },

    {
      id: 'oppen-rdp', niva: 3, tema: 'portar', mall: 'hem', bokstav: '+', start: 'pc1',
      titel: '4000 inloggningsförsök',
      fran: 'Theo, 14 år',
      arende: 'Routern skickade ett mejl: "Någon försöker logga in på din dator utifrån, 4000 försök i natt." Pappa fixade nåt i routern förra året så att han kan ta fjärrskrivbord hem från jobbet. Och efter strömavbrottet i natt kommer min kompis inte in på Minecraft-servern längre.',
      mal: 'Fjärrskrivbordet (RDP) ska INTE gå att nå utifrån. Kompisen ska nå Minecraft-servern på 85.24.10.2 port 25565, och den ska fortsätta fungera efter nästa strömavbrott.',
      fore: function (v) {
        LABB.laggTillKompis(v);
        v.pc1.tcp[3389] = 'RDP (fjärrskrivbord)';
        v.pc2.tcp[25565] = 'Minecraft-server';
        // Efter strömavbrottet fick datorerna andra adresser än förut. PC2 hade .101, nu får den .105.
        v.router.dhcpServer.lan = {};
        v.router.dhcpServer.lan[v.pc1.granssnitt[0].mac] = '192.168.1.100';
        v.router.dhcpServer.lan[v.pc2.granssnitt[0].mac] = '192.168.1.105';
        v.router.portVidare = [
          { proto: 'TCP', port: 3389, till: '192.168.1.100', tillPort: 3389 },
          { proto: 'TCP', port: 25565, till: '192.168.1.101', tillPort: 25565 }
        ];
      },
      krav: [
        { text: 'Kompisen (internet) når INTE 85.24.10.2 på port 3389', test: function (v) { return !T.port(v.kompis, '85.24.10.2', 3389); } },
        { text: 'Kompisen når 85.24.10.2 på port 25565', test: function (v) { return T.port(v.kompis, '85.24.10.2', 25565); } },
        { text: 'PC2 har en adress som inte byts: en DHCP-reservation, eller en fast adress utanför poolen', test: function (v) { return stabilAdress(v, v.pc2); } }
      ],
      ledtradar: [
        'Klicka på Router, Inställningar, och titta på Port forwarding. Vilka regler finns, och vart pekar de?',
        'Port 3389 är RDP och skickas rakt in till PC1. Hela internet kan alltså försöka gissa lösenordet. Regeln för 25565 pekar på 192.168.1.101, men vilken adress har PC2 nu (ipconfig på PC2)?',
        'Ta bort regeln för 3389. Ge PC2 en reservation i DHCP-servern, och ändra Minecraft-regeln så att den pekar på PC2:s adress. Testa från Kompis med tnc 85.24.10.2 -port 25565 och -port 3389.'
      ],
      forklaring: [
        'Två fel. En port forwarding för RDP (3389) gjorde PC1:s fjärrskrivbord åtkomligt från hela internet, och robotar provade lösenord hela natten. Och Minecraft-regeln pekade på PC2:s gamla adress.',
        'Öppna aldrig RDP direkt mot internet. Säkrare sätt att jobba hemifrån är en VPN till hemnätet, eller en tjänst som kräver tvåstegsverifiering.',
        'Regler för port forwarding ska städas. Varje öppen port är en dörr in, och en regel som pekar på fel adress kan dessutom råka öppna en dörr till fel dator.'
      ],
      snabbast: ['routern: Port forwarding  →  3389 och 25565', 'ipconfig på PC2  →  192.168.1.105', 'Kompis: tnc 85.24.10.2 -port 3389 / 25565'],
      aplus: 'Core 2 (säkerhet): stäng onödiga portar, brute force-attacker mot RDP, VPN för distansarbete. Core 1: port forwarding, NAT och DHCP reservation.',
      losning: function (v) {
        var s = v.router.dhcpServer, adress = v.pc2.granssnitt[0].ip;
        s.reservationer = s.reservationer || {};
        s.reservationer[v.pc2.granssnitt[0].mac] = adress;
        v.router.portVidare = [{ proto: 'TCP', port: 25565, till: adress, tillPort: 25565 }];
      }
    }
  ];

  /* ---------------- Starta och kontrollera ---------------- */

  /* Bygger nätet för ett uppdrag och gör sönder det. Ger "v" med nätet och alla enheter. */
  function startaUppdrag(u) {
    var v = LABB.mallar[u.mall]();
    if (u.fore) { u.fore(v); }
    v.n.starta(true);                       // nätet "har varit igång ett tag": alla har hunnit få sina adresser
    if (u.efter) {
      v.n.tyst = true;
      u.efter(v);
      v.n.korKlart();
      v.n.tyst = false;
      v.n.logg = [];
    }
    v.uppdrag = u;
    return v;
  }

  /* Kontrollerar kraven. Ger en lista [{text, ok}].
     Testerna skickar riktiga paket genom nätet, men utan att något syns i händelselistan.
     Datorernas minne (DNS-cache och ARP-tabell) återställs efteråt, så att kontrollen
     inte ändrar på det du håller på att undersöka. */
  function kontrollera(u, v) {
    var n = v.n, sparat = [];
    function minne(e) {
      return { dns: LABB.kopia(e.dnsCache), arp: e.granssnitt.map(function (gr) { return LABB.kopia(gr.arp); }) };
    }
    function aterstall() {
      sparat.forEach(function (par) {
        var e = par[0], m = minne({ dnsCache: par[1].dns, granssnitt: par[1].arp.map(function (a) { return { arp: a }; }) });
        e.dnsCache = m.dns;
        e.granssnitt.forEach(function (gr, nr) { gr.arp = m.arp[nr]; });
      });
    }
    n.enheter.forEach(function (e) { if (e.granssnitt) { sparat.push([e, minne(e)]); } });
    n.tyst = true;
    var svar = (u.krav || []).map(function (krav) {
      var ok = false;
      try { ok = !!krav.test(v, T); } catch (fel) { ok = false; }
      n.korKlart();
      aterstall();
      return { text: krav.text, ok: ok };
    });
    n.tyst = false;
    return svar;
  }

  var BOKSTAVER = {
    C: 'Cable (kabel, länk och ström)', A: 'Address (IP-adress, mask, DHCP)', L: 'Loopback (datorn själv)',
    G: 'Gateway (routern i ditt nät)', I: 'Internet (vägen ut)', N: 'Name (DNS)',
    '+': 'Efter minnesregeln: portar, brandvägg och säkerhet'
  };

  LABB.uppdrag = UPPDRAG;
  LABB.startaUppdrag = startaUppdrag;
  LABB.kontrollera = kontrollera;
  LABB.test = T;
  LABB.BOKSTAVER = BOKSTAVER;
})(typeof window !== 'undefined' ? window : globalThis);
