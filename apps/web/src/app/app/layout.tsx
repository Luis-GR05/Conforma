import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app/app-shell";
import { requireViewer } from "@/lib/server/app/session";
import { logout } from "./actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "App",
  robots: { index: false, follow: false },
};

export default async function AppLayout({ children }: { children: ReactNode }) {
  const { user, company } = await requireViewer();
  return (
    <AppShell role={user.role} userName={user.name} companyName={company?.name ?? null} logout={logout}>
      {children}
    </AppShell>
  );
}
