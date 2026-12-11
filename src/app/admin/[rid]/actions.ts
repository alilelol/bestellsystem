"use server";
import { refresh } from "next/cache";
import { z } from "zod";
import { guard, run, type ActionResult } from "@/lib/admin/guard";
import { check, db } from "@/lib/data/supabase-client";
import { store } from "@/lib/data";
import { THEMES } from "@/lib/themes";

const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

// Settings ----------------------------------------------------------------------

const settingsSchema = z.object({
  name: z.string().trim().min(1, "Name fehlt.").max(80),
  tagline: optText(140),
  street: z.string().trim().min(1, "Straße fehlt.").max(120),
  postcode: z.string().trim().regex(/^\d{5}$/, "PLZ muss 5 Ziffern haben."),
  city: z.string().trim().min(1).max(80),
  phone: z.string().trim().min(5, "Telefonnummer fehlt.").max(40),
  email: optText(200),
  offers_delivery: z.boolean(),
  offers_pickup: z.boolean(),
  delivery_minutes: z.number().int().min(5).max(240),
  pickup_minutes: z.number().int().min(5).max(240),
  accepts_cash: z.boolean(),
  legal_owner: optText(120),
  legal_vat_id: optText(40),
  instagram_url: optText(200),
});

export async function saveSettings(rid: string, input: z.input<typeof settingsSchema>): Promise<ActionResult> {
  return run(async () => {
    await guard(rid);
    const s = settingsSchema.parse(input);
    if (!s.offers_delivery && !s.offers_pickup) throw new Error("Mindestens Lieferung oder Abholung muss an sein.");
    check(await db().from("restaurants").update(s).eq("id", rid));
    refresh();
    return "Gespeichert.";
  });
}

export async function setPaused(rid: string, paused: boolean): Promise<ActionResult> {
  return run(async () => {
    await guard(rid);
    await store.setOrdersPaused(rid, Boolean(paused));
    refresh();
  });
}

/** Creates a new secret kitchen link; the old one stops working. */
export async function rotateKitchenToken(rid: string): Promise<ActionResult> {
  return run(async () => {
    await guard(rid);
    const token = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, "0")).join("");
    check(await db().from("restaurants").update({ kitchen_token: token }).eq("id", rid));
    refresh();
    return "Neuer Küchen-Link erstellt. Den alten auf dem Tablet ersetzen.";
  });
}

// Design ------------------------------------------------------------------------

const designSchema = z.object({
  theme: z.enum(THEMES.map((t) => t.key) as [string, ...string[]]),
  primary_color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Ungültige Farbe."),
  logo_url: optText(500),
  cover_url: optText(500),
  announcement: optText(160),
});

export async function saveDesign(rid: string, input: z.input<typeof designSchema>): Promise<ActionResult> {
  return run(async () => {
    await guard(rid);
    check(await db().from("restaurants").update(designSchema.parse(input)).eq("id", rid));
    refresh();
    return "Design gespeichert.";
  });
}

// Opening hours -----------------------------------------------------------------

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Uhrzeit im Format 11:30.");
const hoursSchema = z.object({
  slots: z.array(z.object({ weekday: z.number().int().min(1).max(7), opens: time, closes: time })).max(30),
  closed: z.array(z.object({ day: z.iso.date(), reason: optText(80) })).max(100),
});

export async function saveHours(rid: string, input: z.input<typeof hoursSchema>): Promise<ActionResult> {
  return run(async () => {
    await guard(rid);
    const h = hoursSchema.parse(input);
    check(await db().from("opening_hours").delete().eq("restaurant_id", rid));
    if (h.slots.length) check(await db().from("opening_hours").insert(h.slots.map((s) => ({ ...s, restaurant_id: rid }))));
    check(await db().from("closed_days").delete().eq("restaurant_id", rid));
    const uniqueDays = [...new Map(h.closed.map((c) => [c.day, c])).values()];
    if (uniqueDays.length) check(await db().from("closed_days").insert(uniqueDays.map((c) => ({ ...c, restaurant_id: rid }))));
    refresh();
    return "Öffnungszeiten gespeichert.";
  });
}

// Delivery zones ----------------------------------------------------------------

const zonesSchema = z.object({
  zones: z
    .array(
      z.object({
        postcode: z.string().trim().regex(/^\d{5}$/, "Jede PLZ braucht 5 Ziffern."),
        min_order_cents: z.number().int().min(0).max(100000),
        fee_cents: z.number().int().min(0).max(5000),
        free_from_cents: z.number().int().min(0).max(100000).nullable(),
      }),
    )
    .max(200),
});

export async function saveZones(rid: string, input: z.input<typeof zonesSchema>): Promise<ActionResult> {
  return run(async () => {
    await guard(rid);
    const { zones } = zonesSchema.parse(input);
    const dupes = zones.map((z) => z.postcode).filter((p, i, a) => a.indexOf(p) !== i);
    if (dupes.length) throw new Error(`PLZ doppelt: ${[...new Set(dupes)].join(", ")}`);
    check(await db().from("delivery_zones").delete().eq("restaurant_id", rid));
    if (zones.length) check(await db().from("delivery_zones").insert(zones.map((z) => ({ ...z, restaurant_id: rid }))));
    refresh();
    return "Liefergebiete gespeichert.";
  });
}

// Promotions --------------------------------------------------------------------

const promoSchema = z
  .object({
    id: z.uuid().optional(),
    kind: z.enum(["percent_off", "first_order_percent", "free_delivery", "free_item"]),
    title: z.string().trim().min(1, "Titel fehlt.").max(80),
    min_order_cents: z.number().int().min(0).max(100000),
    percent: z.number().int().min(1).max(50).nullable(),
    free_item_id: z.uuid().nullable(),
    is_active: z.boolean(),
  })
  .refine((p) => !(p.kind === "percent_off" || p.kind === "first_order_percent") || p.percent, "Prozentsatz fehlt.")
  .refine((p) => p.kind !== "free_item" || p.free_item_id, "Gratis-Artikel auswählen.");

export async function savePromotion(rid: string, input: z.input<typeof promoSchema>): Promise<ActionResult> {
  return run(async () => {
    await guard(rid);
    const { id, ...p } = promoSchema.parse(input);
    if (p.free_item_id) check(await db().from("menu_items").select("id").eq("id", p.free_item_id).eq("restaurant_id", rid).single());
    const row = {
      ...p,
      percent: p.kind === "percent_off" || p.kind === "first_order_percent" ? p.percent : null,
      free_item_id: p.kind === "free_item" ? p.free_item_id : null,
    };
    if (id) check(await db().from("promotions").update(row).eq("id", id).eq("restaurant_id", rid));
    else check(await db().from("promotions").insert({ ...row, restaurant_id: rid }));
    refresh();
  });
}

export async function deletePromotion(rid: string, id: string): Promise<ActionResult> {
  return run(async () => {
    await guard(rid);
    check(await db().from("promotions").delete().eq("id", z.uuid().parse(id)).eq("restaurant_id", rid));
    refresh();
  });
}
