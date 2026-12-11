"use client";
import { useMemo, useState } from "react";
import { ALLERGENS, ADDITIVES } from "@/lib/allergens";
import { euro } from "@/lib/money";
import type { CartLineInput, MenuItemWithOptions } from "@/lib/types";

type Props = {
  item: MenuItemWithOptions;
  onAdd: (line: CartLineInput) => void;
  onClose: () => void;
};

/** Pick size, extras and quantity for one dish. */
export function ItemDialog({ item, onAdd, onClose }: Props) {
  const [selected, setSelected] = useState<string[]>(() =>
    item.option_groups.flatMap((g) => g.options.filter((o) => o.is_default).map((o) => o.id).slice(0, g.max_select)),
  );
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");

  const toggle = (groupId: string, optionId: string) => {
    const group = item.option_groups.find((g) => g.id === groupId)!;
    const inGroup = new Set(group.options.map((o) => o.id));
    setSelected((prev) => {
      if (group.max_select === 1) return [...prev.filter((id) => !inGroup.has(id)), optionId];
      if (prev.includes(optionId)) return prev.filter((id) => id !== optionId);
      if (prev.filter((id) => inGroup.has(id)).length >= group.max_select) return prev;
      return [...prev, optionId];
    });
  };

  const unit = useMemo(
    () =>
      item.price_cents +
      item.option_groups.flatMap((g) => g.options).filter((o) => selected.includes(o.id)).reduce((s, o) => s + o.price_delta_cents, 0),
    [item, selected],
  );

  const missing = item.option_groups.find(
    (g) => g.options.filter((o) => selected.includes(o.id)).length < g.min_select,
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={item.name}
        className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-2xl bg-white sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {item.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.image_url} alt="" className="h-48 w-full rounded-t-2xl object-cover" />
        )}
        <div className="flex items-start justify-between gap-4 border-b border-neutral-200 p-5">
          <div>
            <h2 className="text-xl font-bold text-neutral-900">{item.name}</h2>
            {item.description && <p className="mt-1 text-sm text-neutral-600">{item.description}</p>}
            {(item.allergens.length > 0 || item.additives.length > 0) && (
              <p className="mt-2 text-xs text-neutral-500">
                {[...item.allergens.map((a) => ALLERGENS[a] ?? a), ...item.additives.map((a) => ADDITIVES[a] ?? a)].join(" · ")}
              </p>
            )}
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-2xl leading-none text-neutral-500 hover:bg-neutral-100" aria-label="Schließen">
            ×
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          {item.option_groups.map((group) => (
            <fieldset key={group.id}>
              <legend className="mb-2 flex w-full items-baseline justify-between">
                <span className="font-semibold text-neutral-900">{group.name}</span>
                <span className="text-xs text-neutral-500">
                  {group.min_select > 0 ? "Pflicht" : "Optional"}
                  {group.max_select > 1 ? ` · bis zu ${group.max_select}` : ""}
                </span>
              </legend>
              <div className="space-y-2">
                {group.options.map((o) => {
                  const checked = selected.includes(o.id);
                  return (
                    <label
                      key={o.id}
                      className={`flex cursor-pointer items-center justify-between rounded-xl border px-4 py-3 ${
                        checked ? "border-[var(--brand)] bg-[var(--brand)]/5" : "border-neutral-200"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <input
                          type={group.max_select === 1 ? "radio" : "checkbox"}
                          name={group.id}
                          checked={checked}
                          onChange={() => toggle(group.id, o.id)}
                          className="h-5 w-5 accent-[var(--brand)]"
                        />
                        <span className="text-neutral-900">{o.name}</span>
                      </span>
                      {o.price_delta_cents !== 0 && (
                        <span className="text-sm text-neutral-600">+{euro(o.price_delta_cents)}</span>
                      )}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}

          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-neutral-900">Anmerkung (optional)</span>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={200}
              placeholder="z. B. gut durchgebacken"
              className="w-full rounded-xl border border-neutral-300 px-4 py-3 text-neutral-900"
            />
          </label>
        </div>

        <div className="flex items-center gap-3 border-t border-neutral-200 p-4">
          <div className="flex items-center rounded-full border border-neutral-300">
            <button className="px-4 py-3 text-lg text-neutral-800" onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Weniger">
              −
            </button>
            <span className="w-6 text-center font-semibold text-neutral-900">{quantity}</span>
            <button className="px-4 py-3 text-lg text-neutral-800" onClick={() => setQuantity((q) => Math.min(50, q + 1))} aria-label="Mehr">
              +
            </button>
          </div>
          <button
            disabled={Boolean(missing)}
            onClick={() => {
              onAdd({ item_id: item.id, quantity, option_ids: selected, note: note.trim() || undefined });
              onClose();
            }}
            className="flex-1 rounded-full bg-[var(--brand)] px-5 py-3.5 font-semibold text-white disabled:opacity-40"
          >
            {missing ? `${missing.name} wählen` : `Hinzufügen · ${euro(unit * quantity)}`}
          </button>
        </div>
      </div>
    </div>
  );
}
