# Documentación Técnica Interna — Academia Nexa IA

> **Audiencia:** Equipo de ingeniería, mantenimiento y DevOps.  
> **Versión de plataforma:** 2.0.0 (Next.js 15 Full-Stack Dockerizado).  
> **Manual funcional para administrador:** Ver [MANUAL_ADMIN.md](./MANUAL_ADMIN.md).

---

## 1. Arquitectura General del Sistema

La plataforma sigue un patrón **monolito modular Full-Stack (BFF)** sobre **Next.js 15 App Router (TypeScript)** desplegado en modo `standalone`, orquestado con **Docker Compose** en una red puente privada (`academia-net`).

```mermaid
flowchart LR
    Browser["Navegador (Cliente)"]
    App["app: Next.js 15 (Node 22)\nSSR + API Routes + Middleware"]
    DB[("db: PostgreSQL 16\nPrisma ORM")]
    MinIO[("minio: S3 Privado\ncourse-materials / certificates")]
    Mail["mailpit / SMTP\nNodemailer"]
    Stripe["Stripe API\nCheckout + Webhooks"]

    Browser -- "HTTPS / HTTP :3000" --> App
    Browser -. "Presigned URLs 15 min (:9000)" .-> MinIO
    App -- "Prisma :5432" --> DB
    App -- "S3 SDK interno :9000" --> MinIO
    App -- "SMTP :1025" --> Mail
    App -- "Checkout Session" --> Stripe
    Stripe -- "POST /api/webhooks/stripe\n(HMAC-SHA256)" --> App
```

### Separación Servidor vs. Cliente

- **Ejecución exclusiva en servidor (Node.js):** `src/app/api/**`, Server Components (`src/app/**/page.tsx` sin `'use client'`), `src/auth.ts` y todos los módulos en `src/lib/*`. Ninguna credencial (`DATABASE_URL`, `AUTH_SECRET`, `STRIPE_SECRET_KEY`, `MINIO_ROOT_PASSWORD`) se empaqueta para el navegador.
- **Ejecución en Edge Runtime:** `src/middleware.ts` + `src/auth.config.ts` (libres de `prisma` y `bcryptjs`).
- **Ejecución en navegador (`'use client'`):** `src/components/*` y formularios interactivos. Solo consumen endpoints `/api/*` y reciben DTOs explícitamente mapeados (nunca entidades crudas con `passwordHash`).

---

## 2. Estructura del Repositorio

