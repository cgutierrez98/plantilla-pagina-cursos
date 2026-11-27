# Academia Nexa IA — Plataforma Full-Stack Dockerizada

Plataforma de formación online especializada en Inteligencia Artificial (**"IA Generativa y Automatización Profesional: De Cero a Producción"**), con venta mediante pago único de **29,99 € (IVA 21 % incluido)**, Aula Virtual privada, almacenamiento S3 privado en MinIO, generación real de Diplomas PDF verificables y correos transaccionales en local.

---

## Arquitectura y Stack Tecnológico

- **Framework Full-Stack:** Next.js 15 (App Router, TypeScript) + Tailwind CSS + Lucide React
- **Base de Datos y ORM:** PostgreSQL 16 + Prisma ORM (`prisma/schema.prisma`, migraciones automáticas y `prisma/seed.ts`)
- **Autenticación y Roles:** Auth.js (NextAuth v5) con sesiones JWT seguras, registro, login, recuperación de contraseña por email y roles (`ADMIN`, `STUDENT`)
- **Pasarela de Pago:** Stripe Checkout (`stripe` SDK) + Webhook verificado criptográficamente (`/api/webhooks/stripe`) + Modo Sandbox local criptográfico para pruebas sin claves externas
- **Almacenamiento S3 Privado:** MinIO con buckets privados (`course-materials`, `certificates`) servidos mediante Presigned URLs temporales (15 min)
- **Diplomas PDF Verificables:** Generación en servidor con `pdf-lib` (`/api/certificates/generate`) al completar el 100 % de los módulos y página pública de verificación (`/verify/[code]`)
- **Correos Transaccionales:** Nodemailer + Mailpit (servidor SMTP local con interfaz web)

---

## Puesta en Marcha Rápida

1. Verifica que tienes **Docker Desktop** encendido y copia las variables de entorno si aún no existe `.env`:
   ```bash
   cp .env.example .env
   ```
2. Levanta toda la infraestructura (PostgreSQL, MinIO, Mailpit y Next.js):

   ```bash
   docker compose up -d --build
   ```

   Al arrancar, el contenedor `app` ejecuta automáticamente `npx prisma migrate deploy` y `npx tsx prisma/seed.ts`.

3. Comprueba que todos los servicios estén `healthy`:
   ```bash
   docker compose ps
   ```

---

## URLs de Servicios en Local

| Servicio                 | URL                     | Descripción                                                                                |
| :----------------------- | :---------------------- | :----------------------------------------------------------------------------------------- |
| **Web Pública y Campus** | `http://localhost:3000` | Landing de venta, `/campus`, `/admin`, `/verify`                                           |
| **Mailpit Web UI**       | `http://localhost:8025` | Bandeja local donde llegan todos los emails                                                |
| **MinIO Console**        | `http://localhost:9001` | Consola S3 (credenciales definidas en `.env`: `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD`)   |
| **PostgreSQL**           | `localhost:5433`        | BD `academia_ia` (credenciales definidas en `.env`: `POSTGRES_USER` / `POSTGRES_PASSWORD`) |

---

## Credenciales de Prueba (Seed)

Si configuras `RUN_SEED="true"` en tu `.env` local, `prisma/seed.ts` creará automáticamente estas cuentas usando las contraseñas definidas en `SEED_ADMIN_PASSWORD` y `SEED_STUDENT_PASSWORD`:

- **Administrador (`/admin`):** `admin@academia-ia.local`
- **Alumno de prueba (`/campus`):** `alumno@academia-ia.local` _(7 de 8 módulos completados para probar la generación del Diploma PDF)._

---

## Cómo usar Stripe real en Modo Test con Webhooks en local

Por defecto, si `.env` mantiene `STRIPE_SECRET_KEY="sk_test_placeholder..."` y `ALLOW_LOCAL_CHECKOUT_SANDBOX="true"`, el checkout usa una pantalla de confirmación test local que firma criptográficamente un evento `checkout.session.completed` contra `/api/webhooks/stripe`.

Para probar contra los servidores reales de **Stripe Test**:

1. Introduce tu `STRIPE_SECRET_KEY=sk_test_...` y `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...` en `.env`.
2. Inicia el perfil `stripe` de Docker Compose para levantar `stripe-cli`:
   ```bash
   docker compose --profile stripe up -d
   docker compose logs -f stripe-cli
   ```
3. Copia el `whsec_...` que imprime `stripe-cli` en tu `.env` (`STRIPE_WEBHOOK_SECRET`), y reinicia la app:
   ```bash
   docker compose up -d --force-recreate app
   ```

---

## Documentación

- **Manual de Usuario (Alumno):** [docs/MANUAL_USUARIO.md](./docs/MANUAL_USUARIO.md) ([Word](./docs/word/MANUAL_USUARIO.docx))
- **Manual de Administración:** [docs/MANUAL_ADMIN.md](./docs/MANUAL_ADMIN.md) ([Word](./docs/word/MANUAL_ADMIN.docx))
- **Documentación Técnica Interna:** [docs/DOCUMENTACION_INTERNA.md](./docs/DOCUMENTACION_INTERNA.md) ([Word](./docs/word/DOCUMENTACION_INTERNA.docx))

## Tests, Formateo y Verificación

```bash
npm run typecheck     # Verificación de tipos TypeScript
npm test              # Suite de tests unitarios (Vitest)
npm run lint          # Linter ESLint / Next.js
npm run format:check  # Comprobación de formato Prettier
```
