/* ============================================================
   ip.js  –  räkna med IP-adresser
   ============================================================
   En IP-adress som "192.168.1.10" är egentligen ETT tal på 32
   bitar (ettor och nollor). Punkterna finns bara för att vi
   människor ska kunna läsa det. Här gör vi om adressen till
   talet och tillbaka, och räknar ut nätadress, broadcast med mera.

   Allt hamnar i LABB.ip. Filen fungerar både i webbläsaren och
   i Node (för testerna).
   ============================================================ */
(function (rot) {
  'use strict';
  var LABB = rot.LABB = rot.LABB || {};

  /* "192.168.1.10" -> 3232235786. Ger null om texten inte är en riktig adress. */
  function tillTal(text) {
    if (typeof text !== 'string') { return null; }
    var delar = text.trim().split('.');
    if (delar.length !== 4) { return null; }
    var tal = 0;
    for (var i = 0; i < 4; i++) {
      if (!/^\d{1,3}$/.test(delar[i])) { return null; }
      var del = parseInt(delar[i], 10);
      if (del > 255) { return null; }
      tal = tal * 256 + del;       // vi multiplicerar i stället för att "skifta", då blir talet aldrig negativt
    }
    return tal;
  }

  /* 3232235786 -> "192.168.1.10" */
  function tillText(tal) {
    return [Math.floor(tal / 16777216) % 256, Math.floor(tal / 65536) % 256, Math.floor(tal / 256) % 256, tal % 256].join('.');
  }

  function giltig(text) { return tillTal(text) !== null; }

  /* Prefixet säger hur många bitar som är nätdelen: 24 -> "255.255.255.0" */
  function maskFranPrefix(prefix) {
    if (prefix < 0 || prefix > 32) { return null; }
    return tillText(prefix === 0 ? 0 : 4294967296 - Math.pow(2, 32 - prefix));
  }

  /* "255.255.255.0" -> 24. Ger null om masken inte är ettor följt av nollor (t.ex. 255.0.255.0). */
  function prefixFranMask(mask) {
    var tal = tillTal(mask);
    if (tal === null) { return null; }
    for (var prefix = 0; prefix <= 32; prefix++) {
      if (tillTal(maskFranPrefix(prefix)) === tal) { return prefix; }
    }
    return null;
  }

  function giltigMask(mask) { return prefixFranMask(mask) !== null; }

  /* Storleken på nätet: /24 -> 256 adresser */
  function storlek(mask) { return Math.pow(2, 32 - prefixFranMask(mask)); }

  /* Nätadressen: den första adressen i nätet. 192.168.1.10 med /24 -> 192.168.1.0 */
  function natTal(ip, mask) {
    var s = storlek(mask);
    return Math.floor(tillTal(ip) / s) * s;
  }
  function nat(ip, mask) { return tillText(natTal(ip, mask)); }

  /* Broadcast: den sista adressen i nätet. Det som skickas dit går till ALLA i nätet. */
  function broadcast(ip, mask) { return tillText(natTal(ip, mask) + storlek(mask) - 1); }

  /* Ligger de två adresserna i samma nät? Det är så en dator avgör om den ska
     skicka direkt till mottagaren eller via sin gateway (routern). */
  function sammaNat(ip1, ip2, mask) {
    if (!giltig(ip1) || !giltig(ip2) || !giltigMask(mask)) { return false; }
    return natTal(ip1, mask) === natTal(ip2, mask);
  }

  /* Ligger adressen i nätet nat/mask? */
  function iNat(ip, natadress, mask) {
    if (!giltig(ip) || !giltig(natadress) || !giltigMask(mask)) { return false; }
    return natTal(ip, mask) === natTal(natadress, mask);
  }

  /* Hur många datorer får plats? Nätadressen och broadcast går inte att använda. */
  function antalVardar(mask) {
    var prefix = prefixFranMask(mask);
    if (prefix === null) { return 0; }
    if (prefix >= 31) { return prefix === 31 ? 2 : 1; }
    return storlek(mask) - 2;
  }

  /* Vilken sorts adress är det? Bra att kunna till A+. */
  function sort(ip) {
    var t = tillTal(ip);
    if (t === null) { return 'ogiltig'; }
    var a = Math.floor(t / 16777216), b = Math.floor(t / 65536) % 256;
    if (t === 4294967295) { return 'broadcast'; }
    if (a === 0) { return 'ospecificerad'; }
    if (a === 127) { return 'loopback'; }
    if (a === 169 && b === 254) { return 'apipa'; }
    if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) { return 'privat'; }
    if (a >= 224 && a <= 239) { return 'multicast'; }
    if (a >= 240) { return 'reserverad'; }
    return 'publik';
  }

  /* Allt om ett nät på en gång. Används av subnät-räknaren. */
  function info(ip, mask) {
    if (!giltig(ip) || !giltigMask(mask)) { return null; }
    var prefix = prefixFranMask(mask);
    var n = natTal(ip, mask), s = storlek(mask);
    var forsta = prefix >= 31 ? n : n + 1;
    var sista = prefix >= 31 ? n + s - 1 : n + s - 2;
    return {
      ip: ip, mask: mask, prefix: prefix,
      nat: tillText(n), broadcast: tillText(n + s - 1),
      forsta: tillText(forsta), sista: tillText(sista),
      vardar: antalVardar(mask), sort: sort(ip),
      binarIp: binar(ip), binarMask: binar(mask)
    };
  }

  /* "192.168.1.10" -> "11000000.10101000.00000001.00001010" */
  function binar(ip) {
    return ip.split('.').map(function (del) {
      var bitar = parseInt(del, 10).toString(2);
      return '00000000'.slice(bitar.length) + bitar;
    }).join('.');
  }

  /* "192.168.1.10/24" eller "192.168.1.10 255.255.255.0" -> {ip, mask}. Ger null om det inte går att tolka. */
  function tolka(text) {
    var m = String(text).trim().match(/^(\d+\.\d+\.\d+\.\d+)\s*(?:\/\s*(\d{1,2})|\s+(\d+\.\d+\.\d+\.\d+))$/);
    if (!m || !giltig(m[1])) { return null; }
    var mask = m[2] !== undefined ? maskFranPrefix(parseInt(m[2], 10)) : m[3];
    if (!mask || !giltigMask(mask)) { return null; }
    return { ip: m[1], mask: mask };
  }

  LABB.ip = {
    tillTal: tillTal, tillText: tillText, giltig: giltig,
    maskFranPrefix: maskFranPrefix, prefixFranMask: prefixFranMask, giltigMask: giltigMask,
    nat: nat, broadcast: broadcast, sammaNat: sammaNat, iNat: iNat,
    antalVardar: antalVardar, sort: sort, info: info, binar: binar, tolka: tolka,
    BROADCAST: '255.255.255.255'
  };
})(typeof window !== 'undefined' ? window : globalThis);
