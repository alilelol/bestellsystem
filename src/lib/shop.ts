import "server-only";
import { io } from "next/cache";
import { headers } from "next/headers";
import { store, type ShopData } from "./data";
import type { PublicRestaurant, Restaurant } from "./types";

/** The [slug] segment is either a slug or "@domain" (set by the proxy for custom domains). */
export async function resolveRestaurant(key: string): Promise<Restaurant | null> {
  await io(); // fresh data and current time on every request
  const decoded = decodeURIComponent(key);
  if (decoded.startsWith("@")) return store.getRestaurantByDomain(decoded.slice(1));
  return store.getRestaurantBySlug(decoded);
}

export async function loadShop(key: string): Promise<ShopData | null> {
  const restaurant = await resolveRestaurant(key);
  return restaurant ? store.getShopData(restaurant) : null;
}

/** Path prefix for links inside a shop: "" on the restaurant's own domain, "/r/<slug>" otherwise. */
export async function shopBasePath(restaurant: Restaurant): Promise<string> {
  const h = await headers();
  return h.get("x-shop-domain") ? "" : `/r/${restaurant.slug}`;
}

/** Strips secrets before data goes to the browser. */
export function toPublic(r: Restaurant): PublicRestaurant {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { kitchen_token, ...rest } = r;
  return rest;
}
