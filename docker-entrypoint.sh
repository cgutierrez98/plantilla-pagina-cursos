#!/bin/sh
set -e

echo "[Academia Nexa IA] Aplicando migraciones de PostgreSQL..."
/opt/prisma-cli/node_modules/.bin/prisma migrate deploy --schema=/app/prisma/schema.prisma

if [ "$RUN_SEED" = "true" ]; then
  echo "[Academia Nexa IA] Ejecutando seed idempotente (DB + MinIO)..."
  node /app/dist/seed.cjs
else
  echo "[Academia Nexa IA] Seed omitido (RUN_SEED != true)."
fi

echo "[Academia Nexa IA] Iniciando servidor Next.js en puerto 3000..."
exec node server.js
