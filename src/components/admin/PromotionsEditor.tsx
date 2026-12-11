"use client";
import { useState } from "react";
import { deletePromotion, savePromotion } from "@/app/admin/[rid]/actions";
import { euro } from "@/lib/money";
import { centsToInput, parseEuro } from "@/lib/money-input";
import type { MenuItem, Promotion, PromotionKind } from "@/lib/types";
import { Modal } from "./Modal";
import { Badge, Button, Card, Checkbox, Field, Input, Notice, Select } from "./ui";
import { useAction } from "./useAction";

const KINDS: { kind: PromotionKind; label: string; example: string }[] = [
  { kind: "first_order_percent", label: "Rabatt für Neukunden", example: "10 % auf die erste Bestellung" },
  { kind: "percent_off", label: "Rabatt ab Bestellwert", example: "5 % Rabatt ab 40 €" },
  { kind: "free_delivery", label: "Gratis-Lieferung ab Bestellwert", example: "Lieferung gratis ab 25 €" },
  { kind: "free_item", label: "Gratis-Artikel ab Bestellwert", example: "Gratis 1,0 l Cola ab 30 €" },
];

type Items = Pick<MenuItem, "id" | "name" | "number">[];

export function PromotionsEditor({ rid, promotions, items }: { rid: string; promotions: Promotion[]; items: Items }) {
  const [edit, setEdit] = useState<Partial<Promotion> | null>(null);
  const { pending, result, exec } = useAction();

  const describe = (p: Promotion) => {
    const min = p.min_order_cents ? ` ab ${euro(p.min_order_cents)}` : "";
    if (p.kind === "first_order_percent") return `${p.percent} % für Neukunden${min}`;
    if (p.kind === "percent_off") return `${p.percent} % Rabatt${min}`;
    if (p.kind === "free_delivery") return `Lieferung gratis${min}`;
    return `Gratis: ${items.find((i) => i.id === p.free_item_id)?.name ?? "?"}${min}`;
  };

  return (
    <div className="space-y-4">
      <Card description="Aktionen gelten automatisch, ohne Gutscheincode. Sie werden im Shop angezeigt und beim Bestellen abgezogen. Von mehreren Prozent-Rabatten zählt nur der höchste.">
        {promotions.length === 0 ? (
          <p className="text-sm text-neutral-600">Noch keine Aktionen. Tipp: Ein Neukunden-Rabatt holt Stammkunden von Lieferando in deinen Shop.</p>
        ) : (
          <ul className="divide-y divide-neutral-100">
            {promotions.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-neutral-900">{p.title}</p>
                  <p className="text-xs text-neutral-500">{describe(p)}</p>
                </div>
                {p.is_active ? <Badge tone="green">aktiv</Badge> : <Badge>pausiert</Badge>}
                <Button variant="secondary" onClick={() => setEdit(p)}>Bearbeiten</Button>
                <Button variant="danger" disabled={pending} onClick={() => window.confirm(`Aktion „${p.title}“ löschen?`) && exec(() => deletePromotion(rid, p.id))}>
                  Löschen
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Notice state={result} />
      <div className="flex flex-wrap gap-2">
        {KINDS.map((k) => (
          <Button key={k.kind} variant="secondary" onClick={() => setEdit({ kind: k.kind, title: k.example, is_active: true, min_order_cents: 0, percent: 10 })}>
            + {k.label}
          </Button>
        ))}
      </div>
      {edit && <PromotionDialog rid={rid} promotion={edit} items={items} onClose={() => setEdit(null)} />}
    </div>
  );
}

function PromotionDialog({ rid, promotion, items, onClose }: { rid: string; promotion: Partial<Promotion>; items: Items; onClose: () => void }) {
  const [kind, setKind] = useState<PromotionKind>(promotion.kind ?? "percent_off");
  const [title, setTitle] = useState(promotion.title ?? "");
  const [min, setMin] = useState(centsToInput(promotion.min_order_cents ?? 0));
  const [percent, setPercent] = useState(String(promotion.percent ?? 10));
  const [itemId, setItemId] = useState(promotion.free_item_id ?? items[0]?.id ?? "");
  const [active, setActive] = useState(promotion.is_active ?? true);
  const { pending, result, setResult, exec } = useAction();
  const needsPercent = kind === "percent_off" || kind === "first_order_percent";

  const save = () => {
    const minCents = parseEuro(min || "0");
    if (minCents === null) return setResult({ error: "Ungültiger Mindestbestellwert." });
    exec(
      () =>
        savePromotion(rid, {
          id: promotion.id,
          kind,
          title,
          min_order_cents: minCents,
          percent: needsPercent ? Number(percent) || null : null,
          free_item_id: kind === "free_item" ? itemId || null : null,
          is_active: active,
        }),
      { onSuccess: onClose },
    );
  };

  return (
    <Modal
      title={promotion.id ? "Aktion bearbeiten" : "Neue Aktion"}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Abbrechen</Button>
          <Button disabled={pending} onClick={save}>Speichern</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Art">
          <Select value={kind} onChange={(e) => setKind(e.target.value as PromotionKind)}>
            {KINDS.map((k) => (
              <option key={k.kind} value={k.kind}>{k.label}</option>
            ))}
          </Select>
        </Field>
        <Field label="Titel im Shop">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Ab Bestellwert (€)" hint="0 = immer">
            <Input value={min} onChange={(e) => setMin(e.target.value)} inputMode="decimal" />
          </Field>
          {needsPercent && (
            <Field label="Rabatt (%)">
              <Input type="number" min={1} max={50} value={percent} onChange={(e) => setPercent(e.target.value)} />
            </Field>
          )}
          {kind === "free_item" && (
            <Field label="Gratis-Artikel">
              <Select value={itemId} onChange={(e) => setItemId(e.target.value)}>
                {items.map((i) => (
                  <option key={i.id} value={i.id}>{i.number ? `${i.number}. ` : ""}{i.name}</option>
                ))}
              </Select>
            </Field>
          )}
        </div>
        {kind === "first_order_percent" && (
          <p className="text-xs text-neutral-500">Neukunde = diese Telefonnummer hat bei dir noch nie bestellt.</p>
        )}
        <Checkbox label="Aktiv" checked={active} onChange={(e) => setActive(e.target.checked)} />
        <Notice state={result} />
      </div>
    </Modal>
  );
}
