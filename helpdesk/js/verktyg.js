// ============================================================
//  verktyg.js  –  verktygsfönstren, webbsidorna och den fysiska kontrollen
// ============================================================
//  Den här filen RITAR bara. Varje funktion får spelets läge och
//  ger tillbaka en bit HTML som text. Den ändrar aldrig något själv.
//
//  Knapparna i HTML-koden har "data-attribut" som talar om vad
//  som ska hända när man klickar:
//
//    data-gor="tjanst.start"   – kör en åtgärd ur SIM.atgarder
//    data-arg='"Spooler"'      – argumentet till åtgärden (som JSON)
//    data-titta="pc.natkabel"  – titta på något (SIM.titta)
//    data-ui="flik=autostart"  – ändra bara vad som visas
//
//  Det är app.js som lyssnar på klicken och gör jobbet.
// ============================================================

(function (SIM) {
  'use strict';

  // Gör text ofarlig att stoppa in i HTML (< blir &lt; och så vidare).
  SIM.esc = function (t) {
    return String(t === undefined || t === null ? '' : t)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };
  var esc = SIM.esc;

  // Gör en knapp. arg görs om till JSON så att det får plats i ett attribut.
  function knapp(text, gor, arg, extra) {
    return '<button type="button" class="knapp ' + (extra || '') + '" data-gor="' + gor + '"' +
      (arg !== undefined ? ' data-arg="' + esc(JSON.stringify(arg)) + '"' : '') + '>' + esc(text) + '</button>';
  }
  function tal(n, dec) { return Number(n).toFixed(dec === undefined ? 1 : dec).replace('.', ','); }

  // Listan över verktyg, i den ordning de visas.
  SIM.VERKTYG = [];
  function verktyg(id, ikon, hjalp, rita) {
    SIM.VERKTYG.push({ id: id, namn: SIM.VERKTYG_NAMN[id], ikon: ikon, hjalp: hjalp, rita: rita });
  }

  // ---------- Aktivitetshanteraren ----------
  verktyg('aktivitet', '📊', 'Task Manager · taskmgr', function (spel, ui) {
    var pc = spel.pc;
    var flik = ui.flik || 'processer';
    var h = '<div class="flikrad">' +
      '<button type="button" class="miniflik' + (flik === 'processer' ? ' vald' : '') + '" data-ui="flik=processer">Processer</button>' +
      '<button type="button" class="miniflik' + (flik === 'autostart' ? ' vald' : '') + '" data-ui="flik=autostart">Autostart</button></div>';
    if (flik === 'autostart') {
      h += '<table class="tabell"><thead><tr><th>Namn</th><th>Status</th><th>Påverkan vid start</th><th></th></tr></thead><tbody>';
      pc.autostart.forEach(function (a) {
        h += '<tr><td>' + esc(a.namn) + '</td><td>' + (a.aktiverad ? 'Aktiverad' : '<span class="svag">Inaktiverad</span>') + '</td><td>' + esc(a.paverkan) + '</td><td class="hoger">' +
          knapp(a.aktiverad ? 'Inaktivera' : 'Aktivera', 'autostart.vaxla', a.namn, 'liten') + '</td></tr>';
      });
      return h + '</tbody></table>';
    }
    var cpu = SIM.cpuTotal(pc); var minne = SIM.minneTotal(pc);
    var natSumma = 0; pc.processer.forEach(function (p) { natSumma += p.nat || 0; });
    h += '<div class="matare">' +
      '<div class="mat"><span>CPU</span><b class="' + (cpu > 85 ? 'varning' : '') + '">' + cpu + ' %</b></div>' +
      '<div class="mat"><span>Minne</span><b class="' + (minne > 85 ? 'varning' : '') + '">' + minne + ' %</b></div>' +
      '<div class="mat"><span>Nätverk</span><b class="' + (natSumma > 20 ? 'varning' : '') + '">' + tal(natSumma) + ' Mbit/s</b></div></div>';
    h += '<table class="tabell"><thead><tr><th>Namn</th><th>PID</th><th>Status</th><th class="hoger">CPU</th><th class="hoger">Minne</th><th class="hoger">Nätverk</th><th></th></tr></thead><tbody>';
    pc.processer.slice().sort(function (a, b) { return b.cpu - a.cpu; }).forEach(function (p) {
      h += '<tr><td>' + esc(p.namn) + '</td><td class="svag">' + p.pid + '</td><td class="hoger">' + (p.hangd ? '<span class="varning">Svarar inte</span>' : '') + '</td>' +
        '<td class="hoger' + (p.cpu > 50 ? ' varning' : '') + '">' + tal(p.cpu) + ' %</td>' +
        '<td class="hoger">' + tal(p.minne, 0) + ' MB</td>' +
        '<td class="hoger' + ((p.nat || 0) > 10 ? ' varning' : '') + '">' + tal(p.nat || 0) + ' Mbit/s</td>' +
        '<td class="hoger">' + (p.system ? '' : knapp('Avsluta aktivitet', 'process.avsluta', p.pid, 'liten')) + '</td></tr>';
    });
    return h + '</tbody></table>';
  });

  // ---------- Tjänster ----------
  verktyg('tjanster', '⚙️', 'Services · services.msc', function (spel) {
    var pc = spel.pc;
    var h = '<table class="tabell"><thead><tr><th>Namn</th><th>Tjänstnamn</th><th>Status</th><th>Starttyp</th><th></th></tr></thead><tbody>';
    Object.keys(pc.tjanster).forEach(function (id) {
      var t = pc.tjanster[id]; var kor = t.status === 'Running';
      h += '<tr><td>' + esc(t.visning) + '</td><td class="svag">' + id + '</td><td>' + (kor ? 'Körs' : '<span class="varning">Stoppad</span>') + '</td><td>' +
        '<select data-andra="tjanst.starttyp" data-id="' + id + '">' +
        ['Automatic', 'Manual', 'Disabled'].map(function (s) { return '<option' + (t.start === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') +
        '</select></td><td class="hoger">' +
        (kor ? knapp('Stoppa', 'tjanst.stopp', id, 'liten') + knapp('Starta om', 'tjanst.startaOm', id, 'liten') : knapp('Starta', 'tjanst.start', id, 'liten')) + '</td></tr>';
    });
    return h + '</tbody></table>';
  });

  // ---------- Enhetshanteraren ----------
  verktyg('enheter', '🧩', 'Device Manager · devmgmt.msc', function (spel, ui) {
    var pc = spel.pc;
    var h = '<div class="tvadelat"><div class="lista">';
    pc.enheter.forEach(function (e) {
      var ikon = e.status === 'fel' ? '⚠️' : e.status === 'inaktiverad' ? '⬇️' : '▪️';
      h += '<button type="button" class="listrad' + (ui.enhet === e.id ? ' vald' : '') + '" data-ui="enhet=' + e.id + '">' +
        '<span class="svag">' + esc(e.klass) + '</span><span>' + ikon + ' ' + esc(e.namn) + '</span></button>';
    });
    h += '</div><div class="detalj">';
    var e = pc.enheter.filter(function (x) { return x.id === ui.enhet; })[0];
    if (!e) h += '<p class="svag">Välj en enhet i listan för att se dess egenskaper.</p>';
    else {
      var status = e.status === 'ok' ? 'This device is working properly.'
        : e.status === 'inaktiverad' ? 'This device is disabled. (Code 22)'
        : 'This device cannot start. (Code ' + (e.felkod || 10) + ')';
      h += '<h4>' + esc(e.namn) + '</h4>' +
        '<p class="' + (e.status === 'ok' ? '' : 'varning') + '">Device status: ' + status + '</p>' +
        '<dl class="fakta"><dt>Drivrutinsversion</dt><dd>' + esc(e.drivrutin.version) + '</dd><dt>Drivrutinsdatum</dt><dd>' + esc(e.drivrutin.datum) + '</dd></dl>' +
        '<div class="knapprad">' + knapp('Uppdatera drivrutin', 'enhet.uppdateraDrivrutin', e.id) +
        '<button type="button" class="knapp" data-gor="enhet.aterstallDrivrutin" data-arg="' + esc(JSON.stringify(e.id)) + '"' + (e.tidigare ? '' : ' disabled') + '>Återställ drivrutin (Roll Back)</button>' +
        (e.status === 'inaktiverad' ? knapp('Aktivera enhet', 'enhet.aktivera', e.id) : knapp('Inaktivera enhet', 'enhet.inaktivera', e.id)) + '</div>';
    }
    return h + '</div></div>';
  });

  // ---------- Nätverk ----------
  verktyg('natverk', '🌐', 'Network Connections · ncpa.cpl', function (spel) {
    var pc = spel.pc; var nic = pc.nic; var k = SIM.natKonfig(pc);
    var statusText = { inaktiverad: 'Inaktiverad', frankopplad: 'Nätverkskabeln är inte ansluten', ingenIp: 'Ingen IP-adress',
      apipa: 'Oidentifierat nätverk (ingen internetåtkomst)', ok: 'Ansluten', av: 'Av' }[k.tillstand];
    if (pc.wifi && k.tillstand === 'frankopplad') statusText = pc.wifi.flygplanslage ? 'Flygplansläge' : 'Inte ansluten';
    var h = '<div class="kort"><h4>' + esc(nic.namn) + '</h4><p>' + esc(nic.beskrivning) + '<br>Status: <b class="' + (k.tillstand === 'ok' ? '' : 'varning') + '">' + statusText + '</b></p>' +
      (nic.aktiverad ? knapp('Inaktivera', 'nat.adapterAv') : knapp('Aktivera', 'nat.adapterPa')) + '</div>';
    if (pc.wifi) h += ritaWifi(spel);

    h += '<div class="kort" data-form="ipv4"><h4>Internet Protocol Version 4 (TCP/IPv4)</h4>' +
      '<label class="val"><input type="radio" name="ipval" data-falt="dhcp" value="1"' + (nic.dhcp ? ' checked' : '') + '> Erhåll en IP-adress automatiskt (DHCP)</label>' +
      '<label class="val"><input type="radio" name="ipval" data-falt="dhcp" value="0"' + (nic.dhcp ? '' : ' checked') + '> Använd följande IP-adress:</label>' +
      '<div class="faltrad"><label>IP-adress <input type="text" data-falt="ip" value="' + esc(nic.statisk.ip) + '" placeholder="192.168.10.150"></label>' +
      '<label>Nätmask <input type="text" data-falt="mask" value="' + esc(nic.statisk.mask) + '" placeholder="255.255.255.0"></label>' +
      '<label>Standard-gateway <input type="text" data-falt="gateway" value="' + esc(nic.statisk.gateway) + '" placeholder="192.168.10.1"></label></div>' +
      '<label class="val"><input type="radio" name="dnsval" data-falt="dnsAuto" value="1"' + (nic.dnsAuto && nic.dhcp ? ' checked' : '') + '> Erhåll adress till DNS-servern automatiskt</label>' +
      '<label class="val"><input type="radio" name="dnsval" data-falt="dnsAuto" value="0"' + (nic.dnsAuto && nic.dhcp ? '' : ' checked') + '> Använd följande DNS-serveradresser:</label>' +
      '<div class="faltrad"><label>Önskad DNS-server <input type="text" data-falt="dns1" value="' + esc(nic.statisk.dns[0] || '') + '" placeholder="192.168.10.1"></label>' +
      '<label>Alternativ DNS-server <input type="text" data-falt="dns2" value="' + esc(nic.statisk.dns[1] || '') + '"></label></div>' +
      '<button type="button" class="knapp primar" data-gor="nat.sparaIpv4" data-formular="ipv4">Spara</button></div>';

    h += '<div class="kort" data-form="proxy"><h4>Proxy</h4>' +
      '<label class="val"><input type="checkbox" data-falt="aktiv"' + (pc.proxy.aktiv ? ' checked' : '') + '> Använd en proxyserver</label>' +
      '<div class="faltrad"><label>Adress <input type="text" data-falt="adress" value="' + esc(pc.proxy.adress) + '"></label>' +
      '<label>Port <input type="text" data-falt="port" value="' + esc(pc.proxy.port) + '"></label></div>' +
      '<button type="button" class="knapp primar" data-gor="nat.sparaProxy" data-formular="proxy">Spara</button></div>';
    return h;
  });

  // Wi-Fi-delen av nätverksfönstret (bara på laptops).
  function ritaWifi(spel) {
    var w = spel.pc.wifi; var v = spel.varld;
    var h = '<div class="kort"><h4>📶 Wi-Fi</h4>' +
      '<p>Flygplansläge: <b class="' + (w.flygplanslage ? 'varning' : '') + '">' + (w.flygplanslage ? 'PÅ' : 'av') + '</b> ' +
      knapp(w.flygplanslage ? 'Stäng av flygplansläge' : 'Slå på flygplansläge', 'wifi.flygplanslage', !w.flygplanslage, 'liten') + '</p>';
    if (!w.flygplanslage && w.pa) {
      h += '<table class="tabell"><thead><tr><th>Nät i närheten</th><th>Säkerhet</th><th>Status</th><th></th></tr></thead><tbody>';
      [['Oresund', 'WPA3-Personal'], [v.router.gast.ssid, 'WPA2-Personal (gästnät)'], ['Grannen-5G-88A1', 'WPA2-Personal']].forEach(function (n) {
        var ansl = w.ansluten === n[0];
        h += '<tr><td>' + esc(n[0]) + '</td><td class="svag">' + esc(n[1]) + '</td><td>' + (ansl ? '<b>Ansluten</b>' : '') + '</td><td class="hoger">' +
          (ansl ? knapp('Koppla från', 'wifi.koppla', undefined, 'liten') : n[0] === 'Grannen-5G-88A1' ? '<span class="svag liten">grannens nät</span>' : knapp('Anslut', 'wifi.anslut', n[0], 'liten')) + '</td></tr>';
      });
      h += '</tbody></table>';
    }
    h += '<h4>Sparade nät (profiler)</h4>';
    var prof = Object.keys(w.profiler);
    if (!prof.length) h += '<p class="svag">Inga sparade nät.</p>';
    else {
      h += '<table class="tabell"><tbody>';
      prof.forEach(function (n) {
        var p = w.profiler[n];
        h += '<tr><td>' + esc(n) + '</td><td>' + (p.autoAnslut ? 'Ansluter automatiskt' : '<span class="svag">Ansluter inte automatiskt</span>') + '</td><td class="hoger">' +
          knapp(p.autoAnslut ? 'Stäng av "Anslut automatiskt"' : 'Slå på "Anslut automatiskt"', 'wifi.autoAnslut', n, 'liten') + knapp('Glöm', 'wifi.glom', n, 'liten') + '</td></tr>';
      });
      h += '</tbody></table>';
    }
    return h + '</div>';
  }

  // ---------- Lagring ----------
  verktyg('lagring', '💽', 'Disk Cleanup · cleanmgr', function (spel) {
    var pc = spel.pc; var d = pc.disk; var ledig = SIM.diskLedig(pc);
    var procent = Math.min(100, Math.round((d.totalGB - ledig) / d.totalGB * 100));
    var h = '<div class="kort"><h4>Windows (C:)</h4>' +
      '<div class="stapel"><div class="fyllt' + (procent > 90 ? ' full' : '') + '" style="width:' + procent + '%"></div></div>' +
      '<p><b>' + tal(ledig) + ' GB ledigt</b> av ' + d.totalGB + ' GB</p>' +
      '<p class="svag">Disk: ' + esc(pc.hardvara.disk.modell) + '</p></div>';
    h += '<div class="kort" data-form="rensa"><h4>Diskrensning</h4><p class="svag">Kryssa i det som ska tas bort. Inget av det här är användarens egna filer.</p>' +
      '<label class="val"><input type="checkbox" data-falt="temp"> Tillfälliga filer <b>' + tal(d.tempGB) + ' GB</b></label>' +
      '<label class="val"><input type="checkbox" data-falt="papperskorg"> Papperskorgen <b>' + tal(d.papperskorgGB) + ' GB</b></label>' +
      '<label class="val"><input type="checkbox" data-falt="uppdatering"> Rensning av Windows Update <b>' + tal(d.uppdateringGB) + ' GB</b></label>' +
      '<button type="button" class="knapp primar" data-gor="disk.rensa" data-formular="rensa">Kör Diskrensning</button></div>';
    h += '<div class="kort"><h4>Säkerhetskopia</h4><p>Kopierar användarens dokument till servern (\\\\FIL01\\Backup\\' + esc(pc.anvandare) + ').<br>Status: ' +
      (pc.backup.gjord ? '<b>Säkerhetskopia finns</b>' : '<span class="svag">Ingen säkerhetskopia gjord</span>') + '</p>' + knapp('Säkerhetskopiera nu', 'backup.kor') + '</div>';
    return h;
  });

  // ---------- Skrivare ----------
  verktyg('skrivare', '🖨️', 'Printers & scanners · control printers', function (spel) {
    var pc = spel.pc; var s = pc.skrivare[0];
    var h = '<div class="kort"><h4>' + esc(s.namn) + ' <span class="svag">(standardskrivare)</span></h4>' +
      '<p>Port: ' + esc(s.port) + ' · Tjänsten Print Spooler: <b class="' + (pc.tjanster.Spooler.status === 'Running' ? '' : 'varning') + '">' +
      (pc.tjanster.Spooler.status === 'Running' ? 'körs' : 'stoppad') + '</b></p>' +
      '<div class="knapprad">' + knapp('Skriv ut testsida', 'skrivare.testsida') + knapp('Töm spoolmappen', 'skrivare.rensaSpool') + '</div>' +
      '<div class="knapprad" data-form="drivrutin"><label>Drivrutin: <select data-falt="d">' +
      SIM.SKRIVARDRIVRUTINER.map(function (d) { return '<option' + (s.drivrutin === d ? ' selected' : '') + '>' + esc(d) + '</option>'; }).join('') +
      '</select></label> <button type="button" class="knapp liten" data-gor="skrivare.drivrutin" data-formular="drivrutin" data-falt-arg="d">Byt drivrutin</button></div></div>';
    h += '<div class="kort"><h4>Utskriftskö</h4>';
    if (!pc.utskriftsko.length) h += '<p class="svag">Kön är tom.</p>';
    else {
      h += '<table class="tabell"><thead><tr><th>Dokument</th><th>Status</th><th>Ägare</th><th></th></tr></thead><tbody>';
      pc.utskriftsko.forEach(function (j) {
        h += '<tr><td>' + esc(j.dokument) + '</td><td class="' + (/Error/.test(j.status) ? 'varning' : '') + '">' + esc(j.status) + '</td><td>' + esc(j.agare) + '</td><td class="hoger">' + knapp('Avbryt', 'skrivare.avbryt', j.id, 'liten') + '</td></tr>';
      });
      h += '</tbody></table>';
    }
    return h + '</div>';
  });

  // ---------- Datum och tid ----------
  verktyg('tid', '🕒', 'Date and Time · timedate.cpl', function (spel) {
    var d = SIM.pcTid(spel.varld, spel.pc);
    function tva(n) { return (n < 10 ? '0' : '') + n; }
    return '<div class="kort"><h4>Datorns klocka</h4><p class="storklocka">' + d.getFullYear() + '-' + tva(d.getMonth() + 1) + '-' + tva(d.getDate()) +
      ' &nbsp; ' + tva(d.getHours()) + ':' + tva(d.getMinutes()) + '</p>' +
      '<p class="svag">Tidsserver: time.windows.com · Tjänsten Windows Time: ' + (spel.pc.tjanster.W32Time.status === 'Running' ? 'körs' : 'stoppad') + '</p>' +
      '<div class="knapprad">' + knapp('Synkronisera nu', 'tid.synka', undefined, 'primar') + knapp('Ställ in för hand', 'tid.stall') + '</div></div>';
  });

  // ---------- Windows-säkerhet ----------
  verktyg('sakerhet', '🛡️', 'Windows Security', function (spel) {
    var sak = spel.pc.sakerhet;
    var h = '<div class="kort"><h4>Skydd mot virus och hot</h4>' +
      '<p>Virusdefinitioner: ' + (sak.definitionerAktuella ? '<b>uppdaterade</b>' : '<b class="varning">214 dagar gamla</b>') +
      '<br>Senaste sökning: ' + esc(sak.senasteSokning) + '</p>' +
      '<div class="knapprad">' + knapp('Uppdatera definitioner', 'sakerhet.uppdatera') + knapp('Snabbsökning', 'sakerhet.snabbsok') + knapp('Fullständig sökning', 'sakerhet.fullsok', undefined, 'primar') + '</div>' +
      '<p>Schemalagd sökning: ' + (sak.schemalagd ? '<b>varje vecka</b>' : '<b class="varning">ingen</b>') + '</p>' + knapp('Schemalägg sökning varje vecka', 'sakerhet.schemalagg') +
      (sak.karantan.length ? '<p>I karantän: ' + sak.karantan.map(esc).join(', ') + '</p>' : '') + '</div>';
    h += '<div class="kort"><h4>Systemåterställning (System Restore)</h4>' +
      '<p>Status: ' + (sak.systematerstallning ? '<b>på</b>' : '<b class="varning">av</b>') + '</p>' +
      '<p class="svag">Återställningspunkter:</p><ul class="punktlista">' +
      (sak.aterstallningspunkter.length ? sak.aterstallningspunkter.map(function (p) { return '<li>' + esc(p.namn) + '</li>'; }).join('') : '<li class="svag">(inga)</li>') + '</ul>' +
      '<div class="knapprad">' + (sak.systematerstallning ? knapp('Stäng av (tar bort alla punkter)', 'sakerhet.aterstallningAv') : knapp('Slå på', 'sakerhet.aterstallningPa')) +
      knapp('Skapa återställningspunkt', 'sakerhet.skapaPunkt') + '</div></div>';
    return h;
  });

  // ---------- Lokala användare ----------
  verktyg('anvandare', '👤', 'Local Users and Groups · lusrmgr.msc', function (spel) {
    var pc = spel.pc;
    var h = '<table class="tabell"><thead><tr><th>Konto</th><th>Fullständigt namn</th><th>Grupp</th><th>Status</th><th></th></tr></thead><tbody>';
    Object.keys(pc.konton).forEach(function (n) {
      var k = pc.konton[n];
      h += '<tr><td>' + esc(n) + '</td><td>' + esc(k.fulltNamn) + '</td><td>' + (k.admin ? 'Administrators' : 'Users') + '</td><td>' +
        (k.last ? '<b class="varning">Kontot är utelåst</b>' : k.aktiv ? 'Aktivt' : '<span class="svag">Inaktiverat</span>') + '</td><td class="hoger">' +
        (k.last ? knapp('Lås upp kontot', 'konto.lasUpp', n, 'liten') : '') + '</td></tr>';
    });
    return h + '</tbody></table>';
  });

  // ---------- Loggboken ----------
  verktyg('logg', '📒', 'Event Viewer · eventvwr', function (spel) {
    var h = '<table class="tabell"><thead><tr><th>Nivå</th><th>Källa</th><th>ID</th><th>Beskrivning</th></tr></thead><tbody>';
    spel.pc.handelser.forEach(function (e) {
      var allvar = e.niva === 'Error' || e.niva === 'Critical' || e.niva === 'Warning';
      h += '<tr><td class="' + (allvar ? 'varning' : 'svag') + '">' + esc(e.niva) + '</td><td>' + esc(e.kalla) + '</td><td>' + e.id + '</td><td class="mono">' + esc(e.text) + '</td></tr>';
    });
    return h + '</tbody></table>';
  });

  // ---------- Anteckningar ----------
  verktyg('anteckningar', '📝', 'Notepad · notepad', function (spel, ui) {
    var sokvag = ui.fil || SIM.HOSTS_SOKVAG;
    var fil = spel.pc.filer[sokvag];
    return '<div class="kort" data-form="fil"><h4 class="mono">' + esc(sokvag) + '</h4>' +
      '<input type="hidden" data-falt="sokvag" value="' + esc(sokvag) + '">' +
      '<textarea class="editor" data-falt="text" spellcheck="false" rows="16">' + esc(fil && fil.text !== undefined ? fil.text : '') + '</textarea>' +
      '<div class="knapprad"><button type="button" class="knapp primar" data-gor="fil.spara" data-formular="fil">Spara</button></div>' +
      '<p class="svag">Rader som börjar med # är kommentarer och gör ingenting. En rad som "1.2.3.4 namn" betyder: använd adressen 1.2.3.4 för det namnet.</p></div>';
  });

  // ---------- Bildskärm (Win+P) ----------
  verktyg('bildskarm', '🖥️', 'Display · Win+P', function (spel) {
    var b = spel.pc.bildskarm;
    var h = '<div class="kort"><h4>Bildskärmar som hittats</h4><p>' + (b.projektor ? '1. Datorns skärm &nbsp; 2. Projektor (HDMI)' : '1. Datorns skärm') + '</p>' +
      '<p>Läge just nu: <b>' + esc(SIM.SKARMLAGEN[b.lage]) + '</b></p><div class="knapprad">';
    Object.keys(SIM.SKARMLAGEN).forEach(function (l) { h += knapp(SIM.SKARMLAGEN[l], 'skarm.lage', l, b.lage === l ? 'primar' : ''); });
    return h + '</div><p class="svag">Samma meny får du med tangenterna Windows + P.</p></div>';
  });

  // ---------- Språk och tangentbord ----------
  verktyg('sprak', '⌨️', 'Language & region · intl.cpl', function (spel) {
    var t = spel.pc.tangentbord;
    var namn = { 'sv-SE': 'Svenska (Sverige)', 'en-US': 'English (United States)' };
    var h = '<div class="kort"><h4>Tangentbordslayouter</h4><table class="tabell"><tbody>';
    t.layouter.forEach(function (l) {
      h += '<tr><td>' + esc(namn[l] || l) + '</td><td>' + (t.aktiv === l ? '<b>Används nu</b>' : '') + '</td><td class="hoger">' +
        (t.aktiv === l ? '' : knapp('Använd', 'tangent.aktiv', l, 'liten')) + (t.layouter.length > 1 ? knapp('Ta bort', 'tangent.taBort', l, 'liten') : '') + '</td></tr>';
    });
    return h + '</tbody></table><p class="svag">Finns det flera layouter byter Alt+Shift (eller Windows+Mellanslag) mellan dem.</p></div>';
  });

  // ---------- Sekretess ----------
  verktyg('sekretess', '🔒', 'Privacy & security · ms-settings:privacy', function (spel) {
    var i = spel.pc.integritet;
    return '<div class="kort"><h4>Appbehörigheter</h4><table class="tabell"><tbody>' +
      '<tr><td>🎙 Mikrofon<br><span class="svag liten">Låt appar komma åt mikrofonen</span></td><td>' + (i.mikrofon ? 'På' : '<b class="varning">Av</b>') + '</td><td class="hoger">' +
      knapp(i.mikrofon ? 'Stäng av' : 'Slå på', 'integritet.mikrofon', !i.mikrofon, 'liten') + '</td></tr>' +
      '<tr><td>📷 Kamera<br><span class="svag liten">Låt appar komma åt kameran</span></td><td>' + (i.kamera ? 'På' : '<b class="varning">Av</b>') + '</td><td></td></tr>' +
      '</tbody></table></div>';
  });

  // ============================================================
  //  Fysisk kontroll: saker man tittar på och gör med händerna.
  // ============================================================
  SIM.ritaFysisk = function (spel) {
    var pc = spel.pc; var h = pc.hardvara;
    function titta(text, sak) { return '<button type="button" class="knapp titta" data-titta="' + sak + '">👁 ' + esc(text) + '</button>'; }
    function grupp(rubrik, ikon, innehall) { return '<div class="kort fysisk"><h4>' + ikon + ' ' + rubrik + '</h4><div class="knapprad">' + innehall + '</div></div>'; }
    var ut = '';
    // Skärmar som syns när Windows inte startar (BitLocker, omstartsloop, WinRE)
    if (pc.bitlocker.last) {
      ut += grupp('BitLocker-skärmen', '🔐', titta('Läs vad skärmen säger', 'pc.boot') + '<span class="avdelare"></span>' +
        knapp('Skriv in återställningsnyckeln' + (spel.varld.urklipp ? ' (ID ' + spel.varld.urklipp.id + ')' : ''), 'bitlocker.skrivNyckel', undefined, 'primar') +
        '<span class="svag liten">Nyckeln hittar du i fliken Admin, under BitLocker-nycklar.</span>');
    }
    if (pc.uppdatering.loop || pc.uppdatering.winre) {
      var re = pc.uppdatering.winre;
      ut += grupp('Startskärmen' + (re ? ' · återställningsmiljön (WinRE)' : ''), '🔁', titta('Titta på vad som händer vid start', 'pc.boot') + '<span class="avdelare"></span>' +
        (re ? knapp('Startup Repair', 'winre.startupRepair') + knapp('Uninstall Updates: senaste kvalitetsuppdateringen', 'winre.avinstallera') +
          knapp('System Restore', 'winre.systemAterstallning') + knapp('Reset this PC', 'winre.aterstallDatorn', undefined, 'fara') + knapp('Continue (starta Windows)', 'winre.lamna')
          : knapp('Starta i återställningsmiljön (WinRE)', 'winre.starta')));
    }
    if (pc.laptop) {
      ut += grupp('Laptopen (' + esc(pc.namn) + ')', '💻',
        titta('Lampor och ljud', 'pc.lampor') + titta('Wi-Fi-ikonen vid klockan', 'pc.wifi') + titta('Vad den visar vid start', 'pc.boot') +
        '<span class="avdelare"></span>' +
        knapp('Tryck på startknappen', 'dator.starta') + knapp('Stäng av', 'dator.stangAv') + knapp('Starta om', 'dator.startaOm') +
        knapp('Stäng av flygplansläge (Fn + F12)', 'wifi.flygplanslage', false) + knapp('Be användaren logga ut och in', 'dator.loggaUtIn'));
    }
    if (!pc.laptop) ut += grupp('Datorn (' + esc(pc.namn) + ')', '🖥️',
      titta('Lampor och ljud', 'pc.lampor') + titta('Strömkabeln', 'pc.stromkabel') + titta('Nätdelens brytare', 'pc.natdel') +
      titta('Grenuttaget', 'pc.grenuttag') + titta('Nätverkskabeln', 'pc.natkabel') +
      '<span class="avdelare"></span>' +
      knapp('Tryck på startknappen', 'dator.starta') + knapp('Stäng av datorn', 'dator.stangAv') + knapp('Starta om', 'dator.startaOm') +
      knapp('Sätt i strömkabeln', 'fysisk.stromkabelI') + knapp('Dra ur strömkabeln', 'fysisk.stromkabelUr') +
      knapp('Slå på nätdelens brytare', 'fysisk.brytarePa') + knapp('Slå på grenuttaget', 'fysisk.grenuttagPa') +
      knapp('Sätt i nätverkskabeln', 'fysisk.natkabelI') + knapp('Dra ur nätverkskabeln', 'fysisk.natkabelUr') +
      '<span class="avdelare"></span>' +
      titta('USB-portarna', 'pc.usb') + titta('Vad den visar vid start', 'pc.boot') + knapp('Ta ur USB-stickan', 'fysisk.taUrUsb') +
      knapp('Be användaren logga ut och in', 'dator.loggaUtIn'));
    ut += grupp('Skärmen och skrivbordet', '🖵',
      titta('Titta på skärmen', 'pc.skarm') + titta('Skrivbordet', 'pc.skrivbord') + titta('Språkfältet vid klockan', 'pc.sprakfalt') +
      (pc.bildskarm.projektor ? titta('Projektorn', 'pc.projektor') : '') + '<span class="avdelare"></span>' +
      knapp('Tryck fast skärmkabeln', 'fysisk.skarmkabelI') + knapp('Slå på skärmen', 'fysisk.skarmPa'));
    ut += grupp('Användaren', '🧑',
      titta('Användarens mobil', 'mobil') + titta('Headsetet', 'pc.headset') + '<span class="avdelare"></span>' +
      knapp('Låt användaren skriva in nya lösenordet i mobilens mejlapp', 'mobil.uppdateraLosen'));
    if (!pc.laptop) ut += grupp('Inuti datorn ' + (h.chassiOppet ? '<span class="etikett">chassit är öppet</span>' : '') + (h.esd ? ' <span class="etikett gron">ESD-armband på</span>' : ''), '🔧',
      titta('Titta inuti', 'pc.inuti') + '<span class="avdelare"></span>' +
      knapp('Ta på ESD-armband', 'fysisk.esdPa') + knapp('Öppna chassit', 'fysisk.oppnaChassi') +
      knapp('Sätt om minneskorten (RAM)', 'fysisk.ramSattOm') + knapp('Blås rent med tryckluft', 'fysisk.blasRent') +
      knapp('Byt moderkortets batteri', 'fysisk.bytCmos') + knapp('Byt hårddisk', 'fysisk.bytDisk') + knapp('Stäng chassit', 'fysisk.stangChassi'));
    ut += grupp('Skrivaren i korridoren', '🖨️',
      titta('Displayen', 'skrivare.display') + titta('Pappersfacket', 'skrivare.fack') + titta('Utkorgen', 'skrivare.utkorg') + titta('Nätverkskabeln', 'skrivare.kabel') +
      '<span class="avdelare"></span>' +
      knapp('Fyll på papper', 'skrivare.fyllPapper') + knapp('Öppna bakluckan och ta bort papper', 'skrivare.taBortStopp') + knapp('Starta om skrivaren', 'skrivare.startaOm'));
    ut += grupp('Routern i nätverksskåpet', '📡',
      titta('Lamporna', 'router.lampor') + '<span class="avdelare"></span>' + knapp('Starta om routern', 'router.startaOm'));
    return ut;
  };

  // ============================================================
  //  Webbläsaren: ritar sidan (eller felsidan) man kom till.
  // ============================================================
  var FELTEXT = {
    'ERR_INTERNET_DISCONNECTED': ['Ingen internetanslutning', 'Datorn är inte ansluten till något nätverk.'],
    'ERR_PROXY_CONNECTION_FAILED': ['Det går inte att ansluta till proxyservern', 'Något är fel med proxyservern, eller så är adressen felaktig.'],
    'DNS_PROBE_FINISHED_NXDOMAIN': ['Hmm ... det går inte att nå den här sidan', 'Kontrollera om adressen är rättstavad.'],
    'DNS_PROBE_FINISHED_BAD_CONFIG': ['Hmm ... det går inte att nå den här sidan', 'Serverns IP-adress kunde inte hittas.'],
    'DNS_PROBE_FINISHED_NO_INTERNET': ['Hmm ... det går inte att nå den här sidan', 'Serverns IP-adress kunde inte hittas.'],
    'ERR_CONNECTION_TIMED_OUT': ['Den här sidan kan inte nås', 'Det tog för lång tid för servern att svara.'],
    'ERR_ADDRESS_UNREACHABLE': ['Den här sidan kan inte nås', 'Adressen går inte att nå.'],
    'ERR_CONNECTION_REFUSED': ['Den här sidan kan inte nås', 'Servern nekade anslutningen.'],
    'ERR_INVALID_URL': ['Ogiltig adress', 'Adressen går inte att tolka.']
  };

  SIM.ritaSida = function (svar, spel) {
    var v = spel.varld;
    var h = '';
    if (!svar) {
      return '<div class="sida tom"><p>Skriv en adress i fältet ovanför och tryck Enter, eller välj ett bokmärke.</p></div>';
    }
    if (!svar.ok) {
      if (svar.kod === 'NET::ERR_CERT_DATE_INVALID') {
        h = '<div class="sida cert"><div class="felikon">⚠</div><h3>Anslutningen är inte privat</h3>' +
          '<p>Angripare kan försöka stjäla dina uppgifter från <b>' + esc(svar.vard) + '</b> (till exempel lösenord, meddelanden eller kreditkort).</p>' +
          '<p class="felkod">NET::ERR_CERT_DATE_INVALID</p></div>';
      } else {
        var t = FELTEXT[svar.kod] || ['Den här sidan kan inte nås', ''];
        h = '<div class="sida fel"><div class="felikon">🗋</div><h3>' + t[0] + '</h3><p><b>' + esc(svar.vard) + '</b>: ' + t[1] + '</p><p class="felkod">' + esc(svar.kod) + '</p></div>';
      }
    } else if (svar.sida === 'sokmotor') {
      h = '<div class="sida sok"><div class="soklogga">Sök<span>motorn</span></div><div class="sokruta">Sök på webben ...</div><p class="svag">Sidan laddades från ' + esc(svar.ip) + '</p></div>';
    } else if (svar.sida === 'bank') {
      h = '<div class="sida bank"><div class="bankhuvud">Öresundsbanken</div><h3>Logga in</h3>' +
        '<div class="formrad">Personnummer <span class="lada"></span></div><div class="formrad">Engångskod <span class="lada kort"></span></div>' +
        '<p class="svag">Vi ber aldrig om mer än en kod åt gången.</p></div>';
    } else if (svar.sida === 'bluff') {
      h = '<div class="sida bank bluff"><div class="bankhuvud">Öresundsbanken</div><h3>Säkerhetskontroll – logga in</h3>' +
        '<div class="formrad">Personnummer <span class="lada"></span></div>' +
        '<div class="formrad">Fyll i ALLA 10 engångskoder från din kodbricka <span class="lada"></span><span class="lada"></span><span class="lada"></span></div>' +
        '<p class="svag">Sidan laddades från ' + esc(svar.ip) + '</p></div>';
    } else if (svar.sida === 'intranat') {
      h = '<div class="sida intranat"><h3>Intranätet · Öresundskontoret AB</h3><ul><li><b>Nyhet:</b> Intranätet har flyttat till en ny, snabbare server.</li>' +
        '<li>Lunchrummet: kom ihåg att tömma diskmaskinen.</li><li>Lagret: inventering hela veckan.</li><li>Leveranser vecka 46 läggs in senast fredag.</li></ul></div>';
    } else if (svar.sida === 'router') {
      var r = v.router;
      h = '<div class="sida admin"><h3>Router · status</h3><dl class="fakta">' +
        '<dt>Internet (WAN)</dt><dd class="' + (r.wanUppe ? '' : 'varning') + '">' + (r.wanUppe ? 'Ansluten · ' + r.wanIp : 'Ingen förbindelse (no carrier)') + '</dd>' +
        '<dt>LAN-adress</dt><dd>' + r.ip + ' / 255.255.255.0</dd>' +
        '<dt>DHCP-server</dt><dd>' + (r.dhcp.aktiv ? 'På · delar ut 192.168.10.' + r.dhcp.start + ' till 192.168.10.' + r.dhcp.slut : 'Av') + '</dd></dl>' +
        '<h4>Anslutna enheter</h4><table class="tabell"><thead><tr><th>Namn</th><th>IP-adress</th><th>MAC-adress</th></tr></thead><tbody>' +
        SIM.lanEnheter(v).filter(function (x) { return x.svarar && x.enhet !== r; }).map(function (x) {
          return '<tr><td>' + esc(x.enhet.namn) + '</td><td>' + x.ip + '</td><td class="mono">' + esc(x.enhet.mac || x.enhet.nic.mac) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    } else if (svar.sida === 'skrivare') {
      var s = v.skrivare; var st = SIM.skrivarStatus(s);
      h = '<div class="sida admin"><h3>' + esc(s.modell) + '</h3><dl class="fakta">' +
        '<dt>Status</dt><dd class="' + (st.ok ? '' : 'varning') + '">' + esc(st.text) + '</dd>' +
        '<dt>Papper, fack 1</dt><dd>' + (s.papper > 0 ? 'ca ' + s.papper + ' ark' : 'Tomt') + '</dd>' +
        '<dt>Toner</dt><dd>' + Math.round(s.toner) + ' %</dd><dt>Utskrivna sidor i dag</dt><dd>' + s.utskrivet + '</dd></dl></div>';
    } else if (svar.sida === 'mejl') {
      h = SIM.ritaMejlsida ? SIM.ritaMejlsida(spel) : '<div class="sida"><h3>Outlook</h3></div>';
    } else if (svar.sida === 'nyheter') {
      h = '<div class="sida nyheter"><h3>Nyheder</h3><ul><li>Vejret: Regn og blæst i hele landet</li><li>Ny cykelbro åbner over havnen</li><li>Sådan undgår du svindel på nettet</li></ul></div>';
    } else if (svar.sida === 'comptia') {
      h = '<div class="sida"><h3>CompTIA A+</h3><p>The industry standard for launching IT careers. Core 1 (220-1201) and Core 2 (220-1202).</p></div>';
    } else {
      h = '<div class="sida"><h3>' + esc(svar.vard) + '</h3><p>Sidan laddades.</p></div>';
    }
    // Reklamfönster från skadeprogram läggs ovanpå allt.
    if (svar.popup) {
      h += '<div class="popup p1"><b>GRATTIS!</b><br>Du är dagens 1 000 000:e besökare. Klicka för att hämta din vinst!</div>' +
        '<div class="popup p2"><b>⚠ VARNING</b><br>Din dator är infekterad med 3 virus. Ring supporten NU.</div>';
    }
    return h;
  };

  SIM.BOKMARKEN = [
    { namn: 'Sökmotorn', url: 'https://www.google.com' },
    { namn: 'Intranätet', url: 'http://intranet.oresund.local' },
    { namn: 'Banken', url: 'https://www.oresundsbanken.example' },
    { namn: 'Nyheder', url: 'https://www.dr.dk' },
    { namn: 'Routern', url: 'http://192.168.10.1' },
    { namn: 'Skrivaren', url: 'http://192.168.10.50' },
    { namn: 'Webbmejlet', url: 'https://outlook.office365.com' }
  ];
})(window.SIM);
