/* ============================================================
   gpo.js  –  grupprinciper (Group Policy), i enkel form
   ============================================================
   En GPO (Group Policy Object) är ett paket med inställningar,
   t.ex. "mappa enhet G: till \\FIL01\Gemensam" eller "stäng av
   USB-minnen". En GPO gör ingenting förrän den LÄNKAS till en
   plats: domänen eller en OU.

   Varje GPO har två halvor:
     Computer Configuration  gäller DATORER i OU:n där GPO:n är länkad
     User Configuration      gäller ANVÄNDARE i OU:n där GPO:n är länkad
   En vanlig miss: en användarinställning i en GPO som är länkad
   till OU:n med datorerna. Då händer ingenting!

   Ordningen GPO:er körs i heter LSDOU:
     Local, Site, Domain, OU (och sedan OU:n under, längre ner).
   Den som körs SIST vinner om två GPO:er säger olika saker.
   Alltså vinner den som ligger närmast användaren/datorn.

   Två undantag:
     Block Inheritance  på en OU stoppar GPO:er uppifrån.
     Enforced           på en länk gör att GPO:n inte kan stoppas
                        och att den vinner över allt nedanför.

   Security Filtering: GPO:n gäller bara de användare/datorer som
   är med i listan (från början Authenticated Users = alla).

   Lösenordsregler (Account Policies) är speciella: för domänens
   konton gäller de BARA om GPO:n är länkad till själva domänen.
   ============================================================ */
