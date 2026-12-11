import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { Kitchen } from "@/components/kitchen/Kitchen";
import { store } from "@/lib/data";

export const metadata: Metadata = { title: "Küche", robots: { index: false } };

type Params = { params: Promise<{ token: string }> };

export default function KitchenPage({ params }: Params) {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center text-neutral-500">Lädt …</div>}>
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: Params) {
  const { token } = await params;
  await io();
  const restaurant = await store.getRestaurantByKitchenToken(token);
  if (!restaurant) {
    return <div className="grid min-h-dvh place-items-center p-6 text-center text-lg text-neutral-700">Ungültiger Küchen-Link.</div>;
  }
  return <Kitchen token={token} restaurantName={restaurant.name} />;
}
