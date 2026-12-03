/* ============================================================
   servicedesk.js  –  AD-delen av ärendena i Helpdesk-simulatorn
   ============================================================
   Helpdesk-simulatorn (projekt 21) har en "Servicedesk-dag" där
   en del ärenden måste lösas i Active Directory. Då öppnar
   simulatorn det här labbet i en ruta (en iframe) på adressen

       index.html#/servicedesk/sd-last

   och labbet visar BARA serverfönstret DC01, utan ärendetext.
   Samtalet med användaren, teorin och poängen sköts av
   helpdesken. Labbet berättar bara vad du gör i AD och om
   felet är borta.

   Varje ärende här är ett objekt med samma delar som i
   uppdrag.js, men utan texter (de står i helpdesken):

     id          samma id som helpdeskens ärende pekar på (ad: 'sd-last')
     verktyg     vilket verktyg som visas först: aduc, gpmc, filer, ps
     fore(k)     gör världen till ett problem
     krav        det som ska stämma när du är klar: [{text, test(k)}]
     misstag     saker som drar poäng: [{text, avdrag, test(k)}]
     losning(k)  löser ärendet. Används bara av självtesterna.

   Hur pratar de två sidorna med varandra?
   Med window.postMessage. Det är webbläsarens sätt att skicka
   ett meddelande mellan en sida och en ruta i sidan, och det
   fungerar även när filerna öppnas direkt från disken (file://).
   Meddelandet byggs av AD.servicedeskMeddelande() längst ner.
   ============================================================ */
