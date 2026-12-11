"use client";
import { useState } from "react";
import { euro } from "@/lib/money";
import type { PublicRestaurant } from "@/lib/types";
import type { OrderMode } from "./useCart";

type Props = {
  restaurant: PublicRestaurant;
  mode: OrderMode;
  postcode: string;
  totals: { subtotal: number; fee: number; total: number };
  submit: (data: CheckoutData) => Promise<string | null>; // returns an error message or null
  onBack: () => void;
};

export type CheckoutData = {
  name: string;
  phone: string;
  email: string;
  street: string;
  house_number: string;
  postcode: string;
  city: string;
  address_note: string;
  order_note: string;
  payment_method: "cash" | "card_on_delivery";
};

const SAVED_KEY = "checkout-details";

function loadSaved(): Partial<CheckoutData> {
  try {
    return JSON.parse(localStorage.getItem(SAVED_KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function Checkout({ restaurant, mode, postcode, totals, submit, onBack }: Props) {
  const [data, setData] = useState<CheckoutData>(() => {
    const saved = typeof window === "undefined" ? {} : loadSaved();
    return {
      name: saved.name ?? "",
      phone: saved.phone ?? "",
      email: saved.email ?? "",
      street: saved.street ?? "",
      house_number: saved.house_number ?? "",
      postcode: postcode || saved.postcode || "",
      city: saved.city ?? restaurant.city,
      address_note: saved.address_note ?? "",
      order_note: "",
      payment_method: restaurant.accepts_cash ? "cash" : "card_on_delivery",
    };
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (k: keyof CheckoutData) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setData((d) => ({ ...d, [k]: e.target.value }));

  const base = "rounded-xl border border-neutral-300 px-4 py-3 text-neutral-900 placeholder:text-neutral-400";
  const field = `${base} w-full`;

  return (
    <form
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { order_note, payment_method, ...remember } = data;
          localStorage.setItem(SAVED_KEY, JSON.stringify(remember));
        } catch {
          /* ignore */
        }
        const err = await submit(data);
        if (err) {
          setError(err);
          setBusy(false);
        }
      }}
    >
      <button type="button" onClick={onBack} className="text-sm font-medium text-neutral-600 hover:text-neutral-900">
        ← Zurück zum Warenkorb
      </button>

      <h2 className="text-xl font-bold text-neutral-900">{mode === "delivery" ? "Lieferadresse" : "Abholung"}</h2>

      <div className="space-y-3">
        <input required autoComplete="name" placeholder="Vor- und Nachname" value={data.name} onChange={set("name")} className={field} />
        <input required type="tel" autoComplete="tel" placeholder="Telefonnummer" value={data.phone} onChange={set("phone")} className={field} />
        <input type="email" autoComplete="email" placeholder="E-Mail (optional, für die Bestätigung)" value={data.email} onChange={set("email")} className={field} />

        {mode === "delivery" && (
          <>
            <div className="flex gap-3">
              <input required autoComplete="address-line1" placeholder="Straße" value={data.street} onChange={set("street")} className={`${base} min-w-0 flex-1`} />
              <input required placeholder="Nr." value={data.house_number} onChange={set("house_number")} className={`${base} w-24 shrink-0`} />
            </div>
            <div className="flex gap-3">
              <input required inputMode="numeric" pattern="\d{5}" autoComplete="postal-code" placeholder="PLZ" value={data.postcode} onChange={set("postcode")} className={`${base} w-28 shrink-0`} />
              <input required autoComplete="address-level2" placeholder="Ort" value={data.city} onChange={set("city")} className={`${base} min-w-0 flex-1`} />
            </div>
            <input placeholder="Hinweis für den Fahrer (z. B. 3. Etage, Klingel defekt)" value={data.address_note} onChange={set("address_note")} className={field} />
          </>
        )}

        <textarea placeholder="Anmerkung zur Bestellung (optional)" value={data.order_note} onChange={set("order_note")} rows={2} maxLength={300} className={field} />
      </div>

      <fieldset>
        <legend className="mb-2 font-semibold text-neutral-900">Bezahlung</legend>
        <div className="space-y-2">
          {restaurant.accepts_cash && (
            <PayOption
              checked={data.payment_method === "cash"}
              onChange={() => setData((d) => ({ ...d, payment_method: "cash" }))}
              label={mode === "delivery" ? "Bar bei Lieferung" : "Bar bei Abholung"}
            />
          )}
          {restaurant.accepts_card_on_delivery && (
            <PayOption
              checked={data.payment_method === "card_on_delivery"}
              onChange={() => setData((d) => ({ ...d, payment_method: "card_on_delivery" }))}
              label={mode === "delivery" ? "Karte bei Lieferung (EC / Kreditkarte)" : "Karte bei Abholung"}
            />
          )}
        </div>
      </fieldset>

      <div className="space-y-1 rounded-xl bg-neutral-50 p-4 text-sm text-neutral-700">
        <Row label="Zwischensumme" value={euro(totals.subtotal)} />
        {mode === "delivery" && <Row label="Liefergebühr" value={totals.fee ? euro(totals.fee) : "kostenlos"} />}
        <div className="flex justify-between pt-1 text-base font-bold text-neutral-900">
          <span>Gesamt</span>
          <span>{euro(totals.total)}</span>
        </div>
      </div>

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <button disabled={busy} className="w-full rounded-full bg-[var(--brand)] px-5 py-4 text-lg font-semibold text-white disabled:opacity-50">
        {busy ? "Wird gesendet …" : `Jetzt bestellen · ${euro(totals.total)}`}
      </button>
      <p className="text-center text-xs text-neutral-500">
        Mit Klick auf „Jetzt bestellen“ gibst du eine zahlungspflichtige Bestellung bei {restaurant.name} auf.
      </p>
    </form>
  );
}

function PayOption({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <label className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 ${checked ? "border-[var(--brand)]" : "border-neutral-200"}`}>
      <input type="radio" name="payment" checked={checked} onChange={onChange} className="h-5 w-5 accent-[var(--brand)]" />
      <span className="text-neutral-900">{label}</span>
    </label>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
