import { z } from 'zod';

const PLACEHOLDER_SECRET_FRAGMENTS = ['placeholder', 'local-dev-secret', 'change_me'];

const productionEnvSchema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL es obligatorio'),
  AUTH_SECRET: z
    .string()
    .min(32, 'AUTH_SECRET debe tener al menos 32 caracteres en producción')
    .refine(
      (val) => !PLACEHOLDER_SECRET_FRAGMENTS.some((frag) => val.toLowerCase().includes(frag)),
      'AUTH_SECRET no puede usar un secreto de ejemplo en producción'
    ),
  STRIPE_SECRET_KEY: z.string().optional(),
  ALLOW_LOCAL_CHECKOUT_SANDBOX: z.string().optional(),
});

export function validateProductionEnv(
  env: Record<string, string | undefined> = process.env
): { valid: true } | { valid: false; errors: string[] } {
  const parsed = productionEnvSchema.safeParse(env);
  const errors: string[] = [];

  if (!parsed.success) {
    errors.push(...parsed.error.issues.map((i) => i.message));
  }

  const isLiveStripe = Boolean(env.STRIPE_SECRET_KEY?.startsWith('sk_live_'));
  if (isLiveStripe && env.ALLOW_LOCAL_CHECKOUT_SANDBOX === 'true') {
    errors.push(
      'ALLOW_LOCAL_CHECKOUT_SANDBOX no puede estar en "true" cuando STRIPE_SECRET_KEY es sk_live_*'
    );
  }

  return errors.length > 0 ? { valid: false, errors } : { valid: true };
}
