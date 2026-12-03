/* ============================================================
   git.js  -  Låtsas-git
   ------------------------------------------------------------
   Här finns hela git-motorn. Den fungerar som riktiga git men
   allt sparas i minnet.

   SÅ HÄR TÄNKER GIT (och den här filen):

   1. En COMMIT är en bild (ögonblicksbild) av alla filer plus
      ett meddelande och en pekare till commiten före.
      Här:  v.commits[hash] = { trad, foraldrar, medd, ... }
      "trad" är en enkel lista:  { 'README.md': 'texten...' }

   2. En GREN är bara ett namn som pekar på en commit.
      Här:  repo.grenar = { main: 'a1b2c3...' }

   3. HEAD säger var du står: oftast på en gren.
      Här:  repo.HEAD = { gren: 'main' }

   4. INDEX (kallas också staging) är "lådan" där du lägger det
      som ska med i nästa commit. git add lägger saker där.
      Här:  repo.index = { 'README.md': 'texten...' }

   5. GITHUB är i dojon bara en lista med grenar som pekar på
      commits.   Här:  v.fjarr[adress] = { grenar: { main: hash } }

   Tre platser att hålla isär:
       arbetsmappen  --git add-->  index  --git commit-->  commit
   ============================================================ */
(function (rot) {
  'use strict';
  var D = rot.DOJO = rot.DOJO || {};
  var FS = D.fs;
  var DF = D.diff;
  var G = D.git = {};
  var har = FS.har;

  // ---------- Färger (bara när utdata går till skärmen) ----------
  var KOD = { rod: 31, gron: 32, gul: 33, bla: 34, lila: 35, cyan: 36, fet: 1, svag: 2 };
  D.farg = function (namn, text) { return '\u001b[' + KOD[namn] + 'm' + text + '\u001b[0m'; };
  D.utanFarg = function (text) { return String(text).replace(/\u001b\[[0-9;]*m/g, ''); };

  // ---------- Små hjälpare ----------

  // Gör en "hash" (40 tecken) av en text. Inte äkta SHA-1, men ser likadan ut.
  function hash(text) {
    var h = [0x811c9dc5, 0x01000193, 0xdeadbeef, 0x41c6ce57, 0x9e3779b9];
    for (var i = 0; i < text.length; i++) {
      var c = text.charCodeAt(i);
      for (var k = 0; k < 5; k++) {
        h[k] = Math.imul(h[k] ^ (c + k * 31), 16777619 + k * 2) >>> 0;
        h[k] = (h[k] ^ (h[k] >>> 13)) >>> 0;
      }
    }
    return h.map(function (x) { return ('00000000' + x.toString(16)).slice(-8); }).join('');
  }
  G.hash = hash;
  function kort(h) { return h ? h.slice(0, 7) : '0000000'; }
  G.kort = kort;

  function kopia(obj) { return JSON.parse(JSON.stringify(obj)); }

  // Zip-filer har innehåll som inte är text. Vi packar in det i en
  // specialtext så att git kan spara och återskapa även dem.
  var ZIP = '\u0000ZIP';
  function nodTillText(nod) { return nod.zip ? ZIP + JSON.stringify(nod.zip) : nod.text; }

  var MANADER = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DAGAR = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function tva(n) { return (n < 10 ? '0' : '') + n; }
  // Datum så som git log skriver det: Fri Nov 13 18:02:11 2026 +0100
  function gitDatum(tid) {
    var d = new Date(tid + 3600000);   // svensk vintertid = UTC + 1 timme
    return DAGAR[d.getUTCDay()] + ' ' + MANADER[d.getUTCMonth()] + ' ' + d.getUTCDate() + ' ' +
      tva(d.getUTCHours()) + ':' + tva(d.getUTCMinutes()) + ':' + tva(d.getUTCSeconds()) + ' ' + d.getUTCFullYear() + ' +0100';
  }

  // ---------- Hitta och skapa repon ----------

  /* Letar efter en .git-mapp, först i mappen seg och sedan uppåt.
     Precis så gör riktiga git för att veta vilket repo du står i.
     Svar: { repo, rot, id } eller null. */
  G.hittaRepo = function (v, seg) {
    var h = FS.hamta(v, seg);
    if (!h) return null;
    var s = h.seg.slice();
    for (;;) {
      var mapp = FS.hamta(v, s);
      if (mapp && mapp.nod.typ === 'mapp') {
        var namn = FS.barnNamn(v, mapp.nod, '.git');
        if (namn && mapp.nod.barn[namn].repoId && v.repon[mapp.nod.barn[namn].repoId]) {
          return { repo: v.repon[mapp.nod.barn[namn].repoId], rot: s, id: mapp.nod.barn[namn].repoId };
        }
      }
      if (s.length === 0) return null;
      s = s.slice(0, -1);
    }
  };

  // Skapar ett tomt repo i mappen rot (den måste finnas).
  G.nyttRepo = function (v, rotSeg, gren) {
    var mapp = FS.hamta(v, rotSeg);
    var id = 'repo' + (++v.raknare);
    v.repon[id] = {
      HEAD: { gren: gren || 'main' },
      grenar: {},          // namn -> commit-hash
      index: {},           // sökväg -> text (det som är "stage:at")
      fjarrar: {},         // t.ex. { origin: 'git@github.com:...' }
      fjarrGrenar: {},     // t.ex. { 'origin/main': hash } (senast kända läge på GitHub)
      uppstrom: {},        // t.ex. { main: { fjarr: 'origin', gren: 'main' } }
      stash: [],
      config: {},
      slarSamman: null     // fylls i när en merge pågår
    };
    var git = FS.nyMapp(v);
    git.repoId = id;
    if (v.os === 'windows') git.dold = true;
    git.barn.HEAD = FS.nyFil(v, 'ref: refs/heads/' + (gren || 'main') + '\n');
    git.barn.config = FS.nyFil(v, '[core]\n\trepositoryformatversion = 0\n\tfilemode = true\n\tbare = false\n');
    git.barn.description = FS.nyFil(v, "Unnamed repository; edit this file 'description' to name the repository.\n");
    git.barn.objects = FS.nyMapp(v);
    git.barn.refs = FS.nyMapp(v);
    mapp.nod.barn['.git'] = git;
    return { repo: v.repon[id], rot: mapp.seg, id: id };
  };

  // Håller filerna i .git-mappen någorlunda i takt med det riktiga läget.
  function synkaGitMapp(v, r) {
    var h = FS.hamta(v, r.rot.concat(['.git']));
    if (!h) return;
    var repo = r.repo;
    h.nod.barn.HEAD = FS.nyFil(v, repo.HEAD.gren ? 'ref: refs/heads/' + repo.HEAD.gren + '\n' : repo.HEAD.hash + '\n');
    var cfg = '[core]\n\trepositoryformatversion = 0\n\tfilemode = true\n\tbare = false\n';
    Object.keys(repo.fjarrar).forEach(function (n) {
      cfg += '[remote "' + n + '"]\n\turl = ' + repo.fjarrar[n] + '\n\tfetch = +refs/heads/*:refs/remotes/' + n + '/*\n';
    });
    Object.keys(repo.uppstrom).forEach(function (g) {
      cfg += '[branch "' + g + '"]\n\tremote = ' + repo.uppstrom[g].fjarr + '\n\tmerge = refs/heads/' + repo.uppstrom[g].gren + '\n';
    });
    h.nod.barn.config = FS.nyFil(v, cfg);
  }

  // ---------- Commits och släktskap ----------

  G.skapaCommit = function (v, data) {
    var c = {
      trad: data.trad,
      foraldrar: data.foraldrar || [],
      medd: data.medd,
      namn: data.namn || 'Hannes',
      epost: data.epost || 'hannes@example.com',
      tid: data.tid || v.klocka,
      nr: ++v.raknare          // löpnummer: en nyare commit har alltid högre nummer
    };
    var h = hash(JSON.stringify([c.foraldrar, c.medd, c.tid, c.nr, Object.keys(c.trad).length]));
    v.commits[h] = c;
    return h;
  };

  function headHash(repo) {
    if (repo.HEAD.gren) return repo.grenar[repo.HEAD.gren] || null;
    return repo.HEAD.hash || null;
  }
  G.headHash = headHash;

  function trad(v, h) { return h && v.commits[h] ? v.commits[h].trad : {}; }

  // Alla commits man når bakåt från h (h själv är med).
  function forfader(v, h) {
    var sedda = {};
    var ko = h ? [h] : [];
    while (ko.length) {
      var x = ko.pop();
      if (!x || sedda[x] || !v.commits[x]) continue;
      sedda[x] = true;
      v.commits[x].foraldrar.forEach(function (p) { ko.push(p); });
    }
    return sedda;
  }
  G.forfader = forfader;

  // Är a en förfader till b (eller samma)?
  function arForfader(v, a, b) { return !!a && !!b && !!forfader(v, b)[a]; }

  // Den närmaste commit som två commits har gemensamt ("merge base").
  function gemensamBas(v, a, b) {
    var fa = forfader(v, a), fb = forfader(v, b);
    var basta = null;
    Object.keys(fa).forEach(function (h) {
      if (fb[h] && (basta === null || v.commits[h].nr > v.commits[basta].nr)) basta = h;
    });
    return basta;
  }

  // Commits som nås från a men inte från b, nyast först.
  function barai(v, a, b) {
    var fa = forfader(v, a), fb = forfader(v, b);
    return Object.keys(fa).filter(function (h) { return !fb[h]; })
      .sort(function (x, y) { return v.commits[y].nr - v.commits[x].nr; });
  }

  /* Tolkar en "ref": HEAD, HEAD~2, main, origin/main eller början på en hash. */
  function losRef(v, repo, namn) {
    var m = /^(.*?)((?:~\d*|\^)*)$/.exec(namn);
    var grund = m[1], svans = m[2];
    var h = null;
    if (grund === 'HEAD' || grund === '@') h = headHash(repo);
    else if (har(repo.grenar, grund)) h = repo.grenar[grund];
    else if (har(repo.fjarrGrenar, grund)) h = repo.fjarrGrenar[grund];
    else if (/^[0-9a-f]{4,40}$/.test(grund)) {
      var traffar = Object.keys(v.commits).filter(function (x) { return x.indexOf(grund) === 0; });
      if (traffar.length === 1) h = traffar[0];
    }
    if (!h) return null;
    // ~N betyder "N steg bakåt", ^ betyder "ett steg bakåt".
    var re = /~(\d*)|\^/g, s;
    while ((s = re.exec(svans))) {
      var steg = s[0] === '^' ? 1 : (s[1] === '' ? 1 : parseInt(s[1], 10));
      for (var i = 0; i < steg; i++) {
        var c = v.commits[h];
        if (!c || !c.foraldrar.length) return null;
        h = c.foraldrar[0];
      }
    }
    return h;
  }
  G.losRef = losRef;

  // ---------- Arbetsmappen ----------

  // Läser alla filer i arbetsmappen: { 'mapp/fil.txt': 'text' }
  function arbetstrad(v, rotSeg) {
    var ut = {};
    FS.vandra(v, rotSeg, function (rel, nod) {
      if (nod.typ === 'mapp') {
        if (rel[rel.length - 1] === '.git') return false;
        // En mapp som har ett eget .git är ett annat repo. Hoppa över.
        if (FS.barnNamn(v, nod, '.git')) return false;
        return true;
      }
      ut[rel.join('/')] = nodTillText(nod);
    });
    return ut;
  }
  G.arbetstrad = arbetstrad;

  // Skriver (eller tar bort, om text är null) en fil i arbetsmappen.
  function skrivArbetsfil(v, rotSeg, sokvag, text) {
    var seg = rotSeg.concat(sokvag.split('/'));
    if (text === null || text === undefined) {
      FS.taBort(v, seg);
      // Städa bort mappar som blev tomma.
      for (var d = seg.length - 1; d > rotSeg.length; d--) {
        var mapp = FS.hamta(v, seg.slice(0, d));
        if (mapp && mapp.nod.typ === 'mapp' && Object.keys(mapp.nod.barn).length === 0) FS.taBort(v, seg.slice(0, d));
        else break;
      }
      return;
    }
    FS.skapaMapp(v, seg.slice(0, -1), true);
    if (text.indexOf(ZIP) === 0) {
      FS.skriv(v, seg, '');
      FS.hamta(v, seg).nod.zip = JSON.parse(text.slice(ZIP.length));
    } else {
      FS.skriv(v, seg, text);
    }
  }

  // ---------- .gitignore ----------

  function ignoreringsregler(v, rotSeg) {
    var text = FS.las(v, rotSeg.concat(['.gitignore']));
    if (text === null) return [];
    return DF.rader(text).map(function (r) { return r.trim(); })
      .filter(function (r) { return r !== '' && r[0] !== '#' && r[0] !== '!'; });
  }

  function ignoreras(regler, sokvag) {
    var delar = sokvag.split('/');
    return regler.some(function (regel) {
      var baraMapp = regel[regel.length - 1] === '/';
      var m = baraMapp ? regel.slice(0, -1) : regel;
      if (m[0] === '/') m = m.slice(1);
      if (m.indexOf('/') >= 0) {
        // Regel med snedstreck gäller från repots rot.
        var re = FS.globTillRegex(m, false);
        for (var i = 1; i <= delar.length; i++) {
          if (re.test(delar.slice(0, i).join('/')) && (!baraMapp || i < delar.length)) return true;
        }
        return false;
      }
      var re2 = FS.globTillRegex(m, false);
      var gransen = baraMapp ? delar.length - 1 : delar.length;
      for (var j = 0; j < gransen; j++) if (re2.test(delar[j])) return true;
      return false;
    });
  }

  // ---------- Status: jämför commit, index och arbetsmapp ----------

  /* Svar:
       staged    = skillnad mellan senaste commit och index  ("Changes to be committed")
       ostaged   = skillnad mellan index och arbetsmappen     ("Changes not staged")
       osparade  = filer git inte känner till alls            ("Untracked files") */
  G.status = function (v, r) {
    var repo = r.repo;
    var head = trad(v, headHash(repo));
    var arb = arbetstrad(v, r.rot);
    var index = repo.index;
    var regler = ignoreringsregler(v, r.rot);
    var konflikter = repo.slarSamman ? repo.slarSamman.konflikter.slice() : [];
    var staged = [], ostaged = [], osparade = [];

    var alla = {};
    [head, index, arb].forEach(function (t) { Object.keys(t).forEach(function (p) { alla[p] = true; }); });

    Object.keys(alla).sort().forEach(function (p) {
      if (konflikter.indexOf(p) >= 0) return;
      var iHead = har(head, p), iIndex = har(index, p), iArb = har(arb, p);
      if (iIndex && !iHead) staged.push({ p: p, typ: 'new file' });
      else if (iIndex && iHead && index[p] !== head[p]) staged.push({ p: p, typ: 'modified' });
      else if (!iIndex && iHead) staged.push({ p: p, typ: 'deleted' });

      if (iIndex && !iArb) ostaged.push({ p: p, typ: 'deleted' });
      else if (iIndex && iArb && index[p] !== arb[p]) ostaged.push({ p: p, typ: 'modified' });
      else if (!iIndex && iArb && !ignoreras(regler, p)) osparade.push(p);
    });

    return { head: head, arb: arb, staged: staged, ostaged: ostaged, osparade: osparade, konflikter: konflikter };
  };

  // Om en hel mapp är ospårad visar git bara mappens namn ("mapp/").
  function fallIhopOsparade(repo, osparade) {
    var indexSokvagar = Object.keys(repo.index);
    var ut = [];
    osparade.forEach(function (p) {
      var delar = p.split('/');
      var visa = p;
      for (var i = 1; i < delar.length; i++) {
        var prefix = delar.slice(0, i).join('/') + '/';
        var harSparat = indexSokvagar.some(function (x) { return x.indexOf(prefix) === 0; });
        if (!harSparat) { visa = prefix; break; }
      }
      if (ut.indexOf(visa) < 0) ut.push(visa);
    });
    return ut;
  }

  // Hur ligger grenen till jämfört med GitHub? { framfor, bakom, namn } eller null.
  function uppstromLage(v, repo, gren) {
    var u = repo.uppstrom[gren];
    if (!u) return null;
    var namn = u.fjarr + '/' + u.gren;
    var fjarrHash = repo.fjarrGrenar[namn];
    if (!fjarrHash) return { namn: namn, borta: true };
    var lokal = repo.grenar[gren];
    return { namn: namn, framfor: barai(v, lokal, fjarrHash).length, bakom: barai(v, fjarrHash, lokal).length };
  }
  G.uppstromLage = uppstromLage;

  function uppstromText(v, repo, gren) {
    var l = uppstromLage(v, repo, gren);
    if (!l) return [];
    if (l.borta) return ["Your branch is based on '" + l.namn + "', but the upstream is gone.", '  (use "git branch --unset-upstream" to fixup)', ''];
    function n(antal) { return antal + ' commit' + (antal === 1 ? '' : 's'); }
    if (l.framfor && l.bakom) {
      return ["Your branch and '" + l.namn + "' have diverged,",
        'and have ' + l.framfor + ' and ' + l.bakom + ' different commits each, respectively.',
        '  (use "git pull" if you want to integrate the remote branch with yours)', ''];
    }
    if (l.framfor) return ["Your branch is ahead of '" + l.namn + "' by " + n(l.framfor) + '.', '  (use "git push" to publish your local commits)', ''];
    if (l.bakom) return ["Your branch is behind '" + l.namn + "' by " + n(l.bakom) + ', and can be fast-forwarded.', '  (use "git pull" to update your local branch)', ''];
    return ["Your branch is up to date with '" + l.namn + "'.", ''];
  }

  // ---------- Sökvägar som användaren skriver (pathspec) ----------

  // Var står vi i förhållande till repots rot? ('' = i roten)
  function cwdIRepo(v, r) { return v.cwd.slice(r.rot.length).join('/'); }

  // Visar en repo-sökväg så som den ser ut från mappen man står i.
  function relVisa(v, r, p) {
    var fran = v.cwd.slice(r.rot.length);
    var till = p.split('/');
    var gemensam = 0;
    while (gemensam < fran.length && gemensam < till.length - 1 && fran[gemensam] === till[gemensam]) gemensam++;
    var upp = fran.length - gemensam;
    var ut = [];
    for (var i = 0; i < upp; i++) ut.push('..');
    return ut.concat(till.slice(gemensam)).join('/');
  }

  /* Gör om det användaren skrev till något vi kan matcha mot repo-sökvägar.
     Svar: { p: 'mapp/fil' }  eller  { re: /mönster/ }  eller null (utanför repot). */
  function pathspec(v, r, arg) {
    if (FS.harGlob(arg)) {
      var bas = cwdIRepo(v, r);
      var m = (bas ? bas + '/' : '') + arg.replace(/\\/g, '/').replace(/^\.\//, '');
      return { re: FS.globTillRegex(m, v.os === 'windows'), text: arg };
    }
    var seg = FS.tolka(v, arg);
    var finns = FS.hamta(v, seg);
    if (finns) seg = finns.seg;
    if (!FS.borjarMed(v, seg, r.rot)) return null;
    return { p: seg.slice(r.rot.length).join('/'), text: arg };
  }

  function passar(spec, sokvag) {
    if (spec.re) return spec.re.test(sokvag);
    return spec.p === '' || sokvag === spec.p || sokvag.indexOf(spec.p + '/') === 0;
  }

  // ---------- Statistik-rader (" fil.txt | 3 ++-") ----------

  function andradeSokvagar(a, b) {
    var alla = {};
    Object.keys(a).forEach(function (p) { alla[p] = true; });
    Object.keys(b).forEach(function (p) { alla[p] = true; });
    return Object.keys(alla).sort().filter(function (p) { return a[p] !== b[p]; });
  }

  function statistik(a, b, medFiler) {
    var sokvagar = andradeSokvagar(a, b);
    var plus = 0, minus = 0;
    var rader = [];
    var bredd = sokvagar.reduce(function (m, p) { return Math.max(m, p.length); }, 0);
    sokvagar.forEach(function (p) {
      var n = DF.antal(a[p] || '', b[p] || '');
      plus += n.plus; minus += n.minus;
      if (medFiler) {
        rader.push(' ' + p + ' '.repeat(bredd - p.length) + ' | ' + (n.plus + n.minus) + ' ' +
          '+'.repeat(Math.min(n.plus, 30)) + '-'.repeat(Math.min(n.minus, 30)));
      }
    });
    var delar = [' ' + sokvagar.length + ' file' + (sokvagar.length === 1 ? '' : 's') + ' changed'];
    if (plus) delar.push(plus + ' insertion' + (plus === 1 ? '' : 's') + '(+)');
    if (minus) delar.push(minus + ' deletion' + (minus === 1 ? '' : 's') + '(-)');
    rader.push(delar.join(', '));
    sokvagar.forEach(function (p) {
      if (!har(a, p)) rader.push(' create mode 100644 ' + p);
      else if (!har(b, p)) rader.push(' delete mode 100644 ' + p);
    });
    return rader;
  }

  // ---------- Byta träd i arbetsmappen (checkout, merge, pull) ----------

  /* Går från trädet "fran" till trädet "till" i arbetsmappen och index.
     Dina egna ändringar följer med, om de inte krockar. Krockar de
     gör vi ingenting och svarar med listan på filer som krockar. */
  function bytTrad(v, r, fran, till) {
    var repo = r.repo;
    var arb = arbetstrad(v, r.rot);
    var andras = andradeSokvagar(fran, till);
    var krockar = andras.filter(function (p) {
      var iIndex = har(repo.index, p) ? repo.index[p] : undefined;
      var iArb = har(arb, p) ? arb[p] : undefined;
      var iFran = har(fran, p) ? fran[p] : undefined;
      return iIndex !== iFran || iArb !== iFran;
    });
    if (krockar.length) return krockar;
    andras.forEach(function (p) {
      if (har(till, p)) { repo.index[p] = till[p]; skrivArbetsfil(v, r.rot, p, till[p]); }
      else { delete repo.index[p]; skrivArbetsfil(v, r.rot, p, null); }
    });
    return [];
  }

  /* Slår ihop två träd med hjälp av deras gemensamma bas.
     Svar: { trad, konflikter: [sökvägar], rader: [utskrift] } */
  function slaIhopTrad(bas, vara, deras, varEtikett, derasEtikett) {
    var alla = {};
    [bas, vara, deras].forEach(function (t) { Object.keys(t).forEach(function (p) { alla[p] = true; }); });
    var ut = {}, konflikter = [], rader = [];
    Object.keys(alla).sort().forEach(function (p) {
      var b = har(bas, p) ? bas[p] : null, o = har(vara, p) ? vara[p] : null, t = har(deras, p) ? deras[p] : null;
      var val;
      if (o === t) val = o;
      else if (o === b) val = t;
      else if (t === b) val = o;
      else if (o !== null && t !== null) {
        var res = DF.diff3(b || '', o, t, varEtikett, derasEtikett);
        rader.push('Auto-merging ' + p);
        val = res.text;
        if (res.konflikt) {
          konflikter.push(p);
          rader.push('CONFLICT (' + (b === null ? 'add/add' : 'content') + '): Merge conflict in ' + p);
        }
      } else {
        // En sida tog bort filen, den andra ändrade den.
        konflikter.push(p);
        val = o !== null ? o : t;
        rader.push('CONFLICT (modify/delete): ' + p + ' deleted in ' + (o === null ? varEtikett : derasEtikett) +
          ' and modified in ' + (o === null ? derasEtikett : varEtikett) + '.');
      }
      if (val !== null) ut[p] = val;
    });
    return { trad: ut, konflikter: konflikter, rader: rader };
  }

  // ---------- Adresser till GitHub ----------

  // Gör så att https://github.com/x/y.git och git@github.com:x/y räknas som samma.
  G.normUrl = function (url) {
    var u = String(url).trim().replace(/\/+$/, '').replace(/\.git$/, '');
    var m = /^(?:https?:\/\/|ssh:\/\/git@|git@)?(?:www\.)?github\.com[:\/](.+)$/i.exec(u);
    return (m ? 'github:' + m[1] : u).toLowerCase();
  };

  function hittaFjarr(v, url) {
    var n = G.normUrl(url);
    for (var k in v.fjarr) if (har(v.fjarr, k) && G.normUrl(k) === n) return v.fjarr[k];
    return null;
  }
  G.hittaFjarr = hittaFjarr;

  // Texten efter "To" och "From" i gits utskrifter.
  function urlVisa(url) { return url.replace(/^git@/, ''); }

  // ============================================================
  //   KOMMANDONA
  // ============================================================

  var kommandon = {};
  G.kommandon = kommandon;

  /* Hjälp-texter på svenska. Visas av "git help" och i fusklappen. */
  G.hjalp = {
    init: 'Gör den här mappen till ett git-repo.',
    status: 'Visar läget: vad är ändrat, vad ligger i staging?',
    add: 'Lägger filer i staging (lådan för nästa commit).',
    commit: 'Sparar en bild av det som ligger i staging.',
    log: 'Visar historiken, nyast först.',
    diff: 'Visar exakt vilka rader som ändrats.',
    branch: 'Visar, skapar eller tar bort grenar.',
    'switch': 'Byter gren. Med -c skapas en ny.',
    checkout: 'Äldre kommando för att byta gren eller återställa filer.',
    merge: 'Slår ihop en annan gren med den du står på.',
    restore: 'Ångrar ändringar i en fil. Med --staged plockas den ur staging.',
    reset: 'Flyttar tillbaka grenen eller tömmer staging.',
    rm: 'Tar bort en fil både från mappen och från git.',
    mv: 'Flyttar eller döper om en fil så att git hänger med.',
    remote: 'Visar eller ändrar kopplingen till GitHub.',
    push: 'Skickar dina commits till GitHub.',
    pull: 'Hämtar nya commits från GitHub och slår ihop dem med dina.',
    fetch: 'Hämtar nya commits från GitHub utan att ändra dina filer.',
    clone: 'Laddar ner ett repo från GitHub till en ny mapp.',
    stash: 'Lägger undan dina ändringar tillfälligt.',
    config: 'Ställer in git, t.ex. ditt namn och din e-post.',
    show: 'Visar en commit och vad den ändrade.'
  };

  // Delar upp argument i flaggor och vanliga ord.
  function dela(arg) {
    var flaggor = {}, ord = [], efterStreck = false;
    arg.forEach(function (a) {
      if (efterStreck) { ord.push(a); return; }
      if (a === '--') { efterStreck = true; flaggor['--'] = true; return; }
      if (a.length > 1 && a[0] === '-') {
        var likhet = a.indexOf('=');
        if (a.indexOf('--') === 0 && likhet > 0) flaggor[a.slice(0, likhet)] = a.slice(likhet + 1);
        else flaggor[a] = true;
        return;
      }
      ord.push(a);
    });
    return { flaggor: flaggor, ord: ord };
  }

  function gitSokvag(v, seg) {
    // Git på Windows skriver sökvägar med vanliga snedstreck: D:/mapp/.git/
    if (v.os === 'windows') return seg.join('/') + '/';
    return '/' + seg.join('/') + (seg.length ? '/' : '');
  }

  // ---------- init ----------
  kommandon.init = function (v, arg, c) {
    var d = dela(arg);
    var gren = d.flaggor['--initial-branch'] || 'main';
    var bIdx = arg.indexOf('-b');
    var ord = d.ord.slice();
    if (bIdx >= 0 && arg[bIdx + 1]) { gren = arg[bIdx + 1]; ord.splice(ord.indexOf(gren), 1); }
    var seg = ord.length ? FS.tolka(v, ord[0]) : v.cwd.slice();
    if (!FS.finns(v, seg)) FS.skapaMapp(v, seg, true);
    var mapp = FS.hamta(v, seg);
    if (!mapp || mapp.nod.typ !== 'mapp') return c.fel('fatal: cannot mkdir ' + (ord[0] || '') + ': File exists');
    var gitNamn = FS.barnNamn(v, mapp.nod, '.git');
    if (gitNamn && mapp.nod.barn[gitNamn].repoId) {
      c.ut('Reinitialized existing Git repository in ' + gitSokvag(v, mapp.seg) + '.git/');
      return;
    }
    G.nyttRepo(v, mapp.seg, gren);
    c.ut('Initialized empty Git repository in ' + gitSokvag(v, mapp.seg) + '.git/');
  };

  // ---------- config ----------
  kommandon.config = function (v, arg, c, r) {
    var d = dela(arg);
    var globalt = !!d.flaggor['--global'];
    if (d.flaggor['--list'] || d.flaggor['-l']) {
      Object.keys(v.gitGlobal).forEach(function (k) { c.ut(k + '=' + v.gitGlobal[k]); });
      if (r) Object.keys(r.repo.config).forEach(function (k) { c.ut(k + '=' + r.repo.config[k]); });
      return;
    }
    if (!d.ord.length) return c.fel('usage: git config [<options>]', 'Skriv t.ex. git config --global user.name "Ditt Namn"');
    var nyckel = d.ord[0].toLowerCase();
    if (d.flaggor['--unset']) {
      if (globalt) delete v.gitGlobal[nyckel]; else if (r) delete r.repo.config[nyckel];
      return;
    }
    if (d.ord.length === 1) {
      var varde = r && har(r.repo.config, nyckel) && !globalt ? r.repo.config[nyckel] : v.gitGlobal[nyckel];
      if (varde === undefined) { c.kod = 1; return; }
      c.ut(varde);
      return;
    }
    if (globalt) v.gitGlobal[nyckel] = d.ord[1];
    else if (r) r.repo.config[nyckel] = d.ord[1];
    else c.fel('fatal: not in a git directory', 'Utan --global sparas inställningen i ett repo, och du står inte i något. Lägg till --global.');
  };

  function installning(v, repo, nyckel) {
    if (repo && har(repo.config, nyckel)) return repo.config[nyckel];
    return v.gitGlobal[nyckel];
  }

  // ---------- status ----------
  kommandon.status = function (v, arg, c, r) {
    var d = dela(arg);
    var repo = r.repo;
    var s = G.status(v, r);
    var gren = repo.HEAD.gren;
    var hh = headHash(repo);
    var rod = function (t) { return c.tty ? D.farg('rod', t) : t; };
    var gron = function (t) { return c.tty ? D.farg('gron', t) : t; };

    // Kort format: git status -s
    if (d.flaggor['-s'] || d.flaggor['--short'] || d.flaggor['-sb']) {
      if (d.flaggor['-sb'] || d.flaggor['-b'] || d.flaggor['--branch']) {
        var l = gren ? uppstromLage(v, repo, gren) : null;
        var rad = '## ' + (gren || 'HEAD (no branch)');
        if (l && !l.borta) {
          rad += '...' + l.namn;
          var extra = [];
          if (l.framfor) extra.push('ahead ' + l.framfor);
          if (l.bakom) extra.push('behind ' + l.bakom);
          if (extra.length) rad += ' [' + extra.join(', ') + ']';
        }
        c.ut(rad);
      }
      var kod = {};
      s.staged.forEach(function (x) { kod[x.p] = [x.typ === 'new file' ? 'A' : x.typ === 'modified' ? 'M' : 'D', ' ']; });
      s.ostaged.forEach(function (x) { kod[x.p] = kod[x.p] || [' ', ' ']; kod[x.p][1] = x.typ === 'modified' ? 'M' : 'D'; });
      s.konflikter.forEach(function (p) { kod[p] = ['U', 'U']; });
      Object.keys(kod).sort().forEach(function (p) { c.ut(gron(kod[p][0]) + rod(kod[p][1]) + ' ' + relVisa(v, r, p)); });
      fallIhopOsparade(repo, s.osparade).forEach(function (p) { c.ut(rod('??') + ' ' + relVisa(v, r, p)); });
      return;
    }

    if (gren) c.ut('On branch ' + gren);
    else c.ut(rod('HEAD detached at ') + kort(hh));
    if (gren) uppstromText(v, repo, gren).forEach(function (t) { c.ut(t); });
    if (!hh) { c.ut(''); c.ut('No commits yet'); c.ut(''); }

    if (repo.slarSamman) {
      if (s.konflikter.length) {
        c.ut('You have unmerged paths.');
        c.ut('  (fix conflicts and run "git commit")');
        c.ut('  (use "git merge --abort" to abort the merge)');
      } else {
        c.ut('All conflicts fixed but you are still merging.');
        c.ut('  (use "git commit" to conclude merge)');
      }
      c.ut('');
    }

    if (s.staged.length) {
      c.ut('Changes to be committed:');
      c.ut(hh ? '  (use "git restore --staged <file>..." to unstage)' : '  (use "git rm --cached <file>..." to unstage)');
      s.staged.forEach(function (x) { c.ut('\t' + gron((x.typ + ':          ').slice(0, 12) + relVisa(v, r, x.p))); });
      c.ut('');
    }
    if (s.konflikter.length) {
      c.ut('Unmerged paths:');
      c.ut('  (use "git add <file>..." to mark resolution)');
      s.konflikter.forEach(function (p) { c.ut('\t' + rod('both modified:   ' + relVisa(v, r, p))); });
      c.ut('');
    }
    if (s.ostaged.length) {
      c.ut('Changes not staged for commit:');
      c.ut('  (use "git add' + (s.ostaged.some(function (x) { return x.typ === 'deleted'; }) ? '/rm' : '') + ' <file>..." to update what will be committed)');
      c.ut('  (use "git restore <file>..." to discard changes in working directory)');
      s.ostaged.forEach(function (x) { c.ut('\t' + rod((x.typ + ':          ').slice(0, 12) + relVisa(v, r, x.p))); });
      c.ut('');
    }
    if (s.osparade.length) {
      c.ut('Untracked files:');
      c.ut('  (use "git add <file>..." to include in what will be committed)');
      fallIhopOsparade(repo, s.osparade).forEach(function (p) { c.ut('\t' + rod(relVisa(v, r, p))); });
      c.ut('');
    }

    if (!s.staged.length && !repo.slarSamman) {
      if (s.ostaged.length) c.ut('no changes added to commit (use "git add" and/or "git commit -a")');
      else if (s.osparade.length) c.ut('nothing added to commit but untracked files present (use "git add" to track)');
      else if (!hh) c.ut('nothing to commit (create/copy files and use "git add" to track)');
      else c.ut('nothing to commit, working tree clean');
    }
  };

  // ---------- add ----------
  kommandon.add = function (v, arg, c, r) {
    var d = dela(arg);
    var repo = r.repo;
    var allt = d.flaggor['-A'] || d.flaggor['--all'];
    var baraKanda = d.flaggor['-u'] || d.flaggor['--update'];
    if (!d.ord.length && !allt && !baraKanda) {
      c.ut('Nothing specified, nothing added.');
      c.ut("hint: Maybe you wanted to say 'git add .'?");
      c.tips('Du måste säga VAD som ska läggas till. "git add ." tar allt i mappen du står i, "git add fil.txt" tar en fil.');
      return;
    }
    var arb = arbetstrad(v, r.rot);
    var regler = ignoreringsregler(v, r.rot);
    var specar = [];
    if (allt || baraKanda) specar.push({ p: '' });
    for (var i = 0; i < d.ord.length; i++) {
      var spec = pathspec(v, r, d.ord[i]);
      if (!spec) return c.fel("fatal: " + d.ord[i] + ": '" + d.ord[i] + "' is outside repository at '" + gitSokvag(v, r.rot).replace(/\/$/, '') + "'",
        'Filen ligger utanför repot. Git kan bara lägga till filer som ligger i repots mapp.');
      specar.push(spec);
    }
    // Kontrollera först att allt som nämns finns, annars gör git ingenting alls.
    for (var k = 0; k < specar.length; k++) {
      var sp = specar[k];
      var traffar = Object.keys(arb).some(function (p) { return passar(sp, p) && (!ignoreras(regler, p) || har(repo.index, p)); }) ||
        Object.keys(repo.index).some(function (p) { return passar(sp, p); });
      if (!traffar && sp.p !== '') {
        var bortvald = Object.keys(arb).some(function (p) { return passar(sp, p); });
        if (bortvald) {
          return c.fel('The following paths are ignored by one of your .gitignore files:\n' + sp.text + '\nhint: Use -f if you really want to add them.',
            'Filen står med i .gitignore. Då hoppar git över den med flit.');
        }
        return c.fel("fatal: pathspec '" + sp.text + "' did not match any files",
          'Git hittar ingen fil som heter så. Kolla stavningen och att du står i rätt mapp (ls eller git status).');
      }
    }
    specar.forEach(function (sp2) {
      Object.keys(arb).forEach(function (p) {
        if (!passar(sp2, p)) return;
        if (baraKanda && !allt && !har(repo.index, p)) return;
        if (ignoreras(regler, p) && !har(repo.index, p)) return;
        repo.index[p] = arb[p];
        avmarkeraKonflikt(repo, p);
      });
      // Filer som är borttagna i mappen tas också bort ur index.
      Object.keys(repo.index).forEach(function (p) {
        if (passar(sp2, p) && !har(arb, p)) { delete repo.index[p]; avmarkeraKonflikt(repo, p); }
      });
    });
  };

  function avmarkeraKonflikt(repo, p) {
    if (!repo.slarSamman) return;
    var i = repo.slarSamman.konflikter.indexOf(p);
    if (i >= 0) repo.slarSamman.konflikter.splice(i, 1);
  }

  // ---------- commit ----------
  kommandon.commit = function (v, arg, c, r) {
    var repo = r.repo;
    var medd = null, allt = false, andra = false, ingenRedigering = false;
    for (var i = 0; i < arg.length; i++) {
      var a = arg[i];
      if (a === '-m' || a === '--message') { medd = (medd ? medd + '\n\n' : '') + (arg[++i] || ''); }
      else if (a.indexOf('--message=') === 0) medd = a.slice(10);
      else if (a === '-a' || a === '--all') allt = true;
      else if (a === '-am' || a === '-ma') { allt = true; medd = arg[++i] || ''; }
      else if (a === '--amend') andra = true;
      else if (a === '--no-edit') ingenRedigering = true;
      else if (a[0] === '-') return c.fel("error: unknown option `" + a.replace(/^-+/, '') + "'", 'Den flaggan finns inte i dojon. Vanligast är: git commit -m "meddelande"');
    }

    if (repo.slarSamman && repo.slarSamman.konflikter.length) {
      return c.fel('error: Committing is not possible because you have unmerged files.\n' +
        "hint: Fix them up in the work tree, and then use 'git add/rm <file>'\n" +
        'hint: as appropriate to mark resolution and make a commit.\nfatal: Exiting because of an unresolved conflict.',
        'Du har en konflikt kvar. Öppna filen, välj vad som ska stå kvar, ta bort raderna med <<<<<<< ======= >>>>>>> och kör sedan git add på filen.');
    }

    if (allt) {
      var arbA = arbetstrad(v, r.rot);
      Object.keys(repo.index).forEach(function (p) {
        if (har(arbA, p)) repo.index[p] = arbA[p]; else delete repo.index[p];
      });
    }

    var hh = headHash(repo);
    var head = trad(v, hh);
    var s = G.status(v, r);

    if (!s.staged.length && !repo.slarSamman && !andra) {
      kommandon.status(v, [], c, r);
      c.kod = 1;
      if (s.ostaged.length || s.osparade.length) {
        c.tips('Inget ligger i staging, så det finns inget att committa. Kör git add först.');
      }
      return;
    }

    var namn = installning(v, repo, 'user.name'), epost = installning(v, repo, 'user.email');
    if (!namn || !epost) {
      return c.fel('Author identity unknown\n\n*** Please tell me who you are.\n\nRun\n\n' +
        '  git config --global user.email "you@example.com"\n  git config --global user.name "Your Name"\n\n' +
        "to set your account's default identity.\nOmit --global to set the identity only in this repository.\n\n" +
        "fatal: unable to auto-detect email address (got '" + v.anvandare + '@' + v.dator + ".(none)')",
        'Git vet inte vem du är. Varje commit ska ha ett namn och en e-post. Kör de två config-raderna en gång, sedan minns git det.');
    }

    if (medd === null) {
      if (repo.slarSamman) medd = repo.slarSamman.medd;
      else if (andra && (ingenRedigering || true) && hh) medd = v.commits[hh].medd;
      else {
        return c.fel('Aborting commit due to empty commit message.',
          'Riktiga git öppnar en textredigerare här. I dojon skriver du meddelandet direkt: git commit -m "Vad du gjorde"');
      }
    }
    if (medd.trim() === '') return c.fel('Aborting commit due to empty commit message.', 'Meddelandet får inte vara tomt.');

    var foraldrar;
    if (andra && hh) foraldrar = v.commits[hh].foraldrar.slice();
    else {
      foraldrar = hh ? [hh] : [];
      if (repo.slarSamman) foraldrar.push(repo.slarSamman.hash);
    }
    var jamfor = andra && hh ? trad(v, foraldrar[0]) : head;
    var ny = G.skapaCommit(v, { trad: kopia(repo.index), foraldrar: foraldrar, medd: medd, namn: namn, epost: epost });
    if (repo.HEAD.gren) repo.grenar[repo.HEAD.gren] = ny; else repo.HEAD.hash = ny;
    var varMerge = !!repo.slarSamman;
    repo.slarSamman = null;

    var var_ = repo.HEAD.gren || 'detached HEAD';
    c.ut('[' + var_ + (foraldrar.length ? '' : ' (root-commit)') + ' ' + kort(ny) + '] ' + medd.split('\n')[0]);
    if (!varMerge) statistik(jamfor, repo.index, false).forEach(function (t) { c.ut(t); });
  };

  // ---------- log ----------
  function ordnaCommits(v, startar) {
    var sedda = {};
    startar.forEach(function (h) { Object.keys(forfader(v, h)).forEach(function (x) { sedda[x] = true; }); });
    return Object.keys(sedda).sort(function (a, b) { return v.commits[b].nr - v.commits[a].nr; });
  }
  G.ordnaCommits = ordnaCommits;

  // Etiketter som visas efter hashen: (HEAD -> main, origin/main)
  function etiketter(repo, h, farga) {
    var ut = [];
    var f = function (namn, t) { return farga ? D.farg(namn, t) : t; };
    var paHead = headHash(repo) === h;
    if (paHead && !repo.HEAD.gren) ut.push(f('cyan', 'HEAD'));
    Object.keys(repo.grenar).sort().forEach(function (g) {
      if (repo.grenar[g] !== h) return;
      if (repo.HEAD.gren === g) ut.unshift(f('cyan', 'HEAD -> ') + f('gron', g));
      else ut.push(f('gron', g));
    });
    Object.keys(repo.fjarrGrenar).sort().forEach(function (g) {
      if (repo.fjarrGrenar[g] === h) ut.push(f('rod', g));
    });
    return ut;
  }

  /* Ritar den lilla grafen till vänster i "git log --graph".
     Varje "fil" (kolumn) är en gren som väntar på en viss commit. */
  function graf(v, ordning) {
    var filer = [];     // vilken commit varje kolumn väntar på
    var rader = [];
    ordning.forEach(function (h) {
      var idx = filer.indexOf(h);
      if (idx < 0) { filer.push(h); idx = filer.length - 1; }
      var tecken = filer.map(function (x, i) { return i === idx ? '*' : '|'; }).join(' ');
      rader.push({ prefix: tecken, hash: h });
      var p = v.commits[h].foraldrar;
      if (p.length === 0) { filer.splice(idx, 1); return; }
      filer[idx] = p[0];
      if (p.length > 1 && filer.indexOf(p[1]) < 0) {
        filer.splice(idx + 1, 0, p[1]);
        rader.push({ prefix: filer.map(function (x, i) { return i === idx ? '|\\' : (i === idx + 1 ? '' : '|'); }).filter(function (x) { return x !== ''; }).join(' '), hash: null });
      }
      // Två kolumner som väntar på samma commit går ihop till en.
      var forsta = filer.indexOf(filer[idx]);
      var dubbel = filer.indexOf(filer[idx], forsta + 1);
      if (dubbel >= 0) {
        rader.push({ prefix: filer.map(function (x, i) { return i === forsta ? '|/' : (i === dubbel ? '' : '|'); }).filter(function (x) { return x !== ''; }).join(' '), hash: null });
        filer.splice(dubbel, 1);
      }
    });
    return rader;
  }

  kommandon.log = function (v, arg, c, r) {
    var repo = r.repo;
    var enrad = false, antal = Infinity, alla = false, medGraf = false;
    var start = null;
    for (var i = 0; i < arg.length; i++) {
      var a = arg[i];
      if (a === '--oneline') enrad = true;
      else if (a === '--all') alla = true;
      else if (a === '--graph') medGraf = true;
      else if (a === '-n') antal = parseInt(arg[++i], 10);
      else if (/^-\d+$/.test(a)) antal = parseInt(a.slice(1), 10);
      else if (/^-n\d+$/.test(a)) antal = parseInt(a.slice(2), 10);
      else if (a.indexOf('--max-count=') === 0) antal = parseInt(a.slice(12), 10);
      else if (a === '--decorate' || a === '--stat' || a === '--no-decorate') { /* tas emot men gör inget */ }
      else if (a[0] === '-') return c.fel('fatal: unrecognized argument: ' + a);
      else {
        start = losRef(v, repo, a);
        if (!start) return c.fel("fatal: ambiguous argument '" + a + "': unknown revision or path not in the working tree.", 'Det finns ingen gren eller commit som heter så. Kolla med git branch.');
      }
    }
    var hh = headHash(repo);
    if (!hh && !start) {
      return c.fel("fatal: your current branch '" + (repo.HEAD.gren || 'HEAD') + "' does not have any commits yet",
        'Här finns inga commits än. Gör din första med git add och git commit.');
    }
    var startar = [start || hh];
    if (alla) {
      Object.keys(repo.grenar).forEach(function (g) { startar.push(repo.grenar[g]); });
      Object.keys(repo.fjarrGrenar).forEach(function (g) { startar.push(repo.fjarrGrenar[g]); });
    }
    var ordning = ordnaCommits(v, startar);
    var rader = medGraf ? graf(v, ordning) : ordning.map(function (h) { return { prefix: '', hash: h }; });
    var gul = function (t) { return c.tty ? D.farg('gul', t) : t; };
    var visade = 0;
    for (var k = 0; k < rader.length; k++) {
      var rad = rader[k];
      if (!rad.hash) { if (visade < antal) c.ut(rad.prefix); continue; }
      if (visade >= antal) break;
      visade++;
      var cm = v.commits[rad.hash];
      var et = etiketter(repo, rad.hash, c.tty);
      var etText = et.length ? ' ' + gul('(') + et.join(gul(', ')) + gul(')') : '';
      var pre = rad.prefix ? rad.prefix + ' ' : '';
      if (enrad) {
        c.ut(pre + gul(kort(rad.hash)) + etText + ' ' + cm.medd.split('\n')[0]);
      } else {
        var indrag = rad.prefix ? rad.prefix.replace(/\*/g, '|') + ' ' : '';
        c.ut(pre + gul('commit ' + rad.hash) + etText);
        if (cm.foraldrar.length > 1) c.ut(indrag + 'Merge: ' + cm.foraldrar.map(kort).join(' '));
        c.ut(indrag + 'Author: ' + cm.namn + ' <' + cm.epost + '>');
        c.ut(indrag + 'Date:   ' + gitDatum(cm.tid));
        c.ut(indrag);
        cm.medd.split('\n').forEach(function (m) { c.ut(indrag + '    ' + m); });
        if (k < rader.length - 1 && visade < antal) c.ut(indrag);
      }
    }
  };

  // ---------- diff ----------
  function diffText(a, b, c, specar) {
    var rader = [];
    var f = function (namn, t) { return c.tty ? D.farg(namn, t) : t; };
    andradeSokvagar(a, b).forEach(function (p) {
      if (specar && specar.length && !specar.some(function (s) { return passar(s, p); })) return;
      var gammal = har(a, p) ? a[p] : null, ny = har(b, p) ? b[p] : null;
      rader.push(f('fet', 'diff --git a/' + p + ' b/' + p));
      if (gammal === null) rader.push(f('fet', 'new file mode 100644'));
      if (ny === null) rader.push(f('fet', 'deleted file mode 100644'));
      rader.push(f('fet', 'index ' + (gammal === null ? '0000000' : kort(hash(gammal))) + '..' + (ny === null ? '0000000' : kort(hash(ny))) + (gammal !== null && ny !== null ? ' 100644' : '')));
      rader.push(f('fet', '--- ' + (gammal === null ? '/dev/null' : 'a/' + p)));
      rader.push(f('fet', '+++ ' + (ny === null ? '/dev/null' : 'b/' + p)));
      DF.hunkar(gammal || '', ny || '').forEach(function (h) {
        rader.push(f('cyan', h.rubrik));
        h.rader.forEach(function (t) { rader.push(t[0] === '+' ? f('gron', t) : t[0] === '-' ? f('rod', t) : t); });
      });
    });
    return rader;
  }

  kommandon.diff = function (v, arg, c, r) {
    var repo = r.repo;
    var d = dela(arg);
    var staged = d.flaggor['--staged'] || d.flaggor['--cached'];
    var refs = [], specar = [];
    var efter = false;
    for (var i = 0; i < arg.length; i++) {
      var a = arg[i];
      if (a === '--') { efter = true; continue; }
      if (a[0] === '-' && !efter) continue;
      if (!efter && a.indexOf('..') > 0 && !FS.finns(v, FS.tolka(v, a))) {
        var delar = a.split(/\.{2,3}/);
        var h1 = losRef(v, repo, delar[0]), h2 = losRef(v, repo, delar[1] || 'HEAD');
        if (!h1 || !h2) return c.fel("fatal: ambiguous argument '" + a + "': unknown revision or path not in the working tree.");
        refs.push(h1, h2);
        continue;
      }
      var h = efter ? null : losRef(v, repo, a);
      if (h && !FS.finns(v, FS.tolka(v, a))) { refs.push(h); continue; }
      var sp = pathspec(v, r, a);
      if (sp) specar.push(sp);
    }
    var fran, till;
    if (refs.length >= 2) { fran = trad(v, refs[0]); till = trad(v, refs[1]); }
    else if (refs.length === 1) { fran = trad(v, refs[0]); till = staged ? repo.index : filtreraKanda(repo, arbetstrad(v, r.rot)); }
    else if (staged) { fran = trad(v, headHash(repo)); till = repo.index; }
    else { fran = repo.index; till = filtreraKanda(repo, arbetstrad(v, r.rot)); }

    if (d.flaggor['--name-only']) {
      andradeSokvagar(fran, till).forEach(function (p) { c.ut(p); });
      return;
    }
    if (d.flaggor['--stat']) { statistik(fran, till, true).forEach(function (t) { c.ut(t); }); return; }
    diffText(fran, till, c, specar).forEach(function (t) { c.ut(t); });
  };

  // git diff visar bara filer som git redan känner till (inte ospårade).
  function filtreraKanda(repo, arb) {
    var ut = {};
    Object.keys(arb).forEach(function (p) { if (har(repo.index, p)) ut[p] = arb[p]; });
    return ut;
  }

  // ---------- show ----------
  kommandon.show = function (v, arg, c, r) {
    var repo = r.repo;
    var d = dela(arg);
    var h = losRef(v, repo, d.ord[0] || 'HEAD');
    if (!h) return c.fel("fatal: ambiguous argument '" + (d.ord[0] || 'HEAD') + "': unknown revision or path not in the working tree.");
    var cm = v.commits[h];
    var gul = function (t) { return c.tty ? D.farg('gul', t) : t; };
    var et = etiketter(repo, h, c.tty);
    c.ut(gul('commit ' + h) + (et.length ? ' ' + gul('(') + et.join(gul(', ')) + gul(')') : ''));
    if (cm.foraldrar.length > 1) c.ut('Merge: ' + cm.foraldrar.map(kort).join(' '));
    c.ut('Author: ' + cm.namn + ' <' + cm.epost + '>');
    c.ut('Date:   ' + gitDatum(cm.tid));
    c.ut('');
    cm.medd.split('\n').forEach(function (m) { c.ut('    ' + m); });
    c.ut('');
    diffText(trad(v, cm.foraldrar[0]), cm.trad, c).forEach(function (t) { c.ut(t); });
  };

  // ---------- branch ----------
  function giltigtGrennamn(namn) {
    return /^[^\s~^:?*\[\\]+$/.test(namn) && namn[0] !== '-' && namn.indexOf('..') < 0 && !/\/$|\.lock$/.test(namn);
  }

  kommandon.branch = function (v, arg, c, r) {
    var repo = r.repo;
    var d = dela(arg);
    var f = d.flaggor;
    var hh = headHash(repo);

    if (f['--show-current']) { if (repo.HEAD.gren) c.ut(repo.HEAD.gren); return; }

    if (f['-d'] || f['-D'] || f['--delete']) {
      if (!d.ord.length) return c.fel('fatal: branch name required');
      d.ord.forEach(function (namn) {
        if (!har(repo.grenar, namn)) return c.fel("error: branch '" + namn + "' not found.", 'Det finns ingen gren som heter så. Kör git branch för att se vilka som finns.');
        if (repo.HEAD.gren === namn) {
          return c.fel("error: Cannot delete branch '" + namn + "' checked out at '" + gitSokvag(v, r.rot).replace(/\/$/, '') + "'",
            'Du kan inte ta bort grenen du står på. Byt gren först med git switch.');
        }
        if (!f['-D'] && !arForfader(v, repo.grenar[namn], hh)) {
          return c.fel("error: The branch '" + namn + "' is not fully merged.\nIf you are sure you want to delete it, run 'git branch -D " + namn + "'.",
            'Grenen har commits som inte finns någon annanstans. Git vill skydda dem. Slå ihop grenen först (git merge) eller använd -D om du verkligen vill kasta dem.');
        }
        c.ut('Deleted branch ' + namn + ' (was ' + kort(repo.grenar[namn]) + ').');
        delete repo.grenar[namn];
        delete repo.uppstrom[namn];
      });
      return;
    }

    if (f['-m'] || f['-M'] || f['--move']) {
      var fran = d.ord.length > 1 ? d.ord[0] : repo.HEAD.gren;
      var till = d.ord.length > 1 ? d.ord[1] : d.ord[0];
      if (!till) return c.fel('fatal: branch name required');
      if (!giltigtGrennamn(till)) return c.fel("fatal: '" + till + "' is not a valid branch name");
      if (har(repo.grenar, till) && !f['-M']) return c.fel("fatal: a branch named '" + till + "' already exists");
      if (har(repo.grenar, fran)) { repo.grenar[till] = repo.grenar[fran]; delete repo.grenar[fran]; }
      if (repo.uppstrom[fran]) { repo.uppstrom[till] = repo.uppstrom[fran]; delete repo.uppstrom[fran]; }
      if (repo.HEAD.gren === fran) repo.HEAD.gren = till;
      return;
    }

    var uVal = f['--set-upstream-to'];
    if (uVal || f['-u']) {
      var mal = uVal && uVal !== true ? uVal : d.ord[0];
      if (!mal || !har(repo.fjarrGrenar, mal)) return c.fel("fatal: the requested upstream branch '" + (mal || '') + "' does not exist");
      var bitar = mal.split('/');
      repo.uppstrom[repo.HEAD.gren] = { fjarr: bitar[0], gren: bitar.slice(1).join('/') };
      c.ut("branch '" + repo.HEAD.gren + "' set up to track '" + mal + "'.");
      return;
    }

    if (d.ord.length) {
      // Skapa en ny gren (utan att byta till den).
      var namn = d.ord[0];
      if (!giltigtGrennamn(namn)) return c.fel("fatal: '" + namn + "' is not a valid branch name", 'Grennamn får inte ha mellanslag eller konstiga tecken. Använd bindestreck, t.ex. ny-funktion.');
      if (har(repo.grenar, namn)) return c.fel("fatal: a branch named '" + namn + "' already exists", 'Grenen finns redan. Byt till den med git switch ' + namn + '.');
      var startH = d.ord[1] ? losRef(v, repo, d.ord[1]) : hh;
      if (!startH) return c.fel(d.ord[1] ? "fatal: not a valid object name: '" + d.ord[1] + "'" : "fatal: not a valid object name: '" + (repo.HEAD.gren || 'HEAD') + "'",
        'Du måste göra minst en commit innan du kan skapa grenar.');
      repo.grenar[namn] = startH;
      return;
    }

    // Lista grenar
    var gron = function (t) { return c.tty ? D.farg('gron', t) : t; };
    var rod = function (t) { return c.tty ? D.farg('rod', t) : t; };
    var utforlig = f['-v'] || f['-vv'];
    if (!f['-r']) {
      if (!repo.HEAD.gren && hh) c.ut('* ' + gron('(HEAD detached at ' + kort(hh) + ')'));
      Object.keys(repo.grenar).sort().forEach(function (g) {
        var extra = utforlig ? ' ' + kort(repo.grenar[g]) + ' ' + v.commits[repo.grenar[g]].medd.split('\n')[0] : '';
        if (repo.HEAD.gren === g) c.ut('* ' + gron(g) + extra);
        else c.ut('  ' + g + extra);
      });
    }
    if (f['-a'] || f['-r'] || f['--all']) {
      Object.keys(repo.fjarrGrenar).sort().forEach(function (g) { c.ut('  ' + rod((f['-r'] ? '' : 'remotes/') + g)); });
    }
  };

  // ---------- switch / checkout ----------
  function krockFel(c, krockar, vad) {
    c.fel('error: Your local changes to the following files would be overwritten by ' + vad + ':\n' +
      krockar.map(function (p) { return '\t' + p; }).join('\n') + '\n' +
      'Please commit your changes or stash them before you ' + (vad === 'merge' ? 'merge' : 'switch branches') + '.\nAborting',
      'Du har ändringar som inte är sparade i en commit, och de skulle skrivas över. Gör en commit först, eller lägg undan dem med git stash.');
  }

  function bytGren(v, c, r, namn, val) {
    var repo = r.repo;
    var hh = headHash(repo);
    if (val.skapa) {
      if (!giltigtGrennamn(namn)) return c.fel("fatal: '" + namn + "' is not a valid branch name", 'Grennamn får inte ha mellanslag. Använd bindestreck.');
      if (har(repo.grenar, namn)) return c.fel("fatal: a branch named '" + namn + "' already exists", 'Grenen finns redan. Byt till den utan -c: git switch ' + namn);
      var startH = val.start ? losRef(v, repo, val.start) : hh;
      if (val.start && !startH) return c.fel("fatal: invalid reference: " + val.start);
      if (startH && startH !== hh) {
        var krock1 = bytTrad(v, r, trad(v, hh), trad(v, startH));
        if (krock1.length) return krockFel(c, krock1, 'checkout');
      }
      if (startH) repo.grenar[namn] = startH;
      repo.HEAD = { gren: namn };
      c.ut("Switched to a new branch '" + namn + "'");
      return;
    }
    if (har(repo.grenar, namn)) {
      if (repo.HEAD.gren === namn) { c.ut("Already on '" + namn + "'"); uppstromText(v, repo, namn).slice(0, 1).forEach(function (t) { c.ut(t); }); return; }
      var krock2 = bytTrad(v, r, trad(v, hh), trad(v, repo.grenar[namn]));
      if (krock2.length) return krockFel(c, krock2, 'checkout');
      repo.HEAD = { gren: namn };
      repo.slarSamman = null;
      c.ut("Switched to branch '" + namn + "'");
      uppstromText(v, repo, namn).filter(function (t) { return t !== ''; }).forEach(function (t) { c.ut(t); });
      return;
    }
    // Finns grenen bara på GitHub (origin/namn)? Då skapas en lokal gren som följer den.
    var fjarrNamn = Object.keys(repo.fjarrGrenar).filter(function (g) { return g.split('/').slice(1).join('/') === namn; })[0];
    if (fjarrNamn) {
      var krock3 = bytTrad(v, r, trad(v, hh), trad(v, repo.fjarrGrenar[fjarrNamn]));
      if (krock3.length) return krockFel(c, krock3, 'checkout');
      repo.grenar[namn] = repo.fjarrGrenar[fjarrNamn];
      repo.uppstrom[namn] = { fjarr: fjarrNamn.split('/')[0], gren: namn };
      repo.HEAD = { gren: namn };
      c.ut("branch '" + namn + "' set up to track '" + fjarrNamn + "'.");
      c.ut("Switched to a new branch '" + namn + "'");
      return;
    }
    return 'saknas';
  }

  kommandon['switch'] = function (v, arg, c, r) {
    var d = dela(arg);
    var skapa = d.flaggor['-c'] || d.flaggor['-C'] || d.flaggor['--create'];
    if (!d.ord.length) return c.fel('fatal: missing branch or commit argument', 'Skriv vilken gren du vill byta till: git switch main');
    var res = bytGren(v, c, r, d.ord[0], { skapa: skapa, start: d.ord[1] });
    if (res === 'saknas') {
      if (losRef(v, r.repo, d.ord[0])) {
        return c.fel("fatal: a branch is expected, got commit '" + d.ord[0] + "'\nhint: If you want to detach HEAD at the commit, try again with the --detach option.");
      }
      c.fel('fatal: invalid reference: ' + d.ord[0], 'Det finns ingen gren som heter så. Se alla med git branch. Vill du skapa en ny? git switch -c ' + d.ord[0]);
    }
  };

  kommandon.checkout = function (v, arg, c, r) {
    var repo = r.repo;
    var d = dela(arg);
    if (d.flaggor['-b'] || d.flaggor['-B']) {
      if (!d.ord.length) return c.fel("error: switch `b' requires a value");
      bytGren(v, c, r, d.ord[0], { skapa: true, start: d.ord[1] });
      return;
    }
    if (!d.ord.length) return c.fel('fatal: you must specify a branch or path', 'Skriv en gren (git checkout main) eller en fil (git checkout -- fil.txt).');

    // git checkout -- fil  = släng mina ändringar i filen
    if (!d.flaggor['--']) {
      var res = bytGren(v, c, r, d.ord[0], {});
      if (res !== 'saknas') return;
      var h = losRef(v, repo, d.ord[0]);
      if (h && d.ord.length === 1) {
        var krock = bytTrad(v, r, trad(v, headHash(repo)), trad(v, h));
        if (krock.length) return krockFel(c, krock, 'checkout');
        repo.HEAD = { hash: h };
        c.ut("Note: switching to '" + d.ord[0] + "'.");
        c.ut('');
        c.ut("You are in 'detached HEAD' state. You can look around, make experimental");
        c.ut('changes and commit them, and you can discard any commits you make in this');
        c.ut('state without impacting any branches by switching back to a branch.');
        c.ut('');
        c.ut('HEAD is now at ' + kort(h) + ' ' + v.commits[h].medd.split('\n')[0]);
        c.tips('"Detached HEAD" betyder att du tittar på en gammal commit och inte står på någon gren. Gå tillbaka med git switch main.');
        return;
      }
    }
    aterstall(v, c, r, d.ord, { arbete: true }, 'checkout');
  };

  // ---------- restore ----------
  /* Återställer filer.
       arbete: kopiera från index till arbetsmappen (släng mina ändringar)
       staged: kopiera från senaste commit till index (plocka ur staging) */
  function aterstall(v, c, r, ord, val, kommando) {
    var repo = r.repo;
    var head = val.kalla ? trad(v, val.kalla) : trad(v, headHash(repo));
    var specar = [];
    for (var i = 0; i < ord.length; i++) {
      var sp = pathspec(v, r, ord[i]);
      if (!sp) return c.fel("error: pathspec '" + ord[i] + "' did not match any file(s) known to git");
      var kand = Object.keys(repo.index).concat(Object.keys(head)).some(function (p) { return passar(sp, p); });
      if (!kand) {
        return c.fel("error: pathspec '" + ord[i] + "' did not match any file(s) known to git",
          kommando === 'checkout' ? 'Git hittar varken en gren eller en fil som heter så.' : 'Git känner inte till någon fil som heter så. Kolla stavningen med git status.');
      }
      specar.push(sp);
    }
    specar.forEach(function (sp2) {
      if (val.staged) {
        var alla = {};
        Object.keys(repo.index).concat(Object.keys(head)).forEach(function (p) { alla[p] = true; });
        Object.keys(alla).forEach(function (p) {
          if (!passar(sp2, p)) return;
          if (har(head, p)) repo.index[p] = head[p]; else delete repo.index[p];
        });
      }
      if (val.arbete) {
        var kalla = val.kalla ? head : repo.index;
        Object.keys(kalla).forEach(function (p) {
          if (passar(sp2, p)) skrivArbetsfil(v, r.rot, p, kalla[p]);
        });
      }
    });
  }

  kommandon.restore = function (v, arg, c, r) {
    var d = dela(arg);
    var staged = !!(d.flaggor['--staged'] || d.flaggor['-S']);
    var arbete = !!(d.flaggor['--worktree'] || d.flaggor['-W']) || !staged;
    var kalla = null;
    if (d.flaggor['--source']) {
      kalla = losRef(v, r.repo, d.flaggor['--source']);
      if (!kalla) return c.fel("fatal: could not resolve " + d.flaggor['--source']);
    }
    if (!d.ord.length) return c.fel('fatal: you must specify path(s) to restore', 'Skriv vilken fil du vill återställa, t.ex. git restore fil.txt (eller . för alla).');
    aterstall(v, c, r, d.ord, { staged: staged, arbete: arbete, kalla: kalla }, 'restore');
  };

  // ---------- reset ----------
  kommandon.reset = function (v, arg, c, r) {
    var repo = r.repo;
    var d = dela(arg);
    var lage = d.flaggor['--hard'] ? 'hard' : d.flaggor['--soft'] ? 'soft' : 'mixed';
    var hh = headHash(repo);
    var mal = hh;
    var ord = d.ord.slice();
    if (ord.length && !d.flaggor['--']) {
      var h = losRef(v, repo, ord[0]);
      if (h && !FS.finns(v, FS.tolka(v, ord[0]))) { mal = h; ord.shift(); }
    }
    if (ord.length) {
      // git reset fil  = plocka filen ur staging
      aterstall(v, c, r, ord, { staged: true, kalla: mal }, 'reset');
    } else {
      if (!mal) {
        if (lage !== 'soft') repo.index = {};
        return;
      }
      var gammal = trad(v, hh);
      var ny = trad(v, mal);
      if (lage === 'hard') {
        // Allt som git känner till skrivs över. Ospårade filer rörs inte.
        var kanda = {};
        Object.keys(repo.index).concat(Object.keys(gammal)).forEach(function (p) { kanda[p] = true; });
        Object.keys(kanda).forEach(function (p) { if (!har(ny, p)) skrivArbetsfil(v, r.rot, p, null); });
        Object.keys(ny).forEach(function (p) { skrivArbetsfil(v, r.rot, p, ny[p]); });
      }
      if (lage !== 'soft') repo.index = kopia(ny);
      if (repo.HEAD.gren) repo.grenar[repo.HEAD.gren] = mal; else repo.HEAD.hash = mal;
      repo.slarSamman = null;
      if (lage === 'hard') { c.ut('HEAD is now at ' + kort(mal) + ' ' + v.commits[mal].medd.split('\n')[0]); return; }
    }
    if (lage === 'mixed') {
      var s = G.status(v, r);
      if (s.ostaged.length) {
        c.ut('Unstaged changes after reset:');
        s.ostaged.forEach(function (x) { c.ut((x.typ === 'modified' ? 'M' : 'D') + '\t' + x.p); });
      }
    }
  };

  // ---------- rm / mv ----------
  kommandon.rm = function (v, arg, c, r) {
    var repo = r.repo;
    var d = dela(arg);
    var rekursivt = d.flaggor['-r'] || d.flaggor['-R'] || d.flaggor['-rf'];
    var tvinga = d.flaggor['-f'] || d.flaggor['--force'] || d.flaggor['-rf'];
    var baraIndex = d.flaggor['--cached'];
    if (!d.ord.length) return c.fel('usage: git rm [-f | --force] [-n] [-r] [--cached] <pathspec>...');
    var arb = arbetstrad(v, r.rot);
    var head = trad(v, headHash(repo));
    var bort = [];
    for (var i = 0; i < d.ord.length; i++) {
      var sp = pathspec(v, r, d.ord[i]);
      var traffar = sp ? Object.keys(repo.index).filter(function (p) { return passar(sp, p); }) : [];
      if (!traffar.length) return c.fel("fatal: pathspec '" + d.ord[i] + "' did not match any files", 'Git känner inte till någon fil som heter så.');
      if (sp.p !== undefined && traffar.length && traffar[0] !== sp.p && !rekursivt) {
        return c.fel("fatal: not removing '" + d.ord[i] + "' recursively without -r", 'Det är en mapp. Lägg till -r för att ta bort mappen med allt innehåll.');
      }
      bort = bort.concat(traffar);
    }
    if (!tvinga && !baraIndex) {
      var andrade = bort.filter(function (p) { return har(arb, p) && (arb[p] !== repo.index[p] || repo.index[p] !== head[p]); });
      if (andrade.length) {
        return c.fel('error: the following file' + (andrade.length > 1 ? 's have' : ' has') + ' local modifications:\n' +
          andrade.map(function (p) { return '    ' + p; }).join('\n') + '\n(use --cached to keep the file, or -f to force removal)',
          'Filen har ändringar som inte är sparade. Git vill inte kasta dem av misstag.');
      }
    }
    bort.forEach(function (p) {
      delete repo.index[p];
      if (!baraIndex) skrivArbetsfil(v, r.rot, p, null);
      c.ut("rm '" + p + "'");
    });
  };

  kommandon.mv = function (v, arg, c, r) {
    var repo = r.repo;
    var d = dela(arg);
    if (d.ord.length !== 2) return c.fel('usage: git mv [<options>] <source>... <destination>');
    var fran = pathspec(v, r, d.ord[0]);
    var tillSeg = FS.tolka(v, d.ord[1]);
    var franSeg = FS.tolka(v, d.ord[0]);
    if (!fran || !FS.finns(v, franSeg)) return c.fel('fatal: bad source, source=' + d.ord[0] + ', destination=' + d.ord[1], 'Filen du vill flytta finns inte.');
    var kanda = Object.keys(repo.index).filter(function (p) { return passar(fran, p); });
    if (!kanda.length) return c.fel('fatal: not under version control, source=' + d.ord[0] + ', destination=' + d.ord[1], 'Git känner inte till filen än. Kör git add på den först, eller använd vanliga mv.');
    if (FS.arMapp(v, tillSeg)) tillSeg = tillSeg.concat([franSeg[franSeg.length - 1]]);
    if (!FS.borjarMed(v, tillSeg, r.rot)) return c.fel("fatal: " + d.ord[1] + ": '" + d.ord[1] + "' is outside repository");
    var res = FS.flytta(v, franSeg, tillSeg);
    if (!res.ok) return c.fel('fatal: destination exists, source=' + d.ord[0] + ', destination=' + d.ord[1]);
    var nyBas = tillSeg.slice(r.rot.length).join('/');
    kanda.forEach(function (p) {
      var ny = nyBas + p.slice(fran.p.length);
      repo.index[ny] = repo.index[p];
      delete repo.index[p];
    });
  };

  // ---------- remote ----------
  kommandon.remote = function (v, arg, c, r) {
    var repo = r.repo;
    var d = dela(arg);
    var under = d.ord[0];
    if (!under) {
      Object.keys(repo.fjarrar).sort().forEach(function (n) {
        if (d.flaggor['-v'] || d.flaggor['--verbose']) {
          c.ut(n + '\t' + repo.fjarrar[n] + ' (fetch)');
          c.ut(n + '\t' + repo.fjarrar[n] + ' (push)');
        } else c.ut(n);
      });
      return;
    }
    var namn = d.ord[1], url = d.ord[2];
    if (under === 'add') {
      if (!namn || !url) return c.fel('usage: git remote add [<options>] <name> <url>', 'Skriv både ett namn och en adress: git remote add origin git@github.com:du/repo.git');
      if (har(repo.fjarrar, namn)) return c.fel('error: remote ' + namn + ' already exists.', 'Det finns redan en koppling som heter ' + namn + '. Se den med git remote -v. Byt adress med git remote set-url.');
      repo.fjarrar[namn] = url;
      return;
    }
    if (under === 'remove' || under === 'rm') {
      if (!har(repo.fjarrar, namn)) return c.fel("error: No such remote: '" + namn + "'");
      delete repo.fjarrar[namn];
      Object.keys(repo.fjarrGrenar).forEach(function (g) { if (g.indexOf(namn + '/') === 0) delete repo.fjarrGrenar[g]; });
      Object.keys(repo.uppstrom).forEach(function (g) { if (repo.uppstrom[g].fjarr === namn) delete repo.uppstrom[g]; });
      return;
    }
    if (under === 'set-url') {
      if (!har(repo.fjarrar, namn)) return c.fel("error: No such remote '" + namn + "'");
      if (!url) return c.fel('usage: git remote set-url [--push] <name> <newurl> [<oldurl>]');
      repo.fjarrar[namn] = url;
      return;
    }
    if (under === 'get-url') {
      if (!har(repo.fjarrar, namn)) return c.fel("error: No such remote '" + namn + "'");
      c.ut(repo.fjarrar[namn]);
      return;
    }
    if (under === 'rename') {
      if (!har(repo.fjarrar, namn)) return c.fel("error: No such remote: '" + namn + "'");
      repo.fjarrar[url] = repo.fjarrar[namn]; delete repo.fjarrar[namn];
      Object.keys(repo.fjarrGrenar).forEach(function (g) {
        if (g.indexOf(namn + '/') === 0) { repo.fjarrGrenar[url + g.slice(namn.length)] = repo.fjarrGrenar[g]; delete repo.fjarrGrenar[g]; }
      });
      Object.keys(repo.uppstrom).forEach(function (g) { if (repo.uppstrom[g].fjarr === namn) repo.uppstrom[g].fjarr = url; });
      return;
    }
    c.fel("error: unknown subcommand: `" + under + "'\nusage: git remote [-v | --verbose]\n   or: git remote add <name> <url>\n   or: git remote remove <name>\n   or: git remote set-url <name> <newurl>");
  };

  // ---------- fetch ----------
  // Hämtar läget från GitHub. Svar: rader att skriva ut, eller null vid fel.
  function hamta(v, c, r, fjarrNamn) {
    var repo = r.repo;
    if (!har(repo.fjarrar, fjarrNamn)) {
      c.fel("fatal: '" + fjarrNamn + "' does not appear to be a git repository\nfatal: Could not read from remote repository.\n\nPlease make sure you have the correct access rights\nand the repository exists.",
        'Det finns ingen koppling som heter ' + fjarrNamn + '. Kolla med git remote -v.');
      return null;
    }
    var url = repo.fjarrar[fjarrNamn];
    var fjarr = hittaFjarr(v, url);
    if (!fjarr) {
      c.fel("remote: Repository not found.\nfatal: repository '" + url + "' not found",
        'GitHub hittar inget repo på den adressen. Oftast är adressen felstavad. Kolla med git remote -v och rätta med git remote set-url origin <adress>.');
      return null;
    }
    var rader = [];
    Object.keys(fjarr.grenar).sort().forEach(function (g) {
      var namn = fjarrNamn + '/' + g;
      var gammal = repo.fjarrGrenar[namn], ny = fjarr.grenar[g];
      if (gammal === ny) return;
      if (!gammal) rader.push(' * [new branch]      ' + (g + '          ').slice(0, Math.max(10, g.length)) + ' -> ' + namn);
      else rader.push('   ' + kort(gammal) + '..' + kort(ny) + '  ' + (g + '          ').slice(0, Math.max(10, g.length)) + ' -> ' + namn);
      repo.fjarrGrenar[namn] = ny;
    });
    if (rader.length) rader.unshift('From ' + urlVisa(url).replace(/\.git$/, ''));
    return rader;
  }

  kommandon.fetch = function (v, arg, c, r) {
    var d = dela(arg);
    var repo = r.repo;
    var namn = d.ord[0] || (repo.HEAD.gren && repo.uppstrom[repo.HEAD.gren] ? repo.uppstrom[repo.HEAD.gren].fjarr : 'origin');
    if (!d.ord.length && !Object.keys(repo.fjarrar).length) return;
    var rader = hamta(v, c, r, namn);
    if (rader) rader.forEach(function (t) { c.ut(t); });
  };

  // ---------- merge ----------
  /* Slår ihop commiten "deras" med den vi står på.
     etikett = namnet som visas i konfliktmarkörerna.
     medd    = meddelandet på merge-commiten.              */
  function slaSamman(v, c, r, deras, etikett, medd, val) {
    var repo = r.repo;
    val = val || {};
    var hh = headHash(repo);

    if (!hh) {
      // Tomt repo: ta bara över den andra grenen rakt av.
      var krock0 = bytTrad(v, r, {}, trad(v, deras));
      if (krock0.length) return krockFel(c, krock0, 'merge');
      if (repo.HEAD.gren) repo.grenar[repo.HEAD.gren] = deras; else repo.HEAD.hash = deras;
      return;
    }
    if (arForfader(v, deras, hh)) { c.ut('Already up to date.'); return; }

    if (arForfader(v, hh, deras) && !val.ingenFf) {
      // "Fast-forward": vi har inget eget nytt, så grenen flyttas bara fram.
      var krock = bytTrad(v, r, trad(v, hh), trad(v, deras));
      if (krock.length) return krockFel(c, krock, 'merge');
      if (repo.HEAD.gren) repo.grenar[repo.HEAD.gren] = deras; else repo.HEAD.hash = deras;
      c.ut('Updating ' + kort(hh) + '..' + kort(deras));
      c.ut('Fast-forward');
      statistik(trad(v, hh), trad(v, deras), true).forEach(function (t) { c.ut(t); });
      return;
    }
    if (val.baraFf) {
      return c.fel('fatal: Not possible to fast-forward, aborting.', 'Båda sidor har nya commits, så det går inte att bara flytta fram grenen. Kör utan --ff-only.');
    }

    // Riktig sammanslagning med tre versioner.
    var s = G.status(v, r);
    if (s.staged.length) {
      return c.fel('error: Your local changes to the following files would be overwritten by merge:\n' +
        s.staged.map(function (x) { return '\t' + x.p; }).join('\n') + '\nPlease commit your changes or stash them before you merge.\nAborting',
        'Du har saker i staging. Gör en commit av dem först, sedan kan du slå ihop.');
    }
    var bas = gemensamBas(v, hh, deras);
    var head = trad(v, hh);
    var res = slaIhopTrad(trad(v, bas), head, trad(v, deras), 'HEAD', etikett);
    // Egna ändringar som inte är committade får inte skrivas över.
    var ror = andradeSokvagar(head, res.trad);
    var krockar = ror.filter(function (p) { return (har(s.arb, p) ? s.arb[p] : undefined) !== (har(head, p) ? head[p] : undefined); });
    if (krockar.length) return krockFel(c, krockar, 'merge');

    res.rader.forEach(function (t) { c.ut(t); });
    ror.forEach(function (p) {
      skrivArbetsfil(v, r.rot, p, har(res.trad, p) ? res.trad[p] : null);
      if (res.konflikter.indexOf(p) >= 0) return;     // konfliktfiler läggs inte i index förrän du kört git add
      if (har(res.trad, p)) repo.index[p] = res.trad[p]; else delete repo.index[p];
    });

    if (res.konflikter.length) {
      repo.slarSamman = { hash: deras, namn: etikett, medd: medd, konflikter: res.konflikter.slice() };
      c.ut('Automatic merge failed; fix conflicts and then commit the result.');
      c.kod = 1;
      c.tips('Konflikt! Båda sidor har ändrat samma rader, och git vet inte vilken som ska gälla. Öppna filen, välj det som ska stå kvar, ta bort raderna med <<<<<<< ======= >>>>>>>, kör git add på filen och sedan git commit.');
      return;
    }
    var namn = installning(v, repo, 'user.name') || 'Hannes', epost = installning(v, repo, 'user.email') || 'hannes@example.com';
    var ny = G.skapaCommit(v, { trad: kopia(repo.index), foraldrar: [hh, deras], medd: medd, namn: namn, epost: epost });
    if (repo.HEAD.gren) repo.grenar[repo.HEAD.gren] = ny; else repo.HEAD.hash = ny;
    c.ut("Merge made by the 'ort' strategy.");
    statistik(head, repo.index, true).forEach(function (t) { c.ut(t); });
  }

  function avbrytMerge(v, r) {
    var repo = r.repo;
    var head = trad(v, headHash(repo));
    var arb = arbetstrad(v, r.rot);
    Object.keys(repo.index).concat(repo.slarSamman.konflikter).forEach(function (p) {
      if (!har(head, p) && har(arb, p)) skrivArbetsfil(v, r.rot, p, null);
    });
    Object.keys(head).forEach(function (p) { skrivArbetsfil(v, r.rot, p, head[p]); });
    repo.index = kopia(head);
    repo.slarSamman = null;
  }

  kommandon.merge = function (v, arg, c, r) {
    var repo = r.repo;
    var d = dela(arg);
    if (d.flaggor['--abort']) {
      if (!repo.slarSamman) return c.fel('fatal: There is no merge to abort (MERGE_HEAD missing).', 'Det pågår ingen sammanslagning just nu.');
      avbrytMerge(v, r);
      return;
    }
    if (repo.slarSamman) {
      return c.fel('error: Merging is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use \'git add/rm <file>\'\nhint: as appropriate to mark resolution and make a commit.\nfatal: Exiting because of an unresolved conflict.',
        'En sammanslagning pågår redan. Gör klart den (lös konflikten, git add, git commit) eller avbryt med git merge --abort.');
    }
    if (!d.ord.length) return c.fel('fatal: No remote for the current branch.', 'Skriv vilken gren du vill slå ihop med: git merge grennamn');
    var namn = d.ord[0];
    var deras = losRef(v, repo, namn);
    if (!deras) return c.fel('merge: ' + namn + ' - not something we can merge', 'Det finns ingen gren som heter så. Kolla med git branch.');
    var medd = "Merge branch '" + namn + "'" + (repo.HEAD.gren && repo.HEAD.gren !== 'main' && repo.HEAD.gren !== 'master' ? ' into ' + repo.HEAD.gren : '');
    if (har(repo.fjarrGrenar, namn)) medd = "Merge remote-tracking branch '" + namn + "'";
    var mIdx = arg.indexOf('-m');
    if (mIdx >= 0 && arg[mIdx + 1]) medd = arg[mIdx + 1];
    slaSamman(v, c, r, deras, namn, medd, { ingenFf: d.flaggor['--no-ff'], baraFf: d.flaggor['--ff-only'] });
  };

  // ---------- pull ----------
  kommandon.pull = function (v, arg, c, r) {
    var repo = r.repo;
    var d = dela(arg);
    var gren = repo.HEAD.gren;
    if (!gren) return c.fel('You are not currently on a branch.\nPlease specify which branch you want to merge with.', 'Du står inte på någon gren. Gå till en gren först: git switch main');
    if (repo.slarSamman) {
      return c.fel('error: Pulling is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use \'git add/rm <file>\'\nhint: as appropriate to mark resolution and make a commit.\nfatal: Exiting because of an unresolved conflict.',
        'Du är mitt i en sammanslagning. Gör klart den först (lös konflikten, git add, git commit).');
    }
    var fjarrNamn = d.ord[0], fjarrGren = d.ord[1];
    if (!fjarrNamn) {
      var u = repo.uppstrom[gren];
      if (!u) {
        if (!Object.keys(repo.fjarrar).length) {
          return c.fel('There is no tracking information for the current branch.\nPlease specify which branch you want to merge with.\nSee git-pull(1) for details.\n\n    git pull <remote> <branch>\n\nIf you wish to set tracking information for this branch you can do so with:\n\n    git branch --set-upstream-to=<remote>/<branch> ' + gren + '\n',
            'Repot har ingen koppling till GitHub än. Lägg till en med git remote add origin <adress>.');
        }
        return c.fel('There is no tracking information for the current branch.\nPlease specify which branch you want to merge with.\nSee git-pull(1) for details.\n\n    git pull <remote> <branch>\n\nIf you wish to set tracking information for this branch you can do so with:\n\n    git branch --set-upstream-to=origin/<branch> ' + gren + '\n',
          'Grenen vet inte vilken gren på GitHub den hör ihop med. Skriv ut det: git pull origin ' + gren);
      }
      fjarrNamn = u.fjarr; fjarrGren = u.gren;
    }
    if (!fjarrGren) fjarrGren = repo.uppstrom[gren] ? repo.uppstrom[gren].gren : gren;

    var rader = hamta(v, c, r, fjarrNamn);
    if (!rader) return;
    rader.forEach(function (t) { c.ut(t); });
    var namn = fjarrNamn + '/' + fjarrGren;
    var deras = repo.fjarrGrenar[namn];
    if (!deras) return c.fel("fatal: couldn't find remote ref " + fjarrGren, 'Grenen ' + fjarrGren + ' finns inte på GitHub.');

    var hh = headHash(repo);
    var gattIsar = hh && !arForfader(v, hh, deras) && !arForfader(v, deras, hh);
    var rebase = d.flaggor['--rebase'] || d.flaggor['-r'] || (installning(v, repo, 'pull.rebase') === 'true' && !d.flaggor['--no-rebase']);
    var baraFf = d.flaggor['--ff-only'] || (installning(v, repo, 'pull.ff') === 'only' && !d.flaggor['--no-rebase'] && !rebase);
    var valt = d.flaggor['--no-rebase'] || d.flaggor['--ff'] || d.flaggor['--no-ff'] || rebase || baraFf || installning(v, repo, 'pull.rebase') !== undefined;

    if (gattIsar && !valt) {
      // Så här säger nyare git när både du och GitHub har nya commits.
      return c.fel('hint: You have divergent branches and need to specify how to reconcile them.\n' +
        'hint: You can do so by running one of the following commands sometime before\nhint: your next pull:\nhint:\n' +
        'hint:   git config pull.rebase false  # merge\nhint:   git config pull.rebase true   # rebase\nhint:   git config pull.ff only       # fast-forward only\nhint:\n' +
        'hint: You can replace "git config" with "git config --global" to set a default\nhint: preference for all repositories. You can also pass --rebase, --no-rebase,\n' +
        'hint: or --ff-only on the command line to override the configured default per\nhint: invocation.\nfatal: Need to specify how to reconcile divergent branches.',
        'Både du och GitHub har nya commits, så git vill veta HUR de ska slås ihop. Enklast: git pull --no-rebase (gör en vanlig merge). Vill du slippa frågan framöver: git config --global pull.rebase false');
    }

    if (rebase && gattIsar) return flyttaOm(v, c, r, deras, namn);

    var url = repo.fjarrar[fjarrNamn];
    slaSamman(v, c, r, deras, kort(deras), "Merge branch '" + fjarrGren + "' of " + urlVisa(url).replace(/\.git$/, ''), { baraFf: baraFf });
  };

  /* Rebase (enkel variant): plocka upp mina egna commits och lägg dem
     en i taget ovanpå det som kom från GitHub. */
  function flyttaOm(v, c, r, deras, namn) {
    var repo = r.repo;
    var hh = headHash(repo);
    var s = G.status(v, r);
    if (s.staged.length || s.ostaged.length) {
      return c.fel('error: cannot pull with rebase: You have unstaged changes.\nerror: Please commit or stash them.', 'Gör en commit av dina ändringar först (eller git stash).');
    }
    var mina = barai(v, hh, deras).reverse();     // äldst först
    var topp = deras;
    for (var i = 0; i < mina.length; i++) {
      var cm = v.commits[mina[i]];
      if (cm.foraldrar.length > 1) continue;      // merge-commits hoppas över
      var res = slaIhopTrad(trad(v, cm.foraldrar[0]), trad(v, topp), cm.trad, 'HEAD', kort(mina[i]));
      if (res.konflikter.length) {
        return c.fel('error: could not apply ' + kort(mina[i]) + '... ' + cm.medd.split('\n')[0] + '\nCONFLICT: Merge conflict in ' + res.konflikter.join(', '),
          'Dojon kan inte lösa konflikter under en rebase än. Kör git pull --no-rebase i stället, då får du en vanlig merge-konflikt att lösa. (Ingenting har ändrats.)');
      }
      topp = G.skapaCommit(v, { trad: res.trad, foraldrar: [topp], medd: cm.medd, namn: cm.namn, epost: cm.epost });
    }
    var gammal = trad(v, hh), ny = trad(v, topp);
    andradeSokvagar(gammal, ny).forEach(function (p) { skrivArbetsfil(v, r.rot, p, har(ny, p) ? ny[p] : null); });
    repo.index = kopia(ny);
    repo.grenar[repo.HEAD.gren] = topp;
    c.ut('Successfully rebased and updated refs/heads/' + repo.HEAD.gren + '.');
  }

  // ---------- push ----------
  kommandon.push = function (v, arg, c, r) {
    var repo = r.repo;
    var d = dela(arg);
    var sattUppstrom = d.flaggor['-u'] || d.flaggor['--set-upstream'];
    var tvinga = d.flaggor['-f'] || d.flaggor['--force'] || d.flaggor['--force-with-lease'];
    var gren = repo.HEAD.gren;
    var fjarrNamn = d.ord[0], malGren = d.ord[1];

    if (!fjarrNamn) {
      if (!Object.keys(repo.fjarrar).length) {
        return c.fel('fatal: No configured push destination.\nEither specify the URL from the command-line or configure a remote repository using\n\n    git remote add <name> <url>\n\nand then push using the remote name\n\n    git push <name>\n',
          'Repot vet inte vart det ska skicka. Koppla det till GitHub först: git remote add origin <adress>');
      }
      if (!gren) return c.fel('fatal: You are not currently on a branch.\nTo push the history leading to the current (detached HEAD)\nstate now, use\n\n    git push origin HEAD:<name-of-remote-branch>\n');
      var u = repo.uppstrom[gren];
      if (!u) {
        var forsta = har(repo.fjarrar, 'origin') ? 'origin' : Object.keys(repo.fjarrar)[0];
        return c.fel('fatal: The current branch ' + gren + ' has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n    git push --set-upstream ' + forsta + ' ' + gren + '\n\n' +
          'To have this happen automatically for branches without a tracking\nupstream, see \'push.autoSetupRemote\' in \'git help config\'.\n',
          'Första gången du pushar en gren måste du säga vart den ska. Kör: git push -u ' + forsta + ' ' + gren + '  (-u betyder "kom ihåg det här", sedan räcker git push).');
      }
      fjarrNamn = u.fjarr; malGren = u.gren;
    }
    if (!har(repo.fjarrar, fjarrNamn)) {
      return c.fel("fatal: '" + fjarrNamn + "' does not appear to be a git repository\nfatal: Could not read from remote repository.\n\nPlease make sure you have the correct access rights\nand the repository exists.",
        'Det finns ingen koppling som heter ' + fjarrNamn + '. Se vilka som finns med git remote -v.');
    }
    var lokalGren = malGren || gren;
    if (!malGren) malGren = gren;
    if (!lokalGren) return c.fel('fatal: You are not currently on a branch.');
    var url = repo.fjarrar[fjarrNamn];
    var lokal = repo.grenar[lokalGren];
    if (!lokal) {
      return c.fel("error: src refspec " + lokalGren + " does not match any\nerror: failed to push some refs to '" + url + "'",
        har(repo.grenar, lokalGren) || lokalGren !== gren
          ? 'Det finns ingen gren som heter ' + lokalGren + ' här. Kolla med git branch vad din gren heter.'
          : 'Grenen ' + lokalGren + ' har inga commits än, så det finns inget att skicka. Gör en commit först.');
    }
    var fjarr = hittaFjarr(v, url);
    if (!fjarr) {
      return c.fel("remote: Repository not found.\nfatal: repository '" + url + "' not found",
        'GitHub hittar inget repo på den adressen. Kolla adressen med git remote -v. Rätta med git remote set-url ' + fjarrNamn + ' <adress>.');
    }

    var sparNamn = fjarrNamn + '/' + malGren;
    var fjarrHash = fjarr.grenar[malGren];
    var uppstromRad = function () {
      if (!sattUppstrom) return;
      repo.uppstrom[lokalGren] = { fjarr: fjarrNamn, gren: malGren };
      c.ut("branch '" + lokalGren + "' set up to track '" + sparNamn + "'.");
    };

    if (fjarrHash === lokal) {
      repo.fjarrGrenar[sparNamn] = lokal;
      c.ut('Everything up-to-date');
      uppstromRad();
      return;
    }
    if (fjarrHash && !arForfader(v, fjarrHash, lokal) && !tvinga) {
      // GitHub har commits som vi inte har byggt vidare på. Då vägrar git.
      var kanda = {};
      Object.keys(repo.grenar).forEach(function (g) { Object.assign(kanda, forfader(v, repo.grenar[g])); });
      Object.keys(repo.fjarrGrenar).forEach(function (g) { Object.assign(kanda, forfader(v, repo.fjarrGrenar[g])); });
      var harDem = !!kanda[fjarrHash];
      c.ut('To ' + urlVisa(url));
      c.ut(' ' + (c.tty ? D.farg('rod', '! [rejected]') : '! [rejected]') + '        ' + lokalGren + ' -> ' + malGren + (harDem ? ' (non-fast-forward)' : ' (fetch first)'));
      c.fel("error: failed to push some refs to '" + urlVisa(url) + "'\n" + (harDem
        ? 'hint: Updates were rejected because the tip of your current branch is behind\nhint: its remote counterpart. If you want to integrate the remote changes,\nhint: use \'git pull\' before pushing again.\n'
        : 'hint: Updates were rejected because the remote contains work that you do not\nhint: have locally. This is usually caused by another repository pushing to\nhint: the same ref. If you want to integrate the remote changes, use\nhint: \'git pull\' before pushing again.\n') +
        "hint: See the 'Note about fast-forwards' in 'git push --help' for details.",
        'GitHub har commits som du inte har här (t.ex. från din andra dator). Git vägrar skriva över dem. Hämta dem först med git pull, och pusha sedan igen.');
      return;
    }

    var antal = barai(v, lokal, fjarrHash || null).length;
    var objekt = Math.max(3, antal * 3);
    c.ut('Enumerating objects: ' + (objekt + 2) + ', done.');
    c.ut('Counting objects: 100% (' + (objekt + 2) + '/' + (objekt + 2) + '), done.');
    c.ut('Writing objects: 100% (' + objekt + '/' + objekt + '), ' + (objekt * 104) + ' bytes | ' + (objekt * 104) + '.00 KiB/s, done.');
    c.ut('Total ' + objekt + ' (delta 0), reused 0 (delta 0), pack-reused 0');
    c.ut('To ' + urlVisa(url));
    if (!fjarrHash) c.ut(' * [new branch]      ' + lokalGren + ' -> ' + malGren);
    else if (!arForfader(v, fjarrHash, lokal)) c.ut(' + ' + kort(fjarrHash) + '...' + kort(lokal) + ' ' + lokalGren + ' -> ' + malGren + ' (forced update)');
    else c.ut('   ' + kort(fjarrHash) + '..' + kort(lokal) + '  ' + lokalGren + ' -> ' + malGren);
    fjarr.grenar[malGren] = lokal;
    repo.fjarrGrenar[sparNamn] = lokal;
    uppstromRad();
    if (tvinga && fjarrHash && !arForfader(v, fjarrHash, lokal)) {
      c.tips('Du tvingade igenom en push. Commits som fanns på GitHub men inte hos dig är nu borta därifrån. I dojon är det ofarligt, på riktigt ska man vara mycket försiktig med --force.');
    }
  };

  // ---------- clone ----------
  kommandon.clone = function (v, arg, c) {
    var d = dela(arg);
    var url = d.ord[0];
    if (!url) return c.fel('fatal: You must specify a repository to clone.', 'Skriv adressen till repot: git clone git@github.com:du/repo.git');
    var fjarr = hittaFjarr(v, url);
    var namn = d.ord[1] || url.replace(/\/+$/, '').replace(/\.git$/, '').split(/[\/:]/).pop();
    var seg = FS.tolka(v, namn);
    var finns = FS.hamta(v, seg);
    if (finns && (finns.nod.typ !== 'mapp' || Object.keys(finns.nod.barn).length)) {
      return c.fel("fatal: destination path '" + namn + "' already exists and is not an empty directory.",
        'Det finns redan en mapp som heter ' + namn + ' här. Du har kanske redan klonat repot? Kolla med ls.');
    }
    c.ut("Cloning into '" + namn + "'...");
    if (!fjarr) {
      return c.fel("remote: Repository not found.\nfatal: repository '" + url + "' not found",
        'GitHub hittar inget repo på den adressen. Kolla stavningen. (I dojon finns bara de repon som uppdraget nämner.)');
    }
    FS.skapaMapp(v, seg, true);
    var r = G.nyttRepo(v, FS.hamta(v, seg).seg, fjarr.huvudgren || 'main');
    var repo = r.repo;
    repo.fjarrar.origin = url;
    Object.keys(fjarr.grenar).forEach(function (g) { repo.fjarrGrenar['origin/' + g] = fjarr.grenar[g]; });
    var huvud = fjarr.huvudgren || 'main';
    var h = fjarr.grenar[huvud];
    if (h) {
      repo.grenar[huvud] = h;
      repo.uppstrom[huvud] = { fjarr: 'origin', gren: huvud };
      repo.index = kopia(trad(v, h));
      Object.keys(repo.index).forEach(function (p) { skrivArbetsfil(v, r.rot, p, repo.index[p]); });
      var antal = Object.keys(forfader(v, h)).length * 3;
      c.ut('remote: Enumerating objects: ' + antal + ', done.');
      c.ut('remote: Counting objects: 100% (' + antal + '/' + antal + '), done.');
      c.ut('remote: Total ' + antal + ' (delta 0), reused ' + antal + ' (delta 0), pack-reused 0');
      c.ut('Receiving objects: 100% (' + antal + '/' + antal + '), done.');
    } else {
      c.ut('warning: You appear to have cloned an empty repository.');
    }
    synkaGitMapp(v, r);
  };

  // ---------- stash ----------
  kommandon.stash = function (v, arg, c, r) {
    var repo = r.repo;
    var d = dela(arg);
    var under = d.ord[0] || 'push';
    var hh = headHash(repo);

    if (under === 'push' || under === 'save') {
      if (!hh) return c.fel('You do not have the initial commit yet', 'Du måste ha minst en commit innan du kan lägga undan saker.');
      var s = G.status(v, r);
      if (!s.staged.length && !s.ostaged.length) { c.ut('No local changes to save'); return; }
      var head = trad(v, hh);
      var arb = filtreraKanda(repo, s.arb);
      // Spara hur arbetsmappen såg ut (bara filer git känner till).
      Object.keys(repo.index).forEach(function (p) { if (!har(arb, p)) delete arb[p]; });
      var mIdx = arg.indexOf('-m');
      var gren = repo.HEAD.gren || '(no branch)';
      var text = mIdx >= 0 && arg[mIdx + 1] ? 'On ' + gren + ': ' + arg[mIdx + 1] : 'WIP on ' + gren + ': ' + kort(hh) + ' ' + v.commits[hh].medd.split('\n')[0];
      repo.stash.unshift({ bas: kopia(head), arb: kopia(arb), index: kopia(repo.index), medd: text });
      Object.keys(repo.index).forEach(function (p) { if (!har(head, p)) skrivArbetsfil(v, r.rot, p, null); });
      Object.keys(head).forEach(function (p) { skrivArbetsfil(v, r.rot, p, head[p]); });
      repo.index = kopia(head);
      c.ut('Saved working directory and index state ' + text);
      return;
    }
    if (under === 'list') {
      repo.stash.forEach(function (st, i) { c.ut('stash@{' + i + '}: ' + st.medd); });
      return;
    }
    if (under === 'pop' || under === 'apply') {
      if (!repo.stash.length) return c.fel('No stash entries found.', 'Det finns inget undanlagt. Se listan med git stash list.');
      var st = repo.stash[0];
      var nu = arbetstrad(v, r.rot);
      var andras = andradeSokvagar(st.bas, st.arb);
      var krockar = andras.filter(function (p) { return (har(nu, p) ? nu[p] : undefined) !== (har(st.bas, p) ? st.bas[p] : undefined) && nu[p] !== st.arb[p]; });
      if (krockar.length) {
        return c.fel('error: Your local changes to the following files would be overwritten by merge:\n' + krockar.map(function (p) { return '\t' + p; }).join('\n') +
          '\nPlease commit your changes or stash them before you merge.\nAborting\nThe stash entry is kept in case you need it again.',
          'Filerna har ändrats sedan du lade undan dem, så det krockar. Gör en commit av det du har nu och försök igen.');
      }
      andras.forEach(function (p) { skrivArbetsfil(v, r.rot, p, har(st.arb, p) ? st.arb[p] : null); });
      // Nya filer som var "addade" när de lades undan blir det igen.
      Object.keys(st.index).forEach(function (p) { if (!har(st.bas, p)) repo.index[p] = st.index[p]; });
      kommandon.status(v, [], c, r);
      if (under === 'pop') {
        repo.stash.shift();
        c.ut('Dropped refs/stash@{0} (' + hash(st.medd) + ')');
      }
      return;
    }
    if (under === 'drop') {
      if (!repo.stash.length) return c.fel('No stash entries found.');
      var bort = repo.stash.shift();
      c.ut('Dropped refs/stash@{0} (' + hash(bort.medd) + ')');
      return;
    }
    if (under === 'clear') { repo.stash = []; return; }
    c.fel("fatal: subcommand wasn't specified; 'push' can't be assumed due to unexpected token '" + under + "'");
  };

  // ---------- Kommandon som inte finns i dojon än ----------
  ['rebase', 'cherry-pick', 'revert', 'tag', 'bisect', 'blame', 'reflog', 'clean', 'submodule', 'worktree'].forEach(function (namn) {
    kommandon[namn] = function (v, arg, c) {
      c.fel('dojon: git ' + namn + ' finns inte i dojon än.', 'Det här är ett riktigt git-kommando, men dojon har inte lärt sig det än. Det står på listan över saker att bygga.');
    };
    kommandon[namn].utanRepo = true;
  });

  kommandon.init.utanRepo = true;
  kommandon.clone.utanRepo = true;
  kommandon.config.utanRepo = true;

  // ---------- Huvudingången: "git ..." ----------

  // Hittar det kommando som liknar mest (för "menade du ...?").
  function narmast(ord, lista) {
    function avstand(a, b) {
      var rad = [];
      for (var j = 0; j <= b.length; j++) rad.push(j);
      for (var i = 1; i <= a.length; i++) {
        var forra = rad[0]; rad[0] = i;
        for (var k = 1; k <= b.length; k++) {
          var tmp = rad[k];
          rad[k] = Math.min(rad[k] + 1, rad[k - 1] + 1, forra + (a[i - 1] === b[k - 1] ? 0 : 1));
          forra = tmp;
        }
      }
      return rad[b.length];
    }
    var basta = null, bastaAvst = 3;
    lista.forEach(function (k) {
      var a = avstand(ord, k);
      if (a < bastaAvst) { bastaAvst = a; basta = k; }
    });
    return basta;
  }
  D.narmast = narmast;

  /* Kör ett git-kommando.
     arg = orden efter "git", t.ex. ['commit', '-m', 'Hej']
     c   = { ut(text), fel(text, tips), tips(text), tty, kod }  */
  G.kor = function (v, arg, c) {
    if (!arg.length || arg[0] === 'help' || arg[0] === '--help' || arg[0] === '-h') {
      c.ut('usage: git <command> [<args>]');
      c.ut('');
      c.ut('Kommandon som finns i dojon:');
      Object.keys(G.hjalp).forEach(function (k) { c.ut('   ' + (k + '          ').slice(0, 10) + G.hjalp[k]); });
      return;
    }
    if (arg[0] === '--version' || arg[0] === 'version') { c.ut('git version 2.47.0' + (v.os === 'windows' ? '.windows.1' : '')); return; }

    var namn = arg[0];
    var fn = har(kommandon, namn) ? kommandon[namn] : null;
    if (!fn) {
      var forslag = narmast(namn, Object.keys(kommandon));
      return c.fel("git: '" + namn + "' is not a git command. See 'git --help'." + (forslag ? '\n\nThe most similar command is\n\t' + forslag : ''),
        forslag ? 'Stavfel? Menade du git ' + forslag + '?' : 'Det kommandot finns inte i git. Skriv git help för att se vilka som finns.');
    }
    var r = G.hittaRepo(v, v.cwd);
    if (!r && !fn.utanRepo) {
      return c.fel('fatal: not a git repository (or any of the parent directories): .git',
        'Du står inte i ett git-repo. Kolla var du är (' + (v.skal === 'powershell' ? 'Get-Location' : 'pwd') + ') och gå in i repots mapp med cd. Eller skapa ett nytt repo här med git init.');
    }
    fn(v, arg.slice(1), c, r);
    if (r && FS.finns(v, r.rot.concat(['.git']))) synkaGitMapp(v, r);
  };

  /* ---------- Sammanfattning (för uppdragens kontroller och git-kartan) ---------- */
  G.info = function (v, seg) {
    var r = G.hittaRepo(v, seg);
    if (!r) return null;
    var repo = r.repo;
    var s = G.status(v, r);
    var hh = headHash(repo);
    var gren = repo.HEAD.gren || null;
    var lage = gren ? uppstromLage(v, repo, gren) : null;
    var origin = repo.fjarrar.origin || repo.fjarrar[Object.keys(repo.fjarrar)[0]] || null;
    var fjarr = origin ? hittaFjarr(v, origin) : null;
    return {
      rot: r.rot,
      gren: gren,
      head: hh,
      antalCommits: hh ? Object.keys(forfader(v, hh)).length : 0,
      senasteMedd: hh ? v.commits[hh].medd : null,
      meddelanden: hh ? ordnaCommits(v, [hh]).map(function (h) { return v.commits[h].medd; }) : [],
      staged: s.staged.map(function (x) { return x.p; }),
      andrade: s.ostaged.map(function (x) { return x.p; }),
      osparade: s.osparade.slice(),
      konflikter: s.konflikter.slice(),
      rent: !s.staged.length && !s.ostaged.length && !s.osparade.length && !s.konflikter.length,
      slarSamman: !!repo.slarSamman,
      grenar: Object.keys(repo.grenar).sort(),
      fjarrar: kopia(repo.fjarrar),
      fjarrUrl: origin,
      fjarrFinns: !!fjarr,
      uppstrom: lage ? lage.namn : null,
      framfor: lage && !lage.borta ? lage.framfor : 0,
      bakom: lage && !lage.borta ? lage.bakom : 0,
      // Är allt jag har committat också uppe på GitHub?
      pushat: !!(fjarr && gren && hh && fjarr.grenar[gren] === hh),
      stash: repo.stash.length,
      trad: kopia(trad(v, hh)),
      index: kopia(repo.index),
      status: s
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
