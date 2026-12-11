import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LegalShell } from "@/components/shop/LegalShell";
import { resolveRestaurant, shopBasePath } from "@/lib/shop";

type Params = { params: Promise<{ slug: string }> };

// TEMPLATE – must be replaced by a checked privacy policy before going live.
export default function DatenschutzPage({ params }: Params) {
  return (
    <Suspense>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: Params) {
  const r = await resolveRestaurant((await params).slug);
  if (!r) notFound();
  return (
    <LegalShell title="Datenschutzerklärung" backHref={(await shopBasePath(r)) || "/"}>
      <p className="rounded-xl bg-amber-50 p-3 text-amber-800">
        Entwurf – diese Datenschutzerklärung muss vor dem Start rechtlich geprüft werden.
      </p>
      <h2 className="font-semibold text-neutral-900">Verantwortlicher</h2>
      <p>
        {r.name}, {r.street}, {r.postcode} {r.city}, Telefon {r.phone}
      </p>
      <h2 className="font-semibold text-neutral-900">Welche Daten wir verarbeiten</h2>
      <p>
        Für deine Bestellung verarbeiten wir Name, Telefonnummer, optional E-Mail, Lieferadresse und den Inhalt der Bestellung
        (Art. 6 Abs. 1 lit. b DSGVO). Die Daten werden nur zur Abwicklung der Bestellung und zur Erfüllung gesetzlicher
        Aufbewahrungspflichten genutzt.
      </p>
      <h2 className="font-semibold text-neutral-900">Speicherung im Browser</h2>
      <p>
        Dein Warenkorb und deine Kontaktdaten werden nur lokal in deinem Browser gespeichert, damit du sie beim nächsten Mal
        nicht erneut eingeben musst. Es werden keine Tracking-Cookies gesetzt.
      </p>
      <h2 className="font-semibold text-neutral-900">Deine Rechte</h2>
      <p>Du hast das Recht auf Auskunft, Berichtigung, Löschung und Einschränkung der Verarbeitung sowie auf Beschwerde bei einer Aufsichtsbehörde.</p>
    </LegalShell>
  );
}
