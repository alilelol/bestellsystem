import { Suspense } from "react";
import { PromotionsEditor } from "@/components/admin/PromotionsEditor";
import { loadMenuItemsSimple, loadPromotions } from "@/lib/admin/queries";
import { PageHeader } from "@/components/admin/ui";
import { requireRestaurant } from "@/lib/auth/session";

type Props = { params: Promise<{ rid: string }> };

export default function Page({ params }: Props) {
  return (
    <>
      <PageHeader title="Aktionen" description="Automatische Rabatte und Gratis-Artikel – ohne Gutscheincode." />
      <Suspense fallback={<p className="text-neutral-500">Lädt …</p>}>
        <Content params={params} />
      </Suspense>
    </>
  );
}

async function Content({ params }: Props) {
  const { rid } = await params;
  await requireRestaurant(rid);
  const [promotions, items] = await Promise.all([loadPromotions(rid), loadMenuItemsSimple(rid)]);
  return <PromotionsEditor rid={rid} promotions={promotions} items={items} />;
}
