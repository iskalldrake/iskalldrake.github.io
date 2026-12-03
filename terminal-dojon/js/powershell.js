/* ============================================================
   powershell.js  -  Kommandona i Windows-terminalen (PowerShell)
   ------------------------------------------------------------
   PowerShell är annorlunda än bash på en viktig punkt:
   röret | skickar OBJEKT, inte text.

       Get-ChildItem | Where-Object { $_.Length -gt 1000 }

   Get-ChildItem skickar fil-objekt. Where-Object kan fråga varje
   objekt om dess Length (storlek). Text blir det först allra sist,
   när resultatet ska visas på skärmen (se formatera längre ner).

   Varje cmdlet (PowerShell-kommando) har:
     namn    'Get-ChildItem'
     alias   ['ls', 'dir', 'gci']   (förkortningar)
     param   [{ n: 'Path', pos: 0 }, { n: 'Recurse', sw: true } ...]
             pos = plats om man inte skriver namnet (-Path)
             sw  = "switch", en på/av-flagga utan värde
     kor     function (v, p, inn, c) -> lista med objekt ut
             p   = parametrarna som skrevs, t.ex. p.Path, p.Recurse
             inn = objekten som kom in från röret

   Dojon låtsas vara PowerShell 7 (pwsh). Felmeddelandena ser ut
   som där: "Get-ChildItem: Cannot find path ..."
   ============================================================ */
