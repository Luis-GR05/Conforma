import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DayBar, Legend, PageTitle, Panel, Stat, StatusBadge } from "@/components/app/ui";
import { EditUserForm, ResetPasswordForm } from "@/components/app/user-forms";
import { duration } from "@/lib/demo/timesheet";
import { requireViewer } from "@/lib/server/app/session";
import { findCompany, findUser, now, ROLE_LABELS, userDays } from "@/lib/server/app/store";
import { dayLabel, memberView, workedMinutes } from "@/lib/server/app/views";
import { toggleUser } from "../../actions";

export const metadata: Metadata = { title: "Persona" };

export default async function MemberPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user: viewer } = await requireViewer(["empresa", "admin"]);
  const member = findUser(id);
  if (!member || !member.companyId || member.role === "admin") notFound();
  // La empresa solo ve a sus clientes; el administrador, a cualquiera.
  if (viewer.role === "empresa" && (member.companyId !== viewer.companyId || member.role !== "cliente")) notFound();

  const company = findCompany(member.companyId)!;
  const view = memberView(member);
  const at = now();
  const days = userDays(member.id).slice(0, 8);
  const back = viewer.role === "admin" ? `/app/empresas/${company.id}` : "/app/equipo";
  const isSelf = viewer.id === member.id;

  return (
    <>
      <Link href={back} className="mb-3 inline-flex min-h-10 items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeftIcon aria-hidden="true" className="size-4" />
        {viewer.role === "admin" ? company.name : "Equipo"}
      </Link>
      <PageTitle
        title={member.name}
        description={`${ROLE_LABELS[member.role]} · ${member.jobTitle || "Sin puesto"} · ${member.email}`}
        actions={
          isSelf ? null : (
            <form action={toggleUser}>
              <input type="hidden" name="userId" value={member.id} />
              <input type="hidden" name="active" value={member.active ? "false" : "true"} />
              <button type="submit" className={`btn btn-sm ${member.active ? "btn-danger" : "btn-primary"}`}>
                {member.active ? "Desactivar acceso" : "Reactivar acceso"}
              </button>
            </form>
          )
        }
      />

      {member.role === "cliente" ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <Stat label="Ahora" value={<span className="font-sans text-base"><StatusBadge status={view.status} /></span>} hint={view.place} />
          <Stat label="Hoy" value={duration(view.todayMinutes)} tone="primary" />
          <Stat label="Esta semana" value={duration(view.weekMinutes)} hint={`de ${member.weeklyHours} h`} />
        </div>
      ) : null}

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        {member.role === "cliente" ? (
          <Panel title="Últimos días" flush action={<Legend />}>
            <ul className="divide-y divide-border">
              {days.map(([key, segments], index) => (
                <li key={key} className="px-4 py-3 sm:px-5">
                  <div className="flex justify-between text-sm">
                    <span className="text-ink">{dayLabel(key)}</span>
                    <span className="font-mono text-ink">{segments.length ? duration(workedMinutes(segments, index === 0 ? at : 24 * 60)) : "—"}</span>
                  </div>
                  <DayBar segments={segments} at={at} className="mt-2 h-2" />
                </li>
              ))}
            </ul>
          </Panel>
        ) : (
          <Panel title="Cuenta de empresa">
            <p className="text-sm text-muted">Esta persona gestiona el equipo de {company.name}: da de alta clientes, revisa jornadas y exporta el registro.</p>
          </Panel>
        )}

        <div className="space-y-5">
          <Panel title="Datos">
            <EditUserForm userId={member.id} centers={company.centers} jobTitle={member.jobTitle} center={member.center} weeklyHours={member.weeklyHours} />
          </Panel>
          <Panel title="Contraseña">
            <ResetPasswordForm userId={member.id} />
          </Panel>
        </div>
      </div>
    </>
  );
}
