// boekingenTON-v2 — fase 2a + fase 3-schrijven (22 dec 2026)
// - GET  /api/availability : vrij/bezet uit Google Agenda (iCal-secret)
//   plus actieve boekingen uit D1. Alleen tijdvakken, nooit namen.
// - POST /api/bookings     : boeking aanmaken in D1, daarna event in
//   Google Agenda via service-account (als dat is ingesteld).
// - POST /api/bookings/lookup : eigen boeking opzoeken (ref + e-mail).
// - POST /api/bookings/cancel : eigen boeking annuleren (ref + e-mail),
//   event wordt uit de agenda verwijderd.
// Secrets alleen als Cloudflare-omgevingsvariabelen (encrypted):
// SECRET_ICAL_URL, GOOGLE_SA_EMAIL, GOOGLE_SA_PRIVATE_KEY,
// GOOGLE_CALENDAR_ID. Nooit in code, repo of chat.

const CONFIG = {
  openDays: [4, 5, 6, 0], // do, vr, za, zo (getUTCDay)
  dayStart: 12,
  dayEnd: 17,
  durations: [1, 2],
  pricePerHourCents: 12500,
  maxPassengers: 4,
  timezone: "Europe/Amsterdam",
  // Op aanwijzing van Ben (23 dec 2026): 14 feb 2027 alleen 12:00-13:00 vrij.
  blockedSlots: [{ date: "2027-02-14", from: 13, to: 17 }],
};

function unfold(ics) {
  return ics.replace(/\r\n[ \t]/g, "").replace(/\n[ \t]/g, "");
}

function parseIcsDate(value, params) {
  const m = String(value).trim().match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/);
  if (!m) return null;
  const [, y, mo, d, h = "00", mi = "00", s = "00", z] = m;
  if (z) return new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s));
  const tz = (params && params.TZID) || CONFIG.timezone;
  let guess = Date.UTC(+y, +mo - 1, +d, +h, +mi, +s);
  for (let i = 0; i < 2; i++) {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
    }).formatToParts(new Date(guess));
    const get = (t) => +parts.find((p) => p.type === t).value;
    const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") % 24, get("minute"), get("second"));
    guess += Date.UTC(+y, +mo - 1, +d, +h, +mi, +s) - asUtc;
  }
  return new Date(guess);
}

export function parseBusy(ics) {
  const busy = [];
  const events = unfold(ics).split("BEGIN:VEVENT").slice(1);
  for (const ev of events) {
    const body = ev.split("END:VEVENT")[0];
    if (/^STATUS:CANCELLED/m.test(body)) continue;
    let start = null, end = null;
    for (const line of body.split(/\r?\n/)) {
      const idx = line.indexOf(":");
      if (idx === -1) continue;
      const left = line.slice(0, idx), value = line.slice(idx + 1);
      const [name, ...rest] = left.split(";");
      const params = {};
      for (const r of rest) {
        const [k, v] = r.split("=");
        if (k) params[k] = v;
      }
      if (name === "DTSTART") start = parseIcsDate(value, params);
      if (name === "DTEND") end = parseIcsDate(value, params);
    }
    if (start && end && end > start) {
      busy.push({ start: start.toISOString(), end: end.toISOString() });
    }
  }
  return busy.sort((a, b) => a.start.localeCompare(b.start));
}

/* Lokale datum+tijd (Europe/Amsterdam) naar UTC-Date. */
export function localToUtc(dateStr, hour) {
  return parseIcsDate(dateStr.replace(/-/g, "") + "T" + String(hour).padStart(2, "0") + "0000", { TZID: CONFIG.timezone });
}

