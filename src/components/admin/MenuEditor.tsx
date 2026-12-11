"use client";
import { useState } from "react";
import {
  deleteCategory,
  deleteItem,
  deleteOptionGroup,
  move,
  saveCategory,
  saveItem,
  saveOptionGroup,
  setItemAvailable,
} from "@/app/admin/[rid]/speisekarte/actions";
import { ADDITIVES, ALLERGENS } from "@/lib/allergens";
import { euro } from "@/lib/money";
import { centsToInput, parseEuro } from "@/lib/money-input";
import type { MenuCategory, MenuItem, Option, OptionGroup } from "@/lib/types";
import { ImageUpload } from "./ImageUpload";
import { Modal } from "./Modal";
import { Badge, Button, Card, Checkbox, Field, Input, Notice, Textarea } from "./ui";
import { useAction } from "./useAction";

export type EditorData = {
  categories: MenuCategory[];
  items: (MenuItem & { option_group_ids: string[] })[];
  groups: (OptionGroup & { options: Option[] })[];
};

export function MenuEditor({ rid, data }: { rid: string; data: EditorData }) {
  const [tab, setTab] = useState<"items" | "groups">("items");
  const [editItem, setEditItem] = useState<Partial<EditorData["items"][number]> | null>(null);
  const [editCategory, setEditCategory] = useState<Partial<MenuCategory> | null>(null);
  const [editGroup, setEditGroup] = useState<Partial<EditorData["groups"][number]> | null>(null);
  const { pending, result, exec } = useAction();

  const confirmDelete = (what: string, fn: () => void) => {
    if (window.confirm(`${what} wirklich löschen? Das kann nicht rückgängig gemacht werden.`)) fn();
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-1 rounded-xl bg-neutral-200/60 p-1 text-sm font-semibold sm:w-fit">
        {(
          [
            ["items", "Gerichte"],
            ["groups", "Größen & Extras"],
          ] as const
        ).map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`flex-1 rounded-lg px-4 py-2 ${tab === key ? "bg-white shadow" : "text-neutral-600"}`}>
            {label}
          </button>
        ))}
      </div>

      <Notice state={result} />

      {tab === "items" && (
        <>
          {data.categories.length === 0 && (
            <Card>
              <p className="text-neutral-600">Noch keine Kategorien. Leg zuerst eine an, z. B. „Pizza“.</p>
            </Card>
          )}
          {data.categories.map((cat, ci) => {
            const items = data.items.filter((i) => i.category_id === cat.id);
            return (
              <Card key={cat.id}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-neutral-900">{cat.name}</h2>
                    {cat.description && <p className="text-sm text-neutral-500">{cat.description}</p>}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <Button variant="ghost" disabled={pending || ci === 0} onClick={() => exec(() => move(rid, "menu_categories", cat.id, -1))} aria-label="Nach oben">
                      ↑
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={pending || ci === data.categories.length - 1}
                      onClick={() => exec(() => move(rid, "menu_categories", cat.id, 1))}
                      aria-label="Nach unten"
                    >
                      ↓
                    </Button>
                    <Button variant="secondary" onClick={() => setEditCategory(cat)}>
                      Umbenennen
                    </Button>
                    <Button
                      variant="danger"
                      disabled={pending}
                      onClick={() => confirmDelete(`Kategorie „${cat.name}“ mit allen ${items.length} Gerichten`, () => exec(() => deleteCategory(rid, cat.id)))}
                    >
                      Löschen
                    </Button>
                  </div>
                </div>

                <ul className="divide-y divide-neutral-100">
                  {items.map((item, ii) => (
                    <li key={item.id} className="flex flex-wrap items-center gap-3 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className={`font-medium ${item.is_available ? "text-neutral-900" : "text-neutral-400 line-through"}`}>
                          {item.number && <span className="text-neutral-400">{item.number}. </span>}
                          {item.name}
                        </p>
                        <p className="truncate text-xs text-neutral-500">
                          {euro(item.price_cents)}
                          {item.option_group_ids.length > 0 &&
                            ` · ${item.option_group_ids.map((g) => data.groups.find((x) => x.id === g)?.name).filter(Boolean).join(", ")}`}
                        </p>
                      </div>
                      <button
                        disabled={pending}
                        onClick={() => exec(() => setItemAvailable(rid, item.id, !item.is_available))}
                        title="Verfügbarkeit umschalten"
                      >
                        {item.is_available ? <Badge tone="green">verfügbar</Badge> : <Badge tone="red">ausverkauft</Badge>}
                      </button>
                      <div className="flex gap-1">
                        <Button variant="ghost" disabled={pending || ii === 0} onClick={() => exec(() => move(rid, "menu_items", item.id, -1))} aria-label="Nach oben">
                          ↑
                        </Button>
                        <Button
                          variant="ghost"
                          disabled={pending || ii === items.length - 1}
                          onClick={() => exec(() => move(rid, "menu_items", item.id, 1))}
                          aria-label="Nach unten"
                        >
                          ↓
                        </Button>
                        <Button variant="secondary" onClick={() => setEditItem(item)}>
                          Bearbeiten
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
                <Button variant="secondary" className="mt-3" onClick={() => setEditItem({ category_id: cat.id, is_available: true, allergens: [], additives: [], option_group_ids: [] })}>
                  + Gericht in {cat.name}
                </Button>
              </Card>
            );
          })}
          <Button onClick={() => setEditCategory({})}>+ Neue Kategorie</Button>
        </>
      )}

      {tab === "groups" && (
        <>
          <Card description="Auswahlgruppen legst du einmal an und hängst sie an beliebig viele Gerichte, z. B. „Größe“ an alle Pizzen.">
            {data.groups.length === 0 ? (
              <p className="text-neutral-600">Noch keine Gruppen.</p>
            ) : (
              <ul className="divide-y divide-neutral-100">
                {data.groups.map((g) => {
                  const used = data.items.filter((i) => i.option_group_ids.includes(g.id)).length;
                  return (
                    <li key={g.id} className="flex flex-wrap items-center gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-neutral-900">
                          {g.name}{" "}
                          <span className="text-xs font-normal text-neutral-500">
                            {g.min_select > 0 ? "Pflicht" : "Optional"} · bis zu {g.max_select} · an {used} Gerichten
                          </span>
                        </p>
                        <p className="truncate text-xs text-neutral-500">
                          {g.options.map((o) => (o.price_delta_cents ? `${o.name} (+${euro(o.price_delta_cents)})` : o.name)).join(", ")}
                        </p>
                      </div>
                      <Button variant="secondary" onClick={() => setEditGroup(g)}>
                        Bearbeiten
                      </Button>
                      <Button variant="danger" disabled={pending} onClick={() => confirmDelete(`Gruppe „${g.name}“`, () => exec(() => deleteOptionGroup(rid, g.id)))}>
                        Löschen
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
          <Button onClick={() => setEditGroup({ min_select: 1, max_select: 1, options: [] })}>+ Neue Gruppe</Button>
        </>
      )}

      {editCategory && <CategoryDialog rid={rid} category={editCategory} onClose={() => setEditCategory(null)} />}
      {editItem && <ItemDialog rid={rid} item={editItem} data={data} onClose={() => setEditItem(null)} />}
      {editGroup && <GroupDialog rid={rid} group={editGroup} onClose={() => setEditGroup(null)} />}
    </div>
  );
}

function CategoryDialog({ rid, category, onClose }: { rid: string; category: Partial<MenuCategory>; onClose: () => void }) {
  const [name, setName] = useState(category.name ?? "");
  const [description, setDescription] = useState(category.description ?? "");
  const { pending, result, exec } = useAction();
  const save = () => exec(() => saveCategory(rid, { id: category.id, name, description }), { onSuccess: onClose });
  return (
    <Modal
      title={category.id ? "Kategorie bearbeiten" : "Neue Kategorie"}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Abbrechen</Button>
          <Button disabled={pending} onClick={save}>Speichern</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Name">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Pizza" autoFocus />
        </Field>
        <Field label="Beschreibung (optional)">
          <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="z. B. Aus dem Steinofen" />
        </Field>
        <Notice state={result} />
      </div>
    </Modal>
  );
}

function ItemDialog({ rid, item, data, onClose }: { rid: string; item: Partial<EditorData["items"][number]>; data: EditorData; onClose: () => void }) {
  const [form, setForm] = useState({
    category_id: item.category_id ?? data.categories[0]?.id ?? "",
    number: item.number ?? "",
    name: item.name ?? "",
    description: item.description ?? "",
    price: item.price_cents !== undefined ? centsToInput(item.price_cents) : "",
    image_url: item.image_url ?? null,
    allergens: item.allergens ?? [],
    additives: item.additives ?? [],
    is_available: item.is_available ?? true,
    option_group_ids: item.option_group_ids ?? [],
  });
  const { pending, result, setResult, exec } = useAction();
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));
  const toggle = (k: "allergens" | "additives" | "option_group_ids", v: string) =>
    setForm((f) => ({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] }));

  const save = () => {
    const price = parseEuro(form.price);
    if (price === null || price < 0) return setResult({ error: "Bitte einen gültigen Preis eingeben, z. B. 8,50." });
    exec(
      () =>
        saveItem(rid, {
          id: item.id,
          category_id: form.category_id,
          number: form.number,
          name: form.name,
          description: form.description,
          price_cents: price,
          image_url: form.image_url,
          allergens: form.allergens,
          additives: form.additives,
          is_available: form.is_available,
          option_group_ids: form.option_group_ids,
        }),
      { onSuccess: onClose },
    );
  };

  return (
    <Modal
      title={item.id ? "Gericht bearbeiten" : "Neues Gericht"}
      onClose={onClose}
      footer={
        <>
          {item.id && (
            <Button
              variant="danger"
              className="mr-auto"
              disabled={pending}
              onClick={() => window.confirm(`„${item.name}“ wirklich löschen?`) && exec(() => deleteItem(rid, item.id!), { onSuccess: onClose })}
            >
              Löschen
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>Abbrechen</Button>
          <Button disabled={pending} onClick={save}>{pending ? "Speichert …" : "Speichern"}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-[6rem_1fr_8rem]">
          <Field label="Nr.">
            <Input value={form.number} onChange={(e) => set("number", e.target.value)} placeholder="12" />
          </Field>
          <Field label="Name">
            <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Pizza Salami" autoFocus />
          </Field>
          <Field label="Preis (€)" hint="Grundpreis, kleinste Größe">
            <Input value={form.price} onChange={(e) => set("price", e.target.value)} inputMode="decimal" placeholder="8,50" />
          </Field>
        </div>
        <Field label="Beschreibung">
          <Textarea rows={2} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Tomatensauce, Mozzarella, Salami" />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Kategorie">
            <select className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm" value={form.category_id} onChange={(e) => set("category_id", e.target.value)}>
              {data.categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </Field>
          <div className="pt-6">
            <Checkbox label="Verfügbar (sonst „ausverkauft“)" checked={form.is_available} onChange={(e) => set("is_available", e.target.checked)} />
          </div>
        </div>
        <Field label="Foto (optional)">
          <ImageUpload rid={rid} value={form.image_url} onChange={(url) => set("image_url", url)} />
        </Field>

        {data.groups.length > 0 && (
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-neutral-800">Größen & Extras</legend>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {data.groups.map((g) => (
                <Checkbox key={g.id} label={g.name} checked={form.option_group_ids.includes(g.id)} onChange={() => toggle("option_group_ids", g.id)} />
              ))}
            </div>
          </fieldset>
        )}

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-neutral-800">Allergene (Pflicht bei Online-Verkauf)</legend>
          <div className="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2">
            {Object.entries(ALLERGENS).map(([k, v]) => (
              <Checkbox key={k} label={`${k} – ${v}`} checked={form.allergens.includes(k)} onChange={() => toggle("allergens", k)} />
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-neutral-800">Zusatzstoffe</legend>
          <div className="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2">
            {Object.entries(ADDITIVES).map(([k, v]) => (
              <Checkbox key={k} label={`${k} – ${v}`} checked={form.additives.includes(k)} onChange={() => toggle("additives", k)} />
            ))}
          </div>
        </fieldset>
        <Notice state={result} />
      </div>
    </Modal>
  );
}

type OptionRow = { id?: string; name: string; price: string; is_default: boolean };

function GroupDialog({ rid, group, onClose }: { rid: string; group: Partial<EditorData["groups"][number]>; onClose: () => void }) {
  const [name, setName] = useState(group.name ?? "");
  const [required, setRequired] = useState((group.min_select ?? 1) > 0);
  const [max, setMax] = useState(String(group.max_select ?? 1));
  const [rows, setRows] = useState<OptionRow[]>(
    group.options?.length
      ? group.options.map((o) => ({ id: o.id, name: o.name, price: centsToInput(o.price_delta_cents), is_default: o.is_default }))
      : [{ name: "", price: "0,00", is_default: true }],
  );
  const { pending, result, setResult, exec } = useAction();

  const update = (i: number, patch: Partial<OptionRow>) => setRows((r) => r.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));

  const save = () => {
    const options: { id?: string; name: string; price_delta_cents: number; is_default: boolean }[] = [];
    for (const r of rows) {
      const cents = parseEuro(r.price || "0");
      if (cents === null) return setResult({ error: `Ungültiger Aufpreis bei „${r.name || "?"}“.` });
      options.push({ id: r.id, name: r.name, price_delta_cents: cents, is_default: r.is_default });
    }
    const maxSelect = Math.max(1, Number(max) || 1);
    exec(() => saveOptionGroup(rid, { id: group.id, name, min_select: required ? 1 : 0, max_select: maxSelect, options }), { onSuccess: onClose });
  };

  return (
    <Modal
      title={group.id ? "Gruppe bearbeiten" : "Neue Gruppe"}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Abbrechen</Button>
          <Button disabled={pending} onClick={save}>{pending ? "Speichert …" : "Speichern"}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Name der Gruppe">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Größe oder Extra-Zutaten" autoFocus />
        </Field>
        <div className="flex flex-wrap items-end gap-5">
          <Checkbox label="Pflicht (Kunde muss etwas wählen)" checked={required} onChange={(e) => setRequired(e.target.checked)} />
          <Field label="Höchstens wählbar">
            <Input type="number" min={1} max={20} value={max} onChange={(e) => setMax(e.target.value)} className="w-24" />
          </Field>
        </div>
        <p className="text-xs text-neutral-500">Größe: Pflicht, höchstens 1. Extras: nicht Pflicht, höchstens z. B. 6.</p>

        <div className="space-y-2">
          <div className="grid grid-cols-[1fr_7rem_5rem_2rem] gap-2 text-xs font-medium text-neutral-500">
            <span>Auswahl</span>
            <span>Aufpreis (€)</span>
            <span>Vorauswahl</span>
            <span />
          </div>
          {rows.map((r, i) => (
            <div key={i} className="grid grid-cols-[1fr_7rem_5rem_2rem] items-center gap-2">
              <Input value={r.name} onChange={(e) => update(i, { name: e.target.value })} placeholder="z. B. Groß Ø 32 cm" />
              <Input value={r.price} onChange={(e) => update(i, { price: e.target.value })} inputMode="decimal" />
              <input type="checkbox" className="h-4 w-4 justify-self-center accent-neutral-900" checked={r.is_default} onChange={(e) => update(i, { is_default: e.target.checked })} />
              <button onClick={() => setRows((rs) => rs.filter((_, idx) => idx !== i))} className="text-lg text-neutral-400 hover:text-red-600" aria-label="Entfernen">
                ×
              </button>
            </div>
          ))}
          <Button variant="secondary" onClick={() => setRows((rs) => [...rs, { name: "", price: "0,00", is_default: false }])}>
            + Auswahl hinzufügen
          </Button>
        </div>
        <Notice state={result} />
      </div>
    </Modal>
  );
}
