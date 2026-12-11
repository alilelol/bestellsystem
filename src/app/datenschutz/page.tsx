import { LegalShell } from "@/components/shop/LegalShell";
import { BRAND } from "@/lib/brand";

// TEMPLATE – must be replaced by a checked privacy policy before going live.
export default function CompanyPrivacy() {
  return (
    <LegalShell title="Datenschutzerklärung" backHref="/">
      <p className="rounded-xl bg-amber-50 p-3 text-amber-800">Entwurf – muss vor dem Start rechtlich geprüft werden.</p>
      <h2 className="font-semibold text-neutral-900">Verantwortlicher</h2>
      <p>{BRAND.name}, {BRAND.city} – vollständige Angaben siehe Impressum.</p>
      <h2 className="font-semibold text-neutral-900">Anfrage über das Formular</h2>
      <p>
        Wenn du eine Vorschau anforderst, speichern wir Restaurantname, deinen Namen, Telefonnummer, optional E-Mail, Ort,
        Speisekarten-Link und Nachricht, um dich zu kontaktieren (Art. 6 Abs. 1 lit. b DSGVO). Die Daten werden gelöscht,
        wenn sie nicht mehr gebraucht werden.
      </p>
      <h2 className="font-semibold text-neutral-900">Hosting</h2>
      <p>Die Website wird bei Vercel gehostet, die Daten liegen bei Supabase in der EU.</p>
      <h2 className="font-semibold text-neutral-900">Deine Rechte</h2>
      <p>Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung und Beschwerde bei einer Aufsichtsbehörde.</p>
    </LegalShell>
  );
}
