/* ============================================================
   hjalp.js  –  små verktyg för webbsidan
   ============================================================
     AD.el(...)          skapar HTML-element
     AD.ikon(namn)       små bilder (SVG) för OU, användare, grupp ...
     AD.minne            sparar saker i webbläsaren (localStorage)
     AD.dialog(...)      ett fönster i Windows-stil (Properties, Reset Password ...)
     AD.meddelande(...)  en liten ruta med fel eller information
     AD.meny(...)        högerklicksmenyn
   ============================================================ */
(function (rot) {
  'use strict';
  var AD = rot.AD = rot.AD || {};
  var doc = rot.document;

  /* el('div', {class: 'ruta', text: 'Hej', onclick: f}, [barn, 'text', ...]) */
  AD.el = function (tagg, attr, barn) {
    var e = doc.createElement(tagg);
    if (attr) {
      Object.keys(attr).forEach(function (n) {
        var v = attr[n];
        if (v === undefined || v === null || v === false) { return; }
        if (n === 'text') { e.textContent = v; }
        else if (n === 'html') { e.innerHTML = v; }
        else if (n === 'class') { e.className = v; }
        else if (n.slice(0, 2) === 'on') { e.addEventListener(n.slice(2), v); }
        else if (n === 'value') { e.value = v; }
        else if (n === 'checked') { e.checked = !!v; }
        else if (n === 'disabled') { e.disabled = !!v; }
        else { e.setAttribute(n, v === true ? '' : v); }
      });
    }
    (barn || []).forEach(function (b) {
      if (b === null || b === undefined || b === false) { return; }
      e.appendChild(typeof b === 'string' || typeof b === 'number' ? doc.createTextNode(String(b)) : b);
    });
    return e;
  };
  var el = AD.el;

  AD.tom = function (e) { while (e.firstChild) { e.removeChild(e.firstChild); } return e; };

  /* ---------------- Minnet i webbläsaren ----------------
     Kan saknas (privat läge, blockerat). Då fungerar labbet ändå, men sparar inget. */
  var FORSTAVELSE = 'ad-labbet-v1-';
  AD.minne = {
    las: function (nyckel, standard) {
      try {
        var t = rot.localStorage.getItem(FORSTAVELSE + nyckel);
        return t === null ? standard : JSON.parse(t);
      } catch (e) { return standard; }
    },
    spara: function (nyckel, varde) { try { rot.localStorage.setItem(FORSTAVELSE + nyckel, JSON.stringify(varde)); } catch (e) { /* inget minne */ } },
    glom: function (nyckel) { try { rot.localStorage.removeItem(FORSTAVELSE + nyckel); } catch (e) { /* inget minne */ } }
  };

  /* ---------------- Ikonerna ----------------
     Små SVG-bilder, ritade för hand. 16 x 16 rutor. */
  var IKON = {
    domain: '<rect x="1.5" y="3" width="13" height="9" rx="1" fill="#4a90d9"/><rect x="3" y="4.5" width="10" height="6" fill="#cfe5ff"/><rect x="5" y="12.5" width="6" height="1.5" fill="#666"/>',
    ou: '<path d="M1 4h5l1.5 1.5H15v8.5H1z" fill="#e8b84a"/><path d="M1 6.5h14v7.5H1z" fill="#f5d27a"/><rect x="9" y="8.5" width="5" height="4" rx=".5" fill="#7a5c14"/><rect x="9.8" y="9.3" width="3.4" height="1.6" fill="#f5d27a"/>',
    container: '<path d="M1 4h5l1.5 1.5H15v8.5H1z" fill="#c9a24a"/><path d="M1 6.5h14v7.5H1z" fill="#ecd08c"/>',
    builtin: '<path d="M1 4h5l1.5 1.5H15v8.5H1z" fill="#c9a24a"/><path d="M1 6.5h14v7.5H1z" fill="#ecd08c"/><circle cx="11.5" cy="10.5" r="2.3" fill="#888"/>',
    user: '<circle cx="8" cy="5" r="3" fill="#6b8fc7"/><path d="M2.5 15c0-3.3 2.5-5.5 5.5-5.5s5.5 2.2 5.5 5.5z" fill="#3c64a8"/>',
    group: '<circle cx="5.5" cy="5.5" r="2.4" fill="#6b8fc7"/><path d="M1 14c0-2.8 2-4.6 4.5-4.6S10 11.2 10 14z" fill="#3c64a8"/><circle cx="10.8" cy="4.8" r="2.4" fill="#8fb0e0"/><path d="M7 13.2c.3-2.5 1.9-4.4 3.8-4.4 2.5 0 4.2 1.9 4.2 4.4z" fill="#5a82c4"/>',
    computer: '<rect x="1.5" y="2.5" width="13" height="8.5" rx="1" fill="#555"/><rect x="2.7" y="3.7" width="10.6" height="6.1" fill="#7fc2ff"/><rect x="6" y="11.5" width="4" height="1.5" fill="#777"/><rect x="4" y="13" width="8" height="1.3" fill="#555"/>',
    gpo: '<rect x="2" y="1.5" width="11" height="13" rx="1" fill="#f0f0f0" stroke="#7a7a7a"/><path d="M4 4.5h7M4 7h7M4 9.5h5" stroke="#3c64a8"/><path d="M10 10l3 3 2-4z" fill="#3a9a3a"/>',
    lank: '<rect x="2" y="1.5" width="11" height="13" rx="1" fill="#f0f0f0" stroke="#7a7a7a"/><path d="M4 4.5h7M4 7h7" stroke="#3c64a8"/><rect x="1" y="9" width="6" height="6" fill="#fff" stroke="#555"/><path d="M2.5 13.5l3-3M3.5 10.5h2v2" stroke="#2266cc" fill="none"/>',
    skog: '<path d="M8 1l5 6H3z" fill="#3a8a3a"/><path d="M8 4l6 7H2z" fill="#4aa04a"/><rect x="7" y="11" width="2" height="4" fill="#7a5c14"/>',
    modell: '<rect x="1.5" y="2" width="13" height="12" rx="1" fill="#fff" stroke="#7a7a7a"/><path d="M3.5 11l3-4 2.5 2.5L12.5 5" stroke="#2266cc" stroke-width="1.5" fill="none"/>',
    mapp: '<path d="M1 3.5h5l1.5 1.5H15v9H1z" fill="#e8b84a"/><path d="M1 6h14v8H1z" fill="#f8d775"/>',
    delad: '<path d="M1 3.5h5l1.5 1.5H15v9H1z" fill="#e8b84a"/><path d="M1 6h14v8H1z" fill="#f8d775"/><circle cx="5" cy="11.5" r="1.4" fill="#3c64a8"/><circle cx="10.5" cy="9" r="1.4" fill="#3c64a8"/><circle cx="10.5" cy="13" r="1.1" fill="#3c64a8"/><path d="M5 11.5L10.5 9M5 11.5l5.5 1.5" stroke="#3c64a8"/>',
    disk: '<rect x="1.5" y="5" width="13" height="7" rx="1.2" fill="#9aa"/><rect x="2.5" y="6" width="11" height="3" fill="#ccd"/><circle cx="12" cy="10.5" r=".8" fill="#3a3"/>',
    fil: '<path d="M3 1.5h6.5L13 5v9.5H3z" fill="#fff" stroke="#888"/><path d="M9.5 1.5V5H13" fill="none" stroke="#888"/>',
    pc: '<rect x="1.5" y="2.5" width="13" height="8.5" rx="1" fill="#2a6fb5"/><rect x="2.7" y="3.7" width="10.6" height="6.1" fill="#9fd0ff"/><rect x="4" y="12" width="8" height="1.5" fill="#555"/>',
    ps: '<rect x="1" y="2" width="14" height="12" rx="1.5" fill="#012456"/><path d="M3.5 5.5l3 2.5-3 2.5" stroke="#fff" stroke-width="1.4" fill="none"/><path d="M7.5 11h4.5" stroke="#fff" stroke-width="1.4"/>',
    sok: '<circle cx="6.5" cy="6.5" r="4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9.5 9.5l4.5 4.5" stroke="currentColor" stroke-width="1.8"/>',
    nyanv: '<circle cx="6.5" cy="5" r="2.7" fill="#6b8fc7"/><path d="M1.5 14c0-3 2.2-5 5-5s5 2 5 5z" fill="#3c64a8"/><path d="M12.5 2v5M10 4.5h5" stroke="#2a9a2a" stroke-width="1.8"/>',
    nygrupp: '<circle cx="5" cy="5.5" r="2.3" fill="#6b8fc7"/><path d="M1 14c0-2.7 1.8-4.4 4-4.4S9 11.3 9 14z" fill="#3c64a8"/><circle cx="9.5" cy="6" r="2" fill="#8fb0e0"/><path d="M12.5 2v5M10 4.5h5" stroke="#2a9a2a" stroke-width="1.8"/>',
    nyou: '<path d="M1 5h4.5l1.5 1.5H13v7.5H1z" fill="#e8b84a"/><path d="M1 7.5h12v6.5H1z" fill="#f5d27a"/><path d="M12.5 1v5M10 3.5h5" stroke="#2a9a2a" stroke-width="1.8"/>',
    ta_bort: '<path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="#c62828" stroke-width="2.2"/>',
    egenskaper: '<rect x="2" y="1.5" width="12" height="13" rx="1" fill="#fff" stroke="#777"/><path d="M4.5 5h7M4.5 8h7M4.5 11h4" stroke="#555"/>',
    uppdatera: '<path d="M13 8a5 5 0 1 1-1.5-3.5" fill="none" stroke="#2a7a2a" stroke-width="1.8"/><path d="M12 1.5v3.5H8.5" fill="none" stroke="#2a7a2a" stroke-width="1.8"/>',
    upp: '<path d="M8 3l5 6H3z" fill="#3c64a8"/><rect x="6.5" y="9" width="3" height="4" fill="#3c64a8"/>',
    ner: '<path d="M8 13l5-6H3z" fill="#3c64a8"/><rect x="6.5" y="3" width="3" height="4" fill="#3c64a8"/>',
    fel: '<circle cx="8" cy="8" r="7" fill="#d32f2f"/><path d="M5 5l6 6M11 5l-6 6" stroke="#fff" stroke-width="1.8"/>',
    info: '<circle cx="8" cy="8" r="7" fill="#1f6fd1"/><rect x="7.1" y="6.6" width="1.8" height="5.4" fill="#fff"/><circle cx="8" cy="4.4" r="1.1" fill="#fff"/>',
    varning: '<path d="M8 1l7 13H1z" fill="#f2b705"/><rect x="7.1" y="5" width="1.8" height="5" fill="#222"/><circle cx="8" cy="11.8" r="1" fill="#222"/>',
    fraga: '<circle cx="8" cy="8" r="7" fill="#1f6fd1"/><path d="M5.8 6.2a2.3 2.3 0 1 1 3.2 2.1c-.7.3-1 .8-1 1.5v.4" stroke="#fff" stroke-width="1.6" fill="none"/><circle cx="8" cy="12.3" r="1" fill="#fff"/>'
  };

  /* Ikon som ett <span>. extra = 'av' ritar pilen nedåt för inaktiverade konton. */
  AD.ikon = function (namn, extra) {
    var s = el('span', { class: 'ik', 'aria-hidden': 'true' });
    var svg = '<svg viewBox="0 0 16 16" width="16" height="16">' + (IKON[namn] || IKON.fil);
    if (extra === 'av') { svg += '<circle cx="12" cy="12" r="3.6" fill="#fff" stroke="#333" stroke-width=".8"/><path d="M12 9.8v3.6M10.4 11.8l1.6 1.8 1.6-1.8" stroke="#111" stroke-width="1.2" fill="none"/>'; }
    if (extra === 'tvingad') { svg += '<rect x="9" y="9" width="6.5" height="6.5" rx="1" fill="#f6c343" stroke="#7a5c14" stroke-width=".7"/><path d="M10.6 12.2h3.4" stroke="#7a5c14" stroke-width="1.4"/>'; }
    if (extra === 'block') { svg += '<circle cx="12" cy="12" r="3.6" fill="#1f6fd1"/><path d="M10.3 12h3.4" stroke="#fff" stroke-width="1.4"/>'; }
    if (extra === 'avlank') { svg += '<rect x="8.5" y="8.5" width="7" height="7" fill="rgba(255,255,255,.75)"/>'; }
    s.innerHTML = svg + '</svg>';
    return s;
  };

  AD.ikonFor = function (o) {
    if (!o) { return AD.ikon('fil'); }
    if (o.typ === 'user' || o.typ === 'computer') { return AD.ikon(o.typ, o.aktiverad ? null : 'av'); }
    return AD.ikon(o.typ === 'domain' ? 'domain' : o.typ);
  };

  /* ---------------- Dialogrutor ----------------
     AD.dialog({titel, bredd, flikar: [{namn, rita(kropp)}] eller rita(kropp),
                knappar: [{text, primar, gor()}]})
     gor() som returnerar false håller dialogen öppen (t.ex. när något är fel). */
  var lager = null, djup = 0, oppna = [];
  /* Stänger alla öppna dialogrutor (när man byter sida). */
  AD.stangAllaDialoger = function () { oppna.slice().forEach(function (f) { f(); }); };
  function lagret() {
    if (!lager) { lager = el('div', { class: 'dialoglager' }); doc.body.appendChild(lager); }
    return lager;
  }

  AD.dialog = function (o) {
    djup += 1;
    var bakgrund = el('div', { class: 'dialogbak', style: 'z-index:' + (100 + djup * 2) });
    var ruta = el('div', { class: 'win-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': o.titel, style: 'width:' + (o.bredd || 440) + 'px' });
    var stangKnapp = el('button', { class: 'win-x', title: 'Stäng', 'aria-label': 'Stäng', onclick: function () { stang(); } }, ['×']);
    ruta.appendChild(el('div', { class: 'win-titel' }, [o.ikon ? AD.ikon(o.ikon) : null, el('span', { text: o.titel }), stangKnapp]));
    var innehall = el('div', { class: 'win-innehall' });
    ruta.appendChild(innehall);
    var fot = el('div', { class: 'win-fot' });
    var api = { stang: stang, ruta: ruta, innehall: innehall, ritaOm: null };

    function stang() {
      if (!bakgrund.parentNode) { return; }
      bakgrund.parentNode.removeChild(bakgrund);
      djup -= 1;
      oppna = oppna.filter(function (f) { return f !== stang; });
      doc.removeEventListener('keydown', tangent, true);
      if (o.stangd) { o.stangd(); }
    }
    function tangent(e) {
      if (e.key === 'Escape' && bakgrund === lagret().lastChild) { e.preventDefault(); e.stopPropagation(); stang(); }
    }

    if (o.flikar) {
      var flikrad = el('div', { class: 'win-flikar', role: 'tablist' });
      var kropp = el('div', { class: 'win-flikkropp' });
      var vald = 0;
      var visa = function (n) {
        vald = n;
        Array.prototype.forEach.call(flikrad.children, function (b, i) { b.className = 'win-flik' + (i === n ? ' vald' : ''); b.setAttribute('aria-selected', i === n ? 'true' : 'false'); });
        AD.tom(kropp);
        o.flikar[n].rita(kropp, api);
      };
      o.flikar.forEach(function (f, n) { flikrad.appendChild(el('button', { class: 'win-flik', role: 'tab', onclick: function () { visa(n); } }, [f.namn])); });
      innehall.appendChild(flikrad);
      innehall.appendChild(kropp);
      api.ritaOm = function () { visa(vald); };
      api.visaFlik = visa;
      visa(o.startFlik || 0);
    } else if (o.rita) {
      api.ritaOm = function () { AD.tom(innehall); o.rita(innehall, api); };
      o.rita(innehall, api);
    }

    (o.knappar || [{ text: 'OK', primar: true }]).forEach(function (k) {
      fot.appendChild(el('button', {
        class: 'win-knapp' + (k.primar ? ' primar' : ''), disabled: k.av,
        onclick: function () {
          var r = k.gor ? k.gor(api) : true;
          if (r !== false && !k.stannaKvar) { stang(); }
        }
      }, [k.text]));
    });
    ruta.appendChild(fot);
    bakgrund.appendChild(ruta);
    lagret().appendChild(bakgrund);
    doc.addEventListener('keydown', tangent, true);
    oppna.push(stang);
    // Fokus på första fältet, så att man kan börja skriva direkt
    var forsta = ruta.querySelector('input:not([disabled]):not([type=checkbox]):not([type=radio]), select, textarea');
    (forsta || ruta.querySelector('.win-knapp.primar') || stangKnapp).focus();
    return api;
  };

  /* Liten ruta: AD.meddelande('Active Directory Domain Services', 'texten', 'fel') */
  AD.meddelande = function (titel, text, typ, knappar) {
    return AD.dialog({
      titel: titel, bredd: 420,
      rita: function (b) {
        b.appendChild(el('div', { class: 'win-medd' }, [AD.ikon(typ || 'info'), el('div', { class: 'win-medd-text', text: text })]));
      },
      knappar: knappar || [{ text: 'OK', primar: true }]
    });
  };
  AD.felruta = function (text) { return AD.meddelande('Active Directory Domain Services', text, 'fel'); };

  /* Fråga Ja/Nej: AD.fraga('Titel', 'Är du säker?', function () { ... }) */
  AD.fraga = function (titel, text, ja, typ) {
    return AD.meddelande(titel, text, typ || 'varning', [
      { text: 'Yes', primar: true, gor: function () { ja(); } },
      { text: 'No' }
    ]);
  };

  /* ---------------- Högerklicksmenyn ----------------
     poster: [{text, gor, av, bock, sv (svensk förklaring), sep}] */
  var oppenMeny = null;
  AD.stangMeny = function () { if (oppenMeny && oppenMeny.parentNode) { oppenMeny.parentNode.removeChild(oppenMeny); } oppenMeny = null; };
  AD.meny = function (e, poster) {
    e.preventDefault();
    e.stopPropagation();
    AD.stangMeny();
    var m = el('div', { class: 'win-meny', role: 'menu' });
    poster.forEach(function (p) {
      if (p.sep) { m.appendChild(el('div', { class: 'win-meny-sep' })); return; }
      m.appendChild(el('button', {
        class: 'win-meny-rad' + (p.fet ? ' fet' : ''), role: 'menuitem', disabled: p.av, title: p.sv || null,
        onclick: function (ev) { ev.stopPropagation(); AD.stangMeny(); if (p.gor) { p.gor(); } }
      }, [el('span', { class: 'win-bock', text: p.bock ? '✓' : '' }), el('span', { text: p.text })]));
    });
    doc.body.appendChild(m);
    oppenMeny = m;
    // Placera menyn vid musen, men inte utanför skärmen
    var x = e.clientX, y = e.clientY;
    if (!x && !y && e.currentTarget && e.currentTarget.getBoundingClientRect) {
      var r = e.currentTarget.getBoundingClientRect(); x = r.left + 20; y = r.bottom;
    }
    var b = m.getBoundingClientRect();
    m.style.left = Math.max(4, Math.min(x, rot.innerWidth - b.width - 6)) + 'px';
    m.style.top = Math.max(4, Math.min(y, rot.innerHeight - b.height - 6)) + 'px';
    var forsta = m.querySelector('button:not([disabled])');
    if (forsta) { forsta.focus(); }
  };
  if (doc) {
    doc.addEventListener('click', AD.stangMeny);
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') { AD.stangMeny(); } });
    rot.addEventListener('resize', AD.stangMeny);
    rot.addEventListener('scroll', AD.stangMeny, true);
  }

  /* ---------------- Små formulärbitar ---------------- */

  /* Etikett + textfält på en rad, som i Windows-dialogerna */
  AD.falt = function (etikett, varde, andra, extra) {
    var inp = el('input', { type: (extra && extra.typ) || 'text', value: varde == null ? '' : varde, disabled: extra && extra.av, 'aria-label': etikett.replace(/:$/, '') });
    if (andra) { inp.addEventListener('input', function () { andra(inp.value); }); }
    return { rad: el('label', { class: 'win-falt' }, [el('span', { text: etikett }), inp]), input: inp };
  };

  AD.bock = function (text, pa, andra, av, sv) {
    var c = el('input', { type: 'checkbox', checked: pa, disabled: av });
    c.addEventListener('change', function () { andra(c.checked); });
    return el('label', { class: 'win-bockrad' + (av ? ' av' : ''), title: sv || null }, [c, el('span', { text: text })]);
  };

  AD.radio = function (namn, val, valt, andra) {
    return el('div', { class: 'win-radiogrupp' }, val.map(function (v) {
      var r = el('input', { type: 'radio', name: namn, value: v[0], checked: v[0] === valt });
      r.addEventListener('change', function () { if (r.checked) { andra(v[0]); } });
      return el('label', { class: 'win-bockrad', title: v[2] || null }, [r, el('span', { text: v[1] })]);
    }));
  };

  AD.grupprad = function (titel, barn) { return el('fieldset', { class: 'win-grupp' }, [el('legend', { text: titel })].concat(barn)); };

  /* En lista som man kan markera rader i: AD.lista(kolumner, rader, {val, dubbel, meny}) */
  AD.tabell = function (kolumner, rader, o) {
    o = o || {};
    var t = el('table', { class: 'win-tabell' });
    t.appendChild(el('thead', null, [el('tr', null, kolumner.map(function (k) { return el('th', { text: k }); }))]));
    var tb = el('tbody');
    rader.forEach(function (r) {
      var tr = el('tr', { tabindex: '0', class: r.klass || '' }, r.celler.map(function (c) { return el('td', null, [c]); }));
      if (o.valt !== undefined && r.id === o.valt) { tr.classList.add('vald'); }
      tr.addEventListener('click', function () {
        Array.prototype.forEach.call(tb.children, function (x) { x.classList.remove('vald'); });
        tr.classList.add('vald');
        if (o.val) { o.val(r.id, r); }
      });
      tr.addEventListener('dblclick', function () { if (o.dubbel) { o.dubbel(r.id, r); } });
      tr.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && o.dubbel) { o.dubbel(r.id, r); }
        if (e.key === 'ArrowDown' && tr.nextSibling) { e.preventDefault(); tr.nextSibling.focus(); tr.nextSibling.click(); }
        if (e.key === 'ArrowUp' && tr.previousSibling) { e.preventDefault(); tr.previousSibling.focus(); tr.previousSibling.click(); }
        if ((e.key === 'ContextMenu' || e.shiftKey && e.key === 'F10') && o.meny) { tr.click(); o.meny(e, r.id, r); }
      });
      if (o.meny) {
        tr.addEventListener('contextmenu', function (e) {
          Array.prototype.forEach.call(tb.children, function (x) { x.classList.remove('vald'); });
          tr.classList.add('vald');
          if (o.val) { o.val(r.id, r, true); }
          o.meny(e, r.id, r);
        });
      }
      tb.appendChild(tr);
    });
    if (!rader.length && o.tom) { tb.appendChild(el('tr', { class: 'tomrad' }, [el('td', { colspan: kolumner.length, text: o.tom })])); }
    t.appendChild(tb);
    return t;
  };
})(typeof window !== 'undefined' ? window : globalThis);
