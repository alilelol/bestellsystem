import "server-only";
import { check, db } from "../data/supabase-client";
import type { ClosedDay, DeliveryZone, ItemOptionGroup, MenuCategory, MenuItem, OpeningHour, Option, OptionGroup, Promotion } from "../types";

async function rows<T>(table: string, rid: string, order = "sort"): Promise<T[]> {
  return (check(await db().from(table).select("*").eq("restaurant_id", rid).order(order)) ?? []) as T[];
}

export async function loadMenuEditorData(rid: string) {
  const [categories, items, groups] = await Promise.all([
    rows<MenuCategory>("menu_categories", rid),
    rows<MenuItem>("menu_items", rid),
    rows<OptionGroup>("option_groups", rid),
  ]);
  const groupIds = groups.map((g) => g.id);
  const itemIds = items.map((i) => i.id);
  const [options, links] = await Promise.all([
    groupIds.length ? ((check(await db().from("options").select("*").in("group_id", groupIds).order("sort")) ?? []) as Option[]) : [],
    itemIds.length ? ((check(await db().from("item_option_groups").select("*").in("item_id", itemIds).order("sort")) ?? []) as ItemOptionGroup[]) : [],
  ]);
  return {
    categories,
    items: items.map((i) => ({ ...i, option_group_ids: links.filter((l) => l.item_id === i.id).map((l) => l.group_id) })),
    groups: groups.map((g) => ({ ...g, options: options.filter((o) => o.group_id === g.id) })),
  };
}

export const loadHours = (rid: string) =>
  Promise.all([rows<OpeningHour>("opening_hours", rid, "weekday"), rows<ClosedDay>("closed_days", rid, "day")]);

export const loadZones = (rid: string) => rows<DeliveryZone>("delivery_zones", rid, "postcode");

export const loadPromotions = (rid: string) => rows<Promotion>("promotions", rid);

export const loadMenuItemsSimple = async (rid: string) =>
  (check(await db().from("menu_items").select("id, name, number").eq("restaurant_id", rid).order("sort")) ?? []) as Pick<MenuItem, "id" | "name" | "number">[];