export function validateBooking(input, now = new Date()) {
  const errors = [];
  const b = input || {};
  const date = String(b.date || "");
  const time = String(b.time || "");
  const hours = Number(b.hours);
  const adults = Number(b.adults);
  const children = Number(b.children || 0);
  const ages = Array.isArray(b.ages) ? b.ages.map(Number) : [];
  const name = String(b.name || "").trim();
  const email = String(b.email || "").trim().toLowerCase();
  const phone = String(b.phone || "").trim();
  const remarks = String(b.remarks || "").trim().slice(0, 1000);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) errors.push("Ongeldige datum");
  if (!/^\d{2}:00$/.test(time)) errors.push("Starttijd moet op het hele uur");
  const startHour = Number(time.slice(0, 2));
  if (!CONFIG.durations.includes(hours)) errors.push("Alleen blokken van 1 of 2 uur");
  if (startHour < CONFIG.dayStart || startHour + hours > CONFIG.dayEnd) {
    errors.push("Blok moet binnen 12:00–17:00 vallen");
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const dow = new Date(date + "T12:00:00Z").getUTCDay();
    if (!CONFIG.openDays.includes(dow)) errors.push("Alleen donderdag t/m zondag te boeken");
    const startUtc = localToUtc(date, startHour);
    if (!startUtc || startUtc <= now) errors.push("Datum/tijd ligt in het verleden");
  }
  if (!Number.isInteger(adults) || adults < 1) errors.push("Minimaal 1 volwassene");
  if (!Number.isInteger(children) || children < 0) errors.push("Ongeldig aantal kinderen");
  if (adults + children > CONFIG.maxPassengers) errors.push("Maximaal 4 passagiers");
  if (ages.length !== children || ages.some((a) => !Number.isInteger(a) || a < 0 || a > 17)) {
    errors.push("Vul per kind een leeftijd van 0 t/m 17 in");
  }
  if (name.length < 2) errors.push("Naam ontbreekt");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errors.push("Ongeldig e-mailadres");
  if (phone.replace(/\D/g, "").length < 6) errors.push("Telefoonnummer ontbreekt");

  return {
    errors,
    value: errors.length ? null : {
      date, time, hours, adults, children, ages, name, email, phone, remarks,
      priceCents: hours * CONFIG.pricePerHourCents,
      startUtc: localToUtc(date, startHour),
      endUtc: localToUtc(date, startHour + hours),
    },
  };
}

export function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

function json(data, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

async function agendaBusy(env) {
  if (!env.SECRET_ICAL_URL) return [];
  const res = await fetch(env.SECRET_ICAL_URL, { headers: { "User-Agent": "boekingenTON-v2" } });
  if (!res.ok) throw new Error("agenda " + res.status);
  return parseBusy(await res.text());
}

async function dbBusy(env) {
  if (!env.DB) return [];
  const { results } = await env.DB.prepare(
    "SELECT date, time, hours FROM bookings WHERE status != 'geannuleerd' AND date >= date('now','-1 day')"
  ).all();
  return results.map((r) => {
    const h = Number(r.time.slice(0, 2));
    return { start: localToUtc(r.date, h).toISOString(), end: localToUtc(r.date, h + r.hours).toISOString() };
  });
}

async function availability(env) {
  try {
    const [agenda, db] = await Promise.all([agendaBusy(env), dbBusy(env)]);
    const blocked = CONFIG.blockedSlots.map((b) => ({
      start: localToUtc(b.date, b.from).toISOString(),
      end: localToUtc(b.date, b.to).toISOString(),
    }));
    const seen = new Set();
    const busy = [...agenda, ...db, ...blocked].filter((iv) => {
      const k = iv.start + "/" + iv.end;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    }).sort((a, b) => a.start.localeCompare(b.start));
    return Response.json(
      { ok: true, source: "google-calendar-testagenda+database", busy },
      { headers: { "Cache-Control": "public, max-age=60" } }
    );
  } catch (e) {
    return json({ ok: false, error: "Beschikbaarheid ophalen mislukt", busy: [] }, 502);
  }
}

/* --- Google Agenda schrijven via service-account --- */

function b64url(bytes) {
  let s = "";
  for (const byte of new Uint8Array(bytes)) s += String.fromCharCode(byte);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function googleAccessToken(env) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(new TextEncoder().encode(JSON.stringify({ alg: "RS256", typ: "JWT" })));
  const claim = b64url(new TextEncoder().encode(JSON.stringify({
    iss: env.GOOGLE_SA_EMAIL,
    scope: "https://www.googleapis.com/auth/calendar.events",
    aud: "https://oauth2.googleapis.com/token",
    iat: now, exp: now + 3600,
  })));
  const unsigned = header + "." + claim;
  const pem = String(env.GOOGLE_SA_PRIVATE_KEY).replace(/\\n/g, "\n");
  const der = Uint8Array.from(
    atob(pem.replace(/-----[^-]+-----/g, "").replace(/\s/g, "")),
    (c) => c.charCodeAt(0)
  );
  const key = await crypto.subtle.importKey(
    "pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]
  );
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));
  const jwt = unsigned + "." + b64url(sig);
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=" + jwt,
  });
  if (!res.ok) throw new Error("google token " + res.status);
  return (await res.json()).access_token;
}

function googleConfigured(env) {
  return !!(env.GOOGLE_SA_EMAIL && env.GOOGLE_SA_PRIVATE_KEY && env.GOOGLE_CALENDAR_ID);
}

