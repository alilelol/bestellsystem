import { store } from "@/lib/data";
import { resolveRestaurant } from "@/lib/shop";

/** Order status for the customer's confirmation page. The order id is a random UUID only the customer knows. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const shop = new URL(request.url).searchParams.get("shop") ?? "";
  const restaurant = await resolveRestaurant(shop);
  if (!restaurant) return Response.json({ error: "not found" }, { status: 404 });
  const order = await store.getOrder(restaurant.id, id);
  if (!order) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json(
    {
      number: order.number,
      status: order.status,
      type: order.type,
      eta_minutes: order.eta_minutes,
      accepted_at: order.accepted_at,
      reject_reason: order.reject_reason,
      created_at: order.created_at,
      total_cents: order.total_cents,
      subtotal_cents: order.subtotal_cents,
      delivery_fee_cents: order.delivery_fee_cents,
      discount_cents: order.discount_cents ?? 0,
      promotion_titles: order.promotion_titles ?? [],
      payment_method: order.payment_method,
      items: order.items.map((i) => ({ name: i.name, quantity: i.quantity, options: i.options, line_total_cents: i.line_total_cents })),
    },
    { headers: { "cache-control": "no-store" } },
  );
}
