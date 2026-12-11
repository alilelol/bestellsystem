import "server-only";
import { check, db } from "../data/supabase-client";
import type { OrderWithItems } from "../types";

/** UTC instant of midnight in Berlin on the given date ("2026-12-01"). Handles summer/winter time. */
export function berlinMidnight(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d, 0, 0);
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", hour: "2-digit", hourCycle: "h23" }).format(new Date(guess)),
  );
  return new Date(guess - hour * 3600_000);
}

export function berlinParts(iso: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    weekday: "short",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    hour: Number(get("hour")),
    weekday: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(get("weekday")) + 1,
  };
}

export const todayBerlin = () => berlinParts(new Date().toISOString()).date;

export function monthRange(month: string): { from: Date; to: Date } {
  const [y, m] = month.split("-").map(Number);
  const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
  return { from: berlinMidnight(`${month}-01`), to: berlinMidnight(next) };
}

export async function ordersBetween(rid: string, from: Date, to: Date): Promise<OrderWithItems[]> {
  return (check(
    await db()
      .from("orders")
      .select("*, items:order_items(*)")
      .eq("restaurant_id", rid)
      .gte("created_at", from.toISOString())
      .lt("created_at", to.toISOString())
      .order("created_at", { ascending: false })
      .limit(5000),
  ) ?? []) as OrderWithItems[];
}

export type Report = {
  orders: number;
  revenue_cents: number;
  average_cents: number;
  delivery_share: number; // 0..1
  rejected: number;
  saved_vs_platform_cents: number; // 13 % commission that Lieferando would have taken
  top_items: { name: string; quantity: number; revenue_cents: number }[];
  by_hour: number[]; // 24 buckets
  by_weekday: number[]; // 7 buckets, Monday first
  customers: number; // distinct phone numbers
};

/** Monthly report; rejected orders don't count as revenue. */
export function buildReport(all: OrderWithItems[]): Report {
  const orders = all.filter((o) => o.status !== "rejected");
  const revenue = orders.reduce((s, o) => s + o.total_cents, 0);
  const items = new Map<string, { quantity: number; revenue_cents: number }>();
  const byHour = Array(24).fill(0);
  const byWeekday = Array(7).fill(0);
  const phones = new Set<string>();
  for (const o of orders) {
    const p = berlinParts(o.created_at);
    byHour[p.hour]++;
    byWeekday[p.weekday - 1]++;
    if (o.customer_phone_digits) phones.add(o.customer_phone_digits);
    for (const i of o.items) {
      if (i.unit_price_cents === 0) continue; // free promo items
      const key = i.name.replace(/^\d+\.\s*/, "");
      const cur = items.get(key) ?? { quantity: 0, revenue_cents: 0 };
      cur.quantity += i.quantity;
      cur.revenue_cents += i.line_total_cents;
      items.set(key, cur);
    }
  }
  return {
    orders: orders.length,
    revenue_cents: revenue,
    average_cents: orders.length ? Math.round(revenue / orders.length) : 0,
    delivery_share: orders.length ? orders.filter((o) => o.type === "delivery").length / orders.length : 0,
    rejected: all.length - orders.length,
    saved_vs_platform_cents: Math.round(revenue * 0.13),
    top_items: [...items.entries()]
      .map(([name, v]) => ({ name, ...v }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 8),
    by_hour: byHour,
    by_weekday: byWeekday,
    customers: phones.size,
  };
}
