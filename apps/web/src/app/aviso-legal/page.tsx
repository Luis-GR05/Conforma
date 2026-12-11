import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Aviso legal" };

export default function AvisoLegalPage() {
  return (
    <LegalPage title="Aviso legal" updated={{ iso: "2026-12-11", label: "11 de diciembre de 2026" }}>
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
      <p>Este sitio presenta Conforma, un servicio de registro de jornada para empresas con personal que trabaja fuera de la oficina, y da acceso a la aplicación con la que la plantilla ficha y la empresa gestiona el registro.</p>

      <h2>Naturaleza del servicio</h2>
      <p>{site.disclaimer} La empresa usuaria es la responsable de cumplir sus obligaciones laborales, incluida la llevanza y conservación del registro de jornada.</p>

      <h2>Uso de la aplicación</h2>
      <p>El acceso a la aplicación es personal. Cada usuario se compromete a custodiar su contraseña, a registrar sus fichajes con veracidad y a no utilizar el servicio para fines ilícitos. El titular puede suspender el acceso ante usos abusivos.</p>

      <h2>Propiedad intelectual</h2>
      <p>Los contenidos, el diseño y el código de este sitio pertenecen a su titular o se usan con licencia. No se permite su reproducción con fines comerciales sin autorización.</p>

      <h2>Fotografías</h2>
      <p>
        Las fotografías proceden de{" "}
        <a href="https://unsplash.com/license" rel="noopener noreferrer">
          Unsplash
        </a>{" "}
        y se usan conforme a su licencia. Las personas, empresas y fichajes que aparecen en la demostración son ficticios.
      </p>

      <h2>Legislación aplicable</h2>
      <p>Este aviso se rige por la legislación española. Para cualquier controversia serán competentes los juzgados y tribunales que correspondan conforme a la normativa de consumidores y usuarios.</p>
    </LegalPage>
  );
}
