/* ============================================================
   vy-filer.js  –  Utforskaren på filservern FIL01
   ============================================================
   Högerklicka på en mapp › Properties. Där finns:
     Sharing   delningen (\\FIL01\Namn) och Share-behörigheterna
     Security  NTFS-behörigheterna, Advanced (arv) och Effective Access
   ============================================================ */
(function (rot) {
  'use strict';
  var AD = rot.AD = rot.AD || {};
  var el = AD.el;
  AD.vyer = AD.vyer || {};

  function svar(A, r) { if (r && r.ok === false) { AD.felruta(r.fel); return false; } A.andrat(); return true; }

  AD.vyer.filer = {
    namn: 'File Explorer på FIL01',
    kort: 'Filserver',
    ikon: 'delad',
    rita: function (ruta, A) {
      var V = A.filer = A.filer || { mapp: 'm-data', valt: null, oppna: { 'm-d': true, 'm-data': true } };
      var k = A.k;
      if (!k.filer.mappar[V.mapp]) { V.mapp = 'm-data'; }

      var adress = el('div', { class: 'win-adress' }, [AD.ikon('disk'), el('span', { text: 'This PC › ' + AD.mappSokvag(k, V.mapp).replace(/\\/g, ' › ').replace('D:', 'Data (D:)') })]);
      var verktyg = el('div', { class: 'win-verktyg' }, [
        el('button', { class: 'win-vknapp', title: 'Ny mapp här', onclick: function () { nyMapp(A, V.mapp); } }, [AD.ikon('mapp'), el('span', { text: 'New folder' })]),
        el('button', { class: 'win-vknapp', title: 'Egenskaper för markerad mapp (eller mappen du står i)', onclick: function () { egenskaper(A, V.valt && k.filer.mappar[V.valt] ? V.valt : V.mapp); } }, [AD.ikon('egenskaper'), el('span', { text: 'Properties' })]),
        el('span', { class: 'win-fyll' }),
        adress
      ]);
      var trad = el('div', { class: 'win-trad', role: 'tree', 'aria-label': 'Mappar på FIL01' });
      var lista = el('div', { class: 'win-lista' });
      ruta.appendChild(verktyg);
      ruta.appendChild(el('div', { class: 'win-delad' }, [trad, lista]));
      ruta.appendChild(el('div', { class: 'win-status', text: 'Högerklicka på en mapp › Properties för behörigheter. Mappar med delningsikon är delade på nätverket.' }));

      trad.appendChild(el('div', { class: 'win-trad-rad', style: 'padding-left:4px' }, [el('span', { class: 'win-pil', text: '▾' }), AD.ikon('pc'), el('span', { text: 'This PC (FIL01)' })]));
      (function nod(id, niva) {
        var m = k.filer.mappar[id];
        var barn = AD.mappBarn(k, id).sort(namnOrdning);
        var rad = el('div', {
          class: 'win-trad-rad' + (V.mapp === id ? ' vald' : ''), role: 'treeitem', tabindex: '0', style: 'padding-left:' + (niva * 16 + 4) + 'px',
          onclick: function () { V.mapp = id; V.valt = null; V.oppna[id] = true; A.ritaOm(); },
          oncontextmenu: function (e) { menyMapp(A, e, id); },
          onkeydown: function (e) { if (e.key === 'Enter') { rad.click(); } }
        }, [
          el('span', { class: 'win-pil', text: barn.length ? (V.oppna[id] ? '▾' : '▸') : '', onclick: function (e) { e.stopPropagation(); V.oppna[id] = !V.oppna[id]; A.ritaOm(); } }),
          AD.ikon(id === 'm-d' ? 'disk' : (m.dela ? 'delad' : 'mapp')), el('span', { text: id === 'm-d' ? 'Data (D:)' : m.namn })
        ]);
        trad.appendChild(rad);
        if (V.oppna[id]) { barn.forEach(function (b) { nod(b.id, niva + 1); }); }
      })('m-d', 1);

      var m = k.filer.mappar[V.mapp];
      var rader = AD.mappBarn(k, V.mapp).sort(namnOrdning).map(function (b) {
        return { id: b.id, celler: [el('span', { class: 'win-namn' }, [AD.ikon(b.dela ? 'delad' : 'mapp'), el('span', { text: b.namn })]), 'File folder', b.dela ? '\\\\FIL01\\' + b.dela.namn : (b.arv ? '' : 'egna behörigheter')] };
      }).concat((m.filer || []).map(function (f) {
        return { id: 'fil:' + f, celler: [el('span', { class: 'win-namn' }, [AD.ikon('fil'), el('span', { text: f })]), (f.split('.').pop() || '').toUpperCase() + ' File', ''] };
      }));
      lista.appendChild(el('div', { class: 'win-lista-titel', text: AD.mappSokvag(k, V.mapp) + (AD.unc(k, V.mapp) ? '   (' + AD.unc(k, V.mapp) + ')' : '') }));
      lista.appendChild(AD.tabell(['Name', 'Type', 'Delad som / info'], rader, {
        valt: V.valt, tom: 'This folder is empty.',
        val: function (id) { V.valt = id; },
        dubbel: function (id) { if (k.filer.mappar[id]) { V.mapp = id; V.oppna[id] = true; V.valt = null; A.ritaOm(); } },
        meny: function (e, id) { if (k.filer.mappar[id]) { menyMapp(A, e, id); } }
      }));
    }
  };

  function namnOrdning(a, b) { return a.namn.localeCompare(b.namn, 'sv'); }

  function menyMapp(A, e, id) {
    AD.meny(e, [
      { text: 'Open', gor: function () { A.filer.mapp = id; A.filer.oppna[id] = true; A.ritaOm(); } },
      { text: 'New folder', av: id === 'm-d' && false, gor: function () { nyMapp(A, id); } },
      { sep: true },
      { text: 'Properties', fet: true, gor: function () { egenskaper(A, id); } }
    ]);
  }

  function nyMapp(A, foralder) {
    var namn = 'New folder';
    AD.dialog({
      titel: 'New folder', bredd: 360,
      rita: function (b) { b.appendChild(AD.falt('Name:', namn, function (v) { namn = v; }).rad); },
      knappar: [{ text: 'OK', primar: true, gor: function () { return svar(A, AD.nyMapp(A.k, foralder, namn)); } }, { text: 'Cancel' }]
    });
  }

  /* ---------------- Properties: General, Sharing, Security ---------------- */

  function egenskaper(A, id) {
    var k = A.k, m = k.filer.mappar[id];
    AD.dialog({
      titel: (id === 'm-d' ? 'Data (D:)' : m.namn) + ' Properties', bredd: 470, ikon: 'mapp',
      startFlik: A.filer && A.filer.flik || 0,
      flikar: [
        { namn: 'General', rita: function (b) {
          b.appendChild(el('div', { class: 'win-rubrik' }, [AD.ikon(m.dela ? 'delad' : 'mapp'), el('span', { text: m.namn })]));
          b.appendChild(AD.falt('Type:', 'File folder', null, { av: true }).rad);
          b.appendChild(AD.falt('Location:', AD.mappSokvag(k, m.foralder) || '', null, { av: true }).rad);
          b.appendChild(AD.falt('Contains:', (m.filer || []).length + ' Files, ' + AD.mappBarn(k, id).length + ' Folders', null, { av: true }).rad);
        } },
        { namn: 'Sharing', rita: function (b, api) { ritaDelning(A, id, b, api); } },
        { namn: 'Security', rita: function (b, api) { ritaSakerhet(A, id, b, api); } }
      ],
      knappar: [{ text: 'Close', primar: true }]
    });
  }

  function ritaDelning(A, id, b, api) {
    var k = A.k, m = k.filer.mappar[id];
    var d = AD.delningFor(k, id);
    b.appendChild(AD.grupprad('Network File and Folder Sharing', [
      el('div', { class: 'win-rubrik' }, [AD.ikon(m.dela ? 'delad' : 'mapp'), el('span', { text: m.namn }), el('span', { class: 'win-liten', text: m.dela ? '  Shared' : '  Not Shared' })]),
      el('p', { class: 'win-liten' }, ['Network Path: ', el('b', { text: m.dela ? '\\\\FIL01\\' + m.dela.namn : (d ? AD.unc(k, id) + '  (ligger i delningen ' + d.dela.namn + ')' : 'Not Shared') })])
    ]));
    b.appendChild(AD.grupprad('Advanced Sharing', [
      el('p', { class: 'win-liten', text: 'Set custom permissions, create multiple shares, and set other advanced sharing options.' }),
      el('button', { class: 'win-knapp', onclick: function () { avanceradDelning(A, id, api); } }, ['Advanced Sharing...'])
    ]));
    b.appendChild(el('p', { class: 'win-liten svag', text: 'Share-behörigheter gäller bara när man går via nätverket. Över nätverket gäller det strängaste av Share och NTFS (fliken Security).' }));
  }

  function avanceradDelning(A, id, foraldrApi) {
    var k = A.k, m = k.filer.mappar[id];
    var d = { pa: !!m.dela, namn: m.dela ? m.dela.namn : m.namn.replace(/[åä]/gi, 'a').replace(/ö/gi, 'o') };
    AD.dialog({
      titel: 'Advanced Sharing', bredd: 420,
      rita: function (b, api) {
        b.appendChild(AD.bock('Share this folder', d.pa, function (v) { d.pa = v; api.ritaOm(); }, false, 'Dela mappen på nätverket'));
        b.appendChild(AD.grupprad('Settings', [
          AD.falt('Share name:', d.namn, function (v) { d.namn = v; }, { av: !d.pa }).rad,
          el('p', { class: 'win-liten svag', text: 'Ett $ sist i namnet (t.ex. Hem$) gör delningen dold när man bläddrar.' }),
          el('button', { class: 'win-knapp', disabled: !d.pa || !m.dela, onclick: function () { delaBehorighet(A, id); }, title: m.dela ? '' : 'Tryck Apply först så att mappen blir delad' }, ['Permissions'])
        ]));
      },
      knappar: [
        { text: 'OK', primar: true, gor: function () { var r = spara(); if (r && foraldrApi) { foraldrApi.ritaOm(); } return r; } },
        { text: 'Cancel' },
        { text: 'Apply', stannaKvar: true, gor: function (api) { if (spara()) { api.ritaOm(); if (foraldrApi) { foraldrApi.ritaOm(); } } } }
      ]
    });
    function spara() {
      var r = d.pa ? AD.delaMapp(k, id, d.namn) : AD.slutaDela(k, id);
      return svar(A, r);
    }
  }

  /* Share-behörigheterna: Full Control, Change, Read */
  function delaBehorighet(A, id) {
    var k = A.k, m = k.filer.mappar[id];
    var vald = m.dela.acl.length ? m.dela.acl[0].vem : null;
    AD.dialog({
      titel: 'Permissions for ' + m.dela.namn, bredd: 440,
      rita: function (b, api) {
        var vemLista = unika(m.dela.acl.map(function (a) { return a.vem; }));
        if (vald && vemLista.indexOf(vald) < 0) { vald = vemLista[0] || null; }
        b.appendChild(el('p', { class: 'win-liten', text: 'Share Permissions · Group or user names:' }));
        b.appendChild(namnLista(k, vemLista, vald, function (v) { vald = v; api.ritaOm(); }));
        b.appendChild(el('div', { class: 'win-rad hoger' }, [
          el('button', { class: 'win-knapp', onclick: function () {
            AD.valjObjekt(k, { titel: 'Select Users, Computers, or Groups', typer: ['user', 'group'], special: true, nar: function (v) {
              if (!m.dela.acl.some(function (a) { return a.vem === v; })) { AD.sattDelaAce(k, id, v, 'tillat', 'rx'); A.andrat(); }
              vald = v; api.ritaOm();
            } });
          } }, ['Add...']),
          el('button', { class: 'win-knapp', disabled: !vald, onclick: function () { AD.taBortDelaAce(k, id, vald); A.andrat(); vald = null; api.ritaOm(); } }, ['Remove'])
        ]));
        if (vald) {
          b.appendChild(rutnat(AD.DELA, 'Permissions for ' + AD.kortNamn(k, vald), function (typ) {
            var a = m.dela.acl.filter(function (x) { return x.vem === vald && x.typ === typ; })[0];
            return { egna: a ? a.bitar : '', arvda: '' };
          }, function (typ, niva, pa) {
            var a = m.dela.acl.filter(function (x) { return x.vem === vald && x.typ === typ; })[0];
            var bitar = andraBitar(a ? a.bitar : '', niva, pa, AD.DELA);
            AD.sattDelaAce(k, id, vald, typ, bitar);
            if (!m.dela.acl.some(function (x) { return x.vem === vald; })) { AD.sattDelaAce(k, id, vald, 'tillat', ''); }
            A.andrat(); api.ritaOm();
          }));
        }
        b.appendChild(el('p', { class: 'win-liten svag', text: 'Vanligt på företag: Authenticated Users får Full Control här, och NTFS (fliken Security) bestämmer vem som får vad.' }));
      },
      knappar: [{ text: 'OK', primar: true }]
    });
  }

  function unika(lista) { var ut = []; lista.forEach(function (x) { if (ut.indexOf(x) < 0) { ut.push(x); } }); return ut; }

  function namnLista(k, vemLista, vald, val) {
    var ruta = el('div', { class: 'win-namnlista', role: 'listbox' });
    vemLista.forEach(function (v) {
      var o = k.objekt[v];
      ruta.appendChild(el('button', { class: 'win-traff' + (v === vald ? ' vald' : ''), role: 'option', type: 'button', onclick: function () { val(v); } }, [
        o ? AD.ikonFor(o) : AD.ikon('group'), el('span', { text: AD.namnPa(k, v) })
      ]));
    });
    if (!vemLista.length) { ruta.appendChild(el('div', { class: 'win-liten svag', text: '(ingen har behörighet)' })); }
    return ruta;
  }

  /* Rutnätet med Allow/Deny-rutor. nivaer = AD.NTFS eller AD.DELA.
     hamta(typ) svarar {egna, arvda} bitar. andra(typ, niva, pa) gör ändringen. */
  function rutnat(nivaer, titel, hamta, andra) {
    var t = el('table', { class: 'win-rutnat' });
    t.appendChild(el('thead', null, [el('tr', null, [el('th', { text: titel }), el('th', { text: 'Allow' }), el('th', { text: 'Deny' })])]));
    var tb = el('tbody');
    var tillat = hamta('tillat'), neka = hamta('neka');
    nivaer.forEach(function (n) {
      function ruta(typ, h) {
        var egen = AD.harBitar(h.egna, n.bitar), arvd = AD.harBitar(h.arvda, n.bitar);
        var c = el('input', { type: 'checkbox', checked: egen || arvd, disabled: !andra || (arvd && !egen), 'aria-label': n.namn + ' ' + (typ === 'tillat' ? 'Allow' : 'Deny'), title: arvd && !egen ? 'Ärvd från mappen ovanför (grå): ändras där, eller stäng av arvet under Advanced' : '' });
        if (andra) { c.addEventListener('change', function () { andra(typ, n, c.checked); }); }
        return el('td', { class: arvd && !egen ? 'arvd' : '' }, [c]);
      }
      tb.appendChild(el('tr', { title: n.sv }, [el('td', { text: n.namn }), ruta('tillat', tillat), ruta('neka', neka)]));
    });
    t.appendChild(tb);
    return t;
  }

  /* Bocka i en nivå: lägg till dess bitar. Bocka ur: ta bort nivåns "egna" bit,
     så att t.ex. Modify försvinner men Read & execute blir kvar (som i Windows). */
  function andraBitar(fore, niva, pa, nivaer) {
    if (pa) { return AD.bitar(fore + niva.bitar); }
    var bort = niva.egen;
    var ut = '';
    for (var i = 0; i < fore.length; i++) { if (bort.indexOf(fore[i]) < 0) { ut += fore[i]; } }
    return ut;
  }

  /* ---------------- Fliken Security (NTFS) ---------------- */

  function ritaSakerhet(A, id, b, api) {
    var k = A.k;
    var acl = AD.helaAcl(k, id);
    var vemLista = unika(acl.map(function (a) { return a.vem; }));
    A.filer.sakVald = vemLista.indexOf(A.filer.sakVald) >= 0 ? A.filer.sakVald : vemLista[0];
    var vald = A.filer.sakVald;
    b.appendChild(el('p', { class: 'win-liten' }, ['Object name: ', el('b', { text: AD.mappSokvag(k, id) })]));
    b.appendChild(el('p', { class: 'win-liten', text: 'Group or user names:' }));
    b.appendChild(namnLista(k, vemLista, vald, function (v) { A.filer.sakVald = v; api.ritaOm(); }));
    b.appendChild(el('div', { class: 'win-rad hoger' }, [
      el('span', { class: 'win-liten', text: 'To change permissions, click Edit.' }),
      el('button', { class: 'win-knapp', onclick: function () { redigeraNtfs(A, id, api); } }, ['Edit...'])
    ]));
    if (vald) {
      b.appendChild(rutnat(AD.NTFS, 'Permissions for ' + AD.kortNamn(k, vald), function (typ) { return bitarFor(acl, vald, typ); }, null));
    }
    b.appendChild(el('div', { class: 'win-rad hoger' }, [
      el('span', { class: 'win-liten', text: 'For special permissions or advanced settings, click Advanced.' }),
      el('button', { class: 'win-knapp', onclick: function () { avancerat(A, id, api); } }, ['Advanced'])
    ]));
  }

  function bitarFor(acl, vem, typ) {
    var egna = '', arvda = '';
    acl.forEach(function (a) { if (a.vem === vem && a.typ === typ) { if (a.arvd) { arvda += a.bitar; } else { egna += a.bitar; } } });
    return { egna: AD.bitar(egna), arvda: AD.bitar(arvda) };
  }

  function redigeraNtfs(A, id, foraldrApi) {
    var k = A.k, m = k.filer.mappar[id];
    AD.dialog({
      titel: 'Permissions for ' + m.namn, bredd: 460,
      rita: function (b, api) {
        var acl = AD.helaAcl(k, id);
        var vemLista = unika(acl.map(function (a) { return a.vem; }));
        var vald = vemLista.indexOf(A.filer.sakVald) >= 0 ? A.filer.sakVald : vemLista[0];
        b.appendChild(el('p', { class: 'win-liten', text: 'Security · Group or user names:' }));
        b.appendChild(namnLista(k, vemLista, vald, function (v) { A.filer.sakVald = v; api.ritaOm(); }));
        b.appendChild(el('div', { class: 'win-rad hoger' }, [
          el('button', { class: 'win-knapp', onclick: function () {
            AD.valjObjekt(k, { titel: 'Select Users, Computers, Service Accounts, or Groups', typer: ['user', 'group', 'computer'], special: true, nar: function (v) {
              if (!AD.helaAcl(k, id).some(function (a) { return a.vem === v; })) { AD.sattAce(k, id, v, 'tillat', 'rx'); A.andrat(); }
              A.filer.sakVald = v; api.ritaOm();
            } });
          } }, ['Add...']),
          el('button', { class: 'win-knapp', disabled: !vald, onclick: function () {
            var r = AD.taBortAce(k, id, vald);
            if (!r.ok) { AD.meddelande('Windows Security', r.fel, 'fel'); return; }
            A.andrat(); A.filer.sakVald = null; api.ritaOm();
          } }, ['Remove'])
        ]));
        if (vald) {
          b.appendChild(rutnat(AD.NTFS, 'Permissions for ' + AD.kortNamn(k, vald), function (typ) { return bitarFor(acl, vald, typ); }, function (typ, niva, pa) {
            var fore = m.acl.filter(function (a) { return a.vem === vald && a.typ === typ; })[0];
            AD.sattAce(k, id, vald, typ, andraBitar(fore ? fore.bitar : '', niva, pa, AD.NTFS));
            A.andrat(); api.ritaOm();
          }));
        }
        b.appendChild(el('p', { class: 'win-liten svag', text: 'Grå rutor är ärvda från mappen ovanför. Ge behörigheter till GRUPPER, inte enskilda personer.' }));
      },
      knappar: [{ text: 'OK', primar: true }],
      stangd: function () { if (foraldrApi) { foraldrApi.ritaOm(); } }
    });
  }

  /* ---------------- Advanced Security Settings ---------------- */

  function avancerat(A, id, foraldrApi) {
    var k = A.k, m = k.filer.mappar[id];
    AD.dialog({
      titel: 'Advanced Security Settings for ' + m.namn, bredd: 680,
      startFlik: 0,
      flikar: [
        { namn: 'Permissions', rita: function (b, api) {
          b.appendChild(el('p', { class: 'win-liten' }, ['Name: ', el('b', { text: AD.mappSokvag(k, id) })]));
          var rader = AD.helaAcl(k, id).map(function (a, i) {
            return { id: i, klass: a.arvd ? 'arvdrad' : '', celler: [a.typ === 'tillat' ? 'Allow' : 'Deny', AD.namnPa(k, a.vem), AD.bitarNamn(a.bitar), a.arvd ? AD.mappSokvag(k, a.fran) + '\\' : 'None'] };
          });
          b.appendChild(AD.tabell(['Type', 'Principal', 'Access', 'Inherited from'], rader, { tom: '(inga rader: ingen kommer åt mappen)' }));
          if (m.foralder) {
            b.appendChild(el('div', { class: 'win-rad' }, [
              m.arv ? el('button', { class: 'win-knapp', onclick: function () { stangAvArv(A, id, api); } }, ['Disable inheritance'])
                : el('button', { class: 'win-knapp', onclick: function () { svar(A, AD.slaPaArv(k, id)); api.ritaOm(); } }, ['Enable inheritance']),
              el('span', { class: 'win-liten', text: m.arv ? 'Mappen ärver behörigheter från ' + AD.mappSokvag(k, m.foralder) + '.' : 'Mappen ärver INTE behörigheter, den har en egen lista.' })
            ]));
          }
          b.appendChild(el('p', { class: 'win-liten svag', text: 'Ordning när Windows räknar: explicit Deny › explicit Allow › ärvd Deny › ärvd Allow.' }));
        } },
        { namn: 'Share', rita: function (b) {
          var d = AD.delningFor(k, id);
          if (!d) { b.appendChild(el('p', { text: 'Mappen är inte delad, och ligger inte i någon delad mapp. Den går bara att nå lokalt på servern.' })); return; }
          b.appendChild(el('p', { class: 'win-liten' }, ['Delningen ', el('b', { text: '\\\\FIL01\\' + d.dela.namn }), d.id !== id ? ' (mappen ligger inuti den)' : '']));
          b.appendChild(AD.tabell(['Type', 'Principal', 'Access'], d.dela.acl.map(function (a, i) { return { id: i, celler: [a.typ === 'tillat' ? 'Allow' : 'Deny', AD.namnPa(k, a.vem), AD.bitarNamn(a.bitar)] }; }), { tom: '(ingen får något via delningen)' }));
        } },
        { namn: 'Effective Access', rita: function (b, api) { ritaEffektiv(A, id, b, api); } }
      ],
      knappar: [{ text: 'OK', primar: true }],
      stangd: function () { if (foraldrApi) { foraldrApi.ritaOm(); } }
    });
  }

  function stangAvArv(A, id, api) {
    AD.dialog({
      titel: 'Block Inheritance', bredd: 470,
      rita: function (b) {
        b.appendChild(el('div', { class: 'win-medd' }, [AD.ikon('varning'), el('div', { class: 'win-medd-text', text: 'What would you like to do with the current inherited permissions?\n\nYou are about to block the inheritable permissions that propagate to this object from its parent.' })]));
      },
      knappar: [
        { text: 'Convert inherited permissions into explicit permissions on this object', primar: true, gor: function () { svar(A, AD.stangAvArv(A.k, id, true)); api.ritaOm(); } },
        { text: 'Remove all inherited permissions from this object', gor: function () { svar(A, AD.stangAvArv(A.k, id, false)); api.ritaOm(); } },
        { text: 'Cancel' }
      ]
    });
  }

  function ritaEffektiv(A, id, b, api) {
    var k = A.k;
    var vem = A.filer.effVem || null;
    b.appendChild(el('p', { class: 'win-liten', text: 'Effective Access visar vad en person faktiskt får göra här, med ALLA hens grupper inräknade.' }));
    b.appendChild(el('div', { class: 'win-rad' }, [
      el('span', { text: 'User/ Group: ' }), el('b', { text: vem && k.objekt[vem] ? k.objekt[vem].namn + ' (' + k.objekt[vem].sam + ')' : '(ingen vald)' }),
      el('button', { class: 'win-knapp', onclick: function () { AD.valjObjekt(k, { titel: 'Select User', typer: ['user'], nar: function (v) { A.filer.effVem = v; api.ritaOm(); } }); } }, ['Select a user'])
    ]));
    if (!vem || !k.objekt[vem]) { return; }
    var ntfs = AD.ntfsFor(k, id, vem), dela = AD.delaFor(k, id, vem), nat = AD.natverkFor(k, id, vem);
    var rader = AD.NTFS.map(function (n, i) {
      function ja(b) { return AD.harBitar(b, n.bitar) ? '✓' : '✗'; }
      return { id: i, celler: [n.namn, ja(ntfs), dela === null ? '–' : ja(dela), dela === null ? '–' : ja(nat)] };
    });
    b.appendChild(AD.tabell(['Behörighet', 'NTFS (lokalt)', 'Share', 'Över nätverket'], rader));
    var t = el('p', { class: 'win-summa' }, ['Över nätverket (', el('b', { text: AD.unc(k, id) || 'inte delad' }), '): ', el('b', { text: dela === null ? 'ingen åtkomst via nätverket' : AD.bitarNamn(nat) }), '.  Lokalt på servern: ', el('b', { text: AD.bitarNamn(ntfs) }), '.']);
    b.appendChild(t);
    var orsak = AD.forklaraAtkomst(k, id, vem);
    b.appendChild(el('p', { class: 'win-liten', text: 'Därför (raderna som gäller för personen):' }));
    b.appendChild(AD.tabell(['Var', 'Typ', 'Vem', 'Vad', 'Hur personen är med'], orsak.map(function (r, i) {
      return { id: i, klass: r.typ === 'neka' ? 'nekarad' : '', celler: [r.del + (r.arvd ? ' (ärvd)' : ''), r.typ === 'tillat' ? 'Allow' : 'Deny', AD.kortNamn(k, r.vem), AD.bitarNamn(r.bitar), r.via] };
    }), { tom: 'Ingen rad gäller för personen. Då får hen ingenting (implicit deny).' }));
  }
})(typeof window !== 'undefined' ? window : globalThis);
