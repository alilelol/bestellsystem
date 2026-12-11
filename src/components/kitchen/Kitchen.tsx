"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { euro } from "@/lib/money";
import type { OrderWithItems } from "@/lib/types";
import { Alarm } from "./alarm";

type Props = { token: string; restaurantName: string };

const ETA_DELIVERY = [30, 45, 60, 75, 90];
const ETA_PICKUP = [10, 15, 20, 30, 45];
const REJECT_REASONS = ["Zu viel los", "Liefergebiet zu weit", "Artikel ausverkauft", "Wir schließen gleich"];

const time = (iso: string) =>
  new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });

const addMinutes = (iso: string, m: number) => new Date(new Date(iso).getTime() + m * 60_000).toISOString();

export function Kitchen({ token, restaurantName }: Props) {
  const [started, setStarted] = useState(false);
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [paused, setPaused] = useState(false);
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const alarm = useRef<Alarm | null>(null);
  const wakeLock = useRef<WakeLockSentinel | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/kitchen/${token}/orders`, { cache: "no-store" });
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { orders: OrderWithItems[]; paused: boolean };
      setOrders(data.orders);
      setPaused(data.paused);
      setOffline(false);
    } catch {
      setOffline(true);
    }
  }, [token]);

  // Poll every 4 seconds once started (the first load is triggered by the start button).
  useEffect(() => {
    if (!started) return;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [started, load]);

  // Keep the screen on while the kitchen view is open.
  useEffect(() => {
    if (!started) return;
    const lock = async () => {
      try {
        wakeLock.current = await navigator.wakeLock?.request("screen");
      } catch {
        /* not supported or denied */
      }
    };
    lock();
    const onVisible = () => document.visibilityState === "visible" && lock();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      void wakeLock.current?.release();
    };
  }, [started]);

  const fresh = useMemo(() => orders.filter((o) => o.status === "new").sort((a, b) => a.created_at.localeCompare(b.created_at)), [orders]);
  const active = useMemo(
    () => orders.filter((o) => o.status === "accepted" || o.status === "on_the_way").sort((a, b) => a.created_at.localeCompare(b.created_at)),
    [orders],
  );
  const finished = useMemo(() => orders.filter((o) => o.status === "done" || o.status === "rejected"), [orders]);

  // Ring while there are unanswered orders.
  useEffect(() => {
    if (!alarm.current) return;
    if (fresh.length > 0) alarm.current.start();
    else alarm.current.stop();
  }, [fresh.length]);

  useEffect(() => () => alarm.current?.stop(), []);

  const act = async (id: string, body: object) => {
    setBusy(id);
    try {
      const res = await fetch(`/api/kitchen/${token}/orders/${id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!data.ok) setMessage(data.error ?? "Fehler");
      await load();
    } catch {
      setMessage("Keine Verbindung – bitte nochmal tippen.");
    } finally {
      setBusy(null);
    }
  };

  const togglePause = async () => {
    const res = await fetch(`/api/kitchen/${token}/pause`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ paused: !paused }),
    }).catch(() => null);
    if (res?.ok) setPaused(!paused);
  };

  if (!started) {
    return (
      <div className="grid min-h-dvh place-items-center bg-neutral-900 p-6 text-white">
        <div className="max-w-md text-center">
          <h1 className="text-3xl font-extrabold">{restaurantName}</h1>
          <p className="mt-2 text-neutral-300">Küchen-Ansicht. Tippe auf Start, damit der Alarm bei neuen Bestellungen klingeln kann.</p>
          <button
            onClick={() => {
              alarm.current = new Alarm();
              alarm.current.unlock();
              alarm.current.test();
              setStarted(true);
              void load();
            }}
            className="mt-8 w-full rounded-2xl bg-green-500 px-8 py-6 text-2xl font-bold text-white"
          >
            Küche starten
          </button>
          <p className="mt-4 text-sm text-neutral-400">Du solltest jetzt einen Testton hören. Lautstärke am Tablet auf Maximum stellen.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-neutral-100">
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 bg-neutral-900 px-4 py-3 text-white print:hidden">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-bold">{restaurantName}</h1>
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ${offline ? "bg-red-600" : "bg-green-600"}`}>
            {offline ? "Keine Verbindung!" : "Online"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => alarm.current?.test()} className="rounded-xl bg-white/10 px-4 py-2 text-sm font-semibold">
            Ton testen
          </button>
          <button
            onClick={togglePause}
            className={`rounded-xl px-4 py-2 text-sm font-bold ${paused ? "bg-amber-500 text-neutral-900" : "bg-white/10 text-white"}`}
          >
            {paused ? "Pausiert – fortsetzen" : "Bestellungen pausieren"}
          </button>
        </div>
      </header>

      {message && (
        <div className="mx-4 mt-4 flex items-center justify-between rounded-xl bg-red-100 p-4 text-red-800 print:hidden">
          <span>{message}</span>
          <button onClick={() => setMessage(null)} className="font-bold">OK</button>
        </div>
      )}

      <div className="grid gap-6 p-4 xl:grid-cols-2 print:hidden">
        <section>
          <h2 className="mb-3 text-xl font-extrabold text-neutral-900">
            Neu {fresh.length > 0 && <span className="ml-1 rounded-full bg-red-600 px-2.5 py-0.5 text-white">{fresh.length}</span>}
          </h2>
          {fresh.length === 0 && <p className="rounded-2xl bg-white p-6 text-neutral-500">Keine neuen Bestellungen.</p>}
          <div className="space-y-4">
            {fresh.map((o) => (
              <NewOrderCard key={o.id} order={o} busy={busy === o.id} onAct={(body) => act(o.id, body)} />
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-extrabold text-neutral-900">In Arbeit</h2>
          {active.length === 0 && <p className="rounded-2xl bg-white p-6 text-neutral-500">Nichts in Arbeit.</p>}
          <div className="space-y-4">
            {active.map((o) => (
              <ActiveOrderCard key={o.id} order={o} busy={busy === o.id} onAct={(body) => act(o.id, body)} />
            ))}
          </div>

          <button onClick={() => setShowDone((s) => !s)} className="mt-6 text-sm font-semibold text-neutral-600 underline">
            {showDone ? "Erledigte ausblenden" : `Erledigte & abgelehnte anzeigen (${finished.length})`}
          </button>
          {showDone && (
            <ul className="mt-3 divide-y divide-neutral-200 rounded-2xl bg-white text-sm">
              {finished.map((o) => (
                <li key={o.id} className="flex justify-between gap-3 p-3">
                  <span>
                    #{o.number} · {time(o.created_at)} · {o.customer_name}
                  </span>
                  <span className={o.status === "rejected" ? "text-red-600" : "text-green-700"}>
                    {o.status === "rejected" ? "abgelehnt" : "erledigt"} · {euro(o.total_cents)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function OrderDetails({ order }: { order: OrderWithItems }) {
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-2xl font-extrabold text-neutral-900">
          #{order.number}{" "}
          <span className={`ml-1 rounded-lg px-2 py-0.5 text-base ${order.type === "delivery" ? "bg-blue-100 text-blue-800" : "bg-purple-100 text-purple-800"}`}>
            {order.type === "delivery" ? "Lieferung" : "Abholung"}
          </span>
        </p>
        <p className="text-sm text-neutral-500">eingegangen {time(order.created_at)}</p>
      </div>

      <ul className="mt-3 space-y-2">
        {order.items.map((i) => (
          <li key={i.id} className="text-lg leading-snug text-neutral-900">
            <span className="font-bold">{i.quantity}×</span> {i.name}
            {i.options.length > 0 && <span className="block pl-7 text-base text-neutral-600">{i.options.map((o) => o.name).join(", ")}</span>}
            {i.note && <span className="block pl-7 text-base font-semibold text-red-700">„{i.note}“</span>}
          </li>
        ))}
      </ul>
      {order.order_note && <p className="mt-3 rounded-lg bg-yellow-100 p-2 font-semibold text-yellow-900">Hinweis: {order.order_note}</p>}
      {(order.promotion_titles ?? []).length > 0 && (
        <p className="mt-2 text-sm font-semibold text-green-700">
          🎁 {order.promotion_titles.join(" · ")}
          {order.discount_cents > 0 && ` (−${euro(order.discount_cents)})`}
        </p>
      )}

      <div className="mt-3 grid gap-1 border-t border-neutral-200 pt-3 text-neutral-800">
        <p className="font-semibold">
          {order.customer_name} · <a href={`tel:${order.customer_phone}`} className="underline">{order.customer_phone}</a>
        </p>
        {order.type === "delivery" && (
          <p>
            {order.street} {order.house_number}, {order.postcode} {order.city}
            {order.address_note && <span className="block text-sm text-neutral-600">{order.address_note}</span>}
          </p>
        )}
        <p className="font-bold">
          {euro(order.total_cents)} ·{" "}
          {order.payment_method === "cash" ? "BAR" : order.payment_method === "card_on_delivery" ? "KARTE" : "ONLINE BEZAHLT"}
        </p>
      </div>
    </>
  );
}

function NewOrderCard({ order, busy, onAct }: { order: OrderWithItems; busy: boolean; onAct: (body: object) => void }) {
  const [rejecting, setRejecting] = useState(false);
  const etas = order.type === "delivery" ? ETA_DELIVERY : ETA_PICKUP;
  return (
    <article className="rounded-2xl border-4 border-red-500 bg-white p-4 shadow-lg">
      <OrderDetails order={order} />
      {!rejecting ? (
        <>
          <p className="mt-4 text-sm font-semibold text-neutral-600">Annehmen – fertig in … Minuten:</p>
          <div className="mt-2 grid grid-cols-5 gap-2">
            {etas.map((m) => (
              <button
                key={m}
                disabled={busy}
                onClick={() => onAct({ action: "accept", eta_minutes: m })}
                className="rounded-xl bg-green-600 py-4 text-xl font-bold text-white disabled:opacity-50"
              >
                {m}
              </button>
            ))}
          </div>
          <button disabled={busy} onClick={() => setRejecting(true)} className="mt-2 w-full rounded-xl border-2 border-neutral-300 py-3 font-semibold text-neutral-700">
            Ablehnen
          </button>
        </>
      ) : (
        <>
          <p className="mt-4 text-sm font-semibold text-neutral-600">Grund für die Ablehnung:</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {REJECT_REASONS.map((r) => (
              <button key={r} disabled={busy} onClick={() => onAct({ action: "reject", reason: r })} className="rounded-xl bg-red-600 py-3 font-semibold text-white">
                {r}
              </button>
            ))}
          </div>
          <button onClick={() => setRejecting(false)} className="mt-2 w-full py-2 text-sm font-semibold text-neutral-600 underline">
            Abbrechen
          </button>
        </>
      )}
    </article>
  );
}

function ActiveOrderCard({ order, busy, onAct }: { order: OrderWithItems; busy: boolean; onAct: (body: object) => void }) {
  const due = order.accepted_at && order.eta_minutes ? time(addMinutes(order.accepted_at, order.eta_minutes)) : null;
  const driverUrl = typeof window === "undefined" ? "" : `${window.location.origin}/fahrer/${order.driver_token}`;
  const share = async () => {
    const text = `Lieferung #${order.number}: ${order.street} ${order.house_number}, ${order.postcode} ${order.city} – ${driverUrl}`;
    try {
      if (navigator.share) await navigator.share({ title: `Lieferung #${order.number}`, text, url: driverUrl });
      else window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
    } catch {
      /* cancelled */
    }
  };
  return (
    <article className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-neutral-200">
      {due && (
        <p className="mb-2 inline-block rounded-lg bg-neutral-900 px-3 py-1 text-lg font-bold text-white">
          {order.type === "delivery" ? "Lieferung bis" : "Abholbereit"} {due}
          {order.status === "on_the_way" && " · unterwegs"}
        </p>
      )}
      <OrderDetails order={order} />
      <div className="mt-4 grid grid-cols-2 gap-2">
        {order.type === "delivery" && (
          <button onClick={share} className="rounded-xl border-2 border-blue-600 py-3 font-semibold text-blue-700">
            Fahrer-Link senden
          </button>
        )}
        <button onClick={() => printReceipt(order)} className="rounded-xl border-2 border-neutral-300 py-3 font-semibold text-neutral-700">
          Bon drucken
        </button>
        {order.type === "delivery" && order.status === "accepted" && (
          <button disabled={busy} onClick={() => onAct({ action: "on_the_way" })} className="rounded-xl bg-blue-600 py-3 font-bold text-white">
            Unterwegs
          </button>
        )}
        <button disabled={busy} onClick={() => onAct({ action: "done" })} className="rounded-xl bg-neutral-900 py-3 font-bold text-white">
          {order.type === "delivery" ? "Zugestellt" : "Abgeholt"}
        </button>
      </div>
    </article>
  );
}

