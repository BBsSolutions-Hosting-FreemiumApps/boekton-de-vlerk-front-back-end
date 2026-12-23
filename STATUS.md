# STATUS — boekingenTON-v2 / De Vlerk

Overdrachtspunt tussen sessies. Werk dit bestand bij na elke ronde.

## Stand van zaken (23 december 2026)

- Repo: `BBsSolutions-Hosting-FreemiumApps/boekton-de-vlerk-front-back-end`
  (voorheen boekingenTON-v2). Live testversie: https://devlerk02.bbss.pro
  (ook https://boekingen-ton-v2.pages.dev), Cloudflare Pages, noindex.
- Product: rij- en vaartocht Nijmegen, do t/m zo 12:00–17:00, blokken
  van 1 of 2 uur à € 125 per uur, max. 4 passagiers, vertrek
  Spiegelwaal, Turennesingel, Nijmegen. Dagen/blokken/vertrek moet Ton
  nog bevestigen (wijkt af van zijn eerdere "alleen 1 uur online").
- Fase 1 klaar: wizard in 3 stappen, maandkalender met kleuren
  (groen = hele dag vrij, geel = nog uren vrij, rood = vol,
  grijs = gesloten ma–wo), "Mijn boeking" toont alleen de eigen
  boeking (nummer + e-mail), beheer-demo gescheiden.
- Fase 2a klaar: `_worker.js` met D1-database, server-validatie en
  overlapcheck tegen database én agenda; boeken/opzoeken/annuleren
  via de API. Testboeking VLK-R5C7WJ (vr 12 feb 2027 12:00) staat nog
  actief; opruimen is nog open.
- Fase 3-lezen bewezen op Bens testagenda "devlerk reserveren test"
  (iCal-secret in Cloudflare). Fase 3-schrijven is ingebouwd maar
  wacht op Bens Google service-account-secrets in Cloudflare
  (`GOOGLE_SA_EMAIL`, `GOOGLE_SA_PRIVATE_KEY`, `GOOGLE_CALENDAR_ID`,
  nooit in chat/repo); niet bevestigd dat ze erin staan.
- Ronde 23 dec 2026 (op aanwijzing van Ben): boekingsnummers met datum en starttijd
  (bijv. `2027-feb-21-15`, `-2` alleen bij herboeking na annuleren),
  Google Maps-link op het adres in stap 3, 14 feb 2027 alleen
  12:00–13:00 boekbaar (`blockedSlots` in frontend én Worker), de
  zin over contactgegevens voor maatwerk verwijderd, en in de footer
  de testversie-tekst vervangen door klein "Gemaakt door BBsS.pro".

## Open vóór echte livegang

1. **Beheer achter inlog** (fase 2b, bijv. Cloudflare Access) met de
   echte boekingenlijst; nu is Beheer nog een demo zonder inlog met
   lokale demo-boekingen.
2. **Automatische mails** (fase 2c): bevestiging naar klant, melding
   naar Ton, annulering met verplichte reden.
3. **Vragen/instellingen zelf beheren** (fase 2d) als Ton dat wil.
4. **Echte data bevestigen met Ton**: dagen/tijden, blokken 1–2 uur,
   max. 4 incl. kinderen/minimumleeftijd, vertrekpunt Spiegelwaal,
   contactgegevens voor maatwerk, betalen/annuleren. Conceptbericht
   aan Ton staat klaar, niet verstuurd.
5. **Betaling of aanbetaling** als gewenst, plus
   annuleringsvoorwaarden en privacytekst.
6. Demo-boekingen (SEED) verwijderen vóór echte livegang.

## Werkwijze

- Code: eerst auditronde (alleen rapport), fixronde pas na expliciete
  goedkeuring van Ben. Eén builder per ronde.
- Commitberichten in het Nederlands. Niet pushen, deployen of klant
  benaderen zonder expliciete toestemming.
