/* ============================================================
   filer.js  –  filservern FIL01: mappar, delningar och behörigheter
   ============================================================
   En mapp på en Windows-server har TVÅ sorters behörigheter:

   1. NTFS-behörigheter (fliken Security). Gäller alltid, både när
      man sitter vid servern och när man går via nätverket.
      Full control, Modify, Read & execute, List folder contents,
      Read, Write. Allow eller Deny.

   2. Share-behörigheter (fliken Sharing > Advanced Sharing >
      Permissions). Gäller BARA när man går via nätverket,
      t.ex. \\FIL01\Ekonomi. Bara tre nivåer: Full Control,
      Change, Read.

   Över nätverket gäller den STRÄNGASTE av de två ("most
   restrictive wins"). Har man Modify i NTFS men bara Read i
   delningen, så får man bara läsa.

   Inuti varje sort gäller:
     - Allt man har via ALLA sina grupper läggs ihop.
     - Deny vinner över Allow.
     - Men en Deny som är ÄRVD (från mappen ovanför) förlorar mot
       en Allow som står direkt på mappen (explicit).
       Ordningen är: explicit Deny, explicit Allow, ärvd Deny, ärvd Allow.

   Behörigheterna räknas som "bitar", en bokstav per sak man får göra:
     r = läsa filer och se innehållet i mappen
     x = köra program och gå in i undermappar (traverse)
     w = skapa och ändra filer
     d = ta bort
     p = ändra behörigheterna
     o = ta ägarskap (take ownership)
   ============================================================ */
