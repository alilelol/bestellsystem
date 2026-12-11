import "server-only";
import { z } from "zod";
import { store, type NewOrder } from "./data";
import { isOpen } from "./hours";
import { euro } from "./money";
import { applyPromotions, deliveryFee, normalizePostcode, phoneDigits, priceLine, PricingError } from "./pricing";

const text = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

export const placeOrderSchema = z.object({
  slug: text(100),
  type: z.enum(["delivery", "pickup"]),
  payment_method: z.enum(["cash"]),
  customer: z.object({
    name: text(100),
    phone: z.string().trim().regex(/^[+0-9 ()/-]{6,30}$/, "Bitte eine gültige Telefonnummer angeben."),
    email: z.union([z.literal(""), z.email().max(200)]).optional().transform((v) => (v ? v : null)),
  }),
  address: z
    .object({
      street: text(120),
      house_number: text(20),
      postcode: z.string().trim().regex(/^\d{5}$/, "Bitte eine gültige Postleitzahl angeben."),
      city: text(80),
      note: optionalText(200),
    })
    .optional(),
  order_note: optionalText(300),
  lines: z
    .array(
      z.object({
        item_id: z.string().max(64),
        quantity: z.number().int().min(1).max(50),
        option_ids: z.array(z.string().max(64)).max(30),
        note: z.string().max(200).optional(),
      }),
    )
    .min(1, "Der Warenkorb ist leer.")
    .max(100),
});

export type PlaceOrderInput = z.input<typeof placeOrderSchema>;
export type PlaceOrderResult = { ok: true; orderId: string } | { ok: false; error: string };

/** Validates everything again on the server, computes prices from the database and saves the order. */
export async function placeOrder(raw: unknown): Promise<PlaceOrderResult> {
  const parsed = placeOrderSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Ungültige Eingabe." };
  }
  const input = parsed.data;

  const restaurant = await store.getRestaurantBySlug(input.slug);
  if (!restaurant) return { ok: false, error: "Restaurant nicht gefunden." };
  const shop = await store.getShopData(restaurant);

  if (restaurant.orders_paused) return { ok: false, error: "Das Restaurant nimmt gerade keine Bestellungen an." };
  if (!isOpen(shop.hours, shop.closedDays)) return { ok: false, error: "Das Restaurant hat gerade geschlossen." };
  if (input.type === "delivery" && !restaurant.offers_delivery) return { ok: false, error: "Lieferung ist nicht verfügbar." };
  if (input.type === "pickup" && !restaurant.offers_pickup) return { ok: false, error: "Abholung ist nicht verfügbar." };
  if (input.payment_method === "cash" && !restaurant.accepts_cash) return { ok: false, error: "Barzahlung ist nicht möglich." };

  let lines;
  try {
    lines = input.lines.map((l) => priceLine(shop.menu, l));
  } catch (e) {
    if (e instanceof PricingError) return { ok: false, error: e.message };
    throw e;
  }
  const subtotal = lines.reduce((s, l) => s + l.line_total_cents, 0);

  let fee = 0;
  if (input.type === "delivery") {
    if (!input.address) return { ok: false, error: "Bitte die Lieferadresse angeben." };
    const zone = shop.zones.find((z) => z.postcode === normalizePostcode(input.address!.postcode));
    if (!zone) return { ok: false, error: `Wir liefern leider nicht nach ${input.address.postcode}.` };
    if (subtotal < zone.min_order_cents)
      return { ok: false, error: `Der Mindestbestellwert für ${zone.postcode} ist ${euro(zone.min_order_cents)}.` };
    fee = deliveryFee(zone, subtotal);
  }

  const digits = phoneDigits(input.customer.phone);
  const firstOrder = await store.isFirstOrder(restaurant.id, digits);
  const promo = applyPromotions(shop.promotions, shop.menu, subtotal, fee, input.type, firstOrder);
  fee = promo.fee_cents;
  const total = Math.max(0, subtotal - promo.discount_cents) + fee;

  const items: NewOrder["items"] = lines.map((l) => ({
    item_id: l.item.id,
    name: l.item.number ? `${l.item.number}. ${l.item.name}` : l.item.name,
    quantity: l.quantity,
    unit_price_cents: l.unit_price_cents,
    options: l.options,
    note: l.note,
    line_total_cents: l.line_total_cents,
  }));
  for (const free of promo.free_items) {
    items.push({ item_id: free.id, name: `Gratis: ${free.name}`, quantity: 1, unit_price_cents: 0, options: [], note: null, line_total_cents: 0 });
  }

  const newOrder: NewOrder = {
    restaurant_id: restaurant.id,
    type: input.type,
    customer_name: input.customer.name,
    customer_phone: input.customer.phone,
    customer_phone_digits: digits,
    customer_email: input.customer.email,
    street: input.address?.street ?? null,
    house_number: input.address?.house_number ?? null,
    postcode: input.address?.postcode ?? null,
    city: input.address?.city ?? null,
    address_note: input.address?.note ?? null,
    order_note: input.order_note,
    subtotal_cents: subtotal,
    delivery_fee_cents: fee,
    discount_cents: promo.discount_cents,
    promotion_titles: promo.titles,
    total_cents: total,
    payment_method: input.payment_method,
    items,
  };

  const order = await store.createOrder(newOrder);
  return { ok: true, orderId: order.id };
}
