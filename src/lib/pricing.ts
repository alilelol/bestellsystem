// Price calculation shared by the browser (display) and the server (the real check).
import type { CartLineInput, DeliveryZone, Menu, MenuItemWithOptions, OrderItemOption } from "./types";

export type PricedLine = {
  item: MenuItemWithOptions;
  quantity: number;
  options: OrderItemOption[];
  unit_price_cents: number;
  line_total_cents: number;
  note: string | null;
};

export class PricingError extends Error {}

export function findItem(menu: Menu, itemId: string): MenuItemWithOptions | undefined {
  for (const c of menu.categories) {
    const item = c.items.find((i) => i.id === itemId);
    if (item) return item;
  }
}

/** Validates one cart line against the menu and prices it. Throws PricingError if invalid. */
export function priceLine(menu: Menu, line: CartLineInput): PricedLine {
  const item = findItem(menu, line.item_id);
  if (!item) throw new PricingError("Ein Artikel ist nicht mehr auf der Speisekarte.");
  if (!item.is_available) throw new PricingError(`„${item.name}“ ist gerade nicht verfügbar.`);
  if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 50)
    throw new PricingError("Ungültige Menge.");
  if (new Set(line.option_ids).size !== line.option_ids.length) throw new PricingError("Doppelte Auswahl.");

  const chosen: OrderItemOption[] = [];
  let unit = item.price_cents;
  const known = new Set<string>();
  for (const group of item.option_groups) {
    const picked = group.options.filter((o) => line.option_ids.includes(o.id));
    picked.forEach((o) => known.add(o.id));
    if (picked.length < group.min_select)
      throw new PricingError(`Bitte bei „${item.name}“ eine Auswahl für „${group.name}“ treffen.`);
    if (picked.length > group.max_select)
      throw new PricingError(`Bei „${group.name}“ sind höchstens ${group.max_select} erlaubt.`);
    for (const o of picked) {
      unit += o.price_delta_cents;
      chosen.push({ group: group.name, name: o.name, price_delta_cents: o.price_delta_cents });
    }
  }
  if (line.option_ids.some((id) => !known.has(id))) throw new PricingError("Ungültige Auswahl bei einem Artikel.");

  return {
    item,
    quantity: line.quantity,
    options: chosen,
    unit_price_cents: unit,
    line_total_cents: unit * line.quantity,
    note: line.note?.trim() ? line.note.trim().slice(0, 200) : null,
  };
}

export function deliveryFee(zone: DeliveryZone, subtotal: number): number {
  return zone.free_from_cents !== null && subtotal >= zone.free_from_cents ? 0 : zone.fee_cents;
}

export const normalizePostcode = (p: string) => p.replace(/\s/g, "");
