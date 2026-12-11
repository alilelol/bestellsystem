import { monthRange, ordersBetween, todayBerlin } from "@/lib/admin/stats";
import { requireRestaurant } from "@/lib/auth/session";

const STATUS: Record<string, string> = { new: "neu", accepted: "angenommen", on_the_way: "unterwegs", done: "erledigt", rejected: "abgelehnt" };
const money = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");
const cell = (v: string | number | null) => {
  const s = v === null ? "" : String(v);
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Monthly order list as CSV (semicolons, for Excel and the tax adviser). */
export async function GET(request: Request, { params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { restaurant } = await requireRestaurant(rid);
  const requested = new URL(request.url).searchParams.get("monat") ?? "";
  const month = /^\d{4}-\d{2}$/.test(requested) ? requested : todayBerlin().slice(0, 7);
  const { from, to } = monthRange(month);
  const orders = (await ordersBetween(rid, from, to)).reverse();

  const header = ["Nr", "Datum", "Uhrzeit", "Status", "Art", "Kunde", "Telefon", "Adresse", "Artikel", "Zwischensumme", "Rabatt", "Liefergebühr", "Gesamt", "Zahlung"];
  const rows = orders.map((o) => {
    const d = new Date(o.created_at);
    return [
      o.number,
      d.toLocaleDateString("de-DE", { timeZone: "Europe/Berlin" }),
      d.toLocaleTimeString("de-DE", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit" }),
      STATUS[o.status] ?? o.status,
      o.type === "delivery" ? "Lieferung" : "Abholung",
      o.customer_name,
      o.customer_phone,
      o.type === "delivery" ? `${o.street} ${o.house_number}, ${o.postcode} ${o.city}` : "",
      o.items.map((i) => `${i.quantity}x ${i.name}`).join(", "),
      money(o.subtotal_cents),
      money(o.discount_cents ?? 0),
      money(o.delivery_fee_cents),
      money(o.total_cents),
      o.payment_method === "online" ? "online" : "bar",
    ];
  });
  const csv = "﻿" + [header, ...rows].map((r) => r.map(cell).join(";")).join("\r\n");
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="bestellungen-${restaurant.slug}-${month}.csv"`,
      "cache-control": "no-store",
    },
  });
}