```text
.
├── Dockerfile                         # Build multi-stage (media-builder, deps, builder, runner)
├── docker-compose.yml                 # Stack completo (db, minio, minio-init, mailpit, app, stripe-cli)
├── docker-entrypoint.sh               # Migraciones automáticas + seed idempotente + server.js
├── .env.example                       # Plantilla de variables de entorno
├── next.config.ts                     # output: 'standalone', serverExternalPackages
├── postcss.config.mjs                 # Tailwind CSS v4 (@tailwindcss/postcss)
├── prisma/
│   ├── schema.prisma                  # Esquema relacional PostgreSQL
│   ├── seed.ts                        # Seed idempotente (DB + vídeos/PDFs en MinIO)
│   └── migrations/
│       ├── migration_lock.toml
│       └── 20261126000000_init/migration.sql
└── src/
    ├── auth.config.ts                 # Configuración Edge-safe de Auth.js v5 (JWT + callbacks)
    ├── auth.ts                        # Provider Credentials + verificación bcryptjs/Prisma
    ├── middleware.ts                  # Protección de /campus/* y /admin/*
    ├── types/next-auth.d.ts           # Tipado extendido de Session y JWT (id, role)
    ├── lib/
    │   ├── prisma.ts                  # Singleton PrismaClient
    │   ├── s3.ts                      # Cliente S3 dual (s3Internal + s3PublicSigner)
    │   ├── pdf.ts                     # Generación de diplomas y manuales PDF (pdf-lib)
    │   ├── mailer.ts                  # Nodemailer + plantillas HTML + registro en EmailLog
    │   ├── stripe.ts                  # SDK Stripe y helpers de modo sandbox/live
    │   ├── admin-guard.ts             # Guard reutilizable requireAdminSession()
    │   ├── rate-limit.ts              # Limitador de tasa por IP/email en memoria
    │   ├── upload-validation.ts       # Validación de vídeos MP4/WebM y PDFs (%PDF)
    │   ├── sanitize.ts                # escapeHtml() y escapeCsvCell() anti-Formula Injection
    │   ├── env.ts                     # Validación estricta de variables en producción
    │   └── course-content.ts          # Copy estático, stack IA, FAQs, textos legales y formatEur()
    ├── schemas/
    │   ├── auth.ts                    # Esquemas Zod de registro, login y recuperación
    │   ├── checkout.ts                # Esquemas Zod de checkout y confirmación sandbox
    │   └── course.ts                  # Esquemas Zod de módulos, progreso, contacto y automatizaciones
    ├── services/
    │   ├── course.service.ts          # Utilidades de duración, progreso y tamaños de archivo
    │   ├── order.service.ts           # Desglose IVA y fulfillPaidOrder() idempotente
    │   └── certificate.service.ts     # Emisión y descarga presignada de diplomas PDF
    ├── components/
    │   ├── Providers.tsx              # SessionProvider de NextAuth
    │   ├── CookieBanner.tsx           # Banner RGPD + evento global 'open-cookie-settings'
    │   ├── PublicLandingClient.tsx    # Portada, temario acordeón y formulario contacto
    │   ├── CampusClient.tsx           # Aula Virtual (reproductor, progreso, PDFs, diploma)
    │   └── AdminClient.tsx            # Panel Admin (CRUD módulos, MinIO, alumnos, ventas, emails)
    └── app/
        ├── layout.tsx / globals.css
        ├── page.tsx                   # Home / Landing SEO (Server Component)
        ├── legal/[slug]/page.tsx      # aviso-legal, privacidad, cookies, condiciones
        ├── login/page.tsx             # Inicio de sesión
        ├── registro/page.tsx          # Alta de cuenta STUDENT
        ├── recuperar/page.tsx         # Solicitud de recuperación de contraseña
        ├── recuperar/[token]/page.tsx # Restablecimiento con token
        ├── checkout/page.tsx          # Compra en 1 paso
        ├── checkout/sandbox/[orderId]/page.tsx # Simulador local con firma real de webhook
        ├── checkout/exito/page.tsx    # Confirmación de matrícula
        ├── campus/page.tsx            # Aula Virtual protegida
        ├── verify/page.tsx            # Buscador público de certificados
        ├── verify/[code]/page.tsx     # Verificación pública por UUID
        ├── admin/page.tsx             # Dashboard protegido (rol ADMIN)
        └── api/                       # Todos los Route Handlers REST/Webhooks
```

---

## 3. Modelo de Datos (PostgreSQL 16 + Prisma)

El esquema definido en `prisma/schema.prisma` utiliza **cuid()** como clave primaria (salvo `Certificate.code`, que almacena un UUID v4 público).

```mermaid
erDiagram
    User ||--o{ Enrollment : "se matricula"
    User ||--o{ Order : "realiza"
    User ||--o{ ModuleProgress : "registra"
    User ||--o{ Certificate : "obtiene"
    User ||--o{ PasswordResetToken : "solicita"
    Course ||--o{ Module : "contiene"
    Course ||--o{ Enrollment : "tiene"
    Course ||--o{ Order : "factura"
    Course ||--o{ Certificate : "acredita"
    Module ||--o{ Resource : "adjunta"
    Module ||--o{ ModuleProgress : "seguimiento"
```

### Restricciones e Integridad Clave

