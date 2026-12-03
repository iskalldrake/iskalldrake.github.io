/* ============================================================
   vy-gpmc.js  –  Group Policy Management (GPMC)
   ============================================================
   Trädet visar domänen och OU:erna, och under varje plats de
   GPO:er som är LÄNKADE dit. Under "Group Policy Objects" ligger
   alla GPO:er, länkade eller inte.

   Group Policy Modeling: välj en användare och en dator, så visas
   vilka inställningar de skulle få och vilken GPO som vinner.
   ============================================================ */
(function (rot) {
  'use strict';
  var AD = rot.AD = rot.AD || {};
  var el = AD.el;
  AD.vyer = AD.vyer || {};

  function svar(A, r) { if (r && r.ok === false) { AD.felruta(r.fel); return false; } A.andrat(); return true; }
  function gnamn(k, id) { return k.gpo.objekt[id] ? k.gpo.objekt[id].namn : id; }

  AD.vyer.gpmc = {
    namn: 'Group Policy Management',
    kort: 'GPMC',
    ikon: 'gpo',
    rita: function (ruta, A) {
      // Vad som är markerat: {typ: 'plats'|'lank'|'gpo'|'gpoer'|'modell', id, mal}
      var V = A.gpmc = A.gpmc || { val: { typ: 'plats', id: 'doman' }, oppna: { doman: true, 'ou-oresund': true, gpoer: false }, flik: 0, modell: { anv: 'u-erik.holm', dator: 'd-pc-ek02' } };
      var k = A.k;
      var trad = el('div', { class: 'win-trad', role: 'tree', 'aria-label': 'Group Policy Management' });
      var hoger = el('div', { class: 'win-lista gpmc-hoger' });
      ruta.appendChild(el('div', { class: 'win-verktyg' }, [
        el('button', { class: 'win-vknapp', title: 'Skapa en ny GPO (utan länk)', onclick: function () { nyGpo(A, null); } }, [AD.ikon('gpo'), el('span', { text: 'New GPO' })]),
        el('button', { class: 'win-vknapp', title: 'Öppna Group Policy Modeling: vad får en viss användare på en viss dator?', onclick: function () { V.val = { typ: 'modell' }; A.ritaOm(); } }, [AD.ikon('modell'), el('span', { text: 'Group Policy Modeling' })]),
        el('span', { class: 'win-fyll' }),
        el('span', { class: 'win-liten', text: 'Högerklicka på domänen, en OU eller en länk för fler val' })
      ]));
      ruta.appendChild(el('div', { class: 'win-delad' }, [trad, hoger]));
      ruta.appendChild(el('div', { class: 'win-status', text: 'Ordning: LSDOU. Närmast användaren/datorn vinner, Enforced vinner över allt nedanför.' }));

      function rad(niva, ikon, text, valt, klick, meny, pil, extra) {
        var r = el('div', { class: 'win-trad-rad' + (valt ? ' vald' : ''), role: 'treeitem', tabindex: '0', style: 'padding-left:' + (niva * 16 + 4) + 'px',
          onclick: klick, oncontextmenu: meny || null, onkeydown: function (e) { if (e.key === 'Enter') { klick(); } } }, [
          el('span', { class: 'win-pil', text: pil || '' }), ikon, el('span', { text: text }), extra || null
        ]);
        trad.appendChild(r);
        return r;
      }
      function lika(a) { return V.val.typ === a.typ && V.val.id === a.id && V.val.mal === a.mal; }

      rad(0, AD.ikon('gpo'), 'Group Policy Management', false, function () {}, null, '▾');
      rad(1, AD.ikon('skog'), 'Forest: ' + AD.DOMAN.namn, false, function () {}, null, '▾');
      rad(2, AD.ikon('container'), 'Domains', false, function () {}, null, '▾');

      (function plats(id, niva) {
        var o = k.objekt[id];
        var ous = AD.barn(k, id).filter(function (b) { return b.typ === 'ou'; }).sort(AD.sorteraObj);
        var lankar = AD.lankarPa(k, id);
        var harBarn = ous.length + lankar.length + (id === 'doman' ? 1 : 0) > 0;
        rad(niva, AD.ikon(id === 'doman' ? 'domain' : 'ou', k.gpo.blockArv[id] ? 'block' : null), o.namn,
          lika({ typ: 'plats', id: id }),
          function () { V.val = { typ: 'plats', id: id }; V.oppna[id] = true; A.ritaOm(); },
          function (e) { menyPlats(A, e, id); },
          harBarn ? (V.oppna[id] ? '▾' : '▸') : '',
          k.gpo.blockArv[id] ? el('span', { class: 'win-markor', text: 'Block Inheritance', title: 'GPO:er uppifrån stoppas (utom Enforced)' }) : null
        ).querySelector('.win-pil').addEventListener('click', function (e) { e.stopPropagation(); V.oppna[id] = !V.oppna[id]; A.ritaOm(); });
        if (!V.oppna[id]) { return; }
        lankar.forEach(function (l) {
          var g = k.gpo.objekt[l.gpo];
          rad(niva + 1, AD.ikon('lank', l.tvingad ? 'tvingad' : (l.aktiv ? null : 'avlank')), g.namn,
            lika({ typ: 'lank', id: l.gpo, mal: id }),
            function () { V.val = { typ: 'lank', id: l.gpo, mal: id }; A.ritaOm(); },
            function (e) { V.val = { typ: 'lank', id: l.gpo, mal: id }; menyLank(A, e, l.gpo, id); }, '',
            l.tvingad ? el('span', { class: 'win-markor', text: 'Enforced' }) : (!l.aktiv ? el('span', { class: 'win-markor av', text: 'Link disabled' }) : null));
        });
        ous.forEach(function (b) { plats(b.id, niva + 1); });
        if (id === 'doman') {
          var gpoer = Object.keys(k.gpo.objekt).map(function (n) { return k.gpo.objekt[n]; }).sort(function (a, b) { return a.namn.localeCompare(b.namn, 'sv'); });
          rad(niva + 1, AD.ikon('container'), 'Group Policy Objects', V.val.typ === 'gpoer',
            function () { V.val = { typ: 'gpoer' }; V.oppna.gpoer = true; A.ritaOm(); },
            function (e) { AD.meny(e, [{ text: 'New', gor: function () { nyGpo(A, null); } }]); },
            V.oppna.gpoer ? '▾' : '▸').querySelector('.win-pil').addEventListener('click', function (e) { e.stopPropagation(); V.oppna.gpoer = !V.oppna.gpoer; A.ritaOm(); });
          if (V.oppna.gpoer) {
            gpoer.forEach(function (g) {
              rad(niva + 2, AD.ikon('gpo'), g.namn, lika({ typ: 'gpo', id: g.id }),
                function () { V.val = { typ: 'gpo', id: g.id }; A.ritaOm(); },
                function (e) { V.val = { typ: 'gpo', id: g.id }; menyGpo(A, e, g.id); });
            });
          }
        }
      })('doman', 3);
      rad(1, AD.ikon('modell'), 'Group Policy Modeling', V.val.typ === 'modell', function () { V.val = { typ: 'modell' }; A.ritaOm(); });

      // Högra delen
      if (V.val.typ === 'plats' && k.objekt[V.val.id]) { ritaPlats(A, hoger, V.val.id); }
      else if ((V.val.typ === 'lank' || V.val.typ === 'gpo') && k.gpo.objekt[V.val.id]) { ritaGpo(A, hoger, V.val.id); }
      else if (V.val.typ === 'gpoer') { ritaAllaGpoer(A, hoger); }
      else if (V.val.typ === 'modell') { ritaModell(A, hoger); }
      else { V.val = { typ: 'plats', id: 'doman' }; ritaPlats(A, hoger, 'doman'); }
    }
  };

  /* Flikar till höger (egna, enkla) */
  function flikar(A, ruta, lista) {
    var V = A.gpmc;
    if (V.flik >= lista.length) { V.flik = 0; }
    ruta.appendChild(el('div', { class: 'win-flikar' }, lista.map(function (f, i) {
      return el('button', { class: 'win-flik' + (i === V.flik ? ' vald' : ''), onclick: function () { V.flik = i; A.ritaOm(); } }, [f.namn]);
    })));
    var kropp = el('div', { class: 'win-flikkropp' });
    ruta.appendChild(kropp);
    lista[V.flik].rita(kropp);
  }

  /* ---------------- Domänen eller en OU ---------------- */

  function ritaPlats(A, ruta, id) {
    var k = A.k, o = k.objekt[id];
    ruta.appendChild(el('div', { class: 'win-lista-titel', text: o.namn }));
    flikar(A, ruta, [
      { namn: 'Linked Group Policy Objects', rita: function (b) {
        var lankar = AD.lankarPa(k, id);
        b.appendChild(AD.tabell(['Link Order', 'GPO', 'Enforced', 'Link Enabled', 'GPO Status'], lankar.map(function (l) {
          return { id: l.gpo, celler: [String(l.ordning), el('span', { class: 'win-namn' }, [AD.ikon('lank'), el('span', { text: gnamn(k, l.gpo) })]), l.tvingad ? 'Yes' : 'No', l.aktiv ? 'Yes' : 'No', k.gpo.objekt[l.gpo].status] };
        }), {
          tom: 'Inga GPO:er är länkade hit. Högerklicka i trädet › Create a GPO in this domain, and Link it here...',
          dubbel: function (g) { A.gpmc.val = { typ: 'lank', id: g, mal: id }; A.ritaOm(); },
          meny: function (e, g) { menyLank(A, e, g, id); },
          val: function (g) { A.gpmc.markeradLank = g; }
        }));
        b.appendChild(el('div', { class: 'win-rad' }, [
          el('button', { class: 'win-knapp', title: 'Flytta upp (Link Order 1 vinner)', onclick: function () { if (A.gpmc.markeradLank) { svar(A, AD.flyttaLank(k, A.gpmc.markeradLank, id, -1)); } } }, [AD.ikon('upp'), ' Upp']),
          el('button', { class: 'win-knapp', title: 'Flytta ner', onclick: function () { if (A.gpmc.markeradLank) { svar(A, AD.flyttaLank(k, A.gpmc.markeradLank, id, 1)); } } }, [AD.ikon('ner'), ' Ner']),
          el('span', { class: 'win-liten svag', text: 'Link Order 1 körs sist på den här platsen och vinner över de andra här.' })
        ]));
      } },
      { namn: 'Group Policy Inheritance', rita: function (b) {
        var lista = arvLista(k, id);
        b.appendChild(el('p', { class: 'win-liten', text: 'Alla GPO:er som gäller för objekt i ' + o.namn + ', i turordning. Precedence 1 vinner.' + (k.gpo.blockArv[id] ? ' Block Inheritance är på här.' : '') }));
        b.appendChild(AD.tabell(['Precedence', 'GPO', 'Location', 'Enforced', 'GPO Status'], lista.map(function (r, i) {
          return { id: i, celler: [String(i + 1), gnamn(k, r.gpo), k.objekt[r.mal].namn, r.tvingad ? 'Yes' : 'No', k.gpo.objekt[r.gpo].status] };
        }), { tom: 'Inga GPO:er gäller här.' }));
      } }
    ]);
  }

  /* Vilka GPO:er gäller i en OU, med vinnaren först. (Utan Security Filtering, som GPMC.) */
  function arvLista(k, id) {
    var platser = AD.kedja(k, id).concat([k.objekt[id]]);
    var vanliga = [], tvingade = [];
    platser.forEach(function (p, niva) {
      AD.lankarPa(k, p.id).slice().reverse().forEach(function (l) {
        if (!l.aktiv) { return; }
        var stoppad = !l.tvingad && platser.some(function (q, j) { return j > niva && k.gpo.blockArv[q.id]; });
        if (stoppad) { return; }
        (l.tvingad ? tvingade : vanliga).push({ gpo: l.gpo, mal: p.id, tvingad: l.tvingad, niva: niva });
      });
    });
    tvingade.sort(function (a, b) { return b.niva - a.niva; });
    return vanliga.concat(tvingade).reverse();
  }

  /* ---------------- En GPO ---------------- */

  function ritaGpo(A, ruta, id) {
    var k = A.k, g = k.gpo.objekt[id];
    ruta.appendChild(el('div', { class: 'win-lista-titel' }, [el('span', { text: g.namn }), el('button', { class: 'win-knapp primar', style: 'margin-left:12px', onclick: function () { redigera(A, id); } }, ['Edit...'])]));
    flikar(A, ruta, [
      { namn: 'Scope', rita: function (b) {
        b.appendChild(el('p', { class: 'win-liten', text: 'Links: The following sites, domains, and OUs are linked to this GPO:' }));
        b.appendChild(AD.tabell(['Location', 'Enforced', 'Link Enabled', 'Path'], k.gpo.lankar.filter(function (l) { return l.gpo === id; }).map(function (l, i) {
          return { id: i, celler: [k.objekt[l.mal].namn, l.tvingad ? 'Yes' : 'No', l.aktiv ? 'Yes' : 'No', AD.sokvag(k, l.mal)] };
        }), { tom: 'GPO:n är inte länkad någonstans, så den gör ingenting.' }));
        var markerad = null;
        b.appendChild(el('p', { class: 'win-liten', text: 'Security Filtering: The settings in this GPO can only apply to the following groups, users, and computers:' }));
        b.appendChild(AD.tabell(['Name'], g.filter.map(function (f) { return { id: f, celler: [el('span', { class: 'win-namn' }, [AD.ikon(k.objekt[f] && k.objekt[f].typ === 'user' ? 'user' : (k.objekt[f] && k.objekt[f].typ === 'computer' ? 'computer' : 'group')), el('span', { text: AD.namnPa(k, f) })])] }; }),
          { tom: '(tom: GPO:n gäller ingen)', val: function (f) { markerad = f; } }));
        b.appendChild(el('div', { class: 'win-rad' }, [
          el('button', { class: 'win-knapp', onclick: function () {
            AD.valjObjekt(k, { titel: 'Select User, Computer, or Group', typer: ['user', 'group', 'computer'], special: true, utom: g.filter, nar: function (v) { svar(A, AD.sattFilter(k, id, g.filter.concat([v]))); } });
          } }, ['Add...']),
          el('button', { class: 'win-knapp', onclick: function () {
            if (!markerad) { return; }
            AD.fraga('Group Policy Management', 'Do you want to remove this delegation privilege?', function () { svar(A, AD.sattFilter(k, id, g.filter.filter(function (f) { return f !== markerad; }))); }, 'fraga');
          } }, ['Remove'])
        ]));
        b.appendChild(el('p', { class: 'win-liten svag', text: 'Authenticated Users = alla inloggade användare och datorer. Byt mot en grupp om GPO:n bara ska gälla dess medlemmar.' }));
      } },
      { namn: 'Details', rita: function (b) {
        b.appendChild(AD.falt('Domain:', AD.DOMAN.namn, null, { av: true }).rad);
        b.appendChild(AD.falt('Unique ID:', '{' + ('' + id).toUpperCase() + '}', null, { av: true }).rad);
        b.appendChild(AD.falt('Comment:', g.kommentar || '', null, { av: true }).rad);
        var s = el('select', { 'aria-label': 'GPO Status' }, ['Enabled', 'User configuration settings disabled', 'Computer configuration settings disabled', 'All settings disabled'].map(function (x) { return el('option', { value: x, text: x }); }));
        s.value = g.status;
        s.addEventListener('change', function () { svar(A, AD.sattGpoStatus(k, id, s.value)); });
        b.appendChild(el('label', { class: 'win-falt' }, [el('span', { text: 'GPO Status:' }), s]));
        b.appendChild(el('p', { class: 'win-liten svag', text: 'Man kan stänga av en halva av GPO:n. Det gör den lite snabbare, men glöm inte bort att du har gjort det.' }));
      } },
      { namn: 'Settings', rita: function (b) { b.appendChild(installningsRapport(k, g)); } }
    ]);
  }

  function installningsRapport(k, g) {
    var ruta = el('div', { class: 'gpo-rapport' });
    [['dator', 'Computer Configuration (Enabled)'], ['anvandare', 'User Configuration (Enabled)']].forEach(function (del) {
      var poster = AD.POLICYER.filter(function (p) { return p.del === del[0] && g.inst[p.id]; });
      var avstangd = g.status === 'All settings disabled' || (del[0] === 'dator' ? g.status === 'Computer configuration settings disabled' : g.status === 'User configuration settings disabled');
      ruta.appendChild(el('h4', { text: avstangd ? del[1].replace('Enabled', 'Disabled') : del[1] }));
      if (!poster.length) { ruta.appendChild(el('p', { class: 'win-liten svag', text: 'No settings defined.' })); return; }
      ruta.appendChild(AD.tabell(['Policy', 'Setting', 'Var'], poster.map(function (p) {
        return { id: p.id, celler: [p.namn, AD.vardeText(p, g.inst[p.id]), p.mapp] };
      })));
    });
    return ruta;
  }

  function ritaAllaGpoer(A, ruta) {
    var k = A.k;
    ruta.appendChild(el('div', { class: 'win-lista-titel', text: 'Group Policy Objects in ' + AD.DOMAN.namn }));
    ruta.appendChild(AD.tabell(['Name', 'GPO Status', 'Länkad till'], Object.keys(k.gpo.objekt).map(function (id) {
      var g = k.gpo.objekt[id];
      var till = k.gpo.lankar.filter(function (l) { return l.gpo === id; }).map(function (l) { return k.objekt[l.mal].namn; });
      return { id: id, celler: [el('span', { class: 'win-namn' }, [AD.ikon('gpo'), el('span', { text: g.namn })]), g.status, till.join(', ') || '(inte länkad)'] };
    }), {
      dubbel: function (id) { A.gpmc.val = { typ: 'gpo', id: id }; A.ritaOm(); },
      meny: function (e, id) { menyGpo(A, e, id); }
    }));
  }

  /* ---------------- Group Policy Modeling ---------------- */

  function ritaModell(A, ruta) {
    var k = A.k, M = A.gpmc.modell;
    ruta.appendChild(el('div', { class: 'win-lista-titel', text: 'Group Policy Modeling' }));
    ruta.appendChild(el('p', { class: 'win-liten', text: 'Välj en användare och en dator. Då visas vilka GPO:er och inställningar de skulle få (Resultant Set of Policy). Det är samma som gpresult /r visar efter en gpupdate.' }));
    function valjare(typ, nu, satt) {
      var lista = Object.keys(k.objekt).map(function (n) { return k.objekt[n]; }).filter(function (o) { return o.typ === typ; }).sort(function (a, b) { return a.namn.localeCompare(b.namn, 'sv'); });
      var s = el('select', { 'aria-label': typ === 'user' ? 'Användare' : 'Dator' }, lista.map(function (o) { return el('option', { value: o.id, text: o.namn + '  (' + AD.sokvag(k, o.foralder) + ')' }); }));
      if (k.objekt[nu]) { s.value = nu; }
      s.addEventListener('change', function () { satt(s.value); A.ritaOm(); });
      return s;
    }
    ruta.appendChild(el('div', { class: 'win-rad wrap' }, [
      el('label', { class: 'win-falt' }, [el('span', { text: 'User:' }), valjare('user', M.anv, function (v) { M.anv = v; })]),
      el('label', { class: 'win-falt' }, [el('span', { text: 'Computer:' }), valjare('computer', M.dator, function (v) { M.dator = v; })])
    ]));
    if (!k.objekt[M.anv] || !k.objekt[M.dator]) { return; }
    var ra = AD.rsop(k, M.anv), rd = AD.rsop(k, M.dator);
    [['Computer Configuration', rd, M.dator], ['User Configuration', ra, M.anv]].forEach(function (x) {
      var r = x[1];
      ruta.appendChild(el('h4', { class: 'gpo-rubrik', text: x[0] + ' Summary · ' + k.objekt[x[2]].namn + ' i ' + AD.sokvag(k, k.objekt[x[2]].foralder) }));
      ruta.appendChild(el('p', { class: 'win-liten' }, ['Applied GPOs: ', el('b', { text: r.gpoer.map(function (g) { return gnamn(k, g); }).join(', ') || '(inga)' })]));
      var inst = Object.keys(r.inst);
      ruta.appendChild(AD.tabell(['Policy', 'Setting', 'Winning GPO'], inst.map(function (pid) {
        var p = AD.policy(pid), v = r.inst[pid];
        var vinnare = pid === 'enheter' ? v.varde.map(function (e) { return e.bokstav + ' ' + gnamn(k, e.gpo); }).join(', ') : gnamn(k, v.gpo);
        return { id: pid, celler: [p.namn + (v.bara ? ' (bara ' + v.bara + ')' : ''), AD.vardeText(p, v), vinnare] };
      }), { tom: 'Inga inställningar.' }));
      if (r.bort.length) {
        ruta.appendChild(el('p', { class: 'win-liten', text: 'Denied GPOs:' }));
        ruta.appendChild(AD.tabell(['GPO', 'Länkad till', 'Reason Denied'], r.bort.map(function (b, i) { return { id: i, klass: 'nekarad', celler: [gnamn(k, b.gpo), k.objekt[b.mal].namn, b.skal] }; })));
      }
    });
    var p = AD.domanPolicy(k);
    ruta.appendChild(el('p', { class: 'win-liten svag', text: 'Domänkontonas lösenordsregler (från GPO:er länkade till domänen): minst ' + p.minLangd + ' tecken, komplexitet ' + (p.komplex ? 'på' : 'av') + ', går ut efter ' + p.maxAlder + ' dagar, låses efter ' + p.lasGrans + ' fel.' }));
  }

  /* ---------------- Menyerna ---------------- */

  function menyPlats(A, e, id) {
    var k = A.k, ou = k.objekt[id].typ === 'ou';
    AD.meny(e, [
      { text: 'Create a GPO in this domain, and Link it here...', gor: function () { nyGpo(A, id); }, sv: 'Ny GPO som länkas hit direkt' },
      { text: 'Link an Existing GPO...', gor: function () { lankaBefintlig(A, id); }, sv: 'Länka en GPO som redan finns' },
      { text: 'Block Inheritance', bock: !!k.gpo.blockArv[id], av: !ou, gor: function () { svar(A, AD.sattBlockArv(k, id, !k.gpo.blockArv[id])); }, sv: 'Stoppa GPO:er uppifrån (utom Enforced)' },
      { sep: true },
      { text: 'Group Policy Modeling...', gor: function () { A.gpmc.val = { typ: 'modell' }; A.ritaOm(); } }
    ]);
  }

  function menyLank(A, e, gpoId, mal) {
    var k = A.k, l = AD.lank(k, gpoId, mal);
    AD.meny(e, [
      { text: 'Edit...', fet: true, gor: function () { redigera(A, gpoId); } },
      { text: 'Enforced', bock: l.tvingad, gor: function () { svar(A, AD.sattTvingad(k, gpoId, mal, !l.tvingad)); }, sv: 'Tvinga igenom GPO:n, även genom Block Inheritance' },
      { text: 'Link Enabled', bock: l.aktiv, gor: function () { svar(A, AD.sattLankAktiv(k, gpoId, mal, !l.aktiv)); }, sv: 'Stäng av länken tillfälligt' },
      { sep: true },
      { text: 'Delete', gor: function () {
        AD.fraga('Group Policy Management', 'Do you want to delete this link? This will not delete the GPO itself.', function () { svar(A, AD.taBortLank(k, gpoId, mal)); A.gpmc.val = { typ: 'plats', id: mal }; A.ritaOm(); }, 'fraga');
      }, sv: 'Ta bort länken (GPO:n finns kvar)' }
    ]);
  }

  function menyGpo(A, e, gpoId) {
    var k = A.k;
    AD.meny(e, [
      { text: 'Edit...', fet: true, gor: function () { redigera(A, gpoId); } },
      { sep: true },
      { text: 'Delete', gor: function () {
        AD.fraga('Group Policy Management', 'Do you want to delete this GPO and all links to it in this domain?', function () { if (svar(A, AD.taBortGpo(k, gpoId))) { A.gpmc.val = { typ: 'gpoer' }; A.ritaOm(); } });
      } }
    ]);
  }

  function nyGpo(A, mal) {
    var namn = '';
    AD.dialog({
      titel: 'New GPO', bredd: 420, ikon: 'gpo',
      rita: function (b) {
        b.appendChild(AD.falt('Name:', '', function (v) { namn = v; }).rad);
        b.appendChild(el('p', { class: 'win-liten svag', text: mal ? 'GPO:n länkas till ' + A.k.objekt[mal].namn + '.' : 'GPO:n länkas inte någonstans. Den gör inget förrän du länkar den.' }));
        b.appendChild(el('p', { class: 'win-liten svag', text: 'Tips: döp efter vad den gör och för vem, t.ex. "Försäljning - Mappa S:".' }));
      },
      knappar: [{ text: 'OK', primar: true, gor: function () {
        var r = AD.skapaGpo(A.k, namn, mal);
        if (!r.ok) { AD.felruta(r.fel); return false; }
        A.gpmc.val = mal ? { typ: 'lank', id: r.id, mal: mal } : { typ: 'gpo', id: r.id };
        if (mal) { A.gpmc.oppna[mal] = true; }
        A.andrat();
      } }, { text: 'Cancel' }]
    });
  }

  function lankaBefintlig(A, mal) {
    var k = A.k, valt = null;
    AD.dialog({
      titel: 'Select GPO', bredd: 440,
      rita: function (b) {
        b.appendChild(el('p', { class: 'win-liten', text: 'Look in this domain: ' + AD.DOMAN.namn }));
        b.appendChild(AD.tabell(['Group Policy objects'], Object.keys(k.gpo.objekt).map(function (id) {
          return { id: id, celler: [el('span', { class: 'win-namn' }, [AD.ikon('gpo'), el('span', { text: k.gpo.objekt[id].namn })])] };
        }), { val: function (id) { valt = id; } }));
      },
      knappar: [{ text: 'OK', primar: true, gor: function () { if (!valt) { return false; } return svar(A, AD.lankaGpo(k, valt, mal)); } }, { text: 'Cancel' }]
    });
  }

  /* ---------------- Group Policy Management Editor ---------------- */

  function redigera(A, gpoId) {
    var k = A.k, g = k.gpo.objekt[gpoId];
    AD.dialog({
      titel: 'Group Policy Management Editor · ' + g.namn, bredd: 760, ikon: 'gpo',
      flikar: [
        { namn: 'Computer Configuration', rita: function (b, api) { lista(b, api, 'dator'); } },
        { namn: 'User Configuration', rita: function (b, api) { lista(b, api, 'anvandare'); } }
      ],
      knappar: [{ text: 'Close', primar: true }]
    });
    function lista(b, api, del) {
      b.appendChild(el('p', { class: 'win-liten svag', text: del === 'dator' ? 'Computer Configuration gäller DATORER i OU:erna där GPO:n är länkad.' : 'User Configuration gäller ANVÄNDARE i OU:erna där GPO:n är länkad.' }));
      var forra = null;
      var t = el('div', { class: 'gpo-redigera' });
      AD.POLICYER.filter(function (p) { return p.del === del; }).forEach(function (p) {
        if (p.mapp !== forra) { t.appendChild(el('div', { class: 'gpo-mapp' }, [AD.ikon('mapp'), el('span', { text: (del === 'dator' ? 'Computer Configuration › ' : 'User Configuration › ') + p.mapp })])); forra = p.mapp; }
        var v = g.inst[p.id];
        t.appendChild(el('button', { class: 'gpo-pol' + (v ? ' satt' : ''), title: p.sv, onclick: function () { redigeraPolicy(A, gpoId, p, api); } }, [
          AD.ikon('egenskaper'), el('span', { class: 'gpo-pol-namn', text: p.namn }), el('span', { class: 'gpo-pol-varde', text: AD.vardeText(p, v) })
        ]));
      });
      b.appendChild(t);
    }
  }

  function redigeraPolicy(A, gpoId, p, listApi) {
    var k = A.k, g = k.gpo.objekt[gpoId], v = g.inst[p.id];
    var d = { lage: v ? v.lage : 'Not configured', varde: v && v.varde !== undefined ? (p.typ === 'enheter' ? v.varde.map(function (e) { return { bokstav: e.bokstav, sokvag: e.sokvag }; }) : v.varde) : (p.typ === 'enheter' ? [] : (p.exempel || '')) };
    AD.dialog({
      titel: p.namn, bredd: 560, ikon: 'egenskaper',
      rita: function (b, api) {
        b.appendChild(el('div', { class: 'win-tva' }, [
          AD.radio('lage', [['Not configured', 'Not Configured'], ['Enabled', 'Enabled'], ['Disabled', 'Disabled']], d.lage, function (x) { d.lage = x; api.ritaOm(); }),
          el('div', { class: 'win-hjalp' }, [el('b', { text: 'Help: ' }), p.sv, p.konto ? el('p', { class: 'win-liten', text: 'OBS: för domänens konton gäller den här bara i en GPO som är länkad till domänen.' }) : null])
        ]));
        if (d.lage === 'Enabled' && p.typ !== 'pa') {
          var opt = el('div', { class: 'win-grupp' }, [el('div', { class: 'win-liten', text: 'Options:' })]);
          if (p.typ === 'tal') {
            opt.appendChild(AD.falt(p.namn + ' (' + (p.enhet || '') + '):', d.varde === '' ? '' : d.varde, function (x) { d.varde = x; }, { typ: 'number' }).rad);
          } else if (p.typ === 'text') {
            opt.appendChild(AD.falt('Värde:', d.varde, function (x) { d.varde = x; }).rad);
            if (p.exempel) { opt.appendChild(el('p', { class: 'win-liten svag', text: 'Exempel: ' + p.exempel })); }
          } else if (p.typ === 'enheter') {
            d.varde.forEach(function (e, i) {
              var bok = el('select', { 'aria-label': 'Drive letter' }, 'EFGHIJKLMNOPQRSTUVWXYZ'.split('').map(function (c) { return el('option', { value: c + ':', text: c + ':' }); }));
              bok.value = e.bokstav || 'S:';
              e.bokstav = bok.value;
              bok.addEventListener('change', function () { e.bokstav = bok.value; });
              var sok = el('input', { type: 'text', value: e.sokvag, placeholder: '\\\\FIL01\\Gemensam', 'aria-label': 'Location' });
              sok.addEventListener('input', function () { e.sokvag = sok.value; });
              opt.appendChild(el('div', { class: 'win-rad' }, [el('span', { text: 'Action: Update  Drive Letter:' }), bok, el('span', { text: 'Location:' }), sok,
                el('button', { class: 'win-knapp', onclick: function () { d.varde.splice(i, 1); api.ritaOm(); } }, ['Ta bort'])]));
            });
            opt.appendChild(el('button', { class: 'win-knapp', onclick: function () { d.varde.push({ bokstav: 'S:', sokvag: '' }); api.ritaOm(); } }, ['New › Mapped Drive']));
            opt.appendChild(el('p', { class: 'win-liten svag', text: 'Location ska vara en nätverkssökväg (UNC): \\\\SERVER\\Delning' }));
          }
          b.appendChild(opt);
        }
      },
      knappar: [
        { text: 'OK', primar: true, gor: function () {
          var r = AD.sattInstallning(k, gpoId, p.id, d.lage, p.typ === 'enheter' ? d.varde.filter(function (e) { return e.sokvag; }) : d.varde);
          if (!r.ok) { AD.felruta(r.fel); return false; }
          A.andrat(); listApi.ritaOm();
        } },
        { text: 'Cancel' }
      ]
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
