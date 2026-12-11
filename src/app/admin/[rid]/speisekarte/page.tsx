import { Suspense } from "react";
import { MenuEditor } from "@/components/admin/MenuEditor";
import { PageHeader } from "@/components/admin/ui";
import { loadMenuEditorData } from "@/lib/admin/queries";
import { requireRestaurant } from "@/lib/auth/session";

type Props = { params: Promise<{ rid: string }> };

export default function MenuPage({ params }: Props) {
  return (
    <>
      <PageHeader title="Speisekarte" description="Kategorien, Gerichte, Preise, Größen und Extras. Änderungen sind sofort im Shop sichtbar." />
      <Suspense fallback={<p className="text-neutral-500">Lädt …</p>}>
        <Content params={params} />
      </Suspense>
    </>
  );
}

async function Content({ params }: Props) {
  const { rid } = await params;
  await requireRestaurant(rid);
  return <MenuEditor rid={rid} data={await loadMenuEditorData(rid)} />;
}