- `User.email`: único (`@unique`), normalizado siempre en minúsculas (`.trim().toLowerCase()`).
- `Module`: restricción compuesta `@@unique([courseId, number])`. Borrado en cascada de `Resource` y `ModuleProgress`.
- `Enrollment`: restricción `@@unique([userId, courseId])` para garantizar una sola matrícula activa por curso y alumno (idempotencia en webhooks).
- `Order.stripeSessionId`: único (`@unique`). Almacena precios en **céntimos** (`amountCents: 2999`, `baseAmountCents: 2479`, `vatAmountCents: 520`) evitando errores de coma flotante.
- `ModuleProgress`: `@@unique([userId, moduleId])`.
- `Certificate`: `code` único (UUID) y `@@unique([userId, courseId])`.
- `PasswordResetToken.tokenHash`: único; almacena únicamente el hash **SHA-256** del token enviado por email (nunca el token en claro), con `expiresAt` (60 min) y `usedAt`.
- `AutomationSetting`: clave única por `EmailType` (`WELCOME`, `RECOVERY`, `DIPLOMA`) para activar/pausar correos desde `/admin`.
- `EmailLog` y `ContactMessage`: auditoría persistente de envíos SMTP y consultas comerciales.

### Migraciones y Seed

- El target binario `linux-musl-openssl-3.0.x` está declarado en `prisma/schema.prisma` para compatibilidad con Alpine Linux.
- En cada arranque del contenedor `app`, `docker-entrypoint.sh` ejecuta `npx prisma migrate deploy`.
- `prisma/seed.ts` es **idempotente** (usa `upsert`, `findFirst` y `objectExists` en MinIO). **En producción**, se debe condicionar o desactivar su ejecución automática para no recrear datos de demostración.

---

## 4. Autenticación, Autorización y Seguridad

### Estrategia Auth.js v5 (`next-auth@5.0.0-beta.25`)

- **Estrategia de sesión:** `jwt` (`HttpOnly` cookie firmada con `AUTH_SECRET`, `trustHost: true`).
- **Hashing de contraseñas:** `bcryptjs` con coste `10`.
- **Autorización en doble capa:**
  1. **Capa de red (`src/middleware.ts`):** intercepta `/campus/:path*` (exige sesión autenticada) y `/admin/:path*` (exige `session.user.role === 'ADMIN'`, redirigiendo alumnos a `/campus`).
  2. **Capa de aplicación (Server Components y API):**
     - Endpoints de administración llaman obligatoriamente a `requireAdminSession()` (`src/lib/admin-guard.ts`).
     - Endpoints de materiales (`/api/materials/*`), progreso (`/api/progress`) y diplomas (`/api/certificates/generate`) comprueban explícitamente existencia de `Enrollment` para `(userId, courseId)` (salvo si el usuario es `ADMIN`).

### Recuperación de Contraseña

1. `POST /api/auth/forgot-password` genera 32 bytes aleatorios (`crypto.randomBytes(32).toString('hex')`), persiste su SHA-256 en `PasswordResetToken` con caducidad de 1 hora y envía el enlace `/recuperar/<rawToken>` por SMTP.
2. Responde siempre un `200 OK` genérico independientemente de si el email existe (previene enumeración de usuarios).
3. `POST /api/auth/reset-password` valida hash, caducidad y `usedAt === null`, y actualiza `User.passwordHash` + `usedAt` en una transacción atómica de Prisma.

---

## 5. Flujos Técnicos Críticos

### 5.1 Checkout, Stripe y Webhook Verificado

```mermaid
sequenceDiagram
    participant U as Usuario
    participant API as POST /api/checkout
    participant S as Stripe / Sandbox
    participant WH as POST /api/webhooks/stripe
    participant DB as PostgreSQL
    participant Mail as Mailpit / SMTP

    U->>API: Datos cuenta (o sesión activa)
    API->>DB: Crea User (si nuevo) + Order (PENDING)
    API-->>U: URL Stripe Checkout (o /checkout/sandbox/:id)
    U->>S: Completa pago (29,99 €)
    S->>WH: POST checkout.session.completed + stripe-signature
    WH->>WH: stripe.webhooks.constructEvent(rawBody, sig, secret)
    WH->>DB: fulfillPaidOrder(): Order=PAID + upsert Enrollment
    WH->>Mail: Envía PURCHASE_CONFIRMATION + WELCOME
    WH-->>S: 200 { received: true }
```

