/* ============================================================
   rita.js  –  kartan
   ============================================================
   Ritar nätverket som en SVG-bild: enheter, kablar och paketen
   som åker mellan dem.

     var karta = new LABB.Karta(svgElement, {
       valj: function (enhet) { ... },      // någon klickade på en enhet
       paket: function (resa) { ... },      // någon klickade på ett paket
       flyttad: function () { ... }         // en enhet drogs till en ny plats
     });
     karta.rita(nat, valdEnhet);            // allt som står still
     karta.ritaPaket(nat, fas);             // paketen. fas 0 = just skickat, 1 = framme

   Kartan är 1000 x 560 "rutor" stor och skalas efter fönstret.
   Motorn (motor.js) vet inget om kartan: här läser vi bara av
   nätet och ritar det.
   ============================================================ */
(function (rot) {
  'use strict';
  var LABB = rot.LABB = rot.LABB || {};
  var svg = LABB.svg;
  var BREDD = 1000, HOJD = 560;

  /* Ikonerna, ritade med enkla streck. Allt får plats inom 24 rutor från mitten. */
  var IKONER = {
    dator: function () {
      return [svg('rect', { x: -20, y: -18, width: 40, height: 27, rx: 3 }), svg('path', { d: 'M0 9v8 M-9 17h18' })];
    },
    server: function () {
      return [svg('rect', { x: -14, y: -21, width: 28, height: 42, rx: 3 }), svg('path', { d: 'M-14 -7h28 M-14 7h28' }),
              svg('circle', { cx: 7, cy: -14, r: 1.6, class: 'fylld' }), svg('circle', { cx: 7, cy: 0, r: 1.6, class: 'fylld' }), svg('circle', { cx: 7, cy: 14, r: 1.6, class: 'fylld' })];
    },
    skrivare: function () {
      return [svg('rect', { x: -12, y: -20, width: 24, height: 13 }), svg('rect', { x: -21, y: -7, width: 42, height: 17, rx: 3 }),
              svg('rect', { x: -12, y: 4, width: 24, height: 15 }), svg('path', { d: 'M-7 10h14 M-7 14h10' })];
    },
    switch: function () {
      return [svg('rect', { x: -25, y: -11, width: 50, height: 22, rx: 4 }),
              svg('path', { d: 'M-17 -3h5v6h-5z M-8 -3h5v6h-5z M1 -3h5v6h-5z M10 -3h5v6h-5z' })];
    },
    router: function () {
      return [svg('circle', { r: 21 }), svg('path', { d: 'M-13 0h-1 M-14 0l5 -4 M-14 0l5 4 M-14 0h10 M14 0l-5 -4 M14 0l-5 4 M14 0h-10 M0 -14l-4 5 M0 -14l4 5 M0 -14v10 M0 14l-4 -5 M0 14l4 -5 M0 14v-10' })];
    }
  };

  var SORTNAMN = { dator: 'Dator', server: 'Server', skrivare: 'Skrivare', switch: 'Switch', router: 'Router' };

  function Karta(element, val) {
    var self = this;
    this.svg = element;
    this.val = val || {};
    this.visaAdresser = true;
    this.paketElement = {};            // ram-id + kabel-id -> ritat paket
    element.setAttribute('viewBox', '0 0 ' + BREDD + ' ' + HOJD);
    LABB.tom(element);
    this.lagerZon = element.appendChild(svg('g'));
    this.lagerKablar = element.appendChild(svg('g'));
    this.lagerEnheter = element.appendChild(svg('g'));
    this.lagerBlink = element.appendChild(svg('g'));
    this.lagerPaket = element.appendChild(svg('g'));
    this.drar = null;

    // Dra en enhet: tryck ner, flytta, släpp. Ett tryck utan att flytta räknas som ett klick.
    element.addEventListener('pointermove', function (h) {
      var d = self.drar;
      if (!d) { return; }
      var p = self.punkt(h);
      if (!d.flyttad && Math.abs(p.x - d.startX) + Math.abs(p.y - d.startY) < 6) { return; }
      d.flyttad = true;
      d.enhet.x = Math.round(Math.max(40, Math.min(BREDD - 40, p.x - d.dx)));
      d.enhet.y = Math.round(Math.max(40, Math.min(HOJD - 60, p.y - d.dy)));
      self.rita(self.nat, self.vald);
    });
    function slapp() {
      var d = self.drar;
      self.drar = null;
      if (!d) { return; }
      if (d.flyttad) { if (self.val.flyttad) { self.val.flyttad(d.enhet); } }
      else if (self.val.valj) { self.val.valj(d.enhet); }
    }
    element.addEventListener('pointerup', slapp);
    element.addEventListener('pointerleave', function () { if (self.drar && self.drar.flyttad) { slapp(); } else { self.drar = null; } });
  }

  /* Gör om musens läge på skärmen till kartans rutor. */
  Karta.prototype.punkt = function (h) {
    var ruta = this.svg.getBoundingClientRect();
    var skala = Math.min(ruta.width / BREDD, ruta.height / HOJD) || 1;
    var x0 = ruta.left + (ruta.width - BREDD * skala) / 2, y0 = ruta.top + (ruta.height - HOJD * skala) / 2;
    return { x: (h.clientX - x0) / skala, y: (h.clientY - y0) / skala };
  };

  /* ---------------- Det som står still ---------------- */

  Karta.prototype.rita = function (nat, vald) {
    var self = this;
    this.nat = nat;
    this.vald = vald || null;
    LABB.tom(this.lagerZon);
    LABB.tom(this.lagerKablar);
    LABB.tom(this.lagerEnheter);

    // Internet: en streckad ruta runt det som tillhör leverantören.
    var ute = nat.enheter.filter(function (e) { return e.last; });
    if (ute.length) {
      var x1 = Math.min.apply(null, ute.map(function (e) { return e.x; })) - 80, x2 = Math.max.apply(null, ute.map(function (e) { return e.x; })) + 85;
      var y1 = Math.min.apply(null, ute.map(function (e) { return e.y; })) - 70, y2 = Math.max.apply(null, ute.map(function (e) { return e.y; })) + 95;
      this.lagerZon.appendChild(svg('rect', { x: x1, y: y1, width: x2 - x1, height: y2 - y1, rx: 26, class: 'zon' }));
      this.lagerZon.appendChild(svg('text', { x: x1 + 18, y: y1 + 24, class: 'zontext', text: 'Internet (leverantörens nät)' }));
    }

    // Kablar. Grön lampa = länk, mörk lampa = ingen länk.
    nat.kablar.forEach(function (kabel) {
      var a = kabel.a.enhet, b = kabel.b.enhet;
      var uppe = nat.lank(kabel.a.port);
      self.lagerKablar.appendChild(svg('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'kabel' + (uppe ? '' : ' nere') }));
      [[kabel.a, b], [kabel.b, a]].forEach(function (par) {
        var sida = par[0], andra = par[1], e = sida.enhet;
        var langd = Math.max(1, Math.hypot(andra.x - e.x, andra.y - e.y));
        var ux = (andra.x - e.x) / langd, uy = (andra.y - e.y) / langd;
        if (e.portar.length > 1) {              // switch och router: en lampa per port
          self.lagerKablar.appendChild(svg('circle', { cx: e.x + ux * 38, cy: e.y + uy * 38, r: 4, class: 'lampa' + (uppe && e.pa ? ' pa' : '') }));
        }
        if (e.typ === 'router' && !e.last) {    // routerns portar har namn som spelar roll (LAN, WAN). ISP:ns hoppar vi över, de skymmer bara
          self.lagerKablar.appendChild(svg('text', { x: e.x + ux * 62 - uy * 12, y: e.y + uy * 62 + ux * 12 + 4, class: 'portnamn', text: sida.port.namn }));
        }
      });
    });

    nat.enheter.forEach(function (e) {
      var g = svg('g', { class: 'enhet typ-' + e.typ + (e.pa ? '' : ' av') + (e === self.vald ? ' vald' : '') + (e.last ? ' last' : ''),
                         transform: 'translate(' + e.x + ',' + e.y + ')', tabindex: 0, role: 'button' });
      g.appendChild(svg('title', { text: self.beskrivning(e) }));
      g.appendChild(svg('rect', { x: -36, y: -32, width: 72, height: 64, rx: 14, class: 'platta' }));
      var ikon = svg('g', { class: 'ikon' }, IKONER[e.typ]());
      g.appendChild(ikon);
      if (e.granssnitt && e.typ !== 'router') {            // nätverkskortets länklampa
        g.appendChild(svg('circle', { cx: 26, cy: -22, r: 4.5, class: 'lampa' + (e.lank(e.granssnitt[0]) ? ' pa' : '') }));
      }
      g.appendChild(svg('text', { y: 48, class: 'namn', text: e.namn + (e.pa ? '' : ' (avstängd)') }));
      if (self.visaAdresser && e.granssnitt) {
        var rader = e.typ === 'router'
          ? e.granssnitt.filter(function (gr) { return gr.ip; }).map(function (gr) { return gr.namn + ' ' + gr.ip; })
          : [e.granssnitt[0].ip || (e.pa ? 'ingen adress' : '')];
        rader.forEach(function (rad, nr) { g.appendChild(svg('text', { y: 63 + nr * 13, class: 'adress', text: rad })); });
      }
      g.addEventListener('pointerdown', function (h) {
        var p = self.punkt(h);
        self.drar = { enhet: e, startX: p.x, startY: p.y, dx: p.x - e.x, dy: p.y - e.y, flyttad: false };
        h.preventDefault();
      });
      g.addEventListener('keydown', function (h) {
        if (h.key === 'Enter' || h.key === ' ') { h.preventDefault(); if (self.val.valj) { self.val.valj(e); } }
      });
      self.lagerEnheter.appendChild(g);
    });
  };

  /* Texten som visas när muspekaren vilar på en enhet. */
  Karta.prototype.beskrivning = function (e) {
    var rader = [SORTNAMN[e.typ] + ' ' + e.namn + (e.pa ? '' : ' (avstängd)')];
    if (e.last) { rader.push('Tillhör internetleverantören.'); }
    return rader.join('\n');
  };

  /* ---------------- Paketen ---------------- */

  /* Var på kartan en ram befinner sig. fas 0-1. nr = plats i kön om flera åker i samma kabel åt samma håll. */
  function lage(resa, fas, nr) {
    var a = resa.fran.enhet, b = resa.till.enhet;
    var t = 0.1 + 0.8 * fas - nr * 0.085;
    if (t < 0.04) { t = 0.04; }
    if (resa.tappad && t > 0.5) { t = 0.5; }                 // en tappad ram kommer bara halvvägs
    var langd = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
    var nx = -(b.y - a.y) / langd, ny = (b.x - a.x) / langd;  // åt sidan, så att trafik åt olika håll inte krockar
    return { x: a.x + (b.x - a.x) * t + nx * 11, y: a.y + (b.y - a.y) * t + ny * 11 };
  }

  Karta.prototype.ritaPaket = function (nat, fas) {
    var self = this, kvar = {}, koer = {};
    nat.iLuften.forEach(function (resa) {
      var nyckel = resa.ram.id + '/' + resa.kabel.id + '/' + resa.fran.enhet.id;
      var ko = resa.kabel.id + '/' + resa.fran.enhet.id;
      var nr = koer[ko] = (koer[ko] === undefined ? 0 : koer[ko] + 1);
      var g = self.paketElement[nyckel];
      if (!g) {
        var proto = LABB.protokoll(resa.ram);
        g = svg('g', { class: 'paket p-' + proto }, [
          svg('title', { text: LABB.beskriv(resa.ram) + '\n(klicka för att se innehållet)' }),
          svg('rect', { x: -19, y: -9, width: 38, height: 18, rx: 5 }),
          svg('text', { y: 4, text: proto })
        ]);
        g.addEventListener('pointerdown', function (h) { h.stopPropagation(); });
        g.addEventListener('click', function () { if (self.val.paket) { self.val.paket(resa); } });
        self.lagerPaket.appendChild(g);
        self.paketElement[nyckel] = g;
      }
      var p = lage(resa, fas, nr);
      g.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ',' + p.y.toFixed(1) + ')');
      if (resa.tappad && fas > 0.55) { g.setAttribute('class', 'paket tappad'); g.lastChild.textContent = '✕'; }
      kvar[nyckel] = true;
    });
    for (var nyckel in this.paketElement) {
      if (!kvar[nyckel]) {
        this.lagerPaket.removeChild(this.paketElement[nyckel]);
        delete this.paketElement[nyckel];
      }
    }
  };

  /* En ring som blinkar till runt en enhet: rött när något slängs eller går fel, grönt när något tas emot. */
  Karta.prototype.blinka = function (enhet, sort) {
    if (!enhet || this.lagerBlink.childNodes.length > 30) { return; }
    var ring = svg('circle', { cx: enhet.x, cy: enhet.y, r: 40, class: 'blink blink-' + sort });
    var lager = this.lagerBlink;
    lager.appendChild(ring);
    setTimeout(function () { if (ring.parentNode === lager) { lager.removeChild(ring); } }, 700);
  };

  LABB.Karta = Karta;
  LABB.SORTNAMN = SORTNAMN;
})(typeof window !== 'undefined' ? window : globalThis);
