// ============================================================
//  kund.js  –  kundsamtalet: personligheter och kundnöjdhet
// ============================================================
//  A+-provet (Core 2, domän 4) frågar också om hur man BETER
//  sig mot användaren: lyssna, undvika facktermer, sätta rimliga
//  förväntningar, inte argumentera, inte skylla på användaren.
//
//  Varje person på kontoret har en personlighet. Under ärendet
//  säger personen något tre gånger, och du väljer hur du svarar:
//
//    oppning – direkt när ärendet börjar
//    mitt    – när du har jobbat en stund
//    avslut  – när felet är löst och användaren frågar vad det var
//
//  Svaren påverkar KUNDNÖJDHETEN (0–100 %). Den räknas separat
//  från metodpoängen, så de 100 poängen för felsökningsstegen
//  fungerar precis som förut.
//
//  I texterna byts {namn} mot personens förnamn, {orsak} mot
//  ärendets förklaring och {omrade} mot ärendets område.
// ============================================================

(function (SIM) {
  'use strict';

  // Tre vanliga svarstyper som återkommer i avslutningen.
  var JARGONG = { text: 'Det var ett konfigurationsfel i {omrade}-stacken, så jag fick remediera det och verifiera end-to-end enligt best practice.', poang: -10,
    kommentar: 'Jargong. Förklara med vardagliga ord, så att användaren förstår vad som hände.' };
  var SKYLLA = { text: 'Det var ditt fel, du hade gjort något du inte skulle.', poang: -15,
    kommentar: 'Skyll aldrig på användaren. Fokusera på lösningen och hur det kan undvikas nästa gång.' };

  SIM.PERSONLIGHETER = {
    stressad: {
      namn: 'Stressad', ikon: '⏱', kort: 'Har bråttom. Vill veta hur lång tid det tar och slippa onödiga frågor.',
      start: 55, oviktigFraga: -4,
      oppning: { val: [
        { text: 'Jag förstår att det är bråttom. Jag börjar direkt och säger till inom några minuter hur det ser ut.', poang: 15, basta: true,
          kommentar: 'Du visar förståelse och sätter en realistisk förväntning (set expectations).', reaktion: 'Okej. Tack.' },
        { text: 'Lugn, det fixar jag på två minuter!', poang: -10,
          kommentar: 'Lova aldrig en tid du inte vet. Spricker löftet blir användaren ännu mer stressad.', reaktion: 'Två minuter? Bra, jag håller dig till det.' },
        { text: 'Alla ärenden tas i tur och ordning. Du får vänta som alla andra.', poang: -15,
          kommentar: 'Avvisande. Även när prioriteringen är rätt ska den förklaras vänligt.', reaktion: 'Allvarligt? Det här är bråttom!' }
      ] },
      mitt: { replik: 'Hur går det? Jag har bara några minuter på mig.', val: [
        { text: 'Jag har en trolig orsak och testar den nu. Jag hör av mig inom fem minuter, eller tidigare om det blir klart.', poang: 10, basta: true,
          kommentar: 'Kort lägesrapport och nästa steg. Precis vad en stressad användare behöver.', reaktion: 'Bra, då vet jag.' },
        { text: 'Det är ganska komplicerat, du skulle inte förstå.', poang: -10,
          kommentar: 'Nedlåtande. Prata aldrig ner till användaren.', reaktion: 'Jaha. Tack för den.' },
        { text: 'Ingen aning ännu.', poang: -5,
          kommentar: 'Ärligt, men ge alltid en plan: vad du gör nu och när du hör av dig.', reaktion: 'Men när VET du?' }
      ] },
      avslut: { replik: 'Okej, det fungerar. Vad var det?', val: [
        { text: 'Kort sagt: {orsak} Det är fixat och nedskrivet i ärendet. Hör av dig om något krånglar igen.', poang: 10, basta: true,
          kommentar: 'Kort, begripligt och med ett erbjudande om fortsatt hjälp.', reaktion: 'Perfekt. Tack!' },
        JARGONG, SKYLLA
      ] }
    },

    pratglad: {
      namn: 'Pratglad', ikon: '💬', kort: 'Pratar gärna och mycket. Uppskattar vänlighet, men samtalet behöver styras.',
      start: 70, oviktigFraga: 0,
      oppning: { val: [
        { text: 'Hej {namn}! Vad tråkigt. Berätta kort vad som händer, så tittar vi på det tillsammans.', poang: 10, basta: true,
          kommentar: 'Vänligt, och du styr samtalet mot problemet.', reaktion: 'Åh, vad snällt! Ja, så här var det...' },
        { text: 'Jaha.', poang: -10,
          kommentar: 'Kort och kallt. Visa att du lyssnar (active listening).', reaktion: '...okej?' },
        { text: 'Vänta lite, jag läser klart ett mejl först.', poang: -5,
          kommentar: 'Ge användaren din fulla uppmärksamhet. Gör inte annat samtidigt (avoid distractions).', reaktion: 'Oj, förlåt att jag stör.' }
      ] },
      mitt: { replik: 'Visste du förresten att min katt heter Tacos? Hon är så rolig, i går kväll hoppade hon upp på...', val: [
        { text: 'Haha, vilket bra namn! Jag ska bara bli klar med datorn först, så får jag höra mer om Tacos sedan.', poang: 10, basta: true,
          kommentar: 'Vänligt, men du styr tillbaka till ärendet.', reaktion: 'Ja just det, förlåt! Jag låter dig jobba.' },
        { text: 'Jag har inte tid med det där.', poang: -10,
          kommentar: 'Du kan styra samtalet utan att vara otrevlig.', reaktion: 'Oj. Förlåt då.' },
        { text: '(Fortsätter jobba utan att svara.)', poang: -5,
          kommentar: 'Att ignorera användaren känns kallt. Ett kort, vänligt svar räcker.', reaktion: '...hallå?' }
      ] },
      avslut: { replik: 'Åh, vad bra! Men vad var det som hände?', val: [
        { text: 'Det var så här: {orsak} Nu är det fixat, och jag har skrivit ner det i ärendet.', poang: 10, basta: true,
          kommentar: 'Begripligt och vänligt.', reaktion: 'Så smart! Tack snälla!' },
        JARGONG, SKYLLA
      ] }
    },

    noggrann: {
      namn: 'Noggrann', ikon: '📋', kort: 'Vill förstå vad som händer och ha det skriftligt. Gillar tydlighet.',
      start: 65, oviktigFraga: 0,
      oppning: { val: [
        { text: 'Tack, dina anteckningar hjälper mig mycket. Jag säger vad jag gör innan jag ändrar något.', poang: 10, basta: true,
          kommentar: 'Du tar vara på det användaren redan gjort och är tydlig med hur du jobbar.', reaktion: 'Bra. Det uppskattar jag.' },
        { text: 'Det behövs inte, jag kör mina egna tester.', poang: -5,
          kommentar: 'Användaren har redan gjort jobb. Ta vara på informationen.', reaktion: 'Jaha. Jag trodde det kunde hjälpa.' },
        { text: 'Har du provat att starta om?', poang: -10,
          kommentar: 'Fråga inte om sådant hon redan har berättat. Lyssna på det användaren säger.', reaktion: 'Det skrev jag ju i mina anteckningar.' }
      ] },
      mitt: { replik: 'Kan du förklara vad du gör nu? Jag vill gärna förstå.', val: [
        { text: 'Jag kontrollerar en inställning som jag tror är orsaken. Om jag har rätt ändrar jag den, och du får en sammanfattning efteråt.', poang: 10, basta: true,
          kommentar: 'En förklaring på hennes nivå bygger förtroende.', reaktion: 'Tack, då antecknar jag det.' },
        { text: 'Det är för tekniskt att förklara.', poang: -10,
          kommentar: 'Ta dig tid att förklara utan facktermer.', reaktion: 'Jag är faktiskt ganska bra på att förstå saker.' },
        { text: 'En sekund.', poang: -5,
          kommentar: 'Hon bad om en förklaring. Ge henne en kort.', reaktion: '...' }
      ] },
      avslut: { replik: 'Vad var det som var fel? Jag vill skriva upp det.', val: [
        { text: 'Så här: {orsak} Jag skriver samma sak i ärendet, plus vad du kan tänka på framöver.', poang: 15, basta: true,
          kommentar: 'Precis vad en noggrann användare vill ha: förklaring och dokumentation.', reaktion: 'Utmärkt. Tack för att du förklarade.' },
        JARGONG,
        { text: 'Det fungerar nu, det är det viktiga.', poang: -10,
          kommentar: 'Avfärdande. Hon bad uttryckligen om att förstå.', reaktion: 'Jaha. Okej.' }
      ] }
    },

    besserwisser: {
      namn: 'Besserwisser', ikon: '🤓', kort: 'Tror att han redan vet svaret. Vill bli tagen på allvar.',
      start: 60, oviktigFraga: -2,
      oppning: { val: [
        { text: 'Bra att du redan har provat saker, det sparar tid. Jag kontrollerar några saker till så hittar vi orsaken.', poang: 10, basta: true,
          kommentar: 'Du tar honom på allvar men låter bevisen styra.', reaktion: 'Okej, kör.' },
        { text: 'Du har fel, det är inte det.', poang: -15,
          kommentar: 'Argumentera inte med användaren (don\'t argue). Visa i stället med bevis.', reaktion: 'Hur kan du veta det? Du har ju inte ens tittat!' },
        { text: 'Okej, då gör jag som du säger.', poang: -5,
          kommentar: 'Att följa användarens gissning utan att undersöka gör att du missar den riktiga orsaken.', reaktion: 'Äntligen någon som lyssnar.' }
      ] },
      mitt: { replik: 'Jag sa ju vad det var. Har du kollat det jag sa?', val: [
        { text: 'Ja, och det verkar inte vara det. Jag visar dig vad jag hittade.', poang: 10, basta: true,
          kommentar: 'Saklig och öppen. Bevisen talar för sig själva.', reaktion: 'Hm. Okej, visa.' },
        { text: 'Jag är teknikern här, inte du.', poang: -10,
          kommentar: 'Nedlåtande. Professionalitet betyder att man håller sig saklig.', reaktion: 'Wow. Trevligt.' },
        { text: 'Nej.', poang: -5,
          kommentar: 'För kort. Förklara varför du letar någon annanstans.', reaktion: 'Varför inte?' }
      ] },
      avslut: { replik: 'Så vad var det då?', val: [
        { text: 'Det var inte det vi trodde först. {orsak} Nu vet vi båda till nästa gång.', poang: 10, basta: true,
          kommentar: 'Du förklarar utan att göra det till en tävling.', reaktion: 'Okej, det visste jag faktiskt inte. Tack.' },
        { text: 'Ser du, jag hade rätt och du hade fel.', poang: -10,
          kommentar: 'Att vinna diskussionen är inte målet. Låt användaren behålla ansiktet.', reaktion: 'Ja ja.' },
        JARGONG
      ] }
    },

    vanlig: {
      namn: 'Venlig (dansk)', ikon: '🇩🇰', kort: 'Vänlig och tålmodig. Pratar danska.',
      start: 75, oviktigFraga: 0,
      oppning: { val: [
        { text: 'Hej {namn}! Jag pratar svenska. Säg till om något blir otydligt, så tar vi det långsamt eller på engelska.', poang: 10, basta: true,
          kommentar: 'Kulturell lyhördhet (cultural sensitivity): se till att ni förstår varandra.', reaktion: 'Det er fint. Tak!', sv: 'Det är bra. Tack!' },
        { text: 'Kan du skriva på svenska i stället? Jag förstår inte danska.', poang: -10,
          kommentar: 'Användaren ska inte behöva anpassa sig. Möt henne halvvägs.', reaktion: 'Øh... jeg prøver.', sv: 'Öh... jag försöker.' },
        { text: 'Okej.', poang: -5,
          kommentar: 'Lite för kort. En vänlig hälsning kostar inget.', reaktion: 'Okay.' }
      ] },
      mitt: { replik: 'Undskyld, jeg forstod ikke helt, hvad du sagde før. Hvad gør du nu?', sv: 'Förlåt, jag förstod inte riktigt vad du sa förut. Vad gör du nu?', val: [
        { text: 'Ingen fara! Jag kontrollerar inställningarna på din dator. Det tar några minuter.', poang: 10, basta: true,
          kommentar: 'Enkla ord och lugn ton.', reaktion: 'Godt. Tak.', sv: 'Bra. Tack.' },
        { text: 'Jag sa ju det förut.', poang: -10,
          kommentar: 'Otåligt. Upprepa gärna, med enklare ord.', reaktion: 'Undskyld...', sv: 'Förlåt...' },
        { text: 'Det är tekniskt.', poang: -5,
          kommentar: 'Förklara kort, på hennes nivå.', reaktion: 'Nå.' }
      ] },
      avslut: { replik: 'Tusind tak! Hvad var det?', sv: 'Tack så mycket! Vad var det?', val: [
        { text: 'Kort sagt: {orsak} Nu fungerar det.', poang: 10, basta: true,
          kommentar: 'Tydligt och vänligt.', reaktion: 'Nå sådan! Tak for hjælpen.', sv: 'Jaså! Tack för hjälpen.' },
        JARGONG, SKYLLA
      ] }
    },

    irriterad: {
      namn: 'Irriterad (dansk)', ikon: '😤', kort: 'Irriterad och otålig. Pratar danska. Lätt att göra argare.',
      start: 40, oviktigFraga: -4,
      oppning: { val: [
        { text: 'Jag förstår att det är frustrerande när det händer igen. Jag tittar på det nu och ser till att vi hittar orsaken den här gången.', poang: 15, basta: true,
          kommentar: 'Du bekräftar känslan utan att ta den personligt, och flyttar fokus till lösningen.', reaktion: 'Ja, det håber jeg sandelig.', sv: 'Ja, det hoppas jag verkligen.' },
        { text: 'Det är säkert inget fel på skrivaren, det är nog du som gör något fel.', poang: -15,
          kommentar: 'Skyll aldrig på användaren, och särskilt inte när hen redan är arg.', reaktion: 'Undskyld?! Jeg har arbejdet med computere i tyve år!', sv: 'Ursäkta?! Jag har jobbat med datorer i tjugo år!' },
        { text: 'Du behöver inte vara sur på mig.', poang: -10,
          kommentar: 'Ta inte ilskan personligt och svara inte i samma ton. Håll dig lugn och saklig.', reaktion: 'Jeg er ikke sur. Jeg er træt af det her.', sv: 'Jag är inte sur. Jag är trött på det här.' }
      ] },
      mitt: { replik: 'Hvor lang tid tager det her? Jeg har andet at lave.', sv: 'Hur lång tid tar det här? Jag har annat att göra.', val: [
        { text: 'Jag är nästan klar. Ge mig fem minuter, så säger jag till när du kan testa.', poang: 10, basta: true,
          kommentar: 'En tydlig tid och ett nästa steg lugnar.', reaktion: 'Fem minutter. Okay.', sv: 'Fem minuter. Okej.' },
        { text: 'Det tar den tid det tar.', poang: -10,
          kommentar: 'Provocerande. Ge en uppskattning i stället.', reaktion: 'Fantastisk service...', sv: 'Fantastisk service...' },
        { text: 'Jag vet inte.', poang: -5,
          kommentar: 'Ge alltid en plan, även när du inte vet exakt.', reaktion: 'Nej, selvfølgelig ikke.', sv: 'Nej, självklart inte.' }
      ] },
      avslut: { replik: 'Nå. Hvad var det så?', sv: 'Nåå. Vad var det då?', val: [
        { text: 'Så här: {orsak} Jag har sett till att det inte ska hända igen.', poang: 15, basta: true,
          kommentar: 'Saklig förklaring och ett löfte om förebyggande. Det vänder en arg användare.', reaktion: 'Okay. Det var faktisk hurtigt. Tak.', sv: 'Okej. Det gick faktiskt fort. Tack.' },
        { text: 'Det var alltså inte skrivaren som var trasig, som du sa.', poang: -10,
          kommentar: 'Att få rätt är inte målet. Låt användaren behålla ansiktet.', reaktion: 'Hmpf.' },
        JARGONG
      ] }
    },

    rak: {
      namn: 'Rak och praktisk', ikon: '📦', kort: 'Vill ha korta besked utan krångel.',
      start: 65, oviktigFraga: -2,
      oppning: { val: [
        { text: 'Okej. Jag kollar det nu.', poang: 10, basta: true,
          kommentar: 'Kort och tydligt, precis som han själv. Anpassa dig efter personen.', reaktion: 'Bra.' },
        { text: 'Oj, vad tråkigt att höra! Jag förstår verkligen hur jobbigt det måste vara, och jag vill att du ska veta att vi på IT alltid...', poang: -5,
          kommentar: 'För mycket. Omar vill ha korta besked.', reaktion: 'Ja ja. Kan du kolla?' },
        { text: 'Skicka ett mejl till supporten, så tar vi det sedan.', poang: -10,
          kommentar: 'Avvisande. Han har redan kontaktat er.', reaktion: 'Jag pratar ju med supporten nu.' }
      ] },
      mitt: { replik: 'Läget?', val: [
        { text: 'Hittat orsaken. Fem minuter till.', poang: 10, basta: true, kommentar: 'Kort lägesrapport med tid.', reaktion: 'Okej.' },
        { text: 'Jo, alltså, det är så att protokollstacken och behörighetsmodellen samverkar på ett sätt som...', poang: -5,
          kommentar: 'Jargong och för långt.', reaktion: 'Säg bara när det är klart.' },
        { text: 'Vet inte.', poang: -5, kommentar: 'Ge åtminstone en plan.', reaktion: 'Hm.' }
      ] },
      avslut: { replik: 'Klart?', val: [
        { text: 'Klart. Kort: {orsak} Hör av dig om det krånglar.', poang: 10, basta: true, kommentar: 'Kort och begripligt.', reaktion: 'Tack.' },
        JARGONG, SKYLLA
      ] }
    },

    orolig: {
      namn: 'Orolig', ikon: '😟', kort: 'Rädd att hon har gjort fel eller förstört något. Behöver lugnas.',
      start: 55, oviktigFraga: 0,
      oppning: { val: [
        { text: 'Det låter inte som att du har förstört något. Sådant här går nästan alltid att lösa, och jag är här nu.', poang: 15, basta: true,
          kommentar: 'Lugna först, undersök sedan. En orolig användare berättar mer när hen känner sig trygg.', reaktion: 'Puh. Tack.' },
        { text: 'Det beror på vad du har gjort.', poang: -10,
          kommentar: 'Gör henne mer orolig. Lugna först.', reaktion: 'Åh nej...' },
        { text: 'Vi får se.', poang: -5, kommentar: 'Lite kallt för någon som är orolig.', reaktion: '...okej.' }
      ] },
      mitt: { replik: 'Kommer mina filer att försvinna?', val: [
        { text: 'Jag gör inget som kan radera dina filer utan att fråga dig först.', poang: 10, basta: true,
          kommentar: 'Ärligt, lugnande, och ett löfte du kan hålla.', reaktion: 'Tack. Då känns det bättre.' },
        { text: 'Kanske, det får vi se.', poang: -15, kommentar: 'Skrämmande och onödigt.', reaktion: 'Va?!' },
        { text: 'Det vet jag inte.', poang: -5, kommentar: 'Säg vad du KAN lova.', reaktion: 'Åh...' }
      ] },
      avslut: { replik: 'Så jag hade inte gjort något fel?', val: [
        { text: 'Nej, inte alls. {orsak} Du gjorde helt rätt som hörde av dig direkt.', poang: 15, basta: true,
          kommentar: 'Lugnande, begripligt och uppmuntrande.', reaktion: 'Vad skönt att höra. Tack!' },
        JARGONG,
        { text: 'Lite kanske, men nu är det fixat.', poang: -10, kommentar: 'Onödigt, och oftast inte ens sant.', reaktion: 'Oj... förlåt.' }
      ] }
    },

    nyfiken: {
      namn: 'Nyfiken', ikon: '🤔', kort: 'Praktikant som vill lära sig. Gillar när man förklarar.',
      start: 70, oviktigFraga: 0,
      oppning: { val: [
        { text: 'Kul att du frågar! Jag kollar nu och förklarar vad jag gör medan jag jobbar.', poang: 10, basta: true,
          kommentar: 'Nyfikna användare blir bättre användare. Ta chansen att lära ut.', reaktion: 'Yes!' },
        { text: 'Det behöver du inte förstå.', poang: -5, kommentar: 'Missad chans att lära ut.', reaktion: 'Okej...' },
        { text: 'Vänta.', poang: -5, kommentar: 'Lite kort.', reaktion: 'Okej.' }
      ] },
      mitt: { replik: 'Vad gör du nu? Hur vet du var du ska leta?', val: [
        { text: 'Jag följer felsökningsmetoden: först frågar jag, sedan gissar jag en orsak, och sedan testar jag den innan jag ändrar något.', poang: 10, basta: true,
          kommentar: 'Du lär ut metoden. Viktor blir en bättre användare.', reaktion: 'Smart! Så man gissar inte bara.' },
        { text: 'Erfarenhet.', poang: -5, kommentar: 'Säger inget. Förklara gärna kort.', reaktion: 'Aha.' },
        { text: 'Stör inte nu.', poang: -10, kommentar: 'Otrevligt mot en som vill lära sig.', reaktion: 'Förlåt.' }
      ] },
      avslut: { replik: 'Coolt! Vad var det?', val: [
        { text: 'Så här: {orsak} Bra att veta om det händer dig någon gång.', poang: 10, basta: true, kommentar: 'Förklaring och ett tips.', reaktion: 'Det ska jag komma ihåg!' },
        { text: 'Spelar ingen roll, det funkar nu.', poang: -5, kommentar: 'Han ville lära sig.', reaktion: 'Okej...' },
        JARGONG
      ] }
    }
  };

  // ----------------------------------------------------------
  //  Hjälpare
  // ----------------------------------------------------------
  function fyllI(text, spel) {
    var person = SIM.personForArende(spel.arende) || { namn: '' };
    var orsak = (spel.arende.genomgang && spel.arende.genomgang.orsak) || '';
    return String(text).replace(/\{namn\}/g, person.namn.split(' ')[0])
      .replace(/\{orsak\}/g, orsak).replace(/\{omrade\}/g, (spel.arende.omrade || '').toLowerCase());
  }
  SIM.fyllKundtext = fyllI;

  // Körs i slutet av new SIM.Spel(...) (se spel.js).
  SIM.initKund = function (spel) {
    var person = SIM.personForArende(spel.arende);
    var id = (person && person.personlighet) || 'vanlig';
    spel.kund = {
      id: id, pers: SIM.PERSONLIGHETER[id], nojdhet: SIM.PERSONLIGHETER[id].start,
      svar: {}, // vilken dialog som besvarats, och med vilket val
      handelser: [] // { text, poang } – det som påverkat nöjdheten
    };
  };

  function andra(spel, poang, text) {
    if (!spel.kund || !poang) return;
    spel.kund.nojdhet = Math.max(0, Math.min(100, spel.kund.nojdhet + poang));
    spel.kund.handelser.push({ text: text, poang: poang });
  }
  SIM.andraNojdhet = andra;

  var P = SIM.Spel.prototype;

  // Vilken dialog ska visas just nu? (null = ingen)
  P.kundDialogNu = function () {
    if (!this.kund || this.arende.fri || this.stangd) return null;
    var s = this.kund.svar;
    if (s.oppning === undefined) return 'oppning';
    if (s.mitt === undefined && !this.verifierad) {
      var gjort = this.logg.filter(function (r) { return /^(kommando|titta|verktyg|surf|atgard)$/.test(r.typ); }).length;
      if (gjort >= 5) return 'mitt';
    }
    if (s.avslut === undefined && (this.verifierad || (this.arende.eskaleraRatt && this.eskalerad))) return 'avslut';
    return null;
  };

  // Spelaren väljer ett svar. Ger tillbaka vad användaren säger.
  P.svaraKund = function (steg, i) {
    var d = this.kund && this.kund.pers[steg];
    if (!d || this.kund.svar[steg] !== undefined) return null;
    var val = d.val[i];
    if (!val) return null;
    this.kund.svar[steg] = i;
    andra(this, val.poang, (val.basta ? '✓ ' : '✗ ') + val.kommentar);
    this.logga('kund', 'Svarade användaren: "' + fyllI(val.text, this) + '"');
    return { text: fyllI(val.text, this), reaktion: val.reaktion ? fyllI(val.reaktion, this) : '', sv: val.sv || '', basta: !!val.basta };
  };

  // Frågor som inte behövs gör stressade och irriterade personer otåliga.
  var gammalFraga = P.fraga;
  P.fraga = function (id) {
    var forsta = !this.stallda[id];
    var f = gammalFraga.call(this, id);
    if (f && forsta && this.kund && !f.viktig && f.typ !== 'atgard' && this.kund.pers.oviktigFraga) {
      andra(this, this.kund.pers.oviktigFraga, '✗ Frågan "' + f.fraga + '" behövdes inte, och ' + this.kund.pers.namn.toLowerCase() + 'a användare tappar tålamodet av onödiga frågor.');
    }
    return f;
  };

  // Att be användaren testa när felet är kvar sliter på tålamodet.
  var gammalTesta = P.testa;
  P.testa = function () {
    var r = gammalTesta.call(this);
    if (!r.lost) andra(this, -5, '✗ Du bad användaren testa fast felet var kvar.');
    return r;
  };

  // Sammanfattning till genomgången.
  P.kundResultat = function () {
    if (!this.kund) return null;
    var k = this.kund; var self = this;
    ['oppning', 'avslut'].forEach(function (steg) {
      var borde = steg === 'oppning' || self.verifierad || self.eskalerad;
      if (borde && k.svar[steg] === undefined && !k['sakn' + steg]) {
        k['sakn' + steg] = true;
        andra(self, -10, steg === 'oppning' ? '✗ Du svarade aldrig användaren i början av samtalet.' : '✗ Du förklarade aldrig för användaren vad som hade varit fel.');
      }
    });
    return { id: k.id, namn: k.pers.namn, ikon: k.pers.ikon, nojdhet: k.nojdhet, handelser: k.handelser.slice() };
  };

  // En nöjdhet blir en liten gubbe.
  SIM.nojdIkon = function (n) { return n >= 85 ? '😄' : n >= 65 ? '🙂' : n >= 45 ? '😐' : n >= 25 ? '🙁' : '😠'; };
})(window.SIM);
