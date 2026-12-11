// Supabase implementation. Runs only on the server with the service role key.
import type {
  ClosedDay,
  DeliveryZone,
  ItemOptionGroup,
  MenuCategory,
  MenuItem,
  OpeningHour,
  Option,
  OptionGroup,
  OrderWithItems,
  Promotion,
  Restaurant,
} from "../types";
import { buildMenu, type NewOrder, type Store } from "./store";
import { check, db } from "./supabase-client";

const ORDER_SELECT = "*, items:order_items(*)";

async function oneRestaurant(column: string, value: string, activeOnly = true): Promise<Restaurant | null> {
  let q = db().from("restaurants").select("*").eq(column, value);
  if (activeOnly) q = q.eq("is_active", true);
  return check(await q.maybeSingle()) as Restaurant | null;
}

export const supabaseStore: Store = {
  getRestaurantBySlug: (slug) => oneRestaurant("slug", slug),
  getRestaurantByDomain: (domain) => oneRestaurant("custom_domain", domain),
  getRestaurantByKitchenToken: (token) => oneRestaurant("kitchen_token", token, false),

  async getShopData(restaurant) {
    const rid = restaurant.id;
    const all = async <T>(table: string, column = "restaurant_id", values: string | string[] = rid): Promise<T[]> => {
      if (Array.isArray(values) && values.length === 0) return [];
      const q = db().from(table).select("*");
      const res = Array.isArray(values) ? await q.in(column, values) : await q.eq(column, values);
      return (check(res) ?? []) as T[];
    };
    const [hours, closedDays, zones, categories, items, groups, promotions] = await Promise.all([
      all<OpeningHour>("opening_hours"),
      all<ClosedDay>("closed_days"),
      all<DeliveryZone>("delivery_zones"),
      all<MenuCategory>("menu_categories"),
      all<MenuItem>("menu_items"),
      all<OptionGroup>("option_groups"),
      all<Promotion>("promotions"),
    ]);
    const [options, links] = await Promise.all([
      all<Option>("options", "group_id", groups.map((g) => g.id)),
      all<ItemOptionGroup>("item_option_groups", "item_id", items.map((i) => i.id)),
    ]);
    return { restaurant, hours, closedDays, zones, promotions, menu: buildMenu(categories, items, groups, options, links) };
  },

  async setOrdersPaused(restaurantId, paused) {
    check(await db().from("restaurants").update({ orders_paused: paused }).eq("id", restaurantId));
  },

  async isFirstOrder(restaurantId, digits) {
    const res = await db()
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("restaurant_id", restaurantId)
      .eq("customer_phone_digits", digits)
      .neq("status", "rejected");
    if (res.error) throw new Error(`Datenbankfehler: ${res.error.message}`);
    return (res.count ?? 0) === 0;
  },

  async createOrder(input: NewOrder) {
    const { items, ...order } = input;
    const created = check(await db().from("orders").insert(order).select("id").single()) as { id: string };
    const res = await db()
      .from("order_items")
      .insert(items.map((i) => ({ ...i, order_id: created.id })));
    if (res.error) {
      // Do not leave an order without items behind.
      await db().from("orders").delete().eq("id", created.id);
      throw new Error(`Datenbankfehler: ${res.error.message}`);
    }
    return (await this.getOrder(order.restaurant_id, created.id))!;
  },

  async getOrder(restaurantId, orderId) {
    return check(
      await db().from("orders").select(ORDER_SELECT).eq("id", orderId).eq("restaurant_id", restaurantId).maybeSingle(),
    ) as OrderWithItems | null;
  },

  async getOrderByDriverToken(token) {
    const order = check(await db().from("orders").select(ORDER_SELECT).eq("driver_token", token).maybeSingle()) as OrderWithItems | null;
    if (!order) return null;
    const restaurant = check(await db().from("restaurants").select("*").eq("id", order.restaurant_id).single()) as Restaurant;
    return { order, restaurant };
  },

  async listOrders(restaurantId, sinceIso) {
    return check(
      await db()
        .from("orders")
        .select(ORDER_SELECT)
        .eq("restaurant_id", restaurantId)
        .gte("created_at", sinceIso)
        .order("created_at", { ascending: false }),
    ) as OrderWithItems[];
  },

  async updateOrder(restaurantId, orderId, patch) {
    check(await db().from("orders").update(patch).eq("id", orderId).eq("restaurant_id", restaurantId));
    return this.getOrder(restaurantId, orderId);
  },
};
