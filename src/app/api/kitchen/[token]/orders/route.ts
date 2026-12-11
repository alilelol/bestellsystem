import { store } from "@/lib/data";

/** Orders of the last 18 hours for the kitchen tablet, plus the pause switch. */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const restaurant = await store.getRestaurantByKitchenToken(token);
  if (!restaurant) return Response.json({ error: "Ungültiger Küchen-Link." }, { status: 401 });
  const since = new Date(Date.now() - 18 * 3600_000).toISOString();
  const orders = await store.listOrders(restaurant.id, since);
  return Response.json(
    { orders, paused: restaurant.orders_paused, serverTime: new Date().toISOString() },
    { headers: { "cache-control": "no-store" } },
  );
}
