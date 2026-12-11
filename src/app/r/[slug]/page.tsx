import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Shop } from "@/components/shop/Shop";
import { isOpen } from "@/lib/hours";
import { loadShop, resolveRestaurant, shopBasePath, toPublic } from "@/lib/shop";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const restaurant = await resolveRestaurant((await params).slug);
  if (!restaurant) return { title: "Nicht gefunden" };
  return {
    title: `${restaurant.name} – online bestellen`,
    description: restaurant.tagline ?? `Bei ${restaurant.name} in ${restaurant.city} direkt online bestellen.`,
  };
}

export default function ShopPage({ params }: Params) {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center text-neutral-500">Speisekarte wird geladen …</div>}>
      <ShopLoader params={params} />
    </Suspense>
  );
}

async function ShopLoader({ params }: Params) {
  const { slug } = await params;
  const shop = await loadShop(slug);
  if (!shop) notFound();
  return (
    <Shop
      restaurant={toPublic(shop.restaurant)}
      menu={shop.menu}
      zones={shop.zones}
      hours={shop.hours}
      closedDays={shop.closedDays}
      promotions={shop.promotions}
      open={isOpen(shop.hours, shop.closedDays)}
      basePath={await shopBasePath(shop.restaurant)}
    />
  );
}
