// The one interface the app uses for data. Two implementations:
// Supabase (real) and an in-memory demo store (no keys needed).
import type {
  ClosedDay,
  DeliveryZone,
  ItemOptionGroup,
  Menu,
  MenuCategory,
  MenuItem,
  OpeningHour,
  Option,
  OptionGroup,
  Order,
  OrderItem,
  OrderWithItems,
  Promotion,
  Restaurant,
} from "../types";

export type ShopData = {
  restaurant: Restaurant;
  hours: OpeningHour[];
  closedDays: ClosedDay[];
  zones: DeliveryZone[];
  menu: Menu;
  promotions: Promotion[];
};

export type NewOrder = Omit<
  Order,
  "id" | "number" | "status" | "payment_status" | "eta_minutes" | "reject_reason" | "driver_token" | "created_at" | "accepted_at"
> & { items: Omit<OrderItem, "id" | "order_id">[] };

export type OrderPatch = Partial<Pick<Order, "status" | "eta_minutes" | "reject_reason" | "accepted_at" | "payment_status">>;

export interface Store {
  getRestaurantBySlug(slug: string): Promise<Restaurant | null>;
  getRestaurantByDomain(domain: string): Promise<Restaurant | null>;
  getRestaurantByKitchenToken(token: string): Promise<Restaurant | null>;
  getShopData(restaurant: Restaurant): Promise<ShopData>;
  setOrdersPaused(restaurantId: string, paused: boolean): Promise<void>;
  /** True if this phone number has no earlier (non-rejected) order at the restaurant. */
  isFirstOrder(restaurantId: string, phoneDigits: string): Promise<boolean>;
  createOrder(order: NewOrder): Promise<OrderWithItems>;
  getOrder(restaurantId: string, orderId: string): Promise<OrderWithItems | null>;
  getOrderByDriverToken(token: string): Promise<{ order: OrderWithItems; restaurant: Restaurant } | null>;
  /** Orders created since the given ISO time, newest first. */
  listOrders(restaurantId: string, sinceIso: string): Promise<OrderWithItems[]>;
  updateOrder(restaurantId: string, orderId: string, patch: OrderPatch): Promise<OrderWithItems | null>;
}

/** Turns flat menu rows into sorted categories with items and their option groups. */
export function buildMenu(
  categories: MenuCategory[],
  items: MenuItem[],
  groups: OptionGroup[],
  options: Option[],
  links: ItemOptionGroup[],
): Menu {
  const bySort = <T extends { sort: number }>(a: T, b: T) => a.sort - b.sort;
  const groupsWithOptions = new Map(
    groups.map((g) => [g.id, { ...g, options: options.filter((o) => o.group_id === g.id).sort(bySort) }]),
  );
  return {
    categories: [...categories].sort(bySort).map((c) => ({
      ...c,
      items: items
        .filter((i) => i.category_id === c.id)
        .sort(bySort)
        .map((i) => ({
          ...i,
          option_groups: links
            .filter((l) => l.item_id === i.id)
            .sort(bySort)
            .map((l) => groupsWithOptions.get(l.group_id))
            .filter((g): g is NonNullable<typeof g> => Boolean(g)),
        })),
    })),
  };
}
