import Link from "next/link";
import { PageShell } from "@/components/page-shell";

export default function NotFound() {
  return (
    <PageShell>
      <div className="container-page max-w-2xl py-24">
        <p className="font-display text-8xl text-primary">404</p>
        <h1 className="mt-4 text-5xl text-ink">No encontramos esta página</h1>
        <p className="mt-4 text-lg text-muted">Puede que el enlace haya caducado o que la dirección tenga un error.</p>
        <Link href="/" className="btn btn-primary mt-8">
          Volver al inicio
        </Link>
      </div>
    </PageShell>
  );
}
