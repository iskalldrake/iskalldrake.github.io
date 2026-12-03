/* ============================================================
   valjare.js  –  "Select Users, Computers, or Groups" och "Move"
   ============================================================
   I Windows skriver man ett namn och trycker Check Names. Här
   visas dessutom en lista med träffar medan man skriver, så att
   det är lätt att hitta rätt.
   ============================================================ */
(function (rot) {
  'use strict';
  var AD = rot.AD = rot.AD || {};
  var el = AD.el;

  var TYPNAMN = { user: 'User', group: 'Group', computer: 'Computer', ou: 'Organizational Unit', special: 'Well-known security principal' };

  /* AD.valjObjekt(k, {titel, typer, special, utom, nar(id)})
     typer = vilka sorter som får väljas, t.ex. ['group'].
     special = true gör att Everyone och Authenticated Users också finns med. */
  AD.valjObjekt = function (k, o) {
    var typer = o.typer || ['user', 'group', 'computer'];
    var valt = null;
    var sorter = typer.map(function (t) { return { user: 'Users', group: 'Groups', computer: 'Computers' }[t]; }).join(', ') + (o.special ? ', Built-in security principals' : '');
    AD.dialog({
      titel: o.titel || 'Select ' + sorter, bredd: 520, ikon: 'group',
      rita: function (b, api) {
        b.appendChild(el('div', { class: 'win-liten' }, ['Select this object type:', el('div', { class: 'win-ruta-text', text: sorter })]));
        b.appendChild(el('div', { class: 'win-liten' }, ['From this location:', el('div', { class: 'win-ruta-text', text: AD.DOMAN.namn })]));
        var inp = el('input', { type: 'text', 'aria-label': 'Enter the object names to select', placeholder: 'Skriv några bokstäver av namnet' });
        var traffar = el('div', { class: 'win-traffar', role: 'listbox' });
        var info = el('div', { class: 'win-liten svag', text: '' });
        b.appendChild(el('label', { class: 'win-liten' }, ['Enter the object names to select (', el('a', { href: '#', onclick: function (e) { e.preventDefault(); inp.value = ''; uppdatera(); } }, ['examples']), '):']));
        b.appendChild(el('div', { class: 'win-rad' }, [inp, el('button', { class: 'win-knapp', onclick: function () { kolla(); } }, ['Check Names'])]));
        b.appendChild(traffar);
        b.appendChild(info);

        function kandidater(t) {
          var lista = [];
          if (o.special) {
            Object.keys(AD.SPECIAL).forEach(function (id) {
              if (id === 'S:CREATOR OWNER') { return; }
              if (!t || AD.norm(AD.SPECIAL[id]).indexOf(t) >= 0) { lista.push({ id: id, namn: AD.SPECIAL[id], typ: 'special', plats: 'NT AUTHORITY' }); }
            });
          }
          Object.keys(k.objekt).forEach(function (id) {
            var x = k.objekt[id];
            if (typer.indexOf(x.typ) < 0 || (o.utom && o.utom.indexOf(id) >= 0)) { return; }
            if (t && AD.norm(x.namn).indexOf(t) < 0 && AD.norm(x.sam).indexOf(t) < 0) { return; }
            lista.push({ id: id, namn: x.namn, typ: x.typ, plats: AD.sokvag(k, x.foralder), sam: x.sam, obj: x });
          });
          lista.sort(function (a, b) { return a.namn.localeCompare(b.namn, 'sv'); });
          return lista;
        }

        function uppdatera() {
          AD.tom(traffar);
          var t = AD.norm(inp.value);
          var lista = kandidater(t).slice(0, 60);
          lista.forEach(function (x) {
            var rad = el('button', { class: 'win-traff' + (valt === x.id ? ' vald' : ''), role: 'option', type: 'button',
              onclick: function () { valt = x.id; inp.value = x.namn; uppdatera(); },
              ondblclick: function () { valt = x.id; klar(); } }, [
              x.obj ? AD.ikonFor(x.obj) : AD.ikon('group'),
              el('span', { class: 'win-traff-namn', text: x.namn }),
              el('span', { class: 'win-traff-plats', text: TYPNAMN[x.typ] + ' · ' + x.plats })
            ]);
            traffar.appendChild(rad);
          });
          if (!lista.length) { traffar.appendChild(el('div', { class: 'win-liten svag', text: 'Inga träffar. Kolla stavningen.' })); }
          info.textContent = valt ? 'Valt: ' + (AD.SPECIAL[valt] || k.objekt[valt].namn) : '';
        }

        /* Check Names: finns exakt ett objekt med namnet? */
        function kolla() {
          var t = AD.norm(inp.value);
          var exakt = kandidater('').filter(function (x) { return AD.norm(x.namn) === t || AD.norm(x.sam) === t; });
          if (exakt.length === 1) { valt = exakt[0].id; inp.value = exakt[0].namn; uppdatera(); return true; }
          var lista = kandidater(t);
          if (lista.length === 1) { valt = lista[0].id; inp.value = lista[0].namn; uppdatera(); return true; }
          AD.meddelande('Name Not Found', lista.length ? 'Flera objekt matchar "' + inp.value + '". Klicka på rätt i listan.' : 'An object (' + sorter + ') with the following name cannot be found: "' + inp.value + '".', 'fel');
          return false;
        }

        function klar() {
          if (!valt && !kolla()) { return false; }
          api.stang();
          o.nar(valt);
          return true;
        }
        api.klar = klar;
        inp.addEventListener('input', function () { valt = null; uppdatera(); });
        inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); klar(); } });
        uppdatera();
      },
      knappar: [
        { text: 'OK', primar: true, gor: function (api) { api.klar(); return false; } },
        { text: 'Cancel' }
      ]
    });
  };

  /* Move... : välj en OU eller container i ett träd. */
  AD.valjBehallare = function (k, o) {
    var valt = o.nu || null;
    var oppna = {};
    var x = valt ? k.objekt[valt] : null;
    while (x) { oppna[x.id] = true; x = k.objekt[x.foralder]; }
    oppna.doman = true;
    AD.dialog({
      titel: o.titel || 'Move', bredd: 420,
      rita: function (b, api) {
        b.appendChild(el('p', { class: 'win-liten', text: o.text || 'Move object into container:' }));
        var trad = el('div', { class: 'win-trad win-trad-ruta', role: 'tree' });
        b.appendChild(trad);
        function rita() {
          AD.tom(trad);
          (function nod(id, niva) {
            var obj = k.objekt[id];
            var barn = AD.barn(k, id).filter(function (c) { return AD.arBehallare(c) && c.typ !== 'builtin'; }).sort(sortera);
            var rad = el('div', { class: 'win-trad-rad' + (valt === id ? ' vald' : ''), role: 'treeitem', tabindex: '0', style: 'padding-left:' + (niva * 16 + 4) + 'px',
              onclick: function () { valt = id; rita(); } }, [
              el('span', { class: 'win-pil', text: barn.length ? (oppna[id] ? '▾' : '▸') : '', onclick: function (e) { e.stopPropagation(); oppna[id] = !oppna[id]; rita(); } }),
              AD.ikonFor(obj), el('span', { text: obj.namn })
            ]);
            rad.addEventListener('dblclick', function () { oppna[id] = !oppna[id]; rita(); });
            trad.appendChild(rad);
            if (oppna[id]) { barn.forEach(function (c) { nod(c.id, niva + 1); }); }
          })('doman', 0);
        }
        rita();
      },
      knappar: [
        { text: 'OK', primar: true, gor: function () { if (!valt) { return false; } o.nar(valt); } },
        { text: 'Cancel' }
      ]
    });
  };

  /* Ordning i träd och listor: OU:er och containrar först, sedan på namn. */
  function sortera(a, b) {
    var ordning = { domain: 0, builtin: 1, container: 1, ou: 1, user: 2, group: 2, computer: 2 };
    var d = (ordning[a.typ] || 3) - (ordning[b.typ] || 3);
    return d || String(a.namn).localeCompare(String(b.namn), 'sv');
  }
  AD.sorteraObj = sortera;
})(typeof window !== 'undefined' ? window : globalThis);
