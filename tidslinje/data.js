// =============================================================
// data.js – händelserna i Tidslinjen
// -------------------------------------------------------------
// Vill du lägga till en händelse själv: kopiera en befintlig
// { ... } och ändra texterna. Glöm inte kommat mellan händelserna!
// Senare fyller Python på med nyheter som du godkänt i inkorgen.
//
// Varje ämne har:
//   namn    – det som syns i ämnesväljaren
//   ikon    – en emoji
//   epoker  – "kapitel" som händelserna delas in i
//             (bakgrundsfärgen byter när man går in i ett nytt kapitel)
//   handelser – listan med händelser
//
// Varje händelse har:
//   ar        – årtalet (ett tal, används för att räkna ut position)
//   datum     – valfritt, mer exakt datum som text
//   epok      – vilket kapitel den hör till (index i epoker, 0 = första)
//   ikon      – emoji som "föremål"
//   titel     – rubriken
//   text      – själva berättelsen
//   varfor    – "Varför spelar det roll?"
//   aplus     – valfritt, bara för IT: fakta som kommer på A+-provet
//   iso       – datumet som ÅÅÅÅ-MM-DD (används för att sortera rätt inom samma år)
//   nyhet     – valfritt, true = kom in via nyhetsflödet
//   liten     – valfritt, true = en mindre händelse som bara syns i Forsen
//
// forsen = den korta, intensiva tidslinjen. Den visar ALLA händelser
// (stora och små) från datumet "fran" och framåt.
// =============================================================

