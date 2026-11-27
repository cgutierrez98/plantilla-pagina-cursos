import { beforeEach, describe, expect, it } from 'vitest';
import { checkRateLimit, getClientIp, resetRateLimitStore } from '@/lib/rate-limit';

describe('Rate Limiter', () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it('permite solicitudes hasta el límite y bloquea las siguientes devolviendo retryAfterSec', () => {
    const opts = { limit: 3, windowMs: 60_000 };
    expect(checkRateLimit('ip:1.2.3.4', opts).allowed).toBe(true);
    expect(checkRateLimit('ip:1.2.3.4', opts).allowed).toBe(true);
    expect(checkRateLimit('ip:1.2.3.4', opts).allowed).toBe(true);

    const blocked = checkRateLimit('ip:1.2.3.4', opts);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSec).toBeGreaterThanOrEqual(1);

    // Otra clave no se ve afectada
    expect(checkRateLimit('ip:5.6.7.8', opts).allowed).toBe(true);
  });

  it('extrae la IP del cliente desde x-forwarded-for o x-real-ip', () => {
    const req1 = new Request('http://localhost/api/contact', {
      headers: { 'x-forwarded-for': '203.0.113.10, 10.0.0.1' },
    });
    expect(getClientIp(req1)).toBe('203.0.113.10');

    const req2 = new Request('http://localhost/api/contact', {
      headers: { 'x-real-ip': '198.51.100.7' },
    });
    expect(getClientIp(req2)).toBe('198.51.100.7');
  });
});
