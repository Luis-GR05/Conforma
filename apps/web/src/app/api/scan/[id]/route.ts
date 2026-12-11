import { API_ERRORS, scanIdSchema, type ScanStatusResponse } from "@conforma/core";
import { NextResponse } from "next/server";
import { scanRepository } from "@/lib/server/scans";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "no-store" };

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!scanIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: API_ERRORS.notFound }, { status: 404, headers });
  }

  const result = await scanRepository().status(id);
  if (result.kind === "not_found") return NextResponse.json({ error: API_ERRORS.notFound }, { status: 404, headers });
  if (result.kind === "error") return NextResponse.json({ error: API_ERRORS.internal }, { status: 503, headers });
  return NextResponse.json(result.data satisfies ScanStatusResponse, { headers });
}
