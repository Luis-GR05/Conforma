import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { clock } from "@/lib/demo/timesheet";
import { CITIES } from "@/lib/demo/data";
import { SESSION_COOKIE } from "@/lib/server/app/session";
import { companyUsers, daySegments, findCompany, now, previousWorkdays, sessionUser, todayKey } from "@/lib/server/app/store";

export const dynamic = "force-dynamic";

const KIND = { work: "Trabajo", travel: "Desplazamiento", pause: "Pausa" } as const;

/** Registro de un día en CSV con «;», que Excel en español abre sin asistentes. */
export async function GET(request: Request) {
  const user = sessionUser((await cookies()).get(SESSION_COOKIE)?.value);
  if (!user || user.role !== "empresa" || !user.companyId) return new NextResponse("No autorizado", { status: 401 });

  const today = todayKey();
  const requested = new URL(request.url).searchParams.get("dia");
  const day = requested && [today, ...previousWorkdays(30)].includes(requested) ? requested : today;
  const company = findCompany(user.companyId)!;

  const rows = [["Empresa", "Fecha", "Persona", "Correo", "Tipo", "Inicio", "Fin", "Lugar", "Origen", "Destino", "Km"]];
  for (const person of companyUsers(company.id).filter((u) => u.role === "cliente")) {
    for (const s of daySegments(person.id, day)) {
      rows.push([
        company.name,
        day,
        person.name,
        person.email,
        KIND[s.kind],
        clock(s.start),
        s.end === null ? (day === today ? `abierto (${clock(now())})` : "") : clock(s.end),
        s.place,
        s.from ? CITIES[s.from].name : "",
        s.to ? CITIES[s.to].name : "",
        s.km ? String(s.km) : "",
      ]);
    }
  }
  // Las celdas que empiezan por = + - @ se neutralizan para que Excel no las ejecute como fórmula.
  const cell = (value: string) => `"${(/^[=+\-@]/.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`;
  const csv = "﻿" + rows.map((r) => r.map(cell).join(";")).join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="registro-jornada-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
