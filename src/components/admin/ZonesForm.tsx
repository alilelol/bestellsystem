"use client";
import { useState } from "react";
import { saveZones } from "@/app/admin/[rid]/actions";
import { centsToInput, parseEuro } from "@/lib/money-input";
import type { DeliveryZone } from "@/lib/types";
import { Button, Card, Input, Notice } from "./ui";
import { useAction } from "./useAction";

type Row = { postcode: string; min: string; fee: string; free: string };

export function ZonesForm({ rid, zones }: { rid: string; zones: DeliveryZone[] }) {
  const [rows, setRows] = useState<Row[]>(
    zones.map((z) => ({
      postcode: z.postcode,
      min: centsToInput(z.min_order_cents),
      fee: centsToInput(z.fee_cents),
      free: z.free_from_cents === null ? "" : centsToInput(z.free_from_cents),
    })),
  );
  const [bulk, setBulk] = useState("");
  const { pending, result, setResult, exec } = useAction();
  const update = (i: number, patch: Partial<Row>) => setRows((r) => r.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));

  const save = () => {
    const zonesOut: { postcode: string; min_order_cents: number; fee_cents: number; free_from_cents: number | null }[] = [];
    for (const r of rows) {
      const min = parseEuro(r.min || "0");
      const fee = parseEuro(r.fee || "0");
      const free = r.free.trim() ? parseEuro(r.free) : null;
      if (min === null || fee === null || (r.free.trim() && free === null))
        return setResult({ error: `Ungültiger Betrag bei PLZ ${r.postcode || "?"}.` });
      zonesOut.push({ postcode: r.postcode.trim(), min_order_cents: min, fee_cents: fee, free_from_cents: free });
    }
    exec(() => saveZones(rid, { zones: zonesOut }));
  };

  const addBulk = () => {
    const codes = [...new Set(bulk.match(/\d{5}/g) ?? [])].filter((c) => !rows.some((r) => r.postcode === c));
    const last = rows[rows.length - 1];
    setRows((r) => [...r, ...codes.map((postcode) => ({ postcode, min: last?.min ?? "12,00", fee: last?.fee ?? "0,00", free: last?.free ?? "" }))]);
    setBulk("");
  };

  return (
    <div className="space-y-4">
      <Card description="Pro Postleitzahl: Mindestbestellwert, Liefergebühr und ab wann die Lieferung kostenlos ist (leer = nie).">
        <div className="space-y-2">
          <div className="hidden grid-cols-[7rem_1fr_1fr_1fr_2rem] gap-2 text-xs font-medium text-neutral-500 sm:grid">
            <span>PLZ</span>
            <span>Mindestbestellwert (€)</span>
            <span>Liefergebühr (€)</span>
            <span>Gratis ab (€)</span>
            <span />
          </div>
          {rows.map((r, i) => (
            <div key={i} className="grid grid-cols-2 gap-2 rounded-lg bg-neutral-50 p-2 sm:grid-cols-[7rem_1fr_1fr_1fr_2rem] sm:bg-transparent sm:p-0">
              <Input value={r.postcode} onChange={(e) => update(i, { postcode: e.target.value })} inputMode="numeric" placeholder="45130" aria-label="PLZ" />
              <Input value={r.min} onChange={(e) => update(i, { min: e.target.value })} inputMode="decimal" aria-label="Mindestbestellwert" />
              <Input value={r.fee} onChange={(e) => update(i, { fee: e.target.value })} inputMode="decimal" aria-label="Liefergebühr" />
              <Input value={r.free} onChange={(e) => update(i, { free: e.target.value })} inputMode="decimal" placeholder="nie" aria-label="Gratis ab" />
              <button onClick={() => setRows((rs) => rs.filter((_, idx) => idx !== i))} className="text-lg text-neutral-400 hover:text-red-600" aria-label="Entfernen">
                ×
              </button>
            </div>
          ))}
          {rows.length === 0 && <p className="text-sm text-neutral-500">Noch keine Liefergebiete – ohne Liefergebiet ist nur Abholung möglich.</p>}
          <Button variant="secondary" onClick={() => setRows((rs) => [...rs, { postcode: "", min: rs.at(-1)?.min ?? "12,00", fee: rs.at(-1)?.fee ?? "0,00", free: rs.at(-1)?.free ?? "" }])}>
            + PLZ hinzufügen
          </Button>
        </div>
      </Card>

      <Card title="Mehrere PLZ auf einmal" description="Postleitzahlen einfügen (mit Komma oder Leerzeichen getrennt). Sie bekommen die Beträge der letzten Zeile.">
        <div className="flex flex-wrap gap-2">
          <Input value={bulk} onChange={(e) => setBulk(e.target.value)} placeholder="45127, 45128, 45130, 45131" className="min-w-0 flex-1" />
          <Button variant="secondary" onClick={addBulk} disabled={!bulk.trim()}>
            Übernehmen
          </Button>
        </div>
      </Card>

      <div className="flex items-center gap-3">
        <Button disabled={pending} onClick={save}>{pending ? "Speichert …" : "Speichern"}</Button>
        <Notice state={result} />
      </div>
    </div>
  );
}
