import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Política de cookies" };

export default function CookiesPage() {
  return (
    <LegalPage title="Política de cookies" updated={{ iso: "2026-12-11", label: "11 de diciembre de 2026" }}>
      <p>Esta web no instala cookies de análisis, publicidad ni seguimiento, ni propias ni de terceros. Por eso no te mostramos un banner de consentimiento.</p>

      <h2>Almacenamiento técnico</h2>
      <ul>
        <li>
          <strong>Preferencia de tema (localStorage, clave «theme»):</strong> recuerda si elegiste modo claro u oscuro. Se guarda solo en tu navegador, no se envía a ningún servidor y puedes borrarla desde la configuración del navegador.
        </li>
        <li>
          <strong>Sesión de usuario (cookie «conforma_sesion»):</strong> al entrar en la aplicación se usa una cookie técnica para mantener la sesión abierta durante 12 horas. Está exenta de consentimiento por ser necesaria para el servicio solicitado (art. 22.2 LSSI-CE).
        </li>
      </ul>

      <h2>Cambios</h2>
      <p>Si en el futuro incorporamos cookies que requieran consentimiento, te lo pediremos antes de instalarlas y actualizaremos esta política.</p>
    </LegalPage>
  );
}
