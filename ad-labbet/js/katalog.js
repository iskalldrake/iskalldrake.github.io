/* ============================================================
   katalog.js  –  själva Active Directory: domänen och allt i den
   ============================================================
   Active Directory (AD) är en stor katalog, ungefär som en
   telefonkatalog för ett företag. Där finns:

     user       ett användarkonto (en person som loggar in)
     group      en grupp. Man ger behörigheter till grupper,
                inte till enskilda personer
     computer   ett datorkonto (varje dator i domänen har ett)
     OU         Organizational Unit, en mapp i katalogen. Man kan
                koppla grupprinciper (GPO) till en OU
     container  en "vanlig" mapp, t.ex. Users och Computers.
                Till en container går det INTE att koppla GPO:er

   Allt ligger i ett enda objekt, världen, som kallas k (katalog).
   Ingenting i den här filen rör webbsidan, så samma kod används
   av självtestet i terminalen (node verktyg/sjalvtest.js).

   Varje ändring skrivs i k.logg. Uppdragen läser loggen för att
   se VAD du gjorde, t.ex. om du raderade ett konto i stället för
   att inaktivera det.
   ============================================================ */
(function (rot) {
  'use strict';
  var AD = rot.AD = rot.AD || {};

  /* Labbets klocka står still: måndag 23 november 2026 kl 08.15.
     Då blir uppdragen likadana varje gång (t.ex. "inte inloggad på 90 dagar"). */
  AD.NU = new Date('2026-11-23T08:15:00');

  AD.DOMAN = {
    namn: 'oresund.local',       // domänens DNS-namn
    netbios: 'ORESUND',          // det gamla korta namnet: ORESUND\erik.holm
    dn: 'DC=oresund,DC=local',   // samma namn skrivet som Distinguished Name
    sid: 'S-1-5-21-3623811015-3361044348-30300820'
  };

  /* Specialidentiteter. De finns inte som objekt i katalogen men kan stå i
     behörighetslistor och i GPO:ers Security Filtering. */
  AD.SPECIAL = {
    'S:Everyone': 'Everyone',
    'S:Authenticated Users': 'Authenticated Users',
    'S:SYSTEM': 'SYSTEM',
    'S:CREATOR OWNER': 'CREATOR OWNER'
  };

  /* ---------------- Små hjälpare ---------------- */

  function dag(text) { return new Date(text + 'T08:00:00'); }
  AD.dag = dag;

  /* Datum som text på svenska: 2026-11-23 */
  AD.datumText = function (d) {
    if (!d) { return ''; }
    if (typeof d === 'string') { d = new Date(d); }
    var m = d.getMonth() + 1, dd = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (dd < 10 ? '0' : '') + dd;
  };

  /* Gör om text till jämförbar form: små bokstäver, inga mellanslag runt.
     AD bryr sig inte om stora eller små bokstäver i namn. */
  function norm(t) { return String(t == null ? '' : t).trim().toLowerCase(); }
  AD.norm = norm;

  /* ============================================================
     ATT SKAPA VÄRLDEN
     ============================================================ */

  function nyttId(k) { k.nasta += 1; return 'o' + k.nasta; }

  function lagg(k, obj) {
    obj.id = obj.id || nyttId(k);
    k.rid += 1;
    obj.sid = AD.DOMAN.sid + '-' + k.rid;          // varje objekt får ett eget SID
    obj.guid = guid(k.rid);
    obj.skapad = obj.skapad || AD.datumText(AD.NU);
    k.objekt[obj.id] = obj;
    return obj;
  }

  /* Ett låtsas-GUID som ser äkta ut men alltid blir samma. */
  function guid(n) {
    var h = ((n * 2654435761) >>> 0).toString(16);
    while (h.length < 8) { h = '0' + h; }
    return h + '-4f1c-' + (1000 + n % 9000) + '-a' + ('00' + (n % 1000)).slice(-3) + '-0050568' + h.slice(0, 5);
  }

  /* Bygger låtsasföretaget Öresundskontoret AB (samma företag som i
     Helpdesk-simulatorn, projekt 21). Varje uppdrag börjar med en ny
     kopia av den här världen och ändrar sedan lite i den. */
  AD.nyVarld = function () {
    var k = {
      objekt: {}, nasta: 0, rid: 1100, logg: [], rot: 'doman',
      klienter: {},       // vad varje dator har fått av grupprinciperna (gpo.js)
      filer: null,        // filservern FIL01 (filer.js)
      gpo: null           // grupprinciperna (gpo.js)
    };
    lagg(k, { id: 'doman', typ: 'domain', namn: AD.DOMAN.namn, foralder: null });

    // Standardmapparna som finns i alla domäner
    lagg(k, { id: 'c-builtin', typ: 'builtin', namn: 'Builtin', foralder: 'doman', beskrivning: 'Built-in local groups' });
    lagg(k, { id: 'c-computers', typ: 'container', namn: 'Computers', foralder: 'doman', beskrivning: 'Default container for upgraded computer accounts' });
    lagg(k, { id: 'ou-dc', typ: 'ou', namn: 'Domain Controllers', foralder: 'doman', skyddad: true, beskrivning: 'Default container for domain controllers' });
    lagg(k, { id: 'c-users', typ: 'container', namn: 'Users', foralder: 'doman', beskrivning: 'Default container for upgraded user accounts' });

    // Inbyggda grupper (Builtin). De är Domain Local och används på servrarna.
    grupp(k, 'g-administrators', 'c-builtin', 'Administrators', 'DomainLocal', 'Security', 'Administrators have complete and unrestricted access to the computer/domain');
    grupp(k, 'g-users', 'c-builtin', 'Users', 'DomainLocal', 'Security', 'Users are prevented from making accidental or intentional system-wide changes');
    grupp(k, 'g-accountops', 'c-builtin', 'Account Operators', 'DomainLocal', 'Security', 'Members can administer domain user and group accounts');
    grupp(k, 'g-printops', 'c-builtin', 'Print Operators', 'DomainLocal', 'Security', 'Members can administer printers installed on domain controllers');
    grupp(k, 'g-backupops', 'c-builtin', 'Backup Operators', 'DomainLocal', 'Security', 'Backup Operators can override security restrictions for the sole purpose of backing up or restoring files');
    grupp(k, 'g-rdusers', 'c-builtin', 'Remote Desktop Users', 'DomainLocal', 'Security', 'Members in this group are granted the right to logon remotely');

    // Standardgrupperna i Users
    grupp(k, 'g-domainadmins', 'c-users', 'Domain Admins', 'Global', 'Security', 'Designated administrators of the domain');
    grupp(k, 'g-enterpriseadmins', 'c-users', 'Enterprise Admins', 'Universal', 'Security', 'Designated administrators of the enterprise');
    grupp(k, 'g-domainusers', 'c-users', 'Domain Users', 'Global', 'Security', 'All domain users');
    grupp(k, 'g-domaincomputers', 'c-users', 'Domain Computers', 'Global', 'Security', 'All workstations and servers joined to the domain');
    grupp(k, 'g-domainguests', 'c-users', 'Domain Guests', 'Global', 'Security', 'All domain guests');
    grupp(k, 'g-helpdesk', 'c-users', 'Helpdesk', 'Global', 'Security', 'Får återställa lösenord och låsa upp konton (delegerat)');

    // Domain Admins och Enterprise Admins ligger i Administrators, Domain Users i Users.
    // Det är därför en Domain Admin är administratör på alla servrar.
    k.objekt['g-administrators'].medlemmar = ['g-domainadmins', 'g-enterpriseadmins'];
    k.objekt['g-users'].medlemmar = ['g-domainusers'];
    k.objekt['g-accountops'].medlemmar = [];

    anv(k, 'c-users', { id: 'u-administrator', fornamn: '', efternamn: '', namn: 'Administrator', sam: 'Administrator', beskrivning: 'Built-in account for administering the computer/domain', aldrigUtgar: true, senast: '2026-11-20' });
    anv(k, 'c-users', { id: 'u-guest', fornamn: '', efternamn: '', namn: 'Guest', sam: 'Guest', beskrivning: 'Built-in account for guest access to the computer/domain', aktiverad: false, senast: null, aldrigUtgar: true });
    anv(k, 'c-users', { id: 'u-krbtgt', fornamn: '', efternamn: '', namn: 'krbtgt', sam: 'krbtgt', beskrivning: 'Key Distribution Center Service Account', aktiverad: false, senast: null });
    k.objekt['g-domainadmins'].medlemmar = ['u-administrator'];
    k.objekt['g-enterpriseadmins'].medlemmar = ['u-administrator'];

    // Företagets egna OU:er
    ou(k, 'ou-oresund', 'doman', 'Öresund', 'Öresundskontoret AB');
    ou(k, 'ou-anvandare', 'ou-oresund', 'Användare', 'Alla anställda');
    ou(k, 'ou-ekonomi', 'ou-anvandare', 'Ekonomi');
    ou(k, 'ou-forsaljning', 'ou-anvandare', 'Försäljning');
    ou(k, 'ou-it', 'ou-anvandare', 'IT');
    ou(k, 'ou-lager', 'ou-anvandare', 'Lager');
    ou(k, 'ou-ledning', 'ou-anvandare', 'Ledning');
    ou(k, 'ou-datorer', 'ou-oresund', 'Datorer', 'Alla klientdatorer');
    ou(k, 'ou-barbara', 'ou-datorer', 'Bärbara', 'Laptops');
    ou(k, 'ou-stationara', 'ou-datorer', 'Stationära', 'Stationära datorer');
    ou(k, 'ou-grupper', 'ou-oresund', 'Grupper', 'Behörighetsgrupper');
    ou(k, 'ou-servrar', 'ou-oresund', 'Servrar');
    ou(k, 'ou-slutat', 'ou-oresund', 'Slutat', 'Inaktiverade konton för personer som har slutat');
    ou(k, 'ou-admin', 'ou-oresund', 'Adminkonton', 'Separata konton för administratörer');

    // Grupperna. Namnen följer en vanlig regel:
    //   GG_ = Global Group, här hamnar PERSONERNA (efter avdelning/roll)
    //   DL_ = Domain Local group, den här får BEHÖRIGHETEN på en mapp
    // Det kallas AGDLP: Accounts -> Global -> Domain Local -> Permissions.
    grupp(k, 'g-ekonomi', 'ou-grupper', 'GG_Ekonomi', 'Global', 'Security', 'Alla på ekonomi');
    grupp(k, 'g-forsaljning', 'ou-grupper', 'GG_Forsaljning', 'Global', 'Security', 'Alla på försäljning');
    grupp(k, 'g-it', 'ou-grupper', 'GG_IT', 'Global', 'Security', 'Alla på IT');
    grupp(k, 'g-lager', 'ou-grupper', 'GG_Lager', 'Global', 'Security', 'Alla på lagret');
    grupp(k, 'g-ledning', 'ou-grupper', 'GG_Ledning', 'Global', 'Security', 'Ledningsgruppen');
    grupp(k, 'g-lon', 'ou-grupper', 'GG_Lon', 'Global', 'Security', 'Får se lönefiler');
    grupp(k, 'g-praktikanter', 'ou-grupper', 'GG_Praktikanter', 'Global', 'Security', 'Praktikanter (får inte ändra i Gemensam)');
    grupp(k, 'g-ekonomi-alla', 'ou-grupper', 'Ekonomi-alla', 'Global', 'Distribution', 'E-postlista: ekonomi@oresund.se');
    grupp(k, 'g-alla', 'ou-grupper', 'Alla-anstallda', 'Universal', 'Distribution', 'E-postlista: alla@oresund.se');

    grupp(k, 'g-dl-ekonomi', 'ou-grupper', 'DL_Ekonomi_Andra', 'DomainLocal', 'Security', 'Modify på \\\\FIL01\\Ekonomi');
    grupp(k, 'g-dl-forsaljning', 'ou-grupper', 'DL_Forsaljning_Andra', 'DomainLocal', 'Security', 'Modify på \\\\FIL01\\Forsaljning');
    grupp(k, 'g-dl-lager', 'ou-grupper', 'DL_Lager_Andra', 'DomainLocal', 'Security', 'Modify på \\\\FIL01\\Lager');
    grupp(k, 'g-dl-gemensam', 'ou-grupper', 'DL_Gemensam_Andra', 'DomainLocal', 'Security', 'Modify på \\\\FIL01\\Gemensam');
    grupp(k, 'g-dl-marknad-las', 'ou-grupper', 'DL_Marknad_Las', 'DomainLocal', 'Security', 'Read på \\\\FIL01\\Marknad');
    grupp(k, 'g-dl-marknad', 'ou-grupper', 'DL_Marknad_Andra', 'DomainLocal', 'Security', 'Modify på \\\\FIL01\\Marknad');
    grupp(k, 'g-dl-projekt', 'ou-grupper', 'DL_Projekt_Andra', 'DomainLocal', 'Security', 'Modify på \\\\FIL01\\Projekt');
    grupp(k, 'g-dl-praktikant-nekas', 'ou-grupper', 'DL_Gemensam_NekaSkriv', 'DomainLocal', 'Security', 'Deny Write på \\\\FIL01\\Gemensam');

    // Global-grupperna läggs i Domain Local-grupperna (G i DL)
    k.objekt['g-dl-ekonomi'].medlemmar = ['g-ekonomi'];
    k.objekt['g-dl-forsaljning'].medlemmar = ['g-forsaljning'];
    k.objekt['g-dl-lager'].medlemmar = ['g-lager'];
    k.objekt['g-dl-gemensam'].medlemmar = ['g-domainusers'];
    k.objekt['g-dl-marknad'].medlemmar = ['g-forsaljning'];
    k.objekt['g-dl-marknad-las'].medlemmar = ['g-ledning'];
    k.objekt['g-dl-projekt'].medlemmar = ['g-forsaljning', 'g-ledning'];
    k.objekt['g-dl-praktikant-nekas'].medlemmar = ['g-praktikanter'];
    k.objekt['g-alla'].medlemmar = ['g-domainusers'];

    // De anställda. senast = senaste inloggning, dator = datorn de brukar sitta vid.
    var A = [
      ['ou-ekonomi', 'Anna', 'Berg', 'Ekonomichef', 'Ekonomi', ['g-ekonomi', 'g-ekonomi-alla', 'g-lon'], 'PC-EK01', '0410-555 101'],
      ['ou-ekonomi', 'Erik', 'Holm', 'Redovisningsekonom', 'Ekonomi', ['g-ekonomi', 'g-ekonomi-alla'], 'PC-EK02', '0410-555 102'],
      ['ou-ekonomi', 'Sara', 'Lund', 'Löneadministratör', 'Ekonomi', ['g-ekonomi', 'g-ekonomi-alla', 'g-lon'], 'PC-EK03', '0410-555 103'],
      ['ou-ekonomi', 'Per', 'Nyström', 'Controller', 'Ekonomi', ['g-ekonomi', 'g-ekonomi-alla'], 'PC-EK04', '0410-555 104'],
      ['ou-forsaljning', 'Maja', 'Ek', 'Säljchef', 'Försäljning', ['g-forsaljning'], 'LT-SALJ01', '0410-555 201'],
      ['ou-forsaljning', 'Oskar', 'Dahl', 'Säljare', 'Försäljning', ['g-forsaljning'], 'LT-SALJ02', '0410-555 202'],
      ['ou-forsaljning', 'Lisa', 'Sjöberg', 'Säljare', 'Försäljning', ['g-forsaljning'], 'LT-SALJ03', '0410-555 203'],
      ['ou-forsaljning', 'Ali', 'Hassan', 'Säljare', 'Försäljning', ['g-forsaljning'], 'LT-SALJ04', '0410-555 204'],
      ['ou-forsaljning', 'Emma', 'Wik', 'Innesäljare', 'Försäljning', ['g-forsaljning'], 'LT-SALJ05', '0410-555 205'],
      ['ou-it', 'Jonas', 'Falk', 'IT-chef', 'IT', ['g-it'], 'LT-IT01', '0410-555 301'],
      ['ou-it', 'Nora', 'Strand', 'IT-tekniker', 'IT', ['g-it', 'g-helpdesk'], 'LT-IT02', '0410-555 302'],
      ['ou-lager', 'Kalle', 'Persson', 'Lagerchef', 'Lager', ['g-lager'], 'PC-LAGER01', '0410-555 401'],
      ['ou-lager', 'Fatima', 'Ali', 'Lagerarbetare', 'Lager', ['g-lager'], 'PC-LAGER02', '0410-555 402'],
      ['ou-lager', 'Mikael', 'Olsson', 'Lagerarbetare', 'Lager', ['g-lager'], 'PC-LAGER02', '0410-555 403'],
      ['ou-lager', 'Linnea', 'Berggren', 'Lagerarbetare', 'Lager', ['g-lager'], 'PC-LAGER01', '0410-555 404'],
      ['ou-ledning', 'Karin', 'Holmberg', 'VD', 'Ledning', ['g-ledning', 'g-lon'], 'LT-VD01', '0410-555 001'],
      ['ou-ledning', 'Lars', 'Ek', 'HR-chef', 'Ledning', ['g-ledning', 'g-lon'], 'LT-HR01', '0410-555 002']
    ];
    A.forEach(function (r) {
      var sam = AD.gorSam(r[1], r[2]);
      var u = anv(k, r[0], {
        id: 'u-' + sam, fornamn: r[1], efternamn: r[2], titel: r[3], avdelning: r[4],
        dator: r[6], telefon: r[7], epost: sam + '@oresund.se', foretag: 'Öresundskontoret AB',
        kontor: r[4] === 'Lager' ? 'Lagret, Hamngatan 4' : 'Kontoret, Storgatan 12'
      });
      r[5].forEach(function (g) { k.objekt[g].medlemmar.push(u.id); });
    });
    // Cheferna (Manager på fliken Organization)
    ['u-erik.holm', 'u-sara.lund', 'u-per.nystrom'].forEach(function (id) { k.objekt[id].chef = 'u-anna.berg'; });
    ['u-oskar.dahl', 'u-lisa.sjoberg', 'u-ali.hassan', 'u-emma.wik'].forEach(function (id) { k.objekt[id].chef = 'u-maja.ek'; });
    ['u-fatima.ali', 'u-mikael.olsson', 'u-linnea.berggren'].forEach(function (id) { k.objekt[id].chef = 'u-kalle.persson'; });
    ['u-nora.strand'].forEach(function (id) { k.objekt[id].chef = 'u-jonas.falk'; });
    ['u-anna.berg', 'u-maja.ek', 'u-jonas.falk', 'u-kalle.persson', 'u-lars.ek'].forEach(function (id) { k.objekt[id].chef = 'u-karin.holmberg'; });

    // Jonas har ett SEPARAT adminkonto. Det vanliga kontot har inga adminrättigheter,
    // så att ett virus i hans mejl inte får Domain Admin-behörighet.
    var adm = anv(k, 'ou-admin', { id: 'u-adm.jonas', fornamn: 'Jonas', efternamn: 'Falk (admin)', namn: 'adm Jonas Falk', sam: 'adm.jonas', beskrivning: 'Adminkonto för Jonas Falk. Används bara vid behov.', senast: '2026-11-19' });
    k.objekt['g-domainadmins'].medlemmar.push(adm.id);

    // En mall: ett inaktiverat konto som man kopierar (högerklick > Copy...) när
    // någon ny börjar på ekonomi. Då får den nya personen rätt grupper direkt.
    var mall = anv(k, 'ou-ekonomi', { id: 'u-mall.ekonomi', fornamn: 'Mall', efternamn: 'Ekonomi', namn: '_Mall Ekonomi', sam: '_mall.ekonomi', avdelning: 'Ekonomi', foretag: 'Öresundskontoret AB', beskrivning: 'MALL: kopiera för nyanställda på ekonomi. Ska vara inaktiverad.', aktiverad: false, senast: null });
    k.objekt['g-ekonomi'].medlemmar.push(mall.id);
    k.objekt['g-ekonomi-alla'].medlemmar.push(mall.id);

    // Datorkontona
    dator(k, 'ou-dc', 'DC01', 'Windows Server 2022 Datacenter', 'Domänkontrollant');
    dator(k, 'ou-servrar', 'FIL01', 'Windows Server 2022 Standard', 'Filserver');
    ['PC-EK01', 'PC-EK02', 'PC-EK03', 'PC-EK04', 'PC-LAGER01', 'PC-LAGER02'].forEach(function (n) { dator(k, 'ou-stationara', n, 'Windows 11 Pro'); });
    ['LT-SALJ01', 'LT-SALJ02', 'LT-SALJ03', 'LT-SALJ04', 'LT-SALJ05', 'LT-IT01', 'LT-IT02', 'LT-VD01', 'LT-HR01'].forEach(function (n) { dator(k, 'ou-barbara', n, 'Windows 11 Pro'); });

    // Filservern och grupprinciperna byggs i sina egna filer
    if (AD.nyFilserver) { k.filer = AD.nyFilserver(k); }
    if (AD.nyaGpoer) { k.gpo = AD.nyaGpoer(k); }
    if (AD.gpupdateAlla) { AD.gpupdateAlla(k); }
    k.logg = [];          // det som hände när världen byggdes räknas inte
    return k;
  };

  /* Användarnamn enligt företagets regel: fornamn.efternamn, utan å, ä, ö.
     Max 20 tecken (gränsen för "pre-Windows 2000"-namnet). */
  AD.gorSam = function (fornamn, efternamn) {
    var t = (fornamn + '.' + efternamn).toLowerCase()
      .replace(/[åä]/g, 'a').replace(/ö/g, 'o').replace(/é/g, 'e').replace(/ü/g, 'u')
      .replace(/[^a-z0-9.\-]/g, '');
    return t.slice(0, 20);
  };

  function ou(k, id, foralder, namn, beskrivning) {
    return lagg(k, { id: id, typ: 'ou', namn: namn, foralder: foralder, beskrivning: beskrivning || '', skyddad: true });
  }

  function grupp(k, id, foralder, namn, omfang, sort, beskrivning) {
    return lagg(k, {
      id: id, typ: 'group', namn: namn, sam: namn, foralder: foralder,
      omfang: omfang,       // Group scope: Global, DomainLocal eller Universal
      sort: sort,           // Group type: Security (behörigheter) eller Distribution (bara e-post)
      beskrivning: beskrivning || '', medlemmar: [], epost: ''
    });
  }

  function anv(k, foralder, d) {
    var sam = d.sam || AD.gorSam(d.fornamn, d.efternamn);
    var u = {
      id: d.id, typ: 'user', foralder: foralder,
      fornamn: d.fornamn || '', efternamn: d.efternamn || '', initialer: d.initialer || '',
      namn: d.namn || (d.fornamn + ' ' + d.efternamn).trim(),
      visningsnamn: d.visningsnamn || d.namn || (d.fornamn + ' ' + d.efternamn).trim(),
      sam: sam, upn: d.upn || (sam + '@' + AD.DOMAN.namn),
      beskrivning: d.beskrivning || '', kontor: d.kontor || '', telefon: d.telefon || '', epost: d.epost || '',
      titel: d.titel || '', avdelning: d.avdelning || '', foretag: d.foretag || '', chef: d.chef || null,
      aktiverad: d.aktiverad !== false,     // Account is disabled = aktiverad false
      last: !!d.last,                       // Låst (Locked out) efter för många fel lösenord
      felforsok: d.felforsok || 0,          // badPwdCount
      masteByta: !!d.masteByta,             // User must change password at next logon
      kanInteByta: !!d.kanInteByta,         // User cannot change password
      aldrigUtgar: !!d.aldrigUtgar,         // Password never expires
      utgar: d.utgar || null,               // Account expires: null = Never, annars ett datum
      losen: d.losen || 'Sommar2026!',      // Låtsaslösenordet (sparas bara i labbet!)
      losenSatt: d.losenSatt || '2026-10-01',
      senast: d.senast === undefined ? '2026-11-20' : d.senast,   // senaste inloggning (lastLogonTimestamp)
      hemBokstav: d.hemBokstav || '', hemSokvag: d.hemSokvag || '',
      dator: d.dator || ''
    };
    return lagg(k, u);
  }

  function dator(k, foralder, namn, os, beskrivning) {
    return lagg(k, {
      id: 'd-' + namn.toLowerCase(), typ: 'computer', namn: namn, sam: namn + '$', foralder: foralder,
      os: os || 'Windows 11 Pro', beskrivning: beskrivning || '', aktiverad: true,
      fortroende: true,       // false = "The trust relationship ... failed"
      dnsNamn: namn.toLowerCase() + '.' + AD.DOMAN.namn
    });
  }

  AD.intern = { anv: anv, grupp: grupp, ou: ou, dator: dator };

  /* ============================================================
     ATT HITTA SAKER
     ============================================================ */

  AD.obj = function (k, id) { return k.objekt[id] || null; };

  AD.barn = function (k, id) {
    var ut = [];
    Object.keys(k.objekt).forEach(function (n) { if (k.objekt[n].foralder === id) { ut.push(k.objekt[n]); } });
    return ut;
  };

  AD.arBehallare = function (o) { return !!o && (o.typ === 'domain' || o.typ === 'ou' || o.typ === 'container' || o.typ === 'builtin'); };

  /* Alla objekt i en viss behållare och allt under den. */
  AD.allaUnder = function (k, id) {
    var ut = [];
    (function gaNer(x) {
      AD.barn(k, x).forEach(function (b) { ut.push(b); if (AD.arBehallare(b)) { gaNer(b.id); } });
    })(id);
    return ut;
  };

  /* Distinguished Name, objektets fullständiga "adress" i katalogen.
     Läses baklänges: CN=Erik Holm,OU=Ekonomi,OU=Användare,OU=Öresund,DC=oresund,DC=local
     betyder domänen oresund.local > OU Öresund > OU Användare > OU Ekonomi > Erik Holm.
     OU= för Organizational Units, CN= (Common Name) för allt annat. */
  AD.dn = function (k, id) {
    var o = k.objekt[id];
    if (!o) { return ''; }
    if (o.typ === 'domain') { return AD.DOMAN.dn; }
    var del = (o.typ === 'ou' ? 'OU=' : 'CN=') + String(o.namn).replace(/,/g, '\\,');
    return del + ',' + AD.dn(k, o.foralder);
  };

  /* Canonical name, samma sak framifrån: oresund.local/Öresund/Användare/Ekonomi */
  AD.sokvag = function (k, id) {
    var delar = [];
    var o = k.objekt[id];
    while (o) { delar.unshift(o.namn); o = o.foralder ? k.objekt[o.foralder] : null; }
    return delar.join('/');
  };

  /* Hitta ett objekt på användarnamn, namn, UPN, DN eller SID. Det är så man kan skriva
     i PowerShell (Get-ADUser erik.holm) och i rutan "Enter the object names to select". */
  AD.hitta = function (k, text, typer) {
    var t = norm(text).replace(/^oresund\\/, '');
    if (!t) { return null; }
    var traff = null;
    Object.keys(k.objekt).some(function (id) {
      var o = k.objekt[id];
      if (typer && typer.indexOf(o.typ) < 0) { return false; }
      if (norm(o.sam) === t || norm(o.sam) === t + '$' || norm(o.namn) === t || norm(o.upn) === t ||
          norm(AD.dn(k, id)) === t || norm(o.sid) === t || norm(o.guid) === t) { traff = o; return true; }
      return false;
    });
    return traff;
  };

  /* Sök som i ADUC:s Find: allt vars namn, användarnamn eller beskrivning innehåller texten. */
  AD.sok = function (k, text) {
    var t = norm(text);
    return Object.keys(k.objekt).map(function (id) { return k.objekt[id]; }).filter(function (o) {
      if (o.typ === 'domain') { return false; }
      return norm(o.namn).indexOf(t) >= 0 || norm(o.sam).indexOf(t) >= 0 ||
        norm(o.beskrivning).indexOf(t) >= 0 || norm(o.visningsnamn).indexOf(t) >= 0;
    });
  };

  /* Namn på en identitet (objekt eller specialidentitet), som det visas i listor. */
  AD.namnPa = function (k, id) {
    if (AD.SPECIAL[id]) { return AD.SPECIAL[id]; }
    var o = k.objekt[id];
    if (!o) { return 'Account Unknown (' + id + ')'; }   // ett raderat objekt lämnar ett okänt SID kvar
    if (o.typ === 'user') { return o.namn + ' (' + o.sam + '@' + AD.DOMAN.namn + ')'; }
    if (o.typ === 'group' && o.foralder === 'c-builtin') { return o.namn + ' (FIL01\\' + o.namn + ')'; }
    if (o.typ === 'group') { return o.namn + ' (' + AD.DOMAN.netbios + '\\' + o.namn + ')'; }
    return o.namn;
  };
  AD.kortNamn = function (k, id) {
    if (AD.SPECIAL[id]) { return AD.SPECIAL[id]; }
    var o = k.objekt[id];
    return o ? o.namn : 'Account Unknown';
  };

  /* ============================================================
     GRUPPER OCH MEDLEMSKAP
     ============================================================ */

  /* Grupperna som objektet ligger DIREKT i. Alla användare är också med i
     Domain Users (deras "primary group") och alla datorer i Domain Computers,
     utan att det står i gruppens medlemslista. */
  AD.medlemAv = function (k, id) {
    var ut = [];
    Object.keys(k.objekt).forEach(function (g) {
      var o = k.objekt[g];
      if (o.typ === 'group' && o.medlemmar.indexOf(id) >= 0) { ut.push(g); }
    });
    var x = k.objekt[id];
    if (x && x.typ === 'user' && ut.indexOf('g-domainusers') < 0) { ut.unshift('g-domainusers'); }
    if (x && x.typ === 'computer' && x.foralder !== 'ou-dc' && ut.indexOf('g-domaincomputers') < 0) { ut.unshift('g-domaincomputers'); }
    return ut;
  };

  /* ALLA grupper, även grupper i grupper (nästlade grupper). Erik ligger i GG_Ekonomi,
     som ligger i DL_Ekonomi_Andra. Då är Erik också "med" i DL_Ekonomi_Andra. */
  AD.allaGrupper = function (k, id) {
    var sedda = {};
    var ko = AD.medlemAv(k, id).slice();
    while (ko.length) {
      var g = ko.shift();
      if (sedda[g]) { continue; }
      sedda[g] = true;
      AD.medlemAv(k, g).forEach(function (x) { if (!sedda[x]) { ko.push(x); } });
    }
    return Object.keys(sedda);
  };

  AD.arMedlem = function (k, id, gruppId) { return AD.allaGrupper(k, id).indexOf(gruppId) >= 0; };
  AD.arDirektMedlem = function (k, id, gruppId) { return AD.medlemAv(k, id).indexOf(gruppId) >= 0; };

  /* Alla användare i en grupp, även via grupper i gruppen. */
  AD.allaMedlemmar = function (k, gruppId) {
    var ut = {}, sedda = {};
    (function ga(g) {
      if (sedda[g]) { return; }
      sedda[g] = true;
      var lista = (k.objekt[g].medlemmar || []).slice();
      if (g === 'g-domainusers') {
        Object.keys(k.objekt).forEach(function (n) { if (k.objekt[n].typ === 'user') { lista.push(n); } });
      }
      lista.forEach(function (m) {
        var o = k.objekt[m];
        if (!o) { return; }
        if (o.typ === 'group') { ga(m); } else { ut[m] = true; }
      });
    })(gruppId);
    return Object.keys(ut);
  };

  /* Vilka grupper får ha vilka medlemmar? (Microsofts regler, förenklade till en domän)
       Global       användare, datorer och andra Global-grupper
       Universal    användare, datorer, Global- och Universal-grupper
       DomainLocal  allt ovan och andra DomainLocal-grupper  */
  AD.kanVaraMedlem = function (k, gruppId, medlemId) {
    var g = k.objekt[gruppId], m = k.objekt[medlemId];
    if (!g || !m) { return 'Objektet finns inte.'; }
    if (gruppId === medlemId) { return 'En grupp kan inte vara medlem i sig själv.'; }
    if (m.typ === 'group') {
      if (g.omfang === 'Global' && m.omfang !== 'Global') {
        return 'A global group cannot have a ' + omfangText(m.omfang) + ' group as a member. (En Global-grupp får bara innehålla användare, datorer och andra Global-grupper.)';
      }
      if (g.omfang === 'Universal' && m.omfang === 'DomainLocal') {
        return 'A universal group cannot have a local group as a member. (Universal-grupper får inte innehålla Domain Local-grupper.)';
      }
      if (AD.arMedlem(k, gruppId, medlemId)) { return 'Det skulle bli en cirkel: ' + g.namn + ' ligger redan i ' + m.namn + '.'; }
    }
    if (g.foralder === 'c-builtin' && m.typ === 'group' && m.omfang === 'DomainLocal') {
      return 'Inbyggda grupper kan inte innehålla Domain Local-grupper.';
    }
    return null;
  };

  function omfangText(o) { return o === 'DomainLocal' ? 'domain local' : o.toLowerCase(); }
  AD.omfangText = function (o) { return o === 'DomainLocal' ? 'Domain local' : o; };

  /* Är personen administratör någonstans? (används av uppdrag om "minsta behörighet") */
  AD.ADMINGRUPPER = ['g-domainadmins', 'g-enterpriseadmins', 'g-administrators', 'g-accountops', 'g-backupops', 'g-printops'];
  AD.arAdmin = function (k, id) {
    var g = AD.allaGrupper(k, id);
    return AD.ADMINGRUPPER.some(function (a) { return g.indexOf(a) >= 0; });
  };

  /* ============================================================
     LÖSENORD OCH INLOGGNING
     ============================================================ */

  /* Kontrollerar ett nytt lösenord mot domänens lösenordsregler (Default Domain Policy).
     Svarar null om det är godkänt, annars en text om vad som är fel. */
  AD.provaLosenord = function (k, u, nytt) {
    var p = AD.domanPolicy ? AD.domanPolicy(k) : { minLangd: 8, komplex: true, historik: 24 };
    var fel = [];
    if (nytt.length < p.minLangd) { fel.push('minst ' + p.minLangd + ' tecken (nu ' + nytt.length + ')'); }
    if (p.komplex) {
      var sorter = 0;
      if (/[A-ZÅÄÖ]/.test(nytt)) { sorter++; }
      if (/[a-zåäö]/.test(nytt)) { sorter++; }
      if (/[0-9]/.test(nytt)) { sorter++; }
      if (/[^A-Za-z0-9ÅÄÖåäö]/.test(nytt)) { sorter++; }
      if (sorter < 3) { fel.push('tre av fyra sorters tecken: STORA, små, siffror och tecken som !#%'); }
      // Lösenordet får inte innehålla användarnamnet eller en del av namnet (minst 3 tecken)
      var bitar = [u.sam].concat(String(u.namn).split(/[\s.,\-_#]+/));
      var traff = bitar.filter(function (b) { return b.length >= 3 && nytt.toLowerCase().indexOf(b.toLowerCase()) >= 0; });
      if (traff.length) { fel.push('får inte innehålla namnet ("' + traff[0] + '")'); }
    }
    if (p.historik > 0 && nytt === u.losen) { fel.push('får inte vara samma som förra lösenordet (Enforce password history)'); }
    if (!fel.length) { return null; }
    return 'Windows cannot complete the password change for ' + u.namn + ' because the password does not meet the password policy requirements. ' +
      'Check the minimum password length, password complexity and password history requirements.\n\nDet som saknas: ' + fel.join('; ') + '.';
  };

  /* Kan personen logga in just nu? Svarar {ok, orsak}. Används av uppdragen
     ("Erik kan logga in igen") och av meddelandena på klientdatorn. */
  AD.kanLoggaIn = function (k, id) {
    var u = k.objekt[id];
    if (!u) { return { ok: false, orsak: 'Kontot finns inte (borttaget?).' }; }
    if (!u.aktiverad) { return { ok: false, orsak: 'Your account has been disabled. Please see your system administrator.' }; }
    if (u.last) { return { ok: false, orsak: 'The referenced account is currently locked out and may not be logged on to.' }; }
    if (u.utgar && new Date(u.utgar + 'T23:59:59') < AD.NU) { return { ok: false, orsak: 'Your account has expired. Please see your system administrator.' }; }
    var p = AD.domanPolicy ? AD.domanPolicy(k) : { maxAlder: 0 };
    if (!u.aldrigUtgar && !u.masteByta && p.maxAlder > 0) {
      var utgang = new Date(u.losenSatt + 'T08:00:00');
      utgang.setDate(utgang.getDate() + p.maxAlder);
      if (utgang < AD.NU) { return { ok: true, orsak: 'Your password has expired and must be changed.', byt: true }; }
    }
    if (u.masteByta) { return { ok: true, orsak: 'The user\'s password must be changed before signing in.', byt: true }; }
    return { ok: true, orsak: '' };
  };

  /* ============================================================
     ÄNDRINGAR (allt du gör i labbet går genom de här funktionerna)
     ============================================================
     Varje funktion svarar {ok: true} eller {ok: false, fel: 'text'}
     och skriver en rad i k.logg när något ändrades. */

  function logga(k, typ, id, extra) {
    var rad = { typ: typ, id: id, nr: k.logg.length + 1 };
    if (extra) { Object.keys(extra).forEach(function (n) { rad[n] = extra[n]; }); }
    k.logg.push(rad);
    return rad;
  }
  AD.logga = logga;

  /* Har du gjort något av en viss typ (och mot ett visst objekt)? */
  AD.harGjort = function (k, typ, id) {
    return k.logg.some(function (r) { return r.typ === typ && (id === undefined || r.id === id); });
  };

  function bra() { return { ok: true }; }
  function fel(t) { return { ok: false, fel: t }; }

  /* Reset Password. masteByta = "User must change password at next logon".
     lasUpp = "Unlock the user's account" (rutan längst ner i dialogen). */
  AD.aterstallLosenord = function (k, id, nytt, masteByta, lasUpp) {
    var u = k.objekt[id];
    if (!u || u.typ !== 'user') { return fel('Hittar inte användaren.'); }
    var problem = AD.provaLosenord(k, u, nytt);
    if (problem) { return fel(problem); }
    u.losen = nytt;
    u.losenSatt = AD.datumText(AD.NU);
    u.masteByta = !!masteByta;
    u.felforsok = 0;
    logga(k, 'losenord', id, { masteByta: !!masteByta });
    if (lasUpp && u.last) { AD.lasUpp(k, id); }
    return bra();
  };

  /* Unlock account: kontot låstes efter för många fel lösenord (Account lockout threshold). */
  AD.lasUpp = function (k, id) {
    var u = k.objekt[id];
    if (!u || u.typ !== 'user') { return fel('Hittar inte användaren.'); }
    if (!u.last) { return bra(); }
    u.last = false;
    u.felforsok = 0;
    logga(k, 'upplast', id);
    return bra();
  };

  /* Enable / Disable Account (fungerar för användare och datorer). */
  AD.satAktiverad = function (k, id, pa) {
    var o = k.objekt[id];
    if (!o || (o.typ !== 'user' && o.typ !== 'computer')) { return fel('Bara användare och datorer kan aktiveras och inaktiveras.'); }
    if (o.aktiverad === !!pa) { return bra(); }
    if (!pa && id === 'u-administrator') { return fel('Det inbyggda Administrator-kontot inaktiveras inte i labbet. Det kan låsa ute alla.'); }
    o.aktiverad = !!pa;
    logga(k, pa ? 'aktiverad' : 'inaktiverad', id);
    return bra();
  };

  /* Move... Flyttar ett objekt till en annan OU eller container. */
  AD.flytta = function (k, id, till) {
    var o = k.objekt[id], m = k.objekt[till];
    if (!o || !m) { return fel('Hittar inte objektet eller målet.'); }
    if (!AD.arBehallare(m)) { return fel('Man kan bara flytta in saker i en OU eller container.'); }
    if (m.typ === 'builtin') { return fel('Inget kan flyttas in i Builtin.'); }
    if (o.typ === 'ou' && m.typ === 'container') { return fel('En OU kan inte ligga i en container, bara i domänen eller i en annan OU.'); }
    if (o.typ === 'domain' || o.foralder === 'c-builtin' || o.id === 'c-users' || o.id === 'c-computers' || o.id === 'c-builtin' || o.id === 'ou-dc') {
      return fel('Det här är en systemmapp eller ett systemobjekt och kan inte flyttas.');
    }
    if (o.typ === 'ou' && o.skyddad) { return fel('Windows cannot move object ' + o.namn + ' because: Access is denied. (OU:n är skyddad: "Protect object from accidental deletion".)'); }
    if (o.foralder === till) { return bra(); }
    var x = m;
    while (x) { if (x.id === id) { return fel('Man kan inte flytta en OU in i sig själv.'); } x = k.objekt[x.foralder]; }
    var fran = o.foralder;
    o.foralder = till;
    logga(k, 'flyttad', id, { fran: fran, till: till });
    return bra();
  };

  /* Delete. Ett raderat konto kommer inte tillbaka med samma SID utan papperskorg
     (AD Recycle Bin). Därför INAKTIVERAR man konton när någon slutar. */
  AD.taBort = function (k, id) {
    var o = k.objekt[id];
    if (!o) { return fel('Objektet finns inte.'); }
    if (o.typ === 'domain' || o.typ === 'builtin' || o.typ === 'container' || o.foralder === 'c-builtin' || o.foralder === 'c-users' && o.typ === 'group' ||
        id === 'u-administrator' || id === 'u-krbtgt' || id === 'u-guest' || id === 'd-dc01') {
      return fel('Det här är ett inbyggt systemobjekt och kan inte tas bort.');
    }
    if (o.skyddad) { return fel('You do not have sufficient privileges to delete ' + o.namn + ', or this object is protected from accidental deletion.'); }
    if (AD.arBehallare(o) && AD.barn(k, id).length) { return fel('OU:n är inte tom. Flytta ut det som ligger i den först.'); }
    Object.keys(k.objekt).forEach(function (g) {
      var x = k.objekt[g];
      if (x.typ === 'group') { x.medlemmar = x.medlemmar.filter(function (m) { return m !== id; }); }
    });
    delete k.objekt[id];
    logga(k, 'borttagen', id, { namn: o.namn, typAv: o.typ });
    return bra();
  };

  /* Lägg till en medlem i en grupp ("Add to a group..." eller fliken Members). */
  AD.laggTillMedlem = function (k, gruppId, medlemId) {
    var g = k.objekt[gruppId];
    if (!g || g.typ !== 'group') { return fel('Hittar inte gruppen.'); }
    if (gruppId === 'g-domainusers' || gruppId === 'g-domaincomputers') {
      return fel('Alla användare är redan med i Domain Users (det är deras primary group), och alla datorer i Domain Computers.');
    }
    var problem = AD.kanVaraMedlem(k, gruppId, medlemId);
    if (problem) { return fel(problem); }
    if (g.medlemmar.indexOf(medlemId) >= 0) { return fel('The specified account name is already a member of the group.'); }
    g.medlemmar.push(medlemId);
    logga(k, 'medlem+', medlemId, { grupp: gruppId });
    return bra();
  };

  AD.taBortMedlem = function (k, gruppId, medlemId) {
    var g = k.objekt[gruppId];
    if (!g || g.typ !== 'group') { return fel('Hittar inte gruppen.'); }
    if (gruppId === 'g-domainusers' || gruppId === 'g-domaincomputers') {
      return fel('The primary group cannot be removed. (Domain Users är kontots primary group och kan inte tas bort här.)');
    }
    var i = g.medlemmar.indexOf(medlemId);
    if (i < 0) { return bra(); }
    g.medlemmar.splice(i, 1);
    logga(k, 'medlem-', medlemId, { grupp: gruppId });
    return bra();
  };

  /* Ändrar vanliga egenskaper (Properties). falt = {titel: 'Säljare', ...}.
     Bara fält som faktiskt ändrades loggas. */
  var ANDRINGSBARA = ['fornamn', 'efternamn', 'initialer', 'visningsnamn', 'beskrivning', 'kontor', 'telefon', 'epost', 'titel', 'avdelning',
    'foretag', 'chef', 'masteByta', 'kanInteByta', 'aldrigUtgar', 'utgar', 'hemBokstav', 'hemSokvag', 'os', 'omfang', 'sort', 'upn', 'namn', 'skyddad'];
  AD.andra = function (k, id, falt) {
    var o = k.objekt[id];
    if (!o) { return fel('Objektet finns inte.'); }
    if (falt.omfang && falt.omfang !== o.omfang) {
      var p = andraOmfang(k, o, falt.omfang);
      if (p) { return fel(p); }
    }
    if (falt.masteByta && (falt.kanInteByta || (falt.kanInteByta === undefined && o.kanInteByta))) {
      return fel('You cannot check both "User must change password at next logon" and "User cannot change password". (Det går inte ihop: hur ska man byta om man inte får?)');
    }
    if (falt.masteByta && (falt.aldrigUtgar || (falt.aldrigUtgar === undefined && o.aldrigUtgar))) {
      return fel('You specified that the password should never expire. The user will not be required to change the password at next logon.');
    }
    var andrat = [], varden = {};
    ANDRINGSBARA.forEach(function (n) {
      if (falt[n] === undefined) { return; }
      var nytt = typeof falt[n] === 'string' ? falt[n].trim() : falt[n];
      if (nytt === '' && (n === 'utgar' || n === 'chef')) { nytt = null; }
      if (o[n] !== nytt && !(o[n] == null && nytt === '')) { o[n] = nytt; andrat.push(n); varden[n] = nytt; }
    });
    if (andrat.length) { logga(k, 'andrad', id, { falt: andrat, varden: varden }); }
    return bra();
  };

  /* Regler för att byta Group scope (som i Windows):
     Global -> Universal och Universal -> Global/DomainLocal går, och DomainLocal -> Universal.
     Global <-> DomainLocal går inte direkt, man går via Universal. */
  function andraOmfang(k, g, nytt) {
    var gammalt = g.omfang;
    if (gammalt === 'Global' && nytt === 'DomainLocal') { return 'Det går inte att byta direkt från Global till Domain local. Byt till Universal först.'; }
    if (gammalt === 'DomainLocal' && nytt === 'Global') { return 'Det går inte att byta direkt från Domain local till Global. Byt till Universal först.'; }
    if (nytt === 'Global' && g.medlemmar.some(function (m) { var x = k.objekt[m]; return x && x.typ === 'group' && x.omfang !== 'Global'; })) {
      return 'Gruppen innehåller grupper som inte är Global, så den kan inte bli Global.';
    }
    if (nytt === 'Universal' && g.medlemmar.some(function (m) { var x = k.objekt[m]; return x && x.typ === 'group' && x.omfang === 'DomainLocal'; })) {
      return 'Gruppen innehåller Domain Local-grupper, så den kan inte bli Universal.';
    }
    return null;
  }

  /* Byt namn (Rename). */
  AD.bytNamn = function (k, id, namn) {
    var o = k.objekt[id];
    namn = String(namn || '').trim();
    if (!o || !namn) { return fel('Skriv ett namn.'); }
    if (syskonMedNamn(k, o.foralder, namn, id)) { return fel('An object with this name already exists.'); }
    var gammalt = o.namn;
    o.namn = namn;
    if (o.typ === 'group') { o.sam = namn; }
    logga(k, 'namn', id, { fran: gammalt });
    return bra();
  };

  function syskonMedNamn(k, foralder, namn, utom) {
    return AD.barn(k, foralder).some(function (b) { return b.id !== utom && norm(b.namn) === norm(namn); });
  }

  function samFinns(k, sam) {
    return Object.keys(k.objekt).some(function (id) { return norm(k.objekt[id].sam) === norm(sam); });
  }

  /* New > User. d = {fornamn, efternamn, initialer, namn, sam, upn, losen, masteByta, kanInteByta, aldrigUtgar, avstangd} */
  AD.skapaAnvandare = function (k, foralder, d, kopiaAv) {
    var f = k.objekt[foralder];
    if (!f || !AD.arBehallare(f) || f.typ === 'builtin') { return fel('Välj en OU (eller containern Users) att skapa användaren i.'); }
    var namn = String(d.namn || ((d.fornamn || '') + ' ' + (d.efternamn || ''))).trim();
    var sam = String(d.sam || '').trim();
    if (!namn) { return fel('Full name måste fyllas i.'); }
    if (!sam) { return fel('User logon name måste fyllas i.'); }
    if (sam.length > 20) { return fel('User logon name (pre-Windows 2000) får vara högst 20 tecken.'); }
    if (/[\s"\/\\\[\]:;|=,+*?<>@]/.test(sam)) { return fel('Användarnamnet innehåller tecken som inte är tillåtna (mellanslag eller " / \\ [ ] : ; | = , + * ? < > @).'); }
    if (samFinns(k, sam)) { return fel('The user logon name you have chosen is already in use in this enterprise.'); }
    if (syskonMedNamn(k, foralder, namn)) { return fel('Windows cannot create the object ' + namn + ' because: An attempt was made to add an object to the directory with a name that is already in use.'); }
    var tmp = { sam: sam, namn: namn, losen: '' };
    if (d.losen !== undefined) {
      var problem = AD.provaLosenord(k, tmp, d.losen || '');
      if (problem) { return fel(problem); }
    }
    if (d.masteByta && d.kanInteByta) { return fel('You cannot check both "User must change password at next logon" and "User cannot change password".'); }
    var u = anv(k, foralder, {
      id: 'u-' + norm(sam).replace(/[^a-z0-9.\-_]/g, '') + (k.objekt['u-' + norm(sam)] ? '-' + k.nasta : ''),
      fornamn: d.fornamn || '', efternamn: d.efternamn || '', initialer: d.initialer || '', namn: namn, visningsnamn: namn,
      sam: sam, upn: d.upn || (sam + '@' + AD.DOMAN.namn), losen: d.losen || '', losenSatt: AD.datumText(AD.NU),
      masteByta: !!d.masteByta, kanInteByta: !!d.kanInteByta, aldrigUtgar: !!d.aldrigUtgar,
      aktiverad: !d.avstangd, senast: null, epost: d.epost || '',
      titel: d.titel || '', avdelning: d.avdelning || '', foretag: d.foretag || '', beskrivning: d.beskrivning || ''
    });
    u.skapadILabbet = true;
    // Copy... tar med samma saker som Windows: grupperna, avdelning, företag, chef, kontoalternativ och profilsökvägar.
    if (kopiaAv) {
      var m = k.objekt[kopiaAv];
      if (m) {
        ['avdelning', 'foretag', 'chef', 'kontor', 'hemBokstav'].forEach(function (n) { if (!u[n]) { u[n] = m[n]; } });
        if (m.hemSokvag) { u.hemSokvag = m.hemSokvag.replace(new RegExp(m.sam.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), sam); }
        AD.medlemAv(k, kopiaAv).forEach(function (g) {
          if (g !== 'g-domainusers' && k.objekt[g].medlemmar.indexOf(u.id) < 0) { k.objekt[g].medlemmar.push(u.id); }
        });
      }
    }
    logga(k, 'skapad', u.id, { typAv: 'user', kopiaAv: kopiaAv || null });
    return { ok: true, id: u.id };
  };

  /* New > Group */
  AD.skapaGrupp = function (k, foralder, namn, omfang, sort, beskrivning) {
    var f = k.objekt[foralder];
    namn = String(namn || '').trim();
    if (!f || !AD.arBehallare(f) || f.typ === 'builtin') { return fel('Välj en OU att skapa gruppen i.'); }
    if (!namn) { return fel('Group name måste fyllas i.'); }
    if (samFinns(k, namn)) { return fel('The pre-Windows 2000 group name "' + namn + '" is already in use.'); }
    var id = 'g-' + norm(namn).replace(/[^a-z0-9_\-]/g, '') + '-' + (k.nasta + 1);
    var g = grupp(k, id, foralder, namn, omfang || 'Global', sort || 'Security', beskrivning || '');
    g.skapadILabbet = true;
    logga(k, 'skapad', g.id, { typAv: 'group' });
    return { ok: true, id: g.id };
  };

  /* New > Organizational Unit */
  AD.skapaOU = function (k, foralder, namn, skyddad) {
    var f = k.objekt[foralder];
    namn = String(namn || '').trim();
    if (!f || (f.typ !== 'ou' && f.typ !== 'domain')) { return fel('En OU kan bara skapas direkt i domänen eller i en annan OU (inte i en container).'); }
    if (!namn) { return fel('Skriv ett namn.'); }
    if (syskonMedNamn(k, foralder, namn)) { return fel('Det finns redan något som heter ' + namn + ' här.'); }
    var o = ou(k, 'ou-' + norm(namn).replace(/[^a-z0-9]/g, '') + '-' + (k.nasta + 1), foralder, namn, '');
    o.skyddad = skyddad !== false;
    logga(k, 'skapad', o.id, { typAv: 'ou' });
    return { ok: true, id: o.id };
  };

  /* New > Computer (förskapa ett datorkonto, "prestage") */
  AD.skapaDator = function (k, foralder, namn) {
    namn = String(namn || '').trim().toUpperCase();
    if (!namn) { return fel('Skriv datorns namn.'); }
    if (namn.length > 15) { return fel('Datornamn (NetBIOS) får vara högst 15 tecken.'); }
    if (samFinns(k, namn + '$')) { return fel('Det finns redan en dator med det namnet.'); }
    var d = dator(k, foralder, namn, 'Windows 11 Pro');
    logga(k, 'skapad', d.id, { typAv: 'computer' });
    return { ok: true, id: d.id };
  };

  /* Reset Account på en dator. Datorns hemliga lösenord mot domänen nollställs.
     Sedan måste datorn gå med i domänen på nytt (eller repareras med
     Test-ComputerSecureChannel -Repair). Används när "The trust relationship
     between this workstation and the primary domain failed". */
  AD.aterstallDator = function (k, id) {
    var d = k.objekt[id];
    if (!d || d.typ !== 'computer') { return fel('Det här är inte en dator.'); }
    if (id === 'd-dc01') { return fel('Domänkontrollantens konto återställs inte så här.'); }
    d.aterstalld = true;
    logga(k, 'datorAterstalld', id);
    return bra();
  };

  /* Kopiera hela världen, så att "Börja om" och självtestet kan börja från noll. */
  AD.kopia = function (k) { return JSON.parse(JSON.stringify(k)); };
})(typeof window !== 'undefined' ? window : globalThis);
