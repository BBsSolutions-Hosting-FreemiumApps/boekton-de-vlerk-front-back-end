# CHANGELOG — boekingenTON-v2

## 22 december 2026 — Nieuwe repo na audit van boekingenTON

Nagemaakt van `boekingenTON` (één `index.html`, 592 regels) met de
auditpunten van 22 december 2026 verwerkt:

- Zoekveld in Mijn boekingen filtert nu live, met focusbehoud tijdens typen.
- Annuleren en verwijderen vragen eerst om bevestiging.
- Capaciteit wordt bij bevestigen opnieuw gecontroleerd; negatieve
  beschikbaarheid kan niet meer worden getoond of geboekt.
- Bezetting is overlap-aware: een vaart blokkeert de volle vaartijd,
  dus Luxe Vaart (120 min) om 14:30 telt ook mee om 16:00.
  Eindtijd staat nu bij tijdslot en samenvatting.
- Actiekorting is vast (CONFIG) in plaats van een toggle voor de klant.
- Boekingsnummers worden gecontroleerd op uniciteit.
- Opgeslagen boekingen worden gevalideerd/gesaneerd bij het laden;
  kapotte of oude data laat de pagina niet meer crashen.
- Datums zijn generiek (maand + jaartal), verleden datums worden verborgen,
  en zonder boekbare datums staat er een nette melding.
- Toegankelijkheid: één h1, labels gekoppeld aan velden, `aria-pressed`
  op keuzeknoppen, `aria-current` op stappen en menu, zichtbare
  focus-stijl, beter kleurcontrast, grotere tikvlakken, stappenbalk
  loopt op mobiel niet meer over.
- Formulier: autocomplete-attributen, telefoonvalidatie, foutmelding
  met `role="alert"` en specifieke melding per probleem.
- Demo-waarschuwingen in Mijn boekingen en Beheer; omzet heet nu
  "waarde actief" omdat er geen betalingen binnenkomen.
- Alle instelbare data staat in één `CONFIG`-blok met waarschuwing dat
  het demo-data is; favicon, theme-color en Open Graph toegevoegd.
- Tekstfix: "De complete amfibie-ervaring"; extra-prijs leest nu
  "p.p." of "per boeking".
- README.md, STATUS.md en CHANGELOG.md toegevoegd.

Niet opgelost in deze demo (bewust, zie STATUS.md): backend/database,
inlog voor Beheer, bevestigingsmail, betaling en echte De Vlerk-data.

## 22 december 2026 — Fase 1: frontend op maat na feedback van Ton

- Eén product: rij- en vaartocht van 1 uur in Nijmegen, vaste prijs
  € 125 per rit ongeacht het aantal passagiers (max. 4 in totaal).
  De 3 demo-tochten, prijs per persoon, extra's en kortingactie zijn weg.
- Maatwerk-blok: andere plaats of langer varen via mail/telefoon
  (contactgegevens nog invullen in CONFIG).
- Groep-stap: volwassenen + kinderen, per kind verplichte leeftijd,
  totaal maximaal 4 passagiers.
- Klantview en adminview gescheiden: "Mijn boeking" toont alleen de
  eigen boeking na invoer van boekingsnummer + e-mailadres; de lijst
  met alle boekingen staat alleen nog in Beheer (demo, nog zonder inlog).
- Beheer: annuleren vraagt verplicht om een reden (in de live versie
  gaat die automatisch per mail naar de klant) en per boeking kan een
  afgesproken prijs met reden worden ingesteld.
- Tijdslot is bezet zodra er één actieve boeking overlapt (rit + buffer).
- Preview: https://boekingen-ton-v2.pages.dev (Cloudflare Pages, noindex).

Nog te doen in fase 2/3: backend + database, beheer achter inlog,
automatische mails, zelf vragen beheren, Google Agenda-koppeling,
echte datums/tijden en contactgegevens van Ton.

## 22 december 2026 — Kalender met kleuren, blokken van 3–5 uur

- Op aanwijzing van Ben: boekbaar op 4 dagen per week (zelf ingevuld:
  donderdag t/m zondag), tussen 12:00 en 17:00, in blokken van 3, 4 of
  5 uur à € 125 per uur. Dit vervangt het ene uur uit fase 1; Ton moet
  dagen en blokken nog bevestigen.
- Maandkalender in de wizard én in Beheer met kleuren per dag:
  groen = blok past nog ("x uur vrij"), geel = deels bezet met te
  weinig uren over ("nog x uur vrij"), rood = volgeboekt,
  grijs = gesloten (ma–wo). Met legenda en maandnavigatie.
