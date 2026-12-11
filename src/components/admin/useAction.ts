"use client";
import { useCallback, useState, useTransition } from "react";
import type { ActionResult } from "@/lib/admin/guard";

/** Runs a server action, tracks pending state and the last error/success message. */
export function useAction() {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<{ error?: string; ok?: string } | undefined>();

  const exec = useCallback(
    (fn: () => Promise<ActionResult>, opts?: { success?: string; onSuccess?: () => void }) =>
      new Promise<boolean>((resolve) => {
        startTransition(async () => {
          try {
            const res = await fn();
            if (res.ok) {
              setResult(opts?.success || res.message ? { ok: opts?.success ?? res.message } : undefined);
              opts?.onSuccess?.();
              resolve(true);
            } else {
              setResult({ error: res.error });
              resolve(false);
            }
          } catch {
            setResult({ error: "Keine Verbindung oder Serverfehler. Bitte nochmal versuchen." });
            resolve(false);
          }
        });
      }),
    [],
  );

  return { pending, result, setResult, exec };
}
