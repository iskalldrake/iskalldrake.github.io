// ============================================================
//  natverk.js  –  hur nätverket "tänker"
// ============================================================
//  Här finns reglerna för hur datorerna når varandra:
//
//    natKonfig   – vilken IP-adress har datorn just nu?
//    dhcpFornya  – be routern om en IP-adress (DHCP)
//    kanNa       – går det att nå en viss IP-adress? (ping)
//    slaUpp      – gör om ett namn till en IP-adress (DNS)
//    surfa       – öppna en webbsida i webbläsaren
//
//  Reglerna följer samma ordning som minnesregeln
//  "Cats Always Love Getting Into Nests":
//  Cable -> Address -> Loopback -> Gateway -> Internet -> Name (DNS)
// ============================================================

(function (SIM) {
  'use strict';

  // ---------- Små hjälpfunktioner för IP-adresser ----------

  // Är texten en giltig IPv4-adress, till exempel "192.168.10.1"?
  SIM.giltigIp = function (ip) {
    if (typeof ip !== 'string') return false;
    var delar = ip.trim().split('.');
    if (delar.length !== 4) return false;
    for (var i = 0; i < 4; i++) {
      if (!/^\d{1,3}$/.test(delar[i])) return false;
      if (Number(delar[i]) > 255) return false;
    }
    return true;
  };

  // Gör om "192.168.10.1" till ett enda stort tal, så att vi kan räkna med det.
  SIM.ipTal = function (ip) {
    var d = ip.split('.').map(Number);
    return ((d[0] * 256 + d[1]) * 256 + d[2]) * 256 + d[3];
  };

  // Ligger två adresser på samma nät? Nätmasken bestämmer hur stor
  // del av adressen som är "nätet". Med 255.255.255.0 måste de tre
  // första talen vara lika.
  SIM.sammaNat = function (ip1, ip2, mask) {
    if (!SIM.giltigIp(ip1) || !SIM.giltigIp(ip2) || !SIM.giltigIp(mask)) return false;
    var a = ip1.split('.').map(Number);
    var b = ip2.split('.').map(Number);
    var m = mask.split('.').map(Number);
    for (var i = 0; i < 4; i++) {
      if ((a[i] & m[i]) !== (b[i] & m[i])) return false;
    }
    return true;
  };

  // APIPA-adressen (169.254.x.y) som Windows hittar på själv när
  // ingen DHCP-server svarar. Vi räknar fram den från MAC-adressen.
  function apipaAdress(mac) {
    var d = mac.split('-');
    var x = parseInt(d[4], 16) || 1;
    var y = parseInt(d[5], 16) || 1;
    if (x === 0) x = 1;
    if (y === 0 || y === 255) y = 77;
    return '169.254.' + x + '.' + y;
  }

  // ----------------------------------------------------------
  //  natKonfig: vad har datorn för nätverksinställningar JUST NU?
  //  Svaret har ett "tillstand":
  //    'av'           datorn är avstängd
  //    'inaktiverad'  nätverkskortet är avstängt i Windows
  //    'frankopplad'  kabeln är ur (Media disconnected)
  //    'ingenIp'      ingen adress alls (t.ex. efter ipconfig /release)
  //    'apipa'        169.254.x.x, ingen DHCP-server svarade
  //    'ok'           datorn har en riktig adress
  // ----------------------------------------------------------
  SIM.natKonfig = function (pc) {
    var nic = pc.nic;
    var tom = { ip: '', mask: '', gateway: '', dns: [], dhcp: nic.dhcp };
    function svar(tillstand, extra) {
      var k = { tillstand: tillstand };
      var kalla = extra || tom;
      for (var n in tom) k[n] = (n in kalla) ? kalla[n] : tom[n];
      k.dhcp = nic.dhcp;
      return k;
    }
    if (!pc.pa) return svar('av');
    if (!nic.aktiverad) return svar('inaktiverad');
    if (!nic.kabel) return svar('frankopplad');

    // Vilka DNS-servrar gäller? Automatiskt (från DHCP) eller inskrivna för hand.
    var dns;
    if (nic.dnsAuto && nic.dhcp) dns = nic.lease ? nic.lease.dns.slice() : [];
    else dns = nic.statisk.dns.filter(SIM.giltigIp);

    if (nic.dhcp) {
      if (nic.slappt) return svar('ingenIp', { dns: dns });
      if (nic.lease) {
        return svar('ok', { ip: nic.lease.ip, mask: nic.lease.mask, gateway: nic.lease.gateway, dns: dns });
      }
      return svar('apipa', { ip: apipaAdress(nic.mac), mask: '255.255.0.0', gateway: '', dns: dns });
    }
    // Statisk adress (inskriven för hand)
    if (!SIM.giltigIp(nic.statisk.ip) || !SIM.giltigIp(nic.statisk.mask)) return svar('ingenIp', { dns: dns });
    return svar('ok', {
      ip: nic.statisk.ip, mask: nic.statisk.mask,
      gateway: SIM.giltigIp(nic.statisk.gateway) ? nic.statisk.gateway : '', dns: dns
    });
  };

  // ----------------------------------------------------------
  //  Alla prylar på kontorsnätet och vilken adress de har just nu.
  // ----------------------------------------------------------
  SIM.lanEnheter = function (varld) {
    var lista = [
      { enhet: varld.router, ip: varld.router.ip, svarar: varld.router.pa },
      { enhet: varld.server, ip: varld.server.ip, svarar: varld.server.pa },
      { enhet: varld.skrivare, ip: varld.skrivare.ip, svarar: varld.skrivare.pa }
    ];
    Object.keys(varld.pcs).forEach(function (namn) {
      var pc = varld.pcs[namn];
      var k = SIM.natKonfig(pc);
      if (k.tillstand === 'ok' || k.tillstand === 'apipa') lista.push({ enhet: pc, ip: k.ip, svarar: true });
    });
    varld.ovriga.forEach(function (e) { lista.push({ enhet: e, ip: e.ip, svarar: e.pa }); });
    return lista;
  };

  // Vilka påslagna enheter (utom "utom") har den här adressen?
  SIM.hittaLan = function (varld, ip, utom) {
    return SIM.lanEnheter(varld).filter(function (r) {
      return r.ip === ip && r.svarar && r.enhet !== utom;
    }).map(function (r) { return r.enhet; });
  };

  // Har någon annan på nätet samma IP-adress som den här datorn? (IP-konflikt)
  SIM.ipKonflikt = function (varld, pc) {
    var k = SIM.natKonfig(pc);
    if (k.tillstand !== 'ok') return false;
    return SIM.hittaLan(varld, k.ip, pc).length > 0;
  };

  // ----------------------------------------------------------
  //  dhcpFornya: datorn ber routern om en adress.
  //  Det här händer vid start, när kabeln sätts i, och när man
  //  skriver  ipconfig /renew.
  //  Det krävs fyra saker: kabel, påslaget nätverkskort, att
  //  tjänsten "DHCP Client" kör, och att routerns DHCP-server svarar.
  // ----------------------------------------------------------
  SIM.dhcpFornya = function (varld, pc) {
    var nic = pc.nic;
    if (!pc.pa || !nic.aktiverad || !nic.kabel) return { ok: false, orsak: 'ingenLank' };
    if (!nic.dhcp) return { ok: false, orsak: 'statisk' };
    nic.slappt = false;
    if (pc.tjanster.Dhcp.status !== 'Running') { nic.lease = null; return { ok: false, orsak: 'tjanst' }; }
    var r = varld.router;
    if (!r.pa || !r.dhcp.aktiv) { nic.lease = null; return { ok: false, orsak: 'ingenServer' }; }

    // Sitter laptopen på gästnätet får den en adress i gästnätets serie
    // (192.168.20.x). Därifrån når man internet, men inte kontorets prylar.
    if (pc.wifi && pc.wifi.ansluten === r.gast.ssid) {
      nic.lease = {
        ip: '192.168.20.' + (nic.onskadSista + 40), mask: r.gast.mask,
        gateway: r.gast.ip, dns: [r.gast.ip], server: r.gast.ip, erhallen: Date.now(), gast: true
      };
      return { ok: true };
    }

    // Routern försöker ge datorn samma adress som förra gången, om den
    // ligger i adresspoolen. Den kollar också att ingen annan redan
    // använder adressen (konfliktkontroll).
    var sista = nic.onskadSista;
    if (sista < r.dhcp.start || sista > r.dhcp.slut) sista = r.dhcp.start;
    var storlek = r.dhcp.slut - r.dhcp.start + 1;
    var varv = 0;
    while (SIM.hittaLan(varld, '192.168.10.' + sista, pc).length > 0) {
      sista++;
      if (sista > r.dhcp.slut) sista = r.dhcp.start;
      // Alla adresser i poolen är upptagna: routern har inget att ge.
      if (++varv >= storlek) { nic.lease = null; return { ok: false, orsak: 'fullt' }; }
    }
    nic.lease = {
      ip: '192.168.10.' + sista, mask: '255.255.255.0',
      gateway: r.ip, dns: [r.ip], server: r.ip, erhallen: Date.now()
    };
    return { ok: true };
  };

  // ----------------------------------------------------------
  //  kanNa: går det att nå adressen malIp från datorn?
  //  Svaret talar om HUR det gick, så att ping och tracert kan
  //  skriva ut exakt det Windows skulle ha skrivit:
  //    'svar'        allt gick bra
  //    'allmantFel'  "General failure" (ingen adress eller ingen väg)
  //    'vardOnabar'  "Destination host unreachable"
  //    'natOnabart'  "Destination net unreachable" (routern når inte internet)
  //    'timeout'     "Request timed out" (ingen svarar)
  // ----------------------------------------------------------
  SIM.kanNa = function (varld, pc, malIp) {
    var k = SIM.natKonfig(pc);
    function svar(typ, extra) {
      var s = { ok: typ === 'svar', typ: typ, ms: 1, hopp: [], forlust: 0, extraMs: 0, fran: k.ip };
      for (var n in (extra || {})) s[n] = extra[n];
      return s;
    }
    if (!pc.pa) return svar('allmantFel');
    // Loopback: 127.0.0.1 är "jag själv" och fungerar alltid om Windows är igång.
    if (/^127\./.test(malIp)) return svar('svar', { ms: 0, hopp: [malIp], lokal: true });
    if (k.tillstand !== 'ok' && k.tillstand !== 'apipa') return svar('allmantFel');
    if (malIp === k.ip) return svar('svar', { ms: 0, hopp: [malIp], lokal: true });

    // Gästnätet: routern släpper ut trafiken på internet, men stoppar
    // allt som ska in till kontorets eget nät (det kallas isolering).
    if (k.gateway && k.gateway === varld.router.gast.ip) {
      if (!varld.router.pa) return svar('vardOnabar');
      if (malIp === varld.router.gast.ip) return svar('svar', { ms: 2, hopp: [malIp] });
      if (SIM.sammaNat(malIp, varld.lan.nat, varld.lan.mask)) return svar('timeout', { hopp: [k.gateway] });
      if (!varld.router.wanUppe) return svar('natOnabart', { fran: k.gateway, hopp: [k.gateway] });
      var gv = null;
      varld.internet.vardar.forEach(function (v) { if (v.ip === malIp) gv = v; });
      var gvag = [k.gateway].concat(varld.internet.ispHopp);
      if (!gv) return svar('timeout', { hopp: gvag });
      return svar('svar', { ms: gv.ms + 3, hopp: gvag.concat([malIp]) });
    }


    // Störningar: IP-konflikt ger svajig förbindelse, och ett program
    // som laddar upp jättemycket gör allt annat segt.
    var konfliktForlust = SIM.ipKonflikt(varld, pc) ? 0.5 : 0;
    var storning = { forlust: konfliktForlust, extraMs: 0 };
    // Uppladdningen täpper bara till linjen ut mot internet, inte kontorsnätet.
    if (pc.processer.some(function (p) { return p.natHog; })) { storning.extraMs = 240; storning.forlust = Math.max(storning.forlust, 0.15); }

    var mal;
    if (SIM.sammaNat(k.ip, malIp, k.mask)) {
      // Samma nät: datorn pratar direkt med målet, utan routern.
      mal = SIM.hittaLan(varld, malIp, pc)[0];
      if (mal) return svar('svar', { ms: 0.3, hopp: [malIp], forlust: konfliktForlust });
      return svar('vardOnabar');
    }

    // Annat nät: datorn måste skicka via sin default gateway.
    if (!k.gateway) return svar('allmantFel');
    if (!SIM.sammaNat(k.ip, k.gateway, k.mask)) return svar('allmantFel');

    var gw = SIM.hittaLan(varld, k.gateway, pc)[0];
    if (!gw || gw.typ !== 'router') return svar('vardOnabar');

    // Nu är paketet hos routern. Ska det till kontorsnätet eller ut på internet?
    if (SIM.sammaNat(malIp, varld.lan.nat, varld.lan.mask)) {
      mal = SIM.hittaLan(varld, malIp, pc)[0];
      if (mal) return svar('svar', { ms: 0.6, hopp: [gw.ip, malIp] });
      return svar('timeout', { hopp: [gw.ip] });
    }
    if (!gw.wanUppe) return svar('natOnabart', { fran: gw.ip, hopp: [gw.ip] });
    var vard = null;
    varld.internet.vardar.forEach(function (v) { if (v.ip === malIp) vard = v; });
    var vag = [gw.ip].concat(varld.internet.ispHopp);
    if (!vard) return svar('timeout', { hopp: vag });
    return svar('svar', {
      ms: vard.ms, hopp: vag.concat([malIp]),
      forlust: storning.forlust, extraMs: storning.extraMs
    });
  };

  // ----------------------------------------------------------
  //  hosts-filen: en textfil där man kan skriva "den här adressen
  //  hör till det här namnet". Windows tittar i den FÖRE DNS.
  // ----------------------------------------------------------
  SIM.lasHosts = function (pc) {
    var fil = pc.filer[SIM.HOSTS_SOKVAG];
    var poster = {};
    if (!fil || !fil.text) return poster;
    fil.text.split('\n').forEach(function (rad) {
      var ren = rad.split('#')[0].trim(); // allt efter # är en kommentar
      if (!ren) return;
      var delar = ren.split(/\s+/);
      if (!SIM.giltigIp(delar[0])) return;
      for (var i = 1; i < delar.length; i++) poster[delar[i].toLowerCase()] = delar[0];
    });
    return poster;
  };

  // Snygga till ett namn: små bokstäver, ingen punkt på slutet.
  function rensaNamn(namn) {
    return String(namn).trim().toLowerCase().replace(/\.$/, '');
  }

  // Vad heter DNS-servern på en viss adress? (visas av nslookup)
  SIM.dnsServerNamn = function (varld, ip) {
    if (ip === varld.router.ip) return 'router.' + SIM.DOMAN;
    if (ip === varld.router.gast.ip) return 'gast-router';
    var namn = 'UnKnown';
    varld.internet.vardar.forEach(function (v) { if (v.ip === ip && v.dns) namn = v.namn; });
    return namn;
  };

  // ----------------------------------------------------------
  //  dnsFraga: fråga en DNS-server vad ett namn har för adress.
  //  (Det här är vad nslookup gör. Den hoppar över hosts-filen
  //  och datorns DNS-cache och frågar servern direkt.)
  // ----------------------------------------------------------
  SIM.dnsFraga = function (varld, pc, namn, serverIp) {
    var k = SIM.natKonfig(pc);
    var servrar = serverIp ? [serverIp] : k.dns;
    namn = rensaNamn(namn);
    if (!servrar.length) return { status: 'ingenServer', server: '' };

    var senaste = { status: 'timeout', server: servrar[0] };
    for (var i = 0; i < servrar.length; i++) {
      var s = servrar[i];
      senaste = { status: 'timeout', server: s };
      if (!SIM.kanNa(varld, pc, s).ok) continue; // servern går inte att nå

      var ip = null;
      var lokal = false;
      if (s === varld.router.gast.ip && varld.router.dns.aktiv) {
        // Gästnätets DNS svarar bara på namn ute på internet, inte på
        // kontorets egna namn (som fil01.oresund.local).
        if (!varld.router.wanUppe) return { status: 'serverfel', server: s, namn: namn };
        ip = varld.internet.dns[namn] || null;
      } else if (s === varld.router.ip && varld.router.dns.aktiv) {
        // Routern kan kontorets egna namn, och frågar vidare ut på
        // internet om resten (om internet fungerar).
        var kandidater = [namn];
        if (namn.indexOf('.') === -1) kandidater.push(namn + '.' + SIM.DOMAN);
        for (var j = 0; j < kandidater.length; j++) {
          if (varld.lokalDns[kandidater[j]]) { ip = varld.lokalDns[kandidater[j]]; namn = kandidater[j]; lokal = true; }
        }
        if (!ip) {
          // Routern svarar, men kan inte fråga vidare när internet är nere.
          if (!varld.router.wanUppe) return { status: 'serverfel', server: s, namn: namn };
          ip = varld.internet.dns[namn] || null;
        }
      } else {
        var arDns = varld.internet.vardar.some(function (v) { return v.ip === s && v.dns; });
        if (!arDns) continue; // det finns ingen DNS-server på den adressen
        ip = varld.internet.dns[namn] || null;
      }
      if (ip) return { status: 'ok', ip: ip, server: s, namn: namn, lokal: lokal };
      return { status: 'nxdomain', server: s, namn: namn };
    }
    return senaste;
  };

  // ----------------------------------------------------------
  //  slaUpp: så här gör Windows när ett program vill nå ett namn.
  //  Ordningen är viktig och förklarar flera av ärendena:
  //    1. Är det redan en IP-adress? Klart.
  //    2. Står namnet i hosts-filen? Använd det.
  //    3. Finns namnet i datorns DNS-cache (minne)? Använd det.
  //    4. Annars: fråga DNS-servern och spara svaret i cachen.
  // ----------------------------------------------------------
  SIM.slaUpp = function (varld, pc, namn) {
    namn = rensaNamn(namn);
    if (SIM.giltigIp(namn)) return { ip: namn, kalla: 'ip' };
    if (namn === 'localhost') return { ip: '127.0.0.1', kalla: 'lokal' };
    if (namn === pc.namn.toLowerCase()) {
      var egen = SIM.natKonfig(pc);
      return { ip: egen.ip || '127.0.0.1', kalla: 'lokal' };
    }
    var hosts = SIM.lasHosts(pc);
    if (hosts[namn]) return { ip: hosts[namn], kalla: 'hosts' };

    var cacheIgang = pc.tjanster.Dnscache.status === 'Running';
    var kandidater = [namn];
    if (namn.indexOf('.') === -1) kandidater.push(namn + '.' + SIM.DOMAN);
    if (cacheIgang) {
      for (var i = 0; i < kandidater.length; i++) {
        if (pc.dnsCache[kandidater[i]]) return { ip: pc.dnsCache[kandidater[i]], kalla: 'cache', namn: kandidater[i] };
      }
    }
    var svar = SIM.dnsFraga(varld, pc, namn);
    if (svar.status === 'ok') {
      if (cacheIgang) pc.dnsCache[svar.namn] = svar.ip;
      return { ip: svar.ip, kalla: 'dns', namn: svar.namn };
    }
    return { fel: svar.status };
  };

  // ----------------------------------------------------------
  //  surfa: öppna en adress i webbläsaren.
  //  Svaret är antingen en sida (ok: true) eller en felkod, samma
  //  felkoder som Edge och Chrome visar på riktigt.
  // ----------------------------------------------------------
  // ----------------------------------------------------------
  //  wifiSynk: räknar ut om laptopen har kontakt med ett trådlöst nät.
  //  För en laptop betyder nic.kabel "ansluten till Wi-Fi".
  //  Om datorn just fått kontakt ber den om en IP-adress.
  // ----------------------------------------------------------
  SIM.wifiSynk = function (varld, pc) {
    var w = pc.wifi;
    if (!w) return;
    // Utan anslutning försöker Windows själv ansluta till ett sparat nät
    // med "Anslut automatiskt" påslaget (kontorsnätet först).
    if (w.pa && !w.flygplanslage && !w.ansluten) {
      ['Oresund', 'Oresund-Gast'].forEach(function (ssid) {
        var p = w.profiler[ssid];
        if (!w.ansluten && p && p.autoAnslut && p.losenRatt) w.ansluten = ssid;
      });
    }
    pc.nic.kabel = !!(w.pa && !w.flygplanslage && w.ansluten);
    // Nytt nät (eller nyss ansluten): be om en ny IP-adress från det nätet.
    if (!pc.nic.kabel) w.leaseNat = '';
    else if (w.leaseNat !== w.ansluten) { w.leaseNat = w.ansluten; pc.nic.lease = null; SIM.dhcpFornya(varld, pc); }
  };

  // ----------------------------------------------------------
  //  harAtkomst: får användaren vid den här datorn öppna en delad
  //  mapp på servern? Svarar 'ok', 'natverk' (når inte servern),
  //  'finnsInte' eller 'nekad' (Access is denied).
  //  Det är användarens INLOGGNING (pc.token) som räknas, inte
  //  katalogen. Därför syns en ny grupp först efter ny inloggning.
  // ----------------------------------------------------------
  SIM.harAtkomst = function (varld, pc, delning) {
    var srv = varld.server;
    if (!SIM.kanNa(varld, pc, srv.ip).ok) return 'natverk';
    var namn = null;
    Object.keys(srv.delningar).forEach(function (d) { if (d.toLowerCase() === String(delning).toLowerCase()) namn = d; });
    if (!namn) return 'finnsInte';
    var tillatna = srv.behorighet[namn] || [];
    var token = pc.token || [];
    if (token.indexOf('Domain Admins') !== -1) return 'ok';
    return tillatna.some(function (g) { return token.indexOf(g) !== -1; }) ? 'ok' : 'nekad';
  };

  SIM.surfa = function (varld, pc, url) {
    url = String(url).trim();
    var m = /^(?:(https?):\/\/)?([^\/:\s]+)(?::\d+)?(\/\S*)?$/i.exec(url);
    if (!m) return { ok: false, kod: 'ERR_INVALID_URL', vard: url };
    var vard = m[2].toLowerCase();
    var https = m[1] ? m[1].toLowerCase() === 'https' : !SIM.giltigIp(vard);
    var svar = { ok: false, vard: vard, https: https, akta: false };
    // Skadeprogram visar reklamfönster ovanpå allt i webbläsaren.
    svar.popup = !!(pc.skadeprogram && pc.skadeprogram.aktivt);

    var k = SIM.natKonfig(pc);
    if (k.tillstand !== 'ok' && k.tillstand !== 'apipa') { svar.kod = 'ERR_INTERNET_DISCONNECTED'; return svar; }

    // En proxy är en mellanhand som all webbtrafik skickas via.
    // Kontoret har ingen proxy, så om en är inställd fungerar ingenting.
    if (pc.proxy.aktiv) { svar.kod = 'ERR_PROXY_CONNECTION_FAILED'; return svar; }

    var r = SIM.slaUpp(varld, pc, vard);
    if (r.fel === 'nxdomain') { svar.kod = 'DNS_PROBE_FINISHED_NXDOMAIN'; return svar; }
    if (r.fel) {
      svar.kod = SIM.kanNa(varld, pc, '8.8.8.8').ok ? 'DNS_PROBE_FINISHED_BAD_CONFIG' : 'DNS_PROBE_FINISHED_NO_INTERNET';
      return svar;
    }
    svar.ip = r.ip;
    var n = SIM.kanNa(varld, pc, r.ip);
    if (!n.ok) { svar.kod = n.typ === 'vardOnabar' ? 'ERR_ADDRESS_UNREACHABLE' : 'ERR_CONNECTION_TIMED_OUT'; return svar; }

    // Finns det en webbserver på den adressen?
    var sida = null;
    var lan = SIM.hittaLan(varld, r.ip, pc)[0];
    if (lan) {
      if (lan.typ === 'router') sida = 'router';
      else if (lan.webb) sida = lan.webb;
    } else {
      varld.internet.vardar.forEach(function (v) { if (v.ip === r.ip && v.webb) sida = v.webb; });
    }
    if (!sida) { svar.kod = 'ERR_CONNECTION_REFUSED'; return svar; }

    // Säkra sidor (https) har ett certifikat med datum. Går datorns
    // klocka helt fel ser certifikatet ogiltigt ut.
    var dygn = Math.abs(pc.klockfelMs) / 86400000;
    if (https && !lan && dygn > 2) { svar.kod = 'NET::ERR_CERT_DATE_INVALID'; return svar; }

    // Är det verkligen den sida man bad om? (hosts-filen kan ha lurat oss)
    var rattIp = varld.internet.dns[vard] || varld.lokalDns[vard] ||
      varld.lokalDns[vard + '.' + SIM.DOMAN] || (SIM.giltigIp(vard) ? vard : null);
    svar.akta = rattIp === r.ip;
    svar.ok = true;
    svar.sida = sida;
    return svar;
  };
})(window.SIM);
