import { placeOrder } from "@/lib/orders";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Ungültige Anfrage." }, { status: 400 });
  }
  try {
    const result = await placeOrder(body);
    return Response.json(result, { status: result.ok ? 201 : 422 });
  } catch (e) {
    console.error("placeOrder failed", e);
    return Response.json({ ok: false, error: "Technischer Fehler. Bitte ruf das Restaurant an." }, { status: 500 });
  }
}
