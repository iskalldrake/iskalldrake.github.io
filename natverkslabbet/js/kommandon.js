/* ============================================================
   kommandon.js  –  terminalens kommandon
   ============================================================
   Kommandona och det de skriver ut ser ut som i Windows
   (Kommandotolken och PowerShell), på engelska. Det är så de
   ser ut på jobbet och på A+-provet.

   Ett kommando körs så här:

     var jobb = LABB.kor(dator, 'ping 8.8.8.8', skriv, klar);

   skriv(text) anropas för varje rad som ska visas, och klar()
   när kommandot är färdigt. Svaren kommer inte direkt: paketen
   måste först åka genom nätet (se motor.js). jobb.avbryt() är
   Ctrl+C.

   LABB.surfa(dator, adress, klar) är "webbläsaren".
   ============================================================ */
(function (rot) {
  'use strict';
  var LABB = rot.LABB = rot.LABB || {};
  var ip = LABB.ip;

  function fyll(text, bredd) {                       // "abc" -> "abc   " (fyller ut med mellanslag)
    text = String(text);
    while (text.length < bredd) { text += ' '; }
    return text;
  }
  function fyllVanster(text, bredd) {
    text = String(text);
    while (text.length < bredd) { text = ' ' + text; }
    return text;
  }
  function macWindows(mac) { return mac.replace(/:/g, '-'); }      // Windows skriver 02-AB-... med bindestreck
  function tidText(ms) { return ms < 1 ? '<1ms' : Math.round(ms) + 'ms'; }

  /* Delar upp raden i ord: 'ping -n 2 8.8.8.8' -> ['ping', '-n', '2', '8.8.8.8'] */
  function ord(rad) { return rad.trim().split(/\s+/).filter(function (o) { return o; }); }

  var HJALP = [
    'ipconfig              din IP-adress, mask och gateway',
    'ipconfig /all         samma, plus MAC-adress, DHCP och DNS-servrar',
    'ipconfig /release     lämna tillbaka adressen du fått av DHCP',
    'ipconfig /renew       be DHCP-servern om en adress igen',
    'ipconfig /flushdns    töm minnet av namn som redan slagits upp',
    'ipconfig /displaydns  visa det minnet',
    'ping <mål>            svarar den? (-n 2 = bara två försök)',
    'tracert <mål>         vilka routrar går vägen genom?',
    'nslookup <namn>       fråga DNS-servern vilken IP-adress ett namn har',
    'nslookup <namn> <server>   fråga en annan DNS-server',
    'arp -a                vilka MAC-adresser datorn har lärt sig (arp -d tömmer)',
    'route print           datorns routingtabell',
    'tnc <mål> -port 443   är TCP-porten öppen? (Test-NetConnection)',
    'curl <adress>         hämta en webbsida',
    'netstat -an           vilka portar lyssnar på den här datorn?',
    'type hosts            visa hosts-filen (C:\\Windows\\System32\\drivers\\etc\\hosts)',
    'getmac, hostname, cls'
  ];

  var KOMMANDON = {};

  /* ---------------- ipconfig ---------------- */

  function ipconfigKort(dator, alla) {
    var gr = dator.granssnitt[0], rader = [];
    var lank = dator.lank(gr);
    rader.push('', 'Windows IP Configuration', '');
    if (alla) {
      rader.push('   Host Name . . . . . . . . . . . . : ' + dator.namn);
      rader.push('   Node Type . . . . . . . . . . . . : Hybrid');
      rader.push('');
    }
    rader.push('', 'Ethernet adapter ' + gr.namn + ':', '');
    if (!lank) {
      rader.push('   Media State . . . . . . . . . . . : Media disconnected');
      rader.push('   Connection-specific DNS Suffix  . :');
      if (alla) {
        rader.push('   Physical Address. . . . . . . . . : ' + macWindows(gr.mac));
        rader.push('   DHCP Enabled. . . . . . . . . . . : ' + (dator.dhcpKlient ? 'Yes' : 'No'));
      }
      rader.push('');
      return rader;
    }
    rader.push('   Connection-specific DNS Suffix  . :');
    if (alla) {
      rader.push('   Description . . . . . . . . . . . : Intel(R) Ethernet Connection');
      rader.push('   Physical Address. . . . . . . . . : ' + macWindows(gr.mac));
      rader.push('   DHCP Enabled. . . . . . . . . . . : ' + (dator.dhcpKlient ? 'Yes' : 'No'));
      rader.push('   Autoconfiguration Enabled . . . . : Yes');
    }
    if (gr.ip) {
      var apipa = ip.sort(gr.ip) === 'apipa';
      rader.push((apipa ? '   Autoconfiguration IPv4 Address. . : ' : '   IPv4 Address. . . . . . . . . . . : ') + gr.ip
                 + (alla ? '(Preferred)' : '') + (dator.konflikt ? '(Duplicate)' : ''));
      rader.push('   Subnet Mask . . . . . . . . . . . : ' + gr.mask);
    }
    rader.push('   Default Gateway . . . . . . . . . : ' + (dator.gateway || ''));
    if (alla) {
      if (dator.dhcpKlient && dator.dhcp.lage === 'bunden') {
        rader.push('   DHCP Server . . . . . . . . . . . : ' + dator.dhcp.server);
      }
      rader.push('   DNS Servers . . . . . . . . . . . : ' + (dator.dns[0] || ''));
      dator.dns.slice(1).forEach(function (server) { rader.push('                                       ' + server); });
    }
    rader.push('');
    return rader;
  }

  KOMMANDON.ipconfig = function (dator, arg, jobb) {
    var flagga = (arg[0] || '').toLowerCase(), nat = dator.nat, gr = dator.granssnitt[0];
    if (!flagga || flagga === '/all') {
      ipconfigKort(dator, flagga === '/all').forEach(jobb.skriv);
      return jobb.klar();
    }
    if (flagga === '/flushdns') {
      dator.dnsCache = {};
      ['', 'Windows IP Configuration', '', 'Successfully flushed the DNS Resolver Cache.', ''].forEach(jobb.skriv);
      return jobb.klar();
    }
    if (flagga === '/displaydns') {
      jobb.skriv(''); jobb.skriv('Windows IP Configuration'); jobb.skriv('');
      // Windows lägger in raderna från hosts-filen i cachen direkt. De ligger kvar även efter /flushdns.
      var hosts = Object.keys(dator.hosts || {});
      hosts.forEach(function (n) {
        jobb.skriv('    ' + n);
        jobb.skriv('    ----------------------------------------');
        jobb.skriv('    Record Name . . . . . : ' + n);
        jobb.skriv('    Record Type . . . . . : 1');
        jobb.skriv('    Section . . . . . . . : Answer');
        jobb.skriv('    A (Host) Record . . . : ' + dator.hosts[n] + '      (från hosts-filen)');
        jobb.skriv('');
      });
      var namn = Object.keys(dator.dnsCache).filter(function (n) { return hosts.indexOf(n) === -1; });
      if (!namn.length && !hosts.length) { jobb.skriv('    (the cache is empty)'); }
      namn.forEach(function (n) {
        jobb.skriv('    ' + n);
        jobb.skriv('    ----------------------------------------');
        jobb.skriv('    Record Name . . . . . : ' + n);
        jobb.skriv('    Record Type . . . . . : 1');
        jobb.skriv('    A (Host) Record . . . : ' + dator.dnsCache[n]);
        jobb.skriv('');
      });
      return jobb.klar();
    }
    if (flagga === '/release' || flagga === '/renew') {
      if (!dator.dhcpKlient) {
        ['', 'Windows IP Configuration', '',
         'The operation failed as no adapter is in the state permissible for', 'this operation.', ''].forEach(jobb.skriv);
        return jobb.klar();
      }
      if (!dator.lank(gr)) {
        ['', 'Windows IP Configuration', '', 'No operation can be performed on ' + gr.namn + ' while it has its media disconnected.', '']
          .forEach(jobb.skriv);
        return jobb.klar();
      }
      if (flagga === '/release') {
        dator.dhcpSlapp();
        nat.timer(8, function () { ipconfigKort(dator, false).forEach(jobb.skriv); jobb.klar(); });
        return;
      }
      dator.dhcpStart(function (resultat) {
        if (jobb.avbruten) { return; }
        if (resultat.fel === 'apipa') {
          ['', 'Windows IP Configuration', '',
           'An error occurred while renewing interface ' + gr.namn + ' : unable to contact your DHCP server. Request has timed out.']
            .forEach(jobb.skriv);
        }
        ipconfigKort(dator, false).forEach(jobb.skriv);
        jobb.klar();
      });
      return;
    }
    jobb.skriv('Error: unrecognized or incomplete command line.');
    jobb.klar();
  };

  /* ---------------- ping ---------------- */

  /* Gör om namn till adress innan ping och tracert. svar(ipadress) eller svar(null) om namnet inte gick att slå upp. */
  function hittaMal(dator, mal, jobb, svar) {
    if (ip.giltig(mal)) { svar(mal); return; }
    dator.slaUpp(mal, {}, function (resultat) {
      if (jobb.avbruten) { return; }
      svar(resultat.ip || null);
    });
  }

  function pingRad(resultat, mal) {
    if (resultat.svar === 'reply') { return 'Reply from ' + resultat.fran + ': bytes=32 time' + (resultat.ms < 1 ? '<1ms' : '=' + Math.round(resultat.ms) + 'ms') + ' TTL=' + resultat.ttl; }
    if (resultat.svar === 'timeout') { return 'Request timed out.'; }
    if (resultat.svar === 'ttl') { return 'Reply from ' + resultat.fran + ': TTL expired in transit.'; }
    if (resultat.svar === 'unreachable') { return 'Reply from ' + resultat.fran + ': Destination ' + (resultat.kod === 'net' ? 'net' : 'host') + ' unreachable.'; }
    if (resultat.kod === 'arp') { return 'Reply from ' + resultat.fran + ': Destination host unreachable.'; }
    return 'PING: transmit failed. General failure. ';
  }

  KOMMANDON.ping = function (dator, arg, jobb) {
    var antal = 4, mal = null, i;
    for (i = 0; i < arg.length; i++) {
      if (arg[i].toLowerCase() === '-n' && arg[i + 1]) { antal = Math.max(1, Math.min(20, parseInt(arg[i + 1], 10) || 4)); i++; }
      else if (arg[i].charAt(0) !== '-') { mal = arg[i]; }
    }
    if (!mal) {
      jobb.skriv('Usage: ping [-n count] target_name');
      return jobb.klar();
    }
    hittaMal(dator, mal, jobb, function (adress) {
      if (!adress) {
        jobb.skriv('Ping request could not find host ' + mal + '. Please check the name and try again.');
        return jobb.klar();
      }
      jobb.skriv('');
      jobb.skriv('Pinging ' + (adress === mal ? adress : mal + ' [' + adress + ']') + ' with 32 bytes of data:');
      var svar = [], skickade = 0;
      function sammanfatta() {
        var tider = svar.filter(function (r) { return r.svar === 'reply'; }).map(function (r) { return r.ms < 1 ? 0 : Math.round(r.ms); });
        // Windows räknar även "Destination host unreachable" som ett mottaget svar. Det är förvirrande men sant.
        var mottagna = svar.filter(function (r) { return r.svar !== 'timeout' && !(r.svar === 'fel' && r.kod !== 'arp'); }).length;
        var forlorade = skickade - mottagna;
        jobb.skriv('');
        jobb.skriv('Ping statistics for ' + adress + ':');
        jobb.skriv('    Packets: Sent = ' + skickade + ', Received = ' + mottagna + ', Lost = ' + forlorade
                   + ' (' + Math.round(100 * forlorade / Math.max(1, skickade)) + '% loss),');
        if (tider.length) {
          jobb.skriv('Approximate round trip times in milli-seconds:');
          jobb.skriv('    Minimum = ' + Math.min.apply(null, tider) + 'ms, Maximum = ' + Math.max.apply(null, tider) + 'ms, Average = '
                     + Math.round(tider.reduce(function (a, b) { return a + b; }, 0) / tider.length) + 'ms');
        }
        jobb.klar();
      }
      function nasta() {
        if (jobb.avbruten) { return; }
        if (skickade >= antal) { return sammanfatta(); }
        skickade++;
        dator.ping(adress, {}, function (resultat) {
          if (jobb.avbruten) { return; }
          svar.push(resultat);
          jobb.skriv(pingRad(resultat, adress));
          dator.nat.timer(2, nasta);
        });
      }
      jobb.vidAvbrott = function () { if (skickade) { sammanfatta(); } };
      nasta();
    });
  };

  /* ---------------- tracert ---------------- */

  KOMMANDON.tracert = function (dator, arg, jobb) {
    var mal = arg.filter(function (a) { return a.charAt(0) !== '-'; })[0];
    if (!mal) {
      jobb.skriv('Usage: tracert target_name');
      return jobb.klar();
    }
    hittaMal(dator, mal, jobb, function (adress) {
      if (!adress) {
        jobb.skriv('Unable to resolve target system name ' + mal + '.');
        return jobb.klar();
      }
      jobb.skriv('');
      jobb.skriv('Tracing route to ' + (adress === mal ? adress : mal + ' [' + adress + ']'));
      jobb.skriv('over a maximum of 30 hops:');
      jobb.skriv('');
      var tysta = 0;
      function hopp(ttl) {
        if (jobb.avbruten) { return; }
        if (ttl > 30) { jobb.skriv(''); jobb.skriv('Trace complete.'); return jobb.klar(); }
        dator.ping(adress, { ttl: ttl }, function (r) {
          if (jobb.avbruten) { return; }
          var nr = fyllVanster(ttl, 3) + '  ';
          if (r.svar === 'reply' || r.svar === 'ttl') {
            var tid = fyllVanster(r.ms < 1 ? '<1 ms' : Math.round(r.ms) + ' ms', 7);
            jobb.skriv(nr + tid + '  ' + tid + '  ' + tid + '  ' + r.fran);
            tysta = 0;
            if (r.svar === 'reply') { jobb.skriv(''); jobb.skriv('Trace complete.'); return jobb.klar(); }
          } else if (r.svar === 'unreachable') {
            jobb.skriv(nr + r.fran + '  reports: Destination ' + (r.kod === 'net' ? 'net' : 'host') + ' unreachable.');
            jobb.skriv(''); jobb.skriv('Trace complete.');
            return jobb.klar();
          } else if (r.svar === 'fel' && r.kod !== 'arp') {
            jobb.skriv('Transmit error: code 1231.');
            jobb.skriv(''); jobb.skriv('Trace complete.');
            return jobb.klar();
          } else if (r.svar === 'fel') {
            jobb.skriv(nr + r.fran + '  reports: Destination host unreachable.');
            jobb.skriv(''); jobb.skriv('Trace complete.');
            return jobb.klar();
          } else {
            jobb.skriv(nr + '    *        *        *     Request timed out.');
            tysta++;
            if (tysta >= 4) {                 // det riktiga tracert fortsätter till 30. Vi avbryter som med Ctrl+C.
              jobb.skriv('^C');
              return jobb.klar();
            }
          }
          dator.nat.timer(1, function () { hopp(ttl + 1); });
        });
      }
      hopp(1);
    });
  };

  /* ---------------- nslookup ---------------- */

  KOMMANDON.nslookup = function (dator, arg, jobb) {
    var namn = arg[0], server = arg[1];
    if (!namn) {
      jobb.skriv('Usage: nslookup name [server]');
      return jobb.klar();
    }
    if (server && !ip.giltig(server)) {
      jobb.skriv('*** Can\'t find server address for \'' + server + '\': write the IP address of the DNS server');
      return jobb.klar();
    }
    var fragad = server || dator.dns[0];
    if (!fragad) {
      jobb.skriv('*** Default servers are not available');
      jobb.skriv('Server:  UnKnown');
      jobb.skriv('Address:  127.0.0.1');
      jobb.skriv('');
      jobb.skriv('*** UnKnown can\'t find ' + namn + ': No response from server');
      return jobb.klar();
    }
    // nslookup frågar alltid DNS-servern. Den tittar inte i cachen och inte i hosts-filen.
    dator.slaUpp(namn, { server: server || undefined, utanCache: true, utanHosts: true }, function (r) {
      if (jobb.avbruten) { return; }
      var visad = r.server || fragad;
      if (r.fel === 'timeout' || r.fel === 'ingen-dns') {
        jobb.skriv('DNS request timed out.');
        jobb.skriv('    timeout was 2 seconds.');
        jobb.skriv('Server:  UnKnown');
        jobb.skriv('Address:  ' + visad);
        jobb.skriv('');
        jobb.skriv('DNS request timed out.');
        jobb.skriv('    timeout was 2 seconds.');
        jobb.skriv('*** Request to UnKnown timed-out');
        return jobb.klar();
      }
      jobb.skriv('Server:  UnKnown');
      jobb.skriv('Address:  ' + visad);
      jobb.skriv('');
      if (r.fel === 'nxdomain') {
        jobb.skriv('*** UnKnown can\'t find ' + namn + ': Non-existent domain');
      } else {
        jobb.skriv('Non-authoritative answer:');
        if (r.kanon) {
          // Namnet var ett alias (CNAME). Windows visar det riktiga namnet först och aliaset sist.
          jobb.skriv('Name:    ' + r.kanon);
          jobb.skriv('Address:  ' + r.ip);
          jobb.skriv('Aliases:  ' + namn);
        } else {
          jobb.skriv('Name:    ' + namn);
          jobb.skriv('Address:  ' + r.ip);
        }
        jobb.skriv('');
      }
      jobb.klar();
    });
  };

  /* ---------------- arp, route, getmac, hostname ---------------- */

  KOMMANDON.arp = function (dator, arg, jobb) {
    var gr = dator.granssnitt[0], flagga = (arg[0] || '').toLowerCase();
    if (flagga === '-d') {
      gr.arp = {};
      return jobb.klar();
    }
    if (flagga !== '-a' && flagga !== '-g') {
      jobb.skriv('Displays and modifies the IP-to-Physical address translation tables.');
      jobb.skriv('');
      jobb.skriv('ARP -a     Displays current ARP entries.');
      jobb.skriv('ARP -d     Deletes all entries.');
      return jobb.klar();
    }
    var tabell = dator.arpTabell(gr);
    var adresser = Object.keys(tabell);
    if (!gr.ip || !dator.lank(gr) || !adresser.length) {
      jobb.skriv('No ARP Entries Found.');
      return jobb.klar();
    }
    jobb.skriv('');
    jobb.skriv('Interface: ' + gr.ip + ' --- 0x4');
    jobb.skriv('  Internet Address      Physical Address      Type');
    adresser.sort(function (a, b) { return ip.tillTal(a) - ip.tillTal(b); }).forEach(function (adress) {
      jobb.skriv('  ' + fyll(adress, 22) + fyll(macWindows(tabell[adress].mac).toLowerCase(), 22) + 'dynamic');
    });
    if (ip.giltigMask(gr.mask)) { jobb.skriv('  ' + fyll(ip.broadcast(gr.ip, gr.mask), 22) + fyll('ff-ff-ff-ff-ff-ff', 22) + 'static'); }
    jobb.skriv('');
    jobb.klar();
  };

  KOMMANDON.route = function (dator, arg, jobb) {
    if ((arg[0] || '').toLowerCase() !== 'print') {
      jobb.skriv('Usage: route print');
      return jobb.klar();
    }
    jobb.skriv('===========================================================================');
    jobb.skriv('IPv4 Route Table');
    jobb.skriv('===========================================================================');
    jobb.skriv('Active Routes:');
    jobb.skriv('Network Destination        Netmask          Gateway       Interface');
    var rader = dator.routingtabell();
    rader.sort(function (a, b) { return ip.prefixFranMask(a.mask) - ip.prefixFranMask(b.mask); });
    rader.forEach(function (rad) {
      jobb.skriv(fyllVanster(rad.nat, 17) + fyllVanster(rad.mask, 19) + fyllVanster(rad.via || 'On-link', 17) + fyllVanster(rad.gr.ip, 16));
    });
    jobb.skriv(fyllVanster('127.0.0.0', 17) + fyllVanster('255.0.0.0', 19) + fyllVanster('On-link', 17) + fyllVanster('127.0.0.1', 16));
    jobb.skriv('===========================================================================');
    jobb.klar();
  };

  KOMMANDON.getmac = function (dator, arg, jobb) {
    jobb.skriv('');
    jobb.skriv('Physical Address    Transport Name');
    jobb.skriv('=================== ==========================================================');
    dator.granssnitt.forEach(function (gr) {
      jobb.skriv(fyll(macWindows(gr.mac), 20) + (dator.lank(gr) ? '\\Device\\Tcpip_{' + gr.namn + '}' : 'Media disconnected'));
    });
    jobb.klar();
  };

  /* ---------------- netstat: vilka portar lyssnar på den här datorn? (v2) ---------------- */

  KOMMANDON.netstat = function (dator, arg, jobb) {
    var flaggor = arg.join('').toLowerCase().replace(/[-\/]/g, '');
    jobb.skriv('');
    jobb.skriv('Active Connections');
    jobb.skriv('');
    jobb.skriv('  Proto  Local Address          Foreign Address        State');
    if (flaggor.indexOf('a') === -1) {
      // Utan -a visas bara pågående anslutningar. I labbet är de så korta att de aldrig syns här.
      jobb.skriv('');
      jobb.skriv('(Skriv netstat -an för att se vilka portar som lyssnar.)');
      return jobb.klar();
    }
    LABB.lyssnar(dator).forEach(function (t) {
      var lokal = '0.0.0.0:' + t.port;
      jobb.skriv('  ' + fyll(t.proto, 7) + fyll(lokal, 23) + fyll(t.proto === 'TCP' ? '0.0.0.0:0' : '*:*', 23) + (t.proto === 'TCP' ? 'LISTENING' : ''));
    });
    jobb.skriv('');
    jobb.klar();
  };

  /* ---------------- type: visa en textfil (v2) ---------------- */

  /* I labbet finns bara en fil som går att läsa: hosts-filen. Den ändrar du under Inställningar. */
  function hostsText(dator) {
    var rader = [
      '# Copyright (c) 1993-2009 Microsoft Corp.',
      '#',
      '# This is a sample HOSTS file used by Microsoft TCP/IP for Windows.',
      '#',
      '# This file contains the mappings of IP addresses to host names. Each',
      '# entry should be kept on an individual line. The IP address should',
      '# be placed in the first column followed by the corresponding host name.',
      '#',
      '# localhost name resolution is handled within DNS itself.',
      '#	127.0.0.1       localhost',
      '#	::1             localhost'
    ];
    Object.keys(dator.hosts || {}).forEach(function (n) { rader.push(fyll(dator.hosts[n], 16) + n); });
    return rader;
  }

  KOMMANDON.type = KOMMANDON.cat = KOMMANDON.more = KOMMANDON.notepad = function (dator, arg, jobb) {
    var fil = (arg.join(' ') || '').replace(/"/g, '');
    if (!fil) { jobb.skriv('The syntax of the command is incorrect.'); return jobb.klar(); }
    if (!/(^|[\\\/])hosts$/i.test(fil)) {
      jobb.skriv('The system cannot find the file specified.');
      jobb.skriv('(I labbet finns bara hosts-filen: type C:\\Windows\\System32\\drivers\\etc\\hosts, eller bara type hosts.)');
      return jobb.klar();
    }
    hostsText(dator).forEach(jobb.skriv);
    jobb.skriv('');
    jobb.skriv('(Ändra filen under fliken Inställningar, rutan "hosts-filen".)');
    jobb.klar();
  };

  KOMMANDON.hostname = function (dator, arg, jobb) { jobb.skriv(dator.namn); jobb.klar(); };

  KOMMANDON.help = function (dator, arg, jobb) {
    jobb.skriv('Kommandon i labbet:');
    jobb.skriv('');
    HJALP.forEach(function (rad) { jobb.skriv('  ' + rad); });
    jobb.skriv('');
    jobb.skriv('Pil upp hämtar förra kommandot. Ctrl+C avbryter.');
    jobb.klar();
  };

  /* ---------------- Test-NetConnection: är porten öppen? ---------------- */

  KOMMANDON['test-netconnection'] = KOMMANDON.tnc = function (dator, arg, jobb) {
    var mal = null, port = null, i;
    for (i = 0; i < arg.length; i++) {
      if (/^-(port|p)$/i.test(arg[i]) && arg[i + 1]) { port = parseInt(arg[i + 1], 10); i++; }
      else if (/^-computername$/i.test(arg[i]) && arg[i + 1]) { mal = arg[i + 1]; i++; }
      else if (arg[i].charAt(0) !== '-') { mal = arg[i]; }
    }
    if (!mal) {
      jobb.skriv('Usage: tnc target -port 443');
      return jobb.klar();
    }
    var gr = dator.granssnitt[0];
    hittaMal(dator, mal, jobb, function (adress) {
      if (!adress) {
        jobb.skriv('WARNING: Name resolution of ' + mal + ' failed');
        jobb.skriv('');
        jobb.skriv('ComputerName   : ' + mal);
        jobb.skriv('RemoteAddress  :');
        jobb.skriv('PingSucceeded  : False');
        return jobb.klar();
      }
      function visa(rader) {
        jobb.skriv('');
        var bredd = Math.max.apply(null, rader.map(function (rad) { return rad[0].length; })) + 1;
        rader.forEach(function (rad) { jobb.skriv(fyll(rad[0], bredd) + ': ' + rad[1]); });
        jobb.skriv('');
        jobb.klar();
      }
      if (!port) {
        dator.ping(adress, {}, function (r) {
          if (jobb.avbruten) { return; }
          if (r.svar !== 'reply') { jobb.skriv('WARNING: Ping to ' + adress + ' failed with status: ' + (r.svar === 'timeout' ? 'TimedOut' : 'DestinationHostUnreachable')); }
          visa([['ComputerName', mal], ['RemoteAddress', adress], ['InterfaceAlias', gr.namn], ['SourceAddress', gr.ip],
                ['PingSucceeded', r.svar === 'reply' ? 'True' : 'False'],
                ['PingReplyDetails (RTT)', (r.svar === 'reply' ? Math.round(r.ms) : 0) + ' ms']]);
        });
        return;
      }
      dator.tcpFraga(adress, port, null, function (r) {
        if (jobb.avbruten) { return; }
        var oppen = !r.fel;
        if (!oppen) { jobb.skriv('WARNING: TCP connect to (' + adress + ' : ' + port + ') failed'); }
        visa([['ComputerName', mal], ['RemoteAddress', adress], ['RemotePort', port], ['InterfaceAlias', gr.namn],
              ['SourceAddress', gr.ip], ['TcpTestSucceeded', oppen ? 'True' : 'False']]);
      });
    });
  };

  /* ---------------- Webben: curl och webbläsaren ---------------- */

  /* "https://www.exempel.se/sida" -> {schema, host, port, sokvag}. Utan schema antas https, som i en webbläsare. */
  function tolkaAdress(text, standard) {
    var m = String(text).trim().match(/^(?:(https?):\/\/)?([^\/:\s]+)(?::(\d+))?(\/.*)?$/i);
    if (!m) { return null; }
    var schema = (m[1] || standard || 'https').toLowerCase();
    return { schema: schema, host: m[2].toLowerCase(), port: m[3] ? parseInt(m[3], 10) : (schema === 'http' ? 80 : 443), sokvag: m[4] || '/' };
  }

  /* Hämtar en webbsida. klar({ok: true, titel, text, ms, adress, ip}) eller klar({fel: kod, text}).
     Felkoderna är de som Chrome och Edge visar. */
  LABB.surfa = function (dator, adresstext, klar, standard) {
    var adress = tolkaAdress(adresstext, standard), gr = dator.granssnitt[0];
    if (!adress) { dator.nat.timer(1, function () { klar({ fel: 'ERR_INVALID_URL', text: 'Adressen går inte att tolka.' }); }); return; }
    if (!dator.lank(gr)) {
      dator.nat.timer(1, function () { klar({ fel: 'ERR_INTERNET_DISCONNECTED', text: 'Datorn har ingen nätverksanslutning.', adress: adress }); });
      return;
    }
    dator.slaUpp(adress.host, {}, function (namn) {
      if (!namn.ip) {
        klar({ fel: 'DNS_PROBE_FINISHED_' + (namn.fel === 'nxdomain' ? 'NXDOMAIN' : 'NO_INTERNET'), adress: adress,
               text: namn.fel === 'nxdomain' ? 'DNS-servern säger att namnet inte finns.' : 'Ingen DNS-server svarade, så namnet gick inte att slå upp.' });
        return;
      }
      dator.tcpFraga(namn.ip, adress.port, { host: adress.host, sokvag: adress.sokvag }, function (r) {
        if (r.fel === 'refused') { klar({ fel: 'ERR_CONNECTION_REFUSED', text: 'Servern svarar, men porten är stängd.', adress: adress, ip: namn.ip }); return; }
        if (r.fel === 'timeout') { klar({ fel: 'ERR_CONNECTION_TIMED_OUT', text: 'Inget svar. Servern är nere, eller något på vägen stoppar trafiken.', adress: adress, ip: namn.ip }); return; }
        if (r.fel) { klar({ fel: 'ERR_ADDRESS_UNREACHABLE', text: 'Det finns ingen väg till servern.', adress: adress, ip: namn.ip }); return; }
        var svar = r.svar || {};
        if (svar.status !== 200) { klar({ fel: 'HTTP ERROR ' + (svar.status || 500), text: svar.text || '', adress: adress, ip: namn.ip }); return; }
        klar({ ok: true, titel: svar.titel, text: svar.text, ms: r.ms, adress: adress, ip: namn.ip });
      });
    });
  };

  KOMMANDON.curl = function (dator, arg, jobb) {
    var mal = arg.filter(function (a) { return a.charAt(0) !== '-'; })[0];
    if (!mal) {
      jobb.skriv('curl: try \'curl http://www.exempel.se\'');
      return jobb.klar();
    }
    LABB.surfa(dator, mal, function (r) {
      if (jobb.avbruten) { return; }
      var host = r.adress ? r.adress.host : mal, port = r.adress ? r.adress.port : 80;
      if (r.ok) {
        jobb.skriv('<html><head><title>' + r.titel + '</title></head>');
        jobb.skriv('<body>' + r.text + '</body></html>');
      } else if (/^DNS/.test(r.fel)) {
        jobb.skriv('curl: (6) Could not resolve host: ' + host);
      } else if (r.fel === 'ERR_CONNECTION_REFUSED') {
        jobb.skriv('curl: (7) Failed to connect to ' + host + ' port ' + port + ': Connection refused');
      } else if (r.fel === 'ERR_CONNECTION_TIMED_OUT') {
        jobb.skriv('curl: (28) Failed to connect to ' + host + ' port ' + port + ' after 21000 ms: Timed out');
      } else if (/^HTTP/.test(r.fel)) {
        jobb.skriv('curl: (22) The requested URL returned error: ' + r.fel.replace('HTTP ERROR ', ''));
      } else {
        jobb.skriv('curl: (7) Failed to connect to ' + host + ' port ' + port + ': No route to host');
      }
      jobb.klar();
    }, 'http');
  };

  /* ---------------- Köra ett kommando ---------------- */

  /* Kör en rad. Ger ett jobb med avbryt(). skriv(text) får en rad i taget, klar() anropas på slutet. */
  LABB.kor = function (dator, rad, skriv, klar) {
    var delar = ord(rad);
    var jobb = {
      avbruten: false, fardigt: false, vidAvbrott: null,
      skriv: function (text) { if (!jobb.fardigt) { skriv(text); } },
      klar: function () { if (!jobb.fardigt) { jobb.fardigt = true; if (klar) { klar(); } } },
      avbryt: function () {
        if (jobb.fardigt) { return; }
        jobb.avbruten = true;
        skriv('^C');
        if (jobb.vidAvbrott) { jobb.avbruten = false; var f = jobb.vidAvbrott; jobb.vidAvbrott = null; f(); jobb.avbruten = true; }
        jobb.klar();
      }
    };
    if (!delar.length) { jobb.klar(); return jobb; }
    var namn = delar[0].toLowerCase().replace(/\.exe$/, '');
    if (namn === 'ipconfig/all') { namn = 'ipconfig'; delar.splice(1, 0, '/all'); }    // vanlig felskrivning som Windows godtar
    var m = namn.match(/^(ipconfig)(\/.+)$/);
    if (m) { namn = m[1]; delar.splice(1, 0, m[2]); }
    if (namn === 'traceroute') { namn = 'tracert'; }
    if (namn === 'cls' || namn === 'clear') { jobb.rensa = true; jobb.klar(); return jobb; }
    var funktion = KOMMANDON[namn];
    if (!funktion) {
      jobb.skriv('\'' + delar[0] + '\' is not recognized as an internal or external command,');
      jobb.skriv('operable program or batch file.');
      jobb.skriv('(Skriv help för att se vilka kommandon som finns i labbet.)');
      jobb.klar();
      return jobb;
    }
    funktion(dator, delar.slice(1), jobb);
    return jobb;
  };

  /* Kör ett kommando och sedan nätet tills kommandot är klart. Ger allt som skrevs ut som en text.
     Används av testerna och när ett uppdrag kontrolleras. */
  LABB.korDirekt = function (dator, rad) {
    var rader = [], fardig = false;
    LABB.kor(dator, rad, function (text) { rader.push(text); }, function () { fardig = true; });
    dator.nat.korKlart(function () { return fardig; });
    return rader.join('\n');
  };

  LABB.kommandonamn = function () { return Object.keys(KOMMANDON).sort(); };
  LABB.tolkaAdress = tolkaAdress;
  LABB.tidText = tidText;
})(typeof window !== 'undefined' ? window : globalThis);
