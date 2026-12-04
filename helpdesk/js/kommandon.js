// ============================================================
//  kommandon.js  –  låtsasterminalen (Kommandotolken, cmd)
// ============================================================
//  Varje kommando är en funktion som får det man skrev och
//  svarar med rader av text. Texterna är på engelska och ser
//  ut som i riktiga Windows, eftersom A+-provet är på engelska.
//
//  Huvudfunktionen heter SIM.korKommando(session, rad).
//  En "session" är bara ett objekt som håller reda på vilken
//  dator vi sitter vid och vilken mapp vi står i:
//      { varld, pc, cwd }
//
//  Svaret från ett kommando är ett objekt:
//      ut       – raderna som ska skrivas ut
//      andrar   – true om kommandot ÄNDRADE något på datorn
//      langsam  – true om raderna ska komma en i taget (som ping)
//      oppna    – namnet på ett verktygsfönster som ska öppnas
//      rensa    – true om skärmen ska tömmas (cls)
// ============================================================

(function (SIM) {
  'use strict';

  // ---------- Små hjälpfunktioner för text ----------
  function fyllH(t, n) { t = String(t); while (t.length < n) t += ' '; return t; } // fyll ut till höger
  function fyllV(t, n) { t = String(t); while (t.length < n) t = ' ' + t; return t; } // fyll ut till vänster
  function tva(n) { return (n < 10 ? '0' : '') + n; }
  function datumText(d) { return d.getFullYear() + '-' + tva(d.getMonth() + 1) + '-' + tva(d.getDate()); }
  function tidText(d) { return tva(d.getHours()) + ':' + tva(d.getMinutes()); }
  function tusental(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }

  // Dela upp raden i ord. Text inom "citattecken" hålls ihop som ett ord.
  function delaUpp(rad) {
    var ord = [];
    var m;
    var re = /"([^"]*)"|(\S+)/g;
    while ((m = re.exec(rad)) !== null) ord.push(m[1] !== undefined ? m[1] : m[2]);
    return ord;
  }

  // Finns en viss flagga med? Exempel: harFlagga(args, '/all')
  function harFlagga(args, flagga) {
    return args.some(function (a) { return a.toLowerCase() === flagga; });
  }

  // ---------- Låtsasfilsystemet ----------

  // Byt ut %temp% och liknande mot riktiga sökvägar.
  function variabler(s, text) {
    var hem = 'C:\\Users\\' + s.pc.anvandare;
    return text
      .replace(/%temp%/ig, hem + '\\AppData\\Local\\Temp')
      .replace(/%userprofile%/ig, hem)
      .replace(/%systemroot%|%windir%/ig, 'C:\\Windows');
  }

  // Gör om det man skrev till en hel sökväg, t.ex. "Documents" -> "C:\Users\anna\Documents"
  function helSokvag(s, p) {
    p = variabler(s, p).replace(/\//g, '\\');
    var full;
    if (/^[a-z]:/i.test(p)) full = p;
    else if (p.indexOf('\\\\') === 0) return p.replace(/\\+$/, '');
    else if (p.charAt(0) === '\\') full = s.cwd.slice(0, 2) + p;
    else full = s.cwd.replace(/\\$/, '') + '\\' + p;
    var delar = full.split('\\');
    var ut = [];
    delar.forEach(function (d, i) {
      if (i === 0) { ut.push(d.toUpperCase()); return; }
      if (d === '' || d === '.') return;
      if (d === '..') { if (ut.length > 1) ut.pop(); return; }
      ut.push(d);
    });
    return ut.length === 1 ? ut[0] + '\\' : ut.join('\\');
  }

  function fastaMappar(pc) {
    var hem = 'C:\\Users\\' + pc.anvandare;
    return ['C:\\', 'C:\\Windows', 'C:\\Windows\\System32', 'C:\\Windows\\System32\\drivers',
      'C:\\Windows\\System32\\drivers\\etc', 'C:\\Windows\\System32\\spool', SIM.SPOOL_MAPP,
      'C:\\Users', hem, hem + '\\Documents', hem + '\\Desktop', hem + '\\AppData',
      hem + '\\AppData\\Local', hem + '\\AppData\\Local\\Temp'];
  }

  // Hitta en fil utan att bry sig om stora/små bokstäver (precis som Windows).
  function hittaFil(pc, sokvag) {
    var sok = sokvag.toLowerCase();
    var traff = null;
    Object.keys(pc.filer).forEach(function (f) { if (f.toLowerCase() === sok) traff = f; });
    return traff;
  }

  function finnsMapp(pc, sokvag) {
    var sok = sokvag.replace(/\\$/, '').toLowerCase();
    if (sok === 'c:') return 'C:\\';
    var traff = null;
    fastaMappar(pc).forEach(function (m) { if (m.toLowerCase() === sok) traff = m; });
    if (traff) return traff;
    Object.keys(pc.filer).forEach(function (f) {
      if (f.toLowerCase().indexOf(sok + '\\') === 0) traff = f.slice(0, sok.length);
    });
    return traff;
  }

  // Vad ligger direkt i en mapp? Ger { mappar: [...], filer: [...] }
  function innehall(pc, mapp) {
    var bas = mapp.replace(/\\$/, '').toLowerCase() + '\\';
    var mappar = {};
    var filer = [];
    function titta(sokvag, arFil) {
      if (sokvag.toLowerCase().indexOf(bas) !== 0) return;
      var rest = sokvag.slice(bas.length);
      if (!rest) return;
      var forsta = rest.split('\\')[0];
      if (rest.indexOf('\\') === -1 && arFil) filer.push(sokvag);
      else mappar[forsta] = true;
    }
    fastaMappar(pc).forEach(function (m) { titta(m, false); });
    Object.keys(pc.filer).forEach(function (f) { titta(f, true); });
    return { mappar: Object.keys(mappar).sort(), filer: filer.sort() };
  }

  function filStorlek(fil) {
    if (!fil) return 0;
    return fil.text !== undefined ? fil.text.length : (fil.storlek || 0);
  }

  // ---------- Nätverkshjälpare ----------

  // TTL = "Time To Live". Olika sorters apparater börjar på olika tal,
  // och varje router på vägen drar bort 1.
  function ttl(varld, ip, hopp) {
    if (/^127\./.test(ip)) return 128;
    var lan = SIM.lanEnheter(varld).filter(function (r) { return r.ip === ip; })[0];
    if (lan) return lan.enhet.typ === 'pc' || lan.enhet.typ === 'server' ? 128 : 64;
    return 120 - hopp.length;
  }

  // ============================================================
  //  Här börjar själva kommandona. K är en lista (ett objekt) där
  //  varje kommando har:
  //     kort  – en rad på svenska som förklarar kommandot
  //     visa  – hur man skriver det
  //     kor   – funktionen som gör jobbet
  // ============================================================
  var K = {};

  // Rubriken för nätverkskortet i ipconfig: "Ethernet adapter Ethernet:"
  // eller, på en laptop, "Wireless LAN adapter Wi-Fi:".
  function adapterRubrik(nic) {
    return (nic.typ === 'wifi' ? 'Wireless LAN adapter ' : 'Ethernet adapter ') + nic.namn + ':';
  }

  // ---------- ipconfig ----------
  K.ipconfig = {
    kort: 'Visar datorns IP-adress, nätmask, gateway och DNS. Det första man kör vid nätverksfel.',
    visa: ['ipconfig', 'ipconfig /all', 'ipconfig /release', 'ipconfig /renew', 'ipconfig /flushdns', 'ipconfig /displaydns'],
    kor: function (s, args) {
      var pc = s.pc; var nic = pc.nic; var ut = [];
      var k = SIM.natKonfig(pc);

      if (harFlagga(args, '/flushdns')) {
        pc.dnsCache = {};
        return { ut: ['', 'Windows IP Configuration', '', 'Successfully flushed the DNS Resolver Cache.'], andrar: true, loggtext: 'Tömde DNS-cachen (ipconfig /flushdns)' };
      }
      if (harFlagga(args, '/displaydns')) {
        ut.push('', 'Windows IP Configuration', '');
        var namn = Object.keys(pc.dnsCache);
        if (!namn.length) ut.push('Could not display the DNS Resolver Cache.');
        namn.forEach(function (n) {
          ut.push('    ' + n, '    ----------------------------------------',
            '    Record Name . . . . . : ' + n, '    Record Type . . . . . : 1',
            '    Time To Live  . . . . : 2713', '    Section . . . . . . . : Answer',
            '    A (Host) Record . . . : ' + pc.dnsCache[n], '');
        });
        return { ut: ut };
      }
      if (harFlagga(args, '/release')) {
        ut.push('', 'Windows IP Configuration', '');
        if (k.tillstand === 'frankopplad') { ut.push('No operation can be performed on ' + nic.namn + ' while it has its media disconnected.'); return { ut: ut }; }
        if (!nic.dhcp || k.tillstand === 'inaktiverad') { ut.push('The operation failed as no adapter is in the state permissible for', 'this operation.'); return { ut: ut }; }
        nic.lease = null; nic.slappt = true;
        ut.push(adapterRubrik(nic), '', '   Connection-specific DNS Suffix  . :', '   Default Gateway . . . . . . . . . :');
        return { ut: ut, andrar: true, loggtext: 'Släppte IP-adressen (ipconfig /release)' };
      }
      if (harFlagga(args, '/renew')) {
        ut.push('', 'Windows IP Configuration', '');
        if (k.tillstand === 'frankopplad') { ut.push('No operation can be performed on ' + nic.namn + ' while it has its media disconnected.'); return { ut: ut }; }
        if (!nic.dhcp || k.tillstand === 'inaktiverad') { ut.push('The operation failed as no adapter is in the state permissible for', 'this operation.'); return { ut: ut }; }
        var r = SIM.dhcpFornya(s.varld, pc);
        if (!r.ok) {
          if (r.orsak === 'tjanst') ut.push('An error occurred while renewing interface ' + nic.namn + ' : The DHCP Client service is not running.');
          else ut.push('An error occurred while renewing interface ' + nic.namn + ' : unable to contact your DHCP server. Request has timed out.');
          return { ut: ut, andrar: true, loggtext: 'Försökte förnya IP-adressen (ipconfig /renew), utan att lyckas' };
        }
        k = SIM.natKonfig(pc);
        ut.push(adapterRubrik(nic), '',
          '   Connection-specific DNS Suffix  . : ' + (nic.lease && nic.lease.gast ? '' : SIM.DOMAN),
          '   IPv4 Address. . . . . . . . . . . : ' + k.ip,
          '   Subnet Mask . . . . . . . . . . . : ' + k.mask,
          '   Default Gateway . . . . . . . . . : ' + k.gateway);
        return { ut: ut, andrar: true, loggtext: 'Förnyade IP-adressen (ipconfig /renew)' };
      }

      // Vanliga ipconfig och ipconfig /all
      var alla = harFlagga(args, '/all');
      ut.push('', 'Windows IP Configuration', '');
      if (alla) {
        ut.push('   Host Name . . . . . . . . . . . . : ' + pc.namn,
          '   Primary Dns Suffix  . . . . . . . : ',
          '   Node Type . . . . . . . . . . . . : Hybrid',
          '   IP Routing Enabled. . . . . . . . : No',
          '   WINS Proxy Enabled. . . . . . . . : No', '');
      }
      if (k.tillstand === 'inaktiverad') return { ut: ut }; // avstängda nätverkskort visas inte alls
      ut.push(adapterRubrik(nic), '');
      if (k.tillstand === 'frankopplad') {
        ut.push('   Media State . . . . . . . . . . . : Media disconnected',
          '   Connection-specific DNS Suffix  . :');
        if (alla) ut.push('   Description . . . . . . . . . . . : ' + nic.beskrivning,
          '   Physical Address. . . . . . . . . : ' + nic.mac,
          '   DHCP Enabled. . . . . . . . . . . : ' + (nic.dhcp ? 'Yes' : 'No'),
          '   Autoconfiguration Enabled . . . . : Yes');
        return { ut: ut };
      }
      var suffix = (nic.dhcp && nic.lease && !nic.lease.gast) ? SIM.DOMAN : '';
      ut.push('   Connection-specific DNS Suffix  . : ' + suffix);
      if (alla) ut.push('   Description . . . . . . . . . . . : ' + nic.beskrivning,
        '   Physical Address. . . . . . . . . : ' + nic.mac,
        '   DHCP Enabled. . . . . . . . . . . : ' + (nic.dhcp ? 'Yes' : 'No'),
        '   Autoconfiguration Enabled . . . . : Yes');
      var dubblett = SIM.ipKonflikt(s.varld, pc) ? '(Duplicate)' : (alla ? '(Preferred)' : '');
      if (k.tillstand === 'apipa') {
        ut.push('   Autoconfiguration IPv4 Address. . : ' + k.ip + (alla ? '(Preferred)' : ''),
          '   Subnet Mask . . . . . . . . . . . : ' + k.mask);
      } else if (k.tillstand === 'ok') {
        ut.push('   IPv4 Address. . . . . . . . . . . : ' + k.ip + dubblett,
          '   Subnet Mask . . . . . . . . . . . : ' + k.mask);
        if (alla && nic.dhcp && nic.lease) {
          var fick = new Date(nic.lease.erhallen + pc.klockfelMs);
          var slut = new Date(nic.lease.erhallen + pc.klockfelMs + 86400000);
          ut.push('   Lease Obtained. . . . . . . . . . : ' + datumText(fick) + ' ' + tidText(fick),
            '   Lease Expires . . . . . . . . . . : ' + datumText(slut) + ' ' + tidText(slut));
        }
      }
      ut.push('   Default Gateway . . . . . . . . . : ' + k.gateway);
      if (alla) {
        if (nic.dhcp && nic.lease) ut.push('   DHCP Server . . . . . . . . . . . : ' + nic.lease.server);
        k.dns.forEach(function (d, i) {
          ut.push(i === 0 ? '   DNS Servers . . . . . . . . . . . : ' + d : '                                       ' + d);
        });
        ut.push('   NetBIOS over Tcpip. . . . . . . . : Enabled');
      }
      return { ut: ut };
    }
  };

  // ---------- ping ----------
  K.ping = {
    kort: 'Skickar små testpaket till en adress eller ett namn och visar om det kommer svar.',
    visa: ['ping 192.168.10.1', 'ping www.google.com', 'ping -n 10 8.8.8.8', 'ping 127.0.0.1   (testar datorn själv)'],
    kor: function (s, args) {
      var antal = 4; var mal = null;
      for (var i = 0; i < args.length; i++) {
        var a = args[i].toLowerCase();
        if (a === '-n' || a === '/n') { antal = Math.max(1, Math.min(20, parseInt(args[++i], 10) || 4)); }
        else if (a === '-t' || a === '/t') antal = 8;
        else if (a === '-4' || a === '/4') { /* IPv4 är redan standard här */ }
        else mal = args[i];
      }
      if (!mal) return { ut: ['', 'Usage: ping [-n count] [-t] target_name'] };
      var r = SIM.slaUpp(s.varld, s.pc, mal);
      if (r.fel) return { ut: ['Ping request could not find host ' + mal + '. Please check the name and try again.'] };
      var ip = r.ip;
      var ut = [''];
      var visat = SIM.giltigIp(mal) ? mal : (r.namn || mal) + ' [' + ip + ']';
      ut.push('Pinging ' + visat + ' with 32 bytes of data:');
      var tider = []; var mottagna = 0;
      for (var j = 0; j < antal; j++) {
        var n = SIM.kanNa(s.varld, s.pc, ip);
        if (n.typ === 'allmantFel') ut.push('PING: transmit failed. General failure. ');
        else if (n.typ === 'vardOnabar') { ut.push('Reply from ' + n.fran + ': Destination host unreachable.'); mottagna++; }
        else if (n.typ === 'natOnabart') { ut.push('Reply from ' + n.fran + ': Destination net unreachable.'); mottagna++; }
        else if (n.typ === 'timeout' || s.varld.slump() < n.forlust) ut.push('Request timed out.');
        else {
          var ms = n.lokal ? 0 : Math.round(n.ms + s.varld.slump() * Math.max(0.9, n.ms * 0.25) + n.extraMs * (0.5 + s.varld.slump()));
          tider.push(ms); mottagna++;
          ut.push('Reply from ' + ip + ': bytes=32 time' + (ms < 1 ? '<1ms' : '=' + ms + 'ms') + ' TTL=' + ttl(s.varld, ip, n.hopp));
        }
      }
      var forlorade = antal - mottagna;
      ut.push('', 'Ping statistics for ' + ip + ':',
        '    Packets: Sent = ' + antal + ', Received = ' + mottagna + ', Lost = ' + forlorade +
        ' (' + Math.round(forlorade / antal * 100) + '% loss),');
      if (tider.length) {
        var summa = 0; tider.forEach(function (t) { summa += t; });
        ut.push('Approximate round trip times in milli-seconds:',
          '    Minimum = ' + Math.min.apply(null, tider) + 'ms, Maximum = ' + Math.max.apply(null, tider) +
          'ms, Average = ' + Math.round(summa / tider.length) + 'ms');
      }
      return { ut: ut, langsam: true };
    }
  };

  // ---------- tracert ----------
  K.tracert = {
    kort: 'Visar vägen till en adress, router för router. Bra för att se VAR det tar stopp.',
    visa: ['tracert 8.8.8.8', 'tracert www.google.com'],
    kor: function (s, args) {
      var mal = args.filter(function (a) { return a.charAt(0) !== '-' && a.charAt(0) !== '/'; })[0];
      if (!mal) return { ut: ['', 'Usage: tracert target_name'] };
      var r = SIM.slaUpp(s.varld, s.pc, mal);
      if (r.fel) return { ut: ['Unable to resolve target system name ' + mal + '.'] };
      var ip = r.ip;
      var ut = ['', 'Tracing route to ' + (SIM.giltigIp(mal) ? ip : (r.namn || mal) + ' [' + ip + ']'), 'over a maximum of 30 hops:', ''];
      var n = SIM.kanNa(s.varld, s.pc, ip);
      function rad(nr, ms, adress) {
        var t = function () {
          var v = Math.round(ms + s.varld.slump() * 2 + n.extraMs * (0.5 + s.varld.slump()));
          return v < 1 ? '   <1 ms' : fyllV(v, 5) + ' ms';
        };
        return fyllV(nr, 3) + ' ' + t() + ' ' + t() + ' ' + t() + '  ' + adress;
      }
      if (n.typ === 'allmantFel') { ut.push('  1  Transmit error: code 1231.', '', 'Trace complete.'); return { ut: ut, langsam: true }; }
      if (n.typ === 'vardOnabar') { ut.push('  1  ' + s.pc.namn + ' [' + n.fran + ']  reports: Destination host unreachable.', '', 'Trace complete.'); return { ut: ut, langsam: true }; }
      var hopp = n.hopp.slice();
      var stegMs = [1, 4, 7, 10, 13];
      hopp.forEach(function (h, i) {
        var sista = i === hopp.length - 1 && n.ok;
        ut.push(rad(i + 1, sista ? n.ms : (i === 0 ? 0 : stegMs[Math.min(i, 4)]), h));
      });
      if (n.typ === 'natOnabart') ut.push(fyllV(hopp.length + 1, 3) + '  ' + n.fran + '  reports: Destination net unreachable.');
      if (n.typ === 'timeout') {
        for (var i = 0; i < 3; i++) ut.push(fyllV(hopp.length + 1 + i, 3) + '     *        *        *     Request timed out.');
        ut.push('  (avbrutet efter tre tysta hopp, på riktigt fortsätter tracert till 30)');
      }
      ut.push('', 'Trace complete.');
      return { ut: ut, langsam: true };
    }
  };
  K.pathping = { kort: 'Som tracert, men mäter också paketförlust på varje hopp.', visa: ['pathping 8.8.8.8'], kor: function (s, args) { return K.tracert.kor(s, args); } };

  // ---------- nslookup ----------
  K.nslookup = {
    kort: 'Frågar DNS-servern direkt vad ett namn har för IP-adress. Hoppar över hosts-filen och DNS-cachen.',
    visa: ['nslookup www.google.com', 'nslookup www.google.com 8.8.8.8   (fråga en annan DNS-server)'],
    kor: function (s, args) {
      if (!args.length) return { ut: ['Usage: nslookup name [server]'] };
      var namn = args[0]; var server = args[1] || null;
      if (server && !SIM.giltigIp(server)) {
        var sr = SIM.slaUpp(s.varld, s.pc, server);
        if (sr.fel) return { ut: ['*** Can\'t find server address for \'' + server + '\': Non-existent domain'] };
        server = sr.ip;
      }
      var r = SIM.dnsFraga(s.varld, s.pc, namn, server);
      if (r.status === 'ingenServer') return { ut: ['*** Default servers are not available', 'Server:  UnKnown', 'Address:  127.0.0.1', '', '*** UnKnown can\'t find ' + namn + ': No response from server'] };
      if (r.status === 'timeout') {
        return { ut: ['DNS request timed out.', '    timeout was 2 seconds.', 'Server:  UnKnown', 'Address:  ' + r.server, '',
          'DNS request timed out.', '    timeout was 2 seconds.', 'DNS request timed out.', '    timeout was 2 seconds.',
          '*** Request to UnKnown timed-out'], langsam: true };
      }
      var sn = SIM.dnsServerNamn(s.varld, r.server);
      var ut = ['Server:  ' + sn, 'Address:  ' + r.server, ''];
      if (r.status === 'nxdomain') { ut.push('*** ' + sn + ' can\'t find ' + namn + ': Non-existent domain'); return { ut: ut }; }
      if (r.status === 'serverfel') { ut.push('*** ' + sn + ' can\'t find ' + namn + ': Server failed'); return { ut: ut }; }
      if (!r.lokal) ut.push('Non-authoritative answer:');
      ut.push('Name:    ' + r.namn, 'Address:  ' + r.ip, '');
      return { ut: ut };
    }
  };

  // ---------- Små informationskommandon ----------
  K.hostname = { kort: 'Visar datorns namn.', visa: ['hostname'], kor: function (s) { return { ut: [s.pc.namn] }; } };
  K.whoami = {
    kort: 'Visar vilket konto du är inloggad med. /groups visar användarens grupper.', visa: ['whoami', 'whoami /groups'],
    kor: function (s, args) {
      if (!harFlagga(args, '/groups')) return { ut: [s.pc.namn.toLowerCase() + '\\support'] };
      // Grupperna i användarens inloggning (token), alltså det Windows läste in vid inloggningen.
      var ut = ['', 'GROUP INFORMATION för användarens inloggning: ORESUND\\' + s.pc.anvandare, '-----------------', '',
        'Group Name                          Type             Attributes',
        '=================================== ================ ==================================================='];
      (s.pc.token || []).forEach(function (g) { ut.push(fyllH('ORESUND\\' + g, 36) + 'Group            Mandatory group, Enabled by default, Enabled group'); });
      ut.push('', '(Grupperna läses in när användaren loggar in. En grupp som lagts till efteråt syns här först efter ny inloggning.)');
      return { ut: ut, tagg: 'whoami groups' };
    }
  };
  K.ver = { kort: 'Visar Windows-versionen.', visa: ['ver'], kor: function (s) { return { ut: ['', 'Microsoft Windows [Version 10.0.' + s.pc.os.bygge + ']'] }; } };
  K.winver = { kort: 'Visar Windows-versionen (öppnar en ruta i riktiga Windows).', visa: ['winver'], kor: function (s) { return { ut: [s.pc.os.namn, 'Version ' + s.pc.os.version + ' (OS Build ' + s.pc.os.bygge + ')'] }; } };
  K.echo = { kort: 'Skriver ut en text.', visa: ['echo hej'], kor: function (s, args) { return { ut: [args.join(' ') || 'ECHO is on.'] }; } };
  K.date = { kort: 'Visar datorns datum.', visa: ['date /t'], kor: function (s) { return { ut: ['The current date is: ' + datumText(SIM.pcTid(s.varld, s.pc))] }; } };
  K.time = { kort: 'Visar datorns klocka.', visa: ['time /t'], kor: function (s) { return { ut: ['The current time is: ' + tidText(SIM.pcTid(s.varld, s.pc))] }; } };
  K.getmac = {
    kort: 'Visar nätverkskortets MAC-adress (den fysiska adressen).', visa: ['getmac'],
    kor: function (s) {
      var k = SIM.natKonfig(s.pc);
      return { ut: ['', 'Physical Address    Transport Name', '=================== ==========================================================',
        s.pc.nic.mac + '   ' + (k.tillstand === 'frankopplad' ? 'Media disconnected' : k.tillstand === 'inaktiverad' ? 'Disabled' : '\\Device\\Tcpip_{7A0C1E55-21B3-4C0E-9D1A-5B0E2F4A9911}')] };
    }
  };
  K.arp = {
    kort: 'Visar vilka MAC-adresser datorn sett på nätet (IP-adress -> MAC-adress).', visa: ['arp -a'],
    kor: function (s) {
      var k = SIM.natKonfig(s.pc);
      if (k.tillstand !== 'ok' && k.tillstand !== 'apipa') return { ut: ['No ARP Entries Found.'] };
      var ut = ['', 'Interface: ' + k.ip + ' --- 0x5', '  Internet Address      Physical Address      Type'];
      SIM.lanEnheter(s.varld).forEach(function (r) {
        if (r.enhet === s.pc || !r.svarar || !SIM.sammaNat(k.ip, r.ip, k.mask)) return;
        if (r.enhet.typ === 'pc' && r.enhet.namn !== 'PC-SARA') return; // bara de datorn pratat med nyligen
        ut.push('  ' + fyllH(r.ip, 22) + fyllH((r.enhet.mac || r.enhet.nic.mac).toLowerCase(), 22) + 'dynamic');
      });
      ut.push('  ' + fyllH(k.tillstand === 'apipa' ? '169.254.255.255' : '192.168.10.255', 22) + fyllH('ff-ff-ff-ff-ff-ff', 22) + 'static');
      return { ut: ut };
    }
  };
  K.netstat = {
    kort: 'Visar öppna nätverksanslutningar. Med -ano syns också vilket program (PID) som äger dem.', visa: ['netstat -ano'],
    kor: function (s) {
      var k = SIM.natKonfig(s.pc);
      var ut = ['', 'Active Connections', '', '  Proto  Local Address          Foreign Address        State           PID'];
      ut.push('  TCP    0.0.0.0:135            0.0.0.0:0              LISTENING       1104');
      ut.push('  TCP    0.0.0.0:445            0.0.0.0:0              LISTENING       4');
      if (k.tillstand === 'ok' && SIM.kanNa(s.varld, s.pc, '8.8.8.8').ok) {
        s.pc.processer.forEach(function (p, i) {
          if (p.namn === 'msedge.exe') ut.push('  TCP    ' + fyllH(k.ip + ':5' + (2100 + i), 23) + fyllH('142.250.74.36:443', 23) + fyllH('ESTABLISHED', 16) + p.pid);
          if (p.namn === 'OUTLOOK.EXE') ut.push('  TCP    ' + fyllH(k.ip + ':5' + (2100 + i), 23) + fyllH('52.97.201.34:443', 23) + fyllH('ESTABLISHED', 16) + p.pid);
          if (p.skadlig) ut.push('  TCP    ' + fyllH(k.ip + ':5' + (2100 + i), 23) + fyllH('203.0.113.66:443', 23) + fyllH('ESTABLISHED', 16) + p.pid);
          if (p.natHog) ut.push('  TCP    ' + fyllH(k.ip + ':5' + (2100 + i), 23) + fyllH('198.51.100.80:443', 23) + fyllH('ESTABLISHED', 16) + p.pid);
        });
      }
      return { ut: ut };
    }
  };

  K.systeminfo = {
    kort: 'Visar en sammanfattning av datorn: namn, Windows-version, minne och nätverkskort.', visa: ['systeminfo'],
    kor: function (s) {
      var pc = s.pc; var k = SIM.natKonfig(pc); var d = SIM.pcTid(s.varld, pc);
      var ledigt = Math.round(pc.ramMB * (100 - SIM.minneTotal(pc)) / 100);
      return { ut: ['',
        'Host Name:                 ' + pc.namn,
        'OS Name:                   ' + pc.os.namn,
        'OS Version:                10.0.' + pc.os.bygge.split('.')[0] + ' N/A Build ' + pc.os.bygge.split('.')[0],
        'System Manufacturer:       Dell Inc.',
        'System Model:              OptiPlex 7010',
        'System Type:               x64-based PC',
        'System Boot Time:          ' + datumText(d) + ', 07:' + tva(40 + pc.nic.onskadSista % 15) + ':12',
        'Total Physical Memory:     ' + tusental(pc.ramMB) + ' MB',
        'Available Physical Memory: ' + tusental(ledigt) + ' MB',
        'Domain:                    WORKGROUP',
        'Network Card(s):           1 NIC(s) Installed.',
        '                           [01]: ' + pc.nic.beskrivning,
        '                                 Connection Name: ' + pc.nic.namn,
        k.tillstand === 'frankopplad' ? '                                 Status:          Media disconnected'
          : '                                 DHCP Enabled:    ' + (pc.nic.dhcp ? 'Yes' : 'No'),
        k.ip ? '                                 IP address(es)\n                                 [01]: ' + k.ip : ''
      ].join('\n').split('\n').filter(function (r, i) { return i === 0 || r !== ''; }) };
    }
  };

  // ---------- net (user, start, stop, use) ----------
  K.net = {
    kort: 'Flera kommandon i ett: konton (net user), tjänster (net start/stop) och delade mappar (net use).',
    visa: ['net user', 'net user karin', 'net user karin /active:yes   (låser upp/aktiverar kontot)',
      'net user karin /domain   (kontot i Active Directory)',
      'net start', 'net stop spooler', 'net start spooler', 'net use', 'net use Z: \\\\FIL01\\Gemensam', 'net use Z: /delete'],
    kor: function (s, args) {
      var pc = s.pc; var sub = (args[0] || '').toLowerCase(); var ut = [];
      var id, t, r;

      if ((sub === 'user' || sub === 'users') && harFlagga(args, '/domain')) {
        // Kontot i Active Directory (domänen), inte på den här datorn.
        var dnamn = args.filter(function (x) { return x.charAt(0) !== '/'; })[1];
        var kat = s.varld.katalog.anvandare;
        if (!dnamn) {
          ut.push('', 'The request will be processed at a domain controller for domain oresund.local.', '', 'User accounts for \\\\DC01', '', '-------------------------------------------------------------------------------');
          ut.push(Object.keys(kat).map(function (n) { return fyllH(n, 25); }).join(''));
          return { ut: ut.concat(['The command completed successfully.', '']), tagg: 'net user' };
        }
        var dk = kat[dnamn.toLowerCase()];
        if (!dk) return { ut: ['The request will be processed at a domain controller for domain oresund.local.', '', 'The user name could not be found.'], tagg: 'net user' };
        return { ut: ['The request will be processed at a domain controller for domain oresund.local.', '',
          'User name                    ' + dnamn.toLowerCase(),
          'Full Name                    ' + dk.namn,
          'Account active               ' + (dk.last ? 'Locked' : dk.aktiv ? 'Yes' : 'No'),
          'Account expires              Never', '',
          'Password last set            ' + dk.losenBytt,
          'Password expires             Never', '',
          'Bad password count           ' + dk.felInlogg,
          'Global Group memberships     ' + dk.grupper.map(function (g) { return '*' + g; }).join('  '),
          'The command completed successfully.', ''], tagg: 'net user' };
      }

      if (sub === 'user' || sub === 'users') {
        if (args.length === 1) {
          ut.push('', 'User accounts for \\\\' + pc.namn, '', '-------------------------------------------------------------------------------');
          ut.push(Object.keys(pc.konton).map(function (n) { return fyllH(n, 25); }).join(''));
          ut.push('The command completed successfully.', '');
          return { ut: ut, tagg: 'net user' };
        }
        var kn = null;
        Object.keys(pc.konton).forEach(function (n) { if (n.toLowerCase() === args[1].toLowerCase()) kn = n; });
        if (!kn) return { ut: ['The user name could not be found.', '', 'More help is available by typing NET HELPMSG 2221.'], tagg: 'net user' };
        var konto = pc.konton[kn];
        var aktivFlagga = args.filter(function (a) { return /^\/active:/i.test(a); })[0];
        if (aktivFlagga) {
          var ja = /yes$/i.test(aktivFlagga);
          konto.aktiv = ja; if (ja) konto.last = false;
          return { ut: ['The command completed successfully.', ''], andrar: true, tagg: 'net user',
            loggtext: (ja ? 'Aktiverade/låste upp kontot ' : 'Inaktiverade kontot ') + kn + ' (net user)' };
        }
        if (args.length >= 3 && args[2].charAt(0) !== '/') {
          konto.losenBytt = true;
          return { ut: ['The command completed successfully.', ''], andrar: true, tagg: 'net user', loggtext: 'Bytte lösenord på kontot ' + kn };
        }
        ut.push('User name                    ' + kn,
          'Full Name                    ' + konto.fulltNamn,
          'Comment                      ',
          'Account active               ' + (konto.last ? 'Locked' : konto.aktiv ? 'Yes' : 'No'),
          'Account expires              Never', '',
          'Password last set            2026-08-19 08:14:51',
          'Password expires             Never',
          'Password changeable          2026-08-19 08:14:51',
          'Password required            Yes', '',
          'Local Group Memberships      ' + (konto.admin ? '*Administrators' : '*Users'),
          'Global Group memberships     *None',
          'The command completed successfully.', '');
        return { ut: ut, tagg: 'net user' };
      }

      if (sub === 'start') {
        if (args.length === 1) {
          ut.push('These Windows services are started:', '');
          Object.keys(pc.tjanster).forEach(function (i) { if (pc.tjanster[i].status === 'Running') ut.push('   ' + pc.tjanster[i].visning); });
          ut.push('', 'The command completed successfully.', '');
          return { ut: ut, tagg: 'net start' };
        }
        id = SIM.hittaTjanst(pc, args.slice(1).join(' '));
        if (!id) return { ut: ['The service name is invalid.', '', 'More help is available by typing NET HELPMSG 2185.'] };
        t = pc.tjanster[id];
        r = SIM.tjanstStart(s.varld, pc, id);
        if (r.kod === 1056) return { ut: ['The requested service has already been started.', '', 'More help is available by typing NET HELPMSG 2182.'] };
        if (r.kod === 1058) return { ut: ['System error 1058 has occurred.', '', 'The service cannot be started, either because it is disabled or because it has no enabled devices associated with it.'] };
        return { ut: ['The ' + t.visning + ' service is starting.', 'The ' + t.visning + ' service was started successfully.', ''],
          andrar: true, loggtext: 'Startade tjänsten ' + t.visning + ' (net start)' };
      }
      if (sub === 'stop') {
        id = SIM.hittaTjanst(pc, args.slice(1).join(' '));
        if (!id) return { ut: ['The service name is invalid.', '', 'More help is available by typing NET HELPMSG 2185.'] };
        t = pc.tjanster[id];
        r = SIM.tjanstStopp(s.varld, pc, id);
        if (!r.ok) return { ut: ['The ' + t.visning + ' service is not started.', '', 'More help is available by typing NET HELPMSG 3521.'] };
        return { ut: ['The ' + t.visning + ' service is stopping.', 'The ' + t.visning + ' service was stopped successfully.', ''],
          andrar: true, loggtext: 'Stoppade tjänsten ' + t.visning + ' (net stop)' };
      }

      if (sub === 'use') {
        if (args.length === 1) {
          var bokst = Object.keys(pc.mappade);
          if (!bokst.length) return { ut: ['New connections will be remembered.', '', 'There are no entries in the list.', ''], tagg: 'net use' };
          ut.push('New connections will be remembered.', '', '',
            'Status       Local     Remote                    Network', '',
            '-------------------------------------------------------------------------------');
          bokst.forEach(function (b) {
            var nar = SIM.kanNa(s.varld, pc, s.varld.server.ip).ok;
            ut.push(fyllH(nar ? 'OK' : 'Unavailable', 13) + fyllH(b, 10) + fyllH(pc.mappade[b], 26) + 'Microsoft Windows Network');
          });
          ut.push('The command completed successfully.', '');
          return { ut: ut, tagg: 'net use' };
        }
        var enhet = args[1].toUpperCase();
        if (!/^[A-Z]:$/.test(enhet)) return { ut: ['The syntax of this command is:', '', 'NET USE [devicename | *] [\\\\computername\\sharename] [/DELETE]'] };
        if (harFlagga(args, '/delete') || harFlagga(args, '/d')) {
          if (!pc.mappade[enhet]) return { ut: ['The network connection could not be found.', '', 'More help is available by typing NET HELPMSG 2250.'] };
          delete pc.mappade[enhet];
          return { ut: [enhet + ' was deleted successfully.', ''], andrar: true, loggtext: 'Tog bort nätverksenheten ' + enhet };
        }
        var unc = args[2] || '';
        var m = /^\\\\([^\\]+)\\([^\\]+)\\?$/.exec(unc);
        if (!m) return { ut: ['The syntax of this command is:', '', 'NET USE [devicename | *] [\\\\computername\\sharename] [/DELETE]'] };
        if (pc.mappade[enhet]) return { ut: ['System error 85 has occurred.', '', 'The local device name is already in use.'] };
        var sl = SIM.slaUpp(s.varld, pc, m[1]);
        var srv = s.varld.server;
        if (sl.fel || !SIM.kanNa(s.varld, pc, sl.ip).ok || sl.ip !== srv.ip) {
          return { ut: ['System error 53 has occurred.', '', 'The network path was not found.'], tagg: 'net use' };
        }
        var delning = null;
        Object.keys(srv.delningar).forEach(function (d) { if (d.toLowerCase() === m[2].toLowerCase()) delning = d; });
        if (!delning) return { ut: ['System error 67 has occurred.', '', 'The network name cannot be found.'], tagg: 'net use' };
        // Får användaren öppna mappen? (behörigheter via grupper)
        if (SIM.harAtkomst(s.varld, pc, delning) === 'nekad') return { ut: ['System error 5 has occurred.', '', 'Access is denied.', ''], tagg: 'net use nekad' };
        pc.mappade[enhet] = '\\\\' + srv.namn + '\\' + delning;
        return { ut: ['The command completed successfully.', ''], andrar: true, loggtext: 'Mappade ' + enhet + ' till ' + pc.mappade[enhet] + ' (net use)' };
      }
      return { ut: ['The syntax of this command is:', '', 'NET', '    [ START | STOP | USE | USER ]'] };
    }
  };

  // ---------- sc (service control) ----------
  K.sc = {
    kort: 'Visar och styr tjänster. Kan också ändra starttyp (auto, demand, disabled).',
    visa: ['sc query spooler', 'sc qc dhcp   (visar starttyp)', 'sc start dhcp', 'sc stop spooler', 'sc config dhcp start= auto'],
    kor: function (s, args) {
      var pc = s.pc; var sub = (args[0] || '').toLowerCase();
      function visa(id) {
        var t = pc.tjanster[id]; var kor = t.status === 'Running';
        return ['', 'SERVICE_NAME: ' + id,
          '        TYPE               : 20  WIN32_SHARE_PROCESS',
          '        STATE              : ' + (kor ? '4  RUNNING' : '1  STOPPED'),
          '        WIN32_EXIT_CODE    : 0  (0x0)',
          '        SERVICE_EXIT_CODE  : 0  (0x0)'];
      }
      if (sub === 'query' && !args[1]) {
        var ut = [];
        Object.keys(pc.tjanster).forEach(function (id) { if (pc.tjanster[id].status === 'Running') ut = ut.concat(visa(id), ['        DISPLAY_NAME       : ' + pc.tjanster[id].visning]); });
        return { ut: ut, tagg: 'sc query' };
      }
      var id = SIM.hittaTjanst(pc, args[1]);
      if (['query', 'qc', 'start', 'stop', 'config'].indexOf(sub) === -1) return { ut: ['USAGE:', '        sc <query|qc|start|stop|config> [service name] <option1> ...'] };
      if (!id) return { ut: ['[SC] OpenService FAILED 1060:', '', 'The specified service does not exist as an installed service.'] };
      var t = pc.tjanster[id]; var r;
      if (sub === 'query') return { ut: visa(id), tagg: 'sc query' };
      if (sub === 'qc') {
        var typ = { Automatic: '2   AUTO_START', Manual: '3   DEMAND_START', Disabled: '4   DISABLED' }[t.start];
        return { ut: ['[SC] QueryServiceConfig SUCCESS', '', 'SERVICE_NAME: ' + id,
          '        TYPE               : 20  WIN32_SHARE_PROCESS',
          '        START_TYPE         : ' + typ,
          '        DISPLAY_NAME       : ' + t.visning], tagg: 'sc query' };
      }
      if (sub === 'start') {
        r = SIM.tjanstStart(s.varld, pc, id);
        if (r.kod === 1056) return { ut: ['[SC] StartService FAILED 1056:', '', 'An instance of the service is already running.'] };
        if (r.kod === 1058) return { ut: ['[SC] StartService FAILED 1058:', '', 'The service cannot be started, either because it is disabled or because it has no enabled devices associated with it.'] };
        return { ut: visa(id), andrar: true, loggtext: 'Startade tjänsten ' + t.visning + ' (sc start)' };
      }
      if (sub === 'stop') {
        r = SIM.tjanstStopp(s.varld, pc, id);
        if (!r.ok) return { ut: ['[SC] ControlService FAILED 1062:', '', 'The service has not been started.'] };
        return { ut: visa(id), andrar: true, loggtext: 'Stoppade tjänsten ' + t.visning + ' (sc stop)' };
      }
      // sc config <tjänst> start= auto
      var rest = args.slice(2).join(' ').toLowerCase();
      var m = /start=\s*(auto|demand|disabled|delayed-auto)/.exec(rest);
      if (!m) return { ut: ['USAGE:', '        sc config <service name> start= <auto|demand|disabled>'] };
      t.start = { auto: 'Automatic', 'delayed-auto': 'Automatic', demand: 'Manual', disabled: 'Disabled' }[m[1]];
      return { ut: ['[SC] ChangeServiceConfig SUCCESS'], andrar: true, loggtext: 'Ändrade starttyp för ' + t.visning + ' till ' + t.start + ' (sc config)' };
    }
  };

  // ---------- tasklist och taskkill ----------
  K.tasklist = {
    kort: 'Listar alla program (processer) som körs. CPU-användning ser du i Aktivitetshanteraren (taskmgr).',
    visa: ['tasklist', 'tasklist /fi "status eq not responding"   (bara program som hängt sig)'],
    kor: function (s, args) {
      var bara = /not responding/i.test(args.join(' '));
      var lista = s.pc.processer.filter(function (p) { return !bara || p.hangd; });
      if (!lista.length) return { ut: ['INFO: No tasks are running which match the specified criteria.'] };
      var ut = ['', 'Image Name                     PID Session Name        Session#    Mem Usage',
        '========================= ======== ================ =========== ============'];
      lista.forEach(function (p) {
        ut.push(fyllH(p.namn.slice(0, 25), 25) + ' ' + fyllV(p.pid, 8) + ' ' + fyllH(p.system ? 'Services' : 'Console', 16) + ' ' +
          fyllV(p.system ? 0 : 1, 11) + ' ' + fyllV(tusental(p.minne * 1024) + ' K', 12));
      });
      return { ut: ut };
    }
  };
  K.taskkill = {
    kort: 'Avslutar ett program. /F tvingar, /PID väljer med nummer, /IM väljer med namn.',
    visa: ['taskkill /PID 1234 /F', 'taskkill /IM notepad.exe /F'],
    kor: function (s, args) {
      var pc = s.pc; var tvinga = harFlagga(args, '/f'); var mal = [];
      for (var i = 0; i < args.length; i++) {
        var a = args[i].toLowerCase();
        if (a === '/pid') { var pid = Number(args[++i]); mal = pc.processer.filter(function (p) { return p.pid === pid; }); if (!mal.length) return { ut: ['ERROR: The process "' + pid + '" not found.'] }; }
        if (a === '/im') { var namn = (args[++i] || '').toLowerCase(); mal = pc.processer.filter(function (p) { return p.namn.toLowerCase() === namn; }); if (!mal.length) return { ut: ['ERROR: The process "' + namn + '" not found.'] }; }
      }
      if (!mal.length) return { ut: ['ERROR: Invalid syntax. Neither /PID nor /IM were specified.', 'Type "TASKKILL /?" for usage.'] };
      var ut = []; var andrat = false; var namnlista = [];
      mal.forEach(function (p) {
        if (p.system) { ut.push('ERROR: The process with PID ' + p.pid + ' could not be terminated.', 'Reason: Access is denied.'); return; }
        if (p.hangd && !tvinga) { ut.push('ERROR: The process with PID ' + p.pid + ' could not be terminated.', 'Reason: This process can only be terminated forcefully (with /F option).'); return; }
        SIM.avslutaProcess(pc, p.pid); andrat = true; namnlista.push(p.namn);
        ut.push('SUCCESS: The process with PID ' + p.pid + ' has been terminated.');
      });
      return { ut: ut, andrar: andrat, loggtext: 'Avslutade ' + namnlista.join(', ') + ' (taskkill)' };
    }
  };

  // ---------- sfc och DISM ----------
  K.sfc = {
    kort: 'System File Checker: letar efter trasiga Windows-filer och lagar dem.',
    visa: ['sfc /scannow'],
    kor: function (s, args) {
      if (!harFlagga(args, '/scannow')) return { ut: ['', 'Microsoft (R) Windows (R) Resource Checker Version 6.0', '', 'SFC [/SCANNOW] [/VERIFYONLY]'] };
      var f = s.pc.systemfiler;
      var ut = ['', 'Beginning system scan.  This process will take some time.', '', 'Beginning verification phase of system scan.', 'Verification 100% complete.', ''];
      if (!f.korrupta) { ut.push('Windows Resource Protection did not find any integrity violations.'); return { ut: ut, langsam: true }; }
      if (f.lagerSkadat) {
        ut.push('Windows Resource Protection found corrupt files but was unable to fix some of them.',
          'For online repairs, details are included in the CBS log file located at',
          'windir\\Logs\\CBS\\CBS.log.');
        return { ut: ut, langsam: true, andrar: false };
      }
      f.korrupta = false;
      ut.push('Windows Resource Protection found corrupt files and successfully repaired them.',
        'For online repairs, details are included in the CBS log file located at',
        'windir\\Logs\\CBS\\CBS.log.');
      return { ut: ut, langsam: true, andrar: true, loggtext: 'Lagade trasiga systemfiler (sfc /scannow)' };
    }
  };
  K.dism = {
    kort: 'Lagar själva "reservlagret" som sfc hämtar friska filer från. Körs när sfc inte klarar att laga.',
    visa: ['DISM /Online /Cleanup-Image /CheckHealth', 'DISM /Online /Cleanup-Image /RestoreHealth'],
    kor: function (s, args) {
      var alla = args.join(' ').toLowerCase();
      var huvud = ['', 'Deployment Image Servicing and Management tool', 'Version: 10.0.22621.2792', '', 'Image Version: 10.0.' + s.pc.os.bygge, ''];
      if (alla.indexOf('/online') === -1 || alla.indexOf('/cleanup-image') === -1) return { ut: huvud.concat(['Error: 87', '', 'The parameter is incorrect. Try: DISM /Online /Cleanup-Image /RestoreHealth']) };
      var f = s.pc.systemfiler;
      if (alla.indexOf('/checkhealth') !== -1 || alla.indexOf('/scanhealth') !== -1) {
        return { ut: huvud.concat([f.lagerSkadat ? 'The component store is repairable.' : 'No component store corruption detected.', 'The operation completed successfully.']), langsam: true };
      }
      if (alla.indexOf('/restorehealth') === -1) return { ut: huvud.concat(['Error: 87', '', 'The parameter is incorrect.']) };
      if (!f.lagerSkadat) return { ut: huvud.concat(['[==========================100.0%==========================]', 'The restore operation completed successfully.', 'The operation completed successfully.']), langsam: true };
      // DISM hämtar friska filer från Windows Update, så internet behövs.
      if (!SIM.kanNa(s.varld, s.pc, '8.8.8.8').ok) {
        return { ut: huvud.concat(['[==========================100.0%==========================]', '', 'Error: 0x800f081f', '', 'The source files could not be found.']), langsam: true };
      }
      f.lagerSkadat = false;
      return { ut: huvud.concat(['[==========================100.0%==========================]', 'The restore operation completed successfully.', 'The operation completed successfully.']),
        langsam: true, andrar: true, loggtext: 'Lagade komponentlagret (DISM /RestoreHealth)' };
    }
  };

  // ---------- chkdsk och wmic ----------
  K.chkdsk = {
    kort: 'Kontrollerar filsystemet på disken. /f lagar fel, /r letar också efter trasiga sektorer.',
    visa: ['chkdsk', 'chkdsk C: /f', 'chkdsk C: /r'],
    kor: function (s, args) {
      var pc = s.pc; var lagar = harFlagga(args, '/f') || harFlagga(args, '/r');
      var sjuk = pc.hardvara.disk.smart !== 'OK';
      if (lagar) {
        pc.chkdskSchemalagd = true;
        return { ut: ['The type of the file system is NTFS.', 'Cannot lock current drive.', '',
          'Chkdsk cannot run because the volume is in use by another', 'process.  Would you like to schedule this volume to be',
          'checked the next time the system restarts? (Y/N) Y', '', 'This volume will be checked the next time the system restarts.'],
          andrar: true, tagg: 'chkdsk /f', loggtext: 'Schemalade diskkontroll med reparation (chkdsk /f eller /r)' };
      }
      var ut = ['The type of the file system is NTFS.', '', 'WARNING!  /F parameter not specified.', 'Running CHKDSK in read-only mode.', '',
        'Stage 1: Examining basic file system structure ...', 'Stage 2: Examining file name linkage ...', 'Stage 3: Examining security descriptors ...', ''];
      if (sjuk) ut.push('Windows found problems with the file system.', 'Read failure with status 0xc000009c at offset 0x2b7e11000 for 0x10000 bytes.', '       128 KB in bad sectors.');
      else ut.push('Windows has scanned the file system and found no problems.', 'No further action is required.');
      ut.push('', fyllV(tusental(pc.disk.totalGB * 1048576), 12) + ' KB total disk space.', fyllV(tusental(SIM.diskLedig(pc) * 1048576), 12) + ' KB available on disk.');
      return { ut: ut, langsam: true };
    }
  };
  K.wmic = {
    kort: 'Hämtar information om hårdvaran. "wmic diskdrive get status" visar diskens hälsa (S.M.A.R.T.).',
    visa: ['wmic diskdrive get model,status'],
    kor: function (s, args) {
      var alla = args.join(' ').toLowerCase();
      if (alla.indexOf('diskdrive') === -1) return { ut: ['Invalid alias verb. Prova: wmic diskdrive get model,status'] };
      var d = s.pc.hardvara.disk;
      return { ut: [fyllH('Model', d.modell.length + 2) + 'Status', fyllH(d.modell, d.modell.length + 2) + d.smart, ''], tagg: 'wmic diskdrive' };
    }
  };

  // ---------- Kopiera filer (säkerhetskopia) ----------
  K.robocopy = {
    kort: 'Kopierar hela mappar, till exempel som säkerhetskopia till servern. /E tar med undermappar.',
    visa: ['robocopy C:\\Users\\namn\\Documents \\\\FIL01\\Backup\\namn /E'],
    kor: function (s, args) {
      var sokv = args.filter(function (a) { return a.charAt(0) !== '/' || a.indexOf('\\') !== -1; });
      if (sokv.length < 2) return { ut: ['       Simple Usage :: ROBOCOPY source destination /E'] };
      var kalla = helSokvag(s, sokv[0]); var mal = sokv[1];
      if (!finnsMapp(s.pc, kalla)) return { ut: ['ERROR 2 (0x00000002) Accessing Source Directory ' + kalla + '\\', 'The system cannot find the file specified.'] };
      if (!/^\\\\fil01\\backup/i.test(mal)) return { ut: ['ERROR 53 (0x00000035) Accessing Destination Directory ' + mal, 'The network path was not found.', '', '(I simulatorn går det bara att kopiera till \\\\FIL01\\Backup\\...)'] };
      var r = SIM.gor(s.varld, s.pc, 'backup.kor');
      if (!r.ok) return { ut: ['ERROR 53 (0x00000035) Accessing Destination Directory ' + mal, 'The network path was not found.'] };
      return { ut: ['', '-------------------------------------------------------------------------------',
        '   ROBOCOPY     ::     Robust File Copy for Windows', '-------------------------------------------------------------------------------', '',
        '   Source : ' + kalla + '\\', '     Dest : ' + mal + '\\', '',
        '               Total    Copied   Skipped  Mismatch    FAILED    Extras',
        '    Files :' + fyllV(r.antal, 10) + fyllV(r.antal, 10) + '         0         0         0         0', ''],
        andrar: true, langsam: true, loggtext: r.loggtext + ' (robocopy)' };
    }
  };
  K.xcopy = { kort: 'Äldre kommando för att kopiera mappar. robocopy är bättre.', visa: ['xcopy C:\\Users\\namn\\Documents \\\\FIL01\\Backup\\namn /E'], kor: function (s, args) { return K.robocopy.kor(s, args); } };

  // ---------- Grupprinciper, avstängning, klocka ----------
  K.gpupdate = {
    kort: 'Hämtar de senaste grupprinciperna (regler från IT) direkt, i stället för att vänta.', visa: ['gpupdate /force'],
    kor: function () { return { ut: ['Updating policy...', '', 'Computer Policy update has completed successfully.', 'User Policy update has completed successfully.', ''], langsam: true }; }
  };
  K.gpresult = {
    kort: 'Visar vilka grupprinciper som gäller för datorn och användaren.', visa: ['gpresult /r'],
    kor: function (s) { return { ut: ['', 'RSOP data for ' + s.pc.namn + '\\' + s.pc.anvandare + ' on ' + s.pc.namn + ' : Logging Mode', '', 'COMPUTER SETTINGS', '    Applied Group Policy Objects', '        Local Group Policy'] }; }
  };
  K.shutdown = {
    kort: 'Stänger av (/s) eller startar om (/r) datorn.', visa: ['shutdown /r /t 0', 'shutdown /s /t 0'],
    kor: function (s, args) {
      var r;
      if (harFlagga(args, '/r')) { r = SIM.gor(s.varld, s.pc, 'dator.startaOm'); return { ut: [], andrar: true, rensa: true, omstart: true, loggtext: r.loggtext + ' (shutdown /r)' }; }
      if (harFlagga(args, '/s')) { r = SIM.gor(s.varld, s.pc, 'dator.stangAv'); return { ut: [], andrar: true, rensa: true, loggtext: r.loggtext + ' (shutdown /s)' }; }
      return { ut: ['Usage: shutdown [/s | /r] [/t xxx]', '    /s    Shutdown the computer.', '    /r    Full shutdown and restart the computer.'] };
    }
  };
  K.w32tm = {
    kort: 'Styr Windows-klockan. /resync hämtar rätt tid från internet.', visa: ['w32tm /resync', 'w32tm /query /status'],
    kor: function (s, args) {
      if (harFlagga(args, '/resync')) {
        if (s.pc.tjanster.W32Time.status !== 'Running') return { ut: ['The following error occurred: The service has not been started. (0x80070426)'] };
        var r = SIM.gor(s.varld, s.pc, 'tid.synka');
        if (!r.ok) return { ut: ['Sending resync command to local computer', 'The computer did not resync because no time data was available.'] };
        return { ut: ['Sending resync command to local computer', 'The command completed successfully.'], andrar: true, loggtext: r.loggtext + ' (w32tm /resync)' };
      }
      var d = SIM.pcTid(s.varld, s.pc);
      return { ut: ['Leap Indicator: 0(no warning)', 'Stratum: 4 (secondary reference - syncd by (S)NTP)', 'Source: time.windows.com,0x9',
        'Last Successful Sync Time: ' + (s.pc.klockfelMs ? 'unspecified' : datumText(d) + ' ' + tidText(d))] };
    }
  };

  // ---------- netsh wlan (Wi-Fi på laptops) ----------
  function wlan(s, a, args) {
    var pc = s.pc; var w = pc.wifi; var v = s.varld;
    if (!w) return { ut: ['There is no wireless interface on the system.'] };
    var text = a.join(' ');
    // Namnet på ett nät, t.ex. name=Oresund eller name="Oresund-Gast"
    var namnArg = args.filter(function (x) { return /^(name|profile)=/i.test(x); })[0];
    var ssid = namnArg ? namnArg.replace(/^(name|profile)=/i, '').replace(/"/g, '') : '';
    function hitta(n) {
      var t = null; Object.keys(w.profiler).forEach(function (p) { if (p.toLowerCase() === n.toLowerCase()) t = p; });
      return t;
    }
    if (/^wlan show (interfaces|interface)/.test(text)) {
      var k = SIM.natKonfig(pc);
      var ut = ['', 'There is 1 interface on the system:', '',
        '    Name                   : Wi-Fi',
        '    Description            : ' + pc.nic.beskrivning,
        '    Physical address       : ' + pc.nic.mac.toLowerCase().replace(/-/g, ':')];
      if (w.flygplanslage) { ut.push('    State                  : disconnected', '    Radio status           : Hardware On', '                             Software Off', '', '(Software Off betyder att Wi-Fi är avstängt i Windows, till exempel av flygplansläge.)'); return { ut: ut, tagg: 'netsh wlan' }; }
      if (!w.ansluten) { ut.push('    State                  : disconnected', '    Radio status           : Hardware On', '                             Software On'); return { ut: ut, tagg: 'netsh wlan' }; }
      ut.push('    State                  : connected',
        '    SSID                   : ' + w.ansluten,
        '    BSSID                  : 3c:84:6a:11:0e:' + (w.ansluten === 'Oresund' ? '02' : '03'),
        '    Network type           : Infrastructure',
        '    Radio type             : 802.11ax',
        '    Authentication         : ' + (w.ansluten === 'Oresund' ? 'WPA3-Personal' : 'WPA2-Personal'),
        '    Channel                : ' + (w.ansluten === 'Oresund' ? '36' : '6'),
        '    Signal                 : ' + (w.ansluten === 'Oresund' ? '78%' : '96%'),
        '    Profile                : ' + w.ansluten, '');
      return { ut: ut, tagg: 'netsh wlan' };
    }
    if (/^wlan show profiles?/.test(text)) {
      var ut2 = ['', 'Profiles on interface Wi-Fi:', '', 'User profiles', '-------------'];
      Object.keys(w.profiler).forEach(function (p) { ut2.push('    All User Profile     : ' + p + (w.profiler[p].autoAnslut ? '' : '   (connect manually)')); });
      if (!Object.keys(w.profiler).length) ut2.push('    <None>');
      return { ut: ut2.concat(['']), tagg: 'netsh wlan' };
    }
    if (/^wlan show networks/.test(text)) {
      if (w.flygplanslage || !w.pa) return { ut: ['', 'The wireless local area network interface is powered down and doesn\'t support the requested operation.'], tagg: 'netsh wlan' };
      return { ut: ['', 'Interface name : Wi-Fi', 'There are 3 networks currently visible.', '',
        'SSID 1 : Oresund', '    Authentication          : WPA3-Personal', '',
        'SSID 2 : Oresund-Gast', '    Authentication          : WPA2-Personal', '',
        'SSID 3 : Grannen-5G-88A1', '    Authentication          : WPA2-Personal', ''], tagg: 'netsh wlan' };
    }
    if (/^wlan connect/.test(text)) {
      if (!ssid) return { ut: ['Usage: netsh wlan connect name=Oresund'] };
      var p = hitta(ssid);
      if (!p) return { ut: ['There is no profile "' + ssid + '" assigned to the specified interface.'] };
      var r = SIM.gor(v, pc, 'wifi.anslut', p);
      if (!r.ok) return { ut: [r.medd] };
      return { ut: ['Connection request was completed successfully.'], andrar: true, loggtext: r.loggtext + ' (netsh)' };
    }
    if (/^wlan disconnect/.test(text)) {
      var r2 = SIM.gor(v, pc, 'wifi.koppla');
      return { ut: ['Disconnection request was completed successfully for interface "Wi-Fi".'], andrar: true, loggtext: r2.loggtext + ' (netsh)' };
    }
    if (/^wlan delete profile/.test(text)) {
      var p2 = ssid && hitta(ssid);
      if (!p2) return { ut: ['Profile "' + ssid + '" is not found on any interface.'] };
      var r3 = SIM.gor(v, pc, 'wifi.glom', p2);
      return { ut: ['Profile "' + p2 + '" is deleted from interface "Wi-Fi".'], andrar: true, loggtext: r3.loggtext + ' (netsh)' };
    }
    return { ut: ['Kommandon för Wi-Fi i simulatorn:', '  netsh wlan show interfaces', '  netsh wlan show profiles', '  netsh wlan show networks',
      '  netsh wlan connect name=Oresund', '  netsh wlan disconnect', '  netsh wlan delete profile name="Oresund-Gast"'] };
  }

  // ---------- netsh ----------
  K.netsh = {
    kort: 'Ändrar nätverksinställningar från terminalen (samma sak som fönstret Nätverk).',
    visa: ['netsh interface ip show config',
      'netsh interface ip set address "Ethernet" dhcp',
      'netsh interface ip set address "Ethernet" static 192.168.10.150 255.255.255.0 192.168.10.1',
      'netsh interface ip set dns "Ethernet" dhcp',
      'netsh interface ip set dns "Ethernet" static 192.168.10.1',
      'netsh interface set interface "Ethernet" enable',
      'netsh winsock reset',
      'netsh wlan show interfaces   (Wi-Fi: vilket nät är laptopen på?)',
      'netsh wlan show profiles',
      'netsh wlan connect name=Oresund',
      'netsh wlan delete profile name="Oresund-Gast"'],
    kor: function (s, args) {
      var pc = s.pc; var nic = pc.nic;
      // Ta bort "name=", "source=" och liknande så att båda skrivsätten fungerar.
      var a = args.map(function (x) { return x.replace(/^(name|source|address|mask|gateway|admin|addr)=/i, '').toLowerCase(); });
      var text = a.join(' ');
      var r; var k;
      // ---- netsh wlan: Wi-Fi ----
      if (/^wlan/.test(text)) return wlan(s, a, args);
      if (/^winsock reset/.test(text)) return { ut: ['', 'Sucessfully reset the Winsock Catalog.', 'You must restart the computer in order to complete the reset.', ''], andrar: true, loggtext: 'Återställde Winsock (netsh winsock reset)' };
      if (/^int(erface)? ip(v4)? reset/.test(text)) return { ut: ['Resetting Compartment Forwarding, OK!', 'Resetting Compartment, OK!', 'Resetting Interface, OK!', 'Restart the computer to complete this action.', ''], andrar: true, loggtext: 'Återställde TCP/IP (netsh int ip reset)' };
      if (/^winhttp show proxy/.test(text)) return { ut: ['', 'Current WinHTTP proxy settings:', '', '    Direct access (no proxy server).', '', '(Obs: det här är en annan proxyinställning än webbläsarens. Den hittar du i fönstret Nätverk.)'] };
      if (/^winhttp reset proxy/.test(text)) return { ut: ['', 'Current WinHTTP proxy settings:', '', '    Direct access (no proxy server).', ''] };
      if (/^int(erface)? ip(v4)? show (config|addresses|address)/.test(text)) {
        k = SIM.natKonfig(pc);
        return { ut: ['', 'Configuration for interface "' + nic.namn + '"',
          '    DHCP enabled:                         ' + (nic.dhcp ? 'Yes' : 'No'),
          '    IP Address:                           ' + k.ip,
          '    Subnet Prefix:                        ' + (k.mask ? '192.168.10.0/24 (mask ' + k.mask + ')' : ''),
          '    Default Gateway:                      ' + k.gateway,
          '    ' + (nic.dnsAuto && nic.dhcp ? 'DNS servers configured through DHCP:  ' : 'Statically Configured DNS Servers:    ') + (k.dns.join(', ') || 'None'), ''], tagg: 'netsh show' };
      }
      if (/^int(erface)? set interface/.test(text)) {
        if (a.indexOf(nic.namn.toLowerCase()) === -1) return { ut: ['An interface with this name is not registered with the router.'] };
        var pa = a.indexOf('enable') !== -1 || a.indexOf('enabled') !== -1;
        var av = a.indexOf('disable') !== -1 || a.indexOf('disabled') !== -1;
        if (!pa && !av) return { ut: ['Usage: netsh interface set interface "Ethernet" enable|disable'] };
        r = SIM.gor(s.varld, pc, pa ? 'nat.adapterPa' : 'nat.adapterAv');
        return { ut: [''], andrar: true, loggtext: r.loggtext + ' (netsh)' };
      }
      var m = /^int(?:erface)? ip(?:v4)? set (address|dns|dnsservers) (.*)$/.exec(text);
      if (m) {
        var rest = m[2].split(' ').filter(function (x) { return x && x !== 'ethernet' && x !== 'wi-fi' && x !== 'primary'; });
        var nu = { dhcp: nic.dhcp, ip: nic.statisk.ip, mask: nic.statisk.mask, gateway: nic.statisk.gateway,
          dnsAuto: nic.dnsAuto, dns1: nic.statisk.dns[0] || '', dns2: nic.statisk.dns[1] || '' };
        if (m[1] === 'address') {
          if (rest[0] === 'dhcp') nu.dhcp = true;
          else if (rest[0] === 'static') { nu.dhcp = false; nu.ip = rest[1] || ''; nu.mask = rest[2] || '255.255.255.0'; nu.gateway = rest[3] || ''; nu.dnsAuto = false; }
          else return { ut: ['Usage: netsh interface ip set address "Ethernet" dhcp | static <ip> <mask> <gateway>'] };
        } else {
          if (rest[0] === 'dhcp') { nu.dnsAuto = true; nu.dns1 = ''; nu.dns2 = ''; if (!nu.dhcp) return { ut: ['DNS kan bara hämtas via DHCP när även IP-adressen hämtas via DHCP.'] }; }
          else if (rest[0] === 'static') { nu.dnsAuto = false; nu.dns1 = rest[1] || ''; nu.dns2 = ''; }
          else return { ut: ['Usage: netsh interface ip set dns "Ethernet" dhcp | static <ip>'] };
        }
        r = SIM.gor(s.varld, pc, 'nat.sparaIpv4', nu);
        if (!r.ok) return { ut: ['The parameter is incorrect.', '(' + r.medd + ')'] };
        return { ut: [''], andrar: true, loggtext: r.loggtext + ' (netsh)' };
      }
      return { ut: ['The following command was not found: ' + args.join(' ') + '.', 'Skriv  netsh /?  för exempel som fungerar i simulatorn.'] };
    }
  };

  // ---------- Filer och mappar ----------
  K.cd = {
    kort: 'Byter mapp. "cd .." går upp ett steg.', visa: ['cd Documents', 'cd ..', 'cd C:\\Windows\\System32\\drivers\\etc'],
    kor: function (s, args) {
      var mal = args.filter(function (a) { return a.toLowerCase() !== '/d'; }).join(' ');
      if (!mal) return { ut: [s.cwd] };
      var p = finnsMapp(s.pc, helSokvag(s, mal));
      if (!p) return { ut: ['The system cannot find the path specified.'] };
      s.cwd = p;
      return { ut: [] };
    }
  };
  K.chdir = K.cd;
  K.dir = {
    kort: 'Visar vilka filer och mappar som finns i mappen du står i.', visa: ['dir', 'dir C:\\Windows\\System32\\spool\\PRINTERS'],
    kor: function (s, args) {
      var mal = args.filter(function (a) { return a.charAt(0) !== '/'; }).join(' ');
      var mapp = finnsMapp(s.pc, mal ? helSokvag(s, mal) : s.cwd);
      if (!mapp) return { ut: ['File Not Found'] };
      var inn = innehall(s.pc, mapp);
      var d = SIM.pcTid(s.varld, s.pc);
      var stampel = datumText(d) + '  ' + tidText(d);
      var ut = [' Volume in drive C is Windows', ' Volume Serial Number is 5A2B-19C4', '', ' Directory of ' + mapp, ''];
      inn.mappar.forEach(function (m) { ut.push(stampel + '    <DIR>          ' + m); });
      var summa = 0;
      inn.filer.forEach(function (f) {
        var st = filStorlek(s.pc.filer[f]); summa += st;
        ut.push(stampel + fyllV(tusental(st), 18) + ' ' + f.split('\\').pop());
      });
      if (!inn.mappar.length && !inn.filer.length) ut.push('File Not Found');
      ut.push(fyllV(inn.filer.length, 16) + ' File(s) ' + fyllV(tusental(summa), 14) + ' bytes',
        fyllV(inn.mappar.length, 16) + ' Dir(s)  ' + fyllV(tusental(SIM.diskLedig(s.pc) * 1073741824), 14) + ' bytes free');
      return { ut: ut };
    }
  };
  K.type = {
    kort: 'Skriver ut innehållet i en textfil.', visa: ['type C:\\Windows\\System32\\drivers\\etc\\hosts'],
    kor: function (s, args) {
      if (!args.length) return { ut: ['The syntax of the command is incorrect.'] };
      var f = hittaFil(s.pc, helSokvag(s, args.join(' ')));
      if (!f) return { ut: ['The system cannot find the file specified.'] };
      if (s.pc.filer[f].text === undefined) return { ut: ['(filen är inte en textfil)'] };
      return { ut: s.pc.filer[f].text.split('\n'), tagg: /hosts$/i.test(f) ? 'type hosts' : 'type' };
    }
  };
  K.del = {
    kort: 'Tar bort filer. En stjärna (*) betyder "alla filer i mappen".', visa: ['del C:\\Windows\\System32\\spool\\PRINTERS\\*', 'del /q %temp%\\*'],
    kor: function (s, args) {
      var mal = args.filter(function (a) { return !/^\/[a-z]$/i.test(a); }).join(' ');
      if (!mal) return { ut: ['The syntax of the command is incorrect.'] };
      var p = helSokvag(s, mal);
      var offer = [];
      var stjarna = /\\\*(\.\*)?$/.test(p);
      var mapp = stjarna ? p.replace(/\\\*(\.\*)?$/, '') : finnsMapp(s.pc, p);
      if (mapp && (stjarna || finnsMapp(s.pc, p))) offer = innehall(s.pc, mapp).filer;
      else { var f = hittaFil(s.pc, p); if (f) offer = [f]; }
      if (!offer.length) return { ut: ['Could Not Find ' + p] };
      // Filerna i spoolmappen är låsta så länge Print Spooler kör.
      var iSpool = offer.some(function (f) { return f.toLowerCase().indexOf(SIM.SPOOL_MAPP.toLowerCase()) === 0; });
      if (iSpool && s.pc.tjanster.Spooler.status === 'Running') {
        return { ut: offer.map(function (f) { return f; }).concat(['The process cannot access the file because it is being used by another process.']) };
      }
      if (offer.some(function (f) { return /\\Windows\\System32\\drivers\\/i.test(f); })) return { ut: ['Access is denied.'] };
      offer.forEach(function (f) { delete s.pc.filer[f]; });
      if (/\\AppData\\Local\\Temp/i.test(p)) s.pc.disk.tempGB = 0.1;
      return { ut: [], andrar: true, loggtext: 'Tog bort ' + offer.length + ' fil(er) i ' + (mapp || p) + ' (del)' };
    }
  };
  K.erase = K.del;
  K.notepad = {
    kort: 'Öppnar en textfil i Anteckningar så att du kan ändra i den.', visa: ['notepad C:\\Windows\\System32\\drivers\\etc\\hosts'],
    kor: function (s, args) {
      var p = args.length ? helSokvag(s, args.join(' ')) : SIM.HOSTS_SOKVAG;
      var f = hittaFil(s.pc, p) || p;
      if (s.pc.filer[f] && s.pc.filer[f].text === undefined) return { ut: ['(den filen går inte att öppna i Anteckningar)'] };
      return { ut: [], oppna: 'anteckningar', oppnaArg: f, tagg: /hosts$/i.test(f) ? 'type hosts' : 'notepad' };
    }
  };

  // ---------- Genvägar som öppnar ett verktygsfönster ----------
  function genvag(verktyg, kort, visa) {
    return { kort: kort, visa: [visa], kor: function () { return { ut: [], oppna: verktyg }; } };
  }
  K.taskmgr = genvag('aktivitet', 'Öppnar Aktivitetshanteraren (Task Manager).', 'taskmgr');
  K['services.msc'] = genvag('tjanster', 'Öppnar fönstret Tjänster.', 'services.msc');
  K['devmgmt.msc'] = genvag('enheter', 'Öppnar Enhetshanteraren (Device Manager).', 'devmgmt.msc');
  K['ncpa.cpl'] = genvag('natverk', 'Öppnar nätverksinställningarna.', 'ncpa.cpl');
  K['lusrmgr.msc'] = genvag('anvandare', 'Öppnar Lokala användare.', 'lusrmgr.msc');
  K.eventvwr = genvag('logg', 'Öppnar Loggboken (Event Viewer).', 'eventvwr');
  K['eventvwr.msc'] = K.eventvwr;
  K.cleanmgr = genvag('lagring', 'Öppnar Diskrensning.', 'cleanmgr');
  K.control = genvag('skrivare', 'Öppnar Skrivare (control printers).', 'control printers');
  K['timedate.cpl'] = genvag('tid', 'Öppnar Datum och tid.', 'timedate.cpl');

  // ---------- Nytt i version 2 ----------
  K.klist = {
    kort: 'Visar användarens Kerberos-biljetter (inloggningen mot servrar). "klist purge" slänger dem så att nya hämtas.',
    visa: ['klist', 'klist purge'],
    kor: function (s, args) {
      var pc = s.pc;
      if ((args[0] || '').toLowerCase() === 'purge') {
        // Nya biljetter hämtas från domänkontrollanten, med kontots grupper som de ser ut NU.
        var konto = s.varld.katalog.anvandare[pc.anvandare];
        if (konto) pc.token = konto.grupper.slice();
        return { ut: ['', 'Current LogonId is 0:0x3e7a1', '\tDeleting all tickets:', '\tTicket(s) purged!', ''], andrar: true, loggtext: 'Slängde användarens Kerberos-biljetter så att nya hämtas (klist purge)' };
      }
      return { ut: ['', 'Current LogonId is 0:0x3e7a1', '', 'Cached Tickets: (2)', '',
        '#0>     Client: ' + pc.anvandare + ' @ ORESUND.LOCAL', '        Server: krbtgt/ORESUND.LOCAL @ ORESUND.LOCAL',
        '#1>     Client: ' + pc.anvandare + ' @ ORESUND.LOCAL', '        Server: cifs/FIL01.oresund.local @ ORESUND.LOCAL',
        '        Grupper i biljetten: ' + (pc.token || []).join(', '), ''] };
    }
  };
  K.displayswitch = {
    kort: 'Byter bildskärmsläge, samma som Win+P. /internal /clone /extend /external.',
    visa: ['displayswitch /clone   (duplicera)', 'displayswitch /extend   (utöka)', 'displayswitch /internal   (bara datorns skärm)'],
    kor: function (s, args) {
      var val = { '/internal': 'pc', '/clone': 'dubbla', '/extend': 'utoka', '/external': 'andra' }[(args[0] || '').toLowerCase()];
      if (!val) return { ut: ['Användning: displayswitch /internal | /clone | /extend | /external', 'Just nu: ' + SIM.SKARMLAGEN[s.pc.bildskarm.lage]], tagg: 'displayswitch' };
      var r = SIM.gor(s.varld, s.pc, 'skarm.lage', val);
      return { ut: [r.medd], andrar: true, loggtext: r.loggtext + ' (displayswitch)' };
    }
  };
  K['manage-bde'] = {
    kort: 'Visar och styr BitLocker-krypteringen. -status visar läget.',
    visa: ['manage-bde -status C:', 'manage-bde -protectors -disable C:   (pausar skyddet till nästa omstart)'],
    kor: function (s, args) {
      var b = s.pc.bitlocker; var text = args.join(' ').toLowerCase();
      if (/-protectors -disable/.test(text)) {
        var r = SIM.gor(s.varld, s.pc, 'bitlocker.pausa');
        if (!r.ok) return { ut: ['ERROR: ' + r.medd] };
        return { ut: ['BitLocker Drive Encryption: Configuration Tool', '', 'Key protectors are disabled for volume C:.'], andrar: true, loggtext: r.loggtext + ' (manage-bde)' };
      }
      return { ut: ['BitLocker Drive Encryption: Configuration Tool', '', 'Volume C: [Windows]', '',
        '    Size:                 237,00 GB',
        '    Conversion Status:    ' + (b.pa ? 'Used Space Only Encrypted' : 'Fully Decrypted'),
        '    Percentage Encrypted: ' + (b.pa ? '100,0%' : '0,0%'),
        '    Encryption Method:    ' + (b.pa ? 'XTS-AES 128' : 'None'),
        '    Protection Status:    ' + (!b.pa ? 'Protection Off' : b.pausad ? 'Protection Off (suspended)' : 'Protection On'),
        '    Key Protectors:       ' + (b.pa ? 'TPM, Numerical Password (ID ' + b.nyckelId + ')' : 'None Found')], tagg: 'manage-bde' };
    }
  };

  // ---------- cls, exit, help ----------
  K.cls = { kort: 'Tömmer skärmen.', visa: ['cls'], kor: function () { return { ut: [], rensa: true }; } };
  K.exit = { kort: 'Stänger terminalen (här töms bara skärmen).', visa: ['exit'], kor: function () { return { ut: [], rensa: true }; } };

  // Kommandona i den ordning de visas i hjälpen, grupperade efter ämne.
  SIM.KOMMANDOGRUPPER = [
    { rubrik: 'Nätverk', namn: ['ipconfig', 'ping', 'tracert', 'pathping', 'nslookup', 'arp', 'getmac', 'netstat', 'netsh'] },
    { rubrik: 'Konton, tjänster och delade mappar', namn: ['net', 'sc', 'klist'] },
    { rubrik: 'Program som körs', namn: ['tasklist', 'taskkill'] },
    { rubrik: 'Disk och systemfiler', namn: ['sfc', 'dism', 'chkdsk', 'wmic', 'robocopy'] },
    { rubrik: 'Filer och mappar', namn: ['cd', 'dir', 'type', 'del', 'notepad'] },
    { rubrik: 'Datorn', namn: ['hostname', 'whoami', 'systeminfo', 'winver', 'date', 'time', 'w32tm', 'gpupdate', 'gpresult', 'shutdown', 'displayswitch', 'manage-bde'] },
    { rubrik: 'Öppna ett verktygsfönster', namn: ['taskmgr', 'services.msc', 'devmgmt.msc', 'ncpa.cpl', 'lusrmgr.msc', 'eventvwr', 'cleanmgr', 'control'] },
    { rubrik: 'Övrigt', namn: ['help', 'cls'] }
  ];

  K.help = {
    kort: 'Visar den här listan. Skriv ett kommando följt av /? för exempel, t.ex.  ping /?',
    visa: ['help', 'ipconfig /?'],
    kor: function () {
      var ut = ['Kommandon som fungerar i simulatorn. Skriv t.ex.  ipconfig /?  för exempel.', ''];
      SIM.KOMMANDOGRUPPER.forEach(function (g) {
        ut.push('--- ' + g.rubrik + ' ---');
        g.namn.forEach(function (n) { ut.push('  ' + fyllH(n, 14) + K[n].kort); });
        ut.push('');
      });
      return { ut: ut };
    }
  };

  SIM.kommandon = K;

  // ============================================================
  //  SIM.korKommando: tar emot en rad text och kör rätt kommando.
  // ============================================================
  SIM.korKommando = function (s, rad) {
    rad = String(rad).trim();
    if (!rad) return { ut: [] };
    var kan = SIM.kanAnvandas(s.pc);
    if (!kan.ok) return { ut: [kan.orsak], blockerad: true };

    var ord = delaUpp(rad);
    var namn = ord[0].toLowerCase().replace(/\.exe$/, '');
    var args = ord.slice(1);

    // Byta enhet: "C:" eller "Z:"
    if (/^[a-z]:$/.test(namn)) {
      if (namn === 'c:') { if (s.cwd.charAt(0) !== 'C') s.cwd = 'C:\\'; return { ut: [], namn: 'cd' }; }
      return { ut: ['The system cannot find the drive specified.', '(Nätverksenheter går inte att bläddra i här. Använd  net use  för att se dem.)'], namn: 'cd' };
    }
    // "cd.." utan mellanslag fungerar i Windows, så det ska fungera här också.
    if (/^cd(\.\.|\\)/.test(namn)) { args = [ord[0].slice(2)].concat(args); namn = 'cd'; }

    var k = K[namn];
    if (!k) {
      return { ut: ['\'' + ord[0] + '\' is not recognized as an internal or external command,', 'operable program or batch file.', '', '(Skriv  help  för att se vilka kommandon som finns.)'], namn: namn, okant: true };
    }
    // Hjälp för ett enskilt kommando:  ping /?
    if (args.length && args[0] === '/?') {
      var ut = [k.kort, '', 'Exempel:'];
      k.visa.forEach(function (v) { ut.push('  ' + v); });
      return { ut: ut, namn: namn, hjalp: true };
    }
    var svar = k.kor(s, args, rad) || { ut: [] };
    SIM.tick(s.varld);
    svar.namn = namn;
    // "Taggen" används för att se vilka undersökningar spelaren gjort.
    svar.tagg = 'kmd:' + (svar.tagg || namn);
    if (svar.andrar && !svar.loggtext) svar.loggtext = 'Körde kommandot: ' + rad;
    return svar;
  };

  // Prompten, t.ex.  C:\Users\anna>
  SIM.prompt = function (s) { return s.cwd + '>'; };
})(window.SIM);