const AMNEN = {

  // ---------------------------------------------------------
  // IT- och datorhistoria (med A+-fakta)
  // ---------------------------------------------------------
  it: {
    namn: "IT & datorer",
    ikon: "💾",
    epoker: ["PC:n föds", "Allt kopplas ihop", "Moderna datorn"],
    forsen: { namn: "Windows 11-åren", fran: "2021-10-01" },
    handelser: [
      {
        ar: 1981, datum: "12 augusti 1981", epok: 0, ikon: "🖥️",
        iso: "1981-08-12",
        titel: "IBM PC 5150",
        text: "IBM släppte en persondator byggd av delar som vem som helst kunde köpa: en Intel 8088-processor och Microsofts operativsystem DOS. Eftersom ritningarna var öppna kunde andra företag snart bygga kopior, så kallade PC-kloner. Det är därför nästan alla datorer i dag fortfarande kallas PC.",
        varfor: "Den öppna arkitekturen gjorde datorn till en standard i stället för en produkt. Delar från olika tillverkare passar ihop, och det är just det en IT-tekniker jobbar med varje dag.",
        aplus: "x86-arkitekturen härstammar härifrån. 64-bitarsversionen heter x64 (AMD64)."
      },
      {
        ar: 1985, datum: "20 november 1985", epok: 0, ikon: "🪟",
        iso: "1985-11-20",
        titel: "Windows 1.0",
        text: "Microsoft lade ett grafiskt skal ovanpå DOS. Fönstren kunde inte ens ligga ovanpå varandra, och de flesta fortsatte att skriva kommandon. Men idén att styra datorn med mus och fönster var sådd.",
        varfor: "Windows blev operativsystemet på de flesta företagsdatorer. Det är därför A+ lägger så mycket fokus på just Windows.",
        aplus: "Kommandotolken lever kvar: cmd.exe, och i dag även PowerShell."
      },
      {
        ar: 1996, datum: "januari 1996", epok: 1, ikon: "🔌",
        iso: "1996-01-15",
        titel: "USB 1.0",
        text: "Före USB hade datorn en djungel av portar: seriell, parallell, PS/2 och spelport. USB skulle ersätta allihop med en enda kontakt som dessutom gav ström och klarade att man kopplade in saker medan datorn var igång.",
        varfor: "Hot-swap och plug and play är saker vi tar för givna i dag. Det var USB som gjorde dem vanliga.",
        aplus: "USB 1.1: 12 Mbit/s. USB 2.0: 480 Mbit/s. USB 3.0 (3.2 Gen 1): 5 Gbit/s. USB 3.1 (3.2 Gen 2): 10 Gbit/s."
      },
      {
        ar: 1999, datum: "september 1999", epok: 1, ikon: "📶",
        iso: "1999-09-16",
        titel: "Wi-Fi 802.11b",
        text: "Standarden 802.11b gjorde trådlöst nätverk tillräckligt billigt för hem och kontor. Samma år bildades Wi-Fi Alliance, som skapade namnet Wi-Fi och började testa att prylar från olika märken fungerade ihop.",
        varfor: "Nästan varje supportärende om \"internet funkar inte\" börjar i dag med Wi-Fi. Att kunna generationerna utantill är grundkunskap.",
        aplus: "802.11b: 2,4 GHz, 11 Mbit/s. 802.11a: 5 GHz, 54 Mbit/s. 802.11g: 2,4 GHz, 54 Mbit/s."
      },
      {
        ar: 2014, datum: "augusti 2014", epok: 2, ikon: "🧠",
        iso: "2014-08-29",
        titel: "DDR4 når vanliga datorer",
        text: "Med Intels Haswell-E-plattform kom DDR4-minnet till entusiastdatorer, och några år senare satt det i nästan alla nya PC. Det drog mindre ström och var snabbare än DDR3. Minnesmodulerna har en skåra på olika ställe, så att man inte kan sätta fel sort i fel moderkort.",
        varfor: "\"Datorn piper och startar inte\" efter ett minnesbyte beror ofta på fel minnestyp eller en modul som inte sitter i ordentligt.",
        aplus: "DDR3: 240 pinnar. DDR4: 288 pinnar. DDR5: 288 pinnar men annan skåra. Laptopminne heter SO-DIMM."
      },
      {
        ar: 2019, datum: "september 2019", epok: 2, ikon: "🛜",
        iso: "2019-09-16",
        titel: "Wi-Fi 6 certifieras",
        text: "Wi-Fi Alliance började certifiera 802.11ax och gav samtidigt generationerna enkla nummer: Wi-Fi 4, 5 och 6. Wi-Fi 6 är byggt för hem fulla av telefoner, TV-apparater och smarta prylar, där många enheter pratar samtidigt.",
        varfor: "Numren gör det lättare att förklara för en kund vad routern klarar. Wi-Fi 6E lade senare till 6 GHz-bandet.",
        aplus: "Wi-Fi 4 = 802.11n, Wi-Fi 5 = 802.11ac (5 GHz), Wi-Fi 6 = 802.11ax (2,4 och 5 GHz), Wi-Fi 6E = även 6 GHz."
      },
      {
        ar: 2021, datum: "5 oktober 2021", epok: 2, ikon: "🔐",
        iso: "2021-10-05",
        titel: "Windows 11 kräver TPM 2.0",
        text: "Windows 11 vägrade installera sig på datorer utan TPM 2.0 och Secure Boot. Många helt fungerande datorer blev plötsligt \"för gamla\", och supporttelefonerna gick varma av frågor om varför uppgraderingen inte fungerade.",
        varfor: "TPM är ett säkerhetschip som bland annat låser BitLocker-krypteringen. Det är ett klassiskt A+-ämne och ett vanligt supportärende.",
        aplus: "Kolla TPM med tpm.msc. Secure Boot och TPM slås på i UEFI-inställningarna."
      },
      // ----- Små händelser (syns bara i Forsen) -----
      {
        ar: 2021, iso: "2021-11-04", datum: "4 november 2021", epok: 2, ikon: "⚡", liten: true,
        titel: "DDR5 kommer till vanliga datorer",
        text: "Intels Alder Lake-processorer blev de första vanliga PC-processorerna med stöd för DDR5. Minnet var dyrt i början, så många moderkort fanns i två versioner: en för DDR4 och en för DDR5.",
        varfor: "Samma processor men två sorters minne gör att man måste kolla moderkortets specifikation innan man köper RAM.",
        aplus: "DDR5 har 288 pinnar precis som DDR4, men skåran sitter på ett annat ställe. Modulerna har egen strömreglering (PMIC)."
      },
      {
        ar: 2024, iso: "2024-01-08", datum: "8 januari 2024", epok: 2, ikon: "📡", liten: true,
        titel: "Wi-Fi 7 certifieras",
        text: "Wi-Fi Alliance började certifiera Wi-Fi 7 (802.11be). Nyheten är att en enhet kan prata på flera frekvensband samtidigt, så kallad Multi-Link Operation, och kanalerna blir dubbelt så breda på 6 GHz.",
        varfor: "Snabbare och stabilare uppkoppling, men bara om både routern och datorn klarar Wi-Fi 7.",
        aplus: "Wi-Fi 7 = 802.11be, använder 2,4, 5 och 6 GHz, upp till 320 MHz breda kanaler."
      },
      {
        ar: 2024, iso: "2024-07-19", datum: "19 juli 2024", epok: 2, ikon: "💥",
        titel: "CrowdStrike-krascen",
        text: "En trasig uppdatering av säkerhetsprogrammet CrowdStrike fick ungefär 8,5 miljoner Windows-datorer att krascha med blåskärm. Flyg, sjukhus och banker stod still, och IT-tekniker fick starta datorerna i felsäkert läge och radera en fil för hand, en dator i taget.",
        varfor: "Ett skolexempel på varför uppdateringar testas och rullas ut stegvis, och på hur mycket supportjobb som fortfarande görs på plats.",
        aplus: "Felsäkert läge (Safe Mode) och återställningsmiljön WinRE är A+-stoff. BitLocker-nyckeln behövdes för att komma åt disken."
      },
      {
        ar: 2025, iso: "2025-10-14", datum: "14 oktober 2025", epok: 2, ikon: "🪦",
        titel: "Windows 10 slutar få uppdateringar",
        text: "Microsoft slutade ge ut gratis säkerhetsuppdateringar till Windows 10. Datorer som inte klarade kraven för Windows 11 fick välja mellan att köpa förlängd support, byta dator eller byta operativsystem.",
        varfor: "End of life är ett vanligt supportärende: ett system utan säkerhetsuppdateringar blir en risk för hela nätverket.",
        aplus: "EOL (End of Life) och patchhantering ingår i Core 2. Kolla Windows-version med winver."
      },
      // ----- Tillagda 2026-12-04 -----
      {
        ar: 1971, iso: "1971-11-15", datum: "15 november 1971", epok: 0, ikon: "🔲",
        titel: "Intel 4004, den första mikroprocessorn",
        text: "Intel byggde en hel processor på ett enda chip för en japansk miniräknare. Den hade 2 300 transistorer och räknade med fyra bitar åt gången. En processor i en vanlig dator i dag har miljarder transistorer.",
        varfor: "Med en processor på ett chip blev det möjligt att bygga små och billiga datorer. Utan 4004 ingen PC.",
        aplus: "CPU:n sitter i en sockel på moderkortet. Intel använder LGA (stiften i sockeln), AMD:s AM5 också LGA, äldre AMD PGA (stiften på processorn)."
      },
      {
        ar: 1983, iso: "1983-06-23", datum: "juni 1983", epok: 0, ikon: "🔗",
        titel: "Ethernet blir en standard",
        text: "Ethernet uppfanns på Xerox PARC redan 1973. Tio år senare godkändes det som standarden IEEE 802.3, så att nätverkskort från olika tillverkare kunde prata med varandra. Hastigheten var 10 megabit per sekund.",
        varfor: "Nästan varje nätverkskabel på ett kontor i dag är Ethernet. Samma idé, bara hundra till tusen gånger snabbare.",
        aplus: "Kabeln heter twisted pair med kontakten RJ45. Cat 5e klarar 1 Gbit/s, Cat 6 klarar 10 Gbit/s på 55 m och Cat 6a på 100 m."
      },
      {
        ar: 1991, iso: "1991-08-06", datum: "6 augusti 1991", epok: 1, ikon: "🌐",
        titel: "Webben öppnas för alla",
        text: "Tim Berners-Lee på forskningscentret CERN beskrev sin nya idé, World Wide Web, i en öppen nyhetsgrupp. Sidor skrivna i HTML kunde länka till varandra och hämtas med protokollet HTTP. Internet fanns redan, men nu blev det lätt att använda.",
        varfor: "Webben är det de flesta menar med \"internet\" i dag. Den gjorde datorn till något alla ville ha.",
        aplus: "HTTP använder port 80 och HTTPS port 443. DNS (port 53) gör om namn som cern.ch till IP-adresser."
      },
      {
        ar: 1991, iso: "1991-09-17", datum: "17 september 1991", epok: 1, ikon: "🐧",
        titel: "Linux 0.01",
        text: "Den finska studenten Linus Torvalds lade ut den första versionen av sin egen operativsystemkärna, \"bara en hobby\" som han skrev. Vem som helst fick läsa och ändra koden. Tusentals frivilliga hjälpte till att bygga vidare.",
        varfor: "Linux kör i dag nästan alla servrar på internet, alla Android-mobiler och många hemdatorer med till exempel Ubuntu.",
        aplus: "Kommandon på provet: ls, cd, pwd, cp, mv, rm, chmod, chown, sudo, apt, grep, ps, top, ip, df."
      },
      {
        ar: 1995, iso: "1995-08-24", datum: "24 augusti 1995", epok: 1, ikon: "🏁",
        titel: "Windows 95 och Start-knappen",
        text: "Windows 95 kom med Start-knappen, aktivitetsfältet och Plug and Play, som skulle hitta ny hårdvara av sig själv. Lanseringen var så stor att folk köade utanför butikerna vid midnatt.",
        varfor: "Start-menyn och aktivitetsfältet finns kvar än i dag. Plug and Play är förfadern till att en USB-sticka bara fungerar.",
        aplus: "Enhetshanteraren (devmgmt.msc) visar hårdvara och drivrutiner. Ett gult utropstecken betyder att drivrutinen saknas eller krånglar."
      },
      {
        ar: 2000, iso: "2000-02-17", datum: "17 februari 2000", epok: 1, ikon: "🏢",
        titel: "Windows 2000 och Active Directory",
        text: "Windows 2000 byggde på den stabila NT-tekniken och kom med Active Directory: en central katalog över alla användare, datorer och skrivare i ett företag. En administratör kunde nu styra tusentals datorer från ett ställe.",
        varfor: "Active Directory är fortfarande hjärtat i nästan alla företagsnät. Lösenordsbyten och nya konton i AD är vardag i IT-support.",
        aplus: "Domän, OU, grupprinciper (GPO, gpupdate /force), inloggningsskript. Datorn måste gå med i domänen för att kunna logga in med ett domänkonto."
      },
      {
        ar: 2001, iso: "2001-10-25", datum: "25 oktober 2001", epok: 1, ikon: "🌄",
        titel: "Windows XP",
        text: "XP förde ihop hemmaversionen och den stabila företagsversionen av Windows. Den gröna kullen \"Bliss\" blev världens mest sedda skrivbordsbakgrund. Många företag körde XP i över tio år.",
        varfor: "XP visade vad som händer när ett system lever för länge: när uppdateringarna slutade 2014 blev gamla datorer ett säkerhetsproblem.",
        aplus: "Utgåvorna skiljer sig: bara Pro och uppåt kan gå med i en domän, använda BitLocker och gpedit.msc. Home kan inte."
      },
      {
        ar: 2003, iso: "2003-01-01", datum: "2003", epok: 1, ikon: "💽",
        titel: "SATA ersätter de breda kablarna",
        text: "Under 2003 kom de första vanliga hårddiskarna med SATA. Den smala kabeln ersatte PATA, de breda platta kablarna med 40 stift, och man behövde inte längre ställa in master och slave med små byglar.",
        varfor: "SATA används fortfarande för hårddiskar och 2,5-tums SSD:er. Den smala kabeln gav också bättre luftflöde i datorn.",
        aplus: "SATA-datakabeln har 7 stift, strömkontakten 15 stift. SATA III klarar 6 Gbit/s, ungefär 600 MB/s."
      },
      {
        ar: 2006, iso: "2006-08-25", datum: "25 augusti 2006", epok: 1, ikon: "☁️",
        titel: "Molnet: Amazon EC2",
        text: "Amazon började hyra ut virtuella servrar per timme. I stället för att köpa en server och ställa den i ett rum kunde vem som helst starta en dator i Amazons hall på några minuter och stänga av den när den inte behövdes.",
        varfor: "Det var starten på molntjänster. I dag ligger mejl, filer och företagens program ofta i molnet i stället för i ett eget serverrum.",
        aplus: "Molnmodellerna IaaS (virtuella servrar), PaaS (plattform) och SaaS (färdiga program, t.ex. Microsoft 365). Publikt, privat, hybrid och community-moln."
      },
      {
        ar: 2007, iso: "2007-01-09", datum: "9 januari 2007", epok: 2, ikon: "📱",
        titel: "iPhone presenteras",
        text: "Steve Jobs visade en telefon utan tangentbord, bara en stor pekskärm. Året efter kom Android och App Store. Snart hade nästan alla en dator i fickan.",
        varfor: "Mobiler är i dag en stor del av IT-supportens jobb: mejl som inte synkar, appar och borttappade telefoner.",
        aplus: "MDM (hantera mobiler centralt), fjärradering, synk av mejl med Exchange/ActiveSync, Bluetooth-parkoppling och hotspot."
      },
      {
        ar: 2009, iso: "2009-10-22", datum: "22 oktober 2009", epok: 2, ikon: "🪟",
        titel: "Windows 7",
        text: "Efter det sega Windows Vista blev Windows 7 snabbt populärt. Det var stabilt, gick bra på vanliga datorer och fick bland annat det nya aktivitetsfältet där man kunde fästa program.",
        varfor: "Många företag hoppade direkt från XP till 7 och körde det ända till 2020. Ett bra exempel på hur länge ett system kan leva.",
        aplus: "Uppgradera på plats (behåll filer) eller ren installation. Kolla minimikraven och säkerhetskopiera först."
      },
      {
        ar: 2011, iso: "2011-03-01", datum: "mars 2011", epok: 2, ikon: "⚡",
        titel: "NVMe-standarden",
        text: "SSD:er var så snabba att det gamla sättet att prata med hårddiskar blev en flaskhals. NVMe lät minneskretsarna prata direkt med processorn via PCIe. Några år senare kom små M.2-stickor med NVMe till vanliga datorer.",
        varfor: "En NVMe-disk gör att en dator startar på sekunder. Att byta en gammal hårddisk mot SSD är den bästa uppgraderingen som finns.",
        aplus: "M.2 är formen, NVMe och SATA är hur disken pratar. En M.2-plats kan stödja bara SATA, bara NVMe eller båda, så kolla manualen."
      },
      {
        ar: 2014, iso: "2014-08-11", datum: "augusti 2014", epok: 2, ikon: "🔌",
        titel: "USB-C",
        text: "Den nya kontakten USB-C var liten, gick att vända åt båda hållen och kunde föra ström, data och bild i samma kabel. I dag har både datorer och mobiler den, och EU kräver den på nya mobiler.",
        varfor: "En kabel till allt. Men alla USB-C-kablar klarar inte allt, så supporten får ofta förklara varför skärmen inte syns.",
        aplus: "USB 2.0 = 480 Mbit/s, USB 3.2 Gen 1 = 5 Gbit/s, Gen 2 = 10 Gbit/s. Thunderbolt 3/4 använder också USB-C-kontakten."
      },
      {
        ar: 2015, iso: "2015-07-29", datum: "29 juli 2015", epok: 2, ikon: "🔟",
        titel: "Windows 10",
        text: "Microsoft hoppade över nummer 9 och lovade att Windows 10 skulle uppdateras hela tiden i stället för att ersättas. Uppgraderingen var gratis för de flesta med Windows 7 och 8.",
        varfor: "Windows 10 blev det vanligaste systemet i världen och är fortfarande det du oftast möter i supporten.",
        aplus: "Windows Update, funktionsuppdateringar två gånger om året (senare en), Inställningar kontra Kontrollpanelen, winver visar versionen."
      },
      {
        ar: 2017, iso: "2017-05-12", datum: "12 maj 2017", epok: 2, ikon: "🦠",
        titel: "WannaCry",
        text: "Ett utpressningsvirus spred sig själv mellan datorer genom en lucka i fildelningen SMBv1 och låste filerna på över 200 000 datorer, bland annat på sjukhus i Storbritannien. Microsoft hade släppt en rättning två månader tidigare, men många hade inte uppdaterat.",
        varfor: "Det tydligaste exemplet på varför uppdateringar spelar roll. En enda opatchad dator kan smitta ett helt nät.",
        aplus: "Ransomware: koppla från nätet, återställ från säkerhetskopia. Stäng av SMBv1. SMB använder port 445."
      },
      {
        ar: 2018, iso: "2018-06-25", datum: "25 juni 2018", epok: 2, ikon: "🛡️",
        titel: "WPA3",
        text: "Wi-Fi Alliance presenterade WPA3, den första stora förbättringen av Wi-Fi-säkerheten på fjorton år. Ett nytt sätt att logga in gör det mycket svårare att knäcka lösenordet genom att gissa.",
        varfor: "Nya routrar har WPA3. Gamla prylar klarar det ibland inte, och då behövs ett blandläge.",
        aplus: "WEP (knäckt) → WPA (TKIP) → WPA2 (AES) → WPA3 (SAE). Hemma: Personal (lösenord). Företag: Enterprise med RADIUS."
      }
    ]
  },

  // ---------------------------------------------------------
  // League of Legends: säsonger, Worlds, Arcane och lore
  // ---------------------------------------------------------
  lol: {
    namn: "League of Legends",
    ikon: "⚔️",
    epoker: ["Början", "Den stora scenen", "Runeterra växer"],
    forsen: { namn: "Arcane-åren", fran: "2021-11-01" },
    handelser: [
      {
        ar: 2009, datum: "27 oktober 2009", epok: 0, ikon: "🌱",
        iso: "2009-10-27",
        titel: "League of Legends släpps",
        text: "Riot Games var en liten studio som ville göra ett gratisspel inspirerat av DotA, en egen bana i Warcraft III. Spelet släpptes med 40 champions och en enda karta, Summoner's Rift. Ingen visste då att det skulle bli ett av världens största spel.",
        varfor: "Gratis att spela och betala för utseenden blev affärsmodellen som en stor del av spelbranschen sedan kopierade."
      },
      {
        ar: 2011, datum: "juni 2011", epok: 0, ikon: "🏆",
        iso: "2011-06-20",
        titel: "Fnatic vinner första VM i Jönköping",
        text: "Det första världsmästerskapet avgjordes på DreamHack i Jönköping. Prispotten var 100 000 dollar och publiken satt nästan på scenen. Europeiska Fnatic vann finalen mot against All authority.",
        varfor: "Ett av världens största e-sportevenemang började alltså i Sverige, på en LAN-fest."
      },
      {
        ar: 2013, datum: "4 oktober 2013", epok: 1, ikon: "👑",
        iso: "2013-10-04",
        titel: "Faker vinner sitt första Worlds",
        text: "SK Telecom T1 med 17-årige Lee \"Faker\" Sang-hyeok vann Worlds inför fullsatta Staples Center i Los Angeles. Det var starten på en era där koreanska lag dominerade.",
        varfor: "Faker är fortfarande aktiv och har vunnit fler världsmästerskap än någon annan. Han är spelets största namn."
      },
      {
        ar: 2018, datum: "3 november 2018", epok: 1, ikon: "🐉",
        iso: "2018-11-03",
        titel: "Invictus Gaming slår Fnatic",
        text: "I finalen i Incheon stod Fnatic, med svenske Rekkles i laget, mot kinesiska Invictus Gaming. IG vann med 3–0 och tog Kinas första VM-titel. Koreas sexåriga svit var bruten.",
        varfor: "Kinas LPL blev en jämlike till Koreas LCK, och sedan dess avgörs Worlds oftast mellan de två regionerna."
      },
      {
        ar: 2021, datum: "6 november 2021", epok: 2, ikon: "🎬",
        iso: "2021-11-06",
        titel: "Arcane har premiär",
        text: "Netflix-serien om systrarna Vi och Jinx i städerna Piltover och Zaun gjordes av den franska studion Fortiche. Bilderna ser ut som målningar i rörelse. Serien blev en av Netflix mest sedda och vann flera Emmy-priser.",
        varfor: "Arcane visade att Runeterras lore räcker till stora berättelser, och många som aldrig spelat lärde känna karaktärerna."
      },
      {
        ar: 2024, datum: "2 november 2024", epok: 2, ikon: "⭐",
        iso: "2024-11-02",
        titel: "T1 vinner Worlds i London",
        text: "T1 slog Bilibili Gaming med 3–2 i en av de jämnaste finalerna någonsin, i O2 Arena i London. För Faker var det femte titeln, elva år efter den första.",
        varfor: "Elva år i toppen är nästan ovanligt i vanlig sport och nästan omöjligt i e-sport."
      },
      {
        ar: 2024, datum: "november 2024", epok: 2, ikon: "💥",
        iso: "2024-11-09",
        titel: "Arcane säsong 2 avslutar berättelsen",
        text: "Andra säsongen släpptes i tre akter under november och knöt ihop historien om Vi, Jinx, Jayce och Viktor. Riot bestämde att det skulle vara slutet på just den berättelsen.",
        varfor: "Riot har samtidigt sagt att fler serier från andra delar av Runeterra är på väg, så lore-tidslinjen får en fortsättning."
      },
      // ----- Små händelser (syns bara i Forsen) -----
      {
        ar: 2022, iso: "2022-11-05", datum: "5 november 2022", epok: 2, ikon: "🐕",
        titel: "DRX gör det omöjliga",
        text: "DRX hade fått kämpa sig in via kvalet och räknades som chanslösa. I finalen i San Francisco slog de ändå T1 med 3–2. Veteranen Deft fick till slut sin första VM-titel.",
        varfor: "Den största skrällen i Worlds historia. \"Underdog\"-berättelsen som alla LoL-fans minns."
      },
      {
        ar: 2023, iso: "2023-11-19", datum: "19 november 2023", epok: 2, ikon: "🏟️",
        titel: "T1 vinner på hemmaplan i Seoul",
        text: "Worlds hölls i Sydkorea och T1 vann finalen mot kinesiska Weibo Gaming med 3–0 i Gocheok Sky Dome. Det var Fakers fjärde titel.",
        varfor: "Starten på T1:s nya storhetstid: de vann även de två följande åren."
      },
      {
        ar: 2025, iso: "2025-11-09", datum: "9 november 2025", epok: 2, ikon: "🥉",
        titel: "T1 vinner tre år i rad",
        text: "I Chengdu i Kina slog T1 landsmännen KT Rolster i en jämn final. Det var första gången ett lag vann Worlds tre år i rad, och Fakers sjätte titel.",
        varfor: "Ett rekord som kanske aldrig slås."
      },
      // ----- Tillagda 2026-12-04 -----
      {
        ar: 2010, iso: "2010-07-13", datum: "13 juli 2010", epok: 0, ikon: "🏅",
        titel: "Säsong 1 börjar",
        text: "Riot startade den första rankade säsongen. Nu fanns det en stege att klättra på, och de bästa spelarna kunde kvalificera sig till ett världsmästerskap året efter.",
        varfor: "Säsongerna ger spelet en rytm som fortfarande gäller: ny säsong, ny ranking, och Worlds på hösten."
      },
      {
        ar: 2012, iso: "2012-10-13", datum: "13 oktober 2012", epok: 0, ikon: "🏆",
        titel: "Taipei Assassins vinner säsong 2",
        text: "Finalen spelades i Los Angeles med en prispott på två miljoner dollar, den största i e-sport då. Taiwanesiska Taipei Assassins slog koreanska Azubu Frost med 3–1, och över en miljon tittade samtidigt.",
        varfor: "Här blev Worlds ett riktigt sportevenemang med arena, publik och stora pengar."
      },
      {
        ar: 2013, iso: "2013-02-07", datum: "februari 2013", epok: 1, ikon: "📺",
        titel: "LCS startar",
        text: "Riot gjorde e-sporten till en egen liga med fasta lag, lön till spelarna och matcher varje vecka, ungefär som en vanlig idrottsliga. Europa och Nordamerika fick var sin LCS.",
        varfor: "Från turneringar då och då till en riktig liga. Det är grunden för LEC som du följer i dag."
      },
      {
        ar: 2014, iso: "2014-10-19", datum: "19 oktober 2014", epok: 1, ikon: "🏟️",
        titel: "Samsung White vinner i Seoul",
        text: "Finalen spelades på fotbollsstadion i Seoul inför omkring 40 000 åskådare. Samsung White vann klart med 3–1 mot kinesiska Star Horn Royal Club.",
        varfor: "Ett av de mest dominanta lagen genom tiderna och början på Koreas långa period i toppen."
      },
      {
        ar: 2015, iso: "2015-10-31", datum: "31 oktober 2015", epok: 1, ikon: "🏆",
        titel: "SKT vinner i Berlin",
        text: "SK Telecom T1 med Faker vann sin andra titel efter att ha förlorat bara en enda match på hela turneringen, i finalen mot KOO Tigers. Det var första gången finalen spelades i Europa sedan Jönköping.",
        varfor: "Faker blev den första spelaren med två VM-guld."
      },
      {
        ar: 2016, iso: "2016-10-29", datum: "29 oktober 2016", epok: 1, ikon: "🏆",
        titel: "SKT vinner igen",
        text: "SKT vann den första finalen som gick hela vägen till en femte match, mot Samsung Galaxy i Los Angeles. Därmed hade de vunnit tre av fyra VM.",
        varfor: "Den första \"T1-eran\". Ingen annan organisation har kommit i närheten av så många titlar."
      },
      {
        ar: 2017, iso: "2017-11-04", datum: "4 november 2017", epok: 1, ikon: "🐦",
        titel: "Samsung Galaxy hämnas i Fågelboet",
        text: "Finalen spelades på olympiastadion i Peking, \"Fågelboet\", med en drake i förstärkt verklighet som flög över publiken. Samsung Galaxy slog SKT med 3–0, året efter att de förlorat mot samma lag.",
        varfor: "En av de största revanscherna i e-sport, och en ceremoni som visade hur stor Worlds hade blivit."
      },
      {
        ar: 2018, iso: "2018-11-03", datum: "3 november 2018", epok: 1, ikon: "🎤",
        titel: "K/DA och POP/STARS",
        text: "På öppningsceremonin i Incheon framträdde Ahri, Akali, Evelynn och Kai'Sa som popgruppen K/DA tillsammans med riktiga sångare och hologram. Videon till POP/STARS fick hundratals miljoner visningar.",
        varfor: "Visade att League kunde vara musik och berättelser, inte bara ett spel. Ett första steg mot Arcane."
      },
      {
        ar: 2019, iso: "2019-01-18", datum: "18 januari 2019", epok: 1, ikon: "🇪🇺",
        titel: "EU LCS blir LEC",
        text: "Den europeiska ligan bytte namn till LEC och fick fasta platser för lagen, så att ingen kunde åka ur längre. Lagen köpte sina platser och fick dela på intäkterna.",
        varfor: "LEC är ligan du följer i Sportstatistik. Fasta lag gjorde det lättare att bygga organisationer som G2 och Fnatic."
      },
      {
        ar: 2019, iso: "2019-10-15", datum: "15 oktober 2019", epok: 1, ikon: "🎂",
        titel: "League fyller tio år",
        text: "På tioårsdagen presenterade Riot en hel räcka nyheter på en gång: kortspelet Legends of Runeterra, mobilversionen Wild Rift och en animerad serie som skulle heta Arcane.",
        varfor: "Här blev League en hel värld, Runeterra, med spel, musik och serier runt omkring."
      },
      {
        ar: 2019, iso: "2019-11-10", datum: "10 november 2019", epok: 1, ikon: "🔥",
        titel: "FunPlus Phoenix krossar G2",
        text: "G2 hade vunnit allt det året och var Europas stora hopp. Finalen i Paris blev ändå en enkel 3–0-seger för kinesiska FunPlus Phoenix.",
        varfor: "Europa var nära men inte hela vägen. Fortfarande har inget europeiskt lag vunnit sedan Fnatic 2011."
      },
      {
        ar: 2020, iso: "2020-10-31", datum: "31 oktober 2020", epok: 1, ikon: "😷",
        titel: "DAMWON vinner i pandemins bubbla",
        text: "På grund av pandemin spelades Worlds i Shanghai i en bubbla, med bara en liten publik på finalen. Koreanska DAMWON Gaming vann finalen mot Suning med 3–1.",
        varfor: "E-sport kunde fortsätta när nästan all annan sport stod still, eftersom allt redan fanns på nätet."
      },
      {
        ar: 2021, iso: "2021-11-06", datum: "6 november 2021", epok: 2, ikon: "🧊",
        titel: "EDward Gaming vinner på Island",
        text: "Samma dag som Arcane hade premiär vann kinesiska EDward Gaming finalen i Reykjavik mot DWG KIA, efter fem matcher. Hela turneringen spelades på Island för att kunna hålla smittan borta.",
        varfor: "En historisk helg för League: VM-final och Arcane på samma kväll."
      },
      {
        ar: 2024, iso: "2024-05-15", datum: "maj 2024", epok: 2, ikon: "🏛️",
        titel: "Faker först i Hall of Legends",
        text: "Riot startade en egen hall of fame för e-sporten, och den första som valdes in var Faker. Han fick bland annat ett eget skin-paket.",
        varfor: "Faker har spelat i T1 sedan 2013 och är det närmaste e-sporten har en levande legend."
      },
      {
        ar: 2026, iso: "2026-11-14", datum: "14 november 2026", epok: 2, ikon: "📺",
        titel: "Bilibili Gaming vinner Worlds 2026",
        text: "T1 jagade sin fjärde raka titel men slogs ut av Bilibili Gaming i semifinalen med 3–1. I finalen vann BLG med 3–1 mot Gen.G och tog Kinas första VM-guld sedan 2021.",
        varfor: "Slutet på T1:s långa svit. Resultaten kommer från Leaguepedia."
      }
    ]
  },

  // ---------------------------------------------------------
  // Claude och AI
  // ---------------------------------------------------------
  ai: {
    namn: "Claude & AI",
    ikon: "✨",
    epoker: ["Drömmen", "Maskinerna lär sig", "Språkmodellerna", "AI-racet"],
    forsen: { namn: "AI-racet", fran: "2022-11-01" },
    handelser: [
      {
        ar: 1950, datum: "oktober 1950", epok: 0, ikon: "🧩",
        iso: "1950-10-01",
        titel: "Turing frågar: kan maskiner tänka?",
        text: "Alan Turing skrev artikeln \"Computing Machinery and Intelligence\". I stället för att bråka om vad tänkande är föreslog han ett test: om en människa som chattar inte kan avgöra om den pratar med en maskin, då räknas maskinen som intelligent.",
        varfor: "Turingtestet är fortfarande det första många tänker på när de frågar om en AI är smart.",
        testa: "Fråga Claude: \"Skulle du klara Turingtestet? Var ärlig.\""
      },
      {
        ar: 1956, datum: "sommaren 1956", epok: 0, ikon: "🏫",
        iso: "1956-06-18",
        titel: "Ordet \"artificiell intelligens\" föds",
        text: "Ett tiotal forskare samlades på Dartmouth College i USA för att under en sommar lösa hur maskiner kan lära sig. De trodde att det skulle gå fort. Det tog i stället ungefär sjuttio år.",
        varfor: "Här fick området sitt namn, och här började en lång rad överdrivna förhoppningar följda av så kallade AI-vintrar."
      },
      {
        ar: 1997, datum: "11 maj 1997", epok: 1, ikon: "♟️",
        iso: "1997-05-11",
        titel: "Deep Blue slår Kasparov",
        text: "IBM:s schackdator Deep Blue vann en match över sex partier mot världsmästaren Garry Kasparov. Den förstod inte schack, utan räknade igenom omkring 200 miljoner ställningar i sekunden.",
        varfor: "Första gången en maskin slog en regerande världsmästare. Det visade både vad ren räknekraft kan göra och vad den saknar."
      },
      {
        ar: 2012, datum: "september 2012", epok: 1, ikon: "🖼️",
        iso: "2012-09-30",
        titel: "AlexNet ser bilder",
        text: "Ett neuralt nätverk som tränats på grafikkort vann bildtävlingen ImageNet med enorm marginal. Plötsligt ville alla forskare ha GPU:er, samma sorts kort som annars sitter i speldatorer.",
        varfor: "Startskottet för djupinlärning. Det är också förklaringen till att Nvidia i dag är ett av världens mest värdefulla företag."
      },
      {
        ar: 2017, datum: "juni 2017", epok: 2, ikon: "🔁",
        iso: "2017-06-12",
        titel: "Transformern uppfinns",
        text: "Google-forskare publicerade artikeln \"Attention Is All You Need\". Idén var att låta modellen titta på alla ord i en text samtidigt och själv lära sig vilka som hör ihop.",
        varfor: "Bokstaven T i GPT står för transformer. Claude bygger också på den här idén.",
        testa: "Be Claude: \"Förklara attention i en transformer som om jag var tio år.\""
      },
      {
        ar: 2022, datum: "30 november 2022", epok: 2, ikon: "💬",
        iso: "2022-11-30",
        titel: "ChatGPT släpps",
        text: "OpenAI släppte en gratis chatt som en forskningsförhandsvisning. Den fick en miljon användare på fem dagar, och språkmodeller gick på några veckor från forskning till vardag.",
        varfor: "Efter det här började alla stora teknikföretag tävla om AI-assistenter.",
        testa: "Jämför: ställ samma fråga till Claude och ChatGPT och se hur svaren skiljer sig."
      },
      {
        ar: 2023, datum: "14 mars 2023", epok: 3, ikon: "🟠",
        iso: "2023-03-14",
        titel: "Claude lanseras",
        text: "Anthropic, som grundats av tidigare OpenAI-forskare med fokus på säkerhet, släppte sin assistent Claude. Den tränades bland annat med en lista principer, en så kallad konstitution, för att vara hjälpsam utan att vara skadlig.",
        varfor: "Claude blev en av de mest använda AI-assistenterna, särskilt för att skriva och programmera.",
        testa: "Gå till claude.ai och be: \"Hjälp mig planera en resa till Köpenhamn i tre dagar.\""
      },
      {
        ar: 2026, datum: "17 april 2026", epok: 3, ikon: "🎨",
        iso: "2026-04-17",
        titel: "Claude Design",
        text: "Anthropic Labs släppte Claude Design, ett verktyg där man beskriver en bild, en prototyp eller en presentation och får den gjord. Designen kan sedan lämnas över till kodverktyget Claude Code och bli en riktig sida.",
        varfor: "AI rör sig från att svara på frågor till att göra hela arbeten, från ritning till färdig kod.",
        testa: "Öppna Claude Design och skriv: \"En affisch för en loppis på lördag, glada färger.\""
      },
      {
        ar: 2026, datum: "1 december 2026", epok: 3, ikon: "📦", nyhet: true,
        iso: "2026-12-01",
        titel: "Amazon släpper Ergo",
        text: "På konferensen AWS re:Invent i Las Vegas släppte Amazon Ergo, företagets första egna modell med öppna vikter. Den har 1,1 biljoner parametrar och är byggd för kod och AI-agenter. Vem som helst får ladda ner den gratis och köra den på egna servrar, även i kommersiella produkter. Amazon visade samtidigt chippet Trainium3SR som får Ergo att skriva svar ungefär fem gånger snabbare.",
        varfor: "De bästa öppna modellerna kom tidigare mest från Kina. Nu satsar ett stort amerikanskt bolag på samma sak, så att företag kan äga sin egen AI och hålla känslig data hos sig själva.",
        testa: "Fråga Claude: \"Vad är skillnaden mellan en modell med öppna vikter och en stängd modell?\""
      },
      // ----- Små händelser (syns bara i Forsen) -----
      {
        ar: 2023, iso: "2023-03-14", datum: "14 mars 2023", epok: 3, ikon: "4️⃣", liten: true,
        titel: "GPT-4 släpps samma dag som Claude",
        text: "OpenAI släppte GPT-4 samma dag som Anthropic släppte den första Claude. GPT-4 kunde även titta på bilder och klarade svåra prov som advokatexamen.",
        varfor: "Samma dag, två stora släpp. Tävlingen mellan AI-företagen hade börjat på allvar."
      },
      {
        ar: 2024, iso: "2024-03-04", datum: "4 mars 2024", epok: 3, ikon: "🎼",
        titel: "Claude 3-familjen",
        text: "Anthropic släppte tre modeller på en gång: Haiku (snabb), Sonnet (mellan) och Opus (smartast). Namnen kommer från poesi, från kort dikt till stort verk.",
        varfor: "Idén med en liten, en mellan och en stor modell blev standard i hela branschen."
      },
      {
        ar: 2024, iso: "2024-06-20", datum: "20 juni 2024", epok: 3, ikon: "🧱",
        titel: "Claude 3.5 Sonnet och Artifacts",
        text: "Den nya mellanmodellen slog till och med förra Opus. Samtidigt kom Artifacts: Claude kunde visa en färdig webbsida eller ett spel bredvid chatten.",
        varfor: "Här blev det på riktigt användbart att bygga saker tillsammans med AI, även för den som aldrig programmerat.",
        testa: "Be Claude: \"Gör ett litet memoryspel med fågelbilder som en artifact.\" Spelet dyker upp bredvid chatten."
      },
      {
        ar: 2025, iso: "2025-01-20", datum: "20 januari 2025", epok: 3, ikon: "🐋",
        titel: "DeepSeek-R1 skakar marknaden",
        text: "Kinesiska DeepSeek släppte en resonerande modell med öppna vikter som var nästan lika bra som de bästa, men sades ha kostat en bråkdel att träna. Nvidias aktie föll kraftigt veckan efter.",
        varfor: "Visade att öppna modeller kunde hänga med, vilket banade väg för fler, till exempel Amazons Ergo."
      },
      {
        ar: 2025, iso: "2025-05-22", datum: "22 maj 2025", epok: 3, ikon: "⌨️",
        titel: "Claude 4 och Claude Code",
        text: "Claude Opus 4 och Sonnet 4 släpptes, och samtidigt blev Claude Code tillgängligt för alla. Det är en AI som jobbar direkt i terminalen och kan läsa, ändra och testa kod i ett helt projekt.",
        varfor: "AI gick från att föreslå kod till att själv utföra längre arbeten.",
        testa: "Claude Code finns i appen och terminalen. Prova att be den göra en enkel hemsida åt dig i en tom mapp."
      },
      {
        ar: 2025, iso: "2025-11-24", datum: "24 november 2025", epok: 3, ikon: "🔶",
        titel: "Claude Opus 4.5",
        text: "Anthropic släppte Opus 4.5, som blev bäst i världen på flera kodtester och samtidigt billigare än föregångaren. Den kopplades också ihop med webbläsaren Chrome och Excel.",
        varfor: "Den smartaste modellen blev billig nog att använda till vardags."
      },
      // ----- Tillagda 2026-12-04 -----
      {
        ar: 1958, iso: "1958-07-08", datum: "juli 1958", epok: 0, ikon: "🧠",
        titel: "Perceptronen, en konstgjord nervcell",
        text: "Psykologen Frank Rosenblatt byggde en maskin som kunde lära sig skilja på enkla bilder genom att justera sina \"kopplingar\" efter varje fel. Tidningarna skrev att den snart skulle kunna gå, prata och tänka.",
        varfor: "Alla dagens språkmodeller är byggda av miljarder sådana konstgjorda nervceller i lager på lager.",
        testa: "Be Claude: \"Förklara en perceptron med ett exempel om att sortera äpplen och päron.\""
      },
      {
        ar: 1966, iso: "1966-01-01", datum: "1966", epok: 0, ikon: "💬",
        titel: "ELIZA, den första chattboten",
        text: "Joseph Weizenbaum på MIT skrev ett program som låtsades vara en terapeut. Det förstod ingenting, utan vände bara på det man skrev: \"Jag är ledsen\" blev \"Varför är du ledsen?\". Ändå blev många djupt fästa vid det.",
        varfor: "Människor tror gärna att en maskin förstår dem. Det är lika viktigt att komma ihåg i dag.",
        testa: "Be Claude: \"Låtsas vara ELIZA från 1966 i fem repliker, och förklara sedan hur du skilde dig från dig själv.\""
      },
      {
        ar: 1986, iso: "1986-10-09", datum: "oktober 1986", epok: 1, ikon: "🔁",
        titel: "Backpropagation",
        text: "David Rumelhart, Geoffrey Hinton och Ronald Williams visade hur ett nätverk med flera lager kan lära sig av sina misstag: felet skickas bakåt genom nätet och varje koppling justeras lite. Datorerna var för svaga för att det skulle bli stort direkt.",
        varfor: "Samma metod används när alla moderna AI-modeller tränas. Hinton fick Nobelpriset i fysik 2024."
      },
      {
        ar: 2011, iso: "2011-02-16", datum: "16 februari 2011", epok: 1, ikon: "❓",
        titel: "IBM Watson vinner Jeopardy!",
        text: "IBM:s dator Watson tävlade i frågesporten Jeopardy! mot de två bästa mänskliga mästarna och vann klart. Den förstod frågor med ordvitsar och dubbla betydelser, något som ansågs mycket svårt.",
        varfor: "Första gången en dator slog människor i något som handlade om vanligt språk."
      },
      {
        ar: 2016, iso: "2016-03-15", datum: "15 mars 2016", epok: 1, ikon: "⚫",
        titel: "AlphaGo slår Lee Sedol",
        text: "Brädspelet go har fler möjliga ställningar än det finns atomer i universum, så man trodde att en dator inte skulle slå en mästare på tio år till. DeepMinds AlphaGo vann med 4–1. Drag 37 i andra matchen var så ovanligt att experterna först trodde det var ett misstag.",
        varfor: "AI hittade på något nytt som människor inte hade tänkt på, i stället för att bara räkna snabbare."
      },
      {
        ar: 2018, iso: "2018-06-11", datum: "juni 2018", epok: 2, ikon: "1️⃣",
        titel: "GPT-1",
        text: "OpenAI tränade en transformer att gissa nästa ord i tusentals böcker. Den blev sedan bra på många språkuppgifter utan att ha tränats på just dem. Bokstäverna GPT betyder Generative Pre-trained Transformer.",
        varfor: "Receptet bakom ChatGPT och Claude: träna först på enorma mängder text, finjustera sedan."
      },
      {
        ar: 2020, iso: "2020-05-28", datum: "28 maj 2020", epok: 2, ikon: "3️⃣",
        titel: "GPT-3",
        text: "GPT-3 var över hundra gånger större än föregångaren, 175 miljarder parametrar. Plötsligt kunde den skriva texter, översätta och till och med enkel kod bara man gav den några exempel.",
        varfor: "Forskarna såg att större modeller fick nya förmågor av sig själva. Det startade kapplöpningen om att bygga större."
      },
      {
        ar: 2021, iso: "2021-01-28", datum: "2021", epok: 2, ikon: "🏗️",
        titel: "Anthropic grundas",
        text: "Syskonen Dario och Daniela Amodei lämnade OpenAI tillsammans med flera kollegor och startade Anthropic. Målet var att bygga AI som är säker, ärlig och hjälpsam, och att forska på hur man ser vad som händer inuti modellerna.",
        varfor: "Företaget bakom Claude.",
        testa: "Fråga Claude: \"Vad är Anthropics konstitution för Claude, och varför har ni en?\""
      },
      {
        ar: 2022, iso: "2022-04-06", datum: "6 april 2022", epok: 2, ikon: "🎨",
        titel: "DALL·E 2 målar med ord",
        text: "OpenAI visade en modell som skapade fotorealistiska bilder från en mening, som \"en astronaut som rider på en häst\". Samma år kom Midjourney och Stable Diffusion.",
        varfor: "AI kunde plötsligt skapa bilder, inte bara känna igen dem. Det startade också debatten om konstnärers rättigheter."
      },
      {
        ar: 2024, iso: "2024-09-12", datum: "12 september 2024", epok: 3, ikon: "🤔",
        titel: "Modeller som tänker först",
        text: "OpenAI släppte o1, en modell som \"tänker\" i flera steg innan den svarar. Den blev mycket bättre på matte och programmering. Snart kunde de flesta stora modeller tänka längre när uppgiften var svår, även Claude.",
        varfor: "Att låta modellen fundera längre blev ett nytt sätt att göra AI smartare, inte bara att göra den större.",
        testa: "Ge Claude en klurig gåta och slå på \"utökat tänkande\" (extended thinking). Läs hur den resonerar."
      },
      {
        ar: 2024, iso: "2024-11-25", datum: "25 november 2024", epok: 3, ikon: "🔌",
        titel: "MCP, USB-kontakten för AI",
        text: "Anthropic släppte Model Context Protocol, ett öppet sätt för AI att koppla in sig i andra program: kalendrar, mejl, filer och databaser. Snart använde även OpenAI och Google samma standard.",
        varfor: "Det är därför Claude kan läsa din kalender eller dina mappar. En standard för alla, precis som USB.",
        testa: "I Claude: Inställningar → Kopplingar (Connectors). Koppla till exempel Google Kalender och fråga \"Vad har jag för mig i veckan?\""
      },
      {
        ar: 2025, iso: "2025-08-07", datum: "7 augusti 2025", epok: 3, ikon: "5️⃣",
        titel: "GPT-5",
        text: "OpenAI släppte GPT-5, som själv väljer om den ska svara snabbt eller tänka länge. Den blev standard för alla som använder ChatGPT, även gratis.",
        varfor: "Kraftfull AI blev något alla hade i fickan, inte bara de som betalade."
      },
      {
        ar: 2025, iso: "2025-11-18", datum: "18 november 2025", epok: 3, ikon: "♊",
        titel: "Gemini 3",
        text: "Google släppte Gemini 3 och lade in den direkt i sökningen. Samtidigt kom Antigravity, Googles eget program för att bygga mjukvara med AI-agenter.",
        varfor: "Google, som uppfann transformern, var tillbaka i toppen. Tre jättar tävlade nu sida vid sida."
      },
      {
        ar: 2026, iso: "2026-06-09", datum: "9 juni 2026", epok: 3, ikon: "📜",
        titel: "Claude Fable 5, en ny sorts Claude",
        text: "Anthropic började den femte generationen med ett helt nytt namn bredvid Haiku, Sonnet och Opus: Fable. Den är mycket kraftfull men dyr att köra, så den använder upp användningsgränsen betydligt fortare än Opus. Sonnet 5 kom i slutet av juni och Opus 5 i juli.",
        varfor: "Fler nivåer att välja mellan: den snabba, den vardagliga, den smarta och den allra största.",
        testa: "Fundera på vilken modell som passar uppgiften: Haiku till snabba frågor, Sonnet och Opus till det mesta, Fable när det verkligen behövs."
      },
      {
        ar: 2026, iso: "2026-09-22", datum: "22 september 2026", epok: 3, ikon: "🔶",
        titel: "Opus 5.5 och GPT-6 samma dag",
        text: "Anthropic släppte Claude Opus 5.5 samma dag som OpenAI släppte nya versioner av GPT-6. Sonnet 5.5 kom en vecka senare och Haiku 5.5 i oktober.",
        varfor: "Opus 5.5 är modellen som hjälpte till att bygga den här tidslinjen.",
        testa: "Fråga Claude: \"Vilken modell är du, och vad är du bäst och sämst på?\""
      },
      {
        ar: 2026, iso: "2026-10-13", datum: "13 oktober 2026", epok: 3, ikon: "♊",
        titel: "Gemini 4",
        text: "Google släppte den första modellen i Gemini 4-familjen, Argon. Under hösten följde fler, till exempel Neon i november, som klarar en miljon tokens på en gång, ungefär tio tjocka böcker.",
        varfor: "Google släpper nu nya modeller nästan varje månad. Tempot i AI-racet är högre än någonsin."
      },
      {
        ar: 2025, iso: "2025-02-24", datum: "24 februari 2025", epok: 3, ikon: "🧪", liten: true,
        titel: "Claude 3.7 Sonnet och första Claude Code",
        text: "Claude 3.7 Sonnet blev den första Claude som kunde välja att tänka länge innan den svarade. Samtidigt kom en tidig testversion av Claude Code för terminalen.",
        varfor: "Början på Claude som kodar på egen hand i ett helt projekt."
      },
      {
        ar: 2026, iso: "2026-02-05", datum: "5 februari 2026", epok: 3, ikon: "🔶", liten: true,
        titel: "Claude Opus 4.6",
        text: "Ny version av Anthropics smartaste modell. Sonnet 4.6 följde tolv dagar senare.",
        varfor: "Anthropic släpper nu nya versioner med bara några månaders mellanrum."
      },
      {
        ar: 2026, iso: "2026-02-19", datum: "19 februari 2026", epok: 3, ikon: "♊", liten: true,
        titel: "Gemini 3.1 Pro",
        text: "Google släppte en förhandsversion av Gemini 3.1 Pro, tre månader efter Gemini 3.",
        varfor: "Alla tre jättarna uppdaterar nu sina modeller i samma tempo."
      },
      {
        ar: 2026, iso: "2026-03-06", datum: "6 mars 2026", epok: 3, ikon: "🟢", liten: true,
        titel: "GPT-5.4",
        text: "OpenAI släppte GPT-5.4. Några dagar senare kom mindre och billigare versioner, Mini och Nano.",
        varfor: "Små modeller blir viktiga för appar som behöver svara snabbt och billigt."
      },
      {
        ar: 2026, iso: "2026-04-16", datum: "16 april 2026", epok: 3, ikon: "🔶", liten: true,
        titel: "Claude Opus 4.7",
        text: "Ytterligare en Opus 4-version, dagen före Claude Design.",
        varfor: "Bättre modeller gör verktyg som Claude Design möjliga."
      },
      {
        ar: 2026, iso: "2026-04-23", datum: "23 april 2026", epok: 3, ikon: "🟢", liten: true,
        titel: "GPT-5.5",
        text: "OpenAI släppte GPT-5.5 och en ännu starkare Pro-version för svåra uppgifter.",
        varfor: "Kapplöpningen mellan OpenAI och Anthropic fortsätter vecka för vecka."
      },
      {
        ar: 2026, iso: "2026-04-24", datum: "24 april 2026", epok: 3, ikon: "🐋", liten: true,
        titel: "DeepSeek V4",
        text: "Kinesiska DeepSeek släppte V4 i två storlekar, Pro och Flash, med öppna vikter.",
        varfor: "De öppna modellerna från Kina fortsätter att ligga nära de stängda."
      },
      {
        ar: 2026, iso: "2026-05-28", datum: "28 maj 2026", epok: 3, ikon: "🔶", liten: true,
        titel: "Claude Opus 4.8",
        text: "Sista modellen i Claude 4-familjen, bara två veckor innan generation 5 började.",
        varfor: "Avslutningen på Claude 4-eran."
      },
      {
        ar: 2026, iso: "2026-06-30", datum: "30 juni 2026", epok: 3, ikon: "🎵", liten: true,
        titel: "Claude Sonnet 5",
        text: "Den vardagliga mellanmodellen fick sin femte generation, tre veckor efter Fable 5.",
        varfor: "Sonnet är den modell flest använder, så en ny Sonnet märks för många."
      },
      {
        ar: 2026, iso: "2026-07-24", datum: "24 juli 2026", epok: 3, ikon: "🔶", liten: true,
        titel: "Claude Opus 5",
        text: "Anthropics smarta modell fick nummer 5.",
        varfor: "Nu fanns hela femte generationen: Fable, Sonnet och Opus."
      },
      {
        ar: 2026, iso: "2026-08-10", datum: "10 augusti 2026", epok: 3, ikon: "🦙", liten: true,
        titel: "Meta tillbaka med öppna vikter",
        text: "Efter att Llama 4 tagits emot dåligt satsade Meta på stängda modeller. I augusti kom de ändå tillbaka med en öppen modell, Muse Glimmer.",
        varfor: "Frågan om AI ska vara öppen eller stängd är en av de stora striderna."
      },
      {
        ar: 2026, iso: "2026-09-03", datum: "3 september 2026", epok: 3, ikon: "🟢", liten: true,
        titel: "GPT-6",
        text: "OpenAI släppte den första modellen i GPT-6-familjen. Fler varianter kom under hösten, med namn som Sol, Luna och Terra.",
        varfor: "En ny generation från företaget bakom ChatGPT."
      },
      {
        ar: 2026, iso: "2026-10-06", datum: "6 oktober 2026", epok: 3, ikon: "🇫🇷", liten: true,
        titel: "Mistral Large 4",
        text: "Franska Mistral, Europas största AI-företag, släppte Large 4.",
        varfor: "Europa vill ha egna modeller i stället för att vara beroende av USA och Kina."
      },
      {
        ar: 2026, iso: "2026-10-07", datum: "7 oktober 2026", epok: 3, ikon: "🍃", liten: true,
        titel: "Claude Haiku 5.5",
        text: "Den snabba och billiga Claude fick version 5.5, efter Opus och Sonnet.",
        varfor: "Haiku används ofta som hjälpreda i bakgrunden när andra modeller jobbar."
      },
      {
        ar: 2026, iso: "2026-11-09", datum: "9 november 2026", epok: 3, ikon: "📜", liten: true,
        titel: "Claude Fable 5.2",
        text: "Den största Claude-modellen fick en ny version.",
        varfor: "Fable uppdateras nu lika ofta som de andra."
      },
      {
        ar: 2026, iso: "2026-11-16", datum: "16 november 2026", epok: 3, ikon: "🐉", liten: true,
        titel: "Qwen4 Max",
        text: "Alibaba släppte fjärde generationen av sina Qwen-modeller.",
        varfor: "Kina har flera starka AI-bolag: DeepSeek, Alibaba och Moonshot med Kimi."
      },
      {
        ar: 2026, iso: "2026-11-17", datum: "17 november 2026", epok: 3, ikon: "🟢", liten: true,
        titel: "GPT-6.2",
        text: "OpenAI släppte GPT-6.2 i varianterna Sol och Astra.",
        varfor: "Tre GPT-6-versioner på tre månader."
      },
      {
        ar: 2026, iso: "2026-11-18", datum: "18 november 2026", epok: 3, ikon: "♊", liten: true,
        titel: "Gemini 4 Neon",
        text: "Google släppte Neon, en snabb och billigare Gemini 4 som klarar en miljon tokens. Google sa att den hamnade på tredje plats på ett stort oberoende test av AI-modeller.",
        varfor: "Billigare och snabbare modeller nära toppen gör AI möjligt i fler appar."
      },
      {
        ar: 2026, iso: "2026-12-01", datum: "1 december 2026", epok: 3, ikon: "🏢", liten: true,
        titel: "Claude på företagens egna servrar",
        text: "På samma konferens där Ergo visades berättade Amazon att företag kan köra Claude i sina egna datorhallar, inte bara i molnet.",
        varfor: "Banker och myndigheter som inte får skicka data till molnet kan nu använda Claude."
      }
    ]
  },

  // ---------------------------------------------------------
  // Böcker och dystopier
  // ---------------------------------------------------------
  bok: {
    namn: "Dystopier",
    ikon: "📖",
    epoker: ["Drömmen om det perfekta", "Mardrömmarna", "Varningarna", "1984 i vår tid"],
    forsen: { namn: "1984 i vår tid", fran: "2017-01-01" },
    handelser: [
      {
        ar: 1516, epok: 0, ikon: "🏝️",
        iso: "1516-12-01",
        titel: "Utopia",
        text: "Thomas More beskrev en påhittad ö där allt ägs gemensamt och ingen är fattig. Namnet är ett grekiskt ordskämt: det kan läsas som \"ingen plats\" men låter som \"god plats\".",
        varfor: "Utan utopin ingen dystopi. Alla senare böcker på den här linjen svarar på samma fråga: vad händer när någon försöker bygga det perfekta samhället?"
      },
      {
        ar: 1924, epok: 1, ikon: "🔢",
        iso: "1924-01-01",
        titel: "Vi",
        text: "Jevgenij Zamjatin skrev om ett samhälle där människor har nummer i stället för namn och bor i glashus så att alla kan se dem. Boken förbjöds i Sovjetunionen och kom därför först ut på engelska.",
        varfor: "Den första stora moderna dystopin. Både Huxley och Orwell lånade idéer härifrån."
      },
      {
        ar: 1932, epok: 1, ikon: "💊",
        iso: "1932-01-01",
        titel: "Du sköna nya värld",
        text: "Aldous Huxley skildrade en värld där ingen behöver förbjudas något, eftersom alla hålls nöjda med drogen soma, nöjen och sex. Människor odlas i fabriker och är lyckliga med sin plats.",
        varfor: "Huxleys skräck var att vi frivilligt ger upp friheten för bekvämlighet. Den tanken känns mer aktuell för varje år."
      },
      {
        ar: 1940, epok: 1, ikon: "🧪",
        iso: "1940-01-01",
        titel: "Kallocain",
        text: "Karin Boye skrev om kemisten Leo Kall som uppfinner en sanningsdrog. Staten kan plötsligt straffa människor för deras tankar, inte bara för vad de gör.",
        varfor: "Sveriges viktigaste dystopi, skriven med Hitlers Tyskland och Stalins Sovjet som bakgrund."
      },
      {
        ar: 1945, datum: "17 augusti 1945", epok: 2, ikon: "🐷",
        iso: "1945-08-17",
        titel: "Djurfarmen",
        text: "George Orwell berättade den ryska revolutionen som en fabel. Djuren jagar bort bonden, men grisarna blir till slut precis som människorna de störtat. \"Alla djur är jämlika, men vissa är mer jämlika än andra.\"",
        varfor: "Kort och enkel på ytan, men den visar steg för steg hur makt korrumperar."
      },
      {
        ar: 1949, datum: "8 juni 1949", epok: 2, ikon: "👁️",
        iso: "1949-06-08",
        titel: "1984",
        text: "Winston Smith arbetar med att skriva om historien på Sanningsministeriet. Storebror ser dig, språket nyspråk krymps så att farliga tankar inte går att formulera, och två plus två blir fem om partiet säger det.",
        varfor: "Ord som storebror, nyspråk och tankebrott används än i dag, särskilt i debatter om övervakning och data."
      },
      {
        ar: 1953, epok: 2, ikon: "🔥",
        iso: "1953-10-19",
        titel: "Fahrenheit 451",
        text: "Ray Bradbury skrev om brandmannen Guy Montag, vars jobb är att bränna böcker. Det otäcka är att folk själva slutat läsa, eftersom väggstora skärmar är så mycket roligare.",
        varfor: "Den ligger mittemellan Orwell och Huxley: censur, men en censur som folk själva välkomnar."
      },
      {
        ar: 1985, epok: 2, ikon: "📺",
        iso: "1985-01-01",
        titel: "Underhållning till döds",
        text: "Neil Postman jämförde 1984 med Du sköna nya värld och kom fram till att Huxley hade mer rätt. Vi blir inte förtryckta av det vi hatar, utan distraherade av det vi älskar. Hans exempel var TV.",
        varfor: "Byt TV mot sociala medier så låter boken som den skrevs i dag."
      },
      // ----- Små händelser (syns bara i Forsen) -----
      {
        ar: 2017, iso: "2017-01-25", datum: "januari 2017", epok: 3, ikon: "📈", liten: true,
        titel: "1984 toppar försäljningslistan",
        text: "När en rådgivare i Vita huset pratade om \"alternativa fakta\" rusade 1984 upp till förstaplatsen på Amazons lista, 68 år efter att boken kom ut. Förlaget fick trycka nya upplagor.",
        varfor: "Boken känns aktuell varje gång någon försöker bestämma vad som är sant."
      },
      {
        ar: 2019, iso: "2019-09-10", datum: "10 september 2019", epok: 3, ikon: "📕", liten: true,
        titel: "Testamentena",
        text: "Margaret Atwood släppte uppföljaren till Tjänarinnans berättelse från 1985, efter att TV-serien gjort boken populär igen. Den vann Bookerpriset.",
        varfor: "Dystopin lever: nya böcker skrivs fortfarande i samma tradition som Orwell och Huxley."
      },
      {
        ar: 2021, iso: "2021-01-01", datum: "1 januari 2021", epok: 3, ikon: "🔓", liten: true,
        titel: "Orwell blir fri att ge ut",
        text: "Orwell dog 1950. I EU gäller upphovsrätten i 70 år efter författarens död, så från nyåret 2021 fick vem som helst ge ut 1984 och Djurfarmen. Det kom snabbt flera nya svenska översättningar.",
        varfor: "Därför kan du hitta 1984 gratis och i många olika översättningar i dag."
      },
      // ----- Tillagda 2026-12-04 -----
      {
        ar: 1726, iso: "1726-10-28", datum: "28 oktober 1726", epok: 0, ikon: "🧭",
        titel: "Gullivers resor",
        text: "Jonathan Swift skickade sin hjälte till påhittade länder: små lilliputter som krigar om vilken ände man ska knäcka ett ägg på, och en flygande ö där forskare är så upptagna av teorier att de glömmer verkligheten. Den lästes som ett äventyr men var en elak satir över England.",
        varfor: "Grundtricket i dystopier: visa vår egen värld genom en påhittad, så att man ser den med nya ögon."
      },
      {
        ar: 1818, iso: "1818-01-01", datum: "1 januari 1818", epok: 0, ikon: "⚡",
        titel: "Frankenstein",
        text: "Mary Shelley var 20 år när boken kom ut. Forskaren Victor Frankenstein skapar liv men flyr från det han gjort, och varelsen blir ensam och farlig. Boken räknas ofta som den första science fiction-romanen.",
        varfor: "Frågan om vem som bär ansvaret för en skapelse som blir smartare och starkare än väntat ställs i dag om AI."
      },
      {
        ar: 1888, iso: "1888-01-01", datum: "1888", epok: 0, ikon: "🌅",
        titel: "Ser tillbaka från år 2000",
        text: "Amerikanen Edward Bellamy skrev om en man som somnar 1887 och vaknar år 2000 i ett rättvist samhälle utan fattigdom, där allt delas lika. Boken blev en jättesuccé och fick över hundra klubbar att bildas för att förverkliga idéerna.",
        varfor: "Utopin på sin höjdpunkt. Det dröjde inte länge innan författare började fråga vad som händer när en sådan dröm tvingas på människor."
      },
      {
        ar: 1895, iso: "1895-01-01", datum: "1895", epok: 0, ikon: "⏱️",
        titel: "Tidsmaskinen",
        text: "H.G. Wells tidsresenär åker 800 000 år fram och hittar mänskligheten delad i två arter: de vackra men hjälplösa Eloi ovan jord och de mörka Morlocks som arbetar under jorden och äter dem.",
        varfor: "Klyftan mellan rika och fattiga dragen till sin spets. Wells uppfann också själva idén om en tidsmaskin."
      },
      {
        ar: 1909, iso: "1909-11-01", datum: "november 1909", epok: 1, ikon: "📡",
        titel: "Maskinen stannar",
        text: "I E.M. Forsters novell bor alla ensamma i rum under jorden och pratar med varandra genom skärmar. En enorm Maskin sköter allt, och folk har glömt hur den fungerar. Så en dag börjar den gå sönder.",
        varfor: "Skriven 1909, men den beskriver videosamtal, att leva genom skärmar och hur beroende vi är av system ingen förstår."
      },
      {
        ar: 1921, iso: "1921-01-25", datum: "25 januari 1921", epok: 1, ikon: "🤖",
        titel: "R.U.R. och ordet robot",
        text: "I tjecken Karel Čapeks pjäs tillverkar en fabrik konstgjorda arbetare som till slut gör uppror mot människorna. Ordet robot kommer från tjeckiskans robota, tvångsarbete.",
        varfor: "Hela berättelsen om maskiner som tar över börjar här, med ett ord som i dag finns i alla språk."
      },
      {
        ar: 1962, iso: "1962-01-01", datum: "1962", epok: 2, ikon: "🍊",
        titel: "A Clockwork Orange",
        text: "Anthony Burgess berättar om den våldsamme tonåringen Alex som staten \"botar\" genom att tvinga honom att titta på våld tills han mår illa av det. Men kan en människa vara god om hon inte får välja?",
        varfor: "En dystopi om vad staten får göra med en människas fria vilja, även när syftet är gott."
      },
      {
        ar: 1968, iso: "1968-01-01", datum: "1968", epok: 2, ikon: "🐑",
        titel: "Drömmer androider om elektriska får?",
        text: "Philip K. Dick skrev om en jägare som ska spåra upp förrymda androider som ser ut precis som människor. Testet för att avslöja dem mäter medkänsla. Boken blev filmen Blade Runner.",
        varfor: "Vad skiljer en människa från en maskin som beter sig mänskligt? Frågan är aktuellare än någonsin med AI."
      },
      {
        ar: 1984, iso: "1984-07-01", datum: "juli 1984", epok: 2, ikon: "🕶️",
        titel: "Neuromancer och cyberrymden",
        text: "William Gibsons hacker Case kopplar in hjärnan i ett globalt datornät han kallar cyberspace. Världen styrs av jättebolag, och en AI planerar i hemlighet att bli fri. Boken skapade genren cyberpunk.",
        varfor: "Skriven innan nästan någon hade internet. Ordet cyberspace och bilden av hackare kommer härifrån."
      },
      {
        ar: 1985, iso: "1985-09-01", datum: "1985", epok: 2, ikon: "🟥",
        titel: "Tjänarinnans berättelse",
        text: "I Margaret Atwoods Gilead har en religiös regim tagit makten i USA. Kvinnor får inte läsa, äga något eller ha arbete, och de få som kan få barn tvingas föda åt makthavarna. Atwood tog bara med saker som någon gång hänt på riktigt.",
        varfor: "Visar hur snabbt rättigheter kan försvinna. De röda dräkterna har blivit en symbol i demonstrationer över hela världen."
      },
      {
        ar: 1992, iso: "1992-06-01", datum: "1992", epok: 2, ikon: "🥽",
        titel: "Snow Crash och metaversum",
        text: "Neal Stephenson skrev om en framtid där staten har sålts ut till företag och folk flyr in i en virtuell värld som han kallade metaversum. Där har alla en avatar.",
        varfor: "Orden metaversum och avatar fick sin moderna betydelse här. När Facebook döpte om sig till Meta 2021 var det just metaversum de pratade om."
      },
      {
        ar: 1993, iso: "1993-04-26", datum: "1993", epok: 2, ikon: "🎁",
        titel: "Den utvalde",
        text: "I Lois Lowrys bok har samhället tagit bort smärta, krig och färger. Alla får sina jobb tilldelade. Tolvårige Jonas blir den som ska bära minnena av hur världen var förr, och förstår vad de har förlorat.",
        varfor: "En av de första dystopierna skrivna för unga, och en förebild till Hungerspelen och Divergent."
      },
      {
        ar: 2005, iso: "2005-03-03", datum: "2005", epok: 2, ikon: "🍂",
        titel: "Never Let Me Go",
        text: "Kazuo Ishiguros elever på en engelsk internatskola växer upp till synes vanligt, men de har skapats för att donera sina organ. Det hemska berättas lugnt, nästan i förbifarten.",
        varfor: "En tyst dystopi om hur människor accepterar orättvisor när de har vuxit upp med dem."
      },
      {
        ar: 2008, iso: "2008-09-14", datum: "14 september 2008", epok: 2, ikon: "🏹",
        titel: "Hungerspelen",
        text: "Suzanne Collins Panem tvingar varje år barn från de fattiga distrikten att slåss till döden i ett tv-sänt spel. Katniss Everdeen ställer upp i sin lillasysters ställe.",
        varfor: "Gjorde dystopin till en av de mest lästa genrerna bland unga. Underhållning som vapen, precis som Postman varnade för."
      },
      {
        ar: 2011, iso: "2011-12-04", datum: "4 december 2011", epok: 2, ikon: "📱",
        titel: "Black Mirror",
        text: "Charlie Brookers tv-serie visar en ny skräckvärld i varje avsnitt, nästan alltid byggd på teknik vi redan har: betyg på allt man gör, minnen som spelas upp och sociala medier som styr livet.",
        varfor: "Dystopin flyttade från framtiden till nästa år. Den svarta spegeln är telefonen när skärmen är släckt."
      },
      {
        ar: 2013, iso: "2013-10-08", datum: "oktober 2013", epok: 2, ikon: "⭕",
        titel: "The Circle",
        text: "I Dave Eggers roman jobbar Mae på världens största teknikföretag, där allt ska delas och \"hemligheter är lögner\". Hon börjar sända hela sitt liv direkt.",
        varfor: "Storebror behöver inte tvinga någon. I The Circle övervakar folk sig själva och tycker att det är bra."
      },
      {
        ar: 2017, iso: "2017-04-26", datum: "26 april 2017", epok: 3, ikon: "📺",
        titel: "Tjänarinnans berättelse blir tv-serie",
        text: "Tv-serien med Elisabeth Moss blev en enorm framgång och vann bland annat Emmy för bästa dramaserie. Boken från 1985 började sälja som aldrig förr, och Atwood skrev en fortsättning.",
        varfor: "Samma år som 1984 toppade listorna visade det att gamla dystopier kändes nya igen."
      },
      {
        ar: 2021, iso: "2021-03-02", datum: "2 mars 2021", epok: 3, ikon: "☀️",
        titel: "Klara och solen",
        text: "Kazuo Ishiguro, nu Nobelpristagare, berättar genom Klara, en robot som köps som vän åt en sjuk flicka. Klara ser världen på sitt eget sätt och tror att solen kan bota.",
        varfor: "En dystopi sedd genom ögonen på en AI. Den ställer frågan om en maskin kan älska, året innan ChatGPT kom."
      }
    ]
  }
};
