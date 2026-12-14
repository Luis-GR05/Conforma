# Conforma

Control horario para equipos que trabajan fuera de la oficina: técnicos de soporte, transportistas, equipos de fotografía y audiovisual, e instaladores. La plantilla ficha desde el móvil, registra cada desplazamiento y la empresa lo ve todo en directo.

Cumple la obligación de registrar la jornada diaria (art. 34.9 del Estatuto de los Trabajadores) y conserva el registro cuatro años.

![La app en el móvil](docs/capturas/app-movil-roles.png)

## Qué incluye

**Web pública**

- `/` landing con el producto, los sectores, la normativa y preguntas frecuentes.
- `/demo` panel de demostración navegable, sin cuenta.
- `/descargar` descarga de la app nativa para Android, Windows y Mac, e instalación en iPhone desde Safari.

**Aplicación** (`/entrar` y `/app`), con tres roles:

| Rol | Qué ve y qué puede hacer |
| --- | --- |
| Administrador | Da de alta empresas, elige su plan, crea sus centros y las cuentas de sus responsables. |
| Empresa | Ve quién está trabajando o de viaje, da de alta a su equipo, revisa y exporta las jornadas en CSV, los viajes y las estadísticas. |
| Cliente | Ficha entrada, pausas, desplazamientos y salida, y consulta su historial y sus viajes. |

**Apps nativas**

| App | Carpeta | Qué hace en segundo plano |
| --- | --- | --- |
| Android (APK) | `apps/movil` | Con la jornada abierta mantiene un aviso fijo («Jornada en curso») y un servicio que sigue enviando la posición aunque se cierre la app o se bloquee la pantalla. Al fichar la salida se detiene. |
| Windows, Mac y Linux | `apps/escritorio` | Al cerrar la ventana queda en la bandeja del sistema con el estado de la jornada, arranca con el equipo y no frena los temporizadores. |

Las dos abren la web de la empresa, así que cualquier cambio en la web llega a las apps sin reinstalar. En iPhone se instala desde Safari como app web.

La empresa ve en la ficha de cada persona su última posición mientras tiene la jornada abierta.

## Puesta en marcha

Requisitos: Node 20 o superior y pnpm 10 (`corepack enable`).

```bash
pnpm install
cp .env.example apps/web/.env.local
pnpm dev
```

La web queda en http://localhost:3000. En `/entrar` hay accesos rápidos para probar los tres roles.

Los datos viven en la memoria del servidor: empresas, personas y fichajes de ejemplo se cargan al arrancar y se pierden al reiniciarlo. Las cuentas de ejemplo están en `apps/web/src/lib/server/app/store.ts`.

## Despliegue

`render.yaml` publica la web en Render: en render.com, New › Blueprint y elegir este repositorio. Cada push a `main` la vuelve a desplegar. Los datos siguen en memoria, así que en el plan gratuito se reinician cuando el servidor se duerme.

## Apps nativas

La compilación la hace GitHub Actions (`.github/workflows/apps.yml`) en cada cambio de `apps/movil` o `apps/escritorio`. En `main` publica los instaladores como última versión del repositorio y `/descargar` los enlaza desde ahí.

Configuración en GitHub (Settings › Secrets and variables › Actions):

| Nombre | Tipo | Para qué |
| --- | --- | --- |
| `CONFORMA_URL` | Variable | Dirección https de la web, por ejemplo `https://fichajes.miempresa.es`. Sin ella se compila pero no se publica. |
| `ANDROID_KEYSTORE_BASE64` | Secreto | Almacén de claves de Android en base64. Sin él cada versión se firma con una clave nueva y hay que desinstalar la anterior. |
| `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` | Secretos | Contraseñas y alias de esa clave. |

Crear la clave de Android una sola vez y guardar el archivo en lugar seguro (sin él no se pueden publicar actualizaciones):

```bash
keytool -genkeypair -keystore conforma.jks -alias conforma -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Conforma, C=ES"
base64 -w0 conforma.jks   # el resultado va en ANDROID_KEYSTORE_BASE64
```

Compilar en local (Node 24, JDK 21 y Android SDK):

```bash
cd apps/movil
CONFORMA_URL=https://fichajes.miempresa.es pnpm apk

cd apps/escritorio
CONFORMA_URL=http://localhost:3000 pnpm start   # probar contra la web en local
```

## Scripts

| Comando | Qué hace |
| --- | --- |
| `pnpm dev` | Servidor de desarrollo |
| `pnpm build` | Compilación de producción |
| `pnpm typecheck` | Comprobación de tipos |
| `pnpm lint` | ESLint |
| `pnpm test` | Pruebas unitarias (Vitest) |
| `pnpm test:e2e` | Accesibilidad y diseño adaptable (Playwright) |

## Estructura

```
apps/web/
  src/app/            Rutas: landing, demo, descargar, entrar, app y páginas legales
  src/components/     home (landing), demo, app (aplicación), ui (piezas comunes)
  src/lib/demo/       Datos y cálculos de la demostración
  src/lib/server/     Cuentas, sesiones, fichajes y vistas de la aplicación
  public/             Iconos de la app, fotos, service worker y página sin conexión
  test/  e2e/         Pruebas unitarias y de extremo a extremo
apps/movil/           App de Android (Capacitor) con jornada en segundo plano
apps/escritorio/      App de Windows, Mac y Linux (Electron) en la bandeja del sistema
docs/
  propuesta/          Propuesta del proyecto
  marca/              Manual de identidad y logotipos
  capturas/           Capturas de la web y la app
  archivo/            Documentos de la idea anterior
```

## Tecnología

Next.js 15 (App Router y server actions), React 19, Tailwind CSS 4, Motion, Phosphor Icons y Zod. Apps nativas con Capacitor 9 (Android) y Electron (escritorio). Contraseñas cifradas con scrypt, sesión en cookie httpOnly y política de seguridad de contenidos con nonce.