(function (rot) {
  'use strict';
  var AD = rot.AD = rot.AD || {};

  /* ---------------- Små hjälpare (samma idé som i uppdrag.js) ---------------- */

  function u(k, id) { return k.objekt[id]; }
  function i(k, id, gruppId) { return AD.arDirektMedlem(k, id, gruppId); }
  function bitar(k, mapp, anv) { return k.objekt[anv] ? AD.natverkFor(k, mapp, anv) : ''; }
  function kanLasa(k, mapp, anv) { return AD.harBitar(bitar(k, mapp, anv), 'rx'); }
  function kanSkriva(k, mapp, anv) { return AD.harBitar(bitar(k, mapp, anv), 'w'); }
  function nyttLosen(k, id) { return AD.harGjort(k, 'losenord', id); }
  function hittaAnv(k, sam) { return AD.hitta(k, sam, ['user']); }
  function gjordeAdmin(k) {
    return k.logg.some(function (r) { return r.typ === 'medlem+' && AD.ADMINGRUPPER.indexOf(r.grupp) >= 0; });
  }
  function gavPersonRatt(k) {
    return k.logg.some(function (r) { return (r.typ === 'ntfs' || r.typ === 'share') && r.efter && k.objekt[r.vem] && k.objekt[r.vem].typ === 'user'; });
  }
  function grupperUtomDU(k, id) { return AD.medlemAv(k, id).filter(function (g) { return g !== 'g-domainusers'; }); }

  // Ett godkänt tillfälligt lösenord som självtesterna använder.
  var TEMP = 'Tillfalligt-2611!';

  // De vanligaste misstagen, så att de inte behöver skrivas om i varje ärende.
  var ADMIN = { text: 'Någon lades till i en admingrupp. Det behövdes inte (least privilege).', avdrag: 30, test: gjordeAdmin };
  var PERSONRATT = { text: 'En enskild person fick en egen rad på en mapp. Behörigheter ska ges via grupper (AGDLP).', avdrag: 15, test: gavPersonRatt };

  AD.servicedesk = [

    /* 1. Utelåst, men kommer ihåg lösenordet */
    {
      id: 'sd-last', verktyg: 'aduc',
      fore: function (k) { var f = u(k, 'u-fatima.ali'); f.last = true; f.felforsok = 5; },
      krav: [
        { text: 'Fatimas konto är inte längre låst', test: function (k) { return !u(k, 'u-fatima.ali').last; } },
        { text: 'Fatima kan logga in', test: function (k) { return AD.kanLoggaIn(k, 'u-fatima.ali').ok; } }
      ],
      misstag: [
        { text: 'Du bytte Fatimas lösenord fast hon kom ihåg det.', avdrag: 15, test: function (k) { return nyttLosen(k, 'u-fatima.ali'); } },
        ADMIN
      ],
      losning: function (k) { AD.lasUpp(k, 'u-fatima.ali'); }
    },

    /* 2. Glömt lösenordet och låst sig */
    {
      id: 'sd-glomt', verktyg: 'aduc',
      fore: function (k) { var p = u(k, 'u-per.nystrom'); p.last = true; p.felforsok = 5; },
      krav: [
        { text: 'Per har fått ett nytt tillfälligt lösenord', test: function (k) { return nyttLosen(k, 'u-per.nystrom'); } },
        { text: '"User must change password at next logon" är ibockat', test: function (k) { return u(k, 'u-per.nystrom').masteByta; } },
        { text: 'Kontot är upplåst och Per kan logga in', test: function (k) { return !u(k, 'u-per.nystrom').last && AD.kanLoggaIn(k, 'u-per.nystrom').ok; } }
      ],
      misstag: [ADMIN],
      losning: function (k) { AD.aterstallLosenord(k, 'u-per.nystrom', TEMP, true, true); }
    },

    /* 3. Kontot har gått ut (Account expires) */
    {
      id: 'sd-utgatt', verktyg: 'aduc',
      fore: function (k) {
        var m = u(k, 'u-mikael.olsson');
        m.utgar = '2026-11-20';
        m.beskrivning = 'Vikarie. Avtal till och med 2026-11-20';
      },
      krav: [
        { text: 'Mikaels konto gäller till och med 2027-06-30 (Account expires)', test: function (k) { return u(k, 'u-mikael.olsson').utgar === '2027-06-30'; } },
        { text: 'Mikael kan logga in', test: function (k) { return AD.kanLoggaIn(k, 'u-mikael.olsson').ok; } }
      ],
      misstag: [
        { text: 'Du bytte Mikaels lösenord. Det var inget fel på det.', avdrag: 15, test: function (k) { return nyttLosen(k, 'u-mikael.olsson'); } },
        ADMIN
      ],
      losning: function (k) { AD.andra(k, 'u-mikael.olsson', { utgar: '2027-06-30', beskrivning: 'Vikarie. Avtal till och med 2027-06-30' }); }
    },

    /* 4. Hamnade i fel grupp */
    {
      id: 'sd-fel-grupp', verktyg: 'aduc',
      fore: function (k) {
        // En ny kollega "städade" i grupperna i går och tog fel rad.
        var g = k.objekt['g-forsaljning'];
        g.medlemmar = g.medlemmar.filter(function (m) { return m !== 'u-ali.hassan'; });
        k.objekt['g-lager'].medlemmar.push('u-ali.hassan');
      },
      krav: [
        { text: 'Ali kan läsa och spara i \\\\FIL01\\Forsaljning', test: function (k) { return kanSkriva(k, 'm-forsaljning', 'u-ali.hassan'); } },
        { text: 'Ali kommer inte längre åt lagrets mapp \\\\FIL01\\Lager', test: function (k) { return !kanLasa(k, 'm-lager', 'u-ali.hassan'); } },
        { text: 'Ali är med i GG_Forsaljning, som alla andra säljare', test: function (k) { return i(k, 'u-ali.hassan', 'g-forsaljning'); } }
      ],
      misstag: [PERSONRATT, ADMIN],
      losning: function (k) {
        AD.laggTillMedlem(k, 'g-forsaljning', 'u-ali.hassan');
        AD.taBortMedlem(k, 'g-lager', 'u-ali.hassan');
      }
    },

    /* 5. Ny kollega börjar i morgon */
    {
      id: 'sd-ny', verktyg: 'aduc',
      fore: function () {},
      krav: [
        { text: 'Kontot hanna.lindqvist finns i OU:n Försäljning', test: function (k) { var x = hittaAnv(k, 'hanna.lindqvist'); return !!x && x.foralder === 'ou-forsaljning'; } },
        { text: 'Kontot är aktiverat och hon måste byta lösenord vid första inloggningen', test: function (k) { var x = hittaAnv(k, 'hanna.lindqvist'); return !!x && x.aktiverad && x.masteByta; } },
        { text: 'Title: Innesäljare, Department: Försäljning, Manager: Maja Ek', test: function (k) {
          var x = hittaAnv(k, 'hanna.lindqvist');
          return !!x && AD.norm(x.titel) === 'innesäljare' && AD.norm(x.avdelning) === 'försäljning' && x.chef === 'u-maja.ek';
        } },
        { text: 'Hanna är med i GG_Forsaljning och kan spara i \\\\FIL01\\Forsaljning', test: function (k) { var x = hittaAnv(k, 'hanna.lindqvist'); return !!x && i(k, x.id, 'g-forsaljning') && kanSkriva(k, 'm-forsaljning', x.id); } }
      ],
      misstag: [PERSONRATT, ADMIN],
      losning: function (k) {
        var r = AD.skapaAnvandare(k, 'ou-forsaljning', { fornamn: 'Hanna', efternamn: 'Lindqvist', namn: 'Hanna Lindqvist', sam: 'hanna.lindqvist', losen: TEMP, masteByta: true });
        AD.andra(k, r.id, { titel: 'Innesäljare', avdelning: 'Försäljning', chef: 'u-maja.ek' });
        AD.laggTillMedlem(k, 'g-forsaljning', r.id);
      }
    },

    /* 6. Kan öppna men inte spara (fel Domain Local-grupp) */
    {
      id: 'sd-spara', verktyg: 'filer',
      fore: function (k) {
        // Någon flyttade säljarna från "ändra"-gruppen till "läsa"-gruppen.
        k.objekt['g-dl-marknad'].medlemmar = [];
        k.objekt['g-dl-marknad-las'].medlemmar.push('g-forsaljning');
      },
      krav: [
        { text: 'Lisa kan spara i \\\\FIL01\\Marknad', test: function (k) { return kanSkriva(k, 'm-marknad', 'u-lisa.sjoberg'); } },
        { text: 'Ledningen (Karin Holmberg) kan fortfarande bara läsa där', test: function (k) { return kanLasa(k, 'm-marknad', 'u-karin.holmberg') && !kanSkriva(k, 'm-marknad', 'u-karin.holmberg'); } },
        { text: 'Lagret (Kalle Persson) kommer fortfarande inte in', test: function (k) { return !kanLasa(k, 'm-marknad', 'u-kalle.persson'); } }
      ],
      misstag: [PERSONRATT, ADMIN,
        { text: 'Everyone, Authenticated Users eller Domain Users fick skrivrätt i NTFS. Då kan alla ändra i mappen.', avdrag: 25, test: function (k) {
          return AD.mapp(k, 'm-marknad').acl.some(function (a) { return (a.vem === 'S:Everyone' || a.vem === 'S:Authenticated Users' || a.vem === 'g-domainusers') && a.typ === 'tillat' && a.bitar.indexOf('w') >= 0; });
        } }
      ],
      losning: function (k) {
        AD.taBortMedlem(k, 'g-dl-marknad-las', 'g-forsaljning');
        AD.laggTillMedlem(k, 'g-dl-marknad', 'g-forsaljning');
      }
    },

    /* 7. Datorn litar inte på domänen */
    {
      id: 'sd-trust', verktyg: 'aduc',
      fore: function (k) { k.objekt['d-pc-lager01'].fortroende = false; },
      krav: [
        { text: 'Datorkontot PC-LAGER01 har återställts (Reset Account)', test: function (k) { return AD.harGjort(k, 'datorAterstalld', 'd-pc-lager01'); } },
        { text: 'Datorkontot finns kvar, är aktiverat och ligger i Stationära', test: function (k) { var d = k.objekt['d-pc-lager01']; return !!d && d.aktiverad && d.foralder === 'ou-stationara'; } }
      ],
      misstag: [
        { text: 'Du tog bort datorkontot. Det skapas om vid rejoin, men i fel OU (Computers) och utan sina grupper.', avdrag: 20, test: function (k) { return AD.harGjort(k, 'borttagen', 'd-pc-lager01'); } },
        { text: 'Du bytte Linneas lösenord. Det var datorn, inte hennes konto, som var problemet.', avdrag: 10, test: function (k) { return nyttLosen(k, 'u-linnea.berggren'); } }
      ],
      losning: function (k) { AD.aterstallDator(k, 'd-pc-lager01'); }
    },

    /* 8. Säkerhetsincident: kontot för någon som slutat används */
    {
      id: 'sd-intrang', verktyg: 'aduc',
      fore: function (k) {
        var o = u(k, 'u-oskar.dahl');
        o.senast = '2026-11-23';
        o.beskrivning = 'Sista arbetsdag 2026-10-31';
      },
      krav: [
        { text: 'Oskars konto finns kvar men är inaktiverat (Disabled)', test: function (k) { return !!u(k, 'u-oskar.dahl') && !u(k, 'u-oskar.dahl').aktiverad; } },
        { text: 'Lösenordet är bytt, så att det läckta lösenordet inte fungerar', test: function (k) { return nyttLosen(k, 'u-oskar.dahl'); } },
        { text: 'Kontot ligger i OU:n Slutat', test: function (k) { return !!u(k, 'u-oskar.dahl') && u(k, 'u-oskar.dahl').foralder === 'ou-slutat'; } },
        { text: 'Oskar är inte med i några grupper (utom Domain Users)', test: function (k) { return !!u(k, 'u-oskar.dahl') && grupperUtomDU(k, 'u-oskar.dahl').length === 0; } }
      ],
      misstag: [
        { text: 'Du tog bort Oskars konto. Då försvinner spåren som behövs för att utreda intrånget, och hans filer blir "Account Unknown".', avdrag: 25, test: function (k) { return AD.harGjort(k, 'borttagen', 'u-oskar.dahl'); } },
        ADMIN
      ],
      losning: function (k) {
        AD.satAktiverad(k, 'u-oskar.dahl', false);
        AD.aterstallLosenord(k, 'u-oskar.dahl', TEMP, false, false);
        AD.flytta(k, 'u-oskar.dahl', 'ou-slutat');
        grupperUtomDU(k, 'u-oskar.dahl').forEach(function (g) { AD.taBortMedlem(k, g, 'u-oskar.dahl'); });
      }
    }
  ];

  AD.hittaServicedesk = function (id) { return AD.servicedesk.filter(function (x) { return x.id === id; })[0] || null; };

  /* ============================================================
     Loggen i klartext
     ============================================================
     Varje ändring i labbet blir en rad i k.logg (se katalog.js).
     Här görs raden om till svenska, så att helpdeskens logg kan
     visa vad du gjorde, t.ex. "Låste upp Fatima Ali". */

  function namn(k, id) {
    var o = k.objekt[id];
    return o ? o.namn : String(id || '');
  }
  function mappNamn(k, id) { var m = AD.mapp(k, id); return m ? '\\\\FIL01\\' + m.namn : String(id); }

  // Fälten i Properties, med namnen som står i Windows.
  var FALT = {
    beskrivning: 'Description', utgar: 'Account expires', titel: 'Title', avdelning: 'Department', chef: 'Manager',
    masteByta: 'User must change password', aldrigUtgar: 'Password never expires', kanInteByta: 'User cannot change password',
    telefon: 'Telephone', epost: 'E-mail', kontor: 'Office', fornamn: 'First name', efternamn: 'Last name', upn: 'User logon name'
  };

  var TEXTER = {
    losenord: function (k, r) { return 'Satte ett nytt lösenord på ' + namn(k, r.id) + (r.masteByta ? ' (måste bytas vid inloggning)' : ''); },
    upplast: function (k, r) { return 'Låste upp kontot ' + namn(k, r.id); },
    aktiverad: function (k, r) { return 'Aktiverade ' + namn(k, r.id); },
    inaktiverad: function (k, r) { return 'Inaktiverade ' + namn(k, r.id); },
    flyttad: function (k, r) { return 'Flyttade ' + namn(k, r.id) + ' till ' + namn(k, r.till); },
    borttagen: function (k, r) { return 'TOG BORT ' + (r.namn || r.id); },
    'medlem+': function (k, r) { return 'La till ' + namn(k, r.id) + ' i gruppen ' + namn(k, r.grupp); },
    'medlem-': function (k, r) { return 'Tog bort ' + namn(k, r.id) + ' ur gruppen ' + namn(k, r.grupp); },
    andrad: function (k, r) { return 'Ändrade ' + (r.falt || []).map(function (f) { return FALT[f] || f; }).join(', ') + ' på ' + namn(k, r.id); },
    namn: function (k, r) { return 'Bytte namn på ' + r.fran + ' till ' + namn(k, r.id); },
    skapad: function (k, r) { return 'Skapade ' + ({ user: 'användaren', group: 'gruppen', ou: 'OU:n', computer: 'datorn' }[r.typAv] || '') + ' ' + namn(k, r.id); },
    datorAterstalld: function (k, r) { return 'Återställde datorkontot ' + namn(k, r.id) + ' (Reset Account)'; },
    ntfs: function (k, r) { return 'Ändrade NTFS-behörigheten för ' + namn(k, r.vem) + ' på ' + mappNamn(k, r.id); },
    share: function (k, r) { return 'Ändrade delningsbehörigheten för ' + namn(k, r.vem) + ' på ' + mappNamn(k, r.id); },
    arvAv: function (k, r) { return 'Stängde av arv på ' + mappNamn(k, r.id); },
    arvPa: function (k, r) { return 'Slog på arv på ' + mappNamn(k, r.id); },
    delad: function (k, r) { return 'Delade ' + mappNamn(k, r.id); },
    odelad: function (k, r) { return 'Slutade dela ' + mappNamn(k, r.id); },
    nyMapp: function (k, r) { return 'Skapade mappen ' + mappNamn(k, r.id); },
    gpupdate: function (k, r) { return 'Körde gpupdate på ' + namn(k, r.id); }
  };

  /* Kommandon i PowerShell som bara TITTAR (ändrar inget). */
  var TITTAR = /^(get-|search-|gpresult|help|test-)/i;

  /* Gör om en rad i k.logg till {andrar, text}, eller null om den
     inte ska visas (t.ex. ett PowerShell-kommando som ändrade något:
     själva ändringen har då redan en egen rad). */
  AD.servicedeskRad = function (k, r) {
    if (r.typ === 'ps') {
      return TITTAR.test(r.rad) ? { andrar: false, text: 'PowerShell: ' + r.rad } : null;
    }
    var f = TEXTER[r.typ];
    if (f) { return { andrar: true, text: f(k, r) }; }
    if (/^gpo/.test(r.typ)) { return { andrar: true, text: 'Ändrade en grupprincip (' + r.typ.replace(/^gpo/, '') + ')' }; }
    return { andrar: true, text: 'Ändrade något i AD (' + r.typ + ')' };
  };

  /* Bygger meddelandet som skickas till helpdesken.
     fran = hur många rader i k.logg som redan är skickade.
     tittar = extra rader om något du tittade på (t.ex. "Properties: Fatima Ali"). */
  AD.servicedeskMeddelande = function (scen, k, fran, tittar) {
    var rader = (tittar || []).map(function (t) { return { andrar: false, text: t }; });
    k.logg.slice(fran || 0).forEach(function (r) {
      var x = AD.servicedeskRad(k, r);
      if (x) { rader.push(x); }
    });
    var r = AD.kontrollera({ krav: scen.krav, misstag: scen.misstag || [], fragor: [] }, k, AD.nyttLage());
    return {
      kalla: 'ad-labbet', typ: 'status', id: scen.id, rader: rader,
      status: { klart: r.klart, krav: r.krav, misstag: r.misstag }
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
