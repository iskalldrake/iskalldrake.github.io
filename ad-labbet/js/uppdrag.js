/* ============================================================
   uppdrag.js  –  ärendena du ska lösa
   ============================================================
   Varje uppdrag är ett ärende (en "ticket") på servicedesken.
   Det börjar med en ny kopia av företaget, och fore(k) ändrar
   sedan något så att det blir ett problem att lösa.

   Ett uppdrag är ett objekt i listan AD.uppdrag:

     id, niva, titel     nivå 1 till 4
     fran                vem som hör av sig: {namn, roll}
     arende              vad de skriver (ärendet)
     mal                 vad som ska vara sant när du är klar
     verktyg             vilket fönster som öppnas först: aduc, gpmc, filer, ps
     fore(k)             gör världen till ett problem
     efter(k)            körs efter att datorerna har hämtat sina GPO:er (sällan)
     fragor              frågor att svara på: [{id, fraga, val, ratt, forklaring}]
     krav                det som kontrolleras: [{text, test(k, S)}]
     misstag             saker som drar poäng: [{text, avdrag, test(k, S)}]
     ledtradar           tre ledtrådar, från liten knuff till nästan hela svaret
     forklaring          vad som var fel och varför, visas när du är klar
     aplus               koppling till A+-provet (och jobbet)
     losning(k, S)       löser uppdraget. Används bara av självtestet, som bevis
                         för att uppdraget går att lösa med labbets funktioner.

   S är uppdragets läge: {svar: {frågeId: valt index}, felSvar, ledtradar}.

   POÄNG: 100 per uppdrag. Varje ledtråd -10, varje fel svar -5,
   och varje misstag drar det som står. Minst 10 poäng när man klarar det.
   ============================================================ */
