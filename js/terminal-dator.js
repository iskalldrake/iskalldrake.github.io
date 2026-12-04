/* terminal-dator.js – låtsasdatorn som terminalen på startsidan styr.
   Här finns:
     1. Filerna och mapparna (samma mappar syns i PowerShell som C:\Users\gast
        och i bash som /home/gast)
     2. Datorns läge: nätverk, tjänster, processer, disk, brandvägg, AD-konton
     3. Ärendena: små supportfel som besökaren löser med riktiga kommandon
   Allt är på låtsas och finns bara i webbläsaren. Inget skickas någonstans.
   terminal.js använder det här via window.TERMDATOR. */

(function () {
  "use strict";

  /* ---------- Små hjälpfunktioner för att bygga filträdet ---------- */
  function mapp(barn, dold) { return { typ: "mapp", barn: barn || {}, dold: !!dold }; }
  function fil(text, storlek, dold) {
    return { typ: "fil", text: text, storlek: storlek != null ? storlek : new Blob([text]).size, dold: !!dold };
  }
  var GB = 1e9, MB = 1e6;

  // Gör om ett projektnamn till ett filnamn: "Helpdesk-simulatorn" -> "helpdesk-simulatorn"
  function filnamn(t) {
    return t.toLowerCase().replace(/å|ä/g, "a").replace(/ö/g, "o").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  // Läs projekten från korten på sidan, så att filerna alltid stämmer med sidan
  function lasProjekt() {
    var ut = {};
    document.querySelectorAll(".kort-rutnat .kort").forEach(function (k) {
      function t(sel) { var e = k.querySelector(sel); return e ? e.textContent.trim() : ""; }
      var nr = t(".nummer"), titel = t("h3");
      var lank = k.querySelector(".spela-lank");
      var text = titel.toUpperCase() + "\n" + "=".repeat(titel.length) + "\n\n" +
        t(".besk") + "\n\n" + t(".rontgen") + "\nVerktyg: " + t(".taggar") + "\nStatus:  " + t(".status") +
        (lank ? "\nSpela:   skriv spela eller öppna " + lank.getAttribute("href") : "") + "\n";
      ut[nr + "-" + filnamn(titel) + ".txt"] = fil(text);
    });
    return ut;
  }

  var SPEL = [
    ["helpdesk", "Helpdesk-simulatorn", "helpdesk/index.html"],
    ["ad", "AD-labbet", "ad-labbet/index.html"],
    ["natverk", "Nätverkslabbet", "natverkslabbet/index.html"],
    ["dojo", "Terminal-dojon", "terminal-dojon/index.html"],
    ["aplus", "A+-provet", "aplus-provet/index.html"],
    ["karta", "Världskartan", "varldskarta/index.html"],
    ["danska", "Danska ord", "danska/index.html"]
  ];

  /* ---------- 1. Bygg en ny dator (anropas varje gång ett ärende startar) ---------- */
  function nyDator() {
    var spel = {};
    SPEL.forEach(function (s) { spel[s[0] + ".lnk"] = fil("[Genväg]\nNamn=" + s[1] + "\nMål=" + s[2] + "\n\nÖppna med: start " + s[0] + ".lnk  (eller: spela " + s[0] + ")\n"); spel[s[0] + ".lnk"].lank = s[2]; });

    // Temp-mappen delas mellan Windows (AppData\Local\Temp) och Linux (~/.cache/tmp)
    var temp = mapp({
      "setup-logg.txt": fil("Installationen lyckades.\n", 4 * 1024),
      "~WRL0001.tmp": fil("(binär fil)", 12 * MB)
    });
    var hosts = fil(
      "# hosts – datorns egen lilla telefonbok. Läses FÖRE DNS.\n" +
      "127.0.0.1   localhost\n" +
      "10.0.0.10   dc01.oresund.local dc01\n" +
      "10.0.0.20   fil01.oresund.local fil01\n");

    var hem = mapp({
      "readme.txt": fil(
        "Välkommen till Driftcentralen!\n\n" +
        "Det här är en låtsasdator i webbläsaren. Du är inloggad som gast.\n" +
        "Allt du gör här försvinner när du laddar om sidan.\n\n" +
        "Bra att börja med:\n" +
        "  ls              se vad som finns i mappen\n" +
        "  cd Projekt      gå in i en mapp\n" +
        "  cat readme.txt  läs en fil\n" +
        "  ticket          få ett supportärende att lösa\n" +
        "  help            alla kommandon\n"),
      "Projekt": mapp(lasProjekt()),
      "Spel": mapp(spel),
      "Dokument": mapp({
        "om-mig.txt": fil("Hannes\n------\nBlivande IT-supporttekniker. Studerar till CompTIA A+ och lär mig lite danska.\nKör Windows 11 och Ubuntu varje dag.\nBygger egna simulatorer för att träna på riktiga supportärenden.\n"),
        "a-plus.txt": fil("CompTIA A+\n----------\nTvå prov: Core 1 (220-1201) och Core 2 (220-1202).\nFelsökningens sex steg (minnesregel: I Enjoy Tacos Every Visit Downtown):\n  1. Identify the problem\n  2. Establish a theory\n  3. Test the theory\n  4. Establish a plan and implement it\n  5. Verify full functionality\n  6. Document findings\n"),
        "kontakt.txt": fil("GitHub: https://github.com/iskalldrake\n"),
        "fusklapp.txt": fil(
          "FUSKLAPP · samma sak i PowerShell och bash\n\n" +
          "Vad                 PowerShell                         bash\n" +
          "------------------  ---------------------------------  ----------------------\n" +
          "Var är jag?         Get-Location (pwd)                 pwd\n" +
          "Lista filer         Get-ChildItem (ls, dir)            ls -la\n" +
          "Läs fil             Get-Content (cat, type)            cat\n" +
          "Sök i text          Select-String                      grep\n" +
          "Processer           Get-Process | Sort CPU -Desc       top / ps aux\n" +
          "Döda process        Stop-Process -Name x               kill PID / pkill x\n" +
          "Tjänster            Get-Service                        systemctl status x\n" +
          "Starta om tjänst    Restart-Service x                  sudo systemctl restart x\n" +
          "IP-adress           ipconfig /all                      ip a\n" +
          "Ny IP från DHCP     ipconfig /renew                    sudo dhclient\n" +
          "Töm DNS-cache       ipconfig /flushdns                 resolvectl flush-caches\n" +
          "DNS-fråga           nslookup / Resolve-DnsName         dig / nslookup\n" +
          "Port öppen?         Test-NetConnection x -Port 445     nc -zv x 445\n" +
          "Disk                Get-PSDrive C                      df -h\n")
      }),
      "Skrivbord": mapp({ "att-gora.txt": fil("[x] Bygga Serverhallen\n[x] Laga Get-Status\n[ ] Klara CompTIA A+\n[ ] Få jobb på en servicedesk\n") }),
      "AppData": mapp({ "Local": mapp({ "Temp": temp }) }, true),
      ".cache": mapp({ "tmp": temp }, true),
      ".hemligt": mapp({ "paskagg.txt": fil("Du hittade en dold mapp! Dolda filer syns med ls -a eller Get-ChildItem -Force.\nProva också: ↑ ↑ ↓ ↓ ← → ← → B A någonstans på sidan, eller skriv: sl, cowsay, fortune, hack\n") }, true)
    });

    var rot = mapp({
      "Users": mapp({ "gast": hem, "Public": mapp({}) }),
      "home": mapp({ "gast": hem }),
      "Windows": mapp({ "System32": mapp({ "drivers": mapp({ "etc": mapp({ "hosts": hosts }) }) }) }),
      "etc": mapp({
        "hosts": hosts,
        "hostname": fil("driftcentralen\n"),
        "os-release": fil('NAME="Ubuntu"\nVERSION="24.04 LTS (Noble Numbat)"\nPRETTY_NAME="Ubuntu 24.04 LTS"\n')
      }),
      "var": mapp({ "log": mapp({
        "syslog": fil("Dec  4 08:00:01 driftcentralen systemd[1]: Started Daily apt upgrade.\nDec  4 08:00:03 driftcentralen NetworkManager: dhcp4 (eth0): lease 10.0.0.42\n"),
        "nginx": mapp({ "error.log": fil("") })
      }) }),
      "tmp": mapp({})
    });

    return {
      rot: rot, hem: hem, temp: temp, hosts: hosts,
      namn: "DRIFTCENTRALEN",
      // Nätverket
      natet: { ip: "10.0.0.42", mask: "255.255.255.0", gw: "10.0.0.1", dns: "10.0.0.1", dhcp: "10.0.0.1", mac: "00-1A-2B-3C-4D-5E" },
      dnsServer: {                                     // det DNS-servern svarar (rätt svar)
        "dc01.oresund.local": "10.0.0.10", "fil01.oresund.local": "10.0.0.20", "intranat.oresund.local": "10.0.0.30",
        "iskalldrake.github.io": "185.199.108.153", "github.com": "140.82.121.4", "google.com": "142.250.74.46",
        "comptia.org": "104.18.10.111", "dr.dk": "151.101.1.91", "localhost": "127.0.0.1"
      },
      dnsCache: {},                                    // det datorn kommer ihåg (kan vara gammalt!)
      // Tjänster: Windows-namn + Linux-namn
      tjanster: [
        { Name: "Spooler", Linux: "cups", DisplayName: "Utskriftshanteraren (Print Spooler)", Status: "Running", StartType: "Automatic" },
        { Name: "Dnscache", Linux: "systemd-resolved", DisplayName: "DNS-klient", Status: "Running", StartType: "Automatic" },
        { Name: "Dhcp", Linux: "NetworkManager", DisplayName: "DHCP-klient", Status: "Running", StartType: "Automatic" },
        { Name: "wuauserv", Linux: "unattended-upgrades", DisplayName: "Windows Update", Status: "Running", StartType: "Manual" },
        { Name: "WinRM", Linux: "ssh", DisplayName: "Fjärrhantering (WinRM)", Status: "Stopped", StartType: "Manual" },
        { Name: "LanmanServer", Linux: "smbd", DisplayName: "Fildelning (Server)", Status: "Running", StartType: "Automatic" },
        { Name: "W32Time", Linux: "systemd-timesyncd", DisplayName: "Tidssynkronisering", Status: "Running", StartType: "Automatic" },
        { Name: "nginx", Linux: "nginx", DisplayName: "Webbserver (nginx)", Status: "Running", StartType: "Automatic" }
      ],
      processer: [
        { Name: "System", Id: 4, CPU: 812.4, MB: 0.2 },
        { Name: "explorer", Id: 4120, CPU: 96.1, MB: 142 },
        { Name: "firefox", Id: 5312, CPU: 341.7, MB: 812 },
        { Name: "Code", Id: 6044, CPU: 120.3, MB: 486 },
        { Name: "pwsh", Id: 7001, CPU: 3.2, MB: 92 },
        { Name: "svchost", Id: 1020, CPU: 44.8, MB: 38 },
        { Name: "svchost", Id: 1188, CPU: 12.5, MB: 21 },
        { Name: "OneDrive", Id: 3312, CPU: 18.9, MB: 64 },
        { Name: "Spotify", Id: 8820, CPU: 57.2, MB: 233 },
        { Name: "obs64", Id: 9104, CPU: 210.6, MB: 356 }
      ],
      disk: { storlekGB: 476, basGB: 214 },             // använt = bas + det som ligger i Temp
      brandvagg: [
        { Name: "SMB-In", DisplayName: "Fil- och skrivardelning (SMB-In)", Port: 445, Enabled: "True" },
        { Name: "RDP-In", DisplayName: "Fjärrskrivbord (TCP-In)", Port: 3389, Enabled: "False" },
        { Name: "ICMP-In", DisplayName: "Ping (ICMPv4-In)", Port: 0, Enabled: "True" },
        { Name: "HTTP-In", DisplayName: "Webbserver (HTTP-In)", Port: 80, Enabled: "True" }
      ],
      ad: [
        { SamAccountName: "anna.berg", Name: "Anna Berg", Department: "Ekonomi", Enabled: "True", LockedOut: "False" },
        { SamAccountName: "omar.said", Name: "Omar Said", Department: "Lager", Enabled: "True", LockedOut: "False" },
        { SamAccountName: "karin.holmberg", Name: "Karin Holmberg", Department: "Ekonomi", Enabled: "True", LockedOut: "False" },
        { SamAccountName: "lisa.nyman", Name: "Lisa Nyman", Department: "HR", Enabled: "False", LockedOut: "False" },
        { SamAccountName: "gast", Name: "Gäst", Department: "Besökare", Enabled: "True", LockedOut: "False" }
      ],
      utskrifter: [],
      startad: Date.now()
    };
  }

  // Hur mycket som ligger i en mapp (räknar alla undermappar)
  function mappStorlek(m) {
    var s = 0;
    Object.keys(m.barn).forEach(function (n) { var b = m.barn[n]; s += b.typ === "fil" ? b.storlek : mappStorlek(b); });
    return s;
  }
  function diskAnvandGB(d) { return d.disk.basGB + mappStorlek(d.temp) / GB; }

  function tjanst(d, namn) {
    namn = String(namn || "").toLowerCase();
    return d.tjanster.filter(function (t) { return t.Name.toLowerCase() === namn || t.Linux.toLowerCase() === namn || t.Linux.toLowerCase() + ".service" === namn; })[0];
  }

  /* ---------- 3. Ärendena ----------
     satt(d)  = gör fel på datorn
     klar(d)  = true när felet är löst
     tips     = ledtrådar, en i taget (kostar 25 poäng styck) */
  var ARENDEN = [
    {
      id: 1, titel: "Kommer inte ut på internet", kund: "Anna, Ekonomi",
      text: "”Jag kom tillbaka från lunch och nu funkar ingenting. Inte mejlen, inte Teams, ingenting!”",
      satt: function (d) { d.natet.ip = "169.254.13.37"; d.natet.mask = "255.255.0.0"; d.natet.gw = ""; d.natet.dns = ""; },
      klar: function (d) { return d.natet.ip === "10.0.0.42"; },
      tips: [
        "Steg 1, identifiera: kolla vilken IP-adress datorn har. PowerShell: ipconfig  ·  bash: ip a",
        "En adress som börjar på 169.254 kallas APIPA. Datorn fick inget svar från DHCP-servern och hittade på en egen.",
        "Be DHCP om en ny adress. PowerShell: ipconfig /renew  ·  bash: sudo dhclient"
      ],
      dokumentera: "APIPA-adress (169.254.x.x). DHCP-förnyelse gav 10.0.0.42. Internet fungerar igen."
    },
    {
      id: 2, titel: "Skrivaren skriver inte ut", kund: "Omar, Lager",
      text: "”Jag har tryckt på Skriv ut fem gånger. Fakturan kommer aldrig ut. Skrivaren har papper!”",
      satt: function (d) {
        tjanst(d, "Spooler").Status = "Stopped";
        d.utskrifter = [{ Id: 12, Document: "Faktura_oktober.pdf", JobStatus: "Error", Pages: 3 }, { Id: 13, Document: "Faktura_oktober.pdf", JobStatus: "Paused", Pages: 3 }];
      },
      klar: function (d) { return tjanst(d, "Spooler").Status === "Running"; },
      tips: [
        "Utskrifter går via en tjänst. Lista tjänsterna: Get-Service  ·  bash: systemctl status cups",
        "Utskriftshanteraren heter Spooler i Windows (cups i Linux). Står den som Stopped?",
        "Starta om den: Restart-Service Spooler  ·  bash: sudo systemctl restart cups"
      ],
      dokumentera: "Utskriftstjänsten (Spooler i Windows, cups i Linux) hade stannat. Startade om den, kön skrevs ut."
    },
    {
      id: 3, titel: "Intranätet laddar inte efter flytten", kund: "Karin, Ekonomi",
      text: "”IT flyttade intranätet till en ny server i går. Alla andra kommer in, men inte jag.”",
      satt: function (d) { d.dnsCache["intranat.oresund.local"] = "10.0.0.99"; },
      klar: function (d) { return d.dnsCache["intranat.oresund.local"] !== "10.0.0.99"; },
      tips: [
        "Pinga intranat.oresund.local och jämför med nslookup intranat.oresund.local. Får du samma IP-adress?",
        "nslookup frågar DNS-servern direkt, men ping använder datorns egen DNS-cache. Cachen minns den GAMLA servern.",
        "Töm cachen: ipconfig /flushdns  ·  bash: resolvectl flush-caches"
      ],
      dokumentera: "Gammal post i DNS-cachen pekade på 10.0.0.99. Tömde DNS-cachen (ipconfig /flushdns eller resolvectl flush-caches), nu rätt adress."
    },
    {
      id: 4, titel: "Datorn är jättelångsam", kund: "Lisa, HR",
      text: "”Fläkten låter som en dammsugare och allt tar en evighet. Jag har inte installerat något, tror jag.”",
      satt: function (d) { d.processer.push({ Name: "kryptograv", Id: 6666, CPU: 98213.5, MB: 3900 }); },
      klar: function (d) { return !d.processer.some(function (p) { return p.Name === "kryptograv"; }); },
      tips: [
        "Vilken process äter processorn? Get-Process | Sort-Object CPU -Descending  ·  bash: top",
        "kryptograv ser inte ut som något Lisa behöver (det låter som en kryptogrävare).",
        "Stoppa den: Stop-Process -Name kryptograv  ·  bash: kill 6666 (eller pkill kryptograv)"
      ],
      dokumentera: "Okänd process kryptograv (PID 6666) använde nästan all CPU. Avslutad. Bör följas upp med virussökning."
    },
    {
      id: 5, titel: "Disken är full", kund: "Anna, Ekonomi",
      text: "”Datorn säger att det inte finns plats kvar. Jag kan inte ens spara ett Word-dokument!”",
      satt: function (d) {
        for (var i = 1; i <= 6; i++) d.temp.barn["videokonvertering-" + i + ".tmp"] = fil("(binär fil)", (36 + i) * GB);
      },
      klar: function (d) { return diskAnvandGB(d) / d.disk.storlekGB < 0.9; },
      tips: [
        "Hur full är disken? Get-PSDrive C  ·  bash: df -h",
        "Temporära filer ligger i C:\\Users\\gast\\AppData\\Local\\Temp (bash: ~/.cache/tmp). Lista med ls -Force, eller ls -la.",
        "Ta bort de stora .tmp-filerna: Remove-Item C:\\Users\\gast\\AppData\\Local\\Temp\\*.tmp  ·  bash: rm ~/.cache/tmp/*.tmp"
      ],
      dokumentera: "Disken var 95 % full av gamla .tmp-filer i Temp. Rensat, cirka 250 GB ledigt."
    },
    {
      id: 6, titel: "Kontot är låst", kund: "Anna, Ekonomi",
      text: "”Jag skrev fel lösenord några gånger och nu står det att kontot är låst. Hjälp, jag har möte om fem minuter!”",
      satt: function (d) { d.ad[0].LockedOut = "True"; },
      klar: function (d) { return d.ad[0].LockedOut === "False"; },
      tips: [
        "Kolla kontot: Get-ADUser anna.berg -Properties LockedOut  (eller Search-ADAccount -LockedOut)",
        "Kontot är låst men inte avstängt (Enabled är True). Då räcker det att låsa upp, inget nytt lösenord behövs.",
        "Lås upp: Unlock-ADAccount -Identity anna.berg"
      ],
      dokumentera: "anna.berg var utelåst efter felaktiga lösenord. Upplåst med Unlock-ADAccount. Användaren verifierad."
    },
    {
      id: 7, titel: "Kollegorna når inte min delade mapp", kund: "Omar, Lager",
      text: "”Jag delar en mapp med lagerlistor från den här datorn. Sedan i morse kommer ingen åt den.”",
      satt: function (d) { d.brandvagg[0].Enabled = "False"; },
      klar: function (d) { return d.brandvagg[0].Enabled === "True"; },
      tips: [
        "Fildelning går via port 445 (SMB). Testa: Test-NetConnection localhost -Port 445  ·  bash: nc -zv localhost 445",
        "Tjänsten kör, men brandväggen kan blockera. Visa reglerna: Get-NetFirewallRule  ·  bash: sudo ufw status",
        "Slå på regeln igen: Enable-NetFirewallRule -Name SMB-In  ·  bash: sudo ufw allow 445"
      ],
      dokumentera: "Brandväggsregeln SMB-In (port 445) var avstängd efter en uppdatering. Påslagen igen."
    },
    {
      id: 8, titel: "Webbservern är nere", kund: "Webbansvarig",
      text: "”Vår interna webbsida på den här maskinen svarar inte. Den gick i natt, jag lovar.”",
      satt: function (d) {
        tjanst(d, "nginx").Status = "Stopped";
        d.rot.barn["var"].barn["log"].barn["nginx"].barn["error.log"] = fil("2026/12/04 03:12:44 [notice] signal process started\n2026/12/04 03:12:45 [alert] worker process exited on signal 9 (minnet tog slut under uppdateringen)\n");
      },
      klar: function (d) { return tjanst(d, "nginx").Status === "Running"; },
      tips: [
        "Kör den? bash: systemctl status nginx  ·  PowerShell: Get-Service nginx. Testa sidan: curl localhost",
        "Loggen säger varför den stannade: cat /var/log/nginx/error.log  (eller journalctl -u nginx)",
        "Starta om: bash: sudo systemctl restart nginx  ·  PowerShell: Restart-Service nginx"
      ],
      dokumentera: "nginx dog i natt (minnet tog slut under uppdateringen). Omstartad, sidan svarar. Bevaka minnet."
    }
  ];

  window.TERMDATOR = {
    nyDator: nyDator, arenden: ARENDEN, spel: SPEL,
    mappStorlek: mappStorlek, diskAnvandGB: diskAnvandGB, tjanst: tjanst, fil: fil, mapp: mapp, GB: GB, MB: MB
  };
})();
