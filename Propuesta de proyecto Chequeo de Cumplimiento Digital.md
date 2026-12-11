# Propuesta de proyecto: Chequeo de Cumplimiento Digital

Oct 21, 2026 · @Chivatronik

## Resumen ejecutivo

**Conforma** (nombre provisional) es un servicio para pymes españolas que detecta y corrige incumplimientos digitales en cuatro frentes: accesibilidad web (EAA), transparencia de IA (AI Act), privacidad y cookies (RGPD/LSSI) y facturación (Verifactu). La entrada es un escáner web gratuito; los ingresos vienen de auditorías, correcciones y una suscripción mensual de vigilancia.

- **Por qué ahora:** tres normas entran o se endurecen entre agosto de 2026 y julio de 2027, y la mayoría de empresas no está preparada.
- **Por qué funciona:** el miedo a una sanción vende mejor que una web bonita, y la demanda la impone la ley, no una moda.
- **Inversión inicial:** menos de 500 €. Primer ingreso objetivo: 60–90 días.
- **Ventaja de partida:** stack ya dominado (Next.js, Supabase, Stripe) y conocimiento previo del AI Act y RGPD.

## Problema y oportunidad

Cuatro obligaciones legales coinciden en el tiempo y afectan a casi cualquier empresa con web o software de facturación.

