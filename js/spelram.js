/* ============================================================
   spelram.js – den gemensamma toppremsan i alla spel i Spelhallen.

   Varför? Varje spel har sin egen design, men alla får samma tunna mörka
   remsa överst med en tydlig knapp tillbaka till Spelhallen på startsidan.
   Då hittar man alltid hem, och man märker att spelen hör ihop.

   Så används den (i varje spels index.html):
     1. I <head>:  <link rel="stylesheet" href="../css/spelram.css">
     2. Först i <body>:
        <script src="../js/spelram.js" data-spel="A+-provet"></script>

   Skriptet körs direkt där det står (inte "defer"). Då hamnar remsan
   överst innan sidan ritas första gången, och inget hoppar till.

   Remsan visas INTE när spelet ligger inuti en annan sida (iframe),
   till exempel AD-labbet inne i Helpdesk-simulatorn.
   ============================================================ */
(function () {
  // document.currentScript = just den här <script>-taggen. Därifrån läser vi data-spel (spelets namn).
  var tagg = document.currentScript;

  // Ligger vi i en iframe? Då hoppar vi över remsan helt.
  if (window.top !== window) return;

  var spelnamn = (tagg && tagg.dataset.spel) || document.title;

  // Klassen "har-spelram" på <html> slår på CSS-variabeln --spelram-h (remsans höjd).
  // Spelens egna CSS använder den, t.ex. height: calc(100vh - var(--spelram-h, 0px)),
  // så att inget hamnar under remsan. Utan remsa är värdet 0px.
  document.documentElement.classList.add("har-spelram");

  // Bygg remsan. textContent (inte innerHTML) för namnet, så kan inget konstigt smita in.
  var remsa = document.createElement("header");
  remsa.className = "spelram";
  remsa.setAttribute("aria-label", "Tillbaka till Spelhallen");
  // Remsan har bara två saker (Hannes val): knappen tillbaka och spelets namn.
  // Spelen ska kännas som sina egna, så här finns ingen logga från startsidan.
  remsa.innerHTML =
    '<a class="spelram-tillbaka" href="../index.html#spelhallen">' +
      '<span class="spelram-pil" aria-hidden="true">←</span> Spelhallen' +
    "</a>" +
    '<span class="spelram-streck" aria-hidden="true"></span>' +
    '<span class="spelram-namn"></span>';

  remsa.querySelector(".spelram-namn").textContent = spelnamn;

  // Lägg remsan precis där skripttaggen står, alltså först i <body>.
  if (tagg && tagg.parentNode) {
    tagg.parentNode.insertBefore(remsa, tagg);
  } else {
    document.body.insertBefore(remsa, document.body.firstChild);
  }
})();
