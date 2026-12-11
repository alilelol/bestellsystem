import { Suspense } from "react";
import { DesignForm } from "@/components/admin/DesignForm";
import { shopUrl } from "@/lib/origin";
import { PageHeader } from "@/components/admin/ui";
import { requireRestaurant } from "@/lib/auth/session";

type Props = { params: Promise<{ rid: string }> };

export default function Page({ params }: Props) {
  return (
    <>
      <PageHeader title="Design" description="So sieht dein Shop für Kunden aus." />
      <Suspense fallback={<p className="text-neutral-500">Lädt …</p>}>
        <Content params={params} />
      </Suspense>
    </>
  );
}

async function Content({ params }: Props) {
  const { rid } = await params;
  const { restaurant } = await requireRestaurant(rid);
  return <DesignForm rid={rid} restaurant={restaurant} shopUrl={await shopUrl(restaurant)} />;
}
