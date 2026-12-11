import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Declaración de accesibilidad" };

export default function AccesibilidadPage() {
  return (
    <LegalPage title="Declaración de accesibilidad" updated={{ iso: "2026-10-21", label: "21 de octubre de 2026" }}>
      <p>
        {site.legal.holder} se compromete a hacer accesible este sitio web de conformidad con la Ley 11/2023, de 8 de mayo, que traspone la Directiva (UE) 2019/882 (Acta Europea de Accesibilidad), y con la norma UNE-EN 301 549, que incorpora las WCAG 2.1 de nivel AA.
      </p>

      <h2>Situación de cumplimiento</h2>
      <p>Este sitio web es <strong>parcialmente conforme</strong> con las WCAG 2.1 nivel AA. Se revisa con axe-core en cada despliegue y no presenta violaciones de gravedad seria o crítica detectables automáticamente. La revisión manual completa está en curso.</p>

      <h2>Cómo hemos hecho accesible este sitio</h2>
      <ul>
        <li>Estructura con encabezados y regiones (cabecera, navegación, contenido principal y pie).</li>
        <li>Navegación completa con teclado, enlace para saltar al contenido y foco siempre visible.</li>
        <li>Contraste de color de al menos 4,5:1 en texto normal, en modo claro y oscuro.</li>
        <li>Formularios con etiquetas visibles y mensajes de error anunciados por lectores de pantalla.</li>
        <li>Respeto de la preferencia del sistema de reducir el movimiento.</li>
      </ul>

      <h2>Contenido no accesible conocido</h2>
      <p>La comprobación antiabuso de terceros (Cloudflare Turnstile) puede mostrar, en casos excepcionales, un desafío interactivo cuya accesibilidad no controlamos. Si no puedes completarlo, escríbenos y haremos el análisis por ti.</p>

      <h2>Preparación de esta declaración</h2>
      <p>Declaración preparada el 21 de octubre de 2026 mediante autoevaluación con herramientas automáticas y revisión con teclado. Se revisará al menos una vez al año.</p>

      <h2>Observaciones y contacto</h2>
      <p>
        Si encuentras una barrera de accesibilidad o necesitas la información en otro formato, escríbenos a{" "}
        <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>. Responderemos en un plazo máximo de 20 días hábiles.
      </p>

      <h2>Procedimiento de reclamación</h2>
      <p>Si tu comunicación no recibe respuesta satisfactoria, puedes acudir a las autoridades de consumo de tu comunidad autónoma o a la Oficina de Atención a la Discapacidad (OADIS).</p>
    </LegalPage>
  );
}
