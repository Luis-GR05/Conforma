import { NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/server/app/session";
import { recordPosition } from "@/lib/server/app/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "no-store" };

const fix = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  accuracy: z.number().min(0).max(100_000),
  at: z.number().int().positive(),
});

/** La app nativa manda aquí las posiciones de la jornada, en lotes, también con la app en segundo plano. */
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sesión caducada." }, { status: 401, headers });

  const parsed = z.array(fix).min(1).max(200).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Posiciones no válidas." }, { status: 400, headers });

  const latest = parsed.data.reduce((a, b) => (b.at > a.at ? b : a));
  const result = recordPosition(user.id, latest);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 409, headers });
  return NextResponse.json({ ok: true }, { headers });
}