(function (rot) {
  'use strict';
  var AD = rot.AD = rot.AD || {};

  var ALLA = 'rwxdpo';

  /* NTFS-nivåerna, i samma ordning som på fliken Security. */
  AD.NTFS = [
    { kod: 'FC', namn: 'Full control', bitar: 'rwxdpo', egen: 'po', sv: 'Allt, även ändra behörigheter och ta ägarskap' },
    { kod: 'M', namn: 'Modify', bitar: 'rwxd', egen: 'd', sv: 'Läsa, skriva och ta bort' },
    { kod: 'RX', namn: 'Read & execute', bitar: 'rx', egen: 'x', sv: 'Läsa och köra program' },
    { kod: 'L', namn: 'List folder contents', bitar: 'rx', egen: 'x', sv: 'Se vilka filer som finns' },
    { kod: 'R', namn: 'Read', bitar: 'r', egen: 'r', sv: 'Läsa filer' },
    { kod: 'W', namn: 'Write', bitar: 'w', egen: 'w', sv: 'Skapa och ändra filer' }
  ];

  /* Share-nivåerna */
  AD.DELA = [
    { kod: 'Full', namn: 'Full Control', bitar: 'rwxdpo', egen: 'po', sv: 'Allt' },
    { kod: 'Change', namn: 'Change', bitar: 'rwxd', egen: 'wd', sv: 'Läsa, skriva och ta bort' },
    { kod: 'Read', namn: 'Read', bitar: 'rx', egen: 'rx', sv: 'Bara läsa' }
  ];

  /* Gör bitarna till en snygg sträng i fast ordning, t.ex. 'xr' -> 'rx'. */
  function sortera(b) {
    var ut = '';
    for (var i = 0; i < ALLA.length; i++) { if (b.indexOf(ALLA[i]) >= 0) { ut += ALLA[i]; } }
    return ut;
  }
  AD.bitar = sortera;
  function har(b, delar) { for (var i = 0; i < delar.length; i++) { if (b.indexOf(delar[i]) < 0) { return false; } } return true; }
  AD.harBitar = har;
  function utan(b, bort) { var ut = ''; for (var i = 0; i < b.length; i++) { if (bort.indexOf(b[i]) < 0) { ut += b[i]; } } return ut; }
  function snitt(a, b) { var ut = ''; for (var i = 0; i < a.length; i++) { if (b.indexOf(a[i]) >= 0) { ut += a[i]; } } return ut; }

  /* Bitar -> ord som en människa förstår. */
  AD.bitarNamn = function (b) {
    b = sortera(b || '');
    if (b === ALLA) { return 'Full control'; }
    if (har(b, 'rwxd')) { return 'Modify'; }
    if (har(b, 'rx') && har(b, 'w')) { return 'Read & execute + Write'; }
    if (har(b, 'rw')) { return 'Read + Write'; }
    if (har(b, 'rx')) { return 'Read & execute'; }
    if (b === 'r') { return 'Read'; }
    if (b === 'w') { return 'Write'; }
    if (!b) { return 'Ingen åtkomst'; }
    return b;
  };

  /* ---------------- Servern som den ser ut från början ---------------- */

  function ace(vem, ratt, typ) {
    var niva = AD.NTFS.filter(function (n) { return n.kod === ratt; })[0];
    return { vem: vem, typ: typ || 'tillat', bitar: niva ? niva.bitar : sortera(ratt) };
  }
  function dace(vem, ratt, typ) {
    var niva = AD.DELA.filter(function (n) { return n.kod === ratt; })[0];
    return { vem: vem, typ: typ || 'tillat', bitar: niva.bitar };
  }
  AD.nyAce = ace;
  AD.nyDelaAce = dace;

  /* Grunden som alla delade mappar har: administratörerna och SYSTEM får allt. */
  function bas() { return [ace('g-administrators', 'FC'), ace('S:SYSTEM', 'FC')]; }

  AD.nyFilserver = function (k) {
    var f = { server: 'FIL01', mappar: {} };
    function mapp(id, foralder, namn, acl, arv, dela) {
      f.mappar[id] = { id: id, foralder: foralder, namn: namn, acl: acl || [], arv: arv !== false, dela: dela || null, filer: [] };
      return f.mappar[id];
    }
    mapp('m-d', null, 'D:', [ace('g-administrators', 'FC'), ace('S:SYSTEM', 'FC'), ace('S:CREATOR OWNER', 'FC'), ace('g-users', 'RX')], false);
    mapp('m-data', 'm-d', 'Data', [], true);
    // Varje delad mapp har ärvningen avstängd och en egen lista. Då ser inte alla allt.
    // I delningen får Authenticated Users Full Control, och NTFS bestämmer resten.
    // Det är så de flesta företag gör: en enkel delning, och den fina styrningen i NTFS.
    var std = function (namn) { return { namn: namn, acl: [dace('S:Authenticated Users', 'Full')] }; };
    mapp('m-ekonomi', 'm-data', 'Ekonomi', bas().concat([ace('g-dl-ekonomi', 'M')]), false, std('Ekonomi'));
    mapp('m-lon', 'm-ekonomi', 'Lön', [], true);
    mapp('m-bokslut', 'm-ekonomi', 'Bokslut 2025', [], true);
    mapp('m-forsaljning', 'm-data', 'Försäljning', bas().concat([ace('g-dl-forsaljning', 'M')]), false, std('Forsaljning'));
    mapp('m-lager', 'm-data', 'Lager', bas().concat([ace('g-dl-lager', 'M')]), false, std('Lager'));
    mapp('m-gemensam', 'm-data', 'Gemensam', bas().concat([ace('g-dl-gemensam', 'M'), ace('g-dl-praktikant-nekas', 'W', 'neka')]), false, std('Gemensam'));
    mapp('m-marknad', 'm-data', 'Marknad', bas().concat([ace('g-dl-marknad', 'M'), ace('g-dl-marknad-las', 'RX')]), false, std('Marknad'));
    mapp('m-projekt', 'm-data', 'Projekt', bas().concat([ace('g-dl-projekt', 'M')]), false, std('Projekt'));
    mapp('m-program', 'm-data', 'Program', bas().concat([ace('g-domaincomputers', 'RX'), ace('g-domainusers', 'RX')]), false, std('Program'));
    mapp('m-hem', 'm-d', 'Hem', bas().concat([ace('g-domainusers', 'RX')]), false, { namn: 'Hem$', acl: [dace('S:Authenticated Users', 'Full')] });

    var filer = {
      'm-ekonomi': ['Budget 2027.xlsx', 'Leverantörer.xlsx'], 'm-lon': ['Löner november.xlsx', 'Lönesamtal 2026.docx'],
      'm-bokslut': ['Årsredovisning 2025.pdf'], 'm-forsaljning': ['Offert Malmö Hamn.docx', 'Kundlista.xlsx'],
      'm-lager': ['Inventering.xlsx', 'Leveransschema.pdf'], 'm-gemensam': ['Telefonlista.pdf', 'Julfest 2026.docx', 'Logotyp.png'],
      'm-marknad': ['Kampanj vår 2027.pptx'], 'm-projekt': ['Projekt Hamnen.docx'], 'm-program': ['Ekonomiprogram-4.2.msi', 'Firefox-Setup.msi']
    };
    Object.keys(filer).forEach(function (m) { f.mappar[m].filer = filer[m]; });
    return f;
  };

  /* ---------------- Att hitta mappar ---------------- */

  AD.mapp = function (k, id) { return k.filer.mappar[id] || null; };
  AD.mappBarn = function (k, id) {
    return Object.keys(k.filer.mappar).map(function (n) { return k.filer.mappar[n]; }).filter(function (m) { return m.foralder === id; });
  };

  /* Sökväg på servern: D:\Data\Ekonomi\Lön */
  AD.mappSokvag = function (k, id) {
    var delar = [], m = k.filer.mappar[id];
    while (m) { delar.unshift(m.namn); m = k.filer.mappar[m.foralder]; }
    return delar.join('\\');
  };

  /* Närmaste delning ovanför (eller på) mappen. Lön ligger i delningen Ekonomi. */
  AD.delningFor = function (k, id) {
    var m = k.filer.mappar[id];
    while (m) { if (m.dela) { return m; } m = k.filer.mappar[m.foralder]; }
    return null;
  };

  /* Nätverkssökväg: \\FIL01\Ekonomi\Lön */
  AD.unc = function (k, id) {
    var d = AD.delningFor(k, id);
    if (!d) { return null; }
    var rest = [], m = k.filer.mappar[id];
    while (m && m.id !== d.id) { rest.unshift(m.namn); m = k.filer.mappar[m.foralder]; }
    return '\\\\FIL01\\' + d.dela.namn + (rest.length ? '\\' + rest.join('\\') : '');
  };

  /* Från \\FIL01\Ekonomi\Lön eller D:\Data\Ekonomi till mappens id. */
  AD.hittaMapp = function (k, sokvag) {
    var t = AD.norm(sokvag).replace(/\//g, '\\').replace(/\\+$/, '');
    var traff = null;
    Object.keys(k.filer.mappar).some(function (id) {
      if (AD.norm(AD.mappSokvag(k, id)) === t || AD.norm(AD.unc(k, id) || '') === t) { traff = id; return true; }
      return false;
    });
    return traff;
  };

  /* ---------------- Att räkna ut vad någon får göra ---------------- */

  /* Hela listan som gäller på mappen: det som står på mappen (explicit)
     plus det som ärvs uppifrån om ärvningen är på. */
  AD.helaAcl = function (k, id) {
    var m = k.filer.mappar[id];
    if (!m) { return []; }
    var egna = m.acl.map(function (a) { return { vem: a.vem, typ: a.typ, bitar: a.bitar, arvd: false, fran: null }; });
    if (!m.arv || !m.foralder) { return egna; }
    var ovan = AD.helaAcl(k, m.foralder).map(function (a) {
      return { vem: a.vem, typ: a.typ, bitar: a.bitar, arvd: true, fran: a.arvd ? a.fran : m.foralder };
    });
    return egna.concat(ovan);
  };

  /* Alla identiteter som en användare "är" när hen loggar in:
     användaren själv, alla grupper (även nästlade), Everyone och Authenticated Users. */
  AD.identiteter = function (k, id) {
    var ut = [id].concat(AD.allaGrupper(k, id));
    ut.push('S:Everyone', 'S:Authenticated Users');
    return ut;
  };

  /* Räknar ut bitarna från en lista med regler (ACE:er) för en viss person. */
  function rakna(lista, ids) {
    var gaenor = lista.filter(function (a) { return ids.indexOf(a.vem) >= 0; });
    var ut = '';
    for (var i = 0; i < ALLA.length; i++) {
      var bit = ALLA[i], beslut = null;
      // Fyra steg i tur och ordning, den första som säger något om biten bestämmer
      [['neka', false], ['tillat', false], ['neka', true], ['tillat', true]].some(function (steg) {
        var finns = gaenor.some(function (a) { return a.typ === steg[0] && !!a.arvd === steg[1] && a.bitar.indexOf(bit) >= 0; });
        if (finns) { beslut = steg[0]; return true; }
        return false;
      });
      if (beslut === 'tillat') { ut += bit; }
    }
    return ut;
  }

  /* NTFS: vad får personen göra om hen sitter vid servern? */
  AD.ntfsFor = function (k, mappId, anvId) {
    return rakna(AD.helaAcl(k, mappId), AD.identiteter(k, anvId));
  };

  /* Share: vad släpper delningen igenom? (null = mappen är inte delad) */
  AD.delaFor = function (k, mappId, anvId) {
    var d = AD.delningFor(k, mappId);
    if (!d) { return null; }
    return rakna(d.dela.acl, AD.identiteter(k, anvId));
  };

  /* Över nätverket: det strängaste av NTFS och Share. */
  AD.natverkFor = function (k, mappId, anvId) {
    var dela = AD.delaFor(k, mappId, anvId);
    if (dela === null) { return ''; }
    return snitt(AD.ntfsFor(k, mappId, anvId), dela);
  };

  /* Förklarar VARFÖR personen får det hen får. En rad per regel som gäller hen. */
  AD.forklaraAtkomst = function (k, mappId, anvId) {
    var ids = AD.identiteter(k, anvId);
    var rader = [];
    AD.helaAcl(k, mappId).forEach(function (a) {
      if (ids.indexOf(a.vem) < 0) { return; }
      rader.push({ del: 'NTFS', vem: a.vem, typ: a.typ, bitar: a.bitar, arvd: a.arvd, via: via(k, anvId, a.vem) });
    });
    var d = AD.delningFor(k, mappId);
    if (d) {
      d.dela.acl.forEach(function (a) {
        if (ids.indexOf(a.vem) < 0) { return; }
        rader.push({ del: 'Share', vem: a.vem, typ: a.typ, bitar: a.bitar, arvd: false, via: via(k, anvId, a.vem) });
      });
    }
    return rader;
  };

  /* Hur kommer personen med i gruppen? T.ex. "Erik > GG_Ekonomi > DL_Ekonomi_Andra" */
  function via(k, anvId, mal) {
    if (mal === anvId) { return 'direkt till personen'; }
    if (AD.SPECIAL[mal]) { return 'alla inloggade är med'; }
    var start = AD.medlemAv(k, anvId).map(function (g) { return [g]; });
    var sedda = {};
    while (start.length) {
      var vag = start.shift(), sista = vag[vag.length - 1];
      if (sista === mal) { return vag.map(function (g) { return AD.kortNamn(k, g); }).join(' › '); }
      if (sedda[sista]) { continue; }
      sedda[sista] = true;
      AD.medlemAv(k, sista).forEach(function (g) { start.push(vag.concat([g])); });
    }
    return '';
  }
  AD.viaGrupp = via;

  /* Korta frågor som uppdragen använder */
  AD.kanLasaNat = function (k, mappId, anvId) { return har(AD.natverkFor(k, mappId, anvId), 'rx'); };
  AD.kanSkrivaNat = function (k, mappId, anvId) { return har(AD.natverkFor(k, mappId, anvId), 'w'); };

  /* ---------------- Ändringar ---------------- */

  function fel(t) { return { ok: false, fel: t }; }

  /* Sätter en persons/grupps behörighet på mappen, för Allow eller Deny.
     bitar = '' tar bort regeln. Allt som rör ärvda regler måste ändras där
     de kommer ifrån (eller så stänger man av ärvningen). */
  AD.sattAce = function (k, mappId, vem, typ, bitar) {
    var m = k.filer.mappar[mappId];
    if (!m) { return fel('Hittar inte mappen.'); }
    bitar = sortera(bitar || '');
    var finns = m.acl.filter(function (a) { return a.vem === vem && a.typ === typ; })[0];
    var fore = finns ? finns.bitar : '';
    if (fore === bitar) { return { ok: true }; }
    if (!bitar) { m.acl = m.acl.filter(function (a) { return a !== finns; }); }
    else if (finns) { finns.bitar = bitar; }
    else { m.acl.push({ vem: vem, typ: typ, bitar: bitar }); }
    AD.logga(k, 'ntfs', mappId, { vem: vem, typAce: typ, fore: fore, efter: bitar });
    return { ok: true };
  };

  /* Tar bort ALLA egna regler för en person/grupp på mappen (knappen Remove). */
  AD.taBortAce = function (k, mappId, vem) {
    var m = k.filer.mappar[mappId];
    var bort = m.acl.filter(function (a) { return a.vem === vem; });
    if (!bort.length) {
      if (AD.helaAcl(k, mappId).some(function (a) { return a.vem === vem; })) {
        return fel('You can\'t remove ' + AD.kortNamn(k, vem) + ' because this object is inheriting permissions from its parent. To remove ' + AD.kortNamn(k, vem) + ', you must prevent this object from inheriting permissions. (Behörigheten är ärvd. Stäng av ärvningen under Advanced först.)');
      }
      return { ok: true };
    }
    m.acl = m.acl.filter(function (a) { return a.vem !== vem; });
    AD.logga(k, 'ntfs', mappId, { vem: vem, typAce: 'alla', fore: bort.map(function (a) { return a.typ + ':' + a.bitar; }).join(','), efter: '' });
    return { ok: true };
  };

  /* Disable inheritance. konvertera = true: "Convert inherited permissions into explicit
     permissions on this object" (behåll en kopia). false: "Remove all inherited permissions". */
  AD.stangAvArv = function (k, mappId, konvertera) {
    var m = k.filer.mappar[mappId];
    if (!m || !m.arv) { return { ok: true }; }
    if (konvertera) {
      AD.helaAcl(k, mappId).filter(function (a) { return a.arvd; }).forEach(function (a) {
        var finns = m.acl.filter(function (x) { return x.vem === a.vem && x.typ === a.typ; })[0];
        if (finns) { finns.bitar = sortera(finns.bitar + a.bitar); } else { m.acl.push({ vem: a.vem, typ: a.typ, bitar: a.bitar }); }
      });
    }
    m.arv = false;
    AD.logga(k, 'arvAv', mappId, { konvertera: !!konvertera });
    return { ok: true };
  };

  AD.slaPaArv = function (k, mappId) {
    var m = k.filer.mappar[mappId];
    if (!m || m.arv || !m.foralder) { return { ok: true }; }
    m.arv = true;
    AD.logga(k, 'arvPa', mappId);
    return { ok: true };
  };

  /* Share-behörighet på en delad mapp. */
  AD.sattDelaAce = function (k, mappId, vem, typ, bitar) {
    var m = k.filer.mappar[mappId];
    if (!m || !m.dela) { return fel('Mappen är inte delad.'); }
    bitar = sortera(bitar || '');
    var finns = m.dela.acl.filter(function (a) { return a.vem === vem && a.typ === typ; })[0];
    var fore = finns ? finns.bitar : '';
    if (fore === bitar) { return { ok: true }; }
    if (!bitar) { m.dela.acl = m.dela.acl.filter(function (a) { return a !== finns; }); }
    else if (finns) { finns.bitar = bitar; }
    else { m.dela.acl.push({ vem: vem, typ: typ, bitar: bitar }); }
    AD.logga(k, 'share', mappId, { vem: vem, typAce: typ, fore: fore, efter: bitar });
    return { ok: true };
  };

  AD.taBortDelaAce = function (k, mappId, vem) {
    var m = k.filer.mappar[mappId];
    if (!m || !m.dela) { return { ok: true }; }
    var fore = m.dela.acl.length;
    m.dela.acl = m.dela.acl.filter(function (a) { return a.vem !== vem; });
    if (m.dela.acl.length !== fore) { AD.logga(k, 'share', mappId, { vem: vem, typAce: 'alla', fore: 'x', efter: '' }); }
    return { ok: true };
  };

  /* Ny mapp (Explorer > New > Folder) */
  AD.nyMapp = function (k, foralder, namn) {
    namn = String(namn || '').trim();
    if (!namn) { return fel('Skriv ett namn.'); }
    if (/[\\\/:*?"<>|]/.test(namn)) { return fel('A file name can\'t contain any of the following characters: \\ / : * ? " < > |'); }
    if (AD.mappBarn(k, foralder).some(function (m) { return AD.norm(m.namn) === AD.norm(namn); })) { return fel('Det finns redan en mapp med det namnet.'); }
    var id = 'm-ny' + (Object.keys(k.filer.mappar).length + 1);
    k.filer.mappar[id] = { id: id, foralder: foralder, namn: namn, acl: [], arv: true, dela: null, filer: [] };
    AD.logga(k, 'nyMapp', id);
    return { ok: true, id: id };
  };

  /* Dela en mapp (Advanced Sharing > Share this folder). */
  AD.delaMapp = function (k, mappId, namn) {
    var m = k.filer.mappar[mappId];
    namn = String(namn || '').trim();
    if (!namn) { return fel('Skriv ett namn på delningen.'); }
    var upptagen = Object.keys(k.filer.mappar).some(function (n) { var x = k.filer.mappar[n]; return x.dela && x.id !== mappId && AD.norm(x.dela.namn) === AD.norm(namn); });
    if (upptagen) { return fel('Det finns redan en delning som heter ' + namn + '.'); }
    // Windows standard för en ny delning: Everyone får Read
    m.dela = { namn: namn, acl: m.dela ? m.dela.acl : [dace('S:Everyone', 'Read')] };
    AD.logga(k, 'delad', mappId, { namn: namn });
    return { ok: true };
  };

  /* Fliken Profile > Home folder > Connect H: To \\FIL01\Hem$\%username%
     Precis som i riktiga ADUC skapas mappen automatiskt, och användaren får
     Full control på sin egen mapp. %username% byts mot användarnamnet. */
  AD.sattHemmapp = function (k, anvId, bokstav, sokvag) {
    var u = k.objekt[anvId];
    if (!u) { return fel('Hittar inte användaren.'); }
    sokvag = String(sokvag || '').trim().replace(/%username%/i, u.sam);
    bokstav = String(bokstav || '').trim().toUpperCase().replace(/:?$/, sokvag ? ':' : '');
    if (sokvag && !/^\\\\[^\\]+\\[^\\]+/.test(sokvag)) { return fel('Hemmappen ska vara en nätverkssökväg, t.ex. \\\\FIL01\\Hem$\\%username%'); }
    var r = AD.andra(k, anvId, { hemBokstav: sokvag ? bokstav : '', hemSokvag: sokvag });
    if (!r.ok) { return r; }
    var m = /^\\\\fil01\\hem\$\\([^\\]+)$/i.exec(sokvag);
    if (m && !AD.mappBarn(k, 'm-hem').some(function (x) { return AD.norm(x.namn) === AD.norm(m[1]); })) {
      var id = 'm-hem-' + AD.norm(m[1]).replace(/[^a-z0-9.]/g, '');
      k.filer.mappar[id] = { id: id, foralder: 'm-hem', namn: m[1], acl: [ace(anvId, 'FC')], arv: true, dela: null, filer: [] };
      AD.logga(k, 'nyMapp', id, { hem: anvId });
    }
    return { ok: true };
  };

  AD.slutaDela = function (k, mappId) {
    var m = k.filer.mappar[mappId];
    if (!m.dela) { return { ok: true }; }
    m.dela = null;
    AD.logga(k, 'odelad', mappId);
    return { ok: true };
  };
})(typeof window !== 'undefined' ? window : globalThis);
