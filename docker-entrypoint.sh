#!/bin/sh
set -e

echo "[Academia Nexa IA] Aplicando migraciones de PostgreSQL..."
npx prisma migrate deploy

if [ "$RUN_SEED" = "true" ]; then
  echo "[Academia Nexa IA] Ejecutando seed idempotente (DB + MinIO)..."
  npx tsx prisma/seed.ts
else
  echo "[Academia Nexa IA] Seed omitido (RUN_SEED != true)."
fi

echo "[Academia Nexa IA] Iniciando servidor Next.js en puerto 3000..."
exec node server.js