- **Modo Live/Test real vs. Sandbox Local:**
  - `isLiveStripeConfigured()` (`src/lib/stripe.ts`) comprueba si `STRIPE_SECRET_KEY` comienza por `sk_` y no contiene `placeholder`.
  - Si no hay clave real y `ALLOW_LOCAL_CHECKOUT_SANDBOX="true"`, `/api/checkout` redirige a `/checkout/sandbox/[orderId]`. Al confirmar, `/api/checkout/sandbox-confirm` firma un evento `checkout.session.completed` real mediante `stripe.webhooks.generateTestHeaderString()` y lo inyecta en el propio handler `/api/webhooks/stripe`, ejercitando exactamente la misma verificación criptográfica e idempotencia.
  - **En producción:** establecer siempre `ALLOW_LOCAL_CHECKOUT_SANDBOX="false"`.

### 5.2 Almacenamiento Privado S3 (MinIO) y Patrón Dual-Client

Los buckets `course-materials` y `certificates` se crean con política `private` (`mc anonymous set none`) desde `minio-init`. Ningún archivo es públicamente accesible por URL directa.

**Por qué existen dos clientes S3 en `src/lib/s3.ts`:**

- AWS SigV4 incluye la cabecera `Host` dentro de la firma criptográfica.
- Dentro de Docker, el servidor Next.js accede a MinIO en `http://minio:9000` (`s3Internal`), pero el navegador del usuario solo alcanza `http://localhost:9000` (o en producción `https://media.dominio.es`).
- Si se firmara con `minio:9000` y se reemplazara el host por string, MinIO devolvería `403 SignatureDoesNotMatch`.
- **Solución:** `s3Internal` ejecuta `PutObject`, `HeadObject` y `DeleteObject` contra `MINIO_INTERNAL_ENDPOINT`, mientras `s3PublicSigner` (configurado con `MINIO_PUBLIC_ENDPOINT`) se usa **exclusivamente** para `getSignedUrl()` (operación local sin red), produciendo firmas 100 % válidas para el navegador con TTL de **900 segundos (15 min)**.

### 5.3 Generación y Verificación de Diplomas PDF

1. `POST /api/certificates/generate` verifica: sesión + matrícula + `completedCount === publishedModules.length` (100 %).
2. Si ya existe un `Certificate` para `(userId, courseId)`, reutiliza el existente y devuelve una Presigned URL fresca (evita duplicados).
3. Si no existe:
   - Genera UUID v4 (`crypto.randomUUID()`).
   - Renderiza PDF A4 apaisado (`842x595 pt`) con `pdf-lib` (`generateCertificatePdf`). La función `sanitizePdfText()` normaliza caracteres especiales a WinAnsi (conservando tildes, `ñ` y `€`) para compatibilidad con `StandardFonts`.
   - Sube el buffer al bucket privado `certificates/<uuid>.pdf`.
   - Inserta el registro en `Certificate`, marca `Enrollment.completedAt` y envía el email `DIPLOMA` con el PDF adjunto (`sendDiplomaEmail`).
4. `/verify/[code]` consulta públicamente `Certificate` por `code` sin requerir autenticación.

### 5.4 Correos Transaccionales (`src/lib/mailer.ts`)

- Centraliza todos los envíos mediante `sendAndLogEmail()`.
- Consulta `AutomationSetting` para correos configurables (`WELCOME`, `DIPLOMA`, `RECOVERY`); los correos esenciales (`PURCHASE_CONFIRMATION`, `PASSWORD_RESET`, `CONTACT`) se envían siempre.
- Captura errores SMTP sin derribar la petición principal y registra cada intento en `EmailLog` (`SENT` o `FAILED` con `errorMessage`).

---

## 6. Catálogo de Endpoints API

