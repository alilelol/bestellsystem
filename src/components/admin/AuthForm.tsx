"use client";
import { useActionState } from "react";
import type { FormState } from "@/app/admin/auth-actions";
import { Button, Field, Input, Notice } from "./ui";

type Props = {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  fields: { name: string; label: string; type?: string; autoComplete?: string }[];
  submitLabel: string;
};

export function AuthForm({ action, fields, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-4">
      {fields.map((f) => (
        <Field key={f.name} label={f.label}>
          <Input name={f.name} type={f.type ?? "text"} autoComplete={f.autoComplete} required />
        </Field>
      ))}
      <Notice state={state} />
      <Button disabled={pending} className="w-full py-2.5">
        {pending ? "Bitte warten …" : submitLabel}
      </Button>
    </form>
  );
}
