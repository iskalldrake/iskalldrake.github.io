/* ============================================================
   vy-ps.js  –  PowerShell-fönstret på servern DC01
   ============================================================
   Själva tolken finns i powershell.js. Här finns bara skärmen:
   utskriften, raden man skriver på, pil upp/ner för historik
   och Tab som fyller i kommandonamn.
   ============================================================ */
(function (rot) {
  'use strict';
  var AD = rot.AD = rot.AD || {};
  var el = AD.el;
  AD.vyer = AD.vyer || {};

  var PROMPT = 'PS C:\\Users\\Administrator> ';
  var START = [
    { text: 'Windows PowerShell\nCopyright (C) Microsoft Corporation. All rights reserved.\n' },
    { text: 'Du sitter på domänkontrollanten DC01 med modulen ActiveDirectory laddad.\nSkriv help för att se kommandona. Pil upp hämtar förra raden, Tab fyller i kommandonamn.\n', typ: 'svag' }
  ];

  AD.vyer.ps = {
    namn: 'Windows PowerShell (DC01)',
    kort: 'PowerShell',
    ikon: 'ps',
    rita: function (ruta, A) {
      var V = A.ps = A.ps || { rader: START.slice(), historik: [], plats: -1, utkast: '' };
      var skarm = el('div', { class: 'ps-skarm', 'aria-live': 'polite' });
      var inp = el('input', { class: 'ps-in', type: 'text', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'PowerShell-kommando', value: V.utkast });
      var radEl = el('div', { class: 'ps-rad' }, [el('span', { class: 'ps-prompt', text: PROMPT }), inp]);
      var behallare = el('div', { class: 'ps', onclick: function (e) { if (!rot.getSelection || !String(rot.getSelection())) { inp.focus(); } } }, [skarm, radEl]);
      ruta.appendChild(behallare);
      ruta.appendChild(el('div', { class: 'win-status' }, [
        'Exempel: ',
        exempel('Search-ADAccount -LockedOut'), ' · ', exempel('Get-ADUser erik.holm -Properties *'), ' · ', exempel('gpresult /r /s PC-EK02'), ' · ', exempel('help')
      ]));

      function exempel(t) { return el('button', { class: 'ps-exempel', title: 'Skriv in det här', onclick: function () { inp.value = t; V.utkast = t; inp.focus(); } }, [t]); }

      function ritaSkarm() {
        AD.tom(skarm);
        V.rader.forEach(function (r) { skarm.appendChild(el('pre', { class: 'ps-ut' + (r.typ ? ' ' + r.typ : ''), text: r.text })); });
        behallare.scrollTop = behallare.scrollHeight;
      }

      function kor() {
        var rad = inp.value;
        V.rader.push({ text: PROMPT + rad, typ: 'eko' });
        if (rad.trim()) { V.historik.push(rad); }
        V.plats = -1;
        inp.value = ''; V.utkast = '';
        var svar = AD.ps.kor(A.k, rad);
        svar.forEach(function (s) {
          if (s.rensa) { V.rader = []; return; }
          V.rader.push({ text: s.text, typ: s.typ || '' });
        });
        if (V.rader.length > 400) { V.rader = V.rader.slice(-400); }
        // Kommandot kan ha ändrat något i AD: rita om allt (men behåll fokus här)
        A.andrat({ behallFokus: true });
      }

      inp.addEventListener('input', function () { V.utkast = inp.value; });
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); kor(); }
        else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (!V.historik.length) { return; }
          V.plats = V.plats < 0 ? V.historik.length - 1 : Math.max(0, V.plats - 1);
          inp.value = V.historik[V.plats]; V.utkast = inp.value;
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (V.plats < 0) { return; }
          V.plats += 1;
          if (V.plats >= V.historik.length) { V.plats = -1; inp.value = ''; } else { inp.value = V.historik[V.plats]; }
          V.utkast = inp.value;
        } else if (e.key === 'Tab') {
          e.preventDefault();
          inp.value = AD.ps.fyllI(inp.value); V.utkast = inp.value;
        } else if (e.key === 'l' && e.ctrlKey) {
          e.preventDefault(); V.rader = []; ritaSkarm();
        }
      });
      ritaSkarm();
      if (A.fokusPs) { setTimeout(function () { inp.focus(); }, 0); }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