| Método         | Ruta                                      | Acceso               | Descripción                                                                                                         |
| :------------- | :---------------------------------------- | :------------------- | :------------------------------------------------------------------------------------------------------------------ |
| `GET`          | `/api/health`                             | Público              | Healthcheck de Docker; ejecuta `SELECT 1` contra PostgreSQL (`200` / `503`).                                        |
| `GET/POST`     | `/api/auth/[...nextauth]`                 | Público              | Endpoints internos de Auth.js v5 (CSRF, callback credentials, session, signout).                                    |
| `POST`         | `/api/auth/register`                      | Público              | Registro de alumno (`name`, `email`, `password >= 8`), validado con Zod.                                            |
| `POST`         | `/api/auth/forgot-password`               | Público              | Genera token SHA-256 (1h) y envía correo de restablecimiento.                                                       |
| `POST`         | `/api/auth/reset-password`                | Público              | Valida token y actualiza contraseña.                                                                                |
| `POST`         | `/api/contact`                            | Público              | Persiste `ContactMessage` y envía acuse de recibo SMTP.                                                             |
| `POST`         | `/api/checkout`                           | Público / Auth       | Crea usuario (si nuevo; `409` si cuenta ya existe) + `Order` `PENDING` y devuelve URL Stripe o Sandbox.             |
| `GET`          | `/api/checkout/status`                    | Dueño / `session_id` | Consulta estado del pedido (`PENDING` / `PAID`) para auto-refresco tras pago.                                       |
| `POST`         | `/api/checkout/sandbox-confirm`           | Solo Sandbox         | Emite evento Stripe firmado con HMAC contra `/api/webhooks/stripe`.                                                 |
| `POST`         | `/api/webhooks/stripe`                    | Firma Stripe         | Verifica `stripe-signature` y procesa `checkout.session.completed`, `charge.refunded` y `checkout.session.expired`. |
| `GET/PATCH`    | `/api/profile`                            | Autenticado          | Lee y actualiza nombre completo y contraseña del alumno (`/campus/perfil`).                                         |
| `GET`          | `/api/materials/video/[moduleId]`         | Matriculado / Admin  | Devuelve Presigned URL (15 min) del vídeo MP4 en MinIO.                                                             |
| `GET`          | `/api/materials/resource/[resourceId]`    | Matriculado / Admin  | Devuelve Presigned URL (15 min, `attachment`) del PDF en MinIO.                                                     |
| `POST`         | `/api/progress`                           | Matriculado / Admin  | Marca/desmarca `completed` en `ModuleProgress` (exige `videoCompleted: true` si el módulo tiene vídeo).             |
| `POST`         | `/api/progress/watch`                     | Matriculado / Admin  | Registra latidos de visionado (`watchedSeconds`), aplica tope anti-spoofing y autocompleta al >= 95 % o `ended`.    |
| `POST`         | `/api/certificates/generate`              | Matriculado 100 %    | Genera PDF en MinIO, registra `Certificate`, envía email adjunto y devuelve URL.                                    |
| `GET`          | `/api/certificates/[code]/download`       | Dueño / Admin        | Devuelve nueva Presigned URL del diploma PDF.                                                                       |
| `GET/POST`     | `/api/admin/modules`                      | `ADMIN`              | Lista todos los módulos (incl. ocultos) / crea nuevo módulo.                                                        |
| `PATCH/DELETE` | `/api/admin/modules/[id]`                 | `ADMIN`              | Edita metadatos/publicación o elimina módulo junto con sus objetos en MinIO.                                        |
| `POST`         | `/api/admin/modules/[id]/video`           | `ADMIN`              | Valida MP4/WebM (máx. 500 MB), sube a MinIO y limpia el vídeo anterior huérfano.                                    |
| `POST`         | `/api/admin/modules/[id]/video/presign`   | `ADMIN`              | Emite Presigned PUT URL (15 min) para subida directa navegador -> S3/MinIO.                                         |
| `POST`         | `/api/admin/modules/[id]/resources`       | `ADMIN`              | Valida cabecera `%PDF` (máx. 25 MB), sube a MinIO y crea `Resource`.                                                |
| `DELETE`       | `/api/admin/resources/[id]`               | `ADMIN`              | Elimina objeto de MinIO y registro de `Resource`.                                                                   |
| `PATCH`        | `/api/admin/automations/[key]`            | `ADMIN`              | Activa/pausa automatización o edita asunto.                                                                         |
| `PATCH`        | `/api/admin/contact/[id]`                 | `ADMIN`              | Marca consulta web como leída/no leída.                                                                             |
| `GET`          | `/api/admin/export?type=students\|orders` | `ADMIN`              | Exporta CSV UTF-8 con BOM separado por `;` (compatible con Excel en España).                                        |

---

## 7. Variables de Entorno

