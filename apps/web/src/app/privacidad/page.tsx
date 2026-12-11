import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Política de privacidad" };

export default function PrivacidadPage() {
  return (
    <LegalPage title="Política de privacidad" updated={{ iso: "2026-10-21", label: "21 de octubre de 2026" }}>
      <h2>Responsable del tratamiento</h2>
      <p>
        {site.legal.holder}, con NIF {site.legal.taxId} y domicilio en {site.legal.address}. Contacto:{" "}
        <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>.
      </p>

      <h2>Qué datos tratamos y para qué</h2>
      <h3>Escaneo gratuito</h3>
      <ul>
        <li>Datos: la dirección web que introduces y el resultado técnico del análisis.</li>
        <li>Dirección IP: se guarda únicamente como resumen criptográfico irreversible (hash con sal) para limitar abusos. No conservamos la IP en claro.</li>
        <li>Base jurídica: interés legítimo en prestar el servicio solicitado y en protegerlo frente a usos abusivos (art. 6.1.f RGPD).</li>
      </ul>
      <h3>Informe completo por email</h3>
      <ul>
        <li>Datos: email, nombre de la empresa si lo indicas y fecha del consentimiento.</li>
        <li>Finalidad: enviarte el informe y, si lo aceptas, información relacionada con el servicio.</li>
        <li>Base jurídica: tu consentimiento expreso (art. 6.1.a RGPD), que puedes retirar en cualquier momento.</li>
      </ul>
      <h3>Clientes de pago</h3>
      <ul>
        <li>Datos: identificación, facturación y datos necesarios para prestar el servicio contratado.</li>
        <li>Base jurídica: ejecución del contrato (art. 6.1.b RGPD) y obligaciones legales fiscales (art. 6.1.c RGPD).</li>
      </ul>

      <h2>Conservación</h2>
      <p>Los resultados de escaneos gratuitos se conservan un máximo de 12 meses. Los datos de leads, hasta que retires el consentimiento. Los datos de facturación, durante los plazos legales.</p>

      <h2>Encargados del tratamiento</h2>
      <p>Usamos proveedores que tratan datos por nuestra cuenta con contrato de encargo: alojamiento de la web, base de datos en la Unión Europea, envío de emails transaccionales, protección antiabuso y, en su caso, pasarela de pago. Si alguno implica transferencias internacionales, se ampara en las garantías del capítulo V del RGPD.</p>

      <h2>Tus derechos</h2>
      <p>
        Puedes ejercer los derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a{" "}
        <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>. Si consideras que no hemos atendido correctamente tu solicitud, puedes reclamar ante la Agencia Española de Protección de Datos (
        <a href="https://www.aepd.es" rel="noopener noreferrer">
          www.aepd.es
        </a>
        ).
      </p>
    </LegalPage>
  );
}
