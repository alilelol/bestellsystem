import "server-only";
import { z } from "zod";
import { store } from "./data";
import type { OrderWithItems } from "./types";

export const kitchenActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("accept"), eta_minutes: z.number().int().min(5).max(240) }),
  z.object({ action: z.literal("reject"), reason: z.string().trim().max(200).optional() }),
  z.object({ action: z.literal("on_the_way") }),
  z.object({ action: z.literal("done") }),
]);

export type KitchenAction = z.infer<typeof kitchenActionSchema>;

/** Applies a kitchen action if it fits the current status. Returns the updated order or an error. */
export async function applyKitchenAction(
  restaurantId: string,
  orderId: string,
  action: KitchenAction,
): Promise<{ ok: true; order: OrderWithItems } | { ok: false; error: string }> {
  const order = await store.getOrder(restaurantId, orderId);
  if (!order) return { ok: false, error: "Bestellung nicht gefunden." };

  const allowed: Record<KitchenAction["action"], string[]> = {
    accept: ["new"],
    reject: ["new"],
    on_the_way: ["accepted"],
    done: ["accepted", "on_the_way"],
  };
  if (!allowed[action.action].includes(order.status)) {
    return { ok: false, error: "Die Bestellung wurde schon bearbeitet." };
  }

  const patch =
    action.action === "accept"
      ? { status: "accepted" as const, eta_minutes: action.eta_minutes, accepted_at: new Date().toISOString() }
      : action.action === "reject"
        ? { status: "rejected" as const, reject_reason: action.reason || null }
        : { status: action.action };

  const updated = await store.updateOrder(restaurantId, orderId, patch);
  return updated ? { ok: true, order: updated } : { ok: false, error: "Bestellung nicht gefunden." };
}
