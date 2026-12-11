import { Suspense } from "react";
import { ZonesForm } from "@/components/admin/ZonesForm";
import { loadZones } from "@/lib/admin/queries";
import { PageHeader } from "@/components/admin/ui";
import { requireRestaurant } from "@/lib/auth/session";

type Props = { params: Promise<{ rid: string }> };

export default function Page({ params }: Props) {
  return (
    <>
      <PageHeader title="Liefergebiete" description="Wohin ihr liefert und zu welchen Bedingungen." />
      <Suspense fallback={<p className="text-neutral-500">Lädt …</p>}>
        <Content params={params} />
      </Suspense>
    </>
  );
}

async function Content({ params }: Props) {
  const { rid } = await params;
  await requireRestaurant(rid);
  return <ZonesForm rid={rid} zones={await loadZones(rid)} />;
}
