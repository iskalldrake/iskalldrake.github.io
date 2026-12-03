/* ============================================================
   app.js  -  Själva sidan: knappar, terminalen och panelerna
   ------------------------------------------------------------
   Motorn (motor.js och de andra) vet inget om sidan. Den här
   filen tar det du skriver, skickar det till motorn och visar
   svaret. Den håller också koll på uppdraget du gör just nu.
   ============================================================ */
(function () {
  'use strict';
  var D = window.DOJO;
  var FS = D.fs, G = D.git, U = D.uppdrag, S = D.spel;

  function $(id) { return document.getElementById(id); }
  function el(tagg, klass, text) {
    var e = document.createElement(tagg);
    if (klass) e.className = klass;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  // Gör text säker att stoppa in i HTML (så att < och > syns som tecken).
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* ---------- Läget just nu ----------
     u        = uppdraget (null vid fri träning)
     v        = världen (låtsasdatorn)
     steg     = vilket steg i uppdraget vi är på
     angra    = kopior av världen före varje kommando (för Ångra)  */
  var L = { u: null, v: null, skal: 'bash', steg: 0, ledtradar: 0, ledtradNr: 0, angra: [], klar: false, histIdx: null, utkast: '', visaDolda: false, flik: 'filer' };

  // ============================================================
  //   TEMA
  // ============================================================
  function anvandTema() {
    var t = S.data.tema;
    if (!t) t = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'natt' : 'papper';
    if (t === 'papper') document.documentElement.removeAttribute('data-tema');
    else document.documentElement.setAttribute('data-tema', t);
    Array.prototype.forEach.call(document.querySelectorAll('#temaVal button'), function (b) { b.classList.toggle('aktiv', b.dataset.tema === t); });
  }

  // Ritar Mäster Uv överallt där det står data-uv.
  function ritaUv() {
    var mall = $('uvMall');
    Array.prototype.forEach.call(document.querySelectorAll('[data-uv]'), function (e) {
      if (!e.firstChild) e.appendChild(mall.content.cloneNode(true));
    });
  }

  // ============================================================
  //   STARTSIDAN
  // ============================================================
  function balteIkon(nr) {
    var i = el('span', 'balte-ikon');
    i.style.background = U.balten[nr].farg;
    return i;
  }

  function ritaToppBalte() {
    var b = S.balte();
    var t = $('toppBalte');
    t.innerHTML = '';
    t.appendChild(balteIkon(b));
    t.appendChild(el('span', '', U.balten[b].namn + ' · ' + S.antalKlara() + ' av ' + U.lista.length));
  }

  var CITAT = [
    'Välkommen, elev. Gör fel så ofta du kan. Varje fel är en lektion.',
    'Läs felmeddelandet. Det berättar nästan alltid vad som är fel.',
    'Före varje push: pwd och git remote -v. Alltid.',
    'Tab-tangenten är din bästa vän. Den stavar rätt åt dig.',
    'git status kostar ingenting. Kör det ofta.',
    'En mästare har misslyckats fler gånger än en nybörjare har försökt.'
  ];

  function ritaStart() {
    ritaToppBalte();
    var b = S.balte();
    var stege = $('balteStege');
    stege.innerHTML = '';
    U.balten.forEach(function (x, i) {
      var li = el('li', (i <= b ? 'uppnadd' : '') + (i === b ? ' nu' : ''));
      li.appendChild(balteIkon(i));
      li.appendChild(el('span', '', x.namn.replace(' bälte', '')));
      stege.appendChild(li);
    });
    var n = S.nastaBalte();
    $('balteText').textContent = !n ? 'Svart bälte. Du är en mästare nu. Mäster Uv bugar.' :
      n.slutprov ? 'Klara slutprovet för att få svart bälte.' :
      'Du har ' + U.balten[b].namn.toLowerCase() + '. ' + n.kvar + ' uppdrag kvar till ' + U.balten[n.nasta].namn.toLowerCase() + '.';
    $('startCitat').textContent = CITAT[Math.floor(Date.now() / 86400000) % CITAT.length];

    var lista = $('sparLista');
    lista.innerHTML = '';
    var TECKEN = { bash: '$_', powershell: 'PS>', git: '⎇' };
    ['bash', 'powershell', 'git'].forEach(function (sp) {
      var info = U.spar[sp];
      var uppdragen = U.lista.filter(function (u) { return u.spar === sp; });
      var klara = uppdragen.filter(function (u) { return S.data.klara[u.id]; }).length;
      var kort = el('article', 'spar');
      kort.dataset.tecken = TECKEN[sp];
      kort.appendChild(el('h2', '', info.namn));
      kort.appendChild(el('p', 'under', info.under + ' · ' + klara + ' av ' + uppdragen.length + ' klara'));
      var fr = el('div', 'framsteg'); var fi = el('i'); fi.style.width = (100 * klara / uppdragen.length) + '%'; fr.appendChild(fi); kort.appendChild(fr);
      var ul = el('ul');
      uppdragen.forEach(function (u) {
        var li = el('li');
        var knapp = el('button');
        var prick = el('span', 'u-prick'); prick.style.background = U.balten[u.balte].farg; prick.title = U.balten[u.balte].namn;
        knapp.appendChild(prick);
        knapp.appendChild(el('span', 'u-titel', u.titel));
        if (S.data.klara[u.id]) knapp.appendChild(el('span', 'u-klar', 'KLAR'));
        else if (S.data.aktivt && S.data.aktivt.id === u.id) knapp.appendChild(el('span', 'u-pagar', 'påbörjad'));
        else knapp.appendChild(el('span'));
        knapp.addEventListener('click', function () { oppnaUppdrag(u); });
        li.appendChild(knapp);
        ul.appendChild(li);
      });
      kort.appendChild(ul);
      lista.appendChild(kort);
    });

    var fortsatt = $('knappFortsatt');
    var a = S.data.aktivt;
    var au = a && a.id ? U.hitta(a.id) : null;
    fortsatt.textContent = au ? 'Fortsätt: ' + au.titel : (S.antalKlara() ? 'Nästa uppdrag' : 'Börja träna');
  }

  function visaVy(namn) {
    $('vyStart').hidden = namn !== 'start';
    $('vyRum').hidden = namn !== 'rum';
    if (namn === 'start') { ritaStart(); window.scrollTo(0, 0); }
  }

  // ============================================================
  //   ÖPPNA ETT UPPDRAG
  // ============================================================
  function oppnaUppdrag(u, val) {
    val = val || {};
    var a = S.data.aktivt;
    L.u = u;
    L.fri = false;
    L.klar = false;
    L.angra = [];
    L.histIdx = null;
    L.skal = u.skal || val.skal || S.data.dator;
    if (!val.nytt && a && a.id === u.id && a.v && (!val.skal || val.skal === a.skal)) {
      // Fortsätt där du var
      L.v = a.v; L.steg = a.steg; L.ledtradar = a.ledtradar || 0; L.skal = a.skal;
    } else {
      L.v = U.starta(u, L.skal); L.steg = 0; L.ledtradar = 0;
    }
    L.ledtradNr = 0;
    visaVy('rum');
    ritaRulle();
    rensaTerminal();
    valkommen();
    if (L.steg > 0) systemRad('(Du fortsätter där du var. Börja om ger en ny värld.)');
    efterKommando();
    sparaAktivt();
    $('inmatning').focus();
  }

  function oppnaFri(skal) {
    L.u = null; L.fri = true; L.klar = false; L.angra = []; L.histIdx = null;
    L.skal = skal; L.steg = 0; L.ledtradar = 0; L.ledtradNr = 0;
    L.v = U.friTraning(skal);
    visaVy('rum');
    ritaRulle();
    rensaTerminal();
    valkommen();
    efterKommando();
    $('inmatning').focus();
  }

  // Det som står överst när en terminal öppnas, som på riktigt.
  function valkommen() {
    if (L.v.skal === 'powershell') {
      systemRad('PowerShell 7.4.6');
      systemRad('Skriv Get-Help för hjälp. (Det här är dojon, inget du gör påverkar din riktiga dator.)');
    } else {
      systemRad('Welcome to Ubuntu 24.04.1 LTS (dojon)');
      systemRad('Skriv help för en lista med kommandon. Inget du gör här påverkar din riktiga dator.');
    }
    var ut = $('utdata');
    ut.appendChild(el('div', '', ' '));
  }

  function sparaAktivt() {
    if (L.fri || !L.u || L.klar) return;
    S.data.aktivt = { id: L.u.id, skal: L.v.skal, steg: L.steg, v: L.v, ledtradar: L.ledtradar };
    S.spara();
  }

  // ---------- Vänster panel ----------
  function ritaRulle() {
    var u = L.u;
    var dv = $('datorVal');
    dv.hidden = !(L.fri || (u && u.spar === 'git'));
    Array.prototype.forEach.call(dv.querySelectorAll('button'), function (b) { b.classList.toggle('aktiv', b.dataset.dator === L.v.skal); });
    $('klarRuta').hidden = true;
    $('mastare').hidden = false;
    if (L.fri) {
      $('uppdragBalte').innerHTML = '';
      $('uppdragSpar').textContent = 'Fri träning';
      $('uppdragTitel').textContent = L.v.skal === 'powershell' ? 'Fritt i Windows' : 'Fritt i Ubuntu';
      $('uppdragText').textContent = 'Inga uppdrag, inga regler. Datorn har dina två repon (claude-ovningar och iskalldrake.github.io) och en zip i Downloads. Prova vad du vill.';
      var ideer = L.v.skal === 'powershell'
        ? ['Gå till D:\\ och lista med ls', 'Packa upp $HOME\\Downloads\\exempel.zip', 'Gå in i ett repo och kör git status och git log', 'Prova ls | Where-Object { $_.Length -gt 10 }', 'Gör ett misstag med flit och läs felet']
        : ['Kör ls -la i hemmappen', 'Packa upp ~/Downloads/exempel.zip', 'Gå in i ett repo och kör git status och git log', 'Prova ls | wc -l', 'Gör ett misstag med flit och läs felet'];
      var ol = $('stegLista'); ol.innerHTML = '';
      ideer.forEach(function (t) { var li = el('li', 'kom'); li.appendChild(el('span', '', t)); ol.appendChild(li); });
      $('mastare').hidden = true;
      return;
    }
    var b = U.balten[u.balte];
    var bt = $('uppdragBalte'); bt.innerHTML = '';
    var prick = el('i'); prick.style.background = b.farg; bt.appendChild(prick); bt.appendChild(document.createTextNode(b.namn));
    $('uppdragSpar').textContent = U.spar[u.spar].namn + (u.spar === 'git' ? ' · ' + (L.v.skal === 'powershell' ? 'Windows' : 'Ubuntu') : '');
    $('uppdragTitel').textContent = u.titel;
    $('uppdragText').textContent = U.text(u.berattelse, L.v);
    ritaSteg();
    visaLedtradRuta();
  }

  // Gör `kod` i text till <code>.
  function medKod(t) { return esc(t).replace(/`([^`]+)`/g, '<code>$1</code>'); }

  function ritaSteg(precis) {
    var ol = $('stegLista');
    ol.innerHTML = '';
    L.u.steg.forEach(function (s, i) {
      var li = el('li', i < L.steg ? 'klar' : i === L.steg ? 'nu' : 'kom');
      if (precis && i >= precis[0] && i < precis[1]) li.classList.add('precis');
      var sp = el('span'); sp.innerHTML = medKod(U.text(s.text, L.v));
      li.appendChild(sp);
      ol.appendChild(li);
    });
  }

  function visaLedtradRuta() {
    var p = $('ledtradText');
    var knapp = $('knappLedtrad');
    if (L.klar) return;
    if (L.ledtradNr === 0) { p.textContent = 'Fastnat? Fråga mig. Jag ger tre ledtrådar, den sista är svaret.'; knapp.textContent = 'Ge mig en ledtråd'; knapp.hidden = false; return; }
    var tips = L.u.steg[L.steg].tips;
    var nr = L.ledtradNr;
    var t = U.text(tips[nr - 1], L.v);
    p.innerHTML = '<span class="ledtrad-nr">Ledtråd ' + nr + ' av ' + tips.length + '</span>' + (nr === tips.length ? '<code>' + esc(t) + '</code>' : esc(t));
    knapp.textContent = nr < tips.length ? 'En ledtråd till' : 'Skriv in svaret åt mig';
    knapp.hidden = false;
  }

  function nastaLedtrad() {
    if (L.fri || L.klar) return;
    var tips = L.u.steg[L.steg].tips;
    if (L.ledtradNr >= tips.length) {
      // Sista knapptrycket: lägg in svaret på kommandoraden (men kör det inte).
      var svar = U.text(tips[tips.length - 1], L.v);
      if (!/^Öppna|^Låt|^Allt /.test(svar)) $('inmatning').value = svar;
      $('inmatning').focus();
      return;
    }
    L.ledtradNr++;
    L.ledtradar++;
    var uv = document.querySelector('#mastare .uv');
    uv.classList.remove('funderar'); void uv.offsetWidth; uv.classList.add('funderar');
    visaLedtradRuta();
    sparaAktivt();
  }

  // ============================================================
  //   TERMINALEN
  // ============================================================

  // Gör om färgkoder (\u001b[31m) till <span class="a-rod">.
  var ANSI = { 1: 'a-fet', 2: 'a-svag', 31: 'a-rod', 32: 'a-gron', 33: 'a-gul', 34: 'a-bla', 35: 'a-lila', 36: 'a-cyan' };
  function ansiTillHtml(text) {
    var delar = String(text).split(/\u001b\[([0-9;]*)m/);
    var html = '', klasser = [];
    for (var i = 0; i < delar.length; i++) {
      if (i % 2 === 0) {
        if (delar[i] === '') continue;
        html += klasser.length ? '<span class="' + klasser.join(' ') + '">' + esc(delar[i]) + '</span>' : esc(delar[i]);
      } else {
        delar[i].split(';').forEach(function (k) {
          if (k === '0' || k === '') klasser = [];
          else if (ANSI[k]) klasser.push(ANSI[k]);
        });
      }
    }
    return html;
  }

  function rulla() { var t = $('terminal'); t.scrollTop = t.scrollHeight; }
  function rensaTerminal() { $('utdata').innerHTML = ''; }
  function systemRad(t) { $('utdata').appendChild(el('div', 'rad-system', t)); }

  function promptHtml(v) {
    return D.prompt(v).map(function (d) { return '<span class="p-' + (d.k || 'x') + '">' + esc(d.t) + '</span>'; }).join('');
  }
  function ritaPrompt() {
    $('prompt').innerHTML = promptHtml(L.v);
    var v = L.v;
    $('terminalTitel').textContent = v.skal === 'powershell'
      ? 'PowerShell 7  —  ' + FS.visa(v, v.cwd)
      : v.anvandare + '@' + v.dator + ': ' + FS.visaKort(v, v.cwd);
  }

  // Skriver ut svaret från motorn.
  function skrivSvar(res) {
    var ut = $('utdata');
    res.rader.forEach(function (r) {
      if (r.typ === 'tips') {
        if (!S.data.tips) return;
        ut.appendChild(el('div', 'rad-tips', r.text));
        return;
      }
      var d = el('div', r.typ === 'fel' ? 'rad-fel' : 'rad-ut');
      // En tom rad sist (som PowerShell skriver efter tabeller) ska synas.
      d.innerHTML = ansiTillHtml(r.text) + (/\n$/.test(r.text) ? ' ' : '');
      ut.appendChild(d);
    });
  }

  // Kör det du skrev.
  function korRad(rad) {
    var ut = $('utdata');
    var visad = el('div', 'rad-kommando');
    visad.innerHTML = promptHtml(L.v) + ' ' + esc(rad);
    ut.appendChild(visad);
    L.histIdx = null;
    if (rad.trim() === '') { rulla(); return; }

    // Spara en kopia av världen så att Ångra fungerar.
    L.angra.push({ v: structuredClone(L.v), steg: L.steg, rad: rad });
    if (L.angra.length > 40) L.angra.shift();

    var res;
    try { res = D.kor(L.v, rad); }
    catch (e) {
      // Ett fel i dojon själv, inte i ditt kommando.
      console.error(e);
      res = { rader: [{ typ: 'fel', text: 'dojon: oj, här kraschade låtsasdatorn (' + e.message + ').' }, { typ: 'tips', text: 'Det här är ett fel i dojon, inte i ditt kommando. Tryck Ångra och prova igen, och berätta gärna vad du skrev.' }], effekter: [], kod: 1, info: { rad: rad, kommandon: [], git: [] } };
    }
    skrivSvar(res);
    res.effekter.forEach(function (e) {
      if (e.typ === 'rensa') rensaTerminal();
      if (e.typ === 'redigera') oppnaRedigerare(e.seg, e.program);
    });
    kollaSteg({ res: res, info: res.info });
    efterKommando();
    sparaAktivt();
    rulla();
  }

  function efterKommando() {
    ritaPrompt();
    ritaKulisser();
    $('knappAngra').disabled = !L.angra.length;
  }

  // ---------- Kolla uppdragets steg ----------
  function kollaSteg(k) {
    if (L.fri || L.klar || !L.u) return;
    var fore = L.steg;
    var ny = U.kolla(L.u, L.steg, L.v, k);
    if (ny === fore) return;
    for (var i = fore; i < ny; i++) {
      $('utdata').appendChild(el('div', 'rad-steg', 'Steg ' + (i + 1) + ' klart: ' + D.utanFarg(U.text(L.u.steg[i].text, L.v)).replace(/\.$/, '')));
    }
    L.steg = ny;
    L.ledtradNr = 0;
    ritaSteg([fore, ny]);
    visaLedtradRuta();
    if (ny >= L.u.steg.length) avsluta();
  }

  function avsluta() {
    L.klar = true;
    var svar = S.markeraKlar(L.u.id, L.ledtradar, L.v.skal);
    $('mastare').hidden = true;
    var ruta = $('klarRuta');
    ruta.hidden = false;
    var st = $('stampel');
    st.classList.remove('slag'); void st.offsetWidth; st.classList.add('slag');
    $('lardom').textContent = U.text(L.u.lardom, L.v);
    var info = L.ledtradar === 0 ? 'Utan en enda ledtråd. Mäster Uv är imponerad.' : 'Du använde ' + L.ledtradar + ' ledtråd' + (L.ledtradar === 1 ? '' : 'ar') + '. Gör om uppdraget senare utan, så sitter det.';
    if (svar.nyttBalte !== null) info = 'Nytt bälte: ' + U.balten[svar.nyttBalte].namn + '! ' + info;
    $('klarInfo').textContent = info;
    var nasta = nastaUppdrag(L.u);
    $('knappNasta').hidden = !nasta;
    $('knappNasta').textContent = nasta ? 'Nästa: ' + nasta.titel + ' →' : '';
    $('knappNasta').onclick = function () { if (nasta) oppnaUppdrag(nasta, { nytt: true }); };
    ritaToppBalte();
    setTimeout(function () { ruta.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 100);
  }

  // Nästa ej klara uppdrag i samma spår, annars i nästa spår.
  function nastaUppdrag(u) {
    var i = U.lista.indexOf(u);
    var efter = U.lista.slice(i + 1).concat(U.lista.slice(0, i));
    var sammaSpar = efter.filter(function (x) { return x.spar === u.spar && !S.data.klara[x.id]; });
    return sammaSpar[0] || efter.filter(function (x) { return !S.data.klara[x.id]; })[0] || U.lista[i + 1] || null;
  }

  // ---------- Ångra och börja om ----------
  function angra() {
    var s = L.angra.pop();
    if (!s) return;
    L.v = s.v;
    if (!L.klar) L.steg = s.steg;
    L.ledtradNr = 0;
    systemRad('(Ångrade: ' + s.rad + ')');
    if (!L.fri) { ritaSteg(); visaLedtradRuta(); }
    efterKommando();
    sparaAktivt();
    rulla();
    $('inmatning').focus();
  }

  var borjaOmTimer = null;
  function borjaOm() {
    var knapp = $('knappBorjaOm');
    if (!borjaOmTimer && (L.steg > 0 || L.angra.length > 3)) {
      knapp.textContent = 'Säker? Klicka igen';
      borjaOmTimer = setTimeout(function () { knapp.textContent = '⟲ Börja om'; borjaOmTimer = null; }, 3000);
      return;
    }
    clearTimeout(borjaOmTimer); borjaOmTimer = null;
    knapp.textContent = '⟲ Börja om';
    if (L.fri) oppnaFri(L.skal);
    else oppnaUppdrag(L.u, { nytt: true, skal: L.v.skal });
  }

  // ---------- Tangenter i terminalen ----------
  function tangent(e) {
    var inp = $('inmatning');
    var hist = L.v.historik;
    if (e.key === 'Enter') {
      e.preventDefault();
      var rad = inp.value;
      inp.value = '';
      korRad(rad);
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      var svar = D.komplettera(L.v, inp.value);
      if (svar.rad !== inp.value) inp.value = svar.rad;
      else if (svar.kandidater.length > 1) {
        var visad = el('div', 'rad-kommando');
        visad.innerHTML = promptHtml(L.v) + ' ' + esc(inp.value);
        $('utdata').appendChild(visad);
        $('utdata').appendChild(el('div', 'rad-ut', svar.kandidater.join('  ')));
        rulla();
      }
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!hist.length) return;
      if (L.histIdx === null) { L.utkast = inp.value; L.histIdx = hist.length; }
      L.histIdx = Math.max(0, L.histIdx - 1);
      inp.value = hist[L.histIdx];
      setTimeout(function () { inp.selectionStart = inp.selectionEnd = inp.value.length; }, 0);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (L.histIdx === null) return;
      L.histIdx++;
      if (L.histIdx >= hist.length) { L.histIdx = null; inp.value = L.utkast; }
      else inp.value = hist[L.histIdx];
      return;
    }
    if (e.ctrlKey && (e.key === 'l' || e.key === 'L')) { e.preventDefault(); rensaTerminal(); return; }
    if (e.ctrlKey && (e.key === 'c' || e.key === 'C') && inp.selectionStart === inp.selectionEnd) {
      e.preventDefault();
      var d = el('div', 'rad-kommando'); d.innerHTML = promptHtml(L.v) + ' ' + esc(inp.value) + '^C';
      $('utdata').appendChild(d); inp.value = ''; L.histIdx = null; rulla();
      return;
    }
    if (e.ctrlKey && (e.key === 'z' || e.key === 'Z') && inp.value === '') { e.preventDefault(); angra(); }
  }

  // ============================================================
  //   REDIGERAREN (nano, notepad, code)
  // ============================================================
  var red = { seg: null, original: '' };
  function oppnaRedigerare(seg, program) {
    var v = L.v;
    var text = FS.las(v, seg);
    red.seg = seg;
    red.original = text === null ? '' : text;
    var namn = seg[seg.length - 1];
    var stil = program === 'notepad' ? 'notepad' : program === 'code' ? 'code' : 'nano';
    var r = document.querySelector('.redigerare');
    r.className = 'redigerare ' + stil;
    $('redProgram').textContent = stil === 'nano' ? '  GNU nano 7.2' : stil === 'notepad' ? 'Anteckningar' : 'Visual Studio Code';
    $('redTitel').textContent = stil === 'nano' ? FS.visaKort(v, seg) : namn;
    $('redAndrad').textContent = text === null ? (stil === 'nano' ? '[ New File ]' : 'ny fil') : '';
    $('redHjalp').textContent = stil === 'nano' ? '^S Spara   ^X Stäng   (Ctrl+S / Esc fungerar också)' : 'Ctrl+S sparar · Esc stänger';
    var ta = $('redText');
    ta.value = red.original;
    $('redigerare').hidden = false;
    setTimeout(function () { ta.focus(); ta.setSelectionRange(0, 0); ta.scrollTop = 0; }, 30);
  }

  function stangRedigerare(spara) {
    if ($('redigerare').hidden) return;
    var v = L.v;
    var text = $('redText').value;
    $('redigerare').hidden = true;
    if (spara && text !== red.original) {
      L.angra.push({ v: structuredClone(v), steg: L.steg, rad: '(sparade ' + red.seg[red.seg.length - 1] + ')' });
      var svar = FS.skriv(v, red.seg, text);
      if (svar.ok) {
        var antal = text === '' ? 0 : text.split('\n').length - (/\n$/.test(text) ? 1 : 0);
        systemRad('[ Sparade ' + antal + ' rad' + (antal === 1 ? '' : 'er') + ' i ' + red.seg[red.seg.length - 1] + ' ]');
      } else systemRad('[ Kunde inte spara filen ]');
      kollaSteg({ res: { rader: [], kod: 0 }, info: { rad: '', kommandon: [], git: [] } });
      efterKommando();
      sparaAktivt();
    } else if (spara) systemRad('[ Inga ändringar ]');
    rulla();
    $('inmatning').focus();
  }

  // ============================================================
  //   BAKOM KULISSERNA (höger panel)
  // ============================================================
  function ritaKulisser() {
    ritaFiler();
    ritaGit();
  }

  // Var ska trädet börja? Hemmappen, eller enheten på Windows.
  function tradRot(v) {
    if (v.os === 'windows') return FS.borjarMed(v, v.cwd, v.hem) ? v.hem.slice() : [v.cwd[0]];
    return FS.borjarMed(v, v.cwd, v.hem) ? v.hem.slice() : [];
  }

  var STORA = { Windows: 1, 'Program Files': 1, usr: 1, etc: 1, var: 1, tmp: 1, '.git': 1 };

  function ritaFiler() {
    var v = L.v;
    var box = $('flikFiler');
    var rotSeg = tradRot(v);
    // Ändrade filer i repot man står i (för att märka dem i trädet)
    var markera = {};
    var r = G.hittaRepo(v, v.cwd);
    if (r) {
      var s = G.status(v, r);
      s.ostaged.forEach(function (x) { markera[r.rot.concat(x.p.split('/')).join('/')] = 'ändrad'; });
      s.osparade.forEach(function (p) { markera[r.rot.concat(p.split('/')).join('/')] = 'ny'; });
      s.konflikter.forEach(function (p) { markera[r.rot.concat(p.split('/')).join('/')] = 'konflikt'; });
    }
    var html = '<p class="kul-rubrik">Filer på datorn <label><input type="checkbox" id="visaDolda"' + (L.visaDolda ? ' checked' : '') + '> visa dolda</label></p>';
    html += '<ul class="trad">' + nodHtml(v, rotSeg, FS.hamta(v, rotSeg).nod, 0, markera) + '</ul>';
    box.innerHTML = html;
    $('visaDolda').addEventListener('change', function (e) { L.visaDolda = e.target.checked; ritaFiler(); });
  }

  function nodHtml(v, seg, nod, djup, markera) {
    var namn = seg.length ? seg[seg.length - 1] : '/';
    if (djup === 0) namn = FS.visa(v, seg) || '/';
    var harCwd = FS.sammaSeg(v, seg, v.cwd);
    var paVagen = FS.borjarMed(v, v.cwd, seg);
    if (nod.typ !== 'mapp') {
      var m = markera[seg.join('/')];
      return '<li class="t-fil' + (nod.zip ? ' t-zip' : '') + (FS.arDold(v, namn, nod) ? ' t-dold' : '') + '"><span class="t-namn">' + esc(namn) + '</span>' + (m ? '<span class="t-andrad">' + m + '</span>' : '') + '</li>';
    }
    var arGit = namn === '.git' && nod.repoId;
    var klass = 't-mapp' + (harCwd ? ' t-har' : '') + (FS.arDold(v, namn, nod) ? ' t-dold' : '') + (arGit ? ' t-git' : '');
    var html = '<li class="' + klass + '"><span class="t-namn">' + esc(namn) + (arGit ? '  (git-repots hjärna)' : '') + '</span>';
    var visaBarn = !STORA[namn] || paVagen;
    if (arGit) visaBarn = false;
    var barn = Object.keys(nod.barn).sort(FS.jamforNamn).filter(function (n) { return L.visaDolda || !FS.arDold(v, n, nod.barn[n]) || n === '.git'; });
    if (!L.visaDolda) barn = barn.filter(function (n) { return n !== '.git' || true; });
    if (visaBarn && barn.length) {
      // Mappar först, sedan filer
      var mappar = barn.filter(function (n) { return nod.barn[n].typ === 'mapp'; });
      var filer = barn.filter(function (n) { return nod.barn[n].typ !== 'mapp'; });
      html += '<ul>' + mappar.concat(filer).map(function (n) { return nodHtml(v, seg.concat([n]), nod.barn[n], djup + 1, markera); }).join('') + '</ul>';
    }
    return html + '</li>';
  }

  function ritaGit() {
    var v = L.v;
    var box = $('flikGit');
    var flik = document.querySelector('.flikar [data-flik="git"]');
    var info = G.info(v, v.cwd);
    if (!info) {
      flik.innerHTML = 'Git';
      box.innerHTML = '<p class="kul-rubrik">Git</p><p class="ingen-git">Du står inte i ett git-repo just nu. Gå in i ett repo med <code>cd</code>, eller gör mappen till ett repo med <code>git init</code>.</p>';
      return;
    }
    var antalAndrade = info.andrade.length + info.osparade.length + info.konflikter.length + info.staged.length;
    flik.innerHTML = 'Git' + (antalAndrade ? '<span class="bricka">' + antalAndrade + '</span>' : '');
    var s = info.status;
    var html = '<p class="kul-rubrik">Repot ' + esc(info.rot[info.rot.length - 1]) + '</p>';
    var lage = 'Gren <b>' + esc(info.gren || '(ingen gren)') + '</b>';
    if (info.uppstrom) {
      if (info.framfor && info.bakom) lage += ' · har gått isär från ' + esc(info.uppstrom) + ' (' + info.framfor + ' egna, ' + info.bakom + ' nya där)';
      else if (info.framfor) lage += ' · ' + info.framfor + ' commit' + (info.framfor === 1 ? '' : 's') + ' före GitHub (behöver pushas)';
      else if (info.bakom) lage += ' · ' + info.bakom + ' efter GitHub (git pull)';
      else lage += ' · i takt med ' + esc(info.uppstrom);
    } else if (info.fjarrUrl) lage += ' · inte kopplad till någon gren på GitHub än';
    if (info.slarSamman) lage += '<br><b style="color:var(--rod)">En sammanslagning pågår.</b>';
    html += '<div class="git-lage">' + lage + '</div>';

    function lista(rader) { return rader.length ? '<ul>' + rader.join('') + '</ul>' : '<p class="tom">tomt</p>'; }
    var arb = [];
    s.konflikter.forEach(function (p) { arb.push('<li><span class="st-k">konflikt</span> ' + esc(p) + '</li>'); });
    s.ostaged.forEach(function (x) { arb.push('<li class="' + (x.typ === 'deleted' ? 'st-d' : 'st-m') + '">' + (x.typ === 'deleted' ? 'borttagen' : 'ändrad') + ': ' + esc(x.p) + '</li>'); });
    s.osparade.forEach(function (p) { arb.push('<li class="st-u">ny (ospårad): ' + esc(p) + '</li>'); });
    var stg = s.staged.map(function (x) { return '<li class="' + (x.typ === 'new file' ? 'st-n' : x.typ === 'deleted' ? 'st-d' : 'st-m') + '">' + (x.typ === 'new file' ? 'ny' : x.typ === 'deleted' ? 'borttagen' : 'ändrad') + ': ' + esc(x.p) + '</li>'; });

    html += '<div class="lador">';
    html += '<div class="lada arbete"><h4>1. Arbetsmappen <small>ändrat, inte valt än</small></h4>' + lista(arb) + '</div>';
    html += '<div class="lada-pil">↓ git add</div>';
    html += '<div class="lada staging"><h4>2. Staging <small>med i nästa commit</small></h4>' + lista(stg) + '</div>';
    html += '<div class="lada-pil">↓ git commit</div>';
    html += '<div class="lada commits"><h4>3. Commits <small>' + info.antalCommits + ' st</small></h4>' + (info.head ? '<pre class="graf">' + ansiTillHtml(grafText(v)) + '</pre>' : '<p class="tom">inga commits än</p>') + '</div>';
    if (info.fjarrUrl) {
      html += '<div class="lada-pil">↓ git push   ↑ git pull</div>';
      var f = G.hittaFjarr(v, info.fjarrUrl);
      var gh = '';
      if (!f) gh = '<p class="tom">Hittar inget repo på den adressen.</p>';
      else {
        var grenar = Object.keys(f.grenar);
        gh = grenar.length ? '<ul>' + grenar.map(function (g) { return '<li>' + esc(g) + ': ' + G.kort(f.grenar[g]) + ' ' + esc(v.commits[f.grenar[g]].medd.split('\n')[0]) + '</li>'; }).join('') + '</ul>' : '<p class="tom">tomt repo (ingen har pushat än)</p>';
      }
      html += '<div class="lada github"><h4>GitHub <small>' + esc(info.fjarrUrl.replace(/^git@github\.com:|^https:\/\/github\.com\//, '').replace(/\.git$/, '')) + '</small></h4>' + gh + '</div>';
    }
    html += '</div>';
    box.innerHTML = html;
  }

  // Grafen kommer från dojons egen "git log --graph".
  function grafText(v) {
    var c = D.nyCtx(v, true, null);
    G.kor(v, ['log', '--graph', '--oneline', '--all', '-n', '14'], c);
    return c.buf.replace(/\n$/, '');
  }

  function bytFlik(namn) {
    L.flik = namn;
    Array.prototype.forEach.call(document.querySelectorAll('.flikar button'), function (b) { b.classList.toggle('aktiv', b.dataset.flik === namn); });
    $('flikFiler').hidden = namn !== 'filer';
    $('flikGit').hidden = namn !== 'git';
  }

  // ============================================================
  //   FUSKLAPPEN
  // ============================================================
  function ritaFusklapp(vilken) {
    Array.prototype.forEach.call(document.querySelectorAll('.fusk-flikar button'), function (b) { b.classList.toggle('aktiv', b.dataset.fusk === vilken); });
    var box = $('fuskInnehall');
    var html = '';
    if (vilken === 'skal') {
      html = '<table class="fusk-tabell"><thead><tr><th>Vad vill du göra?</th><th>Ubuntu (bash)</th><th>Windows (PowerShell)</th></tr></thead><tbody>';
      D.motsvarighet.forEach(function (m) {
        html += '<tr><td>' + esc(m.vad) + '</td><td><code>' + esc(m.bash) + '</code></td><td><code>' + esc(m.ps) + '</code>' + (m.psKort ? '<br><small>kort: <code>' + esc(m.psKort) + '</code></small>' : '') + '</td></tr>';
      });
      html += '</tbody></table><p class="fusk-not">I PowerShell spelar stora och små bokstäver ingen roll, och förkortningar som <code>ls</code> och <code>cd</code> fungerar. I bash är <code>Downloads</code> och <code>downloads</code> två olika saker. <code>&&</code> fungerar i bash och i PowerShell 7, men inte i gamla Windows PowerShell 5.1: där använder du <code>;</code>.</p>';
    } else if (vilken === 'git') {
      var vardag = [
        ['Börja dagen (andra datorn kan ha pushat)', 'git pull'],
        ['Var står jag och vart pushar jag?', 'pwd  och  git remote -v'],
        ['Vad har ändrats?', 'git status'],
        ['Välj ut allt till nästa commit', 'git add .'],
        ['Spara en bild', 'git commit -m "Vad jag gjorde"'],
        ['Skicka till GitHub', 'git push'],
        ['Pushen nekas', 'git pull --no-rebase  och sedan  git push'],
        ['Första pushen av en ny gren', 'git push -u origin main'],
        ['Ångra ändringar i en fil', 'git restore fil.txt'],
        ['Plocka ur staging', 'git restore --staged fil.txt'],
        ['Historiken som graf', 'git log --oneline --graph --all']
      ];
      html = '<table class="fusk-tabell"><thead><tr><th>Vardagen</th><th>Kommando</th></tr></thead><tbody>';
      vardag.forEach(function (r) { html += '<tr><td>' + esc(r[0]) + '</td><td><code>' + esc(r[1]) + '</code></td></tr>'; });
      html += '</tbody></table><h3>Alla git-kommandon i dojon</h3><table class="fusk-tabell"><tbody>';
      Object.keys(G.hjalp).forEach(function (k) { html += '<tr><td><code>git ' + esc(k) + '</code></td><td>' + esc(G.hjalp[k]) + '</td></tr>'; });
      html += '</tbody></table>';
    } else {
      var t = [['Enter', 'Kör kommandot'], ['Tab', 'Fyll i resten av namnet (tryck igen för förslag)'], ['Pil upp / ner', 'Bläddra bland tidigare kommandon'], ['Ctrl+C', 'Avbryt raden du skriver'], ['Ctrl+L', 'Töm skärmen (samma som clear / cls)'], ['Ctrl+Z (tom rad)', 'Ångra senaste kommandot (bara i dojon!)'], ['Ctrl+S', 'Spara i redigeraren'], ['Esc', 'Stäng redigeraren eller en ruta']];
      html = '<table class="fusk-tabell"><tbody>';
      t.forEach(function (r) { html += '<tr><td><kbd>' + esc(r[0]) + '</kbd></td><td>' + esc(r[1]) + '</td></tr>'; });
      html += '</tbody></table><p class="fusk-not">Ångra finns inte i en riktig terminal. Där är rm borta för alltid. Därför övar vi här.</p>';
    }
    box.innerHTML = html;
  }

  // ============================================================
  //   INSTÄLLNINGAR
  // ============================================================
  function oppnaInst() {
    $('instTips').checked = !!S.data.tips;
    $('instMedd').textContent = '';
    $('instKod').value = '';
    anvandTema();
    $('installningar').hidden = false;
  }

  function stangDialoger() {
    $('fusklapp').hidden = true;
    $('installningar').hidden = true;
  }

  // ============================================================
  //   KOPPLA IHOP KNAPPARNA
  // ============================================================
  function starta() {
    S.ladda();
    anvandTema();
    ritaUv();
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      if (mq.addEventListener) mq.addEventListener('change', function () { if (!S.data.tema) anvandTema(); });
    }

    $('tillStart').addEventListener('click', function () { visaVy('start'); });
    $('knappTillbaka').addEventListener('click', function () { visaVy('start'); });
    $('knappFortsatt').addEventListener('click', function () {
      var a = S.data.aktivt;
      var u = a && a.id ? U.hitta(a.id) : null;
      if (!u) u = U.lista.filter(function (x) { return !S.data.klara[x.id]; })[0] || U.lista[0];
      oppnaUppdrag(u);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-fri]'), function (b) {
      b.addEventListener('click', function () { oppnaFri(b.dataset.fri); });
    });

    var inp = $('inmatning');
    inp.addEventListener('keydown', tangent);
    $('terminal').addEventListener('mouseup', function () {
      // Klick i terminalen ger fokus till raden (men låt bli om man markerar text för att kopiera).
      if (!window.getSelection || String(window.getSelection()) === '') inp.focus();
    });

    $('knappLedtrad').addEventListener('click', nastaLedtrad);
    $('knappAngra').addEventListener('click', angra);
    $('knappBorjaOm').addEventListener('click', borjaOm);
    Array.prototype.forEach.call(document.querySelectorAll('#datorVal button'), function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.dator === L.v.skal) return;
        if (!L.fri) { S.data.dator = b.dataset.dator; S.spara(); }
        if (L.fri) oppnaFri(b.dataset.dator); else oppnaUppdrag(L.u, { nytt: true, skal: b.dataset.dator });
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.flikar button'), function (b) {
      b.addEventListener('click', function () { bytFlik(b.dataset.flik); });
    });

    // Redigeraren
    $('redSpara').addEventListener('click', function () { stangRedigerare(true); });
    $('redStang').addEventListener('click', function () { stangRedigerare(false); });
    $('redText').addEventListener('keydown', function (e) {
      if (e.ctrlKey && (e.key === 's' || e.key === 'S' || e.key === 'o' || e.key === 'O')) { e.preventDefault(); stangRedigerare(true); }
      else if (e.ctrlKey && (e.key === 'x' || e.key === 'X') && document.querySelector('.redigerare').classList.contains('nano')) { e.preventDefault(); stangRedigerare($('redText').value !== red.original); }
      else if (e.key === 'Escape') { e.preventDefault(); stangRedigerare(false); }
      else if (e.key === 'Tab') { e.preventDefault(); var t = e.target, p = t.selectionStart; t.value = t.value.slice(0, p) + '    ' + t.value.slice(t.selectionEnd); t.selectionStart = t.selectionEnd = p + 4; }
    });
    $('redText').addEventListener('input', function () {
      var andrad = $('redText').value !== red.original;
      var nano = document.querySelector('.redigerare').classList.contains('nano');
      $('redAndrad').textContent = andrad ? (nano ? 'Modified' : '● osparad') : '';
    });

    // Fusklapp
    $('knappFusklapp').addEventListener('click', function () { ritaFusklapp('skal'); $('fusklapp').hidden = false; });
    Array.prototype.forEach.call(document.querySelectorAll('.fusk-flikar button'), function (b) {
      b.addEventListener('click', function () { ritaFusklapp(b.dataset.fusk); });
    });

    // Inställningar
    $('knappInst').addEventListener('click', oppnaInst);
    Array.prototype.forEach.call(document.querySelectorAll('#temaVal button'), function (b) {
      b.addEventListener('click', function () { S.data.tema = b.dataset.tema; S.spara(); anvandTema(); });
    });
    $('instTips').addEventListener('change', function (e) { S.data.tips = e.target.checked; S.spara(); });
    $('instExport').addEventListener('click', function () {
      $('instKod').value = S.exportera();
      $('instKod').select();
      $('instMedd').textContent = 'Kopiera koden (Ctrl+C) och klistra in den under Inställningar på den andra datorn.';
    });
    $('instImport').addEventListener('click', function () {
      try { S.importera($('instKod').value); $('instMedd').textContent = 'Klart! Framstegen är importerade.'; anvandTema(); ritaStart(); }
      catch (e) { $('instMedd').textContent = 'Det gick inte: koden verkar vara fel eller ofullständig.'; }
    });
    var nollKlick = 0;
    $('instNoll').addEventListener('click', function () {
      nollKlick++;
      if (nollKlick < 2) { $('instMedd').textContent = 'Klicka en gång till för att radera alla framsteg.'; return; }
      nollKlick = 0;
      S.nollstall(); anvandTema(); ritaStart(); $('instMedd').textContent = 'Allt är nollställt.';
    });

    // Stäng dialoger
    Array.prototype.forEach.call(document.querySelectorAll('[data-stang]'), function (b) { b.addEventListener('click', stangDialoger); });
    Array.prototype.forEach.call(document.querySelectorAll('.morkt'), function (m) {
      m.addEventListener('mousedown', function (e) { if (e.target === m && m.id !== 'redigerare') stangDialoger(); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && $('redigerare').hidden) stangDialoger();
    });

    visaVy('start');
  }

  // För testerna (och för den nyfikne i webbläsarens konsol).
  window.DOJO.app = { lage: L, korRad: korRad, oppnaUppdrag: oppnaUppdrag, oppnaFri: oppnaFri, stangRedigerare: stangRedigerare };

  starta();
})();
