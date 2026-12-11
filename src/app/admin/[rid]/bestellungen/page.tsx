import Link from "next/link";
import { Suspense } from "react";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import { berlinMidnight, ordersBetween, todayBerlin } from "@/lib/admin/stats";
import { requireRestaurant } from "@/lib/auth/session";
import { euro } from "@/lib/money";
import type { OrderStatus } from "@/lib/types";

type Props = { params: Promise<{ rid: string }>; searchParams: Promise<{ tag?: string }> };

const STATUS: Record<OrderStatus, { label: string; tone: "neutral" | "green" | "red" | "amber" | "blue" }> = {
  new: { label: "neu", tone: "red" },
  accepted: { label: "angenommen", tone: "amber" },
  on_the_way: { label: "unterwegs", tone: "blue" },
  done: { label: "erledigt", tone: "green" },
  rejected: { label: "abgelehnt", tone: "neutral" },
};

const addDays = (date: string, n: number) => {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const dayLabel = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const time = (iso: string) => new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });

export default function OrdersPage(props: Props) {
  return (
    <>
      <PageHeader title="Bestellungen" description="Alle Bestellungen eines Tages. Live-Bearbeitung läuft auf dem Küchen-Tablet." />
      <Suspense fallback={<p className="text-neutral-500">Lädt …</p>}>
        <Content {...props} />
      </Suspense>
    </>
  );
}

async function Content({ params, searchParams }: Props) {
  const { rid } = await params;
  await requireRestaurant(rid);
  const today = todayBerlin();
  const requested = (await searchParams).tag;
  const day = requested && /^\d{4}-\d{2}-\d{2}$/.test(requested) && requested <= today ? requested : today;
  const orders = await ordersBetween(rid, berlinMidnight(day), berlinMidnight(addDays(day, 1)));
  const valid = orders.filter((o) => o.status !== "rejected");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Link href={`?tag=${addDays(day, -1)}`} className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm font-semibold hover:bg-neutral-50">←</Link>
        <p className="min-w-56 text-center font-semibold text-neutral-900">{dayLabel(day)}</p>
        {day < today && (
          <Link href={`?tag=${addDays(day, 1)}`} className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm font-semibold hover:bg-neutral-50">→</Link>
        )}
        {day !== today && (
          <Link href="?" className="text-sm font-semibold text-neutral-600 underline">Heute</Link>
        )}
        <p className="ml-auto text-sm text-neutral-600">
          {valid.length} Bestellungen · {euro(valid.reduce((s, o) => s + o.total_cents, 0))}
        </p>
        <a href={`/admin/${rid}/export?monat=${day.slice(0, 7)}`} className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm font-semibold hover:bg-neutral-50">
          Monat als Excel-Liste (CSV)
        </a>
      </div>

      {orders.length === 0 ? (
        <Card><p className="text-neutral-500">Keine Bestellungen an diesem Tag.</p></Card>
      ) : (
        <div className="space-y-2">
          {orders.map((o) => (
            <details key={o.id} className="group rounded-xl bg-white shadow-sm ring-1 ring-neutral-200">
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 px-4 py-3">
                <span className="w-12 font-bold tabular-nums text-neutral-900">#{o.number}</span>
                <span className="w-14 text-sm tabular-nums text-neutral-600">{time(o.created_at)}</span>
                <Badge tone={STATUS[o.status].tone}>{STATUS[o.status].label}</Badge>
                <span className="text-sm text-neutral-600">{o.type === "delivery" ? "Lieferung" : "Abholung"}</span>
                <span className="min-w-0 flex-1 truncate text-sm text-neutral-900">{o.customer_name}</span>
                <span className="font-semibold tabular-nums text-neutral-900">{euro(o.total_cents)}</span>
              </summary>
              <div className="grid gap-4 border-t border-neutral-100 px-4 py-3 text-sm sm:grid-cols-2">
                <ul className="space-y-1">
                  {o.items.map((i) => (
                    <li key={i.id} className="flex justify-between gap-3">
                      <span>
                        {i.quantity}× {i.name}
                        {i.options.length > 0 && <span className="block text-xs text-neutral-500">{i.options.map((x) => x.name).join(", ")}</span>}
                        {i.note && <span className="block text-xs italic text-neutral-500">„{i.note}“</span>}
                      </span>
                      <span className="tabular-nums">{euro(i.line_total_cents)}</span>
                    </li>
                  ))}
                  {o.discount_cents > 0 && (
                    <li className="flex justify-between text-green-700"><span>Rabatt ({o.promotion_titles.join(", ")})</span><span>−{euro(o.discount_cents)}</span></li>
                  )}
                  {o.type === "delivery" && (
                    <li className="flex justify-between text-neutral-600"><span>Liefergebühr</span><span>{euro(o.delivery_fee_cents)}</span></li>
                  )}
                </ul>
                <div className="space-y-1 text-neutral-700">
                  <p><a className="underline" href={`tel:${o.customer_phone}`}>{o.customer_phone}</a>{o.customer_email && ` · ${o.customer_email}`}</p>
                  {o.type === "delivery" && <p>{o.street} {o.house_number}, {o.postcode} {o.city}{o.address_note && ` (${o.address_note})`}</p>}
                  {o.order_note && <p>Hinweis: {o.order_note}</p>}
                  <p>Bezahlung: {o.payment_method === "online" ? "online" : "bar"}{o.eta_minutes ? ` · zugesagt ${o.eta_minutes} Min.` : ""}</p>
                  {o.reject_reason && <p className="text-red-700">Abgelehnt: {o.reject_reason}</p>}
                </div>
              </div>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
