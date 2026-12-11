import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { currentUser } from "@/lib/auth/session";
import { isDemoMode } from "@/lib/data";
import { check, db } from "@/lib/data/supabase-client";

/** Sends everyone to the right place: setup, login, platform overview or their restaurant. */
export default function AdminIndex() {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center text-neutral-500">Lädt …</div>}>
      <Router />
    </Suspense>
  );
}

async function Router(): Promise<never> {
  await io();
  if (isDemoMode) redirect("/admin/setup");
  const user = await currentUser();
  if (!user) {
    const platform = check(await db().from("app_users").select("id").eq("role", "platform").limit(1));
    redirect(platform && platform.length > 0 ? "/admin/login" : "/admin/setup");
  }
  if (user.role === "platform") redirect("/admin/plattform");
  redirect(`/admin/${user.restaurant_id}`);
}
