# Conforma

Landing y escáner gratuito de cumplimiento digital para pymes españolas: accesibilidad (EAA / Ley 11/2023), transparencia de IA (AI Act, art. 50), privacidad y cookies (RGPD / LSSI) y Verifactu.

## Estructura

```
apps/web        Next.js 15 (App Router): landing, API y panel
apps/worker     Servicio de escaneo (Node 20 + Playwright + axe-core)
packages/core   Tipos, datos de normas y precios, validación, reglas y puntuación
supabase        Configuración local y migraciones SQL con RLS
```

## Requisitos

- Node 20 o superior y pnpm 10 (`corepack enable`)
- Supabase CLI y Docker para la base de datos local, o un proyecto de Supabase en la nube

## Instalación local

```bash
pnpm install
cp .env.example apps/web/.env.local
pnpm dev
```

La web queda en http://localhost:3000.

### Modo de ejemplo (sin base de datos)

Con `DATA_SOURCE=memory` (el valor de `.env.example`), o sin ninguna variable de Supabase, la app funciona entera sin base de datos ni worker:

- Arranca con seis análisis de webs ficticias (dominio `.ejemplo`) ya terminados, uno de ellos fallido. Están en `/ejemplos`, enlazado desde la cabecera y bajo el formulario.
- El formulario crea análisis simulados: pasan por la cola y el progreso en unos 13 segundos y terminan con hallazgos del catálogo de ejemplo. El mismo dominio da siempre el mismo resultado.
- Se mantienen la validación de URL, el filtro de destinos internos (sin resolver DNS, porque no se visita la web) y los límites de 5 análisis por hora y 20 al día por IP.
- Los datos viven en la memoria del servidor y se pierden al reiniciarlo.

El código está en `apps/web/src/lib/server/scans/`: `memory/` (catálogo, ejemplos y repositorio en memoria) y `supabase-repository.ts`. Las rutas de la API usan `scanRepository()`, que elige uno u otro según `DATA_SOURCE`.

Para usar Supabase pon `DATA_SOURCE=supabase` y rellena sus variables.

### Base de datos

```bash
supabase start
supabase db reset
```

`supabase start` imprime la URL de la API y las claves `anon` y `service_role`; cópialas a `apps/web/.env.local` y a `apps/worker/.env`. Genera la sal de IP con `openssl rand -hex 32`.

### Worker

```bash
pnpm --filter @conforma/web exec playwright install chromium
cp .env.example apps/worker/.env
pnpm --filter @conforma/worker dev
```

El worker carga `apps/worker/.env` si lo exportas en la shell (`set -a; . apps/worker/.env; set +a`) o mediante las variables del entorno de despliegue. Sondea `claim_next_scan()` cada `WORKER_POLL_INTERVAL_MS`, procesa un escaneo cada vez con un tope de `WORKER_SCAN_TIMEOUT_MS` y reencola cada minuto los escaneos colgados.

### Flujo de un escaneo

1. `POST /api/scan` valida la URL con Zod, rechaza destinos internos (IP privadas, localhost, `.internal`, puertos no estándar y dominios que resuelven a IP internas), verifica Turnstile y llama a `create_scan()`, que aplica 5 escaneos por IP y hora y 20 por día de forma atómica.
2. El worker comprueba robots.txt, abre la portada en Chromium (cada petición del navegador pasa por el mismo filtro de destinos), ejecuta axe-core en español y repite en hasta 4 páginas clave: contacto, privacidad, accesibilidad y tienda.
3. Guarda los hallazgos y la puntuación con `complete_scan()` en una sola transacción, o el motivo con `fail_scan()`.
4. `/scan/[id]` consulta `GET /api/scan/[id]` cada 2 s y muestra progreso, puntuación y los 5 hallazgos más graves.

Modelo de acceso:

- `anon` no puede leer ninguna tabla. El resumen de un escaneo se obtiene con `get_scan_summary(uuid)` y los 5 hallazgos más graves con `get_scan_top_findings(uuid)`, ambas `security definer`.
- Los hallazgos completos se sirven desde el servidor (service role) tras verificar el token firmado del email, o por RLS al usuario propietario del sitio.
- El worker reclama trabajo con `claim_next_scan()` (`FOR UPDATE SKIP LOCKED`) y recupera escaneos colgados con `requeue_stale_scans()`; solo `service_role` puede ejecutarlas.
- La IP se guarda solo como HMAC-SHA256 con sal secreta (`IP_HASH_SALT`).
- `create_scan()`, `complete_scan()`, `fail_scan()` y `set_scan_progress()` solo las ejecuta `service_role`.

