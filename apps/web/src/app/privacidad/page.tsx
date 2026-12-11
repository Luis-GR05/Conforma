import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Política de privacidad" };

export default function PrivacidadPage() {
  return (
    <LegalPage title="Política de privacidad" updated={{ iso: "2026-12-11", label: "11 de diciembre de 2026" }}>
      <h2>Responsable del tratamiento</h2>
      <p>
        {site.legal.holder}, con NIF {site.legal.taxId} y domicilio en {site.legal.address}. Contacto:{" "}
        <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>.
      </p>

      <h2>Qué datos tratamos y para qué</h2>
      <h3>Registro de jornada</h3>
      <ul>
        <li>Datos: nombre, correo, puesto, centro de trabajo, horas pactadas y los fichajes de entrada, salida, pausas y desplazamientos, con el lugar indicado y los kilómetros.</li>
        <li>Finalidad: que la empresa cumpla la obligación de registrar la jornada diaria (art. 34.9 del Estatuto de los Trabajadores).</li>
        <li>Papel de Conforma: tratamos estos datos como encargado del tratamiento por cuenta de cada empresa, que es la responsable.</li>
        <li>Ubicación: la app no usa el GPS del dispositivo. El lugar es el que indica la persona al fichar.</li>
      </ul>
      <h3>Cuentas de acceso</h3>
      <ul>
        <li>Datos: correo y contraseña, que guardamos cifrada con un algoritmo irreversible.</li>
        <li>Base jurídica: ejecución del contrato con la empresa (art. 6.1.b RGPD).</li>
      </ul>
      <h3>Contacto comercial</h3>
      <ul>
        <li>Datos: los que nos envíes por correo para pedir información.</li>
        <li>Base jurídica: tu consentimiento al escribirnos (art. 6.1.a RGPD).</li>
      </ul>

      <h2>Conservación</h2>
      <p>Los registros de jornada se conservan cuatro años, como exige la ley, y después se eliminan. Las cuentas de acceso, mientras la empresa mantenga el servicio. Los datos de facturación, durante los plazos legales.</p>

      <h2>Encargados del tratamiento</h2>
      <p>Usamos proveedores que tratan datos por nuestra cuenta con contrato de encargo: alojamiento de la web, base de datos en la Unión Europea, y envío de emails transaccionales. Si alguno implica transferencias internacionales, se ampara en las garantías del capítulo V del RGPD.</p>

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
