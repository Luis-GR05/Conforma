import { ArrowLeftIcon, CaretRightIcon, XIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddCenterForm, CompanySettingsForm } from "@/components/app/company-forms";
import { Avatar, PageTitle, Panel, Stat } from "@/components/app/ui";
import { AddUserForm } from "@/components/app/user-forms";
import { requireViewer } from "@/lib/server/app/session";
import { companyUsers, findCompany, PLANS, ROLE_LABELS, seatsUsed } from "@/lib/server/app/store";
import { deleteCompanyCenter } from "../../actions";

export const metadata: Metadata = { title: "Empresa" };

export default async function CompanyPage({ params }: { params: Promise<{ id: string }> }) {
  await requireViewer(["admin"]);
  const company = findCompany((await params).id);
  if (!company) notFound();
  const users = companyUsers(company.id).sort((a, b) => (a.role === b.role ? a.name.localeCompare(b.name, "es") : a.role === "empresa" ? -1 : 1));
  const seats = PLANS[company.plan].seats;

  return (
    <>
      <Link href="/app/empresas" className="mb-3 inline-flex min-h-10 items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeftIcon aria-hidden="true" className="size-4" />
        Empresas
      </Link>
      <PageTitle title={company.name} description={`CIF ${company.taxId} · ${company.active ? "Activa" : "Desactivada"}`} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Plan" value={<span className="font-sans text-2xl">{PLANS[company.plan].label}</span>} />
        <Stat label="Plazas usadas" value={`${seatsUsed(company.id)}/${seats ?? "∞"}`} tone="primary" />
        <Stat label="Centros" value={company.centers.length} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Panel title="Usuarios" flush>
          <ul className="divide-y divide-border">
            {users.map((u) => (
              <li key={u.id}>
                <Link href={`/app/equipo/${u.id}`} className={`flex items-center gap-3 px-4 py-3 hover:bg-surface-muted/60 sm:px-5 ${u.active ? "" : "opacity-60"}`}>
                  <Avatar name={u.name} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{u.name}</span>
                    <span className="block truncate text-xs text-muted">{u.email}</span>
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${u.role === "empresa" ? "bg-accent-soft text-accent" : "bg-surface-muted text-muted"}`}>{ROLE_LABELS[u.role]}</span>
                  <CaretRightIcon aria-hidden="true" className="size-4 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <div className="space-y-5">
          <Panel title="Plan y estado">
            <CompanySettingsForm companyId={company.id} plan={company.plan} active={company.active} />
          </Panel>
          <Panel title="Centros">
            <ul className="mb-4 flex flex-wrap gap-2">
              {company.centers.map((c) => (
                <li key={c}>
                  <form action={deleteCompanyCenter} className="flex items-center gap-1 rounded-full border border-border bg-surface py-1 pl-3 pr-1 text-sm text-ink">
                    {c}
                    <input type="hidden" name="companyId" value={company.id} />
                    <input type="hidden" name="center" value={c} />
                    <button type="submit" aria-label={`Quitar ${c}`} className="grid size-7 place-items-center rounded-full text-muted hover:bg-surface-muted hover:text-critical">
                      <XIcon aria-hidden="true" className="size-3.5" />
                    </button>
                  </form>
                </li>
              ))}
            </ul>
            <AddCenterForm companyId={company.id} />
          </Panel>
        </div>
      </div>

      <Panel title="Añadir usuario" className="mt-5">
        <AddUserForm companyId={company.id} centers={company.centers} allowCompanyRole />
      </Panel>
    </>
  );
}