## Scripts

| Comando | Qué hace |
| --- | --- |
| `pnpm dev` | Servidor de desarrollo de la web |
| `pnpm build` | Compila la web |
| `pnpm typecheck` | TypeScript estricto en todos los paquetes |
| `pnpm lint` | ESLint de la web |
| `pnpm test` | Vitest: reglas y puntuación (core), API (web), migraciones sobre PGlite y análisis con Chromium real (worker) |
| `pnpm test:e2e` | Playwright + axe-core sobre la web compilada (`pnpm build` antes) |

La primera vez, instala Chromium para Playwright: `pnpm --filter @conforma/web exec playwright install chromium`.

## Accesibilidad de la propia web

`apps/web/e2e/a11y.spec.ts` pasa axe-core (WCAG 2.1 A/AA y buenas prácticas) en todas las páginas, en modo claro y oscuro, escritorio y móvil, y falla ante cualquier violación seria o crítica. Comprueba también `lang="es"`, landmarks, enlace de salto, foco y errores de formulario anunciados.

`apps/web/e2e/responsive.spec.ts` recorre 11 tamaños (de 320 px a 1920 px, móviles, tablets en vertical y horizontal y escritorio) y falla si alguna página tiene scroll horizontal o elementos desbordados, si el formulario del hero no se ve o si el botón parte su texto.

## Diseño

- Tokens en `apps/web/src/app/globals.css` (claro y oscuro). Acento único verde sello; rojo y ámbar solo indican gravedad. `.theme-lab` fuerza la paleta oscura en la demo del escáner.
- Tipografías autoalojadas con `next/font`: Schibsted Grotesk (todo el texto) y JetBrains Mono (código, referencias legales y datos).
- Animación con `motion`: secuencia del escáner y parallax en el hero, frase revelada con el scroll, normas apiladas, demo interactiva, ficha técnica que se descifra, pasos con progreso, informe en 3D y sello dibujado. Todo respeta `prefers-reduced-motion`.
- La demo (`apps/web/src/lib/lab-findings.ts`) usa una web ficticia con hallazgos que reproducen las reglas reales.
- Fotos de Unsplash (licencia libre) declaradas en `apps/web/src/lib/images.ts` y servidas por el optimizador de Next, sin peticiones del visitante a terceros.

## Despliegue

### Web en Vercel

1. Importa el repositorio y fija **Root Directory** en `apps/web`. Vercel detecta pnpm y el workspace.
2. Añade las variables de `.env.example` de la sección Web.
3. Aplica las migraciones al proyecto de Supabase: `supabase link --project-ref <ref>` y `supabase db push`.

La web envía CSP con nonce (middleware), HSTS, `X-Content-Type-Options`, `Referrer-Policy` y `Permissions-Policy`.

### Worker en Railway o Fly.io

La imagen (`apps/worker/Dockerfile`) parte de `mcr.microsoft.com/playwright` con la misma versión que el paquete `playwright` del worker. Se construye desde la raíz del repo:

```bash
docker build -f apps/worker/Dockerfile -t conforma-worker .
```

Variables necesarias: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` y, opcionalmente, `WORKER_POLL_INTERVAL_MS`, `WORKER_SCAN_TIMEOUT_MS` y `WORKER_USER_AGENT`. No expone ningún puerto.

**Railway:** crea un servicio desde el repositorio; `railway.json` en la raíz ya indica el Dockerfile. Añade las variables en el servicio.

**Fly.io:**

```bash
fly launch --no-deploy --copy-config --config apps/worker/fly.toml
fly secrets set SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… --config apps/worker/fly.toml
fly deploy . --config apps/worker/fly.toml --dockerfile apps/worker/Dockerfile
```

Con 1 GB de memoria basta para un Chromium; para más volumen, añade réplicas: `claim_next_scan()` usa `SKIP LOCKED` y cada escaneo lo procesa una sola instancia.

## Datos legales pendientes

Antes de publicar, rellena `NEXT_PUBLIC_LEGAL_HOLDER`, `NEXT_PUBLIC_LEGAL_TAX_ID`, `NEXT_PUBLIC_LEGAL_ADDRESS` y `NEXT_PUBLIC_CONTACT_EMAIL`, y revisa los textos de `/aviso-legal`, `/privacidad`, `/cookies` y `/accesibilidad` con un profesional. Las fechas y sanciones de cada norma están en `packages/core/src/norms.ts`, revisadas a 21/10/2026.
