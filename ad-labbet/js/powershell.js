/* ============================================================
   powershell.js  –  en liten PowerShell med AD-modulens kommandon
   ============================================================
   På jobbet gör man mycket i Active Directory med PowerShell,
   särskilt när det är många konton på en gång. Kommandona heter
   alltid Verb-Substantiv: Get-ADUser, Unlock-ADAccount ...

   Det här är INTE en riktig PowerShell. Den förstår de vanligaste
   AD-kommandona och pipen | som skickar objekt vidare:

     Search-ADAccount -LockedOut | Unlock-ADAccount

   Så fungerar tolken:
     1. delaPipe()   delar raden vid | (men inte inuti "text" eller { })
     2. ord()        delar varje del i ord: kommandot och parametrarna
     3. parametrar() gör -Namn värde till {namn: värde}
     4. kommandot körs och får objekten från förra delen i pipen
     5. visa()       skriver ut objekten som är kvar i slutet
   ============================================================ */
(function (rot) {
  'use strict';
  var AD = rot.AD = rot.AD || {};
  var PS = AD.ps = {};

  /* ---------------- Att dela upp raden ---------------- */

  /* Dela vid | som inte står inuti citattecken, parenteser eller klamrar. */
  function delaPipe(rad) {
    var delar = [], nu = '', djup = 0, citat = null;
    for (var i = 0; i < rad.length; i++) {
      var c = rad[i];
      if (citat) { nu += c; if (c === citat) { citat = null; } continue; }
      if (c === '"' || c === "'") { citat = c; nu += c; continue; }
      if (c === '(' || c === '{') { djup++; }
      if (c === ')' || c === '}') { djup--; }
      if (c === '|' && djup === 0) { delar.push(nu.trim()); nu = ''; continue; }
      nu += c;
    }
    delar.push(nu.trim());
    return delar;
  }

  /* Dela en del i ord. "Erik Holm" blir ett ord, (ConvertTo-SecureString ...) också. */
  function ord(text) {
    var ut = [], nu = '', djup = 0, citat = null, iOrd = false;
    function slut() { if (iOrd) { ut.push(nu); } nu = ''; iOrd = false; }
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (citat) { nu += c; if (c === citat) { citat = null; } continue; }
      if (djup > 0) {
        nu += c;
        if (c === '"' || c === "'") { citat = c; }
        else if (c === '(' || c === '{') { djup++; }
        else if (c === ')' || c === '}') { djup--; }
        continue;
      }
      if (/\s/.test(c)) { slut(); continue; }
      iOrd = true;
      nu += c;
      if (c === '"' || c === "'") { citat = c; }
      else if (c === '(' || c === '{') { djup++; }
    }
    slut();
    // "a, b" med mellanslag efter kommat ska bli ett ord: a,b
    var ihop = [];
    ut.forEach(function (o) {
      var sista = ihop[ihop.length - 1];
      if (sista !== undefined && (/,$/.test(sista) || /^,/.test(o))) { ihop[ihop.length - 1] = sista + o; }
      else { ihop.push(o); }
    });
    return ihop;
  }

  /* Tar bort citattecknen runt en text. */
  function avcitera(t) {
    t = String(t);
    if (t.length >= 2 && (t[0] === '"' && t[t.length - 1] === '"' || t[0] === "'" && t[t.length - 1] === "'")) { return t.slice(1, -1); }
    return t;
  }

  /* Ett värde: $true, $false, ett tal, en lista a,b,c, en text eller (ConvertTo-SecureString "..."). */
  function varde(t) {
    if (t === undefined) { return undefined; }
    var l = t.toLowerCase();
    if (l === '$true') { return true; }
    if (l === '$false') { return false; }
    if (l === '$null') { return null; }
    if (/^\(.*\)$/.test(t)) {
      var m = /convertto-securestring\s+(?:-string\s+)?("[^"]*"|'[^']*')/i.exec(t);
      if (m) { return { losen: avcitera(m[1]) }; }
      if (/read-host/i.test(t)) { return { fel: 'Read-Host fungerar inte i labbet. Skriv: (ConvertTo-SecureString "Lösenord1!" -AsPlainText -Force)' }; }
      return { fel: 'Det här uttrycket förstår inte labbet: ' + t };
    }
    if (/^\{.*\}$/.test(t)) { return { block: t.slice(1, -1).trim() }; }
    if (t.indexOf(',') > 0 && !/^["']/.test(t)) { return t.split(',').map(function (x) { return avcitera(x.trim()); }).filter(Boolean); }
    return avcitera(t);
  }

  /* -Namn värde -Brytare -Namn:värde. Det som står utan -Namn hamnar i p._ (positionsord). */
  function parametrar(orden) {
    var p = { _: [] };
    for (var i = 0; i < orden.length; i++) {
      var o = orden[i];
      var m = /^-([A-Za-z][\w]*)(?::(.*))?$/.exec(o);
      if (m) {
        var namn = m[1].toLowerCase();
        if (m[2] !== undefined) { p[namn] = varde(m[2]); continue; }
        var nasta = orden[i + 1];
        if (nasta !== undefined && !/^-[A-Za-z]/.test(nasta) && BRYTARE.indexOf(namn) < 0) { p[namn] = varde(nasta); i++; }
        else { p[namn] = true; }
      } else {
        p._.push(varde(o));
      }
    }
    return p;
  }

  /* Parametrar som är brytare (switch) och aldrig tar ett värde. */
  var BRYTARE = ['lockedout', 'accountdisabled', 'accountexpired', 'accountinactive', 'passwordexpired', 'passwordneverexpires', 'usersonly', 'computersonly',
    'reset', 'asplaintext', 'force', 'recursive', 'confirm', 'whatif', 'passthru', 'autosize', 'r', 'v', 'z', 'all', 'detailed', 'full', 'examples', 'online', 'repair'];

  /* ---------------- Objekt i PowerShell ----------------
     Get-ADUser ger tillbaka ett objekt med egenskaper. Vi bygger dem som vanliga
     JavaScript-objekt. _id pekar på objektet i katalogen (visas inte). */

  function psAnv(k, u, extra) {
    var o = {
      DistinguishedName: AD.dn(k, u.id), Enabled: u.aktiverad, GivenName: u.fornamn || null, Name: u.namn,
      ObjectClass: 'user', ObjectGUID: u.guid, SamAccountName: u.sam, SID: u.sid, Surname: u.efternamn || null, UserPrincipalName: u.upn
    };
    lagTill(k, u, o, extra);
    Object.defineProperty(o, '_id', { value: u.id, enumerable: false });
    return o;
  }

  var EGENSKAPER = {
    lockedout: ['LockedOut', function (k, u) { return !!u.last; }],
    badlogoncount: ['BadLogonCount', function (k, u) { return u.felforsok || 0; }],
    department: ['Department', function (k, u) { return u.avdelning || null; }],
    title: ['Title', function (k, u) { return u.titel || null; }],
    description: ['Description', function (k, u) { return u.beskrivning || null; }],
    office: ['Office', function (k, u) { return u.kontor || null; }],
    officephone: ['OfficePhone', function (k, u) { return u.telefon || null; }],
    emailaddress: ['EmailAddress', function (k, u) { return u.epost || null; }],
    company: ['Company', function (k, u) { return u.foretag || null; }],
    manager: ['Manager', function (k, u) { return u.chef ? AD.dn(k, u.chef) : null; }],
    displayname: ['DisplayName', function (k, u) { return u.visningsnamn || null; }],
    lastlogondate: ['LastLogonDate', function (k, u) { return u.senast ? u.senast + ' 07:52:13' : null; }],
    passwordlastset: ['PasswordLastSet', function (k, u) { return u.masteByta ? null : u.losenSatt + ' 09:00:00'; }],
    passwordneverexpires: ['PasswordNeverExpires', function (k, u) { return !!u.aldrigUtgar; }],
    cannotchangepassword: ['CannotChangePassword', function (k, u) { return !!u.kanInteByta; }],
    accountexpirationdate: ['AccountExpirationDate', function (k, u) { return u.utgar ? u.utgar + ' 23:59:59' : null; }],
    memberof: ['MemberOf', function (k, u) { return '{' + AD.medlemAv(k, u.id).filter(function (g) { return g !== 'g-domainusers'; }).map(function (g) { return AD.dn(k, g); }).join(', ') + '}'; }],
    homedirectory: ['HomeDirectory', function (k, u) { return u.hemSokvag || null; }],
    homedrive: ['HomeDrive', function (k, u) { return u.hemBokstav || null; }],
    whencreated: ['whenCreated', function (k, u) { return u.skapad + ' 10:00:00'; }],
    canonicalname: ['CanonicalName', function (k, u) { return AD.sokvag(k, u.id); }]
  };

  function lagTill(k, u, o, extra) {
    if (!extra) { return; }
    var lista = Array.isArray(extra) ? extra : [extra];
    var alla = lista.some(function (e) { return e === '*'; });
    Object.keys(EGENSKAPER).forEach(function (n) {
      if (alla || lista.some(function (e) { return AD.norm(e) === n; })) { o[EGENSKAPER[n][0]] = EGENSKAPER[n][1](k, u); }
    });
  }

  function psGrupp(k, g) {
    var o = {
      DistinguishedName: AD.dn(k, g.id), GroupCategory: g.sort, GroupScope: g.omfang, Name: g.namn,
      ObjectClass: 'group', ObjectGUID: g.guid, SamAccountName: g.sam, SID: g.sid
    };
    Object.defineProperty(o, '_id', { value: g.id, enumerable: false });
    return o;
  }

  function psDator(k, d, extra) {
    var o = {
      DistinguishedName: AD.dn(k, d.id), DNSHostName: d.dnsNamn, Enabled: d.aktiverad, Name: d.namn,
      ObjectClass: 'computer', ObjectGUID: d.guid, SamAccountName: d.sam, SID: d.sid, UserPrincipalName: null
    };
    if (extra) { o.OperatingSystem = d.os; o.Description = d.beskrivning || null; }
    Object.defineProperty(o, '_id', { value: d.id, enumerable: false });
    return o;
  }

  function psOU(k, x) {
    var o = { City: null, Country: null, DistinguishedName: AD.dn(k, x.id), LinkedGroupPolicyObjects: '{' + AD.lankarPa(k, x.id).map(function (l) { return 'cn={' + l.gpo + '}'; }).join(', ') + '}', Name: x.namn, ObjectClass: 'organizationalUnit', ProtectedFromAccidentalDeletion: !!x.skyddad };
    Object.defineProperty(o, '_id', { value: x.id, enumerable: false });
    return o;
  }

  function psObj(k, x, extra) {
    if (x.typ === 'user') { return psAnv(k, x, extra); }
    if (x.typ === 'group') { return psGrupp(k, x); }
    if (x.typ === 'computer') { return psDator(k, x, extra); }
    return psOU(k, x);
  }

  /* ---------------- Fel som ser ut som PowerShells ---------------- */

  function PSFel(text, kommando) { this.text = text; this.kommando = kommando; }

  function hittaIdent(k, kmd, ident, typer, ord) {
    if (ident && ident._id) { return k.objekt[ident._id] || kasta(kmd, "Cannot find an object with identity: '" + ident.Name + "'"); }
    if (ident === undefined || ident === true || ident === null || ident === '') { kasta(kmd, "Cannot validate argument on parameter 'Identity'. The argument is null or empty. (Skriv vem, t.ex. " + kmd + ' erik.holm)'); }
    var o = AD.hitta(k, String(ident), typer);
    if (!o) { kasta(kmd, "Cannot find an object with identity: '" + ident + "' under: '" + AD.DOMAN.dn + "'." + (ord ? '' : '')); }
    return o;
  }

  function kasta(kmd, text) { throw new PSFel(text, kmd); }

  /* ---------------- Filter: -Filter "Department -eq 'Ekonomi'" ----------------
     Förstår: *   Egenskap -eq värde   -ne   -like 'Er*'   och flera med -and */
  var FALT = {
    name: function (o) { return o.namn; }, samaccountname: function (o) { return o.sam; }, enabled: function (o) { return o.aktiverad; },
    department: function (o) { return o.avdelning; }, title: function (o) { return o.titel; }, givenname: function (o) { return o.fornamn; },
    surname: function (o) { return o.efternamn; }, description: function (o) { return o.beskrivning; }, lockedout: function (o) { return !!o.last; },
    office: function (o) { return o.kontor; }, userprincipalname: function (o) { return o.upn; }, groupscope: function (o) { return o.omfang; },
    groupcategory: function (o) { return o.sort; }, operatingsystem: function (o) { return o.os; }, displayname: function (o) { return o.visningsnamn; },
    passwordneverexpires: function (o) { return !!o.aldrigUtgar; }
  };

  function filterFunktion(kmd, f) {
    if (f === undefined || f === true) { kasta(kmd, "Missing an argument for parameter 'Filter'. (Skriv t.ex. -Filter *)"); }
    if (typeof f === 'object' && f.block !== undefined) { f = f.block; }
    f = String(f).trim();
    if (f === '*') { return function () { return true; }; }
    var delar = f.split(/\s+-and\s+/i).map(function (d) {
      var m = /^\$?_?\.?(\w+)\s+-(eq|ne|like|notlike)\s+(.+)$/i.exec(d.trim());
      if (!m) { kasta(kmd, "Error parsing query: '" + f + "'. (Labbet förstår t.ex. -Filter * eller -Filter \"Department -eq 'Ekonomi'\")"); }
      var falt = FALT[m[1].toLowerCase()];
      if (!falt) { kasta(kmd, "Egenskapen '" + m[1] + "' kan inte filtreras i labbet. Prova Name, SamAccountName, Department, Title, Enabled."); }
      var v = varde(m[3].trim());
      return { falt: falt, op: m[2].toLowerCase(), v: v };
    });
    return function (o) {
      return delar.every(function (d) {
        var x = d.falt(o);
        if (typeof d.v === 'boolean') { return d.op === 'ne' ? !!x !== d.v : !!x === d.v; }
        var a = AD.norm(x), b = AD.norm(d.v);
        if (d.op === 'eq') { return a === b; }
        if (d.op === 'ne') { return a !== b; }
        var re = new RegExp('^' + b.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
        return d.op === 'like' ? re.test(a) : !re.test(a);
      });
    };
  }

  /* Var ska vi leta? -SearchBase "OU=Ekonomi,OU=Användare,..." */
  function inom(k, p) {
    if (!p.searchbase) { return null; }
    var o = AD.hitta(k, p.searchbase);
    if (!o || !AD.arBehallare(o)) { kasta('Get-AD', "Directory object not found: '" + p.searchbase + "'"); }
    var ut = {};
    AD.allaUnder(k, o.id).forEach(function (x) { ut[x.id] = true; });
    return ut;
  }

  function alla(k, typ, p) {
    var begr = inom(k, p);
    return Object.keys(k.objekt).map(function (id) { return k.objekt[id]; })
      .filter(function (o) { return o.typ === typ && (!begr || begr[o.id]); });
  }

  /* ---------------- Kommandona ---------------- */

  var K = {};

  K['get-aduser'] = function (k, p, in_) {
    var extra = p.properties || null;
    if (p.filter !== undefined) {
      var f = filterFunktion('Get-ADUser', p.filter);
      return alla(k, 'user', p).filter(f).map(function (u) { return psAnv(k, u, extra); });
    }
    var id = p.identity !== undefined ? p.identity : p._[0];
    if (id === undefined && in_.length) { return in_.map(function (x) { return psAnv(k, hittaIdent(k, 'Get-ADUser', x, ['user']), extra); }); }
    return [psAnv(k, hittaIdent(k, 'Get-ADUser', id, ['user']), extra)];
  };

  K['get-adcomputer'] = function (k, p) {
    var extra = !!p.properties;
    if (p.filter !== undefined) {
      var f = filterFunktion('Get-ADComputer', p.filter);
      return alla(k, 'computer', p).filter(f).map(function (d) { return psDator(k, d, extra); });
    }
    return [psDator(k, hittaIdent(k, 'Get-ADComputer', p.identity !== undefined ? p.identity : p._[0], ['computer']), extra)];
  };

  K['get-adgroup'] = function (k, p) {
    if (p.filter !== undefined) {
      var f = filterFunktion('Get-ADGroup', p.filter);
      return alla(k, 'group', p).filter(f).map(function (g) { return psGrupp(k, g); });
    }
    return [psGrupp(k, hittaIdent(k, 'Get-ADGroup', p.identity !== undefined ? p.identity : p._[0], ['group']))];
  };

  K['get-adorganizationalunit'] = function (k, p) {
    if (p.filter !== undefined) {
      var f = filterFunktion('Get-ADOrganizationalUnit', p.filter);
      return alla(k, 'ou', p).filter(f).map(function (o) { return psOU(k, o); });
    }
    return [psOU(k, hittaIdent(k, 'Get-ADOrganizationalUnit', p.identity !== undefined ? p.identity : p._[0], ['ou']))];
  };

  K['get-adgroupmember'] = function (k, p) {
    var g = hittaIdent(k, 'Get-ADGroupMember', p.identity !== undefined ? p.identity : p._[0], ['group']);
    var ids = p.recursive ? AD.allaMedlemmar(k, g.id) : g.medlemmar.slice();
    if (g.id === 'g-domainusers' && !p.recursive) { ids = AD.allaMedlemmar(k, g.id); }
    return ids.filter(function (id) { return k.objekt[id]; }).map(function (id) {
      var o = k.objekt[id];
      var x = { distinguishedName: AD.dn(k, id), name: o.namn, objectClass: o.typ, objectGUID: o.guid, SamAccountName: o.sam, SID: o.sid };
      Object.defineProperty(x, '_id', { value: id, enumerable: false });
      return x;
    });
  };

  K['get-adprincipalgroupmembership'] = function (k, p, in_) {
    var o = in_.length ? hittaIdent(k, 'Get-ADPrincipalGroupMembership', in_[0]) : hittaIdent(k, 'Get-ADPrincipalGroupMembership', p.identity !== undefined ? p.identity : p._[0]);
    return AD.medlemAv(k, o.id).map(function (g) { return psGrupp(k, k.objekt[g]); });
  };

  /* Search-ADAccount -LockedOut / -AccountDisabled / -AccountInactive -TimeSpan 90 / -PasswordExpired / -AccountExpired */
  K['search-adaccount'] = function (k, p) {
    var anv = Object.keys(k.objekt).map(function (id) { return k.objekt[id]; }).filter(function (o) {
      if (o.typ === 'user') { return !p.computersonly; }
      if (o.typ === 'computer') { return !p.usersonly; }
      return false;
    });
    var begr = inom(k, p);
    if (begr) { anv = anv.filter(function (o) { return begr[o.id]; }); }
    var val;
    if (p.lockedout) { val = function (o) { return o.typ === 'user' && o.last; }; }
    else if (p.accountdisabled) { val = function (o) { return !o.aktiverad; }; }
    else if (p.accountexpired) { val = function (o) { return o.utgar && new Date(o.utgar + 'T23:59:59') < AD.NU; }; }
    else if (p.passwordneverexpires) { val = function (o) { return o.aldrigUtgar; }; }
    else if (p.passwordexpired) { val = function (o) { var r = AD.kanLoggaIn(k, o.id); return o.typ === 'user' && r.byt && !o.masteByta; }; }
    else if (p.accountinactive) {
      var dagar = 15;
      if (p.timespan !== undefined) { dagar = parseInt(String(p.timespan), 10); }
      if (p.datetime) { dagar = Math.round((AD.NU - new Date(p.datetime)) / 864e5); }
      if (!isFinite(dagar)) { kasta('Search-ADAccount', "Cannot convert '" + p.timespan + "' to TimeSpan. (Skriv t.ex. -TimeSpan 90.00:00:00 eller -TimeSpan 90)"); }
      val = function (o) {
        if (o.typ === 'computer') { return false; }
        if (!o.senast) { return o.skapad < AD.datumText(new Date(AD.NU.getTime() - dagar * 864e5)); }
        return (AD.NU - new Date(o.senast + 'T08:00:00')) / 864e5 > dagar;
      };
    } else {
      kasta('Search-ADAccount', 'Parameter set cannot be resolved. Välj en: -LockedOut, -AccountDisabled, -AccountInactive, -AccountExpired, -PasswordExpired, -PasswordNeverExpires');
    }
    return anv.filter(val).map(function (o) {
      var x = {
        AccountExpirationDate: o.utgar || null, DistinguishedName: AD.dn(k, o.id), Enabled: o.aktiverad, LastLogonDate: o.senast ? o.senast + ' 07:52:13' : null,
        LockedOut: !!o.last, Name: o.namn, ObjectClass: o.typ, PasswordExpired: false, PasswordNeverExpires: !!o.aldrigUtgar, SamAccountName: o.sam, UserPrincipalName: o.upn || null
      };
      Object.defineProperty(x, '_id', { value: o.id, enumerable: false });
      return x;
    });
  };

  /* Kör ett kommando för varje objekt som kommer genom pipen, eller för -Identity. */
  function forVarje(k, kmd, p, in_, typer, gor) {
    var mal = in_.length ? in_ : [p.identity !== undefined ? p.identity : p._[0]];
    var ut = [];
    mal.forEach(function (x) {
      var o = hittaIdent(k, kmd, x, typer);
      var r = gor(o);
      if (r && r.ok === false) { kasta(kmd, r.fel); }
      if (p.passthru) { ut.push(psObj(k, o)); }
    });
    return ut;
  }

  K['unlock-adaccount'] = function (k, p, in_) {
    return forVarje(k, 'Unlock-ADAccount', p, in_, ['user'], function (o) { return AD.lasUpp(k, o.id); });
  };
  K['enable-adaccount'] = function (k, p, in_) {
    return forVarje(k, 'Enable-ADAccount', p, in_, ['user', 'computer'], function (o) { return AD.satAktiverad(k, o.id, true); });
  };
  K['disable-adaccount'] = function (k, p, in_) {
    return forVarje(k, 'Disable-ADAccount', p, in_, ['user', 'computer'], function (o) { return AD.satAktiverad(k, o.id, false); });
  };

  K['set-adaccountpassword'] = function (k, p, in_) {
    if (!p.reset) { kasta('Set-ADAccountPassword', 'Labbet kräver -Reset när en admin sätter ett nytt lösenord (annars måste man skriva det gamla med -OldPassword).'); }
    var nytt = p.newpassword;
    if (!nytt || nytt === true) { kasta('Set-ADAccountPassword', 'Skriv det nya lösenordet: -NewPassword (ConvertTo-SecureString "Nytt-Losen1!" -AsPlainText -Force)'); }
    if (nytt.fel) { kasta('Set-ADAccountPassword', nytt.fel); }
    if (typeof nytt === 'string') { kasta('Set-ADAccountPassword', "Cannot bind parameter 'NewPassword'. Cannot convert the \"" + nytt + "\" value of type \"System.String\" to type \"System.Security.SecureString\". (Lösenordet måste göras om till SecureString: (ConvertTo-SecureString \"" + nytt + "\" -AsPlainText -Force))"); }
    return forVarje(k, 'Set-ADAccountPassword', p, in_, ['user'], function (o) {
      var r = AD.aterstallLosenord(k, o.id, nytt.losen, o.masteByta, false);
      if (!r.ok) { return { ok: false, fel: 'The password does not meet the length, complexity, or history requirement of the domain.\n' + r.fel.split('\n\n')[1] }; }
      return r;
    });
  };

  var SETFALT = { title: 'titel', department: 'avdelning', description: 'beskrivning', office: 'kontor', officephone: 'telefon', emailaddress: 'epost', company: 'foretag', displayname: 'visningsnamn', givenname: 'fornamn', surname: 'efternamn', homedirectory: 'hemSokvag', homedrive: 'hemBokstav' };

  K['set-aduser'] = function (k, p, in_) {
    return forVarje(k, 'Set-ADUser', p, in_, ['user'], function (o) {
      var falt = {};
      Object.keys(SETFALT).forEach(function (n) { if (p[n] !== undefined && p[n] !== true) { falt[SETFALT[n]] = String(p[n]); } });
      if (p.changepasswordatlogon !== undefined) { falt.masteByta = !!p.changepasswordatlogon; }
      if (p.passwordneverexpires !== undefined) { falt.aldrigUtgar = !!p.passwordneverexpires; }
      if (p.cannotchangepassword !== undefined) { falt.kanInteByta = !!p.cannotchangepassword; }
      if (p.manager !== undefined) { falt.chef = p.manager ? hittaIdent(k, 'Set-ADUser', p.manager, ['user']).id : null; }
      if (p.accountexpirationdate !== undefined) { falt.utgar = p.accountexpirationdate ? AD.datumText(new Date(p.accountexpirationdate)) : null; }
      if (p.enabled !== undefined) { var r = AD.satAktiverad(k, o.id, !!p.enabled); if (!r.ok) { return r; } }
      if (!Object.keys(falt).length && p.enabled === undefined) { return { ok: false, fel: 'Inget att ändra. Skriv t.ex. -Title "Säljare" eller -ChangePasswordAtLogon $true' }; }
      return AD.andra(k, o.id, falt);
    });
  };

  K['clear-adaccountexpiration'] = function (k, p, in_) {
    return forVarje(k, 'Clear-ADAccountExpiration', p, in_, ['user'], function (o) { return AD.andra(k, o.id, { utgar: null }); });
  };
  K['set-adaccountexpiration'] = function (k, p, in_) {
    return forVarje(k, 'Set-ADAccountExpiration', p, in_, ['user'], function (o) {
      var d = p.datetime || p._[1];
      if (!d) { return { ok: false, fel: 'Skriv -DateTime "2027-06-30"' }; }
      return AD.andra(k, o.id, { utgar: AD.datumText(new Date(d)) });
    });
  };

  K['new-aduser'] = function (k, p) {
    var namn = p.name || p._[0];
    if (!namn || namn === true) { kasta('New-ADUser', 'Skriv -Name "Förnamn Efternamn"'); }
    var plats = 'c-users';
    if (p.path) {
      var o = AD.hitta(k, p.path);
      if (!o || !AD.arBehallare(o)) { kasta('New-ADUser', "Directory object not found: '" + p.path + "' (Kolla -Path. Den ska se ut som \"OU=Lager,OU=Användare,OU=Öresund,DC=oresund,DC=local\")"); }
      plats = o.id;
    }
    var sam = p.samaccountname;
    if (!sam) { kasta('New-ADUser', 'Labbet vill att du skriver -SamAccountName (användarnamnet), t.ex. -SamAccountName "johan.lind"'); }
    var losen = p.accountpassword;
    if (losen && losen.fel) { kasta('New-ADUser', losen.fel); }
    if (typeof losen === 'string') { kasta('New-ADUser', 'AccountPassword måste vara en SecureString: -AccountPassword (ConvertTo-SecureString "Losen1!" -AsPlainText -Force)'); }
    var aktiv = p.enabled === true;
    if (aktiv && !losen) { kasta('New-ADUser', 'Ett konto utan lösenord kan inte vara aktiverat. Lägg till -AccountPassword (ConvertTo-SecureString "..." -AsPlainText -Force)'); }
    var r = AD.skapaAnvandare(k, plats, {
      namn: namn, fornamn: p.givenname || '', efternamn: p.surname || '', sam: sam, upn: p.userprincipalname || undefined,
      losen: losen ? losen.losen : undefined, masteByta: p.changepasswordatlogon === true, avstangd: !aktiv,
      titel: p.title || '', avdelning: p.department || '', beskrivning: p.description || '', epost: p.emailaddress || ''
    });
    if (!r.ok) { kasta('New-ADUser', r.fel); }
    if (p.accountexpirationdate && p.accountexpirationdate !== true) {
      var dt = new Date(p.accountexpirationdate);
      if (isNaN(dt)) { kasta('New-ADUser', "Cannot convert '" + p.accountexpirationdate + "' to DateTime. Skriv t.ex. \"2027-08-31\""); }
      AD.andra(k, r.id, { utgar: AD.datumText(dt) });
    }
    if (p.manager && p.manager !== true) { var chef = AD.hitta(k, p.manager, ['user']); if (chef) { AD.andra(k, r.id, { chef: chef.id }); } }
    if (p.passthru) { return [psAnv(k, k.objekt[r.id])]; }
    return [];
  };

  K['new-adgroup'] = function (k, p) {
    var namn = p.name || p._[0];
    var omf = { global: 'Global', domainlocal: 'DomainLocal', universal: 'Universal', '0': 'DomainLocal', '1': 'Global', '2': 'Universal' }[AD.norm(p.groupscope)];
    if (!omf) { kasta('New-ADGroup', 'Skriv -GroupScope Global, DomainLocal eller Universal'); }
    var sort = AD.norm(p.groupcategory || 'security') === 'distribution' ? 'Distribution' : 'Security';
    var plats = 'c-users';
    if (p.path) { var o = AD.hitta(k, p.path); if (!o) { kasta('New-ADGroup', "Directory object not found: '" + p.path + "'"); } plats = o.id; }
    var r = AD.skapaGrupp(k, plats, namn, omf, sort, p.description || '');
    if (!r.ok) { kasta('New-ADGroup', r.fel); }
    return [];
  };

  K['add-adgroupmember'] = function (k, p) {
    var g = hittaIdent(k, 'Add-ADGroupMember', p.identity !== undefined ? p.identity : p._[0], ['group']);
    var m = p.members !== undefined ? p.members : p._[1];
    if (!m || m === true) { kasta('Add-ADGroupMember', 'Skriv vem som ska in: -Members erik.holm (flera: -Members erik.holm,sara.lund)'); }
    (Array.isArray(m) ? m : [m]).forEach(function (x) {
      var o = hittaIdent(k, 'Add-ADGroupMember', x);
      var r = AD.laggTillMedlem(k, g.id, o.id);
      if (!r.ok && !/already a member/.test(r.fel)) { kasta('Add-ADGroupMember', r.fel); }
    });
    return [];
  };

  K['remove-adgroupmember'] = function (k, p) {
    var g = hittaIdent(k, 'Remove-ADGroupMember', p.identity !== undefined ? p.identity : p._[0], ['group']);
    var m = p.members !== undefined ? p.members : p._[1];
    if (!m || m === true) { kasta('Remove-ADGroupMember', 'Skriv vem som ska bort: -Members erik.holm'); }
    if (p.confirm !== false) { PS.svar.push({ text: 'Labbet frågar inte "Are you sure?" (riktiga PowerShell gör det, lägg till -Confirm:$false för att slippa).', typ: 'svag' }); }
    (Array.isArray(m) ? m : [m]).forEach(function (x) {
      var o = hittaIdent(k, 'Remove-ADGroupMember', x);
      var r = AD.taBortMedlem(k, g.id, o.id);
      if (!r.ok) { kasta('Remove-ADGroupMember', r.fel); }
    });
    return [];
  };

  K['move-adobject'] = function (k, p, in_) {
    var mal = AD.hitta(k, p.targetpath || '');
    if (!mal || !AD.arBehallare(mal)) { kasta('Move-ADObject', "Directory object not found: '" + p.targetpath + "' (Skriv -TargetPath \"OU=Slutat,OU=Öresund,DC=oresund,DC=local\")"); }
    return forVarje(k, 'Move-ADObject', p, in_, null, function (o) { return AD.flytta(k, o.id, mal.id); });
  };

  K['remove-aduser'] = function (k, p, in_) {
    return forVarje(k, 'Remove-ADUser', p, in_, ['user'], function (o) { return AD.taBort(k, o.id); });
  };

  /* gpupdate /force körs på klienten. Invoke-GPUpdate skickar det dit från servern. */
  K['invoke-gpupdate'] = function (k, p) {
    var namn = p.computer || p._[0];
    if (!namn || namn === true) { kasta('Invoke-GPUpdate', 'Skriv vilken dator: Invoke-GPUpdate -Computer PC-EK02 -Force'); }
    var r = AD.gpupdate(k, String(namn));
    if (!r.ok) { kasta('Invoke-GPUpdate', r.fel); }
    PS.svar.push({ text: 'Updating policy on ' + r.dator.namn + '...\nComputer Policy update has completed successfully.\nUser Policy update has completed successfully.' });
    return [];
  };

  K['gpupdate'] = function (k, p) {
    PS.svar.push({ text: 'gpupdate körs på datorn du sitter vid, och här är det servern DC01.\nFör en annan dator: Invoke-GPUpdate -Computer PC-EK02 -Force', typ: 'svag' });
    return [];
  };

  /* gpresult /r /s PC-EK02  ->  vad datorn och användaren fick senast */
  K['gpresult'] = function (k, p) {
    var namn = p.s;
    if (!namn || namn === true) {
      PS.svar.push({ text: 'Skriv vilken dator med /s, t.ex.: gpresult /r /s PC-EK02\n(Utan /s visar gpresult datorn du sitter vid, alltså servern.)', typ: 'svag' });
      return [];
    }
    var d = AD.hitta(k, String(namn), ['computer']);
    if (!d) { kasta('gpresult', 'ERROR: The RPC server is unavailable. (Hittar ingen dator som heter ' + namn + ')'); }
    var kl = k.klienter[d.namn];
    var anvId = p.user ? (AD.hitta(k, String(p.user), ['user']) || {}).id : kl.anv;
    PS.svar.push({ text: AD.gpresultText(k, d, kl, anvId) });
    return [];
  };

  K['test-computersecurechannel'] = function () {
    PS.svar.push({ text: 'Test-ComputerSecureChannel körs PÅ klientdatorn (som lokal admin), inte på servern.\nPå datorn: Test-ComputerSecureChannel -Repair -Credential ORESUND\\adm.jonas', typ: 'svag' });
    return [];
  };

  /* ---- Allmänna kommandon som formaterar eller väljer ---- */

  K['select-object'] = function (k, p, in_) {
    var falt = p.property !== undefined ? p.property : p._[0];
    var forsta = p.first ? parseInt(p.first, 10) : null;
    var lista = forsta ? in_.slice(0, forsta) : in_;
    if (!falt || falt === true) { return lista; }
    falt = Array.isArray(falt) ? falt : [falt];
    return lista.map(function (o) { return valj(o, falt); });
  };

  function valj(o, falt) {
    var x = {};
    falt.forEach(function (f) {
      var nyckel = Object.keys(o).filter(function (n) { return n.toLowerCase() === String(f).toLowerCase(); })[0];
      x[nyckel || f] = nyckel ? o[nyckel] : null;
    });
    Object.defineProperty(x, '_id', { value: o._id, enumerable: false });
    return x;
  }

  /* Where-Object Enabled -eq $false   eller   Where-Object {$_.Department -eq 'Lager'} */
  K['where-object'] = function (k, p, in_, orden) {
    var text = orden.join(' ');
    var m = /\{?\s*\$?_?\.?(\w+)\s+-(eq|ne|like|notlike)\s+(.+?)\s*\}?$/i.exec(text);
    if (!m) { kasta('Where-Object', 'Labbet förstår t.ex.: Where-Object {$_.Enabled -eq $false} eller Where-Object Department -eq "Lager"'); }
    var v = varde(m[3]);
    return in_.filter(function (o) {
      var nyckel = Object.keys(o).filter(function (n) { return n.toLowerCase() === m[1].toLowerCase(); })[0];
      var x = nyckel ? o[nyckel] : null;
      if (typeof v === 'boolean') { return m[2].toLowerCase() === 'ne' ? !!x !== v : !!x === v; }
      var a = AD.norm(x), b = AD.norm(v);
      if (m[2].toLowerCase() === 'eq') { return a === b; }
      if (m[2].toLowerCase() === 'ne') { return a !== b; }
      var re = new RegExp('^' + b.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
      return m[2].toLowerCase() === 'like' ? re.test(a) : !re.test(a);
    });
  };

  K['sort-object'] = function (k, p, in_) {
    var f = p.property || p._[0] || 'Name';
    return in_.slice().sort(function (a, b) {
      var n = Object.keys(a).filter(function (x) { return x.toLowerCase() === String(f).toLowerCase(); })[0];
      return String(a[n]).localeCompare(String(b[n]), 'sv');
    });
  };

  K['measure-object'] = function (k, p, in_) {
    PS.svar.push({ text: '\nCount    : ' + in_.length + '\nAverage  :\nSum      :\nMaximum  :\nMinimum  :\nProperty :\n' });
    return [];
  };

  K['format-table'] = function (k, p, in_) {
    var falt = p.property !== undefined ? p.property : p._[0];
    var lista = falt && falt !== true ? in_.map(function (o) { return valj(o, Array.isArray(falt) ? falt : [falt]); }) : in_;
    PS.svar.push({ text: tabell(lista) });
    return [];
  };

  K['format-list'] = function (k, p, in_) {
    var falt = p.property !== undefined ? p.property : p._[0];
    var lista = falt && falt !== true && falt !== '*' ? in_.map(function (o) { return valj(o, Array.isArray(falt) ? falt : [falt]); }) : in_;
    PS.svar.push({ text: lista.map(listform).join('\n') });
    return [];
  };

  K['clear-host'] = function () { PS.svar.push({ rensa: true }); return []; };

  K['get-help'] = function (k, p) {
    var namn = AD.norm(p._[0] || '');
    if (namn && HJALP[namn]) { PS.svar.push({ text: 'NAME\n    ' + HJALP[namn][0] + '\n\nSYNOPSIS\n    ' + HJALP[namn][1] + '\n\nEXEMPEL\n    ' + HJALP[namn][2] }); return []; }
    var rader = ['Kommandona som finns i labbet (skriv Get-Help Namn för ett exempel):', ''];
    Object.keys(HJALP).forEach(function (n) { rader.push('  ' + pad(HJALP[n][0], 34) + HJALP[n][1]); });
    rader.push('', 'Pipe: Search-ADAccount -LockedOut | Unlock-ADAccount', 'Pil upp/ner: tidigare kommandon. Tab: fyller i kommandots namn.');
    PS.svar.push({ text: rader.join('\n') });
    return [];
  };

  K['get-command'] = function (k, p) { return K['get-help'](k, { _: [] }); };

  /* Kortnamn (alias) som många använder */
  var ALIAS = { select: 'select-object', where: 'where-object', '?': 'where-object', ft: 'format-table', fl: 'format-list', sort: 'sort-object', measure: 'measure-object',
    cls: 'clear-host', clear: 'clear-host', help: 'get-help', man: 'get-help', 'gpresult.exe': 'gpresult', 'gpupdate.exe': 'gpupdate' };

  var HJALP = {
    'get-aduser': ['Get-ADUser', 'Visar ett användarkonto.', 'Get-ADUser erik.holm -Properties LockedOut,LastLogonDate\n    Get-ADUser -Filter "Department -eq \'Ekonomi\'" | Select-Object Name,Enabled'],
    'search-adaccount': ['Search-ADAccount', 'Letar konton: låsta, inaktiverade, inaktiva ...', 'Search-ADAccount -LockedOut\n    Search-ADAccount -AccountInactive -TimeSpan 90.00:00:00 -UsersOnly'],
    'unlock-adaccount': ['Unlock-ADAccount', 'Låser upp ett låst konto.', 'Unlock-ADAccount -Identity erik.holm\n    Search-ADAccount -LockedOut | Unlock-ADAccount'],
    'set-adaccountpassword': ['Set-ADAccountPassword', 'Sätter ett nytt lösenord.', 'Set-ADAccountPassword sara.lund -Reset -NewPassword (ConvertTo-SecureString "Tillfalligt-26!" -AsPlainText -Force)'],
    'set-aduser': ['Set-ADUser', 'Ändrar egenskaper på en användare.', 'Set-ADUser sara.lund -ChangePasswordAtLogon $true\n    Set-ADUser oskar.dahl -Title "Säljchef" -Department "Försäljning"'],
    'enable-adaccount': ['Enable-ADAccount', 'Aktiverar ett konto.', 'Enable-ADAccount lisa.sjoberg'],
    'disable-adaccount': ['Disable-ADAccount', 'Inaktiverar ett konto.', 'Disable-ADAccount per.nystrom\n    Search-ADAccount -AccountInactive -TimeSpan 90 -UsersOnly | Disable-ADAccount'],
    'new-aduser': ['New-ADUser', 'Skapar en ny användare.', 'New-ADUser -Name "Johan Lind" -GivenName Johan -Surname Lind -SamAccountName johan.lind\n      -UserPrincipalName johan.lind@oresund.local -Path "OU=Lager,OU=Användare,OU=Öresund,DC=oresund,DC=local"\n      -AccountPassword (ConvertTo-SecureString "Valkommen-26!" -AsPlainText -Force) -ChangePasswordAtLogon $true -Enabled $true'],
    'get-adgroup': ['Get-ADGroup', 'Visar en grupp (scope och typ).', 'Get-ADGroup GG_Ekonomi\n    Get-ADGroup -Filter "Name -like \'DL_*\'" | ft Name,GroupScope'],
    'new-adgroup': ['New-ADGroup', 'Skapar en grupp.', 'New-ADGroup -Name DL_Projekt_Las -GroupScope DomainLocal -GroupCategory Security -Path "OU=Grupper,OU=Öresund,DC=oresund,DC=local"'],
    'get-adgroupmember': ['Get-ADGroupMember', 'Visar vilka som är med i en grupp.', 'Get-ADGroupMember GG_Lager | Select-Object Name\n    Get-ADGroupMember DL_Ekonomi_Andra -Recursive'],
    'add-adgroupmember': ['Add-ADGroupMember', 'Lägger till medlemmar i en grupp.', 'Add-ADGroupMember -Identity GG_Lager -Members fatima.ali,mikael.olsson'],
    'remove-adgroupmember': ['Remove-ADGroupMember', 'Tar bort medlemmar ur en grupp.', 'Remove-ADGroupMember -Identity GG_Praktikanter -Members linnea.berggren -Confirm:$false'],
    'get-adprincipalgroupmembership': ['Get-ADPrincipalGroupMembership', 'Visar vilka grupper någon är med i.', 'Get-ADPrincipalGroupMembership erik.holm | Select-Object Name'],
    'get-adcomputer': ['Get-ADComputer', 'Visar ett datorkonto.', 'Get-ADComputer PC-LAGER02 -Properties *'],
    'get-adorganizationalunit': ['Get-ADOrganizationalUnit', 'Visar OU:er.', 'Get-ADOrganizationalUnit -Filter * | ft Name,DistinguishedName'],
    'move-adobject': ['Move-ADObject', 'Flyttar ett objekt till en annan OU.', 'Get-ADUser per.nystrom | Move-ADObject -TargetPath "OU=Slutat,OU=Öresund,DC=oresund,DC=local"'],
    'clear-adaccountexpiration': ['Clear-ADAccountExpiration', 'Sätter "Account expires" till Never.', 'Clear-ADAccountExpiration kalle.persson'],
    'set-adaccountexpiration': ['Set-ADAccountExpiration', 'Sätter ett slutdatum på kontot.', 'Set-ADAccountExpiration konsult.x -DateTime "2027-06-30"'],
    'invoke-gpupdate': ['Invoke-GPUpdate', 'Kör gpupdate på en annan dator.', 'Invoke-GPUpdate -Computer PC-EK02 -Force'],
    'gpresult': ['gpresult', 'Visar vilka GPO:er en dator fick senast.', 'gpresult /r /s PC-EK02'],
    'select-object': ['Select-Object (select)', 'Väljer egenskaper.', '... | Select-Object Name,SamAccountName,Enabled'],
    'where-object': ['Where-Object (where, ?)', 'Filtrerar objekt i pipen.', '... | Where-Object {$_.Enabled -eq $false}'],
    'format-table': ['Format-Table (ft)', 'Visar som tabell.', '... | ft Name,LockedOut'],
    'measure-object': ['Measure-Object (measure)', 'Räknar objekten.', 'Get-ADUser -Filter * | Measure-Object'],
    'clear-host': ['Clear-Host (cls)', 'Tömmer skärmen.', 'cls']
  };
  PS.kommandon = Object.keys(HJALP).map(function (n) { return HJALP[n][0].split(' ')[0]; });

  /* ---------------- Utskrift ---------------- */

  function pad(t, n) { t = String(t); while (t.length < n) { t += ' '; } return t; }

  function visaVarde(v) {
    if (v === null || v === undefined) { return ''; }
    if (v === true) { return 'True'; }
    if (v === false) { return 'False'; }
    return String(v);
  }

  function listform(o) {
    var nycklar = Object.keys(o);
    var bred = nycklar.reduce(function (m, n) { return Math.max(m, n.length); }, 0);
    return nycklar.map(function (n) { return pad(n, bred) + ' : ' + visaVarde(o[n]); }).join('\n') + '\n';
  }

  function tabell(lista) {
    if (!lista.length) { return ''; }
    var nycklar = Object.keys(lista[0]);
    var bredd = nycklar.map(function (n) {
      return Math.min(46, lista.reduce(function (m, o) { return Math.max(m, visaVarde(o[n]).length); }, n.length));
    });
    function kapa(t, b) { t = visaVarde(t); return t.length > b ? t.slice(0, b - 3) + '...' : t; }
    var rader = [nycklar.map(function (n, i) { return pad(n, bredd[i]); }).join(' ').replace(/\s+$/, ''),
      nycklar.map(function (n, i) { return pad(new Array(n.length + 1).join('-'), bredd[i]); }).join(' ').replace(/\s+$/, '')];
    lista.forEach(function (o) { rader.push(nycklar.map(function (n, i) { return pad(kapa(o[n], bredd[i]), bredd[i]); }).join(' ').replace(/\s+$/, '')); });
    return '\n' + rader.join('\n') + '\n';
  }

  /* Objekten som är kvar i slutet visas som lista (som PowerShell gör med AD-objekt),
     eller som tabell om de bara har ett fåtal egenskaper. */
  function visa(lista) {
    if (!lista.length) { return ''; }
    if (Object.keys(lista[0]).length <= 4) { return tabell(lista); }
    return '\n' + lista.map(listform).join('\n');
  }

  /* gpresult /r som text */
  AD.gpresultText = function (k, d, kl, anvId) {
    var u = anvId ? k.objekt[anvId] : null;
    function gpoNamn(id) { return k.gpo.objekt[id] ? k.gpo.objekt[id].namn : id; }
    var r = [
      'Microsoft (R) Windows (R) Operating System Group Policy Result tool v2.0',
      '', 'RSOP data for ' + (u ? AD.DOMAN.netbios + '\\' + u.sam : '(ingen inloggad)') + ' on ' + d.namn + ' : Logging Mode',
      '----------------------------------------------------------------', '',
      'COMPUTER SETTINGS', '------------------', '    ' + AD.dn(k, d.id), '',
      '    Applied Group Policy Objects', '    -----------------------------'
    ];
    (kl.datorGpoer.length ? kl.datorGpoer : ['(inga)']).forEach(function (g) { r.push('        ' + gpoNamn(g)); });
    if (kl.bortDator && kl.bortDator.length) {
      r.push('', '    The following GPOs were not applied because they were filtered out', '    -------------------------------------------------------------------');
      kl.bortDator.forEach(function (b) { r.push('        ' + gpoNamn(b.gpo), '            Filtering:  ' + b.skal); });
    }
    r.push('', 'USER SETTINGS', '--------------');
    if (u) {
      r.push('    ' + AD.dn(k, u.id), '', '    Applied Group Policy Objects', '    -----------------------------');
      (kl.anvGpoer.length ? kl.anvGpoer : ['(inga)']).forEach(function (g) { r.push('        ' + gpoNamn(g)); });
      if (kl.bortAnv && kl.bortAnv.length) {
        r.push('', '    The following GPOs were not applied because they were filtered out', '    -------------------------------------------------------------------');
        kl.bortAnv.forEach(function (b) { r.push('        ' + gpoNamn(b.gpo), '            Filtering:  ' + b.skal); });
      }
      r.push('', '    The user is a part of the following security groups', '    ---------------------------------------------------');
      AD.allaGrupper(k, u.id).filter(function (g) { return k.objekt[g].sort === 'Security'; }).forEach(function (g) { r.push('        ' + k.objekt[g].namn); });
    } else {
      r.push('    Ingen användare är inloggad på datorn.');
    }
    r.push('', '(Det här är vad datorn fick vid senaste uppdateringen. Har du ändrat något sedan dess:', ' kör Invoke-GPUpdate -Computer ' + d.namn + ' -Force och sedan gpresult igen.)');
    return r.join('\n');
  };

  /* ---------------- Kör en hel rad ---------------- */

  PS.svar = [];

  /* Svarar med en lista rader: {text, typ} där typ kan vara 'fel', 'svag' eller tom.
     {rensa: true} betyder att skärmen ska tömmas. */
  PS.kor = function (k, rad) {
    PS.svar = [];
    rad = String(rad || '').trim();
    if (!rad) { return []; }
    if (rad[0] === '#') { return []; }
    AD.logga(k, 'ps', null, { rad: rad });
    var delar = delaPipe(rad);
    var objekt = [];
    try {
      delar.forEach(function (del, i) {
        if (!del) { kasta('', 'An empty pipe element is not allowed.'); }
        var orden = ord(del);
        var namn = orden[0].toLowerCase();
        namn = ALIAS[namn] || namn;
        // gpresult och gpupdate använder /r /s /force i stället för -R
        if (namn === 'gpresult' || namn === 'gpupdate') { orden = orden.map(function (o) { return o.replace(/^\//, '-'); }); }
        var f = K[namn];
        if (!f) {
          var forslag = PS.kommandon.filter(function (c) { return c.toLowerCase().indexOf(namn.replace(/^(get|set)-/, '').slice(0, 5)) >= 0; })[0];
          kasta(orden[0], "The term '" + orden[0] + "' is not recognized as the name of a cmdlet, function, script file, or operable program." +
            (forslag ? '\n(Menade du ' + forslag + '? Skriv help för alla kommandon.)' : '\n(Skriv help för att se kommandona som finns i labbet.)'));
        }
        if (i > 0 && !PIPE_OK[namn]) { kasta(orden[0], 'The input object cannot be bound to any parameters for the command. (' + orden[0] + ' tar inte emot objekt från pipen i labbet.)'); }
        var p = parametrar(orden.slice(1));
        objekt = f(k, p, objekt, orden.slice(1)) || [];
      });
    } catch (e) {
      if (!(e instanceof PSFel)) { throw e; }
      PS.svar.push({ text: (e.kommando ? e.kommando + ' : ' : '') + e.text, typ: 'fel' });
      return PS.svar;
    }
    var text = visa(objekt);
    if (text) { PS.svar.push({ text: text }); }
    return PS.svar;
  };

  /* Vilka kommandon får objekt från pipen? */
  var PIPE_OK = { 'unlock-adaccount': 1, 'enable-adaccount': 1, 'disable-adaccount': 1, 'set-adaccountpassword': 1, 'set-aduser': 1, 'move-adobject': 1,
    'select-object': 1, 'where-object': 1, 'format-table': 1, 'format-list': 1, 'sort-object': 1, 'measure-object': 1, 'get-aduser': 1,
    'get-adprincipalgroupmembership': 1, 'clear-adaccountexpiration': 1, 'remove-aduser': 1, 'set-adaccountexpiration': 1 };

  /* Tab-komplettering av kommandonamn: "Unl" -> "Unlock-ADAccount" */
  PS.fyllI = function (text) {
    var m = /^(.*?)([\w-]+)$/.exec(text);
    if (!m || /\s/.test(m[1].trim()) && m[1].trim().slice(-1) !== '|') { if (m && m[1].trim() !== '' && m[1].trim().slice(-1) !== '|') { return text; } }
    if (!m) { return text; }
    var t = m[2].toLowerCase();
    var traff = PS.kommandon.filter(function (c) { return c.toLowerCase().indexOf(t) === 0; });
    return traff.length ? m[1] + traff[0] : text;
  };
})(typeof window !== 'undefined' ? window : globalThis);
