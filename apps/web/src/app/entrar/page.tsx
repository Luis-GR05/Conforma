import { ArrowLeftIcon, BuildingsIcon, ShieldCheckIcon, UserIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RegisterServiceWorker } from "@/components/app/install";
import { Wordmark } from "@/components/logo";
import { isDemoMode } from "@/lib/server/data-source";
import { currentUser } from "@/lib/server/app/session";
import { demoLogin } from "../app/actions";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Entrar",
  description: "Accede a Conforma para fichar o gestionar la jornada de tu equipo.",
};

const DEMO_ROLES = [
  { role: "cliente", label: "Cliente", detail: "Ficha tu jornada", icon: UserIcon },
  { role: "empresa", label: "Empresa", detail: "Gestiona tu equipo", icon: BuildingsIcon },
  { role: "admin", label: "Administrador", detail: "Crea empresas y cuentas", icon: ShieldCheckIcon },
] as const;

export default async function LoginPage() {
  if (await currentUser()) redirect("/app");
  const demo = isDemoMode();

  return (
    <div className="grain relative flex min-h-dvh flex-col bg-bg pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]">
      <RegisterServiceWorker />
      <div aria-hidden="true" className="topo pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,#000,transparent_70%)]" />

      <header className="relative flex items-center justify-between px-5 py-4 sm:px-8">
        <Link href="/" className="flex min-h-11 items-center gap-1.5 text-sm text-muted hover:text-ink">
          <ArrowLeftIcon aria-hidden="true" className="size-4" />
          Web
        </Link>
      </header>

      <main className="relative mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-5 pb-10">
        <Wordmark className="h-8 w-auto self-start" />
        <h1 className="mt-8 text-4xl text-ink sm:text-5xl">
          Hola de <em className="text-primary">nuevo</em>
        </h1>
        <p className="mt-2 text-muted">Entra con el correo y la contraseña que te ha dado tu empresa.</p>

        <LoginForm />

        {demo ? (
          <section aria-labelledby="demo-title" className="mt-10 border-t border-border pt-6">
            <h2 id="demo-title" className="font-sans text-sm font-semibold text-ink">
              Entrar con una cuenta de ejemplo
            </h2>
            <p className="mt-1 text-xs text-muted">Solo en esta versión de prueba, sin base de datos.</p>
            <div className="mt-4 grid gap-2">
              {DEMO_ROLES.map(({ role, label, detail, icon: RoleIcon }) => (
                <form key={role} action={demoLogin}>
                  <input type="hidden" name="role" value={role} />
                  <button type="submit" className="flex min-h-14 w-full items-center gap-3 rounded-xl border border-border bg-surface px-4 text-left transition-colors hover:border-border-strong">
                    <span className="grid size-9 place-items-center rounded-lg bg-surface-muted text-ink">
                      <RoleIcon aria-hidden="true" weight="duotone" className="size-5" />
                    </span>
                    <span>
                      <span className="block text-sm font-medium text-ink">{label}</span>
                      <span className="block text-xs text-muted">{detail}</span>
                    </span>
                  </button>
                </form>
              ))}
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
