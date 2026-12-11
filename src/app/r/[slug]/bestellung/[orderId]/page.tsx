import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OrderStatus } from "@/components/shop/OrderStatus";
import { resolveRestaurant, shopBasePath } from "@/lib/shop";

type Params = { params: Promise<{ slug: string; orderId: string }> };

export default function OrderPage({ params }: Params) {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center text-neutral-500">Lädt …</div>}>
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: Params) {
  const { slug, orderId } = await params;
  const restaurant = await resolveRestaurant(slug);
  if (!restaurant) notFound();
  return (
    <OrderStatus
      orderId={orderId}
      shopKey={restaurant.slug}
      restaurantName={restaurant.name}
      restaurantPhone={restaurant.phone}
      brand={restaurant.primary_color}
      backHref={(await shopBasePath(restaurant)) || "/"}
    />
  );
}
