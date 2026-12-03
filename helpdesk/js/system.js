// ============================================================
//  system.js  –  allt som går att GÖRA med en dator
// ============================================================
//  Här finns funktionerna som ändrar på världen: starta en
//  tjänst, avsluta ett program, skriva ut, sätta i en kabel...
//
//  Längst ner finns två listor som resten av spelet använder:
//
//    SIM.titta     – saker man kan TITTA på (ändrar ingenting)
//    SIM.atgarder  – saker man kan GÖRA (ändrar på världen)
//
//  Både knapparna i verktygen och kommandona i terminalen
//  använder samma funktioner. Därför spelar det ingen roll om
//  man löser ett ärende med musen eller med tangentbordet.
// ============================================================

(function (SIM) {
  'use strict';

  // ---------- Ström och start ----------

  // Får datorn någon ström alls?
  SIM.harStrom = function (pc) {
    var h = pc.hardvara;
    return h.grenuttag && h.stromkabel && h.natdelBrytare;
  };

  // Går det att sitta och jobba vid datorn? (Den måste vara på,
  // och skärmen måste visa bild.)
  SIM.kanAnvandas = function (pc) {
    if (pc.bootfel) return { ok: false, orsak: 'Skärmen visar: "Reboot and Select proper Boot device or Insert Boot Media in selected Boot device and press a key". Windows startar inte. Titta under Fysisk kontroll.' };
    if (!pc.pa) return { ok: false, orsak: 'Datorn är avstängd. Titta under Fysisk kontroll.' };
    if (pc.uppdatering.winre) return { ok: false, orsak: 'Datorn står i återställningsmiljön (WinRE), en blå skärm med menyn "Choose an option". Välj något i menyn under Fysisk kontroll.' };
    if (pc.uppdatering.loop) return { ok: false, orsak: 'Datorn visar "Working on updates 100%", sedan "Undoing changes made to your computer", och startar om. Om och om igen. Titta under Fysisk kontroll.' };
    if (pc.bitlocker.last) return { ok: false, orsak: 'En blå skärm: "BitLocker recovery. Enter the recovery key for this drive." Windows startar inte förrän rätt nyckel skrivs in. Titta under Fysisk kontroll.' };
    if (!pc.hardvara.skarmPa || !pc.hardvara.skarmkabel) {
      return { ok: false, orsak: 'Skärmen är svart, så du ser inte vad du gör. Titta under Fysisk kontroll.' };
    }
    return { ok: true };
  };

  // Det som händer varje gång Windows startar.
  function bootRutin(varld, pc) {
    // Tjänster med starttyp Automatic går igång, resten är stoppade.
    Object.keys(pc.tjanster).forEach(function (id) {
      var t = pc.tjanster[id];
      t.status = t.start === 'Automatic' ? 'Running' : 'Stopped';
    });
    // Program som hängt sig försvinner vid omstart. Program som
    // ligger i autostart kommer tillbaka.
    pc.processer = pc.processer.filter(function (p) { return !p.hangd && !p.franAutostart; });
    pc.autostart.forEach(function (a) {
      if (a.aktiverad && a.process) {
        var p = JSON.parse(JSON.stringify(a.process));
        p.pid = pc.nastaPid; pc.nastaPid += 44;
        p.franAutostart = a.namn;
        pc.processer.push(p);
      }
    });
    pc.dnsCache = {}; // DNS-cachen ligger i minnet och töms vid omstart
    // Är moderkortets batteri slut glömmer datorn bort klockan.
    if (!pc.hardvara.cmosBatteri) pc.klockfelMs = pc.cmosFel || -6 * 365 * 86400000;
    // Skadeprogram som gömt sig i en återställningspunkt kommer tillbaka.
    if (pc.skadeprogram && !pc.skadeprogram.aktivt && pc.skadeprogram.iAterstallning) {
      pc.skadeprogram.aktivt = true;
      pc.skadeprogram.komTillbaka = true;
    }
    // Vid inloggning läser Windows in vilka grupper användaren är med i.
    var konto = varld.katalog && varld.katalog.anvandare[pc.anvandare];
    if (konto) pc.token = konto.grupper.slice();
    SIM.wifiSynk(varld, pc);
    pc.nic.lease = null;
    SIM.dhcpFornya(varld, pc);
  }
  SIM.bootRutin = bootRutin;

  // Tryck på startknappen.
  SIM.startaDator = function (varld, pc) {
    if (pc.pa) return { ok: true, medd: 'Datorn är redan igång.' };
    if (pc.hardvara.chassiOppet) return { ok: false, medd: 'Sätt tillbaka sidoplåten på chassit innan du startar datorn.' };
    if (!SIM.harStrom(pc)) return { ok: false, medd: 'Du trycker på startknappen. Ingenting händer: inga lampor, inga fläktar.' };
    // En USB-sticka först i startordningen: datorn letar efter Windows på stickan.
    if (pc.hardvara.usbSticka) {
      pc.bootfel = true;
      return { ok: false, medd: 'Fläktarna går igång och tillverkarens logga syns. Sedan: "Reboot and Select proper Boot device or Insert Boot Media in selected Boot device and press a key". Windows startar inte.' };
    }
    pc.bootfel = false;
    if (!pc.hardvara.ramSitter) {
      pc.piper = true;
      return { ok: false, medd: 'Fläktarna går igång, sedan piper datorn tre gånger. Skärmen förblir svart. Du stänger av igen.' };
    }
    pc.piper = false;
    pc.pa = true;
    bootRutin(varld, pc);
    return { ok: true, medd: 'Datorn startar och Windows laddas.' };
  };

  SIM.stangAvDator = function (pc) {
    if (pc.bootfel) { pc.bootfel = false; return { ok: true, medd: 'Du håller in startknappen tills datorn stängs av.' }; }
    if (!pc.pa) return { ok: true, medd: 'Datorn är redan avstängd.' };
    pc.pa = false;
    return { ok: true, medd: 'Datorn stängs av.' };
  };

  SIM.startaOmDator = function (varld, pc) {
    if (pc.bootfel) { pc.bootfel = false; return SIM.startaDator(varld, pc); }
    if (!pc.pa) return SIM.startaDator(varld, pc);
    if (pc.uppdatering.winre) pc.uppdatering.winre = false; // "Continue" lämnar återställningsmiljön
    bootRutin(varld, pc);
    return { ok: true, medd: 'Datorn startar om.' };
  };

  // ---------- Tjänster ----------

  SIM.tjanstStart = function (varld, pc, id) {
    var t = pc.tjanster[id];
    if (!t) return { ok: false, kod: 1060, medd: 'Tjänsten finns inte.' };
    if (t.status === 'Running') return { ok: false, kod: 1056, medd: 'Tjänsten körs redan.' };
    if (t.start === 'Disabled') return { ok: false, kod: 1058, medd: 'Tjänsten är inaktiverad (starttyp Disabled) och kan inte startas. Ändra starttypen först.' };
    t.status = 'Running';
    if (id === 'Dhcp') SIM.dhcpFornya(varld, pc); // nu kan datorn be om en adress igen
    return { ok: true, medd: 'Tjänsten ' + t.visning + ' startades.' };
  };

  SIM.tjanstStopp = function (varld, pc, id) {
    var t = pc.tjanster[id];
    if (!t) return { ok: false, kod: 1060, medd: 'Tjänsten finns inte.' };
    if (t.status !== 'Running') return { ok: false, kod: 1062, medd: 'Tjänsten är inte startad.' };
    t.status = 'Stopped';
    return { ok: true, medd: 'Tjänsten ' + t.visning + ' stoppades.' };
  };

  // Hitta en tjänst oavsett stora/små bokstäver ("spooler" -> "Spooler").
  SIM.hittaTjanst = function (pc, namn) {
    var sok = String(namn || '').toLowerCase();
    var traff = null;
    Object.keys(pc.tjanster).forEach(function (id) {
      if (id.toLowerCase() === sok || pc.tjanster[id].visning.toLowerCase() === sok) traff = id;
    });
    return traff;
  };

  // ---------- Program (processer) ----------

  SIM.cpuTotal = function (pc) {
    var s = 0;
    pc.processer.forEach(function (p) { s += p.cpu; });
    return Math.min(100, Math.round(s));
  };

  SIM.minneTotal = function (pc) {
    var s = 2900; // Windows själv använder en del
    pc.processer.forEach(function (p) { s += p.minne; });
    return Math.min(99, Math.round(s / pc.ramMB * 100));
  };

  SIM.avslutaProcess = function (pc, pid) {
    pid = Number(pid);
    var p = pc.processer.filter(function (x) { return x.pid === pid; })[0];
    if (!p) return { ok: false, medd: 'Det finns ingen process med PID ' + pid + '.' };
    if (p.system) return { ok: false, medd: 'Åtkomst nekad. ' + p.namn + ' är en systemprocess som Windows behöver.', nekad: true };
    pc.processer = pc.processer.filter(function (x) { return x.pid !== pid; });
    return { ok: true, medd: p.namn + ' avslutades.', namn: p.namn };
  };

  // ---------- Disken ----------

  SIM.diskLedig = function (pc) {
    var d = pc.disk;
    var ledig = d.totalGB - d.anvantGB - d.tempGB - d.papperskorgGB - d.uppdateringGB;
    return Math.max(0, Math.round(ledig * 10) / 10);
  };

  // ---------- Utskrifter ----------

  // Varje dokument i kön finns också som två filer i spoolmappen.
  function spoolFiler(jobb) {
    var nr = ('0000' + jobb.id).slice(-5);
    return [SIM.SPOOL_MAPP + '\\' + nr + '.SHD', SIM.SPOOL_MAPP + '\\' + nr + '.SPL'];
  }

  SIM.laggIKo = function (pc, dokument, extra) {
    var jobb = { id: pc.nastaJobb++, dokument: dokument, agare: pc.anvandare, status: 'Spooling', sidor: 1 };
    for (var n in (extra || {})) jobb[n] = extra[n];
    pc.utskriftsko.push(jobb);
    var f = spoolFiler(jobb);
    pc.filer[f[0]] = { storlek: 2048 };
    pc.filer[f[1]] = { storlek: 184320 };
    return jobb;
  };

  function taBortJobb(pc, jobb) {
    pc.utskriftsko = pc.utskriftsko.filter(function (j) { return j !== jobb; });
    spoolFiler(jobb).forEach(function (f) { delete pc.filer[f]; });
  }

  // Om någon raderat filerna i spoolmappen försvinner dokumenten ur kön.
  SIM.synkaKo = function (pc) {
    pc.utskriftsko = pc.utskriftsko.filter(function (j) {
      return spoolFiler(j).some(function (f) { return !!pc.filer[f]; });
    });
  };

  // Vad står det på skrivarens display?
  SIM.skrivarStatus = function (s) {
    if (!s.pa) return { ok: false, kod: 'av', text: '(displayen är släckt)' };
    if (s.pappersstopp) return { ok: false, kod: 'stopp', text: 'Paper Jam – Open Rear Cover' };
    if (s.papper <= 0) return { ok: false, kod: 'papper', text: 'No Paper – Tray 1' };
    if (s.toner <= 0) return { ok: false, kod: 'toner', text: 'Replace Toner' };
    return { ok: true, kod: 'klar', text: 'Ready' };
  };

  // Gå igenom kön och skriv ut det som går. Körs efter varje ändring.
  SIM.bearbetaKo = function (varld, pc) {
    if (!pc.pa || pc.tjanster.Spooler.status !== 'Running') return;
    var varv = 0;
    while (pc.utskriftsko.length && varv++ < 50) {
      var jobb = pc.utskriftsko[0];
      // Ett trasigt dokument längst fram blockerar alla bakom sig.
      if (jobb.fastnat) { jobb.status = 'Error - Printing'; return; }
      var skrivare = pc.skrivare[0];
      var mal = SIM.kanNa(varld, pc, skrivare.port).ok ? SIM.hittaLan(varld, skrivare.port, pc)[0] : null;
      if (!mal || mal.typ !== 'skrivare') { jobb.status = 'Error - Offline'; return; }
      var st = SIM.skrivarStatus(mal);
      if (!st.ok) {
        jobb.status = st.kod === 'papper' ? 'Error - Out of Paper' : st.kod === 'stopp' ? 'Error - Paper Jam' : 'Error';
        return;
      }
      mal.papper -= jobb.sidor;
      mal.toner = Math.max(0, mal.toner - 0.1);
      mal.utskrivet++;
      mal.senastUtskrivet = jobb.dokument;
      // Fel drivrutin: skrivaren får kommandon den inte förstår och
      // skriver ut dem som text (sidor fulla av konstiga tecken).
      mal.senastSkrap = skrivare.drivrutin !== 'Brother HL-L5210DN series';
      if (mal.senastSkrap) mal.papper -= 6;
      taBortJobb(pc, jobb);
    }
  };

  SIM.skrivUt = function (varld, pc, dokument) {
    if (pc.tjanster.Spooler.status !== 'Running') {
      return { ok: false, medd: 'Det gick inte att skriva ut. Tjänsten Print Spooler körs inte.' };
    }
    var fore = varld.skrivare.utskrivet;
    SIM.laggIKo(pc, dokument);
    SIM.bearbetaKo(varld, pc);
    if (varld.skrivare.utskrivet > fore && !pc.utskriftsko.length) {
      if (varld.skrivare.senastSkrap) return { ok: true, skrap: true, medd: '"' + dokument + '" kom ut, men på sju sidor fulla av konstiga tecken: "@PJL ENTER LANGUAGE ... ÿØÿà %%" i stället för en testsida.' };
      return { ok: true, medd: '"' + dokument + '" skrevs ut på ' + pc.skrivare[0].namn + '.' };
    }
    return { ok: false, medd: '"' + dokument + '" hamnade i kön men kommer inte ut ur skrivaren.' };
  };

  // ---------- Skadeprogram ----------

  // Det här är vad skadeprogrammet ställer till med så länge det är aktivt.
  SIM.skadeEffekter = function (pc) {
    var s = pc.skadeprogram;
    if (!s || !s.aktivt) return;
    if (pc.pa && !pc.processer.some(function (p) { return p.namn === s.process; })) {
      pc.processer.push({ pid: pc.nastaPid, namn: s.process, cpu: 21.5, minne: 188, nat: 1.4, skadlig: true });
      pc.nastaPid += 52;
    }
    if (!pc.autostart.some(function (a) { return a.namn === s.autostart; })) {
      pc.autostart.push({ namn: s.autostart, aktiverad: true, paverkan: 'Hög', skadlig: true });
    }
    pc.autostart.forEach(function (a) { if (a.skadlig) a.aktiverad = true; });
  };

  function rensaSkadeprogram(pc) {
    var s = pc.skadeprogram;
    s.aktivt = false;
    pc.processer = pc.processer.filter(function (p) { return !p.skadlig; });
    pc.autostart = pc.autostart.filter(function (a) { return !a.skadlig; });
    pc.sakerhet.karantan.push(s.namn);
    // Var systemåterställning påslagen ligger en kopia kvar i återställningspunkterna.
    if (!pc.sakerhet.systematerstallning) s.iAterstallning = false;
  }

  // ---------- "Tick": hålls världen i ordning efter varje ändring ----------
  SIM.tick = function (varld) {
    Object.keys(varld.pcs).forEach(function (namn) {
      var pc = varld.pcs[namn];
      SIM.wifiSynk(varld, pc);
      SIM.skadeEffekter(pc);
      // Utpressningsprogram (ransomware) låser fler filer på servern för
      // varje stund som datorn är igång och når servern.
      var sp = pc.skadeprogram;
      if (sp && sp.aktivt && sp.krypterar && pc.pa && SIM.kanNa(varld, pc, varld.server.ip).ok) {
        varld.server.krypterade = Math.min(varld.server.filerGemensam, varld.server.krypterade + 37);
        varld.server.krypteradeMax = Math.max(varld.server.krypteradeMax || 0, varld.server.krypterade);
      }
      SIM.synkaKo(pc);
      SIM.bearbetaKo(varld, pc);
    });
  };

  // ============================================================
  //  SIM.titta  –  saker man kan undersöka med ögon och öron.
  //  Varje funktion ger en text som beskriver vad man ser.
  // ============================================================
  SIM.titta = {
    'pc.lampor': function (varld, pc) {
      var h = pc.hardvara;
      if (!SIM.harStrom(pc)) return 'Datorn är helt död. Inga lampor lyser, inte ens den lilla lampan bak vid nätdelen.';
      if (!pc.pa) {
        if (pc.piper) return 'Datorn är av. När du provade att starta den gick fläktarna igång och den pep tre gånger, utan bild.';
        return 'Datorn är avstängd, men en liten lampa på baksidan lyser. Den får alltså ström.';
      }
      var t = 'Strömlampan lyser vitt och datorn är igång.';
      if (h.damm) t += ' Fläktarna går på högvarv och låter som en hårtork. Luften som blåser ut baktill är mycket varm.';
      else t += ' Fläktarna hörs bara svagt.';
      if (h.disk.klickar) t += ' Du hör också ett rytmiskt klickande ljud inifrån datorn: klick... klick... klick.';
      return t;
    },
    'pc.stromkabel': function (varld, pc) {
      return pc.hardvara.stromkabel
        ? 'Strömkabeln sitter ordentligt i både datorn och uttaget.'
        : 'Strömkabeln hänger löst bak på datorn. Den sitter inte i.';
    },
    'pc.natdel': function (varld, pc) {
      return pc.hardvara.natdelBrytare
        ? 'Brytaren på nätdelen (bak på datorn) står på I, alltså på.'
        : 'Brytaren på nätdelen (bak på datorn) står på O, alltså AV.';
    },
    'pc.grenuttag': function (varld, pc) {
      return pc.hardvara.grenuttag
        ? 'Grenuttaget under skrivbordet är på, den röda lampan lyser.'
        : 'Grenuttaget under skrivbordet är avslaget, lampan på strömbrytaren är släckt.';
    },
    'pc.natkabel': function (varld, pc) {
      if (pc.laptop) return 'Laptopen har ingen nätverkskabel i sig. Den använder Wi-Fi. Titta på Wi-Fi-ikonen i stället.';
      if (!pc.nic.kabel) return 'Nätverkskabeln har glidit ur uttaget bak på datorn. Lamporna vid uttaget är släckta.';
      if (!pc.pa) return 'Nätverkskabeln sitter i. Lamporna vid uttaget är släckta eftersom datorn är av.';
      if (!pc.nic.aktiverad) return 'Nätverkskabeln sitter i, men lamporna vid uttaget är släckta.';
      return 'Nätverkskabeln sitter i med ett klick. Länklampan lyser grönt och den andra blinkar gult (trafik).';
    },
    'pc.skarm': function (varld, pc) {
      var h = pc.hardvara;
      if (!h.skarmPa) return 'Skärmens strömlampa är släckt. Skärmen är avstängd.';
      if (!h.skarmkabel) return 'Skärmen är på men visar texten "No signal". Skärmkabeln sitter löst bak på datorn.';
      if (!pc.pa) return 'Skärmen är på och visar "No signal", vilket är väntat när datorn är av.';
      return 'Skärmen visar Windows-skrivbordet som den ska.';
    },
    'pc.inuti': function (varld, pc) {
      var h = pc.hardvara;
      if (!h.chassiOppet) return 'Chassit är stängt. Du måste öppna det för att se in.';
      var t = [];
      t.push(h.damm
        ? 'Processorfläkten och kylflänsen är täckta av ett tjockt, grått lager damm. Luften kommer knappt igenom.'
        : 'Fläktar och kylfläns är rena.');
      t.push(h.ramSitter
        ? 'Båda minneskorten (RAM) sitter rakt med spärrarna stängda.'
        : 'Ett av minneskorten (RAM) sitter snett. Spärren på ena sidan är öppen.');
      t.push('Hårddisken: ' + h.disk.modell + '.');
      t.push('På moderkortet sitter ett litet runt batteri (CR2032).');
      return t.join(' ');
    },
    'skrivare.display': function (varld) {
      return 'Skrivarens display visar: "' + SIM.skrivarStatus(varld.skrivare).text + '"';
    },
    'skrivare.fack': function (varld) {
      var s = varld.skrivare;
      if (s.papper <= 0) return 'Pappersfacket är helt tomt.';
      return 'Det ligger ungefär ' + s.papper + ' ark i pappersfacket.';
    },
    'skrivare.kabel': function (varld) {
      return 'Skrivarens nätverkskabel sitter i och lampan blinkar grönt.';
    },
    'router.lampor': function (varld) {
      var r = varld.router;
      if (!r.pa) return 'Routern är släckt.';
      return 'Routern: Power lyser grönt. LAN-portarna blinkar grönt. Lampan "Internet" lyser ' +
        (r.wanUppe ? 'grönt.' : 'RÖTT.');
    }
  };

  // ============================================================
  //  SIM.atgarder  –  allt man kan göra.
  //    text:    vad som skrivs i ärendets logg
  //    kor:     funktionen som gör jobbet, svarar { ok, medd }
  //    lasbar:  true = ändrar ingenting (räknas inte som åtgärd)
  // ============================================================
  var A = SIM.atgarder = {};

  // Liten hjälpare: krav för att få röra saker inuti datorn.
  function kravInuti(pc) {
    if (!pc.hardvara.chassiOppet) return 'Du måste öppna chassit först.';
    return null;
  }
  function medEsd(pc, svar) {
    if (!pc.hardvara.esd) svar.utanEsd = true; // rörde komponenter utan ESD-skydd
    return svar;
  }

  // ---- Datorn: start, stopp ----
  A['dator.starta'] = { text: 'Tryckte på datorns startknapp', kor: function (v, pc) { return SIM.startaDator(v, pc); } };
  A['dator.stangAv'] = { text: 'Stängde av datorn', kor: function (v, pc) { return SIM.stangAvDator(pc); } };
  A['dator.startaOm'] = { text: 'Startade om datorn', kor: function (v, pc) { return SIM.startaOmDator(v, pc); } };

  // ---- Tjänster ----
  A['tjanst.start'] = {
    text: function (id) { return 'Startade tjänsten ' + id; },
    kor: function (v, pc, id) { return SIM.tjanstStart(v, pc, id); }
  };
  A['tjanst.stopp'] = {
    text: function (id) { return 'Stoppade tjänsten ' + id; },
    kor: function (v, pc, id) { return SIM.tjanstStopp(v, pc, id); }
  };
  A['tjanst.startaOm'] = {
    text: function (id) { return 'Startade om tjänsten ' + id; },
    kor: function (v, pc, id) { SIM.tjanstStopp(v, pc, id); return SIM.tjanstStart(v, pc, id); }
  };
  A['tjanst.starttyp'] = {
    text: function (a) { return 'Ändrade starttyp för ' + a.id + ' till ' + a.typ; },
    kor: function (v, pc, a) {
      if (!pc.tjanster[a.id]) return { ok: false, medd: 'Tjänsten finns inte.' };
      pc.tjanster[a.id].start = a.typ;
      return { ok: true, medd: 'Starttypen är nu ' + a.typ + '.' };
    }
  };

  // ---- Aktivitetshanteraren ----
  A['process.avsluta'] = {
    text: function (pid, svar) { return 'Avslutade processen ' + ((svar && svar.namn) || pid); },
    kor: function (v, pc, pid) { return SIM.avslutaProcess(pc, pid); }
  };
  A['autostart.vaxla'] = {
    text: function (namn) { return 'Ändrade autostart för ' + namn; },
    kor: function (v, pc, namn) {
      var a = pc.autostart.filter(function (x) { return x.namn === namn; })[0];
      if (!a) return { ok: false, medd: 'Hittar inte programmet.' };
      a.aktiverad = !a.aktiverad;
      return { ok: true, medd: namn + ' är nu ' + (a.aktiverad ? 'aktiverad' : 'inaktiverad') + ' i autostart.' };
    }
  };

  // ---- Enhetshanteraren ----
  function hittaEnhet(pc, id) { return pc.enheter.filter(function (e) { return e.id === id; })[0]; }
  A['enhet.inaktivera'] = {
    text: function (id) { return 'Inaktiverade enheten ' + id + ' i Enhetshanteraren'; },
    kor: function (v, pc, id) {
      var e = hittaEnhet(pc, id);
      if (!e) return { ok: false, medd: 'Hittar inte enheten.' };
      e.foreInaktivering = e.status === 'inaktiverad' ? e.foreInaktivering : e.status;
      e.status = 'inaktiverad';
      if (id === 'natverk') pc.nic.aktiverad = false;
      return { ok: true, medd: e.namn + ' är inaktiverad.' };
    }
  };
  A['enhet.aktivera'] = {
    text: function (id) { return 'Aktiverade enheten ' + id + ' i Enhetshanteraren'; },
    kor: function (v, pc, id) {
      var e = hittaEnhet(pc, id);
      if (!e) return { ok: false, medd: 'Hittar inte enheten.' };
      if (e.status === 'inaktiverad') e.status = e.foreInaktivering || 'ok';
      if (id === 'natverk') { pc.nic.aktiverad = true; SIM.dhcpFornya(v, pc); }
      return { ok: true, medd: e.namn + ' är aktiverad.' };
    }
  };
  A['enhet.aterstallDrivrutin'] = {
    text: function (id) { return 'Återställde tidigare drivrutin (Roll Back Driver) för ' + id; },
    kor: function (v, pc, id) {
      var e = hittaEnhet(pc, id);
      if (!e) return { ok: false, medd: 'Hittar inte enheten.' };
      if (!e.tidigare) return { ok: false, medd: 'Knappen är grå: det finns ingen tidigare drivrutin sparad för den här enheten.' };
      e.drivrutin = e.tidigare; e.tidigare = null; e.felkod = null;
      if (e.status === 'fel') e.status = 'ok';
      return { ok: true, medd: 'Den tidigare drivrutinen (' + e.drivrutin.version + ') är tillbaka. Enheten fungerar.' };
    }
  };
  A['enhet.uppdateraDrivrutin'] = {
    text: function (id) { return 'Sökte efter ny drivrutin för ' + id; },
    kor: function () {
      return { ok: true, medd: 'Windows har fastställt att den bästa drivrutinen för enheten redan är installerad.' };
    }
  };

  // ---- Nätverksinställningar ----
  A['nat.adapterAv'] = {
    text: 'Inaktiverade nätverkskortet',
    kor: function (v, pc) {
      pc.nic.aktiverad = false;
      var e = hittaEnhet(pc, 'natverk'); if (e && e.status === 'ok') { e.foreInaktivering = 'ok'; e.status = 'inaktiverad'; }
      return { ok: true, medd: 'Nätverkskortet Ethernet är inaktiverat.' };
    }
  };
  A['nat.adapterPa'] = {
    text: 'Aktiverade nätverkskortet',
    kor: function (v, pc) {
      pc.nic.aktiverad = true;
      var e = hittaEnhet(pc, 'natverk'); if (e && e.status === 'inaktiverad') e.status = e.foreInaktivering || 'ok';
      SIM.dhcpFornya(v, pc);
      return { ok: true, medd: 'Nätverkskortet Ethernet är aktiverat.' };
    }
  };
  // a = { dhcp, ip, mask, gateway, dnsAuto, dns1, dns2 }
  A['nat.sparaIpv4'] = {
    text: function (a) {
      return 'Ändrade IPv4-inställningar: ' + (a.dhcp ? 'IP automatiskt (DHCP)' : 'statisk IP ' + a.ip) +
        ', ' + (a.dnsAuto && a.dhcp ? 'DNS automatiskt' : 'DNS ' + [a.dns1, a.dns2].filter(Boolean).join(', '));
    },
    kor: function (v, pc, a) {
      var nic = pc.nic;
      if (!a.dhcp) {
        if (!SIM.giltigIp(a.ip)) return { ok: false, medd: 'IP-adressen är inte giltig. Skriv fyra tal 0–255 med punkter emellan.' };
        if (!SIM.giltigIp(a.mask)) return { ok: false, medd: 'Nätmasken är inte giltig. Vanligast är 255.255.255.0.' };
        if (a.gateway && !SIM.giltigIp(a.gateway)) return { ok: false, medd: 'Standard-gatewayen är inte en giltig adress.' };
      }
      var dns = [a.dns1, a.dns2].filter(function (x) { return x && x.trim(); });
      var dnsAuto = !!a.dnsAuto && !!a.dhcp; // utan DHCP måste DNS skrivas in för hand
      if (!dnsAuto) {
        for (var i = 0; i < dns.length; i++) {
          if (!SIM.giltigIp(dns[i])) return { ok: false, medd: 'DNS-servern "' + dns[i] + '" är inte en giltig adress.' };
        }
      }
      nic.dhcp = !!a.dhcp;
      nic.dnsAuto = dnsAuto;
      if (!nic.dhcp) nic.statisk = { ip: a.ip.trim(), mask: a.mask.trim(), gateway: (a.gateway || '').trim(), dns: dns };
      else { nic.statisk.dns = dnsAuto ? [] : dns; SIM.dhcpFornya(v, pc); }
      return { ok: true, medd: 'Inställningarna är sparade.' };
    }
  };
  A['nat.sparaProxy'] = {
    text: function (a) { return a.aktiv ? 'Slog på proxyserver ' + a.adress + ':' + a.port : 'Stängde av proxyservern'; },
    kor: function (v, pc, a) {
      pc.proxy.aktiv = !!a.aktiv;
      if (a.aktiv) { pc.proxy.adress = a.adress || ''; pc.proxy.port = a.port || ''; }
      return { ok: true, medd: a.aktiv ? 'Proxyservern är påslagen.' : 'Proxyservern är avstängd. Webbläsaren ansluter nu direkt.' };
    }
  };

  // ---- Lagring ----
  // a = { temp, papperskorg, uppdatering }  (true = rensa den delen)
  A['disk.rensa'] = {
    text: 'Körde Diskrensning',
    kor: function (v, pc, a) {
      var d = pc.disk; var fore = SIM.diskLedig(pc);
      if (a.temp) {
        d.tempGB = 0.1;
        Object.keys(pc.filer).forEach(function (f) { if (/\\AppData\\Local\\Temp\\/i.test(f)) delete pc.filer[f]; });
      }
      if (a.papperskorg) d.papperskorgGB = 0;
      if (a.uppdatering) d.uppdateringGB = 0.2;
      var frigjort = Math.round((SIM.diskLedig(pc) - fore) * 10) / 10;
      if (frigjort <= 0) return { ok: true, medd: 'Det fanns inget att rensa i de valda kategorierna.' };
      return { ok: true, medd: 'Diskrensningen frigjorde ' + frigjort + ' GB.' };
    }
  };
  A['backup.kor'] = {
    text: 'Säkerhetskopierade användarens filer till \\\\FIL01\\Backup',
    kor: function (v, pc) {
      var s = v.server;
      if (!SIM.kanNa(v, pc, s.ip).ok) return { ok: false, medd: 'Det går inte att nå servern FIL01. Säkerhetskopieringen avbröts.' };
      var antal = Object.keys(pc.filer).filter(function (f) { return f.indexOf('C:\\Users\\' + pc.anvandare + '\\D') === 0; }).length;
      pc.backup.gjord = true;
      s.backuper[pc.anvandare] = antal;
      return { ok: true, medd: antal + ' filer kopierades till \\\\FIL01\\Backup\\' + pc.anvandare + '.', antal: antal };
    }
  };

  // ---- Skrivare ----
  A['skrivare.testsida'] = {
    text: 'Skrev ut en testsida',
    kor: function (v, pc) { return SIM.skrivUt(v, pc, 'Testsida'); }
  };
  A['skrivare.avbryt'] = {
    text: 'Försökte avbryta ett dokument i utskriftskön',
    kor: function (v, pc, id) {
      var j = pc.utskriftsko.filter(function (x) { return x.id === Number(id); })[0];
      if (!j) return { ok: false, medd: 'Dokumentet finns inte i kön.' };
      if (pc.tjanster.Spooler.status !== 'Running') return { ok: false, medd: 'Kön går inte att ändra när Print Spooler är stoppad.' };
      if (j.fastnat) { j.status = 'Deleting - Error'; return { ok: false, medd: 'Dokumentet står kvar med status "Deleting". Det går inte att ta bort härifrån.' }; }
      taBortJobb(pc, j);
      return { ok: true, medd: 'Dokumentet togs bort ur kön.' };
    }
  };
  A['skrivare.rensaSpool'] = {
    text: 'Tömde spoolmappen (C:\\Windows\\System32\\spool\\PRINTERS)',
    kor: function (v, pc) {
      if (pc.tjanster.Spooler.status === 'Running') {
        return { ok: false, medd: 'Filerna används av Print Spooler och går inte att ta bort. Stoppa tjänsten först.' };
      }
      var n = 0;
      Object.keys(pc.filer).forEach(function (f) { if (f.indexOf(SIM.SPOOL_MAPP + '\\') === 0) { delete pc.filer[f]; n++; } });
      return { ok: true, medd: n + ' filer togs bort ur spoolmappen.' };
    }
  };

  // ---- Datum och tid ----
  A['tid.synka'] = {
    text: 'Synkroniserade klockan mot internet (time.windows.com)',
    kor: function (v, pc) {
      if (pc.tjanster.W32Time.status !== 'Running') return { ok: false, medd: 'Tjänsten Windows Time körs inte.' };
      var r = SIM.slaUpp(v, pc, 'time.windows.com');
      if (r.fel || !SIM.kanNa(v, pc, r.ip).ok) return { ok: false, medd: 'Det gick inte att nå tidsservern time.windows.com.' };
      pc.klockfelMs = 0;
      return { ok: true, medd: 'Klockan är synkroniserad.' };
    }
  };
  A['tid.stall'] = {
    text: 'Ställde klockan för hand',
    kor: function (v, pc) { pc.klockfelMs = 0; return { ok: true, medd: 'Datum och tid är inställda.' }; }
  };

  // ---- Lokala användare ----
  A['konto.lasUpp'] = {
    text: function (namn) { return 'Låste upp kontot ' + namn; },
    kor: function (v, pc, namn) {
      var k = pc.konton[namn];
      if (!k) return { ok: false, medd: 'Kontot finns inte.' };
      k.last = false; k.aktiv = true;
      return { ok: true, medd: 'Kontot ' + namn + ' är upplåst.' };
    }
  };

  // ---- Windows-säkerhet ----
  A['sakerhet.uppdatera'] = {
    text: 'Uppdaterade virusdefinitionerna',
    kor: function (v, pc) {
      pc.sakerhet.definitionerAktuella = true;
      var natet = SIM.kanNa(v, pc, '8.8.8.8').ok;
      return { ok: true, medd: natet ? 'Nya definitioner hämtades från internet.' : 'Datorn har inget nät, så du uppdaterade från ett rent USB-minne med ett offline-paket.' };
    }
  };
  A['sakerhet.snabbsok'] = {
    text: 'Körde en snabbsökning efter skadeprogram',
    kor: function (v, pc) {
      pc.sakerhet.senasteSokning = 'Snabbsökning: inga hot hittades';
      return { ok: true, medd: 'Snabbsökningen hittade inga hot. (En snabbsökning tittar bara på de vanligaste platserna.)' };
    }
  };
  A['sakerhet.fullsok'] = {
    text: 'Körde en fullständig sökning efter skadeprogram',
    kor: function (v, pc) {
      var s = pc.skadeprogram;
      if (!s || !s.aktivt) { pc.sakerhet.senasteSokning = 'Fullständig sökning: inga hot hittades'; return { ok: true, medd: 'Fullständig sökning klar. Inga hot hittades.' }; }
      if (!pc.sakerhet.definitionerAktuella) {
        pc.sakerhet.senasteSokning = 'Fullständig sökning: inga hot hittades (gamla definitioner)';
        return { ok: true, medd: 'Fullständig sökning klar. Inga hot hittades. Obs: virusdefinitionerna är 214 dagar gamla.', missade: true };
      }
      var varSrPa = pc.sakerhet.systematerstallning;
      var varNatPa = SIM.natKonfig(pc).tillstand === 'ok';
      rensaSkadeprogram(pc);
      pc.sakerhet.senasteSokning = 'Fullständig sökning: 1 hot borttaget (' + s.namn + ')';
      return { ok: true, medd: 'Hot hittat: ' + s.namn + '. Hotet har tagits bort och lagts i karantän.', rensade: true, srPa: varSrPa, natPa: varNatPa };
    }
  };
  A['sakerhet.schemalagg'] = {
    text: 'Schemalade en automatisk sökning varje vecka',
    kor: function (v, pc) { pc.sakerhet.schemalagd = true; return { ok: true, medd: 'En fullständig sökning körs nu automatiskt varje fredag kl. 12.00.' }; }
  };
  A['sakerhet.aterstallningAv'] = {
    text: 'Stängde av Systemåterställning (tar bort gamla återställningspunkter)',
    kor: function (v, pc) {
      pc.sakerhet.systematerstallning = false;
      pc.sakerhet.aterstallningspunkter = [];
      if (pc.skadeprogram) pc.skadeprogram.iAterstallning = false;
      return { ok: true, medd: 'Systemåterställning är avstängd och alla gamla återställningspunkter är borttagna.' };
    }
  };
  A['sakerhet.aterstallningPa'] = {
    text: 'Slog på Systemåterställning',
    kor: function (v, pc) { pc.sakerhet.systematerstallning = true; return { ok: true, medd: 'Systemåterställning är påslagen.' }; }
  };
  A['sakerhet.skapaPunkt'] = {
    text: 'Skapade en ny återställningspunkt',
    kor: function (v, pc) {
      if (!pc.sakerhet.systematerstallning) return { ok: false, medd: 'Systemåterställning är avstängd. Slå på den först.' };
      var smittad = !!(pc.skadeprogram && pc.skadeprogram.aktivt);
      pc.sakerhet.aterstallningspunkter.push({ namn: 'Skapad av IT-support', ny: true, smittad: smittad });
      if (smittad) pc.skadeprogram.iAterstallning = true;
      return { ok: true, medd: 'Återställningspunkten är skapad.' };
    }
  };

  // ---- Filer (Anteckningar/notepad) ----
  A['fil.spara'] = {
    text: function (a) { return 'Sparade filen ' + a.sokvag; },
    kor: function (v, pc, a) {
      pc.filer[a.sokvag] = { text: a.text };
      return { ok: true, medd: 'Filen är sparad.' };
    }
  };

  // ---- Fysiskt: utsidan ----
  A['fysisk.natkabelI'] = {
    text: 'Satte i nätverkskabeln',
    kor: function (v, pc) {
      if (pc.nic.kabel) return { ok: true, medd: 'Kabeln satt redan i. Du trycker till den en extra gång.' };
      pc.nic.kabel = true; SIM.dhcpFornya(v, pc);
      return { ok: true, medd: 'Du trycker in nätverkskabeln tills det klickar. Länklampan tänds.' };
    }
  };
  A['fysisk.natkabelUr'] = {
    text: 'Drog ur nätverkskabeln',
    kor: function (v, pc) { pc.nic.kabel = false; return { ok: true, medd: 'Du drar ur nätverkskabeln. Datorn är nu skild från nätet.' }; }
  };
  A['fysisk.stromkabelI'] = {
    text: 'Satte i strömkabeln',
    kor: function (v, pc) { pc.hardvara.stromkabel = true; return { ok: true, medd: 'Strömkabeln sitter i.' }; }
  };
  A['fysisk.stromkabelUr'] = {
    text: 'Drog ur strömkabeln',
    kor: function (v, pc) {
      if (pc.pa) return { ok: false, medd: 'Datorn är igång. Stäng av Windows först, annars kan filer skadas.' };
      pc.hardvara.stromkabel = false; return { ok: true, medd: 'Strömkabeln är urdragen.' };
    }
  };
  A['fysisk.brytarePa'] = {
    text: 'Slog på brytaren på nätdelen',
    kor: function (v, pc) { pc.hardvara.natdelBrytare = true; return { ok: true, medd: 'Brytaren står nu på I (på).' }; }
  };
  A['fysisk.grenuttagPa'] = {
    text: 'Slog på grenuttaget',
    kor: function (v, pc) { pc.hardvara.grenuttag = true; return { ok: true, medd: 'Grenuttagets lampa tänds.' }; }
  };
  A['fysisk.skarmkabelI'] = {
    text: 'Satte i skärmkabeln ordentligt',
    kor: function (v, pc) { pc.hardvara.skarmkabel = true; return { ok: true, medd: 'Du trycker fast skärmkabeln i båda ändar.' }; }
  };
  A['fysisk.skarmPa'] = {
    text: 'Slog på skärmen',
    kor: function (v, pc) { pc.hardvara.skarmPa = true; return { ok: true, medd: 'Skärmens lampa tänds.' }; }
  };

  // ---- Fysiskt: inuti datorn ----
  A['fysisk.esdPa'] = {
    text: 'Tog på ESD-armband',
    kor: function (v, pc) { pc.hardvara.esd = true; return { ok: true, medd: 'Du sätter på dig ESD-armbandet och klämmer fast det i chassit. Nu kan statisk elektricitet inte skada komponenterna.' }; }
  };
  A['fysisk.oppnaChassi'] = {
    text: 'Öppnade chassit',
    kor: function (v, pc) {
      if (pc.pa) return { ok: false, medd: 'Stopp! Datorn är igång. Stäng av den först.' };
      if (pc.hardvara.stromkabel) return { ok: false, medd: 'Stopp! Dra ur strömkabeln innan du öppnar datorn. Nätdelen ger ström även när datorn är av.' };
      pc.hardvara.chassiOppet = true;
      return { ok: true, medd: 'Du skruvar loss sidoplåten och lägger den åt sidan.' };
    }
  };
  A['fysisk.stangChassi'] = {
    text: 'Stängde chassit',
    kor: function (v, pc) { pc.hardvara.chassiOppet = false; return { ok: true, medd: 'Sidoplåten sitter på plats igen.' }; }
  };
  A['fysisk.ramSattOm'] = {
    text: 'Tog ur och satte tillbaka minneskorten (RAM)',
    kor: function (v, pc) {
      var k = kravInuti(pc); if (k) return { ok: false, medd: k };
      pc.hardvara.ramSitter = true;
      return medEsd(pc, { ok: true, medd: 'Du tar ur minneskorten och trycker tillbaka dem tills spärrarna klickar på båda sidor.' });
    }
  };
  A['fysisk.blasRent'] = {
    text: 'Blåste rent fläktar och kylfläns med tryckluft',
    kor: function (v, pc) {
      var k = kravInuti(pc); if (k) return { ok: false, medd: k };
      pc.hardvara.damm = false;
      return medEsd(pc, { ok: true, medd: 'Du håller fast fläkten med ett finger och blåser bort dammet med korta stötar av tryckluft. Ett grått moln lämnar datorn.' });
    }
  };
  A['fysisk.bytCmos'] = {
    text: 'Bytte moderkortets batteri (CR2032)',
    kor: function (v, pc) {
      var k = kravInuti(pc); if (k) return { ok: false, medd: k };
      pc.hardvara.cmosBatteri = true;
      return medEsd(pc, { ok: true, medd: 'Du petar ur det gamla batteriet och sätter i ett nytt CR2032.' });
    }
  };
  A['fysisk.bytDisk'] = {
    text: 'Bytte hårddisken mot en ny och la tillbaka Windows från företagets avbild',
    kor: function (v, pc) {
      var k = kravInuti(pc); if (k) return { ok: false, medd: k };
      var h = pc.hardvara;
      h.disk = { modell: 'Samsung SSD 870 EVO 500GB', smart: 'OK', klickar: false };
      pc.disk.totalGB = 465;
      var hem = 'C:\\Users\\' + pc.anvandare + '\\D';
      if (pc.backup.gjord) {
        return medEsd(pc, { ok: true, medd: 'Den nya disken sitter i. Du lägger tillbaka Windows från företagets avbild och kopierar tillbaka användarens filer från \\\\FIL01\\Backup.' });
      }
      Object.keys(pc.filer).forEach(function (f) { if (f.indexOf(hem) === 0) delete pc.filer[f]; });
      pc.dataForlorad = true;
      return medEsd(pc, { ok: true, medd: 'Den nya disken sitter i och Windows är tillbaka. Men det fanns ingen säkerhetskopia: användarens dokument låg bara på den gamla disken och är borta.' });
    }
  };

  // ---- Fysiskt: skrivaren och routern ----
  A['skrivare.fyllPapper'] = {
    text: 'Fyllde på papper i skrivaren',
    kor: function (v) { v.skrivare.papper = 250; return { ok: true, medd: 'Du lägger i en ny bunt papper och skjuter in facket.' }; }
  };
  A['skrivare.taBortStopp'] = {
    text: 'Tog bort papper som fastnat i skrivaren',
    kor: function (v) {
      if (!v.skrivare.pappersstopp) return { ok: true, medd: 'Du öppnar bakluckan. Inget papper har fastnat.' };
      v.skrivare.pappersstopp = false;
      return { ok: true, medd: 'Du öppnar bakluckan och drar försiktigt ut ett skrynkligt ark med båda händerna.' };
    }
  };
  A['skrivare.startaOm'] = {
    text: 'Startade om skrivaren',
    kor: function () { return { ok: true, medd: 'Skrivaren stängs av, startar igen och värmer upp.' }; }
  };
  A['router.startaOm'] = {
    text: 'Startade om routern',
    kor: function (v) {
      return { ok: true, medd: 'Routern startar om. Efter en minut lyser lamporna igen. Internet-lampan lyser ' + (v.router.wanUppe ? 'grönt.' : 'fortfarande rött.') };
    }
  };

  // ============================================================
  //  Nytt i version 2: fler saker att titta på
  // ============================================================
  var T = SIM.titta;
  T['pc.wifi'] = function (varld, pc) {
    var w = pc.wifi;
    if (!w) return 'Den här datorn har inget Wi-Fi. Den sitter med kabel.';
    if (w.flygplanslage) return 'Nere vid klockan syns en liten flygplansikon i stället för Wi-Fi-ikonen. På tangentbordet lyser lampan på flygplanstangenten (F12).';
    if (!w.pa) return 'Wi-Fi-ikonen nere vid klockan är överstruken: Wi-Fi är avstängt.';
    if (!w.ansluten) return 'Wi-Fi-ikonen visar en jordglob med ett förbudstecken: inte ansluten till något nät.';
    return 'Wi-Fi-ikonen visar fulla staplar. Håller du musen över den står det: "' + w.ansluten + (w.ansluten === varld.router.gast.ssid ? ' – Ansluten, säkrad (gästnät)"' : ' – Ansluten, säkrad"');
  };
  T['pc.usb'] = function (varld, pc) {
    return pc.hardvara.usbSticka
      ? 'Det sitter en USB-sticka i porten på framsidan. Det står "Semesterbilder 2026" på den med tusch.'
      : 'USB-portarna på framsidan är tomma.';
  };
  T['pc.projektor'] = function (varld, pc) {
    if (!pc.bildskarm.projektor) return 'Det finns ingen projektor inkopplad.';
    var visar = pc.pa && pc.bildskarm.lage !== 'pc';
    return 'Projektorn i taket är på och HDMI-kabeln sitter i både datorn och väggen. Projektorn visar ' +
      (visar ? 'skrivbordet från datorn.' : 'en blå ruta: "No signal – HDMI 1". Datorns egen skärm visar bilden som vanligt.');
  };
  T['pc.sprakfalt'] = function (varld, pc) {
    var t = pc.tangentbord;
    return 'Nere till höger vid klockan står det "' + (t.aktiv === 'sv-SE' ? 'SVE' : 'ENG') + '". ' +
      (t.layouter.length > 1 ? 'Klickar du på det syns två tangentbordslayouter: Svenska och English (United States).' : 'Det finns bara en tangentbordslayout: Svenska.');
  };
  T['pc.headset'] = function () {
    return 'Headsetet sitter i USB-porten. På sladden finns en mute-knapp, och den lyser inte rött, så den är inte intryckt. I Ljudinställningar rör sig mikrofonstapeln när du pratar i headsetet.';
  };
  T['pc.boot'] = function (varld, pc) {
    var u = pc.uppdatering;
    if (u.winre) return 'Blå skärm: "Choose an option" med valen Continue, Troubleshoot och Turn off your PC. Du är i återställningsmiljön (WinRE).';
    if (u.loop) return 'Du ser datorn starta: "Working on updates 100% complete. Don\'t turn off your computer." Sedan "We couldn\'t complete the updates. Undoing changes." Den startar om och samma sak händer igen.';
    if (pc.bitlocker.last) return 'Blå skärm: "BitLocker recovery – Enter the recovery key for this drive. Use the number keys or function keys F1–F10. Key ID: ' + pc.bitlocker.nyckelId + '". Under står det att man hittar nyckeln på aka.ms/myrecoverykey.';
    if (pc.bootfel) return 'Svart skärm med vit text: "Reboot and Select proper Boot device or Insert Boot Media in selected Boot device and press a key".';
    if (!pc.pa) return 'Datorn är avstängd.';
    return 'Datorn startar normalt och visar Windows-skrivbordet.';
  };
  T['skrivare.utkorg'] = function (varld) {
    var s = varld.skrivare;
    if (s.senastSkrap) return 'I utkorgen ligger en hög papper fulla av konstiga tecken: "@PJL ENTER LANGUAGE = PCL ... ÿØÿà ... %%[ ProductName ]". Inte ett enda läsbart ord.';
    if (s.senastUtskrivet) return 'I utkorgen ligger senaste utskriften, "' + s.senastUtskrivet + '". Den ser bra ut.';
    return 'Utkorgen är tom.';
  };
  T['mobil'] = function (varld, pc) {
    var m = pc.mobil;
    if (!m.losenOk) return 'Användaren visar sin telefon (' + m.namn + '). Mejlappen har en röd ruta: "Kan inte hämta e-post. Lösenordet för ' + pc.anvandare + '@oresund.example är felaktigt." Telefonen försöker igen var femte minut.';
    if (m.lagringFull) return 'Telefonen säger "Lagringsutrymmet är nästan fullt".';
    return 'Mejlappen på telefonen (' + m.namn + ') hämtar mejl utan felmeddelanden.';
  };
  T['pc.skrivbord'] = function (varld, pc) {
    var sp = pc.skadeprogram;
    if (sp && sp.krypterar) {
      return 'Skrivbordsbakgrunden är utbytt mot en röd bild: "DINA FILER ÄR KRYPTERADE. Betala 2 Bitcoin för att få tillbaka dem." På skrivbordet ligger filen LAS_MIG_FILERNA.txt. Dokumenten heter nu saker som "Kundlista.xlsx.locked".';
    }
    return 'Skrivbordet ser ut som vanligt.';
  };

  // ============================================================
  //  Nytt i version 2: fler åtgärder
  //  "lasbar: true" i svaret = åtgärden ÄNDRAR INGENTING på datorn
  //  (den räknas då som en undersökning, inte en ändring).
  // ============================================================

  // ---- Wi-Fi ----
  A['wifi.flygplanslage'] = {
    text: function (pa) { return pa ? 'Slog PÅ flygplansläget' : 'Stängde av flygplansläget'; },
    kor: function (v, pc, pa) {
      if (!pc.wifi) return { ok: false, medd: 'Den här datorn har inget Wi-Fi.' };
      pc.wifi.flygplanslage = !!pa;
      if (pa) { pc.wifi.ansluten = ''; }
      SIM.wifiSynk(v, pc);
      return { ok: true, medd: pa ? 'Flygplansläget är på. Allt trådlöst är avstängt.' : 'Flygplansläget är av. ' + (pc.wifi.ansluten ? 'Datorn ansluter till ' + pc.wifi.ansluten + '.' : 'Inget sparat nät hittades.') };
    }
  };
  A['wifi.anslut'] = {
    text: function (ssid) { return 'Anslöt laptopen till Wi-Fi-nätet ' + ssid; },
    kor: function (v, pc, ssid) {
      var w = pc.wifi;
      if (!w) return { ok: false, medd: 'Den här datorn har inget Wi-Fi.' };
      if (w.flygplanslage || !w.pa) return { ok: false, medd: 'Wi-Fi är avstängt (flygplansläge). Slå på det först.' };
      var p = w.profiler[ssid];
      if (!p) { w.profiler[ssid] = p = { autoAnslut: true, losenRatt: true }; }
      if (!p.losenRatt) return { ok: false, medd: 'Det gick inte att ansluta till ' + ssid + '. Det sparade lösenordet stämmer inte.' };
      w.ansluten = ssid; pc.nic.kabel = false; SIM.wifiSynk(v, pc);
      return { ok: true, medd: 'Laptopen är ansluten till ' + ssid + '.' };
    }
  };
  A['wifi.koppla'] = {
    text: 'Kopplade från Wi-Fi',
    kor: function (v, pc) {
      if (!pc.wifi) return { ok: false, medd: 'Den här datorn har inget Wi-Fi.' };
      var gammal = pc.wifi.ansluten; pc.wifi.ansluten = '';
      // Koppla från ska inte direkt ansluta till samma nät igen.
      var p = pc.wifi.profiler[gammal]; var auto = p && p.autoAnslut;
      if (p) p.autoAnslut = false;
      SIM.wifiSynk(v, pc);
      if (p) p.autoAnslut = auto;
      return { ok: true, medd: 'Laptopen är frånkopplad från ' + (gammal || 'Wi-Fi') + '.' };
    }
  };
  A['wifi.glom'] = {
    text: function (ssid) { return 'Glömde Wi-Fi-nätet ' + ssid + ' (tog bort den sparade profilen)'; },
    kor: function (v, pc, ssid) {
      var w = pc.wifi;
      if (!w || !w.profiler[ssid]) return { ok: false, medd: 'Det finns ingen sparad profil som heter ' + ssid + '.' };
      delete w.profiler[ssid];
      if (w.ansluten === ssid) { w.ansluten = ''; }
      SIM.wifiSynk(v, pc);
      return { ok: true, medd: 'Profilen ' + ssid + ' är borttagen. Laptopen ansluter inte till det nätet av sig själv längre.' + (w.ansluten ? ' Den sitter nu på ' + w.ansluten + '.' : '') };
    }
  };
  A['wifi.autoAnslut'] = {
    text: function (ssid) { return 'Ändrade "Anslut automatiskt" för ' + ssid; },
    kor: function (v, pc, ssid) {
      var p = pc.wifi && pc.wifi.profiler[ssid];
      if (!p) return { ok: false, medd: 'Det finns ingen sparad profil som heter ' + ssid + '.' };
      p.autoAnslut = !p.autoAnslut;
      return { ok: true, medd: '"Anslut automatiskt" är ' + (p.autoAnslut ? 'på' : 'av') + ' för ' + ssid + '.' };
    }
  };

  // ---- Bildskärm (Win+P) ----
  var LAGEN = { pc: 'Endast datorns skärm', dubbla: 'Duplicera', utoka: 'Utöka', andra: 'Endast andra skärmen' };
  SIM.SKARMLAGEN = LAGEN;
  A['skarm.lage'] = {
    text: function (l) { return 'Bytte bildskärmsläge till "' + (LAGEN[l] || l) + '"'; },
    kor: function (v, pc, l) {
      if (!LAGEN[l]) return { ok: false, medd: 'Okänt läge.' };
      pc.bildskarm.lage = l;
      return { ok: true, medd: 'Bildskärmsläget är nu "' + LAGEN[l] + '".' + (pc.bildskarm.projektor && l !== 'pc' ? ' Projektorn tänds med bilden.' : '') };
    }
  };

  // ---- Tangentbordslayout ----
  A['tangent.aktiv'] = {
    text: function (l) { return 'Bytte tangentbordslayout till ' + (l === 'sv-SE' ? 'Svenska' : 'English (US)'); },
    kor: function (v, pc, l) {
      if (pc.tangentbord.layouter.indexOf(l) === -1) return { ok: false, medd: 'Layouten finns inte installerad.' };
      pc.tangentbord.aktiv = l;
      return { ok: true, medd: 'Tangentbordet är nu ' + (l === 'sv-SE' ? 'svenskt. Å, Ä och Ö hamnar rätt.' : 'amerikanskt.') };
    }
  };
  A['tangent.taBort'] = {
    text: function (l) { return 'Tog bort tangentbordslayouten ' + l; },
    kor: function (v, pc, l) {
      var t = pc.tangentbord;
      if (t.layouter.indexOf(l) === -1) return { ok: false, medd: 'Layouten finns inte.' };
      if (t.layouter.length === 1) return { ok: false, medd: 'Det måste finnas minst en layout.' };
      t.layouter = t.layouter.filter(function (x) { return x !== l; });
      if (t.aktiv === l) t.aktiv = t.layouter[0];
      return { ok: true, medd: 'Layouten ' + l + ' är borttagen. Nu finns bara ' + t.layouter.join(', ') + ', så Alt+Shift kan inte byta av misstag.' };
    }
  };

  // ---- Sekretess ----
  A['integritet.mikrofon'] = {
    text: function (pa) { return pa ? 'Gav appar åtkomst till mikrofonen (Sekretess)' : 'Stängde av appars åtkomst till mikrofonen'; },
    kor: function (v, pc, pa) {
      pc.integritet.mikrofon = !!pa;
      return { ok: true, medd: 'Åtkomst till mikrofonen är nu ' + (pa ? 'PÅ.' : 'AV.') };
    }
  };

  // ---- USB och startordning ----
  A['fysisk.taUrUsb'] = {
    text: 'Tog ur USB-stickan',
    kor: function (v, pc) {
      if (!pc.hardvara.usbSticka) return { ok: true, medd: 'Det sitter ingen USB-sticka i datorn.' };
      pc.hardvara.usbSticka = false;
      return { ok: true, medd: 'Du drar ut USB-stickan och lägger den på skrivbordet.' };
    }
  };

  // ---- Skrivardrivrutin ----
  SIM.SKRIVARDRIVRUTINER = ['Brother HL-L5210DN series', 'Generic / Text Only', 'Microsoft PS Class Driver'];
  A['skrivare.drivrutin'] = {
    text: function (d) { return 'Bytte skrivardrivrutin till ' + d; },
    kor: function (v, pc, d) {
      if (SIM.SKRIVARDRIVRUTINER.indexOf(d) === -1) return { ok: false, medd: 'Drivrutinen finns inte.' };
      pc.skrivare[0].drivrutin = d;
      return { ok: true, medd: 'Skrivaren använder nu drivrutinen "' + d + '".' };
    }
  };

  // ---- Logga ut och in (läser in nya grupper) ----
  A['dator.loggaUtIn'] = {
    text: 'Bad användaren logga ut och logga in igen',
    kor: function (v, pc) {
      if (!pc.pa) return { ok: false, medd: 'Datorn är avstängd.' };
      var konto = v.katalog.anvandare[pc.anvandare];
      if (konto && konto.last) return { ok: false, medd: 'Inloggningen misslyckas: kontot är utelåst.' };
      if (konto) pc.token = konto.grupper.slice();
      var osparat = pc.processer.some(function (p) { return p.osparat; });
      pc.processer = pc.processer.filter(function (p) { return p.system || p.franAutostart; });
      return { ok: true, osparat: osparat, medd: 'Användaren loggar ut och in igen. Windows läser in kontots grupper på nytt.' };
    }
  };

  // ---- Mobilen ----
  A['mobil.uppdateraLosen'] = {
    text: 'Skrev in det nya lösenordet i mejlappen på användarens mobil',
    kor: function (v, pc) {
      pc.mobil.losenOk = true;
      return { ok: true, medd: 'Användaren skriver själv in sitt nya lösenord i mejlappen (du tittar bort). Mejlen börjar strömma in.' };
    }
  };

  // ---- BitLocker ----
  A['bitlocker.skrivNyckel'] = {
    text: 'Skrev in en BitLocker-återställningsnyckel',
    kor: function (v, pc) {
      var b = pc.bitlocker;
      if (!b.last) return { ok: false, medd: 'Datorn frågar inte efter någon nyckel.' };
      var n = v.urklipp;
      if (!n || n.typ !== 'bitlocker') return { ok: false, medd: 'Du har ingen nyckel att skriva in. Leta upp den i adminportalen (fliken Admin, BitLocker) och kopiera den först.' };
      if (n.id !== b.nyckelId) {
        b.felForsok++;
        return { ok: false, medd: 'Du skriver in nyckeln med ID ' + n.id + '. "That key didn\'t work. Try again." Nyckel-ID på skärmen är ' + b.nyckelId + '.' };
      }
      b.last = false;
      return { ok: true, medd: 'Nyckeln stämmer. Disken låses upp och Windows startar.' };
    }
  };
  A['bitlocker.pausa'] = {
    text: 'Pausade BitLocker-skyddet tills nästa omstart (Suspend protection)',
    kor: function (v, pc) {
      if (!pc.bitlocker.pa) return { ok: false, medd: 'BitLocker är inte påslaget på den här datorn.' };
      pc.bitlocker.pausad = true;
      return { ok: true, medd: 'BitLocker-skyddet är pausat. Nu går det att uppdatera BIOS utan att datorn frågar efter nyckeln.' };
    }
  };

  // ---- Återställningsmiljön (WinRE) ----
  A['winre.starta'] = {
    text: 'Startade datorn i återställningsmiljön (WinRE)',
    kor: function (v, pc) {
      if (pc.uppdatering.winre) return { ok: true, lasbar: true, medd: 'Datorn står redan i återställningsmiljön.' };
      pc.uppdatering.winre = true; pc.pa = true;
      return { ok: true, lasbar: true, medd: 'Efter tre avbrutna starter visar Windows av sig själv "Automatic Repair" och sedan menyn "Choose an option". Du är i WinRE.' };
    }
  };
  function iWinre(pc) { return pc.uppdatering.winre ? null : 'Du måste vara i återställningsmiljön (WinRE) först.'; }
  A['winre.startupRepair'] = {
    text: 'Körde Startup Repair (Startreparation) i WinRE',
    kor: function (v, pc) {
      var k = iWinre(pc); if (k) return { ok: false, medd: k };
      return { ok: true, lasbar: true, medd: 'Startup Repair kör en stund. "Startup Repair couldn\'t repair your PC." Den hittade inget fel på startfilerna.' };
    }
  };
  A['winre.avinstallera'] = {
    text: 'Avinstallerade den senaste kvalitetsuppdateringen i WinRE (Uninstall Updates)',
    kor: function (v, pc) {
      var k = iWinre(pc); if (k) return { ok: false, medd: k };
      var u = pc.uppdatering;
      if (!u.trasig) return { ok: true, medd: 'Uppdateringen ' + u.senaste + ' är avinstallerad.' };
      u.loop = false; u.trasig = false; u.avinstallerad = u.senaste; u.winre = false;
      pc.pa = true; bootRutin(v, pc);
      return { ok: true, medd: 'Uppdateringen ' + u.avinstallerad + ' avinstalleras. Datorn startar om och Windows kommer upp som vanligt.' };
    }
  };
  A['winre.systemAterstallning'] = {
    text: 'Körde Systemåterställning (System Restore) från WinRE',
    kor: function (v, pc) {
      var k = iWinre(pc); if (k) return { ok: false, medd: k };
      if (!pc.sakerhet.aterstallningspunkter.length) return { ok: false, medd: 'Det finns inga återställningspunkter.' };
      var u = pc.uppdatering;
      u.loop = false; u.trasig = false; u.avinstallerad = u.senaste; u.winre = false;
      pc.pa = true; bootRutin(v, pc);
      return { ok: true, medd: 'Datorn går tillbaka till återställningspunkten från i går. Uppdateringen försvinner med den. Windows startar.' };
    }
  };
  A['winre.aterstallDatorn'] = {
    text: 'Körde "Reset this PC" (installerade om Windows) från WinRE',
    kor: function (v, pc) {
      var k = iWinre(pc); if (k) return { ok: false, medd: k };
      var hem = 'C:\\Users\\' + pc.anvandare + '\\D';
      Object.keys(pc.filer).forEach(function (f) { if (f.indexOf(hem) === 0) delete pc.filer[f]; });
      pc.dataForlorad = true;
      var u = pc.uppdatering; u.loop = false; u.trasig = false; u.winre = false;
      pc.pa = true; bootRutin(v, pc);
      return { ok: true, raderade: true, medd: 'Windows installeras om från början. Efter en timme startar datorn, men alla program och användarens filer på datorn är borta.' };
    }
  };
  A['winre.lamna'] = {
    text: 'Lämnade återställningsmiljön (Continue)',
    kor: function (v, pc) {
      if (!pc.uppdatering.winre) return { ok: false, medd: 'Du är inte i återställningsmiljön.' };
      pc.uppdatering.winre = false; bootRutin(v, pc);
      return { ok: true, lasbar: true, medd: pc.uppdatering.loop ? 'Datorn startar... och fastnar i samma omstartsloop igen.' : 'Windows startar.' };
    }
  };

  // ============================================================
  //  Adminportalen: det du gör från DIN egen dator
  //  (Active Directory, Microsoft 365, BitLocker-nycklar, routern
  //  och servern). Argumentet "a" innehåller vem eller vad.
  // ============================================================
  function konto(v, namn) { return v.katalog.anvandare[namn]; }
  A['ad.laggTillGrupp'] = {
    text: function (a) { return 'Lade till ' + a.konto + ' i gruppen ' + a.grupp + ' (Active Directory)'; },
    kor: function (v, pc, a) {
      var k = konto(v, a.konto);
      if (!k || !SIM.GRUPPER[a.grupp]) return { ok: false, medd: 'Kontot eller gruppen finns inte.' };
      if (k.grupper.indexOf(a.grupp) !== -1) return { ok: false, medd: a.konto + ' är redan med i ' + a.grupp + '.' };
      k.grupper.push(a.grupp);
      return { ok: true, medd: a.konto + ' är nu medlem i ' + a.grupp + '. (Det gäller från nästa inloggning.)' };
    }
  };
  A['ad.taBortGrupp'] = {
    text: function (a) { return 'Tog bort ' + a.konto + ' ur gruppen ' + a.grupp + ' (Active Directory)'; },
    kor: function (v, pc, a) {
      var k = konto(v, a.konto);
      if (!k || k.grupper.indexOf(a.grupp) === -1) return { ok: false, medd: 'Kontot är inte med i gruppen.' };
      k.grupper = k.grupper.filter(function (g) { return g !== a.grupp; });
      return { ok: true, medd: a.konto + ' är inte längre med i ' + a.grupp + '.' };
    }
  };
  A['ad.lasUpp'] = {
    text: function (a) { return 'Låste upp kontot ' + a.konto + ' i Active Directory'; },
    kor: function (v, pc, a) {
      var k = konto(v, a.konto);
      if (!k) return { ok: false, medd: 'Kontot finns inte.' };
      if (!k.last) return { ok: false, medd: 'Kontot är inte låst.' };
      k.last = false; k.felInlogg = 0;
      return { ok: true, medd: 'Kontot ' + a.konto + ' är upplåst.' };
    }
  };
  A['ad.nyttLosen'] = {
    text: function (a) { return 'Satte ett nytt tillfälligt lösenord på ' + a.konto + ' (måste bytas vid inloggning)'; },
    kor: function (v, pc, a) {
      var k = konto(v, a.konto);
      if (!k) return { ok: false, medd: 'Kontot finns inte.' };
      k.losenBytt = 'i dag'; k.losenNytt = true;
      if (k.stulet) k.stulet.losenBytt = true;
      return { ok: true, medd: 'Ett tillfälligt lösenord är satt. Användaren får byta det vid nästa inloggning. Säg det muntligt, inte i ett mejl.' };
    }
  };
  // När någon slutar: stäng av kontot (disable) i stället för att radera det.
  // Då finns mejl och filer kvar, men ingen kan logga in.
  A['ad.inaktivera'] = {
    text: function (a) { return 'Inaktiverade kontot ' + a.konto + ' i Active Directory (Disable account)'; },
    kor: function (v, pc, a) {
      var k = konto(v, a.konto);
      if (!k) return { ok: false, medd: 'Kontot finns inte.' };
      if (!k.aktiv) return { ok: false, medd: 'Kontot är redan inaktiverat.' };
      k.aktiv = false;
      return { ok: true, medd: 'Kontot ' + a.konto + ' är inaktiverat. Ingen kan logga in med det, men mejl och filer finns kvar.' };
    }
  };
  A['ad.mfa'] = {
    text: function (a) { return 'Slog på tvåstegsverifiering (MFA) för ' + a.konto; },
    kor: function (v, pc, a) {
      var k = konto(v, a.konto);
      if (!k) return { ok: false, medd: 'Kontot finns inte.' };
      if (k.mfa) return { ok: false, medd: 'MFA är redan påslaget.' };
      k.mfa = true;
      return { ok: true, medd: 'MFA är påslaget. Nästa gång ' + a.konto + ' loggar in måste hen också godkänna i appen på mobilen.' };
    }
  };
  A['m365.loggaUt'] = {
    text: function (a) { return 'Loggade ut ' + a.konto + ' från alla enheter (Revoke sessions)'; },
    kor: function (v, pc, a) {
      var k = konto(v, a.konto);
      if (!k) return { ok: false, medd: 'Kontot finns inte.' };
      k.sessionerAktiva = false;
      if (k.stulet) k.stulet.utloggad = true;
      return { ok: true, medd: 'Alla inloggningar för ' + a.konto + ' är avslutade, på alla datorer och telefoner.' };
    }
  };
  A['m365.taBortRegel'] = {
    text: function (a) { return 'Tog bort inkorgsregeln "' + a.regel + '" för ' + a.konto; },
    kor: function (v, pc, a) {
      var k = konto(v, a.konto);
      if (!k) return { ok: false, medd: 'Kontot finns inte.' };
      var fore = k.regler.length;
      k.regler = k.regler.filter(function (r) { return r.namn !== a.regel; });
      if (k.regler.length === fore) return { ok: false, medd: 'Regeln finns inte.' };
      return { ok: true, medd: 'Regeln "' + a.regel + '" är borttagen.' };
    }
  };
  A['m365.arkiv'] = {
    text: function (a) { return 'Slog på onlinearkiv för ' + a.konto + ' och flyttade mejl äldre än två år dit'; },
    kor: function (v, pc, a) {
      var k = konto(v, a.konto);
      if (!k) return { ok: false, medd: 'Kontot finns inte.' };
      if (k.postlada.arkiv) return { ok: false, medd: 'Onlinearkivet är redan påslaget.' };
      k.postlada.arkiv = true;
      k.postlada.anvantGB = Math.round(k.postlada.anvantGB * 0.35 * 10) / 10;
      return { ok: true, medd: 'Onlinearkivet är på. Gamla mejl flyttas dit, och postlådan använder nu ' + String(k.postlada.anvantGB).replace('.', ',') + ' GB av ' + k.postlada.kvotGB + ' GB.' };
    }
  };
  A['bitlocker.kopieraNyckel'] = {
    text: function (a) { return 'Läste upp BitLocker-nyckeln med ID ' + a.id + ' för ' + a.dator; },
    kor: function (v, pc, a) {
      v.urklipp = { typ: 'bitlocker', id: a.id, dator: a.dator };
      return { ok: true, lasbar: true, medd: 'Du har nyckeln med ID ' + a.id + ' framför dig. Gå till Fysisk kontroll och skriv in den på laptopen.' };
    }
  };
  A['router.dhcpPool'] = {
    text: function (a) { return 'Ändrade routerns DHCP-pool till 192.168.10.' + a.start + '–' + a.slut + (a.leaseDagar ? ', lease ' + a.leaseDagar + ' dygn' : ''); },
    kor: function (v, pc, a) {
      var start = parseInt(a.start, 10); var slut = parseInt(a.slut, 10);
      if (!(start >= 2 && slut <= 254 && start <= slut)) return { ok: false, medd: 'Ogiltigt intervall. Välj tal mellan 2 och 254, där start är mindre än slut.' };
      var r = v.router.dhcp;
      r.start = start; r.slut = slut;
      if (a.leaseDagar) r.leaseDagar = Math.max(1, Math.min(30, parseInt(a.leaseDagar, 10) || r.leaseDagar));
      return { ok: true, medd: 'DHCP delar nu ut 192.168.10.' + start + ' till 192.168.10.' + slut + ' (' + (slut - start + 1) + ' adresser), lease ' + r.leaseDagar + ' dygn.' };
    }
  };
  A['server.aterstall'] = {
    text: 'Återställde \\\\FIL01\\Gemensam från nattens säkerhetskopia (Previous Versions)',
    kor: function (v) {
      var s = v.server;
      if (!s.krypterade) return { ok: true, medd: 'Det fanns inga låsta filer att återställa.' };
      s.krypterade = 0;
      // Är någon dator fortfarande smittad och ansluten låses filerna igen.
      SIM.tick(v);
      if (s.krypterade) return { ok: true, igen: true, medd: 'Filerna återställs... men medan du tittar börjar de byta namn till .locked igen. Någon smittad dator är fortfarande ansluten till servern.' };
      return { ok: true, medd: 'Alla filer i \\\\FIL01\\Gemensam är tillbaka från säkerhetskopian i natt kl. 02.00.' };
    }
  };

  // ----------------------------------------------------------
  //  SIM.gor: kör en åtgärd med namn, och håll världen i ordning
  //  efteråt. Det här är den enda vägen in till SIM.atgarder.
  // ----------------------------------------------------------
  SIM.gor = function (varld, pc, namn, arg) {
    var a = A[namn];
    if (!a) return { ok: false, medd: 'Okänd åtgärd: ' + namn };
    var svar = a.kor(varld, pc, arg) || { ok: true };
    SIM.tick(varld);
    svar.loggtext = typeof a.text === 'function' ? a.text(arg, svar) : a.text;
    return svar;
  };
})(window.SIM);