| Variable                                  | Ámbito           | Secreto | Descripción                                                                          |
| :---------------------------------------- | :--------------- | :-----: | :----------------------------------------------------------------------------------- |
| `DATABASE_URL`                            | Runtime (Server) |   Sí    | URI de conexión PostgreSQL (`db:5432` en Docker; añadir `?sslmode=require` en prod). |
| `AUTH_SECRET`                             | Runtime (Server) |   Sí    | Clave de firma JWT de Auth.js (mín. 32 bytes aleatorios en prod).                    |
| `AUTH_URL`                                | Runtime (Server) |   No    | URL base canónica (`http://localhost:3000` / `https://tu-dominio.es`).               |
| `AUTH_TRUST_HOST`                         | Runtime (Server) |   No    | `true` detrás de proxy inverso o Docker.                                             |
| `NEXT_PUBLIC_APP_URL`                     | Build + Runtime  |   No    | URL pública usada en enlaces de emails y verificación de diplomas.                   |
| `STRIPE_SECRET_KEY`                       | Runtime (Server) |   Sí    | Clave secreta `sk_test_...` o `sk_live_...`.                                         |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`      | Build + Runtime  |   No    | Clave publicable `pk_test_...` o `pk_live_...`.                                      |
| `STRIPE_WEBHOOK_SECRET`                   | Runtime (Server) |   Sí    | Secreto `whsec_...` del endpoint `/api/webhooks/stripe`.                             |
| `ALLOW_LOCAL_CHECKOUT_SANDBOX`            | Runtime (Server) |   No    | `true` solo en local; **`false` obligatorio en producción**.                         |
| `MINIO_INTERNAL_ENDPOINT`                 | Runtime (Server) |   No    | Endpoint S3 interno (`http://minio:9000` en Docker o endpoint R2/S3).                |
| `MINIO_PUBLIC_ENDPOINT`                   | Runtime (Server) |   No    | Endpoint S3 accesible desde el navegador (`http://localhost:9000` o HTTPS en prod).  |
| `MINIO_REGION`                            | Runtime (Server) |   No    | Región S3 (`eu-west-1` o `auto` para Cloudflare R2).                                 |
| `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` | Runtime (Server) |   Sí    | Access Key y Secret Key S3/MinIO.                                                    |
| `MINIO_BUCKET_MATERIALS`                  | Runtime (Server) |   No    | Nombre del bucket privado de vídeos/PDFs (`course-materials`).                       |
| `MINIO_BUCKET_CERTIFICATES`               | Runtime (Server) |   No    | Nombre del bucket privado de diplomas (`certificates`).                              |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_FROM`   | Runtime (Server) |   No    | Servidor SMTP (`mailpit:1025` en local; Resend/Brevo/SES en prod).                   |
| `ADMIN_EMAIL`                             | Runtime (Server) |   No    | Correo de referencia del administrador.                                              |
| `NEXT_PUBLIC_MAILPIT_URL`                 | Build + Runtime  |   No    | URL del enlace a Mailpit en `/admin` (omitir o ajustar en prod).                     |

---

## 8. Operación Docker y Comandos Útiles

### Servicios definidos en `docker-compose.yml`

- `db` (`postgres:16-alpine`): puerto host `5433 -> 5432`, volumen `postgres_data`.
- `minio` (`bitnamilegacy/minio:latest`): puertos `9000` (API S3) y `9001` (Consola web), volumen `minio_data`.
- `minio-init` (`pgsty/mc:latest`): contenedor one-shot que inicializa buckets privados y termina con `Exit 0`.
- `mailpit` (`axllent/mailpit:latest`): puerto `1025` (SMTP) y `8025` (Web UI).
- `app`: imagen construida desde `Dockerfile`, puerto `3000`, espera a `db`, `minio`, `mailpit` saludables y `minio-init` completado.
- `stripe-cli` (perfil `stripe`): reenvío de webhooks en local hacia `http://app:3000/api/webhooks/stripe`.

### Comandos frecuentes de ingeniería

