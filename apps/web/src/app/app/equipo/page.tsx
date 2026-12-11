import { CaretRightIcon, PlusIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { Avatar, PageTitle, Panel, StatusBadge } from "@/components/app/ui";
import { AddUserForm } from "@/components/app/user-forms";
import { duration } from "@/lib/demo/timesheet";
import { requireViewer } from "@/lib/server/app/session";
import { PLANS, seatsUsed } from "@/lib/server/app/store";
import { teamOf } from "@/lib/server/app/views";

export const metadata: Metadata = { title: "Equipo" };

export default async function TeamPage() {
  const { company } = await requireViewer(["empresa"]);
  if (!company) return null;
  const team = teamOf(company.id);
  const seats = PLANS[company.plan].seats;
  const used = seatsUsed(company.id);

  return (
    <>
      <PageTitle
        title="Equipo"
        description={`${used} de ${seats ?? "ilimitadas"} plazas usadas · plan ${PLANS[company.plan].label}`}
        actions={
          <a href="#alta" className="btn btn-primary btn-sm">
            <PlusIcon aria-hidden="true" weight="bold" className="size-4" />
            Añadir persona
          </a>
        }
      />

      {seats !== null ? (
        <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-surface-muted" aria-hidden="true">
          <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(used / seats, 1) * 100}%` }} />
        </div>
      ) : null}

      <Panel flush>
        <ul className="divide-y divide-border">
          {team.map((m) => (
            <li key={m.user.id}>
              <Link href={`/app/equipo/${m.user.id}`} className={`grid grid-cols-[auto_1fr_auto] items-center gap-3 px-4 py-3 hover:bg-surface-muted/60 sm:px-5 md:grid-cols-[auto_1.4fr_1fr_1fr_auto_auto] ${m.user.active ? "" : "opacity-60"}`}>
                <Avatar name={m.user.name} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-ink">{m.user.name}</span>
                  <span className="block truncate text-xs text-muted">
                    {m.user.jobTitle || "Sin puesto"}
                    {m.user.center ? ` · ${m.user.center}` : ""}
                  </span>
                </span>
                <span className="hidden md:block">{m.user.active ? <StatusBadge status={m.status} /> : <span className="text-sm text-muted">Desactivado</span>}</span>
                <span className="hidden truncate text-sm text-muted md:block">{m.place}</span>
                <span className="text-right font-mono text-xs text-muted">
                  <span className="block text-ink md:inline">{duration(m.todayMinutes)}</span>
                  <span className="block md:hidden">{m.user.active ? "" : "desactivado"}</span>
                </span>
                <CaretRightIcon aria-hidden="true" className="hidden size-4 text-muted md:block" />
              </Link>
            </li>
          ))}
        </ul>
      </Panel>

      <div id="alta" className="scroll-mt-24">
        <Panel title="Añadir una persona" className="mt-5">
          <p className="mb-4 text-sm text-muted">Crea su acceso con un correo y una contraseña. Con ellos entra en la app y empieza a fichar.</p>
          <AddUserForm companyId={company.id} centers={company.centers} />
        </Panel>
      </div>
    </>
  );
}
