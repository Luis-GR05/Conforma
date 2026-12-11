import { NextResponse } from "next/server";
import { z } from "zod";
import { CLOCK_ACTIONS, clockIn, resetDemo, snapshot } from "@/lib/server/demo/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "no-store" };
const bodySchema = z.object({ action: z.enum([...CLOCK_ACTIONS, "reiniciar"]) });

export function GET() {
  return NextResponse.json(snapshot(), { headers });
}

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Acción no válida." }, { status: 400, headers });

  if (parsed.data.action === "reiniciar") {
    resetDemo();
    return NextResponse.json(snapshot(), { headers });
  }
  const result = clockIn(parsed.data.action);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 409, headers });
  return NextResponse.json(result.snapshot, { headers });
}
