import type { Metadata } from "next";
import { Dashboard } from "@/components/demo/dashboard";
import { snapshot } from "@/lib/server/demo/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Demo del panel",
  description: "Panel de control horario de ejemplo: equipo en directo, jornadas, desplazamientos y avisos.",
  robots: { index: false },
};

export default function DemoPage() {
  return <Dashboard initial={snapshot()} />;
}