async function createAgendaEvent(env, booking) {
  const token = await googleAccessToken(env);
  const endHour = Number(booking.time.slice(0, 2)) + booking.hours;
  const res = await fetch(
    "https://www.googleapis.com/calendar/v3/calendars/" + encodeURIComponent(env.GOOGLE_CALENDAR_ID) + "/events",
    {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({
        summary: "De Vlerk boeking " + booking.ref + " — " + booking.name,
        location: "Spiegelwaal, Turennesingel, Nijmegen",
        description:
          "Boeking via website\nRef: " + booking.ref +
          "\nGroep: " + booking.adults + " volwassenen" +
          (booking.children ? ", " + booking.children + " kinderen (" + booking.ages.join(", ") + " jaar)" : "") +
          "\nTelefoon: " + booking.phone +
          (booking.remarks ? "\nOpmerking: " + booking.remarks : ""),
        start: { dateTime: booking.date + "T" + booking.time + ":00", timeZone: CONFIG.timezone },
        end: { dateTime: booking.date + "T" + String(endHour).padStart(2, "0") + ":00:00", timeZone: CONFIG.timezone },
      }),
    }
  );
  if (!res.ok) throw new Error("google event " + res.status);
  return (await res.json()).id;
}

async function deleteAgendaEvent(env, eventId) {
  const token = await googleAccessToken(env);
  const res = await fetch(
    "https://www.googleapis.com/calendar/v3/calendars/" + encodeURIComponent(env.GOOGLE_CALENDAR_ID) +
      "/events/" + encodeURIComponent(eventId),
    { method: "DELETE", headers: { Authorization: "Bearer " + token } }
  );
  if (!res.ok && res.status !== 404 && res.status !== 410) throw new Error("google delete " + res.status);
}

/* --- Boekingen --- */

const MONTHS = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];

/* Boekingsnummer met datum en starttijd, bijv. 2027-feb-21-15. */
export function newRef(date, time) {
  return date.slice(0, 4) + "-" + MONTHS[Number(date.slice(5, 7)) - 1] + "-" +
    date.slice(8, 10) + "-" + time.slice(0, 2);
}

/* Zelfde uur na annuleren opnieuw geboekt: -2, -3, ... achter het nummer. */
async function uniqueRef(env, base) {
  const { results } = await env.DB.prepare(
    "SELECT ref FROM bookings WHERE ref = ? OR ref LIKE ?"
  ).bind(base, base + "-%").all();
  const taken = new Set(results.map((r) => r.ref.toLowerCase()));
  if (!taken.has(base.toLowerCase())) return base;
  let n = 2;
  while (taken.has((base + "-" + n).toLowerCase())) n++;
  return base + "-" + n;
}

async function createBooking(request, env) {
  if (!env.DB) return json({ ok: false, error: "Database nog niet gekoppeld" }, 503);
  let input;
  try { input = await request.json(); } catch { return json({ ok: false, error: "Ongeldige aanvraag" }, 400); }
  const { errors, value } = validateBooking(input);
  if (errors.length) return json({ ok: false, error: errors[0], errors }, 400);

  // Overlap: database + agenda
  const { results } = await env.DB.prepare(
    "SELECT time, hours FROM bookings WHERE date = ? AND status != 'geannuleerd'"
  ).bind(value.date).all();
  const startH = Number(value.time.slice(0, 2));
  const dbTaken = results.some((r) => {
    const h = Number(r.time.slice(0, 2));
    return overlaps(startH, startH + value.hours, h, h + r.hours);
  });
  if (dbTaken) return json({ ok: false, error: "Dit tijdvak is net geboekt. Kies een andere tijd." }, 409);
  try {
    const busy = await agendaBusy(env);
    const agendaTaken = busy.some((iv) =>
      overlaps(value.startUtc, value.endUtc, new Date(iv.start), new Date(iv.end)));
    if (agendaTaken) return json({ ok: false, error: "Dit tijdvak is bezet in de agenda. Kies een andere tijd." }, 409);
  } catch {
    return json({ ok: false, error: "Agenda controleren mislukt, probeer het zo opnieuw." }, 502);
  }

  const blockedTaken = CONFIG.blockedSlots.some((b) =>
    b.date === value.date && overlaps(startH, startH + value.hours, b.from, b.to));
  if (blockedTaken) return json({ ok: false, error: "Dit tijdvak is niet beschikbaar. Kies een andere tijd." }, 409);

  const ref = await uniqueRef(env, newRef(value.date, value.time));
  try {
    await env.DB.prepare(
      `INSERT INTO bookings (ref, date, time, hours, adults, children, ages, price_cents,
         name, email, phone, remarks, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'nieuw', ?)`
    ).bind(
      ref, value.date, value.time, value.hours, value.adults, value.children,
      JSON.stringify(value.ages), value.priceCents, value.name, value.email,
      value.phone, value.remarks, new Date().toISOString()
    ).run();
  } catch (e) {
    if (/unique|constraint/i.test(String(e && e.message))) {
      return json({ ok: false, error: "Dit tijdvak is net geboekt. Kies een andere tijd." }, 409);
    }
    throw e;
  }

  let agendaStatus = "niet-gekoppeld";
  if (googleConfigured(env)) {
    try {
      const eventId = await createAgendaEvent(env, { ...value, ref });
      await env.DB.prepare("UPDATE bookings SET google_event_id = ? WHERE ref = ?")
        .bind(eventId, ref).run();
      agendaStatus = "in-agenda";
    } catch {
      agendaStatus = "agenda-mislukt";
    }
  }
  return json({
    ok: true,
    booking: {
      ref, date: value.date, time: value.time, hours: value.hours,
      adults: value.adults, children: value.children, ages: value.ages,
      price: value.priceCents / 100, name: value.name, email: value.email,
      status: "nieuw", agendaStatus,
    },
  }, 201);
}