/** Prints a simple 80 mm receipt through the tablet's normal print dialog. */
function printReceipt(order: OrderWithItems) {
  const w = window.open("", "_blank", "width=380,height=600");
  if (!w) return;
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const lines = order.items
    .map(
      (i) =>
        `<tr><td>${i.quantity}×</td><td>${esc(i.name)}${i.options.length ? `<br><small>${esc(i.options.map((o) => o.name).join(", "))}</small>` : ""}${
          i.note ? `<br><b>${esc(i.note)}</b>` : ""
        }</td><td style="text-align:right">${euro(i.line_total_cents)}</td></tr>`,
    )
    .join("");
  w.document.write(`<!doctype html><html><head><title>#${order.number}</title><style>
    body{font-family:monospace;width:72mm;margin:0;padding:4mm;font-size:13px}
    h1{font-size:22px;margin:0}table{width:100%;border-collapse:collapse}td{vertical-align:top;padding:2px 0}
    hr{border:0;border-top:1px dashed #000}
  </style></head><body>
    <h1>#${order.number} ${order.type === "delivery" ? "LIEFERUNG" : "ABHOLUNG"}</h1>
    <div>${time(order.created_at)} Uhr</div><hr>
    <table>${lines}</table><hr>
    ${order.order_note ? `<b>Hinweis: ${esc(order.order_note)}</b><hr>` : ""}
    ${order.discount_cents > 0 ? `<div>Rabatt: -${euro(order.discount_cents)}</div>` : ""}
    ${order.type === "delivery" ? `<div>Liefergebühr: ${euro(order.delivery_fee_cents)}</div><hr>` : ""}
    <div>${esc(order.customer_name)}<br>${esc(order.customer_phone)}</div>
    ${order.type === "delivery" ? `<div>${esc(`${order.street} ${order.house_number}`)}<br>${esc(`${order.postcode} ${order.city}`)}${order.address_note ? `<br>${esc(order.address_note)}` : ""}</div>` : ""}
    <hr><b>Gesamt ${euro(order.total_cents)} – ${order.payment_method === "cash" ? "BAR" : order.payment_method === "card_on_delivery" ? "KARTE" : "BEZAHLT"}</b>
    <script>window.onload=()=>{window.print();setTimeout(()=>window.close(),500)}</script>
  </body></html>`);
  w.document.close();
}
