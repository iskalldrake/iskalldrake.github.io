// ============================================================
//  arenden.js  –  alla supportärenden
// ============================================================
//  Varje ärende är ett objekt med de här delarna:
//
//    id, nr, titel      – namn och ärendenummer
//    niva               – 1 till 4 (svårighetsgrad)
//    omrade, aplus      – ämne och vilken del av A+ det tränar
//    pc                 – vems dator det gäller
//    meddelande         – det användaren skriver/säger
//    fragor             – frågor du kan ställa (viktig: true = ger poäng)
//    forbered(v, pc)    – SKAPAR felet genom att ändra på världen
//    teorier            – möjliga orsaker, en är rätt
//    bevis              – undersökningar som räknas som "testa teorin"
//    arLost(v, pc)      – svarar true när felet är borta
//    testSvar           – vad användaren säger när du ber hen testa
//    forebygg           – fråga om förebyggande åtgärd
//    ledtradar          – tre ledtrådar, från vag till tydlig
//    losning            – facit: stegen som löser ärendet
//    genomgang          – förklaringen som visas efteråt
//
//  Vill du lägga till ett eget ärende? Kopiera ett som liknar
//  det du vill göra, byt id och texter, och ändra forbered och
//  arLost. Öppna sedan test.html och se att det blir grönt.
// ============================================================

