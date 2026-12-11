import { store } from "@/lib/data";
import { applyKitchenAction, kitchenActionSchema } from "@/lib/kitchen";

export async function POST(request: Request, { params }: { params: Promise<{ token: string; id: string }> }) {
  const { token, id } = await params;
  const restaurant = await store.getRestaurantByKitchenToken(token);
  if (!restaurant) return Response.json({ ok: false, error: "Ungültiger Küchen-Link." }, { status: 401 });

  const parsed = kitchenActionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ ok: false, error: "Ungültige Aktion." }, { status: 400 });

  const result = await applyKitchenAction(restaurant.id, id, parsed.data);
  return Response.json(result, { status: result.ok ? 200 : 409 });
}
