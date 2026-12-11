import { CaretRightIcon, PlusIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { companyUsers, PLANS, seatsUsed, state } from "@/lib/server/app/store";
import { PageTitle, Panel, Stat } from "./ui";

export function AdminHome({ title = "Inicio" }: { title?: string }) {
  const { companies, users } = state();
  const active = companies.filter((c) => c.active);
  const clients = users.filter((u) => u.role === "cliente" && u.active);

  return (
    <>
      <PageTitle
        title={title}
        description="Empresas dadas de alta en Conforma."
        actions={
          <Link href="/app/empresas#nueva" className="btn btn-primary btn-sm">
            <PlusIcon aria-hidden="true" weight="bold" className="size-4" />
            Nueva empresa
          </Link>
        }
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Empresas activas" value={active.length} hint={`de ${companies.length}`} />
        <Stat label="Clientes activos" value={clients.length} hint="personas que fichan" tone="primary" />
        <Stat label="Cuentas de empresa" value={users.filter((u) => u.role === "empresa").length} hint="responsables" />
      </div>

      <Panel title="Empresas" flush className="mt-5">
        <ul className="divide-y divide-border">
          {companies.map((c) => {
            const seats = PLANS[c.plan].seats;
            return (
              <li key={c.id}>
                <Link href={`/app/empresas/${c.id}`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-surface-muted/60 sm:px-5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{c.name}</span>
                    <span className="block truncate text-xs text-muted">
                      Plan {PLANS[c.plan].label} · {companyUsers(c.id).length} cuentas · {c.centers.length} centros
                    </span>
                  </span>
                  <span className="hidden text-right font-mono text-xs text-muted sm:block">
                    {seatsUsed(c.id)}/{seats ?? "∞"} plazas
                  </span>
                  {!c.active ? <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs text-muted">Desactivada</span> : null}
                  <CaretRightIcon aria-hidden="true" className="size-4 text-muted" />
                </Link>
              </li>
            );
          })}
        </ul>
      </Panel>
    </>
  );
}
