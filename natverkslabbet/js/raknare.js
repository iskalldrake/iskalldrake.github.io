/* ============================================================
   raknare.js  –  subnät-räknaren och en liten övning
   ============================================================
   Skriv en adress med mask, till exempel 192.168.1.10/24, så
   räknas allt ut: nätadress, broadcast, första och sista adress
   som går att använda, och hur många datorer som får plats.

   Adressen visas också binärt (ettor och nollor). Nätdelen är
   färgad. Där syns varför masken bestämmer vilka som är i samma nät:
   två adresser är i samma nät om de färgade bitarna är lika.

     LABB.raknare(element)   ritar räknaren i elementet

   Allt räknande görs av ip.js. Här ritar vi bara.
   ============================================================ */
(function (rot) {
  'use strict';
  var LABB = rot.LABB = rot.LABB || {};
  var el = LABB.el, ip = LABB.ip;

  var SORTER = {
    privat: 'Privat. Används i hem och på kontor (10.x, 172.16-31.x, 192.168.x). Syns aldrig på internet, NAT byter ut den.',
    publik: 'Publik. Finns på internet och är unik i hela världen.',
    apipa: 'APIPA (169.254.x.x). Windows hittar på den när ingen DHCP-server svarar. Fungerar bara i det egna nätet.',
    loopback: 'Loopback (127.x). Datorn själv. ping 127.0.0.1 testar att nätverksdelen i Windows fungerar.',
    multicast: 'Multicast (224-239). Till en grupp mottagare.',
    broadcast: 'Broadcast till alla (255.255.255.255).',
    reserverad: 'Reserverad (240 och uppåt). Används inte.',
    ospecificerad: 'Ospecificerad (0.x). Till exempel 0.0.0.0 som en dator använder innan den har fått en adress.',
    ogiltig: 'Ogiltig.'
  };

  /* Vanliga masker, för snabbknapparna och tabellen. */
  var VANLIGA = [8, 16, 24, 25, 26, 27, 28, 29, 30];

  /* Gör om en binär adress till element där nätdelen (de första "prefix" bitarna) är färgad. */
  function binarRad(etikett, binar, prefix) {
    var bitar = binar.replace(/\./g, ''), delar = [], natText = '', vardText = '';
    for (var i = 0; i < 32; i++) {
      var tecken = bitar.charAt(i) + (i % 8 === 7 && i < 31 ? '.' : '');
      if (i < prefix) { natText += tecken; } else { vardText += tecken; }
    }
    delar.push(el('span', { class: 'natdel', text: natText }));
    delar.push(el('span', { class: 'vard', text: vardText }));
    return el('div', { class: 'rad' }, [el('span', { class: 'svag', text: (etikett + '            ').slice(0, 12) })].concat(delar));
  }

  function ruta(etikett, varde, forklaring) {
    return el('div', { class: 'ruta' }, [
      el('div', { class: 'etikett', text: etikett }),
      el('div', { class: 'varde', text: varde }),
      forklaring ? el('div', { class: 'svag liten', text: forklaring }) : null
    ]);
  }

  function heltal(tal) { return String(tal).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }    // 16777214 -> "16 777 214"

  LABB.raknare = function (rotElement) {
    var falt = el('input', { type: 'text', value: LABB.minne.las('raknare', '192.168.1.10/24'), spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Adress och mask' });
    var svar = el('div');

    function rakna() {
      LABB.tom(svar);
      var t = ip.tolka(falt.value);
      falt.classList.toggle('fel', !t);
      if (!t) {
        svar.appendChild(el('p', { class: 'svag', text: 'Skriv en adress och en mask, till exempel 192.168.1.10/24 eller 10.0.0.5 255.255.0.0' }));
        return;
      }
      LABB.minne.spara('raknare', falt.value.trim());
      var info = ip.info(t.ip, t.mask);
      svar.appendChild(el('div', { class: 'resultat' }, [
        ruta('Adress', info.ip, null),
        ruta('Mask', info.mask + '  (/' + info.prefix + ')', info.prefix + ' bitar nät, ' + (32 - info.prefix) + ' bitar för datorerna'),
        ruta('Nätadress', info.nat, 'Nätets namn. Alla bitar i värddelen är 0.'),
        ruta('Broadcast', info.broadcast, 'Till alla i nätet. Alla bitar i värddelen är 1.'),
        ruta('Första användbara', info.forsta, 'Ofta routerns adress.'),
        ruta('Sista användbara', info.sista, null),
        ruta('Antal datorer', heltal(info.vardar), info.prefix < 31 ? '2^' + (32 - info.prefix) + ' − 2 (nätadressen och broadcast räknas bort)' : 'Specialfall för länkar mellan två routrar'),
        ruta('Sorts adress', info.sort, SORTER[info.sort])
      ]));
      var nat = ip.binar(info.nat);
      svar.appendChild(el('div', { class: 'binar' }, [
        binarRad('Adress', info.binarIp, info.prefix),
        binarRad('Mask', info.binarMask, info.prefix),
        binarRad('Nätadress', nat, info.prefix),
        binarRad('Broadcast', ip.binar(info.broadcast), info.prefix)
      ]));
      svar.appendChild(el('p', { class: 'svag liten', style: 'margin-top:.5em', text: 'Färgat = nätdelen (där masken har ettor). Två adresser är i samma nät om de färgade bitarna är exakt lika. Resten är värddelen, den skiljer datorerna åt.' }));
    }
    falt.addEventListener('input', rakna);

    // Snabbknappar: byt bara masken
    var snabb = el('div', { class: 'knapprad', style: 'margin:0 0 1em' }, [el('span', { class: 'svag liten', text: 'Byt mask:' })].concat(VANLIGA.map(function (p) {
      return el('button', { type: 'button', class: 'knapp liten', text: '/' + p, onclick: function () {
        var t = ip.tolka(falt.value), adress = t ? t.ip : falt.value.trim().split(/[\s\/]/)[0];
        falt.value = adress + '/' + p;
        rakna();
      } });
    })));

    var tabell = el('table', { class: 'tabell', style: 'max-width:560px' }, [
      el('thead', [el('tr', [el('th', { text: 'Prefix' }), el('th', { text: 'Mask' }), el('th', { text: 'Datorer' }), el('th', { text: 'Typiskt' })])]),
      el('tbody', VANLIGA.map(function (p) {
        var typiskt = { 8: 'Klass A, stora företag', 16: 'Klass B', 24: 'Klass C, hemnät', 30: 'Länk mellan två routrar' }[p] || '';
        return el('tr', [el('td', { class: 'mono', text: '/' + p }), el('td', { class: 'mono', text: ip.maskFranPrefix(p) }),
                         el('td', { class: 'mono', text: heltal(ip.antalVardar(ip.maskFranPrefix(p))) }), el('td', { text: typiskt })]);
      }))
    ]);

    rotElement.appendChild(el('p', [el('a', { class: 'knapp', href: '#/', text: '← Till startsidan' })]));
    rotElement.appendChild(el('div', { class: 'overrad', text: 'Nätverkslabbet' }));
    rotElement.appendChild(el('h1', { text: 'Subnät-räknaren' }));
    rotElement.appendChild(el('p', { class: 'ingress', text: 'Skriv en IP-adress med mask. Allt räknas ut medan du skriver.' }));
    rotElement.appendChild(el('div', { class: 'inmatning' }, [falt]));
    rotElement.appendChild(snabb);
    rotElement.appendChild(svar);
    rotElement.appendChild(el('h3', { style: 'margin-top:1.4em', text: 'Vanliga masker' }));
    rotElement.appendChild(tabell);
    rotElement.appendChild(ovning());
    rakna();
  };

  /* ---------------- Övningen ---------------- */

  function slump(min, max) { return min + Math.floor(Math.random() * (max - min + 1)); }
  function valj(lista) { return lista[slump(0, lista.length - 1)]; }

  /* En slumpad privat adress. */
  function slumpAdress() {
    var sort = slump(1, 3);
    if (sort === 1) { return '192.168.' + slump(0, 20) + '.' + slump(1, 254); }
    if (sort === 2) { return '10.' + slump(0, 50) + '.' + slump(0, 255) + '.' + slump(1, 254); }
    return '172.' + slump(16, 31) + '.' + slump(0, 255) + '.' + slump(1, 254);
  }

  /* Hittar på en fråga. Ger {text, typ: 'val' eller 'skriv', alternativ, ratt, forklaring}. */
  function nyFraga() {
    var sort = slump(1, 4), prefix, adress, mask, info;
    if (sort === 1) {
      // Samma nät?
      prefix = valj([24, 24, 25, 26, 27, 28, 16]);
      mask = ip.maskFranPrefix(prefix);
      adress = slumpAdress();
      info = ip.info(adress, mask);
      var bas = ip.tillTal(info.nat), storlek = Math.pow(2, 32 - prefix);
      var annan = Math.random() < 0.5
        ? ip.tillText(bas + slump(1, storlek - 2))                                 // samma nät
        : ip.tillText(bas + storlek * valj([1, -1]) + slump(1, Math.min(storlek - 2, 200)));   // grannätet
      var samma = ip.sammaNat(adress, annan, mask);
      return {
        text: 'Är ' + adress + ' och ' + annan + ' i samma nät med masken ' + mask + ' (/' + prefix + ')?',
        typ: 'val', alternativ: ['Ja', 'Nej'], ratt: samma ? 'Ja' : 'Nej',
        forklaring: 'Nätadressen för ' + adress + ' är ' + info.nat + ' och för ' + annan + ' är den ' + ip.nat(annan, mask) + '. ' + (samma ? 'Samma, alltså samma nät.' : 'Olika, alltså olika nät: trafiken måste gå via en router.')
      };
    }
    if (sort === 2) {
      prefix = valj([24, 25, 26, 27, 28, 29, 16, 20]);
      adress = slumpAdress();
      info = ip.info(adress, ip.maskFranPrefix(prefix));
      return {
        text: 'Vilken nätadress har ' + adress + '/' + prefix + '?', typ: 'skriv', ratt: info.nat,
        forklaring: 'Masken /' + prefix + ' är ' + info.mask + '. Nollställ alla bitar i värddelen: ' + info.nat + '. Broadcast är ' + info.broadcast + '.'
      };
    }
    if (sort === 3) {
      prefix = valj([24, 25, 26, 27, 28, 29, 30, 23, 22]);
      var antal = ip.antalVardar(ip.maskFranPrefix(prefix));
      return {
        text: 'Hur många datorer får plats i ett nät med /' + prefix + ' (' + ip.maskFranPrefix(prefix) + ')?', typ: 'skriv', ratt: String(antal),
        forklaring: (32 - prefix) + ' bitar för datorerna ger 2^' + (32 - prefix) + ' = ' + (antal + 2) + ' adresser. Minus nätadressen och broadcast = ' + antal + '.'
      };
    }
    var exempel = valj([
      ['169.254.' + slump(1, 254) + '.' + slump(1, 254), 'apipa'], ['127.0.0.1', 'loopback'], [slumpAdress(), 'privat'],
      [valj(['8.8.8.8', '93.184.216.34', '85.24.10.2', '1.1.1.1', '172.217.' + slump(0, 255) + '.' + slump(1, 254)]), 'publik'],
      ['172.' + valj([15, 32]) + '.' + slump(0, 255) + '.' + slump(1, 254), 'publik']
    ]);
    return {
      text: 'Vilken sorts adress är ' + exempel[0] + '?', typ: 'val', alternativ: ['privat', 'publik', 'apipa', 'loopback'], ratt: exempel[1],
      forklaring: SORTER[exempel[1]] + (exempel[0].indexOf('172.') === 0 && exempel[1] === 'publik' ? ' Det privata 172-nätet är bara 172.16 till 172.31.' : '')
    };
  }

  function ovning() {
    var poang = { ratt: 0, alla: 0 };
    var ruta = el('div', { class: 'ovning kort' });
    var poangText = el('span', { class: 'chip' });
    var fragaRuta = el('div');

    function visaFraga(flytta) {
      var f = nyFraga(), besvarad = false;
      LABB.tom(fragaRuta);
      var resultat = el('div', { class: 'meddelande' });
      function svara(svar) {
        if (besvarad) { return; }
        besvarad = true;
        var ratt = String(svar).trim().toLowerCase() === f.ratt.toLowerCase();
        poang.alla++;
        if (ratt) { poang.ratt++; }
        poangText.textContent = poang.ratt + ' av ' + poang.alla + ' rätt';
        resultat.className = 'meddelande ' + (ratt ? 'bra' : 'varning');
        resultat.textContent = (ratt ? 'Rätt! ' : 'Inte riktigt. Rätt svar: ' + f.ratt + '. ') + f.forklaring;
        nasta.hidden = false;
        nasta.focus();
      }
      var nasta = el('button', { type: 'button', class: 'knapp primar', text: 'Nästa fråga →', hidden: true, onclick: function () { visaFraga(true); } });
      fragaRuta.appendChild(el('p', { class: 'fragetext', text: f.text }));
      if (f.typ === 'val') {
        fragaRuta.appendChild(el('div', { class: 'svarsval' }, f.alternativ.map(function (a) {
          return el('button', { type: 'button', class: 'knapp', text: a, onclick: function () { svara(a); } });
        })));
      } else {
        var falt = el('input', { type: 'text', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Ditt svar' });
        // preventDefault: annars "klickar" samma Enter-tryck på Nästa-knappen, som just fick fokus
        falt.addEventListener('keydown', function (h) { if (h.key === 'Enter') { h.preventDefault(); svara(falt.value); } });
        fragaRuta.appendChild(el('div', { class: 'svarsval' }, [falt, el('button', { type: 'button', class: 'knapp', text: 'Svara', onclick: function () { svara(falt.value); } })]));
        if (flytta === true) { setTimeout(function () { falt.focus({ preventScroll: true }); }, 0); }   // inte vid första frågan
      }
      fragaRuta.appendChild(resultat);
      fragaRuta.appendChild(el('div', { class: 'knapprad' }, [nasta]));
    }

    poangText.textContent = '0 av 0 rätt';
    ruta.appendChild(el('h3', [el('span', { text: 'Öva  ' }), poangText]));
    ruta.appendChild(el('p', { class: 'svag liten', text: 'Försök räkna i huvudet först. Fusk är tillåtet: räknaren ovanför finns kvar.' }));
    ruta.appendChild(fragaRuta);
    visaFraga(false);
    return ruta;
  }
})(typeof window !== 'undefined' ? window : globalThis);
