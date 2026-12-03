/* ============================================================
   vy-aduc.js  –  Active Directory Users and Computers (ADUC)
   ============================================================
   Det verktyg en servicedesk använder mest. Som i Windows:
     vänster   trädet med domänen, OU:er och containrar
     höger     det som ligger i den markerade mappen
     högerklick   menyn med Reset Password, Move ... och Properties
     dubbelklick  öppnar Properties

   Allt som ändras går via funktionerna i katalog.js. Efter varje
   ändring anropas A.andrat(), som ritar om sidan.
   ============================================================ */
(function (rot) {
  'use strict';
  var AD = rot.AD = rot.AD || {};
  var el = AD.el;
  AD.vyer = AD.vyer || {};

  var TYP = { user: 'User', group: null, computer: 'Computer', ou: 'Organizational Unit', container: 'Container', builtin: 'builtinDomain', domain: 'Domain' };
  function typText(o) {
    if (o.typ === 'group') { return (o.sort === 'Security' ? 'Security Group - ' : 'Distribution Group - ') + AD.omfangText(o.omfang); }
    return TYP[o.typ];
  }

  /* Visa resultatet av en ändring: fel i en ruta, annars rita om. */
  function svar(A, r, sen) {
    if (r && r.ok === false) { AD.felruta(r.fel); return false; }
    A.andrat();
    if (sen) { sen(r); }
    return true;
  }

  AD.vyer.aduc = {
    namn: 'Active Directory Users and Computers',
    kort: 'ADUC',
    ikon: 'domain',
    rita: function (ruta, A) {
      var V = A.aduc = A.aduc || { behallare: A.startBehallare || 'ou-oresund', valt: null, oppna: { doman: true, 'ou-oresund': true, 'ou-anvandare': true }, sok: '' };
      var k = A.k;
      if (!k.objekt[V.behallare]) { V.behallare = 'doman'; }

      // Verktygsraden
      var sok = el('input', { type: 'search', class: 'win-sok', placeholder: 'Sök i domänen (Find)', value: V.sok, 'aria-label': 'Sök i hela domänen' });
      sok.addEventListener('input', function () { V.sok = sok.value; ritaLista(); });
      var kanSkapa = k.objekt[V.behallare] && k.objekt[V.behallare].typ !== 'builtin';
      var verktyg = el('div', { class: 'win-verktyg' }, [
        knapp('nyanv', 'New User', 'Skapa en ny användare i mappen som är markerad', function () { nyAnvandare(A, V.behallare); }, !kanSkapa),
        knapp('nygrupp', 'New Group', 'Skapa en ny grupp i mappen som är markerad', function () { nyGrupp(A, V.behallare); }, !kanSkapa),
        knapp('nyou', 'New OU', 'Skapa en ny Organizational Unit', function () { nyOU(A, V.behallare); }, !(k.objekt[V.behallare].typ === 'ou' || V.behallare === 'doman')),
        el('span', { class: 'win-verktyg-sep' }),
        knapp('egenskaper', 'Properties', 'Öppna egenskaperna för det markerade (eller dubbelklicka)', function () { if (V.valt && k.objekt[V.valt]) { egenskaper(A, V.valt); } }, !V.valt),
        knapp('ta_bort', 'Delete', 'Ta bort det markerade', function () { if (V.valt) { taBort(A, V.valt); } }, !V.valt),
        knapp('uppdatera', 'Refresh', 'Rita om listan', function () { A.andrat(); }),
        el('span', { class: 'win-fyll' }),
        el('label', { class: 'win-sokruta' }, [AD.ikon('sok'), sok])
      ]);

      var trad = el('div', { class: 'win-trad', role: 'tree', 'aria-label': 'Domänens mappar' });
      var lista = el('div', { class: 'win-lista' });
      var status = el('div', { class: 'win-status' });
      ruta.appendChild(verktyg);
      ruta.appendChild(el('div', { class: 'win-delad' }, [trad, lista]));
      ruta.appendChild(status);

      /* ---- Trädet ---- */
      (function nod(id, niva) {
        var o = k.objekt[id];
        var barn = AD.barn(k, id).filter(AD.arBehallare).sort(AD.sorteraObj);
        var rad = el('div', {
          class: 'win-trad-rad' + (V.behallare === id && !V.sok ? ' vald' : ''), role: 'treeitem', tabindex: '0',
          'aria-expanded': barn.length ? String(!!V.oppna[id]) : null, style: 'padding-left:' + (niva * 16 + 4) + 'px',
          title: o.typ === 'container' || o.typ === 'builtin' ? 'Container (inte en OU): GPO:er kan inte länkas hit' : (o.typ === 'ou' ? 'Organizational Unit' : null),
          onclick: function () { V.behallare = id; V.valt = null; V.sok = ''; V.oppna[id] = true; A.ritaOm(); },
          oncontextmenu: function (e) { V.behallare = id; menyBehallare(A, e, id); },
          onkeydown: function (e) {
            if (e.key === 'ArrowRight') { V.oppna[id] = true; A.ritaOm(); }
            if (e.key === 'ArrowLeft') { V.oppna[id] = false; A.ritaOm(); }
            if (e.key === 'Enter') { rad.click(); }
          }
        }, [
          el('span', { class: 'win-pil', text: barn.length ? (V.oppna[id] ? '▾' : '▸') : '', onclick: function (e) { e.stopPropagation(); V.oppna[id] = !V.oppna[id]; A.ritaOm(); } }),
          AD.ikonFor(o), el('span', { text: o.namn })
        ]);
        trad.appendChild(rad);
        if (V.oppna[id]) { barn.forEach(function (b) { nod(b.id, niva + 1); }); }
      })('doman', 0);

      /* ---- Listan till höger ---- */
      function ritaLista() {
        AD.tom(lista);
        var sokning = V.sok.trim();
        var objekt = sokning ? AD.sok(k, sokning) : AD.barn(k, V.behallare);
        objekt.sort(AD.sorteraObj);
        var kolumner = sokning ? ['Name', 'Type', 'Plats (där den ligger)'] : ['Name', 'Type', 'Description'];
        var rader = objekt.map(function (o) {
          return {
            id: o.id, klass: o.aktiverad === false ? 'avstangd' : '',
            celler: [el('span', { class: 'win-namn' }, [AD.ikonFor(o), el('span', { text: o.namn })]), typText(o), sokning ? AD.sokvag(k, o.foralder) : (o.beskrivning || '')]
          };
        });
        var titel = sokning ? 'Sökresultat för "' + sokning + '"' : AD.sokvag(k, V.behallare);
        lista.appendChild(el('div', { class: 'win-lista-titel', text: titel }));
        lista.appendChild(AD.tabell(kolumner, rader, {
          valt: V.valt,
          tom: sokning ? 'Inget hittades.' : 'There are no items to show in this view.',
          val: function (id) { V.valt = id; status.textContent = statusText(); },
          dubbel: function (id) {
            var o = k.objekt[id];
            if (AD.arBehallare(o)) { V.behallare = id; V.valt = null; V.sok = ''; oppnaVag(V, k, id); A.ritaOm(); } else { egenskaper(A, id); }
          },
          meny: function (e, id) { V.valt = id; menyObjekt(A, e, id); }
        }));
        lista.oncontextmenu = function (e) { if (e.target === lista || e.target.closest('.tomrad')) { menyBehallare(A, e, V.behallare); } };
        status.textContent = statusText();
        function statusText() {
          var o = V.valt && k.objekt[V.valt];
          return objekt.length + ' objekt' + (o ? '  ·  Markerad: ' + o.namn + (o.typ === 'user' ? ' (' + o.sam + ')' + (o.last ? ' · LÅST' : '') + (!o.aktiverad ? ' · INAKTIVERAD' : '') : '') : '') + '  ·  Högerklicka för fler val';
        }
      }
      ritaLista();
      if (V.sok) { setTimeout(function () { sok.focus(); sok.setSelectionRange(sok.value.length, sok.value.length); }, 0); }
    }
  };

  function oppnaVag(V, k, id) { var x = k.objekt[id]; while (x) { V.oppna[x.id] = true; x = k.objekt[x.foralder]; } }

  function knapp(ikon, text, sv, gor, av) {
    return el('button', { class: 'win-vknapp', title: sv, disabled: av, onclick: gor }, [AD.ikon(ikon), el('span', { text: text })]);
  }

  /* ---------------- Högerklicksmenyerna ---------------- */

  function menyBehallare(A, e, id) {
    var k = A.k, o = k.objekt[id];
    var kanSkapa = o.typ !== 'builtin';
    AD.meny(e, [
      { text: 'New › User...', av: !kanSkapa, gor: function () { nyAnvandare(A, id); }, sv: 'Ny användare här' },
      { text: 'New › Group...', av: !kanSkapa, gor: function () { nyGrupp(A, id); }, sv: 'Ny grupp här' },
      { text: 'New › Computer...', av: !kanSkapa, gor: function () { nyDator(A, id); }, sv: 'Förskapa ett datorkonto här' },
      { text: 'New › Organizational Unit...', av: !(o.typ === 'ou' || o.typ === 'domain'), gor: function () { nyOU(A, id); }, sv: 'En OU kan bara skapas i domänen eller i en annan OU' },
      { sep: true },
      { text: 'Find...', gor: function () { var s = rot.document.querySelector('.win-sok'); if (s) { s.focus(); } }, sv: 'Sök i hela domänen' },
      { sep: true },
      { text: 'Delete', av: o.typ !== 'ou', gor: function () { taBort(A, id); } },
      { text: 'Properties', fet: true, av: o.typ !== 'ou', gor: function () { egenskaperOU(A, id); } }
    ]);
  }

  function menyObjekt(A, e, id) {
    var k = A.k, o = k.objekt[id];
    var poster = [];
    if (o.typ === 'user') {
      poster = [
        { text: 'Copy...', gor: function () { nyAnvandare(A, o.foralder, id); }, sv: 'Skapa en ny användare med samma grupper och inställningar (bra för mallkonton)' },
        { text: 'Add to a group...', gor: function () { laggIGrupp(A, id); }, sv: 'Lägg till i en grupp' },
        { text: o.aktiverad ? 'Disable Account' : 'Enable Account', gor: function () { aktivera(A, id, !o.aktiverad); }, sv: o.aktiverad ? 'Stäng av kontot (inaktivera)' : 'Slå på kontot igen' },
        { text: 'Reset Password...', gor: function () { aterstall(A, id); }, sv: 'Sätt ett nytt lösenord' },
        { text: 'Move...', gor: function () { flytta(A, id); }, sv: 'Flytta till en annan OU' },
        { sep: true },
        { text: 'Delete', gor: function () { taBort(A, id); }, sv: 'Ta bort kontot för alltid' },
        { text: 'Rename', gor: function () { bytNamn(A, id); } },
        { sep: true },
        { text: 'Properties', fet: true, gor: function () { egenskaper(A, id); } }
      ];
    } else if (o.typ === 'group') {
      poster = [
        { text: 'Add to a group...', gor: function () { laggIGrupp(A, id); }, sv: 'Lägg gruppen i en annan grupp (nästla)' },
        { text: 'Move...', av: o.foralder === 'c-builtin', gor: function () { flytta(A, id); } },
        { sep: true },
        { text: 'Delete', gor: function () { taBort(A, id); } },
        { text: 'Rename', av: o.foralder === 'c-builtin' || o.foralder === 'c-users', gor: function () { bytNamn(A, id); } },
        { sep: true },
        { text: 'Properties', fet: true, gor: function () { egenskaper(A, id); } }
      ];
    } else if (o.typ === 'computer') {
      poster = [
        { text: 'Add to a group...', gor: function () { laggIGrupp(A, id); } },
        { text: o.aktiverad ? 'Disable Account' : 'Enable Account', gor: function () { aktivera(A, id, !o.aktiverad); } },
        { text: 'Reset Account', gor: function () { aterstallDator(A, id); }, sv: 'Nollställ datorns lösenord mot domänen (när förtroendet är trasigt)' },
        { text: 'Move...', gor: function () { flytta(A, id); } },
        { sep: true },
        { text: 'Delete', gor: function () { taBort(A, id); } },
        { sep: true },
        { text: 'Properties', fet: true, gor: function () { egenskaper(A, id); } }
      ];
    } else {
      return menyBehallare(A, e, id);
    }
    AD.meny(e, poster);
  }

  /* ---------------- Enkla åtgärder ---------------- */

  function aktivera(A, id, pa) {
    var o = A.k.objekt[id];
    if (svar(A, AD.satAktiverad(A.k, id, pa))) {
      AD.meddelande('Active Directory Domain Services', 'Object ' + o.namn + ' has been ' + (pa ? 'enabled.' : 'disabled.'), 'info');
    }
  }

  function aterstallDator(A, id) {
    var o = A.k.objekt[id];
    AD.fraga('Active Directory Domain Services', 'Resetting this computer account will break that computer\'s connection to the domain. Do you want to continue?\n\n(Datorn måste sedan gå med i domänen igen.)', function () {
      if (svar(A, AD.aterstallDator(A.k, id))) { AD.meddelande('Active Directory Domain Services', 'Account ' + o.namn + ' was successfully reset.', 'info'); }
    });
  }

  function flytta(A, id) {
    var o = A.k.objekt[id];
    AD.valjBehallare(A.k, { titel: 'Move', nu: o.foralder, nar: function (till) { svar(A, AD.flytta(A.k, id, till)); } });
  }

  function taBort(A, id) {
    var k = A.k, o = k.objekt[id];
    var typ = { user: 'User', group: 'Group', computer: 'Computer', ou: 'Organizational Unit' }[o.typ] || 'object';
    AD.fraga('Active Directory Domain Services', 'Are you sure you want to delete the ' + typ + ' named \'' + o.namn + '\'?' + (o.typ === 'user' ? '\n\n(Tips: när någon slutar inaktiverar man kontot i stället. En borttagen användare kommer inte tillbaka med samma SID.)' : ''), function () {
      var r = AD.taBort(k, id);
      if (r.ok && A.aduc) { A.aduc.valt = null; if (A.aduc.behallare === id) { A.aduc.behallare = o.foralder; } }
      svar(A, r);
    });
  }

  function bytNamn(A, id) {
    var o = A.k.objekt[id];
    var nytt = o.namn;
    AD.dialog({
      titel: 'Rename', bredd: 380,
      rita: function (b) { var f = AD.falt('Full name:', o.namn, function (v) { nytt = v; }); b.appendChild(f.rad); },
      knappar: [{ text: 'OK', primar: true, gor: function () { return svar(A, AD.bytNamn(A.k, id, nytt)); } }, { text: 'Cancel' }]
    });
  }

  function laggIGrupp(A, id) {
    var k = A.k;
    AD.valjObjekt(k, {
      titel: 'Select Groups', typer: ['group'], utom: AD.medlemAv(k, id).concat([id]),
      nar: function (g) {
        if (svar(A, AD.laggTillMedlem(k, g, id))) {
          AD.meddelande('Active Directory Domain Services', 'The Add to Group operation was successfully completed.' + (k.objekt[g].sort === 'Distribution' ? '\n\n(Obs: ' + k.objekt[g].namn + ' är en Distribution-grupp. Den ger inga behörigheter, bara e-post.)' : ''), 'info');
        }
      }
    });
  }

  /* ---------------- Reset Password ---------------- */

  function aterstall(A, id) {
    var k = A.k, u = k.objekt[id];
    var d = { a: '', b: '', byt: true, lasUpp: false };
    AD.dialog({
      titel: 'Reset Password', bredd: 430,
      rita: function (b) {
        var f1 = AD.falt('New password:', '', function (v) { d.a = v; }, { typ: 'password' });
        var f2 = AD.falt('Confirm password:', '', function (v) { d.b = v; }, { typ: 'password' });
        var visa = AD.bock('Visa lösenordet (finns bara i labbet)', false, function (pa) { f1.input.type = f2.input.type = pa ? 'text' : 'password'; });
        b.appendChild(f1.rad); b.appendChild(f2.rad);
        b.appendChild(visa);
        b.appendChild(AD.bock('User must change password at next logon', true, function (v) { d.byt = v; }, false, 'Användaren måste välja ett eget lösenord vid nästa inloggning'));
        b.appendChild(el('p', { class: 'win-liten', text: 'The user must logoff and then logon again for the change to take effect.' }));
        var p = AD.domanPolicy(k);
        b.appendChild(el('p', { class: 'win-liten svag', text: 'Domänens regler just nu: minst ' + p.minLangd + ' tecken' + (p.komplex ? ', tre av fyra sorter (A-Z, a-z, 0-9, !#%...), inte namnet' : '') + '.' }));
        b.appendChild(AD.grupprad('Account Lockout Status on this Domain Controller: ' + (u.last ? 'Locked' : 'Unlocked'), [
          AD.bock('Unlock the user\'s account', false, function (v) { d.lasUpp = v; }, !u.last, 'Låser upp kontot samtidigt')
        ]));
      },
      knappar: [
        { text: 'OK', primar: true, gor: function () {
          if (d.a !== d.b) { AD.felruta('The passwords do not match. Type the new password in both text boxes.'); return false; }
          var r = AD.aterstallLosenord(k, id, d.a, d.byt, d.lasUpp);
          if (!r.ok) { AD.felruta(r.fel); return false; }
          A.andrat();
          AD.meddelande('Active Directory Domain Services', 'The password for ' + u.namn + ' has been changed.' + (d.lasUpp ? '' : (u.last ? '\n\n(Kontot är fortfarande LÅST.)' : '')), 'info');
        } },
        { text: 'Cancel' }
      ]
    });
  }

  /* ---------------- New Object - User (och Copy...) ---------------- */

  function nyAnvandare(A, foralder, mallId) {
    var k = A.k, mall = mallId ? k.objekt[mallId] : null;
    var f = k.objekt[foralder];
    if (!f || f.typ === 'builtin' || !AD.arBehallare(f)) { AD.felruta('Markera en OU (eller Users) först.'); return; }
    var d = {
      fornamn: '', initialer: '', efternamn: '', namn: '', sam: '', losen: '', losen2: '', egetNamn: false,
      masteByta: mall ? mall.masteByta || true : true, kanInteByta: mall ? mall.kanInteByta : false,
      aldrigUtgar: mall ? mall.aldrigUtgar : false, avstangd: mall ? !mall.aktiverad : false
    };
    var sida = 0;
    var titel = (mall ? 'Copy Object - User' : 'New Object - User');
    var dlg = AD.dialog({
      titel: titel, bredd: 470, ikon: 'nyanv',
      rita: function (b) { ritaSida(b); },
      knappar: [
        { text: '< Back', stannaKvar: true, gor: function () { if (sida > 0) { sida--; dlg.ritaOm(); } } },
        { text: 'Next >', primar: true, stannaKvar: true, gor: function () { nasta(); } },
        { text: 'Cancel' }
      ]
    });
    function ritaSida(b) {
      b.appendChild(el('p', { class: 'win-liten' }, [AD.ikon('nyanv'), ' Create in: ', el('b', { text: AD.sokvag(k, foralder) }), mall ? el('span', { text: '  (kopia av ' + mall.namn + ')' }) : null]));
      if (sida === 0) {
        var full = AD.falt('Full name:', d.namn, function (v) { d.namn = v; d.egetNamn = true; });
        var upn = AD.falt('User logon name:', d.sam, function (v) { d.sam = v; pre.input.value = v.slice(0, 20); });
        var pre = AD.falt('', d.sam.slice(0, 20), null, { av: true });
        var uppdateraNamn = function () {
          if (!d.egetNamn) { d.namn = (d.fornamn + ' ' + (d.initialer ? d.initialer + '. ' : '') + d.efternamn).replace(/\s+/g, ' ').trim(); full.input.value = d.namn; }
        };
        b.appendChild(AD.falt('First name:', d.fornamn, function (v) { d.fornamn = v; uppdateraNamn(); }).rad);
        b.appendChild(AD.falt('Initials:', d.initialer, function (v) { d.initialer = v; uppdateraNamn(); }).rad);
        b.appendChild(AD.falt('Last name:', d.efternamn, function (v) { d.efternamn = v; uppdateraNamn(); }).rad);
        b.appendChild(full.rad);
        b.appendChild(el('div', { class: 'win-rad' }, [upn.rad, el('span', { class: 'win-suffix', text: '@' + AD.DOMAN.namn })]));
        b.appendChild(el('div', { class: 'win-liten', text: 'User logon name (pre-Windows 2000):' }));
        b.appendChild(el('div', { class: 'win-rad' }, [el('span', { class: 'win-suffix', text: AD.DOMAN.netbios + '\\' }), pre.input]));
        b.appendChild(el('p', { class: 'win-liten svag', text: 'Företagets regel: fornamn.efternamn med små bokstäver och utan å, ä, ö. Förslag: ' + (d.fornamn || d.efternamn ? AD.gorSam(d.fornamn || 'fornamn', d.efternamn || 'efternamn') : 'johan.lind') }));
      } else if (sida === 1) {
        var p1 = AD.falt('Password:', d.losen, function (v) { d.losen = v; }, { typ: 'password' });
        var p2 = AD.falt('Confirm password:', d.losen2, function (v) { d.losen2 = v; }, { typ: 'password' });
        b.appendChild(p1.rad); b.appendChild(p2.rad);
        b.appendChild(AD.bock('Visa lösenordet (finns bara i labbet)', false, function (pa) { p1.input.type = p2.input.type = pa ? 'text' : 'password'; }));
        b.appendChild(AD.bock('User must change password at next logon', d.masteByta, function (v) { d.masteByta = v; }, false, 'Användaren väljer eget lösenord första gången. Använd nästan alltid.'));
        b.appendChild(AD.bock('User cannot change password', d.kanInteByta, function (v) { d.kanInteByta = v; }, false, 'Används för t.ex. delade konton och tjänstekonton'));
        b.appendChild(AD.bock('Password never expires', d.aldrigUtgar, function (v) { d.aldrigUtgar = v; }, false, 'Lösenordet behöver aldrig bytas. Undvik för vanliga personer.'));
        b.appendChild(AD.bock('Account is disabled', d.avstangd, function (v) { d.avstangd = v; }, false, 'Kontot skapas men går inte att logga in med'));
      } else {
        b.appendChild(el('p', { text: 'When you click Finish, the following object will be created:' }));
        b.appendChild(el('pre', { class: 'win-sammanfattning', text: 'Full name: ' + d.namn + '\n\nUser logon name: ' + d.sam + '@' + AD.DOMAN.namn +
          (d.masteByta ? '\n\nThe user must change the password at next logon.' : '') + (d.kanInteByta ? '\nThe user cannot change the password.' : '') +
          (d.aldrigUtgar ? '\nThe password never expires.' : '') + (d.avstangd ? '\nThe account is disabled.' : '') +
          (mall ? '\n\nFrån mallen följer med: grupper (' + AD.medlemAv(k, mall.id).filter(function (g) { return g !== 'g-domainusers'; }).map(function (g) { return k.objekt[g].namn; }).join(', ') + '), avdelning, företag, chef.' : '') }));
      }
      var fot = dlg && dlg.ruta.querySelector('.win-fot');
      if (fot) { fot.children[0].disabled = sida === 0; fot.children[1].textContent = sida === 2 ? 'Finish' : 'Next >'; }
    }
    function nasta() {
      if (sida === 0) {
        if (!d.namn.trim()) { AD.felruta('Full name måste fyllas i.'); return; }
        if (!d.sam.trim()) { AD.felruta('User logon name måste fyllas i.'); return; }
        sida = 1; dlg.ritaOm(); return;
      }
      if (sida === 1) {
        if (d.losen !== d.losen2) { AD.felruta('The passwords do not match.'); return; }
        var problem = AD.provaLosenord(k, { sam: d.sam, namn: d.namn, losen: '' }, d.losen);
        if (problem) { AD.felruta(problem.replace('the password change for', 'the object ' + d.namn + '. The password for')); return; }
        if (d.masteByta && d.kanInteByta) { AD.felruta('You cannot check both User must change password at next logon and User cannot change password for the same user.'); return; }
        sida = 2; dlg.ritaOm(); return;
      }
      var r = AD.skapaAnvandare(k, foralder, {
        fornamn: d.fornamn, efternamn: d.efternamn, initialer: d.initialer, namn: d.namn, sam: d.sam.trim(),
        losen: d.losen, masteByta: d.masteByta, kanInteByta: d.kanInteByta, aldrigUtgar: d.aldrigUtgar, avstangd: d.avstangd
      }, mallId);
      if (!r.ok) { AD.felruta(r.fel); return; }
      dlg.stang();
      if (A.aduc) { A.aduc.behallare = foralder; A.aduc.valt = r.id; A.aduc.sok = ''; }
      A.andrat();
    }
    dlg.ritaOm();
  }

  /* ---------------- New Group / OU / Computer ---------------- */

  function nyGrupp(A, foralder) {
    var d = { namn: '', omfang: 'Global', sort: 'Security' };
    AD.dialog({
      titel: 'New Object - Group', bredd: 460, ikon: 'nygrupp',
      rita: function (b) {
        b.appendChild(el('p', { class: 'win-liten' }, ['Create in: ', el('b', { text: AD.sokvag(A.k, foralder) })]));
        var pre = AD.falt('Group name (pre-Windows 2000):', '', null, { av: true });
        b.appendChild(AD.falt('Group name:', '', function (v) { d.namn = v; pre.input.value = v; }).rad);
        b.appendChild(pre.rad);
        b.appendChild(el('div', { class: 'win-tva' }, [
          AD.grupprad('Group scope', [AD.radio('omf', [['DomainLocal', 'Domain local', 'Får behörigheter på mappar och skrivare (DL_)'], ['Global', 'Global', 'Samlar personer efter roll/avdelning (GG_)'], ['Universal', 'Universal', 'För flera domäner i samma skog']], d.omfang, function (v) { d.omfang = v; })]),
          AD.grupprad('Group type', [AD.radio('sort', [['Security', 'Security', 'Kan få behörigheter (och e-post)'], ['Distribution', 'Distribution', 'Bara e-postlista, ger inga behörigheter']], d.sort, function (v) { d.sort = v; })])
        ]));
        b.appendChild(el('p', { class: 'win-liten svag', text: 'Namnregel här: GG_Namn för Global-grupper med personer, DL_Namn_Las / DL_Namn_Andra för Domain Local-grupper som får behörigheter (AGDLP).' }));
      },
      knappar: [
        { text: 'OK', primar: true, gor: function () {
          var r = AD.skapaGrupp(A.k, foralder, d.namn, d.omfang, d.sort, '');
          if (!r.ok) { AD.felruta(r.fel); return false; }
          if (A.aduc) { A.aduc.behallare = foralder; A.aduc.valt = r.id; }
          A.andrat();
        } },
        { text: 'Cancel' }
      ]
    });
  }

  function nyOU(A, foralder) {
    var d = { namn: '', skydd: true };
    AD.dialog({
      titel: 'New Object - Organizational Unit', bredd: 420, ikon: 'nyou',
      rita: function (b) {
        b.appendChild(el('p', { class: 'win-liten' }, ['Create in: ', el('b', { text: AD.sokvag(A.k, foralder) })]));
        b.appendChild(AD.falt('Name:', '', function (v) { d.namn = v; }).rad);
        b.appendChild(AD.bock('Protect container from accidental deletion', true, function (v) { d.skydd = v; }, false, 'Skydd så att ingen råkar ta bort OU:n'));
      },
      knappar: [
        { text: 'OK', primar: true, gor: function () {
          var r = AD.skapaOU(A.k, foralder, d.namn, d.skydd);
          if (!r.ok) { AD.felruta(r.fel); return false; }
          if (A.aduc) { A.aduc.oppna[foralder] = true; }
          A.andrat();
        } },
        { text: 'Cancel' }
      ]
    });
  }

  function nyDator(A, foralder) {
    var namn = '';
    AD.dialog({
      titel: 'New Object - Computer', bredd: 420, ikon: 'computer',
      rita: function (b) {
        b.appendChild(el('p', { class: 'win-liten' }, ['Create in: ', el('b', { text: AD.sokvag(A.k, foralder) })]));
        b.appendChild(AD.falt('Computer name:', '', function (v) { namn = v; }).rad);
        b.appendChild(el('p', { class: 'win-liten svag', text: 'Att skapa datorkontot i förväg (prestage) gör att datorn hamnar i rätt OU direkt när den går med i domänen.' }));
      },
      knappar: [{ text: 'OK', primar: true, gor: function () { return svar(A, AD.skapaDator(A.k, foralder, namn)); } }, { text: 'Cancel' }]
    });
  }

  function egenskaperOU(A, id) {
    var k = A.k, o = k.objekt[id];
    var d = { beskrivning: o.beskrivning || '', skyddad: !!o.skyddad };
    AD.dialog({
      titel: o.namn + ' Properties', bredd: 440,
      flikar: [
        { namn: 'General', rita: function (b) {
          b.appendChild(el('div', { class: 'win-rubrik' }, [AD.ikon('ou'), el('span', { text: o.namn })]));
          b.appendChild(AD.falt('Description:', d.beskrivning, function (v) { d.beskrivning = v; }).rad);
          b.appendChild(el('p', { class: 'win-liten svag', text: 'Distinguished Name: ' + AD.dn(k, id) }));
        } },
        { namn: 'Object', rita: function (b) {
          b.appendChild(el('p', { class: 'win-liten', text: 'Canonical name of object: ' + AD.sokvag(k, id) }));
          b.appendChild(AD.bock('Protect object from accidental deletion', d.skyddad, function (v) { d.skyddad = v; }, false, 'Måste bockas ur innan OU:n kan tas bort eller flyttas'));
        } }
      ],
      knappar: [{ text: 'OK', primar: true, gor: function () { return svar(A, AD.andra(k, id, { beskrivning: d.beskrivning, skyddad: d.skyddad })); } }, { text: 'Cancel' }]
    });
  }

  /* ---------------- Properties ---------------- */

  function egenskaper(A, id) {
    var o = A.k.objekt[id];
    if (!o) { return; }
    if (o.typ === 'user') { return egenskaperAnv(A, id); }
    if (o.typ === 'group') { return egenskaperGrupp(A, id); }
    if (o.typ === 'computer') { return egenskaperDator(A, id); }
    if (o.typ === 'ou') { return egenskaperOU(A, id); }
  }
  AD.oppnaEgenskaper = egenskaper;

  /* Member Of-fliken används av användare, grupper och datorer. Ändringarna
     sparas i d.lagg och d.bort och görs först när man trycker OK eller Apply. */
  function medlemAvFlik(A, id, d) {
    return { namn: 'Member Of', rita: function (b, api) {
      var k = A.k;
      var nu = AD.medlemAv(k, id).filter(function (g) { return d.bort.indexOf(g) < 0; }).concat(d.lagg);
      var markerad = null;
      b.appendChild(el('p', { class: 'win-liten', text: 'Member of:' }));
      b.appendChild(AD.tabell(['Name', 'Active Directory Domain Services Folder'], nu.map(function (g) {
        return { id: g, celler: [el('span', { class: 'win-namn' }, [AD.ikon('group'), el('span', { text: k.objekt[g].namn + (d.lagg.indexOf(g) >= 0 ? ' (ny)' : '') })]), AD.sokvag(k, k.objekt[g].foralder)] };
      }), { val: function (g) { markerad = g; }, tom: '(inga grupper)' }));
      b.appendChild(el('div', { class: 'win-rad' }, [
        el('button', { class: 'win-knapp', onclick: function () {
          AD.valjObjekt(k, { titel: 'Select Groups', typer: ['group'], utom: nu.concat([id]), nar: function (g) {
            var problem = AD.kanVaraMedlem(k, g, id);
            if (g === 'g-domainusers' || g === 'g-domaincomputers') { problem = 'Den här gruppen är redan kontots primary group.'; }
            if (problem) { AD.felruta(problem); return; }
            if (d.bort.indexOf(g) >= 0) { d.bort.splice(d.bort.indexOf(g), 1); } else { d.lagg.push(g); }
            api.ritaOm();
          } });
        } }, ['Add...']),
        el('button', { class: 'win-knapp', onclick: function () {
          if (!markerad) { return; }
          if (markerad === 'g-domainusers' || markerad === 'g-domaincomputers') { AD.felruta('The primary group cannot be removed. Set another group as primary if you want to remove this one.\n\n(Domain Users är primary group. Den ska vara kvar.)'); return; }
          if (d.lagg.indexOf(markerad) >= 0) { d.lagg.splice(d.lagg.indexOf(markerad), 1); } else { d.bort.push(markerad); }
          api.ritaOm();
        } }, ['Remove'])
      ]));
      var o = k.objekt[id];
      if (o.typ !== 'group') {
        b.appendChild(el('p', { class: 'win-liten' }, ['Primary group: ', el('b', { text: o.typ === 'user' ? 'Domain Users' : 'Domain Computers' })]));
      }
      b.appendChild(el('p', { class: 'win-liten svag', text: 'Ändringar här gäller först när du trycker OK eller Apply. Användaren märker nya grupper först efter att ha loggat ut och in igen.' }));
    } };
  }

  function sparaMedlemskap(A, id, d) {
    var fel = [];
    d.lagg.forEach(function (g) { var r = AD.laggTillMedlem(A.k, g, id); if (!r.ok && !/already/.test(r.fel)) { fel.push(r.fel); } });
    d.bort.forEach(function (g) { var r = AD.taBortMedlem(A.k, g, id); if (!r.ok) { fel.push(r.fel); } });
    d.lagg = []; d.bort = [];
    return fel;
  }

  function egenskaperAnv(A, id) {
    var k = A.k, u = k.objekt[id];
    var d = {
      fornamn: u.fornamn, initialer: u.initialer, efternamn: u.efternamn, visningsnamn: u.visningsnamn, beskrivning: u.beskrivning,
      kontor: u.kontor, telefon: u.telefon, epost: u.epost, titel: u.titel, avdelning: u.avdelning, foretag: u.foretag, chef: u.chef,
      upnPrefix: u.upn.split('@')[0], masteByta: u.masteByta, kanInteByta: u.kanInteByta, aldrigUtgar: u.aldrigUtgar,
      avstangd: !u.aktiverad, lasUpp: false, utgar: u.utgar, hemBokstav: u.hemBokstav || 'H:', hemSokvag: u.hemSokvag,
      lagg: [], bort: []
    };
    var dlg = AD.dialog({
      titel: u.namn + ' Properties', bredd: 520, ikon: 'user',
      flikar: [
        { namn: 'General', rita: function (b) {
          b.appendChild(el('div', { class: 'win-rubrik' }, [AD.ikonFor(u), el('span', { text: u.namn })]));
          [['First name:', 'fornamn'], ['Initials:', 'initialer'], ['Last name:', 'efternamn'], ['Display name:', 'visningsnamn'], ['Description:', 'beskrivning'],
            ['Office:', 'kontor'], ['Telephone number:', 'telefon'], ['E-mail:', 'epost']].forEach(function (f) {
            b.appendChild(AD.falt(f[0], d[f[1]], function (v) { d[f[1]] = v; }).rad);
          });
        } },
        { namn: 'Account', rita: function (b) {
          b.appendChild(el('div', { class: 'win-rad' }, [AD.falt('User logon name:', d.upnPrefix, function (v) { d.upnPrefix = v; }).rad, el('span', { class: 'win-suffix', text: '@' + AD.DOMAN.namn })]));
          b.appendChild(el('div', { class: 'win-liten', text: 'User logon name (pre-Windows 2000):' }));
          b.appendChild(el('div', { class: 'win-rad' }, [el('span', { class: 'win-suffix', text: AD.DOMAN.netbios + '\\' }), AD.falt('', u.sam, null, { av: true }).input]));
          b.appendChild(AD.bock(u.last ? 'Unlock account. This account is currently locked out on this Active Directory Domain Controller.' : 'Unlock account', d.lasUpp, function (v) { d.lasUpp = v; }, !u.last,
            u.last ? 'Kontot är LÅST efter för många fel lösenord. Bocka i för att låsa upp.' : 'Kontot är inte låst'));
          b.appendChild(AD.grupprad('Account options:', [
            AD.bock('User must change password at next logon', d.masteByta, function (v) { d.masteByta = v; }, false, 'Användaren måste välja nytt lösenord nästa gång'),
            AD.bock('User cannot change password', d.kanInteByta, function (v) { d.kanInteByta = v; }, false, 'Användaren får inte byta själv'),
            AD.bock('Password never expires', d.aldrigUtgar, function (v) { d.aldrigUtgar = v; }, false, 'Lösenordet går aldrig ut (undvik)'),
            AD.bock('Account is disabled', d.avstangd, function (v) { d.avstangd = v; }, false, 'Inaktiverat: ingen kan logga in')
          ]));
          var datum = el('input', { type: 'date', value: d.utgar || '', disabled: !d.utgar, 'aria-label': 'End of' });
          datum.addEventListener('change', function () { d.utgar = datum.value || null; });
          b.appendChild(AD.grupprad('Account expires', [
            AD.radio('utgar', [['aldrig', 'Never'], ['datum', 'End of:']], d.utgar ? 'datum' : 'aldrig', function (v) {
              if (v === 'aldrig') { d.utgar = null; datum.disabled = true; } else { datum.disabled = false; d.utgar = datum.value || AD.datumText(new Date(AD.NU.getTime() + 30 * 864e5)); datum.value = d.utgar; }
            }), datum
          ]));
          var pol = AD.domanPolicy(k);
          var losenUtgar = new Date(u.losenSatt + 'T08:00:00'); losenUtgar.setDate(losenUtgar.getDate() + pol.maxAlder);
          b.appendChild(el('p', { class: 'win-liten svag', text: 'Senast inloggad: ' + (u.senast || 'aldrig') + '  ·  Lösenord satt: ' + (u.masteByta ? '(måste bytas)' : u.losenSatt) +
            (pol.maxAlder && !u.aldrigUtgar && !u.masteByta ? '  ·  går ut: ' + AD.datumText(losenUtgar) : '') + '  ·  Fel lösenord i rad: ' + (u.felforsok || 0) }));
        } },
        { namn: 'Profile', rita: function (b) {
          b.appendChild(AD.grupprad('Home folder', [
            el('div', { class: 'win-rad' }, [
              el('span', { text: 'Connect:' }),
              (function () {
                var s = el('select', { 'aria-label': 'Enhetsbokstav' }, 'HIJKLMNPQUVWXYZ'.split('').map(function (c) { return el('option', { value: c + ':', text: c + ':' }); }));
                s.value = d.hemBokstav || 'H:';
                s.addEventListener('change', function () { d.hemBokstav = s.value; });
                return s;
              })(),
              el('span', { text: 'To:' }),
              (function () { var f = AD.falt('', d.hemSokvag, function (v) { d.hemSokvag = v; }); f.input.placeholder = '\\\\FIL01\\Hem$\\%username%'; return f.rad; })()
            ])
          ]));
          b.appendChild(el('p', { class: 'win-liten svag', text: 'Hemmappen blir en egen enhet för användaren. Skriv \\\\FIL01\\Hem$\\%username% så skapas mappen och användaren får Full control på den. $ i slutet av delningsnamnet gör att den inte syns när man bläddrar i nätverket.' }));
        } },
        { namn: 'Organization', rita: function (b, api) {
          [['Title:', 'titel'], ['Department:', 'avdelning'], ['Company:', 'foretag']].forEach(function (f) { b.appendChild(AD.falt(f[0], d[f[1]], function (v) { d[f[1]] = v; }).rad); });
          b.appendChild(AD.grupprad('Manager', [
            el('div', { class: 'win-rad' }, [
              el('input', { type: 'text', value: d.chef && k.objekt[d.chef] ? k.objekt[d.chef].namn : '', disabled: true, 'aria-label': 'Manager' }),
              el('button', { class: 'win-knapp', onclick: function () { AD.valjObjekt(k, { titel: 'Select User', typer: ['user'], utom: [id], nar: function (c) { d.chef = c; api.ritaOm(); } }); } }, ['Change...']),
              el('button', { class: 'win-knapp', onclick: function () { d.chef = null; api.ritaOm(); } }, ['Clear'])
            ])
          ]));
          var rapporter = Object.keys(k.objekt).filter(function (n) { return k.objekt[n].chef === id; });
          b.appendChild(el('p', { class: 'win-liten', text: 'Direct reports: ' + (rapporter.map(function (n) { return k.objekt[n].namn; }).join(', ') || '(inga)') }));
        } },
        medlemAvFlik(A, id, d)
      ],
      knappar: [
        { text: 'OK', primar: true, gor: function () { return spara(); } },
        { text: 'Cancel' },
        { text: 'Apply', stannaKvar: true, gor: function () { if (spara()) { dlg.ritaOm(); } } }
      ]
    });
    function spara() {
      var nyUpn = d.upnPrefix.trim() + '@' + AD.DOMAN.namn;
      if (!d.upnPrefix.trim()) { AD.felruta('User logon name får inte vara tomt.'); return false; }
      var r = AD.andra(k, id, {
        fornamn: d.fornamn, initialer: d.initialer, efternamn: d.efternamn, visningsnamn: d.visningsnamn, beskrivning: d.beskrivning,
        kontor: d.kontor, telefon: d.telefon, epost: d.epost, titel: d.titel, avdelning: d.avdelning, foretag: d.foretag, chef: d.chef,
        masteByta: d.masteByta, kanInteByta: d.kanInteByta, aldrigUtgar: d.aldrigUtgar, utgar: d.utgar, upn: nyUpn
      });
      if (!r.ok) { AD.felruta(r.fel); return false; }
      if ((d.hemSokvag || '') !== (u.hemSokvag || '') || (d.hemSokvag && d.hemBokstav !== u.hemBokstav)) {
        var h = AD.sattHemmapp(k, id, d.hemBokstav, d.hemSokvag);
        if (!h.ok) { AD.felruta(h.fel); return false; }
        d.hemSokvag = k.objekt[id].hemSokvag;
      }
      if (d.avstangd === u.aktiverad) { var a = AD.satAktiverad(k, id, !d.avstangd); if (!a.ok) { AD.felruta(a.fel); return false; } }
      if (d.lasUpp) { AD.lasUpp(k, id); d.lasUpp = false; }
      var fel = sparaMedlemskap(A, id, d);
      A.andrat();
      if (fel.length) { AD.felruta(fel.join('\n\n')); return false; }
      return true;
    }
  }

  function egenskaperGrupp(A, id) {
    var k = A.k, g = k.objekt[id];
    var d = { beskrivning: g.beskrivning, epost: g.epost, omfang: g.omfang, sort: g.sort, lagg: [], bort: [], mLagg: [], mBort: [] };
    var dlg = AD.dialog({
      titel: g.namn + ' Properties', bredd: 520, ikon: 'group',
      flikar: [
        { namn: 'General', rita: function (b) {
          b.appendChild(el('div', { class: 'win-rubrik' }, [AD.ikon('group'), el('span', { text: g.namn })]));
          b.appendChild(AD.falt('Group name (pre-Windows 2000):', g.sam, null, { av: true }).rad);
          b.appendChild(AD.falt('Description:', d.beskrivning, function (v) { d.beskrivning = v; }).rad);
          b.appendChild(AD.falt('E-mail:', d.epost, function (v) { d.epost = v; }).rad);
          var inbyggd = g.foralder === 'c-builtin';
          b.appendChild(el('div', { class: 'win-tva' }, [
            AD.grupprad('Group scope', [inbyggd ? el('p', { class: 'win-liten', text: 'Builtin local (kan inte ändras)' }) : AD.radio('gomf', [['DomainLocal', 'Domain local'], ['Global', 'Global'], ['Universal', 'Universal']], d.omfang, function (v) { d.omfang = v; })]),
            AD.grupprad('Group type', [AD.radio('gsort', [['Security', 'Security'], ['Distribution', 'Distribution']], d.sort, function (v) { d.sort = v; })])
          ]));
          b.appendChild(el('p', { class: 'win-liten svag', text: d.sort === 'Distribution' ? 'Distribution: bara e-postlista. Den här gruppen ger inga behörigheter till mappar.' : 'Security: kan få behörigheter till mappar och skrivare, och användas i GPO:ers Security Filtering.' }));
        } },
        { namn: 'Members', rita: function (b, api) {
          var nu = g.medlemmar.filter(function (m) { return d.mBort.indexOf(m) < 0 && k.objekt[m]; }).concat(d.mLagg);
          var markerad = null;
          if (id === 'g-domainusers') { b.appendChild(el('p', { class: 'win-liten', text: 'Alla användare är medlemmar via sin primary group, de visas inte här i Windows heller.' })); }
          b.appendChild(el('p', { class: 'win-liten', text: 'Members:' }));
          b.appendChild(AD.tabell(['Name', 'Active Directory Domain Services Folder'], nu.map(function (m) {
            var x = k.objekt[m];
            return { id: m, celler: [el('span', { class: 'win-namn' }, [AD.ikonFor(x), el('span', { text: x.namn + (d.mLagg.indexOf(m) >= 0 ? ' (ny)' : '') })]), AD.sokvag(k, x.foralder)] };
          }), { val: function (m) { markerad = m; }, dubbel: function (m) { egenskaper(A, m); }, tom: '(inga medlemmar)' }));
          b.appendChild(el('div', { class: 'win-rad' }, [
            el('button', { class: 'win-knapp', onclick: function () {
              AD.valjObjekt(k, { titel: 'Select Users, Contacts, Computers, or Groups', typer: ['user', 'group', 'computer'], utom: nu.concat([id]), nar: function (m) {
                var problem = AD.kanVaraMedlem(k, id, m);
                if (id === 'g-domainusers' || id === 'g-domaincomputers') { problem = 'Alla är redan med i ' + g.namn + ' (primary group).'; }
                if (problem) { AD.felruta(problem); return; }
                if (d.mBort.indexOf(m) >= 0) { d.mBort.splice(d.mBort.indexOf(m), 1); } else { d.mLagg.push(m); }
                api.ritaOm();
              } });
            } }, ['Add...']),
            el('button', { class: 'win-knapp', onclick: function () {
              if (!markerad) { return; }
              if (d.mLagg.indexOf(markerad) >= 0) { d.mLagg.splice(d.mLagg.indexOf(markerad), 1); } else { d.mBort.push(markerad); }
              api.ritaOm();
            } }, ['Remove'])
          ]));
          b.appendChild(el('p', { class: 'win-liten svag', text: 'Dubbelklicka på en medlem för att öppna den.' }));
        } },
        medlemAvFlik(A, id, d)
      ],
      knappar: [
        { text: 'OK', primar: true, gor: function () { return spara(); } },
        { text: 'Cancel' },
        { text: 'Apply', stannaKvar: true, gor: function () { if (spara()) { dlg.ritaOm(); } } }
      ]
    });
    function spara() {
      var falt = { beskrivning: d.beskrivning, epost: d.epost, sort: d.sort };
      if (g.foralder !== 'c-builtin') { falt.omfang = d.omfang; }
      var r = AD.andra(k, id, falt);
      if (!r.ok) { AD.felruta(r.fel); return false; }
      var fel = [];
      d.mLagg.forEach(function (m) { var x = AD.laggTillMedlem(k, id, m); if (!x.ok) { fel.push(x.fel); } });
      d.mBort.forEach(function (m) { var x = AD.taBortMedlem(k, id, m); if (!x.ok) { fel.push(x.fel); } });
      d.mLagg = []; d.mBort = [];
      fel = fel.concat(sparaMedlemskap(A, id, d));
      A.andrat();
      if (fel.length) { AD.felruta(fel.join('\n\n')); return false; }
      return true;
    }
  }

  function egenskaperDator(A, id) {
    var k = A.k, c = k.objekt[id];
    var d = { beskrivning: c.beskrivning, lagg: [], bort: [] };
    AD.dialog({
      titel: c.namn + ' Properties', bredd: 500, ikon: 'computer',
      flikar: [
        { namn: 'General', rita: function (b) {
          b.appendChild(el('div', { class: 'win-rubrik' }, [AD.ikonFor(c), el('span', { text: c.namn })]));
          b.appendChild(AD.falt('Computer name (pre-Windows 2000):', c.namn, null, { av: true }).rad);
          b.appendChild(AD.falt('DNS name:', c.dnsNamn, null, { av: true }).rad);
          b.appendChild(AD.falt('Role:', c.foralder === 'ou-dc' ? 'Domain controller' : 'Workstation or server', null, { av: true }).rad);
          b.appendChild(AD.falt('Description:', d.beskrivning, function (v) { d.beskrivning = v; }).rad);
          b.appendChild(el('p', { class: 'win-liten svag', text: 'Plats: ' + AD.sokvag(k, c.foralder) + (c.foralder === 'c-computers' ? '  (containern Computers: inga GPO:er kan länkas hit, flytta datorn till en OU)' : '') }));
        } },
        { namn: 'Operating System', rita: function (b) {
          b.appendChild(AD.falt('Name:', c.os, null, { av: true }).rad);
          b.appendChild(AD.falt('Version:', /2022/.test(c.os) ? '10.0 (20348)' : '10.0 (26100)', null, { av: true }).rad);
        } },
        medlemAvFlik(A, id, d)
      ],
      knappar: [
        { text: 'OK', primar: true, gor: function () {
          var r = AD.andra(k, id, { beskrivning: d.beskrivning });
          if (!r.ok) { AD.felruta(r.fel); return false; }
          var fel = sparaMedlemskap(A, id, d);
          A.andrat();
          if (fel.length) { AD.felruta(fel.join('\n\n')); return false; }
        } },
        { text: 'Cancel' }
      ]
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
