import { NextResponse, type NextRequest } from "next/server";

// Hosts that serve the platform itself (our own site, demo, admin) instead of one restaurant's shop.
const PLATFORM_HOSTS = (process.env.PLATFORM_HOSTS ?? "localhost,127.0.0.1")
  .split(",")
  .map((h) => h.trim().toLowerCase())
  .filter(Boolean);

function isPlatformHost(host: string) {
  return PLATFORM_HOSTS.includes(host) || host.endsWith(".vercel.app");
}

/**
 * A restaurant's own domain (e.g. pizzeria-marco.de) shows its shop at "/".
 * We rewrite such requests to /r/@<domain>/..., the same pages that serve /r/<slug>.
 */
export function proxy(request: NextRequest) {
  const host = (request.headers.get("host") ?? "").split(":")[0].toLowerCase().replace(/^www\./, "");
  if (!host || isPlatformHost(host)) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = `/r/@${host}${url.pathname === "/" ? "" : url.pathname}`;
  const headers = new Headers(request.headers);
  headers.set("x-shop-domain", host);
  return NextResponse.rewrite(url, { request: { headers } });
}

export const config = {
  // Never rewrite API routes, the kitchen/driver apps or Next.js assets.
  matcher: ["/((?!api|_next|admin|kueche|fahrer|favicon.ico|.*\\..*).*)"],
};
