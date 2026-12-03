/* ============================================================
   diff.js  -  Jämför texter rad för rad
   ------------------------------------------------------------
   Används av git diff (visa vad som ändrats) och git merge
   (slå ihop två versioner av samma fil).

   Grundidén heter LCS, "longest common subsequence": hitta den
   längsta följden av rader som finns i båda texterna. Allt som
   inte är med i den följden är antingen borttaget eller tillagt.
   ============================================================ */
(function (rot) {
  'use strict';
  var D = rot.DOJO = rot.DOJO || {};
  var DF = D.diff = {};

  // Delar text i rader. Ett radslut sist ger inte en extra tom rad.
  DF.rader = function (text) {
    if (text === '' || text == null) return [];
    var r = text.split('\n');
    if (r[r.length - 1] === '') r.pop();
    return r;
  };

  /* Räknar ut skillnaden mellan två listor med rader.
     Svar: lista med { t: ' ' | '-' | '+', rad, ai, bi }
       ' ' = raden finns i båda
       '-' = raden finns bara i a (borttagen)
       '+' = raden finns bara i b (tillagd) */
  DF.ops = function (a, b) {
    var n = a.length, m = b.length;
    // tabell[i][j] = längsta gemensamma följden av a[i..] och b[j..]
    var tabell = [];
    var i, j;
    for (i = 0; i <= n; i++) {
      tabell.push(new Array(m + 1).fill(0));
    }
    for (i = n - 1; i >= 0; i--) {
      for (j = m - 1; j >= 0; j--) {
        tabell[i][j] = a[i] === b[j] ? tabell[i + 1][j + 1] + 1 : Math.max(tabell[i + 1][j], tabell[i][j + 1]);
      }
    }
    var ops = [];
    i = 0; j = 0;
    while (i < n && j < m) {
      if (a[i] === b[j]) { ops.push({ t: ' ', rad: a[i], ai: i, bi: j }); i++; j++; }
      else if (tabell[i + 1][j] >= tabell[i][j + 1]) { ops.push({ t: '-', rad: a[i], ai: i, bi: j }); i++; }
      else { ops.push({ t: '+', rad: b[j], ai: i, bi: j }); j++; }
    }
    while (i < n) { ops.push({ t: '-', rad: a[i], ai: i, bi: j }); i++; }
    while (j < m) { ops.push({ t: '+', rad: b[j], ai: i, bi: j }); j++; }
    return ops;
  };

  // Räknar hur många rader som lagts till och tagits bort.
  DF.antal = function (aText, bText) {
    var ops = DF.ops(DF.rader(aText), DF.rader(bText));
    var plus = 0, minus = 0;
    ops.forEach(function (o) { if (o.t === '+') plus++; else if (o.t === '-') minus++; });
    return { plus: plus, minus: minus };
  };

  /* Bygger "hunkar" i samma format som git diff visar:
       @@ -1,3 +1,4 @@
        oförändrad rad
       -borttagen rad
       +tillagd rad
     Varje hunk visar ändringarna plus 3 rader runt omkring. */
  DF.hunkar = function (aText, bText, runtOm) {
    if (runtOm == null) runtOm = 3;
    var ops = DF.ops(DF.rader(aText), DF.rader(bText));
    var hunkar = [];
    var i = 0;
    while (i < ops.length) {
      if (ops[i].t === ' ') { i++; continue; }
      // Hitta var hunken börjar och slutar.
      var start = Math.max(0, i - runtOm);
      var slut = i;
      var k = i;
      while (k < ops.length) {
        if (ops[k].t !== ' ') { slut = k; k++; continue; }
        // Räkna hur många lika rader som kommer nu.
        var lika = 0;
        while (k + lika < ops.length && ops[k + lika].t === ' ') lika++;
        if (k + lika >= ops.length || lika > runtOm * 2) break;
        k += lika;
      }
      var sista = Math.min(ops.length - 1, slut + runtOm);
      var del = ops.slice(start, sista + 1);
      var aAntal = 0, bAntal = 0;
      del.forEach(function (o) { if (o.t !== '+') aAntal++; if (o.t !== '-') bAntal++; });
      var aStart = aAntal === 0 ? del[0].ai : del[0].ai + 1;
      var bStart = bAntal === 0 ? del[0].bi : del[0].bi + 1;
      hunkar.push({
        rubrik: '@@ -' + aStart + (aAntal === 1 ? '' : ',' + aAntal) + ' +' + bStart + (bAntal === 1 ? '' : ',' + bAntal) + ' @@',
        rader: del.map(function (o) { return o.t + o.rad; })
      });
      i = sista + 1;
    }
    return hunkar;
  };

  /* ---------- Trevägs-sammanslagning (diff3) ----------
     Vi har tre versioner av en fil:
       bas   = så såg filen ut innan grenarna gick isär
       vara  = vår version (grenen vi står på)
       deras = den andra grenens version
     Regler för varje bit av filen:
       - Bara vi ändrade      -> ta vår
       - Bara de ändrade      -> ta deras
       - Båda ändrade lika    -> ta den
       - Båda ändrade olika   -> KONFLIKT, skriv ut båda med markörer
     Svar: { text, konflikt: true/false } */
  DF.diff3 = function (basText, varText, derasText, varEtikett, derasEtikett) {
    var bas = DF.rader(basText), vara = DF.rader(varText), deras = DF.rader(derasText);

    // För varje rad i bas: vilken rad motsvarar den hos oss och hos dem? (-1 = ingen)
    function koppla(andra) {
      var karta = new Array(bas.length).fill(-1);
      DF.ops(bas, andra).forEach(function (o) { if (o.t === ' ') karta[o.ai] = o.bi; });
      return karta;
    }
    var tillVar = koppla(vara), tillDeras = koppla(deras);

    var ut = [];
    var konflikt = false;
    var b = 0, o = 0, t = 0;   // var vi är i bas, vår och deras

    function lika(x, y) { return x.length === y.length && x.every(function (r, i) { return r === y[i]; }); }

    function bit(basDel, varDel, derasDel) {
      if (lika(varDel, derasDel)) { ut = ut.concat(varDel); return; }
      if (lika(varDel, basDel)) { ut = ut.concat(derasDel); return; }
      if (lika(derasDel, basDel)) { ut = ut.concat(varDel); return; }
      konflikt = true;
      ut.push('<<<<<<< ' + varEtikett);
      ut = ut.concat(varDel);
      ut.push('=======');
      ut = ut.concat(derasDel);
      ut.push('>>>>>>> ' + derasEtikett);
    }

    while (b < bas.length) {
      // Leta upp nästa "ankare": en basrad som finns orörd i båda versionerna.
      var ankare = -1;
      for (var k = b; k < bas.length; k++) {
        if (tillVar[k] >= o && tillDeras[k] >= t) { ankare = k; break; }
      }
      if (ankare < 0) break;
      bit(bas.slice(b, ankare), vara.slice(o, tillVar[ankare]), deras.slice(t, tillDeras[ankare]));
      ut.push(bas[ankare]);
      b = ankare + 1; o = tillVar[ankare] + 1; t = tillDeras[ankare] + 1;
    }
    bit(bas.slice(b), vara.slice(o), deras.slice(t));

    return { text: ut.length ? ut.join('\n') + '\n' : '', konflikt: konflikt };
  };
})(typeof window !== 'undefined' ? window : globalThis);
