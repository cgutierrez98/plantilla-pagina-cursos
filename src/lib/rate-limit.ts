import { NextResponse } from 'next/server';

interface RateLimitEntry {
  timestamps: number[];
}

const store = new Map<string, RateLimitEntry>();

export function resetRateLimitStore() {
  store.clear();
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

export function checkRateLimit(
  key: string,
  options: { limit: number; windowMs: number }
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  const windowStart = now - options.windowMs;
  const entry = store.get(key);
  const recent = (entry?.timestamps || []).filter((ts) => ts > windowStart);

  if (recent.length >= options.limit) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + options.windowMs - now) / 1000));
    store.set(key, { timestamps: recent });
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  recent.push(now);
  store.set(key, { timestamps: recent });
  return {
    allowed: true,
    remaining: Math.max(0, options.limit - recent.length),
    retryAfterSec: 0,
  };
}

export function rateLimitResponse(retryAfterSec: number) {
  return NextResponse.json(
    {
      error: `Demasiadas solicitudes. Por favor, espera ${retryAfterSec} segundos e inténtalo de nuevo.`,
    },
    {
      status: 429,
      headers: {
        'Retry-After': String(retryAfterSec),
      },
    }
  );
}
