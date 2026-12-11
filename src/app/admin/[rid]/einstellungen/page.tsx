import { Suspense } from "react";
import { KitchenLink, PasswordForm, PauseToggle, SettingsForm } from "@/components/admin/SettingsForms";
import { Card, PageHeader } from "@/components/admin/ui";
import { requireRestaurant } from "@/lib/auth/session";
import { requestOrigin, shopUrl } from "@/lib/origin";
import { qrSvg } from "@/lib/qr";

type Props = { params: Promise<{ rid: string }> };

export default function SettingsPage({ params }: Props) {
  return (
    <>
      <PageHeader title="Einstellungen" description="Restaurant-Daten, Küchen-Tablet, QR-Code und Passwort." />
      <Suspense fallback={<p className="text-neutral-500">Lädt …</p>}>
        <Content params={params} />
      </Suspense>
    </>
  );
}

async function Content({ params }: Props) {
  const { rid } = await params;
  const { restaurant } = await requireRestaurant(rid);
  const kitchenUrl = `${await requestOrigin()}/kueche/${restaurant.kitchen_token}`;
  const shop = await shopUrl(restaurant);
  const [shopQr, kitchenQr] = await Promise.all([qrSvg(shop), qrSvg(kitchenUrl)]);

  return (
    <div className="space-y-4">
      <Card title="Bestellungen annehmen">
        <PauseToggle rid={rid} paused={restaurant.orders_paused} />
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="QR-Code zum Shop" description="Für Flyer, Lieferbeutel, Tischaufsteller und die Tür.">
          <div className="flex items-center gap-4">
            <div className="h-32 w-32 shrink-0" dangerouslySetInnerHTML={{ __html: shopQr }} />
            <div className="min-w-0 space-y-2 text-sm">
              <p className="break-all font-mono text-xs text-neutral-600">{shop}</p>
              <a
                href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(shopQr)}`}
                download={`qr-${restaurant.slug}.svg`}
                className="inline-block rounded-lg border border-neutral-300 px-3 py-1.5 font-semibold text-neutral-900 hover:bg-neutral-50"
              >
                QR-Code herunterladen
              </a>
            </div>
          </div>
        </Card>
        <Card title="Küchen-Tablet" description="Diesen Link auf dem Tablet öffnen. Er ist geheim – nicht weitergeben.">
          <div className="flex items-start gap-4">
            <div className="h-24 w-24 shrink-0" dangerouslySetInnerHTML={{ __html: kitchenQr }} />
            <p className="text-sm text-neutral-600">Mit der Tablet-Kamera scannen, dann „Küche starten“ tippen.</p>
          </div>
          <div className="mt-3">
            <KitchenLink rid={rid} url={kitchenUrl} />
          </div>
        </Card>
      </div>

      <SettingsForm rid={rid} restaurant={restaurant} />

      <Card title="Passwort ändern">
        <PasswordForm />
      </Card>
    </div>
  );
}
