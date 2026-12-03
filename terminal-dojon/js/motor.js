/* ============================================================
   motor.js  -  Hjärtat i dojon
   ------------------------------------------------------------
   Här skapas "världen" (låtsasdatorn) och här körs varje rad
   du skriver i terminalen:

       D.kor(v, 'ls -la')   ->   { rader: [...], kod: 0, ... }

   Motorn vet inget om hur sidan ser ut. Den tar text in och
   ger text ut. Därför kan samma motor testas utan webbläsare
   (se sjalvtest.js).
   ============================================================ */
(function (rot) {
  'use strict';
  var D = rot.DOJO = rot.DOJO || {};
  var FS = D.fs;
  var T = D.tolk;
  var G = D.git;

  // ---------- Datum ----------
  var MANADER = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function tva(n) { return (n < 10 ? '0' : '') + n; }
  function lokal(t) { return new Date(t + 3600000); }      // svensk vintertid
  D.tid = {
    ls: function (t) { var d = lokal(t); return MANADER[d.getUTCMonth()] + ' ' + (d.getUTCDate() < 10 ? ' ' : '') + d.getUTCDate() + ' ' + tva(d.getUTCHours()) + ':' + tva(d.getUTCMinutes()); },
    datum: function (t) { var d = lokal(t); return d.getUTCFullYear() + '-' + tva(d.getUTCMonth() + 1) + '-' + tva(d.getUTCDate()); },
    klocka: function (t) { var d = lokal(t); return tva(d.getUTCHours()) + ':' + tva(d.getUTCMinutes()); }
  };

  /* ---------- Samma sak i bash och PowerShell ----------
     Används av fusklappen och av tipsen ("det där är ett
     bash-kommando, i PowerShell heter det ..."). */
  D.motsvarighet = [
    { vad: 'Var står jag?', bash: 'pwd', ps: 'Get-Location', psKort: 'pwd' },
    { vad: 'Vad finns här?', bash: 'ls', ps: 'Get-ChildItem', psKort: 'ls, dir' },
    { vad: 'Visa även dolda filer', bash: 'ls -la', ps: 'Get-ChildItem -Force', psKort: 'ls -Force' },
    { vad: 'Byt mapp', bash: 'cd mapp', ps: 'Set-Location mapp', psKort: 'cd mapp' },
    { vad: 'En mapp upp', bash: 'cd ..', ps: 'Set-Location ..', psKort: 'cd ..' },
    { vad: 'Skapa mapp', bash: 'mkdir mapp', ps: 'New-Item -ItemType Directory mapp', psKort: 'mkdir mapp' },
    { vad: 'Skapa tom fil', bash: 'touch fil.txt', ps: 'New-Item fil.txt', psKort: 'ni fil.txt' },
    { vad: 'Visa en fil', bash: 'cat fil.txt', ps: 'Get-Content fil.txt', psKort: 'cat fil.txt' },
    { vad: 'Kopiera', bash: 'cp a b', ps: 'Copy-Item a b', psKort: 'cp a b' },
    { vad: 'Kopiera mapp', bash: 'cp -r a b', ps: 'Copy-Item a b -Recurse', psKort: 'cp a b -Recurse' },
    { vad: 'Flytta / döp om', bash: 'mv a b', ps: 'Move-Item a b', psKort: 'mv a b' },
    { vad: 'Ta bort fil', bash: 'rm fil.txt', ps: 'Remove-Item fil.txt', psKort: 'rm fil.txt' },
    { vad: 'Ta bort mapp', bash: 'rm -r mapp', ps: 'Remove-Item mapp -Recurse', psKort: 'rm mapp -Recurse' },
    { vad: 'Skriv text till fil', bash: 'echo "hej" > fil.txt', ps: '"hej" | Set-Content fil.txt', psKort: '"hej" > fil.txt' },
    { vad: 'Lägg till en rad', bash: 'echo "hej" >> fil.txt', ps: 'Add-Content fil.txt "hej"', psKort: '"hej" >> fil.txt' },
    { vad: 'Sök text i filer', bash: 'grep ord fil.txt', ps: 'Select-String ord fil.txt', psKort: 'sls ord fil.txt' },
    { vad: 'Första raderna', bash: 'head -n 5 fil.txt', ps: 'Get-Content fil.txt -TotalCount 5', psKort: 'gc fil.txt -First 5' },
    { vad: 'Sista raderna', bash: 'tail -n 5 fil.txt', ps: 'Get-Content fil.txt -Tail 5', psKort: 'gc fil.txt -Tail 5' },
    { vad: 'Räkna rader', bash: 'wc -l fil.txt', ps: 'Get-Content fil.txt | Measure-Object -Line', psKort: 'gc fil.txt | measure -Line' },
    { vad: 'Leta efter filer', bash: 'find . -name "*.txt"', ps: 'Get-ChildItem -Recurse -Filter *.txt', psKort: 'ls -Recurse -Filter *.txt' },
    { vad: 'Packa upp zip', bash: 'unzip -o fil.zip', ps: 'Expand-Archive -Path fil.zip -DestinationPath . -Force', psKort: '' },
    { vad: 'Finns sökvägen?', bash: 'test -e fil && echo ja', ps: 'Test-Path fil', psKort: '' },
    { vad: 'Rensa skärmen', bash: 'clear', ps: 'Clear-Host', psKort: 'cls' },
    { vad: 'Hjälp om ett kommando', bash: 'man ls', ps: 'Get-Help Get-ChildItem', psKort: 'help ls' }
  ];

  // ============================================================
  //   VÄRLDEN
  // ============================================================
  D.varld = {};

  /* Skapar en ny, tom låtsasdator.
     skal = 'bash' (Ubuntu) eller 'powershell' (Windows).
     Datorerna liknar Hannes riktiga: användaren hannes på Ubuntu,
     och repon på D:\ i Windows. */
  D.varld.ny = function (skal) {
    var win = skal === 'powershell';
    var v = {
      skal: win ? 'powershell' : 'bash',
      os: win ? 'windows' : 'linux',
      anvandare: win ? 'hannes' : 'hannes',
      dator: win ? 'DESKTOP-DOJO' : 'ubuntu',
      hem: win ? ['C:', 'Users', 'hannes'] : ['home', 'hannes'],
      cwd: [],
      forraCwd: null,
      rot: { typ: 'mapp', barn: {}, andrad: 0 },
      repon: {},          // alla git-repon på datorn
      commits: {},        // alla commits (delas av datorn och "GitHub")
      fjarr: {},          // "GitHub": adress -> { grenar }
      gitGlobal: { 'user.name': 'Hannes', 'user.email': 'hannes@example.com' },
      klocka: Date.UTC(2026, 10, 13, 17, 0, 0),
      raknare: 0,
      historik: [],
      senasteKod: 0,
      miljo: {}
    };
    var mappar = win
      ? ['C:', 'D:', 'C:/Users/hannes/Desktop', 'C:/Users/hannes/Documents', 'C:/Users/hannes/Downloads', 'C:/Users/hannes/Pictures', 'C:/Windows/System32', 'C:/Program Files/Git']
      : ['home/hannes/Desktop', 'home/hannes/Documents', 'home/hannes/Downloads', 'home/hannes/Pictures', 'home/hannes/Videos', 'etc', 'tmp', 'usr/bin', 'var/log'];
    mappar.forEach(function (m) {
      var nod = v.rot;
      m.split('/').forEach(function (del) {
        if (!FS.har(nod.barn, del)) nod.barn[del] = FS.nyMapp(v);
        nod = nod.barn[del];
      });
    });
    if (!win) {
      v.rot.barn.etc.barn.hostname = FS.nyFil(v, 'ubuntu\n');
      v.rot.barn.home.barn.hannes.barn['.bashrc'] = FS.nyFil(v, '# ~/.bashrc: körs varje gång du öppnar en terminal\nalias ll=\'ls -alF\'\n');
    }
    v.cwd = v.hem.slice();
    return v;
  };

  // "Basen" är mappen där uppdragen lägger sina saker:
  // hemmappen på Ubuntu, D:\ på Windows.
  D.varld.bas = function (v) { return v.os === 'windows' ? ['D:'] : v.hem.slice(); };

  /* Gör om en uppdrags-sökväg till en riktig sökväg i världen.
       'claude-ovningar/README.md'  ->  under basen
       '~/Downloads/x.zip'          ->  under hemmappen
     Uppdragen skriver alltid med / och slipper bry sig om Windows. */
  D.varld.seg = function (v, p) {
    var delar, start;
    if (p === '~' || p.indexOf('~/') === 0) { start = v.hem.slice(); delar = p.slice(2); }
    else { start = D.varld.bas(v); delar = p; }
    delar.split('/').forEach(function (d) { if (d !== '' && d !== '.') start.push(d); });
    return start;
  };

  /* ---------- Byggaren ----------
     Används av uppdragen för att ställa i ordning världen innan
     du börjar. Se exemplen i uppdrag.js. */
  D.byggare = function (v) {
    var B = {};
    B.v = v;
    B.mapp = function (p) { FS.skapaMapp(v, D.varld.seg(v, p), true); return B; };
    B.fil = function (p, text) {
      var seg = D.varld.seg(v, p);
      FS.skapaMapp(v, seg.slice(0, -1), true);
      FS.skriv(v, seg, text);
      return B;
    };
    // En zip-fil. innehall = { 'mapp/fil.txt': 'text' }
    B.zip = function (p, innehall) {
      B.fil(p, '');
      FS.hamta(v, D.varld.seg(v, p)).nod.zip = innehall;
      return B;
    };
    // En stor fil (t.ex. en video) som bara låtsas vara stor.
    B.storFil = function (p, byte) {
      B.fil(p, 'binärdata');
      FS.hamta(v, D.varld.seg(v, p)).nod.storlek = byte;
      return B;
    };
    B.cd = function (p) { v.cwd = FS.hamta(v, D.varld.seg(v, p)).seg; return B; };
    // Kör ett riktigt kommando (t.ex. 'git init'). Syns inte i historiken.
    B.kor = function (rad) {
      var res = D.kor(v, rad, { tyst: true });
      if (res.kod !== 0) throw new Error('Byggaren: "' + rad + '" misslyckades: ' + res.rader.map(function (r) { return r.text; }).join(' / '));
      return B;
    };
    // Låter tiden gå (i minuter), så att commits får olika klockslag.
    B.vanta = function (minuter) { v.klocka += minuter * 60000; return B; };
    // Skapar ett tomt repo på "GitHub".
    B.github = function (url) { v.fjarr[url] = { grenar: {}, huvudgren: 'main' }; return B; };
    /* Lägger en commit direkt på GitHub, som om den pushats från en
       annan dator. filer = { 'README.md': 'ny text', 'gammal.txt': null }
       (null = ta bort filen). */
    B.githubCommit = function (url, medd, filer, val) {
      val = val || {};
      var f = v.fjarr[url];
      var gren = val.gren || 'main';
      var foralder = f.grenar[gren] || (val.fran ? f.grenar[val.fran] : null);
      var trad = foralder ? JSON.parse(JSON.stringify(v.commits[foralder].trad)) : {};
      Object.keys(filer).forEach(function (p) { if (filer[p] === null) delete trad[p]; else trad[p] = filer[p]; });
      v.klocka += 60000;
      f.grenar[gren] = G.skapaCommit(v, { trad: trad, foraldrar: foralder ? [foralder] : [], medd: medd, namn: val.namn || 'Hannes', epost: 'hannes@example.com' });
      return B;
    };
    return B;
  };

  // ============================================================
  //   KÖRA EN RAD
  // ============================================================

  // Ett litet "sammanhang" som varje kommando får för att skriva ut saker.
  // logg håller ordningen mellan vanlig utdata och fel, så att de
  // visas i samma ordning som de skrevs (som i en riktig terminal).
  D.nyCtx = function (v, tty, stdin) {
    var c = { buf: '', logg: [], felRader: [], tipsRader: [], kod: 0, tty: !!tty, stdin: stdin, effekter: [] };
    c.ut = function (t) { c.buf += t + '\n'; c.logg.push({ typ: 'ut', text: t + '\n' }); };   // en rad utdata
    c.skriv = function (t) { c.buf += t; c.logg.push({ typ: 'ut', text: t }); };              // utdata utan radslut
    c.fel = function (t, tips) { c.felRader.push(t); c.logg.push({ typ: 'fel', text: t }); if (!c.kod) c.kod = 1; if (tips) c.tipsRader.push(tips); };
    c.tips = function (t) { if (c.tipsRader.indexOf(t) < 0) c.tipsRader.push(t); };       // mästarens förklaring på svenska
    c.effekt = function (e) { c.effekter.push(e); };             // t.ex. "rensa skärmen" eller "öppna redigeraren"
    return c;
  };

  /* Lägger det ett kommando skrev i svaret (res.rader).
     visaUt = false betyder att vanlig utdata gick vidare (till en fil
     eller nästa kommando i röret), så då visas bara felen. */
  D.samlaUt = function (c, res, visaUt, felTill) {
    var ut = '';
    function tomUt() {
      if (ut !== '') res.rader.push({ typ: 'ut', text: ut.replace(/\n$/, '') });
      ut = '';
    }
    c.logg.forEach(function (d) {
      if (d.typ === 'ut') { if (visaUt) ut += d.text; return; }
      tomUt();
      if (!felTill) res.rader.push({ typ: 'fel', text: d.text });
    });
    tomUt();
    c.tipsRader.forEach(function (t) { res.rader.push({ typ: 'tips', text: t }); });
    res.effekter = res.effekter.concat(c.effekter);
  };

  // Skriver utdata till en fil ( > och >> ).
  D.omdirigera = function (v, om, text, res) {
    var seg = FS.tolka(v, om.mal);
    var svar = FS.skriv(v, seg, text, { laggTill: om.op === '>>' });
    if (svar.ok) return true;
    var visat = om.mal;
    if (v.skal === 'powershell') {
      res.rader.push({ typ: 'fel', text: svar.orsak === 'ar-mapp'
        ? "out-file : Access to the path '" + FS.visa(v, seg) + "' is denied."
        : "out-file : Could not find a part of the path '" + FS.visa(v, seg) + "'." });
    } else {
      res.rader.push({ typ: 'fel', text: 'bash: ' + visat + ': ' + (svar.orsak === 'ar-mapp' ? 'Is a directory' : 'No such file or directory') });
    }
    res.rader.push({ typ: 'tips', text: svar.orsak === 'ar-mapp' ? 'Det där är en mapp. Du kan bara skriva text till en fil.' : 'Mappen du försöker skriva i finns inte. Skapa den först.' });
    return false;
  };

  function korBashRor(v, ror, res) {
    var stdin = null;
    var kod = 0;
    for (var i = 0; i < ror.length; i++) {
      var steg = ror[i];
      var sista = i === ror.length - 1;
      var utOm = steg.omdir.filter(function (o) { return o.op !== '2>'; }).pop();
      var felOm = steg.omdir.filter(function (o) { return o.op === '2>'; }).pop();

      // Byt ut * och ? mot filnamn som passar.
      var arg = [];
      steg.ord.forEach(function (t) {
        if (t.glob && !t.citerad) {
          var traffar = FS.expandera(v, t.text);
          if (traffar.length) { arg = arg.concat(traffar); return; }
        }
        arg.push(t.text);
      });

      var c = D.nyCtx(v, sista && !utOm, stdin);
      if (arg.length) {
        var namn = arg[0];
        res.info.kommandon.push(namn);
        if (namn === 'git') { res.info.git.push(arg.slice(1)); G.kor(v, arg.slice(1), c); }
        else if (FS.har(D.bash.kommandon, namn)) D.bash.kommandon[namn].kor(v, arg.slice(1), c);
        else D.bash.okant(v, namn, c);
      }
      kod = c.kod;

      // 2> fil  skickar felen till en fil i stället för till skärmen.
      if (felOm && felOm.mal !== '/dev/null') FS.skriv(v, FS.tolka(v, felOm.mal), c.felRader.join('\n') + (c.felRader.length ? '\n' : ''));
      // Färgkoder ska inte hamna i filer eller i nästa kommando.
      var text = D.utanFarg(c.buf);
      D.samlaUt(c, res, sista && !utOm, !!felOm);

      if (utOm) {
        if (utOm.mal !== '/dev/null' && !D.omdirigera(v, utOm, text, res)) kod = 1;
        stdin = '';
      } else if (!sista) {
        stdin = text;
      }
    }
    return kod;
  }

  /* Kör en hel rad. Svar:
       rader     [{ typ: 'ut' | 'fel' | 'tips', text }]
       effekter  [{ typ: 'rensa' } | { typ: 'redigera', seg, program }]
       kod       0 = det gick bra, annat = något gick fel
       info      vad som kördes (används av uppdragens kontroller)   */
  D.kor = function (v, rad, val) {
    val = val || {};
    var res = { rader: [], effekter: [], kod: 0, info: { rad: rad.trim(), kommandon: [], git: [] } };
    if (rad.trim() === '') return res;
    if (!val.tyst) v.historik.push(rad.trim());

    var tolkad = T.tolka(v, rad);
    if (tolkad.fel) {
      var ps = v.skal === 'powershell';
      if (tolkad.fel === 'citat') {
        res.rader.push({ typ: 'fel', text: ps ? 'The string is missing the terminator: ".' : 'bash: unexpected EOF while looking for matching quote' });
        res.rader.push({ typ: 'tips', text: 'Du har ett citattecken som aldrig stängs. Varje " eller \' måste ha en kompis i slutet.' });
      } else if (tolkad.fel === 'block') {
        res.rader.push({ typ: 'fel', text: "Missing closing '}' in statement block or type definition." });
        res.rader.push({ typ: 'tips', text: 'Du har en { som aldrig stängs med }.' });
      } else if (tolkad.fel === 'stods-inte') {
        res.rader.push({ typ: 'fel', text: 'dojon: tecknet ' + tolkad.vid + ' stöds inte här.' });
      } else {
        res.rader.push({ typ: 'fel', text: ps ? "An empty pipe element is not allowed." : "bash: syntax error near unexpected token `" + tolkad.vid + "'" });
        res.rader.push({ typ: 'tips', text: 'Det saknas något före eller efter ' + tolkad.vid + '. Det ska stå ett kommando på båda sidor.' });
      }
      res.kod = 2;
      v.senasteKod = 2;
      return res;
    }

    var kod = 0;
    for (var i = 0; i < tolkad.kedja.length; i++) {
      var fore = i > 0 ? tolkad.kedja[i - 1].efter : null;
      if (fore === '&&' && kod !== 0) continue;     // a && b : b körs bara om a gick bra
      if (fore === '||' && kod === 0) continue;     // a || b : b körs bara om a gick fel
      kod = v.skal === 'powershell' ? D.ps.korRor(v, tolkad.kedja[i].ror, res) : korBashRor(v, tolkad.kedja[i].ror, res);
      v.senasteKod = kod;
    }
    res.kod = kod;

    if (FS.raddaCwd(v) && !val.tyst) {
      res.rader.push({ typ: 'tips', text: 'Mappen du stod i finns inte längre, så dojon flyttade dig upp till ' + FS.visa(v, v.cwd) + '.' });
    }
    v.klocka += 37000;     // lite tid går mellan varje kommando
    return res;
  };

  // ---------- Prompten (texten före markören) ----------
  D.prompt = function (v) {
    if (v.skal === 'powershell') {
      return [{ t: 'PS ' + FS.visa(v, v.cwd) + '>', k: 'ps' }];
    }
    return [
      { t: v.anvandare + '@' + v.dator, k: 'vem' },
      { t: ':', k: '' },
      { t: FS.visaKort(v, v.cwd), k: 'var' },
      { t: '$', k: '' }
    ];
  };
  D.promptText = function (v) { return D.prompt(v).map(function (d) { return d.t; }).join('') + ' '; };

  // ============================================================
  //   TAB-KOMPLETTERING
  // ============================================================

  function gemensamBorjan(lista, struntaIStorlek) {
    if (!lista.length) return '';
    var forsta = lista[0];
    var langd = forsta.length;
    lista.forEach(function (s) {
      var i = 0;
      while (i < langd && i < s.length && (struntaIStorlek ? s[i].toLowerCase() === forsta[i].toLowerCase() : s[i] === forsta[i])) i++;
      langd = i;
    });
    return forsta.slice(0, langd);
  }

  // Skyddar mellanslag i filnamn så att de inte delar upp ordet.
  function skydda(v, text) {
    if (!/[ ()&;']/.test(text)) return text;
    if (v.skal === 'powershell') return "'" + text.replace(/'/g, "''") + "'";
    return text.replace(/([ ()&;'])/g, '\\$1');
  }

  /* Tryck på Tab: försök fylla i resten av ordet.
     Svar: { rad: nya raden, kandidater: [om flera passar] } */
  D.komplettera = function (v, rad) {
    var s = T.sistaOrdet(v, rad);
    var win = v.os === 'windows';
    var kandidater = [];
    var fore = s.fore;
    var prefix = '';        // mapp-delen av ordet, som ska stå kvar
    var filnamn = false;

    if (s.forst && !/[\/\\]/.test(s.ord)) {
      // Första ordet = ett kommando.
      var namn = v.skal === 'powershell' ? D.ps.allaNamn() : Object.keys(D.bash.kommandon);
      namn = namn.concat(['git']);
      kandidater = namn.filter(function (n) { return (win ? n.toLowerCase() : n).indexOf(win ? s.ord.toLowerCase() : s.ord) === 0; });
    } else if (s.ordlista[0] === 'git' && s.ordlista.length === 1) {
      kandidater = Object.keys(G.hjalp).filter(function (n) { return n.indexOf(s.ord) === 0; });
    } else if (s.ordlista[0] === 'git' && ['switch', 'checkout', 'merge', 'branch'].indexOf(s.ordlista[1]) >= 0 && s.ord[0] !== '-') {
      var r = G.hittaRepo(v, v.cwd);
      if (r) kandidater = Object.keys(r.repo.grenar).filter(function (n) { return n.indexOf(s.ord) === 0; });
    } else if (v.skal === 'powershell' && s.ord[0] === '-' && s.ordlista.length) {
      kandidater = D.ps.parametrar(s.ordlista[0]).map(function (p) { return '-' + p; })
        .filter(function (p) { return p.toLowerCase().indexOf(s.ord.toLowerCase()) === 0; });
    }

    if (!kandidater.length && !(s.forst && !/[\/\\.~]/.test(s.ord))) {
      // Annars: filer och mappar.
      filnamn = true;
      var streck = FS.streck(v);
      var ord = win ? s.ord.replace(/\//g, '\\') : s.ord;
      var snitt = ord.lastIndexOf(streck);
      prefix = snitt >= 0 ? ord.slice(0, snitt + 1) : '';
      var borjan = snitt >= 0 ? ord.slice(snitt + 1) : ord;
      var mapp = FS.tolka(v, prefix === '' ? '.' : prefix);
      var poster = FS.lista(v, mapp) || [];
      poster.forEach(function (p) {
        var a = win ? p.namn.toLowerCase() : p.namn, b = win ? borjan.toLowerCase() : borjan;
        if (a.indexOf(b) !== 0) return;
        if (!win && p.namn[0] === '.' && borjan[0] !== '.') return;
        if (s.ordlista[0] === 'cd' && p.nod.typ !== 'mapp') return;
        kandidater.push(p.namn + (p.nod.typ === 'mapp' ? streck : ''));
      });
    }

    if (!kandidater.length) return { rad: rad, kandidater: [] };
    kandidater.sort();
    if (kandidater.length === 1) {
      var ett = kandidater[0];
      var arMapp = filnamn && /[\/\\]$/.test(ett);
      return { rad: fore + skydda(v, prefix + ett) + (arMapp ? '' : ' '), kandidater: [] };
    }
    var gemensam = gemensamBorjan(kandidater, win);
    var nyttOrd = prefix + gemensam;
    if (nyttOrd.length <= s.ord.length) return { rad: rad, kandidater: kandidater };
    return { rad: fore + skydda(v, nyttOrd), kandidater: kandidater };
  };
})(typeof window !== 'undefined' ? window : globalThis);
