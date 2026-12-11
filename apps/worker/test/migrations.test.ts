import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";

const here = fileURLToPath(new URL(".", import.meta.url));
const migrationsDir = join(here, "../../../supabase/migrations");
const IP_A = "a".repeat(64);
const IP_B = "b".repeat(64);

async function freshDb(): Promise<PGlite> {
  const db = new PGlite();
  // pgcrypto no está disponible en PGlite; gen_random_uuid() es nativa desde Postgres 13.
  const strip = (sql: string) => sql.replace(/create extension if not exists pgcrypto[^;]*;/i, "");
  await db.exec(readFileSync(join(here, "supabase-stub.sql"), "utf8"));
  for (const file of readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(strip(readFileSync(join(migrationsDir, file), "utf8")));
  }
  return db;
}

async function createScan(db: PGlite, ip = IP_A, domain = "tuempresa.es") {
  const { rows } = await db.query<{ scan_id: string | null; outcome: string }>(
    "select * from public.create_scan($1, $2, $3)",
    [`https://${domain}/`, domain, ip],
  );
  return rows[0]!;
}

async function asRole<T>(db: PGlite, role: string, fn: () => Promise<T>): Promise<T> {
  await db.exec(`set role ${role}`);
  try {
    return await fn();
  } finally {
    await db.exec("reset role");
  }
}

