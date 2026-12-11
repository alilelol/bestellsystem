import { store } from "@/lib/data";

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const restaurant = await store.getRestaurantByKitchenToken(token);
  if (!restaurant) return Response.json({ ok: false, error: "Ungültiger Küchen-Link." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { paused?: unknown } | null;
  if (typeof body?.paused !== "boolean") return Response.json({ ok: false }, { status: 400 });
  await store.setOrdersPaused(restaurant.id, body.paused);
  return Response.json({ ok: true, paused: body.paused });
}
