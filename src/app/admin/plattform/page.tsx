import type { Metadata } from "next";
import { Suspense } from "react";
import { CreateRestaurant, LeadsList, RestaurantsTable, TeamPanel, type RestaurantRow } from "@/components/admin/PlatformPanels";
import { PageHeader } from "@/components/admin/ui";
import { monthRange, todayBerlin } from "@/lib/admin/stats";
import { requirePlatform } from "@/lib/auth/session";
import { BRAND } from "@/lib/brand";
import { check, db } from "@/lib/data/supabase-client";
import type { Lead } from "@/lib/types";
import { logout } from "../auth-actions";

export const metadata: Metadata = { title: "Plattform", robots: { index: false } };

export default function PlatformPage() {
  return (
    <div className="min-h-dvh bg-neutral-100 p-4 sm:p-8">
      <div className="mx-auto max-w-6xl">
        <Suspense fallback={<p className="text-neutral-500">Lädt …</p>}>
          <Content />
        </Suspense>
      </div>
    </div>
  );
}

async function Content() {
  const me = await requirePlatform();
  const { from, to } = monthRange(todayBerlin().slice(0, 7));
  const [restaurants, users, orders, leads] = await Promise.all([
    db().from("restaurants").select("id, name, slug, city, is_active, custom_domain").order("created_at"),
    db().from("app_users").select("id, email, name, role, restaurant_id, last_login_at").order("created_at"),
    db().from("orders").select("restaurant_id, total_cents, status").gte("created_at", from.toISOString()).lt("created_at", to.toISOString()).limit(50000),
    db().from("leads").select("*").order("created_at", { ascending: false }).limit(200),
  ]).then((rs) => rs.map((r) => check(r) ?? []));

  type U = { id: string; email: string; name: string | null; role: string; restaurant_id: string | null; last_login_at: string | null };
  type O = { restaurant_id: string; total_cents: number; status: string };
  const rows: RestaurantRow[] = (restaurants as Omit<RestaurantRow, "month_orders" | "month_revenue_cents" | "owners">[]).map((r) => {
    const own = (orders as O[]).filter((o) => o.restaurant_id === r.id && o.status !== "rejected");
    return {
      ...r,
      month_orders: own.length,
      month_revenue_cents: own.reduce((s, o) => s + o.total_cents, 0),
      owners: (users as U[]).filter((u) => u.restaurant_id === r.id),
    };
  });
  const team = (users as U[]).filter((u) => u.role === "platform");
  const newLeads = (leads as Lead[]).filter((l) => l.status === "neu").length;

  return (
    <>
      <PageHeader
        title={`${BRAND.name} – Plattform`}
        description={`Angemeldet als ${me.email}`}
        actions={
          <>
            <CreateRestaurant templates={rows.map((r) => ({ id: r.id, name: r.name }))} />
            <form action={logout}>
              <button className="rounded-lg px-3.5 py-2 text-sm font-semibold text-neutral-600 hover:bg-neutral-200">Abmelden</button>
            </form>
          </>
        }
      />
      <h2 className="mb-2 text-lg font-bold text-neutral-900">Restaurants ({rows.length})</h2>
      <RestaurantsTable rows={rows} />
      <h2 className="mb-2 mt-8 text-lg font-bold text-neutral-900">Vorschau-Anfragen {newLeads > 0 && `(${newLeads} neu)`}</h2>
      <LeadsList leads={leads as Lead[]} />
      <h2 className="mb-2 mt-8 text-lg font-bold text-neutral-900">Team</h2>
      <TeamPanel team={team} />
    </>
  );
}
