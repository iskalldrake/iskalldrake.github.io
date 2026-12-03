/* ============================================================
   uppdrag.js  -  Alla uppdrag i dojon
   ------------------------------------------------------------
   Ett uppdrag ser ut så här:
     {
       id: 'b1',                      // unikt namn
       spar: 'bash' | 'powershell' | 'git',
       balte: 0-6,                    // svårighet (vitt ... svart)
       titel, berattelse,             // det som visas överst
       skal: 'bash' | 'powershell',   // git-uppdragen väljer själv (se app.js)
       bygg: function (v, B) {...},   // ställer i ordning världen
       steg: [{ text, tips: [3 ledtrådar], klar: function (v, k) }],
       lardom: 'det viktigaste att komma ihåg'
     }

   klar(v, k) kollas efter varje kommando.
     v = världen just nu
     k = { res (svaret från senaste kommandot), info (vilka kommandon som kördes) }
   Vi kollar helst på LÄGET (finns filen? är repot pushat?) och inte
   på exakt vad man skrev. Det finns ju flera sätt att göra rätt.

   Text och tips kan vara en sträng, eller { bash: '...', powershell: '...' }
   när det ska stå olika saker i Ubuntu och Windows.
   ============================================================ */
(function (rot) {
  'use strict';
  var D = rot.DOJO = rot.DOJO || {};
  var FS = D.fs;
  var G = D.git;
  var U = D.uppdrag = {};

  // ---------- Hjälpare för kontrollerna ----------
  var H = U.hjalp = {};
  H.seg = function (v, p) { return D.varld.seg(v, p); };
  H.finns = function (v, p) { return FS.finns(v, H.seg(v, p)); };
  H.arMapp = function (v, p) { return FS.arMapp(v, H.seg(v, p)); };
  H.las = function (v, p) { return FS.las(v, H.seg(v, p)); };
  H.cwdAr = function (v, p) { var h = FS.hamta(v, H.seg(v, p)); return !!h && FS.sammaSeg(v, v.cwd, h.seg); };
  H.cwdI = function (v, p) { var h = FS.hamta(v, H.seg(v, p)); return !!h && FS.borjarMed(v, v.cwd, h.seg); };
  H.git = function (v, p) { var h = FS.hamta(v, H.seg(v, p)); return h ? G.info(v, h.seg) : null; };
  H.lista = function (v, p) { return (FS.lista(v, H.seg(v, p)) || []).map(function (x) { return x.namn; }); };
  // Körde man något av kommandona? (PowerShell-alias räknas: pwd = Get-Location)
  H.korde = function (k) {
    var namn = Array.prototype.slice.call(arguments, 1).map(function (n) { return n.toLowerCase(); });
    return k.info.kommandon.some(function (x) {
      var l = x.toLowerCase();
      var c = D.ps && D.ps.hitta(x);
      return namn.indexOf(l) >= 0 || (c && namn.indexOf(c.namn.toLowerCase()) >= 0);
    });
  };
  H.kordeGit = function (k, under) { return k.info.git.some(function (a) { return a[0] === under; }); };
  // Syns texten i utskriften från senaste kommandot?
  H.utskrift = function (k) { return k.res.rader.filter(function (r) { return r.typ === 'ut'; }).map(function (r) { return D.utanFarg(r.text); }).join('\n'); };

  // Väljer rätt text för skalet.
  U.text = function (x, v) {
    if (x && typeof x === 'object') return v.skal === 'powershell' ? x.powershell : x.bash;
    return x;
  };

  // Ett par vanliga GitHub-adresser
  var PRIVAT = 'git@github.com:iskalldrake/claude-ovningar.git';
  var PUBLIK = 'git@github.com:iskalldrake/iskalldrake.github.io.git';

  var BALTEN = U.balten = [
    { namn: 'Vitt bälte', farg: '#f4efe4' },
    { namn: 'Gult bälte', farg: '#e8c547' },
    { namn: 'Orange bälte', farg: '#e0873a' },
    { namn: 'Grönt bälte', farg: '#5c9a4a' },
    { namn: 'Blått bälte', farg: '#3d6fa8' },
    { namn: 'Brunt bälte', farg: '#7a4b2a' },
    { namn: 'Svart bälte', farg: '#1d1b19' }
  ];

  U.spar = {
    bash: { namn: 'Bash', under: 'Ubuntu-terminalen', skal: 'bash' },
    powershell: { namn: 'PowerShell', under: 'Windows-terminalen', skal: 'powershell' },
    git: { namn: 'Git', under: 'i båda terminalerna', skal: null }
  };

  var L = U.lista = [];

  // ============================================================
  //   BASH (Ubuntu)
  // ============================================================

  L.push({
    id: 'b1', spar: 'bash', balte: 0, skal: 'bash',
    titel: 'Var är jag?',
    berattelse: 'Välkommen till dojon! Första lektionen är den viktigaste: en terminal står alltid i en mapp. Innan du gör något, ta reda på var du är och vad som finns omkring dig.',
    bygg: function (v, B) {
      B.fil('~/Downloads/03-textaventyr.zip', '').fil('~/Documents/att-gora.txt', 'Plugga A+\nRinga pappa\n');
    },
    steg: [
      { text: 'Ta reda på vilken mapp du står i.', tips: ['Kommandot heter "print working directory".', 'Tre bokstäver: p, w, d.', 'pwd'],
        klar: function (v, k) { return H.korde(k, 'pwd'); } },
      { text: 'Se vad som finns i mappen.', tips: ['"list" förkortat.', 'Två bokstäver.', 'ls'],
        klar: function (v, k) { return H.korde(k, 'ls', 'll', 'dir', 'tree'); } },
      { text: 'Gå in i mappen Downloads.', tips: ['cd betyder "change directory".', 'Tänk på stora D! Linux skiljer på Downloads och downloads. Tryck Tab för att fylla i.', 'cd Downloads'],
        klar: function (v) { return H.cwdAr(v, '~/Downloads'); } },
      { text: 'Gå tillbaka till hemmappen.', tips: ['Två punkter betyder "mappen ovanför".', 'cd .. eller cd ~ fungerar. Bara cd utan något går också hem.', 'cd ..'],
        klar: function (v) { return H.cwdAr(v, '~'); } }
    ],
    lardom: 'pwd säger var du är, ls vad som finns, cd flyttar dig. Kolla alltid var du står innan du kör ett kommando.'
  });

  L.push({
    id: 'b2', spar: 'bash', balte: 0, skal: 'bash',
    titel: 'Bygg ett eget hörn',
    berattelse: 'En elev behöver en plats för sina anteckningar. Skapa en mapp och en fil, och skriv något i den. Utan att röra musen.',
    bygg: function () {},
    steg: [
      { text: 'Skapa en mapp som heter ovning i hemmappen.', tips: ['"make directory".', 'mkdir och sedan namnet.', 'mkdir ovning'],
        klar: function (v) { return H.arMapp(v, '~/ovning'); } },
      { text: 'Gå in i mappen ovning.', tips: ['Samma kommando som förra uppdraget.', 'cd och mappens namn.', 'cd ovning'],
        klar: function (v) { return H.cwdAr(v, '~/ovning'); } },
      { text: 'Skapa en fil som heter idag.txt och skriv något i den (vad som helst).', tips: ['echo skriver ut text. Med > efter hamnar texten i en fil i stället för på skärmen.', 'echo "texten" > filnamn', 'echo "Idag lärde jag mig terminalen" > idag.txt'],
        klar: function (v) { var t = H.las(v, '~/ovning/idag.txt'); return t !== null && t.trim() !== ''; } },
      { text: 'Lägg till en rad till i slutet av filen, utan att den första försvinner.', tips: ['Ett > ersätter allt. Två >> lägger till sist.', 'echo "..." >> idag.txt', 'echo "Och det var kul" >> idag.txt'],
        klar: function (v) { var t = H.las(v, '~/ovning/idag.txt'); return t !== null && t.trim().split('\n').length >= 2; } },
      { text: 'Visa vad som står i filen.', tips: ['Kommandot heter som ett djur.', 'cat och filnamnet.', 'cat idag.txt'],
        klar: function (v, k) { return H.korde(k, 'cat', 'less', 'more', 'head', 'tail') && /idag\.txt/.test(k.info.rad); } }
    ],
    lardom: 'mkdir skapar mappar. echo "text" > fil skriver (och ersätter), >> lägger till. cat visar.'
  });

  L.push({
    id: 'b3', spar: 'bash', balte: 1, skal: 'bash',
    titel: 'Städa Downloads',
    berattelse: 'Downloads är ett kaos. Sortera bilderna och dokumenten i egna mappar och släng skräpet. Jokertecknet * hjälper dig: *.jpg betyder "alla filer som slutar på .jpg".',
    bygg: function (v, B) {
      B.fil('~/Downloads/semester.jpg', 'JPG').fil('~/Downloads/katten.jpg', 'JPG').fil('~/Downloads/skarmbild.png', 'PNG')
        .fil('~/Downloads/kvitto.pdf', 'PDF').fil('~/Downloads/faktura-november.pdf', 'PDF')
        .fil('~/Downloads/install.tmp', 'skräp').fil('~/Downloads/gammal.tmp', 'skräp')
        .cd('~/Downloads');
    },
    steg: [
      { text: 'Skapa två mappar här i Downloads: bilder och dokument.', tips: ['mkdir kan ta flera namn på en gång.', 'mkdir namn1 namn2', 'mkdir bilder dokument'],
        klar: function (v) { return H.arMapp(v, '~/Downloads/bilder') && H.arMapp(v, '~/Downloads/dokument'); } },
      { text: 'Flytta alla bilder (.jpg och .png) till mappen bilder.', tips: ['mv flyttar. Sista ordet är vart.', 'mv kan ta flera filer, och * passar alla som slutar likadant.', 'mv *.jpg *.png bilder/'],
        klar: function (v) { return H.finns(v, '~/Downloads/bilder/semester.jpg') && H.finns(v, '~/Downloads/bilder/katten.jpg') && H.finns(v, '~/Downloads/bilder/skarmbild.png'); } },
      { text: 'Flytta alla pdf-filer till mappen dokument.', tips: ['Samma sak som med bilderna.', 'mv *.pdf ...', 'mv *.pdf dokument/'],
        klar: function (v) { return H.finns(v, '~/Downloads/dokument/kvitto.pdf') && H.finns(v, '~/Downloads/dokument/faktura-november.pdf'); } },
      { text: 'Ta bort alla .tmp-filer.', tips: ['rm tar bort. Det finns ingen papperskorg, så kolla först med ls *.tmp vad som kommer försvinna.', 'rm och ett mönster med *.', 'rm *.tmp'],
        klar: function (v) { return !H.finns(v, '~/Downloads/install.tmp') && !H.finns(v, '~/Downloads/gammal.tmp') && H.arMapp(v, '~/Downloads/bilder'); } }
    ],
    lardom: '* betyder "vad som helst". Kör ls med mönstret först (ls *.tmp) för att se vad rm kommer ta bort. rm går inte att ångra.'
  });

  L.push({
    id: 'b4', spar: 'bash', balte: 1, skal: 'bash',
    titel: 'De dolda filerna',
    berattelse: 'Mäster Uv har gömt ett lösenord i mappen hemligt. Men ls visar ingenting! I Linux är filer som börjar med en punkt dolda. Hitta lösenordet och skriv det i filen ~/svar.txt.',
    bygg: function (v, B) { B.mapp('~/hemligt').fil('~/hemligt/.nyckel', 'Lösenordet är: tranbär\n'); },
    steg: [
      { text: 'Gå in i mappen hemligt och lista ALLA filer där, även de dolda.', tips: ['ls har en flagga för "all".', 'ls -a (eller ls -la för detaljer)', 'cd hemligt  och sedan  ls -a'],
        klar: function (v, k) { return H.cwdI(v, '~/hemligt') && H.korde(k, 'ls', 'll') && /-\w*a/.test(k.info.rad) || H.korde(k, 'll'); } },
      { text: 'Läs den dolda filen.', tips: ['Dolda filer läses precis som vanliga.', 'cat och filnamnet, med punkten först.', 'cat .nyckel'],
        klar: function (v, k) { return /tranbär/.test(H.utskrift(k)); } },
      { text: 'Skriv lösenordet (bara ordet) i filen svar.txt i hemmappen.', tips: ['~ betyder hemmappen, var du än står.', 'echo ord > ~/svar.txt', 'echo tranbär > ~/svar.txt'],
        klar: function (v) { var t = H.las(v, '~/svar.txt'); return t !== null && /tranbär/i.test(t); } }
    ],
    lardom: 'Filer som börjar med punkt är dolda i Linux (.bashrc, .git, .gitignore). ls -a visar dem.'
  });

  L.push({
    id: 'b5', spar: 'bash', balte: 2, skal: 'bash',
    titel: 'Zippen från tråden',
    berattelse: 'Du har fått 03-textaventyr.zip och den ligger i ~/Downloads. Zippen har en claude-ovningar-mapp överst, så den ska packas upp i mappen OVANFÖR repot, alltså i hemmappen. Precis som du gör på riktigt.',
    bygg: function (v, B) {
      B.fil('claude-ovningar/README.md', '# Claude Övningar\n').fil('claude-ovningar/projekt/03-textaventyr/README.md', '# Textäventyr (gammal)\n');
      B.zip('~/Downloads/03-textaventyr.zip', {
        'claude-ovningar/': '', 'claude-ovningar/projekt/': '', 'claude-ovningar/projekt/03-textaventyr/': '',
        'claude-ovningar/projekt/03-textaventyr/README.md': '# Textäventyr\nNy version med fler rum.\n',
        'claude-ovningar/projekt/03-textaventyr/aventyr.py': '# Felsökningsäventyret\nprint("Välkommen till serverrummet!")\n'
      });
      B.cd('~/Downloads');
    },
    steg: [
      { text: 'Gå till hemmappen (mappen ovanför repot claude-ovningar).', tips: ['Mappen ovanför repot är där claude-ovningar ligger.', 'Hemmappen heter ~', 'cd ~'],
        klar: function (v) { return H.cwdAr(v, '~'); } },
      { text: 'Packa upp zippen här, så att filerna hamnar i ~/claude-ovningar/projekt/03-textaventyr.', tips: ['Kommandot heter unzip. Zippen ligger i ~/Downloads.', 'Filerna finns redan, så unzip vill fråga om den får skriva över. Lägg till -o (overwrite).', 'unzip -o ~/Downloads/03-textaventyr.zip'],
        klar: function (v) { var t = H.las(v, 'claude-ovningar/projekt/03-textaventyr/aventyr.py'); return t !== null && /serverrummet/.test(t) && !H.finns(v, 'claude-ovningar/claude-ovningar'); } },
      { text: 'Kolla att filerna kom rätt: lista innehållet i projektmappen.', tips: ['ls kan få en sökväg.', 'ls claude-ovningar/projekt/03-textaventyr', 'ls claude-ovningar/projekt/03-textaventyr'],
        klar: function (v, k) { return H.korde(k, 'ls', 'll', 'tree', 'find') && /aventyr\.py/.test(H.utskrift(k)); } }
    ],
    lardom: 'Zippar från tråden har claude-ovningar överst. Stå i mappen ovanför (cd ~) och kör unzip -o ~/Downloads/X.zip. Kolla med ls efteråt.'
  });

  var SYSLOG = [
    'Nov 13 08:01:12 ubuntu systemd[1]: Started Daily apt download activities.',
    'Nov 13 08:02:40 ubuntu NetworkManager[812]: <info> wlp99s0: connected',
    'Nov 13 08:05:03 ubuntu kernel: ERROR usb 1-3: device descriptor read/64, error -71',
    'Nov 13 08:05:04 ubuntu kernel: usb 1-3: new high-speed USB device number 5',
    'Nov 13 09:14:55 ubuntu gnome-shell[1402]: Error: could not load extension',
    'Nov 13 09:30:00 ubuntu CRON[2201]: (hannes) CMD (backup.sh)',
    'Nov 13 10:11:21 ubuntu NetworkManager[812]: <warn> wlp99s0: DHCP timeout',
    'Nov 13 10:11:25 ubuntu NetworkManager[812]: error: wlp99s0 lost connection',
    'Nov 13 10:12:02 ubuntu NetworkManager[812]: <info> wlp99s0: connected',
    'Nov 13 12:00:00 ubuntu systemd[1]: Starting Clean temp files...',
    'Nov 13 13:45:10 ubuntu firefox[3320]: ERROR: GPU process crashed',
    'Nov 13 14:02:33 ubuntu systemd[1]: Finished Clean temp files.'
  ];
  L.push({
    id: 'b6', spar: 'bash', balte: 3, skal: 'bash',
    titel: 'Spårhunden i loggen',
    berattelse: 'Datorn har krånglat och du har fått en logg. Som IT-support letar man efter felen. Ordet error står ibland med stora och ibland med små bokstäver.',
    bygg: function (v, B) { B.fil('~/loggar/syslog.txt', SYSLOG.join('\n') + '\n').cd('~/loggar'); },
    steg: [
      { text: 'Visa alla rader i syslog.txt som innehåller error, oavsett stora eller små bokstäver.', tips: ['grep letar efter text i filer.', '-i betyder "ignore case" (strunta i stora/små).', 'grep -i error syslog.txt'],
        klar: function (v, k) { return H.korde(k, 'grep') && (H.utskrift(k).match(/GPU process crashed/) || []).length > 0 && /DHCP|lost connection/.test(H.utskrift(k)); } },
      { text: 'Räkna hur många sådana rader det finns. Låt datorn räkna!', tips: ['Skicka grep-resultatet vidare till ett räkne-kommando med |', 'wc -l räknar rader. (grep -c gör också det.)', 'grep -i error syslog.txt | wc -l'],
        klar: function (v, k) { return H.utskrift(k).split('\n').some(function (r) { return r.trim() === '4' || /:4$/.test(r.trim()); }); } },
      { text: 'Spara alla felrader i en ny fil som heter fel.txt.', tips: ['> skickar utdata till en fil i stället för skärmen.', 'grep ... > fel.txt', 'grep -i error syslog.txt > fel.txt'],
        klar: function (v) { var t = H.las(v, '~/loggar/fel.txt'); return t !== null && t.trim().split('\n').length === 4 && /GPU/.test(t); } },
      { text: 'Visa bara de tre sista raderna i syslog.txt (det senaste som hänt).', tips: ['Motsatsen till head.', 'tail -n och ett tal.', 'tail -n 3 syslog.txt'],
        klar: function (v, k) { var u = H.utskrift(k); return H.korde(k, 'tail') && /Finished Clean/.test(u) && !/08:01/.test(u); } }
    ],
    lardom: 'grep -i hittar text oavsett stora/små. | skickar vidare, wc -l räknar, > sparar till fil, tail visar slutet.'
  });

  var BESOK = ['Anna', 'Bo', 'Anna', 'Cecilia', 'Bo', 'Anna', 'David', 'Cecilia', 'Anna', 'Bo', 'Erik', 'Anna'];
  L.push({
    id: 'b7', spar: 'bash', balte: 4, skal: 'bash',
    titel: 'Rör-mästaren',
    berattelse: 'I besok.txt står ett namn för varje gång någon ringt supporten. Vem ringer oftast? Bygg ett rör av små kommandon, ett i taget. Det är så Linux-folk löser nästan allt.',
    bygg: function (v, B) { B.fil('~/besok.txt', BESOK.join('\n') + '\n'); },
    steg: [
      { text: 'Visa namnen sorterade i bokstavsordning.', tips: ['Det finns ett kommando som heter sort.', 'sort besok.txt', 'sort besok.txt'],
        klar: function (v, k) { return H.korde(k, 'sort') && /^Anna\nAnna/.test(H.utskrift(k)); } },
      { text: 'Räkna hur många gånger varje namn finns.', tips: ['uniq slår ihop rader som står efter varandra. -c räknar dem. Därför måste man sortera först.', 'sort besok.txt | uniq -c', 'sort besok.txt | uniq -c'],
        klar: function (v, k) { return H.korde(k, 'uniq') && /5 Anna/.test(H.utskrift(k)); } },
      { text: 'Sortera så att den som ringt flest gånger står först, och visa bara den raden.', tips: ['sort -n sorterar som tal, -r vänder ordningen. head -n 1 visar första raden.', 'Lägg till | sort -rn | head -n 1 sist.', 'sort besok.txt | uniq -c | sort -rn | head -n 1'],
        klar: function (v, k) { var u = H.utskrift(k).trim(); return /5 Anna$/.test(u) && u.split('\n').length === 1; } },
      { text: 'Skriv vinnarens namn i filen vinnare.txt.', tips: ['echo namn > fil', 'echo Anna > vinnare.txt', 'echo Anna > vinnare.txt'],
        klar: function (v) { var t = H.las(v, '~/vinnare.txt'); return t !== null && /anna/i.test(t); } }
    ],
    lardom: 'Små kommandon i ett rör: sort | uniq -c | sort -rn | head. Bygg röret ett steg i taget och kolla resultatet varje gång.'
  });

  // ============================================================
  //   POWERSHELL (Windows)
  // ============================================================

  L.push({
    id: 'p1', spar: 'powershell', balte: 0, skal: 'powershell',
    titel: 'Var är jag?',
    berattelse: 'Samma första lektion, men i Windows. PowerShell startar i din hemmapp på C:. Dina repon ligger på D:. Hitta dit.',
    bygg: function (v, B) { B.fil('claude-ovningar/README.md', '# Claude Övningar\n').fil('iskalldrake.github.io/index.html', '<h1>Hannes</h1>\n'); },
    steg: [
      { text: 'Ta reda på vilken mapp du står i.', tips: ['Det fullständiga namnet är Get-Location.', 'pwd fungerar också (det är en förkortning, ett alias).', 'Get-Location'],
        klar: function (v, k) { return H.korde(k, 'Get-Location'); } },
      { text: 'Se vad som finns här.', tips: ['Get-ChildItem listar. ls och dir är förkortningar.', 'ls', 'Get-ChildItem'],
        klar: function (v, k) { return H.korde(k, 'Get-ChildItem'); } },
      { text: 'Byt till enheten D:', tips: ['cd fungerar med enheter också.', 'cd D:\\  (eller bara skriv D: och Enter)', 'cd D:\\'],
        klar: function (v) { return v.cwd.length === 1 && v.cwd[0] === 'D:'; } },
      { text: 'Gå in i mappen claude-ovningar.', tips: ['Skriv cd cl och tryck Tab, så fylls resten i.', 'cd och mappens namn.', 'cd claude-ovningar'],
        klar: function (v) { return H.cwdAr(v, 'claude-ovningar'); } }
    ],
    lardom: 'Get-Location (pwd), Get-ChildItem (ls), Set-Location (cd). Byt enhet med cd D:\\. Tab fyller i namn åt dig.'
  });

  L.push({
    id: 'p2', spar: 'powershell', balte: 0, skal: 'powershell',
    titel: 'Skapa och skriv',
    berattelse: 'Gör en övningsmapp på D: och en fil med lite text. PowerShell har långa men tydliga namn: Verb-Substantiv, som New-Item och Get-Content.',
    bygg: function (v, B) { B.cd('.'); },
    steg: [
      { text: 'Skapa mappen ovning här på D:\\', tips: ['mkdir fungerar i PowerShell också.', 'Långa sättet: New-Item -ItemType Directory ovning', 'mkdir ovning'],
        klar: function (v) { return H.arMapp(v, 'ovning'); } },
      { text: 'Gå in i ovning och skapa en tom fil som heter idag.txt.', tips: ['Först cd, sedan New-Item.', 'touch finns inte i Windows. New-Item skapar filer.', 'cd ovning  och sedan  New-Item idag.txt'],
        klar: function (v) { return H.finns(v, 'ovning/idag.txt'); } },
      { text: 'Skriv en rad text i filen.', tips: ['Set-Content skriver text till en fil.', 'Set-Content filnamn "text"', 'Set-Content idag.txt "Idag lärde jag mig PowerShell"'],
        klar: function (v) { var t = H.las(v, 'ovning/idag.txt'); return t !== null && t.trim() !== ''; } },
      { text: 'Lägg till en rad till utan att den första försvinner.', tips: ['Set-Content ersätter allt. Det finns ett annat som lägger till.', 'Add-Content', 'Add-Content idag.txt "Och det var kul"'],
        klar: function (v) { var t = H.las(v, 'ovning/idag.txt'); return t !== null && t.trim().split('\n').length >= 2; } },
      { text: 'Visa vad som står i filen.', tips: ['Get + Content.', 'cat fungerar som förkortning.', 'Get-Content idag.txt'],
        klar: function (v, k) { return H.korde(k, 'Get-Content') && /idag/i.test(k.info.rad); } }
    ],
    lardom: 'New-Item skapar, Set-Content skriver (ersätter), Add-Content lägger till, Get-Content visar.'
  });

  L.push({
    id: 'p3', spar: 'powershell', balte: 1, skal: 'powershell',
    titel: 'Säkerhetskopian',
    berattelse: 'Innan du ändrar i filsorteraren vill du ha en säkerhetskopia av hela projektmappen. Men akta dig: Copy-Item har en fälla för mappar.',
    bygg: function (v, B) {
      B.fil('claude-ovningar/projekt/01-filsorterare/sortera.py', 'import os\n# sorterar filer\n')
        .fil('claude-ovningar/projekt/01-filsorterare/README.md', '# Filsorterare\n')
        .fil('claude-ovningar/projekt/01-filsorterare/skapa_testfiler.py', 'print("testfiler")\n')
        .mapp('backup').cd('.');
    },
    steg: [
      { text: 'Kopiera hela mappen claude-ovningar\\projekt\\01-filsorterare till D:\\backup, med alla filer i.', tips: ['Copy-Item kopierar. Första ordet vad, andra vart.', 'Utan -Recurse kopieras bara en tom mapp!', 'Copy-Item claude-ovningar\\projekt\\01-filsorterare backup -Recurse'],
        klar: function (v) { return H.finns(v, 'backup/01-filsorterare/sortera.py') && H.finns(v, 'backup/01-filsorterare/README.md'); } },
      { text: 'Döp om kopian av sortera.py i backup-mappen till sortera-gammal.py.', tips: ['Rename-Item byter namn.', 'Rename-Item sökväg nyttnamn (bara namnet, ingen mapp i det nya).', 'Rename-Item backup\\01-filsorterare\\sortera.py sortera-gammal.py'],
        klar: function (v) { return H.finns(v, 'backup/01-filsorterare/sortera-gammal.py') && !H.finns(v, 'backup/01-filsorterare/sortera.py') && H.finns(v, 'claude-ovningar/projekt/01-filsorterare/sortera.py'); } },
      { text: 'Kolla att originalet är orört: finns sortera.py kvar i projektet? Fråga med Test-Path.', tips: ['Test-Path svarar True eller False.', 'Test-Path och sökvägen.', 'Test-Path claude-ovningar\\projekt\\01-filsorterare\\sortera.py'],
        klar: function (v, k) { return H.korde(k, 'Test-Path') && /True/.test(H.utskrift(k)); } }
    ],
    lardom: 'Copy-Item mapp mål -Recurse. Utan -Recurse blir det en tom mapp. Rename-Item byter bara namn, Move-Item flyttar.'
  });

  L.push({
    id: 'p4', spar: 'powershell', balte: 2, skal: 'powershell',
    titel: 'Zippen hamnar rätt',
    berattelse: 'Du har fått 24-natverkslabbet.zip. Den ligger i $HOME\\Downloads och har claude-ovningar överst. Den ska packas upp från D:\\ så att filerna hamnar i ditt repo. Det är lätt att råka få en extra mapp, D:\\24-natverkslabbet\\claude-ovningar\\... Undvik det!',
    bygg: function (v, B) {
      B.fil('claude-ovningar/README.md', '# Claude Övningar\n').fil('claude-ovningar/projekt/24-natverkslabbet/README.md', '# Nätverkslabbet (gammal)\n');
      B.zip('~/Downloads/24-natverkslabbet.zip', {
        'claude-ovningar/': '', 'claude-ovningar/projekt/': '', 'claude-ovningar/projekt/24-natverkslabbet/': '',
        'claude-ovningar/projekt/24-natverkslabbet/README.md': '# Nätverkslabbet\nNy version.\n',
        'claude-ovningar/projekt/24-natverkslabbet/index.html': '<h1>Nätverkslabbet</h1>\n'
      });
    },
    steg: [
      { text: 'Gå till D:\\ (mappen ovanför repot).', tips: ['Repot är D:\\claude-ovningar, och mappen ovanför är D:\\', 'cd och enheten.', 'cd D:\\'],
        klar: function (v) { return v.cwd.length === 1 && v.cwd[0] === 'D:'; } },
      { text: 'Packa upp zippen HÄR (punkt betyder här), och skriv över filerna som redan finns.', tips: ['Expand-Archive -Path ... Kom ihåg att $HOME är C:\\Users\\hannes.', 'Med -DestinationPath . hamnar det här, och -Force skriver över.', 'Expand-Archive -Path $HOME\\Downloads\\24-natverkslabbet.zip -DestinationPath . -Force'],
        klar: function (v) { var t = H.las(v, 'claude-ovningar/projekt/24-natverkslabbet/index.html'); return t !== null && /Nätverkslabbet/.test(t); } },
      { text: 'Se till att det inte finns någon felplacerad extra mapp, D:\\24-natverkslabbet eller D:\\claude-ovningar\\claude-ovningar. (Ta bort den om den finns.) Lista sedan D:\\ för att kontrollera.', tips: ['ls visar vad som finns på D:\\', 'Om något hamnade fel: rm mappen -Recurse', 'ls'],
        klar: function (v, k) { return !H.finns(v, '24-natverkslabbet') && !H.finns(v, 'claude-ovningar/claude-ovningar') && H.korde(k, 'Get-ChildItem'); } }
    ],
    lardom: 'Stå på D:\\ och kör  Expand-Archive -Path $HOME\\Downloads\\X.zip -DestinationPath . -Force  med namngivna parametrar. Utan -DestinationPath blir det en extra mapp.'
  });

  L.push({
    id: 'p5', spar: 'powershell', balte: 3, skal: 'powershell',
    titel: 'Leta i anteckningarna',
    berattelse: 'Någonstans i anteckningarna har du skrivit ordet HEMLIGT. Var? Get-ChildItem kan leta i alla undermappar, och Select-String kan leta i filerna.',
    bygg: function (v, B) {
      B.fil('claude-ovningar/anteckningar/git.md', '# Git\ngit add\ngit commit\n')
        .fil('claude-ovningar/anteckningar/terminal.md', '# Terminal\nls och cd\n')
        .fil('claude-ovningar/anteckningar/aplus/framsteg.md', '# Framsteg\nKapitel 1 klart\n')
        .fil('claude-ovningar/anteckningar/aplus/fragebank.md', '# Frågebank\nVad är DHCP?\nHEMLIGT: wifi-lösenordet står på routern\n')
        .fil('claude-ovningar/projekt/01-filsorterare/README.md', '# Filsorterare\n')
        .fil('claude-ovningar/projekt/01-filsorterare/sortera.py', 'import os\n')
        .cd('claude-ovningar');
    },
    steg: [
      { text: 'Lista alla .md-filer i claude-ovningar och alla undermappar.', tips: ['Get-ChildItem har -Recurse (leta nedåt) och -Filter.', 'ls -Recurse -Filter ...', 'Get-ChildItem -Recurse -Filter *.md'],
        klar: function (v, k) { return H.korde(k, 'Get-ChildItem') && /fragebank\.md/.test(H.utskrift(k)) && /git\.md/.test(H.utskrift(k)); } },
      { text: 'Räkna hur många .md-filer det är.', tips: ['Skicka listan vidare till Measure-Object.', '... | Measure-Object', 'Get-ChildItem -Recurse -Filter *.md | Measure-Object'],
        klar: function (v, k) { return H.korde(k, 'Measure-Object') && /Count\s*:\s*5/.test(H.utskrift(k)); } },
      { text: 'Hitta vilken fil som innehåller ordet HEMLIGT.', tips: ['Skicka filerna vidare till Select-String.', '... | Select-String HEMLIGT', 'Get-ChildItem -Recurse -Filter *.md | Select-String HEMLIGT'],
        klar: function (v, k) { return H.korde(k, 'Select-String') && /fragebank\.md:\d+:HEMLIGT/.test(H.utskrift(k)); } },
      { text: 'Skriv filens namn (fragebank.md eller hela sökvägen) i D:\\svar.txt.', tips: ['Set-Content skriver till en fil.', 'Set-Content D:\\svar.txt "namnet"', 'Set-Content D:\\svar.txt "fragebank.md"'],
        klar: function (v) { var t = FS.las(v, ['D:', 'svar.txt']); return t !== null && /fragebank/i.test(t); } }
    ],
    lardom: 'Get-ChildItem -Recurse -Filter *.md hittar filer. | Select-String ord letar i dem. | Measure-Object räknar.'
  });

  L.push({
    id: 'p6', spar: 'powershell', balte: 4, skal: 'powershell',
    titel: 'Objekt i röret',
    berattelse: 'I PowerShell skickar röret objekt, inte text. Varje fil har egenskaper som Name och Length (storlek i byte). Med Where-Object och $_ kan du välja ut precis det du vill. Mappen bilder är full, gör plats!',
    bygg: function (v, B) {
      B.storFil('bilder/semester-hd.jpg', 2400000).storFil('bilder/video.mp4', 5200000).storFil('bilder/katten.jpg', 350000)
        .storFil('bilder/tumnagel1.jpg', 800).storFil('bilder/tumnagel2.jpg', 650).fil('bilder/tom.txt', '')
        .storFil('bilder/logga.png', 48000).cd('bilder');
    },
    steg: [
      { text: 'Visa filerna sorterade efter storlek, störst först.', tips: ['Sort-Object sorterar på en egenskap.', 'ls | Sort-Object Length ...', 'ls | Sort-Object Length -Descending'],
        klar: function (v, k) { return H.korde(k, 'Sort-Object') && /video\.mp4[\s\S]*semester-hd\.jpg[\s\S]*katten\.jpg/.test(H.utskrift(k)); } },
      { text: 'Visa bara filerna som är större än 1 MB.', tips: ['Where-Object { villkor }. $_ är filen som granskas.', '$_.Length -gt 1MB  (gt = greater than)', 'ls | Where-Object { $_.Length -gt 1MB }'],
        klar: function (v, k) { var u = H.utskrift(k); return H.korde(k, 'Where-Object') && /video\.mp4/.test(u) && /semester-hd/.test(u) && !/katten/.test(u); } },
      { text: 'Räkna ut hur många byte alla filer tar tillsammans.', tips: ['Measure-Object kan räkna summan av en egenskap.', '... | Measure-Object Length -Sum', 'ls | Measure-Object Length -Sum'],
        klar: function (v, k) { return H.korde(k, 'Measure-Object') && /Sum\s*:\s*7999450/.test(H.utskrift(k).replace(/\s(?=\d{3}\b)/g, '')); } },
      { text: 'Ta bort alla filer som är mindre än 1 KB, med ett enda rör.', tips: ['Välj ut med Where-Object och skicka vidare till Remove-Item.', '$_.Length -lt 1KB  (lt = less than)', 'ls | Where-Object { $_.Length -lt 1KB } | Remove-Item'],
        klar: function (v) { return !H.finns(v, 'bilder/tumnagel1.jpg') && !H.finns(v, 'bilder/tumnagel2.jpg') && !H.finns(v, 'bilder/tom.txt') && H.finns(v, 'bilder/katten.jpg') && H.finns(v, 'bilder/logga.png'); } }
    ],
    lardom: 'I PowerShell är $_ objektet i röret. $_.Length, $_.Name, $_.Extension. -gt -lt -eq jämför. 1KB och 1MB förstås direkt.'
  });

  // ============================================================
  //   GIT (båda terminalerna)
  // ============================================================

  // Skapar ett repo med en första commit. Används av flera uppdrag.
  function repoMedCommit(B, mapp, filer, medd) {
    Object.keys(filer).forEach(function (f) { B.fil(mapp + '/' + f, filer[f]); });
    B.cd(mapp).kor('git init').kor('git add .').kor('git commit -m "' + (medd || 'Första commit') + '"');
  }
  // Ett repo som är klonat från "GitHub".
  function klonat(B, url, mapp, filer) {
    B.github(url).githubCommit(url, 'Första commit', filer);
    B.cd('.').kor('git clone ' + url + ' ' + mapp).cd(mapp);
  }

  L.push({
    id: 'g1', spar: 'git', balte: 0,
    titel: 'Ditt första repo',
    berattelse: 'Ett repo (repository) är en mapp där git håller koll på alla ändringar. Mappen dagbok har två filer. Gör den till ett repo och spara en första bild (commit) av den.',
    bygg: function (v, B) { B.fil('dagbok/mandag.txt', 'Idag började jag i dojon.\n').fil('dagbok/tisdag.txt', 'Idag lärde jag mig git.\n'); },
    steg: [
      { text: 'Gå in i mappen dagbok.', tips: ['cd', 'cd och namnet.', 'cd dagbok'],
        klar: function (v) { return H.cwdAr(v, 'dagbok'); } },
      { text: 'Gör mappen till ett git-repo.', tips: ['git + "initialize".', 'git init', 'git init'],
        klar: function (v) { return !!H.git(v, 'dagbok'); } },
      { text: 'Fråga git hur läget är.', tips: ['Det kommando du kommer köra oftast av alla.', 'git status', 'git status'],
        klar: function (v, k) { return H.kordeGit(k, 'status'); } },
      { text: 'Lägg båda filerna i staging (lådan för nästa commit).', tips: ['git add lägger i staging. En punkt betyder "allt här".', 'git add .', 'git add .'],
        klar: function (v) { var g = H.git(v, 'dagbok'); return g && (g.staged.length >= 2 || g.antalCommits > 0); } },
      { text: 'Gör en commit med ett meddelande som säger vad du gjort.', tips: ['git commit -m "meddelande"', 'Meddelandet står inom citattecken.', 'git commit -m "Första dagboksanteckningarna"'],
        klar: function (v) { var g = H.git(v, 'dagbok'); return g && g.antalCommits >= 1 && g.rent; } }
    ],
    lardom: 'git init en gång per repo. Sedan: git status, git add, git commit -m "...". Kör git status ofta!'
  });

  L.push({
    id: 'g2', spar: 'git', balte: 0,
    titel: 'De tre lådorna',
    berattelse: 'Git har tre platser: arbetsmappen (dina filer), staging (det du valt ut) och commits (sparade bilder). Följ en ändring hela vägen och titta i panelen "Bakom kulisserna" hur den flyttar mellan lådorna.',
    bygg: function (v, B) { repoMedCommit(B, 'dagbok', { 'mandag.txt': 'Idag började jag i dojon.\n', 'att-gora.txt': 'Plugga A+\n' }); },
    steg: [
      { text: 'Lägg till en rad i att-gora.txt (vad som helst).', tips: [{ bash: 'echo "text" >> fil lägger till en rad. Du kan också öppna filen med nano att-gora.txt', powershell: 'Add-Content fil "text" lägger till en rad. Du kan också öppna filen med notepad att-gora.txt' }, { bash: 'echo "..." >> att-gora.txt', powershell: 'Add-Content att-gora.txt "..."' }, { bash: 'echo "Öva git" >> att-gora.txt', powershell: 'Add-Content att-gora.txt "Öva git"' }],
        klar: function (v) { var g = H.git(v, 'dagbok'); return g && (g.andrade.indexOf('att-gora.txt') >= 0 || g.staged.indexOf('att-gora.txt') >= 0 || g.antalCommits >= 2); } },
      { text: 'Se exakt vad som ändrats, rad för rad.', tips: ['git kan visa skillnaden (difference).', 'git diff', 'git diff'],
        klar: function (v, k) { return H.kordeGit(k, 'diff'); } },
      { text: 'Lägg ändringen i staging.', tips: ['git add och filnamnet.', 'git add att-gora.txt', 'git add att-gora.txt'],
        klar: function (v) { var g = H.git(v, 'dagbok'); return g && (g.staged.indexOf('att-gora.txt') >= 0 || g.antalCommits >= 2); } },
      { text: 'Gör en commit.', tips: ['git commit -m "..."', 'Skriv vad du gjorde i meddelandet.', 'git commit -m "Lade till en uppgift"'],
        klar: function (v) { var g = H.git(v, 'dagbok'); return g && g.antalCommits >= 2 && g.rent; } },
      { text: 'Titta på historiken.', tips: ['git log visar alla commits, nyast först.', 'git log --oneline gör den kortare.', 'git log --oneline'],
        klar: function (v, k) { return H.kordeGit(k, 'log'); } }
    ],
    lardom: 'Arbetsmapp --git add--> staging --git commit--> historik. git diff visar vad som ändrats men inte är i staging än.'
  });

  L.push({
    id: 'g3', spar: 'git', balte: 1,
    titel: 'Ångra-knappen',
    berattelse: 'Oj. Någon (du, sent i går) har skrivit skräp i README.md, och en fil som heter oops.txt råkade hamna i staging. Inget av det är committat än, så det går att ångra.',
    bygg: function (v, B) {
      repoMedCommit(B, 'hemsida', { 'README.md': '# Min hemsida\nOm mig och mina projekt.\n', 'index.html': '<h1>Hej</h1>\n' });
      B.fil('hemsida/README.md', 'asdfghjkl\nfel fel fel\n').fil('hemsida/oops.txt', 'råkade spara\n').kor('git add oops.txt');
    },
    steg: [
      { text: 'Kolla läget så att du ser vad som är fel.', tips: ['git status', 'git status', 'git status'],
        klar: function (v, k) { return H.kordeGit(k, 'status'); } },
      { text: 'Få tillbaka README.md som den var i senaste commit.', tips: ['git status visar själv kommandot för att ångra (discard) ändringar.', 'git restore och filnamnet.', 'git restore README.md'],
        klar: function (v) { var t = H.las(v, 'hemsida/README.md'); return t !== null && /Om mig/.test(t); } },
      { text: 'Plocka ut oops.txt ur staging (utan att committa).', tips: ['git status visar hur: "use git restore --staged <file> to unstage".', 'git restore --staged ...', 'git restore --staged oops.txt'],
        klar: function (v) { var g = H.git(v, 'hemsida'); return g && g.staged.indexOf('oops.txt') < 0 && g.antalCommits === 1; } },
      { text: 'Ta bort filen oops.txt helt.', tips: [{ bash: 'rm', powershell: 'Remove-Item (eller rm)' }, 'rm och filnamnet.', 'rm oops.txt'],
        klar: function (v) { var g = H.git(v, 'hemsida'); return !H.finns(v, 'hemsida/oops.txt') && g && g.rent; } }
    ],
    lardom: 'git restore fil = släng ändringarna i filen. git restore --staged fil = plocka ut ur staging. Läs git status, den visar kommandona!'
  });

  L.push({
    id: 'g4', spar: 'git', balte: 1,
    titel: 'Vilket repo står jag i?',
    berattelse: 'Du har två repon bredvid varandra: claude-ovningar (PRIVAT, all övningskod) och iskalldrake.github.io (PUBLIKT, din hemsida som alla kan se). Du har ändrat index.html på hemsidan och vill pusha det. Men terminalen står just nu i det privata repot. Kolla innan du pushar!',
    bygg: function (v, B) {
      klonat(B, PUBLIK, 'iskalldrake.github.io', { 'index.html': '<h1>Hannes</h1>\n<p>Portfölj</p>\n', 'style.css': 'body { color: black; }\n' });
      klonat(B, PRIVAT, 'claude-ovningar', { 'README.md': '# Claude Övningar\n', 'anteckningar/hemligt.md': 'Privat anteckning\n' });
      B.fil('iskalldrake.github.io/index.html', '<h1>Hannes</h1>\n<p>Portfölj</p>\n<p>Nytt projekt: Terminal-dojon!</p>\n');
      B.fil('claude-ovningar/projekt/25-terminal-dojo/README.md', '# Terminal-dojon\n');
      B.cd('claude-ovningar');
    },
    steg: [
      { text: 'Kolla vilken mapp du står i.', tips: [{ bash: 'pwd', powershell: 'Get-Location (eller pwd)' }, 'Samma som första uppdraget.', { bash: 'pwd', powershell: 'pwd' }],
        klar: function (v, k) { return H.korde(k, 'pwd', 'Get-Location'); } },
      { text: 'Kolla vart repot pushar (vilken GitHub-adress det är kopplat till).', tips: ['git remote visar kopplingen. -v visar adressen.', 'git remote -v', 'git remote -v'],
        klar: function (v, k) { return H.kordeGit(k, 'remote'); } },
      { text: 'Det här var fel repo! Gå till iskalldrake.github.io (som ligger bredvid).', tips: ['Bredvid = gå upp ett steg och sedan in i den andra mappen.', 'cd ../iskalldrake.github.io', { bash: 'cd ../iskalldrake.github.io', powershell: 'cd ..\\iskalldrake.github.io' }],
        klar: function (v) { return H.cwdI(v, 'iskalldrake.github.io'); } },
      { text: 'Kolla igen med git remote -v att det är det publika repot.', tips: ['Samma kommando som nyss.', 'git remote -v', 'git remote -v'],
        klar: function (v, k) { return H.kordeGit(k, 'remote') && H.cwdI(v, 'iskalldrake.github.io'); } },
      { text: 'Committa ändringen i index.html och pusha den till GitHub.', tips: ['Tre steg: add, commit, push.', 'git add index.html, git commit -m "...", git push', 'git add index.html && git commit -m "Nytt projekt på hemsidan" && git push'],
        klar: function (v) { var g = H.git(v, 'iskalldrake.github.io'), p = H.git(v, 'claude-ovningar'); return g && g.pushat && g.antalCommits >= 2 && /dojon/i.test(g.trad['index.html'] || '') && p.antalCommits === 1; } }
    ],
    lardom: 'Före varje push: pwd och git remote -v. Då vet du vilket repo du står i och vart det går. Det privata ska aldrig till det publika.'
  });

  L.push({
    id: 'g5', spar: 'git', balte: 2,
    titel: 'Första push',
    berattelse: 'Du har ett repo med commits på datorn, och du har skapat ett tomt repo på GitHub. Nu ska de kopplas ihop, så att dina commits hamnar på GitHub.',
    bygg: function (v, B) {
      repoMedCommit(B, 'terminal-dojo', { 'README.md': '# Terminal-dojon\n', 'index.html': '<h1>Dojo</h1>\n' });
      B.github('git@github.com:iskalldrake/terminal-dojo.git');
    },
    steg: [
      { text: 'Koppla repot till GitHub. Adressen är git@github.com:iskalldrake/terminal-dojo.git och kopplingen ska heta origin.', tips: ['git remote add <namn> <adress>', 'Namnet är origin.', 'git remote add origin git@github.com:iskalldrake/terminal-dojo.git'],
        klar: function (v) { var g = H.git(v, 'terminal-dojo'); return g && g.fjarrFinns; } },
      { text: 'Pusha grenen main och säg åt git att komma ihåg vart den ska.', tips: ['Prova bara git push först, och läs felmeddelandet!', '-u betyder "kom ihåg" (set upstream).', 'git push -u origin main'],
        klar: function (v) { var g = H.git(v, 'terminal-dojo'); return g && g.pushat && g.uppstrom === 'origin/main'; } },
      { text: 'Ändra i README.md, committa, och pusha igen. Nu räcker det med git push.', tips: [{ bash: 'echo "..." >> README.md', powershell: 'Add-Content README.md "..."' }, 'git commit -am "..." gör add och commit på en gång för filer git redan känner till.', 'git commit -am "Bättre README" och sedan git push'],
        klar: function (v) { var g = H.git(v, 'terminal-dojo'); return g && g.pushat && g.antalCommits >= 2; } }
    ],
    lardom: 'git remote add origin <adress> en gång. git push -u origin main första gången. Sedan räcker git push.'
  });

  L.push({
    id: 'g6', spar: 'git', balte: 3,
    titel: 'Två datorer, ett repo',
    berattelse: 'Igår pushade du från Windows-datorn. Idag sitter du vid den andra datorn och har gjort en commit utan att först köra git pull. Nu kommer GitHub att vägra. Lugn, det här händer alla.',
    bygg: function (v, B) {
      klonat(B, PRIVAT, 'claude-ovningar', { 'README.md': '# Claude Övningar\n', 'anteckningar/git.md': '# Git\ngit add\n' });
      B.githubCommit(PRIVAT, 'Anteckningar från andra datorn', { 'anteckningar/git.md': '# Git\ngit add\ngit commit\ngit push\n' });
      B.fil('claude-ovningar/anteckningar/terminal.md', '# Terminal\npwd, ls, cd\n').kor('git add .').kor('git commit -m "Terminalanteckningar"');
    },
    steg: [
      { text: 'Försök pusha din commit.', tips: ['git push', 'git push', 'git push'],
        klar: function (v, k) { return H.kordeGit(k, 'push') && k.res.kod !== 0; } },
      { text: 'Hämta det som finns på GitHub och slå ihop det med ditt (som en vanlig merge).', tips: ['git pull hämtar. Men git vill veta HUR det ska slås ihop.', 'git pull --no-rebase gör en vanlig merge.', 'git pull --no-rebase'],
        klar: function (v) { var g = H.git(v, 'claude-ovningar'); return g && g.meddelanden.indexOf('Anteckningar från andra datorn') >= 0 && !g.slarSamman; } },
      { text: 'Pusha igen.', tips: ['Nu har du allt som GitHub har, plus ditt.', 'git push', 'git push'],
        klar: function (v) { var g = H.git(v, 'claude-ovningar'); return g && g.pushat; } },
      { text: 'Titta på historiken som en graf, så ser du hur de två datorernas commits gick ihop.', tips: ['git log har en flagga för graf.', 'git log --oneline --graph', 'git log --oneline --graph'],
        klar: function (v, k) { return H.kordeGit(k, 'log') && /--graph/.test(k.info.rad); } }
    ],
    lardom: 'Börja alltid med git pull när du byter dator. Nekas pushen: git pull --no-rebase, sedan git push.'
  });

  L.push({
    id: 'g7', spar: 'git', balte: 3,
    titel: 'Grenar',
    berattelse: 'Du vill testa en ny design på hemsidan utan att förstöra den som fungerar. Då gör man en gren (branch): en egen linje i historiken. Blir det bra slår du ihop den med main.',
    bygg: function (v, B) { repoMedCommit(B, 'hemsida', { 'index.html': '<h1>Hannes</h1>\n', 'style.css': 'body { background: white; }\n' }); },
    steg: [
      { text: 'Skapa en ny gren som heter ny-design och byt till den.', tips: ['git switch byter gren. -c skapar en ny.', 'git switch -c namn', 'git switch -c ny-design'],
        klar: function (v) { var g = H.git(v, 'hemsida'); return g && g.grenar.indexOf('ny-design') >= 0; } },
      { text: 'Ändra style.css (t.ex. mörk bakgrund) och committa på grenen ny-design.', tips: [{ bash: 'echo "body { background: black; }" > style.css', powershell: 'Set-Content style.css "body { background: black; }"' }, 'Sedan git commit -am "..."', 'git commit -am "Mörk design"'],
        klar: function (v) { var g = H.git(v, 'hemsida'); var r = G.hittaRepo(v, H.seg(v, 'hemsida')); return g && r && r.repo.grenar['ny-design'] && r.repo.grenar['ny-design'] !== r.repo.grenar.main; } },
      { text: 'Byt tillbaka till main. Titta i style.css: din ändring syns inte där!', tips: ['git switch och grenens namn.', 'git switch main', 'git switch main'],
        klar: function (v) { var g = H.git(v, 'hemsida'); return g && g.gren === 'main'; } },
      { text: 'Slå ihop ny-design med main.', tips: ['Stå på main och dra in den andra grenen.', 'git merge namn', 'git merge ny-design'],
        klar: function (v) { var r = G.hittaRepo(v, H.seg(v, 'hemsida')); return r && r.repo.grenar.main && (!r.repo.grenar['ny-design'] || G.forfader(v, r.repo.grenar.main)[r.repo.grenar['ny-design']]) && Object.keys(G.forfader(v, r.repo.grenar.main)).length >= 2; } },
      { text: 'Grenen behövs inte längre. Ta bort den.', tips: ['git branch -d tar bort en gren som redan är ihopslagen.', 'git branch -d namn', 'git branch -d ny-design'],
        klar: function (v) { var g = H.git(v, 'hemsida'); return g && g.grenar.indexOf('ny-design') < 0 && g.antalCommits >= 2; } }
    ],
    lardom: 'git switch -c ny-gren, jobba och committa, git switch main, git merge ny-gren, git branch -d ny-gren.'
  });

  L.push({
    id: 'g8', spar: 'git', balte: 4,
    titel: 'Merge-konflikt',
    berattelse: 'Två grenar har ändrat SAMMA rad i index.html. När du slår ihop dem kan git inte veta vilken som ska gälla, så det blir en konflikt. Då får du bestämma. Det är inte farligt, bara lite pyssel.',
    bygg: function (v, B) {
      repoMedCommit(B, 'hemsida', { 'index.html': '<h1>Hannes</h1>\n<p>Välkommen!</p>\n' });
      B.kor('git switch -c rubrik').fil('hemsida/index.html', '<h1>Hannes, IT-tekniker</h1>\n<p>Välkommen!</p>\n').kor('git commit -am "Ny rubrik"')
        .kor('git switch main').fil('hemsida/index.html', '<h1>Hannes portfölj</h1>\n<p>Välkommen!</p>\n').kor('git commit -am "Annan rubrik"');
    },
    steg: [
      { text: 'Slå ihop grenen rubrik med main.', tips: ['git merge', 'git merge rubrik', 'git merge rubrik'],
        klar: function (v) { var g = H.git(v, 'hemsida'); return g && (g.slarSamman || g.antalCommits >= 4); } },
      { text: 'Öppna index.html. Bestäm vilken rubrik som ska stå kvar (eller skriv en ny) och ta bort raderna <<<<<<<, ======= och >>>>>>>. Spara.', tips: [{ bash: 'Öppna filen i redigeraren: nano index.html', powershell: 'Öppna filen i redigeraren: notepad index.html (eller code index.html)' }, 'Allt mellan <<<<<<< HEAD och ======= är ditt (main). Mellan ======= och >>>>>>> är den andra grenens.', 'Låt bara en <h1>-rad stå kvar, t.ex. <h1>Hannes, IT-tekniker</h1>. Spara med Ctrl+S.'],
        klar: function (v) { var t = H.las(v, 'hemsida/index.html'); return t !== null && !/^(<{7}|={7}|>{7})/m.test(t) && /<h1>/.test(t); } },
      { text: 'Berätta för git att konflikten är löst.', tips: ['Samma kommando som när du lägger i staging.', 'git add index.html', 'git add index.html'],
        klar: function (v) { var g = H.git(v, 'hemsida'); return g && g.konflikter.length === 0; } },
      { text: 'Avsluta sammanslagningen med en commit.', tips: ['git commit', 'Git har redan ett meddelande klart: git commit --no-edit', 'git commit --no-edit'],
        klar: function (v) { var g = H.git(v, 'hemsida'); return g && !g.slarSamman && g.rent && g.antalCommits >= 4; } }
    ],
    lardom: 'Konflikt: öppna filen, välj vad som ska stå kvar, ta bort <<<<<<< ======= >>>>>>>, git add filen, git commit. git merge --abort ångrar allt.'
  });

  L.push({
    id: 'g9', spar: 'git', balte: 5,
    titel: 'Lägg undan (stash)',
    berattelse: 'Du är mitt i en stor ändring av README.md när du upptäcker ett stavfel i index.html som måste fixas NU. Du vill inte committa din halvfärdiga README. Lägg undan den med git stash, fixa felet, och ta sedan fram den igen.',
    bygg: function (v, B) {
      repoMedCommit(B, 'hemsida', { 'README.md': '# Hemsida\n', 'index.html': '<h1>Hannes protfölj</h1>\n' });
      B.fil('hemsida/README.md', '# Hemsida\nHalvfärdig text om\n');
    },
    steg: [
      { text: 'Lägg undan dina ändringar.', tips: ['git stash', 'git stash', 'git stash'],
        klar: function (v) { var g = H.git(v, 'hemsida'); return g && g.stash >= 1 && g.rent; } },
      { text: 'Rätta stavfelet "protfölj" till "portfölj" i index.html och committa.', tips: [{ bash: 'Öppna med nano index.html, eller skriv om filen med echo.', powershell: 'Öppna med notepad index.html, eller skriv om filen med Set-Content.' }, { bash: 'echo "<h1>Hannes portfölj</h1>" > index.html', powershell: 'Set-Content index.html "<h1>Hannes portfölj</h1>"' }, 'git commit -am "Rättat stavfel"'],
        klar: function (v) { var g = H.git(v, 'hemsida'); return g && /portfölj/.test(g.trad['index.html'] || '') && g.antalCommits >= 2; } },
      { text: 'Ta fram dina undanlagda ändringar igen.', tips: ['git stash ... ?', 'pop tar fram och tar bort ur stash-listan.', 'git stash pop'],
        klar: function (v) { var g = H.git(v, 'hemsida'); var t = H.las(v, 'hemsida/README.md'); return g && g.stash === 0 && /Halvfärdig/.test(t || ''); } }
    ],
    lardom: 'git stash lägger undan, git stash pop tar fram. Bra när du måste byta uppgift mitt i något.'
  });

  L.push({
    id: 'g10', spar: 'git', balte: 6,
    titel: 'Slutprovet: en hel vardag',
    berattelse: 'Allt på en gång, precis som en riktig kväll. Du har fått 25-terminal-dojo.zip från en tråd. Packa upp den i repot, kolla att du står i rätt repo, committa och pusha. Men du pushade från den andra datorn i morse...',
    bygg: function (v, B) {
      klonat(B, PRIVAT, 'claude-ovningar', { 'README.md': '# Claude Övningar\n', 'anteckningar/plan.md': '# Plan\n' });
      B.githubCommit(PRIVAT, 'Plan uppdaterad från andra datorn', { 'anteckningar/plan.md': '# Plan\n- Bygga klart dojon\n' });
      B.zip('~/Downloads/25-terminal-dojo.zip', {
        'claude-ovningar/': '', 'claude-ovningar/projekt/': '', 'claude-ovningar/projekt/25-terminal-dojo/': '',
        'claude-ovningar/projekt/25-terminal-dojo/README.md': '# Terminal-dojon\nKlar!\n',
        'claude-ovningar/projekt/25-terminal-dojo/index.html': '<h1>Terminal-dojon</h1>\n'
      });
      B.cd('~');
    },
    steg: [
      { text: { bash: 'Packa upp ~/Downloads/25-terminal-dojo.zip i mappen ovanför repot, så att filerna hamnar i claude-ovningar/projekt/25-terminal-dojo.', powershell: 'Packa upp $HOME\\Downloads\\25-terminal-dojo.zip i mappen ovanför repot (D:\\), så att filerna hamnar i D:\\claude-ovningar\\projekt\\25-terminal-dojo.' },
        tips: ['Först: gå till rätt mapp. Mappen ovanför repot.', { bash: 'cd ~  och sedan  unzip -o ...', powershell: 'cd D:\\  och sedan  Expand-Archive -Path ... -DestinationPath . -Force' }, { bash: 'cd ~ && unzip -o ~/Downloads/25-terminal-dojo.zip', powershell: 'cd D:\\; Expand-Archive -Path $HOME\\Downloads\\25-terminal-dojo.zip -DestinationPath . -Force' }],
        klar: function (v) { return H.finns(v, 'claude-ovningar/projekt/25-terminal-dojo/index.html') && !H.finns(v, 'claude-ovningar/claude-ovningar') && !H.finns(v, '25-terminal-dojo'); } },
      { text: 'Gå in i repot och kolla att det är rätt repo (vart det pushar).', tips: ['cd claude-ovningar', 'git remote -v', 'cd claude-ovningar  och sedan  git remote -v'],
        klar: function (v, k) { return H.cwdI(v, 'claude-ovningar') && H.kordeGit(k, 'remote'); } },
      { text: 'Lägg de nya filerna i staging och committa.', tips: ['git status först, så ser du vad som är nytt.', 'git add . och git commit -m "..."', 'git add . && git commit -m "Terminal-dojon klar"'],
        klar: function (v) { var g = H.git(v, 'claude-ovningar'); return g && g.trad['projekt/25-terminal-dojo/index.html'] !== undefined; } },
      { text: 'Få upp din commit på GitHub.', tips: ['Prova git push. Vad säger git?', 'Den andra datorn har pushat. git pull --no-rebase först.', 'git pull --no-rebase && git push'],
        klar: function (v) { var g = H.git(v, 'claude-ovningar'); return g && g.pushat && g.meddelanden.indexOf('Plan uppdaterad från andra datorn') >= 0 && g.trad['projekt/25-terminal-dojo/index.html'] !== undefined; } }
    ],
    lardom: 'Hela vardagen: packa upp i mappen ovanför, cd in, git remote -v, git add, git commit, git pull, git push. Du kan det här nu!'
  });

  // ============================================================
  //   STARTA ETT UPPDRAG
  // ============================================================

  U.hitta = function (id) { return L.filter(function (u) { return u.id === id; })[0] || null; };

  // Bygger världen för ett uppdrag. skal behövs bara för git-uppdragen.
  U.starta = function (u, skal) {
    var v = D.varld.ny(u.skal || skal || 'bash');
    var B = D.byggare(v);
    u.bygg(v, B);
    if (v.cwd.length === v.hem.length && v.os === 'windows' && u.spar !== 'powershell' && FS.sammaSeg(v, v.cwd, v.hem)) {
      // Git-uppdrag i Windows börjar på D:\ om inget annat sagts.
      v.cwd = D.varld.bas(v);
    }
    if (u.spar === 'git' && v.os !== 'windows' && FS.sammaSeg(v, v.cwd, v.hem)) v.cwd = D.varld.bas(v);
    v.historik = [];
    return v;
  };

  // Fri träning: en dator med dina vanliga mappar och repon.
  U.friTraning = function (skal) {
    var v = D.varld.ny(skal);
    var B = D.byggare(v);
    klonat(B, PRIVAT, 'claude-ovningar', {
      'README.md': '# Claude Övningar\nAll min övningskod.\n',
      'anteckningar/git.md': '# Git\ngit pull, git add, git commit, git push\n',
      'projekt/01-filsorterare/sortera.py': 'import os\n# sorterar filer\n',
      'projekt/01-filsorterare/README.md': '# Filsorterare\n'
    });
    klonat(B, PUBLIK, 'iskalldrake.github.io', { 'index.html': '<h1>Hannes</h1>\n', 'style.css': 'body { color: black; }\n' });
    B.zip('~/Downloads/exempel.zip', { 'claude-ovningar/': '', 'claude-ovningar/projekt/': '', 'claude-ovningar/projekt/99-exempel/': '', 'claude-ovningar/projekt/99-exempel/README.md': '# Exempel\n' });
    B.cd('.');
    if (v.os !== 'windows') v.cwd = v.hem.slice();
    v.historik = [];
    return v;
  };

  /* Kollar uppdragets steg efter ett kommando. Svar: nytt stegnummer.
     Flera steg kan bli klara på en gång (t.ex. git add . && git commit). */
  U.kolla = function (u, steg, v, k) {
    while (steg < u.steg.length) {
      var ok = false;
      try { ok = !!u.steg[steg].klar(v, k); } catch (e) { ok = false; }
      if (!ok) break;
      steg++;
      // Nästa steg får inte bli klart av ett kommando som bara gällde förra steget,
      // så vi kollar bara "läges-steg" igen med en tom info.
      k = { res: { rader: [], kod: 0 }, info: { rad: '', kommandon: [], git: [] } };
    }
    return steg;
  };
})(typeof window !== 'undefined' ? window : globalThis);
