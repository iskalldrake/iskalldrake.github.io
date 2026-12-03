// Den här filen skapas av bygg_fragor.py. Ändra inte här,
// ändra i anteckningar/aplus/fragebank/ och kör skriptet igen.
window.FRAGOR = [
 {
  "id": "C1.1-01",
  "core": 1,
  "doman": 1,
  "typ": "flerval",
  "fraga": "En kund säger att den bärbara datorns batteri bara räcker 40 minuter. När du tittar närmare ser du att pekplattan har börjat lyfta och att botten buktar ut lite. Vad gör du?",
  "alternativ": {
   "A": "Trycker tillbaka pekplattan och skruvar fast den hårdare",
   "B": "Kalibrerar batteriet genom att ladda ur det helt några gånger",
   "C": "Stänger av datorn, slutar ladda den, byter batteriet och lämnar det gamla till batteriåtervinning",
   "D": "Uppdaterar BIOS och drivrutinen för strömhantering"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Då trycker du på ett svullet batteri. Det kan spricka och börja brinna. Pekplattan lyfter för att batteriet under den har svällt.",
   "B": "Fel. Kalibrering hjälper när batterimätaren visar fel, inte när batteriet är fysiskt skadat. Att köra ett svullet batteri i botten ökar bara risken.",
   "C": "Rätt! Ett svullet litiumjonbatteri (swollen battery) kan börja brinna. Sluta använda det direkt, stick aldrig hål på det och släng det aldrig i vanliga soporna.",
   "D": "Fel. Mjukvara kan inte laga ett batteri som har svällt. Det är ett fysiskt fel."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Svullet batteri = brandrisk. Stoppa, byt, återvinn."
 },
 {
  "id": "C1.1-02",
  "core": 1,
  "doman": 1,
  "typ": "flerval",
  "fraga": "Du har bytt skärmpanelen på en bärbar dator. Allt ser bra ut, men nu är Wi-Fi-signalen mycket svag. Vad är troligast?",
  "alternativ": {
   "A": "Wi-Fi-antennerna sitter i skärmlocket, och en antennkabel har kommit i kläm eller inte kopplats tillbaka till det trådlösa kortet",
   "B": "Den nya skärmen stör Wi-Fi med sitt ljus",
   "C": "Batteriet ger för lite ström till nätverkskortet",
   "D": "Routern behöver startas om"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! I de flesta bärbara datorer går antennkablarna upp runt skärmen, eftersom det är den högsta punkten. Därför påverkas Wi-Fi när man har skärmen isär.",
   "B": "Fel. Skärmens ljus stör inte radiovågor. Det är kablarna i locket som är problemet.",
   "C": "Fel. Ett svagt batteri gör inte Wi-Fi-signalen svagare. Det hade märkts på hela datorn.",
   "D": "Fel. Felet kom precis efter ditt ingrepp i skärmen. Felsökningsmetoden säger: fråga vad som har ändrats. Det som ändrats är skärmen, inte routern."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Wi-Fi-antennen sitter i locket. Har du haft skärmen isär och Wi-Fi blir sämre, kolla antennkablarna."
 },
 {
  "id": "C1.1-03",
  "core": 1,
  "doman": 1,
  "typ": "flerval",
  "fraga": "En användare vill komma till skrivbordet, sätta i EN kabel i sin bärbara dator och få två externa skärmar, trådat nätverk, laddning och tangentbord. Vad rekommenderar du?",
  "alternativ": {
   "A": "En Bluetooth-adapter",
   "B": "En vanlig USB-hubb utan egen ström",
   "C": "En KVM-switch",
   "D": "En dockningsstation (docking station) via Thunderbolt eller USB-C"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Bluetooth räcker för tangentbord och mus, men inte för skärmar, trådat nätverk eller laddning.",
   "B": "Fel. En enkel hubb ger fler USB-portar, men oftast inga skärmar, inget nätverk och ingen laddning.",
   "C": "Fel. En KVM-switch låter EN skärm, ett tangentbord och en mus styra FLERA datorer. Det är tvärtom mot vad användaren vill.",
   "D": "Rätt! En docka samlar skärmar, nätverk, USB och laddning i en enda kabel. En portreplikator (port replicator) är en enklare variant av samma idé."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "En kabel till allt = docking station (Thunderbolt eller USB-C). Port replicator är lillebror. KVM är tvärtom: en skärm till flera datorer."
 },
 {
  "id": "C1.1-04",
  "core": 1,
  "doman": 1,
  "typ": "flerval",
  "fraga": "En surfplatta har tappats i golvet. Bilden ser perfekt ut, men när användaren trycker på en ikon reagerar skärmen en bit bredvid, och ibland trycks saker av sig själv. Vilken del är trasig?",
  "alternativ": {
   "A": "Digitizern, alltså pekskiktet som läser av fingret",
   "B": "Bakgrundsbelysningen (backlight)",
   "C": "Wi-Fi-kortet",
   "D": "Grafikkretsen (GPU)"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! Digitizern (digitizer) är lagret som omvandlar tryck till koordinater. Bilden kommer från en annan del, därför kan bilden vara hel fast pekfunktionen är trasig.",
   "B": "Fel. Trasig bakgrundsbelysning ger en mörk skärm. Här är bilden perfekt.",
   "C": "Fel. Wi-Fi har inget med pekskärmen att göra.",
   "D": "Fel. Grafikkretsen ritar bilden. Bilden är ju hel, så GPU:n gör sitt jobb."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Bilden = panelen (LCD/OLED). Pekningen = digitizern."
 },
 {
  "id": "C1.1-05",
  "core": 1,
  "doman": 1,
  "typ": "flerval",
  "fraga": "En bärbar dator startar, men skärmen är nästan svart. Lyser du med en ficklampa snett mot skärmen kan du se skrivbordet svagt. Vad är trasigt?",
  "alternativ": {
   "A": "Digitizern",
   "B": "Döda pixlar (dead pixels)",
   "C": "Fel upplösning i Windows",
   "D": "Bakgrundsbelysningen (backlight), eller på äldre skärmar inverteraren (inverter) som driver den"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Digitizern sköter bara pekningen. Den gör inte skärmen mörk.",
   "B": "Fel. Döda pixlar är små enstaka prickar. Här är hela skärmen mörk.",
   "C": "Fel. Fel upplösning ger en suddig eller utdragen bild, inte en mörk.",
   "D": "Rätt! Bilden finns, den är bara inte upplyst. Då är det ljuset bakom panelen som har slutat fungera. Äldre LCD-skärmar med lysrör (CCFL) hade en inverter som ofta gick sönder."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Ficklampstestet: syns bilden svagt är det belysningen, inte bilden."
 },
 {
  "id": "C1.1-06",
  "core": 1,
  "doman": 1,
  "typ": "valj2",
  "fraga": "En säljare sitter på ett tåg utan Wi-Fi och måste skicka ett stort mejl från sin bärbara dator. Hon har en smartphone med mobildata. Vilka TVÅ sätt kan ge datorn internet? (Välj två)",
  "alternativ": {
   "A": "Slå på mobilt hotspot (mobile hotspot) på telefonen och anslut datorn via Wi-Fi",
   "B": "Para ihop telefonen och datorn för att dela skärmen (screen mirroring)",
   "C": "Hålla telefonen mot datorn och använda NFC",
   "D": "Koppla telefonen med USB-kabel och slå på USB-delning (USB tethering)"
  },
  "poster": [],
  "ratt": "AD",
  "forklaringar": {
   "A": "Rätt! Telefonen blir en liten trådlös router som delar sin mobildata.",
   "B": "Fel. Skärmdelning visar bilden, men ger inte datorn någon internetanslutning.",
   "C": "Fel. NFC når bara några centimeter och är gjort för små mängder data, som betalningar. Det delar inte internet.",
   "D": "Rätt! Samma idé som hotspot, fast genom kabeln. Ofta stabilare och telefonen laddas samtidigt."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Hotspot = dela via Wi-Fi. USB tethering = dela via kabel. Båda använder telefonens mobildata."
 },
 {
  "id": "C1.1-07",
  "core": 1,
  "doman": 1,
  "typ": "flerval",
  "fraga": "Ett företag vill kunna radera förlorade jobbmobiler på distans, kräva PIN-kod och skicka ut företagsappar till alla anställdas telefoner. Vad behöver de?",
  "alternativ": {
   "A": "En VPN-tjänst",
   "B": "MDM (Mobile Device Management)",
   "C": "En hypervisor",
   "D": "SSO (Single Sign-On)"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. VPN krypterar trafiken mellan mobilen och företaget, men kan inte radera telefonen eller kräva PIN.",
   "B": "Rätt! MDM är ett centralt system för att styra mobiler: regler, appar, kryptering och fjärrradering (remote wipe). MAM (Mobile Application Management) är en lättare variant som bara styr jobbapparna, bra när folk använder sina egna mobiler (BYOD).",
   "C": "Fel. En hypervisor kör virtuella maskiner. Den har inget med mobilhantering att göra.",
   "D": "Fel. SSO betyder en inloggning för många tjänster. Det styr inte själva telefonen."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "MDM = Mobile Device Management: företaget styr telefonen (PIN-krav, appar, remote wipe)."
 },
 {
  "id": "C1.1-08",
  "core": 1,
  "doman": 1,
  "typ": "ordning",
  "fraga": "En användare ska koppla nya Bluetooth-hörlurar till sin telefon. Sätt stegen i den ordning CompTIA vill ha dem.",
  "alternativ": {
   "A": "Leta efter enheter på telefonen och välj hörlurarna",
   "B": "Testa att ljudet fungerar",
   "C": "Slå på Bluetooth på telefonen",
   "D": "Sätt hörlurarna i parkopplingsläge (pairing mode)",
   "E": "Bekräfta eller skriv in PIN-koden om telefonen ber om det"
  },
  "poster": [],
  "ratt": "CDAEB",
  "forklaringar": {},
  "losning": [
   "Slå på Bluetooth på telefonen",
   "Sätt hörlurarna i parkopplingsläge (pairing mode)",
   "Leta efter enheter på telefonen och välj hörlurarna",
   "Bekräfta eller skriv in PIN-koden om telefonen ber om det",
   "Testa att ljudet fungerar"
  ],
  "forklaring": "Ordningen är: slå på Bluetooth, gör enheten upptäckbar (pairing), sök och välj, bekräfta PIN, testa. Det sista steget glöms ofta bort, men på provet ingår det: du har inte löst något förrän du har testat det. Samma tanke som steget \"verifiera\" i felsökningsmetoden.",
  "minnesregel": "On, Pair mode, Pick, PIN, Play: slå på, parkopplingsläge, välj, PIN, testa. Testa alltid sist."
 },
 {
  "id": "C1.1-09",
  "core": 1,
  "doman": 1,
  "typ": "flerval",
  "fraga": "Vilken kontakt hittar du i dag på både Android-telefoner, Windows-datorer och iPhone 15 eller senare, och kan ge ström, data och bild i samma kabel?",
  "alternativ": {
   "A": "Mini-USB",
   "B": "Lightning",
   "C": "USB-C",
   "D": "Micro-USB"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Mini-USB är ännu äldre (gamla kameror, MP3-spelare). Den är i princip borta.",
   "B": "Fel. Lightning är Apples egen kontakt på äldre iPhones. Den finns inte på Android eller Windows-datorer.",
   "C": "Rätt! USB-C är vändbar och används av nästan alla nya enheter. Den kan bära ström (USB Power Delivery), data och bild (DisplayPort Alt Mode), beroende på vad enheten stöder.",
   "D": "Fel. Micro-USB satt på äldre Android-telefoner. Den är inte vändbar och används inte för bild."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "USB-C = en kontakt för allt: ström, data och bild. Vändbar, så den går inte att sätta i fel."
 },
 {
  "id": "C1.1-10",
  "core": 1,
  "doman": 1,
  "typ": "valj2",
  "fraga": "En kund vill uppgradera sin tunna bärbara dator från 8 GB till 16 GB RAM. Vad ska du kolla INNAN du beställer minne? (Välj två)",
  "alternativ": {
   "A": "Hur många celler batteriet har",
   "B": "Om minnet är fastlött (soldered) på moderkortet",
   "C": "Vilken upplösning skärmen har",
   "D": "Vilken typ datorn tar: SO-DIMM och rätt generation (till exempel DDR4 eller DDR5)"
  },
  "poster": [],
  "ratt": "BD",
  "forklaringar": {
   "A": "Fel. Batteriet påverkar inte vilket minne som passar.",
   "B": "Rätt! Många tunna datorer har lött fast RAM. Då går det inte att uppgradera alls, och det är bra att veta innan kunden betalar för minne.",
   "C": "Fel. Skärmens upplösning har inget med vilket RAM datorn tar att göra.",
   "D": "Rätt! Bärbara datorer använder korta stickor, SO-DIMM. DDR4 och DDR5 har hacket på olika ställen och passar inte i varandras platser."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Före RAM-köp: Soldered? Slot? Bärbar = SO-DIMM, stationär = DIMM, och rätt DDR-generation."
 },
 {
  "id": "C1.1-11",
  "core": 1,
  "doman": 1,
  "typ": "flerval",
  "fraga": "Efter att Windows har installerats om fungerar inte längre fingeravtrycksläsaren på en bärbar dator. Kameran och tangentbordet fungerar. Vad gör du först?",
  "alternativ": {
   "A": "Byter moderkortet",
   "B": "Byter till ett längre lösenord",
   "C": "Ändrar startordningen (boot order) i UEFI",
   "D": "Installerar tillverkarens drivrutin för läsaren och registrerar fingret igen i Windows Hello"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Läsaren fungerade innan ominstallationen. Det som ändrats är mjukvaran, så börja där. Att byta dyra delar först är fel ordning.",
   "B": "Fel. Ett lösenord gör inte att läsaren fungerar igen.",
   "C": "Fel. Startordningen styr vilken disk datorn startar från. Den påverkar inte fingeravtrycksläsaren.",
   "D": "Rätt! En ny installation saknar ofta drivrutinen för specialhårdvara. Och de gamla fingeravtrycken var sparade i den gamla installationen, så de måste registreras på nytt."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Fungerade det före en ändring? Börja med det som ändrades."
 },
 {
  "id": "C1.1-12",
  "core": 1,
  "doman": 1,
  "typ": "flerval",
  "fraga": "En användare har spillt kaffe på sin bärbara dator. Nu fungerar inte flera tangenter. När du kopplar in ett USB-tangentbord fungerar allt. Vad har du bevisat, och vad är nästa steg?",
  "alternativ": {
   "A": "Att skärmen måste bytas",
   "B": "Att RAM-minnet är trasigt",
   "C": "Att Windows är skadat, så du ska installera om",
   "D": "Att Windows och drivrutinerna fungerar, så felet sitter i det inbyggda tangentbordet. Byt tangentbordet (det är en utbytbar del)"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Skärmen har inget med tangenterna att göra.",
   "B": "Fel. RAM-fel ger krascher och blåskärmar, inte döda tangenter.",
   "C": "Fel. Om Windows var skadat hade det externa tangentbordet inte heller fungerat.",
   "D": "Rätt! Det externa tangentbordet är ditt test av teorin (test the theory). När det fungerar vet du att felet är fysiskt och sitter i den inbyggda delen."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Externt tangentbord funkar = felet sitter i det inbyggda. Byt delen, inte Windows."
 },
 {
  "id": "C1.1-13",
  "core": 1,
  "doman": 1,
  "typ": "flerval",
  "fraga": "Vilken trådlös teknik har kortast räckvidd och används när du blippar mobilen för att betala eller blippar ett passerkort?",
  "alternativ": {
   "A": "Bluetooth",
   "B": "NFC (Near Field Communication)",
   "C": "Wi-Fi",
   "D": "5G"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. Bluetooth når ungefär 10 meter (ibland mer) och används för hörlurar, tangentbord och klockor.",
   "B": "Rätt! NFC når bara några centimeter. Det är meningen: ingen ska kunna läsa din betalning från andra sidan rummet.",
   "C": "Fel. Wi-Fi når tiotals meter och används för internet, inte för blippbetalning.",
   "D": "Fel. 5G är mobilnätet och når kilometervis."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "NFC = Near Field: bara några centimeter. Blipp = NFC."
 },
 {
  "id": "C1.1-14",
  "core": 1,
  "doman": 1,
  "typ": "para",
  "fraga": "Para ihop vad användaren vill göra med rätt teknik i telefonen.",
  "alternativ": {
   "A": "Mobilt hotspot (hotspot)",
   "B": "Platstjänster / GPS (location services)",
   "C": "Bluetooth",
   "D": "Infraröd (IR)",
   "E": "NFC"
  },
  "poster": [
   "Lyssna i trådlösa hörlurar",
   "Betala i kassan med telefonen",
   "Dela telefonens internet med datorn",
   "Hitta en borttappad telefon på en karta"
  ],
  "ratt": "CEAB",
  "forklaringar": {},
  "losning": [
   "Lyssna i trådlösa hörlurar = Bluetooth",
   "Betala i kassan med telefonen = NFC",
   "Dela telefonens internet med datorn = Mobilt hotspot (hotspot)",
   "Hitta en borttappad telefon på en karta = Platstjänster / GPS (location services)"
  ],
  "forklaring": "Bluetooth för tillbehör nära dig, NFC för blipp på några centimeter, hotspot för att dela mobildata, GPS och platstjänster för position. IR (infraröd) används i fjärrkontroller och är en vanlig felgissning.",
  "minnesregel": "Bluetooth = tillbehör nära dig. NFC = blipp. Hotspot = dela internet. GPS = var är jag?"
 },
 {
  "id": "C1.1-15",
  "core": 1,
  "doman": 1,
  "typ": "flerval",
  "fraga": "En användare ska jobba från ett hotell och vill att mejlen i jobbmobilen alltid ska vara samma som i datorn: läst på ett ställe ska vara läst överallt, och mappar ska synkas. Vilket protokoll ska hämtningen använda?",
  "alternativ": {
   "A": "IMAP (eller Exchange/ActiveSync om företaget kör Microsoft)",
   "B": "SMTP",
   "C": "POP3",
   "D": "FTP"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! IMAP låter mejlen ligga kvar på servern och synkar läst/oläst och mappar mellan alla enheter. Exchange ActiveSync gör samma sak och synkar dessutom kalender och kontakter.",
   "B": "Fel. SMTP används för att SKICKA mejl, inte för att hämta eller synka.",
   "C": "Fel. POP3 laddar oftast ner mejlen och tar bort dem från servern. Då hamnar mejlen på en enhet och synkas inte.",
   "D": "Fel. FTP flyttar filer. Det används inte för e-post."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "IMAP = mejlen bor kvar på servern och synkas till alla enheter. POP3 = mejlen hämtas hem till en enhet."
 },
 {
  "id": "C1.2-01",
  "core": 1,
  "doman": 2,
  "typ": "para",
  "fraga": "Para ihop protokollet med rätt port. (Det finns en port för mycket.)",
  "alternativ": {
   "A": "53",
   "B": "445",
   "C": "23",
   "D": "443",
   "E": "22",
   "F": "3389"
  },
  "poster": [
   "SSH",
   "DNS",
   "HTTPS",
   "SMB/CIFS (fildelning i Windows)",
   "RDP (fjärrskrivbord)"
  ],
  "ratt": "EADBF",
  "forklaringar": {},
  "losning": [
   "SSH = 22",
   "DNS = 53",
   "HTTPS = 443",
   "SMB/CIFS (fildelning i Windows) = 445",
   "RDP (fjärrskrivbord) = 3389"
  ],
  "forklaring": "SSH 22 är den krypterade fjärrterminalen. Telnet på 23 är den gamla, okrypterade varianten och därför fel här. DNS 53, HTTPS 443, SMB 445 och RDP 3389 kommer garanterat på provet.",
  "minnesregel": "\"22 SSH, 23 Telnet\": SSH är ett steg säkrare och ett nummer lägre."
 },
 {
  "id": "C1.2-02",
  "core": 1,
  "doman": 2,
  "typ": "para",
  "fraga": "Para ihop protokollet med rätt port.",
  "alternativ": {
   "A": "25",
   "B": "23",
   "C": "67/68",
   "D": "110",
   "E": "143",
   "F": "389",
   "G": "161/162"
  },
  "poster": [
   "Telnet",
   "SMTP (skicka mejl)",
   "DHCP",
   "POP3",
   "IMAP",
   "SNMP (övervaka nätverksenheter)"
  ],
  "ratt": "BACDEG",
  "forklaringar": {},
  "losning": [
   "Telnet = 23",
   "SMTP (skicka mejl) = 25",
   "DHCP = 67/68",
   "POP3 = 110",
   "IMAP = 143",
   "SNMP (övervaka nätverksenheter) = 161/162"
  ],
  "forklaring": "389 är LDAP (katalogtjänst, till exempel Active Directory), därför blev den över. Tips för e-post: SMTP skickar (25), POP3 (110) och IMAP (143) hämtar. Krypterade varianter du kan se: SMTP 587, IMAPS 993, POP3S 995.",
  "minnesregel": "Mejl: SMTP 25 skickar (Send Mail To People), POP3 110 och IMAP 143 hämtar. Telnet 23, DHCP 67/68, SNMP 161/162."
 },
 {
  "id": "C1.2-03",
  "core": 1,
  "doman": 2,
  "typ": "flerval",
  "fraga": "Ett onlinespel och videosamtal skickar data där fart är viktigare än att varje paket kommer fram. Ett tappat paket ska bara hoppas över. Vilket transportprotokoll passar?",
  "alternativ": {
   "A": "UDP",
   "B": "TCP",
   "C": "SMB",
   "D": "ICMP"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! UDP skickar utan att först skapa en förbindelse och utan att skicka om tappade paket. Det blir snabbt, och i ett samtal är det bättre att tappa en bråkdel av en sekund än att allt fryser.",
   "B": "Fel. TCP gör en trevägshandskakning (three-way handshake: SYN, SYN-ACK, ACK) och skickar om allt som tappas. Bra för webbsidor och filer, men långsammare.",
   "C": "Fel. SMB är ett protokoll för fildelning, inte ett transportprotokoll.",
   "D": "Fel. ICMP används för felmeddelanden och ping. Det bär inte spel eller samtal."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "TCP = Telefonsamtal (man säger hej först och kollar att allt kom fram). UDP = Utskick (man bara skickar)."
 },
 {
  "id": "C1.2-04",
  "core": 1,
  "doman": 2,
  "typ": "flerval",
  "fraga": "En användare kommer inte ut på internet. ipconfig visar IP-adressen 169.254.12.7. Alla andra på kontoret fungerar. Vad gör du först?",
  "alternativ": {
   "A": "Installerar om webbläsaren",
   "B": "Byter DNS-server till 8.8.8.8",
   "C": "Byter ut routern",
   "D": "Kollar kabeln eller Wi-Fi-anslutningen, och kör sedan ipconfig /release och ipconfig /renew"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Webbläsaren kan inte göra något utan nätverk. Problemet syns redan i ipconfig.",
   "B": "Fel. DNS översätter namn till IP. Men datorn har ingen riktig IP-adress och ingen gateway alls, så DNS är inte problemet än.",
   "C": "Fel. Alla andra fungerar, så routern och DHCP-servern gör sitt jobb. Att byta den vore att börja i fel ände.",
   "D": "Rätt! 169.254 är APIPA: datorn fick inget svar från DHCP-servern och hittade på en egen adress. Eftersom alla andra fungerar är DHCP-servern troligen okej, så felet sitter nära användaren: kabel, Wi-Fi eller nätverkskortet."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "169.254 = \"Jag fick ingen adress av DHCP.\" APIPA = Automatic Private IP Addressing."
 },
 {
  "id": "C1.2-05",
  "core": 1,
  "doman": 2,
  "typ": "valj2",
  "fraga": "Vilka TVÅ adresser är privata IPv4-adresser som inte används på internet? (Välj två)",
  "alternativ": {
   "A": "192.168.1.50",
   "B": "8.8.8.8",
   "C": "10.20.30.40",
   "D": "172.32.1.1"
  },
  "poster": [],
  "ratt": "AC",
  "forklaringar": {
   "A": "Rätt! 192.168.0.0 till 192.168.255.255 är privat (192.168.0.0/16). Det är det vanligaste hemmanätet.",
   "B": "Fel. 8.8.8.8 är Googles publika DNS-server.",
   "C": "Rätt! 10.0.0.0 till 10.255.255.255 är privat (10.0.0.0/8).",
   "D": "Fel. Fällan! Det privata området är bara 172.16.0.0 till 172.31.255.255 (172.16.0.0/12). 172.32 ligger utanför och är en publik adress."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Privata: 10.x, 172.16 till 172.31, 192.168.x. Kom ihåg att 172-området slutar på 31."
 },
 {
  "id": "C1.2-06",
  "core": 1,
  "doman": 2,
  "typ": "flerval",
  "fraga": "En användare kan inte öppna några webbsidor. Du kör ping 8.8.8.8 och får svar, men ping google.com ger \"could not find host\". Vad är problemet?",
  "alternativ": {
   "A": "DHCP",
   "B": "Standard-gatewayen",
   "C": "DNS",
   "D": "Nätverkskabeln"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Om DHCP inte fungerat hade datorn inte nått 8.8.8.8 alls (du hade fått en 169.254-adress).",
   "B": "Fel. Gatewayen fungerar, annars hade du inte kommit ut till 8.8.8.8 på internet.",
   "C": "Rätt! Att 8.8.8.8 svarar visar att IP-adress, gateway och internet fungerar. Det enda som saknas är översättningen från namn till IP, och det är DNS jobb. Testa med nslookup google.com och kolla DNS-inställningen.",
   "D": "Fel. Kabeln fungerar, annars hade inte ping 8.8.8.8 gått fram."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Når du IP men inte namn: DNS. \"It's always DNS.\""
 },
 {
  "id": "C1.2-07",
  "core": 1,
  "doman": 2,
  "typ": "para",
  "fraga": "Para ihop DNS-posten (DNS record) med vad den gör.",
  "alternativ": {
   "A": "Talar om vilken server som tar emot e-post för domänen",
   "B": "Delar ut IP-adresser till datorer",
   "C": "Pekar ett namn till en IPv4-adress",
   "D": "Fri text, används för SPF, DKIM och DMARC mot falska mejl",
   "E": "Pekar ett namn till en IPv6-adress",
   "F": "Ett alias: ett namn som pekar på ett annat namn"
  },
  "poster": [
   "A",
   "AAAA",
   "CNAME",
   "MX",
   "TXT"
  ],
  "ratt": "CEFAD",
  "forklaringar": {},
  "losning": [
   "A = Pekar ett namn till en IPv4-adress",
   "AAAA = Pekar ett namn till en IPv6-adress",
   "CNAME = Ett alias: ett namn som pekar på ett annat namn",
   "MX = Talar om vilken server som tar emot e-post för domänen",
   "TXT = Fri text, används för SPF, DKIM och DMARC mot falska mejl"
  ],
  "forklaring": "A = Address (IPv4). AAAA är fyra gånger så lång eftersom IPv6 är 128 bitar mot IPv4:s 32. CNAME = Canonical NAME (alias). MX = Mail eXchanger. TXT används för att bevisa vem som får skicka mejl i domänens namn. Att dela ut IP-adresser är DHCP, inte DNS.",
  "minnesregel": "A = Address (IPv4). AAAA = fyra gånger så lång (IPv6). CNAME = smeknamn. MX = Mail eXchanger. TXT = text (SPF, DKIM, DMARC)."
 },
 {
  "id": "C1.2-08",
  "core": 1,
  "doman": 2,
  "typ": "flerval",
  "fraga": "Ett företag får klagomål om att någon skickar falska mejl som ser ut att komma från deras domän. IT vill publicera en regel som säger vilka servrar som får skicka mejl åt domänen. Vilken DNS-post används?",
  "alternativ": {
   "A": "En AAAA-post",
   "B": "En TXT-post med en SPF-regel",
   "C": "En MX-post",
   "D": "En CNAME-post"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. AAAA pekar ett namn på en IPv6-adress.",
   "B": "Rätt! SPF (Sender Policy Framework) läggs som en TXT-post och listar vilka servrar som får skicka. DKIM (signatur) och DMARC (vad mottagaren ska göra med mejl som inte klarar kontrollen) läggs också som TXT-poster.",
   "C": "Fel. MX talar om vart mejl ska SKICKAS TILL (mottagande server), inte vem som får skicka.",
   "D": "Fel. CNAME är ett alias för ett annat namn. Det skyddar inte mot falska mejl."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "SPF = Sender Policy Framework: listan över servrar som får skicka mejl. Den ligger i en TXT-post."
 },
 {
  "id": "C1.2-09",
  "core": 1,
  "doman": 2,
  "typ": "flerval",
  "fraga": "Kontorets skrivare får ny IP-adress ibland, och då slutar utskrifterna fungera. Nätverket använder DHCP. Vilken lösning är bäst?",
  "alternativ": {
   "A": "Ger skrivaren en adress i 169.254-serien",
   "B": "Stänger av DHCP i hela nätverket",
   "C": "Kortar lånetiden (lease time) till en timme",
   "D": "Gör en DHCP-reservation (reservation) som kopplar skrivarens MAC-adress till en fast IP"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. 169.254 är APIPA och betyder att något är fel. Andra nät kan inte nå den adressen.",
   "B": "Fel. Då måste alla datorer ställas in för hand. Det löser skrivarens problem men skapar hundra nya.",
   "C": "Fel. Kortare lånetid gör att adresser byts OFTARE, inte mer sällan.",
   "D": "Rätt! Skrivaren fortsätter använda DHCP, men får alltid samma adress. Allt finns kvar på ett ställe, i DHCP-servern. (Ett alternativ är en statisk IP utanför DHCP-området.)"
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Reservation = \"samma IP varje gång, via DHCP\". Exclusion = \"dela inte ut de här adresserna alls\"."
 },
 {
  "id": "C1.2-10",
  "core": 1,
  "doman": 2,
  "typ": "flerval",
  "fraga": "Ett hemnät på 2,4 GHz störs av alla grannars nät. Vilka kanaler överlappar INTE varandra på 2,4 GHz?",
  "alternativ": {
   "A": "3, 4 och 5",
   "B": "10, 11 och 12",
   "C": "1, 2 och 3",
   "D": "1, 6 och 11"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Samma problem: kanaler som ligger nära överlappar.",
   "B": "Fel. Även här ligger kanalerna för nära och stör varandra.",
   "C": "Fel. Kanaler bredvid varandra överlappar nästan helt. Det är det sämsta valet.",
   "D": "Rätt! Varje kanal är ungefär 20 MHz bred men kanalerna ligger bara 5 MHz isär. 1, 6 och 11 är de klassiska kanalerna som inte krockar. Välj den av dem som grannarna använder minst (en Wi-Fi-analysator visar det)."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "2,4 GHz: 1, 6, 11. 5 GHz har många fler kanaler som inte överlappar."
 },
 {
  "id": "C1.2-11",
  "core": 1,
  "doman": 2,
  "typ": "para",
  "fraga": "Para ihop Wi-Fi-standarden med sitt namn.",
  "alternativ": {
   "A": "Wi-Fi 4",
   "B": "Wi-Fi 7",
   "C": "Wi-Fi 5",
   "D": "Wi-Fi 6 / 6E",
   "E": "Wi-Fi 3"
  },
  "poster": [
   "802.11n",
   "802.11ac",
   "802.11ax",
   "802.11be"
  ],
  "ratt": "ACDB",
  "forklaringar": {},
  "losning": [
   "802.11n = Wi-Fi 4",
   "802.11ac = Wi-Fi 5",
   "802.11ax = Wi-Fi 6 / 6E",
   "802.11be = Wi-Fi 7"
  ],
  "forklaring": "802.11n (Wi-Fi 4) fungerar på både 2,4 och 5 GHz. 802.11ac (Wi-Fi 5) bara på 5 GHz. 802.11ax (Wi-Fi 6) på 2,4 och 5 GHz, och Wi-Fi 6E lägger till 6 GHz. 802.11be (Wi-Fi 7) kan använda 2,4, 5 och 6 GHz samtidigt. Wi-Fi Alliance gav officiella nummer från Wi-Fi 4 och framåt, så \"Wi-Fi 3\" är inget officiellt namn.",
  "minnesregel": "Bokstäverna i ordning: n = 4, ac = 5, ax = 6, be = 7. E:et i 6E = Extended till 6 GHz."
 },
 {
  "id": "C1.2-12",
  "core": 1,
  "doman": 2,
  "typ": "flerval",
  "fraga": "En användare längst bort i huset har dålig signal på 5 GHz men bättre på 2,4 GHz. Varför?",
  "alternativ": {
   "A": "5 GHz fungerar bara för mobiltelefoner",
   "B": "Lägre frekvens går bättre genom väggar och når längre, men ger lägre hastighet",
   "C": "2,4 GHz använder en kabel i väggarna",
   "D": "2,4 GHz är alltid snabbare än 5 GHz"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. 5 GHz fungerar för alla enheter som har stöd för det, även datorer.",
   "B": "Rätt! 2,4 GHz når längre och tränger igenom väggar bättre. 5 GHz (och 6 GHz) är snabbare men tappar fortare med avstånd och hinder.",
   "C": "Fel. Wi-Fi är radio på båda frekvenserna. Ingen av dem går i kablar.",
   "D": "Fel. Tvärtom: 5 GHz ger normalt högre hastighet. 2,4 GHz vinner på räckvidd, inte fart."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Låg frekvens = lång räckvidd, lägre fart. Hög frekvens = kort räckvidd, högre fart."
 },
 {
  "id": "C1.2-13",
  "core": 1,
  "doman": 2,
  "typ": "flerval",
  "fraga": "Du ska sätta upp en trådlös accesspunkt i taket. Där finns en nätverkskabel men inget eluttag. Vad löser problemet?",
  "alternativ": {
   "A": "PoE (Power over Ethernet), via en PoE-switch eller en PoE-injektor",
   "B": "En patchpanel",
   "C": "En repeater (förstärkare)",
   "D": "Ett kabelmodem"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! PoE skickar ström i samma nätverkskabel som datan. Har switchen inte PoE kan du sätta en injektor mellan switchen och accesspunkten.",
   "B": "Fel. En patchpanel är bara en samlingspunkt för kablar. Den ger ingen ström.",
   "C": "Fel. En repeater förstärker Wi-Fi-signalen men behöver själv ström.",
   "D": "Fel. Ett kabelmodem kopplar upp mot internet via koaxkabel. Det ger ingen ström till andra enheter."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "PoE = Power over Ethernet: ström och nät i samma kabel. Inget uttag i taket? PoE."
 },
 {
  "id": "C1.2-14",
  "core": 1,
  "doman": 2,
  "typ": "para",
  "fraga": "Para ihop nätverksverktyget med vad du använder det till.",
  "alternativ": {
   "A": "Fästa en RJ45-kontakt på en kabel",
   "B": "Trycka fast ledare i en patchpanel eller ett väggtag",
   "C": "Hitta vilken kabel i väggen som går till ett visst kontor",
   "D": "Testa att en nätverksport själv kan skicka och ta emot",
   "E": "Mäta strömmen i ett nätaggregat",
   "F": "Kolla att alla åtta ledarna är rätt kopplade",
   "G": "Se vilka kanaler grannarnas nät använder"
  },
  "poster": [
   "Tongenerator och sond (toner probe)",
   "Krimptång (crimper)",
   "Inslagsverktyg (punchdown tool)",
   "Kabeltestare (cable tester)",
   "Loopbackplugg (loopback plug)",
   "Wi-Fi-analysator (Wi-Fi analyzer)"
  ],
  "ratt": "CABFDG",
  "forklaringar": {},
  "losning": [
   "Tongenerator och sond (toner probe) = Hitta vilken kabel i väggen som går till ett visst kontor",
   "Krimptång (crimper) = Fästa en RJ45-kontakt på en kabel",
   "Inslagsverktyg (punchdown tool) = Trycka fast ledare i en patchpanel eller ett väggtag",
   "Kabeltestare (cable tester) = Kolla att alla åtta ledarna är rätt kopplade",
   "Loopbackplugg (loopback plug) = Testa att en nätverksport själv kan skicka och ta emot",
   "Wi-Fi-analysator (Wi-Fi analyzer) = Se vilka kanaler grannarnas nät använder"
  ],
  "forklaring": "Att mäta ström gör man med en multimeter eller en PSU-testare, inte med något av nätverksverktygen ovan. Tongenerator och sond kallas också \"fox and hound\".",
  "minnesregel": "Toner = hitta kabeln (fox and hound). Crimper = kontakten. Punchdown = patchpanelen. Cable tester = ledarna. Loopback = porten. Wi-Fi analyzer = kanalerna."
 },
 {
  "id": "C1.2-15",
  "core": 1,
  "doman": 2,
  "typ": "ordning",
  "fraga": "Du ska göra en nätverkskabel. Sätt stegen i rätt ordning.",
  "alternativ": {
   "A": "Krimpa kontakten med krimptången",
   "B": "Skala av ytterhöljet en bit",
   "C": "Testa kabeln med en kabeltestare",
   "D": "Skjut in ledarna hela vägen in i RJ45-kontakten",
   "E": "Klipp ledarna raka och jämnt långa",
   "F": "Räta ut ledarna och lägg dem i T568B-ordning"
  },
  "poster": [],
  "ratt": "BFEDAC",
  "forklaringar": {},
  "losning": [
   "Skala av ytterhöljet en bit",
   "Räta ut ledarna och lägg dem i T568B-ordning",
   "Klipp ledarna raka och jämnt långa",
   "Skjut in ledarna hela vägen in i RJ45-kontakten",
   "Krimpa kontakten med krimptången",
   "Testa kabeln med en kabeltestare"
  ],
  "forklaring": "Den vanligaste missen är att ledarna inte når hela vägen fram i kontakten, eller att ordningen blandas när de skjuts in. Därför testar man alltid till sist.",
  "minnesregel": "Strip, Sort, Snip, Slide, Squeeze, Scan: skala, ordna (T568B), klipp, skjut in, krimpa, testa."
 },
 {
  "id": "C1.2-16",
  "core": 1,
  "doman": 2,
  "typ": "flerval",
  "fraga": "Vilken färg har ledaren på stift 1 enligt T568B?",
  "alternativ": {
   "A": "Blå",
   "B": "Brun",
   "C": "Vit-orange",
   "D": "Vit-grön"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Blått sitter på stift 4 i både A och B.",
   "B": "Fel. Brunt sitter på stift 8 i både A och B.",
   "C": "Rätt! T568B: vit-orange, orange, vit-grön, blå, vit-blå, grön, vit-brun, brun.",
   "D": "Fel. Vit-grön är stift 1 i T568A. A och B byter plats på det orangea och det gröna paret."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "B = \"Bara Orange först\". En kabel med A i ena änden och B i andra blir en korsad kabel (crossover)."
 },
 {
  "id": "C1.2-17",
  "core": 1,
  "doman": 2,
  "typ": "flerval",
  "fraga": "Ett kontor vill dra kabel för 10 Gbit/s Ethernet hela vägen upp till 100 meter. Vilken kabel ska de köpa?",
  "alternativ": {
   "A": "RG-6",
   "B": "Cat5e",
   "C": "Cat6",
   "D": "Cat6a"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. RG-6 är koaxkabel för TV och kabelmodem, inte Ethernet.",
   "B": "Fel. Cat5e klarar 1 Gbit/s på 100 meter, inte 10 Gbit/s.",
   "C": "Fel. Cat6 klarar 10 Gbit/s, men bara upp till ungefär 55 meter.",
   "D": "Rätt! Cat6a klarar 10 Gbit/s hela 100 meter."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "5e = 1 gigabit. 6 = 10 gigabit kort sträcka. 6a = 10 gigabit hela vägen (a som i \"alla 100 meter\")."
 },
 {
  "id": "C1.2-18",
  "core": 1,
  "doman": 2,
  "typ": "flerval",
  "fraga": "En kund har fått fiber indraget i huset. Vilken enhet omvandlar ljuset i fiberkabeln till vanligt Ethernet som routern kan använda?",
  "alternativ": {
   "A": "Kabelmodem",
   "B": "DSL-modem",
   "C": "Switch",
   "D": "ONT (Optical Network Terminal), ofta kallad mediaomvandlare eller fiberbox"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Ett kabelmodem används för internet över koaxkabel (kabel-TV-nätet).",
   "B": "Fel. Ett DSL-modem används för internet över telefonledning (kopparkabel).",
   "C": "Fel. En switch kopplar ihop enheter i det lokala nätet. Den tar inte emot fiber från operatören.",
   "D": "Rätt! ONT:n sitter där fibern kommer in och gör om ljussignalen till elektrisk Ethernet."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "ONT = Optical Network Terminal: ljus in, Ethernet ut. Koax = kabelmodem, fiber = ONT."
 },
 {
  "id": "C1.2-19",
  "core": 1,
  "doman": 2,
  "typ": "flerval",
  "fraga": "Ett företag vill att gästernas trafik och IP-kamerorna ska ligga i egna nät, skilda från de anställdas datorer, men allt sitter på SAMMA fysiska switch. Vad använder de?",
  "alternativ": {
   "A": "VPN",
   "B": "DNS",
   "C": "APIPA",
   "D": "VLAN (Virtual LAN)"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. VPN är en krypterad tunnel över internet, till exempel för att jobba hemifrån. Det delar inte upp en switch.",
   "B": "Fel. DNS översätter namn till IP-adresser.",
   "C": "Fel. APIPA är reservadressen (169.254) när DHCP inte svarar.",
   "D": "Rätt! VLAN delar upp en fysisk switch i flera logiska nät. Enheter i olika VLAN kan inte prata med varandra utan att gå via en router eller brandvägg, där man kan ha regler."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "VLAN = dela upp nätet inne på kontoret. VPN = tunnel in till kontoret utifrån."
 },
 {
  "id": "C1.2-20",
  "core": 1,
  "doman": 2,
  "typ": "para",
  "fraga": "Para ihop nätverkstypen med exemplet.",
  "alternativ": {
   "A": "Mobilen och hörlurarna runt din kropp",
   "B": "Ett snabbt nät som bara kopplar servrar till delad lagring",
   "C": "Ett nät som täcker en hel stad",
   "D": "Företagets kontor i Stockholm och Malmö ihopkopplade",
   "E": "Nätverket på en våning på kontoret"
  },
  "poster": [
   "PAN",
   "LAN",
   "MAN",
   "WAN",
   "SAN"
  ],
  "ratt": "AECDB",
  "forklaringar": {},
  "losning": [
   "PAN = Mobilen och hörlurarna runt din kropp",
   "LAN = Nätverket på en våning på kontoret",
   "MAN = Ett nät som täcker en hel stad",
   "WAN = Företagets kontor i Stockholm och Malmö ihopkopplade",
   "SAN = Ett snabbt nät som bara kopplar servrar till delad lagring"
  ],
  "forklaring": "P = Personal, L = Local, M = Metropolitan (stad), W = Wide (stort område), S = Storage (lagring). WLAN är ett trådlöst LAN.",
  "minnesregel": "Från minst till störst: PAN < LAN < MAN < WAN. SAN = Storage, ett eget nät bara för lagring."
 },
 {
  "id": "C1.2-21",
  "core": 1,
  "doman": 2,
  "typ": "flerval",
  "fraga": "Du behöver sätta upp VLAN och vill kunna se trafikstatistik på varje port. Vilken switch behöver du?",
  "alternativ": {
   "A": "En patchpanel",
   "B": "En hanterad switch (managed switch)",
   "C": "En ohanterad switch (unmanaged switch)",
   "D": "En hubb"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. En patchpanel är passiv. Den har ingen elektronik och ingen konfiguration.",
   "B": "Rätt! En hanterad switch har ett gränssnitt där du kan ställa in VLAN, se statistik, stänga av portar och mycket mer.",
   "C": "Fel. En ohanterad switch är \"koppla in och kör\". Den går inte att konfigurera alls.",
   "D": "Fel. En hubb skickar all trafik till alla portar. Den är gammal och går inte att konfigurera."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "VLAN eller statistik per port = managed switch. Unmanaged = koppla in och kör, inga inställningar."
 },
 {
  "id": "C1.2-22",
  "core": 1,
  "doman": 2,
  "typ": "flerval",
  "fraga": "En dator kommer inte ut på nätet. ping 127.0.0.1 fungerar, men inget annat gör det. Vad har du bevisat?",
  "alternativ": {
   "A": "Att internet fungerar",
   "B": "Att nätverksdelen inne i datorn (TCP/IP-stacken) fungerar, så felet sitter längre ut: kabel, nätverkskort, switch eller inställningar",
   "C": "Att DNS fungerar",
   "D": "Att routern fungerar"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. Loopback lämnar aldrig datorn. Det säger ingenting om internet.",
   "B": "Rätt! 127.0.0.1 är loopback, datorn pratar med sig själv. Svar betyder att TCP/IP är installerat och fungerar. Nästa steg är att pinga standard-gatewayen.",
   "C": "Fel. Du pingade en IP-adress, inte ett namn, så DNS användes inte.",
   "D": "Fel. Paketet gick aldrig till routern."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Cats Always Love Getting Into Nests: Cable, Address, Loopback, Gateway, Internet, Name/DNS."
 },
 {
  "id": "C1.2-23",
  "core": 1,
  "doman": 2,
  "typ": "flerval",
  "fraga": "Ett företag vill att all webbtrafik ska gå genom en server som sparar ofta besökta sidor (cache) och blockerar vissa sajter. Vad kallas servern?",
  "alternativ": {
   "A": "Syslog-server",
   "B": "DHCP-server",
   "C": "Filserver",
   "D": "Proxyserver (proxy server)"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. En syslog-server samlar loggar från andra enheter.",
   "B": "Fel. DHCP delar ut IP-adresser. Den rör inte webbtrafiken.",
   "C": "Fel. En filserver delar ut filer och mappar, till exempel via SMB.",
   "D": "Rätt! En proxy hämtar webbsidor åt klienterna. Därför kan den cacha, filtrera innehåll och logga trafik."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Proxy = mellanhand: hämtar sidan åt dig, sparar den (cache) och kan blockera."
 },
 {
  "id": "C1.2-24",
  "core": 1,
  "doman": 2,
  "typ": "flerval",
  "fraga": "Vad är skillnaden mellan en router och en switch?",
  "alternativ": {
   "A": "De är samma sak med olika namn",
   "B": "En switch delar ut IP-adresser och en router gör det inte",
   "C": "En switch kopplar ihop enheter i SAMMA nät med hjälp av MAC-adresser. En router kopplar ihop OLIKA nät med hjälp av IP-adresser",
   "D": "En router kopplar bara trådlöst och en switch bara med kabel"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Nej. De jobbar på olika nivåer: switchen på lager 2 (MAC), routern på lager 3 (IP).",
   "B": "Fel. Det är DHCP som delar ut IP, och den tjänsten sitter oftast i routern, inte i switchen.",
   "C": "Rätt! Hemmaroutern innehåller oftast både en router, en switch (portarna på baksidan), en accesspunkt och en brandvägg i samma låda. Därför blandar många ihop dem.",
   "D": "Fel. Båda kan finnas med och utan Wi-Fi. Skillnaden är vad de kopplar ihop, inte hur."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Switch = Same network, MAC-adresser. Router = Remote networks, IP-adresser."
 },
 {
  "id": "C1.3-01",
  "core": 1,
  "doman": 3,
  "typ": "flerval",
  "fraga": "En kund har en dator med plats för TVÅ hårddiskar. Datorn ska fortsätta fungera även om en av diskarna går sönder. Vilken RAID ska du sätta upp?",
  "alternativ": {
   "A": "RAID 10",
   "B": "RAID 1 (spegling, mirroring)",
   "C": "RAID 5",
   "D": "RAID 0 (striping)"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. RAID 10 kräver minst fyra diskar.",
   "B": "Rätt! Allt skrivs till båda diskarna. Går en sönder finns allt kvar på den andra. Du får bara halva den totala lagringen, det är priset för skyddet.",
   "C": "Fel. RAID 5 kräver minst tre diskar. Kunden har bara plats för två.",
   "D": "Fel. RAID 0 delar upp datan på båda diskarna för fart, men utan skydd. Går EN disk sönder är ALLT borta."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "RAID 0 = noll skydd. RAID 1 = en kopia."
 },
 {
  "id": "C1.3-02",
  "core": 1,
  "doman": 3,
  "typ": "para",
  "fraga": "Para ihop RAID-nivån med rätt beskrivning.",
  "alternativ": {
   "A": "Striping med dubbel paritet, tål att 2 diskar går sönder, minst 4 diskar",
   "B": "Data delas på diskarna för fart, inget skydd, minst 2 diskar",
   "C": "Speglade par som sedan stripas, minst 4 diskar",
   "D": "Spegling: samma data på två diskar, minst 2 diskar",
   "E": "Striping med paritet, tål att 1 disk går sönder, minst 3 diskar"
  },
  "poster": [
   "RAID 0",
   "RAID 1",
   "RAID 5",
   "RAID 6",
   "RAID 10"
  ],
  "ratt": "BDEAC",
  "forklaringar": {},
  "losning": [
   "RAID 0 = Data delas på diskarna för fart, inget skydd, minst 2 diskar",
   "RAID 1 = Spegling: samma data på två diskar, minst 2 diskar",
   "RAID 5 = Striping med paritet, tål att 1 disk går sönder, minst 3 diskar",
   "RAID 6 = Striping med dubbel paritet, tål att 2 diskar går sönder, minst 4 diskar",
   "RAID 10 = Speglade par som sedan stripas, minst 4 diskar"
  ],
  "forklaring": "Paritet är extra information som gör att den saknade diskens data kan räknas fram. RAID 5 offrar en disks utrymme för paritet, RAID 6 två diskars. Kom ihåg: RAID är INTE backup. Raderar någon en fil, eller kommer det ransomware, så försvinner den på alla diskar samtidigt.",
  "minnesregel": "RAID 0 = noll skydd. 1 = spegel. 5 = tål 1 disk (minst 3). 6 = tål 2 diskar (minst 4). 10 = spegel + stripe (minst 4). RAID är INTE backup."
 },
 {
  "id": "C1.3-03",
  "core": 1,
  "doman": 3,
  "typ": "flerval",
  "fraga": "Du sätter en ny NVMe-SSD i datorns M.2-plats, men den syns inte i UEFI. I moderkortets manual står det att M.2-platsen bara stöder SATA. Vad är problemet?",
  "alternativ": {
   "A": "Disken behöver en Molex-kabel för ström",
   "B": "Du har glömt kylpasta på disken",
   "C": "Disken måste formateras innan UEFI kan se den",
   "D": "M.2 är bara formen på kontakten. NVMe kräver att platsen är kopplad till PCIe, och den här platsen stöder bara SATA. Köp en M.2 SATA-SSD eller använd en annan plats som stöder NVMe"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. M.2-diskar får ström direkt genom kontakten. Molex är en gammal strömkontakt för äldre diskar och fläktar.",
   "B": "Fel. Kylpasta används på processorn. Vissa SSD:er har kylflänsar, men det påverkar inte om disken syns.",
   "C": "Fel. UEFI ser hårdvaran oavsett om den är formaterad. Formatering görs senare i operativsystemet.",
   "D": "Rätt! M.2-diskar kan prata antingen SATA eller NVMe (via PCIe). De ser nästan likadana ut, så man måste kolla vad platsen stöder. Hacken i kontakten (B-key och M-key) ger en ledtråd."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "M.2 = formen. NVMe = språket (över PCIe). Rätt kontakt räcker inte, platsen måste stödja NVMe."
 },
 {
  "id": "C1.3-04",
  "core": 1,
  "doman": 3,
  "typ": "para",
  "fraga": "Para ihop videoanslutningen med rätt beskrivning.",
  "alternativ": {
   "A": "Digital bild och ljud, vanlig på TV-apparater",
   "B": "Digital bild och ljud, vanlig på grafikkort, kan kedja flera skärmar",
   "C": "Analog, blå kontakt med 15 stift i tre rader",
   "D": "Digital (DVI-D) eller båda (DVI-I), vit kontakt, oftast inget ljud"
  },
  "poster": [
   "VGA",
   "DVI",
   "HDMI",
   "DisplayPort"
  ],
  "ratt": "CDAB",
  "forklaringar": {},
  "losning": [
   "VGA = Analog, blå kontakt med 15 stift i tre rader",
   "DVI = Digital (DVI-D) eller båda (DVI-I), vit kontakt, oftast inget ljud",
   "HDMI = Digital bild och ljud, vanlig på TV-apparater",
   "DisplayPort = Digital bild och ljud, vanlig på grafikkort, kan kedja flera skärmar"
  ],
  "forklaring": "VGA är den enda analoga. Att kedja skärmar i DisplayPort heter MST (Multi-Stream Transport). USB-C kan också bära bild, då oftast som DisplayPort i USB-C-kabeln (DisplayPort Alt Mode).",
  "minnesregel": "VGA = den enda Analoga (blå, 15 stift). HDMI = TV:n. DisplayPort = grafikkortet och kan kedja skärmar (MST)."
 },
 {
  "id": "C1.3-05",
  "core": 1,
  "doman": 3,
  "typ": "flerval",
  "fraga": "En extern SSD känns långsam. Den kopierar bara runt 40 MB/s, fast den ska klara mycket mer. Den sitter i en svart USB-A-port på en äldre dator. Vad är troligast?",
  "alternativ": {
   "A": "SSD:n är trasig",
   "B": "Datorn saknar Thunderbolt-drivrutin",
   "C": "Disken måste formateras som FAT32",
   "D": "Porten är USB 2.0, som max ger 480 Mbit/s (i praktiken runt 35 till 40 MB/s). Flytta disken till en USB 3-port, ofta blå"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. En trasig disk krånglar eller försvinner. Här går den, bara jämnt långsamt, vilket pekar på en flaskhals.",
   "B": "Fel. Disken sitter i en USB-A-port. Thunderbolt används inte där.",
   "C": "Fel. FAT32 gör inte disken snabbare, och det har en gräns på 4 GB per fil.",
   "D": "Rätt! USB 2.0 = 480 Mbit/s. USB 3.x (5, 10 eller 20 Gbit/s) är många gånger snabbare. Färgen är en vanlig ledtråd men ingen garanti, kolla manualen."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Bit och byte: 480 Mbit/s delat med 8 = 60 MB/s i teorin. Liten b = bit, stor B = byte."
 },
 {
  "id": "C1.3-06",
  "core": 1,
  "doman": 3,
  "typ": "flerval",
  "fraga": "Vilka spänningar ger ett vanligt ATX-nätaggregat ut till datorns delar?",
  "alternativ": {
   "A": "1,1 V och 1,2 V",
   "B": "110 V och 230 V",
   "C": "24 V och 48 V",
   "D": "3,3 V, 5 V och 12 V (likström)"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Det är ungefär vad RAM-minnet använder (DDR5 och DDR4). Den spänningen skapas på moderkortet, inte i nätaggregatet.",
   "B": "Fel. Det är spänningen som går IN i nätaggregatet (USA respektive Sverige), inte ut.",
   "C": "Fel. 48 V används till exempel i PoE, inte i ett vanligt ATX-nätaggregat.",
   "D": "Rätt! Nätaggregatet gör om 230 V växelström (AC) från uttaget till låga likspänningar (DC). 12 V matar de stora förbrukarna: processor och grafikkort."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "ATX ger 3,3 V, 5 V och 12 V likström. 12 V bär det tunga: processorn och grafikkortet."
 },
 {
  "id": "C1.3-07",
  "core": 1,
  "doman": 3,
  "typ": "flerval",
  "fraga": "En kund har satt i ett nytt, kraftfullt grafikkort. Nu stängs datorn av helt när han spelar, men aldrig när han surfar. Temperaturerna är normala. Vad är troligast?",
  "alternativ": {
   "A": "Windows behöver uppdateras",
   "B": "Skärmkabeln är fel",
   "C": "RAM-minnet är för litet",
   "D": "Nätaggregatet är för svagt för det nya kortet. Räkna ihop vad delarna drar och välj ett nätaggregat med marginal"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. En uppdatering förklarar inte varför det började precis när kortet byttes, och bara under belastning.",
   "B": "Fel. En fel kabel ger dålig eller ingen bild, inte en avstängning.",
   "C": "Fel. För lite RAM gör datorn seg, men den stängs inte av.",
   "D": "Rätt! Under spel drar grafikkortet mycket mer ström. Räcker inte nätaggregatet stänger det av sig för att skydda sig. Att det bara händer under belastning är ledtråden."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Fel som bara kommer under belastning: tänk ström och värme."
 },
 {
  "id": "C1.3-08",
  "core": 1,
  "doman": 3,
  "typ": "flerval",
  "fraga": "Du har bytt processorkylaren. Nu blir processorn jättevarm och datorn stängs av efter några minuter. Vad har du troligen missat?",
  "alternativ": {
   "A": "RAM-stickorna sitter i fel platser",
   "B": "Kylpasta (thermal paste), eller så sitter skyddsplasten kvar på kylarens botten",
   "C": "BIOS-lösenordet är för kort",
   "D": "SATA-kabeln sitter i fel port"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. RAM i fel platser kan ge sämre prestanda eller ingen start, men gör inte processorn varm.",
   "B": "Rätt! Kylpastan fyller de små luftspalterna mellan processorn och kylaren. Utan den, eller med plasten kvar, leds värmen inte bort.",
   "C": "Fel. Ett lösenord påverkar inte temperaturen.",
   "D": "Fel. Det påverkar vilken disk som syns, inte processorns värme."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Ny kylare? Paste on, plastic off: kylpasta på, skyddsplasten bort."
 },
 {
  "id": "C1.3-09",
  "core": 1,
  "doman": 3,
  "typ": "flerval",
  "fraga": "Vad behövs i hårdvaran för att Windows 11 och BitLocker ska kunna lagra krypteringsnycklar säkert inne i datorn?",
  "alternativ": {
   "A": "HSM (Hardware Security Module)",
   "B": "Secure Boot",
   "C": "TPM 2.0 (Trusted Platform Module)",
   "D": "ECC-minne"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. En HSM är en separat enhet, ofta i serverhallar, som hanterar många nycklar åt många system. Inte det som sitter i en vanlig dator.",
   "B": "Fel. Secure Boot kontrollerar att startprogrammet är signerat och inte ändrat. Windows 11 kräver det också, men det lagrar inga nycklar åt BitLocker.",
   "C": "Rätt! TPM är ett säkerhetschip (eller en funktion i processorn) som lagrar nycklar och kontrollerar att datorn inte har ändrats. Windows 11 kräver TPM 2.0.",
   "D": "Fel. ECC rättar fel i RAM. Det har inget med kryptering att göra."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "TPM = Trusted Platform Module, ett litet valv för nycklar på moderkortet. Windows 11 kräver TPM 2.0."
 },
 {
  "id": "C1.3-10",
  "core": 1,
  "doman": 3,
  "typ": "flerval",
  "fraga": "En server ska kunna upptäcka och rätta små fel i arbetsminnet av sig själv, så den inte kraschar. Vilket minne ska den ha?",
  "alternativ": {
   "A": "Virtuellt minne (page file)",
   "B": "Dual-channel",
   "C": "SO-DIMM",
   "D": "ECC-minne (Error-Correcting Code)"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Det är en fil på disken som används när RAM tar slut. Den rättar inga fel.",
   "B": "Fel. Dual-channel gör minnet snabbare genom att använda två kanaler samtidigt. Det rättar inga fel.",
   "C": "Fel. SO-DIMM är formen på minnen i bärbara datorer. Det säger inget om felrättning.",
   "D": "Rätt! ECC har extra bitar som upptäcker och rättar enkla minnesfel. Det är vanligt i servrar. Moderkortet och processorn måste ha stöd för det."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "ECC = Error-Correcting Code: minnet rättar sina egna fel. Server = ECC."
 },
 {
  "id": "C1.3-11",
  "core": 1,
  "doman": 3,
  "typ": "flerval",
  "fraga": "En kund har två RAM-stickor som sitter bredvid varandra i plats 1 och 2. Manualen säger att stickorna ska sitta i A2 och B2 för dual-channel. Vad gör du?",
  "alternativ": {
   "A": "Höjer RAM-spänningen i UEFI",
   "B": "Köper ECC-minne i stället",
   "C": "Ingenting, platserna spelar ingen roll",
   "D": "Flyttar stickorna till platserna som manualen anger (ofta varannan plats eller samma färg)"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Högre spänning gör inte att stickorna hamnar i rätt kanal. Det kan i stället skada minnet.",
   "B": "Fel. ECC handlar om felrättning, inte om kanaler.",
   "C": "Fel. Platserna spelar roll för dual-channel. Fel platser kostar prestanda.",
   "D": "Rätt! I fel platser körs minnet bara i single-channel och blir långsammare. Manualen avgör alltid."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Dual-channel: följ manualen. Oftast varannan plats eller samma färg (A2 + B2), inte bredvid varandra."
 },
 {
  "id": "C1.3-12",
  "core": 1,
  "doman": 3,
  "typ": "para",
  "fraga": "Para ihop moderkortsformatet (form factor) med beskrivningen.",
  "alternativ": {
   "A": "Kvadratiskt, ungefär 24,4 × 24,4 cm, färre expansionsplatser",
   "B": "Vanligast i stationära datorer, ungefär 30,5 × 24,4 cm, många expansionsplatser",
   "C": "Litet, ungefär 17 × 17 cm, ofta bara en expansionsplats, bra till mediadatorer"
  },
  "poster": [
   "ATX",
   "microATX",
   "Mini-ITX"
  ],
  "ratt": "BAC",
  "forklaringar": {},
  "losning": [
   "ATX = Vanligast i stationära datorer, ungefär 30,5 × 24,4 cm, många expansionsplatser",
   "microATX = Kvadratiskt, ungefär 24,4 × 24,4 cm, färre expansionsplatser",
   "Mini-ITX = Litet, ungefär 17 × 17 cm, ofta bara en expansionsplats, bra till mediadatorer"
  ],
  "forklaring": "Ett mindre moderkort passar ofta i ett större chassi, men inte tvärtom. Därför är det bra att veta storlekarna när någon ska bygga en liten dator.",
  "minnesregel": "Störst till minst: ATX > microATX > Mini-ITX. Litet kort i stort chassi går, inte tvärtom."
 },
 {
  "id": "C1.3-13",
  "core": 1,
  "doman": 3,
  "typ": "ordning",
  "fraga": "Laserskrivarens utskriftsprocess (imaging process). Sätt stegen i rätt ordning.",
  "alternativ": {
   "A": "Rengöring (cleaning): trumman rensas från överbliven toner",
   "B": "Överföring (transferring): tonern flyttas från trumman till pappret",
   "C": "Belysning (exposing): lasern ritar bilden på trumman",
   "D": "Bearbetning (processing): skrivaren gör om sidan till en bild i minnet",
   "E": "Fixering (fusing): värme och tryck smälter fast tonern",
   "F": "Framkallning (developing): tonern fastnar där lasern har ritat",
   "G": "Laddning (charging): trumman får en negativ laddning"
  },
  "poster": [],
  "ratt": "DGCFBEA",
  "forklaringar": {},
  "losning": [
   "Bearbetning (processing): skrivaren gör om sidan till en bild i minnet",
   "Laddning (charging): trumman får en negativ laddning",
   "Belysning (exposing): lasern ritar bilden på trumman",
   "Framkallning (developing): tonern fastnar där lasern har ritat",
   "Överföring (transferring): tonern flyttas från trumman till pappret",
   "Fixering (fusing): värme och tryck smälter fast tonern",
   "Rengöring (cleaning): trumman rensas från överbliven toner"
  ],
  "forklaring": "Fixeringsenheten (fuser) är varm, så toner som går att gnida bort pekar på fixeringen. Streck som kommer tillbaka på samma ställe på varje sida pekar ofta på trumman.",
  "minnesregel": "People Can't Eat Dry Toast For Christmas: Processing, Charging, Exposing, Developing, Transferring, Fusing, Cleaning."
 },
 {
  "id": "C1.3-14",
  "core": 1,
  "doman": 3,
  "typ": "para",
  "fraga": "Para ihop skrivartypen med det som utmärker den.",
  "alternativ": {
   "A": "Bygger föremål lager för lager av filament eller resin",
   "B": "Skrivhuvudet sprutar droppar och munstyckena behöver rengöras ibland",
   "C": "Kvitton på värmekänsligt papper, inget bläck alls",
   "D": "Toner och fixeringsenhet (fuser) som smälter fast pulvret med värme",
   "E": "Nålar slår mot ett färgband och kan skriva genomslagskopior"
  },
  "poster": [
   "Laserskrivare",
   "Bläckstråleskrivare (inkjet)",
   "Termisk skrivare (thermal)",
   "Matrisskrivare (impact)",
   "3D-skrivare"
  ],
  "ratt": "DBCEA",
  "forklaringar": {},
  "losning": [
   "Laserskrivare = Toner och fixeringsenhet (fuser) som smälter fast pulvret med värme",
   "Bläckstråleskrivare (inkjet) = Skrivhuvudet sprutar droppar och munstyckena behöver rengöras ibland",
   "Termisk skrivare (thermal) = Kvitton på värmekänsligt papper, inget bläck alls",
   "Matrisskrivare (impact) = Nålar slår mot ett färgband och kan skriva genomslagskopior",
   "3D-skrivare = Bygger föremål lager för lager av filament eller resin"
  ],
  "forklaring": "Matrisskrivare finns kvar där man behöver flera kopior på en gång (karbonkopior, impact paper), till exempel fraktsedlar. Termiska skrivare: blir kvittot svart eller tomt, kolla att pappret är termiskt och ligger åt rätt håll.",
  "minnesregel": "Laser = toner + fuser. Inkjet = bläck + munstycken. Thermal = värme, inget bläck. Impact = nålar + färgband + genomslag."
 },
 {
  "id": "C1.3-15",
  "core": 1,
  "doman": 3,
  "typ": "flerval",
  "fraga": "En grafisk designer behöver att utskrifter med avancerad grafik ser exakt likadana ut oavsett vilken skrivare de skrivs ut på. Vilket skrivarspråk i drivrutinen är bäst?",
  "alternativ": {
   "A": "PostScript",
   "B": "SMB",
   "C": "PCL",
   "D": "TWAIN"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! PostScript beskriver sidan oberoende av skrivaren. Det ger samma resultat på olika skrivare och är standard inom grafisk produktion.",
   "B": "Fel. SMB är ett protokoll för fildelning. Det beskriver inte utskrifter.",
   "C": "Fel. PCL (Printer Command Language) är snabbt och vanligt på kontor, men resultatet kan skilja lite mellan skrivare.",
   "D": "Fel. TWAIN är en standard för skannrar, inte för utskrift."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "PostScript = Pixel-perfekt på alla skrivare (grafik). PCL = vanliga kontorsutskrifter."
 },
 {
  "id": "C1.3-16",
  "core": 1,
  "doman": 3,
  "typ": "flerval",
  "fraga": "Kontoret vill att multifunktionsskrivaren ska skanna direkt till en delad mapp på Windows-servern. Vilket protokoll används och på vilken port?",
  "alternativ": {
   "A": "SMB, port 445",
   "B": "SMTP, port 25",
   "C": "DNS, port 53",
   "D": "RDP, port 3389"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! Skanna till nätverksmapp (scan to folder) använder SMB, samma som vanlig fildelning i Windows. Skrivaren behöver ett konto med skrivrätt till mappen.",
   "B": "Fel. SMTP används när skrivaren skannar till E-POST (scan to email), inte till en mapp.",
   "C": "Fel. DNS översätter namn till adresser. Det flyttar inga filer.",
   "D": "Fel. RDP är fjärrskrivbord."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Scan to folder = SMB på port 445 (Windows-delning). Scan to email = SMTP."
 },
 {
  "id": "C1.3-17",
  "core": 1,
  "doman": 3,
  "typ": "para",
  "fraga": "Para ihop strömkontakten med vad den används till.",
  "alternativ": {
   "A": "Extra ström till processorn",
   "B": "Ström till SATA-hårddiskar och SSD:er",
   "C": "Gammal kontakt till äldre diskar och vissa fläktar",
   "D": "Huvudströmmen till moderkortet",
   "E": "Extra ström till grafikkortet"
  },
  "poster": [
   "24-pin ATX",
   "8-pin EPS (4+4)",
   "6/8-pin PCIe",
   "SATA-ström (15 stift)",
   "Molex (4 stift)"
  ],
  "ratt": "DAEBC",
  "forklaringar": {},
  "losning": [
   "24-pin ATX = Huvudströmmen till moderkortet",
   "8-pin EPS (4+4) = Extra ström till processorn",
   "6/8-pin PCIe = Extra ström till grafikkortet",
   "SATA-ström (15 stift) = Ström till SATA-hårddiskar och SSD:er",
   "Molex (4 stift) = Gammal kontakt till äldre diskar och vissa fläktar"
  ],
  "forklaring": "Förväxla inte SATA-strömkontakten (bred, 15 stift) med SATA-datakontakten (smal, 7 stift). En SATA-disk behöver båda. M.2-diskar behöver ingen av dem.",
  "minnesregel": "24-pin = moderkortet. 8-pin EPS = CPU. 6/8-pin PCIe = grafikkortet. SATA 15 stift = diskar. Molex = gammalt."
 },
 {
  "id": "C1.3-18",
  "core": 1,
  "doman": 3,
  "typ": "valj2",
  "fraga": "Vilka TVÅ påståenden om lagring stämmer? (Välj två)",
  "alternativ": {
   "A": "En hårddisk (HDD) på 7200 rpm är normalt snabbare än en på 5400 rpm",
   "B": "En HDD är känsligare för stötar än en SSD",
   "C": "En NVMe-SSD kopplas in med en SATA-kabel",
   "D": "En SSD har rörliga delar som slits ut"
  },
  "poster": [],
  "ratt": "AB",
  "forklaringar": {
   "A": "Rätt! Varvtalet (rpm) avgör hur fort skivan snurrar. Servrar kan ha 10 000 eller 15 000 rpm.",
   "B": "Rätt! En HDD har snurrande skivor och ett läshuvud som rör sig. En SSD har inga rörliga delar.",
   "C": "Fel. NVMe går via PCIe, oftast i en M.2-plats. Ingen SATA-kabel.",
   "D": "Fel. Nej, en SSD är flashminne. Den slits, men av skrivningar, inte av rörelser."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Fler rpm = snabbare. Rörliga delar = tål stötar sämre. SSD har inga rörliga delar."
 },
 {
  "id": "C1.3-19",
  "core": 1,
  "doman": 3,
  "typ": "flerval",
  "fraga": "Vilken anslutning använder USB-C-kontakten, ger upp till 40 Gbit/s och kan driva flera skärmar och till och med ett externt grafikkort?",
  "alternativ": {
   "A": "Thunderbolt (3, 4 eller 5)",
   "B": "USB 2.0",
   "C": "eSATA",
   "D": "Lightning"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! Thunderbolt 3 och 4 ger 40 Gbit/s i en USB-C-kontakt (Thunderbolt 5 ännu mer). Det känns igen på blixtsymbolen. USB4 ligger på liknande nivå.",
   "B": "Fel. USB 2.0 ger bara 480 Mbit/s.",
   "C": "Fel. eSATA är en gammal anslutning för externa diskar. Den använder inte USB-C.",
   "D": "Fel. Lightning är Apples gamla telefonkontakt, inte till skärmar."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Thunderbolt = blixten i USB-C-kontakten: 40 Gbit/s (version 5 ännu mer), flera skärmar och eGPU."
 },
 {
  "id": "C1.3-20",
  "core": 1,
  "doman": 3,
  "typ": "flerval",
  "fraga": "Utskrifterna i 3D-skrivaren lossnar från ytan mitt under utskriften. Vilken del ska du kolla först?",
  "alternativ": {
   "A": "Färgbandet (ribbon)",
   "B": "Byggplattan (print bed): att den är plan (nivellerad), ren och har rätt temperatur",
   "C": "Fixeringsenheten (fuser)",
   "D": "Trumman (imaging drum)"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. Färgband finns i matrisskrivare.",
   "B": "Rätt! Det första lagret måste fastna ordentligt. En sned, smutsig eller för kall platta är den vanligaste orsaken.",
   "C": "Fel. Fixeringsenheten finns i laserskrivare, inte i 3D-skrivare.",
   "D": "Fel. Trumman finns i laserskrivare."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Lär dig vilken del som hör till vilken skrivare. Provet blandar gärna in en del från fel skrivartyp."
 },
 {
  "id": "C1.3-21",
  "core": 1,
  "doman": 3,
  "typ": "flerval",
  "fraga": "Vad betyder det att en processor har 8 kärnor och 16 trådar?",
  "alternativ": {
   "A": "Den är 16-bitars",
   "B": "Den har 16 fysiska kärnor",
   "C": "Den har 8 fysiska kärnor, och varje kärna kan jobba med två uppgifter samtidigt (hyper-threading / SMT)",
   "D": "Den kan bara köra 8 program samtidigt"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Antalet trådar har inget med 32 eller 64 bitar att göra.",
   "B": "Fel. Nej, kärnorna är 8. Trådarna är logiska, inte fysiska.",
   "C": "Rätt! Fler kärnor ger mer verklig kraft. Trådarna hjälper varje kärna att hålla sig sysselsatt, men en tråd är inte lika mycket värd som en egen kärna.",
   "D": "Fel. Ett operativsystem kan köra hundratals program genom att växla mellan dem mycket snabbt."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Kärnor = kockar, trådar = händer. 8 kockar med två händer var = 16 trådar (hyper-threading / SMT)."
 },
 {
  "id": "C1.3-22",
  "core": 1,
  "doman": 3,
  "typ": "flerval",
  "fraga": "Vilken processorarkitektur finns i de flesta mobiltelefoner och i Apples nyare Mac-datorer, och är känd för att dra lite ström?",
  "alternativ": {
   "A": "PCIe",
   "B": "ARM",
   "C": "x64 (x86-64)",
   "D": "32-bitars x86"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. PCIe är en buss för expansionskort, inte en processorarkitektur.",
   "B": "Rätt! ARM-processorer är energisnåla och sitter i nästan alla mobiler, surfplattor och Apples M-serie. Det finns också Windows-datorer med ARM.",
   "C": "Fel. x64 kommer från Intel och AMD och dominerar i vanliga PC-datorer och servrar.",
   "D": "Fel. x86 i 32 bitar är den äldre PC-arkitekturen."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "ARM = mobilen och Apples M-chip, snålt med ström. x86/x64 = vanliga PC (Intel, AMD)."
 },
 {
  "id": "C1.4-01",
  "core": 1,
  "doman": 4,
  "typ": "flerval",
  "fraga": "Hannes kör VirtualBox i Windows för att testa Ubuntu. Vilken typ av hypervisor är VirtualBox?",
  "alternativ": {
   "A": "En container",
   "B": "Typ 2 (hosted), som körs som ett program ovanpå ett vanligt operativsystem",
   "C": "Typ 1 (bare metal)",
   "D": "En emulator för mobiler"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. En container delar värdens kärna och har inget eget fullt operativsystem. VirtualBox kör hela virtuella datorer.",
   "B": "Rätt! Typ 2 är bra på en vanlig dator: lätt att installera och bra för att testa. Exempel: VirtualBox och VMware Workstation.",
   "C": "Fel. Typ 1 körs direkt på hårdvaran utan ett vanligt operativsystem under. Exempel: VMware ESXi, Proxmox och Microsoft Hyper-V. Används mest i servrar.",
   "D": "Fel. VirtualBox emulerar inga mobiltelefoner. Det virtualiserar en hel PC."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Typ 1 = rakt på hårdvaran (first). Typ 2 = ovanpå ett OS (second)."
 },
 {
  "id": "C1.4-02",
  "core": 1,
  "doman": 4,
  "typ": "flerval",
  "fraga": "Hannes försöker starta en 64-bitars virtuell maskin, men VirtualBox säger att hårdvaruvirtualisering inte är tillgänglig. Vad gör han?",
  "alternativ": {
   "A": "Slår på virtualiseringsstödet i UEFI, Intel VT-x eller AMD-V (ibland kallat SVM)",
   "B": "Slår på Secure Boot",
   "C": "Ändrar startordningen (boot order)",
   "D": "Köper mer RAM"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! Processorn har stödet, men det är ofta avstängt från fabrik. Det slås på i UEFI-inställningarna.",
   "B": "Fel. Secure Boot kontrollerar startprogrammet. Det har inget med virtualisering att göra.",
   "C": "Fel. Startordningen bestämmer vilken disk datorn startar från. Den påverkar inte virtualisering.",
   "D": "Fel. Mer RAM hjälper när VM:erna blir sega, men det slår inte på virtualiseringsstödet."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "VM vägrar starta = slå på VT-x (Intel) eller AMD-V (AMD) i UEFI."
 },
 {
  "id": "C1.4-03",
  "core": 1,
  "doman": 4,
  "typ": "para",
  "fraga": "Para ihop molntjänstmodellen med exemplet.",
  "alternativ": {
   "A": "Du laddar upp din kod och tjänsten sköter servrar och operativsystem",
   "B": "Du hyr en virtuell server i molnet och installerar allt själv",
   "C": "Gmail eller Microsoft 365: färdiga program du bara loggar in i"
  },
  "poster": [
   "SaaS (Software as a Service)",
   "PaaS (Platform as a Service)",
   "IaaS (Infrastructure as a Service)"
  ],
  "ratt": "CAB",
  "forklaringar": {},
  "losning": [
   "SaaS (Software as a Service) = Gmail eller Microsoft 365: färdiga program du bara loggar in i",
   "PaaS (Platform as a Service) = Du laddar upp din kod och tjänsten sköter servrar och operativsystem",
   "IaaS (Infrastructure as a Service) = Du hyr en virtuell server i molnet och installerar allt själv"
  ],
  "forklaring": "Ju längre ner i listan, desto mer sköter du själv. SaaS: du sköter bara dina data. PaaS: du sköter din app. IaaS: du sköter operativsystemet och allt ovanför. Molnleverantören sköter alltid den fysiska hårdvaran.",
  "minnesregel": "Tänk pizza: SaaS = gå på restaurang, PaaS = beställ hem, IaaS = köp färdig deg och baka själv."
 },
 {
  "id": "C1.4-04",
  "core": 1,
  "doman": 4,
  "typ": "para",
  "fraga": "Para ihop molnmodellen (deployment model) med beskrivningen.",
  "alternativ": {
   "A": "Leverantören delar samma moln mellan många kunder, till exempel AWS och Azure",
   "B": "Flera organisationer med samma behov delar ett moln, till exempel sjukhus",
   "C": "En blandning: viss data i det egna privata molnet, annat i ett publikt moln",
   "D": "Ett moln som bara ett företag använder, i egen serverhall eller hos en leverantör"
  },
  "poster": [
   "Publikt moln (public)",
   "Privat moln (private)",
   "Hybridmoln (hybrid)",
   "Gemenskapsmoln (community)"
  ],
  "ratt": "ADCB",
  "forklaringar": {},
  "losning": [
   "Publikt moln (public) = Leverantören delar samma moln mellan många kunder, till exempel AWS och Azure",
   "Privat moln (private) = Ett moln som bara ett företag använder, i egen serverhall eller hos en leverantör",
   "Hybridmoln (hybrid) = En blandning: viss data i det egna privata molnet, annat i ett publikt moln",
   "Gemenskapsmoln (community) = Flera organisationer med samma behov delar ett moln, till exempel sjukhus"
  ],
  "forklaring": "Frågor om community cloud brukar handla om organisationer med samma regler, som vården eller myndigheter.",
  "minnesregel": "Public = alla delar. Private = bara vi. Hybrid = både och. Community = grannar med samma regler."
 },
 {
  "id": "C1.4-05",
  "core": 1,
  "doman": 4,
  "typ": "flerval",
  "fraga": "En webbutik får tio gånger fler besökare på Black Friday. Molntjänsten lägger automatiskt till fler servrar under dagen och tar bort dem efteråt. Vilken molnegenskap är det?",
  "alternativ": {
   "A": "Snabb elasticitet (rapid elasticity)",
   "B": "Delade resurser (shared resources)",
   "C": "Mätt användning (metered utilization)",
   "D": "Hög tillgänglighet (high availability)"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! Resurserna växer och krymper automatiskt efter behovet.",
   "B": "Fel. Delade resurser betyder att många kunder delar samma fysiska hårdvara.",
   "C": "Fel. Mätt användning betyder att man betalar för det man använder, som el. Det hänger ihop med elasticitet, men beskriver betalningen, inte växandet.",
   "D": "Fel. Hög tillgänglighet betyder att tjänsten fortsätter fungera även om något går sönder. Det handlar om att inte gå ner, inte om att växa."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Rapid elasticity = gummiband: växer när trycket ökar, krymper efteråt."
 },
 {
  "id": "C1.4-06",
  "core": 1,
  "doman": 4,
  "typ": "valj2",
  "fraga": "Vilka TVÅ är bra skäl att köra en virtuell maskin på sin egen dator? (Välj två)",
  "alternativ": {
   "A": "Köra ett gammalt program som bara fungerar i en äldre Windows-version (legacy software)",
   "B": "Göra datorn snabbare",
   "C": "Slippa betala licens för Windows i VM:en",
   "D": "Testa ett misstänkt program i en sandlåda (sandbox) utan att riskera den riktiga datorn"
  },
  "poster": [],
  "ratt": "AD",
  "forklaringar": {
   "A": "Rätt! VM:en kan köra det gamla operativsystemet medan resten av datorn är modern.",
   "B": "Fel. En VM delar värdens resurser. Den gör aldrig datorn snabbare, snarare tvärtom.",
   "C": "Fel. Operativsystemet i en VM behöver en giltig licens precis som på en riktig dator.",
   "D": "Rätt! Går något fel kan du bara radera VM:en eller gå tillbaka till en ögonblicksbild (snapshot)."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "VM = sandbox för det misstänkta och tidsmaskin för gamla program (legacy software)."
 },
 {
  "id": "C1.4-07",
  "core": 1,
  "doman": 4,
  "typ": "flerval",
  "fraga": "En dator har 8 GB RAM. Användaren vill köra två virtuella maskiner med 4 GB RAM vardera samtidigt, plus Windows på värddatorn. Vad händer troligen?",
  "alternativ": {
   "A": "Det räcker inte. Värddatorn och VM:erna får slåss om minnet, allt blir väldigt segt, eller så vägrar VM:erna starta. Ge VM:erna mindre RAM eller uppgradera",
   "B": "VM:erna använder bara disken, inte RAM",
   "C": "Hypervisorn fördubblar minnet automatiskt",
   "D": "Det fungerar perfekt, VM:er delar inte på RAM"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! Värden behöver eget RAM. Summan av allt måste få plats, med marginal.",
   "B": "Fel. En VM behöver RAM precis som en riktig dator.",
   "C": "Fel. Ingen hypervisor kan skapa fysiskt minne.",
   "D": "Fel. Jo, VM:erna tar RAM från värden. Det är samma fysiska minne."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Räkna RAM: värden + alla VM:ar ska rymmas samtidigt. 4 + 4 + Windows blir mer än 8 GB."
 },
 {
  "id": "C1.4-08",
  "core": 1,
  "doman": 4,
  "typ": "flerval",
  "fraga": "De anställda loggar in från enkla tunna klienter (thin clients). Själva Windows-skrivbordet de jobbar i körs på servrar i företagets datacenter. Vad kallas det?",
  "alternativ": {
   "A": "Containrar",
   "B": "IaaS-lagring",
   "C": "Dubbelstart (dual boot)",
   "D": "VDI (Virtual Desktop Infrastructure)"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Containrar kör enskilda appar, inte hela skrivbord för användare.",
   "B": "Fel. Lagring i molnet är inte samma sak som ett helt virtuellt skrivbord.",
   "C": "Fel. Dual boot betyder att en dator har två operativsystem och du väljer vid start. Allt körs lokalt.",
   "D": "Rätt! Skrivbordet är en virtuell maskin på servern. Klienten visar bara bilden och skickar tangenttryck. Data stannar i datacentret."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "VDI = skrivbordet bor i datacentret. Den tunna klienten visar bara bilden."
 },
 {
  "id": "C1.4-09",
  "core": 1,
  "doman": 4,
  "typ": "flerval",
  "fraga": "Vad är den största skillnaden mellan en container (till exempel Docker) och en virtuell maskin?",
  "alternativ": {
   "A": "En VM kan inte köra Linux",
   "B": "Containrar är alltid säkrare än VM:er",
   "C": "En container behöver en egen fysisk dator",
   "D": "En container delar värdens kärna (kernel) och innehåller bara appen och det den behöver. En VM har ett helt eget operativsystem"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. En VM kan köra nästan vilket operativsystem som helst.",
   "B": "Fel. VM:er är normalt mer isolerade eftersom de har en egen kärna. Containrar delar kärnan.",
   "C": "Fel. Nej, många containrar kan köras på samma dator.",
   "D": "Rätt! Därför startar containrar på sekunder och tar lite plats. En VM är tyngre men mer isolerad."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Container = lägenhet (delar husets kärna, kernel). VM = eget hus (eget OS)."
 },
 {
  "id": "C1.4-10",
  "core": 1,
  "doman": 4,
  "typ": "flerval",
  "fraga": "Hannes vill att hans Ubuntu-VM ska synas som en egen dator på hemnätet och få en egen IP-adress från routern. Vilket nätverksläge ska han välja i VirtualBox?",
  "alternativ": {
   "A": "Bryggat nätverk (bridged)",
   "B": "Inget nätverkskort",
   "C": "Internt nätverk / bara värd (internal / host-only)",
   "D": "NAT"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! VM:en kopplas direkt till det riktiga nätet, får IP från routerns DHCP och syns för andra enheter.",
   "B": "Fel. Då har VM:en inget nätverk alls.",
   "C": "Fel. VM:en kan då bara prata med andra VM:er eller med värden, inte med resten av nätet.",
   "D": "Fel. Med NAT gömmer sig VM:en bakom värddatorn. Den kommer ut på internet men syns inte som en egen dator på nätet."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Bridged = en bro ut till hemnätet, egen IP från routern. NAT = gömmer sig bakom värddatorn."
 },
 {
  "id": "C1.4-11",
  "core": 1,
  "doman": 4,
  "typ": "flerval",
  "fraga": "Varför ska en virtuell maskin få säkerhetsuppdateringar och antivirus, precis som en vanlig dator?",
  "alternativ": {
   "A": "VM:er kan inte smittas",
   "B": "En VM är en riktig installation av ett operativsystem. Den kan smittas, och skadlig kod kan sprida sig vidare över nätverket",
   "C": "Hypervisorn uppdaterar operativsystemet i VM:en automatiskt",
   "D": "Bara Linux-VM:er behöver uppdateras"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. Jo, de kan smittas lika lätt som vanliga datorer.",
   "B": "Rätt! Att datorn är virtuell skyddar inte mot sårbarheter i operativsystemet i den.",
   "C": "Fel. Hypervisorn sköter inte uppdateringar inne i VM:en. Det gör operativsystemet själv.",
   "D": "Fel. Alla operativsystem behöver säkerhetsuppdateringar."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "En VM är en riktig dator: patcha och skydda den som alla andra."
 },
 {
  "id": "C1.4-12",
  "core": 1,
  "doman": 4,
  "typ": "flerval",
  "fraga": "En användare ändrar ett dokument på sin bärbara dator och ser ändringen direkt i mobilen, eftersom filen ligger i OneDrive. Vilken molnfunktion är det?",
  "alternativ": {
   "A": "Backup med 3-2-1-regeln",
   "B": "VDI",
   "C": "Filsynkronisering (file synchronization)",
   "D": "Snabb elasticitet"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Synk är INTE backup. Raderar du filen på ett ställe raderas den överallt. Därför behövs riktig backup också.",
   "B": "Fel. VDI är virtuella skrivbord på servrar.",
   "C": "Rätt! Samma fil hålls uppdaterad på alla enheter och i molnet. Ändras den på ett ställe syns det överallt.",
   "D": "Fel. Elasticitet handlar om att lägga till och ta bort resurser efter behov."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Sync = samma fil överallt, direkt. Sync är inte backup: raderar du filen försvinner den överallt."
 },
 {
  "id": "C1.5-01",
  "core": 1,
  "doman": 5,
  "typ": "ordning",
  "fraga": "Sätt CompTIA:s sex felsökningssteg i rätt ordning.",
  "alternativ": {
   "A": "Testa teorin för att hitta orsaken (test the theory to determine the cause)",
   "B": "Dokumentera fynd, åtgärder och resultat (document findings, actions and outcomes)",
   "C": "Identifiera problemet (identify the problem)",
   "D": "Gör en handlingsplan och genomför lösningen (establish a plan of action and implement the solution)",
   "E": "Ta fram en teori om trolig orsak (establish a theory of probable cause)",
   "F": "Verifiera att allt fungerar och förebygg att det händer igen (verify full system functionality and implement preventive measures)"
  },
  "poster": [],
  "ratt": "CEADFB",
  "forklaringar": {},
  "losning": [
   "Identifiera problemet (identify the problem)",
   "Ta fram en teori om trolig orsak (establish a theory of probable cause)",
   "Testa teorin för att hitta orsaken (test the theory to determine the cause)",
   "Gör en handlingsplan och genomför lösningen (establish a plan of action and implement the solution)",
   "Verifiera att allt fungerar och förebygg att det händer igen (verify full system functionality and implement preventive measures)",
   "Dokumentera fynd, åtgärder och resultat (document findings, actions and outcomes)"
  ],
  "forklaring": "Steg 3 är det som oftast glöms bort. Om teorin inte stämmer går du tillbaka till steg 2 och gör en ny teori, eller eskalerar. Steg 6 kommer alltid sist, även om du redan har löst problemet.",
  "minnesregel": "I Enjoy Tacos Every Visit Downtown: Identify, Establish theory, Test, Establish plan, Verify, Document."
 },
 {
  "id": "C1.5-02",
  "core": 1,
  "doman": 5,
  "typ": "flerval",
  "fraga": "Du har bytt en trasig nätverkskabel. Nu ber du användaren skriva ut ett dokument och logga in i systemet, och du lägger kabeln så att ingen snubblar på den igen. Vilket felsökningssteg är du på?",
  "alternativ": {
   "A": "Steg 4: gör en plan och genomför",
   "B": "Steg 6: dokumentera",
   "C": "Steg 3: testa teorin",
   "D": "Steg 5: verifiera att allt fungerar och förebygg (verify full system functionality and implement preventive measures)"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Bytet var steg 4. Att kontrollera efteråt är steg 5.",
   "B": "Fel. Dokumentera kommer efter, när du har skrivit ner vad du gjorde i ärendet.",
   "C": "Fel. Teorin testades när du provade en annan kabel. Nu är lösningen redan genomförd.",
   "D": "Rätt! Du kontrollerar att HELA systemet fungerar för användaren, inte bara att kabeln sitter i. Att lägga kabeln säkert är det förebyggande."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Steg 5 Verify: testa hela systemet OCH förebygg (preventive measures). I Enjoy Tacos Every Visit Downtown."
 },
 {
  "id": "C1.5-03",
  "core": 1,
  "doman": 5,
  "typ": "valj2",
  "fraga": "Du är i steg 1, identifiera problemet. Vilka TVÅ saker hör hit? (Välj två)",
  "alternativ": {
   "A": "Installera om operativsystemet",
   "B": "Byta moderkortet",
   "C": "Ta en säkerhetskopia (backup) innan du ändrar något",
   "D": "Fråga användaren vad som har hänt och om något har ändrats nyligen"
  },
  "poster": [],
  "ratt": "CD",
  "forklaringar": {
   "A": "Fel. Det är en lösning (steg 4), och dessutom en drastisk sådan. Du vet inte ens vad felet är än.",
   "B": "Fel. Du har ingen teori än. Att byta delar på chans är dyrt och inte metodiskt.",
   "C": "Rätt! CompTIA säger uttryckligen: gör backup innan du ändrar något. Annars kan felsökningen förstöra data.",
   "D": "Rätt! Frågor som \"vad gjorde du precis innan?\" och \"har något uppdaterats?\" ger ofta svaret direkt."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Steg 1 Identify: fråga användaren, kolla vad som ändrats, och ta backup innan du rör något."
 },
 {
  "id": "C1.5-04",
  "core": 1,
  "doman": 5,
  "typ": "flerval",
  "fraga": "Du trodde att RAM-minnet var trasigt, men datorn kraschar lika mycket med nya stickor. Vad säger metoden att du ska göra nu?",
  "alternativ": {
   "A": "Gå tillbaka till steg 2 och ta fram en ny teori, eller eskalera om du inte kommer vidare",
   "B": "Byta alla delar i datorn tills det fungerar",
   "C": "Dokumentera och stänga ärendet",
   "D": "Säga till användaren att det inte går att laga"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! Teorin var fel, och det är helt normalt. Steg 3 kan sluta på två sätt: teorin stämmer (gå vidare till steg 4) eller inte (ny teori eller eskalera).",
   "B": "Fel. Det kostar mycket och lär dig inte vad felet var.",
   "C": "Fel. Problemet är inte löst. Du kan inte stänga det.",
   "D": "Fel. Du har bara testat en teori. Det finns fler att testa, och du kan eskalera."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Teorin höll inte? Tillbaka till steg 2 (Establish theory), eller eskalera."
 },
 {
  "id": "C1.5-05",
  "core": 1,
  "doman": 5,
  "typ": "flerval",
  "fraga": "En dator visar fel datum och tid varje gång den har varit urkopplad från strömmen. Efter en stund i Windows rättar klockan sig. Vad byter du?",
  "alternativ": {
   "A": "Nätverkskortet",
   "B": "RAM-minnet",
   "C": "CMOS-batteriet (en knappcell, oftast CR2032) på moderkortet",
   "D": "Nätaggregatet"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Nätverket hämtar rätt tid, men det är inte där tiden försvinner.",
   "B": "Fel. RAM töms när strömmen går, men det sparar inte klockan.",
   "C": "Rätt! Batteriet håller klockan och UEFI-inställningarna igång när datorn är urkopplad. När Windows hämtar tiden från internet blir den rätt igen, därför försvinner felet efter en stund.",
   "D": "Fel. Nätaggregatet ger ström när datorn är inkopplad. Det driver inte klockan när sladden är ute."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Fel klocka efter avstängning = CMOS-batteriet."
 },
 {
  "id": "C1.5-06",
  "core": 1,
  "doman": 5,
  "typ": "flerval",
  "fraga": "En dator har blivit väldigt seg, och du hör ett klickande och skrapande ljud från hårddisken. Vad gör du FÖRST?",
  "alternativ": {
   "A": "Ökar fläktarnas varvtal",
   "B": "Defragmenterar disken",
   "C": "Kör chkdsk /r direkt",
   "D": "Säkerhetskopierar viktiga filer direkt och byter sedan hårddisken"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Ljudet kommer från disken, inte från fläktarna.",
   "B": "Fel. Defragmentering läser och skriver hela disken. På en döende disk kan det vara det som tar död på den.",
   "C": "Fel. chkdsk /r går igenom varje sektor och sliter hårt på disken. Ta backup först, reparera sedan om du alls ska.",
   "D": "Rätt! Klick och skrap betyder ofta att läshuvudet eller motorn håller på att gå sönder. Varje minut disken körs ökar risken att datan försvinner. Rädda datan först."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Click of death: backup FÖRST, sedan ny disk."
 },
 {
  "id": "C1.5-07",
  "core": 1,
  "doman": 5,
  "typ": "flerval",
  "fraga": "UEFI varnar: \"S.M.A.R.T. status BAD, backup and replace\". Datorn verkar fungera normalt. Vad gör du?",
  "alternativ": {
   "A": "Ignorerar varningen eftersom allt fungerar",
   "B": "Formaterar disken för att laga den",
   "C": "Säkerhetskopierar och planerar in ett diskbyte snart",
   "D": "Stänger av S.M.A.R.T.-kontrollen i UEFI"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Det är precis därför varningen finns: att hinna rädda datan innan disken dör.",
   "B": "Fel. Formatering lagar inte trasig hårdvara, och du raderar dessutom datan.",
   "C": "Rätt! S.M.A.R.T. är diskens egen hälsokontroll. Den varnar ofta innan disken dör. Varningen ska tas på allvar även om allt verkar fungera.",
   "D": "Fel. Då slutar du bara se varningen. Disken blir inte friskare."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "S.M.A.R.T. varnar = disken dör snart. Backup och byt, vänta inte."
 },
 {
  "id": "C1.5-08",
  "core": 1,
  "doman": 5,
  "typ": "flerval",
  "fraga": "En användare försökte starta datorn från ett USB-minne igår. I dag visar datorn bara \"No bootable device found\". Vad kollar du först?",
  "alternativ": {
   "A": "Byter nätaggregat",
   "B": "Byter skärm",
   "C": "Installerar om Windows direkt",
   "D": "Tar ut USB-minnet och kollar startordningen (boot order) i UEFI, så att hårddisken ligger först"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Datorn har ström, den startar och visar text.",
   "B": "Fel. Skärmen visar ju meddelandet. Den fungerar.",
   "C": "Fel. Det kan radera allt, och Windows är troligen helt okej. Det är bara startordningen som är fel.",
   "D": "Rätt! Användaren har troligen ändrat startordningen eller lämnat USB-minnet kvar. Börja med det som ändrades."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "No bootable device: ta ut USB-minnet och kolla boot order först."
 },
 {
  "id": "C1.5-09",
  "core": 1,
  "doman": 5,
  "typ": "flerval",
  "fraga": "En dator startar om på måfå. När du öppnar den ser du att några kondensatorer på moderkortet är uppsvällda och har brunt på toppen. Vad gör du?",
  "alternativ": {
   "A": "Lägger till mer RAM",
   "B": "Rengör tangentbordet",
   "C": "Uppdaterar drivrutinerna",
   "D": "Byter moderkortet (eller hela datorn om den är gammal)"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. RAM påverkar inte trasiga kondensatorer.",
   "B": "Fel. Tangentbordet har inget med omstarterna att göra.",
   "C": "Fel. Drivrutiner kan inte laga trasiga komponenter.",
   "D": "Rätt! Svällda eller läckande kondensatorer (capacitor swelling) ger ojämn ström och slumpvisa omstarter. Det går inte att laga med mjukvara."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Svullna kondensatorer = byt moderkortet."
 },
 {
  "id": "C1.5-10",
  "core": 1,
  "doman": 5,
  "typ": "flerval",
  "fraga": "Det luktar bränt från en dator och den har stängts av. Vad gör du?",
  "alternativ": {
   "A": "Kör ett antivirusprogram",
   "B": "Drar ur strömsladden, startar den INTE igen och undersöker nätaggregatet och komponenterna",
   "C": "Öppnar datorn medan den är inkopplad för att se var det luktar",
   "D": "Startar om och ser om lukten försvinner"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. Virus luktar inte bränt. Det här är ett fysiskt fel.",
   "B": "Rätt! Brandlukt betyder att något har blivit överhettat eller kortslutits. Säkerheten först: bryt strömmen.",
   "C": "Fel. Dra alltid ur strömmen innan du öppnar en dator.",
   "D": "Fel. Då riskerar du brand och att fler delar går sönder."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Bränd lukt = dra ur sladden och starta INTE igen. Öppna aldrig själva nätaggregatet."
 },
 {
  "id": "C1.5-11",
  "core": 1,
  "doman": 5,
  "typ": "flerval",
  "fraga": "Projektorn i mötesrummet visar \"No signal\". Kabeln sitter fast i både datorn och projektorn. Vad gör du först?",
  "alternativ": {
   "A": "Kollar om bilden har bränt fast (burn-in)",
   "B": "Letar efter döda pixlar",
   "C": "Kollar att projektorn har rätt ingång vald (input source), och trycker Win+P på datorn för att välja Duplicera eller Utöka",
   "D": "Byter lampan i projektorn"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Burn-in är en kvarstående skugga av en gammal bild. Det ger inte \"No signal\".",
   "B": "Fel. Döda pixlar är små prickar, inte \"No signal\".",
   "C": "Rätt! Det vanligaste felet är fel källa (till exempel HDMI 2 i stället för HDMI 1) eller att datorn inte skickar bild till en andra skärm.",
   "D": "Fel. Projektorn visar text på skärmen, så lampan lyser. En trasig lampa ger ingen bild alls."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "No signal: rätt input på projektorn först, sedan Win+P på datorn."
 },
 {
  "id": "C1.5-12",
  "core": 1,
  "doman": 5,
  "typ": "flerval",
  "fraga": "På en OLED-skärm syns en butiks logga svagt kvar hela tiden, även när en helt annan bild visas. Vad heter felet?",
  "alternativ": {
   "A": "Inbränning (burn-in)",
   "B": "Fel uppdateringsfrekvens (refresh rate)",
   "C": "Lös kabel",
   "D": "Döda pixlar (dead pixels)"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! När samma bild visas mycket länge kan pixlarna slitas ojämnt, och bilden blir kvar som en skugga. Skärmsläckare och att flytta logotyper förebygger.",
   "B": "Fel. Fel frekvens ger flimmer, inte en kvarstående bild.",
   "C": "Fel. En lös kabel ger flimmer eller ingen bild, men ingen kvarstående logga.",
   "D": "Fel. En död pixel är en enda prick som alltid är svart eller fel färg. Här syns en hel bild."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Burn-in = bilden har bränt sig fast för alltid (OLED). Försvinner den efter en stund heter det image retention."
 },
 {
  "id": "C1.5-13",
  "core": 1,
  "doman": 5,
  "typ": "flerval",
  "fraga": "Varje utskrift från laserskrivaren har ett vertikalt streck på exakt samma ställe från topp till botten. Vad är troligast?",
  "alternativ": {
   "A": "Fel pappersstorlek i drivrutinen",
   "B": "Fixeringsenheten är för kall",
   "C": "Nätverkskabeln är dålig",
   "D": "Trumman (imaging drum) är repad eller smutsig. Byt tonerkassett eller trumma"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Fel storlek ger konstiga marginaler eller avklippt text, inte ett streck.",
   "B": "Fel. En kall fixeringsenhet gör att tonern smetar eller går att gnida bort.",
   "C": "Fel. Nätverksfel ger inga utskrifter eller konstiga tecken, inte fysiska streck.",
   "D": "Rätt! Trumman roterar och överför bilden. En repa på trumman hamnar på samma ställe på varje sida."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Samma ställe på varje sida = något som snurrar och har en skada: trumman."
 },
 {
  "id": "C1.5-14",
  "core": 1,
  "doman": 5,
  "typ": "flerval",
  "fraga": "Tonern går att gnida bort från pappret med fingret direkt efter utskrift. Vilken del är trasig?",
  "alternativ": {
   "A": "Färgbandet (ribbon)",
   "B": "Fixeringsenheten (fuser)",
   "C": "Inmatningsrullarna (pickup rollers)",
   "D": "Trumman"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. Laserskrivare har inget färgband, det har matrisskrivare.",
   "B": "Rätt! Fixeringsenheten smälter fast tonern med värme och tryck. Är den trasig eller för kall ligger pulvret bara löst ovanpå pappret. Obs: den är mycket varm, låt den svalna innan du tar ut den.",
   "C": "Fel. De drar in pappret. De påverkar inte om tonern fastnar.",
   "D": "Fel. Trumman lägger tonern på pappret, men det är fixeringsenheten som får den att sitta fast."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Fuser = fixering med värme och tryck. Går tonern att gnida bort har den inte smälts fast."
 },
 {
  "id": "C1.5-15",
  "core": 1,
  "doman": 5,
  "typ": "flerval",
  "fraga": "Skrivaren drar in flera ark på en gång och papper fastnar ofta. Vad gör du?",
  "alternativ": {
   "A": "Byter tonerkassetten",
   "B": "Byter fixeringsenheten",
   "C": "Installerar om drivrutinen",
   "D": "Luftar pappersbunten och kollar eller byter inmatningsrullarna och separationsplattan (pickup rollers, separation pad)"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Tonern har inget med pappersmatningen att göra.",
   "B": "Fel. Fixeringsenheten påverkar inte hur många ark som dras in.",
   "C": "Fel. Drivrutinen styr inte hur rullarna greppar pappret.",
   "D": "Rätt! Slitna rullar och plattor tappar greppet och kan inte skilja arken åt. Fuktigt papper klibbar också ihop."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Flera ark på en gång: lufta pappret, kolla pickup rollers och separation pad."
 },
 {
  "id": "C1.5-16",
  "core": 1,
  "doman": 5,
  "typ": "flerval",
  "fraga": "Utskrifterna kommer ut fulla av konstiga tecken och symboler (garbled print), fast dokumentet ser bra ut på skärmen. Vad är troligast?",
  "alternativ": {
   "A": "Fel eller skadad skrivardrivrutin. Installera rätt drivrutin för exakt den modellen",
   "B": "Trumman är repad",
   "C": "Tonern är slut",
   "D": "Pappret är för tjockt"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! Skrivaren får kommandon den inte förstår och skriver ut dem som text och symboler.",
   "B": "Fel. En repad trumma ger streck, inte konstiga tecken.",
   "C": "Fel. Slut toner ger blek eller tom utskrift, inte konstiga tecken.",
   "D": "Fel. Fel papper ger stopp eller dålig fixering, inte fel tecken."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Garbled print = fel drivrutin. Rätt modell, rätt drivrutin."
 },
 {
  "id": "C1.5-17",
  "core": 1,
  "doman": 5,
  "typ": "flerval",
  "fraga": "Kontorets Wi-Fi tappar anslutningen varje gång någon värmer mat i mikrovågsugnen i köket. Vad gör du?",
  "alternativ": {
   "A": "Flyttar enheterna till 5 GHz (eller byter kanal på 2,4 GHz) eftersom mikrovågsugnen stör 2,4 GHz",
   "B": "Byter alla nätverkskablar",
   "C": "Förlänger DHCP-lånetiden",
   "D": "Byter DNS-server"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! Mikrovågsugnar arbetar runt 2,4 GHz och läcker lite. Det är klassisk extern störning (external interference). 5 GHz påverkas inte.",
   "B": "Fel. Kablarna påverkas inte av mikrovågsugnen. Det är Wi-Fi som störs.",
   "C": "Fel. Lånetiden påverkar inte radiostörningar.",
   "D": "Fel. DNS översätter namn. Det förklarar inte varför uppkopplingen tappas när ugnen går."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Mikrovågsugn = 2,4 GHz-störning. Flytta till 5 GHz."
 },
 {
  "id": "C1.5-18",
  "core": 1,
  "doman": 5,
  "typ": "flerval",
  "fraga": "IP-telefonerna på kontoret låter hackiga och robotaktiga, men webbsurfande fungerar bra. Vad är problemet och vad hjälper?",
  "alternativ": {
   "A": "APIPA-adresser",
   "B": "DNS-fel",
   "C": "Slut toner",
   "D": "Jitter och fördröjning (latency). Slå på QoS (Quality of Service) så att rösttrafik prioriteras"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Med APIPA hade telefonerna inte fungerat alls.",
   "B": "Fel. DNS-fel gör att namn inte hittas. Samtalen kopplas ju upp, de låter bara dåligt.",
   "C": "Fel. Toner har inget med telefoner att göra.",
   "D": "Rätt! Röst klarar inte att paketen kommer ojämnt. Webbsidor märks inte av det. QoS ger rösten förtur i nätet."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Jitter = paketen kommer ojämnt. Latency = paketen kommer sent. Båda förstör röst och video."
 },
 {
  "id": "C1.5-19",
  "core": 1,
  "doman": 5,
  "typ": "flerval",
  "fraga": "En switchport går upp och ner hela tiden enligt switchens logg (port flapping). Datorn på porten tappar nätet om och om igen. Vad kollar du först?",
  "alternativ": {
   "A": "Kabeln och kontakterna: byt patchkabeln och testa en annan port",
   "B": "Skrivardrivrutinen",
   "C": "DNS-inställningarna",
   "D": "Datorns IP-adress"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! Glappande kablar, trasiga kontakter eller ett trasigt nätverkskort är de vanligaste orsakerna. Byt en sak i taget så du vet vad som hjälpte.",
   "B": "Fel. Skrivardrivrutinen påverkar inte nätverksporten.",
   "C": "Fel. DNS gör inte att en fysisk port går upp och ner.",
   "D": "Fel. En fel IP ger inget nätverk, men porten skulle inte gå upp och ner."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Port flapping: börja med det billigaste. Byt kabeln, testa sedan en annan port."
 },
 {
  "id": "C1.5-20",
  "core": 1,
  "doman": 5,
  "typ": "ordning",
  "fraga": "En dator kommer inte ut på internet. Sätt testerna i ordning, inifrån och ut.",
  "alternativ": {
   "A": "Pinga en adress på internet, till exempel 8.8.8.8",
   "B": "Kör ipconfig och kolla att datorn har en riktig IP-adress",
   "C": "Kolla kabeln eller Wi-Fi-anslutningen",
   "D": "Pinga 127.0.0.1 (loopback)",
   "E": "Kör nslookup google.com för att testa DNS",
   "F": "Pinga standard-gatewayen"
  },
  "poster": [],
  "ratt": "CBDFAE",
  "forklaringar": {},
  "losning": [
   "Kolla kabeln eller Wi-Fi-anslutningen",
   "Kör ipconfig och kolla att datorn har en riktig IP-adress",
   "Pinga 127.0.0.1 (loopback)",
   "Pinga standard-gatewayen",
   "Pinga en adress på internet, till exempel 8.8.8.8",
   "Kör nslookup google.com för att testa DNS"
  ],
  "forklaring": "Varje test bygger på det förra. När ett test misslyckas vet du ungefär var felet sitter: nära datorn, i det lokala nätet, ut mot internet eller i DNS.",
  "minnesregel": "Cats Always Love Getting Into Nests: Cable, Address, Loopback, Gateway, Internet, Name/DNS."
 },
 {
  "id": "C1.5-21",
  "core": 1,
  "doman": 5,
  "typ": "flerval",
  "fraga": "En telefon laddar bara när sladden hålls i en viss vinkel. Vad är troligast och vad gör du?",
  "alternativ": {
   "A": "Skadlig kod i telefonen",
   "B": "Kalibrera batteriet",
   "C": "Återställa nätverksinställningarna",
   "D": "Laddporten är smutsig eller skadad. Rengör försiktigt med något som inte leder ström (till exempel en plasttandpetare), och byt porten om det inte hjälper"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Skadlig kod gör inte att laddningen beror på sladdens vinkel. Det är ett fysiskt fel.",
   "B": "Fel. Kalibrering hjälper när batterimätaren visar fel, inte när strömmen inte kommer fram.",
   "C": "Fel. Nätverksinställningar har inget med laddning att göra.",
   "D": "Rätt! Ludd i fickan packas ofta in i porten. Är kontakten glapp eller skadad behöver porten bytas."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Laddar bara i viss vinkel = smutsig eller skadad laddport. Rengör med plast, aldrig metall."
 },
 {
  "id": "C1.5-22",
  "core": 1,
  "doman": 5,
  "typ": "flerval",
  "fraga": "En dator stängs av efter ungefär 20 minuters spel. Fläktarna låter mycket och datorn är full av damm. Vad gör du?",
  "alternativ": {
   "A": "Rensar bort program från RAM",
   "B": "Rengör från damm med tryckluft, kollar att alla fläktar snurrar och byter vid behov kylpastan",
   "C": "Byter DNS-server",
   "D": "Kör ett antivirusprogram"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. Fullt RAM gör datorn seg, men den stängs inte av.",
   "B": "Rätt! Överhettning (overheating) får datorn att stänga av sig för att skydda sig. Dammet stoppar luftflödet.",
   "C": "Fel. DNS har inget med avstängningar att göra.",
   "D": "Fel. Ljudliga fläktar och damm pekar på värme, inte på skadlig kod."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Stängs av under spel + damm = värme. Blås rent, kolla fläktarna, byt kylpasta."
 },
 {
  "id": "C1.5-23",
  "core": 1,
  "doman": 5,
  "typ": "flerval",
  "fraga": "Efter en RAM-uppgradering startar inte datorn. Den piper i ett mönster och skärmen förblir svart. Vad gör du först?",
  "alternativ": {
   "A": "Byter DNS-server",
   "B": "Tar ut och sätter i RAM-stickorna igen ordentligt (reseat) och kollar att de är rätt typ för moderkortet",
   "C": "Installerar om Windows",
   "D": "Byter skärm"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. Det har inget med starten att göra.",
   "B": "Rätt! Pipkoder (beep codes) under POST betyder ofta minnesfel. Det vanligaste är att stickan inte sitter i helt eller är fel typ. Kolla tillverkarens lista över pipkoder.",
   "C": "Fel. Datorn kommer inte ens förbi POST, långt innan Windows startar.",
   "D": "Fel. Pipen visar att felet hittades innan bilden ens startade. Skärmen är inte orsaken."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Pip vid start = POST har hittat ett hårdvarufel. Tänk alltid på det du nyss ändrade."
 },
 {
  "id": "C1.5-24",
  "core": 1,
  "doman": 5,
  "typ": "flerval",
  "fraga": "En dator visar 100 Mbit/s länkhastighet trots att både nätverkskortet och switchen klarar 1 Gbit/s. Vad är troligast?",
  "alternativ": {
   "A": "DNS-servern är långsam",
   "B": "Tonern är slut",
   "C": "Fel Wi-Fi-kanal",
   "D": "Kabeln: den är skadad eller så är bara två av fyra par kopplade. Byt till en hel Cat5e- eller Cat6-kabel"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. DNS påverkar inte länkhastigheten mellan datorn och switchen.",
   "B": "Fel. Det har inget med nätverk att göra.",
   "C": "Fel. Det här är en kabelanslutning, inte Wi-Fi.",
   "D": "Rätt! Gigabit behöver alla fyra paren. Fungerar bara två par faller länken tillbaka till 100 Mbit/s."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Bara 100 Mbit/s = kolla kabeln. Gigabit behöver alla fyra paren, 100 Mbit/s klarar sig på två."
 },
 {
  "id": "C1.5-25",
  "core": 1,
  "doman": 5,
  "typ": "flerval",
  "fraga": "En server har RAID 5 med fyra diskar. En disk lyser rött och arrayen visar \"degraded\". Vad gör du?",
  "alternativ": {
   "A": "Kollar att backupen är färsk och byter sedan den trasiga disken så att arrayen kan byggas om (rebuild)",
   "B": "Tar ut en disk till för att testa",
   "C": "Gör ingenting, RAID är ju backup",
   "D": "Formaterar alla diskar och börjar om"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! RAID 5 tål att en disk går sönder, men om en till går sönder innan ombyggnaden är klar är allt borta. Därför: backup först, byt sedan. Många servrar klarar byte med strömmen på (hot-swap).",
   "B": "Fel. Då går RAID 5 sönder helt och all data försvinner.",
   "C": "Fel. RAID är INTE backup. Det skyddar mot en trasig disk, inte mot radering, brand eller ransomware.",
   "D": "Fel. Då raderar du all data som fortfarande finns kvar."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Degraded = en disk borta och inget skydd kvar. Kolla backupen, byt disken, låt den göra rebuild."
 },
 {
  "id": "C1.5-26",
  "core": 1,
  "doman": 5,
  "typ": "flerval",
  "fraga": "En användare säger att den bärbara datorns skärm flimrar, men bara när skärmlocket vinklas. Med en extern skärm är bilden perfekt. Vad är troligast?",
  "alternativ": {
   "A": "Windows behöver installeras om",
   "B": "Grafikdrivrutinen är fel",
   "C": "RAM-minnet är trasigt",
   "D": "Skärmkabeln i gångjärnet är skadad eller glappar"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Fel som beror på hur man vinklar något är nästan alltid fysiska.",
   "B": "Fel. Med fel drivrutin hade den externa skärmen också haft problem, och felet hade inte berott på vinkeln.",
   "C": "Fel. RAM-fel ger krascher, inte flimmer som beror på lockets vinkel.",
   "D": "Rätt! Kabeln från moderkortet till skärmen går genom gångjärnet och slits när locket öppnas och stängs. Att felet beror på vinkeln är ledtråden. Den externa skärmen visar att grafikkretsen fungerar."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Flimrar när locket rörs = kabeln i gångjärnet. Extern skärm OK = grafikkortet är friskt."
 },
 {
  "id": "C2.1-01",
  "core": 2,
  "doman": 1,
  "typ": "para",
  "fraga": "Para ihop vad du vill göra med rätt Windows-kommando.",
  "alternativ": {
   "A": "tracert",
   "B": "gpupdate /force",
   "C": "ipconfig /all",
   "D": "netstat -an",
   "E": "chkdsk /f",
   "F": "nslookup",
   "G": "sfc /scannow"
  },
  "poster": [
   "Visa alla IP-inställningar, även DNS och DHCP",
   "Se vilka routrar paketen passerar på vägen till en server",
   "Fråga DNS-servern direkt vilken IP ett namn har",
   "Laga skadade Windows-systemfiler",
   "Leta efter och laga fel i filsystemet på disken",
   "Visa vilka anslutningar och portar som är öppna just nu"
  ],
  "ratt": "CAFGED",
  "forklaringar": {},
  "losning": [
   "Visa alla IP-inställningar, även DNS och DHCP = ipconfig /all",
   "Se vilka routrar paketen passerar på vägen till en server = tracert",
   "Fråga DNS-servern direkt vilken IP ett namn har = nslookup",
   "Laga skadade Windows-systemfiler = sfc /scannow",
   "Leta efter och laga fel i filsystemet på disken = chkdsk /f",
   "Visa vilka anslutningar och portar som är öppna just nu = netstat -an"
  ],
  "forklaring": "gpupdate /force hämtar grupprinciper (Group Policy) på nytt. Det blev över eftersom inget av alternativen handlade om GPO. Tips: nästan alla kommandon visar sin hjälp med /? efter, till exempel ipconfig /?.",
  "minnesregel": "ipconfig = mina inställningar. tracert = vägen. nslookup = fråga DNS. sfc = systemfiler. chkdsk = disken. netstat = anslutningarna."
 },
 {
  "id": "C2.1-02",
  "core": 2,
  "doman": 1,
  "typ": "flerval",
  "fraga": "En kund har Windows 11 Home och ska gå med i företagets domän (Active Directory) och använda BitLocker. Vad behövs?",
  "alternativ": {
   "A": "Installera Linux i stället",
   "B": "Köra Windows Update tills funktionen dyker upp",
   "C": "Uppgradera till Windows 11 Pro (eller Enterprise)",
   "D": "Slå på domänläget i Inställningar i Home"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Det löser inte uppgiften, och Linux går inte med i en AD-domän på samma enkla sätt.",
   "B": "Fel. Uppdateringar ändrar inte vilken utgåva (edition) du har.",
   "C": "Rätt! Home kan inte gå med i en domän och saknar bland annat BitLocker-hanteringen, gpedit.msc (lokala grupprinciper) och möjligheten att vara RDP-värd. Pro har allt det.",
   "D": "Fel. Det finns inget sådant läge i Home. Funktionen saknas helt."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Home = hemma. Pro = jobbet (domän, BitLocker, gpedit, RDP-värd)."
 },
 {
  "id": "C2.1-03",
  "core": 2,
  "doman": 1,
  "typ": "flerval",
  "fraga": "Du har ändrat en grupprincip (GPO) på domänkontrollanten och vill att en klientdator ska få den på en gång, utan att vänta. Vilket kommando kör du på klienten?",
  "alternativ": {
   "A": "ipconfig /renew",
   "B": "gpresult /r",
   "C": "gpupdate /force",
   "D": "sfc /scannow"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Det förnyar IP-adressen från DHCP, inte grupprinciperna.",
   "B": "Fel. gpresult VISAR vilka principer som gäller för datorn och användaren. Bra för att kontrollera efteråt, men det hämtar inget nytt.",
   "C": "Rätt! gpupdate hämtar och tillämpar grupprinciperna direkt. /force tillämpar alla igen, inte bara de som har ändrats.",
   "D": "Fel. Det lagar systemfiler."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "gpUPDATE = uppdatera. gpRESULT = se resultatet."
 },
 {
  "id": "C2.1-04",
  "core": 2,
  "doman": 1,
  "typ": "para",
  "fraga": "Para ihop verktyget med vad du skriver i Kör-rutan (Win+R).",
  "alternativ": {
   "A": "devmgmt.msc",
   "B": "certmgr.msc",
   "C": "taskschd.msc",
   "D": "diskmgmt.msc",
   "E": "gpedit.msc",
   "F": "lusrmgr.msc",
   "G": "eventvwr.msc",
   "H": "perfmon.msc"
  },
  "poster": [
   "Loggboken (Event Viewer)",
   "Diskhantering (Disk Management)",
   "Enhetshanteraren (Device Manager)",
   "Schemaläggaren (Task Scheduler)",
   "Lokala användare och grupper (Local Users and Groups)",
   "Prestandaövervakaren (Performance Monitor)",
   "Lokala grupprinciper (Group Policy Editor)"
  ],
  "ratt": "GDACFHE",
  "forklaringar": {},
  "losning": [
   "Loggboken (Event Viewer) = eventvwr.msc",
   "Diskhantering (Disk Management) = diskmgmt.msc",
   "Enhetshanteraren (Device Manager) = devmgmt.msc",
   "Schemaläggaren (Task Scheduler) = taskschd.msc",
   "Lokala användare och grupper (Local Users and Groups) = lusrmgr.msc",
   "Prestandaövervakaren (Performance Monitor) = perfmon.msc",
   "Lokala grupprinciper (Group Policy Editor) = gpedit.msc"
  ],
  "forklaring": "certmgr.msc öppnar certifikathanteraren, därför blev den över. Alla .msc-filer är snapin-moduler till MMC (Microsoft Management Console). Kommer du ihåg förkortningen kan du öppna verktyget snabbt i supportjobbet.",
  "minnesregel": "Ta bort vokalerna och lägg till .msc: eventvwr, diskmgmt, devmgmt, taskschd, lusrmgr, perfmon, gpedit."
 },
 {
  "id": "C2.1-05",
  "core": 2,
  "doman": 1,
  "typ": "flerval",
  "fraga": "Du har satt i en ny hårddisk. Den syns inte i Utforskaren, men i Diskhantering står det \"Not initialized\" och \"Unallocated\". Vad gör du?",
  "alternativ": {
   "A": "Kör chkdsk på disken",
   "B": "Avinstallerar disken i Enhetshanteraren",
   "C": "Initierar disken (helst som GPT), skapar en ny enkel volym och formaterar den, till exempel med NTFS",
   "D": "Byter SATA-kabeln"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. chkdsk kontrollerar ett filsystem som redan finns. Här finns inget filsystem än.",
   "B": "Fel. Disken är redan rätt installerad. Det som saknas är partitionen.",
   "C": "Rätt! Disken fungerar, Windows ser den ju. Den har bara inga partitioner än. Utan partition och filsystem kan Utforskaren inte visa den.",
   "D": "Fel. Windows ser redan disken, så kabeln fungerar."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Ny disk syns inte: Initialize, Create volume, Format (GPT + NTFS)."
 },
 {
  "id": "C2.1-06",
  "core": 2,
  "doman": 1,
  "typ": "flerval",
  "fraga": "En användare ska kopiera en 6 GB stor videofil till ett USB-minne som ska fungera på både Mac och Windows. Hon får felet att filen är för stor. Minnet är formaterat med FAT32. Vad gör du?",
  "alternativ": {
   "A": "Formaterar om minnet till exFAT (efter att ha flyttat undan det som ligger på det)",
   "B": "Formaterar om till NTFS",
   "C": "Formaterar om till ext4",
   "D": "Formaterar om till FAT32 igen"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! FAT32 klarar max 4 GB per fil. exFAT klarar mycket större filer och fungerar på både Windows och macOS.",
   "B": "Fel. NTFS klarar stora filer, men macOS kan normalt bara LÄSA NTFS, inte skriva.",
   "C": "Fel. ext4 är Linux-filsystemet. Varken Windows eller macOS kan använda det utan extra program.",
   "D": "Fel. Samma 4 GB-gräns finns kvar."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "FAT32 = max 4 GB per fil. exFAT = USB-minnen mellan Mac och Windows. NTFS = Windows. APFS = Mac. ext4 = Linux."
 },
 {
  "id": "C2.1-07",
  "core": 2,
  "doman": 1,
  "typ": "flerval",
  "fraga": "Vilket påstående om MBR och GPT stämmer?",
  "alternativ": {
   "A": "MBR klarar 128 primära partitioner",
   "B": "GPT kräver gammalt BIOS (legacy)",
   "C": "MBR är bäst för en 4 TB-disk",
   "D": "GPT klarar diskar större än 2 TB och många partitioner, och används med UEFI"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Det är GPT som klarar 128 partitioner i Windows. MBR klarar bara 4 primära (eller 3 plus en utökad).",
   "B": "Fel. Tvärtom: GPT hör ihop med UEFI. Gammalt BIOS startar från MBR.",
   "C": "Fel. MBR kan bara använda 2 TB. Resten av disken blir oanvänd.",
   "D": "Rätt! GPT (GUID Partition Table) är den moderna standarden. Windows 11 kräver UEFI och därmed i praktiken GPT på startdisken."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "MBR = Max 2 TB och 4 partitioner. GPT = stort och modernt."
 },
 {
  "id": "C2.1-08",
  "core": 2,
  "doman": 1,
  "typ": "flerval",
  "fraga": "Ett företag ska installera Windows på 200 nya datorer via nätverket utan att använda några USB-minnen. Vilken metod passar?",
  "alternativ": {
   "A": "Dubbelstart (dual boot)",
   "B": "Uppgradering på plats (in-place upgrade)",
   "C": "Återställningspartitionen på varje dator",
   "D": "Nätverksstart (PXE boot) som hämtar en installationsavbild (image) från en server"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Dual boot betyder två operativsystem på samma dator. Det är inte en installationsmetod.",
   "B": "Fel. En uppgradering behåller ett befintligt Windows. De nya datorerna ska installeras från början.",
   "C": "Fel. Det fungerar bara en dator i taget och ger tillverkarens standardinstallation, inte företagets.",
   "D": "Rätt! Datorerna startar från nätverkskortet och hämtar installationen centralt. Med zero-touch kan datorn till och med skickas direkt till den anställde och installera sig själv."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "PXE (uttalas pixie) = starta från nätverket. Många datorer utan USB = PXE + image."
 },
 {
  "id": "C2.1-09",
  "core": 2,
  "doman": 1,
  "typ": "para",
  "fraga": "Para ihop vad du vill göra i Linux med rätt kommando.",
  "alternativ": {
   "A": "grep",
   "B": "man",
   "C": "chmod",
   "D": "chown",
   "E": "sudo",
   "F": "ipconfig",
   "G": "df -h",
   "H": "top"
  },
  "poster": [
   "Ändra rättigheterna på en fil",
   "Byta vem som äger en fil",
   "Söka efter text inne i filer",
   "Se hur mycket diskutrymme som finns kvar",
   "Köra ett enskilt kommando som administratör (root)",
   "Se vilka processer som körs just nu, live",
   "Läsa manualen för ett kommando"
  ],
  "ratt": "CDAGEHB",
  "forklaringar": {},
  "losning": [
   "Ändra rättigheterna på en fil = chmod",
   "Byta vem som äger en fil = chown",
   "Söka efter text inne i filer = grep",
   "Se hur mycket diskutrymme som finns kvar = df -h",
   "Köra ett enskilt kommando som administratör (root) = sudo",
   "Se vilka processer som körs just nu, live = top",
   "Läsa manualen för ett kommando = man"
  ],
  "forklaring": "ipconfig finns i Windows. I Linux heter motsvarigheten ip a (eller det äldre ifconfig). sudo kör ETT kommando som root, su byter hela sessionen till en annan användare.",
  "minnesregel": "chmod = change MODe. chown = change OWNer. grep = sök text. df = disk free. sudo = superuser do. man = manual."
 },
 {
  "id": "C2.1-10",
  "core": 2,
  "doman": 1,
  "typ": "flerval",
  "fraga": "Vad betyder kommandot chmod 755 skript.sh i Linux?",
  "alternativ": {
   "A": "Bara ägaren får läsa filen",
   "B": "Filen tas bort efter 755 sekunder",
   "C": "Alla får göra allt med filen",
   "D": "Ägaren får läsa, skriva och köra filen. Gruppen och alla andra får läsa och köra"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Det hade varit 400.",
   "B": "Fel. chmod ändrar rättigheter, inget annat.",
   "C": "Fel. Det hade varit 777.",
   "D": "Rätt! Varje siffra är en summa: läsa (r) = 4, skriva (w) = 2, köra (x) = 1. 7 = 4+2+1 (rwx). 5 = 4+1 (r-x). Ordningen är ägare, grupp, andra."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "r = 4, w = 2, x = 1. Ägare, grupp, andra."
 },
 {
  "id": "C2.1-11",
  "core": 2,
  "doman": 1,
  "typ": "flerval",
  "fraga": "Hur installerar du programmet htop på Ubuntu?",
  "alternativ": {
   "A": "sudo apt install htop",
   "B": "sudo dnf install htop",
   "C": "brew install htop",
   "D": "winget install htop"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! Ubuntu och Debian använder pakethanteraren apt. sudo behövs eftersom installation kräver administratörsrättigheter.",
   "B": "Fel. dnf (och det äldre yum) används på Red Hat-familjen, till exempel Fedora.",
   "C": "Fel. brew (Homebrew) används oftast på macOS.",
   "D": "Fel. winget är Windows pakethanterare."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Ubuntu och Debian = apt: sudo apt install namn. Fedora och Red Hat = dnf."
 },
 {
  "id": "C2.1-12",
  "core": 2,
  "doman": 1,
  "typ": "para",
  "fraga": "Para ihop macOS-funktionen med vad den gör.",
  "alternativ": {
   "A": "Söker i hela datorn (Cmd+Mellanslag)",
   "B": "Filhanteraren, som Utforskaren i Windows",
   "C": "BitLocker",
   "D": "Krypterar hela disken",
   "E": "Visar alla öppna fönster och skrivbord",
   "F": "Automatisk backup till en extern disk",
   "G": "Sparar lösenord och certifikat"
  },
  "poster": [
   "Time Machine",
   "Nyckelring (Keychain)",
   "Spotlight",
   "FileVault",
   "Mission Control",
   "Finder"
  ],
  "ratt": "FGADEB",
  "forklaringar": {},
  "losning": [
   "Time Machine = Automatisk backup till en extern disk",
   "Nyckelring (Keychain) = Sparar lösenord och certifikat",
   "Spotlight = Söker i hela datorn (Cmd+Mellanslag)",
   "FileVault = Krypterar hela disken",
   "Mission Control = Visar alla öppna fönster och skrivbord",
   "Finder = Filhanteraren, som Utforskaren i Windows"
  ],
  "forklaring": "BitLocker är Windows diskkryptering, motsvarigheten till FileVault. Bra att kunna båda: provet gillar att fråga om motsvarigheter mellan systemen.",
  "minnesregel": "Mac = Windows: Time Machine = backup, Keychain = Credential Manager, Spotlight = sök, FileVault = BitLocker, Finder = Utforskaren."
 },
 {
  "id": "C2.1-13",
  "core": 2,
  "doman": 1,
  "typ": "flerval",
  "fraga": "En dator startar långsamt eftersom många program startar automatiskt vid inloggning. Var stänger du av autostarten i Windows 10 och 11?",
  "alternativ": {
   "A": "Diskhantering",
   "B": "Aktivitetshanteraren (Task Manager), fliken Autostart (Startup apps)",
   "C": "Fliken Start i msconfig",
   "D": "Enhetshanteraren"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. Diskhantering sköter diskar och partitioner, inte program.",
   "B": "Rätt! Där ser du varje program och hur mycket det påverkar starten, och kan inaktivera det. Ctrl+Shift+Esc öppnar Aktivitetshanteraren direkt.",
   "C": "Fel. I gamla Windows (7) låg det där. I Windows 10 och 11 finns bara en länk som skickar dig vidare till Aktivitetshanteraren.",
   "D": "Fel. Enhetshanteraren sköter hårdvara och drivrutiner."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Seg start = Task Manager, fliken Startup. (I Windows 7 låg det i msconfig.)"
 },
 {
  "id": "C2.1-14",
  "core": 2,
  "doman": 1,
  "typ": "flerval",
  "fraga": "Hur mappar du en nätverksmapp till enhetsbokstaven Z: från kommandotolken?",
  "alternativ": {
   "A": "net user Z: \\\\server\\delning",
   "B": "net use Z: \\\\server\\delning",
   "C": "cd Z: \\\\server\\delning",
   "D": "map Z: \\\\server\\delning"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. net user hanterar användarkonton, inte nätverksenheter.",
   "B": "Rätt! net use kopplar upp och kopplar ner nätverksenheter. Lägg till /persistent:yes så kommer den tillbaka efter omstart.",
   "C": "Fel. cd byter mapp. Det kopplar inte upp några nätverksenheter.",
   "D": "Fel. Det finns inget kommando som heter map i Windows."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "net USE = använda en delning. net USER = hantera en användare."
 },
 {
  "id": "C2.1-15",
  "core": 2,
  "doman": 1,
  "typ": "flerval",
  "fraga": "Du ska flytta 200 GB filer och mappar till en ny server. Kopieringen ska kunna fortsätta om nätverket bryts, och NTFS-rättigheterna ska följa med. Vilket verktyg väljer du?",
  "alternativ": {
   "A": "copy",
   "B": "move",
   "C": "xcopy",
   "D": "robocopy"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. copy kopierar enkla filer, inte hela mappträd, och har ingen återupptagning.",
   "B": "Fel. move flyttar, men utan återförsök och kontroll. Bryts nätet kan du bli osäker på vad som kom fram.",
   "C": "Fel. xcopy kopierar mappar, men är äldre och saknar robocopys återupptagning och felhantering.",
   "D": "Rätt! robocopy (Robust File Copy) kan försöka igen vid fel, fortsätta där den slutade (/Z), spegla mappar (/MIR) och kopiera rättigheter (/COPYALL)."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "robocopy = robust copy: fortsätter efter avbrott och kan ta med NTFS-rättigheterna."
 },
 {
  "id": "C2.1-16",
  "core": 2,
  "doman": 1,
  "typ": "flerval",
  "fraga": "Ett program kräver 64-bitars Windows. Var ser du snabbast om datorn har det?",
  "alternativ": {
   "A": "winver",
   "B": "Inställningar > System > Om (systemtyp), eller i Systeminformation (msinfo32)",
   "C": "ipconfig",
   "D": "Diskhantering"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. winver visar versionen och build-numret (till exempel 24H2), men inte om systemet är 32- eller 64-bitars.",
   "B": "Rätt! Där står det till exempel \"64-bitars operativsystem, x64-baserad processor\".",
   "C": "Fel. ipconfig visar nätverksinställningar.",
   "D": "Fel. Diskhantering visar diskar och partitioner."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Systemtyp: Settings > System > About, eller msinfo32. x64 = 64-bit, x86 = 32-bit."
 },
 {
  "id": "C2.1-17",
  "core": 2,
  "doman": 1,
  "typ": "flerval",
  "fraga": "Ett kontor med 40 datorer vill ha central inloggning, så att alla kan logga in på vilken dator som helst, och kunna styra inställningar på alla datorer från ett ställe. Vad behövs?",
  "alternativ": {
   "A": "En domän (Active Directory) med grupprinciper (Group Policy)",
   "B": "Hemgrupp (HomeGroup)",
   "C": "Att dela mappar på varje dator",
   "D": "En arbetsgrupp (workgroup)"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! I en domän finns kontona på en server (domänkontrollant). Grupprinciper styr inställningar på alla datorer på en gång.",
   "B": "Fel. Hemgrupp är borttagen ur Windows sedan länge och var bara till för hemmabruk.",
   "C": "Fel. Det ger fildelning, men ingen central inloggning eller styrning.",
   "D": "Fel. I en arbetsgrupp har varje dator sina egna lokala konton. Det fungerar för några få datorer hemma men inte för 40 på ett kontor."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Domain = central inloggning. Group Policy = central styrning. Datorerna måste ha Pro eller högre."
 },
 {
  "id": "C2.1-18",
  "core": 2,
  "doman": 1,
  "typ": "flerval",
  "fraga": "En bärbar dator använder mobilens hotspot och laddar ner stora Windows-uppdateringar, så att surfpotten tar slut. Vad ställer du in?",
  "alternativ": {
   "A": "Ger datorn en statisk IP-adress",
   "B": "Stänger av brandväggen",
   "C": "Ställer in en proxyserver",
   "D": "Anslutning med datapriser (metered connection) för just det nätverket"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. En fast IP ändrar inte hur mycket data som laddas ner.",
   "B": "Fel. Brandväggen har inget med datamängd att göra, och det är farligt att stänga av den.",
   "C": "Fel. En proxy styr vägen för webbtrafik, men stoppar inte Windows-uppdateringar.",
   "D": "Rätt! Då skjuter Windows upp stora nedladdningar och uppdateringar när datorn är på det nätet."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Metered connection = mätare på: Windows snålar med data och väntar med stora uppdateringar."
 },
 {
  "id": "C2.1-19",
  "core": 2,
  "doman": 1,
  "typ": "flerval",
  "fraga": "Vilken fil i Linux styr vilka diskar och partitioner som monteras automatiskt när datorn startar?",
  "alternativ": {
   "A": "/etc/passwd",
   "B": "/etc/resolv.conf",
   "C": "/etc/hosts",
   "D": "/etc/fstab"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. passwd innehåller information om användarkontona.",
   "B": "Fel. resolv.conf talar om vilka DNS-servrar datorn ska använda.",
   "C": "Fel. hosts kopplar namn till IP-adresser lokalt, före DNS.",
   "D": "Rätt! fstab (file system table) har en rad per disk: vad, var den ska monteras och vilket filsystem den har."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "fstab = File System TABle: listan över vad som monteras vid start."
 },
 {
  "id": "C2.1-20",
  "core": 2,
  "doman": 1,
  "typ": "flerval",
  "fraga": "En dator är ibland långsam, men aldrig när du tittar. Du vill logga CPU, RAM och disk under en hel arbetsdag och titta på kurvorna efteråt. Vilket verktyg använder du?",
  "alternativ": {
   "A": "Diskrensning (Disk Cleanup)",
   "B": "Aktivitetshanteraren",
   "C": "Loggboken (Event Viewer)",
   "D": "Prestandaövervakaren (Performance Monitor, perfmon) med en datainsamlare (Data Collector Set)"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Den tar bort onödiga filer. Den mäter ingenting.",
   "B": "Fel. Den visar bara läget just nu (och en kort historik). Den sparar inga loggar över en hel dag.",
   "C": "Fel. Loggboken visar händelser och fel, men mäter inte CPU och RAM över tid.",
   "D": "Rätt! Den kan spela in mätvärden över lång tid och spara dem, så du kan se exakt när det blev segt."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Task Manager = just nu. Performance Monitor = logga över tid (Data Collector Set)."
 },
 {
  "id": "C2.1-21",
  "core": 2,
  "doman": 1,
  "typ": "para",
  "fraga": "Para ihop Windows-installationstypen med beskrivningen.",
  "alternativ": {
   "A": "Disken töms och Windows installeras från början",
   "B": "En färdig kopia av en standardinstallation läggs på många datorer",
   "C": "Tillverkarens dolda del av disken som kan återställa datorn till fabriksskick",
   "D": "Ny version installeras över den gamla, och filer och program behålls"
  },
  "poster": [
   "Ren installation (clean install)",
   "Uppgradering på plats (in-place upgrade)",
   "Avbildning (image deployment)",
   "Återställningspartition (recovery partition)"
  ],
  "ratt": "ADBC",
  "forklaringar": {},
  "losning": [
   "Ren installation (clean install) = Disken töms och Windows installeras från början",
   "Uppgradering på plats (in-place upgrade) = Ny version installeras över den gamla, och filer och program behålls",
   "Avbildning (image deployment) = En färdig kopia av en standardinstallation läggs på många datorer",
   "Återställningspartition (recovery partition) = Tillverkarens dolda del av disken som kan återställa datorn till fabriksskick"
  ],
  "forklaring": "Kolla alltid uppgraderingsvägen (upgrade path) innan du gör en uppgradering på plats. Alla versioner och utgåvor kan inte uppgraderas direkt till alla andra.",
  "minnesregel": "Clean = allt bort. In-place = ovanpå det gamla. Image = samma kopia till många. Recovery partition = tillverkarens fabriksläge."
 },
 {
  "id": "C2.1-22",
  "core": 2,
  "doman": 1,
  "typ": "valj2",
  "fraga": "Ett grafikprogram ska installeras på en dator. Vilka TVÅ saker bör du kontrollera innan? (Välj två)",
  "alternativ": {
   "A": "Att skärmen har rätt färg på ramen",
   "B": "Att datorn uppfyller kraven på RAM, diskutrymme och grafikkort (dedikerat grafikkort eller VRAM)",
   "C": "Att DHCP-servern har lång lånetid",
   "D": "Att det finns en giltig licens för hur programmet ska användas"
  },
  "poster": [],
  "ratt": "BD",
  "forklaringar": {
   "A": "Fel. Ramens färg spelar ingen roll.",
   "B": "Rätt! Programmets systemkrav (system requirements) är det första att kontrollera. Saknas något fungerar det dåligt eller inte alls.",
   "C": "Fel. Lånetiden i DHCP påverkar inte installationen av program.",
   "D": "Rätt! Program kräver licens. En privat licens får ofta inte användas i ett företag."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Före installation: kolla kraven (RAM, disk, grafikkort) och licensen."
 },
 {
  "id": "C2.2-01",
  "core": 2,
  "doman": 2,
  "typ": "para",
  "fraga": "Para ihop attacken (social engineering) med exemplet.",
  "alternativ": {
   "A": "Någon ringer och låtsas vara IT-support som behöver ditt lösenord",
   "B": "Brute force",
   "C": "Någon tittar över axeln när du skriver in din PIN-kod",
   "D": "Ett falskt mejl från \"banken\" skickas till tusentals personer",
   "E": "Ett riktat falskt mejl till företagets VD eller ekonomichef",
   "F": "Någon går tätt bakom dig in genom passerdörren utan eget kort",
   "G": "Ett falskt mejl skrivet just till dig, med ditt namn och din chefs namn",
   "H": "Ett SMS om ett \"paket som väntar\" med en länk"
  },
  "poster": [
   "Phishing",
   "Spear phishing",
   "Whaling",
   "Vishing",
   "Smishing",
   "Tailgating",
   "Shoulder surfing"
  ],
  "ratt": "DGEAHFC",
  "forklaringar": {},
  "losning": [
   "Phishing = Ett falskt mejl från \"banken\" skickas till tusentals personer",
   "Spear phishing = Ett falskt mejl skrivet just till dig, med ditt namn och din chefs namn",
   "Whaling = Ett riktat falskt mejl till företagets VD eller ekonomichef",
   "Vishing = Någon ringer och låtsas vara IT-support som behöver ditt lösenord",
   "Smishing = Ett SMS om ett \"paket som väntar\" med en länk",
   "Tailgating = Någon går tätt bakom dig in genom passerdörren utan eget kort",
   "Shoulder surfing = Någon tittar över axeln när du skriver in din PIN-kod"
  ],
  "forklaring": "Brute force är en teknisk attack som provar lösenord efter lösenord. Den lurar ingen människa, därför är den inte social engineering. V = Voice (röst), S = SMS. Whaling siktar på \"den stora fisken\".",
  "minnesregel": "Phishing = till många. Spear = till dig. Whaling = till VD:n. Vishing = Voice. Smishing = SMS. Tailgating = följer efter. Shoulder surfing = tittar över axeln."
 },
 {
  "id": "C2.2-02",
  "core": 2,
  "doman": 2,
  "typ": "flerval",
  "fraga": "På ett kafé finns två trådlösa nät: \"Kafe_WiFi\" och \"Kafe_WiFi Free\". Det andra har satts upp av en angripare för att läsa trafiken från dem som ansluter. Vad kallas attacken?",
  "alternativ": {
   "A": "SQL-injektion",
   "B": "DDoS",
   "C": "Evil twin",
   "D": "Brute force"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. SQL-injektion är en attack mot databaser via formulär på webbsidor.",
   "B": "Fel. DDoS översvämmar en tjänst med trafik från många datorer för att få den att gå ner.",
   "C": "Rätt! En evil twin är en falsk accesspunkt som ser ut som den riktiga. Den som ansluter skickar sin trafik genom angriparen. Använd VPN på öppna nät.",
   "D": "Fel. Brute force provar lösenord efter lösenord."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Evil twin = en falsk tvilling till ett riktigt Wi-Fi-namn."
 },
 {
  "id": "C2.2-03",
  "core": 2,
  "doman": 2,
  "typ": "para",
  "fraga": "Para ihop den skadliga koden (malware) med beskrivningen.",
  "alternativ": {
   "A": "Krypterar filerna och kräver betalning för att låsa upp dem",
   "B": "Använder datorns kraft för att bryta kryptovaluta åt någon annan",
   "C": "Firewall",
   "D": "Gömmer sig djupt i operativsystemet och är svår att upptäcka och ta bort",
   "E": "Ser ut som ett nyttigt program men innehåller skadlig kod",
   "F": "Övervakar vad du gör och skickar informationen vidare i hemlighet",
   "G": "Fäster sig vid filer och sprider sig när filen körs",
   "H": "Spelar in allt du skriver på tangentbordet"
  },
  "poster": [
   "Ransomware",
   "Trojan",
   "Rootkit",
   "Keylogger",
   "Spyware",
   "Cryptominer",
   "Virus"
  ],
  "ratt": "AEDHFBG",
  "forklaringar": {},
  "losning": [
   "Ransomware = Krypterar filerna och kräver betalning för att låsa upp dem",
   "Trojan = Ser ut som ett nyttigt program men innehåller skadlig kod",
   "Rootkit = Gömmer sig djupt i operativsystemet och är svår att upptäcka och ta bort",
   "Keylogger = Spelar in allt du skriver på tangentbordet",
   "Spyware = Övervakar vad du gör och skickar informationen vidare i hemlighet",
   "Cryptominer = Använder datorns kraft för att bryta kryptovaluta åt någon annan",
   "Virus = Fäster sig vid filer och sprider sig när filen körs"
  ],
  "forklaring": "En brandvägg (firewall) är ett skydd, inte skadlig kod. Ett bootsektorvirus (boot sector virus) smittar startdelen av disken och startar innan operativsystemet. Rootkits kan kräva att datorn installeras om helt, eftersom man aldrig kan lita på att allt är borta.",
  "minnesregel": "Ransomware = lösensumma. Trojan = trähästen. Rootkit = gömmer sig i roten. Keylogger = tangenterna. Spyware = spionen. Cryptominer = gräver krypto. Virus = åker med en fil."
 },
 {
  "id": "C2.2-04",
  "core": 2,
  "doman": 2,
  "typ": "flerval",
  "fraga": "Vilken kombination är verklig flerfaktorsautentisering (MFA)?",
  "alternativ": {
   "A": "Lösenord och en säkerhetsfråga (\"ditt första husdjur?\")",
   "B": "Lösenord och en PIN-kod",
   "C": "Lösenord och en kod från en autentiseringsapp i mobilen",
   "D": "Två olika lösenord"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Båda är något du VET.",
   "B": "Fel. Båda är något du VET. Två saker av samma typ är inte MFA.",
   "C": "Rätt! Lösenordet är något du VET. Mobilen med appen är något du HAR. Två olika typer = MFA.",
   "D": "Fel. Två saker av samma typ, inte MFA."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "MFA = två OLIKA av: Know (vet), Have (har), Are (är). Två saker du vet räknas inte."
 },
 {
  "id": "C2.2-05",
  "core": 2,
  "doman": 2,
  "typ": "flerval",
  "fraga": "Du ställer in Wi-Fi hos en kund. Vilken säkerhetsinställning är bäst?",
  "alternativ": {
   "A": "WPA med TKIP",
   "B": "WPA3 (eller WPA2 med AES om någon enhet inte klarar WPA3)",
   "C": "WEP",
   "D": "Öppet nät med dolt nätverksnamn (hidden SSID)"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. TKIP är föråldrat och har kända svagheter.",
   "B": "Rätt! WPA3 är den nyaste och säkraste. WPA2 med AES är okej som reserv.",
   "C": "Fel. WEP är gammalt och kan knäckas på några minuter. Använd det aldrig.",
   "D": "Fel. Ett dolt namn syns ändå för den som letar, och utan kryptering kan alla läsa trafiken."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Gammalt till nytt: WEP < WPA (TKIP) < WPA2 (AES) < WPA3."
 },
 {
  "id": "C2.2-06",
  "core": 2,
  "doman": 2,
  "typ": "flerval",
  "fraga": "Ett företag vill att de anställda loggar in på Wi-Fi med sitt eget användarkonto, i stället för att alla delar samma lösenord. Vad behövs?",
  "alternativ": {
   "A": "MAC-filtrering",
   "B": "WPA2- eller WPA3-Enterprise med en RADIUS-server",
   "C": "WPA2-Personal med ett långt lösenord",
   "D": "Dölja nätverksnamnet (SSID)"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. MAC-adresser kan förfalskas, och det ger ingen inloggning med användarkonto.",
   "B": "Rätt! Enterprise-läget skickar inloggningen vidare till en RADIUS-server som kontrollerar kontot, ofta mot Active Directory. Slutar någon kan man stänga bara deras konto.",
   "C": "Fel. Personal (PSK) betyder att alla delar samma lösenord. Det är precis det de vill bort från.",
   "D": "Fel. Ett dolt namn ger ingen inloggning och lurar ingen som letar."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "RADIUS = inloggning till nätverk. TACACS+ = inloggning till nätverksutrustning (Cisco). Kerberos = inloggning i en Windows-domän."
 },
 {
  "id": "C2.2-07",
  "core": 2,
  "doman": 2,
  "typ": "flerval",
  "fraga": "En mapp delas ut på nätverket. Delningsbehörigheten (share) är \"Everyone: Read\". NTFS-behörigheten är \"Hannes: Full Control\". Vad får Hannes göra när han öppnar mappen via nätverket?",
  "alternativ": {
   "A": "Ändra men inte radera",
   "B": "Ingenting",
   "C": "Bara läsa",
   "D": "Allt (Full Control)"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Ingen av reglerna ger en sådan behörighet. (Modify låter dig ändra OCH radera.) Delningen ger bara Read.",
   "B": "Fel. Både delningen och NTFS ger honom åtminstone läsrätt.",
   "C": "Rätt! Över nätverket gäller båda behörigheterna, och den STRÄNGASTE vinner. Read är strängare än Full Control.",
   "D": "Fel. Det gäller bara när Hannes sitter vid datorn och öppnar mappen lokalt. Då används bara NTFS."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Via nätverket: delning + NTFS, den strängaste vinner. Lokalt: bara NTFS."
 },
 {
  "id": "C2.2-08",
  "core": 2,
  "doman": 2,
  "typ": "flerval",
  "fraga": "En fil FLYTTAS till en annan mapp på SAMMA NTFS-disk. Vad händer med filens behörigheter?",
  "alternativ": {
   "A": "Den förlorar alla behörigheter",
   "B": "Den ärver behörigheterna från den nya mappen",
   "C": "Alla får Full Control",
   "D": "Den behåller sina gamla behörigheter"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. En fil på NTFS har alltid behörigheter.",
   "B": "Fel. Det händer när du KOPIERAR, eller flyttar till en ANNAN disk.",
   "C": "Fel. Det skulle vara en stor säkerhetsrisk, och händer inte.",
   "D": "Rätt! När man flyttar inom samma disk ändras bara var filen står i diskens innehållsförteckning (MFT). Behörigheterna följer med."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Bara \"flytta inom samma disk\" behåller. Allt annat (kopiera, eller flytta till annan disk) ärver från den nya mappen."
 },
 {
  "id": "C2.2-09",
  "core": 2,
  "doman": 2,
  "typ": "flerval",
  "fraga": "En kund vill kryptera ett USB-minne som han bär med sig. Han har Windows 11 Pro. Vad använder du?",
  "alternativ": {
   "A": "FileVault",
   "B": "EFS (Encrypting File System)",
   "C": "BitLocker To Go",
   "D": "NTFS-behörigheter"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. FileVault är macOS diskkryptering.",
   "B": "Fel. EFS krypterar enstaka filer och mappar på NTFS, kopplat till användarkontot. Det passar inte ett USB-minne som ska användas på flera datorer.",
   "C": "Rätt! BitLocker To Go är BitLocker för flyttbara enheter. Minnet låses med lösenord och kan läsas på andra Windows-datorer om man har lösenordet.",
   "D": "Fel. Behörigheter är inte kryptering. Den som stoppar minnet i sin egen dator kan ofta komma runt dem."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "BitLocker To Go = BitLocker för det du tar med dig (USB). Pro behövs för att kryptera."
 },
 {
  "id": "C2.2-10",
  "core": 2,
  "doman": 2,
  "typ": "flerval",
  "fraga": "En användare vill ha administratörsrättigheter för att installera ett program, en enda gång. Vad är rätt enligt principen om minsta behörighet (least privilege)?",
  "alternativ": {
   "A": "Stänger av UAC på datorn",
   "B": "Gör användaren till administratör permanent",
   "C": "Ger användaren admin-lösenordet",
   "D": "Användaren behåller sitt vanliga konto. IT installerar programmet, eller skriver in admin-uppgifterna när UAC frågar"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Då tappar datorn ett viktigt skydd.",
   "B": "Fel. Då kan skadlig kod som användaren råkar köra också göra allt.",
   "C": "Fel. Delade admin-lösenord sprids och går inte att spåra.",
   "D": "Rätt! Användaren får bara de rättigheter som behövs för jobbet. UAC (User Account Control) gör att man kan höja rättigheterna för ett tillfälle utan att vara admin hela tiden."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Least privilege = bara de rättigheter du behöver, bara när du behöver dem."
 },
 {
  "id": "C2.2-11",
  "core": 2,
  "doman": 2,
  "typ": "flerval",
  "fraga": "Gamla hårddiskar med patientdata ska skickas till ett återvinningsföretag. Vad är rätt?",
  "alternativ": {
   "A": "Snabbformatera diskarna",
   "B": "Ta bort partitionerna",
   "C": "Radera filerna och tömma papperskorgen",
   "D": "Förstör diskarna fysiskt (till exempel strimla eller borra) eller radera dem med godkänd metod, och begär ett intyg om destruktion (certificate of destruction)"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. En snabbformatering tar bara bort innehållsförteckningen. Datan går att återskapa med gratisprogram.",
   "B": "Fel. Partitionerna går att återskapa, och datan ligger kvar.",
   "C": "Fel. Samma sak: datan ligger kvar tills den skrivs över.",
   "D": "Rätt! Känslig data måste gå att bevisa att den är förstörd. Intyget är beviset när någon utomstående gör jobbet."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Gamla diskar med känslig data: förstör eller radera rätt, och få ett certificate of destruction."
 },
 {
  "id": "C2.2-12",
  "core": 2,
  "doman": 2,
  "typ": "flerval",
  "fraga": "Fungerar avmagnetisering (degaussing) för att förstöra data på en SSD?",
  "alternativ": {
   "A": "Bara om disken är krypterad",
   "B": "Nej. En SSD lagrar data i flashminne, inte magnetiskt. Använd säker radering från tillverkaren (secure erase) eller fysisk förstörelse",
   "C": "Bara på NVMe-diskar",
   "D": "Ja, det fungerar på alla diskar"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. Kryptering ändrar inte att SSD inte är magnetisk.",
   "B": "Rätt! Degaussing förstör magnetiska medier som hårddiskar och band. En SSD påverkas inte.",
   "C": "Fel. NVMe är också flashminne och påverkas inte heller.",
   "D": "Fel. Bara magnetiska medier påverkas."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Degauss = magnet. En SSD har ingen magnetisk data, så det funkar inte. SSD = secure erase eller fysisk förstörelse."
 },
 {
  "id": "C2.2-13",
  "core": 2,
  "doman": 2,
  "typ": "valj2",
  "fraga": "Du sätter upp en ny router hos en kund. Vilka TVÅ saker gör du först för säkerhetens skull? (Välj två)",
  "alternativ": {
   "A": "Slår på WPS",
   "B": "Slår på UPnP",
   "C": "Byter routerns standardlösenord för admin",
   "D": "Uppdaterar routerns firmware"
  },
  "poster": [],
  "ratt": "CD",
  "forklaringar": {
   "A": "Fel. WPS (knappen för att ansluta) har kända svagheter. Det är säkrare avstängt.",
   "B": "Fel. UPnP låter program och enheter öppna portar i routern själva. Det är bekvämt men en risk. Låt det vara avstängt om det inte behövs.",
   "C": "Rätt! Standardlösenorden står i manualer på nätet. Det är det första en angripare provar.",
   "D": "Rätt! Gammal firmware kan ha kända säkerhetshål."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Ny router: byt default-lösenordet och uppdatera firmware. Default är det första en angripare provar."
 },
 {
  "id": "C2.2-14",
  "core": 2,
  "doman": 2,
  "typ": "flerval",
  "fraga": "Hannes vill köra en spelserver hemma som vänner ska nå på port 25565. Vad är säkrast?",
  "alternativ": {
   "A": "Ge servern en fast adress (DHCP-reservation) och vidarebefordra bara port 25565 till den (port forwarding)",
   "B": "Stänga av brandväggen i routern",
   "C": "Slå på UPnP för allt",
   "D": "Lägga datorn i DMZ (screened subnet) i routern"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! Då öppnas bara den port som behövs, till bara den datorn.",
   "B": "Fel. Då öppnas allt för alla datorer i hemmet.",
   "C": "Fel. Då kan vilket program som helst öppna portar, även skadlig kod.",
   "D": "Fel. En DMZ i hemmaroutrar öppnar ALLA portar mot den datorn. Det är mycket mer än som behövs."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Öppna bara EN port, till EN fast adress. Undvik DMZ, den öppnar alla portar."
 },
 {
  "id": "C2.2-15",
  "core": 2,
  "doman": 2,
  "typ": "para",
  "fraga": "Para ihop attacken med beskrivningen.",
  "alternativ": {
   "A": "Kod skrivs in i ett formulärfält för att lura databasen bakom en webbsida",
   "B": "Lösenord provas från en lista med vanliga ord",
   "C": "Skadligt skript läggs in på en webbsida och körs i andra besökares webbläsare",
   "D": "En sårbarhet som utnyttjas innan tillverkaren har hunnit släppa en fix",
   "E": "Tusentals smittade datorer översvämmar en server med trafik",
   "F": "Angriparen sitter mellan offret och servern och kan läsa eller ändra trafiken",
   "G": "Tailgating",
   "H": "Angriparen förfalskar en avsändare, till exempel en IP-adress eller ett mejl"
  },
  "poster": [
   "Zero-day",
   "On-path (tidigare man-in-the-middle)",
   "DDoS",
   "Spoofing",
   "SQL-injektion",
   "XSS (cross-site scripting)",
   "Dictionary attack"
  ],
  "ratt": "DFEHACB",
  "forklaringar": {},
  "losning": [
   "Zero-day = En sårbarhet som utnyttjas innan tillverkaren har hunnit släppa en fix",
   "On-path (tidigare man-in-the-middle) = Angriparen sitter mellan offret och servern och kan läsa eller ändra trafiken",
   "DDoS = Tusentals smittade datorer översvämmar en server med trafik",
   "Spoofing = Angriparen förfalskar en avsändare, till exempel en IP-adress eller ett mejl",
   "SQL-injektion = Kod skrivs in i ett formulärfält för att lura databasen bakom en webbsida",
   "XSS (cross-site scripting) = Skadligt skript läggs in på en webbsida och körs i andra besökares webbläsare",
   "Dictionary attack = Lösenord provas från en lista med vanliga ord"
  ],
  "forklaring": "Tailgating är fysisk social engineering, att följa med någon in genom en dörr. Därför blev den över. Skillnad SQL-injektion och XSS: SQL-injektion attackerar servern och databasen, XSS attackerar de andra besökarna.",
  "minnesregel": "Zero-day = noll dagar att laga. On-path = mellanhand. DDoS = många mot en. Spoofing = falsk avsändare. SQL injection = databasen. XSS = andra besökares webbläsare. Dictionary = ordlista."
 },
 {
  "id": "C2.2-16",
  "core": 2,
  "doman": 2,
  "typ": "valj2",
  "fraga": "En anställds jobbmobil med kunddata har blivit stulen. Vilka TVÅ saker gör du direkt? (Välj två)",
  "alternativ": {
   "A": "Fjärrraderar telefonen (remote wipe) via MDM",
   "B": "Ringer telefonen tills tjuven svarar",
   "C": "Byter lösenord på användarens konton och loggar ut alla sessioner",
   "D": "Väntar några dagar för att se om den dyker upp"
  },
  "poster": [],
  "ratt": "AC",
  "forklaringar": {
   "A": "Rätt! Då blir datan oläslig för tjuven. Därför ska jobbmobiler vara registrerade i MDM innan något händer.",
   "B": "Fel. Det skyddar inte datan och kan vara farligt.",
   "C": "Rätt! Tjuven kan annars komma åt mejl och tjänster som redan är inloggade.",
   "D": "Fel. Varje timme ger tjuven mer tid att komma åt datan."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Stulen mobil: Wipe the phone, change the password. Radera enheten och stäng dörren till kontona."
 },
 {
  "id": "C2.2-17",
  "core": 2,
  "doman": 2,
  "typ": "para",
  "fraga": "Para ihop den fysiska säkerheten med beskrivningen.",
  "alternativ": {
   "A": "Två dörrar där bara en kan vara öppen åt gången, stoppar tailgating",
   "B": "Man blippar ett kort för att få komma in",
   "C": "Spelar in vem som går in och ut",
   "D": "Brandvägg",
   "E": "Låser upp med fingeravtryck eller ansikte",
   "F": "Korta tjocka stolpar som stoppar bilar från att köra in i byggnaden"
  },
  "poster": [
   "Sluss (access control vestibule)",
   "Pollare (bollards)",
   "Kortläsare (badge reader)",
   "Kameraövervakning (video surveillance)",
   "Biometriskt lås"
  ],
  "ratt": "AFBCE",
  "forklaringar": {},
  "losning": [
   "Sluss (access control vestibule) = Två dörrar där bara en kan vara öppen åt gången, stoppar tailgating",
   "Pollare (bollards) = Korta tjocka stolpar som stoppar bilar från att köra in i byggnaden",
   "Kortläsare (badge reader) = Man blippar ett kort för att få komma in",
   "Kameraövervakning (video surveillance) = Spelar in vem som går in och ut",
   "Biometriskt lås = Låser upp med fingeravtryck eller ansikte"
  ],
  "forklaring": "Brandväggen är ett logiskt (tekniskt) skydd i nätverket, inte ett fysiskt. Slussen hette tidigare \"mantrap\" och kan dyka upp under det namnet i äldre material.",
  "minnesregel": "Vestibule = sluss mot tailgating. Bollards = mot bilar. Badge = blipp. Kamera = spelar in. Biometri = din kropp."
 },
 {
  "id": "C2.2-18",
  "core": 2,
  "doman": 2,
  "typ": "valj2",
  "fraga": "Vilka TVÅ inställningar gör en arbetsdator säkrare? (Välj två)",
  "alternativ": {
   "A": "Lösenordet står på en lapp under tangentbordet",
   "B": "AutoRun och AutoPlay är påslaget för USB-minnen",
   "C": "Gästkontot är avstängt och standardkontot för admin är inaktiverat eller omdöpt",
   "D": "Skärmen låses automatiskt efter några minuter utan aktivitet"
  },
  "poster": [],
  "ratt": "CD",
  "forklaringar": {
   "A": "Fel. Det är det första en inbrottstjuv eller kollega tittar efter.",
   "B": "Fel. Det är tvärtom. Skadlig kod kan starta av sig själv när ett USB-minne sätts i. Det ska vara AVSTÄNGT.",
   "C": "Rätt! Kända konton är de första som angripare provar.",
   "D": "Rätt! Lämnar någon datorn olåst kan vem som helst använda den. Vana: Win+L när du går ifrån."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Härda datorn: guest off, admin omdöpt eller avstängd, skärmlås på."
 },
 {
  "id": "C2.2-19",
  "core": 2,
  "doman": 2,
  "typ": "flerval",
  "fraga": "Webbläsaren varnar att certifikatet är ogiltigt när användaren går in på bankens webbplats. Vad ska användaren göra?",
  "alternativ": {
   "A": "Rensa cookies och fortsätta",
   "B": "Stänga av antivirusprogrammet",
   "C": "Inte fortsätta. Kontrollera adressen noga, och kolla att datorns datum och tid stämmer",
   "D": "Klicka \"fortsätt ändå\" eftersom det är bankens sida"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Cookies har inget med certifikatet att göra.",
   "B": "Fel. Det tar bort ett skydd och löser inte certifikatsproblemet.",
   "C": "Rätt! Ett ogiltigt certifikat kan betyda en falsk sida eller en on-path-attack. Men fel datum på datorn kan också få giltiga certifikat att se ogiltiga ut.",
   "D": "Fel. Det är precis vad en angripare vill att du ska göra."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Certifikatvarning = stopp. Kolla adressen och klockan. Klicka aldrig förbi varningen på en bank."
 },
 {
  "id": "C2.2-20",
  "core": 2,
  "doman": 2,
  "typ": "flerval",
  "fraga": "Vad betyder nolltillit (zero trust)?",
  "alternativ": {
   "A": "Att man inte använder lösenord alls",
   "B": "Ingen användare eller enhet litas på automatiskt, inte ens inne i företagets nät. Allt verifieras varje gång",
   "C": "Att man inte behöver någon brandvägg",
   "D": "Att bara administratörer får logga in"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. Zero trust handlar om att alltid kontrollera, inte om att ta bort lösenord.",
   "B": "Rätt! Det gamla tänkandet var \"innanför brandväggen är allt säkert\". Zero trust kontrollerar identitet, enhet och behörighet vid varje åtkomst.",
   "C": "Fel. Brandväggar används fortfarande. Zero trust kompletterar dem.",
   "D": "Fel. Alla får logga in, men alla kontrolleras."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Zero trust = never trust, always verify."
 },
 {
  "id": "C2.2-21",
  "core": 2,
  "doman": 2,
  "typ": "flerval",
  "fraga": "Du laddar ner en Ubuntu-ISO. Webbplatsen visar en SHA-256-summa (hash) för filen. Varför ska du jämföra den med filen du fått?",
  "alternativ": {
   "A": "För att kryptera filen",
   "B": "För att kontrollera att filen inte har ändrats eller blivit skadad på vägen (integritet)",
   "C": "För att aktivera licensen",
   "D": "För att nedladdningen ska gå fortare"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. En hash krypterar inte. Den är ett fingeravtryck av filen.",
   "B": "Rätt! Ändras en enda bit i filen blir hashen helt annorlunda. Matchar den vet du att du har exakt rätt fil.",
   "C": "Fel. Ubuntu är gratis. Hashen har inget med licenser att göra.",
   "D": "Fel. En hash påverkar inte hastigheten."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "I Windows: Get-FileHash fil.iso i PowerShell. I Linux: sha256sum fil.iso."
 },
 {
  "id": "C2.2-22",
  "core": 2,
  "doman": 2,
  "typ": "para",
  "fraga": "Para ihop Windows inloggningsmetod med beskrivningen.",
  "alternativ": {
   "A": "Till exempel en passkey eller säkerhetsnyckel i stället för lösenord",
   "B": "Inloggning med kameran (något du ÄR)",
   "C": "En kod som bara fungerar på just den här datorn",
   "D": "En inloggning ger tillgång till många tjänster"
  },
  "poster": [
   "Windows Hello PIN",
   "Ansiktsigenkänning",
   "SSO (Single Sign-On)",
   "Lösenordsfri inloggning (passwordless)"
  ],
  "ratt": "CBDA",
  "forklaringar": {},
  "losning": [
   "Windows Hello PIN = En kod som bara fungerar på just den här datorn",
   "Ansiktsigenkänning = Inloggning med kameran (något du ÄR)",
   "SSO (Single Sign-On) = En inloggning ger tillgång till många tjänster",
   "Lösenordsfri inloggning (passwordless) = Till exempel en passkey eller säkerhetsnyckel i stället för lösenord"
  ],
  "forklaring": "En Windows Hello-PIN är säkrare än det låter: den är knuten till datorn (och dess TPM), så den som kommer över PIN-koden kan inte använda den från en annan dator.",
  "minnesregel": "Hello PIN = bara den här datorn (TPM). SSO = Sign in once, use many. Passwordless = passkey eller säkerhetsnyckel."
 },
 {
  "id": "C2.2-23",
  "core": 2,
  "doman": 2,
  "typ": "valj2",
  "fraga": "Vilka TVÅ saker gör webbläsaren säkrare? (Välj två)",
  "alternativ": {
   "A": "Bara installera tillägg (extensions) från betrodda källor, och ta bort de som inte används",
   "B": "Stänga av popup-blockeraren",
   "C": "Alltid klicka \"Tillåt\" när en sajt vill skicka notiser",
   "D": "Använda en lösenordshanterare (password manager) med unika lösenord för varje sajt"
  },
  "poster": [],
  "ratt": "AD",
  "forklaringar": {
   "A": "Rätt! Tillägg kan läsa allt på sidorna du besöker. Ett skumt tillägg är som en keylogger.",
   "B": "Fel. Popup-blockeraren skyddar mot skräp och lurendrejeri.",
   "C": "Fel. Notiser används ofta för att visa falska varningar och reklam.",
   "D": "Rätt! Läcker ett lösenord från en sajt kan det då inte användas på andra."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Säkrare webbläsare: få extensions från betrodda källor + en password manager med unika lösenord."
 },
 {
  "id": "C2.2-24",
  "core": 2,
  "doman": 2,
  "typ": "flerval",
  "fraga": "En anställd har en egen privat telefon och vill läsa jobbmejlen på den. Vad kallas det, och vad är en vanlig lösning?",
  "alternativ": {
   "A": "BYOD (Bring Your Own Device). Företaget kräver ofta MDM eller MAM, så att jobbdatan hålls separat och kan raderas utan att röra privata saker",
   "B": "Evil twin",
   "C": "Zero-day",
   "D": "Tailgating"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! Med en separat arbetsprofil eller MAM kan IT skydda jobbdatan utan att styra hela den privata telefonen.",
   "B": "Fel. Evil twin är en falsk accesspunkt.",
   "C": "Fel. Zero-day är en sårbarhet utan fix. Det har inget med privata telefoner att göra.",
   "D": "Fel. Tailgating är att följa med någon in genom en dörr."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "BYOD = Bring Your Own Device. MAM skyddar jobbapparna, MDM styr hela enheten."
 },
 {
  "id": "C2.3-01",
  "core": 2,
  "doman": 3,
  "typ": "ordning",
  "fraga": "CompTIA:s sju steg för att ta bort skadlig kod (malware removal). Sätt dem i rätt ordning.",
  "alternativ": {
   "A": "Undersök och bekräfta symptomen (investigate and verify malware symptoms)",
   "B": "Slå på Systemåterställning igen och skapa en ny återställningspunkt (enable System Restore and create a restore point)",
   "C": "Stäng av Systemåterställning i Windows (disable System Restore)",
   "D": "Sanera: uppdatera antivirus, skanna och ta bort, gärna i felsäkert läge eller WinPE (remediate)",
   "E": "Utbilda användaren (educate the end user)",
   "F": "Sätt datorn i karantän: koppla bort den från nätverket (quarantine infected systems)",
   "G": "Schemalägg skanningar och kör uppdateringar (schedule scans and run updates)"
  },
  "poster": [],
  "ratt": "AFCDGBE",
  "forklaringar": {},
  "losning": [
   "Undersök och bekräfta symptomen (investigate and verify malware symptoms)",
   "Sätt datorn i karantän: koppla bort den från nätverket (quarantine infected systems)",
   "Stäng av Systemåterställning i Windows (disable System Restore)",
   "Sanera: uppdatera antivirus, skanna och ta bort, gärna i felsäkert läge eller WinPE (remediate)",
   "Schemalägg skanningar och kör uppdateringar (schedule scans and run updates)",
   "Slå på Systemåterställning igen och skapa en ny återställningspunkt (enable System Restore and create a restore point)",
   "Utbilda användaren (educate the end user)"
  ],
  "forklaring": "Karantänen kommer tidigt så att smittan inte sprids till andra datorer på nätet. Systemåterställning stängs av för att gamla återställningspunkter kan innehålla smittan. Det sista steget är viktigt: om användaren inte förstår hur det hände händer det igen.",
  "minnesregel": "In Quiet Dark Rooms, Spiders Eat Eggs: Investigate, Quarantine, Disable restore, Remediate, Schedule, Enable restore, Educate."
 },
 {
  "id": "C2.3-02",
  "core": 2,
  "doman": 3,
  "typ": "flerval",
  "fraga": "Varför stänger man av Systemåterställning (System Restore) innan man tar bort skadlig kod?",
  "alternativ": {
   "A": "Gamla återställningspunkter kan innehålla den skadliga koden. Annars kan datorn smittas igen om någon återställer till en sådan punkt",
   "B": "För att skanningen ska gå fortare",
   "C": "För att spara diskutrymme",
   "D": "För att felsäkert läge kräver det"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! Därför slås den på igen först när datorn är ren, och då skapas en ny, ren punkt.",
   "B": "Fel. Hastigheten är inte skälet.",
   "C": "Fel. Det sparar utrymme, men det är inte därför man gör det.",
   "D": "Fel. Felsäkert läge fungerar oavsett om Systemåterställning är på."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Disable restore innan du rensar, annars kan smittan bo kvar i en gammal återställningspunkt. Det är steg 3 i In Quiet Dark Rooms, Spiders Eat Eggs."
 },
 {
  "id": "C2.3-03",
  "core": 2,
  "doman": 3,
  "typ": "flerval",
  "fraga": "Efter en uppdatering av grafikdrivrutinen får datorn blåskärm (BSOD) direkt när Windows startar. Vad gör du?",
  "alternativ": {
   "A": "Byter RAM-minnet",
   "B": "Formaterar disken",
   "C": "Installerar om Windows direkt",
   "D": "Startar i felsäkert läge (Safe Mode) och rullar tillbaka drivrutinen i Enhetshanteraren (Roll Back Driver)"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Felet kom precis efter drivrutinsuppdateringen. Börja med det som ändrades.",
   "B": "Fel. Då försvinner all data, och felet var bara en drivrutin.",
   "C": "Fel. Det är drastiskt och tar bort mycket. Prova enklare lösningar först.",
   "D": "Rätt! Felsäkert läge startar med bara grunddrivrutiner, så du kommer in. Felet kom efter drivrutinsbytet, så det är det du ångrar."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Felsäkert läge = kom in. Roll Back Driver = ångra."
 },
 {
  "id": "C2.3-04",
  "core": 2,
  "doman": 3,
  "typ": "flerval",
  "fraga": "Windows beter sig konstigt: inbyggda program kraschar och vissa systemfunktioner saknas. Du misstänker skadade systemfiler. Vad kör du?",
  "alternativ": {
   "A": "defrag C:",
   "B": "ipconfig /flushdns",
   "C": "sfc /scannow i en kommandotolk som administratör",
   "D": "format C:"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Defragmentering flyttar om data på hårddiskar. Den lagar inga filer, och ska inte köras på SSD.",
   "B": "Fel. Det tömmer DNS-cachen. Det har inget med systemfiler att göra.",
   "C": "Rätt! System File Checker jämför systemfilerna med rätt versioner och ersätter skadade. Hjälper det inte kan DISM /Online /Cleanup-Image /RestoreHealth laga källan som sfc använder.",
   "D": "Fel. Det raderar hela disken."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "sfc = System File Checker. Kör som admin: sfc /scannow."
 },
 {
  "id": "C2.3-05",
  "core": 2,
  "doman": 3,
  "typ": "flerval",
  "fraga": "En användares inloggning tar fem minuter. Andra användare på samma dator loggar in snabbt. Vad är troligast?",
  "alternativ": {
   "A": "Windows måste installeras om",
   "B": "DNS-servern är fel",
   "C": "Användarens profil är skadad eller väldigt stor. Bygg om profilen (rebuild the user profile) efter att ha sparat undan filerna",
   "D": "SSD:n håller på att gå sönder"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Datorn fungerar för andra. Det vore att skjuta mygg med kanon.",
   "B": "Fel. Ett DNS-fel hade drabbat alla som loggar in, inte bara en.",
   "C": "Rätt! Eftersom bara EN användare har problemet sitter det i den användarens profil, inte i datorn.",
   "D": "Fel. Då hade alla användare märkt det."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Ett problem för en användare = användarens profil. Ett problem för alla = datorn."
 },
 {
  "id": "C2.3-06",
  "core": 2,
  "doman": 3,
  "typ": "flerval",
  "fraga": "Ingenting skrivs ut. Skrivarkön är full av dokument som inte rör sig, och omstart av skrivaren hjälper inte. Vad gör du på datorn eller utskriftsservern?",
  "alternativ": {
   "A": "Installerar om Windows",
   "B": "Kör sfc /scannow först",
   "C": "Startar om tjänsten Print Spooler (Utskriftshanteraren) i services.msc, och rensar kön om det behövs",
   "D": "Byter ut skrivaren"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. En hängd tjänst kräver inte en ominstallation.",
   "B": "Fel. Det kan hjälpa om systemfilerna är skadade, men det är inte första steget för en hängd utskriftskö.",
   "C": "Rätt! Spooler-tjänsten håller kön. Hänger den sig fastnar allt. En omstart av tjänsten löser det oftast.",
   "D": "Fel. Skrivaren är inte problemet om kön på datorn har fastnat."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Kön står still = starta om Print Spooler (services.msc)."
 },
 {
  "id": "C2.3-07",
  "core": 2,
  "doman": 3,
  "typ": "flerval",
  "fraga": "En dators klocka glider några minuter fel varje vecka. Nu börjar inloggningen mot domänen krångla. Vad gör du?",
  "alternativ": {
   "A": "Uppdaterar webbläsaren",
   "B": "Byter nätverkskort",
   "C": "Byter DNS-server",
   "D": "Synkroniserar tiden mot tidsservern (NTP, till exempel w32tm /resync) och kontrollerar CMOS-batteriet"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Webbläsaren har inget med domäninloggningen att göra.",
   "B": "Fel. Nätverkskortet driver inte klockan.",
   "C": "Fel. DNS påverkar inte klockan.",
   "D": "Rätt! Kerberos, som sköter inloggningen i en domän, kräver att klockan stämmer på några minuter när (oftast 5). Fel tid ger också certifikatfel."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Kerberos tål bara 5 minuters fel tid. Klockan glider = synka NTP (w32tm /resync) och kolla CMOS-batteriet."
 },
 {
  "id": "C2.3-08",
  "core": 2,
  "doman": 3,
  "typ": "flerval",
  "fraga": "Webbläsaren skickar hela tiden användaren till en konstig sökmotor och visar popup-fönster, även på seriösa sidor. Vad är troligast och vad gör du?",
  "alternativ": {
   "A": "För lite RAM",
   "B": "Skadlig kod eller ett skumt tillägg (browser hijacker). Ta bort okända tillägg, skanna med antivirus och återställ webbläsarens inställningar",
   "C": "Trasig nätverkskabel",
   "D": "Fel skärmupplösning"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. För lite RAM gör datorn seg, men skickar dig inte till andra sidor.",
   "B": "Rätt! Omdirigeringar och popups är klassiska tecken. Kolla också DNS-inställningen och hosts-filen, som skadlig kod kan ändra.",
   "C": "Fel. Med trasig kabel hade inga sidor fungerat alls.",
   "D": "Fel. Upplösningen påverkar inte vilken sida som öppnas."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Ny sökmotor och popups = browser hijacker. Tillägg bort, skanna, återställ webbläsaren."
 },
 {
  "id": "C2.3-09",
  "core": 2,
  "doman": 3,
  "typ": "flerval",
  "fraga": "Ett fönster täcker skärmen: \"VARNING! Din dator har 37 virus. Ring Microsoft support på 08-123 45 67 NU!\" Vad gör du?",
  "alternativ": {
   "A": "Ringer inte. Stänger webbläsaren (via Aktivitetshanteraren om det behövs) och skannar med det riktiga antivirusprogrammet",
   "B": "Ringer numret för att få hjälp",
   "C": "Betalar för programmet som fönstret föreslår",
   "D": "Startar om datorn och glömmer det"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! Det är skrämselprogram (scareware) eller en falsk varning. Microsoft ringer aldrig upp och visar aldrig telefonnummer i varningar.",
   "B": "Fel. Bedragarna vill få fjärråtkomst till datorn eller betalning.",
   "C": "Fel. Det är bedrägeriet. Pengarna är borta och datorn kanske får mer skadlig kod.",
   "D": "Fel. En omstart stänger fönstret, men kolla med en skanning ändå att inget har installerats."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Microsoft ber dig aldrig ringa via en popup. Telefonnummer på skärmen = tech support scam."
 },
 {
  "id": "C2.3-10",
  "core": 2,
  "doman": 3,
  "typ": "flerval",
  "fraga": "En app i telefonen kraschar direkt när den öppnas. Alla andra appar fungerar. Vad gör du SIST, om inget annat har hjälpt?",
  "alternativ": {
   "A": "Rensar appens cache",
   "B": "Fabriksåterställer telefonen (factory reset)",
   "C": "Tvångsstänger appen och öppnar den igen (force stop)",
   "D": "Startar om telefonen"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. Det är ett tidigt steg och tar inte bort några viktiga data.",
   "B": "Rätt! Det raderar allt i telefonen. Därför kommer det sist, efter backup. Börja med det minst ingripande.",
   "C": "Fel. Det är bland det första man provar, enkelt och ofarligt.",
   "D": "Fel. En omstart är också ett tidigt och enkelt steg."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Från minst till mest ingripande: tvångsstäng, starta om, rensa cache, uppdatera, installera om appen, och sist fabriksåterställning."
 },
 {
  "id": "C2.3-11",
  "core": 2,
  "doman": 3,
  "typ": "flerval",
  "fraga": "En telefon blir varm, batteriet tar slut fort och datatrafiken har ökat kraftigt. Användaren installerade nyligen en app från en webbsida i stället för från app-butiken (sideloading). Vad är troligast?",
  "alternativ": {
   "A": "Telefonen behöver 5G",
   "B": "Batteriet är gammalt",
   "C": "Appen innehåller skadlig kod. Avinstallera den, kolla vilka appar som har konstiga behörigheter och skanna telefonen. Hjälper inget: backup av foton och kontakter, sedan fabriksåterställning",
   "D": "Skärmens ljusstyrka är för hög"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. 5G förklarar inte värmen och batteritappet.",
   "B": "Fel. Ett gammalt batteri förklarar inte den ökade datatrafiken.",
   "C": "Rätt! Värme, batteritapp och mycket data betyder att något jobbar i bakgrunden. Appar utanför butiken är inte granskade.",
   "D": "Fel. Det förklarar inte datatrafiken eller att det började efter installationen."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Varm + batteriet tar slut + mycket data + sideloadad app = skadlig app."
 },
 {
  "id": "C2.3-12",
  "core": 2,
  "doman": 3,
  "typ": "flerval",
  "fraga": "Varför är en rootad (Android) eller jailbreakad (iPhone) telefon en risk för ett företag?",
  "alternativ": {
   "A": "Operativsystemets inbyggda skydd tas bort, så appar kan få full åtkomst till systemet och till andra appars data",
   "B": "Garantin gäller inte längre, men säkerheten är densamma",
   "C": "Batteriet slits snabbare",
   "D": "Telefonen blir långsammare"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! Därför blockerar många MDM-system rootade och jailbreakade enheter från jobbmejl och appar.",
   "B": "Fel. Garantin kan försvinna, men säkerheten blir också mycket sämre.",
   "C": "Fel. Det är inte heller den stora risken.",
   "D": "Fel. Det är inte den stora risken."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Root/jailbreak = låset borttaget. Appar kan nå allt, och företaget kan inte lita på enheten."
 },
 {
  "id": "C2.3-13",
  "core": 2,
  "doman": 3,
  "typ": "flerval",
  "fraga": "Windows Update misslyckas gång på gång på en dator. Vad är rimliga första steg?",
  "alternativ": {
   "A": "Kollar att det finns diskutrymme, startar om, kör felsökaren för Windows Update och skannar efter skadlig kod",
   "B": "Stänger av uppdateringar för alltid",
   "C": "Byter skrivbordsbakgrund",
   "D": "Byter skärm"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! Skadlig kod blockerar ibland uppdateringar för att inte bli upptäckt. Fullt diskutrymme är en annan vanlig orsak.",
   "B": "Fel. Då får datorn inga säkerhetsfixar och blir lätt att attackera.",
   "C": "Fel. Det har inget med uppdateringar att göra.",
   "D": "Fel. Skärmen påverkar inte uppdateringarna."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Windows Update strular: Disk, Restart, Troubleshooter, Scan."
 },
 {
  "id": "C2.3-14",
  "core": 2,
  "doman": 3,
  "typ": "flerval",
  "fraga": "Datorn varnar \"ont om minne\" när användaren har 40 webbläsarflikar och ett tungt bildprogram öppet samtidigt. Vad är rätt?",
  "alternativ": {
   "A": "Byter hårddisken",
   "B": "Stänger av växlingsfilen (page file)",
   "C": "Sänker skärmupplösningen",
   "D": "Stäng program och flikar som inte behövs, kolla RAM-användningen i Aktivitetshanteraren och överväg mer RAM"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Disken är inte problemet. Det är arbetsminnet som tar slut.",
   "B": "Fel. Då har Windows ingen reserv när RAM tar slut. Program kraschar i stället.",
   "C": "Fel. Det sparar nästan inget minne.",
   "D": "Rätt! När RAM tar slut börjar Windows använda växlingsfilen (page file) på disken, och allt blir segt."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Ont om minne = för mycket öppet. Stäng, kolla Task Manager, köp mer RAM om det behövs."
 },
 {
  "id": "C2.3-15",
  "core": 2,
  "doman": 3,
  "typ": "flerval",
  "fraga": "Windows startar inte och fastnar i \"Automatisk reparation\" om och om igen. Vad provar du, från minst till mest drastiskt?",
  "alternativ": {
   "A": "Formaterar disken direkt",
   "B": "Tar ut RAM-minnet",
   "C": "Byter skärmen",
   "D": "Startreparation (Startup Repair) i Windows återställningsmiljö (WinRE), sedan Systemåterställning, och sist återställning eller ny avbild (reset/reimage)"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Det tar bort allt och borde komma allra sist, om alls.",
   "B": "Fel. Utan RAM startar datorn inte alls.",
   "C": "Fel. Skärmen visar ju felet, den fungerar.",
   "D": "Rätt! Börja med det som inte rör dina filer. En ny avbild kommer sist eftersom den tar bort mest."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Startup Repair, sedan System Restore, sist Reset eller reimage. Minst drastiskt först."
 },
 {
  "id": "C2.3-16",
  "core": 2,
  "doman": 3,
  "typ": "flerval",
  "fraga": "Plötsligt varnar webbläsaren för ogiltiga certifikat på ALLA webbplatser, även google.com. Vad kollar du först?",
  "alternativ": {
   "A": "Att alla webbplatser har blivit hackade",
   "B": "Skrivarkön",
   "C": "Datorns datum och tid",
   "D": "RAM-minnet"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Att alla stora sajter blivit hackade samtidigt är extremt osannolikt. Felet sitter på datorn.",
   "B": "Fel. Skrivarkön har inget med certifikat att göra.",
   "C": "Rätt! Ett certifikat är giltigt mellan två datum. Visar datorn fel datum ser alla certifikat ogiltiga ut. Kolla också CMOS-batteriet. (Skadlig kod som läser av trafiken kan också ge certifikatsvarningar.)",
   "D": "Fel. RAM påverkar inte certifikat."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Certifikatfel på alla sajter = kolla klockan först."
 },
 {
  "id": "C2.3-17",
  "core": 2,
  "doman": 3,
  "typ": "para",
  "fraga": "Para ihop Windows återställningsalternativ med vad det gör.",
  "alternativ": {
   "A": "Lägger på företagets standardavbild igen från början",
   "B": "Tar bort en uppdatering som orsakat problem",
   "C": "Ångrar senaste ändringarna i system och drivrutiner, men rör inte dina personliga filer",
   "D": "Installerar om Windows men sparar dina personliga filer"
  },
  "poster": [
   "Systemåterställning (System Restore)",
   "Återställ den här datorn, behåll mina filer (Reset this PC)",
   "Ny avbild (reimage)",
   "Avinstallera uppdateringar (roll back updates)"
  ],
  "ratt": "CDAB",
  "forklaringar": {},
  "losning": [
   "Systemåterställning (System Restore) = Ångrar senaste ändringarna i system och drivrutiner, men rör inte dina personliga filer",
   "Återställ den här datorn, behåll mina filer (Reset this PC) = Installerar om Windows men sparar dina personliga filer",
   "Ny avbild (reimage) = Lägger på företagets standardavbild igen från början",
   "Avinstallera uppdateringar (roll back updates) = Tar bort en uppdatering som orsakat problem"
  ],
  "forklaring": "Välj alltid det minst drastiska som löser problemet. En ny avbild är snabbt och säkert i ett företag, men allt som inte är sparat på servern försvinner.",
  "minnesregel": "System Restore = ångra systemändringar (filerna rörs inte). Reset = nytt Windows, behåll filer. Reimage = företagets avbild från noll. Uninstall updates = bara den felande uppdateringen."
 },
 {
  "id": "C2.3-18",
  "core": 2,
  "doman": 3,
  "typ": "flerval",
  "fraga": "En användare får meddelandet \"USB-enheten kräver mer ström än porten kan leverera\" när en extern hårddisk sätts i en USB-hubb. Vad gör du?",
  "alternativ": {
   "A": "Installerar om Windows",
   "B": "Byter DNS-server",
   "C": "Formaterar disken",
   "D": "Kopplar disken direkt till datorn, eller använder en hubb med egen strömadapter (powered hub)"
  },
  "poster": [],
  "ratt": "D",
  "forklaringar": {
   "A": "Fel. Det handlar om ström, inte om mjukvara.",
   "B": "Fel. DNS har inget med USB att göra.",
   "C": "Fel. Formatering ändrar inte hur mycket ström disken behöver.",
   "D": "Rätt! Hubbar utan egen ström delar på datorns ström. En hårddisk behöver ofta mer än vad som räcker när flera saker sitter i."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "För lite ström i USB-hubben = powered hub (med egen sladd), eller koppla direkt i datorn."
 },
 {
  "id": "C2.4-01",
  "core": 2,
  "doman": 4,
  "typ": "flerval",
  "fraga": "En server tar fullständig backup på söndagar och inkrementell backup måndag till fredag varje kväll. Disken kraschar torsdag förmiddag. Vilka backuper behöver du för att återställa allt?",
  "alternativ": {
   "A": "Bara onsdagens inkrementella",
   "B": "Söndagens fullständiga, och sedan måndagens, tisdagens och onsdagens inkrementella, i den ordningen",
   "C": "Söndagens fullständiga och torsdagens",
   "D": "Söndagens fullständiga och onsdagens inkrementella"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. Den innehåller bara onsdagens ändringar.",
   "B": "Rätt! En inkrementell backup sparar bara det som ändrats sedan FÖRRA backupen, oavsett typ. Därför behövs hela kedjan efter den fullständiga.",
   "C": "Fel. Torsdagens backup hann inte tas. Disken kraschade på förmiddagen.",
   "D": "Fel. Det hade stämt för differentiell backup. Med inkrementell saknar du då måndagens och tisdagens ändringar."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Inkrementell = snabb att ta, långsam att återställa (hela kedjan). Differentiell = växer varje dag, men bara full + senaste behövs."
 },
 {
  "id": "C2.4-02",
  "core": 2,
  "doman": 4,
  "typ": "flerval",
  "fraga": "Samma server byter till differentiell backup: fullständig på söndag och differentiell varje kväll. Disken kraschar fredag morgon. Vilka backuper behövs?",
  "alternativ": {
   "A": "Bara torsdagens differentiella",
   "B": "Söndagens fullständiga och torsdagens differentiella",
   "C": "Bara söndagens fullständiga",
   "D": "Alla differentiella från måndag till torsdag"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. Den innehåller bara ändringarna, inte grunden från söndagen.",
   "B": "Rätt! En differentiell backup sparar allt som ändrats sedan senaste FULLSTÄNDIGA backup. Den senaste innehåller därför allt från måndag till torsdag.",
   "C": "Fel. Då förlorar du allt som ändrades under veckan.",
   "D": "Fel. De överlappar varandra. Bara den senaste behövs."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Differential = Full + den senaste. Incremental = Full + alla i kedjan."
 },
 {
  "id": "C2.4-03",
  "core": 2,
  "doman": 4,
  "typ": "flerval",
  "fraga": "Vad betyder 3-2-1-regeln för backup?",
  "alternativ": {
   "A": "3 diskar i RAID, 2 servrar och 1 molntjänst",
   "B": "Backup var tredje dag, två gånger i veckan och en gång i månaden",
   "C": "3 kopior av datan, på 2 olika typer av lagring, varav 1 kopia förvaras på en annan plats (off-site)",
   "D": "3 lösenord, 2 användare och 1 administratör"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. RAID är inte backup, och regeln handlar om kopior, inte antal servrar.",
   "B": "Fel. Regeln handlar inte om hur ofta.",
   "C": "Rätt! Brinner kontoret finns kopian utanför kvar. Två olika medier skyddar mot att en typ av lagring slutar fungera.",
   "D": "Fel. Det har inget med backup att göra."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "3-2-1: 3 kopior, 2 olika medier, 1 utanför huset (off-site)."
 },
 {
  "id": "C2.4-04",
  "core": 2,
  "doman": 4,
  "typ": "flerval",
  "fraga": "Varför ska man regelbundet testa att återställa från sina backuper?",
  "alternativ": {
   "A": "Så att den går fortare att ta",
   "B": "Det krävs bara för att lagen säger det",
   "C": "En backup som inte går att återställa är värdelös. Testet visar att den fungerar och hur lång tid det tar, innan det är på riktigt",
   "D": "Så att backupen tar mindre plats"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Testet gör inte själva backupen snabbare.",
   "B": "Fel. Det kan krävas, men huvudskälet är att veta att det fungerar.",
   "C": "Rätt! Många upptäcker först vid en kris att backupen var trasig eller ofullständig.",
   "D": "Fel. Testet påverkar inte storleken."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "En backup är bara så bra som den senaste testade återställningen."
 },
 {
  "id": "C2.4-05",
  "core": 2,
  "doman": 4,
  "typ": "ordning",
  "fraga": "Ändringshantering (change management). Sätt stegen i rätt ordning för en planerad ändring.",
  "alternativ": {
   "A": "Genomför ändringen i det bokade tidsfönstret",
   "B": "Användarna godkänner resultatet (end-user acceptance), och allt dokumenteras",
   "C": "Fyll i en ändringsbegäran (request form) med syfte, omfattning, tid, riskanalys och plan för att backa (rollback plan)",
   "D": "Ändringsnämnden godkänner (change advisory board, CAB)"
  },
  "poster": [],
  "ratt": "CDAB",
  "forklaringar": {},
  "losning": [
   "Fyll i en ändringsbegäran (request form) med syfte, omfattning, tid, riskanalys och plan för att backa (rollback plan)",
   "Ändringsnämnden godkänner (change advisory board, CAB)",
   "Genomför ändringen i det bokade tidsfönstret",
   "Användarna godkänner resultatet (end-user acceptance), och allt dokumenteras"
  ],
  "forklaring": "Testning i en sandlåda (sandbox) görs gärna innan nämnden fattar beslut, så att riskanalysen bygger på riktiga tester. Ingen ändring görs utan godkännande, och utan en plan för att backa om något går fel.",
  "minnesregel": "Request, Approve (CAB), Implement, Accept. Ingen ändring utan godkännande och rollback plan."
 },
 {
  "id": "C2.4-06",
  "core": 2,
  "doman": 4,
  "typ": "flerval",
  "fraga": "En uppdatering av lönesystemet gick fel klockan två på natten, och ingen visste hur man skulle få tillbaka den gamla versionen. Vad hade sparat mest tid?",
  "alternativ": {
   "A": "Högre prioritet på ärendet",
   "B": "Mer utbildning om phishing",
   "C": "En plan för att backa (rollback plan / back-out plan)",
   "D": "Mer RAM i servern"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Prioritet hjälper inte om ingen vet hur man backar.",
   "B": "Fel. Det är viktigt, men inte för det här problemet.",
   "C": "Rätt! Planen beskriver steg för steg hur man återgår till hur det var. Den ska alltid finnas innan ändringen görs.",
   "D": "Fel. Det hade inte hjälpt till att ångra ändringen."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Alltid en väg tillbaka: rollback plan (back-out plan) innan du trycker på knappen."
 },
 {
  "id": "C2.4-07",
  "core": 2,
  "doman": 4,
  "typ": "valj2",
  "fraga": "Vad ska finnas med i ett bra ärende (ticket) i ärendesystemet? (Välj två)",
  "alternativ": {
   "A": "Användarens kontaktuppgifter och vilken enhet det gäller",
   "B": "En tydlig beskrivning av problemet och anteckningar om vad som har gjorts (progress notes)",
   "C": "Användarens lösenord",
   "D": "Teknikerns personliga åsikt om användaren"
  },
  "poster": [],
  "ratt": "AB",
  "forklaringar": {
   "A": "Rätt! Utan dem vet ingen vem man ska hjälpa eller vilken dator det är.",
   "B": "Rätt! Då kan en kollega ta över utan att börja om, och nästa gång det händer finns lösningen.",
   "C": "Fel. Lösenord skrivs aldrig i ett ärende. Behöver du logga in, återställ lösenordet med rätt rutin.",
   "D": "Fel. Ärenden kan läsas av många, även av användaren. Håll dig till fakta."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Bra ticket: Vem (kontakt), Vad (enhet och problem), Vad har gjorts (progress notes)."
 },
 {
  "id": "C2.4-08",
  "core": 2,
  "doman": 4,
  "typ": "flerval",
  "fraga": "Det börjar brinna i en elcentral i serverrummet. Vilken brandsläckare ska du använda?",
  "alternativ": {
   "A": "Skumsläckare",
   "B": "Vatten",
   "C": "En koldioxidsläckare (CO2), i USA kallad klass C för elbränder",
   "D": "En blöt filt"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Skum innehåller vatten och leder ström.",
   "B": "Fel. Vatten leder ström. Du kan få en elchock, och elden kan spridas.",
   "C": "Rätt! CO2 leder inte ström och lämnar inga rester som förstör utrustningen. (I Europa märks släckare efter vad de klarar, till exempel \"lämplig för elektriska bränder\".)",
   "D": "Fel. Även här finns vatten och risk för ström."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Provet är amerikanskt: klass A = trä och papper, B = brandfarliga vätskor, C = el. Säkerheten först: lämna rummet om elden är för stor."
 },
 {
  "id": "C2.4-09",
  "core": 2,
  "doman": 4,
  "typ": "flerval",
  "fraga": "Du ska lyfta en tung server till ett rack. Vad är rätt?",
  "alternativ": {
   "A": "Vrid överkroppen medan du bär för att komma rätt",
   "B": "Gör det alltid ensam för att inte störa kollegorna",
   "C": "Böj på knäna, håll ryggen rak, håll lasten nära kroppen, och be om hjälp om den är tung",
   "D": "Lyft med ryggen och raka ben"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Vridning under lyft är riskabelt för ryggen.",
   "B": "Fel. Säkerheten går före. Be om hjälp.",
   "C": "Rätt! Lyft med benen, inte med ryggen. Vrid inte kroppen medan du bär. För tunga saker: var två eller använd en lyftvagn.",
   "D": "Fel. Det är det klassiska sättet att skada ryggen."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Lyft med benen, inte ryggen. Lasten nära kroppen, och be om hjälp."
 },
 {
  "id": "C2.4-10",
  "core": 2,
  "doman": 4,
  "typ": "flerval",
  "fraga": "Du har spillt toner från en laserskrivare. Var hittar du hur ämnet ska hanteras, städas upp och slängas?",
  "alternativ": {
   "A": "I säkerhetsdatabladet, SDS (Safety Data Sheet, tidigare MSDS)",
   "B": "AUP",
   "C": "EULA",
   "D": "SLA"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! SDS finns för alla kemiska produkter och berättar om risker, skyddsutrustning, städning och avfall. Toner ska inte sugas upp med en vanlig dammsugare: partiklarna är så små att de passerar filtret och de kan antändas.",
   "B": "Fel. AUP är reglerna för hur anställda får använda IT.",
   "C": "Fel. EULA är ett licensavtal för program.",
   "D": "Fel. SLA är ett avtal om tjänstens nivå, till exempel svarstider."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "SDS = Safety Data Sheet: hur ämnet hanteras, städas upp och slängs."
 },
 {
  "id": "C2.4-11",
  "core": 2,
  "doman": 4,
  "typ": "para",
  "fraga": "Para ihop strömskyddet med vad det gör.",
  "alternativ": {
   "A": "Ett batteri som håller igång datorer en kort stund vid strömavbrott så de kan stängas av snyggt",
   "B": "Skyddar mot plötsliga spänningstoppar, till exempel vid åska",
   "C": "Ger bara fler uttag, inget skydd"
  },
  "poster": [
   "UPS (avbrottsfri kraft)",
   "Överspänningsskydd (surge suppressor)",
   "Vanlig grenkontakt (power strip)"
  ],
  "ratt": "ABC",
  "forklaringar": {},
  "losning": [
   "UPS (avbrottsfri kraft) = Ett batteri som håller igång datorer en kort stund vid strömavbrott så de kan stängas av snyggt",
   "Överspänningsskydd (surge suppressor) = Skyddar mot plötsliga spänningstoppar, till exempel vid åska",
   "Vanlig grenkontakt (power strip) = Ger bara fler uttag, inget skydd"
  ],
  "forklaring": "En UPS skyddar oftast mot spänningstoppar också. Men ett överspänningsskydd håller inte igång något när strömmen försvinner.",
  "minnesregel": "UPS = batteri vid strömavbrott. Surge suppressor = skydd mot spikar. Power strip = bara fler uttag."
 },
 {
  "id": "C2.4-12",
  "core": 2,
  "doman": 4,
  "typ": "flerval",
  "fraga": "Medan du lagar en anställds dator hittar du olagligt material på den. Vad gör du?",
  "alternativ": {
   "A": "Berättar för kollegorna",
   "B": "Raderar materialet",
   "C": "Slutar jobba med datorn, ändrar ingenting, säger till din chef enligt företagets rutiner, och dokumenterar vem som hanterar datorn från och med nu (chain of custody)",
   "D": "Fortsätter laga datorn som vanligt"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Det är konfidentiellt och ska bara gå till rätt person.",
   "B": "Fel. Då förstör du bevis, och det kan vara olagligt i sig.",
   "C": "Rätt! Bevisen får inte förstöras eller ändras. Spårbarheten (chain of custody) visar vem som haft datorn och när, så att beviset håller.",
   "D": "Fel. Varje ändring kan förstöra bevis."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Olagligt material: stoppa, rör inget, rapportera, chain of custody."
 },
 {
  "id": "C2.4-13",
  "core": 2,
  "doman": 4,
  "typ": "flerval",
  "fraga": "En chef vill installera sin privata Office-licens (Home) på flera av företagets datorer för att spara pengar. Vad säger du?",
  "alternativ": {
   "A": "Att det går bra, det är ju samma program",
   "B": "Att det troligen inte är tillåtet. Privata licenser får ofta inte användas i företag och gäller bara ett visst antal enheter. Kolla licensavtalet (EULA) och köp företagslicenser",
   "C": "Att det går bra om det är färre än tio datorer",
   "D": "Att det går bra om programmet är öppen källkod"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. Licensen styr hur programmet får användas, inte bara vilket program det är.",
   "B": "Rätt! Fel licenser kan ge böter för företaget. Rätt licenser är en del av IT-teknikerns ansvar.",
   "C": "Fel. Antalet avgör inte. Det är villkoren i licensen som gäller.",
   "D": "Fel. Office är inte öppen källkod. Och även öppen källkod har licensvillkor."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Kolla EULA. Home-licens = hemma. Företaget behöver en företagslicens."
 },
 {
  "id": "C2.4-14",
  "core": 2,
  "doman": 4,
  "typ": "para",
  "fraga": "Para ihop typen av känslig data eller regel med exemplet.",
  "alternativ": {
   "A": "EULA",
   "B": "EU:s lag om skydd av personuppgifter",
   "C": "Regler för att hantera kortnummer vid betalningar",
   "D": "Namn och personnummer",
   "E": "Uppgifter i en patientjournal"
  },
  "poster": [
   "PII (Personally Identifiable Information)",
   "PCI DSS",
   "PHI (Protected Health Information)",
   "GDPR"
  ],
  "ratt": "DCEB",
  "forklaringar": {},
  "losning": [
   "PII (Personally Identifiable Information) = Namn och personnummer",
   "PCI DSS = Regler för att hantera kortnummer vid betalningar",
   "PHI (Protected Health Information) = Uppgifter i en patientjournal",
   "GDPR = EU:s lag om skydd av personuppgifter"
  ],
  "forklaring": "EULA är ett licensavtal för program, inte en typ av data. GDPR gäller alla som hanterar personuppgifter om personer i EU, så den berör dig i alla svenska IT-jobb.",
  "minnesregel": "PII = vem du är. PHI = Health. PCI DSS = Payment Card. GDPR = EU:s lag om personuppgifter."
 },
 {
  "id": "C2.4-15",
  "core": 2,
  "doman": 4,
  "typ": "flerval",
  "fraga": "En kund ringer och är arg och skriker att datorn \"ALDRIG fungerar\". Vad gör du?",
  "alternativ": {
   "A": "Skriver om kunden i sociala medier efteråt",
   "B": "Höjer rösten så att kunden lyssnar",
   "C": "Håller dig lugn, lyssnar utan att avbryta, tar det inte personligt, upprepar problemet med egna ord och berättar vad som händer härnäst",
   "D": "Lägger på direkt"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Det är oprofessionellt och kan bryta mot sekretess.",
   "B": "Fel. Det trappar upp konflikten.",
   "C": "Rätt! Kunden vill bli hörd och få en plan. Att upprepa problemet visar att du har förstått. Att sätta förväntningar (set expectations) gör kunden lugnare.",
   "D": "Fel. Kunden har fortfarande ett problem. Du kan sätta en gräns lugnt, men inte bara lägga på."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Arg kund: lyssna, avbryt inte, ta det inte personligt, upprepa problemet och berätta nästa steg."
 },
 {
  "id": "C2.4-16",
  "core": 2,
  "doman": 4,
  "typ": "valj2",
  "fraga": "Vilka TVÅ beteenden är professionella hos en kund? (Välj två)",
  "alternativ": {
   "A": "Komma i tid, och höra av dig i förväg om du blir sen",
   "B": "Använda enkla ord och undvika facktermer och förkortningar (jargong)",
   "C": "Läsa dokumenten som ligger på kundens skrivbord medan datorn startar",
   "D": "Svara på privata sms medan kunden pratar"
  },
  "poster": [],
  "ratt": "AB",
  "forklaringar": {
   "A": "Rätt! Att respektera kundens tid är grunden för förtroende.",
   "B": "Rätt! Kunden ska förstå vad du gör och varför.",
   "C": "Fel. Allt du ser hos kunden är konfidentiellt. Rör det inte.",
   "D": "Fel. Undvik distraktioner. Mobilen kan vänta."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Proffs: kom i tid (eller hör av dig) och använd enkla ord, ingen jargong."
 },
 {
  "id": "C2.4-17",
  "core": 2,
  "doman": 4,
  "typ": "para",
  "fraga": "Para ihop skriptfilens ändelse med språket.",
  "alternativ": {
   "A": "VBScript",
   "B": "Bash och andra Linux-skal",
   "C": "Windows batch-fil (kommandotolken)",
   "D": "Python",
   "E": "JavaScript",
   "F": "PowerShell"
  },
  "poster": [
   ".ps1",
   ".bat",
   ".sh",
   ".py",
   ".js",
   ".vbs"
  ],
  "ratt": "FCBDEA",
  "forklaringar": {},
  "losning": [
   ".ps1 = PowerShell",
   ".bat = Windows batch-fil (kommandotolken)",
   ".sh = Bash och andra Linux-skal",
   ".py = Python",
   ".js = JavaScript",
   ".vbs = VBScript"
  ],
  "forklaring": "Vanliga användningar av skript i IT-support: automatisera återkommande jobb, starta om datorer, koppla nätverksenheter, installera program, ta backup och samla in information om datorer.",
  "minnesregel": ".ps1 = PowerShell. .bat = batch. .sh = shell (Bash). .py = Python. .js = JavaScript. .vbs = VB Script."
 },
 {
  "id": "C2.4-18",
  "core": 2,
  "doman": 4,
  "typ": "flerval",
  "fraga": "En kollega hittar ett skript på ett forum som ska \"snabba upp Windows\" och vill köra det som administratör på alla datorer. Vad är den största risken?",
  "alternativ": {
   "A": "Att skript inte kan köras som administratör",
   "B": "Skriptet kan innehålla skadlig kod, eller ändra inställningar och krascha system av misstag, och som admin kan det göra det på alla datorer på en gång",
   "C": "Att datorerna blir för snabba",
   "D": "Inga risker, skript är alltid säkra"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. De kan det, och det är därför risken blir stor.",
   "B": "Rätt! Läs och förstå alltid ett skript innan det körs, testa på en testdator och använd ändringshantering.",
   "C": "Fel. Det är inte en risk.",
   "D": "Fel. Skript kan göra allt som användaren som kör dem kan göra."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Okänt skript + admin + alla datorer = maximal skada. Läs det och testa i en testmiljö först."
 },
 {
  "id": "C2.4-19",
  "core": 2,
  "doman": 4,
  "typ": "flerval",
  "fraga": "Vilket är det säkraste sättet för de anställda att jobba hemifrån mot företagets interna servrar?",
  "alternativ": {
   "A": "Öppna port 3389 (RDP) mot internet i brandväggen",
   "B": "Använda Telnet",
   "C": "Ansluta via VPN med MFA, och sedan använda RDP eller andra tjänster inne i nätet",
   "D": "Använda VNC utan lösenord"
  },
  "poster": [],
  "ratt": "C",
  "forklaringar": {
   "A": "Fel. Öppen RDP mot internet attackeras hela tiden med lösenordsgissningar.",
   "B": "Fel. Telnet skickar allt, även lösenord, okrypterat.",
   "C": "Rätt! VPN krypterar trafiken och kräver inloggning innan något internt syns. MFA skyddar om lösenordet läcker.",
   "D": "Fel. Då kan vem som helst som hittar datorn styra den."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Hemifrån: VPN + MFA först, sedan RDP inne i nätet. Öppna aldrig RDP direkt mot internet."
 },
 {
  "id": "C2.4-20",
  "core": 2,
  "doman": 4,
  "typ": "flerval",
  "fraga": "IT-avdelningen vill se status på 300 datorer, installera uppdateringar och kunna fjärrstyra vilken dator som helst från en enda central konsol. Vad behöver de?",
  "alternativ": {
   "A": "RMM (Remote Monitoring and Management)",
   "B": "FTP",
   "C": "SSH",
   "D": "VNC"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! RMM-verktyg övervakar, patchar och fjärrstyr många datorer från ett ställe. Det är standard hos IT-supportföretag (MSP).",
   "B": "Fel. FTP flyttar filer. Det hanterar inte datorer.",
   "C": "Fel. SSH ger en terminal på en dator i taget.",
   "D": "Fel. VNC fjärrstyr en dator i taget, men övervakar och patchar inte."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "RMM = Remote Monitoring and Management: övervaka, patcha och fjärrstyra från en konsol."
 },
 {
  "id": "C2.4-21",
  "core": 2,
  "doman": 4,
  "typ": "flerval",
  "fraga": "En kollega vill klistra in kunders namn, personnummer och ärenden i en publik AI-chattbot för att få dem sammanfattade. Vad säger du?",
  "alternativ": {
   "A": "Gör inte det. Publika AI-tjänster kan spara och använda det du skriver. Följ företagets AI-policy, använd bara godkända verktyg och ta bort personuppgifter först",
   "B": "Det går bra om man raderar chatten efteråt",
   "C": "Det går bra om kunderna inte får veta",
   "D": "Det går bra för AI är alltid säkert"
  },
  "poster": [],
  "ratt": "A",
  "forklaringar": {
   "A": "Rätt! Personuppgifter skyddas av GDPR. Det som skickas till en extern tjänst är utanför företagets kontroll.",
   "B": "Fel. Datan kan redan vara sparad hos tjänsten.",
   "C": "Fel. Det är fortfarande ett brott mot dataskyddet.",
   "D": "Fel. Säkerheten beror på tjänsten och på hur den används."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Publik AI = publik plats. Inga personuppgifter in. Följ företagets AI-policy."
 },
 {
  "id": "C2.4-22",
  "core": 2,
  "doman": 4,
  "typ": "flerval",
  "fraga": "En AI-assistent föreslår ett PowerShell-kommando som ser rimligt ut, men som visar sig inte finnas. Vad kallas det?",
  "alternativ": {
   "A": "Kryptering",
   "B": "Hallucination",
   "C": "Licensiering",
   "D": "Bias (partiskhet)"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. Kryptering har inget med AI:s svar att göra.",
   "B": "Rätt! AI kan hitta på saker som låter rätt. Kontrollera alltid AI:s svar mot dokumentation innan du kör något, särskilt som administratör.",
   "C": "Fel. Licenser handlar om rätten att använda något.",
   "D": "Fel. Bias betyder att svaren lutar åt ett visst håll på grund av träningsdatan."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Hallucination = AI:n hittar på något som låter rätt. Kolla alltid i dokumentationen."
 },
 {
  "id": "C2.4-23",
  "core": 2,
  "doman": 4,
  "typ": "flerval",
  "fraga": "Varje dator på kontoret har en etikett med streckkod och nummer. Numret finns i ett register med köpdatum, garanti och vem som har datorn. Vad heter det?",
  "alternativ": {
   "A": "AUP",
   "B": "Inventarieetikett (asset tag) i ett inventarieregister (asset inventory, ofta i en CMDB)",
   "C": "SDS",
   "D": "EULA"
  },
  "poster": [],
  "ratt": "B",
  "forklaringar": {
   "A": "Fel. AUP är regler för hur IT får användas.",
   "B": "Rätt! Då vet IT vad som finns, var det finns, vem som har det och när garantin går ut.",
   "C": "Fel. SDS är säkerhetsdatablad för kemiska produkter.",
   "D": "Fel. EULA är ett licensavtal för program."
  },
  "losning": [],
  "forklaring": "",
  "minnesregel": "Asset tag = datorns ID-kort. Registret (CMDB) vet köpdatum, garanti och ägare."
 },
 {
  "id": "C2.4-24",
  "core": 2,
  "doman": 4,
  "typ": "para",
  "fraga": "Para ihop dokumentet med vad det är.",
  "alternativ": {
   "A": "Regler de anställda skriver under om hur de får använda företagets IT",
   "B": "Samling av lösningar och guider som tekniker och användare kan söka i",
   "C": "Allt som ska fixas när någon börjar: konto, dator, behörigheter",
   "D": "Beskriver vad som hände vid en säkerhetsincident och vad som gjordes",
   "E": "Steg-för-steg-instruktion för hur ett visst jobb ska göras"
  },
  "poster": [
   "AUP (Acceptable Use Policy)",
   "SOP (Standard Operating Procedure)",
   "Kunskapsbas (knowledge base)",
   "Incidentrapport (incident report)",
   "Checklista för ny användare (new-user setup checklist)"
  ],
  "ratt": "AEBDC",
  "forklaringar": {},
  "losning": [
   "AUP (Acceptable Use Policy) = Regler de anställda skriver under om hur de får använda företagets IT",
   "SOP (Standard Operating Procedure) = Steg-för-steg-instruktion för hur ett visst jobb ska göras",
   "Kunskapsbas (knowledge base) = Samling av lösningar och guider som tekniker och användare kan söka i",
   "Incidentrapport (incident report) = Beskriver vad som hände vid en säkerhetsincident och vad som gjordes",
   "Checklista för ny användare (new-user setup checklist) = Allt som ska fixas när någon börjar: konto, dator, behörigheter"
  ],
  "forklaring": "Bra dokumentation är det som gör att supporten fungerar även när du är ledig. Det är också därför felsökningsmetodens sista steg är \"dokumentera\".",
  "minnesregel": "AUP = vad du får göra. SOP = hur du gör. KB = lösningar. Incident report = vad som hände. Checklist = ny användare."
 }
];