(function (rot) {
  'use strict';
  var AD = rot.AD = rot.AD || {};

  /* Alla inställningar som går att ändra i labbet. typ:
       pa      bara Enabled / Disabled
       tal     ett tal (med enhet)
       text    en text, t.ex. en sökväg
       enheter en lista med enhetsmappningar (Drive Maps)                 */
  AD.POLICYER = [
    // ---- Computer Configuration ----
    { id: 'minLangd', del: 'dator', mapp: 'Policies › Windows Settings › Security Settings › Account Policies › Password Policy', namn: 'Minimum password length', typ: 'tal', enhet: 'characters', konto: true,
      sv: 'Minsta antal tecken i ett lösenord.' },
    { id: 'komplex', del: 'dator', mapp: 'Policies › Windows Settings › Security Settings › Account Policies › Password Policy', namn: 'Password must meet complexity requirements', typ: 'pa', konto: true,
      sv: 'Tre av fyra: STORA, små, siffror, tecken. Och inte namnet i lösenordet.' },
    { id: 'maxAlder', del: 'dator', mapp: 'Policies › Windows Settings › Security Settings › Account Policies › Password Policy', namn: 'Maximum password age', typ: 'tal', enhet: 'days', konto: true,
      sv: 'Hur många dagar ett lösenord gäller innan man måste byta.' },
    { id: 'historik', del: 'dator', mapp: 'Policies › Windows Settings › Security Settings › Account Policies › Password Policy', namn: 'Enforce password history', typ: 'tal', enhet: 'passwords remembered', konto: true,
      sv: 'Hur många gamla lösenord som inte får användas igen.' },
    { id: 'lasGrans', del: 'dator', mapp: 'Policies › Windows Settings › Security Settings › Account Policies › Account Lockout Policy', namn: 'Account lockout threshold', typ: 'tal', enhet: 'invalid logon attempts', konto: true,
      sv: 'Efter så här många fel lösenord låses kontot.' },
    { id: 'lasTid', del: 'dator', mapp: 'Policies › Windows Settings › Security Settings › Account Policies › Account Lockout Policy', namn: 'Account lockout duration', typ: 'tal', enhet: 'minutes', konto: true,
      sv: 'Hur länge kontot är låst. 0 = tills en admin låser upp.' },
    { id: 'usb', del: 'dator', mapp: 'Policies › Administrative Templates › System › Removable Storage Access', namn: 'All Removable Storage classes: Deny all access', typ: 'pa',
      sv: 'Stänger av USB-minnen och andra flyttbara diskar.' },
    { id: 'brandvagg', del: 'dator', mapp: 'Policies › Administrative Templates › Network › Network Connections › Windows Defender Firewall › Domain Profile', namn: 'Windows Defender Firewall: Protect all network connections', typ: 'pa',
      sv: 'Brandväggen är på och kan inte stängas av av användaren.' },
    { id: 'uppdateringar', del: 'dator', mapp: 'Policies › Administrative Templates › Windows Components › Windows Update', namn: 'Configure Automatic Updates', typ: 'text', exempel: '4 - Auto download and schedule the install',
      sv: 'Hur Windows Update ska fungera.' },
    { id: 'program', del: 'dator', mapp: 'Policies › Software Settings › Software installation', namn: 'Software installation (Assigned package)', typ: 'text', exempel: '\\\\FIL01\\Program\\Ekonomiprogram-4.2.msi',
      sv: 'Installerar ett program (.msi) när datorn startar. Sökvägen ska vara en nätverkssökväg (UNC).' },
    { id: 'rdp', del: 'dator', mapp: 'Policies › Administrative Templates › Windows Components › Remote Desktop Services › Remote Desktop Session Host › Connections', namn: 'Allow users to connect remotely by using Remote Desktop Services', typ: 'pa',
      sv: 'Tillåter fjärrskrivbord (RDP, port 3389) till datorn.' },
    // ---- User Configuration ----
    { id: 'enheter', del: 'anvandare', mapp: 'Preferences › Windows Settings › Drive Maps', namn: 'Drive Maps', typ: 'enheter',
      sv: 'Mappar en nätverksenhet, t.ex. G: till \\\\FIL01\\Gemensam.' },
    { id: 'kontrollpanel', del: 'anvandare', mapp: 'Policies › Administrative Templates › Control Panel', namn: 'Prohibit access to Control Panel and PC settings', typ: 'pa',
      sv: 'Användaren kommer inte åt Kontrollpanelen och Inställningar.' },
    { id: 'cmd', del: 'anvandare', mapp: 'Policies › Administrative Templates › System', namn: 'Prevent access to the command prompt', typ: 'pa',
      sv: 'Stänger av cmd.exe för användaren.' },
    { id: 'bakgrund', del: 'anvandare', mapp: 'Policies › Administrative Templates › Desktop › Desktop', namn: 'Desktop Wallpaper', typ: 'text', exempel: '\\\\FIL01\\Gemensam\\Logotyp.png',
      sv: 'Samma skrivbordsbakgrund för alla.' },
    { id: 'skarmslackare', del: 'anvandare', mapp: 'Policies › Administrative Templates › Control Panel › Personalization', namn: 'Screen saver timeout', typ: 'tal', enhet: 'seconds',
      sv: 'Efter så många sekunder utan aktivitet startar skärmsläckaren.' },
    { id: 'skarmlas', del: 'anvandare', mapp: 'Policies › Administrative Templates › Control Panel › Personalization', namn: 'Password protect the screen saver', typ: 'pa',
      sv: 'Man måste skriva lösenordet när skärmsläckaren har startat. Viktigt så att ingen kan sätta sig vid en olåst dator.' },
    { id: 'kormeny', del: 'anvandare', mapp: 'Policies › Administrative Templates › Start Menu and Taskbar', namn: 'Remove Run menu from Start Menu', typ: 'pa',
      sv: 'Tar bort Kör (Win+R).' }
  ];

  AD.policy = function (id) { return AD.POLICYER.filter(function (p) { return p.id === id; })[0]; };

  /* ---------------- GPO:erna som finns från början ---------------- */

  AD.nyaGpoer = function (k) {
    var g = { objekt: {}, lankar: [], blockArv: {}, nasta: 0 };
    function gpo(id, namn, inst, beskr) {
      g.objekt[id] = { id: id, namn: namn, status: 'Enabled', filter: ['S:Authenticated Users'], inst: inst || {}, kommentar: beskr || '', version: 1 };
    }
    function lanka(gpoId, mal) { g.lankar.push({ gpo: gpoId, mal: mal, ordning: g.lankar.filter(function (l) { return l.mal === mal; }).length + 1, tvingad: false, aktiv: true }); }

    gpo('gpo-ddp', 'Default Domain Policy', {
      minLangd: { lage: 'Enabled', varde: 8 }, komplex: { lage: 'Enabled' }, maxAlder: { lage: 'Enabled', varde: 90 },
      historik: { lage: 'Enabled', varde: 24 }, lasGrans: { lage: 'Enabled', varde: 5 }, lasTid: { lage: 'Enabled', varde: 30 }
    }, 'Lösenordsregler för hela domänen');
    gpo('gpo-ddcp', 'Default Domain Controllers Policy', {}, 'Inställningar för domänkontrollanterna');
    gpo('gpo-skarm', 'Alla - Skärmsläckare med lås', { skarmslackare: { lage: 'Enabled', varde: 600 }, skarmlas: { lage: 'Enabled' } }, 'Låser skärmen efter 10 minuter');
    gpo('gpo-gemensam', 'Användare - Mappa G: Gemensam', { enheter: { lage: 'Enabled', varde: [{ bokstav: 'G:', sokvag: '\\\\FIL01\\Gemensam' }] } });
    gpo('gpo-brandvagg', 'Datorer - Brandvägg på', { brandvagg: { lage: 'Enabled' }, uppdateringar: { lage: 'Enabled', varde: '4 - Auto download and schedule the install' } });

    lanka('gpo-ddp', 'doman');
    lanka('gpo-ddcp', 'ou-dc');
    lanka('gpo-skarm', 'ou-oresund');
    lanka('gpo-gemensam', 'ou-anvandare');
    lanka('gpo-brandvagg', 'ou-datorer');
    return g;
  };

  /* ---------------- Ändringar ---------------- */

  function fel(t) { return { ok: false, fel: t }; }

  /* New GPO. lankaTill = OU att länka till direkt ("Create a GPO in this domain, and Link it here...") */
  AD.skapaGpo = function (k, namn, lankaTill) {
    namn = String(namn || '').trim();
    if (!namn) { return fel('Skriv ett namn på GPO:n.'); }
    var finns = Object.keys(k.gpo.objekt).some(function (id) { return AD.norm(k.gpo.objekt[id].namn) === AD.norm(namn); });
    if (finns) { return fel('Det finns redan en GPO som heter ' + namn + '.'); }
    k.gpo.nasta += 1;
    var id = 'gpo-ny' + k.gpo.nasta;
    k.gpo.objekt[id] = { id: id, namn: namn, status: 'Enabled', filter: ['S:Authenticated Users'], inst: {}, kommentar: '', version: 0, skapadILabbet: true };
    AD.logga(k, 'gpoSkapad', id);
    if (lankaTill) { AD.lankaGpo(k, id, lankaTill); }
    return { ok: true, id: id };
  };

  /* Link an Existing GPO... */
  AD.lankaGpo = function (k, gpoId, mal) {
    var o = k.objekt[mal];
    if (!o || (o.typ !== 'ou' && o.typ !== 'domain')) { return fel('En GPO kan bara länkas till domänen eller till en OU. Inte till containrar som Users och Computers.'); }
    if (k.gpo.lankar.some(function (l) { return l.gpo === gpoId && l.mal === mal; })) { return fel('GPO:n är redan länkad hit.'); }
    var antal = k.gpo.lankar.filter(function (l) { return l.mal === mal; }).length;
    k.gpo.lankar.push({ gpo: gpoId, mal: mal, ordning: antal + 1, tvingad: false, aktiv: true });
    AD.logga(k, 'gpoLankad', gpoId, { mal: mal });
    return { ok: true };
  };

  AD.taBortLank = function (k, gpoId, mal) {
    var l = lank(k, gpoId, mal);
    if (!l) { return { ok: true }; }
    k.gpo.lankar = k.gpo.lankar.filter(function (x) { return x !== l; });
    // Numrera om länkordningen på platsen
    k.gpo.lankar.filter(function (x) { return x.mal === mal; }).sort(function (a, b) { return a.ordning - b.ordning; })
      .forEach(function (x, i) { x.ordning = i + 1; });
    AD.logga(k, 'gpoLankBort', gpoId, { mal: mal });
    return { ok: true };
  };

  function lank(k, gpoId, mal) { return k.gpo.lankar.filter(function (l) { return l.gpo === gpoId && l.mal === mal; })[0]; }
  AD.lank = lank;

  AD.sattTvingad = function (k, gpoId, mal, pa) {
    var l = lank(k, gpoId, mal);
    if (!l || l.tvingad === !!pa) { return { ok: true }; }
    l.tvingad = !!pa;
    AD.logga(k, 'gpoTvingad', gpoId, { mal: mal, pa: !!pa });
    return { ok: true };
  };

  AD.sattLankAktiv = function (k, gpoId, mal, pa) {
    var l = lank(k, gpoId, mal);
    if (!l || l.aktiv === !!pa) { return { ok: true }; }
    l.aktiv = !!pa;
    AD.logga(k, 'gpoLankAktiv', gpoId, { mal: mal, pa: !!pa });
    return { ok: true };
  };

  /* Flytta en länk upp/ner i Link Order (1 = vinner över de andra på samma plats). */
  AD.flyttaLank = function (k, gpoId, mal, steg) {
    var lista = k.gpo.lankar.filter(function (x) { return x.mal === mal; }).sort(function (a, b) { return a.ordning - b.ordning; });
    var i = lista.indexOf(lank(k, gpoId, mal)), j = i + steg;
    if (i < 0 || j < 0 || j >= lista.length) { return { ok: true }; }
    var t = lista[i].ordning; lista[i].ordning = lista[j].ordning; lista[j].ordning = t;
    AD.logga(k, 'gpoOrdning', gpoId, { mal: mal });
    return { ok: true };
  };

  AD.sattBlockArv = function (k, mal, pa) {
    var o = k.objekt[mal];
    if (!o || o.typ !== 'ou') { return fel('Block Inheritance går bara att sätta på en OU.'); }
    if (!!k.gpo.blockArv[mal] === !!pa) { return { ok: true }; }
    if (pa) { k.gpo.blockArv[mal] = true; } else { delete k.gpo.blockArv[mal]; }
    AD.logga(k, 'gpoBlock', mal, { pa: !!pa });
    return { ok: true };
  };

  /* Ändra en inställning i en GPO. lage = 'Not configured', 'Enabled' eller 'Disabled'. */
  AD.sattInstallning = function (k, gpoId, polId, lage, varde) {
    var g = k.gpo.objekt[gpoId], p = AD.policy(polId);
    if (!g || !p) { return fel('Hittar inte GPO:n eller inställningen.'); }
    if (lage === 'Not configured') {
      if (!g.inst[polId]) { return { ok: true }; }
      delete g.inst[polId];
    } else {
      if (p.typ === 'tal' && lage === 'Enabled') {
        var n = Number(varde);
        if (!isFinite(n) || n < 0 || Math.floor(n) !== n) { return fel('Skriv ett heltal (0 eller mer).'); }
        if (polId === 'minLangd' && n > 14) { return fel('Minimum password length kan vara högst 14 i den här inställningen.'); }
        varde = n;
      }
      if (p.typ === 'text' && lage === 'Enabled' && !String(varde || '').trim()) { return fel('Skriv ett värde.'); }
      if (p.typ === 'enheter') {
        if (!Array.isArray(varde) || !varde.length) { return fel('Lägg till minst en enhet.'); }
        var trasig = varde.filter(function (e) { return !/^[A-Z]:$/.test(e.bokstav) || !/^\\\\[^\\]+\\.+/.test(e.sokvag); })[0];
        if (trasig) { return fel('Enheten ska ha en bokstav (t.ex. S:) och en nätverkssökväg som \\\\FIL01\\Gemensam'); }
      }
      var nytt = { lage: lage };
      if (lage === 'Enabled' && varde !== undefined && p.typ !== 'pa') { nytt.varde = varde; }
      g.inst[polId] = nytt;
    }
    g.version += 1;
    AD.logga(k, 'gpoInst', gpoId, { pol: polId, lage: lage });
    return { ok: true };
  };

  /* GPO Status: Enabled, User configuration settings disabled, Computer configuration settings disabled, All settings disabled */
  AD.sattGpoStatus = function (k, gpoId, status) {
    var g = k.gpo.objekt[gpoId];
    if (!g || g.status === status) { return { ok: true }; }
    g.status = status;
    AD.logga(k, 'gpoStatus', gpoId, { status: status });
    return { ok: true };
  };

  /* Security Filtering: vilka GPO:n gäller för. */
  AD.sattFilter = function (k, gpoId, lista) {
    var g = k.gpo.objekt[gpoId];
    if (!g) { return fel('Hittar inte GPO:n.'); }
    g.filter = lista.slice();
    AD.logga(k, 'gpoFilter', gpoId, { filter: lista.slice() });
    return { ok: true };
  };

  AD.taBortGpo = function (k, gpoId) {
    if (gpoId === 'gpo-ddp' || gpoId === 'gpo-ddcp') { return fel('Default-GPO:erna tas inte bort. Ändra i dem i stället.'); }
    delete k.gpo.objekt[gpoId];
    k.gpo.lankar = k.gpo.lankar.filter(function (l) { return l.gpo !== gpoId; });
    AD.logga(k, 'gpoBort', gpoId);
    return { ok: true };
  };

  AD.lankarPa = function (k, mal) {
    return k.gpo.lankar.filter(function (l) { return l.mal === mal; }).sort(function (a, b) { return a.ordning - b.ordning; });
  };

  /* ---------------- Att räkna ut vad som gäller (RSoP) ----------------
     RSoP = Resultant Set of Policy, "resultatet av alla GPO:er".
     Det är samma sak som gpresult /r visar på klienten och som
     Group Policy Modeling visar i Group Policy Management. */

  /* Platserna från domänen och neråt till objektets egen OU. */
  function kedja(k, id) {
    var ut = [], o = k.objekt[id];
    o = o ? k.objekt[o.foralder] : null;
    while (o) { ut.unshift(o); o = o.foralder ? k.objekt[o.foralder] : null; }
    return ut;
  }
  AD.kedja = kedja;

  /* Vilka GPO-länkar gäller för objektet, i den ordning de körs?
     Svarar {ordning: [{gpo, mal, tvingad}], bort: [{gpo, mal, skal}]} */
  AD.gpoKedja = function (k, id, del) {
    var platser = kedja(k, id);
    var vanliga = [], tvingade = [], bort = [];
    platser.forEach(function (p, niva) {
      // Inom en plats körs högsta Link Order-numret först, så att nr 1 körs sist och vinner.
      var lankar = AD.lankarPa(k, p.id).slice().reverse();
      lankar.forEach(function (l) {
        var g = k.gpo.objekt[l.gpo];
        if (!g) { return; }
        var rad = { gpo: l.gpo, mal: p.id, tvingad: l.tvingad, niva: niva };
        if (!l.aktiv) { bort.push(merge(rad, 'Länken är avstängd (Link Enabled = No)')); return; }
        if (g.status === 'All settings disabled' || del === 'anvandare' && g.status === 'User configuration settings disabled' ||
            del === 'dator' && g.status === 'Computer configuration settings disabled') {
          bort.push(merge(rad, 'GPO Status: ' + g.status)); return;
        }
        // Block Inheritance på en OU längre ner stoppar allt som inte är Enforced
        var blockerad = !l.tvingad && platser.some(function (q, j) { return j > niva && k.gpo.blockArv[q.id]; });
        if (blockerad) { bort.push(merge(rad, 'Blocked Inheritance (stoppas av Block Inheritance längre ner)')); return; }
        var ids = AD.identiteter(k, id);
        if (!g.filter.some(function (f) { return ids.indexOf(f) >= 0; })) { bort.push(merge(rad, 'Denied (Security): inte med i Security Filtering')); return; }
        if (l.tvingad) { tvingade.push(rad); } else { vanliga.push(rad); }
      });
    });
    // Enforced körs efter alla andra. Den högst upp körs SIST, så att den vinner.
    tvingade.sort(function (a, b) { return b.niva - a.niva; });
    return { ordning: vanliga.concat(tvingade), bort: bort };
  };

  function merge(rad, skal) { rad.skal = skal; return rad; }

  /* Räknar fram vilka inställningar som gäller för en användare eller dator.
     Svarar {inst: {polId: {lage, varde, gpo}}, gpoer: [...], bort: [...]} */
  AD.rsop = function (k, id) {
    var o = k.objekt[id];
    if (!o) { return { inst: {}, gpoer: [], bort: [] }; }
    var del = o.typ === 'computer' ? 'dator' : 'anvandare';
    var k2 = AD.gpoKedja(k, id, del);
    var inst = {}, anvanda = [];
    k2.ordning.forEach(function (rad) {
      var g = k.gpo.objekt[rad.gpo];
      var nagot = false;
      Object.keys(g.inst).forEach(function (pid) {
        var p = AD.policy(pid);
        if (!p || p.del !== del) { return; }
        nagot = true;
        var v = g.inst[pid];
        if (p.typ === 'enheter') {
          // Drive Maps läggs ihop från alla GPO:er. Samma bokstav: den som körs sist vinner.
          var fore = inst[pid] ? inst[pid].varde.slice() : [];
          if (v.lage === 'Enabled') {
            (v.varde || []).forEach(function (e) {
              fore = fore.filter(function (x) { return x.bokstav !== e.bokstav; });
              fore.push({ bokstav: e.bokstav, sokvag: e.sokvag, gpo: rad.gpo });
            });
          }
          inst[pid] = { lage: 'Enabled', varde: fore, gpo: rad.gpo };
        } else {
          inst[pid] = { lage: v.lage, varde: v.varde, gpo: rad.gpo };
        }
      });
      // En GPO utan inställningar för den här halvan räknas som "Empty", precis som i gpresult
      if (!nagot) { k2.bort.push(merge({ gpo: rad.gpo, mal: rad.mal, tvingad: rad.tvingad }, 'Not Applied (Empty)')); return; }
      if (anvanda.indexOf(rad.gpo) < 0) { anvanda.push(rad.gpo); }
    });
    // Kontopolicyer räknas bara från domänen (se domanPolicy nedan)
    AD.POLICYER.forEach(function (p) { if (p.konto && inst[p.id] && del === 'dator') { inst[p.id].bara = 'lokala konton på datorn'; } });
    return { inst: inst, gpoer: anvanda, bort: k2.bort, del: del };
  };

  /* Lösenordsreglerna för domänens konton. De kommer BARA från GPO:er länkade
     till själva domänen (oftast Default Domain Policy). En GPO med lösenordsregler
     på en OU påverkar inte domänkontona alls. */
  AD.domanPolicy = function (k) {
    var p = { minLangd: 0, komplex: false, maxAlder: 0, historik: 0, lasGrans: 0, lasTid: 0, fran: {} };
    if (!k.gpo) { return { minLangd: 8, komplex: true, maxAlder: 90, historik: 24, lasGrans: 5, lasTid: 30, fran: {} }; }
    // Ordningen på domänen: högst Link Order först, så att nr 1 vinner. Enforced sist.
    var lankar = AD.lankarPa(k, 'doman').slice().reverse().filter(function (l) { return l.aktiv; });
    lankar = lankar.filter(function (l) { return !l.tvingad; }).concat(lankar.filter(function (l) { return l.tvingad; }));
    lankar.forEach(function (l) {
      var g = k.gpo.objekt[l.gpo];
      if (!g || g.status === 'All settings disabled' || g.status === 'Computer configuration settings disabled') { return; }
      Object.keys(g.inst).forEach(function (pid) {
        var pol = AD.policy(pid);
        if (!pol || !pol.konto) { return; }
        var v = g.inst[pid];
        p[pid] = pol.typ === 'pa' ? v.lage === 'Enabled' : (v.lage === 'Enabled' ? v.varde : 0);
        p.fran[pid] = l.gpo;
      });
    });
    return p;
  };

  /* ---------------- Klientdatorerna ----------------
     En dator hämtar sina GPO:er när den startar, när någon loggar in och
     sedan ungefär var 90:e minut. Med gpupdate /force hämtas de direkt.
     k.klienter[DATORNAMN] sparar vad datorn fick SENAST, så att
     gpresult /r visar det gamla tills man har kört gpupdate. */

  function ogonblick(k, datorId, anvId) {
    var rd = AD.rsop(k, datorId), ra = anvId ? AD.rsop(k, anvId) : { inst: {}, gpoer: [] };
    return {
      dator: JSON.parse(JSON.stringify(rd.inst)), datorGpoer: rd.gpoer.slice(),
      anvandare: JSON.parse(JSON.stringify(ra.inst)), anvGpoer: ra.gpoer.slice(), anv: anvId || null,
      bortDator: rd.bort, bortAnv: ra.bort || []
    };
  }

  /* Vem brukar sitta vid datorn? (första användaren som har den som "sin" dator) */
  AD.anvandareVid = function (k, datorNamn) {
    var n = AD.norm(datorNamn), traff = null;
    Object.keys(k.objekt).some(function (id) { var u = k.objekt[id]; if (u.typ === 'user' && AD.norm(u.dator) === n) { traff = id; return true; } return false; });
    return traff;
  };

  AD.gpupdate = function (k, datorNamn, anvId) {
    var d = AD.hitta(k, datorNamn, ['computer']);
    if (!d) { return fel('Hittar ingen dator som heter ' + datorNamn + '.'); }
    var anv = anvId || (k.klienter[d.namn] && k.klienter[d.namn].anv) || AD.anvandareVid(k, d.namn);
    k.klienter[d.namn] = ogonblick(k, d.id, anv);
    AD.logga(k, 'gpupdate', d.id);
    return { ok: true, dator: d };
  };

  AD.gpupdateAlla = function (k) {
    Object.keys(k.objekt).forEach(function (id) {
      var o = k.objekt[id];
      if (o.typ === 'computer') { k.klienter[o.namn] = ogonblick(k, id, AD.anvandareVid(k, o.namn)); }
    });
  };

  /* Text för ett värde: "Enabled", "600 seconds", "G: → \\FIL01\Gemensam" */
  AD.vardeText = function (p, v) {
    if (!v) { return 'Not configured'; }
    if (v.lage !== 'Enabled' || p.typ === 'pa') { return v.lage; }
    if (p.typ === 'tal') { return v.varde + ' ' + (p.enhet || ''); }
    if (p.typ === 'enheter') { return (v.varde || []).map(function (e) { return e.bokstav + ' → ' + e.sokvag; }).join(', '); }
    return String(v.varde);
  };
})(typeof window !== 'undefined' ? window : globalThis);
