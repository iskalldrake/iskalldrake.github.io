// ============================================================
//  arenden-ad.js  –  ärenden som löses i Active Directory
// ============================================================
//  De här åtta ärendena löser du i fliken "🗄 DC01", som visar
//  AD-labbet (projekt 31) i en ruta. Se ad-koppling.js för hur
//  de två projekten pratar med varandra.
//
//  Ett AD-ärende har samma delar som de andra ärendena
//  (se överst i arenden.js), med de här skillnaderna:
//
//    ad        id för AD-delen i 31-ad-labbet/js/servicedesk.js.
//              Där står vad som är trasigt (fore) och vad som
//              ska stämma när du är klar (krav).
//    person    vem som hör av sig. De här personerna finns i AD,
//              inte bland kontorets datorer i varld.js.
//    losning   facit. { adTitta: '...' } betyder "titta i AD",
//              { adGor: function (k, AD) {...} } gör en ändring i AD.
//              visa är texten som står i genomgången.
//
//  SIM.adArende(...) fyller i resten (arLost, bevis, avdrag).
//  Personerna med telefonnummer finns i AD (fliken Telephones).
// ============================================================

(function (SIM) {
  'use strict';

  var A = SIM.ARENDEN; // samma lista som de andra ärendena
  function L(a) { A.push(SIM.adArende(a)); }

  // Frågan om att kontrollera vem man pratar med. Den är "viktig"
  // i alla AD-ärenden: man ändrar aldrig ett konto innan man vet
  // att det är rätt person (social engineering).
  function verifiera(svar) {
    return { id: 'verifiera', fraga: 'Kontrollera vem du pratar med (ring tillbaka på numret i AD eller fråga chefen)', svar: svar, viktig: true };
  }

  // ==========================================================
  //  1. Utelåst, men kommer ihåg lösenordet
  // ==========================================================
  L({
    id: 'ad-last', nr: 2101, titel: 'Utelåst efter helgen', niva: 1, ad: 'sd-last',
    aplus: 'Core 2, domän 2: Security (account lockout, social engineering)',
    person: { namn: 'Fatima Ali', roll: 'Lagerarbetare', personlighet: 'rak', dator: 'PC-LAGER02' },
    kanal: 'Telefon från lagret',
    meddelande: 'Hej, Fatima på lagret. Jag kommer inte in på datorn. Det står "The referenced account is currently locked out and may not be logged on to". Jag har skrivit mitt lösenord flera gånger, jag vet att det är rätt.',
    fragor: [
      verifiera('Du ringer upp 0410-555 402, numret som står på Fatimas konto i AD. "Ja, det är jag, Fatima. Smart att ni kollar."'),
      { id: 'capslock', fraga: 'Lyste Caps Lock när du skrev lösenordet?', svar: 'Åh... ja. Det gjorde det. Jag tryckte på den när jag skrev en inventeringslista i fredags.', viktig: true },
      { id: 'kommerihag', fraga: 'Kommer du ihåg ditt lösenord?', svar: 'Ja, absolut. Det är samma som förra veckan.', viktig: true },
      { id: 'fler', fraga: 'Kommer andra på lagret in?', svar: 'Ja, Mikael sitter och jobbar bredvid mig.' }
    ],
    teorier: [
      { id: 'last', text: 'Kontot har låsts efter för många felaktiga lösenord (Caps Lock)', ratt: true },
      { id: 'utgatt', text: 'Lösenordet har gått ut', varfor: 'Då hade Windows sagt "Your password has expired" och bett henne byta. Nu står det "locked out".' },
      { id: 'inaktiverat', text: 'Kontot är inaktiverat (Disabled)', varfor: 'Ett inaktiverat konto ger "Your account has been disabled". Utelåst är något annat: det händer automatiskt och går över.' },
      { id: 'natet', text: 'Datorn har tappat kontakten med domänen', varfor: 'Mikael bredvid loggar in som vanligt, och meddelandet talar om just hennes konto.' }
    ],
    testSvar: { ja: 'Nu kom jag in! Och Caps Lock är avstängd. Tack!', nej: 'Nej, samma sak. "Locked out".' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Stänga av kontoutelåsningen för lagret', varfor: 'Utelåsningen skyddar mot någon som gissar lösenord. Den ska vara kvar.' },
        { text: 'Tipsa Fatima om att Windows visar en varning när Caps Lock är på, och att titta på lampan innan hon skriver lösenordet', ratt: true },
        { text: 'Ge Fatima ett lösenord som aldrig går ut', varfor: 'Det hade inte hjälpt. Problemet var Caps Lock, inte lösenordets ålder.' }
      ]
    },
    ledtradar: [
      '"Locked out" betyder att kontot har spärrats efter för många fel. Fatima vet sitt lösenord, så frågan är bara hur man låser upp.',
      'Fliken DC01: hitta Fatima i Öresund › Användare › Lager och öppna Properties (dubbelklicka).',
      'Fliken Account: bocka i "Unlock account" och tryck OK. Byt INTE lösenord. Be henne sedan testa.'
    ],
    losning: [
      { adTitta: 'Properties: Fatima Ali', visa: 'DC01, ADUC: öppna Properties på Fatima Ali och läs fliken Account' },
      { adGor: function (k, AD) { AD.lasUpp(k, 'u-fatima.ali'); }, visa: 'Bocka i "Unlock account" och tryck OK (eller Unlock-ADAccount fatima.ali)' }
    ],
    genomgang: {
      orsak: 'Caps Lock var på, så Fatima skrev fel lösenord fem gånger och kontot låstes av sig självt.',
      lardom: 'Låst och inaktiverat är olika saker. Ett konto låses automatiskt efter för många fel (Account lockout threshold) och ska bara låsas upp. Byt inte lösenord om användaren kommer ihåg sitt, då får hon bara ett nytt att lära sig. Och kontrollera alltid vem du pratar med innan du rör ett konto.',
      minnesregel: 'Locked = låst av sig självt, låses upp. Disabled = avstängt av en admin, aktiveras.'
    }
  });

  // ==========================================================
  //  2. Glömt lösenordet
  // ==========================================================
  L({
    id: 'ad-glomt', nr: 2102, titel: 'Har glömt lösenordet efter semestern', niva: 1, ad: 'sd-glomt',
    aplus: 'Core 2, domän 2: Security (password best practices)',
    person: { namn: 'Per Nyström', roll: 'Controller', personlighet: 'stressad', dator: 'PC-EK04' },
    kanal: 'Telefon (privat mobil)',
    meddelande: 'Hej, Per på ekonomi här. Jag har varit på semester i tre veckor och mitt lösenord är som bortblåst. Jag har provat allt jag kan komma på och nu är kontot låst. Månadsbokslutet ska vara klart till lunch! Kan du bara skicka ett nytt lösenord till min Gmail?',
    fragor: [
      verifiera('Per ringer från ett nummer du inte känner igen. Du ringer upp 0410-555 104 från AD, och Pers mobil kopplas vidare dit. "Ja, det är jag. Jag förstår att ni måste kolla."'),
      { id: 'minns', fraga: 'Kommer du ihåg något av lösenordet?', svar: 'Inte en bokstav. Det är helt borta.', viktig: true },
      { id: 'mejl', fraga: 'Varför Gmail och inte jobbmejlen?', svar: 'Jag kommer ju inte in i jobbmejlen utan lösenord... Okej, det låter dumt när jag säger det.' }
    ],
    teorier: [
      { id: 'glomt', text: 'Per har glömt lösenordet och har låst kontot genom att gissa', ratt: true },
      { id: 'utgatt', text: 'Lösenordet gick ut under semestern', varfor: 'Då hade Windows bett honom byta. Här har han glömt det och gissat tills kontot låstes.' },
      { id: 'hackad', text: 'Någon har hackat kontot och bytt lösenordet', varfor: 'Inget tyder på det. Han har själv provat många gånger, och det förklarar att kontot är låst.' },
      { id: 'datorn', text: 'Datorn har tappat kontakten med domänen', varfor: 'Han får ett tydligt meddelande om att KONTOT är låst. Datorn pratar med domänen.' }
    ],
    testSvar: { ja: 'Jag kom in, och fick välja ett eget lösenord direkt. Perfekt.', nej: 'Det går fortfarande inte. Står att kontot är låst.' },
    forebygg: {
      fraga: 'Hur lämnar du ut det tillfälliga lösenordet, och vad mer?',
      val: [
        { text: 'Mejla det till hans Gmail, som han bad om', varfor: 'Skicka aldrig lösenord till privata adresser eller i vanliga mejl. Ett tillfälligt lösenord ges muntligt eller via SMS till numret i AD.' },
        { text: 'Säga det muntligt i telefonen, låta "User must change password at next logon" vara ibockat, och tipsa om lösenordsåterställning på egen hand (self-service) framöver', ratt: true },
        { text: 'Ge honom ett lösenord som aldrig går ut, så slipper han glömma', varfor: 'Lösenord som aldrig går ut är en säkerhetsrisk, och det hjälper inte mot att glömma.' }
      ]
    },
    ledtradar: [
      'Per minns inget av lösenordet. Det räcker inte att låsa upp, han behöver ett nytt, tillfälligt lösenord.',
      'Fliken DC01: högerklicka på Per Nyström (OU Ekonomi) och välj Reset Password...',
      'Skriv t.ex. Tillfalligt-2611! två gånger, låt "User must change password at next logon" vara ibockat och bocka i "Unlock the user\'s account".'
    ],
    losning: [
      { adTitta: 'Properties: Per Nyström', visa: 'DC01, ADUC: öppna Properties på Per Nyström' },
      { adGor: function (k, AD) { AD.aterstallLosenord(k, 'u-per.nystrom', 'Tillfalligt-2611!', true, true); }, visa: 'Reset Password: tillfälligt lösenord, "User must change password at next logon" och "Unlock the user\'s account"' }
    ],
    genomgang: {
      orsak: 'Per hade glömt lösenordet under semestern och låst kontot när han gissade.',
      lardom: 'Ett tillfälligt lösenord ska användaren byta direkt (User must change password at next logon). Då vet bara Per sitt riktiga lösenord, och ingen kan säga att IT loggat in som han. Lämna ut det muntligt eller via SMS till numret i AD, aldrig till en privat mejl. Och verifiera alltid identiteten först: att be om lösenord till Gmail är precis vad en bedragare skulle göra.',
      minnesregel: 'Reset → Must change → Unlock. Tre rutor i samma dialog.'
    }
  });

  // ==========================================================
  //  3. Kontot har gått ut
  // ==========================================================
  L({
    id: 'ad-utgatt', nr: 2103, titel: 'Vikarien kommer inte in', niva: 2, ad: 'sd-utgatt',
    aplus: 'Core 2, domän 1: Operating Systems (Active Directory, account expiration)',
    person: { namn: 'Kalle Persson', roll: 'Lagerchef', personlighet: 'irriterad', dator: 'PC-LAGER01' },
    kanal: 'Telefon från lagret',
    meddelande: 'Kalle på lagret. Mikael Olsson kommer inte in på datorn i dag. Det står "Your account has expired". Han har jobbat här hela hösten! Vi förlängde hans vikariat till och med 30 juni nästa år, jag skickade papperen till HR förra veckan. Fixa det, vi har en leverans som ska tas emot.',
    fragor: [
      verifiera('Du ringer upp 0410-555 401, Kalles nummer i AD. Han svarar och bekräftar. Kalle står som Manager på Mikaels konto.'),
      { id: 'meddelande', fraga: 'Exakt vad står det på skärmen?', svar: '"Your account has expired. Please see your system administrator." Står ingenting om lösenord.', viktig: true },
      { id: 'datum', fraga: 'Till vilket datum är vikariatet förlängt?', svar: 'Till och med 30 juni 2027. Det står i papperen.', viktig: true },
      { id: 'losen', fraga: 'Kommer Mikael ihåg sitt lösenord?', svar: 'Ja, han säger att lösenordet inte är problemet.' }
    ],
    teorier: [
      { id: 'utgatt', text: 'Kontot har ett slutdatum (Account expires) som har passerats', ratt: true },
      { id: 'losen', text: 'Mikaels lösenord har gått ut', varfor: 'Ett utgånget LÖSENORD ger "Your password has expired" och man får byta. "Your ACCOUNT has expired" betyder att själva kontot har ett slutdatum.' },
      { id: 'last', text: 'Kontot är utelåst', varfor: 'Utelåst ger "locked out". Här står det "expired".' },
      { id: 'borttaget', text: 'Kontot har tagits bort', varfor: 'Ett borttaget konto hittas inte alls. Mikaels konto finns kvar i AD.' }
    ],
    testSvar: { ja: 'Han är inne. Bra, då tar vi leveransen.', nej: 'Nej, samma meddelande. "Expired".' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Sätta kontot till "Never expires" så slipper vi det här', varfor: 'Vikarier och konsulter ska ha slutdatum. Annars ligger kontot kvar och fungerar när personen har slutat.' },
        { text: 'Be HR skicka förlängningar till IT samma dag, och lägga in nya slutdatumet i ärendet', ratt: true },
        { text: 'Lägga Mikael i gruppen Domain Admins så att hans konto inte stängs av', varfor: 'Admingrupper har inget med slutdatum att göra, och det bryter mot least privilege.' }
      ]
    },
    ledtradar: [
      '"Account has expired" är inte samma sak som ett utgånget lösenord. Kontot har ett slutdatum.',
      'Fliken DC01: öppna Properties på Mikael Olsson (OU Lager), fliken Account. Titta längst ner på "Account expires".',
      'Välj "End of:" och datumet 2027-06-30. Uppdatera gärna Description också. Byt inte lösenord.'
    ],
    losning: [
      { adTitta: 'Properties: Mikael Olsson', visa: 'DC01, ADUC: öppna Properties på Mikael Olsson, fliken Account' },
      { adGor: function (k, AD) { AD.andra(k, 'u-mikael.olsson', { utgar: '2027-06-30', beskrivning: 'Vikarie. Avtal till och med 2027-06-30' }); }, visa: 'Account expires: End of 2027-06-30, och ny Description' }
    ],
    genomgang: {
      orsak: 'Mikaels konto hade slutdatum 20 november, och förlängningen hade inte kommit fram till IT.',
      lardom: 'Läs felmeddelandet noga: "account has expired" och "password has expired" låter lika men är helt olika fel. Konton för vikarier och konsulter ska ha ett slutdatum, så att de stängs av sig själva om ingen förlänger. Förläng till rätt datum, inte till "Never".',
      minnesregel: 'Account expired = kontots slutdatum. Password expired = lösenordets ålder.'
    }
  });

  // ==========================================================
  //  4. Fel grupp
  // ==========================================================
  L({
    id: 'ad-fel-grupp', nr: 2104, titel: 'Kommer inte åt säljarnas mapp', niva: 2, ad: 'sd-fel-grupp',
    aplus: 'Core 2, domän 2: Security (groups, permissions, least privilege)',
    person: { namn: 'Ali Hassan', roll: 'Säljare', personlighet: 'besserwisser', dator: 'LT-SALJ04' },
    kanal: 'Teams-meddelande',
    meddelande: 'Tja. Sedan i morse får jag "Access is denied" på \\\\FIL01\\Forsaljning. Jag har startat om laptopen två gånger, det är inte min dator. Däremot kan jag konstigt nog öppna lagrets mapp, vilket jag inte har något där att göra. Jag gissar på att servern är trasig.',
    fragor: [
      verifiera('Ali skriver från sitt eget Teams-konto, och du ringer upp 0410-555 204 för säkerhets skull. Det är Ali.'),
      { id: 'nar', fraga: 'När fungerade det senast?', svar: 'I går eftermiddag. Sedan var det någon ny på IT som "städade upp" i grupperna i går kväll, hörde jag.', viktig: true },
      { id: 'fler', fraga: 'Kommer de andra säljarna in?', svar: 'Ja, Lisa och Oskar jobbar i mappen just nu. Det är bara jag.', viktig: true },
      { id: 'omstart', fraga: 'Har du provat att starta om?', svar: 'Två gånger, sa jag ju. Det hjälper inte.' }
    ],
    teorier: [
      { id: 'grupp', text: 'Ali har hamnat i fel grupp (GG_Lager i stället för GG_Forsaljning)', ratt: true },
      { id: 'server', text: 'Filservern FIL01 är trasig', varfor: 'De andra säljarna jobbar i mappen just nu. Servern fungerar.' },
      { id: 'mapp', text: 'Någon har ändrat behörigheterna på mappen Forsaljning', varfor: 'Då hade alla säljare stängts ute. Det är bara Ali, och han kommer åt lagrets mapp. Det pekar på hans grupper.' },
      { id: 'laptop', text: 'Det är fel på Alis laptop', varfor: 'Han når servern och kommer in i Lager. Det är behörigheten som är fel, inte datorn.' }
    ],
    testSvar: { ja: 'Okej, nu är jag inne i Forsaljning igen. Och Lager är stängd. Så det var inte servern då.', nej: 'Nej. Fortfarande "Access is denied".' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Ge Ali Full Control direkt på mappen, så att det aldrig händer igen', varfor: 'Behörigheter ska ges via grupper (AGDLP), aldrig till en person. Full Control ger dessutom rätt att ändra behörigheterna.' },
        { text: 'Att ändringar i grupper görs via ärenden med chefens godkännande och skrivs i loggen, så att man kan se vad som ändrades', ratt: true },
        { text: 'Stänga av alla behörigheter på servern så att ingen kan göra fel', varfor: 'Då kan ingen jobba.' }
      ]
    },
    ledtradar: [
      'Bara Ali har problemet, och han kommer in där han inte ska. Jämför hans grupper med en annan säljares.',
      'Fliken DC01: Properties på Ali Hassan › Member Of. Jämför med Oskar Dahl.',
      'Lägg till Ali i GG_Forsaljning och ta bort honom ur GG_Lager. Påminn honom om att logga ut och in.'
    ],
    losning: [
      { adTitta: 'Properties: Ali Hassan', visa: 'DC01, ADUC: Properties på Ali Hassan › Member Of' },
      { adGor: function (k, AD) { AD.laggTillMedlem(k, 'g-forsaljning', 'u-ali.hassan'); }, visa: 'Member Of › Add... › GG_Forsaljning' },
      { adGor: function (k, AD) { AD.taBortMedlem(k, 'g-lager', 'u-ali.hassan'); }, visa: 'Markera GG_Lager › Remove' }
    ],
    genomgang: {
      orsak: 'När grupperna städades i går flyttades Ali av misstag från GG_Forsaljning till GG_Lager.',
      lardom: 'När EN person saknar åtkomst som kollegorna har, och har åtkomst de inte ska ha, är det nästan alltid personens grupper. Jämför Member Of med en kollega. Ändra aldrig mappen för en persons skull. Och kom ihåg att nya grupper märks först när användaren loggar in igen (grupperna läses in vid inloggningen).',
      minnesregel: 'A Good Dog Plays: Accounts i Global-grupper, Global i Domain Local, Domain Local får Permissions.'
    }
  });

  // ==========================================================
  //  5. Ny kollega
  // ==========================================================
  L({
    id: 'ad-ny', nr: 2105, titel: 'Ny innesäljare börjar i morgon', niva: 2, ad: 'sd-ny',
    aplus: 'Core 2, domän 1 och 2: user accounts, groups, least privilege (onboarding)',
    person: { namn: 'Maja Ek', roll: 'Säljchef', personlighet: 'pratglad', dator: 'LT-SALJ01' },
    kanal: 'Ärende i portalen',
    meddelande: 'Hej! Hanna Lindqvist börjar hos oss i morgon som innesäljare, så roligt! Kan ni fixa ett konto åt henne? Hon ska in i säljarnas mapp som alla andra, och jag är hennes chef. Användarnamn som vanligt, förnamn punkt efternamn.',
    fragor: [
      verifiera('Ärendet kommer från Majas inloggade konto i portalen, och Maja är säljchef. Du ringer ändå upp 0410-555 201 och hon bekräftar.'),
      { id: 'roll', fraga: 'Vilken titel och avdelning ska Hanna ha?', svar: 'Innesäljare, på Försäljning. Och jag är hennes chef.', viktig: true },
      { id: 'behorighet', fraga: 'Vad behöver hon komma åt?', svar: 'Samma som de andra säljarna: Forsaljning-mappen. Inget mer.', viktig: true },
      { id: 'dator', fraga: 'Har hon en dator?', svar: 'Ja, hon får Emmas gamla laptop. Den är redan med i domänen.' }
    ],
    teorier: [
      { id: 'konto', text: 'Hanna behöver ett nytt konto i OU:n Försäljning, med gruppen GG_Forsaljning', ratt: true },
      { id: 'dela', text: 'Hanna kan använda Emmas gamla konto', varfor: 'Konton delas aldrig. Varje person har ett eget, så att man vet vem som gjort vad (accountability).' },
      { id: 'mapp', text: 'Hanna ska få en egen rad med Modify på mappen Forsaljning', varfor: 'Behörigheter ges via grupper. Med GG_Forsaljning får hon samma åtkomst som alla andra säljare.' },
      { id: 'admin', text: 'Hanna ska bli lokal admin så att hon kan installera själv', varfor: 'Least privilege: en innesäljare behöver inte admin. Det ökar risken om hon klickar på något farligt.' }
    ],
    testSvar: { ja: 'Maja: "Hanna har loggat in och valt eget lösenord, och hon ser Forsaljning-mappen. Tack!"', nej: 'Maja: "Hanna kommer inte in, eller så saknas något. Kan du kolla igen?"' },
    forebygg: {
      fraga: 'Hur gör man det här enklare och säkrare nästa gång?',
      val: [
        { text: 'Ha ett mallkonto (inaktiverat) för säljare som man kopierar, och en checklista för nyanställning', ratt: true },
        { text: 'Ge alla nya Domain Admin första veckan så att inget saknas', varfor: 'Aldrig. Det bryter mot least privilege och är en stor säkerhetsrisk.' },
        { text: 'Låta alla nya dela ett gemensamt "nyanställd"-konto', varfor: 'Delade konton gör att ingen vet vem som gjort vad.' }
      ]
    },
    ledtradar: [
      'Markera OU:n Försäljning i ADUC och skapa en ny användare (New User i verktygsraden).',
      'Användarnamn hanna.lindqvist, ett tillfälligt lösenord och "User must change password at next logon".',
      'Properties: Organization (Title Innesäljare, Department Försäljning, Manager Maja Ek) och Member Of › GG_Forsaljning.'
    ],
    losning: [
      { adTitta: 'Properties: Lisa Sjöberg', visa: 'DC01, ADUC: titta på en annan säljare (t.ex. Lisa Sjöberg) och se vilka grupper hon har' },
      { adGor: function (k, AD) {
        var r = AD.skapaAnvandare(k, 'ou-forsaljning', { fornamn: 'Hanna', efternamn: 'Lindqvist', namn: 'Hanna Lindqvist', sam: 'hanna.lindqvist', losen: 'Tillfalligt-2611!', masteByta: true });
        AD.andra(k, r.id, { titel: 'Innesäljare', avdelning: 'Försäljning', chef: 'u-maja.ek' });
        AD.laggTillMedlem(k, 'g-forsaljning', r.id);
      }, visa: 'New User i OU:n Försäljning, sedan Organization och Member Of › GG_Forsaljning' }
    ],
    genomgang: {
      orsak: 'Hanna är ny och hade inget konto än.',
      lardom: 'Ett nytt konto ska vara rätt från början: rätt OU (då får hon rätt grupprinciper), rätt namn enligt företagets regel, rätt grupp och ett tillfälligt lösenord som hon byter själv. Behörigheten till mappen kommer via GG_Forsaljning, ingen behöver röra mappen. Det kallas onboarding och görs ofta från en checklista.',
      minnesregel: 'Onboarding: OU, Namn, Grupp, Tillfälligt lösenord. Least privilege från dag ett.'
    }
  });

  // ==========================================================
  //  6. Kan öppna men inte spara
  // ==========================================================
  L({
    id: 'ad-spara', nr: 2106, titel: 'Kan öppna kampanjen men inte spara', niva: 3, ad: 'sd-spara',
    aplus: 'Core 2, domän 2: Security (NTFS permissions, groups)',
    person: { namn: 'Lisa Sjöberg', roll: 'Säljare', personlighet: 'orolig', dator: 'LT-SALJ03' },
    kanal: 'Telefon',
    meddelande: 'Hej, det är Lisa på försäljning. Jag kan öppna "Kampanj vår 2027" i \\\\FIL01\\Marknad, men när jag sparar står det "You need permission to perform this action". Har jag gjort något fel? Jag har inte rört några inställningar, lovar!',
    fragor: [
      verifiera('Du ringer upp 0410-555 203 från AD. Det är Lisa.'),
      { id: 'fler', fraga: 'Har de andra säljarna samma problem?', svar: 'Ja, Oskar sa samma sak i morse. Vi kan läsa men inte spara.', viktig: true },
      { id: 'nar', fraga: 'När kunde ni spara senast?', svar: 'I fredags. Det var någon från IT som skulle "rensa i marknadsgrupperna" i helgen, tror jag.', viktig: true },
      { id: 'andra', fraga: 'Kan du spara i Forsaljning-mappen?', svar: 'Ja, där går det bra.' }
    ],
    teorier: [
      { id: 'dlgrupp', text: 'Säljarnas grupp ligger i läsgruppen DL_Marknad_Las i stället för DL_Marknad_Andra', ratt: true },
      { id: 'lisa', text: 'Lisa har gjort fel när hon sparar', varfor: 'Alla säljare har samma problem, och hon får ett behörighetsfel. Skyll aldrig på användaren.' },
      { id: 'full', text: 'Disken på FIL01 är full', varfor: 'Då hade felet sagt att det inte finns plats, och hon hade inte kunnat spara i Forsaljning heller.' },
      { id: 'share', text: 'Delningsbehörigheten (Share) har ändrats till Read', varfor: 'Möjligt i ett annat fall, men Effective Access visar att det är NTFS via grupperna som bara ger Read. Det var grupperna som "rensades".' }
    ],
    testSvar: { ja: 'Det gick att spara! Skönt, jag trodde verkligen att det var jag.', nej: 'Nej, det står fortfarande att jag inte har behörighet.' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Ge Everyone Modify på Marknad, så blir det aldrig fel igen', varfor: 'Då kan alla på företaget ändra och radera kampanjerna. Least privilege.' },
        { text: 'Dokumentera vilken grupp som ger vilken behörighet (t.ex. i gruppens Description) och testa med Effective Access efter ändringar', ratt: true },
        { text: 'Ge varje säljare en egen rad på mappen', varfor: 'Behörigheter per person blir snabbt omöjliga att hålla ordning på. Använd grupper.' }
      ]
    },
    ledtradar: [
      'Hela säljavdelningen kan läsa men inte skriva. Vilka grupper har behörighet på Marknad, och vad får de göra?',
      'Fliken DC01, File Explorer: Properties på Marknad › Security › Advanced › Effective Access för Lisa. Titta sedan på grupperna DL_Marknad_Andra och DL_Marknad_Las i ADUC (Members).',
      'Ta bort GG_Forsaljning ur DL_Marknad_Las och lägg till den i DL_Marknad_Andra. Rör inte NTFS-raderna.'
    ],
    losning: [
      { adTitta: 'Effective Access: Lisa Sjöberg på Marknad', visa: 'DC01, File Explorer: Marknad › Security › Advanced › Effective Access för Lisa' },
      { adGor: function (k, AD) { AD.taBortMedlem(k, 'g-dl-marknad-las', 'g-forsaljning'); }, visa: 'ADUC: ta bort GG_Forsaljning ur DL_Marknad_Las' },
      { adGor: function (k, AD) { AD.laggTillMedlem(k, 'g-dl-marknad', 'g-forsaljning'); }, visa: 'ADUC: lägg till GG_Forsaljning i DL_Marknad_Andra' }
    ],
    genomgang: {
      orsak: 'När marknadsgrupperna rensades hamnade GG_Forsaljning i läsgruppen DL_Marknad_Las i stället för i ändragruppen DL_Marknad_Andra.',
      lardom: 'Med AGDLP sitter behörigheten på Domain Local-gruppen (DL_), och personerna ligger i Global-gruppen (GG_). Felet satt i vilken DL-grupp GG_Forsaljning var med i. Effective Access visar vad en person verkligen får göra, och varifrån. Rätta det i grupperna, inte genom att lägga till personer på mappen.',
      minnesregel: 'A Good Dog Plays: Accounts › Global › Domain local › Permissions.'
    }
  });

  // ==========================================================
  //  7. Datorn litar inte på domänen
  // ==========================================================
  L({
    id: 'ad-trust', nr: 2107, titel: '"The trust relationship ... failed"', niva: 3, ad: 'sd-trust',
    aplus: 'Core 2, domän 1: joining a domain, troubleshooting logon',
    person: { namn: 'Linnea Berggren', roll: 'Lagerarbetare', personlighet: 'nyfiken', dator: 'PC-LAGER01' },
    kanal: 'Besök på IT',
    meddelande: 'Hej! PC-LAGER01 vid packbordet säger "The trust relationship between this workstation and the primary domain failed" när vi försöker logga in. IT återställde den från en gammal säkerhetskopia i går efter att disken krånglat. Ingen av oss kommer in. Vad betyder ens "trust relationship"?',
    fragor: [
      verifiera('Linnea står framför dig med sitt passerkort, och hon står i AD som lagerarbetare. Det är hon.'),
      { id: 'alla', fraga: 'Gäller det alla som loggar in på PC-LAGER01?', svar: 'Ja, jag, Kalle och Mikael. Men på PC-LAGER02 kommer jag in som vanligt.', viktig: true },
      { id: 'backup', fraga: 'Hur gammal var säkerhetskopian som datorn återställdes från?', svar: 'Ett par månader, tror jag. Från i somras.', viktig: true },
      { id: 'losen', fraga: 'Vet du ditt lösenord?', svar: 'Ja, det fungerar ju på den andra datorn.' }
    ],
    teorier: [
      { id: 'trust', text: 'Datorns eget lösenord mot domänen stämmer inte efter återställningen', ratt: true },
      { id: 'konto', text: 'Linneas konto är låst', varfor: 'Hon loggar in på PC-LAGER02 utan problem, och felet gäller alla på PC-LAGER01. Det är datorn.' },
      { id: 'kabel', text: 'Datorn har tappat nätverket', varfor: 'Då hade felet sagt att ingen domänkontrollant finns. "Trust relationship failed" betyder att DC01 svarar men inte litar på datorn.' },
      { id: 'windows', text: 'Windows måste installeras om', varfor: 'Onödigt. Det räcker att återställa datorkontot och gå med i domänen igen.' }
    ],
    testSvar: { ja: 'Linnea: "Nu kom jag in på PC-LAGER01! Så datorn har ett eget lösenord? Det visste jag inte."', nej: 'Linnea: "Samma fel fortfarande, trust relationship."' },
    forebygg: {
      fraga: 'Hur minskar du risken att det händer igen?',
      val: [
        { text: 'Inte återställa datorer från säkerhetskopior äldre än ungefär 30 dagar, och ha ett lokalt adminkonto (helst med LAPS) på varje dator', ratt: true },
        { text: 'Ta ut alla datorer ur domänen så att det aldrig händer', varfor: 'Då förlorar man grupprinciper, central inloggning och allt annat AD ger.' },
        { text: 'Ta bort datorkontot i AD varje gång', varfor: 'Då förlorar datorn sin OU och sina grupper. Reset Account behåller dem.' }
      ]
    },
    ledtradar: [
      'Felet gäller DATORN, inte en person. Även datorer har ett konto i AD, med ett eget lösenord som byts var 30:e dag.',
      'Fliken DC01: hitta PC-LAGER01 i Öresund › Datorer › Stationära.',
      'Högerklicka på PC-LAGER01 och välj Reset Account. Ta inte bort datorn. Sedan går datorn med i domänen igen.'
    ],
    losning: [
      { adTitta: 'Properties: PC-LAGER01', visa: 'DC01, ADUC: hitta PC-LAGER01 i Datorer › Stationära' },
      { adGor: function (k, AD) { AD.aterstallDator(k, 'd-pc-lager01'); }, visa: 'Högerklick › Reset Account, svara Yes. Därefter rejoin på datorn (eller Test-ComputerSecureChannel -Repair)' }
    ],
    genomgang: {
      orsak: 'Säkerhetskopian var från i somras, så datorn hade ett gammalt lösenord mot domänen. DC01 litade därför inte på den.',
      lardom: 'Varje dator i domänen har ett eget konto och lösenord som byts automatiskt. Återställs en dator från en gammal säkerhetskopia stämmer lösenordet inte längre. Reset Account i AD nollställer datorkontot utan att man tappar OU och grupper. Sedan går datorn med i domänen igen (rejoin). Därför ska man alltid ha ett lokalt adminkonto på datorerna.',
      minnesregel: 'Trust failed = datorns lösenord. Reset Account, sedan rejoin. Ta aldrig bort kontot.'
    }
  });

  // ==========================================================
  //  8. Säkerhetsincident: någon använder ett gammalt konto
  // ==========================================================
  L({
    id: 'ad-intrang', nr: 2108, titel: 'Inloggning från någon som har slutat', niva: 4, ad: 'sd-intrang',
    aplus: 'Core 2, domän 2 och 4: Security (offboarding, incident response)',
    person: { namn: 'Jonas Falk', roll: 'IT-chef', personlighet: 'noggrann', dator: 'LT-IT01' },
    kanal: 'Larm från övervakningen',
    meddelande: 'Bra att du är här. Övervakningen larmar: Oskar Dahls konto loggade in via VPN kl 02.14 i natt, från en IP-adress i utlandet. Oskar slutade hos oss 31 oktober. Någon glömde avslutet. Stäng det här nu, men så att vi kan utreda efteråt.',
    fragor: [
      verifiera('Jonas är din chef och står bredvid dig. Larmet syns också i övervakningen. Det behövs ingen återuppringning.'),
      { id: 'slutat', fraga: 'Är det säkert att Oskar har slutat, och när?', svar: 'Ja. Sista dagen var 31 oktober, det står i HR-systemet och i hans Description i AD.', viktig: true },
      { id: 'utreda', fraga: 'Ska kontot finnas kvar för utredningen?', svar: 'Ja. Radera ingenting, vi behöver loggarna och vad kontot kommit åt.', viktig: true },
      { id: 'oskar', fraga: 'Kan Oskar själv ha loggat in?', svar: 'Jag har ringt honom. Han säger att han inte har rört något sedan han slutade, och han är i Malmö.' }
    ],
    teorier: [
      { id: 'avslut', text: 'Kontot stängdes aldrig när Oskar slutade, och någon har kommit över hans lösenord', ratt: true },
      { id: 'fel', text: 'Övervakningen har fel, ingen har loggat in', varfor: 'LastLogonDate på kontot är i dag. Någon har loggat in.' },
      { id: 'oskar', text: 'Oskar jobbar fortfarande här i hemlighet', varfor: 'HR och Jonas säger att han har slutat, och han säger själv att han inte loggat in.' },
      { id: 'vpn', text: 'VPN-servern är trasig', varfor: 'VPN:en gjorde det den skulle: släppte in ett konto med rätt lösenord. Felet är att kontot var aktivt.' }
    ],
    testSvar: { ja: 'Jonas: "Kontot är stängt och flyttat, och övervakningen visar att inloggningen nekas. Bra jobbat. Nu går vi igenom vad kontot kom åt."', nej: 'Jonas: "Kontot fungerar fortfarande. Det måste stängas nu."' },
    forebygg: {
      fraga: 'Hur förhindrar du att det händer igen?',
      val: [
        { text: 'Ta bort konton direkt samma dag som någon slutar', varfor: 'Ett raderat konto försvinner med sitt SID, och spåren för en utredning försvinner. Inaktivera först, radera efter t.ex. 90 dagar.' },
        { text: 'En avslutsrutin där HR meddelar IT innan sista dagen, och en månatlig kontroll av konton som inte använts (Search-ADAccount -AccountInactive)', ratt: true },
        { text: 'Byta lösenord på alla konton i företaget varje vecka', varfor: 'Det skapar mycket besvär och löser inte grundproblemet: att avslutet glömdes.' }
      ]
    },
    ledtradar: [
      'Stoppa först, utred sedan. Kontot ska stängas, men inte raderas.',
      'Fliken DC01: Oskar Dahl i OU:n Försäljning. Disable Account och Reset Password (så att det läckta lösenordet slutar fungera).',
      'Flytta kontot till OU:n Slutat (Move...) och ta bort det ur GG_Forsaljning (Member Of › Remove).'
    ],
    losning: [
      { adTitta: 'Properties: Oskar Dahl', visa: 'DC01, ADUC: Properties på Oskar Dahl (Description och senaste inloggning)' },
      { adGor: function (k, AD) { AD.satAktiverad(k, 'u-oskar.dahl', false); }, visa: 'Högerklick › Disable Account' },
      { adGor: function (k, AD) { AD.aterstallLosenord(k, 'u-oskar.dahl', 'Tillfalligt-2611!', false, false); }, visa: 'Reset Password med ett nytt, långt lösenord' },
      { adGor: function (k, AD) {
        AD.flytta(k, 'u-oskar.dahl', 'ou-slutat');
        AD.medlemAv(k, 'u-oskar.dahl').forEach(function (g) { if (g !== 'g-domainusers') AD.taBortMedlem(k, g, 'u-oskar.dahl'); });
      }, visa: 'Move... till Slutat, och ta bort grupperna under Member Of' }
    ],
    genomgang: {
      orsak: 'Ingen stängde Oskars konto när han slutade, och någon kom över hans lösenord och loggade in via VPN i natt.',
      lardom: 'Vid en incident: stoppa skadan först (inaktivera och byt lösenord), men förstör inga spår (radera inte). Flytta kontot till Slutat och ta bort grupperna, så att det inte når något ens om det skulle aktiveras igen. Den riktiga lösningen är en avslutsrutin, så att konton stängs samma dag som någon slutar.',
      minnesregel: 'Disable, Reset, Move, Remove groups. Delete först efter utredningen.'
    }
  });
})(window.SIM);