async function findOwnBooking(env, ref, email) {
  return env.DB.prepare("SELECT * FROM bookings WHERE ref = ? COLLATE NOCASE AND email = ?")
    .bind(String(ref || "").trim(), String(email || "").trim().toLowerCase())
    .first();
}

function publicBooking(row) {
  return {
    ref: row.ref, date: row.date, time: row.time, hours: row.hours,
    adults: row.adults, children: row.children, ages: JSON.parse(row.ages || "[]"),
    price: row.price_cents / 100, name: row.name, email: row.email,
    phone: row.phone, remarks: row.remarks, status: row.status,
    cancelReason: row.cancel_reason || "",
  };
}

async function lookupBooking(request, env) {
  if (!env.DB) return json({ ok: false, error: "Database nog niet gekoppeld" }, 503);
  const input = await request.json().catch(() => ({}));
  const row = await findOwnBooking(env, input.ref, input.email);
  if (!row) return json({ ok: false, error: "Geen boeking gevonden met deze combinatie." }, 404);
  return json({ ok: true, booking: publicBooking(row) });
}

async function cancelBooking(request, env) {
  if (!env.DB) return json({ ok: false, error: "Database nog niet gekoppeld" }, 503);
  const input = await request.json().catch(() => ({}));
  const row = await findOwnBooking(env, input.ref, input.email);
  if (!row) return json({ ok: false, error: "Geen boeking gevonden met deze combinatie." }, 404);
  if (row.status === "geannuleerd") return json({ ok: true, booking: publicBooking(row) });
  await env.DB.prepare(
    "UPDATE bookings SET status = 'geannuleerd', cancel_reason = ? WHERE ref = ?"
  ).bind("Geannuleerd door klant via website", row.ref).run();
  if (row.google_event_id && googleConfigured(env)) {
    try { await deleteAgendaEvent(env, row.google_event_id); } catch { /* boeking blijft leidend */ }
  }
  const updated = await findOwnBooking(env, input.ref, input.email);
  return json({ ok: true, booking: publicBooking(updated) });
}

/* Frontend en backend staan op eigen subdomeinen en boeken via deze API. */
const CORS_ORIGINS = [
  "https://frontend-de-vlerk.bbss.pro",
  "https://backend-de-vlerk.bbss.pro",
  "https://frontend-de-vlerk.pages.dev",
  "https://backend-de-vlerk.pages.dev",
];

function corsHeaders(request) {
  const origin = request.headers.get("Origin") || "";
  if (!CORS_ORIGINS.includes(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    const cors = corsHeaders(request);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }
    let response;
    try {
      if (url.pathname === "/api/availability" && request.method === "GET") response = await availability(env);
      else if (url.pathname === "/api/bookings" && request.method === "POST") response = await createBooking(request, env);
      else if (url.pathname === "/api/bookings/lookup" && request.method === "POST") response = await lookupBooking(request, env);
      else if (url.pathname === "/api/bookings/cancel" && request.method === "POST") response = await cancelBooking(request, env);
      else response = json({ ok: false, error: "Onbekend API-pad" }, 404);
    } catch (e) {
      response = json({ ok: false, error: "Er ging iets mis, probeer het opnieuw." }, 500);
    }
    const headers = new Headers(response.headers);
    for (const [k, v] of Object.entries(cors)) headers.set(k, v);
    return new Response(response.body, { status: response.status, headers });
  },
};
