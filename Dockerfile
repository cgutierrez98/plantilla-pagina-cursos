# 1. Generación de vídeo MP4 de muestra para los módulos iniciales en MinIO
FROM alpine:3.21 AS media-builder
RUN apk add --no-cache ffmpeg && mkdir -p /assets
RUN ffmpeg -y \
  -f lavfi -i color=c=0x1e1b4b:s=1280x720:d=5 \
  -f lavfi -i anullsrc=r=44100:cl=stereo \
  -t 5 -c:v libx264 -pix_fmt yuv420p -c:a aac -movflags +faststart \
  /assets/sample-lesson.mp4

# 2. Instalación de dependencias
FROM node:22-alpine AS deps
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --no-audit --no-fund

# 3. Compilación de Prisma Client y Next.js Standalone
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

# 4. Imagen final optimizada de ejecución
FROM node:22-alpine AS runner
RUN apk add --no-cache libc6-compat openssl wget
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/src ./src
COPY --from=builder /app/tsconfig.json ./tsconfig.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=media-builder /assets/sample-lesson.mp4 /app/seed-assets/sample-lesson.mp4
COPY docker-entrypoint.sh /app/docker-entrypoint.sh

RUN sed -i 's/\r$//' /app/docker-entrypoint.sh && chmod +x /app/docker-entrypoint.sh

EXPOSE 3000

ENTRYPOINT ["sh", "/app/docker-entrypoint.sh"]