(function (SIM) {
  'use strict';

  // Går det att surfa till en riktig sida? (används av många ärenden)
  function kanSurfa(v, pc, url) {
    var r = SIM.surfa(v, pc, url || 'https://www.google.com');
    return r.ok && r.akta;
  }

  // Har spelaren startat om eller stängt av datorn under ärendet?
  function startadeOm(spel) {
    return spel.logg.some(function (r) {
      return r.andrar && (r.tagg === 'gor:dator.startaOm' || r.tagg === 'gor:dator.stangAv' || r.tagg === 'kmd:shutdown');
    });
  }

  var A = [];

  // ==========================================================
  //  NIVÅ 1 – Praktikant: titta, lyssna, kolla det enkla först
  // ==========================================================

  A.push({
    id: 'kabel', nr: 1041, titel: 'Internet fungerar inte', niva: 1,
    omrade: 'Nätverk', aplus: 'Core 1, domän 5: Hardware and Network Troubleshooting',
    pc: 'PC-ANNA', kanal: 'Besök i receptionen',
    meddelande: 'Hej! Jag kommer inte ut på internet och bokningssystemet laddar inte. Det stod en gul triangel nere vid klockan i morse. Kan du titta på det? Det står folk i kö här.',
    fragor: [
      { id: 'nar', fraga: 'När fungerade det senast?', svar: 'I går eftermiddag fungerade allt som vanligt.', viktig: true },
      { id: 'andrat', fraga: 'Har något ändrats sedan dess?', svar: 'Inte som jag gjort. Jo, städfirman var här i går kväll och drog fram skrivbordet för att dammsuga bakom.', viktig: true },
      { id: 'fler', fraga: 'Gäller det fler än dig?', svar: 'Nej, Elin bredvid mig surfar som vanligt.', viktig: true },
      { id: 'fel', fraga: 'Får du något felmeddelande?', svar: 'Webbläsaren säger något om "No internet". Och så den där gula triangeln.' }
    ],
    forbered: function (v, pc) { pc.nic.kabel = false; pc.nic.lease = null; },
    teorier: [
      { id: 'kabel', text: 'Nätverkskabeln har lossnat från datorn', ratt: true },
      { id: 'router', text: 'Routern har slutat fungera', varfor: 'Då hade hela kontoret varit utan nät, men Elin bredvid surfar som vanligt.' },
      { id: 'dns', text: 'Fel DNS-server är inställd', varfor: 'ipconfig visar "Media disconnected". Datorn har ingen förbindelse alls, så felet ligger längre ner än DNS.' },
      { id: 'kort', text: 'Nätverkskortet är trasigt', varfor: 'Möjligt, men ovanligt. Kolla alltid det enkla först: sitter kabeln i? Det gjorde den inte.' }
    ],
    bevis: ['kmd:ipconfig', 'kmd:ping', 'kmd:getmac', 'titta:pc.natkabel', 'surf'],
    arLost: function (v, pc) { return kanSurfa(v, pc); },
    testSvar: { ja: 'Ja! Bokningssystemet laddar igen. Tack!', nej: 'Nej, det är samma sak. Fortfarande inget internet.' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Byta ut routern mot en nyare modell', varfor: 'Routern var det inget fel på.' },
        { text: 'Kontrollera att kontaktens låsklack är hel och fästa kabeln så att den inte dras ur när skrivbordet flyttas', ratt: true },
        { text: 'Ge Anna en statisk IP-adress', varfor: 'En statisk adress hjälper inte när kabeln är ur.' }
      ]
    },
    ledtradar: [
      'Börja längst ner i nätverket: finns det ens en fysisk förbindelse? Kör ipconfig och läs vad som står vid Ethernet.',
      '"Media disconnected" betyder att nätverkskortet inte känner av någon kabel. Titta på kabeln under Fysisk kontroll.',
      'Under Fysisk kontroll: titta på nätverkskabeln och sätt i den. Kontrollera sedan med ping www.google.com.'
    ],
    losning: [{ k: 'ipconfig' }, { titta: 'pc.natkabel' }, { gor: 'fysisk.natkabelI' }, { k: 'ping www.google.com' }],
    genomgang: {
      orsak: 'Nätverkskabeln hade dragits ur när städfirman flyttade skrivbordet.',
      lardom: 'ipconfig avslöjade det direkt: "Media disconnected" betyder att det inte finns någon kabel (eller att den är trasig). Då är det ingen idé att leta i DNS eller routern. Börja alltid med det fysiska lagret.',
      minnesregel: 'Cats Always Love Getting Into Nests: Cable först. Sitter kabeln i?'
    }
  });

  A.push({
    id: 'papper', nr: 1042, titel: 'Följesedlarna kommer inte ut', niva: 1,
    omrade: 'Skrivare', aplus: 'Core 1, domän 5: Hardware and Network Troubleshooting',
    pc: 'PC-OMAR', kanal: 'Telefon från lagret',
    meddelande: 'Tjena, Omar på lagret. Jag har skickat en följesedel till skrivaren tre gånger nu men det kommer inget. Lastbilen går om tjugo minuter.',
    fragor: [
      { id: 'fel', fraga: 'Står det något på skrivarens display?', svar: 'Vet inte, jag sitter vid datorn. Skrivaren står borta i korridoren.', viktig: true },
      { id: 'fler', fraga: 'Kan andra skriva ut?', svar: 'Karin var här och svor över den för en stund sedan, så nej, tror inte det.', viktig: true },
      { id: 'nar', fraga: 'När skrev du ut senast?', svar: 'I förmiddags gick det bra. Vi har skrivit ut väldigt mycket i dag, det är inventering.' }
    ],
    forbered: function (v, pc) {
      v.skrivare.papper = 0;
      SIM.laggIKo(pc, 'Följesedel 4471.pdf');
    },
    teorier: [
      { id: 'papper', text: 'Papperet är slut i skrivaren', ratt: true },
      { id: 'spooler', text: 'Tjänsten Print Spooler har stannat på Omars dator', varfor: 'Dokumentet ligger i kön med felet "Out of Paper". Kön fungerar, det är skrivaren som väntar på papper.' },
      { id: 'nat', text: 'Skrivaren har tappat nätverket', varfor: 'Datorn når skrivaren (ping 192.168.10.50 svarar) och får tillbaka en status från den.' },
      { id: 'toner', text: 'Tonern är slut', varfor: 'Displayen säger "No Paper", inte "Replace Toner".' }
    ],
    bevis: ['titta:skrivare', 'verktyg:skrivare', 'surf:skrivare', 'kmd:ping'],
    arLost: function (v, pc) { return v.skrivare.papper > 0 && pc.utskriftsko.length === 0; },
    testSvar: { ja: 'Där kom den! Tack, nu hinner jag till lastbilen.', nej: 'Nix, det kommer fortfarande ingenting.' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Lägga en extra pappersbunt vid skrivaren och visa lagret hur man fyller på', ratt: true },
        { text: 'Installera om skrivardrivrutinen på alla datorer', varfor: 'Drivrutinen fungerade. Felet var att papperet tog slut.' },
        { text: 'Starta om skrivaren varje morgon', varfor: 'En omstart fyller inte på papper.' }
      ]
    },
    ledtradar: [
      'Dokumentet kom fram till kön. Vad säger kön att det väntar på? Öppna verktyget Skrivare.',
      'Status "Error - Out of Paper". Gå till skrivaren under Fysisk kontroll och läs på displayen.',
      'Fysisk kontroll, Skrivaren: fyll på papper. Då skrivs det som väntar i kön ut av sig självt.'
    ],
    losning: [{ oppna: 'skrivare' }, { titta: 'skrivare.display' }, { gor: 'skrivare.fyllPapper' }],
    genomgang: {
      orsak: 'Pappersfacket var tomt efter en dag med inventering.',
      lardom: 'Skrivarfel löses oftast vid skrivaren. Läs displayen och titta i utskriftskön innan du rör tjänster och drivrutiner. Kön talade om exakt vad som var fel.',
      minnesregel: 'Skrivare: Paper, Power, Path (papper, ström, väg dit) innan du misstänker mjukvaran.'
    }
  });

  A.push({
    id: 'strom', nr: 1043, titel: 'Datorn startar inte', niva: 1,
    omrade: 'Hårdvara', aplus: 'Core 1, domän 5: Hardware and Network Troubleshooting',
    pc: 'PC-ELIN', kanal: 'Besök på HR',
    meddelande: 'God morgon. Min dator är helt död. Jag trycker på knappen men ingenting händer. Skärmen visar bara "No signal". Jag har löneunderlag som måste in före lunch.',
    fragor: [
      { id: 'nar', fraga: 'När fungerade den senast?', svar: 'I går när jag gick hem. Jag stängde av den som vanligt.', viktig: true },
      { id: 'lampor', fraga: 'Lyser någon lampa på datorn, eller hörs någon fläkt?', svar: 'Nej, den är helt tyst och svart. Skärmen lyser dock.', viktig: true },
      { id: 'andrat', fraga: 'Har något hänt vid skrivbordet?', svar: 'Jag hade en fotvärmare inkopplad i går. Och städarna var här i går kväll, som alltid på tisdagar.' }
    ],
    forbered: function (v, pc) { pc.pa = false; pc.hardvara.grenuttag = false; },
    teorier: [
      { id: 'strom', text: 'Datorn får ingen ström (kabel, grenuttag eller brytare)', ratt: true },
      { id: 'natdel', text: 'Nätdelen i datorn är trasig', varfor: 'Det går inte att veta förrän man kollat att det kommer ström FRAM till datorn. Grenuttaget var avslaget.' },
      { id: 'windows', text: 'Windows är trasigt och behöver installeras om', varfor: 'Inga lampor och inga fläktar betyder strömproblem. Windows har inte ens fått en chans att starta.' },
      { id: 'skarm', text: 'Skärmen är trasig', varfor: 'Skärmen lyser och visar "No signal". Den väntar bara på en dator som inte är igång.' }
    ],
    bevis: ['titta:pc.', 'gor:dator.starta'],
    arLost: function (v, pc) { return pc.pa; },
    testSvar: { ja: 'Åh, den startar! Vad var det?', nej: 'Den är fortfarande helt död.' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Byta nätdel i förebyggande syfte', varfor: 'Nätdelen var det inget fel på.' },
        { text: 'Stänga av strömsparläget i Windows', varfor: 'Strömsparläget hade inget med saken att göra.' },
        { text: 'Märka grenuttaget "Dator, stäng inte av" och flytta det så att det inte kommer åt av misstag', ratt: true }
      ]
    },
    ledtradar: [
      'Inga lampor, inga fläktar. Följ strömmens väg: vägguttag, grenuttag, kabel, brytaren på nätdelen, datorn.',
      'Titta på varje del under Fysisk kontroll. En av dem är avslagen.',
      'Grenuttaget under skrivbordet är avslaget. Slå på det och tryck sedan på datorns startknapp.'
    ],
    losning: [{ gor: 'dator.starta', visa: 'Prova startknappen (ingenting händer)' }, { titta: 'pc.lampor' }, { titta: 'pc.grenuttag' }, { gor: 'fysisk.grenuttagPa' }, { gor: 'dator.starta' }],
    genomgang: {
      orsak: 'Grenuttaget under skrivbordet var avslaget, troligen av städningen eller fotvärmaren.',
      lardom: 'En helt död dator är nästan alltid ett strömproblem utanför datorn. Följ strömmen från väggen och framåt innan du öppnar något. Det tar en minut och sparar ett onödigt nätdelsbyte.',
      minnesregel: 'Felsökning steg 2: "question the obvious". Ifrågasätt det självklara först.'
    }
  });

  A.push({
    id: 'hangd', nr: 1044, titel: 'Datorn är jätteseg', niva: 1,
    omrade: 'Windows', aplus: 'Core 2, domän 3: Software Troubleshooting',
    pc: 'PC-JONAS', kanal: 'Chatt',
    meddelande: 'Min dator går som i sirap sedan en kvart tillbaka. Fläkten tjuter och muspekaren hackar. Jag har kundmöte om en halvtimme, hjälp!',
    fragor: [
      { id: 'nar', fraga: 'När började det?', svar: 'För en kvart sedan ungefär. Innan dess var den som vanligt.', viktig: true },
      { id: 'andrat', fraga: 'Vad gjorde du precis innan?', svar: 'Jag körde månadsrapporten i Rapportgeneratorn. Den stod och tuggade och sen blev fönstret vitt.', viktig: true },
      { id: 'omstart', fraga: 'Har du provat att starta om?', svar: 'Nej, jag har en offert öppen i Word som jag inte har sparat. Den vill jag inte bli av med.' }
    ],
    forbered: function (v, pc) {
      pc.processer.push({ pid: 6388, namn: 'RapportGenerator.exe', cpu: 94.6, minne: 2210, nat: 0, hangd: true });
      pc.processer.push({ pid: 6512, namn: 'WINWORD.EXE', cpu: 0.4, minne: 286, nat: 0, osparat: true });
    },
    teorier: [
      { id: 'program', text: 'Ett program har hängt sig och använder nästan all processorkraft', ratt: true },
      { id: 'ram', text: 'Datorn har för lite minne (RAM)', varfor: 'Minnet ligger runt 40 procent. Det är processorn (CPU) som står på 100.' },
      { id: 'virus', text: 'Datorn har fått virus', varfor: 'Programmet som drar är ett känt program som Jonas själv startade, och det hängde sig mitt i en rapport.' },
      { id: 'disk', text: 'Hårddisken är full', varfor: 'Det finns gott om ledigt utrymme. Titta i Aktivitetshanteraren: det är CPU som är problemet.' }
    ],
    bevis: ['verktyg:aktivitet', 'kmd:tasklist'],
    arLost: function (v, pc) { return pc.pa && SIM.cpuTotal(pc) < 60; },
    testSvar: { ja: 'Mycket bättre, fläkten tystnade direkt. Och offerten är kvar!', nej: 'Nej, den är lika seg fortfarande.' },
    testSvarJa: function (spel) {
      return startadeOm(spel) ? 'Den är snabb igen. Men offerten är borta! Jag sa ju att den inte var sparad.' : null;
    },
    bedom: function (spel) {
      // Startade man om hela datorn försvann Jonas osparade offert.
      var omstart = startadeOm(spel);
      return omstart ? [{ text: 'Du startade om datorn fast Jonas sa att han hade en osparad offert öppen. Den gick förlorad.', poang: 10 }] : [];
    },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Kontrollera om det finns en uppdatering av Rapportgeneratorn och rapportera felet till leverantören', ratt: true },
        { text: 'Köpa en ny dator till Jonas', varfor: 'Datorn räcker gott. Det var ett program som hängde sig.' },
        { text: 'Stänga av Windows Update', varfor: 'Uppdateringar hade inget med saken att göra, och att stänga av dem gör datorn osäker.' }
      ]
    },
    ledtradar: [
      'Ta reda på VAD som gör datorn seg innan du gör något. Öppna Aktivitetshanteraren (under Verktyg, eller skriv taskmgr).',
      'Sortera på CPU. Ett program ligger på över 90 procent och har status "Svarar inte".',
      'Markera RapportGenerator.exe och välj Avsluta aktivitet. Starta inte om datorn, då försvinner Jonas osparade offert.'
    ],
    losning: [{ oppna: 'aktivitet' }, { gor: 'process.avsluta', arg: 6388, visa: 'Aktivitetshanteraren: avsluta RapportGenerator.exe' }],
    genomgang: {
      orsak: 'Rapportgeneratorn hade hängt sig och låg och snurrade på nästan 100 procent CPU.',
      lardom: 'Aktivitetshanteraren visar direkt vad som drar resurser. Avsluta bara det som hängt sig. En omstart hade också "löst" det, men då hade användaren förlorat osparat arbete. Därför frågar man först.',
      minnesregel: 'I terminalen: tasklist visar programmen, taskkill /PID nummer /F avslutar ett som hängt sig.'
    }
  });

  A.push({
    id: 'skarm', nr: 1045, titel: 'Skärmen är svart', niva: 1,
    omrade: 'Hårdvara', aplus: 'Core 1, domän 5: Hardware and Network Troubleshooting',
    pc: 'PC-SARA', kanal: 'Besök hos VD',
    meddelande: 'Jag har styrelsemöte om en timme och skärmen är svart. Datorn låter som vanligt och lampan lyser, men jag ser ingenting. Det står "No signal".',
    fragor: [
      { id: 'nar', fraga: 'När fungerade det senast?', svar: 'I går kväll. I morse var det svart.', viktig: true },
      { id: 'andrat', fraga: 'Har något flyttats eller kopplats om?', svar: 'Ja, vaktmästaren bytte mitt skrivbord till ett höj- och sänkbart i går kväll. Jag höjde det i morse.', viktig: true },
      { id: 'ljud', fraga: 'Hör du Windows-ljud, till exempel när du trycker på tangenter?', svar: 'Ja faktiskt, det plingade när jag tryckte på något. Så datorn lever.' }
    ],
    forbered: function (v, pc) { pc.hardvara.skarmkabel = false; },
    teorier: [
      { id: 'kabel', text: 'Skärmkabeln har lossnat', ratt: true },
      { id: 'grafik', text: 'Grafikkortet är trasigt', varfor: 'Möjligt, men det enkla först. Skrivbordet höjdes i morse och kabeln hade dragits loss.' },
      { id: 'skarm', text: 'Skärmen är trasig', varfor: 'Skärmen lyser och visar texten "No signal". Den fungerar, den får bara ingen bild från datorn.' },
      { id: 'av', text: 'Datorn är avstängd', varfor: 'Strömlampan lyser, fläktarna hörs och Windows plingar.' }
    ],
    bevis: ['titta:pc.skarm', 'titta:pc.lampor'],
    arLost: function (v, pc) { return SIM.kanAnvandas(pc).ok; },
    testSvar: { ja: 'Där kom bilden. Tack, då hinner jag!', nej: 'Fortfarande svart.' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Byta till en större skärm', varfor: 'Skärmens storlek spelar ingen roll.' },
        { text: 'Se till att kablarna är tillräckligt långa för skrivbordets högsta läge och skruva fast kontakten', ratt: true },
        { text: 'Uppdatera grafikdrivrutinen', varfor: 'Drivrutinen fungerade. Kabeln hade lossnat.' }
      ]
    },
    ledtradar: [
      '"No signal" betyder att skärmen är igång men inte får någon bild. Vad sitter mellan datorn och skärmen?',
      'Titta på skärmen under Fysisk kontroll.',
      'Skärmkabeln sitter löst. Sätt i den ordentligt under Fysisk kontroll.'
    ],
    losning: [{ titta: 'pc.lampor' }, { titta: 'pc.skarm' }, { gor: 'fysisk.skarmkabelI' }],
    genomgang: {
      orsak: 'Skärmkabeln drogs loss när det nya skrivbordet höjdes.',
      lardom: 'Frågan "har något ändrats?" gav svaret direkt: nytt skrivbord. "No signal" pekar på kabel eller fel ingång, inte på en trasig skärm.',
      minnesregel: 'Felsökning steg 1: fråga vad som ändrats. Det som ändrades sist är oftast boven.'
    }
  });

  // ==========================================================
  //  NIVÅ 2 – Supporttekniker: terminalen och Windows-verktygen
  // ==========================================================

  A.push({
    id: 'apipa', nr: 2051, titel: 'Kommer inte åt något på nätet', niva: 2,
    omrade: 'Nätverk', aplus: 'Core 1, domän 2: Networking',
    pc: 'PC-KARIN', kanal: 'Besök på ekonomi',
    meddelande: 'Jag kommer varken åt internet, mejlen eller ekonomisystemet sedan i morse. Kabeln sitter i, jag har kollat. Det är bokslut den här veckan.',
    fragor: [
      { id: 'nar', fraga: 'När fungerade det senast?', svar: 'I går kväll, när jag gick hem.', viktig: true },
      { id: 'andrat', fraga: 'Har du installerat eller ändrat något?', svar: 'Jag installerade ett gratisprogram i går, "PC Turbo Optimizer". Det lovade snabbare dator och stängde av en massa "onödiga tjänster".', viktig: true },
      { id: 'fler', fraga: 'Gäller det fler än dig?', svar: 'Nej, bara mig vad jag vet. Jonas satt och surfade nyss.', viktig: true },
      { id: 'fel', fraga: 'Får du något felmeddelande?', svar: 'Det står "No internet" när jag håller musen över nätverksikonen.' }
    ],
    forbered: function (v, pc) {
      pc.tjanster.Dhcp.status = 'Stopped';
      pc.tjanster.Dhcp.start = 'Disabled';
      pc.nic.lease = null;
      pc.autostart.push({ namn: 'PC Turbo Optimizer', aktiverad: true, paverkan: 'Hög' });
    },
    teorier: [
      { id: 'tjanst', text: 'Tjänsten DHCP Client är avstängd på datorn, så den får ingen IP-adress', ratt: true },
      { id: 'router', text: 'Routerns DHCP-server har slutat dela ut adresser', varfor: 'Då hade alla på kontoret fått samma problem efter hand. Bara Karin är drabbad.' },
      { id: 'kabel', text: 'Nätverkskabeln är trasig eller ur', varfor: 'ipconfig visar en adress (169.254.x.x) och inte "Media disconnected". Länken finns, men ingen adress delas ut.' },
      { id: 'dns', text: 'Fel DNS-server är inställd', varfor: 'Datorn har ingen riktig IP-adress alls. DNS är ett senare steg.' }
    ],
    bevis: ['kmd:ipconfig', 'kmd:sc', 'kmd:net start', 'verktyg:tjanster', 'kmd:ping'],
    arLost: function (v, pc) { return kanSurfa(v, pc); },
    testSvar: { ja: 'Nu kommer mejlen in igen. Skönt!', nej: 'Nej, fortfarande ingenting.' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Ge Karin en statisk IP-adress så att hon inte behöver DHCP', varfor: 'Det döljer felet och ger mer jobb senare. DHCP ska fungera.' },
        { text: 'Avinstallera "optimeringsprogrammet" och se till att användare inte har administratörsrätt att installera sådant', ratt: true },
        { text: 'Starta om routern varje natt', varfor: 'Routern var det inget fel på.' }
      ]
    },
    ledtradar: [
      'Kör ipconfig /all. Vilken sorts adress har datorn? En adress som börjar på 169.254 har Windows hittat på själv.',
      '169.254.x.x (APIPA) betyder: jag bad om en adress via DHCP men fick inget svar. Fungerar DHCP för andra ligger felet på den här datorn. Titta på tjänsten DHCP Client.',
      'Tjänsten är både stoppad och inaktiverad. Sätt starttyp Automatic (sc config dhcp start= auto) och starta den (net start dhcp).'
    ],
    losning: [{ k: 'ipconfig /all' }, { k: 'sc qc dhcp' }, { k: 'sc config dhcp start= auto' }, { k: 'net start dhcp' }, { k: 'ping www.google.com' }],
    genomgang: {
      orsak: '"Optimeringsprogrammet" hade stängt av tjänsten DHCP Client. Utan den kan Windows inte be routern om en IP-adress.',
      lardom: 'En adress som börjar på 169.254 kallas APIPA och är Windows nödlösning när DHCP inte svarar. Fråga dig då: är det DHCP-servern (alla drabbas) eller den här klienten (bara en drabbas)?',
      minnesregel: 'APIPA = 169.254.x.x = "Ingen DHCP svarade".'
    }
  });

  A.push({
    id: 'dns', nr: 2052, titel: 'Ingen hjemmesider virker', niva: 2,
    omrade: 'Nätverk', aplus: 'Core 1, domän 2: Networking',
    pc: 'PC-LARS', kanal: 'Chatt från Köpenhamnskontoret', sprak: 'da',
    meddelande: 'Hej. Jeg kan ikke komme ind på nogen hjemmesider siden i går. Teams virker heller ikke. Kan du hjælpe mig? Jeg skal bestille varer i dag.',
    oversattning: 'Hej. Jag kommer inte in på några webbsidor sedan i går. Teams fungerar inte heller. Kan du hjälpa mig? Jag ska beställa varor i dag.',
    fragor: [
      { id: 'nar', fraga: 'När fungerade det senast?', svar: 'I går formiddag virkede det fint.', sv: 'I går förmiddag fungerade det fint.', viktig: true },
      { id: 'andrat', fraga: 'Har du ändrat något på datorn?', svar: 'Ja, måske. Jeg fulgte en vejledning på nettet: "Få hurtigere internet ved at skifte DNS-server". Jeg skrev nogle tal ind i netværksindstillingerne.', sv: 'Ja, kanske. Jag följde en guide på nätet: "Få snabbare internet genom att byta DNS-server". Jag skrev in några siffror i nätverksinställningarna.', viktig: true },
      { id: 'fler', fraga: 'Gäller det fler än dig?', svar: 'Nej, Mette ved siden af har ingen problemer.', sv: 'Nej, Mette bredvid har inga problem.', viktig: true },
      { id: 'fel', fraga: 'Vad står det i webbläsaren?', svar: 'Der står noget med "DNS_PROBE_FINISHED".', sv: 'Det står något med "DNS_PROBE_FINISHED".' }
    ],
    forbered: function (v, pc) { pc.nic.dnsAuto = false; pc.nic.statisk.dns = ['192.168.10.250']; },
    teorier: [
      { id: 'dns', text: 'En felaktig DNS-server är inskriven för hand', ratt: true },
      { id: 'isp', text: 'Internetlinjen är nere', varfor: 'ping 8.8.8.8 svarar. Internet fungerar, det är bara namnen som inte går att slå upp.' },
      { id: 'kabel', text: 'Nätverkskabeln är ur', varfor: 'Datorn har en riktig IP-adress och når både routern och internet med ping.' },
      { id: 'brandvagg', text: 'Brandväggen blockerar webbläsaren', varfor: 'Felet syns redan i nslookup, som inte har med webbläsaren att göra.' }
    ],
    bevis: ['kmd:ipconfig', 'kmd:ping', 'kmd:nslookup', 'verktyg:natverk', 'kmd:netsh show', 'surf'],
    arLost: function (v, pc) { return kanSurfa(v, pc); },
    testSvar: { ja: 'Ja, nu virker det igen. Tusind tak!', nej: 'Nej, det virker stadig ikke.' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Förklara att nätverksinställningarna delas ut automatiskt och be Lars höra av sig till supporten innan han ändrar dem', ratt: true },
        { text: 'Byta internetleverantör', varfor: 'Leverantören hade inget med felet att göra.' },
        { text: 'Skriva in 8.8.8.8 som DNS på alla datorer', varfor: 'Då slutar kontorets egna namn (fil01, intranet) att fungera, eftersom bara routern känner till dem.' }
      ]
    },
    ledtradar: [
      'Testa i två steg: fungerar ping 8.8.8.8 (en adress)? Fungerar ping www.google.com (ett namn)?',
      'Adressen fungerar men namnet gör det inte. Då är det DNS. Kör ipconfig /all och titta på raden DNS Servers. Jämför med Default Gateway.',
      'DNS-servern är satt till 192.168.10.250, som inte finns. Ställ tillbaka till automatiskt: netsh interface ip set dns "Ethernet" dhcp (eller i verktyget Nätverk).'
    ],
    losning: [{ k: 'ping 8.8.8.8' }, { k: 'nslookup www.google.com' }, { k: 'ipconfig /all' }, { k: 'netsh interface ip set dns "Ethernet" dhcp' }, { k: 'ping www.google.com' }],
    genomgang: {
      orsak: 'Lars hade skrivit in en DNS-server som inte finns (192.168.10.250) efter en guide på nätet.',
      lardom: 'Det klassiska DNS-tecknet: ping till en IP-adress fungerar, men ping till ett namn gör det inte. nslookup visar vilken server som tillfrågas och att den inte svarar.',
      minnesregel: 'Cats Always Love Getting Into Nests: sista steget är Name. Går adressen men inte namnet är det DNS.'
    }
  });

  A.push({
    id: 'spooler', nr: 2053, titel: 'Utskriften har fastnat', niva: 2,
    omrade: 'Skrivare', aplus: 'Core 1, domän 5: Hardware and Network Troubleshooting',
    pc: 'PC-ANNA', kanal: 'Besök i receptionen',
    meddelande: 'Besökslistan vill inte skrivas ut. Jag har tryckt på Skriv ut flera gånger, och nu ligger det en hel hög dokument i kön som jag inte kan ta bort. Det står "Deleting" men inget händer.',
    fragor: [
      { id: 'fel', fraga: 'Står det något på skrivarens display?', svar: 'Jag gick dit och tittade. Det står "Ready" och det finns papper.', viktig: true },
      { id: 'fler', fraga: 'Kan andra skriva ut?', svar: 'Ja, Elin skrev ut något för fem minuter sedan.', viktig: true },
      { id: 'nar', fraga: 'När började det?', svar: 'När jag skrev ut besökslistan. Word kraschade precis när jag tryckte på Skriv ut.' }
    ],
    forbered: function (v, pc) {
      SIM.laggIKo(pc, 'Besökslista.docx', { fastnat: true });
      SIM.laggIKo(pc, 'Besökslista.docx');
      SIM.laggIKo(pc, 'Faktura 2291.pdf');
    },
    teorier: [
      { id: 'ko', text: 'Ett trasigt dokument har fastnat först i kön och blockerar resten', ratt: true },
      { id: 'papper', text: 'Papperet är slut', varfor: 'Displayen visar "Ready" och Elin kunde skriva ut.' },
      { id: 'nat', text: 'Skrivaren är avstängd eller har tappat nätverket', varfor: 'Skrivaren svarar på ping och andra kan skriva ut. Felet sitter på Annas dator.' },
      { id: 'drivrutin', text: 'Skrivardrivrutinen är trasig', varfor: 'Drivrutinen fungerade fram till att Word kraschade mitt i en utskrift. Kön visar ett dokument med felstatus.' }
    ],
    bevis: ['verktyg:skrivare', 'titta:skrivare', 'kmd:dir', 'kmd:sc query', 'kmd:net start', 'kmd:ping'],
    arLost: function (v, pc) { return pc.utskriftsko.length === 0 && pc.tjanster.Spooler.status === 'Running'; },
    testSvar: { ja: 'Kön är tom och nu kom besökslistan ut när jag skrev ut den på nytt. Tack!', nej: 'Nej, det ligger fortfarande dokument kvar i kön.' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Köpa en ny skrivare', varfor: 'Skrivaren fungerade hela tiden.' },
        { text: 'Visa Anna att man väntar i stället för att trycka på Skriv ut flera gånger, och se till att Word är uppdaterat', ratt: true },
        { text: 'Stänga av Print Spooler för gott', varfor: 'Utan Print Spooler går det inte att skriva ut alls.' }
      ]
    },
    ledtradar: [
      'Skrivaren mår bra och andra kan skriva ut. Titta i utskriftskön på Annas dator (verktyget Skrivare).',
      'Det första dokumentet har felstatus och går inte att ta bort. Kön sköts av tjänsten Print Spooler, och dokumenten ligger som filer i C:\\Windows\\System32\\spool\\PRINTERS.',
      'Tre steg: net stop spooler, sedan del C:\\Windows\\System32\\spool\\PRINTERS\\* och till sist net start spooler.'
    ],
    losning: [{ oppna: 'skrivare' }, { k: 'net stop spooler' }, { k: 'del C:\\Windows\\System32\\spool\\PRINTERS\\*' }, { k: 'net start spooler' }],
    genomgang: {
      orsak: 'Word kraschade mitt i en utskrift och lämnade ett trasigt dokument först i kön. Allt bakom det fastnade.',
      lardom: 'Utskriftskön är filer i en mapp som tjänsten Print Spooler sköter. Filerna är låsta så länge tjänsten kör. Därför: stoppa tjänsten, töm mappen, starta tjänsten.',
      minnesregel: 'Stop, Clear, Start: net stop spooler, töm PRINTERS-mappen, net start spooler.'
    }
  });

  A.push({
    id: 'diskfull', nr: 2054, titel: 'Det går inte att spara', niva: 2,
    omrade: 'Windows', aplus: 'Core 2, domän 3: Software Troubleshooting',
    pc: 'PC-OMAR', kanal: 'Telefon från lagret',
    meddelande: 'Jag försöker spara inventeringslistan men Excel säger att disken är full. Och i morse klagade Windows på att en uppdatering inte gick att installera.',
    fragor: [
      { id: 'fel', fraga: 'Vad står det exakt i felmeddelandet?', svar: '"Disken är full. Frigör utrymme och försök igen."', viktig: true },
      { id: 'nar', fraga: 'Hur länge har det varit så?', svar: 'Det har väl varnat ett tag, en röd stapel i Utforskaren. Men i dag tog det helt stopp.', viktig: true },
      { id: 'filer', fraga: 'Sparar du stora filer på datorn?', svar: 'Nej, bara Excel-listor. Jag slänger gamla filer i papperskorgen då och då, det borde väl hjälpa?' }
    ],
    forbered: function (v, pc) {
      pc.disk.anvantGB = 172; pc.disk.tempGB = 41.3; pc.disk.papperskorgGB = 14.2; pc.disk.uppdateringGB = 9.3;
      pc.handelser.unshift({ niva: 'Warning', kalla: 'srv', id: 2013, text: 'The C: disk is at or near capacity. You may need to delete some files.' });
    },
    teorier: [
      { id: 'skrap', text: 'Disken är full av tillfälliga filer, gamla uppdateringar och en papperskorg som aldrig tömts', ratt: true },
      { id: 'trasig', text: 'Hårddisken håller på att gå sönder', varfor: 'Diskens hälsa (wmic diskdrive get status) är OK. Den är inte trasig, den är full.' },
      { id: 'ratt', text: 'Omar saknar behörighet att spara i mappen', varfor: 'Då hade felet varit "Åtkomst nekad", inte "Disken är full".' },
      { id: 'virus', text: 'Ett virus fyller disken', varfor: 'Verktyget Lagring visar vad som tar plats: tillfälliga filer, papperskorg och gamla uppdateringar. Vanligt skräp.' }
    ],
    bevis: ['verktyg:lagring', 'kmd:dir', 'kmd:chkdsk', 'kmd:wmic', 'verktyg:logg'],
    arLost: function (v, pc) { return SIM.diskLedig(pc) >= 15; },
    testSvar: { ja: 'Nu gick det att spara. Och den röda stapeln är borta.', nej: 'Nej, det säger fortfarande att disken är full.' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Slå på Storage Sense, som rensar tillfälliga filer och papperskorgen automatiskt', ratt: true },
        { text: 'Be Omar att inte använda papperskorgen', varfor: 'Papperskorgen är bra att ha. Den behöver bara tömmas.' },
        { text: 'Stänga av Windows Update så att inga uppdateringsfiler sparas', varfor: 'Utan uppdateringar blir datorn osäker. Gamla uppdateringsfiler går att rensa bort.' }
      ]
    },
    ledtradar: [
      'Ta reda på VAD som tar plats innan du raderar något. Öppna verktyget Lagring (eller skriv cleanmgr).',
      'Tre kategorier är stora: tillfälliga filer, papperskorgen och gamla Windows-uppdateringar. Ingen av dem innehåller Omars arbete.',
      'Kryssa i alla tre i Lagring och kör Diskrensning.'
    ],
    losning: [{ oppna: 'lagring' }, { gor: 'disk.rensa', arg: { temp: true, papperskorg: true, uppdatering: true }, visa: 'Lagring: kryssa i tillfälliga filer, papperskorg och gamla uppdateringar, kör Diskrensning' }],
    genomgang: {
      orsak: 'C: var full av 41 GB tillfälliga filer, 14 GB i papperskorgen och 9 GB gamla uppdateringsfiler.',
      lardom: 'Filer i papperskorgen tar fortfarande plats tills den töms. En full systemdisk ger följdfel: uppdateringar misslyckas, program kraschar och Windows blir segt. Diskrensning tar bara sådant som är säkert att ta bort.',
      minnesregel: 'Full disk: titta först (vad tar plats?), rensa sedan skräp, aldrig användarens filer.'
    }
  });

  A.push({
    id: 'klocka', nr: 2055, titel: '"Anslutningen är inte privat" på alla sidor', niva: 2,
    omrade: 'Hårdvara', aplus: 'Core 1, domän 3: Hardware',
    pc: 'PC-ELIN', kanal: 'Besök på HR',
    meddelande: 'Varenda webbsida jag går in på säger "Anslutningen är inte privat" med en röd varning. Banken, lönesystemet, till och med Google. Har vi blivit hackade?',
    fragor: [
      { id: 'nar', fraga: 'När började det?', svar: 'I morse när jag startade datorn. I går fungerade allt.', viktig: true },
      { id: 'fel', fraga: 'Står det någon felkod under varningen?', svar: 'Ja, med små bokstäver: NET::ERR_CERT_DATE_INVALID.', viktig: true },
      { id: 'klocka', fraga: 'Vad visar klockan nere i hörnet?', svar: 'Oj. Den visar fel år! Det har jag inte tänkt på. Den har visat fel förut också, efter semestern, men då rättade den sig själv.', viktig: true },
      { id: 'fler', fraga: 'Gäller det fler än dig?', svar: 'Nej, Anna i receptionen har inga problem.' }
    ],
    forbered: function (v, pc) {
      pc.hardvara.cmosBatteri = false;
      pc.cmosFel = -Math.round(6.4 * 365) * 86400000;
      pc.klockfelMs = pc.cmosFel;
    },
    teorier: [
      { id: 'klocka', text: 'Datorns klocka går fel eftersom moderkortets batteri är slut', ratt: true },
      { id: 'hack', text: 'Någon avlyssnar trafiken (ett angrepp)', varfor: 'Ett angrepp ger sällan samma fel på precis alla säkra sidor. Felkoden pekar på DATUM, och datorns klocka visar fel år.' },
      { id: 'cert', text: 'Webbplatsernas certifikat har gått ut', varfor: 'Att alla webbplatser skulle glömma förnya sina certifikat samma dag är inte rimligt. Det gemensamma är Elins dator.' },
      { id: 'dns', text: 'DNS pekar till fel servrar', varfor: 'Sidorna hittas och svarar. Det är certifikatens datum som inte stämmer med datorns klocka.' }
    ],
    bevis: ['surf', 'kmd:date', 'kmd:time', 'verktyg:tid', 'kmd:w32tm'],
    arLost: function (v, pc) { return pc.pa && Math.abs(pc.klockfelMs) < 86400000 && kanSurfa(v, pc); },
    grundorsak: function (v, pc) { return pc.hardvara.cmosBatteri; },
    grundorsakText: 'batteriet på moderkortet är fortfarande slut, så klockan nollställs igen nästa gång datorn blir strömlös.',
    testSvar: { ja: 'Varningarna är borta och klockan visar rätt. Vilken lättnad, jag trodde vi var hackade.', nej: 'Nej, den röda varningen kommer fortfarande.' },
    forebygg: {
      fraga: 'Samma batterier sitter i alla datorer från samma år. Vad gör du?',
      val: [
        { text: 'Lär alla att klicka förbi certifikatvarningen', varfor: 'Farligt. Då klickar de förbi även den dag varningen är äkta.' },
        { text: 'Stänger av automatisk tid i Windows', varfor: 'Då rättar klockan sig aldrig.' },
        { text: 'Noterar datorernas ålder och byter CR2032-batteri vid nästa service på de som är lika gamla', ratt: true }
      ]
    },
    ledtradar: [
      'Läs felkoden noga: NET::ERR_CERT_DATE_INVALID. Vilket ord sticker ut? Kontrollera datorns datum med date /t.',
      'Klockan går flera år fel. Rätta den med w32tm /resync eller i verktyget Datum och tid. Men varför tappar en dator klockan när den varit avstängd?',
      'Moderkortets batteri (CR2032) håller klockan vid liv. Stäng av datorn, dra ur strömkabeln, ta på ESD-armband, öppna chassit och byt batteriet. Starta och synka klockan igen.'
    ],
    losning: [
      { surfa: 'https://www.google.com' }, { k: 'date /t' }, { k: 'w32tm /resync' },
      { gor: 'dator.stangAv' }, { gor: 'fysisk.stromkabelUr' }, { gor: 'fysisk.esdPa' }, { gor: 'fysisk.oppnaChassi' },
      { gor: 'fysisk.bytCmos' }, { gor: 'fysisk.stangChassi' }, { gor: 'fysisk.stromkabelI' }, { gor: 'dator.starta' }, { k: 'w32tm /resync' }
    ],
    genomgang: {
      orsak: 'Moderkortets batteri (CMOS-batteriet, ett CR2032) var slut. Varje gång datorn blev strömlös nollställdes klockan till ett gammalt datum.',
      lardom: 'Säkra webbsidor (https) har certifikat som gäller mellan två datum. Tror datorn att det är ett helt annat år ser alla certifikat ogiltiga ut. Att bara ställa klockan löser symptomet. Batteriet är grundorsaken.',
      minnesregel: 'Fel datum efter strömlöshet = CMOS-batteriet (CR2032).'
    }
  });

  A.push({
    id: 'last', nr: 2056, titel: 'Kan inte logga in efter semestern', niva: 2,
    omrade: 'Säkerhet', aplus: 'Core 2, domän 2: Security',
    pc: 'PC-KARIN', kanal: 'Telefon',
    meddelande: 'Hej, det är Karin på ekonomi. Jag är tillbaka från semestern och kommer inte in på datorn. Jag har provat lösenordet säkert tio gånger. Nu står det att kontot är låst. Kan du låsa upp det?',
    fragor: [
      { id: 'identitet', fraga: 'Innan jag gör något: kan du säga ditt anställningsnummer, så att jag vet att det är du?', svar: 'Javisst, 2041. Bra att ni kollar, förresten.', viktig: true },
      { id: 'fel', fraga: 'Vad står det exakt på skärmen?', svar: '"The referenced account is currently locked out and may not be logged on to."', viktig: true },
      { id: 'capslock', fraga: 'Är Caps Lock på?', svar: 'Oj. Ja, lampan lyser faktiskt. Det förklarar varför lösenordet var "fel" hela tiden.' },
      { id: 'andrat', fraga: 'Har du bytt lösenord nyligen?', svar: 'Nej, det är samma som före semestern.' }
    ],
    forbered: function (v, pc) { pc.konton.karin.last = true; },
    teorier: [
      { id: 'last', text: 'Kontot har låsts efter för många felaktiga lösenordsförsök', ratt: true },
      { id: 'utgatt', text: 'Lösenordet har gått ut', varfor: 'net user karin visar "Password expires: Never". Däremot står "Account active: Locked".' },
      { id: 'borta', text: 'Kontot har tagits bort', varfor: 'Kontot finns kvar, det syns i net user.' },
      { id: 'tangentbord', text: 'Tangentbordet är trasigt', varfor: 'Caps Lock förklarar de felaktiga försöken, men nu är kontot låst oavsett vad hon skriver.' }
    ],
    bevis: ['kmd:net user', 'verktyg:anvandare'],
    arLost: function (v, pc) { return !pc.konton.karin.last && pc.konton.karin.aktiv; },
    testSvar: { ja: 'Jag är inne! Med Caps Lock avstängt den här gången.', nej: 'Det står fortfarande att kontot är låst.' },
    bedom: function (spel) {
      var fore = spel.logg.filter(function (r) { return r.typ === 'fraga' && r.id === 'identitet'; })[0];
      var andring = spel.forstaAndring();
      if (andring >= 0 && (!fore || fore.nr > andring)) {
        return [{ text: 'Du låste upp ett konto åt någon i telefon utan att först kontrollera vem det var. Så går social engineering till.', poang: 10 }];
      }
      return [];
    },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Ta bort kontoutelåsningen helt', varfor: 'Utelåsningen skyddar mot att någon gissar lösenord. Den ska vara kvar.' },
        { text: 'Tipsa om att titta efter Caps Lock-varningen vid inloggning, och behålla utelåsningen som skydd', ratt: true },
        { text: 'Ge Karin ett enklare lösenord', varfor: 'Ett enklare lösenord är ett sämre lösenord.' }
      ]
    },
    ledtradar: [
      'Någon ringer och vill ha ett konto upplåst. Vad måste du veta säkert innan du hjälper till?',
      'Kontrollera identiteten först. Titta sedan på kontot med net user karin och läs raden "Account active".',
      'Lås upp med net user karin /active:yes (eller i verktyget Lokala användare).'
    ],
    losning: [{ k: 'net user karin' }, { k: 'net user karin /active:yes' }],
    genomgang: {
      orsak: 'Karin skrev lösenordet med Caps Lock på tills kontot låstes av skyddet mot lösenordsgissning.',
      lardom: 'Tekniskt är det ett kommando. Det viktiga är ordningen: kontrollera VEM som ber om hjälp innan du låser upp eller byter lösenord. Angripare ringer gärna supporten och låtsas vara en stressad anställd.',
      minnesregel: 'Verify before you trust: identitet först, åtgärd sen.'
    }
  });

  A.push({
    id: 'mappad', nr: 2057, titel: 'Z: är borta', niva: 2,
    omrade: 'Windows', aplus: 'Core 2, domän 1: Operating Systems',
    pc: 'PC-JONAS', kanal: 'Chatt',
    meddelande: 'Enheten Z: med alla offerter har försvunnit ur Utforskaren. Jag hittar inte kundmappen och kunden väntar på en offert.',
    fragor: [
      { id: 'nar', fraga: 'När såg du Z: senast?', svar: 'I fredags. I dag var den borta.', viktig: true },
      { id: 'andrat', fraga: 'Har du gjort något med enheterna i Utforskaren?', svar: 'Jag städade lite bland genvägarna i fredags. Högerklickade och valde "Koppla från" på något jag trodde var gammalt.', viktig: true },
      { id: 'fler', fraga: 'Har kollegorna kvar sin Z:?', svar: 'Ja, Anna ser alla mappar som vanligt.', viktig: true }
    ],
    forbered: function (v, pc) { delete pc.mappade['Z:']; },
    teorier: [
      { id: 'mappning', text: 'Mappningen av Z: har kopplats från på Jonas dator', ratt: true },
      { id: 'server', text: 'Filservern FIL01 är nere', varfor: 'ping fil01 svarar och kollegorna ser sina filer.' },
      { id: 'nat', text: 'Jonas dator har tappat nätverket', varfor: 'Allt annat på nätet fungerar från datorn.' },
      { id: 'raderat', text: 'Filerna är raderade från servern', varfor: 'Anna ser alla mappar. Det är bara Jonas genväg (mappningen) som saknas.' }
    ],
    bevis: ['kmd:net use', 'kmd:ping'],
    arLost: function (v, pc) { return (pc.mappade['Z:'] || '').toLowerCase() === '\\\\fil01\\gemensam'; },
    testSvar: { ja: 'Z: är tillbaka med alla kundmappar. Tack!', nej: 'Nej, jag ser fortfarande ingen Z:.' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Låta enheten mappas automatiskt vid inloggning (inloggningsskript eller grupprincip), så kommer den tillbaka av sig själv', ratt: true },
        { text: 'Flytta alla offerter till Jonas skrivbord', varfor: 'Då försvinner både säkerhetskopieringen och möjligheten för kollegor att komma åt dem.' },
        { text: 'Ge Jonas administratörsrätt', varfor: 'Det behövs inte för att mappa en enhet, och ger onödiga risker.' }
      ]
    },
    ledtradar: [
      'Z: är ingen riktig disk utan en genväg till en delad mapp på servern. Lista datorns nätverksenheter med net use.',
      'Listan är tom. Kontrollera att servern går att nå (ping fil01) innan du mappar om.',
      'Mappa enheten igen: net use Z: \\\\FIL01\\Gemensam'
    ],
    losning: [{ k: 'net use' }, { k: 'ping fil01' }, { k: 'net use Z: \\\\FIL01\\Gemensam' }],
    genomgang: {
      orsak: 'Jonas hade kopplat från nätverksenheten Z: av misstag när han städade i Utforskaren.',
      lardom: 'En mappad enhet är bara en bokstav som pekar på en delad mapp, skriven som \\\\server\\delning (en UNC-sökväg). Filerna låg kvar på servern hela tiden.',
      minnesregel: 'net use Z: \\\\SERVER\\DELNING. Två bakstreck före servern, ett före delningen.'
    }
  });

  A.push({
    id: 'lol', nr: 2058, titel: 'Lagg i lunchrummet', niva: 2,
    omrade: 'Nätverk', aplus: 'Core 1, domän 5: Hardware and Network Troubleshooting',
    pc: 'PC-LUNCHRUM', kanal: 'Besök i lunchrummet',
    meddelande: 'Tja! Jag vet att det inte är jobb, men chefen sa att jag fick fråga. Vi lirar LoL på lunchen och på den här datorn har jag 300 i ping och gubben teleporterar runt. I går var det 30. Det är ospelbart.',
    fragor: [
      { id: 'nar', fraga: 'När började det?', svar: 'I dag. I går lunch var det helt lugnt, 30 ms.', viktig: true },
      { id: 'andrat', fraga: 'Har du installerat något på datorn?', svar: 'Äh, kanske. Jag la in MolnSynk i går så att mina spelklipp laddas upp till molnet. Det är typ 80 GB. Men det borde väl inte störa?', viktig: true },
      { id: 'fler', fraga: 'Laggar det för de andra också?', svar: 'Nej, Omar spelar på sin dator bredvid och har 31 ms.', viktig: true },
      { id: 'fps', fraga: 'Är det låg FPS eller hög ping?', svar: 'FPS är fin, 144. Det är pingen som är röd.' }
    ],
    forbered: function (v, pc) {
      var proc = { namn: 'MolnSynk.exe', cpu: 6.5, minne: 240, nat: 46.8, natHog: true };
      pc.autostart.push({ namn: 'MolnSynk', aktiverad: true, paverkan: 'Hög', process: proc });
      pc.processer.push({ pid: 6844, namn: proc.namn, cpu: proc.cpu, minne: proc.minne, nat: proc.nat, natHog: true, franAutostart: 'MolnSynk' });
      pc.processer.push({ pid: 6900, namn: 'LeagueClient.exe', cpu: 2.1, minne: 610, nat: 0.2 });
    },
    teorier: [
      { id: 'uppladdning', text: 'Ett program på datorn laddar upp stora mängder data och tar all bandbredd', ratt: true },
      { id: 'riot', text: 'Spelets servrar har problem', varfor: 'Omar bredvid har 31 ms mot samma server. Och även ping 8.8.8.8 är hög från den här datorn.' },
      { id: 'lan', text: 'Kontorsnätet eller kabeln är dålig', varfor: 'ping 192.168.10.1 (routern) svarar på under 1 ms. Kontorsnätet mår bra.' },
      { id: 'grafik', text: 'Grafikkortet är för svagt', varfor: 'Svagt grafikkort ger låg FPS. Hög ping är alltid ett nätverksproblem.' }
    ],
    bevis: ['kmd:ping', 'kmd:tracert', 'kmd:pathping', 'verktyg:aktivitet', 'kmd:netstat'],
    arLost: function (v, pc) { return pc.pa && !pc.processer.some(function (p) { return p.natHog; }) && kanSurfa(v, pc); },
    grundorsak: function (v, pc) { return !pc.autostart.some(function (a) { return a.namn === 'MolnSynk' && a.aktiverad; }); },
    grundorsakText: 'MolnSynk ligger kvar i autostart och börjar ladda upp igen nästa gång datorn startar.',
    testSvar: { ja: '31 ms! Nu kör vi. Tack!', nej: 'Nä, fortfarande röd ping.' },
    forebygg: {
      fraga: 'Viktor vill fortfarande säkerhetskopiera sina klipp. Vad föreslår du?',
      val: [
        { text: 'Låta uppladdningen gå på natten eller sätta en hastighetsgräns i programmet, och påminna om att fråga IT innan man installerar saker på jobbdatorer', ratt: true },
        { text: 'Uppgradera kontorets internet', varfor: 'Dyrt, och en obegränsad uppladdning äter upp en snabbare linje också.' },
        { text: 'Förbjuda spel i lunchrummet', varfor: 'Spelet var inte problemet. Uppladdningen hade stört videomöten lika mycket.' }
      ]
    },
    ledtradar: [
      'Mät i stället för att gissa. ping euw.leagueoflegends.com visar pingen mot spelservern. Jämför med ping 192.168.10.1 (routern).',
      'Routern svarar snabbt men allt utanför är segt, och bara från den här datorn. Något på datorn använder linjen. Öppna Aktivitetshanteraren och titta på kolumnen Nätverk.',
      'MolnSynk.exe laddar upp i full fart. Avsluta den i Aktivitetshanteraren och stäng av den under fliken Autostart, annars startar den igen.'
    ],
    losning: [
      { k: 'ping -n 8 euw.leagueoflegends.com' }, { k: 'ping 192.168.10.1' }, { oppna: 'aktivitet' },
      { gor: 'process.avsluta', arg: 6844, visa: 'Aktivitetshanteraren: avsluta MolnSynk.exe' },
      { gor: 'autostart.vaxla', arg: 'MolnSynk', visa: 'Aktivitetshanteraren, fliken Autostart: inaktivera MolnSynk' },
      { k: 'ping euw.leagueoflegends.com' }
    ],
    genomgang: {
      orsak: 'MolnSynk laddade upp 80 GB spelklipp och fyllde hela linjen ut från kontoret.',
      lardom: 'Hög ping är nätverk, låg FPS är grafik. Genom att pinga i två steg (routern, sedan internet) ser man var fördröjningen uppstår. Aktivitetshanterarens nätverkskolumn pekar ut programmet.',
      minnesregel: 'Dela upp problemet: lokalt nät (ping gateway) eller utanför (ping internet)?'
    }
  });

  // ==========================================================
  //  NIVÅ 3 – Senior tekniker: lurigare fel
  // ==========================================================

  A.push({
    id: 'gateway', nr: 3061, titel: 'Jeg kan printe, men ikke komme på nettet', niva: 3,
    omrade: 'Nätverk', aplus: 'Core 1, domän 2: Networking',
    pc: 'PC-METTE', kanal: 'Chatt från Köpenhamnskontoret', sprak: 'da',
    meddelande: 'Godmorgen! Min computer opfører sig mærkeligt. Jeg kan godt printe og åbne filer på serveren, men jeg kan ikke komme på internettet. Ingen mails, ingen hjemmesider.',
    oversattning: 'God morgon! Min dator beter sig konstigt. Jag kan skriva ut och öppna filer på servern, men jag kommer inte ut på internet. Inga mejl, inga webbsidor.',
    fragor: [
      { id: 'nar', fraga: 'När fungerade det senast?', svar: 'I fredags. Jeg havde computeren med hjem i weekenden.', sv: 'I fredags. Jag hade datorn med hem över helgen.', viktig: true },
      { id: 'andrat', fraga: 'Ändrades något när datorn var hemma?', svar: 'Min kæreste hjalp mig med at komme på vores netværk derhjemme. Han skrev en masse tal ind i netværksindstillingerne, fordi det ikke virkede automatisk.', sv: 'Min sambo hjälpte mig att komma in på vårt nätverk hemma. Han skrev in en massa siffror i nätverksinställningarna, eftersom det inte fungerade automatiskt.', viktig: true },
      { id: 'fler', fraga: 'Gäller det fler än dig?', svar: 'Nej, kun mig. Lars er på nettet.', sv: 'Nej, bara mig. Lars är ute på nätet.', viktig: true },
      { id: 'vad', fraga: 'Exakt vad fungerar och vad fungerar inte?', svar: 'Printeren og drevet Z: virker. Alt uden for huset virker ikke.', sv: 'Skrivaren och enheten Z: fungerar. Allt utanför huset fungerar inte.' }
    ],
    forbered: function (v, pc) {
      pc.nic.dhcp = false; pc.nic.dnsAuto = false; pc.nic.lease = null;
      pc.nic.statisk = { ip: '192.168.10.104', mask: '255.255.255.0', gateway: '192.168.1.1', dns: ['192.168.10.1'] };
    },
    teorier: [
      { id: 'gateway', text: 'Fel default gateway är inskriven för hand', ratt: true },
      { id: 'dns', text: 'DNS-servern är fel', varfor: 'ping www.google.com lyckas slå upp namnet till en IP-adress. DNS fungerar. Det är vägen ut som saknas.' },
      { id: 'isp', text: 'Internet är nere på kontoret', varfor: 'Lars och alla andra är ute på nätet.' },
      { id: 'kabel', text: 'Nätverkskabeln glappar', varfor: 'Skrivaren och servern nås utan problem. Det lokala nätet fungerar felfritt.' }
    ],
    bevis: ['kmd:ipconfig', 'kmd:ping', 'kmd:tracert', 'verktyg:natverk', 'kmd:netsh show'],
    arLost: function (v, pc) { return kanSurfa(v, pc); },
    testSvar: { ja: 'Ja! Nu kommer mine mails. Mange tak for hjælpen!', nej: 'Nej, jeg kan stadig ikke komme på nettet.' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Förbjuda att jobbdatorer tas hem', varfor: 'Onödigt hårt. Med automatiska inställningar fungerar datorn på båda ställena.' },
        { text: 'Skriva upp kontorets siffror på en lapp till Mette', varfor: 'Då måste hon ändra för hand varje gång hon byter plats.' },
        { text: 'Låta datorn hämta adress automatiskt (DHCP), så fungerar den både hemma och på kontoret', ratt: true }
      ]
    },
    ledtradar: [
      'Det lokala fungerar, det som ligger utanför fungerar inte. Vilken inställning talar om för datorn vart den ska skicka allt som INTE är lokalt?',
      'Kör ipconfig /all. Jämför IP-adressen med Default Gateway. Ligger de på samma nät? Titta också på raden DHCP Enabled.',
      'Gatewayen är 192.168.1.1 (hemmets router) men kontorets nät är 192.168.10.x. Ställ tillbaka till automatiskt: netsh interface ip set address "Ethernet" dhcp'
    ],
    losning: [{ k: 'ipconfig /all' }, { k: 'ping 192.168.10.1' }, { k: 'ping 8.8.8.8' }, { k: 'netsh interface ip set address "Ethernet" dhcp' }, { k: 'ping 8.8.8.8' }],
    genomgang: {
      orsak: 'Datorn hade fasta nätverksinställningar från hemmet kvar. Default gateway pekade på 192.168.1.1, en adress som inte finns på kontorets nät 192.168.10.x.',
      lardom: 'Default gateway är dörren ut ur det egna nätet. Är den fel når man allt lokalt (skrivare, server) men ingenting utanför. Gatewayen måste ligga på samma nät som datorns egen adress.',
      minnesregel: 'Cats Always Love Getting Into Nests: Gateway. Lokalt funkar, internet funkar inte = titta på gatewayen.'
    }
  });

  A.push({
    id: 'hosts', nr: 3062, titel: 'Banken ser konstig ut', niva: 3,
    omrade: 'Säkerhet', aplus: 'Core 2, domän 2: Security',
    pc: 'PC-SARA', kanal: 'Besök hos VD',
    meddelande: 'När jag går in på Öresundsbanken ser sidan annorlunda ut. Den ber om ALLA mina engångskoder på en gång, och det gröna i loggan är fel nyans. Adressen är rätt, jag har kollat tre gånger. Vågar jag logga in?',
    fragor: [
      { id: 'loggat', fraga: 'Har du skrivit in några uppgifter på sidan?', svar: 'Nej. Det kändes fel, så jag stannade. Var det dumt?', viktig: true },
      { id: 'adress', fraga: 'Vilken adress skriver du in?', svar: 'www.oresundsbanken.example, samma som alltid. Jag har den som bokmärke.', viktig: true },
      { id: 'andrat', fraga: 'Har du installerat eller öppnat något ovanligt nyligen?', svar: 'Jag fick ett mejl med en "faktura" förra veckan. Den öppnades aldrig riktigt, det blinkade bara till ett svart fönster.', viktig: true },
      { id: 'fler', fraga: 'Ser banken konstig ut på andra datorer?', svar: 'På mobilen ser den ut som vanligt.' }
    ],
    forbered: function (v, pc) {
      pc.filer[SIM.HOSTS_SOKVAG].text = SIM.STANDARD_HOSTS + '\n203.0.113.66    www.oresundsbanken.example\n';
    },
    teorier: [
      { id: 'hosts', text: 'Datorns hosts-fil har ändrats så att bankens namn pekar på en falsk server', ratt: true },
      { id: 'dns', text: 'Kontorets DNS-server ger fel svar', varfor: 'nslookup frågar DNS-servern direkt och får bankens riktiga adress. Felet ligger alltså före DNS, på den här datorn.' },
      { id: 'design', text: 'Banken har bytt utseende', varfor: 'ping visar att datorn går till 203.0.113.66, som inte är bankens adress. Och ingen bank ber om alla koder på en gång.' },
      { id: 'stavfel', text: 'Sara har skrivit fel adress', varfor: 'Adressen är rätt stavad. Det är datorn som översätter rätt namn till fel adress.' }
    ],
    bevis: ['kmd:nslookup', 'kmd:ping', 'kmd:type hosts', 'surf'],
    arLost: function (v, pc) {
      var r = SIM.surfa(v, pc, 'https://www.oresundsbanken.example');
      return r.ok && r.akta;
    },
    testSvar: { ja: 'Nu ser den ut som den ska, med en enda kodruta. Tack för att du tog det på allvar.', nej: 'Den ser fortfarande konstig ut.' },
    forebygg: {
      fraga: 'Den falska sidan är borta. Är du klar?',
      val: [
        { text: 'Ja, hosts-filen är ren och sidan fungerar', varfor: 'Något ÄNDRADE filen. Skadeprogrammet kan finnas kvar och göra om det.' },
        { text: 'Nej: gör en fullständig virussökning, och be Sara kontakta banken om hon är det minsta osäker på om hon skrivit in något', ratt: true },
        { text: 'Ja, men jag byter webbläsare åt henne', varfor: 'hosts-filen gäller för alla webbläsare. Och orsaken till ändringen är inte utredd.' }
      ]
    },
    ledtradar: [
      'Rätt namn men fel sida. Ta reda på vilken IP-adress namnet blir på den här datorn (ping) och vad DNS-servern säger (nslookup). Är det samma?',
      'DNS säger en adress, men datorn använder en annan. Vad tittar Windows i FÖRE DNS? En textfil i C:\\Windows\\System32\\drivers\\etc.',
      'Öppna filen med notepad C:\\Windows\\System32\\drivers\\etc\\hosts, ta bort raden med bankens namn och spara.'
    ],
    losning: [
      { surfa: 'https://www.oresundsbanken.example' }, { k: 'nslookup www.oresundsbanken.example' }, { k: 'ping www.oresundsbanken.example' },
      { k: 'type C:\\Windows\\System32\\drivers\\etc\\hosts' },
      { gor: 'fil.spara', arg: { sokvag: SIM.HOSTS_SOKVAG, text: SIM.STANDARD_HOSTS }, visa: 'Terminalen: notepad C:\\Windows\\System32\\drivers\\etc\\hosts, ta bort raden med banken och spara' }
    ],
    genomgang: {
      orsak: 'Ett skadeprogram (från den falska "fakturan") hade lagt till en rad i hosts-filen som skickade bankens namn till en bluffserver.',
      lardom: 'Windows letar i hosts-filen innan det frågar DNS. Därför kan ping och webbläsaren hamna fel fast nslookup (som bara frågar DNS) visar rätt. Skillnaden mellan de två är själva beviset.',
      minnesregel: 'Namnuppslag i Windows: hosts-filen, sedan DNS-cachen, sedan DNS-servern.'
    }
  });

  A.push({
    id: 'dnscache', nr: 3063, titel: 'Intranätet fungerar för alla utom mig', niva: 3,
    omrade: 'Nätverk', aplus: 'Core 1, domän 2: Networking',
    pc: 'PC-OMAR', kanal: 'Telefon från lagret',
    meddelande: 'Intranätet går inte att öppna på min dator. "Sidan kan inte nås." Alla andra kommer in. Jag måste lägga in veckans leveranser där.',
    fragor: [
      { id: 'nar', fraga: 'När fungerade det senast?', svar: 'I morse vid sju. Sen åkte jag och lastade, och när jag kom tillbaka vid tio var det dött.', viktig: true },
      { id: 'fler', fraga: 'Fungerar det för andra?', svar: 'Ja, Elin la upp en nyhet där för en kvart sedan.', viktig: true },
      { id: 'andrat', fraga: 'Vet du om något ändrats med intranätet?', svar: 'Det kom ett mejl från IT i går: "Intranätet flyttas till en ny server onsdag kl. 08. Ni ska inte märka något."', viktig: true },
      { id: 'annat', fraga: 'Fungerar andra webbsidor?', svar: 'Ja, allt annat. Det är bara intranätet.' }
    ],
    forbered: function (v, pc) {
      // Intranätet flyttade i morse från FIL01 (.10) till en ny server (.20).
      v.ovriga.push({ typ: 'server', namn: 'WEB01', ip: '192.168.10.20', mac: '00-15-5D-0A-0A-14', pa: true, webb: 'intranat' });
      v.lokalDns['intranet.' + SIM.DOMAN] = '192.168.10.20';
      v.lokalDns['web01.' + SIM.DOMAN] = '192.168.10.20';
      v.server.webb = null;
      // Omars dator slog upp namnet före flytten och minns den gamla adressen.
      pc.dnsCache['intranet.' + SIM.DOMAN] = '192.168.10.10';
    },
    teorier: [
      { id: 'cache', text: 'Datorn minns intranätets gamla adress i sin DNS-cache', ratt: true },
      { id: 'server', text: 'Den nya intranätservern är nere', varfor: 'Andra kommer in. Servern mår bra.' },
      { id: 'dns', text: 'DNS-servern svarar med fel adress', varfor: 'nslookup intranet ger den nya adressen (192.168.10.20). DNS-servern har rätt. Det är datorn som inte frågar den.' },
      { id: 'hosts', text: 'hosts-filen pekar fel', varfor: 'Bra tanke, den slår också DNS. Men type på hosts-filen visar att den är orörd.' }
    ],
    bevis: ['kmd:nslookup', 'kmd:ping', 'kmd:ipconfig', 'kmd:type hosts', 'surf'],
    arLost: function (v, pc) { return SIM.surfa(v, pc, 'http://intranet.' + SIM.DOMAN).ok; },
    testSvar: { ja: 'Där är det! Nu lägger jag in leveranserna.', nej: 'Nej, "Sidan kan inte nås" fortfarande.' },
    forebygg: {
      fraga: 'Hur gör IT nästa serverflytt smidigare?',
      val: [
        { text: 'Sänker DNS-postens livslängd (TTL) några dagar före flytten, så att datorerna glömmer den gamla adressen snabbare', ratt: true },
        { text: 'Ber alla skriva in IP-adressen i stället för namnet', varfor: 'Då slutar det fungera för ALLA vid nästa flytt. Namn finns för att adresser ska kunna bytas.' },
        { text: 'Stänger av DNS-cachen på alla datorer', varfor: 'Då måste varje uppslag gå till servern. Allt blir långsammare, i onödan.' }
      ]
    },
    ledtradar: [
      'Jämför två svar på samma fråga: nslookup intranet (frågar DNS-servern) och ping intranet (det datorn faktiskt använder).',
      'Olika adresser! DNS-servern säger .20 men datorn använder .10. hosts-filen är orörd. Var mer kan datorn ha en gammal adress sparad? Titta med ipconfig /displaydns.',
      'Töm datorns DNS-cache med ipconfig /flushdns.'
    ],
    losning: [
      { surfa: 'http://intranet.oresund.local' }, { k: 'nslookup intranet' }, { k: 'ping intranet' },
      { k: 'ipconfig /displaydns' }, { k: 'ipconfig /flushdns' }, { surfa: 'http://intranet.oresund.local' }
    ],
    genomgang: {
      orsak: 'Intranätet flyttade till en ny server med ny IP-adress. Omars dator hade slagit upp namnet strax innan och mindes den gamla adressen i sin DNS-cache.',
      lardom: 'Datorn sparar DNS-svar en stund för att slippa fråga varje gång. När en adress byts kan gamla svar ligga kvar. ipconfig /flushdns tömmer minnet, ipconfig /displaydns visar det.',
      minnesregel: 'Funkar för alla utom en, efter en flytt? Flush DNS.'
    }
  });

  A.push({
    id: 'konflikt', nr: 3064, titel: 'Nätet går av och på', niva: 3,
    omrade: 'Nätverk', aplus: 'Core 1, domän 5: Hardware and Network Troubleshooting',
    pc: 'PC-JONAS', kanal: 'Chatt',
    meddelande: 'Mitt nät hackar. Teams-samtal bryts, sidor laddar halvt och sen funkar det igen i en minut. Det dök upp en ruta om en "adresskonflikt" men den försvann innan jag hann läsa.',
    fragor: [
      { id: 'nar', fraga: 'När började det?', svar: 'I går eftermiddag, strax efter två.', viktig: true },
      { id: 'andrat', fraga: 'Har något nytt kopplats in på kontoret?', svar: 'Lagret fick en ny etikettskrivare i går. Omar kopplade in den själv och knappade in en adress på displayen, sa han. Det var vid tvåtiden.', viktig: true },
      { id: 'fler', fraga: 'Har fler samma problem?', svar: 'Nej, det verkar bara vara jag.', viktig: true },
      { id: 'kabel', fraga: 'Har du rört nätverkskabeln?', svar: 'Nej, den sitter där den alltid suttit.' }
    ],
    forbered: function (v, pc) {
      v.ovriga.push({ typ: 'annan', namn: 'ETIKETT01', ip: '192.168.10.103', mac: '00-80-92-3C-77-10', pa: true });
      pc.handelser.unshift({ niva: 'Error', kalla: 'Tcpip', id: 4199,
        text: 'The system detected an address conflict for IP address 192.168.10.103 with the system having network hardware address 00-80-92-3C-77-10. Network operations on this system may be disrupted as a result.' });
    },
    teorier: [
      { id: 'konflikt', text: 'En annan apparat på nätet använder samma IP-adress som Jonas dator', ratt: true },
      { id: 'kabel', text: 'Nätverkskabeln glappar', varfor: 'Rimlig gissning vid ryckigt nät. Men ipconfig /all visar "(Duplicate)" efter adressen, och loggboken pekar ut en annan MAC-adress.' },
      { id: 'router', text: 'Routern är överbelastad', varfor: 'Då hade alla märkt det. Bara Jonas är drabbad.' },
      { id: 'drivrutin', text: 'Nätverkskortets drivrutin är trasig', varfor: 'Enhetshanteraren visar inget fel, och felet började precis när en ny apparat kopplades in.' }
    ],
    bevis: ['kmd:ipconfig', 'kmd:ping', 'kmd:arp', 'verktyg:logg'],
    arLost: function (v, pc) { return !SIM.ipKonflikt(v, pc) && kanSurfa(v, pc); },
    testSvar: { ja: 'Stabilt nu. Teams hackar inte längre.', nej: 'Nej, det hackar fortfarande.' },
    forebygg: {
      fraga: 'Jonas har fått en ny adress. Hur löser du det på riktigt?',
      val: [
        { text: 'Ger Jonas dator en statisk adress också', varfor: 'Då har du två handknappade adresser att hålla reda på. Risken för nästa krock ökar.' },
        { text: 'Flyttar etikettskrivaren till en adress utanför DHCP-poolen (eller gör en reservation i routern) och skriver upp den', ratt: true },
        { text: 'Stänger av DHCP i routern', varfor: 'Då får ingen dator någon adress automatiskt.' }
      ]
    },
    ledtradar: [
      'Läs felet som Jonas inte hann läsa. Det finns sparat i Loggboken. Kör också ipconfig /all och titta noga på raden IPv4 Address.',
      'Två apparater har 192.168.10.103. Routern delade ut adressen till Jonas, och någon har knappat in samma adress för hand på en annan apparat.',
      'Snabbaste hjälpen för Jonas: ipconfig /release och sedan ipconfig /renew. Routern upptäcker att adressen är upptagen och ger honom en ny.'
    ],
    losning: [{ k: 'ipconfig /all' }, { k: 'ping -n 8 192.168.10.1' }, { oppna: 'logg' }, { k: 'ipconfig /release' }, { k: 'ipconfig /renew' }],
    genomgang: {
      orsak: 'Den nya etikettskrivaren fick adressen 192.168.10.103 inknappad för hand. Samma adress hade routern redan delat ut till Jonas dator via DHCP.',
      lardom: 'Två apparater med samma IP-adress turas om att "vinna", och förbindelsen hackar för båda. Fasta adresser ska ligga UTANFÖR det område som DHCP delar ut från (här 192.168.10.100 till 199), eller reserveras i routern.',
      minnesregel: 'Statiska adresser utanför DHCP-poolen. Alltid.'
    }
  });

  A.push({
    id: 'proxy', nr: 3065, titel: 'Webben är död men Teams fungerar', niva: 3,
    omrade: 'Windows', aplus: 'Core 2, domän 3: Software Troubleshooting',
    pc: 'PC-JONAS', kanal: 'Chatt (ja, chatten fungerar)',
    meddelande: 'Jag kan inte öppna en enda webbsida, varken i Edge eller Chrome. Men Teams fungerar, jag skriver ju till dig. Hur går det ihop?',
    fragor: [
      { id: 'fel', fraga: 'Vad står det för felkod i webbläsaren?', svar: 'ERR_PROXY_CONNECTION_FAILED.', viktig: true },
      { id: 'andrat', fraga: 'Har du installerat eller avinstallerat något?', svar: 'Jag provade en gratis "annonsblockerare med VPN" i går. Den var seg, så jag avinstallerade den i morse.', viktig: true },
      { id: 'nar', fraga: 'När slutade det fungera?', svar: 'I morse, direkt efter att jag tog bort det där programmet.', viktig: true },
      { id: 'fler', fraga: 'Gäller det fler än dig?', svar: 'Nej, bara mig.' }
    ],
    forbered: function (v, pc) { pc.proxy = { aktiv: true, adress: '127.0.0.1', port: '8080' }; },
    teorier: [
      { id: 'proxy', text: 'En proxyinställning ligger kvar efter programmet som avinstallerades', ratt: true },
      { id: 'dns', text: 'DNS fungerar inte', varfor: 'ping www.google.com slår upp namnet och får svar. DNS och internet fungerar.' },
      { id: 'isp', text: 'Internet är nere', varfor: 'Teams fungerar och ping når internet.' },
      { id: 'webblasare', text: 'Webbläsaren är trasig och måste installeras om', varfor: 'Samma fel i både Edge och Chrome. Då är det något de har gemensamt: Windows proxyinställning.' }
    ],
    bevis: ['surf', 'kmd:ping', 'kmd:nslookup', 'verktyg:natverk', 'kmd:netsh'],
    arLost: function (v, pc) { return kanSurfa(v, pc); },
    testSvar: { ja: 'Sidorna laddar igen. Aldrig mer gratis-VPN.', nej: 'Nej, samma felkod.' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Låta bara godkända program installeras, och erbjuda företagets egna VPN om Jonas behöver ett', ratt: true },
        { text: 'Installera en proxyserver på kontoret så att inställningen fungerar', varfor: 'Det löser inte grundproblemet: okända program som ändrar nätverksinställningar.' },
        { text: 'Byta webbläsare på alla datorer', varfor: 'Proxyinställningen gäller alla webbläsare.' }
      ]
    },
    ledtradar: [
      'Felkoden är en ledtråd i sig: ERR_PROXY_CONNECTION_FAILED. Kontrollera först att internet i övrigt fungerar med ping www.google.com.',
      'Internet fungerar, men webbläsarna försöker gå via en mellanhand (proxy) som inte finns. Var ställer man in proxy i Windows? Öppna verktyget Nätverk.',
      'I Nätverk, under Proxy: stäng av "Använd en proxyserver" och spara.'
    ],
    losning: [{ surfa: 'https://www.google.com' }, { k: 'ping www.google.com' }, { oppna: 'natverk' }, { gor: 'nat.sparaProxy', arg: { aktiv: false }, visa: 'Nätverk, Proxy: stäng av "Använd en proxyserver" och spara' }],
    genomgang: {
      orsak: 'Gratisprogrammet ställde in en proxy (127.0.0.1:8080, alltså sig självt). När programmet avinstallerades låg inställningen kvar och pekade på ingenting.',
      lardom: 'En proxy är en mellanhand för webbtrafik. Program som inte använder proxyinställningen (som Teams och ping) fungerar ändå, och det är den skillnaden som avslöjar felet. Läs alltid felkoden ordentligt.',
      minnesregel: 'Webben död men ping lever = titta på proxy.'
    }
  });

  A.push({
    id: 'sfc', nr: 3066, titel: 'Windows kraschar efter strömavbrottet', niva: 3,
    omrade: 'Windows', aplus: 'Core 2, domän 3: Software Troubleshooting',
    pc: 'PC-ANNA', kanal: 'Besök i receptionen',
    meddelande: 'Sedan strömavbrottet i går är datorn knäpp. Startmenyn öppnas inte alltid, Inställningar stängs av sig själv och jag får rutor om att "explorer.exe har slutat fungera".',
    fragor: [
      { id: 'nar', fraga: 'När började det?', svar: 'Direkt efter strömavbrottet i går. Datorn stod och installerade uppdateringar när strömmen gick.', viktig: true },
      { id: 'fel', fraga: 'Vad står det i felrutorna?', svar: '"explorer.exe har slutat fungera" och något om en fil som heter twinui.dll.', viktig: true },
      { id: 'program', fraga: 'Kraschar dina vanliga program också?', svar: 'Nej, bokningssystemet och Word fungerar. Det är Windows egna saker som strular.' },
      { id: 'omstart', fraga: 'Har du startat om?', svar: 'Flera gånger. Det blir inte bättre.' }
    ],
    forbered: function (v, pc) {
      pc.systemfiler = { korrupta: true, lagerSkadat: true };
      pc.handelser.unshift({ niva: 'Error', kalla: 'Application Error', id: 1000, text: 'Faulting application name: explorer.exe, Faulting module name: twinui.dll, Exception code: 0xc0000005' });
      pc.handelser.unshift({ niva: 'Critical', kalla: 'Kernel-Power', id: 41, text: 'The system has rebooted without cleanly shutting down first. This error could be caused if the system stopped responding, crashed, or lost power unexpectedly.' });
    },
    teorier: [
      { id: 'systemfiler', text: 'Windows-systemfiler skadades när strömmen gick mitt i en uppdatering', ratt: true },
      { id: 'ram', text: 'Minnet (RAM) är trasigt', varfor: 'Då brukar krascherna vara slumpmässiga i alla program. Här är det samma Windows-fil varje gång, och det började vid strömavbrottet.' },
      { id: 'virus', text: 'Datorn har virus', varfor: 'Inga okända program eller andra tecken. Tidpunkten och loggen pekar på strömavbrottet.' },
      { id: 'profil', text: 'Annas användarprofil är trasig', varfor: 'sfc hittar trasiga systemfiler. De delas av alla användare på datorn.' }
    ],
    bevis: ['kmd:sfc', 'kmd:dism', 'verktyg:logg'],
    arLost: function (v, pc) { return !pc.systemfiler.korrupta; },
    testSvar: { ja: 'Startmenyn öppnas varje gång nu. Inga fler rutor.', nej: 'Nej, det kraschar fortfarande.' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Stänga av Windows Update', varfor: 'Uppdateringarna var inte felet. Strömavbrottet var det.' },
        { text: 'Sätta en UPS (batteribackup) på receptionens dator, så hinner den stänga av ordentligt vid strömavbrott', ratt: true },
        { text: 'Installera om Windows varje år', varfor: 'Mycket jobb, och det hindrar inte nästa strömavbrott.' }
      ]
    },
    ledtradar: [
      'Windows egna delar kraschar, och det började vid ett strömavbrott mitt i en uppdatering. Vilket verktyg kontrollerar Windows systemfiler?',
      'Kör sfc /scannow. Läs resultatet noga: lyckades den laga allt?',
      'sfc kunde inte laga allt, eftersom dess reservlager också är skadat. Laga lagret först med DISM /Online /Cleanup-Image /RestoreHealth och kör sedan sfc /scannow en gång till.'
    ],
    losning: [{ oppna: 'logg' }, { k: 'sfc /scannow' }, { k: 'DISM /Online /Cleanup-Image /RestoreHealth' }, { k: 'sfc /scannow' }],
    genomgang: {
      orsak: 'Strömmen gick medan Windows skrev nya systemfiler. Några filer blev halvskrivna, även i reservlagret.',
      lardom: 'sfc jämför systemfilerna med ett reservlager (component store) och byter ut trasiga filer. Är lagret också skadat klarar sfc inte jobbet. Då lagar DISM lagret med friska filer från Windows Update, och sedan kan sfc göra sitt.',
      minnesregel: 'sfc lagar Windows. DISM lagar det sfc lagar ifrån. Ordning: sfc, DISM, sfc.'
    }
  });

  A.push({
    id: 'drivrutin', nr: 3067, titel: 'Lyden er væk', niva: 3,
    omrade: 'Windows', aplus: 'Core 2, domän 3: Software Troubleshooting',
    pc: 'PC-LARS', kanal: 'Chatt från Köpenhamnskontoret', sprak: 'da',
    meddelande: 'Hej igen. Nu er lyden forsvundet på min computer. Jeg kan ikke høre noget i Teams-møderne, og der er et rødt kryds på højttaleren nede ved uret.',
    oversattning: 'Hej igen. Nu har ljudet försvunnit på min dator. Jag hör ingenting i Teams-mötena, och det är ett rött kryss på högtalaren nere vid klockan.',
    fragor: [
      { id: 'nar', fraga: 'När försvann ljudet?', svar: 'I morges. I går virkede det.', sv: 'I morse. I går fungerade det.', viktig: true },
      { id: 'andrat', fraga: 'Hände något med datorn i går?', svar: 'Den installerede opdateringer i går aftes og genstartede. Der stod noget med "driveropdatering".', sv: 'Den installerade uppdateringar i går kväll och startade om. Det stod något med "drivrutinsuppdatering".', viktig: true },
      { id: 'headset', fraga: 'Har du provat med ett annat headset?', svar: 'Ja, jeg lånte Mettes. Samme problem.', sv: 'Ja, jag lånade Mettes. Samma problem.', viktig: true },
      { id: 'volym', fraga: 'Är ljudet avstängt (mute) eller volymen på noll?', svar: 'Nej, jeg kan slet ikke ændre lydstyrken. Der står "Ingen lydenhed installeret".', sv: 'Nej, jag kan inte ändra volymen alls. Det står "Ingen ljudenhet installerad".' }
    ],
    forbered: function (v, pc) {
      var e = pc.enheter.filter(function (x) { return x.id === 'ljud'; })[0];
      e.tidigare = e.drivrutin;
      e.drivrutin = { version: '6.0.9712.1', datum: 'i går' };
      e.status = 'fel'; e.felkod = 10;
      pc.handelser.unshift({ niva: 'Information', kalla: 'WindowsUpdateClient', id: 19, text: 'Installation Successful: Windows successfully installed the following update: Realtek - MEDIA - 6.0.9712.1' });
    },
    teorier: [
      { id: 'drivrutin', text: 'Den nya ljuddrivrutinen från uppdateringen fungerar inte', ratt: true },
      { id: 'headset', text: 'Headsetet är trasigt', varfor: 'Lars provade ett annat headset med samma resultat.' },
      { id: 'mute', text: 'Ljudet är avstängt eller volymen är nere', varfor: 'Windows säger att det inte finns någon ljudenhet alls. Det går inte att sätta volym på något som inte finns.' },
      { id: 'tjanst', text: 'Tjänsten Windows Audio har stannat', varfor: 'sc query audiosrv visar att tjänsten kör. Enhetshanteraren visar däremot en varningstriangel på ljudkortet.' }
    ],
    bevis: ['verktyg:enheter', 'verktyg:logg', 'kmd:sc query'],
    arLost: function (v, pc) {
      var e = pc.enheter.filter(function (x) { return x.id === 'ljud'; })[0];
      return e.status === 'ok' && pc.tjanster.Audiosrv.status === 'Running';
    },
    testSvar: { ja: 'Ja, nu kan jeg høre igen. Tak skal du have!', nej: 'Nej, der er stadig ingen lyd.' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Stänga av alla uppdateringar på datorn', varfor: 'Då missar datorn säkerhetsuppdateringar. Det är bara drivrutinen som ska hållas tillbaka.' },
        { text: 'Byta ljudkort', varfor: 'Ljudkortet fungerar med den gamla drivrutinen.' },
        { text: 'Pausa just den drivrutinsuppdateringen och rapportera felet, så att fler datorer av samma modell inte drabbas', ratt: true }
      ]
    },
    ledtradar: [
      'Hårdvara som slutar fungera direkt efter en uppdatering. Var ser man datorns delar och deras drivrutiner? Öppna Enhetshanteraren (devmgmt.msc).',
      'Ljudkortet har en gul varningstriangel och "Code 10". Drivrutinen är daterad i går.',
      'Markera ljudkortet och välj Återställ drivrutin (Roll Back Driver). Då kommer den förra versionen tillbaka.'
    ],
    losning: [{ oppna: 'enheter' }, { gor: 'enhet.aterstallDrivrutin', arg: 'ljud', visa: 'Enhetshanteraren: markera Realtek(R) Audio och välj Återställ drivrutin (Roll Back Driver)' }],
    genomgang: {
      orsak: 'Windows Update installerade en ny ljuddrivrutin som inte fungerade med ljudkortet (Code 10: enheten kan inte starta).',
      lardom: 'En drivrutin är programmet som låter Windows prata med en viss hårdvara. När något slutar fungera direkt efter en uppdatering är "Roll Back Driver" i Enhetshanteraren den snabbaste och säkraste vägen tillbaka.',
      minnesregel: 'Slutade fungera efter uppdatering? Roll back.'
    }
  });

  A.push({
    id: 'ram', nr: 3068, titel: 'Datorn piper och startar inte', niva: 3,
    omrade: 'Hårdvara', aplus: 'Core 1, domän 5: Hardware and Network Troubleshooting',
    pc: 'PC-OMAR', kanal: 'Besök på lagret',
    meddelande: 'Vi flyttade lagerkontoret i går och nu startar inte datorn. Den piper tre gånger när jag trycker på knappen och skärmen är svart. Jag bar den försiktigt, jag lovar. Nästan.',
    fragor: [
      { id: 'nar', fraga: 'När fungerade den senast?', svar: 'I går, före flytten.', viktig: true },
      { id: 'andrat', fraga: 'Vad hände vid flytten?', svar: 'Den åkte på en pallvagn tvärs över lagret. Det skumpade lite över tröskeln.', viktig: true },
      { id: 'pip', fraga: 'Hur låter pipen exakt?', svar: 'Tre korta pip, sen tyst. Samma varje gång.', viktig: true },
      { id: 'lampor', fraga: 'Går fläktarna igång?', svar: 'Ja, det surrar och lamporna lyser. Men ingen bild.' }
    ],
    forbered: function (v, pc) { pc.pa = false; pc.hardvara.ramSitter = false; pc.piper = true; },
    teorier: [
      { id: 'ram', text: 'Ett minneskort (RAM) har skakat loss ur sin plats', ratt: true },
      { id: 'natdel', text: 'Nätdelen är trasig', varfor: 'Fläktar och lampor går igång. Datorn får ström.' },
      { id: 'disk', text: 'Hårddisken gick sönder i flytten', varfor: 'Med trasig disk hade datorn visat bild och ett fel som "No boot device". Här kommer den inte ens så långt.' },
      { id: 'skarm', text: 'Skärmen eller skärmkabeln är felet', varfor: 'Pipen kommer från datorns självtest (POST) och betyder att den själv hittat ett hårdvarufel.' }
    ],
    bevis: ['titta:pc.lampor', 'titta:pc.inuti', 'gor:dator.starta'],
    arLost: function (v, pc) { return pc.pa; },
    testSvar: { ja: 'Den startar! Inga pip. Jag ska köra försiktigare med pallvagnen.', nej: 'Nej, den piper fortfarande.' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Limma fast minneskorten', varfor: 'Aldrig lim i en dator. Spärrarna räcker om korten sitter rätt.' },
        { text: 'Transportera datorer stående stadigt eller i originalkartong, och kontrollera spärrarna efter en flytt', ratt: true },
        { text: 'Byta till en bärbar dator', varfor: 'Kan vara en bra idé av andra skäl, men svarar inte på frågan.' }
      ]
    },
    ledtradar: [
      'Pip vid start kommer från datorns självtest, POST. Tre korta pip betyder på många moderkort minnesfel. Och datorn har just skumpat på en pallvagn.',
      'Du behöver titta inuti. Säkerheten först: datorn av, strömkabeln ur, ESD-armband på. Sedan kan du öppna chassit.',
      'Ett minneskort sitter snett. Sätt om RAM, stäng chassit, sätt i strömkabeln och starta.'
    ],
    losning: [
      { gor: 'dator.starta', visa: 'Prova startknappen (fläktar, tre pip, ingen bild)' }, { titta: 'pc.lampor' },
      { gor: 'fysisk.stromkabelUr' }, { gor: 'fysisk.esdPa' }, { gor: 'fysisk.oppnaChassi' }, { titta: 'pc.inuti' },
      { gor: 'fysisk.ramSattOm' }, { gor: 'fysisk.stangChassi' }, { gor: 'fysisk.stromkabelI' }, { gor: 'dator.starta' }
    ],
    genomgang: {
      orsak: 'Ett minneskort hade skakat loss ur sin plats när datorn kördes på pallvagn.',
      lardom: 'Vid start gör datorn ett självtest (POST, Power-On Self-Test). Hittar den ett fel innan bilden kommer igång piper den i stället. Pipkoden berättar vad som är fel. Innan du rör något inuti: stäng av, dra ur strömmen och skydda komponenterna mot statisk elektricitet.',
      minnesregel: 'Pip + svart skärm = POST-fel. Börja med RAM: ta ur och sätt tillbaka (reseat).'
    }
  });

  // ==========================================================
  //  NIVÅ 4 – Systemtekniker: flera steg och omdöme
  // ==========================================================

  A.push({
    id: 'varme', nr: 4071, titel: 'Datorn stänger av sig mitt i möten', niva: 4,
    omrade: 'Hårdvara', aplus: 'Core 1, domän 5: Hardware and Network Troubleshooting',
    pc: 'PC-SARA', kanal: 'Besök hos VD',
    meddelande: 'Datorn slocknar tvärt mitt i videomöten. Ingen varning, bara svart. Tre gånger den här veckan, och alltid när jag delar skärm. Det är pinsamt inför styrelsen.',
    fragor: [
      { id: 'nar', fraga: 'När händer det?', svar: 'Bara i långa videomöten. Vid vanligt kontorsarbete händer det aldrig.', viktig: true },
      { id: 'ljud', fraga: 'Låter datorn annorlunda innan den slocknar?', svar: 'Ja, fläkten vrålar. Och det blir varmt om benen, den står under skrivbordet på heltäckningsmattan.', viktig: true },
      { id: 'andrat', fraga: 'Hur länge har du haft datorn, och har den rengjorts?', svar: 'Fyra år. Rengjorts? Inuti? Det har väl ingen gjort.', viktig: true },
      { id: 'fel', fraga: 'Visas något felmeddelande när den startar igen?', svar: 'Windows säger att datorn "inte stängdes av korrekt".' }
    ],
    forbered: function (v, pc) {
      pc.hardvara.damm = true;
      var fel = { niva: 'Critical', kalla: 'Kernel-Power', id: 41, text: 'The system has rebooted without cleanly shutting down first. This error could be caused if the system stopped responding, crashed, or lost power unexpectedly.' };
      pc.handelser.unshift(fel, fel, fel);
      pc.processer.forEach(function (p) { if (p.namn === 'ms-teams.exe') { p.cpu = 38.5; p.minne = 1420; } });
    },
    teorier: [
      { id: 'varme', text: 'Datorn blir överhettad eftersom fläktar och kylfläns är igensatta av damm', ratt: true },
      { id: 'virus', text: 'Ett skadeprogram stänger av datorn', varfor: 'Det händer bara under tung belastning, fläkten vrålar och luften är het. Det är ett värmemönster.' },
      { id: 'natdel', text: 'Nätdelen är för svag', varfor: 'Möjligt i teorin, men datorn har klarat samma arbete i fyra år. Det som ändrats är fyra års damm.' },
      { id: 'update', text: 'Windows Update startar om datorn', varfor: 'Loggboken visar Kernel-Power 41: strömmen bröts tvärt. En planerad omstart ser annorlunda ut.' }
    ],
    bevis: ['verktyg:logg', 'titta:pc.lampor', 'titta:pc.inuti', 'verktyg:aktivitet'],
    arLost: function (v, pc) { return pc.pa && !pc.hardvara.damm; },
    testSvar: { ja: 'Två timmars möte utan avbrott, och fläkten hörs knappt. Tack!', nej: 'Nej, den slocknade igen under förmiddagens möte.' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Lyfta upp datorn från mattan och lägga in rengöring i det årliga underhållet', ratt: true },
        { text: 'Be Sara hålla kortare möten', varfor: 'Det är datorn som ska klara jobbet, inte tvärtom.' },
        { text: 'Stänga av datorns överhettningsskydd i BIOS', varfor: 'Skyddet räddar processorn från att förstöras. Det ska aldrig stängas av.' }
      ]
    },
    ledtradar: [
      'Tvära avstängningar bara under tung belastning. Titta i Loggboken efter Kernel-Power 41, och använd öron och händer under Fysisk kontroll.',
      'Het luft och vrålande fläkt: datorn skyddar sig mot överhettning genom att slå av. Titta inuti. Kom ihåg ordningen: stäng av, dra ur strömmen, ESD-armband, öppna.',
      'Kylflänsen är igensatt av damm. Blås rent med tryckluft, stäng chassit, sätt i strömmen och starta.'
    ],
    losning: [
      { oppna: 'logg' }, { titta: 'pc.lampor' },
      { gor: 'dator.stangAv' }, { gor: 'fysisk.stromkabelUr' }, { gor: 'fysisk.esdPa' }, { gor: 'fysisk.oppnaChassi' }, { titta: 'pc.inuti' },
      { gor: 'fysisk.blasRent' }, { gor: 'fysisk.stangChassi' }, { gor: 'fysisk.stromkabelI' }, { gor: 'dator.starta' }
    ],
    genomgang: {
      orsak: 'Fyra års damm (och en heltäckningsmatta) hade satt igen processorns kylning. Under videomöten steg temperaturen tills datorns skydd slog av strömmen.',
      lardom: 'Fel som bara kommer under belastning och ger tvära avstängningar utan blåskärm är typiska för överhettning. Loggboken (Kernel-Power 41) bekräftar att strömmen bröts tvärt. Håll fast fläkten när du blåser, så att den inte snurrar upp och skadas.',
      minnesregel: 'Stänger av under belastning + het luft + högljudd fläkt = värme. Damm är fiende nummer ett.'
    }
  });

  A.push({
    id: 'disk', nr: 4072, titel: 'Seg dator som klickar', niva: 4,
    omrade: 'Hårdvara', aplus: 'Core 1, domän 5: Hardware and Network Troubleshooting',
    pc: 'PC-KARIN', kanal: 'Besök på ekonomi',
    meddelande: 'Datorn har blivit jätteseg de senaste dagarna, och den har börjat låta. Ett klickande. Filer tar en evighet att öppna och i morse fick jag "filen är skadad" på ett kalkylblad. Bokslutet ligger på den här datorn.',
    fragor: [
      { id: 'backup', fraga: 'Finns bokslutsfilerna någon annanstans, på servern eller i en säkerhetskopia?', svar: 'Nej... de ligger i Dokument på den här datorn. Jag har tänkt flytta dem till Z: men det har inte blivit av.', viktig: true },
      { id: 'ljud', fraga: 'Hur låter det?', svar: 'Klick, klick, klick. Rytmiskt. Ibland ett litet skrapande.', viktig: true },
      { id: 'nar', fraga: 'När började det?', svar: 'Segt har det varit i en vecka. Klickandet kom i förrgår.', viktig: true },
      { id: 'andrat', fraga: 'Har datorn fått en stöt eller flyttats?', svar: 'Inte vad jag vet. Den är väl gammal bara, den hängde med från förra kontoret.' }
    ],
    forbered: function (v, pc) {
      pc.hardvara.disk = { modell: 'Seagate Barracuda 1TB (HDD)', smart: 'Pred Fail', klickar: true };
      pc.disk.totalGB = 931; pc.disk.anvantGB = 212;
      pc.filer['C:\\Users\\karin\\Documents\\Bokslut 2026.xlsx'] = { storlek: 884213 };
      pc.handelser.unshift({ niva: 'Error', kalla: 'disk', id: 7, text: 'The device, \\Device\\Harddisk0\\DR0, has a bad block.' });
      pc.handelser.unshift({ niva: 'Warning', kalla: 'disk', id: 52, text: 'The driver has detected that device \\Device\\Harddisk0\\DR0 has predicted that it will fail. Immediately back up your data and replace your hard disk drive. A failure may be imminent.' });
    },
    teorier: [
      { id: 'disk', text: 'Hårddisken håller på att gå sönder', ratt: true },
      { id: 'autostart', text: 'För många program startar automatiskt', varfor: 'Det ger seg start, men inga klickljud, inga skadade filer och inga diskfel i loggen.' },
      { id: 'defrag', text: 'Disken är fragmenterad och behöver defragmenteras', varfor: 'Farlig gissning: att defragmentera en döende disk tvingar den att arbeta hårt och kan ta död på den innan filerna är räddade.' },
      { id: 'flakt', text: 'Det är fläkten som låter', varfor: 'En fläkt surrar eller skrapar jämnt. Rytmiskt klickande tillsammans med "Pred Fail" och bad blocks är disken.' }
    ],
    bevis: ['titta:pc.lampor', 'kmd:wmic diskdrive', 'verktyg:logg', 'kmd:chkdsk'],
    arLost: function (v, pc) { return pc.pa && pc.hardvara.disk.smart === 'OK'; },
    testSvar: { ja: 'Tyst och snabb! Och bokslutet är kvar. Nu sparar jag på Z: i fortsättningen.', nej: 'Den klickar fortfarande och är lika seg.' },
    testSvarExtra: function (spel) {
      return spel.pc.pa ? null : 'Datorn är ju avstängd. Jag kan inte testa något.';
    },
    testSvarJa: function (spel) {
      return spel.pc.dataForlorad ? 'Datorn är tyst och snabb. Men var är mina filer? Bokslutet är borta! Säg att du har en kopia ...' : null;
    },
    bedom: function (spel) {
      var ut = [];
      if (spel.pc.dataForlorad) ut.push({ text: 'Disken byttes utan säkerhetskopia. Karins bokslut och alla hennes dokument är borta för alltid.', poang: 35 });
      var backup = spel.logg.filter(function (r) { return r.andrar && /backup\.kor|robocopy|xcopy/.test((r.tagg || '') + (r.rad || '')); })[0];
      var chk = spel.logg.filter(function (r) { return r.tagg === 'kmd:chkdsk /f'; })[0];
      if (chk && (!backup || chk.nr < backup.nr)) ut.push({ text: 'Du körde chkdsk med reparation på en döende disk innan filerna var räddade. Det kan knäcka disken helt.', poang: 8 });
      return ut;
    },
    forebygg: {
      fraga: 'Hur minskar du risken att någon förlorar filer nästa gång en disk dör?',
      val: [
        { text: 'Köpa dyrare hårddiskar', varfor: 'Alla diskar går sönder till slut. Frågan är var filerna finns den dagen.' },
        { text: 'Köra chkdsk varje vecka på alla datorer', varfor: 'chkdsk räddar inga filer från en disk som dör.' },
        { text: 'Låta dokument sparas på servern (som säkerhetskopieras) i stället för lokalt, och följa 3-2-1-regeln för backup', ratt: true }
      ]
    },
    ledtradar: [
      'Klickljud, seghet och skadade filer. Kontrollera diskens egen hälsorapport: wmic diskdrive get model,status. Titta också i Loggboken.',
      '"Pred Fail" betyder att disken själv förutspår att den snart dör. Vad är det ENDA som är bråttom nu? Tänk på vad Karin sa om bokslutet. Reparera ingenting på disken.',
      'Rädda filerna först: robocopy C:\\Users\\karin\\Documents \\\\FIL01\\Backup\\karin /E. Därefter: stäng av, strömkabel ur, ESD-armband, öppna chassit, byt hårddisk.'
    ],
    losning: [
      { titta: 'pc.lampor' }, { k: 'wmic diskdrive get model,status' },
      { k: 'robocopy C:\\Users\\karin\\Documents \\\\FIL01\\Backup\\karin /E' },
      { gor: 'dator.stangAv' }, { gor: 'fysisk.stromkabelUr' }, { gor: 'fysisk.esdPa' }, { gor: 'fysisk.oppnaChassi' },
      { gor: 'fysisk.bytDisk' }, { gor: 'fysisk.stangChassi' }, { gor: 'fysisk.stromkabelI' }, { gor: 'dator.starta' }
    ],
    genomgang: {
      orsak: 'Den gamla mekaniska hårddisken var på väg att gå sönder. Diskens självövervakning (S.M.A.R.T.) varnade med "Pred Fail".',
      lardom: 'När en disk varnar är ordningen helig: 1) säkerhetskopiera, 2) byt disken. Allt som får disken att arbeta hårt (chkdsk /r, defragmentering) före backupen riskerar filerna. Klickljud från en hårddisk kallas ibland "click of death".',
      minnesregel: 'Döende disk: Backup först. Alltid. Sedan byte.'
    }
  });

  A.push({
    id: 'skadeprogram', nr: 4073, titel: 'Reklamfönster överallt', niva: 4,
    omrade: 'Säkerhet', aplus: 'Core 2, domän 2: Security',
    pc: 'PC-ELIN', kanal: 'Besök på HR',
    meddelande: 'Det poppar upp reklamfönster hela tiden, "Du har vunnit!" och "Din dator är infekterad, ring detta nummer". Webbläsaren har fått en ny startsida som jag inte valt. Jag har personalakter på den här datorn, så jag blir orolig.',
    fragor: [
      { id: 'nar', fraga: 'När började det?', svar: 'I måndags eftermiddag.', viktig: true },
      { id: 'andrat', fraga: 'Installerade du något i måndags?', svar: 'Jag laddade ner ett gratisprogram för att göra om PDF till Word. Det frågade om jag ville ha "KupongJakt" på köpet, och jag klickade nog bara på Nästa.', viktig: true },
      { id: 'ringt', fraga: 'Har du ringt numret eller skrivit in några uppgifter i fönstren?', svar: 'Nej! Jag har hört om sådana bluffar. Jag stängde bara rutorna.', viktig: true },
      { id: 'antivirus', fraga: 'Har antivirusprogrammet sagt något?', svar: 'Inte ett ljud. Fast det har varit en gul varningsflagga på det ett bra tag, som jag inte brytt mig om.' },
      { id: 'utbilda', typ: 'atgard', fraga: 'Gå igenom med Elin hur hon undviker det här framöver (steg 7: Educate the end user)',
        svar: 'Så man ska ladda ner från tillverkarens egen sida, läsa varje ruta i installationen och tacka nej till "extra" program. Och den gula flaggan betydde att skyddet var gammalt. Det ska jag komma ihåg. Tack för att du förklarade i stället för att bara fixa.' }
    ],
    forbered: function (v, pc) {
      pc.skadeprogram = { namn: 'Adware:Win32/KupongJakt', process: 'kupongjakt_svc.exe', autostart: 'KupongJakt Helper', aktivt: true, iAterstallning: true };
      pc.sakerhet.definitionerAktuella = false;
      pc.sakerhet.schemalagd = false;
      pc.sakerhet.aterstallningspunkter.push({ namn: 'Installerade PDF Gratis Konverterare', ny: false, smittad: true });
      SIM.skadeEffekter(pc);
    },
    teorier: [
      { id: 'adware', text: 'Datorn har fått skadeprogram (adware) via gratisprogrammet', ratt: true },
      { id: 'webblasare', text: 'Webbläsaren behöver uppdateras', varfor: 'En gammal webbläsare byter inte startsida av sig själv och startar inte okända bakgrundsprogram.' },
      { id: 'webbplats', text: 'Det är webbplatserna hon besöker som har mycket reklam', varfor: 'Fönstren kommer på alla sidor, även Google, och det ligger ett okänt program i autostart.' },
      { id: 'windows', text: 'Det är aviseringar från Windows', varfor: 'Windows ber aldrig någon ringa ett telefonnummer. Det är en klassisk supportbluff.' }
    ],
    bevis: ['surf', 'verktyg:aktivitet', 'verktyg:sakerhet', 'kmd:tasklist', 'kmd:netstat'],
    arLost: function (v, pc) {
      var s = pc.skadeprogram; var sak = pc.sakerhet;
      return !s.aktivt && !s.iAterstallning && kanSurfa(v, pc) && sak.systematerstallning && sak.schemalagd &&
        sak.aterstallningspunkter.some(function (p) { return p.ny && !p.smittad; });
    },
    // Rensade man med Systemåterställning påslagen kommer skadeprogrammet tillbaka.
    vidTest: function (spel) {
      var s = spel.pc.skadeprogram;
      if (!s.aktivt && s.iAterstallning) { s.aktivt = true; s.komTillbaka = true; SIM.skadeEffekter(spel.pc); }
    },
    testSvar: { ja: 'Inga fönster, och startsidan är min egen igen. Vilken lättnad.', nej: 'Nej, fönstren poppar fortfarande upp.' },
    testSvarExtra: function (spel) {
      var pc = spel.pc; var s = pc.skadeprogram; var sak = pc.sakerhet;
      if (s.komTillbaka && s.aktivt) { s.komTillbaka = false; return 'Det var lugnt en stund, men efter omstarten kom fönstren tillbaka! (Skadeprogrammet låg kvar i en gammal återställningspunkt.)'; }
      if (s.aktivt) return 'Nej, fönstren poppar fortfarande upp.';
      if (!kanSurfa(spel.varld, pc)) return 'Fönstren är borta, men nu har jag inget internet alls?';
      if (!sak.systematerstallning || !sak.aterstallningspunkter.some(function (p) { return p.ny && !p.smittad; })) return 'Fönstren är borta! Men är datorn verkligen helt återställd? Du stängde av något som hette Systemåterställning förut.';
      if (!sak.schemalagd) return 'Fönstren är borta! Men hur vet jag att det inte händer igen utan att någon märker det? Antivirus körde visst aldrig av sig självt.';
      return null;
    },
    bedom: function (spel) {
      var ut = [];
      var rensning = spel.logg.filter(function (r) { return r.svar && r.svar.rensade; });
      if (rensning.some(function (r) { return r.svar.natPa; })) ut.push({ text: 'Steg 2 (Quarantine): du rensade utan att först koppla bort datorn från nätverket. Skadeprogram kan sprida sig eller hämta hem mer medan du jobbar.', poang: 6 });
      if (rensning.some(function (r) { return r.svar.srPa; })) ut.push({ text: 'Steg 3: Systemåterställning var påslagen vid rensningen, så en kopia av skadeprogrammet låg kvar i återställningspunkterna.', poang: 6 });
      if (!spel.stallda.utbilda) ut.push({ text: 'Steg 7 (Educate the end user): du gick aldrig igenom med Elin hur hon undviker detta framöver.', poang: 5 });
      return ut;
    },
    forebygg: {
      fraga: 'Vad är den viktigaste åtgärden för hela kontoret?',
      val: [
        { text: 'Blockera alla webbplatser utom företagets egna', varfor: 'Då kan ingen göra sitt jobb. Och det här programmet installerades för hand.' },
        { text: 'Ta bort administratörsrätten från vanliga konton, så att program inte kan installeras utan IT, och se till att skyddet uppdateras automatiskt', ratt: true },
        { text: 'Byta till ett annat antivirusprogram', varfor: 'Skyddet hade hittat hotet om definitionerna varit uppdaterade. Problemet var att ingen brydde sig om den gula flaggan.' }
      ]
    },
    ledtradar: [
      'CompTIA har sju steg för att ta bort skadeprogram, och ordningen spelar roll. Steg 1 är att undersöka symptomen (webbläsaren, Aktivitetshanteraren). Steg 2 är att isolera datorn från nätet.',
      'De sju stegen: 1 Investigate, 2 Quarantine (dra nätverkskabeln), 3 Disable System Restore, 4 Remediate (uppdatera definitionerna, kör fullständig sökning), 5 Schedule scans, 6 Enable System Restore och skapa återställningspunkt, 7 Educate the end user.',
      'I ordning: dra ur nätverkskabeln (Fysisk kontroll). I Windows-säkerhet: stäng av Systemåterställning, uppdatera definitioner, fullständig sökning, schemalägg sökning, slå på Systemåterställning, skapa återställningspunkt. Sätt i kabeln. Sist: prata med Elin (den gröna knappen bland frågorna).'
    ],
    losning: [
      { surfa: 'https://www.google.com' }, { oppna: 'aktivitet' },
      { gor: 'fysisk.natkabelUr', visa: 'Steg 2, Quarantine: dra ur nätverkskabeln' },
      { gor: 'sakerhet.aterstallningAv', visa: 'Steg 3: stäng av Systemåterställning' },
      { gor: 'sakerhet.uppdatera', visa: 'Steg 4: uppdatera virusdefinitionerna' },
      { gor: 'sakerhet.fullsok', visa: 'Steg 4: kör en fullständig sökning' },
      { gor: 'sakerhet.schemalagg', visa: 'Steg 5: schemalägg sökning varje vecka' },
      { gor: 'sakerhet.aterstallningPa', visa: 'Steg 6: slå på Systemåterställning' },
      { gor: 'sakerhet.skapaPunkt', visa: 'Steg 6: skapa en ny, ren återställningspunkt' },
      { gor: 'fysisk.natkabelI', visa: 'Sätt i nätverkskabeln igen' },
      { fraga: 'utbilda', visa: 'Steg 7: gå igenom med Elin hur hon undviker det framöver' }
    ],
    genomgang: {
      orsak: 'Ett gratisprogram hade ett reklamprogram (adware) med i installationen. Antivirusets definitioner var över ett halvår gamla och kände inte igen det.',
      lardom: 'Ordningen i de sju stegen har skäl: isolera först så att inget sprids, stäng av Systemåterställning så att skadeprogrammet inte gömmer sig i en återställningspunkt, uppdatera innan du söker så att skyddet känner igen hotet, och avsluta med att användaren förstår hur det gick till.',
      minnesregel: 'Malware, 7 steg: Investigate, Quarantine, Disable System Restore, Remediate, Schedule scans, Enable System Restore, Educate.'
    }
  });

  A.push({
    id: 'isp', nr: 4074, titel: 'Internet är nere för hela kontoret', niva: 4,
    omrade: 'Nätverk', aplus: 'Core 2, domän 4: Operational Procedures',
    pc: 'PC-SARA', kanal: 'VD ringer', eskaleraRatt: true,
    meddelande: 'Internet är nere! Inte bara för mig, hela kontoret står stilla. Ingen mejl, inget ekonomisystem, och Köpenhamn ringer och frågar vad som händer. Fixa det. Nu.',
    fragor: [
      { id: 'fler', fraga: 'Är det verkligen alla som är drabbade?', svar: 'Ja, jag har gått runt. Receptionen, ekonomi, lagret. Ingen kommer ut.', viktig: true },
      { id: 'lokalt', fraga: 'Fungerar skrivaren och filservern?', svar: 'Ja, jag skrev just ut en rapport från Z:. Det är bara allt utanför huset som är dött.', viktig: true },
      { id: 'nar', fraga: 'När slutade det fungera?', svar: 'För tjugo minuter sedan, för alla samtidigt.', viktig: true },
      { id: 'andrat', fraga: 'Har något hänt i huset eller utanför?', svar: 'Det står en grävmaskin ute på gatan sedan i morse. De håller på med fjärrvärmen.' }
    ],
    forbered: function (v) { v.router.wanUppe = false; },
    teorier: [
      { id: 'isp', text: 'Felet ligger utanför kontoret, hos internetleverantören eller på linjen in till huset', ratt: true },
      { id: 'kabel', text: 'Saras nätverkskabel är ur', varfor: 'Alla är drabbade, och Sara når både skrivaren och filservern.' },
      { id: 'dns', text: 'DNS-servern har slutat fungera', varfor: 'Inte ens ping 8.8.8.8 (en ren IP-adress) kommer fram. Routern svarar själv "Destination net unreachable".' },
      { id: 'dhcp', text: 'Routern har slutat dela ut adresser', varfor: 'Datorerna har sina adresser och når varandra. Det lokala nätet fungerar.' }
    ],
    bevis: ['kmd:ping', 'kmd:tracert', 'kmd:pathping', 'titta:router.lampor', 'surf:router'],
    arLost: function () { return false; }, // går inte att laga härifrån
    testSvar: { ja: '', nej: 'Nej. Det är fortfarande nere för alla. Kan du göra något åt det, eller vem kan?' },
    forebygg: {
      fraga: 'Sara frågar hur kontoret kan klara nästa avbrott bättre. Vad föreslår du?',
      val: [
        { text: 'En reservförbindelse, till exempel en 4G/5G-router som tar över automatiskt (failover)', ratt: true },
        { text: 'En kraftigare router', varfor: 'Routern fungerade. Linjen utanför huset gjorde det inte.' },
        { text: 'Att alla sparar webbsidorna de behöver på skrivbordet', varfor: 'Mejl, ekonomisystem och Teams går inte att spara på skrivbordet.' }
      ]
    },
    ledtradar: [
      'Ta reda på hur långt trafiken kommer. ping 192.168.10.1 (routern), sedan ping 8.8.8.8. Kör också tracert 8.8.8.8.',
      'Routern svarar, men säger själv att nätet utanför inte går att nå. Gå till routern under Fysisk kontroll och titta på lamporna. Du kan också öppna http://192.168.10.1 i webbläsaren.',
      'Internet-lampan lyser rött: linjen utanför huset är bruten. Det kan du inte laga. Rätt åtgärd är att eskalera till internetleverantören (knappen Eskalera) och hålla användarna informerade.'
    ],
    losning: [
      { k: 'ping 192.168.10.1' }, { k: 'ping 8.8.8.8' }, { k: 'tracert 8.8.8.8' }, { titta: 'router.lampor' },
      { eskalera: true, visa: 'Eskalera: felanmäl till internetleverantören och informera kontoret' }
    ],
    genomgang: {
      orsak: 'Grävmaskinen på gatan hade grävt av fiberkabeln in till huset. Felet låg helt utanför kontorets egen utrustning.',
      lardom: 'En del av jobbet är att veta var ditt ansvar slutar. Du bevisade att allt inne på kontoret fungerar (routern svarar, det lokala nätet lever) och att stoppet ligger efter routern. Då eskalerar man till den som äger problemet, med bevisen i handen, och håller användarna uppdaterade under tiden.',
      minnesregel: 'Felsökningsmetoden säger "escalate if necessary". Att eskalera rätt sak i rätt tid är inget misslyckande.'
    }
  });

  // ----------------------------------------------------------
  //  Övningsrummet: en frisk dator där man fritt kan prova
  //  kommandon och verktyg. Inga poäng.
  // ----------------------------------------------------------
  SIM.OVNINGSRUM = {
    id: 'fri', nr: 0, titel: 'Övningsrummet', niva: 0, fri: true,
    omrade: 'Fri övning', aplus: '', pc: 'PC-LUNCHRUM', kanal: '',
    meddelande: 'Det här är en frisk dator utan något fel. Prova kommandon och verktyg i lugn och ro, och se hur det ser ut när allt fungerar. Skriv help i terminalen.',
    fragor: [], teorier: [], bevis: [], ledtradar: [], losning: [],
    forbered: function () {}, arLost: function () { return false; },
    testSvar: { ja: '', nej: '' }, forebygg: { fraga: '', val: [] }, genomgang: {}
  };

  SIM.ARENDEN = A;
  SIM.hittaArende = function (id) {
    if (id === 'fri') return SIM.OVNINGSRUM;
    return A.filter(function (a) { return a.id === id; })[0] || null;
  };
})(window.SIM);
