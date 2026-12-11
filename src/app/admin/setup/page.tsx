import type { Metadata } from "next";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/components/admin/AuthForm";
import { isDemoMode } from "@/lib/data";
import { check, db } from "@/lib/data/supabase-client";
import { setupPlatform } from "../auth-actions";

export const metadata: Metadata = { title: "Einrichtung", robots: { index: false } };

export default function SetupPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-neutral-100 p-6">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-sm ring-1 ring-neutral-200">
        <Suspense fallback={<p className="text-neutral-500">Lädt …</p>}>
          <SetupContent />
        </Suspense>
      </div>
    </main>
  );
}

async function SetupContent() {
  await io();
  if (isDemoMode) return <p className="text-neutral-700">Die Einrichtung braucht eine verbundene Datenbank.</p>;
  const existing = check(await db().from("app_users").select("id").eq("role", "platform").limit(1));
  if (existing && existing.length > 0) redirect("/admin/login");
  return (
    <>
      <h1 className="text-2xl font-bold text-neutral-900">Erstes Team-Konto</h1>
      <p className="mb-6 mt-1 text-sm text-neutral-600">
        Dieses Konto verwaltet alle Restaurants. Die Seite funktioniert nur einmal.
      </p>
      <AuthForm
        action={setupPlatform}
        submitLabel="Konto anlegen"
        fields={[
          { name: "name", label: "Name", autoComplete: "name" },
          { name: "email", label: "E-Mail", type: "email", autoComplete: "username" },
          { name: "password", label: "Passwort (mind. 10 Zeichen)", type: "password", autoComplete: "new-password" },
        ]}
      />
    </>
  );
}
