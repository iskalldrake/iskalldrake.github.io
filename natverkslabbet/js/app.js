/* ============================================================
   app.js  –  knyter ihop allt och ritar sidan
   ============================================================
   Sidan har fyra vyer. Vilken som visas står efter # i adressen,
   så att webbläsarens bakåtknapp fungerar:

     #/                  startsidan med alla uppdrag
     #/uppdrag/fel-dns   ett uppdrag
     #/bygg              bygg ett eget nätverk
     #/raknare           subnät-räknaren
     #/portar            A+-portarna med övning (v2)

   TIDSLOOPEN (längst ner i filen)
   Webbläsaren anropar bildruta() ungefär 60 gånger i sekunden.
   Är det ramar "i luften" (på väg genom en kabel) flyttar vi dem
   en bit i taget längs kabeln. När de är framme kör vi nat.steg(),
   då tar mottagarna emot dem och svaren läggs i luften. Sedan
   börjar nästa hopp. Så ser man varje paket åka.
   ============================================================ */
(function (rot) {
  'use strict';
  var LABB = rot.LABB = rot.LABB || {};
  var el = LABB.el;

  /* Allt som gäller just nu samlas här. */
  var A = {
    v: null,               // världen: nätet och enheterna (från mallar.js)
    uppdrag: null,         // uppdraget som pågår, eller null i Bygg eget
    vald: null,            // enheten som är vald på kartan
    karta: null,
    panel: null,
    handelser: null,
    historik: [],          // det du har gjort i uppdraget (används av rundturen)
    klar: false,
    bygg: false
  };

  /* Uppspelningen: spelar, hastighet, och hoppet som animeras just nu. */
  var spel = {
    spelar: LABB.minne.las('spelar', true),
    fart: LABB.minne.las('fart', 280),     // millisekunder per hopp. 0 = direkt, utan animation
    anim: null,                             // när hoppet som visas började (eller null)
    stegKvar: 0                             // hur många steg Steg-knappen har bett om
  };

  var MINNESREGEL = [
    ['C', 'Cable', 'länk, kabel och ström'],
    ['A', 'Address', 'ipconfig: adress och mask'],
    ['L', 'Loopback', 'ping 127.0.0.1'],
    ['G', 'Gateway', 'ping routern'],
    ['I', 'Internet', 'ping 8.8.8.8'],
    ['N', 'Name', 'nslookup ett namn']
  ];

  var NIVANAMN = { 1: 'Nivå 1 · Grunderna', 2: 'Nivå 2 · Lite klurigare', 3: 'Nivå 3 · Som på riktigt' };
  var MALLNAMN = { hem: 'Hemnätet', kontor: 'Kontoret', eget: 'Eget' };
  // v2: uppdragen med ett tema visas i egna rutor, efter nivåerna
  var TEMAN = [
    { id: 'dhcp', namn: 'Tema DHCP', ikon: '📬', text: 'Hur datorn får sin adress: DORA, scope, gateway och reservationer.' },
    { id: 'dns', namn: 'Tema DNS', ikon: '📖', text: 'Från namn till adress: forwarders, hosts-filen och CNAME-alias.' },
    { id: 'portar', namn: 'Tema portar', ikon: '🔌', text: 'Vilket program på datorn: portar, brandväggar och port forwarding.' }
  ];

  var appRuta = document.getElementById('app');

  function klara() { return LABB.minne.las('klara', {}); }

  /* ============================================================
     VYERNA
     ============================================================ */

  function vag() {
    var h = (rot.location.hash || '').replace(/^#\/?/, '');
    var delar = h.split('/');
    if (delar[0] === 'uppdrag' && delar[1]) {
      var u = LABB.uppdrag.filter(function (x) { return x.id === delar[1]; })[0];
      if (u) { return visaUppdrag(u); }
    }
    if (delar[0] === 'bygg') { return visaBygg(); }
    if (delar[0] === 'raknare') { return visaRaknare(); }
    if (delar[0] === 'portar') { return visaPortar(); }
    visaStart();
  }

  /* Skickar ett meddelande till beloning.js ("nl:vy", "nl:klar" ...).
     Belöningen och animationerna ligger i en egen fil, så att uppdragen
     och det som sparas aldrig påverkas av dem. */
  function meddela(namn, detalj) {
    document.dispatchEvent(new CustomEvent(namn, { detail: detalj || {} }));
  }

  function stang() {
    A.v = null; A.karta = null; A.panel = null; A.handelser = null; A.uppdrag = null; A.vald = null;
    spel.anim = null;
    LABB.tom(appRuta);
    rot.scrollTo(0, 0);
  }

  /* ---------------- Startsidan ---------------- */

  function visaStart() {
    stang();
    document.title = 'Nätverkslabbet';
    meddela('nl:vy', { namn: 'start' });
    var k = klara();
    var antalKlara = LABB.uppdrag.filter(function (u) { return k[u.id]; }).length;

    var regel = el('ol', MINNESREGEL.map(function (r) {
      return el('li', [el('span', { class: 'bokstav', text: r[0] }), el('b', { text: r[1] }), el('span', { class: 'svag liten', text: r[2] })]);
    }));

    var sida = el('div', { class: 'start' }, [
      el('div', { class: 'hero' }, [
        el('div', [
          el('div', { class: 'overrad', text: 'CompTIA A+ nätverk · version 2' }),
          el('h1', { text: 'Nätverkslabbet' }),
          el('p', { class: 'ingress', text: 'Ett litet nätverk i webbläsaren där du ser paketen åka: ARP, ping, DHCP, DNS, NAT och TCP. Varje uppdrag är ett trasigt nät. Hitta felet med riktiga Windows-kommandon och laga det.' })
        ]),
        el('div', { class: 'regelkort' }, [
          el('b', { text: 'Cats Always Love Getting Into Nests' }),
          el('p', { class: 'svag liten', style: 'margin:.2em 0 0', text: 'Felsök inifrån och ut, ett steg i taget:' }),
          regel
        ])
      ]),
      el('div', { class: 'startmeny' }, [
        el('a', { class: 'knapp primar', href: '#/uppdrag/rundtur', text: k.rundtur ? 'Gör rundturen igen' : 'Börja med rundturen' }),
        el('a', { class: 'knapp', href: '#/bygg', text: '🛠 Bygg eget nätverk' }),
        el('a', { class: 'knapp', href: '#/raknare', text: '🧮 Subnät-räknaren' }),
        el('a', { class: 'knapp', href: '#/portar', text: '🔌 Portarna' }),
        el('span', { class: 'svag liten', style: 'margin-left:auto', text: antalKlara + ' av ' + LABB.uppdrag.length + ' uppdrag lösta' })
      ])
    ]);

    // Ett kort för ett uppdrag. medNiva = skriv ut nivån (i temarutorna, där nivåerna blandas)
    function kort(u, medNiva) {
      var klar = !!k[u.id];
      return el('a', { class: 'uppdragskort' + (klar ? ' klar' : ''), href: '#/uppdrag/' + u.id, style: 'text-decoration:none' }, [
        el('span', { class: 'titel', text: u.titel }),
        el('span', { class: 'fran', text: 'Från: ' + u.fran }),
        el('span', { class: 'text', text: u.arende }),
        el('span', { class: 'fot' }, [
          el('span', { class: 'svag', text: (medNiva ? 'Nivå ' + u.niva + ' · ' : '') + (MALLNAMN[u.mall] || u.mall) }),
          klar ? el('span', { class: 'bra', text: '✓ Löst' + (u.bokstav ? ' · ' + u.bokstav : '') }) : el('span', { class: 'svag', text: 'Ej löst' })
        ])
      ]);
    }
    function raknare(lista) {
      var losta = lista.filter(function (u) { return k[u.id]; }).length;
      return el('span', { class: 'chip' + (losta === lista.length ? ' bra' : ''), text: losta + ' / ' + lista.length });
    }

    [1, 2, 3].forEach(function (niva) {
      var lista = LABB.uppdrag.filter(function (u) { return u.niva === niva && !u.tema; });
      sida.appendChild(el('section', { class: 'niva' }, [
        el('h2', [NIVANAMN[niva], raknare(lista)]),
        el('div', { class: 'kortgaller' }, lista.map(function (u) { return kort(u, false); }))
      ]));
    });

    // v2: temana. Varje tema börjar med en rundtur (nivå 1) och blir svårare.
    sida.appendChild(el('h2', { class: 'temarubrik', text: 'Nytt i version 2: tre teman för A+ Core 1' }));
    TEMAN.forEach(function (tema) {
      var lista = LABB.uppdrag.filter(function (u) { return u.tema === tema.id; });
      sida.appendChild(el('section', { class: 'niva tema tema-' + tema.id }, [
        el('h2', [tema.ikon + ' ' + tema.namn, raknare(lista)]),
        el('p', { class: 'svag liten', style: 'margin:-.3em 0 .7em', text: tema.text }),
        el('div', { class: 'kortgaller' }, lista.map(function (u) { return kort(u, true); }))
      ]));
    });

    sida.appendChild(el('p', { class: 'sidfot' }, [
      'Allt körs i din webbläsare och inget skickas någonstans. Lösta uppdrag sparas bara i den här webbläsaren. ',
      el('button', { type: 'button', class: 'knapp liten', text: 'Nollställ', onclick: function () {
        if (rot.confirm('Glömma vilka uppdrag du har löst?')) { LABB.minne.taBort('klara'); visaStart(); }
      } })
    ]));
    appRuta.appendChild(sida);
  }

  /* ---------------- Labbvyn (gemensam för uppdrag och Bygg eget) ---------------- */

  /* Bygger skalet: toppen, tre spalter, kartan, panelen och händelselistan. vanster = innehållet i vänsterspalten. */
  function byggLabb(titel, undertitel, vanster) {
    var svgRuta = LABB.svg('svg', { role: 'img', 'aria-label': 'Karta över nätverket' });
    var panelRuta = el('section', { class: 'enhetspanel' });
    var listRuta = el('div', { class: 'handelser' });
    var inspRuta = el('div', { class: 'inspektor' });

    var spelknapp = el('button', { type: 'button', class: 'knapp', onclick: function () { sattSpelar(!spel.spelar); } });
    var stegknapp = el('button', { type: 'button', class: 'knapp', text: 'Steg ⏭', title: 'Ett hopp i taget (pausar)', onclick: function () {
      sattSpelar(false);
      spel.stegKvar = 1;
    } });
    var fart = el('select', { 'aria-label': 'Hastighet', onchange: function () { spel.fart = parseInt(fart.value, 10); LABB.minne.spara('fart', spel.fart); } }, [
      el('option', { value: '800', text: 'Långsam' }), el('option', { value: '280', text: 'Normal' }),
      el('option', { value: '70', text: 'Snabb' }), el('option', { value: '0', text: 'Direkt' })
    ]);
    fart.value = String(spel.fart);
    var klocka = el('span', { class: 'klocka', title: 'Klockan i nätet. Ett steg = en ram åker genom en kabel.' });
    A.spelknapp = spelknapp;
    A.klocka = klocka;

    var adressKnapp = el('button', { type: 'button', class: 'knapp liten vald', text: 'Adresser', title: 'Visa eller dölj IP-adresserna på kartan', onclick: function () {
      A.karta.visaAdresser = !A.karta.visaAdresser;
      adressKnapp.classList.toggle('vald', A.karta.visaAdresser);
      andrat();
    } });

    var forklaring = el('div', { class: 'forklaring' }, Object.keys(LABB.PROTOKOLL).map(function (p) {
      return el('span', { class: 'protomarke p-' + p, title: LABB.PROTOKOLL[p], text: p });
    }));

    var skal = el('div', { class: 'labb' }, [
      el('header', { class: 'toppen' }, [
        el('a', { class: 'knapp', href: '#/', text: '← Alla uppdrag' }),
        el('div', { class: 'topptitel' }, [el('b', { text: titel }), el('span', { class: 'svag', text: undertitel })]),
        el('div', { class: 'spelare' }, [spelknapp, stegknapp, fart, klocka])
      ]),
      el('div', { class: 'kolumner' }, [
        el('aside', { class: 'vanster' }, [vanster]),
        el('main', { class: 'mitten' }, [
          el('div', { class: 'kartruta' }, [svgRuta, el('div', { class: 'kartverktyg' }, [adressKnapp]), forklaring]),
          panelRuta
        ]),
        el('aside', { class: 'hoger' }, [listRuta, inspRuta])
      ])
    ]);
    appRuta.appendChild(skal);

    A.karta = new LABB.Karta(svgRuta, {
      valj: function (enhet) { valj(enhet); },
      paket: function (resa) { A.handelser.inspektera(resa.ram); notera({ paket: true }); },
      flyttad: function () { if (A.bygg) { autospara(); } }
    });
    A.panel = new LABB.Enhetspanel(panelRuta, appGranssnitt);
    A.handelser = new Handelser(listRuta, inspRuta);
    sattSpelar(spel.spelar);
  }

  function valj(enhet) {
    A.vald = enhet;
    A.karta.rita(A.v.n, A.vald);
    A.panel.visa(enhet);
    A.handelser.filtrera();
  }

  function sattSpelar(pa) {
    spel.spelar = pa;
    LABB.minne.spara('spelar', pa);
    if (A.spelknapp) {
      A.spelknapp.textContent = pa ? '⏸ Pausa' : '▶ Spela';
      A.spelknapp.classList.toggle('primar', !pa);
    }
    if (A.panel) { A.panel.uppdatera(); }
  }

  /* Det som enhetspanelen (paneler.js) får använda. */
  var appGranssnitt = {
    nat: function () { return A.v.n; },
    notera: function (sak) { notera(sak); },
    andrat: function () { andrat(); },
    pausad: function () { return !spel.spelar; },
    kommandoStartat: function (enhet, rad) { if (A.handelser) { A.handelser.kommando(enhet.namn, rad); } },
    taBort: function (e) { taBortEnhet(e); },
    laggTillKort: function (e) { laggTillKort(e); },
    get bygg() { return A.bygg; }
  };

  /* Något ändrades (en inställning, en kabel ...): rita om. */
  function andrat() {
    if (!A.v || !A.karta) { return; }
    tomLogg();
    A.karta.rita(A.v.n, A.vald);
    if (A.bygg) { autospara(); }
  }

  /* Sparar det du gjorde, och bockar av steg i rundturen. */
  function notera(sak) {
    A.historik.push(sak);
    if (A.uppdrag && A.uppdrag.guide && A.ritaGuide) { A.ritaGuide(); }
  }

  /* ---------------- Ett uppdrag ---------------- */

  function visaUppdrag(u) {
    stang();
    document.title = u.titel + ' · Nätverkslabbet';
    meddela('nl:vy', { namn: 'uppdrag' });
    A.bygg = false;
    A.uppdrag = u;
    A.historik = [];
    A.klar = false;
    A.v = LABB.startaUppdrag(u);

    var vanster = el('div');
    byggLabb(u.titel, 'Nivå ' + u.niva + ' · ' + (MALLNAMN[u.mall] || u.mall) + ' · från ' + u.fran, vanster);
    ritaUppdragspanel(u, vanster);
    valj(A.v[u.start] || A.v.datorer[0] || null);
    A.handelser.info('Uppdraget har startat. Nätet har varit igång ett tag, så alla har redan sina adresser.');
  }

  function ritaUppdragspanel(u, ruta) {
    var k = klara();
    var resultat = el('ul', { class: 'kravlista' });
    var meddelande = el('div', { class: 'meddelande' });
    var losta = el('div');

    // Ärendet
    ruta.appendChild(el('div', { class: 'arende' }, [el('div', { class: 'fran', text: 'Från: ' + u.fran }), el('div', { text: u.arende })]));
    ruta.appendChild(el('p', { class: 'malrad' }, [el('b', { text: 'Mål: ' }), u.mal]));
    if (k[u.id]) { ruta.appendChild(el('p', { class: 'liten bra', text: '✓ Du har löst det här uppdraget förut.' })); }

    // Minnesregeln: bocka av själv medan du felsöker.
    ruta.appendChild(el('div', { class: 'rubrik', text: 'Minnesregeln: bocka av det du har testat' }));
    ruta.appendChild(el('ul', { class: 'regel' }, MINNESREGEL.map(function (r) {
      var li = el('li', { tabindex: 0, role: 'checkbox', 'aria-checked': 'false' }, [
        el('span', { class: 'ruta', text: '' }), el('span', { class: 'bokstav', text: r[0] }), el('span', { class: 'namn', text: r[1] }), el('span', { class: 'vad', text: r[2] })
      ]);
      function vaxla() {
        var pa = li.classList.toggle('bockad');
        li.firstChild.textContent = pa ? '✓' : '';
        li.setAttribute('aria-checked', pa ? 'true' : 'false');
      }
      li.addEventListener('click', vaxla);
      li.addEventListener('keydown', function (h) { if (h.key === ' ' || h.key === 'Enter') { h.preventDefault(); vaxla(); } });
      return li;
    })));

    // Rundturen: steg som bockas av av sig själva.
    if (u.guide) {
      var guide = el('ul', { class: 'regel guide' });
      ruta.appendChild(el('div', { class: 'rubrik', text: 'Gör så här' }));
      ruta.appendChild(guide);
      A.ritaGuide = function () {
        LABB.tom(guide);
        var forsta = true, alla = true;
        u.guide.forEach(function (steg, nr) {
          var klart = steg.klar(A.historik);
          if (!klart) { alla = false; }
          var nu = !klart && forsta;
          if (nu) { forsta = false; }
          guide.appendChild(el('li', { class: klart ? 'bockad' : '', style: nu ? 'background:var(--panel2)' : '' }, [
            el('span', { class: 'ruta', text: klart ? '✓' : String(nr + 1) }), el('span', { class: 'namn', text: steg.text })
          ]));
        });
        meddela('nl:guide', {});
        if (alla && !A.klar) { bliKlar(u, losta); }
      };
      A.ritaGuide();
    } else {
      A.ritaGuide = null;
    }

    // Frågan (uppdraget ping-blockad): välj rätt svar till kunden.
    if (u.fraga) {
      var svar = el('div', { class: 'meddelande' });
      ruta.appendChild(el('div', { class: 'rubrik', text: u.fraga.text }));
      ruta.appendChild(el('p', { class: 'svag liten', text: 'Undersök först. Svara när du är säker.' }));
      var val = el('div', { class: 'fragaval' });
      u.fraga.val.forEach(function (alt) {
        var b = el('button', { type: 'button', class: 'knapp', text: alt.text, onclick: function () {
          b.classList.add(alt.ratt ? 'ratt' : 'fel');
          besked(svar, alt.svar, !!alt.ratt);
          if (alt.ratt) { bliKlar(u, losta); }
        } });
        val.appendChild(b);
      });
      ruta.appendChild(val);
      ruta.appendChild(svar);
    }

    // Kraven och Kontrollera-knappen
    if (u.krav && u.krav.length) {
      ruta.appendChild(el('div', { class: 'rubrik', text: 'Det här ska fungera' }));
      u.krav.forEach(function (krav) { resultat.appendChild(el('li', [el('span', { class: 'svag', text: '○' }), krav.text])); });
      ruta.appendChild(resultat);
      ruta.appendChild(el('button', { type: 'button', class: 'knapp primar bred', text: 'Kontrollera', onclick: function () {
        if (A.v.n.upptaget()) {
          besked(meddelande, 'Vänta tills paketen har kommit fram och kommandona är klara (eller tryck Ctrl+C i terminalen). ' + (spel.spelar ? '' : 'Nätet är pausat: tryck ▶ Spela.'), false);
          return;
        }
        var svar = LABB.kontrollera(u, A.v);
        LABB.tom(resultat);
        svar.forEach(function (s) {
          resultat.appendChild(el('li', [el('span', { class: s.ok ? 'ok' : 'ej', text: s.ok ? '✓' : '✗' }), s.text]));
        });
        var ok = svar.every(function (s) { return s.ok; });
        besked(meddelande, ok ? 'Allt fungerar!' : 'Inte riktigt än. Det som är rött fungerar inte. Testa vidare med minnesregeln.', ok);
        andrat();
        if (ok) { bliKlar(u, losta); }
      } }));
      ruta.appendChild(meddelande);
      ruta.appendChild(el('p', { class: 'svag liten', style: 'margin-top:.4em', text: 'Kontrollen skickar riktiga paket i bakgrunden, men utan att röra datorernas minne.' }));
    }

    // Ledtrådar, en i taget
    var ledRuta = el('div');
    var visade = 0;
    var ledKnapp = el('button', { type: 'button', class: 'knapp bred', onclick: function () {
      if (visade >= u.ledtradar.length) { return; }
      ledRuta.appendChild(el('div', { class: 'ledtrad' }, [el('b', { text: 'Ledtråd ' + (visade + 1) + ': ' }), u.ledtradar[visade]]));
      visade++;
      uppdateraLedKnapp();
    } });
    function uppdateraLedKnapp() {
      ledKnapp.textContent = visade >= u.ledtradar.length ? 'Inga fler ledtrådar' : 'Visa ledtråd ' + (visade + 1) + ' av ' + u.ledtradar.length;
      ledKnapp.disabled = visade >= u.ledtradar.length;
    }
    uppdateraLedKnapp();
    ruta.appendChild(el('div', { class: 'rubrik', text: 'Fastnat?' }));
    ruta.appendChild(ledRuta);
    ruta.appendChild(ledKnapp);

    ruta.appendChild(losta);
    ruta.appendChild(el('div', { class: 'knapprad', style: 'margin-top:1em' }, [
      el('button', { type: 'button', class: 'knapp liten', text: '↺ Börja om uppdraget', onclick: function () { visaUppdrag(u); } })
    ]));
  }

  /* Uppdraget är löst: spara det och visa förklaringen. */
  function bliKlar(u, ruta) {
    if (A.klar) { return; }
    A.klar = true;
    var k = klara();
    k[u.id] = true;
    LABB.minne.spara('klara', k);
    var nr = LABB.uppdrag.indexOf(u), nasta = LABB.uppdrag[nr + 1];
    LABB.tom(ruta);
    ruta.appendChild(el('div', { class: 'losta' }, [
      el('h3', { text: '✓ Uppdraget är löst!' }),
      u.bokstav ? el('p', [el('b', { text: 'Var felet låg: ' }), (u.bokstav === '+' ? '' : u.bokstav + ' = ') + LABB.BOKSTAVER[u.bokstav]]) : null,
      el('div', u.forklaring.map(function (t) { return el('p', { text: t }); })),
      el('b', { class: 'liten', text: 'Snabbaste vägen till felet' }),
      el('ul', u.snabbast.map(function (t) { return el('li', [el('code', { text: t })]); })),
      el('p', { class: 'liten' }, [el('b', { text: 'A+: ' }), u.aplus]),
      el('div', { class: 'knapprad' }, [
        nasta ? el('a', { class: 'knapp primar', href: '#/uppdrag/' + nasta.id, text: 'Nästa: ' + nasta.titel + ' →' }) : el('a', { class: 'knapp primar', href: '#/', text: 'Alla uppdrag klara! Till startsidan' })
      ])
    ]));
    ruta.scrollIntoView({ behavior: 'smooth', block: 'start' });
    meddela('nl:klar', { antal: Object.keys(k).length, alla: LABB.uppdrag.length });
  }

  function besked(ruta, text, bra) {
    ruta.className = 'meddelande ' + (bra ? 'bra' : 'varning');
    ruta.textContent = text;
  }

  /* ---------------- Bygg eget ---------------- */

  var SPARNYCKEL = 'eget';

  function visaBygg(mall) {
    stang();
    document.title = 'Bygg eget · Nätverkslabbet';
    meddela('nl:vy', { namn: 'bygg' });
    A.bygg = true;
    A.historik = [];
    var sparat = mall ? null : LABB.minne.las(SPARNYCKEL, null);
    A.v = (sparat && LABB.franData(sparat)) || LABB.mallar[mall || 'tomt']();
    A.v.n.starta(true);

    var vanster = el('div');
    byggLabb('Bygg eget nätverk', 'Lägg till enheter, dra kablar och prova. Allt sparas i webbläsaren medan du bygger.', vanster);
    ritaByggpanel(vanster);
    valj(null);
    A.handelser.info(sparat ? 'Ditt sparade nät är laddat.' : 'Ett nytt nät. Internet (leverantörens router, DNS och webbserver) finns redan.');
    autospara();
  }

  function ritaByggpanel(ruta) {
    var ut = el('div', { class: 'meddelande' });
    ruta.appendChild(el('div', { class: 'arende' }, [
      el('div', { text: 'Bygg ett eget nät och se vad som händer. Klicka på en enhet för att ställa in den, och dra enheterna dit du vill ha dem.' })
    ]));
    ruta.appendChild(el('div', { class: 'rubrik', text: 'Lägg till' }));
    ruta.appendChild(el('div', { class: 'knapprad', style: 'margin:0' }, [
      ['dator', '🖥 Dator'], ['server', '🗄 Server'], ['skrivare', '🖨 Skrivare'], ['switch', '🔀 Switch'], ['router', '🌐 Router']
    ].map(function (p) {
      return el('button', { type: 'button', class: 'knapp liten', text: p[1], onclick: function () { laggTill(p[0]); } });
    })));

    ruta.appendChild(el('div', { class: 'rubrik', text: 'Börja om med' }));
    ruta.appendChild(el('div', { class: 'knapprad', style: 'margin:0' }, [
      ['tomt', 'Bara internet'], ['hem', 'Hemnätet'], ['kontor', 'Kontoret']
    ].map(function (p) {
      return el('button', { type: 'button', class: 'knapp liten', text: p[1], onclick: function () {
        if (rot.confirm('Börja om? Det du har byggt försvinner (ladda ner det som fil först om du vill spara det).')) { visaBygg(p[0]); }
      } });
    })));

    var fil = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: function () {
      var f = fil.files[0];
      if (!f) { return; }
      var lasare = new FileReader();
      lasare.onload = function () {
        var data = null;
        try { data = JSON.parse(lasare.result); } catch (fel) { data = null; }
        var v = data && LABB.franData(data);
        if (!v) { besked(ut, 'Filen gick inte att läsa. Är det en fil från Nätverkslabbet?', false); return; }
        LABB.minne.spara(SPARNYCKEL, data);
        visaBygg();
      };
      lasare.readAsText(f);
    } });
    ruta.appendChild(el('div', { class: 'rubrik', text: 'Spara som fil' }));
    ruta.appendChild(el('div', { class: 'knapprad', style: 'margin:0' }, [
      el('button', { type: 'button', class: 'knapp liten', text: '⬇ Ladda ner', onclick: function () {
        var text = JSON.stringify(LABB.tillData(A.v.n), null, 1);
        var lank = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: 'mitt-natverk.json' });
        document.body.appendChild(lank);
        lank.click();
        document.body.removeChild(lank);
      } }),
      el('button', { type: 'button', class: 'knapp liten', text: '⬆ Öppna fil', onclick: function () { fil.click(); } }),
      fil
    ]));
    ruta.appendChild(ut);

    ruta.appendChild(el('div', { class: 'rubrik', text: 'Idéer att prova' }));
    ruta.appendChild(el('ul', { class: 'liten', style: 'padding-left:1.2em;margin:0' }, [
      'Två datorer och en switch, utan router. Vad gör DHCP då? (APIPA)',
      'Ge två datorer samma fasta adress och pinga från en tredje.',
      'Bygg ett hemnät: dator, switch, router med DHCP-server, NAT och WAN-kabeln till ISP:ns Kund-port. Routerns WAN-kort: 85.24.10.2 / 255.255.255.252 och gateway 85.24.10.1.',
      'Koppla ihop två switchar i en ring och titta på broadcasten. (I verkligheten stoppar STP det.)'
    ].map(function (t) { return el('li', { text: t, style: 'margin-bottom:.35em' }); })));
  }

  /* Ett nytt namn som inte redan finns: PC1, PC2 ... */
  function nyttNamn(bas) {
    var n = A.v.n, nr = 1;
    while (n.enhet(bas + nr)) { nr++; }
    return bas + nr;
  }

  /* En ledig plats på kartan, så att den nya enheten inte hamnar ovanpå en annan. */
  function ledigPlats() {
    var enheter = A.v.n.enheter;
    for (var y = 90; y <= 470; y += 95) {
      for (var x = 90; x <= 640; x += 110) {
        var fri = enheter.every(function (e) { return Math.hypot(e.x - x, e.y - y) > 100; });
        if (fri) { return { x: x, y: y }; }
      }
    }
    return { x: 300 + Math.round(Math.random() * 200), y: 250 + Math.round(Math.random() * 100) };
  }

  function laggTill(sort) {
    var n = A.v.n, e;
    if (sort === 'dator') { e = LABB.dator(nyttNamn('PC')); e.dhcpKlient = true; }
    else if (sort === 'server') { e = LABB.server(nyttNamn('Server')); }
    else if (sort === 'skrivare') { e = LABB.skrivare(nyttNamn('Skrivare')); }
    else if (sort === 'switch') { e = LABB.switch(nyttNamn('Switch'), 8); }
    else { e = LABB.router(nyttNamn('Router'), ['LAN', 'WAN']); }
    var p = ledigPlats();
    e.x = p.x; e.y = p.y;
    n.lagg(e);
    if (e.typ === 'dator') { A.v.datorer.push(e); }
    valj(e);
    A.panel.visa(e, 'Inställningar');
    A.handelser.info('La till ' + e.namn + '. Koppla en kabel under Inställningar.');
    autospara();
  }

  function taBortEnhet(e) {
    A.v.n.taBort(e);
    A.v.datorer = (A.v.datorer || []).filter(function (d) { return d !== e; });
    if (A.vald === e) { A.vald = null; }
    valj(A.vald);
    autospara();
  }

  function laggTillKort(e) {
    e.laggTillKort('LAN' + (e.portar.length + 1));         // finns i nod.js sedan v2
  }

  var sparTimer = null;
  function autospara() {
    if (!A.bygg || !A.v) { return; }
    clearTimeout(sparTimer);
    var nat = A.v.n;
    sparTimer = setTimeout(function () { if (A.v && A.v.n === nat) { LABB.minne.spara(SPARNYCKEL, LABB.tillData(nat)); } }, 500);
  }

  /* ---------------- Portarna (v2) ---------------- */

  function visaPortar() {
    stang();
    document.title = 'Portarna · Nätverkslabbet';
    meddela('nl:vy', { namn: 'portar' });
    var ruta = el('div', { class: 'raknare portsida' });
    appRuta.appendChild(ruta);
    LABB.portsida(ruta);
  }

  /* ---------------- Subnät-räknaren ---------------- */

  function visaRaknare() {
    stang();
    document.title = 'Subnät-räknaren · Nätverkslabbet';
    meddela('nl:vy', { namn: 'raknare' });
    var ruta = el('div', { class: 'raknare' });
    appRuta.appendChild(ruta);
    LABB.raknare(ruta);
  }

  /* ============================================================
     HÄNDELSELISTAN OCH PAKETINSPEKTÖREN
     ============================================================ */

  function Handelser(listRuta, inspRuta) {
    var self = this;
    this.inspRuta = inspRuta;
    this.filter = 'Alla';
    this.baraVald = false;
    this.lista = el('div', { class: 'handelselista', 'aria-live': 'off' });
    // Följ med nedåt när nya rader kommer, utom när du själv har skrollat upp för att läsa.
    this.folj = true;
    this.lista.addEventListener('scroll', function () {
      var l = self.lista;
      self.folj = l.scrollHeight - l.scrollTop - l.clientHeight < 40;
    });
    var chips = el('div', { class: 'knapprad', style: 'margin:0 .9em .4em' });
    ['Alla', 'ARP', 'ICMP', 'DHCP', 'DNS', 'TCP'].forEach(function (p) {
      var b = el('button', { type: 'button', class: 'knapp liten' + (p === 'Alla' ? ' vald' : ''), text: p, onclick: function () {
        self.filter = p;
        Array.prototype.forEach.call(chips.querySelectorAll('button'), function (x) { x.classList.toggle('vald', x === b); });
        self.filtrera();
      } });
      chips.appendChild(b);
    });
    var bara = el('input', { type: 'checkbox', onchange: function () { self.baraVald = bara.checked; self.filtrera(); } });
    chips.appendChild(el('label', { class: 'val liten svag' }, [bara, ' bara vald enhet']));
    listRuta.appendChild(el('div', [
      el('div', { class: 'handelsehuvud' }, [
        el('h3', { text: 'Händelser' }),
        el('button', { type: 'button', class: 'knapp liten', text: 'Rensa', onclick: function () { LABB.tom(self.lista); self.folj = true; } })
      ]),
      chips
    ]));
    listRuta.appendChild(this.lista);
    this.inspektera(null);
  }

  /* Ska raden synas med de filter som är valda? */
  Handelser.prototype.syns = function (rad) {
    if (rad.dataset.kommando) { return true; }
    if (this.filter !== 'Alla' && rad.dataset.proto !== this.filter) { return false; }
    if (this.baraVald && A.vald && rad.dataset.enhet !== A.vald.namn) { return false; }
    return true;
  };

  Handelser.prototype.filtrera = function () {
    var self = this;
    Array.prototype.forEach.call(this.lista.childNodes, function (rad) { rad.hidden = !self.syns(rad); });
  };

  Handelser.prototype.lagg = function (element) {
    var lista = this.lista;
    element.hidden = !this.syns(element);
    lista.appendChild(element);
    while (lista.childNodes.length > 600) { lista.removeChild(lista.firstChild); }
    if (this.folj) { lista.scrollTop = lista.scrollHeight; }
  };

  /* En rad från nätets logg: {tid, enhet, text, ram, sort} */
  Handelser.prototype.rad = function (h) {
    var self = this, proto = h.ram ? LABB.protokoll(h.ram) : '';
    var rad = el('div', { class: 'handelse ' + h.sort + (h.ram ? ' har-ram' : ''), title: h.ram ? 'Klicka för att se vad paketet innehåller' : '' }, [
      el('span', { class: 'tid', text: String(h.tid) }),
      el('span', [
        el('span', { class: 'vem', text: h.enhet }),
        proto ? el('span', { class: 'protomarke p-' + proto, text: proto }) : null,
        el('span', { class: 'text', text: h.text })
      ])
    ]);
    rad.dataset.enhet = h.enhet;
    rad.dataset.proto = proto;
    if (h.ram) {
      rad.addEventListener('click', function () {
        Array.prototype.forEach.call(self.lista.querySelectorAll('.vald'), function (x) { x.classList.remove('vald'); });
        rad.classList.add('vald');
        self.inspektera(h.ram);
        notera({ paket: true });
      });
    }
    this.lagg(rad);
  };

  /* En rubrikrad när du kör ett kommando, så att det syns vad som hör till vad. */
  Handelser.prototype.kommando = function (enhet, text) {
    var rad = el('div', { class: 'kommandomarke', text: enhet + '> ' + text });
    rad.dataset.kommando = '1';
    this.lagg(rad);
  };

  Handelser.prototype.info = function (text) {
    var rad = el('div', { class: 'kommandomarke', style: 'color:var(--svag)', text: text });
    rad.dataset.kommando = '1';
    this.lagg(rad);
  };

  /* Paketinspektören: ramen lager för lager, ytterst först. */
  Handelser.prototype.inspektera = function (ram) {
    var ruta = this.inspRuta;
    LABB.tom(ruta);
    if (!ram) {
      ruta.appendChild(el('h3', { text: 'Paketinspektören' }));
      ruta.appendChild(el('p', { class: 'svag liten', text: 'Klicka på ett paket på kartan, eller på en rad med färgad etikett i listan ovanför, så ser du vad det innehåller lager för lager.' }));
      return;
    }
    var proto = LABB.protokoll(ram);
    ruta.appendChild(el('h3', [el('span', { class: 'protomarke p-' + proto, text: proto }), 'Paketet']));
    ruta.appendChild(el('p', { class: 'liten', text: LABB.beskriv(ram) }));
    LABB.lager(ram).forEach(function (lager, nr) {
      // Varje lager får sitt protokolls färg (samma som på kartan). Ethernet och IP får en neutral kant.
      var klass = 'lagerruta' + lagerFarg(lager.namn);
      ruta.appendChild(el('div', { class: klass, style: 'margin-left:' + (nr * 10) + 'px' }, [
        el('div', { class: 'lnamn', text: lager.namn }),
        el('div', { class: 'lniva', text: lager.niva }),
        el('dl', lager.falt.reduce(function (ut, f) {
          ut.push(el('dt', { text: f[0] }));
          ut.push(el('dd', [String(f[1] === undefined || f[1] === null ? '' : f[1]), f[2] ? el('span', { class: 'forkl', text: f[2] }) : null]));
          return ut;
        }, []))
      ]));
    });
    ruta.appendChild(el('button', { type: 'button', class: 'knapp liten', text: 'Stäng', onclick: this.inspektera.bind(this, null) }));
  };

  /* Lagrets namn -> färgklass. "TCP" -> " p-TCP". HTTP ligger i TCP och får samma färg. */
  function lagerFarg(namn) {
    var forsta = namn.split(' ')[0];
    if (forsta === 'HTTP' || forsta === 'HTTPS' || forsta === 'Data') { return ' p-TCP'; }
    return LABB.PROTOKOLL[forsta] ? ' p-' + forsta : '';
  }

  /* Flyttar nya rader från nätets logg till listan, och blinkar på kartan. */
  function tomLogg() {
    var n = A.v.n;
    if (!n.logg.length) { return; }
    var nya = n.logg.splice(0, n.logg.length);
    nya.forEach(function (h) {
      A.handelser.rad(h);
      if (spel.fart && (h.sort === 'slang' || h.sort === 'fel' || h.sort === 'ta-emot')) {
        A.karta.blinka(n.enhet(h.enhet), h.sort);
      }
    });
  }

  /* ============================================================
     TIDSLOOPEN
     ============================================================ */

  function efterSteg() {
    tomLogg();
    A.karta.rita(A.v.n, A.vald);
    A.panel.uppdatera();
  }

  function bildruta(nu) {
    rot.requestAnimationFrame(bildruta);
    if (!A.v || !A.karta) { return; }
    var n = A.v.n;
    if (n.logg.length) { tomLogg(); }
    A.klocka.textContent = 'steg ' + n.tid;
    var far = spel.spelar || spel.stegKvar > 0;

    // Direkt: kör många steg per bildruta utan animation.
    if (spel.fart === 0 && spel.spelar) {
      var antal = 0;
      while (antal < 80 && n.steg()) { antal++; }
      spel.stegKvar = 0;
      if (antal) { efterSteg(); }
      A.karta.ritaPaket(n, 0);
      return;
    }

    if (spel.anim === null) {
      if (!n.iLuften.length) {
        // Inget på väg, men något väntar (till exempel en ping som väntar på svar): hoppa fram.
        if (n.upptaget() && far) {
          n.steg();
          if (spel.stegKvar > 0) { spel.stegKvar--; }
          efterSteg();
        }
        A.karta.ritaPaket(n, 0);
        return;
      }
      if (!far) { A.karta.ritaPaket(n, 0); return; }      // pausat: paketen står still och går att klicka på
      spel.anim = nu;
    }
    var fas = Math.min(1, (nu - spel.anim) / (spel.fart || 280));     // Steg i läget Direkt animeras i normal fart
    A.karta.ritaPaket(n, fas);
    if (fas >= 1) {
      spel.anim = null;
      n.steg();
      if (spel.stegKvar > 0) { spel.stegKvar--; }
      efterSteg();
    }
  }

  /* ---------------- Starta ---------------- */

  rot.addEventListener('hashchange', vag);
  vag();
  rot.requestAnimationFrame(bildruta);
})(window);
