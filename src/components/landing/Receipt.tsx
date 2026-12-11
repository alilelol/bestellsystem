"use client";
import { useState } from "react";

const fmt = (n: number) => n.toLocaleString("de-DE", { maximumFractionDigits: 0 }) + " €";

/** The hero: a receipt that recalculates what Lieferando costs per month vs. a flat fee. */
export function Receipt({ monthlyFee }: { monthlyFee: number }) {
  const [revenue, setRevenue] = useState(6000);
  const [rate, setRate] = useState(13);
  const commission = Math.round((revenue * rate) / 100);
  const saved = Math.max(0, commission - monthlyFee);

  return (
    <div className="lp-receipt relative mx-auto w-full max-w-sm -rotate-1 bg-white px-7 pb-10 pt-8 text-[var(--lp-thermal)] shadow-[0_24px_60px_-20px_rgba(22,33,58,0.45)]">
      <p className="text-center text-lg font-bold">MONATSABRECHNUNG</p>
      <p className="text-center text-sm">Lieferportal vs. eigener Shop</p>
      <p className="my-4 overflow-hidden whitespace-nowrap text-sm">{"- ".repeat(40)}</p>

      <label className="block text-sm">
        <span className="flex justify-between">
          <span>Umsatz über das Portal</span>
          <b>{fmt(revenue)}</b>
        </span>
        <input
          type="range"
          min={1000}
          max={30000}
          step={500}
          value={revenue}
          onChange={(e) => setRevenue(Number(e.target.value))}
          className="lp-range mt-2 w-full"
          aria-label="Monatlicher Umsatz über Lieferportale in Euro"
        />
      </label>

      <fieldset className="mt-4 text-sm">
        <legend className="mb-1">Wer liefert?</legend>
        <div className="flex gap-2">
          {[
            [13, "Eigene Fahrer"],
            [30, "Portal-Fahrer"],
          ].map(([r, label]) => (
            <button
              key={r}
              type="button"
              onClick={() => setRate(r as number)}
              aria-pressed={rate === r}
              className={`flex-1 border border-dashed px-2 py-1.5 ${rate === r ? "border-[var(--lp-thermal)] bg-[var(--lp-marker)] font-bold" : "border-[var(--lp-thermal)]/40"}`}
            >
              {label} ({r} %)
            </button>
          ))}
        </div>
      </fieldset>

      <p className="my-4 overflow-hidden whitespace-nowrap text-sm">{"- ".repeat(40)}</p>
      <div className="space-y-1.5 text-sm">
        <p className="flex justify-between">
          <span>Provision {rate} %</span>
          <span className="line-through decoration-2">{fmt(commission)}</span>
        </p>
        <p className="flex justify-between">
          <span>Eigener Shop, fester Preis</span>
          <span>{fmt(monthlyFee)}</span>
        </p>
      </div>
      <p className="my-4 overflow-hidden whitespace-nowrap text-sm">{"= ".repeat(40)}</p>
      <p className="flex items-baseline justify-between">
        <span className="text-sm font-bold">Bleibt bei dir</span>
        <span className="bg-[var(--lp-marker)] px-1 text-3xl font-bold" aria-live="polite">
          {fmt(saved)}
        </span>
      </p>
      <p className="mt-1 text-right text-sm">pro Monat · {fmt(saved * 12)} im Jahr</p>
      <p className="mt-6 text-center text-xs">Beispielrechnung, ohne MwSt. Nur Bestellungen, die über deinen Shop laufen.</p>
    </div>
  );
}
