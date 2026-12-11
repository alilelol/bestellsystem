import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { DriverDone } from "@/components/kitchen/DriverDone";
import { store } from "@/lib/data";
import { euro } from "@/lib/money";

export const metadata: Metadata = { title: "Lieferung", robots: { index: false } };

type Params = { params: Promise<{ token: string }> };

/** What the driver opens on their own phone: address, phone, map, amount to collect. */
export default function DriverPage({ params }: Params) {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center text-neutral-500">Lädt …</div>}>
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: Params) {
  const { token } = await params;
  await io();
  const found = await store.getOrderByDriverToken(token);
  if (!found || found.order.type !== "delivery") {
    return <div className="grid min-h-dvh place-items-center p-6 text-lg text-neutral-700">Lieferung nicht gefunden.</div>;
  }
  const { order, restaurant } = found;
  const address = `${order.street} ${order.house_number}, ${order.postcode} ${order.city}`;
  const maps = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;

  return (
    <div className="min-h-dvh bg-neutral-100 p-4">
      <div className="mx-auto max-w-md space-y-4">
        <p className="text-sm font-medium text-neutral-500">{restaurant.name}</p>
        <h1 className="text-3xl font-extrabold text-neutral-900">Lieferung #{order.number}</h1>

        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-neutral-200">
          <p className="text-xl font-bold text-neutral-900">{order.customer_name}</p>
          <p className="mt-1 text-lg text-neutral-800">{address}</p>
          {order.address_note && <p className="mt-2 rounded-lg bg-yellow-100 p-2 font-semibold text-yellow-900">{order.address_note}</p>}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <a href={maps} target="_blank" rel="noreferrer" className="rounded-xl bg-blue-600 py-4 text-center font-bold text-white">
              Navigation
            </a>
            <a href={`tel:${order.customer_phone.replace(/\s/g, "")}`} className="rounded-xl border-2 border-neutral-300 py-4 text-center font-bold text-neutral-800">
              Anrufen
            </a>
          </div>
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-neutral-200">
          <p className="text-sm font-semibold text-neutral-500">Zu kassieren</p>
          <p className="text-3xl font-extrabold text-neutral-900">
            {order.payment_method === "online" ? "Bereits bezahlt" : euro(order.total_cents)}
          </p>
          {order.payment_method !== "online" && (
            <p className="mt-1 font-semibold text-neutral-700">{order.payment_method === "cash" ? "Barzahlung" : "Kartenzahlung (Terminal mitnehmen!)"}</p>
          )}
          <ul className="mt-4 space-y-1 text-neutral-800">
            {order.items.map((i) => (
              <li key={i.id}>
                {i.quantity}× {i.name}
              </li>
            ))}
          </ul>
        </section>

        <DriverDone token={token} initiallyDone={order.status === "done"} />
      </div>
    </div>
  );
}
