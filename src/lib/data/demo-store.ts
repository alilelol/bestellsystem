// In-memory store for demo mode. Data resets when the server restarts.
import * as demo from "../demo-data";
import type { OrderWithItems, Restaurant } from "../types";
import { buildMenu, type NewOrder, type OrderPatch, type Store } from "./store";

type DemoState = { restaurants: Restaurant[]; orders: OrderWithItems[] };

// Keep state across hot reloads in development.
const g = globalThis as unknown as { __demoState?: DemoState };
const state: DemoState = (g.__demoState ??= {
  restaurants: structuredClone(demo.demoRestaurants),
  orders: [],
});

const randomHex = (bytes: number) =>
  Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, "0")).join("");

export const demoStore: Store = {
  async getRestaurantBySlug(slug) {
    return state.restaurants.find((r) => r.slug === slug && r.is_active) ?? null;
  },
  async getRestaurantByDomain(domain) {
    return state.restaurants.find((r) => r.custom_domain === domain && r.is_active) ?? null;
  },
  async getRestaurantByKitchenToken(token) {
    return state.restaurants.find((r) => r.kitchen_token === token) ?? null;
  },
  async getShopData(restaurant) {
    const rid = restaurant.id;
    const items = demo.demoItems.filter((i) => i.restaurant_id === rid);
    return {
      restaurant,
      hours: process.env.DEMO_ALWAYS_OPEN === "1"
        ? [1, 2, 3, 4, 5, 6, 7].map((d) => ({ id: `open-${d}`, restaurant_id: rid, weekday: d, opens: "00:00", closes: "00:00" }))
        : demo.demoOpeningHours.filter((h) => h.restaurant_id === rid),
      closedDays: demo.demoClosedDays.filter((c) => c.restaurant_id === rid),
      zones: demo.demoDeliveryZones.filter((z) => z.restaurant_id === rid),
      promotions: demo.demoPromotions.filter((p) => p.restaurant_id === rid),
      menu: buildMenu(
        demo.demoCategories.filter((c) => c.restaurant_id === rid),
        items,
        demo.demoOptionGroups.filter((o) => o.restaurant_id === rid),
        demo.demoOptions,
        demo.demoItemOptionGroups.filter((l) => items.some((i) => i.id === l.item_id)),
      ),
    };
  },
  async setOrdersPaused(restaurantId, paused) {
    const r = state.restaurants.find((x) => x.id === restaurantId);
    if (r) r.orders_paused = paused;
  },
  async isFirstOrder(restaurantId, digits) {
    return !state.orders.some((o) => o.restaurant_id === restaurantId && o.customer_phone_digits === digits && o.status !== "rejected");
  },
  async createOrder(input: NewOrder) {
    const { items, ...rest } = input;
    const id = crypto.randomUUID();
    const number = state.orders.filter((o) => o.restaurant_id === rest.restaurant_id).reduce((m, o) => Math.max(m, o.number), 0) + 1;
    const order: OrderWithItems = {
      ...rest,
      id,
      number,
      status: "new",
      payment_status: "unpaid",
      eta_minutes: null,
      reject_reason: null,
      driver_token: randomHex(16),
      created_at: new Date().toISOString(),
      accepted_at: null,
      items: items.map((i) => ({ ...i, id: crypto.randomUUID(), order_id: id })),
    };
    state.orders.unshift(order);
    return structuredClone(order);
  },
  async getOrder(restaurantId, orderId) {
    const o = state.orders.find((x) => x.id === orderId && x.restaurant_id === restaurantId);
    return o ? structuredClone(o) : null;
  },
  async getOrderByDriverToken(token) {
    const o = state.orders.find((x) => x.driver_token === token);
    const r = o && state.restaurants.find((x) => x.id === o.restaurant_id);
    return o && r ? { order: structuredClone(o), restaurant: r } : null;
  },
  async listOrders(restaurantId, sinceIso) {
    return structuredClone(state.orders.filter((o) => o.restaurant_id === restaurantId && o.created_at >= sinceIso));
  },
  async updateOrder(restaurantId, orderId, patch: OrderPatch) {
    const o = state.orders.find((x) => x.id === orderId && x.restaurant_id === restaurantId);
    if (!o) return null;
    Object.assign(o, patch);
    return structuredClone(o);
  },
};