- Starttijden per uur binnen 12:00–17:00, overlapcheck op blokniveau.
- Demo-boekingen aangepast: za 6 feb vol (5 uur), zo 7 feb deels
  (3 uur bezet, 2 uur vrij), za 13 feb afgesproken prijs € 300.
- Nog steeds demo met localStorage; fase 2 (backend/inlog/mails)
  staat als taak klaar met plan.

## 22 december 2026 — Blokken van 1, 2 en 3 uur

- Op aanwijzing van Ben: ook 1 en 2 uur boekbaar; 4 en 5 uur worden
  niet getoond. Boekbare blokken zijn nu 1, 2 en 3 uur à € 125/uur
  (€ 125 / € 250 / € 375).
- Kalenderkleuren aangepast: groen = hele dag vrij (5 uur),
  geel = deels bezet met nog uren vrij (klikbaar), rood = vol,
  grijs = gesloten.

## 22 december 2026 — API-koppeling testagenda (fase 2/3a)

- `_worker.js` toegevoegd: `GET /api/availability` leest vrij/bezet uit
  de Google Agenda "devlerk reserveren test" van Ben via het geheime
  iCal-adres in de Cloudflare-omgevingsvariabele `SECRET_ICAL_URL`
  (encrypted, nooit in code/repo/chat) en geeft alleen bezette
  tijdvakken terug, geen titels of namen.
- Frontend haalt de beschikbaarheid op en rekent agenda-bezet mee in
  kalenderkleuren en starttijden; zonder koppeling valt hij terug op
  demo-beschikbaarheid met een melding op de pagina.
- Testevents in Bens testagenda: 6 feb 2027 vol, 7 feb en 13 feb deels.

## 22 december 2026 — fase 2a + fase 3-schrijven (testagenda)

- D1-database `boekingen-ton-v2` aangemaakt en als binding `DB`
  gekoppeld aan het Pages-project (production + preview).
- Worker-API: `POST /api/bookings` (server-validatie, overlapcheck
  tegen database én agenda), `POST /api/bookings/lookup` en
  `POST /api/bookings/cancel` (alleen eigen boeking, ref + e-mail).
  `/api/availability` geeft nu agenda-bezet plus database-boekingen.
- Agenda-schrijven via Google service-account zodra
  `GOOGLE_SA_EMAIL`, `GOOGLE_SA_PRIVATE_KEY` en `GOOGLE_CALENDAR_ID`
  als secrets zijn ingesteld: boeking maakt event, annulering
  verwijdert het. Zonder die secrets wordt de boeking wel in de
  database opgeslagen (agendaStatus "niet-gekoppeld").
- Frontend boekt, zoekt en annuleert via de API; demo-boekingen
  blijven lokaal voor de beheer-demo (fase 2b: login + echte lijst).

## 22 december 2026 — blok van 3 uur eruit

- Op Bens verzoek alleen nog blokken van 1 en 2 uur boekbaar
  (€ 125 / € 250), in frontend én server-validatie. Bestaande
  langere demo-/agenda-events blijven gewoon bezet tonen.

## 23 december 2026 — Boekingsnummer, Maps-link, 14 februari

- Boekingsnummers bevatten nu datum en starttijd, bijv. `2027-feb-21-15`
  voor 21 februari 2027 om 15:00 (frontend en Worker). Alleen als
  hetzelfde uur na annuleren opnieuw wordt geboekt komt er `-2`, `-3`,
  enz. achter. Opzoeken via "Mijn boeking" is hoofdletterongevoelig;
  bestaande nummers (zoals de testboeking) blijven werken.
- In de samenvatting van stap 3 van het boekingsformulier is het adres
  Spiegelwaal, Turennesingel, Nijmegen nu een Google Maps-link.
- 14 februari 2027: alleen 12:00–13:00 is nog boekbaar; 13:00–17:00 is
  geblokkeerd in kalender, starttijden, beschikbaarheids-API en
  server-validatie (`blockedSlots` in beide CONFIG-blokken).
- De zin "Contactgegevens voor maatwerk worden hier toegevoegd zodra
  Ton ze bevestigt." is verwijderd; het maatwerkblok zelf blijft staan.
- Footer: testversie-tekst verwijderd; klein "Gemaakt door BBsS.pro" toegevoegd (link naar https://bbss.pro).
- Splitsing frontend/backend (23 dec 2026): frontend-de-vlerk.bbss.pro
  (alleen Boeken + Mijn boeking) en backend-de-vlerk.bbss.pro (alleen
  beheer-demo) staan in aparte repo's; deze Worker blijft de API
  (database + agenda) en staat CORS toe voor beide subdomeinen.