| Norma | Qué exige | Fecha clave | A quién afecta | Dato de mercado |
| --- | --- | --- | --- | --- |
| Verifactu ([fuente](https://www.infoautonomos.com/blog/verifactu-cuando-es-obligatorio-a-quien-afecta/)) | Software de facturación con registros inalterables y trazables | 1 ene 2027 sociedades · 1 jul 2027 autónomos | Quien factura con programa (no con Word/Excel como máquina de escribir) | Sistemas a medida y TPVs pequeños deben adaptarse |
| AI Act, art. 50 ([fuente](https://ecosistemastartup.com/ai-act-2026-la-shadow-ai-deja-de-ser-invisible/)) | Avisar al usuario de que habla con una IA y etiquetar contenido generado | En vigor desde 2 ago 2026 · alto riesgo 2 dic 2027 | Toda empresa que use chatbots o contenido generado | Solo el 42% de empresas tiene política formal de IA generativa |
| Accesibilidad EAA, Ley 11/2023 ([fuente](https://jacar.es/accesibilidad-eaa-primer-ano/)) | Webs y apps usables por personas con discapacidad (WCAG) y declaración publicada | En vigor desde 28 jun 2025 | Sobre todo empresas con más de 10 empleados o más de 2 M€ de facturación | Solo \~27% de webs cumple; sanciones de hasta 1 M€; \~40 expedientes en 2025 |
| RGPD / LSSI | Aviso legal, privacidad, consentimiento de cookies previo | Vigente | Toda web comercial | Fallo habitual: trackers que cargan antes del consentimiento |

La oportunidad es un único chequeo que cubra las cuatro, en lugar de que la pyme contrate un consultor para cada una.

## Solución y producto

El producto se vende en una escalera de cuatro peldaños: escáner gratis, auditoría, corrección y vigilancia mensual.

1. **Escáner gratuito (captación).** El usuario introduce una URL y recibe en 60 segundos una puntuación de 0 a 100 y los 5 fallos más graves. Para ver el informe completo deja su email.
2. **Auditoría completa (pago único).** Informe PDF con todos los fallos, su base legal, prioridad y cómo corregirlos.
3. **Corrección (proyecto).** Se arreglan los fallos en la web del cliente y se redacta la declaración de accesibilidad, la política de IA y los textos legales.
4. **Vigilancia (suscripción).** Reescaneo mensual, alertas cuando algo se rompe e informe para enseñar a un inspector.

### Qué comprueba el escáner (MVP)

| Área | Comprobación automática | Herramienta |
| --- | --- | --- |
| Accesibilidad | Contraste, textos alternativos, formularios con etiqueta, navegación por teclado, idioma, encabezados | axe-core sobre navegador real |
| Accesibilidad | Existe página de declaración de accesibilidad | Búsqueda de enlaces y texto |
| IA | Detecta widgets de chat conocidos y si hay aviso visible de IA | Firmas de scripts + texto |
| Privacidad | Aviso legal, política de privacidad y cookies presentes | Búsqueda de enlaces |
| Privacidad | Cookies o trackers que cargan antes del consentimiento | Registro de peticiones de red |
| Seguridad básica | HTTPS, cabeceras de seguridad | Respuesta HTTP |
| Verifactu | No se ve desde la web: cuestionario de autodiagnóstico de 6 preguntas | Formulario |

Regla de producto: no vender widgets de accesibilidad "mágicos" (overlays). Se corrige el código real, que es lo que cuenta ante una inspección.

## Cliente objetivo y canales

El primer cliente es la pyme española de 10 a 250 empleados con web propia, porque es la que tiene obligación de accesibilidad y presupuesto para pagar.

| Segmento | Por qué compra | Prioridad |
| --- | --- | --- |
| E-commerce y tiendas online | Accesibilidad obligatoria, cookies, chatbots de atención | Alta |
| Turismo: hoteles, casas rurales, agencias | Reservas online, clientela internacional, servicios cubiertos por la EAA | Alta |
| Clínicas, academias, inmobiliarias | Formularios con datos personales, chatbots | Media |
| Gestorías y asesorías (como canal) | Sus clientes preguntan por Verifactu y RGPD; no tienen perfil técnico | Alta como socio |
| Agencias web pequeñas (como canal) | Pueden revender el informe con su marca | Media |

**Canales, en orden de arranque:**

1. Prospección con informe gratuito: escanear webs de empresas del segmento y enviar el resultado real por email o LinkedIn.
2. Alianzas con 2–3 gestorías: comisión del 20% por cliente traído.
3. Contenido SEO en español: "declaración de accesibilidad", "aviso chatbot IA obligatorio", "Verifactu autónomos".
4. LinkedIn personal: un caso real (anonimizado) por semana.
5. Asociaciones empresariales y cámaras de comercio: charla gratuita de 30 minutos.

## Modelo de negocio y precios

El ingreso rápido viene de auditorías y correcciones; el ingreso estable, de la suscripción. Precios orientativos de lanzamiento, a validar con los 10 primeros clientes.

| Producto | Precio (€, sin IVA) | Tipo | Coste de entrega |
| --- | --- | --- | --- |
| Escáner básico | 0 | Captación | Céntimos por escaneo |
| Auditoría completa (PDF) | 149–299 | Pago único | 1–2 h |
| Pack corrección web pequeña (hasta 15 páginas) | 490–1.200 | Proyecto | 6–15 h |
| Kit IA: política de uso, avisos, formación art. 4 | 190–390 | Pago único | 2–4 h con plantilla |
| Vigilancia mensual | 29–79 / mes | Suscripción | Automático |
| Licencia marca blanca para agencias y gestorías | 99–249 / mes | Suscripción | Automático |

Unidad económica objetivo: cliente medio = 1 auditoría + 1 corrección + 12 meses de vigilancia ≈ 1.300–2.000 € el primer año.

## Arquitectura técnica y stack

El escaneo pesado corre fuera de Vercel, en un worker con navegador real, para no chocar con los límites de tiempo de las funciones serverless.

&#91;embedded content: arquitectura · 8 componentes\]

La landing encola cada URL; el worker la abre con Playwright, ejecuta axe-core y las comprobaciones propias, y guarda el resultado. El pago desbloquea el informe completo.

| Capa | Elección | Motivo |
| --- | --- | --- |
| Frontend y API | Next.js (App Router) + Tailwind en Vercel | Stack ya dominado, plan gratuito |
| Base de datos y auth | Supabase (Postgres, RLS, Auth, Storage para PDFs) | Plan gratuito, ya conocido |
| Worker de escaneo | Node + Playwright + axe-core en Railway o Fly.io | Navegador real, sin límite de 10–60 s |
| Pagos | Stripe Checkout + Billing (suscripciones) | Facturación recurrente y portal de cliente |
| Email | Resend | Envío de informes y avisos |
| PDF | Plantilla HTML renderizada con Playwright | Mismo motor que el escáner |
| Analítica | Plausible o Umami (sin cookies) | Coherente con lo que se vende |
| Antiabuso | Rate limit por IP, Cloudflare Turnstile, lista de dominios bloqueados | Evitar que el escáner se use contra terceros |

**Modelo de datos mínimo:** `leads` (email, empresa), `sites` (url, propietario), `scans` (site, estado, puntuación, fecha), `findings` (scan, área, regla, gravedad, elemento, cómo corregir), `subscriptions` (cliente, plan, estado Stripe).

## Roadmap por fases y hitos

Cada fase solo se abre al cruzar la puerta anterior; si una puerta no se cruza en su plazo, se revisa precio o segmento antes de construir más.

&#91;embedded content: roadmap · 4 fases, 3 puertas\]

### Primeras 4 semanas, al detalle

1. **Semana 1:** dominio, landing con propuesta de valor, escáner con axe-core sobre una URL y resultado en pantalla.
2. **Semana 2:** comprobaciones de privacidad, chatbot/IA y declaración de accesibilidad; captura de email; informe por correo.
3. **Semana 3:** lista de 200 empresas objetivo, escaneo en lote, envío de 20 informes al día.
4. **Semana 4:** pago de auditoría con Stripe Checkout, primeras llamadas, primer contrato de corrección.

## Presupuesto y proyección financiera

Arrancar cuesta menos de 500 € del capital disponible; el gasto fijo mensual hasta tener clientes ronda los 15–25 €. Importes aproximados, a confirmar al contratar.

| Concepto | Coste aproximado | Cuándo |
| --- | --- | --- |
| Dominio .es o .com | 10–15 € / año | Semana 1 |
| Vercel, Supabase, Resend, Turnstile | 0 € (planes gratuitos) | Desde el inicio |
| Servidor del worker (Railway o Fly.io) | 5–15 € / mes | Semana 1 |
| Analítica sin cookies (Umami autoalojado o Plausible) | 0–9 € / mes | Semana 2 |
| Stripe | Comisión por cobro, sin cuota fija | Al primer cobro |
| Seguro de responsabilidad civil profesional | 150–300 € / año | Antes del primer contrato de corrección |
| Cuota de autónomo (tarifa reducida el primer año) | Consultar importe vigente en la Seguridad Social | Cuando la actividad sea habitual |

### Escenarios a 12 meses (hipótesis, no previsión)

| Escenario | Auditorías | Correcciones | Suscriptores al mes 12 | Recurrente mes 12 | Ingreso total año 1 |
| --- | --- | --- | --- | --- | --- |
| Pesimista | 4 × 200 € | 2 × 700 € | 3 | 150 € / mes | \~2.800 € |
| Base | 12 × 200 € | 6 × 700 € | 8 | 400 € / mes | \~8.600 € |
| Optimista | 30 × 200 € | 15 × 700 € | 25 | 1.250 € / mes | \~22.500 € |

Incluye el cobro acumulado de suscripciones durante el año. Reinversión recomendada: 20% de lo facturado vuelve al negocio, el resto sigue el plan de ahorro (colchón, Letras, indexado).

## Marco legal, riesgos y mitigación

El mayor riesgo no es técnico: es prometer cumplimiento legal sin ser abogado. Todo informe es una revisión técnica, no un dictamen jurídico.

| Riesgo | Impacto | Mitigación |
| --- | --- | --- |
| Cliente sancionado tras una auditoría | Alto | Cláusula "revisión técnica, no asesoramiento jurídico"; seguro RC; abogado colaborador para la parte legal |
| Escanear webs de terceros sin permiso | Medio | Solo páginas públicas, ritmo bajo, respeto a robots.txt, sin pruebas intrusivas |
| Falsos positivos o negativos de las herramientas automáticas | Medio | Indicar que el análisis automático solo detecta una parte de los fallos; revisión manual en la auditoría de pago |
| Competencia de grandes (consultoras, software de facturación) | Medio | Foco en pyme local, precio cerrado, trato directo y paquete único de cuatro normas |
| Aplazamiento de plazos (ya pasó con Verifactu) | Medio | No depender de una sola norma; la accesibilidad y la IA ya están en vigor |
| Abuso del escáner gratuito | Bajo | Rate limit, captcha invisible, límite diario por email |
| Tratamiento de datos de leads | Bajo | Política de privacidad propia, consentimiento expreso, datos en la UE |

Documentos legales propios antes de vender: aviso legal, política de privacidad, condiciones del servicio con limitación de responsabilidad, y declaración de accesibilidad de la propia web (predicar con el ejemplo).

## KPIs y próximos pasos

La métrica que manda es el ingreso recurrente mensual; las demás explican por qué sube o no.

| KPI | Objetivo mes 3 | Objetivo mes 12 |
| --- | --- | --- |
| Escaneos realizados | 300 | 3.000 |
| Emails captados | 60 | 600 |
| Conversión escaneo → auditoría pagada | 3% | 4% |
| Clientes de pago acumulados | 3 | 15 |
| Ingreso recurrente mensual | 50–150 € | 400 € o más |
| Gestorías o agencias socias | 1 | 3 |

### Próximos pasos

- [ ] Elegir nombre definitivo y comprar dominio
- [ ] Construir landing + escáner MVP (prompt de arranque preparado)
- [ ] Redactar textos legales propios y declaración de accesibilidad
- [ ] Lista de 200 empresas objetivo en Extremadura y Andalucía
- [ ] Plantilla de informe PDF y de email de prospección
- [ ] Contactar 5 gestorías para proponer alianza
- [ ] Consultar alta de autónomo y seguro RC antes del primer contrato

## Fuentes

- [Infoautónomos: Verifactu 2027, cuándo es obligatorio](https://www.infoautonomos.com/blog/verifactu-cuando-es-obligatorio-a-quien-afecta/)
- [Genbeta: Verifactu aplazado a 2027](https://www.genbeta.com/actualidad/gobierno-retrasa-pesadilla-para-empresas-autonomos-verifactu-no-sera-obligatorio-2027)
- [Ecosistema Startup: AI Act 2026](https://ecosistemastartup.com/ai-act-2026-la-shadow-ai-deja-de-ser-invisible/)
- [Jacar: European Accessibility Act, primer año](https://jacar.es/accesibilidad-eaa-primer-ano/)
- [Menorca.info: accesibilidad digital en España](https://www.menorca.info/actualidad/tecnologia-videojuegos-1/2025/06/27/2417731/accesibilidad-digital-vuelve-desafio-inminente-para-organizaciones-espanolas-por-nueva-normativa-europea.html)
- [Quality Travel: umbrales de la EAA](https://www.qualitytravel.it/european-accessibility-act-come-devono-adeguarsi-i-siti-web-entro-il-28-giugno/170008)
