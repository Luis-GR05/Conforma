"use client";

import { EyeIcon, EyeSlashIcon } from "@phosphor-icons/react";
import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/app/app/actions";

type Action = (state: FormState, form: FormData) => Promise<FormState>;

const initial: FormState = { ok: false, message: null };

export function Submit({ children, className = "btn btn-primary", pendingLabel }: { children: ReactNode; className?: string; pendingLabel?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? (pendingLabel ?? "Guardando…") : children}
    </button>
  );
}

export function FormMessage({ state }: { state: FormState }) {
  if (!state.message) return <p role="status" className="sr-only" />;
  return (
    <p role={state.ok ? "status" : "alert"} className={`rounded-lg px-3 py-2 text-sm ${state.ok ? "bg-primary-soft text-primary" : "bg-critical-soft text-critical"}`}>
      {state.message}
    </p>
  );
}

/** Formulario con estado de servidor: muestra el mensaje y se vacía cuando todo va bien. */
export function ActionForm({ action, children, className = "space-y-4", resetOnSuccess = true }: { action: Action; children: ReactNode; className?: string; resetOnSuccess?: boolean }) {
  const [state, formAction] = useActionState(action, initial);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      <FormMessage state={state} />
    </form>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint ? <span className="text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

export function PasswordInput({ name, autoComplete = "new-password", required = true, minLength }: { name: string; autoComplete?: string; required?: boolean; minLength?: number }) {
  const [visible, setVisible] = useState(false);
  return (
    <span className="relative block">
      <input name={name} type={visible ? "text" : "password"} autoComplete={autoComplete} required={required} minLength={minLength} className="input pr-11" />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted hover:text-ink"
      >
        {visible ? <EyeSlashIcon aria-hidden="true" className="size-5" /> : <EyeIcon aria-hidden="true" className="size-5" />}
      </button>
    </span>
  );
}
