import type { Metadata } from "next";
import { Field, ActionForm, PasswordInput, Submit } from "@/components/app/forms";
import { InstallCard } from "@/components/app/install-card";
import { PageTitle, Panel } from "@/components/app/ui";
import { requireViewer } from "@/lib/server/app/session";
import { PLANS, ROLE_LABELS } from "@/lib/server/app/store";
import { changeOwnPassword, logout } from "../actions";

export const metadata: Metadata = { title: "Perfil" };

export default async function ProfilePage() {
  const { user, company } = await requireViewer();
  const rows = [
    ["Nombre", user.name],
    ["Correo", user.email],
    ["Rol", ROLE_LABELS[user.role]],
    ...(company ? [["Empresa", company.name], ["Plan", PLANS[company.plan].label]] : []),
    ...(user.center ? [["Centro", user.center]] : []),
    ...(user.role === "cliente" ? [["Jornada pactada", `${user.weeklyHours} h a la semana`]] : []),
  ];

  return (
    <>
      <PageTitle title="Perfil" />
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          <Panel title="Tus datos" flush>
            <dl className="divide-y divide-border">
              {rows.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 px-4 py-3 text-sm sm:px-5">
                  <dt className="text-muted">{label}</dt>
                  <dd className="min-w-0 truncate text-right text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </Panel>
          <InstallCard />
        </div>

        <div className="space-y-5">
          <Panel title="Cambiar contraseña">
            <ActionForm action={changeOwnPassword}>
              <Field label="Contraseña actual">
                <PasswordInput name="current" autoComplete="current-password" />
              </Field>
              <Field label="Nueva contraseña" hint="Al menos 8 caracteres.">
                <PasswordInput name="next" minLength={8} />
              </Field>
              <Field label="Repite la nueva contraseña">
                <PasswordInput name="repeat" minLength={8} />
              </Field>
              <Submit>Cambiar contraseña</Submit>
            </ActionForm>
          </Panel>
          <form action={logout}>
            <button type="submit" className="btn btn-danger w-full">
              Cerrar sesión
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
