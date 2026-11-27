import { describe, expect, it } from 'vitest';
import { escapeCsvCell, escapeHtml } from '@/lib/sanitize';
import { validateProductionEnv } from '@/lib/env';

describe('Security Sanitization & Env Validation', () => {
  it('escapa etiquetas HTML peligrosas en plantillas de correo', () => {
    expect(escapeHtml('<script>alert("xss")</script> & \'test\'')).toBe(
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;test&#39;'
    );
  });

  it('neutraliza Formula Injection y delimitadores en exportaciones CSV', () => {
    expect(escapeCsvCell('=HYPERLINK("http://evil.com","click")')).toBe(
      `"'=HYPERLINK(""http://evil.com"",""click"")"`
    );
    expect(escapeCsvCell('+1234')).toBe("'+1234");
    expect(escapeCsvCell('-cmd')).toBe("'-cmd");
    expect(escapeCsvCell('@SUM(A1:A2)')).toBe("'@SUM(A1:A2)");
    expect(escapeCsvCell('Nombre; con punto y coma')).toBe('"Nombre; con punto y coma"');
    expect(escapeCsvCell('Carlos Mendoza')).toBe('Carlos Mendoza');
  });

  it('valida variables de entorno de producción rechazando secretos débiles o sandbox en live', () => {
    expect(
      validateProductionEnv({
        DATABASE_URL: 'postgresql://user:pass@db:5432/prod',
        AUTH_SECRET: 'local-dev-secret-placeholder',
      }).valid
    ).toBe(false);

    expect(
      validateProductionEnv({
        DATABASE_URL: 'postgresql://user:pass@db:5432/prod',
        AUTH_SECRET: 'c9f8e7d6c5b4a39281706f5e4d3c2b1a0987654321abcdef',
        STRIPE_SECRET_KEY: 'sk_live_real_key_123456',
        ALLOW_LOCAL_CHECKOUT_SANDBOX: 'true',
      }).valid
    ).toBe(false);

    expect(
      validateProductionEnv({
        DATABASE_URL: 'postgresql://user:pass@db:5432/prod',
        AUTH_SECRET: 'c9f8e7d6c5b4a39281706f5e4d3c2b1a0987654321abcdef',
        STRIPE_SECRET_KEY: 'sk_live_real_key_123456',
        ALLOW_LOCAL_CHECKOUT_SANDBOX: 'false',
      })
    ).toEqual({ valid: true });
  });
});