```bash
# Levantar o reconstruir todo el stack
docker compose up -d --build

# Ver estado de salud de todos los contenedores
docker compose ps -a

# Seguir logs de la aplicación Next.js
docker compose logs -f app

# Ejecutar migraciones o seed manualmente dentro del contenedor optimizado
docker compose exec app /opt/prisma-cli/node_modules/.bin/prisma migrate deploy --schema=/app/prisma/schema.prisma
docker compose exec app node /app/dist/seed.cjs

# Abrir consola psql contra PostgreSQL
docker compose exec db psql -U academia -d academia_ia

# Reset completo de entorno local (BORRA BD y archivos MinIO)
docker compose down -v && docker compose up -d --build

# Activar escucha real de Stripe CLI
docker compose --profile stripe up -d && docker compose logs -f stripe-cli
```

---

## 9. Checklist Técnico de Paso a Producción

Antes de desplegar a un entorno público real, verificar estos puntos obligatorios:

1. **Secretos y Git:** Añadir `.gitignore` excluyendo `.env`, `node_modules` y `.next`. Inyectar secretos solo en el gestor de secretos del proveedor (Coolify, Railway, Cloud Run, AWS Secrets Manager o `.env` con `chmod 600` en VPS).
2. **Desactivar modos locales:**
   - `ALLOW_LOCAL_CHECKOUT_SANDBOX="false"`.
   - Evitar que `docker-entrypoint.sh` ejecute `prisma/seed.ts` con datos ficticios en cada arranque (proteger con `if [ "$RUN_SEED" = "true" ]`).
   - Eliminar el recuadro de credenciales demo en `src/app/login/page.tsx`.
3. **Hardening de código:**
   - Instalar `server-only` y añadir `import 'server-only'` en `src/lib/{prisma,s3,stripe,mailer}.ts`.
   - Configurar cabeceras de seguridad HTTP en `next.config.ts` (`Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`) y _rate limiting_ en proxy/CDN sobre `/api/auth/*`, `/api/checkout` y `/api/contact`.
4. **SMTP con autenticación TLS:** Ampliar `nodemailer.createTransport` en `src/lib/mailer.ts` con `auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }` y `secure: smtpPort === 465`, configurando registros DNS SPF, DKIM y DMARC.
5. **S3 / Almacenamiento de vídeo:** Migrar MinIO a **Cloudflare R2** (0 € egress) o AWS S3 bajo HTTPS, con política CORS limitada al dominio de producción.
6. **Stripe Live:** Sustituir claves por `sk_live_` / `pk_live_`, registrar `https://<dominio>/api/webhooks/stripe` en Stripe Dashboard para `checkout.session.completed` y configurar `STRIPE_WEBHOOK_SECRET`.
7. **Resiliencia:** Backups diarios automatizados de PostgreSQL, versionado en el bucket `certificates`, monitorización de `GET /api/health` y agregación de errores (Sentry).

---

## 10. Troubleshooting Común

| Síntoma                                                     | Causa probable                                                                   | Solución                                                                                                                                         |
| :---------------------------------------------------------- | :------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------- |
| `403 SignatureDoesNotMatch` al reproducir vídeo o bajar PDF | `MINIO_PUBLIC_ENDPOINT` no coincide con el host desde el que accede el navegador | Verificar que `MINIO_PUBLIC_ENDPOINT` sea exactamente el origen público (`http://localhost:9000` en local o `https://media.dominio.es` en prod). |
| `Bind for 0.0.0.0:5432 failed`                              | Ya existe otro PostgreSQL local en el puerto `5432`                              | Mantener mapeo `5433:5432` en `docker-compose.yml` (la red interna sigue usando `db:5432`).                                                      |
| `Webhook signature verification failed`                     | `STRIPE_WEBHOOK_SECRET` no coincide con el de Stripe CLI / Dashboard             | Copiar el `whsec_...` exacto en `.env` y recrear `app` (`docker compose up -d --force-recreate app`).                                            |
| Error `UntrustedHost` en Auth.js                            | Falta `AUTH_TRUST_HOST=true` detrás de reverse proxy                             | Asegurar `AUTH_TRUST_HOST="true"` y `AUTH_URL` apuntando a la URL HTTPS pública.                                                                 |
| Error al compilar `middleware.ts`                           | Importación accidental de `prisma` o `bcryptjs` en `auth.config.ts`              | Mantener toda lógica de BD/crypto exclusivamente en `src/auth.ts`.                                                                               |
