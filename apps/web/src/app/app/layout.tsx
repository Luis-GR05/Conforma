import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app/app-shell";
import { NativeBridge, type JourneyState } from "@/components/app/native-bridge";
import { requireViewer } from "@/lib/server/app/session";
import { clockState, daySegments } from "@/lib/server/app/store";
import { logout } from "./actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "App",
  robots: { index: false, follow: false },
};

export default async function AppLayout({ children }: { children: ReactNode }) {
  const { user, company } = await requireViewer();
  const clock = user.role === "cliente" ? clockState(daySegments(user.id)) : "off";
  const journey: JourneyState = clock === "done" ? "off" : clock;
  return (
    <AppShell role={user.role} userName={user.name} companyName={company?.name ?? null} logout={logout}>
      <NativeBridge state={journey} />
      {children}
    </AppShell>
  );
}
