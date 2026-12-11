import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Aviso legal" };

export default function AvisoLegalPage() {
  return (
    <LegalPage title="Aviso legal" updated={{ iso: "2026-10-21", label: "21 de octubre de 2026" }}>
      <h2>Titular del sitio web</h2>
      <p>En cumplimiento del artículo 10 de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico (LSSI-CE), se informa de los datos del titular:</p>
      <dl className="grid gap-2 sm:grid-cols-[10rem_1fr]">
        <dt className="font-semibold">Titular</dt>
        <dd>{site.legal.holder}</dd>
        <dt className="font-semibold">NIF</dt>
        <dd>{site.legal.taxId}</dd>
        <dt className="font-semibold">Domicilio</dt>
        <dd>{site.legal.address}</dd>
        <dt className="font-semibold">Email</dt>
        <dd>
          <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>
        </dd>
      </dl>

      <h2>Objeto</h2>
      <p>Este sitio ofrece un análisis técnico automatizado de páginas web públicas en materia de accesibilidad, transparencia de la inteligencia artificial, privacidad, cookies y seguridad básica, así como servicios de auditoría, corrección y vigilancia.</p>

      <h2>Naturaleza del servicio</h2>
      <p>{site.disclaimer} Los resultados reflejan el estado técnico de las páginas analizadas en el momento del análisis y pueden contener falsos positivos o no detectar determinados incumplimientos. Las decisiones legales deben tomarse con el asesoramiento de un profesional.</p>

      <h2>Uso del escáner</h2>
      <p>El usuario se compromete a no utilizar el escáner para fines ilícitos, para sobrecargar sistemas de terceros ni para eludir las limitaciones de uso. El titular puede bloquear el acceso ante usos abusivos.</p>

      <h2>Propiedad intelectual</h2>
      <p>Los contenidos, el diseño y el código de este sitio pertenecen a su titular o se usan con licencia. No se permite su reproducción con fines comerciales sin autorización.</p>

      <h2>Fotografías</h2>
      <p>
        Las fotografías proceden de{" "}
        <a href="https://unsplash.com/license" rel="noopener noreferrer">
          Unsplash
        </a>{" "}
        y se usan conforme a su licencia. Los datos que aparecen en los ejemplos de informe son ficticios.
      </p>

      <h2>Legislación aplicable</h2>
      <p>Este aviso se rige por la legislación española. Para cualquier controversia serán competentes los juzgados y tribunales que correspondan conforme a la normativa de consumidores y usuarios.</p>
    </LegalPage>
  );
}
