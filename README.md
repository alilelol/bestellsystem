# Bestellsystem

Provisionsfreies Online-Bestellsystem für Restaurants (Pizzerien, Döner, Imbisse).
Ein System, viele Restaurants – jedes mit eigenem Shop, eigener Domain und eigenem Küchen-Tablet.

## Was schon drin ist

| Bereich | Adresse | Was es kann |
| --- | --- | --- |
| Kunden-Shop | `/r/<slug>` oder eigene Domain | Speisekarte, Größen/Extras, Allergene, Warenkorb, PLZ-Check, Mindestbestellwert, Liefergebühr, Lieferung/Abholung, Bar/Karte bei Lieferung |
| Bestellstatus | `/r/<slug>/bestellung/<id>` | Kunde sieht live: wartet / angenommen mit Uhrzeit / abgelehnt |
| Küchen-Tablet | `/kueche/<kitchen_token>` | Lauter Alarm, annehmen mit Zeit, ablehnen mit Grund, Pause-Knopf, Bon drucken, Fahrer-Link senden |
| Fahrer | `/fahrer/<driver_token>` | Adresse, Navigation, Anrufen, Betrag zum Kassieren, „Zugestellt“ |
| Rechtliches | `/r/<slug>/impressum`, `/datenschutz` | **Vorlagen – vor dem Start prüfen lassen** |

Preise werden immer auf dem Server neu berechnet; der Browser kann nichts manipulieren.

## Lokal starten (Demo-Modus, ohne Datenbank)

```bash
npm install
DEMO_ALWAYS_OPEN=1 npm run dev
```

- Shop: http://localhost:3000/r/demo-pizzeria
- Küche: http://localhost:3000/kueche/demo-kueche

Im Demo-Modus liegen Bestellungen nur im Speicher und verschwinden beim Neustart.

## Mit Supabase verbinden

1. In Supabase: *SQL Editor* → nacheinander `supabase/migrations/0001_init.sql`, `0002_grants.sql` (Tabellenzugriff für den Server) und `0003_admin.sql` (Logins, Designs, Aktionen, Anfragen) ausführen.
2. Optional die Demo-Pizzeria anlegen: `supabase/seed.sql` ausführen (erst nach allen Migrationen).
3. In Supabase unter *Project Settings → API* die **Project URL** und den **service_role key** kopieren.
4. Lokal: `.env.example` nach `.env.local` kopieren und beide Werte eintragen.
   Auf Vercel: *Settings → Environment Variables* → `SUPABASE_URL` und `SUPABASE_SERVICE_ROLE_KEY`.

Der service_role key ist geheim: nie in den Chat, nie ins Repo, nie in den Browser.

Verbindung prüfen: `/api/health` zeigt, ob die Datenbank erreichbar ist (ohne Geheimnisse).

## Eigene Domain für ein Restaurant

1. In der Tabelle `restaurants` bei `custom_domain` die Domain eintragen (ohne `www`), z. B. `pizzeria-marco.de`.
2. In Vercel die Domain zum Projekt hinzufügen und die DNS-Einträge beim Domain-Anbieter setzen.
3. `PLATFORM_HOSTS` enthält die eigenen Domains (Firmenseite), alle anderen Hosts werden als Restaurant-Domain behandelt.

## Verwaltung

- `/admin` – Anmeldung. Beim allerersten Aufruf: Team-Konto anlegen (`/admin/setup`, geht nur einmal).
- `/admin/plattform` – für das Team: Restaurants anlegen (mit Login für den Inhaber), Domains, Passwörter, Vorschau-Anfragen, Team.
- `/admin/<restaurant>` – für Inhaber: Übersicht und Monatsbericht, Bestellungen, Speisekarte, Aktionen, Öffnungszeiten, Liefergebiete, Design, Einstellungen (QR-Codes, Küchen-Link, Passwort).

## Struktur

```
src/app/r/[slug]/          Kunden-Shop, Bestellstatus, Impressum, Datenschutz
src/app/kueche/[token]/    Küchen-Tablet
src/app/fahrer/[token]/    Fahrer-Ansicht
src/app/api/               Bestellung anlegen, Status, Küchen-Aktionen, Pause, Fahrer
src/components/shop/       Shop-Oberfläche
src/components/kitchen/    Küchen-Oberfläche, Alarm
src/lib/data/              Datenzugriff: Supabase oder Demo-Speicher
src/lib/pricing.ts         Preisberechnung (Browser + Server)
src/lib/orders.ts          Bestellung prüfen und speichern
src/lib/hours.ts           Öffnungszeiten (Europe/Berlin)
supabase/                  Datenbank-Schema und Demo-Daten
scripts/generate-seed.ts   Erzeugt supabase/seed.sql aus den Demo-Daten
```

## Als Nächstes

- Online-Zahlung mit Stripe Connect
- Bestätigung per E-Mail/SMS
- Automatische Rechnungen an Restaurants
