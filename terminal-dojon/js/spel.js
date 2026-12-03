/* ============================================================
   spel.js  -  Framsteg, bälten och inställningar
   ------------------------------------------------------------
   Allt sparas i webbläsarens localStorage (bara på den här
   datorn och i den här webbläsaren). För att flytta framstegen
   till den andra datorn: Exportera och Importera under
   Inställningar.
   ============================================================ */
(function (rot) {
  'use strict';
  var D = rot.DOJO = rot.DOJO || {};
  var S = D.spel = {};

  var NYCKEL = 'terminal-dojon-v1';

  function tomt() {
    return {
      klara: {},            // uppdrags-id -> { tid, ledtradar, dator }
      tema: null,           // 'papper' | 'natt' | 'bambu' (null = följ datorns inställning)
      tips: true,           // visa Mäster Uvs svenska förklaringar under felen
      dator: 'powershell',  // vilken dator git-uppdragen körs på
      aktivt: null          // pågående uppdrag: { id, skal, steg, v, ledtradar }
    };
  }

  S.data = tomt();

  S.ladda = function () {
    try {
      var t = rot.localStorage && rot.localStorage.getItem(NYCKEL);
      if (t) {
        var d = JSON.parse(t);
        S.data = Object.assign(tomt(), d);
      }
    } catch (e) { S.data = tomt(); }
    return S.data;
  };

  S.spara = function () {
    try { rot.localStorage.setItem(NYCKEL, JSON.stringify(S.data)); }
    catch (e) { /* Privat läge eller fullt: då sparas inget, men dojon fungerar ändå. */ }
  };

  // ---------- Bälten ----------
  // Hur många uppdrag behövs för varje bälte? Svart kräver dessutom slutprovet.
  var GRANSER = [0, 3, 6, 10, 14, 18, 21];

  S.antalKlara = function () { return Object.keys(S.data.klara).length; };

  S.balte = function () {
    var n = S.antalKlara();
    var niva = 0;
    for (var i = 0; i < GRANSER.length; i++) if (n >= GRANSER[i]) niva = i;
    if (niva === 6 && !S.data.klara.g10) niva = 5;
    return niva;
  };

  // Hur långt till nästa bälte? { nasta, kvar } eller null om svart.
  S.nastaBalte = function () {
    var b = S.balte();
    if (b >= 6) return null;
    var kvar = Math.max(0, GRANSER[b + 1] - S.antalKlara());
    return { nasta: b + 1, kvar: kvar, slutprov: b + 1 === 6 && kvar === 0 && !S.data.klara.g10 };
  };

  S.markeraKlar = function (id, ledtradar, dator) {
    var forra = S.balte();
    var nytt = !S.data.klara[id];
    var gammal = S.data.klara[id];
    // Behåll det bästa resultatet (minst antal ledtrådar).
    if (!gammal || ledtradar < gammal.ledtradar) S.data.klara[id] = { tid: Date.now(), ledtradar: ledtradar, dator: dator };
    S.data.aktivt = null;
    S.spara();
    return { nytt: nytt, nyttBalte: S.balte() > forra ? S.balte() : null };
  };

  // ---------- Export och import ----------
  S.exportera = function () {
    var d = { klara: S.data.klara, tema: S.data.tema, tips: S.data.tips, dator: S.data.dator, version: 1 };
    return btoa(unescape(encodeURIComponent(JSON.stringify(d))));
  };
  S.importera = function (text) {
    var d = JSON.parse(decodeURIComponent(escape(atob(String(text).trim()))));
    if (!d || typeof d.klara !== 'object') throw new Error('Koden ser inte ut som en dojo-kod.');
    S.data.klara = d.klara;
    if (d.tema !== undefined) S.data.tema = d.tema;
    if (d.tips !== undefined) S.data.tips = d.tips;
    if (d.dator) S.data.dator = d.dator;
    S.spara();
  };
  S.nollstall = function () { S.data = tomt(); S.spara(); };
})(typeof window !== 'undefined' ? window : globalThis);
