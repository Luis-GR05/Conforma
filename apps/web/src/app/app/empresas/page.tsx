import type { Metadata } from "next";
import { AdminHome } from "@/components/app/home-admin";
import { AddCompanyForm } from "@/components/app/company-forms";
import { Panel } from "@/components/app/ui";
import { requireViewer } from "@/lib/server/app/session";

export const metadata: Metadata = { title: "Empresas" };

export default async function CompaniesPage() {
  await requireViewer(["admin"]);
  return (
    <>
      <AdminHome title="Empresas" />
      <div id="nueva" className="scroll-mt-24">
        <Panel title="Nueva empresa" className="mt-5">
          <p className="mb-4 text-sm text-muted">Crea la empresa, elige su plan y da de alta a su responsable. Después podrá añadir a su equipo.</p>
          <AddCompanyForm />
        </Panel>
      </div>
    </>
  );
}
