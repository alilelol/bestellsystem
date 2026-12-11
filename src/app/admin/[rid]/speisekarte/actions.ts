"use server";
import { refresh } from "next/cache";
import { z } from "zod";
import { guard, run, type ActionResult } from "@/lib/admin/guard";
import { check, db } from "@/lib/data/supabase-client";

const uuid = z.uuid();
const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

// Categories -------------------------------------------------------------------

const categorySchema = z.object({ id: uuid.optional(), name: z.string().trim().min(1, "Name fehlt.").max(80), description: optText(200) });

export async function saveCategory(rid: string, input: z.input<typeof categorySchema>): Promise<ActionResult> {
  return run(async () => {
    await guard(rid);
    const c = categorySchema.parse(input);
    if (c.id) {
      check(await db().from("menu_categories").update({ name: c.name, description: c.description }).eq("id", c.id).eq("restaurant_id", rid));
    } else {
      const last = check(await db().from("menu_categories").select("sort").eq("restaurant_id", rid).order("sort", { ascending: false }).limit(1)) as { sort: number }[];
      check(await db().from("menu_categories").insert({ restaurant_id: rid, name: c.name, description: c.description, sort: (last[0]?.sort ?? 0) + 1 }));
    }
    refresh();
  });
}

export async function deleteCategory(rid: string, id: string): Promise<ActionResult> {
  return run(async () => {
    await guard(rid);
    check(await db().from("menu_categories").delete().eq("id", uuid.parse(id)).eq("restaurant_id", rid));
    refresh();
  });
}

/** Moves a category or item one step up (-1) or down (+1) by swapping sort values. */
export async function move(rid: string, table: "menu_categories" | "menu_items", id: string, direction: -1 | 1): Promise<ActionResult> {
  return run(async () => {
    await guard(rid);
    if (table !== "menu_categories" && table !== "menu_items") throw new Error("Ungültig.");
    const row = check(await db().from(table).select("*").eq("id", uuid.parse(id)).eq("restaurant_id", rid).single()) as {
      id: string;
      sort: number;
      category_id?: string;
    };
    let q = db().from(table).select("id, sort").eq("restaurant_id", rid);
    if (table === "menu_items") q = q.eq("category_id", row.category_id!);
    const siblings = (check(await q.order("sort")) as { id: string; sort: number }[]).map((s, i) => ({ ...s, sort: i }));
    const idx = siblings.findIndex((s) => s.id === row.id);
    const swap = siblings[idx + direction];
    if (!swap) return;
    [siblings[idx].sort, swap.sort] = [swap.sort, siblings[idx].sort];
    await Promise.all(siblings.map((s) => db().from(table).update({ sort: s.sort }).eq("id", s.id).eq("restaurant_id", rid)));
    refresh();
  });
}

// Items ------------------------------------------------------------------------

const itemSchema = z.object({
  id: uuid.optional(),
  category_id: uuid,
  number: optText(10),
  name: z.string().trim().min(1, "Name fehlt.").max(100),
  description: optText(300),
  price_cents: z.number().int().min(0).max(100000),
  image_url: optText(500),
  allergens: z.array(z.string().regex(/^[A-N]$/)).max(14),
  additives: z.array(z.string().regex(/^\d{1,2}$/)).max(20),
  is_available: z.boolean(),
  option_group_ids: z.array(uuid).max(10),
});

