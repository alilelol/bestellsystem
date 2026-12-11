import "@fontsource-variable/bricolage-grotesque";
import "@fontsource/courier-prime/400.css";
import "@fontsource/courier-prime/700.css";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { LeadForm } from "@/components/landing/LeadForm";
import { Receipt } from "@/components/landing/Receipt";
import { BRAND } from "@/lib/brand";
import { PLANS } from "@/lib/plans";

export const metadata: Metadata = {
  title: `${BRAND.name} – Eigener Bestellshop für Restaurants, ohne Provision`,
  description:
    "Dein eigener Online-Shop mit Küchen-Tablet: Kunden bestellen direkt bei dir, du zahlst einen festen Monatspreis statt 13–30 % Provision. Persönlich eingerichtet in Essen und im Ruhrgebiet.",
};

const STEPS = [
  { title: "Speisekarte schicken", text: "Foto, PDF oder Link zu Lieferando reicht. Per WhatsApp, Mail oder wir holen sie ab." },
  { title: "Vorschau in 24 Stunden", text: "Wir bauen deinen Shop mit deinen Gerichten und Preisen. Du schaust ihn dir in Ruhe auf dem Handy an." },
  { title: "In 7 Tagen live", text: "Wir kommen vorbei, stellen das Tablet in die Küche und zeigen deinem Team alles. Flyer mit QR-Code sind dabei." },
];

const FEATURES = [
  { title: "Dein Shop, dein Name", text: "Eigene Adresse, dein Logo, deine Farben. Kunden sehen dich – nicht 200 andere Pizzerien daneben." },
  { title: "Bestellung klingelt in der Küche", text: "Lauter Alarm auf dem Tablet, annehmen mit einem Tipp, Abholzeit wählen. Der Kunde sieht sofort, wann sein Essen kommt." },
  { title: "Fahrer-Link statt Zettel", text: "Adresse, Telefonnummer und Navigation direkt aufs Handy des Fahrers." },
  { title: "Liefergebiete nach PLZ", text: "Mindestbestellwert und Liefergebühr pro Postleitzahl, gratis ab einem Betrag deiner Wahl." },
  { title: "Aktionen ohne Gutscheincode", text: "10 % für Neukunden, Gratis-Getränk ab 30 €, kostenlose Lieferung – läuft automatisch." },
  { title: "Speisekarte selbst ändern", text: "Preise, Gerichte, ausverkauft, Öffnungszeiten, Urlaub. Auf dem Handy, sofort im Shop." },
  { title: "Deine Kundendaten bleiben bei dir", text: "Wer bei dir bestellt, ist dein Kunde. Kein Portal schickt ihn beim nächsten Mal zur Konkurrenz." },
  { title: "Monatsbericht", text: "Umsatz, beliebteste Gerichte, starke Uhrzeiten – und wie viel Provision du gespart hast." },
];

const FAQ = [
  {
    q: "Muss ich Lieferando kündigen?",
    a: "Nein. Die meisten lassen Lieferando am Anfang weiterlaufen und holen ihre Stammkunden Schritt für Schritt in den eigenen Shop – mit Flyern im Lieferbeutel und einem Neukunden-Rabatt.",
  },
  {
    q: "Was brauche ich dafür?",
    a: "Nur WLAN in der Küche. Das Tablet bringen wir mit, eingerichtet und fertig. Ein Bondrucker ist optional.",
  },
  {
    q: "Wie bezahlen meine Kunden?",
    a: "Im Moment bar bei Lieferung oder Abholung. Online-Zahlung mit Karte, PayPal und Apple Pay kommt als Nächstes – das Geld geht dann direkt auf dein Konto.",
  },
  {
    q: "Fallen pro Bestellung Gebühren an?",
    a: "Von uns nicht. Du zahlst nur den festen Monatspreis, egal ob 50 oder 5.000 Bestellungen.",
  },
  {
    q: "Was, wenn mal etwas nicht geht?",
    a: "Du rufst uns an oder schreibst per WhatsApp. Wir sind aus der Gegend und kommen notfalls vorbei.",
  },
  {
    q: "Ist der Shop rechtlich sauber?",
    a: "Allergene und Zusatzstoffe, Impressum und Datenschutz sind eingebaut. Deine Angaben trägst du einmal ein.",
  },
];

