import Link from "next/link";
import { Suspense } from "react";
import { BarChart, Stat } from "@/components/admin/BarChart";
import { PauseToggle } from "@/components/admin/SettingsForms";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import { berlinMidnight, buildReport, monthRange, ordersBetween, todayBerlin } from "@/lib/admin/stats";
import { requireRestaurant } from "@/lib/auth/session";
import { store } from "@/lib/data";
import { isOpen } from "@/lib/hours";
import { euro } from "@/lib/money";

type Props = { params: Promise<{ rid: string }>; searchParams: Promise<{ monat?: string }> };

const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const monthName = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
const shiftMonth = (m: string, delta: number) => {
  const d = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};

export default function DashboardPage(props: Props) {
  return (
    <Suspense fallback={<p className="text-neutral-500">Lädt …</p>}>
      <Content {...props} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: Props) {
  const { rid } = await params;
  const { restaurant } = await requireRestaurant(rid);
  const today = todayBerlin();
  const current = today.slice(0, 7);
  const requested = (await searchParams).monat;
  const month = requested && /^\d{4}-\d{2}$/.test(requested) && requested <= current ? requested : current;

  const shop = await store.getShopData(restaurant);
  const open = isOpen(shop.hours, shop.closedDays);
  const tomorrow = new Date(berlinMidnight(today).getTime() + 36 * 3600_000).toISOString().slice(0, 10);
  const [todayOrders, monthOrders] = await Promise.all([
    ordersBetween(rid, berlinMidnight(today), berlinMidnight(tomorrow)),
    ordersBetween(rid, monthRange(month).from, monthRange(month).to),
  ]);
  const todayReport = buildReport(todayOrders);
  const report = buildReport(monthOrders);
  const pendingCount = todayOrders.filter((o) => o.status === "new").length;
  const missing = [
    shop.menu.categories.every((c) => c.items.length === 0) && "Speisekarte anlegen",
    shop.hours.length === 0 && "Öffnungszeiten eintragen",
    restaurant.offers_delivery && shop.zones.length === 0 && "Liefergebiete eintragen",
    !restaurant.legal_owner && "Impressum (Inhaber) ausfüllen",
  ].filter(Boolean) as string[];

  return (
    <>
      <PageHeader
        title="Übersicht"
        description={
          <span className="inline-flex items-center gap-2">
            {restaurant.orders_paused ? <Badge tone="amber">pausiert</Badge> : open ? <Badge tone="green">geöffnet</Badge> : <Badge>geschlossen</Badge>}
            {pendingCount > 0 && <Badge tone="red">{pendingCount} unbeantwortet</Badge>}
          </span>
        }
      />

      {missing.length > 0 && (
        <Card className="mb-4 border-l-4 border-amber-400" title="Noch zu erledigen, bevor der Shop live geht">
          <ul className="list-inside list-disc text-sm text-neutral-700">
            {missing.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </Card>
      )}

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Bestellungen heute" value={String(todayReport.orders)} />
        <Stat label="Umsatz heute" value={euro(todayReport.revenue_cents)} />
        <Stat label="Offen / in Arbeit" value={String(todayOrders.filter((o) => o.status === "new" || o.status === "accepted" || o.status === "on_the_way").length)} />
        <Stat label="Abgelehnt heute" value={String(todayReport.rejected)} />
      </div>

      <Card className="mb-4">
        <PauseToggle rid={rid} paused={restaurant.orders_paused} />
      </Card>

      <div className="mb-3 mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-neutral-900">Monatsbericht {monthName(month)}</h2>
        <div className="flex gap-2 text-sm font-semibold">
          <Link href={`?monat=${shiftMonth(month, -1)}`} className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 hover:bg-neutral-50">
            ← {monthName(shiftMonth(month, -1))}
          </Link>
          {month < current && (
            <Link href={`?monat=${shiftMonth(month, 1)}`} className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 hover:bg-neutral-50">
              {monthName(shiftMonth(month, 1))} →
            </Link>
          )}
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Bestellungen" value={String(report.orders)} hint={`${report.customers} verschiedene Kunden`} />
        <Stat label="Umsatz über den Shop" value={euro(report.revenue_cents)} />
        <Stat label="Ø Bestellwert" value={euro(report.average_cents)} hint={`${Math.round(report.delivery_share * 100)} % Lieferung`} />
        <Stat label="Gespart vs. Lieferando" value={euro(report.saved_vs_platform_cents)} hint="13 % Provision, die nicht anfällt" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Bestellungen nach Uhrzeit">
          <BarChart values={report.by_hour.slice(10, 24)} labels={Array.from({ length: 14 }, (_, i) => `${i + 10} Uhr`)} unit="Bestellungen" showEvery={2} />
        </Card>
        <Card title="Bestellungen nach Wochentag">
          <BarChart values={report.by_weekday} labels={["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"]} unit="Bestellungen" />
        </Card>
      </div>

      <Card title="Beliebteste Gerichte" className="mt-4">
        {report.top_items.length === 0 ? (
          <p className="text-sm text-neutral-500">Noch keine Bestellungen in diesem Monat.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-neutral-500">
                <th className="py-1 font-medium">Gericht</th>
                <th className="py-1 text-right font-medium">Menge</th>
                <th className="py-1 text-right font-medium">Umsatz</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {report.top_items.map((i) => (
                <tr key={i.name}>
                  <td className="py-2 text-neutral-900">{i.name}</td>
                  <td className="py-2 text-right tabular-nums">{i.quantity}</td>
                  <td className="py-2 text-right tabular-nums">{euro(i.revenue_cents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
