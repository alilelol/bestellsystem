import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/AdminNav";
import { requireRestaurant } from "@/lib/auth/session";
import { logout } from "../auth-actions";

export const metadata: Metadata = { title: "Verwaltung", robots: { index: false } };

type Props = { children: React.ReactNode; params: Promise<{ rid: string }> };

export default function RestaurantAdminLayout({ children, params }: Props) {
  return (
    <div className="min-h-dvh bg-neutral-100 lg:flex">
      <Suspense fallback={<div className="hidden w-60 shrink-0 border-r border-neutral-200 bg-white lg:block" />}>
        <Nav params={params} />
      </Suspense>
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}

async function Nav({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  await io();
  const { user, restaurant } = await requireRestaurant(rid);
  return (
    <AdminNav
      rid={rid}
      restaurantName={restaurant.name}
      shopUrl={`/r/${restaurant.slug}`}
      kitchenUrl={`/kueche/${restaurant.kitchen_token}`}
      isPlatform={user.role === "platform"}
      userEmail={user.email}
      logout={logout}
    />
  );
}