describe("migraciones", () => {
  let db: PGlite;

  beforeEach(async () => {
    db = await freshDb();
  });

  it("crea escaneos y reutiliza el sitio público del dominio", async () => {
    const first = await createScan(db);
    const second = await createScan(db);
    expect(first.outcome).toBe("ok");
    expect(second.outcome).toBe("ok");
    const sites = await db.query("select * from public.sites");
    expect(sites.rows).toHaveLength(1);
  });

  it("aplica 5 escaneos por hora y 20 por día por IP", async () => {
    for (let i = 0; i < 5; i++) expect((await createScan(db)).outcome).toBe("ok");
    expect((await createScan(db)).outcome).toBe("rate_hour");
    expect((await createScan(db, IP_B)).outcome).toBe("ok");

    await db.exec(`update public.scans set created_at = now() - interval '2 hours' where ip_hash = '${IP_A}'`);
    for (let i = 0; i < 5; i++) expect((await createScan(db)).outcome).toBe("ok");
    await db.exec(`update public.scans set created_at = now() - interval '3 hours' where ip_hash = '${IP_A}'`);
    for (let i = 0; i < 5; i++) expect((await createScan(db)).outcome).toBe("ok");
    await db.exec(`update public.scans set created_at = now() - interval '4 hours' where ip_hash = '${IP_A}'`);
    for (let i = 0; i < 5; i++) expect((await createScan(db)).outcome).toBe("ok");
    await db.exec(`update public.scans set created_at = now() - interval '5 hours' where ip_hash = '${IP_A}'`);
    expect((await createScan(db)).outcome).toBe("rate_day");
  });

  it("la cola entrega cada escaneo una sola vez, por orden de llegada", async () => {
    const a = await createScan(db, IP_A, "a.es");
    const b = await createScan(db, IP_B, "b.es");
    const first = await db.query<{ id: string; url: string; attempts: number }>("select * from public.claim_next_scan()");
    const second = await db.query<{ id: string }>("select * from public.claim_next_scan()");
    const third = await db.query("select * from public.claim_next_scan()");
    expect(first.rows[0]).toMatchObject({ id: a.scan_id, url: "https://a.es/", attempts: 1 });
    expect(second.rows[0]?.id).toBe(b.scan_id);
    expect(third.rows).toHaveLength(0);
  });

  it("cierra el escaneo con hallazgos y expone solo el resumen y los 5 más graves", async () => {
    const { scan_id } = await createScan(db);
    await db.query("select * from public.claim_next_scan()");
    await db.query("select public.set_scan_progress($1, 40::smallint)", [scan_id]);

    const findings = ["low", "critical", "medium", "high", "high", "critical", "low"].map((severity, i) => ({
      area: "accessibility",
      rule_id: `a11y.r${i}`,
      severity,
      title: `Regla ${i}`,
      description: "d",
      legal_basis: "WCAG",
      selector: "#x",
      snippet: "<img>",
      fix: "f",
    }));
    await db.query("select public.complete_scan($1, 40::smallint, $2::jsonb, $3::jsonb)", [
      scan_id,
      JSON.stringify({ accessibility: 40 }),
      JSON.stringify(findings),
    ]);

    const summary = await asRole(db, "anon", () =>
      db.query<{ status: string; score: number; progress: number }>("select * from public.get_scan_summary($1)", [scan_id]),
    );
    expect(summary.rows[0]).toMatchObject({ status: "done", score: 40, progress: 100 });

    const top = await asRole(db, "anon", () =>
      db.query<Record<string, unknown>>("select * from public.get_scan_top_findings($1)", [scan_id]),
    );
    expect(top.rows.map((r) => r.severity)).toEqual(["critical", "critical", "high", "high", "medium"]);
    expect(Object.keys(top.rows[0] ?? {})).not.toContain("snippet");
    expect(Object.keys(top.rows[0] ?? {})).not.toContain("selector");
  });

  it("anon no puede leer tablas ni ejecutar funciones del worker", async () => {
    const { scan_id } = await createScan(db);
    await expect(asRole(db, "anon", () => db.query("select * from public.scans"))).rejects.toThrow(/permission denied/);
    await expect(asRole(db, "anon", () => db.query("select * from public.findings"))).rejects.toThrow(/permission denied/);
    await expect(asRole(db, "anon", () => db.query("select * from public.claim_next_scan()"))).rejects.toThrow(/permission denied/);
    await expect(
      asRole(db, "anon", () => db.query("select * from public.create_scan('https://x.es/', 'x.es', $1)", [IP_B])),
    ).rejects.toThrow(/permission denied/);
    await expect(asRole(db, "anon", () => db.query("select public.fail_scan($1, 'x')", [scan_id]))).rejects.toThrow(
      /permission denied/,
    );
  });

  it("authenticated solo ve los escaneos de sus sitios", async () => {
    const owner = "11111111-1111-4111-8111-111111111111";
    await db.query("insert into auth.users (id) values ($1)", [owner]);
    const { scan_id } = await createScan(db);
    const other = await createScan(db, IP_B, "otra.es");
    await db.query("update public.sites set owner_id = $1 where domain = 'tuempresa.es'", [owner]);

    await db.exec(`set request.jwt.claim.sub = '${owner}'`);
    const visible = await asRole(db, "authenticated", () => db.query<{ id: string }>("select id from public.scans"));
    expect(visible.rows.map((r) => r.id)).toEqual([scan_id]);
    expect(visible.rows.map((r) => r.id)).not.toContain(other.scan_id);
  });

  it("fail_scan registra el error y requeue_stale_scans reintenta y luego falla", async () => {
    const { scan_id } = await createScan(db);
    await db.query("select * from public.claim_next_scan()");
    await db.exec("update public.scans set started_at = now() - interval '10 minutes'");
    expect((await db.query<{ n: number }>("select public.requeue_stale_scans() as n")).rows[0]?.n).toBe(1);
    expect((await db.query<{ status: string }>("select status from public.scans")).rows[0]?.status).toBe("queued");

    await db.query("select * from public.claim_next_scan()");
    await db.exec("update public.scans set started_at = now() - interval '10 minutes'");
    await db.query("select public.requeue_stale_scans()");
    const failed = await db.query<{ status: string; error: string }>("select status, error from public.scans");
    expect(failed.rows[0]?.status).toBe("failed");

    const another = await createScan(db, IP_B, "b.es");
    await db.query("select * from public.claim_next_scan()");
    await db.query("select public.fail_scan($1, 'robots.txt no permite el análisis')", [another.scan_id]);
    const row = await db.query<{ status: string; error: string }>("select status, error from public.scans where id = $1", [
      another.scan_id,
    ]);
    expect(row.rows[0]).toEqual({ status: "failed", error: "robots.txt no permite el análisis" });
    expect(scan_id).toBeTruthy();
  });
});
