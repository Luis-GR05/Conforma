"use client";

import { useActionState } from "react";
import { Field, FormMessage, PasswordInput, Submit } from "@/components/app/forms";
import { login, type FormState } from "../app/actions";

const initial: FormState = { ok: false, message: null };

export function LoginForm() {
  const [state, action] = useActionState(login, initial);
  return (
    <form action={action} className="mt-8 space-y-4">
      <Field label="Correo">
        <input name="email" type="email" autoComplete="username" inputMode="email" required className="input" />
      </Field>
      <Field label="Contraseña">
        <PasswordInput name="password" autoComplete="current-password" />
      </Field>
      <FormMessage state={state} />
      <Submit className="btn btn-primary min-h-12 w-full" pendingLabel="Entrando…">
        Entrar
      </Submit>
      <p className="text-center text-xs text-muted">¿Has olvidado la contraseña? Pídele una nueva a tu empresa.</p>
    </form>
  );
}
