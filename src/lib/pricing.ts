// Price calculation shared by the browser (display) and the server (the real check).
import type { CartLineInput, DeliveryZone, Menu, MenuItemWithOptions, OrderItemOption, Promotion } from "./types";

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

export type PromotionResult = {
  discount_cents: number;
  fee_cents: number;
  free_items: MenuItemWithOptions[];
  titles: string[];
  /** Promotions not reached yet, with how much is missing, for hints in the cart. */
  upcoming: { title: string; missing_cents: number }[];
};

/**
 * Applies automatic promotions. Only the best percentage discount counts; free delivery and free items stack.
 * `firstOrder` is null when unknown (in the browser before the phone number is checked).
 */
export function applyPromotions(
  promotions: Promotion[],
  menu: Menu,
  subtotal: number,
  fee: number,
  mode: "delivery" | "pickup",
  firstOrder: boolean | null,
): PromotionResult {
  const active = promotions.filter((p) => p.is_active).sort((a, b) => a.sort - b.sort);
  const reached = active.filter((p) => subtotal >= p.min_order_cents);
  const titles: string[] = [];

  let bestPercent: Promotion | null = null;
  for (const p of reached) {
    if (p.kind !== "percent_off" && !(p.kind === "first_order_percent" && firstOrder)) continue;
    if (!bestPercent || (p.percent ?? 0) > (bestPercent.percent ?? 0)) bestPercent = p;
  }
  const discount = bestPercent ? Math.round((subtotal * (bestPercent.percent ?? 0)) / 100) : 0;
  if (bestPercent) titles.push(bestPercent.title);

  let feeOut = fee;
  const freeDelivery = mode === "delivery" ? reached.find((p) => p.kind === "free_delivery") : undefined;
  if (freeDelivery && fee > 0) {
    feeOut = 0;
    titles.push(freeDelivery.title);
  }

  const freeItems: MenuItemWithOptions[] = [];
  for (const p of reached) {
    if (p.kind !== "free_item" || !p.free_item_id) continue;
    const item = findItem(menu, p.free_item_id);
    if (item?.is_available) {
      freeItems.push(item);
      titles.push(p.title);
    }
  }

  const upcoming = active
    .filter((p) => subtotal < p.min_order_cents && p.kind !== "first_order_percent")
    .filter((p) => !(p.kind === "free_delivery" && mode !== "delivery"))
    .map((p) => ({ title: p.title, missing_cents: p.min_order_cents - subtotal }));

  return { discount_cents: discount, fee_cents: feeOut, free_items: freeItems, titles, upcoming };
}

export const phoneDigits = (phone: string) => {
  const d = phone.replace(/\D/g, "");
  return d.startsWith("49") ? `0${d.slice(2)}` : d.startsWith("0049") ? `0${d.slice(4)}` : d;
};
