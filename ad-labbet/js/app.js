/* ============================================================
   app.js  –  knyter ihop allt och ritar sidan
   ============================================================
   Sidan har fyra vyer. Vilken som visas står efter # i adressen,
   så att webbläsarens bakåtknapp fungerar:

     #/                     startsidan med alla uppdrag
     #/uppdrag/last-konto   ett uppdrag
     #/fri                  fri övning: hela domänen, inga krav
     #/lathund              fusklapp: begrepp, regler och kommandon
     #/servicedesk/sd-last  bara serverfönstret, inbyggt i Helpdesk-simulatorn
                            (se servicedesk.js och visaServicedesk längre ner)

   I ett uppdrag finns två delar:
     vänster   ärendet: vem som hör av sig, målet, frågorna,
               kraven (uppdateras medan du jobbar) och ledtrådarna
     höger     "servern": ett fönster med fyra verktyg
               (ADUC, Group Policy Management, filservern, PowerShell)

   FRAMSTEG sparas i webbläsaren (localStorage), inte i git.
   ============================================================ */
(function (rot) {
  'use strict';
  var AD = rot.AD;
  var el = AD.el;
  var appRuta = rot.document.getElementById('app');

  var VERKTYG = ['aduc', 'gpmc', 'filer', 'ps'];

  /* Rangerna. Max är 28 uppdrag × 100 = 2800 poäng. */
  var RANGER = [
    [0, 'Praktikant', 'Alla börjar någonstans.'],
    [400, 'Servicedesk · Tier 1', 'Lösenord, låsta konton, nya användare.'],
    [1000, 'IT-tekniker · Tier 2', 'Grupper och mappbehörigheter sitter.'],
    [1700, 'Systemadministratör', 'Du kan grupprinciper och datorkonton.'],
    [2400, 'Domänmästare', 'Som Master Oogway, fast för Active Directory.']
  ];

  /* ---------------- Framsteg ---------------- */

  /* Skickar ett meddelande till beloning.js ("ad:vy", "ad:klar" ...).
     Belöningen och animationerna ligger i en egen fil, så att ärendena,
     poängen och det som sparas aldrig påverkas av dem. */
  function meddela(namn, detalj) {
    rot.document.dispatchEvent(new CustomEvent(namn, { detail: detalj || {} }));
  }

  function klara() { return AD.minne.las('klara', {}); }
  function summa() { var x = klara(); return Object.keys(x).reduce(function (s, id) { return s + (x[id].poang || 0); }, 0); }
  function antalKlara() { return Object.keys(klara()).length; }
  function rang(p) { var r = RANGER[0]; RANGER.forEach(function (x) { if (p >= x[0]) { r = x; } }); return r; }
  function nastaRang(p) { return RANGER.filter(function (x) { return x[0] > p; })[0] || null; }
  function upplast(niva) {
    if (AD.minne.las('allaUpplasta', false)) { return true; }
    var n = AD.NIVAER.filter(function (x) { return x.niva === niva; })[0];
    return antalKlara() >= n.kravKlara;
  }
  function sparaKlar(id, poang) {
    var x = klara();
    if (!x[id] || x[id].poang < poang) { x[id] = { poang: poang, datum: AD.datumText(new Date()) }; }
    AD.minne.spara('klara', x);
  }

  /* ---------------- Gemensamt för uppdrag och fri övning ---------------- */

  var A = null;   // det som pågår just nu (världen, uppdraget, verktygens lägen)

  function topp(aktiv) {
    var p = summa(), r = rang(p);
    return el('header', { class: 'topp' }, [
      el('a', { class: 'logga', href: '#/' }, [el('span', { class: 'logga-ikon' }, [AD.ikon('domain')]), el('span', { text: 'AD-labbet' })]),
      el('nav', { class: 'toppnav', 'aria-label': 'Huvudmeny' }, [
        el('a', { href: '#/', class: aktiv === 'start' ? 'aktiv' : '' }, ['Uppdrag']),
        el('a', { href: '#/fri', class: aktiv === 'fri' ? 'aktiv' : '' }, ['Fri övning']),
        el('a', { href: '#/lathund', class: aktiv === 'lathund' ? 'aktiv' : '' }, ['Lathund'])
      ]),
      el('div', { class: 'toppoang', title: r[2] }, [el('span', { class: 'rang', text: r[1] }), el('span', { class: 'poang', text: p + ' p' })])
    ]);
  }

  function vag() {
    AD.stangMeny();
    // Stäng resultatrutor och dialoger som hörde till förra vyn
    AD.stangAllaDialoger();
    Array.prototype.forEach.call(rot.document.querySelectorAll('.resultatbak'), function (x) { x.parentNode.removeChild(x); });
    var h = (rot.location.hash || '').replace(/^#\/?/, '').split('/');
    rot.scrollTo(0, 0);
    if (h[0] === 'uppdrag' && h[1]) {
      var u = AD.hittaUppdrag(h[1]);
      if (u && upplast(u.niva)) { return visaUppdrag(u); }
    }
    if (h[0] === 'servicedesk' && h[1] && AD.hittaServicedesk) {
      var sd = AD.hittaServicedesk(h[1]);
      if (sd) { return visaServicedesk(sd); }
    }
    if (h[0] === 'fri') { return visaFri(); }
    if (h[0] === 'lathund') { return visaLathund(); }
    visaStart();
  }

  /* ============================================================
     STARTSIDAN
     ============================================================ */

  function visaStart() {
    A = null;
    AD.tom(appRuta);
    meddela('ad:vy', { namn: 'start' });
    var x = klara(), p = summa(), r = rang(p), nasta = nastaRang(p);
    appRuta.appendChild(topp('start'));
    var hero = el('section', { class: 'hero' }, [
      el('div', { class: 'hero-text' }, [
        el('h1', { text: 'Active Directory-labbet' }),
        el('p', { class: 'ingress', text: 'Träna på det en servicedesk gör varje dag: låsta konton, nya användare, grupper, mappbehörigheter och grupprinciper. I ett låtsasföretag, med riktiga Windows-verktyg och PowerShell. Inget kan gå sönder på riktigt.' }),
        el('p', { class: 'svag', text: 'Öresundskontoret AB · domänen oresund.local · servrarna DC01 och FIL01. Samma företag som i Helpdesk-simulatorn.' })
      ]),
      el('div', { class: 'rangkort' }, [
        el('div', { class: 'svag', text: 'Din rang' }),
        el('div', { class: 'rangnamn', text: r[1] }),
        el('div', { class: 'svag', text: r[2] }),
        el('div', { class: 'stapel', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '2800', 'aria-valuenow': String(p) }, [el('div', { class: 'stapel-fyll', style: 'width:' + Math.min(100, p / 28) + '%' })]),
        el('div', { class: 'rangrad' }, [el('span', { text: p + ' av 2800 poäng' }), el('span', { text: antalKlara() + ' av ' + AD.uppdrag.length + ' ärenden' })]),
        nasta ? el('div', { class: 'svag', text: 'Nästa: ' + nasta[1] + ' vid ' + nasta[0] + ' p' }) : el('div', { class: 'bra', text: 'Högsta rangen! Kör om ärenden för full pott.' })
      ])
    ]);
    appRuta.appendChild(hero);

    var sa = el('section', { class: 'sahar' }, [
      el('h2', { text: 'Så fungerar det' }),
      el('ol', null, [
        el('li', null, [el('b', { text: 'Läs ärendet' }), ' till vänster. Någon på företaget har ett problem.']),
        el('li', null, [el('b', { text: 'Lös det i verktygen' }), ' till höger. Högerklicka på saker, precis som i Windows. Hovra för svenska förklaringar.']),
        el('li', null, [el('b', { text: 'Kontrollera och stäng ärendet.' }), ' Du får poäng och en förklaring av VARFÖR. Ledtrådar kostar 10 poäng, fel svar 5, och dåliga lösningar (t.ex. att göra någon till admin) drar extra.'])
      ])
    ]);
    appRuta.appendChild(sa);

    AD.NIVAER.forEach(function (n) {
      var oppen = upplast(n.niva);
      var lista = AD.uppdrag.filter(function (u) { return u.niva === n.niva; });
      var sek = el('section', { class: 'niva' + (oppen ? '' : ' last') }, [
        el('div', { class: 'niva-huvud' }, [
          el('h2', { text: n.namn }),
          el('span', { class: 'svag', text: oppen ? lista.filter(function (u) { return x[u.id]; }).length + ' av ' + lista.length + ' klara' : '🔒 Låses upp när du har klarat ' + n.kravKlara + ' ärenden' })
        ]),
        el('div', { class: 'kortrad' }, lista.map(function (u) {
          var k = x[u.id];
          return el(oppen ? 'a' : 'div', { class: 'uppdragskort' + (k ? ' klar' : ''), href: oppen ? '#/uppdrag/' + u.id : null, 'aria-disabled': oppen ? null : 'true' }, [
            el('div', { class: 'kort-topp' }, [el('span', { class: 'verktygsmark', text: AD.vyer[u.verktyg].kort }), k ? el('span', { class: 'kort-poang', text: '✓ ' + k.poang + ' p' }) : null]),
            el('div', { class: 'kort-titel', text: u.titel }),
            el('div', { class: 'kort-fran svag', text: u.fran.namn + ', ' + u.fran.roll })
          ]);
        }))
      ]);
      appRuta.appendChild(sek);
    });

    appRuta.appendChild(el('footer', { class: 'fot' }, [
      el('button', { class: 'lank', onclick: function () { AD.minne.spara('allaUpplasta', !AD.minne.las('allaUpplasta', false)); visaStart(); } }, [AD.minne.las('allaUpplasta', false) ? 'Lås nivåerna igen' : 'Lås upp alla nivåer']),
      el('button', { class: 'lank', onclick: function () {
        if (rot.confirm('Nollställa alla poäng och klarade ärenden? Det går inte att ångra.')) { AD.minne.glom('klara'); visaStart(); }
      } }, ['Nollställ framsteg']),
      el('span', { class: 'svag', text: 'Framstegen sparas i den här webbläsaren.' })
    ]));
  }

  /* ============================================================
     ETT UPPDRAG
     ============================================================ */

  function nyttA(k, u) {
    A = {
      k: k, upp: u, S: AD.nyttLage(), verktyg: u ? u.verktyg : 'aduc', klar: false,
      andrat: function (o) { A.fokusPs = !!(o && o.behallFokus); if (!u) { sparaFri(); } ritaFonster(); uppdateraKrav(); },
      ritaOm: function () { A.fokusPs = false; ritaFonster(); }
    };
    return A;
  }

  function visaUppdrag(u) {
    nyttA(AD.startaUppdrag(u), u);
    AD.tom(appRuta);
    meddela('ad:vy', { namn: 'uppdrag' });
    appRuta.appendChild(topp(''));
    var layout = el('main', { class: 'labb' }, [ritaArende(u), ritaServer()]);
    appRuta.appendChild(layout);
    ritaFonster();
    uppdateraKrav();
  }

  function ritaArende(u) {
    var S = A.S;
    var ruta = el('aside', { class: 'arende', 'aria-label': 'Ärendet' });
    var niva = AD.NIVAER.filter(function (n) { return n.niva === u.niva; })[0];
    ruta.appendChild(el('div', { class: 'arende-meta' }, [el('a', { href: '#/', text: '← Alla ärenden' }), el('span', { class: 'svag', text: niva.kort })]));
    ruta.appendChild(el('h1', { class: 'arende-titel', text: u.titel }));
    ruta.appendChild(el('div', { class: 'biljett' }, [
      el('div', { class: 'biljett-fran' }, [el('span', { class: 'avatar', text: u.fran.namn.replace(/"/g, '').split(' ').map(function (x) { return x[0]; }).join('').slice(0, 2) }),
        el('div', null, [el('b', { text: u.fran.namn }), el('div', { class: 'svag', text: u.fran.roll })])]),
      el('p', { class: 'biljett-text', text: u.arende })
    ]));
    ruta.appendChild(el('div', { class: 'mal' }, [el('b', { text: 'Mål: ' }), u.mal]));

    if (u.fragor && u.fragor.length) {
      var fr = el('div', { class: 'fragor' });
      u.fragor.forEach(function (f) { fr.appendChild(ritaFraga(f)); });
      ruta.appendChild(el('h2', { class: 'litenrubrik', text: 'Frågor' }));
      ruta.appendChild(fr);
    }

    ruta.appendChild(el('h2', { class: 'litenrubrik', text: 'Det här ska stämma' }));
    ruta.appendChild(el('ul', { class: 'kravlista', id: 'kravlista' }));

    var ledRuta = el('div', { class: 'ledtradar' });
    function ritaLed() {
      AD.tom(ledRuta);
      u.ledtradar.slice(0, S.ledtradar).forEach(function (t, i) { ledRuta.appendChild(el('div', { class: 'ledtrad' }, [el('b', { text: 'Ledtråd ' + (i + 1) + ': ' }), t])); });
      if (S.ledtradar < u.ledtradar.length && !A.klar) {
        ledRuta.appendChild(el('button', { class: 'knapp liten', onclick: function () { S.ledtradar += 1; ritaLed(); } }, ['Visa ledtråd ' + (S.ledtradar + 1) + ' (−10 p)']));
      }
    }
    ritaLed();
    ruta.appendChild(el('h2', { class: 'litenrubrik', text: 'Ledtrådar' }));
    ruta.appendChild(ledRuta);

    ruta.appendChild(el('div', { class: 'arende-knappar' }, [
      el('button', { class: 'knapp primar', id: 'stang-arende', onclick: kontrollera }, ['Kontrollera och stäng ärendet']),
      el('button', { class: 'knapp', onclick: function () { if (rot.confirm('Börja om ärendet från början? Allt du har ändrat försvinner.')) { visaUppdrag(u); } } }, ['Börja om'])
    ]));
    ruta.appendChild(el('div', { id: 'svar', 'aria-live': 'polite' }));
    return ruta;
  }

  function ritaFraga(f) {
    var S = A.S;
    var ruta = el('fieldset', { class: 'fraga' + (S.svar[f.id] === f.ratt ? ' ratt' : '') });
    ruta.appendChild(el('legend', { text: f.fraga }));
    var valt = null;
    var meddelande = el('div', { class: 'fraga-svar', 'aria-live': 'polite' });
    f.val.forEach(function (v, i) {
      var r = el('input', { type: 'radio', name: 'fraga-' + f.id, value: String(i), checked: S.svar[f.id] === i, disabled: S.svar[f.id] === f.ratt });
      r.addEventListener('change', function () { valt = i; });
      ruta.appendChild(el('label', { class: 'fraga-val' }, [r, el('span', { text: v })]));
    });
    var knapp = el('button', { class: 'knapp liten', disabled: S.svar[f.id] === f.ratt, onclick: function () {
      if (valt === null) { meddelande.textContent = 'Välj ett svar först.'; return; }
      S.svar[f.id] = valt;
      if (valt === f.ratt) {
        ruta.classList.add('ratt');
        meddelande.className = 'fraga-svar bra';
        meddelande.textContent = '✓ Rätt! ' + f.forklaring;
        knapp.disabled = true;
        Array.prototype.forEach.call(ruta.querySelectorAll('input'), function (x) { x.disabled = true; });
      } else {
        S.felSvar += 1;
        meddelande.className = 'fraga-svar varning';
        meddelande.textContent = '✗ Inte riktigt. Tänk efter och försök igen (−5 p).';
      }
      uppdateraKrav();
    } }, ['Svara']);
    ruta.appendChild(knapp);
    ruta.appendChild(meddelande);
    if (S.svar[f.id] === f.ratt) { meddelande.className = 'fraga-svar bra'; meddelande.textContent = '✓ Rätt! ' + f.forklaring; }
    return ruta;
  }

  /* Kraven visas hela tiden och uppdateras efter varje ändring. */
  function uppdateraKrav() {
    var lista = rot.document.getElementById('kravlista');
    if (!lista || !A || !A.upp) { return; }
    var r = AD.kontrollera(A.upp, A.k, A.S);
    AD.tom(lista);
    r.krav.forEach(function (x) { lista.appendChild(el('li', { class: x.ok ? 'ok' : '' }, [el('span', { class: 'bocken', text: x.ok ? '✓' : '○' }), el('span', { text: x.text })])); });
    if (A.upp.fragor && A.upp.fragor.length) {
      var kvar = r.fragorKvar;
      lista.appendChild(el('li', { class: kvar ? '' : 'ok' }, [el('span', { class: 'bocken', text: kvar ? '○' : '✓' }), el('span', { text: kvar ? 'Svara rätt på frågorna (' + kvar + ' kvar)' : 'Frågorna är besvarade' })]));
    }
    var knapp = rot.document.getElementById('stang-arende');
    if (knapp) { knapp.classList.toggle('redo', r.klart && !A.klar); }
    meddela('ad:krav', { klart: r.klart });
  }

  function kontrollera() {
    var u = A.upp, r = AD.kontrollera(u, A.k, A.S);
    var svar = rot.document.getElementById('svar');
    AD.tom(svar);
    if (!r.klart) {
      var saknas = r.krav.filter(function (x) { return !x.ok; }).map(function (x) { return x.text; });
      if (r.fragorKvar) { saknas.push('Svara rätt på frågorna'); }
      svar.appendChild(el('div', { class: 'ruta varning' }, [el('b', { text: 'Inte klart än. Det här saknas:' }), el('ul', null, saknas.map(function (t) { return el('li', { text: t }); }))]));
      return;
    }
    A.klar = true;
    sparaKlar(u.id, r.poang);
    visaResultat(u, r);
  }

  function visaResultat(u, r) {
    var i = AD.uppdrag.indexOf(u);
    var nasta = AD.uppdrag.slice(i + 1).filter(function (x) { return upplast(x.niva); })[0];
    var bak = el('div', { class: 'resultatbak' });
    var stang = function () { if (bak.parentNode) { bak.parentNode.removeChild(bak); } rot.document.removeEventListener('keydown', esc); };
    var esc = function (e) { if (e.key === 'Escape') { stang(); } };
    rot.document.addEventListener('keydown', esc);
    var ruta = el('div', { class: 'resultat', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Ärendet är löst' }, [
      el('div', { class: 'resultat-topp' }, [el('div', { class: 'stor-poang', text: r.poang + ' p' }), el('div', null, [el('h2', { text: 'Ärendet är löst!' }), el('div', { class: 'svag', text: u.titel })])]),
      r.misstag.length || A.S.ledtradar || A.S.felSvar ? el('div', { class: 'avdrag' }, [
        el('b', { text: 'Avdrag:' }),
        el('ul', null, [].concat(
          A.S.ledtradar ? [el('li', { text: A.S.ledtradar + ' ledtråd' + (A.S.ledtradar > 1 ? 'ar' : '') + ': −' + 10 * A.S.ledtradar })] : [],
          A.S.felSvar ? [el('li', { text: A.S.felSvar + ' fel svar: −' + 5 * A.S.felSvar })] : [],
          r.misstag.map(function (m) { return el('li', { text: m.text + ' (−' + m.avdrag + ')' }); })
        ))
      ]) : el('p', { class: 'bra', text: 'Full pott! Inga ledtrådar och inga misstag.' }),
      el('h3', { text: 'Varför?' }),
      el('p', { text: u.forklaring }),
      el('div', { class: 'aplus' }, [el('b', { text: 'A+ och jobbet: ' }), u.aplus]),
      el('div', { class: 'resultat-knappar' }, [
        nasta ? el('a', { class: 'knapp primar', href: '#/uppdrag/' + nasta.id, onclick: stang }, ['Nästa ärende: ' + nasta.titel + ' →']) : null,
        el('a', { class: 'knapp', href: '#/', onclick: stang }, ['Alla ärenden']),
        el('button', { class: 'knapp', onclick: stang }, ['Stanna kvar och titta'])
      ])
    ]);
    bak.appendChild(ruta);
    bak.addEventListener('click', function (e) { if (e.target === bak) { stang(); } });
    rot.document.body.appendChild(bak);
    var f = ruta.querySelector('.knapp'); if (f) { f.focus(); }
    // Topplistan visar de nya poängen
    var ny = topp('');
    var gammal = appRuta.querySelector('.topp');
    if (gammal) { appRuta.replaceChild(ny, gammal); }
    meddela('ad:klar', { poang: r.poang, full: !(r.misstag.length || A.S.ledtradar || A.S.felSvar), antal: antalKlara(), alla: AD.uppdrag.length });
  }

  /* ---------------- "Servern": fönstret med verktygen ---------------- */

  function ritaServer() {
    var flikar = el('div', { class: 'server-flikar', role: 'tablist', id: 'server-flikar' });
    var ruta = el('section', { class: 'server', 'aria-label': 'Servern DC01' }, [
      el('div', { class: 'server-titel' }, [el('span', { class: 'prick' }), el('span', { class: 'prick' }), el('span', { class: 'prick' }), el('span', { text: 'DC01.oresund.local  ·  inloggad som ORESUND\\Administrator' })]),
      flikar,
      el('div', { class: 'win', id: 'win' })
    ]);
    return ruta;
  }

  function ritaFonster() {
    var flikar = rot.document.getElementById('server-flikar');
    var win = rot.document.getElementById('win');
    if (!flikar || !win || !A) { return; }
    AD.tom(flikar);
    VERKTYG.forEach(function (v) {
      var vy = AD.vyer[v];
      flikar.appendChild(el('button', { class: 'server-flik' + (A.verktyg === v ? ' vald' : ''), role: 'tab', 'aria-selected': A.verktyg === v ? 'true' : 'false', title: vy.namn,
        onclick: function () { A.verktyg = v; A.fokusPs = v === 'ps'; ritaFonster(); } }, [AD.ikon(vy.ikon), el('span', { class: 'flik-lang', text: vy.namn }), el('span', { class: 'flik-kort', text: vy.kort })]));
    });
    var scroll = {};
    Array.prototype.forEach.call(win.querySelectorAll('.win-trad, .win-lista'), function (x, i) { scroll[i] = x.scrollTop; });
    AD.tom(win);
    win.className = 'win win-' + A.verktyg;
    AD.vyer[A.verktyg].rita(win, A);
    Array.prototype.forEach.call(win.querySelectorAll('.win-trad, .win-lista'), function (x, i) { if (scroll[i]) { x.scrollTop = scroll[i]; } });
  }

  /* ============================================================
     SERVICEDESK-LÄGET (inbyggt i Helpdesk-simulatorn)
     ============================================================
     Helpdesk-simulatorn visar den här sidan i en ruta (iframe).
     Här ritas BARA serverfönstret. Varje gång något ändras, och
     varje gång du öppnar en dialogruta (t.ex. Properties), skickas
     ett meddelande till helpdesken med postMessage:

       { kalla: 'ad-labbet', typ: 'status', id, rader, status }

     rader   vad du gjorde, i klartext (se AD.servicedeskRad)
     status  om felet är borta: { klart, krav, misstag }

     Helpdesken räknar sedan poängen med de sex felsökningsstegen. */

  var sdSkickat = 0;        // hur många rader i loggen som redan är skickade
  var sdDialogKrok = false; // är AD.dialog redan "avlyssnad"?

  function tillHelpdesk(medd) {
    // Vi är i en ruta om parent är ett annat fönster än vårt eget.
    // '*' betyder "vilken adress som helst". Det behövs för file://,
    // där webbläsaren inte ger sidorna någon riktig adress (origin).
    if (rot.parent && rot.parent !== rot) { rot.parent.postMessage(medd, '*'); }
  }

  function visaServicedesk(scen) {
    nyttA(AD.startaUppdrag(scen), scen);
    sdSkickat = 0;
    var skicka = function (tittar) {
      if (!A || A.upp !== scen) { return; }
      var medd = AD.servicedeskMeddelande(scen, A.k, sdSkickat, tittar);
      sdSkickat = A.k.logg.length;
      tillHelpdesk(medd);
    };
    // Efter varje ändring: rita om (som vanligt) och berätta för helpdesken.
    var vanlig = A.andrat;
    A.andrat = function (o) { vanlig(o); skicka(); };

    // Att öppna en dialogruta räknas som att undersöka (steg 3 i metoden).
    if (!sdDialogKrok) {
      sdDialogKrok = true;
      var gammal = AD.dialog;
      AD.dialog = function (o) {
        if (A && A.upp && A.upp.id && AD.hittaServicedesk(A.upp.id) && o && o.titel) { skicka(['Öppnade ' + o.titel]); }
        return gammal(o);
      };
    }

    rot.document.body.classList.add('sd-kropp');
    AD.tom(appRuta);
    meddela('ad:vy', { namn: 'servicedesk' });
    var fristaende = !(rot.parent && rot.parent !== rot);
    var layout = el('main', { class: 'sd-lage' }, [
      fristaende ? el('p', { class: 'ruta varning sd-info', text: 'Den här sidan är DC01 för Helpdesk-simulatorn. Öppna helpdesken och starta ett AD-ärende där, så hänger allt ihop.' }) : null,
      ritaServer()
    ]);
    appRuta.appendChild(layout);
    ritaFonster();
    // Berätta att vi är redo, och hur läget är från början.
    var forsta = AD.servicedeskMeddelande(scen, A.k, 0);
    forsta.typ = 'redo';
    tillHelpdesk(forsta);
  }

  /* ============================================================
     FRI ÖVNING
     ============================================================
     Hela domänen utan ärende. Det du gör sparas i webbläsaren,
     så att du kan fortsätta nästa gång. */

  function sparaFri() { if (A && !A.upp) { AD.minne.spara('fri', A.k); } }

  function visaFri() {
    var sparad = AD.minne.las('fri', null);
    var k = sparad && sparad.objekt && sparad.filer && sparad.gpo ? sparad : AD.nyVarld();
    nyttA(k, null);
    AD.tom(appRuta);
    meddela('ad:vy', { namn: 'fri' });
    appRuta.appendChild(topp('fri'));
    var vanster = el('aside', { class: 'arende' }, [
      el('h1', { class: 'arende-titel', text: 'Fri övning' }),
      el('p', { text: 'Hela Öresundskontoret, utan ärende. Prova vad du vill: skapa OU:er, bygg en AGDLP-struktur, gör GPO:er och testa med Group Policy Modeling, eller skriv PowerShell. Det du gör sparas i webbläsaren.' }),
      el('h2', { class: 'litenrubrik', text: 'Idéer' }),
      el('ul', { class: 'ideer' }, [
        el('li', { text: 'Skapa en OU "Sommarjobb" med en egen GPO som stänger av Kontrollpanelen.' }),
        el('li', { text: 'Ge Lisa en hemmapp: Properties › Profile › H: \\\\FIL01\\Hem$\\%username%. Kolla sedan mappen Hem på filservern.' }),
        el('li', { text: 'Skapa en ny delad mapp "IT" som bara GG_IT kommer åt, via en DL-grupp.' }),
        el('li', { text: 'PowerShell: Get-ADUser -Filter * -Properties Department | ft Name,Department' }),
        el('li', { text: 'Gör ett misstag med flit (t.ex. Deny Read för Domain Users på Gemensam) och se med Effective Access vad som händer.' })
      ]),
      el('div', { class: 'arende-knappar' }, [
        el('button', { class: 'knapp', onclick: function () { if (rot.confirm('Återställa hela domänen till början?')) { AD.minne.glom('fri'); visaFri(); } } }, ['Återställ domänen'])
      ])
    ]);
    appRuta.appendChild(el('main', { class: 'labb' }, [vanster, ritaServer()]));
    ritaFonster();
  }

  /* ============================================================
     LATHUNDEN
     ============================================================ */

  function visaLathund() {
    A = null;
    AD.tom(appRuta);
    meddela('ad:vy', { namn: 'lathund' });
    appRuta.appendChild(topp('lathund'));
    function tab(rubriker, rader) {
      return el('table', { class: 'lathund-tabell' }, [
        el('thead', null, [el('tr', null, rubriker.map(function (r) { return el('th', { text: r }); }))]),
        el('tbody', null, rader.map(function (r) { return el('tr', null, r.map(function (c, i) { return el('td', null, [i === 0 ? el('code', { text: c }) : c]); })); }))
      ]);
    }
    function kort(titel, barn) { return el('section', { class: 'lathund-kort' }, [el('h2', { text: titel })].concat(barn)); }
    var sida = el('main', { class: 'lathund' }, [
      el('h1', { text: 'Lathund' }),
      el('p', { class: 'ingress', text: 'Allt viktigt på ett ställe. Engelska termer där Windows och A+-provet använder dem.' }),
      el('div', { class: 'lathund-galler' }, [
        kort('Begreppen', [tab(['Ord', 'Betyder'], [
          ['Domain', 'Alla datorer och konton som litar på samma domänkontrollanter. Här: oresund.local'],
          ['Domain Controller (DC)', 'Servern som har katalogen och kontrollerar inloggningar. Här: DC01'],
          ['OU', 'Organizational Unit, en mapp i AD. Hit kan man länka GPO:er och delegera rättigheter'],
          ['Container', 'Users, Computers, Builtin. Ser ut som mappar, men GPO:er kan INTE länkas hit'],
          ['DN', 'Distinguished Name: CN=Erik Holm,OU=Ekonomi,...,DC=oresund,DC=local'],
          ['sAMAccountName', 'Det korta inloggningsnamnet: ORESUND\\erik.holm (max 20 tecken)'],
          ['UPN', 'User Principal Name: erik.holm@oresund.local'],
          ['SID', 'Kontots unika nummer. Behörigheter sparas med SID, därför kommer ett raderat konto inte tillbaka']
        ])]),
        kort('Konton: vanliga ärenden', [tab(['Läge', 'Vad det betyder och vad du gör'], [
          ['Locked out', 'För många fel lösenord. Unlock (Account-fliken). Byt INTE lösenord om personen minns det'],
          ['Disabled', 'Avstängt av en admin (pil nedåt på ikonen). Enable Account'],
          ['Expired', 'Account expires har passerat. Sätt nytt datum, eller Never för vanliga anställda'],
          ['Password expired', 'Lösenordet är för gammalt (Maximum password age). Personen byter vid inloggning'],
          ['Reset Password', 'Tillfälligt lösenord + "User must change password at next logon"'],
          ['Trust relationship failed', 'Reset Account på datorn, sedan rejoin eller Test-ComputerSecureChannel -Repair'],
          ['Slutar', 'Disable, flytta till Slutat, ta bort ur grupper, skriv datum. Radera senare']
        ]), el('p', { class: 'svag', text: 'Verifiera ALLTID vem som ringer innan du ändrar ett konto (social engineering).' })]),
        kort('Grupper', [tab(['Sort', 'Används till'], [
          ['Security', 'Behörigheter (och e-post)'],
          ['Distribution', 'Bara e-postlistor. Ger inga behörigheter'],
          ['Global (GG_)', 'Samla PERSONER efter roll eller avdelning'],
          ['Domain Local (DL_)', 'Får BEHÖRIGHETEN på en mapp eller skrivare'],
          ['Universal', 'När man har flera domäner i samma skog']
        ]), el('p', null, [el('b', { text: 'AGDLP: ' }), 'Accounts › Global › Domain Local › Permissions. Erik › GG_Ekonomi › DL_Ekonomi_Andra › Modify på \\\\FIL01\\Ekonomi.']),
        el('p', { class: 'svag', text: 'Nya gruppmedlemskap märks först när användaren loggar ut och in igen.' })]),
        kort('Mappbehörigheter', [tab(['Regel', 'Förklaring'], [
          ['NTFS', 'Fliken Security. Gäller alltid, även lokalt på servern'],
          ['Share', 'Sharing › Advanced Sharing › Permissions. Gäller bara via nätverket'],
          ['Most restrictive', 'Över nätverket gäller det strängaste av NTFS och Share'],
          ['Gruppernas summa', 'Allt man får via alla grupper läggs ihop'],
          ['Deny vinner', 'Explicit Deny › explicit Allow › ärvd Deny › ärvd Allow'],
          ['Inheritance', 'Undermappar ärver. Disable inheritance › Convert för egna regler'],
          ['Implicit deny', 'Står man inte med någonstans får man ingenting'],
          ['Kopiera / flytta', 'Kopiera = ärver nya platsens regler. Flytta inom samma disk = behåller sina']
        ]), el('p', null, ['Nivåer: ', el('b', { text: 'Full control' }), ' › ', el('b', { text: 'Modify' }), ' › Read & execute › List folder contents › Read › Write'])]),
        kort('Grupprinciper (GPO)', [tab(['Regel', 'Förklaring'], [
          ['LSDOU', 'Local, Site, Domain, OU. Den som körs sist (närmast) vinner'],
          ['Link Order', 'På samma plats vinner Link Order 1'],
          ['Enforced', 'Går igenom Block Inheritance och vinner över allt nedanför'],
          ['Block Inheritance', 'Stoppar GPO:er uppifrån (utom Enforced)'],
          ['Computer / User', 'Computer Configuration följer DATORN, User Configuration följer ANVÄNDAREN'],
          ['Security Filtering', 'Vilka GPO:n gäller för. Standard: Authenticated Users'],
          ['Lösenordsregler', 'För domänkonton bara från GPO:er länkade till domänen'],
          ['Uppdatering', 'Var 90:e minut (+0–30 min), vid omstart och inloggning']
        ]), tab(['Kommando', 'Gör'], [
          ['gpupdate /force', 'Hämta grupprinciperna nu (på klienten)'],
          ['gpresult /r', 'Visa vilka GPO:er datorn och användaren fick'],
          ['Invoke-GPUpdate -Computer X -Force', 'Kör gpupdate på en annan dator från servern']
        ])]),
        kort('PowerShell (ActiveDirectory)', [tab(['Kommando', 'Gör'], [
          ['Get-ADUser erik.holm -Properties *', 'Allt om en användare'],
          ['Search-ADAccount -LockedOut', 'Alla låsta konton'],
          ['Search-ADAccount -LockedOut | Unlock-ADAccount', 'Lås upp alla på en gång'],
          ['Unlock-ADAccount erik.holm', 'Lås upp ett konto'],
          ['Set-ADAccountPassword x -Reset -NewPassword (ConvertTo-SecureString "..." -AsPlainText -Force)', 'Nytt lösenord'],
          ['Set-ADUser x -ChangePasswordAtLogon $true', 'Måste byta vid inloggning'],
          ['Enable-ADAccount / Disable-ADAccount x', 'Slå på / stäng av'],
          ['New-ADUser -Name ... -SamAccountName ... -Path "OU=..."', 'Ny användare'],
          ['Add-ADGroupMember GG_Lager -Members a,b', 'Lägg till i grupp'],
          ['Get-ADGroupMember GG_Lager', 'Vilka är med?'],
          ['Get-ADPrincipalGroupMembership erik.holm', 'Vilka grupper är Erik med i?'],
          ['Search-ADAccount -AccountInactive -TimeSpan 90 -UsersOnly', 'Konton som inte har använts'],
          ['... | Select-Object Name,Enabled', 'Välj kolumner (eller ft Name,Enabled)']
        ])]),
        kort('Minnesregler (engelska, som provet)', [
          el('p', null, [el('b', { text: 'I Enjoy Tacos Every Visit Downtown' }), ': felsökningens sex steg. Identify, Establish theory, Test, Establish plan, Verify, Document.']),
          el('p', null, [el('b', { text: 'Let Some Dogs Out' }), ': GPO-ordningen LSDOU. Local, Site, Domain, OU (sist vinner).']),
          el('p', null, [el('b', { text: 'A Good Dog Plays' }), ': AGDLP. Accounts, Global, Domain local, Permissions.']),
          el('p', null, [el('b', { text: 'Deny Always Bites' }), ': Deny vinner över Allow (om den inte är ärvd och möter en explicit Allow).']),
          el('p', null, [el('b', { text: 'Strictest Wins the Network' }), ': över nätverket gäller det strängaste av Share och NTFS.'])
        ])
      ])
    ]);
    appRuta.appendChild(sida);
  }

  rot.addEventListener('hashchange', vag);
  vag();
})(window);
