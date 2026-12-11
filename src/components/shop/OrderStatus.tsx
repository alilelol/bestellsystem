"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { euro } from "@/lib/money";
import type { OrderItemOption, OrderStatus as Status, OrderType, PaymentMethod } from "@/lib/types";

type Info = {
  number: number;
  status: Status;
  type: OrderType;
  eta_minutes: number | null;
  accepted_at: string | null;
  reject_reason: string | null;
  total_cents: number;
  subtotal_cents: number;
  delivery_fee_cents: number;
  discount_cents: number;
  promotion_titles: string[];
  payment_method: PaymentMethod;
  items: { name: string; quantity: number; options: OrderItemOption[]; line_total_cents: number }[];
};

type Props = {
  orderId: string;
  shopKey: string;
  restaurantName: string;
  restaurantPhone: string;
  brand: string;
  backHref: string;
};

const clock = (iso: string, plusMinutes: number) =>
  new Date(new Date(iso).getTime() + plusMinutes * 60_000).toLocaleTimeString("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Berlin",
  });

/** Customer's confirmation page. Polls every 5 seconds until the restaurant has answered. */
export function OrderStatus({ orderId, shopKey, restaurantName, restaurantPhone, brand, backHref }: Props) {
  const [info, setInfo] = useState<Info | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const load = async () => {
      try {
        const res = await fetch(`/api/orders/${orderId}?shop=${encodeURIComponent(shopKey)}`, { cache: "no-store" });
        if (res.status === 404) return setMissing(true);
        const data = (await res.json()) as Info;
        if (stop) return;
        setInfo(data);
        if (data.status === "rejected" || data.status === "done") return;
      } catch {
        /* retry */
      }
      if (!stop) timer = setTimeout(load, 5000);
    };
    load();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [orderId, shopKey]);

  const phoneHref = `tel:${restaurantPhone.replace(/\s/g, "")}`;

  if (missing) {
    return (
      <Shell brand={brand}>
        <p className="text-neutral-700">Diese Bestellung wurde nicht gefunden.</p>
      </Shell>
    );
  }
  if (!info) return <Shell brand={brand}><p className="text-neutral-500">Lädt …</p></Shell>;

  const headline =
    info.status === "new"
      ? "Bestellung gesendet"
      : info.status === "rejected"
        ? "Bestellung abgelehnt"
        : info.status === "done"
          ? "Erledigt – guten Appetit!"
          : info.status === "on_the_way"
            ? "Dein Essen ist unterwegs"
            : "Bestellung angenommen";

  return (
    <Shell brand={brand}>
      <p className="text-sm font-medium text-neutral-500">
        {restaurantName} · Bestellung Nr. {info.number}
      </p>
      <h1 className="mt-1 text-2xl font-extrabold text-neutral-900">{headline}</h1>

      <div className="mt-4 rounded-2xl bg-neutral-50 p-4 text-neutral-800">
        {info.status === "new" && (
          <p className="flex items-center gap-3">
            <span className="h-3 w-3 animate-pulse rounded-full bg-amber-500" />
            Warte auf Bestätigung durch das Restaurant …
          </p>
        )}
        {(info.status === "accepted" || info.status === "on_the_way") && info.eta_minutes && info.accepted_at && (
          <p>
            {info.type === "delivery" ? "Voraussichtliche Lieferung" : "Abholbereit"} um{" "}
            <strong className="text-xl">{clock(info.accepted_at, info.eta_minutes)} Uhr</strong>
          </p>
        )}
        {info.status === "rejected" && (
          <p>
            {info.reject_reason ? `Grund: ${info.reject_reason}. ` : ""}Bei Fragen ruf bitte direkt an: {" "}
            <a className="font-semibold underline" href={phoneHref}>{restaurantPhone}</a>
          </p>
        )}
        {info.status === "done" && <p>Danke für deine Bestellung!</p>}
      </div>

      <ul className="mt-6 divide-y divide-neutral-100 text-sm">
        {info.items.map((i, idx) => (
          <li key={idx} className="flex justify-between gap-3 py-2">
            <span>
              <span className="font-medium text-neutral-900">
                {i.quantity}× {i.name}
              </span>
              {i.options.length > 0 && <span className="block text-xs text-neutral-500">{i.options.map((o) => o.name).join(", ")}</span>}
            </span>
            <span className="text-neutral-900">{euro(i.line_total_cents)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-2 space-y-1 border-t border-neutral-200 pt-3 text-sm text-neutral-700">
        {info.discount_cents > 0 && (
          <div className="flex justify-between text-green-700">
            <span>Rabatt</span>
            <span>−{euro(info.discount_cents)}</span>
          </div>
        )}
        {info.promotion_titles.length > 0 && <p className="text-xs text-green-700">🎁 {info.promotion_titles.join(" · ")}</p>}
        {info.type === "delivery" && (
          <div className="flex justify-between">
            <span>Liefergebühr</span>
            <span>{info.delivery_fee_cents ? euro(info.delivery_fee_cents) : "kostenlos"}</span>
          </div>
        )}
        <div className="flex justify-between text-base font-bold text-neutral-900">
          <span>Gesamt</span>
          <span>{euro(info.total_cents)}</span>
        </div>
        <p className="text-xs text-neutral-500">
          Bezahlung: {info.payment_method === "cash" ? "bar" : info.payment_method === "card_on_delivery" ? "mit Karte" : "online"}
          {info.type === "delivery" ? " bei Lieferung" : " bei Abholung"}
        </p>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <a href={phoneHref} className="rounded-full border border-neutral-300 px-5 py-3 font-semibold text-neutral-800">
          Restaurant anrufen
        </a>
        <Link href={backHref} className="rounded-full bg-[var(--brand)] px-5 py-3 font-semibold text-white">
          Zur Speisekarte
        </Link>
      </div>
    </Shell>
  );
}

function Shell({ brand, children }: { brand: string; children: React.ReactNode }) {
  return (
    <div style={{ ["--brand" as string]: brand }} className="min-h-dvh bg-neutral-100 px-4 py-10">
      <div className="mx-auto max-w-lg rounded-3xl bg-white p-6 shadow-sm ring-1 ring-neutral-200">{children}</div>
    </div>
  );
}
