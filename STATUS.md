# STATUS — boekingenTON-v2

Overdrachtspunt tussen sessies. Werk dit bestand bij na elke ronde.

## Stand van zaken (22 december 2026)

- Nieuwe repo, nagemaakt van `boekingenTON` na audit van 22 december 2026.
  Audit-oordeel origineel: 7,5/10 als demo, 3/10 als live boekingssysteem.
- Eén `index.html` (HTML/CSS/JS), geen buildstap, geen backend.
  Boekingen staan alleen in `localStorage` (`devlerk_bookings_v5`),
  met 3 demo-boekingen als startdata.
- Fase 1 na feedback van Ton (22 dec 2026): één product (rij- en vaartocht
  1 uur Nijmegen, vast € 125 per rit, max. 4 passagiers), maatwerk-blok voor
  andere plaats/langer, volwassenen + kinderen met verplichte leeftijden,
  klantview ("Mijn boeking", alleen eigen boeking via nummer + e-mail) en
  adminview gescheiden, annuleren in beheer met verplichte reden,
  afgesproken prijs per boeking in beheer. Preview live op
  https://boekingen-ton-v2.pages.dev (Cloudflare Pages, noindex).
  Eerdere auditfixes (unieke nummers, data-sanering, toegankelijkheid)
  zijn behouden.
- Kalender-ronde (22 dec 2026, aanwijzing Ben): boekbaar do t/m zo
  (dagen zelf ingevuld, Ton bevestigt nog), 12:00–17:00, blokken van
  1/2/3 uur à € 125 per uur. Maandkalender met kleuren in wizard én
  beheer: groen = hele dag vrij, geel = deels bezet met nog uren vrij, rood = volgeboekt, grijs = gesloten (ma–wo).
- Fase 2 (backend/inlog/mails) staat als taak klaar met plan in
  workspace/boekingenTON-v2-preview/fase2-plan.md; wacht op Tons
  antwoorden en Bens keuzes.

## Open vóór echte livegang (niet in deze demo opgelost)

1. **Backend + database** (bijv. Cloudflare Worker + D1): boekingen centraal
   opslaan, capaciteit server-side afdwingen, prijzen server-side berekenen.
   Zonder backend ziet Ton geen boekingen en is capaciteit per bezoeker apart.
2. **Beheer achter inlog** (bijv. Cloudflare Access) en "Mijn boekingen"
   alleen via inlog of boekingsnummer + e-mailadres.
3. **Echte data bevestigen met Ton**: kloppen do t/m zo, 12:00–17:00 en
   blokken van 1–3 uur à € 125/uur (wijkt af van zijn eerdere "alleen
   1 uur online, langer maatwerk"), max. 4 passagiers, opstapplaats en
   contactgegevens voor maatwerk.
4. **Bevestigingsmail** naar klant en melding naar Ton bij nieuwe boeking.
5. **Betaling of aanbetaling** als dat gewenst is, plus annuleringsvoorwaarden
   en privacytekst op de pagina.
6. Demo-boekingen (SEED) verwijderen en `CONFIG` vullen met echte datums.

## Werkwijze

- Code: eerst auditronde (alleen rapport), fixronde pas na expliciete
  goedkeuring van Ben. Eén builder per ronde.
- Commitberichten in het Nederlands. Niet deployen of klant benaderen
  zonder expliciete toestemming.
