/* ============================================================
   hjalp.js  –  små hjälpfunktioner för webbsidan
   ============================================================
   LABB.el('div', {class: 'ruta'}, [barn ...])   skapar ett HTML-element
   LABB.svg('circle', {r: 5})                    skapar ett SVG-element
   LABB.minne.las('nyckel', standard)            läser det som sparats i webbläsaren
   LABB.minne.spara('nyckel', varde)             sparar

   All text sätts som ren text (aldrig som HTML), så att inget
   som du skriver in kan råka tolkas som kod.
   ============================================================ */
(function (rot) {
  'use strict';
  var LABB = rot.LABB = rot.LABB || {};

  function fyllPa(element, attribut, barn) {
    var namn;
    for (namn in (attribut || {})) {
      var varde = attribut[namn];
      if (varde === null || varde === undefined || varde === false) { continue; }
      if (namn === 'text') { element.textContent = varde; }
      else if (namn.slice(0, 2) === 'on') { element.addEventListener(namn.slice(2), varde); }
      else if (namn === 'value') { element.value = varde; }
      else if (namn === 'checked') { element.checked = !!varde; }
      else { element.setAttribute(namn, varde === true ? '' : varde); }
    }
    (barn || []).forEach(function (b) {
      if (b === null || b === undefined || b === false) { return; }
      element.appendChild(typeof b === 'string' || typeof b === 'number' ? document.createTextNode(String(b)) : b);
    });
    return element;
  }

  LABB.el = function (tagg, attribut, barn) {
    if (Array.isArray(attribut)) { barn = attribut; attribut = null; }
    return fyllPa(document.createElement(tagg), attribut, barn);
  };

  LABB.svg = function (tagg, attribut, barn) {
    if (Array.isArray(attribut)) { barn = attribut; attribut = null; }
    return fyllPa(document.createElementNS('http://www.w3.org/2000/svg', tagg), attribut, barn);
  };

  LABB.tom = function (element) {
    while (element.firstChild) { element.removeChild(element.firstChild); }
    return element;
  };

  /* Webbläsarens eget lilla minne (localStorage). Det ligger kvar när du stänger sidan,
     men bara i den här webbläsaren på den här datorn. Fungerar det inte (privat läge)
     kör vi vidare utan att spara. */
  var FORSTAVELSE = 'natverkslabbet.';
  LABB.minne = {
    las: function (nyckel, standard) {
      try {
        var text = rot.localStorage.getItem(FORSTAVELSE + nyckel);
        return text === null ? standard : JSON.parse(text);
      } catch (fel) { return standard; }
    },
    spara: function (nyckel, varde) {
      try { rot.localStorage.setItem(FORSTAVELSE + nyckel, JSON.stringify(varde)); } catch (fel) { /* inget minne: strunt samma */ }
    },
    taBort: function (nyckel) {
      try { rot.localStorage.removeItem(FORSTAVELSE + nyckel); } catch (fel) { /* samma här */ }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
