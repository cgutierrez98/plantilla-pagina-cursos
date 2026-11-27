# 1. Generación de vídeo MP4 de muestra para los módulos iniciales en MinIO
FROM alpine:3.21 AS media-builder
RUN apk add --no-cache ffmpeg && mkdir -p /assets
RUN ffmpeg -y \
  -f lavfi -i color=c=0x1e1b4b:s=1280x720:d=5 \
  -f lavfi -i anullsrc=r=44100:cl=stereo \
  -t 5 -c:v libx264 -pix_fmt yuv420p -c:a aac -movflags +faststart \
  /assets/sample-lesson.mp4

# 2. Instalación de dependencias de build
FROM node:22-alpine AS deps
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --no-audit --no-fund

# 3. CLI mínimo de Prisma aislado para ejecutar migraciones sin devDependencies
FROM node:22-alpine AS prisma-cli
RUN apk add --no-cache libc6-compat openssl
WORKDIR /opt/prisma-cli
RUN npm init -y >/dev/null 2>&1 \
  && npm install --no-audit --no-fund --omit=dev prisma@6.19.3 \
  && npm cache clean --force

# 4. Compilación de Prisma Client, Next.js Standalone y seed bundleado
FROM node:22-alpine AS builder
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
ENV DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy?schema=public"
ENV AUTH_SECRET="build-time-placeholder-secret"
ENV STRIPE_SECRET_KEY="sk_test_placeholder"

RUN npx prisma generate
RUN npm run build
RUN node -e "const esbuild = require(require.resolve('esbuild', { paths: ['/app/node_modules', '/app/node_modules/tsx/node_modules'] })); esbuild.buildSync({ entryPoints: ['prisma/seed.ts'], bundle: true, platform: 'node', format: 'cjs', external: ['@prisma/client'], outfile: 'dist/seed.cjs' });"

# 5. Imagen final optimizada y non-root
FROM node:22-alpine AS runner
RUN apk add --no-cache libc6-compat openssl \
  && addgroup -S -g 1001 nodejs \
  && adduser -S -u 1001 -G nodejs nextjs
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/prisma/schema.prisma ./prisma/schema.prisma
COPY --from=builder --chown=nextjs:nodejs /app/prisma/migrations ./prisma/migrations
COPY --from=builder --chown=nextjs:nodejs /app/dist/seed.cjs ./dist/seed.cjs
COPY --from=prisma-cli --chown=nextjs:nodejs /opt/prisma-cli /opt/prisma-cli
COPY --from=media-builder --chown=nextjs:nodejs /assets/sample-lesson.mp4 /app/seed-assets/sample-lesson.mp4
COPY --chown=nextjs:nodejs docker-entrypoint.sh /app/docker-entrypoint.sh

RUN sed -i 's/\r$//' /app/docker-entrypoint.sh && chmod +x /app/docker-entrypoint.sh

USER nextjs
EXPOSE 3000

ENTRYPOINT ["sh", "/app/docker-entrypoint.sh"]
