import "server-only";
import { headers } from "next/headers";
import type { Restaurant } from "./types";

/** https://host of the current request (platform domain). */
export async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Public shop address: the restaurant's own domain if set, otherwise /r/<slug> on the platform. */
export async function shopUrl(r: Pick<Restaurant, "slug" | "custom_domain">): Promise<string> {
  return r.custom_domain ? `https://${r.custom_domain}` : `${await requestOrigin()}/r/${r.slug}`;
}
