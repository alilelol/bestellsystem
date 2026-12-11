import { Suspense } from "react";
import { HoursForm } from "@/components/admin/HoursForm";
import { loadHours } from "@/lib/admin/queries";
import { PageHeader } from "@/components/admin/ui";
import { requireRestaurant } from "@/lib/auth/session";

type Props = { params: Promise<{ rid: string }> };

export default function Page({ params }: Props) {
  return (
    <>
      <PageHeader title="Öffnungszeiten" description="Außerhalb dieser Zeiten nimmt der Shop keine Bestellungen an." />
      <Suspense fallback={<p className="text-neutral-500">Lädt …</p>}>
        <Content params={params} />
      </Suspense>
    </>
  );
}

async function Content({ params }: Props) {
  const { rid } = await params;
  await requireRestaurant(rid);
  const [hours, closed] = await loadHours(rid);
  return <HoursForm rid={rid} hours={hours} closed={closed} />;
}
