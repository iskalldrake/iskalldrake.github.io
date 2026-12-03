/* ============================================================
   paneler.js  –  enhetspanelen under kartan
   ============================================================
   När du klickar på en enhet på kartan visas den här panelen.
   Den har flikar, och vilka flikar som finns beror på enheten:

     Terminal       dator och server: skriv kommandon som i Windows
     Webbläsare     dator: öppna webbsidor
     Inställningar  IP-adress, ström, kablar, routerns DHCP/NAT/brandvägg ...
     Tabeller       vad enheten har lärt sig: ARP, rutter, DNS-cache, MAC-tabell

     var panel = new LABB.Enhetspanel(element, app);
     panel.visa(enhet);        // byt till en annan enhet
     panel.uppdatera();        // anropas efter varje steg i nätet

   "app" är det som app.js skickar in. Panelen använder:
     app.nat()            nätet som visas just nu
     app.notera(sak)      sparar något du gjorde (för rundturen)
     app.andrat()         något ändrades: rita om kartan
     app.pausad()         är nätet pausat?
     app.bygg             true i "Bygg eget": då går det att lägga till och ta bort saker

   Terminalen och webbläsaren sparas per enhet, så att det du
   skrev finns kvar när du klickar dig tillbaka.
   ============================================================ */
(function (rot) {
  'use strict';
  var LABB = rot.LABB = rot.LABB || {};
  var el = LABB.el, ip = LABB.ip;

  /* ---------------- Små hjälpare ---------------- */

  function rubrik(text) { return el('h4', { text: text }); }
  function sektion(titel, barn) { return el('div', { class: 'sektion' }, [rubrik(titel)].concat(barn)); }
  function falt(varde, platshallare) { return el('input', { type: 'text', value: varde || '', placeholder: platshallare || '', spellcheck: 'false', autocomplete: 'off' }); }
  function knapp(text, vad, klass) { return el('button', { type: 'button', class: 'knapp ' + (klass || ''), text: text, onclick: vad }); }

  /* Ett meddelande under ett formulär: grönt när det gick bra, rött när något var fel. */
  function besked(ruta, text, bra) {
    LABB.tom(ruta);
    ruta.className = 'meddelande ' + (bra ? 'bra' : 'varning');
    ruta.textContent = text;
  }

  /* "8.8.8.8, 1.1.1.1" -> ['8.8.8.8', '1.1.1.1'] */
  /* Gör om en MAC-adress till labbets form: 02:AB:00:00:00:05. Godtar också Windows-formen 02-ab-00-00-00-05.
     Ger '' om texten inte är en MAC-adress. (v2) */
  function macForm(text) {
    var t = String(text || '').trim().toUpperCase().replace(/-/g, ':');
    return /^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(t) ? t : '';
  }
  /* Är texten ett namn som server.lan? (för CNAME-poster, v2) */
  function arNamn(text) { return /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/i.test(String(text || '')); }
  /* Vilken enhet har den här MAC-adressen? Ger namnet, eller ''. */
  function vemHarMac(nat, mac) {
    var hittad = '';
    nat.enheter.forEach(function (e) { (e.granssnitt || []).forEach(function (gr) { if (gr.mac === mac) { hittad = e.namn; } }); });
    return hittad;
  }

  function lista(text) { return String(text || '').split(/[\s,;]+/).filter(function (x) { return x; }); }

  /* En enkel tabell. rader = [[cell, cell], ...] */
  function tabell(rubriker, rader, tomText) {
    if (!rader.length) { return el('p', { class: 'svag liten', text: tomText || '(tom)' }); }
    return el('table', { class: 'tabell' }, [
      el('thead', [el('tr', rubriker.map(function (r) { return el('th', { text: r }); }))]),
      el('tbody', rader.map(function (rad) {
        return el('tr', rad.map(function (cell) { return el('td', { class: 'mono', text: cell === undefined || cell === null ? '' : String(cell) }); }));
      }))
    ]);
  }

  /* Vem sitter i andra änden av kabeln? "Switch, Port 3" */
  function andraAnden(nat, port) {
    var andra = nat.motpart(port);
    return andra ? andra.enhet.namn + ', ' + andra.port.namn : '';
  }

  /* ============================================================
     TERMINALEN
     ============================================================ */

  var PROMPT = 'C:\\>';

  function Terminal(enhet, app) {
    var self = this;
    this.enhet = enhet;
    this.app = app;
    this.historik = [];          // det du har skrivit, för pil upp och pil ner
    this.plats = 0;
    this.jobb = null;            // kommandot som körs just nu

    this.utdata = el('div');
    this.status = el('div', { class: 'rad svag', hidden: true });
    this.prompt = el('span', { class: 'prompt', text: PROMPT + ' ' });
    this.inmatning = el('input', { type: 'text', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Kommando' });
    this.inrad = el('div', { class: 'inmatning' }, [this.prompt, this.inmatning]);
    this.element = el('div', { class: 'terminal', role: 'log' }, [this.utdata, this.status, this.inrad]);

    // Klick var som helst i terminalen sätter markören i inmatningen (men inte om du markerar text för att kopiera).
    this.element.addEventListener('mouseup', function () {
      if (!String(rot.getSelection ? rot.getSelection() : '')) { self.inmatning.focus(); }
    });
    this.inmatning.addEventListener('keydown', function (h) { self.tangent(h); });

    this.skriv('Kommandotolken på ' + enhet.namn + ' (som i Windows).', 'svag');
    this.skriv('Skriv help för att se alla kommandon. Pil upp = förra kommandot, Ctrl+C = avbryt.', 'svag');
    this.skriv('');
  }

  Terminal.prototype.skriv = function (text, klass) {
    this.utdata.appendChild(el('div', { class: 'rad' + (klass ? ' ' + klass : ''), text: text }));
    // Max 1500 rader, annars blir sidan seg efter en lång stund.
    while (this.utdata.childNodes.length > 1500) { this.utdata.removeChild(this.utdata.firstChild); }
    this.element.scrollTop = this.element.scrollHeight;
  };

  Terminal.prototype.tangent = function (h) {
    var self = this;
    if (h.key === 'Enter') {
      h.preventDefault();
      if (this.jobb) { return; }                   // ett kommando körs redan
      var rad = this.inmatning.value;
      this.inmatning.value = '';
      this.kor(rad);
    } else if (h.key === 'ArrowUp' || h.key === 'ArrowDown') {
      if (!this.historik.length) { return; }
      h.preventDefault();
      this.plats += h.key === 'ArrowUp' ? -1 : 1;
      this.plats = Math.max(0, Math.min(this.historik.length, this.plats));
      this.inmatning.value = this.historik[this.plats] || '';
      setTimeout(function () { self.inmatning.setSelectionRange(self.inmatning.value.length, self.inmatning.value.length); }, 0);
    } else if ((h.key === 'c' || h.key === 'C') && h.ctrlKey) {
      if (String(rot.getSelection ? rot.getSelection() : '')) { return; }     // markerad text: vanlig kopiering
      h.preventDefault();
      if (this.jobb) { this.jobb.avbryt(); }
      else { this.skriv(PROMPT + ' ' + this.inmatning.value + '^C', 'kommando'); this.inmatning.value = ''; }
    } else if ((h.key === 'l' || h.key === 'L') && h.ctrlKey) {
      h.preventDefault();
      LABB.tom(this.utdata);
    }
  };

  Terminal.prototype.kor = function (rad) {
    var self = this;
    this.skriv(PROMPT + ' ' + rad, 'kommando');
    if (rad.trim()) {
      if (this.historik[this.historik.length - 1] !== rad) { this.historik.push(rad); }
      this.app.notera({ enhet: this.enhet.namn, rad: rad });
    }
    this.plats = this.historik.length;
    if (!rad.trim()) { return; }
    if (!this.enhet.pa) {
      this.skriv('(' + this.enhet.namn + ' är avstängd. Slå på den under fliken Inställningar.)', 'svag');
      return;
    }
    this.app.kommandoStartat(this.enhet, rad);
    this.inrad.hidden = true;
    var klart = false;
    var jobb = LABB.kor(this.enhet, rad, function (text) { self.skriv(text); }, function () {
      klart = true;
      self.jobb = null;
      self.inrad.hidden = false;
      self.status.hidden = true;
      self.skriv('');
      if (self.element.isConnected) { self.inmatning.focus(); }
    });
    if (jobb.rensa) { LABB.tom(this.utdata); }
    if (!klart) { this.jobb = jobb; }
    this.uppdatera();
    this.app.andrat();
  };

  /* Visar en rad om nätet är pausat, så att man förstår varför inget händer. */
  Terminal.prototype.uppdatera = function () {
    if (!this.jobb) { this.status.hidden = true; return; }
    var nere = this.element.scrollHeight - this.element.scrollTop - this.element.clientHeight < 60;
    this.status.hidden = false;
    this.status.textContent = this.app.pausad()
      ? '⏸ Nätet är pausat. Tryck ▶ eller Steg uppe till höger, så åker paketen. (Ctrl+C avbryter)'
      : '… väntar på svar från nätet (Ctrl+C avbryter)';
    if (nere) { this.element.scrollTop = this.element.scrollHeight; }      // följ med nedåt
  };

  /* ============================================================
     WEBBLÄSAREN
     ============================================================ */

  var FELSIDOR = {
    ERR_INTERNET_DISCONNECTED: 'Ingen internetanslutning',
    DNS_PROBE_FINISHED_NXDOMAIN: 'Det gick inte att hitta serverns IP-adress',
    DNS_PROBE_FINISHED_NO_INTERNET: 'Det gick inte att slå upp namnet',
    ERR_CONNECTION_TIMED_OUT: 'Det tog för lång tid att svara',
    ERR_CONNECTION_REFUSED: 'Anslutningen nekades',
    ERR_ADDRESS_UNREACHABLE: 'Det går inte att nå webbplatsen',
    ERR_INVALID_URL: 'Ogiltig adress'
  };

  function Webblasare(enhet, app) {
    var self = this;
    this.enhet = enhet;
    this.app = app;
    this.vantar = false;
    this.adress = el('input', { type: 'text', value: 'www.exempel.se', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Adress' });
    this.adress.addEventListener('keydown', function (h) { if (h.key === 'Enter') { self.ga(self.adress.value); } });
    this.gaKnapp = knapp('Gå', function () { self.ga(self.adress.value); }, 'primar');
    this.bokmarken = el('div', { class: 'knapprad', style: 'margin:0' });
    this.sida = el('div', { class: 'sida' }, [el('p', { class: 'svag', text: 'Skriv en adress och tryck Gå. Sidan hämtas på riktigt genom nätet: först DNS, sedan TCP-handskakning, sedan själva sidan.' })]);
    this.element = el('div', { class: 'webblasare' }, [
      el('div', { class: 'adressfalt', style: 'flex-wrap:wrap' }, [this.adress, this.gaKnapp, this.bokmarken]),
      this.sida
    ]);
    this.ritaBokmarken();
  }

  Webblasare.prototype.ritaBokmarken = function () {
    var self = this, nat = this.app.nat();
    var adresser = ['www.exempel.se', 'http://www.exempel.se', 'www.kattbilder.se', 'router.lan'];
    var harIntranat = nat.enheter.some(function (e) { return e.dnsServer && e.dnsServer.poster && e.dnsServer.poster['intranet.lan']; });
    if (harIntranat) { adresser.push('intranet.lan'); }
    LABB.tom(this.bokmarken);
    adresser.forEach(function (a) {
      self.bokmarken.appendChild(knapp(a, function () { self.adress.value = a; self.ga(a); }, 'liten'));
    });
  };

  Webblasare.prototype.ga = function (adress) {
    var self = this;
    if (this.vantar || !adress.trim()) { return; }
    if (!this.enhet.pa) {
      this.visa(el('div', { class: 'sida felsida' }, [el('h2', { text: 'Datorn är avstängd' })]));
      return;
    }
    this.vantar = true;
    this.gaKnapp.disabled = true;
    this.visa(el('div', { class: 'sida' }, [
      el('p', { text: 'Ansluter till ' + adress + ' …' }),
      el('p', { class: 'svag liten', text: this.app.pausad() ? '⏸ Nätet är pausat. Tryck ▶ eller Steg så åker paketen.' : 'Titta på kartan: först DNS (blått), sedan TCP (orange).' })
    ]));
    this.app.kommandoStartat(this.enhet, 'webbläsaren: ' + adress);
    LABB.surfa(this.enhet, adress, function (r) {
      self.vantar = false;
      self.gaKnapp.disabled = false;
      self.app.notera({ surfa: adress, ok: !!r.ok });
      if (r.ok) {
        var a = r.adress;
        self.visa(el('div', { class: 'sida webbsida' }, [
          el('p', { class: 'liten', style: 'color:#6a7388;font-family:var(--mono)', text: (a.schema === 'https' ? '🔒 ' : '⚠ Inte säker  ') + a.schema + '://' + a.host + a.sokvag + '   (' + r.ip + ')' }),
          el('h2', { text: r.titel || a.host }),
          el('p', { text: r.text || '' })
        ]));
      } else {
        self.visa(el('div', { class: 'sida felsida' }, [
          el('h2', { text: FELSIDOR[r.fel] || 'Sidan kunde inte visas' }),
          el('p', { text: r.text || '' }),
          r.ip ? el('p', { class: 'svag liten', text: 'Namnet gick att slå upp: ' + r.ip }) : null,
          el('p', { class: 'svag liten', text: 'Tips: gå igenom minnesregeln i terminalen. ipconfig, ping, nslookup och tnc berättar var det tar stopp.' }),
          el('p', { class: 'felkod', text: r.fel })
        ]));
      }
      self.app.andrat();
    });
    this.app.andrat();
  };

  Webblasare.prototype.visa = function (innehall) {
    var ny = innehall;
    this.element.replaceChild(ny, this.sida);
    this.sida = ny;
  };

  /* ============================================================
     PANELEN
     ============================================================ */

  function Enhetspanel(element, app) {
    this.element = element;
    this.app = app;
    this.enhet = null;
    this.flik = null;
    this.terminaler = {};       // enhetens id -> Terminal
    this.webblasare = {};
    this.senastRitad = 0;
    this.visa(null);
  }

  /* Vilka flikar enheten har. */
  Enhetspanel.prototype.flikar = function (e) {
    if (!e) { return []; }
    if (e.typ === 'switch') { return ['Inställningar', 'Tabeller']; }
    if (e.last) { return ['Inställningar', 'Tabeller']; }      // leverantörens: bara titta
    if (e.typ === 'dator') { return ['Terminal', 'Webbläsare', 'Inställningar', 'Tabeller']; }
    if (e.typ === 'server') { return ['Terminal', 'Inställningar', 'Tabeller']; }
    return ['Inställningar', 'Tabeller'];                       // router och skrivare
  };

  Enhetspanel.prototype.visa = function (enhet, flik) {
    var self = this;
    var byte = enhet !== this.enhet;
    this.enhet = enhet;
    var flikar = this.flikar(enhet);
    if (flik) { this.flik = flik; }
    else if (byte || flikar.indexOf(this.flik) === -1) { this.flik = flikar[0]; }
    LABB.tom(this.element);

    if (!enhet) {
      this.element.appendChild(el('div', { class: 'flikar' }, [el('span', { class: 'rubriknamn', text: 'Ingen enhet vald' })]));
      this.element.appendChild(el('div', { class: 'flikinnehall' }, [el('p', { class: 'tomt', text: 'Klicka på en dator, switch eller router på kartan.' })]));
      return;
    }

    var huvud = el('div', { class: 'flikar', role: 'tablist' }, [
      el('span', { class: 'rubriknamn', text: (LABB.SORTNAMN[enhet.typ] || '') + ' ' + enhet.namn + (enhet.pa ? '' : ' (avstängd)') })
    ]);
    flikar.forEach(function (namn) {
      huvud.appendChild(el('button', { type: 'button', role: 'tab', class: 'flik' + (namn === self.flik ? ' vald' : ''), text: namn,
                                        'aria-selected': namn === self.flik ? 'true' : 'false',
                                        onclick: function () { self.visa(enhet, namn); } }));
    });
    this.element.appendChild(huvud);

    var innehall = el('div', { class: 'flikinnehall' });
    this.innehall = innehall;
    this.element.appendChild(innehall);

    if (this.flik === 'Terminal') {
      innehall.className = 'flikinnehall tat';
      var t = this.terminaler[enhet.id] || (this.terminaler[enhet.id] = new Terminal(enhet, this.app));
      innehall.appendChild(t.element);
      t.uppdatera();
      t.element.scrollTop = t.element.scrollHeight;
      setTimeout(function () { if (t.inrad.hidden === false) { t.inmatning.focus({ preventScroll: true }); } }, 0);
    } else if (this.flik === 'Webbläsare') {
      innehall.className = 'flikinnehall tat';
      var w = this.webblasare[enhet.id] || (this.webblasare[enhet.id] = new Webblasare(enhet, this.app));
      w.ritaBokmarken();
      innehall.appendChild(w.element);
    } else if (this.flik === 'Inställningar') {
      this.ritaInstallningar(innehall);
    } else {
      this.ritaTabeller(innehall);
    }
  };

  /* Körs efter varje steg i nätet. Ritar bara om det som inte går att skriva i
     (tabellerna), så att det du håller på att fylla i inte försvinner. */
  Enhetspanel.prototype.uppdatera = function () {
    var e = this.enhet;
    if (!e) { return; }
    if (this.terminaler[e.id]) { this.terminaler[e.id].uppdatera(); }
    if (this.flik === 'Tabeller') {
      var nu = Date.now();
      if (nu - this.senastRitad < 250) { return; }     // högst fyra gånger i sekunden
      this.senastRitad = nu;
      var skrollat = this.innehall.scrollTop;
      LABB.tom(this.innehall);
      this.ritaTabeller(this.innehall);
      this.innehall.scrollTop = skrollat;
    }
  };

  /* Glöm terminaler och webbläsare (när ett nytt uppdrag startar). */
  Enhetspanel.prototype.nollstall = function () {
    this.terminaler = {};
    this.webblasare = {};
    this.enhet = null;
    this.visa(null);
  };

  /* Något ändrades i inställningarna: rita om kartan, och panelen om det behövs. */
  Enhetspanel.prototype.andrat = function (ritaOm) {
    this.app.andrat();
    if (ritaOm) { this.visa(this.enhet, this.flik); }
  };

  /* ============================================================
     INSTÄLLNINGAR
     ============================================================ */

  Enhetspanel.prototype.ritaInstallningar = function (ruta) {
    var e = this.enhet;
    if (e.last) {
      ruta.appendChild(el('p', { class: 'lastinfo', text: 'Den här enheten tillhör internetleverantören. Du kan titta, men inte ändra något. Felet finns alltid någon annanstans!' }));
    }
    if (this.app.bygg && !e.last) { ruta.appendChild(this.delNamn()); }
    ruta.appendChild(this.delStrom());
    if (e.typ === 'router') {
      ruta.appendChild(this.delRouterKort());
      ruta.appendChild(this.delRouterNat());
      ruta.appendChild(this.delDhcpServer());
      ruta.appendChild(this.delDnsServer());
      ruta.appendChild(this.delPortVidare());
      ruta.appendChild(this.delBrandvagg());
      ruta.appendChild(this.delRutter());
    } else if (e.typ !== 'switch') {
      ruta.appendChild(this.delIpv4());
      if (e.typ === 'server') { ruta.appendChild(this.delDnsServer()); ruta.appendChild(this.delWebb()); }
      if (e.typ === 'dator' || e.typ === 'server') { ruta.appendChild(this.delPing()); }
      if (e.typ === 'dator') { ruta.appendChild(this.delHosts()); }
    }
    ruta.appendChild(this.delKablar());
    if (this.app.bygg && !e.last) {
      var self = this;
      ruta.appendChild(sektion('Ta bort', [
        el('p', { class: 'svag liten', text: 'Tar bort enheten och alla kablar som sitter i den.' }),
        knapp('Ta bort ' + e.namn, function () { self.app.taBort(e); }, 'fara')
      ]));
    }
    // Leverantörens enheter: allt syns, men inget går att ändra.
    if (e.last) {
      Array.prototype.forEach.call(ruta.querySelectorAll('input, select, button'), function (x) { x.disabled = true; });
    }
  };

  /* ---- Namn (bara i Bygg eget) ---- */
  Enhetspanel.prototype.delNamn = function () {
    var self = this, e = this.enhet, namn = falt(e.namn), ut = el('div');
    return sektion('Namn', [
      el('div', { class: 'knapprad', style: 'margin:0' }, [namn, knapp('Byt namn', function () {
        var nytt = namn.value.trim();
        if (!nytt) { return besked(ut, 'Namnet får inte vara tomt.'); }
        if (self.app.nat().enheter.some(function (x) { return x !== e && x.namn.toLowerCase() === nytt.toLowerCase(); })) {
          return besked(ut, 'Det finns redan en enhet som heter ' + nytt + '.');
        }
        e.namn = nytt;
        self.andrat(true);
      })]), ut
    ]);
  };

  /* ---- Ström ---- */
  Enhetspanel.prototype.delStrom = function () {
    var self = this, e = this.enhet, nat = this.app.nat();
    return sektion('Ström', [
      el('div', { class: 'knapprad', style: 'margin:0' }, [
        el('span', { class: e.pa ? 'bra' : 'varning', text: e.pa ? '● Påslagen' : '○ Avstängd' }),
        knapp(e.pa ? 'Stäng av' : 'Slå på', function () {
          nat.strom(e, !e.pa);
          self.app.notera({ strom: e.namn, pa: e.pa });
          self.andrat(true);
        }, e.pa ? '' : 'primar')
      ]),
      el('p', { class: 'svag liten', style: 'margin:.4em 0 0', text: 'När en enhet startas om glömmer den allt den har lärt sig (ARP, MAC-tabell, DNS-cache).' })
    ]);
  };

  /* ---- IPv4 som i Windows ---- */
  Enhetspanel.prototype.delIpv4 = function () {
    var self = this, e = this.enhet, gr = e.granssnitt[0];
    var auto = el('input', { type: 'radio', name: 'ipval-' + e.id, checked: e.dhcpKlient });
    var fast = el('input', { type: 'radio', name: 'ipval-' + e.id, checked: !e.dhcpKlient });
    var adress = falt(gr.ip, '192.168.1.50'), mask = falt(gr.mask, '255.255.255.0'), gw = falt(e.gateway, '192.168.1.1');
    var dns1 = falt(e.dns[0], '192.168.1.1'), dns2 = falt(e.dns[1], '');
    var ut = el('div');
    var falten = [adress, mask, gw, dns1, dns2];
    function las() { falten.forEach(function (f) { f.disabled = auto.checked; }); }
    auto.addEventListener('change', las);
    fast.addEventListener('change', las);
    las();

    function spara() {
      falten.forEach(function (f) { f.classList.remove('fel'); });
      if (auto.checked) {
        e.sattDhcp(true);
        self.app.notera({ installning: e.namn, dhcp: true });
        besked(ut, 'Klart. Datorn ber nu om en adress med DHCP (Discover, Offer, Request, Ack). Titta på kartan.', true);
        self.andrat(false);
        return;
      }
      var fel = [];
      if (!ip.giltig(adress.value.trim())) { fel.push('IP-adressen'); adress.classList.add('fel'); }
      if (!ip.giltigMask(mask.value.trim())) { fel.push('nätmasken'); mask.classList.add('fel'); }
      if (gw.value.trim() && !ip.giltig(gw.value.trim())) { fel.push('gatewayn'); gw.classList.add('fel'); }
      [dns1, dns2].forEach(function (d) { if (d.value.trim() && !ip.giltig(d.value.trim())) { fel.push('DNS-servern'); d.classList.add('fel'); } });
      if (fel.length) { return besked(ut, 'Det här går inte att tolka: ' + fel.join(', ') + '. En adress skrivs som fyra tal 0-255 med punkter, till exempel 192.168.1.50.'); }
      var a = adress.value.trim(), m = mask.value.trim(), g = gw.value.trim();
      e.sattStatisk(a, m, g, [dns1.value.trim(), dns2.value.trim()].filter(function (x) { return x; }));
      self.app.notera({ installning: e.namn, ip: a });
      var varning = [];
      var info = ip.info(a, m);
      if (info && (a === info.nat || a === info.broadcast) && info.prefix < 31) { varning.push('Obs: ' + a + ' är ' + (a === info.nat ? 'nätadressen' : 'broadcastadressen') + ' i nätet och kan inte användas av en enhet.'); }
      if (g && !ip.sammaNat(a, g, m)) { varning.push('Obs: gatewayn ligger inte i samma nät som adressen (med den här masken). Då går den inte att nå.'); }
      besked(ut, varning.length ? 'Sparat. ' + varning.join(' ') : 'Sparat. Datorn har nu en fast adress.', !varning.length);
      self.andrat(false);
    }

    var form = el('div', { class: 'formular' }, [
      el('label', { class: 'val hel' }, [auto, ' Obtain an IP address automatically (DHCP)']),
      el('label', { class: 'val hel' }, [fast, ' Use the following IP address:']),
      el('label', { text: 'IP address' }), adress,
      el('label', { text: 'Subnet mask' }), mask,
      el('label', { text: 'Default gateway' }), gw,
      el('label', { text: 'Preferred DNS server' }), dns1,
      el('label', { text: 'Alternate DNS server' }), dns2
    ]);
    var status = e.dhcpKlient
      ? 'Just nu: ' + (gr.ip ? gr.ip + ' / ' + gr.mask + ' från DHCP' + (e.dhcp && e.dhcp.server ? ' (' + e.dhcp.server + ')' : '') + (e.dhcp && e.dhcp.lage === 'apipa' ? ' (APIPA, ingen DHCP-server svarade)' : '') : 'ingen adress än')
      : 'Just nu: fast adress ' + (gr.ip || '(ingen)');
    return sektion('IPv4 (Internet Protocol Version 4)', [
      el('p', { class: 'svag liten', text: status + '. Fälten är på engelska, precis som i Windows.' }),
      form,
      el('div', { class: 'knapprad' }, [knapp('OK', spara, 'primar')]),
      ut
    ]);
  };

  /* ---- Svara på ping (datorns egen brandvägg) ---- */
  Enhetspanel.prototype.delPing = function () {
    var self = this, e = this.enhet;
    var ruta = el('input', { type: 'checkbox', checked: e.svararPaPing, onchange: function () { e.svararPaPing = ruta.checked; self.andrat(false); } });
    // Regler för inkommande TCP (v2). Samma lista som routerns brandvägg (e.blockera), men här
    // stoppas bara NYA anslutningar in till just den här enheten.
    var regler = e.blockera.filter(function (r) { return r.proto === 'TCP'; }).map(function (r) {
      return el('div', { class: 'portrad' }, [
        el('span', { class: 'pnamn', text: 'Blockera TCP ' + (r.port ? 'port ' + r.port : '(alla portar)') + ' in' }),
        el('span', { class: 'svag liten', text: LABB.portNamn(r.port) }),
        knapp('Ta bort', function () {
          e.blockera.splice(e.blockera.indexOf(r), 1);
          self.app.notera({ installning: e.namn, brandvagg: true });
          self.andrat(true);
        }, 'liten')
      ]);
    });
    var port = el('input', { type: 'number', min: '1', max: '65535', placeholder: 'port', style: 'width:6.5em' });
    var ut = el('div');
    return sektion('Brandväggen på ' + e.namn, [
      el('label', { class: 'val' }, [ruta, ' Svara på ping (ICMP echo request)']),
      el('p', { class: 'svag liten', style: 'margin:.3em 0 .6em', text: 'Windows svarar ofta inte på ping från andra nät. Det betyder inte att datorn är nere.' }),
      el('b', { class: 'liten', text: 'Blockerade portar in (inbound rules)' }),
      regler.length ? el('div', { class: 'portlista', style: 'margin-top:.3em' }, regler) : el('p', { class: 'svag liten', style: 'margin:.2em 0', text: 'Inga regler. Alla portar som ett program lyssnar på går att nå.' }),
      el('div', { class: 'knapprad' }, [port, knapp('Blockera porten', function () {
        var nr = parseInt(port.value, 10);
        if (!(nr >= 1 && nr <= 65535)) { return besked(ut, 'Porten ska vara ett tal mellan 1 och 65535.'); }
        e.blockera.push({ proto: 'TCP', port: nr });
        self.app.notera({ installning: e.namn, brandvagg: true });
        self.andrat(true);
      }, 'liten')]),
      ut
    ]);
  };

  /* ---- hosts-filen (v2) ---- */
  Enhetspanel.prototype.delHosts = function () {
    var self = this, e = this.enhet, ut = el('div');
    var rader = Object.keys(e.hosts || {}).map(function (n) { return e.hosts[n] + '    ' + n; });
    var ruta = el('textarea', { rows: 4, spellcheck: 'false', class: 'mono', style: 'width:100%;max-width:420px;font-size:.85rem',
                                placeholder: '# Tom fil. En rad per namn:  192.168.1.20    skrivare.lan' });
    ruta.value = rader.join('\n');
    function spara() {
      var nya = {}, fel = [];
      ruta.value.split(/\r?\n/).forEach(function (rad, nr) {
        rad = rad.replace(/#.*$/, '').trim();                    // allt efter # är en kommentar
        if (!rad) { return; }
        var delar = rad.split(/\s+/);
        if (delar.length < 2 || !ip.giltig(delar[0])) { fel.push('rad ' + (nr + 1)); return; }
        delar.slice(1).forEach(function (n) { nya[n.toLowerCase()] = delar[0]; });
      });
      if (fel.length) { return besked(ut, 'Kontrollera ' + fel.join(', ') + '. Varje rad ska vara: IP-adress, mellanslag, namn.'); }
      e.hosts = nya;
      self.app.notera({ installning: e.namn, hosts: true });
      besked(ut, Object.keys(nya).length ? 'Sparat. Namnen ovan slås inte upp i DNS på den här datorn.' : 'Sparat. Filen är tom, så alla namn slås upp med DNS.', true);
      self.andrat(false);
    }
    return sektion('hosts-filen (C:\\Windows\\System32\\drivers\\etc\\hosts)', [
      el('p', { class: 'svag liten', text: 'Läses FÖRE DNS. Står ett namn här frågar datorn ingen DNS-server. nslookup bryr sig inte om filen. Samma som type hosts i terminalen.' }),
      ruta,
      el('div', { class: 'knapprad' }, [knapp('Spara', spara, 'primar')]),
      ut
    ]);
  };

  /* ---- Routerns nätverkskort ---- */
  Enhetspanel.prototype.delRouterKort = function () {
    var self = this, e = this.enhet, ut = el('div');
    var rader = e.granssnitt.map(function (gr) {
      return { gr: gr, ip: falt(gr.ip, '(ingen adress)'), mask: falt(gr.mask, '255.255.255.0') };
    });
    var gw = falt(e.gateway, '(ingen)');
    function spara() {
      var fel = [];
      rader.forEach(function (r) {
        r.ip.classList.remove('fel'); r.mask.classList.remove('fel');
        var a = r.ip.value.trim(), m = r.mask.value.trim();
        if (a && !ip.giltig(a)) { fel.push(r.gr.namn + ': adressen'); r.ip.classList.add('fel'); }
        if (a && !ip.giltigMask(m)) { fel.push(r.gr.namn + ': masken'); r.mask.classList.add('fel'); }
      });
      if (gw.value.trim() && !ip.giltig(gw.value.trim())) { fel.push('gatewayn'); }
      if (fel.length) { return besked(ut, 'Kontrollera ' + fel.join(', ') + '.'); }
      rader.forEach(function (r) {
        var a = r.ip.value.trim();
        if (a !== r.gr.ip || r.mask.value.trim() !== r.gr.mask) { e.sattKort(r.gr.nr, a, a ? r.mask.value.trim() : ''); }
      });
      e.gateway = gw.value.trim();
      self.app.notera({ installning: e.namn });
      besked(ut, 'Sparat.', true);
      self.andrat(false);
    }
    var tab = el('table', { class: 'tabell' }, [
      el('thead', [el('tr', [el('th', { text: 'Kort' }), el('th', { text: 'MAC-adress' }), el('th', { text: 'IP-adress' }), el('th', { text: 'Mask' })])]),
      el('tbody', rader.map(function (r) {
        return el('tr', [el('td', { text: r.gr.namn }), el('td', { class: 'mono', text: r.gr.mac }), el('td', [r.ip]), el('td', [r.mask])]);
      }))
    ]);
    var delar = [
      el('p', { class: 'svag liten', text: 'En router har ett nätverkskort per nät. Varje kort har en egen adress i sitt nät. Det är den adressen som datorerna i nätet ska ha som gateway.' }),
      tab,
      el('div', { class: 'formular', style: 'margin-top:.6em' }, [el('label', { text: 'Default gateway (vidare ut)' }), gw]),
      el('div', { class: 'knapprad' }, [knapp('Spara', spara, 'primar'),
        this.app.bygg ? knapp('Lägg till nätverkskort', function () { self.app.laggTillKort(e); self.andrat(true); }) : null]),
      ut
    ];
    return sektion('Nätverkskort', delar);
  };

  /* ---- NAT ---- */
  Enhetspanel.prototype.delRouterNat = function () {
    var self = this, e = this.enhet;
    var val = el('select', { onchange: function () {
      e.natUt = val.value === '' ? null : parseInt(val.value, 10);
      e.natTabell = { ut: {}, inn: {} };
      self.app.notera({ installning: e.namn, nat: e.natUt });
      self.andrat(false);
    } }, [el('option', { value: '', text: 'Av (ingen NAT)' })].concat(e.granssnitt.map(function (gr) {
      return el('option', { value: String(gr.nr), text: 'Översätt till adressen på ' + gr.namn + (gr.ip ? ' (' + gr.ip + ')' : '') });
    })));
    val.value = e.natUt === null || e.natUt === undefined ? '' : String(e.natUt);
    return sektion('NAT (Network Address Translation)', [
      el('p', { class: 'svag liten', text: 'Privata adresser (192.168.x.x) får inte finnas på internet. NAT byter avsändaren till routerns publika adress på vägen ut, och tillbaka på vägen in.' }),
      val
    ]);
  };

  /* ---- DHCP-servern ---- */
  Enhetspanel.prototype.delDhcpServer = function () {
    var self = this, e = this.enhet, s = e.dhcpServer, ut = el('div');
    if (!s) {
      return sektion('DHCP-server', [
        el('p', { class: 'svag liten', text: 'Den här routern delar inte ut några adresser.' }),
        knapp('Slå på DHCP-server', function () {
          var gr = e.granssnitt[0], info = gr.ip && gr.mask ? ip.info(gr.ip, gr.mask) : null;
          var bas = info ? info.nat.split('.').slice(0, 3).join('.') : '192.168.1';
          e.dhcpServer = { gr: 0, pa: true, start: bas + '.100', slut: bas + '.150', mask: gr.mask || '255.255.255.0',
                           gateway: gr.ip || '', dns: gr.ip ? [gr.ip] : [] };
          self.andrat(true);
        })
      ]);
    }
    var pa = el('input', { type: 'checkbox', checked: s.pa });
    var kort = el('select', {}, e.granssnitt.map(function (gr) { return el('option', { value: String(gr.nr), text: gr.namn + (gr.ip ? ' (' + gr.ip + ')' : '') }); }));
    kort.value = String(s.gr);
    var start = falt(s.start), slut = falt(s.slut), mask = falt(s.mask), gw = falt(s.gateway), dns = falt((s.dns || []).join(', '));
    function spara() {
      var fel = [];
      [[start, 'första adressen'], [slut, 'sista adressen'], [gw, 'gatewayn']].forEach(function (p) {
        p[0].classList.toggle('fel', !ip.giltig(p[0].value.trim()));
        if (!ip.giltig(p[0].value.trim())) { fel.push(p[1]); }
      });
      if (!ip.giltigMask(mask.value.trim())) { fel.push('masken'); }
      lista(dns.value).forEach(function (d) { if (!ip.giltig(d)) { fel.push('DNS-servern ' + d); } });
      if (!fel.length && ip.tillTal(start.value.trim()) > ip.tillTal(slut.value.trim())) { fel.push('ordningen: första adressen ska vara lägre än den sista'); }
      if (fel.length) { return besked(ut, 'Kontrollera ' + fel.join(', ') + '.'); }
      s.pa = pa.checked;
      s.gr = parseInt(kort.value, 10);
      s.start = start.value.trim(); s.slut = slut.value.trim(); s.mask = mask.value.trim(); s.gateway = gw.value.trim();
      s.dns = lista(dns.value);
      self.app.notera({ installning: e.namn, dhcpServer: true });
      var antal = ip.tillTal(s.slut) - ip.tillTal(s.start) + 1;
      besked(ut, 'Sparat. Poolen har ' + antal + ' adress' + (antal === 1 ? '' : 'er') + '. Datorer som redan har en adress får de nya inställningarna först när de frågar igen (ipconfig /renew).', true);
      self.andrat(false);
    }
    var lan = Object.keys(s.lan || {}).length;

    // Reservationer (v2): en MAC-adress får alltid samma IP-adress.
    var res = s.reservationer || {}, resUt = el('div');
    var resRader = Object.keys(res).map(function (mac) {
      return el('div', { class: 'portrad' }, [
        el('span', { class: 'pnamn', text: mac }), el('span', { text: '→ ' + res[mac] }),
        el('span', { class: 'svag liten', text: vemHarMac(self.app.nat(), mac) }),
        knapp('Ta bort', function () { delete res[mac]; self.app.notera({ installning: e.namn, dhcpServer: true }); self.andrat(true); }, 'liten')
      ]);
    });
    var resMac = falt('', '02-AB-00-00-00-05'), resIp = falt('', '192.168.1.20');
    resMac.style.width = '12em'; resIp.style.width = '9.5em';
    var reservationer = el('div', { style: 'margin-top:.9em' }, [
      el('b', { class: 'liten', text: 'Reservationer (samma adress varje gång)' }),
      el('p', { class: 'svag liten', style: 'margin:.2em 0', text: 'MAC-adressen hittar du under Tabeller på enheten, med getmac eller ipconfig /all. Efter en ändring: be enheten fråga igen (ipconfig /renew, eller starta om den).' }),
      resRader.length ? el('div', { class: 'portlista' }, resRader) : el('p', { class: 'svag liten', style: 'margin:.2em 0', text: 'Inga reservationer.' }),
      el('div', { class: 'knapprad' }, [resMac, resIp, knapp('Lägg till reservation', function () {
        var mac = macForm(resMac.value), adress = resIp.value.trim();
        if (!mac) { return besked(resUt, 'MAC-adressen ska vara sex par med tecknen 0-9 och A-F, till exempel 02-AB-00-00-00-05.'); }
        if (!ip.giltig(adress)) { return besked(resUt, 'Skriv IP-adressen som fyra tal med punkter, till exempel 192.168.1.20.'); }
        var gr = e.granssnitt[s.gr];
        if (gr && gr.ip && ip.giltigMask(gr.mask) && !ip.sammaNat(adress, gr.ip, gr.mask)) { return besked(resUt, adress + ' ligger inte i samma nät som DHCP-serverns kort (' + gr.ip + ').'); }
        var upptagen = Object.keys(res).filter(function (m) { return m !== mac && res[m] === adress; })[0];
        if (upptagen) { return besked(resUt, adress + ' är redan reserverad för ' + upptagen + '.'); }
        s.reservationer = res;
        res[mac] = adress;
        self.app.notera({ installning: e.namn, dhcpServer: true, reservation: mac });
        self.andrat(true);
      }, 'liten')]),
      resUt
    ]);

    return sektion('DHCP-server', [
      el('p', { class: 'svag liten', text: 'Delar ut adress, mask, gateway och DNS till datorer som ber om det. Just nu ' + lan + ' utlånad' + (lan === 1 ? '' : 'e') + ' adress' + (lan === 1 ? '' : 'er') + ' (se Tabeller).' }),
      el('div', { class: 'formular' }, [
        el('label', { class: 'val hel' }, [pa, ' DHCP-servern är på']),
        el('label', { text: 'På kortet' }), kort,
        el('label', { text: 'Första adressen i poolen' }), start,
        el('label', { text: 'Sista adressen i poolen' }), slut,
        el('label', { text: 'Mask att dela ut' }), mask,
        el('label', { text: 'Gateway att dela ut' }), gw,
        el('label', { text: 'DNS att dela ut' }), dns
      ]),
      el('div', { class: 'knapprad' }, [knapp('Spara', spara, 'primar')]),
      ut,
      reservationer
    ]);
  };

  /* ---- DNS-servern (router och server) ---- */
  Enhetspanel.prototype.delDnsServer = function () {
    var self = this, e = this.enhet, s = e.dnsServer, ut = el('div');
    if (!s) {
      if (!this.app.bygg) { return el('div'); }
      return sektion('DNS-server', [
        el('p', { class: 'svag liten', text: 'Enheten svarar inte på DNS-frågor.' }),
        knapp('Gör till DNS-server', function () { e.dnsServer = { poster: {}, vidare: '8.8.8.8' }; self.andrat(true); })
      ]);
    }
    var poster = s.poster || {};
    var rader = Object.keys(poster).sort().map(function (namn) { return { namn: falt(namn), ip: falt(poster[namn]) }; });
    var kropp = el('tbody');
    function radElement(r) {
      var tr = el('tr', [el('td', [r.namn]), el('td', [r.ip]), el('td', [knapp('Ta bort', function () { r.borta = true; tr.parentNode.removeChild(tr); }, 'liten')])]);
      return tr;
    }
    rader.forEach(function (r) { kropp.appendChild(radElement(r)); });
    var vidare = falt(s.vidare, '(ingen)');
    function spara() {
      var nya = {}, fel = [];
      rader.forEach(function (r) {
        if (r.borta) { return; }
        var namn = r.namn.value.trim().toLowerCase(), adress = r.ip.value.trim();
        if (!namn && !adress) { return; }
        // En post är en IP-adress (A-post) eller ett annat namn (CNAME, ett alias). (v2)
        var okej = ip.giltig(adress) || (arNamn(adress) && adress.toLowerCase() !== namn);
        r.ip.classList.toggle('fel', !okej);
        if (!namn || !okej) { fel.push(namn || '(tomt namn)'); return; }
        nya[namn] = ip.giltig(adress) ? adress : adress.toLowerCase();
      });
      if (vidare.value.trim() && !ip.giltig(vidare.value.trim())) { fel.push('vidare-servern'); }
      if (fel.length) { return besked(ut, 'Kontrollera: ' + fel.join(', ') + '.'); }
      s.poster = nya;
      s.vidare = vidare.value.trim();
      self.app.notera({ installning: e.namn, dns: true });
      besked(ut, 'Sparat. Datorer som redan har frågat kan ha det gamla svaret kvar i sin cache (ipconfig /flushdns tömmer den).', true);
      self.andrat(false);
    }
    return sektion('DNS-server', [
      el('p', { class: 'svag liten', text: 'A-post: namnet har en IP-adress. CNAME-post (alias): skriv ett annat NAMN i stället för en adress, till exempel wiki.lan → server.lan. Namn som inte finns här skickas vidare till nästa DNS-server.' }),
      el('table', { class: 'tabell' }, [el('thead', [el('tr', [el('th', { text: 'Namn' }), el('th', { text: 'IP-adress (A) eller namn (CNAME)' }), el('th')])]), kropp]),
      el('div', { class: 'knapprad' }, [knapp('+ Ny post', function () { var r = { namn: falt('', 'namn.lan'), ip: falt('', '192.168.1.x eller server.lan') }; rader.push(r); kropp.appendChild(radElement(r)); }, 'liten')]),
      el('div', { class: 'formular', style: 'margin-top:.6em' }, [el('label', { text: 'Fråga vidare till' }), vidare]),
      el('div', { class: 'knapprad' }, [knapp('Spara', spara, 'primar')]),
      ut
    ]);
  };

  /* ---- Webbservern (bara titta, och slå på i Bygg eget) ---- */
  Enhetspanel.prototype.delWebb = function () {
    var self = this, e = this.enhet;
    if (!e.webb) {
      if (!this.app.bygg) { return el('div'); }
      return sektion('Webbserver', [
        el('p', { class: 'svag liten', text: 'Ingen webbsida finns på den här servern.' }),
        knapp('Gör till webbserver', function () {
          e.webb = { portar: [80, 443], sajter: { '*': { titel: e.namn, text: 'Hej! Den här sidan ligger på ' + e.namn + '.' } } };
          self.andrat(true);
        })
      ]);
    }
    var sajter = Object.keys(e.webb.sajter || {});
    var portar = falt((e.webb.portar || [80, 443]).join(', '), '80, 443'), ut = el('div');
    portar.style.width = '9em';
    function spara() {
      var nya = lista(portar.value).map(function (p) { return parseInt(p, 10); });
      if (!nya.length || nya.some(function (p) { return !(p >= 1 && p <= 65535); })) { return besked(ut, 'Skriv en eller flera portar (1-65535) med komma emellan, till exempel 80, 443.'); }
      e.webb.portar = nya;
      self.app.notera({ installning: e.namn, webb: true });
      besked(ut, 'Sparat. Webbservern lyssnar nu på ' + nya.join(' och ') + '.', true);
      self.andrat(false);
    }
    return sektion('Webbserver', [
      el('p', { class: 'svag liten', text: 'Sajter: ' + sajter.map(function (s) { return s === '*' ? 'alla namn' : s; }).join(', ') + '. Webbläsaren använder port 443 för https:// och 80 för http://, om man inte skriver en egen port efter kolon (http://namn:8080).' }),
      el('div', { class: 'knapprad' }, [el('label', { class: 'svag liten', text: 'Lyssnar på TCP-port' }), portar, knapp('Spara', spara, 'primar')]),
      ut
    ]);
  };

  /* ---- Port forwarding i routern (v2) ---- */
  Enhetspanel.prototype.delPortVidare = function () {
    var self = this, e = this.enhet, ut = el('div');
    var regler = e.portVidare.map(function (r) {
      return el('div', { class: 'portrad' }, [
        el('span', { class: 'pnamn', text: r.proto + ' ' + r.port + ' → ' + r.till + ':' + r.tillPort }),
        el('span', { class: 'svag liten', text: LABB.portNamn(r.port) }),
        knapp('Ta bort', function () {
          e.portVidare.splice(e.portVidare.indexOf(r), 1);
          self.app.notera({ installning: e.namn, portVidare: true });
          self.andrat(true);
        }, 'liten')
      ]);
    });
    var proto = el('select', { 'aria-label': 'Protokoll' }, ['TCP', 'UDP'].map(function (p) { return el('option', { value: p, text: p }); }));
    var port = el('input', { type: 'number', min: '1', max: '65535', placeholder: 'port ute', style: 'width:7em', 'aria-label': 'Port på utsidan' });
    var till = falt('', '192.168.1.x'), tillPort = el('input', { type: 'number', min: '1', max: '65535', placeholder: 'port inne', style: 'width:7em', 'aria-label': 'Port på insidan' });
    till.style.width = '9.5em';
    // Skriver man porten på utsidan fylls samma port i för insidan. Det är det vanligaste.
    port.addEventListener('input', function () { if (!tillPort.dataset.andrad) { tillPort.value = port.value; } });
    tillPort.addEventListener('input', function () { tillPort.dataset.andrad = '1'; });
    return sektion('Port forwarding (släpp in trafik utifrån)', [
      el('p', { class: 'svag liten', text: 'NAT släpper bara in SVAR på sådant som någon på insidan har bett om. Ska någon på internet kunna ansluta till en server hemma behövs en regel: "det som kommer in på den här porten skickas till den här datorn". Varje regel är en öppen dörr in.' }),
      regler.length ? el('div', { class: 'portlista' }, regler) : el('p', { class: 'svag liten', text: 'Inga regler. Inget släpps in utifrån.' }),
      el('div', { class: 'knapprad' }, [proto, port, el('span', { text: '→' }), till, tillPort, knapp('Lägg till regel', function () {
        var p = parseInt(port.value, 10), tp = parseInt(tillPort.value || port.value, 10), adress = till.value.trim();
        if (!(p >= 1 && p <= 65535) || !(tp >= 1 && tp <= 65535)) { return besked(ut, 'Portarna ska vara tal mellan 1 och 65535.'); }
        if (!ip.giltig(adress)) { return besked(ut, 'Skriv datorns adress på insidan, till exempel 192.168.1.101.'); }
        if (e.portVidare.some(function (r) { return r.proto === proto.value && r.port === p; })) { return besked(ut, 'Det finns redan en regel för ' + proto.value + ' ' + p + '. Ta bort den först.'); }
        e.portVidare.push({ proto: proto.value, port: p, till: adress, tillPort: tp });
        self.app.notera({ installning: e.namn, portVidare: true });
        self.andrat(true);
      }, 'liten')]),
      ut
    ]);
  };

  /* ---- Brandväggen i routern ---- */
  Enhetspanel.prototype.delBrandvagg = function () {
    var self = this, e = this.enhet;
    var regler = e.blockera.map(function (r, nr) {
      return el('div', { class: 'portrad' }, [
        el('span', { class: 'pnamn', text: 'Blockera ' + r.proto + (r.proto === 'ICMP' ? ' (ping)' : r.port ? ' port ' + r.port : ' (alla portar)') }),
        knapp('Ta bort', function () { e.blockera.splice(nr, 1); self.app.notera({ installning: e.namn, brandvagg: true }); self.andrat(true); }, 'liten')
      ]);
    });
    var proto = el('select', {}, ['TCP', 'UDP', 'ICMP'].map(function (p) { return el('option', { value: p, text: p }); }));
    var port = el('input', { type: 'number', min: '1', max: '65535', placeholder: 'port', style: 'width:6.5em' });
    var ut = el('div');
    return sektion('Brandvägg (det routern slänger på vägen igenom)', [
      regler.length ? el('div', { class: 'portlista' }, regler) : el('p', { class: 'svag liten', text: 'Inga regler. Allt släpps igenom.' }),
      el('div', { class: 'knapprad' }, [proto, port, knapp('Lägg till regel', function () {
        var nr = parseInt(port.value, 10);
        if (proto.value !== 'ICMP' && port.value && !(nr >= 1 && nr <= 65535)) { return besked(ut, 'Porten ska vara ett tal mellan 1 och 65535.'); }
        e.blockera.push({ proto: proto.value, port: proto.value === 'ICMP' || !port.value ? null : nr });
        self.andrat(true);
      }, 'liten')]),
      ut
    ]);
  };

  /* ---- Statiska rutter ---- */
  Enhetspanel.prototype.delRutter = function () {
    var self = this, e = this.enhet, ut = el('div');
    var rader = e.rutter.map(function (r, nr) {
      return el('div', { class: 'portrad' }, [
        el('span', { class: 'pnamn', text: r.nat + ' / ' + r.mask + '  via ' + r.via }),
        knapp('Ta bort', function () { e.rutter.splice(nr, 1); self.andrat(true); }, 'liten')
      ]);
    });
    if (!rader.length && !this.app.bygg) { return el('div'); }
    var nat = falt('', '192.168.5.0'), mask = falt('', '255.255.255.0'), via = falt('', 'nästa router');
    [nat, mask, via].forEach(function (f) { f.style.width = '9.5em'; });
    return sektion('Statiska rutter', [
      el('p', { class: 'svag liten', text: 'Vägar till nät som routern inte sitter direkt i. Allt annat går till default gateway.' }),
      rader.length ? el('div', { class: 'portlista' }, rader) : null,
      el('div', { class: 'knapprad' }, [nat, mask, via, knapp('Lägg till', function () {
        if (!ip.giltig(nat.value.trim()) || !ip.giltigMask(mask.value.trim()) || !ip.giltig(via.value.trim())) { return besked(ut, 'Skriv nät, mask och nästa hopp som IP-adresser.'); }
        e.rutter.push({ nat: ip.nat(nat.value.trim(), mask.value.trim()), mask: mask.value.trim(), via: via.value.trim() });
        self.andrat(true);
      }, 'liten')]),
      ut
    ]);
  };

  /* ---- Kablar ---- */
  Enhetspanel.prototype.delKablar = function () {
    var self = this, e = this.enhet, nat = this.app.nat();
    // Alla lediga portar på andra enheter, så att man kan välja var kabeln ska sitta.
    function lediga() {
      var ut = [];
      nat.enheter.forEach(function (annan) {
        if (annan === e) { return; }
        annan.portar.forEach(function (p) { if (!p.kabel) { ut.push({ enhet: annan, port: p }); } });
      });
      return ut;
    }
    var rader = e.portar.map(function (port) {
      if (port.kabel) {
        var lank = nat.lank(port);
        return el('div', { class: 'portrad' }, [
          el('span', { class: 'pnamn', text: port.namn }),
          el('span', { class: lank ? 'bra' : 'varning', text: (lank ? '● ' : '○ ') + andraAnden(nat, port) + (lank ? '' : ' (ingen länk)') }),
          knapp('Dra ur', function () {
            nat.kopplaUr(port.kabel);
            self.app.notera({ kabel: e.namn });
            self.andrat(true);
          }, 'liten'),
          knapp('Byt kabel', function () {
            // En ny, hel kabel mellan samma två portar. Glappkontakten försvinner.
            var gammal = port.kabel, andra = nat.motpart(port);
            nat.kopplaUr(gammal);
            nat.koppla([e, port.nr], [andra.enhet, andra.port.nr], { ms: gammal.ms });
            self.app.notera({ kabel: e.namn, bytt: true });
            self.andrat(true);
          }, 'liten')
        ]);
      }
      var mal = el('select', {}, [el('option', { value: '', text: 'Välj var kabeln ska gå …' })].concat(lediga().map(function (x, nr) {
        return el('option', { value: String(nr), text: x.enhet.namn + ', ' + x.port.namn });
      })));
      var alla = lediga();
      return el('div', { class: 'portrad' }, [
        el('span', { class: 'pnamn', text: port.namn }),
        el('span', { class: 'svag', text: 'tom' }),
        mal,
        knapp('Koppla', function () {
          var x = alla[parseInt(mal.value, 10)];
          if (!x) { return; }
          nat.koppla([e, port.nr], [x.enhet, x.port.nr], x.enhet.last && e.typ === 'router' ? { ms: 6 } : null);
          self.app.notera({ kabel: e.namn, koppla: true });
          self.andrat(true);
        }, 'liten')
      ]);
    });
    return sektion('Kablar och portar', [
      el('p', { class: 'svag liten', text: 'Grön punkt = länk (lampan lyser). En kabel utan länk kan vara trasig, eller sitta i något som är avstängt.' }),
      el('div', { class: 'portlista' }, rader)
    ]);
  };

  /* ============================================================
     TABELLER
     ============================================================ */

  Enhetspanel.prototype.ritaTabeller = function (ruta) {
    var e = this.enhet, nat = this.app.nat();
    if (e.typ === 'switch') {
      var mac = Object.keys(e.macTabell).map(function (m) { return [m, e.portar[e.macTabell[m]].namn]; });
      ruta.appendChild(sektion('MAC-tabellen', [
        el('p', { class: 'svag liten', text: 'Switchen lär sig vem som sitter var genom att titta på avsändaren i varje ram. Okända mottagare skickas ut på alla portar.' }),
        tabell(['MAC-adress', 'Port'], mac, 'Tom. Switchen har inte sett någon trafik än (eller har just startats).')
      ]));
      ruta.appendChild(sektion('Portar', [tabell(['Port', 'Ansluten till', 'Länk'], e.portar.map(function (p) {
        return [p.namn, andraAnden(nat, p) || '-', p.kabel ? (nat.lank(p) ? 'ja' : 'nej') : '-'];
      }))]));
      return;
    }

    // Översikt
    var oversikt = e.granssnitt.map(function (gr) {
      return [gr.namn, gr.mac, gr.ip || '-', gr.mask || '-', e.lank(gr) ? 'ja' : 'nej'];
    });
    var delar = [tabell(['Kort', 'MAC-adress', 'IP-adress', 'Mask', 'Länk'], oversikt)];
    if (e.typ !== 'router') {
      delar.push(el('p', { class: 'liten', style: 'margin:.5em 0 0' }, [
        'Gateway: ', el('code', { text: e.gateway || '-' }), '   DNS: ', el('code', { text: e.dns.join(', ') || '-' }),
        '   Adress: ', el('code', { text: e.dhcpKlient ? 'DHCP (' + ({ bunden: 'klar', soker: 'söker', begar: 'ber om adress', apipa: 'APIPA', 'ingen-lank': 'ingen länk', slappt: 'släppt' }[e.dhcp.lage] || e.dhcp.lage) + ')' : 'fast' })
      ]));
    }
    ruta.appendChild(sektion('Översikt', delar));

    // ARP
    var arp = [];
    e.granssnitt.forEach(function (gr) {
      var t = e.arpTabell(gr);
      Object.keys(t).forEach(function (a) { arp.push([gr.namn, a, t[a].mac, (nat.tid - t[a].tid) + ' steg']); });
    });
    ruta.appendChild(sektion('ARP-tabellen (IP → MAC)', [
      tabell(['Kort', 'IP-adress', 'MAC-adress', 'Ålder'], arp, 'Tom. Enheten har inte behövt prata med någon än.'),
      el('p', { class: 'svag liten', style: 'margin:.3em 0 0', text: 'Glöms bort efter ' + LABB.TID.arpLiv + ' steg. Samma som arp -a i terminalen.' })
    ]));

    // Routingtabellen
    var rutter = e.routingtabell().map(function (r) { return [r.nat, r.mask, r.via || 'direkt', r.gr.namn, { direkt: 'eget nät', statisk: 'statisk', 'default': 'default gateway' }[r.sort]]; });
    ruta.appendChild(sektion('Routingtabellen', [tabell(['Nät', 'Mask', 'Nästa hopp', 'Kort', 'Sort'], rutter, 'Tom. Utan adress och länk finns det ingen väg någonstans.')]));

    // DNS-cache
    if (e.typ !== 'router') {
      var cache = Object.keys(e.dnsCache || {}).map(function (n) { return [n, e.dnsCache[n]]; });
      ruta.appendChild(sektion('DNS-cache', [tabell(['Namn', 'IP-adress'], cache, 'Tom. (ipconfig /displaydns visar samma sak.)')]));
    }
    if (e.dnsServer && e.last) {
      var poster = Object.keys(e.dnsServer.poster || {}).map(function (n) { return [n, e.dnsServer.poster[n]]; });
      ruta.appendChild(sektion('DNS-poster', [tabell(['Namn', 'IP-adress'], poster)]));
    }

    // Tjänster som lyssnar (v2), samma som netstat -an
    if (e.typ !== 'router') {
      var lyssnar = LABB.lyssnar(e).map(function (t) { return [t.proto, t.port, t.namn]; });
      ruta.appendChild(sektion('Portar som lyssnar', [tabell(['Protokoll', 'Port', 'Tjänst'], lyssnar, 'Inga. Enheten är bara klient. (netstat -an visar samma sak.)')]));
    }

    // Routerns NAT och DHCP
    if (e.typ === 'router') {
      var natRader = Object.keys(e.natTabell.inn).map(function (k) {
        var p = e.natTabell.inn[k], ut = e.granssnitt[e.natUt];
        return [p.proto, p.ip + ':' + p.port, (ut ? ut.ip : '?') + ':' + p.utPort];
      });
      ruta.appendChild(sektion('NAT-tabellen', [tabell(['Protokoll', 'Insidan', 'Utsidan'], natRader, e.natUt === null || e.natUt === undefined ? 'NAT är avstängt.' : 'Tom. Ingen har gått ut på internet än.')]));
      if (e.dhcpServer) {
        var res = e.dhcpServer.reservationer || {};
        var lan = Object.keys(e.dhcpServer.lan || {}).map(function (m) {
          return [m, e.dhcpServer.lan[m], vemHarMac(nat, m) || '?', res[m] ? 'reservation' : 'från poolen'];
        });
        ruta.appendChild(sektion('DHCP-lån', [tabell(['Klientens MAC', 'Utlånad adress', 'Enhet', 'Sort'], lan, 'Inga lån.')]));
      }
    }
  };

  LABB.Enhetspanel = Enhetspanel;
})(typeof window !== 'undefined' ? window : globalThis);
