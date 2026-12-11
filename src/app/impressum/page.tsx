import { LegalShell } from "@/components/shop/LegalShell";
import { BRAND } from "@/lib/brand";

// TEMPLATE – fill in the company details once the business is registered.
export default function CompanyImpressum() {
  return (
    <LegalShell title="Impressum" backHref="/">
      <p className="rounded-xl bg-amber-50 p-3 text-amber-800">Entwurf – Angaben werden nach der Gewerbeanmeldung ergänzt.</p>
      <p>Angaben gemäß § 5 DDG</p>
      <p>
        {BRAND.name}
        <br />
        [Vor- und Nachname der Inhaber / GbR-Gesellschafter]
        <br />
        [Straße und Hausnummer]
        <br />
        [PLZ] {BRAND.city}
      </p>
      <p>
        Telefon: {BRAND.phone || "[Telefon]"}
        <br />
        E-Mail: {BRAND.email || "[E-Mail]"}
      </p>
    </LegalShell>
  );
}