export default function Home() {
  const contact = BRAND.whatsapp ? `https://wa.me/${BRAND.whatsapp.replace(/\D/g, "")}` : "#vorschau";
  return (
    <div className="lp min-h-dvh">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
        <Link href="/" className="text-xl font-extrabold">{BRAND.name}</Link>
        <nav className="flex items-center gap-1 text-sm font-semibold sm:gap-3">
          <a href="#preise" className="hidden rounded-lg px-3 py-2 hover:bg-white/60 sm:inline">Preise</a>
          <a href="#demo" className="hidden rounded-lg px-3 py-2 hover:bg-white/60 sm:inline">Demo</a>
          <Link href="/admin" className="rounded-lg px-3 py-2 hover:bg-white/60">Anmelden</Link>
          <a href="#vorschau" className="rounded-lg bg-[var(--lp-ink)] px-4 py-2 text-white hover:bg-[var(--lp-thermal)]">Vorschau<span className="hidden sm:inline"> anfordern</span></a>
        </nav>
      </header>

      <main>
        {/* Hero: the receipt is the argument */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-8 lg:grid-cols-[1.1fr_0.9fr] lg:pt-16">
          <div>
            <h1 className="lp-display text-6xl font-extrabold sm:text-7xl lg:text-8xl">Behalte die 13&nbsp;Prozent.</h1>
            <p className="mt-6 max-w-xl text-xl leading-relaxed">
              Dein eigener Bestellshop mit Küchen-Tablet. Deine Stammkunden bestellen direkt bei dir – du zahlst einen festen Monatspreis statt Provision auf jede Pizza.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#vorschau" className="rounded-xl bg-[var(--lp-ink)] px-6 py-4 text-lg font-bold text-white hover:bg-[var(--lp-thermal)]">
                Kostenlose Vorschau in 24 h
              </a>
              <a href="#demo" className="rounded-xl border-2 border-[var(--lp-ink)] px-6 py-4 text-lg font-bold hover:bg-white">
                Demo-Shop ansehen
              </a>
            </div>
            <p className="mt-6 text-base text-[var(--lp-ink)]/70">Persönlich eingerichtet in {BRAND.city} und im ganzen Ruhrgebiet.</p>
          </div>
          <Receipt monthlyFee={PLANS.start.monthly} />
        </section>

        {/* Process: a real sequence */}
        <section className="bg-white">
          <div className="mx-auto max-w-6xl px-5 py-20">
            <h2 className="lp-display max-w-2xl text-5xl font-extrabold">Von der Speisekarte zum eigenen Shop in einer Woche.</h2>
            <ol className="mt-12 grid gap-10 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title} className="border-t-4 border-[var(--lp-ink)] pt-5">
                  <span className="lp-display text-6xl font-extrabold text-[var(--lp-thermal)]">{i + 1}</span>
                  <h3 className="mt-3 text-2xl font-bold">{s.title}</h3>
                  <p className="mt-2 text-lg leading-relaxed text-[var(--lp-ink)]/80">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Product */}
        <section id="demo" className="mx-auto max-w-6xl px-5 py-20">
          <div className="grid items-center gap-12 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <h2 className="lp-display text-5xl font-extrabold">So sieht das aus.</h2>
              <p className="mt-5 max-w-md text-lg leading-relaxed">
                Links der Shop auf dem Handy deiner Kunden, rechts das Tablet in deiner Küche. Probier es selbst: Bestell in der Demo-Pizzeria und schau zu, wie die Bestellung in der Küche ankommt.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="/r/demo-pizzeria" target="_blank" rel="noreferrer" className="rounded-xl bg-[var(--lp-ink)] px-5 py-3 font-bold text-white hover:bg-[var(--lp-thermal)]">
                  Demo-Shop öffnen
                </a>
                <a href="/kueche/demo-kueche" target="_blank" rel="noreferrer" className="rounded-xl border-2 border-[var(--lp-ink)] px-5 py-3 font-bold hover:bg-white">
                  Demo-Küche öffnen
                </a>
              </div>
            </div>
            <div className="relative">
              <Image
                src="/landing/kueche-tablet.webp"
                alt="Küchen-Tablet mit einer neuen Bestellung und Knöpfen für die Abholzeit"
                width={1280}
                height={800}
                className="w-full rounded-2xl border-8 border-[var(--lp-ink)] shadow-2xl"
              />
              <Image
                src="/landing/shop-handy.webp"
                alt="Bestellshop einer Pizzeria auf dem Handy"
                width={780}
                height={1560}
                className="absolute -bottom-10 -left-4 w-36 rounded-[1.6rem] border-[6px] border-[var(--lp-ink)] shadow-2xl sm:-left-10 sm:w-48"
              />
            </div>
          </div>
        </section>

        {/* Features as a plain two-column list */}
        <section className="bg-[var(--lp-ink)] text-white">
          <div className="mx-auto max-w-6xl px-5 py-20">
            <h2 className="lp-display max-w-3xl text-5xl font-extrabold">Alles, was Lieferando kann – nur unter deinem Namen.</h2>
            <dl className="mt-12 grid gap-x-12 gap-y-8 md:grid-cols-2">
              {FEATURES.map((f) => (
                <div key={f.title} className="border-l-4 border-[var(--lp-marker)] pl-5">
                  <dt className="text-xl font-bold">{f.title}</dt>
                  <dd className="mt-1 text-lg leading-relaxed text-white/75">{f.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Pricing */}
        <section id="preise" className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="lp-display text-5xl font-extrabold">Ein Preis. Keine Provision.</h2>
          <p className="mt-4 max-w-2xl text-lg">Tablet, QR-Flyer, Einrichtung vor Ort, Updates und Support sind immer dabei. Alle Preise zzgl. MwSt.</p>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {[PLANS.start, PLANS.flex].map((p, i) => (
              <div key={p.name} className={`rounded-2xl p-8 ${i === 0 ? "bg-white ring-4 ring-[var(--lp-ink)]" : "bg-white/60"}`}>
                <h3 className="text-2xl font-bold">{p.name}</h3>
                <p className="mt-4 flex items-baseline gap-2">
                  <span className="lp-display text-6xl font-extrabold">{p.monthly} €</span>
                  <span className="text-lg">im Monat</span>
                </p>
                <p className="mt-2 text-lg">{p.setup ? `einmalig ${p.setup} € Startpaket` : "keine Startgebühr"} · {p.months} Monate Laufzeit</p>
                <ul className="mt-6 space-y-2 text-lg">
                  <li>0 % Provision pro Bestellung</li>
                  <li>Küchen-Tablet und 2.500 QR-Flyer</li>
                  <li>Einrichtung bei dir vor Ort</li>
                  <li>Support per Telefon und WhatsApp</li>
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="bg-white">
          <div className="mx-auto max-w-3xl px-5 py-20">
            <h2 className="lp-display text-5xl font-extrabold">Häufige Fragen</h2>
            <div className="mt-10 divide-y-2 divide-[var(--lp-desk)]">
              {FAQ.map((f) => (
                <details key={f.q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-xl font-bold">
                    {f.q}
                    <span className="text-2xl transition group-open:rotate-45" aria-hidden="true">+</span>
                  </summary>
                  <p className="mt-3 text-lg leading-relaxed text-[var(--lp-ink)]/80">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Lead form */}
        <section id="vorschau" className="bg-[var(--lp-thermal)] text-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <h2 className="lp-display text-5xl font-extrabold">Sieh deinen Shop, bevor du irgendwas unterschreibst.</h2>
              <p className="mt-5 text-lg leading-relaxed text-white/85">
                Schick uns deine Speisekarte. Innerhalb von 24 Stunden bekommst du einen Link zu deinem fertigen Shop – kostenlos und ohne Vertrag.
              </p>
              {(BRAND.phone || BRAND.whatsapp) && (
                <p className="mt-6 text-lg">
                  Lieber direkt sprechen?{" "}
                  <a href={contact} className="font-bold underline">{BRAND.phone || "WhatsApp"}</a>
                </p>
              )}
            </div>
            <LeadForm />
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm">
        <p>
          © {BRAND.name} · {BRAND.city}
        </p>
        <nav className="flex gap-4">
          <Link href="/impressum" className="underline">Impressum</Link>
          <Link href="/datenschutz" className="underline">Datenschutz</Link>
          <Link href="/admin" className="underline">Für Restaurants: Anmelden</Link>
        </nav>
      </footer>
    </div>
  );
}
