import type { Metadata } from "next";
import { AuthForm } from "@/components/admin/AuthForm";
import { BRAND } from "@/lib/brand";
import { login } from "../auth-actions";

export const metadata: Metadata = { title: "Anmelden", robots: { index: false } };

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-neutral-100 p-6">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-sm ring-1 ring-neutral-200">
        <p className="text-sm font-semibold text-neutral-500">{BRAND.name}</p>
        <h1 className="mb-6 text-2xl font-bold text-neutral-900">Anmelden</h1>
        <AuthForm
          action={login}
          submitLabel="Anmelden"
          fields={[
            { name: "email", label: "E-Mail", type: "email", autoComplete: "username" },
            { name: "password", label: "Passwort", type: "password", autoComplete: "current-password" },
          ]}
        />
      </div>
    </main>
  );
}