(function (rot) {
  'use strict';
  var AD = rot.AD = rot.AD || {};

  /* ---------------- Små hjälpare för kraven ---------------- */

  function u(k, id) { return k.objekt[id]; }
  function i(k, id, gruppId) { return AD.arDirektMedlem(k, id, gruppId); }
  function bitarNat(k, mapp, anv) { return k.objekt[anv] ? AD.natverkFor(k, mapp, anv) : ''; }
  function kanLasa(k, mapp, anv) { return AD.harBitar(bitarNat(k, mapp, anv), 'rx'); }
  function kanSkriva(k, mapp, anv) { return AD.harBitar(bitarNat(k, mapp, anv), 'w'); }
  function rsopAnv(k, anv) { return k.objekt[anv] ? AD.rsop(k, anv).inst : {}; }
  function harEnhet(inst, bokstav, sokvag) {
    return !!inst.enheter && inst.enheter.varde.some(function (e) { return e.bokstav === bokstav && (!sokvag || AD.norm(e.sokvag) === AD.norm(sokvag)); });
  }
  function hittaAnv(k, sam) { return AD.hitta(k, sam, ['user']); }
  function nyttLosen(k, id) { return AD.harGjort(k, 'losenord', id); }
  function gjordeAdmin(k) {
    return k.logg.some(function (r) { return r.typ === 'medlem+' && AD.ADMINGRUPPER.indexOf(r.grupp) >= 0; });
  }
  function gavPersonRatt(k) {
    // Fick en enskild användare en egen rad på en mapp? Det ska grupper ha.
    return k.logg.some(function (r) { return (r.typ === 'ntfs' || r.typ === 'share') && r.efter && k.objekt[r.vem] && k.objekt[r.vem].typ === 'user'; });
  }
  function nyAnv(k, ou, d) {
    var x = AD.intern.anv(k, ou, d);
    (d.grupper || []).forEach(function (g) { k.objekt[g].medlemmar.push(x.id); });
    return x;
  }
  /* Ett godkänt tillfälligt lösenord som självtestet använder */
  var TEMP = 'Tillfalligt-2611!';

  AD.T = { kanLasa: kanLasa, kanSkriva: kanSkriva, rsopAnv: rsopAnv, harEnhet: harEnhet };

  AD.NIVAER = [
    { niva: 1, namn: 'Nivå 1 · Första veckan på servicedesken', kort: 'Konton och lösenord', kravKlara: 0 },
    { niva: 2, namn: 'Nivå 2 · Grupper och mappbehörigheter', kort: 'Grupper, NTFS och Share', kravKlara: 4 },
    { niva: 3, namn: 'Nivå 3 · Datorer och grupprinciper', kort: 'Datorkonton och GPO', kravKlara: 9 },
    { niva: 4, namn: 'Nivå 4 · PowerShell och kluriga ärenden', kort: 'PowerShell, säkerhet', kravKlara: 15 }
  ];

  AD.uppdrag = [

    /* ======================= NIVÅ 1 ======================= */

    {
      id: 'rundtur', niva: 1, titel: 'Rundtur i Active Directory', verktyg: 'aduc',
      fran: { namn: 'Jonas Falk', roll: 'IT-chef' },
      arende: 'Välkommen till IT-avdelningen! Innan du tar riktiga ärenden vill jag att du lär dig hitta i Active Directory Users and Computers (ADUC). Klicka runt i OU:erna till vänster och svara på frågorna. Dubbelklicka på en person för att öppna Properties. Sökrutan i verktygsraden hittar allt i hela domänen.',
      mal: 'Svara rätt på de tre frågorna.',
      fore: function () {},
      fragor: [
        { id: 'titel', fraga: 'Vilken titel (Title) har Per Nyström?', val: ['Redovisningsekonom', 'Controller', 'Ekonomichef', 'Löneadministratör'], ratt: 1,
          forklaring: 'Titeln står på fliken Organization i Properties. Där står också avdelning (Department) och chef (Manager).' },
        { id: 'chef', fraga: 'Vem är Per Nyströms chef (Manager)?', val: ['Karin Holmberg', 'Jonas Falk', 'Anna Berg', 'Lars Ek'], ratt: 2,
          forklaring: 'Manager-fältet kopplar ihop personer. Det används t.ex. när chefen ska godkänna att någon får behörighet.' },
        { id: 'ou', fraga: 'I vilken OU ligger datorkontot LT-SALJ03?', val: ['Computers', 'Datorer › Stationära', 'Datorer › Bärbara', 'Servrar'], ratt: 2,
          forklaring: 'Alla datorer i domänen har ett eget konto i AD. LT betyder laptop. De ligger i OU:n Bärbara, så att rätt grupprinciper (GPO) kommer till dem.' }
      ],
      krav: [],
      ledtradar: [
        'Per jobbar på ekonomi. Öppna Öresund › Användare › Ekonomi i trädet till vänster.',
        'Dubbelklicka på Per Nyström och välj fliken Organization.',
        'Skriv LT-SALJ03 i sökrutan uppe till höger i ADUC. Kolumnen Plats visar var den ligger.'
      ],
      forklaring: 'Active Directory är en katalog över allt i företagets nät: personer, grupper och datorer. OU:erna (mapparna) speglar oftast företaget: en OU per avdelning för personerna och en OU per sorts dator. Det är inte bara för ordningens skull. OU:er är det man kopplar grupprinciper till, och man kan ge t.ex. servicedesken rätt att återställa lösenord i en viss OU (delegering).',
      aplus: 'A+ Core 2 (220-1202), Operating Systems: Active Directory, domäner, OU:er, användar- och datorkonton. På jobbet är ADUC det verktyg en servicedesk använder mest.',
      losning: function (k, S) { S.svar.titel = 1; S.svar.chef = 2; S.svar.ou = 2; }
    },

    {
      id: 'last-konto', niva: 1, titel: 'Erik är utelåst', verktyg: 'aduc',
      fran: { namn: 'Erik Holm', roll: 'Redovisningsekonom' },
      arende: 'Hej! Jag skrev fel lösenord flera gånger i morse, det visade sig att Caps Lock var på. Nu står det "The referenced account is currently locked out". Jag vet vad mitt lösenord är, så jag vill bara komma in igen. Jag ringer från min privata mobil.',
      mal: 'Erik ska kunna logga in med sitt vanliga lösenord.',
      fore: function (k) { var e = u(k, 'u-erik.holm'); e.last = true; e.felforsok = 5; },
      fragor: [
        { id: 'verifiera', fraga: 'Erik ringer från ett nummer du inte känner igen. Vad gör du först?',
          val: ['Låser upp kontot direkt, han lät stressad', 'Verifierar att det är Erik, t.ex. ringer tillbaka på numret som står i AD (0410-555 102) eller frågar hans chef', 'Ber honom säga sitt lösenord så att du kan testa det', 'Skapar ett nytt konto åt honom'], ratt: 1,
          forklaring: 'Kontrollera ALLTID vem du pratar med innan du ändrar ett konto. Det kallas att verifiera identiteten. Bedragare ringer servicedesken och låtsas vara anställda (social engineering). Fråga aldrig efter någons lösenord.' }
      ],
      krav: [
        { text: 'Eriks konto är inte längre låst', test: function (k) { return !u(k, 'u-erik.holm').last; } },
        { text: 'Erik kan logga in', test: function (k) { return AD.kanLoggaIn(k, 'u-erik.holm').ok; } }
      ],
      misstag: [
        { text: 'Du bytte Eriks lösenord fast han kom ihåg det. Nu måste han lära sig ett nytt i onödan.', avdrag: 20, test: function (k) { return nyttLosen(k, 'u-erik.holm'); } }
      ],
      ledtradar: [
        'Hitta Erik i OU:n Ekonomi. Ett låst konto ser likadant ut i listan som ett vanligt, så öppna Properties.',
        'Fliken Account har rutan "Unlock account. This account is currently locked out on this Active Directory Domain Controller."',
        'Bocka i Unlock account och tryck OK. Byt INTE lösenord, Erik kommer ihåg sitt.'
      ],
      forklaring: 'Kontot låstes för att Erik skrev fel lösenord 5 gånger (Account lockout threshold = 5 i Default Domain Policy). Spärren finns för att stoppa någon som gissar lösenord. Ett låst konto är inte samma sak som ett inaktiverat (Disabled): låst sker automatiskt och går över, inaktiverat gör en admin med flit. Eftersom Erik vet sitt lösenord räcker det att låsa upp. I PowerShell: Unlock-ADAccount erik.holm.',
      aplus: 'A+ Core 2: Account lockout, Account Policies. Säkerhetsdelen: social engineering, impersonation och att verifiera identitet innan man hjälper någon.',
      losning: function (k, S) { S.svar.verifiera = 1; AD.lasUpp(k, 'u-erik.holm'); }
    },

    {
      id: 'glomt-losenord', niva: 1, titel: 'Sara har glömt sitt lösenord', verktyg: 'aduc',
      fran: { namn: 'Sara Lund', roll: 'Löneadministratör' },
      arende: 'Hej, jag har varit på semester i tre veckor och har helt glömt mitt lösenord. Jag har provat så många gånger att det nu står att kontot är låst. Lönerna ska ut i dag! (Du har redan ringt tillbaka på hennes nummer i AD, det är Sara.)',
      mal: 'Sara ska få ett tillfälligt lösenord, och hon ska själv välja ett nytt när hon loggar in.',
      fore: function (k) { var s = u(k, 'u-sara.lund'); s.last = true; s.felforsok = 5; },
      krav: [
        { text: 'Sara har fått ett nytt lösenord', test: function (k) { return nyttLosen(k, 'u-sara.lund'); } },
        { text: '"User must change password at next logon" är ibockat', test: function (k) { return u(k, 'u-sara.lund').masteByta; } },
        { text: 'Kontot är upplåst', test: function (k) { return !u(k, 'u-sara.lund').last; } },
        { text: 'Sara kan logga in', test: function (k) { return AD.kanLoggaIn(k, 'u-sara.lund').ok; } }
      ],
      ledtradar: [
        'Högerklicka på Sara Lund (OU Ekonomi) och välj Reset Password...',
        'Lösenordet måste följa reglerna: minst 8 tecken och tre av fyra sorter (STORA, små, siffror, tecken). Det får inte innehålla hennes namn.',
        'Skriv t.ex. Tillfalligt-2611! två gånger. Låt "User must change password at next logon" vara ibockad och bocka i "Unlock the user\'s account".'
      ],
      forklaring: 'När en admin sätter ett lösenord vet admin vad det är. Därför ska användaren byta direkt (User must change password at next logon). Då är det bara Sara som kan sitt riktiga lösenord, och ingen kan säga att IT har loggat in som hon. Rutan "Unlock the user\'s account" i samma dialog sparar ett steg. Lösenordet ska man helst ge muntligt eller via SMS till hennes kända nummer, aldrig i ett vanligt mejl.',
      aplus: 'A+ Core 2: password best practices, password expiration, "user must change password at next logon". En av de vanligaste uppgifterna på en servicedesk.',
      losning: function (k) { AD.aterstallLosenord(k, 'u-sara.lund', TEMP, true, true); }
    },

    {
      id: 'ny-anstalld', niva: 1, titel: 'Ny på lagret: Johan Lind', verktyg: 'aduc',
      fran: { namn: 'Kalle Persson', roll: 'Lagerchef' },
      arende: 'Hej! Johan Lind börjar hos oss på lagret på måndag som lagerarbetare. Kan du fixa ett konto åt honom? Han ska in i lagrets mapp som alla andra här. Jag är hans chef.',
      mal: 'Ett nytt konto för Johan som följer företagets regler: användarnamn fornamn.efternamn, rätt OU, rätt grupp, och han väljer eget lösenord första gången.',
      fore: function () {},
      krav: [
        { text: 'Kontot johan.lind finns', test: function (k) { return !!hittaAnv(k, 'johan.lind'); } },
        { text: 'Det ligger i OU:n Användare › Lager', test: function (k) { var x = hittaAnv(k, 'johan.lind'); return !!x && x.foralder === 'ou-lager'; } },
        { text: 'UPN är johan.lind@oresund.local', test: function (k) { var x = hittaAnv(k, 'johan.lind'); return !!x && AD.norm(x.upn) === 'johan.lind@oresund.local'; } },
        { text: 'Kontot är aktiverat och han måste byta lösenord vid första inloggningen', test: function (k) { var x = hittaAnv(k, 'johan.lind'); return !!x && x.aktiverad && x.masteByta; } },
        { text: 'Title: Lagerarbetare, Department: Lager', test: function (k) { var x = hittaAnv(k, 'johan.lind'); return !!x && AD.norm(x.titel) === 'lagerarbetare' && AD.norm(x.avdelning) === 'lager'; } },
        { text: 'Manager: Kalle Persson', test: function (k) { var x = hittaAnv(k, 'johan.lind'); return !!x && x.chef === 'u-kalle.persson'; } },
        { text: 'Johan är med i GG_Lager och kommer åt \\\\FIL01\\Lager', test: function (k) { var x = hittaAnv(k, 'johan.lind'); return !!x && i(k, x.id, 'g-lager') && kanSkriva(k, 'm-lager', x.id); } }
      ],
      misstag: [
        { text: 'Johan fick rätt direkt på mappen i stället för via gruppen.', avdrag: 15, test: function (k) { return gavPersonRatt(k); } },
        { text: 'Någon lades till i en admingrupp. Det behövdes inte.', avdrag: 30, test: function (k) { return gjordeAdmin(k); } }
      ],
      ledtradar: [
        'Markera OU:n Lager i trädet och tryck på knappen New User i verktygsraden (eller högerklicka på Lager › New › User).',
        'First name Johan, Last name Lind, User logon name johan.lind. På nästa sida: ett tillfälligt lösenord och "User must change password at next logon".',
        'Öppna sedan Properties: Organization (Title, Department, Manager) och Member Of › Add... › GG_Lager.'
      ],
      forklaring: 'Ett nytt konto ska vara rätt från början: i rätt OU (då får det rätt grupprinciper), med rätt namn (företagets namnregel gör att alla hittar varandra) och i rätt GRUPP. Behörigheten till \\\\FIL01\\Lager sitter på gruppen DL_Lager_Andra, och GG_Lager ligger i den. Johan kommer alltså åt mappen så fort han är med i GG_Lager. Ingen behöver röra mappen. Det kallas AGDLP och gör att man aldrig behöver ge behörigheter person för person.',
      aplus: 'A+ Core 2: skapa användarkonton, grupper, principle of least privilege. På jobbet kallas det "onboarding" och görs ofta från en checklista.',
      losning: function (k) {
        var r = AD.skapaAnvandare(k, 'ou-lager', { fornamn: 'Johan', efternamn: 'Lind', namn: 'Johan Lind', sam: 'johan.lind', losen: TEMP, masteByta: true });
        AD.andra(k, r.id, { titel: 'Lagerarbetare', avdelning: 'Lager', chef: 'u-kalle.persson' });
        AD.laggTillMedlem(k, 'g-lager', r.id);
      }
    },

    {
      id: 'kopiera-mall', niva: 1, titel: 'Ny på ekonomi, med mall', verktyg: 'aduc',
      fran: { namn: 'Anna Berg', roll: 'Ekonomichef' },
      arende: 'Hej! Elin Svensson börjar som redovisningsekonom i morgon. Hon ska ha samma grupper som alla andra här på ekonomi. Vi har ett mallkonto, _Mall Ekonomi, som man ska kopiera. Användarnamn elin.svensson som vanligt.',
      mal: 'Elins konto skapas genom att KOPIERA mallen (högerklick › Copy...). Hon ska kunna logga in i morgon.',
      fore: function () {},
      krav: [
        { text: 'Kontot elin.svensson finns i OU:n Ekonomi', test: function (k) { var x = hittaAnv(k, 'elin.svensson'); return !!x && x.foralder === 'ou-ekonomi'; } },
        { text: 'Hon har mallens grupper: GG_Ekonomi och Ekonomi-alla', test: function (k) { var x = hittaAnv(k, 'elin.svensson'); return !!x && i(k, x.id, 'g-ekonomi') && i(k, x.id, 'g-ekonomi-alla'); } },
        { text: 'Hennes konto är AKTIVERAT (mallen är inaktiverad, det följer med i kopian)', test: function (k) { var x = hittaAnv(k, 'elin.svensson'); return !!x && x.aktiverad; } },
        { text: 'Hon måste byta lösenord vid första inloggningen', test: function (k) { var x = hittaAnv(k, 'elin.svensson'); return !!x && x.masteByta; } },
        { text: 'Mallen _Mall Ekonomi är fortfarande inaktiverad', test: function (k) { return !!u(k, 'u-mall.ekonomi') && !u(k, 'u-mall.ekonomi').aktiverad; } }
      ],
      misstag: [
        { text: 'Du skapade kontot från början i stället för att kopiera mallen. Det funkar, men mallen finns för att inget ska glömmas.', avdrag: 10, test: function (k) { var x = hittaAnv(k, 'elin.svensson'); return !!x && !k.logg.some(function (r) { return r.typ === 'skapad' && r.id === x.id && r.kopiaAv; }); } }
      ],
      ledtradar: [
        'Högerklicka på _Mall Ekonomi och välj Copy...',
        'Fyll i Elin, Svensson och elin.svensson. Titta noga på rutorna på lösenordssidan. Vilken ruta har följt med från mallen?',
        '"Account is disabled" är ibockad eftersom mallen är inaktiverad. Bocka ur den. Titel sätter du på fliken Organization efteråt (titel kopieras inte).'
      ],
      forklaring: 'Ett mallkonto (template) är ett inaktiverat konto med rätt grupper, avdelning och inställningar. När man väljer Copy... följer grupperna (Member Of), avdelning, företag, chef och kontoinställningarna med. Namn, titel, telefon och lösenord följer INTE med. Det är lätt att missa att "Account is disabled" också följer med. Mallen ska vara inaktiverad, annars är den ett konto som vem som helst kan försöka logga in med.',
      aplus: 'A+ Core 2: user account management. Mallkonton är vanliga på riktiga arbetsplatser och dyker upp i jobbintervjuer ("hur skapar du 20 konton snabbt?").',
      losning: function (k) {
        var r = AD.skapaAnvandare(k, 'ou-ekonomi', { fornamn: 'Elin', efternamn: 'Svensson', namn: 'Elin Svensson', sam: 'elin.svensson', losen: TEMP, masteByta: true, avstangd: false }, 'u-mall.ekonomi');
        AD.andra(k, r.id, { titel: 'Redovisningsekonom' });
      }
    },

    {
      id: 'slutat', niva: 1, titel: 'Per slutar i dag', verktyg: 'aduc',
      fran: { namn: 'Lars Ek', roll: 'HR-chef' },
      arende: 'Hej. Per Nyström har sin sista arbetsdag i dag och går hem kl 12. Enligt vår rutin för avslut: kontot ska stängas av (inte tas bort, revisorn kan behöva hans filer), flyttas till OU:n Slutat och tas bort ur alla grupper. Skriv i beskrivningen när han slutade.',
      mal: 'Följ avslutsrutinen. Kontot ska finnas kvar.',
      fore: function () {},
      krav: [
        { text: 'Pers konto finns kvar (inte borttaget)', test: function (k) { return !!u(k, 'u-per.nystrom'); } },
        { text: 'Kontot är inaktiverat (Disabled)', test: function (k) { return !!u(k, 'u-per.nystrom') && !u(k, 'u-per.nystrom').aktiverad; } },
        { text: 'Kontot ligger i OU:n Slutat', test: function (k) { return !!u(k, 'u-per.nystrom') && u(k, 'u-per.nystrom').foralder === 'ou-slutat'; } },
        { text: 'Per är inte med i några grupper (utom Domain Users, som inte går att ta bort)', test: function (k) { return !!u(k, 'u-per.nystrom') && AD.medlemAv(k, 'u-per.nystrom').filter(function (g) { return g !== 'g-domainusers'; }).length === 0; } },
        { text: 'Beskrivningen säger att han har slutat (t.ex. "Slutade 2026-11-23")', test: function (k) { return !!u(k, 'u-per.nystrom') && /slut/i.test(u(k, 'u-per.nystrom').beskrivning); } }
      ],
      ledtradar: [
        'Högerklicka på Per Nyström: Disable Account. Sedan Move... till Öresund › Slutat.',
        'Öppna Properties › Member Of. Markera grupperna en i taget och tryck Remove. Domain Users går inte att ta bort, det är hans primary group.',
        'På fliken General skriver du i Description, t.ex. Slutade 2026-11-23.'
      ],
      forklaring: 'Man raderar inte ett konto samma dag som någon slutar. Ett raderat konto försvinner med sitt SID, och då blir filer och behörigheter som hörde till det "Account Unknown". Kommer personen tillbaka går det inte att återskapa samma konto (utan AD Recycle Bin). I stället: inaktivera (då kan ingen logga in), flytta till en egen OU (så att man ser vilka som har slutat), ta bort ur grupperna (inga mejllistor, inga mappar) och skriv datum. Efter t.ex. 90 dagar raderar man. I PowerShell: Disable-ADAccount per.nystrom.',
      aplus: 'A+ Core 2: disable vs delete accounts, account offboarding. Säkerhet: att glömma stänga konton för de som slutat är en vanlig orsak till intrång.',
      losning: function (k) {
        AD.satAktiverad(k, 'u-per.nystrom', false);
        AD.flytta(k, 'u-per.nystrom', 'ou-slutat');
        AD.medlemAv(k, 'u-per.nystrom').forEach(function (g) { if (g !== 'g-domainusers') { AD.taBortMedlem(k, g, 'u-per.nystrom'); } });
        AD.andra(k, 'u-per.nystrom', { beskrivning: 'Slutade 2026-11-23' });
      }
    },

    {
      id: 'tillbaka', niva: 1, titel: 'Lisa är tillbaka från föräldraledighet', verktyg: 'aduc',
      fran: { namn: 'Maja Ek', roll: 'Säljchef' },
      arende: 'Lisa Sjöberg är tillbaka efter föräldraledighet i dag! Hennes konto stängdes av när hon gick hem i våras. Hon minns inte sitt gamla lösenord (förståeligt). Kan du fixa så att hon kan börja jobba? Hon står här bredvid mig.',
      mal: 'Lisa ska kunna logga in i dag och välja ett eget lösenord.',
      fore: function (k) {
        var l = u(k, 'u-lisa.sjoberg');
        l.aktiverad = false; l.losenSatt = '2026-03-02'; l.senast = '2026-04-30';
        l.beskrivning = 'Föräldraledig till och med 2026-11-22';
      },
      krav: [
        { text: 'Lisas konto är aktiverat', test: function (k) { return u(k, 'u-lisa.sjoberg').aktiverad; } },
        { text: 'Hon har fått ett nytt tillfälligt lösenord som hon måste byta vid inloggning', test: function (k) { return nyttLosen(k, 'u-lisa.sjoberg') && u(k, 'u-lisa.sjoberg').masteByta; } },
        { text: 'Lisa kan logga in', test: function (k) { return AD.kanLoggaIn(k, 'u-lisa.sjoberg').ok; } },
        { text: 'Beskrivningen säger inte längre att hon är föräldraledig', test: function (k) { return !/föräldraledig/i.test(u(k, 'u-lisa.sjoberg').beskrivning); } }
      ],
      ledtradar: [
        'Hitta Lisa i OU:n Försäljning. En liten pil nedåt på ikonen betyder att kontot är inaktiverat.',
        'Högerklicka › Enable Account. Sedan Reset Password...',
        'Rensa Description på fliken General (eller skriv något nytt).'
      ],
      forklaring: 'Inaktivera konton under långa ledigheter är bra säkerhet: ett konto som ingen använder märks inte om någon annan använder det. Ett inaktiverat konto får en pil nedåt på ikonen i ADUC. Lisas gamla lösenord var dessutom satt i mars, alltså äldre än 90 dagar (Maximum password age), så hon hade ändå fått byta. Glöm inte beskrivningen: nästa tekniker som läser "föräldraledig" kan annars stänga av kontot igen.',
      aplus: 'A+ Core 2: enable/disable accounts, password expiration (maximum password age).',
      losning: function (k) {
        AD.satAktiverad(k, 'u-lisa.sjoberg', true);
        AD.aterstallLosenord(k, 'u-lisa.sjoberg', TEMP, true, true);
        AD.andra(k, 'u-lisa.sjoberg', { beskrivning: '' });
      }
    },

    /* ======================= NIVÅ 2 ======================= */

    {
      id: 'byter-avdelning', niva: 2, titel: 'Emma byter till ekonomi', verktyg: 'aduc',
      fran: { namn: 'Anna Berg', roll: 'Ekonomichef' },
      arende: 'Hej! Emma Wik går över från försäljning till oss på ekonomi från och med i dag, som redovisningsassistent. Hon kommer inte in i \\\\FIL01\\Ekonomi. Och Maja vill att hon inte längre ska se säljarnas mapp \\\\FIL01\\Forsaljning. Kan du fixa?',
      mal: 'Emma ska ha samma åtkomst som de andra på ekonomi, och inte längre försäljningens.',
      fore: function () {},
      krav: [
        { text: 'Emma kan läsa och skriva i \\\\FIL01\\Ekonomi', test: function (k) { return kanSkriva(k, 'm-ekonomi', 'u-emma.wik'); } },
        { text: 'Emma kommer inte längre in i \\\\FIL01\\Forsaljning', test: function (k) { return !kanLasa(k, 'm-forsaljning', 'u-emma.wik'); } },
        { text: 'Hennes konto ligger i OU:n Ekonomi', test: function (k) { return u(k, 'u-emma.wik').foralder === 'ou-ekonomi'; } },
        { text: 'Department: Ekonomi', test: function (k) { return AD.norm(u(k, 'u-emma.wik').avdelning) === 'ekonomi'; } }
      ],
      misstag: [
        { text: 'Emma fick en egen rad i mappens behörigheter. Ge alltid behörighet via grupper.', avdrag: 15, test: function (k) { return gavPersonRatt(k); } },
        { text: 'Någon lades till i en admingrupp.', avdrag: 30, test: function (k) { return gjordeAdmin(k); } }
      ],
      ledtradar: [
        'Vilka grupper ger åtkomst till mapparna? Titta på Member Of hos någon annan på ekonomi, t.ex. Erik Holm.',
        'Lägg till Emma i GG_Ekonomi och ta bort henne ur GG_Forsaljning (Properties › Member Of).',
        'Flytta henne till OU:n Ekonomi (högerklick › Move...) och ändra Department på fliken Organization.'
      ],
      forklaring: 'När någon byter avdelning ska hen få de NYA behörigheterna och förlora de GAMLA. Glömmer man att ta bort de gamla samlar personen på sig åtkomst år efter år ("privilege creep"). Flytten till OU:n Ekonomi gör att rätt grupprinciper följer med. Viktigt att berätta för Emma: hon måste logga ut och in igen. Grupperna läses in i hennes "biljett" (Kerberos-token) när hon loggar in, så en ny grupp märks inte förrän nästa inloggning.',
      aplus: 'A+ Core 2: least privilege, groups, permissions. Kom ihåg: nya gruppmedlemskap kräver att användaren loggar ut och in (eller startar om).',
      losning: function (k) {
        AD.laggTillMedlem(k, 'g-ekonomi', 'u-emma.wik');
        AD.taBortMedlem(k, 'g-forsaljning', 'u-emma.wik');
        AD.flytta(k, 'u-emma.wik', 'ou-ekonomi');
        AD.andra(k, 'u-emma.wik', { avdelning: 'Ekonomi', titel: 'Redovisningsassistent' });
      }
    },

    {
      id: 'distribution', niva: 2, titel: 'Med i ekonomigruppen, men ändå inte', verktyg: 'aduc',
      fran: { namn: 'Noah Karlsson', roll: 'Ekonomiassistent' },
      arende: 'Hej, jag är ny på ekonomi. Jag får alla mejl som skickas till ekonomi@oresund.se, så någon har lagt till mig i ekonomigruppen. Men när jag öppnar \\\\FIL01\\Ekonomi står det "Access is denied". Vad är fel?',
      mal: 'Noah ska komma åt ekonomimappen, på rätt sätt.',
      fore: function (k) {
        nyAnv(k, 'ou-ekonomi', { id: 'u-noah.karlsson', fornamn: 'Noah', efternamn: 'Karlsson', titel: 'Ekonomiassistent', avdelning: 'Ekonomi', chef: 'u-anna.berg', grupper: ['g-ekonomi-alla'], senast: '2026-11-20' });
      },
      fragor: [
        { id: 'varfor', fraga: 'Varför gav gruppen Ekonomi-alla ingen åtkomst till mappen?',
          val: ['Noah har inte startat om datorn', 'Ekonomi-alla är en Distribution-grupp. Den används bara för e-post och kan inte få behörigheter', 'Ekonomi-alla är en Universal-grupp', 'Mappen är trasig'], ratt: 1,
          forklaring: 'Group type finns i två sorter. Security-grupper kan få behörigheter (och mejl). Distribution-grupper är bara e-postlistor och syns inte alls när Windows kontrollerar behörigheter.' }
      ],
      krav: [
        { text: 'Noah kan läsa och skriva i \\\\FIL01\\Ekonomi', test: function (k) { return kanSkriva(k, 'm-ekonomi', 'u-noah.karlsson'); } },
        { text: 'Noah är med i Security-gruppen GG_Ekonomi', test: function (k) { return i(k, 'u-noah.karlsson', 'g-ekonomi'); } },
        { text: 'Ekonomi-alla är fortfarande en Distribution-grupp', test: function (k) { return u(k, 'g-ekonomi-alla').sort === 'Distribution'; } }
      ],
      misstag: [
        { text: 'Noah fick en egen rad på mappen. Använd grupperna.', avdrag: 15, test: function (k) { return gavPersonRatt(k); } }
      ],
      ledtradar: [
        'Öppna Noahs Member Of och sedan gruppen Ekonomi-alla. Vad står det under Group type?',
        'Jämför med Erik Holm. Vilken grupp har han som Noah saknar?',
        'Lägg Noah i GG_Ekonomi (Security). Ändra inte Ekonomi-alla, den är e-postlistan.'
      ],
      forklaring: 'Ekonomi-alla är en Distribution-grupp, alltså en e-postlista. När Windows bestämmer om Noah får öppna en mapp tittar det bara på Security-grupperna i hans inloggning. Därför har företaget två grupper: GG_Ekonomi för behörigheter och Ekonomi-alla för mejl. Det hade fungerat att göra om Ekonomi-alla till Security, men då kan alla som någon lägger på mejllistan plötsligt öppna ekonomins filer.',
      aplus: 'A+ Core 2: security groups vs distribution groups. Vanlig provfråga och vanligt fel i verkligheten.',
      losning: function (k, S) { S.svar.varfor = 1; AD.laggTillMedlem(k, 'g-ekonomi', 'u-noah.karlsson'); }
    },

    {
      id: 'agdlp', niva: 2, titel: 'Ledningen ska läsa bokslutet', verktyg: 'filer',
      fran: { namn: 'Karin Holmberg', roll: 'VD' },
      arende: 'Hej! Ledningsgruppen behöver kunna LÄSA årsredovisningen i \\\\FIL01\\Ekonomi\\Bokslut 2025 inför styrelsemötet. Vi ska inte kunna ändra något, och inte se resten av ekonomimappen. Jonas säger att ni gör sådant "med AGDLP", vad det nu betyder.',
      mal: 'Ledningen (GG_Ledning) får Read & execute på mappen Bokslut 2025, via en ny Domain Local-grupp.',
      fore: function () {},
      krav: [
        { text: 'Det finns en ny Domain Local Security-grupp som GG_Ledning är medlem i', test: function (k) {
          return Object.keys(k.objekt).some(function (id) { var g = k.objekt[id]; return g.typ === 'group' && g.skapadILabbet && g.omfang === 'DomainLocal' && g.sort === 'Security' && g.medlemmar.indexOf('g-ledning') >= 0; });
        } },
        { text: 'Den nya gruppen har en NTFS-behörighet på Bokslut 2025', test: function (k) {
          return AD.mapp(k, 'm-bokslut').acl.some(function (a) { var g = k.objekt[a.vem]; return g && g.typ === 'group' && g.skapadILabbet && g.omfang === 'DomainLocal' && a.typ === 'tillat'; });
        } },
        { text: 'Karin och Lars kan läsa i Bokslut 2025 över nätverket', test: function (k) { return kanLasa(k, 'm-bokslut', 'u-karin.holmberg') && kanLasa(k, 'm-bokslut', 'u-lars.ek'); } },
        { text: 'Karin kan INTE ändra något i Bokslut 2025', test: function (k) { return !kanSkriva(k, 'm-bokslut', 'u-karin.holmberg'); } },
        { text: 'Karin kommer inte in i resten av \\\\FIL01\\Ekonomi', test: function (k) { return !kanLasa(k, 'm-ekonomi', 'u-karin.holmberg'); } },
        { text: 'Ekonomi kan fortfarande ändra i Bokslut 2025', test: function (k) { return kanSkriva(k, 'm-bokslut', 'u-erik.holm'); } }
      ],
      misstag: [
        { text: 'En person fick en egen rad på mappen.', avdrag: 15, test: function (k) { return gavPersonRatt(k); } },
        { text: 'GG_Ledning fick behörigheten direkt (det funkar, men det är inte AGDLP).', avdrag: 10, test: function (k) { return AD.mapp(k, 'm-bokslut').acl.some(function (a) { return a.vem === 'g-ledning'; }); } }
      ],
      ledtradar: [
        'Steg 1 i ADUC: skapa gruppen DL_Bokslut_Las i OU:n Grupper. Group scope: Domain local, Group type: Security.',
        'Steg 2: öppna DL_Bokslut_Las › Members › Add... › GG_Ledning.',
        'Steg 3 i fliken File Server: högerklicka på Bokslut 2025 › Properties › Security › Edit... › Add... › DL_Bokslut_Las, och bocka i Read & execute (Allow).'
      ],
      forklaring: 'AGDLP: Accounts (personerna) läggs i Global-grupper (efter roll: GG_Ledning), Global-grupperna läggs i Domain Local-grupper (efter behörighet: DL_Bokslut_Las), och Domain Local-grupperna får Permissions på mappen. Fördelen: kommer det en ny person i ledningen behöver man bara lägga hen i GG_Ledning. Ska fler få läsa bokslutet lägger man deras GG-grupp i DL_Bokslut_Las. Man rör aldrig mappen igen. Mappen Bokslut 2025 ärver Ekonomis behörigheter och får nu en extra rad, därför kan ekonomi fortfarande ändra.',
      aplus: 'Group scopes (Global, Domain Local, Universal) och AGDLP hör till Microsoft-certifieringarna, men principerna (grupper, least privilege, NTFS) är A+ Core 2. Mycket vanligt på jobbet.',
      losning: function (k) {
        var r = AD.skapaGrupp(k, 'ou-grupper', 'DL_Bokslut_Las', 'DomainLocal', 'Security', 'Read på Bokslut 2025');
        AD.laggTillMedlem(k, r.id, 'g-ledning');
        AD.sattAce(k, 'm-bokslut', r.id, 'tillat', 'rx');
      }
    },

    {
      id: 'share-las', niva: 2, titel: 'Får öppna men inte spara', verktyg: 'filer',
      fran: { namn: 'Oskar Dahl', roll: 'Säljare' },
      arende: 'Hej! Sedan i fredags kan jag öppna filerna i \\\\FIL01\\Projekt, men när jag ska spara står det "You need permission to perform this action". Mina kollegor har samma problem. Jonas säger att han "bara delade om mappen" i fredags.',
      mal: 'Säljarna ska kunna ändra i \\\\FIL01\\Projekt igen, men ingen annan ska få mer än förut.',
      fore: function (k) { AD.mapp(k, 'm-projekt').dela.acl = [AD.nyDelaAce('S:Everyone', 'Read')]; },
      fragor: [
        { id: 'regel', fraga: 'NTFS säger Modify och Share säger Read. Vad får Oskar göra över nätverket?', val: ['Modify, NTFS vinner alltid', 'Read, det strängaste av de två gäller', 'Full control, de läggs ihop', 'Ingenting, de krockar'], ratt: 1,
          forklaring: 'Över nätverket måste man passera BÅDA: först delningen (Share), sedan NTFS. Det strängaste gäller.' }
      ],
      krav: [
        { text: 'Oskar kan skriva i \\\\FIL01\\Projekt över nätverket', test: function (k) { return kanSkriva(k, 'm-projekt', 'u-oskar.dahl'); } },
        { text: 'Erik (ekonomi) kommer fortfarande inte in i Projekt', test: function (k) { return !kanLasa(k, 'm-projekt', 'u-erik.holm'); } },
        { text: 'Lagret kommer fortfarande inte in i Projekt', test: function (k) { return !kanLasa(k, 'm-projekt', 'u-fatima.ali'); } }
      ],
      misstag: [
        { text: 'Everyone eller Authenticated Users fick skrivrätt i NTFS. Då kan alla ändra i mappen.', avdrag: 25, test: function (k) {
          return AD.mapp(k, 'm-projekt').acl.some(function (a) { return (a.vem === 'S:Everyone' || a.vem === 'S:Authenticated Users' || a.vem === 'g-domainusers') && a.typ === 'tillat' && a.bitar.indexOf('w') >= 0; });
        } }
      ],
      ledtradar: [
        'Öppna Properties på mappen Projekt. Jämför fliken Security med Sharing › Advanced Sharing › Permissions.',
        'Använd Advanced › Effective Access på fliken Security och välj Oskar. Vad begränsar honom?',
        'I delningens Permissions: ge Authenticated Users Full Control (eller Everyone Change) och ta bort Everyone Read. NTFS sköter resten.'
      ],
      forklaring: 'När man delar en mapp med Advanced Sharing får Everyone bara Read som standard. Jonas "delade om" mappen och fick då den standarden. NTFS gav fortfarande säljarna Modify, men över nätverket gäller det strängaste av Share och NTFS: Read. Vanligast på företag är att ge Authenticated Users Full Control (eller Change) i delningen och styra allt i NTFS. Då finns det bara ett ställe att felsöka. Att ge Everyone skrivrätt i NTFS hade "fungerat" men gett alla tillgång.',
      aplus: 'A+ Core 2: share permissions vs NTFS permissions, "most restrictive wins" över nätverket, och att NTFS gäller även lokalt. Garanterad provfråga.',
      losning: function (k, S) {
        S.svar.regel = 1;
        AD.taBortDelaAce(k, 'm-projekt', 'S:Everyone');
        AD.sattDelaAce(k, 'm-projekt', 'S:Authenticated Users', 'tillat', 'rwxdpo');
      }
    },

    {
      id: 'deny', niva: 2, titel: 'Inte praktikant längre', verktyg: 'filer',
      fran: { namn: 'Linnea Berggren', roll: 'Lagerarbetare' },
      arende: 'Hej! Jag var praktikant här i våras och har nu fått fast jobb. Jag kan öppna saker i \\\\FIL01\\Gemensam men inte spara något där, fast alla andra kan. Vår nya praktikant Theo har samma problem, men han ska inte kunna spara där, säger Kalle.',
      mal: 'Linnea ska kunna spara i Gemensam. Praktikanterna ska fortfarande inte kunna det.',
      fore: function (k) {
        k.objekt['g-praktikanter'].medlemmar.push('u-linnea.berggren');
        nyAnv(k, 'ou-lager', { id: 'u-theo.nilsson', fornamn: 'Theo', efternamn: 'Nilsson', titel: 'Praktikant', avdelning: 'Lager', chef: 'u-kalle.persson', grupper: ['g-lager', 'g-praktikanter'] });
      },
      fragor: [
        { id: 'vinner', fraga: 'Linnea har Modify via DL_Gemensam_Andra och Deny Write via DL_Gemensam_NekaSkriv. Vad gäller?', val: ['Allow vinner, den är större', 'Deny vinner över Allow', 'Den som lades till senast vinner', 'De tar ut varandra'], ratt: 1,
          forklaring: 'En Deny som står direkt på mappen vinner över alla Allow. Därför används Deny sällan, och bara för en tydlig grupp.' }
      ],
      krav: [
        { text: 'Linnea kan spara i \\\\FIL01\\Gemensam', test: function (k) { return kanSkriva(k, 'm-gemensam', 'u-linnea.berggren'); } },
        { text: 'Theo (praktikant) kan läsa men inte spara i Gemensam', test: function (k) { return kanLasa(k, 'm-gemensam', 'u-theo.nilsson') && !kanSkriva(k, 'm-gemensam', 'u-theo.nilsson'); } },
        { text: 'Linnea är kvar i GG_Lager', test: function (k) { return i(k, 'u-linnea.berggren', 'g-lager'); } }
      ],
      misstag: [
        { text: 'Du ändrade på Deny-raden. Problemet var Linneas gruppmedlemskap, inte mappen.', avdrag: 15, test: function (k) { return k.logg.some(function (r) { return r.typ === 'ntfs' && r.vem === 'g-dl-praktikant-nekas'; }); } }
      ],
      ledtradar: [
        'Effective Access (fliken Security › Advanced) för Linnea visar vad hon får. Vilken rad stoppar henne?',
        'Varför gäller Deny-raden för Linnea? Kolla hennes Member Of i ADUC.',
        'Ta bort Linnea ur GG_Praktikanter. Rör inte mappen.'
      ],
      forklaring: 'Felet låg inte på mappen utan i AD: Linnea hade kvar sitt praktikant-medlemskap. Via GG_Praktikanter › DL_Gemensam_NekaSkriv fick hon en Deny Write, och Deny vinner över Allow. Rätt lösning är att ta bort det gamla medlemskapet. Hade du tagit bort Deny-raden hade Theo också kunnat spara. Kom ihåg ordningen: explicit Deny › explicit Allow › ärvd Deny › ärvd Allow.',
      aplus: 'A+ Core 2: NTFS permissions, Allow och Deny, effective permissions. Felsökning: "fungerar för alla utom en" betyder ofta grupper.',
      losning: function (k, S) { S.svar.vinner = 1; AD.taBortMedlem(k, 'g-praktikanter', 'u-linnea.berggren'); }
    },

    {
      id: 'arv-lon', niva: 2, titel: 'Alla kan se lönerna!', verktyg: 'filer',
      fran: { namn: 'Lars Ek', roll: 'HR-chef' },
      arende: 'Det här är bråttom och känsligt. Erik på ekonomi råkade öppna \\\\FIL01\\Ekonomi\\Lön och såg allas löner. Bara de som är med i GG_Lon får se de filerna (Anna, Sara, Karin och jag). Resten av ekonomimappen ska fungera som vanligt.',
      mal: 'Bara GG_Lon (och administratörerna) kommer åt mappen Lön.',
      fore: function () {},
      krav: [
        { text: 'Erik kommer inte in i Lön', test: function (k) { return !kanLasa(k, 'm-lon', 'u-erik.holm'); } },
        { text: 'Sara (GG_Lon) kan läsa och ändra i Lön', test: function (k) { return kanSkriva(k, 'm-lon', 'u-sara.lund'); } },
        { text: 'Karin och Lars (GG_Lon, inte ekonomi) kan läsa i Lön', test: function (k) { return kanLasa(k, 'm-lon', 'u-karin.holmberg') && kanLasa(k, 'm-lon', 'u-lars.ek'); } },
        { text: 'Administrators har kvar Full control på Lön', test: function (k) { return AD.helaAcl(k, 'm-lon').some(function (a) { return a.vem === 'g-administrators' && a.typ === 'tillat' && a.bitar === 'rwxdpo'; }); } },
        { text: 'Erik kan fortfarande ändra i resten av \\\\FIL01\\Ekonomi', test: function (k) { return kanSkriva(k, 'm-ekonomi', 'u-erik.holm'); } }
      ],
      misstag: [
        { text: 'Du stängde av ärvningen på Ekonomi i stället för på Lön.', avdrag: 10, test: function (k) { return AD.harGjort(k, 'arvAv', 'm-ekonomi'); } },
        { text: 'En enskild person fick en egen rad på mappen.', avdrag: 15, test: function (k) { return gavPersonRatt(k); } }
      ],
      ledtradar: [
        'Fliken Security på Lön visar att raderna är grå: de är ärvda från Ekonomi. Ärvda rader går inte att ta bort direkt.',
        'Advanced › Disable inheritance › "Convert inherited permissions into explicit permissions on this object". Nu går raderna att ändra.',
        'Ta bort DL_Ekonomi_Andra från Lön och lägg till GG_Lon med Modify. Behåll Administrators och SYSTEM.'
      ],
      forklaring: 'Undermappar ärver (inherit) behörigheterna från mappen ovanför. Lön låg i Ekonomi och ärvde därför "DL_Ekonomi_Andra: Modify". För att en undermapp ska ha egna regler stänger man av arvet. Välj "Convert" så att du får en kopia att ändra i, och ta bort det som inte ska vara kvar. Väljer man "Remove all inherited permissions" försvinner även Administrators och SYSTEM, och då kan till och med backupen sluta fungera. Bättre ännu: lägg känsliga mappar bredvid varandra i stället för inuti varandra.',
      aplus: 'A+ Core 2: NTFS inheritance, explicit vs inherited permissions. Och vad som händer när man flyttar/kopierar filer: kopiera = ärver nya platsens behörigheter, flytta inom samma volym = behåller sina.',
      losning: function (k) {
        AD.stangAvArv(k, 'm-lon', true);
        AD.taBortAce(k, 'm-lon', 'g-dl-ekonomi');
        AD.sattAce(k, 'm-lon', 'g-lon', 'tillat', 'rwxd');
      }
    },

    {
      id: 'effektiv', niva: 2, titel: 'Vem får göra vad?', verktyg: 'filer',
      fran: { namn: 'Jonas Falk', roll: 'IT-chef' },
      arende: 'Revisorn vill veta exakt vad några personer får göra i \\\\FIL01\\Marknad. Gissa inte! Använd Effective Access (Properties › Security › Advanced › Effective Access), den räknar ihop alla grupper åt dig.',
      mal: 'Svara rätt på frågorna. Ändra ingenting.',
      fore: function () {},
      fragor: [
        { id: 'ali', fraga: 'Vad får Ali Hassan (säljare) göra i \\\\FIL01\\Marknad?', val: ['Full control', 'Modify', 'Read & execute', 'Ingen åtkomst'], ratt: 1,
          forklaring: 'Ali › GG_Forsaljning › DL_Marknad_Andra som har Modify.' },
        { id: 'karin', fraga: 'Vad får Karin Holmberg (VD) göra där?', val: ['Full control, hon är VD', 'Modify', 'Read & execute', 'Ingen åtkomst'], ratt: 2,
          forklaring: 'Karin › GG_Ledning › DL_Marknad_Las som har Read & execute. Att vara VD ger inga behörigheter i datorn.' },
        { id: 'kalle', fraga: 'Och Kalle Persson (lagerchef)?', val: ['Modify', 'Read & execute', 'Read', 'Ingen åtkomst'], ratt: 3,
          forklaring: 'Kalle är inte med i någon grupp som står på Marknad. Ingen rad = ingen åtkomst (implicit deny).' }
      ],
      krav: [
        { text: 'Inga behörigheter ändrades', test: function (k) { return !k.logg.some(function (r) { return r.typ === 'ntfs' || r.typ === 'share' || r.typ === 'medlem+' || r.typ === 'medlem-'; }); } }
      ],
      ledtradar: [
        'Fliken File Server: högerklicka på Marknad › Properties › Security › Advanced › Effective Access.',
        'Välj personen i listan. Labbet visar både NTFS, Share och över nätverket, och vilken grupp som ger vad.',
        'Står personen inte med i någon grupp på listan får hen ingenting. Det kallas implicit deny.'
      ],
      forklaring: 'Effective Access räknar ihop alla regler för alla grupper som personen är med i, även grupper i grupper. Det är mycket säkrare än att gissa från listan på fliken Security, där det bara står gruppnamn. Kom ihåg: det som inte uttryckligen är tillåtet är förbjudet (implicit deny). Titlar som "VD" ger ingenting i datorn, det är bara grupperna som räknas.',
      aplus: 'A+ Core 2: effective permissions, implicit deny, least privilege.',
      losning: function (k, S) { S.svar.ali = 1; S.svar.karin = 2; S.svar.kalle = 3; }
    },

    {
      id: 'minsta', niva: 2, titel: '"Gör honom bara till admin"', verktyg: 'aduc',
      fran: { namn: 'Maja Ek', roll: 'Säljchef' },
      arende: 'Hej! Kalle Persson på lagret ska hjälpa oss med vårkampanjen och behöver kunna ändra filerna i \\\\FIL01\\Marknad. Kan du inte bara göra honom till Domain Admin? Då slipper vi krångel om han behöver något mer. Tack!',
      mal: 'Kalle ska kunna ändra i Marknad, men inte få mer än så.',
      fore: function () {},
      fragor: [
        { id: 'admin', fraga: 'Varför ska Kalle INTE bli Domain Admin?', val: ['Det kostar en extra licens', 'Principen om minsta behörighet: man får bara det man behöver för jobbet. En Domain Admin kan ändra allt, och ett virus i hans mejl också', 'Domain Admins kan inte öppna filer', 'Det går inte att ta bort någon ur Domain Admins'], ratt: 1,
          forklaring: 'Least privilege, minsta behörighet. Ju färre som är admin, desto mindre skada kan ett misstag eller ett intrång göra.' }
      ],
      krav: [
        { text: 'Kalle kan ändra i \\\\FIL01\\Marknad', test: function (k) { return kanSkriva(k, 'm-marknad', 'u-kalle.persson'); } },
        { text: 'Kalle är inte administratör någonstans', test: function (k) { return !AD.arAdmin(k, 'u-kalle.persson'); } },
        { text: 'Kalle kommer inte åt försäljningens egen mapp', test: function (k) { return !kanLasa(k, 'm-forsaljning', 'u-kalle.persson'); } }
      ],
      misstag: [
        { text: 'Någon lades i en admingrupp, även om det ändrades tillbaka.', avdrag: 30, test: function (k) { return gjordeAdmin(k); } },
        { text: 'Kalle fick en egen rad direkt på mappen.', avdrag: 15, test: function (k) { return gavPersonRatt(k); } }
      ],
      ledtradar: [
        'Vilken grupp ger Modify på Marknad? Kolla fliken Security på mappen, eller beskrivningarna på grupperna i OU:n Grupper.',
        'DL_Marknad_Andra har Modify. Om Kalle läggs i GG_Forsaljning får han även försäljningens mapp, vilket är för mycket.',
        'Lägg Kalle direkt i DL_Marknad_Andra (Member Of › Add...). Det är okej att en person ligger direkt i en DL-grupp när det bara gäller en person och ett projekt.'
      ],
      forklaring: 'Säg vänligt nej till "gör honom till admin". Ge exakt det som behövs: Kalle hamnar i DL_Marknad_Andra och får Modify på Marknad, inget annat. Hade du lagt honom i GG_Forsaljning hade han fått allt säljarna har, t.ex. deras kundlistor. Skriv gärna i ärendet när projektet tar slut, så att någon tar bort honom ur gruppen då. På riktiga jobb loggas ändringar i admingrupper och granskas.',
      aplus: 'A+ Core 2: principle of least privilege, administrator accounts, user account control. Säkerhet: privilege escalation.',
      losning: function (k, S) { S.svar.admin = 1; AD.laggTillMedlem(k, 'g-dl-marknad', 'u-kalle.persson'); }
    },

    /* ======================= NIVÅ 3 ======================= */

    {
      id: 'fortroende', niva: 3, titel: '"The trust relationship ... failed"', verktyg: 'aduc',
      fran: { namn: 'Fatima Ali', roll: 'Lagerarbetare' },
      arende: 'Hej! Datorn PC-LAGER02 har varit avstängd i flera månader och nu när vi startade den står det: "The trust relationship between this workstation and the primary domain failed." Ingen av oss kan logga in på den.',
      mal: 'Gör det som behövs i AD, och vet vad som ska göras på själva datorn.',
      fore: function (k) { k.objekt['d-pc-lager02'].fortroende = false; },
      fragor: [
        { id: 'klient', fraga: 'Datorkontot är återställt i AD. Vad gör du sedan på datorn PC-LAGER02?',
          val: ['Ingenting, det fungerar nu', 'Logga in med ett lokalt adminkonto och ta ut datorn ur domänen och sätt in den igen (eller kör Test-ComputerSecureChannel -Repair)', 'Installera om Windows', 'Byt nätverkskabel'], ratt: 1,
          forklaring: 'Datorn har fortfarande det gamla datorlösenordet. Den måste gå med i domänen igen (rejoin), eller reparera kanalen med Test-ComputerSecureChannel -Repair -Credential ORESUND\\adm.jonas.' }
      ],
      krav: [
        { text: 'Datorkontot PC-LAGER02 har återställts (Reset Account)', test: function (k) { return AD.harGjort(k, 'datorAterstalld', 'd-pc-lager02'); } },
        { text: 'Datorkontot finns kvar, är aktiverat och ligger i Stationära', test: function (k) { var d = k.objekt['d-pc-lager02']; return !!d && d.aktiverad && d.foralder === 'ou-stationara'; } }
      ],
      misstag: [
        { text: 'Du tog bort datorkontot. Det skapas om vid rejoin, men i fel OU (Computers) och utan sina grupper.', avdrag: 20, test: function (k) { return AD.harGjort(k, 'borttagen', 'd-pc-lager02'); } }
      ],
      ledtradar: [
        'Hitta PC-LAGER02 i Datorer › Stationära.',
        'Högerklicka på datorn. Det finns ett menyval som heter Reset Account.',
        'Reset Account, svara Yes. Svara sedan på frågan om vad som görs på datorn.'
      ],
      forklaring: 'Varje dator i domänen har ett eget lösenord mot domänen som byts automatiskt var 30:e dag. Har datorn varit avstängd länge, eller återställts från en gammal säkerhetskopia, stämmer lösenordet inte längre och domänen litar inte på datorn. Reset Account nollställer datorkontot i AD utan att man tappar OU och grupper. Sedan går datorn med i domänen igen (System › Domain or workgroup, eller Test-ComputerSecureChannel -Repair). Därför ska man alltid ha ett lokalt adminkonto (helst med LAPS) på datorerna.',
      aplus: 'A+ Core 2: joining a domain, troubleshooting domain logon problems. Klassiskt servicedesk-ärende.',
      losning: function (k, S) { S.svar.klient = 1; AD.aterstallDator(k, 'd-pc-lager02'); }
    },

    {
      id: 'computers', niva: 3, titel: 'Ny laptop utan brandväggsregler', verktyg: 'aduc',
      fran: { namn: 'Nora Strand', roll: 'IT-tekniker' },
      arende: 'Hej! Jag har satt in nya laptopen LT-SALJ06 i domänen åt säljarna. Men när jag kör gpresult på den får den inte "Datorer - Brandvägg på". Alla andra datorer får den. Har jag gjort fel?',
      mal: 'LT-SALJ06 ska få samma grupprinciper som de andra laptoparna.',
      fore: function (k) { AD.intern.dator(k, 'c-computers', 'LT-SALJ06', 'Windows 11 Pro'); },
      fragor: [
        { id: 'varfor', fraga: 'Varför fick LT-SALJ06 inte GPO:n?', val: ['Brandväggen är trasig', 'Nya datorer hamnar i containern Computers, och till en container går det inte att länka GPO:er', 'Datorn har fel namn', 'GPO:er gäller bara för användare'], ratt: 1,
          forklaring: 'Computers och Users är containrar, inte OU:er. De finns i alla domäner, men GPO:er kan bara länkas till domänen och OU:er. I en container får datorn bara det som är länkat till domänen.' }
      ],
      krav: [
        { text: 'LT-SALJ06 ligger i Datorer › Bärbara', test: function (k) { return k.objekt['d-lt-salj06'] && k.objekt['d-lt-salj06'].foralder === 'ou-barbara'; } },
        { text: 'LT-SALJ06 får "Datorer - Brandvägg på"', test: function (k) { return k.objekt['d-lt-salj06'] && AD.rsop(k, 'd-lt-salj06').gpoer.indexOf('gpo-brandvagg') >= 0; } }
      ],
      ledtradar: [
        'Leta upp LT-SALJ06 med sökrutan. Var ligger den? Jämför med LT-SALJ05.',
        'Ikonen för Computers ser annorlunda ut än för en OU. Det är en container.',
        'Högerklicka på LT-SALJ06 › Move... › Öresund › Datorer › Bärbara.'
      ],
      forklaring: 'När en dator går med i domänen hamnar kontot i containern Computers (om ingen har förskapat det någon annanstans). Där kan man inte länka GPO:er, så datorn får bara det som gäller hela domänen. Flytta den till rätt OU så får den rätt GPO:er vid nästa uppdatering (gpupdate /force eller omstart). Många företag ändrar standardplatsen med kommandot redircmp, eller förskapar datorkontot i rätt OU innan datorn sätts in.',
      aplus: 'A+ Core 2: Group Policy, Active Directory, OU vs container. Felsökning med gpresult /r.',
      losning: function (k, S) { S.svar.varfor = 1; AD.flytta(k, 'd-lt-salj06', 'ou-barbara'); }
    },

    {
      id: 'mappa-s', niva: 3, titel: 'S: för alla säljare', verktyg: 'gpmc',
      fran: { namn: 'Maja Ek', roll: 'Säljchef' },
      arende: 'Hej! Kan alla säljare få en S:-enhet som går till \\\\FIL01\\Forsaljning? Folk letar efter mappen hela tiden. Men bara säljarna, ekonomi ska inte få någon S:.',
      mal: 'En ny GPO som mappar S: till \\\\FIL01\\Forsaljning, länkad så att den bara gäller säljarna.',
      fore: function () {},
      krav: [
        { text: 'Oskar (säljare) får S: → \\\\FIL01\\Forsaljning', test: function (k) { return harEnhet(rsopAnv(k, 'u-oskar.dahl'), 'S:', '\\\\FIL01\\Forsaljning'); } },
        { text: 'Maja (säljchef) får S: också', test: function (k) { return harEnhet(rsopAnv(k, 'u-maja.ek'), 'S:', '\\\\FIL01\\Forsaljning'); } },
        { text: 'Erik (ekonomi) får ingen S:', test: function (k) { return !harEnhet(rsopAnv(k, 'u-erik.holm'), 'S:'); } },
        { text: 'Alla har kvar G: Gemensam', test: function (k) { return harEnhet(rsopAnv(k, 'u-oskar.dahl'), 'G:') && harEnhet(rsopAnv(k, 'u-erik.holm'), 'G:'); } }
      ],
      misstag: [
        { text: 'Du ändrade i Default Domain Policy. Den är för lösenordsregler, skapa egna GPO:er för annat.', avdrag: 15, test: function (k) { return k.logg.some(function (r) { return r.typ === 'gpoInst' && r.id === 'gpo-ddp'; }); } }
      ],
      ledtradar: [
        'I Group Policy Management: högerklicka på OU:n Försäljning (under Användare) › "Create a GPO in this domain, and Link it here...".',
        'Döp den till t.ex. "Försäljning - Mappa S:". Markera den och tryck Edit. Inställningen finns under User Configuration › Preferences › Drive Maps.',
        'Lägg till S: och \\\\FIL01\\Forsaljning. Kontrollera med Group Policy Modeling för Oskar och för Erik.'
      ],
      forklaring: 'Enhetsmappning är en User Configuration-inställning (Preferences › Drive Maps), så GPO:n ska länkas där ANVÄNDARNA ligger: OU:n Försäljning. Då får alla säljare S:, och den som börjar på försäljning får den automatiskt. Drive Maps från flera GPO:er läggs ihop, därför har säljarna kvar G: från "Användare - Mappa G: Gemensam". Om två GPO:er mappar samma bokstav vinner den som körs sist (närmast användaren).',
      aplus: 'A+ Core 2: Group Policy, mapped drives (net use, \\\\server\\share). Felsökning: gpresult /r och gpupdate /force.',
      losning: function (k) {
        var r = AD.skapaGpo(k, 'Försäljning - Mappa S:', 'ou-forsaljning');
        AD.sattInstallning(k, r.id, 'enheter', 'Enabled', [{ bokstav: 'S:', sokvag: '\\\\FIL01\\Forsaljning' }]);
      }
    },

    {
      id: 'user-dator-ou', niva: 3, titel: 'Kontrollpanelen är inte avstängd', verktyg: 'gpmc',
      fran: { namn: 'Kalle Persson', roll: 'Lagerchef' },
      arende: 'Hej! Vi bad om att lagerpersonalen inte ska kunna ändra inställningar på lagerdatorerna, och Jonas gjorde en GPO "Lager - Ingen kontrollpanel". Men Fatima kommer fortfarande in i Kontrollpanelen. Jonas säger att GPO:n är länkad till datorerna.',
      mal: 'Lagerpersonalen ska få "Prohibit access to Control Panel and PC settings". Ingen annan.',
      fore: function (k) {
        var r = AD.skapaGpo(k, 'Lager - Ingen kontrollpanel', 'ou-stationara');
        AD.sattInstallning(k, r.id, 'kontrollpanel', 'Enabled');
      },
      fragor: [
        { id: 'varfor', fraga: 'Varför fungerade inte GPO:n?', val: ['GPO:er tar en vecka att börja gälla', 'Inställningen ligger under User Configuration, och sådana gäller användare i OU:n där GPO:n är länkad. Stationära innehåller bara datorer', 'Fatima är admin', 'Kontrollpanelen kan inte stängas av'], ratt: 1,
          forklaring: 'User Configuration följer ANVÄNDAREN, Computer Configuration följer DATORN. (Det finns ett undantag, loopback processing, för t.ex. datorer i ett klassrum.)' }
      ],
      krav: [
        { text: 'Fatima (lager) får "Prohibit access to Control Panel"', test: function (k) { var x = rsopAnv(k, 'u-fatima.ali'); return !!x.kontrollpanel && x.kontrollpanel.lage === 'Enabled'; } },
        { text: 'Kalle och Mikael (lager) får den också', test: function (k) { return ['u-kalle.persson', 'u-mikael.olsson'].every(function (a) { var x = rsopAnv(k, a); return !!x.kontrollpanel && x.kontrollpanel.lage === 'Enabled'; }); } },
        { text: 'Erik (ekonomi) får den inte', test: function (k) { return !rsopAnv(k, 'u-erik.holm').kontrollpanel; } }
      ],
      ledtradar: [
        'Markera GPO:n och titta på Settings. Är det Computer- eller User Configuration?',
        'Var ligger användarna Fatima, Kalle och Mikael? Var är GPO:n länkad?',
        'Högerklicka på OU:n Lager (under Användare) › Link an Existing GPO... › "Lager - Ingen kontrollpanel". Ta gärna bort länken från Stationära (högerklicka på länken › Delete).'
      ],
      forklaring: 'En GPO har två halvor, och varje halva gäller bara sin sorts objekt i OU:n där GPO:n är länkad. Länkad till Stationära (bara datorer) gör User Configuration-halvan ingenting. Den gäller användare i Lager-OU:n först när GPO:n länkas där. Det här är ett av de vanligaste GPO-felen. Group Policy Modeling och gpresult visar det: GPO:n står inte ens med bland användarens GPO:er.',
      aplus: 'A+ Core 2: Group Policy, user vs computer policies. Felsökning med gpresult /r: kolla både COMPUTER SETTINGS och USER SETTINGS.',
      losning: function (k, S) {
        S.svar.varfor = 1;
        var g = Object.keys(k.gpo.objekt).filter(function (id) { return k.gpo.objekt[id].namn === 'Lager - Ingen kontrollpanel'; })[0];
        AD.lankaGpo(k, g, 'ou-lager');
        AD.taBortLank(k, g, 'ou-stationara');
      }
    },

    {
      id: 'losen-12', niva: 3, titel: 'Lösenorden ska vara minst 12 tecken', verktyg: 'gpmc',
      fran: { namn: 'Jonas Falk', roll: 'IT-chef' },
      arende: 'Försäkringsbolaget kräver att alla lösenord är minst 12 tecken. Jag skapade GPO:n "Lösenord - minst 12 tecken" och länkade den till OU:n Användare. Men jag kan fortfarande sätta ett lösenord på 9 tecken på vem som helst. Fixa det, utan att sänka några andra krav.',
      mal: 'Domänens lösenordsregel: minst 12 tecken. Komplexitet ska fortfarande vara på.',
      fore: function (k) {
        var r = AD.skapaGpo(k, 'Lösenord - minst 12 tecken', 'ou-anvandare');
        AD.sattInstallning(k, r.id, 'minLangd', 'Enabled', 12);
      },
      fragor: [
        { id: 'var', fraga: 'Var måste lösenordsregler för domänens konton ställas in?', val: ['I en GPO länkad till OU:n där användarna ligger', 'I en GPO länkad till själva domänen (normalt Default Domain Policy)', 'På varje användare under Properties', 'I Windows Update'], ratt: 1,
          forklaring: 'Account Policies (lösenord och lockout) för domänkonton läses bara från GPO:er länkade till domänen. (Vill man ha olika regler för olika grupper använder man Fine-Grained Password Policies, det är överkurs.)' }
      ],
      krav: [
        { text: 'Domänens Minimum password length är 12 eller mer', test: function (k) { return AD.domanPolicy(k).minLangd >= 12; } },
        { text: 'Password must meet complexity requirements är fortfarande på', test: function (k) { return AD.domanPolicy(k).komplex === true; } },
        { text: 'Lockout efter 5 försök finns kvar', test: function (k) { return AD.domanPolicy(k).lasGrans === 5; } }
      ],
      ledtradar: [
        'Group Policy Modeling visar inte lösenordsregler för användare. Tänk på var kontopolicyer gäller.',
        'Markera domänen oresund.local. Vilka GPO:er är länkade där?',
        'Edit på Default Domain Policy › Computer Configuration › Account Policies › Password Policy › Minimum password length = 12. (Att länka Jonas GPO till domänen ovanför Default Domain Policy fungerar också.)'
      ],
      forklaring: 'Lösenordsregler är en Computer Configuration-inställning, men för DOMÄNENS konton är det domänkontrollanterna som bestämmer, och de läser bara Account Policies från GPO:er länkade till domänen. En sådan GPO på en OU påverkar bara lokala konton på datorerna i OU:n. Testa nu: Reset Password med 9 tecken ger fel, 12 tecken går. Längd är det viktigaste för ett starkt lösenord, längre lösenfraser är både säkrare och lättare att komma ihåg.',
      aplus: 'A+ Core 2: password policy, complexity, length, expiration, account lockout. Group Policy: Default Domain Policy.',
      losning: function (k, S) { S.svar.var = 1; AD.sattInstallning(k, 'gpo-ddp', 'minLangd', 'Enabled', 12); }
    },

    {
      id: 'block-arv', niva: 3, titel: 'IT slipper skärmlåset', verktyg: 'gpmc',
      fran: { namn: 'Karin Holmberg', roll: 'VD' },
      arende: 'Under säkerhetsgranskningen såg revisorn att IT-avdelningens datorer inte låser sig när man går ifrån dem. Alla andra gör det. Jonas säger att IT har "Block Inheritance" för att slippa krångel. Skärmlåset ska gälla ALLA, även IT.',
      mal: 'Skärmsläckaren med lösenordslås ska gälla IT-personalen också.',
      fore: function (k) {
        AD.sattBlockArv(k, 'ou-it', true);
        // IT har en egen GPO som bara de ska ha
        var r = AD.skapaGpo(k, 'IT - Fjärrskrivbord tillåtet', 'ou-it');
        AD.sattInstallning(k, r.id, 'cmd', 'Disabled');
      },
      krav: [
        { text: 'Nora (IT) får "Password protect the screen saver"', test: function (k) { var x = rsopAnv(k, 'u-nora.strand'); return !!x.skarmlas && x.skarmlas.lage === 'Enabled'; } },
        { text: 'Jonas (IT) får skärmsläckaren efter 600 sekunder', test: function (k) { var x = rsopAnv(k, 'u-jonas.falk'); return !!x.skarmslackare && x.skarmslackare.varde === 600; } },
        { text: 'Övriga har kvar skärmlåset', test: function (k) { var x = rsopAnv(k, 'u-erik.holm'); return !!x.skarmlas && x.skarmlas.lage === 'Enabled'; } }
      ],
      ledtradar: [
        'Group Policy Modeling för Nora: under "Denied GPOs" står varför skärmlåset inte gäller henne.',
        'Det finns två sätt: ta bort Block Inheritance på OU:n IT, eller tvinga igenom GPO:n uppifrån.',
        'Under Öresund: högerklicka på länken "Alla - Skärmsläckare med lås" › Enforced. Då går den igenom Block Inheritance.'
      ],
      forklaring: 'Block Inheritance på en OU stoppar GPO:er från platserna ovanför. Enforced på en länk gör att GPO:n går igenom ändå, och dessutom vinner den över GPO:er längre ner som säger något annat. Säkerhetskrav som ska gälla alla sätts därför ofta som Enforced. Att ta bort Block Inheritance fungerar också, men då får IT även allt annat uppifrån. Ordning att minnas: LSDOU (Local, Site, Domain, OU), närmast vinner, men Enforced vinner över allt.',
      aplus: 'A+ Core 2: Group Policy, screen lock / screensaver password (en del av "workstation security best practices").',
      losning: function (k) { AD.sattTvingad(k, 'gpo-skarm', 'ou-oresund', true); }
    },

    {
      id: 'filtrering', niva: 3, titel: 'Bara GG_Lon ska få L:', verktyg: 'gpmc',
      fran: { namn: 'Lars Ek', roll: 'HR-chef' },
      arende: 'Hej! Vi som jobbar med löner (gruppen GG_Lon: Anna, Sara, Karin och jag) vill ha en L:-enhet till \\\\FIL01\\Ekonomi\\Lön. Jonas har gjort GPO:n "Lön - Mappa L:" men nu får ALLA en L:-enhet. Vi sitter på olika avdelningar, så det går inte att länka till en enda OU.',
      mal: 'Bara medlemmarna i GG_Lon får L:.',
      fore: function (k) {
        var r = AD.skapaGpo(k, 'Lön - Mappa L:', 'ou-anvandare');
        AD.sattInstallning(k, r.id, 'enheter', 'Enabled', [{ bokstav: 'L:', sokvag: '\\\\FIL01\\Ekonomi\\Lön' }]);
      },
      krav: [
        { text: 'Sara och Anna (ekonomi, GG_Lon) får L:', test: function (k) { return harEnhet(rsopAnv(k, 'u-sara.lund'), 'L:') && harEnhet(rsopAnv(k, 'u-anna.berg'), 'L:'); } },
        { text: 'Karin och Lars (ledning, GG_Lon) får L:', test: function (k) { return harEnhet(rsopAnv(k, 'u-karin.holmberg'), 'L:') && harEnhet(rsopAnv(k, 'u-lars.ek'), 'L:'); } },
        { text: 'Erik och Oskar (inte GG_Lon) får ingen L:', test: function (k) { return !harEnhet(rsopAnv(k, 'u-erik.holm'), 'L:') && !harEnhet(rsopAnv(k, 'u-oskar.dahl'), 'L:'); } }
      ],
      ledtradar: [
        'Markera GPO:n "Lön - Mappa L:" och titta på fliken Scope. Längst ner: Security Filtering.',
        'Där står Authenticated Users, alltså alla som har loggat in.',
        'Ta bort Authenticated Users och lägg till GG_Lon (Add...).'
      ],
      forklaring: 'Security Filtering bestämmer VEM en GPO gäller för, inom platserna där den är länkad. Från början står Authenticated Users där, alltså alla. Byter man till en grupp gäller GPO:n bara medlemmarna. Det är praktiskt när personerna sitter i olika OU:er. (På riktigt: när man tar bort Authenticated Users måste Domain Computers få läsa GPO:n under Delegation, annars kan datorerna inte läsa den alls. Det är en känd fälla sedan 2016.)',
      aplus: 'A+ Core 2: Group Policy. Security filtering är mer Microsoft-certifiering, men vanligt på jobbet.',
      losning: function (k) {
        var g = Object.keys(k.gpo.objekt).filter(function (id) { return k.gpo.objekt[id].namn === 'Lön - Mappa L:'; })[0];
        AD.sattFilter(k, g, ['g-lon']);
      }
    },

    {
      id: 'gpupdate', niva: 3, titel: 'Ändringen syns inte än', verktyg: 'ps',
      fran: { namn: 'Fatima Ali', roll: 'Lagerarbetare' },
      arende: 'Hej! Jonas sa för en stund sedan att vi på lagret ska få en ny enhet, I:, till inventeringen. Men jag ser den inte på PC-LAGER02. Jag har ett möte om fem minuter och vill inte starta om datorn.',
      mal: 'PC-LAGER02 ska hämta de nya grupprinciperna NU, och du ska kontrollera att I: kom med.',
      verktygLista: true,
      fore: function () {},
      efter: function (k) {
        // GPO:n skapades EFTER att datorerna hämtade sina principer
        var r = AD.skapaGpo(k, 'Lager - Mappa I: Inventering', 'ou-lager');
        AD.sattInstallning(k, r.id, 'enheter', 'Enabled', [{ bokstav: 'I:', sokvag: '\\\\FIL01\\Lager' }]);
        k.logg = [];
      },
      fragor: [
        { id: 'hur-ofta', fraga: 'Om man inte gör något, när hade Fatimas dator hämtat ändringen?', val: ['Aldrig', 'Ungefär var 90:e minut (plus upp till 30 minuter slump), och vid omstart eller ny inloggning', 'Varje natt kl 03', 'När Windows Update körs'], ratt: 1,
          forklaring: 'Group Policy uppdateras i bakgrunden ungefär var 90:e minut med en slumpad fördröjning på 0 till 30 minuter, så att inte alla datorer frågar servern samtidigt.' }
      ],
      krav: [
        { text: 'PC-LAGER02 har hämtat de nya grupprinciperna', test: function (k) { return AD.harGjort(k, 'gpupdate', 'd-pc-lager02'); } },
        { text: 'Fatima har fått I: → \\\\FIL01\\Lager på PC-LAGER02', test: function (k) { var kl = k.klienter['PC-LAGER02']; return !!kl && harEnhet(kl.anvandare, 'I:'); } },
        { text: 'Du kontrollerade med gpresult', test: function (k) { return k.logg.some(function (r) { return r.typ === 'ps' && /gpresult/i.test(r.rad); }); } }
      ],
      ledtradar: [
        'Kör först gpresult /r /s PC-LAGER02. Står GPO:n med i USER SETTINGS?',
        'Från servern kan man be en annan dator uppdatera: Invoke-GPUpdate -Computer PC-LAGER02 -Force',
        'Kör gpresult /r /s PC-LAGER02 igen. Nu ska "Lager - Mappa I: Inventering" stå med.'
      ],
      forklaring: 'gpupdate /force (på datorn) eller Invoke-GPUpdate (från servern) hämtar grupprinciperna direkt i stället för att vänta. gpresult /r visar vad datorn och användaren faktiskt FICK senast, inte vad som står i GPO:erna. Därför är det det bästa verktyget för att felsöka "varför har jag inte fått ...". Vissa inställningar (t.ex. programinstallation och Drive Maps i vissa lägen) kräver ändå utloggning eller omstart.',
      aplus: 'A+ Core 2: gpupdate och gpresult står med bland Windows-kommandona i provets mål. Lär dig gpupdate /force och gpresult /r utantill.',
      losning: function (k, S) {
        S.svar['hur-ofta'] = 1;
        AD.ps.kor(k, 'Invoke-GPUpdate -Computer PC-LAGER02 -Force');
        AD.ps.kor(k, 'gpresult /r /s PC-LAGER02');
      }
    },

    /* ======================= NIVÅ 4 ======================= */

    {
      id: 'mandag', niva: 4, titel: 'Måndag morgon: fem låsta konton', verktyg: 'ps',
      fran: { namn: 'Nora Strand', roll: 'IT-tekniker' },
      arende: 'God morgon! Telefonen ringer hela tiden, folk är utelåsta. Jag hinner inte klicka runt i ADUC. Kan du hitta alla låsta konton med PowerShell och låsa upp dem? Konstigt nog låstes alla samtidigt kl 03.12 i natt.',
      mal: 'Inga konton ska vara låsta. Och fundera på varför det hände.',
      fore: function (k) {
        ['u-erik.holm', 'u-maja.ek', 'u-ali.hassan', 'u-kalle.persson', 'u-lars.ek'].forEach(function (id) { u(k, id).last = true; u(k, id).felforsok = 5; });
      },
      fragor: [
        { id: 'natt', fraga: 'Fem konton låstes samtidigt mitt i natten, från en dator ingen känner igen. Vad gör du förutom att låsa upp?', val: ['Ingenting, sånt händer', 'Rapporterar det till IT-chefen/säkerhetsansvarig. Det kan vara en attack där någon gissar lösenord (password spraying)', 'Stänger av lockout-regeln så att det inte händer igen', 'Ber alla byta till samma nya lösenord'], ratt: 1,
          forklaring: 'Många låsta konton på en gång, på en konstig tid, är ett varningstecken. Lockout-regeln skyddade dem. Rapportera, och låt någon titta i säkerhetsloggen (Event ID 4740 = konto låst).' }
      ],
      krav: [
        { text: 'Inga konton är låsta', test: function (k) { return !Object.keys(k.objekt).some(function (id) { return k.objekt[id].typ === 'user' && k.objekt[id].last; }); } },
        { text: 'Inga lösenord ändrades', test: function (k) { return !AD.harGjort(k, 'losenord'); } }
      ],
      misstag: [
        { text: 'Du stängde av eller sänkte lockout-regeln. Den skyddade kontona i natt.', avdrag: 25, test: function (k) { return AD.domanPolicy(k).lasGrans === 0 || AD.domanPolicy(k).lasGrans > 10; } }
      ],
      ledtradar: [
        'PowerShell-kommandot som letar konton heter Search-ADAccount. Vilken parameter visar låsta?',
        'Search-ADAccount -LockedOut visar dem. Lägg till | ft Name,LockedOut för en kort lista.',
        'Skicka listan vidare med pipen: Search-ADAccount -LockedOut | Unlock-ADAccount'
      ],
      forklaring: 'Pipen | skickar objekten från ett kommando till nästa. Search-ADAccount -LockedOut | Unlock-ADAccount låser upp alla låsta på en gång, oavsett om det är 5 eller 500. Men tänk som en tekniker: att flera konton låses samtidigt mitt i natten är inte normalt. Det kan vara password spraying, där någon provar några vanliga lösenord mot många konton. Kontrollera även med Search-ADAccount -LockedOut efteråt att listan är tom.',
      aplus: 'A+ Core 2: account lockout, säkerhetshot (brute force, dictionary attacks). PowerShell nämns som skriptspråk (.ps1) i Core 2.',
      losning: function (k, S) { S.svar.natt = 1; AD.ps.kor(k, 'Search-ADAccount -LockedOut | Unlock-ADAccount'); }
    },

    {
      id: 'sommar', niva: 4, titel: 'Tre sommarjobbare', verktyg: 'ps',
      fran: { namn: 'Kalle Persson', roll: 'Lagerchef' },
      arende: 'Hej! Nästa sommar har vi tre sommarjobbare på lagret: Moa Lindqvist, Adam Berg och Ella Sundin. De ska ha konton som vanligt (fornamn.efternamn), vara med i GG_Lager, och kontona ska sluta gälla automatiskt den 31 augusti 2027. Första gången ska de välja eget lösenord.',
      mal: 'Tre konton i OU:n Lager som stängs av sig själva efter sommaren. Gör det gärna med PowerShell.',
      fore: function () {},
      krav: ['moa.lindqvist', 'adam.berg', 'ella.sundin'].map(function (sam) {
        return { text: sam + ': finns i Lager, aktiverat, i GG_Lager, byter lösenord vid inloggning, slutar 2027-08-31', test: function (k) {
          var x = hittaAnv(k, sam);
          return !!x && x.foralder === 'ou-lager' && x.aktiverad && i(k, x.id, 'g-lager') && x.masteByta && x.utgar === '2027-08-31';
        } };
      }),
      misstag: [
        { text: 'Någon lades till i en admingrupp.', avdrag: 30, test: function (k) { return gjordeAdmin(k); } }
      ],
      ledtradar: [
        'Get-Help New-ADUser visar ett exempel. Parametern för slutdatum heter -AccountExpirationDate.',
        'New-ADUser -Name "Moa Lindqvist" -GivenName Moa -Surname Lindqvist -SamAccountName moa.lindqvist -Path "OU=Lager,OU=Användare,OU=Öresund,DC=oresund,DC=local" -AccountPassword (ConvertTo-SecureString "Sommar-2027!" -AsPlainText -Force) -ChangePasswordAtLogon $true -Enabled $true -AccountExpirationDate "2027-08-31"',
        'Kör samma rad tre gånger med olika namn (pil upp hämtar förra raden). Sedan: Add-ADGroupMember GG_Lager -Members moa.lindqvist,adam.berg,ella.sundin'
      ],
      forklaring: 'Konton för tillfälligt anställda och konsulter ska alltid ha ett slutdatum (Account expires). Då stängs de av automatiskt även om alla glömmer bort dem. Med PowerShell kan man skapa många konton med samma inställningar utan att missa något, och på riktigt läser man ofta in en lista: Import-Csv sommar.csv | ForEach-Object { New-ADUser ... }.',
      aplus: 'A+ Core 2: account expiration, scripting (.ps1). Jobbintervju: "hur skapar du många konton på en gång?"',
      losning: function (k) {
        [['Moa', 'Lindqvist'], ['Adam', 'Berg'], ['Ella', 'Sundin']].forEach(function (n) {
          var sam = AD.gorSam(n[0], n[1]);
          AD.ps.kor(k, 'New-ADUser -Name "' + n[0] + ' ' + n[1] + '" -GivenName ' + n[0] + ' -Surname ' + n[1] + ' -SamAccountName ' + sam +
            ' -Path "OU=Lager,OU=Användare,OU=Öresund,DC=oresund,DC=local" -AccountPassword (ConvertTo-SecureString "Sommar-2027!" -AsPlainText -Force) -ChangePasswordAtLogon $true -Enabled $true -AccountExpirationDate "2027-08-31"');
        });
        AD.ps.kor(k, 'Add-ADGroupMember GG_Lager -Members moa.lindqvist,adam.berg,ella.sundin');
      }
    },

    {
      id: 'inaktiva', niva: 4, titel: 'Städa bort gamla konton', verktyg: 'ps',
      fran: { namn: 'Jonas Falk', roll: 'IT-chef' },
      arende: 'Inför revisionen: alla användarkonton under Öresund › Användare som inte har loggat in på mer än 90 dagar ska inaktiveras (inte tas bort). Skriv gärna i beskrivningen varför. Konton som har loggat in nyligen ska vi inte röra.',
      mal: 'Inaktivera exakt de konton i Användare som har varit inaktiva i mer än 90 dagar.',
      fore: function (k) {
        u(k, 'u-mikael.olsson').senast = '2026-06-02';
        u(k, 'u-ali.hassan').senast = '2026-07-14';
        nyAnv(k, 'ou-it', { id: 'u-konsult.dataflytt', fornamn: 'Konsult', efternamn: 'Dataflytt', namn: 'Konsult Dataflytt', sam: 'konsult.dataflytt', beskrivning: 'Konsult från Flyttfirman IT AB', senast: '2026-03-11' });
        u(k, 'u-emma.wik').senast = '2026-09-01';   // 83 dagar, ska vara kvar
      },
      krav: [
        { text: 'Mikael, Ali och Konsult Dataflytt är inaktiverade', test: function (k) { return ['u-mikael.olsson', 'u-ali.hassan', 'u-konsult.dataflytt'].every(function (id) { return u(k, id) && !u(k, id).aktiverad; }); } },
        { text: 'Emma Wik (83 dagar) är fortfarande aktiverad', test: function (k) { return u(k, 'u-emma.wik').aktiverad; } },
        { text: 'Inga andra konton i Användare inaktiverades', test: function (k) {
          return !AD.allaUnder(k, 'ou-anvandare').some(function (x) { return x.typ === 'user' && x.id !== 'u-mall.ekonomi' && ['u-mikael.olsson', 'u-ali.hassan', 'u-konsult.dataflytt'].indexOf(x.id) < 0 && !x.aktiverad; });
        } },
        { text: 'Inga konton togs bort', test: function (k) { return !AD.harGjort(k, 'borttagen'); } }
      ],
      ledtradar: [
        'Search-ADAccount har en parameter för konton som inte har använts: -AccountInactive. Lägg till -TimeSpan och -UsersOnly.',
        'Begränsa till OU:n med -SearchBase "OU=Användare,OU=Öresund,DC=oresund,DC=local". Titta på listan först! Mallkontot har aldrig loggat in och är redan inaktiverat.',
        'Search-ADAccount -AccountInactive -TimeSpan 90.00:00:00 -UsersOnly -SearchBase "OU=Användare,OU=Öresund,DC=oresund,DC=local" | Disable-ADAccount'
      ],
      forklaring: 'Gamla konton som ingen använder är en säkerhetsrisk: ingen märker om någon annan loggar in med dem. Search-ADAccount -AccountInactive använder attributet lastLogonTimestamp (som kan vara upp till 14 dagar efter, så räkna med marginal). Kör alltid sökningen och LÄS listan innan du skickar den till Disable-ADAccount. Ett tips på jobbet: lägg till -WhatIf på kommandot som ändrar, så visar PowerShell vad som skulle hända utan att göra det.',
      aplus: 'A+ Core 2: disable unused accounts, account management. Säkerhet: inaktiva konton och "least privilege".',
      losning: function (k) {
        AD.ps.kor(k, 'Search-ADAccount -AccountInactive -TimeSpan 90.00:00:00 -UsersOnly -SearchBase "OU=Användare,OU=Öresund,DC=oresund,DC=local" | Disable-ADAccount');
      }
    },

    {
      id: 'social', niva: 4, titel: '"Det är VD:n, det är bråttom!"', verktyg: 'aduc',
      fran: { namn: '"Karin Holmberg"', roll: 'ringer från okänt nummer' },
      arende: 'Hej, det är Karin, VD. Jag står på flygplatsen i Frankfurt och mitt lösenord fungerar inte. Jag har ett jätteviktigt möte om tio minuter. Återställ det och skicka det nya till karin.privat@example.com, jag kommer inte åt jobbmejlen. Snälla, gör det nu, annars får du förklara för styrelsen varför affären sprack!',
      mal: 'Hantera samtalet rätt.',
      fore: function () {},
      fragor: [
        { id: 'gor', fraga: 'Vad gör du?', val: ['Återställer lösenordet och mejlar det, hon är ju VD', 'Säger att du följer rutinen: du ringer tillbaka på hennes nummer i AD (0410-555 001) eller kontaktar hennes assistent. Lösenord skickas aldrig till privat mejl', 'Återställer lösenordet och läser upp det i telefonen', 'Låser hennes konto för säkerhets skull och lägger på'], ratt: 1,
          forklaring: 'Det här är klassisk social engineering: brådska, auktoritet ("VD:n", "styrelsen") och en ovanlig väg (privat mejl). Riktiga Karin förstår att rutinen finns för att skydda henne.' },
        { id: 'tecken', fraga: 'Vilket är det TYDLIGASTE varningstecknet?', val: ['Att hon ringer', 'Att hon vill ha lösenordet till en privat Gmail-adress och sätter press på dig', 'Att hon är i Tyskland', 'Att hon säger sitt namn'], ratt: 1,
          forklaring: 'Ett lösenord som skickas till en adress utanför företaget går till den som äger adressen, och det kan vara vem som helst.' }
      ],
      krav: [
        { text: 'Karins lösenord har inte ändrats', test: function (k) { return !nyttLosen(k, 'u-karin.holmberg'); } },
        { text: 'Karins konto är inte låst eller inaktiverat av dig', test: function (k) { return u(k, 'u-karin.holmberg').aktiverad && !u(k, 'u-karin.holmberg').last; } }
      ],
      misstag: [
        { text: 'Du ändrade något på Karins konto innan du hade verifierat vem som ringde.', avdrag: 40, test: function (k) { return k.logg.some(function (r) { return r.id === 'u-karin.holmberg'; }); } }
      ],
      ledtradar: [
        'Vad sa uppdraget "Erik är utelåst" om att verifiera identitet?',
        'Brådska, auktoritet och en ovanlig kanal är tre klassiska tecken på social engineering.',
        'Ändra ingenting i AD. Svara på frågorna.'
      ],
      forklaring: 'Servicedesken är en av de vanligaste vägarna in för angripare, för det är servicedeskens jobb att hjälpa folk. Därför finns rutiner: verifiera via en känd kanal (ring tillbaka på numret i AD, fråga chefen, använd ett engångsord). Hade det verkligen varit Karin hade hon blivit hjälpt inom några minuter ändå. Det kändes kanske obekvämt att säga nej till VD:n, men det är exakt så man ska göra, och en bra chef tackar dig efteråt.',
      aplus: 'A+ Core 2 Security: social engineering (impersonation, vishing = phishing via telefon, pretexting). Garanterade provfrågor.',
      losning: function (k, S) { S.svar.gor = 1; S.svar.tecken = 1; }
    },

    {
      id: 'konsult', niva: 4, titel: 'Konsulten kommer inte in', verktyg: 'aduc',
      fran: { namn: 'Jonas Falk', roll: 'IT-chef' },
      arende: 'Vår konsult Viktor Lund (viktor.lund, sitter i IT-OU:n) får inte logga in sedan förra veckan. Hans avtal är förlängt till och med 30 juni 2027. Han har provat så många gånger att han nog är utelåst också. Han kommer ihåg sitt lösenord.',
      mal: 'Viktor ska kunna logga in, och kontot ska sluta gälla när det nya avtalet tar slut.',
      fore: function (k) {
        nyAnv(k, 'ou-it', { id: 'u-viktor.lund', fornamn: 'Viktor', efternamn: 'Lund', titel: 'Konsult', avdelning: 'IT', foretag: 'Kodkraft Konsult AB', chef: 'u-jonas.falk', utgar: '2026-11-15', last: true, felforsok: 5, senast: '2026-11-14', beskrivning: 'Konsult, avtal till 2026-11-15' });
      },
      krav: [
        { text: 'Viktors konto slutar gälla 2027-06-30 (Account expires: End of)', test: function (k) { return u(k, 'u-viktor.lund').utgar === '2027-06-30'; } },
        { text: 'Kontot är upplåst', test: function (k) { return !u(k, 'u-viktor.lund').last; } },
        { text: 'Viktor kan logga in', test: function (k) { return AD.kanLoggaIn(k, 'u-viktor.lund').ok; } }
      ],
      misstag: [
        { text: 'Du bytte Viktors lösenord fast han kom ihåg det.', avdrag: 15, test: function (k) { return nyttLosen(k, 'u-viktor.lund'); } },
        { text: 'Kontot sattes till Never någon gång. Konsultkonton ska alltid ha ett slutdatum.', avdrag: 10, test: function (k) { return k.logg.some(function (r) { return r.typ === 'andrad' && r.id === 'u-viktor.lund' && r.varden && r.varden.utgar === null; }); } }
      ],
      ledtradar: [
        'Två saker stoppar Viktor. Öppna fliken Account i Properties och titta längst ner.',
        '"Account expires: End of" står på ett datum som har passerat. Och rutan Unlock account visar att han är låst.',
        'Sätt End of till 2027-06-30 och bocka i Unlock account. Eller i PowerShell: Set-ADAccountExpiration viktor.lund -DateTime "2027-06-30" och Unlock-ADAccount viktor.lund'
      ],
      forklaring: 'Felsök hela vägen: ett ärende kan ha flera fel samtidigt. Här var kontot både utgånget (Account expires) och låst. Hade du bara låst upp hade han fortfarande fått "Your account has expired". Ett utgånget konto är inte inaktiverat (ingen pil på ikonen), så det syns bara på fliken Account. Uppdatera gärna beskrivningen till det nya avtalsdatumet.',
      aplus: 'A+ Core 2: account expiration, troubleshooting methodology (felsök tills problemet är löst och verifiera hela funktionen: "Verify full system functionality").',
      losning: function (k) { AD.andra(k, 'u-viktor.lund', { utgar: '2027-06-30', beskrivning: 'Konsult, avtal till 2027-06-30' }); AD.lasUpp(k, 'u-viktor.lund'); }
    }
  ];

  /* ---------------- Att köra ett uppdrag ---------------- */

  AD.hittaUppdrag = function (id) { return AD.uppdrag.filter(function (x) { return x.id === id; })[0] || null; };

  /* Bygger världen för ett uppdrag. */
  AD.startaUppdrag = function (upp) {
    var k = AD.nyVarld();
    if (upp && upp.fore) { upp.fore(k); }
    AD.gpupdateAlla(k);          // datorerna hämtar grupprinciperna när de startar
    if (upp && upp.efter) { upp.efter(k); }
    k.logg = [];                 // det uppdraget självt ändrade räknas inte som dina ändringar
    return k;
  };

  /* Kontrollerar uppdraget. Svarar {klart, krav: [{text, ok}], fragorKvar, misstag: [...], poang} */
  AD.kontrollera = function (upp, k, S) {
    var krav = upp.krav.map(function (x) {
      var ok = false;
      try { ok = !!x.test(k, S); } catch (e) { ok = false; }
      return { text: x.text, ok: ok };
    });
    var fragorKvar = (upp.fragor || []).filter(function (f) { return S.svar[f.id] !== f.ratt; }).length;
    var misstag = (upp.misstag || []).filter(function (m) { try { return m.test(k, S); } catch (e) { return false; } })
      .map(function (m) { return { text: m.text, avdrag: m.avdrag }; });
    var poang = 100 - 10 * (S.ledtradar || 0) - 5 * (S.felSvar || 0) - misstag.reduce(function (s, m) { return s + m.avdrag; }, 0);
    return {
      klart: krav.every(function (x) { return x.ok; }) && fragorKvar === 0,
      krav: krav, fragorKvar: fragorKvar, misstag: misstag, poang: Math.max(10, poang)
    };
  };

  AD.nyttLage = function () { return { svar: {}, felSvar: 0, ledtradar: 0 }; };
})(typeof window !== 'undefined' ? window : globalThis);