(function (rot) {
  'use strict';
  var D = rot.DOJO = rot.DOJO || {};
  var FS = D.fs;
  var P = D.ps = {};
  var har = FS.har;

  var CMD = {};     // 'get-childitem' -> cmdlet
  var ALIAS = {};   // 'ls' -> 'get-childitem'
  P.cmdlets = CMD;
  P.alias = ALIAS;

  function def(c) {
    CMD[c.namn.toLowerCase()] = c;
    (c.alias || []).forEach(function (a) { ALIAS[a.toLowerCase()] = c.namn.toLowerCase(); });
  }

  // Hittar en cmdlet från namn eller alias (stora/små bokstäver spelar ingen roll).
  P.hitta = function (namn) {
    var l = String(namn).toLowerCase();
    if (har(CMD, l)) return CMD[l];
    if (har(ALIAS, l)) return CMD[ALIAS[l]];
    return null;
  };
  P.allaNamn = function () {
    return Object.keys(CMD).map(function (k) { return CMD[k].namn; }).concat(Object.keys(ALIAS));
  };
  P.parametrar = function (namn) {
    var c = P.hitta(namn);
    return c ? c.param.map(function (p) { return p.n; }) : [];
  };

  // ============================================================
  //   OBJEKTEN SOM GÅR GENOM RÖRET
  // ============================================================

  /* Ett fil- eller mapp-objekt (som FileInfo/DirectoryInfo i riktiga
     PowerShell). Vi sparar en ögonblicksbild så att objektet går att
     visa även om filen tas bort längre fram i röret. */
  function item(v, seg, nod) {
    var namn = seg.length ? seg[seg.length - 1] : '';
    var mapp = nod.typ === 'mapp';
    var punkt = namn.lastIndexOf('.');
    return {
      _t: 'item', seg: seg.slice(), namn: namn, mapp: mapp,
      langd: mapp ? null : FS.storlek(nod), andrad: nod.andrad || v.klocka,
      dold: !!nod.dold, ext: !mapp && punkt > 0 ? namn.slice(punkt) : '',
      full: FS.visa(v, seg), foralder: FS.visa(v, seg.slice(0, -1))
    };
  }
  P.item = item;

  function tid(t) { return D.tid.datum(t) + ' ' + D.tid.klocka(t); }

  function lage(o) { return (o.mapp ? 'd' : '-') + (o.mapp ? '-' : 'a') + '-' + (o.dold ? 'h' : '-') + '-'; }

  // Ett "eget" objekt med egenskaper i en viss ordning.
  function obj(egen, ordning, typnamn) {
    return { _t: 'obj', egen: egen, ordning: ordning || Object.keys(egen), typnamn: typnamn || '' };
  }

  /* Läser en egenskap från ett objekt, t.ex. $_.Name eller $_.Length.
     Stora och små bokstäver spelar ingen roll (som i PowerShell). */
  function egenskap(o, namn) {
    var l = String(namn).toLowerCase();
    if (o === null || o === undefined) return null;
    if (typeof o === 'string') { if (l === 'length') return o.length; return null; }
    if (Array.isArray(o)) { if (l === 'count' || l === 'length') return o.length; return null; }
    if (typeof o !== 'object') return null;
    if (o._t === 'item') {
      switch (l) {
        case 'name': return o.namn;
        case 'fullname': case 'pspath': return o.full;
        case 'length': return o.langd;
        case 'extension': return o.ext;
        case 'basename': return o.ext ? o.namn.slice(0, -o.ext.length) : o.namn;
        case 'lastwritetime': return tid(o.andrad);
        case 'mode': return lage(o);
        case 'psiscontainer': return o.mapp;
        case 'directoryname': case 'directory': case 'parent': case 'psparentpath': return o.foralder;
        case 'exists': return true;
        default: return null;
      }
    }
    if (o._t === 'match') {
      switch (l) {
        case 'line': return o.rad;
        case 'linenumber': return o.nr;
        case 'path': return o.full;
        case 'filename': return o.filnamn;
        case 'pattern': return o.monster;
        default: return null;
      }
    }
    if (o._t === 'obj') {
      for (var k in o.egen) if (har(o.egen, k) && k.toLowerCase() === l) return o.egen[k];
      return null;
    }
    return null;
  }
  P.egenskap = egenskap;

  // Vilka egenskaper har objektet? (för Select-Object * och Format-List)
  function egenskaper(o) {
    if (o && o._t === 'item') return o.mapp ? ['Name', 'FullName', 'Parent', 'LastWriteTime', 'Mode'] : ['Name', 'Length', 'Extension', 'FullName', 'DirectoryName', 'LastWriteTime', 'Mode'];
    if (o && o._t === 'match') return ['Path', 'LineNumber', 'Line', 'Pattern', 'Filename'];
    if (o && o._t === 'obj') return o.ordning.slice();
    if (typeof o === 'string') return ['Length'];
    return [];
  }

  // Gör om ett värde till text (som PowerShell gör när det skriver ut).
  function text(x) {
    if (x === null || x === undefined) return '';
    if (x === true) return 'True';
    if (x === false) return 'False';
    if (typeof x === 'number') return String(Math.round(x * 1000) / 1000).replace('.', ',');
    if (typeof x === 'string') return x;
    if (Array.isArray(x)) return x.map(text).join(' ');
    if (x._t === 'item') return x.namn;
    if (x._t === 'match') return x.rad;
    if (x._t === 'obj') return '@{' + x.ordning.map(function (k) { return k + '=' + text(x.egen[k]); }).join('; ') + '}';
    return String(x);
  }
  P.text = text;

  // ============================================================
  //   FORMATERA: objekt -> text på skärmen
  // ============================================================

  function hoger(s, n) { s = String(s); return s.length >= n ? s : ' '.repeat(n - s.length) + s; }
  function vanster(s, n) { s = String(s); return s.length >= n ? s : s + ' '.repeat(n - s.length); }

  // Tabell för filer och mappar, grupperad per mapp (som Get-ChildItem visar).
  function itemTabell(lista, ut) {
    var forra = null;
    lista.forEach(function (o) {
      if (o.foralder !== forra) {
        if (forra !== null) ut.push('');
        forra = o.foralder;
        ut.push('');
        ut.push('    Directory: ' + (o.foralder.length === 2 ? o.foralder + '\\' : o.foralder));
        ut.push('');
        ut.push('Mode                 LastWriteTime         Length Name');
        ut.push('----                 -------------         ------ ----');
      }
      var dt = D.tid.datum(o.andrad) + ' ' + hoger(D.tid.klocka(o.andrad), 8);
      ut.push(vanster(lage(o), 5) + hoger(dt, 29) + hoger(o.langd === null ? '' : o.langd, 15) + ' ' + o.namn);
    });
    ut.push('');
  }

  // Vanlig tabell: rubriker, streck, värden. Tal högerställs.
  function tabell(lista, kolumner, ut) {
    var bredd = kolumner.map(function (k) { return k.length; });
    var celler = lista.map(function (o) {
      return kolumner.map(function (k, i) {
        var x = egenskap(o, k);
        var t = text(x);
        bredd[i] = Math.max(bredd[i], t.length);
        return { t: t, tal: typeof x === 'number' };
      });
    });
    ut.push('');
    ut.push(kolumner.map(function (k, i) { return i === kolumner.length - 1 ? k : vanster(k, bredd[i]); }).join(' ').replace(/\s+$/, ''));
    ut.push(kolumner.map(function (k, i) { return i === kolumner.length - 1 ? '-'.repeat(k.length) : vanster('-'.repeat(k.length), bredd[i]); }).join(' ').replace(/\s+$/, ''));
    celler.forEach(function (rad) {
      ut.push(rad.map(function (cell, i) {
        if (cell.tal) return hoger(cell.t, bredd[i]);
        return i === kolumner.length - 1 ? cell.t : vanster(cell.t, bredd[i]);
      }).join(' ').replace(/\s+$/, ''));
    });
    ut.push('');
  }

  // Lista: en egenskap per rad ("Name : README.md").
  function listform(lista, ut) {
    lista.forEach(function (o) {
      var kol = egenskaper(o);
      var bredd = kol.reduce(function (m, k) { return Math.max(m, k.length); }, 0);
      ut.push('');
      kol.forEach(function (k) { ut.push(vanster(k, bredd) + ' : ' + text(egenskap(o, k))); });
    });
    ut.push('');
  }

  /* Gör om en lista med objekt till rader med text.
     Objekt av samma sort som kommer efter varandra visas tillsammans. */
  P.formatera = function (v, objekt) {
    var ut = [];
    var i = 0;
    while (i < objekt.length) {
      var o = objekt[i];
      if (o && o._t === 'format') {
        if (o.lage === 'lista') listform(o.objekt, ut);
        else {
          var grupp = o.objekt;
          var kol = o.kolumner && o.kolumner.length ? o.kolumner : (grupp.length ? (grupp[0]._t === 'item' ? ['Mode', 'LastWriteTime', 'Length', 'Name'] : egenskaper(grupp[0])) : []);
          if (grupp.length) tabell(grupp, kol, ut);
        }
        i++;
        continue;
      }
      if (o === null || o === undefined || typeof o !== 'object' || Array.isArray(o)) { ut.push(text(o)); i++; continue; }
      // Samla alla i rad med samma sort
      var j = i;
      while (j < objekt.length && objekt[j] && objekt[j]._t === o._t && (o._t !== 'obj' || objekt[j].ordning.join() === o.ordning.join())) j++;
      var del = objekt.slice(i, j);
      if (o._t === 'item') itemTabell(del, ut);
      else if (o._t === 'match') del.forEach(function (m) { ut.push(m.visa); });
      else if (o._t === 'obj') { if (o.ordning.length > 4) listform(del, ut); else tabell(del, o.ordning, ut); }
      i = j;
    }
    return ut;
  };

  // ============================================================
  //   PARAMETRAR: koppla ihop det man skrev med cmdletens parametrar
  // ============================================================

  // Gör om ett ord till ett värde. 10, 5KB och 1MB blir tal.
  function varde(t) {
    if (t.typ === 'block') return { block: t.text };
    if (!t.citerad) {
      var m = /^(-?\d+(?:\.\d+)?)(kb|mb|gb)?$/i.exec(t.text);
      if (m) {
        var n = parseFloat(m[1]);
        var enhet = (m[2] || '').toLowerCase();
        return n * (enhet === 'kb' ? 1024 : enhet === 'mb' ? 1048576 : enhet === 'gb' ? 1073741824 : 1);
      }
    }
    return t.text;
  }

  function arParameter(t) {
    return t.typ === 'ord' && !t.citerad && !t.variabel && /^-[A-Za-z_?]/.test(t.text);
  }

  /* Binder parametrar. Svar: { p: { Path: ..., Recurse: true } } eller { fel, tips }
     Förkortningar fungerar: -Rec = -Recurse, så länge bara en parameter passar. */
  P.binda = function (cmd, tokens) {
    var p = {}, i = 0, positionella = [];
    function lasVarde() {
      // Ett värde, eller flera med komma emellan: Name,Length
      var lista = [varde(tokens[i++])];
      while (i < tokens.length - 1 && tokens[i].typ === 'komma') { i++; lista.push(varde(tokens[i++])); }
      return lista.length === 1 ? lista[0] : lista;
    }
    while (i < tokens.length) {
      var t = tokens[i];
      if (t.typ === 'komma') return { fel: "Missing argument in parameter list.", tips: 'Det står ett komma utan något efter.' };
      if (arParameter(t)) {
        var namn = t.text.slice(1), kolonVarde = null;
        var kolon = namn.indexOf(':');
        if (kolon > 0) { kolonVarde = namn.slice(kolon + 1); namn = namn.slice(0, kolon); }
        var l = namn.toLowerCase();
        var traffar = cmd.param.filter(function (x) { return x.n.toLowerCase() === l || (x.alias || []).indexOf(l) >= 0; });
        if (!traffar.length) traffar = cmd.param.filter(function (x) { return x.n.toLowerCase().indexOf(l) === 0; });
        if (!traffar.length) {
          return { fel: "A parameter cannot be found that matches parameter name '" + namn + "'.", tips: parameterTips(cmd, namn) };
        }
        if (traffar.length > 1) {
          return { fel: "Parameter cannot be processed because the parameter name '" + namn + "' is ambiguous. Possible matches include: " + traffar.map(function (x) { return '-' + x.n; }).join(' ') + '.',
            tips: 'Förkortningen ' + t.text + ' passar flera parametrar. Skriv lite mer av namnet.' };
        }
        var par = traffar[0];
        i++;
        if (par.sw) {
          p[par.n] = kolonVarde === null ? true : !/^\$?false$/i.test(kolonVarde);
          continue;
        }
        if (kolonVarde !== null && kolonVarde !== '') { p[par.n] = kolonVarde; continue; }
        if (i >= tokens.length || arParameter(tokens[i])) {
          return { fel: "Missing an argument for parameter '" + par.n + "'. Specify a parameter of type '" + (par.typ || 'System.String') + "' and try again.",
            tips: '-' + par.n + ' behöver ett värde efter sig, t.ex. -' + par.n + ' ' + (par.exempel || 'något') + '.' };
        }
        p[par.n] = lasVarde();
        continue;
      }
      positionella.push(lasVarde());
    }
    // Positionella värden hamnar på de parametrar som har pos.
    var lediga = cmd.param.filter(function (x) { return x.pos !== undefined && !har(p, x.n); }).sort(function (a, b) { return a.pos - b.pos; });
    for (var k = 0; k < positionella.length; k++) {
      var ledig = lediga.shift();
      if (!ledig) {
        if (cmd.resten) { p[cmd.resten] = (p[cmd.resten] ? [].concat(p[cmd.resten]) : []).concat(positionella.slice(k)); break; }
        return { fel: "A positional parameter cannot be found that accepts argument '" + text(positionella[k]) + "'.",
          tips: 'Det står ett ord för mycket. Har ett namn mellanslag? Sätt citattecken runt: "Min mapp"' };
      }
      if (ledig.resten) { p[ledig.n] = positionella.slice(k); break; }
      p[ledig.n] = positionella[k];
    }
    return { p: p };
  };

  // Svensk förklaring när en parameter inte finns, ofta bash-vana.
  function parameterTips(cmd, namn) {
    var n = cmd.namn;
    if (n === 'Get-ChildItem' && /^[la]+$/i.test(namn)) return '-' + namn + ' är bash-stil. I PowerShell visar du dolda filer med -Force: ls -Force';
    if (n === 'Remove-Item' && /^(rf|fr)$/i.test(namn)) return 'rm -rf är bash. I PowerShell skriver du: rm mapp -Recurse -Force';
    if (n === 'Get-Content' && /^n$/i.test(namn)) return 'head -n är bash. I PowerShell: Get-Content fil.txt -TotalCount 5 (eller -Tail 5 för de sista)';
    if (n === 'Expand-Archive' && /^o$/i.test(namn)) return 'unzip -o är bash. I PowerShell heter det -Force: Expand-Archive -Path fil.zip -DestinationPath . -Force';
    return 'Den parametern finns inte för ' + n + '. Se vilka som finns med Get-Help ' + n + ' (eller tryck Tab efter ett minus).';
  }

  // Gör om ett parametervärde till en lista med texter.
  function lista(x) {
    if (x === undefined || x === null) return [];
    if (Array.isArray(x)) return x.map(function (y) { return typeof y === 'object' && y !== null && !Array.isArray(y) ? text(y) : String(y); });
    return [String(x)];
  }

  // ============================================================
  //   SÖKVÄGAR OCH FEL
  // ============================================================

  // Ett fel i PowerShell 7-stil: "Get-ChildItem: Cannot find path ..."
  function fel(c, cmd, meddelande, tips) { c.fel(cmd.namn + ': ' + meddelande, tips); }

  function finnsInte(v, c, cmd, textVag) {
    var seg = FS.tolka(v, textVag);
    var tips = 'Det finns inget som heter så där. Kolla med ls vad som finns, och var du står (pwd).';
    if (/^\/(home|usr|etc|tmp)/.test(textVag) || textVag.indexOf('~/') === 0 && false) tips = 'Det där är en Linux-sökväg. I Windows börjar sökvägar med en enhet, t.ex. C:\\ eller D:\\.';
    if (/Hämtade filer|Skrivbord|Dokument/i.test(textVag)) tips = 'Mapparna heter egentligen Downloads, Desktop och Documents, även om Utforskaren visar svenska namn.';
    fel(c, cmd, "Cannot find path '" + FS.visa(v, seg) + "' because it does not exist.", tips);
  }

  /* Gör om en -Path till en lista med { seg, nod }. Jokertecken (*) fungerar.
     Svar: lista (kan vara tom om felet redan skrivits ut). */
  function sokvagar(v, c, cmd, varden, val) {
    val = val || {};
    var ut = [];
    lista(varden).forEach(function (t) {
      if (FS.harGlob(t)) {
        var traffar = FS.expandera(v, t);
        if (!traffar.length && !val.tystGlob) return;
        traffar.forEach(function (x) { var h = FS.hamta(v, FS.tolka(v, x)); if (h) ut.push(h); });
        return;
      }
      var h = FS.hamta(v, FS.tolka(v, t));
      if (!h) { if (!val.tyst) finnsInte(v, c, cmd, t); return; }
      ut.push(h);
    });
    return ut;
  }

  // Sökvägar från röret: fil-objekt eller text.
  function franRoret(v, inn) {
    var ut = [];
    inn.forEach(function (o) {
      if (o && o._t === 'item') { var h = FS.hamta(v, o.seg); if (h) ut.push(h); }
      else if (o && o._t === 'match') { var h2 = FS.hamta(v, FS.tolka(v, o.full)); if (h2) ut.push(h2); }
      else if (typeof o === 'string') { var h3 = FS.hamta(v, FS.tolka(v, o)); if (h3) ut.push(h3); }
    });
    return ut;
  }

  function radlista(textet) {
    if (textet === '' || textet == null) return [];
    var r = String(textet).split('\n');
    if (r[r.length - 1] === '') r.pop();
    return r.map(function (x) { return x.replace(/\r$/, ''); });
  }

  // ============================================================
  //   SKRIPTBLOCK: { $_.Length -gt 1000 }
  // ============================================================

  /* En liten "miniräknare" för uttrycken i Where-Object och
     ForEach-Object. Den kan:
       $_  $_.Name  $_.Name.ToUpper()  "text $($_.Name)"
       -eq -ne -gt -ge -lt -le -like -notlike -match -notmatch
       -contains -in -and -or -not  ( )  +  -                     */
  function delaUttryck(src) {
    var t = [], i = 0;
    while (i < src.length) {
      var ch = src[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '"' || ch === "'") {
        var j = i + 1, s = '';
        while (j < src.length) {
          if (src[j] === ch) { if (src[j + 1] === ch) { s += ch; j += 2; continue; } break; }
          if (ch === '"' && src[j] === '`' && j + 1 < src.length) { s += src[j + 1] === 'n' ? '\n' : src[j + 1] === 't' ? '\t' : src[j + 1]; j += 2; continue; }
          s += src[j++];
        }
        if (j >= src.length) throw { fel: 'The string is missing the terminator: ' + ch + '.' };
        t.push({ k: ch === '"' ? 'dstr' : 'str', v: s });
        i = j + 1; continue;
      }
      var m;
      var rest = src.slice(i);
      if ((m = /^\$\(/.exec(rest))) {
        var djup = 1, k = i + 2;
        while (k < src.length && djup) { if (src[k] === '(') djup++; else if (src[k] === ')') djup--; k++; }
        t.push({ k: 'sub', v: src.slice(i + 2, k - 1) }); i = k; continue;
      }
      if ((m = /^\$(_|psitem|true|false|null|home|pwd|env:[A-Za-z_]+)/i.exec(rest))) { t.push({ k: 'var', v: m[1].toLowerCase() }); i += m[0].length; continue; }
      if ((m = /^\$([A-Za-z_][A-Za-z0-9_]*)/.exec(rest))) throw { fel: "The variable '$" + m[1] + "' cannot be retrieved because it has not been set.", tips: 'I dojon finns bara $_ (det objekt som just nu går genom röret), $true, $false, $null och $HOME.' };
      if ((m = /^\.([A-Za-z_][A-Za-z0-9_]*)(\(\s*)?/.exec(rest))) {
        if (m[2] !== undefined) {
          var d2 = 1, k2 = i + m[0].length;
          while (k2 < src.length && d2) { if (src[k2] === '(') d2++; else if (src[k2] === ')') d2--; k2++; }
          t.push({ k: 'metod', v: m[1], arg: src.slice(i + m[0].length, k2 - 1) }); i = k2; continue;
        }
        t.push({ k: 'prop', v: m[1] }); i += m[0].length; continue;
      }
      if ((m = /^(\d+(?:\.\d+)?)(kb|mb|gb)?\b/i.exec(rest))) {
        var n = parseFloat(m[1]); var e = (m[2] || '').toLowerCase();
        t.push({ k: 'tal', v: n * (e === 'kb' ? 1024 : e === 'mb' ? 1048576 : e === 'gb' ? 1073741824 : 1) }); i += m[0].length; continue;
      }
      if ((m = /^-(c|i)?(eq|ne|gt|ge|lt|le|like|notlike|match|notmatch|contains|notcontains|in|notin)\b/i.exec(rest))) { t.push({ k: 'op', v: m[2].toLowerCase(), skift: (m[1] || '').toLowerCase() === 'c' }); i += m[0].length; continue; }
      if ((m = /^-(and|or|not|xor)\b/i.exec(rest))) { t.push({ k: 'logik', v: m[1].toLowerCase() }); i += m[0].length; continue; }
      if (ch === '!') { t.push({ k: 'logik', v: 'not' }); i++; continue; }
      if ('()+-,*/'.indexOf(ch) >= 0) { t.push({ k: ch }); i++; continue; }
      if (ch === '=') throw { fel: "The assignment expression is not valid. The input to an assignment operator must be an object that is able to accept assignments, such as a variable or a property.", tips: 'Ett = betyder "sätt till" i PowerShell. För att jämföra skriver man -eq: { $_.Name -eq "README.md" }' };
      if ((m = /^[A-Za-z_][\w.\-\\:]*/.exec(rest))) { t.push({ k: 'ord', v: m[0] }); i += m[0].length; continue; }
      throw { fel: "Unexpected token '" + ch + "' in expression or statement." };
    }
    return t;
  }

  function vildkort(monster, skift) { return FS.globTillRegex(String(monster), !skift); }

  function tillTal(x) { if (typeof x === 'number') return x; var n = parseFloat(String(x).replace(',', '.')); return isNaN(n) ? null : n; }

  function jamfor(op, a, b, skift) {
    if (Array.isArray(a) && op !== 'contains' && op !== 'notcontains') return a.filter(function (x) { return jamfor(op, x, b, skift); });
    var sa = typeof a === 'string' ? a : text(a), sb = typeof b === 'string' ? b : text(b);
    if (!skift) { sa = sa.toLowerCase(); sb = sb.toLowerCase(); }
    switch (op) {
      case 'eq': if (typeof a === 'number') return a === tillTal(b); if (typeof a === 'boolean') return a === (b === true || /^true$/i.test(String(b))); return a !== null && sa === sb;
      case 'ne': return !jamfor('eq', a, b, skift);
      case 'gt': case 'ge': case 'lt': case 'le':
        if (a === null || a === undefined) return false;
        var x, y;
        if (typeof a === 'number') { x = a; y = tillTal(b); if (y === null) return false; }
        else { x = sa; y = sb; }
        return op === 'gt' ? x > y : op === 'ge' ? x >= y : op === 'lt' ? x < y : x <= y;
      case 'like': return a !== null && vildkort(b, skift).test(text(a));
      case 'notlike': return !jamfor('like', a, b, skift);
      case 'match':
        try { return a !== null && new RegExp(String(b), skift ? '' : 'i').test(text(a)); } catch (e) { throw { fel: 'The regular expression pattern ' + b + ' is not valid.' }; }
      case 'notmatch': return !jamfor('match', a, b, skift);
      case 'contains': return [].concat(a).some(function (x) { return jamfor('eq', x, b, skift); });
      case 'notcontains': return !jamfor('contains', a, b, skift);
      case 'in': return [].concat(b).some(function (x) { return jamfor('eq', a, x, skift); });
      case 'notin': return !jamfor('in', a, b, skift);
    }
    return false;
  }

  function sant(x) {
    if (Array.isArray(x)) return x.length > 0;
    return !(x === null || x === undefined || x === false || x === 0 || x === '');
  }

  /* Bygger en funktion av blockets text. Anropa den med objektet
     som $_ ska vara:  kompilera('$_.Length -gt 10')(fil)  */
  function kompilera(v, src) {
    var tok = delaUttryck(src);
    var pos = 0;
    function titta() { return tok[pos]; }
    function ta() { return tok[pos++]; }

    function primar(o) {
      var t = ta();
      if (!t) throw { fel: 'You must provide a value expression following the operator.' };
      var x;
      if (t.k === 'tal') x = t.v;
      else if (t.k === 'str') x = t.v;
      else if (t.k === 'dstr') x = interpolera(v, t.v, o);
      else if (t.k === 'sub') x = kompilera(v, t.v)(o);
      else if (t.k === 'var') {
        if (t.v === '_' || t.v === 'psitem') x = o;
        else if (t.v === 'true') x = true;
        else if (t.v === 'false') x = false;
        else if (t.v === 'null') x = null;
        else x = D.tolk.psVariabel(v, t.v);
      }
      else if (t.k === '(') { x = uttryck(o); if (!titta() || titta().k !== ')') throw { fel: "Missing closing ')' in expression." }; ta(); }
      else if (t.k === '-' ) { var y = primar(o); x = -tillTal(y); }
      else if (t.k === 'ord') x = t.v;     // ett "naket" ord, t.ex. .txt
      else throw { fel: "Unexpected token '" + (t.v || t.k) + "' in expression or statement." };
      // .Egenskap och .Metod()
      while (titta() && (titta().k === 'prop' || titta().k === 'metod')) {
        var m = ta();
        if (m.k === 'prop') x = egenskap(x, m.v);
        else x = metod(v, x, m.v, m.arg, o);
      }
      return x;
    }
    function summa(o) {
      var x = primar(o);
      while (titta() && (titta().k === '+' || titta().k === '-' || titta().k === '*' || titta().k === '/')) {
        var op = ta().k, y = primar(o);
        if (op === '+') x = (typeof x === 'number' && typeof y === 'number') ? x + y : text(x) + text(y);
        else if (op === '-') x = (tillTal(x) || 0) - (tillTal(y) || 0);
        else if (op === '*') x = (tillTal(x) || 0) * (tillTal(y) || 0);
        else x = (tillTal(x) || 0) / (tillTal(y) || 1);
      }
      return x;
    }
    function lista2(o) {
      var x = summa(o);
      if (titta() && titta().k === ',') {
        var arr = [x];
        while (titta() && titta().k === ',') { ta(); arr.push(summa(o)); }
        return arr;
      }
      return x;
    }
    function jamforelse(o) {
      var x = lista2(o);
      while (titta() && titta().k === 'op') { var op = ta(); x = jamfor(op.v, x, lista2(o), op.skift); }
      return x;
    }
    function inte(o) {
      if (titta() && titta().k === 'logik' && titta().v === 'not') { ta(); return !sant(inte(o)); }
      return jamforelse(o);
    }
    function och(o) {
      var x = inte(o);
      while (titta() && titta().k === 'logik' && titta().v === 'and') { ta(); var y = inte(o); x = sant(x) && sant(y); }
      return x;
    }
    function uttryck(o) {
      var x = och(o);
      while (titta() && titta().k === 'logik' && (titta().v === 'or' || titta().v === 'xor')) {
        var op = ta().v, y = och(o);
        x = op === 'or' ? sant(x) || sant(y) : sant(x) !== sant(y);
      }
      return x;
    }
    return function (o) {
      pos = 0;
      if (!tok.length) return null;
      var x = uttryck(o);
      if (pos < tok.length) throw { fel: "Unexpected token '" + (tok[pos].v || tok[pos].k) + "' in expression or statement.", tips: 'Det står något i blocket som dojon inte förstår. Ett vanligt block ser ut så här: { $_.Length -gt 1000 }' };
      return x;
    };
  }
  P.kompilera = kompilera;

  // "Fil: $($_.Name)" -> "Fil: README.md"
  function interpolera(v, s, o) {
    var ut = '', i = 0;
    while (i < s.length) {
      if (s[i] === '$' && s[i + 1] === '(') {
        var d = 1, k = i + 2;
        while (k < s.length && d) { if (s[k] === '(') d++; else if (s[k] === ')') d--; k++; }
        ut += text(kompilera(v, s.slice(i + 2, k - 1))(o)); i = k; continue;
      }
      var m = /^\$(_|psitem)\b/i.exec(s.slice(i));
      if (m) { ut += text(o); i += m[0].length; continue; }
      m = /^\$(home|pwd|env:[A-Za-z_]+)/i.exec(s.slice(i));
      if (m) { ut += D.tolk.psVariabel(v, m[1]) || ''; i += m[0].length; continue; }
      ut += s[i++];
    }
    return ut;
  }

  function metod(v, x, namn, argText, o) {
    var arg = argText.trim() === '' ? [] : [].concat(kompilera(v, argText)(o));
    var s = text(x);
    switch (namn.toLowerCase()) {
      case 'toupper': return s.toUpperCase();
      case 'tolower': return s.toLowerCase();
      case 'trim': return s.trim();
      case 'tostring': return s;
      case 'startswith': return s.indexOf(text(arg[0])) === 0;
      case 'endswith': return s.slice(-text(arg[0]).length) === text(arg[0]);
      case 'contains': return s.indexOf(text(arg[0])) >= 0;
      case 'replace': return s.split(text(arg[0])).join(text(arg[1]));
      case 'substring': return arg.length > 1 ? s.substr(arg[0], arg[1]) : s.slice(arg[0]);
      case 'split': return s.split(text(arg[0] === undefined ? ' ' : arg[0]));
    }
    throw { fel: 'Method invocation failed because [System.String] does not contain a method named \'' + namn + '\'.' };
  }

  // Kör ett block säkert. Fel blir PowerShell-fel.
  function korBlock(v, c, cmd, src, o) {
    try { return { ok: true, x: kompilera(v, src)(o) }; }
    catch (e) {
      if (e && e.fel) { fel(c, cmd, e.fel, e.tips); return { ok: false }; }
      throw e;
    }
  }

  // ============================================================
  //   CMDLETS
  // ============================================================

  // ---------- Var är jag? ----------
  def({
    namn: 'Get-Location', alias: ['pwd', 'gl'], param: [],
    hjalp: 'Visar var du står (mappen du är i just nu).',
    kor: function (v, p) { return [obj({ Path: FS.visa(v, v.cwd) }, ['Path'], 'PathInfo')]; }
  });

  def({
    namn: 'Set-Location', alias: ['cd', 'sl', 'chdir'], param: [{ n: 'Path', pos: 0, exempel: 'D:\\claude-ovningar' }],
    hjalp: 'Byter mapp. cd .. går upp ett steg, cd ~ går hem, cd - går tillbaka.',
    exempel: ['cd D:\\claude-ovningar', 'cd ..', 'cd ~\\Downloads', 'cd -'],
    kor: function (v, p, inn, c, cmd) {
      var mal = p.Path === undefined ? '~' : text(p.Path);
      var seg;
      if (mal === '-') {
        if (!v.forraCwd) return fel(c, cmd, 'There is no location history left to navigate backwards.');
        seg = v.forraCwd.slice();
      } else if (/^[A-Za-z]:$/.test(mal)) seg = [mal.toUpperCase()];
      else seg = FS.tolka(v, mal);
      var h = FS.hamta(v, seg);
      if (!h) return finnsInte(v, c, cmd, mal);
      if (h.nod.typ !== 'mapp') return fel(c, cmd, "Cannot find path '" + FS.visa(v, h.seg) + "' because it does not exist.", mal + ' är en fil, inte en mapp. Man kan bara gå in i mappar. Läs filen med Get-Content ' + mal);
      v.forraCwd = v.cwd.slice();
      v.cwd = h.seg;
      return [];
    }
  });

  // ---------- Get-ChildItem ----------
  def({
    namn: 'Get-ChildItem', alias: ['ls', 'dir', 'gci'],
    param: [{ n: 'Path', pos: 0 }, { n: 'Filter', pos: 1, exempel: '*.txt' }, { n: 'Recurse', sw: true }, { n: 'Force', sw: true },
      { n: 'Name', sw: true }, { n: 'File', sw: true }, { n: 'Directory', sw: true }, { n: 'Depth', typ: 'System.UInt32', exempel: '2' }],
    hjalp: 'Listar vad som finns i en mapp. -Force visar även dolda, -Recurse letar i alla undermappar, -Filter *.txt väljer ut.',
    exempel: ['ls', 'ls -Force', 'Get-ChildItem -Recurse -Filter *.md', 'ls | Where-Object { $_.Length -gt 1000 }'],
    kor: function (v, p, inn, c, cmd) {
      var ut = [];
      var filter = p.Filter !== undefined ? vildkort(text(p.Filter), false) : null;
      var djup = p.Depth !== undefined ? tillTal(p.Depth) : (p.Recurse ? Infinity : 0);
      var startar = p.Path !== undefined ? sokvagar(v, c, cmd, p.Path) : [FS.hamta(v, v.cwd)];
      var visaPost = function (namn, nod) {
        if (!p.Force && FS.arDold(v, namn, nod)) return false;
        if (p.File && nod.typ !== 'fil') return false;
        if (p.Directory && nod.typ !== 'mapp') return false;
        if (filter && !filter.test(namn)) return false;
        return true;
      };
      startar.forEach(function (h) {
        if (h.nod.typ === 'fil') { if (visaPost(h.seg[h.seg.length - 1], h.nod) || !filter) ut.push(p.Name ? h.seg[h.seg.length - 1] : item(v, h.seg, h.nod)); return; }
        (function ga(seg, nod, niva, rel) {
          var namnen = Object.keys(nod.barn).sort(FS.jamforNamn);
          var mappar = namnen.filter(function (n) { return nod.barn[n].typ === 'mapp'; });
          var filer = namnen.filter(function (n) { return nod.barn[n].typ !== 'mapp'; });
          // PowerShell visar mappar först, sedan filer.
          mappar.concat(filer).forEach(function (n) {
            var barn = nod.barn[n];
            if (visaPost(n, barn)) ut.push(p.Name ? rel.concat([n]).join('\\') : item(v, seg.concat([n]), barn));
          });
          if (niva < djup) {
            mappar.forEach(function (n) {
              var barn = nod.barn[n];
              if (!p.Force && FS.arDold(v, n, barn)) return;
              ga(seg.concat([n]), barn, niva + 1, rel.concat([n]));
            });
          }
        })(h.seg, h.nod, 0, []);
      });
      return ut;
    }
  });

  // ---------- New-Item / mkdir ----------
  function nyttItem(v, p, c, cmd, typ) {
    var vagar = lista(p.Path);
    if (!vagar.length) vagar = ['.'];
    var ut = [];
    vagar.forEach(function (vag) {
      var seg = FS.tolka(v, vag);
      if (p.Name !== undefined) seg = seg.concat([text(p.Name)]);
      var visat = FS.visa(v, seg);
      var finns = FS.hamta(v, seg);
      if (typ === 'mapp') {
        if (finns) {
          if (p.Force && finns.nod.typ === 'mapp') { ut.push(item(v, finns.seg, finns.nod)); return; }
          return fel(c, cmd, 'An item with the specified name ' + visat + ' already exists.', 'Det finns redan något som heter ' + seg[seg.length - 1] + ' här.');
        }
        var svar = FS.skapaMapp(v, seg, true);   // New-Item skapar mapparna på vägen automatiskt
        if (!svar.ok) return fel(c, cmd, "Could not find a part of the path '" + visat + "'.", svar.orsak === 'ogiltigt-namn' ? 'Namnet innehåller ett tecken som inte är tillåtet i Windows (\\ / : * ? " < > |).' : null);
        var h = FS.hamta(v, seg);
        ut.push(item(v, h.seg, h.nod));
        return;
      }
      if (finns) {
        if (finns.nod.typ === 'mapp') return fel(c, cmd, "Access to the path '" + visat + "' is denied.", 'Det finns redan en mapp med det namnet.');
        if (!p.Force) return fel(c, cmd, "The file '" + visat + "' already exists.", 'Filen finns redan. Vill du skriva över den: lägg till -Force. Vill du bara lägga till text: Add-Content.');
      }
      if (p.Force) FS.skapaMapp(v, seg.slice(0, -1), true);
      var s2 = FS.skriv(v, seg, p.Value !== undefined ? text(p.Value) : '');
      if (!s2.ok) {
        return fel(c, cmd, "Could not find a part of the path '" + visat + "'.", s2.orsak === 'ogiltigt-namn' ? 'Namnet innehåller ett tecken som inte är tillåtet i Windows (\\ / : * ? " < > |).' : 'Mappen du vill skapa filen i finns inte. Skapa den först: mkdir ' + FS.visa(v, seg.slice(0, -1)));
      }
      var h2 = FS.hamta(v, seg);
      ut.push(item(v, h2.seg, h2.nod));
    });
    return ut;
  }
  def({
    namn: 'New-Item', alias: ['ni'],
    param: [{ n: 'Path', pos: 0 }, { n: 'ItemType', alias: ['type'], exempel: 'Directory' }, { n: 'Name' }, { n: 'Value', pos: 1 }, { n: 'Force', sw: true }],
    hjalp: 'Skapar en fil, eller en mapp med -ItemType Directory.',
    exempel: ['New-Item fil.txt', 'New-Item -ItemType Directory bilder', 'New-Item anteckning.txt -Value "Hej"'],
    kor: function (v, p, inn, c, cmd) {
      var typ = p.ItemType !== undefined ? text(p.ItemType).toLowerCase() : 'file';
      if (/^d/.test(typ)) return nyttItem(v, p, c, cmd, 'mapp');
      if (/^f/.test(typ)) return nyttItem(v, p, c, cmd, 'fil');
      fel(c, cmd, 'The type is not a known type for the file system. Only "file" and "directory" can be specified.', '-ItemType ska vara File eller Directory.');
      return [];
    }
  });
  def({
    namn: 'mkdir', alias: ['md'], param: [{ n: 'Path', pos: 0 }, { n: 'Name' }, { n: 'Force', sw: true }],
    hjalp: 'Skapar en mapp. (En förkortning för New-Item -ItemType Directory.) Mapparna på vägen skapas också.',
    exempel: ['mkdir bilder', 'mkdir projekt\\25-dojo'],
    kor: function (v, p, inn, c, cmd) { return nyttItem(v, p, c, { namn: 'New-Item' }, 'mapp'); }
  });

  // ---------- Remove-Item ----------
  def({
    namn: 'Remove-Item', alias: ['rm', 'del', 'erase', 'rd', 'rmdir', 'ri'],
    param: [{ n: 'Path', pos: 0 }, { n: 'Recurse', sw: true }, { n: 'Force', sw: true }],
    hjalp: 'Tar bort filer och mappar. Mappar med innehåll kräver -Recurse. Det finns ingen papperskorg!',
    exempel: ['rm fil.txt', 'rm gammal-mapp -Recurse', 'Remove-Item *.tmp'],
    kor: function (v, p, inn, c, cmd) {
      var mal = p.Path !== undefined ? sokvagar(v, c, cmd, p.Path) : franRoret(v, inn);
      if (p.Path === undefined && !inn.length) { fel(c, cmd, 'Cannot bind argument to parameter \'Path\' because it is null.', 'Skriv vad som ska tas bort: rm fil.txt'); return []; }
      mal.forEach(function (h) {
        if (!FS.finns(v, h.seg)) return;
        if (h.seg.length <= 1) return fel(c, cmd, "Cannot remove the root of a drive.", 'Bra att PowerShell vägrar! Det skulle radera hela enheten.');
        if (h.nod.typ === 'mapp' && Object.keys(h.nod.barn).length && !p.Recurse) {
          c.ut('');
          c.ut('Confirm');
          c.ut('The item at ' + FS.visa(v, h.seg) + ' has children and the Recurse parameter was not specified. If you continue, all children will be removed with the item. Are you sure you want to continue?');
          c.ut('[Y] Yes  [A] Yes to All  [N] No  [L] No to All  [S] Suspend  [?] Help (default is "Y"): N');
          c.kod = 1;
          c.tips('Mappen har innehåll, så PowerShell frågar först. I dojon kan man inte svara, så inget togs bort. Är du säker? Kör: rm ' + h.seg[h.seg.length - 1] + ' -Recurse');
          return;
        }
        FS.taBort(v, h.seg);
      });
      return [];
    }
  });

  // ---------- Copy-Item / Move-Item / Rename-Item ----------
  function malSeg(v, dest, kalla) {
    var seg = FS.tolka(v, dest);
    var h = FS.hamta(v, seg);
    if (h && h.nod.typ === 'mapp') return h.seg.concat([kalla.seg[kalla.seg.length - 1]]);
    return seg;
  }
  def({
    namn: 'Copy-Item', alias: ['cp', 'copy', 'cpi'],
    param: [{ n: 'Path', pos: 0 }, { n: 'Destination', pos: 1 }, { n: 'Recurse', sw: true }, { n: 'Force', sw: true }],
    hjalp: 'Kopierar. Copy-Item a.txt b.txt. Mappar kräver -Recurse, annars kopieras bara en tom mapp!',
    exempel: ['cp a.txt b.txt', 'cp a.txt backup\\', 'Copy-Item mapp kopia -Recurse'],
    kor: function (v, p, inn, c, cmd) {
      var kallor = p.Path !== undefined ? sokvagar(v, c, cmd, p.Path) : franRoret(v, inn);
      if (p.Destination === undefined) { fel(c, cmd, "Cannot bind argument to parameter 'Destination' because it is null.", 'Copy-Item behöver två saker: vad som ska kopieras och vart. cp fran.txt till.txt'); return []; }
      var dest = text(p.Destination);
      kallor.forEach(function (h) {
        var till = kallor.length > 1 || FS.arMapp(v, FS.tolka(v, dest)) ? malSeg(v, dest, h) : FS.tolka(v, dest);
        if (FS.sammaSeg(v, till, h.seg)) return fel(c, cmd, "Cannot overwrite the item " + FS.visa(v, h.seg) + " with itself.");
        if (h.nod.typ === 'mapp' && !p.Recurse) {
          // Riktiga PowerShell: utan -Recurse blir det en TOM mapp.
          var s = FS.skapaMapp(v, till, false);
          if (!s.ok && s.orsak !== 'finns') return fel(c, cmd, "Could not find a part of the path '" + FS.visa(v, till) + "'.");
          if (Object.keys(h.nod.barn).length) c.tips('Obs: utan -Recurse kopierar Copy-Item bara själva mappen, inte det som finns i den. Den nya mappen är tom! Ta bort den och kör igen med -Recurse.');
          return;
        }
        var finns = FS.hamta(v, till);
        if (finns && finns.nod.typ === 'fil' && h.nod.typ === 'fil' && finns.nod.lasbar === false && !p.Force) return;
        var svar = FS.kopiera(v, h.seg, till);
        if (svar.ok) return;
        if (svar.orsak === 'in-i-sig-sjalv') fel(c, cmd, "Cannot copy item " + FS.visa(v, h.seg) + " onto itself.");
        else if (svar.orsak === 'fel-typ') fel(c, cmd, "Container cannot be copied onto existing leaf item.");
        else fel(c, cmd, "Could not find a part of the path '" + FS.visa(v, till) + "'.", 'Mappen du vill kopiera till finns inte. Skapa den först med mkdir.');
      });
      return [];
    }
  });
  def({
    namn: 'Move-Item', alias: ['mv', 'move', 'mi'],
    param: [{ n: 'Path', pos: 0 }, { n: 'Destination', pos: 1 }, { n: 'Force', sw: true }],
    hjalp: 'Flyttar en fil eller mapp (kan också döpa om).',
    exempel: ['mv fil.txt arkiv\\', 'Move-Item *.jpg bilder\\'],
    kor: function (v, p, inn, c, cmd) {
      var kallor = p.Path !== undefined ? sokvagar(v, c, cmd, p.Path) : franRoret(v, inn);
      if (p.Destination === undefined) { fel(c, cmd, "Cannot bind argument to parameter 'Destination' because it is null.", 'Move-Item behöver två saker: vad som ska flyttas och vart.'); return []; }
      var dest = text(p.Destination);
      kallor.forEach(function (h) {
        var till = malSeg(v, dest, h);
        var finns = FS.hamta(v, till);
        if (finns && !FS.sammaSeg(v, finns.seg, h.seg)) {
          if (!(p.Force && finns.nod.typ === 'fil' && h.nod.typ === 'fil')) return fel(c, cmd, 'Cannot create a file when that file already exists.', 'Det finns redan något som heter så där. Lägg till -Force för att skriva över en fil.');
        }
        var svar = FS.flytta(v, h.seg, till);
        if (svar.ok) return;
        if (svar.orsak === 'in-i-sig-sjalv') fel(c, cmd, 'Destination path cannot be a subdirectory of the source: ' + FS.visa(v, till) + '.');
        else fel(c, cmd, "Could not find a part of the path.", 'Mappen du vill flytta till finns inte. Skapa den först med mkdir.');
      });
      return [];
    }
  });
  def({
    namn: 'Rename-Item', alias: ['ren', 'rni'],
    param: [{ n: 'Path', pos: 0 }, { n: 'NewName', pos: 1, exempel: 'nytt-namn.txt' }, { n: 'Force', sw: true }],
    hjalp: 'Döper om en fil eller mapp. Rename-Item gammal.txt ny.txt',
    exempel: ['Rename-Item gammal.txt ny.txt', 'ren bild.JPG bild.jpg'],
    kor: function (v, p, inn, c, cmd) {
      var kallor = p.Path !== undefined ? sokvagar(v, c, cmd, p.Path) : franRoret(v, inn);
      if (p.NewName === undefined) { fel(c, cmd, "Cannot bind argument to parameter 'NewName' because it is null.", 'Skriv det nya namnet efter: Rename-Item gammal.txt ny.txt'); return []; }
      var nytt = text(p.NewName);
      if (/[\\\/]/.test(nytt)) { fel(c, cmd, 'Cannot rename the specified target, because it represents a path or device name.', 'Rename-Item byter bara namn. Vill du flytta till en annan mapp: Move-Item.'); return []; }
      kallor.forEach(function (h) {
        var till = h.seg.slice(0, -1).concat([nytt]);
        var finns = FS.hamta(v, till);
        if (finns && !FS.sammaSeg(v, finns.seg, h.seg) && finns.seg[finns.seg.length - 1] !== h.seg[h.seg.length - 1]) return fel(c, cmd, 'Cannot create a file when that file already exists.');
        if (finns && finns.seg[finns.seg.length - 1] === h.seg[h.seg.length - 1] && h.seg[h.seg.length - 1] !== nytt) {
          // Bara stora/små bokstäver ändras (bild.JPG -> bild.jpg): flytta direkt.
          var foralder = FS.hamta(v, h.seg.slice(0, -1)).nod;
          var nod = foralder.barn[h.seg[h.seg.length - 1]];
          delete foralder.barn[h.seg[h.seg.length - 1]];
          foralder.barn[nytt] = nod;
          return;
        }
        var svar = FS.flytta(v, h.seg, till);
        if (!svar.ok) fel(c, cmd, 'Cannot rename because item at \'' + FS.visa(v, h.seg) + '\' does not exist.');
      });
      return [];
    }
  });

  // ---------- Läsa och skriva text ----------
  def({
    namn: 'Get-Content', alias: ['cat', 'gc', 'type'],
    param: [{ n: 'Path', pos: 0 }, { n: 'TotalCount', alias: ['first', 'head'], typ: 'System.Int64', exempel: '5' }, { n: 'Tail', alias: ['last'], typ: 'System.Int32', exempel: '5' }],
    hjalp: 'Visar vad som står i en fil. Varje rad blir ett eget objekt i röret.',
    exempel: ['Get-Content README.md', 'cat logg.txt -Tail 5', 'gc fil.txt -TotalCount 3'],
    kor: function (v, p, inn, c, cmd) {
      var filer = p.Path !== undefined ? sokvagar(v, c, cmd, p.Path) : franRoret(v, inn);
      if (p.Path === undefined && !inn.length) { fel(c, cmd, "Cannot bind argument to parameter 'Path' because it is null.", 'Skriv vilken fil: Get-Content fil.txt'); return []; }
      var ut = [];
      filer.forEach(function (h) {
        if (h.nod.typ === 'mapp') return fel(c, cmd, "Unable to get content because it is a directory: '" + FS.visa(v, h.seg) + "'. Please use 'Get-ChildItem' instead.", 'Det där är en mapp. Titta in i den med ls.');
        if (h.nod.zip) { ut.push('PK\u0003\u0004\u0014\u0000\u0008\u0000\u00ff\u00d8\u0091x\u009c...'); c.tips('Det där är en zip-fil, den går inte att läsa som text. Packa upp den med Expand-Archive.'); return; }
        var r = radlista(h.nod.text);
        if (p.TotalCount !== undefined) r = r.slice(0, tillTal(p.TotalCount));
        if (p.Tail !== undefined) r = r.slice(Math.max(0, r.length - tillTal(p.Tail)));
        ut = ut.concat(r);
      });
      return ut;
    }
  });

  function skrivText(v, p, inn, c, cmd, laggTill, valNamn) {
    var vardet = p.Value !== undefined ? [].concat(p.Value) : inn;
    var textet = vardet.map(function (x) { return x && x._t === 'item' ? x.full : text(x); }).join('\n');
    if (vardet.length) textet += '\n';
    var vagar = lista(p[valNamn || 'Path']);
    if (!vagar.length) { fel(c, cmd, "Cannot bind argument to parameter '" + (valNamn || 'Path') + "' because it is null.", 'Skriv vilken fil texten ska till.'); return []; }
    vagar.forEach(function (vag) {
      var seg = FS.tolka(v, vag);
      var h = FS.hamta(v, seg);
      var ny = laggTill && h && h.nod.typ === 'fil' && h.nod.text !== '' && !/\n$/.test(h.nod.text) ? '\n' + textet : textet;
      var svar = FS.skriv(v, seg, ny, { laggTill: laggTill });
      if (svar.ok) return;
      if (svar.orsak === 'ar-mapp') fel(c, cmd, "Access to the path '" + FS.visa(v, seg) + "' is denied.", 'Det där är en mapp. Du kan bara skriva text till en fil.');
      else fel(c, cmd, "Could not find a part of the path '" + FS.visa(v, seg) + "'.", 'Mappen finns inte. Skapa den först med mkdir.');
    });
    return [];
  }
  def({
    namn: 'Set-Content', alias: ['sc'], param: [{ n: 'Path', pos: 0 }, { n: 'Value', pos: 1 }],
    hjalp: 'Skriver text till en fil (det som stod där förut försvinner).',
    exempel: ['Set-Content fil.txt "Hej"', '"Hej" | Set-Content fil.txt'],
    kor: function (v, p, inn, c, cmd) { return skrivText(v, p, inn, c, cmd, false); }
  });
  def({
    namn: 'Add-Content', alias: ['ac'], param: [{ n: 'Path', pos: 0 }, { n: 'Value', pos: 1 }],
    hjalp: 'Lägger till text sist i en fil.',
    exempel: ['Add-Content logg.txt "En rad till"'],
    kor: function (v, p, inn, c, cmd) { return skrivText(v, p, inn, c, cmd, true); }
  });
  def({
    namn: 'Out-File', alias: [], param: [{ n: 'FilePath', alias: ['path'], pos: 0 }, { n: 'Append', sw: true }],
    hjalp: 'Skriver det som kommer i röret till en fil, så som det skulle synts på skärmen. Samma som >',
    exempel: ['ls | Out-File lista.txt', 'Get-Date | Out-File logg.txt -Append'],
    kor: function (v, p, inn, c, cmd) {
      var r = P.formatera(v, inn);
      return skrivText(v, { FilePath: p.FilePath, Value: r.length ? r : undefined }, [], c, cmd, !!p.Append, 'FilePath');
    }
  });

  // ---------- Select-String ----------
  def({
    namn: 'Select-String', alias: ['sls'],
    param: [{ n: 'Pattern', pos: 0, exempel: 'fel' }, { n: 'Path', pos: 1 }, { n: 'SimpleMatch', sw: true }, { n: 'CaseSensitive', sw: true }, { n: 'NotMatch', sw: true }],
    hjalp: 'Letar efter text i filer (som grep). Bryr sig inte om stora och små bokstäver.',
    exempel: ['Select-String fel logg.txt', 'sls TODO *.py', 'Get-Content logg.txt | Select-String error'],
    kor: function (v, p, inn, c, cmd) {
      if (p.Pattern === undefined) { fel(c, cmd, "Cannot bind argument to parameter 'Pattern' because it is null.", 'Skriv vad du letar efter: Select-String ord fil.txt'); return []; }
      var monster = lista(p.Pattern);
      var re;
      try {
        re = new RegExp(monster.map(function (m) { return p.SimpleMatch ? m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : m; }).join('|'), p.CaseSensitive ? '' : 'i');
      } catch (e) { fel(c, cmd, "The string '" + monster[0] + "' is not a valid regular expression.", 'Mönstret har specialtecken. Lägg till -SimpleMatch för att söka efter texten precis som den står.'); return []; }
      var ut = [];
      function sok(rader, filnamn, full, relativ) {
        rader.forEach(function (r, i) {
          var traff = re.test(r);
          if (p.NotMatch) traff = !traff;
          if (!traff) return;
          ut.push({ _t: 'match', rad: r, nr: i + 1, filnamn: filnamn, full: full, monster: monster[0], visa: relativ === null ? r : relativ + ':' + (i + 1) + ':' + r });
        });
      }
      if (p.Path !== undefined) {
        sokvagar(v, c, cmd, p.Path).forEach(function (h) {
          if (h.nod.typ === 'mapp') return;
          sok(radlista(h.nod.text), h.seg[h.seg.length - 1], FS.visa(v, h.seg), relativVag(v, h.seg));
        });
      } else {
        var texter = [];
        inn.forEach(function (o) {
          if (o && o._t === 'item') {
            var h = FS.hamta(v, o.seg);
            if (h && h.nod.typ === 'fil') sok(radlista(h.nod.text), o.namn, o.full, relativVag(v, o.seg));
          } else texter.push(text(o));
        });
        if (texter.length) sok(texter, 'InputStream', 'InputStream', null);
      }
      return ut;
    }
  });
  // Sökväg relativt mappen man står i (så visar Select-String filnamnen).
  function relativVag(v, seg) {
    if (FS.borjarMed(v, seg, v.cwd)) return seg.slice(v.cwd.length).join('\\');
    return FS.visa(v, seg);
  }

  // ---------- Test-Path ----------
  def({
    namn: 'Test-Path', alias: [], param: [{ n: 'Path', pos: 0 }, { n: 'PathType', exempel: 'Leaf' }],
    hjalp: 'Svarar True om sökvägen finns, annars False. -PathType Leaf = fil, Container = mapp.',
    exempel: ['Test-Path D:\\claude-ovningar', 'Test-Path README.md -PathType Leaf'],
    kor: function (v, p, inn, c, cmd) {
      var vagar = p.Path !== undefined ? lista(p.Path) : inn.map(function (o) { return o && o._t === 'item' ? o.full : text(o); });
      return vagar.map(function (vag) {
        var h = FS.hamta(v, FS.tolka(v, vag));
        if (!h) return false;
        var typ = p.PathType !== undefined ? text(p.PathType).toLowerCase() : 'any';
        if (typ === 'leaf') return h.nod.typ === 'fil';
        if (typ === 'container') return h.nod.typ === 'mapp';
        return true;
      });
    }
  });

  // ---------- Expand-Archive / Compress-Archive ----------
  def({
    namn: 'Expand-Archive', alias: [],
    param: [{ n: 'Path', pos: 0, exempel: '$HOME\\Downloads\\fil.zip' }, { n: 'DestinationPath', pos: 1, exempel: '.' }, { n: 'Force', sw: true }],
    hjalp: 'Packar upp en zip-fil. Utan -DestinationPath hamnar allt i en NY mapp med zip-filens namn. -Force skriver över filer som redan finns.',
    exempel: ['Expand-Archive -Path $HOME\\Downloads\\fil.zip -DestinationPath . -Force'],
    kor: function (v, p, inn, c, cmd) {
      if (p.Path === undefined) { fel(c, cmd, "Cannot bind argument to parameter 'Path' because it is null.", 'Skriv vilken zip-fil: Expand-Archive -Path $HOME\\Downloads\\fil.zip -DestinationPath . -Force'); return []; }
      var vag = text(p.Path);
      var h = FS.hamta(v, FS.tolka(v, vag));
      if (!h || h.nod.typ !== 'fil') {
        fel(c, cmd, "The path '" + vag + "' either does not exist or is not a valid file system path.",
          /Hämtade filer/i.test(vag) ? 'Mappen heter Downloads, inte Hämtade filer (det är bara Utforskaren som visar svenska namn).' : 'Kolla stavningen. Zip-filer från webbläsaren ligger oftast i $HOME\\Downloads. Titta med ls $HOME\\Downloads');
        return [];
      }
      var namn = h.seg[h.seg.length - 1];
      if (!/\.zip$/i.test(namn)) { fel(c, cmd, (namn.indexOf('.') >= 0 ? namn.slice(namn.lastIndexOf('.')) : namn) + ' is not a supported archive file format. .zip is the only supported archive file format.'); return []; }
      if (!h.nod.zip) { fel(c, cmd, 'Exception calling ".ctor" with "3" argument(s): "End of Central Directory record could not be found."', 'Filen heter .zip men är ingen riktig zip-fil.'); return []; }
      var utanDest = p.DestinationPath === undefined;
      var dest = utanDest ? v.cwd.concat([namn.replace(/\.zip$/i, '')]) : FS.tolka(v, text(p.DestinationPath));
      var innehall = h.nod.zip;
      var filer = Object.keys(innehall).sort();
      if (!p.Force) {
        var krock = filer.filter(function (f) { return !/\/$/.test(f) && FS.finns(v, dest.concat(f.split('/'))); })[0];
        if (krock) {
          var kv = FS.visa(v, dest.concat(krock.split('/')));
          fel(c, cmd, "Failed to create file '" + kv + "' while expanding the archive file '" + FS.visa(v, h.seg) + "' contents as the file '" + kv + "' already exists. Use the -Force parameter if you want to overwrite the existing directory '" + kv + "' contents when expanding the archive file.",
            'Filen finns redan, och då vägrar Expand-Archive skriva över den. Lägg till -Force sist i kommandot.');
          return [];
        }
      }
      FS.skapaMapp(v, dest, true);
      filer.forEach(function (f) {
        var delar = f.replace(/\/$/, '').split('/');
        if (/\/$/.test(f)) { FS.skapaMapp(v, dest.concat(delar), true); return; }
        FS.skapaMapp(v, dest.concat(delar.slice(0, -1)), true);
        FS.skriv(v, dest.concat(delar), innehall[f]);
      });
      // Hamnade allt en nivå för djupt? Det är ett vanligt misstag.
      var toppar = {};
      filer.forEach(function (f) { toppar[f.split('/')[0]] = true; });
      var topp = Object.keys(toppar);
      if (utanDest && topp.length === 1 && filer.some(function (f) { return f.indexOf('/') > 0; })) {
        c.tips('Obs! Utan -DestinationPath skapade Expand-Archive en ny mapp ' + FS.visa(v, dest) + ', så nu ligger allt i ' + FS.visa(v, dest.concat([topp[0]])) + '. Ville du packa upp här? Skriv -DestinationPath . (punkt = här).');
      }
      return [];
    }
  });
  def({
    namn: 'Compress-Archive', alias: [], param: [{ n: 'Path', pos: 0 }, { n: 'DestinationPath', pos: 1 }, { n: 'Force', sw: true }],
    hjalp: 'Packar filer och mappar till en zip-fil.',
    exempel: ['Compress-Archive -Path projekt -DestinationPath projekt.zip'],
    kor: function (v, p, inn, c, cmd) {
      var kallor = sokvagar(v, c, cmd, p.Path);
      if (p.DestinationPath === undefined) { fel(c, cmd, "Cannot bind argument to parameter 'DestinationPath' because it is null."); return []; }
      var destText = text(p.DestinationPath);
      if (!/\.zip$/i.test(destText)) destText += '.zip';
      var seg = FS.tolka(v, destText);
      if (FS.finns(v, seg) && !p.Force) { fel(c, cmd, "The archive file " + FS.visa(v, seg) + " already exists. Use the -Update parameter to update the existing archive file or use the -Force parameter to overwrite the existing archive file.", 'Zip-filen finns redan. Lägg till -Force för att skriva över den.'); return []; }
      var innehall = {};
      kallor.forEach(function (h) {
        var bas = h.seg[h.seg.length - 1];
        if (h.nod.typ === 'fil') { innehall[bas] = h.nod.text; return; }
        innehall[bas + '/'] = '';
        FS.vandra(v, h.seg, function (rel, nod) {
          if (nod.typ === 'mapp') { innehall[bas + '/' + rel.join('/') + '/'] = ''; return true; }
          innehall[bas + '/' + rel.join('/')] = nod.text;
        });
      });
      var svar = FS.skriv(v, seg, '');
      if (!svar.ok) { fel(c, cmd, "Could not find a part of the path '" + FS.visa(v, seg) + "'."); return []; }
      FS.hamta(v, seg).nod.zip = innehall;
      return [];
    }
  });

  // ---------- Rörets verktyg ----------
  def({
    namn: 'Where-Object', alias: ['where', '?'], param: [{ n: 'FilterScript', pos: 0, exempel: '{ $_.Length -gt 1000 }' }],
    hjalp: 'Släpper bara igenom objekt som passar. $_ är objektet som granskas just nu.',
    exempel: ['ls | Where-Object { $_.Length -gt 1000 }', 'ls | where Name -like "*.md"', 'ls | ? { $_.Extension -eq ".txt" }'],
    kor: function (v, p, inn, c, cmd) {
      if (!p.FilterScript || !p.FilterScript.block) { fel(c, cmd, "Cannot bind argument to parameter 'FilterScript' because it is null.", 'Where-Object behöver ett block: Where-Object { $_.Length -gt 1000 }'); return []; }
      var ut = [];
      for (var i = 0; i < inn.length; i++) {
        var r = korBlock(v, c, cmd, p.FilterScript.block, inn[i]);
        if (!r.ok) return ut;
        if (sant(r.x)) ut.push(inn[i]);
      }
      return ut;
    }
  });
  def({
    namn: 'ForEach-Object', alias: ['foreach', '%'], param: [{ n: 'Process', pos: 0, exempel: '{ $_.Name }' }, { n: 'MemberName' }],
    hjalp: 'Gör något med varje objekt i röret. $_ är objektet just nu.',
    exempel: ['ls | ForEach-Object { $_.Name }', 'ls | % { $_.Name.ToUpper() }', 'ls | % Name'],
    kor: function (v, p, inn, c, cmd) {
      var ut = [];
      var prop = p.MemberName !== undefined ? text(p.MemberName) : (p.Process !== undefined && !p.Process.block ? text(p.Process) : null);
      if (prop !== null) { inn.forEach(function (o) { var x = egenskap(o, prop); if (x !== null) ut.push(x); }); return ut; }
      if (!p.Process) { fel(c, cmd, "Cannot bind argument to parameter 'Process' because it is null.", 'ForEach-Object behöver ett block: ForEach-Object { $_.Name }'); return []; }
      // "Write-Host $_" och "Write-Output $_" i blocket: plocka bort och räkna ut resten.
      var src = p.Process.block.replace(/^\s*(Write-Output|Write-Host|echo)\s+/i, '');
      for (var i = 0; i < inn.length; i++) {
        var r = korBlock(v, c, cmd, src, inn[i]);
        if (!r.ok) return ut;
        if (r.x !== null && r.x !== undefined) ut = ut.concat(Array.isArray(r.x) ? r.x : [r.x]);
      }
      return ut;
    }
  });
  def({
    namn: 'Select-Object', alias: ['select'],
    param: [{ n: 'Property', pos: 0, exempel: 'Name,Length' }, { n: 'First', typ: 'System.Int32', exempel: '5' }, { n: 'Last', typ: 'System.Int32', exempel: '5' },
      { n: 'Skip', typ: 'System.Int32', exempel: '2' }, { n: 'ExpandProperty', exempel: 'Name' }, { n: 'Unique', sw: true }],
    hjalp: 'Väljer ut egenskaper (Name,Length) eller några objekt (-First 5).',
    exempel: ['ls | Select-Object Name,Length', 'ls | Select-Object -First 3', 'ls | select -ExpandProperty Name'],
    kor: function (v, p, inn, c, cmd) {
      var ut = inn.slice();
      if (p.Skip !== undefined) ut = ut.slice(tillTal(p.Skip));
      if (p.First !== undefined) ut = ut.slice(0, tillTal(p.First));
      if (p.Last !== undefined) ut = ut.slice(Math.max(0, ut.length - tillTal(p.Last)));
      if (p.ExpandProperty !== undefined) {
        var e = text(p.ExpandProperty);
        ut = ut.map(function (o) { return egenskap(o, e); }).filter(function (x) { return x !== null; });
      } else if (p.Property !== undefined) {
        var props = lista(p.Property);
        ut = ut.map(function (o) {
          var kol = props.indexOf('*') >= 0 ? egenskaper(o) : props;
          var egen = {}, ordning = [];
          kol.forEach(function (k) {
            var riktig = egenskaper(o).filter(function (x) { return x.toLowerCase() === k.toLowerCase(); })[0] || k;
            egen[riktig] = egenskap(o, k); ordning.push(riktig);
          });
          return obj(egen, ordning);
        });
      }
      if (p.Unique) { var sett = {}; ut = ut.filter(function (o) { var t = text(o); if (sett[t]) return false; sett[t] = true; return true; }); }
      return ut;
    }
  });
  def({
    namn: 'Sort-Object', alias: ['sort'],
    param: [{ n: 'Property', pos: 0, exempel: 'Length' }, { n: 'Descending', sw: true }, { n: 'Unique', sw: true }],
    hjalp: 'Sorterar objekten. Sort-Object Length -Descending = störst först.',
    exempel: ['ls | Sort-Object Length -Descending', 'Get-Content namn.txt | Sort-Object'],
    kor: function (v, p, inn, c, cmd) {
      var props = lista(p.Property);
      function nyckel(o) {
        if (!props.length) return o && o._t === 'item' ? o.namn : (typeof o === 'number' ? o : text(o));
        return egenskap(o, props[0]);
      }
      var ut = inn.map(function (o, i) { return { o: o, k: nyckel(o), i: i }; });
      ut.sort(function (a, b) {
        var x = a.k, y = b.k, r;
        if (typeof x === 'number' && typeof y === 'number') r = x - y;
        else if (x === null || x === undefined) r = -1;
        else if (y === null || y === undefined) r = 1;
        else { var sx = text(x).toLowerCase(), sy = text(y).toLowerCase(); r = sx < sy ? -1 : sx > sy ? 1 : 0; }
        if (r === 0) r = a.i - b.i;
        return p.Descending ? -r : r;
      });
      ut = ut.map(function (x) { return x.o; });
      if (p.Unique) { var sett = {}; ut = ut.filter(function (o) { var t = text(o).toLowerCase(); if (sett[t]) return false; sett[t] = true; return true; }); }
      return ut;
    }
  });
  def({
    namn: 'Measure-Object', alias: ['measure'],
    param: [{ n: 'Property', pos: 0, exempel: 'Length' }, { n: 'Sum', sw: true }, { n: 'Average', sw: true }, { n: 'Maximum', sw: true }, { n: 'Minimum', sw: true },
      { n: 'Line', sw: true }, { n: 'Word', sw: true }, { n: 'Character', sw: true }],
    hjalp: 'Räknar. Antal objekt (Count), eller rader (-Line), eller summan av en egenskap (-Sum).',
    exempel: ['ls | Measure-Object', 'Get-Content fil.txt | Measure-Object -Line', 'ls | Measure-Object Length -Sum'],
    kor: function (v, p, inn, c, cmd) {
      if (p.Line || p.Word || p.Character) {
        var egen = {}, ordning = [];
        var texter = inn.map(text);
        if (p.Line) { egen.Lines = texter.length; ordning.push('Lines'); }
        if (p.Word) { egen.Words = texter.join(' ').split(/\s+/).filter(Boolean).length; ordning.push('Words'); }
        if (p.Character) { egen.Characters = texter.join('').length; ordning.push('Characters'); }
        egen.Property = null; ordning.push('Property');
        return [obj(egen, ordning, 'TextMeasureInfo')];
      }
      var prop = p.Property !== undefined ? text(p.Property) : null;
      var tal = prop ? inn.map(function (o) { return egenskap(o, prop); }).filter(function (x) { return typeof x === 'number'; }) : inn.filter(function (x) { return typeof x === 'number'; });
      var summa = tal.reduce(function (a, b) { return a + b; }, 0);
      var e2 = {
        Count: prop ? tal.length : inn.length,
        Average: p.Average && tal.length ? summa / tal.length : null,
        Sum: p.Sum ? summa : null,
        Maximum: p.Maximum && tal.length ? Math.max.apply(null, tal) : null,
        Minimum: p.Minimum && tal.length ? Math.min.apply(null, tal) : null,
        Property: prop
      };
      return [obj(e2, ['Count', 'Average', 'Sum', 'Maximum', 'Minimum', 'Property'], 'GenericMeasureInfo')];
    }
  });
  def({
    namn: 'Format-List', alias: ['fl'], param: [{ n: 'Property', pos: 0 }],
    hjalp: 'Visar objekten som en lista, en egenskap per rad. Bra för att se allt ett objekt har.',
    exempel: ['Get-Item README.md | Format-List', 'ls | fl Name,Length'],
    kor: function (v, p, inn) {
      var o = inn;
      if (p.Property !== undefined && lista(p.Property).indexOf('*') < 0) o = CMD['select-object'].kor(v, { Property: p.Property }, inn);
      return [{ _t: 'format', lage: 'lista', objekt: o }];
    }
  });
  def({
    namn: 'Format-Table', alias: ['ft'], param: [{ n: 'Property', pos: 0 }],
    hjalp: 'Visar objekten som en tabell.',
    exempel: ['ls | Format-Table Name,Length'],
    kor: function (v, p, inn) { return [{ _t: 'format', lage: 'tabell', objekt: inn, kolumner: p.Property !== undefined ? lista(p.Property) : null }]; }
  });
  def({
    namn: 'Get-Item', alias: ['gi'], param: [{ n: 'Path', pos: 0 }, { n: 'Force', sw: true }],
    hjalp: 'Hämtar en fil eller mapp som objekt (utan att lista det som finns i den).',
    exempel: ['Get-Item README.md', 'Get-Item . | Format-List'],
    kor: function (v, p, inn, c, cmd) { return sokvagar(v, c, cmd, p.Path === undefined ? '.' : p.Path).map(function (h) { return item(v, h.seg, h.nod); }); }
  });

  // ---------- Skriva ut ----------
  def({
    namn: 'Write-Output', alias: ['echo', 'write'], param: [{ n: 'InputObject', pos: 0, resten: true }],
    hjalp: 'Skickar text (eller objekt) vidare i röret. Längst bak hamnar det på skärmen.',
    exempel: ['Write-Output "Hej"', 'echo Hej'],
    kor: function (v, p) { return p.InputObject === undefined ? [] : [].concat(p.InputObject); }
  });
  def({
    namn: 'Write-Host', alias: [], param: [{ n: 'Object', pos: 0, resten: true }, { n: 'ForegroundColor', exempel: 'Green' }, { n: 'NoNewline', sw: true }],
    hjalp: 'Skriver text direkt på skärmen (den går inte vidare i röret).',
    exempel: ['Write-Host "Klart!" -ForegroundColor Green'],
    kor: function (v, p, inn, c) {
      var t = p.Object === undefined ? '' : [].concat(p.Object).map(text).join(' ');
      var farger = { red: 'rod', green: 'gron', yellow: 'gul', blue: 'bla', magenta: 'lila', cyan: 'cyan' };
      var f = p.ForegroundColor !== undefined ? farger[text(p.ForegroundColor).toLowerCase()] : null;
      if (f) t = D.farg(f, t);
      if (p.NoNewline) c.skriv(t); else c.ut(t);
      return [];
    }
  });

  // ---------- Hjälp och information ----------
  function syntax(cmd) {
    return cmd.namn + ' ' + cmd.param.map(function (x) {
      var s = '-' + x.n + (x.sw ? '' : ' <' + (x.typ ? x.typ.replace('System.', '').toLowerCase() : 'string') + '>');
      if (x.pos !== undefined && !x.sw) s = '[-' + x.n + '] <' + (x.typ ? x.typ.replace('System.', '').toLowerCase() : 'string') + '>';
      return '[' + s + ']';
    }).join(' ');
  }
  def({
    namn: 'Get-Help', alias: ['help', 'man'], param: [{ n: 'Name', pos: 0, exempel: 'Get-ChildItem' }, { n: 'Examples', sw: true }],
    hjalp: 'Visar hjälp om ett kommando. Get-Help Get-ChildItem',
    exempel: ['Get-Help Copy-Item', 'help ls'],
    kor: function (v, p, inn, c, cmd) {
      if (p.Name === undefined) {
        var ut = ['', 'TOPIC', '    Dojons PowerShell-hjälp', '', 'Skriv Get-Help <kommando> för att läsa om ett kommando.', '', 'Kommandon som finns i dojon:', ''];
        Object.keys(CMD).sort().forEach(function (k) { ut.push('    ' + (CMD[k].namn + '                    ').slice(0, 18) + ' ' + CMD[k].hjalp); });
        ut.push('    ' + ('git' + '                    ').slice(0, 18) + ' Versionshantering. Skriv git help.');
        ut.push('');
        return ut;
      }
      var namn = text(p.Name);
      if (namn.toLowerCase() === 'git') return ['', 'git är ett eget program, inte en cmdlet. Skriv git help.', ''];
      var x = P.hitta(namn);
      if (!x) { fel(c, cmd, "Get-Help could not find " + namn + " in a help file in this session.", tipsFor(namn) || 'Det kommandot finns inte i dojon. Skriv Get-Help för en lista.'); return []; }
      var rader = ['', 'NAME', '    ' + x.namn, '', 'SYNOPSIS (på svenska)', '    ' + x.hjalp, '', 'SYNTAX', '    ' + syntax(x), ''];
      if (x.alias && x.alias.length) rader.push('ALIASES', '    ' + x.alias.join(', '), '');
      if (x.exempel) { rader.push('EXAMPLES'); x.exempel.forEach(function (e) { rader.push('    PS> ' + e); }); rader.push(''); }
      return rader;
    }
  });
  def({
    namn: 'Get-Command', alias: ['gcm'], param: [{ n: 'Name', pos: 0 }],
    hjalp: 'Visar vilka kommandon som finns, och var ett program ligger. Get-Command git',
    exempel: ['Get-Command git', 'Get-Command *-Item'],
    kor: function (v, p, inn, c, cmd) {
      var monster = p.Name !== undefined ? text(p.Name) : '*';
      var re = vildkort(monster, false);
      var ut = [];
      if (re.test('git') || re.test('git.exe')) ut.push(obj({ CommandType: 'Application', Name: 'git.exe', Version: '2.47.0.1', Source: 'C:\\Program Files\\Git\\cmd\\git.exe' }, ['CommandType', 'Name', 'Version', 'Source']));
      Object.keys(ALIAS).sort().forEach(function (a) { if (re.test(a) && !FS.harGlob(monster)) ut.push(obj({ CommandType: 'Alias', Name: a + ' -> ' + CMD[ALIAS[a]].namn, Version: '', Source: '' }, ['CommandType', 'Name', 'Version', 'Source'])); });
      Object.keys(CMD).sort().forEach(function (k) { if (re.test(CMD[k].namn)) ut.push(obj({ CommandType: k === 'mkdir' ? 'Function' : 'Cmdlet', Name: CMD[k].namn, Version: '7.0.0.0', Source: 'Microsoft.PowerShell.Management' }, ['CommandType', 'Name', 'Version', 'Source'])); });
      if (!ut.length) fel(c, cmd, "The term '" + monster + "' is not recognized as a name of a cmdlet, function, script file, or executable program.");
      return ut;
    }
  });
  def({
    namn: 'Get-Alias', alias: ['gal'], param: [{ n: 'Name', pos: 0 }],
    hjalp: 'Visar förkortningarna (alias), t.ex. att ls betyder Get-ChildItem.',
    exempel: ['Get-Alias ls', 'Get-Alias'],
    kor: function (v, p) {
      var re = p.Name !== undefined ? vildkort(text(p.Name), false) : null;
      return Object.keys(ALIAS).sort().filter(function (a) { return !re || re.test(a); })
        .map(function (a) { return obj({ CommandType: 'Alias', Name: a + ' -> ' + CMD[ALIAS[a]].namn }, ['CommandType', 'Name']); });
    }
  });
  def({
    namn: 'Get-History', alias: ['history', 'h', 'ghy'], param: [],
    hjalp: 'Visar de kommandon du skrivit. Pil upp tar fram dem igen.',
    kor: function (v) { return v.historik.map(function (r, i) { return obj({ Id: i + 1, CommandLine: r }, ['Id', 'CommandLine']); }); }
  });
  def({
    namn: 'Clear-Host', alias: ['cls', 'clear'], param: [],
    hjalp: 'Tömmer skärmen.',
    kor: function (v, p, inn, c) { c.effekt({ typ: 'rensa' }); return []; }
  });
  def({
    namn: 'Get-Date', alias: [], param: [],
    hjalp: 'Visar datum och tid.',
    kor: function (v) {
      var d = new Date(v.klocka + 3600000);
      var dagar = ['söndag', 'måndag', 'tisdag', 'onsdag', 'torsdag', 'fredag', 'lördag'];
      var man = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'];
      function t(n) { return (n < 10 ? '0' : '') + n; }
      return ['', dagar[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + man[d.getUTCMonth()] + ' ' + d.getUTCFullYear() + ' ' + t(d.getUTCHours()) + ':' + t(d.getUTCMinutes()) + ':' + t(d.getUTCSeconds()), ''];
    }
  });

  // ---------- Program (inte cmdlets) ----------
  var PROGRAM = {
    whoami: function (v, arg, c) { c.ut(v.dator.toLowerCase() + '\\' + v.anvandare); },
    hostname: function (v, arg, c) { c.ut(v.dator); },
    exit: function (v, arg, c) { c.tips('På riktigt stänger exit fönstret. Här i dojon stannar det kvar.'); },
    'cd..': function (v, arg, c) { var h = FS.hamta(v, v.cwd.slice(0, Math.max(1, v.cwd.length - 1))); v.forraCwd = v.cwd.slice(); v.cwd = h.seg; },
    'cd\\': function (v, arg, c) { v.forraCwd = v.cwd.slice(); v.cwd = [v.cwd[0]]; }
  };
  function oppnaRedigerare(program) {
    return function (v, arg, c) {
      var fil = arg.filter(function (a) { return a[0] !== '-'; })[0];
      if (!fil) return c.tips('Skriv vilken fil som ska öppnas: ' + program + ' fil.txt');
      var seg = FS.tolka(v, fil);
      var h = FS.hamta(v, seg);
      if (h && h.nod.typ === 'mapp') return c.tips('På riktigt öppnar ' + program + ' . hela mappen. I dojon öppnar du en fil i taget: ' + program + ' fil.txt');
      var foralder = FS.hamta(v, seg.slice(0, -1));
      if (!foralder || foralder.nod.typ !== 'mapp') return c.fel(program + ': The system cannot find the path specified.', 'Mappen finns inte. Skapa den först med mkdir.');
      c.effekt({ typ: 'redigera', seg: h ? h.seg : seg, program: program });
    };
  }
  PROGRAM.notepad = oppnaRedigerare('notepad');
  PROGRAM['notepad.exe'] = PROGRAM.notepad;
  PROGRAM.code = oppnaRedigerare('code');
  P.program = PROGRAM;

  // ---------- Okänt kommando ----------
  var FRAN_BASH = {
    touch: 'New-Item fil.txt', grep: 'Select-String ord fil.txt', unzip: 'Expand-Archive -Path fil.zip -DestinationPath . -Force',
    head: 'Get-Content fil.txt -TotalCount 5', tail: 'Get-Content fil.txt -Tail 5', wc: 'Get-Content fil.txt | Measure-Object -Line',
    find: 'Get-ChildItem -Recurse -Filter *.txt', nano: 'notepad fil.txt', vim: 'notepad fil.txt', vi: 'notepad fil.txt', which: 'Get-Command git',
    sudo: 'Starta PowerShell som administratör (högerklicka, Kör som administratör)', ll: 'ls -Force', 'ls -la': 'ls -Force', zip: 'Compress-Archive',
    tree: 'Get-ChildItem -Recurse', less: 'Get-Content fil.txt', more: 'Get-Content fil.txt', export: '$env:NAMN = "värde"', uniq: 'Sort-Object -Unique',
    apt: 'winget install', 'apt-get': 'winget install', nautilus: 'explorer .', xdg: 'explorer .', ifconfig: 'ipconfig', gedit: 'notepad fil.txt', date: 'Get-Date'
  };
  function tipsFor(namn) {
    var l = namn.toLowerCase();
    if (har(FRAN_BASH, l)) return 'Det där är ' + (l === 'sudo' ? 'Linux' : 'ett bash-kommando') + '. I PowerShell: ' + FRAN_BASH[l];
    if (l === 'python' || l === 'python3' || l === 'pip' || l === 'py') return 'Python finns på din riktiga dator men inte i dojon. Här övar vi terminal och git.';
    if (['ping', 'ipconfig', 'tracert', 'nslookup', 'netstat'].indexOf(l) >= 0) return 'Nätverkskommandon finns inte i dojon. Dem övar du i Hemnätskollen och Nätverkslabbet.';
    if (l === 'explorer' || l === 'explorer.exe' || l === 'start' || l === 'ii') return 'explorer . öppnar mappen i Utforskaren på riktigt. Dojon har ingen Utforskare, men panelen till höger visar filerna.';
    var forslag = D.narmast(l, Object.keys(CMD).concat(Object.keys(ALIAS), ['git']).filter(function (k) { return k.length >= 3; }));
    if (forslag) { var x = P.hitta(forslag); return 'Stavfel? Menade du ' + (x ? x.namn : forslag) + '?'; }
    return null;
  }
  P.tipsFor = tipsFor;

  function okant(v, namn, c) {
    c.fel(namn + ": The term '" + namn + "' is not recognized as a name of a cmdlet, function, script file, or executable program.\nCheck the spelling of the name, or if a path was included, verify that the path is correct and try again.",
      tipsFor(namn) || 'Det finns inget kommando som heter ' + namn + '. Skriv Get-Help för att se vilka som finns i dojon.');
  }

  // ============================================================
  //   KÖRA ETT RÖR
  // ============================================================

  // Är första ordet ett värde i stället för ett kommando? ("hej" > fil.txt)
  function arUttryck(t) {
    if (!t) return false;
    if (t.typ === 'block') return false;
    if (t.citerad || t.variabel) return true;
    return t.typ === 'ord' && /^-?\d+(\.\d+)?(kb|mb|gb)?$/i.test(t.text);
  }

  /* Kör ett steg i röret. inn = objekt från förra steget.
     Svar: lista med objekt ut (eller null om steget redan skrev ut allt). */
  function korSteg(v, steg, inn, c, res, sist) {
    var ord = steg.ord;
    if (!ord.length) return [];
    var forsta = ord[0];

    if (arUttryck(forsta)) {
      var varden = [varde(forsta)];
      for (var i = 1; i < ord.length; i++) {
        if (ord[i].typ === 'komma' && ord[i + 1]) { varden.push(varde(ord[i + 1])); i++; continue; }
        c.fel("ParserError: Unexpected token '" + ord[i].text + "' in expression or statement.", 'Efter ett värde förväntas | eller > . Ville du köra ett kommando? Då ska kommandot stå först.');
        return [];
      }
      return varden;
    }
    if (forsta.typ === 'block') return [forsta.text];

    var namn = forsta.text;
    res.info.kommandon.push(namn);

    // Okänd variabel, t.ex. $x = 5
    if (/^\$/.test(namn)) {
      if (ord[1] && ord[1].text === '=') { c.fel("dojon: variabler stöds inte här.", 'I dojon finns inga egna variabler. Skriv värdet direkt i kommandot i stället.'); return []; }
      return [];
    }

    // D: byter enhet
    if (/^[A-Za-z]:\\?$/.test(namn) && ord.length === 1) {
      var enhet = namn.slice(0, 1).toUpperCase() + ':';
      if (!FS.finns(v, [enhet])) { c.fel("Set-Location: Cannot find drive. A drive with the name '" + namn.slice(0, 1) + "' does not exist.", 'Den här datorn har bara C: och D:.'); return []; }
      v.forraCwd = v.cwd.slice(); v.cwd = [enhet];
      return [];
    }

    // git är ett eget program
    if (namn.toLowerCase() === 'git' || namn.toLowerCase() === 'git.exe') {
      var arg = ord.slice(1).map(function (t) { return t.typ === 'block' ? '{' + t.text + '}' : t.text; });
      res.info.git.push(arg);
      D.git.kor(v, arg, c);
      return null;
    }

    var l = namn.toLowerCase();
    if (har(PROGRAM, l)) { PROGRAM[l](v, ord.slice(1).map(function (t) { return t.text; }), c); return null; }

    var cmd = P.hitta(namn);
    if (!cmd) {
      // Bash-vana: "ls -la" ger ett eget tips
      okant(v, namn, c);
      return [];
    }

    var tokens = ord.slice(1);
    // Where-Object Name -like "*.md"  (den enkla formen utan block)
    if (cmd.namn === 'Where-Object' && tokens.length >= 2 && tokens[0].typ === 'ord' && !arParameter(tokens[0]) && arParameter(tokens[1])) {
      var op = tokens[1].text.toLowerCase();
      var vardetText = tokens[2] ? tokens[2].text : '';
      var b = '$_.' + tokens[0].text + ' ' + op + (tokens[2] ? " '" + String(vardetText).replace(/'/g, "''") + "'" : '');
      if (tokens[2] && !tokens[2].citerad && /^-?\d+(\.\d+)?(kb|mb|gb)?$/i.test(vardetText)) b = '$_.' + tokens[0].text + ' ' + op + ' ' + vardetText;
      if (!tokens[2]) b = '$_.' + tokens[0].text;
      tokens = [{ typ: 'block', text: b }];
    }

    var bunden = P.binda(cmd, tokens);
    if (bunden.fel) { c.fel(cmd.namn + ': ' + bunden.fel, bunden.tips); return []; }
    if (bunden.p.Path !== undefined && cmd.param.some(function (x) { return x.n === 'Path'; })) {
      var vagar = lista(bunden.p.Path);
      if (vagar.some(function (x) { return /^\/(home|usr|etc|tmp|var)\b/.test(x); })) c.tips('Obs: det där ser ut som en Linux-sökväg. I Windows ser sökvägar ut som D:\\claude-ovningar.');
    }
    try {
      return cmd.kor(v, bunden.p, inn || [], c, cmd) || [];
    } catch (e) {
      if (e && e.fel) { c.fel(cmd.namn + ': ' + e.fel, e.tips); return []; }
      throw e;
    }
  }

  /* Kör ett helt rör: kommando | kommando | kommando
     Objekt går från steg till steg. Allra sist blir de text. */
  P.korRor = function (v, ror, res) {
    var strom = [];
    var kod = 0;
    for (var i = 0; i < ror.length; i++) {
      var steg = ror[i];
      var sist = i === ror.length - 1;
      var utOm = steg.omdir.filter(function (o) { return o.op === '>' || o.op === '>>'; }).pop();
      var syns = sist && !utOm;
      var c = D.nyCtx(v, syns, null);
      var ut = korSteg(v, steg, i === 0 ? null : strom, c, res, sist);
      if (c.kod) kod = c.kod;

      if (ut === null) {
        // Programmet (t.ex. git) skrev text. Varje rad blir en text i röret.
        if (syns) { D.samlaUt(c, res, true); strom = []; }
        else { D.samlaUt(c, res, false); strom = radlista(D.utanFarg(c.buf)); }
      } else {
        D.samlaUt(c, res, true);   // Write-Host och frågor skrivs direkt
        strom = ut;
      }

      if (utOm) {
        var text2 = P.formatera(v, strom).join('\n');
        if (strom.length) text2 += '\n';
        if (!D.omdirigera(v, utOm, D.utanFarg(text2), res)) kod = 1;
        strom = [];
      }
      if (kod && !sist && c.felRader.length && !strom.length) break;
    }
    if (strom.length) {
      var rader = P.formatera(v, strom);
      if (rader.length) res.rader.push({ typ: 'ut', text: rader.join('\n') });
    }
    return kod;
  };
})(typeof window !== 'undefined' ? window : globalThis);
