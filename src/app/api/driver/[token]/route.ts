import { store } from "@/lib/data";
import { applyKitchenAction } from "@/lib/kitchen";

/** Driver marks the delivery as done. */
export async function POST(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const found = await store.getOrderByDriverToken(token);
  if (!found) return Response.json({ ok: false }, { status: 404 });
  if (found.order.status === "done") return Response.json({ ok: true });
  const result = await applyKitchenAction(found.restaurant.id, found.order.id, { action: "done" });
  return Response.json(result.ok ? { ok: true } : result, { status: result.ok ? 200 : 409 });
}