export async function saveItem(rid: string, input: z.input<typeof itemSchema>): Promise<ActionResult> {
  return run(async () => {
    await guard(rid);
    const { option_group_ids, id, ...item } = itemSchema.parse(input);

    // category and option groups must belong to this restaurant
    check(await db().from("menu_categories").select("id").eq("id", item.category_id).eq("restaurant_id", rid).single());
    if (option_group_ids.length) {
      const groups = check(await db().from("option_groups").select("id").eq("restaurant_id", rid).in("id", option_group_ids)) as { id: string }[];
      if (groups.length !== option_group_ids.length) throw new Error("Ungültige Auswahlgruppe.");
    }

    let itemId = id;
    if (itemId) {
      check(await db().from("menu_items").update(item).eq("id", itemId).eq("restaurant_id", rid));
    } else {
      const last = check(
        await db().from("menu_items").select("sort").eq("category_id", item.category_id).order("sort", { ascending: false }).limit(1),
      ) as { sort: number }[];
      const created = check(
        await db().from("menu_items").insert({ ...item, restaurant_id: rid, sort: (last[0]?.sort ?? 0) + 1 }).select("id").single(),
      ) as { id: string };
      itemId = created.id;
    }
    check(await db().from("item_option_groups").delete().eq("item_id", itemId));
    if (option_group_ids.length) {
      check(await db().from("item_option_groups").insert(option_group_ids.map((group_id, sort) => ({ item_id: itemId, group_id, sort }))));
    }
    refresh();
  });
}

export async function deleteItem(rid: string, id: string): Promise<ActionResult> {
  return run(async () => {
    await guard(rid);
    check(await db().from("menu_items").delete().eq("id", uuid.parse(id)).eq("restaurant_id", rid));
    refresh();
  });
}

export async function setItemAvailable(rid: string, id: string, available: boolean): Promise<ActionResult> {
  return run(async () => {
    await guard(rid);
    check(await db().from("menu_items").update({ is_available: Boolean(available) }).eq("id", uuid.parse(id)).eq("restaurant_id", rid));
    refresh();
  });
}

// Option groups (sizes, extras, ...) --------------------------------------------

const groupSchema = z
  .object({
    id: uuid.optional(),
    name: z.string().trim().min(1, "Name fehlt.").max(60),
    min_select: z.number().int().min(0).max(20),
    max_select: z.number().int().min(1).max(20),
    options: z
      .array(
        z.object({
          id: uuid.optional(),
          name: z.string().trim().min(1, "Jede Auswahl braucht einen Namen.").max(80),
          price_delta_cents: z.number().int().min(-10000).max(10000),
          is_default: z.boolean(),
        }),
      )
      .min(1, "Mindestens eine Auswahl anlegen.")
      .max(40),
  })
  .refine((g) => g.min_select <= g.max_select, "„Mindestens“ darf nicht größer als „höchstens“ sein.");

export async function saveOptionGroup(rid: string, input: z.input<typeof groupSchema>): Promise<ActionResult> {
  return run(async () => {
    await guard(rid);
    const g = groupSchema.parse(input);
    let groupId = g.id;
    if (groupId) {
      check(await db().from("option_groups").update({ name: g.name, min_select: g.min_select, max_select: g.max_select }).eq("id", groupId).eq("restaurant_id", rid).select("id").single());
    } else {
      const created = check(
        await db().from("option_groups").insert({ restaurant_id: rid, name: g.name, min_select: g.min_select, max_select: g.max_select }).select("id").single(),
      ) as { id: string };
      groupId = created.id;
    }
    const existing = check(await db().from("options").select("id").eq("group_id", groupId)) as { id: string }[];
    const keep = new Set(g.options.filter((o) => o.id).map((o) => o.id!));
    const remove = existing.filter((o) => !keep.has(o.id)).map((o) => o.id);
    if (remove.length) check(await db().from("options").delete().in("id", remove));
    for (const [sort, o] of g.options.entries()) {
      const row = { name: o.name, price_delta_cents: o.price_delta_cents, is_default: o.is_default, sort, group_id: groupId };
      if (o.id && existing.some((e) => e.id === o.id)) check(await db().from("options").update(row).eq("id", o.id));
      else check(await db().from("options").insert(row));
    }
    refresh();
  });
}

export async function deleteOptionGroup(rid: string, id: string): Promise<ActionResult> {
  return run(async () => {
    await guard(rid);
    check(await db().from("option_groups").delete().eq("id", uuid.parse(id)).eq("restaurant_id", rid));
    refresh();
  });
}
