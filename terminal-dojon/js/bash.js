/* ============================================================
   bash.js  -  Kommandona i Ubuntu-terminalen (bash)
   ------------------------------------------------------------
   Varje kommando är ett objekt:
       { hjalp: 'svensk förklaring', kor: function (v, arg, c) }
     v   = världen (låtsasdatorn)
     arg = orden efter kommandot, t.ex. ['-la', 'Downloads']
     c   = sammanhanget: c.ut(rad), c.fel(text, tips), c.tips(text),
           c.stdin (text från förra kommandot i ett rör |),
           c.tty (true om utdata visas på skärmen)

   Felmeddelandena är samma som i riktiga Ubuntu (på engelska),
   och c.fel tar en svensk förklaring som andra argument.
   ============================================================ */
(function (rot) {
  'use strict';
  var D = rot.DOJO = rot.DOJO || {};
  var FS = D.fs;
  var B = D.bash = {};
  var K = B.kommandon = {};
  var har = FS.har;

  // ---------- Små hjälpare ----------

  /* Delar upp argumenten i flaggor och vanliga ord.
     "-la" blir två flaggor: l och a.
     medVarde = flaggor som tar ett värde efter sig, t.ex. "n" i head -n 5. */
  function flaggor(arg, medVarde) {
    medVarde = medVarde || '';
    var f = {}, ord = [], slut = false;
    for (var i = 0; i < arg.length; i++) {
      var a = arg[i];
      if (slut || a === '-' || a[0] !== '-') { ord.push(a); continue; }
      if (a === '--') { slut = true; continue; }
      if (a.indexOf('--') === 0) {
        var lika = a.indexOf('=');
        if (lika > 0) f[a.slice(2, lika)] = a.slice(lika + 1);
        else f[a.slice(2)] = true;
        continue;
      }
      // Korta flaggor, t.ex. -la eller -n5
      for (var k = 1; k < a.length; k++) {
        var bokstav = a[k];
        if (medVarde.indexOf(bokstav) >= 0) {
          var rest = a.slice(k + 1);
          f[bokstav] = rest !== '' ? rest : arg[++i];
          break;
        }
        f[bokstav] = true;
      }
    }
    return { f: f, ord: ord };
  }

  // Ubuntu skriver filnamn i felmeddelanden med ‘ och ’ runt.
  function q(t) { return '‘' + t + '’'; }
  // ... men vissa kommandon använder vanliga '
  function q1(t) { return "'" + t + "'"; }

  // Färger (bara när utdata syns på skärmen).
  var ESC = '\u001b[';
  function fargMapp(c, t) { return c.tty ? ESC + '1;34m' + t + ESC + '0m' : t; }
  function fargZip(c, t) { return c.tty ? ESC + '1;31m' + t + ESC + '0m' : t; }

  // Text till rader (utan ett tomt sista element).
  function rader(text) {
    if (text == null || text === '') return [];
    var r = String(text).split('\n');
    if (r[r.length - 1] === '') r.pop();
    return r;
  }

  /* Finns det något med nästan samma namn, bara med andra stora och
     små bokstäver? Linux skiljer på Downloads och downloads. */
  function skiftlageTips(v, text) {
    var seg = FS.tolka(v, text);
    var nod = v.rot, riktig = [];
    for (var i = 0; i < seg.length; i++) {
      if (nod.typ !== 'mapp') return null;
      var namn = FS.barnNamn(v, nod, seg[i]);
      if (namn === null) {
        var litet = seg[i].toLowerCase();
        namn = Object.keys(nod.barn).filter(function (k) { return k.toLowerCase() === litet; })[0];
        if (!namn) return null;
      }
      riktig.push(namn);
      nod = nod.barn[namn];
    }
    return 'Linux skiljer på stora och små bokstäver. Det som finns heter ' + FS.visaKort(v, riktig) + '.';
  }

  // Ett vanligt "finns inte"-tips.
  function finnsInteTips(v, text) {
    if (/^[A-Za-z]:[\\\/]/.test(text) || text.indexOf('\\') >= 0) {
      return 'Det där ser ut som en Windows-sökväg. I Ubuntu skriver man / mellan mappar och det finns inga C: eller D:.';
    }
    return skiftlageTips(v, text) || 'Det finns inget som heter ' + text + ' där. Kolla med ls vad som finns, och tänk på var du står (pwd).';
  }

  /* Läser indata: antingen från filerna i listan eller från röret.
     Svar: [{ namn, text }]  (text = null om något gick fel) */
  function lasFiler(v, filer, c, kommando) {
    if (!filer.length) return [{ namn: '-', text: c.stdin || '' }];
    return filer.map(function (f) {
      if (f === '-') return { namn: '-', text: c.stdin || '' };
      var h = FS.hamta(v, FS.tolka(v, f));
      if (!h) { c.fel(kommando + ': ' + f + ': No such file or directory', finnsInteTips(v, f)); return { namn: f, text: null }; }
      if (h.nod.typ === 'mapp') { c.fel(kommando + ': ' + f + ': Is a directory', f + ' är en mapp, inte en fil. Titta in i den med ls ' + f); return { namn: f, text: null }; }
      return { namn: f, text: h.nod.zip ? zipSkrap(h.nod) : h.nod.text, zip: !!h.nod.zip };
    });
  }

  // Så ser en zip-fil ut om man läser den som text: mest skräp.
  function zipSkrap(nod) {
    var namn = Object.keys(nod.zip);
    return 'PK\u0003\u0004\u0014\u0000\u0008\u0000' + (namn[0] || '') + '\u0000ÿØ\u0091x\u009cË­...';
  }

  /* Delar upp en lista med namn i kolumner, som ls gör på skärmen.
     Bredden på terminalen räknas som 80 tecken. */
  function kolumner(namn, visade) {
    if (!namn.length) return [];
    var bredd = 80;
    for (var kol = namn.length; kol >= 1; kol--) {
      var radAntal = Math.ceil(namn.length / kol);
      var bredder = [];
      for (var k = 0; k < kol; k++) {
        var max = 0;
        for (var r = 0; r < radAntal; r++) {
          var idx = k * radAntal + r;
          if (idx < namn.length) max = Math.max(max, namn[idx].length);
        }
        bredder.push(max);
      }
      var summa = bredder.reduce(function (a, b) { return a + b; }, 0) + (kol - 1) * 2;
      if (summa <= bredd || kol === 1) {
        var ut = [];
        for (var rr = 0; rr < radAntal; rr++) {
          var rad = '';
          for (var kk = 0; kk < kol; kk++) {
            var i2 = kk * radAntal + rr;
            if (i2 >= namn.length) continue;
            var sist = kk === kol - 1 || (kk + 1) * radAntal + rr >= namn.length;
            rad += visade[i2] + (sist ? '' : ' '.repeat(bredder[kk] - namn[i2].length + 2));
          }
          ut.push(rad);
        }
        return ut;
      }
    }
    return [];
  }

  // Rättigheter som ls -l visar, t.ex. drwxr-xr-x
  function rattigheter(nod) { return nod.typ === 'mapp' ? 'drwxr-xr-x' : (nod.korbar ? '-rwxr-xr-x' : '-rw-r--r--'); }

  // ============================================================
  //   KOMMANDONA
  // ============================================================

  // ---------- pwd ----------
  K.pwd = {
    hjalp: 'Visar var du står (print working directory).',
    kor: function (v, arg, c) { c.ut(FS.visa(v, v.cwd)); }
  };

  // ---------- cd ----------
  K.cd = {
    hjalp: 'Byter mapp. cd .. går upp ett steg, cd ~ går hem, cd - går tillbaka.',
    kor: function (v, arg, c) {
      var ord = arg.filter(function (a) { return a !== '--'; });
      if (ord.length > 1) return c.fel('bash: cd: too many arguments', 'cd tar bara en mapp. Har mappnamnet mellanslag? Sätt citattecken runt: cd "Min mapp"');
      var mal = ord[0];
      var seg;
      if (mal === undefined || mal === '~') seg = v.hem.slice();
      else if (mal === '-') {
        if (!v.forraCwd) return c.fel('bash: cd: OLDPWD not set', 'cd - går tillbaka till förra mappen, men du har inte bytt mapp än.');
        seg = v.forraCwd.slice();
        c.ut(FS.visa(v, seg));
      } else seg = FS.tolka(v, mal);
      var h = FS.hamta(v, seg);
      if (!h) return c.fel('bash: cd: ' + mal + ': No such file or directory', finnsInteTips(v, mal));
      if (h.nod.typ !== 'mapp') return c.fel('bash: cd: ' + mal + ': Not a directory', mal + ' är en fil. Man kan bara gå in i mappar. Läs filen med cat ' + mal);
      v.forraCwd = v.cwd.slice();
      v.cwd = h.seg;
    }
  };

  // ---------- ls ----------
  function lsRad(v, namn, nod, c, langdBredd) {
    var storlek = String(FS.storlek(nod));
    var lankar = nod.typ === 'mapp' ? 2 + Object.keys(nod.barn).filter(function (k) { return nod.barn[k].typ === 'mapp'; }).length : 1;
    var visat = nod.typ === 'mapp' ? fargMapp(c, namn) : (nod.zip ? fargZip(c, namn) : namn);
    return rattigheter(nod) + ' ' + lankar + ' ' + v.anvandare + ' ' + v.anvandare + ' ' +
      ' '.repeat(Math.max(0, langdBredd - storlek.length)) + storlek + ' ' + D.tid.ls(nod.andrad || v.klocka) + ' ' + visat;
  }

  function lsMapp(v, seg, nod, f, c) {
    var poster = Object.keys(nod.barn).sort(FS.jamforNamn)
      .filter(function (n) { return f.a || f.A || n[0] !== '.'; })
      .map(function (n) { return { namn: n, nod: nod.barn[n] }; });
    if (f.a) {
      var foralder = seg.length ? FS.hamta(v, seg.slice(0, -1)).nod : nod;
      poster.unshift({ namn: '..', nod: foralder });
      poster.unshift({ namn: '.', nod: nod });
    }
    if (f.t) poster.sort(function (x, y) { return (y.nod.andrad || 0) - (x.nod.andrad || 0); });
    if (f.r) poster.reverse();
    var ut = [];
    if (f.l) {
      var block = poster.reduce(function (s, p) { return s + (p.nod.typ === 'mapp' ? 4 : Math.max(4, Math.ceil(FS.storlek(p.nod) / 4096) * 4)); }, 0);
      ut.push('total ' + block);
      var bredd = poster.reduce(function (m, p) { return Math.max(m, String(FS.storlek(p.nod)).length); }, 1);
      poster.forEach(function (p) { ut.push(lsRad(v, p.namn, p.nod, c, bredd)); });
      return ut;
    }
    var visade = poster.map(function (p) { return p.nod.typ === 'mapp' ? fargMapp(c, p.namn) : (p.nod.zip ? fargZip(c, p.namn) : p.namn); });
    var namn = poster.map(function (p) { return p.namn; });
    if (!c.tty || f['1']) return visade;
    return kolumner(namn, visade);
  }

  K.ls = {
    hjalp: 'Listar vad som finns i en mapp. -l = detaljer, -a = även dolda filer.',
    kor: function (v, arg, c) {
      var d = flaggor(arg);
      var f = d.f;
      if (f.all) f.a = true;
      var mal = d.ord.length ? d.ord : ['.'];
      var filer = [], mappar = [];
      mal.forEach(function (m) {
        var h = FS.hamta(v, FS.tolka(v, m));
        if (!h) { c.fel("ls: cannot access '" + m + "': No such file or directory", finnsInteTips(v, m)); return; }
        if (h.nod.typ === 'mapp') mappar.push({ text: m, seg: h.seg, nod: h.nod });
        else filer.push({ text: m, nod: h.nod });
      });
      var block = [];
      if (filer.length) {
        if (f.l) {
          var bredd = filer.reduce(function (mx, p) { return Math.max(mx, String(FS.storlek(p.nod)).length); }, 1);
          block.push(filer.map(function (p) { return lsRad(v, p.text, p.nod, c, bredd); }));
        } else {
          var namn = filer.map(function (p) { return p.text; });
          block.push(c.tty ? kolumner(namn, namn) : namn);
        }
      }
      var visaRubrik = mal.length > 1 || f.R;
      mappar.forEach(function (m) {
        var b = lsMapp(v, m.seg, m.nod, f, c);
        if (visaRubrik) b.unshift(m.text + ':');
        block.push(b);
        if (f.R) {
          FS.vandra(v, m.seg, function (rel, nod) {
            if (nod.typ !== 'mapp') return;
            if (!f.a && rel.some(function (x) { return x[0] === '.'; })) return false;
            var namnet = (m.text === '.' ? '.' : m.text.replace(/\/$/, '')) + '/' + rel.join('/');
            var bb = lsMapp(v, m.seg.concat(rel), nod, f, c);
            bb.unshift(namnet + ':');
            block.push(bb);
          });
        }
      });
      block.forEach(function (b, i) {
        if (i > 0) c.ut('');
        b.forEach(function (r) { c.ut(r); });
      });
    }
  };
  K.ll = { hjalp: 'Ett alias (förkortning) för ls -alF. Finns i ~/.bashrc.', kor: function (v, arg, c) { K.ls.kor(v, ['-al'].concat(arg), c); } };
  K.dir = { hjalp: 'Finns faktiskt även i Linux, men alla använder ls.', kor: function (v, arg, c) { K.ls.kor(v, arg, c); } };

  // ---------- mkdir ----------
  K.mkdir = {
    hjalp: 'Skapar en mapp. -p skapar även mapparna på vägen dit.',
    kor: function (v, arg, c) {
      var d = flaggor(arg);
      if (!d.ord.length) return c.fel("mkdir: missing operand\nTry 'mkdir --help' for more information.", 'Skriv namnet på mappen: mkdir minmapp');
      d.ord.forEach(function (m) {
        var svar = FS.skapaMapp(v, FS.tolka(v, m), !!(d.f.p || d.f.parents));
        if (svar.ok) { if (d.f.v) c.ut("mkdir: created directory " + q1(m)); return; }
        if (svar.orsak === 'finns') { if (!d.f.p) c.fel('mkdir: cannot create directory ' + q(m) + ': File exists', 'Det finns redan något som heter ' + m + ' här.'); }
        else if (svar.orsak === 'ingen-foralder') c.fel('mkdir: cannot create directory ' + q(m) + ': No such file or directory', 'Mappen ovanför finns inte. Lägg till -p så skapas hela vägen: mkdir -p ' + m);
        else if (svar.orsak === 'inte-mapp') c.fel('mkdir: cannot create directory ' + q(m) + ': Not a directory');
        else c.fel('mkdir: cannot create directory ' + q(m) + ': Invalid argument');
      });
    }
  };

  // ---------- touch ----------
  K.touch = {
    hjalp: 'Skapar en tom fil (eller uppdaterar tiden på en som finns).',
    kor: function (v, arg, c) {
      var d = flaggor(arg);
      if (!d.ord.length) return c.fel("touch: missing file operand\nTry 'touch --help' for more information.", 'Skriv namnet på filen: touch fil.txt');
      d.ord.forEach(function (m) {
        var seg = FS.tolka(v, m);
        var h = FS.hamta(v, seg);
        if (h) { h.nod.andrad = v.klocka; return; }
        var svar = FS.skriv(v, seg, '');
        if (!svar.ok) c.fel("touch: cannot touch " + q1(m) + ': No such file or directory', 'Mappen du vill skapa filen i finns inte. Skapa den först med mkdir -p.');
      });
    }
  };

  // ---------- cat ----------
  K.cat = {
    hjalp: 'Visar vad som står i en fil. Med flera filer visas de efter varandra.',
    kor: function (v, arg, c) {
      var d = flaggor(arg);
      var nr = 0;
      lasFiler(v, d.ord, c, 'cat').forEach(function (fil) {
        if (fil.text === null) return;
        if (fil.zip) c.tips('Det där är en zip-fil. Den är packad, så den går inte att läsa som text. Se vad som finns i den med unzip -l ' + fil.namn);
        if (d.f.n) {
          rader(fil.text).forEach(function (r) { nr++; c.ut(('      ' + nr).slice(-6) + '\t' + r); });
          return;
        }
        c.skriv(fil.text);
      });
      // Om filen inte slutar med radslut kommer prompten direkt efter. Vi lägger till ett för syns skull.
      if (c.buf !== '' && !/\n$/.test(c.buf) && c.tty) c.skriv('\n');
    }
  };
  K.less = { hjalp: 'Visar en lång fil en sida i taget. (I dojon fungerar den som cat.)', kor: function (v, arg, c) { K.cat.kor(v, arg, c); } };
  K.more = K.less;

  // ---------- echo ----------
  K.echo = {
    hjalp: 'Skriver ut text. echo "hej" > fil.txt skriver texten till en fil.',
    kor: function (v, arg, c) {
      var nyRad = true, tolka = false, i = 0;
      while (i < arg.length && /^-[neE]+$/.test(arg[i])) {
        if (arg[i].indexOf('n') >= 0) nyRad = false;
        if (arg[i].indexOf('e') >= 0) tolka = true;
        i++;
      }
      var text = arg.slice(i).join(' ');
      if (tolka) text = text.replace(/\\n/g, '\n').replace(/\\t/g, '\t');
      c.skriv(text + (nyRad ? '\n' : ''));
    }
  };

  // ---------- cp ----------
  K.cp = {
    hjalp: 'Kopierar. cp a.txt b.txt, eller cp -r mapp ny-mapp för mappar.',
    kor: function (v, arg, c) {
      var d = flaggor(arg);
      var rek = d.f.r || d.f.R || d.f.recursive || d.f.a;
      if (d.ord.length < 2) return c.fel(d.ord.length ? "cp: missing destination file operand after " + q1(d.ord[0]) + "\nTry 'cp --help' for more information." : "cp: missing file operand\nTry 'cp --help' for more information.", 'cp behöver två saker: vad som ska kopieras och vart. cp fran.txt till.txt');
      var mal = d.ord[d.ord.length - 1];
      var kallor = d.ord.slice(0, -1);
      var malSeg = FS.tolka(v, mal);
      var malArMapp = FS.arMapp(v, malSeg);
      if (kallor.length > 1 && !malArMapp) return c.fel("cp: target " + q1(mal) + ' is not a directory', 'När du kopierar flera saker måste sista ordet vara en mapp som finns.');
      kallor.forEach(function (k) {
        var h = FS.hamta(v, FS.tolka(v, k));
        if (!h) return c.fel("cp: cannot stat " + q1(k) + ': No such file or directory', finnsInteTips(v, k));
        if (h.nod.typ === 'mapp' && !rek) return c.fel("cp: -r not specified; omitting directory " + q1(k), 'För att kopiera en mapp med allt i måste du skriva -r (recursive): cp -r ' + k + ' ' + mal);
        var till = malArMapp ? FS.hamta(v, malSeg).seg.concat([h.seg[h.seg.length - 1]]) : malSeg;
        if (FS.sammaSeg(v, till, h.seg)) return c.fel("cp: " + q1(k) + ' and ' + q1(mal) + ' are the same file');
        var svar = FS.kopiera(v, h.seg, till);
        if (svar.ok) { if (d.f.v) c.ut(q1(k) + ' -> ' + q1(FS.visaKort(v, till))); return; }
        if (svar.orsak === 'in-i-sig-sjalv') c.fel("cp: cannot copy a directory, " + q1(k) + ', into itself, ' + q1(mal), 'Du försöker kopiera en mapp in i sig själv. Det skulle aldrig ta slut.');
        else if (svar.orsak === 'fel-typ') c.fel("cp: cannot overwrite directory " + q1(mal) + ' with non-directory');
        else c.fel("cp: cannot create regular file " + q1(mal) + ': No such file or directory', 'Mappen du vill kopiera till finns inte. Skapa den först med mkdir.');
      });
    }
  };

  // ---------- mv ----------
  K.mv = {
    hjalp: 'Flyttar eller döper om. mv gammal.txt ny.txt, eller mv fil.txt mapp/',
    kor: function (v, arg, c) {
      var d = flaggor(arg);
      if (d.ord.length < 2) return c.fel(d.ord.length ? "mv: missing destination file operand after " + q1(d.ord[0]) + "\nTry 'mv --help' for more information." : "mv: missing file operand\nTry 'mv --help' for more information.", 'mv behöver två saker: vad som ska flyttas och vart. mv gammal.txt ny.txt');
      var mal = d.ord[d.ord.length - 1];
      var kallor = d.ord.slice(0, -1);
      var malSeg = FS.tolka(v, mal);
      var malArMapp = FS.arMapp(v, malSeg);
      if (kallor.length > 1 && !malArMapp) return c.fel("mv: target " + q1(mal) + ' is not a directory', 'När du flyttar flera saker måste sista ordet vara en mapp som finns.');
      kallor.forEach(function (k) {
        var h = FS.hamta(v, FS.tolka(v, k));
        if (!h) return c.fel("mv: cannot stat " + q1(k) + ': No such file or directory', finnsInteTips(v, k));
        var till = malArMapp ? FS.hamta(v, malSeg).seg.concat([h.seg[h.seg.length - 1]]) : malSeg;
        if (FS.sammaSeg(v, till, h.seg)) return c.fel("mv: " + q1(k) + ' and ' + q1(mal) + ' are the same file');
        var svar = FS.flytta(v, h.seg, till);
        if (svar.ok) { if (d.f.v) c.ut('renamed ' + q1(k) + ' -> ' + q1(mal)); return; }
        if (svar.orsak === 'in-i-sig-sjalv') c.fel("mv: cannot move " + q1(k) + ' to a subdirectory of itself, ' + q1(mal));
        else if (svar.orsak === 'finns') c.fel("mv: cannot overwrite directory " + q1(mal));
        else if (svar.orsak === 'fel-typ') c.fel("mv: cannot overwrite non-directory " + q1(mal) + ' with directory ' + q1(k));
        else c.fel("mv: cannot move " + q1(k) + ' to ' + q1(mal) + ': No such file or directory', 'Mappen du vill flytta till finns inte. Skapa den först med mkdir.');
      });
    }
  };

  // ---------- rm ----------
  K.rm = {
    hjalp: 'Tar bort filer. rm -r tar bort en mapp med allt i. Det finns ingen papperskorg!',
    kor: function (v, arg, c) {
      var d = flaggor(arg);
      var rek = d.f.r || d.f.R || d.f.recursive;
      var tvinga = d.f.f || d.f.force;
      if (!d.ord.length) { if (!tvinga) c.fel("rm: missing operand\nTry 'rm --help' for more information.", 'Skriv vad som ska tas bort: rm fil.txt'); return; }
      d.ord.forEach(function (m) {
        var seg = FS.tolka(v, m);
        var h = FS.hamta(v, seg);
        if (!h) { if (!tvinga) c.fel("rm: cannot remove " + q1(m) + ': No such file or directory', finnsInteTips(v, m)); return; }
        if (h.seg.length === 0) return c.fel("rm: it is dangerous to operate recursively on '/'\nrm: use --no-preserve-root to override this failsafe", 'Bra att rm vägrar! Det där skulle radera hela datorn.');
        if (m === '.' || m === '..' || /\/\.\.?$/.test(m)) return c.fel("rm: refusing to remove '.' or '..' directory: skipping " + q1(m));
        if (h.nod.typ === 'mapp' && !rek) {
          return c.fel("rm: cannot remove " + q1(m) + ': Is a directory', m + ' är en mapp. För att ta bort en mapp med allt i: rm -r ' + m + '  (en tom mapp kan tas bort med rmdir ' + m + ')');
        }
        FS.taBort(v, h.seg);
        if (d.f.v) c.ut('removed ' + q1(m));
      });
    }
  };

  // ---------- rmdir ----------
  K.rmdir = {
    hjalp: 'Tar bort en TOM mapp.',
    kor: function (v, arg, c) {
      var d = flaggor(arg);
      if (!d.ord.length) return c.fel("rmdir: missing operand\nTry 'rmdir --help' for more information.");
      d.ord.forEach(function (m) {
        var h = FS.hamta(v, FS.tolka(v, m));
        if (!h) return c.fel("rmdir: failed to remove " + q1(m) + ': No such file or directory', finnsInteTips(v, m));
        if (h.nod.typ !== 'mapp') return c.fel("rmdir: failed to remove " + q1(m) + ': Not a directory', 'rmdir är bara för mappar. Filer tas bort med rm.');
        if (Object.keys(h.nod.barn).length) return c.fel("rmdir: failed to remove " + q1(m) + ': Directory not empty', 'rmdir tar bara bort tomma mappar. Är du säker på att allt i den ska bort? Då: rm -r ' + m);
        FS.taBort(v, h.seg);
      });
    }
  };

  // ---------- head / tail ----------
  function huvudSvans(sist) {
    return function (v, arg, c) {
      var a = arg.map(function (x) { return /^-\d+$/.test(x) ? '-n' + x.slice(1) : x; });
      var d = flaggor(a, 'nc');
      var n = d.f.n !== undefined ? parseInt(String(d.f.n).replace(/^\+/, ''), 10) : 10;
      if (isNaN(n)) return c.fel((sist ? 'tail' : 'head') + ": invalid number of lines: " + q1(d.f.n));
      var filer = lasFiler(v, d.ord, c, sist ? 'tail' : 'head');
      filer.forEach(function (fil, i) {
        if (fil.text === null) return;
        if (filer.length > 1) { if (i > 0) c.ut(''); c.ut('==> ' + fil.namn + ' <=='); }
        var r = rader(fil.text);
        (sist ? r.slice(Math.max(0, r.length - n)) : r.slice(0, n)).forEach(function (x) { c.ut(x); });
      });
    };
  }
  K.head = { hjalp: 'Visar de första raderna i en fil. head -n 5 fil.txt', kor: huvudSvans(false) };
  K.tail = { hjalp: 'Visar de sista raderna i en fil. tail -n 5 fil.txt', kor: huvudSvans(true) };

  // ---------- grep ----------
  K.grep = {
    hjalp: 'Letar efter text. grep ord fil.txt. -i = strunta i stora/små, -n = radnummer, -r = sök i mappar.',
    kor: function (v, arg, c) {
      var d = flaggor(arg, 'eAB');
      var f = d.f;
      var ord = d.ord.slice();
      var monster = f.e !== undefined ? f.e : ord.shift();
      if (monster === undefined) return c.fel("Usage: grep [OPTION]... PATTERNS [FILE]...\nTry 'grep --help' for more information.", 'Skriv vad du letar efter och var: grep fel logg.txt');
      var re;
      try {
        var kalla = f.F ? monster.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : monster.replace(/\\\|/g, '|').replace(/\\([(){}+?])/g, '$1');
        if (f.w) kalla = '\\b(?:' + kalla + ')\\b';
        re = new RegExp(kalla, (f.i || f['ignore-case']) ? 'gi' : 'g');
      } catch (e) {
        return c.fel('grep: Unmatched ( or \\(', 'Mönstret har ett specialtecken som inte stängs. Sätt -F före för att söka efter texten precis som den står.');
      }
      var rek = f.r || f.R || f.recursive;
      var filer = [];
      if (rek) {
        (ord.length ? ord : ['.']).forEach(function (m) {
          var h = FS.hamta(v, FS.tolka(v, m));
          if (!h) return c.fel('grep: ' + m + ': No such file or directory', finnsInteTips(v, m));
          if (h.nod.typ === 'fil') { filer.push({ namn: m, text: h.nod.text }); return; }
          FS.vandra(v, h.seg, function (rel, nod) {
            if (nod.typ === 'mapp') return rel[rel.length - 1] !== '.git';
            if (nod.zip) return;
            var namn = (m === '.' ? '' : m.replace(/\/$/, '') + '/') + rel.join('/');
            filer.push({ namn: namn, text: nod.text });
          });
        });
      } else {
        filer = lasFiler(v, ord, c, 'grep').filter(function (x) {
          if (x.text === null) return false;
          return true;
        });
        // lasFiler säger "Is a directory" som fel; grep gör likadant.
      }
      var visaNamn = rek || ord.length > 1;
      var traff = false;
      var lila = function (t) { return c.tty ? ESC + '35m' + t + ESC + '0m' : t; };
      var gron = function (t) { return c.tty ? ESC + '32m' + t + ESC + '0m' : t; };
      var rod = function (t) { return c.tty ? t.replace(re, function (m) { return ESC + '1;31m' + m + ESC + '0m'; }) : t; };
      filer.forEach(function (fil) {
        var antal = 0;
        rader(fil.text).forEach(function (r, i) {
          re.lastIndex = 0;
          var passar = re.test(r);
          if (f.v) passar = !passar;
          if (!passar) return;
          antal++; traff = true;
          if (f.c || f.l) return;
          c.ut((visaNamn ? lila(fil.namn) + ':' : '') + (f.n ? gron(String(i + 1)) + ':' : '') + (f.v ? r : rod(r)));
        });
        if (f.c) c.ut((visaNamn ? lila(fil.namn) + ':' : '') + antal);
        if (f.l && antal) c.ut(lila(fil.namn));
      });
      if (!traff && !c.kod) c.kod = 1;   // grep svarar "fel" (1) när inget hittas
    }
  };

  // ---------- wc ----------
  K.wc = {
    hjalp: 'Räknar rader, ord och tecken. wc -l fil.txt räknar rader.',
    kor: function (v, arg, c) {
      var d = flaggor(arg);
      var f = d.f;
      var visa = (f.l || f.w || f.c || f.m) ? { l: f.l, w: f.w, c: f.c || f.m } : { l: true, w: true, c: true };
      var filer = lasFiler(v, d.ord, c, 'wc').filter(function (x) { return x.text !== null; });
      var summa = { l: 0, w: 0, c: 0 };
      var tabell = filer.map(function (fil) {
        var t = fil.text;
        var n = { l: (t.match(/\n/g) || []).length, w: (t.match(/\S+/g) || []).length, c: t.length };
        summa.l += n.l; summa.w += n.w; summa.c += n.c;
        return { n: n, namn: fil.namn === '-' ? '' : fil.namn };
      });
      if (filer.length > 1) tabell.push({ n: summa, namn: 'total' });
      var bredd = String(Math.max(summa.l, summa.w, summa.c)).length;
      var enda = ['l', 'w', 'c'].filter(function (k) { return visa[k]; }).length === 1 && !d.ord.length;
      tabell.forEach(function (rad) {
        var delar = ['l', 'w', 'c'].filter(function (k) { return visa[k]; }).map(function (k) {
          var s = String(rad.n[k]);
          return enda ? s : ' '.repeat(Math.max(0, bredd - s.length)) + s;
        });
        c.ut(delar.join(' ') + (rad.namn ? ' ' + rad.namn : ''));
      });
    }
  };

  // ---------- find ----------
  K.find = {
    hjalp: 'Letar efter filer. find . -name "*.txt" hittar alla txt-filer här och i undermappar.',
    kor: function (v, arg, c) {
      var startar = [], i = 0;
      while (i < arg.length && arg[i][0] !== '-') startar.push(arg[i++]);
      if (!startar.length) startar = ['.'];
      var villkor = { maxdjup: Infinity };
      for (; i < arg.length; i++) {
        var a = arg[i];
        if (a === '-name' || a === '-iname') { villkor.namn = FS.globTillRegex(arg[++i] || '', a === '-iname'); }
        else if (a === '-type') { villkor.typ = arg[++i]; }
        else if (a === '-maxdepth') { villkor.maxdjup = parseInt(arg[++i], 10); }
        else return c.fel("find: unknown predicate " + q1(a), 'Dojons find kan -name, -iname, -type f/d och -maxdepth.');
      }
      if (villkor.namn === undefined && arg.some(function (x) { return x === '-name'; })) return;
      startar.forEach(function (s) {
        var h = FS.hamta(v, FS.tolka(v, s));
        if (!h) return c.fel("find: " + q(s) + ': No such file or directory', finnsInteTips(v, s));
        var bas = s.replace(/\/+$/, '') || '/';
        function passar(namn, nod) {
          if (villkor.namn && !villkor.namn.test(namn)) return false;
          if (villkor.typ === 'f' && nod.typ !== 'fil') return false;
          if (villkor.typ === 'd' && nod.typ !== 'mapp') return false;
          return true;
        }
        if (passar(h.seg[h.seg.length - 1] || '/', h.nod) && (!villkor.namn || villkor.namn.test(h.seg[h.seg.length - 1] || ''))) c.ut(bas);
        if (h.nod.typ !== 'mapp') return;
        FS.vandra(v, h.seg, function (rel, nod) {
          if (rel.length > villkor.maxdjup) return false;
          if (passar(rel[rel.length - 1], nod)) c.ut((bas === '/' ? '' : bas) + '/' + rel.join('/'));
          return rel.length < villkor.maxdjup;
        });
      });
    }
  };

  // ---------- sort / uniq ----------
  K.sort = {
    hjalp: 'Sorterar rader. -r = baklänges, -n = som tal, -u = bara unika.',
    kor: function (v, arg, c) {
      var d = flaggor(arg);
      var alla = [];
      lasFiler(v, d.ord, c, 'sort').forEach(function (fil) { if (fil.text !== null) alla = alla.concat(rader(fil.text)); });
      if (d.f.n) alla.sort(function (a, b) { return (parseFloat(a) || 0) - (parseFloat(b) || 0) || (a < b ? -1 : a > b ? 1 : 0); });
      else alla.sort(function (a, b) { var x = a.toLowerCase(), y = b.toLowerCase(); return x < y ? -1 : x > y ? 1 : (a < b ? -1 : a > b ? 1 : 0); });
      if (d.f.r) alla.reverse();
      if (d.f.u) alla = alla.filter(function (r, i) { return i === 0 || r !== alla[i - 1]; });
      alla.forEach(function (r) { c.ut(r); });
    }
  };
  K.uniq = {
    hjalp: 'Tar bort rader som står två gånger i rad. -c räknar hur många. Sortera först!',
    kor: function (v, arg, c) {
      var d = flaggor(arg);
      var r = [];
      lasFiler(v, d.ord.slice(0, 1), c, 'uniq').forEach(function (fil) { if (fil.text !== null) r = rader(fil.text); });
      var grupper = [];
      r.forEach(function (x) {
        if (grupper.length && grupper[grupper.length - 1].t === x) grupper[grupper.length - 1].n++;
        else grupper.push({ t: x, n: 1 });
      });
      grupper.forEach(function (g) {
        if (d.f.d && g.n < 2) return;
        c.ut(d.f.c ? ('      ' + g.n).slice(-7) + ' ' + g.t : g.t);
      });
    }
  };

  // ---------- tree ----------
  K.tree = {
    hjalp: 'Ritar mappar och filer som ett träd. -a visar även dolda, -L 2 = två nivåer.',
    kor: function (v, arg, c) {
      var d = flaggor(arg, 'L');
      var djup = d.f.L ? parseInt(d.f.L, 10) : Infinity;
      var start = d.ord[0] || '.';
      var h = FS.hamta(v, FS.tolka(v, start));
      if (!h) return c.fel(start + ' [error opening dir]\n\n0 directories, 0 files', finnsInteTips(v, start));
      var mappar = 0, filer = 0;
      c.ut(h.nod.typ === 'mapp' ? fargMapp(c, start) : start);
      (function rita(nod, indrag, niva) {
        if (niva > djup) return;
        var namn = Object.keys(nod.barn).sort(FS.jamforNamn).filter(function (n) { return d.f.a || n[0] !== '.'; });
        namn.forEach(function (n, i) {
          var sist = i === namn.length - 1;
          var barn = nod.barn[n];
          c.ut(indrag + (sist ? '└── ' : '├── ') + (barn.typ === 'mapp' ? fargMapp(c, n) : barn.zip ? fargZip(c, n) : n));
          if (barn.typ === 'mapp') { mappar++; if (n !== '.git' || d.f.a) rita(barn, indrag + (sist ? '    ' : '│   '), niva + 1); }
          else filer++;
        });
      })(h.nod, '', 1);
      c.ut('');
      c.ut(mappar + ' director' + (mappar === 1 ? 'y' : 'ies') + ', ' + filer + ' file' + (filer === 1 ? '' : 's'));
    }
  };

  // ---------- unzip ----------
  /* En zip-fil i dojon har  nod.zip = { 'mapp/fil.txt': 'text', 'mapp/': '' }.
     Utan -o vägrar unzip skriva över filer som redan finns (på riktigt
     frågar den, och svarar man inte händer ingenting). */
  K.unzip = {
    hjalp: 'Packar upp en zip-fil här. -o = skriv över utan att fråga, -l = visa innehållet, -d mapp = packa upp där.',
    kor: function (v, arg, c) {
      var d = flaggor(arg, 'd');
      var fil = d.ord[0];
      if (!fil) return c.fel('UnZip 6.00 of 20 April 2009, by Debian.\n\nUsage: unzip [-Z] [-opts[modifiers]] file[.zip] [list] [-x xlist] [-d exdir]', 'Skriv vilken zip-fil: unzip -o ~/Downloads/fil.zip');
      var h = FS.hamta(v, FS.tolka(v, fil));
      if (!h && !/\.zip$/i.test(fil)) h = FS.hamta(v, FS.tolka(v, fil + '.zip'));
      if (!h) {
        return c.fel('unzip:  cannot find or open ' + fil + ', ' + fil + '.zip or ' + fil + '.ZIP.', finnsInteTips(v, fil) + ' Zip-filer från webbläsaren ligger oftast i ~/Downloads.');
      }
      if (h.nod.typ !== 'fil' || !h.nod.zip) {
        return c.fel('Archive:  ' + fil + '\n  End-of-central-directory signature not found.  Either this file is not\n  a zipfile, or it constitutes one disk of a multi-part archive.', fil + ' är ingen zip-fil.');
      }
      var innehall = h.nod.zip;
      var namn = Object.keys(innehall).sort();
      if (d.f.l) {
        c.ut('Archive:  ' + fil);
        c.ut('  Length      Date    Time    Name');
        c.ut('---------  ---------- -----   ----');
        var total = 0, antal = 0;
        namn.forEach(function (n) {
          var l = /\/$/.test(n) ? 0 : innehall[n].length;
          total += l; antal++;
          c.ut(('         ' + l).slice(-9) + '  ' + D.tid.datum(h.nod.andrad) + ' ' + D.tid.klocka(h.nod.andrad) + '   ' + n);
        });
        c.ut('---------                     -------');
        c.ut(('         ' + total).slice(-9) + '                     ' + antal + ' file' + (antal === 1 ? '' : 's'));
        return;
      }
      var malSeg = d.f.d ? FS.tolka(v, d.f.d) : v.cwd.slice();
      if (d.f.d && !FS.finns(v, malSeg)) FS.skapaMapp(v, malSeg, true);
      if (!d.f.q) c.ut('Archive:  ' + FS.visa(v, h.seg));
      // Finns det filer som skulle skrivas över?
      if (!d.f.o) {
        var krock = namn.filter(function (n) { return !/\/$/.test(n) && FS.arFil(v, malSeg.concat(n.split('/'))); })[0];
        if (krock) {
          c.ut('replace ' + krock + '? [y]es, [n]o, [A]ll, [N]one, [r]ename:  NULL');
          c.ut('(EOF or read error, treating as "[N]one" ...)');
          c.kod = 1;
          c.tips('Filen ' + krock + ' finns redan, så unzip ville fråga om den får skriva över. I dojon kan man inte svara, så ingenting packades upp. Lägg till -o (overwrite) så skrivs allt över direkt: unzip -o ' + fil);
          return;
        }
      }
      var skapade = {};
      namn.forEach(function (n) {
        var delar = n.replace(/\/$/, '').split('/');
        // Skapa mapparna på vägen
        for (var k = 1; k <= delar.length - (/\/$/.test(n) ? 0 : 1); k++) {
          var mappSeg = malSeg.concat(delar.slice(0, k));
          var visat = delar.slice(0, k).join('/') + '/';
          if (!FS.finns(v, mappSeg)) {
            FS.skapaMapp(v, mappSeg, true);
            if (!skapade[visat] && !d.f.q) c.ut('   creating: ' + visat);
          }
          skapade[visat] = true;
        }
        if (/\/$/.test(n)) return;
        FS.skriv(v, malSeg.concat(delar), innehall[n]);
        if (!d.f.q) c.ut('  inflating: ' + n + '  ');
      });
    }
  };

  // ---------- clear ----------
  K.clear = { hjalp: 'Tömmer skärmen. (Ctrl+L gör samma sak.)', kor: function (v, arg, c) { c.effekt({ typ: 'rensa' }); } };
  K.reset = K.clear;

  // ---------- history ----------
  K.history = {
    hjalp: 'Visar de kommandon du skrivit. Pil upp tar fram dem igen.',
    kor: function (v, arg, c) {
      if (arg[0] === '-c') { v.historik = []; return; }
      v.historik.forEach(function (r, i) { c.ut(('     ' + (i + 1)).slice(-5) + '  ' + r); });
    }
  };

  // ---------- Små kommandon ----------
  K.whoami = { hjalp: 'Visar vilken användare du är inloggad som.', kor: function (v, arg, c) { c.ut(v.anvandare); } };
  K.hostname = { hjalp: 'Visar datorns namn.', kor: function (v, arg, c) { c.ut(v.dator); } };
  K.date = {
    hjalp: 'Visar datum och tid.',
    kor: function (v, arg, c) {
      var d = new Date(v.klocka + 3600000);
      var dagar = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      var man = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      function t(n) { return (n < 10 ? '0' : '') + n; }
      c.ut(dagar[d.getUTCDay()] + ' ' + man[d.getUTCMonth()] + ' ' + (d.getUTCDate() < 10 ? ' ' : '') + d.getUTCDate() + ' ' +
        t(d.getUTCHours()) + ':' + t(d.getUTCMinutes()) + ':' + t(d.getUTCSeconds()) + ' CET ' + d.getUTCFullYear());
    }
  };
  K.uname = { hjalp: 'Visar vilket system datorn kör. uname -a visar allt.', kor: function (v, arg, c) { c.ut(arg[0] === '-a' ? 'Linux ubuntu 6.8.0-48-generic #48-Ubuntu SMP x86_64 GNU/Linux' : 'Linux'); } };
  K['true'] = { hjalp: 'Gör ingenting och lyckas alltid.', kor: function () {} };
  K['false'] = { hjalp: 'Gör ingenting och misslyckas alltid.', kor: function (v, arg, c) { c.kod = 1; } };
  K.chmod = {
    hjalp: 'Ändrar rättigheter. chmod +x skript.sh gör ett skript körbart.',
    kor: function (v, arg, c) {
      var d = flaggor(arg.filter(function (a) { return !/^[ugoa]*[+-=][rwx]+$/.test(a) && !/^\d{3}$/.test(a); }));
      var x = arg.some(function (a) { return /\+x/.test(a) || /^7\d\d$/.test(a); });
      d.ord.forEach(function (m) {
        var h = FS.hamta(v, FS.tolka(v, m));
        if (!h) return c.fel("chmod: cannot access " + q1(m) + ': No such file or directory');
        if (x && h.nod.typ === 'fil') h.nod.korbar = true;
      });
    }
  };

  K.which = {
    hjalp: 'Visar var ett program finns.',
    kor: function (v, arg, c) {
      arg.forEach(function (n) {
        if (n === 'git' || har(K, n)) c.ut('/usr/bin/' + n);
        else c.kod = 1;
      });
    }
  };

  // test och [ : test -e fil && echo ja
  function testa(v, arg, c) {
    var a = arg.slice();
    if (a[a.length - 1] === ']') a.pop();
    var inte = false;
    if (a[0] === '!') { inte = true; a.shift(); }
    var ok = false;
    if (a.length === 2 && /^-[efdsz n]$/.test(a[0])) {
      var h = FS.hamta(v, FS.tolka(v, a[1]));
      if (a[0] === '-e') ok = !!h;
      else if (a[0] === '-f') ok = !!h && h.nod.typ === 'fil';
      else if (a[0] === '-d') ok = !!h && h.nod.typ === 'mapp';
      else if (a[0] === '-s') ok = !!h && h.nod.typ === 'fil' && FS.storlek(h.nod) > 0;
      else if (a[0] === '-z') ok = a[1] === '';
      else if (a[0] === '-n') ok = a[1] !== '';
    } else if (a.length === 3 && (a[1] === '=' || a[1] === '==')) ok = a[0] === a[2];
    else if (a.length === 3 && a[1] === '!=') ok = a[0] !== a[2];
    else if (a.length === 1) ok = a[0] !== '';
    if (inte) ok = !ok;
    if (!ok) c.kod = 1;
  }
  K.test = { hjalp: 'Testar något. test -e fil.txt && echo finns', kor: testa };
  K['['] = { hjalp: 'Samma som test: [ -d mapp ] && echo mapp', kor: testa };

  // ---------- Redigerare ----------
  function redigera(program) {
    return function (v, arg, c) {
      var d = flaggor(arg);
      var fil = d.ord[0];
      if (!fil) {
        if (program === 'code') return c.tips('Skriv vilken fil som ska öppnas: code fil.txt');
        return c.fel(program + ': skriv vilken fil du vill öppna, t.ex. ' + program + ' fil.txt', 'I dojon måste redigeraren få ett filnamn.');
      }
      var seg = FS.tolka(v, fil);
      var h = FS.hamta(v, seg);
      if (h && h.nod.typ === 'mapp') {
        if (program === 'code') { c.tips('På riktigt öppnar code . hela mappen i VS Code. I dojon öppnar du en fil i taget: code ' + (fil === '.' ? '' : fil + '/') + 'fil.txt'); return; }
        return c.fel(program + ': ' + fil + ' is a directory');
      }
      var foralder = FS.hamta(v, seg.slice(0, -1));
      if (!foralder || foralder.nod.typ !== 'mapp') return c.fel(program + ': ' + fil + ': No such file or directory', 'Mappen finns inte. Skapa den först med mkdir -p.');
      if (program === 'vim' || program === 'vi') c.tips('vim är känd för att vara svår att avsluta (:q!). I dojon öppnas den enkla redigeraren i stället.');
      c.effekt({ typ: 'redigera', seg: h ? h.seg : seg, program: program });
    };
  }
  K.nano = { hjalp: 'Öppnar en fil i textredigeraren nano. Ctrl+O sparar, Ctrl+X stänger.', kor: redigera('nano') };
  K.code = { hjalp: 'Öppnar en fil i VS Code.', kor: redigera('code') };
  K.gedit = { hjalp: 'Öppnar en fil i Ubuntus textredigerare.', kor: redigera('gedit') };
  K.vim = { hjalp: 'Öppnar en fil i vim (i dojon: den enkla redigeraren).', kor: redigera('vim') };
  K.vi = K.vim;

  // ---------- man / help ----------
  function manText(v, namn, c) {
    if (namn === 'git') {
      c.ut('GIT(1)                            Git Manual                            GIT(1)');
      c.ut('');
      c.ut('NAMN');
      c.ut('       git - versionshantering. Skriv git help för en lista.');
      return true;
    }
    if (!har(K, namn)) return false;
    var rubrik = namn.toUpperCase() + '(1)';
    c.ut(rubrik + '                       Dojons hjälp                       ' + rubrik);
    c.ut('');
    c.ut('NAMN');
    c.ut('       ' + namn + ' - ' + K[namn].hjalp);
    var ex = EXEMPEL[namn];
    if (ex) {
      c.ut('');
      c.ut('EXEMPEL');
      ex.forEach(function (e) { c.ut('       ' + e); });
    }
    return true;
  }
  var EXEMPEL = {
    ls: ['ls              vad finns här?', 'ls -la           allt, med detaljer och dolda filer', 'ls ~/Downloads   vad finns i Downloads?'],
    cd: ['cd Downloads    gå in i Downloads', 'cd ..           ett steg upp', 'cd ~            hem', 'cd -            tillbaka dit du var'],
    cp: ['cp a.txt b.txt          kopiera en fil', 'cp a.txt mapp/          kopiera in i en mapp', 'cp -r mapp kopia        kopiera en hel mapp'],
    mv: ['mv gammal.txt ny.txt    döp om', 'mv fil.txt mapp/        flytta in i en mapp'],
    rm: ['rm fil.txt      ta bort en fil', 'rm -r mapp      ta bort en mapp med allt i', 'rm *.tmp        ta bort alla .tmp-filer'],
    grep: ['grep fel logg.txt          rader med "fel"', 'grep -in fel logg.txt      strunta i stora/små och visa radnummer', 'grep -r TODO .             sök i alla filer här och nedåt', 'cat logg.txt | grep fel    samma sak med ett rör'],
    unzip: ['unzip -l fil.zip                  vad finns i zip-filen?', 'unzip -o ~/Downloads/fil.zip      packa upp här och skriv över', 'unzip fil.zip -d mapp             packa upp i en viss mapp'],
    find: ['find . -name "*.md"       alla .md-filer här och nedåt', 'find ~ -type d -name projekt   mappar som heter projekt'],
    head: ['head -n 3 fil.txt   de tre första raderna'],
    tail: ['tail -n 3 fil.txt   de tre sista raderna'],
    wc: ['wc -l fil.txt         hur många rader?', 'ls | wc -l            hur många saker finns här?'],
    echo: ['echo hej                  skriv hej', 'echo "rad" > fil.txt      skriv till en fil (ersätter)', 'echo "rad" >> fil.txt     lägg till sist i filen'],
    mkdir: ['mkdir bilder            skapa en mapp', 'mkdir -p a/b/c          skapa hela vägen']
  };
  K.man = {
    hjalp: 'Visar hjälp om ett kommando. man ls',
    kor: function (v, arg, c) {
      if (!arg.length) return c.fel('What manual page do you want?\nFor example, try \'man man\'.');
      if (!manText(v, arg[0], c)) c.fel('No manual entry for ' + arg[0], D.bash.tipsFor(arg[0]) || 'Det kommandot finns inte i dojon. Skriv help för en lista.');
    }
  };
  K.help = {
    hjalp: 'Visar alla kommandon som finns i dojon.',
    kor: function (v, arg, c) {
      if (arg.length) { if (!manText(v, arg[0], c)) c.fel('bash: help: no help topics match `' + arg[0] + "'."); return; }
      c.ut('Kommandon i dojons bash (skriv man <kommando> för mer):');
      c.ut('');
      Object.keys(K).filter(function (n) { return ['more', 'reset', 'vi', 'dir', '[', 'true', 'false'].indexOf(n) < 0; }).sort().forEach(function (n) {
        c.ut('  ' + (n + '          ').slice(0, 10) + K[n].hjalp);
      });
      c.ut('  git       Versionshantering. Skriv git help.');
    }
  };

  // ---------- Saker som inte behövs eller inte finns här ----------
  K.exit = { hjalp: 'Stänger terminalen.', kor: function (v, arg, c) { c.tips('På riktigt stänger exit terminalen. Här i dojon stannar den kvar, du kan inte bli utelåst.'); } };
  K.sudo = {
    hjalp: 'Kör ett kommando som administratör (root).',
    kor: function (v, arg, c) {
      if (!arg.length) return c.fel('usage: sudo command');
      if (arg[0] === 'apt' || arg[0] === 'apt-get') return K.apt.kor(v, arg.slice(1), c);
      c.tips('Du behöver inte sudo för filer i din egen hemmapp. sudo är för systemsaker, och då ska man vara extra försiktig. Dojon kör kommandot som vanligt.');
      var namn = arg[0];
      if (namn === 'git') D.git.kor(v, arg.slice(1), c);
      else if (har(K, namn)) K[namn].kor(v, arg.slice(1), c);
      else B.okant(v, namn, c);
    }
  };
  K.apt = {
    hjalp: 'Installerar program i Ubuntu (behöver sudo).',
    kor: function (v, arg, c) {
      c.fel('E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\nE: Unable to acquire the dpkg frontend lock (/var/lib/dpkg/lock-frontend), are you root?',
        'På riktigt installerar man med sudo apt install <program>. Dojon har inget internet, så här går det inte att installera något.');
    }
  };

  // ---------- Okänt kommando ----------

  // Kommandon från PowerShell/Windows och vad de heter i bash.
  var FRAN_WINDOWS = {
    'get-childitem': 'ls', 'gci': 'ls', 'get-location': 'pwd', 'set-location': 'cd', 'get-content': 'cat', 'gc': 'cat',
    'type': 'cat', 'copy-item': 'cp', 'copy': 'cp', 'move-item': 'mv', 'move': 'mv', 'remove-item': 'rm', 'del': 'rm',
    'erase': 'rm', 'rd': 'rm -r', 'new-item': 'touch (fil) eller mkdir (mapp)', 'ni': 'touch', 'md': 'mkdir', 'cls': 'clear',
    'clear-host': 'clear', 'select-string': 'grep', 'sls': 'grep', 'expand-archive': 'unzip -o fil.zip', 'test-path': 'test -e fil',
    'rename-item': 'mv', 'ren': 'mv', 'write-output': 'echo', 'write-host': 'echo', 'get-help': 'man', 'notepad': 'nano',
    'set-content': 'echo "text" > fil', 'add-content': 'echo "text" >> fil', 'out-file': '> fil', 'measure-object': 'wc',
    'sort-object': 'sort', 'where-object': 'grep', 'ipconfig': 'ip a', 'findstr': 'grep', 'cd..': 'cd ..', 'explorer': 'nautilus .', 'tracert': 'traceroute'
  };
  B.tipsFor = function (namn) {
    var litet = namn.toLowerCase();
    if (har(FRAN_WINDOWS, litet)) return 'Det där är ' + (namn.indexOf('-') > 0 ? 'ett PowerShell-kommando' : 'ett Windows-kommando') + '. I Ubuntus bash heter det ' + FRAN_WINDOWS[litet] + '.';
    if (litet !== namn && har(K, litet)) return 'Linux skiljer på stora och små bokstäver. Kommandot heter ' + litet + ' med små bokstäver.';
    if (litet === 'python' || litet === 'python3' || litet === 'pip') return 'Python finns på din riktiga dator men inte i dojon. Här övar vi terminal och git.';
    if (litet === 'ping' || litet === 'ip' || litet === 'nmcli' || litet === 'traceroute') return 'Nätverkskommandon finns inte i dojon. Dem övar du i Hemnätskollen och Nätverkslabbet.';
    var forslag = D.narmast(namn, Object.keys(K).concat(['git']));
    if (forslag) return 'Stavfel? Menade du ' + forslag + '?';
    return null;
  };
  B.okant = function (v, namn, c) {
    if (/^[A-Za-z]:\\?$/.test(namn)) {
      return c.fel(namn + ': command not found', 'I Windows byter man enhet genom att skriva D:. I Ubuntu finns inga enheter med bokstäver, allt ligger under / (roten).');
    }
    if (/^\.?\.?\//.test(namn)) {
      var h = FS.hamta(v, FS.tolka(v, namn));
      if (!h) return c.fel('bash: ' + namn + ': No such file or directory');
      if (h.nod.typ === 'mapp') return c.fel('bash: ' + namn + ': Is a directory', 'För att gå in i en mapp skriver man cd ' + namn);
      return c.fel('bash: ' + namn + ': Permission denied', 'Filen är inte körbar. I dojon kan man inte köra skript ändå, men på riktigt gör chmod +x ' + namn + ' den körbar.');
    }
    c.fel(namn + ': command not found', B.tipsFor(namn) || 'Det finns inget kommando som heter ' + namn + '. Skriv help för att se vilka som finns i dojon.');
    c.kod = 127;   // bash svarar 127 när kommandot inte finns
  };
})(typeof window !== 'undefined' ? window : globalThis);
