"use client";
import { useState } from "react";
import { saveHours } from "@/app/admin/[rid]/actions";
import { WEEKDAYS } from "@/lib/hours";
import type { ClosedDay, OpeningHour } from "@/lib/types";
import { Button, Card, Input, Notice } from "./ui";
import { useAction } from "./useAction";

type Slot = { opens: string; closes: string };

export function HoursForm({ rid, hours, closed }: { rid: string; hours: OpeningHour[]; closed: ClosedDay[] }) {
  const [days, setDays] = useState<Slot[][]>(() =>
    WEEKDAYS.map((_, i) =>
      hours
        .filter((h) => h.weekday === i + 1)
        .sort((a, b) => a.opens.localeCompare(b.opens))
        .map((h) => ({ opens: h.opens.slice(0, 5), closes: h.closes.slice(0, 5) })),
    ),
  );
  const [closedDays, setClosedDays] = useState(closed.map((c) => ({ day: c.day, reason: c.reason ?? "" })));
  const { pending, result, exec } = useAction();

  const setSlot = (d: number, i: number, patch: Partial<Slot>) =>
    setDays((all) => all.map((slots, di) => (di === d ? slots.map((s, si) => (si === i ? { ...s, ...patch } : s)) : slots)));

  const copyToAll = (d: number) => setDays((all) => all.map(() => days[d].map((s) => ({ ...s }))));

  const save = () =>
    exec(() =>
      saveHours(rid, {
        slots: days.flatMap((slots, i) => slots.map((s) => ({ weekday: i + 1, ...s }))),
        closed: closedDays.filter((c) => c.day),
      }),
    );

  return (
    <div className="space-y-4">
      <Card title="Wöchentliche Öffnungszeiten" description="Mehrere Zeiten pro Tag möglich, z. B. Mittagspause. Über Mitternacht: z. B. 18:00 bis 01:00.">
        <div className="divide-y divide-neutral-100">
          {WEEKDAYS.map((name, d) => (
            <div key={name} className="flex flex-wrap items-start gap-3 py-3">
              <p className="w-28 pt-2 text-sm font-semibold text-neutral-900">{name}</p>
              <div className="flex-1 space-y-2">
                {days[d].length === 0 && <p className="pt-2 text-sm text-neutral-500">geschlossen</p>}
                {days[d].map((s, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Input type="time" value={s.opens} onChange={(e) => setSlot(d, i, { opens: e.target.value })} className="w-32" />
                    <span className="text-neutral-500">bis</span>
                    <Input type="time" value={s.closes} onChange={(e) => setSlot(d, i, { closes: e.target.value })} className="w-32" />
                    <button
                      onClick={() => setDays((all) => all.map((slots, di) => (di === d ? slots.filter((_, si) => si !== i) : slots)))}
                      className="px-2 text-lg text-neutral-400 hover:text-red-600"
                      aria-label="Zeit entfernen"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-1">
                <Button
                  variant="secondary"
                  onClick={() => setDays((all) => all.map((slots, di) => (di === d ? [...slots, { opens: "11:30", closes: "22:00" }] : slots)))}
                >
                  + Zeit
                </Button>
                {days[d].length > 0 && (
                  <Button variant="ghost" onClick={() => copyToAll(d)} title="Diese Zeiten für alle Tage übernehmen">
                    Für alle
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Geschlossene Tage" description="Feiertage, Urlaub, Renovierung. An diesen Tagen ist der Shop zu.">
        <div className="space-y-2">
          {closedDays.map((c, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <Input type="date" value={c.day} onChange={(e) => setClosedDays((all) => all.map((x, xi) => (xi === i ? { ...x, day: e.target.value } : x)))} className="w-44" />
              <Input
                value={c.reason}
                placeholder="Grund (optional), z. B. Betriebsurlaub"
                onChange={(e) => setClosedDays((all) => all.map((x, xi) => (xi === i ? { ...x, reason: e.target.value } : x)))}
                className="min-w-0 flex-1"
              />
              <button onClick={() => setClosedDays((all) => all.filter((_, xi) => xi !== i))} className="px-2 text-lg text-neutral-400 hover:text-red-600" aria-label="Entfernen">
                ×
              </button>
            </div>
          ))}
          <Button variant="secondary" onClick={() => setClosedDays((all) => [...all, { day: "", reason: "" }])}>
            + Tag hinzufügen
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
