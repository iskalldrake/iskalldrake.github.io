/* ============================================================
   tolk.js  -  Delar upp en kommandorad i bitar
   ------------------------------------------------------------
   När du skriver t.ex.
       git commit -m "Första commit" && git push
   måste terminalen förstå var orden börjar och slutar, vad som
   står inom citattecken och vilka tecken som är "operatorer"
   ( |  >  >>  &&  ; ).

   Bash och PowerShell har olika regler:
     - I bash är \ ett "escape-tecken" (\  betyder "ta nästa
       tecken bokstavligt").
     - I PowerShell är \ ett helt vanligt tecken (det används
       ju i sökvägar som D:\mapp). Där är ` escape-tecknet.

   Resultatet är en lista med "tokens":
     { typ: 'ord',   text: 'commit', citerad: false, glob: false }
     { typ: 'op',    text: '&&' }
     { typ: 'block', text: '$_.Name -like "*.txt"' }   (bara PowerShell)
     { typ: 'komma' }                                   (bara PowerShell)
   ============================================================ */
(function (rot) {
  'use strict';
  var D = rot.DOJO = rot.DOJO || {};
  var T = D.tolk = {};

  // ---------- Variabler ($HOME, $USER ...) ----------

  function bashVariabel(v, namn) {
    if (namn === '?') return String(v.senasteKod || 0);
    if (namn === 'PWD') return D.fs.visa(v, v.cwd);
    if (namn === 'HOME') return D.fs.visa(v, v.hem);
    if (namn === 'USER' || namn === 'LOGNAME') return v.anvandare;
    if (namn === 'HOSTNAME') return v.dator;
    if (namn === 'SHELL') return '/bin/bash';
    return (v.miljo && v.miljo[namn]) || '';
  }

  // Ger värdet eller undefined om variabeln är okänd.
  function psVariabel(v, namn) {
    var litet = namn.toLowerCase();
    if (litet === 'home') return D.fs.visa(v, v.hem);
    if (litet === 'pwd') return D.fs.visa(v, v.cwd);
    if (litet === 'true') return 'True';
    if (litet === 'false') return 'False';
    if (litet === 'null') return '';
    if (litet.indexOf('env:') === 0) {
      var n = litet.slice(4);
      if (n === 'username') return v.anvandare;
      if (n === 'userprofile') return D.fs.visa(v, v.hem);
      if (n === 'computername') return v.dator;
      if (n === 'homedrive') return v.hem[0];
      if (n === 'os') return 'Windows_NT';
      return '';
    }
    return undefined;
  }

  T.psVariabel = psVariabel;

  // ---------- Bash ----------

  T.bash = function (v, rad) {
    var tokens = [];
    var ord = null;
    var i = 0, n = rad.length;

    function start() { if (!ord) ord = { typ: 'ord', text: '', citerad: false, glob: false }; }
    function slut() { if (ord) { tokens.push(ord); ord = null; } }

    // Läser en variabel som börjar på plats i (där $ står).
    function variabel() {
      var m;
      var rest = rad.slice(i + 1);
      if (rest[0] === '?') { i += 2; return bashVariabel(v, '?'); }
      if ((m = /^\{([A-Za-z_][A-Za-z0-9_]*)\}/.exec(rest))) { i += 1 + m[0].length; return bashVariabel(v, m[1]); }
      if ((m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest))) { i += 1 + m[0].length; return bashVariabel(v, m[0]); }
      i += 1;
      return '$';
    }

    while (i < n) {
      var c = rad[i];

      if (c === ' ' || c === '\t') { slut(); i++; continue; }

      // # i början av ett ord = kommentar, resten av raden struntar vi i.
      if (c === '#' && !ord) break;

      if (c === "'") {
        var j = rad.indexOf("'", i + 1);
        if (j < 0) return { fel: 'citat' };
        start(); ord.citerad = true;
        ord.text += rad.slice(i + 1, j);
        i = j + 1;
        continue;
      }

      if (c === '"') {
        start(); ord.citerad = true;
        i++;
        var stangd = false;
        while (i < n) {
          if (rad[i] === '"') { stangd = true; i++; break; }
          if (rad[i] === '\\' && i + 1 < n && '"\\$`'.indexOf(rad[i + 1]) >= 0) { ord.text += rad[i + 1]; i += 2; continue; }
          if (rad[i] === '$') { ord.text += variabel(); continue; }
          ord.text += rad[i++];
        }
        if (!stangd) return { fel: 'citat' };
        continue;
      }

      if (c === '\\') {
        if (i + 1 < n) { start(); ord.text += rad[i + 1]; ord.citerad = true; i += 2; }
        else i++;
        continue;
      }

      if (c === '$') { start(); ord.text += variabel(); continue; }

      // Operatorer
      var tva = rad.substr(i, 2);
      if (tva === '&&' || tva === '||' || tva === '>>') {
        slut(); tokens.push({ typ: 'op', text: tva }); i += 2; continue;
      }
      if (c === '>') {
        // "2>" skickar felmeddelanden till en fil.
        if (ord && ord.text === '2' && !ord.citerad) { ord = null; tokens.push({ typ: 'op', text: '2>' }); }
        else { slut(); tokens.push({ typ: 'op', text: '>' }); }
        i++; continue;
      }
      if (c === '|' || c === ';' || c === '<' || c === '&') {
        slut(); tokens.push({ typ: 'op', text: c }); i++; continue;
      }

      // ~ först i ett ord betyder hemmappen.
      if (c === '~' && !ord && (i + 1 >= n || ' \t/;|&>'.indexOf(rad[i + 1]) >= 0)) {
        start(); ord.text += D.fs.visa(v, v.hem); i++; continue;
      }

      if (c === '*' || c === '?') { start(); ord.glob = true; ord.text += c; i++; continue; }

      start(); ord.text += c; i++;
    }
    slut();
    return { tokens: tokens };
  };

  // ---------- PowerShell ----------

  T.powershell = function (v, rad) {
    var tokens = [];
    var ord = null;
    var i = 0, n = rad.length;

    function start() { if (!ord) ord = { typ: 'ord', text: '', citerad: false, glob: false, variabel: false }; }
    function slut() { if (ord) { tokens.push(ord); ord = null; } }

    // Läser en variabel på plats i. Okända variabler (t.ex. $_) lämnas som de är.
    function variabel() {
      var rest = rad.slice(i + 1);
      var m = /^(env:[A-Za-z_][A-Za-z0-9_]*|[A-Za-z_][A-Za-z0-9_]*)/.exec(rest);
      if (!m) { i += 1; return { text: '$', kand: false }; }
      var varde = psVariabel(v, m[1]);
      if (varde === undefined) { i += 1 + m[0].length; return { text: '$' + m[0], kand: false }; }
      i += 1 + m[0].length;
      return { text: varde, kand: true };
    }

    var escapes = { n: '\n', t: '\t', '0': '' };

    while (i < n) {
      var c = rad[i];

      if (c === ' ' || c === '\t') { slut(); i++; continue; }
      if (c === '#' && !ord) break;

      if (c === "'") {
        start(); ord.citerad = true; i++;
        var stangd1 = false;
        while (i < n) {
          if (rad[i] === "'") {
            if (rad[i + 1] === "'") { ord.text += "'"; i += 2; continue; }   // '' = ett '
            stangd1 = true; i++; break;
          }
          ord.text += rad[i++];
        }
        if (!stangd1) return { fel: 'citat' };
        continue;
      }

      if (c === '"') {
        start(); ord.citerad = true; i++;
        var stangd2 = false;
        while (i < n) {
          if (rad[i] === '"') {
            if (rad[i + 1] === '"') { ord.text += '"'; i += 2; continue; }
            stangd2 = true; i++; break;
          }
          if (rad[i] === '`' && i + 1 < n) {
            var e = rad[i + 1];
            ord.text += (e in escapes) ? escapes[e] : e;
            i += 2; continue;
          }
          if (rad[i] === '$') { ord.text += variabel().text; continue; }
          ord.text += rad[i++];
        }
        if (!stangd2) return { fel: 'citat' };
        continue;
      }

      if (c === '`') {
        if (i + 1 < n) { start(); ord.text += rad[i + 1]; ord.citerad = true; i += 2; }
        else i++;
        continue;
      }

      // { ... } är ett "skriptblock", t.ex. Where-Object { $_.Length -gt 100 }
      if (c === '{' && !ord) {
        var djup = 1, k = i + 1;
        while (k < n && djup > 0) {
          if (rad[k] === '{') djup++;
          else if (rad[k] === '}') djup--;
          k++;
        }
        if (djup !== 0) return { fel: 'block' };
        tokens.push({ typ: 'block', text: rad.slice(i + 1, k - 1).trim() });
        i = k;
        continue;
      }

      if (c === '$') {
        var r = variabel();
        start(); ord.text += r.text;
        if (r.kand) ord.variabel = true;
        continue;
      }

      if (c === ',') { slut(); tokens.push({ typ: 'komma' }); i++; continue; }

      var tva = rad.substr(i, 2);
      if (tva === '&&' || tva === '||' || tva === '>>') {
        slut(); tokens.push({ typ: 'op', text: tva }); i += 2; continue;
      }
      if (c === '|' || c === ';' || c === '>') {
        slut(); tokens.push({ typ: 'op', text: c }); i++; continue;
      }

      if (c === '*' || c === '?') { start(); ord.glob = true; ord.text += c; i++; continue; }

      start(); ord.text += c; i++;
    }
    slut();
    return { tokens: tokens };
  };

  /* ---------- Bygg en kedja av kommandon ----------
     Av tokens bygger vi:
       kedja = [ { ror: [ steg, steg ... ], efter: '&&' | '||' | ';' | null } ]
       steg  = { ord: [tokens], omdir: [ { op: '>', mal: 'fil.txt' } ] }
     "ror" (rör) är kommandon som hänger ihop med |.
     Utdata från ett steg skickas som indata till nästa.            */
  T.tolka = function (v, rad) {
    var res = (v.skal === 'powershell' ? T.powershell : T.bash)(v, rad);
    if (res.fel) return res;
    var tokens = res.tokens;

    var kedja = [];
    var ror = [];
    var steg = { ord: [], omdir: [] };

    function slutSteg() {
      if (steg.ord.length === 0 && steg.omdir.length === 0) return false;
      ror.push(steg);
      steg = { ord: [], omdir: [] };
      return true;
    }

    for (var i = 0; i < tokens.length; i++) {
      var t = tokens[i];
      if (t.typ !== 'op') { steg.ord.push(t); continue; }

      if (t.text === '|') {
        if (!slutSteg()) return { fel: 'syntax', vid: '|' };
        if (i === tokens.length - 1) return { fel: 'syntax', vid: '|' };
        continue;
      }
      if (t.text === '>' || t.text === '>>' || t.text === '2>') {
        var nasta = tokens[i + 1];
        if (!nasta || nasta.typ !== 'ord') return { fel: 'syntax', vid: t.text };
        steg.omdir.push({ op: t.text, mal: nasta.text });
        i++;
        continue;
      }
      if (t.text === ';' || t.text === '&&' || t.text === '||') {
        if (!slutSteg() && ror.length === 0) {
          if (t.text === ';') continue;
          return { fel: 'syntax', vid: t.text };
        }
        kedja.push({ ror: ror, efter: t.text });
        ror = [];
        continue;
      }
      // < och & stöds inte i dojon.
      return { fel: 'stods-inte', vid: t.text };
    }
    slutSteg();
    if (ror.length) kedja.push({ ror: ror, efter: null });
    else if (kedja.length && kedja[kedja.length - 1].efter !== ';') {
      return { fel: 'syntax', vid: kedja[kedja.length - 1].efter };
    }
    return { kedja: kedja };
  };

  /* Hittar det sista ordet på raden (det man håller på att skriva).
     Används av Tab-kompletteringen.
     Svar: { fore: 'git add ', ord: 'REA', forst: false, ordlista: ['git','add'] } */
  T.sistaOrdet = function (v, rad) {
    var i = rad.length;
    var citat = null;
    // Gå framifrån för att veta om vi är inne i ett citat.
    var start = 0, ordStart = 0;
    var ordlista = [];
    var aktuellt = '';
    for (var p = 0; p < rad.length; p++) {
      var c = rad[p];
      if (citat) {
        if (c === citat) citat = null; else aktuellt += c;
        continue;
      }
      if (c === '"' || c === "'") { citat = c; continue; }
      if (c === ' ' || c === '\t') {
        if (aktuellt !== '') ordlista.push(aktuellt);
        aktuellt = '';
        ordStart = p + 1;
        continue;
      }
      if (c === '|' || c === ';' || (c === '&' && rad[p + 1] === '&')) {
        ordlista = []; aktuellt = '';
        if (c === '&') p++;
        ordStart = p + 1; start = p + 1;
        continue;
      }
      if (v.skal === 'bash' && c === '\\' && p + 1 < rad.length) { aktuellt += rad[p + 1]; p++; continue; }
      aktuellt += c;
    }
    return {
      fore: rad.slice(0, ordStart),
      ord: aktuellt,
      ratt: rad.slice(ordStart, i),
      ordlista: ordlista,
      forst: ordlista.length === 0,
      iCitat: citat
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
