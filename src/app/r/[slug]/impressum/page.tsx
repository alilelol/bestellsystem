import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LegalShell } from "@/components/shop/LegalShell";
import { resolveRestaurant, shopBasePath } from "@/lib/shop";

type Params = { params: Promise<{ slug: string }> };

// TEMPLATE – must be checked by a lawyer or a legal-text service before going live.
export default function ImpressumPage({ params }: Params) {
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
    <LegalShell title="Impressum" backHref={(await shopBasePath(r)) || "/"}>
      <p>Angaben gemäß § 5 DDG</p>
      <p>
        {r.name}
        <br />
        {r.legal_owner && (
          <>
            Inhaber: {r.legal_owner}
            <br />
          </>
        )}
        {r.street}
        <br />
        {r.postcode} {r.city}
      </p>
      <p>
        Telefon: {r.phone}
        {r.email && (
          <>
            <br />
            E-Mail: {r.email}
          </>
        )}
      </p>
      {r.legal_vat_id && <p>USt-IdNr.: {r.legal_vat_id}</p>}
      <p className="text-xs text-neutral-500">Technische Umsetzung des Bestellsystems: [Firmenname eintragen]</p>
    </LegalShell>
  );
}
