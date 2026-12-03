/* ============================================================
   filsystem.js  -  Låtsasfilsystemet
   ------------------------------------------------------------
   Här bor alla mappar och filer som finns i dojon. Inget av
   detta rör din riktiga dator. Allt är bara vanliga
   JavaScript-objekt i minnet.

   Hela världen (v) är ren data utan funktioner. Det gör att vi
   kan kopiera den med structuredClone, och då blir "Ångra" och
   "Börja om" väldigt enkelt.

   En sökväg sparas som en lista med delar (kallas "seg"):
     Linux:    /home/hannes/dojo   ->  ['home', 'hannes', 'dojo']
     Windows:  D:\claude-ovningar  ->  ['D:', 'claude-ovningar']
   ============================================================ */
(function (rot) {
  'use strict';
  var D = rot.DOJO = rot.DOJO || {};
  var FS = D.fs = {};

  // Säkert sätt att fråga "finns nyckeln i objektet?"
  function har(obj, nyckel) {
    return Object.prototype.hasOwnProperty.call(obj, nyckel);
  }
  FS.har = har;

  FS.nyMapp = function (v) {
    return { typ: 'mapp', barn: {}, andrad: v ? v.klocka : 0 };
  };
  FS.nyFil = function (v, text) {
    return { typ: 'fil', text: text || '', andrad: v ? v.klocka : 0 };
  };

  FS.arWindows = function (v) { return v.os === 'windows'; };

  // Skiljetecknet mellan mappar: \ på Windows och / på Linux.
  FS.streck = function (v) { return v.os === 'windows' ? '\\' : '/'; };

  /* Hittar rätt namn på ett barn i en mapp.
     Windows bryr sig inte om stora och små bokstäver
     (README.md och readme.md är samma fil). Linux gör det. */
  FS.barnNamn = function (v, mapp, namn) {
    if (har(mapp.barn, namn)) return namn;
    if (v.os === 'windows') {
      var litet = namn.toLowerCase();
      for (var k in mapp.barn) {
        if (har(mapp.barn, k) && k.toLowerCase() === litet) return k;
      }
    }
    return null;
  };

  /* Gör om text som användaren skrev ("../dojo", "~\Downloads",
     "D:\x") till en hel sökväg (lista med delar) från roten. */
  FS.tolka = function (v, text, fran) {
    var bas = fran || v.cwd;
    var s = String(text == null ? '' : text);
    var seg, rest;

    if (v.os === 'windows') {
      s = s.replace(/\//g, '\\');
      var m = /^([A-Za-z]):/.exec(s);
      if (m) {
        seg = [m[1].toUpperCase() + ':'];
        rest = s.slice(2);
      } else if (s[0] === '~' && (s.length === 1 || s[1] === '\\')) {
        seg = v.hem.slice();
        rest = s.slice(1);
      } else if (s[0] === '\\') {
        seg = [bas[0]];
        rest = s;
      } else {
        seg = bas.slice();
        rest = s;
      }
      rest.split('\\').forEach(function (del) {
        if (del === '' || del === '.') return;
        if (del === '..') { if (seg.length > 1) seg.pop(); return; }
        seg.push(del);
      });
      return seg;
    }

    // Linux
    if (s[0] === '~' && (s.length === 1 || s[1] === '/')) {
      seg = v.hem.slice();
      rest = s.slice(1);
    } else if (s[0] === '/') {
      seg = [];
      rest = s;
    } else {
      seg = bas.slice();
      rest = s;
    }
    rest.split('/').forEach(function (del) {
      if (del === '' || del === '.') return;
      if (del === '..') { seg.pop(); return; }
      seg.push(del);
    });
    return seg;
  };

  /* Slår upp en sökväg. Ger { nod, seg } eller null om den inte finns.
     seg i svaret har rätt stora/små bokstäver (viktigt på Windows). */
  FS.hamta = function (v, seg) {
    var nod = v.rot;
    var riktig = [];
    for (var i = 0; i < seg.length; i++) {
      if (nod.typ !== 'mapp') return null;
      var namn = FS.barnNamn(v, nod, seg[i]);
      if (namn === null) return null;
      riktig.push(namn);
      nod = nod.barn[namn];
    }
    return { nod: nod, seg: riktig };
  };

  FS.finns = function (v, seg) { return FS.hamta(v, seg) !== null; };
  FS.arMapp = function (v, seg) { var h = FS.hamta(v, seg); return !!h && h.nod.typ === 'mapp'; };
  FS.arFil = function (v, seg) { var h = FS.hamta(v, seg); return !!h && h.nod.typ === 'fil'; };

  // Skriver ut en sökväg som text, så som den ser ut i terminalen.
  FS.visa = function (v, seg) {
    if (v.os === 'windows') {
      if (seg.length === 0) return '';
      if (seg.length === 1) return seg[0] + '\\';
      return seg.join('\\');
    }
    return '/' + seg.join('/');
  };

  // Som visa, men hemmappen förkortas till ~ (så gör bash i prompten).
  FS.visaKort = function (v, seg) {
    var hem = v.hem;
    var borjarMedHem = seg.length >= hem.length && hem.every(function (d, i) { return d === seg[i]; });
    if (v.os !== 'windows' && borjarMedHem) {
      var rest = seg.slice(hem.length);
      return '~' + (rest.length ? '/' + rest.join('/') : '');
    }
    return FS.visa(v, seg);
  };

  // Namn som inte får användas på filer och mappar.
  FS.ogiltigtNamn = function (v, namn) {
    if (namn === '' || namn === '.' || namn === '..' || namn === '__proto__') return true;
    if (namn.indexOf('/') >= 0) return true;
    if (v.os === 'windows' && /[\\:*?"<>|]/.test(namn)) return true;
    return false;
  };

  /* Skapar en mapp. Med rekursivt = true skapas även mapparna
     på vägen dit (som mkdir -p).
     Svar: { ok: true } eller { ok: false, orsak: '...' } */
  FS.skapaMapp = function (v, seg, rekursivt) {
    if (seg.length === 0) return { ok: false, orsak: 'finns' };
    if (v.os === 'windows' && seg.length === 1) {
      return har(v.rot.barn, seg[0]) ? { ok: false, orsak: 'finns' } : { ok: false, orsak: 'ingen-foralder' };
    }
    var nod = v.rot;
    for (var i = 0; i < seg.length; i++) {
      var sista = i === seg.length - 1;
      var namn = FS.barnNamn(v, nod, seg[i]);
      if (namn === null) {
        if (!sista && !rekursivt) return { ok: false, orsak: 'ingen-foralder' };
        if (v.os === 'windows' && i === 0) return { ok: false, orsak: 'ingen-foralder' };
        if (FS.ogiltigtNamn(v, seg[i])) return { ok: false, orsak: 'ogiltigt-namn' };
        nod.barn[seg[i]] = FS.nyMapp(v);
        nod.andrad = v.klocka;
        nod = nod.barn[seg[i]];
      } else {
        nod = nod.barn[namn];
        if (nod.typ !== 'mapp') return { ok: false, orsak: sista ? 'finns' : 'inte-mapp' };
        if (sista) return { ok: false, orsak: 'finns' };
      }
    }
    return { ok: true };
  };

  /* Skriver text till en fil. Filen skapas om den inte finns.
     val.laggTill = true lägger texten sist i stället för att ersätta. */
  FS.skriv = function (v, seg, text, val) {
    val = val || {};
    if (seg.length === 0) return { ok: false, orsak: 'ar-mapp' };
    var foralder = FS.hamta(v, seg.slice(0, -1));
    if (!foralder) return { ok: false, orsak: 'ingen-foralder' };
    if (foralder.nod.typ !== 'mapp') return { ok: false, orsak: 'inte-mapp' };
    var namn = seg[seg.length - 1];
    var finns = FS.barnNamn(v, foralder.nod, namn);
    if (finns !== null) {
      var nod = foralder.nod.barn[finns];
      if (nod.typ !== 'fil') return { ok: false, orsak: 'ar-mapp' };
      nod.text = val.laggTill ? nod.text + text : text;
      nod.andrad = v.klocka;
      delete nod.zip;
      delete nod.storlek;
      return { ok: true, ny: false };
    }
    if (FS.ogiltigtNamn(v, namn)) return { ok: false, orsak: 'ogiltigt-namn' };
    foralder.nod.barn[namn] = FS.nyFil(v, text);
    foralder.nod.andrad = v.klocka;
    return { ok: true, ny: true };
  };

  // Läser texten i en fil. Ger null om det inte är en fil.
  FS.las = function (v, seg) {
    var h = FS.hamta(v, seg);
    if (!h || h.nod.typ !== 'fil') return null;
    return h.nod.text;
  };

  FS.taBort = function (v, seg) {
    if (seg.length === 0) return { ok: false, orsak: 'rot' };
    var foralder = FS.hamta(v, seg.slice(0, -1));
    if (!foralder || foralder.nod.typ !== 'mapp') return { ok: false, orsak: 'finns-inte' };
    var namn = FS.barnNamn(v, foralder.nod, seg[seg.length - 1]);
    if (namn === null) return { ok: false, orsak: 'finns-inte' };
    delete foralder.nod.barn[namn];
    foralder.nod.andrad = v.klocka;
    return { ok: true };
  };

  /* Gör en djup kopia av en nod (fil eller mapp med allt i).
     Om mappen innehåller ett git-repo (.git) får kopian ett
     eget git-tillstånd, precis som när man kopierar en mapp
     på riktigt. */
  function klonaNod(v, nod) {
    var kopia = JSON.parse(JSON.stringify(nod));
    (function fixaRepon(n) {
      if (n.typ !== 'mapp') return;
      if (n.repoId && v.repon && v.repon[n.repoId]) {
        var nyttId = 'repo' + (++v.raknare);
        v.repon[nyttId] = JSON.parse(JSON.stringify(v.repon[n.repoId]));
        n.repoId = nyttId;
      }
      for (var k in n.barn) if (har(n.barn, k)) fixaRepon(n.barn[k]);
    })(kopia);
    return kopia;
  }

  /* Kopierar fran -> till. "till" är hela den nya sökvägen (med namn).
     Om till redan är en mapp och fran är en mapp slås innehållet ihop. */
  FS.kopiera = function (v, fran, till) {
    var kalla = FS.hamta(v, fran);
    if (!kalla) return { ok: false, orsak: 'finns-inte' };
    // Man kan inte kopiera en mapp in i sig själv.
    if (kalla.nod.typ === 'mapp' && FS.borjarMed(v, till, kalla.seg)) return { ok: false, orsak: 'in-i-sig-sjalv' };
    var foralder = FS.hamta(v, till.slice(0, -1));
    if (!foralder || foralder.nod.typ !== 'mapp') return { ok: false, orsak: 'ingen-foralder' };
    var namn = till[till.length - 1];
    var finns = FS.barnNamn(v, foralder.nod, namn);
    var kopia = klonaNod(v, kalla.nod);
    stampla(v, kopia);
    if (finns !== null) {
      var mal = foralder.nod.barn[finns];
      if (mal.typ === 'mapp' && kopia.typ === 'mapp') { slaIhop(mal, kopia); return { ok: true }; }
      if (mal.typ !== kopia.typ) return { ok: false, orsak: 'fel-typ' };
      foralder.nod.barn[finns] = kopia;
      return { ok: true };
    }
    if (FS.ogiltigtNamn(v, namn)) return { ok: false, orsak: 'ogiltigt-namn' };
    foralder.nod.barn[namn] = kopia;
    foralder.nod.andrad = v.klocka;
    return { ok: true };
  };

  function stampla(v, nod) {
    nod.andrad = v.klocka;
    if (nod.typ === 'mapp') for (var k in nod.barn) if (har(nod.barn, k)) stampla(v, nod.barn[k]);
  }

  function slaIhop(mal, kalla) {
    for (var k in kalla.barn) {
      if (!har(kalla.barn, k)) continue;
      if (har(mal.barn, k) && mal.barn[k].typ === 'mapp' && kalla.barn[k].typ === 'mapp') slaIhop(mal.barn[k], kalla.barn[k]);
      else mal.barn[k] = kalla.barn[k];
    }
  }

  // Flyttar eller döper om. "till" är hela den nya sökvägen.
  FS.flytta = function (v, fran, till) {
    var kalla = FS.hamta(v, fran);
    if (!kalla) return { ok: false, orsak: 'finns-inte' };
    if (kalla.seg.length === 0) return { ok: false, orsak: 'rot' };
    if (kalla.nod.typ === 'mapp' && FS.borjarMed(v, till, kalla.seg) && !FS.sammaSeg(v, till, kalla.seg)) {
      return { ok: false, orsak: 'in-i-sig-sjalv' };
    }
    var foralder = FS.hamta(v, till.slice(0, -1));
    if (!foralder || foralder.nod.typ !== 'mapp') return { ok: false, orsak: 'ingen-foralder' };
    var namn = till[till.length - 1];
    if (FS.ogiltigtNamn(v, namn)) return { ok: false, orsak: 'ogiltigt-namn' };
    var gammalForalder = FS.hamta(v, kalla.seg.slice(0, -1)).nod;
    var gammaltNamn = kalla.seg[kalla.seg.length - 1];
    var finns = FS.barnNamn(v, foralder.nod, namn);
    var sammaPlats = foralder.nod === gammalForalder && finns === gammaltNamn;
    if (finns !== null && !sammaPlats) {
      var mal = foralder.nod.barn[finns];
      if (mal.typ === 'mapp') return { ok: false, orsak: 'finns' };
      if (kalla.nod.typ === 'mapp') return { ok: false, orsak: 'fel-typ' };
      delete foralder.nod.barn[finns];
    }
    delete gammalForalder.barn[gammaltNamn];
    foralder.nod.barn[namn] = kalla.nod;
    kalla.nod.andrad = v.klocka;
    foralder.nod.andrad = v.klocka;
    gammalForalder.andrad = v.klocka;
    return { ok: true };
  };

  // Är sökvägen "lang" samma som eller inuti sökvägen "kort"?
  FS.borjarMed = function (v, lang, kort) {
    if (lang.length < kort.length) return false;
    for (var i = 0; i < kort.length; i++) {
      var a = lang[i], b = kort[i];
      if (v.os === 'windows') { a = a.toLowerCase(); b = b.toLowerCase(); }
      if (a !== b) return false;
    }
    return true;
  };
  FS.sammaSeg = function (v, a, b) { return a.length === b.length && FS.borjarMed(v, a, b); };

  // Sorterar namn ungefär som ls gör (bryr sig inte om punkt först eller stora bokstäver).
  function jamforNamn(a, b) {
    var x = a.replace(/^\.+/, '').toLowerCase();
    var y = b.replace(/^\.+/, '').toLowerCase();
    if (x < y) return -1;
    if (x > y) return 1;
    return a < b ? -1 : a > b ? 1 : 0;
  }
  FS.jamforNamn = jamforNamn;

  // Listar en mapp. Ger [{ namn, nod }] i bokstavsordning.
  FS.lista = function (v, seg) {
    var h = FS.hamta(v, seg);
    if (!h || h.nod.typ !== 'mapp') return null;
    return Object.keys(h.nod.barn).sort(jamforNamn).map(function (namn) {
      return { namn: namn, nod: h.nod.barn[namn] };
    });
  };

  /* Går igenom allt under en mapp. Anropar fn(relativSeg, nod) för varje
     fil och mapp. Om fn svarar false går vi inte in i den mappen. */
  FS.vandra = function (v, seg, fn) {
    var start = FS.hamta(v, seg);
    if (!start || start.nod.typ !== 'mapp') return;
    (function ga(nod, rel) {
      Object.keys(nod.barn).sort(jamforNamn).forEach(function (namn) {
        var barn = nod.barn[namn];
        var barnRel = rel.concat([namn]);
        var fortsatt = fn(barnRel, barn);
        if (barn.typ === 'mapp' && fortsatt !== false) ga(barn, barnRel);
      });
    })(start.nod, []);
  };

  // Är filen dold? Linux: namnet börjar med punkt. Windows: märkt som dold.
  FS.arDold = function (v, namn, nod) {
    if (v.os === 'windows') return !!nod.dold;
    return namn[0] === '.';
  };

  /* ---------- Jokertecken (* och ?) ----------
     "*.txt" betyder "allt som slutar på .txt".
     "?" betyder exakt ett tecken. */
  FS.globTillRegex = function (monster, struntaIStorlek) {
    var ut = '';
    for (var i = 0; i < monster.length; i++) {
      var c = monster[i];
      if (c === '*') ut += '.*';
      else if (c === '?') ut += '.';
      else if (c === '[') {
        var slut = monster.indexOf(']', i + 1);
        if (slut > i + 1) { ut += '[' + monster.slice(i + 1, slut).replace(/\\/g, '\\\\') + ']'; i = slut; }
        else ut += '\\[';
      } else ut += c.replace(/[.+^${}()|\\\]]/g, '\\$&');
    }
    return new RegExp('^' + ut + '$', struntaIStorlek ? 'i' : '');
  };

  FS.harGlob = function (text) { return /[*?]/.test(text); };

  /* Byter ut ett mönster mot alla sökvägar som passar.
     Svaret är text i samma stil som användaren skrev
     (relativ sökväg förblir relativ). Tom lista = inget passade. */
  FS.expandera = function (v, monster) {
    var streck = FS.streck(v);
    var s = v.os === 'windows' ? monster.replace(/\//g, '\\') : monster;
    var delar = s.split(streck);
    var prefix = '';        // det som skrivs ut framför
    var bas;                // var vi börjar leta
    var start = 0;

    if (v.os === 'windows' && /^[A-Za-z]:$/.test(delar[0])) {
      bas = [delar[0].toUpperCase()]; prefix = bas[0] + '\\'; start = 1;
    } else if (delar[0] === '~') {
      bas = v.hem.slice(); prefix = '~' + streck; start = 1;
    } else if (delar[0] === '' && delar.length > 1) {
      bas = v.os === 'windows' ? [v.cwd[0]] : []; prefix = streck; start = 1;
    } else {
      bas = v.cwd.slice();
    }

    var kandidater = [{ seg: bas, text: prefix }];
    for (var i = start; i < delar.length; i++) {
      var del = delar[i];
      if (del === '') continue;
      var sista = i === delar.length - 1;
      var nasta = [];
      kandidater.forEach(function (k) {
        if (del === '.' || del === '..') {
          nasta.push({ seg: FS.tolka(v, del, k.seg), text: k.text + del + (sista ? '' : streck) });
          return;
        }
        if (!FS.harGlob(del)) {
          var h = FS.hamta(v, k.seg.concat([del]));
          if (h) nasta.push({ seg: h.seg, text: k.text + del + (sista ? '' : streck) });
          return;
        }
        var re = FS.globTillRegex(del, v.os === 'windows');
        var poster = FS.lista(v, k.seg) || [];
        poster.forEach(function (p) {
          // I bash matchar * inte dolda filer (de som börjar med punkt).
          if (v.os !== 'windows' && p.namn[0] === '.' && del[0] !== '.') return;
          if (!re.test(p.namn)) return;
          if (!sista && p.nod.typ !== 'mapp') return;
          nasta.push({ seg: k.seg.concat([p.namn]), text: k.text + p.namn + (sista ? '' : streck) });
        });
      });
      kandidater = nasta;
    }
    return kandidater.map(function (k) { return k.text; }).filter(function (t) { return t !== ''; });
  };

  // Storleken på en fil i byte (ungefär: ett tecken = en byte).
  FS.storlek = function (nod) {
    if (nod.typ !== 'fil') return 4096;
    // Stora låtsasfiler (t.ex. videor) har bara en siffra, inte riktig text.
    if (nod.storlek != null) return nod.storlek;
    if (nod.zip) {
      var summa = 22;
      for (var k in nod.zip) if (har(nod.zip, k)) summa += 60 + k.length + Math.ceil(nod.zip[k].length * 0.6);
      return summa;
    }
    return nod.text.length;
  };

  /* Om mappen man står i har tagits bort flyttas man upp till
     närmaste mapp som finns kvar. Svarar true om det hände. */
  FS.raddaCwd = function (v) {
    var flyttad = false;
    while (v.cwd.length > (v.os === 'windows' ? 1 : 0) && !FS.arMapp(v, v.cwd)) {
      v.cwd.pop();
      flyttad = true;
    }
    return flyttad;
  };
})(typeof window !== 'undefined' ? window : globalThis);
