// ============================================================
//  varld.js  –  den simulerade världen
// ============================================================
//  Här bygger vi låtsaskontoret "Öresundskontoret AB":
//  en router, en filserver, en skrivare och ett gäng datorer.
//
//  Allt är bara vanliga JavaScript-objekt (som dict i Python).
//  Ett "fel" i ett ärende är helt enkelt att vi ändrar på något
//  värde här, till exempel  pc.nic.kabel = false  (kabeln är ur).
//  Kommandon som ipconfig och ping LÄSER sedan av de här värdena,
//  så deras svar blir automatiskt rätt för just det felet.
//
//  Alla filer delar på en enda global låda som heter SIM.
//  På så sätt behöver vi inga import-rader, och sidan fungerar
//  när man bara dubbelklickar på index.html.
// ============================================================

window.SIM = window.SIM || {};

(function (SIM) {
  'use strict';

  // Viktiga sökvägar på den simulerade Windows-datorn.
  SIM.HOSTS_SOKVAG = 'C:\\Windows\\System32\\drivers\\etc\\hosts';
  SIM.SPOOL_MAPP = 'C:\\Windows\\System32\\spool\\PRINTERS';
  SIM.DOMAN = 'oresund.local'; // kontorets interna DNS-namn slutar så här

  // Så här ser en orörd hosts-fil ut i Windows (bara kommentarer).
  SIM.STANDARD_HOSTS = [
    '# Copyright (c) 1993-2009 Microsoft Corp.',
    '#',
    '# This is a sample HOSTS file used by Microsoft TCP/IP for Windows.',
    '#',
    '# This file contains the mappings of IP addresses to host names. Each',
    '# entry should be kept on an individual line. The IP address should',
    '# be placed in the first column followed by the corresponding host name.',
    '#',
    '# localhost name resolution is handled within DNS itself.',
    '#\t127.0.0.1       localhost',
    '#\t::1             localhost',
    ''
  ].join('\n');

  // ----------------------------------------------------------
  //  Personerna på kontoret. Varje person har en egen dator.
  //  "sista" är sista siffran i IP-adressen som routern (DHCP)
  //  brukar dela ut till den datorn: 192.168.10.<sista>
  //  "grupper" är vilka grupper personen är med i, i kontorets
  //  Active Directory (katalogen över alla konton). Grupperna styr
  //  vilka mappar på servern man får öppna.
  //  "personlighet" styr hur personen pratar och vad hen tycker om
  //  (se kund.js). "laptop: true" betyder bärbar dator med Wi-Fi.
  // ----------------------------------------------------------
  SIM.PERSONER = [
    { konto: 'anna', namn: 'Anna Lind', roll: 'Reception', pc: 'PC-ANNA', sista: 101, grupper: ['Personal', 'Reception'], personlighet: 'pratglad' },
    { konto: 'karin', namn: 'Karin Holm', roll: 'Ekonomi', pc: 'PC-KARIN', sista: 102, grupper: ['Personal', 'Ekonomi'], personlighet: 'noggrann' },
    { konto: 'jonas', namn: 'Jonas Ek', roll: 'Säljare', pc: 'PC-JONAS', sista: 103, grupper: ['Personal', 'Salj'], personlighet: 'besserwisser' },
    { konto: 'mette', namn: 'Mette Sørensen', roll: 'Kundtjänst (Köpenhamn)', pc: 'PC-METTE', sista: 104, grupper: ['Personal', 'Kundtjanst'], personlighet: 'vanlig' },
    { konto: 'lars', namn: 'Lars Friis', roll: 'Inköp (Köpenhamn)', pc: 'PC-LARS', sista: 105, grupper: ['Personal', 'Inkop'], personlighet: 'irriterad' },
    { konto: 'sara', namn: 'Sara Nyberg', roll: 'VD', pc: 'PC-SARA', sista: 106, grupper: ['Personal', 'Ledning', 'Ekonomi'], personlighet: 'stressad' },
    { konto: 'omar', namn: 'Omar Haddad', roll: 'Lager', pc: 'PC-OMAR', sista: 107, grupper: ['Personal', 'Lager'], personlighet: 'rak' },
    { konto: 'elin', namn: 'Elin Berg', roll: 'HR', pc: 'PC-ELIN', sista: 108, grupper: ['Personal', 'HR'], personlighet: 'orolig' },
    { konto: 'viktor', namn: 'Viktor Lund', roll: 'Praktikant', pc: 'PC-LUNCHRUM', sista: 109, grupper: ['Personal', 'Praktikanter'], personlighet: 'nyfiken' },
    { konto: 'nora', namn: 'Nora Ali', roll: 'Säljare (mest ute hos kunder)', pc: 'LAPTOP-NORA', sista: 110, grupper: ['Personal', 'Salj'], personlighet: 'stressad', laptop: true }
  ];

  // Grupperna i Active Directory och vad de är till för.
  SIM.GRUPPER = {
    'Personal': 'Alla anställda. Ger åtkomst till \\\\FIL01\\Gemensam.',
    'Reception': 'Receptionen.',
    'Ekonomi': 'Ekonomiavdelningen. Ger åtkomst till \\\\FIL01\\Ekonomi.',
    'Salj': 'Säljarna.',
    'Kundtjanst': 'Kundtjänst i Köpenhamn.',
    'Inkop': 'Inköp. Ger åtkomst till \\\\FIL01\\Inkop.',
    'Ledning': 'Ledningsgruppen. Ger åtkomst till \\\\FIL01\\Ledning.',
    'Lager': 'Lagret.',
    'HR': 'Personalavdelningen. Ger åtkomst till \\\\FIL01\\HR (personalakter).',
    'Praktikanter': 'Praktikanter.',
    'IT-support': 'IT-supporten.',
    'Domain Admins': 'Full kontroll över ALLT i domänen. Bara för IT-ansvarig.'
  };

  // ----------------------------------------------------------
  //  Gör en MAC-adress (nätverkskortets "personnummer") av en
  //  siffra, så att varje dator får en egen.
  // ----------------------------------------------------------
  function gorMac(nr) {
    var h = (nr * 37 + 17) % 256;
    var hex = function (n) { return ('0' + n.toString(16).toUpperCase()).slice(-2); };
    return '00-1A-2B-' + hex(60 + (nr % 40)) + '-' + hex(h) + '-' + hex(nr);
  }

  // ----------------------------------------------------------
  //  skapaPc: bygger EN frisk dator.
  //  Allt som kan gå sönder i ett ärende finns som ett värde här.
  // ----------------------------------------------------------
  SIM.skapaPc = function (person) {
    var u = person.konto;
    var hem = 'C:\\Users\\' + u;
    var filer = {};
    filer[SIM.HOSTS_SOKVAG] = { text: SIM.STANDARD_HOSTS };
    filer[hem + '\\Documents\\Budget 2026.xlsx'] = { storlek: 48211 };
    filer[hem + '\\Documents\\Kundlista.xlsx'] = { storlek: 131882 };
    filer[hem + '\\Documents\\Mötesanteckningar.docx'] = { storlek: 22145 };
    filer[hem + '\\Desktop\\Att göra.txt'] = { text: 'Ring leverantören\nBoka möte med Sara\n' };
    filer[hem + '\\AppData\\Local\\Temp\\~DF3A21.tmp'] = { storlek: 4096 };

    return {
      typ: 'pc',
      namn: person.pc,
      anvandare: u,
      fulltNamn: person.namn,
      pa: true, // är datorn igång?
      os: { namn: 'Microsoft Windows 11 Pro', version: '23H2', bygge: '22631.4317' },

      // ---- Hårdvaran: det man kan se och ta på ----
      hardvara: {
        grenuttag: true, // är grenuttaget påslaget?
        stromkabel: true, // sitter strömkabeln i?
        natdelBrytare: true, // brytaren bak på nätdelen (I/O)
        ramSitter: true, // sitter minnet ordentligt?
        skarmkabel: true, // sitter skärmkabeln i?
        skarmPa: true, // är skärmen påslagen?
        damm: false, // är fläktar och kylfläns igensatta?
        cmosBatteri: true, // moderkortets lilla batteri (CR2032)
        chassiOppet: false,
        esd: false, // har teknikern ESD-armband på sig?
        disk: { modell: 'Samsung SSD 870 EVO 250GB', smart: 'OK', klickar: false },
        usbSticka: false // sitter det en USB-sticka i datorn?
      },

      // ---- Nätverkskortet (NIC = Network Interface Card) ----
      //  En laptop har Wi-Fi i stället för kabel. Då betyder
      //  "kabel: true" att datorn är ansluten till ett trådlöst nät
      //  (det räknas fram av SIM.wifiSynk i natverk.js).
      nic: {
        typ: person.laptop ? 'wifi' : 'ethernet',
        namn: person.laptop ? 'Wi-Fi' : 'Ethernet',
        beskrivning: person.laptop ? 'Intel(R) Wi-Fi 6E AX211 160MHz' : 'Intel(R) Ethernet Connection (17) I219-V',
        mac: gorMac(person.sista),
        kabel: true, // sitter nätverkskabeln i?
        aktiverad: true, // är nätverkskortet påslaget i Windows?
        dhcp: true, // true = hämta IP-adress automatiskt
        dnsAuto: true, // true = hämta DNS-server automatiskt
        statisk: { ip: '', mask: '', gateway: '', dns: [] }, // används om dhcp = false
        lease: null, // det routern har delat ut (fylls i när världen startar)
        slappt: false, // true efter "ipconfig /release"
        onskadSista: person.sista
      },

      // ---- Tjänster (program som kör i bakgrunden) ----
      tjanster: {
        Dhcp: { visning: 'DHCP Client', status: 'Running', start: 'Automatic' },
        Dnscache: { visning: 'DNS Client', status: 'Running', start: 'Automatic' },
        Spooler: { visning: 'Print Spooler', status: 'Running', start: 'Automatic' },
        W32Time: { visning: 'Windows Time', status: 'Running', start: 'Automatic' },
        wuauserv: { visning: 'Windows Update', status: 'Stopped', start: 'Manual' },
        WinDefend: { visning: 'Microsoft Defender Antivirus Service', status: 'Running', start: 'Automatic' },
        LanmanWorkstation: { visning: 'Workstation', status: 'Running', start: 'Automatic' },
        Audiosrv: { visning: 'Windows Audio', status: 'Running', start: 'Automatic' },
        EventLog: { visning: 'Windows Event Log', status: 'Running', start: 'Automatic' }
      },

      // ---- Program som körs just nu ----
      processer: [
        { pid: 4, namn: 'System', cpu: 0.1, minne: 0.1, nat: 0, system: true },
        { pid: 612, namn: 'csrss.exe', cpu: 0.0, minne: 5, nat: 0, system: true },
        { pid: 728, namn: 'services.exe', cpu: 0.0, minne: 9, nat: 0, system: true },
        { pid: 744, namn: 'lsass.exe', cpu: 0.0, minne: 18, nat: 0, system: true },
        { pid: 1104, namn: 'svchost.exe', cpu: 0.3, minne: 42, nat: 0, system: true },
        { pid: 1380, namn: 'dwm.exe', cpu: 0.6, minne: 96, nat: 0, system: true },
        { pid: 3220, namn: 'explorer.exe', cpu: 0.4, minne: 142, nat: 0, system: true },
        { pid: 4012, namn: 'SecurityHealthService.exe', cpu: 0.0, minne: 14, nat: 0, system: true },
        { pid: 5180, namn: 'msedge.exe', cpu: 1.2, minne: 512, nat: 0.1 },
        { pid: 5644, namn: 'OUTLOOK.EXE', cpu: 0.5, minne: 310, nat: 0.1 },
        { pid: 6020, namn: 'ms-teams.exe', cpu: 0.9, minne: 420, nat: 0.2 }
      ],
      nastaPid: 7000,
      ramMB: 16384,

      // ---- Program som startar automatiskt när man loggar in ----
      autostart: [
        { namn: 'Microsoft Teams', aktiverad: true, paverkan: 'Hög' },
        { namn: 'Microsoft OneDrive', aktiverad: true, paverkan: 'Medel' },
        { namn: 'Windows Security notification icon', aktiverad: true, paverkan: 'Låg' }
      ],

      // ---- Hårddisken C: (siffror i gigabyte) ----
      disk: { totalGB: 237, anvantGB: 96, tempGB: 1.2, papperskorgGB: 0.4, uppdateringGB: 0.9 },

      filer: filer, // låtsasfilsystemet: sökväg -> { text } eller { storlek }
      dnsCache: {}, // namn som datorn redan slagit upp och kommer ihåg
      proxy: { aktiv: false, adress: '', port: '' },
      klockfelMs: 0, // hur fel datorns klocka går (0 = rätt)

      // ---- Lokala användarkonton ----
      konton: (function () {
        var k = {
          Administrator: { fulltNamn: '', aktiv: false, last: false, admin: true },
          support: { fulltNamn: 'IT-support', aktiv: true, last: false, admin: true }
        };
        k[u] = { fulltNamn: person.namn, aktiv: true, last: false, admin: false };
        return k;
      })(),

      // ---- Nätverksenheter (Z: pekar på en delad mapp på servern) ----
      mappade: { 'Z:': '\\\\FIL01\\Gemensam' },

      // ---- Enhetshanteraren: delarna i datorn och deras drivrutiner ----
      enheter: [
        { id: 'ljud', namn: 'Realtek(R) Audio', klass: 'Ljud-, video- och spelenheter', status: 'ok',
          drivrutin: { version: '6.0.9373.1', datum: '2024-03-12' }, tidigare: null },
        { id: 'grafik', namn: 'Intel(R) UHD Graphics 770', klass: 'Bildskärmskort', status: 'ok',
          drivrutin: { version: '31.0.101.5186', datum: '2024-01-18' }, tidigare: null },
        { id: 'natverk', namn: 'Intel(R) Ethernet Connection (17) I219-V', klass: 'Nätverkskort', status: 'ok',
          drivrutin: { version: '12.19.2.45', datum: '2023-10-02' }, tidigare: null },
        { id: 'tangentbord', namn: 'HID Keyboard Device', klass: 'Tangentbord', status: 'ok',
          drivrutin: { version: '10.0.22621.1', datum: '2006-06-21' }, tidigare: null },
        { id: 'mus', namn: 'HID-compliant mouse', klass: 'Möss och andra pekdon', status: 'ok',
          drivrutin: { version: '10.0.22621.1', datum: '2006-06-21' }, tidigare: null }
      ],

      systemfiler: { korrupta: false, lagerSkadat: false }, // för sfc och DISM

      // ---- Utskrifter ----
      skrivare: [{ namn: 'Kontorsskrivaren', port: '192.168.10.50', standard: true, drivrutin: 'Brother HL-L5210DN series' }],
      utskriftsko: [], // dokument som väntar på att skrivas ut
      nastaJobb: 12,

      // ---- Windows-säkerhet ----
      sakerhet: {
        definitionerAktuella: true,
        schemalagd: true, // körs en sökning automatiskt varje vecka?
        systematerstallning: true,
        aterstallningspunkter: [{ namn: 'Windows Update', ny: false }],
        karantan: [],
        senasteSokning: 'Inga hot hittades'
      },
      skadeprogram: null, // fylls i av skadeprogram-ärendet

      backup: { gjord: false }, // finns en säkerhetskopia av användarens filer?
      dataForlorad: false,

      // ======== Nytt i version 2 ========
      laptop: !!person.laptop,

      // Wi-Fi (bara på laptops). "profiler" är nät som datorn har sparat
      // lösenordet till och kan ansluta till av sig själv.
      wifi: person.laptop ? {
        pa: true, // är Wi-Fi påslaget?
        flygplanslage: false, // flygplansläge stänger av allt trådlöst
        ansluten: 'Oresund', // vilket nät datorn sitter på just nu ('' = inget)
        leaseNat: 'Oresund', // vilket nät IP-adressen kommer från
        profiler: {
          'Oresund': { autoAnslut: true, losenRatt: true },
          'Oresund-Gast': { autoAnslut: false, losenRatt: true }
        }
      } : null,

      // Bildskärmsläget (Win+P): 'pc' = bara datorns skärm, 'dubbla' = samma
      // bild på båda, 'utoka' = utökat skrivbord, 'andra' = bara den andra skärmen.
      bildskarm: { lage: 'pc', projektor: false },

      // Tangentbordslayout. Alt+Shift byter mellan layouterna i listan.
      tangentbord: { aktiv: 'sv-SE', layouter: ['sv-SE'] },

      // Sekretessinställningar: får program använda mikrofon och kamera?
      integritet: { mikrofon: true, kamera: true },

      // BitLocker krypterar hela disken. Om datorn märker att något i
      // startkedjan har ändrats (t.ex. BIOS) frågar den efter återställningsnyckeln.
      bitlocker: { pa: !!person.laptop, last: false, nyckelId: person.laptop ? '6A1F2C3D' : '', felForsok: 0 },

      // Windows Update: "loop" = datorn startar om i en loop efter en trasig uppdatering.
      // "winre" = datorn står i återställningsmiljön (Windows Recovery Environment).
      uppdatering: { loop: false, senaste: 'KB5046633', winre: false },

      // Vilka grupper användarens inloggning (token) har. Det här läses
      // in när man loggar in, så nya grupper syns först efter ut- och inloggning.
      token: (person.grupper || ['Personal']).slice(),

      // Användarens mobiltelefon (för mejl och tvåstegsverifiering).
      mobil: { namn: person.konto.toUpperCase() + 'S-IPHONE', losenOk: true, lagringFull: false },

      // ---- Loggboken (Event Viewer) ----
      handelser: [
        { niva: 'Information', kalla: 'Service Control Manager', id: 7036, text: 'The Windows Update service entered the stopped state.' },
        { niva: 'Information', kalla: 'Winlogon', id: 7001, text: 'User Logon Notification for Customer Experience Improvement Program' }
      ]
    };
  };

  // ----------------------------------------------------------
  //  skapaVarld: bygger hela kontoret. Anropas en gång per ärende,
  //  så varje ärende börjar med ett helt friskt kontor.
  // ----------------------------------------------------------
  SIM.skapaVarld = function () {
    var fro = 12345; // "frö" till slumpen, se slump() nedan

    var varld = {
      nu: Date.now(),

      // En egen liten slumpgenerator. Den ger samma följd varje gång,
      // vilket gör det lätt att testa. Ger ett tal mellan 0 och 1.
      slump: function () {
        fro = (fro * 1103515245 + 12345) % 2147483648;
        return fro / 2147483648;
      },

      // Kontorets nät (LAN = Local Area Network)
      lan: { nat: '192.168.10.0', mask: '255.255.255.0' },

      // Routern: delar ut IP-adresser (DHCP), svarar på namnfrågor (DNS)
      // och är vägen ut mot internet (default gateway).
      router: {
        typ: 'router', namn: 'ROUTER', ip: '192.168.10.1', mac: '3C-84-6A-11-0E-01', pa: true,
        wanUppe: true, // fungerar linjen ut mot internetleverantören?
        wanIp: '81.228.84.117',
        dhcp: { aktiv: true, start: 100, slut: 199, leaseDagar: 1 },
        dns: { aktiv: true },
        // Gästnätet: ett eget trådlöst nät för besökare. Det släpper ut
        // gästerna på internet men stänger dem ute från kontorets prylar.
        gast: { ssid: 'Oresund-Gast', ip: '192.168.20.1', nat: '192.168.20.0', mask: '255.255.255.0' }
      },

      server: {
        typ: 'server', namn: 'FIL01', ip: '192.168.10.10', mac: '00-15-5D-0A-0A-0A', pa: true,
        delningar: { Gemensam: true, Backup: true, Ekonomi: true, Inkop: true, HR: true, Ledning: true },
        // Vilka grupper får öppna varje delad mapp? (behörigheter)
        behorighet: {
          Gemensam: ['Personal'], Backup: ['Personal', 'IT-support'], Ekonomi: ['Ekonomi'],
          Inkop: ['Inkop'], HR: ['HR'], Ledning: ['Ledning']
        },
        krypterade: 0, // filer som ett utpressningsprogram har låst (ransomware-ärendet)
        filerGemensam: 1248, // antal filer i \\FIL01\Gemensam
        webb: 'intranat', // servern visar också intranätet
        backuper: {}
      },

      skrivare: {
        typ: 'skrivare', namn: 'SKRIVARE01', ip: '192.168.10.50', mac: '00-80-77-5C-21-50', pa: true,
        modell: 'Brother HL-L5210DN',
        papper: 180, toner: 64, pappersstopp: false, utskrivet: 0, webb: 'skrivare'
      },

      pcs: {}, // alla datorer, med datornamnet som nyckel
      ovriga: [], // andra prylar på nätet som ett ärende kan lägga till

      // Det teknikern har "kopierat" i adminportalen, t.ex. en BitLocker-nyckel.
      urklipp: null,

      // ---- Active Directory och Microsoft 365 (fylls i nedanför) ----
      // Det här når du från din EGEN dator, under fliken Admin.
      katalog: {
        anvandare: {},
        dcLogg: [], // säkerhetsloggen på domänkontrollanten DC01
        // BitLocker-nycklar sparas i katalogen när en laptop krypteras.
        // En dator kan ha flera nycklar: rätt nyckel är den vars ID
        // stämmer med det som står på laptopens skärm.
        bitlocker: [
          { dator: 'LAPTOP-NORA', id: '1B9E7A40', datum: '2025-03-11', nyckel: '405801-218372-551947-090123-637702-114851-702416-338019' },
          { dator: 'LAPTOP-NORA', id: '6A1F2C3D', datum: '2026-09-02', nyckel: '215204-662398-031724-489115-570306-224477-118734-650812' },
          { dator: 'LAPTOP-SALJ2', id: '9C04D7E2', datum: '2026-01-20', nyckel: '338712-004195-627740-115286-490017-261558-073344-519208' }
        ]
      },

      // Interna namn som routerns DNS känner till
      lokalDns: {},

      // ---- Internet (det som finns utanför routern) ----
      internet: {
        ispHopp: ['81.228.84.1', '62.115.136.44'], // routrar hos internetleverantören
        vardar: [
          { ip: '8.8.8.8', namn: 'dns.google', dns: true, ms: 12 },
          { ip: '8.8.4.4', namn: 'dns.google', dns: true, ms: 12 },
          { ip: '1.1.1.1', namn: 'one.one.one.one', dns: true, ms: 9 },
          { ip: '142.250.74.36', namn: 'www.google.com', webb: 'sokmotor', ms: 14 },
          { ip: '104.18.16.29', namn: 'www.comptia.org', webb: 'comptia', ms: 11 },
          { ip: '159.20.6.38', namn: 'www.dr.dk', webb: 'nyheter', ms: 8 },
          { ip: '52.97.201.34', namn: 'outlook.office365.com', webb: 'mejl', ms: 19 },
          { ip: '104.160.141.3', namn: 'euw.leagueoflegends.com', webb: null, ms: 31 },
          { ip: '20.101.57.9', namn: 'time.windows.com', tid: true, ms: 22 },
          { ip: '198.51.100.23', namn: 'www.oresundsbanken.example', webb: 'bank', ms: 16 },
          { ip: '203.0.113.66', namn: 'srv66.adnet-cdn.example', webb: 'bluff', ms: 87 }
        ],
        dns: {
          'dns.google': '8.8.8.8',
          'one.one.one.one': '1.1.1.1',
          'www.google.com': '142.250.74.36',
          'google.com': '142.250.74.36',
          'www.comptia.org': '104.18.16.29',
          'comptia.org': '104.18.16.29',
          'www.dr.dk': '159.20.6.38',
          'dr.dk': '159.20.6.38',
          'outlook.office365.com': '52.97.201.34',
          'euw.leagueoflegends.com': '104.160.141.3',
          'time.windows.com': '20.101.57.9',
          'www.oresundsbanken.example': '198.51.100.23'
        }
      }
    };

    varld.lokalDns['router.' + SIM.DOMAN] = '192.168.10.1';
    varld.lokalDns['fil01.' + SIM.DOMAN] = '192.168.10.10';
    varld.lokalDns['skrivare01.' + SIM.DOMAN] = '192.168.10.50';
    varld.lokalDns['intranet.' + SIM.DOMAN] = '192.168.10.10';

    // Ett konto i katalogen per person, med e-post i Microsoft 365.
    SIM.PERSONER.forEach(function (p) {
      varld.katalog.anvandare[p.konto] = {
        namn: p.namn, grupper: (p.grupper || ['Personal']).slice(), last: false, aktiv: true,
        felInlogg: 0, losenBytt: '2026-08-19', mfa: false,
        epost: p.konto + '@oresund.example',
        postlada: { anvantGB: 6 + (p.sista % 7) * 3, kvotGB: 50, arkiv: false },
        regler: [], // inkorgsregler (t.ex. "flytta nyhetsbrev till en mapp")
        inloggningar: [{ tid: '08:02', plats: 'Malmö, Sverige', ip: '81.228.84.117', app: 'Outlook' }],
        sessionerAktiva: true
      };
    });

    // Skapa alla datorer och låt dem hämta en IP-adress från routern.
    SIM.PERSONER.forEach(function (p) {
      var pc = SIM.skapaPc(p);
      varld.pcs[pc.namn] = pc;
      varld.lokalDns[pc.namn.toLowerCase() + '.' + SIM.DOMAN] = '192.168.10.' + p.sista;
    });
    Object.keys(varld.pcs).forEach(function (namn) {
      SIM.dhcpFornya(varld, varld.pcs[namn]);
    });

    return varld;
  };

  // Datorns egen klocka (kan gå fel om klockfelMs inte är 0).
  SIM.pcTid = function (varld, pc) {
    return new Date(Date.now() + pc.klockfelMs);
  };

  // Hitta personen som äger en dator.
  SIM.personForPc = function (pcNamn) {
    for (var i = 0; i < SIM.PERSONER.length; i++) {
      if (SIM.PERSONER[i].pc === pcNamn) return SIM.PERSONER[i];
    }
    return null;
  };

  // Vem hör av sig i ett ärende? Oftast den som äger datorn, men
  // AD-ärendena (arenden-ad.js) har en egen person som bara finns i AD.
  SIM.personForArende = function (arende) {
    return (arende && arende.person) || SIM.personForPc(arende && arende.pc);
  };
})(window.SIM);
