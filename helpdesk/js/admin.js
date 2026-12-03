// ============================================================
//  admin.js  –  adminportalen (fliken "Admin")
// ============================================================
//  Allt annat i simulatorn händer på ANVÄNDARENS dator. Men en
//  del jobb gör en tekniker från sin EGEN dator, i webbportaler
//  och adminverktyg:
//
//    Active Directory   – konton, grupper, utelåsning, lösenord
//    BitLocker-nycklar  – återställningsnycklar för laptops
//    Microsoft 365      – postlådor, inkorgsregler, inloggningar
//    Routern            – DHCP-poolen (vilka adresser som delas ut)
//    Servern FIL01      – delade mappar och säkerhetskopior
//
//  Fliken fungerar även när användarens dator inte startar,
//  precis som i verkligheten.
//
//  Den här filen RITAR bara (som verktyg.js). Knapparna kör
//  åtgärder ur SIM.atgarder i system.js.
// ============================================================

(function (SIM) {
  'use strict';

  var esc = SIM.esc;

  function knapp(text, gor, arg, extra) {
    return '<button type="button" class="knapp ' + (extra || '') + '" data-gor="' + gor + '"' +
      (arg !== undefined ? ' data-arg="' + esc(JSON.stringify(arg)) + '"' : '') + '>' + esc(text) + '</button>';
  }
  function tal(n) { return String(n).replace('.', ','); }

  // Delarna i portalen, i den ordning de visas.
  SIM.ADMINDELAR = [
    { id: 'ad', ikon: '👥', namn: 'Active Directory', hjalp: 'Användare och grupper · dsa.msc' },
    { id: 'bitlocker', ikon: '🔐', namn: 'BitLocker-nycklar', hjalp: 'Återställningsnycklar' },
    { id: 'm365', ikon: '✉️', namn: 'Microsoft 365', hjalp: 'admin.microsoft.com' },
    { id: 'router', ikon: '📡', namn: 'Routern', hjalp: 'http://192.168.10.1 · DHCP' },
    { id: 'server', ikon: '🗄️', namn: 'Servern FIL01', hjalp: 'Delade mappar och säkerhetskopior' }
  ];

  SIM.ritaAdmin = function (spel, ui) {
    var h = '<div class="adminyta"><p class="svag liten">Det här är <b>din egen dator</b> på IT-avdelningen. Härifrån når du kontorets adminverktyg, även när användarens dator inte startar.</p>' +
      '<div class="verktygsmeny">';
    SIM.ADMINDELAR.forEach(function (d) {
      h += '<button type="button" class="verktygsknapp' + (ui.adminDel === d.id ? ' vald' : '') + '" data-admin="' + d.id + '" title="' + esc(d.hjalp) + '">' +
        '<span class="ikon">' + d.ikon + '</span>' + esc(d.namn) + '</button>';
    });
    h += '</div><div class="verktygsfonster">';
    var del = SIM.ADMINDELAR.filter(function (d) { return d.id === ui.adminDel; })[0];
    if (!del) h += '<p class="svag tomt">Välj ett adminverktyg här ovanför.</p>';
    else {
      h += '<h3>' + del.ikon + ' ' + esc(del.namn) + ' <span class="svag liten">' + esc(del.hjalp) + '</span></h3>';
      if (ui.adminMedd) h += '<p class="besked ' + (ui.adminMedd.ok ? 'ok' : 'fel') + '" role="status">' + esc(ui.adminMedd.medd) + '</p>';
      h += DELAR[del.id](spel, ui);
    }
    return h + '</div></div>';
  };

  var DELAR = {};

  // ---------- Active Directory ----------
  DELAR.ad = function (spel, ui) {
    var kat = spel.varld.katalog;
    var vald = ui.adKonto || spel.pc.anvandare;
    var h = '<div class="tvadelat"><div class="lista">';
    Object.keys(kat.anvandare).forEach(function (n) {
      var k = kat.anvandare[n];
      h += '<button type="button" class="listrad' + (vald === n ? ' vald' : '') + '" data-ui-admin="adKonto=' + n + '">' +
        '<span class="svag">' + esc(n) + '</span><span>' + (k.last ? '🔒 ' : '') + esc(k.namn) + '</span></button>';
    });
    h += '</div><div class="detalj">';
    var k = kat.anvandare[vald];
    if (k) {
      h += '<h4>' + esc(k.namn) + ' <span class="svag">(' + esc(vald) + ')</span></h4><dl class="fakta">' +
        '<dt>Status</dt><dd class="' + (k.last || !k.aktiv ? 'varning' : '') + '">' + (!k.aktiv ? 'Inaktiverat' : k.last ? 'Utelåst' : 'Aktivt') + '</dd>' +
        (k.slutat ? '<dt>Anställning</dt><dd class="varning">' + esc(k.slutat) + '</dd>' : '') +
        '<dt>Felaktiga inloggningar</dt><dd>' + k.felInlogg + '</dd>' +
        '<dt>Lösenord bytt</dt><dd>' + esc(k.losenBytt) + '</dd>' +
        '<dt>Tvåstegsverifiering (MFA)</dt><dd>' + (k.mfa ? 'På' : '<span class="varning">Av</span>') + '</dd></dl>' +
        '<div class="knapprad">' + (k.last ? knapp('Lås upp kontot', 'ad.lasUpp', { konto: vald }, 'primar') : '') +
        knapp('Sätt nytt tillfälligt lösenord', 'ad.nyttLosen', { konto: vald }) +
        (k.mfa ? '' : knapp('Slå på MFA', 'ad.mfa', { konto: vald })) +
        (k.aktiv ? knapp('Inaktivera kontot', 'ad.inaktivera', { konto: vald }, 'fara') : '') + '</div>' +
        '<h4>Medlem i grupperna</h4><table class="tabell"><tbody>';
      k.grupper.forEach(function (g) {
        h += '<tr><td><b>' + esc(g) + '</b><br><span class="svag liten">' + esc(SIM.GRUPPER[g] || '') + '</span></td><td class="hoger">' +
          knapp('Ta bort', 'ad.taBortGrupp', { konto: vald, grupp: g }, 'liten') + '</td></tr>';
      });
      h += '</tbody></table><div class="knapprad" data-form="adgrupp"><input type="hidden" data-falt="konto" value="' + esc(vald) + '">' +
        '<select data-falt="grupp">' + Object.keys(SIM.GRUPPER).filter(function (g) { return k.grupper.indexOf(g) === -1; })
          .map(function (g) { return '<option>' + esc(g) + '</option>'; }).join('') + '</select>' +
        '<button type="button" class="knapp" data-gor="ad.laggTillGrupp" data-formular="adgrupp">Lägg till i gruppen</button></div>' +
        '<p class="svag liten">Tips: ge bara de grupper personen behöver för jobbet (least privilege).</p>';
    }
    h += '</div></div>';
    h += '<div class="kort"><h4>Säkerhetsloggen på domänkontrollanten DC01</h4>';
    if (!kat.dcLogg.length) h += '<p class="svag">Inga händelser att visa.</p>';
    else {
      h += '<table class="tabell"><thead><tr><th>Tid</th><th>ID</th><th>Händelse</th></tr></thead><tbody>';
      kat.dcLogg.forEach(function (e) { h += '<tr><td class="svag">' + esc(e.tid) + '</td><td>' + e.id + '</td><td class="mono">' + esc(e.text) + '</td></tr>'; });
      h += '</tbody></table>';
    }
    return h + '</div>';
  };

  // ---------- BitLocker-nycklar ----------
  DELAR.bitlocker = function (spel) {
    var h = '<p class="svag">När en laptop krypteras sparas återställningsnyckeln här. En dator kan ha flera nycklar. Jämför alltid <b>nyckel-ID</b> med det som står på datorns skärm.</p>' +
      '<table class="tabell"><thead><tr><th>Dator</th><th>Nyckel-ID</th><th>Skapad</th><th></th></tr></thead><tbody>';
    spel.varld.katalog.bitlocker.forEach(function (n) {
      h += '<tr><td>' + esc(n.dator) + '</td><td class="mono">' + esc(n.id) + '</td><td class="svag">' + esc(n.datum) + '</td><td class="hoger">' +
        knapp('Visa nyckeln', 'bitlocker.kopieraNyckel', { dator: n.dator, id: n.id }, 'liten') + '</td></tr>';
    });
    h += '</tbody></table>';
    var u = spel.varld.urklipp;
    if (u && u.typ === 'bitlocker') {
      var n = spel.varld.katalog.bitlocker.filter(function (x) { return x.id === u.id; })[0];
      h += '<div class="kort"><h4>Nyckel ' + esc(u.id) + '</h4><p class="mono storklocka liten">' + esc(n ? n.nyckel : '') + '</p></div>';
    }
    return h;
  };

  // ---------- Microsoft 365 ----------
  DELAR.m365 = function (spel, ui) {
    var kat = spel.varld.katalog;
    var vald = ui.mKonto || spel.pc.anvandare;
    var h = '<div class="flikrad">';
    Object.keys(kat.anvandare).forEach(function (n) {
      h += '<button type="button" class="miniflik' + (vald === n ? ' vald' : '') + '" data-ui-admin="mKonto=' + n + '">' + esc(n) + '</button>';
    });
    h += '</div>';
    var k = kat.anvandare[vald];
    if (!k) return h;
    var pl = k.postlada; var procent = Math.min(100, Math.round(pl.anvantGB / pl.kvotGB * 100));
    h += '<div class="kort"><h4>Postlådan ' + esc(k.epost) + '</h4>' +
      '<div class="stapel"><div class="fyllt' + (procent > 95 ? ' full' : '') + '" style="width:' + procent + '%"></div></div>' +
      '<p><b>' + tal(pl.anvantGB) + ' GB</b> av ' + pl.kvotGB + ' GB' + (procent >= 99 ? ' <b class="varning">FULL: kan inte skicka eller ta emot</b>' : '') + '<br>' +
      'Onlinearkiv: ' + (pl.arkiv ? 'på' : 'av') + '</p>' + (pl.arkiv ? '' : knapp('Slå på onlinearkiv', 'm365.arkiv', { konto: vald })) + '</div>';
    h += '<div class="kort"><h4>Inkorgsregler</h4>';
    if (!k.regler.length) h += '<p class="svag">Inga regler.</p>';
    else {
      h += '<table class="tabell"><tbody>';
      k.regler.forEach(function (r) {
        h += '<tr><td><b>' + esc(r.namn) + '</b><br><span class="svag liten mono">' + esc(r.beskrivning) + '</span></td><td class="hoger">' +
          knapp('Ta bort regeln', 'm365.taBortRegel', { konto: vald, regel: r.namn }, 'liten') + '</td></tr>';
      });
      h += '</tbody></table>';
    }
    h += '</div><div class="kort"><h4>Inloggningar i dag</h4><table class="tabell"><thead><tr><th>Tid</th><th>Plats</th><th>IP-adress</th><th>App</th></tr></thead><tbody>';
    k.inloggningar.forEach(function (l) {
      h += '<tr' + (l.misstankt ? ' class="varning"' : '') + '><td>' + esc(l.tid) + '</td><td>' + esc(l.plats) + '</td><td class="mono">' + esc(l.ip) + '</td><td>' + esc(l.app) + '</td></tr>';
    });
    h += '</tbody></table><p>Aktiva inloggningar: ' + (k.sessionerAktiva ? 'ja' : 'inga (utloggad överallt)') + ' · MFA: ' + (k.mfa ? 'på' : '<b class="varning">av</b>') + '</p>' +
      '<div class="knapprad">' + knapp('Logga ut från alla enheter', 'm365.loggaUt', { konto: vald }) +
      knapp('Sätt nytt lösenord', 'ad.nyttLosen', { konto: vald }) + (k.mfa ? '' : knapp('Slå på MFA', 'ad.mfa', { konto: vald })) + '</div></div>';
    return h;
  };

  // ---------- Routern ----------
  DELAR.router = function (spel) {
    var v = spel.varld; var r = v.router; var d = r.dhcp;
    var lan = SIM.lanEnheter(v).filter(function (x) { return x.svarar && /^192\.168\.10\./.test(x.ip); });
    var iPoolen = lan.filter(function (x) { var n = Number(x.ip.split('.')[3]); return n >= d.start && n <= d.slut; }).length;
    var storlek = d.slut - d.start + 1;
    var h = '<div class="kort" data-form="dhcp"><h4>DHCP-server</h4>' +
      '<p>Delar ut <b>192.168.10.' + d.start + ' – 192.168.10.' + d.slut + '</b> (' + storlek + ' adresser). ' +
      'Upptagna i poolen: <b class="' + (iPoolen >= storlek ? 'varning' : '') + '">' + iPoolen + ' av ' + storlek + '</b>' + (iPoolen >= storlek ? ' · POOLEN ÄR FULL' : '') + '<br>' +
      'Lease-tid: ' + d.leaseDagar + ' dygn (så länge en enhet får behålla sin adress)</p>' +
      '<div class="faltrad"><label>Första adress 192.168.10.<input type="text" data-falt="start" value="' + d.start + '"></label>' +
      '<label>Sista adress 192.168.10.<input type="text" data-falt="slut" value="' + d.slut + '"></label>' +
      '<label>Lease-tid (dygn)<input type="text" data-falt="leaseDagar" value="' + d.leaseDagar + '"></label></div>' +
      '<button type="button" class="knapp primar" data-gor="router.dhcpPool" data-formular="dhcp">Spara</button></div>';
    h += '<div class="kort"><h4>Enheter på kontorsnätet</h4><table class="tabell"><thead><tr><th>Namn</th><th>IP-adress</th><th>Typ av adress</th></tr></thead><tbody>';
    lan.sort(function (a, b) { return Number(a.ip.split('.')[3]) - Number(b.ip.split('.')[3]); }).forEach(function (x) {
      var n = Number(x.ip.split('.')[3]);
      var fast = x.enhet.fast || x.enhet.typ === 'router' || x.enhet.typ === 'server' || x.enhet.typ === 'skrivare' || (x.enhet.nic && !x.enhet.nic.dhcp);
      h += '<tr><td>' + esc(x.enhet.namn) + '</td><td class="mono">' + x.ip + '</td><td class="svag">' + (fast ? 'fast (statisk)' : n >= d.start && n <= d.slut ? 'från DHCP' : 'utanför poolen') + '</td></tr>';
    });
    return h + '</tbody></table></div>';
  };

  // ---------- Servern ----------
  DELAR.server = function (spel) {
    var s = spel.varld.server;
    var h = '<div class="kort"><h4>Delade mappar och behörigheter</h4><table class="tabell"><thead><tr><th>Mapp</th><th>Grupper som får öppna den</th></tr></thead><tbody>';
    Object.keys(s.delningar).forEach(function (d) {
      h += '<tr><td class="mono">\\\\FIL01\\' + esc(d) + '</td><td>' + esc((s.behorighet[d] || []).join(', ')) + '</td></tr>';
    });
    h += '</tbody></table><p class="svag liten">Behörigheten ges till grupper, inte till enskilda personer. Då räcker det att lägga till någon i rätt grupp.</p></div>';
    h += '<div class="kort"><h4>\\\\FIL01\\Gemensam</h4><p>' + s.filerGemensam + ' filer' +
      (s.krypterade ? ', varav <b class="varning">' + s.krypterade + ' har bytt namn till .locked och går inte att öppna</b>' : ', alla går att öppna') + '.</p>' +
      '<p class="svag">Säkerhetskopia: varje natt kl. 02.00 (senaste: i natt, OK).</p>' +
      knapp('Återställ från nattens säkerhetskopia', 'server.aterstall') + '</div>';
    return h;
  };

  // ============================================================
  //  Webbmejlet (outlook.office365.com) i användarens webbläsare
  // ============================================================
  SIM.ritaMejlsida = function (spel) {
    var k = spel.varld.katalog.anvandare[spel.pc.anvandare];
    if (!k) return '<div class="sida"><h3>Outlook</h3></div>';
    var pl = k.postlada; var full = pl.anvantGB / pl.kvotGB >= 0.99;
    var h = '<div class="sida mejl"><h3>Outlook · ' + esc(k.epost) + '</h3>';
    if (full) h += '<p class="besked fel">Din postlåda är full. Du kan inte skicka eller ta emot meddelanden förrän du frigör utrymme. (' + tal(pl.anvantGB) + ' GB av ' + pl.kvotGB + ' GB)</p>';
    h += '<ul class="inkorg">';
    (spel.varld.inkorg || []).forEach(function (m) {
      h += '<li class="' + (m.misstankt ? 'misstankt' : '') + '"><b>' + esc(m.fran) + '</b> <span class="svag">' + esc(m.tid) + '</span><br>' + esc(m.amne) +
        (m.text ? '<br><span class="svag liten">' + esc(m.text) + '</span>' : '') + '</li>';
    });
    if (!(spel.varld.inkorg || []).length) h += '<li class="svag">Inkorgen är tom.</li>';
    return h + '</ul></div>';
  };
})(window.SIM);
