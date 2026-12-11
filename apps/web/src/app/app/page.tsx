import { AdminHome } from "@/components/app/home-admin";
import { ClienteHome } from "@/components/app/home-cliente";
import { EmpresaHome } from "@/components/app/home-empresa";
import { requireViewer } from "@/lib/server/app/session";

export default async function AppHomePage() {
  const { user, company } = await requireViewer();
  if (user.role === "admin") return <AdminHome />;
  if (user.role === "empresa" && company) return <EmpresaHome company={company} />;
  return <ClienteHome user={user} />;
}
