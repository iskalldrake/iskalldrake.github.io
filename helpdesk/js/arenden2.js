// ============================================================
//  arenden2.js  –  de nya ärendena i version 2 (17 stycken)
// ============================================================
//  Samma uppbyggnad som i arenden.js (läs förklaringen där).
//  Här finns ärenden om Wi-Fi, projektorer, behörigheter,
//  BitLocker, Windows Update, DHCP, nätfiske och ransomware,
//  plus en ny nivå 5.
//
//  Nytt i version 2 som ärendena använder:
//    fliken Admin  – {oppna: 'admin-ad'} med flera (se admin.js)
//    lasbar        – åtgärder som bara tittar (t.ex. visa en nyckel)
// ============================================================

(function (SIM) {
  'use strict';

  var A = SIM.ARENDEN; // vi lägger till i samma lista som arenden.js

  function kanSurfa(v, pc, url) {
    var r = SIM.surfa(v, pc, url || 'https://www.google.com');
    return r.ok && r.akta;
  }
  function hem(pc) { return 'C:\\Users\\' + pc.anvandare; }
  // Var en viss fråga ställd innan den första ändringen?
  function fragadeFore(spel, id) {
    var rad = spel.logg.filter(function (r) { return r.typ === 'fraga' && r.id === id; })[0];
    var andring = spel.forstaAndring();
    return !!rad && (andring < 0 || rad.nr < andring);
  }

  // ==========================================================
  //  NIVÅ 1 – fyra nya
  // ==========================================================

  A.push({
    id: 'flygplan', nr: 1046, titel: 'Laptopen hittar inget nät', niva: 1,
    omrade: 'Nätverk', aplus: 'Core 1, domän 1: Mobile Devices',
    pc: 'LAPTOP-NORA', kanal: 'Besök vid säljavdelningen',
    meddelande: 'Hej! Jag kom precis tillbaka från kundbesöket i Köpenhamn. Laptopen hittar inget nät alls, inte ens kontorets. Jag har en offert som måste iväg före tre!',
    fragor: [
      { id: 'nar', fraga: 'När fungerade nätet senast?', svar: 'I morse på hotellet. Sedan satt jag på planet hem.', viktig: true },
      { id: 'andrat', fraga: 'Har du gjort något särskilt med laptopen sedan dess?', svar: 'På planet sa de att allt skulle stängas av eller sättas i flygläge, så jag tryckte på knappen med ett flygplan. Sedan har jag inte rört den.', viktig: true },
      { id: 'fler', fraga: 'Fungerar nätet för andra här?', svar: 'Ja, alla andra sitter och jobbar som vanligt.', viktig: true },
      { id: 'ikon', fraga: 'Vad visar Wi-Fi-ikonen nere vid klockan?', svar: 'En liten flygplansbild där Wi-Fi-staplarna brukar vara.' }
    ],
    forbered: function (v, pc) {
      pc.wifi.flygplanslage = true; pc.wifi.ansluten = '';
      SIM.wifiSynk(v, pc);
    },
    teorier: [
      { id: 'flyg', text: 'Flygplansläget är på och har stängt av Wi-Fi', ratt: true },
      { id: 'ap', text: 'Kontorets trådlösa nät (accesspunkten) har gått ner', varfor: 'Alla andra är uppkopplade. Felet sitter i laptopen.' },
      { id: 'losen', text: 'Wi-Fi-lösenordet har bytts', varfor: 'Då hade laptopen sett nätet men inte kommit in. Nu är hela Wi-Fi avstängt: netsh wlan show interfaces visar "Software Off".' },
      { id: 'kort', text: 'Wi-Fi-kortet har gått sönder', varfor: 'Kortet svarar ("Hardware On"). Det är Windows som har stängt av det. Kolla inställningarna innan du misstänker hårdvaran.' }
    ],
    bevis: ['kmd:ipconfig', 'kmd:netsh wlan', 'titta:pc.wifi', 'verktyg:natverk'],
    arLost: function (v, pc) { return pc.wifi.ansluten === 'Oresund' && kanSurfa(v, pc); },
    testSvar: { ja: 'Där är nätet! Offerten gick iväg. Tack!', nej: 'Nej, fortfarande inget nät.' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Visa Nora var flygplansläget sitter (snabbinställningarna eller Fn + F12), och att Wi-Fi kan slås på igen ombord', ratt: true },
        { text: 'Spärra flygplansläget med en grupprincip', varfor: 'Flygplansläge behövs ibland, till exempel ombord. Bättre att Nora vet hur det fungerar.' },
        { text: 'Byta till en laptop med nätverkskabel', varfor: 'En kabel hjälper inte hos kunder och på resor, och felet var bara en inställning.' }
      ]
    },
    ledtradar: [
      'Laptopen ser inga nät alls. Finns det något som stänger av allt trådlöst? Titta på Wi-Fi-ikonen under Fysisk kontroll eller kör netsh wlan show interfaces.',
      '"Radio status: Software Off" och en flygplansikon betyder att Windows själv har stängt av Wi-Fi.',
      'Stäng av flygplansläget (Verktyg, Nätverk, eller Fn + F12 under Fysisk kontroll). Laptopen ansluter då själv till Oresund. Testa med ping www.google.com.'
    ],
    losning: [{ k: 'ipconfig' }, { k: 'netsh wlan show interfaces' }, { gor: 'wifi.flygplanslage', arg: false, visa: 'Stäng av flygplansläget' }, { k: 'ping www.google.com' }],
    genomgang: {
      orsak: 'Nora slog på flygplansläget på planet och glömde stänga av det.',
      lardom: 'ipconfig visade "Media disconnected" för Wi-Fi-kortet och netsh wlan show interfaces visade "Software Off". Kortet är helt, men avstängt i Windows. En inställning är mycket vanligare än trasig hårdvara.',
      minnesregel: 'Laptop utan nät: kolla flygplansläge och Wi-Fi-knappen (ofta Fn + en F-tangent) innan något annat.'
    }
  });

  A.push({
    id: 'projektor', nr: 1047, titel: 'Projektorn visar "No signal"', niva: 1,
    omrade: 'Hårdvara', aplus: 'Core 1, domän 5: Hardware and Network Troubleshooting (video and display)',
    pc: 'PC-JONAS', kanal: 'Besök i konferensrummet',
    meddelande: 'Kunden sitter i konferensrummet och projektorn visar bara "No signal". Jag har redan bytt HDMI-kabel och startat om projektorn två gånger, så det är INTE det. Min egen skärm visar presentationen. Mötet börjar om fem minuter.',
    fragor: [
      { id: 'forut', fraga: 'Har det fungerat med den här projektorn förut?', svar: 'Ja, förra veckan. Precis likadant inkopplat.', viktig: true },
      { id: 'provat', fraga: 'Vad har du provat hittills, exakt?', svar: 'Bytt kabel, startat om projektorn och dragit ur och i kontakten. Jag kan sånt här.', viktig: true },
      { id: 'fel', fraga: 'Står det något mer på projektorn?', svar: '"No signal – HDMI 1". Och den står på HDMI 1, det har jag kollat.', viktig: true },
      { id: 'tangent', fraga: 'Har du tryckt på några tangentkombinationer på sistone?', svar: 'Hm... i går kväll ville jag bara ha en skärm när jag satt hemma, så jag tryckte Windows + P och valde något. Men det har väl inget med saken att göra?' }
    ],
    forbered: function (v, pc) { pc.bildskarm.projektor = true; pc.bildskarm.lage = 'pc'; },
    teorier: [
      { id: 'lage', text: 'Windows visar bara bilden på datorns egen skärm (bildskärmsläget, Win + P)', ratt: true },
      { id: 'kabel', text: 'HDMI-kabeln är trasig', varfor: 'Jonas har redan bytt kabel, och Bildskärm hittar projektorn. Windows skickar bara ingen bild dit.' },
      { id: 'projektor', text: 'Projektorn är trasig', varfor: 'Projektorn är på, står på rätt ingång och säger "No signal". Den väntar på bild.' },
      { id: 'grafik', text: 'Grafikdrivrutinen är trasig', varfor: 'Datorns egen skärm fungerar, och Enhetshanteraren visar inga fel.' }
    ],
    bevis: ['verktyg:bildskarm', 'titta:pc.projektor', 'kmd:displayswitch', 'verktyg:enheter'],
    arLost: function (v, pc) { return pc.bildskarm.lage !== 'pc'; },
    testSvar: { ja: 'Där! Okej, det var alltså inte kabeln. Bra att veta.', nej: 'Fortfarande "No signal". Jag sa ju att det är något med projektorn.' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Visa Jonas Windows + P, så att han själv väljer Duplicera innan mötet', ratt: true },
        { text: 'Köpa en trådlös presentationslösning', varfor: 'Dyrt och onödigt. Felet var en inställning som tar två sekunder att ändra.' },
        { text: 'Låsa bildskärmsläget med en grupprincip', varfor: 'Då kan Jonas inte välja en skärm när han sitter hemma, vilket han ville.' }
      ]
    },
    ledtradar: [
      'Projektorn får ingen bild, men datorn ser den. Vad bestämmer VILKA skärmar Windows visar bilden på?',
      'Öppna verktyget Bildskärm. Läget står på "Endast datorns skärm".',
      'Välj Duplicera (eller skriv displayswitch /clone). Det är samma sak som Windows + P.'
    ],
    losning: [{ oppna: 'bildskarm' }, { titta: 'pc.projektor' }, { gor: 'skarm.lage', arg: 'dubbla', visa: 'Bildskärm: välj Duplicera' }],
    genomgang: {
      orsak: 'Jonas hade själv valt "Endast datorns skärm" med Windows + P kvällen innan.',
      lardom: 'Jonas var säker på att det var kabeln, men han hade redan bytt den utan resultat. Lyssna på vad användaren har provat, men låt bevisen styra: projektorn är på, kabeln sitter och datorn ser projektorn. Då återstår inställningen.',
      minnesregel: 'Ingen bild på projektorn: Win + P (Duplicate/Extend), rätt ingång (Source) på projektorn, sedan kabeln.'
    }
  });

  A.push({
    id: 'tangentbord', nr: 1048, titel: 'Tangentbordet skriver fel tecken', niva: 1,
    omrade: 'Windows', aplus: 'Core 2, domän 1: Operating Systems (Windows Settings, Time & Language)',
    pc: 'PC-ANNA', kanal: 'Besök i receptionen',
    meddelande: 'Hej hej! Du, något konstigt har hänt med tangentbordet. När jag skriver å, ä och ö kommer det [ och ; och \' i stället, och snabel-a hamnar på fel ställe. Jag kunde knappt logga in i bokningssystemet! Jag satt och pratade i telefon och knappade lite samtidigt, och plötsligt bara blev det så.',
    fragor: [
      { id: 'nar', fraga: 'När började det?', svar: 'I förmiddags, mitt i ett samtal. Jag höll luren med ena handen och tryckte med den andra. Det var tant Gun från Lund som ringde om sin bokning, hon ringer varje vecka, så gullig.', viktig: true },
      { id: 'vilka', fraga: 'Är det alla tangenter, eller bara vissa?', svar: 'Bokstäverna A till Z fungerar. Det är å, ä, ö och tecknen som är fel.', viktig: true },
      { id: 'andra', fraga: 'Har du provat ett annat tangentbord?', svar: 'Nej, men Elins gamla ligger i lådan. Ska jag prova? Jag tror inte det är tangentbordet, det är ju alldeles nytt.' },
      { id: 'caps', fraga: 'Lyser Caps Lock?', svar: 'Nej, den lampan är släckt.' }
    ],
    forbered: function (v, pc) { pc.tangentbord.layouter = ['sv-SE', 'en-US']; pc.tangentbord.aktiv = 'en-US'; },
    teorier: [
      { id: 'layout', text: 'Tangentbordslayouten har bytts till engelska (Alt + Shift trycktes av misstag)', ratt: true },
      { id: 'trasigt', text: 'Tangentbordet är trasigt', varfor: 'Alla tangenter fungerar, de skriver bara andra tecken. Precis de tecken som skiljer svenskt och amerikanskt tangentbord.' },
      { id: 'virus', text: 'Ett skadeprogram ändrar det hon skriver', varfor: 'Språkfältet visar ENG, och felet är exakt det man får med amerikansk layout.' },
      { id: 'caps', text: 'Caps Lock är på', varfor: 'Caps Lock ger stora bokstäver, inte andra tecken. Lampan lyser inte heller.' }
    ],
    bevis: ['titta:pc.sprakfalt', 'verktyg:sprak'],
    arLost: function (v, pc) { return pc.tangentbord.aktiv === 'sv-SE'; },
    grundorsak: function (v, pc) { return pc.tangentbord.layouter.length === 1; },
    grundorsakText: 'den engelska layouten finns kvar, så Alt + Shift kan byta igen nästa gång.',
    testSvar: { ja: 'Å, Ä, Ö! Allt kommer rätt igen. Tack snälla!', nej: 'Nej, det blir fortfarande konstiga tecken.' },
    forebygg: {
      fraga: 'Vad är bra att lära Anna?',
      val: [
        { text: 'Att det står SVE eller ENG vid klockan, och att hon kan klicka där för att se och byta layout', ratt: true },
        { text: 'Att byta tangentbord så fort något konstigt händer', varfor: 'Tangentbordet var helt. Det var en inställning.' },
        { text: 'Att alltid ha Caps Lock avstängt', varfor: 'Caps Lock hade inget med saken att göra.' }
      ]
    },
    ledtradar: [
      'Bara å, ä, ö och tecknen är fel. Vilka tangentbord saknar just de tangenterna?',
      'Titta på språkfältet vid klockan under Fysisk kontroll. Där står ENG.',
      'Öppna Språk och tangentbord och ta bort English (United States). Då finns bara svenska kvar och Alt + Shift kan inte byta av misstag.'
    ],
    losning: [{ titta: 'pc.sprakfalt' }, { oppna: 'sprak' }, { gor: 'tangent.taBort', arg: 'en-US', visa: 'Språk och tangentbord: ta bort English (United States)' }],
    genomgang: {
      orsak: 'Anna tryckte Alt + Shift av misstag mitt i ett samtal, och Windows bytte till amerikansk tangentbordslayout.',
      lardom: 'När tangenter skriver "fel" tecken, men ändå samma fel varje gång, är det nästan alltid layouten och inte tangentbordet. Den amerikanska layouten saknar å, ä och ö. Ta bort layouter som ingen behöver, så händer det inte igen.',
      minnesregel: 'Fel tecken = fel layout. Kolla språkfältet (SVE/ENG) och Windows + Mellanslag.'
    }
  });

  A.push({
    id: 'usb', nr: 1049, titel: '"Reboot and Select proper Boot device"', niva: 1,
    omrade: 'Hårdvara', aplus: 'Core 1, domän 5: Hardware and Network Troubleshooting (boot issues)',
    pc: 'PC-LUNCHRUM', kanal: 'Besök i lunchrummet',
    meddelande: 'Hej! Datorn i lunchrummet startar inte. Det kommer en svart skärm med vit text om "Reboot and Select proper Boot device". Jag ville visa mina semesterbilder för de andra på lunchen. Vad betyder det?',
    fragor: [
      { id: 'nar', fraga: 'När fungerade den senast?', svar: 'I går. Jag stängde av den efter lunch.', viktig: true },
      { id: 'andrat', fraga: 'Har du kopplat in något i datorn?', svar: 'Ja, min USB-sticka med bilderna. Jag satte i den i går så att allt skulle vara klart i dag. Spelar det roll?', viktig: true },
      { id: 'fel', fraga: 'När kommer texten, före eller efter Windows-loggan?', svar: 'Före. Först tillverkarens logga, sedan direkt den där texten. Windows syns aldrig.', viktig: true },
      { id: 'ljud', fraga: 'Hörs det något konstigt från datorn, som klickande?', svar: 'Nej, fläkten låter som vanligt.' }
    ],
    forbered: function (v, pc) { pc.pa = false; pc.hardvara.usbSticka = true; pc.bootfel = true; },
    teorier: [
      { id: 'usb', text: 'Datorn försöker starta från USB-stickan i stället för hårddisken', ratt: true },
      { id: 'disk', text: 'Hårddisken har gått sönder', varfor: 'Möjligt, men disken låter normalt och felet kom precis när USB-stickan sattes i. Prova det enkla först.' },
      { id: 'windows', text: 'Windows är trasigt och måste installeras om', varfor: 'Felet kommer innan Windows ens börjar ladda. Datorn letar efter något att starta från och tittar på stickan först.' },
      { id: 'cmos', text: 'Moderkortets batteri är slut', varfor: 'Då hade klockan och inställningarna nollställts, men det förklarar inte varför felet kom precis när stickan sattes i.' }
    ],
    bevis: ['titta:pc.usb', 'titta:pc.boot', 'titta:pc.skarm', 'gor:dator.starta'],
    arLost: function (v, pc) { return pc.pa && !pc.bootfel && !pc.hardvara.usbSticka; },
    testSvar: { ja: 'Windows startar! Så stickan satt i vägen? Coolt. Får jag sätta i den nu?', nej: 'Det kommer fortfarande samma text.' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Ställa in startordningen (boot order) i UEFI/BIOS så att den interna disken kommer först, och skydda BIOS med lösenord', ratt: true },
        { text: 'Förbjuda USB-stickor på kontoret', varfor: 'Viktor ska kunna visa bilder. Startordningen är den riktiga orsaken.' },
        { text: 'Byta hårddisk', varfor: 'Hårddisken var hel.' }
      ]
    },
    ledtradar: [
      'Felet kommer innan Windows startar: datorn hittar inget att starta från. Vad har ändrats vid datorn sedan i går?',
      'Titta på USB-portarna under Fysisk kontroll.',
      'Ta ur USB-stickan och tryck på startknappen. (Datorn startade från stickan eftersom USB står först i startordningen.)'
    ],
    losning: [{ titta: 'pc.boot' }, { titta: 'pc.usb' }, { gor: 'fysisk.taUrUsb' }, { gor: 'dator.starta' }],
    genomgang: {
      orsak: 'Viktors USB-sticka satt i när datorn startade, och USB stod före hårddisken i startordningen (boot order).',
      lardom: '"Reboot and select proper boot device", "No bootable device" och "Operating system not found" betyder att datorn inte hittar något att starta från på den enhet den tittar på först. Ta bort allt som är inkopplat (USB, minneskort, skivor) innan du misstänker disken.',
      minnesregel: 'No boot device: ta ur USB-stickor, kolla boot order i UEFI/BIOS, sedan disken.'
    }
  });

  // ==========================================================
  //  NIVÅ 2 – tre nya
  // ==========================================================

  A.push({
    id: 'mikrofon', nr: 2059, titel: 'Ingen hör mig i Teams', niva: 2,
    omrade: 'Windows', aplus: 'Core 2, domän 3: Software Troubleshooting',
    pc: 'PC-KARIN', kanal: 'Chatt',
    meddelande: 'Hej. Ingen hör mig i Teams-mötena sedan i morse. Jag ser och hör de andra, men de ser att min mikrofon är helt tyst. Jag har kontrollerat att jag inte har tryckt på mute i Teams. Jag har antecknat allt jag har provat, om du vill se.',
    fragor: [
      { id: 'nar', fraga: 'När fungerade mikrofonen senast, och har något hänt sedan dess?', svar: 'I fredags. I helgen installerade jag ett program för röstmemon, och det frågade om en massa behörigheter. Jag sa nej till allt, för säkerhets skull.', viktig: true },
      { id: 'headset', fraga: 'Har du bytt headset eller kopplat om något?', svar: 'Nej, samma headset som alltid. Det fungerar i min telefon.', viktig: true },
      { id: 'andra', fraga: 'Fungerar mikrofonen i andra program?', svar: 'Nej. Jag provade Röstinspelaren också, den säger att den inte får använda mikrofonen.', viktig: true },
      { id: 'teams', fraga: 'Har andra problem med Teams i dag?', svar: 'Nej, Jonas har haft möten hela förmiddagen.' }
    ],
    forbered: function (v, pc) {
      pc.integritet.mikrofon = false;
      pc.enheter.push({ id: 'mikrofon', namn: 'Mikrofon (Jabra Evolve2 40)', klass: 'Ljudingångar och ljudutgångar', status: 'ok',
        drivrutin: { version: '10.0.22621.3672', datum: '2024-05-14' }, tidigare: null });
      pc.handelser.unshift({ niva: 'Warning', kalla: 'CapabilityAccessManager', id: 1, text: 'Microphone access denied for ms-teams.exe and SoundRecorder.exe: "Let apps access your microphone" is Off.' });
    },
    teorier: [
      { id: 'sekretess', text: 'Sekretessinställningen stoppar program från att använda mikrofonen', ratt: true },
      { id: 'headset', text: 'Headsetet är trasigt', varfor: 'Headsetet fungerar i telefonen, mute-knappen är inte intryckt och mikrofonen syns i Enhetshanteraren utan fel.' },
      { id: 'drivrutin', text: 'Ljuddrivrutinen är trasig', varfor: 'Enhetshanteraren visar "This device is working properly", och Loggboken säger att åtkomsten nekas av sekretessinställningen.' },
      { id: 'teams', text: 'Teams har en driftstörning', varfor: 'Jonas har möten som vanligt, och felet finns i alla program, inte bara Teams.' }
    ],
    bevis: ['verktyg:sekretess', 'verktyg:logg', 'verktyg:enheter', 'titta:pc.headset'],
    arLost: function (v, pc) { return pc.integritet.mikrofon; },
    testSvar: { ja: 'Nu hör de mig! Jag skriver in det här i mina anteckningar: Sekretess, Mikrofon, På.', nej: 'Nej, de hör mig fortfarande inte.' },
    forebygg: {
      fraga: 'Vad är bäst att lära Karin?',
      val: [
        { text: 'Vad behörighetsfrågorna betyder: säg ja till mikrofon för program som behöver den, och nej till resten', ratt: true },
        { text: 'Att stänga av alla sekretessinställningar så att frågorna försvinner', varfor: 'Sekretessinställningarna skyddar mot program som vill lyssna eller filma i smyg. De ska vara kvar.' },
        { text: 'Att byta headset om det händer igen', varfor: 'Headsetet var helt.' }
      ]
    },
    ledtradar: [
      'Mikrofonen fungerar i telefonen men inte i något program på datorn. Var i Windows bestämmer man vilka appar som får använda mikrofonen?',
      'Loggboken har en varning om att mikrofonen nekas. Öppna verktyget Sekretess.',
      'I Sekretess: slå på "Låt appar komma åt mikrofonen".'
    ],
    losning: [{ oppna: 'logg' }, { oppna: 'sekretess' }, { gor: 'integritet.mikrofon', arg: true, visa: 'Sekretess: slå på åtkomst till mikrofonen' }],
    genomgang: {
      orsak: 'När Karin installerade inspelningsprogrammet sa hon nej till alla behörigheter, och då stängdes mikrofonen av för ALLA appar.',
      lardom: 'Windows har en huvudbrytare för mikrofon och kamera under Sekretess och säkerhet. Är den av fungerar hårdvaran perfekt, men inga program får använda den. Loggboken och frågan "fungerar det i andra program?" pekade dit.',
      minnesregel: 'Mikrofon eller kamera fungerar inte i någon app: kolla Privacy-inställningarna, sedan mute-knappen, sedan drivrutinen.'
    }
  });

  A.push({
    id: 'postlada', nr: 2060, titel: 'Mina mejl studsar tillbaka', niva: 2,
    omrade: 'Moln och e-post', aplus: 'Core 2, domän 3: Software Troubleshooting (e-post)',
    pc: 'PC-JONAS', kanal: 'Telefon',
    meddelande: 'Kunderna säger att deras mejl till mig studsar tillbaka, och mina egna mejl fastnar i Utkorgen. Det är säkert Microsoft som har problem igen, jag läste om en driftstörning. Kan du ringa dem?',
    fragor: [
      { id: 'nar', fraga: 'När började det?', svar: 'I går eftermiddag. Jag skickade ritningarna till kunden i Ystad, sex mejl med stora bilagor, och sedan dess har det krånglat.', viktig: true },
      { id: 'fel', fraga: 'Vad står det i felmeddelandet som kunderna får?', svar: 'En kund skickade en skärmbild: "The recipient\'s mailbox is full and can\'t accept messages now." Men det är väl Microsofts fel?', viktig: true },
      { id: 'fler', fraga: 'Har andra på kontoret samma problem?', svar: 'Vet inte... Karin sa att hennes mejl fungerar.', viktig: true },
      { id: 'rensa', fraga: 'Brukar du rensa bland gamla mejl?', svar: 'Rensa? Nej, jag sparar allt. Man vet aldrig när man behöver något.' }
    ],
    forbered: function (v, pc) {
      v.katalog.anvandare.jonas.postlada.anvantGB = 49.9;
      v.inkorg = [
        { fran: 'Microsoft Outlook', tid: '08:14', amne: 'Din postlåda är full', text: 'Du har nått gränsen för lagringsutrymme. Du kan inte skicka eller ta emot meddelanden.' },
        { fran: 'Mail Delivery System', tid: '08:02', amne: 'Undeliverable: Offert Ystad, ritning 6 av 6' }
      ];
    },
    teorier: [
      { id: 'full', text: 'Jonas postlåda har nått sin maxstorlek (kvoten)', ratt: true },
      { id: 'ms', text: 'Microsoft 365 har en driftstörning', varfor: 'Karin och de andra mejlar som vanligt. Felet gäller bara Jonas postlåda.' },
      { id: 'internet', text: 'Jonas dator har inget internet', varfor: 'Webbmejlet laddar, och det är där varningen om full postlåda syns.' },
      { id: 'outlook', text: 'Outlook-profilen är trasig', varfor: 'Felet syns även i webbmejlet, inte bara i Outlook. Då ligger det i postlådan, inte i programmet.' }
    ],
    bevis: ['surf:mejl', 'verktyg:admin-m365'],
    arLost: function (v) { var p = v.katalog.anvandare.jonas.postlada; return p.anvantGB / p.kvotGB < 0.9; },
    testSvar: { ja: 'Mejlet gick iväg och kunden har fått det. Okej... det var alltså inte Microsoft.', nej: 'Nej, det fastnar fortfarande i Utkorgen.' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Ställa in arkivering av gamla mejl automatiskt, och tipsa Jonas om att dela stora filer som OneDrive-länkar i stället för bilagor', ratt: true },
        { text: 'Ge Jonas en större postlåda varje gång den blir full', varfor: 'Det skjuter bara problemet framåt och kostar pengar.' },
        { text: 'Radera alla Jonas mejl äldre än en månad', varfor: 'Säljare behöver gamla kundmejl. Att radera användarens data utan att fråga är aldrig okej.' }
      ]
    },
    ledtradar: [
      'Är det Microsoft som har problem, eller bara Jonas? Öppna webbmejlet (outlook.office365.com) i webbläsaren.',
      'Postlådan är full. Kontrollera storleken i fliken Admin under Microsoft 365.',
      'I Admin, Microsoft 365, jonas: slå på onlinearkiv. Gamla mejl flyttas dit och postlådan får plats igen.'
    ],
    losning: [{ surfa: 'https://outlook.office365.com' }, { oppna: 'admin-m365' }, { gor: 'm365.arkiv', arg: { konto: 'jonas' }, visa: 'Admin, Microsoft 365: slå på onlinearkiv för jonas' }],
    genomgang: {
      orsak: 'Jonas sparar alla mejl, och sex mejl med stora ritningar fyllde de sista megabyten av postlådans 50 GB.',
      lardom: 'Jonas var säker på att det var Microsoft. Men när bara EN person har felet ligger orsaken oftast hos just den personen. Varningen i webbmejlet och siffrorna i adminportalen bevisade det. Ett onlinearkiv flyttar gamla mejl utan att något försvinner.',
      minnesregel: 'Fel för en person: leta hos personen. Fel för alla: leta i det gemensamma (server, nät, leverantör).'
    }
  });

  A.push({
    id: 'skrivardrivrutin', nr: 2061, titel: 'Printeren skriver mærkelige tegn', niva: 2,
    omrade: 'Skrivare', aplus: 'Core 1, domän 5: Hardware and Network Troubleshooting (printers)',
    pc: 'PC-LARS', kanal: 'Telefon från Köpenhamn',
    meddelande: 'Printeren er i stykker IGEN. Alt hvad jeg printer kommer ud som mærkelige tegn, side efter side. Det er tredje gang i år. Kan I ikke bare købe en printer, der virker?',
    oversattning: 'Skrivaren är trasig IGEN. Allt jag skriver ut kommer ut som konstiga tecken, sida efter sida. Det är tredje gången i år. Kan ni inte bara köpa en skrivare som fungerar?',
    fragor: [
      { id: 'fler', fraga: 'Kan andra skriva ut på samma skrivare?', svar: 'Mette printede lige et brev. Det så fint ud. Men det er da ligegyldigt, mine sider er volapyk.', sv: 'Mette skrev just ut ett brev. Det såg bra ut. Men det spelar väl ingen roll, mina sidor är rappakalja.', viktig: true },
      { id: 'andrat', fraga: 'Har du ändrat något på datorn nyligen?', svar: 'Printeren forsvandt i går, så jeg tilføjede den igen selv. Windows foreslog en driver, og jeg trykkede bare OK.', sv: 'Skrivaren försvann i går, så jag lade till den igen själv. Windows föreslog en drivrutin, och jag tryckte bara OK.', viktig: true },
      { id: 'nar', fraga: 'När började det?', svar: 'I går eftermiddag. Lige efter det.', sv: 'I går eftermiddag. Direkt efter det.', viktig: true },
      { id: 'vad', fraga: 'Vad står det på sidorna?', svar: 'Noget med "%!PS-Adobe" og en masse ÿ og %-tegn.', sv: 'Något med "%!PS-Adobe" och en massa ÿ och %-tecken.' }
    ],
    forbered: function (v, pc) {
      pc.skrivare[0].drivrutin = 'Microsoft PS Class Driver';
      v.skrivare.senastSkrap = true; v.skrivare.senastUtskrivet = 'Indkøbsordre 5520.pdf';
    },
    teorier: [
      { id: 'drivrutin', text: 'Fel skrivardrivrutin är installerad på Lars dator', ratt: true },
      { id: 'trasig', text: 'Skrivaren är trasig', varfor: 'Mette skriver ut fint på samma skrivare. Felet följer Lars dator, inte skrivaren.' },
      { id: 'toner', text: 'Tonern håller på att ta slut', varfor: 'Lite toner ger bleka sidor, inte konstiga tecken.' },
      { id: 'spooler', text: 'Print Spooler har hängt sig', varfor: 'Dokumenten kommer ju ut ur skrivaren. Kön fungerar, det är innehållet som blir fel.' }
    ],
    bevis: ['verktyg:skrivare', 'titta:skrivare.utkorg', 'surf:skrivare'],
    arLost: function (v, pc) { return pc.skrivare[0].drivrutin === 'Brother HL-L5210DN series'; },
    testSvar: { ja: 'Okay. Nu ser det normalt ud. Tak, det gik hurtigt.', nej: 'Nej, stadig volapyk.' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Låta IT lägga till skrivare med rätt drivrutin (helst automatiskt via grupprincip), så att ingen behöver välja själv', ratt: true },
        { text: 'Köpa en ny skrivare', varfor: 'Skrivaren fungerar perfekt för alla andra.' },
        { text: 'Ge Lars en egen skrivare vid skrivbordet', varfor: 'Samma sak händer om fel drivrutin väljs till den.' }
      ]
    },
    ledtradar: [
      'Mette skriver ut fint på samma skrivare. Vad skiljer då Lars dator?',
      'Öppna verktyget Skrivare och titta på vilken drivrutin som används.',
      'Byt drivrutin till "Brother HL-L5210DN series" (tillverkarens egen) och skriv ut en testsida.'
    ],
    losning: [{ titta: 'skrivare.utkorg' }, { oppna: 'skrivare' }, { gor: 'skrivare.drivrutin', arg: 'Brother HL-L5210DN series', visa: 'Skrivare: byt drivrutin till Brother HL-L5210DN series' }, { gor: 'skrivare.testsida' }],
    genomgang: {
      orsak: 'Lars lade till skrivaren själv och fick en generell PostScript-drivrutin. Skrivaren förstod inte kommandona och skrev ut dem som text.',
      lardom: 'Konstiga tecken på utskriften (garbled print) betyder nästan alltid fel eller trasig drivrutin. Att Mette kunde skriva ut fint visade att skrivaren var hel. Lars var arg på skrivaren, men att hålla sig lugn och undersöka hittade felet på två minuter.',
      minnesregel: 'Garbled print = drivrutinen. Faded print = tonern. Ghost image = trumman eller fixeringen.'
    }
  });

  // ==========================================================
  //  NIVÅ 3 – tre nya
  // ==========================================================

  A.push({
    id: 'gastnat', nr: 3069, titel: 'Internet fungerar, men inte skrivaren', niva: 3,
    omrade: 'Nätverk', aplus: 'Core 1, domän 2: Networking (SOHO wireless, gästnät)',
    pc: 'LAPTOP-NORA', kanal: 'Chatt',
    meddelande: 'Internet fungerar perfekt, men jag kan inte skriva ut offerten och Z: står som "Unavailable". Jag har redan startat om laptopen. Jag har möte om tjugo minuter!',
    fragor: [
      { id: 'nar', fraga: 'När slutade det fungera?', svar: 'I morse. I går satt jag i konferensrummet med en kund hela dagen, och jag hjälpte honom ut på gästnätet. Då fungerade allt för mig.', viktig: true },
      { id: 'fler', fraga: 'Fungerar Z: och skrivaren för andra?', svar: 'Ja, Karin skriver ut hela tiden.', viktig: true },
      { id: 'internet', fraga: 'Fungerar allt utanför kontoret, som webben och Teams?', svar: 'Ja, webben, Teams och mejlen. Det är bara våra egna grejer som är borta.', viktig: true },
      { id: 'var', fraga: 'Var sitter du just nu?', svar: 'I konferensrummet igen. Det är lugnast här.' }
    ],
    forbered: function (v, pc) {
      pc.wifi.profiler['Oresund-Gast'].autoAnslut = true;
      pc.wifi.ansluten = 'Oresund-Gast';
      SIM.wifiSynk(v, pc);
    },
    teorier: [
      { id: 'gast', text: 'Laptopen sitter på gästnätet, som är isolerat från kontorets nät', ratt: true },
      { id: 'server', text: 'Servern FIL01 har gått ner', varfor: 'Karin skriver ut och använder Z: som vanligt. Servern lever.' },
      { id: 'dhcp', text: 'DHCP delar ut fel adresser', varfor: 'DHCP fungerar. Laptopen får en riktig adress, 192.168.20.x, men från gästnätet. Kontorets adresser börjar på 192.168.10.' },
      { id: 'dns', text: 'DNS är fel inställt', varfor: 'Även ping till skrivarens IP-adress 192.168.10.50 misslyckas, så det är inte bara namnuppslagningen.' }
    ],
    bevis: ['kmd:ipconfig', 'kmd:netsh wlan', 'kmd:ping', 'kmd:tracert', 'titta:pc.wifi', 'verktyg:natverk'],
    arLost: function (v, pc) {
      return pc.wifi.ansluten === 'Oresund' && SIM.kanNa(v, pc, v.skrivare.ip).ok && SIM.harAtkomst(v, pc, 'Gemensam') === 'ok';
    },
    grundorsak: function (v, pc) { var p = pc.wifi.profiler['Oresund-Gast']; return !p || !p.autoAnslut; },
    grundorsakText: 'gästnätets profil ansluter fortfarande automatiskt, så laptopen kan hoppa dit igen nästa gång Nora sitter i konferensrummet.',
    testSvar: { ja: 'Offerten kom ut och Z: är tillbaka. Tack, nu hinner jag!', nej: 'Nej, skrivaren är fortfarande borta.' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Sätta upp en lapp med gästnätets lösenord i konferensrummet, så att kunder klarar sig själva och ingen loggar in en jobbdator där', ratt: true },
        { text: 'Stänga av gästnätet', varfor: 'Gästnätet behövs. Det är bra att gäster inte kommer åt kontorets prylar, det är just det skyddet Nora krockade med.' },
        { text: 'Ta bort isoleringen så att gästnätet når skrivaren och servern', varfor: 'Då kan vilken besökare som helst komma åt kontorets filer. Isoleringen är en viktig säkerhetsfunktion.' }
      ]
    },
    ledtradar: [
      'Internet fungerar men inte kontorets prylar. Vilken adress har laptopen? Jämför med kontorets 192.168.10.x.',
      'Adressen är 192.168.20.x och netsh wlan show interfaces visar SSID Oresund-Gast. Gästnätet släpper inte in till kontorets nät.',
      'Glöm gästnätet (Verktyg, Nätverk, Sparade nät, eller netsh wlan delete profile name="Oresund-Gast"). Laptopen ansluter då till Oresund. Testa med ping fil01.'
    ],
    losning: [{ k: 'ipconfig' }, { k: 'netsh wlan show interfaces' }, { k: 'ping 192.168.10.50' },
      { gor: 'wifi.glom', arg: 'Oresund-Gast', visa: 'Nätverk: glöm gästnätet Oresund-Gast' }, { k: 'ping fil01' }],
    genomgang: {
      orsak: 'När Nora hjälpte kunden ut på gästnätet anslöt hon sin egen laptop också, med "Anslut automatiskt". I konferensrummet har gästnätet starkast signal, så laptopen valde det.',
      lardom: 'ipconfig avslöjade det: 192.168.20.x hör inte till kontorets nät. Ett gästnät är med flit isolerat, så internet fungerar men inte skrivaren eller servern. Att glömma profilen löser också grundorsaken.',
      minnesregel: 'Internet fungerar men inte lokala resurser: kolla vilket nät (SSID/VLAN) och vilken adressserie datorn har.'
    }
  });

  A.push({
    id: 'behorighet', nr: 3070, titel: 'Access is denied till Inköp-mappen', niva: 3,
    omrade: 'Säkerhet', aplus: 'Core 2, domän 2: Security (Active Directory, behörigheter, least privilege)',
    pc: 'PC-OMAR', kanal: 'Chatt',
    meddelande: 'Jag tar över lagrets inköp från i dag. Jag ska in i Inkop-mappen på servern, men det står "Access is denied". Fixa det.',
    fragor: [
      { id: 'godkant', fraga: 'Har din chef godkänt att du ska få åtkomst till Inkop-mappen?', svar: 'Ja. Sara mejlade IT i morse: "Omar ska ha åtkomst till Inköp från 1 december." Det ligger i ärendet.', viktig: true },
      { id: 'fel', fraga: 'Vad står det exakt?', svar: '"\\\\FIL01\\Inkop is not accessible. You might not have permission to use this network resource. Access is denied."', viktig: true },
      { id: 'z', fraga: 'Fungerar Z: (Gemensam) som vanligt?', svar: 'Ja.', viktig: true },
      { id: 'mer', fraga: 'Behöver du åtkomst till något mer?', svar: 'Nej. Bara Inkop.' }
    ],
    forbered: function () { /* Omar saknar gruppen Inkop redan från början */ },
    teorier: [
      { id: 'grupp', text: 'Omar är inte med i gruppen som har behörighet till Inkop-mappen', ratt: true },
      { id: 'finnsinte', text: 'Mappen Inkop finns inte på servern', varfor: 'Då hade felet varit "The network name cannot be found" (System error 67). "Access is denied" betyder att mappen finns men att Omar inte får öppna den.' },
      { id: 'natverk', text: 'Omar har tappat kontakten med servern', varfor: 'Z: på samma server fungerar.' },
      { id: 'losen', text: 'Omars lösenord har gått ut', varfor: 'Han är inloggad och kommer åt Z:. Kontot fungerar, det saknar bara rätt grupp.' }
    ],
    bevis: ['kmd:net use', 'kmd:whoami groups', 'kmd:net user', 'kmd:klist', 'verktyg:admin-ad', 'verktyg:admin-server'],
    arLost: function (v, pc) { return SIM.harAtkomst(v, pc, 'Inkop') === 'ok'; },
    testSvar: { ja: 'Inne. Tack.', nej: 'Fortfarande "Access is denied".' },
    testSvarExtra: function (spel) {
      var k = spel.varld.katalog.anvandare.omar;
      if (k.grupper.indexOf('Inkop') !== -1 && spel.pc.token.indexOf('Inkop') === -1) return 'Fortfarande "Access is denied". Ska jag göra något?';
      return null;
    },
    bedom: function (spel) {
      var k = spel.varld.katalog.anvandare.omar; var ut = [];
      if (k.grupper.indexOf('Domain Admins') !== -1) ut.push({ text: 'Du lade Omar i Domain Admins. Nu kan han ändra ALLT i domänen. Least privilege: ge bara det som behövs för jobbet.', poang: 15 });
      var extra = k.grupper.filter(function (g) { return ['Personal', 'Lager', 'Inkop', 'Domain Admins'].indexOf(g) === -1; });
      if (extra.length) ut.push({ text: 'Omar fick grupper han inte behöver (' + extra.join(', ') + '). Least privilege.', poang: 5 });
      if (spel.forstaAndring() >= 0 && !fragadeFore(spel, 'godkant')) ut.push({ text: 'Du ändrade behörigheter utan att först kontrollera att chefen godkänt det.', poang: 8 });
      return ut;
    },
    forebygg: {
      fraga: 'Hur minskar du risken för krångel med behörigheter framöver?',
      val: [
        { text: 'En rutin där chefen godkänner behörigheter skriftligt, och där gamla behörigheter tas bort när någon byter tjänst', ratt: true },
        { text: 'Ge alla anställda åtkomst till alla mappar, så slipper vi sådana här ärenden', varfor: 'Då kan alla läsa personalakter och ekonomi. Minsta behörighet skyddar företaget.' },
        { text: 'Ge Omar behörighet direkt på mappen i stället för via en grupp', varfor: 'Behörigheter till enskilda personer blir snabbt omöjliga att hålla koll på. Grupper är rätt sätt.' }
      ]
    },
    ledtradar: [
      'Access is denied betyder: mappen finns, men du får inte öppna den. Vem får öppna Inkop? Titta i Admin under Servern FIL01, och kör whoami /groups.',
      'Bara gruppen Inkop får öppna mappen, och Omar är inte med i den. Lägg till honom i Active Directory, men bara i den grupp han behöver.',
      'En ny grupp gäller först vid ny inloggning. Be Omar logga ut och in (Fysisk kontroll), eller kör klist purge. Testa med net use I: \\\\FIL01\\Inkop.'
    ],
    losning: [{ k: 'net use I: \\\\FIL01\\Inkop' }, { k: 'whoami /groups' }, { oppna: 'admin-server' },
      { gor: 'ad.laggTillGrupp', arg: { konto: 'omar', grupp: 'Inkop' }, visa: 'Admin, Active Directory: lägg till omar i gruppen Inkop' },
      { gor: 'dator.loggaUtIn' }, { k: 'net use I: \\\\FIL01\\Inkop' }],
    genomgang: {
      orsak: 'Omar hade fått nya arbetsuppgifter men inte gruppen Inkop, och behörigheten till mappen ges bara via den gruppen.',
      lardom: 'Tre saker: 1) Kontrollera att chefen godkänt innan du ger behörighet. 2) Ge bara det som behövs (least privilege), aldrig Domain Admins "för att det ska funka". 3) Grupper läses in vid inloggning, så användaren måste logga ut och in (eller köra klist purge) innan den nya gruppen gäller.',
      minnesregel: 'Access denied = behörighet. Not found = fel namn eller sökväg. Least privilege: bara det som behövs.'
    }
  });

  A.push({
    id: 'mobilkonto', nr: 3071, titel: 'Kontot låses varje morgon', niva: 3,
    omrade: 'Säkerhet', aplus: 'Core 2, domän 2: Security (account lockout, mobile devices)',
    pc: 'PC-KARIN', kanal: 'Telefon',
    meddelande: 'God morgon. Mitt konto är låst igen. Det är tredje morgonen i rad. Jag bytte lösenord i måndags som ni bad om, och jag skriver rätt, det har jag kontrollerat noga. Varje gång ni låser upp kontot är det låst igen nästa morgon.',
    fragor: [
      { id: 'identitet', fraga: 'Innan jag gör något: kan du säga ditt anställningsnummer?', svar: '2041. Det har jag skrivit upp, ifall någon frågar.', viktig: true },
      { id: 'nar', fraga: 'När började det?', svar: 'I tisdags. Dagen efter att jag bytte lösenord.', viktig: true },
      { id: 'enheter', fraga: 'Vilka enheter använder du för jobbmejlen?', svar: 'Datorn, och telefonen. Fast telefonen har slutat visa nya mejl, nu när jag tänker på det.', viktig: true },
      { id: 'caps', fraga: 'Är Caps Lock på?', svar: 'Nej. Det har jag kontrollerat.' }
    ],
    forbered: function (v, pc) {
      var k = v.katalog.anvandare.karin;
      k.last = true; k.felInlogg = 14; k.losenBytt = 'måndag 07:58';
      pc.mobil.losenOk = false;
      v.katalog.dcLogg = [
        { tid: '07:55', id: 4740, text: 'A user account was locked out. Account: karin. Caller Computer Name: KARINS-IPHONE (Exchange ActiveSync)' },
        { tid: '07:50', id: 4625, text: 'An account failed to log on. Account: karin. Source: KARINS-IPHONE. Failure: bad password.' },
        { tid: '07:45', id: 4625, text: 'An account failed to log on. Account: karin. Source: KARINS-IPHONE. Failure: bad password.' },
        { tid: '07:40', id: 4625, text: 'An account failed to log on. Account: karin. Source: KARINS-IPHONE. Failure: bad password.' },
        { tid: '07:31', id: 4624, text: 'An account was successfully logged on. Account: omar. Source: PC-OMAR.' }
      ];
    },
    teorier: [
      { id: 'mobil', text: 'Mobilen försöker logga in med det gamla lösenordet och låser kontot', ratt: true },
      { id: 'glomt', text: 'Karin skriver fel lösenord', varfor: 'Säkerhetsloggen visar att de felaktiga försöken kommer från KARINS-IPHONE, inte från datorn, och att de kommer var femte minut.' },
      { id: 'attack', text: 'Någon försöker hacka kontot', varfor: 'Bra att tänka på, men källan är Karins egen telefon. Det är mejlappen som försöker med det gamla lösenordet.' },
      { id: 'ad', text: 'Active Directory är trasigt', varfor: 'Bara Karins konto låses, och loggen visar exakt varför.' }
    ],
    bevis: ['verktyg:admin-ad', 'kmd:net user', 'titta:mobil'],
    arLost: function (v, pc) { return !v.katalog.anvandare.karin.last && pc.mobil.losenOk; },
    // Låste man upp utan att fixa mobilen låses kontot igen inom några minuter.
    vidTest: function (spel) {
      var k = spel.varld.katalog.anvandare.karin;
      if (!spel.pc.mobil.losenOk && !k.last) {
        k.last = true; k.felInlogg = 5; spel.mobilLaste = true;
        spel.varld.katalog.dcLogg.unshift({ tid: 'nyss', id: 4740, text: 'A user account was locked out. Account: karin. Caller Computer Name: KARINS-IPHONE (Exchange ActiveSync)' });
      }
    },
    testSvar: { ja: 'Jag är inne, och telefonen visar mejlen igen. Jag antecknar: byt lösenord i telefonen också.', nej: 'Kontot är fortfarande låst.' },
    testSvarExtra: function (spel) {
      if (spel.mobilLaste) { spel.mobilLaste = false; return 'Det fungerade i några minuter, men nu är kontot låst IGEN! Jag hann inte ens öppna Excel.'; }
      return null;
    },
    bedom: function (spel) {
      if (spel.forstaAndring() >= 0 && !fragadeFore(spel, 'identitet')) return [{ text: 'Du gjorde ändringar på ett konto åt någon i telefon utan att först kontrollera vem det var.', poang: 10 }];
      return [];
    },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Påminna i lösenordsrutinen om att uppdatera lösenordet på alla enheter (mobil, surfplatta) direkt efter bytet', ratt: true },
        { text: 'Stänga av kontoutelåsningen för Karin', varfor: 'Utelåsningen skyddar mot lösenordsgissning. Det var mobilen som var problemet.' },
        { text: 'Ta bort jobbmejlen från Karins telefon', varfor: 'Karin behöver mejlen i telefonen. Det räckte att skriva in det nya lösenordet.' }
      ]
    },
    ledtradar: [
      'Kontot låses varje morgon trots att Karin skriver rätt. Var kommer de felaktiga försöken ifrån? Titta i Admin, Active Directory, säkerhetsloggen.',
      'Försöken kommer från KARINS-IPHONE. Titta på mobilen under Fysisk kontroll.',
      'Låt Karin skriva in nya lösenordet i mobilens mejlapp (Fysisk kontroll) och lås sedan upp kontot i Admin, Active Directory.'
    ],
    losning: [{ oppna: 'admin-ad' }, { titta: 'mobil' }, { gor: 'mobil.uppdateraLosen' }, { gor: 'ad.lasUpp', arg: { konto: 'karin' }, visa: 'Admin, Active Directory: lås upp kontot karin' }],
    genomgang: {
      orsak: 'Karin bytte lösenord i måndags men inte i mobilens mejlapp. Telefonen försökte logga in med det gamla lösenordet var femte minut, och efter fem fel låstes kontot.',
      lardom: 'Att bara låsa upp löste symptomet i några minuter. Säkerhetsloggen (händelse 4740 och 4625) visade VAR försöken kom ifrån. Hitta källan innan du låser upp, annars kommer ärendet tillbaka i morgon.',
      minnesregel: 'Konto som låses om och om igen: leta efter en enhet eller tjänst med gammalt lösenord (mobil, mappad enhet, schemalagd uppgift).'
    }
  });

  // ==========================================================
  //  NIVÅ 4 – tre nya
  // ==========================================================

  A.push({
    id: 'bitlocker', nr: 4075, titel: 'Blå skärm som vill ha en nyckel', niva: 4,
    omrade: 'Säkerhet', aplus: 'Core 2, domän 2: Security (BitLocker, TPM)',
    pc: 'LAPTOP-NORA', kanal: 'Besök vid säljavdelningen',
    meddelande: 'Min laptop visar en blå skärm och vill ha en "recovery key". Jag har aldrig hört talas om någon nyckel! Jag har kundmöte om en halvtimme och alla mina offerter ligger på den. Ska vi installera om den?',
    fragor: [
      { id: 'identitet', fraga: 'Kan du visa din passerbricka, så jag vet att det är din laptop?', svar: 'Här. Nora Ali, säljare. Laptopen har mitt namn på klistermärket också.', viktig: true },
      { id: 'andrat', fraga: 'Har något hänt med laptopen sedan i går?', svar: 'I går kväll kom det en ruta om en BIOS-uppdatering från IT. Jag tryckte på Installera och gick hem.', viktig: true },
      { id: 'skarm', fraga: 'Vad står det mer på skärmen?', svar: 'Något om "Key ID" och en massa siffror och bokstäver. 6A1F-något.', viktig: true },
      { id: 'tappad', fraga: 'Har laptopen tappats eller blivit blöt?', svar: 'Nej, den har legat på skrivbordet hela natten.' }
    ],
    forbered: function (v, pc) { pc.bitlocker.last = true; },
    teorier: [
      { id: 'bios', text: 'BitLocker märkte att BIOS hade ändrats och kräver återställningsnyckeln som skydd', ratt: true },
      { id: 'disk', text: 'Hårddisken är trasig', varfor: 'Disken fungerar. Den är krypterad och väntar på rätt nyckel.' },
      { id: 'ransom', text: 'Laptopen har fått utpressningsprogram (ransomware)', varfor: 'Skärmen är Windows egen BitLocker-skärm med ett nyckel-ID, inte ett krav på pengar.' },
      { id: 'windows', text: 'Windows är trasigt och måste installeras om', varfor: 'En ominstallation hade raderat allt på disken, även Noras offerter. Windows är helt, disken är bara låst.' }
    ],
    bevis: ['titta:pc.boot', 'verktyg:admin-bitlocker', 'gor:bitlocker.kopieraNyckel'],
    arLost: function (v, pc) { return !pc.bitlocker.last; },
    testSvar: { ja: 'Windows startar och alla offerter finns kvar. Puh! Vad var det där?', nej: 'Den blå skärmen är kvar.' },
    bedom: function (spel) {
      var ut = []; var b = spel.pc.bitlocker;
      if (b.felForsok) ut.push({ text: 'Du skrev in fel nyckel ' + b.felForsok + ' gång(er). Jämför alltid nyckel-ID med skärmen innan du skriver.', poang: 3 * b.felForsok });
      var id = spel.logg.filter(function (r) { return r.typ === 'fraga' && r.id === 'identitet'; })[0];
      var nyckel = spel.logg.filter(function (r) { return r.tagg === 'gor:bitlocker.kopieraNyckel'; })[0];
      if (nyckel && (!id || id.nr > nyckel.nr)) ut.push({ text: 'Du tog fram BitLocker-nyckeln innan du kontrollerat att det var Noras laptop. Nyckeln låser upp ALL data på disken.', poang: 8 });
      return ut;
    },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Pausa BitLocker automatiskt före BIOS-uppdateringar (Suspend-BitLocker), så att datorn inte frågar efter nyckeln efteråt', ratt: true },
        { text: 'Stänga av BitLocker på alla laptops', varfor: 'Då kan den som stjäl en laptop läsa allt på den. BitLocker gjorde precis sitt jobb.' },
        { text: 'Skriva nyckeln på en lapp under laptopen', varfor: 'Då kan en tjuv låsa upp disken med lappen. Nyckeln ska ligga i katalogen, inte vid datorn.' }
      ]
    },
    ledtradar: [
      'Installera inte om! Disken är krypterad med BitLocker, och nyckeln finns sparad. Läs vad skärmen säger under Fysisk kontroll.',
      'Skriv upp nyckel-ID:t från skärmen och leta upp det i fliken Admin, BitLocker-nycklar. Laptopen har TVÅ nycklar.',
      'Välj nyckeln med ID 6A1F2C3D, gå till Fysisk kontroll och skriv in den.'
    ],
    losning: [{ titta: 'pc.boot' }, { oppna: 'admin-bitlocker' },
      { gor: 'bitlocker.kopieraNyckel', arg: { dator: 'LAPTOP-NORA', id: '6A1F2C3D' }, visa: 'Admin, BitLocker-nycklar: visa nyckeln med ID 6A1F2C3D' },
      { gor: 'bitlocker.skrivNyckel', visa: 'Fysisk kontroll: skriv in återställningsnyckeln' }],
    genomgang: {
      orsak: 'BIOS-uppdateringen ändrade startkedjan. Datorns säkerhetschip (TPM) märkte ändringen, och BitLocker krävde återställningsnyckeln ifall någon hade manipulerat datorn.',
      lardom: 'BitLocker gjorde rätt: en ändring i BIOS kan vara ett angrepp. Nyckeln hämtas från katalogen, men bara åt rätt person och genom att jämföra nyckel-ID. En ominstallation hade raderat allt. Nästa gång: pausa BitLocker före BIOS-uppdateringen.',
      minnesregel: 'BitLocker recovery efter BIOS- eller hårdvaruändring: hämta nyckeln via Key ID. Suspend BitLocker före firmwareuppdateringar.'
    }
  });

  A.push({
    id: 'uppdatering', nr: 4076, titel: 'Datorn startar om i en loop', niva: 4,
    omrade: 'Windows', aplus: 'Core 2, domän 3: Software Troubleshooting (OS, misslyckade uppdateringar)',
    pc: 'PC-ELIN', kanal: 'Besök på HR',
    meddelande: 'Min dator har startat om sig själv i en halvtimme nu. Den säger "Working on updates", sedan "Undoing changes", och så börjar den om. Jag måste komma åt personalakterna i dag. Har jag förstört något?',
    fragor: [
      { id: 'nar', fraga: 'När började det?', svar: 'I morse. I går när jag gick hem stod det "Uppdatera och stäng av", så jag valde det. Var det fel?', viktig: true },
      { id: 'filer', fraga: 'Ligger dina viktiga filer på servern, eller bara på datorn?', svar: 'Personalakterna ligger på HR-mappen på servern. Men jag har några utkast på skrivbordet också, till lönesamtalen.', viktig: true },
      { id: 'installerat', fraga: 'Har du installerat något själv nyligen?', svar: 'Nej, aldrig. Jag vågar inte.', viktig: true },
      { id: 'fler', fraga: 'Har någon annan samma problem?', svar: 'Inte vad jag vet.' }
    ],
    forbered: function (v, pc) {
      var u = pc.uppdatering; u.loop = true; u.trasig = true; u.senaste = 'KB5048685';
      pc.sakerhet.aterstallningspunkter.push({ namn: 'Windows Update (före KB5048685)', ny: false });
      pc.filer[hem(pc) + '\\Desktop\\Utkast lönesamtal.docx'] = { storlek: 31220 };
    },
    teorier: [
      { id: 'upd', text: 'Den senaste Windows-uppdateringen misslyckas och får datorn att starta om i en loop', ratt: true },
      { id: 'disk', text: 'Hårddisken håller på att gå sönder', varfor: 'Datorn kommer långt in i starten och skriver "Undoing changes". Det är uppdateringen som backar. Startup Repair hittade inte heller något fel på disken.' },
      { id: 'virus', text: 'Datorn har fått virus', varfor: 'Loopen började precis efter "Uppdatera och stäng av", och skärmen är Windows egen uppdateringsskärm.' },
      { id: 'elin', text: 'Elin har gjort något fel', varfor: 'Elin gjorde precis rätt när hon valde "Uppdatera och stäng av". Det var uppdateringen som var trasig.' }
    ],
    bevis: ['titta:pc.boot', 'gor:winre.starta', 'gor:winre.startupRepair'],
    arLost: function (v, pc) { return pc.pa && !pc.uppdatering.loop && !pc.uppdatering.winre; },
    testSvar: { ja: 'Den startar! Och utkasten ligger kvar på skrivbordet. Så jag förstörde inget?', nej: 'Den startar fortfarande om hela tiden.' },
    testSvarJa: function (spel) { return spel.pc.dataForlorad ? 'Den startar... men mina utkast på skrivbordet är borta! Och alla program är borta också.' : null; },
    bedom: function (spel) {
      if (spel.logg.some(function (r) { return r.svar && r.svar.raderade; })) {
        return [{ text: 'Du körde "Reset this PC". Elins utkast och alla program försvann. Prova alltid de mildaste åtgärderna först: avinstallera uppdateringen eller Systemåterställning.', poang: 20 }];
      }
      return [];
    },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Pausa den här uppdateringen, och testa nya uppdateringar på några pilotdatorer innan alla får dem', ratt: true },
        { text: 'Stänga av Windows Update för alltid', varfor: 'Uppdateringar täpper till säkerhetshål. De ska testas och styras, inte stängas av.' },
        { text: 'Säga åt Elin att aldrig välja "Uppdatera och stäng av"', varfor: 'Elin gjorde rätt. Felet var uppdateringen, inte hennes val.' }
      ]
    },
    ledtradar: [
      'Windows startar inte, men datorn har en inbyggd återställningsmiljö (WinRE). Titta på vad som händer vid start under Fysisk kontroll.',
      'Starta i återställningsmiljön. Välj den mildaste åtgärden först. Reset this PC raderar program och filer.',
      'I WinRE: Uninstall Updates, den senaste kvalitetsuppdateringen. (Systemåterställning fungerar också.)'
    ],
    losning: [{ titta: 'pc.boot' }, { gor: 'winre.starta' }, { gor: 'winre.avinstallera' }],
    genomgang: {
      orsak: 'Kvalitetsuppdateringen KB5048685 gick inte att installera på Elins dator. Windows försökte backa och starta om, om och om igen.',
      lardom: 'När Windows inte startar finns återställningsmiljön (WinRE). Gå från mildast till kraftigast: Startup Repair, avinstallera senaste uppdateringen, Systemåterställning, och först allra sist Reset this PC. Elin var orolig att hon gjort fel, och det hjälper att säga att hon inte har det.',
      minnesregel: 'Boot loop efter uppdatering: WinRE, Uninstall latest quality update. Mildast först, Reset this PC sist.'
    }
  });

  A.push({
    id: 'dhcppool', nr: 4077, titel: 'Ingen forbindelse efter weekenden', niva: 4,
    omrade: 'Nätverk', aplus: 'Core 1, domän 2: Networking (DHCP scope, statiska adresser, APIPA)',
    pc: 'PC-METTE', kanal: 'Telefon från Köpenhamn',
    meddelande: 'Hej! Efter weekenden har min computer ingen forbindelse. Der står "Ukendt netværk". Lars siger, at to af de nye praktikanter har samme problem med deres bærbare. Er det noget med de nye overvågningskameraer, som blev sat op i fredags?',
    oversattning: 'Hej! Efter helgen har min dator ingen förbindelse. Det står "Okänt nätverk". Lars säger att två av de nya praktikanterna har samma problem med sina laptops. Är det något med de nya övervakningskamerorna som sattes upp i fredags?',
    fragor: [
      { id: 'fler', fraga: 'Vilka har problemet, och vilka fungerar?', svar: 'Kun mig og de to nye praktikanter. Alle andre virker, men de har heller ikke slukket deres computere i weekenden.', sv: 'Bara jag och de två nya praktikanterna. Alla andra fungerar, men de har inte stängt av sina datorer i helgen heller.', viktig: true },
      { id: 'andrat', fraga: 'Vad gjordes när kamerorna sattes upp?', svar: 'En konsulent satte dem op og "ryddede op i routeren", sagde han. Han gav kameraerne faste adresser.', sv: 'En konsult satte upp dem och "städade i routern", sa han. Han gav kamerorna fasta adresser.', viktig: true },
      { id: 'nar', fraga: 'När fungerade det senast?', svar: 'Fredag eftermiddag. Jeg slukkede computeren, da jeg gik hjem.', sv: 'Fredag eftermiddag. Jag stängde av datorn när jag gick hem.', viktig: true },
      { id: 'kabel', fraga: 'Sitter nätverkskabeln i?', svar: 'Ja, lampen blinker grønt.', sv: 'Ja, lampan blinkar grönt.' }
    ],
    forbered: function (v, pc) {
      v.router.dhcp.start = 100; v.router.dhcp.slut = 110; v.router.dhcp.leaseDagar = 8;
      // Kamerorna med fasta adresser, och nya prylar som tog de sista adresserna i poolen.
      ['ENTRE', 'LAGER', 'GARD', 'KORRIDOR'].forEach(function (n, i) {
        v.ovriga.push({ typ: 'kamera', namn: 'KAMERA-' + n, ip: '192.168.10.' + (150 + i), mac: '00-40-8C-1A-00-0' + i, pa: true, fast: true });
      });
      v.ovriga.push({ typ: 'tv', namn: 'TV-KONFERENS', ip: '192.168.10.100', mac: 'A8-23-FE-10-44-01', pa: true });
      v.ovriga.push({ typ: 'kaffe', namn: 'KAFFEMASKIN', ip: '192.168.10.104', mac: '70-B3-D5-00-12-04', pa: true });
      pc.nic.lease = null;
      SIM.dhcpFornya(v, pc);
    },
    teorier: [
      { id: 'pool', text: 'DHCP-poolen är full: konsulten gjorde den för liten när kamerorna fick fasta adresser', ratt: true },
      { id: 'kabel', text: 'Mettes nätverkskabel är trasig', varfor: 'Länklampan blinkar och ipconfig visar en adress (169.254...). Kabeln fungerar, det är adressen som saknas.' },
      { id: 'tjanst', text: 'Tjänsten DHCP Client har stannat på Mettes dator', varfor: 'Tjänsten körs, och två andra datorer har samma fel. Felet ligger hos den som DELAR UT adresserna.' },
      { id: 'konflikt', text: 'En kamera har samma IP-adress som Mettes dator', varfor: 'Då hade ipconfig visat (Duplicate). Mette har ingen riktig adress alls, hon har fått en APIPA-adress.' }
    ],
    bevis: ['kmd:ipconfig', 'verktyg:admin-router', 'kmd:sc', 'verktyg:tjanster', 'kmd:net start'],
    arLost: function (v, pc) { return SIM.natKonfig(pc).tillstand === 'ok' && kanSurfa(v, pc); },
    testSvar: { ja: 'Nu virker det! Og praktikanterne siger, at de også er på nettet. Tusind tak!', nej: 'Nej, der står stadig "Ukendt netværk".' },
    bedom: function (spel) {
      var d = spel.varld.router.dhcp;
      if (d.start <= 153 && d.slut >= 150) return [{ text: 'DHCP-poolen överlappar kamerornas fasta adresser (.150–.153). Fasta adresser ska ligga utanför poolen, annars kan DHCP dela ut dem och det blir IP-konflikt.', poang: 8 }];
      return [];
    },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Dokumentera vilka adresser som är fasta, och lägga dem utanför DHCP-poolen (till exempel pool .100–.149 och fasta från .150)', ratt: true },
        { text: 'Ge alla datorer fasta IP-adresser', varfor: 'Det blir mycket jobb och lätt fel (IP-konflikter). DHCP passar datorer, fasta adresser passar skrivare, servrar och kameror.' },
        { text: 'Starta om routern varje måndag', varfor: 'En omstart frigör inte adresser som används, och poolen är fortfarande för liten.' }
      ]
    },
    ledtradar: [
      '169.254.x.x betyder att ingen DHCP-server gav datorn en adress. Körs DHCP Client-tjänsten? Om den gör det: varför svarar inte routern? Titta i Admin under Routern.',
      'Poolen är 192.168.10.100–110, alltså 11 adresser, och alla är upptagna. Kamerorna har fasta adresser .150–.153.',
      'Ändra poolen till till exempel 100–149 i Admin, Routern (inte över kamerornas adresser). Kör sedan ipconfig /renew på Mettes dator.'
    ],
    losning: [{ k: 'ipconfig /all' }, { oppna: 'admin-router' },
      { gor: 'router.dhcpPool', arg: { start: '100', slut: '149', leaseDagar: '1' }, visa: 'Admin, Routern: ändra DHCP-poolen till 100–149 och lease-tiden till 1 dygn' },
      { k: 'ipconfig /renew' }, { k: 'ping www.google.com' }],
    genomgang: {
      orsak: 'Konsulten krympte DHCP-poolen till 11 adresser när kamerorna fick fasta adresser. Nya prylar tog de sista, och när Mettes dator ville ha en adress efter helgen fanns ingen kvar.',
      lardom: '169.254.x.x betyder alltid "ingen DHCP-server svarade". Att flera fick felet samtidigt, och bara de som startat om, pekade på det som delar ut adresser och inte på datorerna. En för liten pool (DHCP scope exhaustion) är ett klassiskt fel efter en ändring i nätet.',
      minnesregel: 'APIPA för flera = kolla DHCP-servern: körs den, och finns det lediga adresser i poolen (scope)?'
    }
  });

  // ==========================================================
  //  NIVÅ 5 – IT-ansvarig: säkerhetsincidenter
  // ==========================================================

  A.push({
    id: 'natfiske', nr: 5081, titel: 'Falsk faktura från VD:ns mejl', niva: 5,
    omrade: 'Säkerhet', aplus: 'Core 2, domän 2: Security (social engineering, phishing, MFA)',
    pc: 'PC-SARA', kanal: 'Besök hos VD',
    meddelande: 'Lars i Köpenhamn ringer och säger att han fått en faktura från mig på 84 000 kronor med nya bankuppgifter. Jag har inte skickat någon faktura! Och i morse fick jag ett mejl från "Microsoft" om att mitt lösenord skulle gå ut, så jag loggade in via länken. Vad händer?',
    fragor: [
      { id: 'lank', fraga: 'Vad hände när du klickade på länken?', svar: 'Det kom en inloggningssida som såg ut som Microsofts. Jag skrev mitt lösenord, och sedan hände ingenting. Jag tänkte inte mer på det.', viktig: true },
      { id: 'nar', fraga: 'När var det?', svar: 'Strax efter nio i morse.', viktig: true },
      { id: 'skickat', fraga: 'Ligger fakturan i din Skickat-mapp?', svar: 'Nej, och det är det som är så konstigt. Den syns ingenstans.', viktig: true },
      { id: 'andra', fraga: 'Har du gett lösenordet till någon annan?', svar: 'Nej! Bara till den där sidan.' },
      { id: 'varna', typ: 'atgard', fraga: 'Be Sara ringa Lars (inte mejla) och säga att fakturan är falsk och inte ska betalas',
        svar: 'Jag ringer honom direkt. Bra att vi inte mejlar, ifall någon fortfarande läser.' },
      { id: 'utbilda', typ: 'atgard', fraga: 'Gå igenom med Sara hur hon känner igen nätfiske framöver',
        svar: 'Så avsändaren var "micros0ft-support.example" med en nolla, och länken gick inte till Microsoft. Och Microsoft ber aldrig om lösenordet i ett mejl. Nästa gång rapporterar jag mejlet i stället för att klicka.' }
    ],
    forbered: function (v) {
      var k = v.katalog.anvandare.sara;
      k.stulet = { losenBytt: false, utloggad: false };
      k.regler = [
        { namn: 'Nyhetsbrev', beskrivning: 'Från nyheter@branschforbundet.example: flytta till mappen Nyhetsbrev' },
        { namn: '.', beskrivning: 'Alla meddelanden som innehåller "faktura" eller "betalning": vidarebefordra till invoice.dept@mailbox-secure.example, markera som läst, flytta till RSS-flöden', skadlig: true }
      ];
      k.inloggningar.push({ tid: '09:12', plats: 'Okänd plats (Lagos, Nigeria)', ip: '102.89.47.12', app: 'Webbläsare', misstankt: true });
      k.inloggningar.push({ tid: '09:31', plats: 'Okänd plats (Lagos, Nigeria)', ip: '102.89.47.12', app: 'Outlook Web', misstankt: true });
      v.inkorg = [
        { fran: 'Microsoft 365 <no-reply@micros0ft-support.example>', tid: '09:04', amne: 'Ditt lösenord går ut i dag', text: 'Klicka här för att behålla ditt nuvarande lösenord: http://login-micros0ft.example/oresund', misstankt: true },
        { fran: 'Karin Holm', tid: '08:40', amne: 'Budget december', text: 'Hej! Här är underlaget du bad om.' }
      ];
    },
    teorier: [
      { id: 'phish', text: 'Saras lösenord stals av en falsk inloggningssida, och någon annan använder nu hennes mejlkonto', ratt: true },
      { id: 'virus', text: 'Saras dator har fått ett virus som skickar mejl', varfor: 'Angriparen loggade in från Nigeria, inte från Saras dator. Det var lösenordet som stals, inte datorn som smittades.' },
      { id: 'lars', text: 'Lars dator är hackad', varfor: 'Fakturan kom från Saras konto. Inloggningsloggen och den dolda inkorgsregeln visar att det är hennes konto som är kapat.' },
      { id: 'server', text: 'Microsofts mejlservrar är hackade', varfor: 'Ingen annan på kontoret är drabbad. Det här gäller bara Saras konto.' }
    ],
    bevis: ['verktyg:admin-m365', 'surf:mejl', 'verktyg:admin-ad'],
    arLost: function (v) {
      var k = v.katalog.anvandare.sara;
      return k.stulet.losenBytt && k.stulet.utloggad && k.mfa && !k.regler.some(function (r) { return r.skadlig; });
    },
    testSvar: { ja: 'Jag har loggat in med det nya lösenordet och godkänt i appen. Och regeln är borta. Tack för att du tog det här på allvar.', nej: 'Är det verkligen säkert nu? Jag ser fortfarande konstiga saker.' },
    testSvarExtra: function (spel) {
      var k = spel.varld.katalog.anvandare.sara;
      if (!k.stulet.losenBytt || !k.stulet.utloggad) return 'Jag ser att någon fortfarande är inloggad på mitt konto, från Nigeria. Hur stänger vi ute dem?';
      if (k.regler.some(function (r) { return r.skadlig; })) return 'Mina mejl om fakturor försvinner fortfarande. Det är som om något flyttar dem.';
      if (!k.mfa) return 'Okej, men vad hindrar dem från att göra samma sak igen om jag klickar fel en gång till?';
      return null;
    },
    bedom: function (spel) {
      var ut = [];
      var forsta = spel.logg.filter(function (r) { return r.andrar; })[0];
      if (forsta && ['gor:ad.nyttLosen', 'gor:m365.loggaUt'].indexOf(forsta.tagg) === -1) {
        ut.push({ text: 'Stäng ute angriparen FÖRST: byt lösenord och logga ut alla sessioner innan du städar. Annars kan angriparen se vad du gör och lägga tillbaka regeln.', poang: 6 });
      }
      if (!spel.stallda.varna) ut.push({ text: 'Lars (och andra som fått fakturan) behöver varnas, helst per telefon.', poang: 4 });
      if (!spel.stallda.utbilda) ut.push({ text: 'Educate the end user: du gick aldrig igenom med Sara hur hon känner igen nätfiske.', poang: 5 });
      return ut;
    },
    forebygg: {
      fraga: 'Vad är den viktigaste åtgärden för hela företaget?',
      val: [
        { text: 'Utbilda alla i att känna igen nätfiske, slå på MFA för alla konton och blockera automatisk vidarebefordran till externa adresser', ratt: true },
        { text: 'Byta ut Saras dator', varfor: 'Datorn var inte smittad. Det var inloggningsuppgifterna som stals.' },
        { text: 'Byta e-postleverantör', varfor: 'Samma sak kan hända hos alla leverantörer. Skyddet är MFA och utbildning.' }
      ]
    },
    ledtradar: [
      'Sara har skrivit sitt lösenord på en falsk sida. Titta i Admin, Microsoft 365: inloggningar och inkorgsregler för sara.',
      'Någon loggade in från Nigeria kl. 09.12, och det finns en regel som heter "." som skickar vidare och gömmer mejl. Stäng ute angriparen först.',
      'I ordning: nytt lösenord, logga ut från alla enheter, ta bort regeln ".", slå på MFA. Sedan: be Sara ringa Lars och prata med henne om nätfiske (de gröna knapparna bland frågorna).'
    ],
    losning: [{ surfa: 'https://outlook.office365.com' }, { oppna: 'admin-m365' },
      { gor: 'ad.nyttLosen', arg: { konto: 'sara' }, visa: 'Admin: sätt nytt lösenord för sara' },
      { gor: 'm365.loggaUt', arg: { konto: 'sara' }, visa: 'Admin, Microsoft 365: logga ut sara från alla enheter' },
      { gor: 'm365.taBortRegel', arg: { konto: 'sara', regel: '.' }, visa: 'Admin, Microsoft 365: ta bort inkorgsregeln "."' },
      { gor: 'ad.mfa', arg: { konto: 'sara' }, visa: 'Admin: slå på MFA för sara' },
      { fraga: 'varna', visa: 'Be Sara ringa Lars och varna' }, { fraga: 'utbilda', visa: 'Prata med Sara om nätfiske' }],
    genomgang: {
      orsak: 'Sara loggade in på en falsk Microsoft-sida. Angriparen loggade in med hennes lösenord, skapade en dold inkorgsregel och skickade en falsk faktura till Lars (business email compromise).',
      lardom: 'Vid ett kapat konto är ordningen viktig: 1) stäng ute angriparen (nytt lösenord och logga ut alla sessioner), 2) städa (ta bort det angriparen skapat), 3) skydda (MFA), 4) varna dem som kan ha drabbats, 5) utbilda. Inloggningsloggen och inkorgsreglerna är de första ställena att titta på.',
      minnesregel: 'Kapat konto: Lock out (lösenord + sessioner), Clean up (regler), Protect (MFA), Warn, Educate.'
    }
  });

  A.push({
    id: 'ransomware', nr: 5082, titel: 'Filerna byter namn till .locked', niva: 5,
    omrade: 'Säkerhet', aplus: 'Core 2, domän 2: Security (malware, ransomware, incidenthantering)',
    pc: 'PC-OMAR', kanal: 'Telefon från lagret',
    meddelande: 'Mina filer på Z: byter namn till .locked, en efter en. Jag kan inte öppna något. Bakgrunden är röd och säger att vi ska betala Bitcoin. Jag har inte rört något sedan det började. Vad gör jag?',
    fragor: [
      { id: 'nar', fraga: 'När började det, och vad gjorde du precis innan?', svar: 'För fem minuter sedan. Jag öppnade en bilaga, "Fraktsedel.zip", i ett mejl som såg ut att komma från DHL.', viktig: true },
      { id: 'sprida', fraga: 'Gäller det bara dina filer, eller fler?', svar: 'Karin ringde precis och sa att hennes filer på Z: också har bytt namn.', viktig: true },
      { id: 'betala', fraga: 'Har du betalat något eller kontaktat dem?', svar: 'Nej. Jag har inte rört något.', viktig: true },
      { id: 'utbilda', typ: 'atgard', fraga: 'Gå igenom med Omar hur man känner igen farliga bilagor',
        svar: 'Zip-filer från okända avsändare öppnar jag inte. Jag ringer DHL eller kollar på deras sida i stället. Och om något konstigt händer ringer jag er direkt, som i dag.' }
    ],
    forbered: function (v, pc) {
      pc.skadeprogram = { namn: 'Ransom:Win32/LockFile.B', process: 'fraktsedel_viewer.exe', autostart: 'FraktsedelViewer', aktivt: true, krypterar: true, iAterstallning: false };
      pc.sakerhet.definitionerAktuella = false;
      pc.filer[hem(pc) + '\\Desktop\\LAS_MIG_FILERNA.txt'] = { text: 'ALLA DINA FILER ÄR KRYPTERADE.\nBetala 2 BTC till adressen nedan inom 48 timmar.\n(Det här är en låtsasfil i simulatorn.)\n' };
      v.server.krypterade = 120;
      SIM.skadeEffekter(pc);
    },
    teorier: [
      { id: 'ransom', text: 'Datorn har fått utpressningsprogram (ransomware) från bilagan, och det låser filer på servern', ratt: true },
      { id: 'disk', text: 'Servern håller på att gå sönder', varfor: 'Filerna byter namn till .locked och det finns ett krav på pengar. Det är ett angrepp, inte en trasig disk.' },
      { id: 'onedrive', text: 'Synkroniseringen med OneDrive har krånglat', varfor: 'Synkfel ger dubbletter eller konflikter, aldrig ett krav på Bitcoin.' },
      { id: 'behorighet', text: 'Omar har tappat behörigheten till Z:', varfor: 'Då hade det stått Access is denied. Nu finns filerna kvar men är låsta (krypterade).' }
    ],
    bevis: ['titta:pc.skrivbord', 'verktyg:aktivitet', 'verktyg:admin-server', 'kmd:tasklist', 'kmd:netstat'],
    arLost: function (v, pc) {
      return !pc.skadeprogram.aktivt && v.server.krypterade === 0 && SIM.kanNa(v, pc, v.server.ip).ok;
    },
    testSvar: { ja: 'Z: fungerar och filerna öppnas. Karin säger att hennes också är tillbaka. Snyggt.', nej: 'Nej, filerna är fortfarande låsta.' },
    testSvarExtra: function (spel) {
      var pc = spel.pc;
      if (pc.skadeprogram.aktivt) return 'Det låses fortfarande nya filer. Den röda bakgrunden är kvar.';
      if (spel.varld.server.krypterade) return 'Datorn ser ren ut nu, men filerna på Z: är fortfarande låsta.';
      if (!SIM.kanNa(spel.varld, pc, spel.varld.server.ip).ok) return 'Jag kommer inte åt Z: alls nu. Är jag fortfarande bortkopplad?';
      return null;
    },
    bedom: function (spel) {
      var ut = [];
      var isolera = ['gor:fysisk.natkabelUr', 'gor:nat.adapterAv', 'gor:dator.stangAv', 'kmd:netsh', 'kmd:shutdown'];
      var forsta = spel.logg.filter(function (r) { return r.andrar; })[0];
      if (forsta && isolera.indexOf(forsta.tagg) === -1) ut.push({ text: 'Isolera FÖRST. Varje sekund datorn satt kvar på nätet låste fler filer på servern.', poang: 10 });
      var extra = (spel.varld.server.krypteradeMax || 0) - 157;
      if (extra > 0) ut.push({ text: 'Ytterligare ' + extra + ' filer hann låsas på servern medan datorn var ansluten.', poang: Math.min(10, Math.ceil(extra / 37) * 2) });
      if (spel.logg.some(function (r) { return r.svar && r.svar.igen; })) ut.push({ text: 'Du återställde säkerhetskopian medan en smittad dator var ansluten, så filerna låstes igen.', poang: 4 });
      if (!spel.stallda.utbilda) ut.push({ text: 'Educate the end user: du gick aldrig igenom med Omar hur man känner igen farliga bilagor.', poang: 5 });
      return ut;
    },
    forebygg: {
      fraga: 'Vad skyddar företaget bäst mot nästa angrepp?',
      val: [
        { text: 'Säkerhetskopior som angriparen inte kommer åt (offline eller oföränderliga), filtrering av farliga bilagor och utbildning', ratt: true },
        { text: 'Betala lösensumman nästa gång, det går snabbare', varfor: 'Det finns ingen garanti att man får filerna, och det finansierar nästa angrepp. Säkerhetskopian löste det här.' },
        { text: 'Ta bort Z: från alla datorer', varfor: 'Alla behöver gemensamma filer. Skyddet är säkerhetskopior, filtrering och utbildning.' }
      ]
    },
    ledtradar: [
      'Det här är ett pågående angrepp. Vad är det ALLRA första man gör med en smittad dator, enligt de sju stegen?',
      'Isolera: dra ur nätverkskabeln direkt. Rensa sedan med uppdaterade definitioner (offline) och en fullständig sökning.',
      'Ordning: dra ur kabeln, uppdatera definitioner, fullständig sökning, återställ \\\\FIL01\\Gemensam från säkerhetskopian (Admin, Servern), sätt i kabeln, prata med Omar.'
    ],
    losning: [{ titta: 'pc.skrivbord' }, { gor: 'fysisk.natkabelUr', visa: 'Isolera: dra ur nätverkskabeln' },
      { gor: 'sakerhet.uppdatera' }, { gor: 'sakerhet.fullsok' },
      { gor: 'server.aterstall', visa: 'Admin, Servern: återställ från nattens säkerhetskopia' },
      { gor: 'fysisk.natkabelI' }, { fraga: 'utbilda', visa: 'Prata med Omar om farliga bilagor' }],
    genomgang: {
      orsak: 'Bilagan "Fraktsedel.zip" innehöll utpressningsprogram. Det började låsa (kryptera) filer, både på Omars dator och på servern via Z:.',
      lardom: 'Vid ransomware är tiden allt: isolera datorn direkt så att den slutar låsa filer på servern. Betala aldrig. Rensa, och återställ från säkerhetskopian först när ingen smittad dator är ansluten. Nattens säkerhetskopia räddade företaget.',
      minnesregel: 'Ransomware: Isolate first, never pay, clean, restore from backup, educate.'
    }
  });

  // ----------------------------------------------------------
  //  Två fel samtidigt: när det ena är lagat syns det andra.
  // ----------------------------------------------------------
  A.push({
    id: 'tvafel', nr: 5083, titel: 'Två guider för snabbare internet', niva: 5,
    omrade: 'Nätverk', aplus: 'Core 1, domän 2: Networking (DNS, proxy) och Core 2, domän 3: felsökning i flera steg',
    pc: 'PC-LUNCHRUM', kanal: 'Chatt',
    meddelande: 'Ingen webbsida fungerar på lunchrumsdatorn. I går följde jag två guider om hur man får snabbare internet. Jag har redan ångrat det ena, men det fungerar ändå inte. Kan du kolla?',
    fragor: [
      { id: 'andrat', fraga: 'Vad gick guiderna ut på, exakt?', svar: 'Den första: byt DNS-server till en "snabbare", så jag skrev in 192.168.10.250. Den andra: installera ett program som snabbar upp webbläsaren via något som hette proxy. Programmet avinstallerade jag i morse, det var det jag ångrade.', viktig: true },
      { id: 'nar', fraga: 'När fungerade det senast?', svar: 'I går förmiddag, innan jag började pilla.', viktig: true },
      { id: 'fler', fraga: 'Fungerar webben för andra?', svar: 'Ja, Anna i receptionen surfar som vanligt.', viktig: true },
      { id: 'fel', fraga: 'Vad står det i webbläsaren?', svar: 'Först stod det något om proxy. Men jag tror det har stått olika saker.' }
    ],
    forbered: function (v, pc) {
      pc.nic.dnsAuto = false; pc.nic.statisk.dns = ['192.168.10.250'];
      pc.proxy = { aktiv: true, adress: '127.0.0.1', port: '8888' };
    },
    teorier: [
      { id: 'tva', text: 'Två fel samtidigt: en DNS-server som inte finns OCH en kvarglömd proxy', ratt: true },
      { id: 'dns', text: 'Bara DNS-servern är fel', varfor: 'DNS var fel, men när den var lagad fungerade webben ändå inte. Ett fel kan dölja ett annat.' },
      { id: 'proxy', text: 'Bara proxyinställningen är fel', varfor: 'ping www.google.com fungerade inte heller, och ping bryr sig inte om proxy. Alltså fanns det ett fel till: DNS.' },
      { id: 'kabel', text: 'Nätverkskabeln sitter löst', varfor: 'ping 8.8.8.8 får svar, så datorn har kontakt med internet. Felen ligger högre upp.' }
    ],
    bevis: ['kmd:ipconfig', 'kmd:ping', 'kmd:nslookup', 'verktyg:natverk', 'kmd:netsh show', 'surf'],
    arLost: function (v, pc) { return kanSurfa(v, pc); },
    testSvar: { ja: 'Nu fungerar allt! Och det känns inte ens långsammare än förut.', nej: 'Nej, webben fungerar fortfarande inte.' },
    testSvarExtra: function (spel) {
      var pc = spel.pc;
      if (pc.proxy.aktiv && pc.nic.dnsAuto) return 'Det har ändrat sig! Nu står det ERR_PROXY_CONNECTION_FAILED i stället. Men webben fungerar fortfarande inte.';
      if (!pc.proxy.aktiv && !pc.nic.dnsAuto) return 'Nu står det DNS_PROBE_FINISHED_NXDOMAIN i stället. Så något hände, men webben fungerar inte.';
      return null;
    },
    forebygg: {
      fraga: 'Hur förhindrar du att lunchrumsdatorn ställs om igen?',
      val: [
        { text: 'Låt lunchrumsdatorn köras med ett standardkonto utan administratörsrätt, så att nätverksinställningar inte kan ändras', ratt: true },
        { text: 'Sätt upp en lapp: "Rör inte inställningarna"', varfor: 'En lapp hindrar ingen. Rättigheter (least privilege) gör det.' },
        { text: 'Byt till ett snabbare internetabonnemang', varfor: 'Internet var aldrig långsamt. Problemet var inställningarna.' }
      ]
    },
    ledtradar: [
      'Testa i lager: fungerar ping 8.8.8.8 (adress)? Fungerar ping www.google.com (namn)? Fungerar webbläsaren?',
      'Adressen fungerar, namnet inte: DNS. Men webbläsaren använder också en proxy. Viktor gjorde två ändringar, så räkna med två fel.',
      'Laga DNS (netsh interface ip set dns "Ethernet" dhcp), testa webben, och stäng sedan av proxyn i verktyget Nätverk.'
    ],
    losning: [{ k: 'ping 8.8.8.8' }, { k: 'ping www.google.com' }, { k: 'nslookup www.google.com' }, { k: 'ipconfig /all' },
      { k: 'netsh interface ip set dns "Ethernet" dhcp' }, { surfa: 'https://www.google.com' }, { oppna: 'natverk' },
      { gor: 'nat.sparaProxy', arg: { aktiv: false }, visa: 'Nätverk, Proxy: stäng av "Använd en proxyserver" och spara' }],
    genomgang: {
      orsak: 'Viktor hade gjort två ändringar: en DNS-server som inte finns (192.168.10.250) och en proxy (127.0.0.1:8888) som låg kvar efter programmet han avinstallerade.',
      lardom: 'När ett fel är lagat men det ändå inte fungerar: titta på felmeddelandet igen. Ändras det, har du kommit ett steg längre och hittat nästa fel. Testa efter varje ändring och fråga alltid vad användaren har ändrat, ALLT de har ändrat.',
      minnesregel: 'Ett fel kan dölja ett annat. Fixa ett, testa, läs felet igen.'
    }
  });

  // ----------------------------------------------------------
  //  Någon har slutat, men kontot lever (offboarding).
  // ----------------------------------------------------------
  A.push({
    id: 'slutat', nr: 5084, titel: 'Praktikanten har slutat, men kontot används', niva: 5,
    omrade: 'Säkerhet', aplus: 'Core 2, domän 2: Security (account management, least privilege, offboarding)',
    pc: 'PC-SARA', kanal: 'Mejl från VD:n',
    meddelande: 'Viktors praktik tog slut i fredag. I morse fick jag ett mejl från Microsoft om en ny inloggning på hans konto i natt, från ett ställe jag aldrig hört talas om. Han hade dessutom fått tillgång till HR-mappen för ett projekt. Se till att ingen kommer åt något med hans konto.',
    fragor: [
      { id: 'nar', fraga: 'När slutade Viktor, och har han lämnat tillbaka allt?', svar: 'I fredag. Datorn står kvar i lunchrummet, men han tog med sig sin privata mobil, där han hade jobbmejlen.', viktig: true },
      { id: 'behover', fraga: 'Behöver någon komma åt Viktors mejl eller filer framöver?', svar: 'Ja, jag vill gå igenom hans projektfiler nästa vecka. Så radera inget.', viktig: true },
      { id: 'hr', fraga: 'Varför hade Viktor tillgång till HR-mappen?', svar: 'Han hjälpte Elin att skanna in gamla personalakter. Det var klart för en månad sedan.', viktig: true },
      { id: 'vem', fraga: 'Vem mer vet om det här?', svar: 'Bara du och jag än så länge.' }
    ],
    forbered: function (v) {
      var k = v.katalog.anvandare.viktor;
      k.slutat = 'Slutade 2026-11-20';
      k.grupper.push('HR');
      k.sessionerAktiva = true;
      k.inloggningar = []; // Viktor har inte loggat in själv sedan han slutade
      k.inloggningar.push({ tid: '03:14', plats: 'Okänd plats (Bukarest, Rumänien)', ip: '185.220.101.4', app: 'Outlook Mobile', misstankt: true });
      v.katalog.dcLogg.push({ tid: '03:14', id: 4624, text: 'An account was successfully logged on. Account: viktor (via Microsoft 365)' });
    },
    teorier: [
      { id: 'offboarding', text: 'Viktors konto stängdes aldrig av när han slutade, och någon annan använder det', ratt: true },
      { id: 'falskt', text: 'Mejlet från Microsoft är falskt (nätfiske)', varfor: 'Inloggningsloggen i adminportalen visar inloggningen kl. 03:14. Den är på riktigt.' },
      { id: 'dator', text: 'Viktors gamla dator i lunchrummet är smittad', varfor: 'Inloggningen kom från en mobilapp på en annan plats, inte från datorn i lunchrummet.' },
      { id: 'allt', text: 'Hela företagets Microsoft 365 är hackat', varfor: 'Bara Viktors konto har konstiga inloggningar. Felet är ett konto som borde ha stängts.' }
    ],
    bevis: ['verktyg:admin-ad', 'verktyg:admin-m365', 'kmd:net user'],
    arLost: function (v) {
      var k = v.katalog.anvandare.viktor;
      return !k.aktiv && !k.sessionerAktiva;
    },
    grundorsak: function (v) { return v.katalog.anvandare.viktor.grupper.indexOf('HR') === -1; },
    grundorsakText: 'Viktors konto har fortfarande gruppen HR. Ta bort behörigheter som inte behövs (least privilege).',
    testSvar: { ja: 'Bra. Microsoft säger att inga nya inloggningar har lyckats. Och hans filer finns kvar till nästa vecka?', nej: 'Jag fick precis ett nytt larm. Någon är fortfarande inne på Viktors konto.' },
    testSvarExtra: function (spel) {
      var k = spel.varld.katalog.anvandare.viktor;
      if (k.aktiv && !k.sessionerAktiva) return 'Nu kom ett nytt larm: någon loggade in IGEN på Viktors konto. Kontot verkar fortfarande vara öppet.';
      if (!k.aktiv && k.sessionerAktiva) return 'Microsoft säger att det fortfarande finns en aktiv inloggning på en mobil.';
      return null;
    },
    bedom: function (spel) {
      var ut = [];
      var inakt = -1; var utlogg = -1;
      spel.logg.forEach(function (r, i) {
        if (r.tagg === 'gor:ad.inaktivera' && r.andrar && inakt < 0) inakt = i;
        if (r.tagg === 'gor:m365.loggaUt' && r.andrar && utlogg < 0) utlogg = i;
      });
      if (utlogg >= 0 && inakt >= 0 && utlogg < inakt) ut.push({ text: 'Inaktivera kontot FÖRST och logga sedan ut sessionerna. Annars kan angriparen logga in igen däremellan.', poang: 3 });
      return ut;
    },
    forebygg: {
      fraga: 'Hur undviker företaget det här nästa gång någon slutar?',
      val: [
        { text: 'En checklista för när någon slutar (offboarding): inaktivera kontot, logga ut sessioner, ta bort grupper och samla in utrustning samma dag', ratt: true },
        { text: 'Radera kontot direkt när någon slutar', varfor: 'Då försvinner mejl och filer som chefen behöver. Inaktivera först, radera senare.' },
        { text: 'Låt praktikanter dela ett gemensamt konto', varfor: 'Delade konton går inte att spåra. Man vet aldrig vem som gjorde vad.' }
      ]
    },
    ledtradar: [
      'Börja i fliken Admin. Titta på Viktors inloggningar i Microsoft 365 och på hans konto i Active Directory.',
      'Ordningen: stäng dörren först (inaktivera kontot), kasta sedan ut den som är inne (logga ut alla sessioner). Radera inget, Sara behöver filerna.',
      'Admin, Active Directory: välj viktor, Inaktivera kontot och ta bort gruppen HR. Admin, Microsoft 365: välj viktor och logga ut alla sessioner.'
    ],
    losning: [{ oppna: 'admin-m365' }, { oppna: 'admin-ad' },
      { gor: 'ad.inaktivera', arg: { konto: 'viktor' }, visa: 'Admin, Active Directory: inaktivera kontot viktor' },
      { gor: 'ad.taBortGrupp', arg: { konto: 'viktor', grupp: 'HR' }, visa: 'Admin, Active Directory: ta bort viktor ur gruppen HR' },
      { gor: 'm365.loggaUt', arg: { konto: 'viktor' }, visa: 'Admin, Microsoft 365: logga ut viktor från alla enheter' }],
    genomgang: {
      orsak: 'Ingen stängde Viktors konto när praktiken tog slut. Någon kom över hans inloggning (troligen via mobilen eller ett återanvänt lösenord) och loggade in i natt.',
      lardom: 'När någon slutar: inaktivera kontot (radera inte, mejl och filer behövs), logga ut alla sessioner, ta bort extra grupper och samla in utrustningen. Det heter offboarding, och det ska göras samma dag. Least privilege betyder också att tillfälliga behörigheter tas bort när jobbet är klart.',
      minnesregel: 'Offboarding: Disable, Revoke, Remove groups, Recover equipment. Delete later.'
    }
  });
})(window.SIM);
